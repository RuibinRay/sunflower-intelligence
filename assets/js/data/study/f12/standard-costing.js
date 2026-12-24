// standard-costing.js — F12 · Standard costing. Content only; exercises are in standard-costing.ex.js.
// Figures from case.js: GREEN, PRODUCTS, FORMATS, STANDARDS, costCard, ACTUAL_2030 (output, green prices, the yield,
// the scorched lot, House Blend's Q2 recipe, labour, overhead) and DERIVED.actual (the engine's variances and the
// roastery's level-2 report). Every variance is recomputed below by hand from ACTUAL_2030 and restated in `checks`.
// The journal entries use the F12 chart (113, 117, 201, 210, 511, 513, 514, 516, 517). The pasta maker and the
// furniture workshop in the examples are fictional and live only here.
import { GREEN, PRODUCTS, FORMATS, STANDARDS, ACTUAL_2030 as AC, BUDGET_2030 as B, WHOLESALE_TERMS as WT, costCard, DERIVED as D } from './case.js?v=51';
import * as M from '../../../core/managerial.js?v=51';

const f0 = (x) => Math.round(x).toLocaleString('en-US');
const f1 = (x) => x.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const f3 = (x) => x.toLocaleString('en-US', { minimumFractionDigits: 3, maximumFractionDigits: 3 });
const f2 = (x) => x.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const m0 = (x) => `${x < 0 ? '−' : ''}$${f0(Math.abs(x))}`;
const m2 = (x) => `${x < 0 ? '−' : ''}$${f2(Math.abs(x))}`;
const vf = (x) => (Math.abs(x) < 0.005 ? '—' : `${f2(Math.abs(x))} ${x > 0 ? 'U' : 'F'}`);      // engine sign: positive = unfavourable
const vf0 = (x) => (Math.abs(x) < 0.5 ? '—' : `${f0(Math.abs(x))} ${x > 0 ? 'U' : 'F'}`);
const sum = (a) => a.reduce((s, x) => s + x, 0);
const c2 = (x) => Math.round(x * 100) / 100;

// ---- independent recomputation from ACTUAL_2030 and the standards
const O = Object.keys(GREEN.prices);
const kg = sum(AC.lines.map((l) => l.kg));
const hbKg = sum(AC.lines.filter((l) => l.product === 'HB').map((l) => l.kg));
const roastedBy = (o) => sum(AC.lines.map((l) => l.kg * (PRODUCTS[l.product].recipe[o] ?? 0)));          // roasted kg of each origin at standard recipes
const recipeShift = (o) => AC.hbMix.roastedKg * ((AC.hbMix.recipe[o] ?? 0) - (PRODUCTS.HB.recipe[o] ?? 0));
const SQ = Object.fromEntries(O.map((o) => [o, GREEN.standardYield * roastedBy(o)]));
const AQ = Object.fromEntries(O.map((o) => [o, AC.yield * (roastedBy(o) + recipeShift(o))]));
const SP = GREEN.prices, AP = AC.greenPrices;
const priceO = Object.fromEntries(O.map((o) => [o, (AP[o] - SP[o]) * AQ[o]]));
const usageO = Object.fromEntries(O.map((o) => [o, (AQ[o] - SQ[o]) * SP[o]]));
const priceH = sum(O.map((o) => priceO[o])), usageH = sum(O.map((o) => usageO[o]));
const AQt = sum(O.map((o) => AQ[o])), SQt = sum(O.map((o) => SQ[o]));
const purchased = D.actual.greenPurchased;                                   // closing stock policy in the case: AQ + closing − opening
const pricePurchH = sum(O.map((o) => (AP[o] - SP[o]) * purchased[o]));
// House Blend mix and yield (by hand)
const hbStdPrice = sum(Object.entries(PRODUCTS.HB.recipe).map(([o, s]) => s * SP[o]));               // per green kg at the standard mix
const hbAQ = Object.fromEntries(Object.keys(PRODUCTS.HB.recipe).map((o) => [o, AC.yield * ((hbKg - AC.hbMix.roastedKg) * PRODUCTS.HB.recipe[o] + AC.hbMix.roastedKg * AC.hbMix.recipe[o])]));
const hbAT = sum(Object.values(hbAQ)), hbST = hbKg * GREEN.standardYield;
const hbMixH = sum(Object.keys(hbAQ).map((o) => (hbAQ[o] - hbAT * PRODUCTS.HB.recipe[o]) * SP[o]));
const hbYieldH = (hbAT - hbST) * hbStdPrice;
const rescorchH = AC.scorched.greenKg / GREEN.standardYield * STANDARDS.roastingHours;   // hours to roast the scorched lot again
const scorchedShare = AC.scorched.greenKg / (AQt - SQt);
// labour and overhead
const hoursPerKg = (f) => STANDARDS.roastingHours + FORMATS[f].packingHours;
const SH = sum(AC.lines.map((l) => l.kg * hoursPerKg(l.format)));
const AH = AC.labour.hours, AR = AC.labour.rate, SR = STANDARDS.labourRate;
const rateH = (AR - SR) * AH, effH = (AH - SH) * SR;
const vohSpendH = AC.voh - STANDARDS.vohRate * AH, vohEffH = (AH - SH) * STANDARDS.vohRate;
const fohBudget = sum(Object.values(STANDARDS.foh)), fohActual = sum(Object.values(AC.foh));
const fohRate = fohBudget / STANDARDS.denominatorKg;
const fohApplied = fohRate * kg, fohSpendH = fohActual - fohBudget, fohVolH = fohBudget - fohApplied;
const fohOverH = fohApplied - fohActual;

// ---- what the page prints (engine)
const A = D.actual, MAT = A.materials, HBV = A.hbMixYield, LAB = A.labour, VOH = A.voh, FOH = A.foh, REP = A.report;
const card = costCard('HB', '1kg');
const qtyText = (l) => { const q = +l.quantity.toFixed(4); return `${q} ${q === 1 && l.unit === 'bags' ? 'bag' : l.unit}`; };
const cardRows = card.lines.map((l) => [l.name.replace('Packaging (1kg)', 'Packaging (1 kg bag)'), qtyText(l), `$${f2(l.price)}`, `$${f2(l.amount)}`]);
const repRow = (n) => REP.rows.find((r) => r.name === n);
const mfgVar = MAT.price + MAT.usage + LAB.rate + LAB.efficiency + VOH.spending + VOH.efficiency + FOH.spending;
const commissionVar = repRow('Commission and trade marketing').flexibleVariance;
const salesPriceVar = repRow('Wholesale revenue').flexibleVariance;
// journal entries (summary entries for 2030, to the cent)
const purchSP = c2(sum(O.map((o) => purchased[o] * SP[o]))), purchAP = c2(purchSP + c2(MAT.priceAtPurchase));   // payables = stock at standard + the variance as printed
const issueSP = c2(sum(O.map((o) => AQ[o] * SP[o]))), stdSP = c2(sum(O.map((o) => SQ[o] * SP[o])));
const labStd = c2(SH * SR), labAct = c2(AH * AR);
const ohApplied = c2(STANDARDS.vohRate * SH + fohApplied), ohActual = c2(AC.voh + fohActual);
const J = [
  { date: '2030-12-31', memo: 'Green coffee bought in 2030 (summary): stock at standard prices, the price variance isolated on purchase.', lines: [{ acct: 'Raw Materials—Green Coffee', dr: purchSP }, { acct: 'Materials Price Variance', dr: c2(purchAP - purchSP) }, { acct: 'Accounts Payable', cr: purchAP }] },
  { date: '2030-12-31', memo: 'Green coffee issued to roasting (summary): standard quantity at standard price into work in process.', lines: [{ acct: 'Work in Process—Roasting', dr: stdSP }, { acct: 'Materials Usage Variance', dr: c2(issueSP - stdSP) }, { acct: 'Raw Materials—Green Coffee', cr: issueSP }] },
  { date: '2030-12-31', memo: 'Direct labour (summary): standard hours at the standard rate into work in process.', lines: [{ acct: 'Work in Process—Roasting', dr: labStd }, { acct: 'Labour Variances', dr: c2(labAct - labStd) }, { acct: 'Wages Payable', cr: labAct }] },
  { date: '2030-12-31', memo: 'Close the year’s over-applied manufacturing overhead to the overhead variances account.', lines: [{ acct: 'Manufacturing Overhead', dr: c2(ohApplied - ohActual) }, { acct: 'Overhead Variances', cr: c2(ohApplied - ohActual) }] },
];
// examples
const PASTA = { output: 10_000, sq: 1.05, sp: 1.20, aq: 10_800, ap: 1.26 };
const pastaV = M.materialVariances({ sq: PASTA.output * PASTA.sq, sp: PASTA.sp, aq: PASTA.aq, ap: PASTA.ap });
const WOOD = { budget: 96_000, denominatorHours: 12_000, outputUnits: 1_600, hoursPerUnit: 8, actual: 99_500 };
const woodV = M.fixedOverheadVariances({ budget: WOOD.budget, actual: WOOD.actual, rate: WOOD.budget / WOOD.denominatorHours, standardBaseForActualOutput: WOOD.outputUnits * WOOD.hoursPerUnit });
const woodRate = WOOD.budget / WOOD.denominatorHours, woodSH = WOOD.outputUnits * WOOD.hoursPerUnit;

