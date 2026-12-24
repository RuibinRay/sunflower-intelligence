// f11-assess.test.mjs — F11's assessments and applied project: every numerical answer agrees with an independent
// recomputation (plain arithmetic, bisection, a hand-run whole-fund waterfall, a hand rebuild of Calder Ridge's funds and
// a hand Takahashi–Alexander model here, not the alts engine or case.js's DERIVED / PROJECT_DERIVED), the keyed options
// are the intended ones, each module test covers every lesson in its module, the project's widgets run at their limits
// and defaults and reproduce the stage answers, and the project's `verify` rows hold.
// Run: node tests/f11-assess.test.mjs
import { items as M1 } from '../assets/js/data/study/f11/assess-m1.js?v=48';
import { items as M2 } from '../assets/js/data/study/f11/assess-m2.js?v=48';
import { items as M3 } from '../assets/js/data/study/f11/assess-m3.js?v=48';
import { items as M4 } from '../assets/js/data/study/f11/assess-m4.js?v=48';
import { items as DG, route } from '../assets/js/data/study/f11/assess-diagnostic.js?v=48';
import { items as FN } from '../assets/js/data/study/f11/assess-final.js?v=48';
import PJ from '../assets/js/data/study/f11/project.js?v=48';
import { CALDER, FUND_III, NORTHFIELD, QUARTERS, QSERIES, MARKET_INDEX, REPORTING_DATE, SHORT_RATE } from '../assets/js/data/study/f11/case.js?v=48';
import { PROJECT_CALDER_II } from '../assets/js/data/study/f11/data.js?v=48';

let pass = 0, fail = 0;
const ok = (cond, what) => { if (cond) pass++; else { fail++; console.error(`✗ ${what}`); } };

// ——— independent helpers
const sum = (a) => a.reduce((s, x) => s + x, 0);
const bisect = (f, lo, hi) => { for (let i = 0; i < 200; i++) { const mid = (lo + hi) / 2; if (f(lo) * f(mid) <= 0) hi = mid; else lo = mid; } return (lo + hi) / 2; };
const yrs = (d0, d1) => (Date.parse(d1) - Date.parse(d0)) / 864e5 / 365;
const irrDated = (fl) => bisect((r) => sum(fl.map((f) => f.cf / (1 + r) ** yrs(fl[0].date, f.date))), -0.5, 1);
const irrQ = (cf) => (1 + bisect((r) => sum(cf.map((c, k) => c / (1 + r) ** k)), -0.2, 0.5)) ** 4 - 1;
const sdS = (a) => { const m = sum(a) / a.length; return Math.sqrt(sum(a.map((x) => (x - m) ** 2)) / (a.length - 1)); };
const ac1 = (a) => { const m = sum(a) / a.length; let n = 0, d = 0; a.forEach((x, t) => { d += (x - m) ** 2; if (t) n += (x - m) * (a[t - 1] - m); }); return n / d; };
// a whole-fund waterfall (8% compounding preferred return, full catch-up, 20% carry) on [t, amount] pairs, by hand
function lpShares(con, dis, { pref = 0.08, carry = 0.2 } = {}) {
  let lpCum = 0, gpCum = 0; const paid = [], rows = [];
  for (const [t, amt] of [...dis].sort((a, b) => a[0] - b[0])) {
    const cin = con.filter(([s]) => s <= t + 1e-12), sc = sum(cin.map(([, a]) => a));
    const cap = Math.max(0, sc - lpCum);
    const hurdle = sum(cin.map(([s, a]) => a * (1 + pref) ** (t - s))) - sum(paid.map(([s, a]) => a * (1 + pref) ** (t - s)));
    let left = amt; const roc = Math.min(left, cap); left -= roc;
    const pr = Math.min(left, Math.max(0, hurdle - cap)); left -= pr;
    const cu = Math.min(left, Math.max(0, (carry * (lpCum + roc + pr - sc + gpCum) - gpCum) / (1 - carry))); left -= cu;
    const lp = roc + pr + left * (1 - carry), gp = cu + left * carry;
    lpCum += lp; gpCum += gp; paid.push([t, lp]); rows.push({ t, lp, gp, pr, cu });
  }
  return { rows, lp: lpCum, gp: gpCum };
}

