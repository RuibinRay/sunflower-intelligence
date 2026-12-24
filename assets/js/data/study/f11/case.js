// case.js — the F11 Alternative Investments story: September 2029, three months after F10. The reporting date for every
// fund and portfolio figure is 30 June 2029, the end of the Northfield University Endowment's financial year. One source
// of truth for every figure F11's lessons, exercises, assessments and project use. Every endowment, fund, manager,
// company, property, concession, price, return, term and plan here is FICTIONAL and invented for teaching: Northfield's
// endowment, Ironbridge Capital Partners IV, Larkspur Ventures, Brewbox's investors, Tern Direct Lending, Saltire
// Partners, Kittiwake Event Fund, Meridian Trend, Larchmont Diversified Strategies, Ashgrove Core Property Fund,
// Riverside Distribution Centre, Calloway Industrial REIT, Sedge Valley Hospital, the benchmark table and Calder Ridge's
// funds are not real, and no real fund's terms or returns are described. The monthly and quarterly returns and the
// hedge-fund database in data.js are SIMULATED (tools/study/f11-data.py), not market history. Real institutions,
// studies and rules (ILPA, the Yale model, accredited-investor rules, published research) appear only in the lessons,
// with sourced statements.
//
// Agrees with earlier courses (checked in IDENTITIES):
// - f06/case.js and f06/data.js: the first 180 months (2013–2027) of the bills, market and bond series are F06's
//   simulated returns exactly; Ana Lim's $5,000 retirement account and $400 a month (why alternatives are mostly closed
//   to her).
// - f08/case.js: the fictional green-coffee futures contract (5,000 kg) and the $0.08 a kg six-month storage cost: the
//   coffee curve here sits close to full carry.
// - f09/case.js: the 3-month benchmark rate (3.85%) is the short rate for cash, collateral and floating-rate loans; the
//   B row of the default table (3.5% in year one) and the 65% recovery on senior secured loans give Tern's expected
//   loss; the CPI on 2 January 2025–2029 (300.0 … 329.4) is what data.js's monthly inflation compounds to.
// - f10/case.js: MARKET (the 4.83% ten-year par yield and 5.5% premium); Ironbridge Capital (the LBO sponsor) manages
//   Fund IV, whose deals are other companies (whether it wins Morrow & Pike stays open); Harbour Street's $38.00 cash
//   offer for Morrow & Pike, completing 31 December 2029, and Morrow's $36.90 close on 30 June 2029, $29.00 undisturbed
//   price and $0.75 FY2028 dividend (Kittiwake's spread); Brewbox's 2028 figures (revenue $6.0m, EBITDA −$4.5m, cash
//   $8.0m, burn $5.0m, $60m if it survives, 45%, $1.0m if it fails) and F10's probability-weighted value; Calder Ridge
//   Partners (F10's project buyer) for the project.
//
// Lesson data and project data are kept apart: everything above the PROJECT ONLY line is for lessons, exercises and
// assessments. CALDER, FUND_III, NORTHFIELD_PACING and PROJECT_DERIVED are the project's; lessons must not use them.
import { MONTHLY_COLUMNS, MONTHLY, QUARTERLY_COLUMNS, QUARTERLY, SMOOTHING, HF_DB_YEARS, HF_DB, PROJECT_CALDER_II } from './data.js?v=52';
import { RETURN_COLUMNS as F06_COLUMNS, RETURNS as F06_RETURNS } from '../f06/data.js?v=52';
import { ANA as F06_ANA } from '../f06/case.js?v=52';
import { COFFEE as F08_COFFEE } from '../f08/case.js?v=52';
import { DEFAULT_TABLE, RECOVERY, FRN as F09_FRN, CPI as F09_CPI } from '../f09/case.js?v=52';
import { MARKET as F10_MARKET, DEAL as F10_DEAL, MORROW as F10_MORROW, LBO as F10_LBO, BREWBOX as F10_BREWBOX, DERIVED as F10D } from '../f10/case.js?v=52';
import * as AL from '../../../core/alts.js?v=52';

const near = (a, b, tol = 1e-9) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(b));
const sum = (a) => a.reduce((s, x) => s + x, 0);
const r2 = (x) => Math.round(x * 100) / 100;

export const TODAY = 'September 2029';
export const REPORTING_DATE = '2029-06-30';
/** F10's market: the long risk-free rate (F09's ten-year par yield) and the market risk premium. */
export const MARKET = F10_MARKET;
/** The short rate for cash, futures collateral and floating-rate loans: F09's 3-month benchmark. */
export const SHORT_RATE = F09_FRN.benchmark;

// ================================================================ the simulated history (data.js; SIMULATED)
const mcol = (name) => MONTHLY.map((r) => r[MONTHLY_COLUMNS.indexOf(name)]);
const qcol = (name) => QUARTERLY.map((r) => r[QUARTERLY_COLUMNS.indexOf(name)]);
export const MONTHS = mcol('month');
/** Monthly returns, January 2013 – June 2029 (SIMULATED). The hedge funds are GROSS of fees and null before 2023. */
export const SERIES = Object.fromEntries(MONTHLY_COLUMNS.slice(1).map((c) => [c, mcol(c)]));
export const QUARTERS = qcol('quarter');
/** Quarterly returns, 2013 Q1 – 2029 Q2 (SIMULATED): true and reported (smoothed) for the property fund and the buyouts. */
export const QSERIES = Object.fromEntries(QUARTERLY_COLUMNS.slice(1).map((c) => [c, qcol(c)]));
export { SMOOTHING };
/** What each series is. */
export const SERIES_INFO = {
  bills: { name: 'One-month bills (the risk-free rate)', from: 'F06' },
  market: { name: 'Harbourline Total Market Index Fund', from: 'F06' },
  bonds: { name: 'Harbourline Aggregate Bond Index Fund', from: 'F06' },
  inflation: { name: 'Consumer price index, monthly change' },
  reit: { name: 'Harbourline Listed REIT Index (total return)' },
  commodity: { name: 'Harbourline Broad Commodity Index (fully collateralised futures, total return)' },
  saltire: { name: 'Saltire Partners, gross of fees' }, kittiwake: { name: 'Kittiwake Event Fund, gross of fees' }, meridian: { name: 'Meridian Trend, gross of fees' },
  reTrue: { name: 'Ashgrove Core Property Fund, true (unobserved) quarterly return' }, reReported: { name: 'Ashgrove Core Property Fund, reported (appraisal-based) quarterly return' },
  peTrue: { name: 'Northfield’s buyout portfolio, true quarterly return' }, peReported: { name: 'Northfield’s buyout portfolio, reported (NAV-based) quarterly return' },
};
const lastDay = (ym) => { const [y, m] = ym.split('-').map(Number); const d = new Date(Date.UTC(y, m, 0)); return d.toISOString().slice(0, 10); };
/** The market index (total return, 100 on 31 December 2012) at every month end: the public market for PMEs. */
export const MARKET_INDEX = (() => { const o = { '2012-12-31': 100 }; let v = 100; MONTHS.forEach((m, i) => { v *= 1 + SERIES.market[i]; o[lastDay(m)] = v; }); return o; })();
const HF_START = MONTHS.indexOf('2023-01');
const hfMonths = MONTHS.slice(HF_START);

// ================================================================ the Northfield University Endowment (lessons)
/** The endowment on 30 June 2029 ($ millions). The analyst (the student) works for the chief investment officer. */
export const NORTHFIELD = {
  name: 'Northfield University Endowment', fictional: true, total: 2_400, spendingRate: 0.045, trailingAverage: 2_280,
  spendingRule: '4.5% a year of the average of the last twelve quarter-end values', people: { cio: 'the chief investment officer', analyst: 'the analyst (you)' },
  // policy (target) and actual weights; the actual ones are on 30 June 2029
  classes: [
    { id: 'publicEquity', name: 'Public equity', policy: 0.30, actual: 0.29, liquid: true },
    { id: 'bonds', name: 'Bonds', policy: 0.12, actual: 0.105, liquid: true },
    { id: 'buyouts', name: 'Buyouts', policy: 0.15, actual: 0.175, unfunded: 230 },
    { id: 'venture', name: 'Venture capital', policy: 0.06, actual: 0.07, unfunded: 75 },
    { id: 'hedgeFunds', name: 'Hedge funds', policy: 0.12, actual: 0.12 },
    { id: 'realEstate', name: 'Real estate', policy: 0.09, actual: 0.095, unfunded: 40 },
    { id: 'privateCredit', name: 'Private credit', policy: 0.07, actual: 0.065, unfunded: 95 },
    { id: 'realAssets', name: 'Real assets (infrastructure and commodities)', policy: 0.06, actual: 0.05, unfunded: 60 },
    { id: 'cash', name: 'Cash', policy: 0.03, actual: 0.03, liquid: true },
  ],
};
/** Ana Lim (F06): her retirement account, for why most alternatives are closed to a small investor. */
export const ANA = { lump: F06_ANA.retirement.lump, monthly: F06_ANA.retirement.monthly };
/** A private-markets benchmark (fictional): net IRR and TVPI quartiles of funds by vintage, at 30 June 2029. */
export const BENCHMARKS = {
  name: 'Harbourline Private Markets Benchmark (fictional)',
  buyout2019: { funds: 64, irr: { q1: 0.135, median: 0.095, q3: 0.055 }, tvpi: { q1: 1.75, median: 1.45, q3: 1.22 }, dpi: { median: 0.85 } },
  venture2018: { funds: 88, irr: { q1: 0.160, median: 0.095, q3: 0.025 }, tvpi: { q1: 2.05, median: 1.55, q3: 1.10 }, dpi: { median: 0.55 } },
};

// ================================================================ Ironbridge Capital Partners IV (buyout, 2019 vintage)
/** Fund terms and its seven deals ($ millions; EBITDA × multiple − net debt = equity). Unrealised deals are at the
 *  manager's 30 June 2029 marks. Transaction fees: 1% of each deal's equity, 100% offset against management fees. */
