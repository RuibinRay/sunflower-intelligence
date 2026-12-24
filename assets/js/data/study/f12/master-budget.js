// master-budget.js — F12 · The master budget. Content only; exercises are in master-budget.ex.js.
// Figures from case.js: BUDGET_2030 (volumes, phasing, stock policies), PRODUCTS, GREEN, FORMATS, STANDARDS,
// KILNWORTH_2030, PRICES_2030, WHOLESALE_TERMS, ROASTERY, EQUIPMENT_LOAN, CASH_2030, CAFES and DERIVED (budget, cash,
// cafés); F07's FORECAST for the reconciliation table. Every figure is recomputed below by hand from the case's inputs
// (own production, purchases, cost-card and cash loops) and restated in `checks`. The fictional businesses in the
// examples are defined here. No new case facts.
import { BUDGET_2030 as B, PRODUCTS, GREEN, FORMATS, STANDARDS, KILNWORTH_2030 as K, PRICES_2030 as P, WHOLESALE_TERMS as WT, ROASTERY, EQUIPMENT_LOAN as EL, CASH_2030 as C, CAFES, SHOP_ABC, TAX_RATE, DERIVED as D } from './case.js?v=51';
import { FORECAST as F07 } from '../f07/case.js?v=51';
import * as M from '../../../core/managerial.js?v=51';

const f0 = (x) => Math.round(x).toLocaleString('en-US');
const f1 = (x) => x.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const f2 = (x) => x.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const m0 = (x) => `${x < 0 ? '−' : ''}$${f0(Math.abs(x))}`;
const m2 = (x) => `${x < 0 ? '−' : ''}$${f2(Math.abs(x))}`;
const sum = (a) => a.reduce((s, x) => s + x, 0);
const Q = [0, 1, 2, 3], QN = ['Q1', 'Q2', 'Q3', 'Q4'];

// ---- independent recomputation from the case's inputs (no engine)
const hoursPerKg = (f) => STANDARDS.roastingHours + FORMATS[f].packingHours;
const greenPerKg = (p) => sum(Object.entries(PRODUCTS[p].recipe).map(([o, s]) => s * GREEN.standardYield * GREEN.prices[o]));
const varPerKg = (p, f) => greenPerKg(p) + FORMATS[f].packagingPerKg + hoursPerKg(f) * (STANDARDS.labourRate + STANDARDS.vohRate);
const fohH = sum(Object.values(STANDARDS.foh)), fohRateH = fohH / STANDARDS.denominatorKg;
const fullPerKg = (p, f) => varPerKg(p, f) + fohRateH;
const kgH = sum(B.lines.map((l) => l.kg));
const internalH = sum(B.lines.filter((l) => l.channel !== 'wholesale').map((l) => l.kg));
const wsKgH = kgH - internalH;
const salesKgH = B.phasing.map((s) => kgH * s);
const rF = B.finishedWeeks / 13, rG = B.greenWeeks / 13;
const nextQ = (a, q) => a[(q + 1) % 4];                                   // the last quarter looks at next year's Q1 (the same plan)
const closeFinH = Q.map((q) => rF * nextQ(salesKgH, q)), openFinH = Q.map((q) => rF * salesKgH[q]);
const prodH = Q.map((q) => salesKgH[q] + closeFinH[q] - openFinH[q]);
const needH = prodH.map((x) => x * GREEN.standardYield);
const closeGrH = Q.map((q) => rG * nextQ(needH, q)), openGrH = Q.map((q) => rG * needH[q]);
const purchH = Q.map((q) => needH[q] + closeGrH[q] - openGrH[q]);
const greenTotalH = sum(B.lines.map((l) => l.kg * greenPerKg(l.product)));           // standard green cost of the year's output
const avgGreenPriceH = greenTotalH / (kgH * GREEN.standardYield);                    // per green kg (the origin mix is the same every quarter)
const purchCostH = purchH.map((x) => x * avgGreenPriceH);
const hoursH = sum(B.lines.map((l) => l.kg * hoursPerKg(l.format)));
const hoursQH = prodH.map((x) => x * hoursH / kgH);
const packH = sum(B.lines.map((l) => l.kg * FORMATS[l.format].packagingPerKg));
const varH = sum(B.lines.map((l) => l.kg * varPerKg(l.product, l.format)));
const internalKilnH = sum(B.lines.filter((l) => l.channel !== 'wholesale').map((l) => l.kg * K.perKg[l.format]));
const wsRevH = sum(B.lines.filter((l) => l.channel === 'wholesale').map((l) => l.kg * P.wholesale[l.product]));
const deliveryH = wsKgH * WT.deliveryPerKg, commissionH = WT.commission * wsRevH;
const sellingH = commissionH + WT.tradeMarketing;
const cogsH = varH + fohH;                                                           // production = sales; stocks valued alike
const incomeH = internalKilnH + wsRevH - cogsH - deliveryH - sellingH;
const fohCashH = fohH - STANDARDS.foh.depreciation - STANDARDS.foh.occupancy;
const openFinValH = sum(B.lines.map((l) => rF * l.kg * B.phasing[0] * fullPerKg(l.product, l.format)));
const openGrValH = openGrH[0] * avgGreenPriceH;
const openCashH = C.opening.f07Cash2029 - ROASTERY.cashPaid - openFinValH - openGrValH;
const payH = ROASTERY.loan.amount * (ROASTERY.loan.rate / 12) / (1 - (1 + ROASTERY.loan.rate / 12) ** -(ROASTERY.loan.years * 12));
// cash budget lines by quarter (by hand)
const wsRevQH = B.phasing.map((s) => wsRevH * s);
const wsCollectH = Q.map((q) => (2 / 3) * wsRevQH[q] + (q ? (1 / 3) * wsRevQH[q - 1] : 0));
const kilnSavedQH = B.phasing.map((s) => internalKilnH * s);
const f07OpQH = B.phasing.map((s) => C.f07_2030.cfo * s);
const ohCashQH = Q.map((q) => hoursQH[q] * STANDARDS.vohRate + fohCashH / 4);
const roastPayQH = Q.map((q) => purchCostH[q] + prodH[q] * packH / kgH + hoursQH[q] * STANDARDS.labourRate + ohCashQH[q] + B.phasing[q] * (deliveryH + commissionH) + (q === 1 ? WT.tradeMarketing : 0));
const otherPrincipalH = C.f07_2030.debtPrincipal - C.f07_2030.vanNote;
const fixedPayQH = Q.map(() => C.f07_2030.capex / 4 + otherPrincipalH / 4);
const q2OnlyH = C.f07_2030.vanNote + C.f07_2030.dividends;
// the equipment loan by hand
let balH = ROASTERY.loan.amount; const loanRowsH = [];
for (let k = 0; k < 24; k++) { const i = balH * ROASTERY.loan.rate / 12; balH -= payH - i; loanRowsH.push({ i, p: payH - i, end: balH }); }
const loanQH = Q.map((q) => loanRowsH.slice(3 * q, 3 * q + 3).reduce((s, r) => s + r.i + r.p, 0));
const interestH = sum(loanRowsH.slice(0, 12).map((r) => r.i)), principal2031H = sum(loanRowsH.slice(12, 24).map((r) => r.p));
const incEbitH = internalKilnH + wsRevH - varH - deliveryH - sellingH - (fohH - STANDARDS.foh.occupancy);
const incTaxH = TAX_RATE * (incEbitH - interestH);
const receiptsQH = Q.map((q) => f07OpQH[q] + kilnSavedQH[q] + wsCollectH[q]);
const paymentsQH = Q.map((q) => roastPayQH[q] + fixedPayQH[q] + (q === 1 ? q2OnlyH : 0) + loanQH[q] + incTaxH / 4);
const cashEndH = []; { let c = openCashH; for (const q of Q) { c += receiptsQH[q] - paymentsQH[q]; cashEndH.push(c); } }
const wsReceivableH = wsRevQH[3] / 3;
const closeFinValH = openFinValH, closeGrValH = openGrValH;            // the same policy against the same Q1
const caH = D.cash.covenant2030.currentAssets, clH = D.cash.covenant2030.currentLiabilities;

