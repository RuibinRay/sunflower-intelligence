// activity-based-costing.ex.js — F12 · Activity-based costing: widgets, practice and the knowledge check.
// Figures from case.js (BUDGET_2030, PRODUCTS, ROASTERY, SHOP_ABC, WHOLESALE_ACCOUNTS, COST_TO_SERVE, DERIVED.abc and
// DERIVED.wholesaleAccounts), recomputed with core/managerial.js. Every num item's `check` recomputes its answer by hand.
// The businesses in the exercises other than Lantern are fictional.
import { BUDGET_2030 as BU, PRODUCTS, ROASTERY, SHOP_ABC as SA, WHOLESALE_ACCOUNTS as WA, COST_TO_SERVE as CTS, DERIVED as D } from './case.js?v=52';
import * as M from '../../../core/managerial.js?v=52';

const f0 = (x) => Math.round(x).toLocaleString('en-US');
const f2 = (x) => x.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const pc = (x, d = 1) => `${x < 0 ? '−' : ''}${Math.abs(x * 100).toFixed(d)}`;
const r1 = (x) => Math.round(x * 10) / 10;
const r2 = (x) => Math.round(x * 100) / 100;

const A = D.abc, W = D.wholesaleAccounts, T = A.tdabc;
const SKUS = Object.keys(SA.skus);
const kgOf = (p) => BU.lines.filter((l) => l.product === p).reduce((s, l) => s + l.kg, 0);
const subsTotal = SKUS.reduce((s, k) => s + SA.skus[k].subscriptionShipments, 0);
const fohOther = D.foh.total - A.pools[1].cost;
const linesAndFree = A.pools[4].cost + A.pools[5].cost;
// the roastery-and-shop ABC with three levers (the case's model at the defaults)
const shopAbc = ({ batchCost, halfShare, subCost }) => {
  const batchKg = (p) => (PRODUCTS[p].batch === 'full' ? ROASTERY.batch.roasted : ROASTERY.batch.roasted * halfShare);
  const usage = {};
  for (const l of BU.lines) {
    const sku = l.channel === 'shop' ? SA.skus[`${l.product}-${l.format}`] : null, pk = kgOf(l.product);
    usage[`${l.product}-${l.format}-${l.channel}`] = { kg: l.kg, batches: pk / batchKg(l.product) * l.kg / pk, products: l.kg / pk,
      subscriptionShipments: sku?.subscriptionShipments ?? 0, lines: sku?.lines ?? 0, freeLines: sku?.freeLines ?? 0 };
  }
  usage['Other shop products'] = { lines: SA.otherProducts.lines, freeLines: SA.otherProducts.freeLines };
  const pools = A.pools.map((p) => (p.driver === 'batches' ? { ...p, cost: batchCost } : p.driver === 'subscriptionShipments' ? { ...p, cost: subsTotal * subCost } : p));
  const res = M.abc({ pools, usage });
  const fohRate = (fohOther + batchCost) / D.budget.kg;
  const fulfil = linesAndFree + subsTotal * subCost;
  return Object.fromEntries(SKUS.map((k) => {
    const s = A.skus[k], abcCost = res.byProduct[`${k}-shop`].total, trad = s.kg * fohRate + fulfil * s.revenue / A.shopRevenue;
    return [k, { abc: (s.contribution - abcCost) / s.revenue, trad: (s.contribution - trad) / s.revenue }];
  }));
};
const tdab = ({ orders, lines, practical }) => M.timeDrivenAbc({ capacityCost: SA.tdabc.capacityCost, practicalMinutes: SA.tdabc.practicalMinutes / 0.8 * practical,
  activities: SA.tdabc.activities, events: { 'Pick and pack an order': orders, 'Add a line': orders * (lines - 1), 'Subscription shipment': SA.tdabc.events['Subscription shipment'], 'Gift wrap': SA.tdabc.events['Gift wrap'] } });
