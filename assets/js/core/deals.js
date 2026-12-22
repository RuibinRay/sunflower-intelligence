// deals.js — the F10 Valuation, Mergers and Restructuring engine: free cash flow to the firm and to equity, discounted
// cash flow and adjusted present value, terminal values (Gordon, value driver, exit multiple) and what they imply, the
// bridge from enterprise value to equity value per share (treasury-stock method), young, cyclical and distressed firms
// (normalised earnings, probability-weighted values, equity as a call on the firm), multiples (calendarising, adjusted
// EBITDA, a regression of a multiple on growth, implied values), sum of the parts, mergers (synergies, premium, maximum
// price, exchange ratio, accretion and dilution), leveraged buyouts (sources and uses, the debt schedule with a cash
// sweep, IRR, MOIC, value-creation attribution, the highest entry multiple for a target IRR) and distress (Altman's Z,
// absolute priority with deficiency claims, a debt-for-equity plan, an exchange offer and its holdouts).
// Pure functions, no DOM. NPV and IRR stay in core/invest.js, the CAPM, beta and WACC in core/corpfin.js, the Gordon
// formula in core/valuation.js, Black–Scholes in core/fin.js, least squares in core/stats.js and bisection in
// core/fixedincome.js: they are imported here, not rewritten.
//
// Conventions (stated in the lessons):
// - rates are decimals a year, compounded annually; cash flows fall at the END of each year t = 1, 2, … unless
//   `mid: true` (each year's flow at t − ½). `offset` moves the valuation date into the first year: with offset ½ the
//   flows fall at t − ½ (a valuation on 30 June of a calendar-year forecast, with claims from the previous 31 December);
// - a terminal value is the value at the end of the last forecast year (time N − offset); with `mid: true` a Gordon
//   terminal value of mid-year flows is half a year earlier (N − ½ − offset), as in F07. An exit-multiple value is a
//   price at the year end: pass `tvTime` to place it;
// - tax on operating profit is tax × EBIT (a negative EBIT earns a credit, as for a firm with other profits) in fcff();
//   in the LBO, tax is never negative and losses are not carried forward (a stated simplification);
// - option-style rates (equityAsCall) are continuously compounded, as in F08;
// - amounts are in any one currency unit (the case uses $ millions); per-share figures divide by shares in the same
//   scale (millions of shares).
// Tested in tests/deals.test.mjs against an independent NumPy implementation (tests/make_fixtures_deals.py) and
// against identities that must hold.
import { npv, irr } from './invest.js?v=52';
import { capm, unleverBeta, releverBeta, wacc } from './corpfin.js?v=52';
import { gordon } from './valuation.js?v=52';
import { blackScholes } from './fin.js?v=52';
import { ols, normCdf } from './stats.js?v=52';
import { solve } from './fixedincome.js?v=52';

export { npv, irr, capm, unleverBeta, releverBeta, wacc, solve };

const sum = (a) => a.reduce((s, x) => s + x, 0);
const num = (x, d = 0) => (Number.isFinite(x) ? x : d);

// ================================================================ free cash flow and discounting
/** Free cash flow to the firm: EBIT × (1 − tax) + depreciation and amortisation − capital spending − increase in net
 *  working capital. The tax is on operating profit, as if the firm had no debt (the WACC carries the interest tax
 *  saving). */
export const fcff = ({ ebit, tax, da = 0, capex = 0, dNwc = 0 }) => ebit * (1 - tax) + da - capex - dNwc;

/** Free cash flow to equity: FCFF − interest × (1 − tax) + net borrowing (new debt − repayments). */
export const fcfe = ({ fcff: f, interest = 0, tax, netBorrowing = 0 }) => f - interest * (1 - tax) + netBorrowing;

/** Present value of `flows` (years 1…n) plus a terminal value `tv` at the end of year n. Returns each year's discount
 *  factor and PV, the sum, the PV of the terminal value, the total and the terminal value's share of it.
 *  rate: a number, or an array of rates for each year. See the conventions for `mid`, `offset` and `tvTime`. */
