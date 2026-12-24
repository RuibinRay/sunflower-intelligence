// f12.test.mjs — F12 Managerial Accounting and Control's case: identities with earlier courses hold, the figures the
// lessons quote come from core/managerial.js (not typed), and the project's data stays apart.
// Lesson sections are appended below the marker at the end (one section per lesson, as in tests/f11.test.mjs).
// Run: node tests/f12.test.mjs
import * as C from '../assets/js/data/study/f12/case.js';
import * as M from '../assets/js/core/managerial.js';
import * as A from '../assets/js/core/accounting.js';
import { CAFE_MONTHS as CAFE_ROWS, PROJECT_WORKSHOP_MONTHS } from '../assets/js/data/study/f12/data.js';
import { FORECAST as F07_FORECAST } from '../assets/js/data/study/f07/case.js';
import { ROASTERS as F05_ROASTERS } from '../assets/js/data/study/f05/case.js';

let pass = 0, fail = 0;
const ok = (cond, what) => { if (cond) pass++; else { fail++; console.error(`✗ ${what}`); } };
const near = (a, b, tol = 1e-6) => Math.abs(a - b) <= tol;
const D = C.DERIVED;
const pct = (x, d = 1) => (x * 100).toFixed(d);
const fix = (x, d = 0) => x.toFixed(d);
const sum = (a) => a.reduce((s, x) => s + x, 0);

for (const [what, holds] of C.IDENTITIES) ok(holds, `identity: ${what}`);

// ---------------------------------------------------------------- data (SIMULATED)
ok(CAFE_ROWS.length === 48 && C.CAFE_MONTHS.rows[0].month === '2028-01' && C.CAFE_MONTHS.rows.at(-1).month === '2029-12', 'café data: 48 rows, January 2028 – December 2029');
ok(PROJECT_WORKSHOP_MONTHS.length === 24, 'workshop data: 24 months (project only)');
ok(fix(D.cafes.estimates.Harbourside.highLow.variable, 2) === '3.41' && fix(D.cafes.estimates.Harbourside.regression.variable, 2) === '3.09' && pct(D.cafes.estimates.Harbourside.regression.r2) === '92.7', 'Harbourside: high-low $3.41 a transaction, regression $3.09 (R² 92.7%)');
ok(fix(D.cafes.estimates.Millbrook.highLow.variable, 2) === '3.04' && fix(D.cafes.estimates.Millbrook.withoutOutlier.highLow.variable, 2) === '1.61' && fix(D.cafes.estimates.Millbrook.regression.variable, 2) === '2.50' && fix(D.cafes.estimates.Millbrook.withoutOutlier.regression.variable, 2) === '1.91', 'Millbrook: the burst pipe moves high-low $1.61 → $3.04, regression $1.91 → $2.50');
ok(D.cafes.estimates.Millbrook.highLow.fixed < 0, 'Millbrook high-low with the outlier gives a negative fixed cost (outside the relevant range)');

// ---------------------------------------------------------------- standards and cards
const cards = Object.fromEntries(Object.entries(D.cards).map(([k, v]) => [k, `${fix(v.variable, 2)}/${fix(v.full, 2)}`]));
ok(cards['HB-250g'] === '18.80/31.40' && cards['HB-1kg'] === '14.89/27.49' && cards['HB-5kg'] === '13.46/26.06' && cards['ER-5kg'] === '13.30/25.90', 'cards: HB 250 g 18.80/31.40, 1 kg 14.89/27.49, 5 kg 13.46/26.06; ER 5 kg 13.30/25.90');
ok(cards['ER-250g'] === '18.64/31.24' && cards['CO-1kg'] === '16.07/28.67' && cards['ET-250g'] === '22.59/35.19' && cards['ET-1kg'] === '18.68/31.28' && cards['SU-1kg'] === '17.73/30.33', 'cards: ER 250 g, CO 1 kg, ET 250 g and 1 kg, SU 1 kg as designed');
ok(near(D.cards['HB-250g'].card.lines.filter((l) => l.name.startsWith('Green')).reduce((s, l) => s + l.amount, 0), 11.2, 0.005), 'HB 250 g: green $11.20 a roasted kg (1.19 × $9.41)');
ok(C.ROASTERY.cost === 57_000 && C.ROASTERY.depreciation === 7_000 && C.ROASTERY.machine === F05_ROASTERS[0].name, 'roaster $57,000 installed, $7,000 a year');

