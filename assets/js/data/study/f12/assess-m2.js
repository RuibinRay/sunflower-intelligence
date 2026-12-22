// assess-m2.js — F12 module 2 test: Product costs and decisions (job-and-process-costing, activity-based-costing,
// relevant-costs-for-decisions). No hints; full solutions shown on review. Pellow Glass, Thistledown Yarns and every
// other business and figure here are fictional and introduced here.
import * as M from '../../../core/managerial.js?v=52';

const n = (x, d = 0) => x.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const usd = (x, d = 0) => `${x < 0 ? '−' : ''}$${n(Math.abs(x), d)}`;
const pc = (x, d = 1) => (x * 100).toFixed(d);

// Pellow Glass: one job and the year-end balance
const PG = { overhead: 156_000, hours: 6_500, materials: 1_140, jobHours: 38, wage: 31, actual: 151_900, actualHours: 6_210 };
const pgRate = M.predeterminedRate({ budgetOverhead: PG.overhead, budgetBase: PG.hours });
const pgJob = M.jobCost({ materials: PG.materials, labourHours: PG.jobHours, labourRate: PG.wage, rate: pgRate });
const pgApplied = pgRate * PG.actualHours, pgUnder = M.underOverApplied({ actual: PG.actual, applied: pgApplied });
// Thistledown Yarns: closing work in process by the weighted average
const TY = { opening: { units: 1_500, completion: { materials: 1, conversion: 0.6 }, costs: { materials: 3_900, conversion: 2_430 } }, started: 12_000, closing: { units: 2_500, completion: { materials: 1, conversion: 0.4 } }, costs: { materials: 31_200, conversion: 35_520 } };
const ty = M.equivalentUnits({ ...TY, method: 'weighted' }), tyF = M.equivalentUnits({ ...TY, method: 'fifo' });
// a tent maker: production found from the gap between two incomes
const TM = { abs: 212_000, vari: 236_000, rate: 8, sold: 21_000 };
const tmChange = (TM.abs - TM.vari) / TM.rate, tmMade = TM.sold + tmChange;
// a party-hire company: what one order costs
const PH = { revenue: 560_000, order: { price: 1_100, orders: 1, deliveries: 3, items: 120 } };
const PH_POOLS = [{ name: 'Taking orders', cost: 30_000, driver: 'orders', quantity: 2_000 }, { name: 'Deliveries and collections', cost: 84_000, driver: 'deliveries', quantity: 1_200 }, { name: 'Washing and checking', cost: 54_000, driver: 'items', quantity: 18_000 }];
const ph = M.abc({ pools: PH_POOLS, usage: { order: PH.order } }), phAbc = ph.byProduct.order.total;
const phOver = PH_POOLS.reduce((s, p) => s + p.cost, 0), phPct = phOver / PH.revenue, phOld = phPct * PH.order.price;
// a university registry's spare minutes
const RG = { cost: 172_800, staff: 4, hours: 1_800, practical: 0.8, minutes: 9, letters: 32_000 };
const rgMinutes = RG.staff * RG.hours * 60 * RG.practical;
const rg = M.timeDrivenAbc({ capacityCost: RG.cost, practicalMinutes: rgMinutes, activities: [{ name: 'letter', minutesPerEvent: RG.minutes }], events: { letter: RG.letters } });
const rgMore = rg.unusedMinutes / RG.minutes;
// an umbrella maker offered an order larger than its spare capacity
const UM = { capacity: 10_000, regular: 8_800, price: 24, variable: 13, commission: 2, order: 2_000, offer: 17, plate: 1_200 };
const umVar = UM.variable - UM.commission, umLost = UM.order - (UM.capacity - UM.regular);
const um = M.specialOrder({ units: UM.order, price: UM.offer, variable: umVar, incrementalFixed: UM.plate, displacedContribution: umLost * (UM.price - UM.variable) });
// a costume workshop's embroidery machine
const CO = { capacity: 160, products: [{ name: 'cloaks', cm: 36, use: 0.5, maxDemand: 120 }, { name: 'gowns', cm: 50, use: 1, maxDemand: 80 }, { name: 'uniforms', cm: 45, use: 0.75, maxDemand: 100 }] };
const co = M.constrainedMix(CO), coPlan = Object.fromEntries(co.plan.map((p) => [p.name, p]));
const coByCm = (() => { let left = CO.capacity, c = 0; for (const p of [...CO.products].sort((a, b) => b.cm - a.cm)) { const u = Math.min(p.maxDemand, left / p.use); c += u * p.cm; left -= u * p.use; } return c; })();
// a ferry line's Sunday sailings
const FE = { contribution: 61_000, own: 44_000, shared: 26_000, passes: 8_000 };
const fe = M.dropLine({ contribution: FE.contribution, avoidableFixed: FE.own, effectOnOthers: FE.passes });