export const IRONBRIDGE = {
  name: 'Ironbridge Capital Partners IV', manager: F10_LBO.sponsor, fictional: true, vintage: 2019, size: 2_250, northfield: 45,
  terms: { fee: 0.02, feeBasis: 'commitments', investmentPeriod: 5, stepDown: { rate: 0.015, basis: 'invested' }, offset: 1.0, transactionFee: 0.01, pref: 0.08, catchUp: 1.0, carry: 0.20, style: 'european', life: 10, extensions: '2 × 1 year' },
  firstFee: '2019-12-31',
  deals: [
    { name: 'Halden Packaging', entry: '2019-12-31', ebitda0: 80, multiple0: 10.0, netDebt0: 420, exit: '2024-06-30', ebitda1: 125, multiple1: 11.5, netDebt1: 250 },
    { name: 'Fenwick Retail', entry: '2020-03-31', ebitda0: 45, multiple0: 8.0, netDebt0: 200, exit: '2023-06-30', ebitda1: 30, multiple1: 6.5, netDebt1: 175 },
    { name: 'Corvane Software', entry: '2020-06-30', ebitda0: 40, multiple0: 15.0, netDebt0: 260, exit: '2025-12-31', ebitda1: 78, multiple1: 17.0, netDebt1: 180 },
    { name: 'Tollgate Logistics', entry: '2020-12-31', ebitda0: 60, multiple0: 9.0, netDebt0: 300, exit: '2026-06-30', ebitda1: 72, multiple1: 9.5, netDebt1: 220 },
    { name: 'Brackwater Foods', entry: '2021-09-30', ebitda0: 55, multiple0: 11.0, netDebt0: 330, exit: null, ebitda1: 48, multiple1: 9.0, netDebt1: 310 },
    { name: 'Pellow Dental Group', entry: '2022-06-30', ebitda0: 35, multiple0: 13.0, netDebt0: 225, exit: null, ebitda1: 70, multiple1: 13.5, netDebt1: 400, note: 'grew by debt-funded acquisitions of dental practices' },
    { name: 'Ostler Industrial', entry: '2023-03-31', ebitda0: 50, multiple0: 10.0, netDebt0: 260, exit: null, ebitda1: 62, multiple1: 10.5, netDebt1: 230 },
  ],
  secondaryBid: 0.90,                   // a secondary buyer's bid for Northfield's interest, as a share of its NAV
};
for (const d of IRONBRIDGE.deals) { d.equity0 = d.ebitda0 * d.multiple0 - d.netDebt0; d.equity1 = d.ebitda1 * d.multiple1 - d.netDebt1; }

/** Quarter ends from `from` to `to` inclusive. */
const quarterEnds = (from, to) => { const out = []; let [y, m] = from.split('-').map(Number); const end = to; for (;;) { const d = lastDay(`${y}-${String(m).padStart(2, '0')}`); if (d > end) break; out.push(d); m += 3; if (m > 12) { m -= 12; y += 1; } } return out; };

/** A fund's quarterly management fees and contributions from its deals: fees on commitments for the investment period,
 *  then on the cost of unrealised deals; transaction fees offset. Returns dated gross flows and the fee rows. */
function fundFlows({ size, terms, firstFee, deals, cost = (d) => d.equity0, entry = (d) => d.entry, exit = (d) => d.exit, proceeds = (d) => d.equity1 }) {
  const qs = quarterEnds(firstFee, REPORTING_DATE);
  const invested = qs.map((q) => sum(deals.filter((d) => entry(d) < q && (!exit(d) || exit(d) >= q)).map(cost)));
  const offsets = qs.map((q) => sum(deals.filter((d) => entry(d) === q).map((d) => terms.transactionFee * cost(d))) * terms.offset);
  const fees = AL.managementFees({ commitment: size, rate: terms.fee, investmentPeriod: terms.investmentPeriod, stepDown: terms.stepDown, invested, offsets, periods: qs.length, freq: 4 });
  const contributions = [];
  qs.forEach((q, k) => {
    const dealCost = sum(deals.filter((d) => entry(d) === q).map(cost));
    contributions.push({ date: q, amount: dealCost + fees.fees[k], deals: dealCost, fee: fees.fees[k] });
  });
  const distributions = deals.filter((d) => exit(d) && exit(d) <= REPORTING_DATE && proceeds(d) > 0).map((d) => ({ date: exit(d), amount: proceeds(d), deal: d.name })).sort((a, b) => (a.date < b.date ? -1 : 1));
  const unrealised = sum(deals.filter((d) => !exit(d) || exit(d) > REPORTING_DATE).map(proceeds));
  return { quarters: qs, contributions: contributions.filter((c) => c.amount > 0), distributions, unrealised, fees, invested };
}
/** The LP side of a fund: the waterfall on all contributions and the realised distributions, plus a hypothetical sale of
 *  the unrealised deals at their marks on the reporting date (the NAV net of accrued carry). share: one LP's share. */
function lpSide(ff, terms, share) {
  const C = ff.contributions.map((c) => ({ date: c.date, amount: c.amount }));
  const realised = AL.waterfall({ contributions: C, distributions: ff.distributions.map((d) => ({ date: d.date, amount: d.amount })), pref: terms.pref, catchUp: terms.catchUp, carry: terms.carry });
  const liquidation = AL.waterfall({ contributions: C, distributions: [...ff.distributions.map((d) => ({ date: d.date, amount: d.amount })), { date: REPORTING_DATE, amount: ff.unrealised }], pref: terms.pref, catchUp: terms.catchUp, carry: terms.carry });
  const lastRow = liquidation.rows.at(-1);
  const navFund = lastRow.lp, accruedCarry = lastRow.gp;
  const flows = [...ff.contributions.map((c) => ({ date: c.date, cf: -c.amount * share })), ...realised.rows.map((r) => ({ date: r.date, cf: r.lp * share }))].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.cf - b.cf));
  const nav = { date: REPORTING_DATE, value: navFund * share };
  return { realised, liquidation, navFund, accruedCarry, carryPaid: realised.gp, flows, nav };
}

const IB = IRONBRIDGE, ibShare = IB.northfield / IB.size;
const ibFF = fundFlows(IB);
const ibLP = lpSide(ibFF, IB.terms, ibShare);
const ibGrossFlows = [...IB.deals.map((d) => ({ date: d.entry, cf: -d.equity0 })), ...IB.deals.filter((d) => d.exit).map((d) => ({ date: d.exit, cf: d.equity1 }))];
const ibBridge = AL.valueBridge(IB.deals);
const ibDealStats = AL.dealStats(IB.deals.map((d) => ({ name: d.name, invested: d.equity0, value: d.equity1 })));
const ibM = AL.fundMultiples({ flows: ibLP.flows, nav: ibLP.nav.value });
const ibIrr = AL.xirr([...ibLP.flows, { date: REPORTING_DATE, cf: ibLP.nav.value }]);
const ibG2N = AL.grossToNet({ gross: { flows: ibGrossFlows, nav: { date: REPORTING_DATE, value: ibFF.unrealised } }, net: { flows: ibLP.flows, nav: ibLP.nav } });
const ibPme = { ks: AL.ksPme({ flows: ibLP.flows, nav: ibLP.nav, index: MARKET_INDEX }), da: AL.directAlpha({ flows: ibLP.flows, nav: ibLP.nav, index: MARKET_INDEX }), ln: AL.lnPme({ flows: ibLP.flows, nav: ibLP.nav, index: MARKET_INDEX }) };

// ================================================================ Larkspur Ventures III (venture, 2018 vintage)
/** 22 companies ($ millions of the fund's cost and value: realised proceeds or the 30 June 2029 mark). */
export const LARKSPUR = {
  name: 'Larkspur Ventures III', fictional: true, vintage: 2018, size: 400, northfield: 20,
  terms: { fee: 0.025, feeBasis: 'commitments', investmentPeriod: 5, stepDown: { rate: 0.015, basis: 'invested' }, offset: 1.0, transactionFee: 0, pref: 0, catchUp: 1, carry: 0.20, style: 'european', life: 10 },
  firstFee: '2018-09-30',
  companies: [
    { name: 'Quillfeather', sector: 'design software', entry: '2018-12-31', cost: 18, exit: '2026-09-30', value: 420, status: 'sold' },
    { name: 'Sablewood', sector: 'logistics software', entry: '2019-06-30', cost: 22, exit: null, value: 260, status: 'held' },
    { name: 'Fernlight', sector: 'health data', entry: '2019-03-31', cost: 15, exit: '2024-12-31', value: 45, status: 'sold' },
    { name: 'Corrie Labs', sector: 'developer tools', entry: '2019-09-30', cost: 12, exit: '2025-06-30', value: 38, status: 'sold' },
    { name: 'Tidewell', sector: 'insurance software', entry: '2020-06-30', cost: 16, exit: null, value: 40, status: 'held' },
    { name: 'Marram', sector: 'climate analytics', entry: '2021-03-31', cost: 14, exit: null, value: 30, status: 'held' },
    { name: 'Penhallow', sector: 'payments', entry: '2018-12-31', cost: 14, exit: '2023-06-30', value: 14, status: 'sold' },
    { name: 'Gannet Robotics', sector: 'warehouse robots', entry: '2020-03-31', cost: 12, exit: null, value: 10, status: 'held' },
    { name: 'Lowther', sector: 'HR software', entry: '2020-09-30', cost: 18, exit: null, value: 20, status: 'held' },
    { name: 'Brindle', sector: 'pet health', entry: '2021-06-30', cost: 10, exit: null, value: 9, status: 'held' },
    { name: 'Ashby Bio', sector: 'lab tools', entry: '2021-12-31', cost: 15, exit: null, value: 16, status: 'held' },
    { name: 'Kelso', sector: 'retail software', entry: '2022-03-31', cost: 13, exit: null, value: 12, status: 'held' },
    { name: 'Wrenfold', sector: 'consumer app', entry: '2019-03-31', cost: 12, exit: '2022-06-30', value: 0, status: 'failed' },
    { name: 'Halyard', sector: 'marine data', entry: '2019-09-30', cost: 14, exit: '2023-03-31', value: 2, status: 'failed' },
    { name: 'Orrin', sector: 'ad technology', entry: '2019-12-31', cost: 10, exit: '2022-12-31', value: 0, status: 'failed' },
    { name: 'Thistle Energy', sector: 'battery chemistry', entry: '2020-03-31', cost: 16, exit: '2024-06-30', value: 3, status: 'failed' },
    { name: 'Moorcroft', sector: 'education app', entry: '2020-06-30', cost: 9, exit: '2023-09-30', value: 0, status: 'failed' },
    { name: 'Saltash', sector: 'food delivery', entry: '2020-12-31', cost: 15, exit: '2024-03-31', value: 1, status: 'failed' },
    { name: 'Vellum', sector: 'legal software', entry: '2021-03-31', cost: 13, exit: '2025-03-31', value: 0, status: 'failed' },
    { name: 'Quarrybank', sector: 'construction software', entry: '2021-09-30', cost: 11, exit: '2025-09-30', value: 0, status: 'failed' },
    { name: 'Eddystone', sector: 'smart home', entry: '2022-03-31', cost: 17, exit: '2026-03-31', value: 2, status: 'failed' },
    { name: 'Pipit', sector: 'consumer finance', entry: '2022-06-30', cost: 18, exit: '2027-06-30', value: 0, status: 'failed' },
  ],
};
const LK = LARKSPUR, lkShare = LK.northfield / LK.size;
const lkFF = fundFlows({ size: LK.size, terms: LK.terms, firstFee: LK.firstFee, deals: LK.companies, cost: (c) => c.cost, proceeds: (c) => c.value });
const lkLP = lpSide(lkFF, LK.terms, lkShare);
const lkPower = AL.powerLaw(LK.companies.map((c) => ({ name: c.name, cost: c.cost, value: c.value })));
const lkM = AL.fundMultiples({ flows: lkLP.flows, nav: lkLP.nav.value });
const lkIrr = AL.xirr([...lkLP.flows, { date: REPORTING_DATE, cf: lkLP.nav.value }]);
const lkPme = { ks: AL.ksPme({ flows: lkLP.flows, nav: lkLP.nav, index: MARKET_INDEX }), da: AL.directAlpha({ flows: lkLP.flows, nav: lkLP.nav, index: MARKET_INDEX }), ln: AL.lnPme({ flows: lkLP.flows, nav: lkLP.nav, index: MARKET_INDEX }) };

