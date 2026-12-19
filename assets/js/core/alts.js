// alts.js — the F11 Alternative Investments engine: private-fund cash flows and performance (dated IRR, TVPI, DPI and
// RVPI, Kaplan–Schoar PME, direct alpha, Long–Nickels PME, time- against money-weighted returns), fees and carried
// interest (management fees with step-downs and offsets, European and American waterfalls with a preferred return,
// catch-up and clawback check, gross to net, hedge-fund fees with a high-water mark and hurdle, a fund of funds' second
// layer), the J-curve and commitment pacing (the Takahashi–Alexander model, a pacing plan, the denominator effect),
// buyout value creation summed over a fund's deals, venture capital (cap tables with option-pool top-ups, exit
// waterfalls with liquidation preferences and conversion, the power law, survival), private credit (loan yield to
// expected life, expected loss, a levered credit fund's return), hedge funds (factor regression, merger arbitrage,
// Sortino, skew, kurtosis, Calmar), real estate (NOI, cap rates, levered and unlevered IRR, DSCR, debt yield, FFO,
// AFFO, NAV premium), commodities and infrastructure (futures return = spot + roll + collateral, roll yield, an
// indexed concession), smoothing and bias (autocorrelation, Geltner unsmoothing, survivorship and backfill bias) and
// allocation (a liquidity coverage test).
// Pure functions, no DOM. NPV and IRR stay in core/invest.js; the Sharpe ratio, drawdown, beta regression, geometric
// mean and annualising in core/investments.js; least squares, mean, SD, skewness and kurtosis in core/stats.js; bisection
// (`solve`) in core/fixedincome.js; the VC method in core/valuation.js; discounting (`dcf`) in core/deals.js; the long-only
// frontier, minimum-variance and maximum-Sharpe portfolios in core/portfolio.js. They are imported, not rewritten.
//
// Conventions (stated in the lessons):
// - cash flows are from the LIMITED PARTNER's view: contributions (capital calls) negative, distributions positive;
//   a fund's net asset value (NAV) at the reporting date counts as a final positive flow when a return is measured;
// - dated flows carry ISO dates ('2029-06-30'); time between dates is actual/365 (Excel's XIRR convention); rates are
//   decimals a year, compounded annually; undated flows are arrays by period (period 0 first) or carry `t` in years;
// - an index level series is passed as a function of the date (or an object keyed by date): the public-market
//   comparisons grow each flow by the index from its date to the reporting date;
// - the preferred return compounds annually on dated flows ((1 + pref)^years); carried interest is the GP's share of
//   profit; the waterfall pays tier by tier: return of capital, preferred return, GP catch-up, then the split;
// - hedge-fund fees: management fee charged each period on the value before the incentive fee accrues; the incentive
//   fee accrues every period and is paid (crystallised) every `crystallise` periods on the gain above the greater of
//   the high-water mark and the period's starting value grown at the hurdle; reported net returns are net of the
//   accrued fee;
// - the Takahashi–Alexander (Yale) model works in whole years: contributions C_t = RC_t × unfunded commitment,
//   distributions D_t = RD_t × NAV_{t−1}(1 + G) with RD_t = max(Y, (t/L)^B), NAV_t = NAV_{t−1}(1 + G) + C_t − D_t;
// - Geltner unsmoothing: r_t = (r*_t − ρ r*_{t−1}) ÷ (1 − ρ), r* the reported (smoothed) return;
// - amounts are in any one currency unit (the case uses $ millions; share counts in shares).
// Tested in tests/alts.test.mjs against an independent NumPy/SciPy implementation (tests/make_fixtures_alts.py) and
// against identities that must hold.
import { npv, irr, irrAll } from './invest.js?v=49';
import { sharpe, maxDrawdown, regressBeta, geometric, annualise, jensenAlpha, trackingError, feeDrag, wealth } from './investments.js?v=49';
import { ols, mean, sd, skewness, kurtosis } from './stats.js?v=49';
import { solve } from './fixedincome.js?v=49';
import { vcMethod } from './valuation.js?v=49';
import { dcf } from './deals.js?v=49';
import { minVariance, maxSharpe, frontier, portRet, portVar } from './portfolio.js?v=49';

export { npv, irr, irrAll, sharpe, maxDrawdown, regressBeta, geometric, annualise, jensenAlpha, trackingError, feeDrag, wealth, solve, vcMethod, dcf, minVariance, maxSharpe, frontier, portRet, portVar, mean, sd };
/** Sample skewness and excess kurtosis (adjusted, as pandas and Excel): core/stats.js. */
export const skew = skewness;
export { kurtosis };

const sum = (a) => a.reduce((s, x) => s + x, 0);
const num = (x, d = 0) => (Number.isFinite(x) ? x : d);

// ================================================================ dates
const DAY = 86_400_000;
/** Milliseconds since 1970 for an ISO date (UTC). */
const ms = (d) => { const [y, m, dd] = String(d).slice(0, 10).split('-').map(Number); return Date.UTC(y, m - 1, dd); };
/** Years from d0 to d1 on actual/365. */
export const yearFrac = (d0, d1) => (ms(d1) - ms(d0)) / DAY / 365;
/** The last day of a quarter: quarterEnd(2029, 2) = '2029-06-30'. */
export const quarterEnd = (year, q) => ({ 1: `${year}-03-31`, 2: `${year}-06-30`, 3: `${year}-09-30`, 4: `${year}-12-31` })[q];
const idx = (index) => (typeof index === 'function' ? index : (d) => index[d]);

// ================================================================ dated returns and fund metrics
/** Present value at `rate` of dated flows [{ date, cf }], discounted to `date0` (default: the earliest date). */
export function xnpv(rate, flows, date0) {
  const d0 = date0 ?? flows.reduce((a, f) => (ms(f.date) < ms(a) ? f.date : a), flows[0].date);
  return sum(flows.map((f) => f.cf * (1 + rate) ** -yearFrac(d0, f.date)));
}
/** Every dated IRR between −99% and +1,000% a year (scan on log(1 + r), then bisect each bracket). */
export function xirrAll(flows, { lo = -0.99, hi = 10, steps = 2000 } = {}) {
  if (!flows.some((f) => f.cf > 0) || !flows.some((f) => f.cf < 0)) return [];
  const a = Math.log1p(lo), b = Math.log1p(hi), f = (r) => xnpv(r, flows), roots = [];
  let rPrev = lo, fPrev = f(lo);
  for (let k = 1; k <= steps; k++) {
    const r = Math.expm1(a + ((b - a) * k) / steps), v = f(r);
    if (fPrev === 0) roots.push(rPrev);
    else if (Number.isFinite(v) && Number.isFinite(fPrev) && Math.sign(v) !== Math.sign(fPrev) && v !== 0) roots.push(solve(f, rPrev, r, 1e-15));
    rPrev = r; fPrev = v;
  }
  return roots.filter((r, i) => i === 0 || Math.abs(r - roots[i - 1]) > 1e-9);
}
/** Dated internal rate of return (Excel's XIRR): the annual rate at which the flows' present value is zero. NaN unless
 *  exactly one such rate exists. */
