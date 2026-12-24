// managerial.js — the F12 Managerial Accounting and Control engine: cost behaviour (high-low, regression, mixed and step
// costs), cost–volume–profit analysis (contribution margins, break-even, target volume, margin of safety, operating
// leverage, multi-product break-even, cost-indifference points), product costing (predetermined overhead rates, job
// costs, under- and over-applied overhead and its disposal, absorption against variable costing), process costing
// (equivalent units by the weighted-average and FIFO methods with normal and abnormal losses, chained departments),
// activity-based costing (rates by pool, traditional allocation, time-driven ABC, the cost hierarchy, customer
// profitability and the whale curve), relevant costs (make or buy, special orders, dropping a line, a scarce resource,
// sell or process further), budgets (sales, production, materials purchases, labour, overhead, collections and
// disbursements; the cash budget is core/corpfin.js's), variances (flexible budgets, the flexible-budget and
// sales-volume variances, sales price, mix and quantity, market size and share, materials price and usage, mix and
// yield, labour rate and efficiency, variable overhead spending and efficiency, fixed overhead spending and volume,
// standard cost cards), performance measurement (segment margins, ROI, residual income, EVA, transfer-price ranges and
// divisional profits, the ROI-versus-RI acceptance test) and the balanced scorecard.
// Pure functions, no DOM. Least squares and the mean stay in core/stats.js; the cash budget (borrowing to a minimum
// balance on a line of credit) in core/corpfin.js. They are imported, not rewritten.
//
// Conventions (stated in the lessons):
// - money is in dollars as plain numbers; quantities are in whatever unit the caller names (kg, hours, units,
//   transactions); costs are positive numbers;
// - VARIANCES ARE SIGNED SO THAT POSITIVE = UNFAVOURABLE (adverse): a cost variance is actual − standard (or flexible),
//   a revenue or profit variance is budget − actual. Every variance function also returns `labels` with 'U'
//   (unfavourable), 'F' (favourable) or '' (exactly zero) for each variance it reports;
// - under- or over-applied overhead follows the same sign: actual − applied, positive = under-applied (it adds cost);
// - periods (months or quarters) are arrays indexed from 0; an `opening` balance belongs to period 0;
// - per-unit rates (variable cost per unit, overhead per hour) are per the unit the caller uses for activity;
// - process costing: units are physical units of the department's output measure; the normal loss is absorbed by the
//   good output (it receives no equivalent units); an abnormal loss is costed like good units at the stage it is found
//   (`lossCompletion`, default 1 = at the end of the process) and written off; transferred-in cost is always 100%
//   complete;
// - FIFO process costing: opening work in process is finished first and keeps its own cost; the period's costs are
//   spread over the work done this period.
// Tested in tests/managerial.test.mjs against an independent Python implementation (tests/make_fixtures_managerial.py)
// and against identities that must hold.
import { ols, mean } from './stats.js?v=52';
import { cashBudget } from './corpfin.js?v=52';

export { cashBudget, ols, mean };

const sum = (a) => a.reduce((s, x) => s + x, 0);
const EPS = 1e-9;
/** 'U' for an unfavourable (positive) variance, 'F' for a favourable (negative) one, '' for zero. */
export const fu = (v) => (v > EPS ? 'U' : v < -EPS ? 'F' : '');
const labelsOf = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, fu(v)]));
const arr = (x, n) => (Array.isArray(x) ? x : Array.from({ length: n }, () => x));

// ================================================================ cost behaviour
/**
 * The high-low method: the line through the points with the lowest and the highest activity (x). If several points
 * share the lowest (or highest) x, the first one is used.
 *   points [{ x, y }] → { variable (slope), fixed (intercept), low, high }
 */
export function highLow(points) {
  let low = points[0], high = points[0];
  for (const p of points) { if (p.x < low.x) low = p; if (p.x > high.x) high = p; }
  const variable = (high.y - low.y) / (high.x - low.x);
  return { variable, fixed: high.y - variable * high.x, low, high };
}
/**
 * Least-squares cost estimation (core/stats.js ols): y = fixed + variable × x.
 *   points [{ x, y }] → { variable, fixed, r2, se: { fixed, variable }, t: { fixed, variable }, sigma (standard error of
 *   the estimate), n, predict(x) }
 */
export function costRegression(points) {
  const x = points.map((p) => p.x), y = points.map((p) => p.y);
  const m = ols([x], y);
  if (m.error) return { error: m.error };
  const [a, b] = m.coefs;
  return {
    variable: b.estimate, fixed: a.estimate, r2: m.r2, adjR2: m.adjR2, se: { fixed: a.se, variable: b.se }, t: { fixed: a.t, variable: b.t },
    p: { fixed: a.p, variable: b.p }, sigma: m.sigma, n: m.n, predict: (v) => a.estimate + b.estimate * v,
  };
}
/** A mixed cost: x ↦ fixed + variable × x. */
export const mixedCost = ({ fixed = 0, variable = 0 }) => (x) => fixed + variable * x;
/** A step cost: costPerStep for every block of `step` units of activity or part of one (x = 0 → `minSteps` steps). */
export const stepCost = ({ step, costPerStep, minSteps = 0 }) => (x) => Math.max(minSteps, Math.ceil(x / step - 1e-12)) * costPerStep;

// ================================================================ cost–volume–profit
/** Contribution margin per unit and the contribution margin ratio. */
export const contribution = ({ price, variable }) => ({ cm: price - variable, cmRatio: (price - variable) / price });
/** Break-even volume in units: fixed ÷ (price − variable). */
export const breakEvenUnits = ({ fixed, price, variable }) => fixed / (price - variable);
/** Break-even revenue: fixed ÷ CM ratio. */
export const breakEvenRevenue = ({ fixed, cmRatio }) => fixed / cmRatio;
/**
 * The volume that earns a target profit. With a tax rate t, the target is AFTER tax and is grossed up: pre-tax target =
 * target ÷ (1 − t). → { units, revenue, pretax }
 */
