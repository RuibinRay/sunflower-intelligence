// case.js — the F10 Valuation, Mergers and Restructuring story: June 2029, five months after F09. The valuation date
// is 30 June 2029; financial years are calendar years, FY2028 is the latest full year and forecasts run FY2029–FY2033.
// One source of truth for every figure F10's lessons, exercises, assessments and project use. Every company, person,
// price, forecast, offer, loan, claim and plan here is FICTIONAL and invented for teaching: Morrow & Pike, Harbour
// Street, Brightcup, Kestrel Retail, Ironbridge Capital, Pell Street Capital, Calder Ridge Partners, the peers, Carrick
// Steel and Brewbox are not real companies, and no real quote, deal or filing is described. Real institutions and rules
// (the US Bankruptcy Code, Delaware law, the Williams Act, Hart–Scott–Rodino, Altman's 1968 study, accounting standards)
// appear only in the lessons, with sourced statements.
//
// Agrees with earlier courses (checked in IDENTITIES):
// - f05/case.js: the peers' betas and market debt-to-equity ratios (Morrow & Pike 0.90 and 0.15, Harbour Street 1.25 and
//   0.55, Brightcup 1.05 and 0.30), the 5.5% market risk premium and the 25% tax rate; Hollis Avery.
// - f06/case.js: the three listed companies' FY2027 figures (COMPANIES) and shares, rolled forward one year at F06's
//   growth forecasts (Morrow & Pike 8%, Harbour Street 5%, Brightcup 10%), and Morrow & Pike's forecast (MORROW_FORECAST),
//   whose path FY2029–FY2032 continues here; Brightcup's forecast (BRIGHTCUP_FORECAST) for the project.
// - f07/case.js: Lantern's DCF (end of 2027) and its forecast EBITDA, for the young-company lesson.
// - f08/case.js: Hollis Avery owns 1,000 Brightcup shares (OPT.holding): the project.
// - f09/case.js: the government curve (its 4.83% ten-year par yield is the long risk-free rate here) and the spreads by
//   rating; Kestrel Retail's B-rated 8.50% senior unsecured notes due 2 January 2034 (their terms are kept); Brightcup's
//   FY2028 EBITDA of $255 million, its 6.25% notes with the change-of-control put at 101, and its debt and cash after
//   them ($780 million and $190 million).
//
// Lesson data and project data are kept apart: everything above the PROJECT ONLY line is for lessons, exercises and
// assessments. BID, BRIGHTCUP_2029 and BID_DERIVED (Calder Ridge's approach to Brightcup and Brightcup's 2029 numbers)
// are the project's; lessons must not use them, and must not value Brightcup (the peer table's market data for
// Brightcup is fine).
import { PEERS as F05_PEERS, MARKET as F05_MARKET, TAX as F05_TAX, HOLLIS as F05_HOLLIS } from '../f05/case.js?v=51';
import { COMPANIES, MORROW_FORECAST as F06_MORROW, BRIGHTCUP_FORECAST as F06_BRIGHTCUP } from '../f06/case.js?v=51';
import { DCF as F07_DCF, MODEL as F07_MODEL, VALUATION as F07_VALUATION } from '../f07/case.js?v=51';
import { OPT as F08_OPT } from '../f08/case.js?v=51';
import { CURVE, SPOTS, SPREADS, BOND as F09_BOND, BRIGHTCUP as F09_BRIGHTCUP, NOTES as F09_NOTES, DERIVED as F09D, DEFAULT_TABLE } from '../f09/case.js?v=51';
import { days360 } from '../../../core/fixedincome.js?v=51';
import * as DL from '../../../core/deals.js?v=51';

export const TODAY = 'June 2029';
export const VALUATION_DATE = '30 June 2029';
export const TAX = F05_TAX;                                // 25%, as in F05–F09
export const YEARS = [2029, 2030, 2031, 2032, 2033];
const near = (a, b, t = 1e-9) => Math.abs(a - b) <= t;
const sum = (a) => a.reduce((s, x) => s + x, 0);

// ================================================================ the market on 30 June 2029
/** The long risk-free rate is F09's ten-year government par yield (4.83%; the fictional government's curve), the market
 *  risk premium F05's 5.5%. Costs of debt are the ten-year par yield plus F09's spread for the borrower's rating. */
export const MARKET = { rf: CURVE.par[9], mrp: F05_MARKET.mrp, spreads: SPREADS, why: 'F09’s ten-year par yield is the long risk-free rate for a June 2029 valuation; F05’s market risk premium' };
const kdFor = (rating) => MARKET.rf + SPREADS[rating];

// ================================================================ Morrow & Pike Roasters (lessons: the main subject and the target)
// $ millions except per-share figures; shares and options in millions.
const F06M = COMPANIES.morrow;
export const MORROW = {
  name: F06M.name, fictional: true, blurb: F06M.blurb,
  // FY2028 actuals: F06's forecast for 2028 (8% growth, 12.1% EBIT margin, D&A 3.4%, capital spending 4.2%, working
  // capital 6% of revenue), rounded to $0.1 million as reported
  fy2028: { revenue: 820.8, ebitda: 127.2, da: 27.9, ebit: 99.3, interest: 9.0, capex: 34.5, dNwc: 3.6, dps: 0.75 },
  // the latest published balance sheet on 30 June 2029 is 31 December 2028's (the half-year report comes in August)
  balance: {
    date: '31 December 2028',
    debt: 160, debtParts: { bond2031: 120, bankLoan: 40 },        // the 4.75% 2031 bond (F06) and a bank loan
    cash: 36,
    leases: 45, rent: 8.5,              // operating lease liabilities; US GAAP: the rent is an operating cost inside EBITDA and FCFF
    minorities: 16,                     // the 20% of Pike Cold Brew Co. (fictional) that Morrow & Pike does not own
    associates: 20,                     // its 25% stake in Lowland Green Coffee Importers (fictional), not in EBIT
    pensionDeficit: 12,                 // before tax; funding it is tax-deductible, so the claim after tax is 12 × (1 − 25%)
    preferred: 0,
    bookEquity: 557.7,
  },
  shares: F06M.shares,                  // 40 million basic shares (F06)
  // employee share options outstanding on 30 June 2029 (millions, at their exercise prices)
  options: [{ n: 1.2, strike: 18.00 }, { n: 0.9, strike: 26.00 }, { n: 0.7, strike: 34.00 }],
  undisturbed: { date: '14 May 2029', price: 29.00, why: 'the last close before reports that Ironbridge Capital was weighing a buyout' },
  june30: { price: 36.90 },
  // half-year figures (management's estimate for the first half of 2029, shared with bidders), for the last twelve months
  h1: { 2028: { revenue: 398.0, ebitda: 61.0 }, 2029: { revenue: 430.2, ebitda: 65.8 } },
  // cost of capital: F05/F06's beta at F05's debt-to-equity ratio, kept as the target; BBB-rated debt (F06's 2031 bond)
  beta: F05_PEERS.find((p) => p.name.startsWith('Morrow')).beta, targetDE: F05_PEERS.find((p) => p.name.startsWith('Morrow')).de, rating: 'BBB',
};
MORROW.fy2028.netIncome = (MORROW.fy2028.ebit - MORROW.fy2028.interest) * (1 - TAX);
MORROW.fy2028.eps = MORROW.fy2028.netIncome / MORROW.shares;
MORROW.balance.pensionAfterTax = MORROW.balance.pensionDeficit * (1 - TAX);
MORROW.ltm = {
  revenue: DL.ltm({ fy: MORROW.fy2028.revenue, ytd: MORROW.h1[2029].revenue, ytdPrior: MORROW.h1[2028].revenue }),
  ebitda: DL.ltm({ fy: MORROW.fy2028.ebitda, ytd: MORROW.h1[2029].ebitda, ytdPrior: MORROW.h1[2028].ebitda }),
};
/** Morrow & Pike's FY2029–FY2033 forecast: F06's path moved on a year (8%, 7%, 6%, 5% for 2029–2032, as F06 forecast
 *  them) with 4% in 2033, F06's margins and ratios, and 3% growth for ever after. */
export const MORROW_FORECAST = { growth: [0.08, 0.07, 0.06, 0.05, 0.04], ebitMargin: F06_MORROW.ebitMargin, daShare: F06_MORROW.daShare, capexShare: F06_MORROW.capexShare, nwcShare: F06_MORROW.nwcShare, terminalGrowth: F06_MORROW.terminalGrowth };
/** Forecast rows from a base revenue: revenue, EBITDA, EBIT, D&A, capital spending, ΔNWC, NOPAT and FCFF. */
export function forecastRows(F, rev0, { tax = TAX } = {}) {
  let rev = rev0;
  return F.growth.map((g, i) => {
    const revenue = rev * (1 + g), m = Array.isArray(F.ebitMargin) ? F.ebitMargin[i] : F.ebitMargin;
    const ebit = m * revenue, da = F.daShare * revenue, capex = F.capexShare * revenue, dNwc = F.nwcShare * (revenue - rev);
    rev = revenue;
    return { year: YEARS[i], revenue, ebit, da, ebitda: ebit + da, capex, dNwc, nopat: ebit * (1 - tax), fcff: DL.fcff({ ebit, tax, da, capex, dNwc }) };
  });
}
const MF = forecastRows(MORROW_FORECAST, MORROW.fy2028.revenue);