export function xirr(flows) { const r = xirrAll(flows); return r.length === 1 ? r[0] : NaN; }

/** Paid-in, distributed and the multiples: TVPI = (distributions + NAV) ÷ paid-in, DPI = distributions ÷ paid-in,
 *  RVPI = NAV ÷ paid-in (so DPI + RVPI = TVPI). Give the totals, or `flows` (contributions negative) and `nav`. */
export function fundMultiples({ paidIn, distributed, nav = 0, flows }) {
  if (flows) { paidIn = -sum(flows.filter((f) => (f.cf ?? f) < 0).map((f) => f.cf ?? f)); distributed = sum(flows.filter((f) => (f.cf ?? f) > 0).map((f) => f.cf ?? f)); }
  return { paidIn, distributed, nav, tvpi: (distributed + nav) / paidIn, dpi: distributed / paidIn, rvpi: nav / paidIn, unrealisedShare: nav / (distributed + nav) };
}

/** The flows with the NAV added as a final flow on its date. */
const withNav = (flows, nav) => (nav && nav.value ? [...flows, { date: nav.date, cf: nav.value }] : flows);

/**
 * Kaplan–Schoar public market equivalent: Σ distributions and the NAV ÷ Σ contributions, each grown by the index from
 * its date to the reporting date (nav.date). Above 1: the fund beat the index on the same timing.
 *   flows [{ date, cf }] (contributions negative), nav { date, value }, index: level by date (function or object).
 */
export function ksPme({ flows, nav, index }) {
  const I = idx(index), IT = I(nav.date);
  const grown = flows.map((f) => ({ ...f, fv: f.cf * IT / I(f.date) }));
  const contributions = -sum(grown.filter((f) => f.cf < 0).map((f) => f.fv));
  const distributions = sum(grown.filter((f) => f.cf > 0).map((f) => f.fv));
  return { pme: (distributions + nav.value) / contributions, contributionsFv: contributions, distributionsFv: distributions, nav: nav.value, grown };
}

/**
 * Direct alpha (Gredil, Griffiths and Stucke): the IRR of the flows after each is grown by the index to the reporting
 * date, the NAV added at that date. An annual rate (also given continuously compounded, ln(1 + a)). Zero when the
 * fund exactly tracks the index.
 */
export function directAlpha({ flows, nav, index }) {
  const I = idx(index), IT = I(nav.date);
  const adj = flows.map((f) => ({ date: f.date, cf: f.cf * IT / I(f.date) }));
  const a = xirr(withNav(adj, nav));
  return { alpha: a, continuous: Math.log1p(a), flows: adj };
}

/**
 * Long–Nickels PME (the index comparison method): put each contribution into the index and take each distribution
 * out of it; the index position left at the reporting date is the hypothetical NAV. The PME is the IRR of the fund's
 * own flows with that NAV in place of the fund's; compare it with the fund's IRR. A negative hypothetical NAV (the
 * fund paid out more than an index investment could have) is flagged: the method breaks down then.
 */
export function lnPme({ flows, nav, index }) {
  const I = idx(index), IT = I(nav.date);
  const lnNav = -sum(flows.map((f) => f.cf * IT / I(f.date)));
  const fundIrr = xirr(withNav(flows, nav));
  const pmeIrr = lnNav > 0 ? xirr([...flows, { date: nav.date, cf: lnNav }]) : NaN;
  return { lnNav, negativeNav: lnNav < 0, fundIrr, pmeIrr, spread: fundIrr - pmeIrr };
}

/**
 * Time-weighted return of a fund from its period-end NAVs (after that date's flows) and the flows on those dates:
 * r_t = (NAV_t − contributions_t + distributions_t) ÷ NAV_{t−1} − 1, chained; periods with no opening NAV are skipped.
 * Returns the period returns, the cumulative and the annualised TWR (perYear periods a year), and for comparison the
 * money-weighted return (the IRR of the flows with the final NAV, per period then annualised).
 */
export function twr({ nav, contributions, distributions, perYear = 4 }) {
  const n = nav.length, c = contributions.map((x) => num(x)), d = distributions.map((x) => num(x));
  const returns = [];
  for (let t = 1; t < n; t++) if (nav[t - 1] > 0) returns.push((nav[t] - c[t] + d[t]) / nav[t - 1] - 1);
  const cumulative = returns.reduce((p, r) => p * (1 + r), 1) - 1;
  const annual = (1 + cumulative) ** (perYear / returns.length) - 1;
  const flows = nav.map((_, t) => d[t] - c[t]);
  flows[n - 1] += nav[n - 1];
  const perPeriod = irr(flows);
  return { returns, cumulative, twr: annual, mwrPeriod: perPeriod, mwr: (1 + perPeriod) ** perYear - 1 };
}

/**
 * Gross against net: the IRR and multiple of the gross flows (the deals: investments and proceeds, gross NAV) and of
 * the LP's net flows (after fees and carry, net NAV). Returns both and the gaps (the fee load).
 *   gross, net: { flows [{ date, cf }], nav { date, value } }.
 */
export function grossToNet({ gross, net }) {
  const g = xirr(withNav(gross.flows, gross.nav)), n = xirr(withNav(net.flows, net.nav));
  const gm = fundMultiples({ flows: gross.flows, nav: gross.nav?.value ?? 0 }), nm = fundMultiples({ flows: net.flows, nav: net.nav?.value ?? 0 });
  return { grossIrr: g, netIrr: n, irrGap: g - n, grossMoic: gm.tvpi, netTvpi: nm.tvpi, multipleGap: gm.tvpi - nm.tvpi };
}

// ================================================================ fees and carried interest
/**
 * Management fees period by period. rate a year on `commitment` during the investment period (years), then
 * `stepDown.rate` (default: rate) on `stepDown.basis`: 'commitment' or 'invested' (net invested capital: the cost of
 * investments not yet realised, `invested[k]` for period k). `offsets[k]`: portfolio-company fees credited against
 * the fee (never below zero). periods: how many; freq: periods a year (4 = quarterly).
 */
