// Tests for assets/js/core/managerial.js: against the independent Python fixtures (tests/make_fixtures_managerial.py →
// tests/fixtures-managerial.json) and against identities that must hold whatever the inputs.
import { readFileSync } from 'node:fs';
import * as M from '../assets/js/core/managerial.js';

const X = JSON.parse(readFileSync(new URL('./fixtures-managerial.json', import.meta.url)));
let pass = 0, fail = 0;
const ok = (c, w) => { if (c) pass++; else { fail++; console.error('FAIL', w); } };
const near = (a, b, tol = 1e-6) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(b));
const sum = (a) => a.reduce((s, x) => s + x, 0);

// ---------------------------------------------------------------- cost behaviour
{
  const h = M.highLow(X.highLow.in);
  ok(near(h.variable, X.highLow.out.variable) && near(h.fixed, X.highLow.out.fixed), 'highLow v fixture');
  ok(near(h.fixed + h.variable * h.low.x, h.low.y) && near(h.fixed + h.variable * h.high.x, h.high.y), 'high-low line passes through both points');
  const r = M.costRegression(X.costRegression.in), o = X.costRegression.out;
  ok(near(r.fixed, o.fixed) && near(r.variable, o.variable) && near(r.r2, o.r2), 'regression coefficients and R² v fixture');
  ok(near(r.se.fixed, o.seFixed) && near(r.se.variable, o.seVariable) && near(r.sigma, o.sigma), 'regression standard errors v fixture');
  ok(near(r.predict(900), r.fixed + 900 * r.variable), 'regression predict');
  const step = M.stepCost({ step: X.stepCost.in.step, costPerStep: X.stepCost.in.costPerStep });
  ok(X.stepCost.in.xs.every((x, i) => step(x) === X.stepCost.out[i]), 'stepCost v fixture');
  ok(M.mixedCost({ fixed: 100, variable: 2 })(10) === 120, 'mixedCost');
}

// ---------------------------------------------------------------- CVP
{
  const c = X.cvp.in, o = X.cvp.out;
  const { cm, cmRatio } = M.contribution(c);
  ok(near(cm, o.cm) && near(cmRatio, o.cmRatio), 'contribution v fixture');
  const be = M.breakEvenUnits(c);
  ok(near(be, o.beUnits) && near(M.breakEvenRevenue({ fixed: c.fixed, cmRatio }), o.beRevenue), 'break-even units and revenue v fixture');
  ok(near(M.profitAt(be, c), 0), 'profit at break-even is zero');
  const t = M.targetVolume({ ...c, targetProfit: 9000, taxRate: 0.25 });
  ok(near(t.units, o.target) && near(M.profitAt(t.units, c) * 0.75, 9000), 'after-tax target volume grossed up by 1 − t');
  ok(near(M.marginOfSafety({ sales: 2600, breakEven: be }).ratio, o.mosRatio), 'margin of safety ratio v fixture');
  const oi = M.profitAt(2600, c);
  ok(near(M.operatingLeverage({ contribution: 2600 * cm, operatingIncome: oi }), o.dol), 'operating leverage v fixture');
  ok(near(M.operatingLeverage({ contribution: 2600 * cm, operatingIncome: oi }), 1 / M.marginOfSafety({ sales: 2600, breakEven: be }).ratio), 'DOL = 1 ÷ margin-of-safety ratio');
  const mp = M.multiProductBreakEven(X.multiProduct.in), mo = X.multiProduct.out;
  ok(near(mp.weightedCm, mo.weightedCm) && near(mp.units, mo.units) && near(mp.revenue, mo.revenue), 'multi-product break-even v fixture');
  ok(mp.byProduct.every((b, i) => near(b.units, mo.byUnits[i])), 'multi-product units by product v fixture');
  ok(near(sum(mp.byProduct.map((b) => b.contribution)), X.multiProduct.in.fixed), 'multi-product break-even contribution covers fixed costs exactly');
  const ip = M.indifferencePoint(X.indifference.in);
  ok(near(ip.volume, X.indifference.out.volume) && near(ip.cost, X.indifference.out.cost), 'indifference point v fixture');
  const { a, b } = X.indifference.in;
  ok(near(a.fixed + a.variable * ip.volume, b.fixed + b.variable * ip.volume) && ip.cheaperAbove === 'a', 'indifference point equalises the two costs');
}

