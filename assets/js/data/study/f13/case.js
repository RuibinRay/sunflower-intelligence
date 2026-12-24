// case.js — the F13 Financial Markets, Institutions and Ethics story: the institutions around Lantern Coffee & Catering,
// March to June 2031. Coastline Bank loses deposits for a week after another bank fails; Breakwater Mutual pays a claim for
// a small fire in the roastery; Harbourline Roasters announces a contract and its share price reacts; Lantern orders
// espresso machines in euros; and an adviser recommends the wrong fund to Ana Lim. One source of truth for every figure
// F13's lessons, exercises, assessments and project use. Every person, business, bank, price, rate and rule in the 2031
// story is FICTIONAL and invented for teaching. The price series, claims, accounts and funds in data.js are SIMULATED, most
// from seeds that were searched for (tools/study/f13-data.py): a page that shows one must say so (DATA_NOTES has the words).
//
// THE 2031 RULE. Rates and limits in the story are fictional. Its capital rules are RULEBOOK, "a simple rulebook modelled on
// the US standardised approach in force in 2026", never "the 2031 US rules". Real rules and rates belong in lessons with
// their own date and source. Nothing here is investment, legal or accounting advice.
//
// Agrees with earlier courses (checked in IDENTITIES):
// - f00: Harbourline Roasters is a listed company with 18 million shares ($42.50 in 2026; no later course reprices it).
//   Coastline Bank is FDIC-insured and is NOT listed: it is privately held.
// - f04: Ana saves $914.19 a month at 3.6% toward a $60,000 deposit on a flat in April 2032.
// - f08: Officine Varese; EUR/USD 1.0800 in 2028; Coastline's 15-point margin on a forward. F08's forward compounds,
//   F13's uses simple interest (RATE_CONVENTION).
// - f09: Coastline's small-business book, $168 million on 2 January 2029.
// - f12: the roastery's $1,500 insurance and its $57,000 roaster.
//
// Lesson data and project data are kept apart: everything above the PROJECT ONLY line is for lessons, exercises and
// assessments. SANDERLING and PROJECT_DERIVED (Sanderling Bancorp, April 2031) are the project's; lessons must not use them.
import { HARBOURLINE_DAYS, CLAIM_POOLS, ACCOUNTS, ACCOUNT_COLUMNS, FUND_LUCK, SANDERLING_DAYS } from './data.js?v=52';
import { HARBOURLINE as F00_HARBOURLINE } from '../f00/case.js?v=52';
import { ANA_PLAN, DERIVED as F04D } from '../f04/case.js?v=52';
import { EURO as F08_EURO } from '../f08/case.js?v=52';
import { DERIVED as F09D } from '../f09/case.js?v=52';
import { STANDARDS as F12_STANDARDS, ROASTERY as F12_ROASTERY } from '../f12/case.js?v=52';
import * as N from '../../../core/institutions.js?v=52';

const near = (a, b, tol = 1e-9) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(b));
const sum = (a) => a.reduce((s, x) => s + x, 0);
const total = (o) => sum(Object.values(o));
const cents = (x) => Math.round(x * 100) / 100;
const avg = (a) => sum(a) / a.length;
/** Named rows from a data.js table. */
const table = (columns, rows) => rows.map((r) => Object.fromEntries(columns.map((c, i) => [c, r[i]])));

export const TIMELINE = {
  balanceSheet: '2030-12-31',
  gullRockFails: '2031-03-14', runWeek: ['2031-03-17', '2031-03-18', '2031-03-19', '2031-03-20', '2031-03-21'],
  windowLoan: '2031-03-18', windowRepaid: '2031-04-17', fire: '2031-04-10',
  book: '2031-05-05', news: '2031-05-06', order: '2031-05-30', recommendation: '2031-06-03', payment: '2031-11-28',
};
/** Everyone is fictional. Use names, or they/them if a pronoun is unavoidable. `capacity` is what a duty depends on: state
 *  it wherever an answer turns on it, and say whether a person is a CFA Institute member when a Standard is the ground. */
export const PEOPLE = {
  ana: { name: 'Ana Lim', role: 'founder and chief executive of Lantern' },
  merrin: { name: 'Sam Merrin', role: 'treasurer of Coastline Bank' },
  castellan: { name: 'Robin Castellan', role: 'registered representative of Lodestar Securities', cfaMember: false,
    capacity: 'an associated person of a broker-dealer, recommending securities to a retail customer in a brokerage account' },
  beaumont: { name: 'Jules Beaumont', role: 'retired; a retail customer of Lodestar Securities with a brokerage account' },
  alcott: { name: 'Wren Alcott', role: 'equity analyst', cfaMember: true, capacity: 'an analyst employed by an SEC-registered investment adviser, and a member of CFA Institute' },
};
export const ORGS = {
  bank: 'Coastline Bank', failedBank: 'Gull Rock Savings Bank', insurer: 'Breakwater Mutual', roaster: F00_HARBOURLINE.name,
  marketMaker: 'Oystercatcher Markets', grocer: 'Northline Grocers', fund: 'Curlew Capital', machines: 'Officine Varese',
  cups: 'Kanda Ceramics', broker: 'Lodestar Securities',
};
/** The words a page uses beside each simulated dataset. */
export const DATA_NOTES = {
  harbourline: 'Simulated data. We chose this simulated series because it shows the problem; it is an illustration, not evidence of how often it happens.',
  pools: 'Simulated data, from a sample chosen because it sits close to what the theory predicts. It illustrates the method; it is not evidence.',
  accounts: 'Simulated data, from a sample chosen because it shows the pattern clearly. It illustrates the method; the evidence is in the studies cited.',
  funds: 'Simulated data: 1,000 funds with no skill at all, by construction.',
};

// ================================================================ Coastline Bank ($ millions)
/** Coastline Bank, 31 December 2030, $ millions. Fictional, FDIC-insured, privately held. */
export const COASTLINE = {
  name: 'Coastline Bank', date: TIMELINE.balanceSheet, taxRate: 0.25,
  assets: { cash: 78, afs: 120, htm: 230, loans: 920, allowance: -12, other: 64 },
  liabilities: { insuredDeposits: 806, uninsuredDeposits: 398, advances: 60, subordinatedDebt: 16, other: 15 },
  equity: 105,                                            // after the 9 of unrealised loss (12 before tax) on available-for-sale bonds
  goodwill: 6,                                            // inside other assets
  loans: { mortgages: 204, smallBusiness: 186, commercialProperty: 290, consumer: 110, largerCompanies: 130 },
  deposits: { nonInterest: 294, savings: 720, certificates: 190 },
  /** Bonds, at cost and at fair value. Only 80 (68 at fair value) of the held-to-maturity agencies are pledged. */
  securities: {
    afs: { treasuries: { cost: 72, fair: 66 }, agencies: { cost: 60, fair: 54 } },
    htm: { treasuries: { cost: 50, fair: 44 }, agencies: { cost: 180, fair: 152 } },
    pledged: { cost: 80, fair: 68 },
  },
  income2030: {
    interestIncome: { reserves: 3.7, securities: 10.3, loans: 55.0 }, interestExpense: { deposits: 21.4, advances: 3.0, subordinatedDebt: 1.0 },
    provision: 2.6, fees: 9.4, costs: 34.8, average: { earningAssets: 1_315, assets: 1_380, equity: 102 },
  },
  creditLines: 90,                                        // promised to customers and unused
  repricing: { floatingLoans: 310, passThrough: 0.40 },   // what moves with market rates within a year
};
/** How uninsured amounts are counted in the story, as in 2026: per depositor, per bank, per ownership category. */
export const DEPOSIT_INSURANCE = { limit: 250_000, caterer: 410_000 };

