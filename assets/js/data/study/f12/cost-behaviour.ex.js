// cost-behaviour.ex.js — F12 · Cost behaviour: widgets, practice and the knowledge check (answer keys live here).
// Figures from case.js (CAFES, CAFE_MONTHS — SIMULATED — and DERIVED.cafes) and core/managerial.js; every num item's
// `check` recomputes its answer by hand.
import { CAFES, CAFE_MONTHS, DERIVED as D } from './case.js?v=49';
import * as M from '../../../core/managerial.js?v=49';

const f0 = (x) => Math.round(x).toLocaleString('en-US').replace(/^-/, '−');
const f2 = (x) => x.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).replace(/^-/, '−');
const usd0 = (x) => (Math.round(x) < 0 ? '−$' : '$') + f0(Math.abs(x));
const pc = (x, d = 1) => (x * 100).toFixed(d);
const r2 = (x) => Math.round(x * 100) / 100;

const HB = CAFES.budget.Harbourside, MB = CAFES.budget.Millbrook;
const vH = D.cafes.variablePerTransaction.Harbourside, vM = D.cafes.variablePerTransaction.Millbrook;
const rentYear = 12 * CAFES.rentMonthly;
const blocks = (cafe, tx) => Math.ceil(tx / CAFES.baristaBand[cafe] - 1e-12);
const barista = (cafe, tx, wage = CAFES.baristaWage) => (CAFES.baristaBaseHours + blocks(cafe, tx) * CAFES.baristaBlockHours) * wage;
const cmH = HB.ticket - vH - HB.utilities.perTransaction, cmM = MB.ticket - vM - MB.utilities.perTransaction;
const oiH = (tx, wage) => tx * cmH - barista('Harbourside', tx, wage) - HB.utilities.fixed - HB.otherFixed - rentYear;
const EH = D.cafes.estimates.Harbourside;

const pts = (cafe, dropPipe) => CAFE_MONTHS.rows.filter((r) => r.cafe === cafe && !(dropPipe && cafe === CAFE_MONTHS.outlier.cafe && r.month === CAFE_MONTHS.outlier.month)).map((r) => ({ x: r.transactions, y: r.operatingCost, month: r.month }));
const mb = CAFE_MONTHS.rows.filter((r) => r.cafe === 'Millbrook');
const GRID = [0, 500, 1000, 1500, 2000, 2500, 3000, 3500, 4000, 4500, 5000, 5500, 6000];
const TX = [15000, 16500, 18000, 19500, 21000, 22500, 24000, 25500, 27000, 28500, 30000, 31500, 33000, 34500, 36000];