// ---- figures as the engine gives them (what the page prints)
const DB = D.budget, DC = D.cash, CB = DC.budget;
const salesKg = salesKgH;                                                          // phasing × 5,000 kg
const prod = M.productionBudget({ sales: salesKg, closingFinished: { ratio: rF, next: salesKg[0] }, openingFinished: rF * salesKg[0] });
const purchKgQ = Q.map((q) => sum(Object.values(DB.greenPurchasesKg).map((a) => a[q])));
const needQ = DB.production.map((x) => x * GREEN.standardYield);
const roastRevQ = Q.map((q) => B.phasing[q] * (DB.internalAtKilnworth + DB.wholesaleRevenue));
const cogs = DB.variable + D.foh.total;
const incomeStmt = { revenue: DB.internalAtKilnworth + DB.wholesaleRevenue, cogs, gross: DB.internalAtKilnworth + DB.wholesaleRevenue - cogs };
const roasteryCostsBudget = DB.variable + DB.delivery + DB.selling + (D.foh.total - STANDARDS.foh.occupancy);
const incInterest = sum(EL.quarters.map((q) => q.interest));
const incNet = DC.incrementalEbit - incInterest - DC.incrementalTax;
const cafeF07 = D.cafes.f07, cafeBudget = D.cafes.budgetSales;
const cov = DC.covenant2030, cov29 = DC.covenant2029;
const f07Other = C.f07_2030;
const otherCA = cov.currentAssets - CB.endCash - DB.closingFinished - DB.closingGreen - DC.wholesaleCollections.closingReceivables;
const otherCL = cov.currentLiabilities - EL.principal2031 - CB.endDebt;
const lowestEnd = Math.min(...CB.rows.map((r) => r.end));
const opQ2Net = CB.rows[1].receipts - CB.rows[1].payments;
const ws = (n, s) => `${n} ${s}`;
// the bakery (simple example; fictional)
const BK = { sales: [3_000, 3_400, 3_600, 4_200], nextQ1: 3_200, ratio: 0.20, opening: 500 };
const openingNonCash = rF * salesKg[0] * (D.foh.total - D.foh.cash) / DB.kg;   // non-cash overhead in the opening finished coffee
const bkProd = M.productionBudget({ sales: BK.sales, closingFinished: { ratio: BK.ratio, next: BK.nextQ1 }, openingFinished: BK.opening });
const bkClose = BK.sales.map((_, q) => BK.ratio * (q < 3 ? BK.sales[q + 1] : BK.nextQ1));
const bkOpen = [BK.opening, ...bkClose.slice(0, 3)];
const bkProdH = BK.sales.map((s, q) => s + bkClose[q] - bkOpen[q]);
// the applied example: every wholesale customer pays a quarter late
const late = M.collections({ sales: Q.map((q) => B.phasing[q] * DB.wholesaleRevenue), pattern: [0, 1] });
const lateReceipts = Q.map((q) => DC.receipts[q] - DC.wholesaleCollections.receipts[q] + late.receipts[q]);
const lateCash = M.cashBudget({ opening: DC.opening.cash, receipts: lateReceipts, payments: DC.payments, minimum: C.minimum, rate: C.locRate / 4, limit: C.locLimit });
const lateEndH = []; { let c = openCashH; for (const q of Q) { const lr = (q ? wsRevQH[q - 1] : 0); c += receiptsQH[q] - wsCollectH[q] + lr - paymentsQH[q]; lateEndH.push(c); } }

// closing green stock on 31 March if Q1's purchases ignored the yield (needs still include it)
const noYieldClose = openGrH[0] + (DB.production[0] + rG * (DB.production[1] - DB.production[0])) - needQ[0];

