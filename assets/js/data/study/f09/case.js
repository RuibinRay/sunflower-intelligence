// case.js — the F09 Fixed Income and Credit story: January 2029, four months after F08. Every price is for settlement on
// 2 January 2029. One source of truth for every figure F09's lessons, exercises, assessments and project use. Every
// issuer, bond, rating, rate, index value, default table, loan book and mortgage pool here is FICTIONAL and invented for
// teaching (the government, its curve and its inflation index included); no real quote, rating or published table is
// described. Real institutions (rating agencies, the US Treasury, SIFMA's PSA convention) appear only in the lessons,
// with sourced statements.
//
// Agrees with earlier courses (checked in IDENTITIES):
// - f05/case.js: Brightcup Coffee's 5% annual-coupon bond had six years left and traded at $96.20 in February 2028
//   (yield 5.77%); Coastline Bank's term loan terms are 7.5% over 60 monthly payments from 30 April 2028; Hollis Avery
//   is Lantern's 30% investor.
// - f06/case.js: Brightcup Coffee (fictional listed chain) had $630 million of debt and $40 million of cash at the end
//   of 2027; Ana saves $914.19 a month for a $60,000 house deposit in April 2032 and assumes inflation of 2.8% a year.
// - f07/case.js and f08/case.js: Coastline accepted the $80,000 term loan (FINANCING), whose balance after the December
//   2028 payment is F07's amortisation schedule; F08's September 2028 zero curve (4.0% at one year to 4.5% at five);
//   Brightcup's $200 million floating-rate bank loan, swapped to fixed in F08 (a different debt from the FRN here);
//   Hollis's $150,000 of bonds in a fund (BOOK.bonds), which he moves into the Avery Trust (the project).
//
// Lesson data and project data are kept apart: everything above the PROJECT ONLY line is for lessons, exercises and
// assessments; TRUST, TRUST_BONDS and TRUST_DERIVED are the project's, and lessons must not use them or solve the
// trust's problem (a single-liability example, as in DERIVED.immunise, is fine).
import { DEBT as F05_DEBT, HOLLIS as F05_HOLLIS } from '../f05/case.js?v=49';
import { COMPANIES, ANA as F06_ANA, BRIGHTCUP_BOND as F06_BRIGHTCUP_BOND } from '../f06/case.js?v=49';
import { ANA_PLAN } from '../f04/case.js?v=49';
import { termLoan } from '../f07/case.js?v=49';
import { BOOK, FINANCING, SWAP as F08_SWAP } from '../f08/case.js?v=49';
import * as FI from '../../../core/fixedincome.js?v=49';

export const TODAY = 'January 2029';
export const SETTLE = '2029-01-02';                  // the valuation (settlement) date for every price
const near = (a, b, t = 1e-9) => Math.abs(a - b) <= t;
const round = (x, d = 2) => Math.round(x * 10 ** d) / 10 ** d;
const flows = (couponRate, freq, years, redemption = 100) => FI.flowsTo({ couponRate, freq, years, redemption });

// ================================================================ market data: the government curve (lessons and project)
/** Par yields of the (fictional) government's annual-pay bonds on 2 January 2029, maturities 1–10 years. Typed: every
 *  spot rate, discount factor and forward rate below is DERIVED from these by bootstrapping. */
export const CURVE = {
  date: '2 January 2029',
  issuer: 'the government (fictional)', pays: 'annually',
  par: [0.0400, 0.0415, 0.0427, 0.0438, 0.0448, 0.0457, 0.0465, 0.0472, 0.0478, 0.0483],
};
const BOOT = FI.bootstrap(CURVE.par);
export const SPOTS = BOOT.spots;                     // annual spot (zero) rates, years 1–10
export const DF = BOOT.df;                           // discount factors, years 1–10
export const FORWARDS = FI.forwardCurve(SPOTS);      // one-year forward rates f(t − 1, t), t = 1–10
/** The par curve a year later, on 2 January 2030 (fictional; a bear flattener: short rates up more than long ones), for
 *  the horizon-return and strategy lessons. Maturities 1–10 years from that date. */
export const LATER = { date: '2 January 2030', par: [0.0440, 0.0451, 0.0461, 0.0470, 0.0478, 0.0485, 0.0491, 0.0496, 0.0500, 0.0503] };
LATER.spots = FI.bootstrap(LATER.par).spots;
/** Scenario moves of the spot curve (added to each whole-year spot rate t = 1…10), for immunisation and strategy lessons. */
export const SCENARIOS = {
  parallelUp: { name: 'Parallel rise of 1 point', shift: () => 0.01 },
  parallelDown: { name: 'Parallel fall of 1 point', shift: () => -0.01 },
  steepener: { name: 'Steepener: 1-year −0.25 points, 10-year +0.50 points', shift: (t) => -0.0025 + 0.0075 * (t - 1) / 9 },
  flattener: { name: 'Flattener: 1-year +0.50 points, 10-year −0.25 points', shift: (t) => 0.0050 - 0.0075 * (t - 1) / 9 },
};
for (const s of Object.values(SCENARIOS)) s.spots = FI.shiftCurve(SPOTS, s.shift);

// ================================================================ credit market data (lessons)
export const RATINGS = ['AAA', 'AA', 'A', 'BBB', 'BB', 'B', 'CCC'];
/** A fictional agency's one-year rating migration matrix (rows: rating at the start; columns: AAA … CCC, then default).
 *  Invented for teaching, shaped like published agency matrices; not any agency's figures. */
export const MIGRATION = [
  [0.9100, 0.0800, 0.0070, 0.0020, 0.0006, 0.0003, 0.0001, 0.0000],
  [0.0060, 0.9150, 0.0720, 0.0050, 0.0010, 0.0006, 0.0002, 0.0002],
  [0.0005, 0.0190, 0.9220, 0.0520, 0.0040, 0.0015, 0.0004, 0.0006],
  [0.0002, 0.0020, 0.0380, 0.9090, 0.0400, 0.0070, 0.0020, 0.0018],
  [0.0001, 0.0005, 0.0040, 0.0580, 0.8550, 0.0680, 0.0074, 0.0070],
  [0.0000, 0.0005, 0.0025, 0.0040, 0.0620, 0.8550, 0.0410, 0.0350],
  [0.0000, 0.0000, 0.0020, 0.0040, 0.0130, 0.1250, 0.6060, 0.2500],
  [0, 0, 0, 0, 0, 0, 0, 1],
];
/** The fictional cumulative default table (% of issuers defaulting within 1…10 years, by starting rating), DERIVED from
 *  the migration matrix and rounded to 0.01 of a percentage point, as an agency's table is printed. Rates as decimals. */
