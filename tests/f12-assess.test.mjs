// f12-assess.test.mjs — F12's assessments and applied project: every numerical answer agrees with an independent
// recomputation (plain arithmetic here, not the managerial engine or case.js's DERIVED / PROJECT_DERIVED), the keyed
// options are the intended ones, each module test covers every lesson in its module, the journal entries balance and use
// the course's chart, the project's widgets run at their limits and defaults and reproduce the stage answers, and the
// project's `verify` rows hold.
// Run: node tests/f12-assess.test.mjs
import { items as M1 } from '../assets/js/data/study/f12/assess-m1.js?v=49';
import { items as M2 } from '../assets/js/data/study/f12/assess-m2.js?v=49';
import { items as M3 } from '../assets/js/data/study/f12/assess-m3.js?v=49';
import { items as M4 } from '../assets/js/data/study/f12/assess-m4.js?v=49';
import { items as DG, route } from '../assets/js/data/study/f12/assess-diagnostic.js?v=49';
import { items as FN } from '../assets/js/data/study/f12/assess-final.js?v=49';
import PJ from '../assets/js/data/study/f12/project.js?v=49';
import { BRIGHTWATER as BW, CHART, FORMATS } from '../assets/js/data/study/f12/case.js?v=49';

let pass = 0, fail = 0;
const ok = (cond, what) => { if (cond) pass++; else { fail++; console.error(`✗ ${what}`); } };

// ——— independent helpers
const sum = (a) => a.reduce((s, x) => s + x, 0);
const line = ([x1, y1], [x2, y2]) => { const b = (y2 - y1) / (x2 - x1); return (x) => y1 + b * (x - x1); };   // the line through two points
const steps = (x, size) => { let k = 0; while (k * size < x) k++; return k; };                                  // whole steps, by counting
const search = (f, lo, hi) => { for (let i = 0; i < 200; i++) { const m = (lo + hi) / 2; if (f(m) < 0) lo = m; else hi = m; } return (lo + hi) / 2; };   // root of an increasing f
// the best plan for one scarce resource, by brute force over whole units of the first two products
function bestMix(products, capacity) {
  let best = 0;
  const [a, b, c] = products;
  for (let i = 0; i <= a.max; i++) for (let j = 0; j <= b.max; j++) {
    const left = capacity - i * a.use - j * b.use;
    if (left < 0) break;
    best = Math.max(best, i * a.cm + j * b.cm + Math.min(c.max, Math.floor(left / c.use + 1e-9)) * c.cm);
  }
  return best;
}

// ——— the project from the case's raw inputs
const b = BW.budget2030, a = BW.actual2030, hc = BW.harbourCouriers, wb = BW.wheelBuilds, mech = BW.mechanics;
const byHours = [...BW.months].sort((x, y) => x.billableHours - y.billableHours), quiet = byHours[0], busy = byHours.at(-1);
const cashFixed = 2_100 * 12 * 0.6 + 10_000 / 5 + 2_400 + 1_800 + 2_000 + 2_480;
const rate = (cashFixed + 4.6 * 3_600 + (4_700 - 3_600) * 28) / 3_600;
const jobCost = (id) => { const j = BW.jobs.find((x) => x.id === id); return j.parts + j.hours * 28 + j.hours * rate; };
const jobPrice = (id) => { const j = BW.jobs.find((x) => x.id === id); return j.parts * 1.35 + j.hours * 90; };
const hours30 = sum(BW.months.filter((m) => m.month.startsWith('2030')).map((m) => m.billableHours));
const overhead30 = sum(BW.months.filter((m) => m.month.startsWith('2030')).map((m) => m.overhead));
const income = (h, { charge = 90, partsMargin = 14 * 0.35, paid = 4_700, wage = 28 } = {}) => h * charge + h * partsMargin - h * 4.6 - paid * wage - cashFixed;
const actualIncome = hours30 * 88.5 + 63_400 - 47_300 - overhead30 - 4_760 * 28.6;
const beHours = search((h) => income(h), 0, 4_000);
const contractHours = 40 * 4 * 1.5, walkIn = 90 + 4.9 - 4.6;
const contractGain = (r, h, lost) => h * (r + 14 * 0.15 - 4.6 - lost);
// the bay added 150 billed hours; the workshop's income with the bay less its income without it (900 of the 1,050 hours billed anyway)
const hourCm = 88.5 + (63_400 - 47_300) / hours30 - 4.6;
const bay = { income: (1_050 * hourCm - 2_000 - 2_400) - (1_050 - 150) * hourCm, assets: (6_000 + 4_000) / 2 + 6_000 };

