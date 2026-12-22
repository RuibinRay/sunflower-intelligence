// standard-costing.ex.js — F12 · Standard costing: widgets, practice and the knowledge check (answer keys live here).
// Lantern figures from case.js (GREEN, STANDARDS, ACTUAL_2030, DERIVED.actual); every num item's `check` recomputes
// its answer by hand from the figures its prompt gives. Businesses other than Lantern are fictional.
import { GREEN, STANDARDS, ACTUAL_2030 as AC, DERIVED as D } from './case.js?v=49';

const f0 = (x) => Math.round(x).toLocaleString('en-US');
const f1 = (x) => x.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const f3 = (x) => x.toLocaleString('en-US', { minimumFractionDigits: 3, maximumFractionDigits: 3 });
const f2 = (x) => x.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const r2 = (x) => Math.round(x * 100) / 100;
const lab = (x) => (Math.abs(x) < 0.005 ? '$0.00' : `$${f2(Math.abs(x))} ${x > 0 ? 'U' : 'F'}`);   // positive = unfavourable
const A = D.actual, MAT = A.materials, HBV = A.hbMixYield, LAB = A.labour, VOH = A.voh, FOH = A.foh;
const kg = A.kg, SH = A.standardHours, shPerKg = SH / kg;
const fohBudget = Object.values(STANDARDS.foh).reduce((s, x) => s + x, 0);
const fohActual = Object.values(AC.foh).reduce((s, x) => s + x, 0);
const outGrid = Array.from({ length: 13 }, (_, i) => 3_500 + 250 * i);

export const widgets = {
  'sv-foh': {
    type: 'formula', title: 'The roastery’s fixed overhead: budget, applied and actual',
    intro: `Lantern budgeted $${f0(fohBudget)} of fixed roasting overhead for 2030 and set its rate on a denominator of ${f0(STANDARDS.denominatorKg)} kg. It roasted ${f0(kg)} kg and spent $${f0(fohActual)} (fictional).`,
    inputs: [
      { id: 'kg', label: 'Roasted kg produced', min: 3_500, max: 6_500, step: 50, value: kg, fmt: 'int', unit: 'kg' },
      { id: 'actual', label: 'Actual fixed overhead', min: 55_000, max: 75_000, step: 100, value: fohActual, fmt: 'money' },
      { id: 'denom', label: 'Denominator used to set the rate', min: 4_000, max: 6_000, step: 100, value: STANDARDS.denominatorKg, fmt: 'int', unit: 'kg' },
    ],
    compute: (v) => {
      const rate = fohBudget / v.denom, applied = rate * v.kg;
      const spending = v.actual - fohBudget, volume = fohBudget - applied, total = v.actual - applied;
      return {
        headline: { label: 'Production-volume variance', value: lab(volume) },
        rows: [
          ['Predetermined rate ($ a kg)', `$${f2(rate)}`],
          ['Fixed overhead applied', `$${f0(applied)}`],
          ['Spending variance (actual − budget)', lab(spending)],
          ['Volume variance (budget − applied)', lab(volume)],
          [total > 0 ? 'Under-applied overhead' : 'Over-applied overhead', `$${f0(Math.abs(total))}`],
        ],
        note: volume < 0
          ? `Output is above the denominator, so more kilograms absorbed the budget than it holds. The ${lab(volume)} is not a saving: actual spending is ${spending > 0 ? `$${f0(spending)} above` : spending < 0 ? `$${f0(-spending)} below` : 'equal to'} the budget whatever the output.`
          : volume > 0
            ? `Output is below the denominator, so part of the budget was not absorbed by products. The ${lab(volume)} measures idle capacity in accounting terms, not overspending.`
            : 'Output equals the denominator: the budget is absorbed exactly and only the spending variance remains.',
        chart: { kind: 'line', x: { label: 'Roasted kg', values: outGrid },
          series: [
            { name: 'Budgeted fixed overhead ($)', values: outGrid.map(() => Math.round(fohBudget)) },
            { name: 'Applied at the rate ($)', values: outGrid.map((q) => Math.round(rate * q)) },
            { name: 'Actual fixed overhead ($)', values: outGrid.map(() => Math.round(v.actual)) },
          ],
          y: { label: '$' } },
      };
    },
  },
  'sv-labour': {
    type: 'formula', title: 'Roastery labour and variable overhead variances',
    intro: `Standards: $${f2(STANDARDS.labourRate)} an hour, and variable overhead at $${f2(STANDARDS.vohRate)} a direct-labour hour; in 2030’s mix of bag sizes the standard is ${shPerKg.toFixed(4)} hours a roasted kg. Actual variable overhead is held at $${f0(AC.voh)}.`,
    inputs: [
      { id: 'hours', label: 'Actual hours worked', min: 500, max: 700, step: 1, value: AC.labour.hours, fmt: 'int', unit: 'hours' },
      { id: 'rate', label: 'Actual wage rate', min: 23, max: 28, step: 0.1, value: AC.labour.rate, fmt: 'money' },
      { id: 'kg', label: 'Roasted kg produced', min: 4_500, max: 6_000, step: 50, value: kg, fmt: 'int', unit: 'kg' },
    ],
    compute: (v) => {
      const sh = shPerKg * v.kg, sr = STANDARDS.labourRate, vr = STANDARDS.vohRate;
      const rateV = (v.rate - sr) * v.hours, effV = (v.hours - sh) * sr;
      const vohS = AC.voh - vr * v.hours, vohE = (v.hours - sh) * vr;
      return {
        headline: { label: 'Total labour variance', value: lab(rateV + effV) },
        rows: [
          ['Standard hours for the output', f1(sh)],
          ['Labour rate variance', lab(rateV)],
          ['Labour efficiency variance', lab(effV)],
          ['Variable overhead spending variance', lab(vohS)],
          ['Variable overhead efficiency variance', lab(vohE)],
        ],
        note: Math.sign(r2(effV)) === Math.sign(r2(vohE)) && Math.abs(effV) >= 0.005
          ? 'The variable overhead efficiency variance always has the same sign as labour efficiency: it follows the hours, the base overhead is applied on.'
          : 'Hours equal the standard for this output, so neither efficiency variance arises.',
        chart: { kind: 'bar', x: { label: 'Variance', values: ['Rate', 'Efficiency', 'VOH spending', 'VOH efficiency'] },
          series: [{ name: 'Variance ($, + = unfavourable)', values: [rateV, effV, vohS, vohE].map(r2) }],
          y: { label: '$' } },
      };
    },
  },
};