export function targetVolume({ fixed, price, variable, targetProfit = 0, taxRate = 0 }) {
  const pretax = targetProfit / (1 - taxRate);
  const units = (fixed + pretax) / (price - variable);
  return { units, revenue: units * price, pretax };
}
/**
 * Margin of safety: how far sales can fall before the business makes a loss. `sales` and `breakEven` in the same unit
 * (units or dollars); with `price`, the unit margin is also given in dollars. → { units, value, ratio }
 */
export function marginOfSafety({ sales, breakEven, price }) {
  const units = sales - breakEven;
  return { units, value: price != null ? units * price : units, ratio: units / sales };
}
/** Degree of operating leverage: contribution ÷ operating income (the % change in income for a 1% change in sales). */
export const operatingLeverage = ({ contribution: cm, operatingIncome }) => cm / operatingIncome;
/**
 * Multi-product break-even at a constant sales mix (`mix`: each product's share of units, any scale). The weighted-
 * average contribution per unit = Σ mix × CM ÷ Σ mix.
 *   products [{ name, price, variable, mix }], fixed → { weightedCm, weightedCmRatio, units, revenue, byProduct }
 */
export function multiProductBreakEven({ products, fixed }) {
  const M = sum(products.map((p) => p.mix));
  const weightedCm = sum(products.map((p) => p.mix * (p.price - p.variable))) / M;
  const weightedPrice = sum(products.map((p) => p.mix * p.price)) / M;
  const units = fixed / weightedCm;
  const byProduct = products.map((p) => ({ name: p.name, units: units * p.mix / M, revenue: units * p.mix / M * p.price, contribution: units * p.mix / M * (p.price - p.variable) }));
  return { weightedCm, weightedPrice, weightedCmRatio: weightedCm / weightedPrice, units, revenue: sum(byProduct.map((b) => b.revenue)), byProduct };
}
/**
 * The volume at which two cost structures cost the same: a.fixed + a.variable × x = b.fixed + b.variable × x. Above it
 * the option with the lower variable cost is cheaper. → { volume, cost, cheaperAbove: 'a' | 'b' }
 */
export function indifferencePoint({ a, b }) {
  const volume = (a.fixed - b.fixed) / (b.variable - a.variable);
  return { volume, cost: a.fixed + a.variable * volume, cheaperAbove: a.variable < b.variable ? 'a' : 'b' };
}
/** Operating profit at a volume: volume × (price − variable) − fixed (or volume × cm − fixed). */
export const profitAt = (volume, { price, variable, cm, fixed = 0 }) => volume * (cm ?? price - variable) - fixed;

// ================================================================ job-order costing and overhead
/** Predetermined overhead rate: budgeted overhead ÷ budgeted allocation base (hours, kg, …). */
export const predeterminedRate = ({ budgetOverhead, budgetBase }) => budgetOverhead / budgetBase;
/**
 * A job's cost: direct materials + direct labour (hours × rate) + overhead applied (rate × base; the base defaults to
 * the labour hours) + other direct costs. → { materials, labour, overhead, other, prime, total }
 */
export function jobCost({ materials = 0, labourHours = 0, labourRate = 0, rate = 0, base, other = 0 }) {
  const labour = labourHours * labourRate, overhead = rate * (base ?? labourHours);
  return { materials, labour, overhead, other, prime: materials + labour + other, total: materials + labour + overhead + other };
}
/** Under- or over-applied overhead: actual − applied; positive = under-applied (costs were under-charged to jobs). */
export function underOverApplied({ actual, applied }) {
  const amount = actual - applied;
  return { amount, under: amount > EPS, status: amount > EPS ? 'under-applied' : amount < -EPS ? 'over-applied' : 'exactly applied', label: fu(amount) };
}
/**
 * Dispose of under- (positive) or over-applied (negative) overhead: 'cogs' puts it all in cost of goods sold (or of
 * services); 'prorate' spreads it over work in process, finished goods and cost of goods sold in proportion to the
 * balances given (pass the overhead applied in each, or their total balances: the caller chooses the basis).
 *   → { adjustments: { wip, fg, cogs }, adjusted: { wip, fg, cogs } }
 */
export function disposeUnderOver({ amount, balances, method = 'cogs' }) {
  const b = { wip: 0, fg: 0, cogs: 0, ...balances };
  const total = b.wip + b.fg + b.cogs;
  const adj = method === 'prorate'
    ? { wip: amount * b.wip / total, fg: amount * b.fg / total, cogs: amount * b.cogs / total }
    : { wip: 0, fg: 0, cogs: amount };
  return { adjustments: adj, adjusted: { wip: b.wip + adj.wip, fg: b.fg + adj.fg, cogs: b.cogs + adj.cogs }, method };
}
/**
 * Absorption against variable (marginal) costing for one period, FIFO for finished goods.
 *   units { produced, sold, opening = 0 }, price, variable (variable manufacturing cost per unit), fixedManufacturing
 *   (the period's fixed production overhead), fixedSelling, variableSelling (per unit sold);
 *   rate: fixed overhead absorbed per unit (default fixedManufacturing ÷ denominator; denominator defaults to the units
 *   produced); openingRate: the fixed overhead per unit in opening stock (default `rate`).
 * Under absorption costing the fixed overhead not absorbed (fixedManufacturing − rate × produced, the volume variance)
 * is charged to cost of sales in the period. The two incomes differ by the fixed overhead carried in closing stock less
 * that released from opening stock: (closing × rate − opening × openingRate) when opening stock is sold first.
 */
