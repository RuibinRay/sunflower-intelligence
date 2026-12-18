// fixedincome.js — the F09 Fixed Income and Credit engine: day counts and prices between coupon dates, yield measures
// (current yield, yield to call, yield to worst, horizon return), the spot and forward curve (bootstrapping, pricing off
// spot rates, par yields), interest-rate risk (Macaulay, modified, effective and key-rate durations, convexity, DV01,
// portfolio duration), immunisation and cash-flow matching, floating-rate and inflation-linked bonds, credit risk
// (expected loss, default probabilities, hazard rates, risky bond prices, z-spreads, rating migration) and
// securitisation (PSA prepayment, pass-through cash flows, sequential tranches and a loss waterfall).
// Pure functions, no DOM. Plain bond prices and yields stay in core/fin.js, Macaulay duration of a bullet bond and the
// duration-plus-convexity price change in core/investments.js, discount factors and the par (swap) rate in
// core/derivatives.js: they are imported here, not rewritten.
//
// Conventions (stated in the lessons):
// - rates and yields are decimals a year (0.045 is 4.5%); a yield is quoted with the bond's coupon frequency `freq`
//   (bond-equivalent: a semi-annual yield y discounts each half-year at y ÷ 2); prices are per 100 of face value;
// - spot (zero) rates are compounded ANNUALLY and given for whole years 1…n as an array (spots[0] is the 1-year rate).
//   Between whole years a spot rate is interpolated linearly in maturity; before 1 year the 1-year rate and after n
//   years the n-year rate apply (flat ends). A cash flow at t years is discounted by (1 + z(t) + spread)^−t;
// - a "shift" of the curve is added to every spot rate (parallel) or, as a function of maturity, to each whole-year
//   spot rate before interpolation (non-parallel);
// - dates are ISO strings 'YYYY-MM-DD'. Day counts: 'act/act' (actual days in the period, ICMA) and '30/360' (the
//   bond basis: a 31st is treated as the 30th; a 31st end date only when the start is the 30th or 31st; no February
//   end-of-month rule). Prices between coupon dates follow the street convention: every remaining flow is discounted
//   over a fractional first period w = 1 − (accrued fraction), and the clean price is the dirty price less accrued;
// - mortgage pools pay monthly; CPR is an annual prepayment rate and SMM the monthly one; PSA 100 ramps CPR by 0.2%
//   a month to 6% at month 30 of a loan's age and holds it there.
// Tested in tests/fixedincome.test.mjs against an independent NumPy/SciPy implementation
// (tests/make_fixtures_fixedincome.py) and against identities that must hold.
import { bondFlows, bondAtYield, bondYield } from './fin.js?v=46';
import { duration as bulletDuration, priceChangeApprox } from './investments.js?v=46';
import { discountFactors, swapRate } from './derivatives.js?v=46';

export { bondFlows, bondAtYield, bondYield, bulletDuration, priceChangeApprox, discountFactors };

// ---------------------------------------------------------------- helpers
/** Bisection for a root of a monotone function on [lo, hi] (the ends must bracket the root). NaN if they don't. */
export function solve(f, lo, hi, tol = 1e-13) {
  let flo = f(lo), fhi = f(hi);
  if (!Number.isFinite(flo) || !Number.isFinite(fhi) || flo * fhi > 0) return NaN;
  if (flo === 0) return lo;
  if (fhi === 0) return hi;
  for (let i = 0; i < 300; i++) {
    const mid = (lo + hi) / 2, fm = f(mid);
    if (fm === 0) return mid;
    if (fm * flo < 0) { hi = mid; fhi = fm; } else { lo = mid; flo = fm; }
    if (hi - lo < tol) break;
  }
  return (lo + hi) / 2;
}
const dayNo = (iso) => { const [y, m, d] = iso.split('-').map(Number); return Date.UTC(y, m - 1, d) / 86_400_000; };
const parts = (iso) => iso.split('-').map(Number);
/** Actual days from d1 to d2 (ISO dates). */
export const actualDays = (d1, d2) => dayNo(d2) - dayNo(d1);
/** Days from d1 to d2 on the 30/360 bond basis (see the conventions above). */
export function days360(d1, d2) {
  let [y1, m1, a] = parts(d1), [y2, m2, b] = parts(d2);
  if (a === 31) a = 30;
  if (b === 31 && a === 30) b = 30;
  return 360 * (y2 - y1) + 30 * (m2 - m1) + (b - a);
}
/** An ISO date `months` months later (the day is kept, or the month's last day if it has fewer days). */
export function addMonths(iso, months) {
  const [y, m, d] = parts(iso), k = y * 12 + (m - 1) + months, yy = Math.floor(k / 12), mm = k % 12;
  const last = new Date(Date.UTC(yy, mm + 1, 0)).getUTCDate();
  return `${yy}-${String(mm + 1).padStart(2, '0')}-${String(Math.min(d, last)).padStart(2, '0')}`;
}