const EXPECT = {
  // module 1
  'f12-m1-1a': 350_000 + 25_000 - 31_000,
  'f12-m1-1b': search((mat) => 31_000 + (14_000 + mat + 96_000 + 118_000 - 17_000) - 25_000 - 350_000, 0, 1e6),
  'f12-m1-4': (60_000 - 48_000) * 500_000 / 100_000,
  'f12-m1-5a': line([380, 2_780], [560, 3_500])(1) - line([380, 2_780], [560, 3_500])(0),
  'f12-m1-5b': line([380, 2_780], [560, 3_500])(500),
  'f12-m1-6': (steps(52, 8) - steps(43, 8)) * 2_900,
  'f12-m1-9a': search((q) => q * (48 - 18) - 81_000, 0, 1e5),
  'f12-m1-9b': search((q) => (q * (48 - 18) - 81_000) * 0.75 - 27_000, 0, 1e5),
  'f12-m1-9c': 100 * (3_600 - 81_000 / 30) / 3_600,
  'f12-m1-10': search((l) => 4 * l * (15 - 3) + l * (55 - 18) - 153_000, 0, 1e5),
  // module 2
  'f12-m2-1a': 1_140 + 38 * 31 + 38 * 156_000 / 6_500,
  'f12-m2-1b': 151_900 - 6_210 * 156_000 / 6_500,
  'f12-m2-2': 2_500 * (3_900 + 31_200) / (11_000 + 2_500) + 0.4 * 2_500 * (2_430 + 35_520) / (11_000 + 0.4 * 2_500),
  'f12-m2-4': 21_000 + (212_000 - 236_000) / 8,
  'f12-m2-5a': 30_000 / 2_000 + 3 * 84_000 / 1_200 + 120 * 54_000 / 18_000,
  'f12-m2-5b': 30_000 / 2_000 + 3 * 84_000 / 1_200 + 120 * 54_000 / 18_000 - 1_100 * (30_000 + 84_000 + 54_000) / 560_000,
  'f12-m2-6': (4 * 1_800 * 60 * 0.8 - 32_000 * 9) / 9,
  'f12-m2-9a': (2_000 * 17 + 8_000 * 24 - 2_000 * 11 - 8_000 * 13 - 1_200) - 8_800 * (24 - 13),        // profit with less profit without
  'f12-m2-9b': search((p) => 2_000 * (p - 11) - 1_200 + 8_000 * 11 - 8_800 * 11, 0, 100),
  'f12-m2-10': bestMix([{ cm: 36, use: 0.5, max: 120 }, { cm: 45, use: 0.75, max: 100 }, { cm: 50, use: 1, max: 80 }], 160),
  'f12-m2-11': (61_000 - 44_000 - 26_000 + 8_000) - (-26_000),                                             // Sundays and passes kept, less the shared cost left behind
  // module 3
  'f12-m3-1a': 12_000 + 2_100 - 1_500,
  'f12-m3-1b': (12_000 + 2_100 - 1_500) * 1.6 + 2_500 - 3_000,
  'f12-m3-2': 8_000 - (9_400 + 0.4 * 70_000 + 0.6 * 48_000 - (66_500 - 4_000)),
  'f12-m3-5a': 4_300 * 62 - 4_300 * 9 - steps(4_300, 1_500) * 41_000 - 48_000,
  'f12-m3-5b': Math.abs((5_000 * 53 - steps(5_000, 1_500) * 41_000) - (4_300 * 53 - steps(4_300, 1_500) * 41_000)),
  'f12-m3-5c': Math.abs((270_900 - 40_420 - 126_500 - 48_000) - (4_300 * 53 - steps(4_300, 1_500) * 41_000 - 48_000)),
  'f12-m3-6a': Math.abs((7_500 + 1_500) * (6_000 * 9 + 2_000 * 29) / 8_000 - (6_000 * 9 + 2_000 * 29)),
  'f12-m3-6b': Math.abs((7_500 * 9 + 1_500 * 29) - 9_000 * (6_000 * 9 + 2_000 * 29) / 8_000),
  'f12-m3-8a': Math.abs(5_000 * 3.8 - 5_000 * 4),
  'f12-m3-8b': Math.abs(4_700 * 4 - 1_800 * 2.5 * 4),
  'f12-m3-9': search((r) => { const h = 2_680 - 880 / 22; return h * r - h * 22 - 1_320; }, 0, 100),
  // module 4
  'f12-m4-1a': 800_000 / 640_000,
  'f12-m4-1b': 100 * 96_000 / (640_000 - 80_000),
  'f12-m4-1c': (96_000 - 0.11 * 560_000) - (96_000 - 0.11 * 640_000),
  'f12-m4-2': search((p) => (5_000 * (p - 31) + 15_000 * 26) - 17_000 * 26, 0, 200),
  'f12-m4-4': 420_000 - 168_000 - 190_000,
  'f12-m4-7a': Math.min(120, 100 * 5 / 4),
  'f12-m4-7b': (Math.min(120, 100 * 5 / 4) + 2 * 100 * 4.37 / 4.6 + 100 * 76 / 80) / 4,
  // diagnostic
  'f12-dg-2': line([8_000, 5_000], [12_000, 6_200])(10_500),
  'f12-dg-3': 130 * 400 - 130 * 160 - 24_000,
  'f12-dg-4': 340 + 12 * 25 + 12 * 90_000 / 4_500,
  'f12-dg-5': 45 * 60_000 / 120_000,
  'f12-dg-6': (20_000 * 1.1 + 9_000) - 20_000 * 1.5,
  'f12-dg-7': 0.3 * 80_000 + 0.7 * 50_000,
  'f12-dg-9': (1_050 - 500 * 2) * 18,
  'f12-dg-10': 45_000 - 0.12 * 300_000,
  // final
  'f12-fn-1': (84_000 + 36_000 + 60_000 - 5_000) / 50_000,
  'f12-fn-3a': 1_850 + 0.42 * 5_200,
  'f12-fn-4': 400 * 30 + 200 * 10,
  'f12-fn-5a': search((q) => (20_000 + 2.9 * q) - (48_000 + 1.5 * q), 0, 1e5),
  'f12-fn-5b': Math.abs((48_000 + 1.5 * 26_000) - (20_000 + 2.9 * 26_000)),
  'f12-fn-6': 100 * (1 - ((100 - 6) - 80) / (100 - 80)),                                                   // sales 100, break-even 80
  'f12-fn-7': 49_000 / (800 * 0.75 + (5_000 - 1_000) + 1_000 * 0.3),
  'f12-fn-9': 9_400 - 26 * 85 - 40 * 60 - 12 * 120,
  'f12-fn-11a': (4_000 * 9 + 10_000) - 4_000 * 12.5 + 7_000,
  'f12-fn-11b': search((p) => 4_000 * p - (4_000 * 9 + 10_000 + 7_000), 0, 100),
  'f12-fn-13': 0.5 * (1_000 + 0.25 * 1_200 - 0.25 * 1_000),
  'f12-fn-15': Math.abs(57_200 - 20_000 - 9_000 * (52_000 - 20_000) / 8_000),
  'f12-fn-17': Math.abs(60_000 - 11_000 * 60_000 / 12_000),
  'f12-fn-18a': Math.abs((3_200 * 4 + 1_800 * 2) - 5_000 * (0.6 * 4 + 0.4 * 2)),
  'f12-fn-18b': Math.abs(5_000 - 3_920 * 1.25) * (0.6 * 4 + 0.4 * 2),
  'f12-fn-19a': 100 * (90_000 + 21_000) / (500_000 + 150_000),
  'f12-fn-19b': (111_000 - 0.1 * 650_000) - (90_000 - 0.1 * 500_000),
  // project
  'f12-pj-1': (busy.overhead - quiet.overhead) / (busy.billableHours - quiet.billableHours),
  'f12-pj-3': rate,
  'f12-pj-4a': jobCost('W-2207'),
  'f12-pj-4b': jobCost('W-2231'),
  'f12-pj-4c': jobPrice('W-2254') - jobCost('W-2254'),
  'f12-pj-5a': overhead30 + (4_760 - hours30) * 28.6 - hours30 * rate,
  'f12-pj-6a': income(1_001) - income(1_000),
  'f12-pj-6b': beHours,
  'f12-pj-7a': 100 * (hours30 - beHours) / hours30,
  'f12-pj-7b': 100 * (1 - income(0.9 * hours30) / income(hours30)),
  'f12-pj-9a': contractGain(58, contractHours / 2, 0),
  'f12-pj-9b': contractGain(58, contractHours / 2, walkIn),
  'f12-pj-10a': search((r) => contractGain(r, 120, 0), 0, 200),
  'f12-pj-10b': search((r) => contractGain(r, 120, walkIn), 0, 200),
  'f12-pj-12a': 2.5 * 4.6 + 2.5 * walkIn,
  'f12-pj-12b': 60 * (2.5 * 4.6 + 2.5 * walkIn - 95),
  'f12-pj-13a': income(hours30),
  'f12-pj-13b': income(3_600) - income(hours30),
  'f12-pj-13c': income(hours30) - actualIncome,
  'f12-pj-14a': hours30 * 90 - hours30 * 88.5,
  'f12-pj-14b': 4_760 * 28.6 - 4_760 * 28,
  'f12-pj-14c': 4_760 * 28 - 4_700 * 28,
  'f12-pj-15a': 47_300 * 1.35 - 63_400,
  'f12-pj-15b': (hours30 * 14) * 0.35 - 47_300 * 0.35,
  'f12-pj-16a': bay.assets,
  'f12-pj-16b': bay.income,
  'f12-pj-16c': 100 * bay.income / bay.assets,
  'f12-pj-16d': bay.income - 0.08 * bay.assets,
};