export function absorptionVsVariable({ units, price, variable, fixedManufacturing, fixedSelling = 0, variableSelling = 0, rate, denominator, openingRate }) {
  const { produced, sold, opening = 0 } = units;
  const r = rate ?? fixedManufacturing / (denominator ?? produced);
  const r0 = openingRate ?? r;
  const closing = opening + produced - sold;
  const fromOpening = Math.min(sold, opening), fromCurrent = sold - fromOpening;
  const revenue = sold * price;
  const volumeVariance = fixedManufacturing - r * produced;          // positive = under-absorbed (unfavourable)
  const fixedInCogs = fromOpening * r0 + fromCurrent * r;
  const absCogs = sold * variable + fixedInCogs + volumeVariance;
  const absorption = { revenue, cogs: absCogs, volumeVariance, grossProfit: revenue - absCogs, sellingAndAdmin: variableSelling * sold + fixedSelling };
  absorption.operatingIncome = absorption.grossProfit - absorption.sellingAndAdmin;
  const varCost = sold * (variable + variableSelling);
  const variableCosting = { revenue, variableCosts: varCost, contribution: revenue - varCost, fixed: fixedManufacturing + fixedSelling };
  variableCosting.operatingIncome = variableCosting.contribution - variableCosting.fixed;
  const fixedInClosing = (opening - fromOpening) * r0 + (produced - fromCurrent) * r;
  const fixedInOpening = opening * r0;
  return {
    rate: r, units: { opening, produced, sold, closing },
    absorption, variable: variableCosting,
    reconciliation: { fixedInClosing, fixedInOpening, change: fixedInClosing - fixedInOpening, difference: absorption.operatingIncome - variableCosting.operatingIncome },
  };
}

// ================================================================ process costing
const ELEMENTS = ['transferredIn', 'materials', 'conversion'];
const completionOf = (c, e) => (e === 'transferredIn' ? 1 : typeof c === 'number' ? c : (c?.[e] ?? 1));
/**
 * Equivalent units and the cost of production report for one department and one period.
 *   opening { units, completion (a number or { materials, conversion }), costs { transferredIn, materials, conversion } }
 *   started (units started or received this period; `transferredIn` is an alias), closing { units, completion },
 *   normalLoss, abnormalLoss (units), lossCompletion (where losses are found: a number or by element, default 1),
 *   method 'weighted' | 'fifo', costs { transferredIn, materials, conversion } (added this period; the keys present
 *   are the cost elements).
 * Units: completed (transferred out) = opening + started − closing − normal loss − abnormal loss.
 * → { physical, eu, costPerEu, costPerUnit, transferredOut, closingWip, abnormalLossCost, costToAccountFor, byElement }
 */
export function equivalentUnits({ opening = {}, started, transferredIn, closing = {}, normalLoss = 0, abnormalLoss = 0, lossCompletion = 1, method = 'weighted', costs }) {
  const o = { units: 0, completion: 0, costs: {}, ...opening };
  const c = { units: 0, completion: 0, ...closing };
  const s = started ?? transferredIn ?? 0;
  const completed = o.units + s - c.units - normalLoss - abnormalLoss;
  const els = ELEMENTS.filter((e) => e in costs || (o.costs && e in o.costs));
  const eu = {}, costPerEu = {}, byElement = {};
  for (const e of els) {
    const oc = completionOf(o.completion, e), cc = completionOf(c.completion, e), lc = completionOf(lossCompletion, e);
    const added = costs[e] ?? 0, open = o.costs?.[e] ?? 0;
    if (method === 'fifo') {
      eu[e] = o.units * (1 - oc) + (completed - o.units) + c.units * cc + abnormalLoss * lc;
      costPerEu[e] = eu[e] ? added / eu[e] : 0;
    } else {
      eu[e] = completed + c.units * cc + abnormalLoss * lc;
      costPerEu[e] = eu[e] ? (open + added) / eu[e] : 0;
    }
    byElement[e] = { opening: open, added, completionOpening: oc, completionClosing: cc, closingWip: c.units * cc * costPerEu[e], abnormal: abnormalLoss * lc * costPerEu[e] };
  }
  const costPerUnit = sum(els.map((e) => costPerEu[e]));
  const openingCost = sum(els.map((e) => o.costs?.[e] ?? 0));
  const costToAccountFor = openingCost + sum(els.map((e) => costs[e] ?? 0));
  const closingWip = sum(els.map((e) => byElement[e].closingWip));
  const abnormalLossCost = sum(els.map((e) => byElement[e].abnormal));
  let transferredOut, completedFromOpening = 0;
  if (method === 'fifo') {
    completedFromOpening = openingCost + sum(els.map((e) => o.units * (1 - byElement[e].completionOpening) * costPerEu[e]));
    transferredOut = completedFromOpening + (completed - o.units) * costPerUnit;
  } else transferredOut = completed * costPerUnit;
  return {
    method, physical: { opening: o.units, started: s, completed, startedAndCompleted: completed - (method === 'fifo' ? o.units : 0), closing: c.units, normalLoss, abnormalLoss },
    eu, costPerEu, costPerUnit, transferredOut, completedFromOpening, closingWip, abnormalLossCost, costToAccountFor, byElement,
    check: costToAccountFor - transferredOut - closingWip - abnormalLossCost,
  };
}
/**
 * Departments in sequence (for example Roasting → Packing): each later department receives the previous one's cost of
 * goods transferred out as its transferred-in cost, and by default its completed units as the units started (give
 * `started` to override, for example when the unit of measure changes). → { departments: [reports], finished }
 */
export function processCostReport(departments) {
  const out = [];
  departments.forEach((d, i) => {
    const prev = out[i - 1];
    const spec = { ...d, costs: { ...d.costs } };
    if (prev) { spec.costs.transferredIn = prev.transferredOut; if (spec.started == null && spec.transferredIn == null) spec.started = prev.physical.completed; }
    out.push({ name: d.name, ...equivalentUnits(spec) });
  });
  return { departments: out, finished: out.at(-1).transferredOut };
}

// ================================================================ activity-based costing
/** The cost hierarchy (data, not logic): what each level's costs vary with. */
export const COST_HIERARCHY = [
  { level: 'unit', label: 'Unit-level', varies: 'with every unit (kg) made: green coffee, bags, machine running time' },
  { level: 'batch', label: 'Batch-level', varies: 'with the number of batches: roaster set-ups, profiles, cupping each batch' },
  { level: 'product', label: 'Product-sustaining', varies: 'with the number of products: sourcing an origin, recipes, labels, listings' },
  { level: 'customer', label: 'Customer-sustaining', varies: 'with customers or orders: order handling, deliveries, account management' },
  { level: 'facility', label: 'Facility-sustaining', varies: 'with none of these: rent, insurance, the head roaster’s supervision of the site' },
];
export const costHierarchy = COST_HIERARCHY;
/**
 * Activity-based costing. Each pool's rate = its cost ÷ its driver quantity (the total of the products' usage, or the
 * pool's `quantity` if given, for example practical capacity, in which case some cost may stay unassigned).
 *   pools [{ name, cost, driver, quantity?, level? }], usage { product: { driver: qty } }
 *   → { rates, byPool, byProduct: { product: { [pool]: cost, total } }, assigned, unassigned, total }
 */