// ---------------------------------------------------------------- accrued interest, dirty and clean prices
/**
 * Accrued interest at settlement: one coupon × the fraction of the coupon period that has passed.
 * act/act: actual days since the last coupon ÷ actual days in the period; 30/360: 30/360 days ÷ (360 ÷ freq).
 * Returns { accrued, fraction, days, period, coupon } (per `face`, default 100).
 */
export function accrued({ couponRate, face = 100, freq, lastCoupon, nextCoupon, settle, basis = 'act/act' }) {
  const coupon = face * couponRate / freq;
  const days = basis === '30/360' ? days360(lastCoupon, settle) : actualDays(lastCoupon, settle);
  const period = basis === '30/360' ? 360 / freq : actualDays(lastCoupon, nextCoupon);
  const fraction = days / period;
  return { accrued: coupon * fraction, fraction, days, period, coupon };
}
/** Number of coupons still to be paid from `nextCoupon` to `maturity` (inclusive): coupon dates are counted back from
 *  maturity in steps of 12 ÷ freq months (a month-end maturity keeps month-end coupon dates). */
export function couponsRemaining(nextCoupon, maturity, freq) {
  let n = 0;
  while (n < 2000 && dayNo(addMonths(maturity, -n * 12 / freq)) >= dayNo(nextCoupon)) n++;
  if (addMonths(maturity, -(n - 1) * 12 / freq) !== nextCoupon) throw new Error('the next coupon date is not on the maturity’s schedule');
  return n;
}
/**
 * Price between coupon dates (street convention): dirty = Σ CF_k ÷ (1 + y/f)^(k + w), k = 0…n−1, where w = 1 − the
 * accrued fraction; clean = dirty − accrued. On a coupon date (settle = lastCoupon) w = 1 and the price is the usual one.
 * spec: { couponRate, face = 100, freq, ytm, settle, lastCoupon, nextCoupon, maturity, basis, redemption = face }.
 */
export function priceBetween(spec) {
  const { couponRate, face = 100, freq, ytm, nextCoupon, maturity, redemption = face } = spec;
  const a = accrued(spec), n = couponsRemaining(nextCoupon, maturity, freq), w = 1 - a.fraction, r = ytm / freq;
  let dirty = 0;
  for (let k = 0; k < n; k++) dirty += (a.coupon + (k === n - 1 ? redemption : 0)) / (1 + r) ** (k + w);
  return { dirty, clean: dirty - a.accrued, accrued: a.accrued, fraction: a.fraction, w, n, couponRate };
}
export const dirtyPrice = (spec) => priceBetween(spec).dirty;
export const cleanPrice = (spec) => priceBetween(spec).clean;
/** Yield to maturity from a clean price between coupon dates. */
export function yieldFromClean(spec, clean) {
  return solve((y) => priceBetween({ ...spec, ytm: y }).clean - clean, -0.5, 2);
}

// ---------------------------------------------------------------- yield measures
/** Current yield: the year's coupons ÷ the price. */
export const currentYield = (couponRate, price, face = 100) => face * couponRate / price;
/** A coupon bond's flows to `years` (a whole number of coupon periods), redeemed at `redemption` (default face). */
export function flowsTo({ face = 100, couponRate, freq, years, redemption = face }) {
  const f = bondFlows({ face, couponRate, years, freq });
  f[f.length - 1] = { t: f[f.length - 1].t, cf: f[f.length - 1].cf - face + redemption };
  return f;
}
/** Price of flows [{ t, cf }] at a yield compounded `freq` times a year: Σ cf ÷ (1 + y/f)^(t f). */
export const priceAtYield = (flows, y, freq = 1) => flows.reduce((s, { t, cf }) => s + cf / (1 + y / freq) ** (t * freq), 0);
/** The yield (compounded `freq` times a year) at which flows are worth `price`. */
export const yieldOfFlows = (flows, price, freq = 1) => solve((y) => priceAtYield(flows, y, freq) - price, -0.9 * freq, 5);
/** Yield to call: the yield if the bond is called after `callYears` at `callPrice` (per 100). */
export function yieldToCall({ face = 100, couponRate, freq, price, callYears, callPrice }) {
  return yieldOfFlows(flowsTo({ face, couponRate, freq, years: callYears, redemption: callPrice * face / 100 }), price, freq);
}
/**
 * Yield to worst: the lowest of the yield to maturity and the yield to each call date (calls: [{ years, price }]).
 * Returns { ytm, calls: [{ years, price, ytc }], ytw, worst } where worst is 'maturity' or the call's years.
 */
export function yieldToWorst({ face = 100, couponRate, freq, years, price }, calls = []) {
  const ytm = yieldOfFlows(flowsTo({ face, couponRate, freq, years }), price, freq);
  const list = calls.filter((c) => c.years < years).map((c) => ({ ...c, ytc: yieldToCall({ face, couponRate, freq, price, callYears: c.years, callPrice: c.price }) }));
  let ytw = ytm, worst = 'maturity';
  for (const c of list) if (c.ytc < ytw) { ytw = c.ytc; worst = c.years; }
  return { ytm, calls: list, ytw, worst };
}
/**
 * Price to worst at a yield: the lowest of the price to maturity and the price to each call date. A simple stand-in
 * for an option model of a callable bond (the issuer is assumed to redeem on whichever date costs the investor most);
 * it shows the price compression and negative convexity near the call price, not the option's time value.
 */