export const DEFAULT_TABLE = Object.fromEntries(FI.cumulativeDefaults(MIGRATION, 10).map((row, i) => [RATINGS[i], row.map((x) => Math.round(x * 1e4) / 1e4)]));
/** Typical spreads over the government curve by rating (fictional, about five years' maturity), as decimals. */
export const SPREADS = { AAA: 0.0040, AA: 0.0060, A: 0.0090, BBB: 0.0140, BB: 0.0280, B: 0.0450, CCC: 0.1300 };
/** Recovery rates by seniority (fictional averages, shares of face value; LGD = 1 − recovery). */
export const RECOVERY = {
  securedLoan: { name: 'Senior secured bank loan', rate: 0.65 },
  securedBond: { name: 'Senior secured bond', rate: 0.55 },
  seniorUnsecured: { name: 'Senior unsecured bond', rate: 0.40 },
  seniorSub: { name: 'Senior subordinated bond', rate: 0.30 },
  subordinated: { name: 'Subordinated bond', rate: 0.25 },
  juniorSub: { name: 'Junior subordinated bond', rate: 0.15 },
};

// ================================================================ the bonds (lessons; all fictional)
// Government bonds pay annually and are priced on the spot curve (fair value). Corporate yields are the government par
// yield of the same maturity plus the rating's spread; their prices follow from the yields. Brightcup's two bonds are
// set out separately below.
export const BONDS = [
  { id: 'gov2', name: 'Government 3.00% 2031', issuer: 'government', rating: 'government', couponRate: 0.0300, freq: 1, years: 2, maturity: '2031-01-02' },
  { id: 'gov3', name: 'Government 5.50% 2032', issuer: 'government', rating: 'government', couponRate: 0.0550, freq: 1, years: 3, maturity: '2032-01-02' },
  { id: 'gov5', name: 'Government 4.00% 2034', issuer: 'government', rating: 'government', couponRate: 0.0400, freq: 1, years: 5, maturity: '2034-01-02' },
  { id: 'gov10', name: 'Government 5.50% 2039', issuer: 'government', rating: 'government', couponRate: 0.0550, freq: 1, years: 10, maturity: '2039-01-02' },
  { id: 'strip7', name: 'Government strip (zero coupon) 2036', issuer: 'government', rating: 'government', couponRate: 0, freq: 1, years: 7, maturity: '2036-01-02' },
  { id: 'westmere', name: 'Westmere Water 5.25% 2037', issuer: 'Westmere Water, a regulated water utility', rating: 'A', seniority: 'seniorUnsecured', couponRate: 0.0525, freq: 1, years: 8, maturity: '2037-01-02' },
  { id: 'skyharbor', name: 'Skyharbor Airlines 7.00% 2035 secured notes', issuer: 'Skyharbor Airlines, a regional airline (secured on six aircraft)', rating: 'BB', seniority: 'securedBond', couponRate: 0.0700, freq: 1, years: 6, maturity: '2035-01-02' },
  { id: 'kestrel', name: 'Kestrel Retail 8.50% 2034', issuer: 'Kestrel Retail, a discount department-store chain', rating: 'B', seniority: 'seniorUnsecured', couponRate: 0.0850, freq: 1, years: 5, maturity: '2034-01-02' },
];
for (const b of BONDS) {
  b.fictional = true;
  b.flows = flows(b.couponRate, b.freq, b.years);
  if (b.issuer === 'government') { b.price = FI.priceFromSpots(b.flows, SPOTS); b.ytm = FI.yieldOfFlows(b.flows, b.price, b.freq); }
  else { b.spread = SPREADS[b.rating]; b.ytm = CURVE.par[b.years - 1] + b.spread; b.price = FI.priceAtYield(b.flows, b.ytm, b.freq); }
}
export const BOND = Object.fromEntries(BONDS.map((b) => [b.id, b]));
/** A government bond quoted below its value on the spot curve (lesson 3's arbitrage: buy it, sell its flows as strips). */
export const MISPRICED = { name: 'Government 6.00% 2032', couponRate: 0.06, freq: 1, years: 3, quote: 104.30, fictional: true };
MISPRICED.flows = flows(MISPRICED.couponRate, 1, MISPRICED.years);

// ================================================================ Brightcup Coffee (lessons)
// Brightcup's credit (fictional, unaudited, $ millions): F06's end-2027 debt and cash, 2028 EBITDA, and the new notes.
export const BRIGHTCUP = {
  name: COMPANIES.brightcup.name, rating: 'BBB−', ratingNote: 'from a fictional agency, one notch above high yield; BBB on the table below',
  debt2027: COMPANIES.brightcup.debt, cash2027: COMPANIES.brightcup.cash,
  ebitda2028: 255, debtBefore: COMPANIES.brightcup.debt, cashBefore: COMPANIES.brightcup.cash,
  bankLoan: F08_SWAP.notional / 1e6,          // the $200 million floating-rate bank loan F08 swapped to fixed
  bankCovenant: { test: 'net debt ÷ EBITDA', max: 4.0, tested: 'each quarter end (a maintenance covenant)' },
  // what the $630 million of debt is (fictional split): the old 5% bond, the bank loan F08 swapped, the FRN, the revolver
  debtMix: { oldBond: 180, bankLoan: F08_SWAP.notional / 1e6, frn: 150, revolver: 100 },
};
/** Brightcup's old bond (F05/F06): 5% annual coupon on 15 February, maturing 15 February 2034. In February 2028 it had six
 *  years left and traded at $96.20 (F05); on 2 January 2029 it yields 5.90%, between coupon dates. */
