// f12-m2.test.mjs — F12 module 2 (Product costing and decisions): every claim the three lessons make about the case
// holds, the engine does what the lessons say, and the widgets reproduce the lessons' figures at their defaults and stay
// finite at their extremes.
// Run: node tests/f12-m2.test.mjs
import * as C from '../assets/js/data/study/f12/case.js';
import * as M from '../assets/js/core/managerial.js';
import JP, { MARCH, Q4 } from '../assets/js/data/study/f12/job-and-process-costing.js';
import AB from '../assets/js/data/study/f12/activity-based-costing.js';
import RD from '../assets/js/data/study/f12/relevant-costs-for-decisions.js';
import * as JPX from '../assets/js/data/study/f12/job-and-process-costing.ex.js';
import * as ABX from '../assets/js/data/study/f12/activity-based-costing.ex.js';
import * as RDX from '../assets/js/data/study/f12/relevant-costs-for-decisions.ex.js';
import { readdirSync, existsSync } from 'node:fs';

let pass = 0, fail = 0;
const ok = (cond, what) => { if (cond) pass++; else { fail++; console.error(`✗ ${what}`); } };
const near = (a, b, tol = 1e-6) => Math.abs(a - b) <= tol;
const defaults = (w) => Object.fromEntries(w.inputs.map((i) => [i.id, i.value]));
const run = (w, over = {}) => w.compute({ ...defaults(w), ...over });
const text = (L) => JSON.stringify(L);
const finite = (o) => { const bad = []; const walk = (x) => { if (typeof x === 'number' && !Number.isFinite(x)) bad.push(x); else if (typeof x === 'string' && /NaN|Infinity|undefined/.test(x)) bad.push(x); else if (x && typeof x === 'object') Object.values(x).forEach(walk); }; walk(o); return bad.length === 0; };
const D = C.DERIVED, K = D.kitchen;

// ---------------------------------------------------------------- lesson 1: job and process costing
ok(K.rate === 15 && near(C.KITCHEN_2030.catering.overheadBudget / C.KITCHEN_2030.catering.labourHoursBudget, 15, 1e-12), 'kitchen overhead rate $15 a labour hour');
ok(D.kitchen.jobs.map((j) => j.cost.total).join() === '2806,1818,761', 'job costs $2,806, $1,818 and $761');
ok(K.underOver.amount === -900 && K.underOver.status === 'over-applied', 'catering overhead over-applied by $900');
const pr = M.disposeUnderOver({ amount: -900, balances: { wip: 18 * 15, cogs: 2_520 * 15 - 18 * 15 }, method: 'prorate' });
ok(near(pr.adjustments.wip, -6.43, 0.005) && near(pr.adjustments.cogs, -893.57, 0.005) && near(pr.adjustments.wip + pr.adjustments.cogs, -900, 1e-9), 'proration: −$6.43 to J-312, −$893.57 to cost of services');
ok(/−\$6\.43/.test(text(JP)) && /−\$893\.57/.test(text(JP)), 'J-312 takes −$6.43 and cost of services −$893.57');
ok(Object.values(MARCH.green).reduce((s, x) => s + x, 0) === 560 && MARCH.scorchedGreen === C.ACTUAL_2030.scorched.greenKg && MARCH.loss === C.GREEN.roastLoss, 'March: 560 kg of green, the case’s scorched lot and roast loss');
ok(C.ACTUAL_2030.scorched.month === '2030-03', 'the scorched batches were in March 2030');
ok(near(Q4.opening, 2 / 13 * C.BUDGET_2030.phasing[0] * D.budget.kg, 1e-9) && near(Q4.opening, 169.23, 0.005), 'Q4 opening stock 169.23 kg, two weeks of Q1 budget sales');
const prod = Q4.months.reduce((s, m) => s + m[1], 0), sold = Q4.months.reduce((s, m) => s + m[2], 0);
ok(prod === sold && sold === C.ACTUAL_2030.quarters[3], 'Q4 production equals sales, 1,570 kg, the case’s Q4 actual');
// absorption against variable, month by month
const vman = 15.94, price = 34.28, vsell = 1.25;
let open = Q4.opening; const diffs = [];
for (const [, p, s] of Q4.months) { const r = M.absorptionVsVariable({ units: { produced: p, sold: s, opening: open }, price, variable: vman, fixedManufacturing: 5_250, fixedSelling: 125, variableSelling: vsell, rate: D.foh.rate }); diffs.push(r.absorption.operatingIncome - r.variable.operatingIncome); ok(near(r.reconciliation.difference, (p - s) * D.foh.rate, 1e-6), `reconciliation: difference = stock change × $12.60 (${p}/${s})`); open = r.units.closing; }
ok(near(diffs[0], 378, 1e-6) && near(diffs[1], 756, 1e-6) && near(diffs[2], -1_134, 1e-6) && near(diffs.reduce((a, b) => a + b, 0), 0, 1e-6), 'monthly differences +378, +756, −1,134, net nil');
ok(near(D.foh.rate, 12.6, 1e-12) && near(D.foh.total / 12, 5_250, 1e-9), 'fixed overhead $5,250 a month at $12.60 a kg');
ok(/10,706\.30/.test(text(JP)), 'quarter income $10,706.30 under both methods');
const jpa = run(JPX.widgets['jp-absorption']);
ok(jpa.headline.value === '$3,745.00 | $4,879.00', 'jp-absorption default: December $3,745 absorption, $4,879 variable');
ok(jpa.rows.some((r) => /over-absorbed/.test(r[0]) && r[1] === '−$1,176.00'), 'jp-absorption shows December’s $1,176 over-absorbed with a minus sign');
const jpp = run(JPX.widgets['jp-packing']);
ok(jpp.headline.value === '$11,748.46 | $11,738.35', 'jp-packing default: weighted average $11,748.46, FIFO $11,738.35');
ok(jpp.rows.some((r) => r[1] === '416 | 404') && jpp.rows.some((r) => r[1] === '$2,105.41 | $2,115.52'), 'jp-packing equivalent units and closing WIP match the lesson');
ok(/10,883\.07/.test(text(JP)) && /1,305\.97/.test(text(JP)), 'Roasting transfers $10,883.07; abnormal loss $1,305.97');