export function priceToWorst({ face = 100, couponRate, freq, years }, calls, y) {
  let p = priceAtYield(flowsTo({ face, couponRate, freq, years }), y, freq);
  for (const c of calls) if (c.years < years) p = Math.min(p, priceAtYield(flowsTo({ face, couponRate, freq, years: c.years, redemption: c.price * face / 100 }), y, freq));
  return p;
}
/** Effective annual yield from a yield compounded f times a year: (1 + y/f)^f − 1. */
export const effectiveAnnual = (y, freq) => (1 + y / freq) ** freq - 1;
/** The yield compounded f times a year that equals an effective annual yield. */
export const bondEquivalent = (ear, freq) => freq * ((1 + ear) ** (1 / freq) - 1);
/**
 * Realised (horizon) return of a bond bought at `price` and held `horizon` years (a whole number of coupon periods):
 * coupons are reinvested to the horizon at `reinvest` (compounded freq), and the bond is sold at `exitYield` (or
 * redeemed, if the horizon is maturity). Returns the pieces and the return as a bond-equivalent and an effective rate.
 */
export function horizonReturn({ face = 100, couponRate, freq, years, price, horizon, reinvest, exitYield }) {
  const H = Math.round(horizon * freq), N = Math.round(years * freq);
  if (H < 1 || H > N) throw new Error('the horizon must be within the bond’s life');
  const c = face * couponRate / freq, g = 1 + reinvest / freq;
  let coupons = 0, fvCoupons = 0;
  for (let k = 1; k <= H; k++) { coupons += c; fvCoupons += c * g ** (H - k); }
  const saleValue = H === N ? face : priceAtYield(flowsTo({ face, couponRate, freq, years: (N - H) / freq }), exitYield, freq);
  const fv = fvCoupons + saleValue;
  return { coupons, interestOnInterest: fvCoupons - coupons, saleValue, fv, realised: freq * ((fv / price) ** (1 / H) - 1), annual: (fv / price) ** (freq / H) - 1 };
}

// ---------------------------------------------------------------- the spot and forward curve
/**
 * Bootstrap annual spot rates from annual-pay bonds maturing in years 1, 2, …, n: either par yields (numbers; each
 * bond's coupon is its par yield and its price 100) or bonds [{ years, couponRate, price }] (price per 100).
 * DF_n = (P_n ÷ 100 − c_n Σ_{i<n} DF_i) ÷ (1 + c_n); z_n = DF_n^(−1/n) − 1. Returns { df, spots }.
 */
export function bootstrap(input) {
  const bonds = input.map((b, i) => (typeof b === 'number' ? { years: i + 1, couponRate: b, price: 100 } : b)).slice().sort((a, b) => a.years - b.years);
  if (!bonds.every((b, i) => b.years === i + 1)) throw new Error('bootstrap needs one annual-pay bond for each year 1…n');
  const df = [];
  for (const b of bonds) { const s = df.reduce((a, d) => a + d, 0); df.push((b.price / 100 - b.couponRate * s) / (1 + b.couponRate)); }
  return { df, spots: df.map((d, i) => d ** (-1 / (i + 1)) - 1) };
}
/** The spot rate for maturity t (years) from whole-year spots, interpolated linearly, flat beyond the ends. */
export function spotAt(spots, t) {
  const n = spots.length;
  if (t <= 1) return spots[0];
  if (t >= n) return spots[n - 1];
  const i = Math.floor(t), w = t - i;
  return w === 0 ? spots[i - 1] : spots[i - 1] * (1 - w) + spots[i] * w;
}
/** Discount factor for t years: (1 + z(t) + spread)^−t. */
export const dfAt = (spots, t, spread = 0) => (1 + spotAt(spots, t) + spread) ** -t;
/** Price of flows [{ t, cf }] discounted on the spot curve (plus a constant spread, e.g. a z-spread). */
export const priceFromSpots = (flows, spots, spread = 0) => flows.reduce((s, { t, cf }) => s + cf * dfAt(spots, t, spread), 0);
/** The forward rate from t1 to t2 years: ((1 + z2)^t2 ÷ (1 + z1)^t1)^(1/(t2 − t1)) − 1 (t1 = 0 gives the spot rate). */
export function forwardRate(spots, t1, t2) {
  const g1 = t1 === 0 ? 1 : (1 + spotAt(spots, t1)) ** t1, g2 = (1 + spotAt(spots, t2)) ** t2;
  return (g2 / g1) ** (1 / (t2 - t1)) - 1;
}
/** One-year forward rates f(t−1, t) for t = 1…n (the first is the 1-year spot rate). */
export const forwardCurve = (spots) => spots.map((_, i) => forwardRate(spots, i, i + 1));
/** Spot rates from a run of one-year forward rates: z_n = (Π (1 + f_i))^(1/n) − 1. */
export function spotsFromForwards(forwards) {
  let g = 1;
  return forwards.map((f, i) => { g *= 1 + f; return g ** (1 / (i + 1)) - 1; });
}
/** Par yields of annual-pay bonds for each maturity 1…n: (1 − DF_n) ÷ Σ DF_i (the swap-rate formula). */
export const parYields = (spots) => spots.map((_, i) => swapRate(discountFactors(spots.slice(0, i + 1))));
/** The spot curve shifted by a constant or by a function of maturity (applied at each whole year). */
export const shiftCurve = (spots, shift) => spots.map((z, i) => z + (typeof shift === 'function' ? shift(i + 1) : shift));