export const widgets = {
  'cb-harbourside': {
    type: 'formula', title: 'Harbourside’s costs at different levels of trade (2030 budget rates)',
    intro: `Variable costs of $${f2(vH)} a transaction plus $${f2(HB.utilities.perTransaction)} of utilities; barista labour in blocks of ${f0(CAFES.baristaBlockHours)} hours for each ${f0(CAFES.baristaBand.Harbourside)} transactions or part; utilities, other costs and rent fixed.`,
    inputs: [
      { id: 'tx', label: 'Transactions in the year', min: 15000, max: 36000, step: 100, value: HB.transactions, fmt: 'int' },
      { id: 'wage', label: 'Barista wage an hour', min: 18, max: 24, step: 0.1, value: CAFES.baristaWage, fmt: 'money' },
    ],
    compute: (v) => {
      const sales = HB.ticket * v.tx, variable = (vH + HB.utilities.perTransaction) * v.tx, bw = barista('Harbourside', v.tx, v.wage);
      const fixedOther = HB.utilities.fixed + HB.otherFixed + rentYear, oi = sales - variable - bw - fixedOther;
      const b = blocks('Harbourside', v.tx), top = b * CAFES.baristaBand.Harbourside;
      return {
        headline: { label: 'Operating income for the year', value: usd0(oi) },
        rows: [
          ['Sales', `$${f0(sales)}`],
          ['Variable costs', `$${f0(variable)}`],
          ['Contribution margin', `$${f0(sales - variable)} (${pc((sales - variable) / sales)}%)`],
          ['Barista blocks and wages', `${b} blocks, $${f0(bw)}`],
          ['Utilities (fixed part), other costs and rent', `$${f0(fixedOther)}`],
          ['Total cost a transaction', `$${f2((variable + bw + fixedOther) / v.tx)}`],
        ],
        note: `This barista roster covers ${f0(top - CAFES.baristaBand.Harbourside + 1)} to ${f0(top)} transactions: within that band every extra transaction adds $${f2(cmH)} to operating income. One more transaction past ${f0(top)} needs another block of $${f0(CAFES.baristaBlockHours * v.wage)}.`,
        chart: {
          kind: 'line', x: { label: 'Transactions in the year', values: TX },
          series: [
            { name: 'Sales', values: TX.map((t) => r2(HB.ticket * t)) },
            { name: 'Total costs', values: TX.map((t) => r2((vH + HB.utilities.perTransaction) * t + barista('Harbourside', t, v.wage) + fixedOther)) },
            { name: 'Barista wages', values: TX.map((t) => r2(barista('Harbourside', t, v.wage))) },
          ],
          y: { label: '$ a year', format: 'money' },
        },
      };
    },
  },
  'cb-estimate': {
    type: 'formula', title: 'High-low against least squares (SIMULATED café data, 2028–2029)',
    intro: 'Each café’s monthly operating cost excluding rent against its transactions. Choose the café, whether to keep Millbrook’s burst-pipe month, and a month’s transactions to predict.',
    inputs: [
      { id: 'cafe', label: 'Café (0 = Harbourside, 1 = Millbrook)', min: 0, max: 1, step: 1, value: 1, fmt: 'int' },
      { id: 'pipe', label: 'Keep Millbrook’s burst-pipe month (1 = yes, 0 = no)', min: 0, max: 1, step: 1, value: 1, fmt: 'int' },
      { id: 'x', label: 'Transactions in the month to predict', min: 0, max: 6000, step: 100, value: 4000, fmt: 'int' },
    ],
    compute: (v) => {
      const cafe = v.cafe === 1 ? 'Millbrook' : 'Harbourside';
      const P = pts(cafe, v.pipe === 0), hl = M.highLow(P), reg = M.costRegression(P);
      const lo = Math.min(...P.map((p) => p.x)), hi = Math.max(...P.map((p) => p.x)), inside = v.x >= lo && v.x <= hi;
      return {
        headline: { label: `${cafe}: least-squares cost formula`, value: `${usd0(reg.fixed)} + $${f2(reg.variable)} × transactions` },
        rows: [
          ['High-low formula', `${usd0(hl.fixed)} + $${f2(hl.variable)} × transactions`],
          ['R² of the least-squares line', `${pc(reg.r2)}%`],
          ['Months used; transactions observed', `${P.length}; ${f0(lo)} to ${f0(hi)}`],
          [`Predicted cost at ${f0(v.x)}: high-low`, usd0(hl.fixed + hl.variable * v.x)],
          [`Predicted cost at ${f0(v.x)}: least squares`, usd0(reg.fixed + reg.variable * v.x)],
        ],
        note: `${inside ? `${f0(v.x)} transactions is inside the data, so the predictions are interpolation.` : `${f0(v.x)} transactions is outside the ${f0(lo)}–${f0(hi)} observed: the formulas are being extrapolated and may be badly wrong.`} ${hl.fixed < 0 ? 'The high-low intercept is negative, which no real fixed cost can be: one of its two months is unusual.' : ''} The lines on the chart run to zero transactions only to show the intercepts; neither describes an empty café.`,
        chart: {
          kind: 'line', x: { label: 'Transactions in a month', values: GRID },
          series: [
            { name: 'High-low line', values: GRID.map((g) => r2(hl.fixed + hl.variable * g)) },
            { name: 'Least-squares line', values: GRID.map((g) => r2(reg.fixed + reg.variable * g)) },
          ],
          y: { label: '$ a month', format: 'money' },
        },
      };
    },
  },
  'cb-millbrook-scatter': {
    type: 'scatter',
    title: 'Millbrook: operating cost excluding rent against transactions, by month, 2028–2029 (SIMULATED)',
    x: { name: 'Transactions in the month', values: mb.map((r) => r.transactions) },
    y: { name: 'Operating cost excluding rent', values: mb.map((r) => r.operatingCost), unit: '$' },
    labels: mb.map((r) => r.month),
    show: ['pearson', 'r2'], toggles: ['line'], defaults: { line: true }, exclude: 1,
    note: `The point at the top right is ${CAFE_MONTHS.outlier.month}, the month ${CAFE_MONTHS.outlier.cause}. Leaving it out lowers R² from ${pc(D.cafes.estimates.Millbrook.regression.r2)}% to ${pc(D.cafes.estimates.Millbrook.withoutOutlier.regression.r2)}%: the burst pipe made the fit look better than it is, because its extra cost landed in the busiest month.`,
  },
};

