// master-budget.ex.js — F12 · The master budget: widgets, practice and the knowledge check (answer keys live here).
// Figures from case.js (BUDGET_2030, PRODUCTS, GREEN, FORMATS, STANDARDS, CASH_2030, DERIVED) and core/managerial.js;
// every num item's `check` recomputes its answer by hand. Businesses in the exercises other than Lantern are fictional.
import { BUDGET_2030 as B, PRODUCTS, GREEN, FORMATS, STANDARDS, CASH_2030 as C, ROASTERY, DERIVED as D, costCard } from './case.js?v=51';
import * as M from '../../../core/managerial.js?v=51';

const f0 = (x) => Math.round(x).toLocaleString('en-US');
const f1 = (x) => x.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const f2 = (x) => x.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const m0 = (x) => `${x < 0 ? '−' : ''}$${f0(Math.abs(x))}`;
const r2 = (x) => Math.round(x * 100) / 100;
const sum = (a) => a.reduce((s, x) => s + x, 0);
const Q = [0, 1, 2, 3];
const DB = D.budget, DC = D.cash;
const salesKg = B.phasing.map((s) => DB.kg * s);
const cov = DC.covenant2030;

// ---- the stock-policy widget: production and green purchases by line, as the case builds them
const lineKey = (l) => `${l.product}-${l.format}-${l.channel}`;
const ORIGINS = Object.keys(GREEN.prices);
function stockPlan(finishedWeeks, greenWeeks) {
  const rF = finishedWeeks / 13, rG = greenWeeks / 13;
  const prod = Object.fromEntries(B.lines.map((l) => { const s = B.phasing.map((p) => l.kg * p); return [lineKey(l), M.productionBudget({ sales: s, closingFinished: { ratio: rF, next: s[0] }, openingFinished: rF * s[0] })]; }));
  const prodQ = Q.map((q) => sum(Object.values(prod).map((p) => p.production[q])));
  const purch = ORIGINS.map((o) => { const need = Q.map((q) => sum(B.lines.map((l) => (PRODUCTS[l.product].recipe[o] ?? 0) * prod[lineKey(l)].production[q]))); return M.materialsPurchases({ production: need, usagePerUnit: GREEN.standardYield, closingRaw: { ratio: rG, next: need[0] * GREEN.standardYield }, openingRaw: rG * need[0] * GREEN.standardYield, price: GREEN.prices[o] }); });
  const purchKg = Q.map((q) => sum(purch.map((p) => p.purchases[q])));
  const purchCost = Q.map((q) => sum(purch.map((p) => p.cost[q])));
  const openFinished = sum(B.lines.map((l) => prod[lineKey(l)].opening[0] * costCard(l.product, l.format).total));
  const openGreen = sum(purch.map((p, i) => p.opening[0] * GREEN.prices[ORIGINS[i]]));
  return { prodQ, purchKg, purchCost, openFinished, openGreen };
}
// ---- the cash widget: the case's receipts and payments with the stresses applied
function cashPlan({ creditDays, shortfall, minimum }) {
  const wsQ = B.phasing.map((s) => s * DB.wholesaleRevenue);
  const inQ = 1 - creditDays / 90;
  const coll = M.collections({ sales: wsQ, pattern: inQ >= 1 ? [1] : [inQ, 1 - inQ] });
  const receipts = Q.map((q) => DC.receipts[q] - DC.wholesaleCollections.receipts[q] + coll.receipts[q] - shortfall / 100 * DC.f07Operating[q]);
  return { coll, cb: M.cashBudget({ opening: DC.opening.cash, receipts, payments: DC.payments, minimum, rate: C.locRate / 4, limit: C.locLimit }) };
}