// ---------------------------------------------------------------- interest-rate risk
/**
 * Yield-based measures of any flows [{ t, cf }] at a yield compounded `freq` times a year: price, Macaulay duration
 * (Σ t·PV ÷ P, years), modified duration (Macaulay ÷ (1 + y/f)), convexity (years², as in core/fin.js), dollar
 * duration (modified × price) and DV01 (the price change for one basis point, dollar duration × 0.0001).
 */
export function flowMeasures(flows, y, freq = 1) {
  const r = y / freq;
  let price = 0, mac = 0, conv = 0;
  for (const { t, cf } of flows) {
    const k = t * freq, pv = cf / (1 + r) ** k;
    price += pv; mac += t * pv; conv += cf * k * (k + 1) / (1 + r) ** (k + 2);
  }
  const macaulay = mac / price, modified = macaulay / (1 + r);
  return { price, macaulay, modified, convexity: conv / (price * freq * freq), dollarDuration: modified * price, dv01: modified * price * 1e-4 };
}
export const macaulay = (flows, y, freq = 1) => flowMeasures(flows, y, freq).macaulay;
export const modified = (flows, y, freq = 1) => flowMeasures(flows, y, freq).modified;
/**
 * Curve-based (Fisher–Weil) measures of flows on the annual spot curve: price, Macaulay duration Σ t·PV ÷ P,
 * duration for a parallel shift of the spot rates −(1/P) dP/dz = Σ t·CF·(1 + z_t)^(−t−1) ÷ P, convexity
 * Σ t(t+1)·CF·(1 + z_t)^(−t−2) ÷ P, and DV01. With a flat curve they equal the yield-based measures (freq 1).
 */
export function curveMeasures(flows, spots, spread = 0) {
  let price = 0, mac = 0, dur = 0, conv = 0;
  for (const { t, cf } of flows) {
    const g = 1 + spotAt(spots, t) + spread, pv = cf * g ** -t;
    price += pv; mac += t * pv; dur += t * cf * g ** (-t - 1); conv += t * (t + 1) * cf * g ** (-t - 2);
  }
  return { price, macaulay: mac / price, duration: dur / price, convexity: conv / price, dv01: dur * 1e-4 };
}
const asPriceFn = (a) => (typeof a === 'function' ? a : a.price);
/**
 * Effective duration from a pricing function: (P(−Δy) − P(+Δy)) ÷ (2 P₀ Δy). `priceAt(shift)` returns the price when
 * rates move by `shift` (a yield or the whole curve; for bonds with options, the model price). Also accepts { price, dy }.
 */
export function effectiveDuration(priceAt, dy = 1e-4) {
  if (typeof priceAt === 'object') { dy = priceAt.dy ?? dy; }
  const P = asPriceFn(priceAt);
  return (P(-dy) - P(dy)) / (2 * P(0) * dy);
}
/** Effective convexity: (P(−Δy) + P(+Δy) − 2P₀) ÷ (P₀ Δy²). Negative for a callable bond near its call price. */
export function effectiveConvexity(priceAt, dy = 1e-3) {
  if (typeof priceAt === 'object') { dy = priceAt.dy ?? dy; }
  const P = asPriceFn(priceAt), p0 = P(0);
  return (P(-dy) + P(dy) - 2 * p0) / (p0 * dy * dy);
}
/** DV01 (price value of a basis point) from a pricing function: the price change for a one-basis-point fall in rates. */
export function dv01(priceAt, dy = 1e-4) {
  const P = asPriceFn(priceAt);
  return (P(-dy) - P(dy)) / 2 * (1e-4 / dy);
}
/** Price change estimated from duration and convexity (in price units): P × (−D·Δy + ½·C·Δy²). */
export const priceChange = ({ price, modified: D, convexity = 0 }, dy) => price * priceChangeApprox({ modified: D, convexity }, dy);
/**
 * Key-rate durations: the curve is bumped by Δy at one key maturity, the bump falling linearly to zero at the
 * neighbouring keys (flat before the first key and after the last), and the flows repriced. The bumps add up to a
 * parallel shift, so the key-rate durations add up to (very nearly) the effective duration.
 * Returns [{ key, duration }] for keys (whole years on the curve), with the total.
 */