const KEYS = {
  'f12-m1-2': [1, 0, 0, 1, 0], 'f12-m1-3': 1, 'f12-m1-7': 2, 'f12-m1-8': 0, 'f12-m1-11': 3, 'f12-m1-12': [0, 1, 4],
  'f12-m2-1c': 1, 'f12-m2-3': 3, 'f12-m2-7': [1, 0, 4, 2, 3], 'f12-m2-8': 1, 'f12-m2-12': 2,
  'f12-m3-3': 0, 'f12-m3-4': [0, 2, 3], 'f12-m3-6c': 2, 'f12-m3-7': 1, 'f12-m3-8c': 0, 'f12-m3-10': 3,
  'f12-m4-3': 0, 'f12-m4-5': 2, 'f12-m4-6': [0, 3, 1, 2], 'f12-m4-7c': 1, 'f12-m4-8': [1, 2, 0, 3, 1], 'f12-m4-10': 2, 'f12-m4-11': 1,
  'f12-dg-1': 2, 'f12-dg-8': 1, 'f12-dg-11': 0,
  'f12-fn-2': [0, 1, 0, 0, 1], 'f12-fn-3b': 1, 'f12-fn-10': 3, 'f12-fn-12': [0, 2, 4, 5], 'f12-fn-14': 0, 'f12-fn-16': 1, 'f12-fn-19c': 2, 'f12-fn-20': 1, 'f12-fn-21': [1, 3, 0, 2, 1],
  'f12-pj-2': 2, 'f12-pj-5b': 1, 'f12-pj-8': 0, 'f12-pj-11': 1, 'f12-pj-17': 2,
};
const FILLS = { 'f12-m4-9': [2, 0, 3, 1] };
const ORDERS = { 'f12-fn-22': [/Train/, /Check guests in/, /come back/, /revenue/] };
const JOURNALS = {
  'f12-m3-11': [['Raw Materials—Packaging', 1_000 * FORMATS['1kg'].packagingPerBag, 0], ['Materials Price Variance', 60, 0], ['Accounts Payable', 0, 1_000 * (FORMATS['1kg'].packagingPerBag + 0.06)]],
  'f12-fn-8': [['Work in Process—Catering Jobs', 22 * (26 + 13), 0], ['Wages Payable', 0, 22 * 26], ['Kitchen Overhead', 0, 22 * 13]],
};