export const BRIGHTCUP_OLD = {
  name: 'Brightcup Coffee 5.00% 2034', couponRate: F06_BRIGHTCUP_BOND.couponRate, freq: 1, face: 100,
  lastCoupon: '2028-02-15', nextCoupon: '2029-02-15', maturity: '2034-02-15', settle: SETTLE, ytm: 0.0590,
  priceFeb2028: F06_BRIGHTCUP_BOND.price, rating: 'BBB−', seniority: 'seniorUnsecured', fictional: true,
};
/** Brightcup's new senior unsecured notes: the term sheet (fictional). Issued 2 January 2029 at a re-offer yield of
 *  6.35%; the issue price follows from it, rounded to three decimals as new-issue prices are. */
export const NOTES = {
  name: 'Brightcup Coffee 6.25% senior notes due 2039', issuer: BRIGHTCUP.name, fictional: true,
  amount: 250, currency: 'US dollars', denomination: 2_000, increments: 1_000,
  issueDate: '2029-01-02', maturity: '2039-01-02', years: 10,
  couponRate: 0.0625, freq: 2, couponDates: '2 January and 2 July', basis: '30/360',
  reofferYield: 0.0635,
  rating: 'BBB−', seniority: 'seniorUnsecured', ranking: 'senior unsecured: equal with Brightcup’s other unsecured debt, including its bank loan; ahead of no one, behind any secured debt',
  trustee: 'Harbour Trust Company (fictional), the indenture trustee',
  useOfProceeds: { repayRevolver: 100, storesAndPlant: 150 },
  calls: [{ years: 5, date: '2034-01-02', price: 103.125 }, { years: 6, date: '2035-01-02', price: 102.083 }, { years: 7, date: '2036-01-02', price: 101.042 }, { years: 8, date: '2037-01-02', price: 100.000 }],
  callNote: 'not callable for five years; then callable in whole or in part on any coupon date at the prices shown from each date (the price steps down each January)',
  changeOfControlPut: 101,
  covenants: {
    affirmative: ['pay interest and principal when due', 'deliver annual audited and quarterly financial statements to the trustee', 'maintain insurance and keep its properties in good repair', 'maintain its corporate existence'],
    negativePledge: { text: 'no new security over Brightcup’s assets for other lenders unless the notes are secured equally', basket: 50 },
    incurrence: { test: 'net debt ÷ EBITDA (last four quarters), pro forma for the new debt', max: 3.5, note: 'tested only when Brightcup wants to borrow more: breaching it blocks new debt; it is not a default' },
    mergers: 'no merger or sale of substantially all assets unless the buyer takes on the notes',
  },
  sinkingFund: null, convertible: false,
};
NOTES.issuePrice = round(FI.priceAtYield(flows(NOTES.couponRate, NOTES.freq, NOTES.years), NOTES.reofferYield, NOTES.freq), 3);
NOTES.flows = flows(NOTES.couponRate, NOTES.freq, NOTES.years);
/** Lesson scenario: if Brightcup's 10-year yield fell to 5.25%, the notes would trade near their call prices. */
export const NOTES_SCENARIO = { yield: 0.0525, why: 'yields fall by 1.10 points (rates fall and Brightcup’s credit improves)' };
/** Brightcup's floating-rate notes (fictional): issued 2 January 2027 for five years, so three years left. Quarterly
 *  coupons at the 3-month benchmark rate (fictional) plus a quoted margin of 1.10%; the market now asks 1.40%. Today is a
 *  reset date. Not the bank loan F08 swapped. */
export const FRN = { name: 'Brightcup Coffee floating-rate notes due 2032', amount: 150, issued: '2027-01-02', maturity: '2032-01-02', years: 3, freq: 4, quotedMargin: 0.0110, discountMargin: 0.0140, benchmark: 0.0385, benchmarkName: '3-month benchmark rate (fictional)', fictional: true };

// ================================================================ inflation (lessons): the government's inflation-linked bond and Ana
/** The (fictional) consumer price index used as the linker's reference, on 2 January each year. */
export const CPI = { '2025': 300.0, '2026': 307.8, '2027': 315.1, '2028': 322.0, '2029': 329.4 };
/** The government's inflation-linked bond (fictional): issued 2 January 2025 (base CPI 300.0), annual real coupon 1.25%,
 *  matures 2 January 2032; principal protected against deflation (repaid at no less than face). */
export const LINKER = { name: 'Government 1.25% index-linked 2032', realCoupon: 0.0125, freq: 1, issued: '2025-01-02', maturity: '2032-01-02', years: 3, baseCpi: CPI['2025'], realYield: 0.0165, floor: true, fictional: true };
/** The matching nominal bond: the government's 3-year par bond (its coupon and yield are the 3-year par yield). */
export const NOMINAL_MATCH = { name: 'Government 4.27% 2032', couponRate: CURVE.par[2], freq: 1, years: 3, maturity: '2032-01-02', price: 100, fictional: true };
const F04_RATE = ANA_PLAN.saving.rate / 100 / 12;
/** Ana's deposit savings (F04/F06): $914.19 at each month end from April 2027 at 3.6% a year compounded monthly, for a
 *  $60,000 deposit in April 2032. By 2 January 2029 she has made 21 deposits (April 2027 – December 2028). */
export const ANA_DEPOSIT = { monthly: F06_ANA.deposit.monthly, target: F06_ANA.deposit.target, needed: F06_ANA.deposit.needed, rate: ANA_PLAN.saving.rate / 100, inflation: F06_ANA.inflation, depositsMade: 21, homePrice: ANA_PLAN.home.price, depositShare: ANA_PLAN.home.depositShare };
ANA_DEPOSIT.saved = ANA_DEPOSIT.monthly * ((1 + F04_RATE) ** ANA_DEPOSIT.depositsMade - 1) / F04_RATE;

// ================================================================ Coastline Bank (lessons): its small-business loan book
/** Lantern's $80,000 loan (F07/F08 FINANCING): 7.5%, 60 monthly payments from 30 April 2028; nine paid by 31 December 2028. */
const TL = termLoan(FINANCING.termLoan);
export const LANTERN_LOAN = { borrower: 'Lantern Coffee Co.', amount: FINANCING.termLoan, rate: TL.rate, payment: TL.pay, paid: 9, balance: TL.rows[8].end, pd: 0.018, lgd: 0.40, grade: 'Coastline grade 4 of 10 (fictional)', lgdNote: 'secured on the kitchen equipment; Coastline’s estimate (fictional)' };
/** Coastline's small-business book on 2 January 2029 ($; exposure at default, one-year PD, LGD; all fictional). Lantern's
 *  loan is one of the café and restaurant loans. */
