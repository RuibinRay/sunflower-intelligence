// f09-assess.test.mjs — F09's assessments and applied project: every numerical answer agrees with an independent
// recomputation (plain discounting and arithmetic here, not the fixed-income engine, on a spot curve bootstrapped here
// from the case's par yields rather than read from case.js), the keyed options are the
// intended ones, each module test covers every lesson in its module, the project's widgets run at their limits and
// defaults, and the project's `verify` rows hold.
// Run: node tests/f09-assess.test.mjs
import { items as M1 } from '../assets/js/data/study/f09/assess-m1.js?v=46';
import { items as M2 } from '../assets/js/data/study/f09/assess-m2.js?v=46';
import { items as M3 } from '../assets/js/data/study/f09/assess-m3.js?v=46';
import { items as DG, route } from '../assets/js/data/study/f09/assess-diagnostic.js?v=46';
import { items as FN } from '../assets/js/data/study/f09/assess-final.js?v=46';
import PJ from '../assets/js/data/study/f09/project.js?v=46';
import { CURVE, SPOTS as CASE_SPOTS, LATER, MIGRATION, DEFAULT_TABLE, SPREADS, BOND, TRUST_BONDS, NOTES } from '../assets/js/data/study/f09/case.js?v=46';

let pass = 0, fail = 0;
const ok = (cond, what) => { if (cond) pass++; else { fail++; console.error(`✗ ${what}`); } };

// ——— independent helpers
// bootstrap the annual-coupon par curve by hand: DF_t = (1 − c_t × ΣDF_<t) ÷ (1 + c_t), spot = DF^(−1/t) − 1
const DF = CURVE.par.reduce((a, c) => [...a, (1 - c * a.reduce((s, d) => s + d, 0)) / (1 + c)], []);
const SPOTS = DF.map((d, i) => d ** (-1 / (i + 1)) - 1);
ok(SPOTS.every((z, i) => Math.abs(z - CASE_SPOTS[i]) < 1e-12), 'case spot curve matches a hand bootstrap of its par yields');
const df = (t, shift = 0) => (1 + SPOTS[t - 1] + (typeof shift === 'function' ? shift(t) : shift)) ** -t;
const annualFlows = (c, n, face = 100) => Array.from({ length: n }, (_, i) => ({ t: i + 1, cf: face * c + (i === n - 1 ? face : 0) }));
const pv = (flows, y, m = 1) => flows.reduce((s, { t, cf }) => s + cf / (1 + y / m) ** (t * m), 0);
const onCurve = (flows, shift = 0) => flows.reduce((s, { t, cf }) => s + cf * df(t, shift), 0);
const solve = (f, lo, hi) => { for (let i = 0; i < 200; i++) { const mid = (lo + hi) / 2; if (f(lo) * f(mid) <= 0) hi = mid; else lo = mid; } return (lo + hi) / 2; };
const ytm = (flows, price, m = 1) => solve((y) => pv(flows, y, m) - price, -0.5, 1);
const onCurveB = (b) => onCurve(b.couponRate > 0 ? annualFlows(b.couponRate, b.years) : [{ t: b.years, cf: 100 }]);
const semiFlows = (c, years, redemption = 100) => Array.from({ length: years * 2 }, (_, i) => ({ t: (i + 1) / 2, cf: 100 * c / 2 + (i === years * 2 - 1 ? redemption : 0) }));

