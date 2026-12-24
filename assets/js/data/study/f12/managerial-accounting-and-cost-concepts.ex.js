// managerial-accounting-and-cost-concepts.ex.js — F12 · Managerial accounting and cost concepts: widgets, practice
// and the knowledge check (answer keys live here). Figures from case.js (STANDARDS, costCard, KILNWORTH_2030,
// PRICES_2030, DERIVED); every num item's `check` recomputes its answer by hand.
import { STANDARDS, KILNWORTH_2030, PRICES_2030, costCard, DERIVED as D } from './case.js?v=52';

const f0 = (x) => Math.round(x).toLocaleString('en-US');
const f2 = (x) => x.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const r2 = (x) => Math.round(x * 100) / 100;
const pc = (x, d = 1) => (x * 100).toFixed(d);

const ST = STANDARDS, FOH = D.foh.total, KG = ST.denominatorKg;
const part = (c, pre) => c.lines.filter((l) => l.name.startsWith(pre)).reduce((s, l) => s + l.amount, 0);
const H1 = costCard('HB', '1kg');
const h1 = { green: part(H1, 'Green'), pack: part(H1, 'Packaging'), dl: part(H1, 'Direct labour'), voh: part(H1, 'Variable overhead') };
const k1 = KILNWORTH_2030.perKg['1kg'];
const ET = costCard('ET', '250g'), CO = costCard('CO', '250g'), ER5 = costCard('ER', '5kg');
const etPrime = part(ET, 'Green') + part(ET, 'Packaging') + part(ET, 'Direct labour');
const er5Conv = part(ER5, 'Direct labour') + part(ER5, 'Variable overhead') + part(ER5, 'Fixed overhead');
const cogsLot = r2(40 * H1.total);
const lowKg = 3_500, applied = lowKg * D.foh.rate, unallocated = FOH - applied;
const coShop = PRICES_2030.shop.CO['250g'];

/** The standard cost of a kilogram of House Blend in 1 kg bags at a planned volume, green price change and fixed overhead. */
const cardAt = (kg, greenPct, foh) => {
  const green = h1.green * (1 + greenPct / 100), variable = green + h1.pack + h1.dl + h1.voh, fohKg = foh / kg;
  return { green, variable, fohKg, total: variable + fohKg };
};
const VOLS = [2000, 2400, 2800, 3200, 3600, 4000, 4400, 4800, 5200, 5600, 6000, 6400, 6800, 7200];

export const widgets = {
  'mc-cost-card': {
    type: 'formula', title: 'The standard cost of a kilogram of House Blend in 1 kg bags',
    intro: `Fixed overhead of $${f0(FOH)} a year is spread over the kilograms Lantern plans to roast (${f0(KG)} in the 2030 budget). Change the plan, the price of green coffee or the fixed overhead budget and see which lines of the cost card move.`,
    inputs: [
      { id: 'kg', label: 'Kilograms planned for the year', min: 2000, max: 7200, step: 100, value: KG, fmt: 'int', unit: 'kg' },
      { id: 'green', label: 'Change in the price of green coffee', min: -30, max: 50, step: 5, value: 0, fmt: 'pct' },
      { id: 'foh', label: 'Fixed overhead budget for the year', min: 40000, max: 90000, step: 1000, value: FOH, fmt: 'money' },
    ],
    compute: (v) => {
      const c = cardAt(v.kg, v.green, v.foh);
      return {
        headline: { label: 'Product cost a kilogram', value: `$${f2(c.total)}` },
        rows: [
          ['Green coffee', `$${f2(c.green)}`],
          ['Bag, labour and variable overhead', `$${f2(h1.pack + h1.dl + h1.voh)}`],
          ['Variable cost a kilogram', `$${f2(c.variable)}`],
          ['Fixed overhead a kilogram', `$${f2(c.fohKg)}`],
          ['Fixed overhead as a share of cost', `${pc(c.fohKg / c.total)}%`],
          ['Kilnworth’s 2030 price, 1 kg bags', `$${f2(k1)}`],
        ],
        note: `Only the fixed overhead line moves with the plan: at ${f0(v.kg)} kg each kilogram carries $${f2(c.fohKg)} of it. The variable cost, $${f2(c.variable)}, is what one more kilogram would add, whatever the plan. The product cost is ${c.total < k1 ? 'below' : 'above'} Kilnworth’s $${f2(k1)} at this plan, but the comparison that decides whether to roast is the subject of Cost-volume-profit analysis.`,
        chart: {
          kind: 'line', x: { label: 'Kilograms planned', values: VOLS },
          series: [
            { name: 'Product cost a kg', values: VOLS.map((k) => r2(cardAt(k, v.green, v.foh).total)) },
            { name: 'Variable cost a kg', values: VOLS.map(() => r2(c.variable)) },
            { name: 'Kilnworth price a kg', values: VOLS.map(() => k1) },
          ],
          y: { label: '$ a kilogram', format: 'money' },
        },
      };
    },
  },
};

