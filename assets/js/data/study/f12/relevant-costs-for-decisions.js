// relevant-costs-for-decisions.js — F12 · Relevant costs for decisions. Content only; exercises are in
// relevant-costs-for-decisions.ex.js. Figures from case.js: KITCHEN_2030 (pastries), SPECIAL_ORDER, DECAF, DROP_LINE,
// Q4_PACKING, ROASTERY, WHOLESALE_TERMS, PRICES_2030, KILNWORTH_2030, FORMATS, STANDARDS, GREEN, ACTUAL_2030 (Cove's
// regular price) and DERIVED (kitchen, specialOrder, decaf, dropSumatra, q4Packing, cards), computed with core/managerial.js. No new case facts: the Q4
// version of Cove's order combines SPECIAL_ORDER with Q4_PACKING's plan. The stationery maker in the simple example
// is fictional and lives only here.
import { KITCHEN_2030 as K, SPECIAL_ORDER as SO, DECAF, DROP_LINE as DL, Q4_PACKING as QP, ROASTERY, WHOLESALE_TERMS as WT, PRICES_2030 as PR, KILNWORTH_2030 as KW, FORMATS, STANDARDS, GREEN, BUDGET_2030 as BU, ACTUAL_2030 as AC, DERIVED as D } from './case.js?v=51';
import * as M from '../../../core/managerial.js?v=51';

const f0 = (x) => Math.round(x).toLocaleString('en-US');
const f2 = (x) => x.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const m2 = (x) => `${x < 0 ? '−' : ''}$${f2(Math.abs(x))}`;
const pc = (x, d = 0) => `${(x * 100).toFixed(d)}`;

const P = K.pastries, KD = D.kitchen;
const S = D.specialOrder, hb1 = D.cards['HB-1kg'];
const soVar = hb1.variable + SO.extraBagPerKg + WT.deliveryPerKg;
const coveCm = AC.cove.price * (1 - WT.commission) - hb1.variable - WT.deliveryPerKg;  // Cove's regular House Blend, a kg
const DC = D.decaf, hoursDecaf = STANDARDS.roastingHours + FORMATS['250g'].packingHours;
const SU = D.dropSumatra, suLines = BU.lines.filter((l) => l.product === 'SU');
const suShopRev = suLines.filter((l) => l.channel === 'shop').reduce((s, l) => s + l.kg * PR.shop.SU['250g'] / FORMATS['250g'].kg, 0);
const suTraffic = SU.decision.lostContribution - SU.contribution;
const Q = D.q4Packing, plan = Q.plan;
const items = Q.items, byName = (n) => items.find((i) => i.name === n);
const gift = byName('Gift box');
const demandHours = items.reduce((s, i) => s + i.use * i.maxDemand, 0);
// ranking by contribution per unit instead of per hour (the trap): gift boxes first fill every hour
const giftFirstUnits = Math.min(gift.maxDemand, QP.hours / gift.use);
const giftFirst = giftFirstUnits * gift.cm;
const giftPlan = plan.plan.find((p) => p.name === 'Gift box');
const assemblyHours = gift.use - 3 * FORMATS['250g'].packingHours * FORMATS['250g'].kg;
const partBox = (giftPlan.units - Math.floor(giftPlan.units)) * gift.cm;
const firstFour = plan.plan.filter((p) => p.name !== 'Gift box').reduce((s, p) => s + p.used, 0);
// Cove's order packed in Q4: 30 packing hours taken from gift boxes
const coveHours = SO.kg * FORMATS['1kg'].packingHours;
const displaced = coveHours * gift.cm / gift.use;
const soQ4 = M.specialOrder({ units: SO.kg, price: SO.price, variable: soVar, incrementalFixed: SO.artwork, displacedContribution: displaced });
// stationery maker (fictional)
const st = { units: 10_000, variable: 1.80, allocated: 1.20, avoidable: 4_000, buy: 2.50, rent: 5_000 };
const stA = M.makeOrBuy({ make: { variable: st.variable, avoidableFixed: st.avoidable }, buyPrice: st.buy, units: st.units });
const stB = M.makeOrBuy({ make: { variable: st.variable, avoidableFixed: st.avoidable }, buyPrice: st.buy, units: st.units, opportunityCost: st.rent });

