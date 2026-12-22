// cost-volume-profit.ex.js — F12 · Cost-volume-profit analysis: widgets, practice and the knowledge check (answer keys
// live here). Figures from case.js (DERIVED.cvp, DERIVED.indifference, DERIVED.budget, BUDGET_2030, costCard,
// KILNWORTH_2030, TAX_RATE) and core/managerial.js; every num item's `check` recomputes its answer by hand.
import { BUDGET_2030, KILNWORTH_2030, TAX_RATE, ROASTERY, costCard, DERIVED as D } from './case.js?v=52';
import * as M from '../../../core/managerial.js?v=52';

const f0 = (x) => Math.round(x).toLocaleString('en-US').replace(/^-/, '−');
const f2 = (x) => x.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).replace(/^-/, '−');
const usd0 = (x) => (Math.round(x) < 0 ? '−$' : '$') + f0(Math.abs(x));
const pc = (x, d = 1) => (x * 100).toFixed(d);
const r2 = (x) => Math.round(x * 100) / 100;

const C = D.cvp, B = D.budget, IN = D.indifference, FOH = D.foh.total;
const k250 = KILNWORTH_2030.perKg['250g'];
// green coffee's share of the average variable production cost, at the budget mix
const greenAvg = BUDGET_2030.lines.reduce((s, l) => s + l.kg * costCard(l.product, l.format).lines.filter((x) => x.name.startsWith('Green')).reduce((a, x) => a + x.amount, 0), 0) / B.kg;
const otherAvg = B.avgVariable - greenAvg;
// Lantern's own coffee, each format at its own Kilnworth price and variable cost (the lesson's figure to trust)
const internalCm = B.internalAtKilnworth - (B.variable - B.wholesaleVariable), indiffOwn = FOH / (internalCm / B.internal);
const KGS = [0, 600, 1200, 1800, 2400, 3000, 3600, 4200, 4800, 5400, 6000, 6600, 7200];
const be = M.breakEvenUnits(C), target = M.targetVolume({ ...C, targetProfit: 30_000, taxRate: TAX_RATE });