// ——— expected answers, by item id
const L = [3, 4, 5, 6];
const pvL = (shift = 0) => L.reduce((s, t) => s + 40000 * df(t, shift), 0);
const liabMac = L.reduce((s, t) => s + t * 40000 * df(t), 0) / pvL();
// cash-flow match by hand, last fee first, cash before a fee earning nothing (prices as quoted). With the strip: the strip
// pays 2035, so the 2034 bond pays 2034 alone; the 2033 bond covers what the 2034 coupon leaves; the 2032 bond covers
// what three years of coupons (2030–32) from the 2033 and 2034 bonds, and two of its own, leave.
const q = Object.fromEntries(TRUST_BONDS.map((b) => [b.id, b.price]));
ok(TRUST_BONDS.every((b) => Math.abs(b.price - Math.round(onCurveB(b) * 100) / 100) < 1e-9), 'bond quotes are their hand-curve values to the cent');
const uS = 400, u34 = 40000 / 104.25, u33 = (40000 - 4.25 * u34) / 104.5;
const u32 = (40000 - 3 * (4.25 * u34 + 4.5 * u33)) / (103.75 + 3.75 * 2);
const cfmCost = uS * q.s35 + u34 * q.t34 + u33 * q.t33 + u32 * q.t32;
// the same with the 5.00% 2035 in place of the strip (its coupons of 2030–34 count too)
const c35 = 40000 / 105, c34 = (40000 - 5 * c35) / 104.25, c33 = (40000 - 5 * c35 - 4.25 * c34) / 104.5;
const c32 = (40000 - 3 * (5 * c35 + 4.25 * c34 + 4.5 * c33)) / (103.75 + 3.75 * 2);
const cfmCostNoStrip = c35 * q.t35 + c34 * q.t34 + c33 * q.t33 + c32 * q.t32;
ok(cfmCost < cfmCostNoStrip, 'the strip makes the match cheaper');
// immunisation by hand: curve durations (Fisher–Weil, annual) of the 2031 and 2039 bonds and of the fees
const curveDur = (flows) => flows.reduce((s, { t, cf }) => s + t * cf * df(t) / (1 + SPOTS[t - 1]), 0) / onCurve(flows);
const curveConv = (flows) => flows.reduce((s, { t, cf }) => s + t * (t + 1) * cf * df(t) / (1 + SPOTS[t - 1]) ** 2, 0) / onCurve(flows);
const LF = L.map((t) => ({ t, cf: 40000 })), F31 = annualFlows(0.04, 2), F39 = annualFlows(0.0475, 10);
const dL = curveDur(LF), d31 = curveDur(F31), d39 = curveDur(F39);
const w31 = (d39 - dL) / (d39 - d31), v31 = pvL() * w31, v39 = pvL() - v31;
const steep = (t) => -0.0025 + 0.0075 * (t - 1) / 9;
const immSteep = v31 / onCurve(F31) * onCurve(F31, steep) + v39 / onCurve(F39) * onCurve(F39, steep) - pvL(steep);
// Brightcup's notes priced to the worst call at a bond-equivalent yield
const notesPTW = (y) => Math.min(pv(semiFlows(0.0625, 10), y, 2), ...NOTES.calls.map((c) => pv(semiFlows(0.0625, c.years, c.price), y, 2)));
const r3 = (x) => Math.round(x * 1000) / 1000;
const P0 = r3(notesPTW(0.0635)), Pd = r3(notesPTW(0.0585)), Pu = r3(notesPTW(0.0685));
// two-year migration for BBB by hand
const bbb2 = [0, 1, 2, 3].reduce((s, j) => s + MIGRATION[3].reduce((a, m, k) => a + m * MIGRATION[k][j], 0), 0);
const kq = Math.round(BOND.kestrel.price * 100) / 100;
// Kestrel's 8.5% 2034 in place of the 4.25% 2034 (the strip still pays 2035)
const uK = 40000 / 108.5, kFace = uK * 100, uK33 = (40000 - 8.5 * uK) / 104.5, uK32 = (40000 - 3 * (8.5 * uK + 4.5 * uK33)) / (103.75 + 7.5);
const kCost = uS * q.s35 + uK * kq + uK33 * q.t33 + uK32 * q.t32;