// ================================================================ Brewbox's financing (F10's Brewbox)
/** Brewbox's rounds (fictional). Larkspur Ventures IV (2024 vintage; Northfield committed $20 million to it) led the
 *  seed. The Series A term sheet was signed in June 2029 and closes in July 2029, after F10's 30 June figures (so F10's
 *  $8.0 million of cash is before the A's money). Shares in millions, money in $ millions. Preferred classes: 1×
 *  non-participating liquidation preference; the Series A is senior to Seed and Seed II, which rank equally. */
export const BREWBOX = {
  ...F10_BREWBOX,
  founders: 10.0,
  rounds: [
    { name: 'Seed', date: 'March 2027', preMoney: 5.5, newMoney: 3.0, poolTopUp: 1.0, investors: [{ name: 'Larkspur Ventures IV', amount: 2.25 }, { name: 'Angel investors', amount: 0.75 }] },
    { name: 'Seed II', date: 'May 2028', preMoney: 17.0, newMoney: 10.0, poolTopUp: 0, investors: [{ name: 'Fernhill Ventures', amount: 7.0 }, { name: 'Larkspur Ventures IV', amount: 3.0 }] },
    { name: 'Series A', date: 'June 2029 (term sheet)', preMoney: 33.0, newMoney: 11.0, poolTopUp: 3.0, investors: [{ name: 'Hartwell Growth Partners', amount: 9.0 }, { name: 'Larkspur Ventures IV', amount: 2.0 }] },
  ],
  exitValues: [1, 10, 20, 40, 60, 100],
};
const bbCap = AL.capTable({ holders: [{ name: 'Founders', shares: BREWBOX.founders }], rounds: BREWBOX.rounds });
const bbFinal = bbCap.final;
const bbClass = (name) => { const hs = bbFinal.holders.filter((h) => h.class === name); return { name, invested: sum(hs.map((h) => h.invested)), shares: sum(hs.map((h) => h.shares)) }; };
const bbClasses = [{ ...bbClass('Series A'), seniority: 1 }, { ...bbClass('Seed II'), seniority: 2 }, { ...bbClass('Seed'), seniority: 2 }];
const bbCommon = sum(bbFinal.holders.filter((h) => h.class === 'common').map((h) => h.shares));
const bbExits = BREWBOX.exitValues.map((v) => ({ exitValue: v, ...AL.exitWaterfall({ exitValue: v, classes: bbClasses, common: bbCommon }) }));
const bbLarkspurShares = sum(bbFinal.holders.filter((h) => h.name === 'Larkspur Ventures IV').map((h) => h.shares));

// ================================================================ Tern Direct Lending Fund II (private credit, 2022)
/** Unitranche loans to sponsor-backed companies; the fund borrows against them. Default rate: F09's B row (year one);
 *  recovery: F09's senior secured loan rate. */
export const TERN = {
  name: 'Tern Direct Lending Fund II', fictional: true, vintage: 2022, size: 1_500, northfield: 40, navNorthfield: 34.5,
  loan: { base: SHORT_RATE, spread: 0.0575, floor: 0.01, oid: 2.0, upfrontFee: 0, life: 3, freq: 4, leverage: '5.0× EBITDA', interestCover: 1 / (5 * (SHORT_RATE + 0.0575)) /* EBITDA ÷ interest at the coupon */, covenant: 'maintenance: net debt ÷ EBITDA at most 6.25×' },
  pd: DEFAULT_TABLE.B[0], recovery: RECOVERY.securedLoan.rate,
  fund: { leverage: 1.0, costSpread: 0.0225, facility: 'a NAV-based credit facility from two banks', fees: { mgmt: 0.0125, basis: 'assets', incentive: 0.10, hurdle: 0.06, catchUp: true }, expenses: 0.003 },
  portfolio: { loans: 46, largest: 0.042, sponsorBacked: 1.0, avgEbitda: 38 },
};
TERN.fund.costOfLeverage = SHORT_RATE + TERN.fund.costSpread;
const tnLoan = AL.loanYield(TERN.loan);
const tnEl = AL.expectedLoss({ pd: TERN.pd, recovery: TERN.recovery });
const tnLev = AL.creditFundReturn({ assetYield: tnLoan.effective, loss: tnEl, leverage: TERN.fund.leverage, costOfLeverage: TERN.fund.costOfLeverage, fees: TERN.fund.fees, expenses: TERN.fund.expenses });
const tnUnlev = AL.creditFundReturn({ assetYield: tnLoan.effective, loss: tnEl, leverage: 0, costOfLeverage: 0, fees: TERN.fund.fees, expenses: TERN.fund.expenses });
const tnBase0 = AL.loanYield({ ...TERN.loan, base: 0.005 });   // if the base rate fell to 0.5%, the floor binds

// ================================================================ hedge funds (monthly, SIMULATED, January 2023 – June 2029)
/** Northfield's three hedge funds and the fund-of-funds alternative. Fees are a year; incentive fees crystallise each
 *  December; Kittiwake's hurdle is the bill rate. */
export const HEDGE_FUNDS = {
  saltire: { name: 'Saltire Partners', strategy: 'equity long/short', netLong: 0.40, gross: 1.60, northfield: 110, fees: { mgmt: 0.02, perf: 0.20, hwm: true, hurdle: 0 }, liquidity: 'quarterly, 60 days’ notice, one-year lock-up' },
  kittiwake: { name: 'Kittiwake Event Fund', strategy: 'merger arbitrage', aum: 1_800, northfield: 90, fees: { mgmt: 0.015, perf: 0.15, hwm: true, hurdle: 'bills' }, liquidity: 'quarterly, 45 days’ notice, a 25% gate' },
  meridian: { name: 'Meridian Trend', strategy: 'managed futures (trend following)', northfield: 88, fees: { mgmt: 0.02, perf: 0.20, hwm: true, hurdle: 0 }, liquidity: 'monthly, 5 days’ notice' },
  fundOfFunds: { name: 'Larchmont Diversified Strategies', fictional: true, fees: { mgmt: 0.01, perf: 0.10, hwm: true, hurdle: 0 }, holds: 'the same three funds in Northfield’s proportions' },
  crisis: { month: '2028-10', what: 'a sharp sell-off in October 2028 (SIMULATED)' },
};
const hfGross = (id) => SERIES[id].slice(HF_START);
const hfNet = {};
for (const id of ['saltire', 'kittiwake', 'meridian']) {
  const f = HEDGE_FUNDS[id].fees;
  hfNet[id] = AL.hedgeFundFees({ returns: hfGross(id), mgmt: f.mgmt, perf: f.perf, hwm: f.hwm, hurdle: f.hurdle === 'bills' ? SERIES.bills.slice(HF_START) : f.hurdle, crystallise: 12, perYear: 12 });
}
/** Net monthly returns of the three funds, January 2023 – June 2029 (SIMULATED, after fees with the engine). */
export const HF_NET = { months: hfMonths, saltire: hfNet.saltire.net, kittiwake: hfNet.kittiwake.net, meridian: hfNet.meridian.net };
const hfW = ['saltire', 'kittiwake', 'meridian'].map((id) => HEDGE_FUNDS[id].northfield);
const hfWsum = sum(hfW);
const fof = AL.fundOfFundsNet({ returns: [HF_NET.saltire, HF_NET.kittiwake, HF_NET.meridian], weights: hfW.map((w) => w / hfWsum), ...HEDGE_FUNDS.fundOfFunds.fees, crystallise: 12, perYear: 12 });
const ex = (r, i0 = HF_START) => r.map((x, i) => x - SERIES.bills[i0 + i]);
const mktEx = ex(SERIES.market.slice(HF_START)), bondEx = ex(SERIES.bonds.slice(HF_START)), comEx = ex(SERIES.commodity.slice(HF_START));
const hfReg = Object.fromEntries(['saltire', 'kittiwake', 'meridian'].map((id) => [id, AL.factorRegression(ex(HF_NET[id]), [mktEx, bondEx, comEx], { names: ['market', 'bonds', 'commodities'] })]));
const hfStats = (r) => ({
  mean: AL.annualise.geometric(AL.geometric(r)), vol: AL.sd(r) * Math.sqrt(12), sharpe: (AL.mean(r) - AL.mean(SERIES.bills.slice(HF_START))) * 12 / (AL.sd(r) * Math.sqrt(12)),
  sortino: AL.sortino(r, { target: 0 }).ratio, skew: AL.skew(r), kurtosis: AL.kurtosis(r), maxDrawdown: AL.maxDrawdown(r).drawdown, calmar: AL.calmar(r).ratio,
  crisis: r[hfMonths.indexOf(HEDGE_FUNDS.crisis.month)],
});
const hfS = Object.fromEntries(['saltire', 'kittiwake', 'meridian'].map((id) => [id, hfStats(HF_NET[id])]));
hfS.market = hfStats(SERIES.market.slice(HF_START));
hfS.fundOfFunds = hfStats(fof.net);