export const guided = [
  {
    id: 'f12-mc-g1', type: 'classify', kind: 'conceptual',
    prompt: 'Lantern starts roasting in January 2030. Is each cost a product cost (held in inventory until the coffee is sold) or a period cost (expensed as incurred)?',
    items: ['Green coffee issued to Roasting', 'Kwame Asante’s salary as head roaster', 'Delivery of orders to wholesale customers', 'The wholesale rep’s 5% commission', 'Depreciation on the roaster', 'Ana’s salary as chief executive', 'Packing labour', 'A stand at a trade show'],
    categories: ['Product cost', 'Period cost'],
    answer: [0, 0, 1, 1, 0, 1, 0, 1],
    hints: ['Ask whether the cost is incurred to make the coffee or to sell it and run the business.', 'Delivery happens after the coffee is finished.'],
    solution: 'Product costs: green coffee and packing labour (direct), Kwame’s salary and the roaster’s depreciation (manufacturing overhead). Period costs: delivery, commission and the trade show (selling), and Ana’s salary (administration).',
  },
  {
    id: 'f12-mc-g2', type: 'num', kind: 'numerical',
    prompt: `The 2030 cost card for Ethiopia Yirgacheffe in 250 g bags has green coffee $${f2(part(ET, 'Green'))}, four bags $${f2(part(ET, 'Packaging'))}, direct labour $${f2(part(ET, 'Direct labour'))}, variable overhead $${f2(part(ET, 'Variable overhead'))} and fixed overhead $${f2(part(ET, 'Fixed overhead'))} a kilogram. What is its prime cost a kilogram ($)?`,
    answer: r2(etPrime), check: () => 1.19 * 12.6 + 4 * 0.35 + 0.2 * 25, unit: '$', places: 2, tol: 0.01,
    wrong: [
      { value: r2(etPrime + 1.2), say: 'Variable overhead is not prime cost: prime cost is direct materials plus direct labour only.' },
      { value: r2(etPrime - 1.4), say: 'The bags are direct materials too: they become part of the product.' },
      { value: r2(5 + 1.2 + 12.6), say: 'That is conversion cost (labour plus overhead). Prime cost is materials plus labour.' },
    ],
    hints: ['Prime cost = direct materials + direct labour.', 'Direct materials are the green coffee and the bags.'],
    solution: `Direct materials $${f2(part(ET, 'Green'))} + $${f2(part(ET, 'Packaging'))} + direct labour $${f2(part(ET, 'Direct labour'))} = $${f2(etPrime)} a kilogram.`,
  },
  {
    id: 'f12-mc-g3', type: 'steps', kind: 'numerical',
    prompt: 'Wickfield Candles (fictional) made candles in 2029. Raw materials (wax, wicks, jars): opening $3,000, purchases $21,000, closing $4,000, all direct. Direct labour $18,000; manufacturing overhead $12,000. Work in process: opening $2,000, closing $1,500. Finished goods: opening $5,000, closing $6,500.',
    steps: [
      { id: 'f12-mc-g3a', type: 'num', kind: 'numerical', prompt: 'Direct materials used ($)?', answer: 20000, check: () => 3000 + 21000 - 4000, unit: '$', places: 0, tol: 0.5,
        wrong: [{ value: 21000, say: 'That is purchases. Adjust for the change in raw materials: opening + purchases − closing.' }],
        hints: ['Opening raw materials + purchases − closing raw materials.'] },
      { id: 'f12-mc-g3b', type: 'num', kind: 'numerical', prompt: 'Cost of goods manufactured ($)?', answer: 50500, check: () => 2000 + (20000 + 18000 + 12000) - 1500, unit: '$', places: 0, tol: 0.5,
        wrong: [{ value: 50000, say: 'That is the year’s manufacturing costs. Add opening work in process and subtract closing.' }, { value: 49500, say: 'The signs are reversed: add opening work in process, subtract closing.' }],
        hints: ['Manufacturing costs = DM used + DL + MOH.', 'COGM = opening WIP + manufacturing costs − closing WIP.'] },
      { id: 'f12-mc-g3c', type: 'num', kind: 'numerical', prompt: 'Cost of goods sold ($)?', answer: 49000, check: () => 5000 + 50500 - 6500, unit: '$', places: 0, tol: 0.5,
        wrong: [{ value: 50500, say: 'That is COGM. Some of what was finished is still in finished goods: adjust for opening and closing finished goods.' }, { value: 52000, say: 'Finished goods rose, so COGS is less than COGM, not more.' }],
        hints: ['COGS = opening finished goods + COGM − closing finished goods.'] },
    ],
    solution: 'DM used = 3,000 + 21,000 − 4,000 = $20,000. Manufacturing costs = 20,000 + 18,000 + 12,000 = $50,000. COGM = 2,000 + 50,000 − 1,500 = $50,500. COGS = 5,000 + 50,500 − 6,500 = $49,000.',
  },
  {
    id: 'f12-mc-g4', type: 'mc', kind: 'conceptual',
    prompt: 'Is Kwame Asante’s salary a direct or an indirect cost?',
    options: ['Indirect to a kilogram of House Blend, but direct to the roastery', 'Direct to every kilogram, because Kwame roasts every batch', 'Indirect to everything, because salaries are fixed', 'Direct to the roastery and to each kilogram, since it is paid monthly'],
    answer: 0,
    feedback: { 1: 'It cannot be traced economically to a kilogram: the same salary covers thousands of kilograms and five coffees, so it is allocated.', 2: 'Fixed and indirect are different ideas. The salary is fixed, but the roastery as a whole incurs it, so it is direct to the roastery.', 3: 'How often a cost is paid does not make it direct. It is direct to the roastery, but must be allocated to each kilogram.' },
    hints: ['Direct or indirect always depends on the cost object.', 'Would the salary exist without the roastery? Can it be traced to one kilogram?'],
    solution: 'Whether a cost is direct depends on the cost object. The salary exists only because of the roastery, so it is direct to the roastery; it is shared by every kilogram roasted, so it is indirect to a kilogram and reaches the product through the fixed overhead rate.',
  },
];