export const guided = [
  {
    id: 'f12-cb-g1', type: 'classify', kind: 'conceptual',
    prompt: 'With transactions as the activity measure, how does each of Lantern’s café costs behave?',
    items: ['Milk for each drink', 'The café lease, $2,000 a month', 'Electricity: a standing charge plus usage', 'Barista shifts added for each band of trade', 'Card fees, a percentage of each sale', 'A phone plan with a monthly fee and a charge per call'],
    categories: ['Variable', 'Fixed', 'Mixed', 'Step'],
    answer: [0, 1, 2, 3, 0, 2],
    hints: ['Ask what happens to the total when transactions double.', 'A step cost jumps at bands of activity and is flat in between.'],
    solution: 'Milk and card fees are variable; the lease is fixed; electricity and the phone plan are mixed (a fixed charge plus usage); the barista roster is a step cost.',
  },
  {
    id: 'f12-cb-g2', type: 'steps', kind: 'numerical',
    prompt: 'A dry cleaner (fictional) recorded garments cleaned and total cost for five months: January 3,200 garments, $9,840; February 2,800, $9,100; March 4,100, $11,700; April 3,600, $10,900; May 4,600, $12,060.',
    steps: [
      { id: 'f12-cb-g2a', type: 'num', kind: 'numerical', prompt: 'Using the high-low method, what is the variable cost a garment ($)?', answer: 1.64, check: () => (12060 - 9100) / (4600 - 2800), unit: '$', places: 2, tol: 0.01,
        wrong: [{ value: r2((11700 - 9100) / (4100 - 2800)), say: 'That uses March. The busiest month is May (4,600 garments).' }],
        hints: ['Pick the months with the most and fewest garments.', 'Change in cost ÷ change in garments.'] },
      { id: 'f12-cb-g2b', type: 'num', kind: 'numerical', prompt: 'What is the fixed cost a month ($, nearest dollar)? Carry the unrounded rate, 2,960 ÷ 1,800, not $1.64.', answer: 4496, check: () => 12060 - (12060 - 9100) / 1800 * 4600, unit: '$', places: 0, tol: 1,
        wrong: [{ value: 12060, say: 'Subtract the variable part: 12,060 − b × 4,600.' }, { value: 4516, say: 'The method is right, but that uses the rate rounded to $1.64. Multiply 4,600 by the unrounded 1.6444.' }],
        hints: ['a = cost at the high point − b × activity at the high point.'] },
      { id: 'f12-cb-g2c', type: 'num', kind: 'numerical', prompt: 'What cost does the formula predict for a month of 4,000 garments ($, nearest dollar)?', answer: 11073, check: () => 12060 - 2960 / 1800 * 4600 + 2960 / 1800 * 4000, unit: '$', places: 0, tol: 1,
        wrong: [{ value: 11076, say: 'The method is right, but that uses the rate rounded to $1.64. Carry the unrounded 1.6444.' }, { value: r2(4000 * 12060 / 4600), say: 'That scales May’s cost in proportion, as if every cost were variable. Use a + b × 4,000.' }],
        hints: ['a + b × 4,000. 4,000 is within the range observed, so the formula applies.'] },
    ],
    solution: 'High: May (4,600, $12,060); low: February (2,800, $9,100). b = 2,960 ÷ 1,800 = $1.64 a garment. a = 12,060 − 1.6444 × 4,600 = $4,496. At 4,000: 4,496 + 1.6444 × 4,000 = $11,073.',
  },
  {
    id: 'f12-cb-g3', type: 'num', kind: 'numerical',
    prompt: `Harbourside’s rent is $${f0(rentYear)} a year. At ${f0(HB.transactions)} transactions it is $${f2(rentYear / HB.transactions)} a transaction. What is the rent a transaction at 30,000 transactions ($)?`,
    answer: 0.8, check: () => 24000 / 30000, unit: '$', places: 2, tol: 0.005,
    wrong: [{ value: r2(rentYear / HB.transactions), say: 'Rent is fixed in total, not per transaction: divide the same $24,000 by 30,000.' }],
    hints: ['The total does not change with volume.'],
    solution: '$24,000 ÷ 30,000 = $0.80 a transaction. The total is unchanged; only its spread is.',
  },
  {
    id: 'f12-cb-g4', type: 'mc', kind: 'conceptual',
    prompt: 'The high-low method on Millbrook’s 24 months gives a fixed cost of about −$1,232 a month. What is the best reading?',
    options: ['Millbrook would earn $1,232 a month if it closed', 'An unusual high or low month is pulling the line', 'Millbrook has no fixed costs at all to speak of', 'The variable cost a transaction must be wrongly signed'],
    answer: 1,
    feedback: { 0: 'The intercept is an extrapolation to zero transactions, far outside the data; it is not a forecast for a closed café.', 2: 'The café pays wages to open and close and other fixed costs every month; a negative intercept signals a problem with the estimate, not an absence of fixed cost.', 3: 'The slope is positive and plausible in sign; its size has been inflated by the high month.' },
    hints: ['High-low uses only two months. What happened in Millbrook’s busiest month?'],
    solution: 'The busiest month, December 2029, carried about $1,500 of burst-pipe repairs. High-low treats that as variable cost, steepening the line so much that it crosses zero below the axis.',
  },
];