/** A moderate recapitalisation (the FCFF/FCFE lesson): Morrow & Pike borrows $300 million more at the start of 2029 to
 *  buy back shares, repays $40 million a year for five years, leaving $100 million of it ($260 million of debt in all,
 *  from $460 million), and keeps its debt at $260 million for good: the permanent tax shield is on $260 million (fictional). Its
 *  new debt costs the ten-year yield plus a BBB− spread of 1.70 points (one notch lower). */
export const RECAP = { borrow: 300, repay: 40, years: 5, spread: 0.0170, fictional: true };

// ================================================================ Harbour Street Foods (lessons: the bidder; sum of the parts)
const F06H = COMPANIES.harbour;
export const HARBOUR = {
  name: F06H.name, fictional: true, blurb: F06H.blurb,
  // FY2028 actuals: F06's FY2027 grown 5% (F06's forecast)
  fy2028: { revenue: 4_095.0, ebitda: 430.5, da: 126.0, ebit: 304.5, interest: 62.0 },
  balance: { date: '31 December 2028', debt: 1_150, cash: 70, pensionDeficit: 40 },
  shares: F06H.shares,                  // 120 million (F06)
  undisturbed: { date: '14 May 2029', price: 20.40 },
  june30: { price: 19.50, why: 'it fell 4.4% after it announced its offer for Morrow & Pike on 4 June' },
  growth: F06H.growthForecast,          // 5% a year (F06)
  rating: 'BBB', beta: F05_PEERS.find((p) => p.name.startsWith('Harbour')).beta,
};
HARBOUR.fy2028.netIncome = (HARBOUR.fy2028.ebit - HARBOUR.fy2028.interest) * (1 - TAX);
HARBOUR.balance.pensionAfterTax = HARBOUR.balance.pensionDeficit * (1 - TAX);
/** Harbour Street's three segments in FY2028 and the costs of the head office not charged to them. Segment revenue and
 *  EBITDA add up to the group's. Multiples: each segment's peers' EV/EBITDA (fictional judgement). */
export const SEGMENTS = [
  { id: 'coffee', name: 'Coffee (Harbour Street Coffee brand)', revenue: 780, ebitda: 112.0, multiple: 11.0, peers: 'roasters and coffee chains' },
  { id: 'snacks', name: 'Snacks', revenue: 1_690, ebitda: 205.5, multiple: 10.0, peers: 'branded snack makers' },
  { id: 'frozen', name: 'Frozen meals', revenue: 1_625, ebitda: 153.0, multiple: 7.0, peers: 'frozen and chilled food makers' },
];
export const CORPORATE = { cost: 40.0, multiple: 8.5, what: 'head-office costs not charged to the segments, capitalised at about the group’s own multiple' };
/** The activist: Pell Street Capital (fictional) owns 4.8% of Harbour Street and wants it broken up instead of buying
 *  Morrow & Pike: spin off Snacks, sell Frozen meals, keep Coffee. Its costs (fictional estimates). */
export const ACTIVIST = {
  name: 'Pell Street Capital', fictional: true, stake: 0.048, date: '12 June 2029',
  plan: 'spin off Snacks to shareholders, sell Frozen meals to a buyer, keep Coffee',
  dissynergies: 12, dissynergyMultiple: CORPORATE.multiple,       // lost purchasing scale, a year before tax
  strandedCosts: 12,                                                 // extra head-office cost of three separate companies, a year
  separationCosts: 45,                                               // one-off, before tax (advisers, systems, rebranding)
  frozenTaxBasis: 600,                                               // tax on the sale of Frozen meals: 25% of the gain over its tax basis
};

// ================================================================ the Harbour Street–Morrow & Pike deal (lessons)
/** Harbour Street's public proposal (4 June 2029) and its synergy case (fictional). Ironbridge Capital's earlier
 *  interest is the LBO below. */
export const DEAL = {
  acquirer: HARBOUR.name, target: MORROW.name, announced: '4 June 2029', offer: 38.00, fictional: true,
  why: 'Morrow & Pike roasts for Harbour Street Coffee’s brand; procurement, distribution and head-office savings',
  synergies: {
    cost: 18, costParts: { procurement: 8, distribution: 6, overhead: 4 },          // run rate, a year before tax
    revenue: 50, margin: 0.25,                                                       // extra sales (Morrow beans in Harbour’s grocery channel) and their margin
    phaseIn: { cost: [0.4, 0.8, 1], revenue: [0, 0.5, 1] },                         // shares achieved in 2030, 2031, 2032…
    integration: [30, 15],                                                           // one-off costs in 2030 and 2031, before tax
    g: 0.02, revenueRate: 0.11,                                                      // grow 2% a year; revenue synergies discounted at 11% (riskier)
  },
  fees: 25,                              // Harbour Street's advisory and financing fees, paid in cash at completion
  debtRate: 0.0650,                      // its cost of new debt for a cash deal: the deal would cut its rating to BBB− or below
  completes: '31 December 2029', basisYear: 2030,                                    // accretion is measured on FY2030, the first full year
};

// ================================================================ Ironbridge Capital's leveraged buyout of Morrow & Pike (lessons)
/** Ironbridge Capital (fictional private-equity firm) proposed $32.00 a share on 15 May 2029. Its model runs in years to
 *  30 June from the LTM EBITDA (twelve months to June 2029), on its own plan: faster growth than the analysts' forecast
 *  and EBITDA margins up from 15.5% to 17.5% (fictional). Debt as multiples of LTM EBITDA; the term loan's rate is the
 *  3-month benchmark (F09's 3.85%) plus 4.40%, treated as fixed; the notes are B-rated (F09: 8-year par 4.72% + 4.50%). */
export const LBO = {
  sponsor: 'Ironbridge Capital', fictional: true, proposal: 32.00, date: '15 May 2029',
  plan: { growth: [0.08, 0.075, 0.07, 0.06, 0.05], ebitdaMargin: [0.160, 0.165, 0.170, 0.173, 0.175], daShare: MORROW_FORECAST.daShare, capexShare: 0.038, nwcShare: MORROW_FORECAST.nwcShare, years: ['2029–30', '2030–31', '2031–32', '2032–33', '2033–34'] },
  tranches: [
    { name: 'Senior term loan', multiple: 4.0, rate: 0.0825, amort: 0.01, sweep: true, secured: true },
    { name: 'Senior notes', multiple: 2.0, rate: 0.0925, amort: 0, sweep: false, secured: false },
  ],
  fees: { transaction: 0.02, financing: 0.025 }, minCash: 15,
  exitYear: 5, exitMultiple: 11.0, targetIrr: 0.20,
};
const LBO_PLAN = (() => {
  let rev = MORROW.ltm.revenue;
  return LBO.plan.growth.map((g, i) => { const r = rev * (1 + g), row = { revenue: r, ebitda: r * LBO.plan.ebitdaMargin[i], da: LBO.plan.daShare * r, capex: LBO.plan.capexShare * r, dNwc: LBO.plan.nwcShare * (r - rev) }; rev = r; return row; });
})();

// ================================================================ the peer table (lessons: multiples)
/** Ten listed coffee and food companies (all fictional). Prices on 14 May 2029, before talk of a bid for Morrow & Pike
 *  moved its price; FY2028 figures in $ millions, calendarised to December for the two with other year ends. growth:
 *  analysts' average revenue growth for 2029–2031; roic: FY2028 return on invested capital. Saltmarsh reports under
 *  IFRS 16 (its EBITDA is before lease costs and its lease liabilities are debt); the others report under US GAAP. */
