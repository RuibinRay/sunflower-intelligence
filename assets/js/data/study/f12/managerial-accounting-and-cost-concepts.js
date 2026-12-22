// managerial-accounting-and-cost-concepts.js — F12 · Managerial accounting and cost concepts. Content only; exercises
// are in managerial-accounting-and-cost-concepts.ex.js.
// Figures from case.js: PEOPLE, ROASTERY, GREEN, PRODUCTS, FORMATS, STANDARDS, KILNWORTH_2030, PRICES_2030,
// BUDGET_2030, costCard() and DERIVED (the standard cost cards, the fixed overhead budget and rate). Story facts from
// earlier courses come from their case files (F02's 2026 results, F03's cafés, F05's kitchen and Hollis Avery's stake,
// F08's loan). Computed here: a 100 kg lot of House Blend in 1 kg bags followed through the accounts at standard cost
// (January 2030, a plan), and a fictional pottery's cost of goods manufactured. IAS 2 (through AASB 102, which carries
// its paragraph numbers), ASC 330 (through RSM's summary), OpenStax and the IMA's definition are real and sourced.
// Every number is computed here and restated in `checks`.
import { PEOPLE, ROASTERY, GREEN, PRODUCTS, FORMATS, STANDARDS, KILNWORTH_2030, PRICES_2030, BUDGET_2030, costCard, DERIVED as D } from './case.js?v=51';
import { DERIVED as F02D } from '../f02/case.js?v=51';
import { FACTS as F03F } from '../f03/case.js?v=51';
import { KITCHEN as F05_KITCHEN, HOLLIS as F05_HOLLIS } from '../f05/case.js?v=51';
import { FINANCING as F08_FINANCING } from '../f08/case.js?v=51';

const f0 = (x) => Math.round(x).toLocaleString('en-US');
const f2 = (x) => x.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const pc = (x, d = 1) => (x * 100).toFixed(d);
const r2 = (x) => Math.round(x * 100) / 100;
const sum = (a) => a.reduce((s, x) => s + x, 0);
const dateText = (iso) => { const [y, m, d] = iso.split('-').map(Number); return `${d} ${['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][m - 1]} ${y}`; };

// ---------------------------------------------------------------- the roastery and its standards
const RO = ROASTERY, ST = STANDARDS, FOH = D.foh.total, RATE = D.foh.rate;
const kgB = D.budget.kg, kgInt = D.budget.internal, kgWs = D.budget.wholesale;
const card = (p, f) => {
  const c = costCard(p, f), ln = (pre) => sum(c.lines.filter((l) => l.name.startsWith(pre)).map((l) => l.amount));
  const green = ln('Green'), pack = ln('Packaging'), dl = ln('Direct labour'), voh = ln('Variable overhead'), foh = ln('Fixed overhead');
  return { green, pack, dm: green + pack, dl, voh, foh, moh: voh + foh, prime: green + pack + dl, conversion: dl + voh + foh, variable: c.variable, total: c.total };
};
const H1 = card('HB', '1kg'), H250 = card('HB', '250g');
const hbGreenPrice = sum(Object.entries(PRODUCTS.HB.recipe).map(([o, s]) => s * GREEN.prices[o]));
const ws = PRICES_2030.wholesale.HB, k1 = KILNWORTH_2030.perKg['1kg'], k250 = KILNWORTH_2030.perKg['250g'];
const OCC_KG = ST.foh.occupancy / ST.denominatorKg;   // the imputed occupancy charge in the fixed overhead rate, $ a kg
const hoursPerKg = (f) => ST.roastingHours + FORMATS[f].packingHours;

// ---------------------------------------------------------------- the 100 kg lot, at standard cost (January 2030, a plan)
const LOT = 100;
const greenByOrigin = Object.entries(PRODUCTS.HB.recipe).map(([o, s]) => ({ o, kg: LOT * GREEN.standardYield * s, cost: r2(LOT * GREEN.standardYield * s * GREEN.prices[o]) }));
const lotGreen = sum(greenByOrigin.map((g) => g.cost));
const lotGreenKg = LOT * GREEN.standardYield;
const lotPack = r2(LOT / FORMATS['1kg'].kg * FORMATS['1kg'].packagingPerBag);
const roastH = LOT * ST.roastingHours, packH = LOT * FORMATS['1kg'].packingHours;
const roastDL = roastH * ST.labourRate, packDL = packH * ST.labourRate;
const roastVOH = roastH * ST.vohRate, packVOH = packH * ST.vohRate, lotFOH = LOT * RATE;
const roastApplied = roastVOH + lotFOH;
const wipRoast = r2(lotGreen + roastDL + roastApplied);
const wipPack = r2(wipRoast + lotPack + packDL + packVOH);
const lotSales = LOT * ws, lotGross = lotSales - wipPack;
const janSalary = PEOPLE.kwame.salary / 12, janDep = r2(ST.foh.depreciation / 12);
const L = (acct, amt, side) => ({ acct, [side]: amt });
const lotEntries = [
  { date: '2030-01-07', lines: [L('Raw Materials—Green Coffee', lotGreen, 'dr'), L('Accounts Payable', lotGreen, 'cr')], memo: `Green coffee for the lot bought from Greenhaven Importers: ${f2(lotGreenKg)} green kg.` },
  { date: '2030-01-07', lines: [L('Raw Materials—Packaging', lotPack, 'dr'), L('Accounts Payable', lotPack, 'cr')], memo: `${LOT} 1 kg valve bags with labels.` },
  { date: '2030-01-08', lines: [L('Work in Process—Roasting', lotGreen, 'dr'), L('Raw Materials—Green Coffee', lotGreen, 'cr')], memo: 'Green coffee issued to Roasting.' },
  { date: '2030-01-08', lines: [L('Work in Process—Roasting', roastDL, 'dr'), L('Wages Payable', roastDL, 'cr')], memo: `${roastH} roasting hours at $${f2(ST.labourRate)}.` },
  { date: '2030-01-08', lines: [L('Work in Process—Roasting', roastApplied, 'dr'), L('Manufacturing Overhead', roastApplied, 'cr')], memo: `Overhead applied: variable $${f2(ST.vohRate)} × ${roastH} hours, fixed $${f2(RATE)} × ${LOT} kg.` },
  { date: '2030-01-09', lines: [L('Work in Process—Packing', wipRoast, 'dr'), L('Work in Process—Roasting', wipRoast, 'cr')], memo: 'Roasted coffee transferred to Packing.' },
  { date: '2030-01-09', lines: [L('Work in Process—Packing', lotPack, 'dr'), L('Raw Materials—Packaging', lotPack, 'cr')], memo: 'Bags issued to Packing.' },
  { date: '2030-01-09', lines: [L('Work in Process—Packing', packDL, 'dr'), L('Wages Payable', packDL, 'cr')], memo: `${packH} packing hours.` },
  { date: '2030-01-09', lines: [L('Work in Process—Packing', packVOH, 'dr'), L('Manufacturing Overhead', packVOH, 'cr')], memo: 'Variable overhead applied in Packing.' },
  { date: '2030-01-09', lines: [L('Finished Goods—Roasted Coffee', wipPack, 'dr'), L('Work in Process—Packing', wipPack, 'cr')], memo: `${LOT} packed kilograms to finished goods.` },
  { date: '2030-01-10', lines: [L('Accounts Receivable', lotSales, 'dr'), L('Wholesale Coffee Revenue', lotSales, 'cr')], memo: `Sold to wholesale customers at $${f2(ws)} a kg.` },
  { date: '2030-01-10', lines: [L('Cost of Goods Sold', wipPack, 'dr'), L('Finished Goods—Roasted Coffee', wipPack, 'cr')], memo: 'Cost of the coffee sold.' },
];