/** The capital rules the story uses. Never "the 2031 US rules". */
export const RULEBOOK = {
  name: 'a simple rulebook modelled on the US standardised approach in force in 2026',
  weights: { cash: 0, treasuries: 0, agencies: 0.20, mortgages: 0.50, otherLoans: 1, other: 1 }, creditLineConversion: 0.40,
  allowanceCap: 0.0125,                                   // the allowance counts as tier 2 up to 1.25% of risk-weighted assets
  minimumCet1: 0.045, buffer: 0.025, line: 0.07,
  newLoan: { amount: 10, target: 0.105 },                 // $ millions; total capital Coastline wants to hold
  /** For a dated box beside the case. Educational, not legal advice. */
  dated: {
    asOf: '2026-12-22', agencies: 'Federal Reserve, FDIC and OCC', released: '2026-12-10', effective: '2028-01-01',
    note: 'The agencies say the rules implement the final components of the Basel III standards; “endgame” is a nickname that the release does not use. Banks with $100 billion or more in assets must reflect unrealised gains and losses on certain securities in their capital; law-firm summaries read this as bonds available for sale, not those held to maturity. Coastline, with $1.4 billion, would be far too small.',
  },
};
/** Liquidity coverage as a SELF-TEST: the real ratio applies to large banks, not to one of Coastline's size. Outflow rates
 *  are those of the US rule in force in 2026 (12 CFR 249.32), except that the self-test counts every maturing advance in full:
 *  the rule uses 25% for some secured funding from government-sponsored enterprises, § 249.32(j)(1)(iii). */
export const LIQUIDITY = {
  label: 'a self-test by Sam Merrin; the ratio applies to large banks', haircut: 0.15, inflows: 12,
  outflows: [
    { name: 'Insured, stable', amount: 620, rate: 0.03 }, { name: 'Insured, other', amount: 186, rate: 0.10 },
    { name: 'Uninsured, operating accounts', amount: 130, rate: 0.25 }, { name: 'Uninsured, retail and small business', amount: 108, rate: 0.10 },
    { name: 'Uninsured, other business', amount: 160, rate: 0.40 }, { name: 'Advances maturing', amount: 20, rate: 1 }, { name: 'Unused credit lines', amount: 90, rate: 0.10 },
  ],
};

/** What happened, 17–21 March 2031: net withdrawals by day, and the discount-window loan, $ millions. */
export const EPISODE = {
  cause: 'Gull Rock Savings Bank, in another state, failed on Friday 14 March 2031',
  days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'], flows: [21, 34, 18, 6, -5],
  loan: { dayIndex: 1, amount: 60, rate: 0.0475, days: 30 },
};
/** WHAT IF (it did not happen): uninsured depositors leave, there is no lender of last resort, and tax is ignored. */
export const RUN = {
  label: 'a what-if: no lender of last resort, tax ignored',
  withdrawals: { half: 200, liquid: 326, all: 398 }, discounts: [0.25, 0.50],
  window: { securities: 0.95, loans: 0.70 },              // what the discount window would advance, as shares of value
};

// ================================================================ monetary policy (fictional, spring 2031)
export const POLICY = {
  range: [0.0450, 0.0475], interestOnReserves: 0.0465, reverseRepo: 0.0450, discountRate: 0.0475, effective: 0.0458,
  inflation: 0.029, expectedInflation: 0.024, outputGap: 0.005,
  /** For taylor(), which works in percent. */
  taylor: { inflation: 2.9, gap: 0.5, neutral: { case: 1, original: 2, low: 0.5 }, downturn: { inflation: 2.3, gap: -1, neutral: 1 } },
  floorTrade: { amount: 50_000_000, dayCount: 360 }, bill: { face: 1_000, rates: [0.0450, 0.0475, 0.0500] },
  qe: 50,                                                 // $ millions of Treasuries bought from a Coastline customer
  creditLine: 30_000,                                     // a variable-rate line Lantern might take: $300 a year more per point
};

// ================================================================ insurance: Breakwater Mutual
export const BREAKWATER = {
  name: 'Breakwater Mutual', policy: { chance: 0.03, severity: 32_500, expenseRatio: 0.31, marginRatio: 0.04 },
  pools: [100, 400, 2_500, 10_000], correlation: 0.01, tail: 0.005,
  /** $ millions. */
  years: { 2029: { premiums: 48.0, losses: 31.2, expenses: 14.88, investment: 0 }, 2030: { premiums: 48.0, losses: 38.4, expenses: 14.88, investment: 3.6, note: 'a storm year' } },
  selection: { low: { expected: 500, willing: 750 }, high: { expected: 2_000, willing: 3_000 }, highShares: [0.25, 0.10] },
  prevention: { cost: 60, measure: 'a yearly flue clean', chanceAfter: 0.015, deductibles: [2_500, 5_000] },
};
/** Lantern's claim, April 2031. The ORDER is a term of THIS policy: other policies take the deductible off first (dossier
 *  IP-11), so state it on the page and in every exercise that uses it. */
export const CLAIM = {
  date: TIMELINE.fire, event: 'a chaff fire in the roastery', loss: 18_400,
  value: 75_000, valueBasis: 'the cost of replacing the contents, measured at the time of the loss',
  insured: 45_000, clause: 0.80, deductible: 2_500,
  order: ['loss × sum insured carried ÷ sum insured required, a ratio never above 1', 'subtract the deductible', 'pay no more than the sum insured'],
  orderText: 'Under Breakwater’s policy the loss is first multiplied by the insurance carried ÷ the insurance required (never more than 1), and the deductible is then subtracted; the payment cannot exceed the sum insured. Other policies subtract the deductible first.',
};

// ================================================================ Harbourline's shares, May 2031
export const HARBOURLINE31 = {
  name: F00_HARBOURLINE.name, shares: F00_HARBOURLINE.shares,               // million
  book: {
    date: TIMELINE.book, note: 'at the close',
    asks: [{ price: 58.26, size: 400 }, { price: 58.28, size: 600 }, { price: 58.31, size: 900 }, { price: 58.35, size: 1_500 }],
    bids: [{ price: 58.22, size: 500 }, { price: 58.19, size: 700 }, { price: 58.15, size: 800 }, { price: 58.10, size: 2_000 }],
  },
  orders: { small: 200, large: 1_500, limit: 58.28 }, midLater: 58.26,       // the mid five minutes after the large buy
  news: { date: TIMELINE.news, value: 54, probability: 0.40, what: 'a supply contract with Northline Grocers, announced before the open' },   // $ millions to shareholders
  study: { estimation: [-130, -11], windows: [[0, 0], [0, 1], [-10, -1], [1, 10], [-10, 10]] },
};
/** Harbourline's days as { date, day, market, stock, price }: SIMULATED returns, priced from $58.24 at the close of day −1. */
export const HARBOURLINE_SERIES = priced(HARBOURLINE_DAYS, 58.24);

/** Rows with closing prices, anchored at `anchor` on day −1 and rounded to a cent only for display. */
function priced(rows, anchor) {
  const at = rows.findIndex((r) => r[1] === -1), price = Array(rows.length).fill(anchor);
  for (let i = at + 1; i < rows.length; i++) price[i] = price[i - 1] * (1 + rows[i][3]);
  for (let i = at - 1; i >= 0; i--) price[i] = price[i + 1] / (1 + rows[i + 1][3]);
  return rows.map(([date, day, market, stock], i) => ({ date, day, market, stock, price: cents(price[i]) }));
}

export const CLEARING = {
  members: ['A', 'B', 'C', 'D'],
  owed: [[0, 90, 40, 10], [70, 0, 55, 30], [25, 60, 0, 45], [20, 15, 50, 0]],                      // $ millions; the row pays the column
  default: { loss: 34, layers: [{ name: 'the defaulter’s margin', amount: 22 }, { name: 'the defaulter’s share of the default fund', amount: 5 }, { name: 'the clearing house’s own money', amount: 3 }, { name: 'the other members’ default fund', amount: 40 }] },
};
export const LUCK = { funds: { n: 1_000, p: 0.5, years: 10 }, rules: { n: 20, p: 0.05, years: 1 } };