export function dcf({ flows, rate, tv = 0, mid = false, offset = 0, tvTime }) {
  const n = flows.length;
  const rates = Array.isArray(rate) ? rate : Array(n).fill(rate);
  const cum = [1];                                     // cum[t] = Π_{j≤t} (1 + r_j)^{-1}
  for (let t = 1; t <= n; t++) cum.push(cum[t - 1] / (1 + rates[t - 1]));
  // discount factor from the start of year 1 to time s (years), the rate of the year s falls in applying within it
  const fromStart = (s) => {
    if (s <= 0) return (1 + rates[0]) ** -s;
    const k = Math.min(n, Math.ceil(s - 1e-12));
    return cum[k - 1] * (1 + rates[k - 1]) ** -(s - (k - 1));
  };
  // the valuation date is `offset` years into year 1: discount to it, not to the start of the year
  const dfAt = (time) => fromStart(time + offset) / fromStart(offset);
  const rows = flows.map((cf, i) => {
    const time = i + 1 - offset - (mid ? 0.5 : 0);
    const df = dfAt(time);
    return { t: i + 1, time, cf, df, pv: cf * df };
  });
  const sumPv = sum(rows.map((r) => r.pv));
  const tTv = tvTime ?? (n - offset - (mid ? 0.5 : 0));
  const dfTv = dfAt(tTv);
  const pvTv = tv * dfTv;
  const value = sumPv + pvTv;
  return { rows, sumPv, tv, tvTime: tTv, dfTv, pvTv, value, tvShare: value ? pvTv / value : NaN };
}

/**
 * Adjusted present value: the firm as if all-equity (FCFF and an unlevered terminal value discounted at the unlevered
 * cost of capital ku) plus the present value of the interest tax shields.
 *   debtPath: debt at the end of years 0…N ([D0, D1, …, DN]); interest in year t = rd × D(t−1); shield = tax × interest.
 *   tsRate: the rate for the shields: rd (debt fixed in amount, the shields as safe as the debt; the default) or ku
 *   (debt rebalanced to the firm's value, the shields as risky as the firm).
 *   g: if given, the shields after year N grow at g for ever from tax × rd × DN (a growing perpetuity at tsRate).
 */
export function apv({ fcff: flows, ku, tvUnlevered = 0, tax, rd, debtPath, tsRate = rd, g = null, mid = false }) {
  const n = flows.length;
  const unlev = dcf({ flows, rate: ku, tv: tvUnlevered, mid });
  const shields = Array.from({ length: n }, (_, i) => tax * rd * debtPath[i]);
  const tsTv = g === null ? 0 : (tax * rd * debtPath[n]) / (tsRate - g);
  const ts = dcf({ flows: shields, rate: tsRate, tv: tsTv });
  return { unlevered: unlev.value, pvFcff: unlev.sumPv, pvTv: unlev.pvTv, shields, pvShields: ts.sumPv, pvShieldTv: ts.pvTv, taxShields: ts.value, value: unlev.value + ts.value };
}

// ================================================================ terminal value
/** Gordon growth terminal value: next year's cash flow ÷ (r − g), via core/valuation.js gordon(). NaN if r ≤ g. */
export function gordonTV({ cf1, r, g }) {
  const v = gordon({ d1: cf1, g, ke: r });
  return v.error ? NaN : v.value;
}
/** Value-driver (McKinsey) terminal value: NOPAT(N+1) × (1 − g ÷ RONIC) ÷ (r − g). Growth g needs reinvestment of
 *  g ÷ RONIC of NOPAT; when RONIC = r, growth adds nothing and the value is NOPAT ÷ r whatever g is. */
export function valueDriverTV({ nopat1, g, ronic, r }) {
  if (!(r > g) || !(ronic > 0)) return NaN;
  return (nopat1 * (1 - g / ronic)) / (r - g);
}
/** Reinvestment rate needed for growth g at a return on new invested capital RONIC: g ÷ RONIC. */
export const reinvestmentRate = ({ g, ronic }) => g / ronic;
/** Exit-multiple terminal value: the final year's metric (EBITDA, say) × the multiple. */
export const exitMultipleTV = ({ metric, multiple }) => metric * multiple;
/** The perpetual growth a terminal value implies: from next year's flow cf1, g = r − cf1 ÷ TV; from the final year's
 *  flow cfN (TV = cfN(1 + g) ÷ (r − g)), g = (TV × r − cfN) ÷ (TV + cfN). */
export function impliedGrowth({ tv, r, cf1, cfN }) {
  if (Number.isFinite(cfN)) return (tv * r - cfN) / (tv + cfN);
  return r - cf1 / tv;
}
/** The multiple a terminal value implies: TV ÷ the final year's metric. */
export const impliedMultiple = ({ tv, metric }) => tv / metric;
/** Share of a value that comes from the terminal value: PV(TV) ÷ (PV(forecast flows) + PV(TV)). */
export const tvShare = ({ pvTv, pvFlows }) => pvTv / (pvTv + pvFlows);

