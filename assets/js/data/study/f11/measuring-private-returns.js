// measuring-private-returns.js — F11 · Measuring private returns. Content only; exercises are in
// measuring-private-returns.ex.js.
// Figures from case.js: DERIVED.ironbridge and DERIVED.larkspur (Northfield's net cash flows, NAVs, multiples, IRRs and
// public market equivalents), MARKET_INDEX (the SIMULATED Harbourline Total Market Index, total return) and BENCHMARKS
// (fictional quartiles). Computed here: the J-curves of Northfield's two stakes, and small fictional examples of IRR
// timing, a subscription line and time- against money-weighted returns. Research and ILPA's guidance are real and
// sourced. Every number is computed here and restated in `checks`.
import { IRONBRIDGE, LARKSPUR, MARKET_INDEX, BENCHMARKS, DERIVED as D } from './case.js?v=51';
import * as AL from '../../../core/alts.js?v=51';

const f0 = (x) => x.toLocaleString('en-US', { maximumFractionDigits: 0 });
const f1 = (x) => x.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const f2 = (x) => x.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const pc = (x, d = 1) => (x * 100).toFixed(d);
const dateText = (iso) => { const [y, m] = iso.split('-').map(Number); return `${['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][m - 1]} ${y}`; };

const IBD = D.ironbridge, LKD = D.larkspur, IM = IBD.multiples, LM = LKD.multiples;
const BO = BENCHMARKS.buyout2019, VC = BENCHMARKS.venture2018;
const idx = (d) => MARKET_INDEX[d];
const ibKs = AL.ksPme({ flows: IBD.lp.flows, nav: IBD.lp.nav, index: MARKET_INDEX });
const lkKs = AL.ksPme({ flows: LKD.lp.flows, nav: LKD.lp.nav, index: MARKET_INDEX });
const lkLn = AL.lnPme({ flows: LKD.lp.flows, nav: LKD.lp.nav, index: MARKET_INDEX });
// ---------------------------------------------------------------- the J-curve: cumulative net cash flow, by date
const jcurve = (flows) => {
  const byDate = {}; flows.forEach((f) => { byDate[f.date] = (byDate[f.date] ?? 0) + f.cf; });
  let c = 0, low = 0, lowDate = null, back = null;
  for (const d of Object.keys(byDate).sort()) { c += byDate[d]; if (c < low) { low = c; lowDate = d; } if (back === null && low < 0 && c >= 0) back = d; }
  return { low, lowDate, back, end: c };
};
const ibJ = jcurve(IBD.lp.flows), lkJ = jcurve(LKD.lp.flows);
const lkBig = LKD.lp.flows.reduce((m, f) => (f.cf > m.cf ? f : m), { cf: 0 });
// ---------------------------------------------------------------- the market (SIMULATED)
const lowIdx = Object.entries(MARKET_INDEX).filter(([d]) => d >= '2019-12-31').reduce((m, e) => (e[1] < m[1] ? e : m));
const ibLastDist = IBD.lp.flows.filter((f) => f.cf > 0).map((f) => f.date).sort().at(-1);   // Ironbridge's last distribution
// ---------------------------------------------------------------- fictional examples
const irrEarly = 2 ** (1 / 3) - 1, irrLate = 2 ** (1 / 8) - 1;                      // MOIC 2.0 over 3 and 8 years
const SUB = { invest: 100, proceeds: 180, years: 4, lineRate: 0.06, lineYears: 1 };
const subNo = (SUB.proceeds / SUB.invest) ** (1 / SUB.years) - 1;
const subCall = SUB.invest * (1 + SUB.lineRate) ** SUB.lineYears;
const subYes = (SUB.proceeds / subCall) ** (1 / (SUB.years - SUB.lineYears)) - 1;
const tw = AL.twr({ nav: [100, 320, 288], contributions: [100, 200, 0], distributions: [0, 0, 0], perYear: 1 });
// ---------------------------------------------------------------- Halden's sale a year earlier or later (gross deal flows)
const addQ = (iso, q) => { const [y, m] = iso.split('-').map(Number); return new Date(Date.UTC(y, m + 3 * q, 0)).toISOString().slice(0, 10); };
const unreal = IRONBRIDGE.deals.filter((d) => !d.exit).reduce((s, d) => s + d.equity1, 0);
const grossMoved = (q) => {
  const flows = [...IRONBRIDGE.deals.map((d) => ({ date: d.entry, cf: -d.equity0 })), ...IRONBRIDGE.deals.filter((d) => d.exit).map((d) => ({ date: d.name === 'Halden Packaging' ? addQ(d.exit, q) : d.exit, cf: d.equity1 }))];
  const nav = { date: '2029-06-30', value: unreal };
  return { irr: AL.xirr([...flows, { date: nav.date, cf: unreal }]), ks: AL.ksPme({ flows, nav, index: MARKET_INDEX }).pme, da: AL.directAlpha({ flows, nav, index: MARKET_INDEX }).alpha };
};
const gEarly = grossMoved(-4), gNow = grossMoved(0), gLate = grossMoved(4);

// ---------------------------------------------------------------- independent recomputations for checks
const tot = (flows, sign) => flows.filter((f) => Math.sign(f.cf) === sign).reduce((s, f) => s + f.cf, 0) * sign;
const chk = {
  ibPaid: tot(IBD.lp.flows, -1), ibDist: tot(IBD.lp.flows, 1), ibNav: IBD.lp.nav.value,
  lkPaid: tot(LKD.lp.flows, -1), lkDist: tot(LKD.lp.flows, 1), lkNav: LKD.lp.nav.value,
  ibCfv: IBD.lp.flows.filter((f) => f.cf < 0).reduce((s, f) => s - f.cf * idx('2029-06-30') / idx(f.date), 0),
  ibDfv: IBD.lp.flows.filter((f) => f.cf > 0).reduce((s, f) => s + f.cf * idx('2029-06-30') / idx(f.date), 0),
  lnIb: -IBD.lp.flows.reduce((s, f) => s + f.cf * idx('2029-06-30') / idx(f.date), 0),
  lnLk: -LKD.lp.flows.reduce((s, f) => s + f.cf * idx('2029-06-30') / idx(f.date), 0),
};
const quart = (x, q) => (x >= q.q1 ? 'top' : x >= q.median ? 'second' : x >= q.q3 ? 'third' : 'bottom');

