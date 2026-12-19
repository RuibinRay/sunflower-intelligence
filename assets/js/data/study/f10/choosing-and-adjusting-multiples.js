// choosing-and-adjusting-multiples.js — F10 · Choosing and adjusting multiples. Content only; exercises are in
// choosing-and-adjusting-multiples.ex.js. Every figure comes from case.js (PEERS and DERIVED.peers: the ten fictional
// peers at 14 May 2029, calendarised, adjusted, and the regression of EV/EBITDA on growth; MORROW; DEAL's $38.00 offer and
// LBO's $32.00 proposal, quoted only as transaction multiples) or is computed here from them, and is restated in `checks`.
// Brightcup appears only as a row of the peer table (market data); it is not valued or discussed (the project's).
import { MORROW as M, MORROW_FORECAST as MF, PEERS, DEAL, LBO, TAX, DERIVED as D } from './case.js?v=49';
import * as DL from '../../../core/deals.js?v=49';
import { fit } from '../../../core/regression.js?v=49';

const f1 = (x) => x.toFixed(1), f2 = (x) => x.toFixed(2), f3 = (x) => x.toFixed(3);
const pc = (x, d = 1) => (x * 100).toFixed(d);
const usd = (x, d = 1) => x.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const median = (a) => { const s = [...a].sort((x, y) => x - y), n = s.length; return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2; };

// ---- the peer table
const R = D.peers.rows, byId = (id) => R.find((r) => r.id === id), src = (id) => PEERS.find((p) => p.id === id);
const MP = byId('morrow'), CO = byId('copperline'), QU = byId('quayside'), TI = byId('tidewater'), BE = byId('bellwether'), SA = byId('saltmarsh');
const coS = src('copperline'), quS = src('quayside'), tiS = src('tidewater'), beS = src('bellwether'), saS = src('saltmarsh');
// "as reported": EV including any lease liabilities ÷ EBITDA of the latest financial year as published (Copperline's
// year to March 2029, Quayside's to September 2028), before any adjustment
const asReported = (r) => {
  const p = src(r.id);
  const e = p.fyEnd === 3 ? p.ebitdaFy[2029] : p.fyEnd === 9 ? p.ebitdaFy[2028] : p.ebitda;
  return r.evReported / e;
};
const medAdj = D.peers.medianEvEbitda, medRep = median(R.map(asReported));
const morrowVsMedian = MP.evEbitda / medAdj - 1;
// calendarising
const coW = coS.fyEnd / 12, quW = quS.fyEnd / 12;
const coCal = DL.harmonise({ fyEnd: coS.fyEnd, values: coS.ebitdaFy, year: 2028 }), quCal = DL.harmonise({ fyEnd: quS.fyEnd, values: quS.ebitdaFy, year: 2028 });
const coLatest = CO.ev / coS.ebitdaFy[2029], quLatest = QU.ev / quS.ebitdaFy[2028];
// one-offs
const tiOne = tiS.oneOffs[0].amount, beOne = beS.oneOffs[0].amount;
// leases (Saltmarsh, IFRS 16)
const saLeases = saS.leases, saRent = saS.rent;
const saMixA = SA.evReported / SA.ebitda, saMixB = SA.ev / SA.reportedEbitda;
// stock-based pay (Quayside): not added back in the table
const quStock = quS.stockPay, quWithStock = QU.ev / (QU.ebitda + quStock);
// LTM
const ltmMultiple = MP.ev / M.ltm.ebitda;
// regression of EV/EBITDA on growth (the case's fit) and on growth and ROIC
const F = D.peers.fit, a = F.intercept, b = F.slope;
const fitted = D.peers.morrowFitted, resid = D.peers.morrowResidual;
const impliedG = (MP.evEbitda - a) / b;
const growthOf = (id) => src(id).growth;
const mean = (v) => v.reduce((s, x) => s + x, 0) / v.length;
const corr = (x, y) => { const mx = mean(x), my = mean(y); const c = x.reduce((s, v, i) => s + (v - mx) * (y[i] - my), 0); return c / Math.sqrt(x.reduce((s, v) => s + (v - mx) ** 2, 0) * y.reduce((s, v) => s + (v - my) ** 2, 0)); };
const residRoic = corr(F.residuals, R.map((r) => r.roic));
const F2 = fit(R.map((r) => r.evEbitda), { growth: R.map((r) => r.growth), roic: R.map((r) => r.roic) });
const [c0, cg, cr] = F2.coefs.map((c) => c.estimate);
const fitted2 = c0 + cg * growthOf('morrow') + cr * MP.roic, resid2 = MP.evEbitda - fitted2;
const se2 = F2.sigma, adj1 = F.adjR2, adj2 = F2.adjR2;
// value at the peer multiples (EV − net debt and other claims, per diluted share by the closed form)
const claims = MP.ev - MP.marketCap;
const valueAt = (m) => DL.perShareValue({ equity: m * M.fy2028.ebitda - claims, shares: M.shares, options: M.options }).perShare;
const atFitted = valueAt(fitted), atMedian = valueAt(medAdj);
const seLo = valueAt(fitted - F.se), seHi = valueAt(fitted + F.se), sePerShare = seHi - atFitted;   // the line ± one standard error, per share
// transaction multiples
const offerEv = D.deal.evAtOffer, offerMult = D.deal.evEbitdaAtOffer, offerLtm = offerEv / M.ltm.ebitda;
const lboEv = D.lbo.ev, lboMult = D.lbo.entryMultipleFy2028, lboLtm = D.lbo.entryMultiple;
const evUplift = offerEv / MP.ev - 1, sharePremium = D.deal.premium;
const june30Mult = D.morrow.market.june30.ev / M.fy2028.ebitda;
// what the multiple implies: the value-driver EV/EBITDA for constant growth for ever
const W = D.morrow.costOfCapital.wacc, roic = D.morrow.roic, ebitShare = M.fy2028.ebit / M.fy2028.ebitda;
const justified = (g, ronic = roic) => (1 - TAX) * ebitShare * (1 + g) * (1 - g / ronic) / (W - g);
const gT = 0.03, just3 = justified(gT), justAtWacc = justified(gT, W);
// the DCF's terminal value: reinvestment in 2033 and the return on new capital it implies; the DCF with the value-driver TV
const rr33 = D.morrow.reinvestment2033, ronicGordon = gT / rr33, perDriver = D.morrow.terminal.perShareDriver;
const impliedPerp = (() => { let lo = 0, hi = W - 1e-9; for (let i = 0; i < 200; i++) { const m = (lo + hi) / 2; if (justified(m) < MP.evEbitda) lo = m; else hi = m; } return lo; })();

const NAMES = { morrow: 'Morrow &amp; Pike', harbour: 'Harbour Street', brightcup: 'Brightcup', copperline: 'Copperline', tidewater: 'Tidewater', fernhill: 'Fernhill', saltmarsh: 'Saltmarsh', graniteview: 'Graniteview', bellwether: 'Bellwether', quayside: 'Quayside' };

