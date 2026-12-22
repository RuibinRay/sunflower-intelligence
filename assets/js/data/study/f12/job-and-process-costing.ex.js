// job-and-process-costing.ex.js — F12 · Job and process costing: widgets, practice and the knowledge check.
// Figures from case.js (KITCHEN_2030, FORMATS, STANDARDS, ACTUAL_2030, DERIVED) and the lesson's fictional March and
// Q4 data (MARCH, Q4); computed with core/managerial.js. Every num item's `check` recomputes its answer by hand.
// The businesses in the exercises other than Lantern are fictional.
import { KITCHEN_2030 as K, DERIVED as D } from './case.js?v=49';
import { MARCH, Q4 } from './job-and-process-costing.js?v=49';
import * as M from '../../../core/managerial.js?v=49';

const f0 = (x) => Math.round(x).toLocaleString('en-US');
const f2 = (x) => x.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const sg = (x, f = f2) => `${x < 0 ? '−' : x > 0 ? '+' : ''}$${f(Math.abs(x))}`;
const r2 = (x) => Math.round(x * 100) / 100;
const m2 = (x) => `${r2(x) < 0 ? '−' : ''}$${f2(Math.abs(x))}`;

const KC = K.catering, rate = D.kitchen.rate;
// March Packing, as in the lesson
const roastTotal = 5_630 + 6_559.04, roastEu = 470.4, toPacking = 420 * roastTotal / roastEu;
const openTI = MARCH.opening.kg * MARCH.opening.perKg, packConv = MARCH.packHours * 25.6 + MARCH.packHours * 6;
const bagPerKg = 370 / 400;
const packing = ({ closingKg, closingPct, febCost, method }) => {
  const completed = MARCH.opening.kg + 420 - closingKg;
  return M.equivalentUnits({
    opening: { units: MARCH.opening.kg, completion: { materials: 0, conversion: MARCH.opening.completion }, costs: { transferredIn: MARCH.opening.kg * febCost, conversion: MARCH.opening.conversion } },
    started: 420, closing: { units: closingKg, completion: { materials: 0, conversion: closingPct } }, method,
    costs: { transferredIn: toPacking, materials: completed * bagPerKg, conversion: packConv },
  });
};
// Q4 per-kg figures, as in the lesson
const price = r2(D.cvp.price), vman = r2(D.budget.avgVariable), vsell = r2(D.cvp.variable - D.budget.avgVariable);
const fohMonth = D.foh.total / 12, fixSell = 1_500 / 12, fr = D.foh.rate;
const month = (produced, sold, opening) => M.absorptionVsVariable({ units: { produced, sold, opening }, price, variable: vman, fixedManufacturing: fohMonth, fixedSelling: fixSell, variableSelling: vsell, rate: fr });

