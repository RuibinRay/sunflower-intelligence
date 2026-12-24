// assess-m3.js — F12 module 3 test: Budgets and variances (master-budget, flexible-budgets-and-variances,
// standard-costing). No hints; full solutions shown on review. The journal entry uses Lantern’s standard price for a
// 1 kg bag (case.js) and an invented 2030 purchase; every other business and figure is fictional and introduced here.
// Variances are asked for by size, with F or U given in words.
import { FORMATS } from './case.js?v=52';
import * as M from '../../../core/managerial.js?v=52';

const n = (x, d = 0) => x.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const usd = (x, d = 0) => `${x < 0 ? '−' : ''}$${n(Math.abs(x), d)}`;
const pc = (x, d = 1) => (x * 100).toFixed(d);
const vr = (x, d = 0) => `${usd(Math.abs(x), d)}${M.fu(x) ? ` ${M.fu(x)}` : ''}`;
const r2 = (x) => Math.round(x * 100) / 100;

// a cider press: from sales to apples
const CP = { sales: 12_000, open: 1_500, close: 2_100, use: 1.6, applesOpen: 3_000, applesClose: 2_500 };
const cpProd = M.productionBudget({ sales: [CP.sales], closingFinished: [CP.close], openingFinished: CP.open }).production[0];
const cpBuy = M.materialsPurchases({ production: [cpProd], usagePerUnit: CP.use, closingRaw: [CP.applesClose], openingRaw: CP.applesOpen });
// a sign maker's June cash
const SG = { may: 48_000, june: 70_000, now: 0.4, later: 0.6, costs: 66_500, dep: 4_000, open: 9_400, min: 8_000 };
const sgIn = M.collections({ sales: [SG.june], pattern: [SG.now, SG.later], opening: [SG.later * SG.may] }).receipts[0];
const sgBefore = SG.open + sgIn - (SG.costs - SG.dep), sgDraw = Math.max(0, SG.min - sgBefore);
// a veterinary clinic whose nurses come in steps
const VT = { budget: 5_000, actual: 4_300, fee: 62, supplies: 9, perNurse: 1_500, nurse: 41_000, rent: 48_000, a: { fees: 270_900, supplies: 40_420, nurses: 126_500, rent: 48_000 } };
const vtStatic = { activity: VT.budget, lines: [{ name: 'fees', kind: 'revenue', variable: VT.fee }, { name: 'supplies', variable: VT.supplies }, { name: 'nurses', step: VT.perNurse, costPerStep: VT.nurse }, { name: 'rent', fixed: VT.rent }] };
const vtFlex = M.flexibleBudget({ static: vtStatic, actualActivity: VT.actual });
const vt = M.budgetVarianceReport({ actual: VT.a, flexible: vtFlex, static: vtFlex.static }).income;
// a car ferry's traffic
const CF = { budget: [{ name: 'foot', price: 9, units: 6_000, cm: 9 }, { name: 'car', price: 29, units: 2_000, cm: 29 }], actual: [{ name: 'foot', price: 9, units: 7_500 }, { name: 'car', price: 29, units: 1_500 }] };
const cf = M.salesVariances(CF);
// a basket weaver's willow
const WB = { made: 1_800, std: 2.5, sp: 4.00, bought: 5_000, ap: 3.80, used: 4_700 };
const wb = M.materialVariances({ sq: WB.made * WB.std, sp: WB.sp, aq: WB.used, ap: WB.ap, purchased: WB.bought });
// a joinery's labour, worked backwards
const JL = { sh: 2_680, sr: 22, eff: 880, rate: 1_320 };
const jlHours = JL.sh - JL.eff / JL.sr, jlRate = JL.sr + JL.rate / jlHours;
const jl = M.labourVariances({ sh: JL.sh, sr: JL.sr, ah: jlHours, ar: jlRate });
// Lantern buys 1 kg bags above standard
const BG = { bags: 1_000, sp: FORMATS['1kg'].packagingPerBag, ap: FORMATS['1kg'].packagingPerBag + 0.06 };
const bg = M.materialVariances({ sq: 0, sp: BG.sp, aq: 0, ap: BG.ap, purchased: BG.bags });