// ================================================================ enterprise value to equity value per share
/**
 * Enterprise value to equity value: − debt + cash − lease liabilities − minority (non-controlling) interests − pension
 * deficit − preferred equity + associates (investments not in the cash flows) − other claims. Every amount is what the
 * caller decides belongs (lease liabilities only if the cash flows are before rent; pensions after tax if the deficit's
 * funding is tax-deductible). Returns the equity value and the steps.
 */
export function equityBridge({ ev, debt = 0, cash = 0, leases = 0, minorities = 0, pensions = 0, associates = 0, preferred = 0, other = 0 }) {
  const steps = [
    ['Enterprise value', ev], ['Less debt', -debt], ['Plus cash', cash], ['Less lease liabilities', -leases],
    ['Less minority interests', -minorities], ['Less pension deficit', -pensions], ['Plus associates', associates],
    ['Less preferred equity', -preferred], ['Less other claims', -other],
  ].map(([label, amount]) => ({ label, amount }));
  return { equity: sum(steps.map((s) => s.amount)), steps, netDebt: debt - cash };
}

/**
 * Treasury-stock method at a share price: each in-the-money option (strike < price) is assumed exercised, and the
 * strike money buys back shares at the price. Returns the diluted share count, the net new shares and each tranche.
 * options: [{ n (number, same scale as shares), strike }].
 */
export function treasuryStock({ price, shares, options = [] }) {
  const rows = options.map(({ n, strike }) => {
    const itm = strike < price;
    const bought = itm ? (n * strike) / price : 0;
    return { n, strike, itm, exercised: itm ? n : 0, bought, net: itm ? n - bought : 0 };
  });
  const net = sum(rows.map((r) => r.net));
  return { shares, net, diluted: shares + net, rows };
}
/** Diluted shares by the treasury-stock method (a shortcut for treasuryStock().diluted). */
export const dilutedShares = (spec) => treasuryStock(spec).diluted;

/**
 * Value per share when the options' dilution depends on that value (a circular problem), solved in closed form:
 * value per share p satisfies p × (shares + Σ n − Σ n K ÷ p) = equity over the options in the money at p, so
 * p = (equity + Σ n K) ÷ (shares + Σ n). The set of options in the money is found by trying strikes from the lowest up
 * and keeping the set consistent with the p it gives (no iteration needed). Same answer as treasuryStock() at p.
 */
export function perShareValue({ equity, shares, options = [] }) {
  const sorted = [...options].sort((a, b) => a.strike - b.strike);
  let pick = 0, p = equity / shares;
  for (let k = 0; k <= sorted.length; k++) {
    const S = sorted.slice(0, k);
    const pk = (equity + sum(S.map((o) => o.n * o.strike))) / (shares + sum(S.map((o) => o.n)));
    const lowOk = k === 0 || sorted[k - 1].strike < pk;
    const highOk = k === sorted.length || sorted[k].strike >= pk;
    if (lowOk && highOk) { pick = k; p = pk; break; }
  }
  const ts = treasuryStock({ price: p, shares, options });
  return { perShare: p, diluted: ts.diluted, net: ts.net, inTheMoney: pick, basic: equity / shares };
}

// ================================================================ young, cyclical and distressed firms
/**
 * Normalised earnings for a cyclical firm: the average margin over a cycle × current revenue (method 'margin', the
 * default), or the average of the earnings themselves (method 'average'). margins / earnings: arrays over the cycle.
 */
export function normalisedEarnings({ revenue, margins, earnings, method = 'margin' }) {
  if (method === 'average') { const e = sum(earnings) / earnings.length; return { earnings: e, margin: Number.isFinite(revenue) ? e / revenue : NaN }; }
  const m = sum(margins) / margins.length;
  return { margin: m, earnings: m * revenue };
}
/** A probability-weighted value: survival × going-concern value + (1 − survival) × distress-sale value; or Σ p × value
 *  over `scenarios` [{ p, value }] (probabilities must add up to 1). */
export function probabilityWeighted({ survival, goingConcern, distressSale = 0, scenarios }) {
  if (scenarios) return sum(scenarios.map((s) => s.p * s.value));
  return survival * goingConcern + (1 - survival) * distressSale;
}
/**
 * Equity as a call option on the firm (Merton): the firm's assets V, debt as one zero-coupon claim of face D due in T
 * years, r continuously compounded, sigma the volatility of the assets. Equity = call(V, D); debt = V − equity; the
 * debt's yield and spread (continuously compounded) and the risk-neutral probability of default N(−d2).
 */