// ——— walk every item (steps flattened)
const flat = (items) => items.flatMap((x) => (x.type === 'steps' ? x.steps.map((s) => ({ ...s, lesson: x.lesson })) : [x]));
const FILES = { 'assess-m1': M1, 'assess-m2': M2, 'assess-m3': M3, 'assess-m4': M4, 'assess-diagnostic': DG, 'assess-final': FN, project: PJ.stages.flatMap((s) => s.items) };
const chartNames = new Set(CHART.map((c) => c.name));
const seen = new Set();
const checkText = (file, id, parts) => {
  const text = JSON.stringify(parts);
  ok(!/\$\{|NaN|undefined|Infinity/.test(text), `${file} ${id}: no unfilled template or broken number`);
  ok(!/ - \d|\(-\d| -\d|\$-/.test(text), `${file} ${id}: real minus signs`);
  ok(!/all of the above|none of the above/i.test(text), `${file} ${id}: no all/none of the above`);
  ok(!/\b(he|she|his|her|him|hers)\b/i.test(text), `${file} ${id}: no gendered pronouns`);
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
      ok(Math.abs(x.answer - e) <= x.tol, `${file} ${x.id}: answer ${x.answer} vs independent ${e.toFixed(6)} (tol ${x.tol})`);
      ok(Math.abs(x.check() - e) <= x.tol, `${file} ${x.id}: check() ${x.check()} vs independent ${e.toFixed(6)}`);
      ok((x.wrong ?? []).length >= 1, `${file} ${x.id}: feedback for at least one wrong answer`);
      for (const w of x.wrong ?? []) ok(Number.isFinite(w.value) && Math.abs(w.value - x.answer) > x.tol, `${file} ${x.id}: wrong value ${w.value} is outside the tolerance`);
      const wv = (x.wrong ?? []).map((w) => w.value);
      ok(new Set(wv.map((v) => Math.round(v / x.tol))).size === wv.length, `${file} ${x.id}: wrong values are distinct`);
    }
    if (x.type === 'mc' || x.type === 'multi' || x.type === 'classify') {
      ok(x.id in KEYS, `${file} ${x.id}: keyed option recorded in this test`);
      ok(JSON.stringify(x.answer) === JSON.stringify(KEYS[x.id]), `${file} ${x.id}: key ${JSON.stringify(x.answer)}`);
    }
    if (x.type === 'mc') ok(x.options.every((_, i) => i === x.answer || x.feedback?.[i]), `${file} ${x.id}: feedback for every wrong option`);
    if (x.type === 'multi') { ok(/Select all that apply/.test(x.prompt), `${file} ${x.id}: says to select all that apply`); ok(x.options.every((_, i) => x.answer.includes(i) || x.feedback?.[i]), `${file} ${x.id}: feedback for every wrong option`); }
    if (x.type === 'fill') ok(JSON.stringify(x.blanks.map((q) => q.answer)) === JSON.stringify(FILLS[x.id]), `${file} ${x.id}: blanks keyed as recorded`);
    if (x.type === 'order') ok(ORDERS[x.id]?.length === x.items.length && x.items.every((t, i) => ORDERS[x.id][i].test(t)), `${file} ${x.id}: items in the recorded order`);
    if (x.type === 'journal') {
      const e = JOURNALS[x.id];
      ok(e && e.length === x.lines.length && e.every(([acct, dr, cr], i) => x.lines[i].acct === acct && Math.abs((x.lines[i].dr ?? 0) - dr) < 0.005 && Math.abs((x.lines[i].cr ?? 0) - cr) < 0.005), `${file} ${x.id}: entry as recorded`);
      ok(Math.abs(sum(x.lines.map((l) => (l.dr ?? 0) - (l.cr ?? 0)))) < 0.005, `${file} ${x.id}: entry balances`);
      ok(x.accounts.every((n) => chartNames.has(n)) && x.lines.every((l) => x.accounts.includes(l.acct)), `${file} ${x.id}: accounts are in the chart and offered`);
    }
    checkText(file, x.id, [x.prompt, x.options, x.solution, x.feedback, x.wrong?.map((w) => w.say), x.text, x.items, x.model, x.rubric, x.data]);
  }
}
ok(Object.keys(EXPECT).every((id) => seen.has(id)), 'every recomputation belongs to an item');
ok([KEYS, FILLS, ORDERS, JOURNALS].every((r) => Object.keys(r).every((id) => seen.has(id))), 'every recorded key belongs to an item');

