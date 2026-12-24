// assess-m1.js — F12 module 1 test: Costs and how they behave (managerial-accounting-and-cost-concepts, cost-behaviour,
// cost-volume-profit). No hints; full solutions shown on review. Larkwater Kayaks, Halden Studio, Pinfold Toys and every
// other business and figure here are fictional and introduced here. Answers come from core/managerial.js or the
// constants below; each `check` is separate hand arithmetic.
import * as M from '../../../core/managerial.js?v=50';

const n = (x, d = 0) => x.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const usd = (x, d = 0) => `${x < 0 ? '−' : ''}$${n(Math.abs(x), d)}`;
const pc = (x, d = 1) => (x * 100).toFixed(d);

// Larkwater Kayaks: working back from cost of goods sold
const LK = { cogs: 350_000, fg0: 31_000, fg1: 25_000, wip0: 14_000, wip1: 17_000, labour: 96_000, overhead: 118_000 };
const lkCogm = LK.cogs + LK.fg1 - LK.fg0, lkAdded = lkCogm + LK.wip1 - LK.wip0, lkMaterials = lkAdded - LK.labour - LK.overhead;
// Pinfold Toys: fixed overhead in stock after a short year
const PT = { fixed: 500_000, normal: 100_000, made: 60_000, sold: 48_000 };
const ptRate = M.predeterminedRate({ budgetOverhead: PT.fixed, budgetBase: PT.normal }), ptLeft = PT.made - PT.sold, ptStock = ptLeft * ptRate;
// a dental clinic's sterilising costs, with one odd month
const DC = [['January', 420, 2_940], ['February', 380, 2_780], ['March', 510, 3_290], ['April', 560, 3_500], ['May', 600, 5_960], ['June', 470, 3_140]];
const dcRepair = 2_300, dcAt = 500;
const dcPts = (rows) => rows.map(([, x, y]) => ({ x, y }));
const dcFit = M.highLow(dcPts(DC.filter(([m]) => m !== 'May'))), dcOdd = M.highLow(dcPts(DC));
// a nursery's carers
const NU = { step: 8, cost: 2_900, before: 43, after: 52 };
const nuCost = M.stepCost({ step: NU.step, costPerStep: NU.cost });
// guided kayak tours on a harbour
const TR = { price: 48, variable: 18, fixed: 81_000, after: 27_000, tax: 0.25, plan: 3_600 };
const trBE = M.breakEvenUnits(TR), trTarget = M.targetVolume({ ...TR, targetProfit: TR.after, taxRate: TR.tax });
const trMos = M.marginOfSafety({ sales: TR.plan, breakEven: trBE });
// a climbing wall's sales mix
const CW = { fixed: 153_000, products: [{ name: 'day passes', price: 15, variable: 3, mix: 4 }, { name: 'coached lessons', price: 55, variable: 18, mix: 1 }] };
const cw = M.multiProductBreakEven(CW), cwLessons = cw.byProduct[1].units;
const cwCm = CW.products.map((p) => p.price - p.variable);

