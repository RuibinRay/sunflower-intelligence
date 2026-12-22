// assess-diagnostic.js — F12 placement diagnostic: one item for each lesson of the four modules, plus the route that
// says which modules a student can skip. No hints; full solutions shown on review. Every business and figure here is
// fictional and introduced here. Answers come from core/managerial.js; each `check` is separate hand arithmetic.
import * as M from '../../../core/managerial.js?v=51';

const n = (x, d = 0) => x.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const usd = (x, d = 0) => `${x < 0 ? '−' : ''}$${n(Math.abs(x), d)}`;
const pc = (x, d = 1) => (x * 100).toFixed(d);

// a rural bus's running cost
const RB = { a: { x: 8_000, y: 5_000 }, b: { x: 12_000, y: 6_200 }, at: 10_500 };
const rb = M.highLow([RB.a, RB.b]), rbCost = rb.fixed + rb.variable * RB.at;
// a painting retreat
const PR = { price: 400, variable: 160, fixed: 24_000, guests: 130 };
const prProfit = M.profitAt(PR.guests, PR);
// a boat repair yard's job
const BY = { overhead: 90_000, hours: 4_500, materials: 340, jobHours: 12, wage: 25 };
const byRate = M.predeterminedRate({ budgetOverhead: BY.overhead, budgetBase: BY.hours });
const by = M.jobCost({ materials: BY.materials, labourHours: BY.jobHours, labourRate: BY.wage, rate: byRate });
// a travel agent's enquiry desk
const TA = { cost: 60_000, practical: 120_000, used: 100_000, group: 45 };
const taRate = TA.cost / TA.practical;
// a conference centre's bread rolls
const CR = { units: 20_000, variable: 1.10, avoidable: 9_000, allocated: 12_000, buy: 1.50 };
const cr = M.makeOrBuy({ make: { variable: CR.variable, avoidableFixed: CR.avoidable }, buyPrice: CR.buy, units: CR.units });
// a garden centre's receipts
const GC = { march: 50_000, april: 80_000, now: 0.3, later: 0.7 };
const gc = M.collections({ sales: [GC.april], pattern: [GC.now, GC.later], opening: [GC.later * GC.march] }).receipts[0];
// a swimming pool's chemicals
const SP = { budget: 10_000, cost: 20_000, actual: 12_000, paid: 23_000 };
const spFlex = SP.cost / SP.budget * SP.actual;
// a kite maker's labour
const KM = { made: 500, hours: 2, rate: 18, worked: 1_050, paid: 19 };
const km = M.labourVariances({ sh: KM.made * KM.hours, sr: KM.rate, ah: KM.worked, ar: KM.paid });
// a division's residual income
const RI = { income: 45_000, assets: 300_000, rate: 0.12 };
const ri = M.residualIncome(RI);

export const route = [{ module: 2, ifAtLeast: 0.8 }, { module: 3, ifAtLeast: 0.8 }, { module: 4, ifAtLeast: 0.8 }];