export function abc({ pools, usage }) {
  const products = Object.keys(usage);
  const rates = {}, byPool = {}, byProduct = Object.fromEntries(products.map((p) => [p, { total: 0 }]));
  for (const pool of pools) {
    const used = sum(products.map((p) => usage[p][pool.driver] ?? 0));
    const q = pool.quantity ?? used;
    const rate = pool.cost / q;
    rates[pool.name] = rate;
    for (const p of products) { const c = rate * (usage[p][pool.driver] ?? 0); byProduct[p][pool.name] = c; byProduct[p].total += c; }
    byPool[pool.name] = { cost: pool.cost, driver: pool.driver, quantity: q, used, rate, assigned: rate * used, unassigned: pool.cost - rate * used, level: pool.level };
  }
  const assigned = sum(Object.values(byPool).map((b) => b.assigned));
  const total = sum(pools.map((p) => p.cost));
  return { rates, byPool, byProduct, assigned, unassigned: total - assigned, total };
}
/**
 * Traditional allocation on one volume base: rate = overhead ÷ Σ base; each product gets rate × its base.
 *   usage { product: qty } or { product: { [base]: qty } } → { rate, byProduct, total }
 */
export function traditionalAllocation({ overhead, base, usage }) {
  const q = Object.fromEntries(Object.entries(usage).map(([p, u]) => [p, typeof u === 'number' ? u : u[base]]));
  const rate = overhead / sum(Object.values(q));
  return { rate, byProduct: Object.fromEntries(Object.entries(q).map(([p, v]) => [p, rate * v])), total: overhead };
}
/**
 * Time-driven ABC (Kaplan and Anderson): cost per minute of practical capacity = capacityCost ÷ practicalMinutes; each
 * activity's rate = its minutes per event × cost per minute; what is not used is the cost of unused capacity.
 *   activities [{ name, minutesPerEvent }], events { activity: count } or { product: { activity: count } }
 *   → { costPerMinute, rates, usedMinutes, unusedMinutes, assigned, unusedCost, byActivity, byProduct? }
 */
export function timeDrivenAbc({ capacityCost, practicalMinutes, activities, events }) {
  const cpm = capacityCost / practicalMinutes;
  const rates = Object.fromEntries(activities.map((a) => [a.name, a.minutesPerEvent * cpm]));
  const nested = Object.values(events).some((v) => typeof v === 'object');
  const totals = {};
  const objects = nested ? events : { all: events };
  const byProduct = {};
  for (const [p, ev] of Object.entries(objects)) {
    byProduct[p] = { minutes: 0, cost: 0 };
    for (const a of activities) {
      const n = ev[a.name] ?? 0;
      totals[a.name] = (totals[a.name] ?? 0) + n;
      byProduct[p].minutes += n * a.minutesPerEvent; byProduct[p].cost += n * rates[a.name];
    }
  }
  const byActivity = Object.fromEntries(activities.map((a) => [a.name, { events: totals[a.name] ?? 0, minutes: (totals[a.name] ?? 0) * a.minutesPerEvent, rate: rates[a.name], cost: (totals[a.name] ?? 0) * rates[a.name] }]));
  const usedMinutes = sum(Object.values(byActivity).map((b) => b.minutes));
  const assigned = usedMinutes * cpm;
  return { costPerMinute: cpm, rates, usedMinutes, unusedMinutes: practicalMinutes - usedMinutes, assigned, unusedCost: capacityCost - assigned, utilisation: usedMinutes / practicalMinutes, byActivity, ...(nested ? { byProduct } : {}) };
}
/**
 * Customer profitability sorted from the most to the least profitable, with cumulative profit (the "whale curve").
 *   customers [{ name, profit } | { name, revenue, costs }] → { rows: [{ name, profit, cumulative, cumulativeShare }],
 *   total, peak, peakShare (the peak of the curve as a share of total profit), losers }
 */
export function customerProfitability(customers) {
  const rows = customers.map((c) => ({ ...c, profit: c.profit ?? c.revenue - c.costs })).sort((a, b) => b.profit - a.profit);
  const total = sum(rows.map((r) => r.profit));
  let cum = 0;
  rows.forEach((r, i) => { cum += r.profit; r.cumulative = cum; r.cumulativeShare = cum / total; r.rank = i + 1; r.customerShare = (i + 1) / rows.length; });
  const peak = Math.max(...rows.map((r) => r.cumulative));
  return { rows, total, peak, peakShare: peak / total, losers: rows.filter((r) => r.profit < 0).map((r) => r.name), lossTotal: sum(rows.filter((r) => r.profit < 0).map((r) => r.profit)) };
}

// ================================================================ relevant costs for decisions
/**
 * Make or buy. Relevant cost of making = units × variable + avoidable fixed + opportunity cost (the contribution the
 * capacity would earn otherwise); of buying = units × buy price. → { make, buy, advantage (buy − make; positive: make),
 * decision, maxBuyPrice (the price at which the two are equal) }
 */
export function makeOrBuy({ make, buyPrice, units, opportunityCost = 0 }) {
  const m = units * make.variable + (make.avoidableFixed ?? 0) + opportunityCost, b = units * buyPrice;
  return { make: m, buy: b, advantage: b - m, decision: b - m >= 0 ? 'make' : 'buy', maxBuyPrice: m / units };
}
/**
 * A one-off special order. Gain = units × (price − variable) − incremental fixed − displaced contribution (regular
 * sales lost when capacity is short). → { revenue, incrementalCost, displaced, gain, accept, minimumPrice }
 */