export const items = [
  {
    id: 'f12-m2-1', lesson: 'job-and-process-costing', type: 'steps', kind: 'applied',
    prompt: `Pellow Glass (fictional) makes stained-glass windows to order and applies overhead on craft hours. Its budget for the year was ${usd(PG.overhead)} of overhead and ${n(PG.hours)} craft hours. One church window used ${usd(PG.materials)} of glass and lead and ${PG.jobHours} craft hours, paid at ${usd(PG.wage)} an hour. Over the whole year the studio worked ${n(PG.actualHours)} craft hours and spent ${usd(PG.actual)} on overhead.`,
    steps: [
      { id: 'f12-m2-1a', type: 'num', kind: 'numerical', prompt: 'What does the church window cost ($)?',
        answer: pgJob.total, check: () => 1_140 + 38 * (31 + 24), unit: '$', places: 0, tol: 0.5,
        wrong: [
          { value: pgJob.prime, say: 'That is materials and labour only, the prime cost. Add the overhead applied for its craft hours.' },
          { value: Math.round(PG.materials + PG.jobHours * (PG.wage + PG.actual / PG.actualHours)), say: 'That uses the year’s actual overhead rate, which nobody knew when the job was costed. Use the predetermined rate.' },
        ] },
      { id: 'f12-m2-1b', type: 'num', kind: 'numerical', prompt: 'By how much was overhead under-applied for the year ($)? (Enter a negative number if it was over-applied.)',
        answer: pgUnder.amount, check: () => 151_900 - 6_210 * 24, unit: '$', places: 0, tol: 0.5,
        wrong: [
          { value: PG.actual - PG.overhead, say: 'That compares actual with budgeted overhead. Compare actual with the overhead applied: the rate × the hours worked.' },
          { value: -pgUnder.amount, say: 'Check the direction: the studio incurred more than it applied to jobs, so overhead is under-applied.' },
        ] },
      { id: 'f12-m2-1c', type: 'mc', kind: 'conceptual', prompt: 'The studio closes the balance to cost of goods sold. What does that do to the year’s profit?',
        options: ['It raises it, since the studio spent less than its budget', 'It lowers it, since jobs were charged too little', 'Nothing: overhead is already in the jobs’ costs'],
        answer: 1,
        feedback: { 0: 'Spending below budget is not the test. The jobs carried even less than was spent, so the rest has still to be charged.', 2: 'Only the applied overhead is in the jobs. The part not applied has not been charged anywhere yet.' } },
    ],
    solution: `Rate = ${usd(PG.overhead)} ÷ ${n(PG.hours)} = ${usd(pgRate, 2)} an hour. The window: ${n(PG.materials)} + ${PG.jobHours} × ${PG.wage} + ${PG.jobHours} × ${pgRate} = ${usd(pgJob.total)}. Applied in the year: ${n(PG.actualHours)} × ${pgRate} = ${usd(pgApplied)}, against ${usd(PG.actual)} incurred: ${usd(pgUnder.amount)} under-applied. Closing it adds ${usd(pgUnder.amount)} to cost of goods sold and lowers profit. The studio spent ${usd(PG.overhead - PG.actual)} less than budgeted, but it worked ${n(PG.hours - PG.actualHours)} fewer hours, so it applied less still.`,
  },
  {
    id: 'f12-m2-2', lesson: 'job-and-process-costing', type: 'num', kind: 'numerical',
    prompt: `Thistledown Yarns (fictional) dyes wool. Wool enters at the start of the process; conversion is added evenly. The month opened with ${n(TY.opening.units)} kg in process, ${pc(TY.opening.completion.conversion, 0)}% converted, carrying ${usd(TY.opening.costs.materials)} of wool and ${usd(TY.opening.costs.conversion)} of conversion. During the month ${n(TY.started)} kg were started, with ${usd(TY.costs.materials)} of wool and ${usd(TY.costs.conversion)} of conversion. It closed with ${n(TY.closing.units)} kg in process, ${pc(TY.closing.completion.conversion, 0)}% converted. Nothing was lost. By the <b>weighted-average</b> method, what is the cost of the closing work in process ($, 2 decimals)? Keep the costs per kilogram unrounded until the end.`,
    answer: Math.round(ty.closingWip * 100) / 100, check: () => 2_500 * 35_100 / 13_500 + 1_000 * 37_950 / 12_000, unit: '$', places: 2, tol: 0.55,
    wrong: [
      { value: Math.round(TY.closing.units * ty.costPerUnit * 100) / 100, say: 'That costs all 2,500 kg as fully converted. The closing kilograms have had only 40% of their conversion.' },
      { value: Math.round(TY.closing.units * 0.4 * ty.costPerUnit * 100) / 100, say: 'That applies 40% to the wool as well. Wool enters at the start, so it is 100% complete.' },
      { value: Math.round(tyF.closingWip * 100) / 100, say: 'That is the FIFO figure, which uses only this month’s costs and work. The weighted average pools the opening costs too.' },
    ],
    solution: `Completed = ${n(TY.opening.units)} + ${n(TY.started)} − ${n(TY.closing.units)} = ${n(ty.physical.completed)} kg. Equivalent units: wool ${n(ty.eu.materials)} kg; conversion ${n(ty.physical.completed)} + 40% × ${n(TY.closing.units)} = ${n(ty.eu.conversion)} kg. Cost per kg: wool (3,900 + 31,200) ÷ ${n(ty.eu.materials)} = ${usd(ty.costPerEu.materials, 2)}; conversion (2,430 + 35,520) ÷ ${n(ty.eu.conversion)} = ${usd(ty.costPerEu.conversion, 4)}. Closing work in process = ${n(TY.closing.units)} × ${ty.costPerEu.materials.toFixed(2)} + 1,000 × ${ty.costPerEu.conversion.toFixed(4)} = ${usd(ty.closingWip, 2)}.`,
  },
  {
    id: 'f12-m2-3', lesson: 'job-and-process-costing', type: 'mc', kind: 'conceptual',
    prompt: 'A glassworks (fictional) expects 3% of its jars to crack as they cool. In May a power cut chilled the ovens and 9% cracked. How should it treat the extra 6%?',
    options: [
      'Spread its cost over the good jars made in May',
      'Give the cracked jars no cost at all, as with any loss',
      'Carry its cost in inventory until the good jars are sold',
      'Cost it like good output and expense it in May',
    ],
    answer: 3,
    feedback: {
      0: 'That is right for the normal 3%, a cost of making good jars. It would hide the power cut in the cost of May’s output.',
      1: 'Only the normal loss gets no equivalent units. An abnormal loss is costed like good output.',
      2: 'IAS 2 excludes abnormal waste from the cost of inventory.',
    },
    solution: 'The normal 3% is part of the cost of the good jars, so it gets no equivalent units. The extra 6% is an abnormal loss: it is costed as good output would be and written off in the period. That keeps it out of inventory, as IAS 2 requires, and puts the cost of the power cut where a manager will see it.',
  },
  {
    id: 'f12-m2-4', lesson: 'job-and-process-costing', type: 'num', kind: 'numerical',
    prompt: `A tent maker (fictional) reports operating income of ${usd(TM.abs)} under absorption costing and ${usd(TM.vari)} under variable costing for the same year. Fixed production overhead is absorbed at ${usd(TM.rate)} a tent, this year and last. It sold ${n(TM.sold)} tents. How many did it make?`,
    answer: tmMade, check: () => 21_000 - 24_000 / 8, unit: 'tents', places: 0, tol: 0.5,
    wrong: [
      { value: TM.sold - tmChange, say: 'Check the direction. Absorption income is the lower one, so fixed overhead came out of inventory: stock fell.' },
      { value: Math.abs(tmChange), say: 'That is the change in stock. Production = sales + the change in stock.' },
    ],
    solution: `The gap is the change in stock × fixed overhead a tent: (${n(TM.abs)} − ${n(TM.vari)}) ÷ ${TM.rate} = ${n(tmChange).replace('-', '−')} tents. Stock fell by ${n(-tmChange)}, so production was ${n(TM.sold)} − ${n(-tmChange)} = ${n(tmMade)}. Selling from stock brought ${usd(TM.vari - TM.abs)} of earlier overhead into this year’s absorption income.`,
  },
  {
    id: 'f12-m2-5', lesson: 'activity-based-costing', type: 'steps', kind: 'applied',
    prompt: `A party-hire company (fictional) had sales of ${usd(PH.revenue)} last year and charged overhead to jobs as a flat percentage of the hire price, set at total overhead ÷ total sales. It now traces the overhead to three activities. A garden wedding hired for ${usd(PH.order.price)} took one order, three deliveries and collections (glasses had to be exchanged) and ${PH.order.items} items.`,
    data: { table: { head: ['Activity', 'Cost a year ($)', 'Driver', 'Driver quantity a year'], rows: PH_POOLS.map((p) => [p.name, n(p.cost), p.driver === 'items' ? 'items hired' : p.driver, n(p.quantity)]) } },
    steps: [
      { id: 'f12-m2-5a', type: 'num', kind: 'numerical', prompt: 'How much overhead does activity-based costing assign to the wedding ($)?',
        answer: phAbc, check: () => 15 + 3 * 70 + 120 * 3, unit: '$', places: 0, tol: 0.5,
        wrong: [{ value: ph.rates['Taking orders'] + ph.rates['Deliveries and collections'] + PH.order.items * ph.rates['Washing and checking'], say: 'That charges one delivery. The wedding used three.' }] },
      { id: 'f12-m2-5b', type: 'num', kind: 'applied', prompt: 'By how much did the flat percentage under-charge the wedding ($)?',
        answer: phAbc - phOld, check: () => 585 - 0.3 * 1_100, unit: '$', places: 0, tol: 0.5,
        wrong: [{ value: phOld, say: 'That is the overhead the flat percentage charged. The question asks how far it falls short of the activity-based figure.' }] },
    ],
    solution: `Rates: ${usd(ph.rates['Taking orders'], 2)} an order, ${usd(ph.rates['Deliveries and collections'], 2)} a delivery, ${usd(ph.rates['Washing and checking'], 2)} an item. The wedding: 15 + 3 × 70 + ${PH.order.items} × 3 = ${usd(phAbc)}. The flat rate was ${n(phOver)} ÷ ${n(PH.revenue)} = ${pc(phPct, 0)}% of price, ${usd(phOld)}: ${usd(phAbc - phOld)} too little. Orders with many small items and repeat trips were being subsidised by simple, expensive ones.`,
  },
  {
    id: 'f12-m2-6', lesson: 'activity-based-costing', type: 'num', kind: 'applied',
    prompt: `A university registry (fictional) has ${RG.staff} clerks, each paid for ${n(RG.hours)} hours a year; practical capacity is taken as ${pc(RG.practical, 0)}% of paid time. The clerks only write official letters, ${RG.minutes} minutes each, and wrote ${n(RG.letters)} last year. How many more letters a year could they write without exceeding practical capacity?`,
    answer: rgMore, check: () => (4 * 1_800 * 48 - 288_000) / 9, unit: 'letters', places: 0, tol: 0.5,
    wrong: [
      { value: RG.staff * RG.hours * 60 / RG.minutes - RG.letters, say: 'That uses every paid minute. Breaks, training and meetings take some: use practical capacity.' },
      { value: rgMinutes / RG.minutes, say: 'That is the total they could write in a year. Take off the letters they already write.' },
    ],
    solution: `Practical capacity = ${RG.staff} × ${n(RG.hours)} × 60 × ${pc(RG.practical, 0)}% = ${n(rgMinutes)} minutes. Letters used ${n(RG.letters)} × ${RG.minutes} = ${n(rg.usedMinutes)}, leaving ${n(rg.unusedMinutes)} minutes, or ${n(rgMore)} letters. Those extra letters would cost the university almost nothing; their minutes are already paid for, which is why time-driven ABC reports unused capacity as a line of its own.`,
  },
  {
    id: 'f12-m2-7', lesson: 'activity-based-costing', type: 'classify', kind: 'conceptual',
    prompt: 'A textbook publisher (fictional) places its costs in the cost hierarchy. Which level does each belong to?',
    categories: ['Unit', 'Batch', 'Product-sustaining', 'Customer-sustaining', 'Facility-sustaining'],
    items: ['Setting up the press before each print run', 'Paper for each copy', 'Rent of the head office', 'Updating a chemistry title for a new syllabus', 'Regular visits to a bookshop chain’s buyer'],
    answer: [1, 0, 4, 2, 3],
    solution: 'Ask what makes the cost go up. Paper rises with every copy (unit). A press set-up is needed for each run, whether of 500 copies or 5,000 (batch). A new syllabus means editing the title once, however many copies sell (product-sustaining). Visits depend on having the chain as a customer (customer-sustaining). The head office is there whatever is printed (facility-sustaining), and dividing its rent by copies says nothing about what a copy causes.',
  },
  {
    id: 'f12-m2-8', lesson: 'activity-based-costing', type: 'mc', kind: 'applied',
    prompt: 'After a move to ABC, a paint maker (fictional) finds that its made-to-match colours, sold in tiny lots, lose money once their share of mixing set-ups and colour laboratory time is counted. What should it do first?',
    options: [
      'Drop them: ABC proves that the company would earn more without making them',
      'Look at lot sizes and prices, and ask which of the costs would really go',
      'Go back to one volume-based rate, which showed the colours in profit',
      'Move the set-up costs to its high-volume colours, which can afford them',
    ],
    answer: 1,
    feedback: {
      0: 'ABC shows what resources the colours use, not what would be saved. Salaried laboratory staff and the mixers may stay.',
      2: 'The old rate only hid the cost by charging it to the high-volume colours.',
      3: 'That is the cross-subsidy ABC was brought in to expose.',
    },
    solution: 'ABC shows where resources go, which points to management action: larger lots, a set-up charge, a higher price, faster colour changes. Whether to drop the line is a relevant-cost decision, and some of the costs ABC assigns (staff, equipment) would remain unless the capacity were cut or used elsewhere.',
  },
  {
    id: 'f12-m2-9', lesson: 'relevant-costs-for-decisions', type: 'steps', kind: 'applied',
    prompt: `An umbrella maker (fictional) can make ${n(UM.capacity)} umbrellas a month and sells ${n(UM.regular)} at ${usd(UM.price)}. Its variable cost is ${usd(UM.variable)}, of which ${usd(UM.commission)} is sales commission. A hotel group offers ${usd(UM.offer)} each for a single order of ${n(UM.order)} umbrellas next month, all or nothing. The order would pay no commission but needs a ${usd(UM.plate)} printing plate. Regular customers who cannot be served next month are lost sales. Ignore tax.`,
    steps: [
      { id: 'f12-m2-9a', type: 'num', kind: 'applied', prompt: 'By how much would accepting the order raise profit ($)?',
        answer: um.gain, check: () => 2_000 * 6 - 1_200 - 800 * 11, unit: '$', places: 0, tol: 0.5,
        wrong: [
          { value: um.revenue - um.incrementalCost, say: 'That assumes spare capacity for the whole order. Only 1,200 umbrellas can be made without turning regular customers away.' },
          { value: um.gain - UM.commission * UM.order, say: 'That charges the order the $2 commission, which it does not pay.' },
        ] },
      { id: 'f12-m2-9b', type: 'num', kind: 'applied', prompt: 'What is the lowest price an umbrella at which the order would not reduce profit ($)?',
        answer: um.minimumPrice, check: () => 11 + (1_200 + 8_800) / 2_000, unit: '$', places: 2, tol: 0.005,
        wrong: [
          { value: umVar + UM.plate / UM.order, say: 'That is the floor with spare capacity. Add the contribution lost on the 800 regular umbrellas displaced.' },
          { value: umVar + UM.plate / UM.order + UM.price - UM.variable, say: 'That charges every umbrella in the order for a displaced sale. Only 800 of the 2,000 displace one.' },
        ] },
    ],
    solution: `Spare capacity is ${n(UM.capacity - UM.regular)}, so the order displaces ${n(umLost)} regular umbrellas, each with a contribution of ${UM.price} − ${UM.variable} = ${usd(UM.price - UM.variable)}: ${usd(um.displaced)}. The order earns ${n(UM.order)} × (${UM.offer} − ${umVar}) − ${n(UM.plate)} = ${usd(um.revenue - um.incrementalCost)}, so profit rises by ${usd(um.gain)}. The floor price is ${umVar} + (${n(UM.plate)} + ${n(um.displaced)}) ÷ ${n(UM.order)} = ${usd(um.minimumPrice, 2)}.`,
  },
  {
    id: 'f12-m2-10', lesson: 'relevant-costs-for-decisions', type: 'num', kind: 'applied',
    prompt: `A costume workshop (fictional) has ${CO.capacity} hours on its embroidery machine next month. The table shows what it could sell. Everything else is in ample supply. What is the largest total contribution it can earn ($)?`,
    data: { table: { head: ['Costume', 'Contribution each ($)', 'Machine hours each', 'Most it can sell'], rows: CO.products.map((p) => [p.name[0].toUpperCase() + p.name.slice(1), n(p.cm), String(p.use), n(p.maxDemand)]) } },
    answer: co.contribution, check: () => 120 * 36 + 100 * 45 + 25 * 50, unit: '$', places: 0, tol: 0.5,
    wrong: [
      { value: coByCm, say: 'That makes the costumes with the highest contribution each first. The machine is what runs out, so rank by contribution per machine hour.' },
      { value: CO.products.reduce((s, p) => s + p.cm * p.maxDemand, 0), say: 'That meets all the demand, which needs 215 machine hours.' },
    ],
    solution: `Contribution per machine hour: cloaks 36 ÷ 0.5 = ${usd(coPlan.cloaks.cmPerResource)}, uniforms 45 ÷ 0.75 = ${usd(coPlan.uniforms.cmPerResource)}, gowns ${usd(coPlan.gowns.cmPerResource)}. Make all 120 cloaks (60 hours) and all 100 uniforms (75 hours); the last 25 hours make ${n(coPlan.gowns.units)} gowns. Contribution = 4,320 + 4,500 + 1,250 = ${usd(co.contribution)}. Gowns earn the most each and still come last.`,
  },
  {
    id: 'f12-m2-11', lesson: 'relevant-costs-for-decisions', type: 'num', kind: 'applied',
    prompt: `A ferry line (fictional) reports a ${usd(FE.own + FE.shared - FE.contribution)} loss on its Sunday sailings: contribution ${usd(FE.contribution)}, less ${usd(FE.own)} for a Sunday crew and mooring that would end with the sailings, less ${usd(FE.shared)} of the company’s office and dock costs allocated by sailing days. Without Sundays it would also sell fewer weekend passes, losing ${usd(FE.passes)} of contribution on other days. By how much would dropping Sundays <b>reduce</b> the company’s annual profit ($)?`,
    answer: -fe.change, check: () => 61_000 - 44_000 + 8_000, unit: '$', places: 0, tol: 0.5,
    wrong: [
      { value: FE.contribution - FE.own, say: 'That leaves out the weekend passes. Contribution lost on other days counts too.' },
      { value: FE.contribution + FE.passes - FE.own - FE.shared, say: 'That counts the allocated office and dock costs as saved. They would be shared out among the other sailings instead.' },
    ],
    solution: `Lost: ${usd(FE.contribution)} of Sunday contribution and ${usd(FE.passes)} on passes. Saved: only the ${usd(FE.own)} that ends with the sailings. Profit falls by ${n(FE.contribution)} + ${n(FE.passes)} − ${n(FE.own)} = ${usd(-fe.change)}. The reported loss comes from ${usd(FE.shared)} of costs that would not go away.`,
  },
  {
    id: 'f12-m2-12', lesson: 'relevant-costs-for-decisions', type: 'mc', kind: 'applied',
    prompt: 'A museum (fictional) has spent $180,000 on its own visitor app. Finishing it would cost $40,000 more and bring in $55,000. Instead it could license a ready-made app for $25,000 that would bring in $50,000. The half-built app has no other use. What should it do?',
    options: [
      'Finish its own app, or the $180,000 will have been wasted',
      'Finish its own app, since that brings in $5,000 more from visitors',
      'License the ready-made app, which leaves it $10,000 better off',
      'Do neither, as neither choice recovers the $180,000',
    ],
    answer: 2,
    feedback: {
      0: 'The $180,000 is gone whichever way it chooses: a sunk cost.',
      1: 'It also costs $15,000 more from here. Compare what each choice adds, benefits less future costs.',
      3: 'Both choices add to what the museum has today. The $180,000 is the same under all three.',
    },
    solution: 'Only future costs and benefits that differ matter. Finishing adds 55,000 − 40,000 = $15,000; the ready-made app adds 50,000 − 25,000 = $25,000, which is $10,000 more. The $180,000 is sunk, and letting it decide is the sunk cost fallacy.',
  },
];
