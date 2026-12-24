// flexible-budgets-and-variances.ex.js — F12 · Flexible budgets and variances: widgets, practice and the knowledge
// check (answer keys live here). Lantern figures from case.js (CAFES, DERIVED.cafes.reports, DERIVED.actual.wholesaleSales);
// every num item's `check` recomputes its answer by hand. Businesses other than Lantern are fictional.
import { CAFES, ACTUAL_2030 as AC, PRICES_2030 as P, DERIVED as D } from './case.js?v=50';

const f0 = (x) => Math.round(x).toLocaleString('en-US');
const f2 = (x) => x.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const m0 = (x) => `${x < 0 ? '−' : ''}$${f0(Math.abs(x))}`;
const r2 = (x) => Math.round(x * 100) / 100;
const bud = CAFES.budget, act = CAFES.actual;
const R = D.cafes.reports;
const rep = (c) => R[c].report;
const row = (c, n) => rep(c).rows.find((r) => r.name === n);
const WS = D.actual.wholesaleSales;
const vtx = D.cafes.variablePerTransaction;

// ---- Millbrook's flexible budget for any activity and roster band (by hand)
const MB = bud.Millbrook;
function millbrook(tx, band) {
  const blocks = Math.ceil(tx / band);
  const barista = (CAFES.baristaBaseHours + blocks * CAFES.baristaBlockHours) * CAFES.baristaWage;
  const contribution = tx * (MB.ticket - vtx.Millbrook - MB.utilities.perTransaction);
  const fixed = MB.utilities.fixed + MB.otherFixed + 12 * CAFES.rentMonthly;
  return { blocks, barista, contribution, fixed, income: contribution - barista - fixed };
}
const staticMB = (band) => millbrook(MB.transactions, band);
const txGrid = Array.from({ length: 16 }, (_, i) => 30_000 + 2_000 * i);

export const widgets = {
  'fb-millbrook': {
    type: 'formula', title: 'Millbrook café: the flexible budget and its barista steps',
    intro: `Millbrook’s 2030 budget (fictional): $${f2(MB.ticket)} a transaction, $${f2(vtx.Millbrook)} of food, packaging and card fees and $${MB.utilities.perTransaction.toFixed(3)} of utilities a transaction, $${f0(MB.utilities.fixed + MB.otherFixed + 12 * CAFES.rentMonthly)} of fixed costs including rent, and barista time of ${f0(CAFES.baristaBaseHours)} hours plus ${f0(CAFES.baristaBlockHours)} hours for every band of transactions or part, at $${f2(CAFES.baristaWage)}. The static budget is ${f0(MB.transactions)} transactions; Millbrook actually served ${f0(act.Millbrook.transactions)}.`,
    inputs: [
      { id: 'tx', label: 'Transactions in the year', min: 30_000, max: 60_000, step: 200, value: act.Millbrook.transactions, fmt: 'int' },
      { id: 'band', label: 'Transactions covered by each barista block', min: 6_000, max: 14_000, step: 500, value: CAFES.baristaBand.Millbrook, fmt: 'int' },
    ],
    compute: (v) => {
      const fx = millbrook(v.tx, v.band), st = staticMB(v.band);
      const volume = fx.income - st.income;
      const propBarista = st.barista * v.tx / MB.transactions;
      const nextDrop = (fx.blocks - 1) * v.band;
      return {
        headline: { label: 'Flexible-budget operating income after rent', value: m0(fx.income) },
        rows: [
          ['Barista blocks; flexible barista wages', `${fx.blocks}; $${f0(fx.barista)}`],
          ['Contribution before barista wages', `$${f0(fx.contribution)}`],
          [`Static budget income (${f0(MB.transactions)} transactions, same band)`, m0(st.income)],
          ['Sales-volume variance', `${m0(Math.abs(volume))} ${volume >= 0 ? 'F' : 'U'}`],
          ['A block drops at', fx.blocks > 1 ? `${f0(nextDrop)} transactions or fewer` : 'no block to drop'],
        ],
        note: fx.barista === st.barista && v.tx !== MB.transactions
          ? `The roster is the same as the static budget’s, so the whole difference from budget is lost (or gained) contribution: ${f0(Math.abs(v.tx - MB.transactions))} transactions × about $${f2(MB.ticket - vtx.Millbrook - MB.utilities.perTransaction)}. Flexing barista wages in proportion would have shown $${f0(propBarista)} instead of $${f0(fx.barista)}.`
          : 'The flexible budget moves in steps: each time transactions cross a band, a 504-hour block of barista time is added or removed, and income jumps by its cost.',
        chart: { kind: 'line', x: { label: 'Transactions in the year', values: txGrid },
          series: [
            { name: 'Flexible-budget income ($)', values: txGrid.map((t) => Math.round(millbrook(t, v.band).income)) },
            { name: 'If barista wages were fully variable ($)', values: txGrid.map((t) => Math.round(millbrook(t, v.band).contribution - st.barista * t / MB.transactions - st.fixed)) },
            { name: 'Static-budget income ($)', values: txGrid.map(() => Math.round(st.income)) },
          ],
          y: { label: '$' } },
      };
    },
  },
};