// ---- exercise figures
const bake = { loaves: 8_000, sq: 0.55, sp: 0.90, bought: 4_600, used: 4_500, ap: 0.95 };
const bakeSQ = bake.loaves * bake.sq;
const print = { budget: 120_000, denomHours: 20_000, units: 9_000, hoursPerUnit: 2, actual: 118_500 };
const printRate = print.budget / print.denomHours, printApplied = printRate * print.units * print.hoursPerUnit;
const kelp = { hours: 2_000, rate: 19.5, sr: 20 };
const GA = A.greenUsed, GS = A.greenStandard;

export const guided = [
  {
    id: 'f12-sv-g1', type: 'steps', kind: 'numerical',
    prompt: `Hearth Bakery (fictional) has a standard of ${bake.sq} kg of flour a loaf at $${f2(bake.sp)} a kg. In May it baked ${f0(bake.loaves)} loaves, bought ${f0(bake.bought)} kg of flour at $${f2(bake.ap)} and used ${f0(bake.used)} kg. It isolates the price variance at purchase.`,
    steps: [
      { id: 'f12-sv-g1a', type: 'num', kind: 'numerical', prompt: 'What is the standard quantity of flour allowed (kg)?', answer: bakeSQ, check: () => 8_000 * 0.55, unit: 'kg', places: 0, tol: 0.5,
        wrong: [{ value: bake.used, say: 'That is the actual quantity used. The standard is for the loaves actually baked: loaves × kg a loaf.' }], hints: ['Actual output × standard quantity per unit.'] },
      { id: 'f12-sv-g1b', type: 'num', kind: 'numerical', prompt: 'What is the materials price variance at purchase ($, size only)?', answer: r2((bake.ap - bake.sp) * bake.bought), check: () => 0.05 * 4_600, unit: '$', places: 2, tol: 0.01,
        wrong: [{ value: r2((bake.ap - bake.sp) * bake.used), say: 'That is the price variance at use. At purchase, multiply by the quantity bought.' }, { value: r2((bake.ap - bake.sp) * bakeSQ), say: 'The price variance uses an actual quantity, not the standard quantity.' }],
        hints: ['(AP − SP) × quantity purchased.'] },
      { id: 'f12-sv-g1c', type: 'num', kind: 'numerical', prompt: 'What is the materials usage variance ($, size only)?', answer: r2((bake.used - bakeSQ) * bake.sp), check: () => 100 * 0.9, unit: '$', places: 2, tol: 0.01,
        wrong: [{ value: r2((bake.used - bakeSQ) * bake.ap), say: 'Value the extra kilograms at the standard price, so the usage variance carries no price effect.' }, { value: r2((bake.bought - bakeSQ) * bake.sp), say: 'Usage compares the quantity used, not bought, with the standard.' }],
        hints: ['(AQ used − SQ) × SP.'] },
      { id: 'f12-sv-g1d', type: 'mc', kind: 'conceptual', prompt: 'Why can the price variance at purchase differ from the price variance at use?', options: ['The usage variance absorbs part of the price change', 'The standard price is reset at each purchase', 'Flour bought but not yet used is priced too', 'Price variances at use are valued at standard cost'],
        answer: 2, feedback: { 0: 'The usage variance is the same under both methods; it is valued at standard price.', 1: 'The standard price stays fixed for the period; that is what makes the comparison possible.', 3: 'Both price variances compare actual and standard prices; only the quantity they multiply differs.' },
        hints: ['Compare 4,600 kg bought with 4,500 kg used.'] },
    ],
    solution: `SQ = ${f0(bake.loaves)} × ${bake.sq} = ${f0(bakeSQ)} kg. Price at purchase = ($${f2(bake.ap)} − $${f2(bake.sp)}) × ${f0(bake.bought)} = $${f2((bake.ap - bake.sp) * bake.bought)} U. Usage = (${f0(bake.used)} − ${f0(bakeSQ)}) × $${f2(bake.sp)} = $${f2((bake.used - bakeSQ) * bake.sp)} U. The ${f0(bake.bought - bake.used)} kg left in stock carry their price variance from the day they were bought.`,
  },
  {
    id: 'f12-sv-g2', type: 'steps', kind: 'numerical',
    prompt: `In 2030 Lantern’s roastery team worked ${f0(AC.labour.hours)} hours at $${f2(AC.labour.rate)}. The standard allowed ${f1(SH)} hours for the output at $${f2(STANDARDS.labourRate)} an hour.`,
    steps: [
      { id: 'f12-sv-g2a', type: 'num', kind: 'numerical', prompt: 'What is the labour rate variance ($, size only)?', answer: r2(LAB.rate), check: () => (25.6 - 25) * 590, unit: '$', places: 2, tol: 0.01,
        wrong: [{ value: r2((AC.labour.rate - STANDARDS.labourRate) * SH), say: 'Multiply the rate difference by the actual hours worked, not the standard hours.' }], hints: ['(AR − SR) × AH.'] },
      { id: 'f12-sv-g2b', type: 'num', kind: 'numerical', prompt: 'What is the labour efficiency variance ($, size only)?', answer: r2(LAB.efficiency), check: () => (590 - 566.6) * 25, unit: '$', places: 2, tol: 0.01,
        wrong: [{ value: r2((AC.labour.hours - SH) * AC.labour.rate), say: 'Value the extra hours at the standard rate, so that the efficiency variance has no rate effect in it.' }], hints: ['(AH − SH) × SR.'] },
    ],
    solution: `Rate = ($${f2(AC.labour.rate)} − $${f2(STANDARDS.labourRate)}) × ${f0(AC.labour.hours)} = $${f2(LAB.rate)} U. Efficiency = (${f0(AC.labour.hours)} − ${f1(SH)}) × $${f2(STANDARDS.labourRate)} = $${f2(LAB.efficiency)} U. Together $${f2(LAB.total)} U: actual wages $${f2(AC.labour.hours * AC.labour.rate)} less standard $${f2(SH * STANDARDS.labourRate)}.`,
  },
  {
    id: 'f12-sv-g3', type: 'mc', kind: 'conceptual',
    prompt: `Lantern’s 2030 production-volume variance is $${f0(-FOH.volume)} F. What does it mean?`,
    options: [
      `Fixed overhead cost $${f0(-FOH.volume)} less than budgeted`,
      'The roastery used its fixed resources more efficiently per hour',
      'Fixed overhead should be treated as a variable cost next year',
      `Output above the ${f0(STANDARDS.denominatorKg)} kg denominator absorbed more overhead`,
    ],
    answer: 3,
    feedback: { 0: `Actual fixed overhead was $${f0(fohActual)}, $${f0(FOH.spending)} more than the budget. The volume variance is not about spending.`, 1: 'The volume variance says nothing about efficiency: it compares budgeted with applied overhead, and applied overhead depends only on output.', 2: 'The cost is still fixed; the variance arises because a fixed cost was spread with a per-kg rate.' },
    hints: ['Volume variance = budgeted − applied. What makes applied overhead rise?'],
    solution: `Applied = $${f2(FOH.applied / kg)} × ${f0(kg)} = $${f0(FOH.applied)}, $${f0(-FOH.volume)} more than the $${f0(fohBudget)} budget, because ${f0(kg - STANDARDS.denominatorKg)} kg more than the denominator were produced. No cost was saved.`,
  },
  {
    id: 'f12-sv-g4', type: 'num', kind: 'numerical',
    prompt: `House Blend used ${f3(HBV.actualInput)} green kg in 2030; the standard for its output was ${f2(HBV.standardInput)} kg. The standard mix costs $9.41 a green kg at standard prices. What is the materials yield variance ($, size only)?`,
    answer: r2(HBV.yield), check: () => (2_873.925 - 2_838.15) * 9.41, unit: '$', places: 2, tol: 0.05,
    wrong: [{ value: r2(HBV.usage), say: 'That is the whole usage variance for House Blend, mix included. The yield variance values only the extra total input at the standard mix price.' }, { value: r2((HBV.actualInput - HBV.standardInput) * 8.2), say: 'Use the standard price of the whole mix ($9.41), not Brazil’s price alone.' }],
    hints: ['Yield = (total actual input − total standard input) × standard price per kg of the standard mix.'],
    solution: `(${f3(HBV.actualInput)} − ${f2(HBV.standardInput)}) × $9.41 = $${f2(HBV.yield)} U.`,
  },
];