export function equityAsCall({ V, D, T, r, sigma }) {
  const c = blackScholes({ S: V, K: D, T, r, sigma, type: 'call' });
  if (c.error) return { error: c.error };
  const equity = c.call, debt = V - equity;
  const y = Math.log(D / debt) / T;
  return { equity, debt, d1: c.d1, d2: c.d2, yield: y, spread: y - r, pDefault: normCdf(-c.d2), delta: c.delta };
}

// ================================================================ multiples
/**
 * Calendarise a figure reported for financial years ending in month `fyEnd` (1–12) to the calendar year `year`:
 * (fyEnd ÷ 12) × the FY ending in `year` + ((12 − fyEnd) ÷ 12) × the FY ending in `year + 1`.
 * values: { [fyEndingYear]: amount }. A December year end returns the figure as it is.
 */
export function harmonise({ fyEnd, values, year }) {
  const w = fyEnd / 12;
  if (fyEnd === 12) return values[year];
  return w * values[year] + (1 - w) * values[year + 1];
}
/** Last twelve months: the last full financial year + this year to date − the same period last year. */
export const ltm = ({ fy, ytd, ytdPrior }) => fy + ytd - ytdPrior;
/**
 * Adjusted EBITDA: reported EBITDA + one-off expenses added back (a one-off gain is a negative entry) + operating lease
 * cost added back if `rent` is given (to compare with firms that report leases as debt; then lease liabilities count
 * as debt in EV) + stock-based pay only if `addBackStockPay` (many analysts do not: it is a real cost to shareholders).
 */
export function adjustedEbitda({ reported, oneOffs = [], rent = 0, stockPay = 0, addBackStockPay = false }) {
  const steps = [{ label: 'Reported EBITDA', amount: reported }, ...oneOffs.map((o) => ({ label: o.label, amount: o.amount }))];
  if (rent) steps.push({ label: 'Operating lease cost added back', amount: rent });
  if (addBackStockPay && stockPay) steps.push({ label: 'Stock-based pay added back', amount: stockPay });
  return { adjusted: sum(steps.map((s) => s.amount)), steps };
}
/**
 * Least-squares regression of a multiple on a driver across peers (stats.js ols): y = intercept + slope × x.
 * x and y: property names or functions of a peer. Returns slope, intercept, R², the standard error of the regression,
 * residuals, and predict(x).
 */
export function regressMultiple(peers, x, y) {
  const get = (f) => (typeof f === 'function' ? f : (p) => p[f]);
  const X = peers.map(get(x)), Y = peers.map(get(y));
  const fit = ols([X], Y);
  if (fit.error) return { error: fit.error };
  const [intercept, slope] = fit.beta;
  return { intercept, slope, r2: fit.r2, adjR2: fit.adjR2, se: fit.sigma, n: fit.n, x: X, y: Y, residuals: Array.from(fit.resid), tSlope: fit.coefs[1].t, predict: (v) => intercept + slope * v };
}
/** The value a multiple implies: multiple × metric; for an enterprise multiple, equity = value − net debt − other
 *  claims; per share ÷ shares. */
export function impliedValue({ multiple, metric, basis = 'ev', netDebt = 0, claims = 0, shares }) {
  const value = multiple * metric;
  const equity = basis === 'ev' ? value - netDebt - claims : value;
  return { value, equity, perShare: shares ? equity / shares : NaN };
}
/**
 * Sum of the parts: each segment's metric × its multiple (or a value given directly), less corporate costs not charged
 * to the segments capitalised at a multiple, then net debt and other claims. With `marketEv`, the conglomerate discount
 * 1 − market EV ÷ SOTP EV.
 */
export function sumOfParts({ segments, corporate = { cost: 0, multiple: 0 }, netDebt = 0, claims = 0, shares, marketEv }) {
  const rows = segments.map((s) => ({ ...s, ev: Number.isFinite(s.value) ? s.value : s.metric * s.multiple }));
  const corporateValue = -corporate.cost * corporate.multiple;
  const segmentsEv = sum(rows.map((r) => r.ev));
  const ev = segmentsEv + corporateValue;
  const equity = ev - netDebt - claims;
  return { rows, segmentsEv, corporateValue, ev, equity, perShare: shares ? equity / shares : NaN, discount: Number.isFinite(marketEv) ? 1 - marketEv / ev : NaN };
}

// ================================================================ mergers and acquisitions
/**
 * Present value of synergies. cost: run-rate pre-tax cost savings a year; revenue: run-rate extra revenue a year, worth
 * revenue × margin before tax; phaseIn: the share achieved in years 1, 2, … (a number array, or { cost, revenue }
 * arrays; 1 after the array ends); integration: one-off pre-tax costs in years 1, 2, …; all after tax at `tax`.
 * Synergies grow at g a year from year 1; after the explicit years (enough to reach the run rate and cover the
 * integration costs) a Gordon terminal value at g. rate: one discount rate, or { cost, revenue } (revenue synergies
 * are often riskier); integration costs are discounted at the cost rate.
 */
