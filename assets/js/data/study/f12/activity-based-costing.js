// activity-based-costing.js — F12 · Activity-based costing. Content only; exercises are in activity-based-costing.ex.js.
// Figures from case.js: STANDARDS (the roastery's fixed overhead), PRODUCTS and ROASTERY (full and half batches),
// BUDGET_2030 (kg by product), SHOP_ABC (the shop's drivers and the packing bench), PRICES_2030, WHOLESALE_ACCOUNTS and
// COST_TO_SERVE, and DERIVED.abc / DERIVED.wholesaleAccounts (computed with core/managerial.js: abc, timeDrivenAbc,
// customerProfitability). No new case facts. The bakery in the simple example is fictional and lives only here.
import { STANDARDS, ROASTERY, PRODUCTS, BUDGET_2030 as BU, SHOP_ABC as SA, PRICES_2030 as PR, WHOLESALE_ACCOUNTS as WA, COST_TO_SERVE as CTS, DERIVED as D } from './case.js?v=52';
import * as M from '../../../core/managerial.js?v=52';

const f0 = (x) => Math.round(x).toLocaleString('en-US');
const f1 = (x) => x.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const f2 = (x) => x.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const m2 = (x) => `${x < 0 ? '−' : ''}$${f2(Math.abs(x))}`;
const pc = (x, d = 1) => `${x < 0 ? '−' : ''}${Math.abs(x * 100).toFixed(d)}`;

const A = D.abc, R = A.result, P = R.byPool, T = A.tdabc, W = D.wholesaleAccounts;
const pool = (n) => A.pools.find((p) => p.name.startsWith(n));
const [poolMachine, poolBatch, poolProduct, poolSubs, poolLines, poolFree] = A.pools;
const fohRate = D.foh.rate, foh = D.foh.total;
const kgOf = (p) => BU.lines.filter((l) => l.product === p).reduce((s, l) => s + l.kg, 0);
const SKUS = Object.keys(SA.skus);
const name = (k) => { const [p, f] = k.split('-'); return `${PRODUCTS[p].name} ${f.replace(/(\d)(k?g)/, '$1 $2')}`; };
const HB = A.skus['HB-250g'], HBc = R.byProduct['HB-250g-shop'];
const H1 = A.skus['HB-1kg'], CO = A.skus['CO-250g'];
const fulfilRate = A.fulfilmentPool / A.shopRevenue;
const hbBatches = A.batches.HB, coBatches = A.batches.CO;
const hbTrad = { foh: HB.kg * fohRate, fulfil: HB.revenue * fulfilRate };
const subsHB = SA.skus['HB-250g'].subscriptionShipments;
const tdAct = T.byActivity;
const tdMin = (n) => SA.tdabc.activities.find((a) => a.name === n).minutesPerEvent;
const tdEv = SA.tdabc.events, regOrders = tdEv['Pick and pack an order'], regLines = regOrders + tdEv['Add a line'];   // the bench's regular orders
const extraPerOrder = tdEv['Add a line'] / regOrders;
const theoretical = SA.tdabc.practicalMinutes / 0.8;
const rows = W.rows, top = rows[0];
const wharf = rows.find((r) => r.name === 'Wharf Street Gym'), linden = rows.find((r) => r.name === 'Linden Row Offices'), anchor = rows.find((r) => r.name === 'The Anchor Room');
const wharfIn = WA.find((a) => a.name === 'Wharf Street Gym'), lindenIn = WA.find((a) => a.name === 'Linden Row Offices');
const peakAt = rows.findIndex((r) => r.cumulative === W.peak) + 1;
// the applied example: Wharf Street Gym on fortnightly deliveries (orders and drops 26, visits 4)
const fort = { orders: 26, deliveries: 26, visits: 4 };
const fortServe = fort.orders * CTS.perOrder + fort.deliveries * CTS.perDelivery + fort.visits * CTS.perVisit;
// simple example: a bakery (fictional)
const bk = { oven: 36_000, setup: 24_000, sour: { ovenH: 9_000, batches: 100 }, cake: { ovenH: 3_000, batches: 300 } };
const bkAbc = M.abc({ pools: [{ name: 'Oven time', driver: 'ovenH', cost: bk.oven }, { name: 'Set-ups', driver: 'batches', cost: bk.setup }], usage: { sour: bk.sour, cake: bk.cake } });
const bkTrad = M.traditionalAllocation({ overhead: bk.oven + bk.setup, base: 'ovenH', usage: { sour: bk.sour, cake: bk.cake } });

