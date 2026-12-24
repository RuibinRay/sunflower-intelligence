// assess-final.js — F12 final assessment: 22 items, two for each lesson. No hints; full solutions shown on review.
// Applewood Catering and every other business and figure here are fictional and introduced
// here; the journal entry uses the course’s chart of accounts. Answers come from core/managerial.js; each `check` is
// separate hand arithmetic. Variances are asked for by size, with F or U given in words.
import * as M from '../../../core/managerial.js?v=52';

const n = (x, d = 0) => x.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const usd = (x, d = 0) => `${x < 0 ? '−' : ''}$${n(Math.abs(x), d)}`;
const pc = (x, d = 1) => (x * 100).toFixed(d);
const vr = (x, d = 0) => `${usd(Math.abs(x), d)}${M.fu(x) ? ` ${M.fu(x)}` : ''}`;
const p2 = (x) => Math.round(x * 1e4) / 100;

// a cordial bottler's year
const CB = { materials: 84_000, labour: 36_000, overhead: 60_000, wipRise: 5_000, bottles: 50_000 };
const cbCost = (CB.materials + CB.labour + CB.overhead - CB.wipRise) / CB.bottles;
// a mobile library's van
const ML = { fixed: 1_850, slope: 0.42, r2: 0.88, lo: 3_000, hi: 6_000, at: 5_200, far: 14_000 };
// a sailing course's cost per place
const SC = { fixed: 8_000, variable: 10, at: 400, more: 600 };
const scUnit = M.mixedCost(SC)(SC.at) / SC.at, scMore = M.mixedCost(SC)(SC.more);
// a dry-ice maker choosing a machine
const DI = { a: { fixed: 48_000, variable: 1.50 }, b: { fixed: 20_000, variable: 2.90 }, plan: 26_000 };
const di = M.indifferencePoint(DI), diA = M.mixedCost(DI.a)(DI.plan), diB = M.mixedCost(DI.b)(DI.plan);
// a magazine's operating leverage
const MG = { mos: 0.20, fall: 0.06 };
const mgDol = 1 / MG.mos;
// a paint works on FIFO
const PW = { opening: { units: 800, completion: { materials: 1, conversion: 0.25 }, costs: { materials: 0, conversion: 0 } }, started: 5_000, closing: { units: 1_000, completion: { materials: 1, conversion: 0.3 } }, costs: { materials: 0, conversion: 49_000 } };
const pw = M.equivalentUnits({ ...PW, method: 'fifo' }), pwW = M.equivalentUnits({ ...PW, method: 'weighted' });
// Applewood Catering's wedding job
const AC = { hours: 22, wage: 26, rate: 13 };
const acJob = M.jobCost({ materials: 0, labourHours: AC.hours, labourRate: AC.wage, rate: AC.rate });
// one customer of an office-supplies wholesaler
const CU = { margin: 9_400, uses: [['Orders taken', 26, 85], ['Deliveries', 40, 60], ['Returns handled', 12, 120]] };
const cu = M.customerProfitability([{ name: 'customer', revenue: CU.margin, costs: CU.uses.reduce((s, [, q, r]) => s + q * r, 0) }]).rows[0].profit;
// a drone maker's carrying cases
const DM = { units: 4_000, variable: 9, avoidable: 10_000, allocated: 8_000, buy: 12.50, other: 7_000 };
const dm = M.makeOrBuy({ make: { variable: DM.variable, avoidableFixed: DM.avoidable }, buyPrice: DM.buy, units: DM.units, opportunityCost: DM.other });
// a tile maker's labour budget
const TL = { sales: [1_000, 1_200], ratio: 0.25, hours: 0.5 };
const tlProd = M.productionBudget({ sales: [TL.sales[0]], closingFinished: [TL.ratio * TL.sales[1]], openingFinished: TL.ratio * TL.sales[0] }).production[0];
// a helpline's monthly cost
const HL = { static: 52_000, fixed: 20_000, budget: 8_000, actual: 9_000, paid: 57_200 };
const hlFlex = HL.fixed + (HL.static - HL.fixed) / HL.budget * HL.actual;
// a pump maker's fixed overhead
const PM = { budget: 60_000, denominator: 12_000, output: 11_000, actual: 61_500 };
const pm = M.fixedOverheadVariances({ budget: PM.budget, actual: PM.actual, rate: PM.budget / PM.denominator, standardBaseForActualOutput: PM.output });
// a fruit cordial's two fruits
const FC = { perLitre: 1.25, litres: 3_920, inputs: [{ name: 'raspberry', sp: 4, stdShare: 0.6, actualQty: 3_200 }, { name: 'apple', sp: 2, stdShare: 0.4, actualQty: 1_800 }] };
const fc = M.mixYieldVariances({ inputs: FC.inputs, inputPerOutput: FC.perLitre, actualOutput: FC.litres });
// a packaging division and one project
const PK = { income: 90_000, assets: 500_000, pIncome: 21_000, pAssets: 150_000, rate: 0.10 };
const pk = M.projectAcceptance({ roiNow: PK.income / PK.assets, projectRoi: PK.pIncome / PK.pAssets, rate: PK.rate, income: PK.income, assets: PK.assets, projectIncome: PK.pIncome, projectAssets: PK.pAssets });

