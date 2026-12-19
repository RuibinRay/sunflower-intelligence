// f10-assess.test.mjs — F10's assessments and applied project: every numerical answer agrees with an independent
// recomputation (plain arithmetic, discounting, a hand-run buyout and a hand least-squares fit here, not the deals
// engine or case.js's DERIVED / BID_DERIVED), the keyed options are the intended ones, each module test covers every
// lesson in its module, the project's widgets run at their limits and defaults and reproduce the stage answers, and the
// project's `verify` rows hold.
// Run: node tests/f10-assess.test.mjs
import { items as M1 } from '../assets/js/data/study/f10/assess-m1.js?v=47';
import { items as M2 } from '../assets/js/data/study/f10/assess-m2.js?v=47';
import { items as M3 } from '../assets/js/data/study/f10/assess-m3.js?v=47';
import { items as DG, route } from '../assets/js/data/study/f10/assess-diagnostic.js?v=47';
import { items as FN } from '../assets/js/data/study/f10/assess-final.js?v=47';
import PJ from '../assets/js/data/study/f10/project.js?v=47';
import { CARRICK, BRIGHTCUP_2029 as BC, BID, DERIVED } from '../assets/js/data/study/f10/case.js?v=47';

let pass = 0, fail = 0;
const ok = (cond, what) => { if (cond) pass++; else { fail++; console.error(`✗ ${what}`); } };

// ——— independent helpers
const bisect = (f, lo, hi) => { for (let i = 0; i < 200; i++) { const mid = (lo + hi) / 2; if (f(lo) * f(mid) <= 0) hi = mid; else lo = mid; } return (lo + hi) / 2; };
const mean = (a) => a.reduce((s, x) => s + x, 0) / a.length;
const median = (a) => { const s = [...a].sort((x, y) => x - y), k = s.length; return k % 2 ? s[(k - 1) / 2] : (s[k / 2 - 1] + s[k / 2]) / 2; };
// value per share with options exercised when in the money: solve p = (equity + Σ strikes of exercised) ÷ (shares + exercised)
const perShareByHand = (equity, shares, options) => {
  let p = equity / shares;
  for (let i = 0; i < 50; i++) { const ex = options.filter((o) => o.strike < p); p = (equity + ex.reduce((s, o) => s + o.n * o.strike, 0)) / (shares + ex.reduce((s, o) => s + o.n, 0)); }
  return p;
};
const tsmShares = (price, shares, options) => shares + options.reduce((s, o) => s + (o.strike < price ? o.n * (1 - o.strike / price) : 0), 0);