export default {
  slug: 'choosing-and-adjusting-multiples',
  title: 'Choosing and adjusting multiples',
  blurb: 'A peer multiple is only as good as the comparison behind it. Put ten coffee and food companies on the same basis (one-offs, leases, stock pay, year ends), control for growth and returns with a regression, tell trading multiples from transaction multiples, and read what Morrow & Pike’s multiple says the market expects.',
  status: 'reviewed',
  objectives: [
    'Adjust peers’ EBITDA and enterprise value for one-off items, lease accounting and stock-based pay so that numerator and denominator match.',
    'Convert figures for non-December financial years to a common calendar year, and calculate last-twelve-months (LTM) figures and multiples.',
    'Interpret a regression of EV/EBITDA on growth (and return on capital), and use it to judge whether a company’s multiple is high for its fundamentals.',
    'Distinguish trading from transaction multiples, calculate the transaction multiple an offer implies, and explain the control premium it contains.',
    'Estimate the growth a market multiple implies, from the peer regression and from the value-driver formula.',
  ],
  prerequisites: [
    { lesson: 'f06/relative-valuation', why: 'Equity and enterprise multiples, trailing and forward P/E, PEG, justified multiples and choosing peers are taken as known.' },
    { lesson: 'f10/choosing-a-valuation-approach', why: 'The bridge from enterprise value to equity per share, with options by the treasury-stock method, turns a multiple into a share price.' },
    { lesson: 'f10/terminal-value', why: 'The value-driver formula (growth needs reinvestment; growth adds value only when returns beat the cost of capital) explains why multiples differ.' },
    { lesson: 'f03/common-size-statements', why: 'How ASC 842 and IFRS 16 treat lease costs differently, and so give different EBITDA for the same business.' },
  ],
  case: 'lantern',

  concept: [
    { case: `June 2029. Morrow &amp; Pike Roasters is in play: Ironbridge Capital proposed $${f2(LBO.proposal)} a share on ${LBO.date}, and Harbour Street Foods offered $${f2(DEAL.offer)} on ${DEAL.announced}. Morrow &amp; Pike’s independent directors have a DCF from their advisers; they also want the market’s view: what do similar companies sell for? The advisers build a table of ten listed coffee and food companies, priced on ${M.undisturbed.date}, the last day before reports of a bid moved Morrow &amp; Pike’s shares (it closed at $${f2(M.undisturbed.price)}). Every company, price and figure in it is fictional.` },
    { p: 'F06 taught the mechanics of relative valuation: equity and enterprise multiples, trailing and forward P/E, the PEG ratio, justified multiples and choosing a <g>peer group</g>. This lesson is about making the comparison fair and then reading it. A raw table of multiples hides four problems. The denominators are not measured the same way: one company’s EBITDA is after a restructuring charge, another’s includes a gain, a third reports its leases differently. The periods differ: two of the ten have financial years that end in March and September. The companies differ in growth and in the returns they earn, so they <i>should</i> trade on different multiples. And prices come in two kinds: what investors pay for a few shares on an exchange, and what a buyer pays for a whole company.' },
    { table: {
      caption: 'The peer table, prices on 14 May 2029; FY2028 figures (fictional)',
      head: ['Company', 'Revenue growth 2029–31', 'ROIC', 'EV/EBITDA as reported', 'EV/EBITDA adjusted', 'P/E'],
      rows: R.map((r) => [NAMES[r.id], `${pc(r.growth)}%`, `${pc(r.roic)}%`, `${f2(asReported(r))}×`, `${f2(r.evEbitda)}×`, `${f1(r.pe)}×`]),
      foot: [['<b>Median</b>', `${pc(median(R.map((r) => r.growth)), 2)}%`, `${pc(median(R.map((r) => r.roic)), 2)}%`, `<b>${f2(medRep)}×</b>`, `<b>${f2(medAdj)}×</b>`, `${f1(D.peers.medianPe)}×`]],
      align: ['l', 'r', 'r', 'r', 'r', 'r'],
      note: 'Growth is the analysts’ average for 2029–2031; ROIC is FY2028 operating profit after tax ÷ invested capital. “As reported” divides enterprise value (including any lease liabilities) by EBITDA of the latest published financial year. “Adjusted” puts every company on calendar 2028, removes one-off items and puts the IFRS 16 reporter on the US GAAP basis. Enterprise value uses diluted shares (treasury-stock method) and, for Morrow &amp; Pike, its minority interest, pension deficit after tax and associate.',
    } },
    { p: `On the adjusted basis the median peer trades at ${f2(medAdj)} times EBITDA (${f2(medRep)} times on the figures as reported, a different answer from the same companies). Morrow &amp; Pike, at ${f2(MP.evEbitda)} times, is ${pc(morrowVsMedian)}% above the median. Is it expensive? It grows faster than most of the peers, so the median is the wrong yardstick. By the end of the lesson you will be able to say how far above the peers it should be, and what its multiple says the market expects of it.` },
    { callout: 'key', title: 'Adjust both sides, then explain the spread', html: 'Every adjustment must keep the numerator and the denominator about the same claims and the same period: if EBITDA excludes lease costs, enterprise value must include lease liabilities. Once the multiples are comparable, most of the remaining spread is not noise to average away but information: growth, returns and risk.' },
  ],

  theory: [
    { h: 'Choosing the multiple' },
    { p: 'EV/EBITDA is the usual choice for coffee and food companies because they have similar capital needs and different debt, and because buyers of whole companies quote it. Where capital intensity differs a lot (a roaster that owns its plants against a brand owner that outsources), EV/EBIT or EV/(EBITDA − capital spending) is fairer, because depreciation or capital spending charges for the assets the business must keep replacing. P/E is affected by leverage and by every item below the operating line, so it is the noisiest for a takeover comparison. EV/revenue is for businesses with no meaningful profit yet. Sectors differ widely: Damodaran’s data for US companies in January 2026 put food processing at about 10 times EBITDA and soft drinks at about 17 times, which is why peers are drawn from the same business, not the same broad industry. Whichever you choose, use one definition for every company: the rest of this lesson is about doing that for EBITDA.' },

    { h: 'Adjusting EBITDA: one-offs' },
    { p: `EBITDA is a <g>Non-GAAP financial measure</g>, and companies’ own <g>Adjusted EBITDA</g> figures follow their own definitions, so an analyst builds the peers’ figures from the income statements and the notes, item by item. A one-off charge depresses EBITDA and inflates the multiple; a one-off gain does the opposite. Tidewater Beverages’ FY2028 EBITDA of $${usd(tiS.ebitda)} million is after a $${usd(tiOne)} million restructuring charge for a plant closure. Adding it back gives $${usd(TI.ebitda)} million, and its multiple falls from ${f2(TI.evEbitdaReported)} to ${f2(TI.evEbitda)} times. Bellwether Bakeries’ $${usd(beS.ebitda)} million includes a $${usd(-beOne)} million gain on selling a bakery site: taking it out leaves $${usd(BE.ebitda)} million and raises its multiple from ${f2(BE.evEbitdaReported)} to ${f2(BE.evEbitda)} times.` },
    { p: 'Two tests stop this turning into flattery. A one-off must really be non-recurring: a company that has a “restructuring” every year has a recurring cost. And the adjustments must run both ways: analysts who add back every charge but keep every gain bias all their multiples down and every target looks cheap.' },

    { h: 'Adjusting EBITDA: leases' },
    { p: `F03 showed that the same lease gives different EBITDA under the two frameworks. Under US GAAP (ASC 842) an operating lease’s cost is a single lease expense inside operating costs, so it reduces EBITDA, and analysts leave operating lease liabilities out of enterprise value to match. (A finance lease under ASC 842 is charged as amortisation and interest, as under IFRS 16: its cost is already outside EBITDA and its liability belongs in debt.) Under IFRS 16 the lessee recognises a right-of-use asset and a <g>lease liability</g> for nearly every lease of more than twelve months and charges depreciation and interest instead, both outside EBITDA. Nine of the ten peers report under US GAAP. Saltmarsh Snacks reports under IFRS 16: its $${usd(SA.reportedEbitda)} million of EBITDA is before $${usd(saRent)} million a year of lease costs, and its balance sheet carries $${usd(saLeases)} million of lease liabilities.` },
    { p: `There are two consistent fixes. Put Saltmarsh on the US GAAP basis: subtract the lease cost from EBITDA ($${usd(SA.reportedEbitda)} − $${usd(saRent)} = $${usd(SA.ebitda)} million) and leave the lease liabilities out of enterprise value ($${usd(SA.evReported, 2)} − $${usd(saLeases)} = $${usd(SA.ev, 2)} million). Its multiple becomes ${f2(SA.evEbitda)} instead of ${f2(SA.evEbitdaReported)}. Or put everyone on the IFRS 16 basis: add each US GAAP peer’s lease cost back to its EBITDA and its lease liabilities to its enterprise value. The table does the first, because nine companies need no change. What you must not do is fix one side only: $${usd(SA.evReported, 2)} million ÷ $${usd(SA.ebitda)} million = ${f2(saMixA)} times, or $${usd(SA.ev, 2)} million ÷ $${usd(SA.reportedEbitda)} million = ${f2(saMixB)} times, are both wrong, in opposite directions.` },

    { h: 'Adjusting EBITDA: stock-based pay' },
    { p: `Many companies pay staff partly in shares and options and add that cost back in their own adjusted EBITDA, because no cash leaves the business. Quayside Tea Co. expensed $${usd(quStock)} million of stock-based pay in FY2028. The table leaves it as a cost: paying employees in shares dilutes the owners just as surely as paying them in cash and then selling shares to raise the cash. Adding it back would lift Quayside’s EBITDA to $${usd(QU.ebitda + quStock)} million and cut its multiple from ${f2(QU.evEbitda)} to ${f2(quWithStock)} times, flattering exactly the companies that pay most in shares. Whichever view you take, take it for every peer and for the company you are valuing.` },

    { h: 'Harmonising periods: calendarising and LTM' },
    { p: `Copperline Coffee’s financial year ends in March and Quayside’s in September. To compare them with December reporters, <b>calendarise</b>: give calendar 2028 the months of each financial year that fall in it. For a year ending in month <i>m</i>, calendar year <i>Y</i> takes <i>m</i>/12 of the financial year ending in <i>Y</i> and (12 − <i>m</i>)/12 of the one ending in <i>Y</i> + 1. Copperline’s calendar 2028 is ${f2(coW)} × its year to March 2028 plus ${f2(1 - coW)} × its year to March 2029; Quayside’s is ${f2(quW)} × its year to September 2028 plus ${f2(1 - quW)} × its year to September 2029 (a forecast, since that year was not over on 14 May). The simple example works both.` },
    { p: `The other way to align periods is the <g>last twelve months</g> (LTM): the latest full year, plus this year to date, less the same period last year. Morrow &amp; Pike’s LTM EBITDA to June 2029 (with management’s estimate for the first half of 2029, shared with bidders) is $${usd(M.fy2028.ebitda)} + $${usd(M.h1[2029].ebitda)} − $${usd(M.h1[2028].ebitda)} = $${usd(M.ltm.ebitda)} million, so its undisturbed enterprise value of $${usd(MP.ev)} million is ${f2(ltmMultiple)} times LTM EBITDA against ${f2(MP.evEbitda)} times FY2028. For a growing company an LTM multiple is lower than a last-financial-year multiple and a forward multiple lower still. None is wrong; mixing them is. Prices must be of one date too: every price in the table is from 14 May 2029.` },

    { h: 'Controlling for growth and returns' },
    { p: `A median treats every peer as equally comparable. A regression uses the differences. The adjusted EV/EBITDA of the ten peers, regressed on their expected revenue growth by least squares, gives:` },
    { math: String.raw`\widehat{\text{EV/EBITDA}} = ${f2(a)} + ${f2(b)} \times g, \qquad R^2 = ${f2(F.r2)}, \quad n = ${F.n}` },
    { p: `Each extra point of expected growth goes with about ${f3(b / 100)} more turns of EBITDA (${f2(b)} × 0.01), and growth accounts for ${pc(F.r2, 0)}% of the variation in the peers’ multiples. At Morrow &amp; Pike’s ${pc(growthOf('morrow'))}% growth the line predicts ${f2(a)} + ${f2(b)} × ${f2(growthOf('morrow'))} = ${f2(fitted)} times. It trades at ${f2(MP.evEbitda)}, so it sits ${f2(resid)} turns above the line: ${f2(fitted - medAdj)} turns of its ${f2(MP.evEbitda - medAdj)}-turn gap over the median, about two-fifths, is what its faster growth predicts. The typical distance of a peer from the line (the standard error of the regression) is ${f2(F.se)} turns, so ${f2(resid)} is well within the normal scatter.` },
    { p: `Growth alone leaves something out. The residuals (each peer’s multiple less the line’s prediction) have a correlation of ${f2(residRoic)} with the peers’ <g>return on invested capital</g>: Saltmarsh (ROIC ${pc(src('saltmarsh').roic, 0)}%) and Fernhill (${pc(src('fernhill').roic, 0)}%) sit well above the line, Harbour Street (${pc(src('harbour').roic, 1)}%) and Graniteview (${pc(src('graniteview').roic, 1)}%) well below it. The pattern is not perfect: Tidewater, with the lowest ROIC of all (${pc(src('tidewater').roic, 1)}%), sits on the line. Adding ROIC to the regression gives ${f2(c0)} + ${f2(cg)} × growth + ${f2(cr)} × ROIC, with R² rising to ${f2(F2.r2)}. On it Morrow &amp; Pike’s fitted multiple is ${f2(fitted2)} and its residual ${f2(resid2)} turns, against a standard error that shrinks to ${f2(se2)} turns: about ${f1(resid2 / se2)} standard errors above the line, more noticeable than on growth alone.` },
    { p: 'The reason is the value-driver logic of the terminal-value lesson. Growth needs reinvestment, and it adds value only when the return on the new capital beats the cost of capital. A fast grower earning less than its cost of capital deserves little extra for growing; a slow grower with a high return is a cash machine. Turned into a multiple for a company growing at <i>g</i> for ever, with tax rate <i>t</i> and a return on new capital RONIC:' },
    { math: String.raw`\frac{EV}{EBITDA} = (1 - t)\,\frac{EBIT}{EBITDA}\,(1 + g)\,\frac{1 - g/\text{RONIC}}{\text{WACC} - g}` },
    { p: `Three cautions about the regression. Ten companies on one day is a small sample: one unusual peer can move the slope, and an R² from ten points says how well the line fits these peers, not how accurately it will price the next company. Adding a variable never lowers R², so compare models on adjusted R², which charges for each coefficient: ${f2(adj1)} for growth alone and ${f2(adj2)} with ROIC, still a clear gain, but from ten points and three coefficients. And the regression describes how the market priced the peers; if the whole sector is expensive, so is the line.` },

    { h: 'Trading and transaction multiples' },
    { p: `The peer table holds <g>trading multiples</g>: prices of small, freely traded holdings. A <g>transaction multiple</g> is the price paid for control of a whole company, divided by its EBITDA. It includes a <g>control premium</g>, because a buyer of the whole company can change its strategy, its management and its financing and can capture synergies, and must pay the existing shareholders enough to sell. Harbour Street’s $${f2(DEAL.offer)} offer values Morrow &amp; Pike’s diluted equity at $${usd(D.deal.purchase)} million and its enterprise at $${usd(offerEv)} million: ${f2(offerMult)} times FY2028 EBITDA (${f2(offerLtm)} times LTM), against ${f2(MP.evEbitda)} times before the bid talk. The enterprise value is ${pc(evUplift)}% above the undisturbed one; the price per share ${pc(sharePremium)}% above $${f2(M.undisturbed.price)}. Ironbridge’s $${f2(LBO.proposal)} proposal was ${f2(lboMult)} times FY2028 EBITDA, or ${f2(lboLtm)} times LTM EBITDA, the basis its own buyout model uses (the leveraged-buyouts lesson). Quote a transaction multiple with its basis: the same price is ${f2(lboMult - lboLtm)} turns apart on the two. Whether either price is worth paying is the mergers lesson’s question; here they are data points of a different kind.` },
    { p: `Three rules follow. Value a minority stake with trading multiples, and a whole company for sale with transaction multiples from comparable past deals, but never add a control premium to a transaction multiple (it already has one). After a bid, the target’s own price is no longer a trading price: on 30 June Morrow &amp; Pike closed at $${f2(M.june30.price)}, ${f2(june30Mult)} times FY2028 EBITDA, a bet on the offer completing, which is why the table uses 14 May. And transaction multiples date quickly: a deal done three years ago was priced in a different market for credit and for companies, and there are rarely more than a handful of truly comparable deals.` },

    { h: 'Reading what a multiple implies' },
    { p: `A multiple can be run backwards, like the reverse DCF of F06. On the peer line, ${f2(MP.evEbitda)} times corresponds to growth of (${f2(MP.evEbitda)} − ${f2(a)}) ÷ ${f2(b)} = ${pc(impliedG)}% a year, against the analysts’ ${pc(growthOf('morrow'))}%: the market price assumed a little more growth (or a better return) than the analysts forecast. The value-driver formula gives a second reading. With Morrow &amp; Pike’s WACC of ${pc(W, 2)}%, its ROIC of ${pc(roic, 1)}%, EBIT ${pc(ebitShare, 1)}% of EBITDA and ${pc(TAX, 0)}% tax, constant growth of ${pc(gT, 0)}% for ever justifies only ${f2(just3)} times EBITDA. To justify ${f2(MP.evEbitda)} times with constant growth, growth would have to be ${pc(impliedPerp)}% a year for ever, more than twice the ${pc(MF.terminalGrowth, 0)}% the DCF assumes for the long run. So the market must be pricing a period of faster growth before it settles down, returns on new capital above today’s, or both. The DCF has both: growth of ${MF.growth.map((g) => pc(g, 0) + '%').join(', ')} in 2029–2033, and a Gordon terminal value that reinvests only ${pc(rr33)}% of NOPAT for ${pc(gT, 0)}% growth, which means earning about ${pc(ronicGordon, 0)}% on new capital for ever. That DCF gives $${f2(D.morrow.perShare)} a share against the $${f2(M.undisturbed.price)} market price. With reinvestment at today’s ROIC its terminal value gives $${f2(perDriver)} (the terminal-value lesson): the faster growth period alone does not reach the market price, which also needs high returns on new investment (or a cost of capital below ${pc(W, 2)}%).` },
  ],

  formulas: [
    { id: 'mu-calendarise', name: 'Calendarising a non-December financial year',
      tex: String.raw`X_{\text{CY }Y} = \frac{m}{12}\,X_{\text{FY ending in }Y} + \frac{12 - m}{12}\,X_{\text{FY ending in }Y+1}`,
      where: [[String.raw`X`, 'The figure (revenue, EBITDA, earnings) for the period', '$'], [String.raw`m`, 'The month the financial year ends (3 for March, 9 for September)', ''], [String.raw`Y`, 'The calendar year wanted', '']],
      assumptions: 'The figure accrues evenly through each financial year (seasonal businesses need quarterly figures instead).' },
    { id: 'mu-ltm', name: 'Last twelve months',
      tex: String.raw`\text{LTM} = \text{Latest financial year} + \text{Year to date} - \text{Same period last year}`,
      where: [[String.raw`\text{LTM}`, 'The figure for the twelve months to the latest reported date', '$']],
      assumptions: 'The interim figures are on the same accounting basis as the annual ones.' },
    { id: 'mu-lease', name: 'Putting an IFRS 16 reporter on the US GAAP basis',
      tex: String.raw`\text{EBITDA}_{\text{US}} = \text{EBITDA}_{\text{IFRS}} - \text{Lease cost}, \qquad EV_{\text{US}} = EV_{\text{IFRS}} - \text{Lease liabilities}`,
      where: [[String.raw`\text{EBITDA}_{\text{IFRS}}`, 'EBITDA before lease costs (leases charged as depreciation and interest)', '$'], [String.raw`\text{Lease cost}`, 'The operating lease cost the company would show under ASC 842', '$'], [String.raw`EV_{\text{IFRS}}`, 'Enterprise value counting lease liabilities as debt', '$']],
      assumptions: 'The lease cost approximates the ASC 842 straight-line expense; adjust both lines or neither.' },
    { id: 'mu-regression', name: 'A multiple regressed on growth, and the growth a multiple implies',
      tex: String.raw`m_i = a + b\,g_i + e_i, \qquad \hat m = a + b\,g, \qquad g_{\text{implied}} = \frac{m - a}{b}`,
      where: [[String.raw`m_i`, 'Peer i’s adjusted multiple', '×'], [String.raw`g_i`, 'Peer i’s expected growth', ''], [String.raw`a, b`, 'Intercept and slope fitted by least squares', '×'], [String.raw`e_i`, 'Residual: the part of the multiple growth does not explain', '×'], [String.raw`\hat m`, 'The multiple the line predicts for growth g', '×']],
      assumptions: 'A straight-line relation across comparable peers priced on one day.' },
    { id: 'mu-justified', name: 'Justified EV/EBITDA from the value driver (constant growth)',
      tex: String.raw`\frac{EV}{EBITDA} = (1 - t)\,\frac{EBIT}{EBITDA}\,(1 + g)\,\frac{1 - g/\text{RONIC}}{\text{WACC} - g}`,
      where: [[String.raw`t`, 'Tax rate on operating profit', ''], [String.raw`g`, 'Growth for ever', ''], [String.raw`\text{RONIC}`, 'Return on new invested capital', ''], [String.raw`\text{WACC}`, 'Weighted average cost of capital', '']],
      assumptions: 'Growth, returns and the ratio of EBIT to EBITDA constant for ever; g below the WACC.',
      note: 'With RONIC = WACC growth adds nothing, and the multiple no longer depends on g except through (1 + g).' },
    { id: 'mu-transaction', name: 'Transaction multiple and the premium in it',
      tex: String.raw`\text{Transaction multiple} = \frac{P_{\text{offer}} \times N_{\text{diluted}} + \text{Net debt and other claims}}{\text{EBITDA}}, \qquad \text{Premium} = \frac{P_{\text{offer}}}{P_{\text{undisturbed}}} - 1`,
      where: [[String.raw`P_{\text{offer}}`, 'Offer price per share', '$'], [String.raw`N_{\text{diluted}}`, 'Diluted shares at the offer price (treasury-stock method)', 'shares'], [String.raw`P_{\text{undisturbed}}`, 'Share price before news of the bid', '$']],
      assumptions: 'The claims are the same as in the trading enterprise value, so the two multiples differ only by the price paid.' },
  ],

  examples: [
    { level: 'simple', title: 'Calendarising Copperline and Quayside', fictional: true,
      setup: `Copperline Coffee’s financial year ends in March: EBITDA $${usd(coS.ebitdaFy[2028])} million in the year to March 2028 and $${usd(coS.ebitdaFy[2029])} million in the year to March 2029. Quayside Tea Co.’s ends in September: $${usd(quS.ebitdaFy[2028])} million to September 2028 and $${usd(quS.ebitdaFy[2029])} million forecast to September 2029. Their enterprise values on 14 May 2029 are $${usd(CO.ev)} million and $${usd(QU.ev)} million. Put both on calendar 2028 and find their EV/EBITDA.`,
      steps: [
        `Copperline (m = ${coS.fyEnd}): calendar 2028 has January–March from the year to March 2028 (${coS.fyEnd}/12) and April–December from the year to March 2029 (${12 - coS.fyEnd}/12). EBITDA = ${f2(coW)} × ${usd(coS.ebitdaFy[2028])} + ${f2(1 - coW)} × ${usd(coS.ebitdaFy[2029])} = $${usd(coCal)} million.`,
        `Quayside (m = ${quS.fyEnd}): January–September from the year to September 2028, October–December from the year to September 2029. EBITDA = ${f2(quW)} × ${usd(quS.ebitdaFy[2028])} + ${f2(1 - quW)} × ${usd(quS.ebitdaFy[2029])} = $${usd(quCal, 2)} million.`,
        `Multiples: Copperline ${usd(CO.ev)} ÷ ${usd(coCal)} = ${f2(CO.evEbitda)}×; Quayside ${usd(QU.ev)} ÷ ${usd(quCal, 2)} = ${f2(QU.evEbitda)}×.`,
        `On their latest published years instead, Copperline would be ${usd(CO.ev)} ÷ ${usd(coS.ebitdaFy[2029])} = ${f2(coLatest)}× (a year that ends three months later than the peers’) and Quayside ${usd(QU.ev)} ÷ ${usd(quS.ebitdaFy[2028])} = ${f2(quLatest)}× (a year that ends three months earlier).`,
      ],
      answer: `Calendar 2028 EBITDA: Copperline $${usd(coCal)} million (${f2(CO.evEbitda)}×), Quayside $${usd(quCal, 2)} million (${f2(QU.evEbitda)}×).`,
      interpretation: `Without calendarising, Copperline’s growing EBITDA would look ${f2(CO.evEbitda - coLatest)} turns cheaper and Quayside’s ${f2(quLatest - QU.evEbitda)} turns dearer than they are against December reporters. The weights assume EBITDA accrues evenly through the year; for a business with a strong Christmas quarter, use quarterly figures.` },
    { level: 'challenging', title: 'Is Morrow & Pike expensive against its peers?', fictional: true,
      setup: `On 14 May 2029 Morrow &amp; Pike traded at ${f2(MP.evEbitda)} times FY2028 EBITDA of $${usd(M.fy2028.ebitda)} million, with ${pc(growthOf('morrow'))}% expected growth and a ${pc(MP.roic)}% ROIC. The adjusted peer median is ${f2(medAdj)}×; the peer regression is ${f2(a)} + ${f2(b)} × growth (standard error ${f2(F.se)}). Its net debt and other claims are $${usd(claims, 0)} million; it has ${M.shares} million shares and options outstanding. Judge its multiple and find the share price each yardstick implies.`,
      steps: [
        `Against the median: ${f2(MP.evEbitda)} ÷ ${f2(medAdj)} − 1 = ${pc(morrowVsMedian)}% above. Enterprise value at the median: ${f2(medAdj)} × ${usd(M.fy2028.ebitda)} = $${usd(medAdj * M.fy2028.ebitda)} million; equity $${usd(medAdj * M.fy2028.ebitda - claims)} million; with the options solved by the closed form of the bridge lesson, $${f2(atMedian)} a share.`,
        `Against the line: ${f2(a)} + ${f2(b)} × ${f2(growthOf('morrow'))} = ${f2(fitted)}×. Enterprise value $${usd(fitted * M.fy2028.ebitda)} million; equity $${usd(fitted * M.fy2028.ebitda - claims)} million; $${f2(atFitted)} a share.`,
        `The residual is ${f2(MP.evEbitda)} − ${f2(fitted)} = ${f2(resid)} turns, less than one standard error (${f2(F.se)}): within the normal scatter of the peers.`,
        `With ROIC in the regression the fitted multiple is ${f2(fitted2)} and the residual ${f2(resid2)}: Morrow &amp; Pike’s ROIC is close to the peers’ middle, so returns explain little of its premium. That regression fits more tightly (standard error ${f2(se2)}), so the same premium is about ${f1(resid2 / se2)} standard errors: worth noticing, not proof of mispricing with ten companies.`,
        `Implied growth on the line: (${f2(MP.evEbitda)} − ${f2(a)}) ÷ ${f2(b)} = ${pc(impliedG)}%, against the analysts’ ${pc(growthOf('morrow'))}%.`,
      ],
      answer: `The median implies $${f2(atMedian)} a share and the growth line $${f2(atFitted)}, against the $${f2(M.undisturbed.price)} market price; Morrow &amp; Pike traded ${f2(resid)} turns above the line, within one standard error.`,
      interpretation: `The median said Morrow &amp; Pike was ${pc(morrowVsMedian, 0)}% dear; adjusting for growth shrinks that to a difference the peers’ own scatter easily explains. The market priced in a little more growth than the analysts forecast (${pc(impliedG)}% against ${pc(growthOf('morrow'))}%). In dollars, one standard error of the growth line is about $${f2(sePerShare)} a share, so the line’s range is $${f2(seLo)} to $${f2(seHi)}: the $${f2(M.undisturbed.price)} market price lies inside it and the DCF’s $${f2(D.morrow.perShare)} at its upper edge. The peer yardsticks say Morrow &amp; Pike was priced somewhat above companies like it; the DCF says the price was about right; both readings fit a company growing faster than its peers, not a bubble.` },
    { level: 'applied', title: 'The directors read the two proposals as multiples', fictional: true,
      setup: `Morrow &amp; Pike’s directors want the two proposals on one page beside the trading evidence: the undisturbed price ($${f2(M.undisturbed.price)}), Ironbridge’s $${f2(LBO.proposal)} and Harbour Street’s $${f2(DEAL.offer)}, as multiples of FY2028 EBITDA ($${usd(M.fy2028.ebitda)} million) and LTM EBITDA ($${usd(M.ltm.ebitda)} million). Net debt and other claims are $${usd(claims, 0)} million; diluted shares follow the treasury-stock method at each price.`,
      table: {
        head: ['Price per share', 'Diluted shares (m)', 'Enterprise value ($m)', 'EV/EBITDA FY2028', 'EV/EBITDA LTM'],
        rows: [
          [`$${f2(M.undisturbed.price)} (undisturbed)`, f3(D.morrow.market.undisturbed.diluted), usd(MP.ev), `${f2(MP.evEbitda)}×`, `${f2(ltmMultiple)}×`],
          [`$${f2(LBO.proposal)} (Ironbridge)`, f3(DL.dilutedShares({ price: LBO.proposal, shares: M.shares, options: M.options })), usd(lboEv), `${f2(lboMult)}×`, `${f2(lboLtm)}×`],
          [`$${f2(DEAL.offer)} (Harbour Street)`, f3(D.deal.dilutedAtOffer), usd(offerEv), `${f2(offerMult)}×`, `${f2(offerLtm)}×`],
        ],
        align: ['l', 'r', 'r', 'r', 'r'],
      },
      steps: [
        `Undisturbed: $${f2(M.undisturbed.price)} × ${f3(D.morrow.market.undisturbed.diluted)} million diluted shares = $${usd(MP.marketCap)} million; plus $${usd(claims, 0)} million = $${usd(MP.ev)} million; ÷ ${usd(M.fy2028.ebitda)} = ${f2(MP.evEbitda)}×, the trading multiple.`,
        `Harbour Street: $${f2(DEAL.offer)} × ${f3(D.deal.dilutedAtOffer)} = $${usd(D.deal.purchase)} million (more options are in the money at the higher price); plus $${usd(claims, 0)} million = $${usd(offerEv)} million; ${f2(offerMult)}× FY2028, ${f2(offerLtm)}× LTM.`,
        `The premium: ${pc(sharePremium)}% on the share price, ${pc(evUplift)}% on enterprise value (the claims do not rise with the price, so the enterprise premium is smaller).`,
        `Against the peer line’s ${f2(fitted)}× the offer pays ${f2(offerMult - fitted)} turns more, or $${usd((offerMult - fitted) * M.fy2028.ebitda, 0)} million: the price of control and of whatever synergies Harbour Street expects.`,
      ],
      answer: `Trading ${f2(MP.evEbitda)}× (${f2(ltmMultiple)}× LTM); Ironbridge ${f2(lboMult)}× (${f2(lboLtm)}× LTM); Harbour Street ${f2(offerMult)}× (${f2(offerLtm)}× LTM).`,
      interpretation: 'Both proposals are transaction multiples and should be judged against comparable takeovers and against what each buyer can afford, not against the trading peers alone. The directors now know what the offer asks Harbour Street to believe: about three turns of EBITDA above Morrow & Pike’s own trading multiple (three and a half above the peer line), value that Morrow & Pike does not have on its own. The mergers lesson values the synergies to see whether it is there.' },
  ],

  demo: [
    { widget: 'mu-regression', intro: 'The peers’ adjusted EV/EBITDA against expected growth. Fit growth alone, then tick ROIC as well: watch R² rise and the growth coefficient stay about the same.' },
    { widget: 'mu-implied', intro: 'Choose a multiple of Morrow & Pike’s FY2028 EBITDA and see the share price it implies after net debt, other claims and the options. The chart marks the undisturbed price and Harbour Street’s offer; find the multiple at which each is fair, and the growth the peer line would need.' },
  ],

  mistakes: [
    { title: 'Adjusting one side of the multiple', html: `Putting an IFRS 16 reporter on the US GAAP basis means taking the lease cost out of EBITDA <i>and</i> the lease liabilities out of enterprise value. Saltmarsh fixed on one side only gives ${f2(saMixA)}× or ${f2(saMixB)}× instead of ${f2(SA.evEbitda)}×.` },
    { title: 'Adding back every charge and keeping every gain', html: 'A one-off must be genuinely non-recurring, and gains are one-offs too. Analysts who only add back costs push every multiple down and make every target look cheap.' },
    { title: 'Comparing different years or different price dates', html: 'A March year end is three months ahead of a December one; an LTM multiple is not a last-year multiple; a price taken after a bid is not a trading price. Calendarise, choose one basis and one date, and use them for every company.' },
    { title: 'Using the median when the peers grow at different rates', html: `The median treats a 1.5% grower and an 11% grower as equally comparable. Morrow &amp; Pike is ${pc(morrowVsMedian, 0)}% above the median but only ${f2(resid)} turns above the growth line. Control for the fundamentals before calling a multiple high.` },
    { title: 'Adding a control premium to a transaction multiple', html: 'Transaction multiples already include what buyers paid for control. Use trading multiples plus a premium, or transaction multiples alone, not both; and never value a minority stake at a takeover multiple.' },
    { title: 'Reading R² as accuracy', html: `An R² of ${f2(F.r2)} from ten peers says the line fits these ten well on one day. It does not say the next company will be priced within a small margin, and it does not say growth causes the multiple.` },
  ],

  application: [
    { p: '<b>A fairness opinion.</b> When a board recommends an offer, its financial adviser usually presents a range of values on one chart: DCF ranges, trading multiples of the peers and transaction multiples of comparable deals, with the offer price drawn across them. The adjustments in this lesson decide where those bars sit. A reader of such an opinion should ask which peers were used, which year and which EBITDA, and whether the transaction multiples are recent.' },
    { p: '<b>An equity analyst’s screen.</b> A fund analyst covering food companies keeps a regression like the one above up to date each month. A company well above the line is priced for something the others are not (higher growth or better returns than the analysts expect); one well below it is either cheap or in trouble. The residual tells her where to look; the fundamental work decides which.' },
    { p: '<b>Valuing a private business.</b> A valuer pricing a private roaster for a shareholder dispute or an estate uses listed peers’ trading multiples, adjusted as here, and then asks whether the holding being valued is a minority stake (no premium) or the whole company (a control price, closer to transaction multiples).' },
    { case: `Morrow &amp; Pike’s directors conclude that the market priced their company fairly before the bids: ${f2(resid)} turns above its peers’ growth line, within the scatter, and close to the DCF. Both proposals pay transaction multiples well above the trading evidence. The question becomes what Harbour Street can afford to pay, which the mergers lesson answers. First, Harbour Street’s own shareholders have a question about Harbour Street: the next lesson values it as the sum of its parts.` },
  ],

  summary: [
    'Make the peers comparable before comparing them: one EBITDA definition, one accounting basis for leases, one period and one price date.',
    `Remove one-off charges and gains alike; put IFRS 16 reporters on the US GAAP basis (or the reverse) on both sides of the multiple; treat stock-based pay the same way for every company. The median moves from ${f2(medRep)}× to ${f2(medAdj)}×.`,
    'Calendarise non-December years by months; use LTM figures consistently; never use a price affected by a bid as a trading price.',
    `A regression of the multiple on growth (and ROIC) explains most of the spread: ${f2(a)} + ${f2(b)} × growth, R² ${f2(F.r2)}. Morrow &amp; Pike sits ${f2(resid)} turns above the line, within the scatter.`,
    'Growth deserves a higher multiple only when the return on new capital beats the cost of capital.',
    `Transaction multiples include a control premium: Harbour Street’s offer is ${f2(offerMult)}× against ${f2(MP.evEbitda)}× trading. Use trading multiples for minority stakes, transaction multiples for control, never both.`,
    `Run a multiple backwards to read the market’s expectations: ${f2(MP.evEbitda)}× implies ${pc(impliedG)}% growth on the peer line, and far more than any perpetual growth rate, so a period of faster growth is priced in.`,
  ],
  glossary: [
    { term: 'Last twelve months', def: 'The twelve months to the latest reported date: the last full financial year plus the year to date less the same period of the previous year. Abbreviated LTM (also called trailing twelve months, TTM).' },
    { term: 'Trading multiple', def: 'A valuation multiple computed from a listed company’s market price for small, freely traded holdings of its shares, with no premium for control.' },
    { term: 'Transaction multiple', def: 'A valuation multiple computed from the price paid (or offered) to acquire control of a whole company, divided by its earnings measure; it includes any control premium.' },
    { term: 'Control premium', def: 'The amount by which the price paid for control of a company exceeds the value of the same shares as small, freely traded holdings, usually measured against the share price before news of the bid.' },
  ],
  references: [
    { text: 'IFRS Foundation. <i>IFRS 16 Leases</i> (standard page).', url: 'https://www.ifrs.org/issued-standards/list-of-standards/ifrs-16-leases/', checked: '2026-12-18' },
    { text: 'Damodaran, A. <i>Enterprise Value Multiples by Sector (US)</i> (data page, January 2026). NYU Stern.', url: 'https://pages.stern.nyu.edu/~adamodar/New_Home_Page/datafile/vebitda.html', checked: '2026-12-18' },
  ],
  checks: [
    // the case
    { what: 'Ironbridge proposal', value: LBO.proposal, shown: 32.00 },
    { what: 'Harbour offer', value: DEAL.offer, shown: 38.00 },
    { what: 'Undisturbed price', value: M.undisturbed.price, shown: 29.00 },
    { what: 'June 30 price', value: M.june30.price, shown: 36.90 },
    { what: 'Peers', value: R.length, shown: 10 },
    // table: Morrow row and medians
    { what: 'Morrow adjusted EV/EBITDA', value: MP.ev / M.fy2028.ebitda, shown: 10.26 },
    { what: 'Morrow P/E diluted', value: MP.marketCap / M.fy2028.netIncome, shown: 17.4, tol: 0.05 },
    { what: 'Median adjusted', value: median(R.map((r) => r.ev / r.ebitda)), shown: 9.34 },
    { what: 'Median as reported', value: median(R.map(asReported)), shown: 9.08 },
    { what: 'Median growth', value: median(PEERS.map((p) => p.growth)) * 100, shown: 5.75 },
    { what: 'Median ROIC', value: median(PEERS.map((p) => p.roic)) * 100, shown: 10.45 },
    { what: 'Median P/E', value: D.peers.medianPe, shown: 15.5, tol: 0.05 },
    { what: 'Morrow vs median', value: (MP.evEbitda / medAdj - 1) * 100, shown: 9.9, tol: 0.05 },
    { what: 'Morrow vs median rounded', value: (MP.evEbitda / medAdj - 1) * 100, shown: 10, tol: 0.5 },
    { what: 'Morrow growth', value: PEERS[0].growth * 100, shown: 7.0 },
    { what: 'Morrow ROIC', value: PEERS[0].roic * 100, shown: 10.9 },
    // one-offs
    { what: 'Tidewater reported EBITDA', value: tiS.ebitda, shown: 150.0 },
    { what: 'Tidewater charge', value: tiOne, shown: 12.0 },
    { what: 'Tidewater adjusted', value: tiS.ebitda + 12, shown: 162.0 },
    { what: 'Tidewater reported multiple', value: TI.evReported / 150, shown: 11.51 },
    { what: 'Tidewater adjusted multiple', value: TI.ev / 162, shown: 10.66 },
    { what: 'Bellwether EBITDA', value: beS.ebitda, shown: 96.0 },
    { what: 'Bellwether gain', value: -beOne, shown: 6.0 },
    { what: 'Bellwether adjusted', value: 96 - 6, shown: 90.0 },
    { what: 'Bellwether reported multiple', value: BE.ev / 96, shown: 7.86 },
    { what: 'Bellwether adjusted multiple', value: BE.ev / 90, shown: 8.38 },
    // leases
    { what: 'Saltmarsh EBITDA', value: saS.ebitda, shown: 118.0 },
    { what: 'Saltmarsh rent', value: saRent, shown: 14.0 },
    { what: 'Saltmarsh leases', value: saLeases, shown: 90.0 },
    { what: 'Saltmarsh US EBITDA', value: 118 - 14, shown: 104.0 },
    { what: 'Saltmarsh EV with leases', value: saS.price * saS.shares + saS.debt + saS.leases - saS.cash, shown: 1101.65 },
    { what: 'Saltmarsh EV without leases', value: saS.price * saS.shares + saS.debt - saS.cash, shown: 1011.65 },
    { what: 'Saltmarsh adjusted multiple', value: 1011.65 / 104, shown: 9.73 },
    { what: 'Saltmarsh reported multiple', value: 1101.65 / 118, shown: 9.34 },
    { what: 'Saltmarsh mix A', value: 1101.65 / 104, shown: 10.59 },
    { what: 'Saltmarsh mix B', value: 1011.65 / 118, shown: 8.57 },
    // stock pay
    { what: 'Quayside stock pay', value: quStock, shown: 6.0 },
    { what: 'Quayside EBITDA with stock pay', value: QU.ebitda + 6, shown: 68.5 },
    { what: 'Quayside multiple', value: QU.ev / QU.ebitda, shown: 11.33 },
    { what: 'Quayside multiple with stock pay added', value: QU.ev / 68.5, shown: 10.34 },
    // calendarising
    { what: 'Copperline weight', value: 3 / 12, shown: 0.25 },
    { what: 'Copperline other weight', value: 9 / 12, shown: 0.75 },
    { what: 'Quayside weight', value: 9 / 12, shown: 0.75 },
    { what: 'Quayside other weight', value: 3 / 12, shown: 0.25 },
    { what: 'Copperline FY2028', value: coS.ebitdaFy[2028], shown: 88.0 },
    { what: 'Copperline FY2029', value: coS.ebitdaFy[2029], shown: 96.0 },
    { what: 'Copperline CY2028', value: 0.25 * 88 + 0.75 * 96, shown: 94.0 },
    { what: 'Quayside FY2028', value: quS.ebitdaFy[2028], shown: 60.0 },
    { what: 'Quayside FY2029', value: quS.ebitdaFy[2029], shown: 70.0 },
    { what: 'Quayside CY2028', value: 0.75 * 60 + 0.25 * 70, shown: 62.50 },
    { what: 'Quayside CY2028 1dp', value: 0.75 * 60 + 0.25 * 70, shown: 62.5 },
    { what: 'Copperline EV', value: coS.price * coS.shares + coS.debt - coS.cash, shown: 840.8 },
    { what: 'Quayside EV', value: quS.price * quS.shares + quS.debt - quS.cash, shown: 708.0 },
    { what: 'Copperline multiple', value: 840.8 / 94, shown: 8.94 },
    { what: 'Quayside multiple', value: 708 / 62.5, shown: 11.33 },
    { what: 'Copperline latest', value: 840.8 / 96, shown: 8.76 },
    { what: 'Quayside latest', value: 708 / 60, shown: 11.80 },
    { what: 'Copperline turns cheaper', value: 840.8 / 94 - 840.8 / 96, shown: 0.19 },
    { what: 'Quayside turns dearer', value: 708 / 60 - 708 / 62.5, shown: 0.47 },
    // LTM
    { what: 'Morrow FY2028 EBITDA', value: M.fy2028.ebitda, shown: 127.2 },
    { what: 'H1 2029 EBITDA', value: M.h1[2029].ebitda, shown: 65.8 },
    { what: 'H1 2028 EBITDA', value: M.h1[2028].ebitda, shown: 61.0 },
    { what: 'LTM EBITDA', value: 127.2 + 65.8 - 61.0, shown: 132.0 },
    { what: 'Morrow undisturbed EV', value: 29 * D.morrow.market.undisturbed.diluted + 160 - 36 + 16 + 9 - 20, shown: 1304.9 },
    { what: 'LTM multiple', value: MP.ev / 132, shown: 9.89 },
    // regression
    { what: 'Intercept', value: F.intercept, shown: 7.00 },
    { what: 'Slope', value: F.slope, shown: 38.86 },
    { what: 'Turns per point', value: F.slope / 100, shown: 0.389, tol: 0.0005 },
    { what: 'R²', value: F.r2, shown: 0.78 },
    { what: 'R² percent', value: F.r2 * 100, shown: 78, tol: 0.5 },
    { what: 'n', value: F.n, shown: 10 },
    { what: 'Morrow growth 2dp', value: 0.07, shown: 0.07 },
    { what: 'Fitted Morrow', value: F.intercept + F.slope * 0.07, shown: 9.72 },
    { what: 'Residual', value: MP.evEbitda - (F.intercept + F.slope * 0.07), shown: 0.54 },
    { what: 'Gap to median', value: MP.evEbitda - medAdj, shown: 0.92 },
    { what: 'Fitted minus median', value: F.intercept + F.slope * 0.07 - medAdj, shown: 0.38 },
    { what: 'Share of gap explained (two-fifths)', value: (fitted - medAdj) / (MP.evEbitda - medAdj), shown: 0.4, tol: 0.03 },
    { what: 'Implied perpetual growth more than twice 3%', value: impliedPerp / MF.terminalGrowth, shown: 2.28, tol: 0.3 },
    { what: 'SE of regression', value: F.se, shown: 0.66 },
    { what: 'Residual–ROIC correlation', value: residRoic, shown: 0.81 },
    { what: 'Saltmarsh ROIC', value: saS.roic * 100, shown: 17 },
    { what: 'Fernhill ROIC', value: src('fernhill').roic * 100, shown: 15 },
    { what: 'Tidewater ROIC', value: tiS.roic * 100, shown: 7.5 },
    { what: 'Two-variable intercept', value: c0, shown: 4.92 },
    { what: 'Two-variable growth', value: cg, shown: 41.44 },
    { what: 'Two-variable ROIC', value: cr, shown: 17.17 },
    { what: 'Two-variable R²', value: F2.r2, shown: 0.93 },
    { what: 'Two-variable fitted Morrow', value: c0 + cg * 0.07 + cr * 0.109, shown: 9.69 },
    { what: 'Two-variable residual', value: MP.evEbitda - (c0 + cg * 0.07 + cr * 0.109), shown: 0.57 },
    { what: 'Two-variable SE', value: se2, shown: 0.41 },
    { what: 'Two-variable residual in SEs', value: resid2 / se2, shown: 1.4, tol: 0.05 },
    { what: 'Adjusted R² growth alone', value: adj1, shown: 0.75 },
    { what: 'Adjusted R² with ROIC', value: adj2, shown: 0.90 },
    { what: 'Harbour ROIC', value: src('harbour').roic * 100, shown: 8.5 },
    { what: 'Graniteview ROIC', value: src('graniteview').roic * 100, shown: 9.0 },
    { what: 'Harbour below line', value: F.residuals[R.findIndex((r) => r.id === 'harbour')] < -0.5 ? 1 : 0, shown: 1 },
    { what: 'Graniteview below line', value: F.residuals[R.findIndex((r) => r.id === 'graniteview')] < -0.5 ? 1 : 0, shown: 1 },
    { what: 'Tidewater lowest ROIC', value: Math.min(...PEERS.map((p) => p.roic)) * 100, shown: 7.5 },
    { what: 'One SE in $ a share', value: valueAt(fitted + F.se) - valueAt(fitted), shown: 2.01 },
    { what: 'Line minus one SE', value: valueAt(fitted - F.se), shown: 25.35 },
    { what: 'Line plus one SE', value: valueAt(fitted + F.se), shown: 29.37 },
    { what: 'Damodaran food processing (positive-EBITDA firms, January 2026)', value: 10.01, shown: 10, tol: 0.05 },
    { what: 'Damodaran soft drinks', value: 16.90, shown: 17, tol: 0.15 },
    { what: 'Reinvestment 2033', value: (D.morrow.forecast.at(-1).capex - D.morrow.forecast.at(-1).da + D.morrow.forecast.at(-1).dNwc) / D.morrow.forecast.at(-1).nopat * 100, shown: 11.4, tol: 0.05 },
    { what: 'RONIC the Gordon TV implies', value: 0.03 / rr33 * 100, shown: 26, tol: 0.5 },
    { what: 'DCF with the value-driver TV', value: perDriver, shown: 25.07 },
    { what: 'Offer turns over trading (about three)', value: offerMult - MP.evEbitda, shown: 3, tol: 0.05 },
    { what: 'Offer turns over line (three and a half)', value: offerMult - fitted, shown: 3.5, tol: 0.05 },
    { what: 'LTM vs FY gap for Ironbridge', value: (32 * DL.dilutedShares({ price: 32, shares: 40, options: M.options }) + 129) * (1 / 127.2 - 1 / 132), shown: 0.41 },
    // transaction multiples
    { what: 'Offer diluted shares', value: D.deal.dilutedAtOffer, shown: 40.989, tol: 0.0005 },
    { what: 'Offer purchase', value: 38 * D.deal.dilutedAtOffer, shown: 1557.6 },
    { what: 'Offer EV', value: 38 * D.deal.dilutedAtOffer + 129, shown: 1686.6 },
    { what: 'Offer multiple', value: (38 * D.deal.dilutedAtOffer + 129) / 127.2, shown: 13.26 },
    { what: 'Offer LTM multiple', value: (38 * D.deal.dilutedAtOffer + 129) / 132, shown: 12.78 },
    { what: 'EV uplift', value: ((38 * D.deal.dilutedAtOffer + 129) / MP.ev - 1) * 100, shown: 29.3, tol: 0.05 },
    { what: 'Share premium', value: (38 / 29 - 1) * 100, shown: 31.0, tol: 0.05 },
    { what: 'Ironbridge FY multiple', value: (32 * DL.dilutedShares({ price: 32, shares: 40, options: M.options }) + 129) / 127.2, shown: 11.25 },
    { what: 'Ironbridge LTM multiple', value: lboEv / 132, shown: 10.84 },
    { what: 'Ironbridge EV', value: lboEv, shown: 1431.2 },
    { what: 'Ironbridge diluted', value: DL.dilutedShares({ price: 32, shares: 40, options: M.options }), shown: 40.694, tol: 0.0005 },
    { what: 'Undisturbed diluted', value: D.morrow.market.undisturbed.diluted, shown: 40.548, tol: 0.0005 },
    { what: 'Undisturbed market cap', value: 29 * D.morrow.market.undisturbed.diluted, shown: 1175.9 },
    { what: 'Claims', value: 160 - 36 + 16 + 12 * 0.75 - 20, shown: 129 },
    { what: 'June 30 multiple', value: (M.june30.price * D.morrow.market.june30.diluted + 129) / 127.2, shown: 12.89 },
    { what: 'Offer over fitted turns', value: offerMult - fitted, shown: 3.54 },
    { what: 'Offer over fitted $m', value: (offerMult - fitted) * 127.2, shown: 450, tol: 0.5 },
    // values at the yardsticks
    { what: 'EV at median', value: medAdj * 127.2, shown: 1187.5, tol: 0.05 },
    { what: 'Equity at median', value: medAdj * 127.2 - 129, shown: 1058.5, tol: 0.05 },
    { what: 'Per share at median', value: atMedian, shown: 26.21 },
    { what: 'EV at fitted', value: fitted * 127.2, shown: 1236.2, tol: 0.05 },
    { what: 'Equity at fitted', value: fitted * 127.2 - 129, shown: 1107.2, tol: 0.05 },
    { what: 'Per share at fitted', value: atFitted, shown: 27.37 },
    { what: 'Per share at fitted check by TSM', value: (fitted * 127.2 - 129) / DL.dilutedShares({ price: atFitted, shares: 40, options: M.options }), shown: 27.37 },
    { what: 'Implied growth', value: (MP.evEbitda - F.intercept) / F.slope * 100, shown: 8.4, tol: 0.05 },
    { what: 'DCF per share', value: D.morrow.perShare, shown: 29.43 },
    // value driver
    { what: 'WACC', value: W * 100, shown: 9.11 },
    { what: 'ROIC', value: roic * 100, shown: 10.9, tol: 0.05 },
    { what: 'EBIT share', value: 99.3 / 127.2 * 100, shown: 78.1, tol: 0.05 },
    { what: 'Tax', value: TAX * 100, shown: 25 },
    { what: 'Terminal growth', value: 3, shown: 3 },
    { what: 'Justified at 3%', value: 0.75 * (99.3 / 127.2) * 1.03 * (1 - 0.03 / roic) / (W - 0.03), shown: 7.16 },
    { what: 'Justified at 3% with RONIC = WACC (not shown)', value: justAtWacc, shown: justAtWacc },
    { what: 'Implied perpetual growth', value: impliedPerp * 100, shown: 6.8, tol: 0.05 },
    { what: 'Implied perpetual growth reproduces the multiple', value: justified(impliedPerp), shown: 10.26 },
  ],
};