export const independent = [
  {
    id: 'f12-cb-i1', type: 'num', kind: 'numerical',
    prompt: `Millbrook’s 2030 utilities are budgeted at $${f0(MB.utilities.fixed)} a year plus $${MB.utilities.perTransaction.toFixed(3)} a transaction. What would they be at 45,000 transactions ($)?`,
    answer: MB.utilities.fixed + MB.utilities.perTransaction * 45000, check: () => 3600 + 0.025 * 45000, unit: '$', places: 0, tol: 0.5,
    wrong: [{ value: 1125, say: 'That is only the variable part. Add the fixed $3,600.' }, { value: r2((3600 + 0.025 * 49000) / 49000 * 45000), say: 'That scales the budget in proportion, treating the fixed part as variable.' }],
    solution: '$3,600 + $0.025 × 45,000 = $3,600 + $1,125 = $4,725.',
  },
  {
    id: 'f12-cb-i2', type: 'num', kind: 'numerical',
    prompt: `Millbrook’s roster rule is ${f0(CAFES.baristaBaseHours)} base hours plus ${f0(CAFES.baristaBlockHours)} hours for every ${f0(CAFES.baristaBand.Millbrook)} transactions or part, at $${f2(CAFES.baristaWage)} an hour. What are barista wages at 52,000 transactions ($)?`,
    answer: barista('Millbrook', 52000), check: () => (1008 + 6 * 504) * 20.2, unit: '$', places: 2, tol: 0.01,
    wrong: [{ value: r2((1008 + 5 * 504) * 20.2), say: 'The rule is for every 10,000 transactions “or part”: 52,000 needs six blocks, not five.' }, { value: r2(1008 * 20.2 + 5.2 * 504 * 20.2), say: 'Shifts come in whole blocks: round 5.2 up to 6.' }],
    solution: '52,000 ÷ 10,000 = 5.2, rounded up to 6 blocks. Hours = 1,008 + 6 × 504 = 4,032. Wages = 4,032 × $20.20 = $81,446.40.',
  },
  {
    id: 'f12-cb-i3', type: 'num', kind: 'applied',
    prompt: `Millbrook’s 2030 budget: ticket $${f2(MB.ticket)}, variable costs $${vM.toFixed(4)} plus $${MB.utilities.perTransaction.toFixed(3)} of utilities a transaction, ${f0(MB.transactions)} transactions. A loyalty scheme is expected to add 1,000 transactions with no change in fixed costs (it stays within the barista band). By how much does operating income rise ($)?`,
    answer: r2(1000 * cmM), check: () => 1000 * (3.5 - ((35 * 680 + 0.62 * 22050) / 49000 + 0.26 + 0.17 + 0.05) - 0.025), unit: '$', places: 2, tol: 0.5,
    wrong: [{ value: 3500, say: 'That is the extra sales. The extra costs of serving those customers must come off.' }, { value: r2(1000 * (3.5 - vM)), say: 'The variable part of utilities ($0.025 a transaction) also rises.' }],
    solution: `Contribution margin a transaction: $${f2(MB.ticket)} − $${vM.toFixed(4)} − $0.025 = $${cmM.toFixed(4)}. 1,000 × $${cmM.toFixed(4)} = $${f2(1000 * cmM)}.`,
  },
  {
    id: 'f12-cb-i4', type: 'classify', kind: 'conceptual',
    prompt: 'Is each fixed cost committed or discretionary?',
    items: ['The cafés’ five-year leases', 'Depreciation on the espresso machines', 'A summer advertising campaign', 'A barista training course', 'Insurance on the roaster', 'Sponsoring the town’s summer festival'],
    categories: ['Committed', 'Discretionary'],
    answer: [0, 0, 1, 1, 0, 1],
    solution: 'Leases, depreciation and insurance follow from decisions about capacity and cannot be cut quickly. Advertising, training and sponsorship are set each year and can be cut without changing capacity, though cutting them may cost sales later.',
  },
  {
    id: 'f12-cb-i5', type: 'num', kind: 'numerical',
    prompt: `Least squares on Harbourside’s 24 SIMULATED months gives operating cost excluding rent = $${f2(EH.regression.fixed)} + $${EH.regression.variable.toFixed(4)} × transactions. Predict a month of 2,400 transactions ($, nearest dollar).`,
    answer: Math.round(EH.regression.fixed + EH.regression.variable * 2400), check: () => Number(EH.regression.fixed.toFixed(2)) + Number(EH.regression.variable.toFixed(4)) * 2400, unit: '$', places: 0, tol: 1,
    wrong: [{ value: Math.round(EH.regression.variable * 2400), say: 'Add the fixed part of the cost, the intercept.' }],
    solution: `$${f2(EH.regression.fixed)} + $${EH.regression.variable.toFixed(4)} × 2,400 = $${f0(EH.regression.fixed + EH.regression.variable * 2400)}. 2,400 is inside the 1,640–2,570 observed, so this is interpolation.`,
  },
];