// ---------------------------------------------------------------- Saltmarsh Pottery (fictional): cost of goods manufactured
const SP = { rmOpen: 4_200, rmBuy: 18_600, rmClose: 3_900, indirectMat: 1_200, dl: 24_000, kiln: 4_800, studioRent: 6_000, supervisor: 3_600, wipOpen: 2_500, wipClose: 3_100, fgOpen: 6_000, fgClose: 7_400, sales: 98_000, showroom: 4_800, salesStaff: 9_000, office: 5_400 };
const spUsed = SP.rmOpen + SP.rmBuy - SP.rmClose, spDM = spUsed - SP.indirectMat;
const spMOH = SP.indirectMat + SP.kiln + SP.studioRent + SP.supervisor;
const spMfg = spDM + SP.dl + spMOH, spCOGM = SP.wipOpen + spMfg - SP.wipClose, spCOGS = SP.fgOpen + spCOGM - SP.fgClose;
const spGross = SP.sales - spCOGS, spPeriod = SP.showroom + SP.salesStaff + SP.office, spOI = spGross - spPeriod;

// ---------------------------------------------------------------- independent recomputations for checks
const chk = {
  hbGreenPerGreenKg: 0.6 * 8.2 + 0.25 * 10.4 + 0.15 * 12.6,
  roaster: 48_000 + 9_000,
  dep: (48_000 + 9_000 - 8_000) / 7,
  foh: 45_000 + 7_000 + 2_500 + 3_600 + 1_400 + 1_500 + 2_000,
};
chk.green = 1.19 * chk.hbGreenPerGreenKg;
chk.h1 = { dm: chk.green + 0.9, dl: 0.09 * 25, voh: 0.09 * 6, foh: chk.foh / 5_000 };
chk.h1.total = chk.h1.dm + chk.h1.dl + chk.h1.voh + chk.h1.foh;
chk.h250 = { dm: chk.green + 4 * 0.35, dl: 0.2 * 25, voh: 0.2 * 6, foh: chk.foh / 5_000 };
chk.h250.total = chk.h250.dm + chk.h250.dl + chk.h250.voh + chk.h250.foh;
chk.lotGreen = 71.4 * 8.2 + 29.75 * 10.4 + 17.85 * 12.6;

const costTable = (c, name) => [
  ['Green coffee', 'Direct materials', f2(c.green)],
  [name, 'Direct materials', f2(c.pack)],
  ['Roasting and packing labour', 'Direct labour', f2(c.dl)],
  ['Variable overhead (gas, power, payroll costs)', 'Manufacturing overhead', f2(c.voh)],
  [`Fixed overhead ($${f0(FOH)} ÷ ${f0(ST.denominatorKg)} kg)`, 'Manufacturing overhead', f2(c.foh)],
];

