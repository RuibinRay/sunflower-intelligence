// job-and-process-costing.js — F12 · Job and process costing. Content only; exercises are in job-and-process-costing.ex.js.
// Figures from case.js: KITCHEN_2030 (the catering rate and three jobs; actual kitchen hours and overhead), SPECIAL_ORDER
// (Cove Hotels' private label, costed here as a job), FORMATS, STANDARDS, ACTUAL_2030 (green prices, the scorched lot,
// the Q4 output) and DERIVED (kitchen, cards, budget, cvp, specialOrder). Computed with core/managerial.js and restated
// by hand in `checks`.
// New facts, defined here and fictional (listed in MARCH and Q4 below):
// - MARCH: the roastery's March 2030 process-costing data. Roasting has no work in process at month ends (a batch takes
//   under 20 minutes); Packing holds roasted coffee degassing in bins. Green issued 560 kg by origin (below), 60 kg of it
//   scorched; a 16% weight loss is normal (F05's roast loss; Kwame's 1.19 standard is 1 ÷ 0.84 rounded), the
//   four scorched House Blend batches (ACTUAL_2030.scorched: 60 green kg) are the abnormal loss. Green costed at
//   ACTUAL_2030.greenPrices; labour at ACTUAL_2030.labour.rate; overhead applied at the 2030 standards.
// - Q4: monthly roasted kg produced and sold, October–December 2030 (production totals ACTUAL_2030.quarters[3]; Q4 sales
//   equal Q4 production, so the year's production still equals its sales, as ACTUAL_2030 states); on 1 October the
//   stock is two weeks of Q1 budget sales (BUDGET_2030), the same as on 1 January and 31 December. Per-kg averages from the 2030 budget, rounded to the cent.
// - J-312: a wedding on 3 January 2031 prepared in December 2030 (in Work in Process—Catering Jobs at the year end).
// The print shop in the simple example is fictional and lives only here.
import { KITCHEN_2030 as K, SPECIAL_ORDER as SO, FORMATS, STANDARDS, ACTUAL_2030 as AC, BUDGET_2030 as BU, GREEN, DERIVED as D } from './case.js?v=51';
import * as M from '../../../core/managerial.js?v=51';

const f0 = (x) => Math.round(x).toLocaleString('en-US');
const f1 = (x) => x.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const f2 = (x) => x.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const f3 = (x) => x.toLocaleString('en-US', { minimumFractionDigits: 3, maximumFractionDigits: 3 });
const m0 = (x) => `${x < 0 ? '−' : ''}$${f0(Math.abs(x))}`;
const m2 = (x) => `${x < 0 ? '−' : ''}$${f2(Math.abs(x))}`;
const r2 = (x) => Math.round(x * 100) / 100;
const pc = (x, d = 0) => (x * 100).toFixed(d);

// ---------------------------------------------------------------- the kitchen: jobs and the year-end
const KC = K.catering, KD = D.kitchen;
const jobs = KD.jobs;
const [J1, J2, J3] = jobs;
const rate = KD.rate;                                               // $15 a kitchen labour hour
const applied = KD.applied, actualOh = KC.actual.overhead, over = -KD.underOver.amount;   // 900 over-applied
export const J312 = { id: 'J-312', name: 'a New Year wedding (3 January 2031)', materials: 640, labourHours: 18 };
const j312 = M.jobCost({ materials: J312.materials, labourHours: J312.labourHours, labourRate: KC.labourRate, rate });
const prorate = M.disposeUnderOver({ amount: KD.underOver.amount, balances: { wip: j312.overhead, cogs: applied - j312.overhead }, method: 'prorate' });

// ---------------------------------------------------------------- Cove's private label as a roastery job (standard costs)
const hbCard = D.cards['HB-1kg'];
const line = (n) => hbCard.card.lines.find((l) => l.name.startsWith(n));
const coveGreen = SO.kg * hbCard.card.lines.filter((l) => l.name.startsWith('Green')).reduce((s, l) => s + l.amount, 0);
const covePack = SO.kg * (line('Packaging').amount + SO.extraBagPerKg);
const coveLabour = SO.kg * line('Direct labour').amount, coveVoh = SO.kg * line('Variable overhead').amount, coveFoh = SO.kg * line('Fixed overhead').amount;
const coveJob = M.jobCost({ materials: coveGreen + covePack, labourHours: SO.kg * line('Direct labour').quantity, labourRate: STANDARDS.labourRate, rate: STANDARDS.vohRate, other: SO.artwork + coveFoh });
const coveTotal = coveJob.total, coveRevenue = SO.kg * SO.price, coveMargin = coveRevenue - coveTotal;
const covePerKg = coveTotal / SO.kg;

// ---------------------------------------------------------------- March 2030: Roasting → Packing (fictional data)
export const MARCH = {
  green: { Brazil: 300, Colombia: 100, Ethiopia: 80, Sumatra: 80 },          // green kg issued to Roasting
  loss: GREEN.roastLoss,                                                     // 16% weight loss is normal
  scorchedGreen: AC.scorched.greenKg,                                         // 60 green kg: the abnormal loss
  roastHours: 20, packHours: 34,
  packed: { '250g': 150, '1kg': 120, '5kg': 130 },                           // roasted kg packed, by format
  opening: { kg: 60, perKg: 24.90, conversion: 32.40, completion: 0.2 },     // Packing, 1 March: roasted on 27–28 February
  closing: { kg: 80, completion: 0.2 },                                      // Packing, 31 March: degassing, not yet bagged
};
const started = Object.values(MARCH.green).reduce((s, x) => s + x, 0);      // 560
const greenCost = Object.entries(MARCH.green).reduce((s, [o, kg]) => s + kg * AC.greenPrices[o], 0);
const normalLoss = MARCH.loss * started, abnormal = (1 - MARCH.loss) * MARCH.scorchedGreen;
const roastedAll = (1 - MARCH.loss) * started;                             // kg that came out of the roaster, scorched included
const roastLabour = MARCH.roastHours * AC.labour.rate, roastVoh = MARCH.roastHours * STANDARDS.vohRate, roastFoh = D.foh.rate * roastedAll;
const roastConv = roastLabour + roastVoh + roastFoh;
const packaging = Object.entries(MARCH.packed).reduce((s, [f, kg]) => s + kg * FORMATS[f].packagingPerKg, 0);
const stdPackHours = Object.entries(MARCH.packed).reduce((s, [f, kg]) => s + kg * FORMATS[f].packingHours, 0);
const packLabour = MARCH.packHours * AC.labour.rate, packVoh = MARCH.packHours * STANDARDS.vohRate, packConv = packLabour + packVoh;
const openTI = MARCH.opening.kg * MARCH.opening.perKg;
const depts = (method) => M.processCostReport([
  { name: 'Roasting', started, normalLoss, abnormalLoss: abnormal, method, costs: { materials: greenCost, conversion: roastConv } },
  { name: 'Packing', method, opening: { units: MARCH.opening.kg, completion: { materials: 0, conversion: MARCH.opening.completion }, costs: { transferredIn: openTI, conversion: MARCH.opening.conversion } },
    closing: { units: MARCH.closing.kg, completion: { materials: 0, conversion: MARCH.closing.completion } }, costs: { materials: packaging, conversion: packConv } },
]).departments;
const [RO, PW] = depts('weighted'), PF = depts('fifo')[1];
const toPacking = r2(RO.transferredOut), abnLoss = r2(greenCost + roastConv) - toPacking;

// ---------------------------------------------------------------- Q4 2030: absorption against variable costing (fictional months)
export const Q4 = { opening: BU.finishedWeeks / 13 * BU.phasing[0] * D.budget.kg, months: [['October', 480, 450], ['November', 580, 520], ['December', 510, 600]] };
const price = r2(D.cvp.price), vman = r2(D.budget.avgVariable), vsell = r2(D.cvp.variable - D.budget.avgVariable);
const fohMonth = D.foh.total / 12, fixSellMonth = 1_500 / 12;               // trade marketing $1,500 a year
const q4 = [];
{ let open = Q4.opening; for (const [name, produced, sold] of Q4.months) {
  const r = M.absorptionVsVariable({ units: { produced, sold, opening: open }, price, variable: vman, fixedManufacturing: fohMonth, fixedSelling: fixSellMonth, variableSelling: vsell, rate: D.foh.rate });
  q4.push({ name, produced, sold, opening: open, ...r }); open = r.units.closing; } }
const dec = q4[2];