// ================================================================ behaviour and crises
/** Tversky and Kahneman's 1992 estimates (N.PT_1992): one small sample, not constants of nature. */
export const PROSPECT = {
  stake: 100, bet: { x: 1_000, p: 0.5 }, premium: 1_500, insurance: { x: -32_500, p: 0.03 }, longShot: 0.01,
  separate: [300, 200], disposition: 600,
};
export const CURLEW = { name: 'Curlew Capital', shares: 1_000, price: 50, value: 40, margin: 0.50, maintenance: 0.30, squeeze: [55, 58, 60], borrowFee: 0.12, years: 2 };
export const CRISIS = {
  house: { price: 300_000, fall: 0.08, down: [0.05, 0.20] },
  fund: { equity: 20, leverage: 5, shock: 0.05, impacts: [0.0005, 0.001, 0.002] },       // $ millions; the fall in price per $1 million sold
  bubble: { required: 0.08, crash: 0.10, years: 10 },
  banks: {
    capital: { A: 9, B: 6, C: 7, D: 14 }, extraForB: 2, lgd: 0.60, first: 'A',
    claims: [['B', 'A', 12], ['C', 'A', 8], ['D', 'A', 5], ['C', 'B', 5], ['D', 'B', 9], ['D', 'C', 7], ['B', 'C', 3]].map(([lender, borrower, amount]) => ({ lender, borrower, amount })),
  },
};

// ================================================================ currencies, 30 May 2031
export const RATE_CONVENTION = 'F13 uses simple interest for part of a year (1 + rate × T), as money markets do. F08 compounded, (1 + rate)^T; here that would give 1.1295 instead of 1.1297.';
export const FX = {
  date: TIMELINE.order, spot: { eurUsd: 1.12, usdJpy: 140 }, rates: { usd: 0.045, eur: 0.0275, jpy: 0.015 }, T: 0.5,
  quotes: { eurUsd: { bid: 1.1198, ask: 1.1202 }, usdJpy: { bid: 139.97, ask: 140.03 }, eurJpyOff: 157.55, eurJpyOffMid: 157.60, eurJpyFair: 156.80 },
  varese: { maker: ORGS.machines, amount: 42_000, what: 'espresso machines and grinders to lend to wholesale accounts', due: TIMELINE.payment, bankMargin: F08_EURO.bankSpread, later: [1.06, 1.12, 1.18], cardMarkup: 0.03 },
  kanda: { maker: ORGS.cups, amount: 2_100_000 },                                                   // yen, due with the machines
  tradedForward: 1.1310, carryLater: 130,
  ppp: { coffeeUsd: 4.60, coffeeEur: 3.40, spot2028: F08_EURO.spot, years: 3, usInflation: 0.029, euroInflation: 0.020, halfLife: 4 },
};

// ================================================================ regulation and conduct
export const RULES = {
  shifting: { assets: 100, rate: 0.02, safe: 102, risky: [{ p: 0.5, value: 112 }, { p: 0.5, value: 88 }], equity: [5, 20] },
  gullRock: { recovery: 540, secured: 40, insured: 380, uninsured: 180 },                          // $ millions
  capitalCost: { points: 0.01, costEquity: 0.11, costDebt: 0.05, taxRate: 0.25 },
  benefit: { crisisChanceCut: 0.004, crisisCost: 0.60, note: 'both are assumptions' },             // a year; share of GDP
};
/** US law and rules as in force in 2026, described for teaching: not legal advice. No key says anyone is guilty. */
export const CONDUCT = {
  notice: 'This page is educational. It is not investment or legal advice, and this site is not affiliated with CFA Institute.',
  regBI: {
    name: 'Regulation Best Interest', asOf: 2026, appliesTo: 'a broker-dealer or its associated person recommending a securities transaction or strategy to a retail customer',
    obligations: ['disclosure', 'care', 'conflict of interest', 'compliance'],
  },
  /** Castellan's recommendation to Ana. */
  recommendation: {
    date: TIMELINE.recommendation, firm: ORGS.broker, firmType: 'a broker-dealer', account: 'a brokerage account', customer: 'a retail customer', law: 'Regulation Best Interest, as in force in 2026',
    told: ['the money is for a deposit on a flat', 'it is needed in April 2032, 10 months away', 'Ana cannot replace it if it falls'],
    product: { kind: 'a share fund', load: 0.0575, paidTo: ORGS.broker }, badYear: 0.25, savedAt: '2031-05-31', deposits: 50,
    finding: 'fails the care obligation on the time horizon and need Ana stated, whatever the fund then does',
    alsoFails: 'an investment adviser’s fiduciary duty, had the relationship been an advisory one',
    notTheGround: 'The CFA Institute Standards are a professional code that binds members and candidates, not the law; Castellan is not a member.',
  },
  beaumont: { capacity: 'a retail customer with a brokerage account at Lodestar Securities, acting on a recommendation: Regulation Best Interest applies', amount: 40_000, gross: 0.06, years: 10, sold: { load: 0.0575, fee: 0.0085 }, index: { load: 0, fee: 0.0004 } },
  churning: { capacity: 'a retail customer’s brokerage account in which every trade was recommended by the representative', purchases: 420_000, average: 70_000, costs: 5_600 },
  frontRun: { capacity: 'a trader at a broker-dealer handling a customer’s order, who knows of it before the market does', own: 5_000, client: 80_000, ownGain: 0.18, clientCost: 0.06 },
  /** Wren Alcott hears something. Every element is a stated fact. */
  remark: {
    date: '2031-04-29', law: 'US law and the CFA Institute Standards as in force in 2026',
    source: 'a sales director at a packaging supplier to Harbourline, who learned it in confidence from Harbourline',
    said: 'Northline Grocers has agreed to a supply contract with Harbourline, to be announced the next week',
    material: 'the contract is worth about $3.00 a share', nonpublic: 'nothing has been announced', aware: 'Alcott knows it was told in confidence',
    trades: 'Alcott and the funds Alcott advises hold no Harbourline shares and have no trading plan in place',
    unknown: 'whether the sales director gains anything by telling, which US insider-trading law asks and Alcott cannot tell',
  },
};

// ================================================================ derived figures (computed with core/institutions.js)
const K = COASTLINE, INC = K.income2030;
const securityTotals = (side) => ({ cost: K.securities[side].treasuries.cost + K.securities[side].agencies.cost, fair: K.securities[side].treasuries.fair + K.securities[side].agencies.fair });
const AFS = securityTotals('afs'), HTM = securityTotals('htm');
const afsLoss = AFS.cost - AFS.fair, htmLoss = HTM.cost - HTM.fair;
const freeHtm = { cost: HTM.cost - K.securities.pledged.cost, fair: HTM.fair - K.securities.pledged.fair };
const deposits = K.liabilities.insuredDeposits + K.liabilities.uninsuredDeposits;
const assets = total(K.assets);
const income = N.bankIncome({ interestIncome: total(INC.interestIncome), interestExpense: total(INC.interestExpense), provision: INC.provision, fees: INC.fees, costs: INC.costs, taxRate: K.taxRate, ...INC.average });