// ——— module 1
const ov = lpShares([[0, 200]], [[2, 120], [4, 260]]);
// ——— module 2
const hcEq0 = 9 * 50 - 270, hcEq1 = 9 * 70 - 150;
const fenby = bisect((y) => { let v = 0; for (let k = 1; k <= 14; k++) v += (Math.max(2.25, 3) + 6.5) / 4 / (1 + y / 4) ** k; return v + 100 / (1 + y / 4) ** 14 - 97.5; }, 0, 0.5);
// ——— module 4
const iQ = QUARTERS.indexOf('2022-Q1');
const rNow = Math.round(QSERIES.peReported[iQ] * 1e4) / 100, rPrev = Math.round(QSERIES.peReported[iQ - 1] * 1e4) / 100;
const ta = (() => { let nav = 0, paid = 0; const out = []; [0.3, 0.4, 0.5].forEach((rc, i) => { const t = i + 1, c = rc * (80 - paid), g = nav * 1.08, d = Math.max(0.04, (t / 10) ** 3) * g; nav = g + c - d; paid += c; out.push({ c, d }); }); return out; })();
const cls = Object.fromEntries(NORTHFIELD.classes.map((c) => [c.id, c.actual]));
const liquid = cls.publicEquity * 2400 * 0.7 + cls.bonds * 2400 * 1.03 + cls.cash * 2400;
const privateVal = (cls.buyouts + cls.venture + cls.realEstate + cls.privateCredit + cls.realAssets) * 2400 - 48 - 36;
const spending = 0.045 * 2280, unfunded = 230 + 75 + 40 + 95 + 60;
// ——— final
const fn5 = irrDated([{ date: '2025-06-30', cf: -50 }, { date: '2026-06-30', cf: -50 }, { date: '2028-06-30', cf: 60 }, { date: '2029-06-30', cf: 80 }]);
const svBreak = bisect((r) => { let v = 0; for (let t = 1; t <= 22; t++) v += 20 * 1.025 ** (t - 1) / (1 + r) ** t; return v - 180; }, 0.01, 0.5);

