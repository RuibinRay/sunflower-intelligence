// cost-behaviour.js — F12 · Cost behaviour. Content only; exercises are in cost-behaviour.ex.js.
// Figures from case.js: CAFES (Farah Delgado's 2030 café budget: per-transaction costs, the barista roster rule, the
// utilities formula, rent), DERIVED.cafes (variable cost a transaction and the cost estimates) and CAFE_MONTHS, the
// SIMULATED monthly café data for 2028–2029 with its planted burst-pipe month at Millbrook. High-low and least squares
// come from core/managerial.js and are recomputed independently in `checks`. OpenStax and Microsoft are real and sourced.
import { CAFES, CAFE_MONTHS, PEOPLE, DERIVED as D } from './case.js?v=51';
import * as M from '../../../core/managerial.js?v=51';

const f0 = (x) => Math.round(x).toLocaleString('en-US').replace(/^-/, '−');
const f2 = (x) => x.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).replace(/^-/, '−');
const usd0 = (x) => (Math.round(x) < 0 ? '−$' : '$') + f0(Math.abs(x));
const pc = (x, d = 1) => (x * 100).toFixed(d);
const monthName = (iso) => { const [y, m] = iso.split('-').map(Number); return `${['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][m - 1]} ${y}`; };

// ---------------------------------------------------------------- the 2030 café budget, Harbourside
const HB = CAFES.budget.Harbourside, MB = CAFES.budget.Millbrook;
const txH = HB.transactions, ticketH = HB.ticket, vH = D.cafes.variablePerTransaction.Harbourside, vM = D.cafes.variablePerTransaction.Millbrook;
const rentYear = 12 * CAFES.rentMonthly;
const util = (b, tx) => M.mixedCost({ fixed: b.utilities.fixed, variable: b.utilities.perTransaction })(tx);
const blocks = (cafe, tx) => Math.ceil(tx / CAFES.baristaBand[cafe] - 1e-12);
const barista = (cafe, tx) => CAFES.baristaBaseHours * CAFES.baristaWage + M.stepCost({ step: CAFES.baristaBand[cafe], costPerStep: CAFES.baristaBlockHours * CAFES.baristaWage })(tx);
const baristaHours = (cafe, tx) => CAFES.baristaBaseHours + blocks(cafe, tx) * CAFES.baristaBlockHours;
const harbour = (tx) => {
  const sales = ticketH * tx, varCafe = vH * tx, varUtil = HB.utilities.perTransaction * tx, cm = sales - varCafe - varUtil;
  const fixed = barista('Harbourside', tx) + HB.utilities.fixed + HB.otherFixed + rentYear;
  return { sales, varCafe, varUtil, cm, fixed, oi: cm - fixed, barista: barista('Harbourside', tx) };
};
const H0 = harbour(txH);
const cmTx = ticketH - vH - HB.utilities.perTransaction;
const bandTop = blocks('Harbourside', txH) * CAFES.baristaBand.Harbourside, bandBottom = bandTop - CAFES.baristaBand.Harbourside + 1;
const up10 = Math.round(txH * 1.1), H10 = harbour(up10);
const up15 = Math.round(txH * 1.15), H15 = harbour(up15);
const blockCost = CAFES.baristaBlockHours * CAFES.baristaWage;
const cardFeesH = HB.perTransaction.cardFees * txH;

// ---------------------------------------------------------------- per-unit versus total
const VOLS = [20_000, 26_000, 32_000];

// ---------------------------------------------------------------- the SIMULATED monthly data
const pts = (cafe) => CAFE_MONTHS.rows.filter((r) => r.cafe === cafe).map((r) => ({ x: r.transactions, y: r.operatingCost, month: r.month }));
const O = CAFE_MONTHS.outlier;
const EH = D.cafes.estimates.Harbourside, EM = D.cafes.estimates.Millbrook;
const mbClean = pts('Millbrook').filter((p) => p.month !== O.month);
const hlClean = M.highLow(mbClean);
const line = (e) => `${usd0(e.fixed)} + $${f2(e.variable)}x`;
const pipeCost = EM.highLow.high.y;

// ---------------------------------------------------------------- independent recomputations for checks
const ols = (P) => {
  const n = P.length, mx = P.reduce((s, p) => s + p.x, 0) / n, my = P.reduce((s, p) => s + p.y, 0) / n;
  const sxy = P.reduce((s, p) => s + (p.x - mx) * (p.y - my), 0), sxx = P.reduce((s, p) => s + (p.x - mx) ** 2, 0), syy = P.reduce((s, p) => s + (p.y - my) ** 2, 0);
  const b = sxy / sxx; return { b, a: my - b * mx, r2: sxy * sxy / (sxx * syy) };
};
const hl = (P) => { const lo = P.reduce((m, p) => (p.x < m.x ? p : m)), hi = P.reduce((m, p) => (p.x > m.x ? p : m)); const b = (hi.y - lo.y) / (hi.x - lo.x); return { b, a: hi.y - b * hi.x, lo, hi }; };
const raw = (cafe) => CAFE_MONTHS.rows.filter((r) => r.cafe === cafe).map((r) => ({ x: r.transactions, y: r.operatingCost, m: r.month }));
const chk = { h: ols(raw('Harbourside')), hHL: hl(raw('Harbourside')), m: ols(raw('Millbrook')), mHL: hl(raw('Millbrook')),
  mc: ols(raw('Millbrook').filter((p) => p.m !== '2029-12')), mcHL: hl(raw('Millbrook').filter((p) => p.m !== '2029-12')) };
chk.vH = (35 * 420 + 0.62 * 29_950) / 26_000 + 0.30 + 0.15 + 0.08;
chk.barista26 = (1_008 + 4 * 504) * 20.2;