// ---------------------------------------------------------------- lesson 2: activity-based costing
const hb = D.abc.skus['HB-250g'];
ok(near(hb.ratioTraditional, 0.246, 0.0005) && near(hb.ratioAbc, 0.115, 0.0005), 'House Blend 250 g: 24.6% on the per-kg rate, 11.5% on ABC');
ok(near(hb.traditional, 13_220.63, 0.005) && near(hb.abc, 17_161.26, 0.005), 'House Blend 250 g overhead $13,220.63 against $17,161.26');
ok(near(D.abc.pools.reduce((s, p) => s + p.cost, 0), 120_552, 1e-6), 'activity pools total $120,552');
ok(near(D.abc.tdabc.unusedCost, 10_869.23, 0.005) && near(D.abc.tdabc.utilisation, 0.547, 0.0005), 'time-driven ABC: $10,869.23 unused, 54.7% utilisation');
const W = D.wholesaleAccounts;
ok(near(W.peakShare, 1.008, 0.0005) && W.losers.join() === 'Wharf Street Gym,Fernleaf Bakery' && near(W.total, 26_562.75, 0.005), 'whale curve: peak 100.8%, two losers, $26,562.75 total');
ok(near(W.lossTotal, -224.30, 0.005) || near(W.lossTotal, 224.30, 0.005), 'the two losers lose $224.30');
ok(run(ABX.widgets['ab-skus']).headline.value === '24.6% | 11.5%', 'ab-skus default reproduces 24.6% | 11.5%');
ok(run(ABX.widgets['ab-tdabc']).headline.value === '$10,869.23' && run(ABX.widgets['ab-tdabc']).rows.some((r) => r[1] === '34,140 | 62,400'), 'ab-tdabc default reproduces $10,869.23 and 34,140 minutes');
ok(/shortfall/i.test(run(ABX.widgets['ab-tdabc'], { orders: 15_000, lines: 3, practical: 60 }).headline.label), 'ab-tdabc reports a shortfall when demand exceeds practical capacity');
const wh = run(ABX.widgets['ab-whale']);
ok(wh.headline.value === '100.8%' && /Wharf Street Gym, Fernleaf Bakery/.test(wh.rows[1][1]), 'ab-whale default reproduces the case');
ok(/none/.test(run(ABX.widgets['ab-whale'], { perOrder: 0, perDelivery: 0, perVisit: 0 }).rows[1][1]), 'ab-whale: no cost to serve, no losers');
ok(M.COST_HIERARCHY.length === 5, 'five levels in the cost hierarchy');