export const PEERS = [
  { id: 'morrow', name: MORROW.name, fyEnd: 12, price: MORROW.undisturbed.price, shares: MORROW.shares, options: MORROW.options, debt: MORROW.balance.debt, cash: MORROW.balance.cash, otherClaims: MORROW.balance.minorities + MORROW.balance.pensionAfterTax - MORROW.balance.associates, revenue: MORROW.fy2028.revenue, ebitda: MORROW.fy2028.ebitda, netIncome: MORROW.fy2028.netIncome, growth: 0.070, roic: 0.109 },
  { id: 'harbour', name: HARBOUR.name, fyEnd: 12, price: HARBOUR.undisturbed.price, shares: HARBOUR.shares, debt: HARBOUR.balance.debt, cash: HARBOUR.balance.cash, otherClaims: HARBOUR.balance.pensionAfterTax, revenue: HARBOUR.fy2028.revenue, ebitda: HARBOUR.fy2028.ebitda, netIncome: HARBOUR.fy2028.netIncome, growth: 0.050, roic: 0.085 },
  { id: 'brightcup', name: COMPANIES.brightcup.name, fyEnd: 12, price: 41.20, shares: COMPANIES.brightcup.shares, debt: F09D.notes.proForma.debtAfter, cash: F09D.notes.proForma.cashAfter, revenue: 1_595.0, ebitda: F09_BRIGHTCUP.ebitda2028, netIncome: 119.4, growth: 0.087, roic: 0.115 },
  { id: 'copperline', name: 'Copperline Coffee', fyEnd: 3, price: 21.86, shares: 30, debt: 210, cash: 25, revenueFy: { 2028: 610, 2029: 650 }, ebitdaFy: { 2028: 88.0, 2029: 96.0 }, netIncome: 41.0, growth: 0.060, roic: 0.095 },
  { id: 'tidewater', name: 'Tidewater Beverages', fyEnd: 12, price: 25.11, shares: 60, debt: 300, cash: 80, revenue: 1_120, ebitda: 150.0, oneOffs: [{ label: 'Restructuring charge (plant closure)', amount: 12.0 }], netIncome: 66.0, growth: 0.095, roic: 0.075 },
  { id: 'fernhill', name: 'Fernhill Foods', fyEnd: 12, price: 17.40, shares: 80, debt: 600, cash: 50, revenue: 2_050, ebitda: 220.0, netIncome: 96.0, growth: 0.025, roic: 0.150 },
  { id: 'saltmarsh', name: 'Saltmarsh Snacks', fyEnd: 12, price: 17.37, shares: 45, debt: 260, cash: 30, leases: 90, ifrs16: true, rent: 14.0, revenue: 760, ebitda: 118.0, netIncome: 52.0, growth: 0.045, roic: 0.170 },
  { id: 'graniteview', name: 'Graniteview Dairy', fyEnd: 12, price: 13.36, shares: 100, debt: 820, cash: 60, revenue: 2_600, ebitda: 300.0, netIncome: 98.0, growth: 0.015, roic: 0.090 },
  { id: 'bellwether', name: 'Bellwether Bakeries', fyEnd: 12, price: 15.26, shares: 35, debt: 240, cash: 20, revenue: 720, ebitda: 96.0, oneOffs: [{ label: 'Gain on the sale of a bakery site', amount: -6.0 }], netIncome: 40.0, growth: 0.055, roic: 0.100 },
  { id: 'quayside', name: 'Quayside Tea Co.', fyEnd: 9, price: 25.32, shares: 25, debt: 90, cash: 15, revenueFy: { 2028: 380, 2029: 430 }, ebitdaFy: { 2028: 60.0, 2029: 70.0 }, stockPay: 6.0, netIncome: 26.0, growth: 0.110, roic: 0.130 },
].map((p) => ({ ...p, fictional: true }));

// ================================================================ young, cyclical and distressed (lessons)
/** Lantern (F07): its DCF at the end of 2027 and its forecast EBITDA; a regional café group's informal indication of
 *  what it would pay (fictional). */
export const LANTERN = {
  dcf: { date: '31 December 2027', ev: F07_DCF.ev, equity: F07_DCF.equity, netDebt: F07_DCF.netDebt, wacc: F07_VALUATION.wacc, g: F07_VALUATION.terminalGrowth, tvShare: F07_DCF.tvShare },
  ebitda: { 2028: F07_MODEL.rows[0].ebitda, 2029: F07_MODEL.rows[1].ebitda },
  buyer: { name: 'a regional café group', multiple: 4.5, basis: '2029 forecast EBITDA', fictional: true },
};
/** Brewbox (fictional), a coffee-subscription app founded in 2026: revenue $6.0 million in 2028 and an EBITDA loss of
 *  $4.5 million; $8.0 million of cash. If it survives to scale, its equity is worth $60 million on its plan; the
 *  founders' and investors' estimate of that chance is 45%; if it fails, its customer list and code fetch $1.0 million. */
export const BREWBOX = { name: 'Brewbox', fictional: true, founded: 2026, revenue2028: 6.0, ebitda2028: -4.5, cash: 8.0, burn: 5.0, ifSurvives: 60.0, survival: 0.45, ifFails: 1.0 };
/** Carrick Steel (fictional), a cyclical: revenue and EBIT margins 2019–2028 ($ millions), 100 million shares at $18.00,
 *  $400 million of debt at 7.5% ($30 million of interest a year). 2028 is near the top of the cycle. */
export const CARRICK = {
  name: 'Carrick Steel', fictional: true, years: [2019, 2020, 2021, 2022, 2023, 2024, 2025, 2026, 2027, 2028],
  revenue: [1_800, 1_650, 2_100, 2_600, 2_300, 2_050, 1_950, 2_200, 2_500, 2_700],
  ebitMargin: [0.06, 0.02, 0.09, 0.15, 0.10, 0.05, 0.03, 0.07, 0.11, 0.14],
  shares: 100, price: 18.00, debt: 400, interest: 30,
};
/** Kestrel Retail (F09's B-rated issuer; fictional): FY2026–FY2028 figures for Altman's Z ($ millions). Sales fell, it
 *  breached its maintenance covenant (net debt ÷ EBITDA at most 7.0) at the 31 March 2029 test and filed for Chapter 11
 *  on 4 June 2029. Market value of equity: 60 million shares at each year-end price. */
export const KESTREL = {
  name: 'Kestrel Retail', fictional: true, shares: 60,
  years: [2026, 2027, 2028],
  sales: [2_420, 2_300, 2_080], ebit: [128, 92, 38], da: [60, 60, 60],
  totalAssets: [1_640, 1_600, 1_520], totalLiabilities: [1_180, 1_200, 1_230], workingCapital: [230, 190, 120], retainedEarnings: [260, 255, 215],
  sharePrice: [6.33, 4.17, 1.58],
  covenant: { test: 'net debt ÷ EBITDA', max: 7.0, tested: 'each quarter end', breached: '31 March 2029' },
  ltmEbitdaMar2029: 85, filed: '2029-06-04', filedText: '4 June 2029',
  downgraded: { to: 'CCC', date: 'March 2029' },
};
KESTREL.mve = KESTREL.sharePrice.map((p) => p * KESTREL.shares);
KESTREL.ebitda = KESTREL.ebit.map((e, i) => e + KESTREL.da[i]);
/** Kestrel's claims on the filing date ($ millions). The notes are F09's 8.50% senior unsecured notes due 2034 (annual
 *  coupon each 2 January, 30/360): their claim is face plus interest accrued to the filing date. The ABL is secured on
 *  inventory and receivables, the term loan on everything else; collateral values are the lenders' appraisals. The
 *  subordinated notes are subordinated to all senior claims (the case treats them as junior to trade claims too; in
 *  practice a subordination agreement may protect only "senior debt"). */
const NOTES_FACE = 400;
const notesAccrued = NOTES_FACE * F09_BOND.kestrel.couponRate * days360('2029-01-02', KESTREL.filed) / 360;
export const KESTREL_CLAIMS = [
  { class: 'ABL revolver (first lien on inventory and receivables)', short: 'ABL', amount: 150, collateral: 190 },
  { class: 'Term loan (first lien on other assets)', short: 'Term loan', amount: 250, collateral: 225 },
  { class: 'Senior unsecured notes 8.50% 2034 (F09)', short: 'Senior notes', amount: NOTES_FACE + notesAccrued, face: NOTES_FACE, accrued: notesAccrued, rank: 1 },
  { class: 'Trade and lease-rejection claims', short: 'Trade', amount: 85, rank: 1 },
  { class: 'Subordinated notes 11.00% 2031', short: 'Subordinated', amount: 120, rank: 2 },
  { class: 'Shareholders', short: 'Equity', equity: true },
];
/** Reorganisation: normalised EBITDA after closing 60 stores and a multiple for distressed discount retailers (fictional),
 *  and the plan of reorganisation's new capital structure: an exit ABL from new lenders repays the old ABL in cash; the
 *  term loan lenders take a new $175 million term loan plus equity; everyone else's recovery is new equity (100 million
 *  new shares); the old shares are cancelled. */
export const KESTREL_PLAN = { ebitda: 95, multiple: 5.5, exitAbl: 150, newTermLoan: 175, newShares: 100 };
/** Before filing: an out-of-court exchange offer (fictional) for the senior notes: $60 face of new second-lien notes,
 *  worth about $55, for each $100 of old notes, if at least 90% tender. A holdout's old note would then be paid in full
 *  ($100); if the offer fails, Kestrel files and the notes recover what the plan gives them. */
export const EXCHANGE = { newFace: 60, tenderValue: 55, holdoutValue: 100, minParticipation: 0.90 };
/** Kestrel as a call option (end of 2028): assets worth $520 million (about the reorganisation value) with 35% volatility a year; its $920 million of
 *  debt treated as one zero-coupon claim due in five years; F09's five-year spot rate, continuously compounded. */