export function synergyNpv({ cost = 0, revenue = 0, margin = 0, phaseIn = [1], integration = [], tax, rate, g = 0, years }) {
  const pc = Array.isArray(phaseIn) ? phaseIn : phaseIn.cost, pr = Array.isArray(phaseIn) ? phaseIn : phaseIn.revenue;
  const rc = typeof rate === 'number' ? rate : rate.cost, rr = typeof rate === 'number' ? rate : rate.revenue;
  const H = years ?? Math.max(pc.length, pr.length, integration.length, 1);
  const at = (a, t) => (t <= a.length ? a[t - 1] : 1);
  const rows = Array.from({ length: H }, (_, i) => {
    const t = i + 1, grow = (1 + g) ** (t - 1);
    const c = cost * at(pc, t) * grow, rv = revenue * margin * at(pr, t) * grow, ic = num(integration[i]);
    return { t, cost: c, revenue: rv, integration: ic, afterTax: (c + rv - ic) * (1 - tax), costAfterTax: c * (1 - tax), revenueAfterTax: rv * (1 - tax), integrationAfterTax: ic * (1 - tax) };
  });
  const runCost = cost * (1 - tax) * (1 + g) ** H, runRev = revenue * margin * (1 - tax) * (1 + g) ** H;   // year H + 1
  const pvC = dcf({ flows: rows.map((r) => r.costAfterTax), rate: rc, tv: runCost / (rc - g) });
  const pvR = dcf({ flows: rows.map((r) => r.revenueAfterTax), rate: rr, tv: runRev / (rr - g) });
  const pvI = dcf({ flows: rows.map((r) => r.integrationAfterTax), rate: rc });
  const npvTotal = pvC.value + pvR.value - pvI.value;
  return { rows, pvCost: pvC.value, pvRevenue: pvR.value, pvIntegration: pvI.value, npv: npvTotal, runRateAfterTax: (cost + revenue * margin) * (1 - tax) };
}
/** Premium of an offer over the undisturbed (pre-announcement) price: offer ÷ price − 1. */
export const premium = ({ offer, price }) => offer / price - 1;
/** The most a buyer can pay without losing value: the target's standalone equity value + the synergies' NPV − the
 *  buyer's deal costs. Total and per target share. */
export function maxPrice({ standalone, synergies, costs = 0, shares }) {
  const total = standalone + synergies - costs;
  return { total, perShare: shares ? total / shares : NaN };
}
/** Exchange ratio of a share deal: acquirer shares given for each target share = offer price ÷ acquirer's price (× the
 *  share of the price paid in shares). */
export const exchangeRatio = ({ offerPrice, acquirerPrice, stock = 1 }) => (stock * offerPrice) / acquirerPrice;

/**
 * Pro-forma earnings per share of a deal paid in cash, shares or a mix, in a year when both firms' net incomes are known.
 * acquirer: { netIncome, shares, price }; target: { netIncome, shares }; offerPrice per target share; mix: { cash,
 * stock } (shares of the purchase price, adding up to 1). The cash comes first from `cashUsed` of the acquirer's own
 * cash (losing interest at `cashRate`), the rest and the deal `fees` from new debt at `debtRate`; shares are issued at the
 * acquirer's price. synergies: pre-tax, that year. Target's existing debt stays in place (its interest is already in
 * its net income); no amortisation of acquired intangibles (a stated simplification).
 */
export function accretionDilution({ acquirer, target, offerPrice, mix = { cash: 0, stock: 1 }, debtRate = 0, cashUsed = 0, cashRate = 0, tax, synergies = 0, fees = 0 }) {
  const purchase = offerPrice * target.shares;
  const cashPart = purchase * mix.cash, stockPart = purchase * mix.stock;
  const fromCash = Math.min(cashUsed, cashPart + fees);
  const newDebt = cashPart + fees - fromCash;
  const newShares = stockPart / acquirer.price;
  const interest = newDebt * debtRate * (1 - tax) + fromCash * cashRate * (1 - tax);
  const netIncome = acquirer.netIncome + target.netIncome + synergies * (1 - tax) - interest;
  const shares = acquirer.shares + newShares;
  const epsBefore = acquirer.netIncome / acquirer.shares, eps = netIncome / shares;
  const targetEps = target.netIncome / target.shares;
  return {
    purchase, cashPart, stockPart, fromCash, newDebt, newShares, exchangeRatio: newShares / target.shares,
    afterTaxCost: interest, netIncome, shares, epsBefore, eps, accretion: eps / epsBefore - 1,
    ownership: { acquirer: acquirer.shares / shares, target: newShares / shares },
    peAcquirer: acquirer.price / epsBefore, pePaid: offerPrice / targetEps, earningsYieldPaid: targetEps / offerPrice,
  };
}
/** Pre-tax synergies that make the deal's EPS exactly the acquirer's EPS before it (negative: the deal is accretive
 *  without synergies, by that cushion). */