// regular orders (subscription shipments are timed on their own): 13,080 lines ÷ 7,680 orders = 1.703125, a multiple of 1/64
const LINES = 1 + SA.tdabc.events['Add a line'] / SA.tdabc.events['Pick and pack an order'];
const contribution = Object.fromEntries(W.rows.map((r) => [r.name, r.contribution]));
const whale = ({ perOrder, perDelivery, perVisit }) => M.customerProfitability(WA.map((a) => ({ name: a.name, profit: contribution[a.name] - (a.orders * perOrder + a.deliveries * perDelivery + a.visits * perVisit) })));
const label = (k) => { const [p, fm] = k.split('-'); return `${PRODUCTS[p].name} ${fm.replace(/(\d)(k?g)$/, '$1 $2')}`; };

export const widgets = {
  'ab-skus': {
    type: 'formula', title: 'The shop’s bags: margin after overhead, per-kg rate against ABC',
    intro: `Starts at Lantern’s 2030 budget (fictional): a $${f0(A.pools[1].cost)} batch pool, single origins in half batches, and $${f2(A.pools[3].cost / subsTotal)} to send a subscription bag. The per-kg view spreads the roastery’s overhead per kilogram and fulfilment by revenue.`,
    inputs: [
      { id: 'batchCost', label: 'Batch set-up, profiling and cupping pool ($)', min: 20_000, max: 60_000, step: 1_000, value: A.pools[1].cost, fmt: 'money' },
      { id: 'halfShare', label: 'Single-origin batch, % of a full batch', min: 50, max: 100, step: 25, value: 50, fmt: 'pct' },
      { id: 'subCost', label: 'Cost of a subscription shipment ($)', min: 4, max: 12, step: 0.1, value: r2(A.pools[3].cost / subsTotal), fmt: 'money' },
    ],
    compute: (v) => {
      const r = shopAbc({ batchCost: v.batchCost, halfShare: v.halfShare / 100, subCost: v.subCost });
      const worst = SKUS.reduce((a, k) => (r[k].abc < r[a].abc ? k : a), SKUS[0]);
      return {
        headline: { label: 'House Blend 250 g margin: per kg | ABC', value: `${pc(r['HB-250g'].trad)}% | ${pc(r['HB-250g'].abc)}%` },
        rows: SKUS.map((k) => [label(k), `${pc(r[k].trad)}% | ${pc(r[k].abc)}%`]),
        note: `Lowest ABC margin: ${label(worst)}. ${v.halfShare === 100 ? 'With single origins in full batches their batch costs halve, but each batch would sit longer before it is sold.' : v.halfShare === 50 ? 'Half batches keep single origins fresh, at the price of twice the set-ups per kilogram.' : 'Batches three-quarters full need a third more set-ups per kilogram than full ones.'}`,
        chart: { kind: 'bar', x: { label: 'Bag', values: SKUS.map(label) },
          series: [{ name: 'Per kg and revenue (%)', values: SKUS.map((k) => r1(r[k].trad * 100)) }, { name: 'ABC (%)', values: SKUS.map((k) => r1(r[k].abc * 100)) }],
          y: { label: 'Margin after overhead, % of revenue', format: 'num' } },
      };
    },
  },
  'ab-tdabc': {
    type: 'formula', title: 'The packing bench by time-driven ABC',
    intro: `Starts at 2030 (fictional): a $${f0(SA.tdabc.capacityCost)} bench, 80% of the packer’s paid time practical, ${f0(SA.tdabc.events['Pick and pack an order'])} regular orders averaging ${f2(LINES)} lines, plus ${f0(SA.tdabc.events['Subscription shipment'])} subscription shipments and ${f0(SA.tdabc.events['Gift wrap'])} gift wraps.`,
    inputs: [
      { id: 'orders', label: 'Regular shop orders a year', min: 5_000, max: 15_000, step: 40, value: SA.tdabc.events['Pick and pack an order'], fmt: 'int' },
      { id: 'lines', label: 'Lines per order', min: 1, max: 3, step: 1 / 64, value: LINES, fmt: 'num' },
      { id: 'practical', label: 'Practical share of paid time', min: 60, max: 100, step: 5, value: 80, fmt: 'pct' },
    ],
    compute: (v) => {
      const t = tdab({ orders: v.orders, lines: v.lines, practical: v.practical / 100 });
      const xs = [5_000, 7_000, 9_000, 11_000, 13_000, 15_000];
      const order = (1 * 3 + (v.lines - 1) * 1) * t.costPerMinute;
      return {
        headline: { label: t.unusedCost >= 0 ? 'Cost of unused capacity' : 'Shortfall: minutes needed beyond practical capacity', value: t.unusedCost >= 0 ? `$${f2(t.unusedCost)}` : `${f0(-t.unusedMinutes)} minutes` },
        rows: [
          ['Cost per practical minute', `$${f2(t.costPerMinute)}`],
          ['Cost to pack a typical order', `$${f2(order)}`],
          ['Minutes used | practical', `${f0(t.usedMinutes)} | ${f0(t.usedMinutes + t.unusedMinutes)}`],
          ['Utilisation', `${pc(t.utilisation)}%`],
        ],
        note: t.unusedCost >= 0 ? 'Unused capacity is a cost of the period, for managers to act on: sell into it, or supply less capacity.' : 'Demand exceeds the bench’s practical capacity: overtime, a second packer or a faster process is needed. Where the chart’s unused capacity is below zero, it shows the cost of the missing minutes.',
        chart: { kind: 'line', x: { label: 'Regular shop orders a year', values: xs },
          series: [{ name: 'Cost assigned to work done ($)', values: xs.map((o) => Math.round(tdab({ orders: o, lines: v.lines, practical: v.practical / 100 }).assigned)) },
            { name: 'Cost of unused capacity ($)', values: xs.map((o) => Math.round(tdab({ orders: o, lines: v.lines, practical: v.practical / 100 }).unusedCost)) }],
          y: { label: 'Dollars a year', format: 'num' } },
      };
    },
  },
  'ab-whale': {
    type: 'formula', title: 'Wholesale accounts: cost to serve and the whale curve',
    intro: `Starts at 2030 actual (fictional): $${CTS.perOrder} an order, $${CTS.perDelivery} a delivery drop and $${CTS.perVisit} a sales visit, charged against each account’s contribution.`,
    inputs: [
      { id: 'perOrder', label: 'Cost per order ($)', min: 0, max: 12, step: 1, value: CTS.perOrder, fmt: 'money' },
      { id: 'perDelivery', label: 'Cost per delivery drop ($)', min: 0, max: 16, step: 1, value: CTS.perDelivery, fmt: 'money' },
      { id: 'perVisit', label: 'Cost per sales visit ($)', min: 0, max: 80, step: 5, value: CTS.perVisit, fmt: 'money' },
    ],
    compute: (v) => {
      const w = whale(v);
      return {
        headline: { label: 'Peak of the whale curve (% of total profit)', value: `${pc(w.peakShare)}%` },
        rows: [
          ['Total profit after cost to serve', `$${f2(w.total)}`],
          ['Accounts losing money', w.losers.length ? w.losers.join(', ') : 'none'],
          ['Their losses', `$${f2(Math.abs(w.lossTotal))}`],
          ['Most profitable account’s share', `${w.rows[0].name}, ${pc(w.rows[0].cumulativeShare)}%`],
        ],
        note: w.losers.length ? 'The curve rises above 100% and falls back: the last accounts give away profit the others earned.' : 'Every account covers its cost to serve; the curve ends at its peak.',
        chart: { kind: 'line', x: { label: 'Accounts, most to least profitable (% of accounts)', values: [0, ...w.rows.map((r) => Math.round(r.customerShare * 100))] },
          series: [{ name: 'Cumulative profit (% of total)', values: [0, ...w.rows.map((r) => r1(r.cumulativeShare * 100))] }],
          y: { label: '% of total profit', format: 'num' } },
      };
    },
  },
};

