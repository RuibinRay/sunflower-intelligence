// due-diligence-and-allocation.js — F11 · Due diligence and portfolio allocation. Content only; exercises are in
// due-diligence-and-allocation.ex.js.
// Figures from case.js: NORTHFIELD, SHORT_RATE, ASHGROVE, HEDGE_FUNDS, TERN, CREDIT_PACING, QUARTERS, QSERIES and SERIES
// (SIMULATED), SMOOTHING and DERIVED (northfield: spending, unfunded commitments, the denominator effect and the
// stress-year liquidity test; pacing: the Takahashi–Alexander example and the private-credit plans). Two inputs are
// defined in this lesson and are fictional: Northfield's capital-market assumptions (CMA) for the allocation example and
// its rebalancing ranges (RANGE). Every number is computed here and restated in `checks`.
import { NORTHFIELD, REAL_ESTATE_HOLDINGS, REAL_ASSETS_HOLDINGS, SHORT_RATE, ASHGROVE, HEDGE_FUNDS, TERN, IRONBRIDGE, CREDIT_PACING, QUARTERS, QSERIES, SERIES, SMOOTHING, DERIVED as D } from './case.js?v=51';
import * as AL from '../../../core/alts.js?v=51';

const f = (x, d = 1) => x.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const pc = (x, d = 1) => (x * 100).toFixed(d);
const sg = (x, d = 1) => (x < 0 ? `−${f(-x, d)}` : f(x, d));          // a number with a real minus sign

const N = NORTHFIELD, ND = D.northfield, cls = Object.fromEntries(N.classes.map((c) => [c.id, c]));
// ---- inputs defined in this lesson (fictional): Northfield's capital-market assumptions and rebalancing ranges
const CMA = { publicEquity: 0.085, bonds: 0.048, buyouts: 0.105, realEstate: 0.07 };
const RANGE = 0.03;                     // each private class may drift 3 points either side of its policy weight

// ---- allocation: four asset classes, quarterly 2013-Q2 to 2029-Q2 (SIMULATED), reported against unsmoothed risk
const q = (r) => QUARTERS.map((_, k) => r.slice(3 * k, 3 * k + 3).reduce((p, x) => p * (1 + x), 1) - 1);
const qMkt = q(SERIES.market).slice(1), qBond = q(SERIES.bonds).slice(1);
const peRep = QSERIES.peReported.slice(1), reRep = QSERIES.reReported.slice(1);
const peUns = AL.geltnerUnsmooth(QSERIES.peReported, SMOOTHING.pe), reUns = AL.geltnerUnsmooth(QSERIES.reReported, SMOOTHING.re);
const covA = (cols) => cols.map((a) => cols.map((b) => { const ma = AL.mean(a), mb = AL.mean(b); return a.reduce((s, x, i) => s + (x - ma) * (b[i] - mb), 0) / (a.length - 1) * 4; }));
const Vrep = covA([qMkt, qBond, peRep, reRep]), Vuns = covA([qMkt, qBond, peUns, reUns]);
const mu = [CMA.publicEquity, CMA.bonds, CMA.buyouts, CMA.realEstate];
const names = ['Public equity', 'Bonds', 'Buyouts', 'Real estate'];
const vol = (w, V) => Math.sqrt(AL.portVar(w, V));
const sharpe = (w, V) => (AL.portRet(w, mu) - SHORT_RATE) / vol(w, V);
const wRep = AL.maxSharpe(mu, Vrep, SHORT_RATE), wUns = AL.maxSharpe(mu, Vuns, SHORT_RATE);
const illiq = (w) => w[2] + w[3];
const pol = [cls.publicEquity.policy, cls.bonds.policy, cls.buyouts.policy, cls.realEstate.policy];
const polSum = pol.reduce((a, b) => a + b, 0), wPol = pol.map((x) => x / polSum);
const sdA = (V, i) => Math.sqrt(V[i][i]);

// ---- liquidity and the denominator effect
const LQ = ND.liquidity, DN = ND.denominator;
const capCalls = 0.35 * ND.unfunded, dists = 0.05 * ND.privateValue;
const buy = ND.byClass.buyouts.value, buyAfter = buy * (1 - 0.08) / DN.total;
const pubValue = N.total - ND.privateValue;

// ---- pacing: the Takahashi–Alexander example and the private-credit programme
const TA = D.pacing.ta, ta = TA.rows;
const trough = ta.reduce((m, r) => (r.cumulativeNet < m.cumulativeNet ? r : m), ta[0]);
const firstPos = ta.find((r) => r.cumulativeNet > 0);
const navPeak = ta.reduce((m, r) => (r.nav > m.nav ? r : m), ta[0]);
const P0 = D.pacing.credit.plan0.rows, H = D.pacing.credit.horizon, HR = H.plan.rows;
const PK = AL.pacingSolve({ ...CREDIT_PACING, mode: 'peak', hi: 400 }), PKR = PK.plan.rows;
const hPeak = HR.reduce((m, r) => (r.weight > m.weight ? r : m), HR[0]);
const hMin = HR.reduce((m, r) => (r.weight < m.weight ? r : m), HR[0]);
const credNow = cls.privateCredit.actual, credTarget = CREDIT_PACING.target;
const credUnfundedNow = cls.privateCredit.unfunded;
const fund = CREDIT_PACING.fund;
// the simple example: the first two years of the Takahashi–Alexander fund
const y2Grown = ta[0].nav * 1.12;
// one $100 commitment to a direct-lending fund with the pacing model's inputs: its NAV never reaches the commitment
const credOne = AL.takahashiAlexander({ commitment: 100, years: fund.life, ...fund }).rows;
const credPeak = credOne.reduce((m, r) => (r.nav > m.nav ? r : m), credOne[0]);