export const COASTLINE_BOOK = [
  { name: 'Cafés and restaurants', ead: 38_000_000, pd: 0.024, lgd: 0.45 },
  { name: 'Retail and wholesale', ead: 31_000_000, pd: 0.020, lgd: 0.50 },
  { name: 'Commercial property (secured)', ead: 56_000_000, pd: 0.011, lgd: 0.25 },
  { name: 'Equipment and vehicle finance', ead: 24_000_000, pd: 0.016, lgd: 0.35 },
  { name: 'Professional services', ead: 19_000_000, pd: 0.009, lgd: 0.55 },
];

// ================================================================ securitisation (lessons): Coastline's mortgage pool
/** Coastline Residential Mortgage Trust 2029-1 (fictional): 30-year fixed-rate home loans, two months old. */
export const POOL = { name: 'Coastline Residential Mortgage Trust 2029-1', balance: 120_000_000, loans: 400, wac: 0.0650, netCoupon: 0.0600, originalTerm: 360, seasoning: 2, months: 358, speeds: { base: 100, fast: 300, slow: 50 }, fictional: true };
/** Sequential-pay (time) tranches: all principal goes to A until it is repaid, then B, then C. Each pays the net coupon. */
export const SEQUENTIAL = [{ name: 'A', size: 60_000_000 }, { name: 'B', size: 36_000_000 }, { name: 'C', size: 24_000_000 }];
/** Credit tranches (senior first): losses hit the equity tranche first, then the mezzanine, then the senior. */
export const CREDIT_TRANCHES = [{ name: 'Senior', size: 102_000_000 }, { name: 'Mezzanine', size: 12_000_000 }, { name: 'Equity', size: 6_000_000 }];
/** Pool losses for the waterfall (fictional scenarios): shares of the pool's balance. */
export const LOSS_SCENARIOS = { mild: 0.02, severe: 0.08, crisis: 0.20 };

// ================================================================ derived figures (every figure a lesson is likely to quote)
const measure = (b) => {
  const m = FI.flowMeasures(b.flows, b.ytm, b.freq);
  return { price: b.price, ytm: b.ytm, currentYield: FI.currentYield(b.couponRate, b.price), macaulay: m.macaulay, modified: m.modified, convexity: m.convexity, dv01: m.dv01, ...(b.issuer !== 'government' ? { spread: b.ytm - CURVE.par[b.years - 1], zSpread: FI.zSpread({ flows: b.flows, spots: SPOTS, price: b.price }) } : { curve: FI.curveMeasures(b.flows, SPOTS) }) };
};
const NF = NOTES.flows, ptw = (y) => FI.priceToWorst(NOTES, NOTES.calls, y);
const notesAt = (price) => FI.yieldToWorst({ couponRate: NOTES.couponRate, freq: NOTES.freq, years: NOTES.years, price }, NOTES.calls);
const scenPrice = ptw(NOTES_SCENARIO.yield);
const OLD = FI.priceBetween(BRIGHTCUP_OLD), OLD360 = FI.priceBetween({ ...BRIGHTCUP_OLD, basis: '30/360' });
const ratios = (start, years, inflation) => FI.projectIndexRatios({ start, inflation, years });
const linkerRatio = FI.indexRatio(CPI['2029'], LINKER.baseCpi);
const cumBBB = DEFAULT_TABLE.BBB, hzBBB = FI.hazardFromCumulative(cumBBB);
const BOOKD = FI.lossBook([...COASTLINE_BOOK]);
const pt = (speed) => FI.passThrough({ balance: POOL.balance, wac: POOL.wac, netCoupon: POOL.netCoupon, months: POOL.months, psa: speed, seasoning: POOL.seasoning });
const PT = { base: pt(POOL.speeds.base), fast: pt(POOL.speeds.fast), slow: pt(POOL.speeds.slow) };
const seq = (rows) => FI.sequentialTranches(rows, SEQUENTIAL.map((t) => ({ ...t, coupon: POOL.netCoupon })));
const immunise3 = FI.immunise({ liabilities: [{ t: 3, amount: 40_000 }], bonds: [{ name: 'gov2', flows: BOND.gov2.flows }, { name: 'gov5', flows: BOND.gov5.flows }], curve: SPOTS });