// ——— Brightcup, by hand from the brief's numbers
const T = 0.25, NET_DEBT = 780 - 190, OPTS = [{ n: 1.5, strike: 36 }, { n: 1.0, strike: 46 }];
const KE = 0.0483 + 1.05 * 0.055, WD = 0.3 / 1.3, WACC = (1 - WD) * KE + WD * 0.0635 * (1 - T);
const growth = [0.10, 0.09, 0.07, 0.05, 0.04], ebitM = [0.125, 0.13, 0.13, 0.13, 0.13];
const fc = []; { let prev = 1595; growth.forEach((g, i) => { const r = prev * (1 + g), ebit = ebitM[i] * r; fc.push({ r, ebit, nopat: ebit * (1 - T), fcff: ebit * (1 - T) + 0.04 * r - 0.05 * r - 0.055 * (r - prev) }); prev = r; }); }
const pvFlows = fc.reduce((s, x, i) => s + x.fcff / (1 + WACC) ** (i + 0.5), 0), dfTv = (1 + WACC) ** -4.5;
const TV_G = fc[4].fcff * 1.03 / (WACC - 0.03), EV_G = pvFlows + TV_G * dfTv;
const PS_G = perShareByHand(EV_G - NET_DEBT, 50, OPTS);
const RR = 1 - fc[4].fcff / fc[4].nopat, RONIC = 0.03 / RR;
const TV_VD = fc[4].nopat * 1.03 * (1 - 0.03 / 0.115) / (WACC - 0.03), PS_VD = perShareByHand(pvFlows + TV_VD * dfTv - NET_DEBT, 50, OPTS);
const EV_OFFER = 45.75 * tsmShares(45.75, 50, OPTS) + NET_DEBT;
// multiples: the case table's adjusted FY2028 EV/EBITDA for the nine peers other than Brightcup
const others = DERIVED.peers.rows.filter((r) => r.id !== 'brightcup');
const MED9 = median(others.map((r) => r.evEbitda));
const xs = others.map((r) => r.growth), ys = others.map((r) => r.evEbitda), mx = mean(xs), my = mean(ys);
const slope = xs.reduce((s, x, i) => s + (x - mx) * (ys[i] - my), 0) / xs.reduce((s, x) => s + (x - mx) ** 2, 0);
const FIT = my + slope * (0.087 - mx);
// synergies: savings and integration at the WACC, extra sales at 11%, all growing 2% from year 1, Gordon after year 2
const pvCost = 22 * 0.5 * 0.75 / (1 + WACC) + (22 * 1.02 * 0.75 + 22 * 1.02 ** 2 * 0.75 / (WACC - 0.02)) / (1 + WACC) ** 2;
const pvRev = (40 * 0.25 * 1.02 * 0.75 + 40 * 0.25 * 1.02 ** 2 * 0.75 / (0.11 - 0.02)) / 1.11 ** 2;
const SYN = pvCost + pvRev - 35 * 0.75 / (1 + WACC);
const STRAT = perShareByHand(EV_G - NET_DEBT + SYN - 30, 50, OPTS);
// Calder Ridge's buyout, run by hand year by year from LTM revenue 1,673 and EBITDA 268
const buyout = (ev, plan = { g: [0.095, 0.085, 0.07, 0.055, 0.045], m: [0.168, 0.175, 0.181, 0.186, 0.19], capex: 0.048 }, exit = 10.5, put = 2.5) => {
  const tl0 = 3.75 * 268, nt = 1.75 * 268;
  const eqIn = ev + 0.02 * ev + 0.025 * (tl0 + nt) + put + 25 - (tl0 + nt);
  let tl = tl0, cash = 25, rev = 1673, e = 0;
  for (let y = 0; y < 5; y++) {
    const r = rev * (1 + plan.g[y]); e = r * plan.m[y];
    const int = 0.0825 * tl + 0.0925 * nt, tax = T * Math.max(0, e - 0.04 * r - int);
    cash += e - int - tax - plan.capex * r - 0.055 * (r - rev);
    const sch = Math.min(tl, 0.01 * tl0); tl -= sch; cash -= sch;
    const sw = Math.min(tl, Math.max(0, cash - 25)); tl -= sw; cash -= sw; rev = r;
  }
  const out = exit * e - tl - nt + cash;
  return { eqIn, out, irr: (out / eqIn) ** 0.2 - 1 };
};
const evAt = (p) => p * tsmShares(p, 50, OPTS) + NET_DEBT;
const LBO = buyout(EV_OFFER), MAXP = bisect((p) => buyout(evAt(p)).irr - 0.2, 40, 50);
const standPlan = { g: growth, m: ebitM.map((m) => m + 0.04), capex: 0.05 };
ok(Math.abs(BC.ltm.ebitda - 268) < 1e-9 && Math.abs(BC.ltm.revenue - 1673) < 1e-9 && BID.offer === 45.75, 'case: LTM figures and offer as the hand model assumes');