export const widgets = {
  'jp-packing': {
    type: 'formula', title: 'Packing in March: weighted average against FIFO',
    intro: `Starts at the lesson’s March 2030 data (fictional): ${MARCH.opening.kg} kg in opening work in process at February’s $${f2(MARCH.opening.perKg)} a kg, 420 kg received from Roasting at $${f2(toPacking / 420)} a kg, and ${MARCH.closing.kg} kg closing, ${MARCH.closing.completion * 100}% through packing. March’s conversion cost stays at $${f2(packConv)}; bags cost $${f2(bagPerKg)} for each kg bagged.`,
    inputs: [
      { id: 'closingKg', label: 'Closing work in process (kg)', min: 0, max: 200, step: 10, value: MARCH.closing.kg, fmt: 'int', unit: 'kg' },
      { id: 'closingPct', label: 'Closing work in process: conversion complete', min: 0, max: 100, step: 10, value: MARCH.closing.completion * 100, fmt: 'pct' },
      { id: 'febCost', label: 'February’s cost per roasted kg ($)', min: 22, max: 30, step: 0.1, value: MARCH.opening.perKg, fmt: 'money' },
    ],
    compute: (v) => {
      const spec = { closingKg: v.closingKg, closingPct: v.closingPct / 100, febCost: v.febCost };
      const wa = packing({ ...spec, method: 'weighted' }), ff = packing({ ...spec, method: 'fifo' });
      const costs = [22, 23, 24, 25, 26, 27, 28, 29, 30];
      return {
        headline: { label: 'To finished goods: weighted average | FIFO', value: `$${f2(wa.transferredOut)} | $${f2(ff.transferredOut)}` },
        rows: [
          ['Kg bagged', f0(wa.physical.completed)],
          ['Conversion equivalent units: weighted average | FIFO', `${f0(wa.eu.conversion)} | ${f0(ff.eu.conversion)}`],
          ['Cost per kg: weighted average | FIFO', `$${f2(wa.costPerUnit)} | $${f2(ff.costPerUnit)}`],
          ['Closing work in process: weighted average | FIFO', `$${f2(wa.closingWip)} | $${f2(ff.closingWip)}`],
          ['Cost to account for (both methods)', `$${f2(wa.costToAccountFor)}`],
        ],
        note: v.closingKg === 0
          ? 'Nothing is left in work in process, so every dollar goes to finished goods and the two methods agree whatever February’s coffee cost.'
          : Math.abs(wa.transferredOut - ff.transferredOut) < 1
          ? 'The two methods almost agree: with February’s cost close to March’s, it barely matters whose cost the opening kilograms carry.'
          : v.febCost < toPacking / 420
            ? 'February’s coffee was cheaper. The weighted average mixes it into March’s cost per kg; FIFO keeps it with the opening kilograms, so FIFO’s cost per kg shows March alone.'
            : 'February’s coffee was dearer. The weighted average spreads it over everything; FIFO sends it out with the opening kilograms.',
        chart: { kind: 'line', x: { label: 'February’s cost per roasted kg ($)', values: costs },
          series: [{ name: 'Weighted average ($)', values: costs.map((c) => r2(packing({ ...spec, febCost: c, method: 'weighted' }).transferredOut)) },
            { name: 'FIFO ($)', values: costs.map((c) => r2(packing({ ...spec, febCost: c, method: 'fifo' }).transferredOut)) }],
          y: { label: 'Cost to finished goods ($)', format: 'num' } },
      };
    },
  },
  'jp-absorption': {
    type: 'formula', title: 'One month at the roastery: absorption against variable costing',
    intro: `Starts at December 2030 (fictional): revenue $${f2(price)}, variable production cost $${f2(vman)} and delivery and commission $${f2(vsell)} a kg; fixed overhead $${f0(fohMonth)} a month applied at $${f2(fr)} a kg; trade marketing $${f0(fixSell)} a month.`,
    inputs: [
      { id: 'produced', label: 'Kg roasted', min: 300, max: 800, step: 10, value: 510, fmt: 'int', unit: 'kg' },
      { id: 'sold', label: 'Kg sold', min: 300, max: 800, step: 10, value: 600, fmt: 'int', unit: 'kg' },
      { id: 'opening', label: 'Opening stock (kg)', min: 0, max: 400, step: 1, value: Math.round(Q4.opening + 90), fmt: 'int', unit: 'kg' },
    ],
    compute: (v) => {
      const sold = Math.min(v.sold, v.opening + v.produced);
      const r = month(v.produced, sold, v.opening);
      const xs = [300, 400, 500, 600, 700, 800];
      return {
        headline: { label: 'Operating income: absorption | variable', value: `${m2(r.absorption.operatingIncome)} | ${m2(r.variable.operatingIncome)}` },
        rows: [
          ['Kg sold' + (sold < v.sold ? ' (limited to the stock available)' : ''), f0(sold)],
          ['Closing stock (kg)', f0(r.units.closing)],
          ['Change in stock × fixed overhead per kg', sg(r2(r.reconciliation.difference))],
          ['Under-absorbed (+) or over-absorbed (−) overhead added to cost of goods sold', sg(r2(r.absorption.volumeVariance))],
          ['Contribution (variable costing)', `$${f2(r.variable.contribution)}`],
        ],
        note: r.units.closing > v.opening
          ? 'Stock rose, so absorption costing carried part of this month’s fixed overhead into the balance sheet: its profit is higher.'
          : r.units.closing < v.opening
            ? 'Stock fell, so earlier months’ fixed overhead came out of stock with the coffee: absorption profit is lower.'
            : 'Production equals sales: the two methods agree.',
        chart: { kind: 'line', x: { label: 'Kg roasted (sales held where you set them)', values: xs },
          series: [{ name: 'Absorption costing ($)', values: xs.map((p) => r2(month(p, Math.min(sold, v.opening + p), v.opening).absorption.operatingIncome)) },
            { name: 'Variable costing ($)', values: xs.map((p) => r2(month(p, Math.min(sold, v.opening + p), v.opening).variable.operatingIncome)) }],
          y: { label: 'Operating income ($)', format: 'num' } },
      };
    },
  },
};