export default {
  slug: 'standard-costing',
  title: 'Standard costing and variance analysis',
  blurb: 'Set standards for what a kilogram of roasted coffee should cost, then explain Lantern’s first roasting year against them: the green-coffee price and usage variances, the mix and yield of House Blend’s second-quarter recipe change, labour and overhead variances, and why a favourable fixed-overhead volume variance is not a saving.',
  status: 'reviewed',
  objectives: [
    'Explain how standards are set, distinguish ideal from attainable standards, and build a standard cost card.',
    'Calculate materials price and usage variances, with the price variance at purchase or at usage, and split a usage variance into mix and yield.',
    'Calculate labour rate and efficiency variances and variable overhead spending and efficiency variances.',
    'Calculate fixed overhead spending and production-volume variances, and explain why a favourable volume variance is not a cost saving.',
    'Reconcile budgeted to actual profit through the variances, record standard-cost journal entries, and evaluate the limits of standard costing.',
  ],
  prerequisites: [
    { lesson: 'f12/job-and-process-costing', why: 'Standard costing applies overhead with a predetermined rate, as job and process costing do, and the roastery’s $12.60 a kg rate comes from there.' },
    { lesson: 'f12/flexible-budgets-and-variances', why: 'This lesson splits the roastery’s flexible-budget variance into its price and quantity parts: level 3 of the variance tree.' },
  ],
  case: 'lantern',
  concept: [
    { case: `January 2031. The roastery’s first year is over. Kwame Asante’s roastery produced ${f0(kg)} kg, ${f0(kg - STANDARDS.denominatorKg)} more than the ${f0(STANDARDS.denominatorKg)} kg budget, yet its operating income was ${m0(REP.income.actual)} against a budgeted ${m0(REP.income.static)}. Ana Lim wants to know where the money went: green coffee prices rose early in the year, a burner fault scorched four batches in March, a late Brazil shipment forced a change to House Blend’s recipe in the second quarter, and the roastery paid more for labour than planned. The standards set before the year began make it possible to put a figure on each. (Lantern’s people, suppliers and every figure are fictional.)` },
    { h: 'What a standard is' },
    { p: 'A <g>standard cost</g> is what one unit of output should cost under efficient operating conditions: a standard quantity of each input multiplied by a standard price. Standards turn a budget into a per-unit yardstick. Once the year is over, the standard cost of what was actually produced (the flexible budget for each input) can be compared with what was actually spent, and the difference split into a part caused by paying a different price and a part caused by using a different quantity.' },
    { p: `Standards are set by the people who know each input best. Lantern’s green-coffee prices come from Greenhaven Importers’ 2030 price list; the yield (${GREEN.standardYield} green kg per roasted kg) from Kwame’s trial roasts on Roaster A; the roasting and packing hours from timing the work; the labour rate ($${f2(SR)} an hour) from the payroll budget; and the overhead rates from the overhead budget divided by its base. The result is a <g>standard cost card</g> for each product and bag size.` },
    { table: {
      caption: 'Standard cost card: House Blend, 1 kg bag, 2030 (per roasted kg; fictional)',
      head: ['Input', 'Standard quantity', 'Standard price', 'Standard cost'],
      rows: cardRows,
      foot: [['Standard variable cost', '', '', `$${f2(card.variable)}`], ['Standard full cost', '', '', `$${f2(card.total)}`]],
      align: ['l', 'r', 'r', 'r'],
      note: `Green quantities are the recipe share × ${GREEN.standardYield} (Brazil ${PRODUCTS.HB.recipe.Brazil * 100}% × ${GREEN.standardYield} = ${(PRODUCTS.HB.recipe.Brazil * GREEN.standardYield).toFixed(3)} green kg). Hours are ${STANDARDS.roastingHours} roasting + ${FORMATS['1kg'].packingHours} packing a kg. Fixed overhead is applied at the predetermined rate of $${f2(fohRate)} a roasted kg. Totals are added before rounding, so they can differ by a cent from the lines shown.`,
    } },
    { h: 'Ideal or attainable?' },
    { p: `An <g>ideal standard</g> assumes perfect conditions: no scrap, no breakdowns, no idle time, the best possible yield. An <g>attainable standard</g> allows for normal losses and downtime and can be met by a skilled team working efficiently. Ideal standards produce unfavourable variances every month, which people learn to ignore or which discourage them; attainable ones make an unfavourable variance a signal worth reading. Kwame’s trial roasts lost 16% of the green weight on average, a yield of 1 ÷ 0.84 = ${(1 / 0.84).toFixed(4)}, which Kwame rounded to ${GREEN.standardYield}: attainable, but with no slack built in.` },
  ],
  theory: [
    { h: 'The general model' },
    { p: 'Every variable-input variance has the same shape. Take the actual quantity of the input used (AQ) at its actual price (AP), the actual quantity at the standard price (SP), and the standard quantity allowed for the actual output (SQ) at the standard price. The difference between the first two is a <i>price</i> variance; between the last two, a <i>quantity</i> variance. For materials these are the price and usage variances; for labour, the rate and efficiency variances; for variable overhead, the spending and efficiency variances.' },
    { p: 'Two details matter. First, SQ is the standard quantity for the output <i>actually</i> produced, not the budgeted output: comparing with the original budget would mix volume into the quantity variance. Second, the sign convention: a positive variance (actual cost above standard) lowers profit and is unfavourable (U); a negative one is favourable (F).' },
    { h: 'Green coffee: price and usage' },
    { p: `Green coffee prices rose in early 2030 with the coffee futures market, and Greenhaven passed the rise on: Brazil cost $${f2(AP.Brazil)} a kg against a standard $${f2(SP.Brazil)}. The roastery used ${f1(AQt)} green kg to produce ${f0(kg)} roasted kg, an actual yield of ${AC.yield}; the standard allowed ${f0(kg)} × ${GREEN.standardYield} = ${f0(SQt)} kg. The <g>materials price variance</g> is (AP − SP) × AQ and the <g>materials usage variance</g> is (AQ − SQ) × SP, origin by origin:` },
    { table: {
      caption: 'Green coffee variances by origin, 2030 (fictional)',
      head: ['Origin', 'SQ (kg)', 'AQ (kg)', 'SP ($)', 'AP ($)', 'Price variance ($)', 'Usage variance ($)'],
      rows: O.map((o) => [o, f1(SQ[o]), f1(AQ[o]), f2(SP[o]), f2(AP[o]), vf(MAT.byOrigin[o].price), vf(MAT.byOrigin[o].usage)]),
      foot: [['Total', f1(SQt), f1(AQt), '', '', vf(MAT.price), vf(MAT.usage)]],
      align: ['l', 'r', 'r', 'r', 'r', 'r', 'r'],
      note: 'SQ = each origin’s share of the actual output at standard recipes × 1.19. AQ includes House Blend’s second-quarter recipe change and the scorched March batches.',
    } },
    { p: `The price variance, ${m2(MAT.price)} U, is mostly Brazil (${m2(MAT.byOrigin.Brazil.price)} U), the largest component of House Blend and Espresso Roast; Ethiopia was cheaper than standard (${m2(-MAT.byOrigin.Ethiopia.price)} F). Purchasing, not the roastery, answers for it, and the right question is whether the standard was realistic and whether Greenhaven’s prices could have been hedged (F08’s futures contract) or fixed in advance. The usage variance, ${m2(MAT.usage)} U, belongs to the roastery: ${f1(AQt - SQt)} extra green kg at standard prices, ${f0(AC.scorched.greenKg)} of them (${Math.round(scorchedShare * 100)}%) lost in the four scorched March batches, which “Job and process costing” wrote off as an abnormal loss.` },
    { h: 'Price variance at purchase or at use' },
    { p: `Lantern buys green coffee weeks before roasting it and holds ${B.greenWeeks} weeks of stock. If the price variance is measured when coffee is used, the green stock sits in the accounts at actual prices and the variance appears only weeks later, when the coffee is roasted. Most businesses that hold materials isolate the price variance <i>at purchase</i>: (AP − SP) × quantity purchased, with the stock carried at standard prices from then on. Lantern bought ${f1(sum(O.map((o) => purchased[o])))} green kg in 2030, so the price variance at purchase is ${m2(MAT.priceAtPurchase)} U, against ${m2(MAT.price)} U at use; the ${m2(MAT.priceAtPurchase - MAT.price)} difference (from unrounded figures) is the price variance on the change in each origin’s stock. Lantern bought ${f1(purchased.Brazil - AQ.Brazil)} kg more Brazil than it roasted, at $${f2(AP.Brazil - SP.Brazil)} over standard, and ran the other origins down slightly; at use, that Brazil’s variance would wait until it is roasted. (To keep the figures simple, the opening stock is assumed to have cost its standard price, and one 2030 price is used for all the coffee roasted.) The usage variance is the same either way.` },
    { h: 'Mix and yield: House Blend’s second-quarter recipe' },
    { p: `When a product blends several inputs that can substitute for each other, the usage variance can be split. House Blend’s standard recipe is ${Object.entries(PRODUCTS.HB.recipe).map(([o, s]) => `${s * 100}% ${o}`).join(', ')}. In ${AC.hbMix.quarter}, a late Brazil shipment forced Kwame to roast ${f0(AC.hbMix.roastedKg)} kg at ${Object.entries(AC.hbMix.recipe).map(([o, s]) => `${s * 100}% ${o}`).join(', ')}. Colombia costs $${f2(SP.Colombia)} a kg at standard against Brazil’s $${f2(SP.Brazil)}, so the substitution cost money even before any loss in roasting.` },
    { list: [
      `The <g>materials mix variance</g> holds the total input at its actual amount and asks what the change in proportions cost: Σ (actual quantity of each input − total actual input × standard share) × standard price. House Blend used ${f1(hbAT)} green kg in all; at the standard mix that would have been ${f1(hbAT * PRODUCTS.HB.recipe.Brazil)} kg of Brazil, but it was ${f1(hbAQ.Brazil)}. Mix variance: ${m2(HBV.mix)} U.`,
      `The <g>materials yield variance</g> asks what the extra total input cost at the standard mix: (total actual input − total standard input) × the standard price per kg of the standard mix. (${f3(hbAT)} − ${f2(hbST)}) × $${f2(hbStdPrice)} = ${m2(HBV.yield)} U.`,
    ] },
    { p: `Mix + yield = ${m2(HBV.mix)} + ${m2(HBV.yield)} = ${m2(HBV.usage)}, House Blend’s usage variance; the other products’ usage variance makes up the rest of the ${m2(MAT.usage)}. The mix variance is small: one quarter’s substitution on ${f0(AC.hbMix.roastedKg)} kg. The yield variance is larger. Lantern measures yield for the roastery as a whole and charges every product the same ${AC.yield}, so House Blend, ${Math.round(hbKg / kg * 100)}% of the output, carries ${Math.round((hbAT - hbST) / (AQt - SQt) * 100)}% of the year’s extra green coffee. Without the ${f0(AC.scorched.greenKg)} kg scorched, the year’s yield would have been (${f1(AQt)} − ${f0(AC.scorched.greenKg)}) ÷ ${f0(kg)} = ${((AQt - AC.scorched.greenKg) / kg).toFixed(3)}, close to standard. All the scorched batches were House Blend, so measuring yield product by product would charge it more.` },
    { h: 'Labour and variable overhead' },
    { p: `The standard hours allowed for ${f0(kg)} kg in the actual mix of bag sizes were ${f1(SH)}. The team worked ${f0(AH)} hours at $${f2(AR)}, because the 2030 pay review came after the budget was set. The <g>labour rate variance</g> is (AR − SR) × AH = ($${f2(AR)} − $${f2(SR)}) × ${f0(AH)} = ${m2(LAB.rate)} U; the <g>labour efficiency variance</g> is (AH − SH) × SR = (${f0(AH)} − ${f1(SH)}) × $${f2(SR)} = ${m2(LAB.efficiency)} U. Roasting the scorched batches again explains only about ${f0(rescorchH)} of the ${f1(AH - SH)} extra hours (about ${f0(AC.scorched.greenKg / GREEN.standardYield)} roasted kg × ${STANDARDS.roastingHours} hours); Kwame puts most of the rest down to learning a new machine.` },
    { p: `Variable overhead is applied on direct-labour hours at $${f2(STANDARDS.vohRate)}, so its variances mirror labour’s. The <g>variable overhead spending variance</g> is actual variable overhead − rate × AH = $${f0(AC.voh)} − $${f2(STANDARDS.vohRate)} × ${f0(AH)} = ${m2(VOH.spending)} U. The <g>variable overhead efficiency variance</g> is (AH − SH) × rate = ${m2(VOH.efficiency)} U: it says nothing about how carefully gas and electricity were used, only that the base they are applied on (labour hours) ran over. “Activity-based costing” questions whether labour hours are the right base for a roaster’s gas bill at all.` },
    { h: 'Fixed overhead: spending and volume' },
    { p: `Fixed overhead does not have a quantity per unit that can be used efficiently or wastefully, so its variances are different. The <g>fixed overhead spending variance</g> is actual − budgeted fixed overhead: $${f0(fohActual)} − $${f0(fohBudget)} = ${m0(FOH.spending)} U (maintenance after the burner fault, utilities and extra cupping). The <g>production-volume variance</g> is budgeted fixed overhead − fixed overhead applied to the actual output: the roastery applied $${f2(fohRate)} to each of ${f0(kg)} kg, $${f0(FOH.applied)}, against a budget of $${f0(fohBudget)}, so the volume variance is ${m0(-FOH.volume)} F.` },
    { callout: 'warn', title: 'A favourable volume variance is not a saving', html: `Not one dollar of fixed overhead was saved: the roastery spent $${f0(FOH.spending)} <i>more</i> than budgeted. The ${m0(-FOH.volume)} F only says that ${f0(kg - STANDARDS.denominatorKg)} more kilograms than the denominator each absorbed $${f2(fohRate)} of a cost that did not grow, so overhead was over-applied by ${m0(-FOH.total)}. The extra kilograms’ real benefit is their contribution, already counted in the sales-volume variance. Rewarding a manager for a favourable volume variance rewards producing more than needed, and the unsold stock would carry fixed overhead out of the income statement into inventory.` },
    { p: `In the roastery’s level-2 report fixed overhead appears at its budgeted $${f0(fohBudget)} in both the static and the flexible budget, so only the spending variance shows. The volume variance exists only under absorption standard costing, where products carry fixed overhead at a predetermined rate; it is a reconciling item between budgeted and applied overhead, not a measure of performance.` },
    { h: 'From budgeted to actual profit' },
    { p: 'The variances explain, line by line, how the roastery got from its static budget to its actual result. The table starts from the static budget and takes each variance in turn:' },
    { table: {
      caption: 'The roastery, 2030: from budgeted to actual operating income ($; fictional)',
      head: ['', 'Amount', 'Running total'],
      rows: (() => { let t = REP.income.static; const r = [['Static budget operating income', '', f2(t)]];
        const add = (name, v) => { t -= v; r.push([name, vf(v), f2(t)]); };
        add('Sales-volume variance (more kilograms, more wholesale)', REP.income.volumeVariance);
        r.push(['Flexible budget operating income', '', f2(REP.income.flexible)]);
        add('Wholesale sales price variance (Cove Hotels)', salesPriceVar);
        add('Materials price variance (at use)', MAT.price);
        add('Materials usage variance', MAT.usage);
        add('Labour rate variance', LAB.rate);
        add('Labour efficiency variance', LAB.efficiency);
        add('Variable overhead spending variance', VOH.spending);
        add('Variable overhead efficiency variance', VOH.efficiency);
        add('Fixed overhead spending variance', FOH.spending);
        add('Commission and trade marketing', commissionVar);
        return r; })(),
      foot: [['Actual operating income', vf(REP.income.flexibleVariance + REP.income.volumeVariance), f2(REP.income.actual)]],
      align: ['l', 'r', 'r'],
      note: `The flexible-budget variances add to ${vf(REP.income.flexibleVariance)}. Commission is 5% of wholesale revenue, so Cove’s lower price also cut commission slightly. There is no fixed-overhead volume variance in this reconciliation: the flexible budget holds fixed overhead at its budget.`,
    } },
    { p: `The manufacturing variances total ${m2(mfgVar)} U. Of that, ${m2(MAT.price + LAB.rate)} is price (green coffee and wages) and ${m2(mfgVar - MAT.price - LAB.rate)} is usage, efficiency and spending inside the roastery. The higher volume added ${m2(-REP.income.volumeVariance)}, which covered only ${Math.round(-REP.income.volumeVariance / mfgVar * 100)}% of them, so income fell short of the static budget even though output beat it.` },
    { h: 'Standard costs in the accounts' },
    { p: 'Many manufacturers keep standard costs in the ledger: inventory and work in process are carried at standard, and each variance is collected in its own account, closed at the year end to cost of goods sold (or, if large, spread between cost of goods sold and inventory). Lantern’s summary entries for 2030, in the extended chart:' },
    { journal: { caption: 'Standard-cost entries for 2030 (summary; fictional)', entries: J } },
    { p: `The price variance here (${m2(c2(purchAP - purchSP))}) is the one at purchase, because the ledger carries green coffee at standard; the reconciliation above uses the one at use (${m2(MAT.price)}), which belongs to the coffee roasted. The summary puts all labour, packing included, through one work in process account, and leaves out the entries that apply overhead to production and move finished coffee on.` },
    { p: `The overhead entry closes the difference between overhead applied ($${f2(ohApplied)}: variable overhead at $${f2(STANDARDS.vohRate)} on ${f1(SH)} standard hours plus fixed overhead at $${f2(fohRate)} on ${f0(kg)} kg) and overhead incurred ($${f2(ohActual)}). The ${m2(ohApplied - ohActual)} credit is the net of the four overhead variances: ${m2(VOH.spending)} U, ${m2(VOH.efficiency)} U, ${m0(FOH.spending)} U and ${m0(-FOH.volume)} F.` },
    { h: 'Investigating variances, and the limits of standards' },
    { p: `Variances interact. Cheaper or late green coffee can raise the usage variance (a substitute roasts differently); a rushed team saves hours and loses yield; a higher wage can buy fewer, better hours. Kwame’s Q2 substitution traded a ${m2(HBV.mix)} mix variance for keeping House Blend on the shelves, a good decision with an unfavourable label. Before acting, ask: is the variance material? Is it controllable by the person reported on? Is it persistent, or a one-off like the burner fault? Was the standard right?` },
    { p: 'Standard costing has critics. It was designed for long runs of identical products, where inputs are stable and labour is a large share of cost. In businesses that change products quickly, or where overhead dominates, labour-efficiency variances matter little and can push managers to over-produce to look efficient. Standards can go stale within a year (green-coffee prices move daily), and a focus on price variances can tempt buyers to accept cheaper, poorer materials. Lantern keeps standards because green coffee and yield really are the roastery’s largest controllable costs, but reviews prices quarterly and reports quality (cupping scores, customer returns) alongside the variances, as “Balanced scorecard and control systems” recommends.' },
  ],
  formulas: [
    { id: 'sv-materials', name: 'Materials price and usage variances',
      tex: String.raw`\text{Price} = (AP - SP) \times AQ, \qquad \text{Usage} = (AQ - SQ) \times SP`,
      where: [[String.raw`AP, SP`, 'Actual and standard price per unit of material', '$'], [String.raw`AQ`, 'Actual quantity used (for the price variance at purchase: quantity purchased)', 'kg'], [String.raw`SQ`, 'Standard quantity allowed for the actual output', 'kg']],
      note: 'Positive = unfavourable. Price + usage = AQ × AP − SQ × SP when the price variance is measured at use.' },
    { id: 'sv-mix-yield', name: 'Materials mix and yield variances',
      tex: String.raw`\text{Mix} = \sum_i \left(AQ_i - AQ \times s_i\right) SP_i, \qquad \text{Yield} = (AQ - SQ) \times \overline{SP}_s`,
      where: [[String.raw`AQ_i`, 'Actual quantity of input i', 'kg'], [String.raw`AQ, SQ`, 'Total actual and total standard input for the actual output', 'kg'], [String.raw`s_i`, 'Standard share of input i in the mix', ''], [String.raw`SP_i`, 'Standard price of input i', '$ per kg'], [String.raw`\overline{SP}_s`, 'Standard price per kg of the standard mix, Σ sᵢ × SPᵢ', '$ per kg']],
      note: 'Mix + yield = the usage variance for the blended inputs.' },
    { id: 'sv-labour', name: 'Labour and variable overhead variances',
      tex: String.raw`\begin{aligned} \text{Rate} &= (AR - SR)\,AH & \text{Efficiency} &= (AH - SH)\,SR \\ \text{VOH spending} &= \text{Actual VOH} - r \times AH & \text{VOH efficiency} &= (AH - SH)\,r \end{aligned}`,
      where: [[String.raw`AR, SR`, 'Actual and standard wage rate', '$ per hour'], [String.raw`AH`, 'Actual hours worked', 'hours'], [String.raw`SH`, 'Standard hours allowed for the actual output', 'hours'], [String.raw`r`, 'Variable overhead rate per hour of the base', '$ per hour']] },
    { id: 'sv-foh', name: 'Fixed overhead variances',
      tex: String.raw`\text{Spending} = \text{Actual FOH} - \text{Budgeted FOH}, \qquad \text{Volume} = \text{Budgeted FOH} - \frac{\text{Budgeted FOH}}{\text{Denominator}} \times \text{Standard base for actual output}`,
      where: [[String.raw`\text{Budgeted FOH}`, 'Fixed overhead in the budget', '$'], [String.raw`\text{Denominator}`, 'The budgeted level of the base used to set the rate (Lantern: 5,000 kg)', 'units of base'], [String.raw`\text{Standard base for actual output}`, 'The base allowed for what was produced (Lantern: kg roasted)', 'units of base']],
      note: 'Spending + volume = actual − applied: the under-applied (positive) or over-applied (negative) overhead. A favourable volume variance means output exceeded the denominator, not that costs fell.' },
  ],
  examples: [
    { level: 'simple', title: 'Flour at a pasta maker', fictional: true,
      setup: `Riverside Pasta (fictional) has a standard of ${PASTA.sq} kg of semolina for each kg of dried pasta, at $${f2(PASTA.sp)} a kg. In June it made ${f0(PASTA.output)} kg of pasta and bought and used ${f0(PASTA.aq)} kg of semolina at $${f2(PASTA.ap)} a kg. Calculate the price and usage variances.`,
      steps: [
        `Standard quantity allowed: ${f0(PASTA.output)} × ${PASTA.sq} = ${f0(PASTA.output * PASTA.sq)} kg.`,
        `Price variance: ($${f2(PASTA.ap)} − $${f2(PASTA.sp)}) × ${f0(PASTA.aq)} = $${f2(pastaV.price)} U.`,
        `Usage variance: (${f0(PASTA.aq)} − ${f0(PASTA.output * PASTA.sq)}) × $${f2(PASTA.sp)} = $${f2(pastaV.usage)} U.`,
        `Check: actual cost ${f0(PASTA.aq)} × $${f2(PASTA.ap)} = $${f2(PASTA.aq * PASTA.ap)}; standard cost ${f0(PASTA.output * PASTA.sq)} × $${f2(PASTA.sp)} = $${f2(PASTA.output * PASTA.sq * PASTA.sp)}; difference $${f2(pastaV.total)} = $${f2(pastaV.price)} + $${f2(pastaV.usage)}.`,
      ],
      answer: `Price $${f2(pastaV.price)} U; usage $${f2(pastaV.usage)} U; total $${f2(pastaV.total)} U.`,
      interpretation: 'The buyer answers for the price; production for the extra 300 kg. If the dearer semolina was a better grade bought to cut waste, the two variances should be read together.' },
    { level: 'challenging', title: 'House Blend’s mix and yield', fictional: true,
      setup: `House Blend’s standard is ${Object.entries(PRODUCTS.HB.recipe).map(([o, s]) => `${s * 100}% ${o} ($${f2(SP[o])})`).join(', ')}, at ${GREEN.standardYield} green kg per roasted kg. In 2030 Lantern roasted ${f0(hbKg)} kg of House Blend at an actual yield of ${AC.yield}; ${f0(AC.hbMix.roastedKg)} kg of it used ${Object.entries(AC.hbMix.recipe).map(([o, s]) => `${s * 100}% ${o}`).join(', ')}. Split House Blend’s usage variance into mix and yield.`,
      steps: [
        `Actual input: ${AC.yield} × [(${f0(hbKg)} − ${f0(AC.hbMix.roastedKg)}) × standard shares + ${f0(AC.hbMix.roastedKg)} × Q2 shares]: Brazil ${f2(hbAQ.Brazil)}, Colombia ${f2(hbAQ.Colombia)}, Ethiopia ${f2(hbAQ.Ethiopia)}; total ${f3(hbAT)} kg.`,
        `Standard input for ${f0(hbKg)} kg: ${f0(hbKg)} × ${GREEN.standardYield} = ${f2(hbST)} kg.`,
        `Mix: at the standard shares, ${f2(hbAT)} kg would be ${f2(hbAT * PRODUCTS.HB.recipe.Brazil)} Brazil, ${f2(hbAT * PRODUCTS.HB.recipe.Colombia)} Colombia, ${f2(hbAT * PRODUCTS.HB.recipe.Ethiopia)} Ethiopia. Mix = (${f2(hbAQ.Brazil)} − ${f2(hbAT * PRODUCTS.HB.recipe.Brazil)}) × ${f2(SP.Brazil)} + (${f2(hbAQ.Colombia)} − ${f2(hbAT * PRODUCTS.HB.recipe.Colombia)}) × ${f2(SP.Colombia)} + 0 = $${f2(hbMixH)} U.`,
        `Standard price of the standard mix: ${Object.entries(PRODUCTS.HB.recipe).map(([o, s]) => `${s} × ${f2(SP[o])}`).join(' + ')} = $${f2(hbStdPrice)} a green kg.`,
        `Yield = (${f3(hbAT)} − ${f2(hbST)}) × $${f2(hbStdPrice)} = $${f2(hbYieldH)} U.`,
      ],
      answer: `Mix $${f2(HBV.mix)} U, yield $${f2(HBV.yield)} U; usage $${f2(HBV.usage)} U.`,
      interpretation: 'The recipe change cost about $80: small next to the yield loss. Kwame focuses on yield (the March burner fault and the new machine’s learning curve) rather than on the blend.' },
    { level: 'applied', title: 'A workshop that “saved” fixed overhead', fictional: true,
      setup: `Alder & Pine (fictional), a furniture workshop, budgets fixed overhead of $${f0(WOOD.budget)} for the year and applies it on ${f0(WOOD.denominatorHours)} standard machine hours, at $${f2(woodRate)} an hour. Each table takes ${WOOD.hoursPerUnit} standard machine hours. It made ${f0(WOOD.outputUnits)} tables and spent $${f0(WOOD.actual)} on fixed overhead. The production manager reports a favourable variance and asks for a bonus.`,
      steps: [
        `Standard hours for the actual output: ${f0(WOOD.outputUnits)} × ${WOOD.hoursPerUnit} = ${f0(woodSH)}. Applied: ${f0(woodSH)} × $${f2(woodRate)} = $${f0(woodV.applied)}.`,
        `Spending variance: $${f0(WOOD.actual)} − $${f0(WOOD.budget)} = $${f0(woodV.spending)} U.`,
        `Volume variance: $${f0(WOOD.budget)} − $${f0(woodV.applied)} = $${f0(-woodV.volume)} F.`,
        `Over-applied: $${f0(woodV.applied)} − $${f0(WOOD.actual)} = $${f0(-woodV.total)}.`,
      ],
      answer: `Spending $${f0(woodV.spending)} U, volume $${f0(-woodV.volume)} F, net $${f0(-woodV.total)} over-applied.`,
      interpretation: `The workshop spent $${f0(woodV.spending)} more on fixed overhead than budgeted. The favourable variance comes only from making ${f0(woodSH - WOOD.denominatorHours)} more hours’ worth of tables than the denominator. If the tables are sold, their contribution is the benefit; if they sit in the warehouse, the “favourable” variance has simply moved fixed overhead into inventory. No bonus for the volume variance.` },
  ],
  demo: [
    { widget: 'sv-foh', intro: 'Change the roastery’s output, its fixed-overhead spending and the denominator used to set the rate. The applied line moves with output; the budget does not. The gap between them is the volume variance.' },
    { widget: 'sv-labour', intro: 'Change the hours worked, the wage rate and the output. Watch the rate, efficiency and variable-overhead efficiency variances move together.' },
  ],
  mistakes: [
    { title: 'Using budgeted output for the standard quantity', html: `The standard quantity is for the output actually produced: ${f0(kg)} kg × ${GREEN.standardYield}, not ${f0(STANDARDS.denominatorKg)} kg × ${GREEN.standardYield}. Using the budget would charge the roastery a usage variance for roasting more coffee.` },
    { title: 'Multiplying the price variance by the standard quantity', html: 'The price variance is (AP − SP) × the actual quantity (used or purchased). Using SQ leaves part of the cost difference unexplained.' },
    { title: 'Calling a favourable volume variance a saving', html: `Lantern’s ${m0(-FOH.volume)} F volume variance came with ${m0(FOH.spending)} U of overspending. Fixed costs did not fall; more output absorbed them.` },
    { title: 'Reading variable overhead efficiency as careful spending', html: 'The variable overhead efficiency variance only follows the base it is applied on (labour hours). Whether gas and electricity were used carefully shows in the spending variance, if at all.' },
    { title: 'Judging each variance alone', html: `A favourable price on cheaper green can cause an unfavourable usage variance; Kwame’s ${m2(HBV.mix)} mix variance bought continuity of supply. Read related variances together before praising or blaming.` },
  ],
  application: [
    { p: `<b>The review, January 2031.</b> Ana and Kwame go through the reconciliation. Green prices (${m0(MAT.price)}) and the pay review (${m0(LAB.rate)}) were outside the roastery’s control; usage (${m0(MAT.usage)}), labour efficiency (${m0(LAB.efficiency)}) and fixed-overhead spending (${m0(FOH.spending)}) were inside it. The burner fault explains most of the usage variance and, through the repair, part of the fixed-overhead overspend; the labour hours look like a first year on a new machine.` },
    { p: `<b>2031 standards.</b> Greenhaven’s 2031 prices replace 2030’s, and Lantern will consider fixing part of the Brazil price ahead, as F08 discussed for Kilnworth. Kwame keeps the ${GREEN.standardYield} yield: 2030’s ${AC.yield} included a one-off fault, and loosening the standard would build slack into it. The labour standard moves to the new pay rate. The volume variance is dropped from the roastery’s monthly report and shown only in the year-end reconciliation.` },
    { p: '<b>Beyond Lantern.</b> Bakeries track flour yield and oven time against standards; breweries track malt per hectolitre; garment makers track fabric usage per piece. The method is the same everywhere: a standard for the actual output, a price part and a quantity part, and a person who can act on each.' },
  ],
  summary: [
    'A standard cost is the standard quantity of each input × its standard price for one unit of output; attainable standards make variances worth reading.',
    'Price variance = (AP − SP) × AQ; quantity variance = (AQ − SQ) × SP, with SQ for the actual output. For materials: price and usage; labour: rate and efficiency; variable overhead: spending and efficiency.',
    'Isolate the materials price variance at purchase when materials are stored; the usage variance is unchanged.',
    'For blended inputs, usage = mix (proportions) + yield (total input) variances.',
    `Fixed overhead: spending = actual − budget; volume = budget − applied. Lantern 2030: ${m0(FOH.spending)} U spending and ${m0(-FOH.volume)} F volume, ${m0(-FOH.total)} over-applied. The volume variance is not a saving.`,
    `The roastery’s ${m0(REP.income.static - REP.income.actual)} shortfall against its static budget is ${m0(-REP.income.volumeVariance)} F of volume less ${m0(REP.income.flexibleVariance)} U of price, usage, efficiency and spending variances.`,
  ],
  glossary: [
    { term: 'Standard cost', def: 'The cost one unit of output should incur under efficient operating conditions: the standard quantity of each input multiplied by its standard price.' },
    { term: 'Standard cost card', def: 'A schedule of the standard quantity, standard price and standard cost of each input for one unit of a product.' },
    { term: 'Ideal standard', def: 'A standard that assumes perfect operating conditions, with no waste, breakdowns or idle time; rarely met in practice.' },
    { term: 'Attainable standard', def: 'A standard that allows for normal waste and downtime, and can be met by efficient work. Also called a practical standard.' },
    { term: 'Materials price variance', def: 'The difference between the actual and standard price of a material, multiplied by the actual quantity used, or bought if the variance is isolated at purchase.' },
    { term: 'Materials usage variance', def: 'The difference between the actual quantity of a material used and the standard quantity allowed for the actual output, valued at the standard price. Also called the materials quantity or efficiency variance.' },
    { term: 'Materials mix variance', def: 'The part of a usage variance caused by blending inputs in proportions different from the standard mix, with total input held at its actual amount.' },
    { term: 'Materials yield variance', def: 'The part of a usage variance caused by using more or less total input than standard for the actual output, valued at the standard price per unit of the standard mix.' },
    { term: 'Labour rate variance', def: 'The difference between the actual and standard wage rate, multiplied by the actual hours worked.' },
    { term: 'Labour efficiency variance', def: 'The difference between the actual hours worked and the standard hours allowed for the actual output, valued at the standard wage rate.' },
    { term: 'Variable overhead spending variance', def: 'Actual variable overhead less the variable overhead rate × the actual quantity of the allocation base.' },
    { term: 'Variable overhead efficiency variance', def: 'The difference between the actual and standard quantity of the allocation base for the actual output, valued at the variable overhead rate.' },
    { term: 'Fixed overhead spending variance', def: 'Actual fixed overhead less budgeted fixed overhead. Also called the fixed overhead budget variance.' },
    { term: 'Production-volume variance', def: 'Budgeted fixed overhead less fixed overhead applied to the actual output at the predetermined rate. It arises because output differs from the denominator level and is not a change in spending. Also called the fixed overhead volume variance.' },
  ],
  references: [
    { text: 'Franklin, M., Graybeal, P. and Cooper, D. (2019). <i>Principles of Accounting, Volume 2: Managerial Accounting</i>, section 8.1, “Explain How and Why a Standard Cost Is Developed”. OpenStax.', url: 'https://openstax.org/books/principles-managerial-accounting/pages/8-1-explain-how-and-why-a-standard-cost-is-developed', checked: '2026-12-22' },
    { text: 'Franklin, M., Graybeal, P. and Cooper, D. (2019). <i>Principles of Accounting, Volume 2: Managerial Accounting</i>, section 8.2, “Compute and Evaluate Materials Variances”. OpenStax.', url: 'https://openstax.org/books/principles-managerial-accounting/pages/8-2-compute-and-evaluate-materials-variances', checked: '2026-12-22' },
    { text: 'Franklin, M., Graybeal, P. and Cooper, D. (2019). <i>Principles of Accounting, Volume 2: Managerial Accounting</i>, section 8.3, “Compute and Evaluate Labor Variances”. OpenStax.', url: 'https://openstax.org/books/principles-managerial-accounting/pages/8-3-compute-and-evaluate-labor-variances', checked: '2026-12-22' },
    { text: 'Franklin, M., Graybeal, P. and Cooper, D. (2019). <i>Principles of Accounting, Volume 2: Managerial Accounting</i>, section 8.4, “Compute and Evaluate Overhead Variances”. OpenStax.', url: 'https://openstax.org/books/principles-managerial-accounting/pages/8-4-compute-and-evaluate-overhead-variances', checked: '2026-12-22' },
  ],
  checks: [
    // setting
    { what: 'Output kg', value: 490 + 150 + 150 + 95 + 1_500 + 200 + 100 + 965 + 500 + 200 + 300 + 200 + 200 + 150 + 100, shown: kg },
    { what: 'Extra kg', value: 300, shown: kg - STANDARDS.denominatorKg },
    { what: 'Static income', value: 20_926.38, shown: Math.round(REP.income.static), tol: 0.5 },
    { what: 'Actual income', value: 17_192.86, shown: Math.round(REP.income.actual), tol: 0.5 },
    // card
    { what: 'Card Brazil qty', value: 0.6 * 1.19, shown: 0.714 }, { what: 'Card Brazil', value: 0.714 * 8.2, shown: 5.85, tol: 0.005 },
    { what: 'Card Colombia', value: 0.25 * 1.19 * 10.4, shown: 3.09, tol: 0.005 }, { what: 'Card Ethiopia', value: 0.15 * 1.19 * 12.6, shown: 2.25, tol: 0.005 },
    { what: 'Card labour', value: 0.09 * 25, shown: 2.25 }, { what: 'Card VOH', value: 0.09 * 6, shown: 0.54 },
    { what: 'Card variable', value: 0.714 * 8.2 + 0.2975 * 10.4 + 0.1785 * 12.6 + 0.9 + 0.09 * 31, shown: +card.variable.toFixed(2), tol: 0.005 },
    { what: 'Card full', value: 0.714 * 8.2 + 0.2975 * 10.4 + 0.1785 * 12.6 + 0.9 + 0.09 * 31 + 12.6, shown: +card.total.toFixed(2), tol: 0.005 },
    { what: 'FOH rate', value: 63_000 / 5_000, shown: 12.6 },
    { what: 'Trial yield', value: 1 / 0.84, shown: 1.1905, tol: 0.00005 },
    { what: 'Labour rate std', value: 25, shown: SR },
    // materials
    { what: 'AQ total', value: 5_300 * 1.205, shown: +AQt.toFixed(1), tol: 0.05 }, { what: 'SQ total', value: 5_300 * 1.19, shown: 6_307 },
    ...O.flatMap((o) => [
      { what: `${o} SQ`, value: SQ[o], shown: +A.greenStandard[o].toFixed(1), tol: 0.05 },
      { what: `${o} AQ`, value: AQ[o], shown: +A.greenUsed[o].toFixed(1), tol: 0.05 },
      { what: `${o} price`, value: priceO[o], shown: +MAT.byOrigin[o].price.toFixed(2), tol: 0.005 },
      { what: `${o} usage`, value: usageO[o], shown: +MAT.byOrigin[o].usage.toFixed(2), tol: 0.005 },
    ]),
    { what: 'Price total', value: priceH, shown: +MAT.price.toFixed(2), tol: 0.005 }, { what: 'Usage total', value: usageH, shown: +MAT.usage.toFixed(2), tol: 0.005 },
    { what: 'Rounded price', value: 1_959, shown: Math.round(MAT.price) }, { what: 'Rounded usage', value: 860, shown: Math.round(MAT.usage) },
    { what: 'Extra green kg', value: 6_386.5 - 6_307, shown: +(AQt - SQt).toFixed(1), tol: 0.05 },
    { what: 'Scorched kg', value: 60, shown: AC.scorched.greenKg }, { what: 'Scorched share', value: 60 / 79.5 * 100, shown: Math.round(scorchedShare * 100), tol: 0.5 },
    { what: 'Purchased total', value: 6_386.5 + (330 + 110 + 80 + 90) - 6 / 13 * 1.19 * (5_000 * 0.22 + 2 / 13 * 5_000 * (0.24 - 0.22)), shown: +sum(O.map((o) => purchased[o])).toFixed(1), tol: 0.05 },
    { what: 'Price at purchase', value: pricePurchH, shown: +MAT.priceAtPurchase.toFixed(2), tol: 0.005 },
    { what: 'Purchase minus use', value: pricePurchH - priceH, shown: +(MAT.priceAtPurchase - MAT.price).toFixed(2), tol: 0.005 },
    { what: 'Green weeks', value: 6, shown: B.greenWeeks },
    { what: 'Brazil stock build', value: 3_199.46 - 3_176.98, shown: +(purchased.Brazil - AQ.Brazil).toFixed(1), tol: 0.05 }, { what: 'Brazil price gap', value: 0.5, shown: +(AP.Brazil - SP.Brazil).toFixed(2) },
    // HB
    { what: 'HB kg', value: 490 + 150 + 150 + 95 + 1_500, shown: hbKg },
    { what: 'HB AT', value: hbAT, shown: +HBV.actualInput.toFixed(2), tol: 0.005 }, { what: 'HB ST', value: hbKg * 1.19, shown: +HBV.standardInput.toFixed(2), tol: 0.005 },
    { what: 'HB AT 1dp', value: hbAT, shown: +hbAT.toFixed(1), tol: 0.05 },
    { what: 'HB Brazil at std mix', value: hbAT * 0.6, shown: +(HBV.byInput[0].actualMixQty).toFixed(2), tol: 0.005 },
    { what: 'HB Brazil actual', value: 1.205 * (2_085 * 0.6 + 300 * 0.5), shown: +hbAQ.Brazil.toFixed(2), tol: 0.005 },
    { what: 'HB Colombia actual', value: 1.205 * (2_085 * 0.25 + 300 * 0.35), shown: +hbAQ.Colombia.toFixed(2), tol: 0.005 },
    { what: 'HB Ethiopia actual', value: 1.205 * 2_385 * 0.15, shown: +hbAQ.Ethiopia.toFixed(2), tol: 0.005 },
    { what: 'HB std price', value: 0.6 * 8.2 + 0.25 * 10.4 + 0.15 * 12.6, shown: 9.41 },
    { what: 'HB mix', value: hbMixH, shown: +HBV.mix.toFixed(2), tol: 0.005 }, { what: 'HB yield', value: hbYieldH, shown: +HBV.yield.toFixed(2), tol: 0.005 },
    { what: 'HB usage', value: hbMixH + hbYieldH, shown: +HBV.usage.toFixed(2), tol: 0.005 },
    { what: 'Rounded mix', value: 80, shown: Math.round(HBV.mix) }, { what: 'Rounded yield', value: 337, shown: Math.round(HBV.yield) },
    { what: 'Q2 kg', value: 300, shown: AC.hbMix.roastedKg },
    { what: 'HB yield as printed', value: (2_873.925 - 2_838.15) * 9.41, shown: +HBV.yield.toFixed(2) },
    { what: 'HB share of output %', value: 2_385 / 5_300 * 100, shown: Math.round(hbKg / kg * 100), tol: 0.05 },
    { what: 'HB share of extra green %', value: 2_385 * 0.015 / 79.5 * 100, shown: Math.round((hbAT - hbST) / (AQt - SQt) * 100), tol: 0.05 },
    { what: 'Yield without the scorched lot', value: (5_300 * 1.205 - 60) / 5_300, shown: 1.194, tol: 0.0005 },
    { what: 'Hours to roast the scorched lot again', value: 60 / 1.19 * 0.04, shown: Math.round(rescorchH), tol: 0.05 }, { what: 'Extra hours', value: 590 - 566.6, shown: +(AH - SH).toFixed(1) },
    { what: 'Volume as % of manufacturing variances', value: 3_579.68 / 6_458.2 * 100, shown: Math.round(-REP.income.volumeVariance / mfgVar * 100), tol: 0.5 },
    // labour, VOH
    { what: 'SH', value: SH, shown: +A.standardHours.toFixed(1), tol: 0.05 }, { what: 'AH', value: 590, shown: AH }, { what: 'AR', value: 25.6, shown: AR },
    { what: 'Rate', value: rateH, shown: +LAB.rate.toFixed(2), tol: 0.005 }, { what: 'Efficiency', value: effH, shown: +LAB.efficiency.toFixed(2), tol: 0.005 },
    { what: 'Rounded rate', value: 354, shown: Math.round(LAB.rate) }, { what: 'Rounded efficiency', value: 585, shown: Math.round(LAB.efficiency) },
    { what: 'VOH actual', value: 3_700, shown: AC.voh }, { what: 'VOH spending', value: vohSpendH, shown: +VOH.spending.toFixed(2), tol: 0.005 },
    { what: 'VOH efficiency', value: vohEffH, shown: +VOH.efficiency.toFixed(2), tol: 0.005 },
    // FOH
    { what: 'FOH actual', value: 45_000 + 7_000 + 4_100 + 3_600 + 1_800 + 1_500 + 2_400, shown: fohActual },
    { what: 'FOH budget', value: 63_000, shown: fohBudget },
    { what: 'FOH spending', value: fohSpendH, shown: Math.round(FOH.spending) }, { what: 'FOH applied', value: 5_300 * 12.6, shown: Math.round(FOH.applied) },
    { what: 'FOH volume', value: -fohVolH, shown: Math.round(-FOH.volume) }, { what: 'FOH over-applied', value: fohOverH, shown: Math.round(-FOH.total) },
    { what: 'Rounded volume', value: 3_780, shown: Math.round(-FOH.volume) }, { what: 'Rounded spending', value: 2_400, shown: Math.round(FOH.spending) },
    // reconciliation
    { what: 'Flexible income', value: REP.income.static - REP.income.volumeVariance, shown: +REP.income.flexible.toFixed(2), tol: 0.005 },
    { what: 'Sales-volume variance', value: 3_579.68, shown: +(-REP.income.volumeVariance).toFixed(2), tol: 0.005 },
    { what: 'Sales price variance', value: 600 * (30 - 28.5), shown: +salesPriceVar.toFixed(2) },
    { what: 'Commission variance', value: -0.05 * 900, shown: +commissionVar.toFixed(2), tol: 0.005 },
    { what: 'Flexible-budget variance', value: 900 + priceH + usageH + rateH + effH + vohSpendH + vohEffH + fohSpendH - 45, shown: +REP.income.flexibleVariance.toFixed(2), tol: 0.005 },
    { what: 'Actual from flexible', value: REP.income.flexible - (900 + priceH + usageH + rateH + effH + vohSpendH + vohEffH + fohSpendH - 45), shown: +REP.income.actual.toFixed(2), tol: 0.01 },
    { what: 'Total variance', value: REP.income.static - REP.income.actual, shown: +(REP.income.flexibleVariance + REP.income.volumeVariance).toFixed(2), tol: 0.005 },
    { what: 'Manufacturing variances', value: priceH + usageH + rateH + effH + vohSpendH + vohEffH + fohSpendH, shown: +mfgVar.toFixed(2), tol: 0.005 },
    { what: 'Price part', value: priceH + rateH, shown: +(MAT.price + LAB.rate).toFixed(2), tol: 0.005 },
    { what: 'Usage part', value: usageH + effH + vohSpendH + vohEffH + fohSpendH, shown: +(mfgVar - MAT.price - LAB.rate).toFixed(2), tol: 0.005 },
    { what: 'Shortfall', value: 20_926.38 - 17_192.86, shown: Math.round(REP.income.static - REP.income.actual), tol: 0.5 },
    { what: 'Commission rate', value: 5, shown: WT.commission * 100 },
    // journal
    { what: 'J1 balances', value: purchSP + c2(purchAP - purchSP), shown: purchAP, tol: 0.005 },
    { what: 'J1 price variance', value: pricePurchH, shown: c2(purchAP - purchSP), tol: 0.01 },
    { what: 'J1 payables', value: sum(O.map((o) => purchased[o] * AP[o])), shown: purchAP, tol: 0.011 },
    { what: 'J2 balances', value: stdSP + c2(issueSP - stdSP), shown: issueSP, tol: 0.005 },
    { what: 'J2 usage', value: usageH, shown: c2(issueSP - stdSP), tol: 0.01 },
    { what: 'J3 std', value: 566.6 * 25, shown: labStd, tol: 0.005 }, { what: 'J3 actual', value: 590 * 25.6, shown: labAct }, { what: 'J3 variance', value: 939, shown: c2(labAct - labStd), tol: 0.005 },
    { what: 'OH applied', value: 6 * 566.6 + 66_780, shown: ohApplied, tol: 0.005 }, { what: 'OH actual', value: 3_700 + 65_400, shown: ohActual },
    { what: 'OH over', value: 160 + 140.4 + 2_400 - 3_780, shown: -c2(ohApplied - ohActual), tol: 0.005 },
    // examples
    { what: 'Pasta SQ', value: 10_500, shown: PASTA.output * PASTA.sq }, { what: 'Pasta price', value: 0.06 * 10_800, shown: +pastaV.price.toFixed(2), tol: 0.005 },
    { what: 'Pasta usage', value: 300 * 1.2, shown: +pastaV.usage.toFixed(2), tol: 0.005 }, { what: 'Pasta actual', value: 10_800 * 1.26, shown: 13_608 },
    { what: 'Pasta standard', value: 10_500 * 1.2, shown: 12_600 }, { what: 'Pasta total', value: 13_608 - 12_600, shown: +pastaV.total.toFixed(2), tol: 0.005 },
    { what: 'Pasta extra kg', value: 10_800 - 10_500, shown: 300 },
    { what: 'Wood rate', value: 96_000 / 12_000, shown: woodRate }, { what: 'Wood SH', value: 1_600 * 8, shown: woodSH }, { what: 'Wood extra hours', value: 800, shown: woodSH - WOOD.denominatorHours },
    { what: 'Wood applied', value: 12_800 * 8, shown: woodV.applied }, { what: 'Wood spending', value: 3_500, shown: woodV.spending },
    { what: 'Wood volume', value: 96_000 - 102_400, shown: woodV.volume },
    { what: 'Wood over', value: 102_400 - 99_500, shown: -woodV.total },
  ],
};
