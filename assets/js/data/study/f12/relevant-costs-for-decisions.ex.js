// relevant-costs-for-decisions.ex.js — F12 · Relevant costs for decisions: widgets, practice and the knowledge check.
// Figures from case.js (SPECIAL_ORDER, Q4_PACKING, KITCHEN_2030, DROP_LINE, FORMATS, WHOLESALE_TERMS and DERIVED),
// recomputed with core/managerial.js. Every num item's `check` recomputes its answer by hand. Businesses other than
// Lantern are fictional.
import { SPECIAL_ORDER as SO, Q4_PACKING as QP, KITCHEN_2030 as K, FORMATS, STANDARDS, WHOLESALE_TERMS as WT, PRICES_2030 as PR, DERIVED as D } from './case.js?v=51';
import * as M from '../../../core/managerial.js?v=51';

const f0 = (x) => Math.round(x).toLocaleString('en-US');
const f2 = (x) => x.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const m2 = (x) => `${x < 0 ? '−' : ''}$${f2(Math.abs(x))}`;
const r2 = (x) => Math.round(x * 100) / 100;

const ITEMS = D.q4Packing.items, BASE = D.q4Packing.plan;
const soVar = D.cards['HB-1kg'].variable + SO.extraBagPerKg + WT.deliveryPerKg;
const kgHours = FORMATS['1kg'].packingHours;
const mix = (capacity, giftDelta = 0) => M.constrainedMix({ products: ITEMS.map((i) => (i.name === 'Gift box' ? { ...i, cm: i.cm + giftDelta } : i)), capacity });
// the order's displaced contribution: the Q4 plan with fewer packing hours
const displacedBy = (hours) => BASE.contribution - mix(Math.max(0, QP.hours - hours)).contribution;
const special = ({ price, kg, q4Share }) => {
  const hours = kg * q4Share * kgHours;
  return { hours, ...M.specialOrder({ units: kg, price, variable: soVar, incrementalFixed: SO.artwork, displacedContribution: displacedBy(hours) }) };
};
const SU = D.dropSumatra;

export const widgets = {
  'rd-special': {
    type: 'formula', title: 'Cove Hotels’ private label: price, size and timing',
    intro: `Starts at the offer (fictional): ${f0(SO.kg)} kg of House Blend at $${f2(SO.price)} a kg, roasted and packed with spare capacity. Variable cost $${f2(soVar)} a kg with the private-label bag and delivery; artwork $${f0(SO.artwork)} once. Packing in the gift season takes hours from the Q4 plan.`,
    inputs: [
      { id: 'price', label: 'Price offered ($ a kg)', min: 16, max: 30, step: 0.5, value: SO.price, fmt: 'money' },
      { id: 'kg', label: 'Order size (kg)', min: 100, max: 1_200, step: 100, value: SO.kg, fmt: 'int' },
      { id: 'q4Share', label: 'Share packed in the Q4 gift season', min: 0, max: 100, step: 10, value: 0, fmt: 'pct' },
    ],
    compute: (v) => {
      const s = special({ price: v.price, kg: v.kg, q4Share: v.q4Share / 100 });
      const prices = [16, 18, 20, 22, 24, 26, 28, 30];
      return {
        headline: { label: s.accept ? 'Gain from accepting' : 'Loss from accepting', value: m2(Math.abs(s.gain)) },
        rows: [
          ['Revenue', `$${f2(s.revenue)}`],
          ['Variable cost and artwork', `$${f2(s.incrementalCost)}`],
          ['Q4 packing hours used', f2(s.hours)],
          ['Contribution displaced in the gift season', `$${f2(s.displaced)}`],
          ['Minimum price', `$${f2(s.minimumPrice)} a kg`],
        ],
        note: s.displaced > 0 ? 'In the gift season the order’s packing hours come from gift boxes, the last item in the Q4 plan; the contribution they would have earned is a cost of the order.' : 'With spare roasting and packing capacity, nothing is displaced: any price above the minimum adds profit.',
        chart: { kind: 'line', x: { label: 'Price offered ($ a kg)', values: prices },
          series: [{ name: 'Gain, packed outside Q4 ($)', values: prices.map((p) => Math.round(special({ price: p, kg: v.kg, q4Share: 0 }).gain)) },
            { name: 'Gain at the chosen timing ($)', values: prices.map((p) => Math.round(special({ price: p, kg: v.kg, q4Share: v.q4Share / 100 }).gain)) }],
          y: { label: 'Change in profit ($)', format: 'num' } },
      };
    },
  },
  'rd-mix': {
    type: 'formula', title: 'The Q4 packing plan',
    intro: `Starts at Q4 2030 (fictional): ${f0(QP.hours)} packing hours and gift boxes at $${f2(PR.giftBox)}. The plan fills the hours in order of contribution per packing hour, up to each item’s demand.`,
    inputs: [
      { id: 'hours', label: 'Packing hours available in Q4', min: 50, max: 250, step: 10, value: QP.hours, fmt: 'num' },
      { id: 'giftPrice', label: 'Gift box price ($)', min: 40, max: 80, step: 1, value: PR.giftBox, fmt: 'money' },
    ],
    compute: (v) => {
      const p = mix(v.hours, v.giftPrice - PR.giftBox);
      const units = (n) => p.plan.find((r) => r.name === n)?.units ?? 0;
      const last = [...p.plan].reverse().find((r) => r.units > 0);
      return {
        headline: { label: 'Contribution from the plan', value: `$${f2(p.contribution)}` },
        rows: [
          ['Order of priority', p.ranking.join(' → ')],
          ...ITEMS.map((i) => [i.name, `${f0(Math.floor(units(i.name) + 1e-9))} of ${f0(i.maxDemand)}`]),
          ['Hours unused', f2(p.unused)],
        ],
        note: p.unused > 0 ? 'Every item’s demand is met: packing is no longer the constraint, and demand is.' : `The last hours go to ${last ? last.name : 'nothing'}, so one more packing hour is worth $${f2(last ? last.cmPerResource : 0)}.`,
        chart: { kind: 'bar', x: { label: 'Item', values: ITEMS.map((i) => i.name) },
          series: [{ name: 'Demand met (%)', values: ITEMS.map((i) => Math.round(units(i.name) / i.maxDemand * 1000) / 10) }],
          y: { label: '% of demand packed', format: 'num' } },
      };
    },
  },
};