export default {
  slug: 'cost-behaviour',
  title: 'Cost behaviour',
  blurb: 'How costs respond to volume: variable, fixed, mixed and step costs, the relevant range, and how to split a mixed cost from past data with account analysis, the high-low method and least squares, using two years of Lantern’s café costs.',
  status: 'reviewed',
  objectives: [
    'Classify a cost as variable, fixed, mixed or step, and explain the relevant range.',
    'Explain why fixed costs per unit change with volume while variable costs per unit do not.',
    'Distinguish committed from discretionary fixed costs.',
    'Estimate the fixed and variable parts of a mixed cost by account analysis, the high-low method and least squares, and interpret the slope, the intercept and R².',
    'Prepare a contribution format income statement and use it to predict the effect of a change in volume.',
  ],
  prerequisites: [
    { lesson: 'f12/managerial-accounting-and-cost-concepts', why: 'Cost objects and the vocabulary of cost.' },
    { lesson: 'f02/income-statement', why: 'The functional (multi-step) income statement this lesson rearranges.' },
  ],
  case: 'lantern',
  concept: [
    { case: `October 2029. ${PEOPLE.farah.name}, Lantern’s operations manager, is preparing the cafés’ budgets for 2030. Harbourside expects about ${f0(txH)} transactions at an average ticket of $${f2(ticketH)}, Millbrook about ${f0(MB.transactions)} at $${f2(MB.ticket)}. Farah’s question is not “what did the cafés cost last year?” but “what will they cost if trade is 10% better, or 10% worse, than we expect?” Answering it means knowing how each cost behaves as the number of transactions changes.` },
    { p: '<g>Cost behaviour</g> describes how a cost’s total changes as an activity measure changes: transactions at a café, kilograms at the roastery, labour hours in the kitchen. Choosing the activity is the first decision; a cost is variable or fixed only with respect to some measure of activity, and only over some range of it.' },
    { p: `A <g>variable cost</g> rises in proportion to activity. Each Harbourside transaction uses coffee, milk, a cup and lid, a share of the pastries and a card fee: in the 2030 budget, $${f2(vH)} a transaction. A <g>fixed cost</g> stays the same in total whatever the activity, within the range planned: Harbourside’s rent is $${f0(rentYear)} a year whether it serves ${f0(VOLS[0])} customers or ${f0(VOLS[2])}.` },
  ],
  theory: [
    { h: 'Total and per-unit behaviour' },
    { p: 'The two patterns are mirror images. A variable cost is constant per unit and changes in total; a fixed cost is constant in total and changes per unit. Most mistakes in cost analysis come from mixing up the two.' },
    { table: {
      caption: 'Harbourside at three levels of trade, 2030 budget rates (fictional)',
      head: ['Transactions', 'Variable costs ($)', 'Variable a transaction ($)', 'Rent ($)', 'Rent a transaction ($)'],
      rows: VOLS.map((v) => [f0(v), f0(vH * v), f2(vH), f0(rentYear), f2(rentYear / v)]),
      align: ['r', 'r', 'r', 'r', 'r'],
      note: 'Spreading a fixed cost over more units lowers its cost per unit; it does not lower the cost.',
    } },
    { p: `So a figure such as “rent is $${f2(rentYear / txH)} a transaction” is true only at ${f0(txH)} transactions. Multiply it by ${f0(VOLS[2])} and it predicts $${f0(rentYear / txH * VOLS[2])} of rent, which the landlord will not charge.` },
    { h: 'Mixed costs' },
    { p: `A <g>mixed cost</g> has a fixed part and a variable part. Harbourside’s electricity, water and gas are budgeted at $${f0(HB.utilities.fixed)} a year for lighting, refrigeration and heating whatever the trade, plus $${f2(HB.utilities.perTransaction)} a transaction for the espresso machine and dishwasher:` },
    { math: String.raw`y = a + b x \qquad \text{Utilities} = \$${f0(HB.utilities.fixed).replace(',', '{,}')} + \$${f2(HB.utilities.perTransaction)} \times \text{transactions}` },
    { p: `At ${f0(txH)} transactions that is $${f0(util(HB, txH))}. Every cost line in a budget can be written in this form; a purely variable cost has <m>a = 0</m> and a purely fixed cost has <m>b = 0</m>.` },
    { h: 'Step costs and the relevant range' },
    { p: `Barista labour is a <g>step cost</g>. Farah’s roster rule for 2030 is ${f0(CAFES.baristaBaseHours)} hours a year to open and close each café, plus a block of ${f0(CAFES.baristaBlockHours)} hours (a 10-hour-a-week shift) for every ${f0(CAFES.baristaBand.Harbourside)} transactions, or part, at Harbourside (every ${f0(CAFES.baristaBand.Millbrook)} at Millbrook, where tickets are smaller and quicker). At $${f2(CAFES.baristaWage)} an hour each block costs $${f2(blockCost)}. At ${f0(txH)} transactions Harbourside needs ${blocks('Harbourside', txH)} blocks: ${f0(baristaHours('Harbourside', txH))} hours, $${f2(H0.barista)}.` },
    { p: `Between ${f0(bandBottom)} and ${f0(bandTop)} transactions that cost does not change: within that band it behaves as a fixed cost. The <g>relevant range</g> is the band of activity over which a cost’s assumed behaviour holds. Farah can treat barista wages as fixed at $${f2(H0.barista)} as long as Harbourside stays between ${f0(bandBottom)} and ${f0(bandTop)} transactions; at ${f0(bandTop + 1)} a fifth shift is needed. Steps much smaller than the range of activity (a block every few hundred transactions) are usually treated as variable; steps as wide as the range itself are treated as fixed.` },
    { h: 'Committed and discretionary fixed costs' },
    { p: `Fixed costs differ in how quickly they can be changed. A <g>committed fixed cost</g> comes from long-lived decisions about capacity: the cafés’ five-year leases, depreciation on the espresso machines, the head roaster’s salary once Kwame Asante is hired. A <g>discretionary fixed cost</g> is set each year by management and can be cut quickly without changing capacity: advertising, training, sponsorship of the town’s summer festival. In a bad year Farah can trim the discretionary costs within weeks; the committed ones stay until the lease or the decision ends.` },
    { p: `Behaviour also depends on the time horizon. Within a month, once the roster is posted, almost every café cost except ingredients, cups and card fees is fixed; from month to month the roster can change, so barista wages become a step cost; over five years even the leases can be renewed, renegotiated or ended. When someone calls a cost fixed, ask: fixed over what range, and for how long?` },
    { h: 'Estimating cost behaviour from past data' },
    { p: `A budget needs the fixed and variable parts of every cost, but the accounts record only totals. There are three ways to split them. <g>Account analysis</g> classifies each account by judgement: rent is fixed, cups are variable, utilities are mixed. It is quick and uses the knowledge of the people who run the business, but it is only as good as their judgement, and many accounts are partly both. The other two methods use a series of past observations of total cost and activity. In January 2030, once December’s books are closed, Farah uses them to check the budget. Lantern’s month-by-month café figures for 2028 and 2029 (SIMULATED for this course) give each café’s operating cost excluding rent and its transactions for 24 months.` },
    { p: `Whichever method is used, start by choosing the activity measure and plotting the data. Farah could have used sales dollars instead of transactions, but a change in prices would then look like a change in costs; transactions are what make baristas busy and cups disappear. A scatter of cost against transactions shows at once whether the relation is roughly a straight line, whether there are steps or a curve, and whether any month sits far from the rest. Every month that looks odd should be traced to its cause before it is used or set aside.` },
    { p: `The <g>high-low method</g> takes the months with the highest and lowest activity and attributes the whole change in cost between them to the variable part:` },
    { math: String.raw`b = \frac{y_{\text{high}} - y_{\text{low}}}{x_{\text{high}} - x_{\text{low}}} \qquad a = y_{\text{high}} - b\,x_{\text{high}}` },
    { p: `At Harbourside the quietest month was ${monthName(EH.highLow.low.month)} (${f0(EH.highLow.low.x)} transactions, $${f0(EH.highLow.low.y)}) and the busiest ${monthName(EH.highLow.high.month)} (${f0(EH.highLow.high.x)}, $${f0(EH.highLow.high.y)}). The method gives <m>b</m> = $${f0(EH.highLow.high.y - EH.highLow.low.y)} ÷ ${f0(EH.highLow.high.x - EH.highLow.low.x)} = $${f2(EH.highLow.variable)} a transaction and <m>a</m> = $${f0(EH.highLow.fixed)} a month. It is easy, but it uses two of the 24 months and ignores the rest.` },
    { p: `Least-squares regression fits the straight line that makes the sum of squared vertical distances from all the months to the line as small as possible. In Excel, with costs in C2:C25 and transactions in B2:B25, <x>=SLOPE(C2:C25,B2:B25)</x> returns <m>b</m>, <x>=INTERCEPT(C2:C25,B2:B25)</x> returns <m>a</m> and <x>=RSQ(C2:C25,B2:B25)</x> returns R² (costs come first in each). For Harbourside: $${f2(EH.regression.variable)} a transaction and $${f0(EH.regression.fixed)} a month, with R² = ${pc(EH.regression.r2)}%.` },
    { table: {
      caption: 'Monthly operating cost excluding rent, 2028–2029 (SIMULATED data)',
      head: ['Café and months used', 'Transactions, low to high', 'High-low line', 'Least-squares line', 'R²'],
      rows: [
        ['Harbourside, all 24', `${f0(EH.transactions.min)}–${f0(EH.transactions.max)}`, line(EH.highLow), line(EH.regression), `${pc(EH.regression.r2)}%`],
        ['Millbrook, all 24', `${f0(EM.transactions.min)}–${f0(EM.transactions.max)}`, line(EM.highLow), line(EM.regression), `${pc(EM.regression.r2)}%`],
        [`Millbrook, the ${EM.withoutOutlier.regression.n} without ${monthName(O.month)}`, `${f0(EM.transactions.min)}–${f0(hlClean.high.x)}`, line(EM.withoutOutlier.highLow), line(EM.withoutOutlier.regression), `${pc(EM.withoutOutlier.regression.r2)}%`],
      ],
      align: ['l', 'r', 'r', 'r', 'r'],
      note: 'Each line reads: fixed cost a month + variable cost a transaction × transactions in the month (x).',
    } },
    { p: `Millbrook shows why the high-low method is fragile. Its busiest month, ${monthName(O.month)}, was also the month ${O.cause} and cost about $${f0(O.extra)} in repairs and spoiled stock. High-low uses that month as its high point, so the burst pipe becomes “variable cost”: $${f2(EM.highLow.variable)} a transaction and a fixed cost of ${usd0(EM.highLow.fixed)} a month, which is impossible. Leave the month out and high-low gives $${f2(EM.withoutOutlier.highLow.variable)}: the slope falls by almost half. Regression, which uses all the months, moves from $${f2(EM.regression.variable)} to $${f2(EM.withoutOutlier.regression.variable)}. Its intercept still moves a lot, from $${f0(EM.regression.fixed)} to $${f0(EM.withoutOutlier.regression.fixed)}, because the intercept is the line extended to zero transactions, far outside the ${f0(EM.transactions.min)}–${f0(EM.transactions.max)} that Millbrook actually serves. Plot the data first, find months with a known one-off cause, and leave them out with a note saying why.` },
    { h: 'Reading the estimates' },
    { list: [
      `<b>Slope</b> (<m>b</m>): the extra cost of one more transaction, within the range of the data. Harbourside’s $${f2(EH.regression.variable)} is more than the $${f2(vH + HB.utilities.perTransaction)} of coffee, cups, pastries, card fees and utilities that strictly vary with each sale, because Farah rosters an extra shift for each band of trade: over the months in the data, staffing rises with transactions in steps, and a straight line counts those steps as variable.`,
      `<b>Intercept</b> (<m>a</m>): the fixed cost a month within the relevant range, not the cost of an empty café. A negative intercept is a warning that the line does not describe costs near zero, or that an outlier is pulling it.`,
      `<b>R²</b>: the share of the month-to-month variation in cost that the line explains. Harbourside’s ${pc(EH.regression.r2)}% says transactions drive most of the variation; Millbrook’s ${pc(EM.withoutOutlier.regression.r2)}% without the burst pipe leaves more to other causes, such as how long the queue lasted on a wet Saturday.`,
      `<b>Range</b>: the estimates hold only between the lowest and highest activity observed. A budget at ${f0(6_000)} transactions a month at Millbrook would be extrapolation.`,
    ] },
    { p: `Two cautions about the data themselves. Each month must match its costs to its activity: a supplier’s invoice for three months of cleaning booked in one month breaks that link, so account analysis and good bookkeeping come before any regression. And costs from two years ago reflect two-year-old prices and wages; a slope estimated on 2028–2029 needs updating for 2030 rates before it goes into a budget, which is why Farah uses the estimates as a check rather than as the budget itself.` },
    { h: 'The contribution format income statement' },
    { p: `The income statements of F02 and F03 group costs by function: cost of sales, then operating expenses. A <g>contribution format income statement</g> groups them by behaviour: sales less all variable costs gives the <g>contribution margin</g>, and fixed costs are deducted from it. Operating income is the same; what changes is the question the statement can answer. Here is Harbourside’s 2030 budget both ways.` },
    { table: {
      caption: `Harbourside, 2030 budget at ${f0(txH)} transactions (fictional, $)`,
      head: ['Functional format', '$', 'Contribution format', '$'],
      rows: [
        ['Sales', f2(H0.sales), 'Sales', f2(H0.sales)],
        ['Cost of sales (coffee, milk, cups, pastries)', `(${f2(H0.varCafe - cardFeesH)})`, 'Variable costs: coffee, milk, cups, pastries, card fees', `(${f2(H0.varCafe)})`],
        ['Gross profit', f2(H0.sales - H0.varCafe + cardFeesH), 'Variable utilities', `(${f2(H0.varUtil)})`],
        ['Barista wages', `(${f2(H0.barista)})`, 'Contribution margin', f2(H0.cm)],
        ['Card fees', `(${f2(cardFeesH)})`, 'Barista wages (fixed in this range)', `(${f2(H0.barista)})`],
        ['Utilities', `(${f2(util(HB, txH))})`, 'Fixed utilities', `(${f2(HB.utilities.fixed)})`],
        ['Other operating costs', `(${f2(HB.otherFixed)})`, 'Other fixed costs', `(${f2(HB.otherFixed)})`],
        ['Rent', `(${f2(rentYear)})`, 'Rent', `(${f2(rentYear)})`],
      ],
      foot: [['Operating income', f2(H0.oi), 'Operating income', f2(H0.oi)]],
      align: ['l', 'r', 'l', 'r'],
    } },
    { p: `The contribution margin is $${f2(cmTx)} a transaction ($${f2(ticketH)} − $${f2(vH)} − $${f2(HB.utilities.perTransaction)}), ${pc(cmTx / ticketH)}% of each sale. With it Farah’s question has a one-line answer: within the barista band, each extra transaction adds $${f2(cmTx)} to operating income and each lost one takes it away. The functional statement cannot do that, because its cost of sales and its operating expenses both mix behaviours. Variable costing, which uses the same split for a manufacturer’s inventory, is covered in Job and process costing.` },
  ],
  formulas: [
    { id: 'cb-mixed', name: 'Mixed cost', tex: String.raw`y = a + b\,x`, where: [['y', 'Total cost for the period', '$'], ['a', 'Fixed part of the cost for the period', '$'], ['b', 'Variable cost per unit of activity', '$ a unit'], ['x', 'Activity: transactions, kilograms, hours', 'units']], assumptions: 'Holds only within the relevant range.' },
    { id: 'cb-high-low', name: 'High-low method', tex: String.raw`b = \frac{y_{\text{high}} - y_{\text{low}}}{x_{\text{high}} - x_{\text{low}}}, \quad a = y_{\text{high}} - b\,x_{\text{high}}`, where: [['b', 'Variable cost per unit of activity', '$ a unit'], ['a', 'Fixed cost for the period', '$'], [String.raw`x_{\text{high}}, x_{\text{low}}`, 'Highest and lowest activity in the data (chosen by activity, not by cost)', 'units'], [String.raw`y_{\text{high}}, y_{\text{low}}`, 'Total cost in those two periods', '$']], note: 'Uses two observations only: check them for one-off events.' },
    { id: 'cb-step', name: 'Step cost', tex: String.raw`\text{Cost} = \left\lceil \frac{x}{\text{step}} \right\rceil \times \text{cost per step}`, where: [['x', 'Activity', 'units'], [String.raw`\text{step}`, 'Activity each step can handle', 'units'], [String.raw`\lceil\,\rceil`, 'Round up to the next whole number', '']] },
    { id: 'cb-contribution', name: 'Contribution margin', tex: String.raw`\text{CM} = \text{Sales} - \text{Variable costs}, \quad \text{CM ratio} = \frac{\text{CM}}{\text{Sales}}`, where: [[String.raw`\text{CM}`, 'Contribution margin, in total or per unit', '$'], [String.raw`\text{CM ratio}`, 'Contribution margin as a share of sales', '%']] },
  ],
  examples: [
    {
      level: 'simple', title: 'Harbourside’s utilities at two levels of trade', fictional: true,
      setup: `Harbourside’s 2030 utilities budget is $${f0(HB.utilities.fixed)} a year plus $${f2(HB.utilities.perTransaction)} a transaction. Find the total and the cost a transaction at ${f0(txH)} and at ${f0(30_000)} transactions.`,
      steps: [
        `At ${f0(txH)}: $${f0(HB.utilities.fixed)} + $${f2(HB.utilities.perTransaction)} × ${f0(txH)} = $${f0(util(HB, txH))}, or $${f2(util(HB, txH) / txH)} a transaction.`,
        `At ${f0(30_000)}: $${f0(HB.utilities.fixed)} + $${f2(HB.utilities.perTransaction)} × ${f0(30_000)} = $${f0(util(HB, 30_000))}, or $${f2(util(HB, 30_000) / 30_000)} a transaction.`,
        `The total rose by $${f0(util(HB, 30_000) - util(HB, txH))}, which is the ${f0(30_000 - txH)} extra transactions × $${f2(HB.utilities.perTransaction)}; the fixed $${f0(HB.utilities.fixed)} was simply spread more thinly.`,
      ],
      answer: `$${f0(util(HB, txH))} ($${f2(util(HB, txH) / txH)} a transaction) and $${f0(util(HB, 30_000))} ($${f2(util(HB, 30_000) / 30_000)} a transaction).`,
      interpretation: 'A mixed cost’s cost per unit falls as volume rises, but never below its variable rate. Budget it in total from the formula, not from last year’s cost per unit.',
    },
    {
      level: 'challenging', title: 'Millbrook’s burst pipe and the high-low method', fictional: true,
      setup: `Millbrook’s 24 months of SIMULATED data run from ${f0(EM.transactions.min)} to ${f0(EM.transactions.max)} transactions. The quietest month was ${monthName(EM.highLow.low.month)} (${f0(EM.highLow.low.x)} transactions, $${f0(EM.highLow.low.y)}); the busiest was ${monthName(EM.highLow.high.month)} (${f0(EM.highLow.high.x)}, $${f0(pipeCost)}), the month ${O.cause}. Estimate the cost formula by high-low with and without that month, and compare least squares.`,
      steps: [
        `With it: <m>b</m> = ($${f0(pipeCost)} − $${f0(EM.highLow.low.y)}) ÷ (${f0(EM.highLow.high.x)} − ${f0(EM.highLow.low.x)}) = $${f0(pipeCost - EM.highLow.low.y)} ÷ ${f0(EM.highLow.high.x - EM.highLow.low.x)} = $${f2(EM.highLow.variable)}; <m>a</m> = $${f0(pipeCost)} − $${f2(EM.highLow.variable)} × ${f0(EM.highLow.high.x)} = ${usd0(EM.highLow.fixed)} (carrying the unrounded slope).`,
        `A negative fixed cost is impossible, so look at the high month. It carries about $${f0(O.extra)} of repairs and spoiled stock that have nothing to do with transactions.`,
        `Without it the busiest month is ${monthName(hlClean.high.month)} (${f0(hlClean.high.x)}, $${f0(hlClean.high.y)}): <m>b</m> = $${f0(hlClean.high.y - hlClean.low.y)} ÷ ${f0(hlClean.high.x - hlClean.low.x)} = $${f2(hlClean.variable)}; <m>a</m> = $${f0(hlClean.fixed)}.`,
        `Least squares on all 24 months gives $${f2(EM.regression.variable)} and $${f0(EM.regression.fixed)}; on the other 23, $${f2(EM.withoutOutlier.regression.variable)} and $${f0(EM.withoutOutlier.regression.fixed)} (R² ${pc(EM.withoutOutlier.regression.r2)}%).`,
      ],
      answer: `High-low: $${f2(EM.highLow.variable)} a transaction with the burst pipe, $${f2(hlClean.variable)} without it. Least squares: $${f2(EM.regression.variable)} and $${f2(EM.withoutOutlier.regression.variable)}.`,
      interpretation: `One unusual month moved the high-low slope by $${f2(EM.highLow.variable - hlClean.variable)} and the regression slope by $${f2(EM.regression.variable - EM.withoutOutlier.regression.variable)}. Farah should use the regression without the burst-pipe month: about $${f2(EM.withoutOutlier.regression.variable)} a transaction plus $${f0(EM.withoutOutlier.regression.fixed)} a month, valid only between about ${f0(EM.transactions.min)} and ${f0(hlClean.high.x)} transactions.`,
    },
    {
      level: 'applied', title: 'What if Harbourside is 10% or 15% busier?', fictional: true,
      setup: `Harbourside’s 2030 budget is ${f0(txH)} transactions at $${f2(ticketH)}, variable costs $${f2(vH)} plus $${f2(HB.utilities.perTransaction)} of utilities a transaction, and operating income $${f2(H0.oi)}. Farah wants operating income at ${f0(up10)} transactions (10% more) and ${f0(up15)} (15% more).`,
      steps: [
        `Contribution margin a transaction: $${f2(ticketH)} − $${f2(vH)} − $${f2(HB.utilities.perTransaction)} = $${f2(cmTx)}.`,
        `${f0(up10)} is still within the ${f0(bandBottom)}–${f0(bandTop)} barista band, so fixed costs do not change: operating income = $${f2(H0.oi)} + ${f0(up10 - txH)} × $${f2(cmTx)} = $${f2(H10.oi)}.`,
        `${f0(up15)} is above ${f0(bandTop)}, so a fifth barista block is needed: $${f2(blockCost)}. Operating income = $${f2(H0.oi)} + ${f0(up15 - txH)} × $${f2(cmTx)} − $${f2(blockCost)} = $${f2(H15.oi)}.`,
      ],
      answer: `$${f2(H10.oi)} at ${f0(up10)} transactions; $${f2(H15.oi)} at ${f0(up15)}.`,
      interpretation: `The first 10% more than triples Harbourside’s operating income, because the fixed costs are already covered. The next 5% makes it fall, by $${f2(H10.oi - H15.oi)}: ${f0(up15 - up10)} more transactions add $${f2((up15 - up10) * cmTx)} of contribution, less than the $${f2(blockCost)} of the extra barista block they bring with them. The contribution format makes both visible; a cost per transaction from the functional statement would have hidden them.`,
    },
  ],
  demo: [
    { widget: 'cb-harbourside', intro: 'Move Harbourside’s transactions and watch each cost line: the variable costs rise smoothly, the barista roster steps up at each band, and rent stays put.' },
    { widget: 'cb-estimate', intro: 'Compare the high-low and least-squares estimates for each café, with and without Millbrook’s burst-pipe month, and predict a month’s cost. The data are SIMULATED.' },
    { widget: 'cb-millbrook-scatter', intro: 'Millbrook’s 24 months (SIMULATED). Show the least-squares line, then leave out the most influential month and see how much it was moving the fit.' },
  ],
  mistakes: [
    { title: 'Treating a fixed cost per unit as if it were variable', html: `Rent of $${f2(rentYear / txH)} a transaction at ${f0(txH)} transactions becomes $${f2(rentYear / VOLS[2])} at ${f0(VOLS[2])}. Budget fixed costs in total, then divide if you need a per-unit figure for that volume only.` },
    { title: 'Forgetting the relevant range', html: 'A cost formula estimated from months of 1,640 to 2,570 transactions says nothing reliable about 500 or 5,000. Steps, discounts and overtime appear outside the range; the intercept is not the cost of closing the café.' },
    { title: 'Choosing high and low by cost instead of activity', html: 'The high-low method takes the periods with the highest and lowest <i>activity</i>. The most expensive month may not be the busiest, and using it mixes up the cause.' },
    { title: 'Trusting high-low without looking at the data', html: 'High-low uses two points. If either is unusual (a burst pipe, a strike, a one-off order), the whole estimate is wrong. Plot the data, and prefer least squares on cleaned data.' },
    { title: 'Reading R² as proof of cause', html: 'A high R² says transactions and cost move together in these months. It does not prove that transactions cause the cost, and it says nothing about months outside the data.' },
  ],
  application: [
    { p: `Farah’s 2030 café budgets use account analysis for the well-understood lines (rent fixed, coffee and cups variable, the roster rule as a step cost) and, in January 2030, the regression on the 24 SIMULATED months of 2028–2029 as a check on the totals. For Harbourside the regression predicts about $${f0(EH.regression.fixed + EH.regression.variable * txH / 12)} a month of operating cost excluding rent at ${f0(txH / 12)} transactions a month; the budget’s cost lines other than rent add up to $${f0((H0.sales - H0.oi - rentYear) / 12)} a month, higher mainly because 2030’s wage and prices are above 2028–2029’s. For Millbrook, Farah drops ${monthName(O.month)} from the data with a note about the burst pipe, which was a one-off repair, not a cost of serving customers.` },
    { p: `Farah presents both cafés in contribution format, with each café’s barista band shown as its relevant range: Harbourside from ${f0(bandBottom)} to ${f0(bandTop)} transactions, Millbrook from ${f0((blocks('Millbrook', MB.transactions) - 1) * CAFES.baristaBand.Millbrook + 1)} to ${f0(blocks('Millbrook', MB.transactions) * CAFES.baristaBand.Millbrook)}. Ana can see at a glance that each Harbourside transaction contributes $${f2(cmTx)} and each Millbrook transaction $${f2(MB.ticket - vM - MB.utilities.perTransaction)}. That difference matters for the next lesson, which uses contribution margins to find break-even volumes for the roastery.` },
    { callout: 'key', title: 'Behaviour first, then budget', html: 'Before budgeting a cost, ask what drives it, whether it is variable, fixed, mixed or a step, and over what range. Then budget it in total from its formula.' },
  ],
  summary: [
    'Cost behaviour describes how a cost’s total responds to an activity measure, within a relevant range.',
    'Variable costs are constant per unit and change in total; fixed costs are constant in total and change per unit.',
    'A mixed cost is y = a + bx; a step cost jumps at each band of activity and is fixed within a band.',
    'Committed fixed costs come from long-lived capacity decisions; discretionary fixed costs are set year by year.',
    'Account analysis, the high-low method and least squares split mixed costs; high-low uses two points and is vulnerable to outliers.',
    'The slope is the cost of one more unit within the range; the intercept is fixed cost within the range, not the cost at zero.',
    'The contribution format income statement separates variable and fixed costs, so the effect of a change in volume can be read directly.',
  ],
  glossary: [
    { term: 'Cost behaviour', def: 'How the total of a cost changes as a measure of activity changes: variable, fixed, mixed or step, within a relevant range.' },
    { term: 'Variable cost', def: 'A cost incurred for each unit made or sold, so its total rises in proportion to volume: materials, packaging, per-unit fees, delivery.' },
    { term: 'Fixed cost', def: 'A cost whose total stays the same over a period whatever the volume, within the range of activity planned: rent, salaries, listing fees, a committed promotion budget.' },
    { term: 'Mixed cost', def: 'A cost with a fixed part and a variable part, such as utilities with a standing charge and a usage charge: y = a + bx. Also called a semi-variable cost.' },
    { term: 'Relevant range', def: 'The range of activity over which a cost’s assumed behaviour (its fixed amount and variable rate) holds. Outside it, costs may step up or rates change.' },
    { term: 'Committed fixed cost', def: 'A fixed cost that arises from long-lived decisions about capacity, such as leases, depreciation and key salaries, and cannot be cut quickly without changing that capacity.' },
    { term: 'Discretionary fixed cost', def: 'A fixed cost that management sets period by period and can change quickly without changing capacity, such as advertising, training and sponsorship.' },
    { term: 'Account analysis', def: 'Estimating cost behaviour by classifying each account in the ledger as variable, fixed or mixed, using judgement and knowledge of the business.' },
    { term: 'High-low method', def: 'Estimating the variable and fixed parts of a mixed cost from the periods with the highest and lowest activity: variable rate = change in cost ÷ change in activity.' },
    { term: 'Contribution format income statement', def: 'An income statement that groups costs by behaviour rather than function: sales less variable costs gives contribution margin, from which fixed costs are deducted to give operating income.' },
    { term: 'Contribution margin', def: 'Price received minus variable cost per unit: what each unit contributes towards fixed costs and then profit. As a share of price it is the contribution margin ratio.' },
  ],
  references: [
    { text: 'Franklin, M., Graybeal, P. and Cooper, D. (2019). <i>Principles of Accounting, Volume 2: Managerial Accounting</i>, section 2.2 “Identify and Apply Basic Cost Behavior Patterns”. OpenStax.', url: 'https://openstax.org/books/principles-managerial-accounting/pages/2-2-identify-and-apply-basic-cost-behavior-patterns', checked: '2026-12-22' },
    { text: 'Franklin, M., Graybeal, P. and Cooper, D. (2019). <i>Principles of Accounting, Volume 2: Managerial Accounting</i>, section 2.3 “Estimate a Variable and Fixed Cost Equation and Predict Future Costs”. OpenStax.', url: 'https://openstax.org/books/principles-managerial-accounting/pages/2-3-estimate-a-variable-and-fixed-cost-equation-and-predict-future-costs', checked: '2026-12-22' },
    { text: 'Microsoft Support. “SLOPE function” (Excel).', url: 'https://support.microsoft.com/en-us/office/slope-function-11fb8f97-3117-4813-98aa-61d7e01276b9', checked: '2026-12-22' },
  ],
  checks: [
    { what: 'Harbourside transactions', value: 26_000, shown: 26000, tol: 0 },
    { what: 'Harbourside ticket', value: 5.6, shown: 5.60, tol: 1e-9 },
    { what: 'Millbrook transactions', value: 49_000, shown: 49000, tol: 0 },
    { what: 'Millbrook ticket', value: 3.5, shown: 3.50, tol: 1e-9 },
    { what: 'Harbourside variable a transaction', value: chk.vH, shown: 1.81, tol: 0.005 },
    { what: 'Variable a transaction (case equals hand)', value: vH, shown: chk.vH, tol: 1e-9 },
    { what: 'Rent a year', value: 12 * 2000, shown: 24000, tol: 0 },
    { what: 'Variable at 20,000', value: chk.vH * 20_000, shown: 36192, tol: 0.5 },
    { what: 'Variable at 26,000', value: chk.vH * 26_000, shown: 47049, tol: 0.5 },
    { what: 'Variable at 32,000', value: chk.vH * 32_000, shown: 57906, tol: 0.5 },
    { what: 'Rent a tx at 20,000', value: 24_000 / 20_000, shown: 1.20, tol: 1e-9 },
    { what: 'Rent a tx at 26,000', value: 24_000 / 26_000, shown: 0.92, tol: 0.005 },
    { what: 'Rent a tx at 32,000', value: 24_000 / 32_000, shown: 0.75, tol: 1e-9 },
    { what: 'Rent extrapolated to 32,000 at the 26,000 rate', value: 24_000 / 26_000 * 32_000, shown: 29538, tol: 0.5 },
    { what: 'Utilities fixed', value: 2_900, shown: 2900, tol: 0 },
    { what: 'Utilities rate', value: 0.04, shown: 0.04, tol: 1e-9 },
    { what: 'Utilities at 26,000', value: 2_900 + 0.04 * 26_000, shown: 3940, tol: 1e-9 },
    { what: 'Utilities a tx at 26,000', value: 3_940 / 26_000, shown: 0.15, tol: 0.005 },
    { what: 'Utilities at 30,000', value: 2_900 + 0.04 * 30_000, shown: 4100, tol: 1e-9 },
    { what: 'Utilities a tx at 30,000', value: 4_100 / 30_000, shown: 0.14, tol: 0.005 },
    { what: 'Utilities increase', value: 0.04 * 4_000, shown: 160, tol: 1e-9 },
    { what: 'Extra transactions', value: 30_000 - 26_000, shown: 4000, tol: 0 },
    { what: 'Barista base hours', value: 1_008, shown: 1008, tol: 0 },
    { what: 'Barista block hours', value: 504, shown: 504, tol: 0 },
    { what: 'Harbourside band', value: 7_200, shown: 7200, tol: 0 },
    { what: 'Millbrook band', value: 10_000, shown: 10000, tol: 0 },
    { what: 'Barista wage', value: 20.2, shown: 20.20, tol: 1e-9 },
    { what: 'Block cost', value: 504 * 20.2, shown: 10180.80, tol: 0.005 },
    { what: 'Blocks at 26,000', value: Math.ceil(26_000 / 7_200), shown: 4, tol: 0 },
    { what: 'Barista hours at 26,000', value: 1_008 + 4 * 504, shown: 3024, tol: 0 },
    { what: 'Barista wages at 26,000', value: chk.barista26, shown: 61084.80, tol: 0.005 },
    { what: 'Band bottom', value: 3 * 7_200 + 1, shown: 21601, tol: 0 },
    { what: 'Band top', value: 4 * 7_200, shown: 28800, tol: 0 },
    { what: 'First transaction needing a fifth block', value: 4 * 7_200 + 1, shown: 28801, tol: 0 },
    { what: 'Harbourside HL low month tx', value: chk.hHL.lo.x, shown: 1640, tol: 0 },
    { what: 'Harbourside HL low cost', value: chk.hHL.lo.y, shown: 6945, tol: 0 },
    { what: 'Harbourside HL high tx', value: chk.hHL.hi.x, shown: 2570, tol: 0 },
    { what: 'Harbourside HL high cost', value: chk.hHL.hi.y, shown: 10116, tol: 0 },
    { what: 'Harbourside HL cost change', value: chk.hHL.hi.y - chk.hHL.lo.y, shown: 3171, tol: 0 },
    { what: 'Harbourside HL tx change', value: chk.hHL.hi.x - chk.hHL.lo.x, shown: 930, tol: 0 },
    { what: 'Harbourside HL variable', value: chk.hHL.b, shown: 3.41, tol: 0.005 },
    { what: 'Harbourside HL fixed', value: chk.hHL.a, shown: 1353, tol: 0.5 },
    { what: 'Harbourside regression variable', value: chk.h.b, shown: 3.09, tol: 0.005 },
    { what: 'Harbourside regression fixed', value: chk.h.a, shown: 2301, tol: 0.5 },
    { what: 'Harbourside R² (%)', value: chk.h.r2 * 100, shown: 92.7, tol: 0.05 },
    { what: 'Harbourside months', value: raw('Harbourside').length, shown: 24, tol: 0 },
    { what: 'Harbourside tx min', value: Math.min(...raw('Harbourside').map((p) => p.x)), shown: 1640, tol: 0 },
    { what: 'Harbourside tx max', value: Math.max(...raw('Harbourside').map((p) => p.x)), shown: 2570, tol: 0 },
    { what: 'Millbrook months', value: raw('Millbrook').length, shown: 24, tol: 0 },
    { what: 'Millbrook tx min', value: chk.mHL.lo.x, shown: 3379, tol: 0 },
    { what: 'Millbrook tx max', value: chk.mHL.hi.x, shown: 5010, tol: 0 },
    { what: 'Millbrook low cost', value: chk.mHL.lo.y, shown: 9036, tol: 0 },
    { what: 'Millbrook pipe month cost', value: chk.mHL.hi.y, shown: 13992, tol: 0 },
    { what: 'Millbrook HL cost change', value: chk.mHL.hi.y - chk.mHL.lo.y, shown: 4956, tol: 0 },
    { what: 'Millbrook HL tx change', value: chk.mHL.hi.x - chk.mHL.lo.x, shown: 1631, tol: 0 },
    { what: 'Millbrook HL variable', value: chk.mHL.b, shown: 3.04, tol: 0.005 },
    { what: 'Millbrook HL fixed', value: chk.mHL.a, shown: -1232, tol: 0.5 },
    { what: 'Millbrook regression variable', value: chk.m.b, shown: 2.50, tol: 0.005 },
    { what: 'Millbrook regression fixed', value: chk.m.a, shown: 215, tol: 0.5 },
    { what: 'Millbrook R² (%)', value: chk.m.r2 * 100, shown: 81.3, tol: 0.05 },
    { what: 'Pipe extra', value: 1_500, shown: 1500, tol: 0 },
    { what: 'Millbrook clean months', value: 23, shown: 23, tol: 0 },
    { what: 'Millbrook clean high tx', value: chk.mcHL.hi.x, shown: 4729, tol: 0 },
    { what: 'Millbrook clean high cost', value: chk.mcHL.hi.y, shown: 11208, tol: 0 },
    { what: 'Millbrook clean HL cost change', value: chk.mcHL.hi.y - chk.mcHL.lo.y, shown: 2172, tol: 0 },
    { what: 'Millbrook clean HL tx change', value: chk.mcHL.hi.x - chk.mcHL.lo.x, shown: 1350, tol: 0 },
    { what: 'Millbrook clean HL variable', value: chk.mcHL.b, shown: 1.61, tol: 0.005 },
    { what: 'Millbrook clean HL fixed', value: chk.mcHL.a, shown: 3600, tol: 0.5 },
    { what: 'Millbrook clean regression variable', value: chk.mc.b, shown: 1.91, tol: 0.005 },
    { what: 'Millbrook clean regression fixed', value: chk.mc.a, shown: 2429, tol: 0.5 },
    { what: 'Millbrook clean R² (%)', value: chk.mc.r2 * 100, shown: 76.1, tol: 0.05 },
    { what: 'HL slope move', value: chk.mHL.b - chk.mcHL.b, shown: 1.43, tol: 0.005 },
    { what: 'Regression slope move', value: chk.m.b - chk.mc.b, shown: 0.59, tol: 0.005 },
    { what: 'Variable incl utilities', value: chk.vH + 0.04, shown: 1.85, tol: 0.005 },
    { what: 'Extrapolation example', value: 6_000, shown: 6000, tol: 0 },
    { what: 'Sales at 26,000', value: 26_000 * 5.6, shown: 145600, tol: 0.005 },
    { what: 'Card fees', value: 0.08 * 26_000, shown: 2080, tol: 0.005 },
    { what: 'Cost of sales (functional)', value: chk.vH * 26_000 - 2_080, shown: 44969, tol: 0.005 },
    { what: 'Gross profit (functional)', value: 145_600 - (chk.vH * 26_000 - 2_080), shown: 100631, tol: 0.005 },
    { what: 'Variable costs (contribution)', value: chk.vH * 26_000, shown: 47049, tol: 0.005 },
    { what: 'Variable utilities', value: 0.04 * 26_000, shown: 1040, tol: 0.005 },
    { what: 'Contribution margin', value: 145_600 - chk.vH * 26_000 - 1_040, shown: 97511, tol: 0.005 },
    { what: 'Other fixed', value: 5_000, shown: 5000, tol: 0 },
    { what: 'Operating income', value: 145_600 - chk.vH * 26_000 - 3_940 - chk.barista26 - 5_000 - 24_000, shown: 4526.20, tol: 0.005 },
    { what: 'CM a transaction', value: 5.6 - chk.vH - 0.04, shown: 3.75, tol: 0.005 },
    { what: 'CM ratio (%)', value: (5.6 - chk.vH - 0.04) / 5.6 * 100, shown: 67.0, tol: 0.05 },
    { what: '+10% transactions', value: Math.round(26_000 * 1.1), shown: 28600, tol: 0 },
    { what: '+15% transactions', value: Math.round(26_000 * 1.15), shown: 29900, tol: 0 },
    { what: 'OI at +10%', value: 4_526.2 + 2_600 * (5.6 - chk.vH - 0.04), shown: 14277.30, tol: 0.005 },
    { what: 'OI at +15%', value: 4_526.2 + 3_900 * (5.6 - chk.vH - 0.04) - 504 * 20.2, shown: 8972.05, tol: 0.006 },
    { what: 'OI fall from +10% to +15%', value: 504 * 20.2 - 1_300 * (5.6 - chk.vH - 0.04), shown: 5305.25, tol: 0.005 },
    { what: 'Transactions from +10% to +15%', value: 29_900 - 28_600, shown: 1300, tol: 0 },
    { what: 'Contribution of those transactions', value: 1_300 * (5.6 - chk.vH - 0.04), shown: 4875.55, tol: 0.005 },
    { what: 'Extra tx at +10%', value: 2_600, shown: 2600, tol: 0 },
    { what: 'Extra tx at +15%', value: 3_900, shown: 3900, tol: 0 },
    { what: 'Regression prediction Harbourside a month at budget', value: chk.h.a + chk.h.b * 26_000 / 12, shown: 9000, tol: 0.5 },
    { what: 'Transactions a month at budget', value: 26_000 / 12, shown: 2167, tol: 0.5 },
    { what: 'Budget non-rent costs a month', value: (145_600 - (145_600 - chk.vH * 26_000 - 3_940 - chk.barista26 - 5_000 - 24_000) - 24_000) / 12, shown: 9756, tol: 0.5 },
    { what: 'Millbrook band bottom', value: 4 * 10_000 + 1, shown: 40001, tol: 0 },
    { what: 'Millbrook band top', value: 5 * 10_000, shown: 50000, tol: 0 },
    { what: 'Millbrook CM a transaction', value: 3.5 - ((35 * 680 + 0.62 * 22_050) / 49_000 + 0.26 + 0.17 + 0.05) - 0.025, shown: 2.23, tol: 0.005 },
  ],
};