// ——— coverage and counts
const LESSONS = {
  1: ['managerial-accounting-and-cost-concepts', 'cost-behaviour', 'cost-volume-profit'],
  2: ['job-and-process-costing', 'activity-based-costing', 'relevant-costs-for-decisions'],
  3: ['master-budget', 'flexible-budgets-and-variances', 'standard-costing'],
  4: ['responsibility-centres-and-transfer-pricing', 'balanced-scorecard-and-control-systems'],
};
for (const [m, items] of [[1, M1], [2, M2], [3, M3], [4, M4]]) {
  ok(items.length >= 8 && items.length <= 12, `module ${m} test has 8–12 items (${items.length})`);
  for (const l of LESSONS[m]) ok(items.filter((x) => x.lesson === l).length >= 3, `module ${m} test covers ${l} with at least three items`);
  ok(items.every((x) => LESSONS[m].includes(x.lesson)), `module ${m} test uses only its own lessons`);
  const kinds = items.reduce((q, x) => ((q[x.kind] = (q[x.kind] ?? 0) + 1), q), {});
  ok(['conceptual', 'numerical', 'applied'].every((k) => (kinds[k] ?? 0) >= 2), `module ${m} test mixes the three kinds ${JSON.stringify(kinds)}`);
}
ok(DG.length >= 8 && DG.length <= 12, `diagnostic has 8–12 items (${DG.length})`);
ok([1, 2, 3, 4].every((m) => DG.filter((x) => LESSONS[m].includes(x.lesson)).length >= 2), 'diagnostic has at least two items from every module');
ok(route.length === 3 && route.map((r) => r.module).join() === '2,3,4' && route.every((r) => r.ifAtLeast > 0 && r.ifAtLeast <= 1), 'diagnostic routes to modules 2, 3 and 4');
ok(FN.length >= 20 && FN.length <= 25, `final has 20–25 items (${FN.length})`);
ok(Object.values(LESSONS).flat().every((l) => FN.filter((x) => x.lesson === l).length === 2), 'final has two items for every lesson');
for (const [file, items] of Object.entries(FILES)) {
  ok(items.every((x) => x.type !== 'short' || file === 'project'), `${file}: no short answers outside the project`);
  ok(flat(items).every((x) => !x.hint && !x.hints), `${file}: no hints`);
  const mc = flat(items).filter((x) => x.type === 'mc');
  ok(mc.filter((x) => x.options.every((o, i) => i === x.answer || o.length < x.options[x.answer].length)).length <= mc.length / 3, `${file}: the key is the longest option in at most a third of the multiple-choice items`);
  ok(new Set(mc.map((x) => x.answer)).size >= Math.min(3, mc.length), `${file}: keyed positions vary`);
}
const memo = PJ.stages.find((s) => s.id === 'memo').items.find((x) => x.type === 'short');
const words = memo.model.replace(/<[^>]+>/g, '').split(/\s+/).length;
ok(memo.rubric.length >= 4 && /winter/.test(memo.model) && /\$58/.test(memo.model) && /\$6,660/.test(memo.model) && /\$8,535/.test(memo.model) && /\$144,807/.test(memo.model), 'project memo: rubric and a model answer naming the season, the rate, the gains and 2030’s income');
ok(words >= 250 && words <= 350, `project memo: the model keeps to 250–350 words (${words})`);
ok(PJ.rubric.length >= 3, 'project rubric has at least three criteria');
ok(PJ.brief.some((q) => /fictional/.test(q.p) && /SIMULATED/.test(q.p)), 'project brief labels the fictional firms and the simulated records');
ok(!/Hollis|\bAna\b|Lantern|Kwame|Farah/.test(JSON.stringify(PJ)), 'the project keeps to Brightwater');
checkText('project', 'brief and stages', [PJ.brief, PJ.deliverables, PJ.rubric, PJ.stages.map((s) => [s.title, s.html, s.tool?.widget.intro])]);