export function managementFees({ commitment, rate, investmentPeriod, stepDown = {}, invested = [], offsets = [], periods, freq = 4 }) {
  const rows = Array.from({ length: periods }, (_, k) => {
    const inPeriod = k < investmentPeriod * freq - 1e-9;
    const r = inPeriod ? rate : num(stepDown.rate, rate);
    const base = inPeriod || (stepDown.basis ?? 'commitment') === 'commitment' ? commitment : num(invested[k]);
    const gross = (r * base) / freq, offset = Math.min(gross, num(offsets[k]));
    return { k, rate: r, base, gross, offset, fee: gross - offset };
  });
  return { rows, fees: rows.map((r) => r.fee), total: sum(rows.map((r) => r.fee)), grossTotal: sum(rows.map((r) => r.gross)), offsetTotal: sum(rows.map((r) => r.offset)) };
}

/** Time in years of a flow: from its date (against `base`) or its `t`. */
const tOf = (f, base) => (f.date ? yearFrac(base, f.date) : f.t);

/** A whole-fund (European) waterfall of dated (or `t`-timed) contributions and gross distributions, distribution by
 *  distribution on cumulative amounts. */
function european({ contributions, distributions, pref, catchUp, carry }) {
  const all = [...contributions, ...distributions];
  const base = all.find((f) => f.date)?.date;
  const C = contributions.map((f) => ({ t: tOf(f, base), amount: f.amount })).sort((a, b) => a.t - b.t);
  const D = distributions.map((f) => ({ t: tOf(f, base), amount: f.amount, date: f.date })).sort((a, b) => a.t - b.t);
  const lpPaid = [];                                   // prior LP distributions { t, amount }
  let lpCum = 0, gpCum = 0;
  const rows = D.map((d) => {
    const cIn = C.filter((c) => c.t <= d.t + 1e-12);
    const sumC = sum(cIn.map((c) => c.amount));
    const needCap = Math.max(0, sumC - lpCum);
    const hurdle = sum(cIn.map((c) => c.amount * (1 + pref) ** (d.t - c.t))) - sum(lpPaid.map((p) => p.amount * (1 + pref) ** (d.t - p.t)));
    const needPref = Math.max(0, hurdle - needCap);
    let left = d.amount;
    const roc = Math.min(left, needCap); left -= roc;
    const pr = Math.min(left, needPref); left -= pr;
    let cuGp = 0, cuLp = 0;
    if (catchUp > carry && left > 0) {
      const lpProfit = lpCum + roc + pr - sumC;
      const need = Math.max(0, (carry * (lpProfit + gpCum) - gpCum) / (catchUp - carry));
      const x = Math.min(left, need); left -= x;
      cuGp = catchUp * x; cuLp = x - cuGp;
    }
    const spLp = left * (1 - carry), spGp = left * carry;
    const lp = roc + pr + cuLp + spLp, gp = cuGp + spGp;
    lpCum += lp; gpCum += gp; lpPaid.push({ t: d.t, amount: lp });
    return { t: d.t, date: d.date, amount: d.amount, returnOfCapital: roc, preferred: pr, catchUpGp: cuGp, catchUpLp: cuLp, splitLp: spLp, splitGp: spGp, lp, gp };
  });
  const tier = (k) => sum(rows.map((r) => r[k]));
  const contributed = sum(C.map((c) => c.amount)), distributed = sum(D.map((d) => d.amount));
  return {
    rows, lp: lpCum, gp: gpCum, contributed, distributed, profit: distributed - contributed,
    tiers: { returnOfCapital: tier('returnOfCapital'), preferred: tier('preferred'), catchUpGp: tier('catchUpGp'), catchUpLp: tier('catchUpLp'), splitLp: tier('splitLp'), splitGp: tier('splitGp') },
  };
}

/**
 * The distribution waterfall: how gross proceeds are shared between the limited partners (LP) and the general partner
 * (GP). Tiers, in order, on cumulative amounts at each distribution: (1) return of capital until the LPs have their
 * contributions back; (2) the preferred return until the LPs' distributions, compounded at `pref` a year, match their
 * contributions compounded at `pref`; (3) the GP catch-up: `catchUp` (1 = full, 0.8 = 80%) of each further dollar
 * goes to the GP until it has `carry` of the profit distributed so far (0: no catch-up); (4) the split: `carry` to
 * the GP, the rest to the LPs.
 *   style 'european' (whole fund): contributions [{ date | t, amount }], distributions [{ date | t, amount }].
 *   style 'american' (deal by deal): deals [{ name, contributions, distributions }], each deal on its own.
 * Clawback check: the GP must not end with more than `carry` × the fund's total profit (zero if there is none); the
 * excess is the clawback. LP + GP = distributions, always.
 */
export function waterfall({ contributions, distributions, deals, pref = 0.08, catchUp = 1, carry = 0.2, style = 'european' }) {
  if (style === 'american') {
    const per = deals.map((d) => ({ name: d.name, ...european({ contributions: d.contributions, distributions: d.distributions, pref, catchUp, carry }) }));
    const lp = sum(per.map((p) => p.lp)), gp = sum(per.map((p) => p.gp));
    const contributed = sum(per.map((p) => p.contributed)), distributed = sum(per.map((p) => p.distributed));
    const profit = distributed - contributed;
    const clawback = Math.max(0, gp - carry * Math.max(0, profit));
    return { style, deals: per, lp, gp, contributed, distributed, profit, clawback, lpAfterClawback: lp + clawback, gpAfterClawback: gp - clawback };
  }
  const r = european({ contributions, distributions, pref, catchUp, carry });
  const clawback = Math.max(0, r.gp - carry * Math.max(0, r.profit));
  return { style, ...r, clawback, lpAfterClawback: r.lp + clawback, gpAfterClawback: r.gp - clawback };
}

/**
 * Hedge-fund fees on a series of gross returns (per period: monthly with perYear 12). mgmt and perf a year; hurdle a
 * year (compounded per period) or an array of per-period hurdle returns (bills); hwm: keep a high-water mark (false:
 * the incentive fee is on each crystallisation period's gain alone); crystallise: periods between incentive-fee
 * payments (12: yearly). Returns the net returns, the net value path (from 1), the high-water mark path and the fees.
 */