/** Kittiwake's position in Harbour Street's offer for Morrow & Pike, on 30 June 2029. Morrow pays an interim dividend of
 *  half its FY2028 dividend before completion. Kittiwake's estimate of the price if the deal breaks: the undisturbed
 *  $29.00 plus the market's rise since and some lasting takeover interest. */
export const KITTIWAKE_POSITION = {
  date: REPORTING_DATE, price: F10_MORROW.june30.price, offer: F10_DEAL.offer, close: '2029-12-31', completes: F10_DEAL.completes,
  dividends: F10_MORROW.fy2028.dps / 2, fallback: 30.50, undisturbed: F10_MORROW.undisturbed.price, rate: SHORT_RATE, shares: 0.6 /* million Morrow & Pike shares */,
};
const KP = KITTIWAKE_POSITION;
const kwArb = AL.mergerArb({ price: KP.price, offer: KP.offer, date: KP.date, close: KP.close, dividends: KP.dividends, fallback: KP.fallback, rate: KP.rate });

// ================================================================ real estate
/** Riverside Distribution Centre: a warehouse Northfield bought on 30 June 2029 ($ millions). NOI is next year's. */
export const RIVERSIDE = {
  name: 'Riverside Distribution Centre', fictional: true, type: 'industrial (a modern distribution warehouse)', size: '620,000 sq ft', occupancy: 0.97,
  price: 64.0, noi: 3.52, growth: 0.03, hold: 7, exitCap: 0.060, costs: { buy: 0.015, sell: 0.02 },
  loan: { ltv: 0.55, rate: 0.0595, amort: 30, lender: 'an insurance company', covenants: 'DSCR at least 1.25×; LTV at most 65%' },
};
const RV = RIVERSIDE;
const rvNoiPath = Array.from({ length: RV.hold + 1 }, (_, i) => RV.noi * (1 + RV.growth) ** i);
const rvIrr = AL.propertyIrr({ price: RV.price, noiPath: rvNoiPath, exitCap: RV.exitCap, years: RV.hold, costs: RV.costs, loan: RV.loan });
const rvSameCap = AL.propertyIrr({ price: RV.price, noiPath: rvNoiPath, exitCap: RV.noi / RV.price, years: RV.hold, costs: RV.costs, loan: RV.loan });
const rvHighRate = AL.propertyIrr({ price: RV.price, noiPath: rvNoiPath, exitCap: RV.exitCap, years: RV.hold, costs: RV.costs, loan: { ...RV.loan, rate: 0.075 } });
/** Ashgrove Core Property Fund (open-end, core) and the listed REIT index: the appraisal-vs-listed comparison. */
export const ASHGROVE = { name: 'Ashgrove Core Property Fund', fictional: true, style: 'core (open-end, stabilised offices, warehouses and flats, 25% leverage)', northfield: 150, valuation: 'external appraisals each quarter', redemption: 'quarterly, with a queue in stressed markets' };
/** Calloway Industrial REIT (fictional): FY2028 ($ millions, shares in millions), share price on 30 June 2029. */
export const CALLOWAY = {
  name: 'Calloway Industrial REIT', fictional: true, netIncome: 210, depreciation: 160, gains: 25, impairments: 0, recurringCapex: 40, straightLineRent: 15,
  noi: 520, cap: 0.0575, otherAssets: 150, debt: 3_400, shares: 150, price: 36.80, dps: 1.70,
};
const CW = CALLOWAY;
const cwFfo = AL.ffo(CW), cwAffo = AL.affo({ ffo: cwFfo, recurringCapex: CW.recurringCapex, straightLineRent: CW.straightLineRent });
const cwNav = AL.navPremium(CW);
/** Northfield's real-estate holdings on 30 June 2029 ($ millions). */
export const REAL_ESTATE_HOLDINGS = { ashgrove: ASHGROVE.northfield, riversideEquity: rvIrr.equity, reitFund: { name: 'Harbourline Listed REIT Index Fund', value: 48 } };

// ================================================================ commodities and infrastructure
/** Green coffee: F08's fictional futures contract. A long position rolled each quarter from 30 June 2028 into the next
 *  quarter's contract: spot price and the next contract's price at each roll ($ a kg), and the curve on 30 June 2029. */
export const COFFEE = {
  contract: F08_COFFEE.futures.name, size: F08_COFFEE.futures.size, storagePV6m: F08_COFFEE.storagePV,
  rolls: [
    { date: '2028-06-30', spot: 6.55, next: 6.64 },
    { date: '2028-09-30', spot: 6.40, next: 6.49 },
    { date: '2028-12-31', spot: 6.22, next: 6.31 },
    { date: '2029-03-31', spot: 6.15, next: 6.23 },
  ],
  spotEnd: 6.10,
  curve: [{ month: 'spot', T: 0, price: 6.10 }, { month: 'September 2029', T: 0.25, price: 6.18 }, { month: 'December 2029', T: 0.5, price: 6.29 }, { month: 'March 2030', T: 0.75, price: 6.38 }],
};
// collateral: each quarter's bill return (data.js) as an annual rate
const qBills = COFFEE.rolls.map((r) => { const i0 = MONTHS.indexOf(r.date.slice(0, 7)) + 1; const g = SERIES.bills.slice(i0, i0 + 3).reduce((p, x) => p * (1 + x), 1); return g ** 4 - 1; });
const cfRoll = AL.rolledFutures({ periods: COFFEE.rolls.map((r) => ({ spot: r.spot, next: r.next })), spotEnd: COFFEE.spotEnd, rate: qBills, T: 0.25 });
const cfCurve = AL.rollYield(COFFEE.curve);
const fullCarryDec = (COFFEE.curve[0].price + COFFEE.storagePV6m) * (1 + SHORT_RATE) ** 0.5;
/** Sedge Valley Hospital (fictional): a 22-year availability-payment concession ($ millions a year, from year 1). The
 *  payment is made whether or not the hospital is busy, as long as it is available; both it and the operating cost rise
 *  with inflation (2.5% a year assumed). Northfield holds it through an infrastructure fund. */
export const SEDGE_VALLEY = { name: 'Sedge Valley Hospital concession', fictional: true, payment: 24, opex: 4, indexation: 0.025, years: 22, rate: 0.07, debt: 180, counterparty: 'the regional health authority' };
const SV = SEDGE_VALLEY;
const svVal = AL.concessionValue({ payment: SV.payment, indexation: SV.indexation, years: SV.years, rate: SV.rate, costs: SV.opex, debt: SV.debt });
const svHigh = AL.concessionValue({ payment: SV.payment, indexation: SV.indexation, years: SV.years, rate: SV.rate + 0.01, costs: SV.opex, debt: SV.debt });
const svFlat = AL.concessionValue({ payment: SV.payment, indexation: 0, years: SV.years, rate: SV.rate, costs: SV.opex, costIndexation: 0, debt: SV.debt });
/** Northfield's real assets on 30 June 2029 ($ millions). */
export const REAL_ASSETS_HOLDINGS = { infrastructureFund: { name: 'Tamsin Infrastructure Partners II (holds Sedge Valley among nine assets)', fictional: true, value: 84 }, commodityFund: { name: 'Harbourline Broad Commodity Index Fund', value: 36 } };

// commodity index: correlation and inflation link (yearly, 2013–2028)
const yearly = (r) => { const out = []; for (let y = 0; y < 16; y++) out.push(r.slice(12 * y, 12 * y + 12).reduce((p, x) => p * (1 + x), 1) - 1); return out; };
const corr = (x, y) => { const mx = AL.mean(x), my = AL.mean(y); let sxy = 0, sx = 0, sy = 0; x.forEach((v, i) => { sxy += (v - mx) * (y[i] - my); sx += (v - mx) ** 2; sy += (y[i] - my) ** 2; }); return sxy / Math.sqrt(sx * sy); };
const yInfl = yearly(SERIES.inflation), yCom = yearly(SERIES.commodity), yMkt = yearly(SERIES.market), yBond = yearly(SERIES.bonds), yReit = yearly(SERIES.reit);
const ann = (r) => ({ mean: AL.annualise.geometric(AL.geometric(r)), vol: AL.sd(r) * Math.sqrt(12) });

