// f13-assess.test.mjs — F13's assessments and applied project: every numerical answer agrees with an independent
// recomputation (plain arithmetic, searches and small simulations here, not the institutions engine or case.js's DERIVED /
// PROJECT_DERIVED), the keyed options are the intended ones, each module test covers every lesson in its module, the
// project's widgets run at their limits and defaults and reproduce the stage answers, and the `verify` rows hold.
// Run: node tests/f13-assess.test.mjs
import { items as M1 } from '../assets/js/data/study/f13/assess-m1.js?v=50';
import { items as M2 } from '../assets/js/data/study/f13/assess-m2.js?v=50';
import { items as M3 } from '../assets/js/data/study/f13/assess-m3.js?v=50';
import { items as M4 } from '../assets/js/data/study/f13/assess-m4.js?v=50';
import { items as DG, route } from '../assets/js/data/study/f13/assess-diagnostic.js?v=50';
import { items as FN } from '../assets/js/data/study/f13/assess-final.js?v=50';
import PJ from '../assets/js/data/study/f13/project.js?v=50';
import { SANDERLING as S, SANDERLING_SERIES as DAYS } from '../assets/js/data/study/f13/case.js?v=50';

let pass = 0, fail = 0;
const ok = (cond, what) => { if (cond) pass++; else { fail++; console.error(`✗ ${what}`); } };

// ——— independent helpers
const sum = (a) => a.reduce((s, x) => s + x, 0);
const near = (x, y, t) => Math.abs(x - y) <= t;
const search = (f, lo, hi) => { for (let i = 0; i < 200; i++) { const m = (lo + hi) / 2; if (f(m) < 0) lo = m; else hi = m; } return (lo + hi) / 2; };   // root of an increasing f
const grow = (x, r, years) => { for (let i = 0; i < years; i++) x *= 1 + r; return x; };
const fund = (x, load, r, fee, years) => { x -= x * load; for (let i = 0; i < years; i++) { x += x * r; x -= x * fee; } return x; };
/** Equity left after raising `need` by selling loans at discount d: counts the book value sold, dollar for dollar. */
const afterSale = (equity, need, d) => { const sold = search((b) => b * (1 - d) - need, 0, 1e6); return equity - (sold - need); };
const buy = (levels, size) => { let cost = 0, left = size; for (const [p, q] of levels) { const k = Math.min(left, q); cost += k * p; left -= k; } return cost; };

// ——— the project from the case's raw inputs
const A = S.assets, L = S.liabilities, I = S.income, day = (k) => DAYS.find((r) => r.day === k), on = (d) => DAYS.find((r) => r.date === d);
const received = 420 * 0.04625 + 2_700 * 0.026 + 5_200 * 0.058, paid = 5_900 * 0.029 + 650 * 0.05 + 6;
const rwa = 0.2 * (1_000 + 1_700) + 0.5 * 1_800 + 3_400 + 210 + 0.4 * 500, taxed = (x) => x - 0.25 * x;
const freeCost = 1_700 - 700, freeFair = 1_430 - 589, need = 3_300 - 420 - 900 - freeFair, markedEquity = 560 - (1_700 - 1_430);
const calm = DAYS.filter((r) => r.day >= -140 && r.day <= -21).map((r) => r.stock - r.market), calmMean = sum(calm) / calm.length;
const calmSd = Math.sqrt(sum(calm.map((x) => (x - calmMean) ** 2)) / (calm.length - 1));
const newShares = 150 / 8.4;