export function specialOrder({ units, price, variable, incrementalFixed = 0, displacedContribution = 0 }) {
  const revenue = units * price, incrementalCost = units * variable + incrementalFixed;
  const gain = revenue - incrementalCost - displacedContribution;
  return { revenue, incrementalCost, displaced: displacedContribution, gain, accept: gain > 0, minimumPrice: variable + (incrementalFixed + displacedContribution) / units };
}
/**
 * Keep or drop a product line or segment. Change in operating income if dropped = − its contribution + the fixed costs
 * that would be avoided − the contribution other lines would lose (`effectOnOthers`, positive). → { change, drop }
 */
export function dropLine({ contribution: cm, avoidableFixed = 0, effectOnOthers = 0 }) {
  const change = -cm + avoidableFixed - effectOnOthers;
  return { change, drop: change > 0, lostContribution: cm + effectOnOthers, savedFixed: avoidableFixed };
}
/**
 * One scarce resource: rank products by contribution per unit of the resource and fill demand greedily (minimums
 * first). With two or more binding constraints a greedy ranking can fail: that needs linear programming.
 *   products [{ name, cm, use (resource per unit), maxDemand, minimum? }], capacity
 *   → { ranking, plan: [{ name, units, used, contribution, cmPerResource }], used, unused, contribution }
 */
export function constrainedMix({ products, capacity }) {
  const ranked = products.map((p) => ({ ...p, cmPerResource: p.cm / p.use })).sort((a, b) => b.cmPerResource - a.cmPerResource);
  let left = capacity;
  const units = Object.fromEntries(ranked.map((p) => [p.name, 0]));
  for (const p of ranked) { const u = Math.min(p.minimum ?? 0, left / p.use); units[p.name] += u; left -= u * p.use; }
  for (const p of ranked) { const u = Math.min(p.maxDemand - units[p.name], left / p.use); if (u > 0) { units[p.name] += u; left -= u * p.use; } }
  const plan = ranked.map((p) => ({ name: p.name, units: units[p.name], used: units[p.name] * p.use, contribution: units[p.name] * p.cm, cmPerResource: p.cmPerResource }));
  return { ranking: ranked.map((p) => p.name), plan, used: capacity - left, unused: left, contribution: sum(plan.map((p) => p.contribution)) };
}
/** Sell at the split-off point or process further: incremental = further value − split-off value − further cost. */
export function sellOrProcess({ splitOffValue, furtherValue, furtherCost }) {
  const incremental = furtherValue - splitOffValue - furtherCost;
  return { incremental, processFurther: incremental > 0 };
}

// ================================================================ budgets
/**
 * Sales budget by period: units × price. Either { units: [...], price (number or array) } or { products: [{ name,
 * units: [...], price }] }. → { revenue: [...], total, byProduct? }
 */
export function salesBudget({ units, price, products }) {
  if (products) {
    const byProduct = products.map((p) => { const pr = arr(p.price, p.units.length); const rev = p.units.map((u, t) => u * pr[t]); return { name: p.name, units: p.units, revenue: rev, total: sum(rev) }; });
    const n = products[0].units.length;
    const revenue = Array.from({ length: n }, (_, t) => sum(byProduct.map((b) => b.revenue[t])));
    return { revenue, total: sum(revenue), units: Array.from({ length: n }, (_, t) => sum(products.map((p) => p.units[t]))), byProduct };
  }
  const pr = arr(price, units.length), revenue = units.map((u, t) => u * pr[t]);
  return { units, revenue, total: sum(revenue) };
}
/** Closing stock by period from an array, or from a policy { ratio, next }: ratio × the next period's figure (the
 *  last period uses `next`, the first period of the following year). */
function closingFrom(policy, flow) {
  if (Array.isArray(policy)) return policy;
  const { ratio, next } = policy;
  return flow.map((_, t) => ratio * (t + 1 < flow.length ? flow[t + 1] : next));
}
/**
 * Production budget: production = sales + closing finished stock − opening finished stock (opening of period t =
 * closing of t − 1). closingFinished: an array, or { ratio, next } (ratio × next period's sales).
 *   → { sales, opening, closing, production, total }
 */
export function productionBudget({ sales, closingFinished, openingFinished = 0 }) {
  const closing = closingFrom(closingFinished, sales);
  const opening = sales.map((_, t) => (t ? closing[t - 1] : openingFinished));
  const production = sales.map((s, t) => s + closing[t] - opening[t]);
  return { sales, opening, closing, production, total: sum(production) };
}
/**
 * Direct materials purchases: needed = production × usage per unit of output (or ÷ `yield`, the output per unit of
 * input); purchases = needed + closing stock − opening stock; cost = purchases × price (number or array).
 * closingRaw: an array, or { ratio, next } (ratio × next period's needs; `next` is the following year's first-period
 * NEED, not its production).
 *   → { needed, opening, closing, purchases, cost, total, totalQuantity }
 */
export function materialsPurchases({ production, usagePerUnit, yield: y, closingRaw, openingRaw = 0, price = 0 }) {
  const u = usagePerUnit ?? 1 / y;
  const needed = production.map((p) => p * u);
  const closing = closingFrom(closingRaw, needed);
  const opening = needed.map((_, t) => (t ? closing[t - 1] : openingRaw));
  const purchases = needed.map((n, t) => n + closing[t] - opening[t]);
  const pr = arr(price, purchases.length);
  const cost = purchases.map((q, t) => q * pr[t]);
  return { usagePerUnit: u, needed, opening, closing, purchases, cost, total: sum(cost), totalQuantity: sum(purchases) };
}
/** Direct labour budget: hours = production × hours per unit; cost = hours × rate. → { hours, cost, totalHours, total } */
export function labourBudget({ production, hoursPerUnit, rate }) {
  const hours = production.map((p) => p * hoursPerUnit), cost = hours.map((h) => h * rate);
  return { hours, cost, totalHours: sum(hours), total: sum(cost) };
}
/**
 * Overhead budget: variable = base (hours or units) × variable rate; fixed (a number a period or an array); the cash
 * paid excludes non-cash items such as depreciation (`nonCash`, a number a period or an array).
 *   → { variable, fixed, total, nonCash, cash, totals }
 */