export const widgets = {
  'mb-stock': {
    type: 'formula', title: 'Stock policies: production, green purchases and the December outlay',
    intro: `Starts at Lantern’s policies (fictional): ${B.finishedWeeks} weeks of the next quarter’s sales held as finished coffee and ${B.greenWeeks} weeks of the next quarter’s needs as green coffee. Sales stay at ${salesKg.map(f0).join(', ')} kg by quarter.`,
    inputs: [
      { id: 'fw', label: 'Finished coffee held (weeks of next quarter’s sales)', min: 0, max: 6, step: 1, value: B.finishedWeeks, fmt: 'int', unit: 'weeks' },
      { id: 'gw', label: 'Green coffee held (weeks of next quarter’s needs)', min: 0, max: 12, step: 1, value: B.greenWeeks, fmt: 'int', unit: 'weeks' },
    ],
    compute: (v) => {
      const p = stockPlan(v.fw, v.gw);
      return {
        headline: { label: 'Cash tied up in opening stocks (bought in December 2029)', value: `$${f0(p.openFinished + p.openGreen)}` },
        rows: [
          ['Production by quarter (kg)', p.prodQ.map(f0).join(' · ')],
          ['Green purchased by quarter (green kg)', p.purchKg.map(f0).join(' · ')],
          ['Green purchases by quarter ($)', p.purchCost.map(f0).join(' · ')],
          ['Opening finished coffee; opening green coffee', `$${f0(p.openFinished)}; $${f0(p.openGreen)}`],
        ],
        note: v.fw === 0 && v.gw === 0 ? 'With no stock, Lantern roasts exactly what it sells each quarter and buys green as it roasts: nothing is tied up, but there is no buffer against a late shipment or a rush of orders.'
          : 'More weeks of stock pull production and purchases forward ahead of the busy Q4 and tie up more cash before the year starts. The yearly totals do not change, because the stock ends the year where it began.',
        chart: { kind: 'bar', x: { label: 'Quarter', values: ['Q1', 'Q2', 'Q3', 'Q4'] },
          series: [{ name: 'Sales (kg)', values: salesKg.map((x) => Math.round(x)) }, { name: 'Production (kg)', values: p.prodQ.map((x) => Math.round(x)) }, { name: 'Green purchased (green kg)', values: p.purchKg.map((x) => Math.round(x)) }],
          y: { label: 'kg' } },
      };
    },
  },
  'mb-cash': {
    type: 'formula', title: 'Stress-testing Lantern’s 2030 cash budget',
    intro: `Starts at the budget (fictional): opening cash $${f0(DC.opening.cash)}, wholesale customers on 30-day terms, the rest of Lantern’s operating cash flow as F07 forecast, a $${f0(C.minimum)} minimum and a $${f0(C.locLimit)} line of credit at ${Math.round(C.locRate * 100)}%. Payments stay as budgeted.`,
    inputs: [
      { id: 'days', label: 'Credit wholesale customers take', min: 0, max: 90, step: 15, value: 30, fmt: 'int', unit: 'days' },
      { id: 'short', label: 'Shortfall in the rest of Lantern’s operating cash flow', min: 0, max: 60, step: 5, value: 0, fmt: 'pct' },
      { id: 'min', label: 'Minimum cash balance', min: 5_000, max: 40_000, step: 1_000, value: C.minimum, fmt: 'money' },
    ],
    compute: (v) => {
      const { coll, cb } = cashPlan({ creditDays: v.days, shortfall: v.short, minimum: v.min });
      const lowest = Math.min(...cb.rows.map((r) => r.end));
      const breach = cb.rows.some((r) => r.breach);
      return {
        headline: { label: 'Peak line-of-credit balance', value: `$${f0(cb.peakDebt)}` },
        rows: [
          ['Closing cash by quarter', cb.rows.map((r) => m0(r.end)).join(' · ')],
          ['Line of credit owed by quarter', cb.rows.map((r) => m0(r.debt)).join(' · ')],
          ['Lowest quarter-end cash', m0(lowest)],
          ['Wholesale receivables at 31 December', m0(coll.closingReceivables)],
        ],
        note: breach ? `The $${f0(C.locLimit)} line of credit is not enough: cash falls below the minimum even after drawing all of it. Lantern would need to delay the dividend, the trade show or capital spending, or raise more finance.`
          : cb.peakDebt > 0 ? 'Lantern has to draw on its line of credit to stay at the minimum, and repays it when cash recovers. Interest at 9% is charged on the balance owed.'
            : 'No borrowing is needed: cash stays at or above the minimum every quarter. Lengthen the credit or cut the operating cash flow to see where the line of credit comes in.',
        chart: { kind: 'line', x: { label: 'Quarter end', values: ['Q1', 'Q2', 'Q3', 'Q4'] },
          series: [{ name: 'Closing cash ($)', values: cb.rows.map((r) => Math.round(r.end)) }, { name: 'Minimum ($)', values: Q.map(() => v.min) }, { name: 'Line of credit owed ($)', values: cb.rows.map((r) => Math.round(r.debt)) }],
          y: { label: '$' } },
      };
    },
  },
};