const multRows = [
  ['Paid in', f2(IM.paidIn), f2(LM.paidIn)],
  ['Distributed', f2(IM.distributed), f2(LM.distributed)],
  ['NAV, 30 June 2029', f2(IM.nav), f2(LM.nav)],
  ['DPI', `${f2(IM.dpi)}×`, `${f2(LM.dpi)}×`],
  ['RVPI', `${f2(IM.rvpi)}×`, `${f2(LM.rvpi)}×`],
  ['TVPI', `${f2(IM.tvpi)}×`, `${f2(LM.tvpi)}×`],
  ['Net IRR', `${pc(IBD.irr, 2)}%`, `${pc(LKD.irr, 2)}%`],
  ['KS-PME', `${f2(ibKs.pme)}`, `${f2(lkKs.pme)}`],
  ['Direct alpha', `${pc(IBD.pme.directAlpha, 2)}%`, `${pc(LKD.pme.directAlpha, 2)}%`],
];
const benchRows = [
  ['Net IRR: Ironbridge IV against 2019 buyouts', `${pc(IBD.irr)}%`, `${pc(BO.irr.q1)}%`, `${pc(BO.irr.median)}%`, `${pc(BO.irr.q3)}%`, quart(IBD.irr, BO.irr)],
  ['TVPI: Ironbridge IV against 2019 buyouts', `${f2(IM.tvpi)}×`, `${f2(BO.tvpi.q1)}×`, `${f2(BO.tvpi.median)}×`, `${f2(BO.tvpi.q3)}×`, quart(IM.tvpi, BO.tvpi)],
  ['Net IRR: Larkspur III against 2018 venture', `${pc(LKD.irr)}%`, `${pc(VC.irr.q1)}%`, `${pc(VC.irr.median)}%`, `${pc(VC.irr.q3)}%`, quart(LKD.irr, VC.irr)],
  ['TVPI: Larkspur III against 2018 venture', `${f2(LM.tvpi)}×`, `${f2(VC.tvpi.q1)}×`, `${f2(VC.tvpi.median)}×`, `${f2(VC.tvpi.q3)}×`, quart(LM.tvpi, VC.tvpi)],
];