export default {
  slug: 'due-diligence-and-allocation',
  title: 'Due diligence and portfolio allocation',
  blurb: 'Before Northfield commits another dollar it must check the managers, measure risk with unsmoothed returns, keep enough liquidity for a bad year, and pace its commitments so private credit reaches its target without overshooting. Learn investment and operational due diligence, the Takahashi–Alexander model and the denominator effect, and write the recommendation.',
  status: 'reviewed',
  objectives: [
    'Distinguish investment from operational due diligence and identify the operational red flags that a fraud such as Madoff’s displayed.',
    'Explain why an allocation to private assets must use unsmoothed risk, and compare optimised portfolios built with reported and unsmoothed returns.',
    'Calculate a stress-year liquidity coverage ratio and the denominator effect of a fall in public markets.',
    'Calculate a private fund’s calls, distributions and NAV with the Takahashi–Alexander model and describe its J-curve.',
    'Design a commitment-pacing plan that brings an allocation to its target and stays within its range, and recommend how to rebalance.',
  ],
  prerequisites: [
    { lesson: 'f11/smoothed-returns-and-biases', why: 'Unsmoothed volatility and correlation for Ashgrove and the buyout portfolio.' },
    { lesson: 'f11/fund-structures-fees-and-carry', why: 'Commitments, capital calls and distributions in a limited partnership.' },
    { lesson: 'f11/measuring-private-returns', why: 'The J-curve and how a fund’s track record is measured.' },
    { lesson: 'f06/efficient-portfolios', why: 'The efficient frontier and the maximum-Sharpe portfolio.' },
  ],
  case: 'lantern',
  concept: [
    { case: `September 2029. Northfield University Endowment’s investment committee meets in October to approve next year’s plan. On 30 June 2029 the endowment was worth $${f(N.total, 0)} million, it spends ${pc(N.spendingRate)}% a year of a trailing average value ($${f(ND.spending)} million this year), and it has $${f(ND.unfunded, 0)} million of commitments that its private funds can call at any time. Private credit is at ${pc(credNow)}% against a ${pc(credTarget, 0)}% target; buyouts are at ${pc(cls.buyouts.actual)}% against ${pc(cls.buyouts.policy, 0)}%. The chief investment officer has asked you, the analyst, for a recommendation. (Northfield and its managers are fictional.)` },
    { p: 'An allocation to alternatives is three decisions, not one. The first is <b>which managers</b>: a manager can fail through fraud or poor operations as well as poor investing, and money committed to a fund that lasts ten years or more cannot be taken back, so each one must be investigated before money is committed. The second is <b>how much</b>: a policy weight for each asset class, set with honest estimates of risk and with enough liquidity to survive a bad year. The third is <b>how to get there</b>: private funds draw money over several years and return it over several more, so a target weight is reached by a schedule of commitments, not by a single purchase.' },
    { table: {
      caption: 'Northfield University Endowment on 30 June 2029 (fictional)',
      head: ['Asset class', 'Policy', 'Actual', 'Value ($m)', 'Unfunded commitments ($m)'],
      rows: N.classes.map((c) => [c.name, `${pc(c.policy)}%`, `${pc(c.actual)}%`, f(ND.byClass[c.id].value, 0), c.unfunded ? f(c.unfunded, 0) : '–']),
      align: ['l', 'r', 'r', 'r', 'r'],
      foot: [['Total', '100.0%', '100.0%', f(N.total, 0), f(ND.unfunded, 0)]],
    } },
  ],
  theory: [
    { h: 'Investment due diligence' },
    { p: 'Investment <g>due diligence</g> on a fund manager asks whether the manager can earn the returns it promises, and whether the investor will receive them. The questions are the same for a buyout fund, a credit fund or a hedge fund:' },
    { list: [
      '<b>Track record.</b> Net returns by fund and by deal, measured as the measuring-private-returns lesson describes (IRR, TVPI, DPI, a public market equivalent), with realised and unrealised results kept apart. For hedge funds, real-time audited monthly returns, unsmoothed if the fund holds illiquid assets, and their autocorrelation.',
      '<b>Team.</b> Who made the decisions behind the record, whether they are still there, how carried interest is shared, and what happens if a key person leaves.',
      '<b>Strategy.</b> Where the returns come from, whether that source can last, and whether the fund’s size still suits it. A strategy that cannot be explained cannot be monitored.',
      '<b>Terms and alignment.</b> Fees, carry, preferred return, the GP’s own commitment, liquidity terms (lock-ups, notice, gates) and governance. The Institutional Limited Partners Association (ILPA) publishes a due diligence questionnaire that standardises the most frequent and important questions investors ask private-equity managers; it was introduced in 2013 and revised as DDQ 2.0 in 2021.',
    ] },
    { h: 'Operational due diligence' },
    { p: '<g>Operational due diligence</g> asks a different question: if the investment strategy works, will the money and the reported numbers be real? A fund can fail through theft, mispriced assets, failed trades or a back office that cannot cope, however good its investments. The core checks:' },
    { list: [
      '<b>Custody.</b> Who holds the assets? An independent custodian, not the manager or an affiliate, should hold securities and cash, and the investor should be able to confirm holdings with it directly.',
      '<b>Administration.</b> An <g>independent administrator</g> should calculate the fund’s NAV, keep its books and process subscriptions and redemptions, so that the manager does not report its own performance.',
      '<b>Audit.</b> A recognised audit firm with the staff and experience to audit a fund of this size and complexity.',
      '<b>Valuation policy.</b> Who values hard-to-price assets, how often, against what evidence, and who can override the manager. A smoothed return series, as in the previous lesson, is a question for this review.',
      '<b>Compliance, conflicts and controls.</b> Personal trading, allocation of deals between funds, cash controls (who can move money, with whose signature), technology and business continuity.',
    ] },
    { callout: 'warn', title: 'Madoff: what due diligence should catch', html: 'Bernard Madoff ran a Ponzi scheme through his firm’s investment advisory business until he confessed in December 2008. The SEC’s Inspector General found that between June 1992 and December 2008 the SEC received six substantive complaints raising significant red flags, and that despite three examinations and two investigations a thorough and competent one was never performed; in particular, the SEC never verified Madoff’s trading through an independent third party. The red flags included unusually consistent returns, a strategy with no correlation to the overall equity market, and a claimed volume of options trading that exchange volumes could not support and for which no counterparties could be found. The report also found that numerous private firms, doing basic due diligence without any power to compel information, concluded that an investment with Madoff was unwise. In March 2009 the SEC sued his auditor, David Friehling, and his accounting firm, alleging that they had not performed a meaningful audit or any procedures to confirm that the securities Madoff’s firm said it held for customers existed. Every one of those failures is on the operational checklist above.' },
    { p: 'Operational problems also show up in the data, which is one reason studies of hedge-fund disclosure matter. Brown, Goetzmann, Liang and Schwarz (2008) used the Form ADV filings that an SEC rule, since overturned, required of hedge funds and found that operational risk did not affect how investors’ money flowed in response to performance: investors either lacked the information or treated it as immaterial. An endowment that does its own operational review does not depend on either.' },
    { p: `For Northfield’s managers, the case already answers some of these questions. Ashgrove is valued by ${ASHGROVE.valuation}, which is good practice but is exactly why its returns are smoothed. Saltire’s liquidity terms are ${HEDGE_FUNDS.saltire.liquidity}; Kittiwake’s are ${HEDGE_FUNDS.kittiwake.liquidity}, so neither can be counted on for cash in a hurry. Tern II borrows through ${TERN.fund.facility}, which makes its lenders a second set of eyes on its valuations and a second claim on its assets.` },
    { h: 'Building the allocation with unsmoothed risk' },
    { p: `A mean–variance optimiser chooses the weights with the best expected return for their risk, as in F06. It needs expected returns, which are judgements, and a covariance matrix, which is usually estimated from history. For private assets the history is smoothed, and the optimiser cannot tell. To see what that does, take four of Northfield’s asset classes with the SIMULATED quarterly series from the second quarter of 2013 to the second quarter of 2029 (${peRep.length} quarters, so that reported and unsmoothed returns cover the same dates) and the investment office’s capital-market assumptions (fictional, set for this lesson, and more cautious about public equity than the 5.5% premium F10 used for valuation): public equity ${pc(CMA.publicEquity)}%, bonds ${pc(CMA.bonds)}%, buyouts ${pc(CMA.buyouts)}% and real estate ${pc(CMA.realEstate)}% a year, with cash at ${pc(SHORT_RATE, 2)}%.` },
    { table: {
      caption: 'The maximum-Sharpe portfolio of four asset classes (fictional assumptions; SIMULATED risk estimates)',
      head: ['', 'Public equity', 'Bonds', 'Buyouts', 'Real estate', 'Volatility, reported risk', 'Volatility, unsmoothed risk', 'Sharpe ratio, unsmoothed risk'],
      rows: [
        ['Volatility of each class: reported', `${pc(sdA(Vrep, 0))}%`, `${pc(sdA(Vrep, 1))}%`, `${pc(sdA(Vrep, 2))}%`, `${pc(sdA(Vrep, 3))}%`, '', '', ''],
        ['Volatility of each class: unsmoothed', `${pc(sdA(Vuns, 0))}%`, `${pc(sdA(Vuns, 1))}%`, `${pc(sdA(Vuns, 2))}%`, `${pc(sdA(Vuns, 3))}%`, '', '', ''],
        ['Optimised on reported risk', ...wRep.map((w) => `${pc(w, 0)}%`), `${pc(vol(wRep, Vrep))}%`, `${pc(vol(wRep, Vuns))}%`, f(sharpe(wRep, Vuns), 2)],
        ['Optimised on unsmoothed risk', ...wUns.map((w) => `${pc(w, 0)}%`), `${pc(vol(wUns, Vrep))}%`, `${pc(vol(wUns, Vuns))}%`, f(sharpe(wUns, Vuns), 2)],
        ['Northfield’s policy weights, rescaled', ...wPol.map((w) => `${pc(w, 0)}%`), `${pc(vol(wPol, Vrep))}%`, `${pc(vol(wPol, Vuns))}%`, f(sharpe(wPol, Vuns), 2)],
      ],
      align: ['l', 'r', 'r', 'r', 'r', 'r', 'r', 'r'],
      note: 'Long-only maximum-Sharpe portfolios (alts.js maxSharpe). The policy row rescales Northfield’s 30%, 12%, 15% and 9% to sum to 100%.',
    } },
    { p: `On reported risk the optimiser puts ${pc(illiq(wRep), 0)}% in buyouts and real estate and nothing in public equity or bonds, and believes the result has a volatility of ${pc(vol(wRep, Vrep))}% and a Sharpe ratio of ${f(sharpe(wRep, Vrep), 2)}. Measured with unsmoothed risk the same portfolio has a volatility of ${pc(vol(wRep, Vuns))}% and a Sharpe ratio of ${f(sharpe(wRep, Vuns), 2)}, about the same as the best portfolio on unsmoothed risk (${f(sharpe(wUns, Vuns), 2)}). Here, then, the damage is less to the return per unit of risk than to the risk itself (with other assumptions the reported-risk portfolio can also have a clearly worse true Sharpe ratio): the committee would believe it was taking ${pc(vol(wRep, Vrep))}% volatility and take ${pc(vol(wRep, Vuns))}%, twice as much, all of it in assets that cannot be sold quickly. On unsmoothed risk the optimiser moves ${pc(wUns[1], 0)}% into bonds, but still puts ${pc(illiq(wUns), 0)}% into the two illiquid classes. And Northfield’s own policy mix of these four classes has a volatility of ${pc(vol(wPol, Vuns))}%, not the ${pc(vol(wPol, Vrep))}% that reported returns suggest.` },
    { p: 'Two lessons follow. Unsmoothed risk is necessary: without it the optimiser treats appraisal lag as diversification. It is not sufficient: even honest volatilities leave out what makes private assets hard to hold, which is that they cannot be sold on demand. That is why endowments use an optimiser to inform a policy portfolio rather than to set it, with <b>sensible constraints</b>: a ceiling on illiquid assets set by a liquidity budget, ranges around each policy weight, minimums for the liquid assets that pay the bills, and expected returns that are stress-tested rather than trusted.' },
    { h: 'The liquidity budget' },
    { p: `Northfield must be able to pay a year’s spending and meet its <g>capital call</g>s in a bad year without selling private assets at a discount. The stress test the committee uses: public equity falls 30%, bonds gain 3%, the private funds call 35% of the $${f(ND.unfunded, 0)} million unfunded ($${f(capCalls, 0)} million) and distribute only 5% of their $${f(ND.privateValue, 0)} million value ($${f(dists, 1)} million). The need is $${f(ND.spending)} + $${f(capCalls, 0)} − $${f(dists, 1)} = $${f(LQ.need, 1)} million.` },
    { table: {
      caption: 'Northfield’s stress-year liquidity test (fictional)',
      head: ['Liquid asset', 'Value now ($m)', 'Shock', 'Value after ($m)'],
      rows: LQ.rows.map((r) => [r.name, f(r.value, 0), `${r.shock < 0 ? '−' : r.shock > 0 ? '+' : ''}${pc(Math.abs(r.shock), 0)}%`, f(r.after, 2)]),
      align: ['l', 'r', 'r', 'r'],
      foot: [['Available', f(LQ.rows.reduce((s, r) => s + r.value, 0), 0), '', f(LQ.available, 2)]],
      note: `Coverage = $${f(LQ.available, 2)} million ÷ $${f(LQ.need, 1)} million = ${f(LQ.coverage, 2)}×. Hedge funds are left out: their gates and notice periods mean they cannot be counted on in a stress year. The listed REIT and commodity index funds are left out too, which makes the test a little conservative.`,
    } },
    { p: `A coverage of ${f(LQ.coverage, 2)}× leaves a surplus of $${f(LQ.surplus, 1)} million: Northfield is not short of liquidity. The test is a budget, not a verdict: every new commitment adds to the unfunded total and so to the stress-year calls, and the budget says how much more can be committed before coverage falls to the minimum the committee sets.` },
    { h: 'The denominator effect' },
    { p: `Private assets are valued with a lag, so when public markets fall the private share of a portfolio rises even though nothing has been bought. Cambridge Associates (2024) describes the <g>denominator effect</g> this way, as public market corrections shrinking total portfolio value while private valuations lag, pushing the private allocation above its target. Northfield’s illiquid assets are $${f(ND.privateValue, 0)} million (its buyouts, venture, real estate, private credit and real assets, less the $${f(REAL_ESTATE_HOLDINGS.reitFund.value, 0)} million listed REIT fund and the $${f(REAL_ASSETS_HOLDINGS.commodityFund.value, 0)} million commodity index fund, which trade every day), ${pc(DN.before)}% of the total. Suppose Northfield’s policy (fictional) lets each private class drift ±${pc(RANGE, 0)} points around its policy weight. If everything else ($${f(pubValue, 0)} million of public equity, bonds, hedge funds, the two listed funds and cash, taken together) falls 25% and private valuations only 8%, the private share rises to ${pc(DN.after)}%, up ${pc(DN.change)} points, and buyouts alone go from ${pc(cls.buyouts.actual)}% to ${pc(buyAfter)}%, above the ${pc(cls.buyouts.policy + RANGE, 0)}% top of their range.` },
    { p: 'The tempting responses are the costly ones: selling private fund interests in the secondary market at a discount, or stopping new commitments altogether, which leaves a missing vintage and a gap in the allocation a few years later. Cambridge Associates argues that the effect is uncommon and usually short-lived, and that overestimating it can stop investors holding the private allocations that suit them; it suggests soft and hard limits for the private allocation rather than a single line. The answer is to plan for it in advance: wide enough rebalancing ranges for private assets, and pacing that does not assume public markets will always rise.' },
    { h: 'Commitment pacing: the Takahashi–Alexander model' },
    { p: 'A commitment is not an investment. A fund calls the money over its first few years and returns it as it sells, so the commitment needed to reach a target weight depends on how fast money goes out and comes back. Dean Takahashi and Seth Alexander published a simple model of this, the <g>Takahashi–Alexander model</g>, in 2002, in the <i>Journal of Portfolio Management</i>. Each year:' },
    { math: String.raw`C_t = RC_t \times (\text{commitment} - \text{paid in}), \qquad D_t = RD_t \times NAV_{t-1}(1+G), \qquad NAV_t = NAV_{t-1}(1+G) + C_t - D_t` },
    { p: 'The contribution rate RC<sub>t</sub> is the share of the uncalled commitment called in year t; the distribution rate RD<sub>t</sub> = max(Y, (t ÷ L)<sup>B</sup>) rises with the fund’s age t towards 1 at the end of its life L; the bow B delays distributions; G is the growth of the fund’s assets; and the yield Y is a minimum payout, such as interest on loans. The model is deterministic: it describes the expected path, not the uncertainty around it.' },
    { p: `For a buyout-style fund with a $100 commitment called at ${TA.rows.slice(0, 4).map((r) => pc(r.rc, 1)).join('%, ')}% of the uncalled amount in its first four years, a 12-year life, a bow of 2.5 and 12% growth, the investor pays in $${f(TA.totalContributed, 0)} over four years and receives $${f(TA.totalDistributed)} over twelve. Its cumulative net cash flow bottoms at −$${f(-trough.cumulativeNet)} in year ${trough.year} and turns positive in year ${firstPos.year}: the <g>J-curve</g>. The fund’s NAV peaks at $${f(navPeak.nav)} in year ${navPeak.year}; that is above the $100 committed only because 12% a year compounds on money called early while almost nothing is paid out before year 5. Its NAV is $${f(ta[0].nav)} after one year and $${f(ta[1].nav)} after two, so the commitment takes years to reach full exposure. A direct-lending fund, which pays out from its second year and returns capital fast, never gets close: with the inputs used for Northfield’s private credit below, a $100 commitment peaks at a NAV of $${f(credPeak.nav)} in year ${credPeak.year}.` },
    { h: 'Pacing Northfield’s private credit' },
    { p: `<g>Commitment pacing</g> turns the model into a plan. Northfield’s private-credit funds are worth $${f(ND.byClass.privateCredit.value, 0)} million (${pc(credNow)}%) with $${f(credUnfundedNow, 0)} million still to be called. Direct-lending funds pay interest from the start (a yield of ${pc(fund.yield, 0)}% in the model), call quickly (${fund.contributionRates.map((x) => pc(x, 0)).join('%, ')}% of the uncalled amount in years 1–3) and last about ${fund.life} years. Total assets are assumed to grow ${pc(CREDIT_PACING.growth)}% a year. The case’s pacing model gives three plans over ${CREDIT_PACING.years} years:` },
    { table: {
      caption: 'Private credit as a share of Northfield’s assets, by plan (fictional)',
      head: ['Year', ...P0.map((r) => String(r.year))],
      rows: [
        ['No new commitments', ...P0.map((r) => `${pc(r.weight, 2)}%`)],
        [`$${f(PK.commitment)}m a year (never above ${pc(credTarget, 0)}%)`, ...PKR.map((r) => `${pc(r.weight, 2)}%`)],
        [`$${f(H.commitment)}m a year (${pc(credTarget, 0)}% in year 4)`, ...HR.map((r) => `${pc(r.weight, 2)}%`)],
      ],
      align: ['l', 'r', 'r', 'r', 'r', 'r', 'r'],
    } },
    { p: `With no new commitments private credit rises briefly to ${pc(P0[0].weight, 2)}% as the last $${f(credUnfundedNow, 0)} million is called, then falls to ${pc(P0[2].weight, 2)}% by year 3, because credit funds return capital fast. The largest constant commitment that never takes the weight above ${pc(credTarget, 0)}% is only $${f(PK.commitment)} million a year, and it leaves the weight at ${pc(PKR.at(-1).weight, 2)}% in year ${PKR.at(-1).year}: the first year’s calls on old commitments bind, so a rule of never overshooting starves the programme. $${f(H.commitment)} million a year reaches ${pc(HR[3].weight, 2)}% in year 4 and stays between ${pc(hMin.weight, 2)}% and ${pc(hPeak.weight, 2)}%, inside the ±${pc(RANGE, 0)}-point range around the target. Its unfunded commitments settle at $${f(HR.at(-1).unfunded)} million, below today’s $${f(credUnfundedNow, 0)} million, so the plan does not strain the liquidity budget.` },
    { callout: 'key', title: 'Pace with ranges, not points', html: 'No constant commitment can hold a private allocation exactly on target, because old funds call and return money on their own schedules. Choose the plan that reaches the target in a reasonable time and stays inside the policy range, check it against the liquidity budget and a market fall, and revisit it every year as values change.' },
    { h: 'Rebalancing' },
    { p: `Liquid assets can be moved back inside their <g>rebalancing range</g> in a day; private ones only by changing the pace of commitments, or, at a price, by selling fund interests. Northfield’s buyouts are ${pc(cls.buyouts.actual - cls.buyouts.policy)} points over their ${pc(cls.buyouts.policy, 0)}% policy, inside the ±${pc(RANGE, 0)}-point range but near its top, and a 25% fall in public markets would push them through it. The cheap rebalancing tool is to slow new buyout commitments and let distributions bring the weight down. Real assets are ${pc(cls.realAssets.policy - cls.realAssets.actual)} point under and private credit ${pc(credTarget - credNow)} point under; both are filled by commitments. The liquid classes rebalance around them: bonds are ${pc(cls.bonds.policy - cls.bonds.actual)} points under their policy weight and are the natural place for cash that private assets return.` },
  ],
  formulas: [
    { id: 'da-ta-calls', name: 'Takahashi–Alexander contributions',
      tex: String.raw`C_t = RC_t \times (\text{commitment} - \text{paid in}_{t-1})`,
      where: [[String.raw`C_t`, 'Capital called in year t', '$'], [String.raw`RC_t`, 'Contribution rate: share of the uncalled commitment called in year t', '%'], [String.raw`\text{paid in}_{t-1}`, 'Capital called before year t', '$']],
      assumptions: 'The rate for later years repeats the last one; a final rate of 100% calls everything left.' },
    { id: 'da-ta-dist', name: 'Takahashi–Alexander distributions and NAV',
      tex: String.raw`D_t = \max\!\left(Y, \left(\tfrac{t}{L}\right)^{B}\right) NAV_{t-1}(1+G), \qquad NAV_t = NAV_{t-1}(1+G) + C_t - D_t`,
      where: [[String.raw`D_t`, 'Distributions in year t', '$'], [String.raw`NAV_t`, 'Net asset value at the end of year t', '$'], [String.raw`Y`, 'Yield: minimum distribution rate', '%'], [String.raw`t`, 'Fund age in years', 'years'], [String.raw`L`, 'Fund life; the distribution rate is 100% from year L', 'years'], [String.raw`B`, 'Bow: higher values delay distributions', ''], [String.raw`G`, 'Growth of the fund’s assets each year', '%'], [String.raw`C_t`, 'Capital called in year t', '$']],
      assumptions: 'Deterministic; one growth rate; distributions at year-end after growth.' },
    { id: 'da-denominator', name: 'Private share after a market fall',
      tex: String.raw`w'_{p} = \frac{P(1+s_p)}{P(1+s_p) + Q(1+s_q)}`,
      where: [[String.raw`w'_p`, 'Private assets’ share after the shock', '%'], [String.raw`P,\ Q`, 'Private and public assets before the shock', '$'], [String.raw`s_p,\ s_q`, 'Returns on private and public assets in the shock', '%']],
      assumptions: 'No trading, spending or cash flows during the shock.' },
    { id: 'da-liquidity', name: 'Stress-year liquidity coverage',
      tex: String.raw`\text{coverage} = \frac{\sum_i V_i (1+s_i)}{S + C - D}`,
      where: [[String.raw`V_i,\ s_i`, 'Value of each liquid asset and its stress return', '$, %'], [String.raw`S`, 'Spending in the year', '$'], [String.raw`C`, 'Capital calls in the stress year', '$'], [String.raw`D`, 'Distributions received in the stress year', '$']],
      assumptions: 'Coverage above 1 means the year can be met without selling private assets.' },
  ],
  examples: [
    { level: 'simple', title: 'The first two years of a fund', fictional: true,
      setup: `A $100 commitment to a fictional buyout fund: ${pc(ta[0].rc, 0)}% of the uncalled amount is called in year 1 and ${pc(ta[1].rc, 1)}% in year 2; assets grow 12% a year; the fund’s life is 12 years with a bow of 2.5 and no yield. Find the calls, distributions and NAV for years 1 and 2.`,
      steps: [
        `Year 1: call ${pc(ta[0].rc, 0)}% × $100 = $${f(ta[0].contribution, 2)}. Distribution rate (1 ÷ 12)<sup>2.5</sup> = ${ta[0].rd.toFixed(4)}, applied to an opening NAV of zero: $${f(ta[0].distribution, 2)}. NAV $${f(ta[0].nav, 2)}.`,
        `Year 2: call ${pc(ta[1].rc, 1)}% × ($100 − $${f(ta[0].contribution, 0)}) = $${f(ta[1].contribution, 2)}. The NAV grows to $${f(ta[0].nav, 0)} × 1.12 = $${f(y2Grown, 2)}.`,
        `Distribution rate (2 ÷ 12)<sup>2.5</sup> = ${ta[1].rd.toFixed(4)}; distribution ${ta[1].rd.toFixed(4)} × $${f(y2Grown, 2)} = $${f(ta[1].distribution, 2)}. NAV = $${f(y2Grown, 2)} + $${f(ta[1].contribution, 2)} − $${f(ta[1].distribution, 2)} = $${f(ta[1].nav, 2)}.`,
      ],
      answer: `Calls $${f(ta[0].contribution, 2)} and $${f(ta[1].contribution, 2)}; distributions $${f(ta[0].distribution, 2)} and $${f(ta[1].distribution, 2)}; NAV $${f(ta[0].nav, 2)} then $${f(ta[1].nav, 2)}.`,
      interpretation: `After two years the investor has paid $${f(ta[1].paidIn, 2)} and received $${f(ta[1].distribution, 2)}: the start of the J-curve. Distributions only become large after year ${trough.year}, when the distribution rate has risen and the fund has stopped calling.` },
    { level: 'challenging', title: 'Sizing Northfield’s private-credit commitments', fictional: true,
      setup: `Private credit is ${pc(credNow)}% of Northfield’s $${f(N.total, 0)} million, with $${f(credUnfundedNow, 0)} million unfunded, against a ${pc(credTarget, 0)}% target and a ±${pc(RANGE, 0)}-point range. Total assets grow ${pc(CREDIT_PACING.growth)}% a year. How much should Northfield commit each year?`,
      steps: [
        `Without new commitments the old funds call their $${f(credUnfundedNow, 0)} million in year 1 ($${f(P0[0].contributions, 1)} million of calls against $${f(P0[0].distributions, 1)} million of distributions), so the weight is ${pc(P0[0].weight, 2)}%; then distributions dominate and it falls to ${pc(P0[1].weight, 2)}% and ${pc(P0[2].weight, 2)}%.`,
        `Never above ${pc(credTarget, 0)}%: the largest constant commitment is $${f(PK.commitment)} million a year (year 1 is the binding year), leaving ${pc(PKR.at(-1).weight, 2)}% in year ${PKR.at(-1).year}. Far too little.`,
        `On target in year 4: bisection on the constant commitment gives $${f(H.commitment, 2)} million a year. Weights: ${HR.map((r) => `${pc(r.weight, 2)}%`).join(', ')}.`,
        `Range check: the highest weight, ${pc(hPeak.weight, 2)}% in year ${hPeak.year}, and the lowest, ${pc(hMin.weight, 2)}% in year ${hMin.year}, are inside ${pc(credTarget - RANGE, 0)}–${pc(credTarget + RANGE, 0)}%. Unfunded commitments: $${f(HR[0].unfunded)} million after year 1, then $${f(HR[1].unfunded)} million.`,
      ],
      answer: `About $${f(H.commitment, 0)} million a year: private credit reaches ${pc(credTarget, 0)}% in year 4 and stays within its range throughout.`,
      interpretation: `In practice Northfield would make two or three commitments a year to different managers adding up to about $${f(H.commitment, 0)} million, and would rerun the model each year with actual values. The overshoot to ${pc(hPeak.weight, 1)}% in year 1 is the price of not letting the programme run down in years 2 and 3.` },
    { level: 'applied', title: 'A stress year for Northfield', fictional: true,
      setup: `The committee asks what a severe year would do: public assets −25% (−30% for public equity in the liquidity test), private valuations −8%, private funds calling 35% of unfunded commitments and distributing 5% of their value. Northfield’s illiquid assets are $${f(ND.privateValue, 0)} million; its buyouts $${f(buy, 0)} million.`,
      steps: [
        `Liquidity: available $${f(LQ.available, 2)} million (public equity $${f(LQ.rows[0].after, 1)} million, bonds $${f(LQ.rows[1].after, 2)} million, cash $${f(LQ.rows[2].after, 0)} million) against a need of $${f(LQ.need, 1)} million: coverage ${f(LQ.coverage, 2)}×.`,
        `Denominator: private assets become $${f(ND.privateValue * 0.92, 2)} million of $${f(DN.total, 2)} million, ${pc(DN.after, 2)}% against ${pc(DN.before, 2)}% before.`,
        `Buyouts: $${f(buy, 0)} million × 0.92 ÷ $${f(DN.total, 2)} million = ${pc(buyAfter, 2)}%, above the ${pc(cls.buyouts.policy + RANGE, 0)}% top of their range.`,
        `Response: no forced sales (liquidity is ample); slow new buyout commitments; keep the private-credit plan, which is below target and adds income; review the ranges rather than sell at a discount.`,
      ],
      answer: `Northfield can pay its way through the stress year ${f(LQ.coverage, 1)} times over, but buyouts would breach their range at ${pc(buyAfter, 1)}%; the fix is to slow buyout commitments, not to sell.`,
      interpretation: 'The liquidity test and the denominator test answer different questions. The first asks whether Northfield can pay its bills; the second whether its policy will force it to trade at the worst time. A portfolio can pass the first and fail the second, and the cheapest remedy for the second is decided before the crisis, in the pacing plan and the ranges.' },
  ],
  demo: [
    { widget: 'da-pacing', intro: 'Set the yearly private-credit commitment and the growth of Northfield’s total assets. Find a commitment that reaches 7% and stays inside the 4–10% range.' },
    { widget: 'da-jcurve', intro: 'One $100 commitment in the Takahashi–Alexander model. Raise the bow and distributions come later and the J-curve deepens; raise growth and the fund returns more.' },
    { widget: 'da-denominator', intro: 'Shock Northfield’s public and private assets and watch the private share and the buyout weight.' },
  ],
  mistakes: [
    { title: 'Doing only investment due diligence', html: 'A brilliant strategy is worthless if the assets are not where the manager says. Custody, administration, audit and valuation are checked separately, by people who are not selling the fund.' },
    { title: 'Optimising with reported private returns', html: `On reported risk the optimiser puts ${pc(illiq(wRep), 0)}% of the four-asset portfolio into buyouts and real estate and believes its volatility is ${pc(vol(wRep, Vrep))}%; it is ${pc(vol(wRep, Vuns))}%. Unsmooth first, and constrain the illiquid share by a liquidity budget.` },
    { title: 'Treating a commitment as an investment', html: `A $100 commitment in the Takahashi–Alexander example has a NAV of only $${f(ta[0].nav)} after a year and $${f(ta[1].nav)} after two, and a $100 commitment to a direct-lending fund never has a NAV above $${f(credPeak.nav)}. Committing the target weight once leaves the allocation short for years, and in private credit a single commitment equal to the target never reaches it on its own.` },
    { title: 'Forgetting the unfunded commitments', html: `Northfield’s $${f(ND.unfunded, 0)} million of <g>unfunded commitment</g>s are a liability that can be called in the worst year. Include them in the liquidity test.` },
    { title: 'Selling into the denominator effect', html: 'A private allocation pushed over its range by a fall in public markets usually corrects itself as distributions and public recoveries arrive. Selling fund interests at a discount to fix a ratio locks in the loss.' },
  ],
  application: [
    { p: '<b>Endowments and foundations.</b> An institution with a private-markets programme plans its commitments with a model of this kind, rerun each year with actual values to set the next year’s commitments. Later work extends Takahashi and Alexander’s deterministic model: Luxenberg and co-authors (2022), for example, treat calls and distributions as random and choose commitments by optimisation.' },
    { p: '<b>Pension funds.</b> Pension funds face the same denominator arithmetic, with benefit payments in place of spending: a reason to set wider ranges for private assets than for public ones or, as Cambridge Associates suggests, soft and hard limits rather than a single line.' },
    { p: '<b>Fund selection.</b> Due diligence questionnaires such as ILPA’s standardise what investors ask, but the work is in checking the answers: calling the administrator and custodian, reading the audited accounts, reconciling the track record to them, and testing the valuation policy on the fund’s hardest-to-value assets.' },
    { p: `<b>Secondaries.</b> An investor that must cut its private allocation can sell fund interests to secondary buyers at the price they offer, which may be below NAV: the bid for Northfield’s Ironbridge interest is ${pc(IRONBRIDGE.secondaryBid, 0)}% of its NAV (fictional). It is a tool for strategic change, not for a temporary ratio problem.` },
    { case: `Your recommendation to Northfield’s committee: (1) measure risk with unsmoothed returns, which puts the policy mix of public equity, bonds, buyouts and real estate at about ${pc(vol(wPol, Vuns), 0)}% volatility, not ${pc(vol(wPol, Vrep), 0)}%; (2) commit about $${f(H.commitment, 0)} million a year to private credit, across two or three managers that pass operational due diligence, which reaches the ${pc(credTarget, 0)}% target in year 4 within its range; (3) slow new buyout commitments until distributions bring buyouts back towards ${pc(cls.buyouts.policy, 0)}%, since a 25% market fall would take them to ${pc(buyAfter, 1)}%; (4) keep the liquidity test, now ${f(LQ.coverage, 1)}× coverage, as a budget for every new commitment.` },
  ],
  summary: [
    'Investment due diligence asks whether a manager can earn its returns (track record, team, strategy, terms); operational due diligence asks whether the assets and numbers are real (custody, administration, audit, valuation, controls).',
    'Madoff’s red flags (unusually consistent returns, no correlation with the equity market, an options volume no exchange or counterparty could support) led private firms doing basic due diligence to stay away; verifying the trading with independent third parties would have exposed the fraud, the SEC’s Inspector General found, and the SEC alleged that the auditor did no meaningful audit.',
    `An optimiser fed reported private returns piles into smoothed assets; with unsmoothed risk Northfield’s four-class policy mix has ${pc(vol(wPol, Vuns))}% volatility, not ${pc(vol(wPol, Vrep))}%. Use constraints and a liquidity budget as well.`,
    `Stress-year liquidity coverage = liquid assets after shocks ÷ (spending + calls − distributions): ${f(LQ.coverage, 2)}× for Northfield.`,
    `The denominator effect: a 25% public fall and 8% private fall take Northfield’s private share from ${pc(DN.before)}% to ${pc(DN.after)}%.`,
    'Takahashi–Alexander: calls are a share of the uncalled commitment; distributions a rising share of NAV; the result is the J-curve and a NAV well below the commitment.',
    `Pace commitments to reach the target within a range: about $${f(H.commitment, 0)} million a year brings Northfield’s private credit to ${pc(credTarget, 0)}% in year 4; rebalance private assets by changing the pace, not by forced sales.`,
  ],
  glossary: [
    { term: 'Operational due diligence', def: 'The review of a fund manager’s operations, as distinct from its investment skill: custody of assets, the independent administrator and auditor, valuation policy, cash controls, compliance and conflicts of interest.' },
    { term: 'Independent administrator', def: 'A firm, separate from the fund manager, that keeps a fund’s books, calculates its net asset value and processes investors’ subscriptions and redemptions.' },
    { term: 'Denominator effect', def: 'The rise in the share of private assets in a portfolio when public assets fall in value, because private valuations lag; it can push private allocations above their targets with no new investment.' },
    { term: 'Commitment pacing', def: 'Planning the size and timing of new commitments to private funds so that an allocation reaches and stays near its target weight, given how funds call and return capital.' },
    { term: 'Takahashi–Alexander model', def: 'A deterministic model of a private fund’s cash flows published by Takahashi and Alexander in 2002: each year’s call is a share of the uncalled commitment and each year’s distribution a rising share of the fund’s grown NAV.' },
    { term: 'Rebalancing range', def: 'The band around a policy weight within which an asset class may drift before the investor must act to bring it back.' },
  ],
  references: [
    { text: 'SEC Office of Inspector General (2009). <i>Investigation of Failure of the SEC to Uncover Bernard Madoff’s Ponzi Scheme</i>, Report No. OIG-509, Executive Summary.', url: 'https://www.sec.gov/files/oig-509-exec-summary.pdf', checked: '2026-12-19' },
    { text: 'US Securities and Exchange Commission (2009). Litigation Release No. 20959: SEC v. David G. Friehling, C.P.A., and Friehling &amp; Horowitz, CPA’s, P.C. (18 March 2009).', url: 'https://www.sec.gov/litigation/litreleases/lr-20959', checked: '2026-12-19' },
    { text: 'Institutional Limited Partners Association. <i>Due Diligence Questionnaire and Diversity Metrics Template</i> (DDQ 2.0).', url: 'https://ilpa.org/industry-guidance/templates-standards-model-documents/due-diligence-questionnaire-and-diversity-metrics-template', checked: '2026-12-19' },
    { text: 'Brown, S., Goetzmann, W., Liang, B. &amp; Schwarz, C. (2008). “Mandatory Disclosure and Operational Risk: Evidence from Hedge Fund Registration”. <i>Journal of Finance</i>, 63(6), 2785–2815 (abstract page, RePEc).', url: 'https://econpapers.repec.org/RePEc:bla:jfinan:v:63:y:2008:i:6:p:2785-2815', checked: '2026-12-19' },
    { text: 'Cambridge Associates (2024). <i>Role Models: Pensions Can Use Data to Optimize PI Allocations</i> (the denominator effect and rebalancing ranges for private investments).', url: 'https://www.cambridgeassociates.com/?p=29065', checked: '2026-12-19' },
    { text: 'Luxenberg, E., Boyd, S., Kochenderfer, M. et al. (2022). “Strategic Asset Allocation with Illiquid Alternatives”. arXiv:2207.07767 (describes Takahashi and Alexander’s model, “Illiquid Alternative Asset Fund Modeling”, <i>Journal of Portfolio Management</i>, 28, 90–100, 2002, as a deterministic model in which calls are a time-varying fraction of uncalled commitments).', url: 'https://arxiv.org/abs/2207.07767', checked: '2026-12-19' },
  ],
  checks: [
    // concept
    { what: 'total assets, $m', value: 2400, shown: N.total, tol: 0 },
    { what: 'spending, $m', value: 0.045 * N.trailingAverage, shown: 102.6, tol: 0.05 },
    { what: 'unfunded, $m', value: N.classes.reduce((s, c) => s + (c.unfunded || 0), 0), shown: 500, tol: 0 },
    { what: 'class values sum, $m', value: N.classes.reduce((s, c) => s + c.actual * N.total, 0), shown: 2400, tol: 1e-6 },
    { what: 'buyouts value, $m', value: 0.175 * 2400, shown: 420, tol: 1e-6 },
    // optimiser
    { what: 'equity vol, %', value: Math.sqrt(Vrep[0][0]) * 100, shown: 17.8, tol: 0.05 },
    { what: 'bond vol, %', value: Math.sqrt(Vuns[1][1]) * 100, shown: 5.0, tol: 0.05 },
    { what: 'buyouts reported vol (65 q), %', value: AL.sd(peRep) * 200, shown: 12.5, tol: 0.05 },
    { what: 'real estate reported vol (65 q), %', value: AL.sd(reRep) * 200, shown: 5.1, tol: 0.05 },
    { what: 'buyouts unsmoothed vol, %', value: AL.sd(peUns) * 200, shown: 22.5, tol: 0.05 },
    { what: 'real estate unsmoothed vol, %', value: AL.sd(reUns) * 200, shown: 10.0, tol: 0.05 },
    { what: 'quarters', value: QUARTERS.length - 1, shown: 65, tol: 0 },
    { what: 'reported optimum buyouts, %', value: wRep[2] * 100, shown: 23, tol: 0.5 },
    { what: 'reported optimum real estate, %', value: wRep[3] * 100, shown: 77, tol: 0.5 },
    { what: 'reported optimum liquid share, %', value: (wRep[0] + wRep[1]) * 100, shown: 0, tol: 0.5 },
    { what: 'reported optimum illiquid, %', value: (1 - wRep[0] - wRep[1]) * 100, shown: 100, tol: 0.5 },
    { what: 'reported optimum vol believed, %', value: Math.sqrt(AL.portVar(wRep, Vrep)) * 100, shown: 5.6, tol: 0.05 },
    { what: 'reported optimum vol true, %', value: Math.sqrt(AL.portVar(wRep, Vuns)) * 100, shown: 11.2, tol: 0.05 },
    { what: 'reported optimum Sharpe believed', value: (AL.portRet(wRep, mu) - SHORT_RATE) / Math.sqrt(AL.portVar(wRep, Vrep)), shown: 0.70, tol: 0.005 },
    { what: 'reported optimum Sharpe true', value: (AL.portRet(wRep, mu) - SHORT_RATE) / Math.sqrt(AL.portVar(wRep, Vuns)), shown: 0.35, tol: 0.005 },
    { what: 'true vol about twice believed', value: vol(wRep, Vuns) / vol(wRep, Vrep), shown: 2, tol: 0.05 },
    { what: 'unsmoothed optimum bonds, %', value: wUns[1] * 100, shown: 19, tol: 0.5 },
    { what: 'unsmoothed optimum buyouts, %', value: wUns[2] * 100, shown: 21, tol: 0.5 },
    { what: 'unsmoothed optimum real estate, %', value: wUns[3] * 100, shown: 60, tol: 0.5 },
    { what: 'unsmoothed optimum illiquid, %', value: (wUns[2] + wUns[3]) * 100, shown: 81, tol: 0.5 },
    { what: 'unsmoothed optimum vol (reported cov), %', value: Math.sqrt(AL.portVar(wUns, Vrep)) * 100, shown: 5.1, tol: 0.05 },
    { what: 'unsmoothed optimum vol, %', value: Math.sqrt(AL.portVar(wUns, Vuns)) * 100, shown: 9.8, tol: 0.05 },
    { what: 'unsmoothed optimum Sharpe', value: (AL.portRet(wUns, mu) - SHORT_RATE) / Math.sqrt(AL.portVar(wUns, Vuns)), shown: 0.35, tol: 0.005 },
    { what: 'policy weights rescaled: equity, %', value: 0.30 / 0.66 * 100, shown: 45, tol: 0.5 },
    { what: 'policy weights rescaled: bonds, %', value: 0.12 / 0.66 * 100, shown: 18, tol: 0.5 },
    { what: 'policy weights rescaled: buyouts, %', value: 0.15 / 0.66 * 100, shown: 23, tol: 0.5 },
    { what: 'policy weights rescaled: real estate, %', value: 0.09 / 0.66 * 100, shown: 14, tol: 0.5 },
    { what: 'policy vol reported, %', value: vol([0.30, 0.12, 0.15, 0.09].map((x) => x / 0.66), Vrep) * 100, shown: 11.3, tol: 0.05 },
    { what: 'policy vol unsmoothed, %', value: vol([0.30, 0.12, 0.15, 0.09].map((x) => x / 0.66), Vuns) * 100, shown: 14.3, tol: 0.05 },
    { what: 'policy Sharpe unsmoothed', value: sharpe([0.30, 0.12, 0.15, 0.09].map((x) => x / 0.66), Vuns), shown: 0.30, tol: 0.005 },
    { what: 'cash rate, %', value: SHORT_RATE * 100, shown: 3.85, tol: 0.005 },
    // liquidity
    { what: 'stress calls, $m', value: 0.35 * 500, shown: 175, tol: 1e-9 },
    { what: 'private value, $m', value: (0.175 + 0.07 + 0.095 + 0.065 + 0.05) * 2400 - 48 - 36, shown: 1008, tol: 1e-6 },
    { what: 'REIT fund, $m', value: REAL_ESTATE_HOLDINGS.reitFund.value, shown: 48, tol: 0 },
    { what: 'commodity fund, $m', value: REAL_ASSETS_HOLDINGS.commodityFund.value, shown: 36, tol: 0 },
    { what: 'stress distributions, $m', value: 0.05 * 1008, shown: 50.4, tol: 1e-9 },
    { what: 'need, $m', value: 102.6 + 175 - 50.4, shown: 227.2, tol: 0.05 },
    { what: 'equity after, $m', value: 696 * 0.7, shown: 487.2, tol: 0.005 },
    { what: 'bonds after, $m', value: 252 * 1.03, shown: 259.56, tol: 0.005 },
    { what: 'liquid now, $m', value: 696 + 252 + 72, shown: 1020, tol: 0 },
    { what: 'available, $m', value: 696 * 0.7 + 252 * 1.03 + 72, shown: 818.76, tol: 0.005 },
    { what: 'coverage', value: (696 * 0.7 + 252 * 1.03 + 72) / (0.045 * N.trailingAverage + 175 - 50.4), shown: 3.60, tol: 0.005 },
    { what: 'surplus, $m', value: 818.76 - 227.2, shown: 591.6, tol: 0.05 },
    // denominator
    { what: 'private share before, %', value: 1008 / 2400 * 100, shown: 42.0, tol: 0.05 },
    { what: 'public value, $m', value: 2400 - 1008, shown: 1392, tol: 0 },
    { what: 'private after, $m', value: 1008 * 0.92, shown: 927.36, tol: 0.005 },
    { what: 'total after, $m', value: 1008 * 0.92 + 1392 * 0.75, shown: 1971.36, tol: 0.005 },
    { what: 'private share after, %', value: 927.36 / 1971.36 * 100, shown: 47.04, tol: 0.005 },
    { what: 'change, points', value: (927.36 / 1971.36 - 0.42) * 100, shown: 5.0, tol: 0.05 },
    { what: 'buyouts after, %', value: 420 * 0.92 / (1008 * 0.92 + 1392 * 0.75) * 100, shown: 19.60, tol: 0.005 },
    { what: 'buyouts range top, %', value: (0.15 + 0.03) * 100, shown: 18, tol: 1e-9 },
    { what: 'buyouts over policy, points', value: (0.175 - 0.15) * 100, shown: 2.5, tol: 1e-9 },
    { what: 'real assets under, points', value: (0.06 - 0.05) * 100, shown: 1.0, tol: 1e-9 },
    { what: 'private credit under, points', value: (0.07 - 0.065) * 100, shown: 0.5, tol: 1e-9 },
    { what: 'bonds under, points', value: (0.12 - 0.105) * 100, shown: 1.5, tol: 1e-9 },
    { what: 'secondary bid, % of NAV', value: IRONBRIDGE.secondaryBid * 100, shown: 90, tol: 0 },
    // Takahashi–Alexander example (independent recurrence)
    ...(() => { const rc = [0.25, 0.333, 0.5, 1]; let nav = 0, paid = 0, cum = 0; const R = []; for (let t = 1; t <= 12; t++) { const c = (rc[t - 1] ?? 1) * (100 - paid); const g = nav * 1.12; const d = Math.max(0, (t / 12) ** 2.5) * g; nav = g + c - d; paid += c; cum += d - c; R.push({ c, d, nav, cum, paid }); } const dist = R.reduce((s, r) => s + r.d, 0); const tr = R.reduce((m, r, i) => (r.cum < R[m].cum ? i : m), 0); const pk = R.reduce((m, r, i) => (r.nav > R[m].nav ? i : m), 0); const pos = R.findIndex((r) => r.cum > 0); return [
      { what: 'TA total paid in', value: R.at(-1).paid, shown: 100, tol: 0.5 },
      { what: 'TA total distributed', value: dist, shown: 181.6, tol: 0.05 },
      { what: 'TA trough', value: -R[tr].cum, shown: 91.9, tol: 0.05 },
      { what: 'TA trough year', value: tr + 1, shown: 4, tol: 0 },
      { what: 'TA positive year', value: pos + 1, shown: 8, tol: 0 },
      { what: 'TA NAV peak', value: R[pk].nav, shown: 111.1, tol: 0.05 },
      { what: 'TA NAV peak year', value: pk + 1, shown: 4, tol: 0 },
      { what: 'TA y1 call', value: R[0].c, shown: 25.00, tol: 0.005 },
      { what: 'TA y2 call', value: R[1].c, shown: 24.98, tol: 0.005 },
      { what: 'TA y2 grown NAV', value: R[0].nav * 1.12, shown: 28.00, tol: 0.005 },
      { what: 'TA y2 distribution', value: R[1].d, shown: 0.32, tol: 0.005 },
      { what: 'TA y2 NAV', value: R[1].nav, shown: 52.66, tol: 0.005 },
      { what: 'TA paid in after 2 years', value: R[1].paid, shown: 49.98, tol: 0.005 },
      { what: 'TA y1 rate', value: (1 / 12) ** 2.5, shown: 0.0020, tol: 0.00005 },
      { what: 'TA y2 rate', value: (2 / 12) ** 2.5, shown: 0.0113, tol: 0.00005 },
      { what: 'TA y1 NAV', value: R[0].nav, shown: 25.0, tol: 0.05 },
      { what: 'TA y2 NAV (1 dp)', value: R[1].nav, shown: 52.7, tol: 0.05 },
    ]; })(),
    // private-credit pacing
    ...(() => { let nav = 0, paid = 0, pk = 0, pkY = 0; const rc = [0.4, 0.5, 1]; for (let t = 1; t <= 8; t++) { const c = rc[Math.min(t, 3) - 1] * (100 - paid); const g = nav * 1.03; const d = (t >= 8 ? 1 : Math.max(0.09, (t / 8) ** 1.5)) * g; nav = g + c - d; paid += c; if (nav > pk) { pk = nav; pkY = t; } } return [{ what: 'credit fund $100 peak NAV', value: pk, shown: 82.4, tol: 0.05 }, { what: 'credit fund peak year', value: pkY, shown: 3, tol: 0 }]; })(),
    { what: 'range, points', value: 3, shown: RANGE * 100, tol: 1e-9 },
    { what: 'credit value, $m', value: 0.065 * 2400, shown: 156, tol: 1e-9 },
    { what: 'no-commitment y1 weight, %', value: P0[0].nav / P0[0].totalAssets * 100, shown: 6.66, tol: 0.005 },
    { what: 'no-commitment y2 weight, %', value: P0[1].weight * 100, shown: 3.65, tol: 0.005 },
    { what: 'no-commitment y3 weight, %', value: P0[2].weight * 100, shown: 1.84, tol: 0.005 },
    { what: 'no-commitment y4 weight, %', value: P0[3].weight * 100, shown: 0.64, tol: 0.005 },
    { what: 'no-commitment y5 weight, %', value: P0[4].weight * 100, shown: 0.12, tol: 0.005 },
    { what: 'no-commitment y6 weight, %', value: P0[5].weight * 100, shown: 0.00, tol: 0.005 },
    { what: 'no-commitment y1 calls, $m', value: P0[0].contributions, shown: 95.0, tol: 0.05 },
    { what: 'no-commitment y1 distributions, $m', value: P0[0].distributions, shown: 90.3, tol: 0.05 },
    { what: 'peak-mode commitment, $m', value: AL.pacingSolve({ ...CREDIT_PACING, mode: 'peak', hi: 400 }).commitment, shown: 21.2, tol: 0.05 },
    { what: 'peak-mode y1 weight, %', value: AL.pacing({ ...CREDIT_PACING, commitments: PK.commitment }).rows[0].weight * 100, shown: 7.00, tol: 0.005 },
    { what: 'peak-mode y6 weight, %', value: PKR[5].weight * 100, shown: 2.03, tol: 0.005 },
    { what: 'horizon commitment, $m', value: AL.pacingSolve({ ...CREDIT_PACING, mode: 'horizon', horizon: 4, hi: 400 }).commitment, shown: 71.97, tol: 0.005 },
    { what: 'horizon y1 weight, %', value: AL.pacing({ ...CREDIT_PACING, commitments: H.commitment }).rows[0].weight * 100, shown: 7.82, tol: 0.005 },
    { what: 'horizon y2 weight, %', value: HR[1].weight * 100, shown: 6.62, tol: 0.005 },
    { what: 'horizon y3 weight, %', value: HR[2].weight * 100, shown: 6.94, tol: 0.005 },
    { what: 'horizon y4 weight, %', value: HR[3].weight * 100, shown: 7.00, tol: 0.005 },
    { what: 'horizon y5 weight, %', value: HR[4].weight * 100, shown: 6.98, tol: 0.005 },
    { what: 'horizon y6 weight, %', value: HR[5].weight * 100, shown: 6.89, tol: 0.005 },
    { what: 'horizon unfunded y1, $m', value: HR[0].unfunded, shown: 43.2, tol: 0.05 },
    { what: 'horizon unfunded y2+, $m', value: HR[5].unfunded, shown: 64.8, tol: 0.05 },
  ],
};