export const DERIVED = {
  // the curve
  spots: SPOTS, df: DF, forwards: FORWARDS, parCheck: FI.parYields(SPOTS),
  forward: { f12: FI.forwardRate(SPOTS, 1, 2), f23: FI.forwardRate(SPOTS, 2, 3), f35: FI.forwardRate(SPOTS, 3, 5), f510: FI.forwardRate(SPOTS, 5, 10), f13: FI.forwardRate(SPOTS, 1, 3) },
  laterForwards: FI.forwardCurve(LATER.spots),
  slope: { par2s10s: CURVE.par[9] - CURVE.par[1], spot1s10s: SPOTS[9] - SPOTS[0] },
  // the bonds
  bonds: Object.fromEntries(BONDS.map((b) => [b.id, measure(b)])),
  krd10: FI.keyRateDurations(BOND.gov10.flows, SPOTS),
  krdStrip: FI.keyRateDurations(BOND.strip7.flows, SPOTS),
  mispriced: { fair: FI.priceFromSpots(MISPRICED.flows, SPOTS), quote: MISPRICED.quote, ytmAtQuote: FI.yieldOfFlows(MISPRICED.flows, MISPRICED.quote, 1), stripValues: MISPRICED.flows.map(({ t, cf }) => cf * DF[t - 1]) },
  // Brightcup's old bond between coupon dates (act/act and 30/360)
  old: {
    accrued: OLD.accrued, dirty: OLD.dirty, clean: OLD.clean, fraction: OLD.fraction, w: OLD.w, n: OLD.n,
    days: FI.actualDays(BRIGHTCUP_OLD.lastCoupon, SETTLE), periodDays: FI.actualDays(BRIGHTCUP_OLD.lastCoupon, BRIGHTCUP_OLD.nextCoupon),
    days360: FI.days360(BRIGHTCUP_OLD.lastCoupon, SETTLE), accrued360: OLD360.accrued, clean360: OLD360.clean, dirty360: OLD360.dirty,
    currentYield: FI.currentYield(BRIGHTCUP_OLD.couponRate, OLD.clean),
    ytmFeb2028: FI.bondYield({ face: 100, couponRate: F06_BRIGHTCUP_BOND.couponRate, years: F06_BRIGHTCUP_BOND.years, freq: 1 }, F06_BRIGHTCUP_BOND.price),
    spread: BRIGHTCUP_OLD.ytm - CURVE.par[4],
  },
  // Brightcup's new callable notes
  notes: {
    issuePrice: NOTES.issuePrice, ...notesAt(NOTES.issuePrice),
    currentYield: FI.currentYield(NOTES.couponRate, NOTES.issuePrice), effectiveAnnual: FI.effectiveAnnual(NOTES.reofferYield, NOTES.freq),
    spread: NOTES.reofferYield - CURVE.par[9], zSpread: FI.zSpread({ flows: NF, spots: SPOTS, price: NOTES.issuePrice }),
    straight: FI.flowMeasures(NF, NOTES.reofferYield, NOTES.freq),
    // Price to worst has a kink at the 6.25% coupon, 10 bp below the re-offer yield, so these figures depend on the
    // bump: ±10 bp never crosses it (7.34, +67), ±25 bp gives 6.99 and −210, ±50 bp (used here) 6.87 and −122. An
    // option-adjusted model gives a somewhat shorter duration and convexity only a little below zero; the
    // duration-and-convexity lesson says so.
    effDuration: FI.effectiveDuration((s) => ptw(NOTES.reofferYield + s), 0.0050),
    effConvexity: FI.effectiveConvexity((s) => ptw(NOTES.reofferYield + s), 0.0050),
    scenario: { yield: NOTES_SCENARIO.yield, price: scenPrice, straightPrice: FI.priceAtYield(NF, NOTES_SCENARIO.yield, NOTES.freq), ...notesAt(scenPrice), effDuration: FI.effectiveDuration((s) => ptw(NOTES_SCENARIO.yield + s), 0.0050), effConvexity: FI.effectiveConvexity((s) => ptw(NOTES_SCENARIO.yield + s), 0.0050) },
    cocPutGain: NOTES.changeOfControlPut - NOTES.issuePrice,
    proForma: {
      debtAfter: BRIGHTCUP.debtBefore + NOTES.amount - NOTES.useOfProceeds.repayRevolver,
      cashAfter: BRIGHTCUP.cashBefore + NOTES.useOfProceeds.storesAndPlant,
    },
  },
  // the FRN
  frn: { price: FI.frnPrice(FRN), coupon: FRN.benchmark + FRN.quotedMargin, ...FI.frnDurations(FRN), parIfDmEqualsQm: FI.frnPrice({ ...FRN, discountMargin: FRN.quotedMargin }) },
  // the linker and breakeven inflation
  linker: {
    indexRatio: linkerRatio, ...FI.linkerPrice({ realCoupon: LINKER.realCoupon, realYield: LINKER.realYield, years: LINKER.years, ratio: linkerRatio }),
    nominalYield: NOMINAL_MATCH.couponRate, breakeven: FI.breakevenInflation(NOMINAL_MATCH.couponRate, LINKER.realYield),
    cpiInflation: Object.keys(CPI).slice(1).map((y) => CPI[y] / CPI[String(+y - 1)] - 1),
    flowsAtBreakeven: null, flowsAtAna: null,
  },
  ana: { saved: ANA_DEPOSIT.saved, depositsLeft: 60 - ANA_DEPOSIT.depositsMade },
  // credit
  defaultTable: DEFAULT_TABLE,
  bbb: { cumulative: cumBBB, ...FI.marginalPD(cumBBB), hazard: hzBBB.piecewise, averageHazard: hzBBB.average },
  ccc: FI.marginalPD(DEFAULT_TABLE.CCC),
  spreadVsLoss: Object.fromEntries(RATINGS.map((r) => { const h = -Math.log(1 - DEFAULT_TABLE[r][4]) / 5, el = h * (1 - RECOVERY.seniorUnsecured.rate); return [r, { spread: SPREADS[r], hazard5: h, lossRate: el, ratio: SPREADS[r] / el }]; })),
  coastline: { rows: BOOKD.rows, ead: BOOKD.ead, el: BOOKD.el, elRate: BOOKD.elRate, lantern: FI.expectedLoss({ ead: LANTERN_LOAN.balance, pd: LANTERN_LOAN.pd, lgd: LANTERN_LOAN.lgd }), lanternUL: FI.unexpectedLoss({ ead: LANTERN_LOAN.balance, pd: LANTERN_LOAN.pd, lgd: LANTERN_LOAN.lgd }) },
  // the mortgage pool
  pool: {
    wal: { base: PT.base.wal, fast: PT.fast.wal, slow: PT.slow.wal },
    month1: { cpr: FI.psa({ speed: 100, month: 1, seasoning: POOL.seasoning }), smm: FI.smm(FI.psa({ speed: 100, month: 1, seasoning: POOL.seasoning })), ...PT.base.rows[0] },
    month1Fast: PT.fast.rows[0],
    plateauMonth: 30 - POOL.seasoning,
    principalYear1: { base: PT.base.rows.slice(0, 12).reduce((s, r) => s + r.principal, 0), fast: PT.fast.rows.slice(0, 12).reduce((s, r) => s + r.principal, 0), slow: PT.slow.rows.slice(0, 12).reduce((s, r) => s + r.principal, 0) },
    balanceAfter5: { base: PT.base.rows[59].end, fast: PT.fast.rows[59].end, slow: PT.slow.rows[59].end },
    sequential: { base: seq(PT.base.rows), fast: seq(PT.fast.rows), slow: seq(PT.slow.rows) },
    losses: Object.fromEntries(Object.entries(LOSS_SCENARIOS).map(([k, s]) => [k, FI.waterfall(s * POOL.balance, CREDIT_TRANCHES)])),
  },
  // a single-liability immunisation example for the lesson ($40,000 due in three years, with the 2- and 5-year bonds)
  immunise: immunise3,
};
DERIVED.linker.flowsAtBreakeven = FI.linkerFlows({ realCoupon: LINKER.realCoupon, ratios: ratios(linkerRatio, LINKER.years, DERIVED.linker.breakeven.exact) });
DERIVED.linker.flowsAtAna = FI.linkerFlows({ realCoupon: LINKER.realCoupon, ratios: ratios(linkerRatio, LINKER.years, ANA_DEPOSIT.inflation) });
DERIVED.notes.proForma.netDebtNow = DERIVED.notes.proForma.debtAfter - DERIVED.notes.proForma.cashAfter;
DERIVED.notes.proForma.netDebtSpent = DERIVED.notes.proForma.debtAfter - BRIGHTCUP.cashBefore;   // once the $150 million is spent
DERIVED.notes.proForma.leverageNow = DERIVED.notes.proForma.netDebtNow / BRIGHTCUP.ebitda2028;
DERIVED.notes.proForma.leverageSpent = DERIVED.notes.proForma.netDebtSpent / BRIGHTCUP.ebitda2028;
DERIVED.notes.proForma.leverageBefore = (BRIGHTCUP.debtBefore - BRIGHTCUP.cashBefore) / BRIGHTCUP.ebitda2028;
DERIVED.notes.proForma.headroom = NOTES.covenants.incurrence.max * BRIGHTCUP.ebitda2028 - DERIVED.notes.proForma.netDebtSpent;     // more net debt allowed
DERIVED.notes.proForma.ebitdaFloor = DERIVED.notes.proForma.netDebtSpent / NOTES.covenants.incurrence.max;                       // EBITDA at which the test bites
// riding the curve: a year's return on each government bond (bought today on SPOTS, sold in a year with one year less to
// run) if the curve is unchanged, and if it moves to LATER
DERIVED.ride = Object.fromEntries(BONDS.filter((b) => b.issuer === 'government').map((b) => {
  const rest = b.flows.filter((f) => f.t > 1).map((f) => ({ t: f.t - 1, cf: f.cf })), coupon = b.flows[0].cf;
  const ret = (sp) => (coupon + FI.priceFromSpots(rest, sp)) / b.price - 1;
  return [b.id, { unchanged: ret(SPOTS), later: ret(LATER.spots) }];
}));
// Brightcup's notes priced with BBB default risk (average 10-year hazard) and senior unsecured recovery, against the market
const hz10 = hzBBB.average[9];
DERIVED.notes.credit = {
  pd10: cumBBB[9], hazard: hz10, recovery: RECOVERY.seniorUnsecured.rate,
  model: FI.riskyBondPrice({ flows: NF, spots: SPOTS, hazard: hz10, recovery: RECOVERY.seniorUnsecured.rate }),
  spreadApprox: FI.creditSpreadApprox(hz10, 1 - RECOVERY.seniorUnsecured.rate).approx,
};
DERIVED.notes.credit.modelZ = FI.zSpread({ flows: NF, spots: SPOTS, price: DERIVED.notes.credit.model.price });
DERIVED.notes.credit.premium = DERIVED.notes.zSpread - DERIVED.notes.credit.modelZ;      // the part of the spread not explained by expected loss