// ---------------------------------------------------------------- lesson 3: relevant costs for decisions
ok(K.q1to3.decision === 'make' && K.q4.decision === 'buy' && near(K.q4Opportunity, 6_380, 1e-6), 'pastries: make in Q1–Q3, buy in Q4 (opportunity cost $6,380)');
ok(near(K.fullCostPerPastry, 1.17, 1e-12) && K.fullCostPerPastry > C.KITCHEN_2030.pastries.larderLane && K.q1to3.decision === 'make', 'full cost $1.17 beats Larder Lane’s $1.05, yet making wins');
ok(near(D.specialOrder.gain, 5_167.26, 0.005) && near(D.specialOrder.minimumPrice, 17.3879, 1e-4) && D.specialOrder.accept, 'Cove: accept, gain $5,167.26, floor $17.39');
ok(D.budget.kg + C.SPECIAL_ORDER.kg <= C.ROASTERY.practicalKg, 'Cove’s order fits in the roaster’s spare capacity');
ok(D.decaf.decision === 'make' && near(D.decaf.advantage, 1_444.56, 0.005), 'decaf: roast it, $1,444.56 better');
const su = D.dropSumatra;
ok(near(su.fullyAllocated, -1_675.5, 1e-6) && near(su.decision.change, -9_568.5, 1e-6) && !su.decision.drop, 'Sumatra: −$1,675.50 after allocations, but dropping costs $9,568.50');
const plan = D.q4Packing.plan;
ok(plan.ranking.at(-1) === 'Gift box' && plan.ranking[0] === 'House Blend 1 kg' && near(plan.contribution, 30_437.61, 0.005) && near(plan.unused, 0, 1e-9), 'Q4: House Blend 1 kg first, gift boxes last, $30,437.61');
const giftItem = D.q4Packing.items.find((i) => i.name === 'Gift box');
ok(giftItem.cm === Math.max(...D.q4Packing.items.map((i) => i.cm)) && giftItem.cm / giftItem.use === Math.min(...D.q4Packing.items.map((i) => i.cm / i.use)), 'gift boxes earn the most a unit and the least a packing hour');
ok(near(Math.min(500, 150 / 0.3) * giftItem.cm, 18_933.5, 1e-6) && 18_933.5 < plan.contribution, 'packing gift boxes first earns only $18,933.50');
const rs = RDX.widgets['rd-special'];
ok(run(rs).headline.value === '$5,167.26', 'rd-special default reproduces $5,167.26');
const q4 = run(rs, { q4Share: 100 });
ok(q4.headline.value === '$1,380.56' && q4.rows.some((r) => r[1] === '$23.70 a kg'), 'rd-special packed in Q4: gain $1,380.56, floor $23.70 (the challenging example)');
ok(/Loss/.test(run(rs, { price: 16 }).headline.label), 'rd-special: at $16 a kg the order loses money');
const rm = RDX.widgets['rd-mix'];
ok(run(rm).headline.value === '$30,437.61', 'rd-mix default reproduces $30,437.61');
ok(/Every item/.test(run(rm, { hours: 250 }).note), 'rd-mix: with 250 hours demand, not packing, binds');
ok(run(rm, { giftPrice: 80 }).rows[0][1].endsWith('Gift box') && (giftItem.cm + 80 - C.PRICES_2030.giftBox) / giftItem.use < 10.300525 / 0.04, 'rd-mix: even at $80 gift boxes stay last ($180 an hour against $257.51)');

// ---------------------------------------------------------------- every widget stays finite at its extremes
for (const [name, X] of [['jp', JPX], ['ab', ABX], ['rd', RDX]])
  for (const [id, w] of Object.entries(X.widgets)) {
    const combos = w.inputs.reduce((acc, i) => acc.flatMap((o) => [{ ...o, [i.id]: i.min }, { ...o, [i.id]: i.max }]), [{}]);
    ok([defaults(w), ...combos].every((v) => { const r = w.compute(v); return r.error || (finite(r) && r.chart.series.length <= 3 && r.chart.series.every((s) => s.values.length === r.chart.x.values.length)); }), `${name} ${id}: finite at defaults and every extreme`);
  }