const giftPerHour = ITEMS.find((i) => i.name === 'Gift box').cm / ITEMS.find((i) => i.name === 'Gift box').use;

export const guided = [
  {
    id: 'f12-rd-g1', type: 'steps', kind: 'numerical',
    prompt: 'A furniture maker (fictional) is offered a one-off order for 200 chairs at $70 each. Its variable cost is $52 a chair and the order needs a $1,000 jig, used only for this order. The full cost on its cost report is $78 a chair.',
    steps: [
      { id: 'f12-rd-g1a', type: 'num', kind: 'numerical', prompt: 'With spare capacity, how much would accepting add to profit ($)?', answer: 2_600, check: () => 200 * (70 - 52) - 1_000, unit: '$', places: 0, tol: 0.5, wrong: [{ value: -1_600, say: 'That uses the full cost. The fixed overhead in the $78 is spent whether or not the order is made.' }], hints: ['Contribution on the order, less the jig.'] },
      { id: 'f12-rd-g1b', type: 'num', kind: 'numerical', prompt: 'What is the minimum price a chair with spare capacity ($)?', answer: 57, check: () => 52 + 1_000 / 200, unit: '$', places: 2, tol: 0.005, hints: ['Variable cost + the jig spread over the order.'] },
      { id: 'f12-rd-g1c', type: 'num', kind: 'numerical', prompt: 'Now suppose the factory is full: the order would displace 200 regular chairs that earn $40 of contribution each. What is the minimum price now ($)?', answer: 97, check: () => 52 + (1_000 + 200 * 40) / 200, unit: '$', places: 2, tol: 0.005, wrong: [{ value: 57, say: 'At full capacity the contribution given up on regular chairs is a cost of the order.' }], hints: ['Add the displaced contribution, $8,000, to the incremental costs.'] },
    ],
    solution: 'Gain 200 × 18 − 1,000 = $2,600; minimum 52 + 5 = $57. At full capacity the minimum rises to 52 + (1,000 + 8,000) ÷ 200 = $97, so at $70 the order would lose $5,400.',
  },
  {
    id: 'f12-rd-g2', type: 'classify', kind: 'conceptual',
    prompt: 'Lantern is deciding whether to roast decaf itself or keep buying it from Kilnworth. Which of these are relevant?',
    items: ['Green decaf at $13.20 a kg', 'The $57,000 paid for the roaster', 'The $1,200 cleaning and certification routine', 'Roastery fixed overhead at $12.60 a kg', 'Kilnworth’s $38 a kg', 'Bags for the roasted decaf'],
    categories: ['Relevant', 'Not relevant'],
    answer: [0, 1, 0, 1, 0, 0],
    feedback: { 0: 'Bought only if Lantern roasts: relevant.', 1: 'Already spent: sunk.', 2: 'Avoidable if Lantern keeps buying: relevant.', 3: 'Spread over every kilogram, but spent either way with spare capacity.', 4: 'Avoided if Lantern roasts: relevant.', 5: 'Needed only if Lantern packs its own decaf.' },
    hints: ['For each cost ask: will it be different if Lantern roasts decaf?'],
    solution: 'Relevant: green decaf, the certification routine, Kilnworth’s price and the bags (with labour and variable overhead). Not relevant: the sunk roaster cost and the allocated fixed overhead.',
  },
  {
    id: 'f12-rd-g3', type: 'steps', kind: 'numerical',
    prompt: 'A bookshop (fictional) has a café corner with revenue of $60,000, variable costs of $36,000, its own staff and equipment costs of $15,000 (avoidable) and $14,000 of the shop’s rent and administration allocated to it. Its report shows a $5,000 loss.',
    steps: [
      { id: 'f12-rd-g3a', type: 'num', kind: 'numerical', prompt: 'What is the café’s contribution ($)?', answer: 24_000, check: () => 60_000 - 36_000, unit: '$', places: 0, tol: 0.5, hints: ['Revenue − variable costs.'] },
      { id: 'f12-rd-g3b', type: 'num', kind: 'numerical', prompt: 'By how much would closing the café change profit ($)? (Enter a fall as a negative number.)', answer: -9_000, check: () => -24_000 + 15_000, unit: '$', places: 0, tol: 0.5, wrong: [{ value: 5_000, say: 'The $14,000 of rent and administration stays when the café closes. Only the $15,000 is saved.' }], hints: ['Lose the contribution, save the avoidable fixed costs.'] },
      { id: 'f12-rd-g3c', type: 'num', kind: 'numerical', prompt: 'Customers who come for coffee also buy $10,000 of books a year at a 40% contribution margin. Including them, what is the change in profit from closing ($)?', answer: -13_000, check: () => -24_000 + 15_000 - 10_000 * 0.4, unit: '$', places: 0, tol: 0.5, hints: ['Subtract the contribution lost on books as well.'] },
    ],
    solution: 'Contribution $24,000. Closing saves $15,000, loses $24,000 and $4,000 of book contribution: profit falls by $13,000. The café stays.',
  },
  {
    id: 'f12-rd-g4', type: 'mc', kind: 'conceptual',
    prompt: 'A business can sell all it makes of two products, but machine hours are limited. How should it rank them?',
    options: ['By contribution per unit', 'By contribution per machine hour', 'By gross profit per unit after allocated overhead', 'By selling price'],
    answer: 1,
    feedback: { 0: 'A product with a high contribution a unit may use so many machine hours that it earns less from the scarce hours.', 2: 'Allocated overhead does not change with the mix; it only blurs the ranking.', 3: 'Price ignores both variable cost and the hours used.' },
    hints: ['What limits profit is the machine hours, so measure what each hour earns.'],
    solution: 'With one scarce resource, rank by contribution per unit of that resource, then fill demand in that order until the resource runs out.',
  },
];