export const KESTREL_MERTON = { V: 520, D: 920, T: 5, sigma: 0.35, rAnnual: SPOTS[4] };
/** A probability-weighted value of Kestrel's business at the end of 2028: a going-concern DCF if the turnaround works,
 *  a forced sale if it does not; the chance of distress is F09's three-year cumulative default rate for CCC (Kestrel
 *  was cut to CCC in March 2029). */
export const KESTREL_VALUES = { goingConcern: 780, distressSale: 420, pDistress: DEFAULT_TABLE.CCC[2] };

// ================================================================ derived figures (every figure a lesson is likely to quote)
// ---- Morrow & Pike: cost of capital, DCF and the bridge
const ke = DL.capm({ rf: MARKET.rf, beta: MORROW.beta, mrp: MARKET.mrp });
const kd = kdFor(MORROW.rating);
const DV = MORROW.targetDE / (1 + MORROW.targetDE);
const WACC = DL.wacc({ E: 1 - DV, D: DV, rE: ke, rD: kd, tax: TAX }).wacc;
const betaU = DL.unleverBeta(MORROW.beta, MORROW.targetDE, TAX);
const ku = DL.capm({ rf: MARKET.rf, beta: betaU, mrp: MARKET.mrp });
const gT = MORROW_FORECAST.terminalGrowth;
const last = MF[MF.length - 1];
const tvGordon = DL.gordonTV({ cf1: last.fcff * (1 + gT), r: WACC, g: gT });
const dcfJune = DL.dcf({ flows: MF.map((r) => r.fcff), rate: WACC, tv: tvGordon, offset: 0.5 });
const dcfJan = DL.dcf({ flows: MF.map((r) => r.fcff), rate: WACC, tv: tvGordon });
const B = MORROW.balance;
const bridgeOf = (ev) => DL.equityBridge({ ev, debt: B.debt, cash: B.cash, minorities: B.minorities, pensions: B.pensionAfterTax, associates: B.associates, preferred: B.preferred });
const bridge = bridgeOf(dcfJune.value);
const perShare = DL.perShareValue({ equity: bridge.equity, shares: MORROW.shares, options: MORROW.options });
const claims = B.debt - B.cash + B.minorities + B.pensionAfterTax - B.associates;       // EV − equity
const mktEquity = (price) => price * DL.dilutedShares({ price, shares: MORROW.shares, options: MORROW.options });
// ROIC on FY2028: NOPAT ÷ (book equity + debt − cash)
const roic = (MORROW.fy2028.ebit * (1 - TAX)) / (B.bookEquity + B.debt - B.cash);
// terminal-value variants
const nopat2034 = last.nopat * (1 + gT);
const tvDriver = DL.valueDriverTV({ nopat1: nopat2034, g: gT, ronic: roic, r: WACC });
const tvDriverAtWacc = DL.valueDriverTV({ nopat1: nopat2034, g: gT, ronic: WACC, r: WACC });
const undisturbedMultiple = (mktEquity(MORROW.undisturbed.price) + claims) / MORROW.fy2028.ebitda;
const tvExit = DL.exitMultipleTV({ metric: last.ebitda, multiple: undisturbedMultiple });
const dcfExit = DL.dcf({ flows: MF.map((r) => r.fcff), rate: WACC, tv: tvExit, offset: 0.5 });
const dcfDriver = DL.dcf({ flows: MF.map((r) => r.fcff), rate: WACC, tv: tvDriver, offset: 0.5 });
// FCFF and FCFE agree when debt is kept at the target share of value each year (valued at 1 January 2029, end-of-year flows)
const routes = (() => {
  const V = [dcfJan.value];
  for (let t = 1; t <= 5; t++) V.push(V[t - 1] * (1 + WACC) - MF[t - 1].fcff);           // value at the end of each year
  const D = V.map((v) => DV * v);
  const fcfe = MF.map((r, i) => DL.fcfe({ fcff: r.fcff, interest: kd * D[i], tax: TAX, netBorrowing: D[i + 1] - D[i] }));
  const tvE = V[5] - D[5];
  const eq = DL.dcf({ flows: fcfe, rate: ke, tv: tvE });
  return { values: V, debt: D, fcfe, equityFcfe: eq.value, equityFcff: V[0] - D[0] };
})();
// APV of the recapitalisation (valued at 1 January 2029): unlevered value at ku, shields at kd while the debt is
// scheduled, and on the permanent $260 million after 2033 (worth tax × debt then)
const recapRd = MARKET.rf + RECAP.spread;
const recapDebt = (() => { const d0 = B.debt + RECAP.borrow; return Array.from({ length: RECAP.years + 1 }, (_, t) => d0 - RECAP.repay * t); })();
const tvU = DL.gordonTV({ cf1: last.fcff * (1 + gT), r: ku, g: gT });
const recapApv = DL.apv({ fcff: MF.map((r) => r.fcff), ku, tvUnlevered: tvU, tax: TAX, rd: recapRd, debtPath: recapDebt, tsRate: recapRd, g: 0 });

// ---- the deal
const DS = DEAL.synergies;
const synergy = DL.synergyNpv({ cost: DS.cost, revenue: DS.revenue, margin: DS.margin, phaseIn: DS.phaseIn, integration: DS.integration, tax: TAX, rate: { cost: WACC, revenue: DS.revenueRate }, g: DS.g });
const dilutedAtOffer = DL.dilutedShares({ price: DEAL.offer, shares: MORROW.shares, options: MORROW.options });
const strategicMax = DL.perShareValue({ equity: bridge.equity + synergy.npv - DEAL.fees, shares: MORROW.shares, options: MORROW.options });
// FY2030 net incomes: Morrow & Pike's forecast EBIT less today's interest; Harbour Street's EBIT grown 5% a year
const morrowNI2030 = (MF[1].ebit - MORROW.fy2028.interest) * (1 - TAX);
const harbourNI2030 = (HARBOUR.fy2028.ebit * (1 + HARBOUR.growth) ** 2 - HARBOUR.fy2028.interest) * (1 - TAX);
const syn2030 = DS.cost * DS.phaseIn.cost[0] + DS.revenue * DS.margin * DS.phaseIn.revenue[0];
const synRun = DS.cost + DS.revenue * DS.margin;
const adSpec = (mix, synergies = syn2030) => ({ acquirer: { netIncome: harbourNI2030, shares: HARBOUR.shares, price: HARBOUR.june30.price }, target: { netIncome: morrowNI2030, shares: dilutedAtOffer }, offerPrice: DEAL.offer, mix, debtRate: DEAL.debtRate, tax: TAX, synergies, fees: DEAL.fees });
const MIXES = { cash: { cash: 1, stock: 0 }, stock: { cash: 0, stock: 1 }, half: { cash: 0.5, stock: 0.5 } };

// ---- the LBO
const lboEv = mktEquity(LBO.proposal) + claims;
const lboSpec = { ebitda0: MORROW.ltm.ebitda, plan: LBO_PLAN, ev: lboEv, fees: LBO.fees, tranches: LBO.tranches, minCash: LBO.minCash, tax: TAX, exitYear: LBO.exitYear, exitMultiple: LBO.exitMultiple };
const lboRun = DL.lbo(lboSpec);
const lboMax = DL.maxEntryForIrr({ ...lboSpec, targetIrr: LBO.targetIrr });
const lboMaxPerShare = DL.perShareValue({ equity: lboMax.ev - claims, shares: MORROW.shares, options: MORROW.options }).perShare;
// the analysts' plan instead of Ironbridge's (the downside check): FY forecast margins and growth on the LTM base
const lboConsensus = DL.lbo({ ...lboSpec, plan: (() => { let rev = MORROW.ltm.revenue; return MORROW_FORECAST.growth.map((g) => { const r = rev * (1 + g), m = MORROW_FORECAST.ebitMargin + MORROW_FORECAST.daShare; const row = { ebitda: r * m, da: MORROW_FORECAST.daShare * r, capex: MORROW_FORECAST.capexShare * r, dNwc: MORROW_FORECAST.nwcShare * (r - rev) }; rev = r; return row; }); })() });

// ---- peers
const peerRows = PEERS.map((p) => {
  const revenue = p.fyEnd === 12 ? p.revenue : DL.harmonise({ fyEnd: p.fyEnd, values: p.revenueFy, year: 2028 });
  const reported = p.fyEnd === 12 ? p.ebitda : DL.harmonise({ fyEnd: p.fyEnd, values: p.ebitdaFy, year: 2028 });
  const oneOffs = [...(p.oneOffs || []), ...(p.ifrs16 ? [{ label: 'Lease costs (IFRS 16 reporter put on the US GAAP basis)', amount: -p.rent }] : [])];
  const adj = DL.adjustedEbitda({ reported, oneOffs });
  const diluted = p.options ? DL.dilutedShares({ price: p.price, shares: p.shares, options: p.options }) : p.shares;
  const marketCap = p.price * diluted;
  const evReported = marketCap + p.debt + (p.leases || 0) - p.cash + (p.otherClaims || 0);
  const ev = marketCap + p.debt - p.cash + (p.otherClaims || 0);                   // leases left out: US GAAP basis
  return { id: p.id, name: p.name, revenue, reportedEbitda: reported, ebitda: adj.adjusted, marketCap, ev, evReported, evEbitdaReported: evReported / reported, evEbitda: ev / adj.adjusted, pe: marketCap / p.netIncome, growth: p.growth, roic: p.roic, margin: adj.adjusted / revenue };
});
const peerFit = DL.regressMultiple(peerRows, 'growth', 'evEbitda');
const median = (a) => { const s = [...a].sort((x, y) => x - y), n = s.length; return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2; };