const co = A.skus['CO-250g'];
const coBatchesSku = co.kg / ROASTERY.batch.halfRoasted;
const fern = W.rows.find((r) => r.name === 'Fernleaf Bakery'), fernIn = WA.find((a) => a.name === 'Fernleaf Bakery');

export const guided = [
  {
    id: 'f12-ab-g1', type: 'steps', kind: 'numerical',
    prompt: 'A soap maker (fictional) has three activity cost pools: mixing machine time $40,000 (8,000 machine hours), set-ups $30,000 (600 set-ups) and product design $20,000 (10 products). Its lavender bar uses 500 machine hours and 90 set-ups, and is one of the 10 products.',
    steps: [
      { id: 'f12-ab-g1a', type: 'num', kind: 'numerical', prompt: 'What is the activity rate for machine time ($ an hour)?', answer: 5, check: () => 40_000 / 8_000, unit: '$', places: 2, tol: 0.005, hints: ['Pool cost ÷ driver quantity.'] },
      { id: 'f12-ab-g1b', type: 'num', kind: 'numerical', prompt: 'What is the activity rate for set-ups ($ a set-up)?', answer: 50, check: () => 30_000 / 600, unit: '$', places: 2, tol: 0.005, hints: ['Pool cost ÷ number of set-ups.'] },
      { id: 'f12-ab-g1c', type: 'num', kind: 'numerical', prompt: 'How much overhead does ABC assign to the lavender bar ($)?', answer: 9_000, check: () => 500 * 5 + 90 * 50 + 20_000 / 10, unit: '$', places: 0, tol: 0.5, wrong: [{ value: 7_000, say: 'Add the product-sustaining design cost: one product’s share, $20,000 ÷ 10.' }], hints: ['Machine hours × rate + set-ups × rate + one product’s share of design.'] },
    ],
    solution: 'Machine 40,000 ÷ 8,000 = $5 an hour; set-ups 30,000 ÷ 600 = $50; design 20,000 ÷ 10 = $2,000 a product. Lavender: 500 × 5 + 90 × 50 + 2,000 = $9,000.',
  },
  {
    id: 'f12-ab-g2', type: 'classify', kind: 'conceptual',
    prompt: 'Place each of Lantern’s roastery and shop costs in the cost hierarchy.',
    items: ['Green coffee in a bag', 'Cupping a sample from each roast', 'Sourcing and approving a new origin', 'A delivery drop at a café customer', 'Rent for the roastery corner', 'Designing the label for a new coffee', 'Warming up and setting a roast profile'],
    categories: ['Unit-level', 'Batch-level', 'Product-sustaining', 'Customer-sustaining', 'Facility-sustaining'],
    answer: [0, 1, 2, 3, 4, 2, 1],
    feedback: { 0: 'Every kilogram needs its green coffee: it varies with units.', 1: 'One cupping per roast, whatever the batch size.', 2: 'Sourcing is done once per coffee, whatever it sells.', 3: 'Drops vary with how often a customer is served, not how much coffee it buys.', 4: 'Rent is paid for the site, whatever is made.', 5: 'A label is designed once for each product.', 6: 'Set-up happens once a batch.' },
    hints: ['Ask what makes the cost go up: one more kilogram, one more batch, one more product, one more customer order, or none of these?'],
    solution: 'Unit: green coffee. Batch: cupping and set-up. Product-sustaining: sourcing and label design. Customer-sustaining: delivery drops. Facility-sustaining: rent.',
  },
  {
    id: 'f12-ab-g3', type: 'steps', kind: 'numerical',
    prompt: 'A customer-service team (fictional) costs $180,000 a year and supplies 300,000 practical minutes. Answering an email takes 6 minutes and processing a return 15 minutes. This year it answered 20,000 emails and processed 6,000 returns.',
    steps: [
      { id: 'f12-ab-g3a', type: 'num', kind: 'numerical', prompt: 'What is the cost per practical minute ($)?', answer: 0.6, check: () => 180_000 / 300_000, unit: '$', places: 2, tol: 0.005, hints: ['Cost of capacity ÷ practical minutes.'] },
      { id: 'f12-ab-g3b', type: 'num', kind: 'numerical', prompt: 'What does processing one return cost ($)?', answer: 9, check: () => 15 * 180_000 / 300_000, unit: '$', places: 2, tol: 0.005, hints: ['Minutes × cost per minute.'] },
      { id: 'f12-ab-g3c', type: 'num', kind: 'numerical', prompt: 'What is the cost of unused capacity ($)?', answer: 54_000, check: () => (300_000 - (20_000 * 6 + 6_000 * 15)) * 0.6, unit: '$', places: 0, tol: 0.5, wrong: [{ value: 126_000, say: 'That is the cost of the time used. Unused capacity is the practical minutes left over × the cost per minute.' }], hints: ['Minutes used = 20,000 × 6 + 6,000 × 15.'] },
    ],
    solution: 'Cost per minute 180,000 ÷ 300,000 = $0.60. A return: 15 × 0.60 = $9.00. Minutes used 120,000 + 90,000 = 210,000; unused 90,000 × 0.60 = $54,000.',
  },
  {
    id: 'f12-ab-g4', type: 'mc', kind: 'conceptual',
    prompt: 'Why does time-driven ABC compute the cost per minute on practical capacity rather than on the minutes actually used?',
    options: [
      'Because practical capacity is always larger, so rates are lower and products look cheaper',
      'So that idle time is reported as unused capacity instead of being charged to the work done',
      'Because staff never record the minutes they actually use',
      'So that the department’s full cost, idle time included, is always assigned to the products and customers served',
    ],
    answer: 1,
    feedback: { 0: 'The aim is not cheaper-looking products but accurate ones: work done is charged at the cost of the time it takes.', 2: 'Actual minutes come from activity counts × standard times; the issue is what to do with time not used.', 3: 'The opposite: unused capacity is deliberately not assigned, so that managers see it.' },
    hints: ['Divide the same cost by actual minutes used: what happens to each order’s cost when the bench is quiet?'],
    solution: 'Dividing by minutes used would load idle time onto the orders that were packed, raising their cost whenever volume fell. Using practical capacity charges each activity for its own time and reports the rest as the cost of unused capacity.',
  },
];