const EXPECT = {
  // module 1
  'f09-m1-2': 4 * 120 - 380,
  'f09-m1-4': 500000 * (101.25 + 2.7 * 80 / 181) / 100,
  'f09-m1-5': 100 * ytm([{ t: 1, cf: 7 }, { t: 2, cf: 109 }], 105.8),
  'f09-m1-7': 100 * (((102.5 - 6 * 0.97) / 106) ** -0.5 - 1),
  'f09-m1-8': (104.4 - onCurve(annualFlows(0.06, 2))) / 100 * 1e7,
  'f09-m1-9': 100 * (((1 + SPOTS[6]) ** 7 / (1 + SPOTS[3]) ** 4) ** (1 / 3) - 1),
  'f09-m1-11': (LATER.par[0] - ((1 + SPOTS[1]) ** 2 / (1 + SPOTS[0]) - 1)) * 1e4,
  // module 2
  'f09-m2-1': 105.27 * (1 + 7.64 * 0.0075 + 0.5 * 74 * 0.0075 ** 2),
  'f09-m2-2': 12 * (7.2 - 5) / (7.2 - 0.96),
  'f09-m2-4a': 5 * 6 / (1 + SPOTS[4]) ** 2,
  'f09-m2-5': 50e6 * 0.5 * (52 - 40) * 0.015 ** 2,
  'f09-m2-7': 99.17 * (1 - 0.24 * 0.01 - 2.77 * 0.004),
  'f09-m2-9': 5e6 * 0.5 * (46 - 24) * 0.02 ** 2,
  // module 3
  'f09-m3-1': (2e6 + 0.6e6) * 0.025 * 0.45,
  'f09-m3-2': 100 * (DEFAULT_TABLE.BB[2] - DEFAULT_TABLE.BB[1]) / (1 - DEFAULT_TABLE.BB[1]),
  'f09-m3-3': 100 * (0.045 + 0.03 * 0.4 + 0.015),
  'f09-m3-5': 100 * bbb2,
  'f09-m3-6': 100 * (Math.log(1 / (1 - DEFAULT_TABLE.A[7])) / 8 * 0.6) / BOND.westmere.spread,
  'f09-m3-7': -40e6 * (5.5 * 0.012 + 5.3 * -0.008),
  'f09-m3-9': 17 - (30 - 27),
  'f09-m3-10': 100 * 18 / 120,
  // diagnostic
  'f09-dg-2': pv(annualFlows(0.06, 4), 0.05),
  'f09-dg-3': 100 * (Math.sqrt(1.044 ** 3 / 1.035) - 1),
  'f09-dg-5': -100 * 6.2 / 1.05 * 0.005,
  'f09-dg-7': 100 * (1.046 / 1.021 - 1),
  'f09-dg-8': 5e6 * 0.02 * 0.55,
  // final
  'f09-fn-2': 100 * (1120 / 1080 - 1),
  'f09-fn-3': 100 * (((5 * 1.03 ** 2 + 5 * 1.03 + 5 + pv(annualFlows(0.05, 2), 0.06)) / 100) ** (1 / 3) - 1),
  'f09-fn-5': onCurve(annualFlows(0.04, 3)),
  'f09-fn-9': annualFlows(0.06, 3).reduce((s, { t, cf }) => s + t * cf / 1.05 ** t, 0) / pv(annualFlows(0.06, 3), 0.05),
  'f09-fn-10': (20e6 * 0.98 * 4.5 / 1e4 - 5000) / (0.98 * 4.5 / 1e4),
  'f09-fn-11': 50e6 * 3.5 / 8,
  'f09-fn-13': 2.4e6 * 4.2 / 8.3 - 900000,
  'f09-fn-14': 100000 * 1.0834 * 0.0075,
  'f09-fn-16': 100 * (DF[1] / DF[2] - 1),
  'f09-fn-17': 100 * (1 - Math.exp(-0.1)),
  'f09-fn-19': 100 * (104 / 97 - 1),
  'f09-fn-20': 6 * (SPREADS.BB - SPREADS.BBB) * 100,
  'f09-fn-22': 100 * (1 - (1 - 0.06) ** (1 / 12)),
  'f09-fn-24': 100 * 12 / 24,
  // project
  'f09-pj-1': pvL(),
  'f09-pj-2': 150000 - pvL(),
  'f09-pj-3': liabMac,
  'f09-pj-6': u33 * 100,
  'f09-pj-7': cfmCost - pvL(),
  'f09-pj-9': v31,
  'f09-pj-10': w31 * curveConv(F31) + (1 - w31) * curveConv(F39),
  'f09-pj-11': immSteep,
  'f09-pj-13': 100 * ((1 + 0.0635 / 2) ** 2 - 1 - ytm(F39, q.t39)),
  'f09-pj-14': 50000 * DEFAULT_TABLE.BBB[5] * 0.6,
  'f09-pj-15': (Pd - Pu) / (2 * P0 * 0.005),
  'f09-pj-17a': kFace,
  'f09-pj-17b': kFace * DEFAULT_TABLE.B[4] * 0.6,
};
// keyed options (mc: index; multi: indexes; classify: categories), so a reshuffle of the options can't go unnoticed
const KEYS = {
  'f09-m1-1': 0, 'f09-m1-3': [0, 1, 3], 'f09-m1-6': 0, 'f09-m1-10': 0, 'f09-m1-12': 0,
  'f09-m2-3': 1, 'f09-m2-4b': 0, 'f09-m2-6': 0, 'f09-m2-8': [0, 1, 3, 4], 'f09-m2-10': 0, 'f09-m2-11': 0,
  'f09-m3-4': 1, 'f09-m3-8': 0, 'f09-m3-11': 1,
  'f09-dg-4': 0, 'f09-dg-6': 0, 'f09-dg-9': 0, 'f09-dg-10': 0,
  'f09-fn-1': 0, 'f09-fn-6': 0, 'f09-fn-7': [0, 1, 2, 3], 'f09-fn-8': 0, 'f09-fn-12': 0, 'f09-fn-15': 0, 'f09-fn-18': 0, 'f09-fn-21': [0, 1], 'f09-fn-23': 0,
  'f09-pj-4': 0, 'f09-pj-5': 0, 'f09-pj-8': 0, 'f09-pj-12': [1, 0, 1, 1, 0], 'f09-pj-16': [0, 1, 2, 3],
};