const w = RULEBOOK.weights;
const rwa = N.rwa([
  { name: 'Reserves and cash', amount: K.assets.cash, weight: w.cash },
  { name: 'Treasuries (at cost)', amount: K.securities.afs.treasuries.cost + K.securities.htm.treasuries.cost, weight: w.treasuries },
  { name: 'Agency securities (at cost)', amount: K.securities.afs.agencies.cost + K.securities.htm.agencies.cost, weight: w.agencies },
  { name: 'Mortgages', amount: K.loans.mortgages, weight: w.mortgages },
  { name: 'Other loans', amount: total(K.loans) - K.loans.mortgages, weight: w.otherLoans },
  { name: 'Other assets, less goodwill', amount: K.assets.other - K.goodwill, weight: w.other },
  { name: 'Unused credit lines', amount: K.creditLines, weight: 1, conversion: RULEBOOK.creditLineConversion },
]);
const allowanceCounted = Math.min(-K.assets.allowance, RULEBOOK.allowanceCap * rwa.total);
const capital = N.capitalRatios({ equity: K.equity, unrealisedLoss: afsLoss * (1 - K.taxRate), goodwill: K.goodwill, tier2: K.liabilities.subordinatedDebt + allowanceCounted, rwa: rwa.total, assets, htmLoss, taxRate: K.taxRate });

const s = K.securities, free = { treasuries: s.afs.treasuries.fair + s.htm.treasuries.fair, agencies: s.afs.agencies.fair + s.htm.agencies.fair - s.pledged.fair };
const lcr = N.lcr({ level1: K.assets.cash + free.treasuries, level2a: free.agencies, haircut: LIQUIDITY.haircut, outflows: LIQUIDITY.outflows, inflows: LIQUIDITY.inflows });

/** The assets a run uses before any loan is sold. The available-for-sale loss is already in equity, so selling realises none. */
export const LIQUID_LAYERS = [
  { name: 'reserves', cash: K.assets.cash, loss: 0 }, { name: 'available-for-sale bonds', cash: AFS.fair, loss: 0 },
  { name: 'free held-to-maturity bonds', cash: freeHtm.fair, loss: freeHtm.cost - freeHtm.fair },
];
/** Coastline's what-if run at any withdrawals ($ millions) and loan discount: the run explorer uses this. */
export const runOutcome = (withdrawals, discount) => N.fireSale({ withdrawals, layers: LIQUID_LAYERS, discount, loans: K.assets.loans, equity: K.equity, unrealised: htmLoss });
const liquid = sum(LIQUID_LAYERS.map((l) => l.cash)), markedEquity = K.equity - htmLoss, needAll = RUN.withdrawals.all - liquid;
const windowCapacity = N.borrowingCapacity([{ value: AFS.fair + freeHtm.fair, advance: RUN.window.securities }, { value: K.assets.loans, advance: RUN.window.loans }]);

const taylorAt = (neutral) => N.taylor({ inflation: POLICY.taylor.inflation, gap: POLICY.taylor.gap, neutral });
const midpoint = avg(POLICY.range);
const repricingAssets = K.assets.cash + K.repricing.floatingLoans;
const rateRise = N.incomeGap({ assets: repricingAssets, liabilities: [{ name: 'savings and money market', amount: K.deposits.savings, beta: K.repricing.passThrough }, { name: 'certificates', amount: K.deposits.certificates, beta: 1 }, { name: 'advances', amount: K.liabilities.advances, beta: 1 }], change: 0.01 });

const B = BREAKWATER, one = N.poolStats({ p: B.policy.chance, severity: B.policy.severity });
const premium = N.grossPremium({ expected: one.expected, expenseRatio: B.policy.expenseRatio, marginRatio: B.policy.marginRatio });
const pool = (n, rho = 0, severityCv = 0) => { const p = N.poolStats({ p: B.policy.chance, severity: B.policy.severity, n, rho, severityCv }); return { n, sd: p.sdMean, capital: N.poolCapital({ sdMean: p.sdMean, tail: B.tail }) }; };
const selectionAt = (share) => N.poolSpiral({ groups: [{ name: 'low', share: 1 - share, ...B.selection.low }, { name: 'high', share, ...B.selection.high }] });
const claimOf = (insured) => N.claimPayment({ loss: CLAIM.loss, deductible: CLAIM.deductible, value: CLAIM.value, insured, clause: CLAIM.clause });

const H = HARBOURLINE31, mid = (H.book.asks[0].price + H.book.bids[0].price) / 2;
const buy = (size, limit = null) => N.walkBook({ levels: H.book.asks, size, mid, limit });
const bigBuy = buy(H.orders.large);
/** Harbourline's event study under a benchmark, 'adjusted' (stock − market) or 'market' (the fitted market model). */
export const harbourlineStudy = (model, windows = H.study.windows) => N.eventStudy({ days: HARBOURLINE_DAYS.map((r) => r[1]), market: HARBOURLINE_DAYS.map((r) => r[2]), stock: HARBOURLINE_DAYS.map((r) => r[3]), estimation: H.study.estimation, windows, model });
const studies = { adjusted: harbourlineStudy('adjusted'), market: harbourlineStudy('market') };
const day0 = HARBOURLINE_SERIES.find((r) => r.day === 0);

const PT = N.PT_1992, v = N.ptValue;
const cePlus = N.certaintyEquivalent(N.ptProspect([PROSPECT.bet])), ceMinus = N.certaintyEquivalent(N.ptProspect([{ x: -PROSPECT.bet.x, p: PROSPECT.bet.p }]));
const short = N.shortSqueeze(CURLEW);

/** The accounts as objects, with their fifth by turnover (0 = trades least). SIMULATED. */
export const ACCOUNT_ROWS = (() => {
  const rows = table(ACCOUNT_COLUMNS, ACCOUNTS), order = rows.map((r, i) => i).sort((a, b) => rows[a].turnover - rows[b].turnover || a - b), size = rows.length / 5;
  order.forEach((i, rank) => { rows[i].fifth = Math.floor(rank / size); });
  return rows;
})();
const fifths = [0, 1, 2, 3, 4].map((q) => { const r = ACCOUNT_ROWS.filter((x) => x.fifth === q); return { turnover: avg(r.map((x) => x.turnover)), gross: avg(r.map((x) => x.gross)), net: avg(r.map((x) => x.net)) }; });

const houseAt = (down) => { const { price, fall } = CRISIS.house, equity = price * down, after = price * (1 - fall) - price * (1 - down); return { down, equity, after, change: after / equity - 1 }; };
const fundAt = (impact) => N.deleverage({ ...CRISIS.fund, impact });
const cascadeWith = (extra) => N.cascade({ ...CRISIS.banks, capital: { ...CRISIS.banks.capital, B: CRISIS.banks.capital.B + extra } });

const { spot, rates, T } = FX, V = FX.varese;
const fwd = {
  eurUsd: N.forwardFx({ spot: spot.eurUsd, rQuote: rates.usd, rBase: rates.eur, T }), usdJpy: N.forwardFx({ spot: spot.usdJpy, rQuote: rates.jpy, rBase: rates.usd, T, pip: 0.01 }),
  eurJpy: N.forwardFx({ spot: spot.eurUsd * spot.usdJpy, rQuote: rates.jpy, rBase: rates.eur, T, pip: 0.01 }), eurUsdYear: N.forwardFx({ spot: spot.eurUsd, rQuote: rates.usd, rBase: rates.eur, T: 1 }),
};
const quoted = (x) => Math.round(x * 1e4) / 1e4;                                                     // forwards are quoted to four decimals
const bankForward = quoted(quoted(fwd.eurUsd.forward) + V.bankMargin), forwardCost = V.amount * bankForward;
const eurosNow = V.amount / (1 + rates.eur * T), dollarsNow = eurosNow * spot.eurUsd;
const loop = (bid, buyEuro, buyDollar) => N.triangular({ start: 1_000_000, legs: [{ rate: buyEuro, op: '÷' }, { rate: bid, op: '×' }, { rate: buyDollar, op: '÷' }] });
const Q = FX.quotes, P = FX.ppp;
const relative = N.relativePpp({ spot0: P.spot2028, homeInflation: P.usInflation, foreignInflation: P.euroInflation, years: P.years });