// ---- Harbour Street: sum of the parts
const harbourClaims = HARBOUR.balance.debt - HARBOUR.balance.cash + HARBOUR.balance.pensionAfterTax;
const harbourEv = (price) => price * HARBOUR.shares + harbourClaims;
const sotp = DL.sumOfParts({ segments: SEGMENTS.map((s) => ({ name: s.name, metric: s.ebitda, multiple: s.multiple })), corporate: CORPORATE, netDebt: HARBOUR.balance.debt - HARBOUR.balance.cash, claims: HARBOUR.balance.pensionAfterTax, shares: HARBOUR.shares, marketEv: harbourEv(HARBOUR.undisturbed.price) });
const frozen = SEGMENTS.find((s) => s.id === 'frozen');
const breakUp = (() => {
  const dissyn = ACTIVIST.dissynergies * ACTIVIST.dissynergyMultiple, stranded = ACTIVIST.strandedCosts * CORPORATE.multiple;
  const separation = ACTIVIST.separationCosts * (1 - TAX), saleTax = TAX * (frozen.ebitda * frozen.multiple - ACTIVIST.frozenTaxBasis);
  const ev = sotp.ev - dissyn - stranded - separation - saleTax;
  const equity = ev - harbourClaims;
  return { dissynergies: dissyn, stranded, separation, saleTax, costs: dissyn + stranded + separation + saleTax, ev, equity, perShare: equity / HARBOUR.shares, gainOverMarket: ev / harbourEv(HARBOUR.undisturbed.price) - 1 };
})();

// ---- Kestrel
const kZ = KESTREL.years.map((y, i) => DL.altmanZ({ wc: KESTREL.workingCapital[i], re: KESTREL.retainedEarnings[i], ebit: KESTREL.ebit[i], mve: KESTREL.mve[i], sales: KESTREL.sales[i], ta: KESTREL.totalAssets[i], tl: KESTREL.totalLiabilities[i] }));
const reorgValue = KESTREL_PLAN.ebitda * KESTREL_PLAN.multiple;
const apr = DL.absolutePriority(reorgValue, KESTREL_CLAIMS);
const recOf = (short) => apr.rows[KESTREL_CLAIMS.findIndex((c) => c.short === short)];
const plan = DL.debtForEquity({
  newShares: KESTREL_PLAN.newShares,
  recoveries: [
    { class: 'ABL', recovery: recOf('ABL').recovery, cash: KESTREL_PLAN.exitAbl },
    { class: 'Term loan', recovery: recOf('Term loan').recovery, newDebt: KESTREL_PLAN.newTermLoan },
    { class: 'Senior notes', recovery: recOf('Senior notes').recovery },
    { class: 'Trade', recovery: recOf('Trade').recovery },
  ],
});
const notesPer100 = (recOf('Senior notes').recovery / NOTES_FACE) * 100;
const exch = (participation) => DL.exchangeOffer({ face: NOTES_FACE, ...EXCHANGE, participation, recovery: notesPer100 });
const merton = DL.equityAsCall({ V: KESTREL_MERTON.V, D: KESTREL_MERTON.D, T: KESTREL_MERTON.T, r: Math.log(1 + KESTREL_MERTON.rAnnual), sigma: KESTREL_MERTON.sigma });

// ---- cyclical and young
const carrickNorm = DL.normalisedEarnings({ revenue: CARRICK.revenue.at(-1), margins: CARRICK.ebitMargin });
const carrickEps = (ebit) => (ebit - CARRICK.interest) * (1 - TAX) / CARRICK.shares;

export const DERIVED = {
  morrow: {
    netIncome2028: MORROW.fy2028.netIncome, eps2028: MORROW.fy2028.eps, ltm: MORROW.ltm,
    costOfCapital: { rf: MARKET.rf, mrp: MARKET.mrp, beta: MORROW.beta, ke, kd, kdAfterTax: kd * (1 - TAX), dv: DV, wacc: WACC, betaU, ku },
    forecast: MF, fcff: MF.map((r) => r.fcff), nwc2028: MORROW_FORECAST.nwcShare * MORROW.fy2028.revenue,
    tv: tvGordon, dcf: dcfJune, ev: dcfJune.value, evJan: dcfJan.value, tvShare: dcfJune.tvShare,
    bridge, equity: bridge.equity, perShare: perShare.perShare, basicPerShare: perShare.basic, diluted: perShare.diluted, claims,
    leasesIfDeducted: DL.perShareValue({ equity: bridge.equity - B.leases, shares: MORROW.shares, options: MORROW.options }).perShare,   // diluted, like perShare
    vsUndisturbed: perShare.perShare / MORROW.undisturbed.price - 1,
    market: {
      undisturbed: { equity: mktEquity(MORROW.undisturbed.price), ev: mktEquity(MORROW.undisturbed.price) + claims, evEbitda: undisturbedMultiple, pe: MORROW.undisturbed.price / MORROW.fy2028.eps, diluted: DL.dilutedShares({ price: MORROW.undisturbed.price, shares: MORROW.shares, options: MORROW.options }) },
      june30: { equity: mktEquity(MORROW.june30.price), ev: mktEquity(MORROW.june30.price) + claims, diluted: DL.dilutedShares({ price: MORROW.june30.price, shares: MORROW.shares, options: MORROW.options }), spreadToOffer: DEAL.offer / MORROW.june30.price - 1 },
    },
    roic, reinvestment2033: (last.capex - last.da + last.dNwc) / last.nopat,
    terminal: {
      gordon: tvGordon, impliedMultiple: DL.impliedMultiple({ tv: tvGordon, metric: last.ebitda }),
      valueDriver: tvDriver, valueDriverAtWacc: tvDriverAtWacc, noGrowth: nopat2034 / WACC, reinvestmentNeeded: DL.reinvestmentRate({ g: gT, ronic: roic }),
      exitMultiple: undisturbedMultiple, exit: tvExit, impliedGrowthExit: DL.impliedGrowth({ tv: tvExit, r: WACC, cfN: last.fcff }),
      perShareExit: DL.perShareValue({ equity: bridgeOf(dcfExit.value).equity, shares: MORROW.shares, options: MORROW.options }).perShare,
      perShareDriver: DL.perShareValue({ equity: bridgeOf(dcfDriver.value).equity, shares: MORROW.shares, options: MORROW.options }).perShare,
    },
    routes,
    recap: { rd: recapRd, debt: recapDebt, apv: recapApv, unlevered: recapApv.unlevered, taxShields: recapApv.taxShields, tvUnlevered: tvU },
  },
  deal: {
    premium: DL.premium({ offer: DEAL.offer, price: MORROW.undisturbed.price }), premiumPerShare: DEAL.offer - MORROW.undisturbed.price,
    dilutedAtOffer, purchase: DEAL.offer * dilutedAtOffer, evAtOffer: DEAL.offer * dilutedAtOffer + claims,
    evEbitdaAtOffer: (DEAL.offer * dilutedAtOffer + claims) / MORROW.fy2028.ebitda, peAtOffer: DEAL.offer / MORROW.fy2028.eps,
    synergy, synergyNpv: synergy.npv, synergyPerShare: synergy.npv / dilutedAtOffer,
    // the premium per share ($9.00) on the 40.99m diluted shares at the offer: not the price paid less the market value
    // of the equity at $29 (which counts fewer in-the-money options and is $381.7m)
    premiumTotal: (DEAL.offer - MORROW.undisturbed.price) * dilutedAtOffer,
    synergyShareOfPremium: synergy.npv / ((DEAL.offer - MORROW.undisturbed.price) * dilutedAtOffer),
    strategicMax: strategicMax.perShare, overpayPerShare: DEAL.offer - strategicMax.perShare,
    harbourReaction: HARBOUR.june30.price / HARBOUR.undisturbed.price - 1, harbourValueChange: (HARBOUR.june30.price - HARBOUR.undisturbed.price) * HARBOUR.shares,
    ni2030: { morrow: morrowNI2030, harbour: harbourNI2030 }, synergies2030: syn2030, synergiesRunRate: synRun,
    exchangeRatio: DL.exchangeRatio({ offerPrice: DEAL.offer, acquirerPrice: HARBOUR.june30.price }),
    accretion: Object.fromEntries(Object.entries(MIXES).map(([k, mix]) => [k, DL.accretionDilution(adSpec(mix))])),
    accretionRunRate: Object.fromEntries(Object.entries(MIXES).map(([k, mix]) => [k, DL.accretionDilution(adSpec(mix, synRun))])),
    accretionNoSynergies: Object.fromEntries(Object.entries(MIXES).map(([k, mix]) => [k, DL.accretionDilution(adSpec(mix, 0))])),
    breakeven: Object.fromEntries(Object.entries(MIXES).map(([k, mix]) => [k, DL.breakevenSynergies(adSpec(mix))])),
    leverageAfterCash: (HARBOUR.balance.debt - HARBOUR.balance.cash + DEAL.offer * dilutedAtOffer + DEAL.fees + B.debt - B.cash) / (HARBOUR.fy2028.ebitda + MORROW.fy2028.ebitda),
    harbourLeverageNow: (HARBOUR.balance.debt - HARBOUR.balance.cash) / HARBOUR.fy2028.ebitda,
  },
  lbo: {
    ev: lboEv, entryMultiple: lboRun.entryMultiple, entryMultipleFy2028: lboEv / MORROW.fy2028.ebitda, premium: DL.premium({ offer: LBO.proposal, price: MORROW.undisturbed.price }),
    plan: LBO_PLAN, run: lboRun, uses: lboRun.uses, sources: lboRun.sources, equityIn: lboRun.equityIn, equityOut: lboRun.equityOut,
    irr: lboRun.irr, moic: lboRun.moic, attribution: lboRun.attribution, debt0: lboRun.debt0, leverage0: lboRun.debt0 / MORROW.ltm.ebitda,
    max: { entryMultiple: lboMax.entryMultiple, ev: lboMax.ev, perShare: lboMaxPerShare },
    consensus: { irr: lboConsensus.irr, moic: lboConsensus.moic },
  },
  peers: { rows: peerRows, fit: peerFit, medianEvEbitda: median(peerRows.map((r) => r.evEbitda)), medianPe: median(peerRows.map((r) => r.pe)),
    morrowFitted: peerFit.predict(PEERS[0].growth), morrowResidual: peerRows[0].evEbitda - peerFit.predict(PEERS[0].growth) },
  harbour: { netIncome2028: HARBOUR.fy2028.netIncome, eps2028: HARBOUR.fy2028.netIncome / HARBOUR.shares, claims: harbourClaims, evUndisturbed: harbourEv(HARBOUR.undisturbed.price), evJune30: harbourEv(HARBOUR.june30.price), evEbitda: harbourEv(HARBOUR.undisturbed.price) / HARBOUR.fy2028.ebitda, sotp, breakUp },
  kestrel: {
    z: kZ, ebitda: KESTREL.ebitda, debt: 920, leverage2028: 920 / KESTREL.ebitda[2],
    reorgValue, claims: KESTREL_CLAIMS.filter((c) => !c.equity).reduce((s, c) => s + c.amount, 0), notesAccrued, notesAccruedDays: days360('2029-01-02', KESTREL.filed),
    apr, notesPer100, recoveries: Object.fromEntries(KESTREL_CLAIMS.map((c, i) => [c.short, apr.rows[i]])), plan,
    exitLeverage: (KESTREL_PLAN.exitAbl + KESTREL_PLAN.newTermLoan) / KESTREL_PLAN.ebitda,
    exchange: { atNinetyFive: exch(0.95), atEighty: exch(0.80) },
    merton: { ...merton, r: Math.log(1 + KESTREL_MERTON.rAnnual) },
    probabilityWeighted: DL.probabilityWeighted({ survival: 1 - KESTREL_VALUES.pDistress, goingConcern: KESTREL_VALUES.goingConcern, distressSale: KESTREL_VALUES.distressSale }),
  },
  carrick: { normalised: carrickNorm, ebit2028: CARRICK.revenue.at(-1) * CARRICK.ebitMargin.at(-1), eps2028: carrickEps(CARRICK.revenue.at(-1) * CARRICK.ebitMargin.at(-1)), epsNormalised: carrickEps(carrickNorm.earnings) },
  brewbox: { value: DL.probabilityWeighted({ survival: BREWBOX.survival, goingConcern: BREWBOX.ifSurvives, distressSale: BREWBOX.ifFails }), runway: BREWBOX.cash / BREWBOX.burn },
  lantern: { buyerEv: LANTERN.buyer.multiple * LANTERN.ebitda[2029] },
};
DERIVED.carrick.peTrailing = CARRICK.price / DERIVED.carrick.eps2028;
DERIVED.carrick.peNormalised = CARRICK.price / DERIVED.carrick.epsNormalised;