export default {
  slug: 'master-budget',
  title: 'The master budget',
  blurb: 'Build Lantern’s 2030 budget for its first year as a roaster, quarter by quarter: sales, production with a finished-stock policy, green-coffee purchases through the 1.19 yield, labour and overhead, the budgeted income statement, and the cash budget that shows whether Lantern stays above its $15,000 minimum and inside its bank covenant.',
  status: 'reviewed',
  objectives: [
    'Explain the purposes of a budget and the order in which the operating and financial budgets of a master budget are built.',
    'Prepare a production budget from a sales budget and a finished-goods stock policy, and a materials purchases budget that allows for process yield and a raw-materials stock policy.',
    'Prepare labour, overhead and cost-of-goods-sold budgets and a budgeted income statement, separating cash from non-cash costs.',
    'Prepare a cash budget with collection patterns, loan payments and a minimum cash balance, and test a loan covenant on the budgeted balance sheet.',
    'Reconcile a budget to an earlier long-range forecast, and explain participative budgeting, budgetary slack and rolling budgets.',
  ],
  prerequisites: [
    { lesson: 'f12/cost-behaviour', why: 'Each budget line is built from how the cost behaves: variable with kilograms, fixed for the year, or a step.' },
    { lesson: 'f12/job-and-process-costing', why: 'The roastery’s standard full cost per kilogram, with fixed overhead applied at $12.60 a kilogram, values its stocks and cost of goods sold.' },
    { lesson: 'f02/inventory-and-cost-of-goods-sold', why: 'Opening stock + production − sales = closing stock is the inventory equation from F02, run forwards.' },
  ],
  case: 'lantern',
  concept: [
    { case: `November 2029. Ana Lim has decided that Lantern will roast its own coffee from 2 January 2030, after Kilnworth Roasting’s fixed-price contract ends. In December it will buy Roaster A for $${f0(ROASTERY.price)} ($${f0(ROASTERY.cost)} installed) and put it in a corner of the original kitchen; Coastline Bank will lend $${f0(ROASTERY.loan.amount)} towards it and Lantern will pay the other $${f0(ROASTERY.cashPaid)} in cash. Kwame Asante, the new head roaster, starts on 1 December. Before the board meets later that month, Ana must show Hollis Avery and the bank a budget for 2030: how much coffee to roast and when, what green coffee to buy, what the roastery will earn, and whether cash will stay above the $${f0(C.minimum)} minimum all year. (Lantern’s people, suppliers, customers and every figure are fictional.)` },
    { h: 'What a budget is for' },
    { p: 'A budget is a plan expressed in money and quantities for a set period. Writing one forces managers to do five things they might otherwise skip. They <b>plan</b>: test their assumptions about sales, prices and costs before committing to them. They <b>coordinate</b>: the roastery cannot plan production until it knows what the shop, the cafés and the wholesale customers will need. They <b>communicate</b>: everyone sees the same targets. The budget becomes a yardstick for <b>control</b>, because actual results can be compared with it during and after the year. And it can <b>motivate</b>, when the people who must hit the targets believe they are fair and attainable.' },
    { p: `A <g>master budget</g> is the full set of budgets for the coming year, tied together. Its first part is the <g>operating budget</g>s, which plan the business’s activities: sales, production, materials, labour, overhead, cost of goods sold, selling and administrative costs, ending in a budgeted income statement. Its second part is the <g>financial budget</g>s: the cash budget, the capital spending budget and the budgeted balance sheet. Lantern budgets its first roasting year by quarter to keep the tables readable; in practice the cash budget would be monthly.` },
    { h: 'Why the sales budget comes first' },
    { p: `Almost every other figure depends on how much will be sold. Lantern’s 2030 plan is ${f0(kgH)} kg of roasted coffee: ${f0(internalH)} kg for its own channels (the online shop, the two cafés and catering events) and ${f0(wsKgH)} kg for wholesale customers such as hotels and restaurants. Sales are phased ${B.phasing.map((s) => `${Math.round(s * 100)}%`).join(', ')} across the four quarters, heavier in Q4 for gift sales: ${salesKg.map((x) => f0(x)).join(', ')} kg. Once sales are set, the business works backwards through the chain that produces them.` },
    { figure: { svg: `<svg viewBox="0 0 640 210" xmlns="http://www.w3.org/2000/svg" font-family="inherit" font-size="12"><g fill="none" stroke="var(--rule-strong)" stroke-width="1.2">${[['Sales budget', 20, 20], ['Production budget', 20, 80], ['Green coffee and packaging purchases', 170, 140], ['Direct labour', 170, 80], ['Overhead', 170, 20], ['Cost of goods sold', 340, 50], ['Selling costs', 340, 110], ['Budgeted income statement', 490, 80], ['Cash budget', 490, 140], ['Budgeted balance sheet', 490, 20]].map(([t, x, y]) => `<rect x="${x}" y="${y}" width="${t.length > 22 ? 140 : 130}" height="36" rx="4"/>`).join('')}</g><g fill="currentColor" text-anchor="middle">${[['Sales budget', 20, 20], ['Production budget', 20, 80], ['Materials purchases', 170, 140], ['Direct labour', 170, 80], ['Overhead', 170, 20], ['Cost of goods sold', 340, 50], ['Selling costs', 340, 110], ['Income statement', 490, 80], ['Cash budget', 490, 140], ['Balance sheet', 490, 20]].map(([t, x, y]) => `<text x="${x + 65}" y="${y + 22}">${t}</text>`).join('')}</g><defs><marker id="mb-arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0 L8 4 L0 8 Z" fill="var(--series-1)"/></marker></defs><g stroke="var(--series-1)" stroke-width="1.5" fill="none" marker-end="url(#mb-arrow)"><path d="M85 56 V80"/><path d="M150 98 H170"/><path d="M150 98 L170 38"/><path d="M150 98 L170 158"/><path d="M300 38 L340 68"/><path d="M300 98 L340 68"/><path d="M310 158 L340 68"/><path d="M20 38 H8 V198 H405 V146"/><path d="M470 68 L490 98"/><path d="M470 128 L490 98"/><path d="M610 116 V140"/><path d="M620 158 H636 V38 H620"/><path d="M555 80 V56"/></g></svg>`,
      caption: 'The order of a manufacturer’s master budget: sales drive production, production drives materials, labour and overhead, and everything ends in the income statement, the cash budget and the balance sheet.',
      alt: 'A flow diagram. Sales budget leads to production budget. Production budget leads to three boxes: materials purchases, direct labour and overhead. Those lead to cost of goods sold, and the sales budget leads to selling costs. Cost of goods sold and selling costs lead to the budgeted income statement, which leads with the cash budget to the budgeted balance sheet.' } },
  ],
  theory: [
    { h: 'The production budget' },
    { p: `A roaster cannot roast on the day it sells. Kwame wants two weeks of the next quarter’s sales roasted, packed and resting at each quarter end (coffee needs a few days to degas, and wholesale orders arrive with little notice). The <g>production budget</g> turns sales into output with the inventory equation from F02 run forwards: production = sales + desired closing stock − opening stock. Two weeks of a 13-week quarter is ${B.finishedWeeks} ÷ 13 of the next quarter’s sales. Kwame’s commissioning roasts in December 2029 provide the first two weeks of Q1, and the plan assumes 2031 starts like 2030, so the stock at 31 December equals the stock at 1 January.` },
    { table: {
      caption: 'Roastery production budget, 2030 (roasted kg; fictional)',
      head: ['', ...QN, 'Year'],
      rows: [
        ['Sales', ...prod.sales.map(f1), f1(sum(prod.sales))],
        ['+ Closing finished stock', ...prod.closing.map(f1), f1(prod.closing[3])],
        ['− Opening finished stock', ...prod.opening.map(f1), f1(prod.opening[0])],
      ],
      foot: [['Production', ...DB.production.map(f1), f1(DB.productionTotal)]],
      align: ['l', 'r', 'r', 'r', 'r', 'r'],
      note: `Closing stock = ${B.finishedWeeks} ÷ 13 × next quarter’s sales; Q4’s uses Q1 2031 (${f0(salesKg[0])} kg). For the year, the closing stock is the last quarter’s and the opening stock the first quarter’s. Figures rounded to 0.1 kg.`,
    } },
    { p: `Production is not spread like sales. Q3 roasts ${f1(DB.production[2])} kg to sell ${f0(salesKg[2])} because it must build stock for the Q4 rush, and Q4 roasts less than it sells (${f1(DB.production[3])} kg) because Q1 2031 is quieter. Over the year production equals sales, ${f0(DB.productionTotal)} kg, because the stock ends where it began.` },
    { h: 'The materials purchases budget, with a yield' },
    { p: `Roasting loses about 16% of the green coffee’s weight in moisture, so Kwame’s standard is ${GREEN.standardYield} green kg for every roasted kg. Green coffee from Greenhaven Importers takes weeks to arrive, so Lantern holds ${B.greenWeeks} weeks of the next quarter’s needs. The <g>direct materials purchases budget</g> works like the production budget, one step further back: green needed = production × ${GREEN.standardYield}; purchases = needed + desired closing stock − opening stock. Each origin (Brazil, Colombia, Ethiopia, Sumatra) is budgeted separately in the case; because every product follows the same quarterly pattern, the totals below behave the same way, at an average standard price of $${f2(avgGreenPriceH)} a green kg.` },
    { table: {
      caption: 'Green coffee purchases budget, 2030 (green kg and $; fictional)',
      head: ['', ...QN, 'Year'],
      rows: [
        ['Production (roasted kg)', ...DB.production.map(f1), f1(DB.productionTotal)],
        [`Green needed (× ${GREEN.standardYield})`, ...needQ.map(f1), f1(sum(needQ))],
        ['+ Closing green stock', ...closeGrH.map(f1), f1(closeGrH[3])],
        ['− Opening green stock', ...openGrH.map(f1), f1(openGrH[0])],
        ['Green purchased (kg)', ...purchKgQ.map(f1), f1(sum(purchKgQ))],
      ],
      foot: [['Purchases at standard prices ($)', ...DB.greenPurchasesCost.map(f0), f0(sum(DB.greenPurchasesCost))]],
      align: ['l', 'r', 'r', 'r', 'r', 'r'],
      note: `Closing green stock = ${B.greenWeeks} ÷ 13 × next quarter’s green needed. Costs by origin at Greenhaven’s 2030 standard prices ($${GREEN.prices.Brazil.toFixed(2)} Brazil to $${GREEN.prices.Ethiopia.toFixed(2)} Ethiopia a green kg).`,
    } },
    { p: `Packaging is budgeted the same way from the bag formats ($${f2(FORMATS['250g'].packagingPerKg)} a kg in 250 g bags, $${f2(FORMATS['1kg'].packagingPerKg)} in 1 kg bags, $${f2(FORMATS['5kg'].packagingPerKg)} in 5 kg bulk bags): $${f0(sum(DB.packaging))} for the year, bought as it is used.` },
    { h: 'Labour, overhead and cost of goods sold' },
    { p: `Every roasted kg needs ${STANDARDS.roastingHours} hours of roasting plus packing time that depends on the bag (${FORMATS['250g'].packingHours} hours a kg in 250 g bags, ${FORMATS['5kg'].packingHours} in 5 kg bags). The year’s production needs ${f1(DB.labourHours)} direct-labour hours at $${f2(STANDARDS.labourRate)}: $${f2(sum(DB.labourCost))}, by quarter ${DB.labourCost.map(m0).join(', ')}. Variable overhead (the roaster’s gas and electricity and other costs that rise with roasting and packing time) is budgeted at $${f2(STANDARDS.vohRate)} a labour hour: $${f0(DB.overhead.totals.variable)}.` },
    { p: `Fixed manufacturing overhead is $${f0(D.foh.total)} for the year: Kwame’s salary, depreciation of the roaster ($${f0(STANDARDS.foh.depreciation)}), maintenance, the corner’s occupancy charge ($${f0(STANDARDS.foh.occupancy)}), utilities, insurance and quality control (cupping). Two of those lines are not payments. Depreciation spreads the roaster’s cost, already paid, over seven years; the occupancy charge is an internal charge for space Lantern already rents (the $300 a month it could earn by subletting the corner, an opportunity cost). So the overhead budget pays out only $${f0(D.foh.cash)} of fixed overhead, $${f0(D.foh.cash / 4)} a quarter, plus the variable overhead.` },
    { p: `Because the finished stock ends the year where it began, cost of goods sold equals the cost of the year’s production at standard: variable costs of $${f0(DB.variable)} ($${f2(DB.avgVariable)} a kg on average) plus $${f0(D.foh.total)} of fixed overhead applied at $${f2(D.foh.rate)} a kg, $${f0(cogs)} in all.` },
    { h: 'The budgeted income statement' },
    { p: `How should the roastery’s “sales” to Lantern’s own shop, cafés and events be priced? Ana’s budget values them at what Kilnworth would have charged in 2030 ($${f2(K.perKg['250g'])} a kg in 250 g bags, $${f2(K.perKg['1kg'])} in 1 kg bags, $${f2(K.perKg['5kg'])} in 5 kg bags), because that is the cost each channel avoids. The choice of this <i>transfer price</i> is a question “Responsibility centres and transfer pricing” takes up; here it simply measures what roasting saves.` },
    { statement: {
      title: 'Lantern Coffee Co. — the roastery (fictional)',
      subtitle: 'Budgeted income statement for the year ending 31 December 2030',
      sections: [
        { head: 'Revenue', rows: [['Coffee for Lantern’s own channels (at Kilnworth’s prices)', Math.round(DB.internalAtKilnworth)], ['Wholesale coffee revenue', Math.round(DB.wholesaleRevenue)]], total: ['Total revenue', Math.round(incomeStmt.revenue)] },
        { head: 'Cost of goods sold', rows: [['Variable production costs at standard', Math.round(DB.variable)], ['Fixed overhead applied', Math.round(D.foh.total)]], total: ['Cost of goods sold', Math.round(cogs)] },
        { head: 'Selling costs', rows: [['Wholesale delivery', Math.round(DB.delivery)], ['Commission (5% of wholesale revenue)', Math.round(DB.commission)], ['Trade samples and trade show', Math.round(WT.tradeMarketing)]], total: ['Total selling costs', Math.round(DB.delivery + DB.selling)] },
      ],
      grand: ['Roastery operating income', Math.round(DB.roasteryIncome)],
    } },
    { p: `The gross margin is $${f0(incomeStmt.gross)} and the roastery’s operating income $${f0(DB.roasteryIncome)}. For Lantern as a whole the gain is a little larger, $${f0(DC.incrementalEbit)} of extra operating profit, because the $${f0(STANDARDS.foh.occupancy)} occupancy charge moves money between Lantern’s own departments and is not a new cost. Less the equipment loan’s interest ($${f0(incInterest)}) and tax at ${Math.round(TAX_RATE * 100)}% ($${f0(DC.incrementalTax)}), roasting is budgeted to add $${f0(incNet)} to Lantern’s 2030 net income.` },
    { h: 'The cash budget' },
    { p: `Profit is not cash. The <g>cash budget</g> starts from the cash Lantern expects to hold on 31 December 2029: $${f0(C.opening.f07Cash2029)} in Lantern’s five-year forecast of February 2028 (built in F07, and called F07’s forecast below), less the $${f0(ROASTERY.cashPaid)} paid for the roaster and the opening stocks bought in December (finished coffee $${f0(DB.openingFinished)}, green coffee $${f0(DB.openingGreen)}), leaving $${f0(DC.opening.cash)} after rounding. (To keep it simple, the finished coffee is taken at standard full cost. About $${f0(openingNonCash)} of that is depreciation and occupancy, which are not payments, so the opening cash is slightly cautious.) It then adds receipts and subtracts payments quarter by quarter:` },
    { list: [
      `<b>Receipts.</b> The rest of Lantern’s operating cash flow follows F07’s 2030 forecast ($${f0(f07Other.cfo)}), phased like the coffee sales. That forecast assumed Lantern would keep paying Kilnworth for its own channels’ coffee, taken as the ${f0(internalH)} kg at Kilnworth’s prices, $${f0(DB.internalAtKilnworth)}; that money now stays in Lantern, so it appears as a receipt. Wholesale customers pay on 30-day terms: two-thirds of each quarter’s sales arrive in the quarter, one-third in the next.`,
      `<b>Payments.</b> The roastery’s green coffee, packaging, labour, cash overhead, delivery, commission and the trade show (in Q2); F07’s capital spending ($${f0(f07Other.capex)}) and debt repayments, including the van note’s last $${f0(f07Other.vanNote)} and the dividend ($${f0(f07Other.dividends)}) in Q2; the equipment loan’s $${f2(EL.payment)} a month; and the tax on the roastery’s extra profit.`,
      `<b>Financing.</b> If cash would fall below $${f0(C.minimum)}, Lantern draws on its $${f0(C.locLimit)} <g>line of credit</g> at ${Math.round(C.locRate * 100)}%, repaying as soon as cash allows.`,
    ] },
    { table: {
      caption: 'Lantern’s 2030 cash budget with the roastery ($; fictional)',
      head: ['', ...QN, 'Year'],
      rows: [
        ['Opening cash', ...CB.rows.map((r) => f0(r.start)), f0(CB.rows[0].start)],
        ['Rest of Lantern: operating cash flow (F07)', ...DC.f07Operating.map(f0), f0(sum(DC.f07Operating))],
        ['Kilnworth purchases no longer made', ...kilnSavedQH.map(f0), f0(sum(kilnSavedQH))],
        ['Wholesale collections', ...DC.wholesaleCollections.receipts.map(f0), f0(DC.wholesaleCollections.total)],
        ['Roastery production and selling costs', ...DC.roasteryPayments.map((x) => `(${f0(x)})`), `(${f0(sum(DC.roasteryPayments))})`],
        ['Capital spending and other loan repayments (F07)', ...fixedPayQH.map((x, q) => `(${f0(x + (q === 1 ? q2OnlyH : 0))})`), `(${f0(sum(fixedPayQH) + q2OnlyH)})`],
        ['Equipment loan', ...EL.quarters.map((q) => `(${f0(q.interest + q.principal)})`), `(${f0(sum(EL.quarters.map((q) => q.interest + q.principal)))})`],
        ['Tax on the roastery’s profit', ...Q.map(() => `(${f0(DC.incrementalTax / 4)})`), `(${f0(DC.incrementalTax)})`],
        ['Line of credit drawn (repaid)', ...CB.rows.map((r) => f0(r.borrow - r.repay)), f0(sum(CB.rows.map((r) => r.borrow - r.repay)))],
      ],
      foot: [['Closing cash', ...CB.rows.map((r) => f0(r.end)), f0(CB.endCash)]],
      align: ['l', 'r', 'r', 'r', 'r', 'r'],
      note: 'Payments in brackets. Q2 includes the van note and the dividend. Rounded to the dollar, so columns may not add exactly.',
    } },
    { p: `Cash never falls below the minimum, so the line of credit is not needed: the lowest point is the $${f0(DC.opening.cash)} Lantern starts with, and the lowest quarter end is Q1’s $${f0(lowestEnd)}. Q2 is the tightest quarter: its receipts exceed its payments by only $${f0(opQ2Net)}, because the dividend, the van note and the trade show all fall in it. Wholesale customers still owe $${f0(DC.wholesaleCollections.closingReceivables)} at the year end, a third of Q4’s wholesale sales. These are quarter-end balances: cash can dip lower within a quarter, which is why Lantern will also run the budget by month.` },
    { h: 'The budgeted balance sheet and the covenant' },
    { p: `Coastline’s term loan carries a covenant, a promise to the bank to keep a financial measure within a set limit. Here it is a <g>current ratio</g> of at least ${cov.required.toFixed(1)} at 31 December 2030 (it was ${cov29.required.toFixed(1)} at the end of 2029, a <g>stepped covenant</g>). The budgeted balance sheet takes F07’s other current assets and liabilities and adds the roastery’s: closing cash $${f0(CB.endCash)}, finished coffee $${f0(DB.closingFinished)}, green coffee $${f0(DB.closingGreen)} and wholesale receivables $${f0(DC.wholesaleCollections.closingReceivables)} on one side; on the other, the $${f0(EL.principal2031)} of the equipment loan due in 2031, which is a current liability. Current assets of $${f0(cov.currentAssets)} against current liabilities of $${f0(cov.currentLiabilities)} give a current ratio of ${f2(cov.ratio)}, well clear of ${cov.required.toFixed(1)}: plenty of <g>covenant headroom</g>. (At the start of the year it is ${f2(cov29.ratio)} against ${cov29.required.toFixed(1)}.)` },
    { h: 'Reconciling the budget to F07’s forecast' },
    { p: 'Lantern’s five-year forecast (F07) was built in February 2028, before the roastery, and assumed Kilnworth would supply all the coffee. A new budget should not silently replace an older forecast that the bank and the board have seen: Ana shows where they differ.' },
    { table: {
      caption: 'F07’s forecast for 2030 against the 2030 budget ($; fictional)',
      head: ['Line', 'F07 forecast', '2030 budget', 'Difference', 'Why'],
      rows: [
        ['Café sales', f2(cafeF07), f2(cafeBudget), `+${f2(cafeBudget - cafeF07)}`, `Farah Delgado’s café budget is transactions × ticket (${f0(CAFES.budget.Harbourside.transactions)} × $${f2(CAFES.budget.Harbourside.ticket)} at Harbourside, ${f0(CAFES.budget.Millbrook.transactions)} × $${f2(CAFES.budget.Millbrook.ticket)} at Millbrook); F07 grew 2027’s sales by a percentage`],
        ['Online shop sales', f0(F07.online[2]), f0(F07.online[2]), '0', 'Adopted from F07; the shop’s own coffee is now roasted in-house'],
        ['Wholesale coffee revenue', '0', f0(DB.wholesaleRevenue), `+${f0(DB.wholesaleRevenue)}`, 'New: the wholesale programme'],
        ['Coffee bought from Kilnworth for Lantern’s channels', f0(DB.internalAtKilnworth), '0', `−${f0(DB.internalAtKilnworth)}`, `${f0(internalH)} kg at Kilnworth’s 2030 prices, taken as F07’s cost of this coffee; now roasted in-house`],
        ['Roastery costs (variable, selling, fixed overhead in cash or depreciation)', '0', f0(roasteryCostsBudget), `+${f0(roasteryCostsBudget)}`, 'New costs; the corner’s occupancy charge is internal and left out'],
      ],
      foot: [['Effect on operating profit', '', '', `+${f0(DC.incrementalEbit)}`, '']],
      align: ['l', 'r', 'r', 'r', 'l'],
      note: 'The effect on operating profit is wholesale revenue plus the Kilnworth purchases saved, less the roastery’s new costs. The café difference is a matter of rounding tickets, not of plan.',
    } },
    { p: `Of the online shop’s $${f0(F07.online[2])}, Lantern’s own roasted coffee is $${f0(F07.online[2] - SHOP_ABC.otherProducts.revenue)}; the other $${f0(SHOP_ABC.otherProducts.revenue)} is decaf, gift boxes and the other products the shop sells, which the roastery does not change.` },
    { h: 'People and budgets' },
    { p: `Who writes the numbers matters as much as the arithmetic. In <g>participative budgeting</g> (also called a bottom-up or self-imposed budget) the managers who will be held to a budget draft their own part and senior management reviews it: Farah Delgado, the operations manager, builds the café budget, Kwame the roastery’s usage and labour standards. People closer to the work know more, and they are more likely to accept targets they helped to set. The risk is <g>budgetary slack</g>: a manager who will be judged against the budget has a reason to forecast sales low or costs high so that the target is easy to beat. A yield standard of 1.22 instead of ${GREEN.standardYield}, or a sales forecast cut “to be safe”, would create slack. Ana’s defence is to check each draft against evidence (Kwame’s trial roasts, the cafés’ transaction counts) and to reward accurate forecasts, not just beaten ones. “Balanced scorecard and control systems” returns to budget games.` },
    { p: `A budget fixed in December describes a year that has not happened. Many businesses therefore keep a <g>rolling budget</g>: at the end of each month or quarter they drop the period just finished and add a new one, so the plan always looks a full year ahead. Lantern will re-forecast each quarter and roll the cash budget forward, because the roastery’s first year carries more uncertainty than any year since the cafés opened.` },
  ],
  formulas: [
    { id: 'mb-production', name: 'Production budget',
      tex: String.raw`P_t = S_t + E_t - E_{t-1}, \qquad E_t = r \times S_{t+1}`,
      where: [[String.raw`P_t`, 'Units to produce in period t', 'kg or units'], [String.raw`S_t`, 'Budgeted sales in period t', 'kg or units'], [String.raw`E_t`, 'Desired closing finished stock in period t (opening stock of t + 1)', 'kg or units'], [String.raw`r`, 'Stock policy: the share of next period’s sales held at the end of this one', '']],
      assumptions: 'Stock is held as a fixed share of the next period’s sales.' },
    { id: 'mb-purchases', name: 'Materials purchases budget with a yield',
      tex: String.raw`N_t = P_t \times y, \qquad \text{Purchases}_t = N_t + R_t - R_{t-1}, \qquad \text{Cost}_t = \text{Purchases}_t \times p`,
      where: [[String.raw`N_t`, 'Materials needed for period t’s production', 'kg'], [String.raw`P_t`, 'Units to produce in period t (from the production budget)', 'kg or units'], [String.raw`y`, 'Standard input per unit of output (Lantern: 1.19 green kg per roasted kg)', 'kg per kg'], [String.raw`R_t`, 'Desired closing materials stock', 'kg'], [String.raw`p`, 'Standard price of the material', '$ per kg']],
      note: 'Budget the closing materials stock on next period’s needs, not next period’s production.' },
    { id: 'mb-cash', name: 'Cash budget',
      tex: String.raw`C_t = C_{t-1} + \text{Receipts}_t - \text{Payments}_t + \text{Borrowing}_t - \text{Repayments}_t, \qquad C_t \ge C_{\min}`,
      where: [[String.raw`C_t`, 'Closing cash for period t', '$'], [String.raw`\text{Receipts}_t`, 'Cash collected (from sales, by the collection pattern, and other sources)', '$'], [String.raw`\text{Payments}_t`, 'Cash paid (purchases, wages, overhead excluding depreciation, loan payments, tax, dividends, capital spending)', '$'], [String.raw`C_{\min}`, 'The minimum cash balance the business keeps', '$']],
      assumptions: 'Borrowing on the line of credit covers any shortfall below the minimum and is repaid as soon as cash allows.' },
  ],
  examples: [
    { level: 'simple', title: 'A production budget for a bakery', fictional: true,
      setup: `Brookside Bakery (fictional) sells packaged oat biscuits wholesale. It expects to sell ${BK.sales.map(f0).join(', ')} cases in the four quarters of next year and ${f0(BK.nextQ1)} in Q1 of the year after. It wants ${Math.round(BK.ratio * 100)}% of the next quarter’s sales in stock at each quarter end and starts the year with ${f0(BK.opening)} cases. How many cases must it bake each quarter?`,
      table: { head: ['', 'Q1', 'Q2', 'Q3', 'Q4'], rows: [['Sales', ...BK.sales.map(f0)], ['+ Closing stock', ...bkProd.closing.map(f0)], ['− Opening stock', ...bkProd.opening.map(f0)]], foot: [['Production', ...bkProd.production.map(f0)]], align: ['l', 'r', 'r', 'r', 'r'] },
      steps: [
        `Closing stock = ${Math.round(BK.ratio * 100)}% of next quarter’s sales: Q1 ${BK.ratio} × ${f0(BK.sales[1])} = ${f0(bkClose[0])}; Q2 ${f0(bkClose[1])}; Q3 ${f0(bkClose[2])}; Q4 ${BK.ratio} × ${f0(BK.nextQ1)} = ${f0(bkClose[3])}.`,
        `Opening stock is the previous quarter’s closing stock: ${f0(bkOpen[0])} (given), then ${bkOpen.slice(1).map(f0).join(', ')}.`,
        `Production = sales + closing − opening. Q1: ${f0(BK.sales[0])} + ${f0(bkClose[0])} − ${f0(bkOpen[0])} = ${f0(bkProdH[0])}; Q2: ${f0(bkProdH[1])}; Q3: ${f0(bkProdH[2])}; Q4: ${f0(BK.sales[3])} + ${f0(bkClose[3])} − ${f0(bkOpen[3])} = ${f0(bkProdH[3])}.`,
        `Check: total production ${f0(sum(bkProdH))} = total sales ${f0(sum(BK.sales))} + closing stock ${f0(bkClose[3])} − opening stock ${f0(bkOpen[0])}.`,
      ],
      answer: `${bkProd.production.map(f0).join(', ')} cases.`,
      interpretation: `Production leads sales: it rises ahead of a busy quarter and falls before a quieter one. Baking only what it sells would leave ${f0(BK.opening)} cases in stock all year, short of the ${f0(bkClose[2])} the policy wants before the busy Q4.` },
    { level: 'challenging', title: 'Lantern’s Q1 green coffee purchases', fictional: true,
      setup: `Lantern’s Q1 2030 production budget is ${f2(DB.production[0])} roasted kg and Q2’s ${f2(DB.production[1])}. The yield standard is ${GREEN.standardYield} green kg per roasted kg and the policy is to hold ${B.greenWeeks} weeks (${B.greenWeeks} ÷ 13 of a quarter) of the next quarter’s green needs. The standard green price, averaged over the origin mix, is $${avgGreenPriceH.toFixed(4)} a green kg (about $${f2(avgGreenPriceH)}). How much green coffee should Lantern buy in Q1, and what will it cost?`,
      steps: [
        `Green needed for Q1: ${f2(DB.production[0])} × ${GREEN.standardYield} = ${f2(needQ[0])} green kg. Q2 will need ${f2(DB.production[1])} × ${GREEN.standardYield} = ${f2(needQ[1])}.`,
        `Closing stock at 31 March: ${B.greenWeeks} ÷ 13 × ${f2(needQ[1])} = ${f2(closeGrH[0])} kg. Opening stock on 1 January (bought in December on the same policy): ${B.greenWeeks} ÷ 13 × ${f2(needQ[0])} = ${f2(openGrH[0])} kg.`,
        `Purchases = needed + closing − opening = ${f2(needQ[0])} + ${f2(closeGrH[0])} − ${f2(openGrH[0])} = ${f2(purchH[0])} green kg.`,
        `Cost: ${f2(purchH[0])} × $${avgGreenPriceH.toFixed(4)} = $${f2(purchCostH[0])}, the same as costing each origin separately.`,
      ],
      answer: `About ${f0(purchKgQ[0])} green kg for $${f0(DB.greenPurchasesCost[0])}.`,
      interpretation: `Forgetting the yield would buy only ${f0(DB.production[0] + rG * (DB.production[1] - DB.production[0]))} kg, about 16% short. The roaster would not stop, because it would eat into the stock: closing green coffee would be about ${f0(noYieldClose)} kg instead of ${f0(closeGrH[0])}, roughly ${Math.round(noYieldClose / needQ[1] * 13)} weeks’ cover instead of ${B.greenWeeks}. The stock policy also matters: Q3’s purchases (${f0(purchKgQ[2])} kg) are the year’s largest because they stock up for Q4’s production.` },
    { level: 'applied', title: 'What if every wholesale customer paid a quarter late?', fictional: true,
      setup: `Ana’s cash budget assumes wholesale customers pay on 30-day terms: two-thirds of each quarter’s sales in the quarter and one-third in the next. Hollis asks what happens if hotels and restaurants pay slowly, so that none of a quarter’s wholesale sales is collected until the following quarter. Wholesale sales are budgeted at ${Q.map((q) => m0(B.phasing[q] * DB.wholesaleRevenue)).join(', ')} by quarter; everything else in the cash budget stays as budgeted. Does Lantern need its line of credit?`,
      steps: [
        `New collections: Q1 $0; Q2 ${m0(late.receipts[1])} (Q1’s sales); Q3 ${m0(late.receipts[2])}; Q4 ${m0(late.receipts[3])}. Against the budget’s ${DC.wholesaleCollections.receipts.map(m0).join(', ')}, receipts fall by ${Q.map((q) => m0(DC.wholesaleCollections.receipts[q] - late.receipts[q])).join(', ')}.`,
        `Q1: the budget’s closing cash of $${f0(CB.rows[0].end)} falls by ${m0(DC.wholesaleCollections.receipts[0])} to $${f0(lateCash.rows[0].end)}, still above the $${f0(C.minimum)} minimum.`,
        `Q2: closing cash $${f0(CB.rows[1].end)} − $${f0(DC.wholesaleCollections.receipts[0] + DC.wholesaleCollections.receipts[1] - late.receipts[1])} cumulative shortfall = $${f0(lateCash.rows[1].end)}. Q3 $${f0(lateCash.rows[2].end)}; Q4 $${f0(lateCash.rows[3].end)}.`,
        `The year ends with $${f0(late.closingReceivables)} owed by wholesale customers instead of $${f0(DC.wholesaleCollections.closingReceivables)}: the cash is not lost, only late.`,
      ],
      answer: `No borrowing is needed, but the margin is thin: Q1 ends at $${f0(lateCash.rows[0].end)} and Q2 at $${f0(lateCash.rows[1].end)}, within about $${f0(Math.ceil((Math.min(lateCash.rows[0].end, lateCash.rows[1].end) - C.minimum) / 100) * 100)} of the minimum.`,
      interpretation: 'A profitable plan can still run short of cash if customers pay slowly. Ana decides to hold wholesale terms at 30 days, check new accounts’ credit, and keep the line of credit available through Q2, when the dividend falls due.' },
  ],
  demo: [
    { widget: 'mb-stock', intro: 'Change how many weeks of finished coffee and of green coffee Lantern holds. Watch production and purchases move between quarters, and how much cash the opening stocks tie up in December.' },
    { widget: 'mb-cash', intro: 'Stress the cash budget: lengthen the credit wholesale customers take, cut the rest of Lantern’s operating cash flow, or raise the minimum balance. Find the point at which the line of credit is needed.' },
  ],
  mistakes: [
    { title: 'Producing what you expect to sell', html: `Production equals sales only when stock does not change. Lantern’s Q3 roasts ${f0(DB.production[2])} kg to sell ${f0(salesKg[2])} because it builds stock for Q4; budgeting ${f0(salesKg[2])} would start the busiest quarter with ${f0(prod.closing[1])} kg in stock instead of ${f0(prod.closing[2])}, about ${f1(prod.closing[1] / salesKg[3] * 13)} weeks’ sales instead of ${B.finishedWeeks}.` },
    { title: 'Forgetting the yield or the loss', html: `Materials needed are output × input per unit of output. Lantern needs ${GREEN.standardYield} green kg for each roasted kg, so ${f0(kgH)} roasted kg need ${f0(kgH * GREEN.standardYield)} green kg, not ${f0(kgH)}.` },
    { title: 'Basing the materials stock on next period’s production', html: 'The closing green stock covers the next quarter’s green needs (production × yield). Applying the stock ratio to roasted kilograms understates it by the yield.' },
    { title: 'Treating depreciation and internal charges as payments', html: `The overhead budget includes $${f0(STANDARDS.foh.depreciation)} of depreciation and the corner’s $${f0(STANDARDS.foh.occupancy)} occupancy charge. Neither is paid in 2030: the cash budget pays $${f0(D.foh.cash)} of fixed overhead, not $${f0(D.foh.total)}. The roaster itself appears in the cash budget when it is paid for, not as it is depreciated.` },
    { title: 'Reading budgeted profit as budgeted cash', html: `Stocks bought before the year starts ($${f0(DB.openingFinished + DB.openingGreen)}), wholesale sales not yet collected ($${f0(DC.wholesaleCollections.closingReceivables)} at the year end), loan principal and dividends all separate profit from cash. A budget is complete only when it reaches the cash budget and the balance sheet.` },
  ],
  application: [
    { p: `<b>The board pack.</b> In December 2029 Ana presents three pages: the roastery’s budgeted income statement (operating income $${f0(DB.roasteryIncome)}, or $${f0(DC.incrementalEbit)} of extra operating profit for Lantern), the quarterly cash budget (no quarter ends below $${f0(C.minimum)}, no borrowing) and the covenant test (${f2(cov.ratio)} against ${cov.required.toFixed(1)}). The pack also has the F07 reconciliation, because the bank lent against F07’s forecast, and the stress test of slow wholesale payments.` },
    { p: `<b>What the budget changes.</b> Green coffee takes weeks to arrive, so Kwame agrees each quarter’s order with Greenhaven in advance; Q3’s is the year’s largest. Farah Delgado’s café budget becomes the yardstick for the cafés’ 2030 review. The dividend stays in Q2; Ana will book the Q2 trade show only once Q1’s wholesale collections have arrived as planned.` },
    { p: `<b>The limits.</b> The budget depends on ${f0(wsKgH)} kg of wholesale sales that Lantern has never made and on green coffee costing what Greenhaven’s 2030 price list says. Ana asks for a re-forecast at the end of each quarter, and “Flexible budgets and variances” shows how the cafés’ and the roastery’s actual results were compared with this budget in January 2031.` },
  ],
  summary: [
    'A master budget ties together operating budgets (sales, production, materials, labour, overhead, cost of goods sold, selling costs, the budgeted income statement) and financial budgets (cash, capital spending, the balance sheet).',
    'Start with sales. Production = sales + desired closing stock − opening stock.',
    `Materials needed = production × input per unit (Lantern: ${GREEN.standardYield} green kg per roasted kg); purchases = needed + closing materials stock − opening.`,
    'Separate cash from non-cash costs: depreciation and internal charges are in the income statement but not in the cash budget.',
    `The cash budget adds receipts by their collection pattern and subtracts payments, borrowing to keep the minimum balance. Lantern: no quarter ends below $${f0(C.minimum)}, and the current ratio is ${f2(cov.ratio)} against a ${cov.required.toFixed(1)} covenant.`,
    'Reconcile a new budget to forecasts others have relied on; build it participatively but watch for slack; roll it forward as the year unfolds.',
  ],
  glossary: [
    { term: 'Master budget', def: 'The complete set of a business’s budgets for a period, tied together: the operating budgets ending in a budgeted income statement, and the financial budgets (cash, capital spending and the budgeted balance sheet).' },
    { term: 'Operating budget', def: 'A budget for the activities that earn profit: sales, production, materials, labour, overhead, cost of goods sold and selling and administrative costs, ending in a budgeted income statement.' },
    { term: 'Financial budget', def: 'A budget for the money side of the plan: the cash budget, the capital spending budget and the budgeted balance sheet.' },
    { term: 'Production budget', def: 'The number of units to produce in each period: budgeted sales plus desired closing finished stock less opening finished stock.' },
    { term: 'Direct materials purchases budget', def: 'The quantity and cost of materials to buy in each period: materials needed for production plus desired closing materials stock less opening materials stock.' },
    { term: 'Participative budgeting', def: 'Budgeting in which the managers responsible for meeting a budget draft their part of it and senior management reviews it. Also called bottom-up or self-imposed budgeting.' },
    { term: 'Budgetary slack', def: 'The deliberate understatement of budgeted revenue or overstatement of budgeted costs by the people who will be judged against the budget, to make it easier to meet.' },
    { term: 'Rolling budget', def: 'A budget that is extended by one period as each period ends, so that it always covers the same length of time ahead. Also called a continuous budget.' },
  ],
  references: [
    { text: 'Franklin, M., Graybeal, P. and Cooper, D. (2019). <i>Principles of Accounting, Volume 2: Managerial Accounting</i>, section 7.1, “Describe How and Why Managers Use Budgets”. OpenStax.', url: 'https://openstax.org/books/principles-managerial-accounting/pages/7-1-describe-how-and-why-managers-use-budgets', checked: '2026-12-22' },
    { text: 'Franklin, M., Graybeal, P. and Cooper, D. (2019). <i>Principles of Accounting, Volume 2: Managerial Accounting</i>, section 7.2, “Prepare Operating Budgets”. OpenStax.', url: 'https://openstax.org/books/principles-managerial-accounting/pages/7-2-prepare-operating-budgets', checked: '2026-12-22' },
    { text: 'Franklin, M., Graybeal, P. and Cooper, D. (2019). <i>Principles of Accounting, Volume 2: Managerial Accounting</i>, section 7.3, “Prepare Financial Budgets”. OpenStax.', url: 'https://openstax.org/books/principles-managerial-accounting/pages/7-3-prepare-financial-budgets', checked: '2026-12-22' },
  ],
  checks: [
    // the setting
    { what: 'Roaster price', value: 48_000, shown: ROASTERY.price },
    { what: 'Roaster installed', value: 48_000 + 9_000, shown: ROASTERY.cost },
    { what: 'Equipment loan', value: 40_000, shown: ROASTERY.loan.amount },
    { what: 'Cash for roaster', value: 57_000 - 40_000, shown: ROASTERY.cashPaid },
    { what: 'Minimum cash', value: 15_000, shown: C.minimum },
    { what: 'Total kg', value: kgH, shown: 5_000 }, { what: 'Internal kg', value: internalH, shown: 2_750 }, { what: 'Wholesale kg', value: wsKgH, shown: 2_250 },
    ...salesKgH.map((x, q) => ({ what: `Sales kg Q${q + 1}`, value: x, shown: [1_100, 1_200, 1_200, 1_500][q] })),
    ...B.phasing.map((s, q) => ({ what: `Phasing Q${q + 1}`, value: s * 100, shown: [22, 24, 24, 30][q] })),
    // production
    { what: 'Finished weeks', value: 2, shown: B.finishedWeeks },
    ...Q.map((q) => ({ what: `Production Q${q + 1}`, value: prodH[q], shown: +f1(DB.production[q]).replace(/,/g, ''), tol: 0.06 })),
    ...Q.map((q) => ({ what: `Closing finished Q${q + 1}`, value: closeFinH[q], shown: +prod.closing[q].toFixed(1), tol: 0.06 })),
    ...Q.map((q) => ({ what: `Opening finished Q${q + 1}`, value: openFinH[q], shown: +prod.opening[q].toFixed(1), tol: 0.06 })),
    { what: 'Production total', value: sum(prodH), shown: 5_000 },
    // green
    { what: 'Yield', value: 1 / 0.84, shown: 1.19, tol: 0.001 }, { what: 'Green weeks', value: 6, shown: B.greenWeeks },
    ...Q.map((q) => ({ what: `Green needed Q${q + 1}`, value: needH[q], shown: +needQ[q].toFixed(2) })),
    ...Q.map((q) => ({ what: `Closing green Q${q + 1}`, value: closeGrH[q], shown: +closeGrH[q].toFixed(2) })),
    ...Q.map((q) => ({ what: `Opening green Q${q + 1}`, value: openGrH[q], shown: +openGrH[q].toFixed(2) })),
    ...Q.map((q) => ({ what: `Green purchased Q${q + 1}`, value: purchH[q], shown: +purchKgQ[q].toFixed(2) })),
    { what: 'Green needed total', value: kgH * 1.19, shown: +sum(needQ).toFixed(1), tol: 0.06 },
    ...Q.map((q) => ({ what: `Green purchases $ Q${q + 1}`, value: purchCostH[q], shown: +DB.greenPurchasesCost[q].toFixed(2) })),
    { what: 'Green purchases $ year', value: sum(purchCostH), shown: Math.round(sum(DB.greenPurchasesCost)), tol: 0.5 },
    { what: 'Average green price', value: avgGreenPriceH, shown: 9.83 }, { what: 'Average green price 4dp', value: 58_486.13 / 5_950, shown: +avgGreenPriceH.toFixed(4), tol: 0.0001 },
    { what: 'Shop coffee revenue', value: 97_950, shown: Math.round(F07.online[2] - SHOP_ABC.otherProducts.revenue), tol: 0.5 },
    { what: 'Brazil price', value: 8.2, shown: GREEN.prices.Brazil }, { what: 'Ethiopia price', value: 12.6, shown: GREEN.prices.Ethiopia },
    { what: 'Purchases if yield forgotten', value: DB.production[0] + (6 / 13) * (DB.production[1] - DB.production[0]), shown: Math.round(DB.production[0] + rG * (DB.production[1] - DB.production[0])), tol: 0.5 },
    { what: 'Closing green if yield forgotten', value: 612.60 + 1_154.44 - 1_327.31, shown: Math.round(noYieldClose), tol: 0.5 },
    { what: 'Weeks of cover if yield forgotten', value: (612.60 + 1_154.44 - 1_327.31) / 1_428 * 13, shown: 4, tol: 0.05 },
    { what: 'Q4 weeks of stock without the build', value: 2 / 13 * 1_200 / 1_500 * 13, shown: 1.6 },
    { what: 'Bakery level stock', value: 500 + 14_200 - (3_000 + 3_400 + 3_600 + 4_200), shown: BK.opening },
    // packaging, labour, overhead
    { what: 'Packaging 250 g per kg', value: 0.35 * 4, shown: 1.40 }, { what: 'Packaging 1 kg', value: 0.90, shown: FORMATS['1kg'].packagingPerKg }, { what: 'Packaging 5 kg per kg', value: 2 / 5, shown: 0.40 },
    { what: 'Packaging total', value: packH, shown: Math.round(sum(DB.packaging)), tol: 0.5 },
    { what: 'Roasting hours', value: 0.04, shown: STANDARDS.roastingHours }, { what: 'Packing 250 g', value: 0.16, shown: FORMATS['250g'].packingHours }, { what: 'Packing 5 kg', value: 0.02, shown: FORMATS['5kg'].packingHours },
    { what: 'Labour hours', value: hoursH, shown: 542.5 }, { what: 'Labour rate', value: 25, shown: STANDARDS.labourRate },
    { what: 'Labour cost', value: hoursH * 25, shown: +sum(DB.labourCost).toFixed(2) },
    ...Q.map((q) => ({ what: `Labour cost Q${q + 1}`, value: hoursQH[q] * 25, shown: Math.round(DB.labourCost[q]), tol: 0.5 })),
    { what: 'VOH rate', value: 6, shown: STANDARDS.vohRate }, { what: 'VOH total', value: hoursH * 6, shown: 3_255 },
    { what: 'FOH', value: 45_000 + 7_000 + 2_500 + 3_600 + 1_400 + 1_500 + 2_000, shown: 63_000 },
    { what: 'Depreciation', value: (57_000 - 8_000) / 7, shown: 7_000 }, { what: 'Occupancy', value: 300 * 12, shown: 3_600 },
    { what: 'FOH cash', value: fohCashH, shown: 52_400 }, { what: 'FOH cash a quarter', value: fohCashH / 4, shown: 13_100 },
    { what: 'Occupancy monthly', value: 300, shown: ROASTERY.occupancy.monthly },
    // cost of goods sold and income
    { what: 'Variable cost', value: varH, shown: 79_679, tol: 0.5 }, { what: 'Average variable', value: varH / kgH, shown: 15.94 },
    { what: 'FOH rate', value: 63_000 / 5_000, shown: 12.6 },
    { what: 'COGS', value: cogsH, shown: 142_679, tol: 0.5 },
    { what: 'Kilnworth 250 g', value: 37.5, shown: K.perKg['250g'] }, { what: 'Kilnworth 1 kg', value: 36.5, shown: K.perKg['1kg'] }, { what: 'Kilnworth 5 kg', value: 35, shown: K.perKg['5kg'] },
    { what: 'Internal at Kilnworth', value: internalKilnH, shown: 99_975 }, { what: 'Wholesale revenue', value: wsRevH, shown: 71_400 },
    { what: 'Revenue', value: internalKilnH + wsRevH, shown: 171_375 },
    { what: 'Gross margin', value: internalKilnH + wsRevH - cogsH, shown: 28_696, tol: 0.5 },
    { what: 'Delivery', value: wsKgH * 1.2, shown: 2_700 }, { what: 'Commission', value: 0.05 * wsRevH, shown: 3_570 }, { what: 'Trade marketing', value: 1_500, shown: WT.tradeMarketing },
    { what: 'Selling total', value: deliveryH + sellingH, shown: 7_770 },
    { what: 'Roastery income', value: incomeH, shown: 20_926, tol: 0.5 },
    { what: 'Statement COGS row variable (rounded)', value: Math.round(varH), shown: 79_679 },
    { what: 'Incremental EBIT', value: incEbitH, shown: 24_526, tol: 0.5 },
    { what: 'Interest 2030', value: interestH, shown: 2_880, tol: 0.5 }, { what: 'Tax rate', value: 25, shown: Math.round(TAX_RATE * 100) },
    { what: 'Incremental tax', value: incTaxH, shown: 5_412, tol: 0.5 },
    { what: 'Incremental net income', value: incEbitH - interestH - incTaxH, shown: 16_235, tol: 0.5 },
    // cash
    { what: 'F07 2029 cash', value: C.opening.f07Cash2029, shown: 45_926, tol: 0.5 },
    { what: 'Opening finished stock', value: openFinValH, shown: 4_829, tol: 0.5 }, { what: 'Opening green stock', value: openGrValH, shown: 6_022, tol: 0.5 },
    { what: 'Opening cash', value: openCashH, shown: 18_076, tol: 0.5 },
    { what: 'F07 CFO 2030', value: C.f07_2030.cfo, shown: 102_875, tol: 0.5 },
    { what: 'F07 capex', value: 25_000, shown: f07Other.capex }, { what: 'Van note', value: 5_000, shown: f07Other.vanNote }, { what: 'Dividend', value: C.f07_2030.dividends, shown: 9_905, tol: 0.5 },
    { what: 'Loan payment', value: payH, shown: 807.23 },
    { what: 'LoC limit', value: 30_000, shown: C.locLimit }, { what: 'LoC rate', value: 9, shown: Math.round(C.locRate * 100) },
    ...Q.map((q) => ({ what: `F07 operating Q${q + 1}`, value: f07OpQH[q], shown: Math.round(DC.f07Operating[q]), tol: 0.5 })),
    ...Q.map((q) => ({ what: `Kilnworth saved Q${q + 1}`, value: kilnSavedQH[q], shown: Math.round(kilnSavedQH[q]), tol: 0.5 })),
    ...Q.map((q) => ({ what: `Wholesale collections Q${q + 1}`, value: wsCollectH[q], shown: Math.round(DC.wholesaleCollections.receipts[q]), tol: 0.5 })),
    ...Q.map((q) => ({ what: `Roastery payments Q${q + 1}`, value: roastPayQH[q], shown: Math.round(DC.roasteryPayments[q]), tol: 0.5 })),
    ...Q.map((q) => ({ what: `Fixed payments Q${q + 1}`, value: fixedPayQH[q] + (q === 1 ? q2OnlyH : 0), shown: Math.round(fixedPayQH[q] + (q === 1 ? q2OnlyH : 0)), tol: 0.5 })),
    ...Q.map((q) => ({ what: `Equipment loan Q${q + 1}`, value: loanQH[q], shown: Math.round(EL.quarters[q].interest + EL.quarters[q].principal), tol: 0.5 })),
    { what: 'Tax a quarter', value: incTaxH / 4, shown: Math.round(DC.incrementalTax / 4), tol: 0.5 },
    ...Q.map((q) => ({ what: `Closing cash Q${q + 1}`, value: cashEndH[q], shown: Math.round(CB.rows[q].end), tol: 0.5 })),
    { what: 'Roastery payments year', value: sum(roastPayQH), shown: Math.round(sum(DC.roasteryPayments)), tol: 0.5 },
    { what: 'Wholesale collections year', value: sum(wsCollectH), shown: 64_260 },
    { what: 'Kilnworth saved year', value: sum(kilnSavedQH), shown: 99_975 },
    { what: 'Lowest quarter end', value: Math.min(...cashEndH), shown: Math.round(lowestEnd), tol: 0.5 },
    { what: 'Q2 net', value: receiptsQH[1] - paymentsQH[1], shown: Math.round(opQ2Net), tol: 0.5 },
    { what: 'Year-end receivables', value: wsReceivableH, shown: 7_140 },
    { what: 'No borrowing', value: CB.peakDebt, shown: 0 },
    // covenant
    { what: 'Covenant 2030', value: 1.2, shown: cov.required }, { what: 'Covenant 2029', value: 1.0, shown: cov29.required },
    { what: 'Equipment principal 2031', value: principal2031H, shown: 7_357, tol: 0.5 },
    { what: 'Closing finished value', value: closeFinValH, shown: Math.round(DB.closingFinished), tol: 0.5 },
    { what: 'Closing green value', value: closeGrValH, shown: Math.round(DB.closingGreen), tol: 0.5 },
    { what: 'Current assets', value: otherCA + cashEndH[3] + closeFinValH + closeGrValH + wsReceivableH, shown: 155_713, tol: 0.5 },
    { what: 'Current liabilities', value: otherCL + principal2031H, shown: 70_211, tol: 0.5 },
    { what: 'Current ratio 2030', value: caH / clH, shown: 2.22 },
    { what: 'Current ratio 2029', value: cov29.currentAssets / cov29.currentLiabilities, shown: 1.30 },
    // F07 reconciliation
    { what: 'F07 café forecast', value: 236_000 / 10 * 12 * 1.04 * 1.04 * 1.035, shown: 317_029.94 },
    { what: 'Café budget', value: 26_000 * 5.60 + 49_000 * 3.50, shown: 317_100 },
    { what: 'Café difference', value: 26_000 * 5.60 + 49_000 * 3.50 - 236_000 / 10 * 12 * 1.04 * 1.04 * 1.035, shown: 70.06 },
    { what: 'Harbourside tx', value: 26_000, shown: CAFES.budget.Harbourside.transactions }, { what: 'Millbrook tx', value: 49_000, shown: CAFES.budget.Millbrook.transactions },
    { what: 'Harbourside ticket', value: 5.6, shown: CAFES.budget.Harbourside.ticket }, { what: 'Millbrook ticket', value: 3.5, shown: CAFES.budget.Millbrook.ticket },
    { what: 'Online F07', value: F07.online[2], shown: 249_480, tol: 0.5 },
    { what: 'Roastery costs in reconciliation', value: varH + deliveryH + sellingH + fohH - 3_600, shown: 146_849, tol: 0.5 },
    { what: 'Reconciliation effect', value: wsRevH + internalKilnH - (varH + deliveryH + sellingH + fohH - 3_600), shown: 24_526, tol: 0.5 },
    // examples
    ...BK.sales.map((s, q) => ({ what: `Bakery sales Q${q + 1}`, value: s, shown: [3_000, 3_400, 3_600, 4_200][q] })),
    { what: 'Bakery next Q1', value: 3_200, shown: BK.nextQ1 }, { what: 'Bakery ratio', value: 20, shown: 20 }, { what: 'Bakery opening', value: 500, shown: BK.opening },
    ...bkProdH.map((x, q) => ({ what: `Bakery production Q${q + 1}`, value: x, shown: [3_180, 3_440, 3_720, 4_000][q] })),
    ...bkClose.map((x, q) => ({ what: `Bakery closing Q${q + 1}`, value: x, shown: [680, 720, 840, 640][q] })),
    { what: 'Bakery total production', value: sum(BK.sales) + 640 - 500, shown: 14_340 },
    { what: 'Bakery total sales', value: sum(BK.sales), shown: 14_200 },
    { what: 'Q1 production 2dp', value: prodH[0], shown: 1_115.38 }, { what: 'Q2 production 2dp', value: prodH[1], shown: 1_200 },
    { what: 'Late Q1 end', value: lateEndH[0], shown: Math.round(lateCash.rows[0].end), tol: 0.5 },
    { what: 'Late Q2 end', value: lateEndH[1], shown: Math.round(lateCash.rows[1].end), tol: 0.5 },
    { what: 'Late Q3 end', value: lateEndH[2], shown: Math.round(lateCash.rows[2].end), tol: 0.5 },
    { what: 'Late Q4 end', value: lateEndH[3], shown: Math.round(lateCash.rows[3].end), tol: 0.5 },
    { what: 'Late receivables', value: wsRevQH[3], shown: Math.round(late.closingReceivables), tol: 0.5 },
    ...Q.map((q) => ({ what: `Late collections Q${q + 1}`, value: q ? wsRevQH[q - 1] : 0, shown: Math.round(late.receipts[q]), tol: 0.5 })),
    ...Q.map((q) => ({ what: `Wholesale sales Q${q + 1}`, value: wsRevQH[q], shown: Math.round(B.phasing[q] * DB.wholesaleRevenue), tol: 0.5 })),
    { what: 'Late Q2 cumulative shortfall', value: wsCollectH[0] + wsCollectH[1] - wsRevQH[0], shown: Math.round(DC.wholesaleCollections.receipts[0] + DC.wholesaleCollections.receipts[1] - late.receipts[1]), tol: 0.5 },
    { what: 'Margin to minimum', value: Math.min(lateEndH[0], lateEndH[1]) - 15_000, shown: Math.ceil((Math.min(lateCash.rows[0].end, lateCash.rows[1].end) - C.minimum) / 100) * 100, tol: 100 },
    { what: 'Non-cash overhead in opening finished coffee', value: 2 / 13 * 5_000 * 0.22 * (7_000 + 3_600) / 5_000, shown: Math.round(openingNonCash), tol: 0.5 },
    { what: 'Opening stocks total', value: openFinValH + openGrValH, shown: Math.round(DB.openingFinished + DB.openingGreen), tol: 0.5 },
    { what: 'Green 5,000 kg', value: 5_000 * 1.19, shown: 5_950 },
    { what: 'Roast loss', value: 16, shown: 16 },
    { what: 'Yield standard slack', value: 1.22, shown: 1.22 },
  ],
};