const C = CONDUCT, monthly = ANA_PLAN.saving.rate / 100 / 12;
const anaSaved = F04D.monthlySavingForDeposit * ((1 + monthly) ** C.recommendation.deposits - 1) / monthly;
const keeps = ({ load, fee }) => N.feeDrag({ amount: C.beaumont.amount * (1 - load), years: C.beaumont.years, r: C.beaumont.gross, fee }).net;
const soldFund = keeps(C.beaumont.sold), indexFund = keeps(C.beaumont.index);

/** Every figure a lesson quotes. $ millions for banks and insurers; dollars for Lantern and people; decimals for rates. */
export const DERIVED = {
  bank: {
    assets, deposits, income, assetYield: total(INC.interestIncome) / INC.average.earningAssets, uninsuredShare: K.liabilities.uninsuredDeposits / deposits, equityRatio: K.equity / assets,
    afsLoss, afsLossAfterTax: afsLoss * (1 - K.taxRate), htmLoss, catererExposed: DEPOSIT_INSURANCE.caterer - DEPOSIT_INSURANCE.limit,
  },
  capital: {
    rwa, allowanceCounted, ...capital, headroom: N.lossHeadroom({ cet1: capital.cet1, rwa: rwa.total, floor: RULEBOOK.line, taxRate: K.taxRate }),
    headroomShareOfLoans: N.lossHeadroom({ cet1: capital.cet1, rwa: rwa.total, floor: RULEBOOK.line, taxRate: K.taxRate }).preTaxLoss / K.assets.loans,
    newBusinessLoan: RULEBOOK.newLoan.amount * w.otherLoans * RULEBOOK.newLoan.target, newMortgage: RULEBOOK.newLoan.amount * w.mortgages * RULEBOOK.newLoan.target,
  },
  liquidity: { ...lcr, free, coversUninsured: lcr.hqla / K.liabilities.uninsuredDeposits },
  episode: {
    withLoan: N.runPath({ reserves: K.assets.cash, flows: EPISODE.flows, borrow: { [EPISODE.loan.dayIndex]: EPISODE.loan.amount } }), without: N.runPath({ reserves: K.assets.cash, flows: EPISODE.flows }),
    shareOfUninsured: sum(EPISODE.flows) / K.liabilities.uninsuredDeposits, shareOfDeposits: sum(EPISODE.flows) / deposits,
    loanCost: EPISODE.loan.amount * 1e6 * EPISODE.loan.rate * EPISODE.loan.days / 360,
  },
  run: {
    liquid, markedEquity, needAll, table: Object.values(RUN.withdrawals).map((W) => ({ withdrawals: W, at: RUN.discounts.map((d) => runOutcome(W, d)) })),
    breakingDiscount: N.breakingDiscount({ need: needAll, equity: markedEquity }), breakingRun: RUN.discounts.map((d) => N.breakingRun({ liquid, equity: markedEquity, discount: d })),
    windowCapacity, windowWithReserves: windowCapacity + K.assets.cash, windowCover: (windowCapacity + K.assets.cash) / K.liabilities.uninsuredDeposits,
  },
  policy: {
    midpoint, floorTrade: POLICY.floorTrade.amount * (POLICY.interestOnReserves - POLICY.effective) / POLICY.floorTrade.dayCount, bills: POLICY.bill.rates.map((rate) => N.billPrice({ face: POLICY.bill.face, rate })),
    taylor: { case: taylorAt(1), original: taylorAt(2), low: taylorAt(0.5), downturn: N.taylor(POLICY.taylor.downturn), perInflationPoint: N.taylor({ inflation: 3, neutral: 1 }) - N.taylor({ inflation: 2, neutral: 1 }) },
    real: N.realRate({ nominal: midpoint, inflation: POLICY.inflation }), realExpected: N.realRate({ nominal: midpoint, inflation: POLICY.expectedInflation }),
    rateRise: { assets: repricingAssets, ...rateRise, shareOfNii: -rateRise.change / income.nii }, leverageAfterQe: capital.tier1 / (assets + POLICY.qe), creditLinePerPoint: POLICY.creditLine * 0.01,
  },
  insurance: {
    one, premium, premiumParts: { losses: one.expected, expenses: premium * B.policy.expenseRatio, margin: premium * B.policy.marginRatio },
    pools: B.pools.map((n) => pool(n)), correlated: B.pools.map((n) => pool(n, B.correlation)),
    years: Object.fromEntries(Object.entries(B.years).map(([y, x]) => [y, N.combinedRatio(x)])),
    claim: claimOf(CLAIM.insured), claimIfInsuredToValue: claimOf(CLAIM.clause * CLAIM.value),
    selection: Object.fromEntries(B.selection.highShares.map((x) => [x, selectionAt(x)])), selectionBreak: (B.selection.low.willing - B.selection.low.expected) / (B.selection.high.expected - B.selection.low.expected),
    prevention: B.prevention.deductibles.map((deductible) => N.preventionGain({ dp: B.policy.chance - B.prevention.chanceAfter, severity: B.policy.severity, deductible, cost: B.prevention.cost })),
  },
  book: {
    mid, quoted: H.book.asks[0].price - H.book.bids[0].price, small: buy(H.orders.small), large: bigBuy, sell: N.walkBook({ levels: H.book.bids, size: H.orders.large, mid, side: 'sell' }),
    limit: buy(H.orders.large, H.orders.limit), parts: N.spreadParts({ price: bigBuy.average, mid, midLater: H.midLater }), netting: N.netting(CLEARING.owed), waterfall: N.waterfall(CLEARING.default),
  },
  news: { ...N.newsMove({ value: H.news.value, shares: H.shares, probability: H.news.probability }), predicted: N.newsMove({ value: H.news.value, shares: H.shares, probability: H.news.probability }).move / mid, studies, day0: { ...day0, abnormal: day0.stock - day0.market, dollars: (day0.stock - day0.market) * mid } },
  luck: { funds: N.luck(LUCK.funds), rules: N.luck(LUCK.rules), stayedTop: FUND_LUCK.transition[0][0] / 200, beatNine: FUND_LUCK.yearsBeaten[9] },
  prospect: {
    gain: v(PROSPECT.stake), loss: v(-PROSPECT.stake), winNeeded: PROSPECT.stake * PT.lambda ** (1 / PT.alpha),
    winNeededWeighted: PROSPECT.stake * (PT.lambda * N.ptWeight(0.5, PT.gammaLoss) / N.ptWeight(0.5, PT.gammaGain)) ** (1 / PT.alpha), certainGain: cePlus, certainLoss: ceMinus,
    weights: { longShot: N.ptWeight(PROSPECT.longShot, PT.gammaGain), fire: N.ptWeight(PROSPECT.insurance.p, PT.gammaLoss) }, insuranceWorth: -N.certaintyEquivalent(N.ptProspect([PROSPECT.insurance])),
    accounting: { gainsApart: sum(PROSPECT.separate.map((x) => v(x))), gainsTogether: v(sum(PROSPECT.separate)), lossesApart: sum(PROSPECT.separate.map((x) => v(-x))), lossesTogether: v(-sum(PROSPECT.separate)) },
    disposition: { sellGain: v(PROSPECT.disposition), holdGain: 0.5 * v(2 * PROSPECT.disposition), sellLoss: v(-PROSPECT.disposition), holdLoss: 0.5 * v(-2 * PROSPECT.disposition) },
  },
  accounts: { ...N.disposition(ACCOUNT_ROWS), fifths },
  curlew: { cash: short.cash, callPrice: short.callPrice, equity: CURLEW.squeeze.map((p) => ({ price: p, equity: short.equityAt(p), ratio: short.ratioAt(p) })), right: short.equityAt(CURLEW.value), prize: CURLEW.shares * (CURLEW.price - CURLEW.value), fee: CURLEW.shares * CURLEW.price * CURLEW.borrowFee * CURLEW.years },
  crisis: {
    house: CRISIS.house.down.map(houseAt), fund: CRISIS.fund.impacts.map(fundAt), bubble: N.bubbleGrowth(CRISIS.bubble), bubbleSurvives: (1 - CRISIS.bubble.crash) ** CRISIS.bubble.years,
    cascade: cascadeWith(0), cascadeProtected: cascadeWith(CRISIS.banks.extraForB),
  },
  fx: {
    eurJpy: N.crossRate(spot.eurUsd, spot.usdJpy), impliedCross: N.impliedCross({ ab: Q.eurUsd, bc: Q.usdJpy }), forwards: fwd,
    arbitrage: loop(Q.eurJpyOff, Q.eurUsd.ask, Q.usdJpy.ask), arbitrageAtMids: loop(Q.eurJpyOffMid, spot.eurUsd, spot.usdJpy), noArbitrage: loop(Q.eurJpyFair, Q.eurUsd.ask, Q.usdJpy.ask),
    varese: { atSpot: V.amount * spot.eurUsd, later: V.later.map((x) => ({ spot: x, cost: V.amount * x })), bankForward, forwardCost, eurosNow, dollarsNow, moneyMarketCost: dollarsNow * (1 + rates.usd * T), bankFee: forwardCost - dollarsNow * (1 + rates.usd * T), card: V.amount * spot.eurUsd * V.cardMarkup },
    kanda: { atSpot: FX.kanda.amount / spot.usdJpy, atForward: FX.kanda.amount / fwd.usdJpy.forward },
  },
  parity: {
    impliedDollarRate: N.impliedRate({ spot: spot.eurUsd, forward: FX.tradedForward, rBase: rates.eur, T }), basis: N.basis({ spot: spot.eurUsd, forward: FX.tradedForward, rQuote: rates.usd, rBase: rates.eur, T }),
    uipYen: N.uipSpot({ spot: spot.usdJpy, rQuote: rates.jpy, rBase: rates.usd, T: 1 }), carry: [spot.usdJpy, FX.carryLater].map((later) => N.carryReturn({ spot: spot.usdJpy, later, rBorrow: rates.jpy, rLend: rates.usd })),
    coffee: N.absolutePpp({ homePrice: P.coffeeUsd, foreignPrice: P.coffeeEur, spot: spot.eurUsd }), relative, aboveRelative: spot.eurUsd / relative - 1,
    real: N.realFx({ nominal: spot.eurUsd / P.spot2028, homePrice: (1 + P.usInflation) ** P.years, foreignPrice: (1 + P.euroInflation) ** P.years }), gapClosesPerYear: N.halfLife(P.halfLife),
  },
  regulation: {
    shifting: RULES.shifting.equity.map((equity) => ({ equity, ...N.riskShift({ ...RULES.shifting, equity }) })), gullRock: N.resolution(RULES.gullRock), capitalCost: N.capitalCost(RULES.capitalCost), benefit: RULES.benefit.crisisChanceCut * RULES.benefit.crisisCost,
  },
  conduct: {
    anaSaved, load: anaSaved * C.recommendation.product.load, afterBadYear: anaSaved * (1 - C.recommendation.badYear),
    beaumont: { charge: C.beaumont.amount * C.beaumont.sold.load, sold: soldFund, index: indexFund, difference: indexFund - soldFund },
    churning: { turnover: C.churning.purchases / C.churning.average, breakEven: C.churning.costs / C.churning.average }, frontRun: { gain: C.frontRun.own * C.frontRun.ownGain, clientLoses: C.frontRun.client * C.frontRun.clientCost },
  },
  /** What the claim pools show: the sd of each column over the 40 simulated years, beside the theory. Loss sizes vary here
   *  (sd half the mean), so one policy's sd is $6,218, not the $5,544 of a fixed-size loss. */
  pools: Object.fromEntries(['independent', 'shared'].map((kind) => [kind, CLAIM_POOLS.sizes.map((n) => ({ n, sd: N.sd(CLAIM_POOLS[kind][n]) }))])),
};
const D = DERIVED;
/** One policy's sd with random loss sizes, as in CLAIM_POOLS. */
export const POOL_SD_ONE = N.poolStats({ p: B.policy.chance, severity: B.policy.severity, severityCv: 0.5 }).sdOne;