export function hedgeFundFees({ returns, mgmt = 0.02, perf = 0.2, hwm = true, hurdle = 0, crystallise = 12, perYear = 12 }) {
  const h = (k) => (Array.isArray(hurdle) ? num(hurdle[k]) : (1 + hurdle) ** (1 / perYear) - 1);
  let V = 1, mark = 1, start = 1, hf = 1, prevNet = 1, mgmtPaid = 0, perfPaid = 0;
  const net = [], navs = [1], marks = [1], perfFees = [];
  returns.forEach((r, k) => {
    const m = (mgmt / perYear) * V;
    V = V * (1 + r) - m; mgmtPaid += m;
    hf *= 1 + h(k);
    const threshold = Math.max(hwm ? mark : start, start * hf);
    const accrued = perf * Math.max(0, V - threshold);
    const nav = V - accrued;
    net.push(nav / prevNet - 1); prevNet = nav;
    if ((k + 1) % crystallise === 0) {
      V -= accrued; perfPaid += accrued; perfFees.push({ k, fee: accrued });
      if (hwm) mark = Math.max(mark, V); else mark = V;
      start = V; hf = 1;
    }
    navs.push(nav); marks.push(mark);
  });
  const accruedEnd = navs.at(-1) < V ? V - navs.at(-1) : 0;
  return { net, nav: navs, hwm: marks, mgmtFees: mgmtPaid, perfFees: perfPaid + accruedEnd, perfCrystallised: perfFees, grossGrowth: returns.reduce((p, r) => p * (1 + r), 1), netGrowth: navs.at(-1) };
}

/**
 * A fund of funds: the underlying funds' NET returns (arrays of equal length) combined with `weights` (rebalanced each
 * period), then the fund of funds' own fees (a second layer) with hedgeFundFees. Returns the portfolio of the
 * underlying funds before the second layer and the fund of funds' net returns.
 */
export function fundOfFundsNet({ returns, weights, mgmt = 0.01, perf = 0.1, hwm = true, hurdle = 0, crystallise = 12, perYear = 12 }) {
  const w = weights ?? returns.map(() => 1 / returns.length);
  const portfolio = returns[0].map((_, k) => sum(returns.map((r, i) => w[i] * r[k])));
  const fof = hedgeFundFees({ returns: portfolio, mgmt, perf, hwm, hurdle, crystallise, perYear });
  return { portfolio, ...fof };
}

// ================================================================ the J-curve and commitment pacing
/**
 * The Takahashi–Alexander (Yale) model of a private fund, year by year from its first year (t = 1):
 *   C_t = RC_t × (commitment − paid-in so far), RC_t = contributionRates[t − 1] (the last rate repeats; end the list
 *   with 1 to call everything); D_t = RD_t × NAV_{t−1}(1 + G), RD_t = max(Y, (t/L)^B) (1 from year L on);
 *   NAV_t = NAV_{t−1}(1 + G) + C_t − D_t.
 *   bow B delays distributions; growth G a year; yield Y the minimum distribution rate; life L years.
 *   start { age, nav, paidIn } continues a fund already `age` years old.
 */
export function takahashiAlexander({ commitment, years, contributionRates, bow, growth, yield: Y = 0, life, start }) {
  const T = years ?? life;
  let nav = num(start?.nav), paid = num(start?.paidIn), cumNet = 0;
  const a = num(start?.age);
  const rows = [];
  for (let s = 1; s <= T; s++) {
    const t = a + s;
    const rc = contributionRates[Math.min(t, contributionRates.length) - 1];
    const c = rc * (commitment - paid);
    const rd = t >= life ? 1 : Math.max(Y, (t / life) ** bow);
    const grown = nav * (1 + growth);
    const d = rd * grown;
    nav = grown + c - d; paid += c; cumNet += d - c;
    rows.push({ t, year: s, contribution: c, distribution: d, nav, paidIn: paid, unfunded: commitment - paid, net: d - c, cumulativeNet: cumNet, rc, rd });
  }
  return { rows, contributions: rows.map((r) => r.contribution), distributions: rows.map((r) => r.distribution), navs: rows.map((r) => r.nav), totalContributed: paid, totalDistributed: sum(rows.map((r) => r.distribution)) };
}

/**
 * A commitment-pacing plan, year by year for `years` years. The total portfolio is `totalAssets` now and grows at
 * `growth` a year whatever the private funds do (a stated simplification). `existing`: Takahashi–Alexander specs of
 * the funds already held (with `start`); `fund`: the spec of a new fund per dollar committed (commitment ignored);
 * `commitments`: the new commitment made at the start of each year 1…years (an array, or one number every year).
 * Each new fund's flows follow the model from its own first year. Returns each year's NAV, weight, contributions,
 * distributions and unfunded commitments.
 */
export function pacing({ totalAssets, growth, target, years, existing = [], fund, commitments }) {
  const commit = (y) => (Array.isArray(commitments) ? num(commitments[y - 1]) : num(commitments));
  const ex = existing.map((e) => takahashiAlexander({ ...e, years }));
  const news = Array.from({ length: years }, (_, i) => takahashiAlexander({ ...fund, commitment: commit(i + 1), years: years - i, start: undefined }));
  const rows = Array.from({ length: years }, (_, i) => {
    const y = i + 1;
    let nav = 0, c = 0, d = 0, unfunded = 0, navExisting = 0;
    ex.forEach((e) => { const r = e.rows[i]; nav += r.nav; navExisting += r.nav; c += r.contribution; d += r.distribution; unfunded += r.unfunded; });
    news.forEach((n, j) => { if (j <= i) { const r = n.rows[i - j]; nav += r.nav; c += r.contribution; d += r.distribution; unfunded += r.unfunded; } });
    const total = totalAssets * (1 + growth) ** y;
    return { year: y, commitment: commit(y), totalAssets: total, nav, navExisting, navNew: nav - navExisting, weight: nav / total, gap: nav / total - (target ?? 0), contributions: c, distributions: d, unfunded };
  });
  return { rows, weights: rows.map((r) => r.weight), peak: Math.max(...rows.map((r) => r.weight)) };
}

/**
 * The constant yearly commitment that brings the weight in year `horizon` to `target` (mode 'horizon'), or the
 * largest constant commitment whose weight never goes above `target` over the plan (mode 'peak'), by bisection between
 * 0 and `hi`. Returns the commitment and the plan at it (NaN if none in the range does).
 */
export function pacingSolve({ mode = 'horizon', horizon, hi = 1e6, ...spec }) {
  const f = mode === 'peak'
    ? (c) => pacing({ ...spec, commitments: c }).peak - spec.target
    : (c) => pacing({ ...spec, commitments: c }).rows[(horizon ?? spec.years) - 1].weight - spec.target;
  const c = solve(f, 0, hi, 1e-10);
  return { commitment: c, plan: Number.isFinite(c) ? pacing({ ...spec, commitments: c }) : null };
}

/** The denominator effect: a fall in public assets raises the private assets' weight with no change in their value.
 *  privateValue and publicValue now; publicShock and privateShock (returns, e.g. −0.3). */
export function denominatorEffect({ privateValue, publicValue, publicShock, privateShock = 0 }) {
  const before = privateValue / (privateValue + publicValue);
  const p1 = privateValue * (1 + privateShock), q1 = publicValue * (1 + publicShock);
  return { before, after: p1 / (p1 + q1), change: p1 / (p1 + q1) - before, total: p1 + q1 };
}