// ---------------------------------------------------------------- budget, CVP, indifference
ok(fix(D.budget.variable) === '79679' && fix(D.budget.avgVariable, 2) === '15.94', 'budget variable cost $79,679 ($15.94 a kg)');
ok(fix(D.budget.wholesaleContribution) === '34498' && fix(D.budget.wholesaleContributionPerKg, 2) === '15.33', 'wholesale contribution after delivery $34,498 ($15.33 a kg)');
ok(fix(D.budget.selling) === '5070' && fix(D.budget.delivery) === '2700', 'selling $5,070; delivery $2,700');
ok(fix(D.budget.internalAtFullCost) === '80127' && fix(D.budget.roasteryIncomeAtFullCost) === '1078', 'internal transfers at full cost $80,127 → roastery income $1,078');
ok(fix(D.indifference.volume, 1) === '2921.5' && fix(D.indifference.internalShort) === '171', 'indifference 2,921.5 kg; internal 2,750 kg falls 171 kg short');
ok(fix(D.cvp.price, 3) === '34.275' && fix(D.cvp.variable, 2) === '17.19' && D.cvp.fixed === 64_500, 'CVP: $34.275 a kg, variable $17.19, fixed $64,500');
ok(fix(D.cvp.breakEvenKg) === '3775' && pct(D.cvp.marginOfSafety.ratio) === '24.5' && fix(D.cvp.operatingLeverage, 2) === '4.08', 'break-even 3,775 kg; margin of safety 24.5%; DOL 4.08');
ok(fix(D.cvp.targetAfterTax.units) === '6116', '$30,000 after tax needs 6,116 kg');
ok(near(sum(D.budget.salesByQuarter), D.budget.wholesaleRevenue + sum(C.BUDGET_2030.lines.filter((l) => l.channel === 'shop').map((l) => l.kg * C.PRICES_2030.shop[l.product][l.format] / C.FORMATS[l.format].kg)) + sum(C.BUDGET_2030.lines.filter((l) => l.channel === 'cafes' || l.channel === 'events').map((l) => l.kg * C.KILNWORTH_2030.perKg[l.format])), 1e-6), 'sales budget = wholesale + shop at list + cafés and events at Kilnworth prices');
ok(near(sum(D.budget.labourHoursByQuarter), 542.5, 1e-9), 'labour budget 542.5 hours across the quarters');

// ---------------------------------------------------------------- 2030 actual and variances
const V = D.actual;
ok(fix(V.materials.price) === '1959' && fix(V.materials.usage) === '860', 'materials: price $1,959 U, usage $860 U');
ok(fix(V.hbMixYield.mix) === '80' && fix(V.hbMixYield.yield) === '337', 'House Blend: mix $80 U, yield $337 U');
ok(fix(V.labour.rate) === '354' && fix(V.labour.efficiency) === '585', 'labour: rate $354 U, efficiency $585 U');
ok(fix(V.voh.spending) === '160' && fix(V.voh.efficiency) === '140', 'variable overhead: spending $160 U, efficiency $140 U');
ok(V.foh.spending === 2_400 && fix(V.foh.volume) === '-3780', 'fixed overhead: spending $2,400 U, volume $3,780 F');
ok(fix(V.wholesaleSales.price) === '900' && fix(V.wholesaleSales.quantity) === '-5366', 'wholesale: price $900 U (Cove), quantity $5,366 F');
ok(fix(V.roasteryIncome) === '17193' && fix(V.fullCostPerKg, 2) === '28.97', 'roastery 2030 income $17,193; actual full cost $28.97 a kg');
ok(fix(V.report.income.flexibleVariance) === '7313' && fix(V.report.income.volumeVariance) === '-3580', 'roastery report: flexible-budget $7,313 U, sales-volume $3,580 F');

// ---------------------------------------------------------------- cafés, kitchen and decisions
ok(D.cafes.budgetSales === 317_100 && near(D.cafes.f07, F07_FORECAST.cafes[2], 1e-9), 'café budget $317,100 vs F07 $317,030');
ok(fix(D.cafes.reports.Harbourside.report.income.volumeVariance) === '-6751' && fix(D.cafes.reports.Millbrook.report.income.volumeVariance) === '7583', 'café sales-volume variances: Harbourside $6,751 F, Millbrook $7,583 U');
ok(fix(D.kitchen.q4Opportunity) === '6380' && D.kitchen.rate === 15 && D.kitchen.underOver.amount === -900, 'Q4 oven opportunity $6,380; catering rate $15 an hour; $900 over-applied');
ok(D.kitchen.jobs.map((j) => fix(j.cost.total)).join() === '2806,1818,761', 'catering jobs cost $2,806, $1,818, $761');
ok(fix(D.specialOrder.gain) === '5167' && fix(D.specialOrder.minimumPrice, 2) === '17.39', 'Cove private label adds $5,167; floor $17.39 a kg (+ artwork)');
ok(D.decaf.decision === 'make' && fix(D.decaf.advantage) === '1445', 'decaf: roast it, $1,445 a year better');
ok(fix(D.dropSumatra.fullyAllocated) === '-1676' && fix(D.dropSumatra.decision.change) === '-9569', 'Sumatra: $1,676 loss after allocations; dropping it costs $9,569');
ok(D.q4Packing.plan.ranking.join() === 'House Blend 1 kg,Colombia 250 g,Espresso Roast 250 g,House Blend 250 g,Gift box' && fix(D.q4Packing.plan.plan.at(-1).units) === '280', 'Q4 packing: gift boxes last; 280 of 500 packed');