export default {
  slug: 'job-and-process-costing',
  title: 'Job and process costing',
  blurb: 'Cost Lantern’s catering events one job at a time with a predetermined overhead rate, follow the roastery’s coffee through Roasting and Packing with equivalent units, normal and abnormal losses, and see why absorption costing and variable costing report different profits when production and sales differ.',
  status: 'reviewed',
  objectives: [
    'Calculate a predetermined overhead rate, the cost of a job and the year’s under- or over-applied overhead, and record its disposal.',
    'Distinguish job-order costing from process costing and choose the right one for a business, including operation costing for batches.',
    'Calculate equivalent units, the cost per equivalent unit and a department’s cost of production report by the weighted-average and FIFO methods, with transferred-in costs.',
    'Distinguish normal from abnormal losses and account for each.',
    'Prepare income statements under absorption and variable costing and reconcile their operating incomes.',
  ],
  prerequisites: [
    { lesson: 'f12/managerial-accounting-and-cost-concepts', why: 'It defines direct materials, direct labour and manufacturing overhead, and follows costs through work in process and finished goods into cost of goods sold.' },
    { lesson: 'f12/cost-behaviour', why: 'Absorption and variable costing differ only in how they treat fixed production overhead.' },
    { lesson: 'f02/inventory-and-cost-of-goods-sold', why: 'Process costing’s weighted-average and FIFO methods borrow the ideas behind the inventory cost formulas.' },
  ],
  case: 'lantern',

  concept: [
    { case: `It is 2030, Lantern’s first year as a roaster. Two very different kinds of work now go on in Lantern’s kitchens. In the second kitchen, the catering team cooks for events: a ${J1.guests}-guest gala in May, a rowing-club dinner in September, a staff breakfast in November, each with its own menu, food and hours. In the corner of the original kitchen, Kwame Asante, the head roaster, roasts green coffee in batches and the packers bag it, kilogram after identical kilogram. In January 2031 Hollis Avery, the director who owns 30% of Lantern, asks two questions at the board meeting: what did each event really cost, and why did the roastery’s December profit fall in the month its sales were highest? (Lantern, its people and all its figures are fictional.)` },
    { p: 'Both questions are about <b>product costing</b>: attaching the cost of making something to the thing made, so that it can be priced, valued in inventory and compared with what it sells for. “Managerial accounting and cost concepts” introduced the three elements of a product’s cost: direct materials, direct labour and manufacturing overhead. This lesson is about how a business collects them. There are two basic designs, and the choice depends on whether the outputs differ from one another.' },
    { define: [
      ['<g>Job-order costing</g>', 'Costs are collected for each job, order or batch separately, because each one is different. A builder, an audit firm, a print shop, a film studio and Lantern’s catering kitchen cost this way. The record is a <g>job cost sheet</g>: one per job, listing its materials, labour and overhead.'],
      ['<g>Process costing</g>', 'Costs are collected for each department (process) for a period, and divided over the identical units that passed through it. A brewery, a flour mill, a paint maker, a bottler and Lantern’s roastery cost this way. The record is a cost of production report for each department each month.'],
    ] },
    { h: 'The problem of overhead' },
    { p: `Materials and labour can be traced: the gala’s food invoice and the hours on the kitchen rota belong to it. Overhead cannot. The kitchen’s rent, ovens, cleaning, utilities and the chef’s supervision serve every event at once, and their actual total is known only when the year ends. Waiting until then to cost the May gala is useless: Ana needs the cost to price the next quote. So businesses apply overhead with a <g>predetermined overhead rate</g>, set before the year begins: budgeted overhead divided by the budgeted quantity of an allocation base that drives it. Lantern’s kitchen budgeted $${f0(KC.overheadBudget)} of overhead for 2030 and ${f0(KC.labourHoursBudget)} kitchen labour hours, a rate of $${f0(KC.overheadBudget)} ÷ ${f0(KC.labourHoursBudget)} = $${f2(rate)} for every hour a cook works on a job.` },
    { p: 'Costing with actual materials, actual labour and overhead applied at a predetermined rate is called normal costing. It gives every job a cost as soon as the job is done, and the same hour costs the same in a quiet February as in a busy December. The price is a difference at the end of the year between the overhead actually incurred and the overhead applied, which has to be cleared.' },
    { h: 'Averaging when the units are the same' },
    { p: 'In the roastery there are no jobs to trace. A kilogram of House Blend roasted on 3 March is the same as one roasted on 30 March, so Lantern collects each month’s costs by department, Roasting and then Packing, and divides them by the kilograms each department worked on. The difficulty is that at the end of the month some coffee is only part-way through: roasted but not yet bagged. Process costing counts it in <g>equivalent units</g>: 80 kg that are 20% of the way through packing count as 16 kg of finished packing work. With equivalent units, a department’s costs can be divided fairly between what it finished and what it is still working on.' },
    { p: 'Hollis’s second question needs one more idea. When a kilogram of coffee carries a share of the roastery’s fixed overhead into inventory, the overhead stays on the balance sheet until the coffee is sold. Roast more than you sell and part of this month’s fixed overhead waits for next month: profit rises. Sell more than you roast and last month’s overhead arrives: profit falls. That is absorption costing, which financial statements require; variable costing, which keeps fixed overhead out of inventory, tells a different story. The last part of the lesson reconciles the two.' },
  ],

  theory: [
    { h: 'Job costing in the second kitchen' },
    { p: `Each event gets a job number when the client books it. The cook in charge charges food and drink to the job from supplier invoices, the rota records each cook’s hours on it at $${f2(KC.labourRate)} an hour, and overhead is applied at $${f2(rate)} for each of those hours. The three 2030 events below are typical.` },
    { table: {
      caption: 'Job cost sheets, 2030 (fictional)',
      head: ['Job', 'Materials', 'Labour', 'Overhead applied', 'Total cost', 'Price', 'Margin'],
      align: ['l', 'r', 'r', 'r', 'r', 'r', 'r'],
      rows: jobs.map((j) => [`${j.id} ${j.name} (${j.labourHours} h)`, f0(j.cost.materials), f0(j.cost.labour), f0(j.cost.overhead), f0(j.cost.total), f0(j.price), f0(j.margin)]),
      note: `Labour = hours × $${f2(KC.labourRate)}; overhead = hours × $${f2(rate)}. For J-301: ${J1.labourHours} × ${f2(KC.labourRate)} = $${f0(J1.cost.labour)} and ${J1.labourHours} × ${f2(rate)} = $${f0(J1.cost.overhead)}.`,
    } },
    { p: `The gala’s margin of $${f0(J1.margin)} is ${pc(J1.margin / J1.price, 1)}% of its price; the breakfast’s $${f0(J3.margin)} is ${pc(J3.margin / J3.price, 1)}%. With costs per job, the kitchen can see which kinds of event pay and quote the next one from evidence rather than habit.` },
    { p: 'In the ledger, the job’s costs gather in Work in Process—Catering Jobs; actual overhead is debited to Kitchen Overhead, a clearing account, and the overhead applied to jobs is credited to it. Catering is a service delivered on the day, so a finished job goes straight to Cost of Services.' },
    { journal: { caption: 'Job J-301, the Millbrook Arts Society gala (fictional)', entries: [
      { date: J1.date, lines: [{ acct: 'Work in Process—Catering Jobs', dr: J1.cost.materials }, { acct: 'Accounts Payable', cr: J1.cost.materials }], memo: 'Food and drink bought for the job.' },
      { date: J1.date, lines: [{ acct: 'Work in Process—Catering Jobs', dr: J1.cost.labour }, { acct: 'Wages Payable', cr: J1.cost.labour }], memo: `${J1.labourHours} cook hours at $${f2(KC.labourRate)}.` },
      { date: J1.date, lines: [{ acct: 'Work in Process—Catering Jobs', dr: J1.cost.overhead }, { acct: 'Kitchen Overhead', cr: J1.cost.overhead }], memo: `Overhead applied: ${J1.labourHours} hours × $${f2(rate)}.` },
      { date: J1.date, lines: [{ acct: 'Cost of Services', dr: J1.cost.total }, { acct: 'Work in Process—Catering Jobs', cr: J1.cost.total }], memo: 'The event is delivered: its cost becomes an expense.' },
      { date: J1.date, lines: [{ acct: 'Accounts Receivable', dr: J1.price }, { acct: 'Catering Revenue', cr: J1.price }], memo: 'Invoice the client.' },
    ] } },
    { h: 'Under- and over-applied overhead' },
    { p: `By 31 December 2030 the cooks had worked ${f0(KC.actual.labourHours)} hours on jobs, so the kitchen applied ${f0(KC.actual.labourHours)} × $${f2(rate)} = $${f0(applied)} of overhead. The overhead it actually incurred was $${f0(actualOh)}. Applied exceeds actual: the kitchen has $${f0(over)} of <g>over-applied overhead</g>, because the year was busier than the ${f0(KC.labourHoursBudget)} hours budgeted and the extra hours did not bring proportionately more overhead. Had actual exceeded applied, the difference would have been <g>under-applied overhead</g>. Kitchen Overhead now has a $${f0(over)} credit balance: the jobs were charged $${f0(over)} too much.` },
    { p: 'There are two ways to clear it. The simple one closes the whole balance to the cost of the period (Cost of Services here, or Cost of Goods Sold for a manufacturer). The more exact one prorates it over the accounts where the year’s applied overhead now sits: work in process, finished goods and cost of goods sold or services, in proportion to the overhead applied in each, so that each is restated to roughly actual cost.' },
    { p: `At the year end one job was unfinished: ${J312.id}, ${J312.name}, with ${J312.labourHours} hours of preparation done in December, carrying $${f0(j312.overhead)} of applied overhead. Prorated, ${f0(j312.overhead)} ÷ ${f0(applied)} of the $${f0(over)} would go to that job (${m2(prorate.adjustments.wip)}) and the rest to Cost of Services (${m2(prorate.adjustments.cogs)}). The difference is a few dollars, so Lantern closes the whole amount to Cost of Services, as most businesses do when the balance is immaterial:` },
    { journal: { caption: 'Closing the kitchen’s over-applied overhead, 31 December 2030 (fictional)', entries: [
      { date: '2030-12-31', lines: [{ acct: 'Kitchen Overhead', dr: over }, { acct: 'Cost of Services', cr: over }], memo: 'Over-applied overhead reduces the cost of the year’s events.' },
    ] } },
    { callout: 'note', title: 'Over-applied is not a saving', html: `An over-applied balance means the rate was too high for the hours worked, not that the kitchen spent less: it spent $${f0(actualOh - KC.overheadBudget)} more than budgeted. A persistent balance in one direction means the rate is wrong and should be reset; the kitchen’s 2031 rate starts from a new budget.` },
    { h: 'A job in the roastery' },
    { p: `Most of the roastery’s work is a continuous process, but some orders are jobs. In June 2030 ${SO.customer} asked for ${f0(SO.kg)} kg of House Blend in 1 kg bags under its own label, at $${f2(SO.price)} a kg. Costed as a job at Lantern’s 2030 standard costs, with the special bags ($${f2(SO.extraBagPerKg)} a kg more than Lantern’s own) and the $${f0(SO.artwork)} of artwork and printing plates as a direct cost of the job:` },
    { table: {
      caption: `${SO.customer}’ private-label job, ${f0(SO.kg)} kg of House Blend 1 kg (fictional; 2030 standard costs)`,
      head: ['Cost', 'Working', '$'],
      align: ['l', 'l', 'r'],
      rows: [
        ['Green coffee', `${f0(SO.kg)} kg × $${f2(coveGreen / SO.kg)}`, f2(coveGreen)],
        ['Bags', `${f0(SO.kg)} kg × ($${f2(line('Packaging').amount)} + $${f2(SO.extraBagPerKg)})`, f2(covePack)],
        ['Direct labour', `${f0(SO.kg)} kg × ${f2(line('Direct labour').quantity)} h × $${f2(STANDARDS.labourRate)}`, f2(coveLabour)],
        ['Variable overhead', `${f0(SO.kg)} kg × ${f2(line('Variable overhead').quantity)} h × $${f2(STANDARDS.vohRate)}`, f2(coveVoh)],
        ['Fixed overhead applied', `${f0(SO.kg)} kg × $${f2(D.foh.rate)}`, f2(coveFoh)],
        ['Artwork and plates', 'direct to the job', f2(SO.artwork)],
      ],
      foot: [['Total job cost', `$${f2(covePerKg)} a kg`, f2(coveTotal)], ['Price', `${f0(SO.kg)} kg × $${f2(SO.price)}`, f2(coveRevenue)], ['Margin on the job', '', `${coveMargin < 0 ? '−' : ''}${f2(Math.abs(coveMargin))}`]],
    } },
    { p: `On its job cost sheet the order loses $${f2(-coveMargin)}, before $${f2(SO.kg * 1.2)} of delivery. That does not settle whether to accept it. The $${f0(coveFoh)} of fixed overhead on the sheet would be spent whether or not Cove’s coffee is roasted; “Relevant costs for decisions” shows that accepting the order adds $${f0(D.specialOrder.gain)} to Lantern’s profit. A job cost answers “what did this cost, on average, including its share of the roastery?”, which is the right question for inventory and for long-run pricing, not for a one-off decision.` },
    { h: 'Process costing in the roastery' },
    { p: 'The roastery has two departments. <b>Roasting</b> takes green coffee and turns it into roasted coffee; <b>Packing</b> lets the roasted coffee rest (it gives off carbon dioxide for a day or two, called degassing), then weighs it into valve bags. Each department adds cost, and Packing receives Roasting’s cost along with the coffee. Cost that arrives with the units from an earlier department is <g>transferred-in cost</g>; for the receiving department it behaves like a material added at the very start, so it is always 100% complete.' },
    { p: 'Coffee also loses weight. Roasting drives the water out of green beans and burns off some of their matter: Lantern loses about 16% of the green weight (F05’s figure; Kwame’s standard of 1.19 green kg per roasted kg is 1 ÷ 0.84, rounded). That loss is a <g>normal loss</g>, an unavoidable part of an efficient process, so its cost is simply carried by the good output: the roasted kilograms cost more than the green kilograms did. A loss beyond what an efficient process expects is an <g>abnormal loss</g>, and it is treated differently: it is costed like good output and written off as an expense of the period, so that it never sits in inventory and management sees it.' },
    { callout: 'standards', title: 'IAS 2 on losses and overhead', html: 'IAS 2 <i>Inventories</i> (and AASB 102, the Australian standard that incorporates it) includes in the cost of inventory the costs of conversion, with fixed production overheads allocated on the normal capacity of the facilities (paragraphs 12–13). It excludes abnormal amounts of wasted materials, labour or other production costs, which are expensed as incurred (paragraph 16). US GAAP (ASC 330) takes the same approach to abnormal costs. Normal losses are part of the cost of the good units; abnormal ones are not.' },
    { case: `March 2030 (fictional data defined for this lesson). Kwame issued ${f0(started)} kg of green coffee to Roasting: ${Object.entries(MARCH.green).map(([o, kg]) => `${o} ${f0(kg)} kg`).join(', ')}, costing $${f0(greenCost)} at Greenhaven’s 2030 prices. Four House Blend batches, ${f0(MARCH.scorchedGreen)} green kg, scorched when a burner failed and were thrown away. Roasting used ${MARCH.roastHours} labour hours at $${f2(AC.labour.rate)}; overhead was applied at $${f2(STANDARDS.vohRate)} a labour hour (variable) and $${f2(D.foh.rate)} a roasted kg (fixed). Roasting has no work in process at month ends: a batch takes less than 20 minutes.` },
    { p: `Count the kilograms first. Of ${f0(started)} green kg, ${pc(MARCH.loss)}% is a normal loss of weight: ${f1(normalLoss)} kg of water and gases. The ${f0(MARCH.scorchedGreen)} kg scorched came out as ${f1(abnormal)} kg of burnt coffee (it lost its ${pc(MARCH.loss)}% too), the abnormal loss. The good roasted coffee sent to Packing was ${f0(started)} − ${f1(normalLoss)} − ${f1(abnormal)} = ${f0(RO.physical.completed)} kg. The roaster turned out ${f1(roastedAll)} kg in all, so it applied ${f1(roastedAll)} × $${f2(D.foh.rate)} = $${f2(roastFoh)} of fixed overhead, and Roasting’s conversion cost was $${f2(roastLabour)} of labour + $${f2(roastVoh)} of variable overhead + $${f2(roastFoh)} = $${f2(roastConv)}.` },
    { table: {
      caption: 'Roasting: cost of production report, March 2030 (fictional)',
      head: ['', 'Materials (green)', 'Conversion', 'Total'],
      align: ['l', 'r', 'r', 'r'],
      rows: [
        ['Equivalent units: good output (kg)', f1(RO.physical.completed), f1(RO.physical.completed), ''],
        ['Equivalent units: abnormal loss (kg)', f1(abnormal), f1(abnormal), ''],
        ['Equivalent units (normal loss gets none)', f1(RO.eu.materials), f1(RO.eu.conversion), ''],
        ['Costs added ($)', f2(greenCost), f2(roastConv), f2(greenCost + roastConv)],
        ['Cost per equivalent unit ($ a kg)', f3(RO.costPerEu.materials), f3(RO.costPerEu.conversion), f3(RO.costPerUnit)],
      ],
      foot: [['Transferred to Packing: good output × cost per kg', '', '', f2(toPacking)], ['Abnormal loss written off', '', '', f2(abnLoss)]],
    } },
    { p: `The normal loss has no equivalent units, so its cost lands on the ${f1(RO.eu.materials)} kg that remain: green that cost $${f2(greenCost / started)} a green kg becomes $${f3(RO.costPerEu.materials)} of materials in each roasted kg. The scorched coffee is costed exactly like good coffee, ${f1(abnormal)} × $${f3(RO.costPerUnit)} = $${f2(abnLoss)}, and written off, rather than being spread over the good coffee and hidden in its cost. (Because Roasting has no work in process, the weighted-average and FIFO methods below give the same answer for it.)` },
    { h: 'Packing: transferred-in cost and the two methods' },
    { p: `On 1 March Packing held ${f0(MARCH.opening.kg)} kg roasted on 27–28 February, degassing in bins: their transferred-in cost was $${f2(openTI)} (February’s $${f2(MARCH.opening.perKg)} a kg) and $${f2(MARCH.opening.conversion)} of packing work had been done on them, ${pc(MARCH.opening.completion)}% of the conversion. In March Packing received ${f0(RO.physical.completed)} kg, bagged ${f0(PW.physical.completed)} kg (${Object.entries(MARCH.packed).map(([f, kg]) => `${f0(kg)} kg in ${f.replace(/(\d)(k?g)/, '$1 $2')} bags`).join(', ')}), and ended with ${f0(MARCH.closing.kg)} kg degassing, ${pc(MARCH.closing.completion)}% through its conversion and with no bags yet. Bags cost $${f2(packaging)}; ${MARCH.packHours} hours of packing labour and variable overhead cost $${f2(packConv)} (the standard for the formats packed was ${f1(stdPackHours)} hours).` },
    { p: 'The <b>weighted-average method</b> pools the opening work in process with the month’s costs and spreads the total over all the equivalent units of work that exist at the end: everything completed plus the closing work in process. It does not care which month the work was done in, like the weighted average cost formula in F02.' },
    { table: {
      caption: 'Packing: weighted average, March 2030 (fictional)',
      head: ['', 'Transferred in', 'Bags', 'Conversion', 'Total'],
      align: ['l', 'r', 'r', 'r', 'r'],
      rows: [
        ['Completed and bagged (kg)', f0(PW.physical.completed), f0(PW.physical.completed), f0(PW.physical.completed), ''],
        [`Closing work in process: ${f0(MARCH.closing.kg)} kg at 100% / 0% / ${pc(MARCH.closing.completion)}%`, f0(MARCH.closing.kg), '0', f0(MARCH.closing.kg * MARCH.closing.completion), ''],
        ['Equivalent units', f0(PW.eu.transferredIn), f0(PW.eu.materials), f0(PW.eu.conversion), ''],
        ['Opening cost + costs added ($)', `${f2(openTI)} + ${f2(toPacking)}`, f2(packaging), `${f2(MARCH.opening.conversion)} + ${f2(packConv)}`, f2(PW.costToAccountFor)],
        ['Cost per equivalent unit ($ a kg)', f3(PW.costPerEu.transferredIn), f3(PW.costPerEu.materials), f3(PW.costPerEu.conversion), f3(PW.costPerUnit)],
      ],
      foot: [['To finished goods: 400 kg × cost per kg', '', '', '', f2(PW.transferredOut)], ['Closing work in process', '', '', '', f2(PW.closingWip)]],
    } },
    { p: `The closing work in process is ${f0(MARCH.closing.kg)} × $${f3(PW.costPerEu.transferredIn)} + ${f0(MARCH.closing.kg * MARCH.closing.completion)} × $${f3(PW.costPerEu.conversion)} = $${f2(PW.closingWip)}. The check: $${f2(PW.transferredOut)} + $${f2(PW.closingWip)} = $${f2(PW.costToAccountFor)}, every dollar Packing had to account for.` },
    { p: `The <b>FIFO method</b> keeps the opening work in process separate. It assumes the ${f0(MARCH.opening.kg)} kg on hand on 1 March were finished first, at their own February cost plus the March work needed to finish them, and computes the cost per equivalent unit from March’s costs and March’s work only. The worked example below does it step by step: Packing sends $${f2(PF.transferredOut)} to finished goods under FIFO against $${f2(PW.transferredOut)} under the weighted average, and the two closing balances differ by the same $${f2(PF.closingWip - PW.closingWip)}. With costs that barely change from month to month the methods hardly differ; FIFO is worth its extra work when costs move, because it shows this month’s performance unmixed with last month’s.` },
    { journal: { caption: 'The roastery’s March cost flows, in summary (fictional)', entries: [
      { date: '2030-03-31', lines: [{ acct: 'Work in Process—Roasting', dr: greenCost }, { acct: 'Raw Materials—Green Coffee', cr: greenCost }], memo: 'Green coffee issued to Roasting.' },
      { date: '2030-03-31', lines: [{ acct: 'Work in Process—Roasting', dr: r2(roastConv) }, { acct: 'Wages Payable', cr: r2(roastLabour) }, { acct: 'Manufacturing Overhead', cr: r2(roastVoh + roastFoh) }], memo: 'Roasting labour and overhead applied.' },
      { date: '2030-03-31', lines: [{ acct: 'Work in Process—Packing', dr: toPacking }, { acct: 'Work in Process—Roasting', cr: toPacking }], memo: 'Good roasted coffee to Packing.' },
      { date: '2030-03-31', lines: [{ acct: 'Cost of Goods Sold', dr: r2(abnLoss) }, { acct: 'Work in Process—Roasting', cr: r2(abnLoss) }], memo: 'The scorched batches: an abnormal loss, expensed in March. The chart has no abnormal-loss account, so Cost of Goods Sold takes it.' },
      { date: '2030-03-31', lines: [{ acct: 'Work in Process—Packing', dr: r2(packaging + packConv) }, { acct: 'Raw Materials—Packaging', cr: packaging }, { acct: 'Wages Payable', cr: r2(packLabour) }, { acct: 'Manufacturing Overhead', cr: r2(packVoh) }], memo: 'Bags, packing labour and variable overhead applied.' },
      { date: '2030-03-31', lines: [{ acct: 'Finished Goods—Roasted Coffee', dr: r2(PW.transferredOut) }, { acct: 'Work in Process—Packing', cr: r2(PW.transferredOut) }], memo: 'Bagged coffee to finished goods (weighted average).' },
    ] } },
    { p: `Look at where the abnormal loss goes. Under IAS 2 it is an expense of March, the period in which it happened; it is not a cost of the coffee sold. Lantern’s chart of accounts has no separate account for abnormal losses, so the entry debits Cost of Goods Sold, and the monthly report shows the $${f2(abnLoss)} on a line of its own. A separate loss account would keep such an accident from blurring the gross margin.` },
    { h: 'Between the two: operation costing' },
    { p: 'Many businesses sit between jobs and processes. Lantern’s roastery runs batches that share the same operations (roasting, degassing, bagging) but use different green coffees and bags. It costs them by <g>operation costing</g>, a hybrid: materials are traced to each batch or order, as in job costing, while conversion costs are averaged across all the batches passing through an operation, as in process costing. Clothing makers, bakeries and car assemblers that offer options work the same way. The Cove job above is an example: its own green coffee and bags, the roastery’s average conversion cost per kilogram.' },
    { h: 'Absorption costing and variable costing' },
    { p: `Everything so far is <g>absorption costing</g> (also called full costing): each kilogram absorbs a share of fixed production overhead, $${f2(D.foh.rate)} a kg at the roastery, and carries it into inventory until it is sold. IAS 2 requires it for financial statements, with fixed overhead allocated on normal capacity; US GAAP does the same. <g>Variable costing</g> (also called direct or marginal costing) treats fixed production overhead as a cost of the period, like rent on an office: inventory carries only the variable production cost. It is not allowed in published statements, but many managers prefer it inside the business because its profit moves with sales, as the contribution-format statement in “Cost behaviour” does.` },
    { p: 'The two give the same profit when production equals sales and the fixed overhead rate has not changed. When production and sales differ, absorption costing moves fixed overhead between periods through the change in inventory:' },
    { math: String.raw`\text{Absorption income} - \text{Variable income} = (\text{Closing} - \text{Opening inventory, units}) \times \text{Fixed overhead per unit}` },
    { case: `October–December 2030 (monthly figures defined for this lesson). Kwame roasted ahead for the gift season: ${q4.map((m) => `${m.name} ${f0(m.produced)} kg roasted and ${f0(m.sold)} kg sold`).join('; ')}, with ${f0(Q4.opening)} kg in stock on 1 October, the same as on 1 January and less than two weeks of gift-season sales. The quarter’s ${f0(q4.reduce((s, m) => s + m.produced, 0))} kg roasted equals its sales, so the year ends with the same stock it started with. The board pack values a kilogram at the 2030 budget’s averages, rounded to the cent: revenue $${f2(price)} (internal coffee at Kilnworth’s prices), variable production cost $${f2(vman)}, delivery and commission $${f2(vsell)}; fixed overhead $${f0(fohMonth)} a month, applied at $${f2(D.foh.rate)} a kg; trade marketing $${f0(fixSellMonth)} a month.` },
    { table: {
      caption: 'The roastery’s operating income by month, Q4 2030 (fictional)',
      head: ['', 'Roasted (kg)', 'Sold (kg)', 'Stock change (kg)', 'Variable costing ($)', 'Absorption costing ($)', 'Difference ($)'],
      align: ['l', 'r', 'r', 'r', 'r', 'r', 'r'],
      rows: q4.map((m) => [m.name, f0(m.produced), f0(m.sold), `${m.units.closing - m.opening < 0 ? '−' : '+'}${f0(Math.abs(m.units.closing - m.opening))}`, f2(m.variable.operatingIncome), f2(m.absorption.operatingIncome), `${m.reconciliation.difference < 0 ? '−' : '+'}${f2(Math.abs(m.reconciliation.difference))}`]),
      foot: [['Quarter', f0(q4.reduce((s, m) => s + m.produced, 0)), f0(q4.reduce((s, m) => s + m.sold, 0)), '0', f2(q4.reduce((s, m) => s + m.variable.operatingIncome, 0)), f2(q4.reduce((s, m) => s + m.absorption.operatingIncome, 0)), '0.00']],
      note: `Difference = stock change × $${f2(D.foh.rate)}. Under absorption costing each month’s over-absorbed fixed overhead (applied at $${f2(D.foh.rate)} a kg minus the $${f0(fohMonth)} incurred) is credited to cost of goods sold in that month.`,
    } },
    { p: `In December the roastery sold its most coffee, ${f0(dec.sold)} kg, and variable costing shows its best month: $${f2(dec.variable.operatingIncome)}. Absorption costing shows $${f2(dec.absorption.operatingIncome)}, because the ${f0(dec.opening - dec.units.closing)} kg taken out of stock carried ${f0(dec.opening - dec.units.closing)} × $${f2(D.foh.rate)} = $${f0(-dec.reconciliation.difference)} of October’s and November’s fixed overhead into December’s cost of goods sold. That is the answer to Hollis’s question. Over the quarter, and over 2030 as a whole, production equalled sales and the two methods agree.` },
    { callout: 'warn', title: 'Profit you can make by roasting', html: `Under absorption costing a manager can raise this period’s profit by producing more than is sold: every extra kilogram in stock takes $${f2(D.foh.rate)} of this period’s fixed overhead off the income statement. Nothing has been earned; the cost has been postponed, and the coffee may go stale. A bonus tied to absorption profit invites it. Watching inventory levels, or reporting internally on variable costing, removes the temptation.` },
  ],

  formulas: [
    { id: 'jp-pohr', name: 'Predetermined overhead rate and overhead applied',
      tex: String.raw`r = \frac{\text{Budgeted overhead}}{\text{Budgeted base}}, \qquad \text{Applied} = r \times \text{Actual base}`,
      where: [[String.raw`r`, 'Predetermined overhead rate', '$ per unit of base'], [String.raw`\text{Budgeted base}`, 'Budgeted quantity of the allocation base (labour hours, machine hours, kg)', 'hours, kg'], [String.raw`\text{Actual base}`, 'Quantity of the base a job or period actually used', 'hours, kg']],
      assumptions: 'Set before the year from the budget; the base should drive the overhead.' },
    { id: 'jp-underover', name: 'Under- or over-applied overhead',
      tex: String.raw`\text{Under}(+)/\text{over}(-)\ \text{applied} = \text{Actual overhead} - \text{Applied overhead}`,
      where: [[String.raw`\text{Actual overhead}`, 'Overhead incurred in the year (debits to the clearing account)', '$'], [String.raw`\text{Applied overhead}`, 'Overhead charged to jobs or departments at the predetermined rate', '$']],
      note: 'Closed to cost of goods sold (or services) if immaterial, otherwise prorated over work in process, finished goods and cost of goods sold.' },
    { id: 'jp-eu', name: 'Equivalent units (one cost element)',
      tex: String.raw`\text{EU}_{\text{WA}} = C + W_c\,p_c + A\,p_a, \qquad \text{EU}_{\text{FIFO}} = W_o(1-p_o) + S + W_c\,p_c + A\,p_a`,
      where: [[String.raw`C`, 'Units completed and transferred out', 'units'], [String.raw`W_o, W_c`, 'Opening and closing work in process', 'units'], [String.raw`p_o, p_c`, 'Their completion for this cost element', '%'], [String.raw`S`, 'Units started and completed this period (C − W_o)', 'units'], [String.raw`A, p_a`, 'Abnormal loss and its completion when found', 'units, %']],
      assumptions: 'A normal loss gets no equivalent units; transferred-in cost is 100% complete.' },
    { id: 'jp-cpeu', name: 'Cost per equivalent unit',
      tex: String.raw`c_{\text{WA}} = \frac{\text{Opening WIP cost} + \text{Costs added}}{\text{EU}_{\text{WA}}}, \qquad c_{\text{FIFO}} = \frac{\text{Costs added}}{\text{EU}_{\text{FIFO}}}`,
      where: [[String.raw`c`, 'Cost per equivalent unit of the element', '$ per unit']] },
    { id: 'jp-absvar', name: 'Absorption against variable costing',
      tex: String.raw`\Pi_{\text{abs}} - \Pi_{\text{var}} = (Q_{\text{close}} - Q_{\text{open}}) \times f`,
      where: [[String.raw`\Pi`, 'Operating income under each method', '$'], [String.raw`Q`, 'Units in inventory at the end and start of the period', 'units'], [String.raw`f`, 'Fixed production overhead per unit in inventory', '$ per unit']],
      assumptions: 'The same fixed overhead rate in opening and closing inventory.' },
  ],

  examples: [
    { level: 'simple', title: 'Costing a print job', fictional: true,
      setup: 'A print shop (fictional) budgets $90,000 of overhead for the year and 3,000 press hours. A wedding-invitation job uses $420 of card and envelopes, 6 hours of a printer’s time at $28 an hour, and 4 press hours. What does the job cost, and what is the margin if it is quoted at $800?',
      steps: [
        'Predetermined overhead rate: $90,000 ÷ 3,000 press hours = $30 a press hour (press time drives the shop’s overhead: depreciation, maintenance, power).',
        'Direct costs: materials $420; labour 6 × $28 = $168.',
        'Overhead applied on the job’s press hours: 4 × $30 = $120.',
        'Job cost: $420 + $168 + $120 = $708. Margin: $800 − $708 = $92.',
      ],
      answer: 'The job costs $708; at $800 the margin is $92, 11.5% of the price.',
      interpretation: 'Overhead is applied on press hours, not labour hours, because the press drives the shop’s overhead. With the wrong base, jobs that use the press heavily but need little labour would look cheaper than they are.' },
    { level: 'challenging', title: 'Packing in March by FIFO', fictional: true,
      setup: `Use the March 2030 Packing data: ${f0(MARCH.opening.kg)} kg in opening work in process ($${f2(openTI)} transferred in, $${f2(MARCH.opening.conversion)} of conversion, ${pc(MARCH.opening.completion)}% through conversion, no bags); ${f0(RO.physical.completed)} kg received at $${f2(toPacking)}; ${f0(PF.physical.completed)} kg bagged; ${f0(MARCH.closing.kg)} kg closing, ${pc(MARCH.closing.completion)}% through conversion, no bags. March’s bags cost $${f2(packaging)}, its conversion $${f2(packConv)}. Cost the output and the closing work in process by FIFO.`,
      steps: [
        `Physical flow: ${f0(PF.physical.completed)} kg completed = ${f0(MARCH.opening.kg)} kg from opening work in process + ${f0(PF.physical.startedAndCompleted)} kg started and completed in March.`,
        `Equivalent units of March work. Transferred in: 0 (the opening kilograms arrived in February) + ${f0(PF.physical.startedAndCompleted)} + ${f0(MARCH.closing.kg)} = ${f0(PF.eu.transferredIn)}. Bags: ${f0(MARCH.opening.kg)} × 100% + ${f0(PF.physical.startedAndCompleted)} + 0 = ${f0(PF.eu.materials)}. Conversion: ${f0(MARCH.opening.kg)} × ${pc(1 - MARCH.opening.completion)}% + ${f0(PF.physical.startedAndCompleted)} + ${f0(MARCH.closing.kg)} × ${pc(MARCH.closing.completion)}% = ${f0(PF.eu.conversion)}.`,
        `Cost per equivalent unit from March costs only: transferred in $${f2(toPacking)} ÷ ${f0(PF.eu.transferredIn)} = $${f3(PF.costPerEu.transferredIn)} (Roasting’s March cost per kg); bags $${f2(packaging)} ÷ ${f0(PF.eu.materials)} = $${f3(PF.costPerEu.materials)}; conversion $${f2(packConv)} ÷ ${f0(PF.eu.conversion)} = $${f3(PF.costPerEu.conversion)}.`,
        `Opening batch finished: its own $${f2(openTI + MARCH.opening.conversion)} + bags ${f0(MARCH.opening.kg)} × $${f3(PF.costPerEu.materials)} + conversion ${f0(MARCH.opening.kg * (1 - MARCH.opening.completion))} × $${f3(PF.costPerEu.conversion)} = $${f2(PF.completedFromOpening)}.`,
        `Started and completed: ${f0(PF.physical.startedAndCompleted)} × $${f3(PF.costPerUnit)} = $${f2(PF.transferredOut - PF.completedFromOpening)}. Transferred out: $${f2(PF.transferredOut)}. Closing work in process: ${f0(MARCH.closing.kg)} × $${f3(PF.costPerEu.transferredIn)} + ${f0(MARCH.closing.kg * MARCH.closing.completion)} × $${f3(PF.costPerEu.conversion)} = $${f2(PF.closingWip)}.`,
      ],
      answer: `By FIFO Packing transfers $${f2(PF.transferredOut)} to finished goods and keeps $${f2(PF.closingWip)} in work in process; together $${f2(PF.transferredOut + PF.closingWip)}, the same cost to account for as by the weighted average.`,
      interpretation: `FIFO’s cost per kg of March work, $${f3(PF.costPerUnit)}, is not diluted by February’s cheaper roasted coffee ($${f2(MARCH.opening.perKg)} a kg against March’s $${f3(RO.costPerUnit)}), so it shows Kwame what March cost. The scorched batches are not the reason March was dearer: they were costed at the same $${f3(RO.costPerUnit)} a kg as the good coffee and written off, so they left the cost of the good kilograms unchanged. The first place to look is the green coffee, whose price rose early in the year.` },
    { level: 'applied', title: 'Answering Hollis: December’s absorption profit', fictional: true,
      setup: `In January 2031 Hollis asks why the roastery’s December 2030 profit, on absorption costing, was lower than November’s although it sold ${f0(dec.sold - q4[1].sold)} kg more. December: ${f0(dec.produced)} kg roasted, ${f0(dec.sold)} kg sold, ${f0(dec.opening)} kg in stock on 1 December. Per kg: revenue $${f2(price)}, variable production cost $${f2(vman)}, delivery and commission $${f2(vsell)}. Fixed overhead $${f0(fohMonth)} a month, applied at $${f2(D.foh.rate)} a kg; trade marketing $${f0(fixSellMonth)}.`,
      steps: [
        `Variable costing: contribution ${f0(dec.sold)} × ($${f2(price)} − $${f2(vman)} − $${f2(vsell)}) = $${f2(dec.variable.contribution)}; less fixed costs $${f0(fohMonth)} + $${f0(fixSellMonth)} = $${f0(dec.variable.fixed)}; income $${f2(dec.variable.operatingIncome)}.`,
        `Absorption costing: cost of goods sold at standard ${f0(dec.sold)} × ($${f2(vman)} + $${f2(D.foh.rate)}) = $${f2(dec.sold * (vman + D.foh.rate))}, less the month’s over-absorbed overhead (${f0(dec.produced)} × $${f2(D.foh.rate)} − $${f0(fohMonth)} = $${f0(-dec.absorption.volumeVariance)}) = $${f2(dec.absorption.cogs)}.`,
        `Gross profit $${f2(dec.absorption.revenue)} − $${f2(dec.absorption.cogs)} = $${f2(dec.absorption.grossProfit)}; less delivery, commission and trade marketing $${f2(dec.absorption.sellingAndAdmin)}; income $${f2(dec.absorption.operatingIncome)}.`,
        `Reconcile: stock fell from ${f0(dec.opening)} kg to ${f0(dec.units.closing)} kg; (${f0(dec.units.closing)} − ${f0(dec.opening)}) × $${f2(D.foh.rate)} = ${m2(dec.reconciliation.difference)}, exactly the gap between $${f2(dec.absorption.operatingIncome)} and $${f2(dec.variable.operatingIncome)}.`,
      ],
      answer: `December earned $${f2(dec.variable.operatingIncome)} on variable costing and $${f2(dec.absorption.operatingIncome)} on absorption costing: $${f0(-dec.reconciliation.difference)} of fixed overhead roasted into stock in October and November was expensed in December.`,
      interpretation: 'December did not perform worse; the absorption figure moved overhead between months. For monthly roastery reports the board can read variable costing, with the reconciliation alongside, and keep absorption costing for the financial statements.' },
  ],

  demo: [
    { widget: 'jp-packing', intro: 'Change the closing work in process, how far through packing it is, and February’s cost per roasted kg. Compare what the weighted-average and FIFO methods send to finished goods; they almost agree when February’s cost is close to March’s.' },
    { widget: 'jp-absorption', intro: 'Change a month’s production, sales and opening stock. Absorption income rises with production even when sales stay the same; variable-costing income moves only with sales.' },
  ],

  mistakes: [
    { title: 'Using actual overhead to cost jobs during the year', html: 'Actual overhead is known only at the year end, and monthly actual rates swing with the season: a quiet month would make every job look expensive. Jobs are costed with the predetermined rate; the difference is dealt with once, at the year end.' },
    { title: 'Getting the sign of over-applied overhead backwards', html: `Over-applied means jobs were charged more overhead than was incurred, so the year-end entry <b>reduces</b> cost of goods sold (or services): Lantern’s kitchen credited Cost of Services $${f0(over)}. Under-applied overhead increases it.` },
    { title: 'Giving the normal loss equivalent units', html: `A normal loss is part of the cost of making the good units; it gets no equivalent units, so its cost is spread over the good output. Only an abnormal loss is costed like a good unit and written off. Giving the ${f1(normalLoss)} kg of lost weight equivalent units would understate the cost of each roasted kilogram.` },
    { title: 'Applying the closing completion percentage to every cost element', html: `Each cost element has its own completion. Packing’s closing coffee is 100% complete for transferred-in cost (it arrived whole), 0% for bags (added at the end) and ${pc(MARCH.closing.completion)}% for conversion. Using ${pc(MARCH.closing.completion)}% for all three would leave most of its roasted cost unaccounted for.` },
    { title: 'Reading a rise in absorption profit as better performance', html: 'When production exceeds sales, absorption costing defers part of the period’s fixed overhead in inventory and profit rises with no extra sales. Check the change in inventory before praising, or blaming, a month’s profit.' },
    { title: 'Treating a job’s full cost as the price floor', html: `The Cove job costs $${f2(covePerKg)} a kg on its job cost sheet, above its $${f2(SO.price)} price, yet accepting it adds profit, because the fixed overhead on the sheet is spent either way. Full job costs value inventory and guide long-run prices; one-off decisions need relevant costs.` },
  ],

  application: [
    { p: `<b>The kitchen’s rate for 2031.</b> The 2030 rate of $${f2(rate)} over-applied $${f0(over)}, and the kitchen worked ${f0(KC.actual.labourHours - KC.labourHoursBudget)} more hours than budgeted. Farah Delgado, the operations manager, sets the 2031 rate from the 2031 budget, not from 2030’s actual rate, and keeps labour hours as the base: the kitchen’s overhead (ovens, energy, cleaning, the chef’s supervision) rises with the hours cooks work. Each event’s quote now starts from its job cost sheet and a target margin.` },
    { p: `<b>The roastery’s month-end.</b> Kwame’s March report showed the scorched batches as a line of its own under cost of goods sold, $${f0(abnLoss)} written off, instead of letting them raise the cost of every good kilogram. That is IAS 2’s treatment and good management: a cost that stands out gets investigated (here, a burner fault, repaired under maintenance). Lantern uses the weighted-average method each month because its costs move slowly; “Standard costing and variance analysis” replaces both with standard costs and variances.` },
    { p: '<b>Which profit should the board read?</b> Hollis wanted to judge the roastery month by month. The board agreed to a monthly roastery report on variable costing, with the inventory change and its fixed overhead shown as a reconciling line to the absorption figure in the accounts. Ana added a condition: if a bonus is ever tied to the roastery’s profit, it must be the variable-costing profit, so that roasting for stock never pays by itself. What Kwame’s own bonus should rest on is a separate question, settled in “Responsibility centres and transfer pricing”.' },
    { case: 'The year’s jobs and processes are costed. What they do not say is whether the averages are right: a single rate per kilogram charges a slow single-origin half batch the same fixed overhead as a full batch of House Blend. “Activity-based costing” asks what the roastery’s overhead really varies with.' },
  ],

  summary: [
    'Job-order costing collects costs for each different job on a job cost sheet; process costing collects them by department and averages them over identical units. Operation costing mixes the two for batches.',
    `Overhead is applied with a predetermined rate: budgeted overhead ÷ budgeted base. Lantern’s kitchen: $${f2(rate)} a labour hour; the gala cost $${f0(J1.cost.total)}.`,
    `Actual − applied overhead is under-applied (positive) or over-applied (negative) and is closed to cost of goods sold or services, or prorated. The kitchen over-applied $${f0(over)} in 2030.`,
    'Equivalent units turn partly finished work into finished-unit terms for each cost element. The weighted average pools opening work in process with the period’s costs; FIFO costs this period’s work on its own.',
    `A normal loss is absorbed by the good output; an abnormal loss is costed like good output and expensed. March’s scorched batches: $${f0(abnLoss)}.`,
    'Absorption costing puts fixed production overhead into inventory and is required for financial statements; variable costing expenses it. Their incomes differ by the change in inventory × the fixed overhead per unit.',
  ],

  glossary: [
    { term: 'Job-order costing', def: 'A costing system that collects direct materials, direct labour and applied overhead for each job, order or batch separately, used when each output is different.' },
    { term: 'Process costing', def: 'A costing system that collects costs by department or process for a period and divides them over the identical units produced, using equivalent units for work in process.' },
    { term: 'Job cost sheet', def: 'The record of one job’s costs: its direct materials, direct labour and the overhead applied to it.' },
    { term: 'Predetermined overhead rate', def: 'Budgeted overhead divided by the budgeted quantity of an allocation base, set before the period and used to apply overhead to jobs or products as work is done.' },
    { term: 'Over-applied overhead', def: 'The amount by which overhead applied to production at the predetermined rate exceeds the overhead actually incurred in the period.' },
    { term: 'Under-applied overhead', def: 'The amount by which overhead actually incurred in the period exceeds the overhead applied to production at the predetermined rate.' },
    { term: 'Equivalent units', def: 'Partly completed units expressed as the number of whole units the same work would have completed, calculated separately for each cost element.' },
    { term: 'Transferred-in cost', def: 'The cost of units received from an earlier department, treated by the receiving department as a cost added at the start of its process (100% complete).' },
    { term: 'Normal loss', def: 'Output lost in an efficient process as an expected part of it (evaporation, trimming, weight loss), whose cost is absorbed by the good units.' },
    { term: 'Abnormal loss', def: 'Output lost beyond the normal loss, costed like good units and charged as an expense of the period rather than included in inventory.' },
    { term: 'Operation costing', def: 'A hybrid costing system for batches that share operations: materials are traced to each batch, as in job costing, and conversion costs are averaged over the units passing through each operation, as in process costing.' },
    { term: 'Absorption costing', def: 'Product costing that includes fixed as well as variable production overhead in the cost of inventory; required for financial statements. Also called full costing.' },
    { term: 'Variable costing', def: 'Product costing that includes only variable production costs in inventory and expenses fixed production overhead in the period incurred. Also called direct or marginal costing.' },
  ],

  references: [
    { text: 'Franklin, M., Graybeal, P. and Cooper, D. (2019). <i>Principles of Accounting, Volume 2: Managerial Accounting</i>, section 4.4, “Compute a Predetermined Overhead Rate and Apply Overhead to Production”. OpenStax.', url: 'https://openstax.org/books/principles-managerial-accounting/pages/4-4-compute-a-predetermined-overhead-rate-and-apply-overhead-to-production', checked: '2026-12-22' },
    { text: 'Franklin, M., Graybeal, P. and Cooper, D. (2019). <i>Principles of Accounting, Volume 2: Managerial Accounting</i>, section 5.1, “Compare and Contrast Job Order Costing and Process Costing”. OpenStax.', url: 'https://openstax.org/books/principles-managerial-accounting/pages/5-1-compare-and-contrast-job-order-costing-and-process-costing', checked: '2026-12-22' },
    { text: 'IFRS Foundation. <i>IAS 2 Inventories</i> (standard summary page).', url: 'https://www.ifrs.org/issued-standards/list-of-standards/ias-2-inventories/', checked: '2026-12-22' },
    { text: 'Australian Accounting Standards Board. <i>AASB 102 Inventories</i>, compiled standard (incorporates IAS 2), paragraphs 12, 13 and 16.', url: 'https://www.legislation.gov.au/F2015L01624/2021-12-31/2021-12-31/text/original/epub/OEBPS/document_1/document_1.html', checked: '2026-12-22' },
  ],

  checks: [
    // kitchen jobs
    { what: 'Kitchen rate', value: 36_000 / 2_400, shown: 15.00 },
    { what: 'Overhead budget', value: 36_000, shown: 36_000 }, { what: 'Hours budget', value: 2_400, shown: 2_400 },
    { what: 'Labour rate', value: 24, shown: 24.00 },
    { what: 'J-301 labour', value: 34 * 24, shown: 816 }, { what: 'J-301 overhead', value: 34 * 15, shown: 510 },
    { what: 'J-301 total', value: 1_480 + 34 * 24 + 34 * 15, shown: 2_806 }, { what: 'J-301 margin', value: 3_950 - 2_806, shown: 1_144 },
    { what: 'J-302 total', value: 960 + 22 * 24 + 22 * 15, shown: 1_818 }, { what: 'J-302 margin', value: 2_580 - 1_818, shown: 762 },
    { what: 'J-303 total', value: 410 + 9 * 24 + 9 * 15, shown: 761 }, { what: 'J-303 margin', value: 1_150 - 761, shown: 389 },
    { what: 'J-302 labour', value: 22 * 24, shown: 528 }, { what: 'J-302 overhead', value: 22 * 15, shown: 330 },
    { what: 'J-303 labour', value: 9 * 24, shown: 216 }, { what: 'J-303 overhead', value: 9 * 15, shown: 135 },
    { what: 'J-301 margin %', value: 1_144 / 3_950 * 100, shown: 29.0, tol: 0.05 }, { what: 'J-303 margin %', value: 389 / 1_150 * 100, shown: 33.8, tol: 0.05 },
    { what: 'Gala guests', value: 120, shown: J1.guests },
    { what: 'Applied', value: 2_520 * 15, shown: 37_800 }, { what: 'Actual overhead', value: 36_900, shown: 36_900 },
    { what: 'Over-applied', value: 2_520 * 15 - 36_900, shown: 900 }, { what: 'Actual hours', value: 2_520, shown: 2_520 },
    { what: 'Overspend vs budget', value: 36_900 - 36_000, shown: 900 }, { what: 'Extra hours', value: 2_520 - 2_400, shown: 120 },
    { what: 'J-312 overhead', value: 18 * 15, shown: 270 },
    { what: 'Prorated to WIP', value: -900 * 270 / 37_800, shown: -6.43 }, { what: 'Prorated to COS', value: -900 * (37_800 - 270) / 37_800, shown: -893.57 },
    // Cove job
    { what: 'Cove kg', value: 600, shown: 600 }, { what: 'Cove price', value: 26, shown: 26.00 },
    { what: 'HB green per kg', value: 1.19 * (0.6 * 8.2 + 0.25 * 10.4 + 0.15 * 12.6), shown: 11.20, tol: 0.006 },
    { what: 'Cove green', value: 600 * 1.19 * (0.6 * 8.2 + 0.25 * 10.4 + 0.15 * 12.6), shown: 6_718.74 },
    { what: 'Cove bags', value: 600 * (0.9 + 0.3), shown: 720.00 }, { what: 'Bag price', value: 0.9, shown: 0.90 }, { what: 'Extra bag', value: 0.3, shown: 0.30 },
    { what: 'Cove hours per kg', value: 0.04 + 0.05, shown: 0.09 },
    { what: 'Cove labour', value: 600 * 0.09 * 25, shown: 1_350.00 }, { what: 'Cove VOH', value: 600 * 0.09 * 6, shown: 324.00 },
    { what: 'Cove FOH', value: 600 * 12.6, shown: 7_560.00 }, { what: 'Artwork', value: 600, shown: 600.00 },
    { what: 'Cove total', value: 6_718.74 + 720 + 1_350 + 324 + 7_560 + 600, shown: 17_272.74 },
    { what: 'Cove per kg', value: 17_272.74 / 600, shown: 28.79 },
    { what: 'Cove revenue', value: 600 * 26, shown: 15_600.00 }, { what: 'Cove loss', value: 17_272.74 - 15_600, shown: 1_672.74 },
    { what: 'Cove delivery', value: 600 * 1.2, shown: 720.00 },
    { what: 'Cove relevant gain', value: 15_600 - 600 * (1.19 * (0.6 * 8.2 + 0.25 * 10.4 + 0.15 * 12.6) + 0.9 + 0.09 * 31 + 0.3 + 1.2) - 600, shown: 5_167, tol: 0.5 },
    // March process costing
    { what: 'Green issued', value: 300 + 100 + 80 + 80, shown: 560 },
    { what: 'Green cost', value: 300 * 8.7 + 100 * 10.6 + 80 * 12.4 + 80 * 12.1, shown: 5_630 },
    { what: 'Normal loss kg', value: 0.16 * 560, shown: 89.6, tol: 0.05 }, { what: 'Abnormal kg', value: 0.84 * 60, shown: 50.4, tol: 0.05 },
    { what: 'Good output', value: 560 - 0.16 * 560 - 0.84 * 60, shown: 420 }, { what: 'Roasted all', value: 0.84 * 560, shown: 470.4, tol: 0.05 },
    { what: 'Loss %', value: 16, shown: 16 }, { what: 'Scorched', value: 60, shown: 60 },
    { what: 'Roast labour', value: 20 * 25.6, shown: 512.00 }, { what: 'Roast VOH', value: 20 * 6, shown: 120.00 },
    { what: 'Roast FOH', value: 470.4 * 12.6, shown: 5_927.04 }, { what: 'Roast conversion', value: 512 + 120 + 470.4 * 12.6, shown: 6_559.04 },
    { what: 'Roast EU', value: 420 + 50.4, shown: 470.4, tol: 0.05 },
    { what: 'Roast mat per EU', value: 5_630 / 470.4, shown: 11.969, tol: 0.0005 },
    { what: 'Roast conv per EU', value: 6_559.04 / 470.4, shown: 13.944, tol: 0.0005 },
    { what: 'Roast cost per kg', value: (5_630 + 6_559.04) / 470.4, shown: 25.912, tol: 0.0005 },
    { what: 'Roast total', value: 5_630 + 6_559.04, shown: 12_189.04 },
    { what: 'To Packing', value: 420 * (5_630 + 6_559.04) / 470.4, shown: 10_883.07 },
    { what: 'Abnormal loss $', value: 50.4 * (5_630 + 6_559.04) / 470.4, shown: 1_305.97 },
    { what: 'Abnormal loss $ 0dp', value: 50.4 * (5_630 + 6_559.04) / 470.4, shown: 1_306, tol: 0.5 },
    { what: 'Green price per green kg', value: 5_630 / 560, shown: 10.05, tol: 0.006 },
    { what: 'Opening TI', value: 60 * 24.9, shown: 1_494.00 }, { what: 'Opening conv', value: 32.4, shown: 32.40 },
    { what: 'Feb cost', value: 24.9, shown: 24.90 }, { what: 'Completion', value: 20, shown: 20 }, { what: 'Opening kg', value: 60, shown: 60 },
    { what: 'Closing kg', value: 80, shown: 80 }, { what: 'Packed', value: 150 + 120 + 130, shown: 400 },
    { what: 'Packaging', value: 150 * 1.4 + 120 * 0.9 + 130 * 0.4, shown: 370.00 },
    { what: 'Std pack hours', value: 150 * 0.16 + 120 * 0.05 + 130 * 0.02, shown: 32.6, tol: 0.05 },
    { what: 'Pack hours', value: 34, shown: 34 },
    { what: 'Pack conversion', value: 34 * 25.6 + 34 * 6, shown: 1_074.40 },
    { what: 'WA EU TI', value: 400 + 80, shown: 480 }, { what: 'WA EU bags', value: 400, shown: 400 }, { what: 'WA EU conv', value: 400 + 80 * 0.2, shown: 416 },
    { what: 'Closing conv EU', value: 80 * 0.2, shown: 16 },
    { what: 'WA TI per EU', value: (1_494 + 420 * 12_189.04 / 470.4) / 480, shown: 25.786, tol: 0.0005 },
    { what: 'WA bags per EU', value: 370 / 400, shown: 0.925, tol: 0.0005 },
    { what: 'WA conv per EU', value: (32.4 + 1_074.4) / 416, shown: 2.661, tol: 0.0005 },
    { what: 'WA unit cost', value: (1_494 + 420 * 12_189.04 / 470.4) / 480 + 370 / 400 + (32.4 + 1_074.4) / 416, shown: 29.371, tol: 0.0005 },
    { what: 'WA to FG', value: 400 * ((1_494 + 420 * 12_189.04 / 470.4) / 480 + 370 / 400 + (32.4 + 1_074.4) / 416), shown: 11_748.46 },
    { what: 'WA closing WIP', value: 80 * (1_494 + 420 * 12_189.04 / 470.4) / 480 + 16 * (32.4 + 1_074.4) / 416, shown: 2_105.41 },
    { what: 'Packing cost to account for', value: 1_494 + 32.4 + 420 * 12_189.04 / 470.4 + 370 + 1_074.4, shown: 13_853.87 },
    { what: 'FIFO started and completed', value: 400 - 60, shown: 340 },
    { what: 'FIFO EU TI', value: 340 + 80, shown: 420 }, { what: 'FIFO EU bags', value: 60 + 340, shown: 400 },
    { what: 'FIFO EU conv', value: 60 * 0.8 + 340 + 16, shown: 404 }, { what: 'Opening to finish', value: 60 * 0.8, shown: 48 },
    { what: 'FIFO 80%', value: 80, shown: 80 },
    { what: 'FIFO TI per EU', value: 12_189.04 / 470.4, shown: 25.912, tol: 0.0005 },
    { what: 'FIFO conv per EU', value: 1_074.4 / 404, shown: 2.659, tol: 0.0005 },
    { what: 'FIFO unit cost', value: 12_189.04 / 470.4 + 0.925 + 1_074.4 / 404, shown: 29.496, tol: 0.0005 },
    { what: 'Opening batch own', value: 1_494 + 32.4, shown: 1_526.40 },
    { what: 'Opening batch finished', value: 1_526.4 + 60 * 0.925 + 48 * 1_074.4 / 404, shown: 1_709.55 },
    { what: 'FIFO S&C cost', value: 340 * (12_189.04 / 470.4 + 0.925 + 1_074.4 / 404), shown: 10_028.80 },
    { what: 'FIFO to FG', value: 1_526.4 + 60 * 0.925 + 48 * 1_074.4 / 404 + 340 * (12_189.04 / 470.4 + 0.925 + 1_074.4 / 404), shown: 11_738.35 },
    { what: 'FIFO closing WIP', value: 80 * 12_189.04 / 470.4 + 16 * 1_074.4 / 404, shown: 2_115.52 },
    { what: 'FIFO total', value: 11_738.35 + 2_115.52, shown: 13_853.87 },
    { what: 'FIFO − WA closing', value: (80 * 12_189.04 / 470.4 + 16 * 1_074.4 / 404) - (80 * (1_494 + 420 * 12_189.04 / 470.4) / 480 + 16 * (32.4 + 1_074.4) / 416), shown: 10.10 },
    { what: 'Journal roast credit MOH', value: 120 + 5_927.04, shown: 6_047.04 },
    { what: 'Journal pack WIP', value: 370 + 1_074.4, shown: 1_444.40 }, { what: 'Pack labour', value: 34 * 25.6, shown: 870.40 }, { what: 'Pack VOH', value: 34 * 6, shown: 204.00 },
    { what: 'Labour rate actual', value: 25.6, shown: 25.60 }, { what: 'VOH rate', value: 6, shown: 6.00 }, { what: 'FOH rate', value: 63_000 / 5_000, shown: 12.60 },
    // Q4 absorption vs variable
    { what: 'Avg price', value: (99_975 + 71_400) / 5_000, shown: 34.28, tol: 0.006 },
    { what: 'Avg variable', value: D.budget.variable / 5_000, shown: 15.94, tol: 0.006 },
    { what: 'Avg selling', value: (5_000 * D.cvp.variable - D.budget.variable) / 5_000, shown: 1.25, tol: 0.006 },
    { what: 'FOH a month', value: 63_000 / 12, shown: 5_250 }, { what: 'Trade marketing a month', value: 1_500 / 12, shown: 125 },
    { what: 'Opening stock', value: 2 / 13 * 0.22 * 5_000, shown: 169, tol: 0.5 },
    { what: 'Q4 production', value: 480 + 580 + 510, shown: 1_570 }, { what: 'Q4 sales', value: 450 + 520 + 600, shown: 1_570 },
    { what: 'Q4 = actual Q4', value: 1_570, shown: AC.quarters[3] },
    { what: 'Oct var', value: 450 * (34.28 - 15.94 - 1.25) - 5_375, shown: 2_315.50 },
    { what: 'Oct abs', value: 2_315.5 + 30 * 12.6, shown: 2_693.50 },
    { what: 'Nov var', value: 520 * (34.28 - 15.94 - 1.25) - 5_375, shown: 3_511.80 },
    { what: 'Nov abs', value: 3_511.8 + 60 * 12.6, shown: 4_267.80 },
    { what: 'Dec var', value: 600 * (34.28 - 15.94 - 1.25) - 5_375, shown: 4_879.00 },
    { what: 'Dec abs', value: 4_879 - 90 * 12.6, shown: 3_745.00 },
    { what: 'Oct diff', value: 30 * 12.6, shown: 378.00 }, { what: 'Nov diff', value: 60 * 12.6, shown: 756.00 }, { what: 'Dec diff', value: -90 * 12.6, shown: -1_134.00 },
    { what: 'Dec diff 0dp', value: 90 * 12.6, shown: 1_134 },
    { what: 'Stock changes', value: 30 + 60, shown: 90 },
    { what: 'Q4 var total', value: 2_315.5 + 3_511.8 + 4_879, shown: 10_706.30 },
    { what: 'Q4 abs total', value: 2_693.5 + 4_267.8 + 3_745, shown: 10_706.30 },
    { what: 'Dec more than Nov', value: 600 - 520, shown: 80 },
    { what: 'Dec contribution', value: 600 * (34.28 - 15.94 - 1.25), shown: 10_254.00 },
    { what: 'Fixed a month', value: 5_250 + 125, shown: 5_375 },
    { what: 'Dec std COGS', value: 600 * (15.94 + 12.6), shown: 17_124.00 },
    { what: 'Dec over-absorbed', value: 510 * 12.6 - 5_250, shown: 1_176 },
    { what: 'Dec COGS', value: 17_124 - 1_176, shown: 15_948.00 },
    { what: 'Dec revenue', value: 600 * 34.28, shown: 20_568.00 },
    { what: 'Dec GP', value: 20_568 - 15_948, shown: 4_620.00 },
    { what: 'Dec S&A', value: 600 * 1.25 + 125, shown: 875.00 },
    { what: 'Closing stocks', value: 2 / 13 * 0.22 * 5_000 + 30 + 60 - 90, shown: 169, tol: 0.5 }, { what: 'Dec opening', value: 2 / 13 * 0.22 * 5_000 + 30 + 60, shown: 259, tol: 0.5 },
  ],
};