export const independent = [
  {
    id: 'f12-ab-i1', type: 'num', kind: 'numerical',
    prompt: `Lantern’s batch pool rate for 2030 is $${f2(A.result.rates[A.pools[1].name])} a batch (fictional). Colombia Huila is roasted in half batches of ${ROASTERY.batch.halfRoasted.toFixed(1)} kg. How much batch cost does ABC assign to the ${f0(co.kg)} kg sold in 250 g bags in the shop ($)?`,
    answer: r2(A.result.byProduct['CO-250g-shop'][A.pools[1].name]), check: () => 200 / (15 * 0.84 / 2) * 38_000 / ((2_200 + 1_700) / 12.6 + 1_100 / 6.3), unit: '$', places: 2, tol: 0.5,
    wrong: [{ value: r2(200 / 12.6 * 78.49), say: 'Colombia Huila is roasted in half batches: 200 kg need twice as many batches as House Blend.' }],
    solution: `${f0(co.kg)} kg ÷ ${ROASTERY.batch.halfRoasted.toFixed(1)} kg = ${coBatchesSku.toFixed(1)} batches × $${f2(A.result.rates[A.pools[1].name])} = $${f2(A.result.byProduct['CO-250g-shop'][A.pools[1].name])}. The same 200 kg of House Blend would take half as many batches.`,
  },
  {
    id: 'f12-ab-i2', type: 'num', kind: 'numerical',
    prompt: `Fernleaf Bakery (fictional) contributed $${f2(fern.contribution)} to Lantern in 2030 after the coffee’s variable cost, delivery per kg and commission. It placed ${fernIn.orders} orders, took ${fernIn.deliveries} deliveries and had ${fernIn.visits} sales visits. At $${CTS.perOrder} an order, $${CTS.perDelivery} a delivery and $${CTS.perVisit} a visit, what is its profit after cost to serve ($)? (Enter a loss as a negative number.)`,
    answer: r2(fern.profit), check: () => 10 * (30 - 14.8879 - 1.2) + 30 * (36 - 16.066 - 1.2) + 10 * (40 - 18.684 - 1.2) - 0.05 * (10 * 30 + 30 * 36 + 10 * 40) - (30 * 6 + 50 * 8 + 10 * 40), unit: '$', places: 2, tol: 0.01,
    wrong: [{ value: 980, say: 'That is the cost to serve. Subtract it from the contribution.' }],
    solution: `Cost to serve: 30 × 6 + 50 × 8 + 10 × 40 = $980. Profit: $${f2(fern.contribution)} − $980 = −$${f2(-fern.profit)}.`,
  },
  {
    id: 'f12-ab-i3', type: 'order', kind: 'conceptual',
    prompt: 'Put the steps of an activity-based costing system in order.',
    items: ['Identify the main activities that consume overhead', 'Gather each activity’s costs into a cost pool', 'Choose a cost driver for each pool and estimate its quantity', 'Divide each pool’s cost by its driver quantity to get an activity rate', 'Assign costs to products or customers by the drivers they use'],
    solution: 'Activities, then pools, then drivers, then rates, then assignment: costs go first to activities and then from activities to products.',
  },
  {
    id: 'f12-ab-i4', type: 'num', kind: 'numerical',
    prompt: 'A manufacturer (fictional) has $50,000 of set-up costs. Product X is 1,000 of its 10,000 units but needs 40 of its 100 set-ups. How much more set-up cost does ABC assign to X than an allocation per unit ($)?',
    answer: 15_000, check: () => 50_000 * 40 / 100 - 50_000 * 1_000 / 10_000, unit: '$', places: 0, tol: 0.5,
    wrong: [{ value: 20_000, say: 'That is X’s ABC cost. Subtract the $5,000 it gets per unit.' }],
    solution: 'Per unit: 50,000 × 10% = $5,000. ABC: 50,000 × 40% = $20,000. X was undercosted by $15,000, and the other products overcosted by the same amount.',
  },
  {
    id: 'f12-ab-i5', type: 'mc', kind: 'applied',
    prompt: `On ABC House Blend 250 g earns ${pc(A.skus['HB-250g'].ratioAbc)}% of revenue after overhead, and its $${f0(A.result.byProduct['HB-250g-shop'][A.pools[3].name])} of subscription costs are the main reason. Hollis Avery suggests ending single-bag subscriptions. What should Ana say first?`,
    options: [
      'Agree: ABC shows the subscriptions lose money, so ending them saves their full activity cost',
      'Change the terms before dropping them, and count only the costs that would really go away',
      'Disagree: ABC costs are estimates, so the per-kg view is just as good',
      'Agree, and drop the 250 g bag altogether, since its margin is the lowest',
    ],
    answer: 1,
    feedback: { 0: 'Some of the cost would go (courier, packing time), but the subscribers’ contribution would go too, and the bench’s fixed cost would stay.', 2: 'The per-kg view hides exactly the cost that matters here; rough ABC estimates are still far better than a rate that ignores subscriptions.', 3: 'The bag still earns a positive margin, and the low margin comes from how it is shipped, not from the bag.' },
    solution: 'Activity-based management first: ship two bags every second month or add a small shipping charge, which cuts the shipments without losing the coffee sales. Then, if dropping is still on the table, compare the contribution lost with the costs actually avoided; that is the next lesson’s method.',
  },
];