const EXPECT = {
  // module 1
  'f13-m1-1a': 100 * (52 - 19) / 880,
  'f13-m1-1b': 100 * taxed(52 - 19 - 3 + 7 - 21) / 80,
  'f13-m1-2a': 260 - (90 + 110),
  'f13-m1-2b': afterSale(80 - 20, 60, 0.3),
  'f13-m1-2c': 100 * search((d) => -afterSale(60, 60, d), 0.01, 0.99),
  'f13-m1-5a': 1 + 2 + 1.5 * (3.8 - 2) + 0.5 * -1,
  'f13-m1-5b': (1 + 3.8 + 0.5 * 1.8 - 0.5) - (1 + 2.6 + 0.5 * 0.6 - 0.5),
  'f13-m1-7': search((s) => 640 * s + 130 * 100 - 500 * 100, 0, 200),
  'f13-m1-9': search((p) => p - 0.27 * p - 0.05 * p - 0.016 * 42_500, 0, 1e5),
  'f13-m1-10a': 100 * 22.5 / 30 + 100 * 8.1 / 30,
  'f13-m1-11': 36_000 * (90_000 / (0.8 * 150_000)) - 1_000,
  // module 2
  'f13-m2-1a': buy([[42.10, 300], [42.16, 400], [42.25, 600]], 900) - 900 * 42.08,
  'f13-m2-1b': 200 * (buy([[42.10, 300], [42.16, 400], [42.25, 600]], 900) / 900 - 42.08),
  'f13-m2-1c': buy([[42.10, 300], [42.16, 400], [42.25, 600]], 900) - 3 * 300 * 42.10,
  'f13-m2-2': (60_000 * 30 - 52_000 * 30) - 8_000 * 28.5,
  'f13-m2-4a': 100 * search((p) => 2.6 - (1 - p) * 80 / 20, 0, 1),
  'f13-m2-4b': 80 / 20 - 2.6,
  'f13-m2-5': search((c) => c / Math.sqrt(16 * 1.3 ** 2) - 2, 0, 100),
  'f13-m2-7a': search((p) => 0.3 * 800 * p - (800 * 25 + 0.6 * 800 * 25 - 800 * p), 25, 60),
  'f13-m2-7b': search((c) => (800 * 25 * 1.6 + c - 800 * 32) / (800 * 32) - 0.3, 0, 1e5),
  'f13-m2-10a': search((x) => 4 * (120 * 0.95 - 90) - (114 - x), 0, 114),
  'f13-m2-10b': (114 - 18) * (1 - 18 * 0.001) - (90 - 18),
  'f13-m2-12': 100 * search((q) => 1.08 - (1 - q) * 1.26, 0, 1),
  // module 3
  'f13-m3-1a': 60_000 * 1.3626,
  'f13-m3-1b': 25_000 * 1.3620,
  'f13-m3-1c': (60_000 * 1.3626 - 25_000 * 1.3620) - 35_000 * 1.3626,
  'f13-m3-3a': search((f) => (1 + 0.038 / 2) / 1.284 * f * 1.284 - 1.284 * (1 + 0.046 / 2), 0, 3),
  'f13-m3-3b': 300_000 * (Math.round(1.284 * 1.023 / 1.019 * 1e4) - 20) / 1e4,
  'f13-m3-7': 100 * search((r) => (1 + r) - 0.88 ** -1 * 0.86 * 1.044, 0, 1),
  'f13-m3-8a': 100 * (1.044 - 0.88 * 1.012 / (0.88 * 0.98)),
  'f13-m3-8b': search((s) => 1.044 - 0.88 * 1.012 / s, 0.5, 1),
  'f13-m3-9a': 20 * grow(1, 0.07, 4) / grow(1, 0.025, 4),
  'f13-m3-11': 800_000 * 1.03 * 1.285 - 1_000_000 * 1.05,
  'f13-m3-12': 24 / 2 / Math.SQRT2,
  // module 4
  'f13-m4-1a': 0.2 * 200 + 0.5 * 400 + 500 + 50 + 0.4 * 100,
  'f13-m4-1b': 100 * (85 - 10) / (0.2 * 200 + 0.5 * 400 + 550 + 40),
  'f13-m4-1c': search((x) => 0.07 * 830 - (75 - taxed(x)), 0, 100),
  'f13-m4-3': search((x) => 0.07 * (1_100 + x / 2) - 90, 0, 1_000),
  'f13-m4-5': (() => { const adj = 0.85 * 50; const count = Math.min(adj, search((a) => a - 0.4 * (60 + a), 0, 100)); return 100 * (60 + count) / (70 - 10); })(),
  'f13-m4-9a': fund(25_000, 0, 0.06, 0.009, 5) - fund(25_000, 0.04, 0.06, 0.002, 5),
  'f13-m4-9b': fund(25_000, 0.04, 0.06, 0.002, 10) - fund(25_000, 0, 0.06, 0.009, 10),
  'f13-m4-12': 100 * (0.009 * 320_000 + 0.009 * 320_000) / 80_000,
  // diagnostic
  'f13-dg-2': 5.2 - 3.1,
  'f13-dg-3': Math.sqrt(2_500 * 6_000 ** 2) / 2_500,
  'f13-dg-5': -1.2 - -2.9,
  'f13-dg-7': 100 * (20_000 - (50_000 * 0.82 - 30_000)) / 20_000,
  'f13-dg-8': 40_000 * 1.2516,
  'f13-dg-10': 100 * 7.7 / (0.5 * 80 + 30),
  // final
  'f13-fn-1': search((w) => -afterSale(45, w - 140, 0.25), 140, 1_000),
  'f13-fn-3': 1_000 / 1.048 - 1_000 / 1.055,
  'f13-fn-5': Math.sqrt(8_000 ** 2 / 1e9 + (1 - 1 / 1e9) * 0.04 * 8_000 ** 2),
  'f13-fn-6': search((d) => 0.04 * d - (300 + 0.015 * d), 0, 60_000),
  'f13-fn-7': 700 * (18.40 + 18.46) / 2 - 700 * 18.41,
  'f13-fn-9': (() => { let none = 100; for (let i = 0; i < 40; i++) none *= 0.95; return 100 - none; })(),
  'f13-fn-11': search((g) => g ** 0.88 - 1.8 * 60 ** 0.88, 0, 1_000),
  'f13-fn-13a': 10 / 2,
  'f13-fn-13b': 10 - 10 / 2 - (12 / 2 >= 5 ? 8 / 2 : 0),
  'f13-fn-15': search((usd) => usd / 1.104 * (1 + 0.03 / 2) - 90_000, 0, 200_000),
  'f13-fn-17': 1.36 * 1.03 / 1.045,
  'f13-fn-19': 10_000 * (0.02 * 0.10 - 0.02 * taxed(0.048)),
  // project
  'f13-pj-1a': 100 * (received - paid) / (420 + 1_000 + 1_700 + 5_200),
  'f13-pj-1b': taxed(received - paid - 20 + 46 - 168),
  'f13-pj-2a': 100 * 3_300 / (3_700 + 3_300),
  'f13-pj-3': rwa,
  'f13-pj-4a': 100 * (560 + taxed(1_000 - 900) - 40) / rwa,
  'f13-pj-4b': 100 * (560 - 40) / rwa,
  'f13-pj-4c': 100 * (560 - 40 - taxed(1_700 - 1_430)) / rwa,
  'f13-pj-6a': 3_300 / 4 - 420,
  'f13-pj-6b': need,
  'f13-pj-7a': 100 * search((d) => -afterSale(markedEquity, need, d), 0.01, 0.9),
  'f13-pj-7b': afterSale(markedEquity, need, 0.3),
  'f13-pj-8a': 3_300 - (420 + 0.95 * (900 + freeFair) + 0.7 * 1_600),
  'f13-pj-8b': search((x) => 420 + 0.95 * (900 + freeFair) + 0.7 * (1_600 + x) - 3_300, 0, 3_600),
  'f13-pj-10a': 100 * (day(0).stock - day(0).market),
  'f13-pj-10b': (day(0).stock - day(0).market) / calmSd,
  'f13-pj-10c': (day(0).market - day(0).stock) * 40 * day(-1).price,
  'f13-pj-11a': (40 * day(-1).price + 150) / (40 + newShares),
  'f13-pj-13a': 100 * (560 - 40) / (rwa - 0.2 * 1_000),
  'f13-pj-13b': 100 * (560 + 150 - 40) / (rwa - 200),
  'f13-pj-13c': 100 * (560 + 150 - 40 - taxed(270)) / (rwa - 200),
  'f13-pj-15a': 60 * 1.12 - 60 * 1.12 * 0.92,
  'f13-pj-15b': 10_000 * taxed(60 * 1.12 * 0.08) / rwa,
  'f13-pj-17a': 20_000 * on('2031-04-04').price - 20_000 * on('2031-04-08').price,
  'f13-pj-18a': 1_900_000 - 250_000,
};