export default {
  slug: 'managerial-accounting-and-cost-concepts',
  title: 'Managerial accounting and cost concepts',
  blurb: 'What managers need from accounting that the financial statements do not give them, and the vocabulary of cost: cost objects, direct and indirect costs, product and period costs, prime and conversion costs, and how the cost of roasting coffee flows through inventory into cost of goods sold.',
  status: 'reviewed',
  objectives: [
    'Explain how managerial accounting differs from financial accounting in its users, rules, time horizon, level of detail and data.',
    'Classify costs as direct or indirect to a cost object, and as product or period costs.',
    'Calculate a product’s prime cost, conversion cost and full product cost from a cost card.',
    'Record the flow of product costs from raw materials through work in process and finished goods to cost of goods sold, and calculate cost of goods manufactured.',
    'Explain why IAS 2 and ASC 330 put fixed production overhead into inventory on normal capacity, and why that cost is not the cost of one more unit.',
  ],
  prerequisites: [
    { lesson: 'f02/inventory-and-cost-of-goods-sold', why: 'Inventory, cost of goods sold and how a cost moves from the balance sheet to the income statement.' },
    { lesson: 'f02/income-statement', why: 'The multi-step income statement, gross profit and operating expenses.' },
    { lesson: 'f01/journal-entries', why: 'Recording transactions as debits and credits.' },
  ],
  case: 'lantern',
  concept: [
    { case: `October 2029. Lantern’s fixed-price contract with Kilnworth Roasting ends on 31 December 2029, and Ana Lim has to decide whether to keep buying roasted coffee at Kilnworth’s $${f2(k250)} a kilogram or to roast it in-house. Lantern’s financial statements can tell Ana what the business earned last year. They cannot say what a kilogram of House Blend would cost to roast, which of those costs would change if Lantern roasted more, or whether a wholesale price of $${f2(ws)} a kilogram would cover them. Those are the questions this course answers.` },
    { callout: 'note', title: 'Where Lantern is now (all fictional)', html: `Ana founded Lantern on 1 March 2026. In its first year it sold coffee online, catered and ran workshops: revenue $${f0(F02D.revenue)}, net income $${f0(F02D.netIncome)}. On ${dateText(F03F.cafes.opened)} it opened two cafés, ${F03F.cafes.names[0]} and ${F03F.cafes.names[1]}, on five-year leases. On ${F05_KITCHEN.opens} a second kitchen opened for baking and catering, and Lantern launched canned Cold Brew. ${F05_HOLLIS.name} bought ${pc(F05_HOLLIS.stake, 0)}% of the company for $${f0(F05_HOLLIS.cash)} and joined the board, and Coastline Bank lent $${f0(F08_FINANCING.termLoan)}. ${PEOPLE.farah.name} has run the cafés as operations manager since January 2028. Lantern still buys all its roasted coffee: in 2029 at a fixed $${f2(k250)} a kilogram from Kilnworth. Internal use is about ${f0(kgInt)} kg a year, and Ana has found wholesale customers who would take about ${f0(kgWs)} kg more. If Ana goes ahead, ${PEOPLE.kwame.name} joins as head roaster on 1 December 2029 at $${f0(PEOPLE.kwame.salary)} a year, and ${RO.machine} costs $${f0(RO.price)} plus $${f0(RO.installation)} to install.` },
    { p: 'The accounting you have met so far, <g>financial accounting</g>, produces general-purpose statements for people outside the business: lenders, shareholders, tax authorities. It follows a rule book (US GAAP or IFRS), looks back at what happened, reports the company as a whole, and is often audited. <g>Managerial accounting</g> produces information for the people who run the business. It has no external rule book, so it can be as detailed, as forward-looking and as rough as a decision needs; it measures parts of the business (a product, a café, a customer) and freely mixes money with quantities such as kilograms, hours and transactions.' },
    { quote: { text: '“Management accounting is a profession that involves partnering in management decision-making …”', cite: 'Institute of Management Accountants, <i>Definition of Management Accounting</i> (2008), as reported by Accounting Today' } },
    { table: {
      caption: 'Financial and managerial accounting at Lantern',
      head: ['', 'Financial accounting', 'Managerial accounting'],
      rows: [
        ['Main users', 'Coastline Bank, Hollis Avery as a shareholder, the tax authority', 'Ana, Farah Delgado, Kwame Asante, the board'],
        ['Rules', 'US GAAP (or IFRS); often audited', 'None imposed; whatever helps the decision'],
        ['Time', 'The past year, quarter or month', 'Mostly the future: budgets, plans, “what if”'],
        ['Detail', 'The company as a whole', 'A product, a café, a batch, a customer'],
        ['Data', 'Money', 'Money, kilograms, hours, transactions, scores'],
        ['A typical question', 'What did Lantern earn in 2029?', 'What will a kilogram of House Blend cost to roast in 2030?'],
      ],
      align: ['l', 'l', 'l'],
    } },
    { p: 'Managerial accounting starts with a simple idea: before you can say what something costs, you must say what the “something” is. A <g>cost object</g> is anything whose cost you want to measure separately: a kilogram of House Blend, a wholesale customer, the roastery, the Millbrook café, a catering job. The same cost can then be described in several ways, each answering a different question: is it traceable to the cost object or shared (direct or indirect)? Does it belong in inventory or in this period’s expenses (product or period cost)? And does it change with volume (variable or fixed, the subject of Cost behaviour)?' },
  ],
  theory: [
    { h: 'Direct and indirect costs' },
    { p: `A <g>direct cost</g> can be traced to the cost object economically; an <g>indirect cost</g> is shared by several cost objects or not worth tracing, so it has to be allocated. The green coffee in a kilogram of House Blend is direct: Kwame weighs it into each batch. The gas the roaster burns is, strictly, traceable to each batch, but nobody meters it batch by batch, so it is treated as indirect. Kwame’s $${f0(PEOPLE.kwame.salary)} salary is indirect to a kilogram of coffee, because it is spread over thousands of kilograms and five products, but it is direct to the roastery as a whole: it would not exist without it. Whether a cost is direct depends on the cost object, not on the cost.` },
    { p: `That is why “fixed” and “indirect” are different ideas. Kwame’s salary is fixed and direct to the roastery; each café’s $${f0(12 * F03F.cafes.lease.monthlyEach)} a year of rent is fixed and direct to that café. A cost is indirect only relative to a smaller cost object it is shared across.` },
    { h: 'Merchandisers, manufacturers and service businesses' },
    { p: 'A merchandiser buys goods and resells them: its inventory is one account, and its cost of goods sold is what it paid for the goods sold (F02). A manufacturer turns materials into products, so its inventory sits in three stages: <g>raw materials</g> bought but not yet used, <g>work in process</g> started but not finished, and <g>finished goods</g> waiting to be sold. A service business (catering, training) sells work rather than goods and holds little inventory. Until 2029 Lantern has been a merchandiser and a service business. From January 2030 the roastery makes it a manufacturer as well, while the shop stays partly a merchandiser: Lantern will still buy decaf from Kilnworth, and gift boxes, Cold Brew packs and equipment from other suppliers.' },
    { p: `To keep the three stages apart, F12 extends F02’s chart of accounts: Raw Materials—Green Coffee (113) and Raw Materials—Packaging (114); Work in Process—Roasting (117) and Work in Process—Packing (119), the roastery’s two departments; Finished Goods—Roasted Coffee (121); and Manufacturing Overhead (511), a clearing account that collects actual overhead on the debit side and the overhead charged to products on the credit side. Wholesale sales go to Wholesale Coffee Revenue (407).` },
    { h: 'Product costs and period costs' },
    { p: 'A <g>product cost</g> (or inventoriable cost) is a cost of making the product. It is held in inventory, an asset, until the product is sold, and only then becomes an expense, cost of goods sold. A manufacturer’s product costs have three parts: <g>direct materials</g>, <g>direct labour</g> and <g>manufacturing overhead</g>, everything else it costs to run production. A <g>period cost</g> is charged as an expense in the period it is incurred: selling costs (the wholesale rep’s commission, delivery to customers, trade shows) and administrative costs (Ana’s salary, the accountant, the office). The test is the function of the cost, not its size: the delivery van’s fuel is a period cost because it is spent after the coffee is finished, selling it.' },
    { p: 'Two subtotals are useful. <g>Prime cost</g> is direct materials plus direct labour, the costs traced straight to the product. <g>Conversion cost</g> is direct labour plus manufacturing overhead, the cost of turning materials into a finished product. Direct labour belongs to both, so prime cost plus conversion cost is more than the product cost.' },
    { table: {
      caption: `The standard cost of one kilogram of House Blend in 250 g bags, 2030 budget (fictional)`,
      head: ['Cost', 'Element', '$ a kg'],
      rows: costTable(H250, 'Four 250 g valve bags with labels'),
      foot: [['Product cost', 'Prime $' + f2(H250.prime) + '; conversion $' + f2(H250.conversion), f2(H250.total)]],
      align: ['l', 'l', 'r'],
      note: `Green coffee: ${f2(GREEN.standardYield)} green kg (the 16% roast loss) of a blend costing $${f2(hbGreenPrice)} a green kg. Labour: ${f2(hoursPerKg('250g'))} hours a kg at $${f2(ST.labourRate)}. Variable overhead: $${f2(ST.vohRate)} a labour hour. Fixed overhead: $${f0(FOH)} a year spread over the ${f0(kgB)} kg Lantern plans to roast in 2030.`,
    } },
    { p: `The fixed overhead line is ${pc(H250.foh / H250.total, 0)}% of the cost and is the least “real” number in the card. It is Kwame’s salary, the roaster’s $${f0(RO.depreciation)} a year of depreciation, maintenance, insurance, utilities, cupping and $${f0(ST.foh.occupancy)} of occupancy, divided by a planned volume. The occupancy is not a payment: it is what the kitchen corner the roaster stands in could earn as a sublet, charged to the roastery so that its cost reflects what Lantern gives up, an <g>opportunity cost</g>. Roast fewer kilograms and each one carries more of the same $${f0(FOH)}; roast more and each carries less.` },
    { h: 'How product costs flow through the accounts' },
    { figure: {
      svg: '<svg viewBox="0 0 660 190" xmlns="http://www.w3.org/2000/svg" font-family="inherit" font-size="12"><defs><marker id="mc-ar" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="var(--ink-3)"/></marker></defs><g fill="none" stroke="var(--rule-strong)" stroke-width="1.5"><rect x="8" y="90" width="110" height="56" rx="6"/><rect x="146" y="90" width="110" height="56" rx="6"/><rect x="284" y="90" width="110" height="56" rx="6"/><rect x="422" y="90" width="110" height="56" rx="6"/><rect x="560" y="90" width="92" height="56" rx="6"/></g><g fill="var(--ink)" text-anchor="middle"><text x="63" y="113">Raw materials</text><text x="63" y="130" fill="var(--ink-3)">113, 114</text><text x="201" y="113">WIP—Roasting</text><text x="201" y="130" fill="var(--ink-3)">117</text><text x="339" y="113">WIP—Packing</text><text x="339" y="130" fill="var(--ink-3)">119</text><text x="477" y="113">Finished goods</text><text x="477" y="130" fill="var(--ink-3)">121</text><text x="606" y="113">Cost of</text><text x="606" y="130">goods sold</text></g><g stroke="var(--ink-3)" stroke-width="1.5" marker-end="url(#mc-ar)"><line x1="118" y1="118" x2="144" y2="118"/><line x1="256" y1="118" x2="282" y2="118"/><line x1="394" y1="118" x2="420" y2="118"/><line x1="532" y1="118" x2="558" y2="118"/><line x1="201" y1="40" x2="201" y2="88"/><line x1="339" y1="40" x2="339" y2="88"/><line x1="63" y1="40" x2="63" y2="88"/></g><g fill="var(--series-1)" text-anchor="middle"><text x="63" y="30">Green coffee, bags bought</text><text x="201" y="18">Direct labour</text><text x="201" y="33">+ overhead applied</text><text x="339" y="18">Bags, labour</text><text x="339" y="33">+ overhead applied</text></g><g fill="var(--ink-3)" text-anchor="middle"><text x="201" y="172">Balance sheet: inventory (an asset)</text><text x="606" y="172">Income statement</text></g></svg>',
      caption: 'Product costs move with the coffee: from raw materials into the two work-in-process accounts, where labour and overhead are added, to finished goods, and into cost of goods sold when the coffee is sold.',
      alt: 'A flow diagram of five boxes from left to right: raw materials (accounts 113 and 114), work in process—roasting (117), work in process—packing (119), finished goods (121) and cost of goods sold, joined by arrows. Arrows from above show green coffee and bags bought entering raw materials, direct labour and overhead applied entering roasting, and bags, labour and overhead applied entering packing. A label under the first four boxes says they are inventory on the balance sheet; the last box is on the income statement.',
    } },
    { p: `Every step is a journal entry that moves cost from one inventory account to the next. Overhead needs a detour, because its actual amount is known only at the end of the year. As overhead is incurred it is debited to Manufacturing Overhead; as products are made, overhead is charged to work in process at the budgeted rate ($${f2(RATE)} a kilogram for fixed overhead, $${f2(ST.vohRate)} a labour hour for variable overhead) and credited to Manufacturing Overhead. Any balance left at the year end is usually closed to cost of goods sold; Job and process costing covers that. January 2030’s share of Kwame’s salary and of the roaster’s depreciation, for example, would be recorded like this:` },
    { journal: { caption: 'Actual overhead for January 2030 (fictional)', entries: [
      { date: '2030-01-31', lines: [L('Manufacturing Overhead', janSalary + janDep, 'dr'), L('Wages Payable', janSalary, 'cr'), L('Accumulated Depreciation—Equipment', janDep, 'cr')], memo: `Kwame’s salary for January ($${f0(PEOPLE.kwame.salary)} ÷ 12) and a month of the roaster’s depreciation ($${f0(ST.foh.depreciation)} ÷ 12).` },
    ] } },
    { p: 'For a period as a whole the flow is summarised in a schedule. The cost of the goods finished in the period, the <g>cost of goods manufactured</g>, plays the part that purchases play for a merchandiser:' },
    { math: String.raw`\text{COGM} = \text{opening WIP} + \text{DM used} + \text{DL} + \text{MOH applied} - \text{closing WIP}` },
    { math: String.raw`\text{COGS} = \text{opening finished goods} + \text{COGM} - \text{closing finished goods}` },
    { callout: 'standards', title: 'IAS 2 and ASC 330: what goes into inventory', html: `For the external statements the rules are not optional. IAS 2 <i>Inventories</i> says inventory costs comprise the costs of purchase, costs of conversion and other costs of bringing inventories to their present location and condition (paragraph 10). Conversion costs include direct labour and a systematic allocation of fixed and variable production overheads (paragraph 12). Fixed production overhead is allocated on the <g>normal capacity</g> of the facilities; the amount per unit is not increased because production is low, and unallocated overhead is expensed in the period (paragraph 13). Abnormal waste, most storage, administrative overheads that do not bring inventory to its present condition, and selling costs are excluded (paragraph 16). US GAAP (ASC 330) also allocates fixed production overhead on normal capacity: abnormally low production does not increase the amount per unit (ASC 330-10-30-6), and the unallocated part is expensed. Including fixed production overhead in inventory in this way is called <b>absorption costing</b>; Job and process costing compares it with variable costing, which leaves fixed overhead out of inventory and is used only for internal reports.` },
    { h: 'Costs for decisions' },
    { p: `The standard cost card answers the question IAS 2 asks, what did this inventory cost to make, with one adjustment. The occupancy charge is rent forgone, not a cost Lantern has incurred, so for the external statements the $${f2(OCC_KG)} a kilogram it adds comes out, and a fair share of the rent Lantern actually pays on the kitchen goes in. (This lesson’s entries keep the internal card, so that one set of figures runs through the course.) The card does not answer Ana’s question in October 2029: what will change if Lantern roasts? Three ideas from Foundations of Finance come back here and are developed in Relevant costs for decisions. A <g>sunk cost</g> cannot be recovered whatever is decided: once the $${f0(RO.cost)} roaster is installed it is sunk, but in October 2029 it is not yet bought, so it is still part of the decision. An opportunity cost is a benefit given up: the $${f0(RO.occupancy.annual)} a year the kitchen corner could earn as a sublet. And a <b>differential cost</b> is the difference in cost between two options: Kilnworth’s price against the roastery’s own costs, which the Cost-volume-profit lesson compares kilogram by kilogram. The phrase that sums up managerial accounting is “different costs for different purposes”.` },
  ],
  formulas: [
    { id: 'mc-prime', name: 'Prime cost', tex: String.raw`\text{Prime cost} = \text{DM} + \text{DL}`, where: [[String.raw`\text{DM}`, 'Direct materials: materials traced to the product', '$ (in total or per unit)'], [String.raw`\text{DL}`, 'Direct labour: wages traced to the product', '$']] },
    { id: 'mc-conversion', name: 'Conversion cost', tex: String.raw`\text{Conversion cost} = \text{DL} + \text{MOH}`, where: [[String.raw`\text{DL}`, 'Direct labour', '$'], [String.raw`\text{MOH}`, 'Manufacturing overhead: every other production cost', '$']], note: 'Direct labour is in both prime and conversion cost.' },
    { id: 'mc-product-cost', name: 'Product cost', tex: String.raw`\text{Product cost} = \text{DM} + \text{DL} + \text{MOH}`, where: [[String.raw`\text{DM}, \text{DL}, \text{MOH}`, 'Direct materials, direct labour and manufacturing overhead (applied at a predetermined rate)', '$']], assumptions: 'Under absorption costing (IAS 2, ASC 330) MOH includes fixed production overhead allocated on normal capacity.' },
    { id: 'mc-cogm', name: 'Cost of goods manufactured', tex: String.raw`\text{COGM} = \text{WIP}_0 + \text{DM}_{\text{used}} + \text{DL} + \text{MOH} - \text{WIP}_1`, where: [[String.raw`\text{WIP}_0, \text{WIP}_1`, 'Work in process at the start and end of the period', '$'], [String.raw`\text{DM}_{\text{used}}`, 'Direct materials used: opening raw materials + purchases − closing raw materials − indirect materials', '$'], [String.raw`\text{DL}, \text{MOH}`, 'Direct labour and manufacturing overhead charged to production in the period', '$']] },
    { id: 'mc-cogs', name: 'Cost of goods sold (manufacturer)', tex: String.raw`\text{COGS} = \text{FG}_0 + \text{COGM} - \text{FG}_1`, where: [[String.raw`\text{FG}_0, \text{FG}_1`, 'Finished goods at the start and end of the period', '$'], [String.raw`\text{COGM}`, 'Cost of goods manufactured', '$']], note: 'A merchandiser’s version has purchases in place of COGM (F02).' },
  ],
  examples: [
    {
      level: 'simple', title: 'What a kilogram of House Blend in 1 kg bags costs', fictional: true,
      setup: `The 2030 standard cost card for House Blend in 1 kg bags, which wholesale customers buy at $${f2(ws)} a kg, has green coffee $${f2(H1.green)}, the bag $${f2(H1.pack)}, ${f2(hoursPerKg('1kg'))} labour hours at $${f2(ST.labourRate)}, variable overhead at $${f2(ST.vohRate)} a labour hour and fixed overhead at $${f2(RATE)} a kg. Find the prime cost, the conversion cost and the product cost, and the gross margin at the wholesale price.`,
      steps: [
        `Direct materials: green $${f2(H1.green)} + bag $${f2(H1.pack)} = $${f2(H1.dm)}. Direct labour: ${f2(hoursPerKg('1kg'))} × $${f2(ST.labourRate)} = $${f2(H1.dl)}.`,
        `Manufacturing overhead: variable ${f2(hoursPerKg('1kg'))} × $${f2(ST.vohRate)} = $${f2(H1.voh)}, plus fixed $${f2(H1.foh)}: $${f2(H1.moh)}.`,
        `Prime cost = DM + DL = $${f2(H1.dm)} + $${f2(H1.dl)} = $${f2(H1.prime)}. Conversion cost = DL + MOH = $${f2(H1.dl)} + $${f2(H1.moh)} = $${f2(H1.conversion)}.`,
        `Product cost = DM + DL + MOH = $${f2(H1.dm)} + $${f2(H1.dl)} + $${f2(H1.moh)} = $${f2(H1.total)} a kg.`,
        `Gross margin at $${f2(ws)}: $${f2(ws)} − $${f2(H1.total)} = $${f2(ws - H1.total)} a kg, ${pc((ws - H1.total) / ws)}% of the price.`,
      ],
      answer: `Prime cost $${f2(H1.prime)}, conversion cost $${f2(H1.conversion)}, product cost $${f2(H1.total)} a kg; gross margin $${f2(ws - H1.total)} a kg (${pc((ws - H1.total) / ws)}%).`,
      interpretation: `An ${pc((ws - H1.total) / ws)}% gross margin looks thin, but $${f2(H1.foh)} of the $${f2(H1.total)} is fixed overhead that Lantern pays whether or not this kilogram is roasted. The cost that changes with one more kilogram is the variable part, $${f2(H1.variable)}, so each extra wholesale kilogram adds $${f2(ws - H1.variable)} before delivery and commission. Kilnworth would charge $${f2(k1)} for the same kilogram.`,
    },
    {
      level: 'challenging', title: 'Cost of goods manufactured at a pottery', fictional: true,
      setup: `Saltmarsh Pottery (fictional) makes tableware. In 2029 its raw materials (clay and glazes) were $${f0(SP.rmOpen)} at the start of the year and $${f0(SP.rmClose)} at the end; it bought $${f0(SP.rmBuy)}, of which $${f0(SP.indirectMat)} went on sanding pads and kiln wash used across all products. Potters’ wages were $${f0(SP.dl)}. Other production costs: kiln electricity $${f0(SP.kiln)}, the studio’s share of rent $${f0(SP.studioRent)}, the studio supervisor $${f0(SP.supervisor)} (overhead charged equals actual). Work in process was $${f0(SP.wipOpen)} at the start and $${f0(SP.wipClose)} at the end; finished goods $${f0(SP.fgOpen)} and $${f0(SP.fgClose)}. Sales were $${f0(SP.sales)}; the showroom’s rent ($${f0(SP.showroom)}), sales staff ($${f0(SP.salesStaff)}) and the office ($${f0(SP.office)}) are the other costs. Find cost of goods manufactured, cost of goods sold and operating income.`,
      steps: [
        `Materials used: $${f0(SP.rmOpen)} + $${f0(SP.rmBuy)} − $${f0(SP.rmClose)} = $${f0(spUsed)}. The $${f0(SP.indirectMat)} of pads and kiln wash cannot be traced to a product, so it is overhead: direct materials = $${f0(spDM)}.`,
        `Manufacturing overhead = indirect materials $${f0(SP.indirectMat)} + kiln $${f0(SP.kiln)} + studio rent $${f0(SP.studioRent)} + supervisor $${f0(SP.supervisor)} = $${f0(spMOH)}.`,
        `Manufacturing costs of the year = DM $${f0(spDM)} + DL $${f0(SP.dl)} + MOH $${f0(spMOH)} = $${f0(spMfg)}. COGM = $${f0(SP.wipOpen)} + $${f0(spMfg)} − $${f0(SP.wipClose)} = $${f0(spCOGM)}.`,
        `COGS = opening finished goods $${f0(SP.fgOpen)} + COGM $${f0(spCOGM)} − closing finished goods $${f0(SP.fgClose)} = $${f0(spCOGS)}.`,
        `Gross profit = $${f0(SP.sales)} − $${f0(spCOGS)} = $${f0(spGross)}. The showroom, sales staff and office are period costs: $${f0(spPeriod)}. Operating income = $${f0(spOI)}.`,
      ],
      table: { caption: 'Saltmarsh Pottery: schedule of cost of goods manufactured and sold, 2029 (fictional, $)', head: ['', '$'], rows: [
        ['Opening work in process', f0(SP.wipOpen)], ['Direct materials used', f0(spDM)], ['Direct labour', f0(SP.dl)], ['Manufacturing overhead', f0(spMOH)], ['Less closing work in process', `(${f0(SP.wipClose)})`],
        ['Cost of goods manufactured', f0(spCOGM)], ['Add opening finished goods', f0(SP.fgOpen)], ['Less closing finished goods', `(${f0(SP.fgClose)})`],
      ], foot: [['Cost of goods sold', f0(spCOGS)]], align: ['l', 'r'] },
      answer: `Cost of goods manufactured $${f0(spCOGM)}; cost of goods sold $${f0(spCOGS)}; operating income $${f0(spOI)}.`,
      interpretation: `Prime cost was $${f0(spDM + SP.dl)} and conversion cost $${f0(SP.dl + spMOH)}. Two traps: indirect materials are overhead, not direct materials, and the showroom’s rent is a period cost even though the studio’s rent is a product cost. Putting the showroom into overhead would have parked part of it in closing inventory and overstated this year’s income.`,
    },
    {
      level: 'applied', title: 'Following Lantern’s first wholesale lot through the accounts', fictional: true,
      setup: `Kwame plans to roast and pack ${LOT} kg of House Blend in 1 kg bags in the second week of January 2030 and sell it to wholesale customers at $${f2(ws)} a kg. Record the lot at standard cost, from buying the green coffee to the sale, using F12’s chart. Fixed overhead is applied in Roasting at $${f2(RATE)} a kg; variable overhead in each department at $${f2(ST.vohRate)} a labour hour.`,
      steps: [
        `Green coffee: ${f2(lotGreenKg)} green kg (${LOT} × ${f2(GREEN.standardYield)}), ${greenByOrigin.map((g) => `${f2(g.kg)} kg ${g.o} $${f2(g.cost)}`).join(', ')}: $${f2(lotGreen)}. Bags: ${LOT} × $${f2(FORMATS['1kg'].packagingPerBag)} = $${f2(lotPack)}. Both go to raw materials when bought and to work in process when issued.`,
        `Roasting adds ${roastH} labour hours ($${f2(roastDL)}) and overhead applied: variable ${roastH} × $${f2(ST.vohRate)} = $${f2(roastVOH)} and fixed ${LOT} × $${f2(RATE)} = $${f2(lotFOH)}, $${f2(roastApplied)} in all. Roasting’s cost, $${f2(lotGreen)} + $${f2(roastDL)} + $${f2(roastApplied)} = $${f2(wipRoast)}, moves to Packing.`,
        `Packing adds the bags $${f2(lotPack)}, ${packH} labour hours $${f2(packDL)} and variable overhead $${f2(packVOH)}: $${f2(wipPack)} goes to finished goods, $${f2(wipPack / LOT)} a kg, the cost card’s figure.`,
        `The sale: revenue ${LOT} × $${f2(ws)} = $${f2(lotSales)}; cost of goods sold $${f2(wipPack)}; gross profit $${f2(lotGross)}.`,
      ],
      journal: { entries: lotEntries },
      answer: `Twelve entries carry $${f2(wipPack)} of product cost from raw materials to cost of goods sold; the lot earns a gross profit of $${f2(lotGross)}.`,
      interpretation: `Until the sale, every dollar stays on the balance sheet as inventory; none of it is an expense. The $${f2(roastApplied + packVOH)} credited to Manufacturing Overhead ($${f2(roastApplied)} in Roasting and $${f2(packVOH)} in Packing) is overhead charged to the coffee at budgeted rates, not the overhead actually paid: January’s actual overhead (such as Kwame’s salary) is debited to the same account, and the two are compared at the year end.`,
    },
  ],
  demo: [
    { widget: 'mc-cost-card', intro: 'Change the volume Lantern plans to roast, the green-coffee price and the fixed overhead budget, and watch the product cost of a kilogram of House Blend in 1 kg bags move. Notice which lines move with volume and which do not.' },
  ],
  mistakes: [
    { title: 'Putting period costs into inventory', html: 'Selling and administrative costs are expensed when incurred, however closely they follow the product: the wholesale rep’s commission, delivery to customers and Ana’s salary are not part of a kilogram’s product cost. Capitalising them in inventory delays the expense and overstates profit while stock is building up.' },
    { title: 'Calling every fixed cost indirect', html: `Fixed and indirect are different classifications. Kwame’s salary is fixed and direct to the roastery; a café’s rent is fixed and direct to that café. Ask “direct to what?” before classifying.` },
    { title: 'Reading the full product cost as the cost of one more unit', html: `$${f2(H1.total)} a kg includes $${f2(RATE)} of fixed overhead spread over ${f0(kgB)} kg. One more kilogram adds only the variable $${f2(H1.variable)}. Pricing a one-off order at full cost can turn away profitable business; Relevant costs for decisions shows when.` },
    { title: 'Confusing cost of goods manufactured with cost of goods sold', html: 'COGM is the cost of what was finished in the period; COGS is the cost of what was sold. They differ by the change in finished goods, just as a merchandiser’s purchases differ from its cost of goods sold by the change in inventory.' },
    { title: 'Thinking internal reports must follow GAAP', html: 'Managerial reports can use any cost a decision needs, including opportunity costs such as the kitchen corner’s sublet value, which no external statement would show. Only inventory in the external statements must follow IAS 2 or ASC 330.' },
  ],
  application: [
    { p: `In October 2029 Ana asks for three things before the board meets. First, a product cost per kilogram that Lantern can use for its 2030 inventory and statements: the standard cost card, $${f2(H250.total)} a kg for House Blend in 250 g bags and $${f2(H1.total)} in 1 kg bags, built on absorption costing as IAS 2 requires (with actual rent in place of the occupancy charge in the published statements). Second, the costs that would change if Lantern roasts: green coffee, bags, labour and variable overhead, together $${f2(H1.variable)} a kg for House Blend in 1 kg bags, against Kilnworth’s $${f2(k1)}; and the fixed $${f0(FOH)} a year that roasting brings in, including the $${f0(PEOPLE.kwame.salary)} salary and the roaster itself, still avoidable until the order is signed. Third, who is responsible for what: Kwame for the roastery’s costs, Farah for the cafés, Ana for the wholesale programme.` },
    { p: `${F05_HOLLIS.name}, who joined the board as a ${pc(F05_HOLLIS.stake, 0)}% shareholder, asks the obvious question: if a kilogram costs $${f2(H1.total)} to make and wholesale customers pay $${f2(ws)}, is wholesale worth the effort? The answer depends on which costs are fixed and how many kilograms carry them, which is why the next two lessons study cost behaviour and cost-volume-profit analysis before the roaster is ordered.` },
    { callout: 'key', title: 'Different costs for different purposes', html: 'Inventory valuation needs full product cost under the accounting standards; pricing and make-or-buy decisions need the costs that change; performance reports need the costs a manager controls. One business, one set of transactions, several correct “costs”.' },
  ],
  summary: [
    'Managerial accounting serves people inside the business: it is forward-looking, detailed, unregulated and mixes money with physical measures.',
    'A cost is direct or indirect only relative to a cost object; fixed is not the same as indirect.',
    'Product costs (direct materials, direct labour, manufacturing overhead) stay in inventory until the product is sold; period costs (selling and administrative) are expensed when incurred.',
    'Prime cost = DM + DL; conversion cost = DL + MOH; product cost = DM + DL + MOH.',
    'A manufacturer’s costs flow from raw materials through work in process and finished goods to cost of goods sold; COGM = opening WIP + manufacturing costs − closing WIP.',
    'IAS 2 and ASC 330 require fixed production overhead in inventory, allocated on normal capacity (absorption costing); that per-unit figure is not the cost of one more unit.',
  ],
  glossary: [
    { term: 'Cost object', def: 'Anything whose cost is measured separately: a product, a batch, a customer, a café, a department or a project.' },
    { term: 'Direct cost', def: 'A cost that can be traced to a particular cost object economically, such as the green coffee in a kilogram of roasted coffee. Whether a cost is direct depends on the cost object chosen.' },
    { term: 'Indirect cost', def: 'A cost shared by several cost objects, or not worth tracing to each, so it must be allocated to them, such as a head roaster’s salary spread over the coffees roasted.' },
    { term: 'Product cost', def: 'A cost of making a product (direct materials, direct labour and manufacturing overhead), held in inventory as an asset until the product is sold and then charged to cost of goods sold. Also called an inventoriable cost.' },
    { term: 'Period cost', def: 'A cost charged as an expense in the period it is incurred rather than held in inventory: selling, administrative and other non-production costs.' },
    { term: 'Direct materials', def: 'Materials that become part of a product and can be traced to it, such as the green coffee and bags in packed roasted coffee.' },
    { term: 'Direct labour', def: 'The wages of people who work on a product and whose time can be traced to it, such as roasting and packing hours.' },
    { term: 'Manufacturing overhead', def: 'All production costs other than direct materials and direct labour: indirect materials and labour, supervision, depreciation, maintenance, utilities and occupancy of the production facilities. Also called factory or production overhead.' },
    { term: 'Prime cost', def: 'Direct materials plus direct labour: the production costs traced straight to a product.' },
    { term: 'Conversion cost', def: 'Direct labour plus manufacturing overhead: the cost of turning materials into a finished product.' },
    { term: 'Raw materials', def: 'A manufacturer’s inventory of materials bought for production but not yet used, such as green coffee and empty bags.' },
    { term: 'Work in process', def: 'A manufacturer’s inventory of products started but not finished, carrying the materials, labour and overhead put into them so far. Also called work in progress.' },
    { term: 'Finished goods', def: 'A manufacturer’s inventory of completed products waiting to be sold.' },
    { term: 'Cost of goods manufactured', def: 'The cost of the products finished in a period and transferred to finished goods: opening work in process plus the period’s manufacturing costs less closing work in process.' },
    { term: 'Normal capacity', def: 'The production a business expects to achieve on average over several periods under normal circumstances, allowing for planned maintenance. IAS 2 and ASC 330 allocate fixed production overhead to inventory on this basis.' },
  ],
  references: [
    { text: 'Franklin, M., Graybeal, P. and Cooper, D. (2019). <i>Principles of Accounting, Volume 2: Managerial Accounting</i>, section 1.2 “Distinguish between Financial and Managerial Accounting”. OpenStax.', url: 'https://openstax.org/books/principles-managerial-accounting/pages/1-2-distinguish-between-financial-and-managerial-accounting', checked: '2026-12-22' },
    { text: 'Franklin, M., Graybeal, P. and Cooper, D. (2019). <i>Principles of Accounting, Volume 2: Managerial Accounting</i>, section 2.1 “Distinguish between Merchandising, Manufacturing, and Service Organizations”. OpenStax.', url: 'https://openstax.org/books/principles-managerial-accounting/pages/2-1-distinguish-between-merchandising-manufacturing-and-service-organizations', checked: '2026-12-22' },
    { text: 'Australian Accounting Standards Board. <i>Compiled AASB 102 Inventories</i> (compiled 31 December 2021), which incorporates IAS 2 with its paragraph numbering; paragraphs 10, 12, 13 and 16. Federal Register of Legislation.', url: 'https://www.legislation.gov.au/F2015L01624/2021-12-31/2021-12-31/text/original/epub/OEBPS/document_1/document_1.html', checked: '2026-12-22' },
    { text: 'RSM US LLP (April 2023). <i>Inventory valuation considerations in the forecasted economy</i> (ASC 330: fixed production overhead allocated on normal capacity; ASC 330-10-30-6).', url: 'https://rsmus.com/content/dam/rsm/insights/financial-reporting/1pdf/Inventory-valuation-considerations-in-the-forecasted-economy.pdf', checked: '2026-12-22' },
    { text: 'Accounting Today (12 December 2008). “IMA redefines management accounting” (the Institute of Management Accountants’ 2008 definition).', url: 'https://www.accountingtoday.com/news/ima-redefines-management-accounting', checked: '2026-12-22' },
  ],
  checks: [
    { what: 'Kilnworth 250 g price ($/kg)', value: 37.5, shown: 37.50, tol: 1e-9 },
    { what: 'Wholesale House Blend price ($/kg)', value: 30, shown: 30.00, tol: 1e-9 },
    { what: 'Kilnworth 1 kg price ($/kg)', value: 36.5, shown: 36.50, tol: 1e-9 },
    { what: 'F02 revenue 2026', value: F02D.revenue, shown: 193320, tol: 0.5 },
    { what: 'F02 net income 2026', value: F02D.netIncome, shown: 27387, tol: 0.5 },
    { what: 'Hollis stake (%)', value: 0.3 * 100, shown: 30, tol: 1e-9 },
    { what: 'Hollis paid', value: F05_HOLLIS.cash, shown: 75000, tol: 0 },
    { what: 'Coastline loan', value: F08_FINANCING.termLoan, shown: 80000, tol: 0 },
    { what: 'Internal kg', value: 500 + 150 + 150 + 100 + 200 + 100 + 1000 + 200 + 200 + 150, shown: 2750, tol: 0 },
    { what: 'Wholesale kg', value: 1300 + 400 + 250 + 200 + 100, shown: 2250, tol: 0 },
    { what: 'Kwame salary', value: 45_000, shown: 45000, tol: 0 },
    { what: 'Roaster price', value: 48_000, shown: 48000, tol: 0 },
    { what: 'Installation', value: 57_000 - 48_000, shown: 9000, tol: 0 },
    { what: 'Café rent a year', value: 12 * 2_000, shown: 24000, tol: 0 },
    { what: 'HB green blend price ($/green kg)', value: chk.hbGreenPerGreenKg, shown: 9.41, tol: 0.005 },
    { what: 'Standard yield', value: 1 / 0.84, shown: 1.19, tol: 0.005 },
    { what: 'Labour hours per kg, 250 g', value: 0.04 + 0.16, shown: 0.20, tol: 1e-9 },
    { what: 'Labour hours per kg, 1 kg', value: 0.04 + 0.05, shown: 0.09, tol: 1e-9 },
    { what: 'Fixed overhead budget', value: chk.foh, shown: 63000, tol: 0 },
    { what: 'Fixed overhead rate', value: chk.foh / 5_000, shown: 12.60, tol: 1e-9 },
    { what: 'Planned kg', value: 2_750 + 2_250, shown: 5000, tol: 0 },
    { what: 'HB 250 g green', value: chk.green, shown: 11.20, tol: 0.005 },
    { what: 'HB 250 g bags', value: 4 * 0.35, shown: 1.40, tol: 1e-9 },
    { what: 'HB 250 g labour', value: chk.h250.dl, shown: 5.00, tol: 1e-9 },
    { what: 'HB 250 g VOH', value: chk.h250.voh, shown: 1.20, tol: 1e-9 },
    { what: 'HB 250 g FOH', value: chk.h250.foh, shown: 12.60, tol: 1e-9 },
    { what: 'HB 250 g prime', value: chk.h250.dm + chk.h250.dl, shown: 17.60, tol: 0.005 },
    { what: 'HB 250 g conversion', value: chk.h250.dl + chk.h250.voh + chk.h250.foh, shown: 18.80, tol: 0.005 },
    { what: 'HB 250 g product cost', value: chk.h250.total, shown: 31.40, tol: 0.005 },
    { what: 'FOH share of HB 250 g cost (%)', value: 12.6 / chk.h250.total * 100, shown: 40, tol: 0.5 },
    { what: 'Depreciation', value: chk.dep, shown: 7000, tol: 0 },
    { what: 'Occupancy', value: 12 * 300, shown: 3600, tol: 0 },
    { what: 'Occupancy a kg', value: 12 * 300 / 5_000, shown: 0.72, tol: 1e-9 },
    { what: 'VOH rate', value: 6, shown: 6.00, tol: 1e-9 },
    { what: 'Labour rate', value: 25, shown: 25.00, tol: 1e-9 },
    { what: 'January salary', value: 45_000 / 12, shown: 3750, tol: 0.005 },
    { what: 'January depreciation', value: 7_000 / 12, shown: 583.33, tol: 0.005 },
    { what: 'January overhead debit', value: 45_000 / 12 + 7_000 / 12, shown: 4333.33, tol: 0.006 },
    { what: 'Roaster installed', value: chk.roaster, shown: 57000, tol: 0 },
    { what: 'HB 1 kg green', value: chk.green, shown: 11.20, tol: 0.005 },
    { what: 'HB 1 kg bag', value: 0.9, shown: 0.90, tol: 1e-9 },
    { what: 'HB 1 kg DM', value: chk.h1.dm, shown: 12.10, tol: 0.005 },
    { what: 'HB 1 kg DL', value: chk.h1.dl, shown: 2.25, tol: 1e-9 },
    { what: 'HB 1 kg VOH', value: chk.h1.voh, shown: 0.54, tol: 1e-9 },
    { what: 'HB 1 kg MOH', value: chk.h1.voh + chk.h1.foh, shown: 13.14, tol: 1e-9 },
    { what: 'HB 1 kg prime', value: chk.h1.dm + chk.h1.dl, shown: 14.35, tol: 0.005 },
    { what: 'HB 1 kg conversion', value: chk.h1.dl + chk.h1.voh + chk.h1.foh, shown: 15.39, tol: 1e-9 },
    { what: 'HB 1 kg product cost', value: chk.h1.total, shown: 27.49, tol: 0.005 },
    { what: 'HB 1 kg gross margin', value: 30 - chk.h1.total, shown: 2.51, tol: 0.005 },
    { what: 'HB 1 kg gross margin (%)', value: (30 - chk.h1.total) / 30 * 100, shown: 8.4, tol: 0.05 },
    { what: 'HB 1 kg variable cost', value: chk.h1.total - chk.h1.foh, shown: 14.89, tol: 0.005 },
    { what: 'HB 1 kg contribution before delivery', value: 30 - (chk.h1.total - chk.h1.foh), shown: 15.11, tol: 0.005 },
    { what: 'Saltmarsh materials used', value: 4_200 + 18_600 - 3_900, shown: 18900, tol: 0 },
    { what: 'Saltmarsh DM', value: 18_900 - 1_200, shown: 17700, tol: 0 },
    { what: 'Saltmarsh MOH', value: 1_200 + 4_800 + 6_000 + 3_600, shown: 15600, tol: 0 },
    { what: 'Saltmarsh manufacturing costs', value: 17_700 + 24_000 + 15_600, shown: 57300, tol: 0 },
    { what: 'Saltmarsh COGM', value: 2_500 + 57_300 - 3_100, shown: 56700, tol: 0 },
    { what: 'Saltmarsh COGS', value: 6_000 + 56_700 - 7_400, shown: 55300, tol: 0 },
    { what: 'Saltmarsh gross profit', value: 98_000 - 55_300, shown: 42700, tol: 0 },
    { what: 'Saltmarsh period costs', value: 4_800 + 9_000 + 5_400, shown: 19200, tol: 0 },
    { what: 'Saltmarsh operating income', value: 42_700 - 19_200, shown: 23500, tol: 0 },
    { what: 'Saltmarsh prime', value: 17_700 + 24_000, shown: 41700, tol: 0 },
    { what: 'Saltmarsh conversion', value: 24_000 + 15_600, shown: 39600, tol: 0 },
    { what: 'Lot green kg', value: 100 * 1.19, shown: 119.00, tol: 1e-9 },
    { what: 'Lot Brazil kg', value: 119 * 0.6, shown: 71.40, tol: 1e-9 },
    { what: 'Lot Brazil $', value: 71.4 * 8.2, shown: 585.48, tol: 0.005 },
    { what: 'Lot Colombia kg', value: 119 * 0.25, shown: 29.75, tol: 1e-9 },
    { what: 'Lot Colombia $', value: 29.75 * 10.4, shown: 309.40, tol: 0.005 },
    { what: 'Lot Ethiopia kg', value: 119 * 0.15, shown: 17.85, tol: 1e-9 },
    { what: 'Lot Ethiopia $', value: 17.85 * 12.6, shown: 224.91, tol: 0.005 },
    { what: 'Lot green $', value: chk.lotGreen, shown: 1119.79, tol: 0.005 },
    { what: 'Lot bags', value: 100 * 0.9, shown: 90, tol: 1e-9 },
    { what: 'Lot roasting hours', value: 100 * 0.04, shown: 4, tol: 1e-9 },
    { what: 'Lot packing hours', value: 100 * 0.05, shown: 5, tol: 1e-9 },
    { what: 'Lot roasting labour', value: 4 * 25, shown: 100, tol: 1e-9 },
    { what: 'Lot roasting VOH', value: 4 * 6, shown: 24, tol: 1e-9 },
    { what: 'Lot FOH', value: 100 * 12.6, shown: 1260, tol: 1e-9 },
    { what: 'Lot overhead applied in Roasting', value: 24 + 1260, shown: 1284, tol: 1e-9 },
    { what: 'Lot WIP Roasting', value: chk.lotGreen + 100 + 1284, shown: 2503.79, tol: 0.005 },
    { what: 'Lot packing labour', value: 5 * 25, shown: 125, tol: 1e-9 },
    { what: 'Lot packing VOH', value: 5 * 6, shown: 30, tol: 1e-9 },
    { what: 'Lot overhead applied, both departments', value: 4 * 6 + 100 * 12.6 + 5 * 6, shown: 1314, tol: 1e-9 },
    { what: 'Lot finished goods', value: chk.lotGreen + 100 + 1284 + 90 + 125 + 30, shown: 2748.79, tol: 0.005 },
    { what: 'Lot cost per kg', value: (chk.lotGreen + 100 + 1284 + 90 + 125 + 30) / 100, shown: 27.49, tol: 0.005 },
    { what: 'Lot sales', value: 100 * 30, shown: 3000, tol: 1e-9 },
    { what: 'Lot gross profit', value: 3000 - (chk.lotGreen + 100 + 1284 + 90 + 125 + 30), shown: 251.21, tol: 0.005 },
    { what: 'Entries in the lot', value: lotEntries.length, shown: 12, tol: 0 },
  ],
};