// ================================================================ buyouts at fund level
/**
 * Value creation summed over a fund's deals. deals [{ name, ebitda0, ebitda1, multiple0, multiple1, netDebt0,
 * netDebt1 }] (entry and exit or current): equity = EBITDA × multiple − net debt; each deal's gain = EBITDA growth ×
 * entry multiple + multiple change × exit EBITDA + fall in net debt (F10's attribution without fees: it adds up
 * exactly). Returns each deal's parts, the fund's totals and each part's share of the total gain.
 */
export function valueBridge(deals) {
  const rows = deals.map((d) => {
    const equity0 = d.ebitda0 * d.multiple0 - d.netDebt0, equity1 = d.ebitda1 * d.multiple1 - d.netDebt1;
    const ebitdaGrowth = (d.ebitda1 - d.ebitda0) * d.multiple0, multiple = (d.multiple1 - d.multiple0) * d.ebitda1, deleveraging = d.netDebt0 - d.netDebt1;
    return { name: d.name, equity0, equity1, gain: equity1 - equity0, ebitdaGrowth, multiple, deleveraging, moic: equity1 / equity0 };
  });
  const tot = (k) => sum(rows.map((r) => r[k]));
  const total = { equity0: tot('equity0'), equity1: tot('equity1'), gain: tot('gain'), ebitdaGrowth: tot('ebitdaGrowth'), multiple: tot('multiple'), deleveraging: tot('deleveraging') };
  total.moic = total.equity1 / total.equity0;
  const shares = { ebitdaGrowth: total.ebitdaGrowth / total.gain, multiple: total.multiple / total.gain, deleveraging: total.deleveraging / total.gain };
  return { rows, total, shares };
}

/** Deal outcomes across a fund: each deal's multiple, the pooled multiple, the loss ratio (share of invested capital in
 *  deals returned below cost), the share of deals below cost, and the dispersion of multiples (SD, quartiles).
 *  deals [{ name, invested, value }]. */
export function dealStats(deals) {
  const moics = deals.map((d) => d.value / d.invested);
  const inv = sum(deals.map((d) => d.invested));
  const losers = deals.filter((d) => d.value < d.invested);
  const sorted = [...moics].sort((a, b) => a - b);
  const q = (p) => { const h = (sorted.length - 1) * p, lo = Math.floor(h); return sorted[lo] + (h - lo) * (sorted[Math.min(lo + 1, sorted.length - 1)] - sorted[lo]); };
  return { moics, pooled: sum(deals.map((d) => d.value)) / inv, lossRatio: sum(losers.map((d) => d.invested)) / inv, lossCount: losers.length / deals.length, sd: sd(moics), median: q(0.5), q1: q(0.25), q3: q(0.75), best: sorted.at(-1), worst: sorted[0] };
}

// ================================================================ venture capital
/**
 * A cap table round by round. holders [{ name, shares, class: 'common' }] before the first round (an option pool
 * holder is named `pool`). Each round { name, preMoney, newMoney, poolTopUp (new pool shares added before the round,
 * in the pre-money) | poolTarget (the pool's share of the post-money shares; the top-up is solved), investors:
 * [{ name, amount }] (default one investor named after the round) }.
 * Price per share = pre-money ÷ (shares before + pool top-up); new shares = new money ÷ price. With poolTarget p,
 * k = post ÷ pre: top-up T = (p k S − pool) ÷ (1 − p k), S the shares before the round. Returns each round's price,
 * shares, post-money and every holder's shares and ownership after it.
 */
export function capTable({ holders, rounds, pool = 'Option pool' }) {
  let book = holders.map((h) => ({ class: 'common', ...h }));
  const out = [];
  for (const rd of rounds) {
    const S = sum(book.map((h) => h.shares));
    const poolNow = sum(book.filter((h) => h.name === pool).map((h) => h.shares));
    const k = (rd.preMoney + rd.newMoney) / rd.preMoney;
    const T = Number.isFinite(rd.poolTarget) ? (rd.poolTarget * k * S - poolNow) / (1 - rd.poolTarget * k) : num(rd.poolTopUp);
    if (T) { const p = book.find((h) => h.name === pool); if (p) p.shares += T; else book.push({ name: pool, shares: T, class: 'common' }); }
    const price = rd.preMoney / (S + T);
    const inv = rd.investors ?? [{ name: rd.name, amount: rd.newMoney }];
    inv.forEach((i) => { book.push({ name: i.name, shares: i.amount / price, class: rd.name, invested: i.amount }); });
    const total = sum(book.map((h) => h.shares));
    book = book.map((h) => ({ ...h }));
    out.push({ name: rd.name, price, poolTopUp: T, newShares: rd.newMoney / price, preMoney: rd.preMoney, postMoney: price * total, shares: total, holders: book.map((h) => ({ ...h, ownership: h.shares / total })) });
  }
  return { rounds: out, final: out.at(-1) };
}

/**
 * What each class receives when the company is sold for `exitValue`. classes [{ name, invested, shares, pref (multiple
 * of invested, default 1), participating (default false), cap (participating: total payout cap as a multiple of
 * invested), seniority (1 = paid first; equal numbers share pro rata) }]; common: shares of common stock (options
 * treated as exercised, strike ignored: a stated simplification).
 * Each preferred class either takes its preference (and, if participating, shares in the rest as if converted, up to
 * its cap) or converts to common; the decisions are solved together (each class's choice is best given the others').
 * Pays out exactly the exit value.
 */