export default {
  slug: 'activity-based-costing',
  title: 'Activity-based costing',
  blurb: 'Trace the roastery’s overhead and the online shop’s fulfilment costs to the activities that cause them, and see which of Lantern’s bags and wholesale customers really earn money: the cost hierarchy, the five steps of ABC, time-driven ABC and unused capacity, customer profitability and the whale curve.',
  status: 'reviewed',
  objectives: [
    'Explain why a single volume-based overhead rate distorts product costs when products use batch-level, product-level and customer-level resources differently.',
    'Classify costs using the cost hierarchy and choose a cost driver for each activity cost pool.',
    'Calculate activity rates and the activity-based cost and margin of a product, and compare them with a traditional allocation.',
    'Calculate time-driven activity rates and the cost of unused capacity from practical capacity.',
    'Analyse customer profitability with a cost-to-serve model and interpret a whale curve.',
    'Recommend activity-based management actions and explain the limits of ABC for decisions.',
  ],
  prerequisites: [
    { lesson: 'f12/job-and-process-costing', why: 'ABC replaces the single predetermined overhead rate used there with one rate per activity.' },
    { lesson: 'f12/cost-behaviour', why: 'Products’ margins here start from their contribution margin, and ABC asks what overhead varies with.' },
  ],
  case: 'lantern',

  concept: [
    { case: `Mid-2030. Lantern now roasts its own coffee, and Ana Lim wants to know which bags the online shop should push. On the roastery’s usual costing every kilogram carries $${f2(fohRate)} of fixed overhead, and the shop’s picking, packing and shipping costs are spread in proportion to revenue. On that basis the 250 g bag of House Blend, the shop’s best seller at $${f2(PR.shop.HB['250g'])} a bag, earns a margin of ${pc(HB.ratioTraditional)}% of its revenue after overhead. It was already the shop’s cheapest line and its lowest-margin one back in 2026 (F02). Farah Delgado, the operations manager, suspects the averages hide something: more than half the House Blend 250 g bags go out one at a time to subscribers. (Lantern, its people and its figures are fictional.)` },
    { p: `Overhead is assigned with a rate, like the job-costing rates in the last lesson. Lantern’s roastery uses one rate on one base, roasted kilograms, because kilograms are easy to count. That is fine if overhead rises and falls with kilograms. Much of it does not. A roaster needs the same set-up, profile check and cupping whether the batch is ${f1(ROASTERY.batch.roasted)} kg of House Blend or ${f1(ROASTERY.batch.halfRoasted)} kg of a single origin. Sourcing a new origin costs Kwame Asante the same time whether it sells 100 kg or 1,000. Picking a line of an order takes the same time whether it is for one bag or for four. A rate per kilogram charges high-volume products for costs that low-volume ones cause: the big products subsidise the small ones, and every product’s cost is wrong.` },
    { p: `In 1988 Robin Cooper and Robert Kaplan argued in the <i>Harvard Business Review</i> that managers of multi-product businesses were making pricing, product-mix and technology decisions on distorted cost information, and usually found out only after competitiveness and profitability had suffered. A year earlier Thomas Johnson and Kaplan’s book <i>Relevance Lost</i> had argued that management accounting practice had lost its relevance to managers’ decisions. Their answer was <g>activity-based costing</g> (ABC): assign overhead first to the activities that consume resources, then to products, customers or orders in proportion to how much of each activity they use.` },
    { define: [
      ['<g>Activity cost pool</g>', 'The overhead of one activity, such as setting up and cupping roasts, gathered in one place.'],
      ['<g>Cost driver</g>', 'The measure of activity that causes the pool’s cost and is used to assign it: batches roasted, products sourced, order lines picked.'],
      ['Activity rate', 'Pool cost ÷ total quantity of its driver, for example dollars per batch.'],
    ] },
  ],

  theory: [
    { h: 'The cost hierarchy' },
    { p: 'The first step in ABC is to ask at what level each cost is caused. The <g>cost hierarchy</g> sorts costs by what makes them change. Only the first level varies with volume; a single volume-based rate treats them all as if they did.' },
    { table: {
      caption: 'The cost hierarchy with Lantern examples',
      head: ['Level', 'Varies'],
      align: ['l', 'l'],
      rows: M.COST_HIERARCHY.map((h) => [h.label, h.varies]),
    } },
    { p: 'Customer-level costs belong to the customers and orders that cause them rather than to the product, but the shop can still assign them to the bags that carry them: each order line, each subscription shipment and each free-shipping order is a bag of a particular coffee. Facility-sustaining costs have no driver at all. A strict ABC system leaves them unallocated; Lantern spreads its roastery rent, insurance and utilities on machine time with the depreciation and maintenance, a simplification it makes knowingly.' },
    { h: 'Five steps' },
    { ol: [
      'Identify the activities that consume most of the overhead.',
      'Gather the overhead of each into an activity cost pool.',
      'Choose a cost driver for each pool and estimate its quantity for the year.',
      'Calculate each activity rate: pool cost ÷ driver quantity.',
      'Assign costs to products (or customers, or orders) at each rate for the drivers they use, and calculate their costs and margins.',
    ] },
    { p: `Farah and Kwame built six pools for 2030 from the roastery’s $${f0(foh)} of budgeted fixed overhead and the shop’s $${f0(A.fulfilmentPool)} of fulfilment costs. Kwame’s salary splits ${pc(SA.fohSplit.batchShareOfHeadRoaster, 0)}% to batches (profiling, cupping) and ${pc(SA.fohSplit.sourcingShareOfHeadRoaster, 0)}% to sourcing. Batch numbers come from the budget: House Blend and Espresso Roast fill the roaster, ${f1(ROASTERY.batch.roasted)} roasted kg a batch; the three single origins are roasted in half batches of ${f1(ROASTERY.batch.halfRoasted)} kg so that they stay fresh. House Blend’s ${f0(kgOf('HB'))} kg take ${f1(hbBatches)} batches; Colombia Huila’s ${f0(kgOf('CO'))} kg take ${f1(coBatches)}.` },
    { table: {
      caption: 'Lantern’s activity cost pools, 2030 budget (fictional)',
      head: ['Activity cost pool', 'Level', 'Cost ($)', 'Cost driver', 'Driver quantity', 'Activity rate ($)'],
      align: ['l', 'l', 'r', 'l', 'r', 'r'],
      rows: [
        [poolMachine.name, 'Unit', f0(poolMachine.cost), 'roasted kg', f0(P[poolMachine.name].quantity), `${f2(R.rates[poolMachine.name])} a kg`],
        [poolBatch.name, 'Batch', f0(poolBatch.cost), 'batches', f1(P[poolBatch.name].quantity), `${f2(R.rates[poolBatch.name])} a batch`],
        [poolProduct.name, 'Product', f0(poolProduct.cost), 'products', f0(P[poolProduct.name].quantity), `${f0(R.rates[poolProduct.name])} a product`],
        [poolSubs.name, 'Customer', f0(poolSubs.cost), 'subscription shipments', f0(P[poolSubs.name].quantity), `${f2(R.rates[poolSubs.name])} a shipment`],
        [poolLines.name, 'Customer', f0(poolLines.cost), 'order lines (not subscriptions)', f0(P[poolLines.name].quantity), `${f2(R.rates[poolLines.name])} a line`],
        [poolFree.name, 'Customer', f0(poolFree.cost), 'lines in free-shipping orders', f0(P[poolFree.name].quantity), `${f2(R.rates[poolFree.name])} a line`],
      ],
      foot: [['Total', '', f0(R.total), '', '', '']],
      note: `A subscription shipment costs $${f2(SA.subscription.adminPerMonth)} of administration, $${f2(SA.subscription.pickPack)} to pick and pack and $${f2(SA.courier)} for the courier. Free-shipping orders: ${f0(SA.freeOrders)} orders over $${SA.freeOver} at $${f2(SA.courier)} each, spread over their ${f0(SA.freeLines)} lines.`,
    } },
    { h: 'Choosing cost drivers' },
    { p: 'A good driver moves with the pool’s cost and is cheap to count. Most systems use transaction drivers, which count how often an activity happens: batches, orders, shipments. They assume every occurrence costs the same. Where occurrences differ a lot, a duration driver, the time each one takes, is more accurate but costs more to record; for a few large, distinct costs a business can simply charge the product that caused them directly. Lantern counts batches rather than timing each set-up, because a House Blend roast and a single-origin roast take Kwame about the same time to set up and cup. It counts order lines rather than parcels for picking, because each extra line, a different product, is another trip to the shelf.' },
    { p: 'The same reasoning works outside a factory. A caterer’s tastings, a bank’s account openings and a hospital’s admissions are activities with drivers; service businesses have more overhead relative to direct costs than most manufacturers, so the distortions from a single rate can be larger. Lantern’s own catering kitchen applies overhead on labour hours, which is reasonable while every event needs similar planning; if wedding tastings and site visits grew, a second pool driven by events would be the next step.' },
    { h: 'House Blend 250 g, costed two ways' },
    { p: `The traditional cost of the 500 kg of House Blend 250 g: ${f0(HB.kg)} kg × $${f2(fohRate)} = $${f2(hbTrad.foh)} of roastery overhead, plus fulfilment at ${pc(fulfilRate, 2)}% of its $${f0(HB.revenue)} revenue ($${f0(A.fulfilmentPool)} ÷ $${f0(A.shopRevenue)} of shop revenue), $${f2(hbTrad.fulfil)}: in all $${f2(HB.traditional)}. The activity-based cost:` },
    { table: {
      caption: 'House Blend 250 g in the online shop: activity-based cost, 2030 budget (fictional)',
      head: ['Activity', 'Driver used', 'Rate ($)', 'Cost ($)'],
      align: ['l', 'r', 'r', 'r'],
      rows: [
        [poolMachine.name, `${f0(HB.kg)} kg`, f2(R.rates[poolMachine.name]), f2(HBc[poolMachine.name])],
        [poolBatch.name, `${f1(hbBatches * HB.kg / kgOf('HB'))} batches`, f2(R.rates[poolBatch.name]), f2(HBc[poolBatch.name])],
        [poolProduct.name, `${f0(HB.kg)} of House Blend’s ${f0(kgOf('HB'))} kg`, f0(R.rates[poolProduct.name]), f2(HBc[poolProduct.name])],
        [poolSubs.name, `${f0(subsHB)} shipments`, f2(R.rates[poolSubs.name]), f2(HBc[poolSubs.name])],
        [poolLines.name, `${f0(SA.skus['HB-250g'].lines)} lines`, f2(R.rates[poolLines.name]), f2(HBc[poolLines.name])],
        [poolFree.name, `${f0(SA.skus['HB-250g'].freeLines)} lines`, f2(R.rates[poolFree.name]), f2(HBc[poolFree.name])],
      ],
      foot: [['Activity-based overhead', '', '', f2(HBc.total)]],
    } },
    { p: `The subscription shipments alone cost $${f0(HBc[poolSubs.name])}: each ${f0(PR.shop.HB['250g'])}-dollar bag sent on its own carries $${f2(R.rates[poolSubs.name])} of handling and courier. Against a <g>contribution margin</g> of $${f2(HB.contribution)}, the bag’s margin after overhead falls from $${f2(HB.marginTraditional)} to $${f2(HB.marginAbc)}.` },
    { table: {
      caption: 'Margin after overhead, % of revenue: one rate against ABC, the shop’s coffee, 2030 budget (fictional)',
      head: ['Bag', 'Revenue ($)', 'Contribution ($)', 'Overhead: per kg and revenue ($)', 'Overhead: ABC ($)', 'Margin: per kg', 'Margin: ABC'],
      align: ['l', 'r', 'r', 'r', 'r', 'r', 'r'],
      rows: SKUS.map((k) => { const s = A.skus[k]; return [name(k), f0(s.revenue), f0(s.contribution), f0(s.traditional), f0(s.abc), `${pc(s.ratioTraditional)}%`, `${pc(s.ratioAbc)}%`]; }),
      note: 'Contribution = revenue − variable production cost (green coffee, bags, labour, variable overhead). Lantern’s wholesale lines and the shop’s other products absorb the rest of the pools.',
    } },
    { p: `Three patterns stand out. House Blend 250 g falls from ${pc(HB.ratioTraditional)}% to ${pc(HB.ratioAbc)}%, now clearly the weakest bag: single-bag subscriptions are expensive to serve. The 1 kg bags rise sharply (House Blend 1 kg from ${pc(H1.ratioTraditional)}% to ${pc(H1.ratioAbc)}%): one line, one pick and one parcel carry four times the coffee, and the revenue-based allocation charged them as if fulfilment scaled with dollars. The single origins in 250 g bags fall a little (Colombia Huila from ${pc(CO.ratioTraditional)}% to ${pc(CO.ratioAbc)}%): half batches and their own sourcing cost more per kilogram than House Blend’s full batches. ABC moves cost between products; it does not change the total. Every dollar the old rates overcharged one product, they undercharged others.` },
    { callout: 'note', title: 'A simplification ABC exposes', html: 'Lantern’s standard cost card applies variable overhead (roaster gas and electricity) on direct-labour hours. But the roaster’s burners run for each batch, not for each hour the packers work, so a 250 g bag, with its long packing time, is charged more roaster energy than a 5 kg bag of the same coffee. Machine time or batches would be a better driver; the amounts here are small, which is why Lantern kept it simple.' },
    { h: 'Time-driven ABC and unused capacity' },
    { p: 'Conventional ABC asks staff how they split their time between activities, which is slow and expensive to keep up. In 2004 Kaplan and Steven Anderson proposed <g>time-driven activity-based costing</g>, which needs only two estimates: the cost per minute of the capacity a department supplies, and the minutes each activity takes. Capacity is measured at <g>practical capacity</g>, not theoretical: people need breaks, training and meetings, and Kaplan and Anderson suggest about 80% of the hours paid as a rule of thumb for staff.' },
    { case: `Farah tried it on the shop’s packing bench, staffed by a part-time packer: $${f0(SA.tdabc.capacityCost)} a year for ${f0(theoretical / 60)} hours, 80% of which is ${f0(SA.tdabc.practicalMinutes)} practical minutes. Cost per minute: $${f0(SA.tdabc.capacityCost)} ÷ ${f0(SA.tdabc.practicalMinutes)} = $${f2(T.costPerMinute)}. The shop’s ${f0(SA.orders)} orders include ${f0(tdEv['Subscription shipment'])} one-bag subscription shipments, which are timed separately; the other ${f0(regOrders)} orders have ${f0(regLines)} lines, so ${f0(tdEv['Add a line'])} lines come after an order’s first.` },
    { table: {
      caption: 'The packing bench by time-driven ABC, 2030 (fictional)',
      head: ['Activity', 'Minutes each', 'Rate ($)', 'Events', 'Minutes', 'Cost ($)'],
      align: ['l', 'r', 'r', 'r', 'r', 'r'],
      rows: SA.tdabc.activities.map((a) => [a.name, f1(a.minutesPerEvent), f2(tdAct[a.name].rate), f0(tdAct[a.name].events), f0(tdAct[a.name].minutes), f2(tdAct[a.name].cost)]),
      foot: [['Used capacity', '', '', '', f0(T.usedMinutes), f2(T.assigned)], ['Unused capacity', '', '', '', f0(T.unusedMinutes), f2(T.unusedCost)]],
    } },
    { p: `The bench was used ${pc(T.utilisation)}% of its practical capacity. Conventional ABC would have spread the whole $${f0(SA.tdabc.capacityCost)} over the work done and charged each order ${pc(SA.tdabc.capacityCost / T.assigned - 1, 0)}% more than its time warrants. Time-driven ABC reports the $${f2(T.unusedCost)} <g>cost of unused capacity</g> separately: it is not caused by any product or customer, and it is the managers’ to act on. The bench could take about ${f0(T.unusedMinutes / (tdMin('Pick and pack an order') + extraPerOrder * tdMin('Add a line')))} more typical orders (3 minutes, plus 1 minute for each extra line, at the regular orders’ average of ${f2(1 + extraPerOrder)} lines) at no extra cost, or the packer’s hours could be cut.` },
    { h: 'Customer profitability and the whale curve' },
    { p: `The same thinking applies to customers. Lantern’s ten wholesale accounts pay list prices (Cove Hotels has a negotiated House Blend price) and cost $${f2(1.2)} a kg to deliver and a 5% commission. But some order little and often. A <g>customer profitability analysis</g> charges each account its <g>cost to serve</g>: $${CTS.perOrder} for each order processed, $${CTS.perDelivery} for each delivery drop and $${CTS.perVisit} for each sales visit.` },
    { table: {
      caption: 'Wholesale accounts by profit after cost to serve, 2030 actual (fictional)',
      head: ['Account', 'Kg', 'Contribution ($)', 'Cost to serve ($)', 'Profit ($)', 'Cumulative share of total profit'],
      align: ['l', 'r', 'r', 'r', 'r', 'r'],
      rows: rows.map((r) => [r.name, f0(r.kg), f2(r.contribution), f0(r.costToServe), m2(r.profit), `${pc(r.cumulativeShare)}%`]),
      foot: [['Total', f0(rows.reduce((s, r) => s + r.kg, 0)), f2(rows.reduce((s, r) => s + r.contribution, 0)), f0(rows.reduce((s, r) => s + r.costToServe, 0)), m2(W.total), '']],
      note: 'Contribution = revenue − variable production cost − delivery at $1.20 a kg − 5% commission.',
    } },
    { p: `Plotting the cumulative share against the accounts, from most to least profitable, gives a <g>whale curve</g>: it rises steeply, peaks above 100% and falls back. Lantern’s peaks at ${pc(W.peakShare)}% after the ${peakAt}th account: the two smallest accounts, ${W.losers.join(' and ')}, lose $${f2(-W.lossTotal)} between them. Cove Hotels alone earns ${pc(top.cumulativeShare)}% of the total. With ten accounts and modest losses, Lantern’s whale is a small one, but the shape is the warning: growth in small, frequently served accounts would make it larger.` },
    { h: 'Activity-based management' },
    { p: '<g>Activity-based management</g> uses activity costs to change how the work is done, not just to recost it. Farah and Ana proposed three changes for the second half of 2030: subscriptions to ship two bags every second month, halving the shipments without selling less coffee; the free-shipping threshold to be reviewed against the subsidy’s $2.17 a line; and a minimum order or fortnightly delivery for small wholesale accounts. For the roastery, Kwame schedules single origins less often in full batches where freshness allows.' },
    { callout: 'warn', title: 'What ABC does not tell you', html: `ABC costs are long-run averages, not the costs a decision would save. If Lantern stopped selling House Blend 250 g tomorrow it would not save $${f0(HBc[poolBatch.name] + HBc[poolProduct.name])} of Kwame’s salary and cupping; it would save the subscription courier costs and some packing time. Which costs change is the question of the next lesson. ABC is also costly to build and maintain, and its estimates are only as good as the drivers chosen.` },
  ],

  formulas: [
    { id: 'ab-rate', name: 'Activity rate and activity-based cost',
      tex: String.raw`r_a = \frac{C_a}{Q_a}, \qquad \text{ABC overhead}_j = \sum_a r_a\, q_{aj}`,
      where: [[String.raw`C_a`, 'Cost of activity pool a', '$'], [String.raw`Q_a`, 'Total quantity of its cost driver', 'driver units'], [String.raw`q_{aj}`, 'Driver quantity used by product, customer or order j', 'driver units'], [String.raw`r_a`, 'Activity rate', '$ per driver unit']],
      assumptions: 'Each pool’s cost varies in the long run with its driver; Q may be practical capacity, leaving some cost unassigned.' },
    { id: 'ab-td', name: 'Time-driven ABC',
      tex: String.raw`c = \frac{\text{Cost of capacity supplied}}{\text{Practical capacity (minutes)}}, \qquad \text{Rate}_a = c \times t_a`,
      where: [[String.raw`c`, 'Cost per minute of practical capacity', '$ a minute'], [String.raw`t_a`, 'Minutes one event of activity a takes', 'minutes']] },
    { id: 'ab-unused', name: 'Cost of unused capacity',
      tex: String.raw`\text{Unused} = c \times \Big(\text{Practical minutes} - \sum_a t_a\, n_a\Big)`,
      where: [[String.raw`c`, 'Cost per minute of practical capacity', '$ a minute'], [String.raw`t_a`, 'Minutes one event of activity a takes', 'minutes'], [String.raw`n_a`, 'Number of events of activity a', 'events']],
      note: 'Reported separately, not loaded onto products or customers.' },
    { id: 'ab-serve', name: 'Customer profit after cost to serve',
      tex: String.raw`\text{Profit}_i = \text{Contribution}_i - (n^{\text{orders}}_i r_o + n^{\text{drops}}_i r_d + n^{\text{visits}}_i r_v)`,
      where: [[String.raw`n^{\text{orders}}_i, n^{\text{drops}}_i, n^{\text{visits}}_i`, 'Orders, delivery drops and sales visits for customer i', 'count'], [String.raw`r_o, r_d, r_v`, 'Cost per order, per delivery drop and per sales visit', '$']] },
  ],

  examples: [
    { level: 'simple', title: 'Sourdough and wedding cakes', fictional: true,
      setup: `A bakery (fictional) has $${f0(bk.oven + bk.setup)} of overhead: $${f0(bk.oven)} of oven time and $${f0(bk.setup)} of set-ups (changing moulds, cleaning, decorating stations). Sourdough uses ${f0(bk.sour.ovenH)} oven hours in ${bk.sour.batches} batches; wedding cakes use ${f0(bk.cake.ovenH)} oven hours in ${bk.cake.batches} batches. It allocates all overhead on oven hours. Compare with ABC.`,
      steps: [
        `Traditional: $${f0(bk.oven + bk.setup)} ÷ ${f0(bk.sour.ovenH + bk.cake.ovenH)} oven hours = $${f2(bkTrad.rate)} an hour. Sourdough $${f0(bkTrad.byProduct.sour)}, cakes $${f0(bkTrad.byProduct.cake)}.`,
        `Activity rates: oven $${f0(bk.oven)} ÷ ${f0(bk.sour.ovenH + bk.cake.ovenH)} = $${f2(bkAbc.rates['Oven time'])} an hour; set-ups $${f0(bk.setup)} ÷ ${bk.sour.batches + bk.cake.batches} batches = $${f0(bkAbc.rates['Set-ups'])} a batch.`,
        `Sourdough: ${f0(bk.sour.ovenH)} × $${f2(bkAbc.rates['Oven time'])} + ${bk.sour.batches} × $${f0(bkAbc.rates['Set-ups'])} = $${f0(bkAbc.byProduct.sour.total)}.`,
        `Cakes: ${f0(bk.cake.ovenH)} × $${f2(bkAbc.rates['Oven time'])} + ${bk.cake.batches} × $${f0(bkAbc.rates['Set-ups'])} = $${f0(bkAbc.byProduct.cake.total)}.`,
      ],
      answer: `ABC moves $${f0(bkTrad.byProduct.sour - bkAbc.byProduct.sour.total)} of overhead from sourdough to cakes: sourdough $${f0(bkAbc.byProduct.sour.total)} instead of $${f0(bkTrad.byProduct.sour)}, cakes $${f0(bkAbc.byProduct.cake.total)} instead of $${f0(bkTrad.byProduct.cake)}. The total, $${f0(bk.oven + bk.setup)}, is unchanged.`,
      interpretation: 'Cakes cause three-quarters of the set-ups but use a quarter of the oven time, so the oven-hour rate undercharged them. If the bakery priced cakes on the old cost, it was selling them too cheaply and sourdough too dearly.' },
    { level: 'challenging', title: 'What does a gift order cost to pack?', fictional: true,
      setup: `Use Lantern’s packing bench: $${f0(SA.tdabc.capacityCost)} a year, ${f0(SA.tdabc.practicalMinutes)} practical minutes; ${tdMin('Pick and pack an order')} minutes to pick and pack an order, ${tdMin('Add a line')} minute for each line after the first, ${tdMin('Gift wrap')} minutes to gift wrap. A customer orders three bags, gift wrapped. What does packing the order cost, and what would conventional ABC, spreading the whole bench over the ${f0(T.usedMinutes)} minutes used, have charged?`,
      steps: [
        `Cost per practical minute: $${f0(SA.tdabc.capacityCost)} ÷ ${f0(SA.tdabc.practicalMinutes)} = $${f2(T.costPerMinute)} (more exactly $${T.costPerMinute.toFixed(4)}).`,
        `Minutes: ${tdMin('Pick and pack an order')} + 2 × ${tdMin('Add a line')} + ${tdMin('Gift wrap')} = ${tdMin('Pick and pack an order') + 2 * tdMin('Add a line') + tdMin('Gift wrap')} minutes.`,
        `Time-driven cost: ${tdMin('Pick and pack an order') + 2 * tdMin('Add a line') + tdMin('Gift wrap')} × $${T.costPerMinute.toFixed(4)} = $${f2(9 * T.costPerMinute)}.`,
        `Spreading the whole bench over the minutes used: $${f0(SA.tdabc.capacityCost)} ÷ ${f0(T.usedMinutes)} = $${(SA.tdabc.capacityCost / T.usedMinutes).toFixed(4)} a minute, so 9 minutes cost $${f2(9 * SA.tdabc.capacityCost / T.usedMinutes)}.`,
      ],
      answer: `$${f2(9 * T.costPerMinute)} by time-driven ABC; $${f2(9 * SA.tdabc.capacityCost / T.usedMinutes)} if idle time is loaded onto the orders.`,
      interpretation: `The difference is the bench’s idle time. Loading it onto orders makes each order look ${pc(SA.tdabc.capacityCost / T.assigned - 1, 0)}% dearer, and if the shop then raised prices or dropped orders, volumes would fall and the rate rise again. The $${f0(T.unusedCost)} of unused capacity belongs in a line of its own.` },
    { level: 'applied', title: 'A gym that takes a delivery every week', fictional: true,
      setup: `${wharf.name} buys ${f0(wharf.kg)} kg a year from Lantern, contributing $${f2(wharf.contribution)}. It placed ${wharfIn.orders} orders, took ${wharfIn.deliveries} deliveries and had ${wharfIn.visits} sales visits. ${linden.name} bought ${f0(linden.kg)} kg with ${lindenIn.orders} orders, ${lindenIn.deliveries} deliveries and ${lindenIn.visits} visits, contributing $${f2(linden.contribution)}. Cost to serve: $${CTS.perOrder} an order, $${CTS.perDelivery} a delivery, $${CTS.perVisit} a visit. Compare their profits, and test a proposal that the gym move to fortnightly orders and deliveries (${fort.orders} a year) with ${fort.visits} visits.`,
      steps: [
        `${wharf.name}: ${wharfIn.orders} × $${CTS.perOrder} + ${wharfIn.deliveries} × $${CTS.perDelivery} + ${wharfIn.visits} × $${CTS.perVisit} = $${f0(wharf.costToServe)}; profit $${f2(wharf.contribution)} − $${f0(wharf.costToServe)} = ${m2(wharf.profit)}.`,
        `${linden.name}: ${lindenIn.orders} × $${CTS.perOrder} + ${lindenIn.deliveries} × $${CTS.perDelivery} + ${lindenIn.visits} × $${CTS.perVisit} = $${f0(linden.costToServe)}; profit $${f2(linden.profit)}.`,
        `Fortnightly: ${fort.orders} × $${CTS.perOrder} + ${fort.deliveries} × $${CTS.perDelivery} + ${fort.visits} × $${CTS.perVisit} = $${f0(fortServe)}; profit $${f2(wharf.contribution)} − $${f0(fortServe)} = $${f2(wharf.contribution - fortServe)}, if the gym buys the same coffee.`,
      ],
      answer: `The gym loses $${f2(-wharf.profit)} as it is served now; on fortnightly deliveries it would earn about $${f2(wharf.contribution - fortServe)}. Linden Row, with a third as many orders and fewer than half as many deliveries for three times the coffee, earns $${f2(linden.profit)}.`,
      interpretation: 'A customer is unprofitable because of how it is served, not because it is small. Before dropping an account, change the terms: delivery frequency, minimum orders or a delivery charge. And check which of these costs would really disappear: the van runs past the gym on its route anyway.' },
  ],

  demo: [
    { widget: 'ab-skus', intro: 'Change the cost of the batch pool, the size of a single-origin batch and the cost of a subscription shipment, and watch the bags’ ABC margins move against the per-kg view.' },
    { widget: 'ab-tdabc', intro: 'Change the number of shop orders, lines per order and the practical share of the packer’s hours. See the cost per order and how much of the bench’s cost is unused capacity.' },
    { widget: 'ab-whale', intro: 'Change the cost of an order, a delivery drop and a sales visit, and watch which wholesale accounts fall below zero and how high the whale curve peaks.' },
  ],

  mistakes: [
    { title: 'Using a volume base for costs that are not caused by volume', html: 'Set-ups, sourcing, order handling and subscriptions do not rise with kilograms. Spreading them per kilogram or per dollar of revenue overcosts high-volume products and undercosts small, complex ones.' },
    { title: 'Treating ABC costs as avoidable', html: 'An activity cost is a long-run average. Dropping a product saves only the costs that actually go away, often far less than its ABC cost. Use relevant costs for the decision.' },
    { title: 'Loading idle time onto products', html: `Dividing a department’s whole cost by the time actually used charges customers for unused capacity. When volumes fall the rate rises, prices go up and volumes fall further. Use practical capacity and report the $${f0(T.unusedCost)} of unused capacity separately.` },
    { title: 'Thinking ABC changes total cost', html: 'ABC redistributes the same overhead. If one product’s cost rises, others fall by the same amount in total.' },
    { title: 'Judging customers by revenue', html: `${anchor.name} bought $${f0(anchor.revenue)} of coffee in 2030 and ${linden.name} $${f0(linden.revenue)}, yet Linden Row earned Lantern more: $${f2(linden.profit)} against $${f2(anchor.profit)}, because it needed half the orders, deliveries and visits. Profit after cost to serve, not revenue, ranks customers.` },
  ],

  application: [
    { p: `<b>Which bags to push.</b> Ana’s shop plan for late 2030 promotes the 1 kg bags and the subscription bundle of two bags every second month, rather than more single-bag House Blend subscriptions. On activity costs House Blend 250 g earns ${pc(HB.ratioAbc)}% of revenue after overhead against ${pc(H1.ratioAbc)}% for the 1 kg bag.` },
    { p: `<b>Wholesale terms.</b> Ana proposes that from 2031 the wholesale price list offer fortnightly delivery as standard for accounts under 100 kg a year, with weekly delivery at a charge. On 2030’s pattern that would turn ${wharf.name} from a loss into a profit if it accepted, and ${W.losers[1]}, which wants fresh coffee weekly for its café counter, would pay for the extra drops.` },
    { p: `<b>The bench.</b> With ${pc(1 - T.utilisation, 0)}% of the packer’s practical time unused, Farah’s options are to sell into it (wholesale 1 kg bags could be packed there in quiet weeks rather than by the roastery staff) or to cut the packer’s hours. Either is better than letting idle time inflate the cost of every shop order.` },
    { p: `<b>Keeping it up to date.</b> Farah refreshes the driver counts each quarter from the shop’s order system and the roast log, and revisits the pool costs once a year with the budget. Time-driven ABC makes that cheap: when the shop added gift wrapping, it needed only one new estimate, ${SA.tdabc.activities[3].minutesPerEvent} minutes a wrap, not a new staff survey. A system that is not maintained drifts back into the averages it replaced.` },
    { case: 'ABC says what each product and customer costs on average over a year. Whether to drop Sumatra, accept a private-label order or make decaf rather than buy it depends on which costs would change. That is the next lesson, “Relevant costs for decisions”.' },
  ],

  summary: [
    'A single volume-based rate assumes all overhead varies with volume. Batch, product and customer costs do not, so the rate overcosts high-volume, simple products and undercosts low-volume, complex ones.',
    'The cost hierarchy sorts costs into unit, batch, product-sustaining, customer-sustaining and facility-sustaining levels.',
    `ABC: identify activities, pool their costs, choose a cost driver, compute activity rates and assign them by use. Lantern’s House Blend 250 g falls from ${pc(HB.ratioTraditional)}% to ${pc(HB.ratioAbc)}% of revenue after overhead.`,
    `Time-driven ABC needs a cost per minute of practical capacity and the minutes each activity takes. The packing bench’s unused capacity cost $${f0(T.unusedCost)}, reported separately.`,
    `Customer profitability charges each account its cost to serve. Lantern’s whale curve peaks at ${pc(W.peakShare)}%: two small accounts lose money.`,
    'Activity-based management changes the work: delivery terms, bundles, batch schedules. ABC costs are averages, not the costs a decision saves.',
  ],

  glossary: [
    { term: 'Activity-based costing', def: 'A costing method that assigns overhead to activities and then to products, customers or orders in proportion to their use of each activity’s cost driver.' },
    { term: 'Activity cost pool', def: 'The overhead of one activity, gathered so that it can be assigned with a single cost driver.' },
    { term: 'Cost driver', def: 'The measure of activity that causes a cost and is used to assign it, such as batches roasted or order lines picked.' },
    { term: 'Cost hierarchy', def: 'A classification of costs by the level at which they are caused: unit, batch, product-sustaining, customer-sustaining and facility-sustaining.' },
    { term: 'Time-driven activity-based costing', def: 'A simplified ABC that assigns a department’s cost using two estimates: the cost per minute of its practical capacity and the minutes each activity takes.' },
    { term: 'Practical capacity', def: 'The output or working time a resource can deliver after normal breaks, maintenance and downtime, below its theoretical maximum.' },
    { term: 'Cost of unused capacity', def: 'The cost of capacity supplied but not used by any activity, reported separately instead of being loaded onto products or customers.' },
    { term: 'Customer profitability analysis', def: 'Measuring the profit each customer earns after the costs of serving it, such as order handling, deliveries and sales visits.' },
    { term: 'Cost to serve', def: 'The costs caused by serving a particular customer, beyond the cost of the products it buys.' },
    { term: 'Whale curve', def: 'A chart of cumulative profit against customers or products ranked from most to least profitable; it peaks above 100% when some lose money.' },
    { term: 'Activity-based management', def: 'Using activity cost information to change processes, prices, terms or product designs so that activities cost less or earn more.' },
  ],

  references: [
    { text: 'Cooper, R. and Kaplan, R. S. (1988). Measure costs right: make the right decisions. <i>Harvard Business Review</i>, September 1988.', url: 'https://hbr.org/1988/09/measure-costs-right-make-the-right-decisions', checked: '2026-12-22' },
    { text: 'Johnson, H. T. and Kaplan, R. S. (1987). <i>Relevance Lost: The Rise and Fall of Management Accounting</i>. Boston: Harvard Business School Press. Bibliographic record of D. G. Allen’s review, <i>Business History Review</i> 62(1), 1988, 176–178.', url: 'https://econpapers.repec.org/RePEc:cup:buhirw:v:62:y:1988:i:01:p:176-178_05', checked: '2026-12-22' },
    { text: 'Kaplan, R. S. and Anderson, S. R. (2004). Time-driven activity-based costing. <i>Harvard Business Review</i>, November 2004.', url: 'https://hbr.org/2004/11/time-driven-activity-based-costing', checked: '2026-12-22' },
    { text: 'Kaplan, R. S. and Anderson, S. R. (2005). Rethinking activity-based costing. Harvard Business School <i>Working Knowledge</i>, 24 January 2005.', url: 'https://www.library.hbs.edu/working-knowledge/rethinking-activity-based-costing', checked: '2026-12-22' },
    { text: 'Franklin, M., Graybeal, P. and Cooper, D. (2019). <i>Principles of Accounting, Volume 2: Managerial Accounting</i>, section 6.3, “Calculate Activity-Based Product Costs”. OpenStax.', url: 'https://openstax.org/books/principles-managerial-accounting/pages/6-3-calculate-activity-based-product-costs', checked: '2026-12-22' },
  ],

  checks: [
    // the shop and the pools
    { what: 'FOH rate', value: 63_000 / 5_000, shown: 12.60 }, { what: 'HB 250 price', value: 15, shown: 15.00 },
    { what: 'HB trad ratio', value: (20_601.05 - (500 * 12.6 + 30_000 * 57_552 / 249_480)) / 30_000 * 100, shown: 24.6, tol: 0.05 },
    { what: 'HB ABC ratio', value: (20_601.05 - 17_161.26) / 30_000 * 100, shown: 11.5, tol: 0.05 },
    { what: 'Full batch', value: 15 * 0.84, shown: 12.6, tol: 0.05 }, { what: 'Half batch', value: 15 * 0.84 / 2, shown: 6.3, tol: 0.05 },
    { what: 'Head roaster batch share', value: (38_000 - 2_000) / 45_000 * 100, shown: 80 }, { what: 'Sourcing share', value: 9_000 / 45_000 * 100, shown: 20 },
    { what: 'FOH total', value: 45_000 + 7_000 + 2_500 + 3_600 + 1_400 + 1_500 + 2_000, shown: 63_000 },
    { what: 'Fulfilment pool', value: 1_320 * 8.6 + 28_000 + 3_500 * 5.2, shown: 57_552 },
    { what: 'HB kg', value: 500 + 150 + 150 + 100 + 1_300, shown: 2_200 }, { what: 'CO kg', value: 200 + 250, shown: 450 },
    { what: 'HB batches', value: 2_200 / 12.6, shown: 174.6, tol: 0.05 }, { what: 'CO batches', value: 450 / 6.3, shown: 71.4, tol: 0.05 },
    { what: 'Machine pool', value: 7_000 + 2_500 + 3_600 + 1_400 + 1_500, shown: 16_000 },
    { what: 'Machine kg', value: 5_000, shown: 5_000 }, { what: 'Machine rate', value: 16_000 / 5_000, shown: 3.20 },
    { what: 'Batch pool', value: 0.8 * 45_000 + 2_000, shown: 38_000 },
    { what: 'Batches total', value: (2_200 + 1_700) / 12.6 + (450 + 400 + 250) / 6.3, shown: 484.1, tol: 0.05 },
    { what: 'Batch rate', value: 38_000 / ((2_200 + 1_700) / 12.6 + (450 + 400 + 250) / 6.3), shown: 78.49, tol: 0.005 },
    { what: 'Product pool', value: 0.2 * 45_000, shown: 9_000 }, { what: 'Products', value: 5, shown: 5 }, { what: 'Product rate', value: 9_000 / 5, shown: 1_800 },
    { what: 'Subs pool', value: 1_320 * (0.6 + 2.8 + 5.2), shown: 11_352 }, { what: 'Subs', value: 1_080 + 240, shown: 1_320 }, { what: 'Subs rate', value: 0.6 + 2.8 + 5.2, shown: 8.60 },
    { what: 'Lines pool', value: 28_000, shown: 28_000 }, { what: 'Lines', value: 9_000 * 1.6 - 1_320, shown: 13_080 }, { what: 'Line rate', value: 28_000 / 13_080, shown: 2.14, tol: 0.005 },
    { what: 'Free pool', value: 3_500 * 5.2, shown: 18_200 }, { what: 'Free lines', value: 8_400, shown: 8_400 }, { what: 'Free rate', value: 18_200 / 8_400, shown: 2.17, tol: 0.005 },
    { what: 'Pool total', value: 16_000 + 38_000 + 9_000 + 11_352 + 28_000 + 18_200, shown: 120_552 },
    { what: 'Admin', value: 0.6, shown: 0.60 }, { what: 'Pick pack', value: 2.8, shown: 2.80 }, { what: 'Courier', value: 5.2, shown: 5.20 },
    { what: 'Free orders', value: 3_500, shown: 3_500 }, { what: 'Free over', value: 35, shown: 35 },
    // HB 250 g
    { what: 'HB trad FOH', value: 500 * 12.6, shown: 6_300.00 },
    { what: 'Fulfil %', value: 57_552 / 249_480 * 100, shown: 23.07, tol: 0.005 },
    { what: 'HB revenue', value: 500 / 0.25 * 15, shown: 30_000 }, { what: 'Shop revenue', value: 249_480, shown: 249_480 },
    { what: 'HB trad fulfil', value: 30_000 * 57_552 / 249_480, shown: 6_920.63 },
    { what: 'HB trad total', value: 500 * 12.6 + 30_000 * 57_552 / 249_480, shown: 13_220.63 },
    { what: 'HB machine', value: 500 * 3.2, shown: 1_600.00 },
    { what: 'HB batches used', value: 500 / 12.6, shown: 39.7, tol: 0.05 },
    { what: 'HB batch cost', value: 500 / 12.6 * 38_000 / ((2_200 + 1_700) / 12.6 + 1_100 / 6.3), shown: 3_114.75 },
    { what: 'HB product cost', value: 1_800 * 500 / 2_200, shown: 409.09 },
    { what: 'HB subs cost', value: 1_080 * 8.6, shown: 9_288.00 }, { what: 'HB subs', value: 1_080, shown: 1_080 },
    { what: 'HB lines', value: 920, shown: 920 }, { what: 'HB line cost', value: 920 * 28_000 / 13_080, shown: 1_969.42 },
    { what: 'HB free lines', value: 360, shown: 360 }, { what: 'HB free cost', value: 360 * 18_200 / 8_400, shown: 780.00 },
    { what: 'HB ABC total', value: 1_600 + 3_114.754 + 409.091 + 9_288 + 1_969.419 + 780, shown: 17_161.26 },
    { what: 'HB contribution', value: 30_000 - 500 * D.cards['HB-250g'].variable, shown: 20_601.05 },
    { what: 'HB margin trad', value: 20_601.05 - 13_220.635, shown: 7_380.42, tol: 0.01 },
    { what: 'HB margin ABC', value: 20_601.05 - 17_161.264, shown: 3_439.79 },
    { what: 'HB subs 0dp', value: 9_288, shown: 9_288 },
    { what: 'H1 trad', value: (5_116.815 - (150 * 12.6 + 7_350 * 57_552 / 249_480)) / 7_350 * 100, shown: 20.8, tol: 0.05 },
    { what: 'CO trad', value: (10_404.8 - (200 * 12.6 + 14_400 * 57_552 / 249_480)) / 14_400 * 100, shown: 31.7, tol: 0.05 },
    { what: 'CO ABC', value: (10_404.8 - 6_298.5005) / 14_400 * 100, shown: 28.5, tol: 0.05 },
    // SKU table (selected restatements)
    ...Object.entries(A.skus).flatMap(([k, s]) => [
      { what: `${k} revenue`, value: s.kg / (k.endsWith('250g') ? 0.25 : 1) * PR.shop[k.split('-')[0]][k.split('-')[1]], shown: Math.round(s.revenue) },
      { what: `${k} trad`, value: s.kg * 12.6 + s.revenue * 57_552 / 249_480, shown: Math.round(s.traditional), tol: 0.5 },
      { what: `${k} contribution`, value: s.revenue - s.kg * D.cards[k].variable, shown: Math.round(s.contribution), tol: 0.5 },
    ]),
    // every bag's ABC overhead and margins, rebuilt from its kg, kg per batch, product kg, shipments, lines and free lines
    ...[['HB-250g', 500, 12.6, 2_200, 1_080, 920, 360, 17_161, 11.5, 24.6], ['HB-1kg', 150, 12.6, 2_200, 0, 140, 140, 2_140, 40.5, 20.8], ['ER-250g', 200, 12.6, 1_700, 240, 560, 260, 5_924, 26.9, 29.6], ['ER-1kg', 100, 12.6, 1_700, 0, 95, 95, 1_458, 43.6, 24.4],
      ['CO-250g', 200, 6.3, 450, 0, 640, 460, 6_299, 28.5, 31.7], ['ET-250g', 200, 6.3, 400, 0, 600, 450, 6_291, 34.1, 34.0], ['SU-250g', 150, 6.3, 250, 0, 450, 320, 5_085, 26.9, 31.9]].flatMap(([k, kg, perBatch, productKg, subs, lines, free, abcShown, abcPct, tradPct]) => {
      const [p, f] = k.split('-'), revenue = kg / (f === '250g' ? 0.25 : 1) * PR.shop[p][f], cm = revenue - kg * D.cards[k].variable;
      const abc = kg * 3.2 + kg / perBatch * 38_000 / (3_900 / 12.6 + 1_100 / 6.3) + 1_800 * kg / productKg + subs * 8.6 + lines * 28_000 / 13_080 + free * 18_200 / 8_400;
      return [{ what: `${k} ABC overhead`, value: abc, shown: abcShown, tol: 0.5 }, { what: `${k} ABC margin %`, value: (cm - abc) / revenue * 100, shown: abcPct, tol: 0.05 },
        { what: `${k} per-kg margin %`, value: (cm - kg * 12.6 - revenue * 57_552 / 249_480) / revenue * 100, shown: tradPct, tol: 0.05 }];
    }),
    { what: 'HB ABC 0dp', value: 1_600 + 3_114.754 + 409.091 + 9_288 + 1_969.419 + 780, shown: 17_161, tol: 0.5 },
    // TDABC
    { what: 'Bench cost', value: 24_000, shown: 24_000 }, { what: 'Bench hours', value: 62_400 / 0.8 / 60, shown: 1_300 },
    { what: 'Practical minutes', value: 1_300 * 60 * 0.8, shown: 62_400 }, { what: 'Cost per minute', value: 24_000 / 62_400, shown: 0.38, tol: 0.005 },
    { what: 'Pick rate', value: 3 * 24_000 / 62_400, shown: 1.15, tol: 0.005 }, { what: 'Line rate td', value: 24_000 / 62_400, shown: 0.38, tol: 0.005 },
    { what: 'Sub rate td', value: 2.5 * 24_000 / 62_400, shown: 0.96, tol: 0.005 }, { what: 'Wrap rate', value: 4 * 24_000 / 62_400, shown: 1.54, tol: 0.005 },
    { what: 'All orders', value: 14_400 / 1.6, shown: 9_000 }, { what: 'Regular orders', value: 9_000 - 1_080 - 240, shown: 7_680 }, { what: 'Regular lines per order', value: (9_000 * 1.6 - 1_320) / (9_000 - 1_320), shown: 1.70, tol: 0.005 },
    { what: 'Pick minutes', value: 7_680 * 3, shown: 23_040 }, { what: 'Line minutes', value: 13_080 - 7_680, shown: 5_400 },
    { what: 'Sub minutes', value: 1_320 * 2.5, shown: 3_300 }, { what: 'Wrap minutes', value: 600 * 4, shown: 2_400 },
    { what: 'Pick cost', value: 23_040 * 24_000 / 62_400, shown: 8_861.54 }, { what: 'Line cost', value: 5_400 * 24_000 / 62_400, shown: 2_076.92 },
    { what: 'Sub cost', value: 3_300 * 24_000 / 62_400, shown: 1_269.23 }, { what: 'Wrap cost', value: 2_400 * 24_000 / 62_400, shown: 923.08 },
    { what: 'Used minutes', value: 23_040 + 5_400 + 3_300 + 2_400, shown: 34_140 }, { what: 'Assigned', value: 34_140 * 24_000 / 62_400, shown: 13_130.77 },
    { what: 'Unused minutes', value: 62_400 - 34_140, shown: 28_260 }, { what: 'Unused cost', value: 28_260 * 24_000 / 62_400, shown: 10_869.23 },
    { what: 'Unused cost 0dp', value: 28_260 * 24_000 / 62_400, shown: 10_869, tol: 0.5 },
    { what: 'Utilisation', value: 34_140 / 62_400 * 100, shown: 54.7, tol: 0.05 },
    { what: 'Unused share', value: (1 - 34_140 / 62_400) * 100, shown: 45, tol: 0.5 },
    { what: 'Overcharge', value: (62_400 / 34_140 - 1) * 100, shown: 83, tol: 0.5 },
    { what: 'Extra orders', value: 28_260 / (3 + 5_400 / 7_680), shown: 7_631, tol: 0.5 },
    { what: 'Gift order minutes', value: 3 + 2 * 1 + 4, shown: 9 },
    { what: 'Gift order td', value: 9 * 24_000 / 62_400, shown: 3.46, tol: 0.005 },
    { what: 'Cpm 4dp', value: 24_000 / 62_400, shown: 0.3846, tol: 0.00005 },
    { what: 'Full cpm', value: 24_000 / 34_140, shown: 0.7030, tol: 0.00005 },
    { what: 'Gift order full', value: 9 * 24_000 / 34_140, shown: 6.33, tol: 0.005 },
    // whale
    { what: 'Delivery per kg', value: 1.2, shown: 1.20 },
    { what: 'Whale total', value: 8_309.62 + 4_080.185 + 3_114.332 + 2_939.04 + 2_346.662 + 2_245.29 + 1_914.705 + 1_837.212 - 57.597 - 166.699, shown: 26_562.75 },
    { what: 'Peak share', value: 26_787.046 / 26_562.75 * 100, shown: 100.8, tol: 0.05 },
    { what: 'Losses', value: 57.597 + 166.699, shown: 224.30 },
    { what: 'Cove share', value: 8_309.62 / 26_562.75 * 100, shown: 31.3, tol: 0.05 },
    { what: 'Peak rank', value: 8, shown: peakAt },
    { what: 'Cove serve', value: 26 * 6 + 52 * 8 + 8 * 40, shown: 892 },
    { what: 'Wharf serve', value: 36 * 6 + 52 * 8 + 12 * 40, shown: 1_112 },
    { what: 'Wharf profit', value: 1_054.403 - 1_112, shown: -57.60 },
    { what: 'Wharf contribution', value: 30 * (30 - 14.8879 - 1.2) + 20 * (36 - 16.066 - 1.2) + 20 * (38 - 17.732 - 1.2) - 0.05 * (30 * 30 + 20 * 36 + 20 * 38), shown: 1_054.40 },
    { what: 'Linden serve', value: 12 * 6 + 24 * 8 + 3 * 40, shown: 384 },
    { what: 'Linden profit', value: 2_730.662 - 384, shown: 2_346.66 },
    { what: 'Linden contribution', value: 220 * (30 - 14.8879 - 1.2) - 0.05 * 220 * 30, shown: 2_730.66 },
    { what: 'Fortnightly serve', value: 26 * 6 + 26 * 8 + 4 * 40, shown: 524 },
    { what: 'Fortnightly profit', value: 1_054.403 - 524, shown: 530.40 },
    { what: 'Wharf kg', value: 30 + 20 + 20, shown: 70 }, { what: 'Linden kg', value: 220, shown: 220 },
    { what: 'Whale kg', value: 800 + 300 + 260 + 280 + 220 + 230 + 210 + 180 + 70 + 50, shown: 2_600 },
    // bakery
    { what: 'Bakery overhead', value: 36_000 + 24_000, shown: 60_000 }, { what: 'Bakery trad rate', value: 60_000 / 12_000, shown: 5.00 },
    { what: 'Sour trad', value: 9_000 * 5, shown: 45_000 }, { what: 'Cake trad', value: 3_000 * 5, shown: 15_000 },
    { what: 'Oven rate', value: 36_000 / 12_000, shown: 3.00 }, { what: 'Set-up rate', value: 24_000 / 400, shown: 60 },
    { what: 'Sour ABC', value: 9_000 * 3 + 100 * 60, shown: 33_000 }, { what: 'Cake ABC', value: 3_000 * 3 + 300 * 60, shown: 27_000 },
    { what: 'Shift', value: 45_000 - 33_000, shown: 12_000 },
    { what: 'Free subsidy rate', value: 18_200 / 8_400, shown: 2.17, tol: 0.005 },
    { what: 'Saved HB batch+product', value: 3_114.754 + 409.091, shown: 3_524, tol: 0.5 },
    { what: 'Anchor revenue', value: 140 * 30 + 70 * 29 + 20 * 40, shown: 7_030 }, { what: 'Linden revenue', value: 220 * 30, shown: 6_600 },
    { what: 'Anchor profit', value: 140 * (30 - 14.8879 - 1.2) + 70 * (29 - (1.19 * (0.7 * 8.2 + 0.3 * 11.8) + 0.4 + 0.06 * 31) - 1.2) + 20 * (40 - 18.684 - 1.2) - 0.05 * 7_030 - (24 * 6 + 48 * 8 + 6 * 40), shown: 2_245.29 },
    { what: 'H1 ABC ratio', value: (5_116.815 - 2_140.181) / 7_350 * 100, shown: 40.5, tol: 0.05 },
  ],
};