export function overheadBudget({ base, variableRate = 0, fixed = 0, nonCash = 0 }) {
  const n = base.length, F = arr(fixed, n), NC = arr(nonCash, n);
  const variable = base.map((b) => b * variableRate), total = variable.map((v, t) => v + F[t]), cash = total.map((x, t) => x - NC[t]);
  return { variable, fixed: F, total, nonCash: NC, cash, totals: { variable: sum(variable), fixed: sum(F), total: sum(total), cash: sum(cash) } };
}
/** Money arriving (or leaving) in later periods: pattern[k] of each period's amount moves k periods later; `opening`
 *  lists what earlier periods' balances bring into periods 0, 1, …; what the pattern never moves (1 − Σ pattern) is
 *  lost (bad debts). */
function lagged(amounts, pattern, opening = []) {
  const n = amounts.length;
  const flows = amounts.map((_, t) => (opening[t] ?? 0) + sum(pattern.map((p, k) => (t - k >= 0 ? p * amounts[t - k] : 0))));
  // the balance still to come at the end: amounts whose later instalments fall after the last period, and opening tails
  const outstanding = sum(amounts.map((a, t) => sum(pattern.map((p, k) => (t + k >= n ? p * a : 0))))) + sum(opening.slice(n));
  const lost = sum(amounts) * (1 - sum(pattern));
  return { flows, outstanding, lost };
}
/**
 * Cash collections from credit sales: pattern [share collected in the period of sale, in the next period, …]; opening
 * [collections in periods 0, 1, … of the receivables at the start]. → { receipts, total, closingReceivables, badDebts }
 */
export function collections({ sales, pattern, opening = [] }) {
  const { flows, outstanding, lost } = lagged(sales, pattern, opening);
  return { receipts: flows, total: sum(flows), closingReceivables: outstanding, badDebts: lost };
}
/** Cash disbursements for purchases on credit: as `collections`. → { payments, total, closingPayables } */
export function disbursements({ purchases, pattern, opening = [] }) {
  const { flows, outstanding } = lagged(purchases, pattern, opening);
  return { payments: flows, total: sum(flows), closingPayables: outstanding };
}

// ================================================================ flexible budgets and variances
/**
 * A budget flexed to an activity level: each line is fixed + variable × activity (step costs: give `step` and
 * `costPerStep` instead; see stepCost). static { activity, lines: [{ name, kind: 'revenue' | 'cost', fixed, variable,
 * step, costPerStep }] }. → { activity, lines: [{ name, kind, amount }], revenue, costs, operatingIncome, static }
 */
export function flexibleBudget({ static: S, actualActivity }) {
  const at = (x) => {
    const lines = S.lines.map((l) => ({ name: l.name, kind: l.kind ?? 'cost', amount: l.step ? stepCost({ step: l.step, costPerStep: l.costPerStep, minSteps: l.minSteps })(x) + (l.fixed ?? 0) : (l.fixed ?? 0) + (l.variable ?? 0) * x }));
    const revenue = sum(lines.filter((l) => l.kind === 'revenue').map((l) => l.amount)), costs = sum(lines.filter((l) => l.kind !== 'revenue').map((l) => l.amount));
    return { activity: x, lines, revenue, costs, operatingIncome: revenue - costs };
  };
  return { ...at(actualActivity ?? S.activity), static: at(S.activity) };
}
const asLines = (x, kinds = {}) => {
  if (x?.lines) return Object.fromEntries(x.lines.map((l) => [l.name, { amount: l.amount, kind: l.kind ?? kinds[l.name] ?? 'cost' }]));
  return Object.fromEntries(Object.entries(x).map(([k, v]) => [k, { amount: v, kind: kinds[k] ?? 'cost' }]));
};
/**
 * The level-2 variance report: for each line, the flexible-budget variance (actual against the budget flexed to actual
 * activity) and the sales-volume variance (flexible against static). Revenue and income lines: variance = budget −
 * actual; cost lines: actual − budget (positive = unfavourable either way). Static − actual operating income =
 * flexible-budget variance + sales-volume variance.
 *   actual, flexible, static: { lines: [{ name, kind, amount }] } (as flexibleBudget returns) or { name: amount }.
 *   → { rows: [{ name, kind, actual, flexible, static, flexibleVariance, volumeVariance, total, labels }], income }
 */
export function budgetVarianceReport({ actual, flexible, static: S }) {
  const st = asLines(S), kinds = Object.fromEntries(Object.entries(st).map(([k, v]) => [k, v.kind]));
  const fl = asLines(flexible, kinds), ac = asLines(actual, kinds);
  const sign = (kind) => (kind === 'revenue' ? -1 : 1);
  const rows = Object.keys(st).map((name) => {
    const kind = st[name].kind, s = sign(kind);
    const a = ac[name]?.amount ?? 0, f = fl[name]?.amount ?? 0, b = st[name].amount;
    const flexibleVariance = s * (a - f), volumeVariance = s * (f - b);
    return { name, kind, actual: a, flexible: f, static: b, flexibleVariance, volumeVariance, total: flexibleVariance + volumeVariance, labels: labelsOf({ flexibleVariance, volumeVariance, total: flexibleVariance + volumeVariance }) };
  });
  const inc = (get) => sum(rows.map((r) => (r.kind === 'revenue' ? 1 : -1) * get(r)));
  const income = { actual: inc((r) => r.actual), flexible: inc((r) => r.flexible), static: inc((r) => r.static) };
  income.flexibleVariance = income.flexible - income.actual; income.volumeVariance = income.static - income.flexible; income.total = income.static - income.actual;
  income.labels = labelsOf({ flexibleVariance: income.flexibleVariance, volumeVariance: income.volumeVariance, total: income.total });
  return { rows, income };
}
/**
 * Sales variances across products (contribution-margin basis). For each product: price variance = (budget price −
 * actual price) × actual units; sales-volume variance = (budget units − actual units) × budget CM per unit, split into
 * mix = (budget mix − actual mix) × actual total units × budget CM, and quantity = (budget total − actual total units)
 * × budget mix × budget CM. Positive = unfavourable; mix + quantity = volume.
 *   budget [{ name, price, units, cm }], actual [{ name, price, units }]
 *   → { byProduct, price, volume, mix, quantity, labels, budgetCmPerUnit (weighted), actualUnits, budgetUnits }
 */