export function breakevenSynergies(spec) {
  const r = accretionDilution({ ...spec, synergies: 0 });
  return (r.epsBefore * r.shares - r.netIncome) / (1 - spec.tax);
}

// ================================================================ leveraged buyouts
/**
 * A leveraged buyout, year by year.
 *   ebitda0: entry-year EBITDA; plan: years 1…N, each { ebitda, da, capex, dNwc };
 *   entryMultiple (EV = multiple × ebitda0) or ev; fees: { transaction (share of EV), financing (share of debt) };
 *   otherUses: any other cash use at entry (a change-of-control premium, say);
 *   tranches: [{ name, multiple (× ebitda0) or amount, rate, amort (share of the original repaid each year), sweep }],
 *   senior first; minCash: cash put on the balance sheet at entry and kept there; tax; exitYear (default N);
 *   exitMultiple (× exit-year EBITDA); sweepShare: share of cash above minCash swept to the sweep tranches.
 * Each year: interest on opening balances (no circularity); tax = tax × max(0, EBIT − interest) (no loss carry-forward);
 * free cash flow = EBITDA − interest − tax − capital spending − ΔNWC; scheduled repayments are paid first (if cash runs
 * short the year shows a shortfall and cash goes below the minimum), then the cash sweep repays the sweep tranches in
 * order. Balances never go below zero. Uses = EV + fees + otherUses + minCash = Sources = debt + sponsor equity.
 * At exit: equity = exit EV − debt + cash (never below zero); IRR = (equity out ÷ equity in)^(1/N) − 1, MOIC = out ÷ in.
 * Attribution: EBITDA growth (ΔEBITDA × entry multiple) + multiple change (Δmultiple × exit EBITDA) + deleveraging
 * (fall in net debt) − fees and other uses = equity out − equity in.
 */
export function lbo({ ebitda0, plan, entryMultiple, ev: evIn, fees = {}, otherUses = 0, tranches, minCash = 0, tax, exitYear, exitMultiple, sweepShare = 1 }) {
  const N = exitYear ?? plan.length;
  const ev = Number.isFinite(evIn) ? evIn : entryMultiple * ebitda0;
  const m0 = ev / ebitda0;
  const T = tranches.map((t) => ({ ...t, original: Number.isFinite(t.amount) ? t.amount : t.multiple * ebitda0, amort: t.amort || 0, sweep: !!t.sweep }));
  const debt0 = sum(T.map((t) => t.original));
  const feeTx = num(fees.transaction) * ev, feeFin = num(fees.financing) * debt0;
  const uses = { ev, transactionFees: feeTx, financingFees: feeFin, otherUses, cash: minCash };
  uses.total = ev + feeTx + feeFin + otherUses + minCash;
  const equityIn = uses.total - debt0;
  const sources = { debt: T.map((t) => ({ name: t.name, amount: t.original })), equity: equityIn, total: debt0 + equityIn };
  const bal = T.map((t) => t.original);
  let cash = minCash;
  const rows = [];
  for (let y = 1; y <= N; y++) {
    const p = plan[y - 1];
    const open = [...bal];
    const interest = T.map((t, i) => t.rate * open[i]);
    const interestTotal = sum(interest);
    const ebit = p.ebitda - num(p.da);
    const taxable = ebit - interestTotal;
    const taxPaid = tax * Math.max(0, taxable);
    const fcf = p.ebitda - interestTotal - taxPaid - num(p.capex) - num(p.dNwc);
    let c = cash + fcf;
    const mandatory = T.map((t, i) => Math.min(open[i], t.amort * t.original));
    mandatory.forEach((m, i) => { bal[i] -= m; c -= m; });
    const shortfall = c < minCash - 1e-9;                // scheduled repayments took cash below the minimum
    let excess = Math.max(0, c - minCash) * sweepShare;
    const swept = T.map(() => 0);
    T.forEach((t, i) => { if (!t.sweep || excess <= 0) return; const pay = Math.min(bal[i], excess); bal[i] -= pay; swept[i] = pay; excess -= pay; c -= pay; });
    cash = c;
    rows.push({ year: y, ebitda: p.ebitda, da: num(p.da), ebit, interest, interestTotal, taxable, tax: taxPaid, capex: num(p.capex), dNwc: num(p.dNwc), fcf, mandatory, swept, repaid: mandatory.map((m, i) => m + swept[i]), open, close: [...bal], debt: sum(bal), cash, netDebt: sum(bal) - cash, leverage: (sum(bal) - cash) / p.ebitda, coverage: p.ebitda / interestTotal, shortfall });
  }
  const last = rows[N - 1];
  const exitEbitda = last.ebitda, exitEv = exitMultiple * exitEbitda;
  const equityOut = Math.max(0, exitEv - last.debt + last.cash);
  const moic = equityOut / equityIn;
  const irrValue = equityOut > 0 ? moic ** (1 / N) - 1 : -1;
  const netDebt0 = debt0 - minCash;
  const attribution = {
    ebitdaGrowth: (exitEbitda - ebitda0) * m0,
    multiple: (exitMultiple - m0) * exitEbitda,
    deleveraging: netDebt0 - last.netDebt,
    fees: -(feeTx + feeFin + otherUses),
  };
  attribution.total = attribution.ebitdaGrowth + attribution.multiple + attribution.deleveraging + attribution.fees;
  return { ev, entryMultiple: m0, uses, sources, debt0, equityIn, rows, exitEbitda, exitEv, exitDebt: last.debt, exitCash: last.cash, equityOut, moic, irr: irrValue, flows: [-equityIn, ...Array(N - 1).fill(0), equityOut], attribution, gain: equityOut - equityIn };
}
/** The highest entry multiple (of ebitda0) at which the LBO still earns `targetIrr`, by bisection between lo and hi
 *  (debt held at its multiples of entry EBITDA, so only the price and the fees change; the search starts just above the
 *  multiple at which the debt alone pays for everything). NaN if no multiple in the range does. Returns the multiple, the EV and the LBO at it. */