const JOB_ACCOUNTS = ['Work in Process—Catering Jobs', 'Kitchen Overhead', 'Cost of Services', 'Catering Revenue', 'Accounts Payable', 'Wages Payable', 'Cash', 'Accounts Receivable'];
// i5: Packing at 50% closing completion (weighted average)
const i5 = M.equivalentUnits({ opening: { units: 60, completion: { materials: 0, conversion: 0.2 }, costs: { transferredIn: openTI, conversion: 32.4 } }, started: 420, closing: { units: 80, completion: { materials: 0, conversion: 0.5 } }, costs: { transferredIn: toPacking, materials: 370, conversion: packConv } });

export const guided = [
  {
    id: 'f12-jp-g1', type: 'steps', kind: 'numerical',
    prompt: `Job J-310 (fictional), a christening lunch in the second kitchen, uses $720 of food and drink and 14 cook hours. Cooks cost $${f2(KC.labourRate)} an hour and overhead is applied at the 2030 rate of $${f2(rate)} a labour hour.`,
    steps: [
      { id: 'f12-jp-g1a', type: 'num', kind: 'numerical', prompt: 'What is the direct labour cost ($)?', answer: 14 * 24, check: () => 14 * 24, unit: '$', places: 0, tol: 0.5, hints: ['Hours × the cooks’ rate.'] },
      { id: 'f12-jp-g1b', type: 'num', kind: 'numerical', prompt: 'How much overhead is applied to the job ($)?', answer: 14 * 15, check: () => 14 * 36_000 / 2_400, unit: '$', places: 0, tol: 0.5, wrong: [{ value: 15, say: 'That is the rate. Multiply it by the job’s 14 labour hours.' }], hints: ['Rate × the job’s actual labour hours.'] },
      { id: 'f12-jp-g1c', type: 'num', kind: 'numerical', prompt: 'What is the job’s total cost ($)?', answer: 720 + 14 * 24 + 14 * 15, check: () => 720 + 336 + 210, unit: '$', places: 0, tol: 0.5, wrong: [{ value: 720 + 336, say: 'That is the prime cost. Add the overhead applied.' }], hints: ['Materials + labour + overhead applied.'] },
    ],
    solution: 'Labour 14 × $24 = $336; overhead 14 × $15 = $210; total $720 + $336 + $210 = $1,266.',
  },
  {
    id: 'f12-jp-g2', type: 'steps', kind: 'numerical',
    prompt: 'A juice bottler (fictional) adds fruit at the start of its pressing department and conversion evenly. In June it had 2,000 litres in opening work in process, 40% converted; it started 18,000 litres; 3,000 litres were in closing work in process, 60% converted. There were no losses.',
    steps: [
      { id: 'f12-jp-g2a', type: 'num', kind: 'numerical', prompt: 'How many litres were completed and transferred out?', answer: 17_000, check: () => 2_000 + 18_000 - 3_000, unit: 'litres', places: 0, tol: 0.5, hints: ['Opening + started − closing.'] },
      { id: 'f12-jp-g2b', type: 'num', kind: 'numerical', prompt: 'Weighted average: how many equivalent units of fruit (materials)?', answer: 20_000, check: () => 17_000 + 3_000 * 1, unit: 'litres', places: 0, tol: 0.5, wrong: [{ value: 18_800, say: 'Fruit goes in at the start, so the closing litres are 100% complete for materials, not 60%.' }], hints: ['Completed + closing × its completion for materials (100%).'] },
      { id: 'f12-jp-g2c', type: 'num', kind: 'numerical', prompt: 'Weighted average: how many equivalent units of conversion?', answer: 18_800, check: () => 17_000 + 3_000 * 0.6, unit: 'litres', places: 0, tol: 0.5, hints: ['Completed + closing × 60%.'] },
      { id: 'f12-jp-g2d', type: 'num', kind: 'numerical', prompt: 'FIFO: how many equivalent units of conversion were done in June?', answer: 18_000, check: () => 2_000 * (1 - 0.4) + (17_000 - 2_000) + 3_000 * 0.6, unit: 'litres', places: 0, tol: 0.5, wrong: [{ value: 18_800, say: 'That is the weighted-average count. FIFO removes the 40% of the opening litres converted in May: 18,800 − 800.' }], hints: ['Finish the opening litres (60% of them), then the litres started and completed, then the closing work.'] },
    ],
    solution: 'Completed 2,000 + 18,000 − 3,000 = 17,000. Weighted average: materials 17,000 + 3,000 = 20,000; conversion 17,000 + 1,800 = 18,800. FIFO conversion: 2,000 × 60% + 15,000 + 1,800 = 18,000 (the weighted-average figure less the 800 done in May).',
  },
  {
    id: 'f12-jp-g3', type: 'steps', kind: 'numerical',
    prompt: 'A jam maker (fictional) puts 10,000 kg of fruit and sugar into its boiling process in a month. Evaporation of 5% of the input is normal. 9,200 kg of jam comes out; the rest was lost when a batch burnt. The month’s costs were $47,500, and there was no work in process.',
    steps: [
      { id: 'f12-jp-g3a', type: 'num', kind: 'numerical', prompt: 'How many kg is the abnormal loss?', answer: 300, check: () => 10_000 - 10_000 * 0.05 - 9_200, unit: 'kg', places: 0, tol: 0.5, wrong: [{ value: 800, say: 'Only the loss beyond the normal 500 kg is abnormal.' }], hints: ['Input − normal loss − good output.'] },
      { id: 'f12-jp-g3b', type: 'num', kind: 'numerical', prompt: 'What is the cost per equivalent kg ($)?', answer: 5, check: () => 47_500 / (9_200 + 300), unit: '$ a kg', places: 2, tol: 0.005, wrong: [{ value: 4.75, say: 'Dividing by all 10,000 kg gives the normal loss equivalent units. Its cost belongs on the good output: divide by 9,500.' }, { value: r2(47_500 / 9_200), say: 'That puts the burnt batch’s cost on the good jam too. The abnormal loss gets its own equivalent units.' }], hints: ['The normal loss gets no equivalent units; the abnormal loss does.'] },
      { id: 'f12-jp-g3c', type: 'num', kind: 'numerical', prompt: 'How much is written off as the abnormal loss ($)?', answer: 1_500, check: () => 300 * 47_500 / 9_500, unit: '$', places: 0, tol: 0.5, hints: ['Abnormal kg × cost per equivalent kg.'] },
    ],
    solution: 'Normal loss 5% × 10,000 = 500 kg; abnormal 10,000 − 500 − 9,200 = 300 kg. Cost per equivalent kg = 47,500 ÷ (9,200 + 300) = $5.00. Good output $46,000; abnormal loss 300 × $5 = $1,500, expensed.',
  },
  {
    id: 'f12-jp-g4', type: 'mc', kind: 'conceptual',
    prompt: 'At the year end a manufacturer’s overhead clearing account has a credit balance. What does that mean, and what does closing it to cost of goods sold do?',
    options: [
      'Overhead was under-applied; closing it raises cost of goods sold',
      'Overhead was over-applied; closing it lowers cost of goods sold',
      'Actual overhead exceeded the budget; closing it lowers cost of goods sold',
      'Overhead was over-applied; closing it raises cost of goods sold',
    ],
    answer: 1,
    feedback: { 0: 'Actual overhead is debited and applied overhead credited, so a credit balance means more was applied than incurred: over-applied.', 2: 'The balance compares actual with applied, not with the budget. Lantern’s kitchen spent more than budget and still over-applied.', 3: 'Products were charged too much overhead, so the correction takes cost out: debit the clearing account, credit cost of goods sold.' },
    hints: ['Which side is actual overhead posted to, and which side applied overhead?'],
    solution: 'Applied overhead (credits) exceeded actual overhead (debits): over-applied. The jobs or products were overcosted, so closing the balance debits the clearing account and credits cost of goods sold, lowering it, as Lantern’s kitchen did with its $900.',
  },
];