export function keyRateDurations(flows, spots, keys = [1, 2, 3, 5, 7, 10], dy = 1e-4) {
  const P0 = priceFromSpots(flows, spots);
  const weight = (i, t) => {
    const k = keys[i], lo = keys[i - 1], hi = keys[i + 1];
    if (t === k) return 1;
    if (t < k) return lo === undefined ? 1 : t > lo ? (t - lo) / (k - lo) : 0;
    return hi === undefined ? 1 : t < hi ? (hi - t) / (hi - k) : 0;
  };
  const list = keys.map((key, i) => {
    const up = priceFromSpots(flows, shiftCurve(spots, (t) => dy * weight(i, t))), down = priceFromSpots(flows, shiftCurve(spots, (t) => -dy * weight(i, t)));
    return { key, duration: (down - up) / (2 * P0 * dy) };
  });
  return { list, total: list.reduce((s, k) => s + k.duration, 0), weight };
}
/** Value-weighted duration (and convexity) of a portfolio: holdings [{ value, duration, convexity? }]. */
export function portfolioDuration(holdings) {
  const value = holdings.reduce((s, h) => s + h.value, 0);
  return { value, duration: holdings.reduce((s, h) => s + h.value * h.duration, 0) / value, convexity: holdings.reduce((s, h) => s + h.value * (h.convexity ?? 0), 0) / value };
}

// ---------------------------------------------------------------- immunisation and cash-flow matching
const curveFor = (curve, flowsList) => {
  if (typeof curve !== 'number') return curve;
  const n = Math.ceil(Math.max(...flowsList.flat().map((f) => f.t)));
  return Array(n).fill(curve);
};
const liabilityFlows = (liabilities) => liabilities.map((l) => ({ t: l.t, cf: l.amount ?? l.cf }));
/**
 * Immunise liabilities [{ t, amount }] with two bonds [{ name?, flows }] on a spot curve (an array of annual spot
 * rates, or one number for a flat curve). Redington's conditions: the bonds' present value equals the liabilities',
 * their duration (for a parallel shift of the spot curve) equals the liabilities', and their convexity is at least
 * the liabilities'. Bonds are valued on the curve (their fair value per unit of flows). Values may be negative when the
 * liability duration lies outside the two bonds' durations (a short position).
 */
export function immunise({ liabilities, bonds, curve }) {
  const Lf = liabilityFlows(liabilities), spots = curveFor(curve, [Lf, ...bonds.map((b) => b.flows)]);
  const L = curveMeasures(Lf, spots), [a, b] = bonds.map((x) => ({ ...x, ...curveMeasures(x.flows, spots) }));
  const va = L.price * (L.duration - b.duration) / (a.duration - b.duration), vb = L.price - va;
  const holdings = [[a, va], [b, vb]].map(([x, v]) => ({ name: x.name, value: v, weight: v / L.price, units: v / x.price, unitPrice: x.price, duration: x.duration, macaulay: x.macaulay, convexity: x.convexity }));
  const pf = { value: va + vb, duration: (va * a.duration + vb * b.duration) / L.price, convexity: (va * a.convexity + vb * b.convexity) / L.price, macaulay: (va * a.macaulay + vb * b.macaulay) / L.price };
  return { spots, liability: L, holdings, portfolio: pf, redington: pf.convexity >= L.convexity - 1e-12 };
}
/** Assets less liabilities after the spot curve moves (shift: a number or a function of maturity). holdings: [{ flows, units }]. */
export function surplus({ liabilities, holdings, spots, shift = 0 }) {
  const s = shiftCurve(spots, shift);
  return holdings.reduce((v, h) => v + h.units * priceFromSpots(h.flows, s), 0) - priceFromSpots(liabilityFlows(liabilities), s);
}
/**
 * Cash-flow matching (dedication), greedy from the last liability back to the first. For each liability date T the
 * bond maturing at T with the highest yield to maturity is bought, in just enough units (fractions allowed; each unit
 * is 100 of face) that the cash arriving after the previous liability date and up to T, carried to T at `carry`,
 * covers the liability. Bonds pay annually and mature on liability dates: [{ name, years, couponRate, price }].
 * Returns the holdings, their cost, and a year-by-year schedule of cash in, liability and balance (carried at `carry`).
 */