export function salesVariances({ budget, actual }) {
  const BQ = sum(budget.map((b) => b.units)), AQ = sum(actual.map((a) => a.units));
  const byProduct = budget.map((b) => {
    const a = actual.find((x) => x.name === b.name) ?? { units: 0, price: b.price };
    const bm = b.units / BQ, am = a.units / AQ;
    const price = (b.price - a.price) * a.units, volume = (b.units - a.units) * b.cm;
    const mix = (bm - am) * AQ * b.cm, quantity = (BQ - AQ) * bm * b.cm;
    return { name: b.name, budgetMix: bm, actualMix: am, price, volume, mix, quantity, labels: labelsOf({ price, volume, mix, quantity }) };
  });
  const tot = (k) => sum(byProduct.map((p) => p[k]));
  const T = { price: tot('price'), volume: tot('volume'), mix: tot('mix'), quantity: tot('quantity') };
  return { byProduct, ...T, labels: labelsOf(T), budgetCmPerUnit: sum(budget.map((b) => b.units * b.cm)) / BQ, actualUnits: AQ, budgetUnits: BQ };
}
/**
 * The sales-quantity variance split into market size and market share (budget CM per unit = the budgeted weighted
 * average): size = (budget market − actual market) × budget share × CM; share = (budget share − actual share) × actual
 * market × CM. Positive = unfavourable; size + share = quantity.
 */
export function marketVariances({ budgetSize, budgetShare, actualSize, actualShare, budgetCmPerUnit }) {
  const size = (budgetSize - actualSize) * budgetShare * budgetCmPerUnit, share = (budgetShare - actualShare) * actualSize * budgetCmPerUnit;
  return { size, share, quantity: size + share, labels: labelsOf({ size, share, quantity: size + share }) };
}
/**
 * Direct materials variances. sq: standard quantity allowed for the actual output; sp: standard price; aq: actual
 * quantity used; ap: actual price. Usage = (aq − sq) × sp. Price = (ap − sp) × aq, or, when `purchased` (the quantity
 * bought) is given, (ap − sp) × purchased: the price variance isolated when materials are bought (the usual choice
 * when they are stored first). total = aq × ap − sq × sp (at usage).
 *   → { price, usage, total, flexible (price + usage), basis: 'usage' | 'purchase', labels }
 */
export function materialVariances({ sq, sp, aq, ap, purchased }) {
  const basis = purchased != null ? 'purchase' : 'usage';
  const price = (ap - sp) * (purchased ?? aq), usage = (aq - sq) * sp;
  const total = aq * ap - sq * sp;
  return { price, usage, total, flexible: price + usage, priceAtUsage: (ap - sp) * aq, basis, labels: labelsOf({ price, usage, total }) };
}
/**
 * Materials mix and yield variances when inputs can be substituted. Each input: sp (standard price), stdShare (its share
 * of total input in the standard recipe), actualQty. The standard input for the actual output = actualOutput ×
 * inputPerOutput (or ÷ standardYield, output per unit of input). With AQ_T the total actual input and SQ_T the
 * standard total: mix = Σ (aq − AQ_T × share) × sp; yield = Σ (AQ_T − SQ_T) × share × sp; usage = mix + yield =
 * Σ (aq − SQ_T × share) × sp. Positive = unfavourable.
 *   → { mix, yield, usage, actualInput, standardInput, byInput, labels }
 */
export function mixYieldVariances({ inputs, standardYield, inputPerOutput, actualOutput }) {
  const AT = sum(inputs.map((i) => i.actualQty));
  const ST = actualOutput * (inputPerOutput ?? 1 / standardYield);
  const byInput = inputs.map((i) => {
    const mix = (i.actualQty - AT * i.stdShare) * i.sp, yld = (AT - ST) * i.stdShare * i.sp;
    return { name: i.name, actualQty: i.actualQty, actualMixQty: AT * i.stdShare, standardQty: ST * i.stdShare, mix, yield: yld, usage: mix + yld };
  });
  const mix = sum(byInput.map((b) => b.mix)), yld = sum(byInput.map((b) => b.yield));
  return { mix, yield: yld, usage: mix + yld, actualInput: AT, standardInput: ST, byInput, labels: labelsOf({ mix, yield: yld, usage: mix + yld }) };
}
/** Direct labour: rate = (ar − sr) × ah; efficiency = (ah − sh) × sr; sh = standard hours for the actual output. */
export function labourVariances({ sh, sr, ah, ar }) {
  const rate = (ar - sr) * ah, efficiency = (ah - sh) * sr;
  return { rate, efficiency, total: rate + efficiency, labels: labelsOf({ rate, efficiency, total: rate + efficiency }) };
}
/** Variable overhead (applied on a base such as labour hours at `rate` a base unit): spending = actual − rate × ah;
 *  efficiency = (ah − sh) × rate. */
export function variableOverheadVariances({ sh, ah, rate, actual }) {
  const spending = actual - rate * ah, efficiency = (ah - sh) * rate;
  return { spending, efficiency, total: spending + efficiency, applied: rate * sh, labels: labelsOf({ spending, efficiency, total: spending + efficiency }) };
}
/**
 * Fixed overhead: spending (budget) variance = actual − budget; production-volume variance = budget − applied, applied =
 * rate × the standard base allowed for the actual output. Positive volume variance = under-absorbed (output below the
 * denominator); a favourable volume variance is not a cost saving: fixed costs did not fall.
 */
export function fixedOverheadVariances({ budget, actual, rate, standardBaseForActualOutput }) {
  const applied = rate * standardBaseForActualOutput, spending = actual - budget, volume = budget - applied;
  return { spending, volume, applied, total: actual - applied, labels: labelsOf({ spending, volume, total: actual - applied }) };
}
/**
 * A standard cost card: each input's standard quantity × standard price per unit of output. Inputs may be tagged
 * kind 'variable' (default) or 'fixed'. → { lines: [{ name, quantity, price, amount, kind }], variable, fixed, total }
 */
export function standardCostCard({ inputs }) {
  const lines = inputs.map((i) => ({ name: i.name, quantity: i.quantity, price: i.price, unit: i.unit, kind: i.kind ?? 'variable', amount: i.quantity * i.price }));
  const variable = sum(lines.filter((l) => l.kind === 'variable').map((l) => l.amount)), fixed = sum(lines.filter((l) => l.kind === 'fixed').map((l) => l.amount));
  return { lines, variable, fixed, total: variable + fixed };
}