export const widgets = {
  'vp-explorer': {
    type: 'formula', title: 'The roastery’s cost-volume-profit chart (2030 budget mix)',
    intro: `Average price $${f2(C.price)} a kilogram (internal coffee at Kilnworth’s prices), variable cost $${f2(C.variable)}, fixed costs $${f0(C.fixed)}. Change the volume, move prices or variable costs by a percentage, or change the fixed costs.`,
    inputs: [
      { id: 'kg', label: 'Kilograms roasted and sold in the year', min: 0, max: 7200, step: 100, value: B.kg, fmt: 'int', unit: 'kg' },
      { id: 'dp', label: 'Change in average price', min: -30, max: 30, step: 1, value: 0, fmt: 'pct' },
      { id: 'dv', label: 'Change in variable cost a kilogram', min: -30, max: 50, step: 1, value: 0, fmt: 'pct' },
      { id: 'fixed', label: 'Fixed costs for the year', min: 30000, max: 100000, step: 500, value: C.fixed, fmt: 'money' },
    ],
    compute: (v) => {
      const P = C.price * (1 + v.dp / 100), V = C.variable * (1 + v.dv / 100), cm = P - V;
      if (cm <= 0) return { error: 'At these inputs the variable cost is at or above the price: every kilogram loses money and there is no break-even.' };
      const beKg = v.fixed / cm, oi = v.kg * cm - v.fixed, mos = v.kg > 0 ? (v.kg - beKg) / v.kg : NaN;
      return {
        headline: { label: 'Operating income for the year', value: usd0(oi) },
        rows: [
          ['Contribution margin a kilogram', `$${f2(cm)} (${pc(cm / P)}% of price)`],
          ['Break-even', `${f0(beKg)} kg, $${f0(beKg * P)}`],
          ['Margin of safety', v.kg > 0 ? `${f0(v.kg - beKg)} kg (${pc(mos)}%)` : '—'],
          ['Degree of operating leverage', oi > 0 ? f2(v.kg * cm / oi) : '— (at or below break-even)'],
          [`Operating income after ${pc(TAX_RATE, 0)}% tax`, oi > 0 ? `$${f0(oi * (1 - TAX_RATE))}` : '— (no tax on a loss here)'],
        ],
        note: beKg > ROASTERY.practicalKg ? `Break-even is above the roaster’s practical capacity of about ${f0(ROASTERY.practicalKg)} kg: at these prices and costs the roastery cannot pay its way.` : oi > 0 ? `Each kilogram above ${f0(beKg)} adds $${f2(cm)}; a 1% change in volume moves operating income by about ${f2(v.kg * cm / oi)}%.` : `Below break-even: ${f0(beKg - v.kg)} more kilograms are needed to cover the fixed costs.`,
        chart: {
          kind: 'line', x: { label: 'Kilograms', values: KGS },
          series: [
            { name: 'Revenue', values: KGS.map((q) => r2(q * P)) },
            { name: 'Total costs', values: KGS.map((q) => r2(v.fixed + q * V)) },
            { name: 'Operating income', values: KGS.map((q) => r2(q * cm - v.fixed)) },
          ],
          y: { label: '$ a year', format: 'money' },
        },
      };
    },
  },
  'vp-indifference': {
    type: 'formula', title: 'Roast or buy: the quick indifference estimate with Kilnworth',
    intro: `Roasting costs $${f0(FOH)} a year of fixed overhead plus $${f2(B.avgVariable)} a kilogram (of which green coffee is $${f2(greenAvg)}) at the budget mix; buying costs Kilnworth’s price and nothing fixed. This is the quick screen; matched format by format to Lantern’s own coffee, the 2030 figure is about ${f0(indiffOwn)} kg.`,
    inputs: [
      { id: 'kw', label: 'Kilnworth’s price a kilogram', min: 30, max: 45, step: 0.5, value: k250, fmt: 'money' },
      { id: 'green', label: 'Change in the price of green coffee', min: -30, max: 50, step: 5, value: 0, fmt: 'pct' },
      { id: 'foh', label: 'Roastery fixed overhead for the year', min: 40000, max: 90000, step: 1000, value: FOH, fmt: 'money' },
      { id: 'own', label: 'Lantern’s own use', min: 2000, max: 4000, step: 50, value: B.internal, fmt: 'int', unit: 'kg' },
    ],
    compute: (v) => {
      const V = otherAvg + greenAvg * (1 + v.green / 100);
      if (V >= v.kw) return { error: 'At these inputs roasting’s variable cost alone is at or above Kilnworth’s price: buying is always cheaper.' };
      const q = M.indifferencePoint({ a: { fixed: v.foh, variable: V }, b: { fixed: 0, variable: v.kw } }).volume;
      const roast = v.foh + V * v.own, buy = v.kw * v.own;
      return {
        headline: { label: 'Indifference point', value: `${f0(q)} kg a year` },
        rows: [
          ['Roasting’s variable cost a kilogram', `$${f2(V)}`],
          ['Saving a kilogram roasted instead of bought', `$${f2(v.kw - V)}`],
          [`Roasting ${f0(v.own)} kg for own use`, `$${f0(roast)}`],
          [`Buying ${f0(v.own)} kg from Kilnworth`, `$${f0(buy)}`],
          ['Own use minus indifference point', `${f0(v.own - q)} kg`],
        ],
        note: v.own >= q ? `Lantern’s own use is above the indifference point, so roasting just for itself would cost $${f0(buy - roast)} less than buying.` : `Lantern’s own use is ${f0(q - v.own)} kg short of the indifference point: roasting only for itself would cost $${f0(roast - buy)} more than buying, so the case for roasting depends on wholesale.`,
        chart: {
          kind: 'line', x: { label: 'Kilograms a year', values: KGS },
          series: [
            { name: 'Cost of roasting', values: KGS.map((k) => r2(v.foh + V * k)) },
            { name: 'Cost of buying', values: KGS.map((k) => r2(v.kw * k)) },
          ],
          y: { label: '$ a year', format: 'money' },
        },
      };
    },
  },
};