const KEYS = {
  'f13-m1-3': 1, 'f13-m1-4': [0, 2], 'f13-m1-6': 2, 'f13-m1-10b': 0, 'f13-m1-12': [1, 0, 2, 0, 1],
  'f13-m2-3': [0, 2, 4], 'f13-m2-6': 0, 'f13-m2-8': [0, 3], 'f13-m2-9': 2, 'f13-m2-11': [0, 2, 1, 2, 0],
  'f13-m3-2': [1, 2], 'f13-m3-4': 0, 'f13-m3-5': [2, 1, 0, 2, 1], 'f13-m3-6': 3, 'f13-m3-9b': 1, 'f13-m3-10': [2, 4],
  'f13-m4-2': 2, 'f13-m4-4': [0, 2, 3, 5], 'f13-m4-6': [1, 0, 1, 0, 0], 'f13-m4-7': [1, 0, 2, 0, 2], 'f13-m4-8': 3, 'f13-m4-10': 0, 'f13-m4-11': [0, 2, 4],
  'f13-dg-1': 1, 'f13-dg-4': 1, 'f13-dg-6': 2, 'f13-dg-9': 3, 'f13-dg-11': 1,
  'f13-fn-2': [1, 0, 2, 0, 1], 'f13-fn-4': 1, 'f13-fn-10': [1, 3], 'f13-fn-12': 3, 'f13-fn-14': 0, 'f13-fn-16': 1, 'f13-fn-20': [0, 3], 'f13-fn-21': 2, 'f13-fn-22': [1, 2, 0, 2, 0],
  'f13-pj-2b': 2, 'f13-pj-5': 1, 'f13-pj-9': 3, 'f13-pj-11b': 0, 'f13-pj-12': [1, 3, 5], 'f13-pj-14': [1, 0, 1, 2, 0, 2], 'f13-pj-16': 2, 'f13-pj-17b': 1, 'f13-pj-18b': 3,
};
const FILLS = { 'f13-m1-8': [1, 0, 2, 0], 'f13-fn-18': [2, 1, 3, 0] };
const ORDERS = { 'f13-fn-8': [/failed member’s own margin/, /failed member’s contribution/, /central counterparty’s own money/, /other members/] };
// the rows items, worked out again from the numbers in their tables
const cell = (s) => parseFloat(s.replace(/,/g, ''));
const ROWS = {
  'f13-m1-4': ([, cash, , today, out]) => cash + today >= out,
  'f13-m2-8': ([, rg, pg, rl, pl]) => rg * (rl + pl) > rl * (rg + pg),
  'f13-m3-2': ([, bid, ask]) => bid > 1.2846 * 0.8805 || ask < 1.2840 * 0.8800,
  'f13-fn-20': ([, c, w, a]) => c >= 0.07 * w && c >= 0.03 * a,
};