// ——— walk every item (steps flattened)
const flat = (items) => items.flatMap((x) => (x.type === 'steps' ? x.steps.map((s) => ({ ...s, lesson: x.lesson })) : [x]));
const FILES = { 'assess-m1': M1, 'assess-m2': M2, 'assess-m3': M3, 'assess-diagnostic': DG, 'assess-final': FN, project: PJ.stages.flatMap((s) => s.items) };
const seen = new Set();
for (const [file, items] of Object.entries(FILES)) {
  for (const x of flat(items)) {
    ok(!seen.has(x.id), `${x.id}: unique id`); seen.add(x.id);
    if (x.type === 'num') {
      const e = EXPECT[x.id];
      ok(e !== undefined, `${file} ${x.id}: has an independent recomputation in this test`);
      if (e === undefined) continue;
      ok(Math.abs(x.answer - e) <= x.tol, `${file} ${x.id}: answer ${x.answer} vs independent ${e.toFixed(6)} (tol ${x.tol})`);
      ok(Math.abs(x.check() - e) <= x.tol, `${file} ${x.id}: check() ${x.check()} vs independent ${e.toFixed(6)}`);
      for (const w of x.wrong ?? []) ok(Math.abs(w.value - x.answer) > x.tol, `${file} ${x.id}: wrong value ${w.value} is outside the tolerance`);
    }
    if (x.type === 'mc' || x.type === 'multi' || x.type === 'classify') {
      ok(x.id in KEYS, `${file} ${x.id}: keyed option recorded in this test`);
      ok(JSON.stringify(x.answer) === JSON.stringify(KEYS[x.id]), `${file} ${x.id}: key ${JSON.stringify(x.answer)}`);
    }
  }
}
ok(Object.keys(EXPECT).every((id) => seen.has(id)), 'every recomputation belongs to an item');