export const guided = [
  {
    id: 'f12-vp-g1', type: 'steps', kind: 'numerical',
    prompt: 'A food truck (fictional) sells bowls at $12.00. Ingredients and packaging cost $4.20 a bowl and card fees 2.5% of the price. Fixed costs (the pitch, insurance, the cook’s salary) are $46,800 a year.',
    steps: [
      { id: 'f12-vp-g1a', type: 'num', kind: 'numerical', prompt: 'What is the contribution margin a bowl ($)?', answer: 7.5, check: () => 12 - 4.2 - 0.025 * 12, unit: '$', places: 2, tol: 0.005,
        wrong: [{ value: 7.8, say: 'Card fees are variable too: 2.5% of $12 is $0.30 a bowl.' }], hints: ['Price minus every cost that varies with each bowl.'] },
      { id: 'f12-vp-g1b', type: 'num', kind: 'numerical', prompt: 'How many bowls a year to break even?', answer: 6240, check: () => 46800 / (12 - 4.2 - 0.3), unit: 'bowls', places: 0, tol: 0.5,
        wrong: [{ value: 3900, say: 'That divides fixed costs by the price. Divide by the contribution margin.' }], hints: ['Fixed costs ÷ contribution margin a bowl.'] },
      { id: 'f12-vp-g1c', type: 'num', kind: 'numerical', prompt: 'What is break-even revenue ($)?', answer: 74880, check: () => 46800 / (7.5 / 12), unit: '$', places: 0, tol: 0.5,
        wrong: [{ value: 46800, say: 'That is only the fixed costs. Divide them by the contribution margin ratio, 62.5%.' }], hints: ['Fixed costs ÷ contribution margin ratio, or break-even bowls × price.'] },
    ],
    solution: 'CM = 12.00 − 4.20 − 0.30 = $7.50 (62.5%). Break-even = 46,800 ÷ 7.50 = 6,240 bowls; revenue 46,800 ÷ 0.625 = $74,880.',
  },
  {
    id: 'f12-vp-g2', type: 'num', kind: 'numerical',
    prompt: 'The same food truck wants $18,000 of operating income after 25% tax. How many bowls must it sell?',
    answer: 9440, check: () => (46800 + 18000 / (1 - 0.25)) / 7.5, unit: 'bowls', places: 0, tol: 0.5,
    wrong: [{ value: 8640, say: 'That treats $18,000 as the before-tax target. Gross it up: $18,000 ÷ 0.75 = $24,000.' }, { value: 9240, say: 'Gross up by dividing by (1 − t), not multiplying by (1 + t).' }],
    hints: ['Operating income needed = $18,000 ÷ (1 − 0.25).', 'Add it to fixed costs and divide by the contribution margin.'],
    solution: 'Before tax: 18,000 ÷ 0.75 = $24,000. Bowls = (46,800 + 24,000) ÷ 7.50 = 70,800 ÷ 7.50 = 9,440.',
  },
  {
    id: 'f12-vp-g3', type: 'mc', kind: 'conceptual',
    prompt: 'Why is the degree of operating leverage very high just above break-even?',
    options: ['Variable costs per unit rise steeply as volume approaches the break-even point', 'Operating income is tiny there, so a small change in it is a large percentage', 'Fixed costs are lower near break-even, so contribution is larger', 'The contribution margin ratio is highest at low volumes'],
    answer: 1,
    feedback: { 0: 'In CVP the variable cost per unit is constant within the relevant range.', 2: 'Fixed costs are the same at every volume in the range.', 3: 'The contribution margin ratio is constant; it does not depend on volume.' },
    hints: ['DOL = contribution ÷ operating income. What is operating income close to at break-even?'],
    solution: 'DOL = contribution ÷ operating income. Near break-even, operating income is close to zero while contribution is about equal to fixed costs, so the ratio is very large; the same change in units is a much larger percentage of a small profit.',
  },
  {
    id: 'f12-vp-g4', type: 'num', kind: 'numerical',
    prompt: 'A school (fictional) can print in house (a leased printer at $9,000 a year plus $0.03 a page) or send work out at $0.08 a page. At how many pages a year are the costs equal?',
    answer: 180000, check: () => 9000 / (0.08 - 0.03), unit: 'pages', places: 0, tol: 0.5,
    wrong: [{ value: 112500, say: 'That divides by the outside price only. Divide by the difference in variable costs: $0.08 − $0.03.' }, { value: 300000, say: 'That divides by the in-house variable cost. Use the difference between the two variable costs.' }],
    hints: ['Difference in fixed costs ÷ difference in variable costs per page.'],
    solution: '$9,000 ÷ ($0.08 − $0.03) = 180,000 pages. Above that, printing in house is cheaper.',
  },
];