// ---- exercise figures (fictional businesses and Lantern)
const choc = { output: 2_000, outputQ2: 2_400, beans: 1.25, ratio: 0.40, opening: 1_000, price: 7.20 };
const chocNeed = choc.output * choc.beans, chocClose = choc.ratio * choc.outputQ2 * choc.beans, chocBuy = chocNeed + chocClose - choc.opening;
const q4Prod = DB.production[3];
const q4Need = q4Prod * GREEN.standardYield, q1Need = DB.production[0] * GREEN.standardYield;
const q4Purch = q4Need + (6 / 13) * q1Need - (6 / 13) * q4Need;
const headroom = Math.round(cov.currentAssets) - 1.2 * Math.round(cov.currentLiabilities);   // from the figures as printed
const gross = DB.internalAtKilnworth + DB.wholesaleRevenue - DB.variable - D.foh.total;
const q1Oh = DB.overhead.variable[0] + DB.overhead.fixed[0] - DB.overhead.nonCash[0];
const kk = { sales: [5_000, 6_000, 7_500, 5_500], next: 4_800, ratio: 0.30, opening: 1_500 };
const kkProdQ2 = kk.sales[1] + kk.ratio * kk.sales[2] - kk.ratio * kk.sales[1];

export const guided = [
  {
    id: 'f12-mb-g1', type: 'num', kind: 'numerical',
    prompt: 'Tidewater Kombucha (fictional) expects to sell 8,000 cases in Q2 and 10,000 in Q3. It holds 25% of the next quarter’s sales in stock at each quarter end, and Q2 opens with 2,000 cases. How many cases must it produce in Q2?',
    answer: 8_500, check: () => 8_000 + 0.25 * 10_000 - 2_000, unit: 'cases', places: 0, tol: 0.5,
    wrong: [{ value: 8_000, say: 'That is the sales figure, or it comes from a closing stock of 25% of Q2’s own sales. The closing stock is 25% of the NEXT quarter’s sales, Q3’s 10,000.' }, { value: 10_500, say: 'Subtract the opening stock: it is already made. Production = sales + closing − opening.' }, { value: 12_500, say: 'The opening stock is subtracted, not added: it is already made.' }],
    hints: ['Production = sales + desired closing stock − opening stock.', 'Closing stock = 25% × 10,000 = 2,500.'],
    solution: 'Closing stock = 0.25 × 10,000 = 2,500 cases. Production = 8,000 + 2,500 − 2,000 = 8,500 cases.',
  },
  {
    id: 'f12-mb-g2', type: 'steps', kind: 'numerical',
    prompt: `Kestle Chocolate (fictional) plans to make ${f0(choc.output)} kg of chocolate in Q1 and ${f0(choc.outputQ2)} kg in Q2. Each kg of chocolate needs ${choc.beans} kg of cocoa beans (beans lose weight in roasting and shelling). It holds ${Math.round(choc.ratio * 100)}% of the next quarter’s bean needs in stock and opens Q1 with ${f0(choc.opening)} kg of beans. Beans cost $${f2(choc.price)} a kg.`,
    steps: [
      { id: 'f12-mb-g2a', type: 'num', kind: 'numerical', prompt: 'How many kg of beans does Q1’s production need?', answer: chocNeed, check: () => 2_000 * 1.25, unit: 'kg', places: 0, tol: 0.5, wrong: [{ value: 2_000, say: 'Each kg of chocolate needs 1.25 kg of beans: multiply by the input per unit.' }, { value: 1_600, say: 'Multiply by 1.25, do not divide: the beans weigh more than the chocolate they make.' }], hints: ['Needed = output × input per kg of output.'] },
      { id: 'f12-mb-g2b', type: 'num', kind: 'numerical', prompt: 'How many kg of beans should it buy in Q1?', answer: chocBuy, check: () => 2_000 * 1.25 + 0.4 * 2_400 * 1.25 - 1_000, unit: 'kg', places: 0, tol: 0.5, wrong: [{ value: 2_500 + 0.4 * 2_400 - 1_000, say: 'The closing stock covers Q2’s bean NEEDS (2,400 × 1.25 = 3,000 kg), not Q2’s chocolate output.' }, { value: 2_500 + 1_200, say: 'Subtract the 1,000 kg already in stock at the start.' }], hints: ['Closing beans = 40% × (2,400 × 1.25).', 'Purchases = needed + closing − opening.'] },
      { id: 'f12-mb-g2c', type: 'num', kind: 'numerical', prompt: 'What will the Q1 purchases cost ($)?', answer: chocBuy * choc.price, check: () => (2_500 + 1_200 - 1_000) * 7.2, unit: '$', places: 0, tol: 0.5, hints: ['Purchases × price per kg.'] },
    ],
    solution: `Needed: 2,000 × 1.25 = ${f0(chocNeed)} kg. Closing stock: 0.40 × 2,400 × 1.25 = ${f0(chocClose)} kg. Purchases: ${f0(chocNeed)} + ${f0(chocClose)} − 1,000 = ${f0(chocBuy)} kg, costing ${f0(chocBuy)} × $7.20 = $${f0(chocBuy * choc.price)}.`,
  },
  {
    id: 'f12-mb-g3', type: 'num', kind: 'numerical',
    prompt: 'A café (fictional) starts a month with $12,000 of cash, expects receipts of $40,000 and payments of $49,000, and keeps a minimum balance of $10,000. Ignoring interest, how much must it draw on its line of credit this month?',
    answer: 7_000, check: () => 10_000 - (12_000 + 40_000 - 49_000), unit: '$', places: 0, tol: 0.5,
    wrong: [{ value: 9_000, say: 'That is payments − receipts, which ignores the $12,000 the café already holds.' }, { value: 10_000, say: 'The café will still have $3,000 before borrowing; it needs only enough to bring that up to $10,000.' }],
    hints: ['Cash before borrowing = opening + receipts − payments.', 'Borrow the gap between that and the minimum.'],
    solution: 'Cash before borrowing = 12,000 + 40,000 − 49,000 = $3,000. To reach the $10,000 minimum it draws $7,000.',
  },
  {
    id: 'f12-mb-g4', type: 'mc', kind: 'conceptual',
    prompt: `Lantern’s fixed manufacturing overhead budget for 2030 is $${f0(D.foh.total)}, but its cash budget pays only $${f0(D.foh.cash)} of fixed overhead. Why?`,
    options: [
      'Some overhead is paid in 2031, so it falls outside the year',
      'Fixed overhead is paid only when production reaches 5,000 kg',
      `Depreciation and the occupancy charge are not payments`,
      'The cash budget shows only the roastery’s variable costs',
    ],
    answer: 2,
    feedback: { 0: 'Nothing in the overhead budget is paid late; the difference is items that are never paid in cash in 2030.', 1: 'Fixed costs are paid whatever the volume; that is what makes them fixed.', 3: 'The cash budget includes Kwame’s salary, maintenance, utilities, insurance and cupping: fixed costs paid in cash.' },
    hints: ['Look at the overhead lines that do not involve paying anyone in 2030.', `$${f0(D.foh.total)} − $${f0(D.foh.cash)} = $${f0(D.foh.total - D.foh.cash)}.`],
    solution: `Depreciation ($${f0(STANDARDS.foh.depreciation)}) spreads the cost of a roaster already paid for, and the occupancy charge ($${f0(STANDARDS.foh.occupancy)}) is an internal charge for space Lantern already rents. Together they are the $${f0(D.foh.total - D.foh.cash)} difference.`,
  },
];