// ——— project: Calder Ridge's funds rebuilt by hand from the deals and terms
const lastDay = (y, m) => new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10);
function quarters(from) { const out = []; let [y, m] = from.split('-').map(Number); for (;;) { const d = lastDay(y, m); if (d > REPORTING_DATE) return out; out.push(d); m += 3; if (m > 12) { m -= 12; y += 1; } } }
function fundByHand(F, { line = false, markdown = 0 } = {}) {
  const qs = quarters(F.firstFee), base = qs[0], live = (d) => !d.exit || d.exit > REPORTING_DATE;
  const calls = qs.map((q, k) => {
    const held = sum(F.deals.filter((d) => d.entry < q && (!d.exit || d.exit >= q)).map((d) => d.cost));
    const entering = sum(F.deals.filter((d) => d.entry === q).map((d) => d.cost));
    const fee = Math.max(0, (k < 20 ? 0.02 * F.size : 0.015 * held) / 4 - 0.01 * entering);
    return { date: q, amount: entering + fee };
  }).filter((c) => c.amount > 0);
  const dist = F.deals.filter((d) => !live(d)).map((d) => ({ date: d.exit, amount: d.value })).sort((a, b) => (a.date < b.date ? -1 : 1));
  const marks = sum(F.deals.filter(live).map((d) => d.value)) * (1 - markdown);
  const con = calls.map((c) => [yrs(base, c.date), c.amount]);
  const realised = lpShares(con, dist.map((d) => [yrs(base, d.date), d.amount]));
  const liq = lpShares(con, [...dist.map((d) => [yrs(base, d.date), d.amount]), [yrs(base, REPORTING_DATE), marks]]);
  let nav = liq.rows.at(-1).lp, owed = 0;
  let flows = [...calls.map((c) => ({ date: c.date, cf: -c.amount })), ...dist.map((d, i) => ({ date: d.date, cf: realised.rows[i].lp }))];
  if (line) {
    const rate = SHORT_RATE + 0.0175;
    flows = flows.flatMap((f) => {
      if (f.cf > 0) return [f];
      const i = qs.indexOf(f.date);
      if (i + 4 < qs.length) return [{ date: qs[i + 4], cf: f.cf * (1 + rate) }];
      owed += -f.cf * (1 + rate) ** yrs(f.date, REPORTING_DATE); return [];
    });
    nav -= owed;
  }
  flows.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.cf - b.cf));
  const paidIn = -sum(flows.filter((f) => f.cf < 0).map((f) => f.cf)), distributed = sum(flows.filter((f) => f.cf > 0).map((f) => f.cf));
  const IT = MARKET_INDEX[REPORTING_DATE], grow = (f) => f.cf * IT / MARKET_INDEX[f.date];
  const ks = (sum(flows.filter((f) => f.cf > 0).map(grow)) + nav) / -sum(flows.filter((f) => f.cf < 0).map(grow));
  return {
    flows, nav, owed, marks, paidIn, distributed, tvpi: (distributed + nav) / paidIn, dpi: distributed / paidIn, unrealised: nav / (distributed + nav), ks,
    irr: irrDated([...flows, { date: REPORTING_DATE, cf: nav }]), da: irrDated([...flows.map((f) => ({ date: f.date, cf: grow(f) })), { date: REPORTING_DATE, cf: nav }]),
  };
}
const H1 = fundByHand(CALDER.fundI), H2 = fundByHand(CALDER.fundII), H2L = fundByHand(CALDER.fundII, { line: true });
const MD = bisect((x) => fundByHand(CALDER.fundII, { line: true, markdown: x }).tvpi - H1.tvpi, 0, 0.9);
// Fund III by hand
const G = FUND_III.grossCase;
const fees3 = Array.from({ length: 40 }, (_, k) => (k < 20 ? 0.02 * 1500 : 0.015 * sum(G.filter((d) => d.t <= k / 4 && d.exitT > k / 4).map((d) => d.cost))) / 4);
const con3 = [...G.map((d) => [d.t, d.cost]), ...fees3.map((f, k) => [k / 4, f])], dis3 = G.map((d) => [d.exitT, d.cost * d.moic]);
const gross3 = Array(41).fill(0); G.forEach((d) => { gross3[d.t * 4] -= d.cost; gross3[d.exitT * 4] += d.cost * d.moic; });
const net3 = (carry) => { const cf = Array(41).fill(0); con3.forEach(([t, a]) => { cf[Math.round(t * 4)] -= a; }); lpShares(con3, dis3, { carry }).rows.forEach((r) => { cf[Math.round(r.t * 4)] += r.lp; }); return irrQ(cf); };
const G_IRR = irrQ(gross3), N_IRR = net3(0.2), N_IRR_NOCARRY = net3(0);
// Fund II's reported returns
const REP = PROJECT_CALDER_II.reported, RHO = ac1(REP);
const UNS = REP.slice(1).map((x, t) => (x - RHO * REP[t]) / (1 - RHO));
// Northfield's pacing by hand (Takahashi–Alexander)
function taRows({ commitment, age = 0, nav = 0, paid = 0, years }) {
  const out = [], rates = [0.25, 0.333, 0.5, 0.5, 0.5, 1];
  for (let s = 1; s <= years; s++) { const t = age + s, c = rates[Math.min(t, 6) - 1] * (commitment - paid), g = nav * 1.11, d = (t >= 12 ? 1 : (t / 12) ** 2.5) * g; nav = g + c - d; paid += c; out.push(nav); }
  return out;
}
const weights = (c3, other = 50) => {
  const ex = [[220, 11, 95, 220], [260, 8, 205, 240], [340, 4, 120, 130]].map(([commitment, age, nav, paid]) => taRows({ commitment, age, nav, paid, years: 10 }));
  const nw = Array.from({ length: 10 }, (_, i) => taRows({ commitment: other + (i === 0 ? c3 : 0), years: 10 - i }));
  return Array.from({ length: 10 }, (_, i) => (sum(ex.map((e) => e[i])) + sum(nw.slice(0, i + 1).map((w, j) => w[i - j]))) / (2400 * 1.035 ** (i + 1)));
};
const MAXC = bisect((c) => Math.max(...weights(c).slice(2)) - 0.15, 0, 600);
const COVER = liquid / (spending + 0.35 * (unfunded + MAXC) - 0.05 * privateVal);