export const independent = [
  {
    id: 'f12-mc-i1', type: 'num', kind: 'numerical',
    prompt: `The 2030 cost card for Espresso Roast in 5 kg bags (sold to the cafés) has direct labour $${f2(part(ER5, 'Direct labour'))}, variable overhead $${f2(part(ER5, 'Variable overhead'))} and fixed overhead $${f2(part(ER5, 'Fixed overhead'))} a kilogram, with green coffee $${f2(part(ER5, 'Green'))} and the bag $${f2(part(ER5, 'Packaging'))}. What is its conversion cost a kilogram ($)?`,
    answer: r2(er5Conv), check: () => 0.06 * 25 + 0.06 * 6 + 63000 / 5000, unit: '$', places: 2, tol: 0.01,
    wrong: [{ value: r2(er5Conv - 1.5), say: 'Conversion cost includes direct labour as well as overhead.' }, { value: r2(part(ER5, 'Green') + 0.4 + 1.5), say: 'That is prime cost. Conversion cost is labour plus overhead.' }],
    solution: `Direct labour $${f2(part(ER5, 'Direct labour'))} + variable overhead $${f2(part(ER5, 'Variable overhead'))} + fixed overhead $${f2(part(ER5, 'Fixed overhead'))} = $${f2(er5Conv)} a kilogram.`,
  },
  {
    id: 'f12-mc-i2', type: 'journal', chart: 'f12', kind: 'applied', date: '2030-01-17',
    prompt: `Lantern sells 40 kg of House Blend in 1 kg bags to a wholesale customer. Their standard cost is $${f2(H1.total)} a kilogram. Record the cost of the sale (not the revenue), to the nearest cent.`,
    accounts: ['Cost of Goods Sold', 'Finished Goods—Roasted Coffee', 'Work in Process—Packing', 'Inventory', 'Wholesale Coffee Revenue', 'Manufacturing Overhead'],
    lines: [{ acct: 'Cost of Goods Sold', dr: cogsLot }, { acct: 'Finished Goods—Roasted Coffee', cr: cogsLot }],
    hints: ['The coffee has left Packing already; it is in finished goods.', `40 × $${f2(H1.total)}.`],
    solution: `Debit Cost of Goods Sold and credit Finished Goods—Roasted Coffee $${f2(cogsLot)} (40 × $${f2(H1.total)}). Inventory is the merchandise account for goods bought ready to sell; roasted coffee Lantern makes sits in Finished Goods.`,
  },
  {
    id: 'f12-mc-i3', type: 'mc', kind: 'conceptual',
    prompt: 'Under IAS 2, which of these costs is included in the cost of roasted coffee held in inventory?',
    options: ['Coffee spoiled when a roaster jammed, far beyond normal loss', 'Delivery vans taking the coffee to wholesale customers', 'A share of the roaster’s depreciation, on normal capacity', 'The accountant’s fee for the annual audit'],
    answer: 2,
    feedback: { 0: 'Abnormal waste is excluded and expensed (paragraph 16). Normal roast loss, by contrast, is part of the cost.', 1: 'Selling costs are excluded: delivery happens after the coffee is finished.', 3: 'Administrative overheads that do not bring inventory to its present condition are excluded.' },
    solution: 'Conversion costs include a systematic allocation of fixed production overhead, such as depreciation of production equipment, based on normal capacity (paragraphs 12–13). Abnormal waste, selling costs and administrative overheads are excluded (paragraph 16).',
  },
  {
    id: 'f12-mc-i4', type: 'num', kind: 'numerical',
    prompt: `Lantern’s fixed production overhead is $${f0(FOH)} a year (treat all of it as cost incurred) and normal capacity is ${f0(KG)} kg, so the rate is $${f2(D.foh.rate)} a kilogram. Suppose a long breakdown means only ${f0(lowKg)} kg are roasted. Under IAS 2 and ASC 330, how much fixed overhead is expensed in the period rather than held in inventory ($)?`,
    answer: unallocated, check: () => 63000 - 3500 * (63000 / 5000), unit: '$', places: 0, tol: 0.5,
    wrong: [{ value: 0, say: 'That spreads the whole $63,000 over 3,500 kg ($18.00 a kg). The standards forbid raising the per-unit amount because production is low.' }, { value: applied, say: 'That is the overhead held in inventory. The question asks for the unallocated part.' }],
    solution: `Allocated on normal capacity: ${f0(lowKg)} × $${f2(D.foh.rate)} = $${f0(applied)}. Unallocated, expensed in the period: $${f0(FOH)} − $${f0(applied)} = $${f0(unallocated)}.`,
  },
  {
    id: 'f12-mc-i5', type: 'num', kind: 'numerical',
    prompt: 'A furniture workshop (fictional) had finished goods of $14,000 at the start of the year and $9,000 at the end. Cost of goods manufactured was $86,000. What was cost of goods sold ($)?',
    answer: 91000, check: () => 14000 + 86000 - 9000, unit: '$', places: 0, tol: 0.5,
    wrong: [{ value: 81000, say: 'The signs are reversed: add opening finished goods and subtract closing.' }, { value: 86000, say: 'Finished goods fell, so more was sold than was finished: adjust COGM for the change.' }],
    solution: 'COGS = 14,000 + 86,000 − 9,000 = $91,000.',
  },
];