const weekday = (iso) => { const d = new Date(`${iso}T12:00:00Z`).getUTCDay(); return d > 0 && d < 6; };
const dates = (o) => Object.values(o).flatMap((x) => (typeof x === 'string' ? [x] : Array.isArray(x) ? x : [])).filter((x) => /^\d{4}-\d\d-\d\d$/.test(x));

/** [what must hold, does it?]: checked by tests/f13.test.mjs. */
export const IDENTITIES = [
  // ---- continuity
  ['F00: Harbourline has 18 million shares', H.shares === 18 && H.name === F00_HARBOURLINE.name],
  ['F04: 50 of Ana’s 60 deposits, with interest, come to about $49,236; 60 reach $60,000', near(anaSaved, 49_236, 1e-4) && near(F04D.monthlySavingForDeposit * ((1 + monthly) ** 60 - 1) / monthly, 60_000)],
  ['F08: the euro was 1.0800 in 2028 and Coastline adds 15 points to a forward', P.spot2028 === 1.08 && V.bankMargin === 0.0015 && F08_EURO.maker.startsWith(V.maker)],
  ['F09: Coastline’s small-business book has grown from $168 million', near(F09D.coastline.ead, 168e6) && K.loans.smallBusiness > 168],
  ['F12: the roastery’s insurance costs $1,500, and the contents are worth more than its roaster', near(premium, F12_STANDARDS.foh.insurance) && PROSPECT.premium === F12_STANDARDS.foh.insurance && CLAIM.value > F12_ROASTERY.cost],
  // ---- Coastline
  ['Coastline’s balance sheet balances at 1,400', assets === 1_400 && total(K.liabilities) + K.equity === 1_400],
  ['loans, deposits and securities sum to the balance sheet', total(K.loans) === K.assets.loans && total(K.deposits) === deposits && AFS.fair === K.assets.afs && HTM.cost === K.assets.htm],
  ['the liquidity test splits the same deposits: 806 insured, 398 uninsured', LIQUIDITY.outflows[0].amount + LIQUIDITY.outflows[1].amount === 806 && sum(LIQUIDITY.outflows.slice(2, 5).map((x) => x.amount)) === 398 && LIQUIDITY.outflows.at(-1).amount === K.creditLines],
  ['the available-for-sale loss inside equity is 9 after tax', D.bank.afsLossAfterTax === 9],
  ['the allowance is within its tier 2 cap', -K.assets.allowance <= RULEBOOK.allowanceCap * rwa.total + 1e-9],
  ['minimum + buffer = 7%, and marked CET1 stays above it', near(RULEBOOK.minimumCet1 + RULEBOOK.buffer, RULEBOOK.line) && capital.markedRatio > RULEBOOK.line && capital.markedRatio < capital.cet1Ratio],
  ['with the loan, reserves never run out; without it they do, on Thursday', D.episode.withLoan.short === null && D.episode.without.short === 3],
  ['the first 326 of withdrawals need no loan sale', liquid === 326 && RUN.withdrawals.liquid === liquid && RUN.withdrawals.all === K.liabilities.uninsuredDeposits],
  ['at the breaking discount nothing is left', near(runOutcome(RUN.withdrawals.all, D.run.breakingDiscount).markedEquity, 0, 1e-9)],
  ['the window could lend more than every uninsured deposit', windowCapacity > K.liabilities.uninsuredDeposits],
  // ---- policy
  ['the policy rates are in order: reverse repo ≤ effective ≤ interest on reserves ≤ discount rate', POLICY.reverseRepo <= POLICY.effective && POLICY.effective <= POLICY.interestOnReserves && POLICY.interestOnReserves <= POLICY.discountRate],
  ['the effective rate and the Taylor rule with a neutral rate of 1% lie in the target range', POLICY.effective >= POLICY.range[0] && POLICY.effective <= POLICY.range[1] && D.policy.taylor.case / 100 >= POLICY.range[0] && D.policy.taylor.case / 100 <= POLICY.range[1]],
  ['the discount-window loan is at the discount rate', EPISODE.loan.rate === POLICY.discountRate],
  ['Taylor’s percents match the policy decimals', near(POLICY.taylor.inflation / 100, POLICY.inflation) && near(POLICY.taylor.gap / 100, POLICY.outputGap)],
  // ---- insurance
  ['premium = losses + expenses + margin', near(total(D.insurance.premiumParts), premium)],
  ['the claim follows the policy’s order: scale first, then the deductible', near(D.insurance.claim.payment, CLAIM.loss * CLAIM.insured / (CLAIM.clause * CLAIM.value) - CLAIM.deductible)],
  ['payment + Lantern’s share = the loss', near(D.insurance.claim.payment + D.insurance.claim.borne, CLAIM.loss)],
  ['adverse selection: the pool breaks at 25% high risks and holds at 10%', D.insurance.selection[0.25].members.join() === 'high' && D.insurance.selection[0.10].members.length === 2],
  // ---- markets
  ['order book: prices worsen level by level and the best bid is below the best ask', H.book.asks.every((l, i, a) => !i || l.price > a[i - 1].price) && H.book.bids.every((l, i, a) => !i || l.price < a[i - 1].price) && H.book.bids[0].price < H.book.asks[0].price],
  ['the book’s mid is the close of day −1', near(mid, HARBOURLINE_SERIES.find((r) => r.day === -1).price)],
  ['effective spread = price impact + realised spread', near(D.book.parts.effective, D.book.parts.impact + D.book.parts.realised)],
  ['net positions sum to zero, and netting shrinks the payments', near(sum(D.book.netting.net), 0) && D.book.netting.multilateral < D.book.netting.bilateral && D.book.netting.bilateral < D.book.netting.gross],
  ['the news is worth $3.00 a share', near(D.news.full, 3)],
  ['day 0 of the simulated series is 6 May 2031, and the book is the day before', HARBOURLINE_SERIES[130].date === TIMELINE.news && HARBOURLINE_SERIES[129].date === TIMELINE.book],
  ['the 21-day verdict depends on the benchmark: t below 2 against the market, above 2 against the market model', studies.adjusted.windows.at(-1).t < 1.96 && studies.market.windows.at(-1).t > 1.96],
  ['240 accounts, 48 in each fifth; net returns fall fifth by fifth', ACCOUNT_ROWS.length === 240 && fifths.every((x, i) => !i || x.net < fifths[i - 1].net)],
  ['a protected bank B stops the chain', D.crisis.cascade.failed.join() === 'A,B,C' && D.crisis.cascadeProtected.failed.join() === 'A'],
  // ---- currencies
  ['cross rates agree at spot and forward', near(D.fx.eurJpy, FX.quotes.eurJpyFair) && near(fwd.eurUsd.forward * fwd.usdJpy.forward, fwd.eurJpy.forward)],
  ['the fair euro–yen price lies inside the band and gives no profit', D.fx.impliedCross.bid < Q.eurJpyFair && Q.eurJpyFair < D.fx.impliedCross.ask && D.fx.noArbitrage.profit < 0 && D.fx.arbitrage.profit > 0],
  ['the money-market route costs the parity forward; the bank’s margin is the rest', near(D.fx.varese.moneyMarketCost, V.amount * fwd.eurUsd.forward)],
  ['the real exchange rate moves by the gap to relative parity', near(D.parity.real - 1, D.parity.aboveRelative)],
  // ---- regulation and conduct
  ['owners of a thin bank prefer the bet that loses value; owners with capital don’t', D.regulation.shifting[0].ownersRisky > D.regulation.shifting[0].ownersSafe && D.regulation.shifting[1].ownersRisky < D.regulation.shifting[1].ownersSafe && D.regulation.shifting[0].riskyMean < RULES.shifting.safe],
  ['Regulation Best Interest has four obligations, and Castellan acts for a broker-dealer', C.regBI.obligations.length === 4 && C.recommendation.firmType === 'a broker-dealer' && PEOPLE.castellan.cfaMember === false],
  ['Alcott hears the remark before the announcement', C.remark.date < TIMELINE.news],
  ['every date in the story is a weekday', [...dates(TIMELINE), C.remark.date].every(weekday)],
];