const EXPECT = {
  'f11-m1-1': (1.08 / 0.85 ** 0.25 - 1) * 100,
  'f11-m1-4': 1.6 * 750 / (750 - 0.02 * 750 * 5 - 0.015 * 500 * 5),
  'f11-m1-5a': ov.rows[1].pr, 'f11-m1-5b': ov.gp / 260 * 100, 'f11-m1-5c': ov.lp / 200,
  'f11-m1-8': 60 * 130 / (130 - 90),
  'f11-m1-11': (50 + 70 - 8) / 80,
  'f11-m2-1': (120 + 135 + 98) / (80 + 50 + 90 + 70),
  'f11-m2-2a': hcEq1 / hcEq0, 'f11-m2-2b': ((hcEq1 / hcEq0) ** 0.2 - 1) * 100, 'f11-m2-2c': (270 - 150) / (hcEq1 - hcEq0) * 100,
  'f11-m2-4': 5 / 0.25 * 10 / 12,
  'f11-m2-5a': 8 + 0.2 * (50 - 8), 'f11-m2-5b': 0.6 * (50 - 8), 'f11-m2-5c': 0.6 * 50 - 0.6 * (50 - 8),
  'f11-m2-7': fenby * 100,
  'f11-m2-8': (10 - 4) / 0.45,
  'f11-m3-1': 110 * (1.6 - 0.4) / 2,
  'f11-m3-2': (52.4 - 41) / (55 - 52.4),
  'f11-m3-4': (0.13 - 0.02 - 0.2 * 0.11 - (0.04 + 0.6 * 0.06)) * 100,
  'f11-m3-5': Math.min(1.8 / 1.3 * (1 - 1.06 ** -25) / 0.06, 0.65 * 30),
  'f11-m3-7': (4 * 1.025 ** 3 / 0.06 / 80 - 1) * 100,
  'f11-m3-8': (75 - 72) / 72 * 100,
  'f11-m3-9': (() => { let v = 0; for (let t = 1; t <= 22; t++) v += (24 * 1.025 ** (t - 1) - 4 * 1.04 ** (t - 1)) / 1.07 ** t; return v - 180; })(),
  'f11-m4-1a': (rNow - 0.5 * rPrev) / 0.5, 'f11-m4-1b': 0.5 * rNow,
  'f11-m4-2': (1 - 0.6 ** 4) * 100,
  'f11-m4-4a': ta[2].d, 'f11-m4-4b': [1, 2, 3, 4, 5].find((t) => (t / 10) ** 3 > 0.04), 'f11-m4-4c': sum(ta.map((r) => r.d - r.c)),
  'f11-m4-5': (privateVal * 0.95 / (2400 - privateVal) - 1) * 100,
  'f11-m4-7': (liquid / 2 - spending + 0.05 * privateVal) / unfunded * 100,
  'f11-dg-2': (400 - 0.2 * (400 - 250)) / 250,
  'f11-dg-4': 8 * (40 - 25),
  'f11-dg-5': 6 / 24 * 100,
  'f11-dg-6': 2.5 * 0.4,
  'f11-dg-8': 2.6 / 0.052,
  'f11-fn-1': 40 * 1.04 ** 3 / 50 * 100,
  'f11-fn-3': 1200 * 0.005 - 0.8 * 3,
  'f11-fn-5': fn5 * 100,
  'f11-fn-7': 1000 - 620 - 60,
  'f11-fn-9': 60 * 0.7,
  'f11-fn-11': 1 / (5 * (0.0385 + 0.02 + 0.0575)),
  'f11-fn-13': (0.085 / 0.85 + 0.015) * 100,
  'f11-fn-15': 7 + 1 * (7 - 5),
  'f11-fn-17': svBreak * 100,
  'f11-fn-19': (0.08 - 70 * 10 * 0.08 / 850) * 100,
  'f11-fn-21': 400 / 2 - 0.3 * 250 + 20,
  'f11-pj-1': H1.irr * 100,
  'f11-pj-2a': H2L.dpi, 'f11-pj-2b': H2L.tvpi, 'f11-pj-2c': H2L.unrealised * 100,
  'f11-pj-3a': H1.ks, 'f11-pj-3b': H1.da * 100,
  'f11-pj-4': (H2L.irr - H2.irr) * 100,
  'f11-pj-5': MD * 100,
  'f11-pj-6': sum(fees3),
  'f11-pj-7': 0.2 * (sum(dis3.map(([, a]) => a)) - sum(con3.map(([, a]) => a))),
  'f11-pj-8a': G_IRR * 100, 'f11-pj-8b': N_IRR * 100, 'f11-pj-8c': (G_IRR - N_IRR) * 100,
  'f11-pj-10': RHO,
  'f11-pj-11a': sdS(REP) * 200, 'f11-pj-11b': sdS(UNS) * 200,
  'f11-pj-13': MAXC,
  'f11-pj-14': weights(MAXC)[9] * 100,
  'f11-pj-15': COVER,
};
const KEYS = {
  'f11-m1-2': 1, 'f11-m1-3': 2, 'f11-m1-6': 1, 'f11-m1-9': 2, 'f11-m1-10': [0, 1],
  'f11-m2-3': 2, 'f11-m2-6': 1, 'f11-m2-9': 2, 'f11-m2-10': [0, 1, 3], 'f11-m2-11': [0, 1, 1, 0, 0, 1],
  'f11-m3-3': 2, 'f11-m3-6': 2, 'f11-m3-10': [0, 2, 4],
  'f11-m4-3': 1, 'f11-m4-6': 0, 'f11-m4-10': 0,
  'f11-dg-1': [0, 1], 'f11-dg-3': 2, 'f11-dg-7': 1, 'f11-dg-9': 3, 'f11-dg-10': 1,
  'f11-fn-2': 1, 'f11-fn-4': 0, 'f11-fn-6': [0, 1, 2], 'f11-fn-8': 1, 'f11-fn-10': 0, 'f11-fn-12': 1, 'f11-fn-14': [2, 0, 1, 2], 'f11-fn-16': 2, 'f11-fn-18': 1, 'f11-fn-20': 0, 'f11-fn-22': 3,
  'f11-pj-9': 1, 'f11-pj-12': 2, 'f11-pj-16': 1,
};
const FILLS = { 'f11-m1-7': [0, 1, 2, 3], 'f11-m3-11': [0, 1, 2, 3], 'f11-m4-9': [0, 1, 2, 1] };