// ——— expected answers, by item id
const carrickAvgEbit = mean(CARRICK.revenue.map((r, i) => r * CARRICK.ebitMargin[i]));
const lbIrr = bisect((r) => -300 + 120 / (1 + r) ** 2 + 650 / (1 + r) ** 5, 0, 1);
const EXPECT = {
  'f10-m1-1': (80 + 4 - 4 * 10 / 15) * 15 + 900 - 60 + 100 + 50 - 80 + 40 * 0.75,
  'f10-m1-3': 54 + 30 - 45 - 6 + 20 - 12,
  'f10-m1-5': (4.83 + 0.8 * (1 + 0.75 * 0.6) * 5.5),
  'f10-m1-6': 110 * 1.025 / (0.085 - 0.025) / 200,
  'f10-m1-8a': 3 / (1 - 144 / 160),
  'f10-m1-8b': 160 * (1 - 0.03 / 0.12) / (0.09 - 0.03),
  'f10-m1-9': 0.25 * 400 + 0.45 * 120 + 0.30 * 5,
  'f10-m1-10': (carrickAvgEbit - 30) * 0.75 / 100,
  'f10-m2-1': 900 / (60 - 16 * 0.75),
  'f10-m2-3': (7.00 + 38.86 * 0.08) * 40 - 90,
  'f10-m2-6': (9 * 112 - 300) / 50,
  'f10-m2-7': (0.3 * 600 - 0.25 * (0.3 * 600 - 80) + 9 * 40 - 5 * 8 - 120) / 25,
  'f10-m3-1': (25.5 - 20) * 40 - 0.03 * 4000,
  'f10-m3-3': 36 / (600 * 0.75) * 100,
  'f10-m3-5': ((300 / 150) * 175 - 340) / 0.75,
  'f10-m3-6': lbIrr * 100,
  'f10-m3-8': Math.min(5.5 * 80, 80 / 2.25 / 0.09),
  'f10-m3-9': 0.8 * 250 / 400 * 100,
  'f10-dg-2': 100 * 0.75 + 20 - 30 - 5,
  'f10-dg-3': 50 / (0.09 - 0.025),
  'f10-dg-5': (50 * 20 + 300 - 50) / 125,
  'f10-dg-6': (50 * 10 + 30 * 6 - 200) / 40,
  'f10-dg-7': (30 / 24 - 1) * 100,
  'f10-dg-8': ((100 + 12 - 200 * 0.05 * 0.75) / 100 - 1) * 100,
  'f10-fn-2': 2500 - 700 + 150 - 100 - 60 + 90,
  'f10-fn-3': 1000 + 0.25 * 400 - 30,
  'f10-fn-5': 1800 * 0.62 / (1800 * 0.62 + 400) * 100,
  'f10-fn-7': (20 - 2) / (50 - 2) * 100,
  'f10-fn-9': 150 * 9 - 400 - 60,
  'f10-fn-12': (2000 - 5 * 8 - 20 * 0.75 - 500) / 50,
  'f10-fn-13': perShareByHand(1200 + 300 - 30, 60, [{ n: 3, strike: 18 }]),
  'f10-fn-15': ((150 + 20 - 300 * 0.04 * 0.75) / 150 - 1) * 100,
  'f10-fn-17': 1.18 ** 6,
  'f10-fn-19': 1.2 * 0.05 + 1.4 * 0.10 + 3.3 * 0.02 + 0.6 * 0.30 + 0.999 * 1.20,
  'f10-fn-21': (0.7 * 0.10 + 0.3 * 0.06 * 0.75) * 100,
  'f10-fn-22': (0.085 - 75 / 1500) * 100,
  'f10-pj-1': WACC * 100,
  'f10-pj-2a': fc[0].fcff,
  'f10-pj-2b': fc[4].fcff,
  'f10-pj-3': PS_G,
  'f10-pj-4': RONIC * 100,
  'f10-pj-5': PS_VD,
  'f10-pj-7': EV_OFFER / 255,
  'f10-pj-8': perShareByHand(MED9 * 255 - NET_DEBT, 50, OPTS),
  'f10-pj-9': FIT,
  'f10-pj-11': SYN,
  'f10-pj-12': STRAT,
  'f10-pj-14': LBO.eqIn,
  'f10-pj-15': LBO.irr * 100,
  'f10-pj-16': MAXP,
  'f10-pj-17a': 250 * 0.01,
  'f10-pj-17b': 250 * (0.0925 - 0.0625),
};
// keyed options (mc: index; multi: indexes; classify: categories), so a reshuffle of the options can't go unnoticed
const KEYS = {
  'f10-m1-2': 0, 'f10-m1-4': 0, 'f10-m1-7': 1, 'f10-m1-11': [0, 1, 2],
  'f10-m2-2': [0, 1, 0, 1, 0, 1], 'f10-m2-4': 0, 'f10-m2-5': 0, 'f10-m2-8': 1, 'f10-m2-9': 1,
  'f10-m3-2': 0, 'f10-m3-4': 0, 'f10-m3-7': 1, 'f10-m3-10': 1, 'f10-m3-11': 1,
  'f10-dg-1': [0, 1, 1, 0, 1, 1], 'f10-dg-4': 0, 'f10-dg-9': [0, 1, 2, 3],
  'f10-fn-1': 0, 'f10-fn-4': 0, 'f10-fn-6': 2, 'f10-fn-8': 0, 'f10-fn-10': 0, 'f10-fn-14': 2, 'f10-fn-16': 1, 'f10-fn-18': 2, 'f10-fn-20': 2,
  'f10-pj-6': 1, 'f10-pj-10': 1, 'f10-pj-13': 0, 'f10-pj-18': 1,
};
const FILLS = { 'f10-fn-11': [0, 1, 2] };