// ================================================================ LESSON SECTIONS
// Lesson extensions go here, each under '// ---- module N, lesson M: <slug>', above the PROJECT ONLY section. Never retype a
// figure defined above.

// ================================================================ PROJECT ONLY: Sanderling Bancorp (lessons must not use this)
/** Sanderling Bancorp, a fictional listed regional bank, 31 March 2031, $ millions. All its securities are agencies (20%). */
export const SANDERLING = {
  name: 'Sanderling Bancorp', date: '2031-03-31', taxRate: 0.25, rulebook: RULEBOOK.name,
  assets: { cash: 420, afs: 900, htm: 1_700, loans: 5_200, allowance: -70, other: 250 },
  liabilities: { insuredDeposits: 3_700, uninsuredDeposits: 3_300, advances: 650, subordinatedDebt: 100, other: 90 },
  equity: 560, goodwill: 40, mortgages: 1_800, creditLines: 500,
  securities: { afsCost: 1_000, htmFair: 1_430, pledged: { cost: 700, fair: 589 } },
  /** A year at the 31 March balances. */
  income: { interestIncome: { cash: 420 * 0.04625, securities: 2_700 * 0.026, loans: 5_200 * 0.058 }, interestExpense: { deposits: 5_900 * 0.029, advances: 650 * 0.05, subordinatedDebt: 100 * 0.06 }, interestBearingDeposits: 5_900, provision: 20, fees: 46, costs: 168, earningAssets: 8_320 },
  run: { dayOneShare: 0.25, discounts: [0.20, 0.30], window: { securities: 0.95, loans: 0.70, pledgedLoans: 1_600 } },
  shares: 40, news: { date: '2031-04-08', what: 'Sanderling announces the sale of all its available-for-sale bonds, at a loss of $100 million before tax, and a $150 million share issue at $8.40', issue: 150, issuePrice: 8.40 },
  study: { estimation: [-140, -21], windows: [[0, 0], [-1, 1], [-10, -1], [2, 10]], whyItStops: 'on 10 March 2031, before Gull Rock failed on 14 March' },
  euro: { loans: 60, fall: 0.08 },                                                                    // € millions, funded in dollars
  conduct: {
    law: 'US law as in force in 2026, described for teaching, not legal advice. The analyst refers; a court or regulator decides.',
    petrov: {
      name: 'Lior Petrov', capacity: 'treasurer and an officer of Sanderling Bancorp, who owes a duty to the company and its shareholders',
      date: '2031-04-04', shares: 20_000,
      material: 'the plan to sell the bonds and issue shares, which moved the price by more than a fifth when announced', nonpublic: 'announced only on 8 April',
      aware: 'Petrov drew up the plan and knew of it when selling', plan: 'there was no pre-arranged trading plan', refer: 'possible trading while aware of material nonpublic information',
    },
    okonkwo: { name: 'Alex Okonkwo', capacity: 'manager of a Sanderling branch, speaking for the bank to a depositor', deposit: 1_900_000, limit: DEPOSIT_INSURANCE.limit, said: 'fully insured', accounts: 'one account, one owner, one ownership category', refer: 'a false statement about deposit insurance' },
  },
};
/** Sanderling's days as { date, day, market (a bank index), stock, price }: SIMULATED, from $11.20 at the close of 7 April. */
export const SANDERLING_SERIES = priced(SANDERLING_DAYS, 11.20);