// ---------------------------------------------------------------- job costing and absorption
{
  const j = M.jobCost(X.job.in);
  ok(near(j.total, X.job.out.total) && near(j.overhead, X.job.out.overhead), 'job cost v fixture');
  ok(near(M.predeterminedRate({ budgetOverhead: 18000, budgetBase: 1200 }), 15), 'predetermined rate');
  const u = M.underOverApplied({ actual: 19500, applied: 18000 });
  ok(u.amount === 1500 && u.under && u.label === 'U', 'under-applied overhead is positive and U');
  ok(M.underOverApplied({ actual: 17000, applied: 18000 }).status === 'over-applied', 'over-applied');
  const d = M.disposeUnderOver({ ...X.prorate.in, method: 'prorate' });
  ok(near(d.adjustments.wip, X.prorate.out[0]) && near(d.adjustments.fg, X.prorate.out[1]) && near(d.adjustments.cogs, X.prorate.out[2]), 'proration v fixture');
  ok(near(d.adjustments.wip + d.adjustments.fg + d.adjustments.cogs, 1500), 'proration disposes of the whole amount');
  ok(M.disposeUnderOver({ ...X.prorate.in }).adjustments.cogs === 1500, 'cogs method puts it all in cost of sales');
  const i = X.absorption.in, o = X.absorption.out;
  const av = M.absorptionVsVariable({ units: { opening: i.opening, produced: i.produced, sold: i.sold }, price: i.price, variable: i.variable,
    fixedManufacturing: i.fixedManufacturing, denominator: i.denominator, fixedSelling: i.fixedSelling, variableSelling: i.variableSelling, openingRate: i.openingRate });
  ok(near(av.absorption.operatingIncome, o.absorption) && near(av.variable.operatingIncome, o.variable), 'absorption and variable incomes v fixture (FIFO walk)');
  ok(near(av.absorption.volumeVariance, o.volumeVariance), 'volume variance v fixture');
  ok(near(av.reconciliation.difference, av.reconciliation.change) && near(av.reconciliation.fixedInClosing, o.closingFixed), 'absorption − variable = Δ fixed overhead in stock');
  const simple = M.absorptionVsVariable({ units: { produced: 5300, sold: 5000 }, price: 30, variable: 16, fixedManufacturing: 63000, denominator: 5000 });
  ok(near(simple.reconciliation.difference, 300 * 12.6), 'absorption − variable = Δ inventory units × fixed rate');
}

// ---------------------------------------------------------------- process costing
for (const m of ['weighted', 'fifo']) {
  const e = M.equivalentUnits({ ...X.process.in, method: m }), o = X.process[m];
  ok(e.physical.completed === o.completed, `${m}: units completed`);
  ok(near(e.eu.materials, o.eu.materials) && near(e.eu.conversion, o.eu.conversion), `${m}: equivalent units v fixture`);
  ok(near(e.costPerEu.materials, o.perEu.materials) && near(e.costPerEu.conversion, o.perEu.conversion), `${m}: cost per EU v fixture`);
  ok(near(e.transferredOut, o.transferredOut) && near(e.closingWip, o.closingWip) && near(e.abnormalLossCost, o.abnormal), `${m}: cost of production report v fixture`);
  ok(near(e.costToAccountFor, o.toAccountFor) && Math.abs(e.check) < 1e-6, `${m}: cost to account for = transferred out + closing WIP + abnormal loss`);
}
{
  const r = M.processCostReport([
    { name: 'Roasting', started: 1190, closing: { units: 0 }, normalLoss: 190, costs: { materials: 10000, conversion: 2000 } },
    { name: 'Packing', closing: { units: 100, completion: { materials: 0, conversion: 0.5 } }, costs: { materials: 1200, conversion: 950 } },
  ]);
  ok(r.departments[1].physical.started === 1000 && near(r.departments[0].transferredOut, 12000), 'chained departments pass units and cost on');
  ok(near(r.departments[1].costPerEu.transferredIn, 12), 'transferred-in cost per unit = Roasting cost ÷ good output');
  ok(near(r.finished + r.departments[1].closingWip, 12000 + 1200 + 950), 'chain: all costs end in finished goods or closing WIP');
}

