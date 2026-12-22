// flexible-budgets-and-variances.js — F12 · Flexible budgets and variances. Content only; exercises are in
// flexible-budgets-and-variances.ex.js. Figures from case.js: CAFES (the 2030 café budgets, the barista roster rule,
// actuals and the Millbrook Road closure), DERIVED.cafes.reports (the engine's flexible budgets and level-2 reports),
// DERIVED.actual.wholesaleSales and BUDGET_2030 / ACTUAL_2030 / PRICES_2030 for the wholesale sales variances.
// Every café figure is recomputed below by hand from CAFES and restated in `checks`.
// The café sales price, mix and quantity variances are DERIVED.cafes.sales, whose contribution per transaction is net of
// every variable cost, utilities included, so each café's mix + quantity ties to its level-2 report. The bike workshop
// is fictional and lives only here.
import { CAFES, KILNWORTH_2030 as K, BUDGET_2030 as B, ACTUAL_2030 as AC, PRICES_2030 as P, DERIVED as D } from './case.js?v=52';
import * as M from '../../../core/managerial.js?v=52';

const f0 = (x) => Math.round(x).toLocaleString('en-US');
const f1 = (x) => x.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const f2 = (x) => x.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const m0 = (x) => `${x < 0 ? '−' : ''}$${f0(Math.abs(x))}`;
const sum = (a) => a.reduce((s, x) => s + x, 0);
const uf = (x, fav) => (Math.abs(x) < 0.005 ? '—' : `${f0(Math.abs(x))} ${(x > 0) !== fav ? 'U' : 'F'}`);   // fav: true when a positive number is favourable
const vf = (x) => (Math.abs(x) < 0.005 ? '—' : `${f0(Math.abs(x))} ${x > 0 ? 'U' : 'F'}`);              // engine sign: positive = unfavourable
const EXC = { dollars: 1_000, pct: 0.05, floor: 500, months: 3 };   // an illustrative exception rule (not a standard)
const pct = (x) => `${(x * 100).toFixed(1)}%`;

// ---- the cafés by hand (independent of the engine)
const CN = ['Harbourside', 'Millbrook'];
const bud = CAFES.budget, act = CAFES.actual;
const kitchenVar = 0.62;                                           // the second kitchen's variable cost per pastry (case.js, M2)
const varTxH = (c) => (K.perKg['5kg'] * bud[c].coffeeKg + kitchenVar * bud[c].pastries) / bud[c].transactions + sum(Object.values(bud[c].perTransaction));
const blocks = (c, tx) => Math.ceil(tx / CAFES.baristaBand[c]);
const baristaH = (c, tx) => (CAFES.baristaBaseHours + blocks(c, tx) * CAFES.baristaBlockHours) * CAFES.baristaWage;
const rent = 12 * CAFES.rentMonthly;
const flexH = (c, tx) => {
  const b = bud[c];
  const sales = tx * b.ticket, vc = tx * varTxH(c), bw = baristaH(c, tx), ut = b.utilities.fixed + b.utilities.perTransaction * tx;
  return { sales, vc, bw, ut, other: b.otherFixed, rent, income: sales - vc - bw - ut - b.otherFixed - rent };
};
const actH = (c) => { const a = act[c]; const bw = a.baristaHours * a.baristaWage; return { sales: a.revenue, vc: a.variable, bw, ut: a.utilities, other: a.otherFixed, rent, income: a.revenue - a.variable - bw - a.utilities - a.otherFixed - rent }; };
const H = Object.fromEntries(CN.map((c) => [c, { st: flexH(c, bud[c].transactions), fx: flexH(c, act[c].transactions), ac: actH(c) }]));
const cmH = (c) => bud[c].ticket - varTxH(c) - bud[c].utilities.perTransaction;          // contribution per transaction, every variable cost
const priceH = (c) => (act[c].revenue / act[c].transactions - bud[c].ticket) * act[c].transactions;   // + = favourable
const BQ = sum(CN.map((c) => bud[c].transactions)), AQ = sum(CN.map((c) => act[c].transactions));
const mixH = (c) => (act[c].transactions - AQ * bud[c].transactions / BQ) * cmH(c);           // + = favourable
const wcmH = sum(CN.map((c) => bud[c].transactions * cmH(c))) / BQ;
const qtyH = (AQ - BQ) * wcmH;                                                                 // + = favourable
const mbDrop = 1 - act.Millbrook.transactions / bud.Millbrook.transactions;
const mbToDrop = (blocks('Millbrook', act.Millbrook.transactions) - 1) * CAFES.baristaBand.Millbrook;   // transactions at which a block goes
// barista variance split (rate and hours) by hand
const bwSplit = (c) => { const a = act[c]; const stdH = CAFES.baristaBaseHours + blocks(c, a.transactions) * CAFES.baristaBlockHours;
  return { stdH, rate: (a.baristaWage - CAFES.baristaWage) * a.baristaHours, hours: (a.baristaHours - stdH) * CAFES.baristaWage }; };

// ---- the engine's figures (what the page prints)
const R = D.cafes.reports;
const rep = (c) => R[c].report;
const row = (c, name) => rep(c).rows.find((r) => r.name === name);
const LINES = ['Sales', 'Coffee, milk, cups, pastries and card fees', 'Barista wages', 'Utilities', 'Other fixed costs', 'Rent'];
const cafeSales = D.cafes.sales;
const sv = (c) => cafeSales.byProduct.find((p) => p.name === c);
// flexible-budget variances that the exception rule picks out
const exceptions = CN.flatMap((c) => LINES.map((n) => ({ c, n, v: Math.abs(row(c, n).flexibleVariance), pct: Math.abs(row(c, n).flexibleVariance) / row(c, n).flexible })))
  .filter((x) => x.v > EXC.dollars || (x.pct > EXC.pct && x.v > EXC.floor));
const levelTable = (c) => ({
  caption: `${c} café, 2030: the level-2 report ($; fictional)`,
  head: ['', 'Actual', 'Flexible-budget variance', `Flexible budget (${f0(act[c].transactions)} transactions)`, 'Sales-volume variance', `Static budget (${f0(bud[c].transactions)} transactions)`],
  rows: LINES.map((n) => { const r = row(c, n); return [n === 'Coffee, milk, cups, pastries and card fees' ? 'Coffee, milk, cups, pastries, card fees' : n, f0(r.actual), vf(r.flexibleVariance), f0(r.flexible), vf(r.volumeVariance), f0(r.static)]; }),
  foot: [['Operating income after rent', m0(rep(c).income.actual), vf(rep(c).income.flexibleVariance), m0(rep(c).income.flexible), vf(rep(c).income.volumeVariance), m0(rep(c).income.static)]],
  align: ['l', 'r', 'r', 'r', 'r', 'r'],
});
// wholesale (roastery) sales variances: the engine, and a hand check of the totals
const WS = D.actual.wholesaleSales;
const wsBud = B.lines.filter((l) => l.channel === 'wholesale'), wsAct = AC.lines.filter((l) => l.channel === 'wholesale');
const wsCove = AC.cove;
const wsPriceH = wsCove.kg * (P.wholesale.HB - wsCove.price);
const wsBudKg = sum(wsBud.map((l) => l.kg)), wsActKg = sum(wsAct.map((l) => l.kg));

// ---- the bike workshop (simple example; fictional)
const BW = { budgetJobs: 400, price: 90, parts: 30, wages: 8_000, rent: 3_000, jobs: 460, revenue: 40_020, partsCost: 14_260, wagesPaid: 8_400, rentPaid: 3_000 };
const bwFlex = M.flexibleBudget({ static: { activity: BW.budgetJobs, lines: [
  { name: 'Revenue', kind: 'revenue', variable: BW.price }, { name: 'Parts', variable: BW.parts }, { name: 'Technician wages', fixed: BW.wages }, { name: 'Rent', fixed: BW.rent }] }, actualActivity: BW.jobs });