export const check = [
  {
    id: 'f12-mc-k1', type: 'mc', kind: 'conceptual',
    prompt: 'Which statement describes managerial rather than financial accounting?',
    options: ['It reports the company as a whole under a prescribed framework', 'It is often audited by independent accountants', 'It mixes money with kilograms, hours and forecasts', 'It is prepared mainly for lenders and shareholders'],
    answer: 2,
    feedback: { 0: 'That is financial accounting: GAAP or IFRS, for the company as a whole.', 1: 'Managerial reports are not independently audited; they are judged by how well they help decisions.', 3: 'Lenders and shareholders are the main users of financial accounting. Managerial accounting serves people inside the business.' },
    solution: 'Managerial accounting serves internal users, follows no external rule book, looks forward and uses non-financial measures alongside money.',
  },
  {
    id: 'f12-mc-k2', type: 'num', kind: 'numerical',
    prompt: `Colombia Huila in 250 g bags: green coffee is ${f2(1.19)} green kg a roasted kg at $10.40, four bags at $0.35, 0.20 labour hours at $${f2(ST.labourRate)}, variable overhead $${f2(ST.vohRate)} a labour hour and fixed overhead $${f2(D.foh.rate)} a kg. What is its product cost a kilogram ($)?`,
    answer: r2(CO.total), check: () => 1.19 * 10.4 + 4 * 0.35 + 0.2 * 25 + 0.2 * 6 + 12.6, unit: '$', places: 2, tol: 0.01,
    wrong: [{ value: r2(CO.total - 12.6), say: 'That is the variable cost only. Product cost under absorption costing includes fixed overhead.' }, { value: r2(CO.total - 1.19 * 10.4 + 10.4), say: 'A roasted kilogram needs 1.19 green kg because of the 16% roast loss.' }],
    solution: `Green 1.19 × $10.40 = $${f2(part(CO, 'Green'))}; bags $1.40; labour $5.00; variable overhead $1.20; fixed overhead $12.60. Product cost $${f2(CO.total)} a kilogram, against a shop price of $${f2(4 * coShop)} a kilogram (four bags at $${f2(coShop)}).`,
  },
  {
    id: 'f12-mc-k3', type: 'mc', kind: 'applied',
    prompt: 'In January 2030 the wholesale rep earns $260 of commission on the month’s wholesale orders. Half of the coffee roasted in January is still in finished goods at the month end. Hollis Avery suggests adding the $260 to the cost of the coffee roasted so that “the margin looks right”. What should Ana say?',
    options: ['Agree, but only for the half of the coffee already sold', 'Agree: every cost tied to the coffee is a product cost', 'Disagree: commission is a selling cost, expensed in January', 'Disagree: commission belongs in manufacturing overhead'],
    answer: 2,
    feedback: { 0: 'The half that is sold would go to cost of goods sold either way; the issue is that commission is never inventory.', 1: 'Product costs are costs of making the coffee. Commission is incurred to sell it, so it is a period cost.', 3: 'Manufacturing overhead is applied to inventory, so this would still park selling costs in inventory.' },
    solution: 'Commission is a selling cost, a period cost expensed when incurred. Capitalising it would hold $130 (half of $260) in finished goods and overstate January’s profit; IAS 2 excludes selling costs from inventory.',
  },
  {
    id: 'f12-mc-k4', type: 'classify', kind: 'conceptual',
    prompt: 'Taking one kilogram of House Blend in 1 kg bags as the cost object, is each cost direct or indirect?',
    items: ['The green coffee weighed into the batch', 'The 1 kg valve bag', 'The roaster’s depreciation', 'Gas for the roaster, not metered by batch', 'Packing labour, timed per bag', 'Insurance on the roastery'],
    categories: ['Direct', 'Indirect'],
    answer: [0, 0, 1, 1, 0, 1],
    solution: 'The green coffee, the bag and timed packing labour can be traced to the kilogram. Depreciation, insurance and unmetered gas are shared by all the coffee roasted, so they are allocated as overhead.',
  },
  {
    id: 'f12-mc-k5', type: 'num', kind: 'applied',
    prompt: `Ana wants to know how far the fixed overhead line on the House Blend 1 kg card ($${f2(D.foh.rate)} a kg at ${f0(KG)} kg) would rise if Lantern roasted only the ${f0(D.budget.internal)} kg it uses itself. What would the fixed overhead be a kilogram ($)?`,
    answer: r2(FOH / D.budget.internal), check: () => 63000 / (500 + 150 + 150 + 100 + 200 + 100 + 1000 + 200 + 200 + 150), unit: '$', places: 2, tol: 0.01,
    wrong: [{ value: 12.6, say: 'The total fixed overhead stays at $63,000, so with fewer kilograms each carries more.' }, { value: r2(12.6 * 2750 / 5000), say: 'Fixed overhead per kilogram rises when volume falls; divide $63,000 by 2,750 kg.' }],
    solution: `$${f0(FOH)} ÷ ${f0(D.budget.internal)} kg = $${f2(FOH / D.budget.internal)} a kilogram, raising the product cost to $${f2(H1.variable + FOH / D.budget.internal)}, above Kilnworth’s $${f2(k1)}. The total fixed cost has not changed; only its spread has.`,
  },
  {
    id: 'f12-mc-k6', type: 'num', kind: 'numerical',
    prompt: 'A bakery (fictional) has opening work in process $1,200, direct materials used $15,000, direct labour $9,000, manufacturing overhead $7,000 and closing work in process $900. What is its cost of goods manufactured ($)?',
    answer: 31300, check: () => 1200 + 15000 + 9000 + 7000 - 900, unit: '$', places: 0, tol: 0.5,
    wrong: [{ value: 31000, say: 'That is the period’s manufacturing costs. Add opening work in process and subtract closing.' }, { value: 30700, say: 'The signs are reversed: add opening work in process, subtract closing.' }],
    solution: 'COGM = 1,200 + (15,000 + 9,000 + 7,000) − 900 = $31,300.',
  },
];
