// hedge-fund-strategies.js — F11 · Hedge-fund strategies. Content only; exercises are in hedge-fund-strategies.ex.js.
// Figures from case.js: HEDGE_FUNDS (Northfield's three funds and the Larchmont fund of funds), HF_NET (their SIMULATED net
// monthly returns, January 2023 – June 2029), SERIES (gross returns, bills, market, bonds, commodities), KITTIWAKE_POSITION
// (Harbour Street's $38.00 offer for Morrow & Pike) and DERIVED.hedgeFunds. Every statistic is recomputed independently
// below (own mean, SD, skew, kurtosis, drawdown, least squares and fee loop) and restated in `checks`. The fee example
// over three years is fictional and run through core/alts.js hedgeFundFees. No new case facts; the position size
// (KITTIWAKE_POSITION.shares = 0.6) is read as 0.6 million shares, like the case's other quantities in millions.
import { HEDGE_FUNDS, HF_NET, SERIES, MONTHS, KITTIWAKE_POSITION as KP, NORTHFIELD, DERIVED as D } from './case.js?v=51';
import { DEAL as F10_DEAL, HARBOUR as F10_HARBOUR } from '../f10/case.js?v=51';
import * as AL from '../../../core/alts.js?v=51';

const f0 = (x) => x.toLocaleString('en-US', { maximumFractionDigits: 0 });
const f1 = (x) => x.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const f2 = (x) => x.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const f3 = (x) => x.toLocaleString('en-US', { minimumFractionDigits: 3, maximumFractionDigits: 3 });
const pc = (x, d = 1) => `${x < 0 ? '−' : ''}${Math.abs(x * 100).toFixed(d)}`;
const sg = (x, d = 2) => `${x < 0 ? '−' : ''}${Math.abs(x).toFixed(d)}`;

const HF = HEDGE_FUNDS, H = D.hedgeFunds, S = H.stats, REG = H.regression, ARB = H.kittiwake;
const ids = ['saltire', 'kittiwake', 'meridian'];
const hfTotal = ids.reduce((s, id) => s + HF[id].northfield, 0);
const hfWeight = NORTHFIELD.classes.find((c) => c.id === 'hedgeFunds').actual;
const sal = HF.saltire, longShare = (sal.gross + sal.netLong) / 2, shortShare = (sal.gross - sal.netLong) / 2;

// ---- independent statistics (for checks): own implementations, not the engine's
const i0 = MONTHS.indexOf('2023-01');
const nMonths = HF_NET.saltire.length;
const mean = (a) => a.reduce((s, x) => s + x, 0) / a.length;
const sd = (a) => { const m = mean(a); return Math.sqrt(a.reduce((s, x) => s + (x - m) ** 2, 0) / (a.length - 1)); };
const geoYear = (a) => a.reduce((p, x) => p * (1 + x), 1) ** (12 / a.length) - 1;
const skewI = (a) => { const n = a.length, m = mean(a), s = sd(a); return (n / ((n - 1) * (n - 2))) * a.reduce((t, x) => t + ((x - m) / s) ** 3, 0); };
const kurtI = (a) => { const n = a.length, m = mean(a), s = sd(a); return (n * (n + 1)) / ((n - 1) * (n - 2) * (n - 3)) * a.reduce((t, x) => t + ((x - m) / s) ** 4, 0) - (3 * (n - 1) ** 2) / ((n - 2) * (n - 3)); };
const ddI = (a) => { let v = 1, peak = 1, worst = 0; for (const x of a) { v *= 1 + x; peak = Math.max(peak, v); worst = Math.min(worst, v / peak - 1); } return worst; };
const billsHF = SERIES.bills.slice(i0), mktHF = SERIES.market.slice(i0), bondsHF = SERIES.bonds.slice(i0), comHF = SERIES.commodity.slice(i0);
const sharpeI = (a) => ((mean(a) - mean(billsHF)) * 12) / (sd(a) * Math.sqrt(12));
const sortinoI = (a) => (mean(a) / Math.sqrt(mean(a.map((x) => Math.min(0, x) ** 2)))) * Math.sqrt(12);
const crisisAt = HF_NET.months.indexOf(HF.crisis.month);
// least squares by the normal equations (4 × 4, Gaussian elimination) for the three-factor regression
const olsI = (y, cols) => {
  const X = y.map((_, t) => [1, ...cols.map((c) => c[t])]), k = X[0].length;
  const A = Array.from({ length: k }, (_, i) => [...Array.from({ length: k }, (_, j) => X.reduce((s, r) => s + r[i] * r[j], 0)), X.reduce((s, r, t) => s + r[i] * y[t], 0)]);
  for (let c = 0; c < k; c++) { const p = A[c][c]; for (let j = c; j <= k; j++) A[c][j] /= p; for (let r = 0; r < k; r++) if (r !== c) { const f = A[r][c]; for (let j = c; j <= k; j++) A[r][j] -= f * A[c][j]; } }
  const b = A.map((r) => r[k]);
  const res = y.map((v, t) => v - X[t].reduce((s, x, j) => s + x * b[j], 0));
  const sse = res.reduce((s, e) => s + e * e, 0), my = mean(y), sst = y.reduce((s, v) => s + (v - my) ** 2, 0);
  return { b, r2: 1 - sse / sst };
};
const exI = (a) => a.map((x, t) => x - billsHF[t]);
const regI = Object.fromEntries(ids.map((id) => [id, olsI(exI(HF_NET[id]), [exI(mktHF), exI(bondsHF), exI(comHF)])]));
const grossI = Object.fromEntries(ids.map((id) => [id, geoYear(SERIES[id].slice(i0))]));
const netI = Object.fromEntries(ids.map((id) => [id, geoYear(HF_NET[id])]));
// a portfolio holding the three funds in Northfield's proportions, rebalanced monthly (net of the funds' own fees)
const wI = ids.map((id) => HF[id].northfield / hfTotal);
const portI = HF_NET.saltire.map((_, t) => ids.reduce((s, id, j) => s + wI[j] * HF_NET[id][t], 0));
// Saltire's market exposure bought cheaply: β in the index, the rest in bills, rebalanced monthly
const betaSal = REG.saltire.betas[0].beta;
const repI = billsHF.map((b, t) => b + betaSal * (mktHF[t] - b));

// ---- an independent hedge-fund fee loop (the convention in AUTHORING.md), used for the example and the fund of funds
function feesI(rets, { mgmt, perf, hwm = true, hurdle = 0, every = 12, perYear = 12 }) {
  let V = 1, mark = 1, start = 1, hf = 1, prev = 1; const net = [], fees = [];
  rets.forEach((r, k) => {
    const m = (mgmt / perYear) * V; V = V * (1 + r) - m; hf *= (1 + hurdle) ** (1 / perYear);
    const acc = perf * Math.max(0, V - Math.max(hwm ? mark : start, start * hf));
    const nav = V - acc; net.push(nav / prev - 1); prev = nav;
    if ((k + 1) % every === 0) { V -= acc; fees.push(acc); mark = hwm ? Math.max(mark, V) : V; start = V; hf = 1; }
  });
  return { net, fees, end: prev };
}
const fofI = feesI(portI, { mgmt: HF.fundOfFunds.fees.mgmt, perf: HF.fundOfFunds.fees.perf });

// ---- the fictional three-year fee example (2 and 20, high-water mark; $100 million at the start)
const EX = { start: 100, gross: [0.25, -0.20, 0.30], mgmt: 0.02, perf: 0.20 };
const exEng = AL.hedgeFundFees({ returns: EX.gross, mgmt: EX.mgmt, perf: EX.perf, hwm: true, hurdle: 0, crystallise: 1, perYear: 1 });
const exNoHwm = AL.hedgeFundFees({ returns: EX.gross, mgmt: EX.mgmt, perf: EX.perf, hwm: false, hurdle: 0, crystallise: 1, perYear: 1 });
const exM = [EX.start * EX.mgmt, exEng.nav[1] * EX.start * EX.mgmt, exEng.nav[2] * EX.start * EX.mgmt];
const exBefore = [EX.start * (1 + EX.gross[0]) - exM[0], exEng.nav[1] * EX.start * (1 + EX.gross[1]) - exM[1], exEng.nav[2] * EX.start * (1 + EX.gross[2]) - exM[2]];
const exPerf1 = EX.perf * (exBefore[0] - EX.start);
const exNav = exEng.nav.map((v) => v * EX.start);
const exYr3NoHwmFee = EX.perf * (exBefore[2] - exNav[2]);
const exGrossEnd = EX.start * EX.gross.reduce((p, r) => p * (1 + r), 1);

