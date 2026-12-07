// forecast-lab.js — the engine behind Learn › Labs › S&P 500 forecast lab. Pure functions, no DOM.
//
// The unit is one calendar year. A forecast is made at the end of year Y (the "origin") for the return of year
// Y + 1, and every method may use only what was known at the origin. Scoring is walk-forward: the same exercise
// repeated for every origin in turn, so each forecast is out of sample.

const mean = (a) => (a.length ? a.reduce((s, v) => s + v, 0) / a.length : NaN);
const fin = Number.isFinite;

/** Quantile by linear interpolation on a copy of `a`. */
export function quantile(a, q) {
  const s = Float64Array.from(a).sort();
  if (!s.length) return NaN;
  const pos = (s.length - 1) * q, lo = Math.floor(pos), hi = Math.ceil(pos);
  return s[lo] + (s[hi] - s[lo]) * (pos - lo);
}

/** Least squares with an intercept. X is an array of rows. Returns the coefficients, intercept first, or null. */
export function lstsq(X, y) {
  const n = y.length, k = X[0].length + 1;
  if (n <= k) return null;
  const A = Array.from({ length: k }, () => new Float64Array(k + 1));
  for (let i = 0; i < n; i++) {
    const row = [1, ...X[i]];
    for (let a = 0; a < k; a++) { for (let b = 0; b < k; b++) A[a][b] += row[a] * row[b]; A[a][k] += row[a] * y[i]; }
  }
  for (let a = 1; a < k; a++) A[a][a] *= 1 + 1e-9; // a whisper of ridge keeps near-collinear predictors solvable
  for (let c = 0; c < k; c++) {
    let p = c; for (let r = c + 1; r < k; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
    if (Math.abs(A[p][c]) < 1e-14) return null;
    [A[c], A[p]] = [A[p], A[c]];
    for (let r = 0; r < k; r++) {
      if (r === c) continue;
      const f = A[r][c] / A[c][c];
      for (let b = c; b <= k; b++) A[r][b] -= f * A[c][b];
    }
  }
  return A.map((row, i) => row[k] / row[i]);
}

/**
 * Turn the monthly file into one row per year.
 * Row i: { year, month, price, ret, partial, months, x } where `ret` is the return of that year (December average
 * to December average, or to the latest month for a part year) and `x` holds what was known at the end of it.
 */
export function annualRows(data, { dividends = false } = {}) {
  const { months, price } = data;
  const carry = (arr) => { let last = null; return arr.map((v) => (v == null ? last : (last = v))); };
  const div = carry(data.dividend), earn = carry(data.earnings);
  const rows = [];
  let prev = -1;
  const push = (i, partial) => {
    const year = +months[i].slice(0, 4);
    let ret = null;
    if (prev >= 0) {
      let paid = 0;
      if (dividends) for (let j = prev + 1; j <= i; j++) paid += (div[j] ?? 0) / 12;
      ret = (price[i] + paid) / price[prev] - 1;
    }
    const cape = data.cape[i], dy = div[i] / price[i], ey = earn[i] / price[i], rate = data.rate[i] / 100;
    const ord = (m) => +m.slice(0, 4) * 12 + +m.slice(5);
    rows.push({ year, month: months[i], price: price[i], ret, partial, months: prev >= 0 ? ord(months[i]) - ord(months[prev]) : 0,
      x: { cape: cape ?? null, dy, ey, rate, spread: ey - rate, last: ret } });
    if (!partial) prev = i;
  };
  months.forEach((m, i) => { if (m.endsWith('-12')) push(i, false); });
  const lastI = months.length - 1;
  if (!months[lastI].endsWith('-12')) push(lastI, true);
  return rows;
}

const W = { id: 'window', label: 'History used', values: ['all', 60, 40, 25], default: 'all', show: (v) => (v === 'all' ? 'all of it' : `last ${v} years`) };
const FLOOR = { id: 'floor', label: 'Never forecast a fall', values: [false, true], default: false, show: (v) => (v ? 'on' : 'off') };
const reg = (cols) => ({ cols });
const X = {
  last: (x) => x.last, lncape: (x) => (x.cape > 0 ? Math.log(x.cape) : NaN), lndy: (x) => (x.dy > 0 ? Math.log(x.dy) : NaN),
  spread: (x) => x.spread, rate: (x) => x.rate,
};

/** The methods, in the order the page lists them. `kind` groups them: rule (no fitting), fit (a regression), mix. */
export const METHODS = [
  { id: 'mean', name: 'Long-run average', kind: 'rule', params: [W],
    idea: 'Next year will be an average year.',
    how: 'The plain average of every yearly return in the history. It knows nothing about today, which is exactly why it is the benchmark: a method that cannot beat it has learned nothing useful.' },
  { id: 'zero', name: 'No change', kind: 'rule', params: [],
    idea: 'The index ends next year where it is now.',
    how: 'A forecast of 0%. For prices this is the random-walk forecast: the best guess of tomorrow’s price is today’s.' },
  { id: 'last', name: 'Repeat last year', kind: 'rule', params: [],
    idea: 'Whatever happened this year happens again.',
    how: 'Next year’s return is set equal to this year’s. It is what the eye does with a chart.' },
  { id: 'avgk', name: 'Recent average', kind: 'rule', params: [{ id: 'k', label: 'Years averaged', values: [3, 5, 10, 20], default: 5, show: (v) => `${v} years` }],
    idea: 'The recent past is a better guide than the distant past.',
    how: 'The average return of the last few years only.' },
  { id: 'ar1', name: 'Last year, fitted', kind: 'fit', params: [W], ...reg(['last']),
    idea: 'Good years tend to follow good years, or bad ones: let the data say which, and how strongly.',
    how: 'A straight line fitted between each year’s return and the next year’s. If the slope comes out near zero the forecast falls back to the average.' },
  { id: 'cape', name: 'Valuation (CAPE)', kind: 'fit', params: [W, FLOOR], ...reg(['lncape']),
    idea: 'Expensive markets return less afterwards.',
    how: 'A line fitted between the cyclically adjusted price-earnings ratio (price over ten-year average real earnings) at the end of a year and the next year’s return.' },
  { id: 'dy', name: 'Dividend yield', kind: 'fit', params: [W, FLOOR], ...reg(['lndy']),
    idea: 'A high dividend yield means a cheap market and better returns ahead.',
    how: 'A line fitted between the dividend yield at the end of a year and the next year’s return.' },
  { id: 'spread', name: 'Earnings yield less bond yield', kind: 'fit', params: [W, FLOOR], ...reg(['spread']),
    idea: 'Shares do well when they yield more than bonds.',
    how: 'A line fitted between the gap (earnings yield minus the long government bond yield) and the next year’s return. Often called the Fed model.' },
  { id: 'kitchen', name: 'Everything at once', kind: 'fit', params: [W, FLOOR], ...reg(['lncape', 'lndy', 'rate', 'spread', 'last']),
    idea: 'More inputs must make a better forecast.',
    how: 'One regression on five inputs together: CAPE, dividend yield, the bond yield, the yield gap and last year’s return. It fits the past better than any single input. Watch what that is worth.' },
  { id: 'shrink', name: 'Valuation, shrunk', kind: 'mix', params: [{ id: 'w', label: 'Weight on valuation', values: [0.25, 0.5, 0.75], default: 0.5, show: (v) => `${Math.round(v * 100)}%` }, W, FLOOR],
    idea: 'Believe the valuation signal a little, not fully.',
    how: 'A weighted average of the valuation forecast and the long-run average. Pulling a noisy forecast toward a dull one is the oldest fix for overfitting.' },
  { id: 'combo', name: 'Average of methods', kind: 'mix', params: [W, FLOOR],
    idea: 'No single method is right, so average several.',
    how: 'The plain average of five forecasts: long-run average, last year fitted, valuation, dividend yield and the yield gap. Their errors partly cancel.' },
];
export const methodById = (id) => METHODS.find((m) => m.id === id);
export const defaultParams = (m) => Object.fromEntries(m.params.map((p) => [p.id, p.default]));
export const paramText = (m, params) => m.params.map((p) => `${p.label.toLowerCase()}: ${p.show(params[p.id] ?? p.default)}`).join('; ');

/** Every combination of a method's settings. */
export function paramGrid(m) {
  return m.params.reduce((acc, p) => acc.flatMap((o) => p.values.map((v) => ({ ...o, [p.id]: v }))), [{}]);
}

// training pairs known at origin o: what was known at the end of year t, and the return of year t + 1 (t + 1 <= o)
function pairs(rows, o, cols, window) {
  const out = [];
  for (let t = 0; t < o; t++) {
    const nx = rows[t + 1];
    if (nx.partial || !fin(nx.ret)) continue;
    const xs = cols.map((c) => X[c](rows[t].x));
    if (xs.every(fin)) out.push({ xs, y: nx.ret });
  }
  const used = window === 'all' || !window ? out : out.slice(-window);
  used.total = out.length; // the method must have MIN_TRAIN years behind it even when it then uses fewer
  return used;
}

export const MIN_TRAIN = 30;

/** One forecast: the return of the year after rows[o], from rows[0..o] only. NaN when the method cannot run yet. */
export function predict(method, params, rows, o) {
  const m = typeof method === 'string' ? methodById(method) : method;
  const p = { ...defaultParams(m), ...params };
  const floor = (v) => (p.floor && fin(v) ? Math.max(0, v) : v);
  const base = () => { const ps = pairs(rows, o, [], p.window); return ps.total >= MIN_TRAIN ? mean(ps.map((q) => q.y)) : NaN; };
  switch (m.id) {
    case 'zero': return pairs(rows, o, [], 'all').length >= MIN_TRAIN ? 0 : NaN;
    case 'mean': return base();
    case 'last': return pairs(rows, o, [], 'all').length >= MIN_TRAIN && fin(rows[o].ret) ? rows[o].ret : NaN;
    case 'avgk': {
      const rs = []; for (let t = o; t >= 1 && rs.length < p.k; t--) if (fin(rows[t].ret)) rs.push(rows[t].ret);
      return pairs(rows, o, [], 'all').length >= MIN_TRAIN && rs.length === p.k ? mean(rs) : NaN;
    }
    case 'shrink': {
      const a = predict('cape', { window: p.window }, rows, o), b = base();
      return floor(p.w * a + (1 - p.w) * b);
    }
    case 'combo': {
      const fs = ['mean', 'ar1', 'cape', 'dy', 'spread'].map((id) => predict(id, { window: p.window }, rows, o));
      return fs.every(fin) ? floor(mean(fs)) : NaN;
    }
    default: {
      const ps = pairs(rows, o, m.cols, p.window);
      if (ps.total < MIN_TRAIN) return NaN;
      const now = m.cols.map((c) => X[c](rows[o].x));
      if (!now.every(fin)) return NaN;
      const beta = lstsq(ps.map((q) => q.xs), ps.map((q) => q.y));
      if (!beta) return NaN;
      return floor(beta[0] + now.reduce((s, v, i) => s + v * beta[i + 1], 0));
    }
  }
}

/** The fitted line of a regression method at origin o, for showing the working. */
export function fitted(method, params, rows, o) {
  const m = typeof method === 'string' ? methodById(method) : method;
  if (!m.cols) return null;
  const p = { ...defaultParams(m), ...params };
  const ps = pairs(rows, o, m.cols, p.window);
  if (ps.total < MIN_TRAIN) return null;
  const beta = lstsq(ps.map((q) => q.xs), ps.map((q) => q.y));
  if (!beta) return null;
  const ybar = mean(ps.map((q) => q.y));
  let sse = 0, sst = 0;
  ps.forEach((q) => { const f = beta[0] + q.xs.reduce((s, v, i) => s + v * beta[i + 1], 0); sse += (q.y - f) ** 2; sst += (q.y - ybar) ** 2; });
  return { beta, n: ps.length, r2: 1 - sse / sst, cols: m.cols, points: ps };
}

/**
 * Walk forward: one forecast per origin, each from earlier data only. The range around a forecast comes from the
 * method's own past misses: the middle `level` share of the errors it had made before that origin.
 */
export function walk(method, params, rows, { level = 0.8, minErrors = 20 } = {}) {
  const out = [], errs = [];
  for (let o = 1; o < rows.length - 1; o++) {
    const f = predict(method, params, rows, o);
    if (!fin(f)) continue;
    const target = rows[o + 1];
    const item = { year: target.year, origin: rows[o].year, f, a: target.ret, partial: !!target.partial, lo: null, hi: null };
    if (errs.length >= minErrors) { item.lo = f + quantile(errs, (1 - level) / 2); item.hi = f + quantile(errs, 1 - (1 - level) / 2); }
    out.push(item);
    if (!target.partial && fin(target.ret)) errs.push(target.ret - f);
  }
  // the forecast after the last row: nothing to compare it with yet
  const o = rows.length - 1, f = predict(method, params, rows, o);
  if (fin(f)) {
    const item = { year: rows[o].year + 1, origin: rows[o].year, f, a: null, partial: false, future: true, provisional: !!rows[o].partial, lo: null, hi: null };
    if (errs.length >= minErrors) { item.lo = f + quantile(errs, (1 - level) / 2); item.hi = f + quantile(errs, 1 - (1 - level) / 2); }
    out.push(item);
  }
  return out;
}

/** Score the forecasts for the years from..to against what happened. `bench` is another walk (the long-run average). */
export function score(list, { from = -Infinity, to = Infinity, bench = null } = {}) {
  const rows = list.filter((d) => d.year >= from && d.year <= to && !d.partial && !d.future && fin(d.a));
  const n = rows.length;
  if (!n) return { n: 0 };
  const e = rows.map((d) => d.f - d.a);
  const sse = e.reduce((s, v) => s + v * v, 0);
  const calls = rows.filter((d) => d.f !== 0);
  const ranged = rows.filter((d) => d.lo != null);
  const out = {
    n, from: rows[0].year, to: rows[n - 1].year,
    mae: mean(e.map(Math.abs)), rmse: Math.sqrt(sse / n), bias: mean(e),
    hit: calls.length ? calls.filter((d) => (d.f > 0) === (d.a > 0)).length / calls.length : null,
    cover: ranged.length ? ranged.filter((d) => d.a >= d.lo && d.a <= d.hi).length / ranged.length : null,
    width: ranged.length ? mean(ranged.map((d) => d.hi - d.lo)) : null, ranged: ranged.length,
    skill: null,
  };
  if (bench) {
    const by = new Map(bench.map((d) => [d.year, d.f]));
    let s1 = 0, s0 = 0, k = 0;
    rows.forEach((d) => { const b = by.get(d.year); if (fin(b)) { s1 += (d.a - d.f) ** 2; s0 += (d.a - b) ** 2; k++; } });
    if (k === n && s0 > 0) out.skill = 1 - s1 / s0; // out-of-sample R squared against the benchmark: above 0 beats it
  }
  return out;
}

/** Try every setting of a method and keep the one with the smallest root-mean-square error over from..to. */
export function tune(method, rows, { from, to }) {
  const m = typeof method === 'string' ? methodById(method) : method;
  const grid = paramGrid(m);
  let best = null;
  const tried = grid.map((params) => {
    const sc = score(walk(m, params, rows), { from, to });
    const item = { params, rmse: sc.n ? sc.rmse : Infinity, n: sc.n };
    if (!best || item.rmse < best.rmse - 1e-12) best = item;
    return item;
  });
  return { params: best.params, rmse: best.rmse, tried };
}

/** Every method scored over one stretch of years, best first. `paramsBy` maps method id to its settings. */
export function leaderboard(rows, paramsBy, { from, to }) {
  const walks = Object.fromEntries(METHODS.map((m) => [m.id, walk(m, paramsBy[m.id] || {}, rows)]));
  const bench = walk('mean', {}, rows);
  const table = METHODS.map((m) => ({ id: m.id, name: m.name, params: paramsBy[m.id] || {}, score: score(walks[m.id], { from, to, bench }) }))
    .filter((r) => r.score.n > 0)
    .sort((a, b) => a.score.rmse - b.score.rmse);
  table.forEach((r, i) => { r.rank = i + 1; });
  return { table, walks, bench };
}

/** How the yearly returns themselves are spread: the yardstick every error on the page is read against. */
export function describeReturns(rows, { from = -Infinity, to = Infinity } = {}) {
  const r = rows.filter((d) => !d.partial && fin(d.ret) && d.year >= from && d.year <= to).map((d) => d.ret);
  const mu = mean(r);
  return { n: r.length, mean: mu, sd: Math.sqrt(r.reduce((s, v) => s + (v - mu) ** 2, 0) / (r.length - 1)),
    up: r.filter((v) => v > 0).length / r.length, min: Math.min(...r), max: Math.max(...r), q10: quantile(r, 0.1), q90: quantile(r, 0.9) };
}