export function exitWaterfall({ exitValue, classes, common }) {
  const C = classes.map((c) => ({ pref: 1, participating: false, cap: Infinity, seniority: 1, ...c }));
  const payout = (convert) => {
    let left = exitValue;
    const pay = C.map(() => 0);
    const levels = [...new Set(C.map((c) => c.seniority))].sort((a, b) => a - b);
    for (const lv of levels) {
      const ids = C.map((c, i) => i).filter((i) => C[i].seniority === lv && !convert[i]);
      const claims = ids.map((i) => C[i].pref * C[i].invested), tot = sum(claims);
      const paid = Math.min(left, tot);
      ids.forEach((i, j) => { pay[i] += tot > 0 ? paid * claims[j] / tot : 0; });
      left -= paid;
    }
    // the residual is shared by common, converted classes and participating ones (up to their caps)
    const inPool = C.map((c, i) => convert[i] || c.participating);
    let capped = C.map(() => false), commonPay = 0;
    for (let it = 0; it < C.length + 1; it++) {
      const sharesIn = common + sum(C.map((c, i) => (inPool[i] && !capped[i] ? c.shares : 0)));
      const per = sharesIn > 0 ? left / sharesIn : 0;
      let newCap = false;
      C.forEach((c, i) => {
        if (!inPool[i] || capped[i] || convert[i] || !Number.isFinite(c.cap)) return;
        if (pay[i] + per * c.shares > c.cap * c.invested + 1e-12) { const add = Math.max(0, c.cap * c.invested - pay[i]); pay[i] += add; left -= add; capped[i] = true; newCap = true; }
      });
      if (!newCap) { C.forEach((c, i) => { if (inPool[i] && !capped[i]) pay[i] += per * c.shares; }); commonPay = per * common; left = 0; break; }
    }
    return { pay, commonPay };
  };
  let convert = C.map(() => false);
  for (let it = 0; it < 50; it++) {
    let changed = false;
    C.forEach((c, i) => {
      const a = payout(convert.map((v, j) => (j === i ? false : v))).pay[i];
      const b = payout(convert.map((v, j) => (j === i ? true : v))).pay[i];
      const want = b > a + 1e-9;
      if (want !== convert[i]) { convert = convert.map((v, j) => (j === i ? want : v)); changed = true; }
    });
    if (!changed) break;
  }
  const r = payout(convert);
  return { classes: C.map((c, i) => ({ name: c.name, converts: convert[i], payout: r.pay[i], multiple: r.pay[i] / c.invested, perShare: r.pay[i] / c.shares })), common: r.commonPay, commonPerShare: r.commonPay / common, total: sum(r.pay) + r.commonPay };
}

/** The power law in a venture portfolio [{ name, cost, value }] (value: realised plus unrealised): companies ranked by
 *  value, the share of the total value from the top k, the cumulative shares, the share of companies returning less
 *  than cost, and the gross multiple. */
export function powerLaw(portfolio, k = 2) {
  const rows = [...portfolio].sort((a, b) => b.value - a.value);
  const total = sum(rows.map((r) => r.value)), cost = sum(rows.map((r) => r.cost));
  let c = 0;
  const cumulative = rows.map((r) => (c += r.value) / total);
  return { rows, total, cost, multiple: total / cost, topShare: cumulative[k - 1], cumulative, belowCost: rows.filter((r) => r.value < r.cost).length / rows.length, zeroOrNear: rows.filter((r) => r.value < 0.1 * r.cost).length / rows.length };
}

/** Expected value of a venture stake that pays exitValue only if the company survives every stage (survival: one
 *  probability or one per stage, multiplied), failValue otherwise; and the multiple on success needed for an
 *  expected multiple of `targetMultiple`. */
export function survivalAdjusted({ exitValue, survival, failValue = 0, targetMultiple, invested }) {
  const p = Array.isArray(survival) ? survival.reduce((a, b) => a * b, 1) : survival;
  const expected = p * exitValue + (1 - p) * failValue;
  return { probability: p, expected, expectedMultiple: invested ? expected / invested : NaN, neededOnSuccess: Number.isFinite(targetMultiple) && invested ? (targetMultiple * invested - (1 - p) * failValue) / p / invested : NaN };
}

// ================================================================ private credit
/**
 * Yield of a floating-rate loan to its expected life, with the base rate held at today's level: coupon = max(base,
 * floor) + spread a year, paid `freq` times a year on 100 of face; the lender pays 100 − oid − upfrontFee (points)
 * and is repaid 100 after `life` years. Returns the coupon, the price, the yield (nominal at freq and effective) and
 * the simple approximation coupon + (oid + fee) ÷ life.
 */
export function loanYield({ base, spread, floor = 0, oid = 0, upfrontFee = 0, life, freq = 4 }) {
  const coupon = Math.max(base, floor) + spread;
  const price = 100 - oid - upfrontFee;
  const n = Math.round(life * freq);
  const pv = (y) => { let v = 0; for (let k = 1; k <= n; k++) v += (100 * coupon / freq) / (1 + y / freq) ** k; return v + 100 / (1 + y / freq) ** n; };
  const y = solve((x) => pv(x) - price, -0.5, 2, 1e-14);
  return { coupon, price, yield: y, effective: (1 + y / freq) ** freq - 1, approx: coupon + (oid + upfrontFee) / 100 / life, spreadOverBase: y - base };
}
/** Expected loss a year: probability of default × loss given default (LGD = 1 − recovery). */
export const expectedLoss = ({ pd, lgd, recovery }) => pd * (Number.isFinite(lgd) ? lgd : 1 - recovery);
/**
 * A levered credit fund's return on equity, a year: asset return = assetYield − loss; levered (before fees) =
 * asset return + leverage × (asset return − costOfLeverage), leverage = debt ÷ equity; management fee on 'assets'
 * (× (1 + leverage) per unit of equity) or on 'equity'; incentive fee on the return after the management fee: with a
 * full catch-up, nothing up to the hurdle, everything between the hurdle and hurdle ÷ (1 − incentive), and incentive
 * × the whole return above; without, incentive × (return − hurdle). expenses: a year, on equity.
 */
export function creditFundReturn({ assetYield, loss = 0, leverage = 0, costOfLeverage = 0, fees = {}, expenses = 0 }) {
  const asset = assetYield - loss;
  const levered = asset + leverage * (asset - costOfLeverage);
  const mgmt = num(fees.mgmt) * ((fees.basis ?? 'assets') === 'assets' ? 1 + leverage : 1);
  const pre = levered - mgmt - expenses;
  const i = num(fees.incentive), h = num(fees.hurdle);
  let incentive = 0;
  if (i > 0 && pre > h) incentive = fees.catchUp === false ? i * (pre - h) : Math.min(pre - h, i * pre);
  return { asset, levered, mgmt, expenses, preIncentive: pre, incentive, net: pre - incentive, feeLoad: levered - (pre - incentive) };
}

// ================================================================ hedge funds
/**
 * Least-squares factor regression (stats.js ols): y (fund excess returns) on Xcols (factor excess returns). Returns
 * alpha and its t-statistic, each beta with SE and t, R², the residual SD, and alpha a year (× perYear).
 */
export function factorRegression(y, Xcols, { names, perYear = 12 } = {}) {
  const f = ols(Xcols, y, { names });
  if (f.error) return { error: f.error };
  const [a, ...b] = f.coefs;
  return { alpha: a.estimate, alphaT: a.t, alphaSe: a.se, alphaYear: a.estimate * perYear, betas: b.map((c) => ({ name: c.name, beta: c.estimate, se: c.se, t: c.t })), r2: f.r2, adjR2: f.adjR2, residualSd: f.sigma, n: f.n };
}
/**
 * Merger arbitrage on a cash offer: buy at `price`, receive `offer` (plus `dividends` paid meanwhile) at completion in
 * T years (or between `date` and `close`). gross spread = offer − price; return if it completes = (offer + dividends) ÷
 * price − 1, annualised (1 + it)^(1/T) − 1; if it breaks the shares fall to `fallback` (dividends still paid). The
 * price implies the probability p of completion: price = [p (offer + div) + (1 − p)(fallback + div)] ÷ (1 + rate)^T.
 */