// ---- exercise figures
const saas = { fixed: 4_000, perUser: 0.80, budgetUsers: 10_000, users: 12_500, actual: 14_600 };
const saasFlex = saas.fixed + saas.perUser * saas.users;
const plans = { basic: { cm: 8, budget: 8_000, actual: 7_500 }, pro: { cm: 30, budget: 2_000, actual: 3_000 } };
const pBQ = plans.basic.budget + plans.pro.budget, pAQ = plans.basic.actual + plans.pro.actual;
const pMix = (plans.basic.actual - pAQ * plans.basic.budget / pBQ) * plans.basic.cm + (plans.pro.actual - pAQ * plans.pro.budget / pBQ) * plans.pro.cm;
const pQty = (pAQ - pBQ) * (plans.basic.budget * plans.basic.cm + plans.pro.budget * plans.pro.cm) / pBQ;
const hbTx = 29_000;
const hbBarista = (CAFES.baristaBaseHours + Math.ceil(hbTx / CAFES.baristaBand.Harbourside) * CAFES.baristaBlockHours) * CAFES.baristaWage;
const mbCm = MB.ticket - vtx.Millbrook - MB.utilities.perTransaction;
const tick = (c) => act[c].revenue / act[c].transactions;
const gym = { budget: 1_200, price: 45, variable: 6, fixed: 31_000, actual: 1_350 };
const gymFlex = gym.actual * (gym.price - gym.variable) - gym.fixed;