const X = SANDERLING, xIncome = N.bankIncome({ interestIncome: total(X.income.interestIncome), interestExpense: total(X.income.interestExpense), provision: X.income.provision, fees: X.income.fees, costs: X.income.costs, taxRate: X.taxRate, earningAssets: X.income.earningAssets, assets: total(X.assets), equity: X.equity });
const xAfsLoss = X.securities.afsCost - X.assets.afs, xHtmLoss = X.assets.htm - X.securities.htmFair, xAfsAfterTax = xAfsLoss * (1 - X.taxRate);
const xRwaAt = (securitiesAtCost) => N.rwa([
  { name: 'Reserves and cash', amount: X.assets.cash, weight: w.cash }, { name: 'Agency securities (at cost)', amount: securitiesAtCost, weight: w.agencies }, { name: 'Mortgages', amount: X.mortgages, weight: w.mortgages },
  { name: 'Other loans', amount: X.assets.loans - X.mortgages, weight: w.otherLoans }, { name: 'Other assets, less goodwill', amount: X.assets.other - X.goodwill, weight: w.other }, { name: 'Unused credit lines', amount: X.creditLines, weight: 1, conversion: RULEBOOK.creditLineConversion },
]);
const xRwa = xRwaAt(X.securities.afsCost + X.assets.htm), xRwaAfter = xRwaAt(X.assets.htm);
const xTier2 = (weighted) => X.liabilities.subordinatedDebt + Math.min(-X.assets.allowance, RULEBOOK.allowanceCap * weighted);
const xRatios = (equity, unrealisedLoss, weighted, size) => N.capitalRatios({ equity, unrealisedLoss, goodwill: X.goodwill, tier2: xTier2(weighted), rwa: weighted, assets: size, htmLoss: xHtmLoss, taxRate: X.taxRate });
const xFreeHtm = { cost: X.assets.htm - X.securities.pledged.cost, fair: X.securities.htmFair - X.securities.pledged.fair };
const xLayers = (cash, afs) => [{ name: 'cash', cash, loss: 0 }, { name: 'available-for-sale bonds', cash: afs, loss: 0 }, { name: 'free held-to-maturity bonds', cash: xFreeHtm.fair, loss: xFreeHtm.cost - xFreeHtm.fair }];
const xLiquid = sum(xLayers(X.assets.cash, X.assets.afs).map((l) => l.cash)), xAll = X.liabilities.uninsuredDeposits, xMarked = X.equity - xHtmLoss;
/** Sanderling's what-if run, all uninsured deposits by default. */
export const sanderlingRun = (discount, withdrawals = xAll) => N.fireSale({ withdrawals, layers: xLayers(X.assets.cash, X.assets.afs), discount, loans: X.assets.loans, equity: X.equity, unrealised: xHtmLoss });
const xWindow = X.assets.cash + N.borrowingCapacity([{ value: X.assets.afs + xFreeHtm.fair, advance: X.run.window.securities }, { value: X.run.window.pledgedLoans, advance: X.run.window.loans }]);
export const sanderlingStudy = (model) => N.eventStudy({ days: SANDERLING_DAYS.map((r) => r[1]), market: SANDERLING_DAYS.map((r) => r[2]), stock: SANDERLING_DAYS.map((r) => r[3]), estimation: X.study.estimation, windows: X.study.windows, model });
const xStudy = { adjusted: sanderlingStudy('adjusted'), market: sanderlingStudy('market') };
const xOn = (date) => SANDERLING_SERIES.find((r) => r.date === date), xBefore = SANDERLING_SERIES.find((r) => r.day === -1);
const xCap = X.shares * xBefore.price, xNew = X.news.issue / X.news.issuePrice, xSize = total(X.assets);
const xRaised = X.equity + X.news.issue, xLiquidAfter = xLiquid + X.news.issue;
const xEuro = X.euro.loans * spot.eurUsd * X.euro.fall;

export const PROJECT_DERIVED = {
  income: xIncome, uninsuredShare: xAll / (X.liabilities.insuredDeposits + xAll), afsLossAfterTax: xAfsAfterTax, htmLoss: xHtmLoss,
  capital: { rwa: xRwa, allowanceCounted: xTier2(xRwa.total) - X.liabilities.subordinatedDebt, ...xRatios(X.equity, xAfsAfterTax, xRwa.total, xSize) },
  run: {
    dayOne: X.run.dayOneShare * xAll, liquid: xLiquid, layerLoss: xFreeHtm.cost - xFreeHtm.fair, need: xAll - xLiquid, breakingDiscount: N.breakingDiscount({ need: xAll - xLiquid, equity: xMarked }), at: X.run.discounts.map((d) => sanderlingRun(d)),
    window: xWindow, windowShort: xAll - xWindow, morePledged: (xAll - xWindow) / X.run.window.loans,
  },
  market: { study: xStudy, marketCap: xCap, priceToBook: xCap / X.equity, valueLost: -xStudy.adjusted.windows[0].car * xCap },
  after: {
    rwa: xRwaAfter.total, sale: xRatios(X.equity, 0, xRwaAfter.total, xSize), raise: xRatios(xRaised, 0, xRwaAfter.total, xSize + X.news.issue),
    breakingDiscount: N.breakingDiscount({ need: xAll - xLiquidAfter, equity: xRaised - xHtmLoss }), newShares: xNew, oldOwners: X.shares / (X.shares + xNew), bookPerShare: [X.equity / X.shares, xRaised / (X.shares + xNew)],
  },
  euro: { loss: xEuro, cet1Points: xEuro * (1 - X.taxRate) / xRwa.total, forwardPoints: X.euro.loans * (quoted(fwd.eurUsd.forward) - spot.eurUsd) },
  conduct: { petrovAvoided: X.conduct.petrov.shares * (xOn(X.conduct.petrov.date).price - xOn(X.news.date).price), okonkwoUninsured: X.conduct.okonkwo.deposit - X.conduct.okonkwo.limit },
};
IDENTITIES.push(
  ['project: Sanderling’s balance sheet balances at 8,400', xSize === 8_400 && total(X.liabilities) + X.equity === 8_400],
  ['project: cash, securities at cost and loans are its earning assets', X.assets.cash + X.securities.afsCost + X.assets.htm + X.assets.loans === X.income.earningAssets],
  ['project: reported CET1 looks like Coastline’s, but marked CET1 is below the 7% line', Math.abs(PROJECT_DERIVED.capital.cet1Ratio - capital.cet1Ratio) < 0.002 && PROJECT_DERIVED.capital.markedRatio < RULEBOOK.line],
  ['project: at the breaking discount nothing is left', near(sanderlingRun(PROJECT_DERIVED.run.breakingDiscount).markedEquity, 0, 1e-9)],
  ['project: the estimation window ends on 10 March 2031, before Gull Rock failed', SANDERLING_SERIES.find((r) => r.day === X.study.estimation[1]).date === '2031-03-10' && '2031-03-10' < TIMELINE.gullRockFails],
  ['project: the news is day 0, and Petrov sold two trading days before', xOn(X.news.date).day === 0 && xOn(X.conduct.petrov.date).day === -2],
  ['project: the value lost on the day is more than the loss on the bonds', PROJECT_DERIVED.market.valueLost > xAfsAfterTax],
  ['project: every date is a weekday', [X.news.date, X.conduct.petrov.date, X.date].every(weekday)],
  ['project: DERIVED (lesson data) holds nothing of Sanderling', !JSON.stringify(DERIVED).toLowerCase().includes('sanderling')],
);