export const items = [
  {
    id: 'f12-fn-1', lesson: 'managerial-accounting-and-cost-concepts', type: 'num', kind: 'numerical',
    prompt: `A cordial bottler (fictional) used ${usd(CB.materials)} of direct materials this year, paid ${usd(CB.labour)} of direct labour and incurred ${usd(CB.overhead)} of manufacturing overhead. Work in process rose by ${usd(CB.wipRise)} over the year, and ${n(CB.bottles)} bottles were finished. What did a finished bottle cost ($, 2 decimals)?`,
    answer: cbCost, check: () => 175_000 / 50_000, unit: '$', places: 2, tol: 0.005,
    wrong: [
      { value: (CB.materials + CB.labour + CB.overhead) / CB.bottles, say: 'Some of this year’s costs are still in work in process. Take the increase off before dividing.' },
      { value: (CB.materials + CB.labour + CB.overhead + CB.wipRise) / CB.bottles, say: 'A rise in work in process means less was finished than was spent. Subtract it.' },
      { value: (CB.labour + CB.overhead) / CB.bottles, say: 'That is the conversion cost only. The bottle’s cost includes its materials.' },
    ],
    solution: `Costs added = ${n(CB.materials)} + ${n(CB.labour)} + ${n(CB.overhead)} = ${usd(CB.materials + CB.labour + CB.overhead)}; cost of goods manufactured = that less the ${usd(CB.wipRise)} rise in work in process = ${usd(CB.materials + CB.labour + CB.overhead - CB.wipRise)}. Divided by ${n(CB.bottles)} bottles: ${usd(cbCost, 2)}.`,
  },
  {
    id: 'f12-fn-2', lesson: 'managerial-accounting-and-cost-concepts', type: 'classify', kind: 'conceptual',
    prompt: 'A guitar maker (fictional) sorts its costs. Is each one a product cost or a period cost?',
    categories: ['Product cost', 'Period cost'],
    items: ['Heating the workshop where the bodies are glued', 'Rent of its city showroom', 'Polish and glue, too small to trace to each guitar', 'The workshop supervisor’s pay', 'Advertising in a music magazine'],
    answer: [0, 1, 0, 0, 1],
    solution: 'Everything needed to make the guitars is a product cost, including indirect materials, supervision and heating, which reach inventory through manufacturing overhead. The showroom and the advertising help to sell guitars already made, so they are period costs. Whether a cost is direct or indirect is a different question.',
  },
  {
    id: 'f12-fn-3', lesson: 'cost-behaviour', type: 'steps', kind: 'applied',
    prompt: `Least squares on two years of monthly records gives a mobile library’s (fictional) van cost as ${usd(ML.fixed)} + ${usd(ML.slope, 2)} × kilometres, with R² = ${ML.r2}. The months ranged from ${n(ML.lo)} to ${n(ML.hi)} km.`,
    steps: [
      { id: 'f12-fn-3a', type: 'num', kind: 'numerical', prompt: `What cost does the line predict for a month of ${n(ML.at)} km ($)?`,
        answer: Math.round(ML.fixed + ML.slope * ML.at), check: () => 1_850 + 2_184, unit: '$', places: 0, tol: 0.5,
        wrong: [
          { value: Math.round(ML.slope * ML.at), say: 'That is the variable part only. Add the fixed cost.' },
          { value: Math.round((ML.fixed + ML.slope * ML.at) * ML.r2), say: 'R² describes how well the line fits. It is not a discount on the prediction.' },
        ] },
      { id: 'f12-fn-3b', type: 'mc', kind: 'conceptual', prompt: `The council wants to use the line for a merged service of ${n(ML.far)} km a month. What is the main objection?`,
        options: [`R² of ${ML.r2} is too low for any forecast`, 'The line is untested so far outside the range', 'Fixed cost falls as the distance grows'],
        answer: 1,
        feedback: { 0: 'The line explains 88% of the variation, which is a good fit within its range.', 2: 'Total fixed cost does not fall with distance; the fixed cost a kilometre does.' } },
    ],
    solution: `${n(ML.fixed)} + ${ML.slope} × ${n(ML.at)} = ${usd(ML.fixed + ML.slope * ML.at)}. At ${n(ML.far)} km the service would probably need more vans, so the fixed cost could step up, and a line fitted between ${n(ML.lo)} and ${n(ML.hi)} km cannot show it. Those months are its relevant range.`,
  },
  {
    id: 'f12-fn-4', lesson: 'cost-behaviour', type: 'num', kind: 'applied',
    prompt: `A sailing school’s (fictional) report says a place on its course costs ${usd(scUnit)}, based on ${SC.at} places. Of that, ${usd(SC.variable)} varies with the number of places; the rest is a share of fixed costs. The manager budgets ${usd(SC.more * scUnit)} for ${SC.more} places. What should the budget be, if fixed costs do not change ($)?`,
    answer: scMore, check: () => 400 * 20 + 600 * 10, unit: '$', places: 0, tol: 0.5,
    wrong: [
      { value: scUnit * SC.at, say: 'That is the cost of 400 places. The extra 200 do have a variable cost.' },
      { value: SC.variable * SC.more, say: 'That leaves out the fixed costs.' },
    ],
    solution: `Fixed costs = ${SC.at} × (${scUnit} − ${SC.variable}) = ${usd(SC.fixed)}. For ${SC.more} places: ${n(SC.fixed)} + ${SC.more} × ${SC.variable} = ${usd(scMore)}. The report’s ${usd(scUnit)} holds only at ${SC.at} places; treating it as a variable cost overstates the budget by ${usd(SC.more * scUnit - scMore)}.`,
  },
  {
    id: 'f12-fn-5', lesson: 'cost-volume-profit', type: 'steps', kind: 'applied',
    prompt: `A dry-ice maker (fictional) can lease a large press (${usd(DI.a.fixed)} a year, ${usd(DI.a.variable, 2)} of variable cost a block) or a small one (${usd(DI.b.fixed)} a year, ${usd(DI.b.variable, 2)} a block). Either can meet demand.`,
    steps: [
      { id: 'f12-fn-5a', type: 'num', kind: 'numerical', prompt: 'At how many blocks a year do the two presses cost the same?',
        answer: Math.round(di.volume), check: () => 28_000 / 1.4, unit: 'blocks', places: 0, tol: 0.5,
        wrong: [{ value: Math.round(DI.a.fixed / DI.b.variable), say: 'Divide the difference in fixed costs by the difference in variable costs.' }] },
      { id: 'f12-fn-5b', type: 'num', kind: 'applied', prompt: `It expects to sell ${n(DI.plan)} blocks. How much a year does the cheaper press save ($)?`,
        answer: Math.round(diB - diA), check: () => 6_000 * 1.4, unit: '$', places: 0, tol: 0.5,
        wrong: [{ value: DI.a.fixed - DI.b.fixed, say: 'That is the difference in fixed costs. Compare the total costs at the volume expected.' }] },
    ],
    solution: `(${n(DI.a.fixed)} − ${n(DI.b.fixed)}) ÷ (${DI.b.variable.toFixed(2)} − ${DI.a.variable.toFixed(2)}) = ${n(di.volume)} blocks. At ${n(DI.plan)} blocks the large press costs ${usd(diA)} and the small one ${usd(diB)}: the large one saves ${usd(diB - diA)}. It also carries more operating leverage, so a drop below ${n(di.volume)} blocks would make it the dearer of the two.`,
  },
  {
    id: 'f12-fn-6', lesson: 'cost-volume-profit', type: 'num', kind: 'numerical',
    prompt: `A magazine’s (fictional) margin of safety is ${pc(MG.mos, 0)}% of its current sales. If the number of copies sold falls by ${pc(MG.fall, 0)}% and nothing else changes, by what percentage does operating income fall?`,
    answer: Math.round(mgDol * MG.fall * 1000) / 10, check: () => 6 / 0.2, unit: '%', places: 1, tol: 0.05,
    wrong: [
      { value: MG.fall * 100, say: 'Income falls faster than sales, because fixed costs stay.' },
      { value: Math.round(MG.fall / (1 - MG.mos) * 1000) / 10, say: 'The degree of operating leverage is 1 ÷ the margin of safety, not 1 ÷ the rest.' },
    ],
    solution: `Degree of operating leverage = 1 ÷ margin of safety = 1 ÷ ${MG.mos.toFixed(2)} = ${mgDol.toFixed(0)}. Income falls by ${mgDol.toFixed(0)} × ${pc(MG.fall, 0)}% = ${pc(mgDol * MG.fall, 0)}%. At a fall of ${pc(MG.mos, 0)}% it would reach zero, which is what the margin of safety means.`,
  },
  {
    id: 'f12-fn-7', lesson: 'job-and-process-costing', type: 'num', kind: 'numerical',
    prompt: `A paint works (fictional) uses the FIFO method. In May it opened with ${n(PW.opening.units)} litres in process, ${pc(PW.opening.completion.conversion, 0)}% converted, started ${n(PW.started)} litres and closed with ${n(PW.closing.units)} litres, ${pc(PW.closing.completion.conversion, 0)}% converted. Nothing was lost. May’s conversion costs were ${usd(PW.costs.conversion)}. What was the conversion cost per equivalent litre ($, 2 decimals)?`,
    answer: Math.round(pw.costPerEu.conversion * 100) / 100, check: () => 49_000 / (4_800 - 200 + 300), unit: '$', places: 2, tol: 0.005,
    wrong: [
      { value: Math.round(pwW.costPerEu.conversion * 100) / 100, say: 'That divides by the weighted-average units, which include the work done on the opening litres in April.' },
      { value: Math.round(PW.costs.conversion / 4_800 * 100) / 100, say: 'That divides by the litres completed. Allow for the partly finished litres at each end of the month.' },
    ],
    solution: `Completed = ${n(PW.opening.units)} + ${n(PW.started)} − ${n(PW.closing.units)} = ${n(pw.physical.completed)} litres. May’s own work = ${n(pw.physical.completed)} − 25% × ${n(PW.opening.units)} (done in April) + 30% × ${n(PW.closing.units)} = ${n(pw.eu.conversion)} equivalent litres. ${usd(PW.costs.conversion)} ÷ ${n(pw.eu.conversion)} = ${usd(pw.costPerEu.conversion, 2)}. FIFO keeps May’s cost separate from April’s, which suits judging May.`,
  },
  {
    id: 'f12-fn-8', lesson: 'job-and-process-costing', type: 'journal', kind: 'applied', chart: 'f12', date: '2030-05-18',
    prompt: `Applewood Catering (fictional) uses the same accounts as Lantern’s kitchen. On 18 May 2030 its cooks finish ${AC.hours} hours on a wedding job. They are owed ${usd(AC.wage)} an hour, and kitchen overhead is applied at ${usd(AC.rate)} a cook hour. Record the labour and the overhead on the job in one entry.`,
    accounts: ['Work in Process—Catering Jobs', 'Wages Payable', 'Kitchen Overhead', 'Wages Expense', 'Cost of Services', 'Cash'],
    lines: [{ acct: 'Work in Process—Catering Jobs', dr: acJob.total }, { acct: 'Wages Payable', cr: AC.hours * AC.wage }, { acct: 'Kitchen Overhead', cr: AC.hours * AC.rate }],
    solution: `Debit Work in Process—Catering Jobs ${usd(acJob.total)}; credit Wages Payable ${AC.hours} × ${AC.wage} = ${usd(AC.hours * AC.wage)} and Kitchen Overhead ${AC.hours} × ${AC.rate} = ${usd(AC.hours * AC.rate)}. The overhead credit is an application at the predetermined rate; the actual overhead is debited to the same account as it is incurred, and the difference is closed at the year end. The cost reaches Cost of Services when the wedding has taken place.`,
  },
  {
    id: 'f12-fn-9', lesson: 'activity-based-costing', type: 'num', kind: 'applied',
    prompt: `An office-supplies wholesaler (fictional) earned ${usd(CU.margin)} of gross margin from one customer last year. The table shows what serving it took. What did the customer contribute after the cost of serving it ($)?`,
    data: { table: { head: ['Activity', 'Used by this customer', 'Rate ($)'], rows: CU.uses.map(([k, q, r]) => [k, n(q), n(r)]) } },
    answer: cu, check: () => 9_400 - 2_210 - 2_400 - 1_440, unit: '$', places: 0, tol: 0.5,
    wrong: [
      { value: CU.margin - 26 * 85 - 40 * 60, say: 'The returns cost something too: twelve at $120.' },
      { value: CU.margin - cu, say: 'That is the cost of serving the customer. Take it off the gross margin.' },
    ],
    solution: `Cost to serve = 26 × 85 + 40 × 60 + 12 × 120 = ${usd(CU.margin - cu)}; ${n(CU.margin)} − ${n(CU.margin - cu)} = ${usd(cu)}. Nearly two-thirds of the margin goes on serving it. Fewer, larger orders would cut two of the three costs, and the returns deserve a question of their own.`,
  },
  {
    id: 'f12-fn-10', lesson: 'activity-based-costing', type: 'mc', kind: 'applied',
    prompt: 'A testing laboratory (fictional) charges the company’s departments its full cost divided by the tests it runs. Two departments switch to an outside laboratory, the charge per test rises, and a third is now thinking of leaving. What should change?',
    options: [
      'The laboratory should raise its charge now, before more departments leave',
      'Every department should be made to use the laboratory, whatever it charges',
      'The charge should fall to the variable cost of the reagents in each test',
      'The rate should rest on practical capacity, with idle time shown apart',
    ],
    answer: 3,
    feedback: {
      0: 'That speeds up the spiral: each rise sends more work outside.',
      1: 'That hides the laboratory’s cost and leaves the rate rising with every fall in volume.',
      2: 'That recovers none of the laboratory’s staff and equipment, which the tests do use.',
    },
    solution: 'Dividing the whole cost by the tests actually run charges the remaining users for capacity that others have stopped using, so the rate rises and volume falls again. A rate on practical capacity charges each department for what it uses. The cost of unused capacity is reported separately, for management to fill or cut.',
  },
  {
    id: 'f12-fn-11', lesson: 'relevant-costs-for-decisions', type: 'steps', kind: 'applied',
    prompt: `A drone maker (fictional) makes ${n(DM.units)} carrying cases a year at a variable cost of ${usd(DM.variable)} each, with ${usd(DM.avoidable)} of fixed costs that would end with the cases and ${usd(DM.allocated)} of allocated factory rent. A supplier offers them at ${usd(DM.buy, 2)}. If it bought, it could use the space for a product earning ${usd(DM.other)} a year.`,
    steps: [
      { id: 'f12-fn-11a', type: 'num', kind: 'applied', prompt: 'By how much would buying raise annual profit ($)?',
        answer: -dm.advantage, check: () => 36_000 + 10_000 + 7_000 - 50_000, unit: '$', places: 0, tol: 0.5,
        wrong: [
          { value: DM.units * DM.variable + DM.avoidable - DM.units * DM.buy, say: 'That leaves out the space. Making the cases gives up $7,000 a year.' },
          { value: -dm.advantage + DM.allocated, say: 'That counts the allocated rent as saved. The factory’s rent does not change.' },
        ] },
      { id: 'f12-fn-11b', type: 'num', kind: 'applied', prompt: 'What is the most it should pay for a case ($, 2 decimals)?',
        answer: dm.maxBuyPrice, check: () => 53_000 / 4_000, unit: '$', places: 2, tol: 0.005,
        wrong: [{ value: DM.variable + DM.avoidable / DM.units, say: 'That is the avoidable cost of a case. Add what the space could earn, spread over the cases.' }] },
    ],
    solution: `Making costs ${n(DM.units)} × ${DM.variable} + ${n(DM.avoidable)} = ${usd(DM.units * DM.variable + DM.avoidable)} and gives up ${usd(DM.other)}: ${usd(DM.units * DM.variable + DM.avoidable + DM.other)} in all, against ${usd(DM.units * DM.buy)} to buy. Buying gains ${usd(-dm.advantage)}. The most it should pay is ${n(DM.units * DM.variable + DM.avoidable + DM.other)} ÷ ${n(DM.units)} = ${usd(dm.maxBuyPrice, 2)}. Quality and the supplier’s reliability are worth checking before giving up the ability to make them.`,
  },
  {
    id: 'f12-fn-12', lesson: 'relevant-costs-for-decisions', type: 'multi', kind: 'conceptual',
    prompt: 'An airline (fictional) has a leased plane standing idle every evening and is deciding whether to add a late flight with it. Which of these matter to the decision? Select all that apply.',
    options: [
      'Fuel for the late flight',
      'The monthly lease on the plane',
      'Overtime for the crew who would fly it',
      'A share of head-office costs, charged per flight',
      'Passengers who would switch from the airline’s own afternoon flight',
      'The landing fee at the destination',
    ],
    answer: [0, 2, 4, 5],
    feedback: {
      1: 'The lease is paid whether or not the plane flies in the evening.',
      3: 'Head office costs the same in total. Another flight only shares it differently.',
    },
    solution: 'Relevant items are in the future and differ between flying and not flying: fuel, overtime, the landing fee, and the contribution lost when passengers move from the afternoon flight. The lease and head office stay the same, so they cannot decide it, even though a full-cost report would charge both to the late flight.',
  },
  {
    id: 'f12-fn-13', lesson: 'master-budget', type: 'num', kind: 'numerical',
    prompt: `A tile maker (fictional) expects to sell ${n(TL.sales[0])} boxes in June and ${n(TL.sales[1])} in July. It ends every month with ${pc(TL.ratio, 0)}% of the next month’s sales in stock, and did so in May. A box takes ${TL.hours} labour hours. How many labour hours should June’s budget hold?`,
    answer: tlProd * TL.hours, check: () => (1_000 + 300 - 250) / 2, unit: 'hours', places: 0, tol: 0.5,
    wrong: [
      { value: TL.sales[0] * TL.hours, say: 'That is the labour in the boxes sold. June must also build up stock for July.' },
      { value: (TL.sales[0] + TL.ratio * TL.sales[1]) * TL.hours, say: 'June opens with 250 boxes already made. Take them off.' },
    ],
    solution: `June’s production = ${n(TL.sales[0])} + ${pc(TL.ratio, 0)}% × ${n(TL.sales[1])} − ${pc(TL.ratio, 0)}% × ${n(TL.sales[0])} = ${n(tlProd)} boxes; ${n(tlProd)} × ${TL.hours} = ${n(tlProd * TL.hours)} hours. The labour budget follows production, not sales.`,
  },
  {
    id: 'f12-fn-14', lesson: 'master-budget', type: 'mc', kind: 'applied',
    prompt: 'A fast-growing toy importer (fictional) budgets a larger profit every month, yet its cash budget shows the line of credit growing every month too. Its loans, equipment and margins do not change. What is the likeliest reason?',
    options: [
      'Stock and wages are paid for before customers pay',
      'Depreciation takes more cash as sales grow',
      'The budgeted profit must contain an arithmetic error',
      'Interest on the line is larger than the profit',
    ],
    answer: 0,
    feedback: {
      1: 'Depreciation is not a payment, and the equipment has not changed.',
      2: 'Profit and cash can move in opposite directions without any error.',
      3: 'Interest would have to be larger than profit in every month, and it would be a result of the borrowing, not its cause.',
    },
    solution: 'Each month it pays for next month’s larger stock while collecting last month’s smaller sales. The faster it grows, the wider that gap, so a profitable business can need more and more credit. The cash budget shows it in time to arrange the line, slow the growth or shorten collection.',
  },
  {
    id: 'f12-fn-15', lesson: 'flexible-budgets-and-variances', type: 'num', kind: 'numerical',
    prompt: `A helpline (fictional) budgeted ${usd(HL.static)} for a month of ${n(HL.budget)} calls, of which ${usd(HL.fixed)} is fixed. It took ${n(HL.actual)} calls and spent ${usd(HL.paid)}. What is the size of its flexible-budget variance ($)?`,
    answer: HL.paid - hlFlex, check: () => 57_200 - (20_000 + 4 * 9_000), unit: '$', places: 0, tol: 0.5,
    wrong: [
      { value: HL.paid - HL.static, say: 'That compares 9,000 calls with a budget for 8,000.' },
      { value: Math.abs(HL.paid - HL.static / HL.budget * HL.actual), say: 'That flexes the fixed cost as well. Only the variable part grows with calls.' },
    ],
    solution: `Variable cost = (${n(HL.static)} − ${n(HL.fixed)}) ÷ ${n(HL.budget)} = ${usd((HL.static - HL.fixed) / HL.budget)} a call. Flexible budget = ${n(HL.fixed)} + ${n(HL.actual)} × 4 = ${usd(hlFlex)}. The variance is ${n(HL.paid)} − ${n(hlFlex)} = ${vr(HL.paid - hlFlex)}. The other ${usd(hlFlex - HL.static)} of the overspend is the cost of answering more calls.`,
  },
  {
    id: 'f12-fn-16', lesson: 'flexible-budgets-and-variances', type: 'mc', kind: 'applied',
    prompt: 'A theatre manager (fictional) has time to look into one of these flexible-budget variances this month. Which should it be?',
    options: [
      'Business rates, $4,000 U: the city raised them for every venue',
      'Overtime, $900 U: the fifth month in a row, and larger each time',
      'Stationery, $1,000 F: a bill that arrived a week late',
      'Cleaning, $300 U: small amounts either side of zero all year',
    ],
    answer: 1,
    feedback: {
      0: 'It is the largest, but the manager cannot change it. Update the budget.',
      2: 'It is only timing and will reverse next month.',
      3: 'It is small and shows no pattern.',
    },
    solution: 'Management by exception weighs more than size: whether the variance persists or is growing, and whether anyone can do something about it. Five rising months of overtime point to a cause (a vacancy, a roster, a longer show) that will go on costing money until somebody finds it.',
  },
  {
    id: 'f12-fn-17', lesson: 'standard-costing', type: 'num', kind: 'numerical',
    prompt: `A pump maker (fictional) budgets ${usd(PM.budget)} of fixed overhead and sets its rate on ${n(PM.denominator)} pumps. It made ${n(PM.output)} pumps and spent ${usd(PM.actual)} on fixed overhead. What is the size of the production-volume variance ($)?`,
    answer: Math.abs(pm.volume), check: () => 1_000 * 5, unit: '$', places: 0, tol: 0.5,
    wrong: [
      { value: Math.abs(pm.spending), say: 'That is the spending variance: actual less budgeted fixed overhead.' },
      { value: Math.abs(pm.total), say: 'That is the total under-applied overhead, spending and volume together.' },
    ],
    solution: `Rate = ${n(PM.budget)} ÷ ${n(PM.denominator)} = ${usd(PM.budget / PM.denominator)} a pump. Applied = ${n(PM.output)} × 5 = ${usd(pm.applied)}. Volume variance = ${n(PM.budget)} − ${n(pm.applied)} = ${vr(pm.volume)}. It says that ${n(PM.denominator - PM.output)} fewer pumps shared the fixed cost, not that more was spent; the overspending is the ${vr(pm.spending)} spending variance.`,
  },
  {
    id: 'f12-fn-18', lesson: 'standard-costing', type: 'steps', kind: 'applied',
    prompt: `A fruit cordial (fictional) should use ${FC.perLitre} kg of fruit a litre: 60% raspberry at a standard price of $4 a kg and 40% apple at $2. This week ${n(FC.litres)} litres took 3,200 kg of raspberry and 1,800 kg of apple.`,
    steps: [
      { id: 'f12-fn-18a', type: 'num', kind: 'numerical', prompt: 'How much more did the week’s fruit cost, at standard prices, because its mix was richer than the standard ($)?',
        answer: Math.round(Math.abs(fc.mix)), check: () => 200 * 4 - 200 * 2, unit: '$', places: 0, tol: 0.5,
        wrong: [{ value: Math.round(Math.abs(fc.usage)), say: 'That is the whole usage variance. Hold the total at 5,000 kg and change only the shares.' }] },
      { id: 'f12-fn-18b', type: 'num', kind: 'numerical', prompt: 'How much did the extra kilograms of fruit cost, priced at the standard mix ($)?',
        answer: Math.round(Math.abs(fc.yield)), check: () => (5_000 - 4_900) * 3.2, unit: '$', places: 0, tol: 0.5,
        wrong: [{ value: Math.round((fc.actualInput - fc.standardInput) * 3), say: 'That prices the extra fruit at the simple average of $4 and $2. Use the standard mix.' }] },
    ],
    solution: `At the standard mix 5,000 kg would hold 3,000 kg of raspberry and 2,000 kg of apple. Using 200 kg more raspberry and 200 kg less apple costs 200 × (4 − 2) = ${vr(fc.mix)}, the mix variance. The standard fruit for ${n(FC.litres)} litres is ${n(fc.standardInput)} kg, so 100 kg too much was used at the standard mix’s $3.20: ${vr(fc.yield)}, the yield variance. Together they make the usage variance of ${vr(fc.usage)}.`,
  },
  {
    id: 'f12-fn-19', lesson: 'responsibility-centres-and-transfer-pricing', type: 'steps', kind: 'applied',
    prompt: `A packaging division (fictional) earns ${usd(PK.income)} on average assets of ${usd(PK.assets)}. A new sealing line would need ${usd(PK.pAssets)} of assets and add ${usd(PK.pIncome)} of income a year. The company requires ${pc(PK.rate, 0)}%.`,
    steps: [
      { id: 'f12-fn-19a', type: 'num', kind: 'numerical', prompt: 'What would the division’s ROI be with the line (%, 2 decimals)?',
        answer: p2(pk.roiAfter), check: () => 111 / 650 * 100, unit: '%', places: 2, tol: 0.01,
        wrong: [
          { value: p2(PK.pIncome / PK.pAssets), say: 'That is the line’s own return. Add its income and assets to the division’s.' },
          { value: p2((PK.income / PK.assets + PK.pIncome / PK.pAssets) / 2), say: 'ROIs cannot be averaged simply. Divide total income by total assets.' },
        ] },
      { id: 'f12-fn-19b', type: 'num', kind: 'numerical', prompt: 'By how much would the division’s residual income change ($)?',
        answer: Math.round(pk.riChange), check: () => 21_000 - 15_000, unit: '$', places: 0, tol: 0.5,
        wrong: [{ value: PK.pIncome, say: 'Charge the line for its assets: 10% of $150,000.' }] },
      { id: 'f12-fn-19c', type: 'mc', kind: 'conceptual', prompt: 'If the division’s manager is judged on ROI alone, what is likely to happen?',
        options: ['The manager buys the line, as it earns more than 10%', 'The manager buys the line, as total income rises', 'The manager turns down a line the company wants'],
        answer: 2,
        feedback: { 0: 'The company’s 10% is not what an ROI-judged manager compares it with. The present ROI is.', 1: 'Income rises, but assets rise proportionally more, so ROI falls.' } },
    ],
    solution: `ROI now is ${pc(PK.income / PK.assets, 0)}%; with the line it is ${n(PK.income + PK.pIncome)} ÷ ${n(PK.assets + PK.pAssets)} = ${pc(pk.roiAfter, 2)}%. Residual income rises by ${n(PK.pIncome)} − ${pc(PK.rate, 0)}% × ${n(PK.pAssets)} = ${usd(pk.riChange)}. The line earns ${pc(PK.pIncome / PK.pAssets, 0)}%, more than the company requires and less than the division earns, which is exactly where ROI misleads.`,
  },
  {
    id: 'f12-fn-20', lesson: 'responsibility-centres-and-transfer-pricing', type: 'mc', kind: 'conceptual',
    prompt: 'A furniture company (fictional) cuts the price at which its sawmill supplies its workshop from $30 to $25 a board. The same number of boards moves, the workshop would never buy elsewhere, and both are taxed alike. What happens to the company’s profit?',
    options: [
      'It rises, since the workshop’s boards are cheaper',
      'Nothing: profit moves from the sawmill to the workshop',
      'It falls, since the sawmill earns $5 less on each board',
      'It rises or falls with the sawmill’s spare capacity',
    ],
    answer: 1,
    feedback: {
      0: 'The workshop gains $5 a board, and the sawmill loses the same $5.',
      2: 'True of the sawmill. The workshop gains what it loses.',
      3: 'Capacity matters for what the price should be. With the same boards moving, it does not change the total.',
    },
    solution: 'An internal price is income to one division and cost to the other, so it cancels in the company’s total. A transfer price changes company profit only when it changes a decision: how much is made, where it is bought, or (across borders) where profit is taxed. None of those changes here.',
  },
  {
    id: 'f12-fn-21', lesson: 'balanced-scorecard-and-control-systems', type: 'classify', kind: 'conceptual',
    prompt: 'A zoo (fictional) sorts the measures on its first balanced scorecard. Which perspective does each belong to?',
    categories: ['Financial', 'Customer', 'Internal process', 'Learning and growth'],
    items: ['Share of visitors who would recommend the zoo', 'Keepers holding a veterinary-care certificate', 'Cash left after running costs', 'Days from arrival to end of quarantine for a new animal', 'Annual-pass holders who renew'],
    answer: [1, 3, 0, 2, 1],
    solution: 'Recommendations and renewals show how visitors see the zoo (customer). Certificates build the skills it will need (learning and growth). Cash after running costs is financial. The length of quarantine measures how well its own work is done (internal process). Even an organisation with a mission beyond profit needs the financial perspective: the money is what lets it carry on.',
  },
  {
    id: 'f12-fn-22', lesson: 'balanced-scorecard-and-control-systems', type: 'order', kind: 'applied',
    prompt: 'A hotel (fictional) draws a strategy map. Put these in order from the first cause to the final effect.',
    items: ['Train reception staff on the new booking system', 'Check guests in within three minutes', 'More guests come back for a second stay', 'Room revenue grows without more advertising'],
    solution: 'A strategy map usually runs from learning and growth (training) through internal processes (fast check-in) and customers (repeat stays) to financial results (revenue). Each arrow is a hypothesis: if check-in gets faster and guests still do not return, the hotel has learned that speed at the desk was not what they cared about.',
  },
];