// ================================================================ identities with earlier courses and internal consistency
const F06B = COMPANIES.brightcup;
const D = DERIVED;
export const IDENTITIES = [
  // earlier courses
  ['F05: Morrow & Pike’s beta 0.90 at D/E 0.15, Harbour Street’s 1.25, the 5.5% market risk premium and 25% tax', MORROW.beta === 0.9 && MORROW.targetDE === 0.15 && HARBOUR.beta === 1.25 && MARKET.mrp === 0.055 && TAX === 0.25],
  ['F09: the risk-free rate is the ten-year par yield, 4.83%; BBB debt costs it plus 1.40 points', MARKET.rf === 0.0483 && near(kd, 0.0623, 1e-12)],
  ['F06: Morrow & Pike FY2028 is F06’s 2028 forecast (760 × 1.08 revenue; 12.1% EBIT margin; D&A 3.4%; capex 4.2%; ΔNWC 6% of growth) to $0.1 million', near(MORROW.fy2028.revenue, F06M.revenue * (1 + F06_MORROW.growth[0]), 1e-9) && Math.abs(MORROW.fy2028.ebit - 0.121 * 820.8) < 0.05 && Math.abs(MORROW.fy2028.da - 0.034 * 820.8) < 0.05 && Math.abs(MORROW.fy2028.capex - 0.042 * 820.8) < 0.05 && Math.abs(MORROW.fy2028.dNwc - 0.06 * (820.8 - F06M.revenue)) < 0.05 && near(MORROW.fy2028.ebitda, MORROW.fy2028.ebit + MORROW.fy2028.da, 1e-9)],
  ['F06: Morrow & Pike’s 2029–2032 growth is F06’s forecast for those years, with the same margin, ratios and 3% terminal growth', MORROW_FORECAST.growth.slice(0, 4).every((g, i) => g === F06_MORROW.growth[i + 1]) && MORROW_FORECAST.terminalGrowth === 0.03 && MORROW_FORECAST.ebitMargin === 0.121],
  ['F06: Morrow & Pike, Harbour Street and Brightcup keep F06’s 40, 120 and 50 million shares', MORROW.shares === 40 && HARBOUR.shares === 120 && PEERS.find((p) => p.id === 'brightcup').shares === F06B.shares],
  ['F06: Harbour Street FY2028 is FY2027 grown 5% (revenue, EBITDA, D&A, EBIT)', ['revenue', 'ebitda', 'da', 'ebit'].every((k) => near(HARBOUR.fy2028[k], F06H[k] * 1.05, 1e-9))],
  ['F06: Brightcup FY2028 revenue is FY2027 grown 10%; F09: its FY2028 EBITDA is $255 million, its debt $780 million and cash $190 million after the notes', near(PEERS.find((p) => p.id === 'brightcup').revenue, F06B.revenue * 1.10, 1e-9) && F09_BRIGHTCUP.ebitda2028 === 255 && F09D.notes.proForma.debtAfter === 780 && F09D.notes.proForma.cashAfter === 190],
  ['F09: Kestrel’s notes are the 8.50% senior unsecured notes due 2034 rated B; accrued interest to 4 June 2029 is 152 days on 30/360', F09_BOND.kestrel.couponRate === 0.085 && F09_BOND.kestrel.rating === 'B' && F09_BOND.kestrel.maturity === '2034-01-02' && D.kestrel.notesAccruedDays === 152],
  ['F09: Kestrel’s distress probability is the CCC row’s three-year cumulative default rate', KESTREL_VALUES.pDistress === DEFAULT_TABLE.CCC[2]],
  ['F09: Brightcup’s notes carry the change-of-control put at 101', F09_NOTES.changeOfControlPut === 101],
  ['F07: Lantern’s DCF and 2029 EBITDA are F07’s', LANTERN.dcf.equity === F07_DCF.equity && LANTERN.ebitda[2029] === F07_MODEL.rows[1].ebitda],
  // Morrow & Pike
  ['net income = (EBIT − interest) × (1 − tax) for Morrow & Pike and Harbour Street', near(MORROW.fy2028.netIncome, 67.725, 1e-9) && near(HARBOUR.fy2028.netIncome, (304.5 - 62) * 0.75, 1e-9)],
  ['LTM = FY2028 + H1 2029 − H1 2028: revenue $853.0 million, EBITDA $132.0 million', near(MORROW.ltm.revenue, 853.0, 1e-9) && near(MORROW.ltm.ebitda, 132.0, 1e-9)],
  ['the WACC weights add up to 1 and the WACC lies between the after-tax cost of debt and the cost of equity', near(D.morrow.costOfCapital.dv + (1 - D.morrow.costOfCapital.dv), 1) && WACC > kd * (1 - TAX) && WACC < ke],
  ['valuing at 30 June (flows half a year nearer) = the 1 January value × (1 + WACC)^½', near(dcfJune.value, dcfJan.value * Math.sqrt(1 + WACC), 1e-9)],
  ['the bridge: EV − debt + cash − minorities − pension (after tax) + associates = equity', near(bridge.equity, dcfJune.value - 160 + 36 - 16 - 9 + 20, 1e-9)],
  ['the closed-form value per share agrees with the treasury-stock method at that price', near(perShare.perShare * DL.dilutedShares({ price: perShare.perShare, shares: MORROW.shares, options: MORROW.options }), bridge.equity, 1e-9)],
  ['the DCF value per share is within 5% of the undisturbed $29.00 price (the market prices Morrow & Pike about right)', Math.abs(D.morrow.vsUndisturbed) < 0.05],
  ['FCFF at the WACC and FCFE at the cost of equity give the same equity when debt stays at the target share of value', near(routes.equityFcfe, routes.equityFcff, 1e-8)],
  ['value-driver terminal value: with RONIC = WACC growth adds nothing (NOPAT ÷ WACC); with RONIC above the WACC it adds value', near(tvDriverAtWacc, nopat2034 / WACC, 1e-9) && tvDriver > tvDriverAtWacc && roic > WACC],
  ['the Gordon terminal value assumes less reinvestment than 3% growth at Morrow & Pike’s ROIC needs', D.morrow.reinvestment2033 < D.morrow.terminal.reinvestmentNeeded],
  ['APV: unlevered value + tax shields; the recapitalisation’s shields include the permanent debt’s tax × D', near(recapApv.value, recapApv.unlevered + recapApv.taxShields, 1e-9) && near(recapApv.shields.length, 5) && recapApv.taxShields > 0],
  // the deal
  ['Harbour Street offers a premium of 25–40% to the undisturbed price', D.deal.premium > 0.25 && D.deal.premium < 0.40],
  ['the synergies justify some but not all of the premium; the most Harbour Street can pay is below its offer', D.deal.synergyShareOfPremium > 0.4 && D.deal.synergyShareOfPremium < 0.9 && D.deal.strategicMax < DEAL.offer],
  ['synergies: cost and revenue parts less integration add up to the NPV', near(synergy.pvCost + synergy.pvRevenue - synergy.pvIntegration, synergy.npv, 1e-9)],
  ['paying in shares dilutes Harbour Street’s 2030 EPS; paying in cash adds to it (with or without synergies)', D.deal.accretion.stock.accretion < 0 && D.deal.accretion.cash.accretion > 0 && D.deal.accretionNoSynergies.cash.accretion > 0],
  ['the P/E rule: an all-share deal dilutes because the P/E paid exceeds Harbour Street’s', D.deal.accretionNoSynergies.stock.pePaid > D.deal.accretionNoSynergies.stock.peAcquirer && D.deal.accretionNoSynergies.stock.accretion < 0],
  ['ownership after the share deal adds up to 1', near(D.deal.accretion.stock.ownership.acquirer + D.deal.accretion.stock.ownership.target, 1, 1e-12)],
  ['at the breakeven synergies the share deal’s EPS is unchanged', near(DL.accretionDilution(adSpec(MIXES.stock, D.deal.breakeven.stock)).accretion, 0, 1e-12)],
  ['the strategic buyer can outbid the financial buyer: Harbour Street’s maximum price exceeds Ironbridge’s at its 20% target', D.deal.strategicMax > D.lbo.max.perShare && DEAL.offer > LBO.proposal],
  // the LBO
  ['LBO: sources = uses', near(lboRun.sources.total, lboRun.uses.total, 1e-9)],
  ['LBO: IRR between 15% and 25% at the proposed price, MOIC above 2', lboRun.irr > 0.15 && lboRun.irr < 0.25 && lboRun.moic > 2],
  ['LBO: debt balances never negative and never rise; the term loan is swept down, the notes stay', lboRun.rows.every((r, i) => r.close.every((b, j) => b >= 0 && b <= (i ? lboRun.rows[i - 1].close[j] : lboRun.rows[0].open[j]) + 1e-9)) && lboRun.rows.at(-1).close[1] === lboRun.rows[0].open[1]],
  ['LBO: attribution (EBITDA growth + multiple + deleveraging − fees) adds up to the equity gain', near(lboRun.attribution.total, lboRun.gain, 1e-8)],
  ['LBO: the IRR from the closed form equals invest.js irr() of the flows', near(DL.irr(lboRun.flows), lboRun.irr, 1e-9)],
  ['LBO: on the analysts’ plan instead of Ironbridge’s the IRR falls below 15%', lboConsensus.irr < 0.15],
  ['LBO: the proposal is within $1 of Ironbridge’s maximum price for 20%', Math.abs(LBO.proposal - lboMaxPerShare) < 1],
  // peers and sum of the parts
  ['peers: the regression of EV/EBITDA on growth has an R² between 0.5 and 0.8 and a positive slope', peerFit.r2 > 0.5 && peerFit.r2 < 0.8 && peerFit.slope > 0],
  ['peers: calendarising Copperline (March) and Quayside (September) weights the two financial years by months', near(peerRows.find((r) => r.id === 'copperline').reportedEbitda, 0.25 * 88 + 0.75 * 96, 1e-12) && near(peerRows.find((r) => r.id === 'quayside').reportedEbitda, 0.75 * 60 + 0.25 * 70, 1e-12)],
  ['Harbour Street’s segments add up exactly to the group’s FY2028 revenue and EBITDA', sum(SEGMENTS.map((s) => s.revenue)) === HARBOUR.fy2028.revenue && near(sum(SEGMENTS.map((s) => s.ebitda)) - CORPORATE.cost, HARBOUR.fy2028.ebitda, 1e-9)],
  ['the market values Harbour Street below its sum of the parts (a conglomerate discount), but the break-up gains far less after its costs', sotp.discount > 0.05 && breakUp.gainOverMarket < sotp.ev / D.harbour.evUndisturbed - 1 && breakUp.costs > 0],
  // Kestrel
  ['Altman Z falls from the grey zone (2026, 2027) into distress (2028)', kZ[0].zone === 'grey' && kZ[1].zone === 'grey' && kZ[2].zone === 'distress' && kZ[0].z > kZ[1].z && kZ[1].z > kZ[2].z],
  ['Kestrel’s 2028 leverage breaches the 7.0 covenant', D.kestrel.leverage2028 > KESTREL.covenant.max],
  ['absolute priority: recoveries never exceed claims and add up to the reorganisation value', apr.rows.every((r) => r.equity || r.recovery <= r.claim + 1e-9) && near(sum(apr.rows.map((r) => r.recovery)), reorgValue, 1e-9)],
  ['the secured lenders are paid in full or nearly; the F09 notes recover part; subordinated notes and shareholders get nothing', recOf('ABL').rate === 1 && recOf('Term loan').rate > 0.9 && recOf('Senior notes').rate > 0.15 && recOf('Senior notes').rate < 0.45 && recOf('Subordinated').recovery === 0 && recOf('Equity').recovery === 0],
  ['the term loan’s deficiency claim is paid at the same rate as the notes and trade', near(recOf('Term loan').unsecuredPaid / (250 - 225), recOf('Senior notes').recovery / KESTREL_CLAIMS[2].amount, 1e-12)],
  ['the plan: new equity shares add up to 1 and new debt + cash + new equity = the reorganisation value', near(sum(plan.rows.map((r) => r.share)), 1, 1e-12) && near(plan.equity + plan.cash + plan.newDebt, reorgValue, 1e-9)],
  ['the exchange offer: holding out pays more than tendering when the offer succeeds, so it fails', D.kestrel.exchange.atNinetyFive.holdoutGain > 0 && !D.kestrel.exchange.atEighty.succeeds],
  ['equity as a call: equity + debt = assets, and the debt yields more than the risk-free rate', near(merton.equity + merton.debt, KESTREL_MERTON.V, 1e-9) && merton.spread > 0],
  ['equity as a call: the option value is within 10% of Kestrel’s market capitalisation at the end of 2028', Math.abs(merton.equity / KESTREL.mve[2] - 1) < 0.10],
  // cyclical and young
  ['Carrick’s 2028 margin is above its cycle average, so normalised earnings are lower and the normalised P/E higher', CARRICK.ebitMargin.at(-1) > carrickNorm.margin && D.carrick.peNormalised > D.carrick.peTrailing],
  ['Brewbox: the probability-weighted value lies between the failure and success values', D.brewbox.value > BREWBOX.ifFails && D.brewbox.value < BREWBOX.ifSurvives],
];