export function maxEntryForIrr({ targetIrr, lo, hi = 40, ...spec }) {
  // below this multiple the debt and cash raised exceed the uses, so the sponsor puts in nothing and the IRR is unbounded
  const d0 = sum(spec.tranches.map((t) => (Number.isFinite(t.amount) ? t.amount : t.multiple * spec.ebitda0)));
  const floor = (d0 * (1 - num(spec.fees?.financing)) - num(spec.otherUses) - num(spec.minCash)) / (spec.ebitda0 * (1 + num(spec.fees?.transaction)));
  lo = Math.max(lo ?? 0, floor + 1e-6);
  const f = (m) => lbo({ ...spec, entryMultiple: m, ev: undefined }).irr - targetIrr;
  const m = solve(f, lo, hi, 1e-12);
  if (!Number.isFinite(m)) return { entryMultiple: NaN, ev: NaN };
  const res = lbo({ ...spec, entryMultiple: m, ev: undefined });
  return { entryMultiple: m, ev: res.ev, result: res };
}

// ================================================================ distress and restructuring
/** Altman's (1968) Z-score for public manufacturers: Z = 1.2 X1 + 1.4 X2 + 3.3 X3 + 0.6 X4 + 0.999 X5, where X1 =
 *  working capital ÷ total assets, X2 = retained earnings ÷ total assets, X3 = EBIT ÷ total assets, X4 = market value of
 *  equity ÷ book value of total liabilities, X5 = sales ÷ total assets (the paper's .999; textbooks often round to 1.0).
 *  Zones: above 2.99 safe, below 1.81 distress, between them the grey zone. */
export const ALTMAN = { coefficients: [1.2, 1.4, 3.3, 0.6, 0.999], safe: 2.99, distress: 1.81 };
export function altmanZ({ wc, re, ebit, mve, sales, ta, tl }) {
  const x = [wc / ta, re / ta, ebit / ta, mve / tl, sales / ta];
  const parts = x.map((v, i) => v * ALTMAN.coefficients[i]);
  const z = sum(parts);
  return { x, parts, z, zone: z > ALTMAN.safe ? 'safe' : z < ALTMAN.distress ? 'distress' : 'grey' };
}

/**
 * Absolute priority: distribute `value` to claims in order of rank. claims: [{ class, amount, collateral?, rank?,
 * equity? }]. A claim with `collateral` is secured up to the collateral's value (rank 0, paid first, in the order
 * listed); the rest of it (the deficiency claim) joins the general unsecured claims at `deficiencyRank` (default 1) and
 * is paid pro rata with them. Unsecured claims are paid rank by rank (1, 2, …), pro rata within a rank. Equity (equity:
 * true) takes what is left. Returns each class's recovery, its secured and unsecured parts and its recovery rate, and
 * what equity receives.
 */