export const items = [
  {
    id: 'f12-dg-1', lesson: 'managerial-accounting-and-cost-concepts', type: 'mc', kind: 'conceptual',
    prompt: 'A wallpaper maker (fictional) has unsold rolls in its warehouse at the year end. Which of these costs is part of what those rolls are carried at?',
    options: ['Commission owed to its sales agents', 'The finance director’s salary', 'Rent of the printing hall', 'Carriage of rolls to customers’ shops'],
    answer: 2,
    feedback: {
      0: 'Selling costs are period costs, expensed as incurred.',
      1: 'General administration is a period cost.',
      3: 'Delivery to customers is a selling cost, incurred after the product is finished.',
    },
    solution: 'Product costs are the costs of making the goods: materials, direct labour and manufacturing overhead, which includes the rent of the hall where the paper is printed. They stay in inventory until the rolls are sold. Selling and administrative costs are expensed in the period.',
  },
  {
    id: 'f12-dg-2', lesson: 'cost-behaviour', type: 'num', kind: 'numerical',
    prompt: `A rural bus (fictional) cost ${usd(RB.a.y)} to run in a month of ${n(RB.a.x)} km and ${usd(RB.b.y)} in a month of ${n(RB.b.x)} km. Treating its cost as a fixed amount plus an amount per kilometre, what would a month of ${n(RB.at)} km cost ($)?`,
    answer: rbCost, check: () => 5_000 + 0.3 * 2_500, unit: '$', places: 0, tol: 0.5,
    wrong: [
      { value: RB.a.y / RB.a.x * RB.at, say: 'That treats the whole cost as variable. Part of it is fixed: 4,000 extra kilometres added only $1,200.' },
      { value: rb.variable * RB.at, say: 'That is the variable part alone. Add the fixed cost.' },
    ],
    solution: `Cost per extra kilometre = (${n(RB.b.y)} − ${n(RB.a.y)}) ÷ (${n(RB.b.x)} − ${n(RB.a.x)}) = ${usd(rb.variable, 2)}; fixed cost = ${n(RB.a.y)} − ${n(RB.a.x)} × ${rb.variable.toFixed(2)} = ${usd(rb.fixed)}. At ${n(RB.at)} km: ${n(rb.fixed)} + ${n(RB.at)} × ${rb.variable.toFixed(2)} = ${usd(rbCost)}.`,
  },
  {
    id: 'f12-dg-3', lesson: 'cost-volume-profit', type: 'num', kind: 'numerical',
    prompt: `A painting retreat (fictional) charges ${usd(PR.price)} a guest. Each guest costs ${usd(PR.variable)} in food and materials, and the house and tutors cost ${usd(PR.fixed)} a season whatever the bookings. What is its operating income from ${PR.guests} guests ($)?`,
    answer: prProfit, check: () => (130 - 100) * 240, unit: '$', places: 0, tol: 0.5,
    wrong: [
      { value: PR.guests * PR.price - PR.fixed, say: 'That leaves out the variable cost of each guest.' },
      { value: PR.guests * (PR.price - PR.variable), say: 'That is the total contribution. Take off the fixed costs.' },
    ],
    solution: `Contribution a guest = ${PR.price} − ${PR.variable} = ${usd(PR.price - PR.variable)}. ${PR.guests} × ${PR.price - PR.variable} − ${n(PR.fixed)} = ${usd(prProfit)}. Break-even is ${PR.fixed / (PR.price - PR.variable)} guests, and each of the 30 beyond it adds $240.`,
  },
  {
    id: 'f12-dg-4', lesson: 'job-and-process-costing', type: 'num', kind: 'numerical',
    prompt: `A boat repair yard (fictional) budgets ${usd(BY.overhead)} of overhead and ${n(BY.hours)} labour hours for the year, and applies overhead on labour hours. A hull repair uses ${usd(BY.materials)} of materials and ${BY.jobHours} hours of labour at ${usd(BY.wage)}. What does the job cost ($)?`,
    answer: by.total, check: () => 340 + 12 * 45, unit: '$', places: 0, tol: 0.5,
    wrong: [
      { value: by.prime, say: 'That is materials and labour. Add overhead at the predetermined rate for the hours used.' },
      { value: BY.materials + BY.jobHours * byRate, say: 'That leaves out the wages for the hours.' },
    ],
    solution: `Overhead rate = ${n(BY.overhead)} ÷ ${n(BY.hours)} = ${usd(byRate)} an hour. Job cost = ${BY.materials} + ${BY.jobHours} × ${BY.wage} + ${BY.jobHours} × ${byRate} = ${usd(by.total)}.`,
  },
  {
    id: 'f12-dg-5', lesson: 'activity-based-costing', type: 'num', kind: 'applied',
    prompt: `A travel agent’s (fictional) enquiry desk costs ${usd(TA.cost)} a year. Its staff can work ${n(TA.practical)} productive minutes a year (practical capacity) and used ${n(TA.used)} last year. A group booking takes ${TA.group} minutes. Under time-driven activity-based costing, what does it cost ($, 2 decimals)?`,
    answer: taRate * TA.group, check: () => 0.5 * 45, unit: '$', places: 2, tol: 0.005,
    wrong: [{ value: TA.cost / TA.used * TA.group, say: 'That spreads the desk’s cost over the minutes used, so each booking pays for idle time. Use practical capacity.' }],
    solution: `Cost per minute at practical capacity = ${n(TA.cost)} ÷ ${n(TA.practical)} = ${usd(taRate, 2)}. A group booking costs ${TA.group} × ${taRate.toFixed(2)} = ${usd(taRate * TA.group, 2)}. The ${n(TA.practical - TA.used)} unused minutes, ${usd((TA.practical - TA.used) * taRate)}, are reported separately.`,
  },
  {
    id: 'f12-dg-6', lesson: 'relevant-costs-for-decisions', type: 'num', kind: 'applied',
    prompt: `A conference centre (fictional) bakes ${n(CR.units)} bread rolls a year for its lunches. Each takes ${usd(CR.variable, 2)} of ingredients and power; the part-time baker, who would leave if the baking stopped, costs ${usd(CR.avoidable)}; and ${usd(CR.allocated)} of the building’s cost is allocated to the bakery, whose space has no other use. A supplier offers the same rolls at ${usd(CR.buy, 2)}. How much a year would the centre save by buying ($)?`,
    answer: -cr.advantage, check: () => 22_000 + 9_000 - 30_000, unit: '$', places: 0, tol: 0.5,
    wrong: [
      { value: -cr.advantage + CR.allocated, say: 'That counts the allocated building cost as saved. The building costs the same without a bakery.' },
      { value: Math.round(CR.units * (CR.variable - CR.buy)), say: 'That leaves out the baker, whose pay would be saved.' },
    ],
    solution: `Making costs ${n(CR.units)} × ${CR.variable.toFixed(2)} + ${n(CR.avoidable)} = ${usd(CR.units * CR.variable + CR.avoidable)} that would go away; buying costs ${n(CR.units)} × ${CR.buy.toFixed(2)} = ${usd(CR.units * CR.buy)}. Buying saves ${usd(-cr.advantage)}. The allocated ${usd(CR.allocated)} is the same either way.`,
  },
  {
    id: 'f12-dg-7', lesson: 'master-budget', type: 'num', kind: 'numerical',
    prompt: `A garden centre’s (fictional) trade customers pay ${pc(GC.now, 0)}% of each month’s sales in the month and ${pc(GC.later, 0)}% in the next. Trade sales are ${usd(GC.march)} in March and ${usd(GC.april)} in April. How much cash does it collect from them in April ($)?`,
    answer: gc, check: () => 24_000 + 35_000, unit: '$', places: 0, tol: 0.5,
    wrong: [
      { value: GC.april, say: 'That is April’s sales. Most of them are collected in May.' },
      { value: GC.later * GC.april + GC.now * GC.march, say: 'The percentages are swapped: 30% comes in the month of sale.' },
    ],
    solution: `${pc(GC.now, 0)}% × ${n(GC.april)} + ${pc(GC.later, 0)}% × ${n(GC.march)} = ${n(GC.now * GC.april)} + ${n(GC.later * GC.march)} = ${usd(gc)}. A cash budget records money when it arrives, not when the sale is made.`,
  },
  {
    id: 'f12-dg-8', lesson: 'flexible-budgets-and-variances', type: 'mc', kind: 'applied',
    prompt: `A swimming pool (fictional) budgeted ${n(SP.budget)} swimmers and ${usd(SP.cost)} for chemicals, a cost that varies with swimmers. It had ${n(SP.actual)} swimmers and spent ${usd(SP.paid)}. How well did it control the cost?`,
    options: [
      `Badly: it spent ${usd(SP.paid - SP.cost)} more than its budget`,
      `Well: it spent ${usd(spFlex - SP.paid)} less than ${n(SP.actual)} swimmers should need`,
      'Exactly as planned, since cost and swimmers both rose',
      'Nobody can say until the pool’s income is known',
    ],
    answer: 1,
    feedback: {
      0: 'That compares the cost of 12,000 swimmers with a budget for 10,000.',
      2: 'Cost rose by 15% and swimmers by 20%, so it did better than the plan’s rate.',
      3: 'Income is not needed to judge a cost against the activity that causes it.',
    },
    solution: `Budgeted cost = ${usd(SP.cost / SP.budget, 2)} a swimmer, so the flexible budget for ${n(SP.actual)} swimmers is ${usd(spFlex)}. Actual cost was ${usd(spFlex - SP.paid)} below it: a favourable flexible-budget variance. The other ${usd(spFlex - SP.cost)} above the original budget comes from the extra swimmers.`,
  },
  {
    id: 'f12-dg-9', lesson: 'standard-costing', type: 'num', kind: 'numerical',
    prompt: `A kite maker (fictional) allows ${KM.hours} labour hours a kite at ${usd(KM.rate)} an hour. It made ${KM.made} kites in ${n(KM.worked)} hours, paid at ${usd(KM.paid)}. What is the size of its labour efficiency variance ($)?`,
    answer: Math.abs(km.efficiency), check: () => 50 * 18, unit: '$', places: 0, tol: 0.5,
    wrong: [
      { value: (KM.worked - KM.made * KM.hours) * KM.paid, say: 'Value the extra hours at the standard rate. The dearer rate belongs in the rate variance.' },
      { value: Math.abs(km.total), say: 'That is the whole labour variance, rate and efficiency together.' },
    ],
    solution: `Standard hours for the output = ${KM.made} × ${KM.hours} = ${n(KM.made * KM.hours)}. Efficiency variance = (${n(KM.worked)} − ${n(KM.made * KM.hours)}) × ${KM.rate} = ${usd(km.efficiency)}, unfavourable. The rate variance is (${KM.paid} − ${KM.rate}) × ${n(KM.worked)} = ${usd(km.rate)}, also unfavourable.`,
  },
  {
    id: 'f12-dg-10', lesson: 'responsibility-centres-and-transfer-pricing', type: 'num', kind: 'numerical',
    prompt: `A division (fictional) earns operating income of ${usd(RI.income)} on average operating assets of ${usd(RI.assets)}. The company requires ${pc(RI.rate, 0)}%. What is the division’s residual income ($)?`,
    answer: ri, check: () => 45_000 - 36_000, unit: '$', places: 0, tol: 0.5,
    wrong: [{ value: RI.rate * RI.assets, say: 'That is the charge for the assets. Residual income is what is left of income after it.' }],
    solution: `Residual income = ${n(RI.income)} − ${pc(RI.rate, 0)}% × ${n(RI.assets)} = ${usd(ri)}. Its return on investment is ${pc(RI.income / RI.assets, 0)}%, above the ${pc(RI.rate, 0)}% required, which is why residual income is positive.`,
  },
  {
    id: 'f12-dg-11', lesson: 'balanced-scorecard-and-control-systems', type: 'mc', kind: 'conceptual',
    prompt: 'A gym (fictional) wants its scorecard to warn it early that next year’s renewals will be poor. Which measure is the best leading indicator?',
    options: ['Visits per member this month', 'Last year’s renewal rate', 'Membership income for the year to date', 'Operating profit for the last quarter'],
    answer: 0,
    feedback: {
      1: 'That records decisions members have already made.',
      2: 'Income reflects memberships already sold, so it moves after the renewals do.',
      3: 'Profit is a lagging measure: it moves last.',
    },
    solution: 'A leading indicator changes before the result it is meant to predict. Members who stop coming are the ones likely not to renew, and the gym can see it months ahead and act. The link is a hypothesis that the gym should test against its own renewals.',
  },
];