// ——— walk every item (steps flattened)
const flat = (items) => items.flatMap((x) => (x.type === 'steps' ? x.steps.map((s) => ({ ...s, lesson: x.lesson })) : [x]));
const FILES = { 'assess-m1': M1, 'assess-m2': M2, 'assess-m3': M3, 'assess-diagnostic': DG, 'assess-final': FN, project: PJ.stages.flatMap((s) => s.items) };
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
    if (x.type === 'fill') ok(JSON.stringify(x.blanks.map((b) => b.answer)) === JSON.stringify(FILLS[x.id]), `${file} ${x.id}: blanks keyed as recorded`);
  }
}
ok(Object.keys(EXPECT).every((id) => seen.has(id)), 'every recomputation belongs to an item');
ok(Object.keys(KEYS).every((id) => seen.has(id)), 'every recorded key belongs to an item');

// ——— coverage and counts
const LESSONS = {
  1: ['choosing-a-valuation-approach', 'fcff-and-fcfe', 'terminal-value', 'young-cyclical-and-distressed'],
  2: ['choosing-and-adjusting-multiples', 'sum-of-the-parts'],
  3: ['mergers-and-acquisitions', 'accretion-and-dilution', 'leveraged-buyouts', 'distress-and-restructuring'],
};
for (const [m, items] of [[1, M1], [2, M2], [3, M3]]) {
  ok(items.length >= 8 && items.length <= 12, `module ${m} test has 8–12 items (${items.length})`);
  for (const l of LESSONS[m]) ok(items.some((x) => x.lesson === l), `module ${m} test covers ${l}`);
  ok(items.every((x) => LESSONS[m].includes(x.lesson)), `module ${m} test uses only its own lessons`);
  const kinds = items.reduce((a, x) => ((a[x.kind] = (a[x.kind] ?? 0) + 1), a), {});
  ok(['conceptual', 'numerical', 'applied'].every((k) => (kinds[k] ?? 0) >= 2), `module ${m} test mixes the three kinds ${JSON.stringify(kinds)}`);
}
ok(DG.length >= 8 && DG.length <= 12, `diagnostic has 8–12 items (${DG.length})`);
ok([1, 2, 3].every((m) => DG.some((x) => LESSONS[m].includes(x.lesson))), 'diagnostic spans all three modules');
ok(route.length === 2 && route[0].module === 2 && route[1].module === 3, 'diagnostic routes to modules 2 and 3');
ok(FN.length >= 20 && FN.length <= 25, `final has 20–25 items (${FN.length})`);
ok(Object.values(LESSONS).flat().every((l) => FN.some((x) => x.lesson === l)), 'final covers every lesson');
for (const [file, items] of Object.entries(FILES)) ok(items.every((x) => x.type !== 'short' || file === 'project'), `${file}: no short answers outside the project`);
const memo = PJ.stages.find((s) => s.id === 'memo').items.find((x) => x.type === 'short');
ok(memo && memo.rubric.length >= 4 && /go-shop/.test(memo.model) && /45,750/.test(memo.model), 'project memo: rubric and a model answer naming the go-shop and Hollis’s proceeds');

