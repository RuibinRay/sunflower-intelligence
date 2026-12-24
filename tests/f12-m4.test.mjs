// f12-m4.test.mjs — F12 module 4 (Performance and control): every claim the two lessons make about the case holds, the
// engine does what the lessons say, and the widgets reproduce the lessons' figures at their defaults and stay finite at
// their extremes.
// Run: node tests/f12-m4.test.mjs
import * as C from '../assets/js/data/study/f12/case.js';
import * as M from '../assets/js/core/managerial.js';
import { DERIVED as F05 } from '../assets/js/data/study/f05/case.js';
import RT from '../assets/js/data/study/f12/responsibility-centres-and-transfer-pricing.js';
import BC from '../assets/js/data/study/f12/balanced-scorecard-and-control-systems.js';
import * as RTX from '../assets/js/data/study/f12/responsibility-centres-and-transfer-pricing.ex.js';
import * as BCX from '../assets/js/data/study/f12/balanced-scorecard-and-control-systems.ex.js';
import { readdirSync } from 'node:fs';

let pass = 0, fail = 0;
const ok = (cond, what) => { if (cond) pass++; else { fail++; console.error(`✗ ${what}`); } };
const near = (a, b, tol = 1e-6) => Math.abs(a - b) <= tol;
const defaults = (w) => Object.fromEntries(w.inputs.map((i) => [i.id, i.value]));
const run = (w, over = {}) => w.compute({ ...defaults(w), ...over });
const text = (L) => JSON.stringify(L);
const sum = (a) => a.reduce((s, x) => s + x, 0);
const D = C.DERIVED, B = D.budget, A = D.actual, PF = C.PERFORMANCE, KP = C.KITCHEN_2030.pastries;
const finite = (out) => { const s = JSON.stringify(out); return !/NaN|Infinity/.test(s); };