// ---- Kittiwake's position, by hand (for checks)
const tYears = (Date.UTC(2029, 11, 31) - Date.UTC(2029, 5, 30)) / 864e5 / 365;
const retDone = (KP.offer + KP.dividends) / KP.price - 1;
const pHand = (KP.price * (1 + KP.rate) ** tYears - KP.dividends - KP.fallback) / (KP.offer - KP.fallback);
const posValue = KP.shares * KP.price, posLoss = KP.shares * ARB.downside, posGain = KP.shares * ARB.upside;
const kwAum = HF.kittiwake.aum;

export default {
  slug: 'hedge-fund-strategies',
  title: 'Hedge-fund strategies',
  blurb: 'Northfield’s three hedge funds earn their returns in very different ways. Measure what each is exposed to, value Kittiwake’s merger-arbitrage position in Harbour Street’s bid for Morrow & Pike, separate Saltire’s alpha from its beta, work out what the fees and a fund of funds cost, and read the tail risks that a Sharpe ratio hides.',
  status: 'reviewed',
  objectives: [
    'Describe how hedge funds are organised and how investors get in and out (redemption terms, lock-ups, notice periods and gates).',
    'Explain how the main strategies earn their returns: equity long/short, event-driven and merger arbitrage, global macro, managed futures and relative value.',
    'Calculate a merger-arbitrage position’s return if the deal completes, its loss if it breaks and the probability of completion the price implies.',
    'Estimate a fund’s alpha and factor exposures with a regression, and calculate the effect of management and performance fees, a high-water mark and a fund of funds’ second layer of fees.',
    'Evaluate a fund’s tail risk with skewness, kurtosis, drawdowns and its return in a crisis, and explain why the Sharpe ratio can mislead.',
  ],
  prerequisites: [
    { lesson: 'f06/capm-and-beta', why: 'A hedge fund’s alpha and betas come from the same regression of excess returns that F06 used to estimate a share’s beta.' },
    { lesson: 'f06/measuring-risk', why: 'Standard deviation, drawdowns and kurtosis are the starting point for judging a fund’s risk.' },
    { lesson: 'f10/mergers-and-acquisitions', why: 'Kittiwake’s position is a bet on Harbour Street’s $38.00 offer for Morrow & Pike completing.' },
    { lesson: 'f11/fund-structures-fees-and-carry', why: 'Hedge funds are partnerships like private-equity funds, with their own version of a performance fee.' },
  ],
  case: 'lantern',
  concept: [
    { case: `On 30 June 2029 the Northfield University Endowment had $${f0(hfTotal)} million, ${pc(hfWeight, 0)}% of its $${f0(NORTHFIELD.total)} million, in three hedge funds: $${f0(HF.saltire.northfield)} million with ${HF.saltire.name} (${HF.saltire.strategy}), $${f0(HF.kittiwake.northfield)} million with the ${HF.kittiwake.name} (${HF.kittiwake.strategy}) and $${f0(HF.meridian.northfield)} million with ${HF.meridian.name} (${HF.meridian.strategy}). A placement agent has offered ${HF.fundOfFunds.name}, a fund of funds that would hold ${HF.fundOfFunds.holds}. The chief investment officer wants three questions answered before the investment committee meets: what is each fund really being paid for, what do the fees cost, and what could go badly wrong? (Northfield, the funds, the managers and their returns are fictional; the monthly returns are SIMULATED, not market history.)` },
    { h: 'What a hedge fund is' },
    { p: `A <g>hedge fund</g> pools investors’ money and invests it with far fewer restrictions than a mutual fund. The US Securities and Exchange Commission’s investor bulletin describes the usual toolkit: <g>leverage</g> (borrowing to increase exposure, and so risk), <g>short selling</g> and derivatives. Investors generally must be <g>accredited investors</g>, with a minimum level of income or assets; the bulletin names institutional investors, such as pension funds and insurance companies, and wealthy individuals as typical investors (an endowment like Northfield is an institutional investor too). The name is historical: many hedge funds hedge very little.` },
    { p: `Legally, most hedge funds are limited partnerships, like the private-equity funds in “Fund structures, fees and carry”, with the manager as general partner. The big difference is that a hedge fund is open-ended: there are no capital calls and no fixed life. Investors buy in at the fund’s <g>net asset value</g> and redeem at it on set dates. Many managers run a master–feeder structure, an onshore partnership and an offshore company that both invest through one master fund, so investors with different tax positions can own the same portfolio.` },
    { p: `Getting money out is the catch. The SEC’s bulletin notes that hedge funds typically allow redemptions only monthly, quarterly or annually, often impose a lock-up of a year or more during which you cannot redeem, may charge a redemption fee, and may suspend redemptions in market distress. A notice period (45 or 60 days, say) comes on top, and many funds can apply a <g>redemption gate</g>, paying out only part of what investors ask for on any one date. Northfield’s three funds show the range:` },
    { table: {
      caption: 'Northfield’s hedge funds on 30 June 2029 (fictional)',
      head: ['Fund', 'Strategy', 'Northfield’s holding', 'Liquidity'],
      rows: ids.map((id) => [HF[id].name, HF[id].strategy, `$${f0(HF[id].northfield)}m`, HF[id].liquidity]),
      align: ['l', 'l', 'r', 'l'],
    } },
    { h: 'How the strategies earn their returns' },
    { p: `“Hedge fund” describes a legal and fee structure, not an investment style. What matters for an investor is what each strategy is exposed to. Two measures describe a fund that holds long and short positions. <g>Gross exposure</g> is long plus short positions as a share of the fund’s capital; <g>net exposure</g> is long minus short. Saltire holds long positions worth ${pc(longShare, 0)}% of its capital and short positions worth ${pc(shortShare, 0)}%: gross exposure ${pc(sal.gross, 0)}% and net exposure ${pc(sal.netLong, 0)}%. If the whole market rises 10% and its longs and shorts move with it, Saltire gains about ${pc(sal.netLong * 0.10, 0)}%; the rest of its return must come from picking longs that beat its shorts.` },
    { define: [
      ['Equity long/short', 'Buys shares the manager expects to do well and sells short those expected to do badly. Returns come from the net market exposure (beta) and from stock selection, the spread between the longs and the shorts. Most such funds are net long.'],
      ['Event-driven and <g>merger arbitrage</g>', 'Bets on corporate events. A merger arbitrageur buys a target’s shares after a bid is announced (and, in a share-for-share deal, sells the buyer’s shares short) and earns the gap to the offer price if the deal completes. It is paid for bearing the risk that the deal fails.'],
      ['<g>Global macro</g>', 'Takes directional positions in interest rates, currencies, equity indices and commodities, usually through futures and other derivatives, based on a view of economies and policy.'],
      ['<g>Managed futures</g>', 'Trades futures across many markets, most often by trend following: long what has been rising, short what has been falling, with rules rather than judgement deciding. Such funds tend to make money in long, sustained moves, including market sell-offs.'],
      ['Relative value and credit', 'Buys one security and sells a closely related one when their prices look out of line (two bonds, a convertible bond and its share), expecting them to converge. The gaps are small, so these funds often use heavy leverage.'],
    ] },
    { p: `Each strategy has a different engine. Saltire’s return should rise and fall with the stock market, at roughly its ${pc(sal.netLong, 0)}% net exposure. Kittiwake’s should depend on whether deals complete. Meridian’s should depend on whether markets trend, in either direction. The rest of the lesson tests those expectations against the funds’ (simulated) record, January 2023 to June 2029.` },
  ],
  theory: [
    { h: 'Merger arbitrage: Kittiwake’s position in Morrow & Pike' },
    { p: `On ${F10_DEAL.announced} ${F10_HARBOUR.name} offered $${f2(KP.offer)} a share in cash for Morrow & Pike, expected to complete on ${KP.completes} (F10). On 30 June Morrow & Pike’s shares closed at $${f2(KP.price)}. Kittiwake holds ${f0(KP.shares * 1e6)} shares. If the deal completes, Kittiwake receives $${f2(KP.offer)} plus the interim dividend of $${f3(KP.dividends)} paid meanwhile: a gain of $${f3(ARB.upside)} a share. The <g>merger arbitrage spread</g> alone is $${f2(ARB.spread)}, ${pc(ARB.spreadPct, 2)}% of the price.` },
    { p: `The return if the deal completes is ($${f2(KP.offer)} + $${f3(KP.dividends)}) ÷ $${f2(KP.price)} − 1 = ${pc(ARB.ret, 2)}% over ${f4(ARB.years)} of a year (184 ÷ 365), or ${pc(ARB.annualised, 2)}% a year. That is well above the ${pc(KP.rate, 2)}% short rate. It is not free money. If the deal breaks (competition authorities object, Harbour Street’s shareholders balk, financing fails), Morrow & Pike’s shares fall back. Kittiwake estimates they would trade at about $${f2(KP.fallback)}: above the $${f2(KP.undisturbed)} undisturbed price, because the market has risen since May and the bid has shown the company is for sale. Then Kittiwake loses $${f2(KP.price)} − $${f2(KP.fallback)} − $${f3(KP.dividends)} = $${f3(ARB.downside)} a share, ${pc(-ARB.breakReturn, 1)}%. It risks about $${f2(ARB.downside / ARB.upside)} to make $1.` },
    { p: `The price tells you how likely the market thinks completion is. If the share is worth the expected payoff discounted at the short rate, then $${f2(KP.price)} = [<i>p</i>($${f3(KP.offer + KP.dividends)}) + (1 − <i>p</i>)($${f3(KP.fallback + KP.dividends)})] ÷ ${f4(1 + KP.rate)}<sup>${f4(ARB.years)}</sup>, which gives <i>p</i> = ${pc(ARB.impliedProbability, 1)}%. An arbitrageur who thinks the chance is higher (from reading the competition filings, say) expects to earn more than the short rate; one who thinks it is lower should sell. The implied probability is only as good as the fallback price fed into it: with a fallback of $${f2(KP.undisturbed)} the same price implies a higher probability, because a break would hurt more.` },
    { p: `Kittiwake’s position is worth ${f0(KP.shares * 1e6)} × $${f2(KP.price)} = $${f2(posValue)} million, ${pc(posValue / kwAum, 2)}% of its $${f0(kwAum)} million fund. It stands to make $${f3(posGain)} million or lose $${f3(posLoss)} million. A merger-arbitrage fund holds dozens of such positions, so most of them completing gives a steady stream of small gains, and the occasional break a sharp loss. Mitchell and Pulvino, studying 4,750 mergers from 1963 to 1998, found that merger-arbitrage returns were largely unrelated to the market in flat and rising markets but moved with it in severe falls (one likely reason: deals are more likely to fail when markets crash), and likened the strategy to selling uncovered index put options. After transaction costs they estimated an excess return of about 4% a year.` },
    { h: 'Alpha or beta? A factor regression' },
    { p: `To see what a fund is exposed to, regress its monthly <g>excess return</g> on the excess returns of a few market factors, as F06 regressed a share on the market to estimate its <g>beta</g>. The intercept, alpha, is the average monthly return the factors do not explain (F06’s <g>Jensen’s alpha</g> with more than one factor); each slope is the fund’s exposure to a factor. Here the factors are Northfield’s simulated stock market, bond and commodity index returns, each less the bill rate, over the ${nMonths} months from January 2023, and the funds’ returns are net of fees.` },
    { table: {
      caption: 'Three-factor regressions of the funds’ net monthly excess returns, January 2023 – June 2029 (SIMULATED data; t-statistics in brackets)',
      head: ['Fund', 'Market beta', 'Bond beta', 'Commodity beta', 'Alpha a year', 'R²'],
      rows: ids.map((id) => { const r = REG[id]; return [HF[id].name, `${sg(r.betas[0].beta)} (${sg(r.betas[0].t, 1)})`, `${sg(r.betas[1].beta)} (${sg(r.betas[1].t, 1)})`, `${sg(r.betas[2].beta)} (${sg(r.betas[2].t, 1)})`, `${pc(r.alphaYear, 1)}% (${sg(r.alphaT, 1)})`, `${pc(r.r2, 0)}%`]; }),
      note: 'Alpha a year is the monthly intercept × 12. A t-statistic below about 2 in absolute value means the estimate cannot be told apart from zero with any confidence.',
      align: ['l', 'r', 'r', 'r', 'r', 'r'],
    } },
    { p: `Saltire’s market beta of ${sg(REG.saltire.betas[0].beta)} is close to its ${pc(sal.netLong, 0)}% net exposure and very clearly estimated (t = ${sg(REG.saltire.betas[0].t, 1)}); the market explains ${pc(REG.saltire.r2, 0)}% of its month-to-month variation. Its alpha of ${pc(REG.saltire.alphaYear, 1)}% a year looks attractive, but with a t-statistic of ${sg(REG.saltire.alphaT, 1)} it cannot be distinguished from zero over six and a half years. Kittiwake has a small but real market beta (${sg(REG.kittiwake.betas[0].beta)}). For Meridian the regression explains almost nothing (R² ${pc(REG.meridian.r2, 0)}%). That does not mean Meridian has no risk. Fung and Hsieh showed that trend followers’ returns behave like options, gaining from large moves in either direction (they modelled them as lookback straddles), and a straight-line regression on asset-class returns cannot capture that.` },
    { h: 'Fees, the high-water mark and the hurdle' },
    { p: `Hedge funds charge two fees. The SEC’s bulletin describes the typical terms as an annual <g>management fee</g> of 1% to 2% of assets and a <g>performance fee</g> of 20% of the fund’s profit (“2 and 20”). The performance fee is usually charged only above a <g>high-water mark</g>: the highest net asset value the fund has reached on a fee date, so an investor does not pay twice for the same gains after a loss. Some funds also set a hurdle, a return (the bill rate, for Kittiwake) that must be earned before any performance fee is due. The fee is worked out on each investor’s units and paid (crystallised) once a year here, each December.` },
    { p: `Fees take a large share of the gross return. The table compares the funds’ simulated returns before and after fees, as compound rates a year over January 2023 – June 2029.` },
    { table: {
      caption: 'Gross and net returns, January 2023 – June 2029 (SIMULATED; compound returns a year)',
      head: ['Fund', 'Fees', 'Gross', 'Net', 'Fees cost'],
      rows: ids.map((id) => { const f = HF[id].fees; return [HF[id].name, `${pc(f.mgmt, 1)}% and ${pc(f.perf, 0)}%${f.hurdle === 'bills' ? ', bill-rate hurdle' : ''}`, `${pc(H.gross[id].mean)}%`, `${pc(S[id].mean)}%`, `${pc(H.feeDrag[id])} points`]; }),
      align: ['l', 'l', 'r', 'r', 'r'],
    } },
    { p: `Saltire’s fees took ${pc(H.feeDrag.saltire)} points a year, a third of its gross return. Put that next to the regression. A portfolio holding ${pc(betaSal, 0)}% in the market index and the rest in bills, rebalanced monthly, has the same market exposure as Saltire, can be bought for an index fund’s fee, and returned ${pc(geoYear(repI))}% a year over the period, against Saltire’s ${pc(S.saltire.mean)}% after fees. Northfield paid ${pc(H.feeDrag.saltire)} points a year for about ${pc(S.saltire.mean - geoYear(repI))} points of extra return that the data cannot distinguish from luck.` },
    { p: `The performance fee also changes the manager’s incentives. It is like a call option on the fund’s gains: the manager shares in the upside and not in the losses (beyond its own investment and the lost fees). The SEC’s bulletin warns that a performance fee could motivate a manager to take greater risks. A fund far below its high-water mark may earn no performance fee for years, which tempts the manager to gamble or to close the fund and start again.` },
    { h: 'A fund of funds: a second layer of fees' },
    { p: `A <g>fund of funds</g> invests in other hedge funds. It offers diversification across managers, access to funds that may be closed to new investors, and its own due diligence. The SEC’s bulletin points out the cost: its fees come on top of the underlying funds’, so investors pay two layers. ${HF.fundOfFunds.name} charges ${pc(HF.fundOfFunds.fees.mgmt, 0)}% and ${pc(HF.fundOfFunds.fees.perf, 0)}%. Holding the three funds directly in Northfield’s proportions, after their own fees, would have returned ${pc(geoYear(portI))}% a year; through Larchmont, ${pc(S.fundOfFunds.mean)}%: ${pc(H.fofExtraFee)} points a year less for diversification Northfield already has. A fund of funds also pays performance fees fund by fund: in a year when one manager gains and another loses as much, the investor pays the winner’s fee on a portfolio that made nothing.` },
    { h: 'Tail risk: what the Sharpe ratio hides' },
    { p: `A <g>Sharpe ratio</g> treats risk as the <g>standard deviation</g> of returns, which describes symmetric, roughly normal returns well and option-like returns badly. Three other measures help. Skewness measures asymmetry: negative when losses are rarer but larger than gains. <g>Kurtosis</g> measures how heavy the tails are (excess kurtosis is about 0 for normal returns). The <g>Sortino ratio</g> divides the average return above a target (here 0) by the downside deviation, which counts only returns below the target. And the <g>maximum drawdown</g> and the return in a crisis show what happened when it mattered: October 2028 had a sharp simulated sell-off in which the market fell ${pc(-S.market.crisis)}%.` },
    { table: {
      caption: 'Net returns and risk, January 2023 – June 2029 (SIMULATED; the fund of funds is hypothetical)',
      head: ['Fund', 'Return a year', 'Volatility a year', 'Sharpe ratio', 'Maximum drawdown'],
      rows: [...ids, 'fundOfFunds', 'market'].map((id) => [id === 'market' ? 'Market index' : id === 'fundOfFunds' ? `${HF.fundOfFunds.name} (via fund of funds)` : HF[id].name, `${pc(S[id].mean)}%`, `${pc(S[id].vol)}%`, sg(S[id].sharpe), `${pc(S[id].maxDrawdown)}%`]),
      align: ['l', 'r', 'r', 'r', 'r'],
    } },
    { table: {
      caption: 'The shape of the returns (SIMULATED)',
      head: ['Fund', 'Sortino ratio', 'Skewness', 'Excess kurtosis', 'October 2028'],
      rows: [...ids, 'market'].map((id) => [id === 'market' ? 'Market index' : HF[id].name, sg(S[id].sortino), sg(S[id].skew), sg(S[id].kurtosis), `${pc(S[id].crisis)}%`]),
      align: ['l', 'r', 'r', 'r', 'r'],
    } },
    { p: `Kittiwake looks the safest of Northfield’s funds: the lowest volatility in the first table (${pc(S.kittiwake.vol)}%) and, in the second, a Sortino ratio of ${sg(S.kittiwake.sortino)}, higher than Saltire’s, Meridian’s or the market’s. The rest of the second table shows why that is misleading. Its skewness is ${sg(S.kittiwake.skew)} and its excess kurtosis ${sg(S.kittiwake.kurtosis)}: many small gains and a few large losses, the pattern of selling insurance that Mitchell and Pulvino describe. In October 2028 it lost ${pc(-S.kittiwake.crisis)}%, as much as Saltire (${pc(-S.saltire.crisis)}%), in the month the market fell ${pc(-S.market.crisis)}%. Meridian is the mirror image: the most volatile fund and the lowest Sharpe ratio (${sg(S.meridian.sharpe)}), but positive skewness (${sg(S.meridian.skew)}) and a gain of ${pc(S.meridian.crisis)}% in the crisis month. A Sharpe ratio rewards Kittiwake’s smoothness and penalises Meridian’s upside volatility; for a portfolio that needs protection in a crash, Meridian may be worth more than its ratio suggests.` },
    { h: 'Leverage and the limits of arbitrage: LTCM' },
    { p: `Long-Term Capital Management, a relative-value fund run by well-known traders and academics, shows how small, apparently safe spreads become dangerous with leverage. The Federal Reserve’s history of the episode records that at the end of 1997 LTCM held about $30 of debt for every $1 of capital, and that in August 1998, after Russia defaulted on its debt and investors fled to safe assets, the spreads it was betting would narrow widened instead and it lost 44% of its value in the month. Fearing that a forced sale of its huge positions would disrupt markets, the Federal Reserve Bank of New York brought its creditors together, and on 23 September 1998 fourteen banks and brokers agreed to put $3.6 billion into the fund in return for 90% of it, without Federal Reserve money. The lesson for an investor: a strategy that earns small spreads with leverage has the tail of the Kittiwake column above, and when many funds hold the same trades, they all try to sell at once.` },
  ],
  formulas: [
    { id: 'hf-exposure', name: 'Gross and net exposure',
      tex: String.raw`\text{Gross} = \frac{L + S}{K}, \qquad \text{Net} = \frac{L - S}{K}`,
      where: [[String.raw`L`, 'Market value of the long positions', '$'], [String.raw`S`, 'Market value of the short positions (as a positive number)', '$'], [String.raw`K`, 'The fund’s capital (net asset value)', '$']],
      assumptions: 'Net exposure is a rough guide to market beta when the longs and shorts are about as sensitive to the market as each other.' },
    { id: 'hf-arb', name: 'Merger arbitrage on a cash offer',
      tex: String.raw`R_{\text{done}} = \frac{O + d}{P} - 1, \qquad R_{\text{year}} = (1 + R_{\text{done}})^{1/T} - 1, \qquad p = \frac{P(1 + r_f)^{T} - d - B}{O - B}`,
      where: [[String.raw`O`, 'Cash offer per share', '$'], [String.raw`P`, 'Target’s share price today', '$'], [String.raw`d`, 'Dividends received before completion', '$'], [String.raw`T`, 'Time to completion', 'years'], [String.raw`B`, 'Estimated share price if the deal breaks', '$'], [String.raw`r_f`, 'Short-term risk-free rate', '% a year'], [String.raw`p`, 'Probability of completion implied by the price', ''], [String.raw`R_{\text{done}}, R_{\text{year}}`, 'Return if the deal completes, over the period and a year', '']],
      assumptions: 'The share is priced at its expected payoff discounted at the risk-free rate (no extra premium for deal risk), so p is a market-implied, not a real-world, probability.' },
    { id: 'hf-factors', name: 'Factor regression',
      tex: String.raw`r_{t} - r_{f,t} = \alpha + \sum_{k} \beta_k \, (F_{k,t} - r_{f,t}) + \varepsilon_t`,
      where: [[String.raw`r_t`, 'Fund’s return in month t (net of fees)', '%'], [String.raw`r_{f,t}`, 'Bill return in month t', '%'], [String.raw`F_{k,t}`, 'Return on factor k (market, bonds, commodities) in month t', '%'], [String.raw`\alpha`, 'Alpha: average monthly return not explained by the factors', '% a month'], [String.raw`\beta_k`, 'Exposure to factor k', ''], [String.raw`\varepsilon_t`, 'Residual', '%']],
      note: 'Fitted by least squares. Option-like strategies (trend following, merger arbitrage) need non-linear factors to be described well.' },
    { id: 'hf-perf-fee', name: 'Performance fee with a high-water mark and hurdle',
      tex: String.raw`\text{Fee} = f \times \max\!\big(0,\; V_{\text{end}} - \max(H,\; V_{\text{start}}(1 + h))\big)`,
      where: [[String.raw`f`, 'Performance-fee rate (often 20%)', ''], [String.raw`V_{\text{end}}`, 'Value at the end of the fee period, after the management fee', '$'], [String.raw`V_{\text{start}}`, 'Value at the start of the fee period', '$'], [String.raw`H`, 'High-water mark: the highest value reached on a previous fee date', '$'], [String.raw`h`, 'Hurdle rate for the period (0 if none)', '']],
      assumptions: 'One fee period (a year here); the management fee is charged on the value at the start of each period.' },
    { id: 'hf-sortino', name: 'Sortino ratio',
      tex: String.raw`\text{Sortino} = \frac{\bar r - \tau}{\sqrt{\tfrac{1}{n}\sum_{t} \min(0,\; r_t - \tau)^2}} \times \sqrt{12}`,
      where: [[String.raw`\bar r`, 'Average monthly return', '%'], [String.raw`\tau`, 'Target return a month (0 here)', '%'], [String.raw`r_t`, 'Return in month t', '%'], [String.raw`n`, 'Number of months', '']],
      note: 'Only returns below the target count as risk. Like the Sharpe ratio, it says nothing about how bad the worst month can be.' },
  ],
  examples: [
    { level: 'simple', title: 'Two and twenty with a high-water mark', fictional: true,
      setup: `An investor puts $${f0(EX.start)} million into a hedge fund (fictional) that charges ${pc(EX.mgmt, 0)}% a year on the value at the start of each year and ${pc(EX.perf, 0)}% of gains above the high-water mark, paid each year end. Before fees the portfolio returns ${EX.gross.map((g) => `${g > 0 ? '+' : ''}${pc(g, 0)}%`).join(', then ')}. What does the investor pay and earn?`,
      steps: [
        `Year 1: the portfolio grows to $${f0(EX.start)}m × ${f2(1 + EX.gross[0])} = $${f1(EX.start * (1 + EX.gross[0]))}m; the management fee is ${pc(EX.mgmt, 0)}% × $${f0(EX.start)}m = $${f2(exM[0])}m, leaving $${f2(exBefore[0])}m. The gain above the $${f0(EX.start)}m high-water mark is $${f2(exBefore[0] - EX.start)}m, so the performance fee is ${pc(EX.perf, 0)}% × $${f2(exBefore[0] - EX.start)}m = $${f2(exPerf1)}m and the value is $${f2(exNav[1])}m, a net return of ${pc(exEng.net[0])}%. The high-water mark rises to $${f2(exNav[1])}m.`,
        `Year 2: $${f2(exNav[1])}m × ${f2(1 + EX.gross[1])} − $${f2(exM[1])}m management fee = $${f2(exNav[2])}m, a net return of ${pc(exEng.net[1])}%. No performance fee: the value is below the high-water mark.`,
        `Year 3: $${f2(exNav[2])}m × ${f2(1 + EX.gross[2])} − $${f2(exM[2])}m = $${f2(exNav[3])}m. That is still below the $${f2(exNav[1])}m high-water mark, so again no performance fee: a net return of ${pc(exEng.net[2])}%. Without a high-water mark the manager would have charged ${pc(EX.perf, 0)}% of the year’s $${f2(exBefore[2] - exNav[2])}m gain, $${f2(exYr3NoHwmFee)}m, cutting the year’s net return to ${pc(exNoHwm.net[2])}%.`,
        `Over three years the investor paid $${f2(exM.reduce((s, x) => s + x, 0))}m of management fees and $${f2(exPerf1)}m of performance fees, and ends with $${f2(exNav[3])}m against $${f2(exGrossEnd)}m before fees.`,
      ],
      answer: `$${f2(exNav[3])}m after three years: fees took $${f2(exGrossEnd - exNav[3])}m of the $${f2(exGrossEnd - EX.start)}m gross gain.`,
      interpretation: `The high-water mark spared the investor a fee on year 3’s recovery, but the year-1 fee was not refunded when the gain was lost in year 2. Over the whole period the investor gained $${f2(exNav[3] - EX.start)}m and paid $${f2(exPerf1)}m of performance fee: ${pc(exPerf1 / (exNav[3] - EX.start + exPerf1), 1)}% of the $${f2(exNav[3] - EX.start + exPerf1)}m gain before that fee, a little more than the ${pc(EX.perf, 0)}% rate, because part of the year-1 gain it was charged on was lost again in year 2.` },
    { level: 'challenging', title: 'Kittiwake’s position in Harbour Street’s bid', fictional: true,
      setup: `On 30 June 2029 Morrow & Pike trades at $${f2(KP.price)} against Harbour Street’s $${f2(KP.offer)} cash offer, expected to complete on 31 December 2029 (${f0(tYears * 365)} days, ${f4(tYears)} of a year). An interim dividend of $${f3(KP.dividends)} will be paid before then. Kittiwake thinks the shares would fall to $${f2(KP.fallback)} if the deal broke. The short rate is ${pc(KP.rate, 2)}%. Kittiwake holds ${f0(KP.shares * 1e6)} shares. Find the return if the deal completes, the loss if it breaks, and the probability of completion the price implies.`,
      steps: [
        `Return if it completes: ($${f2(KP.offer)} + $${f3(KP.dividends)}) ÷ $${f2(KP.price)} − 1 = ${pc(retDone, 2)}% over ${f4(tYears)} of a year; annualised, ${f4(1 + retDone)}<sup>1/${f4(tYears)}</sup> − 1 = ${pc((1 + retDone) ** (1 / tYears) - 1, 2)}% a year.`,
        `Return if it breaks: ($${f2(KP.fallback)} + $${f3(KP.dividends)}) ÷ $${f2(KP.price)} − 1 = ${pc(ARB.breakReturn, 2)}%. Per share, $${f3(ARB.upside)} to gain against $${f3(ARB.downside)} to lose.`,
        `Implied probability: grow the price at the short rate to completion, $${f2(KP.price)} × ${f4(1 + KP.rate)}<sup>${f4(tYears)}</sup> = $${f2(KP.price * (1 + KP.rate) ** tYears)}. Then <i>p</i> = ($${f2(KP.price * (1 + KP.rate) ** tYears)} − $${f3(KP.dividends)} − $${f2(KP.fallback)}) ÷ ($${f2(KP.offer)} − $${f2(KP.fallback)}) = ${pc(pHand, 1)}%.`,
        `The position: ${f0(KP.shares * 1e6)} × $${f2(KP.price)} = $${f2(posValue)}m. It gains $${f3(posGain)}m if the deal completes and loses $${f3(posLoss)}m if it breaks.`,
      ],
      answer: `${pc(retDone, 2)}% (${pc(ARB.annualised, 2)}% a year) if the deal completes, ${pc(ARB.breakReturn, 1)}% if it breaks; the price implies a ${pc(ARB.impliedProbability, 1)}% chance of completion.`,
      interpretation: `Kittiwake should hold the position only if it judges the chance of completion to be clearly above ${pc(ARB.impliedProbability, 0)}%. At exactly that probability the expected return is just the short rate: the spread is fair payment for the risk of a break, not a free yield.` },
    { level: 'applied', title: 'What is Northfield paying Saltire for?', fictional: true,
      setup: `Saltire charges ${pc(HF.saltire.fees.mgmt, 0)}% and ${pc(HF.saltire.fees.perf, 0)}%. Over January 2023 – June 2029 (simulated) it returned ${pc(H.gross.saltire.mean)}% a year before fees and ${pc(S.saltire.mean)}% after. Its three-factor regression gives a market beta of ${sg(betaSal)} and an alpha of ${pc(REG.saltire.alphaYear)}% a year with a t-statistic of ${sg(REG.saltire.alphaT, 1)}. Bills returned ${pc(geoYear(billsHF))}% a year and the market ${pc(S.market.mean)}%. Should the investment committee keep the $${f0(HF.saltire.northfield)} million in Saltire?`,
      steps: [
        `The cheap alternative with the same market exposure: ${pc(betaSal, 0)}% in an index fund and ${pc(1 - betaSal, 0)}% in bills, rebalanced monthly. Its return over the period was ${pc(geoYear(repI))}% a year.`,
        `Saltire’s net return beat it by ${pc(S.saltire.mean)}% − ${pc(geoYear(repI))}% = ${pc(S.saltire.mean - geoYear(repI))} points a year, in line with the regression’s alpha of ${pc(REG.saltire.alphaYear)}%.`,
        `But the alpha’s t-statistic is ${sg(REG.saltire.alphaT, 1)}: with ${nMonths} months of data, a manager with no skill at all could easily have produced it. Meanwhile the fees cost ${pc(H.feeDrag.saltire)} points a year, whatever the skill.`,
        `On ${f0(HF.saltire.northfield)} million, ${pc(H.feeDrag.saltire)} points is about $${f1(H.feeDrag.saltire * HF.saltire.northfield)} million a year.`,
      ],
      answer: `Most of Saltire’s return is market beta that costs ${pc(H.feeDrag.saltire)} points a year in fees; the alpha (${pc(REG.saltire.alphaYear)}% a year) is not statistically distinguishable from zero.`,
      interpretation: `The committee need not redeem on this evidence alone (six and a half years is short, and the data are simulated), but it should ask Saltire to explain where its stock selection adds value, negotiate the fees, and judge Saltire as a diversifier: it fell ${pc(-S.saltire.crisis)}% in October 2028 against the market’s ${pc(-S.market.crisis)}%, a little more than its market beta alone predicts (${pc(betaSal * -S.market.crisis)}%).` },
  ],
  demo: [
    { widget: 'hf-arb', intro: 'Change the target’s price, your estimate of where it would trade if the deal broke and your own probability of completion. Watch how the implied probability moves with the fallback price, and how quickly the expected return turns negative when your probability falls below the market’s.' },
    { widget: 'hf-fees', intro: 'Set a fund’s fees and three years of gross returns. Switch the high-water mark off and on, and add a hurdle, to see which years the manager earns a performance fee and how much of the gross gain the investor keeps.' },
  ],
  mistakes: [
    { title: 'Reading a smooth return series as low risk', html: `Kittiwake’s volatility is ${pc(S.kittiwake.vol)}% and its Sortino ratio ${sg(S.kittiwake.sortino)}, yet its skewness is ${sg(S.kittiwake.skew)} and it lost as much as Saltire in the October 2028 crash. Strategies that earn small, steady spreads (merger arbitrage, credit, selling options) look safe until the rare month that matters. Always look at skewness, kurtosis, drawdowns and the worst months, not only the standard deviation.` },
    { title: 'Calling beta alpha', html: `A long/short fund that is ${pc(sal.netLong, 0)}% net long will make money in a rising market without any skill. Compare its return with a cheap portfolio of the same beta (${pc(geoYear(repI))}% a year for Saltire’s), not with zero or with the bill rate, and check whether the alpha is statistically different from zero before paying 2 and 20 for it.` },
    { title: 'Treating a merger-arbitrage spread as a riskless yield', html: `An annualised ${pc(ARB.annualised, 1)}% on Morrow & Pike is what Kittiwake earns if the deal completes. If it breaks, it loses ${pc(-ARB.breakReturn, 0)}%. The spread is the market’s price for that risk; at the implied probability the expected return is only the short rate.` },
    { title: 'Thinking the high-water mark refunds fees', html: 'The high-water mark only stops the manager charging again for recovering a loss. A performance fee paid on a gain that is later lost is not returned (there is normally no clawback in a hedge fund), so over a volatile period an investor can pay well over 20% of the profit actually made.' },
    { title: 'Comparing gross returns with net', html: `Managers and databases sometimes quote returns before fees. Saltire’s ${pc(H.gross.saltire.mean)}% gross is ${pc(S.saltire.mean)}% net. Compare a fund’s net return with an index fund’s return (which is also net of its small fee), and a fund of funds’ net return with the underlying funds’ net returns.` },
  ],
  application: [
    { p: `<b>The investment committee’s review.</b> Northfield’s analyst presents each fund against what it is supposed to do, not against the stock market. Saltire is mostly a ${pc(betaSal, 0)}% stake in the market with stock selection on top: worth keeping only if its manager can show where the selection adds value, and at lower fees. Kittiwake earns a deal-completion premium, which diversifies the endowment in ordinary months but not in a crash; its ${pc(-S.kittiwake.crisis)}% loss in October 2028, the month the market fell ${pc(-S.market.crisis)}%, is what the strategy should be expected to do, not a manager failing. Meridian’s low Sharpe ratio (${sg(S.meridian.sharpe)}) understates its role: it was the only fund to gain in the crisis month (${pc(S.meridian.crisis)}%).` },
    { p: `<b>The fund of funds.</b> The committee declines Larchmont. Holding the same three funds directly would have returned ${pc(H.fofExtraFee)} points a year more, and Northfield has its own staff to choose and monitor managers. A fund of funds makes more sense for a smaller investor that cannot meet the funds’ minimums or do the due diligence (the subject of “Due diligence and allocation”).` },
    { p: `<b>Liquidity.</b> The redemption terms matter as much as the returns. Saltire’s one-year lock-up and 60-day notice, and Kittiwake’s 25% gate, mean that in a crisis Northfield could not count on getting its $${f0(hfTotal)} million back quickly: exactly when it might need cash to meet capital calls from its private funds. The endowment’s liquidity plan treats these funds as semi-liquid.` },
    { case: `The chief investment officer takes the analysis to the committee with two recommendations: renegotiate or reduce Saltire, and keep Kittiwake and Meridian as a pair whose crisis behaviour roughly offsets. The returns that look most comforting on a Sharpe ratio are not always the ones that protect the endowment. The next lesson turns from funds that trade to assets that earn rent: Northfield has just bought a warehouse.` },
  ],
  summary: [
    'A hedge fund is a lightly regulated, open-ended partnership for accredited investors; redemptions are limited by notice periods, lock-ups and gates.',
    '“Hedge fund” is a structure, not a strategy: equity long/short earns market beta plus stock selection, merger arbitrage a deal-completion premium, managed futures the profits of trends, relative value small spreads magnified by leverage.',
    `Merger arbitrage on a cash deal earns (offer + dividends) ÷ price − 1 if the deal completes; the price implies a probability of completion. Kittiwake’s Morrow & Pike position: ${pc(ARB.ret, 2)}% (${pc(ARB.annualised, 1)}% a year) if it completes, ${pc(ARB.breakReturn, 0)}% if it breaks, ${pc(ARB.impliedProbability, 0)}% implied.`,
    'A factor regression of excess returns separates beta, which can be bought cheaply, from alpha; check the alpha’s t-statistic before paying for it.',
    `Fees of 2 and 20 above a high-water mark can take a third or more of the gross return (${pc(H.feeDrag.saltire)} points a year for Saltire); a fund of funds adds a second layer.`,
    'Option-like strategies have skewed, fat-tailed returns: judge them by skewness, kurtosis, drawdowns and crisis returns as well as the Sharpe ratio. Leverage turns small spreads into large losses (LTCM, 1998).',
  ],
  glossary: [
    { term: 'Gross exposure', def: 'The value of a fund’s long positions plus its short positions, as a share of its capital: a measure of how much it has at stake in total.' },
    { term: 'Net exposure', def: 'The value of a fund’s long positions minus its short positions, as a share of its capital: a rough guide to its exposure to the market’s direction.' },
    { term: 'Merger arbitrage', def: 'Buying a takeover target’s shares after a bid is announced (and, in a share-for-share deal, selling the buyer’s shares short) to earn the gap to the offer price if the deal completes, at the risk of a loss if it fails.' },
    { term: 'Global macro', def: 'A hedge-fund strategy that takes directional positions in interest rates, currencies, equity indices and commodities, usually through derivatives, based on views about economies and policy.' },
    { term: 'Managed futures', def: 'A strategy that trades futures across many markets, usually following trends by rules: long markets that have been rising and short those that have been falling.' },
    { term: 'Redemption gate', def: 'A hedge-fund term that lets the manager pay out only part of the redemptions requested on any one date (for example 25% of the fund), carrying the rest forward.' },
    { term: 'Performance fee', def: 'A fee equal to a share (often 20%) of a fund’s gains over a period, usually charged only above a high-water mark and sometimes only above a hurdle rate. Also called an incentive fee.' },
    { term: 'Fund of funds', def: 'A fund that invests in other funds, offering diversification across managers and its own selection, for a second layer of fees on top of the underlying funds’.' },
    { term: 'Sortino ratio', def: 'Average return above a target divided by the downside deviation (the square root of the average squared shortfall below the target): return per unit of downside risk.' },
  ],
  references: [
    { text: 'US Securities and Exchange Commission, Office of Investor Education and Advocacy (2013). <i>Investor Bulletin: Hedge Funds</i>, SEC Pub. No. 139.', url: 'https://www.sec.gov/files/ib_hedgefunds.pdf', checked: '2026-12-19' },
    { text: 'Mitchell, M. &amp; Pulvino, T. (2001). “Characteristics of Risk and Return in Risk Arbitrage”. <i>Journal of Finance</i>, 56(6), 2135–2175 (abstract, RePEc/IDEAS).', url: 'https://ideas.repec.org/a/bla/jfinan/v56y2001i6p2135-2175.html', checked: '2026-12-19' },
    { text: 'Fung, W. &amp; Hsieh, D. A. (2001). “The Risk in Hedge Fund Strategies: Theory and Evidence from Trend Followers”. <i>Review of Financial Studies</i>, 14(2), 313–341 (abstract, RePEc/IDEAS).', url: 'https://ideas.repec.org/a/oup/rfinst/v14y2001i2p313-41.html', checked: '2026-12-19' },
    { text: 'Federal Reserve History. “Near Failure of Long-Term Capital Management”.', url: 'https://www.federalreservehistory.org/essays/ltcm-near-failure', checked: '2026-12-19' },
  ],
  checks: [
    // Northfield and the funds
    { what: 'Hedge funds total', value: 110 + 90 + 88, shown: 288 },
    { what: 'Hedge funds weight', value: 288 / 2400 * 100, shown: 12 },
    { what: 'Endowment', value: 2400, shown: 2400 },
    { what: 'Holdings', value: 110 + 90 + 88 - 288, shown: 0 },
    { what: 'Saltire long', value: (1.6 + 0.4) / 2 * 100, shown: 100 },
    { what: 'Saltire short', value: (1.6 - 0.4) / 2 * 100, shown: 60 },
    { what: 'Saltire gross and net', value: 160 + 40, shown: 200 },
    { what: 'Gain on a 10% market rise', value: 0.4 * 10, shown: 4 },
    { what: 'Months', value: HF_NET.saltire.length, shown: 78 },
    // merger arbitrage, by hand
    { what: 'Offer', value: 38, shown: 38.00 }, { what: 'Price', value: 36.9, shown: 36.90 }, { what: 'Dividend', value: 0.75 / 2, shown: 0.375 },
    { what: 'Fallback', value: 30.5, shown: 30.50 }, { what: 'Undisturbed', value: 29, shown: 29.00 }, { what: 'Short rate', value: 3.85, shown: 3.85 },
    { what: 'Shares held', value: 600000, shown: 600000 },
    { what: 'Upside per share', value: 38 + 0.375 - 36.9, shown: 1.475 },
    { what: 'Spread', value: 38 - 36.9, shown: 1.10 },
    { what: 'Spread %', value: (38 / 36.9 - 1) * 100, shown: 2.98 },
    { what: 'Days to close', value: tYears * 365, shown: 184 },
    { what: 'Years to close', value: 184 / 365, shown: 0.5041, tol: 0.00005 },
    { what: 'Return if completes', value: (38.375 / 36.9 - 1) * 100, shown: 4.00 },
    { what: 'Engine agrees: return', value: ARB.ret * 100, shown: 4.00 },
    { what: 'Annualised', value: ((38.375 / 36.9) ** (365 / 184) - 1) * 100, shown: 8.09, tol: 0.006 },
    { what: 'Annualised 1dp', value: ((38.375 / 36.9) ** (365 / 184) - 1) * 100, shown: 8.1, tol: 0.05 },
    { what: 'Downside per share', value: 36.9 - 30.5 - 0.375, shown: 6.025 },
    { what: 'Break return', value: (30.875 / 36.9 - 1) * 100, shown: -16.33 },
    { what: 'Break loss 1dp', value: (1 - 30.875 / 36.9) * 100, shown: 16.3, tol: 0.05 },
    { what: 'Break loss 0dp', value: (1 - 30.875 / 36.9) * 100, shown: 16, tol: 0.5 },
    { what: 'Risk per $1', value: 6.025 / 1.475, shown: 4.08, tol: 0.006 },
    { what: 'Growth factor 1.0385', value: 1.0385, shown: 1.0385 },
    { what: 'Price grown', value: 36.9 * 1.0385 ** (184 / 365), shown: 37.61, tol: 0.006 },
    { what: 'Implied probability', value: (36.9 * 1.0385 ** (184 / 365) - 0.375 - 30.5) / 7.5 * 100, shown: 89.8, tol: 0.05 },
    { what: 'Implied probability 0dp', value: pHand * 100, shown: 90, tol: 0.5 },
    { what: 'Offer + dividend', value: 38.375, shown: 38.375 }, { what: 'Fallback + dividend', value: 30.875, shown: 30.875 },
    { what: 'Position value', value: 0.6 * 36.9, shown: 22.14 },
    { what: 'Position share of AUM', value: 0.6 * 36.9 / 1800 * 100, shown: 1.23 },
    { what: 'Kittiwake AUM', value: 1800, shown: 1800 },
    { what: 'Position gain', value: 0.6 * 1.475, shown: 0.885 },
    { what: 'Position loss', value: 0.6 * 6.025, shown: 3.615 },
    { what: 'Mitchell–Pulvino deals and years', value: 4750 + 1963 + 1998, shown: 8711 },
    { what: 'Mitchell–Pulvino excess', value: 4, shown: 4 },
    // regressions (own least squares)
    ...ids.flatMap((id) => [
      { what: `${id} market beta`, value: regI[id].b[1], shown: +REG[id].betas[0].beta.toFixed(2) },
      { what: `${id} bond beta`, value: regI[id].b[2], shown: +REG[id].betas[1].beta.toFixed(2) },
      { what: `${id} commodity beta`, value: regI[id].b[3], shown: +REG[id].betas[2].beta.toFixed(2) },
      { what: `${id} alpha a year`, value: regI[id].b[0] * 1200, shown: +(REG[id].alphaYear * 100).toFixed(1), tol: 0.05 },
      { what: `${id} R²`, value: regI[id].r2 * 100, shown: +(REG[id].r2 * 100).toFixed(0), tol: 0.5 },
    ]),
    { what: 'Saltire beta t', value: REG.saltire.betas[0].t, shown: 7.7, tol: 0.05 },
    { what: 'Saltire alpha t', value: REG.saltire.alphaT, shown: 0.8, tol: 0.05 },
    { what: 'Kittiwake market t', value: REG.kittiwake.betas[0].t, shown: 3.8, tol: 0.05 },
    { what: 'Saltire beta 0dp %', value: regI.saltire.b[1] * 100, shown: 36, tol: 0.5 },
    { what: 'Bills share', value: (1 - regI.saltire.b[1]) * 100, shown: 64, tol: 0.5 },
    // fees
    { what: 'SEC fee range', value: 1 + 2 + 20, shown: 23 },
    ...ids.flatMap((id) => [
      { what: `${id} gross`, value: grossI[id] * 100, shown: +(H.gross[id].mean * 100).toFixed(1), tol: 0.05 },
      { what: `${id} net`, value: netI[id] * 100, shown: +(S[id].mean * 100).toFixed(1), tol: 0.05 },
      { what: `${id} fee drag`, value: (grossI[id] - netI[id]) * 100, shown: +(H.feeDrag[id] * 100).toFixed(1), tol: 0.05 },
    ]),
    { what: 'Fee terms', value: 2 + 20 + 1.5 + 15 + 2 + 20, shown: 60.5 },
    { what: 'Replicating portfolio', value: geoYear(repI) * 100, shown: 7.1, tol: 0.05 },
    { what: 'Saltire over replication', value: (netI.saltire - geoYear(repI)) * 100, shown: 1.6, tol: 0.05 },
    { what: 'Saltire fee $m', value: (grossI.saltire - netI.saltire) * 110, shown: 4.8, tol: 0.05 },
    { what: 'Bills a year', value: geoYear(billsHF) * 100, shown: 4.5, tol: 0.05 },
    { what: 'Market a year', value: geoYear(mktHF) * 100, shown: 11.2, tol: 0.05 },
    // fund of funds
    { what: 'FoF fees', value: 1 + 10, shown: 11 },
    { what: 'Direct portfolio', value: geoYear(portI) * 100, shown: 7.3, tol: 0.05 },
    { what: 'Via fund of funds', value: geoYear(fofI.net) * 100, shown: 5.6, tol: 0.05 },
    { what: 'FoF cost', value: (geoYear(portI) - geoYear(fofI.net)) * 100, shown: 1.7, tol: 0.05 },
    // risk table (own statistics)
    ...ids.flatMap((id) => [
      { what: `${id} vol`, value: sd(HF_NET[id]) * Math.sqrt(12) * 100, shown: +(S[id].vol * 100).toFixed(1), tol: 0.05 },
      { what: `${id} Sharpe`, value: sharpeI(HF_NET[id]), shown: +S[id].sharpe.toFixed(2) },
      { what: `${id} drawdown`, value: ddI(HF_NET[id]) * 100, shown: +(S[id].maxDrawdown * 100).toFixed(1), tol: 0.05 },
      { what: `${id} Sortino`, value: sortinoI(HF_NET[id]), shown: +S[id].sortino.toFixed(2) },
      { what: `${id} skew`, value: skewI(HF_NET[id]), shown: +S[id].skew.toFixed(2) },
      { what: `${id} kurtosis`, value: kurtI(HF_NET[id]), shown: +S[id].kurtosis.toFixed(2) },
      { what: `${id} October 2028`, value: HF_NET[id][crisisAt] * 100, shown: +(S[id].crisis * 100).toFixed(1), tol: 0.05 },
    ]),
    { what: 'FoF vol', value: sd(fofI.net) * Math.sqrt(12) * 100, shown: +(S.fundOfFunds.vol * 100).toFixed(1), tol: 0.05 },
    { what: 'FoF Sharpe', value: sharpeI(fofI.net), shown: +S.fundOfFunds.sharpe.toFixed(2) },
    { what: 'FoF drawdown', value: ddI(fofI.net) * 100, shown: +(S.fundOfFunds.maxDrawdown * 100).toFixed(1), tol: 0.05 },
    { what: 'Market vol', value: sd(mktHF) * Math.sqrt(12) * 100, shown: 14.1, tol: 0.05 },
    { what: 'Market Sharpe', value: sharpeI(mktHF), shown: 0.51 },
    { what: 'Market drawdown', value: ddI(mktHF) * 100, shown: -19.4, tol: 0.05 },
    { what: 'Market Sortino', value: sortinoI(mktHF), shown: 1.40 },
    { what: 'Market skew', value: skewI(mktHF), shown: 0.05 },
    { what: 'Market kurtosis', value: kurtI(mktHF), shown: 2.15 },
    { what: 'Market October 2028', value: mktHF[crisisAt] * 100, shown: -10.7, tol: 0.05 },
    { what: 'Kittiwake crisis 0dp', value: -HF_NET.kittiwake[crisisAt] * 100, shown: 5, tol: 0.5 },
    // LTCM (Federal Reserve History)
    { what: 'LTCM debt per $1', value: 30, shown: 30 }, { what: 'LTCM August loss', value: 44, shown: 44 },
    { what: 'LTCM rescue', value: 3.6, shown: 3.6 }, { what: 'LTCM firms', value: 14, shown: 14 }, { what: 'LTCM stake', value: 90, shown: 90 },
    { what: 'LTCM dates', value: 1997 + 1998 + 23, shown: 4018 },
    // the fee example (independent loop)
    { what: 'Example start', value: 100, shown: 100 },
    { what: 'Example gross path', value: 25 - 20 + 30, shown: 35 },
    { what: 'Year 1 before fees', value: 100 * 1.25, shown: 125.0, tol: 0.05 },
    { what: 'Year 1 mgmt', value: 0.02 * 100, shown: 2.00 },
    { what: 'Year 1 before perf', value: 125 - 2, shown: 123.00 },
    { what: 'Year 1 gain', value: 123 - 100, shown: 23.00 },
    { what: 'Year 1 perf fee', value: 0.2 * 23, shown: 4.60 },
    { what: 'Year 1 value', value: 123 - 4.6, shown: 118.40 },
    { what: 'Year 1 net', value: (118.4 / 100 - 1) * 100, shown: 18.4, tol: 0.05 },
    { what: 'Year 2 mgmt', value: 0.02 * 118.4, shown: 2.37, tol: 0.006 },
    { what: 'Year 2 value', value: 118.4 * 0.8 - 0.02 * 118.4, shown: 92.35, tol: 0.006 },
    { what: 'Year 2 net', value: (0.78 - 1) * 100, shown: -22.0, tol: 0.05 },
    { what: 'Year 3 mgmt', value: 0.02 * 92.352, shown: 1.85, tol: 0.006 },
    { what: 'Year 3 value', value: 92.352 * 1.3 - 0.02 * 92.352, shown: 118.21, tol: 0.006 },
    { what: 'Year 3 net', value: (1.28 - 1) * 100, shown: 28.0, tol: 0.05 },
    { what: 'Year 3 gain', value: 92.352 * 1.28 - 92.352, shown: 25.86, tol: 0.006 },
    { what: 'Year 3 fee without HWM', value: 0.2 * 92.352 * 0.28, shown: 5.17, tol: 0.006 },
    { what: 'Year 3 net without HWM', value: (1.28 - 0.2 * 0.28 - 1) * 100, shown: 22.4, tol: 0.05 },
    { what: 'Independent loop agrees (year 3 value)', value: feesI(EX.gross, { mgmt: 0.02, perf: 0.2, every: 1, perYear: 1 }).end * 100, shown: 118.21, tol: 0.006 },
    { what: 'Total mgmt', value: 2 + 2.368 + 1.84704, shown: 6.22, tol: 0.006 },
    { what: 'Gross end', value: 100 * 1.25 * 0.8 * 1.3, shown: 130.00 },
    { what: 'Fees taken', value: 130 - 118.21056, shown: 11.79, tol: 0.006 },
    { what: 'Gross gain', value: 30, shown: 30.00 },
    { what: 'Net gain', value: 18.21056, shown: 18.21, tol: 0.006 },
    { what: 'Perf fee share of gain', value: 4.6 / (18.21056 + 4.6) * 100, shown: 20.2, tol: 0.05 },
    { what: 'Gain before perf fee', value: 18.21056 + 4.6, shown: 22.81, tol: 0.006 },
    { what: 'Saltire October 2028 beta-only prediction', value: -betaSal * mktHF[crisisAt] * 100, shown: 3.9, tol: 0.05 },
    { what: 'Saltire October 2028', value: -HF_NET.saltire[crisisAt] * 100, shown: 4.7, tol: 0.05 },
    { what: 'Perf rate', value: 20, shown: 20 }, { what: 'Mgmt rate', value: 2, shown: 2 },
  ],
};

function f4(x) { return x.toFixed(4); }