export const guided = [
  {
    id: 'f12-fb-g1', type: 'steps', kind: 'numerical',
    prompt: `Marlow Software (fictional) budgets its monthly cloud hosting at $${f0(saas.fixed)} plus $${f2(saas.perUser)} per active user, for ${f0(saas.budgetUsers)} users. In March it had ${f0(saas.users)} active users and paid $${f0(saas.actual)} for hosting.`,
    steps: [
      { id: 'f12-fb-g1a', type: 'num', kind: 'numerical', prompt: 'What is the flexible budget for hosting in March ($)?', answer: saasFlex, check: () => 4_000 + 0.8 * 12_500, unit: '$', places: 0, tol: 0.5,
        wrong: [{ value: saas.fixed + saas.perUser * saas.budgetUsers, say: 'That is the static budget, for 10,000 users. Flex the variable part to the 12,500 users actually served.' }, { value: (saas.fixed + saas.perUser * saas.budgetUsers) * saas.users / saas.budgetUsers, say: 'Only the variable part scales with users; the $4,000 fixed part stays the same.' }],
        hints: ['Flexible budget = fixed part + variable rate × actual activity.'] },
      { id: 'f12-fb-g1b', type: 'num', kind: 'numerical', prompt: 'What is the flexible-budget variance for hosting ($; enter the size, the label comes next)?', answer: saas.actual - saasFlex, check: () => 14_600 - 14_000, unit: '$', places: 0, tol: 0.5,
        wrong: [{ value: saas.actual - (saas.fixed + saas.perUser * saas.budgetUsers), say: 'That compares actual with the static budget, which mixes the effect of 2,500 extra users with spending.' }],
        hints: ['Actual − flexible budget.'] },
      { id: 'f12-fb-g1c', type: 'mc', kind: 'conceptual', prompt: 'How should the hosting flexible-budget variance be labelled?', options: ['Favourable: hosting served 2,500 more users', 'Unfavourable: cost exceeds the flexible budget', 'Neither: the extra users explain the difference'], answer: 1,
        feedback: { 0: 'More users is a volume effect, already in the flexible budget. Actual cost is above what 12,500 users should have cost, which lowers profit.', 2: 'The flexible budget already allows for the extra users; the $600 is what is left after allowing for them.' },
        hints: ['A cost above its comparison lowers profit.'] },
    ],
    solution: `Flexible budget = $${f0(saas.fixed)} + $${f2(saas.perUser)} × ${f0(saas.users)} = $${f0(saasFlex)}. Actual $${f0(saas.actual)} is $${f0(saas.actual - saasFlex)} above it: unfavourable. Against the static $${f0(saas.fixed + saas.perUser * saas.budgetUsers)}, the whole $${f0(saas.actual - saas.fixed - saas.perUser * saas.budgetUsers)} would wrongly look like overspending.`,
  },
  {
    id: 'f12-fb-g2', type: 'steps', kind: 'numerical',
    prompt: `Harbourside’s 2030 operating income after rent: static budget ${m0(rep('Harbourside').income.static)}, flexible budget for ${f0(act.Harbourside.transactions)} transactions ${m0(rep('Harbourside').income.flexible)}, actual ${m0(rep('Harbourside').income.actual)}.`,
    steps: [
      { id: 'f12-fb-g2a', type: 'num', kind: 'numerical', prompt: 'What is Harbourside’s sales-volume variance ($, size only)?', answer: r2(-rep('Harbourside').income.volumeVariance), check: () => R.Harbourside.flexible.operatingIncome - R.Harbourside.static.operatingIncome, unit: '$', places: 0, tol: 1,
        wrong: [{ value: r2(rep('Harbourside').income.flexibleVariance), say: 'That is actual − flexible: the flexible-budget variance. The sales-volume variance is flexible − static.' }, { value: r2(-rep('Harbourside').income.total), say: 'That is the total variance, actual − static. Split it at the flexible budget.' }],
        hints: ['Sales-volume variance = flexible − static.'] },
      { id: 'f12-fb-g2b', type: 'num', kind: 'numerical', prompt: 'What is Harbourside’s flexible-budget variance ($, size only)?', answer: r2(rep('Harbourside').income.flexibleVariance), check: () => R.Harbourside.flexible.operatingIncome - (act.Harbourside.revenue - act.Harbourside.variable - act.Harbourside.baristaHours * act.Harbourside.baristaWage - act.Harbourside.utilities - act.Harbourside.otherFixed - 12 * CAFES.rentMonthly), unit: '$', places: 0, tol: 1,
        hints: ['Flexible-budget variance = actual − flexible; for income, actual below flexible is unfavourable.'] },
      { id: 'f12-fb-g2c', type: 'mc', kind: 'applied', prompt: 'What does the pair of variances say about Harbourside’s year?', options: ['It earned more because it was run more efficiently', 'More customers hid weaker prices and cost control', 'Both volume and cost control were better than planned', 'Its results matched the plan once volume is removed'], answer: 1,
        hints: ['One variance is favourable and one unfavourable: which is which?'],
        feedback: { 0: 'At its actual activity Harbourside earned less than its flexible budget: the efficiency side was unfavourable.', 2: 'The flexible-budget variance is unfavourable, so cost and price control were worse than planned.', 3: 'Removing volume leaves an unfavourable flexible-budget variance of several thousand dollars.' } },
    ],
    solution: `Sales-volume variance = ${m0(rep('Harbourside').income.flexible)} − ${m0(rep('Harbourside').income.static)} = ${m0(-rep('Harbourside').income.volumeVariance)} F. Flexible-budget variance = ${m0(rep('Harbourside').income.actual)} − ${m0(rep('Harbourside').income.flexible)} = −${m0(rep('Harbourside').income.flexibleVariance)}, i.e. ${m0(rep('Harbourside').income.flexibleVariance)} U. Volume more than covered weaker price and cost control.`,
  },
  {
    id: 'f12-fb-g3', type: 'mc', kind: 'conceptual',
    prompt: `Millbrook served ${f0(act.Millbrook.transactions)} transactions in 2030 against ${f0(MB.transactions)} budgeted, yet its flexible budget for barista wages equals the static budget. Why?`,
    options: [
      'Barista wages are a fixed cost that never changes with activity',
      'The wage rate rose, which offset the fall in hours',
      'Both activity levels fall in the same roster band of blocks',
      'Flexible budgets flex only revenue and variable costs',
    ],
    answer: 2,
    feedback: { 0: 'Barista wages do change with activity, in steps: a block is added for every 10,000 transactions or part.', 1: 'A flexible budget uses the budgeted wage rate; the actual rate affects the flexible-budget variance, not the flexible budget.', 3: 'Every line is flexed by its own behaviour, including step costs; this one just did not cross a step.' },
    hints: ['Divide each activity level by 10,000 and round up.'],
    solution: `${f0(MB.transactions)} ÷ 10,000 = 4.9 and ${f0(act.Millbrook.transactions)} ÷ 10,000 = 4.56: both round up to 5 blocks, so the roster, and the flexible budget for it, is unchanged.`,
  },
  {
    id: 'f12-fb-g4', type: 'num', kind: 'numerical',
    prompt: `Millbrook’s budgeted ticket was $${f2(MB.ticket)}; in 2030 it took $${f0(act.Millbrook.revenue)} from ${f0(act.Millbrook.transactions)} transactions. What was its sales price variance ($, size only)?`,
    answer: r2((tick('Millbrook') - MB.ticket) * act.Millbrook.transactions), check: () => 162_336 - 45_600 * 3.5, unit: '$', places: 0, tol: 1,
    wrong: [{ value: r2(MB.ticket * MB.transactions - act.Millbrook.revenue), say: 'That compares actual revenue with the static budget’s revenue, which mixes price with the 3,400 lost transactions. Use actual units.' }, { value: r2((tick('Millbrook') - MB.ticket) * MB.transactions), say: 'Multiply the price difference by ACTUAL transactions, not budgeted ones.' }],
    hints: ['Actual ticket = revenue ÷ transactions.', 'Price variance = (actual ticket − budgeted ticket) × actual transactions.'],
    solution: `Actual ticket = $${f0(act.Millbrook.revenue)} ÷ ${f0(act.Millbrook.transactions)} = $${f2(tick('Millbrook'))}. Variance = ($${f2(tick('Millbrook'))} − $${f2(MB.ticket)}) × ${f0(act.Millbrook.transactions)} = $${f0((tick('Millbrook') - MB.ticket) * act.Millbrook.transactions)}, favourable.`,
  },
];