export const independent = [
  {
    id: 'f12-vp-i1', type: 'num', kind: 'numerical',
    prompt: 'A bike shop (fictional) budgets sales of $480,000; its break-even revenue is $396,000. What is its margin of safety as a percentage of budgeted sales?',
    answer: 17.5, check: () => (480000 - 396000) / 480000 * 100, unit: '%', places: 1, tol: 0.05,
    wrong: [{ value: r2((480000 - 396000) / 396000 * 100), say: 'Divide by budgeted sales, not break-even sales.' }],
    solution: '(480,000 − 396,000) ÷ 480,000 = 84,000 ÷ 480,000 = 17.5%.',
  },
  {
    id: 'f12-vp-i2', type: 'num', kind: 'numerical',
    prompt: 'A studio (fictional) has contribution of $150,000 and operating income of $30,000. If sales volume rises by 8%, by what percentage does operating income rise?',
    answer: 40, check: () => 150000 / 30000 * 8, unit: '%', places: 0, tol: 0.5,
    wrong: [{ value: 8, say: 'Operating income moves by more than sales because fixed costs do not change: multiply by DOL, 5.' }],
    solution: 'DOL = 150,000 ÷ 30,000 = 5. Operating income rises by 5 × 8% = 40%, to $42,000.',
  },
  {
    id: 'f12-vp-i3', type: 'num', kind: 'numerical',
    prompt: 'A bakery (fictional) sells loaves (contribution $2.40) and cakes (contribution $9.00) in a mix of 3 loaves to 1 cake. Fixed costs are $56,700 a year. How many units in total must it sell to break even?',
    answer: 14000, check: () => 56700 / ((3 * 2.4 + 1 * 9) / 4), unit: 'units', places: 0, tol: 0.5,
    wrong: [{ value: r2(56700 / ((2.4 + 9) / 2)), say: 'That is a simple average of the two margins. Weight them by the mix: three loaves for each cake.' }],
    solution: 'Weighted CM = (3 × 2.40 + 1 × 9.00) ÷ 4 = 16.20 ÷ 4 = $4.05. Break-even = 56,700 ÷ 4.05 = 14,000 units: 10,500 loaves and 3,500 cakes.',
  },
  {
    id: 'f12-vp-i4', type: 'mc', kind: 'applied',
    prompt: 'A large hotel group offers to buy 800 kg of House Blend from Lantern in 2030 if it gets a 10% discount on every kilogram. Which CVP assumption does this test most directly?',
    options: ['That fixed costs are fixed within the relevant range', 'That the selling price is the same for every unit sold', 'That production equals sales, so inventory does not change', 'That variable cost per kilogram is constant'],
    answer: 1,
    feedback: { 0: 'At 800 kg more the roastery is still well inside its practical capacity, so fixed costs are unchanged.', 2: 'The order would be roasted and delivered in the year; inventory is not the issue.', 3: 'The cost of roasting a kilogram does not depend on who buys it.' },
    solution: 'A volume discount breaks the assumption of a single price: the CVP model must be rerun with the discounted price on those kilograms (or treated as a special order, which Relevant costs for decisions covers).',
  },
  {
    id: 'f12-vp-i5', type: 'num', kind: 'applied',
    prompt: `The roastery’s contribution margin is $${f2(C.cm)} a kilogram and its fixed costs $${f0(C.fixed)}. Ana considers doubling the trade-marketing budget from $${f0(1500)} to $${f0(3000)}. What would the new break-even be (kg, nearest whole number)?`,
    answer: Math.round((C.fixed + 1500) / C.cm), check: () => (63000 + 3000) / ((171375 - 85949) / 5000), unit: 'kg', places: 0, tol: 2,
    wrong: [{ value: Math.round(be), say: 'Fixed costs have risen by $1,500, so break-even rises.' }, { value: Math.round((C.fixed * 2) / C.cm), say: 'Only the trade-marketing budget doubles, not all fixed costs.' }],
    solution: `($${f0(C.fixed)} + $1,500) ÷ $${f2(C.cm)} = ${f0((C.fixed + 1500) / C.cm)} kg with the unrounded margin, ${f0((C.fixed + 1500) / C.cm - be)} kg more than before. The campaign pays only if it brings at least that many extra kilograms.`,
  },
];

