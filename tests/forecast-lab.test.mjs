// forecast-lab.test.mjs — the engine of Learn › Labs › S&P 500 forecast lab: yearly rows from the monthly file,
// each method's forecast, walk-forward scoring with no look-ahead, ranges, tuning. Reference values for the real
// data were computed independently with numpy. Run: node tests/forecast-lab.test.mjs
import { readFileSync } from 'node:fs';
import * as L from '../assets/js/core/forecast-lab.js';

let pass = 0, fail = 0;
const eq = (what, got, want) => { if (JSON.stringify(got) === JSON.stringify(want)) pass++; else { fail++; console.log(`✗ ${what}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`); } };
const ok = (what, cond) => eq(what, !!cond, true);
const near = (what, got, want, tol = 1e-9) => { if (Math.abs(got - want) <= tol) pass++; else { fail++; console.log(`✗ ${what}: got ${got}, want ${want}`); } };

// ---------------------------------------------------------------- helpers
near('quantile: median of 1..5', L.quantile([5, 1, 4, 2, 3], 0.5), 3);
near('quantile: interpolates', L.quantile([0, 10], 0.25), 2.5);
const line = L.lstsq([[1], [2], [3], [4]], [5, 7, 9, 11]);
near('lstsq: intercept of y = 3 + 2x', line[0], 3, 1e-6); near('lstsq: slope', line[1], 2, 1e-6);
const two = L.lstsq([[1, 0], [0, 1], [1, 1], [2, 1], [3, 5]], [1 + 2, 1 - 3, 1 + 2 - 3, 1 + 4 - 3, 1 + 6 - 15]);
near('lstsq: two inputs, b1', two[1], 2, 1e-6); near('lstsq: two inputs, b2', two[2], -3, 1e-6);
eq('lstsq: too few rows', L.lstsq([[1], [2]], [1, 2]), null);

// ---------------------------------------------------------------- a tiny hand-made file
const tiny = {
  months: ['2000-11', '2000-12', '2001-06', '2001-12', '2002-12', '2003-03'],
  price: [90, 100, 105, 110, 99, 108.9], dividend: [2, 2, 4, 4, null, null], earnings: [5, 5, 5, 5.5, 4.95, null],
  cpi: [1, 1, 1, 1, 1, 1], rate: [5, 5, 5, 4, 4, 4], cape: [null, 20, 21, 22, 19.8, 21],
};
const tr = L.annualRows(tiny);
eq('rows: one per December, then the part year', tr.map((r) => [r.year, r.partial]), [[2000, false], [2001, false], [2002, false], [2003, true]]);
eq('rows: first year has no return', tr[0].ret, null);
near('rows: 2001 price return', tr[1].ret, 0.10); near('rows: 2002 price return', tr[2].ret, -0.10);
near('rows: part year measured from the last December', tr[3].ret, 0.10); eq('rows: months in the part year', tr[3].months, 3);
near('rows: dividend yield', tr[1].x.dy, 4 / 110); near('rows: yield gap', tr[1].x.spread, 5.5 / 110 - 0.04);
near('rows: missing dividend is carried forward', tr[2].x.dy, 4 / 99);
const trd = L.annualRows(tiny, { dividends: true });
near('rows: total return adds a twelfth of the dividend rate each month', trd[1].ret, (110 + (4 + 4) / 12) / 100 - 1);