export const items = [
  {
    id: 'f12-m3-1', lesson: 'master-budget', type: 'steps', kind: 'numerical',
    prompt: `A cider press (fictional) expects to sell ${n(CP.sales)} litres next quarter. It will start the quarter with ${n(CP.open)} litres of cider and wants ${n(CP.close)} at the end. Each litre takes ${CP.use} kg of apples. It has ${n(CP.applesOpen)} kg of apples now and wants ${n(CP.applesClose)} kg at the end of the quarter.`,
    steps: [
      { id: 'f12-m3-1a', type: 'num', kind: 'numerical', prompt: 'How many litres must it make?',
        answer: cpProd, check: () => 12_000 + 2_100 - 1_500, unit: 'litres', places: 0, tol: 0.5,
        wrong: [{ value: CP.sales - CP.close + CP.open, say: 'The stocks are the wrong way round. Cider it wants left at the end must be made; cider it already has need not be.' }] },
      { id: 'f12-m3-1b', type: 'num', kind: 'numerical', prompt: 'How many kilograms of apples must it buy?',
        answer: cpBuy.purchases[0], check: () => 12_600 * 1.6 - 500, unit: 'kg', places: 0, tol: 0.5,
        wrong: [
          { value: cpBuy.needed[0], say: 'That is what production uses. It can run its stock of apples down by 500 kg, so it buys less.' },
          { value: CP.sales * CP.use + CP.applesClose - CP.applesOpen, say: 'That bases the apples on sales. They are needed for the litres made.' },
        ] },
    ],
    solution: `Production = ${n(CP.sales)} + ${n(CP.close)} − ${n(CP.open)} = ${n(cpProd)} litres. Apples needed = ${n(cpProd)} × ${CP.use} = ${n(cpBuy.needed[0])} kg; purchases = ${n(cpBuy.needed[0])} + ${n(CP.applesClose)} − ${n(CP.applesOpen)} = ${n(cpBuy.purchases[0])} kg. The same inventory equation is used twice, once for cider and once for apples.`,
  },
  {
    id: 'f12-m3-2', lesson: 'master-budget', type: 'num', kind: 'applied',
    prompt: `A sign maker (fictional) collects ${pc(SG.now, 0)}% of each month’s sales in the month and the rest in the next. Sales are ${usd(SG.may)} in May and ${usd(SG.june)} in June. June’s budgeted costs are ${usd(SG.costs)}, including ${usd(SG.dep)} of depreciation; all the other costs are paid in June. Cash is ${usd(SG.open)} at the start of June and must not end the month below ${usd(SG.min)}. How much must it draw on its line of credit in June ($)? Ignore interest and tax.`,
    answer: sgDraw, check: () => 8_000 - (9_400 + 28_000 + 28_800 - 62_500), unit: '$', places: 0, tol: 0.5,
    wrong: [
      { value: SG.min - (SG.open + sgIn - SG.costs), say: 'That pays the depreciation in cash. Take it out of June’s payments.' },
      { value: 0, say: 'Counting all of June’s sales as cash gives no borrowing, but 60% of them arrive in July. June also receives the last 60% of May’s.' },
    ],
    solution: `Receipts = ${pc(SG.now, 0)}% × ${n(SG.june)} + ${pc(SG.later, 0)}% × ${n(SG.may)} = ${usd(sgIn)}. Payments = ${n(SG.costs)} − ${n(SG.dep)} = ${usd(SG.costs - SG.dep)}. Cash before borrowing = ${n(SG.open)} + ${n(sgIn)} − ${n(SG.costs - SG.dep)} = ${usd(sgBefore)}, so it draws ${n(SG.min)} − ${n(sgBefore)} = ${usd(sgDraw)}. June’s budget shows a profit of ${usd(SG.june - SG.costs)}, and the business still has to borrow.`,
  },
  {
    id: 'f12-m3-3', lesson: 'master-budget', type: 'mc', kind: 'applied',
    prompt: 'A branch manager (fictional) drafts next year’s sales budget 8% below this year’s sales, “to be prudent”. The branch has beaten its own forecast by 7% to 10% in each of the last four years, and bonuses depend on beating budget. What should head office do?',
    options: [
      'Check the draft against the record, and reward accuracy',
      'Approve it: people who set their own targets try harder to meet them',
      'Set the branch’s budget itself and stop asking managers for drafts',
      'Approve it, then raise the target halfway through the year if sales run ahead of it',
    ],
    answer: 0,
    feedback: {
      1: 'Participation does help commitment, but a target set to be beaten easily is slack, not commitment.',
      2: 'That gives up the manager’s knowledge of the branch along with the slack.',
      3: 'A target that moves when it is beaten teaches managers to hide good results, and the plans built on the low forecast would still be wrong.',
    },
    solution: 'Four years of beating the forecast by about the same margin is evidence of budgetary slack: the manager gains from a low target. Compare each draft with the evidence, and pay for forecasts that turn out accurate rather than only for beating them. The slack also does harm elsewhere, because stock, staffing and cash are planned from the sales budget.',
  },
  {
    id: 'f12-m3-4', lesson: 'master-budget', type: 'multi', kind: 'conceptual',
    prompt: 'A company’s budget shows a profit of $30,000 for the year, but its cash falls by $12,000. Which of these could help to explain the gap? Select all that apply.',
    options: ['Repaying the principal of a loan', 'Depreciation of its machines', 'Customers owing more at the end of the year than at the start', 'Buying a delivery van for cash', 'Wages earned in December but paid in January'],
    answer: [0, 2, 3],
    feedback: {
      1: 'Depreciation works the other way: it lowers profit without using cash.',
      4: 'Unpaid wages lower profit before they use cash, so they leave cash higher than profit suggests.',
    },
    solution: 'Loan principal and the van use cash without being expenses (the van reaches profit later, as depreciation), and sales not yet collected are in profit but not in cash. Depreciation and unpaid wages do the opposite. A budget is finished only when it reaches the cash budget.',
  },
  {
    id: 'f12-m3-5', lesson: 'flexible-budgets-and-variances', type: 'steps', kind: 'applied',
    prompt: `A veterinary clinic (fictional) budgeted ${n(VT.budget)} consultations at ${usd(VT.fee)} each, with supplies of ${usd(VT.supplies)} a consultation, one nurse at ${usd(VT.nurse)} for every ${n(VT.perNurse)} consultations or part, and rent of ${usd(VT.rent)}. It held ${n(VT.actual)} consultations. Its actual figures: fees ${usd(VT.a.fees)}, supplies ${usd(VT.a.supplies)}, nurses ${usd(VT.a.nurses)}, rent ${usd(VT.a.rent)}.`,
    steps: [
      { id: 'f12-m3-5a', type: 'num', kind: 'numerical', prompt: 'What is the flexible-budget operating income ($)?',
        answer: vt.flexible, check: () => 4_300 * 53 - 3 * 41_000 - 48_000, unit: '$', places: 0, tol: 0.5,
        wrong: [
          { value: VT.actual * (VT.fee - VT.supplies) - 4 * VT.nurse - VT.rent, say: 'That keeps the four nurses of the original budget. 4,300 consultations need only three.' },
          { value: Math.round(VT.actual * (VT.fee - VT.supplies - 4 * VT.nurse / VT.budget) - VT.rent), say: 'That scales the nurses in proportion. They are a step cost: count whole nurses.' },
        ] },
      { id: 'f12-m3-5b', type: 'num', kind: 'applied', prompt: 'What is the size of the sales-volume variance in operating income ($)?',
        answer: Math.abs(vt.volumeVariance), check: () => 56_900 - (5_000 * 53 - 4 * 41_000 - 48_000), unit: '$', places: 0, tol: 0.5,
        wrong: [{ value: (VT.budget - VT.actual) * (VT.fee - VT.supplies), say: 'That is the contribution lost on 700 consultations. The flexible budget also has one nurse fewer.' }] },
      { id: 'f12-m3-5c', type: 'num', kind: 'numerical', prompt: 'What is the size of the flexible-budget variance in operating income ($)?',
        answer: Math.abs(vt.flexibleVariance), check: () => 56_900 - (270_900 - 40_420 - 126_500 - 48_000), unit: '$', places: 0, tol: 0.5,
        wrong: [{ value: Math.abs(vt.total), say: 'That compares actual with the static budget, so it mixes in the effect of volume.' }] },
    ],
    solution: `Flexible budget: ${n(VT.actual)} × (${VT.fee} − ${VT.supplies}) − 3 × ${n(VT.nurse)} − ${n(VT.rent)} = ${usd(vt.flexible)}. Static: ${n(VT.budget)} × 53 − 4 × ${n(VT.nurse)} − ${n(VT.rent)} = ${usd(vt.static)}. The sales-volume variance is ${vr(vt.volumeVariance)}, although volume fell: the lost consultations cost ${usd((VT.budget - VT.actual) * (VT.fee - VT.supplies))} of contribution, but the clinic should have needed one nurse fewer, ${usd(VT.nurse)}. Actual income was ${usd(vt.actual)}, so the flexible-budget variance is ${vr(vt.flexibleVariance)}: higher fees a visit did not quite pay for dearer supplies and nurses.`,
  },
  {
    id: 'f12-m3-6', lesson: 'flexible-budgets-and-variances', type: 'steps', kind: 'numerical',
    prompt: `A car ferry (fictional) budgeted ${n(CF.budget[0].units)} foot passengers with a contribution of ${usd(CF.budget[0].cm)} each and ${n(CF.budget[1].units)} cars with a contribution of ${usd(CF.budget[1].cm)} each. It carried ${n(CF.actual[0].units)} foot passengers and ${n(CF.actual[1].units)} cars, all at budgeted fares.`,
    steps: [
      { id: 'f12-m3-6a', type: 'num', kind: 'numerical', prompt: 'What is the size of the sales quantity variance ($)?',
        answer: Math.abs(cf.quantity), check: () => (9_000 - 8_000) * (54_000 + 58_000) / 8_000, unit: '$', places: 0, tol: 0.5,
        wrong: [{ value: (cf.actualUnits - cf.budgetUnits) * (CF.budget[0].cm + CF.budget[1].cm) / 2, say: 'That uses the simple average of $9 and $29. Weight the contributions by the budgeted mix.' }] },
      { id: 'f12-m3-6b', type: 'num', kind: 'numerical', prompt: 'What is the size of the total sales mix variance ($)?',
        answer: Math.abs(cf.mix), check: () => 750 * 29 - 750 * 9, unit: '$', places: 0, tol: 0.5,
        wrong: [{ value: Math.abs(cf.volume), say: 'That is the whole sales-volume variance, mix and quantity together.' }] },
      { id: 'f12-m3-6c', type: 'mc', kind: 'conceptual', prompt: 'Which sentence describes the ferry’s traffic best?',
        options: ['Fewer customers, but more valuable ones', 'More customers of both kinds, but at lower fares', 'More customers, but fewer of the valuable ones'],
        answer: 2,
        feedback: { 0: 'The total rose by 1,000; the shift was towards foot passengers, who contribute less.', 1: 'Fares were as budgeted, and cars fell by 500.' } },
    ],
    solution: `Weighted average contribution = (6,000 × 9 + 2,000 × 29) ÷ 8,000 = ${usd(cf.budgetCmPerUnit, 2)}. Quantity: (${n(cf.actualUnits)} − ${n(cf.budgetUnits)}) × 14 = ${vr(cf.quantity)}. At the budgeted mix ${n(cf.actualUnits)} customers would have been 6,750 on foot and 2,250 with cars; the shift of 750 from cars to foot costs 750 × (29 − 9) = ${vr(cf.mix)}. Together they lose ${vr(cf.volume)} of contribution: a fuller ferry that earned less.`,
  },
  {
    id: 'f12-m3-7', lesson: 'flexible-budgets-and-variances', type: 'mc', kind: 'conceptual',
    prompt: 'A parcel depot (fictional) flexes its fuel budget on the number of parcels delivered. In December it delivered 20% more parcels, most of them to the same streets on the same rounds, and fuel shows a large favourable variance. What is the likeliest reason?',
    options: [
      'Its drivers used less fuel a kilometre in December than in other months',
      'Kilometres driven, not parcels, cause the fuel cost',
      'The static budget should have been used for a busy month',
      'Fuel is a fixed cost, so it should never be flexed at all',
    ],
    answer: 1,
    feedback: {
      0: 'Possibly, but nothing here points to it. The rounds hardly changed while the budget grew by 20%.',
      2: 'The static budget would compare December’s cost with a quieter month’s activity.',
      3: 'Fuel does vary, with distance.',
    },
    solution: 'A flexible budget is only as good as its activity measure. Extra parcels on the same rounds add few kilometres, so flexing on parcels raised the allowance by 20% while the fuel needed hardly moved. The variance measures a poor driver, not thrift. Flex fuel on kilometres.',
  },
  {
    id: 'f12-m3-8', lesson: 'standard-costing', type: 'steps', kind: 'applied',
    prompt: `A basket weaver (fictional) allows ${WB.std} kg of willow a basket at a standard price of ${usd(WB.sp, 2)} a kg. This month it bought ${n(WB.bought)} kg from a new supplier at ${usd(WB.ap, 2)}, used ${n(WB.used)} kg and made ${n(WB.made)} baskets. It measures the price variance when it buys.`,
    steps: [
      { id: 'f12-m3-8a', type: 'num', kind: 'numerical', prompt: 'What is the size of the materials price variance ($)?',
        answer: r2(Math.abs(wb.price)), check: () => 0.2 * 5_000, unit: '$', places: 0, tol: 0.5,
        wrong: [{ value: r2(Math.abs(wb.priceAtUsage)), say: 'That is measured on the willow used. This business measures it on the willow bought.' }] },
      { id: 'f12-m3-8b', type: 'num', kind: 'numerical', prompt: 'What is the size of the materials usage variance ($)?',
        answer: Math.abs(wb.usage), check: () => (4_700 - 1_800 * 2.5) * 4, unit: '$', places: 0, tol: 0.5,
        wrong: [
          { value: (WB.bought - WB.made * WB.std) * WB.sp, say: 'Usage compares the willow used, not the willow bought, with the standard for the baskets made.' },
          { value: (WB.used - WB.made * WB.std) * WB.ap, say: 'Price the extra kilograms at the standard price, so that no price effect is left in the usage variance.' },
        ] },
      { id: 'f12-m3-8c', type: 'mc', kind: 'applied', prompt: 'What should the owner ask before praising the buyer?',
        options: ['Whether the cheaper willow split more often in the workshop', 'Whether the standard price should drop to $3.80 at once', 'Whether the weavers worked more slowly than their labour standard allows'],
        answer: 0,
        feedback: { 1: 'One purchase from a new supplier is thin evidence for a new standard.', 2: 'Slow work would show in the labour efficiency variance, not in the kilograms of willow.' } },
    ],
    solution: `Price: (${WB.ap.toFixed(2)} − ${WB.sp.toFixed(2)}) × ${n(WB.bought)} = ${vr(wb.price)}. Usage: (${n(WB.used)} − ${n(WB.made)} × ${WB.std}) × ${WB.sp.toFixed(2)} = ${vr(wb.usage)}. A favourable price beside an unfavourable usage suggests poorer willow: read the two together before praising the buyer or blaming the weavers.`,
  },
  {
    id: 'f12-m3-9', lesson: 'standard-costing', type: 'num', kind: 'applied',
    prompt: `A joinery’s (fictional) cost report for the month shows a labour rate variance of ${usd(JL.rate)} U and a labour efficiency variance of ${usd(JL.eff)} F. The standard for the work done was ${n(JL.sh)} hours at ${usd(JL.sr, 2)}. What did the joinery actually pay an hour ($, 2 decimals)?`,
    answer: jlRate, check: () => 22 + 1_320 / 2_640, unit: '$', places: 2, tol: 0.005,
    wrong: [
      { value: JL.sr - JL.rate / jlHours, say: 'An unfavourable rate variance means it paid more than the standard, not less.' },
      { value: r2(JL.sr + JL.rate / (JL.sh + JL.eff / JL.sr)), say: 'A favourable efficiency variance means fewer hours than standard, not more.' },
    ],
    solution: `Efficiency: ${n(JL.eff)} F ÷ ${JL.sr} = ${JL.eff / JL.sr} hours saved, so ${n(jlHours)} hours were worked. Rate: ${n(JL.rate)} U ÷ ${n(jlHours)} = ${usd(JL.rate / jlHours, 2)} an hour above standard, so it paid ${usd(jlRate, 2)}. The total labour variance is ${vr(jl.total)}: the joinery used slightly fewer hours, and they cost more.`,
  },
  {
    id: 'f12-m3-10', lesson: 'standard-costing', type: 'mc', kind: 'conceptual',
    prompt: 'A ceramics plant (fictional) absorbs fixed overhead at a standard rate per tile. Its report shows a fixed overhead spending variance of $2,000 F and a production-volume variance of $9,000 U. A director asks where the $9,000 was overspent. What is the right answer?',
    options: [
      'In the kilns, which used more gas a tile than the standard allows',
      'On fixed overhead: it came to $7,000 more than budgeted',
      'On fixed costs that grew as the plant made more tiles than planned',
      'Nowhere: the plant made fewer tiles than the rate assumed',
    ],
    answer: 3,
    feedback: {
      0: 'Gas a tile is a variable cost. It would show in the variable overhead variances.',
      1: 'Fixed overhead came to $2,000 less than budgeted. The $7,000 is how much was under-applied.',
      2: 'Unfavourable means output below the denominator, not above it.',
    },
    solution: 'The volume variance is budgeted fixed overhead less the overhead absorbed by actual output. It is unfavourable because fewer tiles than the denominator shared a cost that did not change. No money was overspent; the plant in fact spent $2,000 less than budget. The real loss from lower output is the contribution on any tiles not sold, which belongs in the sales-volume variance.',
  },
  {
    id: 'f12-m3-11', lesson: 'standard-costing', type: 'journal', kind: 'applied', chart: 'f12', date: '2030-09-16',
    prompt: `Suppose that on 16 September 2030 Lantern (fictional) buys ${n(BG.bags)} one-kilogram bags on account at ${usd(BG.ap, 2)} each. Their standard price is ${usd(BG.sp, 2)}, and Lantern isolates price variances at purchase. Record the purchase.`,
    accounts: ['Raw Materials—Packaging', 'Materials Price Variance', 'Materials Usage Variance', 'Accounts Payable', 'Work in Process—Packing', 'Cash'],
    lines: [{ acct: 'Raw Materials—Packaging', dr: r2(BG.bags * BG.sp) }, { acct: 'Materials Price Variance', dr: r2(bg.price) }, { acct: 'Accounts Payable', cr: r2(BG.bags * BG.ap) }],
    solution: `Debit Raw Materials—Packaging ${usd(BG.bags * BG.sp, 2)}, the bags at standard; debit Materials Price Variance ${usd(bg.price, 2)}, unfavourable and so an extra cost; credit Accounts Payable ${usd(BG.bags * BG.ap, 2)}, what the supplier is owed. The bags sit in stock at standard from now on, so any usage variance later will carry no price effect.`,
  },
];