export const independent = [
  {
    id: 'f12-mb-i1', type: 'num', kind: 'numerical',
    prompt: `Lantern budgets Q4 2030 sales of ${f0(salesKg[3])} roasted kg and Q1 2031 sales of ${f0(salesKg[0])} kg. It holds two weeks (2 ÷ 13) of the next quarter’s sales as finished coffee at each quarter end. How many kg should it roast in Q4 (1 decimal)?`,
    answer: r2(q4Prod), check: () => 1_500 + (2 / 13) * 1_100 - (2 / 13) * 1_500, unit: 'kg', places: 1, tol: 0.1,
    wrong: [{ value: 1_500, say: 'Production differs from sales when stock changes: Q4 starts with two weeks of Q4’s sales and ends with two weeks of the quieter Q1.' }, { value: r2(1_500 - (2 / 13) * 1_100 + (2 / 13) * 1_500), say: 'The signs are reversed: add the closing stock (2/13 × 1,100) and subtract the opening stock (2/13 × 1,500).' }],
    solution: `Closing stock = 2/13 × 1,100 = ${f2((2 / 13) * 1_100)} kg; opening stock = 2/13 × 1,500 = ${f2((2 / 13) * 1_500)} kg. Production = 1,500 + ${f2((2 / 13) * 1_100)} − ${f2((2 / 13) * 1_500)} = ${f2(q4Prod)} kg.`,
  },
  {
    id: 'f12-mb-i2', type: 'num', kind: 'numerical',
    prompt: `Lantern roasts ${f2(q4Prod)} kg in Q4 2030 and plans ${f2(DB.production[0])} kg in Q1 2031. It needs ${GREEN.standardYield} green kg per roasted kg and holds six weeks (6 ÷ 13) of the next quarter’s green needs. How many green kg should it buy in Q4 (1 decimal)?`,
    answer: r2(q4Purch), check: () => { const n4 = 1_438.4615384615 * 1.19, n1 = 1_115.3846153846 * 1.19; return n4 + (6 / 13) * n1 - (6 / 13) * n4; }, unit: 'green kg', places: 1, tol: 0.2,
    wrong: [{ value: r2(q4Prod + (6 / 13) * DB.production[0] - (6 / 13) * q4Prod), say: 'That leaves out the yield: green kg = roasted kg × 1.19, for the needs and for both stocks.' }, { value: r2(q4Need), say: 'That is Q4’s green need. Purchases also change the green stock: + closing (6/13 of Q1’s need) − opening (6/13 of Q4’s need).' }],
    solution: `Needs: Q4 ${f2(q4Prod)} × 1.19 = ${f2(q4Need)}; Q1 2031 ${f2(DB.production[0])} × 1.19 = ${f2(q1Need)}. Closing stock 6/13 × ${f2(q1Need)} = ${f2((6 / 13) * q1Need)}; opening 6/13 × ${f2(q4Need)} = ${f2((6 / 13) * q4Need)}. Purchases = ${f2(q4Need)} + ${f2((6 / 13) * q1Need)} − ${f2((6 / 13) * q4Need)} = ${f2(q4Purch)} green kg.`,
  },
  {
    id: 'f12-mb-i3', type: 'num', kind: 'applied',
    prompt: `Lantern’s budgeted balance sheet at 31 December 2030 shows current assets of $${f0(cov.currentAssets)} and current liabilities of $${f0(cov.currentLiabilities)}. The covenant requires a current ratio of at least 1.2. By how much could current assets fall, with current liabilities unchanged, before the covenant is breached ($)?`,
    answer: Math.round(headroom), check: () => Math.round(cov.currentAssets) - 1.2 * Math.round(cov.currentLiabilities), unit: '$', places: 0, tol: 2,
    wrong: [{ value: Math.round(cov.currentAssets) - Math.round(cov.currentLiabilities), say: 'That is working capital: it would take the ratio to 1.0, not 1.2.' }, { value: r2(cov.ratio - 1.2), say: 'That is the headroom in the ratio itself; the question asks for dollars of current assets.' }],
    solution: `The covenant needs current assets of at least 1.2 × $${f0(cov.currentLiabilities)} = $${f0(1.2 * Math.round(cov.currentLiabilities))}. Current assets could fall by $${f0(cov.currentAssets)} − $${f0(1.2 * Math.round(cov.currentLiabilities))} = $${f0(headroom)}, nearly half, before the ratio reached 1.2.`,
  },
  {
    id: 'f12-mb-i4', type: 'mc', kind: 'applied',
    prompt: `Kwame’s trial roasts on Roaster A averaged 1.19 green kg per roasted kg. In the draft budget Kwame proposes a standard of 1.22 “to allow for the new machine”. Ana will judge the roastery partly on yield against the standard. What is the best description of the 1.22 proposal?`,
    options: [
      'An ideal standard, which motivates by being hard to reach',
      'Budgetary slack: easier than the evidence supports',
      'A rolling budget, updated as new information arrives',
      'A financial budget, because it changes green purchases',
    ],
    answer: 1,
    feedback: { 0: 'An ideal standard assumes perfect conditions; 1.22 is looser than the trials, not tighter.', 2: 'A rolling budget adds a period as each one ends; it says nothing about how demanding a standard is.', 3: 'Green purchases are part of the operating budgets; and the question is about the standard’s tightness.' },
    solution: 'Setting a yield standard looser than the trials support, by someone who will be judged against it, builds in slack: actual yield will look good even if nothing improves. Ana can accept a short allowance for the first quarter if Kwame shows why, but the year’s standard should rest on the evidence, reviewed each quarter.',
  },
  {
    id: 'f12-mb-i5', type: 'num', kind: 'numerical',
    prompt: `The roastery’s 2030 budget: revenue $${f0(DB.internalAtKilnworth + DB.wholesaleRevenue)} (internal transfers at Kilnworth’s prices plus wholesale), variable production costs $${f0(DB.variable)} and fixed manufacturing overhead $${f0(D.foh.total)}, all applied to the 5,000 kg produced and sold. What is the budgeted gross margin ($)?`,
    answer: Math.round(gross), check: () => 99_975 + 71_400 - 79_678.62 - 63_000, unit: '$', places: 0, tol: 1,
    wrong: [{ value: Math.round(DB.internalAtKilnworth + DB.wholesaleRevenue - DB.variable), say: 'That is the contribution before fixed costs. Under absorption costing, cost of goods sold includes the fixed overhead applied at $12.60 a kg.' }],
    solution: `Cost of goods sold = $${f0(DB.variable)} + $${f0(D.foh.total)} = $${f0(DB.variable + D.foh.total)}. Gross margin = $${f0(DB.internalAtKilnworth + DB.wholesaleRevenue)} − $${f0(DB.variable + D.foh.total)} = $${f0(gross)}.`,
  },
  {
    id: 'f12-mb-i6', type: 'order', kind: 'conceptual',
    prompt: 'Put the parts of a manufacturer’s master budget in the order they are prepared.',
    items: ['Sales budget', 'Production budget', 'Materials purchases, direct labour and overhead budgets', 'Cost of goods sold budget', 'Budgeted income statement', 'Cash budget', 'Budgeted balance sheet'],
    solution: 'Sales drive production; production drives materials, labour and overhead; those give cost of goods sold and the budgeted income statement; the cash budget needs all of them (and the financing plans); the balance sheet comes last because it needs the closing cash.',
  },
];