// ——— walk every item (steps flattened)
const flat = (items) => items.flatMap((x) => (x.type === 'steps' ? x.steps.map((s) => ({ ...s, lesson: x.lesson })) : [x]));
const FILES = { 'assess-m1': M1, 'assess-m2': M2, 'assess-m3': M3, 'assess-m4': M4, 'assess-diagnostic': DG, 'assess-final': FN, project: PJ.stages.flatMap((s) => s.items) };
const seen = new Set();
for (const [file, items] of Object.entries(FILES)) {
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
      for (const w of x.wrong ?? []) ok(Number.isFinite(w.value) && Math.abs(w.value - x.answer) > x.tol, `${file} ${x.id}: wrong value ${w.value} is outside the tolerance`);
      const wv = (x.wrong ?? []).map((w) => w.value);
      ok(new Set(wv.map((v) => Math.round(v / x.tol))).size === wv.length, `${file} ${x.id}: wrong values are distinct`);
    }
    if (x.type === 'mc' || x.type === 'multi' || x.type === 'classify') {
      ok(x.id in KEYS, `${file} ${x.id}: keyed option recorded in this test`);
      ok(JSON.stringify(x.answer) === JSON.stringify(KEYS[x.id]), `${file} ${x.id}: key ${JSON.stringify(x.answer)}`);
    }
    if (x.type === 'multi') ok(/Select all that apply/.test(x.prompt), `${file} ${x.id}: says to select all that apply`);
    if (x.type === 'fill') ok(JSON.stringify(x.blanks.map((b) => b.answer)) === JSON.stringify(FILLS[x.id]), `${file} ${x.id}: blanks keyed as recorded`);
    const text = JSON.stringify([x.prompt, x.options, x.solution, x.feedback, x.wrong?.map((w) => w.say), x.text, x.items, x.model, x.rubric]);
    ok(!/\$\{/.test(text), `${file} ${x.id}: no unfilled template`);
    ok(!/ - \d|\(-\d| -\d/.test(text.replace(/\\u2212/g, '−')), `${file} ${x.id}: real minus signs`);
    ok(!/all of the above|none of the above/i.test(text), `${file} ${x.id}: no all/none of the above`);
  }
}
ok(Object.keys(EXPECT).every((id) => seen.has(id)), 'every recomputation belongs to an item');
ok(Object.keys(KEYS).every((id) => seen.has(id)), 'every recorded key belongs to an item');