export const independent = [
  {
    id: 'f12-rd-i1', type: 'num', kind: 'numerical',
    prompt: `In Q4 the second kitchen would bake ${f0(D.kitchen.quarterPastries)} pastries at $${f2(K.pastries.variable)} each, but only by giving up $${f0(D.kitchen.q4Opportunity)} of contribution on the holiday order (fictional). What is the most Lantern should pay Larder Lane a pastry in Q4 ($, to the cent)?`,
    answer: r2(D.kitchen.q4.maxBuyPrice), check: () => (13_000 * 0.62 + 11_000 * (1 - 0.42)) / 13_000, unit: '$', places: 2, tol: 0.005,
    wrong: [{ value: 0.62, say: 'That ignores the holiday order. In Q4 the ovens could earn $6,380 elsewhere.' }, { value: 1.17, say: 'That is the full cost on the kitchen’s report; the allocated $0.55 is spent either way.' }],
    solution: `($${f0(D.kitchen.q4.make - D.kitchen.q4Opportunity)} + $${f0(D.kitchen.q4Opportunity)}) ÷ ${f0(D.kitchen.quarterPastries)} = $${f2(D.kitchen.q4.maxBuyPrice)}. Larder Lane’s $${f2(K.pastries.larderLane)} is below it, so buy.`,
  },
  {
    id: 'f12-rd-i2', type: 'num', kind: 'numerical',
    prompt: 'A bakery (fictional) has 100 oven hours next week. Celebration cakes earn $12 of contribution and take 0.2 oven hours; loaves earn $3 and take 0.03 hours. It can sell up to 300 cakes and 2,000 loaves. What is the most contribution it can earn ($)?',
    answer: 8_400, check: () => 2_000 * 3 + (100 - 2_000 * 0.03) / 0.2 * 12, unit: '$', places: 0, tol: 0.5,
    wrong: [{ value: 7_600, say: 'That bakes cakes first because they earn more a unit. Per oven hour loaves earn $100 and cakes $60.' }],
    solution: 'Per oven hour: loaves 3 ÷ 0.03 = $100, cakes 12 ÷ 0.2 = $60. Bake 2,000 loaves (60 hours, $6,000), then 200 cakes with the other 40 hours ($2,400): $8,400.',
  },
  {
    id: 'f12-rd-i3', type: 'mc', kind: 'applied',
    prompt: `Hollis Avery points to Sumatra’s ${m2(SU.fullyAllocated)} on the product-line report and suggests dropping it. What should Ana say?`,
    options: [
      `Agree: the report shows it loses $${f0(-SU.fullyAllocated)} a year, so dropping it would add about that much to profit`,
      `Keep it: dropping it would cut profit by about $${f0(-SU.decision.change)}`,
      'Keep it only if its shop and wholesale prices can be raised enough to cover all of its allocated costs',
      'Drop it and buy less Sumatra green, which would save the green coffee cost in Espresso Roast',
    ],
    answer: 1,
    feedback: { 0: 'The loss is after costs that would stay: roastery overhead and shop and office costs would fall on the other coffees.', 2: 'A higher price might help, but the line already adds profit; covering allocations is not the test.', 3: 'Espresso Roast still needs Sumatra green; the decision changes nothing there.' },
    solution: `Lose $${f2(SU.contribution)} of contribution and about $${f0(SU.decision.lostContribution - SU.contribution)} on other coffees; save $${f0(SU.avoidableFixed)}. Profit would fall by $${f2(-SU.decision.change)}.`,
  },
  {
    id: 'f12-rd-i4', type: 'num', kind: 'numerical',
    prompt: 'A manufacturer (fictional) needs 5,000 brackets a year. Making them costs $8 of variable cost each and $6,000 of avoidable fixed costs; a supplier charges $10. If it buys, it can rent the space to a neighbour for $7,000 a year. How much cheaper is buying than making ($)?',
    answer: 3_000, check: () => 5_000 * 8 + 6_000 + 7_000 - 5_000 * 10, unit: '$', places: 0, tol: 0.5,
    wrong: [{ value: -4_000, say: 'Include the rent: making uses space that could earn $7,000.' }],
    solution: 'Make: 40,000 + 6,000 + 7,000 rent forgone = $53,000. Buy: $50,000. Buying is $3,000 cheaper.',
  },
  {
    id: 'f12-rd-i5', type: 'classify', kind: 'conceptual',
    prompt: 'Classify each cost in Lantern’s 2030 decisions.',
    items: ['The roaster bought in December 2029', 'Holiday-order contribution given up by baking pastries in Q4', 'Sumatra’s sourcing, label and listing costs if Sumatra is dropped', 'Shop and office costs allocated to Sumatra', 'A market study of decaf demand, already paid for', 'Gift-box contribution lost if Cove’s order is packed in Q4'],
    categories: ['Sunk', 'Opportunity cost', 'Avoidable', 'Unavoidable'],
    answer: [0, 1, 2, 3, 0, 1],
    feedback: { 0: 'Spent already; no decision changes it.', 1: 'A benefit forgone by using the ovens for pastries.', 2: 'They stop if Sumatra stops.', 3: 'They continue and are shared among the other coffees.', 4: 'Spent already, whatever the study found.', 5: 'Packing hours used for Cove cannot pack gift boxes.' },
    solution: 'Sunk: the roaster and the market study. Opportunity costs: the holiday order and the displaced gift boxes. Avoidable: Sumatra’s own costs. Unavoidable: the allocated shop and office costs.',
  },
];