// ================================================================ LESSON SECTIONS — append below this line
// Each lesson's agent may add figures its lesson needs (and only those), in a section headed
// '// ---- module N, lesson M: <slug>', above the PROJECT ONLY section. Never retype a figure defined above.

// ================================================================ PROJECT ONLY: the bid for Brightcup (lessons must not use this)
/** Brightcup Coffee in June 2029 (fictional): FY2028 actuals, its forecast rolled on a year from F06's BRIGHTCUP_FORECAST
 *  (10%, 9%, 7%, 5% for 2029–2032 as F06 forecast them, 4% in 2033; EBIT margins 12.5% then 13%), the balance sheet
 *  after F09's notes, its options, and the cost of capital pieces. */
export const BRIGHTCUP_2029 = {
  name: F06B.name, fictional: true,
  fy2028: { revenue: 1_595.0, ebitda: F09_BRIGHTCUP.ebitda2028, da: 63.8, ebit: 191.2, interest: 33.0 },
  forecast: { growth: [0.10, 0.09, 0.07, 0.05, 0.04], ebitMargin: [0.125, 0.13, 0.13, 0.13, 0.13], daShare: F06_BRIGHTCUP.daShare, capexShare: F06_BRIGHTCUP.capexShare, nwcShare: F06_BRIGHTCUP.nwcShare, terminalGrowth: F06_BRIGHTCUP.terminalGrowth },
  balance: { date: '2 January 2029, after the notes', debt: F09D.notes.proForma.debtAfter, cash: F09D.notes.proForma.cashAfter, notes: F09_NOTES.amount },
  shares: F06B.shares, options: [{ n: 1.5, strike: 36.00 }, { n: 1.0, strike: 46.00 }],
  h1: { 2028: { revenue: 760.0, ebitda: 118.0 }, 2029: { revenue: 838.0, ebitda: 131.0 } },
  beta: F05_PEERS.find((p) => p.name.startsWith('Brightcup')).beta, targetDE: F05_PEERS.find((p) => p.name.startsWith('Brightcup')).de, kd: F09_NOTES.reofferYield,
  undisturbed: { date: '29 June 2029', price: 41.20, why: 'unchanged since 14 May (the peer table’s price)' },
};
BRIGHTCUP_2029.fy2028.netIncome = (BRIGHTCUP_2029.fy2028.ebit - BRIGHTCUP_2029.fy2028.interest) * (1 - TAX);
/** Calder Ridge Partners' approach (fictional private-equity consortium), received by Brightcup's independent committee
 *  on 30 June 2029; its financing (fictional) and a strategic buyer's synergy estimate for the committee's comparison. */