export const check = [
  {
    id: 'f12-vp-k1', type: 'mc', kind: 'conceptual',
    prompt: 'What does a contribution margin ratio of 50% tell a manager?',
    options: ['Half of every sale is profit', 'Each extra dollar of sales adds 50 cents to operating income, within the range', 'Fixed costs are half of total costs', 'The business breaks even at half its budgeted sales'],
    answer: 1,
    feedback: { 0: 'Only after fixed costs are covered does contribution become profit.', 2: 'The ratio says nothing about the split of total costs.', 3: 'Break-even depends on fixed costs too, not only the ratio.' },
    solution: 'The CM ratio is the share of each sales dollar left after variable costs. Once fixed costs are covered, each extra dollar of sales raises operating income by that share.',
  },
  {
    id: 'f12-vp-k2', type: 'num', kind: 'numerical',
    prompt: 'A cinema (fictional) sells tickets at $14. Each ticket costs $3.50 in film-hire fees and the cinema’s fixed costs are $210,000 a year. How many tickets must it sell to break even?',
    answer: 20000, check: () => 210000 / (14 - 3.5), unit: 'tickets', places: 0, tol: 0.5,
    wrong: [{ value: 15000, say: 'That divides by the price. Divide by the contribution margin, $14.00 − $3.50.' }],
    solution: '210,000 ÷ (14.00 − 3.50) = 210,000 ÷ 10.50 = 20,000 tickets.',
  },
  {
    id: 'f12-vp-k3', type: 'num', kind: 'applied',
    prompt: `The roastery’s fixed costs are $${f0(C.fixed)} and its contribution margin $${f2(C.cm)} a kilogram. Hollis Avery wants $30,000 of operating income after Lantern’s ${pc(TAX_RATE, 0)}% tax. How many kilograms must it sell?`,
    answer: Math.round(target.units), check: () => (64500 + 30000 / 0.75) / ((171375 - 85949) / 5000), unit: 'kg', places: 0, tol: 2,
    wrong: [{ value: Math.round((C.fixed + 30000) / C.cm), say: 'That treats $30,000 as before tax. Gross it up to $40,000 first.' }],
    solution: `($${f0(C.fixed)} + $30,000 ÷ 0.75) ÷ $${f2(C.cm)} = $${f0(C.fixed + 40000)} ÷ $${f2(C.cm)} = ${f0(target.units)} kg with the unrounded margin.`,
  },
  {
    id: 'f12-vp-k4', type: 'num', kind: 'numerical',
    prompt: 'A tea merchant (fictional) sells two blends. Breakfast: 600 kg, contribution $14 a kg. Jasmine: 200 kg, contribution $22 a kg. What is the weighted average contribution margin ($ a kg)?',
    answer: 16, check: () => (600 * 14 + 200 * 22) / 800, unit: '$', places: 2, tol: 0.005,
    wrong: [{ value: 18, say: 'That is a simple average. Weight by the mix: 600 kg of Breakfast for every 200 of Jasmine.' }],
    solution: '(600 × 14 + 200 × 22) ÷ 800 = (8,400 + 4,400) ÷ 800 = $16.00 a kg.',
  },
  {
    id: 'f12-vp-k5', type: 'mc', kind: 'applied',
    prompt: `The indifference point between roasting and buying from Kilnworth is about ${f0(indiffOwn)} kg for Lantern’s own mix of formats (${f0(IN.volume)} kg on the quick estimate); Lantern uses about ${f0(B.internal)} kg itself. What follows?`,
    options: ['Roasting is cheaper than buying even with no wholesale', 'Without wholesale, roasting costs more than buying', 'Kilnworth’s price must be below the roastery’s variable cost', 'The roastery cannot break even at any volume'],
    answer: 1,
    feedback: { 0: 'Below the indifference point the option with no fixed cost, buying, is cheaper.', 2: 'If Kilnworth were below the variable cost there would be no indifference point at all.', 3: 'With wholesale the roastery breaks even at about 3,775 kg, inside its capacity.' },
    solution: `${f0(B.internal)} kg is below the indifference point on either figure, so roasting for internal use alone costs more than buying: $${f0(FOH - internalCm)} a year more, priced format by format. Wholesale volume is what makes roasting worthwhile.`,
  },
  {
    id: 'f12-vp-k6', type: 'mc', kind: 'conceptual',
    prompt: 'Green coffee prices rise, increasing the roastery’s variable cost a kilogram while prices and fixed costs stay the same. What happens?',
    options: ['Break-even falls and the margin of safety rises', 'Break-even rises and the degree of operating leverage rises', 'Break-even is unchanged because fixed costs did not change', 'Operating leverage falls because variable costs are a larger share'],
    answer: 1,
    feedback: { 0: 'A higher variable cost shrinks the contribution margin, so more units are needed to cover fixed costs.', 2: 'Break-even depends on the contribution margin as well as fixed costs.', 3: 'With a smaller margin, operating income falls faster than contribution, so DOL at the budgeted volume rises.' },
    solution: 'A smaller contribution margin raises break-even and shrinks the margin of safety; since DOL = 1 ÷ margin-of-safety ratio, operating leverage at the budgeted volume rises.',
  },
];