// ================================================================ smoothing and bias
const reRep = QSERIES.reReported, reTrue = QSERIES.reTrue, peRep = QSERIES.peReported, peTrue = QSERIES.peTrue;
const reRho = AL.autocorr(reRep), peRho = AL.autocorr(peRep);
const reUns = AL.geltnerUnsmooth(reRep, SMOOTHING.re), peUns = AL.geltnerUnsmooth(peRep, SMOOTHING.pe);
const reUnsEst = AL.geltnerUnsmooth(reRep, reRho);
const qVol = (r) => AL.sd(r) * 2;
const qBillsAll = QUARTERS.map((_, q) => SERIES.bills.slice(3 * q, 3 * q + 3).reduce((p, x) => p * (1 + x), 1) - 1);
const qMkt = QUARTERS.map((_, q) => SERIES.market.slice(3 * q, 3 * q + 3).reduce((p, x) => p * (1 + x), 1) - 1);
const qReit = QUARTERS.map((_, q) => SERIES.reit.slice(3 * q, 3 * q + 3).reduce((p, x) => p * (1 + x), 1) - 1);
const qSharpe = (r, b) => (AL.mean(r) - AL.mean(b)) * 4 / (AL.sd(r) * 2);
const dbFunds = HF_DB.map(([id, strategy, inception, joined, last, returns]) => ({ id, strategy, inception, joined, last, live: last === null, years: HF_DB_YEARS, returns }));
const surv = AL.survivorshipBias(dbFunds), survF = AL.survivorshipBias(dbFunds, { method: 'funds' });
const back = AL.backfillBias(dbFunds);

// ================================================================ allocation and pacing (lessons: private credit)
/** The private-credit programme's pacing (lessons): the Takahashi–Alexander inputs for a direct-lending fund, the
 *  existing commitments as two vintage groups, and the plan's assumptions. Total assets grow 3.5% a year (expected
 *  return less spending, plus gifts). */
export const CREDIT_PACING = {
  totalAssets: NORTHFIELD.total, growth: 0.035, target: 0.07, years: 6,
  fund: { contributionRates: [0.40, 0.50, 1.0], bow: 1.5, growth: 0.03, yield: 0.09, life: 8 },
  existing: [
    { name: 'Tern II and two other 2022–2023 funds', commitment: 120, contributionRates: [0.40, 0.50, 1.0], bow: 1.5, growth: 0.03, yield: 0.09, life: 8, start: { age: 6, nav: 88, paidIn: 112 } },
    { name: 'three 2026–2027 funds', commitment: 150, contributionRates: [0.40, 0.50, 1.0], bow: 1.5, growth: 0.03, yield: 0.09, life: 8, start: { age: 2, nav: 68, paidIn: 63 } },
  ],
};
const cpPlan0 = AL.pacing({ ...CREDIT_PACING, commitments: 0 });
const cpSolve = AL.pacingSolve({ ...CREDIT_PACING, mode: 'horizon', horizon: 4, hi: 400 });
const taExample = AL.takahashiAlexander({ commitment: 100, years: 12, contributionRates: [0.25, 0.333, 0.5, 1], bow: 2.5, growth: 0.12, yield: 0, life: 12 });
const cls = Object.fromEntries(NORTHFIELD.classes.map((c) => [c.id, c]));
// the illiquid (private) assets: everything but public equity, bonds, hedge funds, cash, the REIT fund and the commodity fund
const privateIds = ['buyouts', 'venture', 'realEstate', 'privateCredit', 'realAssets'];
const privateValue = sum(privateIds.map((id) => cls[id].actual)) * NORTHFIELD.total - REAL_ESTATE_HOLDINGS.reitFund.value - REAL_ASSETS_HOLDINGS.commodityFund.value;
const denom = AL.denominatorEffect({ privateValue, publicValue: NORTHFIELD.total - privateValue, publicShock: -0.25, privateShock: -0.08 });
const unfunded = sum(NORTHFIELD.classes.map((c) => c.unfunded ?? 0));
const spending = NORTHFIELD.spendingRate * NORTHFIELD.trailingAverage;
const liq = AL.liquidityCoverage({
  liquid: [{ name: 'Public equity', value: cls.publicEquity.actual * NORTHFIELD.total, shock: -0.30 }, { name: 'Bonds', value: cls.bonds.actual * NORTHFIELD.total, shock: 0.03 }, { name: 'Cash', value: cls.cash.actual * NORTHFIELD.total, shock: 0 }],
  spending, capitalCalls: 0.35 * unfunded, distributions: 0.05 * privateValue,
});

// ================================================================ DERIVED: every figure the lessons quote
export const DERIVED = {
  northfield: {
    total: NORTHFIELD.total, spending, unfunded, privateValue, privateShare: privateValue / NORTHFIELD.total,
    byClass: Object.fromEntries(NORTHFIELD.classes.map((c) => [c.id, { value: c.actual * NORTHFIELD.total, policyValue: c.policy * NORTHFIELD.total, gap: c.actual - c.policy }])),
    denominator: denom, liquidity: liq,
  },
  ironbridge: {
    share: ibShare, fund: ibFF, lp: ibLP, multiples: ibM, irr: ibIrr, grossToNet: ibG2N, bridge: ibBridge, dealStats: ibDealStats,
    pme: { ks: ibPme.ks.pme, directAlpha: ibPme.da.alpha, lnIrr: ibPme.ln.pmeIrr, lnSpread: ibPme.ln.spread, lnNav: ibPme.ln.lnNav },
    feesTotal: ibFF.fees.total, offsetTotal: ibFF.fees.offsetTotal, contributedFund: sum(ibFF.contributions.map((c) => c.amount)), dealsCost: sum(IB.deals.map((d) => d.equity0)),
    unrealisedGross: ibFF.unrealised, accruedCarry: ibLP.accruedCarry, carryPaid: ibLP.carryPaid, navNorthfield: ibLP.nav.value, secondaryPrice: IB.secondaryBid * ibLP.nav.value,
    tiers: ibLP.liquidation.tiers, profitFund: ibLP.liquidation.profit, gpShareOfProfit: ibLP.liquidation.gp / ibLP.liquidation.profit,
  },
  larkspur: {
    share: lkShare, fund: lkFF, lp: lkLP, multiples: lkM, irr: lkIrr, power: lkPower,
    pme: { ks: lkPme.ks.pme, directAlpha: lkPme.da.alpha, lnIrr: lkPme.ln.pmeIrr, lnSpread: lkPme.ln.spread },
    cost: sum(LK.companies.map((c) => c.cost)), value: sum(LK.companies.map((c) => c.value)), failed: LK.companies.filter((c) => c.status === 'failed').length,
    accruedCarry: lkLP.accruedCarry, carryPaid: lkLP.carryPaid, navNorthfield: lkLP.nav.value,
  },
  brewbox: {
    cap: bbCap, classes: bbClasses, common: bbCommon, exits: bbExits,
    seriesAPrice: bbCap.rounds[2].price, postMoney: bbCap.rounds[2].postMoney, shares: bbFinal.shares,
    foundersOwn: bbFinal.holders.find((h) => h.name === 'Founders').ownership, poolOwn: bbFinal.holders.find((h) => h.name === 'Option pool').ownership,
    larkspurShares: bbLarkspurShares, larkspurOwn: bbLarkspurShares / bbFinal.shares, larkspurInvested: sum(bbFinal.holders.filter((h) => h.name === 'Larkspur Ventures IV').map((h) => h.invested)),
    prefStack: sum(bbClasses.map((c) => c.invested)), f10Value: F10D.brewbox.value,
    survival: AL.survivalAdjusted({ exitValue: F10_BREWBOX.ifSurvives, survival: F10_BREWBOX.survival, failValue: F10_BREWBOX.ifFails }),
  },
  tern: { loan: tnLoan, expectedLoss: tnEl, levered: tnLev, unlevered: tnUnlev, leverageAdds: tnLev.net - tnUnlev.net, floorBinds: tnBase0, costOfLeverage: TERN.fund.costOfLeverage },
  hedgeFunds: {
    stats: hfS, regression: hfReg, fundOfFunds: fof,
    gross: Object.fromEntries(['saltire', 'kittiwake', 'meridian'].map((id) => [id, ann(hfGross(id))])),
    feeDrag: Object.fromEntries(['saltire', 'kittiwake', 'meridian'].map((id) => [id, ann(hfGross(id)).mean - hfS[id].mean])),
    fofExtraFee: AL.annualise.geometric(AL.geometric(fof.portfolio)) - hfS.fundOfFunds.mean,
    kittiwake: kwArb,
  },
  riverside: { irr: rvIrr, goingInCap: RV.noi / RV.price, noiPath: rvNoiPath, sameCap: rvSameCap, highRate: rvHighRate, exitValue: rvIrr.sale },
  calloway: { ffo: cwFfo, affo: cwAffo, ffoPerShare: cwFfo / CW.shares, affoPerShare: cwAffo / CW.shares, priceToFfo: CW.price / (cwFfo / CW.shares), nav: cwNav.nav, premium: cwNav.premium, grossAssets: cwNav.grossAssets, impliedCap: CW.noi / (CW.price * CW.shares + CW.debt - CW.otherAssets) },
  coffee: { roll: cfRoll, curve: cfCurve, collateralRates: qBills, fullCarryDec, contangoDec: COFFEE.curve[2].price / COFFEE.curve[0].price - 1 },
  sedgeValley: { value: svVal.value, equity: svVal.equity, flows: svVal.flows, at8: svHigh.value, flat: svFlat.value },
  commodities: {
    monthly: { commodity: ann(SERIES.commodity), market: ann(SERIES.market), bonds: ann(SERIES.bonds), reit: ann(SERIES.reit), bills: ann(SERIES.bills) },
    corrMarket: corr(SERIES.commodity, SERIES.market), corrMarketYearly: corr(yCom, yMkt), corrInflationYearly: corr(yCom, yInfl), corrBondsInflationYearly: corr(yBond, yInfl), corrMarketInflationYearly: corr(yMkt, yInfl),
    yearly: { inflation: yInfl, commodity: yCom, market: yMkt }, corrReitMarket: corr(SERIES.reit, SERIES.market),
  },
  smoothing: {
    re: { rho: reRho, volTrue: qVol(reTrue), volReported: qVol(reRep), volUnsmoothed: qVol(reUns), volUnsmoothedEst: qVol(reUnsEst), ratio: qVol(reRep) / qVol(reUns), theory: AL.smoothedVolRatio({ rho: SMOOTHING.re }).theory, meanReported: AL.mean(reRep) * 4, sharpeReported: qSharpe(reRep, qBillsAll), sharpeUnsmoothed: qSharpe(reUns, qBillsAll.slice(1)), corrMarketReported: corr(reRep, qMkt), corrMarketUnsmoothed: corr(reUns, qMkt.slice(1)), corrReitReported: corr(reRep, qReit), corrReitUnsmoothed: corr(reUns, qReit.slice(1)), volReit: qVol(qReit) },
    pe: { rho: peRho, volTrue: qVol(peTrue), volReported: qVol(peRep), volUnsmoothed: qVol(peUns), ratio: qVol(peRep) / qVol(peUns), sharpeReported: qSharpe(peRep, qBillsAll), sharpeUnsmoothed: qSharpe(peUns, qBillsAll.slice(1)), corrMarketReported: corr(peRep, qMkt), corrMarketUnsmoothed: corr(peUns, qMkt.slice(1)), volMarket: qVol(qMkt) },
    survivorship: surv, survivorshipFunds: survF, backfill: back, dbFunds: dbFunds.length, dbDead: dbFunds.filter((f) => !f.live).length,
  },
  pacing: { ta: taExample, credit: { plan0: cpPlan0, horizon: cpSolve } },
};