// ================================================================ PROJECT ONLY: the Avery Trust (lessons must not use this)
/** Hollis Avery moves the $150,000 of bonds he held in a fund (F08 BOOK.bonds) into the Avery Trust (fictional), which
 *  must pay his granddaughter's university fees: $40,000 on 2 January of 2032, 2033, 2034 and 2035 (years 3–6). */
export const TRUST = {
  name: 'The Avery Trust', settlor: F05_HOLLIS.name, beneficiary: 'his granddaughter', funds: BOOK.bonds, fictional: true,
  liabilities: [3, 4, 5, 6].map((t) => ({ t, date: `${2029 + t}-01-02`, amount: 40_000 })),
};
/** Bonds offered to the trust (fictional government bonds, annual coupons; prices are market quotes on 2 January 2029,
 *  the spot-curve value rounded to the cent), plus Brightcup's new notes (NOTES). */
export const TRUST_BONDS = [
  { id: 't31', name: 'Government 4.00% 2031', couponRate: 0.0400, years: 2 },
  { id: 't32', name: 'Government 3.75% 2032', couponRate: 0.0375, years: 3 },
  { id: 't33', name: 'Government 4.50% 2033', couponRate: 0.0450, years: 4 },
  { id: 't34', name: 'Government 4.25% 2034', couponRate: 0.0425, years: 5 },
  { id: 't35', name: 'Government 5.00% 2035', couponRate: 0.0500, years: 6 },
  { id: 's35', name: 'Government strip 2035', couponRate: 0, years: 6 },
  { id: 't39', name: 'Government 4.75% 2039', couponRate: 0.0475, years: 10 },
].map((b) => { const f = flows(b.couponRate, 1, b.years); return { ...b, freq: 1, maturity: `${2029 + b.years}-01-02`, flows: f, price: round(FI.priceFromSpots(f, SPOTS), 2), fictional: true }; });
const TL_FLOWS = TRUST.liabilities.map((l) => ({ t: l.t, cf: l.amount }));
export const TRUST_DERIVED = {
  pv: FI.priceFromSpots(TL_FLOWS, SPOTS), ...(({ macaulay, duration, convexity }) => ({ macaulay, duration, convexity }))(FI.curveMeasures(TL_FLOWS, SPOTS)),
  // Coupon bonds only: the project's comparison case. project.js builds its keyed match from all of TRUST_BONDS (the
  // strip included), which is cheaper.
  cashFlowMatch: FI.cashFlowMatch({ liabilities: TRUST.liabilities, bonds: TRUST_BONDS.filter((b) => b.couponRate > 0) }),
  immunise: FI.immunise({ liabilities: TRUST.liabilities, bonds: [TRUST_BONDS.find((b) => b.id === 't31'), TRUST_BONDS.find((b) => b.id === 't39')], curve: SPOTS }),
};
TRUST_DERIVED.surplus = TRUST.funds - TRUST_DERIVED.pv;