export function absolutePriority(value, claims, { deficiencyRank = 1 } = {}) {
  let left = value;
  const rows = claims.map((c) => ({ class: c.class, claim: c.equity ? 0 : c.amount, equity: !!c.equity, secured: 0, deficiency: 0, securedPaid: 0, unsecuredPaid: 0 }));
  // secured portions, in the order listed
  claims.forEach((c, i) => {
    if (c.equity || !Number.isFinite(c.collateral)) return;
    const secured = Math.min(c.amount, c.collateral);
    rows[i].secured = secured; rows[i].deficiency = c.amount - secured;
    const pay = Math.min(secured, left); rows[i].securedPaid = pay; left -= pay;
  });
  // unsecured pools by rank: unsecured claims at their rank, deficiency claims at deficiencyRank
  const pool = [];
  claims.forEach((c, i) => {
    if (c.equity) return;
    if (Number.isFinite(c.collateral)) { if (rows[i].deficiency > 0) pool.push({ i, rank: deficiencyRank, amount: rows[i].deficiency }); }
    else pool.push({ i, rank: c.rank ?? 1, amount: c.amount });
  });
  const ranks = [...new Set(pool.map((p) => p.rank))].sort((a, b) => a - b);
  const byRank = [];
  for (const r of ranks) {
    const P = pool.filter((p) => p.rank === r), total = sum(P.map((p) => p.amount));
    const paid = Math.min(total, left), rate = total > 0 ? paid / total : 0;
    P.forEach((p) => { rows[p.i].unsecuredPaid += p.amount * rate; });
    byRank.push({ rank: r, claims: total, paid, rate });
    left -= paid;
  }
  const eq = rows.findIndex((r) => r.equity);
  if (eq >= 0) { rows[eq].unsecuredPaid = left; left = 0; }
  rows.forEach((r) => { r.recovery = r.securedPaid + r.unsecuredPaid; r.rate = r.claim > 0 ? r.recovery / r.claim : NaN; });
  return { rows, byRank, distributed: value - left, undistributed: left };
}

/**
 * A debt-for-equity plan: each class's recovery is paid in cash, new debt and the rest in the reorganised firm's new
 * equity. recoveries: [{ class, recovery, cash = 0, newDebt = 0 }]; newShares (optional): the number of new shares
 * issued. Returns each class's equity value and ownership share (they add up to 1) and the value of the new equity.
 */
export function debtForEquity({ recoveries, newShares }) {
  const rows = recoveries.map((r) => ({ ...r, cash: num(r.cash), newDebt: num(r.newDebt), equityValue: r.recovery - num(r.cash) - num(r.newDebt) }));
  const equity = sum(rows.map((r) => r.equityValue));
  rows.forEach((r) => { r.share = equity > 0 ? r.equityValue / equity : 0; r.shares = Number.isFinite(newShares) ? r.share * newShares : NaN; });
  return { rows, equity, cash: sum(rows.map((r) => r.cash)), newDebt: sum(rows.map((r) => r.newDebt)), pricePerShare: Number.isFinite(newShares) ? equity / newShares : NaN };
}

/**
 * An out-of-court exchange offer and the holdout problem. Bondholders with `face` outstanding are offered new debt
 * worth `tenderValue` per 100 tendered (face `newFace` per 100). The offer completes only if at least `minParticipation`
 * of the face tenders; then a holdout keeps an old bond worth `holdoutValue` per 100 (paid in full by a firm that has
 * cut its debt: 100 by default). If it fails, the firm files and every bond recovers `recovery` per 100.
 * Returns whether it succeeds, each choice's payoff per 100, the debt left, and the gain from holding out.
 */
export function exchangeOffer({ face, newFace, tenderValue, holdoutValue = 100, minParticipation, participation, recovery }) {
  const succeeds = participation >= minParticipation - 1e-12;
  const tender = succeeds ? tenderValue : recovery, hold = succeeds ? holdoutValue : recovery;
  const debtAfter = succeeds ? face * (1 - participation) + (face * participation * newFace) / 100 : NaN;
  return { succeeds, tenderPayoff: tender, holdoutPayoff: hold, holdoutGain: hold - tender, debtAfter, debtCut: succeeds ? face - debtAfter : 0, valueToBondholders: (face / 100) * (participation * tender + (1 - participation) * hold) };
}