// ================================================================ performance measurement
/** A segment's contribution and segment margin (contribution − traceable fixed costs). */
export function segmentMargin({ revenue, variable, traceableFixed = 0 }) {
  const contribution = revenue - variable;
  return { revenue, variable, contribution, traceableFixed, segmentMargin: contribution - traceableFixed, cmRatio: contribution / revenue };
}
/**
 * A segmented income statement: each segment's contribution and segment margin; common fixed costs are deducted from
 * the total only, never allocated to segments. → { segments, totals, commonFixed, operatingIncome }
 */
export function segmentedStatement({ segments, commonFixed = 0 }) {
  const rows = segments.map((s) => ({ name: s.name, ...segmentMargin(s) }));
  const t = (k) => sum(rows.map((r) => r[k]));
  const totals = { revenue: t('revenue'), variable: t('variable'), contribution: t('contribution'), traceableFixed: t('traceableFixed'), segmentMargin: t('segmentMargin') };
  return { segments: rows, totals, commonFixed, operatingIncome: totals.segmentMargin - commonFixed };
}
/** Return on investment = income ÷ assets = margin (income ÷ revenue) × turnover (revenue ÷ assets). */
export function roi({ income, assets, revenue }) {
  return { roi: income / assets, ...(revenue != null ? { margin: income / revenue, turnover: revenue / assets } : {}) };
}
/** Residual income = income − rate × assets (the required return on the investment). */
export const residualIncome = ({ income, assets, rate }) => income - rate * assets;
/** Economic value added (EVA is Stern Stewart & Co.’s trademark): NOPAT − WACC × capital, after any accounting
 *  adjustments to each ({ nopat, capital }). */
export function eva({ nopat, capital, wacc, adjustments = {} }) {
  const N = nopat + (adjustments.nopat ?? 0), K = capital + (adjustments.capital ?? 0);
  return { nopat: N, capital: K, charge: wacc * K, eva: N - wacc * K };
}
/**
 * The range of transfer prices that leaves both divisions willing: the seller's minimum = variable cost + opportunity
 * cost (the contribution given up on outside sales when capacity is full; zero with spare capacity); the buyer's
 * maximum = its outside price (`market`). A market-based price less the selling costs saved by selling inside is
 * `marketBased`. → { minimum, maximum, feasible, marketBased }
 */
export function transferPriceRange({ variable, opportunityCost = 0, market, sellingCostsSaved = 0 }) {
  const minimum = variable + opportunityCost;
  return { minimum, maximum: market, feasible: minimum <= market + EPS, marketBased: market - sellingCostsSaved, width: market - minimum };
}
/**
 * Divisional and company profit from an internal transfer: seller = units × transfer price − its costs (a total, or
 * { variable per unit, fixed }); buyer = buyerRevenue − units × transfer price − its other costs. The company's total
 * does not depend on the transfer price.
 */
export function transferProfits({ units, transferPrice, sellerCosts, buyerRevenue, buyerOtherCosts = 0 }) {
  const sc = typeof sellerCosts === 'number' ? sellerCosts : units * (sellerCosts.variable ?? 0) + (sellerCosts.fixed ?? 0);
  const transfer = units * transferPrice;
  const seller = transfer - sc, buyer = buyerRevenue - transfer - buyerOtherCosts;
  return { transfer, seller, buyer, company: seller + buyer };
}
/**
 * The goal-congruence test: a manager judged on ROI accepts a project only if it raises the division's ROI (project ROI
 * above the current ROI); one judged on residual income accepts it if its return beats the required rate; the company
 * wants it if its return beats the required rate. With income and assets (now and the project's), the new ROI and the
 * change in RI are given too.
 */
export function projectAcceptance({ roiNow, projectRoi, rate, income, assets, projectIncome, projectAssets }) {
  const out = { byRoi: projectRoi > roiNow, byRi: projectRoi > rate, company: projectRoi > rate };
  out.congruentRoi = out.byRoi === out.company; out.congruentRi = out.byRi === out.company;
  if (income != null && projectIncome != null) {
    out.roiBefore = income / assets; out.roiAfter = (income + projectIncome) / (assets + projectAssets);
    out.riBefore = income - rate * assets; out.riAfter = income + projectIncome - rate * (assets + projectAssets);
    out.riChange = out.riAfter - out.riBefore;
  }
  return out;
}

// ================================================================ the balanced scorecard
/**
 * A weighted balanced scorecard. Attainment of a measure = actual ÷ target when higher is better, target ÷ actual when
 * lower is better, capped at `cap` (default 1.2; a lower-is-better measure with an actual of 0 scores the cap).
 *   measures [{ perspective, name, target, actual, weight (default 1), higherIsBetter (default true) }]
 *   → { measures: [{ …, attainment, met }], perspectives: { name: { weight, attainment } }, score, met, of }
 */
export function scorecard({ measures, cap = 1.2 }) {
  const rows = measures.map((m) => {
    const hib = m.higherIsBetter !== false, w = m.weight ?? 1;
    let a = hib ? m.actual / m.target : (m.actual === 0 ? cap : m.target / m.actual);
    if (!Number.isFinite(a)) a = cap;
    a = Math.min(cap, a);
    return { ...m, weight: w, higherIsBetter: hib, attainment: a, met: hib ? m.actual >= m.target : m.actual <= m.target };
  });
  const W = sum(rows.map((r) => r.weight));
  const perspectives = {};
  for (const r of rows) { const p = (perspectives[r.perspective] ||= { weight: 0, weighted: 0, measures: 0, met: 0 }); p.weight += r.weight; p.weighted += r.weight * r.attainment; p.measures++; p.met += r.met ? 1 : 0; }
  for (const p of Object.values(perspectives)) p.attainment = p.weighted / p.weight;
  return { measures: rows, perspectives, score: sum(rows.map((r) => r.weight * r.attainment)) / W, met: rows.filter((r) => r.met).length, of: rows.length, cap };
}