export function cashFlowMatch({ liabilities, bonds, carry = 0 }) {
  const L = liabilities.map((l) => ({ t: l.t, amount: l.amount })).sort((x, y) => x.t - y.t);
  const flowsOf = (b) => flowsTo({ couponRate: b.couponRate, freq: 1, years: b.years });
  const chosen = [];
  for (let i = L.length - 1; i >= 0; i--) {
    const T = L[i].t, prev = i ? L[i - 1].t : 0;
    const cands = bonds.filter((b) => b.years === T);
    if (!cands.length) throw new Error(`no bond matures at year ${T}`);
    const bond = cands.map((b) => ({ b, y: bondYield({ face: 100, couponRate: b.couponRate, years: b.years, freq: 1 }, b.price) })).sort((x, y) => y.y - x.y)[0].b;
    const within = (f) => f.filter(({ t }) => t > prev && t <= T).reduce((s, { t, cf }) => s + cf * (1 + carry) ** (T - t), 0);
    const have = chosen.reduce((s, h) => s + h.units * within(flowsOf(h.bond)), 0);
    const units = Math.max(0, (L[i].amount - have) / within(flowsOf(bond)));
    chosen.push({ bond, units, cost: units * bond.price });
  }
  chosen.reverse();
  const T = Math.max(...L.map((l) => l.t), ...chosen.map((h) => h.bond.years));
  const schedule = [];
  let bal = 0;
  for (let t = 1; t <= T; t++) {
    const cashIn = chosen.reduce((s, h) => s + h.units * flowsOf(h.bond).filter((f) => f.t === t).reduce((a, f) => a + f.cf, 0), 0);
    const liability = L.filter((l) => l.t === t).reduce((s, l) => s + l.amount, 0);
    bal = bal * (1 + carry) + cashIn - liability;
    schedule.push({ t, cashIn, liability, balance: bal });
  }
  return { holdings: chosen, cost: chosen.reduce((s, h) => s + h.cost, 0), schedule, method: 'greedy, last liability first; highest-yielding bond maturing on each date; fractional units' };
}

// ---------------------------------------------------------------- floating-rate notes
const benchPath = (benchmark, n) => (Array.isArray(benchmark) ? benchmark : Array(n).fill(benchmark));
/**
 * Price of a floating-rate note on a reset date: each period pays (benchmark + quoted margin) ÷ f on the face and is
 * discounted at (benchmark + discount margin) ÷ f per period. The benchmark is projected flat (a number) or given for
 * each period (an array). The coupon for the coming period was fixed at today's reset; `firstCoupon` (a rate a year)
 * overrides it, which is how a benchmark move is priced (it changes later coupons, not the one already set). At a
 * discount margin equal to the quoted margin the note is worth par.
 */
export function frnPrice({ face = 100, quotedMargin, discountMargin, benchmark, years, freq, firstCoupon }) {
  const n = Math.round(years * freq), b = benchPath(benchmark, n);
  let price = 0, disc = 1;
  for (let k = 0; k < n; k++) {
    disc /= 1 + (b[k] + discountMargin) / freq;
    const rate = k === 0 && firstCoupon != null ? firstCoupon : b[k] + quotedMargin;
    price += (face * rate / freq + (k === n - 1 ? face : 0)) * disc;
  }
  return price;
}
/** The discount margin that prices the note at `price`. */
export const discountMargin = (spec) => solve((dm) => frnPrice({ ...spec, discountMargin: dm }) - spec.price, -0.5, 1);
/**
 * An FRN's two durations. Rate duration: the benchmark moves every future coupon and the discount rate together, but
 * the coupon already set today stays put, so it is short (about the time to the next reset). Spread duration: only the
 * discount margin moves, so it is close to a fixed-rate bond's of the same maturity.
 */
export function frnDurations(spec, dy = 1e-4) {
  const b0 = Array.isArray(spec.benchmark) ? spec.benchmark[0] : spec.benchmark;
  const at = (db, dm) => frnPrice({ ...spec, benchmark: Array.isArray(spec.benchmark) ? spec.benchmark.map((x) => x + db) : spec.benchmark + db, discountMargin: spec.discountMargin + dm, firstCoupon: b0 + spec.quotedMargin });
  return { rate: effectiveDuration((s) => at(s, 0), dy), spread: effectiveDuration((s) => at(0, s), dy) };
}

// ---------------------------------------------------------------- inflation-linked bonds
/** Index ratio: the reference CPI on a date ÷ the bond's base (issue) reference CPI. */
export const indexRatio = (refCpi, baseCpi) => refCpi / baseCpi;
/** Index ratios at each payment date k/f (k = 1…n) from a starting ratio and inflation (a constant, or one rate a year). */
export function projectIndexRatios({ start = 1, inflation, years, freq = 1 }) {
  const n = Math.round(years * freq), rate = (t) => (Array.isArray(inflation) ? inflation[Math.min(inflation.length - 1, Math.ceil(t) - 1)] : inflation);
  const out = []; let r = start;
  for (let k = 1; k <= n; k++) { r *= (1 + rate(k / freq)) ** (1 / freq); out.push(r); }
  return out;
}
/**
 * Cash flows of an inflation-linked bond: each coupon is face × real coupon ÷ f × the index ratio on its date; the
 * principal repaid is face × the final index ratio, or face if that is less and the bond has a deflation floor.
 */