// ---------------------------------------------------------------- ABC and TDABC
{
  const a = M.abc(X.abc.in);
  ok(Object.keys(X.abc.out.abc).every((p) => near(a.byProduct[p].total, X.abc.out.abc[p])), 'ABC cost by product v fixture');
  ok(near(a.assigned, sum(X.abc.in.pools.map((p) => p.cost))) && Math.abs(a.unassigned) < 1e-9, 'ABC assigns exactly the pooled overhead');
  const t = M.traditionalAllocation({ overhead: 52880, base: 'kg', usage: X.abc.in.kg });
  ok(Object.keys(X.abc.out.traditional).every((p) => near(t.byProduct[p], X.abc.out.traditional[p])), 'traditional allocation v fixture');
  const td = M.timeDrivenAbc(X.tdabc.in), to = X.tdabc.out;
  ok(near(td.costPerMinute, to.costPerMinute) && near(td.assigned, to.assigned) && near(td.unusedCost, to.unused), 'TDABC v fixture');
  ok(Object.keys(to.rates).every((k) => near(td.rates[k], to.rates[k])), 'TDABC activity rates v fixture');
  ok(near(td.assigned + td.unusedCost, X.tdabc.in.capacityCost), 'TDABC assigned + unused = capacity cost');
  const w = M.customerProfitability([{ name: 'a', profit: 50 }, { name: 'b', profit: -20 }, { name: 'c', revenue: 100, costs: 60 }]);
  ok(w.rows[0].name === 'a' && near(w.peak, 90) && near(w.total, 70) && w.losers[0] === 'b', 'whale curve');
  ok(M.COST_HIERARCHY.length === 5, 'cost hierarchy levels');
}

// ---------------------------------------------------------------- relevant costs
{
  const i = X.makeOrBuy.in;
  const mb = M.makeOrBuy({ make: { variable: i.variable, avoidableFixed: i.avoidableFixed }, buyPrice: i.buyPrice, units: i.units, opportunityCost: i.opportunityCost });
  ok(near(mb.make, X.makeOrBuy.out.make) && near(mb.buy, X.makeOrBuy.out.buy), 'make or buy v fixture');
  ok(near(mb.maxBuyPrice * i.units, mb.make), 'make-or-buy indifference price');
  const so = M.specialOrder(X.specialOrder.in);
  ok(near(so.gain, X.specialOrder.out.gain) && near(so.minimumPrice, X.specialOrder.out.minimumPrice), 'special order v fixture');
  const cmx = M.constrainedMix(X.constrainedMix.in);
  ok(near(cmx.contribution, X.constrainedMix.out.contribution), 'greedy CM per scarce unit = brute-force optimum (one constraint)');
  ok(cmx.ranking[0] === 'R', 'ranking by contribution per scarce unit, not per unit');
  const dl = M.dropLine({ contribution: 8000, avoidableFixed: 5000, effectOnOthers: 1000 });
  ok(dl.change === -4000 && !dl.drop, 'drop line');
  ok(M.sellOrProcess({ splitOffValue: 10, furtherValue: 18, furtherCost: 5 }).incremental === 3, 'sell or process further');
}