// ================================================================ IDENTITIES
const f06Col = (name) => F06_RETURNS.map((r) => r[F06_COLUMNS.indexOf(name)]);
const D = DERIVED;
export const IDENTITIES = [
  // earlier courses
  ['F06: the first 180 months of bills, market and bonds are F06’s simulated returns exactly', ['bills', 'market', 'bonds'].every((c) => f06Col(c).every((x, i) => x === SERIES[c][i])) && f06Col('month').every((m, i) => m === MONTHS[i])],
  ['F09: each calendar year 2025–2028 of monthly inflation compounds to F09’s CPI ratio (to 0.001%)', [2025, 2026, 2027, 2028].every((y) => { const i0 = MONTHS.indexOf(`${y}-01`); return Math.abs(SERIES.inflation.slice(i0, i0 + 12).reduce((p, x) => p * (1 + x), 1) - F09_CPI[y + 1] / F09_CPI[y]) < 1e-5; })],
  ['F09: the short rate is the 3-month benchmark, 3.85%, and the June 2029 bill return is 3.85% a year', SHORT_RATE === 0.0385 && near(SERIES.bills.at(-1) * 12, 0.0385, 1e-3)],
  ['F09: Tern’s default rate is the B row’s first year (3.5%) and its recovery the senior secured loan rate (65%)', TERN.pd === 0.035 && TERN.recovery === 0.65 && near(D.tern.expectedLoss, 0.01225, 1e-12)],
  ['F10: MARKET is F10’s (4.83% and 5.5%); Ironbridge Capital is F10’s LBO sponsor', MARKET.rf === 0.0483 && MARKET.mrp === 0.055 && IB.manager === 'Ironbridge Capital'],
  ['F10: Kittiwake’s spread uses F10’s $38.00 offer, completion on 31 December 2029, Morrow’s $36.90 on 30 June 2029, its $29.00 undisturbed price and half its $0.75 dividend', KP.offer === 38 && KP.completes === '31 December 2029' && KP.price === 36.9 && KP.undisturbed === 29 && KP.dividends === 0.375],
  ['F10: Brewbox keeps its 2028 figures, survival chance and values; F10’s value is 45% × $60m + 55% × $1m', BREWBOX.revenue2028 === 6 && BREWBOX.ebitda2028 === -4.5 && BREWBOX.cash === 8 && BREWBOX.burn === 5 && near(D.brewbox.survival.expected, F10D.brewbox.value, 1e-12)],
  ['F08: the coffee contract is F08’s 5,000 kg contract; December is within 1% of full carry with F08’s storage cost', COFFEE.size === 5000 && Math.abs(COFFEE.curve[2].price / D.coffee.fullCarryDec - 1) < 0.01],
  ['F06: Ana’s $5,000 account and $400 a month', ANA.lump === 5000 && ANA.monthly === 400],
  // Northfield
  ['Northfield: policy and actual weights each sum to 100%', near(sum(NORTHFIELD.classes.map((c) => c.policy)), 1, 1e-12) && near(sum(NORTHFIELD.classes.map((c) => c.actual)), 1, 1e-12)],
  ['Northfield: buyouts are overweight (17.5% against 15%); private credit and real assets underweight', cls.buyouts.actual > cls.buyouts.policy && cls.privateCredit.actual < cls.privateCredit.policy && cls.realAssets.actual < cls.realAssets.policy],
  ['Northfield: the hedge-fund managers add up to the 12% (= $288 million)', near(hfWsum, cls.hedgeFunds.actual * NORTHFIELD.total, 1e-12)],
  ['Northfield: the real-asset holdings make its 5%; the illiquid assets are $1,008m (42%)', near(REAL_ASSETS_HOLDINGS.infrastructureFund.value + REAL_ASSETS_HOLDINGS.commodityFund.value, cls.realAssets.actual * NORTHFIELD.total, 1e-12) && near(privateValue, 1008, 1e-9)],
  ['Northfield: the liquid assets cover a stress year’s spending and calls more than twice', D.northfield.liquidity.coverage > 2],
  // Ironbridge IV
  ['Ironbridge: Northfield owns 2% of the fund; deals cost $1,865m and are worth $3,905.5m', near(ibShare, 0.02, 1e-15) && D.ironbridge.dealsCost === 1865 && near(sum(IB.deals.map((d) => d.equity1)), 3905.5, 1e-12)],
  ['Ironbridge: the value bridge adds up (EBITDA growth $1,506m + multiple $304.5m + debt paydown $230m = $2,040.5m)', near(ibBridge.total.ebitdaGrowth, 1506) && near(ibBridge.total.multiple, 304.5) && near(ibBridge.total.deleveraging, 230) && near(ibBridge.total.gain, 2040.5)],
  ['Ironbridge: all three sources add value and EBITDA growth is the largest', ibBridge.total.ebitdaGrowth > ibBridge.total.multiple && ibBridge.total.multiple > 0 && ibBridge.total.deleveraging > 0],
  ['Ironbridge: two of seven deals lost money; the loss ratio is (275 + 160) ÷ 1,865', ibDealStats.lossCount === 2 / 7 && near(ibDealStats.lossRatio, 435 / 1865, 1e-12)],
  ['Ironbridge: the fund called less than its commitment', D.ironbridge.contributedFund < IB.size],
  ['Ironbridge: LP + GP = every distribution, the hypothetical sale included', near(ibLP.liquidation.lp + ibLP.liquidation.gp, ibLP.liquidation.distributed, 1e-12)],
  ['Ironbridge: with a full catch-up and enough profit, the GP’s carry is exactly 20% of the profit', near(D.ironbridge.gpShareOfProfit, 0.2, 1e-9)],
  ['Ironbridge: net IRR below gross IRR and net TVPI below gross MOIC', ibG2N.netIrr < ibG2N.grossIrr && ibG2N.netTvpi < ibG2N.grossMoic],
  ['Ironbridge: DPI + RVPI = TVPI; it beat the market (KS-PME above 1, direct alpha above 0)', near(ibM.dpi + ibM.rvpi, ibM.tvpi, 1e-14) && ibPme.ks.pme > 1 && ibPme.da.alpha > 0],
  ['Ironbridge and Larkspur: the Long–Nickels index NAV is negative (they paid out more than an index investment could have, near the market’s 2024 low), so that method breaks down here', ibPme.ln.negativeNav && lkPme.ln.negativeNav],
  ['Ironbridge: second quartile for 2019 buyouts on net IRR and TVPI (between the median and the top quartile)', ibIrr > BENCHMARKS.buyout2019.irr.median && ibIrr < BENCHMARKS.buyout2019.irr.q1 && ibM.tvpi > BENCHMARKS.buyout2019.tvpi.median && ibM.tvpi < BENCHMARKS.buyout2019.tvpi.q1],
  // Larkspur III
  ['Larkspur III: 22 companies cost $314m; the two largest make more than 70% of the value (the power law)', LK.companies.length === 22 && D.larkspur.cost === 314 && lkPower.topShare > 0.7],
  ['Larkspur III: 10 of 22 failed and more than half returned less than cost', D.larkspur.failed === 10 && lkPower.belowCost > 0.5],
  ['Larkspur III: DPI + RVPI = TVPI; KS-PME above 1', near(lkM.dpi + lkM.rvpi, lkM.tvpi, 1e-14) && lkPme.ks.pme > 1],
  ['Larkspur III: top quartile for 2018 venture on TVPI but only second quartile on IRR (its big win came late)', lkM.tvpi > BENCHMARKS.venture2018.tvpi.q1 && lkIrr > BENCHMARKS.venture2018.irr.median && lkIrr < BENCHMARKS.venture2018.irr.q1],
  // Brewbox
  ['Brewbox: ownership sums to 1 after every round; the pool is 10% after the A', bbCap.rounds.every((r) => near(sum(r.holders.map((h) => h.ownership)), 1, 1e-12)) && near(D.brewbox.poolOwn, 0.10, 1e-12)],
  ['Brewbox: each round is priced above the last (no down round): $0.50, $1.00, $1.10', near(bbCap.rounds[0].price, 0.5) && near(bbCap.rounds[1].price, 1.0) && near(bbCap.rounds[2].price, 1.1)],
  ['Brewbox: the exit waterfall pays exactly the exit value at every exit', bbExits.every((e) => near(e.total, e.exitValue, 1e-12))],
  ['Brewbox: at $1m everything goes to the Series A; at $60m every class converts', bbExits[0].classes[0].payout === 1 && bbExits[0].common === 0 && bbExits.find((e) => e.exitValue === 60).classes.every((c) => c.converts)],
  ['Brewbox: the post-money ($44m) is well above F10’s probability-weighted value of the equity', D.brewbox.postMoney > 1.4 * F10D.brewbox.value],
  // Tern
  ['Tern: the loan yields about 10.4% to its expected life, the floor does not bind at 3.85% but does at 0.5%', Math.abs(tnLoan.yield - 0.104) < 0.001 && tnLoan.coupon === SHORT_RATE + 0.0575 && near(tnBase0.coupon, 0.01 + 0.0575, 1e-12)],
  ['Tern: leverage adds to the net return because the loans earn more than the facility costs', tnLoan.effective - tnEl > TERN.fund.costOfLeverage && tnLev.net > tnUnlev.net],
  // hedge funds
  ['Kittiwake: the implied probability of completion is between 85% and 95%; a break loses about 16%', kwArb.impliedProbability > 0.85 && kwArb.impliedProbability < 0.95 && Math.abs(kwArb.breakReturn + 0.16) < 0.01],
  ['Kittiwake: the price reprices at the implied probability', near((kwArb.impliedProbability * (KP.offer + KP.dividends) + (1 - kwArb.impliedProbability) * (KP.fallback + KP.dividends)) / (1 + KP.rate) ** kwArb.years, KP.price, 1e-12)],
  ['Hedge funds: Saltire’s market beta is close to its 40% net long; the crisis month: Saltire and Kittiwake lose, Meridian gains', hfReg.saltire.betas[0].beta > 0.3 && hfReg.saltire.betas[0].beta < 0.5 && hfS.saltire.crisis < 0 && hfS.kittiwake.crisis < 0 && hfS.meridian.crisis > 0],
  ['Hedge funds: Kittiwake has negative skew, Meridian positive skew', hfS.kittiwake.skew < 0 && hfS.meridian.skew > 0],
  ['Hedge funds: the high-water mark never falls; net is below gross for every fund', ['saltire', 'kittiwake', 'meridian'].every((id) => hfNet[id].hwm.every((m, i) => i === 0 || m >= hfNet[id].hwm[i - 1]) && hfNet[id].netGrowth < hfNet[id].grossGrowth)],
  ['Hedge funds: the fund of funds returns less than holding the three funds directly', hfS.fundOfFunds.mean < AL.annualise.geometric(AL.geometric(fof.portfolio))],
  // real estate
  ['Riverside: going-in cap rate 5.5%; LTV 55%; DSCR about 1.38; debt yield 10%', near(D.riverside.goingInCap, 0.055, 1e-12) && near(rvIrr.ltv, 0.55, 1e-12) && Math.abs(rvIrr.dscr - 1.38) < 0.01 && near(rvIrr.debtYield, 0.10, 1e-12)],
  ['Riverside: levered IRR above unlevered because the unlevered IRR beats the 5.95% loan rate; year-one cash-on-cash below the cap rate', rvIrr.leveredIrr > rvIrr.unleveredIrr && rvIrr.unleveredIrr > RV.loan.rate && rvIrr.cashOnCash < D.riverside.goingInCap],
  ['Riverside: at a 7.5% loan rate leverage hurts (levered IRR below unlevered)', rvHighRate.leveredIrr < rvHighRate.unleveredIrr],
  ['Real estate: Ashgrove, the Riverside equity and the REIT fund make Northfield’s 9.5% (within $0.5m)', Math.abs(ASHGROVE.northfield + rvIrr.equity + REAL_ESTATE_HOLDINGS.reitFund.value - cls.realEstate.actual * NORTHFIELD.total) < 0.5],
  ['Calloway: FFO $345m, AFFO $290m; the shares trade at a discount to NAV', cwFfo === 345 && cwAffo === 290 && cwNav.premium < 0],
  // commodities and infrastructure
  ['Coffee: contango all along the roll and the curve, so the roll yield is negative; total = spot + roll + collateral + interaction', COFFEE.rolls.every((r) => r.next > r.spot) && cfRoll.roll < 0 && near(cfRoll.spot + cfRoll.roll + cfRoll.collateral + cfRoll.interaction, cfRoll.total, 1e-14)],
  ['Commodities: correlation with the market below 0.35 (monthly) and positive with inflation (yearly), unlike bonds and shares', D.commodities.corrMarket < 0.35 && D.commodities.corrInflationYearly > 0.2 && D.commodities.corrBondsInflationYearly < D.commodities.corrInflationYearly && D.commodities.corrMarketInflationYearly < D.commodities.corrInflationYearly],
  ['Sedge Valley: the concession is worth more than its debt; a 1-point higher discount rate lowers it', svVal.value > SV.debt && svHigh.value < svVal.value],
  // smoothing and bias
  ['Smoothing: the property fund’s reported returns have first-order autocorrelation near 0.6 (0.45–0.75)', reRho > 0.45 && reRho < 0.75],
  ['Smoothing: unsmoothing with ρ = 0.6 gives back the true series (to rounding) and roughly doubles the volatility', reUns.every((x, i) => Math.abs(x - reTrue[i + 1]) < 1e-4) && D.smoothing.re.volUnsmoothed / D.smoothing.re.volReported > 1.8 && D.smoothing.re.volUnsmoothed / D.smoothing.re.volReported < 2.2],
  ['Smoothing: unsmoothing raises the buyout portfolio’s volatility and its correlation with the market, and lowers its Sharpe ratio', D.smoothing.pe.volUnsmoothed > 1.5 * D.smoothing.pe.volReported && D.smoothing.pe.corrMarketUnsmoothed > D.smoothing.pe.corrMarketReported && D.smoothing.pe.sharpeUnsmoothed < D.smoothing.pe.sharpeReported],
  ['Bias: live funds report higher returns than all funds; backfilled years are higher than live-reported ones', surv.bias > 0 && back.backfilled > back.reported],
  ['Bias: the database has 200 funds, some dead', dbFunds.length === 200 && D.smoothing.dbDead > 30],
  // pacing
  ['Pacing: the private-credit funds’ NAV ($156m) and unfunded commitments ($95m) are Northfield’s', near(sum(CREDIT_PACING.existing.map((e) => e.start.nav)), cls.privateCredit.actual * NORTHFIELD.total, 1e-12) && near(sum(CREDIT_PACING.existing.map((e) => e.commitment - e.start.paidIn)), cls.privateCredit.unfunded, 1e-12)],
  ['Pacing: the Takahashi–Alexander example calls the whole commitment and has a J-curve', near(taExample.totalContributed, 100, 1e-12) && Math.min(...taExample.rows.map((r) => r.cumulativeNet)) < taExample.rows[0].cumulativeNet],
  ['Pacing: with no new commitments private credit falls below its 7% target; the solved commitment reaches it in year 4', cpPlan0.rows[3].weight < CREDIT_PACING.target && near(cpSolve.plan.rows[3].weight, CREDIT_PACING.target, 1e-8)],
  ['Denominator effect: a 25% fall in public assets raises the private share', denom.after > denom.before],
];