export function linkerFlows({ face = 100, realCoupon, freq = 1, ratios, floor = true }) {
  const n = ratios.length;
  return ratios.map((ratio, k) => {
    const coupon = face * realCoupon / freq * ratio, principal = k === n - 1 ? face * (floor ? Math.max(1, ratio) : ratio) : 0;
    return { t: (k + 1) / freq, ratio, coupon, principal, cf: coupon + principal };
  });
}
/** Price of a linker on a coupon date: the real price (real flows at the real yield) × the index ratio. */
export function linkerPrice({ face = 100, realCoupon, realYield, years, freq = 1, ratio = 1 }) {
  const real = bondAtYield({ face, couponRate: realCoupon, years, freq }, realYield).price;
  return { real, nominal: real * ratio };
}
/** Breakeven inflation from a nominal and a real yield of the same maturity: exact (Fisher) and approximate. */
export const breakevenInflation = (nominalYield, realYield) => ({ exact: (1 + nominalYield) / (1 + realYield) - 1, approx: nominalYield - realYield });

// ---------------------------------------------------------------- credit risk
/** Expected loss: exposure at default × probability of default × loss given default. */
export const expectedLoss = ({ ead, pd, lgd }) => ead * pd * lgd;
/** Unexpected loss of one exposure (standard deviation of loss, LGD fixed): EAD × LGD × √(PD(1 − PD)). */
export const unexpectedLoss = ({ ead, pd, lgd }) => ead * lgd * Math.sqrt(pd * (1 - pd));
/** A loan book's expected loss by segment [{ name, ead, pd, lgd }] and in total (EL rate = EL ÷ EAD). */
export function lossBook(segments) {
  const rows = segments.map((s) => ({ ...s, el: expectedLoss(s), ul: unexpectedLoss(s) }));
  const ead = rows.reduce((a, r) => a + r.ead, 0), el = rows.reduce((a, r) => a + r.el, 0);
  return { rows, ead, el, elRate: el / ead };
}
/** Marginal default probabilities from cumulative ones c_1…c_n: unconditional c_t − c_{t−1}, and conditional on survival to t − 1. */
export function marginalPD(cumulative) {
  const prev = (i) => (i ? cumulative[i - 1] : 0);
  return { unconditional: cumulative.map((c, i) => c - prev(i)), conditional: cumulative.map((c, i) => (c - prev(i)) / (1 - prev(i))) };
}
/** Hazard rates (continuous, a year) from cumulative PDs: piecewise h_t = ln((1 − c_{t−1}) ÷ (1 − c_t)), and average −ln(1 − c_t) ÷ t. */
export function hazardFromCumulative(cumulative) {
  return { piecewise: cumulative.map((c, i) => Math.log((1 - (i ? cumulative[i - 1] : 0)) / (1 - c))), average: cumulative.map((c, i) => -Math.log(1 - c) / (i + 1)) };
}
/** Survival probability to t: e^(−h t) for a constant hazard, or with piecewise annual hazards [h_1, h_2, …]. */
export function survival(hazard, t) {
  if (!Array.isArray(hazard)) return Math.exp(-hazard * t);
  let s = 0;
  for (let i = 0; i < Math.ceil(t); i++) s += hazard[Math.min(i, hazard.length - 1)] * Math.min(1, t - i);
  return Math.exp(-s);
}
/**
 * Credit spread from default risk alone: approximately PD × LGD a year; exactly, for a one-year zero-coupon bond priced
 * at its expected payoff discounted at the risk-free rate r, (1 + r) ÷ (1 − PD × LGD) − 1 − r.
 */
export const creditSpreadApprox = (pd, lgd, r = 0) => ({ approx: pd * lgd, exact: (1 + r) / (1 - pd * lgd) - 1 - r });
/**
 * Price of a risky bond as its expected cash flows discounted on the risk-free spot curve: each promised flow is paid
 * if the issuer survives to its date; if it defaults in the period before, `recovery` × face is paid on that date.
 * Default risk from a constant (or piecewise annual) hazard rate. Returns { price, riskFree, creditLoss, survival }.
 */
export function riskyBondPrice({ flows, spots, hazard, recovery, face = 100 }) {
  let price = 0, riskFree = 0, prevS = 1;
  const S = [];
  for (const { t, cf } of [...flows].sort((a, b) => a.t - b.t)) {
    const s = survival(hazard, t), df = dfAt(spots, t);
    price += df * (s * cf + (prevS - s) * recovery * face);
    riskFree += df * cf;
    S.push(s); prevS = s;
  }
  return { price, riskFree, creditLoss: riskFree - price, survival: S };
}
/** Z-spread (static spread): the constant spread over every spot rate that prices the flows at `price`. */
export const zSpread = ({ flows, spots, price }) => solve((s) => priceFromSpots(flows, spots, s) - price, -0.05, 1);
export const staticSpread = zSpread;
/** Rating migration: the one-year matrix (rows sum to 1, the last state absorbing default) raised to `years`. */
export function migration(matrix, years) {
  const n = matrix.length, mul = (A, B) => A.map((row, i) => B[0].map((_, j) => row.reduce((s, a, k) => s + a * B[k][j], 0)));
  let M = matrix.map((row, i) => row.map((_, j) => (i === j ? 1 : 0)));
  for (let y = 0; y < years; y++) M = mul(M, matrix);
  return M;
}
/** Cumulative default probabilities by starting rating for years 1…n from a one-year migration matrix (default = last state). */
export function cumulativeDefaults(matrix, years) {
  const d = matrix.length - 1, out = matrix.slice(0, d).map(() => []);
  let M = matrix;
  for (let y = 1; y <= years; y++) { out.forEach((row, i) => row.push(M[i][d])); M = M.map((row) => matrix[0].map((_, j) => row.reduce((s, a, k) => s + a * matrix[k][j], 0))); }
  return out;
}