// ---------------------------------------------------------------- a synthetic market with a known rule
// 80 years; next year's return is exactly 0.30 - 0.10 * ln(CAPE), so the valuation line must find it
function synth(n = 80, tweak = null) {
  const months = [], price = [], dividend = [], earnings = [], cpi = [], rate = [], cape = [];
  let p = 100, seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let k = 0; k < n; k++) {
    const c = 8 + 30 * rnd();
    months.push(`${1900 + k}-12`); price.push(p); dividend.push(p * 0.03); earnings.push(p * 0.06); cpi.push(1); rate.push(4); cape.push(c);
    p *= 1 + 0.30 - 0.10 * Math.log(c);
  }
  const d = { months, price, dividend, earnings, cpi, rate, cape };
  if (tweak) tweak(d);
  return d;
}
const sr = L.annualRows(synth());
const o = 60;
near('valuation line recovers the rule exactly', L.predict('cape', {}, sr, o), sr[o + 1].ret, 1e-6);
const fit = L.fitted('cape', {}, sr, o);
near('fitted: intercept', fit.beta[0], 0.30, 1e-6); near('fitted: slope', fit.beta[1], -0.10, 1e-6); near('fitted: R squared', fit.r2, 1, 1e-6);
eq('fitted: one pair per completed year', fit.n, o);
near('long-run average is the mean of the returns so far', L.predict('mean', {}, sr, o), sr.slice(1, o + 1).reduce((s, r) => s + r.ret, 0) / o);
near('history window keeps only the last years', L.predict('mean', { window: 25 }, sr, o), sr.slice(o - 24, o + 1).reduce((s, r) => s + r.ret, 0) / 25);
eq('no change forecasts zero', L.predict('zero', {}, sr, o), 0);
near('repeat last year', L.predict('last', {}, sr, o), sr[o].ret);
near('recent average of 3', L.predict('avgk', { k: 3 }, sr, o), (sr[o].ret + sr[o - 1].ret + sr[o - 2].ret) / 3);
near('shrunk = weighted average of valuation and the mean', L.predict('shrink', { w: 0.25 }, sr, o), 0.25 * L.predict('cape', {}, sr, o) + 0.75 * L.predict('mean', {}, sr, o));
const parts = ['mean', 'ar1', 'cape', 'dy', 'spread'].map((id) => L.predict(id, {}, sr, o));
near('average of methods', L.predict('combo', {}, sr, o), parts.reduce((s, v) => s + v, 0) / 5);
ok('floor: a negative forecast becomes zero', (() => { const i = sr.findIndex((r, k) => k > 40 && k < sr.length - 1 && L.predict('cape', {}, sr, k) < 0); return i > 0 && L.predict('cape', { floor: true }, sr, i) === 0; })());
ok('too little history gives no forecast', Number.isNaN(L.predict('mean', {}, sr, 10)));
eq('first forecast needs 30 completed years', L.walk('mean', {}, sr)[0].origin, 1900 + L.MIN_TRAIN);

// no look-ahead: changing everything after an origin must not move the forecasts made at or before it
const changed = L.annualRows(synth(80, (d) => { for (let k = 62; k < 80; k++) { d.price[k] *= 3; d.cape[k] = 50; d.rate[k] = 9; } }));
for (const m of L.METHODS) {
  const a = L.walk(m, {}, sr).filter((d) => d.origin <= 1961), b = L.walk(m, {}, changed).filter((d) => d.origin <= 1961);
  ok(`no look-ahead: ${m.id}`, a.length > 10 && a.every((d, i) => d.f === b[i].f && d.lo === b[i].lo && d.hi === b[i].hi));
}

// ---------------------------------------------------------------- walk, ranges, score
const w = L.walk('mean', {}, sr);
const last = w.at(-1);
ok('walk: ends with the forecast that has no answer yet', last.future && last.a === null && last.year === 1980);
eq('walk: no range until 20 past misses', [w[19].lo === null, w[20].lo !== null], [true, true]);
const errs20 = w.slice(0, 20).map((d) => d.a - d.f);
near('walk: range is the forecast plus the 10th and 90th percentile of past misses', w[20].lo, w[20].f + L.quantile(errs20, 0.1));
near('walk: upper edge', w[20].hi, w[20].f + L.quantile(errs20, 0.9));
const hand = [{ year: 1, f: 0.10, a: 0.20, lo: 0, hi: 0.3 }, { year: 2, f: 0.10, a: -0.10, lo: 0, hi: 0.3 }, { year: 3, f: -0.05, a: -0.01, lo: null, hi: null }, { year: 4, f: 0.5, a: 0.1, partial: true }];
const hs = L.score(hand, { bench: [{ year: 1, f: 0 }, { year: 2, f: 0 }, { year: 3, f: 0 }] });
eq('score: part years are left out', hs.n, 3);
near('score: mean absolute error', hs.mae, (0.10 + 0.20 + 0.04) / 3); near('score: root mean square error', hs.rmse, Math.sqrt((0.01 + 0.04 + 0.0016) / 3));
near('score: bias is forecast minus actual', hs.bias, (-0.10 + 0.20 - 0.04) / 3); near('score: direction right two times in three', hs.hit, 2 / 3);
near('score: range held one time in two', hs.cover, 0.5); near('score: range width', hs.width, 0.3);
near('score: skill against the benchmark', hs.skill, 1 - (0.01 + 0.04 + 0.0016) / (0.04 + 0.01 + 0.0001));
eq('score: no direction call from a forecast of zero', L.score([{ year: 1, f: 0, a: 0.1 }]).hit, null);
eq('score: empty stretch', L.score(hand, { from: 10 }), { n: 0 });
const cs = L.score(L.walk('cape', {}, sr), { bench: L.walk('mean', {}, sr) });
ok('score: the true rule has no error and full skill', cs.rmse < 1e-6 && cs.skill > 0.999999);