// ================================================================ LESSON SECTIONS — append below this line
// Each lesson's agent may add figures its lesson needs (and only those), in a section headed
// '// ---- module N, lesson M: <slug>', above the PROJECT ONLY section. Never retype a figure defined above.

// ================================================================ PROJECT ONLY: Calder Ridge Fund III (lessons must not use this)
/** Calder Ridge Partners (fictional; F10's project buyer). Fund I (2015) and Fund II (2020): deals ($ millions of fund
 *  equity at cost and realised proceeds or the 30 June 2029 mark) and terms. Fund II uses a subscription credit line:
 *  each capital call comes four quarters after the investment it pays for, with the line's interest (benchmark + 1.75%)
 *  added to the call. */
export const CALDER = {
  name: 'Calder Ridge Partners', fictional: true,
  fundI: {
    name: 'Calder Ridge Fund I', vintage: 2015, size: 600, firstFee: '2015-06-30',
    terms: { fee: 0.02, investmentPeriod: 5, stepDown: { rate: 0.015, basis: 'invested' }, offset: 1.0, transactionFee: 0.01, pref: 0.08, catchUp: 1.0, carry: 0.20 },
    deals: [
      { name: 'Ardley Brands', entry: '2015-09-30', cost: 80, exit: '2019-12-31', value: 215 },
      { name: 'Coldharbour Freight', entry: '2016-03-31', cost: 95, exit: '2020-09-30', value: 205 },
      { name: 'Nethercott Care', entry: '2016-09-30', cost: 70, exit: '2021-06-30', value: 190 },
      { name: 'Ruskin Components', entry: '2017-06-30', cost: 85, exit: '2022-12-31', value: 55 },
      { name: 'Highgate Labs', entry: '2018-03-31', cost: 75, exit: '2023-06-30', value: 230 },
      { name: 'Sandling Foods', entry: '2018-12-31', cost: 90, exit: '2024-09-30', value: 175 },
      { name: 'Wexcombe Tools', entry: '2019-09-30', cost: 60, exit: null, value: 110 },
    ],
  },
  fundII: {
    name: 'Calder Ridge Fund II', vintage: 2020, size: 1_100, firstFee: '2020-09-30', subscriptionLine: { lag: 4, rate: SHORT_RATE + 0.0175 },
    terms: { fee: 0.02, investmentPeriod: 5, stepDown: { rate: 0.015, basis: 'invested' }, offset: 1.0, transactionFee: 0.01, pref: 0.08, catchUp: 1.0, carry: 0.20 },
    deals: [
      { name: 'Ellery Health', entry: '2021-03-31', cost: 140, exit: '2024-12-31', value: 420 },
      { name: 'Tarrant Packaging', entry: '2022-03-31', cost: 150, exit: null, value: 420 },
      { name: 'Midwinter Software', entry: '2022-09-30', cost: 120, exit: null, value: 410 },
      { name: 'Fallow Agri', entry: '2023-03-31', cost: 130, exit: null, value: 190 },
      { name: 'Penrose Logistics', entry: '2023-09-30', cost: 160, exit: null, value: 490 },
      { name: 'Ingram Clinics', entry: '2024-06-30', cost: 140, exit: null, value: 360 },
      { name: 'Quaystone Engineering', entry: '2025-03-31', cost: 120, exit: null, value: 260 },
    ],
  },
};
/** Fund III's proposed terms and the manager's gross case: deals by year (years from the first close, 1 January 2030),
 *  $ millions of fund equity. */