// ---------------------------------------------------------------- budgets
{
  const i = X.budgets.in, o = X.budgets.out;
  const pb = M.productionBudget({ sales: i.sales, closingFinished: { ratio: i.ratio, next: i.next }, openingFinished: i.openingFinished });
  ok(pb.production.every((p, t) => near(p, o.production[t])), 'production budget v fixture');
  ok(pb.production.every((p, t) => near(pb.opening[t] + p - i.sales[t], pb.closing[t])), 'opening + production − sales = closing');
  const mp = M.materialsPurchases({ production: pb.production, yield: 1 / i.yield, closingRaw: { ratio: i.rawRatio, next: i.nextNeed }, openingRaw: i.openingRaw, price: 9.4 });
  ok(mp.purchases.every((p, t) => near(p, o.purchases[t])), 'materials purchases v fixture');
  ok(near(mp.total, 9.4 * sum(o.purchases)), 'purchases cost');
  const c = M.collections({ sales: i.credit, pattern: i.pattern, opening: i.openingAR });
  ok(c.receipts.every((r, t) => near(r, o.receipts[t])) && near(c.closingReceivables, o.closingAR) && near(c.badDebts, o.badDebts), 'collections v fixture');
  ok(near(i.openingAR[0] + sum(i.credit), c.total + c.closingReceivables + c.badDebts), 'receivables roll forward');
  const d = M.disbursements({ purchases: [100, 200, 300], pattern: [0.5, 0.5], opening: [40] });
  ok(d.payments.join() === '90,150,250' && d.closingPayables === 150, 'disbursements');
  const lb = M.labourBudget({ production: [100, 200], hoursPerUnit: 0.1, rate: 25 });
  ok(lb.totalHours === 30 && lb.total === 750, 'labour budget');
  const ob = M.overheadBudget({ base: [10, 20], variableRate: 6, fixed: 1000, nonCash: 200 });
  ok(ob.totals.total === 2180 && ob.totals.cash === 1780, 'overhead budget, cash excludes depreciation');
  ok(M.cashBudget({ opening: 1000, receipts: [100], payments: [600], minimum: 1000 }).rows[0].borrow === 500, 'cash budget re-exported from corpfin');
  const sb = M.salesBudget({ products: [{ name: 'a', units: [1, 2], price: 10 }, { name: 'b', units: [3, 4], price: [5, 6] }] });
  ok(sb.total === 10 + 20 + 15 + 24, 'sales budget');
}

// ---------------------------------------------------------------- variances
{
  const mv = M.materialVariances(X.materials.in), mo = X.materials.out;
  ok(near(mv.price, mo.price) && near(mv.usage, mo.usage) && mv.basis === 'purchase', 'materials price (at purchase) and usage v fixture');
  ok(near(mv.priceAtUsage, mo.priceAtUsage), 'materials price at usage v fixture');
  const mu = M.materialVariances({ ...X.materials.in, purchased: undefined });
  ok(near(mu.price + mu.usage, mu.total), 'price + usage = total materials variance (at usage)');
  const my = M.mixYieldVariances(X.mixYield.in), yo = X.mixYield.out;
  ok(near(my.mix, yo.mix) && near(my.yield, yo.yield) && near(my.usage, yo.usage), 'mix and yield v fixture');
  ok(near(my.mix + my.yield, my.usage), 'mix + yield = usage');
  const lv = M.labourVariances(X.labour.in);
  ok(near(lv.rate, X.labour.out.rate) && near(lv.efficiency, X.labour.out.efficiency) && lv.labels.rate === 'U', 'labour variances v fixture');
  const { sh, sr, ah, ar } = X.labour.in;
  ok(near(lv.rate + lv.efficiency, ah * ar - sh * sr), 'rate + efficiency = total labour variance');
  const vv = M.variableOverheadVariances(X.voh.in);
  ok(near(vv.spending, X.voh.out.spending) && near(vv.efficiency, X.voh.out.efficiency), 'variable overhead variances v fixture');
  const fv = M.fixedOverheadVariances(X.foh.in);
  ok(near(fv.spending, X.foh.out.spending) && near(fv.volume, X.foh.out.volume) && fv.labels.volume === 'F', 'fixed overhead variances v fixture');
  ok(near(fv.spending + fv.volume, X.foh.in.actual - fv.applied), 'spending + volume = actual − applied');
  const sv = M.salesVariances(X.sales.in), so = X.sales.out;
  ok(near(sv.price, so.price) && near(sv.volume, so.volume) && near(sv.mix, so.mix) && near(sv.quantity, so.quantity), 'sales variances v fixture');
  ok(near(sv.mix + sv.quantity, sv.volume), 'mix + quantity = sales-volume variance');
  const mk = M.marketVariances(X.market.in);
  ok(near(mk.size, X.market.out.size) && near(mk.share, X.market.out.share), 'market size and share v fixture');
  ok(near(mk.quantity, sv.quantity), 'size + share = sales-quantity variance');
  const card = M.standardCostCard({ inputs: [{ name: 'green', quantity: 1.19, price: 9.41 }, { name: 'FOH', quantity: 1, price: 12.6, kind: 'fixed' }] });
  ok(near(card.variable, 1.19 * 9.41) && card.fixed === 12.6, 'standard cost card');
  // flexible budget and the level-2 report
  const S = { activity: 1000, lines: [{ name: 'Revenue', kind: 'revenue', variable: 30 }, { name: 'Materials', variable: 12 }, { name: 'Rent', fixed: 5000 },
    { name: 'Baristas', step: 300, costPerStep: 2000 }] };
  const fb = M.flexibleBudget({ static: S, actualActivity: 1100 });
  ok(fb.revenue === 33000 && fb.lines.find((l) => l.name === 'Baristas').amount === 8000 && fb.static.operatingIncome === 30000 - 12000 - 5000 - 8000, 'flexible budget with a step cost');
  const rep = M.budgetVarianceReport({ actual: { Revenue: 32500, Materials: 13600, Rent: 5000, Baristas: 8200 }, flexible: fb, static: fb.static });
  ok(near(rep.income.flexibleVariance + rep.income.volumeVariance, rep.income.static - rep.income.actual), 'static − actual = flexible-budget + sales-volume variance');
  ok(near(sum(rep.rows.map((r) => r.total)), rep.income.total), 'line variances add to the income variance');
  ok(rep.rows.find((r) => r.name === 'Revenue').labels.flexibleVariance === 'U', 'revenue below flexible budget is U');
}