export default {
  slug: 'relevant-costs-for-decisions',
  title: 'Relevant costs for decisions',
  blurb: 'Decide what Lantern should make, buy, accept, drop and pack by asking which future costs and revenues change: sunk, opportunity, avoidable and unavoidable costs; make or buy, special orders, keeping or dropping a product, a scarce resource, and the factors no figure captures.',
  status: 'reviewed',
  objectives: [
    'Identify the relevant costs and revenues of a decision, separating sunk costs, unavoidable fixed costs and allocations from costs that change, and including opportunity costs.',
    'Decide whether to make or buy, with and without an opportunity cost for the capacity used.',
    'Evaluate a special order with spare capacity and when it displaces other work, and find its minimum price.',
    'Evaluate whether to keep or drop a product line from avoidable costs and effects on other sales.',
    'Determine the best product mix under one scarce resource by contribution per unit of that resource.',
    'Explain the qualitative factors and behavioural traps that figures alone miss.',
  ],
  prerequisites: [
    { lesson: 'f12/cost-behaviour', why: 'Relevant-cost analysis starts from variable costs and contribution margins.' },
    { lesson: 'f12/activity-based-costing', why: 'ABC costs are long-run averages; this lesson asks which of them a decision would actually change.' },
    { lesson: 'f00/decision-principles', why: 'Sunk costs and the sunk cost fallacy were introduced there.' },
  ],
  case: 'lantern',

  concept: [
    { case: `2030 brings Ana Lim a string of decisions. Should the second kitchen keep baking the cafés’ pastries or buy them from Larder Lane Bakery? Should the roastery start roasting decaf instead of buying it from Kilnworth? ${SO.customer} want ${f0(SO.kg)} kg of House Blend under their own label at $${f2(SO.price)} a kg, below Lantern’s full cost. Sumatra shows a loss on the product-line report. And in the gift season, the roastery’s packing bench cannot pack everything the shop could sell. (Lantern, its people and its figures are fictional.)` },
    { p: 'Each question has the same shape: two or more alternatives, and the need to know how Lantern’s profit differs between them. The costs that matter are <g>relevant costs</g>: future costs that differ between the alternatives. Revenue is the same: relevant if it differs. Everything else, however large, cancels out. Comparing only what differs is differential (or incremental) analysis, the same idea as the <g>incremental cash flow</g> of a capital project in F05, applied to decisions whose effects fall within a year or so.' },
    { p: 'Three kinds of cost need care.' },
    { list: [
      `<b>Sunk costs</b> are already spent and cannot be changed by any choice: Lantern’s roaster cost $${f0(ROASTERY.cost)} in December 2029 whether or not it ever roasts decaf. A <g>sunk cost</g> is never relevant; letting it sway a decision is the <g>sunk cost fallacy</g>.`,
      '<b>Opportunity costs</b> are relevant even though no money changes hands. If the kitchen’s ovens could earn contribution on another job, using them for pastries gives that up: an <g>opportunity cost</g> of baking.',
      '<b>Fixed costs</b> are relevant only if the decision changes them. An <g>avoidable cost</g> disappears if an alternative is chosen; an <g>unavoidable cost</g> continues either way. Fixed overhead spread over products by an accounting rule, <g>allocated overhead</g>, is usually unavoidable.',
    ] },
    { callout: 'key', title: 'Two questions for every cost', html: 'Will it happen in the future? Will it differ between the alternatives? Only a cost that passes both tests is relevant.' },
  ],

  theory: [
    { h: 'A method' },
    { ol: [
      'State the alternatives, including doing nothing.',
      'For each, list the future revenues and costs that differ. Leave out sunk costs and costs that are the same either way, whatever the cost report calls them.',
      'Add opportunity costs: what the resources used would otherwise earn.',
      'Compare the totals, or compute the difference directly.',
      'Weigh the qualitative factors, then decide.',
    ] },
    { p: 'Time matters. Over a quarter or a year, rent, equipment and salaried staff are fixed, and most decisions leave them unchanged. Over several years almost every cost can change: a business that keeps dropping products will in time need less space, and one that keeps taking special orders will in time need more capacity. The activity costs of the last lesson describe that longer run. A relevant-cost analysis asks a narrower question, what changes because of this decision now, and a business needs both: the short-run answer for the choice in front of it, the long-run costs to see where its capacity and its prices should go.' },
    { h: 'Make or buy: the cafés’ pastries' },
    { p: `The cafés sell ${f0(P.perYear)} pastries a year, ${f0(KD.quarterPastries)} a quarter. The second kitchen bakes them at a variable cost of $${f2(P.variable)} each; the kitchen’s cost report adds $${f2(P.allocatedFixed)} of allocated fixed overhead, a full cost of $${f2(KD.fullCostPerPastry)}. Larder Lane Bakery offers them at $${f2(P.larderLane)}. On full cost, buying looks $${f2(KD.fullCostPerPastry - P.larderLane)} cheaper a pastry. But the kitchen’s rent, ovens and supervision stay whether or not it bakes pastries, so the $${f2(P.allocatedFixed)} is not relevant. Making avoids the bakery’s price and costs only the ingredients and the bakers’ variable time.` },
    { p: `In the fourth quarter something changes. The kitchen’s wholesale bakery business (F05’s second kitchen) has a holiday order worth $${f0(P.q4HolidayOrder.revenue)} that needs the same ovens and bakers, with variable costs of ${pc(P.q4HolidayOrder.variableShare)}% of revenue. Baking pastries in Q4 would mean refusing it, giving up $${f0(P.q4HolidayOrder.revenue)} × ${pc(1 - P.q4HolidayOrder.variableShare)}% = $${f0(KD.q4Opportunity)} of contribution. That is the opportunity cost of making.` },
    { table: {
      caption: 'Pastries: make or buy, one quarter (13,000 pastries; fictional)',
      head: ['', 'Q1–Q3: make ($)', 'Q1–Q3: buy ($)', 'Q4: make ($)', 'Q4: buy ($)'],
      align: ['l', 'r', 'r', 'r', 'r'],
      rows: [
        ['Variable cost of baking at $0.62', f0(KD.q1to3.make), '', f0(KD.q4.make - KD.q4Opportunity), ''],
        ['Larder Lane at $1.05', '', f0(KD.q1to3.buy), '', f0(KD.q4.buy)],
        ['Contribution given up on the holiday order', '', '', f0(KD.q4Opportunity), ''],
      ],
      foot: [['Relevant cost', f0(KD.q1to3.make), f0(KD.q1to3.buy), f0(KD.q4.make), f0(KD.q4.buy)]],
    } },
    { p: `Make in the first three quarters, saving $${f0(KD.q1to3.advantage)} a quarter; buy in the fourth, saving $${f0(-KD.q4.advantage)}. In Q4 the most Lantern should pay Larder Lane is $${f2(KD.q4.maxBuyPrice)} a pastry, against $${f2(KD.q1to3.maxBuyPrice)} the rest of the year: the value of the kitchen’s capacity depends on what else it could do.` },
    { p: `The same logic gives a test for any supplier quote: buying is worth it only if the price is below the costs that would really end, plus whatever the freed capacity could earn. A quote that beats the full cost but not the relevant cost would make Lantern’s profit smaller, and the overhead the pastries “carried” would simply move to the catering jobs and the bakery orders that remain.` },
    { h: 'Special orders: Cove Hotels’ private label' },
    { p: `A <g>special order</g> is a one-off order outside normal sales, often at a lower price. ${SO.customer} offered $${f2(SO.price)} a kg for ${f0(SO.kg)} kg of House Blend in 1 kg bags under their own label. On a job cost sheet it loses money (“Job and process costing” put its full cost at about $28.79 a kg). The relevant question is what accepting would change. The roastery planned ${f0(D.budget.kg)} kg for 2030 against ${f0(ROASTERY.practicalKg)} kg of practical capacity, so the order needs no extra fixed overhead and displaces no other production. One assumption needs checking: Cove already buys House Blend from Lantern at $${f2(AC.cove.price)} a kg. If the private label replaced those purchases instead of adding to them, the contribution lost on them, $${f2(coveCm)} a kg, would be a cost of the order. The table assumes that all ${f0(SO.kg)} kg are extra.` },
    { table: {
      caption: `${SO.customer}’ order with spare capacity (fictional; 2030 standard costs)`,
      head: ['', 'Per kg ($)', 'Total ($)'],
      align: ['l', 'r', 'r'],
      rows: [
        ['Revenue', f2(SO.price), f2(S.revenue)],
        ['House Blend 1 kg variable cost (green, bag, labour, variable overhead)', f2(hb1.variable), f2(SO.kg * hb1.variable)],
        ['Extra for the private-label bags', f2(SO.extraBagPerKg), f2(SO.kg * SO.extraBagPerKg)],
        ['Delivery', f2(WT.deliveryPerKg), f2(SO.kg * WT.deliveryPerKg)],
        ['Artwork and printing plates (once)', '', f2(SO.artwork)],
      ],
      foot: [['Gain from accepting', '', f2(S.gain)]],
      note: `Ana negotiated the order herself, so no sales commission is due. Fixed overhead of $${f2(D.foh.rate)} a kg is spent whether or not the order is roasted.`,
    } },
    { p: `Accepting adds $${f0(S.gain)}. The minimum price that covers the order’s relevant costs is $${f2(soVar)} + $${f0(SO.artwork)} ÷ ${f0(SO.kg)} = $${f2(S.minimumPrice)} a kg; anything above it adds profit while capacity is spare. That is a floor for this order, not a price list: if regular wholesale customers paying $${f2(PR.wholesale.HB)} heard of it, the order could cost far more than it earns. A private label helps here, since Cove’s bags will not carry Lantern’s name.` },
    { p: `<b>What changes at full capacity.</b> The ${f0(ROASTERY.practicalKg - D.budget.kg)} kg of spare roasting capacity makes the order easy to fit. The packing bench is different: in the gift season every hour is already taken. If Cove wanted the order packed in Q4, its ${f0(coveHours)} packing hours would come from gift boxes, giving up $${f2(displaced)} of contribution. The gain would fall to $${f2(soQ4.gain)} and the minimum price would rise to $${f2(soQ4.minimumPrice)} a kg (the challenging example works through it). The rule does not change; the opportunity cost does.` },
    { h: 'Keep or drop: Sumatra' },
    { p: `Lantern’s product-line report for 2030 charges each coffee its fixed overhead at $${f2(D.foh.rate)} a kg and shop and office costs at ${pc(DL.commonRate)}% of revenue. Sumatra Mandheling comes out at a loss:` },
    { table: {
      caption: 'Sumatra Mandheling, 2030 budget (fictional)',
      head: ['', '$', 'Avoidable if dropped?'],
      align: ['l', 'r', 'l'],
      rows: [
        ['Revenue (150 kg in the shop, 100 kg wholesale)', f2(SU.revenue), 'Lost'],
        ['Variable costs (including wholesale delivery and commission)', f2(SU.variable), 'Yes'],
        ['Contribution', f2(SU.contribution), 'Lost'],
        ['Sourcing, label and listing', f2(SU.avoidableFixed), 'Yes'],
        ['Roastery fixed overhead, 250 kg × $12.60', f2(SU.foh), 'No'],
        ['Shop and office costs, 48% of revenue', f2(SU.common), 'No'],
      ],
      foot: [['Profit after allocations', m2(SU.fullyAllocated), '']],
    } },
    { p: `Dropping Sumatra would lose its $${f2(SU.contribution)} of contribution and save only the $${f0(SU.avoidableFixed)} of sourcing, label and listing: the roastery overhead and the shop and office costs would be shared among the other coffees instead. Some shop customers buy Sumatra with other coffees and would go elsewhere: Ana estimates 10% of its $${f0(suShopRev)} of shop sales at a 70% margin elsewhere, $${f0(suTraffic)} more lost. Dropping it would reduce profit by $${f2(-SU.decision.change)}. Sumatra green would still be bought for Espresso Roast, so nothing changes there. The figures leave out one further reason to keep it: Sumatra is one of the three origins in the shop’s gift box, so dropping it would also mean finding a replacement there.` },
    { callout: 'warn', title: 'Allocations make losers out of contributors', html: 'A product that covers its own variable and avoidable fixed costs adds to profit, whatever its share of allocated overhead. Drop it and the same overhead lands on the products that remain, and the next one may then show a loss too.' },
    { p: 'Dropping a product does make sense when its contribution is smaller than the fixed costs that would really end, or when the capacity it uses could earn more on something else. The analysis should also look ahead: if a line’s sales are falling, next year’s contribution matters more than this year’s. And a product kept for good reasons can still be improved: a higher price, a cheaper format or fewer listings.' },
    { h: 'A scarce resource: packing hours in Q4' },
    { p: `In the gift season the roastery’s packing bench is the bottleneck. (This is where coffee is weighed into bags and gift boxes are made up, not the shop’s bench of the last lesson, where orders are boxed for the courier.) After wholesale commitments it has ${f0(QP.hours)} hours in Q4, and the shop’s demand would need ${f2(demandHours)}. When one resource limits output, the best use of it is the product that earns the most contribution per unit of the <g>scarce resource</g>, not per unit of product.` },
    { table: {
      caption: 'Q4 2030: contribution per packing hour (fictional)',
      head: ['Item', 'Contribution a unit ($)', 'Packing hours a unit', 'Contribution a packing hour ($)', 'Demand', 'Rank'],
      align: ['l', 'r', 'r', 'r', 'r', 'r'],
      rows: items.map((i) => [i.name, f2(i.cm), f2(i.use), f2(i.cm / i.use), f0(i.maxDemand), String(plan.ranking.indexOf(i.name) + 1)]),
      note: `A gift box is three 250 g bags of single origins in a $${f2(QP.items.find((i) => i.gift).box)} box, selling for $${f2(PR.giftBox)}, and takes ${f2(gift.use)} hours to assemble and pack. Its contribution bears $${f2(gift.assembly)} for assembly: the ${f2(assemblyHours)} hours beyond the three bags’ own packing, at $${f2(STANDARDS.labourRate + STANDARDS.vohRate)} an hour of labour and variable overhead.`,
    } },
    { p: `Gift boxes earn the most a unit, $${f2(gift.cm)}, but the least an hour. The best plan meets all demand for the first four items, using ${f2(firstFour)} hours, and gives the remaining ${f2(giftPlan.used)} hours to gift boxes: about ${f0(Math.floor(giftPlan.units))} of the 500 wanted. Contribution: $${f2(plan.contribution)}, counting the last part-box; whole boxes only would earn about $${f0(partBox)} less. Packing gift boxes first, because they earn the most a unit, would fill all ${f0(QP.hours)} hours with ${f0(giftFirstUnits)} boxes and earn only $${f2(giftFirst)}. With two or more scarce resources, ranking no longer works and the problem needs linear programming.` },
    { p: `The ranking also tells Lantern what more capacity is worth. The last packing hour goes to gift boxes, so one more hour would pack another ${f2(1 / gift.use)} boxes and earn $${f2(gift.cm / gift.use)}. That is after paying for the hour at the standard $${f2(STANDARDS.labourRate)}, so overtime or a casual packer adds profit as long as the pay above the standard rate is less than $${f2(gift.cm / gift.use)}, until every gift box is packed; after that, the next constraint is demand, and an extra hour is worth nothing. Managers should therefore spend effort on the bottleneck: a faster way to assemble gift boxes is worth more than any saving elsewhere on the bench.` },
    { h: 'What figures miss' },
    { p: '<g>Qualitative factors</g> can outweigh a few thousand dollars. Roasting decaf in-house gives Lantern control of quality and freshness but ends a purchase from Kilnworth, the supplier it might need again if its own roaster broke down. Buying pastries in Q4 depends on Larder Lane’s quality and reliability in its own busiest season. A private-label order uses capacity that might be needed if wholesale grows. And two traps recur: the sunk cost fallacy (“we paid $57,000 for the roaster, so we must use it for everything”) and full-cost pricing in a slack season, which turns away orders that would add profit.' },
    { p: 'Some of the traps are about people rather than numbers. A manager who proposed a product is slow to drop it; a team proud of its kitchen resists buying from outside even when the ovens could earn more elsewhere. A cost report that shows every product “fully costed” encourages both. Asking each time which costs would really change, and writing down what the capacity could otherwise do, keeps the discussion on the future rather than on who decided what in the past.' },
  ],

  formulas: [
    { id: 'rd-mob', name: 'Make or buy',
      tex: String.raw`\text{Relevant cost of making} = Q\,v + F_{\text{avoid}} + \text{OC}, \qquad \text{Buy if } Q\,p_{\text{buy}} < Q\,v + F_{\text{avoid}} + \text{OC}`,
      where: [[String.raw`Q`, 'Units needed', 'units'], [String.raw`v`, 'Variable cost of making a unit', '$'], [String.raw`F_{\text{avoid}}`, 'Fixed costs avoided by buying', '$'], [String.raw`\text{OC}`, 'Opportunity cost: contribution the capacity would earn otherwise', '$'], [String.raw`p_{\text{buy}}`, 'Supplier’s price a unit', '$']] },
    { id: 'rd-so', name: 'Special order',
      tex: String.raw`\text{Gain} = Q\,(p - v) - F_{\text{inc}} - \text{Displaced contribution}, \qquad p_{\min} = v + \frac{F_{\text{inc}} + \text{Displaced contribution}}{Q}`,
      where: [[String.raw`Q`, 'Units in the order', 'units'], [String.raw`p`, 'Price offered a unit', '$'], [String.raw`v`, 'Variable cost a unit, including any extra for the order', '$'], [String.raw`F_{\text{inc}}`, 'Fixed costs incurred only for the order', '$'], [String.raw`p_{\min}`, 'Minimum acceptable price a unit', '$']] },
    { id: 'rd-drop', name: 'Keep or drop a product',
      tex: String.raw`\Delta\Pi_{\text{drop}} = -\text{Contribution lost} + F_{\text{avoid}} - \text{Contribution lost on other products}`,
      where: [[String.raw`\Delta\Pi_{\text{drop}}`, 'Change in profit if the product is dropped', '$'], [String.raw`F_{\text{avoid}}`, 'Fixed costs that end if the product is dropped', '$']] },
    { id: 'rd-scarce', name: 'Contribution per unit of a scarce resource',
      tex: String.raw`\text{Rank products } j \text{ by } \frac{c_j}{r_j}`,
      where: [[String.raw`j`, 'A product', '—'], [String.raw`c_j`, 'Contribution of one unit of product j', '$'], [String.raw`r_j`, 'Units of the scarce resource one unit of product j uses', 'hours']],
      assumptions: 'One binding constraint; demand for each product capped; fixed costs unchanged.' },
  ],

  examples: [
    { level: 'simple', title: 'Notebook covers: make or buy', fictional: true,
      setup: `A stationery maker (fictional) makes ${f0(st.units)} printed covers a year for its notebooks. Its cost report shows $${f2(st.variable)} of variable cost and $${f2(st.allocated)} of fixed overhead a cover. A printer offers them at $${f2(st.buy)}. If the covers were bought, a supervisor costing $${f0(st.avoidable)} a year would no longer be needed; the rest of the fixed overhead would remain. Should it buy? What if the space freed could be rented out for $${f0(st.rent)} a year?`,
      steps: [
        `Full cost $${f2(st.variable + st.allocated)} > $${f2(st.buy)} suggests buying, but most of the $${f2(st.allocated)} is unavoidable.`,
        `Relevant cost of making: ${f0(st.units)} × $${f2(st.variable)} + $${f0(st.avoidable)} = $${f0(stA.make)}. Buying: ${f0(st.units)} × $${f2(st.buy)} = $${f0(stA.buy)}.`,
        `Making is $${f0(stA.advantage)} cheaper.`,
        `With the rent as an opportunity cost: $${f0(stA.make)} + $${f0(st.rent)} = $${f0(stB.make)} against $${f0(stB.buy)}: buying is now $${f0(-stB.advantage)} better.`,
      ],
      answer: `Keep making the covers (saving $${f0(stA.advantage)}) unless the space can earn $${f0(st.rent)}, in which case buy (better by $${f0(-stB.advantage)}).`,
      interpretation: 'The full cost pointed to buying for the wrong reason. The right answer depends on what the freed capacity could do, which no cost report shows.' },
    { level: 'challenging', title: 'Cove’s order in the gift season', fictional: true,
      setup: `Suppose ${SO.customer} wanted their ${f0(SO.kg)} kg of private-label House Blend delivered in Q4, when packing hours are the bottleneck. 1 kg bags need ${f2(FORMATS['1kg'].packingHours)} packing hours a kg. In the Q4 plan the last hours go to gift boxes, which earn $${f2(gift.cm)} for ${f2(gift.use)} hours each. Roasting capacity is still spare. Should Lantern accept at $${f2(SO.price)}, and what is the minimum price?`,
      steps: [
        `Packing hours needed: ${f0(SO.kg)} × ${f2(FORMATS['1kg'].packingHours)} = ${f0(coveHours)} hours, taken from gift boxes.`,
        `Contribution displaced: ${f0(coveHours)} hours × ($${f2(gift.cm)} ÷ ${f2(gift.use)}) = ${f0(coveHours)} × $${f2(gift.cm / gift.use)} = $${f2(displaced)}.`,
        `Gain: ${f0(SO.kg)} × ($${f2(SO.price)} − $${f2(soVar)}) − $${f0(SO.artwork)} − $${f2(displaced)} = $${f2(soQ4.gain)}.`,
        `Minimum price: $${f2(soVar)} + ($${f0(SO.artwork)} + $${f2(displaced)}) ÷ ${f0(SO.kg)} = $${f2(soQ4.minimumPrice)} a kg.`,
      ],
      answer: `Still worth accepting, but the gain falls from $${f2(S.gain)} to $${f2(soQ4.gain)}, and the minimum price rises from $${f2(S.minimumPrice)} to $${f2(soQ4.minimumPrice)} a kg.`,
      interpretation: 'The same order is worth less when it competes for a scarce resource. Ana could also offer Cove a September delivery, when the bench has spare hours.' },
    { level: 'applied', title: 'Roast decaf or keep buying it?', fictional: true,
      setup: `Lantern sells about ${f0(DECAF.kg)} kg of decaf a year in 250 g bags, bought roasted and packed from Kilnworth at $${f2(DECAF.kilnworthPerKg)} a kg. Kwame could roast it from green decaf at $${f2(DECAF.greenPerKg)} a green kg with the standard yield of ${f2(GREEN.standardYield)}, using ${f2(hoursDecaf)} labour hours a kg at $${f2(STANDARDS.labourRate)}, variable overhead at $${f2(STANDARDS.vohRate)} a labour hour and bags at $${f2(FORMATS['250g'].packagingPerBag)} each. Decaf needs its own cleaning and certification routine, $${f0(DECAF.certification)} a year, avoidable if Lantern keeps buying. Hollis Avery asks whether the $${f0(ROASTERY.cost)} roaster should count.`,
      steps: [
        `Variable cost a kg: ${f2(GREEN.standardYield)} × $${f2(DECAF.greenPerKg)} + 4 bags × $${f2(FORMATS['250g'].packagingPerBag)} + ${f2(hoursDecaf)} × $${f2(STANDARDS.labourRate)} + ${f2(hoursDecaf)} × $${f2(STANDARDS.vohRate)} = $${f2(DC.variablePerKg)}.`,
        `Make: ${f0(DECAF.kg)} × $${f2(DC.variablePerKg)} + $${f0(DECAF.certification)} = $${f2(DC.make)}. Buy: ${f0(DECAF.kg)} × $${f2(DECAF.kilnworthPerKg)} = $${f0(DC.buy)}.`,
        `The roaster is sunk and its depreciation and the roastery’s fixed overhead continue either way; with spare capacity, none of it is relevant.`,
        `Kilnworth would have to charge less than $${f2(DC.maxBuyPrice)} a kg for buying to win.`,
      ],
      answer: `Roast it: $${f2(DC.advantage)} a year better than buying, before qualitative factors.`,
      interpretation: `The saving is modest, ${pc(DC.advantage / DC.buy)}% of the purchase cost, so the qualitative factors matter: control of the roast against the risk of cross-contamination and the Kilnworth relationship.` },
  ],

  demo: [
    { widget: 'rd-special', intro: 'Change the price, the size of the order and how much of it must be packed in the gift season. The gain falls once the order takes packing hours from gift boxes.' },
    { widget: 'rd-mix', intro: 'Change the packing hours available in Q4 and the gift box price. Watch the plan fill the hours in order of contribution per packing hour.' },
  ],

  mistakes: [
    { title: 'Counting allocated fixed costs as relevant', html: `The kitchen’s $${f2(P.allocatedFixed)} a pastry and the roastery’s $${f2(D.foh.rate)} a kg are spent whatever is decided. Including them made buying pastries all year and refusing Cove look right, when neither was.` },
    { title: 'Letting sunk costs decide', html: 'Money already spent on the roaster, a failed trial or stock that cannot be returned does not change with the decision. Neither its size nor the wish to “get value from it” is a reason to choose.' },
    { title: 'Forgetting opportunity costs', html: `Capacity is free only if it has no other use. In Q4 the kitchen’s ovens were worth $${f0(KD.q4Opportunity)} on the holiday order, which turned make into buy.` },
    { title: 'Ranking products by contribution per unit under a constraint', html: `When one resource is scarce, rank by contribution per unit of that resource. Gift boxes earn the most a box but the least a packing hour; packing them first would earn $${f0(plan.contribution - giftFirst)} less.` },
    { title: 'Treating a floor price as a price', html: 'The minimum price of a special order covers only its relevant costs. Offered to regular customers, it would cut prices on sales Lantern would have made anyway.' },
  ],

  application: [
    { p: `<b>Ana’s recommendations.</b> Bake the cafés’ pastries from January to September and buy them from Larder Lane for the fourth quarter, so that the kitchen can take the holiday order. Keep Sumatra, and change the product-line report to show contribution and avoidable costs before any allocation. Bring decaf in-house once Kwame has a certified cleaning routine. Accept Cove’s private label while the roaster has spare capacity, and schedule it outside the gift season. In the event Cove decided to stay with Lantern’s own label, so the private-label order never came: 2030’s actual sales hold only Cove’s regular ${f0(AC.cove.kg)} kg of House Blend at $${f2(AC.cove.price)}.` },
    { p: `<b>A report that helps.</b> Ana asked for a decision format for the board: for each proposal, the relevant revenues and costs, the opportunity costs, the minimum or maximum price, and a short list of qualitative factors. Allocated overhead appears only as a memo line, so nobody mistakes it for a saving.` },
    { p: 'Ana also proposes looking back. Six months after each decision Farah compares what happened with the analysis: whether the pastries bought in Q4 met the cafés’ standard, how the decaf roasts performed, how many Sumatra customers stayed. The aim is not to blame anyone for a forecast that missed but to improve the next estimate.' },
    { case: 'Decisions look forward. The next module turns to plans and how actual results compare with them: the master budget for 2030, flexible budgets and variances.' },
  ],

  summary: [
    'Relevant costs and revenues are future and differ between alternatives. Sunk costs and costs that are the same either way are irrelevant; opportunity costs are relevant.',
    `Make or buy: compare the supplier’s price with variable cost plus avoidable fixed costs plus the opportunity cost of the capacity. Pastries: make in Q1–Q3, buy in Q4 when the ovens are worth $${f0(KD.q4Opportunity)}.`,
    `A special order with spare capacity adds profit if its price exceeds its variable and incremental costs: Cove’s order adds $${f0(S.gain)}, with a floor of $${f2(S.minimumPrice)} a kg. When it displaces other work, the displaced contribution is a cost.`,
    `Keep or drop: compare the contribution lost (including on other products) with the fixed costs avoided. Sumatra shows ${m2(SU.fullyAllocated)} after allocations, but dropping it would cost $${f0(-SU.decision.change)}.`,
    'With one scarce resource, rank products by contribution per unit of that resource.',
    'Qualitative factors and behavioural traps (sunk costs, full-cost pricing) can override the arithmetic.',
  ],

  glossary: [
    { term: 'Relevant cost', def: 'A future cost that differs between the alternatives being considered; only relevant costs and revenues should affect a decision.' },
    { term: 'Avoidable cost', def: 'A cost that would not be incurred if a particular alternative were chosen, such as a product’s own sourcing and listing costs if it is dropped.' },
    { term: 'Unavoidable cost', def: 'A cost that continues whichever alternative is chosen, such as rent or allocated overhead; it is not relevant to the choice.' },
    { term: 'Make-or-buy decision', def: 'The choice between producing an item or service internally and buying it from an outside supplier, made on relevant costs including opportunity costs.' },
    { term: 'Special order', def: 'A one-off order outside a business’s normal sales, often at a reduced price, judged on the incremental revenue and costs it brings.' },
    { term: 'Keep-or-drop decision', def: 'The choice whether to continue a product, product line or segment, made by comparing the contribution it earns with the fixed costs that dropping it would avoid.' },
    { term: 'Scarce resource', def: 'A resource whose limited supply prevents a business from meeting all demand, such as machine or packing hours; products are ranked by contribution per unit of it.' },
    { term: 'Qualitative factors', def: 'Considerations that cannot easily be measured in money, such as quality, supplier relationships, reputation and staff morale, weighed alongside the figures in a decision.' },
  ],

  references: [
    { text: 'Franklin, M., Graybeal, P. and Cooper, D. (2019). <i>Principles of Accounting, Volume 2: Managerial Accounting</i>, section 10.1, “Identify Relevant Information for Decision-Making”. OpenStax.', url: 'https://openstax.org/books/principles-managerial-accounting/pages/10-1-identify-relevant-information-for-decision-making', checked: '2026-12-22' },
    { text: 'Franklin, M., Graybeal, P. and Cooper, D. (2019). <i>Principles of Accounting, Volume 2: Managerial Accounting</i>, section 10.2, “Evaluate and Determine Whether to Accept or Reject a Special Order”. OpenStax.', url: 'https://openstax.org/books/principles-managerial-accounting/pages/10-2-evaluate-and-determine-whether-to-accept-or-reject-a-special-order', checked: '2026-12-22' },
    { text: 'Franklin, M., Graybeal, P. and Cooper, D. (2019). <i>Principles of Accounting, Volume 2: Managerial Accounting</i>, section 10.3, “Evaluate and Determine Whether to Make or Buy a Component”. OpenStax.', url: 'https://openstax.org/books/principles-managerial-accounting/pages/10-3-evaluate-and-determine-whether-to-make-or-buy-a-component', checked: '2026-12-22' },
    { text: 'Franklin, M., Graybeal, P. and Cooper, D. (2019). <i>Principles of Accounting, Volume 2: Managerial Accounting</i>, section 10.4, “Evaluate and Determine Whether to Keep or Discontinue a Segment or Product”. OpenStax.', url: 'https://openstax.org/books/principles-managerial-accounting/pages/10-4-evaluate-and-determine-whether-to-keep-or-discontinue-a-segment-or-product', checked: '2026-12-22' },
    { text: 'Franklin, M., Graybeal, P. and Cooper, D. (2019). <i>Principles of Accounting, Volume 2: Managerial Accounting</i>, section 10.6, “Evaluate and Determine How to Make Decisions When Resources Are Constrained”. OpenStax.', url: 'https://openstax.org/books/principles-managerial-accounting/pages/10-6-evaluate-and-determine-how-to-make-decisions-when-resources-are-constrained', checked: '2026-12-22' },
  ],

  checks: [
    // pastries
    { what: 'Pastries a year', value: 29_950 + 22_050, shown: 52_000 }, { what: 'Pastries a quarter', value: 52_000 / 4, shown: 13_000 },
    { what: 'Variable', value: 0.62, shown: 0.62 }, { what: 'Allocated', value: 0.55, shown: 0.55 }, { what: 'Full', value: 0.62 + 0.55, shown: 1.17 },
    { what: 'Larder Lane', value: 1.05, shown: 1.05 }, { what: 'Full − LL', value: 1.17 - 1.05, shown: 0.12 },
    { what: 'Holiday order', value: 11_000, shown: 11_000 }, { what: 'Variable share', value: 42, shown: 42 }, { what: 'CM share', value: 58, shown: 58 },
    { what: 'Q4 opportunity', value: 11_000 * (1 - 0.42), shown: 6_380 },
    { what: 'Make Q1–Q3', value: 13_000 * 0.62, shown: 8_060 }, { what: 'Buy', value: 13_000 * 1.05, shown: 13_650 },
    { what: 'Make Q4', value: 13_000 * 0.62 + 11_000 * 0.58, shown: 14_440 },
    { what: 'Q1–Q3 saving', value: 13_000 * (1.05 - 0.62), shown: 5_590 }, { what: 'Q4 saving', value: 14_440 - 13_650, shown: 790 },
    { what: 'Q4 max buy', value: (13_000 * 0.62 + 6_380) / 13_000, shown: 1.11, tol: 0.005 }, { what: 'Q1–Q3 max buy', value: 0.62, shown: 0.62 },
    // Cove
    { what: 'Cove kg', value: 600, shown: 600 }, { what: 'Cove price', value: 26, shown: 26.00 },
    { what: 'Cove full', value: 17_272.74 / 600, shown: 28.79, tol: 0.005 },
    { what: 'Budget kg', value: 5_000, shown: 5_000 }, { what: 'Practical kg', value: 7_200, shown: 7_200 },
    { what: 'Cove revenue', value: 600 * 26, shown: 15_600.00 },
    { what: 'HB 1kg variable', value: 1.19 * (0.6 * 8.2 + 0.25 * 10.4 + 0.15 * 12.6) + 0.9 + 0.09 * 25 + 0.09 * 6, shown: 14.89, tol: 0.005 },
    { what: 'HB 1kg variable total', value: 600 * (1.19 * (0.6 * 8.2 + 0.25 * 10.4 + 0.15 * 12.6) + 0.9 + 0.09 * 31), shown: 8_932.74 },
    { what: 'Bags extra', value: 0.3, shown: 0.30 }, { what: 'Bags extra total', value: 600 * 0.3, shown: 180.00 },
    { what: 'Delivery', value: 1.2, shown: 1.20 }, { what: 'Delivery total', value: 600 * 1.2, shown: 720.00 },
    { what: 'Artwork', value: 600, shown: 600.00 },
    { what: 'Cove gain', value: 15_600 - 600 * (14.8879 + 0.3 + 1.2) - 600, shown: 5_167.26 },
    { what: 'Cove gain 0dp', value: 15_600 - 600 * 16.3879 - 600, shown: 5_167, tol: 0.5 },
    { what: 'Cove var', value: 14.8879 + 0.3 + 1.2, shown: 16.39, tol: 0.005 },
    { what: 'Cove regular price', value: 28.5, shown: 28.50 }, { what: 'Cove regular contribution', value: 28.5 - 14.8879 - 1.2 - 0.05 * 28.5, shown: 10.99, tol: 0.005 },
    { what: 'Cove min', value: 16.3879 + 600 / 600, shown: 17.39, tol: 0.005 },
    { what: 'FOH rate', value: 12.6, shown: 12.60 }, { what: 'Wholesale HB', value: 30, shown: 30.00 },
    // Sumatra
    { what: 'Common rate', value: 48, shown: 48 },
    { what: 'SU revenue', value: 150 / 0.25 * 19 + 100 * 38, shown: 15_200.00 },
    { what: 'SU variable', value: 150 * 21.642 + 100 * (17.732 + 1.2 + 0.05 * 38), shown: 5_329.50 },
    { what: 'SU contribution', value: 15_200 - 5_329.5, shown: 9_870.50 },
    { what: 'SU avoidable', value: 1_100, shown: 1_100.00 }, { what: 'SU foh', value: 250 * 12.6, shown: 3_150.00 },
    { what: 'SU common', value: 0.48 * 15_200, shown: 7_296.00 },
    { what: 'SU full', value: 15_200 - 5_329.5 - 1_100 - 3_150 - 7_296, shown: -1_675.50 },
    { what: 'SU shop revenue', value: 11_400, shown: 11_400 }, { what: 'SU traffic', value: 0.1 * 11_400 * 0.7, shown: 798 },
    { what: 'SU drop change', value: -9_870.5 - 798 + 1_100, shown: -9_568.50 },
    { what: 'SU drop 0dp', value: 9_568.5, shown: 9_569, tol: 0.5 },
    { what: 'SU avoidable 0dp', value: 1_100, shown: 1_100 },
    { what: 'Traffic 10%', value: 10, shown: 10 }, { what: 'Traffic 70%', value: 70, shown: 70 },
    // Q4 packing
    { what: 'Q4 hours', value: 150, shown: 150 },
    { what: 'Demand hours', value: 900 * 0.04 + 70 * 0.05 + 360 * 0.04 + 300 * 0.04 + 500 * 0.3, shown: 215.90 },
    { what: 'HB250 cm', value: 15 - 0.25 * 18.7979, shown: 10.30, tol: 0.005 }, { what: 'HB250 h', value: 0.16 * 0.25, shown: 0.04 },
    { what: 'HB1 cm', value: 49 - 14.8879, shown: 34.11, tol: 0.005 }, { what: 'HB1 h', value: 0.05, shown: 0.05 },
    { what: 'ER250 cm', value: 16.5 - 0.25 * 18.6432, shown: 11.84, tol: 0.005 },
    { what: 'CO250 cm', value: 18 - 0.25 * 19.976, shown: 13.01, tol: 0.005 },
    { what: 'Gift cm', value: 64 - 0.25 * (19.976 + 22.594 + 21.642) - 4.5 - (0.3 - 3 * 0.25 * 0.16) * (25 + 6), shown: 37.87, tol: 0.005 }, { what: 'Assembly hours', value: 0.3 - 3 * 0.04, shown: 0.18 }, { what: 'Assembly cost', value: 0.18 * 31, shown: 5.58 }, { what: 'Labour + VOH an hour', value: 25 + 6, shown: 31.00 }, { what: 'Gift h', value: 0.3, shown: 0.30 },
    { what: 'HB250 per h', value: 10.300525 / 0.04, shown: 257.51, tol: 0.005 }, { what: 'HB1 per h', value: 34.1121 / 0.05, shown: 682.24, tol: 0.005 },
    { what: 'ER per h', value: 11.8392 / 0.04, shown: 295.98 }, { what: 'CO per h', value: 13.006 / 0.04, shown: 325.15 },
    { what: 'Gift per h', value: 37.867 / 0.3, shown: 126.22, tol: 0.005 },
    { what: 'Demands', value: 900 + 70 + 360 + 300 + 500, shown: 2_130 },
    { what: 'Box', value: 4.5, shown: 4.50 }, { what: 'Gift price', value: 64, shown: 64.00 },
    { what: 'First four hours', value: 36 + 3.5 + 14.4 + 12, shown: 65.90 },
    { what: 'Gift hours', value: 150 - 65.9, shown: 84.10 },
    { what: 'Gift boxes', value: Math.floor(84.1 / 0.3), shown: 280 },
    { what: 'Plan contribution', value: 900 * 10.300525 + 70 * 34.1121 + 360 * 11.8392 + 300 * 13.006 + 84.1 / 0.3 * 37.867, shown: 30_437.61 },
    { what: 'Part box', value: (84.1 / 0.3 - 280) * 37.867, shown: 13, tol: 0.5 },
    { what: 'Gift-first boxes', value: 150 / 0.3, shown: 500 },
    { what: 'Gift-first contribution', value: 500 * 37.867, shown: 18_933.50 },
    { what: 'Gap', value: 30_437.6138 - 18_933.5, shown: 11_504, tol: 0.5 },
    // stationery
    { what: 'St units', value: 10_000, shown: 10_000 }, { what: 'St var', value: 1.8, shown: 1.80 }, { what: 'St alloc', value: 1.2, shown: 1.20 },
    { what: 'St full', value: 3, shown: 3.00 }, { what: 'St buy', value: 2.5, shown: 2.50 }, { what: 'St avoid', value: 4_000, shown: 4_000 }, { what: 'St rent', value: 5_000, shown: 5_000 },
    { what: 'St make', value: 10_000 * 1.8 + 4_000, shown: 22_000 }, { what: 'St buy total', value: 25_000, shown: 25_000 },
    { what: 'St adv', value: 25_000 - 22_000, shown: 3_000 }, { what: 'St make with rent', value: 22_000 + 5_000, shown: 27_000 },
    { what: 'St buy better', value: 27_000 - 25_000, shown: 2_000 },
    // Cove in Q4
    { what: 'Spare roasting kg', value: 7_200 - 5_000, shown: 2_200 },
    { what: 'Boxes per hour', value: 1 / 0.3, shown: 3.33, tol: 0.005 },
    { what: 'Cove hours', value: 600 * 0.05, shown: 30 }, { what: '1kg packing hours', value: 0.05, shown: 0.05 },
    { what: 'Displaced', value: 30 * 37.867 / 0.3, shown: 3_786.70 },
    { what: 'Q4 gain', value: 600 * (26 - 16.3879) - 600 - 3_786.7, shown: 1_380.56 },
    { what: 'Q4 min', value: 16.3879 + (600 + 3_786.7) / 600, shown: 23.70, tol: 0.005 },
    // decaf
    { what: 'Decaf kg', value: 180, shown: 180 }, { what: 'Kilnworth decaf', value: 38, shown: 38.00 }, { what: 'Decaf green', value: 13.2, shown: 13.20 },
    { what: 'Yield', value: 1.19, shown: 1.19 }, { what: 'Decaf hours', value: 0.04 + 0.16, shown: 0.20 }, { what: 'Labour rate', value: 25, shown: 25.00 }, { what: 'VOH', value: 6, shown: 6.00 },
    { what: 'Bag', value: 0.35, shown: 0.35 }, { what: 'Certification', value: 1_200, shown: 1_200 }, { what: 'Roaster', value: 48_000 + 9_000, shown: 57_000 },
    { what: 'Decaf var', value: 1.19 * 13.2 + 4 * 0.35 + 0.2 * 25 + 0.2 * 6, shown: 23.31, tol: 0.005 },
    { what: 'Decaf make', value: 180 * (1.19 * 13.2 + 1.4 + 6.2) + 1_200, shown: 5_395.44 },
    { what: 'Decaf buy', value: 180 * 38, shown: 6_840 },
    { what: 'Decaf adv', value: 6_840 - 5_395.44, shown: 1_444.56 },
    { what: 'Decaf max', value: 5_395.44 / 180, shown: 29.97, tol: 0.005 },
    { what: 'Decaf adv %', value: 1_444.56 / 6_840 * 100, shown: 21, tol: 0.5 },
  ],
};