export const independent = [
  {
    id: 'f12-sv-i1', type: 'num', kind: 'numerical',
    prompt: `In 2030 the roastery used ${f2(GA.Colombia)} kg of green Colombia; the standard for its output was ${f2(GS.Colombia)} kg, at $${f2(GREEN.prices.Colombia)} a kg. What is Colombia’s usage variance ($, size only)?`,
    answer: r2((r2(GA.Colombia) - r2(GS.Colombia)) * GREEN.prices.Colombia), check: () => (1_357.13 - 1_304.54) * 10.4, unit: '$', places: 2, tol: 0.1,
    wrong: [{ value: r2((GA.Colombia - GS.Colombia) * AC.greenPrices.Colombia), say: 'Value the extra kilograms at the standard price ($10.40), not the actual price.' }, { value: r2((AC.greenPrices.Colombia - GREEN.prices.Colombia) * GA.Colombia), say: 'That is Colombia’s price variance.' }],
    solution: `(${f2(GA.Colombia)} − ${f2(GS.Colombia)}) × $${f2(GREEN.prices.Colombia)} = $${f2((r2(GA.Colombia) - r2(GS.Colombia)) * GREEN.prices.Colombia)} U (the lesson’s table, from unrounded kilograms, shows $${f2(MAT.byOrigin.Colombia.usage)}). Most of it is House Blend’s second-quarter recipe, which used more Colombia.`,
  },
  {
    id: 'f12-sv-i2', type: 'journal', kind: 'applied', chart: 'f12', date: '2030-12-31',
    prompt: `Record Lantern’s summary direct-labour entry for 2030 under standard costing: ${f0(AC.labour.hours)} hours at $${f2(AC.labour.rate)} are owed to the team, and work in process is charged with ${f1(SH)} standard hours at $${f2(STANDARDS.labourRate)}.`,
    accounts: ['Work in Process—Roasting', 'Labour Variances', 'Wages Payable', 'Wages Expense', 'Manufacturing Overhead', 'Cash'],
    lines: [{ acct: 'Work in Process—Roasting', dr: r2(SH * STANDARDS.labourRate) }, { acct: 'Labour Variances', dr: r2(LAB.total) }, { acct: 'Wages Payable', cr: r2(AC.labour.hours * AC.labour.rate) }],
    hints: ['Work in process is charged at standard: SH × SR.', 'The liability is actual: AH × AR. The difference is the labour variance; which side?'],
    solution: `Debit Work in Process—Roasting $${f2(SH * STANDARDS.labourRate)}; debit Labour Variances $${f2(LAB.total)} (unfavourable, like an extra cost); credit Wages Payable $${f2(AC.labour.hours * AC.labour.rate)}.`,
  },
  {
    id: 'f12-sv-i3', type: 'num', kind: 'numerical',
    prompt: `Copperline Printing (fictional) budgets fixed overhead of $${f0(print.budget)} and applies it on ${f0(print.denomHours)} standard machine hours. Each job unit takes ${print.hoursPerUnit} standard hours. It produced ${f0(print.units)} units and spent $${f0(print.actual)}. What is the production-volume variance ($, size only)?`,
    answer: print.budget - printApplied, check: () => 120_000 - 6 * 18_000, unit: '$', places: 0, tol: 0.5,
    wrong: [{ value: print.budget - print.actual, say: 'That is the spending variance (here favourable). The volume variance compares budget with applied overhead.' }, { value: print.actual - printApplied, say: 'That is the total under-applied overhead, spending and volume together.' }],
    solution: `Rate = $${f0(print.budget)} ÷ ${f0(print.denomHours)} = $${f2(printRate)} an hour. Applied = ${f0(print.units * print.hoursPerUnit)} × $${f2(printRate)} = $${f0(printApplied)}. Volume = $${f0(print.budget)} − $${f0(printApplied)} = $${f0(print.budget - printApplied)} U: output fell short of the denominator. Spending was $${f0(print.budget - print.actual)} F.`,
  },
  {
    id: 'f12-sv-i4', type: 'classify', kind: 'conceptual',
    prompt: 'Who should answer for each of Lantern’s 2030 variances?',
    items: [
      `Materials price variance, $${f0(MAT.price)} U`,
      `Materials usage variance, $${f0(MAT.usage)} U`,
      `Labour efficiency variance, $${f0(LAB.efficiency)} U`,
      `Production-volume variance, $${f0(-FOH.volume)} F`,
      `Fixed overhead spending variance, $${f0(FOH.spending)} U, mostly maintenance after the burner fault`,
    ],
    categories: ['Purchasing', 'The roastery (Kwame)', 'No one: a reconciling item'],
    answer: [0, 1, 1, 2, 1],
    feedback: { 0: 'Green prices are set by Greenhaven and the futures market; buying is purchasing’s responsibility, not the roaster’s.', 1: 'Yield and the scorched batches happen on the roaster.', 2: 'Hours worked per kilogram are managed in the roastery.', 3: 'The volume variance follows from the denominator choice and output; it is not a measure of anyone’s control of cost.', 4: 'Maintenance on the roaster is a roastery cost, though one fault drove most of it.' },
    solution: 'Price → purchasing; usage, efficiency and spending on the roaster → the roastery; the volume variance → no one, it reconciles budgeted and applied overhead.',
  },
  {
    id: 'f12-sv-i5', type: 'mc', kind: 'applied',
    prompt: `Hollis suggests changing the 2031 yield standard from ${GREEN.standardYield} to 2030’s actual ${AC.yield}, “so the roastery stops showing a usage variance”. What is the best response?`,
    options: [
      'Agree: a standard should equal last year’s actual',
      'Use an ideal standard of 1.15 to push for improvement',
      `Keep ${GREEN.standardYield}: 2030 included a one-off fault`,
      'Drop the yield standard and report green cost only',
    ],
    answer: 2,
    feedback: { 0: 'Last year’s actual includes its inefficiencies, here a burner fault and a new machine; building them in creates slack.', 1: 'An ideal standard below anything the trials achieved produces unfavourable variances every month, which people learn to ignore.', 3: 'Without a yield standard Lantern could not separate price from usage, its largest controllable cost.' },
    solution: `The trial roasts supported ${GREEN.standardYield}; 2030’s ${AC.yield} included ${AC.scorched.greenKg} kg lost in scorched batches. Keeping the attainable standard keeps the usage variance a useful signal.`,
  },
  {
    id: 'f12-sv-i6', type: 'short', kind: 'applied',
    prompt: `Hollis reads the year-end reconciliation and says: “The $${f0(-FOH.volume)} favourable volume variance shows Kwame saved money on overhead.” Write a reply to Hollis of three or four sentences.`,
    rubric: ['States that the volume variance compares budgeted with applied fixed overhead, not with actual spending.', `States that actual fixed overhead was $${f0(FOH.spending)} above budget (unfavourable spending).`, 'Explains that the favourable figure comes from output above the 5,000 kg denominator.', 'Notes that the real benefit of extra output is its contribution, and that over-producing for stock would also raise this variance.'],
    model: `No money was saved: fixed overhead was $${f0(fohActual)}, $${f0(FOH.spending)} more than budgeted. The volume variance compares the $${f0(fohBudget)} budget with the $${f0(FOH.applied)} applied to ${f0(kg)} kg at $${f2(FOH.applied / kg)} a kg; it is favourable only because the roastery produced ${f0(kg - STANDARDS.denominatorKg)} kg more than the ${f0(STANDARDS.denominatorKg)} kg used to set the rate. The benefit of those kilograms is their contribution, already in the sales-volume variance. If we rewarded the volume variance, roasting for stock would look like good performance.`,
    solution: 'Separate the spending variance (a cost measure) from the volume variance (a reconciling item).',
  },
];