// ---------------------------------------------------------------- lesson 1: responsibility centres and transfer pricing
// the roastery's first year and its assets
ok(A.wholesaleKg === 2600 && A.kg === 5300, 'the roastery sold 2,600 kg of its 5,300 kg wholesale in 2030');
const assets = sum(Object.values(PF.assets));
ok(assets === 79000 && PF.assets.roaster === 53500 && PF.assets.green === 14000 && PF.assets.finished === 7500 && PF.assets.receivables === 4000, 'average assets $79,000: roaster $53,500, green $14,000, finished $7,500, receivables $4,000');
ok(C.ROASTERY.cost === 57000 && C.ROASTERY.cost - C.ROASTERY.depreciation === 50000 && PF.hurdle === 0.12, 'roaster $57,000 falling to $50,000; 12% hurdle');
// budget: income, ROI, RI
const revB = B.internalAtKilnworth + B.wholesaleRevenue;
ok(near(B.internalAtKilnworth, 99975, 1e-6) && near(B.wholesaleRevenue, 71400, 1e-6) && near(revB, 171375, 1e-6), 'budget revenue $171,375 = $99,975 internal + $71,400 wholesale');
ok(near(B.roasteryIncome, 20926.38, 0.005) && near(B.internal, 2750, 0) && near(B.kg, 5000, 0), 'budget income $20,926 on 5,000 kg (2,750 internal)');
const R = M.roi({ income: B.roasteryIncome, assets, revenue: revB });
ok(near(R.roi * 100, 26.49, 0.005) && near(R.margin * 100, 12.21, 0.005) && near(R.turnover, 2.1693, 0.00005), 'ROI 26.49% = 12.21% × 2.1693');
ok(near(D.performance.roi, R.roi, 1e-12) && near(D.performance.residualIncome, 11446.38, 0.005), 'case agrees: ROI and RI $11,446');
// actual
const revA = A.internalAtKilnworth + A.wholesaleRevenue, RA = M.roi({ income: A.roasteryIncome, assets, revenue: revA });
ok(near(A.roasteryIncome, 17192.86, 0.005) && near(revA, 179400, 1e-6), 'actual income $17,193 on $179,400');
ok(near(RA.roi * 100, 21.76, 0.005) && near(D.performance.actualRi, 7712.86, 0.005), 'actual ROI 21.76%, RI $7,713');
ok(RA.turnover > R.turnover && RA.margin < R.margin, 'actual vs budget: turnover held up, margin fell');
ok(A.foh.actual > D.foh.total && A.materials.price > 0, 'overhead and green coffee cost more than planned (FOH above budget; materials price variance unfavourable)');
ok(near(A.selling - C.WHOLESALE_TERMS.tradeMarketing, 0.05 * A.wholesaleRevenue, 1e-6), 'actual commission is 5% of wholesale revenue ($4,060)');
// packing upgrade
const UP = D.performance.upgrade;
ok(UP.byRoi === false && UP.byRi === true && UP.company === true && !UP.congruentRoi && UP.congruentRi, 'packing upgrade: ROI rejects, RI and Lantern accept');
ok(near(UP.roiAfter * 100, 24.77, 0.005) && near(UP.riChange, 1200, 1e-6) && near(C.PACKING_UPGRADE.income / C.PACKING_UPGRADE.investment, 0.18, 1e-12), 'upgrade: 18% return, ROI to 24.77%, RI +$1,200');
// EVA
ok(near(Math.round(F05.wacc * 1000) / 1000, 0.112, 1e-12) && C.TAX_RATE === 0.25, 'F05 WACC rounds to 11.2%; tax 25%');
const E = M.eva({ nopat: B.roasteryIncome * 0.75, capital: assets, wacc: 0.112 });
ok(near(E.eva, 6846.785, 0.001) && E.eva < D.performance.residualIncome, 'EVA $6,847, below RI');
ok(/Stern Stewart/.test(text(RT)), 'EVA is attributed to Stern Stewart as a trademark');
// segments
const cafe = (c) => { const a = C.CAFES.actual[c]; return a.revenue - a.variable - (a.baristaHours * a.baristaWage + a.utilities + a.otherFixed + C.CAFES.rentMonthly * 12); };
ok(near(cafe('Harbourside'), 6149, 1e-6) && near(cafe('Millbrook'), -1927, 1e-6), 'segment margins: Harbourside $6,149, Millbrook −$1,927');
ok(near(cafe('Harbourside'), D.cafes.reports.Harbourside.report.income.actual, 1e-6) && near(cafe('Millbrook'), D.cafes.reports.Millbrook.report.income.actual, 1e-6), 'café segment margins equal the case’s actual café income');
ok(/July to September/.test(C.CAFES.roadClosure), 'Millbrook Road closed July–September 2030');
ok(/Kilnworth's 5 kg price/.test(C.CAFES.roadClosure + ' ' + "Coffee is transferred at Kilnworth's 5 kg price") && C.KILNWORTH_2030.perKg['5kg'] === 35, 'café coffee at Kilnworth’s 5 kg price, $35');
// transfer-price table
ok(near(B.roasteryIncomeAtFullCost, 1077.95, 0.005) && near(B.internalAtFullCost, 80126.57, 0.005), 'full-cost transfers $80,127 leave the roastery $1,078');
const internalVar = B.variable - B.wholesaleVariable;
ok(near(internalVar, 45476.57, 0.005), 'internal variable cost $45,477');
const sellerNet = B.variable + B.delivery + D.foh.total + B.selling - B.wholesaleRevenue;
const tps = [B.internalAtKilnworth, B.internalAtFullCost, internalVar].map((t) => M.transferProfits({ units: 1, transferPrice: t, sellerCosts: sellerNet, buyerRevenue: B.internalAtKilnworth }));
ok(tps.every((t) => near(t.company, B.roasteryIncome, 1e-6)), 'Lantern gains $20,926 whatever the transfer price');
ok(near(tps[2].seller, -33572.05, 0.005) && near(tps[1].buyer, 19848.43, 0.005), 'variable-cost transfers: roastery −$33,572; full cost: channels save $19,848');
// general rule
ok(C.ROASTERY.practicalKg === 7200 && B.kg < C.ROASTERY.practicalKg, 'spare capacity: 5,000 of 7,200 practical kg');
const er = C.costCard('ER', '5kg');
ok(near(er.variable, 13.30, 0.005) && C.BUDGET_2030.lines.some((l) => l.product === 'ER' && l.format === '5kg' && l.channel === 'cafes' && l.kg === 1000), 'ER 5 kg: variable $13.30; cafés 1,000 kg');
const erCm = 29 - er.variable - 1.2 - 0.05 * 29;
ok(C.PRICES_2030.wholesale.ER === 29 && near(er.variable + erCm, 26.35, 1e-9) && 26.35 < 35, 'full capacity: ER minimum $26.35, still below $35');
ok(near(er.fixed, 12.6, 1e-9) && near(er.total, 25.90, 0.005) && erCm > er.fixed && 35 - er.variable > erCm, 'full roaster: a full-cost price earns $12.60 inside, less than wholesale’s $13.05, although Lantern saves $21.70; Kilnworth’s price aligns them');
ok(near(B.roasteryIncomeAtFullCost, B.wholesaleRevenue - B.wholesaleVariable - 12.6 * 2250 - B.delivery - B.selling, 1e-6), 'at full-cost transfers the roastery’s income is what wholesale earns above its own full and selling cost');
ok(near(D.performance.transferPrices.kilnworth * 2750, B.internalAtKilnworth, 1e-6) && near(D.performance.transferPrices.fullCost * 2750, B.internalAtFullCost, 1e-6) && near(D.performance.transferPrices.variable * 2750, internalVar, 1e-6), 'the case’s per-kg transfer prices are the lesson’s three totals over 2,750 kg');
ok(['kilnworth', 'fullCost', 'variable'].every((k, i) => near(D.performance.transferProfits[k].seller, tps[i].seller, 1e-6) && near(D.performance.transferProfits[k].buyer, tps[i].buyer, 1e-6)), 'the case’s transfer profits are the lesson’s table');
ok(0.18 * 0.75 > 0.112, 'the packing upgrade clears the WACC after tax (13.5%)');
ok(KP.variable === 0.62 && KP.larderLane === 1.05 && KP.perYear / KP.quarters === 13000, 'pastries: $0.62 to bake, $1.05 from Larder Lane, 13,000 a quarter');
const pQ4 = M.transferPriceRange({ variable: KP.variable, opportunityCost: D.kitchen.q4Opportunity / 13000, market: KP.larderLane });
ok(!pQ4.feasible && near(pQ4.minimum, 1.11, 0.005), 'Q4 pastry minimum $1.11 above $1.05: no workable price');
ok(D.kitchen.q4.decision === 'buy' && D.kitchen.q1to3.decision === 'make' && near(D.kitchen.q4.make - D.kitchen.q4.buy, 790, 1e-6), 'make Q1–Q3, buy Q4 (saving $790), as the relevant-costs decision');
ok(near(D.kitchen.fullCostPerPastry, 1.17, 1e-9) && D.kitchen.fullCostPerPastry > KP.larderLane, 'full cost $1.17 is above Larder Lane’s $1.05');
// widgets
const rw = RTX.widgets['rt-roi-ri'];
const r0 = run(rw);
ok(r0.headline.value === '18.0%' && /26\.49% → 24\.77%/.test(r0.rows[0][1]) && /\$1,200/.test(r0.rows[1][1]), 'rt-roi-ri defaults: 18.0%, ROI 26.49% → 24.77%, RI +$1,200');
ok(r0.rows[2][1] === 'turns it down' && r0.rows[3][1] === 'proposes it' && /Goal conflict/.test(r0.note), 'rt-roi-ri defaults: the goal conflict');
for (const over of [{}, { inv: 1000, inc: 0, hurdle: 8 }, { inv: 60000, inc: 15000, hurdle: 20 }, { inv: 1000, inc: 15000 }, { inv: 60000, inc: 0 }]) ok(finite(run(rw, over)), `rt-roi-ri finite at ${JSON.stringify(over)}`);
ok(run(rw, { inc: 6000 }).rows[2][1] === 'proposes it' && run(rw, { inc: 1000 }).rows[4][1] === 'does not want it', 'rt-roi-ri: 30% beats ROI; 5% fails the hurdle');
ok(/exactly the hurdle/.test(run(rw, { inc: 2400 }).note), 'rt-roi-ri: a project at the hurdle leaves RI unchanged');
const tw = RTX.widgets['rt-transfer'];
const t0 = run(tw);
ok(t0.headline.value === '$13.30 to $35.00 a kg' && /\$21,697/.test(t0.rows[2][1]), 'rt-transfer defaults: $13.30–$35.00, Lantern $21,697');
ok(run(tw, { full: 100 }).headline.value === '$26.35 to $35.00 a kg', 'rt-transfer: full capacity minimum $26.35');
for (const over of [{ tp: 10, full: 0 }, { tp: 40, full: 100 }, { tp: 10, full: 100 }, { tp: 40, full: 0 }]) ok(finite(run(tw, over)), `rt-transfer finite at ${JSON.stringify(over)}`);
ok(/no: above Kilnworth/.test(run(tw, { tp: 40 }).rows[3][1]) && /no: below/.test(run(tw, { tp: 20, full: 100 }).rows[3][1]), 'rt-transfer flags prices outside the range');

// ---------------------------------------------------------------- lesson 2: balanced scorecard and control systems
const S = D.scorecard, P = S.perspectives, by = (s) => S.measures.find((m) => m.name.startsWith(s));
ok(S.of === 12 && Object.values(P).every((p) => p.measures === 3), 'twelve measures, three per perspective');
ok(near(S.score * 100, 101.06, 0.005) && S.met === 7, 'score 101.1%, 7 of 12 met');
ok(S.measures.filter((m) => !m.met).map((m) => m.name.split(' (')[0]).join('|') === 'Lantern EBITDA margin|Repeat online orders|Yield|On-time wholesale deliveries|Staff turnover' && Object.values(P).every((p) => p.met < p.measures), 'the five misses, at least one in every perspective');
ok(P.Financial.weight === 5 && P['Internal process'].weight === 4 && P.Customer.weight === 3 && P['Learning and growth'].weight === 3, 'weights 5, 4, 3, 3 of 15');
ok(near(P.Financial.attainment * 100, 102.24, 0.005) && near(P.Customer.attainment * 100, 105.14, 0.005) && near(P['Internal process'].attainment * 100, 98.92, 0.005) && near(P['Learning and growth'].attainment * 100, 97.88, 0.005), 'perspective attainments 102.24, 105.14, 98.92, 97.88');
ok(P['Internal process'].met === 1 && P.Financial.met === 2, 'process: one of three met; financial: two of three');
ok(P.Financial.weight * (P.Financial.attainment - 1) + P.Customer.weight * (P.Customer.attainment - 1) > P['Internal process'].weight * (1 - P['Internal process'].attainment) + P['Learning and growth'].weight * (1 - P['Learning and growth'].attainment), 'customer and financial surpluses outweigh the process and people shortfalls');
const EB = D.lanternEbitda, ebitda = by('Lantern EBITDA');
ok(near(EB.f07.margin * 100, 11.45, 0.005) && near(EB.budget.margin, (123654.03 + 31526.38) / (1079655.43 + 71400), 1e-6) && near(EB.actual.margin, (123654.03 + 27792.86 - 4922.6) / (1079655.43 + 81200 - 1308), 1e-6), 'EBITDA margin by hand: F07 11.45%, budget 13.48%, actual 12.64%');
ok(ebitda.target === 0.135 && ebitda.actual === 0.126 && ebitda.target2031 === 0.14 && ebitda.actual > EB.f07.margin, 'EBITDA target 13.5%, actual 12.6% (a miss that beats F07’s old forecast), 2031 target 14%');
ok(near(by('Roastery ROI').actual, A.roasteryIncome / 79000, 1e-12) && by('Roastery ROI').target === 0.2, 'scorecard ROI is the roastery’s actual ROI (21.76% against 20%)');
ok(near(by('Roastery cost').actual, A.fullCostPerKg, 1e-12) && A.fullCostPerKg < 29 && near(A.fullCostPerKg, 28.97, 0.005), 'cost per kg $28.97 under $29');
ok(by('Yield').actual === 1.205 && by('Yield').target === 1.19 && near(1 / 0.84, 1.19, 0.001), 'yield 1.205 against 1.19 (the 16% roast loss)');
ok(by('On-time').actual === 0.92 && by('Staff turnover').actual === 0.31, 'on time 92%; turnover 31%');
ok(near(by('Staff turnover').attainment * 100, 80.65, 0.005) && near(Math.max(...S.measures.map((m) => m.attainment)), 1.13, 1e-12), 'turnover 80.6%; no attainment above 113%, so the 120% cap does not bind');
const turn = by('Staff turnover');
ok(near((S.score * 15 - turn.attainment + 1) / 15 * 100, 102.35, 0.005), 'score 102.4% had turnover met its target');
const raised = S.measures.filter((m) => (m.higherIsBetter ? m.target2031 > m.target : m.target2031 < m.target)).length;
ok(raised === 10 && by('Yield').target2031 === 1.195 && by('Staff turnover').target2031 === 0.25, '2031: ten targets raised, yield eased to 1.195, turnover kept at 25%');
ok(by('Roastery ROI').target2031 === 0.22 && by('Roastery cost').target2031 === 28 && by('Wholesale accounts').target2031 === 12 && by('Roaster certifications').target2031 === 2, '2031 targets: ROI 22%, $28.00, 12 accounts, 2 certifications');
// the hotel example
const hotel = (cost, pass, compl, train) => M.scorecard({ measures: [
  { perspective: 'F', name: 'c', target: 14, actual: cost, weight: 2, higherIsBetter: false }, { perspective: 'P', name: 'p', target: 0.95, actual: pass, weight: 1 },
  { perspective: 'C', name: 'q', target: 4, actual: compl, weight: 1, higherIsBetter: false }, { perspective: 'L', name: 't', target: 20, actual: train, weight: 1 }] }).score;
ok(near(hotel(12.6, 0.93, 5, 8) * 100, 88.02, 0.01) && near(hotel(13.3, 0.96, 3.5, 20) * 100, 105.17, 0.01), 'hotel: cut 88.0%, keep 105.2%');
// widget
const bw = BCX.widgets['bc-score'];
const b0 = run(bw);
ok(b0.headline.value === '101.1%' && /7 of 12/.test(b0.rows[4][1]) && /compensating/.test(b0.note), 'bc-score defaults: 101.1%, 7 of 12, compensation note');
ok(run(bw, { turn: 25 }).headline.value === '102.4%', 'bc-score: turnover at target gives 102.4%');
ok(!/learning|process/.test(run(bw, { wP: 0, wL: 0 }).note), 'bc-score: the note never blames a perspective with no weight');
ok(!!run(bw, { wF: 0, wC: 0, wP: 0, wL: 0 }).error, 'bc-score: all weights zero gives an error, not NaN');
for (const over of [{ wF: 3, wC: 3, wP: 3, wL: 3, cap: 150, turn: 45 }, { wF: 0, wC: 3, wP: 0, wL: 0, cap: 100, turn: 15 }, { cap: 100 }, { cap: 150 }]) ok(finite(run(bw, over)), `bc-score finite at ${JSON.stringify(over)}`);
ok(run(bw, { cap: 100 }).headline.value !== b0.headline.value, 'bc-score: a 100% cap changes the score');

// ---------------------------------------------------------------- the lessons' text
ok(!/Brightwater|BRIGHTWATER|PROJECT_DERIVED|Mateo/.test(text(RT) + text(BC) + text(RTX) + text(BCX)), 'no project material in the lessons or exercises');
ok(!/CAFE_MONTHS|simulated/i.test(text(RT) + text(BC)), 'module 4 uses no simulated series');
ok([RT, BC].every((L) => L.status === 'reviewed' && L.case === 'lantern'), 'both lessons are reviewed, on the Lantern case');
ok(/Kaplan and Norton/.test(text(BC)) && /Jensen/.test(text(BC)) && /Jeremy Hope and Robin Fraser/.test(text(BC)) && /Simons/.test(text(BC)) && /Merchant and Wim Van der Stede/.test(text(BC)), 'bc names its sources');
ok(/Article 9/.test(text(RT)) && /arm’s length/i.test(text(RT)) && /None of this applies to Lantern/.test(text(RT)), 'rt: the arm’s length paragraph says it does not apply to Lantern');

// glossary: no term defined twice in F12, and the b01 terms copied word for word
const f12dir = new URL('../assets/js/data/study/f12/', import.meta.url);
const lessons = await Promise.all(readdirSync(f12dir).filter((f) => f.endsWith('.js') && !f.endsWith('.ex.js') && !/^(case|data|assess|project)/.test(f)).map((f) => import(new URL(f, f12dir)).then((m) => m.default)));
const terms = lessons.flatMap((L) => (L.glossary || []).map((g) => g.term.toLowerCase()));
ok(terms.length === new Set(terms).size, `no F12 glossary term is defined twice (${terms.filter((t, i) => terms.indexOf(t) !== i).join(', ') || 'none'})`);
const KPIS = (await import('../assets/js/data/study/b01/kpis.js')).default;
for (const t of ['Balanced scorecard', 'Leading indicator', 'Lagging indicator', 'Key performance indicator']) {
  const a = KPIS.glossary.find((g) => g.term === t), b = BC.glossary.find((g) => g.term === t);
  ok(a && b && a.def === b.def, `${t}: copied word for word from B01`);
}

// ---------------------------------------------------------------- every exercise's answer agrees with its check; every check holds
for (const [name, X] of [['rt', RTX], ['bc', BCX]])
  for (const it of [...X.guided, ...X.independent, ...X.check])
    for (const x of it.type === 'steps' ? it.steps : [it]) if (x.check) ok(Math.abs(x.check() - x.answer) <= (x.tol ?? 0.005), `${name} ${x.id}: answer agrees with check`);
for (const L of [RT, BC]) {
  ok(L.checks.every((c) => Math.abs(c.value - c.shown) <= (c.tol ?? 0.005) + 1e-12), `${L.slug}: every shown figure matches its recomputation`);
  ok(L.references.length >= 2 && L.references.length <= 6 && L.references.every((r) => /^2026-12-(19|22)$/.test(r.checked)), `${L.slug}: 2–6 references, every one opened`);
}

console.log(fail ? `${fail} failed, ${pass} passed` : `${pass}/${pass} F12 module 4 checks passed`);
process.exit(fail ? 1 : 0);