export const check = [
  {
    id: 'f12-mb-k1', type: 'mc', kind: 'conceptual',
    prompt: 'Why is the sales budget prepared before the other parts of a master budget?',
    options: [
      'Production, purchases, labour and cash depend on it',
      'Sales are the easiest figure to forecast accurately',
      'Accounting standards require revenue to be budgeted first',
      'It is the only budget that affects the cash budget',
    ],
    answer: 0,
    feedback: { 1: 'Sales are often the hardest figure to forecast; they come first because everything depends on them.', 2: 'Budgets are internal tools; no accounting standard governs their order.', 3: 'Purchases, wages, overhead, loans and tax all affect the cash budget.' },
    solution: 'Every activity budget is derived from the expected level of sales: how much to make, buy and staff for, and when cash will come in.',
  },
  {
    id: 'f12-mb-k2', type: 'num', kind: 'numerical',
    prompt: `Fernhill Candles (fictional) expects to sell ${kk.sales.map(f0).join(', ')} candles in the four quarters. It holds ${Math.round(kk.ratio * 100)}% of the next quarter’s sales in stock at each quarter end. How many candles should it make in Q2?`,
    answer: kkProdQ2, check: () => 6_000 + 0.3 * 7_500 - 0.3 * 6_000, unit: 'candles', places: 0, tol: 0.5,
    wrong: [{ value: 6_000, say: 'Q2 must also build stock for a busier Q3: production = sales + closing − opening.' }, { value: 6_000 + 0.3 * 7_500 - kk.opening, say: 'Q2’s opening stock is Q1’s closing stock (30% of Q2’s sales, 1,800), not 30% of Q1’s own sales (1,500).' }],
    solution: 'Closing stock = 0.30 × 7,500 = 2,250; opening stock = Q1’s closing = 0.30 × 6,000 = 1,800. Production = 6,000 + 2,250 − 1,800 = 6,450 candles.',
  },
  {
    id: 'f12-mb-k3', type: 'num', kind: 'numerical',
    prompt: 'A bike shop (fictional) opens a month with $8,000, expects to collect $31,000 and to pay $43,000, and keeps at least $6,000. It already owes $4,000 on its line of credit, with a $20,000 limit. Ignoring interest, what will it owe on the line of credit at the end of the month ($)?',
    answer: 14_000, check: () => 4_000 + (6_000 - (8_000 + 31_000 - 43_000)), unit: '$', places: 0, tol: 0.5,
    wrong: [{ value: 10_000, say: 'That is this month’s new draw. Add the $4,000 already owed.' }, { value: 16_000, say: 'Cash before borrowing is −$4,000; a draw of $10,000, not $12,000, brings it to the $6,000 minimum. Then add the $4,000 already owed.' }],
    solution: 'Cash before borrowing = 8,000 + 31,000 − 43,000 = −$4,000. To reach $6,000 it draws $10,000, so it owes 4,000 + 10,000 = $14,000, within the $20,000 limit.',
  },
  {
    id: 'f12-mb-k4', type: 'mc', kind: 'applied',
    prompt: `F07 forecast 2030 café sales of $${f2(D.cafes.f07)}; Farah Delgado’s 2030 café budget is $${f0(D.cafes.budgetSales)}. Hollis asks whether the budget is more optimistic than the forecast the bank relied on. What is the best answer?`,
    options: [
      'Yes: the budget assumes more customers than F07',
      'Yes: the roastery lowers café coffee costs, raising sales',
      'No: café sales are excluded from the master budget',
      'No: the $70 gap comes from rounding the tickets',
    ],
    answer: 3,
    feedback: { 0: 'F07 did not forecast customers; it grew 2027’s café sales by a percentage. The difference is $70 on $317,000.', 1: 'Coffee costs affect café profit, not café sales.', 2: 'The cafés are part of Lantern’s master budget; their sales feed the cash budget.' },
    solution: `F07 grew annualised 2027 café sales by 4%, 4% and 3.5%; Farah’s budget is transactions × a rounded ticket ($5.60 and $3.50). The difference, $${f2(D.cafes.budgetSales - D.cafes.f07)}, is rounding, not a change of plan.`,
  },
  {
    id: 'f12-mb-k5', type: 'mc', kind: 'applied',
    prompt: `In Lantern’s 2030 cash budget, Q2’s receipts exceed its payments by only $${f0(D.cash.budget.rows[1].receipts - D.cash.budget.rows[1].payments)}, against $${f0(D.cash.budget.rows[0].receipts - D.cash.budget.rows[0].payments)} in Q1. What explains it?`,
    options: [
      'Q2 production is the year’s highest, so green purchases peak',
      'Wholesale customers pay nothing in Q2',
      'The dividend, the van note and the trade show fall in Q2',
      'The equipment loan’s payments are larger in Q2',
    ],
    answer: 2,
    feedback: { 0: 'Q3 and Q4 production are higher; Q2’s roastery payments are close to Q3’s.', 1: 'Q2 collects two-thirds of Q2’s wholesale sales and one-third of Q1’s.', 3: 'The loan’s payment is the same every month; only its split between interest and principal changes.' },
    solution: `Q2 carries the $${f0(C.f07_2030.dividends)} dividend, the van note’s last $${f0(C.f07_2030.vanNote)} and the $1,500 trade show on top of its normal payments. Cash still ends Q2 at $${f0(D.cash.budget.rows[1].end)}, above the minimum.`,
  },
  {
    id: 'f12-mb-k6', type: 'num', kind: 'numerical',
    prompt: `Lantern’s Q1 2030 overhead budget: variable overhead $${f2(DB.overhead.variable[0])}, fixed overhead $${f0(DB.overhead.fixed[0])}, of which depreciation and the occupancy charge are $${f0(DB.overhead.nonCash[0])}. How much overhead will Lantern pay in cash in Q1 ($, 2 decimals)?`,
    answer: r2(q1Oh), check: () => 726.1153846 + 15_750 - 2_650, unit: '$', places: 2, tol: 0.05,
    wrong: [{ value: r2(DB.overhead.variable[0] + DB.overhead.fixed[0]), say: 'Depreciation and the internal occupancy charge are not payments: take them out.' }, { value: r2(DB.overhead.fixed[0] - DB.overhead.nonCash[0]), say: 'Variable overhead (gas, electricity, payroll taxes) is paid in cash too: add it.' }],
    solution: `$${f2(DB.overhead.variable[0])} + $${f0(DB.overhead.fixed[0])} − $${f0(DB.overhead.nonCash[0])} = $${f2(q1Oh)}.`,
  },
];