export default {
  slug: 'measuring-private-returns',
  title: 'Measuring private returns',
  blurb: 'IRR, TVPI, DPI and RVPI, the J-curve, vintage-year quartiles and public market equivalents: how to tell whether Ironbridge IV and Larkspur III have earned their keep, and what each measure hides.',
  status: 'reviewed',
  objectives: [
    'Calculate a fund’s TVPI, DPI and RVPI, and explain what each says about realised and unrealised value.',
    'Explain why a fund’s IRR depends on timing, how early distributions and subscription lines raise it, and why funds report money-weighted rather than time-weighted returns.',
    'Calculate the Kaplan–Schoar PME and direct alpha against a market index, and explain why the Long–Nickels method can break down.',
    'Compare a fund with its vintage-year peers by quartile, and explain the J-curve.',
    'Evaluate a fund’s record using several measures together.',
  ],
  prerequisites: [
    { lesson: 'f11/fund-structures-fees-and-carry', why: 'Where a fund’s net cash flows and NAV come from: calls, fees, the waterfall and accrued carry.' },
    { lesson: 'f05/investment-criteria', why: 'IRR, its reinvestment assumption and why it can mislead.' },
    { lesson: 'f06/measuring-returns', why: 'Time-weighted and money-weighted returns.' },
  ],
  case: 'lantern',
  concept: [
    { case: `The investment committee wants to know whether Northfield’s two oldest private funds have earned their keep. ${IRONBRIDGE.name} (a ${IRONBRIDGE.vintage} buyout fund) and ${LARKSPUR.name} (a ${LARKSPUR.vintage} venture fund) have both returned more cash than Northfield paid in, and both report healthy IRRs. The committee’s question is sharper: would Northfield have done better in an index fund?` },
    { p: 'A listed fund has a price every day, so its return is easy to measure. A private fund has only its cash flows, in and out at dates the GP chooses, and a NAV that is the manager’s estimate. Four kinds of measure are used, and each answers a different question: multiples (how much money came back per dollar paid in), the IRR (at what annual rate), comparisons with peer funds of the same <g>vintage year</g>, and public market equivalents (whether the same cash flows would have done better in the stock market).' },
    { h: 'Multiples: TVPI, DPI and RVPI' },
    { p: 'Paid-in capital is everything the LP has paid to the fund, for investments and fees. <g>DPI</g> (distributions to paid-in) is what has come back in cash; <g>RVPI</g> (residual value to paid-in) is the NAV still in the fund; their sum, <g>TVPI</g> (total value to paid-in), is the fund’s net multiple so far. DPI is money in the bank; RVPI is an estimate that may or may not turn into cash.' },
    { table: {
      caption: 'Northfield’s stakes on 30 June 2029 ($ millions, net of fees and carry; fictional)',
      head: ['', IRONBRIDGE.name, LARKSPUR.name],
      rows: multRows,
      align: ['left', 'right', 'right'],
      note: `PMEs and direct alpha are against the Harbourline Total Market Index (SIMULATED). The NAVs are after the carry the GPs would earn on a sale at the marks.`,
    } },
    { p: `Both funds have already paid back more than Northfield paid in: Ironbridge IV ${f2(IM.dpi)} times and Larkspur III ${f2(LM.dpi)} times. The difference is in what remains. Only ${pc(IM.unrealisedShare)}% of Ironbridge’s total value is unrealised; ${pc(LM.unrealisedShare)}% of Larkspur’s is, most of it in one company, Sablewood. Larkspur’s higher TVPI rests far more on the manager’s marks.` },
    { p: 'The NAV in RVPI is the manager’s estimate of what the remaining investments are worth, made under fair-value accounting: usually with valuation multiples from comparable listed companies or recent transactions, and checked by auditors once a year. It is not a price anyone has paid. Marks tend to move more slowly than market prices, and a large mark on a single company can change a great deal when it is finally sold, so an RVPI deserves less weight the larger it is and the more concentrated it is. Smoothed returns and biases looks at what this does to measured risk.' },
    { h: 'The J-curve' },
    { p: `A private fund’s net cash flow starts negative and stays negative for years: the first calls pay for investments and fees, and the good investments are sold only later, while the failures show up early. Plotted cumulatively, the LP’s net cash position traces a <g>J-curve</g>. Northfield’s Ironbridge stake reached its low of $${f2(-ibJ.low)} million out of pocket in ${dateText(ibJ.lowDate)}, just before Halden Packaging was sold, and was back in profit in ${dateText(ibJ.back)}. Larkspur bottomed at $${f2(-lkJ.low)} million in ${dateText(lkJ.lowDate)} and recovered only in ${dateText(lkJ.back)}, when Quillfeather’s sale paid Northfield $${f2(lkBig.cf)} million. The same shape appears in the reported IRR, which is negative or meaningless for a fund’s first few years.` },
  ],
  theory: [
    { h: 'What the IRR measures, and what it hides' },
    { p: `The IRR of a fund is its money-weighted return: the discount rate that makes the present value of the LP’s contributions equal to that of its distributions and the final NAV (F05). It is the right kind of return for a private fund, because the GP, not the LP, decides when money goes in and out; Yale reports its illiquid asset classes this way for exactly that reason. Its time-weighted counterpart, which chains period returns, measures a manager who does not control the flows. Suppose a fund (fictional) worth $100 gains 20% in a year, an investor then adds $200, and the fund falls 10%, ending at $288. The time-weighted return is (1.2 × 0.9)<sup>1/2</sup> − 1 = ${pc(tw.twr, 2)}% a year; the investor’s money-weighted return is ${pc(tw.mwr, 2)}%, because most of the money arrived just before the fall.` },
    { p: `But the IRR rewards speed as much as size. Two funds that each double the LP’s money have a TVPI of 2.0×; if one does it in 3 years its IRR is ${pc(irrEarly, 2)}%, and if the other takes 8 years it is ${pc(irrLate, 2)}%. An early, modest sale can lift a fund’s IRR for its whole life, which is why GPs like quick exits, and a high IRR on a small multiple may make little money. Always read the IRR next to the TVPI.` },
    { p: `Ironbridge IV shows how much timing matters. On the deals’ own cash flows its gross IRR is ${pc(gNow.irr, 2)}%. Had Halden Packaging been sold for the same price a year earlier, in June 2023, the IRR would have been ${pc(gEarly.irr, 2)}%; a year later, ${pc(gLate.irr, 2)}%. The multiple is the same in all three cases. The PME moves too, but for a different reason: it depends on where the index stood when the money came back. A year earlier the index (SIMULATED) was higher relative to its June 2029 level, so the KS-PME would have been ${f2(gEarly.ks)} rather than ${f2(gNow.ks)}.` },
    { p: `<b>Subscription lines.</b> Many funds borrow short-term against the LPs’ uncalled commitments and call the capital later to repay the loan. The investments are the same, but the LPs’ money is out for a shorter time, so the IRR rises. Suppose a fund (fictional) invests $${f0(SUB.invest)} million and receives $${f0(SUB.proceeds)} million ${SUB.years} years later. Called at once, the LPs’ IRR is ${pc(subNo, 2)}%. If the fund borrows for a year at ${pc(SUB.lineRate, 0)}% and then calls $${f0(subCall)} million to repay it, the LPs’ IRR rises to ${pc(subYes, 2)}% while their multiple falls from ${f2(SUB.proceeds / SUB.invest)}× to ${f2(SUB.proceeds / subCall)}×, because the interest is a cost. The preferred return also starts later, so the GP may reach its carry sooner. ILPA recommends that GPs report net IRR with and without the effect of credit facilities, and that the preferred return run from the date a facility is drawn.` },
    { h: 'Peer comparison: vintage years and quartiles' },
    { p: `Private funds are compared with funds of the same strategy and vintage year, because the year of a fund’s first investment largely sets the prices it paid and the markets it sold into. Benchmark providers report quartiles of net IRR and TVPI by vintage. The Harbourline Private Markets Benchmark (fictional) has ${BO.funds} buyout funds of 2019 and ${VC.funds} venture funds of 2018.` },
    { table: {
      caption: 'Northfield’s two funds against their vintage-year peers, 30 June 2029 (fictional)',
      head: ['Measure', 'Fund', 'Top quartile (Q1)', 'Median', 'Bottom quartile (Q3)', 'Fund’s quartile'],
      rows: benchRows,
      align: ['left', 'right', 'right', 'right', 'right', 'left'],
      note: 'Q1 is the boundary of the top quarter; a fund above it is top quartile.',
    } },
    { p: `Ironbridge IV is second quartile on both measures: above the median, below the top quarter. Larkspur III is top quartile on TVPI but only second on IRR, because its biggest winner, Quillfeather, was sold in its eighth year. Quartile tables have well-known weaknesses: funds report voluntarily, so the sample may be biased; quartiles for young funds rest on NAVs; and a GP can usually find some benchmark on which it is “top quartile”.` },
    { h: 'Public market equivalents' },
    { p: 'The question an endowment really asks is whether the same money, paid in and taken out on the same dates, would have done better in an index fund. A <g>public market equivalent</g> (PME) answers it. Three versions are common.' },
    { list: [
      `<b>Kaplan–Schoar PME (KS-PME).</b> Grow every contribution and every distribution by the index from its date to the reporting date, and divide the grown distributions plus the NAV by the grown contributions. Above 1, the fund beat the index on the same timing. Kaplan and Schoar used this measure in their 2005 study of US private-equity funds, which found that average returns net of fees were roughly equal to the S&P 500’s, with very wide dispersion across funds.`,
      `<b>Direct alpha.</b> The IRR of the same grown flows with the NAV: an annual rate of outperformance. It is zero exactly when the KS-PME is 1, and is in effect an annualised KS-PME. It was proposed by Gredil, Griffiths and Stucke.`,
      `<b>Long–Nickels (the index comparison method, 1996).</b> Buy the index with each contribution and sell it with each distribution, then compare the fund’s IRR with the IRR using the index position left at the end. If the fund pays out much more than the index could have produced, that position goes negative, a short position, and the method breaks down.`,
    ] },
    { math: String.raw`\text{KS-PME} = \frac{\sum_j D_j\, \frac{I_T}{I_{t_j}} + \text{NAV}_T}{\sum_i C_i\, \frac{I_T}{I_{t_i}}}` },
    { p: `For Ironbridge IV the KS-PME is ${f2(ibKs.pme)} and direct alpha ${pc(IBD.pme.directAlpha, 2)}% a year; for Larkspur III ${f2(lkKs.pme)} and ${pc(LKD.pme.directAlpha, 2)}%. Both beat the market on their own timing. Long–Nickels fails for both: the index positions left at June 2029 are −$${f2(-IBD.pme.lnNav)} million and −$${f2(-lkLn.lnNav)} million, because both funds paid Northfield more than an index position bought with the same contributions could pay out; for Ironbridge much of it came when the index (SIMULATED) was low. It stood at ${f1(idx('2019-12-31'))} when Ironbridge made its first call, fell to ${f1(lowIdx[1])} in ${dateText(lowIdx[0])} and was still only ${f1(idx('2024-06-30'))} when Halden’s proceeds arrived.` },
    { callout: 'warn', title: 'A PME is only as good as its index', html: 'A PME measures performance against the index you choose. Buyouts hold smaller, more levered companies than a broad index, so a fair comparison may use a small-company index or adjust for leverage; venture is closer to a growth or technology index. A KS-PME above 1 against the wrong index may simply reward the fund for taking more market risk.' },
  ],
  formulas: [
    { id: 'mr-multiples', name: 'TVPI, DPI and RVPI', tex: String.raw`\text{TVPI} = \frac{D + \text{NAV}}{P} = \underbrace{\frac{D}{P}}_{\text{DPI}} + \underbrace{\frac{\text{NAV}}{P}}_{\text{RVPI}}`, where: [['D', 'Distributions received to date', '$'], [String.raw`\text{NAV}`, 'Net asset value of the stake now', '$'], ['P', 'Capital paid in (investments and fees)', '$']], note: 'All net of fees and carry for an LP.' },
    { id: 'mr-ks', name: 'Kaplan–Schoar public market equivalent', tex: String.raw`\text{KS-PME} = \frac{\sum_j D_j\, I_T / I_{t_j} + \text{NAV}_T}{\sum_i C_i\, I_T / I_{t_i}}`, where: [['D_j', 'Distribution j, received at time t<sub>j</sub>', '$'], ['C_i', 'Contribution i, paid at time t<sub>i</sub>', '$'], ['I_t', 'Level of the market index (total return) at time t', 'index points'], ['T', 'Reporting date', 'date'], [String.raw`\text{NAV}_T`, 'NAV at the reporting date', '$']], note: 'Above 1: the fund beat the index on the same timing.' },
    { id: 'mr-alpha', name: 'Direct alpha', tex: String.raw`\sum_i \frac{F_i\, I_T / I_{t_i}}{(1+a)^{\tau_i}} = 0`, where: [['F_i', 'Cash flow i (contributions negative, distributions positive, the NAV as the last flow at T)', '$'], ['I_t', 'Index level at time t', 'index points'], ['a', 'Direct alpha: the IRR of the index-grown flows', '% a year'], [String.raw`\tau_i`, 'Years from the first flow to flow i', 'years'], ['T', 'Reporting date', 'date']] },
    { id: 'mr-ln', name: 'Long–Nickels index position', tex: String.raw`\text{NAV}^{LN}_T = \sum_i C_i\, \frac{I_T}{I_{t_i}} - \sum_j D_j\, \frac{I_T}{I_{t_j}}`, where: [['C_i', 'Contribution i', '$'], ['D_j', 'Distribution j', '$'], ['I_t', 'Index level at time t', 'index points'], ['T', 'Reporting date', 'date'], ['L', 'In the superscript: Long–Nickels', '—'], ['N', 'In the superscript: Long–Nickels', '—']], note: 'Compare the fund’s IRR with the IRR of its flows ending in this position. If the position is negative the method fails.' },
    { id: 'mr-twr', name: 'Time-weighted return', tex: String.raw`1 + R_{TW} = \prod_{t=1}^{n} \frac{V_t - C_t + W_t}{V_{t-1}}`, where: [['R_{TW}', 'Time-weighted return over the n periods', 'decimal'], ['V_t', 'Value at the end of period t, after its flows', '$'], ['C_t', 'Money added at the end of period t', '$'], ['W_t', 'Money withdrawn at the end of period t', '$'], ['n', 'Number of periods', 'count']], note: 'The money-weighted return is the IRR of the same flows with the final value.' },
  ],
  examples: [
    {
      level: 'simple', title: 'Larkspur III’s multiples', fictional: true,
      setup: `By 30 June 2029 Northfield has paid $${f2(LM.paidIn)} million into Larkspur Ventures III, received $${f2(LM.distributed)} million and holds a stake with a NAV of $${f2(LM.nav)} million. What are its DPI, RVPI and TVPI, and how much of its value is unrealised?`,
      steps: [
        `DPI = distributions ÷ paid-in = ${f2(LM.distributed)} ÷ ${f2(LM.paidIn)} = ${f2(LM.dpi)}×.`,
        `RVPI = NAV ÷ paid-in = ${f2(LM.nav)} ÷ ${f2(LM.paidIn)} = ${f2(LM.rvpi)}×.`,
        `TVPI = DPI + RVPI = ${f2(LM.dpi)} + ${f2(LM.rvpi)} = ${f2(LM.tvpi)}×.`,
        `Unrealised share = RVPI ÷ TVPI = ${f2(LM.rvpi)} ÷ ${f2(LM.tvpi)} = ${pc(LM.unrealisedShare)}%.`,
      ],
      answer: `DPI ${f2(LM.dpi)}×, RVPI ${f2(LM.rvpi)}×, TVPI ${f2(LM.tvpi)}×; ${pc(LM.unrealisedShare)}% of the value is still a NAV.`,
      interpretation: 'Northfield has its money back and a little more in cash; the rest of the gain depends on the manager’s marks, chiefly on one company. A TVPI is only as solid as its RVPI is realisable.',
    },
    {
      level: 'challenging', title: 'Did Ironbridge IV beat the market?', fictional: true,
      setup: `Grow each of Northfield’s Ironbridge cash flows by the Harbourline Total Market Index (SIMULATED) from its date to 30 June 2029, when the index stood at ${f1(idx('2029-06-30'))}, and compute the KS-PME. The NAV of $${f2(IBD.navNorthfield)} million is already at the reporting date.`,
      steps: [
        `Contributions: each is multiplied by ${f1(idx('2029-06-30'))} ÷ (index on its date). The first, $${f2(-IBD.lp.flows[0].cf)} million on 31 December 2019, when the index was ${f1(idx('2019-12-31'))}, becomes $${f2(-IBD.lp.flows[0].cf * idx('2029-06-30') / idx('2019-12-31'))} million. All ${IBD.lp.flows.filter((f) => f.cf < 0).length} contributions, $${f2(chk.ibPaid)} million paid, grow to $${f2(ibKs.contributionsFv)} million.`,
        `Distributions: Halden’s $${f2(IBD.lp.flows.find((f) => f.date === '2024-06-30').cf)} million in June 2024, at an index of ${f1(idx('2024-06-30'))}, grows to $${f2(IBD.lp.flows.find((f) => f.date === '2024-06-30').cf * idx('2029-06-30') / idx('2024-06-30'))} million. All $${f2(chk.ibDist)} million of distributions grow to $${f2(ibKs.distributionsFv)} million.`,
        `KS-PME = (${f2(ibKs.distributionsFv)} + ${f2(ibKs.nav)}) ÷ ${f2(ibKs.contributionsFv)} = ${f2(ibKs.pme)}.`,
        `Direct alpha, the IRR of the grown flows: ${pc(IBD.pme.directAlpha, 2)}% a year. The fund’s own IRR is ${pc(IBD.irr, 2)}%.`,
      ],
      answer: `KS-PME ${f2(ibKs.pme)}: Ironbridge IV turned Northfield’s money into ${f2(ibKs.pme)} times what the index would have on the same timing, an outperformance of ${pc(IBD.pme.directAlpha, 2)}% a year.`,
      interpretation: `Direct alpha (${pc(IBD.pme.directAlpha, 2)}%) is almost exactly the fund’s IRR (${pc(IBD.irr, 2)}%) because, on Ironbridge’s timing, the index earned almost nothing: it fell from ${f1(idx('2019-12-31'))} at the first call to ${f1(idx('2024-06-30'))} when Halden’s proceeds arrived, over the years in which Northfield paid in nearly all its money, and was back only to ${f1(idx(ibLastDist))} when the last distribution was paid in ${dateText(ibLastDist)}. Its rise to ${f1(idx('2029-06-30'))} after that mattered only for the money still in the fund. The KS-PME (${f2(ibKs.pme)}) is nonetheless below the TVPI (${f2(IM.tvpi)}), because it is a multiple of money at June 2029. Split it: the grown distributions are ${f2(ibKs.distributionsFv / ibKs.contributionsFv)} times the grown contributions, a little more than the DPI of ${f2(IM.dpi)}, because on average they were paid out at a slightly lower index level than the contributions were paid in; but the NAV adds only ${f2(ibKs.nav / ibKs.contributionsFv)}, against an RVPI of ${f2(IM.rvpi)}, because it is set against contributions that have grown by ${pc(ibKs.contributionsFv / IM.paidIn - 1, 0)}% with the index. Had the market risen steadily while the money was invested, the same cash flows would have given a much smaller PME and direct alpha.`,
    },
    {
      level: 'applied', title: 'What to tell the committee about both funds', fictional: true,
      setup: 'The committee wants one paragraph per fund: has it earned its keep, and how confident can Northfield be? Use the multiples, the quartiles and the PMEs together.',
      steps: [
        `Ironbridge IV: net IRR ${pc(IBD.irr, 2)}%, TVPI ${f2(IM.tvpi)}×, second quartile on both; DPI ${f2(IM.dpi)}× with only ${pc(IM.unrealisedShare)}% of value unrealised; KS-PME ${f2(ibKs.pme)}, direct alpha ${pc(IBD.pme.directAlpha, 2)}%.`,
        `Larkspur III: net IRR ${pc(LKD.irr, 2)}% (second quartile), TVPI ${f2(LM.tvpi)}× (top quartile); DPI ${f2(LM.dpi)}× but ${pc(LM.unrealisedShare)}% of value unrealised; KS-PME ${f2(lkKs.pme)}, direct alpha ${pc(LKD.pme.directAlpha, 2)}%.`,
        `Confidence: Ironbridge’s record is mostly cash; Larkspur’s depends on marks, which in venture can move a long way when the next round is priced.`,
        'Both PMEs are against a broad index (SIMULATED); a buyout or venture fund carries more market risk than that, so some of the outperformance may be a reward for risk rather than skill.',
      ],
      answer: `Both funds beat the index on their own timing. Ironbridge IV’s outperformance is largely realised; Larkspur III’s is larger on paper (TVPI ${f2(LM.tvpi)}×) but smaller per year (direct alpha ${pc(LKD.pme.directAlpha, 2)}%) and rests on unrealised value.`,
      interpretation: 'No single measure settles it. The IRR flatters early exits and ignores the market; the TVPI ignores time; quartiles depend on the sample; the PME depends on the index. Read together, with the unrealised share and the J-curve, they give a fair picture.',
    },
  ],
  demo: [
    { widget: 'mr-timing', intro: 'Move the date Halden Packaging was sold and see how much Ironbridge IV’s gross IRR moves, while its multiple stays put and its PME moves with the market.' },
    { widget: 'mr-jcurve', intro: 'Northfield’s cumulative net cash flow in its two funds: the J-curve.' },
  ],
  mistakes: [
    { title: 'Reading the IRR without the multiple', html: `A quick, small gain gives a high IRR and little money. A TVPI of 2.0× is ${pc(irrEarly)}% a year over 3 years but ${pc(irrLate)}% over 8. Quote both.` },
    { title: 'Treating TVPI as cash', html: `RVPI is the manager’s estimate. ${pc(LM.unrealisedShare)}% of Larkspur III’s value is unrealised; until it is sold, that part of the TVPI can change.` },
    { title: 'Ignoring a subscription line', html: 'Borrowing before calling capital raises the IRR without making the investments any better, and the interest lowers the multiple. Ask for the IRR without the line.' },
    { title: 'Calling a fund top quartile without checking the benchmark', html: 'Quartiles depend on the vintage, the strategy, the measure and which funds chose to report. Larkspur III is top quartile on one measure and second on another.' },
    { title: 'Comparing a fund’s IRR with an index’s annual return', html: 'An index return is time-weighted over a period; a fund’s IRR is money-weighted on its own flows. Compare like with like with a PME, which puts the index on the fund’s timing.' },
  ],
  application: [
    { p: `The committee also asks whether Northfield should sell its Larkspur stake now, at the top of a strong market, to lock in a top-quartile result. The measures in this lesson do not answer that: a past PME says nothing about the next five years. What they do say is that Larkspur’s TVPI of ${f2(LM.tvpi)}× rests on a NAV of $${f2(LM.nav)} million, most of it Sablewood, and that its IRR, ${pc(LKD.irr, 2)}%, is already second quartile because its big win came late. A sale would be priced on the secondary market at a discount to that NAV, and would turn an estimate into cash; the decision belongs to Due diligence and allocation.` },
    { p: 'For every fund Northfield holds or considers, the analyst should report a standard set: net IRR, TVPI, DPI and RVPI; the quartile on both measures against the right vintage and strategy; KS-PME and direct alpha against a suitable index; the gross-to-net gap; and, if the fund uses a subscription line, the IRR with and without it. The next module applies these measures to each family in turn, and Smoothed returns and biases shows why reported NAVs need correcting before risk is measured.' },
    { p: 'DPI matters to Northfield for a practical reason as well. The endowment pays out a fixed share of its value every year and meets new capital calls from the same pool of cash. Distributions are what fund those calls without selling listed assets at a bad moment; a fund with a high TVPI but a low DPI late in its life is one whose cash has not yet arrived. Due diligence and allocation uses DPI, alongside expected calls, to plan how much Northfield can commit each year.' },
    { callout: 'note', title: 'One sentence per measure', html: 'DPI: how much cash has come back. RVPI: how much is still an estimate. TVPI: the multiple so far. IRR: the annual rate on the LP’s own timing, sensitive to speed and borrowing. Quartile: how the fund ranks among its peers. KS-PME and direct alpha: whether the same money would have done better in the index.' },
  ],
  summary: [
    'TVPI = DPI + RVPI: what came back in cash plus what is still a NAV, per dollar paid in.',
    'A private fund’s IRR is a money-weighted return, appropriate because the GP controls the timing; but it rewards speed, can be lifted by early exits and subscription lines, and must be read with the TVPI.',
    'The J-curve: an LP’s cumulative net cash flow is negative for years before the gains arrive.',
    `Funds are ranked against peers of the same vintage and strategy by quartile: Ironbridge IV is second quartile; Larkspur III top quartile on TVPI and second on IRR.`,
    'The KS-PME grows every flow by a market index; above 1 the fund beat the index on its timing. Direct alpha is the same comparison as an annual rate. Long–Nickels can produce a negative index position and fail.',
    `Ironbridge IV’s KS-PME is ${f2(ibKs.pme)} and Larkspur III’s ${f2(lkKs.pme)}: both beat the SIMULATED market, Ironbridge mostly in cash, Larkspur mostly on paper.`,
  ],
  glossary: [
    { term: 'Vintage year', def: 'The year a private fund makes its first investment (or first calls capital); funds are compared with others of the same vintage and strategy.' },
    { term: 'DPI', def: 'Distributions to paid-in capital: the cash a fund has returned to its investors divided by the capital they have paid in.' },
    { term: 'RVPI', def: 'Residual value to paid-in capital: a fund’s current NAV divided by the capital its investors have paid in.' },
    { term: 'TVPI', def: 'Total value to paid-in capital: distributions plus NAV, divided by paid-in capital; equal to DPI plus RVPI. A fund’s net multiple so far.' },
    { term: 'J-curve', def: 'The shape of a private-fund investor’s cumulative net cash flow (and early IRR) over time: negative for the first years, while capital is called and fees paid, then rising as investments are sold.' },
    { term: 'Subscription line', def: 'A short-term credit facility a fund borrows on, secured by its investors’ uncalled commitments, so that it can invest before calling capital.' },
    { term: 'Public market equivalent', def: 'A measure comparing a private fund with a public market index by investing the fund’s cash flows, on the same dates, in the index. Abbreviated PME; the Kaplan–Schoar PME is the most common.' },
    { term: 'Direct alpha', def: 'The IRR of a private fund’s cash flows after each is grown by a market index to the reporting date: the fund’s annual rate of outperformance of the index.' },
    { term: 'Time-weighted return', def: 'A return that chains the returns of the periods between cash flows, so that it does not depend on when money was added or withdrawn. It measures the manager.' },
    { term: 'Money-weighted return', def: 'The internal rate of return of an investor’s own contributions, withdrawals and ending value. It depends on the timing of the flows and measures the investor’s experience.' },
  ],
  references: [
    { text: 'Kaplan, S. N. and Schoar, A. (2005), “Private Equity Performance: Returns, Persistence, and Capital Flows”, Journal of Finance 60(4), 1791–1823 (abstract and bibliographic record).', url: 'https://econpapers.repec.org/RePEc:bla:jfinan:v:60:y:2005:i:4:p:1791-1823', checked: '2026-12-19' },
    { text: 'Ramani, P., “Evaluating Private Equity Performance: PME vs. Direct Alpha”, CFA Institute Enterprising Investor, 23 July 2014 (the KS-PME, the Long–Nickels index comparison method and Gredil, Griffiths and Stucke’s direct alpha).', url: 'https://rpc.cfainstitute.org/blogs/enterprising-investor/2014/evaluating-private-equity-performance-pme-vs-direct-alpha', checked: '2026-12-19' },
    { text: 'Institutional Limited Partners Association, ILPA Principles 3.0, June 2019 (subscription lines of credit; reporting net IRR with and without credit facilities; when the preferred return starts).', url: 'https://ilpa.org/wp-content/uploads/2019/06/ILPA-Principles-3.0_2019.pdf', checked: '2026-12-19' },
    { text: 'Yale University, “Investment return of 5.7% brings Yale endowment value to $30.3 billion”, Yale News, 27 September 2019 (time-weighted returns for marketable assets, dollar-weighted IRRs for illiquid ones).', url: 'https://news.yale.edu/2019/09/27/investment-return-57-brings-yale-endowment-value-303-billion', checked: '2026-12-19' },
  ],
  checks: [
    { what: 'IB paid in', value: chk.ibPaid, shown: 42.74, tol: 0.005 },
    { what: 'IB distributed', value: chk.ibDist, shown: 56.35, tol: 0.005 },
    { what: 'IB NAV', value: chk.ibNav, shown: 14.69, tol: 0.005 },
    { what: 'IB DPI', value: chk.ibDist / chk.ibPaid, shown: 1.32, tol: 0.005 },
    { what: 'IB RVPI', value: chk.ibNav / chk.ibPaid, shown: 0.34, tol: 0.005 },
    { what: 'IB TVPI', value: (chk.ibDist + chk.ibNav) / chk.ibPaid, shown: 1.66, tol: 0.005 },
    { what: 'IB unrealised share (%)', value: chk.ibNav / (chk.ibDist + chk.ibNav) * 100, shown: 20.7, tol: 0.05 },
    { what: 'IB IRR (%)', value: AL.xirr([...IBD.lp.flows, { date: '2029-06-30', cf: chk.ibNav }]) * 100, shown: 11.40, tol: 0.005 },
    { what: 'LK paid in', value: chk.lkPaid, shown: 18.97, tol: 0.005 },
    { what: 'LK distributed', value: chk.lkDist, shown: 24.74, tol: 0.005 },
    { what: 'LK NAV', value: chk.lkNav, shown: 15.88, tol: 0.005 },
    { what: 'LK DPI', value: chk.lkDist / chk.lkPaid, shown: 1.30, tol: 0.005 },
    { what: 'LK RVPI', value: chk.lkNav / chk.lkPaid, shown: 0.84, tol: 0.005 },
    { what: 'LK TVPI', value: (chk.lkDist + chk.lkNav) / chk.lkPaid, shown: 2.14, tol: 0.005 },
    { what: 'LK unrealised share (%)', value: chk.lkNav / (chk.lkDist + chk.lkNav) * 100, shown: 39.1, tol: 0.05 },
    { what: 'LK IRR (%)', value: AL.xirr([...LKD.lp.flows, { date: '2029-06-30', cf: chk.lkNav }]) * 100, shown: 12.07, tol: 0.005 },
    { what: 'IB KS-PME', value: (chk.ibDfv + chk.ibNav) / chk.ibCfv, shown: 1.58, tol: 0.005 },
    { what: 'IB contributions grown', value: chk.ibCfv, shown: 73.22, tol: 0.005 },
    { what: 'IB distributions grown', value: chk.ibDfv, shown: 101.02, tol: 0.005 },
    { what: 'IB direct alpha (%)', value: AL.xirr([...IBD.lp.flows.map((f) => ({ date: f.date, cf: f.cf * idx('2029-06-30') / idx(f.date) })), { date: '2029-06-30', cf: chk.ibNav }]) * 100, shown: 11.40, tol: 0.005 },
    { what: 'LK KS-PME', value: (LKD.lp.flows.filter((f) => f.cf > 0).reduce((s, f) => s + f.cf * idx('2029-06-30') / idx(f.date), 0) + chk.lkNav) / LKD.lp.flows.filter((f) => f.cf < 0).reduce((s, f) => s - f.cf * idx('2029-06-30') / idx(f.date), 0), shown: 1.63, tol: 0.005 },
    { what: 'LK direct alpha (%)', value: AL.xirr([...LKD.lp.flows.map((f) => ({ date: f.date, cf: f.cf * idx('2029-06-30') / idx(f.date) })), { date: '2029-06-30', cf: chk.lkNav }]) * 100, shown: 8.02, tol: 0.005 },
    { what: 'IB LN position', value: chk.lnIb, shown: -27.80, tol: 0.005 },
    { what: 'IB grown distributions ÷ grown contributions', value: chk.ibDfv / chk.ibCfv, shown: 1.38, tol: 0.005 },
    { what: 'IB NAV ÷ grown contributions', value: chk.ibNav / chk.ibCfv, shown: 0.20, tol: 0.005 },
    { what: 'IB contributions’ growth with the index (%)', value: (chk.ibCfv / chk.ibPaid - 1) * 100, shown: 71, tol: 0.5 },
    { what: 'IB last distribution: index on 2026-06-30', value: MARKET_INDEX['2026-06-30'], shown: 306.3, tol: 0.05 },
    { what: 'IB last distribution date is 2026-06-30', value: Math.max(...IBD.lp.flows.filter((f) => f.cf > 0).map((f) => Date.parse(f.date))) === Date.parse('2026-06-30') ? 1 : 0, shown: 1, tol: 0 },
    { what: 'IB paid in by 2024-06-30 (% of all)', value: -IBD.lp.flows.filter((f) => f.cf < 0 && f.date <= '2024-06-30').reduce((s, f) => s + f.cf, 0) / chk.ibPaid * 100, shown: 96, tol: 1 },
    { what: 'IB DPI, two decimals', value: chk.ibDist / chk.ibPaid, shown: 1.32, tol: 0.005 },
    { what: 'LK LN position', value: chk.lnLk, shown: -4.57, tol: 0.005 },
    { what: 'Index at 2019-12-31', value: MARKET_INDEX['2019-12-31'], shown: 297.2, tol: 0.05 },
    { what: 'Index low after 2019', value: Math.min(...Object.entries(MARKET_INDEX).filter(([d]) => d >= '2019-12-31').map(([, v]) => v)), shown: 196.5, tol: 0.05 },
    { what: 'Index at 2024-06-30', value: MARKET_INDEX['2024-06-30'], shown: 210.0, tol: 0.05 },
    { what: 'Index at 2029-06-30', value: MARKET_INDEX['2029-06-30'], shown: 447.7, tol: 0.05 },
    { what: 'IB first contribution', value: 0.02 * 387.45, shown: 7.75, tol: 0.005 },
    { what: 'IB first contribution grown', value: 0.02 * 387.45 * MARKET_INDEX['2029-06-30'] / MARKET_INDEX['2019-12-31'], shown: 11.67, tol: 0.005 },
    { what: 'Number of IB contributions', value: IBD.lp.flows.filter((f) => f.cf < 0).length, shown: 39, tol: 0 },
    { what: 'Halden to Northfield', value: 0.02 * 1187.5, shown: 23.75, tol: 0.005 },
    { what: 'Halden grown', value: 0.02 * 1187.5 * MARKET_INDEX['2029-06-30'] / MARKET_INDEX['2024-06-30'], shown: 50.62, tol: 0.005 },
    { what: 'IB J-curve low', value: -jcurve(IBD.lp.flows).low, shown: 40.58, tol: 0.005 },
    { what: 'LK J-curve low', value: -jcurve(LKD.lp.flows).low, shown: 17.97, tol: 0.005 },
    { what: 'Quillfeather to Northfield', value: lkBig.cf, shown: 19.49, tol: 0.005 },
    { what: 'MOIC 2 over 3 years (%)', value: (Math.cbrt(2) - 1) * 100, shown: 25.99, tol: 0.005 },
    { what: 'MOIC 2 over 8 years (%)', value: (Math.pow(2, 0.125) - 1) * 100, shown: 9.05, tol: 0.005 },
    { what: 'MOIC 2 over 3 years, one decimal (%)', value: (Math.cbrt(2) - 1) * 100, shown: 26.0, tol: 0.05 },
    { what: 'MOIC 2 over 8 years, one decimal (%)', value: (Math.pow(2, 0.125) - 1) * 100, shown: 9.1, tol: 0.05 },
    { what: 'Subscription example: IRR without line (%)', value: (Math.pow(1.8, 0.25) - 1) * 100, shown: 15.83, tol: 0.005 },
    { what: 'Subscription example: capital called', value: 100 * 1.06, shown: 106, tol: 0.5 },
    { what: 'Subscription example: IRR with line (%)', value: (Math.cbrt(180 / 106) - 1) * 100, shown: 19.30, tol: 0.005 },
    { what: 'Subscription example: multiple with line', value: 180 / 106, shown: 1.70, tol: 0.005 },
    { what: 'Subscription example: multiple without line', value: 180 / 100, shown: 1.80, tol: 0.005 },
    { what: 'TWR example (% a year)', value: (Math.sqrt(1.2 * 0.9) - 1) * 100, shown: 3.92, tol: 0.005 },
    { what: 'MWR example (% a year)', value: ((-200 + Math.sqrt(200 ** 2 + 4 * 100 * 288)) / 200 - 1) * 100, shown: -3.02, tol: 0.005 },
    { what: 'TWR example ending value', value: (100 * 1.2 + 200) * 0.9, shown: 288, tol: 0.5 },
    { what: 'Buyout benchmark funds', value: 64, shown: 64, tol: 0 },
    { what: 'Venture benchmark funds', value: 88, shown: 88, tol: 0 },
    { what: 'Gross IRR, Halden as sold (%)', value: AL.xirr([...IRONBRIDGE.deals.map((d) => ({ date: d.entry, cf: -d.equity0 })), { date: '2024-06-30', cf: 1187.5 }, { date: '2023-06-30', cf: 20 }, { date: '2025-12-31', cf: 1146 }, { date: '2026-06-30', cf: 464 }, { date: '2029-06-30', cf: 1088 }]) * 100, shown: 15.36, tol: 0.005 },
    { what: 'Gross IRR, Halden a year earlier (%)', value: AL.xirr([...IRONBRIDGE.deals.map((d) => ({ date: d.entry, cf: -d.equity0 })), { date: '2023-06-30', cf: 1187.5 }, { date: '2023-06-30', cf: 20 }, { date: '2025-12-31', cf: 1146 }, { date: '2026-06-30', cf: 464 }, { date: '2029-06-30', cf: 1088 }]) * 100, shown: 16.89, tol: 0.005 },
    { what: 'Gross IRR, Halden a year later (%)', value: AL.xirr([...IRONBRIDGE.deals.map((d) => ({ date: d.entry, cf: -d.equity0 })), { date: '2025-06-30', cf: 1187.5 }, { date: '2023-06-30', cf: 20 }, { date: '2025-12-31', cf: 1146 }, { date: '2026-06-30', cf: 464 }, { date: '2029-06-30', cf: 1088 }]) * 100, shown: 14.23, tol: 0.005 },
    { what: 'Gross KS-PME, Halden as sold', value: (() => { const g = (d) => MARKET_INDEX['2029-06-30'] / MARKET_INDEX[d]; const c = IRONBRIDGE.deals.reduce((s, d) => s + d.equity0 * g(d.entry), 0); return (1187.5 * g('2024-06-30') + 20 * g('2023-06-30') + 1146 * g('2025-12-31') + 464 * g('2026-06-30') + 1088) / c; })(), shown: 1.93, tol: 0.005 },
    { what: 'Gross KS-PME, Halden a year earlier', value: (() => { const g = (d) => MARKET_INDEX['2029-06-30'] / MARKET_INDEX[d]; const c = IRONBRIDGE.deals.reduce((s, d) => s + d.equity0 * g(d.entry), 0); return (1187.5 * g('2023-06-30') + 20 * g('2023-06-30') + 1146 * g('2025-12-31') + 464 * g('2026-06-30') + 1088) / c; })(), shown: 1.79, tol: 0.005 },
    { what: 'IB IRR one decimal (%)', value: AL.xirr([...IBD.lp.flows, { date: '2029-06-30', cf: chk.ibNav }]) * 100, shown: 11.4, tol: 0.05 },
    { what: 'LK IRR one decimal (%)', value: AL.xirr([...LKD.lp.flows, { date: '2029-06-30', cf: chk.lkNav }]) * 100, shown: 12.1, tol: 0.05 },
  ],
};