export const independent = [
  {
    id: 'f12-fb-i1', type: 'num', kind: 'numerical',
    prompt: `Lantern’s wholesale budget for 2030 was ${f0(WS.budgetUnits)} kg at a weighted average contribution of $${WS.budgetCmPerUnit.toFixed(4)} a kg (price less variable production and delivery costs); it sold ${f0(WS.actualUnits)} kg. What is the wholesale sales quantity variance ($, size only)?`,
    answer: r2(-WS.quantity), check: () => 350 * 15.3324, unit: '$', places: 0, tol: 2,
    wrong: [{ value: r2(-WS.volume), say: 'That is the whole sales-volume variance, which also includes the mix effect. Quantity values the change in total kilograms at the budgeted average contribution.' }, { value: r2(350 * P.wholesale.HB), say: 'Value the extra kilograms at contribution per kg, not at a selling price.' }],
    solution: `(${f0(WS.actualUnits)} − ${f0(WS.budgetUnits)}) × $${WS.budgetCmPerUnit.toFixed(4)} = $${f0(-WS.quantity)}, favourable.`,
  },
  {
    id: 'f12-fb-i2', type: 'num', kind: 'numerical',
    prompt: `Lantern sold ${f0(AC.cove.kg)} kg of House Blend to Cove Hotels at $${f2(AC.cove.price)} a kg, against its list price of $${f2(P.wholesale.HB)}; every other wholesale sale was at list price. What was the wholesale sales price variance ($, size only)?`,
    answer: r2(WS.price), check: () => 600 * (30 - 28.5), unit: '$', places: 0, tol: 0.5,
    wrong: [{ value: r2(AC.cove.kg * AC.cove.price), say: 'That is Cove’s revenue. The price variance is the price difference × the kilograms sold at that price.' }],
    solution: `(${f2(P.wholesale.HB)} − ${f2(AC.cove.price)}) × ${f0(AC.cove.kg)} = $${f0(WS.price)}, unfavourable.`,
  },
  {
    id: 'f12-fb-i3', type: 'classify', kind: 'conceptual',
    prompt: 'Label each variance from Lantern’s 2030 reports as favourable or unfavourable.',
    items: [
      `Millbrook’s sales: actual $${f0(act.Millbrook.revenue)}, flexible budget $${f0(row('Millbrook', 'Sales').flexible)}`,
      `Harbourside’s barista wages: actual $${f0(row('Harbourside', 'Barista wages').actual)}, flexible budget $${f0(row('Harbourside', 'Barista wages').flexible)}`,
      `Millbrook’s other fixed costs: actual $${f0(act.Millbrook.otherFixed)}, budget $${f0(MB.otherFixed)}`,
      `Harbourside’s sales: actual $${f0(act.Harbourside.revenue)}, flexible budget $${f0(row('Harbourside', 'Sales').flexible)}`,
      `Millbrook’s food and packaging: flexible budget $${f0(row('Millbrook', 'Coffee, milk, cups, pastries and card fees').flexible)}, static budget $${f0(row('Millbrook', 'Coffee, milk, cups, pastries and card fees').static)}`,
    ],
    categories: ['Favourable', 'Unfavourable'],
    answer: [0, 1, 0, 1, 0],
    feedback: { 1: 'A cost above its flexible budget lowers profit: unfavourable.', 3: 'Revenue below its flexible budget lowers profit: unfavourable, even though it is above the static budget.', 4: 'Fewer transactions mean lower variable costs in the flexible budget: a favourable sales-volume variance on that line (offset by the much larger lost revenue).' },
    solution: 'Revenue above the comparison and costs below it are favourable; revenue below and costs above are unfavourable.',
  },
  {
    id: 'f12-fb-i4', type: 'num', kind: 'numerical',
    prompt: `Marlow Software (fictional) sells two plans. Budget: ${f0(plans.basic.budget)} Basic subscriptions at a contribution of $${plans.basic.cm} each and ${f0(plans.pro.budget)} Pro at $${plans.pro.cm}. Actual: ${f0(plans.basic.actual)} Basic and ${f0(plans.pro.actual)} Pro. What is the sales mix variance ($, size only)?`,
    answer: pMix, check: () => (7_500 - 10_500 * 0.8) * 8 + (3_000 - 10_500 * 0.2) * 30, unit: '$', places: 0, tol: 0.5,
    wrong: [{ value: pMix + pQty, say: 'That is the whole sales-volume variance. The mix variance holds total units at the actual 10,500 and asks what the shift towards Pro was worth.' }, { value: pQty, say: 'That is the quantity variance: 500 more subscriptions at the budgeted average contribution.' }],
    solution: `Budgeted mix 80% Basic, 20% Pro. At that mix, ${f0(pAQ)} subscriptions would be ${f0(pAQ * 0.8)} Basic and ${f0(pAQ * 0.2)} Pro. Mix = (${f0(plans.basic.actual)} − ${f0(pAQ * 0.8)}) × $${plans.basic.cm} + (${f0(plans.pro.actual)} − ${f0(pAQ * 0.2)}) × $${plans.pro.cm} = $${f0(pMix)}, favourable. Quantity = (${f0(pAQ)} − ${f0(pBQ)}) × $${f2(pQty / (pAQ - pBQ))} = $${f0(pQty)} F; together $${f0(pMix + pQty)} F.`,
  },
  {
    id: 'f12-fb-i5', type: 'mc', kind: 'applied',
    prompt: 'Farah has time to investigate two of Harbourside’s 2030 flexible-budget variances. Which pair best fits management by exception?',
    options: [
      `Utilities (${m0(row('Harbourside', 'Utilities').flexibleVariance)} U) and other fixed costs (${m0(row('Harbourside', 'Other fixed costs').flexibleVariance)} U)`,
      `The ticket (${m0(row('Harbourside', 'Sales').flexibleVariance)} U) and barista wages (${m0(row('Harbourside', 'Barista wages').flexibleVariance)} U)`,
      `Rent (no variance) and utilities (${m0(row('Harbourside', 'Utilities').flexibleVariance)} U), the fixed lines`,
      'Any two lines with favourable variances, to learn from them',
    ],
    answer: 1,
    feedback: { 0: 'These are the two smallest variances on the report. Other fixed costs are 6% over, but on a small line; $300 is not worth investigating first.', 2: 'Rent has no variance at all, and utilities’ is tiny relative to its line.', 3: 'Exceptions are chosen by size and persistence, not by sign; and Harbourside has no favourable flexible-budget variances.' },
    solution: `The ticket (${m0(row('Harbourside', 'Sales').flexibleVariance)} U) and barista wages (${m0(row('Harbourside', 'Barista wages').flexibleVariance)} U) are the two largest variances in dollars, and the café can influence both. Food and packaging (${m0(row('Harbourside', 'Coffee, milk, cups, pastries and card fees').flexibleVariance)} U) would come next.`,
  },
  {
    id: 'f12-fb-i6', type: 'short', kind: 'applied',
    prompt: 'Hollis says: “Millbrook lost money in 2030 and Harbourside beat its budget, so Harbourside’s lead deserves the bonus.” Write a reply to Hollis of three or four sentences, using the level-2 reports.',
    rubric: ['Separates the sales-volume variance from the flexible-budget variance for each café.', 'States that Millbrook’s shortfall came from volume (the road closure), outside the café team’s control.', 'States that Millbrook beat its flexible budget while Harbourside fell short of its own.', 'Draws a sensible conclusion about judging managers on flexible-budget variances.'],
    model: `Most of the gap is volume. Millbrook lost ${m0(rep('Millbrook').income.volumeVariance)} of contribution to fewer transactions in the year its road was closed for three months, but at the activity it achieved it beat its flexible budget by ${m0(-rep('Millbrook').income.flexibleVariance)}. Harbourside gained ${m0(-rep('Harbourside').income.volumeVariance)} from extra customers but fell ${m0(rep('Harbourside').income.flexibleVariance)} short of its flexible budget through a lower ticket and higher food and wage costs. On the results at the activity each café achieved, Millbrook did better, so I would look into Harbourside’s variances before paying a bonus.`,
    solution: 'Compare each café with its flexible budget, not its static budget.',
  },
];