// ---------------------------------------------------------------- the lessons' text and rules
const all = [JP, AB, RD], ex = [JPX, ABX, RDX];
ok(!/Brightwater|BRIGHTWATER|PROJECT_DERIVED|Mateo/.test(text(all) + text(ex.map((x) => [x.guided, x.independent, x.check]))), 'no project material in the lessons or exercises');
ok(all.every((L) => L.status === 'reviewed' && L.case === 'lantern'), 'all three lessons are reviewed, on the Lantern case');
ok(all.every((L) => L.examples.length === 3 && L.examples.every((e) => e.fictional)), 'three fictional examples each');
ok(all.every((L) => L.references.length >= 2 && L.references.length <= 6 && L.references.every((r) => ['2026-12-19', '2026-12-22'].includes(r.checked))), '2–6 references each, every one opened');
ok(!/\\(frac|text|times)/.test(text(ex.map((x) => [x.guided, x.independent, x.check]))), 'no TeX in the exercises');
for (const [name, X] of [['jp', JPX], ['ab', ABX], ['rd', RDX]]) {
  const mcs = [...X.guided, ...X.independent, ...X.check].flatMap((i) => [i, ...(i.steps || [])]).filter((i) => i.type === 'mc');
  const longest = mcs.filter((i) => i.options[i.answer].length === Math.max(...i.options.map((o) => o.length))).length;
  ok(longest * 3 <= mcs.length, `${name}: the key is the longest option in ${longest} of ${mcs.length} multiple-choice items`);
  ok(mcs.every((i) => !i.options.some((o) => /all of the above/i.test(o))), `${name}: no “all of the above”`);
  ok(['conceptual', 'numerical', 'applied'].every((k) => X.check.some((i) => i.kind === k)), `${name}: the knowledge check has conceptual, numerical and applied items`);
}

// glossary: no term defined twice in F12; terms from earlier courses copied word for word
const study = new URL('../assets/js/data/study/', import.meta.url);
const lessonsOf = async (dir) => Promise.all(readdirSync(new URL(`${dir}/`, study)).filter((f) => f.endsWith('.js') && !f.endsWith('.ex.js') && !/^(case|data|assess|project)/.test(f)).map((f) => import(new URL(`${dir}/${f}`, study)).then((m) => m.default).catch(() => null)));
const f12 = (await lessonsOf('f12')).filter(Boolean);
const terms = f12.flatMap((L) => (L.glossary || []).map((g) => g.term.toLowerCase()));
ok(terms.length === new Set(terms).size, `no F12 glossary term is defined twice (${terms.filter((t, i) => terms.indexOf(t) !== i).join(', ') || 'none'})`);
const earlier = {};
for (const dir of ['f00', 'f01', 'f02', 'f03', 'f04', 'f05', 'f06', 'f07', 'f08', 'f09', 'f10', 'f11'].filter((d) => existsSync(new URL(`${d}/`, study))))
  for (const L of (await lessonsOf(dir)).filter(Boolean)) for (const g of L.glossary || []) earlier[g.term.toLowerCase()] = g.def;
for (const L of all) for (const g of L.glossary) if (earlier[g.term.toLowerCase()]) ok(earlier[g.term.toLowerCase()] === g.def, `${L.slug}: ${g.term} copied word for word from an earlier course`);