export const check = [
  {
    id: 'f12-rd-k1', type: 'mc', kind: 'conceptual',
    prompt: 'Which of these costs is relevant to a decision between two alternatives?',
    options: ['A cost incurred last year for the equipment both would use', 'A future cost that is the same under both', 'A future cost that differs between them', 'Fixed overhead allocated to the product in both'],
    answer: 2,
    feedback: { 0: 'Past costs are sunk.', 1: 'A cost that is the same either way cancels out.', 3: 'The allocation is the same total overhead either way.' },
    solution: 'Relevant costs are future costs that differ between the alternatives.',
  },
  {
    id: 'f12-rd-k2', type: 'num', kind: 'numerical',
    prompt: 'A printer (fictional) with spare capacity is offered 1,000 posters at $15 each. Variable cost is $11 a poster and the order needs $1,500 of set-up. How much would accepting add to profit ($)?',
    answer: 2_500, check: () => 1_000 * (15 - 11) - 1_500, unit: '$', places: 0, tol: 0.5,
    wrong: [{ value: 4_000, say: 'Subtract the $1,500 of set-up incurred only for this order.' }],
    solution: '1,000 × (15 − 11) − 1,500 = $2,500.',
  },
  {
    id: 'f12-rd-k3', type: 'num', kind: 'numerical',
    prompt: 'For the same order (variable cost $11 a poster, $1,500 set-up, 1,000 posters, spare capacity), what is the minimum price a poster ($)?',
    answer: 12.5, check: () => 11 + 1_500 / 1_000, unit: '$', places: 2, tol: 0.005,
    solution: '11 + 1,500 ÷ 1,000 = $12.50.',
  },
  {
    id: 'f12-rd-k4', type: 'mc', kind: 'applied',
    prompt: `In Q4 the roastery’s packing bench is full and its last hours go to gift boxes, which earn $${f2(giftPerHour)} a packing hour. A casual packer could add hours at $40 an hour. What should Farah Delgado do?`,
    options: [
      'Decline: the bench’s full cost per hour is already higher than $40',
      `Hire: an extra hour packs gift boxes worth $${f2(giftPerHour)}`,
      'Hire only if the extra hours can pack House Blend 1 kg bags, the most profitable item',
      'Decline: gift boxes are ranked last, so extra hours add nothing',
    ],
    answer: 1,
    feedback: { 0: 'The bench’s existing costs are spent either way; compare the extra cost with the extra contribution.', 2: 'House Blend 1 kg demand is already met; extra hours go to the next item in the ranking, gift boxes.', 3: 'Ranked last means they get the hours that are left, and demand for them is unmet, so more hours mean more boxes.' },
    solution: `The value of one more hour of a scarce resource is the contribution of the item it would go to: $${f2(giftPerHour)} for gift boxes. That is already after labour at the standard $${f0(STANDARDS.labourRate)} an hour, so a $40 packer costs only $${f0(40 - STANDARDS.labourRate)} an hour more, and hiring adds about $${f0(giftPerHour - (40 - STANDARDS.labourRate))} an hour.`,
  },
  {
    id: 'f12-rd-k5', type: 'num', kind: 'numerical',
    prompt: 'A product line (fictional) earns $18,000 of contribution, has $7,000 of fixed costs that would end if it were dropped and is charged $14,000 of allocated overhead. By how much would dropping it change profit ($)? (Enter a fall as a negative number.)',
    answer: -11_000, check: () => -18_000 + 7_000, unit: '$', places: 0, tol: 0.5,
    wrong: [{ value: 3_000, say: 'That treats the $14,000 allocation as saved. It continues and falls on the other products.' }],
    solution: 'Lose $18,000 of contribution, save $7,000: profit falls by $11,000.',
  },
  {
    id: 'f12-rd-k6', type: 'mc', kind: 'conceptual',
    prompt: 'Which statement shows the sunk cost fallacy?',
    options: [
      '“We have spent $20,000 developing this product, so we must launch it to get our money back.”',
      '“Finishing the launch would cost $8,000 more and bring in only $5,000 of contribution, so we should stop now.”',
      '“The machine’s cost is spent either way, so leave it out of the comparison.”',
      '“If we buy the part, the space could be rented for $4,000 a year.”',
    ],
    answer: 0,
    feedback: { 1: 'That compares future costs and benefits: sound reasoning.', 2: 'That correctly sets the sunk cost aside.', 3: 'That is an opportunity cost, which is relevant.' },
    solution: 'The $20,000 is gone whatever happens; only the future costs and revenues of launching should decide.',
  },
];