// ——— project: verify rows, widgets at their limits and defaults
ok(Math.abs(cashFixed - sum(Object.values(b.overheadFixed))) < 1e-9 && hours30 === a.billableHours && overhead30 === a.overhead && contractHours === hc.bikes * hc.servicesPerBike * hc.hoursPerService && wb.perSummer === 60 && mech.paidHoursBudget === 4_700, 'the raw inputs used here are the case’s');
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
  for (const i of w.inputs) ok(Math.abs(((i.value - i.min) / i.step) - Math.round((i.value - i.min) / i.step)) < 1e-9 && i.value > i.min - 1e-12 && i.value <= i.max, `project tool ${st.id}: ${i.id} default on the step grid and in range`);
}
// the tools reproduce the stage answers at the settings the questions name
const toolOf = (id) => PJ.stages.find((s) => s.id === id).tool.widget;
const num = (s) => parseFloat(s.replace('−', '-').replace(/[$,%]/g, ''));
const row = (r, re) => num(r.rows.find(([k]) => re.test(k))[1]);
const near = (x, y, t) => Math.abs(x - y) <= t;
const xs = BW.months.map((m) => m.billableHours), ys = BW.months.map((m) => m.overhead), mx = sum(xs) / 24, my = sum(ys) / 24;
const slope = sum(xs.map((x, i) => (x - mx) * (ys[i] - my))) / sum(xs.map((x) => (x - mx) ** 2));
ok(near(num(toolOf('overhead').compute({ hours: 300 }).headline.value), my + slope * (300 - mx), 0.51), 'overhead tool shows a hand least-squares estimate at 300 hours');
ok(near(row(toolOf('overhead').compute({ hours: 300 }), /High-low/), line([quiet.billableHours, quiet.overhead], [busy.billableHours, busy.overhead])(300), 0.51), 'overhead tool shows the high-low estimate at 300 hours');
const be = toolOf('breakeven').compute({ rate: 90, hours: 3_600, wage: 28, markup: 35 });
ok(near(num(be.headline.value), EXPECT['f12-pj-6b'], 0.51) && near(row(be, /Contribution/), EXPECT['f12-pj-6a'], 0.006) && near(row(be, /Operating income/), income(3_600), 0.51), 'break-even tool shows pj-6’s contribution and hours, and the budgeted income');
ok(/not meaningful/.test(JSON.stringify(toolOf('breakeven').compute({ rate: 90, hours: 1_500, wage: 28, markup: 35 }).rows)), 'break-even tool declines to give an operating leverage at a loss');
const con = toolOf('contract').compute({ rate: 58, winter: 50, displaced: 100 });
ok(near(num(con.headline.value), EXPECT['f12-pj-9a'] + EXPECT['f12-pj-9b'], 0.51) && near(row(con, /winter hours/), EXPECT['f12-pj-9a'], 0.51) && near(row(con, /summer hours/), EXPECT['f12-pj-9b'], 0.51), 'contract tool shows pj-9’s two halves and their total');
ok(near(row(con, /rate in winter/), EXPECT['f12-pj-10a'], 0.006) && near(row(con, /rate in summer/), EXPECT['f12-pj-10b'], 0.006), 'contract tool shows pj-10’s two floors');
ok(near(num(toolOf('contract').compute({ rate: 58, winter: 100, displaced: 100 }).headline.value), 2 * EXPECT['f12-pj-9a'], 0.51), 'contract tool: all hours in winter doubles the gain, as pj-11 says');
const fx = toolOf('review').compute({ hours: hours30 });
ok(near(num(fx.headline.value), EXPECT['f12-pj-13a'], 0.51) && near(row(fx, /Static/), income(3_600), 0.51) && near(row(fx, /Actual/), actualIncome, 0.51), 'flexible-budget tool shows pj-13’s three incomes');

console.log(`f12 assessments: ${pass} passed, ${fail} failed`);
const types = (items) => flat(items).reduce((m, x) => ((m[x.type] = (m[x.type] ?? 0) + 1), m), {});
const kindsOf = (items) => items.reduce((m, x) => ((m[x.kind] = (m[x.kind] ?? 0) + 1), m), {});
for (const [file, items] of Object.entries(FILES)) console.log(`  ${file}: ${items.length} items`, JSON.stringify(types(items)), JSON.stringify(kindsOf(items)));
if (fail) process.exit(1);