const bwRep = M.budgetVarianceReport({ actual: { Revenue: BW.revenue, Parts: BW.partsCost, 'Technician wages': BW.wagesPaid, Rent: BW.rentPaid }, flexible: bwFlex, static: bwFlex.static });
const bwSt = BW.budgetJobs * (BW.price - BW.parts) - BW.wages - BW.rent;
const bwFx = BW.jobs * (BW.price - BW.parts) - BW.wages - BW.rent;
const bwAc = BW.revenue - BW.partsCost - BW.wagesPaid - BW.rentPaid;

export default {
  slug: 'flexible-budgets-and-variances',
  title: 'Flexible budgets and variances',
  blurb: 'Compare Lantern’s two cafés with their 2030 budgets the right way: flex the budget to the transactions they actually served, split the gap into a flexible-budget variance and a sales-volume variance, and see why Millbrook’s barista roster kept costing the same through the summer Millbrook Road was closed.',
  status: 'reviewed',
  objectives: [
    'Explain why comparing actual results with a static budget mixes up the effect of volume with the effect of prices and efficiency.',
    'Prepare a flexible budget from the behaviour of each cost, including a step cost, for the activity actually achieved.',
    'Calculate flexible-budget variances and sales-volume variances that together explain the difference between actual and budgeted operating income, and label each favourable or unfavourable.',
    'Calculate a sales price variance, and sales mix and sales quantity variances that together make up a sales-volume variance.',
    'Use variance reports for management by exception, without reading “favourable” as “good” or “unfavourable” as “bad”.',
  ],
  prerequisites: [
    { lesson: 'f12/cost-behaviour', why: 'A flexible budget is built line by line from how each cost behaves: variable, fixed or stepped.' },
    { lesson: 'f12/master-budget', why: 'The 2030 café and roastery budgets compared here are the ones built in that lesson.' },
  ],
  case: 'lantern',
  concept: [
    { case: `January 2031. Farah Delgado, Lantern’s operations manager, brings the cafés’ 2030 results to Ana Lim and Hollis Avery. ${CAFES.roadClosure.replace(' (fictional)', '')}, and Millbrook served ${f0(act.Millbrook.transactions)} transactions instead of the ${f0(bud.Millbrook.transactions)} budgeted, ${pct(mbDrop)} fewer. Harbourside, on the busy waterfront, served ${f0(act.Harbourside.transactions)} against ${f0(bud.Harbourside.transactions)}. The bottom line looks clear: Harbourside earned ${m0(H.Harbourside.ac.income)} after rent, ${m0(H.Harbourside.ac.income - H.Harbourside.st.income)} more than budgeted; Millbrook lost ${m0(-H.Millbrook.ac.income)}, against a budgeted profit of ${m0(H.Millbrook.st.income)}. “Harbourside did well and Millbrook did badly,” says Hollis. Farah thinks the figures say something else. (Lantern’s people, cafés and every figure are fictional.)` },
    { h: 'What a static comparison hides' },
    { p: 'The master budget is a <g>static budget</g>: it was prepared for one level of activity, the transactions expected when it was drawn up in late 2029. Comparing actual results with it answers “did we make the profit we planned?” but not “why not?”. When activity differs from the plan, every variable cost and every revenue line will differ too, even if every price was as budgeted and every barista worked efficiently. Harbourside served more customers, so its costs were higher than budget; Millbrook served fewer, so they were lower. Calling Harbourside’s higher costs “overspending” or Millbrook’s lower ones “savings” would be wrong.' },
    { p: `A <g>flexible budget</g> answers the second question. It recalculates the budget for the activity actually achieved, using the same prices, rates and cost behaviour as the original. Lantern’s café budgets are built on transactions: each transaction brings in the budgeted ticket ($${f2(bud.Harbourside.ticket)} at Harbourside, $${f2(bud.Millbrook.ticket)} at Millbrook) and costs coffee, milk, cups, pastries and card fees (about $${f2(D.cafes.variablePerTransaction.Harbourside)} and $${f2(D.cafes.variablePerTransaction.Millbrook)} a transaction) plus a few cents of utilities; rent, other fixed costs and part of utilities do not move; barista wages move in steps.` },
    { h: 'Two questions, two variances' },
    { p: 'With a flexible budget the gap between actual and static-budget profit splits into two parts. The <g>sales-volume variance</g> is flexible budget − static budget: what the change in activity alone should have done to profit, at budgeted prices and costs. The <g>flexible-budget variance</g> is actual − flexible budget: what happened because prices, wage rates, usage or spending differed from plan, at the activity actually achieved. The first is a question for whoever drives volume (marketing, location, the weather, a closed road); the second for whoever controls prices and costs.' },
    { p: 'Each variance is labelled by its effect on profit. A <g>favourable variance</g> (F) means profit is higher than the comparison: revenue above, or a cost below. An <g>unfavourable variance</g> (U) means profit is lower: revenue below, or a cost above. The labels describe the arithmetic, not the quality of the decision behind it.' },
  ],
  theory: [
    { h: 'Flexing each cost by its behaviour' },
    { p: `Building a flexible budget means applying each line’s cost formula to the actual activity. Variable lines scale; fixed lines stay put; mixed lines keep their fixed part and scale their variable part. Lantern’s barista labour is a <g>step cost</g>, set by Farah’s roster rule: ${f0(CAFES.baristaBaseHours)} hours a year to open and close each café, plus a ${f0(CAFES.baristaBlockHours)}-hour block (a 10-hour-a-week shift) for every ${f0(CAFES.baristaBand.Harbourside)} transactions or part at Harbourside, or every ${f0(CAFES.baristaBand.Millbrook)} at Millbrook, at a budgeted $${f2(CAFES.baristaWage)} an hour.` },
    { p: `For Millbrook, the budget’s ${f0(bud.Millbrook.transactions)} transactions need ${blocks('Millbrook', bud.Millbrook.transactions)} blocks (${f0(bud.Millbrook.transactions)} ÷ ${f0(CAFES.baristaBand.Millbrook)} = ${(bud.Millbrook.transactions / CAFES.baristaBand.Millbrook).toFixed(1)}, rounded up). The actual ${f0(act.Millbrook.transactions)} need ${(act.Millbrook.transactions / CAFES.baristaBand.Millbrook).toFixed(2)}, rounded up: still ${blocks('Millbrook', act.Millbrook.transactions)}. So the flexible budget for barista wages is the same as the static one, $${f2(baristaH('Millbrook', act.Millbrook.transactions))}. Transactions fell by ${pct(mbDrop)}, but the cost of staffing the café did not fall at all; it would have taken ${f0(act.Millbrook.transactions - mbToDrop)} fewer transactions (down to ${f0(mbToDrop)}) to drop a shift.` },
    { table: {
      caption: 'Millbrook café: static and flexible budgets, 2030 ($; fictional)',
      head: ['', 'Cost formula', `Static (${f0(bud.Millbrook.transactions)})`, `Flexible (${f0(act.Millbrook.transactions)})`],
      rows: [
        ['Sales', `$${f2(bud.Millbrook.ticket)} a transaction`, f0(H.Millbrook.st.sales), f0(H.Millbrook.fx.sales)],
        ['Coffee, milk, cups, pastries, card fees', `$${f2(D.cafes.variablePerTransaction.Millbrook)} a transaction`, f0(H.Millbrook.st.vc), f0(H.Millbrook.fx.vc)],
        ['Barista wages', `step: ${f0(CAFES.baristaBaseHours)} h + ${f0(CAFES.baristaBlockHours)} h a block, $${f2(CAFES.baristaWage)}`, f0(H.Millbrook.st.bw), f0(H.Millbrook.fx.bw)],
        ['Utilities', `$${f0(bud.Millbrook.utilities.fixed)} + $${bud.Millbrook.utilities.perTransaction.toFixed(3)} a transaction`, f0(H.Millbrook.st.ut), f0(H.Millbrook.fx.ut)],
        ['Other fixed costs', 'fixed', f0(bud.Millbrook.otherFixed), f0(bud.Millbrook.otherFixed)],
        ['Rent', `fixed, $${f0(CAFES.rentMonthly)} a month`, f0(rent), f0(rent)],
      ],
      foot: [['Operating income after rent', '', m0(H.Millbrook.st.income), m0(H.Millbrook.fx.income)]],
      align: ['l', 'l', 'r', 'r'],
    } },
    { p: `At budgeted prices and efficiency, ${f0(act.Millbrook.transactions)} transactions should have produced a loss of ${m0(-H.Millbrook.fx.income)}. That is the standard Farah’s team should be judged against, not the budgeted profit of ${m0(H.Millbrook.st.income)}: no barista could have served customers who could not reach the café.` },
    { h: 'Choosing the activity measure' },
    { p: `A flexible budget is only as good as the measure of activity it flexes on. The measure should be the thing that actually drives the costs: transactions for a café’s cups, milk and card fees; roasted kilograms for green coffee and packing time; machine hours for electricity in a factory; patient days for a hospital ward’s nursing. Lantern flexes the cafés on transactions rather than on sales dollars because a sales-dollar measure would move with the ticket price, and a higher ticket does not need more cups. If a café’s costs were driven by two things at once (say, transactions and opening hours), the flexible budget would need both, which is the idea behind “Activity-based costing”.` },
    { p: `The measure must also be one the budget and the records both use. Lantern’s point-of-sale system counts transactions in each café every day, so actual activity is known exactly. A cost formula is reliable only within the <g>relevant range</g> it was built for. Farah’s café formulas are built up from recipes, supplier prices and the roster rule; in 2028–2029, the months “Cost behaviour” studied, Millbrook served ${f0(D.cafes.estimates.Millbrook.transactions.min)} to ${f0(D.cafes.estimates.Millbrook.transactions.max)} transactions a month. A month far outside that range (a café closed for a week, or a festival weekend) may need its own estimate.` },
    { h: 'The level-2 report' },
    { p: 'A report that sets actual, flexible and static figures side by side, with the variances between them, is often called a level-2 analysis (level 1 being the single actual − static difference). F12 uses one sign convention throughout: each variance is computed so that a positive number lowers profit, and is labelled U; a negative number raises profit and is labelled F.' },
    { p: 'The level-2 report is one step in a tree. Level 1 is the total difference between actual and static-budget profit. Level 2 splits it into the sales-volume variance and the flexible-budget variance. Level 3 splits the flexible-budget variance line by line into a price part and a quantity part: for the cafés’ barista wages, a wage-rate part and an hours part; for the roastery’s green coffee, a price part and a usage part. Level 3 needs standards for each input, which is the subject of “Standard costing and variance analysis”; this lesson stops at level 2 except for barista wages.' },
    { table: levelTable('Millbrook') },
    { p: `Read it from right to left. The fall in transactions, in the year the road was closed, cost Millbrook ${m0(rep('Millbrook').income.volumeVariance)} of profit (the sales-volume variance): ${f0(bud.Millbrook.transactions - act.Millbrook.transactions)} lost transactions × about $${f2(cmH('Millbrook'))} of contribution each. At the activity it achieved, Millbrook did ${m0(-rep('Millbrook').income.flexibleVariance)} <i>better</i> than its flexible budget: customers spent more per visit ($${f2(act.Millbrook.revenue / act.Millbrook.transactions)} against $${f2(bud.Millbrook.ticket)}, ${m0(-row('Millbrook', 'Sales').flexibleVariance)} F), which more than paid for a higher wage rate ($${f2(act.Millbrook.baristaWage)} against $${f2(CAFES.baristaWage)}) and ${f0(act.Millbrook.baristaHours - bwSplit('Millbrook').stdH)} extra barista hours.` },
    { table: levelTable('Harbourside') },
    { p: `Harbourside tells the opposite story. Its favourable total (${m0(-rep('Harbourside').income.total)} F) comes entirely from volume: ${f0(act.Harbourside.transactions - bud.Harbourside.transactions)} extra transactions were worth ${m0(-rep('Harbourside').income.volumeVariance)}. At its actual activity it fell ${m0(rep('Harbourside').income.flexibleVariance)} short of its flexible budget: a lower average ticket ($${f2(act.Harbourside.revenue / act.Harbourside.transactions)}, ${m0(row('Harbourside', 'Sales').flexibleVariance)} U), food and packaging costs ${m0(row('Harbourside', 'Coffee, milk, cups, pastries and card fees').flexibleVariance)} above the flexible budget, and barista wages ${m0(row('Harbourside', 'Barista wages').flexibleVariance)} over (${m0(bwSplit('Harbourside').rate)} from the wage rate, ${m0(bwSplit('Harbourside').hours)} from ${f0(act.Harbourside.baristaHours - bwSplit('Harbourside').stdH)} extra hours). The bottom line had pointed the wrong way: at the activity each achieved, Millbrook did better than its budget and Harbourside worse. Why is a question the report cannot answer.` },
    { h: 'The sales price variance' },
    { p: `The sales line of a flexible-budget variance is the <g>sales price variance</g>: (actual price − budgeted price) × actual units. Harbourside’s average ticket fell to $${f2(act.Harbourside.revenue / act.Harbourside.transactions)}: (${f2(act.Harbourside.revenue / act.Harbourside.transactions)} − ${f2(bud.Harbourside.ticket)}) × ${f0(act.Harbourside.transactions)} = ${m0(priceH('Harbourside'))}, unfavourable. Millbrook’s rose to $${f2(act.Millbrook.revenue / act.Millbrook.transactions)}: ${m0(priceH('Millbrook'))}, favourable (one possible reason: fewer passing commuters buying a single coffee).` },
    { h: 'Mix and quantity: splitting the sales-volume variance' },
    { p: `When a business sells more than one product, or through more than one outlet, the sales-volume variance can be split further. The two cafés earn very different contributions per transaction: about $${f2(cmH('Harbourside'))} at Harbourside and $${f2(cmH('Millbrook'))} at Millbrook (ticket less every variable cost, utilities included). In 2030, ${f0(AQ)} transactions were served in total, ${f0(BQ - AQ)} fewer than the ${f0(BQ)} budgeted, but a larger share of them was at Harbourside (${pct(act.Harbourside.transactions / AQ)} against a budgeted ${pct(bud.Harbourside.transactions / BQ)}).` },
    { list: [
      `The <g>sales quantity variance</g> is (actual total units − budgeted total units) × budgeted weighted average contribution per unit: the effect of selling fewer transactions in total, at the budgeted mix. (${f0(AQ)} − ${f0(BQ)}) × $${wcmH.toFixed(4)} = ${m0(qtyH)}, unfavourable.`,
      `The <g>sales mix variance</g> is, for each product, (actual units − actual total units × budgeted mix share) × budgeted contribution per unit: the effect of the shift between products. Harbourside: (${f0(act.Harbourside.transactions)} − ${f0(AQ)} × ${(bud.Harbourside.transactions / BQ).toFixed(4)}) × $${cmH('Harbourside').toFixed(4)} = ${m0(mixH('Harbourside'))} F; Millbrook: ${m0(-mixH('Millbrook'))} U. Net mix: ${m0(mixH('Harbourside') + mixH('Millbrook'))} F.`,
    ] },
    { table: {
      caption: 'Lantern’s cafés: sales variances, 2030 ($; fictional)',
      head: ['', 'Sales price', 'Sales mix', 'Sales quantity', 'Sales volume (mix + quantity)'],
      rows: CN.map((c) => [c, vf(sv(c).price), vf(sv(c).mix), vf(sv(c).quantity), vf(sv(c).volume)]),
      foot: [['Both cafés', vf(cafeSales.price), vf(cafeSales.mix), vf(cafeSales.quantity), vf(cafeSales.volume)]],
      align: ['l', 'r', 'r', 'r', 'r'],
      note: `Rounded to the dollar, so rows and columns may differ by $1 from their totals. The volume column equals the sales-volume variances in the two level-2 reports (${vf(rep('Harbourside').income.volumeVariance)} and ${vf(rep('Millbrook').income.volumeVariance)}): mix + quantity always adds back to volume.`,
    } },
    { p: `Taken together, the cafés lost ${m0(cafeSales.volume)} of contribution to lower volume, but that net figure hides two large and opposite effects: fewer customers overall cost about ${m0(cafeSales.quantity)}, while the shift in mix towards the higher-margin café gave back ${m0(-cafeSales.mix)}. The same split applies to the roastery’s wholesale sales, valued at price less variable production and delivery costs, before commission. Lantern sold ${f0(wsActKg)} kg against ${f0(wsBudKg)} budgeted (a quantity variance of ${m0(-WS.quantity)} F) but a slightly smaller share of its higher-margin single origins, Ethiopia and Sumatra (a mix variance of ${m0(WS.mix)} U), and gave Cove Hotels $${f2(wsCove.price)} a kg on ${f0(wsCove.kg)} kg of House Blend instead of the $${f2(P.wholesale.HB)} list price (a price variance of ${m0(WS.price)} U).` },
    { h: 'Who answers for which variance' },
    { p: `Variances are useful only when they reach someone who can act on them. The sales-volume variance belongs mainly to whoever decides where and how the business sells: Ana for opening hours and marketing, nobody at all for a closed road. The sales price variance belongs to whoever sets or discounts prices: Farah and the café leads. The cost lines of the flexible-budget variance belong to the café leads who order stock and plan rotas, but a wage-rate variance caused by a new minimum wage is not theirs to explain. Writing the owner next to each line of the report, before anyone looks at the numbers, keeps the discussion on causes rather than blame.` },
    { h: 'Using the reports: management by exception' },
    { p: `No manager can investigate every line every month. <g>Management by exception</g> means concentrating on the variances that are large (in dollars or as a percentage of budget), persistent, or rising, and leaving the rest. Typical rules combine a dollar threshold, a percentage of the budgeted line and a persistence test. Farah’s rule for the year: investigate any variance over $${f0(EXC.dollars)}, or over both ${EXC.pct * 100}% of its line and $${f0(EXC.floor)}, and any line whose variance has had the same sign for ${EXC.months} months in a row. Before investigating, ask whether the cause is controllable by the person reported on, and whether the standard itself was right.` },
    { p: `A variance is a signal, not an explanation. It says where results differed from plan and by how much; it does not say why, whether the difference was within anyone’s control, or whether the budget was sensible in the first place. A large unfavourable variance can come from a careless manager, a supplier’s price rise, a bad standard or a deliberate decision that paid off elsewhere (better coffee that raised the ticket). Materiality matters too: Millbrook’s ${m0(row('Millbrook', 'Utilities').flexibleVariance)} utilities variance on a ${m0(row('Millbrook', 'Utilities').flexible)} line is noise, while Harbourside’s ${m0(row('Harbourside', 'Coffee, milk, cups, pastries and card fees').flexibleVariance)} food-cost variance on a line that should move exactly with transactions is worth an hour of someone’s time.` },
    { p: `Applied to the two reports, the size test picks out five lines. Three are at Harbourside: the lower ticket (${m0(-priceH('Harbourside'))} U: discounting? a new loyalty scheme?), barista wages (${m0(row('Harbourside', 'Barista wages').flexibleVariance)} U: who approved the extra hours?), and food and packaging costs (${m0(row('Harbourside', 'Coffee, milk, cups, pastries and card fees').flexibleVariance)} U, ${pct(row('Harbourside', 'Coffee, milk, cups, pastries and card fees').flexibleVariance / row('Harbourside', 'Coffee, milk, cups, pastries and card fees').flexible)} over: waste? pastries thrown away at closing?). Two are at Millbrook: the higher ticket (${m0(priceH('Millbrook'))} F: can Harbourside learn from it?) and barista wages (${m0(row('Millbrook', 'Barista wages').flexibleVariance)} U, mostly the wage rate). Farah adds a question no variance shows: should a roster rule set on annual transactions have kept a full roster through a quarter when the road outside was closed? The other lines need only a glance: Harbourside’s other fixed costs are ${pct(row('Harbourside', 'Other fixed costs').flexibleVariance / row('Harbourside', 'Other fixed costs').flexible)} over, but that is only ${m0(row('Harbourside', 'Other fixed costs').flexibleVariance)}.` },
  ],
  formulas: [
    { id: 'fb-flex', name: 'Flexible budget for a line',
      tex: String.raw`\text{Flexible}_i = F_i + v_i \times Q_A + c_i \times \left\lceil Q_A / b_i \right\rceil`,
      where: [[String.raw`F_i`, 'The fixed part of line i', '$'], [String.raw`v_i`, 'Budgeted variable cost (or price) per unit of activity', '$ per unit'], [String.raw`Q_A`, 'The actual activity achieved', 'units'], [String.raw`c_i`, 'Cost of one step, for a step cost', '$'], [String.raw`b_i`, 'Activity each step covers', 'units']],
      assumptions: 'Prices, rates and cost behaviour are those of the original budget; only the activity changes. The ceiling ⌈ ⌉ rounds up to whole steps.' },
    { id: 'fb-split', name: 'The level-2 split',
      tex: String.raw`\underbrace{\text{Actual} - \text{Static}}_{\text{total}} = \underbrace{(\text{Actual} - \text{Flexible})}_{\text{flexible-budget variance}} + \underbrace{(\text{Flexible} - \text{Static})}_{\text{sales-volume variance}}`,
      where: [[String.raw`\text{Static}`, 'The original budget, for the budgeted activity', '$'], [String.raw`\text{Flexible}`, 'The budget recalculated for the actual activity', '$'], [String.raw`\text{Actual}`, 'Actual results', '$']],
      note: 'For profit, a positive difference is favourable; for a cost line, a positive difference is unfavourable.' },
    { id: 'fb-sales', name: 'Sales price, mix and quantity variances',
      tex: String.raw`\begin{aligned} \text{Price} &= (P_A - P_B)\, Q_A \\ \text{Mix}_i &= (Q_{A,i} - Q_A\, m_{B,i})\, \mathit{cm}_{B,i} \\ \text{Quantity} &= (Q_A - Q_B)\, \overline{\mathit{cm}}_B \end{aligned}`,
      where: [[String.raw`P_A, P_B`, 'Actual and budgeted selling price per unit', '$'], [String.raw`Q_A, Q_B`, 'Actual and budgeted total units (all products)', 'units'], [String.raw`Q_{A,i}`, 'Actual units of product i', 'units'], [String.raw`m_{B,i}`, 'Budgeted share of product i in total units', ''], [String.raw`\mathit{cm}_{B,i}`, 'Budgeted contribution per unit of product i', '$'], [String.raw`\overline{\mathit{cm}}_B`, 'Budgeted weighted average contribution per unit', '$']],
      note: 'Written so that a positive result is favourable. Summed over products, mix + quantity = the sales-volume variance.' },
  ],
  examples: [
    { level: 'simple', title: 'A bike workshop’s month', fictional: true,
      setup: `Spoke Lane Cycles (fictional) budgeted ${f0(BW.budgetJobs)} services in May at $${BW.price} each, with parts at $${BW.parts} a service, technicians’ wages of $${f0(BW.wages)} and rent of $${f0(BW.rent)}. It actually did ${f0(BW.jobs)} services for revenue of $${f0(BW.revenue)}; parts cost $${f0(BW.partsCost)}, wages $${f0(BW.wagesPaid)} (overtime) and rent $${f0(BW.rentPaid)}. Prepare a level-2 report.`,
      table: { head: ['', 'Actual', 'Flexible-budget variance', 'Flexible (460)', 'Sales-volume variance', 'Static (400)'],
        rows: bwRep.rows.map((r) => [r.name, f0(r.actual), vf(r.flexibleVariance), f0(r.flexible), vf(r.volumeVariance), f0(r.static)]),
        foot: [['Operating income', f0(bwRep.income.actual), vf(bwRep.income.flexibleVariance), f0(bwRep.income.flexible), vf(bwRep.income.volumeVariance), f0(bwRep.income.static)]],
        align: ['l', 'r', 'r', 'r', 'r', 'r'] },
      steps: [
        `Static budget: ${f0(BW.budgetJobs)} × ($${BW.price} − $${BW.parts}) − $${f0(BW.wages)} − $${f0(BW.rent)} = $${f0(bwSt)}.`,
        `Flexible budget for ${f0(BW.jobs)} services: revenue ${f0(BW.jobs)} × $${BW.price} = $${f0(BW.jobs * BW.price)}; parts ${f0(BW.jobs)} × $${BW.parts} = $${f0(BW.jobs * BW.parts)}; wages and rent unchanged. Income $${f0(bwFx)}.`,
        `Sales-volume variance: $${f0(bwFx)} − $${f0(bwSt)} = $${f0(bwFx - bwSt)} F (${f0(BW.jobs - BW.budgetJobs)} extra services × $${BW.price - BW.parts} contribution).`,
        `Flexible-budget variance: actual income $${f0(bwAc)} − $${f0(bwFx)} = $${f0(bwFx - bwAc)} U: revenue $${f0(BW.jobs * BW.price - BW.revenue)} U (an average price of $${f2(BW.revenue / BW.jobs)}), parts $${f0(BW.partsCost - BW.jobs * BW.parts)} U, wages $${f0(BW.wagesPaid - BW.wages)} U.`,
      ],
      answer: `Actual income $${f0(bwAc)} is $${f0(bwAc - bwSt)} above the static budget: $${f0(bwFx - bwSt)} F from volume less $${f0(bwFx - bwAc)} U of price and spending.`,
      interpretation: 'Against the static budget the month looks good. The flexible budget shows the workshop was busier than planned but discounted, used more parts per job and paid overtime: each worth a question.' },
    { level: 'challenging', title: 'Millbrook’s step cost and the summer road closure', fictional: true,
      setup: `Millbrook’s roster rule adds a ${f0(CAFES.baristaBlockHours)}-hour block of barista time for every ${f0(CAFES.baristaBand.Millbrook)} transactions or part. Its 2030 budget was ${f0(bud.Millbrook.transactions)} transactions; it served ${f0(act.Millbrook.transactions)} and paid ${f0(act.Millbrook.baristaHours)} barista hours at $${f2(act.Millbrook.baristaWage)}. Find the flexible budget for barista wages, the barista flexible-budget variance split into rate and hours, and the transactions at which the roster would have dropped a block.`,
      steps: [
        `Blocks needed: ${f0(act.Millbrook.transactions)} ÷ ${f0(CAFES.baristaBand.Millbrook)} = ${(act.Millbrook.transactions / CAFES.baristaBand.Millbrook).toFixed(2)}, rounded up to ${blocks('Millbrook', act.Millbrook.transactions)}, the same as the budget’s ${blocks('Millbrook', bud.Millbrook.transactions)}.`,
        `Standard hours allowed: ${f0(CAFES.baristaBaseHours)} + ${blocks('Millbrook', act.Millbrook.transactions)} × ${f0(CAFES.baristaBlockHours)} = ${f0(bwSplit('Millbrook').stdH)} hours; flexible budget ${f0(bwSplit('Millbrook').stdH)} × $${f2(CAFES.baristaWage)} = $${f2(baristaH('Millbrook', act.Millbrook.transactions))}.`,
        `Actual: ${f0(act.Millbrook.baristaHours)} × $${f2(act.Millbrook.baristaWage)} = $${f2(H.Millbrook.ac.bw)}; flexible-budget variance $${f2(H.Millbrook.ac.bw - H.Millbrook.fx.bw)} U.`,
        `Rate: ($${f2(act.Millbrook.baristaWage)} − $${f2(CAFES.baristaWage)}) × ${f0(act.Millbrook.baristaHours)} = $${f2(bwSplit('Millbrook').rate)} U. Hours: (${f0(act.Millbrook.baristaHours)} − ${f0(bwSplit('Millbrook').stdH)}) × $${f2(CAFES.baristaWage)} = $${f2(bwSplit('Millbrook').hours)} U.`,
        `A block drops when transactions fall to ${f0(mbToDrop)} or fewer: ${f0(act.Millbrook.transactions - mbToDrop)} below the actual ${f0(act.Millbrook.transactions)}.`,
      ],
      answer: `Flexible budget $${f2(H.Millbrook.fx.bw)}; variance $${f2(H.Millbrook.ac.bw - H.Millbrook.fx.bw)} U ($${f2(bwSplit('Millbrook').rate)} rate, $${f2(bwSplit('Millbrook').hours)} hours); the roster only steps down at ${f0(mbToDrop)} transactions.`,
      interpretation: `A ${pct(mbDrop)} fall in transactions left the barista budget untouched, which is why Millbrook’s flexible budget shows a loss. Farah’s rule counts a whole year’s transactions; applied quarter by quarter, it could have shed shifts from July to September. Farah changes the roster rule for 2031, and the barista flexible-budget variance itself is small: the problem was the standard, not the staff.` },
    { level: 'applied', title: 'Fewer customers, or different ones?', fictional: true,
      setup: `Ana wants one number for the cafés’ lost volume and an explanation of it. Budget: Harbourside ${f0(bud.Harbourside.transactions)} transactions at a contribution of $${cmH('Harbourside').toFixed(4)} each, Millbrook ${f0(bud.Millbrook.transactions)} at $${cmH('Millbrook').toFixed(4)}. Actual: ${f0(act.Harbourside.transactions)} and ${f0(act.Millbrook.transactions)}. Split the combined sales-volume variance into mix and quantity.`,
      steps: [
        `Budgeted mix: Harbourside ${f0(bud.Harbourside.transactions)} ÷ ${f0(BQ)} = ${pct(bud.Harbourside.transactions / BQ)}, Millbrook ${pct(bud.Millbrook.transactions / BQ)}. Budgeted weighted contribution: (${f0(bud.Harbourside.transactions)} × ${cmH('Harbourside').toFixed(4)} + ${f0(bud.Millbrook.transactions)} × ${cmH('Millbrook').toFixed(4)}) ÷ ${f0(BQ)} = $${wcmH.toFixed(4)}.`,
        `Quantity: (${f0(AQ)} − ${f0(BQ)}) × $${wcmH.toFixed(4)} = ${m0(qtyH)}, unfavourable.`,
        `At the budgeted mix, ${f0(AQ)} transactions would have been ${f0(AQ * bud.Harbourside.transactions / BQ)} at Harbourside and ${f0(AQ * bud.Millbrook.transactions / BQ)} at Millbrook. Actual Harbourside was ${f1(act.Harbourside.transactions - AQ * bud.Harbourside.transactions / BQ)} higher, Millbrook the same number lower.`,
        `Mix: ${f1(act.Harbourside.transactions - AQ * bud.Harbourside.transactions / BQ)} × ($${cmH('Harbourside').toFixed(4)} − $${cmH('Millbrook').toFixed(4)}) = ${m0(mixH('Harbourside') + mixH('Millbrook'))}, favourable.`,
        `Check, from unrounded figures: mix + quantity = $${f2(mixH('Harbourside') + mixH('Millbrook'))} − $${f2(-qtyH)} = −$${f2(-(mixH('Harbourside') + mixH('Millbrook') + qtyH))}, the two reports’ volume variances (${m0(-rep('Harbourside').income.volumeVariance)} F and ${m0(rep('Millbrook').income.volumeVariance)} U) netted.`,
      ],
      answer: `Net sales-volume variance ${m0(-(mixH('Harbourside') + mixH('Millbrook') + qtyH))} U: quantity ${m0(-qtyH)} U, mix ${m0(mixH('Harbourside') + mixH('Millbrook'))} F.`,
      interpretation: 'The cafés served fewer transactions, but a larger share of them was at the café that earns more from each. Ana asks Farah to keep Harbourside’s weekend hours, which may have drawn Millbrook regulars during the closure, and to win back Millbrook’s commuters in 2031.' },
  ],
  demo: [
    { widget: 'fb-millbrook', intro: 'Move Millbrook’s transactions and its roster band. Watch the flexible budget jump at each barista block, and how far the sales-volume variance moves from the static budget.' },
  ],
  mistakes: [
    { title: 'Judging managers against the static budget', html: `Millbrook’s total variance of ${m0(rep('Millbrook').income.total)} U looks like a bad year’s management; ${m0(rep('Millbrook').income.volumeVariance)} of it is volume the café could not control, and its flexible-budget variance is favourable.` },
    { title: 'Flexing fixed and step costs in proportion', html: `Scaling every cost by ${f0(act.Millbrook.transactions)} ÷ ${f0(bud.Millbrook.transactions)} would cut the flexible barista budget by $${f0(H.Millbrook.st.bw * mbDrop)}, a saving the roster rule does not allow, and the café would seem to have overspent by that much more. Flex each line by its own behaviour: rent and other fixed costs stay put; steps change only when a band is crossed.` },
    { title: 'Reading favourable as good', html: `Harbourside’s total is ${m0(-rep('Harbourside').income.total)} F, yet it fell ${m0(rep('Harbourside').income.flexibleVariance)} short of its flexible budget. A favourable cost variance can also come from cutting quality or skipping maintenance.` },
    { title: 'Getting the sign wrong on revenue', html: 'For a cost, actual above budget is unfavourable; for revenue, actual above budget is favourable. Label each variance by its effect on profit, not by whether the actual number is bigger.' },
    { title: 'Mixing contribution measures in the mix variance', html: `Mix and quantity add to the sales-volume variance only when they use the same contribution per unit as the flexible budget. Leaving utilities’ $${bud.Millbrook.utilities.perTransaction.toFixed(3)} a transaction out of Millbrook’s contribution would make the café split disagree with its own report.` },
  ],
  application: [
    { p: `<b>The board pack, January 2031.</b> Farah presents the two level-2 reports instead of the static comparison. Fewer transactions in the year of the road closure account for ${m0(rep('Millbrook').income.volumeVariance)} U; at the activity it achieved, Millbrook beat its flexible budget by ${m0(-rep('Millbrook').income.flexibleVariance)}. Harbourside’s volume (${m0(-rep('Harbourside').income.volumeVariance)} F) hid ${m0(rep('Harbourside').income.flexibleVariance)} of unfavourable flexible-budget variances: the ticket, barista wages, and food and packaging.` },
    { p: '<b>Actions.</b> Harbourside reviews its discounting and its end-of-day pastry orders. The roster rule moves to quarterly bands from 2031, so a closure or a quiet season sheds shifts. The roastery’s wholesale variances go to Kwame Asante and Ana with the standard-cost variances in “Standard costing and variance analysis”, which explains why the roastery itself earned less than budgeted on more coffee.' },
    { p: '<b>Beyond Lantern.</b> Software firms flex hosting costs by active users and support costs by tickets; airlines flex fuel by block hours; hospitals flex nursing by patient days. The question is always the same: what should this have cost at the activity we actually had?' },
  ],
  summary: [
    'A static budget is prepared for one level of activity; a flexible budget recalculates it for the actual activity with the same prices, rates and cost behaviour.',
    'Actual − static = flexible-budget variance (actual − flexible) + sales-volume variance (flexible − static).',
    'Flex each line by its behaviour: variable lines scale, fixed lines stay, step costs change only when a band is crossed.',
    'Favourable (F) raises profit and unfavourable (U) lowers it; neither says whether the decision behind it was good.',
    'The sales-volume variance splits into a sales quantity variance (total units at the budgeted mix) and a sales mix variance (the shift between products); the sales price variance is (actual − budgeted price) × actual units.',
    `Lantern 2030: Millbrook’s ${m0(rep('Millbrook').income.total)} U is ${m0(rep('Millbrook').income.volumeVariance)} U of volume and ${m0(-rep('Millbrook').income.flexibleVariance)} F at its actual activity; Harbourside’s ${m0(-rep('Harbourside').income.total)} F is ${m0(-rep('Harbourside').income.volumeVariance)} F of volume and ${m0(rep('Harbourside').income.flexibleVariance)} U at its actual activity.`,
  ],
  glossary: [
    { term: 'Static budget', def: 'A budget prepared for a single, planned level of activity and not adjusted afterwards. A master budget is a static budget.' },
    { term: 'Flexible budget', def: 'A budget recalculated for the level of activity actually achieved, using the original budget’s prices, rates and cost behaviour.' },
    { term: 'Flexible-budget variance', def: 'The difference between actual results and the flexible budget for the actual activity: the part of a budget difference caused by prices, rates, usage and spending rather than by volume.' },
    { term: 'Sales-volume variance', def: 'The difference between the flexible budget and the static budget: the effect on profit of selling a different quantity from the one budgeted, at budgeted prices and costs.' },
    { term: 'Favourable variance', def: 'A difference from budget that increases profit: revenue above the comparison, or a cost below it. Labelled F.' },
    { term: 'Unfavourable variance', def: 'A difference from budget that reduces profit: revenue below the comparison, or a cost above it. Labelled U. Also called an adverse variance.' },
    { term: 'Sales price variance', def: 'The effect on revenue of selling at a price different from budget: (actual price − budgeted price) × actual units sold.' },
    { term: 'Sales mix variance', def: 'The part of a sales-volume variance caused by selling products in proportions different from the budgeted mix, valued at each product’s budgeted contribution per unit.' },
    { term: 'Sales quantity variance', def: 'The part of a sales-volume variance caused by selling a different total number of units from budget, valued at the budgeted mix’s weighted average contribution per unit.' },
    { term: 'Management by exception', def: 'Concentrating management attention on the variances that are significant (large, persistent or growing) and leaving those within normal limits.' },
  ],
  references: [
    { text: 'Franklin, M., Graybeal, P. and Cooper, D. (2019). <i>Principles of Accounting, Volume 2: Managerial Accounting</i>, section 7.4, “Prepare Flexible Budgets”. OpenStax.', url: 'https://openstax.org/books/principles-managerial-accounting/pages/7-4-prepare-flexible-budgets', checked: '2026-12-22' },
    { text: 'Franklin, M., Graybeal, P. and Cooper, D. (2019). <i>Principles of Accounting, Volume 2: Managerial Accounting</i>, section 7.5, “Explain How Budgets Are Used to Evaluate Goals”. OpenStax.', url: 'https://openstax.org/books/principles-managerial-accounting/pages/7-5-explain-how-budgets-are-used-to-evaluate-goals', checked: '2026-12-22' },
  ],
  checks: [
    // inputs
    { what: 'Harbourside budget tx', value: 26_000, shown: bud.Harbourside.transactions }, { what: 'Millbrook budget tx', value: 49_000, shown: bud.Millbrook.transactions },
    { what: 'Harbourside actual tx', value: 27_800, shown: act.Harbourside.transactions }, { what: 'Millbrook actual tx', value: 45_600, shown: act.Millbrook.transactions },
    { what: 'Millbrook drop %', value: (49_000 - 45_600) / 49_000 * 100, shown: +(mbDrop * 100).toFixed(1), tol: 0.05 },
    { what: 'Tickets', value: 5.6 + 3.5, shown: bud.Harbourside.ticket + bud.Millbrook.ticket },
    { what: 'Variable per tx Harbourside', value: varTxH('Harbourside'), shown: +D.cafes.variablePerTransaction.Harbourside.toFixed(2), tol: 0.005 },
    { what: 'Variable per tx Millbrook', value: varTxH('Millbrook'), shown: +D.cafes.variablePerTransaction.Millbrook.toFixed(2), tol: 0.005 },
    { what: 'Kitchen variable', value: 0.62, shown: kitchenVar },
    // barista rule
    { what: 'Base hours', value: 1_008, shown: CAFES.baristaBaseHours }, { what: 'Block hours', value: 504, shown: CAFES.baristaBlockHours }, { what: 'Block hours a week', value: 504 / 50.4, shown: 10 },
    { what: 'Bands', value: 7_200 + 10_000, shown: CAFES.baristaBand.Harbourside + CAFES.baristaBand.Millbrook },
    { what: 'Wage', value: 20.2, shown: CAFES.baristaWage }, { what: 'Actual wage', value: 20.45, shown: act.Millbrook.baristaWage },
    { what: 'Millbrook blocks budget', value: Math.ceil(4.9), shown: 5 }, { what: 'Millbrook blocks actual', value: Math.ceil(4.56), shown: 5 },
    { what: 'Millbrook 4.9', value: 49_000 / 10_000, shown: 4.9 }, { what: 'Millbrook 4.56', value: 45_600 / 10_000, shown: 4.56 },
    { what: 'Millbrook barista flex', value: (1_008 + 5 * 504) * 20.2, shown: +H.Millbrook.fx.bw.toFixed(2) },
    { what: 'Millbrook to drop', value: 40_000, shown: mbToDrop }, { what: 'Millbrook fewer to drop', value: 45_600 - 40_000, shown: 5_600 },
    { what: 'Millbrook std hours', value: 1_008 + 5 * 504, shown: bwSplit('Millbrook').stdH },
    { what: 'Millbrook extra hours', value: 3_540 - 3_528, shown: 12 }, { what: 'Harbourside extra hours', value: 3_060 - 3_024, shown: 36 },
    { what: 'Millbrook actual barista', value: 3_540 * 20.45, shown: +H.Millbrook.ac.bw.toFixed(2) },
    { what: 'Millbrook barista variance', value: 3_540 * 20.45 - 3_528 * 20.2, shown: +(H.Millbrook.ac.bw - H.Millbrook.fx.bw).toFixed(2) },
    { what: 'Millbrook rate', value: 0.25 * 3_540, shown: +bwSplit('Millbrook').rate.toFixed(2) }, { what: 'Millbrook hours', value: 12 * 20.2, shown: +bwSplit('Millbrook').hours.toFixed(2) },
    { what: 'Harbourside rate', value: 0.25 * 3_060, shown: Math.round(bwSplit('Harbourside').rate) }, { what: 'Harbourside hours', value: 36 * 20.2, shown: Math.round(bwSplit('Harbourside').hours), tol: 0.5 },
    // static and flexible, by hand vs engine
    ...CN.flatMap((c) => [
      { what: `${c} static income`, value: H[c].st.income, shown: Math.round(R[c].static.operatingIncome), tol: 0.5 },
      { what: `${c} flexible income`, value: H[c].fx.income, shown: Math.round(R[c].flexible.operatingIncome), tol: 0.5 },
      { what: `${c} actual income`, value: H[c].ac.income, shown: Math.round(rep(c).income.actual), tol: 0.5 },
      { what: `${c} flexible-budget variance`, value: H[c].fx.income - H[c].ac.income, shown: Math.round(rep(c).income.flexibleVariance), tol: 0.5 },
      { what: `${c} volume variance`, value: H[c].st.income - H[c].fx.income, shown: Math.round(rep(c).income.volumeVariance), tol: 0.5 },
      { what: `${c} total variance`, value: H[c].st.income - H[c].ac.income, shown: Math.round(rep(c).income.total), tol: 0.5 },
      { what: `${c} sales flex`, value: H[c].fx.sales, shown: Math.round(row(c, 'Sales').flexible) },
      { what: `${c} vc flex`, value: H[c].fx.vc, shown: Math.round(row(c, 'Coffee, milk, cups, pastries and card fees').flexible), tol: 0.5 },
      { what: `${c} vc static`, value: H[c].st.vc, shown: Math.round(row(c, 'Coffee, milk, cups, pastries and card fees').static), tol: 0.5 },
      { what: `${c} utilities flex`, value: H[c].fx.ut, shown: Math.round(row(c, 'Utilities').flexible) },
      { what: `${c} utilities static`, value: H[c].st.ut, shown: Math.round(row(c, 'Utilities').static) },
      { what: `${c} barista static`, value: H[c].st.bw, shown: Math.round(row(c, 'Barista wages').static), tol: 0.5 },
      { what: `${c} barista actual`, value: H[c].ac.bw, shown: Math.round(row(c, 'Barista wages').actual) },
      { what: `${c} sales variance`, value: -priceH(c), shown: Math.round(row(c, 'Sales').flexibleVariance) },
      { what: `${c} vc variance`, value: H[c].ac.vc - H[c].fx.vc, shown: Math.round(row(c, 'Coffee, milk, cups, pastries and card fees').flexibleVariance), tol: 0.5 },
      { what: `${c} barista variance`, value: H[c].ac.bw - H[c].fx.bw, shown: Math.round(row(c, 'Barista wages').flexibleVariance), tol: 0.5 },
      { what: `${c} actual ticket`, value: act[c].revenue / act[c].transactions, shown: +(act[c].revenue / act[c].transactions).toFixed(2) },
      { what: `${c} cm`, value: cmH(c), shown: +cmH(c).toFixed(2), tol: 0.005 },
      { what: `${c} price variance`, value: priceH(c), shown: -Math.round(sv(c).price) },
      { what: `${c} mix`, value: mixH(c), shown: -Math.round(sv(c).mix), tol: 0.5 },
      { what: `${c} engine volume ties to report`, value: sv(c).volume, shown: Math.round(rep(c).income.volumeVariance), tol: 0.5 },
    ]),
    { what: 'Printed: Harbourside volume', value: 6_751, shown: Math.round(-rep('Harbourside').income.volumeVariance) },
    { what: 'Printed: Millbrook volume', value: 7_583, shown: Math.round(rep('Millbrook').income.volumeVariance) },
    { what: 'Printed: Millbrook actual', value: -1_927, shown: Math.round(rep('Millbrook').income.actual) },
    { what: 'Printed: Millbrook budget', value: 4_618, shown: Math.round(rep('Millbrook').income.static) },
    { what: 'Harbourside change in income', value: H.Harbourside.ac.income - H.Harbourside.st.income, shown: 1_623, tol: 0.5 },
    { what: 'Rent', value: 24_000, shown: rent },
    { what: 'Millbrook utilities fixed', value: 3_600, shown: bud.Millbrook.utilities.fixed }, { what: 'Millbrook utilities rate', value: 0.025, shown: bud.Millbrook.utilities.perTransaction },
    { what: 'Millbrook other fixed', value: 5_800, shown: bud.Millbrook.otherFixed },
    { what: 'Lost Millbrook tx', value: 3_400, shown: bud.Millbrook.transactions - act.Millbrook.transactions },
    { what: 'Extra Harbourside tx', value: 1_800, shown: act.Harbourside.transactions - bud.Harbourside.transactions },
    // mix and quantity
    { what: 'BQ', value: 75_000, shown: BQ }, { what: 'AQ', value: 73_400, shown: AQ },
    { what: 'Harbourside budget mix', value: 26 / 75 * 100, shown: +(bud.Harbourside.transactions / BQ * 100).toFixed(1), tol: 0.05 },
    { what: 'Harbourside actual mix', value: 27_800 / 73_400 * 100, shown: +(act.Harbourside.transactions / AQ * 100).toFixed(1), tol: 0.05 },
    { what: 'Harbourside budget mix 4dp', value: 26 / 75, shown: +(26 / 75).toFixed(4), tol: 0.00005 },
    { what: 'Weighted cm', value: (26_000 * cmH('Harbourside') + 49_000 * cmH('Millbrook')) / 75_000, shown: +wcmH.toFixed(4), tol: 0.00005 },
    ...CN.map((c) => ({ what: `${c} cm 4dp`, value: (bud[c].transactions * bud[c].ticket - H[c].st.vc) / bud[c].transactions - bud[c].utilities.perTransaction, shown: +cmH(c).toFixed(4), tol: 0.00005 })),
    { what: 'Quantity as printed', value: -1_600 * 2.7573, shown: Math.round(qtyH), tol: 0.5 },
    { what: 'Mix as printed', value: 2_354.7 * (3.7504 - 2.2303), shown: Math.round(mixH('Harbourside') + mixH('Millbrook')), tol: 0.5 },
    { what: 'Harbourside mix as printed', value: (27_800 - 73_400 * 0.3467) * 3.7504, shown: Math.round(mixH('Harbourside')), tol: 10 },
    // the exception rule, by hand: over $1,000, or over both 5% and $500
    { what: 'Exceptions', value: [2_224, 1_073.65, 1_492.2, 38, 300, 2_736, 661.3, 1_127.4, 60, 150].filter((v) => v > 1_000).length, shown: exceptions.length },
    { what: 'Exceptions at Harbourside', value: 3, shown: exceptions.filter((x) => x.c === 'Harbourside').length },
    { what: 'Harbourside other fixed %', value: 300 / 5_000 * 100, shown: +(row('Harbourside', 'Other fixed costs').flexibleVariance / row('Harbourside', 'Other fixed costs').flexible * 100).toFixed(1) },
    { what: 'Quantity', value: qtyH, shown: -Math.round(cafeSales.quantity), tol: 0.5 },
    { what: 'Mix total', value: mixH('Harbourside') + mixH('Millbrook'), shown: -Math.round(cafeSales.mix), tol: 0.5 },
    { what: 'Mix via cm difference', value: (27_800 - 73_400 * 26 / 75) * (cmH('Harbourside') - cmH('Millbrook')), shown: Math.round(mixH('Harbourside') + mixH('Millbrook')), tol: 0.5 },
    { what: 'Net volume cents', value: rep('Millbrook').income.volumeVariance + rep('Harbourside').income.volumeVariance, shown: +(-(mixH('Harbourside') + mixH('Millbrook') + qtyH)).toFixed(2) },
    { what: 'Net volume', value: mixH('Harbourside') + mixH('Millbrook') + qtyH, shown: Math.round(rep('Harbourside').income.volumeVariance * -1 - rep('Millbrook').income.volumeVariance), tol: 1 },
    { what: 'Price total', value: priceH('Harbourside') + priceH('Millbrook'), shown: -Math.round(cafeSales.price) },
    { what: 'Engine volume total', value: -(mixH('Harbourside') + mixH('Millbrook') + qtyH), shown: Math.round(cafeSales.volume), tol: 0.5 },
    { what: 'At budgeted mix Harbourside', value: 73_400 * 26 / 75, shown: Math.round(AQ * bud.Harbourside.transactions / BQ), tol: 0.5 },
    { what: 'At budgeted mix Millbrook', value: 73_400 * 49 / 75, shown: Math.round(AQ * bud.Millbrook.transactions / BQ), tol: 0.5 },
    { what: 'Mix shift', value: 27_800 - 73_400 * 26 / 75, shown: Math.round(act.Harbourside.transactions - AQ * bud.Harbourside.transactions / BQ), tol: 0.5 },
    { what: 'Harbourside vc over %', value: (51_380 - H.Harbourside.fx.vc) / H.Harbourside.fx.vc * 100, shown: +(row('Harbourside', 'Coffee, milk, cups, pastries and card fees').flexibleVariance / row('Harbourside', 'Coffee, milk, cups, pastries and card fees').flexible * 100).toFixed(1), tol: 0.05 },
    { what: 'Proportional barista cut', value: H.Millbrook.st.bw * 3_400 / 49_000, shown: Math.round(H.Millbrook.st.bw * mbDrop), tol: 0.5 },
    // wholesale
    { what: 'Wholesale budget kg', value: 1_300 + 400 + 250 + 200 + 100, shown: wsBudKg }, { what: 'Wholesale actual kg', value: 1_500 + 500 + 300 + 200 + 100, shown: wsActKg },
    { what: 'Cove price', value: 28.5, shown: wsCove.price }, { what: 'Cove kg', value: 600, shown: wsCove.kg }, { what: 'HB list', value: 30, shown: P.wholesale.HB },
    { what: 'Wholesale price variance', value: wsPriceH, shown: Math.round(WS.price) },
    { what: 'Wholesale quantity', value: (2_600 - 2_250) * WS.budgetCmPerUnit, shown: -Math.round(WS.quantity), tol: 0.5 },
    { what: 'Wholesale mix + quantity = volume', value: WS.mix + WS.quantity, shown: Math.round(WS.volume), tol: 0.5 },
    { what: 'Wholesale mix', value: 197.55, shown: Math.round(WS.mix), tol: 0.5 },
    // bike workshop
    { what: 'Bike static', value: 400 * 60 - 11_000, shown: 13_000 }, { what: 'Bike flex', value: 460 * 60 - 11_000, shown: 16_600 }, { what: 'Bike actual', value: 40_020 - 14_260 - 8_400 - 3_000, shown: 14_360 },
    { what: 'Bike engine flex', value: bwFlex.operatingIncome, shown: bwFx }, { what: 'Bike engine actual', value: bwRep.income.actual, shown: bwAc },
    { what: 'Bike volume', value: 60 * 60, shown: 3_600 }, { what: 'Bike flex var', value: 16_600 - 14_360, shown: 2_240 },
    { what: 'Bike revenue var', value: 41_400 - 40_020, shown: 1_380 }, { what: 'Bike parts var', value: 14_260 - 13_800, shown: 460 }, { what: 'Bike wage var', value: 400, shown: 400 },
    { what: 'Bike avg price', value: 40_020 / 460, shown: 87 }, { what: 'Bike total', value: 14_360 - 13_000, shown: 1_360 },
    { what: 'Bike flex revenue', value: 460 * 90, shown: 41_400 }, { what: 'Bike flex parts', value: 460 * 30, shown: 13_800 },
    { what: 'Exception threshold', value: 5, shown: EXC.pct * 100 }, { what: 'Exception months', value: 3, shown: EXC.months },
  ],
};