// ================================================================ identities with earlier courses and internal consistency
const F08Z = F08_SWAP.zeros;
const ptBase = PT.base, seqBase = DERIVED.pool.sequential.base;
export const IDENTITIES = [
  // earlier courses
  ['F08: Hollis Avery’s $150,000 of bonds (BOOK.bonds) fund the Avery Trust', TRUST.funds === 150_000 && BOOK.bonds === 150_000 && TRUST.settlor === 'Hollis Avery'],
  ['F08: the 1- to 5-year spot rates are within 0.1 point of F08’s September 2028 zero curve (4.0% to 4.5%)', F08Z.every((z, i) => Math.abs(SPOTS[i] - z) <= 0.0010)],
  ['F05: Brightcup’s 5% bond at $96.20 with six years left yielded 5.77%', near(DERIVED.old.ytmFeb2028, 0.0577, 0.00005) && BRIGHTCUP_OLD.priceFeb2028 === 96.2 && F06_BRIGHTCUP_BOND.years === 6],
  ['F05/F06: the old bond’s six coupons are still to come on 2 January 2029 (2029–2034)', DERIVED.old.n === 6],
  ['F06: Brightcup had $630 million of debt and $40 million of cash before the notes', BRIGHTCUP.debtBefore === 630 && BRIGHTCUP.cashBefore === 40],
  ['F06/F08: Brightcup’s $630 million of debt is the old bond, F08’s $200 million swapped bank loan, the FRN and the revolver the notes repay', Object.values(BRIGHTCUP.debtMix).reduce((a, b) => a + b, 0) === BRIGHTCUP.debtBefore && BRIGHTCUP.debtMix.bankLoan === 200 && BRIGHTCUP.debtMix.frn === FRN.amount && BRIGHTCUP.debtMix.revolver === NOTES.useOfProceeds.repayRevolver],
  ['F07/F08: Lantern’s $80,000 loan at 7.5% over 60 months; balance after nine payments is F07’s schedule', LANTERN_LOAN.amount === 80_000 && F05_DEBT.termLoan.rate === 0.075 && near(LANTERN_LOAN.balance, termLoan(80_000).rows[8].end, 1e-9) && LANTERN_LOAN.balance < 80_000],
  ['F04/F06: Ana saves $914.19 a month for a $60,000 deposit in April 2032 and assumes 2.8% inflation', near(ANA_DEPOSIT.monthly, 914.19, 1e-9) && ANA_DEPOSIT.target === 60_000 && near(ANA_DEPOSIT.inflation, 0.028, 1e-12) && near(ANA_PLAN.inflation / 100, 0.028, 1e-12)],
  ['F04: Ana’s 60 deposits reach $60,000 (so 21 made, 39 to go)', near(ANA_DEPOSIT.monthly * ((1 + F04_RATE) ** 60 - 1) / F04_RATE, 60_000, 0.5)],
  // the curve
  ['every par bond prices at par on the bootstrapped spot curve', CURVE.par.every((c, i) => near(FI.priceFromSpots(flows(c, 1, i + 1), SPOTS), 100, 1e-10))],
  ['par yields recomputed from the spot rates are the typed par yields', DERIVED.parCheck.every((y, i) => near(y, CURVE.par[i], 1e-12))],
  ['forward rates compound back to the spot rates', FI.spotsFromForwards(FORWARDS).every((z, i) => near(z, SPOTS[i], 1e-13))],
  ['the curve slopes upward with no hump: par < spot < forward beyond year 1, and each rises with maturity', SPOTS.every((z, i) => !i || (z > SPOTS[i - 1] && FORWARDS[i] > FORWARDS[i - 1] && z > CURVE.par[i] && FORWARDS[i] > z))],
  ['about 4.0% at one year rising to about 4.8% at ten', CURVE.par[0] === 0.04 && near(CURVE.par[9], 0.048, 0.0005)],
  ['the later curve, the parallel shifts and the steepener stay upward sloping (the flattener inverts the long end slightly)', [LATER.spots, ...['parallelUp', 'parallelDown', 'steepener'].map((k) => SCENARIOS[k].spots)].every((sp) => sp.every((z, i) => !i || z > sp[i - 1]))],
  // bonds
  ['government bonds are fairly priced: each one’s yield lies between the par yields of its neighbours’ maturities or equals its own', BONDS.filter((b) => b.issuer === 'government' && b.couponRate > 0).every((b) => Math.abs(b.ytm - CURVE.par[b.years - 1]) < 0.0005)],
  ['corporate yields exceed the government par yield of the same maturity by their rating’s spread', BONDS.filter((b) => b.issuer !== 'government').every((b) => near(b.ytm - CURVE.par[b.years - 1], SPREADS[b.rating], 1e-15))],
  ['spreads widen as ratings fall', RATINGS.every((r, i) => !i || SPREADS[r] > SPREADS[RATINGS[i - 1]])],
  ['every rating’s spread exceeds its expected loss a year (5-year average hazard × senior unsecured LGD)', RATINGS.every((r) => DERIVED.spreadVsLoss[r].ratio > 1)],
  ['the mispriced bond is cheap against the curve by about $0.48', DERIVED.mispriced.fair - MISPRICED.quote > 0.4 && DERIVED.mispriced.fair - MISPRICED.quote < 0.6],
  ['the 7-year strip’s Macaulay duration is 7 years', near(DERIVED.bonds.strip7.macaulay, 7, 1e-12)],
  ['key-rate durations of the 10-year bond add up to its effective duration', Math.abs(DERIVED.krd10.total - DERIVED.bonds.gov10.curve.duration) < 1e-5],
  // Brightcup
  ['old bond: dirty − clean = accrued, and 30/360 counts 317 days against 322 actual', near(DERIVED.old.dirty - DERIVED.old.clean, DERIVED.old.accrued, 1e-12) && DERIVED.old.days360 === 317 && DERIVED.old.days === 322],
  ['notes: issued below par, so every call yields more than maturity and the yield to worst is the YTM', NOTES.issuePrice < 100 && DERIVED.notes.worst === 'maturity' && DERIVED.notes.calls.every((c) => c.ytc > DERIVED.notes.ytm)],
  ['notes: the YTM at the rounded issue price is the 6.35% re-offer yield to within half a basis point', near(DERIVED.notes.ytm, NOTES.reofferYield, 0.00005)],
  ['notes: if yields fall to 5.25% the worst case becomes the par call in year 8 and the price is capped below the straight bond’s', DERIVED.notes.scenario.worst === 8 && DERIVED.notes.scenario.price < DERIVED.notes.scenario.straightPrice && DERIVED.notes.scenario.ytw < DERIVED.notes.scenario.ytm],
  ['notes: effective duration is shorter when the call is in the money; convexity turns negative around the call region', DERIVED.notes.scenario.effDuration < DERIVED.notes.straight.modified && DERIVED.notes.effConvexity < 0],
  ['notes: call prices step down to par; the change-of-control put is at 101', NOTES.calls.every((c, i) => !i || c.price < NOTES.calls[i - 1].price) && NOTES.calls.at(-1).price === 100 && NOTES.changeOfControlPut === 101],
  ['notes: pro forma leverage stays under the 3.5× incurrence test before and after the cash is spent', DERIVED.notes.proForma.leverageNow < 3.5 && DERIVED.notes.proForma.leverageSpent < 3.5 && DERIVED.notes.proForma.headroom > 0],
  ['notes: the spread exceeds what BBB expected loss explains (a risk and liquidity premium remains)', DERIVED.notes.credit.premium > 0 && DERIVED.notes.credit.model.price > NOTES.issuePrice],
  ['FRN: priced below par because the market asks more than the quoted margin; at DM = QM it is at par', DERIVED.frn.price < 100 && near(DERIVED.frn.parIfDmEqualsQm, 100, 1e-10)],
  ['FRN: its rate duration is under one quarter (only the coupon already set is fixed); its spread duration is close to a 3-year fixed bond’s', DERIVED.frn.rate > 0.2 && DERIVED.frn.rate < 0.25 && DERIVED.frn.spread > 2.5],
  // inflation
  ['linker: index ratio 329.4 ÷ 300.0 = 1.098', near(DERIVED.linker.indexRatio, 1.098, 1e-12)],
  ['breakeven inflation is below Ana’s 2.8% assumption, so the linker wins if she is right', DERIVED.linker.breakeven.exact < ANA_DEPOSIT.inflation],
  ['at breakeven inflation the linker’s flows are worth the nominal bond’s (both valued at the nominal yield)', near(FI.priceAtYield(DERIVED.linker.flowsAtBreakeven.map((f) => ({ t: f.t, cf: f.cf })), NOMINAL_MATCH.couponRate, 1), DERIVED.linker.nominal, 1e-9)],
  // credit
  ['the default table rises with time and as ratings fall', RATINGS.every((r, i) => DEFAULT_TABLE[r].every((c, y) => (!y || c >= DEFAULT_TABLE[r][y - 1]) && (!i || c >= DEFAULT_TABLE[RATINGS[i - 1]][y])))],
  ['BBB marginal default probabilities rise with time; CCC’s fall (survivors improve)', DERIVED.bbb.unconditional.slice(1, 6).every((m, i) => m > DERIVED.bbb.unconditional[i]) && DERIVED.ccc.conditional.slice(1).every((m, i) => m < DERIVED.ccc.conditional[i])],
  ['migration matrix rows sum to 1', MIGRATION.every((row) => near(row.reduce((a, b) => a + b, 0), 1, 1e-12))],
  ['recovery falls with seniority', Object.values(RECOVERY).every((r, i, a) => !i || r.rate < a[i - 1].rate)],
  ['Coastline’s book: EL adds up; the café segment covers Lantern’s loan', near(DERIVED.coastline.el, COASTLINE_BOOK.reduce((s, x) => s + x.ead * x.pd * x.lgd, 0), 1e-6) && LANTERN_LOAN.balance < COASTLINE_BOOK[0].ead],
  // securitisation
  ['pass-through principal adds up to the pool balance at every speed', Object.values(PT).every((p) => near(p.totalPrincipal, POOL.balance, 1e-4))],
  ['contraction and extension: WAL at PSA 300 < PSA 100 < PSA 50', PT.fast.wal < PT.base.wal && PT.base.wal < PT.slow.wal],
  ['sequential tranches add up to the pool, and their principal to its principal each month', near(SEQUENTIAL.reduce((s, t) => s + t.size, 0), POOL.balance) && ptBase.rows.every((r, m) => near(seqBase.reduce((s, t) => s + t.principal[m], 0), r.principal, 1e-6))],
  ['credit tranches add up to the pool; tranche losses add up to the pool loss in every scenario', near(CREDIT_TRANCHES.reduce((s, t) => s + t.size, 0), POOL.balance) && Object.entries(DERIVED.pool.losses).every(([k, w]) => near(w.tranches.reduce((s, t) => s + t.loss, 0) + w.unabsorbed, LOSS_SCENARIOS[k] * POOL.balance, 1e-6))],
  ['the severe loss is larger than the equity tranche and reaches the mezzanine; the mild one does not', DERIVED.pool.losses.severe.tranches[2].lossShare === 1 && DERIVED.pool.losses.severe.tranches[1].loss > 0 && DERIVED.pool.losses.mild.tranches[1].loss === 0],
  // the lesson's single-liability immunisation
  ['lesson immunisation: PV and duration match the $40,000 liability and Redington’s convexity condition holds', near(DERIVED.immunise.portfolio.value, DERIVED.immunise.liability.price, 1e-9) && near(DERIVED.immunise.portfolio.duration, DERIVED.immunise.liability.duration, 1e-12) && DERIVED.immunise.redington],
  // the project
  ['project: the trust’s liabilities are worth comfortably less than its $150,000', TRUST_DERIVED.pv < 140_000 && TRUST_DERIVED.surplus > 10_000],
  ['project: cash-flow matching the trust costs less than $150,000', TRUST_DERIVED.cashFlowMatch.cost < TRUST.funds],
  ['project: offered government bonds are quoted at their spot-curve value to the cent', TRUST_BONDS.every((b) => Math.abs(b.price - FI.priceFromSpots(b.flows, SPOTS)) <= 0.005 + 1e-12)],
];