// ——— project: verify rows, widgets at their limits and defaults
for (const [what, value, shown, tol] of PJ.verify()) ok(Math.abs(value - shown) <= tol, `project verify: ${what} = ${value} (shown ${shown})`);
for (const st of PJ.stages) {
  if (!st.tool) continue;
  const w = st.tool.widget;
  for (const k of ['min', 'max', 'value']) {
    const v = Object.fromEntries(w.inputs.map((i) => [i.id, i[k]]));
    let r = null;
    try { r = w.compute(v); } catch (e) { r = null; }
    ok(r && r.headline && !/NaN|undefined|Infinity|null/.test(JSON.stringify(r)), `project tool ${st.id}: runs at ${k}`);
  }
  for (const i of w.inputs) ok(Math.abs(((i.value - i.min) / i.step) - Math.round((i.value - i.min) / i.step)) < 1e-9, `project tool ${st.id}: ${i.id} default on the step grid`);
}
// the tools reproduce the stage answers at the settings the questions name
const toolOf = (id) => PJ.stages.find((s) => s.id === id).tool.widget;
const d2 = (x) => `$${x.toFixed(2)}`;
ok(toolOf('standalone').compute({ bp: 0, g: 3, driver: 0, ronic: 11.5 }).headline.value === d2(PS_G), 'standalone tool shows the Gordon value per share');
ok(toolOf('standalone').compute({ bp: 0, g: 3, driver: 1, ronic: 11.5 }).headline.value === d2(PS_VD), 'standalone tool shows the value-driver value per share at 11.5%');
ok(toolOf('multiples').compute({ m: 10.4, ltm: 0 }).headline.value === d2(perShareByHand(10.4 * 255 - NET_DEBT, 50, OPTS)), 'multiples tool prices Brightcup at 10.4× FY2028 EBITDA');
ok(toolOf('strategic').compute({ cost: 22, rev: 40, rate: 11, integ: 35, base: 0 }).headline.value === d2(STRAT), 'strategic tool shows the strategic buyer’s ceiling at the case’s estimates');
const calder = toolOf('calder').compute({ price: 45.75, exit: 10.5, plan: 0, put: 1 });
ok(calder.headline.value === `${(LBO.irr * 100).toFixed(2)}%`, 'Calder tool shows the IRR at the offer');
ok(calder.rows.some(([k, v]) => /Highest price/.test(k) && v === d2(MAXP)), 'Calder tool shows the walk-away price for 20%');
// figures quoted in the memo stage’s model answer, recomputed here
const IRR_STAND = buyout(EV_OFFER, standPlan).irr;
ok(Math.abs(IRR_STAND - PJ.verify().find((r) => r[0] === 'Calder: IRR on the standalone forecast')[1]) < 1e-9, 'IRR on the standalone forecast recomputed by hand');
ok(Math.abs(bisect((p) => buyout(evAt(p), undefined, 10.5, 0).irr - 0.2, 40, 50) - PJ.verify().find((r) => r[0] === 'Calder: highest price for 20% without the put')[1]) < 1e-6, 'walk-away price without the put recomputed by hand');
ok(MAXP < 45.75 && STRAT > 45.75 && PS_VD < 41.2 && PS_G > 41.2, 'the story holds: Calder is past its 20% price, a strategic buyer could pay more, the standalone range straddles $41.20');