// ——— walk every item (steps flattened)
const flat = (items) => items.flatMap((x) => (x.type === 'steps' ? x.steps.map((s) => ({ ...s, lesson: x.lesson })) : [x]));
const FILES = { 'assess-m1': M1, 'assess-m2': M2, 'assess-m3': M3, 'assess-m4': M4, 'assess-diagnostic': DG, 'assess-final': FN, project: PJ.stages.flatMap((s) => s.items) };
const seen = new Set();
const checkText = (file, id, parts) => {
  const text = JSON.stringify(parts);
  ok(!/\$\{|NaN|undefined|Infinity|\[object /.test(text), `${file} ${id}: no unfilled template, broken number or printed object`);
  ok(!/ - \d|\(-\d| -\d|\$-|−\$?0(\.0+)?(?![\d.])/.test(text), `${file} ${id}: real minus signs and no negative zero`);
  ok(!/all of the above|none of the above/i.test(text), `${file} ${id}: no all/none of the above`);
  ok(!/\b(he|she|his|her|him|hers)\b/i.test(text), `${file} ${id}: no gendered pronouns`);
  ok(!/2031 US rules|loss ratio|\bguilty\b/i.test(text), `${file} ${id}: the course’s own words for rules, claims and referrals`);
};
for (const [file, items] of Object.entries(FILES)) {
  for (const x of items) if (x.type === 'steps') { ok(x.steps.length >= 2, `${file} ${x.id}: at least two steps`); checkText(file, x.id, [x.prompt, x.solution, x.data]); }
  for (const x of flat(items)) {
    ok(!seen.has(x.id), `${x.id}: unique id`); seen.add(x.id);
    ok(['conceptual', 'numerical', 'applied'].includes(x.kind), `${file} ${x.id}: has a kind`);
    if (file !== 'project') ok(typeof x.lesson === 'string', `${file} ${x.id}: names its lesson`);
    if (x.type === 'num') {
      const e = EXPECT[x.id];
      ok(e !== undefined, `${file} ${x.id}: has an independent recomputation in this test`);
      if (e === undefined) continue;
      ok(near(x.answer, e, Math.min(x.tol, 0.011)), `${file} ${x.id}: answer ${x.answer} vs independent ${e.toFixed(6)}`);
      ok(near(x.check(), e, x.tol), `${file} ${x.id}: check() ${x.check()} vs independent ${e.toFixed(6)}`);
      ok(near(Number(x.answer.toFixed(x.places)), x.answer, x.tol), `${file} ${x.id}: the answer rounded as asked is accepted`);
      ok((x.wrong ?? []).length >= 1, `${file} ${x.id}: feedback for at least one wrong answer`);
      for (const w of x.wrong ?? []) ok(Number.isFinite(w.value) && w.say && Math.abs(w.value - x.answer) > x.tol, `${file} ${x.id}: wrong value ${w.value} is outside the tolerance`);
      const wv = (x.wrong ?? []).map((w) => w.value);
      ok(wv.every((v, i) => wv.every((u, j) => i === j || Math.abs(u - v) > x.tol)), `${file} ${x.id}: wrong values are distinct`);
    }
    if (['mc', 'multi', 'classify', 'rows'].includes(x.type)) {
      ok(x.id in KEYS, `${file} ${x.id}: keyed option recorded in this test`);
      ok(JSON.stringify(x.answer) === JSON.stringify(KEYS[x.id]), `${file} ${x.id}: key ${JSON.stringify(x.answer)}`);
    }
    if (x.type === 'rows') {
      const found = x.data.table.rows.map((r, i) => (ROWS[x.id](r.map((c, k) => (k ? cell(c) : c))) ? i : -1)).filter((i) => i >= 0);
      ok(JSON.stringify(found) === JSON.stringify(x.answer), `${file} ${x.id}: rows ${JSON.stringify(found)} from the table shown`);
      ok(x.data.table.rows.every((_, i) => x.answer.includes(i) || x.feedback?.[i]), `${file} ${x.id}: feedback for every wrong row`);
    }
    if (x.type === 'classify') ok(x.answer.length === x.items.length && x.categories.every((_, i) => x.answer.includes(i)), `${file} ${x.id}: every item placed and every category used`);
    if (x.type === 'mc') ok(x.options.every((_, i) => (i === x.answer) !== Boolean(x.feedback?.[i])), `${file} ${x.id}: feedback for every wrong option and none for the key`);
    if (x.type === 'multi') { ok(/Select all that apply/.test(x.prompt), `${file} ${x.id}: says to select all that apply`); ok(x.options.every((_, i) => x.answer.includes(i) || x.feedback?.[i]), `${file} ${x.id}: feedback for every wrong option`); }
    if (x.type === 'fill') ok(JSON.stringify(x.blanks.map((q) => q.answer)) === JSON.stringify(FILLS[x.id]), `${file} ${x.id}: blanks keyed as recorded`);
    if (x.type === 'order') ok(ORDERS[x.id]?.length === x.items.length && x.items.every((t, i) => ORDERS[x.id][i].test(t)), `${file} ${x.id}: items in the recorded order`);
    checkText(file, x.id, [x.prompt, x.options, x.solution, x.feedback, x.wrong?.map((w) => w.say), x.text, x.items, x.model, x.rubric, x.data]);
  }
}
ok(Object.keys(EXPECT).every((id) => seen.has(id)), 'every recomputation belongs to an item');
ok([KEYS, FILLS, ORDERS, ROWS].every((r) => Object.keys(r).every((id) => seen.has(id))), 'every recorded key belongs to an item');

// ——— coverage and counts
const LESSONS = {
  1: ['banks-and-bank-runs', 'central-banks-and-monetary-policy', 'insurance-and-pooling-risk'],
  2: ['exchanges-dealers-and-clearing', 'market-efficiency', 'behavioural-finance', 'bubbles-and-financial-crises'],
  3: ['foreign-exchange-markets', 'exchange-rate-parity'],
  4: ['financial-regulation', 'ethics-and-professional-standards'],
};
for (const [m, items] of [[1, M1], [2, M2], [3, M3], [4, M4]]) {
  ok(items.length >= 8 && items.length <= 12, `module ${m} test has 8–12 items (${items.length})`);
  for (const l of LESSONS[m]) ok(items.filter((x) => x.lesson === l).length >= 3, `module ${m} test covers ${l} with at least three items`);
  ok(items.every((x) => LESSONS[m].includes(x.lesson)), `module ${m} test uses only its own lessons`);
  const kinds = items.reduce((q, x) => ((q[x.kind] = (q[x.kind] ?? 0) + 1), q), {});
  ok(['conceptual', 'numerical', 'applied'].every((k) => (kinds[k] ?? 0) >= 2), `module ${m} test mixes the three kinds ${JSON.stringify(kinds)}`);
}
ok(DG.length === 11 && Object.values(LESSONS).flat().every((l) => DG.filter((x) => x.lesson === l).length === 1), 'diagnostic has one item for every lesson');
ok(route.length === 3 && route.map((r) => r.module).join() === '2,3,4' && route.every((r) => r.ifAtLeast > 0 && r.ifAtLeast <= 1), 'diagnostic routes to modules 2, 3 and 4');
ok(FN.length === 22 && Object.values(LESSONS).flat().every((l) => FN.filter((x) => x.lesson === l).length === 2), 'final has two items for every lesson');
for (const [file, items] of Object.entries(FILES)) {
  ok(items.every((x) => x.type !== 'short' || file === 'project'), `${file}: no short answers outside the project`);
  ok(flat(items).every((x) => !x.hint && !x.hints), `${file}: no hints`);
  const mc = flat(items).filter((x) => x.type === 'mc');
  ok(mc.filter((x) => x.options.every((o, i) => i === x.answer || o.length < x.options[x.answer].length)).length <= mc.length / 3, `${file}: the key is the longest option in at most a third of the multiple-choice items`);
  ok(new Set(mc.map((x) => x.answer)).size >= Math.min(3, mc.length), `${file}: keyed positions vary`);
  if (file !== 'project') ok(!/Sanderling|Petrov|Okonkwo/.test(JSON.stringify(items)), `${file}: does not use the project’s bank`);
}
const memo = PJ.stages.find((s) => s.id === 'memo').items.find((x) => x.type === 'short');
const words = memo.model.replace(/<[^>]+>/g, '').split(/\s+/).length;
ok(memo.rubric.length >= 4 && [/11\.3%/, /6\.0%/, /13\.3%/, /9\.3%/, /47%/, /20%/, /31%/, /\$58,600/, /\$1,650,000/, /22\.6%/, /refer/, /Opinion/].every((r) => r.test(memo.model)), 'project memo: rubric and a model answer that carries the headline figures');
ok(words >= 350 && words <= 450, `project memo: the model keeps to 350–450 words (${words})`);
ok(PJ.stages.length === 8 && PJ.rubric.length >= 3, 'project has eight stages and at least three criteria');
ok(PJ.brief.some((q) => /fictional/.test(q.p) && /SIMULATED/.test(q.p)), 'project brief labels the fictional bank and the simulated prices');
ok(!/Castellan|Harbourline|Lodestar|Varese/.test(JSON.stringify(PJ)), 'the project keeps to Sanderling');
// after the plan: the sale and the issue bring cash, the free held-to-maturity bonds and the same loans stay pledged
const spare = (420 + 900 + 150) + 0.95 * freeFair + 0.7 * 1_600 - 3_300;
ok(memo.model.includes(`$${spare.toFixed(0)} million over`) && JSON.stringify(PJ.stages.find((s) => s.id === 'after')).includes(`${spare.toFixed(2)} more than all the uninsured deposits`), `project: cash and the window exceed the uninsured deposits by ${spare.toFixed(2)} after the plan`);
ok(/Gull Rock Savings Bank/.test(JSON.stringify(PJ.brief)), 'the failed bank has the name the lessons give it');
const marketStage = JSON.stringify(PJ.stages.find((s) => s.id === 'market'));
ok(/Simulated data\. We chose/.test(marketStage) && /not evidence/.test(marketStage), 'the simulated share prices carry their disclosure');
checkText('project', 'brief and stages', [PJ.brief, PJ.deliverables, PJ.rubric, PJ.stages.map((s) => [s.title, s.html, s.tool?.widget.intro])]);

// ——— project: raw inputs, verify rows, widgets at their limits and defaults
ok(sum(Object.values(A)) === 8_400 && sum(Object.values(L)) + S.equity === 8_400 && A.cash === 420 && A.afs === 900 && A.htm === 1_700 && A.loans === 5_200 && S.mortgages === 1_800 && A.other - S.goodwill === 210 && S.creditLines === 500 && S.securities.afsCost === 1_000 && S.securities.htmFair === 1_430 && S.securities.pledged.cost === 700 && S.securities.pledged.fair === 589 && L.uninsuredDeposits === 3_300 && I.provision === 20 && I.fees === 46 && I.costs === 168 && S.shares === 40 && S.news.issue === 150 && S.news.issuePrice === 8.4 && S.euro.loans === 60, 'the raw inputs used here are the case’s');
ok(near(sum(Object.values(I.interestIncome)), received, 1e-9) && near(sum(Object.values(I.interestExpense)), paid, 1e-9), 'interest received and paid are the case’s');
for (const [what, value, shown, tol] of PJ.verify()) ok(Math.abs(value - shown) <= tol, `project verify: ${what} = ${value} (shown ${shown})`);
for (const st of PJ.stages) {
  if (!st.tool) continue;
  const w = st.tool.widget, d = Object.fromEntries(w.inputs.map((i) => [i.id, i.value]));
  const runs = [['defaults', d], ...w.inputs.flatMap((i) => [[`${i.id} at min`, { ...d, [i.id]: i.min }], [`${i.id} at max`, { ...d, [i.id]: i.max }]]),
    ['all at min', Object.fromEntries(w.inputs.map((i) => [i.id, i.min]))], ['all at max', Object.fromEntries(w.inputs.map((i) => [i.id, i.max]))]];
  for (const [k, v] of runs) {
    let r = null;
    try { r = w.compute(v); } catch { r = null; }
    ok(r && r.headline && !/NaN|undefined|Infinity|null|\$-/.test(JSON.stringify(r)), `project tool ${st.id}: runs at ${k}`);
    if (r?.chart) ok(r.chart.series.every((s) => s.values.length === r.chart.x.values.length), `project tool ${st.id}: chart series match the x axis at ${k}`);
  }
  for (const i of w.inputs) ok(near((i.value - i.min) / i.step, Math.round((i.value - i.min) / i.step), 1e-6) && i.value >= i.min && i.value <= i.max, `project tool ${st.id}: ${i.id} default on the step grid and in range`);
}
// the tools reproduce the stage answers at the settings the questions name
const toolOf = (id) => PJ.stages.find((s) => s.id === id).tool.widget;
const num = (s) => parseFloat(s.replace('−', '-').replace(/[$,%]/g, ''));
const row = (r, re) => num(r.rows.find(([k]) => re.test(k))[1]);
const cap = (afs, htm, raise = 0) => num(toolOf('capital').compute({ afs, htm, raise }).headline.value);
ok(near(cap(0, 0), EXPECT['f13-pj-4a'], 0.006) && near(cap(100, 0), EXPECT['f13-pj-4b'], 0.006) && near(cap(100, 100), EXPECT['f13-pj-4c'], 0.006), 'capital tool shows pj-4’s three ratios');
const run30 = toolOf('run').compute({ share: 100, discount: 30 });
ok(near(num(run30.headline.value), EXPECT['f13-pj-7b'], 0.06) && near(row(run30, /Raised by selling loans/), EXPECT['f13-pj-6b'], 0.51), 'run tool shows pj-6’s need and pj-7’s equity at 30%');
ok(near(num(toolOf('run').compute({ share: 25, discount: 60 }).headline.value), markedEquity, 0.06), 'run tool: a quarter of the uninsured deposits needs no loan sale');
const issue = toolOf('market').compute({ worth: 448, raise: 150, price: 8.4 }), fallen = toolOf('market').compute({ worth: 344, raise: 150, price: 8.4 });
ok(near(num(issue.headline.value), EXPECT['f13-pj-11a'], 0.006) && near(num(fallen.headline.value), day(0).price, 0.02) && near(row(fallen, /buyers/), newShares * (day(0).price - 8.4), 0.2), 'share-issue tool shows pj-11’s value, and the close at about $344 million');
const euro = toolOf('euro').compute({ fall: 8, hedged: 0 });
ok(near(num(euro.headline.value), EXPECT['f13-pj-15a'], 0.006) && near(row(euro, /CET1/), EXPECT['f13-pj-15b'], 0.06), 'euro tool shows pj-15’s two answers');

console.log(`f13 assessments: ${pass} passed, ${fail} failed`);
const types = (items) => flat(items).reduce((m, x) => ((m[x.type] = (m[x.type] ?? 0) + 1), m), {});
const topTypes = (items) => items.reduce((m, x) => ((m[x.type] = (m[x.type] ?? 0) + 1), m), {});
const kindsOf = (items) => items.reduce((m, x) => ((m[x.kind] = (m[x.kind] ?? 0) + 1), m), {});
for (const [file, items] of Object.entries(FILES)) console.log(`  ${file}: ${items.length} items`, JSON.stringify(topTypes(items)), 'with steps opened:', JSON.stringify(types(items)), JSON.stringify(kindsOf(items)));
if (fail) process.exit(1);