export const FUND_III = {
  name: 'Calder Ridge Fund III', size: 1_500, firstClose: '2030-01-01',
  terms: { fee: 0.02, feeBasis: 'commitments', investmentPeriod: 5, stepDown: { rate: 0.015, basis: 'invested' }, offset: 1.0, pref: 0.08, catchUp: 1.0, carry: 0.20, style: 'european', life: 10 },
  grossCase: [
    { name: 'deal 1', t: 0.5, cost: 220, exitT: 5.0, moic: 2.6 }, { name: 'deal 2', t: 1.0, cost: 250, exitT: 5.5, moic: 2.2 },
    { name: 'deal 3', t: 1.5, cost: 230, exitT: 6.5, moic: 1.0 }, { name: 'deal 4', t: 2.0, cost: 240, exitT: 7.0, moic: 3.0 },
    { name: 'deal 5', t: 3.0, cost: 220, exitT: 8.0, moic: 2.4 }, { name: 'deal 6', t: 4.0, cost: 190, exitT: 9.0, moic: 2.0 },
  ],
};
/** Northfield's buyout pacing inputs (project): its existing buyout funds as three vintage groups (Takahashi–Alexander
 *  specs), other buyout commitments it plans each year, and the plan's assumptions. */
export const NORTHFIELD_PACING = {
  totalAssets: NORTHFIELD.total, growth: 0.035, target: 0.15, years: 10, otherCommitments: 50, firstYearAtTarget: 3,
  fund: { contributionRates: [0.25, 0.333, 0.5, 0.5, 0.5, 1.0], bow: 2.5, growth: 0.11, yield: 0, life: 12 },
  existing: [
    { name: '2016–2018 funds', commitment: 220, contributionRates: [0.25, 0.333, 0.5, 0.5, 0.5, 1.0], bow: 2.5, growth: 0.11, yield: 0, life: 12, start: { age: 11, nav: 95, paidIn: 220 } },
    { name: '2019–2021 funds (with Ironbridge IV)', commitment: 260, contributionRates: [0.25, 0.333, 0.5, 0.5, 0.5, 1.0], bow: 2.5, growth: 0.11, yield: 0, life: 12, start: { age: 8, nav: 205, paidIn: 240 } },
    { name: '2022–2026 funds', commitment: 340, contributionRates: [0.25, 0.333, 0.5, 0.5, 0.5, 1.0], bow: 2.5, growth: 0.11, yield: 0, life: 12, start: { age: 4, nav: 120, paidIn: 130 } },
  ],
  stress: { publicShock: -0.30, callShare: 0.35, distributionShare: 0.05 },
};

// ---- track record
function calderFund(F, { line = false } = {}) {
  const ff = fundFlows({ size: F.size, terms: F.terms, firstFee: F.firstFee, deals: F.deals, cost: (d) => d.cost, proceeds: (d) => d.value });
  const lp = lpSide(ff, F.terms, 1);      // the whole LP base
  let flows = lp.flows;
  if (line) {
    // the line pays each call and the LPs repay it, with interest, `lag` quarters later; calls not yet due at the
    // reporting date are owed to the line and come off the NAV (the waterfall is kept as it would be without the line)
    const qs = ff.quarters, { lag, rate } = F.subscriptionLine;
    let owed = 0;
    flows = [];
    for (const f of lp.flows) {
      if (f.cf >= 0) { flows.push(f); continue; }
      const i = qs.indexOf(f.date);
      if (i + lag < qs.length) flows.push({ date: qs[i + lag], cf: f.cf * (1 + rate) ** (lag / 4) });
      else owed += -f.cf * (1 + rate) ** AL.yearFrac(f.date, REPORTING_DATE);
    }
    flows.sort((x, y) => (x.date < y.date ? -1 : x.date > y.date ? 1 : x.cf - y.cf));
    return { ff, lp, flows, nav: { date: REPORTING_DATE, value: lp.nav.value - owed }, owed };
  }
  return { ff, lp, flows, nav: lp.nav };
}
const measure = ({ flows, nav }) => ({
  irr: AL.xirr([...flows, { date: nav.date, cf: nav.value }]), m: AL.fundMultiples({ flows, nav: nav.value }),
  ks: AL.ksPme({ flows, nav, index: MARKET_INDEX }).pme, da: AL.directAlpha({ flows, nav, index: MARKET_INDEX }).alpha,
});
const cI = calderFund(CALDER.fundI), cII = calderFund(CALDER.fundII), cIIline = calderFund(CALDER.fundII, { line: true });
const cIm = measure(cI), cIIm = measure(cII), cIIlm = measure(cIIline);
const c2Rep = PROJECT_CALDER_II.reported, c2Rho = AL.autocorr(c2Rep), c2Uns = AL.geltnerUnsmooth(c2Rep, c2Rho);

// ---- Fund III's gross case to net
const F3 = FUND_III;
const f3Years = 10;
const f3Contrib = [], f3Dist = [];
F3.grossCase.forEach((d) => { f3Contrib.push({ t: d.t, amount: d.cost }); f3Dist.push({ t: d.exitT, amount: d.cost * d.moic }); });
const f3Inv = Array.from({ length: f3Years * 4 }, (_, k) => sum(F3.grossCase.filter((d) => d.t <= k / 4 && d.exitT > k / 4).map((d) => d.cost)));
const f3Fees = AL.managementFees({ commitment: F3.size, rate: F3.terms.fee, investmentPeriod: F3.terms.investmentPeriod, stepDown: F3.terms.stepDown, invested: f3Inv, periods: f3Years * 4, freq: 4 });
f3Fees.fees.forEach((fee, k) => f3Contrib.push({ t: k / 4, amount: fee }));
const f3W = AL.waterfall({ contributions: f3Contrib, distributions: f3Dist, pref: F3.terms.pref, catchUp: F3.terms.catchUp, carry: F3.terms.carry });
const f3GrossFlows = Array.from({ length: 41 }, () => 0), f3NetFlows = Array.from({ length: 41 }, () => 0);
F3.grossCase.forEach((d) => { f3GrossFlows[Math.round(d.t * 4)] -= d.cost; f3GrossFlows[Math.round(d.exitT * 4)] += d.cost * d.moic; });
f3Contrib.forEach((c) => { f3NetFlows[Math.round(c.t * 4)] -= c.amount; });
f3W.rows.forEach((r) => { f3NetFlows[Math.round(r.t * 4)] += r.lp; });
const qIrr = (cf) => (1 + AL.irr(cf)) ** 4 - 1;
const f3Gross = { irr: qIrr(f3GrossFlows), moic: sum(F3.grossCase.map((d) => d.cost * d.moic)) / sum(F3.grossCase.map((d) => d.cost)) };
const f3Net = { irr: qIrr(f3NetFlows), tvpi: f3W.lp / f3W.contributed };

// ---- pacing: the largest Fund III commitment that keeps buyouts at or below 15% from year 3 on
const NP = NORTHFIELD_PACING;
const npPlan = (c) => AL.pacing({ totalAssets: NP.totalAssets, growth: NP.growth, target: NP.target, years: NP.years, existing: NP.existing, fund: NP.fund, commitments: Array.from({ length: NP.years }, (_, i) => NP.otherCommitments + (i === 0 ? c : 0)) });
const npMaxFrom = (c) => Math.max(...npPlan(c).rows.slice(NP.firstYearAtTarget - 1).map((r) => r.weight));
const npMax = AL.solve((c) => npMaxFrom(c) - NP.target, 0, 600, 1e-10);
const npNav0 = sum(NP.existing.map((e) => e.start.nav));
const npUnfunded0 = sum(NP.existing.map((e) => e.commitment - e.start.paidIn));

export const PROJECT_DERIVED = {
  fundI: { ...cIm, lp: cI.lp },
  fundII: { ...cIIm, lp: cII.lp, withLine: cIIlm, lineOwed: cIIline.owed, irrBoostFromLine: cIIlm.irr - cIIm.irr, unrealisedShare: cIIm.m.unrealisedShare },
  fundIIReturns: { rho: c2Rho, volReported: AL.sd(c2Rep) * 2, volUnsmoothed: AL.sd(c2Uns) * 2, unsmoothed: c2Uns },
  fundIII: { fees: f3Fees.total, waterfall: f3W, gross: f3Gross, net: f3Net, feeLoadIrr: f3Gross.irr - f3Net.irr, carry: f3W.gp },
  pacing: { maxCommitment: npMax, plan: Number.isFinite(npMax) ? npPlan(npMax) : null, planZero: npPlan(0), nav0: npNav0, unfunded0: npUnfunded0 },
};
IDENTITIES.push(
  ['project: Fund II’s subscription line lifts its IRR by several points without changing its multiple much', PROJECT_DERIVED.fundII.irrBoostFromLine > 0.02 && Math.abs(cIIlm.m.tvpi - cIIm.m.tvpi) < 0.1],
  ['project: Fund II is mostly unrealised (DPI below 0.5)', cIIlm.m.dpi < 0.5],
  ['project: Fund I is mature (DPI above 1.5)', cIm.m.dpi > 1.5],
  ['project: Fund III net IRR below gross; the waterfall pays out every dollar', f3Net.irr < f3Gross.irr && near(f3W.lp + f3W.gp, f3W.distributed, 1e-12)],
  ['project: the existing buyout NAV is $420m (17.5% of $2,400m), matching Northfield’s buyout weight', near(npNav0, cls.buyouts.actual * NORTHFIELD.total, 1e-12)],
  ['project: the existing buyout unfunded commitments are Northfield’s $230m', near(npUnfunded0, cls.buyouts.unfunded, 1e-12)],
  ['project: a Fund III commitment exists that keeps buyouts at or below 15% from year 3', Number.isFinite(npMax) && npMax > 0],
  ['project: DERIVED (lesson data) holds nothing of Calder Ridge', !Object.keys(D).some((k) => /calder|fund ?iii/i.test(k))],
);