export function mergerArb({ price, offer, T, date, close, dividends = 0, fallback, rate = 0 }) {
  const years = Number.isFinite(T) ? T : yearFrac(date, close);
  const ret = (offer + dividends) / price - 1;
  const p = (price * (1 + rate) ** years - dividends - fallback) / (offer - fallback);
  return { years, spread: offer - price, spreadPct: (offer - price) / price, ret, annualised: (1 + ret) ** (1 / years) - 1, breakReturn: (fallback + dividends) / price - 1, impliedProbability: p, upside: offer + dividends - price, downside: price - fallback - dividends };
}
/** Sortino ratio: (mean − target) ÷ downside deviation, the deviation √(mean of min(0, r − target)²) over all periods;
 *  × √perYear to annualise (target per period). */
export function sortino(r, { target = 0, perYear = 12 } = {}) {
  const dd = Math.sqrt(mean(r.map((x) => Math.min(0, x - target) ** 2)));
  return { ratio: ((mean(r) - target) / dd) * Math.sqrt(perYear), downsideDeviation: dd, downsideYear: dd * Math.sqrt(perYear) };
}
/** Calmar ratio: compound annual return ÷ |maximum drawdown| (investments.js maxDrawdown). */
export function calmar(r, { perYear = 12 } = {}) {
  const g = annualise.geometric(geometric(r), perYear), dd = maxDrawdown(r).drawdown;
  return { ratio: g / Math.abs(dd), cagr: g, maxDrawdown: dd };
}

// ================================================================ real estate
/** Net operating income: potential rent × (1 − vacancy) + other income − operating expenses (before debt service,
 *  income tax, depreciation and capital spending). */
export const noi = ({ potentialRent, vacancy = 0, otherIncome = 0, opex = 0 }) => potentialRent * (1 - vacancy) + otherIncome - opex;
/** Value from a capitalisation rate: NOI ÷ cap rate (next year's NOI, by convention). */
export const capRateValue = ({ noi: n, cap }) => n / cap;
/** Mortgage payment a year on `loan` at `rate` amortised over `years` (annual payments; 0 or Infinity: interest only). */
export function mortgagePayment(loan, rate, years) {
  if (!years || !Number.isFinite(years)) return loan * rate;
  return loan * rate / (1 - (1 + rate) ** -years);
}
/** Debt service coverage ratio: NOI ÷ debt service. */
export const dscr = ({ noi: n, debtService }) => n / debtService;
/** Debt yield: NOI ÷ loan. */
export const debtYield = ({ noi: n, loan }) => n / loan;
/** Loan to value: loan ÷ value. */
export const ltv = ({ loan, value }) => loan / value;
/**
 * A property's unlevered and levered returns over `years` years. noiPath: NOI for years 1…years + 1 (the last sets the
 * exit price: NOI_{N+1} ÷ exitCap); capex: spending each year 1…years (optional); costs { buy, sell } as shares of the
 * price; loan { ltv, rate, amort (years; 0: interest only), fees (share of the loan) }. Annual flows at year ends.
 * Returns both IRRs (invest.js irr), the equity multiple, year-1 cash-on-cash, DSCR and debt yield, and the rows.
 */
export function propertyIrr({ price, noiPath, exitCap, years, capex = [], costs = {}, loan: L = null }) {
  const N = years ?? noiPath.length - 1;
  const sale = noiPath[N] / exitCap, saleNet = sale * (1 - num(costs.sell));
  const outlay = price * (1 + num(costs.buy));
  const unlev = [-outlay, ...Array.from({ length: N }, (_, i) => noiPath[i] - num(capex[i]))];
  unlev[N] += saleNet;
  const res = { sale, saleNet, outlay, goingInCap: noiPath[0] / price, unleveredFlows: unlev, unleveredIrr: irr(unlev), unleveredMultiple: sum(unlev.slice(1)) / outlay };
  if (!L) return res;
  const loan = L.ltv * price, pay = mortgagePayment(loan, L.rate, L.amort);
  let bal = loan;
  const rows = [];
  for (let t = 1; t <= N; t++) {
    const interest = bal * L.rate, principal = pay - interest;
    bal -= principal;
    rows.push({ year: t, noi: noiPath[t - 1], debtService: pay, interest, principal, balance: bal, cashFlow: noiPath[t - 1] - num(capex[t - 1]) - pay });
  }
  const equity = outlay - loan + loan * num(L.fees);
  const lev = [-equity, ...rows.map((r) => r.cashFlow)];
  lev[N] += saleNet - bal;
  return {
    ...res, loan, payment: pay, constant: pay / loan, equity, balanceAtExit: bal, rows, leveredFlows: lev, leveredIrr: irr(lev),
    equityMultiple: sum(lev.slice(1)) / equity, cashOnCash: rows[0].cashFlow / equity, dscr: noiPath[0] / pay, debtYield: noiPath[0] / loan, ltv: loan / price,
  };
}
/** Funds from operations (Nareit's definition, simplified): net income + real-estate depreciation − gains on property
 *  sales + impairments. */
export const ffo = ({ netIncome, depreciation, gains = 0, impairments = 0 }) => netIncome + depreciation - gains + impairments;
/** Adjusted FFO: FFO − recurring capital spending − straight-line rent adjustment − other non-cash income (no single
 *  standard definition: say which adjustments are made). */
export const affo = ({ ffo: f, recurringCapex = 0, straightLineRent = 0, other = 0 }) => f - recurringCapex - straightLineRent - other;
/** A REIT's net asset value per share from its properties' NOI and a cap rate: (NOI ÷ cap + other assets − debt) ÷
 *  shares, and the premium (positive) or discount of the share price to it. */
export function navPremium({ price, nav, noi: n, cap, otherAssets = 0, debt = 0, shares }) {
  const navPs = Number.isFinite(nav) ? nav : (n / cap + otherAssets - debt) / shares;
  return { nav: navPs, premium: price / navPs - 1, grossAssets: Number.isFinite(n) ? n / cap : NaN };
}

// ================================================================ commodities and infrastructure
/**
 * One period of a fully collateralised long futures position: bought at fut0 (the contract that converges to the
 * spot price spot1 at the period's end), collateral earning `rate` a year for T years. spot return = spot1 ÷ spot0 −
 * 1; roll yield = spot0 ÷ fut0 − 1 (negative in contango); excess return = spot1 ÷ fut0 − 1 = (1 + spot)(1 + roll) − 1
 * (so the cross term spot × roll is shown); collateral yield = (1 + rate)^T − 1; total = excess + collateral.
 */