export const independent = [
  {
    id: 'f12-jp-i1', type: 'num', kind: 'numerical',
    prompt: 'A print shop (fictional) budgeted $90,000 of overhead and 3,000 press hours for the year. It actually ran the presses 3,200 hours and incurred $97,500 of overhead. By how much was overhead under-applied? (Enter a negative number if it was over-applied.)',
    answer: 1_500, check: () => 97_500 - 3_200 * 90_000 / 3_000, unit: '$', places: 0, tol: 0.5,
    wrong: [{ value: 7_500, say: 'That compares actual with the budget. Compare it with the overhead applied: 3,200 hours × $30.' }, { value: -1_500, say: 'Actual ($97,500) exceeded applied ($96,000), so it was under-applied: a positive number.' }],
    solution: 'Rate = 90,000 ÷ 3,000 = $30 a press hour. Applied = 3,200 × $30 = $96,000. Under-applied = 97,500 − 96,000 = $1,500, which raises cost of goods sold when closed.',
  },
  {
    id: 'f12-jp-i2', type: 'journal', kind: 'applied', chart: 'f12', date: '2030-12-31',
    prompt: `By 31 December 2030 Lantern’s kitchen had applied $${f0(D.kitchen.applied)} of overhead to catering jobs and incurred $${f0(KC.actual.overhead)}. Lantern closes the balance to the cost of the year’s events. Record the entry.`,
    accounts: JOB_ACCOUNTS,
    lines: [{ acct: 'Kitchen Overhead', dr: 900 }, { acct: 'Cost of Services', cr: 900 }],
    hints: ['Applied overhead was credited to Kitchen Overhead, actual overhead debited. Which side has the balance?', 'Over-applied overhead reduces the cost of the events.'],
    solution: 'Applied $37,800 − actual $36,900 = $900 over-applied, a credit balance in Kitchen Overhead. Debit Kitchen Overhead $900; credit Cost of Services $900.',
  },
  {
    id: 'f12-jp-i3', type: 'classify', kind: 'conceptual',
    prompt: 'Which costing system fits each business best?',
    items: ['A law firm billing each client matter', 'A flour mill', 'A wedding caterer', 'A soft-drink bottler', 'A maker of made-to-measure kitchens', 'A paint manufacturer'],
    categories: ['Job-order costing', 'Process costing'],
    answer: [0, 1, 0, 1, 0, 1],
    feedback: { 0: 'Each matter is different and billed separately: a job.', 1: 'Flour is identical tonne after tonne, made continuously.', 2: 'Every wedding has its own menu, guests and hours.', 3: 'Identical bottles made in a continuous flow.', 4: 'Each kitchen is designed for one customer.', 5: 'Paint flows through mixing and filling departments in large identical volumes.' },
    solution: 'Different outputs, each traced on its own (law matters, weddings, made-to-measure kitchens): job-order costing. Identical outputs from continuous processes (flour, soft drinks, paint): process costing.',
  },
  {
    id: 'f12-jp-i4', type: 'num', kind: 'numerical',
    prompt: 'A brewery (fictional) applies fixed production overhead at $12 a case. In its first year it brewed 10,000 cases and sold 8,000; it had no opening stock. By how much does its absorption-costing operating income exceed its variable-costing income ($)?',
    answer: 24_000, check: () => (10_000 - 8_000 - 0) * 12, unit: '$', places: 0, tol: 0.5,
    wrong: [{ value: 120_000, say: 'That is all the fixed overhead applied. Only the part in the 2,000 unsold cases is deferred.' }, { value: -24_000, say: 'Stock rose, so absorption costing deferred overhead in it: absorption income is higher.' }],
    solution: 'Closing stock 2,000 cases × $12 = $24,000 of fixed overhead sits in inventory under absorption costing but was expensed under variable costing, so absorption income is $24,000 higher.',
  },
  {
    id: 'f12-jp-i5', type: 'num', kind: 'numerical',
    prompt: `Rework Lantern’s March Packing report by the weighted average with the ${MARCH.closing.kg} kg of closing work in process 50% through packing instead of 20% (everything else unchanged: transferred-in cost $${f2(openTI)} + $${f2(toPacking)} over 480 equivalent kg; conversion $${f2(MARCH.opening.conversion)} + $${f2(packConv)}). What is the closing work in process ($, to the nearest dollar)?`,
    answer: r2(i5.closingWip), check: () => 80 * (openTI + toPacking) / 480 + 80 * 0.5 * (32.4 + packConv) / (400 + 80 * 0.5), unit: '$', places: 0, tol: 1,
    wrong: [{ value: r2(80 * 0.5 * ((openTI + toPacking) / 480 + (32.4 + packConv) / 440)), say: 'The closing coffee is 100% complete for transferred-in cost, whatever its packing completion: count all 80 kg of it.' }],
    hints: ['Conversion equivalent units become 400 + 80 × 50%.'],
    solution: `Conversion equivalent units: 400 + 40 = 440; cost per unit (32.40 + ${f2(packConv)}) ÷ 440 = $${i5.costPerEu.conversion.toFixed(4)}. Transferred-in cost per unit is unchanged at $${i5.costPerEu.transferredIn.toFixed(4)}. Closing work in process = 80 × ${i5.costPerEu.transferredIn.toFixed(4)} + 40 × ${i5.costPerEu.conversion.toFixed(4)} = $${f0(i5.closingWip)}.`,
  },
  {
    id: 'f12-jp-i6', type: 'mc', kind: 'applied',
    prompt: `In late November 2030 someone suggests that Kwame roast an extra 300 kg in December, beyond what the shop and the cafés need, to “improve December’s numbers” for the board. Under absorption costing at $${f2(fr)} a kg, what would it do?`,
    options: [
      `Raise December’s absorption profit by about $${f0(300 * fr)} without any extra sales`,
      'Leave absorption profit unchanged, because profit under any method moves only when more coffee is sold',
      `Raise variable-costing profit by about $${f0(300 * fr)} as well`,
      'Lower December’s absorption profit, because roasting the extra 300 kg adds its full cost to the month’s expenses',
    ],
    answer: 0,
    feedback: { 1: `Each extra kg in stock carries $${f2(fr)} of December’s fixed overhead to the balance sheet, so absorption profit rises.`, 2: 'Variable costing expenses all of December’s fixed overhead whatever is roasted; its profit moves only with sales.', 3: 'The variable cost of the extra coffee goes into inventory too; absorption cost of goods sold falls.' },
    solution: `Absorption profit would rise by 300 × $${f2(fr)} = $${f0(300 * fr)}, with nothing more sold: the overhead is postponed to whichever month sells the coffee, and stale stock is a real cost. It is why the board reads the roastery on variable costing.`,
  },
];