// ——— coverage and counts
const LESSONS = {
  1: ['bond-features-and-covenants', 'yield-measures', 'spot-and-forward-rates', 'term-structure-theories'],
  2: ['duration-and-convexity', 'immunisation', 'floating-and-inflation-linked', 'bond-portfolio-strategies'],
  3: ['credit-risk', 'ratings-and-spreads', 'securitisation'],
};
for (const [m, items] of [[1, M1], [2, M2], [3, M3]]) {
  ok(items.length >= 8 && items.length <= 12, `module ${m} test has 8–12 items (${items.length})`);
  for (const l of LESSONS[m]) ok(items.some((x) => x.lesson === l), `module ${m} test covers ${l}`);
  ok(items.every((x) => LESSONS[m].includes(x.lesson)), `module ${m} test uses only its own lessons`);
}
ok(DG.length >= 8 && DG.length <= 12, `diagnostic has 8–12 items (${DG.length})`);
ok([1, 2, 3].every((m) => DG.some((x) => LESSONS[m].includes(x.lesson))), 'diagnostic spans all three modules');
ok(route.length === 2 && route[0].module === 2 && route[1].module === 3, 'diagnostic route to modules 2 and 3');
ok(FN.length >= 20 && FN.length <= 25, `final has 20–25 items (${FN.length})`);
ok(Object.values(LESSONS).flat().every((l) => FN.some((x) => x.lesson === l)), 'final covers every lesson');
for (const [file, items] of Object.entries(FILES)) ok(items.every((x) => x.type !== 'short' || file === 'project'), `${file}: no short answers outside the project`);

// ——— project: verify rows, widgets at their limits and defaults
for (const [what, value, shown, tol] of PJ.verify()) ok(Math.abs(value - shown) <= tol, `project verify: ${what} = ${value} (shown ${shown})`);
for (const st of PJ.stages) {
  if (!st.tool) continue;
  const w = st.tool.widget;
  for (const k of ['min', 'max', 'value']) {
    const v = Object.fromEntries(w.inputs.map((i) => [i.id, i[k]]));
    let r = null;
    try { r = w.compute(v); } catch (e) { r = null; }
    ok(r && r.headline && !/NaN|undefined|Infinity/.test(JSON.stringify(r)), `project tool ${st.id}: runs at ${k}`);
  }
  for (const i of w.inputs) ok(Math.abs(((i.value - i.min) / i.step) - Math.round((i.value - i.min) / i.step)) < 1e-9, `project tool ${st.id}: ${i.id} default on the step grid`);
}
// the tools reproduce the stage answers at the settings the questions name
const toolOf = (id) => PJ.stages.find((s) => s.id === id).tool.widget;
ok(toolOf('liabilities').compute({ shift: 0 }).headline.value === `$${pvL().toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, 'liabilities tool shows the fees’ PV at no shift');
const money = (x) => `$${x.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
ok(toolOf('match').compute({ carry: 0, strip: 1 }).headline.value === money(cfmCost), 'match tool shows the hand-built match’s cost at its defaults');
ok(toolOf('match').compute({ carry: 0, strip: 0 }).headline.value === money(cfmCostNoStrip), 'match tool shows the hand-built match without the strip');
ok(toolOf('immunise').compute({ s1: -25, s10: 50 }).headline.value === `−$${Math.abs(immSteep).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, 'shift tool shows the steepener’s shortfall at its defaults');
ok(toolOf('credit').compute({ r: 2, face: 50000, years: 6, rec: 40 }).headline.value === '$678.00', 'credit tool shows the notes’ expected loss at its defaults');
// Kestrel replaces the 2034 government bond: the hand-built match is cheaper by the stated saving
ok(Math.abs(cfmCost - kCost - PJ.verify().find((r) => r[0] === 'Kestrel: saving on the match')[2]) < 0.01, 'Kestrel saving recomputed by hand');

console.log(`f09 assessments: ${pass} passed, ${fail} failed`);
const n = (items) => flat(items).reduce((m, x) => ((m[x.type] = (m[x.type] ?? 0) + 1), m), {});
for (const [file, items] of Object.entries(FILES)) console.log(`  ${file}: ${items.length} items`, JSON.stringify(n(items)));
if (fail) process.exit(1);