export function futuresReturnDecomposition({ spot0, spot1, fut0, rate = 0, T = 1 }) {
  const spot = spot1 / spot0 - 1, roll = spot0 / fut0 - 1, excess = spot1 / fut0 - 1, collateral = (1 + rate) ** T - 1;
  return { spot, roll, cross: spot * roll, excess, collateral, total: excess + collateral };
}
/** A long position rolled period by period: periods [{ spot (at the start), next (the futures price then) }] plus the
 *  final spot (`spotEnd`); rate a year; T years per period. Each period's excess return is spot_{k+1} ÷ next_k − 1.
 *  Returns the period decompositions and the compounded spot return, roll yield, collateral yield and total, and the
 *  interaction left over (total − spot − roll − collateral). */
export function rolledFutures({ periods, spotEnd, rate = 0, T = 0.25 }) {
  const spots = [...periods.map((p) => p.spot), spotEnd];
  const rows = periods.map((p, k) => futuresReturnDecomposition({ spot0: p.spot, spot1: spots[k + 1], fut0: p.next, rate: Array.isArray(rate) ? rate[k] : rate, T }));
  const comp = (k) => rows.reduce((g, r) => g * (1 + r[k]), 1) - 1;
  const total = comp('total'), spot = spotEnd / spots[0] - 1, roll = comp('roll'), collateral = comp('collateral');
  return { rows, spot, roll, collateral, excess: comp('excess'), total, interaction: total - spot - roll - collateral };
}
/** Annualised roll yield between two points of a futures curve (or spot and a future): (near ÷ far)^(1/(T_far −
 *  T_near)) − 1; negative when the curve slopes up (contango). curve: [{ T, price }] gives each neighbouring pair. */
export function rollYield(curve) {
  const pair = (a, b) => (a.price / b.price) ** (1 / (b.T - a.T)) - 1;
  const out = curve.slice(1).map((b, i) => ({ from: curve[i].T, to: b.T, roll: pair(curve[i], b) }));
  return { pairs: out, whole: pair(curve[0], curve.at(-1)) };
}
/**
 * An infrastructure concession valued by discounting: payment in year 1 growing at `indexation` a year for `years`
 * years, less costs (year 1, growing at costIndexation), discounted at `rate` (deals.js dcf, end-year flows); equity =
 * value − debt. Returns the yearly net flows, the value and the equity value.
 */
export function concessionValue({ payment, indexation = 0, years, rate, costs = 0, costIndexation = indexation, debt = 0 }) {
  const flows = Array.from({ length: years }, (_, i) => payment * (1 + indexation) ** i - costs * (1 + costIndexation) ** i);
  const v = dcf({ flows, rate });
  return { flows, value: v.value, equity: v.value - debt, rows: v.rows };
}

// ================================================================ smoothing and bias
/** Sample autocorrelation at `lag`: Σ (r_t − r̄)(r_{t−lag} − r̄) ÷ Σ (r_t − r̄)². */
export function autocorr(r, lag = 1) {
  const m = mean(r);
  let num_ = 0, den = 0;
  r.forEach((x, t) => { den += (x - m) ** 2; if (t >= lag) num_ += (x - m) * (r[t - lag] - m); });
  return num_ / den;
}
/** Geltner unsmoothing: r_t = (r*_t − ρ r*_{t−1}) ÷ (1 − ρ) for t = 1…n − 1 (one fewer value than the input). */
export const geltnerUnsmooth = (r, rho) => r.slice(1).map((x, t) => (x - rho * r[t]) / (1 - rho));
/** Smoothing (the inverse): r*_t = (1 − ρ) r_t + ρ r*_{t−1}, started at `start` (default: the series' mean). */
export function smooth(r, rho, start = mean(r)) {
  let prev = start;
  return r.map((x) => (prev = (1 - rho) * x + rho * prev));
}
/** How much smoothing hides: the SD of the reported series ÷ the SD of the unsmoothed one, and the ratio an AR(1)
 *  smoothing of uncorrelated true returns implies, √((1 − ρ) ÷ (1 + ρ)). */
export function smoothedVolRatio({ reported, unsmoothed, rho }) {
  return { sample: reported && unsmoothed ? sd(reported) / sd(unsmoothed) : NaN, theory: Number.isFinite(rho) ? Math.sqrt((1 - rho) / (1 + rho)) : NaN };
}
/**
 * Survivorship bias in a fund database: the mean return of the funds still reporting (live) against the mean of all
 * funds, live and dead. funds [{ live, returns: [...] }] (nulls ignored); 'pooled' weights every fund-year equally,
 * 'funds' averages each fund's mean. bias = live − all.
 */
export function survivorshipBias(funds, { method = 'pooled' } = {}) {
  const vals = (f) => f.returns.filter((x) => Number.isFinite(x));
  const avg = (set) => (method === 'pooled' ? mean(set.flatMap(vals)) : mean(set.map((f) => mean(vals(f))).filter(Number.isFinite)));
  const live = avg(funds.filter((f) => f.live)), all = avg(funds), dead = avg(funds.filter((f) => !f.live));
  return { live, dead, all, bias: live - all, nLive: funds.filter((f) => f.live).length, nDead: funds.filter((f) => !f.live).length };
}
/**
 * Backfill bias: returns from the years before a fund joined the database (added when it joined) against those
 * reported live. funds [{ joined, years: [...], returns: [...] }]. bias = mean of all fund-years − mean of the live
 * reported ones.
 */
export function backfillBias(funds) {
  const back = [], live = [];
  funds.forEach((f) => f.returns.forEach((x, i) => { if (!Number.isFinite(x)) return; (f.years[i] < f.joined ? back : live).push(x); }));
  const all = mean([...back, ...live]);
  return { backfilled: mean(back), reported: mean(live), all, bias: all - mean(live), nBackfilled: back.length, nReported: live.length };
}

// ================================================================ allocation
/**
 * Liquidity coverage in a stress year: what the liquid assets would be worth after their shocks against what must be
 * paid: spending + capital calls − distributions received (+ other outflows). liquid [{ name, value, shock }].
 * coverage = available ÷ need; above 1, the year can be met without selling private assets.
 */
export function liquidityCoverage({ liquid, spending, capitalCalls = 0, distributions = 0, other = 0 }) {
  const rows = liquid.map((a) => ({ ...a, after: a.value * (1 + num(a.shock)) }));
  const available = sum(rows.map((r) => r.after));
  const need = spending + capitalCalls - distributions + other;
  return { rows, available, need, coverage: available / need, surplus: available - need };
}