export const check = [
  {
    id: 'f12-sv-k1', type: 'mc', kind: 'conceptual',
    prompt: 'What distinguishes an attainable standard from an ideal one?',
    options: [
      'It is set by managers rather than engineers',
      'It allows for normal waste and downtime',
      'It is revised every month to match actual results',
      'It applies to labour but not to materials',
    ],
    answer: 1,
    feedback: { 0: 'Either kind can be set by anyone; the difference is the conditions assumed.', 2: 'Revising standards to match actuals would remove the variances that make them useful.', 3: 'Both kinds apply to every input.' },
    solution: 'An ideal standard assumes perfect conditions; an attainable standard can be met by efficient work under normal conditions.',
  },
  {
    id: 'f12-sv-k2', type: 'num', kind: 'numerical',
    prompt: `Kelp & Co (fictional) paid its packers for ${f0(kelp.hours)} hours at $${f2(kelp.rate)} an hour; the standard rate is $${f2(kelp.sr)}. What is the labour rate variance ($, size only)?`,
    answer: r2((kelp.sr - kelp.rate) * kelp.hours), check: () => 0.5 * 2_000, unit: '$', places: 0, tol: 0.5,
    wrong: [{ value: r2(kelp.rate * kelp.hours), say: 'That is the actual wage bill. The rate variance is only the rate difference × actual hours.' }, { value: 0.5, say: 'Multiply the $0.50 difference by the hours worked.' }],
    solution: `($${f2(kelp.sr)} − $${f2(kelp.rate)}) × ${f0(kelp.hours)} = $${f0((kelp.sr - kelp.rate) * kelp.hours)}, favourable.`,
  },
  {
    id: 'f12-sv-k3', type: 'num', kind: 'numerical',
    prompt: `Lantern applied fixed overhead at $${f2(FOH.applied / kg)} to each of the ${f0(kg)} kg it roasted in 2030 and spent $${f0(fohActual)}. By how much was fixed overhead over-applied ($)?`,
    answer: r2(-FOH.total), check: () => 12.6 * 5_300 - 65_400, unit: '$', places: 0, tol: 0.5,
    wrong: [{ value: r2(-FOH.volume), say: 'That is the volume variance alone. Over-applied overhead is applied − actual: volume and spending together.' }, { value: r2(FOH.spending), say: 'That is the spending variance. Compare applied with actual overhead.' }],
    solution: `$${f2(FOH.applied / kg)} × ${f0(kg)} = $${f0(FOH.applied)} applied; $${f0(FOH.applied)} − $${f0(fohActual)} = $${f0(-FOH.total)} over-applied (volume $${f0(-FOH.volume)} F less spending $${f0(FOH.spending)} U).`,
  },
  {
    id: 'f12-sv-k4', type: 'mc', kind: 'conceptual',
    prompt: `Lantern’s 2030 materials price variance is $${f2(MAT.priceAtPurchase)} U at purchase and $${f2(MAT.price)} U at use. What explains the difference?`,
    options: [
      'A different standard price is used at purchase',
      'The usage variance is included at purchase',
      'The scorched batches are excluded at use',
      'Each origin’s stock changed, so bought ≠ used',
    ],
    answer: 3,
    feedback: { 0: 'The standard price is the same; only the quantity multiplied differs.', 1: 'The usage variance is the same under both methods and is reported separately.', 2: 'The scorched coffee was used, so it is in the quantity used.' },
    solution: `At purchase the variance is on ${f1(Object.values(A.greenPurchased).reduce((s, x) => s + x, 0))} kg bought; at use, on ${f1(Object.values(GA).reduce((s, x) => s + x, 0))} kg used. Origin by origin the quantities differ: Lantern built up Brazil, whose price rose most, and ran the others down. The difference, $${f2(MAT.priceAtPurchase - MAT.price)}, is the price variance on those stock changes.`,
  },
  {
    id: 'f12-sv-k5', type: 'mc', kind: 'applied',
    prompt: `House Blend’s mix variance was $${f2(HBV.mix)} U after Kwame roasted ${f0(AC.hbMix.roastedKg)} kg at a 50/35/15 recipe when a Brazil shipment was late. How should Ana read it?`,
    options: [
      'A cost of keeping House Blend in stock',
      'Evidence that Kwame ignores the standard recipe',
      'A saving, since Colombia roasts with a better yield',
      'An error: blends cannot have a mix variance',
    ],
    answer: 0,
    feedback: { 1: 'The substitution was a response to a supply problem for one quarter; the rest of the year used the standard recipe.', 2: 'The mix variance is unfavourable because Colombia costs more than Brazil; yield is measured separately.', 3: 'Any product made from substitutable inputs can have a mix variance.' },
    solution: `Colombia ($${f2(GREEN.prices.Colombia)}) replaced some Brazil ($${f2(GREEN.prices.Brazil)}), so the blend cost more: $${f2(HBV.mix)}. Running out of House Blend would have cost far more in lost contribution, so it is a reasonable, explained variance.`,
  },
  {
    id: 'f12-sv-k6', type: 'num', kind: 'numerical',
    prompt: `Variable overhead is applied at $${f2(STANDARDS.vohRate)} a direct-labour hour. The roastery worked ${f0(AC.labour.hours)} hours; the standard for its output was ${f1(SH)}. What is the variable overhead efficiency variance ($, size only)?`,
    answer: r2(VOH.efficiency), check: () => (590 - 566.6) * 6, unit: '$', places: 2, tol: 0.01,
    wrong: [{ value: r2(VOH.spending), say: 'That is the spending variance: actual variable overhead − rate × actual hours.' }, { value: r2(LAB.efficiency), say: 'That is the labour efficiency variance, at the wage rate. Use the overhead rate.' }],
    solution: `(${f0(AC.labour.hours)} − ${f1(SH)}) × $${f2(STANDARDS.vohRate)} = $${f2(VOH.efficiency)} U.`,
  },
];