export const check = [
  {
    id: 'f12-cb-k1', type: 'mc', kind: 'conceptual',
    prompt: 'Within the relevant range, what happens as Harbourside’s transactions rise?',
    options: ['Total fixed cost rises and fixed cost a transaction stays the same', 'Variable cost a transaction falls as the fixed costs are spread', 'Total variable cost rises; fixed cost a transaction falls', 'Total cost a transaction stays the same at every level'],
    answer: 2,
    feedback: { 0: 'That describes a variable cost. Fixed costs are constant in total within the range.', 1: 'Variable cost a transaction is constant; it is the fixed cost a transaction that falls.', 3: 'Total cost a transaction falls as fixed costs are spread over more transactions.' },
    solution: 'Variable costs are constant per transaction and rise in total; fixed costs are constant in total and fall per transaction.',
  },
  {
    id: 'f12-cb-k2', type: 'num', kind: 'numerical',
    prompt: 'A car wash (fictional) had 1,900 washes and costs of $8,450 in its quietest month and 3,400 washes and $11,600 in its busiest. Its most expensive month, $11,900, had 3,100 washes. Using the high-low method, what is the variable cost a wash ($)?',
    answer: 2.1, check: () => (11600 - 8450) / (3400 - 1900), unit: '$', places: 2, tol: 0.005,
    wrong: [{ value: r2((11900 - 8450) / (3100 - 1900)), say: 'High and low are chosen by activity, not cost: use the busiest month (3,400 washes).' }],
    solution: '(11,600 − 8,450) ÷ (3,400 − 1,900) = 3,150 ÷ 1,500 = $2.10 a wash.',
  },
  {
    id: 'f12-cb-k3', type: 'mc', kind: 'applied',
    prompt: `Farah is asked to forecast a Millbrook month of 6,000 transactions using high-low on all ${mb.length} months: ${usd0(D.cafes.estimates.Millbrook.highLow.fixed)} + $${f2(D.cafes.estimates.Millbrook.highLow.variable)} × 6,000. What is the right course?`,
    options: ['Use the high-low forecast as it stands, since it is accurate enough for budgets', `Swap in the least-squares line fitted on all ${mb.length} months and use its forecast as it stands`, 'Drop the pipe month, refit by least squares, flag 6,000 as beyond the data', 'Average the high-low and least-squares forecasts'],
    answer: 2,
    feedback: { 0: `The high point is the burst-pipe month, so the high-low slope is inflated, and 6,000 is outside the ${f0(Math.min(...mb.map((r) => r.transactions)))}–${f0(Math.max(...mb.map((r) => r.transactions)))} observed.`, 1: 'Least squares is better, but it still carries the burst pipe and 6,000 is still extrapolation.', 3: 'Averaging two estimates that share the same problems does not remove them.' },
    solution: 'Remove the month with a known one-off cause, use least squares on the rest, and say clearly that 6,000 transactions lies beyond the observed range: extra barista shifts or a different cost structure may appear.',
  },
  {
    id: 'f12-cb-k4', type: 'num', kind: 'applied',
    prompt: `Harbourside’s 2030 budget shows operating income of $${f2(oiH(HB.transactions))} at ${f0(HB.transactions)} transactions, with a contribution margin of $${cmH.toFixed(4)} a transaction. What is operating income at 28,000 transactions ($)?`,
    answer: r2(oiH(28000)), check: () => 4526.2 + 2000 * (5.6 - ((35 * 420 + 0.62 * 29950) / 26000 + 0.30 + 0.15 + 0.08) - 0.04), unit: '$', places: 2, tol: 0.5,
    wrong: [{ value: r2(oiH(HB.transactions) * 28000 / 26000), say: 'Operating income does not scale in proportion: fixed costs stay put, so each extra transaction adds its full contribution margin.' }, { value: r2(oiH(HB.transactions) + 2000 * cmH - CAFES.baristaBlockHours * CAFES.baristaWage), say: '28,000 is within the 21,601–28,800 band, so no extra barista block is needed.' }],
    solution: `28,000 is within the barista band (up to 28,800), so fixed costs are unchanged: $${f2(oiH(HB.transactions))} + 2,000 × $${cmH.toFixed(4)} = $${f2(oiH(28000))}.`,
  },
  {
    id: 'f12-cb-k5', type: 'mc', kind: 'conceptual',
    prompt: `Harbourside’s least-squares line has R² = ${pc(EH.regression.r2)}%. What does that mean?`,
    options: [`${pc(EH.regression.r2)}% of the café’s total monthly costs are variable rather than fixed`, `The line explains ${pc(EH.regression.r2)}% of the month-to-month variation in cost`, `Every forecast from the line will be within ${pc(1 - EH.regression.r2)}% of the actual monthly cost`, `Transactions cause ${pc(EH.regression.r2)}% of the café’s costs`],
    answer: 1,
    feedback: { 0: 'R² is about how well the line fits, not about the split between fixed and variable cost.', 2: 'R² is not a forecast error band; the standard error of the estimate is closer to that.', 3: 'R² measures association in these months, not cause.' },
    solution: 'R² is the share of the variation in monthly cost around its average that the fitted line accounts for.',
  },
  {
    id: 'f12-cb-k6', type: 'num', kind: 'numerical',
    prompt: `What are Harbourside’s barista wages at 29,000 transactions under the 2030 roster rule (${f0(CAFES.baristaBaseHours)} base hours, ${f0(CAFES.baristaBlockHours)} hours per ${f0(CAFES.baristaBand.Harbourside)} transactions or part, $${f2(CAFES.baristaWage)} an hour) ($)?`,
    answer: r2(barista('Harbourside', 29000)), check: () => (1008 + 5 * 504) * 20.2, unit: '$', places: 2, tol: 0.01,
    wrong: [{ value: r2((1008 + 4 * 504) * 20.2), say: '29,000 is above 4 × 7,200 = 28,800, so a fifth block is needed.' }],
    solution: '29,000 ÷ 7,200 = 4.03, rounded up to 5 blocks. Hours = 1,008 + 5 × 504 = 3,528; wages = 3,528 × $20.20 = $71,265.60.',
  },
];