export const check = [
  {
    id: 'f12-fb-k1', type: 'mc', kind: 'conceptual',
    prompt: 'What does a flexible budget change from the static budget?',
    options: [
      'The activity level, and nothing else',
      'The prices and cost rates, to match actual ones',
      'Both the activity level and the cost rates',
      'Only the fixed costs, which are re-estimated',
    ],
    answer: 0,
    feedback: { 1: 'Using actual prices and rates would hide the flexible-budget variance; the flexible budget keeps budgeted ones.', 2: 'Only activity changes; budgeted prices, rates and cost behaviour stay the same.', 3: 'Fixed costs stay at their budgeted amounts within the relevant range.' },
    solution: 'A flexible budget applies the original budget’s prices, rates and cost formulas to the activity actually achieved.',
  },
  {
    id: 'f12-fb-k2', type: 'num', kind: 'numerical',
    prompt: `Tidepool Fitness (fictional) budgeted ${f0(gym.budget)} class passes a month at $${gym.price}, with variable costs of $${gym.variable} a pass and fixed costs of $${f0(gym.fixed)}. It sold ${f0(gym.actual)}. What is its flexible-budget operating income ($)?`,
    answer: gymFlex, check: () => 1_350 * 39 - 31_000, unit: '$', places: 0, tol: 0.5,
    wrong: [{ value: gym.budget * (gym.price - gym.variable) - gym.fixed, say: 'That is the static budget at 1,200 passes. Flex to the 1,350 sold.' }, { value: gym.actual * (gym.price - gym.variable) - gym.fixed * gym.actual / gym.budget, say: 'Fixed costs do not scale with passes sold.' }],
    solution: `${f0(gym.actual)} × ($${gym.price} − $${gym.variable}) − $${f0(gym.fixed)} = $${f0(gymFlex)}.`,
  },
  {
    id: 'f12-fb-k3', type: 'num', kind: 'numerical',
    prompt: `Millbrook served ${f0(MB.transactions - act.Millbrook.transactions)} fewer transactions than budgeted. Its budgeted contribution per transaction (ticket less food, packaging, card fees and utilities) was $${f2(mbCm)}, and its barista roster did not change. What was its sales-volume variance ($, size only)?`,
    answer: r2(rep('Millbrook').income.volumeVariance), check: () => 3_400 * mbCm, unit: '$', places: 0, tol: 2,
    wrong: [{ value: r2(3_400 * MB.ticket), say: 'That is lost revenue. The lost transactions would also have carried variable costs; value them at contribution.' }],
    solution: `${f0(MB.transactions - act.Millbrook.transactions)} × $${f2(mbCm)} = $${f0(rep('Millbrook').income.volumeVariance)}, unfavourable. With no step change, lost contribution is the whole sales-volume variance.`,
  },
  {
    id: 'f12-fb-k4', type: 'mc', kind: 'conceptual',
    prompt: 'A café lead cuts barista hours below the roster, and the barista flexible-budget variance becomes favourable. Queues lengthen and the average ticket falls. What should the report’s reader conclude?',
    options: [
      'The favourable variance shows good cost control',
      'The ticket variance is unrelated to the barista variance',
      'The roster standard should be cut to match',
      'Favourable is not good: one variance bought another',
    ],
    answer: 3,
    feedback: { 0: 'The saving in wages was paid for with lost revenue; “favourable” only describes the arithmetic of one line.', 1: 'Variances interact: fewer baristas can slow service and lower the ticket.', 2: 'Cutting the standard to match a cut that hurt sales would build the problem into the budget.' },
    solution: 'Variances are interdependent. Read them together, and ask what caused each, before praising or blaming.',
  },
  {
    id: 'f12-fb-k5', type: 'num', kind: 'numerical',
    prompt: `Harbourside’s roster adds a ${f0(CAFES.baristaBlockHours)}-hour block for every ${f0(CAFES.baristaBand.Harbourside)} transactions or part, on top of ${f0(CAFES.baristaBaseHours)} base hours, at $${f2(CAFES.baristaWage)} an hour. What would its flexible budget for barista wages have been at ${f0(hbTx)} transactions ($, 2 decimals)?`,
    answer: r2(hbBarista), check: () => (1_008 + 5 * 504) * 20.2, unit: '$', places: 2, tol: 0.01,
    wrong: [{ value: r2((1_008 + 4 * 504) * 20.2), say: `${f0(hbTx)} ÷ 7,200 = 4.03: “or part” means rounding up to 5 blocks, not down to 4.` }, { value: r2(R.Harbourside.static.lines.find((l) => l.name === 'Barista wages').amount * hbTx / bud.Harbourside.transactions), say: 'A step cost does not scale in proportion: count the blocks.' }],
    solution: `${f0(hbTx)} ÷ ${f0(CAFES.baristaBand.Harbourside)} = ${(hbTx / CAFES.baristaBand.Harbourside).toFixed(2)}, so 5 blocks. Hours = ${f0(CAFES.baristaBaseHours)} + 5 × ${f0(CAFES.baristaBlockHours)} = ${f0(CAFES.baristaBaseHours + 5 * CAFES.baristaBlockHours)}; wages = ${f0(CAFES.baristaBaseHours + 5 * CAFES.baristaBlockHours)} × $${f2(CAFES.baristaWage)} = $${f2(hbBarista)}.`,
  },
  {
    id: 'f12-fb-k6', type: 'mc', kind: 'applied',
    prompt: `Lantern’s cafés served ${f0(act.Harbourside.transactions + act.Millbrook.transactions)} transactions against ${f0(MB.transactions + bud.Harbourside.transactions)} budgeted, with a larger share at Harbourside, whose contribution per transaction is higher. Which describes their combined sales-volume variance?`,
    options: [
      'Mix and quantity both unfavourable',
      'Mix favourable, quantity unfavourable',
      'Mix unfavourable, quantity favourable',
      'Mix and quantity both favourable',
    ],
    answer: 1,
    feedback: { 0: 'A shift towards the higher-contribution café makes the mix variance favourable.', 2: 'Fewer transactions in total make the quantity variance unfavourable; the shift towards Harbourside makes mix favourable.', 3: 'Total transactions fell, so quantity is unfavourable.' },
    solution: `Fewer transactions in total: quantity unfavourable. A shift towards Harbourside: mix favourable. Net, the quantity effect is larger, so the combined sales-volume variance is unfavourable.`,
  },
];