// ---------------------------------------------------------------- points corrected at review
const all0 = [JP, AB, RD];
const items = (X) => [...X.guided, ...X.independent, ...X.check].flatMap((i) => [i, ...(i.steps || [])]);
const item = (X, id) => items(X).find((i) => i.id === id);
ok(/if a bonus is ever tied to the roastery’s profit, it must be the variable-costing profit/.test(text(JP)), 'jp: the bonus is a condition, consistent with the controllable cost report in module 4');
ok(/no separate account for abnormal losses/.test(text(JP)) && /not a cost of the coffee sold/.test(text(JP)), 'jp: says why the abnormal loss is debited to Cost of Goods Sold');
ok(near(M.equivalentUnits({ started: 560, normalLoss: 89.6, abnormalLoss: 50.4, costs: { materials: 5_630, conversion: 6_559.04 } }).costPerUnit, 12_189.04 / 470.4, 1e-9), 'March: the scorched kg are costed like good ones, so they do not raise the cost per good kg');
ok(Q4.opening < 2 / 13 * C.ACTUAL_2030.quarters[3], 'Q4 opening stock is less than two weeks of Q4 sales');
ok(item(JPX, 'f12-jp-k2').wrong[1].value === 500 * 0.3 + 5_500 + 800 * 0.25, 'jp-k2: the slip of using 30% gives 5,850');
ok(item(RDX, 'f12-rd-i2').wrong[0].value === 300 * 12 + Math.floor((100 - 300 * 0.2) / 0.03 + 1e-9) * 3 + 1, 'rd-i2: cakes first gives $7,600 (1,333⅓ loaves)');
ok(/Nothing is left/.test(run(JPX.widgets['jp-packing'], { closingKg: 0, febCost: 30 }).note) && (() => { const [a, b] = run(JPX.widgets['jp-packing'], { closingKg: 0, febCost: 30 }).headline.value.split(' | '); return a === b; })(), 'jp-packing: with no closing work in process the methods agree at any February cost');
ok(run(JPX.widgets['jp-absorption'], { sold: 300 }).headline.value === '$2,398.00 | −$248.00', 'jp-absorption: a loss shows a real minus sign');
ok(run(rs, { price: 16 }).headline.value === '$832.74', 'rd-special: a loss is not shown as a negative loss');
ok(near(giftItem.assembly, 0.18 * 31, 1e-9) && near(giftItem.cm, 64 - 16.053 - 4.5 - 5.58, 1e-9), 'gift box: $37.87 after $5.58 of assembly');
ok(/private-label order never came/.test(text(RD)) && !C.ACTUAL_2030.lines.some((l) => l.price === C.SPECIAL_ORDER.price) && C.ACTUAL_2030.cove.price === 28.5, 'rd: says what became of Cove’s private label, in line with the actuals');
ok(/one of the three origins in the shop’s gift box/.test(text(RD)), 'rd: notes that dropping Sumatra also affects the gift box');
ok(!/\b(he|she|his|her|hers|him)\b/i.test(text(all0) + text([JPX, ABX, RDX].map((x) => [x.guided, x.independent, x.check]))), 'no gendered pronouns');
ok(/a third more/.test(run(ABX.widgets['ab-skus'], { halfShare: 75 }).note), 'ab-skus: the note fits three-quarter batches');
ok(run(ABX.widgets['ab-whale'], { perOrder: 0, perDelivery: 0, perVisit: 0 }).rows[2][1] === '$0.00', 'ab-whale: no losers, losses $0.00');
const [an, li] = ['The Anchor Room', 'Linden Row Offices'].map((n) => W.rows.find((r) => r.name === n)), [anIn, liIn] = [an, li].map((r) => C.WHOLESALE_ACCOUNTS.find((a) => a.name === r.name));
ok(an.revenue > li.revenue && an.profit < li.profit && ['orders', 'deliveries', 'visits'].every((k) => liIn[k] * 2 === anIn[k]), 'Linden Row: less revenue than The Anchor Room, half the service, more profit');
for (const [name, X] of [['jp', JPX], ['ab', ABX], ['rd', RDX]])
  ok(items(X).filter((i) => i.type === 'num').every((i) => (i.wrong || []).every((w) => Math.abs(w.value - i.answer) > (i.tol ?? 0.005))), `${name}: no “wrong” value would be marked right`);

// ---------------------------------------------------------------- every exercise's answer agrees with its check; every check holds
for (const [name, X] of [['jp', JPX], ['ab', ABX], ['rd', RDX]])
  for (const it of [...X.guided, ...X.independent, ...X.check])
    for (const x of it.type === 'steps' ? it.steps : [it]) if (x.check) ok(Math.abs(x.check() - x.answer) <= (x.tol ?? 0.005), `${name} ${x.id}: answer agrees with check`);
for (const L of all) ok(L.checks.every((c) => Math.abs(c.value - c.shown) <= (c.tol ?? 0.005) + 1e-12), `${L.slug}: every shown figure matches its recomputation`);

console.log(fail ? `${fail} failed, ${pass} passed` : `${pass}/${pass} F12 module 2 checks passed`);
process.exit(fail ? 1 : 0);