export const check = [
  {
    id: 'f12-jp-k1', type: 'mc', kind: 'conceptual',
    prompt: 'Why does a normal loss in a process receive no equivalent units?',
    options: [
      'Because its cost is written off as an expense of the period in which the loss occurs, outside the process account',
      'Because its cost is part of making the good units, so they carry it',
      'Because normal losses are too small and too regular to be measured reliably from one month to the next',
      'Because IAS 2 forbids costing any loss',
    ],
    answer: 1,
    feedback: { 0: 'That is the treatment of an abnormal loss.', 2: 'Normal losses can be large (Lantern loses 16% of the green weight) and are measured; they are simply part of the good output’s cost.', 3: 'IAS 2 excludes only abnormal waste from inventory; normal losses are part of the cost of conversion.' },
    solution: 'An efficient process always loses this much, so the cost of the lost input is a cost of the good output. Giving the loss no equivalent units spreads its cost over the good units automatically.',
  },
  {
    id: 'f12-jp-k2', type: 'num', kind: 'numerical',
    prompt: 'A department (fictional) uses FIFO. It began with 500 units 30% converted, completed 6,000 units, and ended with 800 units 25% converted. How many equivalent units of conversion did it do this period?',
    answer: 6_050, check: () => 500 * 0.7 + (6_000 - 500) + 800 * 0.25, unit: 'units', places: 0, tol: 0.5,
    wrong: [{ value: 6_200, say: 'That is the weighted-average count. FIFO excludes the 150 units of work done last period.' }, { value: 5_850, say: 'The opening units needed 70% of their conversion this period, not 30%.' }],
    solution: 'Finish opening: 500 × 70% = 350; started and completed: 6,000 − 500 = 5,500; closing: 800 × 25% = 200. Total 6,050.',
  },
  {
    id: 'f12-jp-k3', type: 'num', kind: 'numerical',
    prompt: 'A manufacturer (fictional) under-applied $6,000 of overhead. The overhead applied during the year sits $10,000 in work in process, $20,000 in finished goods and $70,000 in cost of goods sold. If it prorates, how much of the $6,000 goes to cost of goods sold ($)?',
    answer: 4_200, check: () => 6_000 * 70_000 / (10_000 + 20_000 + 70_000), unit: '$', places: 0, tol: 0.5,
    wrong: [{ value: 6_000, say: 'That closes everything to cost of goods sold. Proration shares it in proportion to the overhead applied in each account.' }],
    solution: 'Share = 70,000 ÷ 100,000 = 70%; 70% × $6,000 = $4,200 to cost of goods sold, $600 to work in process and $1,200 to finished goods.',
  },
  {
    id: 'f12-jp-k4', type: 'mc', kind: 'applied',
    prompt: 'Cove Hotels’ private-label order costs $28.79 a kg on its job cost sheet, at a price of $26. Ana asks whether that proves the order loses money. What is the best answer?',
    options: [
      'Yes: any job priced below the full cost on its job cost sheet reduces Lantern’s profit by the difference',
      'No: the sheet includes fixed overhead that Lantern pays anyway; the decision needs the costs that change',
      'Yes, unless the hotel also agrees to pay the artwork',
      'No: job cost sheets leave out delivery and packaging, so the true cost of the order is lower than shown',
    ],
    answer: 1,
    feedback: { 0: 'The $12.60 a kg of fixed overhead on the sheet is spent whether or not the order is roasted, so it does not change with the decision.', 2: 'The artwork is one cost among several; the main issue is the fixed overhead included in the full cost.', 3: 'Delivery would add to the cost, not lower it.' },
    solution: 'A full job cost includes a share of fixed overhead that does not change if the order is accepted. Counting only the costs that change, the order adds about $5,167 to profit, as the lesson “Relevant costs for decisions” shows.',
  },
  {
    id: 'f12-jp-k5', type: 'num', kind: 'numerical',
    prompt: 'A company (fictional) reports variable-costing operating income of $50,000. It produced 12,000 units and sold 11,000, with no opening stock; fixed production overhead is $5 a unit. What is its absorption-costing operating income ($)?',
    answer: 55_000, check: () => 50_000 + (12_000 - 11_000) * 5, unit: '$', places: 0, tol: 0.5,
    wrong: [{ value: 45_000, say: 'Stock rose by 1,000 units, so absorption costing deferred $5,000 of overhead: its income is higher.' }],
    solution: 'Absorption − variable = (closing − opening stock) × fixed overhead per unit = 1,000 × $5 = $5,000. Absorption income = $55,000.',
  },
  {
    id: 'f12-jp-k6', type: 'mc', kind: 'conceptual',
    prompt: 'Which statement about absorption and variable costing is correct?',
    options: [
      'Variable costing is allowed for published financial statements, provided the policy is disclosed in the notes to the accounts',
      'Absorption costing includes fixed production overhead in inventory and is required for financial statements',
      'The two methods differ mainly in how they treat variable selling costs, which absorption costing puts into inventory',
      'Absorption costing always reports the higher profit',
    ],
    answer: 1,
    feedback: { 0: 'IAS 2 and US GAAP require fixed production overhead in the cost of inventory; variable costing is for internal reports.', 2: 'Selling costs are expensed under both; the difference is only fixed production overhead.', 3: 'When stock falls, absorption profit is lower, as in Lantern’s December.' },
    solution: 'Absorption costing puts fixed production overhead into inventory and is required by IAS 2 and US GAAP; variable costing expenses it. Which shows the higher profit depends on whether stock rose or fell.',
  },
];