// ---------------------------------------------------------------- performance
{
  const i = X.transfer.in;
  const rs = i.prices.map((tp) => M.transferProfits({ units: i.units, transferPrice: tp, sellerCosts: { variable: i.sellerVar, fixed: i.sellerFixed }, buyerRevenue: i.buyerRevenue, buyerOtherCosts: i.buyerOther }));
  ok(rs.every((r, k) => near(r.seller, X.transfer.out[k].seller) && near(r.buyer, X.transfer.out[k].buyer)), 'transfer profits v fixture');
  ok(rs.every((r) => near(r.company, rs[0].company)) && !near(rs[0].seller, rs[2].seller), 'transfer price moves divisional, not company, profit');
  const tr = M.transferPriceRange({ variable: 15.9, opportunityCost: 0, market: 36.5, sellingCostsSaved: 1.2 });
  ok(tr.minimum === 15.9 && tr.feasible && near(tr.marketBased, 35.3), 'transfer price range');
  const r = M.roi(X.roiRi.in), o = X.roiRi.out;
  ok(near(r.roi, o.roi) && near(r.margin, o.margin) && near(r.turnover, o.turnover) && near(r.margin * r.turnover, r.roi), 'ROI = margin × turnover');
  ok(near(M.residualIncome(X.roiRi.in), o.ri), 'residual income v fixture');
  ok(near(M.eva({ nopat: 20000, capital: 100000, wacc: 0.1, adjustments: { nopat: 1000, capital: 5000 } }).eva, 21000 - 10500), 'EVA');
  const pa = M.projectAcceptance({ roiNow: 0.26, projectRoi: 0.18, rate: 0.12, income: 21000, assets: 80000, projectIncome: 3600, projectAssets: 20000 });
  ok(!pa.byRoi && pa.byRi && pa.company && !pa.congruentRoi && pa.riChange > 0 && pa.roiAfter < pa.roiBefore, 'ROI rejects a project RI accepts');
  const sc = M.scorecard({ measures: X.scorecard.in });
  ok(sc.measures.every((m, k) => near(m.attainment, X.scorecard.out.attainment[k])) && near(sc.score, X.scorecard.out.score), 'scorecard v fixture');
  ok(sc.perspectives.Financial.weight === 2 && sc.met === 2 && sc.of === 4, 'scorecard by perspective');
  const seg = M.segmentedStatement({ segments: [{ name: 'a', revenue: 100, variable: 40, traceableFixed: 20 }, { name: 'b', revenue: 50, variable: 30, traceableFixed: 25 }], commonFixed: 10 });
  ok(seg.operatingIncome === 25 && seg.segments[1].segmentMargin === -5, 'segmented statement, common costs unallocated');
  ok(M.fu(1) === 'U' && M.fu(-1) === 'F' && M.fu(0) === '', 'F/U labels');
}

console.log(`managerial: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