export const check = [
  {
    id: 'f12-ab-k1', type: 'mc', kind: 'conceptual',
    prompt: 'Which of these is a batch-level cost at a bakery?',
    options: ['Flour and butter in each loaf baked', 'Cleaning the mixer between doughs', 'Developing and testing a new sourdough recipe', 'Rent for the bakery’s premises'],
    answer: 1,
    feedback: { 0: 'Flour varies with every loaf: unit-level.', 2: 'A recipe is developed once per product: product-sustaining.', 3: 'Rent is facility-sustaining: it does not vary with loaves, batches or products.' },
    solution: 'Cleaning happens once per dough batch, however many loaves it makes: a batch-level cost.',
  },
  {
    id: 'f12-ab-k2', type: 'num', kind: 'numerical',
    prompt: 'A warehouse team (fictional) costs $40,000 a year for 50,000 practical minutes. The activities this year used 42,000 minutes. What is the cost of unused capacity ($)?',
    answer: 6_400, check: () => (50_000 - 42_000) * 40_000 / 50_000, unit: '$', places: 0, tol: 0.5,
    wrong: [{ value: 8_000, say: 'That is the unused minutes. Multiply by the cost per minute, $0.80.' }],
    solution: 'Cost per minute 40,000 ÷ 50,000 = $0.80; unused minutes 8,000; cost of unused capacity 8,000 × 0.80 = $6,400.',
  },
  {
    id: 'f12-ab-k3', type: 'num', kind: 'numerical',
    prompt: 'An order-handling pool (fictional) costs $36,000 for 12,000 orders a year. A customer places 150 orders. How much order-handling cost does ABC charge it ($)?',
    answer: 450, check: () => 150 * 36_000 / 12_000, unit: '$', places: 0, tol: 0.5,
    solution: 'Rate 36,000 ÷ 12,000 = $3 an order; 150 × 3 = $450.',
  },
  {
    id: 'f12-ab-k4', type: 'mc', kind: 'applied',
    prompt: 'A distributor’s (fictional) whale curve peaks at 140% of total profit. What does that mean?',
    options: [
      'Its most profitable customers earn 40% more than the year before',
      'Its profitable customers earn 140% of total profit, and the loss-making ones give 40% back',
      'Total profit is 40% higher than budgeted',
      'Its largest customer alone earns 140% of the profit earned by the next largest customer on the list',
    ],
    answer: 1,
    feedback: { 0: 'The whale curve is one year’s cross-section, not a comparison with last year.', 2: 'The curve compares customers with the total; it says nothing about the budget.', 3: 'The peak is cumulative over all the profitable customers, not a ratio of two customers.' },
    solution: 'Cumulating profit from the most to the least profitable customer, the total reaches 140% before the loss-making customers bring it down to 100%. They cost 40% of the profit; changing how they are served is the first lever.',
  },
  {
    id: 'f12-ab-k5', type: 'mc', kind: 'conceptual',
    prompt: 'A company moves from one machine-hour rate to ABC. Its low-volume, complex products use many set-ups and much engineering time. What usually happens to their reported costs?',
    options: ['They fall, because ABC uses more precise rates', 'They rise, because they are now charged for the batch and product costs they cause', 'They do not change, because total overhead is the same', 'They rise, because ABC adds new overhead costs, such as set-ups, that the old single rate did not count'],
    answer: 1,
    feedback: { 0: 'Precision does not lower costs in general; it moves them to the products that cause them.', 2: 'The total is the same, but its split between products changes.', 3: 'ABC assigns the same overhead; it does not add costs.' },
    solution: 'A volume rate spreads set-up and engineering costs by machine hours, so small, complex products escape most of them. ABC charges them for their batches and engineering, so their costs rise and high-volume products’ costs fall.',
  },
  {
    id: 'f12-ab-k6', type: 'num', kind: 'numerical',
    prompt: `Lantern’s packing bench costs $${f0(SA.tdabc.capacityCost)} a year for ${f0(SA.tdabc.practicalMinutes)} practical minutes (fictional). Packing a subscription shipment takes 2.5 minutes. What does it cost ($, to the cent)?`,
    answer: r2(T.rates['Subscription shipment']), check: () => 2.5 * 24_000 / 62_400, unit: '$', places: 2, tol: 0.005,
    wrong: [{ value: r2(2.5 * 24_000 / 34_140), say: 'That divides the bench’s cost by the minutes used. Time-driven ABC uses practical capacity: $24,000 ÷ 62,400.' }],
    solution: `Cost per minute 24,000 ÷ 62,400 = $${T.costPerMinute.toFixed(4)}; 2.5 minutes cost $${f2(T.rates['Subscription shipment'])}.`,
  },
];