// ---------------------------------------------------------------- tuning and the table
eq('grid: every combination of settings', L.paramGrid(L.methodById('shrink')).length, 3 * 4 * 2);
eq('grid: a method with no settings', L.paramGrid(L.methodById('zero')), [{}]);
const t = L.tune('avgk', sr, { from: 1940, to: 1960 });
ok('tune: the winner has the smallest error tried', t.tried.every((x) => x.rmse >= t.rmse) && t.tried.length === 4);
near('tune: its error is the score of those settings', L.score(L.walk('avgk', t.params, sr), { from: 1940, to: 1960 }).rmse, t.rmse);
const lb = L.leaderboard(sr, {}, { from: 1945, to: 1979 });
eq('table: best first, the true rule on top', [lb.table[0].id, lb.table[0].rank], ['cape', 1]);
ok('table: sorted by error', lb.table.every((r, i) => !i || r.score.rmse >= lb.table[i - 1].score.rmse));
near('table: the benchmark has skill 0', lb.table.find((r) => r.id === 'mean').score.skill, 0);
ok('text: settings in words', /history used: last 40 years/.test(L.paramText(L.methodById('mean'), { window: 40 })));

// ---------------------------------------------------------------- the real file
const data = JSON.parse(readFileSync(new URL('../assets/data/sp500-lab.json', import.meta.url), 'utf8'));
ok('data: every array as long as the months', ['price', 'dividend', 'earnings', 'cpi', 'rate', 'cape'].every((k) => data[k].length === data.months.length));
ok('data: months run without a gap', data.months.every((m, i) => !i || (+m.slice(0, 4) * 12 + +m.slice(5)) - (+data.months[i - 1].slice(0, 4) * 12 + +data.months[i - 1].slice(5)) === 1));
eq('data: starts in January 1871', data.months[0], '1871-01');
ok('data: prices all positive', data.price.every((v) => v > 0));
const rows = L.annualRows(data);
const y = (n) => rows.find((r) => r.year === n);
near('2025: price return, December average to December average', y(2025).ret, 0.14009858740190761, 1e-12);
near('2025: with dividends', L.annualRows(data, { dividends: true }).find((r) => r.year === 2025).ret, 0.15294980294165117, 1e-12);
const o24 = rows.findIndex((r) => r.year === 2024);
near('2025 forecast, long-run average (numpy)', L.predict('mean', {}, rows, o24), 0.06372624482369676, 1e-9);
near('2025 forecast, valuation line (numpy)', L.predict('cape', {}, rows, o24), 0.018834729185192772, 1e-7);
const f24 = L.fitted('cape', {}, rows, o24);
eq('valuation line: 143 pairs from 1881', f24.n, 143); near('valuation line: slope (numpy)', f24.beta[1], -0.05438415, 1e-6);
// month-end closes tell the same story as monthly averages, within a few points
const c = data.closes, ci = (m) => c.close[c.months.indexOf(m)];
near('cross-check: 2025 by month-end closes is within 4 points', ci('2025-12') / ci('2024-12') - 1, y(2025).ret, 0.04);
const all = L.leaderboard(rows, {}, { from: 1950, to: 2025 });
ok('real data: every method produces a full run', all.table.length === L.METHODS.length && all.table.every((r) => r.score.n === 76));
ok('real data: errors are the size of the market’s own swings', all.table.every((r) => r.score.rmse > 0.12 && r.score.rmse < 0.30));
const d = L.describeReturns(rows, { from: 1950, to: 2025 });
eq('describe: 76 years', d.n, 76); ok('describe: up in most years', d.up > 0.6 && d.up < 0.8);
const fut = L.walk('mean', {}, rows).at(-1);
ok('real data: the open forecast is for the year after the part year', fut.future && fut.year === rows.at(-1).year + 1 && fut.provisional === !!rows.at(-1).partial && fut.lo < fut.f && fut.hi > fut.f);

console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