// ——— coverage and counts
const LESSONS = {
  1: ['what-makes-an-investment-alternative', 'fund-structures-fees-and-carry', 'measuring-private-returns'],
  2: ['private-equity', 'venture-capital', 'private-credit'],
  3: ['hedge-fund-strategies', 'real-estate', 'commodities-and-infrastructure'],
  4: ['smoothed-returns-and-biases', 'due-diligence-and-allocation'],
};
for (const [m, items] of [[1, M1], [2, M2], [3, M3], [4, M4]]) {
  ok(items.length >= 8 && items.length <= 12, `module ${m} test has 8–12 items (${items.length})`);
  for (const l of LESSONS[m]) ok(items.some((x) => x.lesson === l), `module ${m} test covers ${l}`);
  ok(items.every((x) => LESSONS[m].includes(x.lesson)), `module ${m} test uses only its own lessons`);
  const kinds = items.reduce((a, x) => ((a[x.kind] = (a[x.kind] ?? 0) + 1), a), {});
  ok(['conceptual', 'numerical', 'applied'].every((k) => (kinds[k] ?? 0) >= 2), `module ${m} test mixes the three kinds ${JSON.stringify(kinds)}`);
}
ok(DG.length >= 8 && DG.length <= 12, `diagnostic has 8–12 items (${DG.length})`);
ok([1, 2, 3, 4].every((m) => DG.some((x) => LESSONS[m].includes(x.lesson))), 'diagnostic spans all four modules');
ok(route.length === 3 && route.map((r) => r.module).join() === '2,3,4' && route.every((r) => r.ifAtLeast > 0 && r.ifAtLeast <= 1), 'diagnostic routes to modules 2, 3 and 4');
ok(FN.length >= 20 && FN.length <= 25, `final has 20–25 items (${FN.length})`);
ok(Object.values(LESSONS).flat().every((l) => FN.some((x) => x.lesson === l)), 'final covers every lesson');
for (const [file, items] of Object.entries(FILES)) ok(items.every((x) => x.type !== 'short' || file === 'project'), `${file}: no short answers outside the project`);
for (const [file, items] of Object.entries(FILES)) ok(flat(items).every((x) => !x.hint && !x.hints), `${file}: no hints`);
const memo = PJ.stages.find((s) => s.id === 'memo').items.find((x) => x.type === 'short');
ok(memo && memo.rubric.length >= 4 && /\$65 million/.test(memo.model) && /subscription line/.test(memo.model) && /SIMULATED/.test(memo.model), 'project memo: rubric and a model answer naming the amount, the line and the simulated index');
ok(PJ.rubric.length >= 3, 'project rubric has at least three criteria');
ok(PJ.brief.some((b) => /fictional/.test(b.p) && /SIMULATED/.test(b.p)), 'project brief labels the fictional firm and the simulated series');