export const BID = {
  bidder: 'Calder Ridge Partners', fictional: true, received: '30 June 2029', offer: 45.75,
  holder: F05_HOLLIS.name, holding: F08_OPT.holding,
  lbo: {
    tranches: [
      { name: 'Senior term loan', multiple: 3.75, rate: 0.0825, amort: 0.01, sweep: true },
      { name: 'Senior notes', multiple: 1.75, rate: 0.0925, amort: 0, sweep: false },
    ],
    fees: { transaction: 0.02, financing: 0.025 }, minCash: 25, exitYear: 5, exitMultiple: 10.5, targetIrr: 0.20,
    plan: { growth: [0.095, 0.085, 0.07, 0.055, 0.045], ebitdaMargin: [0.168, 0.175, 0.181, 0.186, 0.190], daShare: F06_BRIGHTCUP.daShare, capexShare: 0.048, nwcShare: F06_BRIGHTCUP.nwcShare },
    putPrice: F09_NOTES.changeOfControlPut,
  },
  strategic: { cost: 22, revenue: 40, margin: 0.25, phaseIn: { cost: [0.5, 1], revenue: [0, 1] }, integration: [35], g: 0.02, revenueRate: 0.11, fees: 30 },
};
const BC = BRIGHTCUP_2029;
BC.ltm = { revenue: DL.ltm({ fy: BC.fy2028.revenue, ytd: BC.h1[2029].revenue, ytdPrior: BC.h1[2028].revenue }), ebitda: DL.ltm({ fy: BC.fy2028.ebitda, ytd: BC.h1[2029].ebitda, ytdPrior: BC.h1[2028].ebitda }) };
const BF = forecastRows(BC.forecast, BC.fy2028.revenue);
const bKe = DL.capm({ rf: MARKET.rf, beta: BC.beta, mrp: MARKET.mrp }), bDV = BC.targetDE / (1 + BC.targetDE);
const bWacc = DL.wacc({ E: 1 - bDV, D: bDV, rE: bKe, rD: BC.kd, tax: TAX }).wacc;
const bTv = DL.gordonTV({ cf1: BF.at(-1).fcff * (1 + BC.forecast.terminalGrowth), r: bWacc, g: BC.forecast.terminalGrowth });
const bDcf = DL.dcf({ flows: BF.map((r) => r.fcff), rate: bWacc, tv: bTv, offset: 0.5 });
const bClaims = BC.balance.debt - BC.balance.cash;
const bPer = DL.perShareValue({ equity: bDcf.value - bClaims, shares: BC.shares, options: BC.options });
const bMkt = (price) => price * DL.dilutedShares({ price, shares: BC.shares, options: BC.options });
const bPutPremium = BC.balance.notes * (BID.lbo.putPrice - 100) / 100;
const bPlan = (() => { let rev = BC.ltm.revenue; const P = BID.lbo.plan; return P.growth.map((g, i) => { const r = rev * (1 + g), row = { revenue: r, ebitda: r * P.ebitdaMargin[i], da: P.daShare * r, capex: P.capexShare * r, dNwc: P.nwcShare * (r - rev) }; rev = r; return row; }); })();
const bLboSpec = { ebitda0: BC.ltm.ebitda, plan: bPlan, fees: BID.lbo.fees, otherUses: bPutPremium, tranches: BID.lbo.tranches, minCash: BID.lbo.minCash, tax: TAX, exitYear: BID.lbo.exitYear, exitMultiple: BID.lbo.exitMultiple };
const bLbo = DL.lbo({ ...bLboSpec, ev: bMkt(BID.offer) + bClaims });
const bMax = DL.maxEntryForIrr({ ...bLboSpec, targetIrr: BID.lbo.targetIrr });
const bS = BID.strategic;
const bSyn = DL.synergyNpv({ cost: bS.cost, revenue: bS.revenue, margin: bS.margin, phaseIn: bS.phaseIn, integration: bS.integration, tax: TAX, rate: { cost: bWacc, revenue: bS.revenueRate }, g: bS.g });
export const BID_DERIVED = {
  ltm: BC.ltm, forecast: BF, ke: bKe, wacc: bWacc, tv: bTv, dcf: bDcf, ev: bDcf.value, tvShare: bDcf.tvShare,
  standalone: bPer.perShare, diluted: bPer.diluted,
  premium: DL.premium({ offer: BID.offer, price: BC.undisturbed.price }), offerVsStandalone: BID.offer / bPer.perShare - 1,
  evAtOffer: bMkt(BID.offer) + bClaims, evEbitdaAtOffer: (bMkt(BID.offer) + bClaims) / BC.ltm.ebitda,
  peerMedianEvEbitda: D.peers.medianEvEbitda,
  putPremium: bPutPremium, lbo: bLbo, irrAtOffer: bLbo.irr, moicAtOffer: bLbo.moic,
  maxLbo: { entryMultiple: bMax.entryMultiple, ev: bMax.ev, perShare: DL.perShareValue({ equity: bMax.ev - bClaims, shares: BC.shares, options: BC.options }).perShare },
  synergyNpv: bSyn.npv, strategicMax: DL.perShareValue({ equity: bDcf.value - bClaims + bSyn.npv - bS.fees, shares: BC.shares, options: BC.options }).perShare,
  hollis: BID.holding * BID.offer,
};
IDENTITIES.push(
  ['project: F08’s Hollis Avery holds 1,000 Brightcup shares; F06’s forecast rolled on a year', BID.holding === 1_000 && BID.holder === 'Hollis Avery' && BC.forecast.growth.slice(0, 4).every((g, i) => g === F06_BRIGHTCUP.growth[i + 1])],
  ['project: Brightcup’s net debt after the notes is unchanged at $590 million (F06 $630m − $40m)', near(bClaims, F06B.debt - F06B.cash, 1e-9)],
  ['project: Calder Ridge offers a premium of 10–25% to the undisturbed price', BID_DERIVED.premium > 0.10 && BID_DERIVED.premium < 0.25],
  ['project: the offer is within 6% of the standalone DCF value per share (neither obviously above nor below it)', Math.abs(BID_DERIVED.offerVsStandalone) < 0.06],
  ['project: the LBO’s sources equal its uses, including the change-of-control premium on the notes', near(bLbo.sources.total, bLbo.uses.total, 1e-9) && near(bLbo.uses.otherUses, 2.5, 1e-12)],
  ['project: DERIVED (lesson data) holds nothing of the bid', !Object.keys(D).some((k) => /bid|calder|brightcup/i.test(k))],
);