// ---------------------------------------------------------------- securitisation
/** CPR under the PSA benchmark: speed/100 × 6% × min(1, age ÷ 30), age = month + seasoning (months). */
export const psa = ({ speed = 100, month, seasoning = 0 }) => (speed / 100) * 0.06 * Math.min(1, (month + seasoning) / 30);
/** Single monthly mortality from a CPR: 1 − (1 − CPR)^(1/12). */
export const smm = (cpr) => 1 - (1 - cpr) ** (1 / 12);
/** CPR from an SMM: 1 − (1 − SMM)^12. */
export const cprFromSmm = (s) => 1 - (1 - s) ** 12;
/**
 * Monthly cash flows of a mortgage pass-through: level payments at the WAC re-amortised each month over the remaining
 * term; prepayments at a PSA speed (or a constant `cpr`); investors receive interest at the net coupon and all
 * principal; the servicer keeps the difference. Rows: { month, begin, payment, scheduled, prepaid, principal,
 * interest (to investors), servicing, cash, end }. WAL = Σ (month ÷ 12 × principal) ÷ Σ principal, in years.
 */
export function passThrough({ balance, wac, netCoupon, months, psa: speed = 100, cpr = null, seasoning = 0 }) {
  const r = wac / 12, rows = [];
  let b = balance;
  for (let m = 1; m <= months; m++) {
    const left = months - m + 1, payment = b > 0 ? b * r / (1 - (1 + r) ** -left) : 0;
    const gross = b * r, scheduled = payment - gross, s = smm(cpr ?? psa({ speed, month: m, seasoning }));
    const prepaid = s * (b - scheduled), principal = scheduled + prepaid, interest = b * netCoupon / 12;
    rows.push({ month: m, begin: b, payment, scheduled, prepaid, principal, interest, servicing: gross - interest, cash: principal + interest, end: b - principal });
    b -= principal;
  }
  const tp = rows.reduce((s, x) => s + x.principal, 0);
  return { rows, wal: rows.reduce((s, x) => s + x.month / 12 * x.principal, 0) / tp, totalPrincipal: tp, totalInterest: rows.reduce((s, x) => s + x.interest, 0) };
}
/**
 * Sequential-pay tranching of a pass-through's principal: all principal goes to the first tranche until it is repaid,
 * then to the next. Tranches [{ name, size, coupon? }] must add up to the pool's balance. Interest, when a coupon is
 * given, is the tranche's balance × coupon ÷ 12. Returns each tranche's monthly principal, WAL and principal window.
 */
export function sequentialTranches(rows, tranches) {
  const pool = rows[0].begin, total = tranches.reduce((s, t) => s + t.size, 0);
  if (Math.abs(total - pool) > 1e-6 * pool) throw new Error('tranche sizes must add up to the pool balance');
  const out = tranches.map((t) => ({ ...t, principal: [], interest: [], balance: t.size }));
  for (const row of rows) {
    let p = row.principal;
    for (const t of out) {
      t.interest.push(t.coupon != null ? t.balance * t.coupon / 12 : 0);
      const pay = Math.min(t.balance, p); t.principal.push(pay); t.balance -= pay; p -= pay;
    }
  }
  return out.map((t) => {
    const paid = t.principal.reduce((s, x) => s + x, 0), idx = t.principal.map((x, i) => (x > 1e-9 ? i + 1 : 0)).filter(Boolean);
    return { name: t.name, size: t.size, coupon: t.coupon, principal: t.principal, interest: t.interest, paid, wal: t.principal.reduce((s, x, i) => s + (i + 1) / 12 * x, 0) / paid, first: idx[0], last: idx[idx.length - 1] };
  });
}
/**
 * Loss waterfall: pool losses are absorbed by the most junior tranche first. Tranches are listed senior first
 * [{ name, size }]. Returns each tranche's loss, its share lost, attachment and detachment points (as shares of the
 * pool), and any loss larger than the whole structure (unabsorbed).
 */
export function waterfall(poolLoss, tranches) {
  const total = tranches.reduce((s, t) => s + t.size, 0);
  let left = poolLoss, below = total;
  const rows = tranches.map((t) => { below -= t.size; return { name: t.name, size: t.size, attach: below / total, detach: (below + t.size) / total }; });
  for (let i = rows.length - 1; i >= 0; i--) { const l = Math.min(rows[i].size, Math.max(0, left)); rows[i].loss = l; rows[i].lossShare = l / rows[i].size; rows[i].remaining = rows[i].size - l; left -= l; }
  return { tranches: rows, absorbed: poolLoss - Math.max(0, left), unabsorbed: Math.max(0, left) };
}