export const items = [
  {
    id: 'f12-m1-1', lesson: 'managerial-accounting-and-cost-concepts', type: 'steps', kind: 'applied',
    prompt: `Larkwater Kayaks (fictional) lost its purchasing records, but its accounts for the year show cost of goods sold of ${usd(LK.cogs)}; finished goods of ${usd(LK.fg0)} at the start and ${usd(LK.fg1)} at the end; work in process of ${usd(LK.wip0)} at the start and ${usd(LK.wip1)} at the end; direct labour of ${usd(LK.labour)}; and manufacturing overhead of ${usd(LK.overhead)}. Work backwards.`,
    steps: [
      { id: 'f12-m1-1a', type: 'num', kind: 'applied', prompt: 'What was the cost of goods manufactured ($)?',
        answer: lkCogm, check: () => 350_000 - 31_000 + 25_000, unit: '$', places: 0, tol: 0.5,
        wrong: [{ value: LK.cogs + LK.fg0 - LK.fg1, say: 'The stock movement is the wrong way round. Finished goods fell, so more was sold than was finished: the cost of goods manufactured is below cost of goods sold.' }] },
      { id: 'f12-m1-1b', type: 'num', kind: 'applied', prompt: 'What was the cost of the direct materials used ($)?',
        answer: lkMaterials, check: () => 350_000 - 31_000 + 25_000 + 17_000 - 14_000 - 96_000 - 118_000, unit: '$', places: 0, tol: 0.5,
        wrong: [
          { value: lkCogm - LK.labour - LK.overhead, say: 'That leaves out the change in work in process. Costs added in the year = cost of goods manufactured + closing − opening work in process.' },
          { value: LK.cogs - LK.labour - LK.overhead, say: 'That takes labour and overhead straight off cost of goods sold, ignoring both stock changes.' },
        ] },
    ],
    solution: `Cost of goods sold = opening finished goods + cost of goods manufactured − closing finished goods, so cost of goods manufactured = ${n(LK.cogs)} + ${n(LK.fg1)} − ${n(LK.fg0)} = ${usd(lkCogm)}. The costs added in the year = ${n(lkCogm)} + ${n(LK.wip1)} − ${n(LK.wip0)} = ${usd(lkAdded)}; less labour and overhead, direct materials used were ${n(lkAdded)} − ${n(LK.labour)} − ${n(LK.overhead)} = ${usd(lkMaterials)}.`,
  },
  {
    id: 'f12-m1-2', lesson: 'managerial-accounting-and-cost-concepts', type: 'classify', kind: 'conceptual',
    prompt: 'A language school (fictional) runs fourteen courses in one building. Taking its Tuesday-evening Spanish course as the cost object, is each cost direct or indirect?',
    categories: ['Direct', 'Indirect'],
    items: ['The receptionist’s salary', 'The Spanish teacher’s hourly pay for the Tuesday class', 'Workbooks bought for that class', 'Heating for the building', 'The entry fee the school pays for each Tuesday student’s Spanish exam'],
    answer: [1, 0, 0, 1, 0],
    solution: 'A cost is direct if it can be traced to the cost object economically. The class’s own teaching hours, workbooks and exam fees can be. Reception and heating serve all fourteen courses, so they are indirect to any one of them, although both would be direct if the cost object were the whole school.',
  },
  {
    id: 'f12-m1-3', lesson: 'managerial-accounting-and-cost-concepts', type: 'mc', kind: 'applied',
    prompt: 'Halden Studio (fictional) keeps its film props in a back room it owns. It spent $30,000 fitting the room out three years ago and charges $6,000 a year of depreciation on the fit-out. A neighbour would rent the room, as it is, for $900 a month. What is the opportunity cost of keeping the props there for a year?',
    options: ['$6,000, the depreciation for the year', '$10,800, the rent given up', '$0, since the studio pays nobody for the room', '$16,800, the rent given up plus the depreciation'],
    answer: 1,
    feedback: {
      0: 'Depreciation spreads a cost already paid. It would be charged whether the room held props or a tenant.',
      2: 'An opportunity cost needs no payment: it is the benefit given up by not choosing the alternative.',
      3: 'The depreciation is there under both choices, so it is not given up. Only the rent is.',
    },
    solution: 'An opportunity cost is the benefit given up by choosing one use over another: 12 × $900 = $10,800 of rent. It never appears in the ledger. The fit-out is a sunk cost, and its depreciation goes on whichever way the room is used.',
  },
  {
    id: 'f12-m1-4', lesson: 'managerial-accounting-and-cost-concepts', type: 'num', kind: 'numerical',
    prompt: `Pinfold Toys (fictional) has fixed production overhead of ${usd(PT.fixed)} a year and a normal capacity of ${n(PT.normal)} toys. A strike cut this year’s output to ${n(PT.made)} toys, of which ${n(PT.sold)} were sold; there was no opening stock. Under IAS 2, how much fixed production overhead is in the closing inventory ($)?`,
    answer: ptStock, check: () => 12_000 * 5, unit: '$', places: 0, tol: 0.5,
    wrong: [
      { value: PT.fixed / PT.made * ptLeft, say: 'That spreads the overhead over the toys actually made. The amount per unit is based on normal capacity and is not raised because output was low.' },
      { value: PT.fixed - PT.made * ptRate, say: 'That is the overhead not allocated to any toy. It is an expense of the year, not part of inventory.' },
    ],
    solution: `The rate rests on normal capacity: ${usd(PT.fixed)} ÷ ${n(PT.normal)} = ${usd(ptRate, 2)} a toy. Closing inventory holds ${n(PT.made)} − ${n(PT.sold)} = ${n(ptLeft)} toys, so ${n(ptLeft)} × ${usd(ptRate, 2)} = ${usd(ptStock)}. The ${usd(PT.fixed - PT.made * ptRate)} never allocated is expensed this year: the strike did not make the toys more valuable.`,
  },
  {
    id: 'f12-m1-5', lesson: 'cost-behaviour', type: 'steps', kind: 'applied',
    prompt: `A dental clinic (fictional) recorded the patients it treated and its sterilising costs for six months. May’s cost includes ${usd(dcRepair)} for an emergency repair after a burst pipe, which has nothing to do with the number of patients. Leave May out and use the high-low method.`,
    data: { table: { head: ['Month', 'Patients', 'Sterilising cost ($)'], rows: DC.map(([m, x, y]) => [m, n(x), n(y)]) } },
    steps: [
      { id: 'f12-m1-5a', type: 'num', kind: 'numerical', prompt: 'What is the variable cost a patient ($, 2 decimals)?',
        answer: dcFit.variable, check: () => (3_500 - 2_780) / (560 - 380), unit: '$', places: 2, tol: 0.005,
        wrong: [{ value: Math.round(dcOdd.variable * 100) / 100, say: 'That uses May as the high point, so the repair is counted as if patients had caused it.' }] },
      { id: 'f12-m1-5b', type: 'num', kind: 'numerical', prompt: `What cost does the formula predict for a normal month with ${dcAt} patients ($)?`,
        answer: dcFit.fixed + dcFit.variable * dcAt, check: () => 3_500 - 4 * (560 - 500), unit: '$', places: 0, tol: 0.5,
        wrong: [{ value: dcFit.variable * dcAt, say: 'That is the variable part only. Add the fixed cost of the month.' }] },
    ],
    solution: `Without May, the busiest month is April (560 patients, $3,500) and the quietest February (380, $2,780). Variable cost = (3,500 − 2,780) ÷ (560 − 380) = ${usd(dcFit.variable, 2)} a patient; fixed cost = 3,500 − 560 × ${dcFit.variable.toFixed(2)} = ${usd(dcFit.fixed)} a month. At ${dcAt} patients: ${n(dcFit.fixed)} + ${dcAt} × ${dcFit.variable.toFixed(2)} = ${usd(dcFit.fixed + dcFit.variable * dcAt)}. (Taking the ${usd(dcRepair)} repair out of May’s cost instead gives the same line.) High-low rests on two points, so one odd month can ruin it.`,
  },
  {
    id: 'f12-m1-6', lesson: 'cost-behaviour', type: 'num', kind: 'numerical',
    prompt: `A nursery (fictional) must have one carer for every ${NU.step} children or part of ${NU.step}. Each carer costs ${usd(NU.cost)} a month. Enrolment grows from ${NU.before} children to ${NU.after}. By how much does the monthly cost of carers rise ($)?`,
    answer: nuCost(NU.after) - nuCost(NU.before), check: () => (7 - 6) * 2_900, unit: '$', places: 0, tol: 0.5,
    wrong: [
      { value: (NU.after - NU.before) / NU.step * NU.cost, say: 'That treats carers as a variable cost. They are hired whole: the cost moves in steps.' },
      { value: 2 * NU.cost, say: `Count the steps at each level: ${NU.before} children already need six carers, not five.` },
    ],
    solution: `${NU.before} ÷ ${NU.step} = ${(NU.before / NU.step).toFixed(2)}, so six carers; ${NU.after} ÷ ${NU.step} = ${(NU.after / NU.step).toFixed(2)}, so seven. One more carer costs ${usd(nuCost(NU.after) - nuCost(NU.before))} a month. Nine children more, one step: from 49 to 56 children the next arrivals would add no carer cost at all.`,
  },
  {
    id: 'f12-m1-7', lesson: 'cost-behaviour', type: 'mc', kind: 'applied',
    prompt: 'Bookings at a touring theatre company (fictional) have fallen, and it needs to cut fixed costs within the next three months without reducing the number of shows it can stage. Which cost is the best candidate?',
    options: ['Rent on its warehouse, under a lease with four years left', 'Depreciation on its lighting rig', 'Next quarter’s poster and radio campaign', 'The fuel its lorries burn on each trip'],
    answer: 2,
    feedback: {
      0: 'The lease is a committed fixed cost: it cannot be cut quickly, and the company needs somewhere to keep its sets.',
      1: 'Depreciation is committed by the purchase of the rig. Changing it means selling the rig, which would cut capacity.',
      3: 'Fuel varies with the number of trips, so it is not a fixed cost at all.',
    },
    solution: 'Advertising is a discretionary fixed cost: management decides it each period and can cut it quickly without changing capacity. Leases and depreciation are committed by past decisions about capacity. Cutting advertising is easy, which is not the same as wise: with bookings already falling, the company should ask what the campaign brings in.',
  },
  {
    id: 'f12-m1-8', lesson: 'cost-behaviour', type: 'mc', kind: 'conceptual',
    prompt: 'A mail-order florist (fictional) regresses its monthly packing cost on two measures of activity, one at a time. On the number of orders, R² is 0.34; on the number of stems packed, 0.91. Both slopes are positive. What does this suggest?',
    options: [
      'Stems explain packing cost better, so budget it on stems',
      'Orders have the lower R², so each order costs less to pack than each stem',
      'About 91% of packing cost is variable and the other 9% is fixed',
      'Packing cost is fixed, because the two measures give different answers',
    ],
    answer: 0,
    feedback: {
      1: 'R² measures how well the line fits, not the size of the cost. The slope is the cost per unit of activity.',
      2: 'R² is the share of the month-to-month variation that the line explains. The split between fixed and variable comes from the intercept and the slope.',
      3: 'A high R² with a positive slope means the cost does move with activity.',
    },
    solution: 'R² is the share of the variation in cost that the line explains. Stems explain 91% of the month-to-month movement and orders only 34%, so stems are the better activity measure, and that makes sense: a bouquet of forty stems takes longer to pack than one of ten. Check that the driver is plausible as well as well fitted.',
  },
  {
    id: 'f12-m1-9', lesson: 'cost-volume-profit', type: 'steps', kind: 'applied',
    prompt: `A company (fictional) runs guided boat tours in a six-month season. A ticket is ${usd(TR.price)}; each guest costs ${usd(TR.variable)} in booking fees, food and harbour dues. Fixed costs are ${usd(TR.fixed)} a season. It pays income tax at ${pc(TR.tax, 0)}%.`,
    steps: [
      { id: 'f12-m1-9a', type: 'num', kind: 'numerical', prompt: 'How many guests must it carry in a season to break even?',
        answer: trBE, check: () => 81_000 / 30, unit: 'guests', places: 0, tol: 0.5,
        wrong: [{ value: TR.fixed / TR.price, say: 'That divides by the ticket price. Only the contribution, the price less the variable cost, is left to cover fixed costs.' }] },
      { id: 'f12-m1-9b', type: 'num', kind: 'applied', prompt: `How many guests give it ${usd(TR.after)} of profit after tax?`,
        answer: trTarget.units, check: () => (81_000 + 36_000) / 30, unit: 'guests', places: 0, tol: 0.5,
        wrong: [
          { value: (TR.fixed + TR.after) / (TR.price - TR.variable), say: 'That earns $27,000 before tax. Gross the target up first: 27,000 ÷ (1 − 25%).' },
          { value: (TR.fixed + TR.after * (1 + TR.tax)) / (TR.price - TR.variable), say: 'Adding 25% to the target is not enough: tax takes 25% of the larger pre-tax figure. Divide by 0.75.' },
        ] },
      { id: 'f12-m1-9c', type: 'num', kind: 'numerical', prompt: `It plans for ${n(TR.plan)} guests. What is its margin of safety as a percentage of planned guests?`,
        answer: Math.round(trMos.ratio * 1000) / 10, check: () => (3_600 - 2_700) / 3_600 * 100, unit: '%', places: 1, tol: 0.05,
        wrong: [{ value: Math.round(trMos.units / trBE * 1000) / 10, say: 'That divides by the break-even volume. The margin of safety is measured against planned (or actual) sales.' }] },
    ],
    solution: `Contribution a guest = ${TR.price} − ${TR.variable} = ${usd(TR.price - TR.variable)}. Break-even = ${n(TR.fixed)} ÷ ${TR.price - TR.variable} = ${n(trBE)} guests. After-tax profit of ${usd(TR.after)} needs ${n(TR.after)} ÷ ${(1 - TR.tax).toFixed(2)} = ${usd(trTarget.pretax)} before tax: (${n(TR.fixed)} + ${n(trTarget.pretax)}) ÷ ${TR.price - TR.variable} = ${n(trTarget.units)} guests. Margin of safety = (${n(TR.plan)} − ${n(trBE)}) ÷ ${n(TR.plan)} = ${pc(trMos.ratio)}%: a quarter of the planned guests could stay away before the season made a loss.`,
  },
  {
    id: 'f12-m1-10', lesson: 'cost-volume-profit', type: 'num', kind: 'numerical',
    prompt: `A climbing wall (fictional) sells day passes at ${usd(CW.products[0].price)} (variable cost ${usd(CW.products[0].variable)}) and coached lessons at ${usd(CW.products[1].price)} (variable cost ${usd(CW.products[1].variable)}), always four passes for every lesson. Fixed costs are ${usd(CW.fixed)} a year. At break-even, how many <b>lessons</b> does it sell in a year?`,
    answer: cwLessons, check: () => 153_000 / (4 * 12 + 37), unit: 'lessons', places: 0, tol: 0.5,
    wrong: [
      { value: cw.units, say: 'That is the total number of passes and lessons. One in five of them is a lesson.' },
      { value: cw.units / 4, say: 'Four passes to one lesson makes five sales, so lessons are a fifth of the total, not a quarter.' },
      { value: Math.round(CW.fixed / cwCm[1]), say: 'That covers all the fixed costs from lessons alone. The passes sold with them contribute too.' },
    ],
    solution: `A bundle of four passes and one lesson contributes 4 × ${usd(cwCm[0])} + ${usd(cwCm[1])} = ${usd(4 * cwCm[0] + cwCm[1])}, a weighted average of ${usd(cw.weightedCm, 2)} a sale. Break-even = ${n(CW.fixed)} ÷ ${cw.weightedCm.toFixed(2)} = ${n(cw.units)} sales, of which a fifth, ${n(cwLessons)}, are lessons. If customers moved towards passes, the break-even total would rise.`,
  },
  {
    id: 'f12-m1-11', lesson: 'cost-volume-profit', type: 'mc', kind: 'applied',
    prompt: 'Two parcel couriers (fictional) each earn $60,000 on sales of $500,000. Alder pays self-employed riders for each parcel. Beech owns its vans and pays salaried drivers. Next year both expect to lose 10% of their volume at unchanged prices. Whose operating income falls further, and why?',
    options: [
      'Alder’s, since its riders’ pay is a larger share of its sales',
      'Neither: with equal sales and equal income, equal losses follow',
      'Alder’s, since it has no vans to sell when parcels run short',
      'Beech’s, since more of its costs stay when volume falls',
    ],
    answer: 3,
    feedback: {
      0: 'That is why Alder’s falls less: riders’ pay drops with the parcels.',
      1: 'Income today is the same, but the cost structures are not. Income changes by the lost contribution, and Beech’s contribution per parcel is larger.',
      2: 'Selling assets is not part of operating income. What matters is how much cost disappears with the volume.',
    },
    solution: 'Beech has high fixed and low variable costs, so its contribution is large relative to its income: a high degree of operating leverage. Each lost parcel takes more contribution with it, and the vans and salaries remain. The same leverage would favour Beech if volume rose.',
  },
  {
    id: 'f12-m1-12', lesson: 'cost-volume-profit', type: 'multi', kind: 'conceptual',
    prompt: 'A manager plans to use a single break-even calculation (one price, one variable cost a unit, one total of fixed costs) for next year. Which facts would make its answer unreliable? Select all that apply.',
    options: [
      'Selling more than last year will need a price cut on every unit',
      'A second supervisor must be hired once output passes 80% of plan',
      'Fixed costs are much larger than variable costs',
      'The product is a service, so nothing is held in stock',
      'The two products it sells have different margins, and the mix is shifting',
    ],
    answer: [0, 1, 4],
    feedback: {
      2: 'Large fixed costs raise the break-even point and the operating leverage, but the calculation still holds.',
      3: 'No stock suits the model: it assumes that what is produced is sold.',
    },
    solution: 'CVP analysis assumes a constant price, a constant variable cost a unit, fixed costs that stay fixed over the range, and a constant sales mix. A price cut breaks the first, a second supervisor breaks the third, and a shifting mix breaks the last. High fixed costs and services break none of them.',
  },
];