// ——— project: verify rows, widgets at their limits and defaults
for (const [what, value, shown, tol] of PJ.verify()) ok(Math.abs(value - shown) <= tol, `project verify: ${what} = ${value} (shown ${shown})`);
for (const st of PJ.stages) {
  if (!st.tool) continue;
  const w = st.tool.widget, d = Object.fromEntries(w.inputs.map((i) => [i.id, i.value]));
  const runs = [['defaults', d], ...w.inputs.flatMap((i) => [[`${i.id} at min`, { ...d, [i.id]: i.min }], [`${i.id} at max`, { ...d, [i.id]: i.max }]])];
  for (const [k, v] of runs) {
    let r = null;
    try { r = w.compute(v); } catch (e) { r = null; }
    ok(r && r.headline && !/NaN|undefined|Infinity|null/.test(JSON.stringify(r)), `project tool ${st.id}: runs at ${k}`);
    if (r?.chart) ok(r.chart.series.every((s) => s.values.length === r.chart.x.values.length), `project tool ${st.id}: chart series match the x axis at ${k}`);
  }
  for (const i of w.inputs) ok(Math.abs(((i.value - i.min) / i.step) - Math.round((i.value - i.min) / i.step)) < 1e-9 && i.value > i.min - 1e-12 && i.value <= i.max, `project tool ${st.id}: ${i.id} default on the step grid and in range`);
}
// the tools reproduce the stage answers at the settings the questions name
const toolOf = (id) => PJ.stages.find((s) => s.id === id).tool.widget;
const pcs = (x) => `${(x * 100).toFixed(2)}%`;
ok(toolOf('track').compute({ fund: 1, line: 1, cut: 0 }).headline.value === pcs(H1.irr), 'track tool shows Fund I’s net IRR');
ok(toolOf('track').compute({ fund: 2, line: 0, cut: 0 }).headline.value === pcs(H2.irr), 'track tool shows Fund II’s net IRR without the line');
ok(toolOf('track').compute({ fund: 2, line: 1, cut: 0 }).headline.value === pcs(H2L.irr), 'track tool shows Fund II’s net IRR with the line');
const cut15 = toolOf('track').compute({ fund: 2, line: 1, cut: 15 }).rows.find((r) => r[0] === 'TVPI')[1], cut20 = toolOf('track').compute({ fund: 2, line: 1, cut: 20 }).rows.find((r) => r[0] === 'TVPI')[1];
ok(parseFloat(cut15) > H1.tvpi && parseFloat(cut20) < H1.tvpi, 'track tool: Fund II’s TVPI crosses Fund I’s between 15% and 20% cuts, as pj-5 says');
ok(toolOf('fund3').compute({ scale: 1, fee: 2, carry: 20, pref: 8, delay: 0 }).headline.value === pcs(N_IRR), 'fund3 tool shows the net IRR of the gross case');
ok(toolOf('fund3').compute({ scale: 1, fee: 2, carry: 0, pref: 8, delay: 0 }).headline.value === pcs(N_IRR_NOCARRY), 'fund3 tool shows the net IRR with no carry');
const pace = toolOf('pacing').compute({ c: 65, other: 50, call: 35 });
ok(parseFloat(pace.headline.value) <= 15 && parseFloat(toolOf('pacing').compute({ c: 70, other: 50, call: 35 }).headline.value) > 15, 'pacing tool: $65m keeps buyouts at or below 15% from year 3, $70m does not');
ok(Math.abs(parseFloat(pace.rows.find((r) => /Largest Fund III/.test(r[0]))[1].replace(/[$,]/g, '')) - MAXC) < 0.005, 'pacing tool shows the largest commitment');
ok(Math.abs(parseFloat(pace.rows.find((r) => /coverage/.test(r[0]))[1]) - liquid / (spending + 0.35 * (unfunded + 65) - 0.05 * privateVal)) < 0.005, 'pacing tool shows the stress-year coverage');
ok(toolOf('smoothing').compute({ rho: 0 }).headline.value === `${(sdS(REP.slice(1)) * 200).toFixed(1)}% a year`, 'smoothing tool at ρ = 0 shows the volatility of the reported returns it unsmooths');
// the hand rebuild agrees with the project's own rebuild and with the case
ok(Math.abs(H2L.owed - PJ.verify().find((r) => /owed to the line/.test(r[0]))[2]) < 1e-9, 'the line’s unpaid calls match the case');
ok(Math.abs(H1.nav - 88) < 1e-9, 'Fund I’s NAV is Wexcombe’s $110m mark less $22m of accrued carry');
ok(/clawback/.test(PJ.stages.find((s) => s.id === 'fund3').items.find((x) => x.id === 'f11-pj-7').solution), 'pj-7 explains why the waterfall’s carry sits a little above 20% of the profit');

console.log(`f11 assessments: ${pass} passed, ${fail} failed`);
const n = (items) => flat(items).reduce((m, x) => ((m[x.type] = (m[x.type] ?? 0) + 1), m), {});
const k = (items) => items.reduce((m, x) => ((m[x.kind] = (m[x.kind] ?? 0) + 1), m), {});
for (const [file, items] of Object.entries(FILES)) console.log(`  ${file}: ${items.length} items`, JSON.stringify(n(items)), JSON.stringify(k(items)));
if (fail) process.exit(1);