// ——— review fixes (December 2026): wording and conventions a student needs, and figures quoted in option text
const byId = (items, id) => flat(items).find((x) => x.id === id) ?? items.find((x) => x.id === id);
const pjItem = (id) => byId(PJ.stages.flatMap((s) => s.items), id);
const strip = (h) => String(h).replace(/<[^>]+>/g, '');
const fn15 = byId(FN, 'f10-fn-15');
ok(/Swale’s EPS/.test(fn15.prompt) && !/Tarn/.test(fn15.prompt + fn15.solution), 'fn-15 asks about Swale Brewing, the company it describes');
const fn19 = byId(FN, 'f10-fn-19'), zOne = 1.2 * 0.05 + 1.4 * 0.10 + 3.3 * 0.02 + 0.6 * 0.30 + 1.0 * 1.20;
ok(Math.abs(Math.round(zOne * 100) / 100 - fn19.answer) <= fn19.tol && Math.abs(1.67 - fn19.answer) > fn19.tol, 'fn-19 accepts 1.65 (last coefficient rounded to 1.0) and still rejects the unweighted 1.67');
ok(/1\.6448/.test(fn19.solution), 'fn-19 solution shows Z to four decimals, so its 2-decimal answer is not ambiguous');
ok(!/food company’s cost of equity/.test(JSON.stringify(byId(M3, 'f10-m3-7').feedback)), 'm3-7 feedback does not bring in a food company the prompt never mentions');
const m24 = byId(M2, 'f10-m2-4');
ok(!/Saltmarsh|Fernhill|Graniteview/.test(m24.prompt), 'm2-4 is a new scenario, not the lesson’s own residual example');
ok(/listed food company/.test(byId(FN, 'f10-fn-10').prompt) && /check the shares’ price/.test(byId(FN, 'f10-fn-10').prompt), 'fn-10 gives the trust a reason to use multiples rather than the share price itself');
const f2t = (x) => x.toFixed(2);
const pj10 = pjItem('f10-pj-10');
ok(pj10.options[0].includes(`${f2t(DERIVED.deal.evEbitdaAtOffer)}×`) && pj10.options[2].includes(`${f2t(MED9)}×`) && /offered/.test(pj10.options[0]), 'pj-10 options quote Harbour Street’s FY2028 multiple and the nine-peer median as computed');
ok(Math.abs(DERIVED.lbo.entryMultipleFy2028 - 11.25) < 0.005 && Math.abs(DERIVED.lbo.entryMultiple - 10.84) < 0.005 && /11\.25× FY2028 \(10\.84× LTM\)/.test(pj10.prompt), 'pj-10 quotes Ironbridge at 11.25× FY2028 and 10.84× LTM');
const pj18 = pjItem('f10-pj-18');
ok(pj18.options[pj18.answer].includes(d2(MAXP)) && /capital spending 5% of revenue rather than 4\.8%/.test(pj18.prompt), 'pj-18 key names the walk-away price and the prompt says the capital spending changes too');
ok(/original term loan/.test(pjItem('f10-pj-15').prompt) && /original amount/.test(toolOf('calder').intro), 'the buyout’s amortisation is 1% of the original term loan, as the engine and the hand run apply it');
const calderHtml = PJ.stages.find((s) => s.id === 'calder').html;
ok(/LTM revenue \$1,673 million/.test(calderHtml) && /can’t be called before 2034/.test(calderHtml), 'the buyout stage gives the LTM revenue the plan grows from and why the notes are put');
ok(/in the money at the value per share you find/.test(pjItem('f10-pj-3').prompt), 'pj-3 says how to count the options');
ok(!/\d+\.\d\d cents/.test(strip(pjItem('f10-pj-16').solution + pjItem('f10-pj-17').solution)), 'no cents quoted to hundredths');
ok(/fiduciary out/.test(PJ.stages.find((s) => s.id === 'memo').html), 'memo stage: the no-shop is described with its usual fiduciary out');
ok(/48,200/.test(memo.model) && !/48,224/.test(memo.model), 'memo model: Hollis’s figure at the strategic ceiling is rounded and named as the ceiling');
const dg7 = byId(DG, 'f10-dg-7');
ok(/0\.75 of its own shares/.test(dg7.prompt) && dg7.wrong.some((w) => Math.abs(w.value - (40 / 24 - 1) * 100) < 0.05), 'dg-7 is a share offer (a new angle on the lesson’s cash-premium exercise), with feedback for using a whole bidder share');
ok(!/hurdle/i.test(JSON.stringify(PJ.stages.map((s) => [s.html, s.items.map((x) => [x.prompt, x.solution, x.options, x.feedback])])) + toolOf('calder').compute({ price: 45.75, exit: 10.5, plan: 0, put: 1 }).note), 'the project calls Calder Ridge’s 20% a target IRR, not a hurdle or cost of capital');
// the two points the writer flagged: the case's ten-company median includes Brightcup, and BID_DERIVED.evEbitdaAtOffer is on LTM
ok(Math.abs(MED9 - PJ.verify().find((r) => r[0] === 'multiples: nine peers’ median')[1]) < 1e-12 && pjItem('f10-pj-8').wrong.some((w) => /includes Brightcup/.test(w.say)), 'the project leaves Brightcup out of its own peer median and explains the ten-company slip');
ok(pjItem('f10-pj-7').wrong.some((w) => /LTM/.test(w.say) && Math.abs(w.value - EV_OFFER / 268) < 0.01), 'the project’s FY2028 offer multiple is kept apart from the LTM figure');

console.log(`f10 assessments: ${pass} passed, ${fail} failed`);
const n = (items) => flat(items).reduce((m, x) => ((m[x.type] = (m[x.type] ?? 0) + 1), m), {});
for (const [file, items] of Object.entries(FILES)) console.log(`  ${file}: ${items.length} items`, JSON.stringify(n(items)));
if (fail) process.exit(1);