// ---------------------------------------------------------------- ABC, customers
ok(D.abc.pools.map((p) => p.cost).join() === '16000,38000,9000,11352,28000,18200', 'ABC pools 16,000 / 38,000 / 9,000 / 11,352 / 28,000 / 18,200');
ok(pct(D.abc.skus['HB-250g'].ratioTraditional) === '24.6' && pct(D.abc.skus['HB-250g'].ratioAbc) === '11.5', 'House Blend 250 g: 24.6% margin under the per-kg rate, 11.5% under ABC');
ok(fix(D.abc.tdabc.unusedCost) === '10869' && pct(D.abc.tdabc.utilisation) === '54.7', 'time-driven ABC: $10,869 of unused bench capacity (54.7% used)');
ok(D.wholesaleAccounts.losers.length === 2 && D.wholesaleAccounts.rows[0].name === 'Cove Hotels', 'whale curve: Cove first; two accounts lose money');

// ---------------------------------------------------------------- performance
ok(D.performance.assets === 79_000 && pct(D.performance.roi, 2) === '26.49' && fix(D.performance.residualIncome) === '11446', 'roastery ROI 26.49%, RI $11,446 on $79,000');
ok(D.performance.upgrade.riChange === 1_200 && !D.performance.upgrade.byRoi && D.performance.upgrade.byRi, 'packing upgrade: +$1,200 RI, rejected by ROI');
ok(fix(D.performance.rangeFull.minimum, 2) === '30.28' && fix(D.performance.rangeFull.maximum, 2) === '36.35', 'transfer range at full capacity $30.28 – $36.35 a kg of the internal mix');

// ---------------------------------------------------------------- cash and covenant
ok(fix(D.cash.opening.cash) === '18076' && D.cash.budget.rows.every((r) => r.debt === 0), 'opening cash $18,076; no line-of-credit draw in 2030');
ok(fix(D.cash.covenant2029.ratio, 2) === '1.30' && fix(D.cash.covenant2030.ratio, 2) === '2.22', 'current ratio 1.30 (end-2029) and 2.22 (end-2030)');
ok(fix(C.EQUIPMENT_LOAN.payment, 2) === '807.23', 'equipment loan $807.23 a month');

// ---------------------------------------------------------------- the engine reproduces the case's ledger
const tb = A.trialBalance(A.post([{ id: 'x', date: '2030-03-31', text: 'Scorched batch written off', lines: [{ acct: 'Cost of Goods Sold', dr: 1 }, { acct: 'Work in Process—Roasting', cr: 1 }] }], C.CHART), C.CHART);
ok(tb.balanced, 'an abnormal-loss entry posts in the extended chart');
ok(M.fu(1) === 'U' && M.fu(-1) === 'F', 'sign convention: positive = unfavourable');

// ---------------------------------------------------------------- the project stays apart
const P = C.PROJECT_DERIVED;
ok(fix(P.rate, 2) === '20.32' && fix(P.underOver.amount) === '8390' && P.underOver.under, 'project: $20.32 an hour; $8,390 under-applied');
ok(fix(P.breakEvenHours) === '1743' && fix(P.cmPerHour, 2) === '90.30', 'project: CM $90.30 a billable hour; break-even 1,743 hours');
ok(!JSON.stringify(Object.keys(D)).match(/brightwater|workshop|courier/i), 'DERIVED has no project keys');

// ================================================================ LESSON SECTIONS — append below this line
// Each lesson's agent adds one section: '// ---- module N, lesson M: <slug>' then its checks (widgets at their defaults
// reproduce the lesson's figures; worked examples agree with DERIVED). Keep the summary line last.

console.log(fail ? `${fail} failed, ${pass} passed` : `${pass}/${pass} F12 checks passed`);
process.exit(fail ? 1 : 0);
