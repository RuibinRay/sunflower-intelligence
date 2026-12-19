// alts.test.mjs — core/alts.js against an independent NumPy/SciPy implementation (tests/make_fixtures_alts.py) and
// against identities that must hold.
// Run: node tests/alts.test.mjs
import { readFileSync } from 'node:fs';
import * as A from '../assets/js/core/alts.js';
import { npv } from '../assets/js/core/invest.js';

const X = JSON.parse(readFileSync(new URL('./fixtures-alts.json', import.meta.url)));
let pass = 0, fail = 0;
const ok = (c, w) => { if (c) pass++; else { fail++; console.error(`✗ ${w}`); } };
const near = (a, b, tol = 1e-9) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(b));
const all = (a, b, tol) => a.length === b.length && a.every((x, i) => near(x, b[i], tol));
const sum = (a) => a.reduce((s, x) => s + x, 0);

// ---------------------------------------------------------------- dated returns and fund metrics
ok(near(A.xirr(X.xirr.in), X.xirr.out, 1e-9), 'xirr');
ok(near(A.xnpv(X.xirr.out, X.xirr.in), 0, 1e-9), 'xnpv at the xirr is zero');
ok(Number.isNaN(A.xirr([{ date: '2020-01-01', cf: 100 }, { date: '2021-01-01', cf: 10 }])), 'xirr: no sign change → NaN');
ok(near(A.yearFrac('2028-06-30', '2029-06-30'), 1, 1e-12) && near(A.yearFrac('2027-12-31', '2028-12-31'), 366 / 365, 1e-12), 'actual/365 year fractions');
{
  const fm = A.fundMultiples(X.fundMultiples.in), o = X.fundMultiples.out;
  ok(near(fm.paidIn, o.paidIn) && near(fm.distributed, o.distributed), 'fundMultiples: paid-in and distributed');
  ok(near(fm.tvpi, o.tvpi) && near(fm.dpi, o.dpi) && near(fm.rvpi, o.rvpi), 'fundMultiples: TVPI, DPI, RVPI');
  ok(near(fm.dpi + fm.rvpi, fm.tvpi, 1e-14), 'identity: DPI + RVPI = TVPI');
}
{
  const i = X.pme.in, o = X.pme.out;
  ok(near(A.ksPme(i).pme, o.ks, 1e-12), 'Kaplan–Schoar PME');
  ok(near(A.directAlpha(i).alpha, o.directAlpha, 1e-9), 'direct alpha');
  const ln = A.lnPme(i);
  ok(near(ln.lnNav, o.lnNav, 1e-11) && near(ln.pmeIrr, o.lnIrr, 1e-9) && near(ln.fundIrr, o.fundIrr, 1e-9), 'Long–Nickels PME');
  // a fund whose flows exactly track the index: KS-PME = 1, direct alpha = 0, LN-PME IRR = fund IRR
  const idx = i.index, T = i.nav.date;
  const tracker = i.flows.map((f) => ({ ...f }));
  const navT = -sum(tracker.map((f) => f.cf * idx[T] / idx[f.date]));
  const nav = { date: T, value: navT };
  ok(near(A.ksPme({ flows: tracker, nav, index: idx }).pme, 1, 1e-12), 'identity: KS-PME = 1 when the flows track the index');
  ok(Math.abs(A.directAlpha({ flows: tracker, nav, index: idx }).alpha) < 1e-9, 'identity: direct alpha = 0 when the flows track the index');
  ok(near(A.lnPme({ flows: tracker, nav, index: idx }).spread, 0, 1e-9), 'identity: LN-PME IRR = fund IRR when the flows track the index');
  ok(A.lnPme({ ...i, nav: { date: T, value: 400 } }).negativeNav === false && A.lnPme({ flows: [{ date: '2020-01-01', cf: -10 }, { date: '2021-01-01', cf: 50 }], nav: { date: '2022-01-01', value: 0 }, index: { '2020-01-01': 100, '2021-01-01': 105, '2022-01-01': 110 } }).negativeNav, 'Long–Nickels: a negative index NAV is flagged');
  ok(A.ksPme({ ...i, index: (d) => idx[d] }).pme === A.ksPme(i).pme, 'the index can be a function or an object');
}
{
  const t = A.twr(X.twr.in), o = X.twr.out;
  ok(all(t.returns, o.returns, 1e-12) && near(t.cumulative, o.cumulative, 1e-12) && near(t.twr, o.twr, 1e-12), 'time-weighted return');
  ok(near(t.mwr, o.mwr, 1e-9), 'money-weighted return');
}
{
  const g = A.grossToNet({ gross: { flows: X.xirr.in.slice(0, -1), nav: { date: '2029-06-30', value: 30 } }, net: { flows: X.xirr.in.slice(0, -1), nav: { date: '2029-06-30', value: 21.4 } } });
  ok(near(g.netIrr, X.xirr.out, 1e-9) && g.grossIrr > g.netIrr && g.irrGap > 0 && g.multipleGap > 0, 'grossToNet: gross above net');
}

// ---------------------------------------------------------------- fees and carried interest
{
  const m = A.managementFees(X.managementFees.in);
  ok(all(m.fees, X.managementFees.out.fees, 1e-12) && near(m.total, X.managementFees.out.total, 1e-12), 'management fees: commitment then invested, with offsets');
  ok(near(m.grossTotal - m.offsetTotal, m.total, 1e-12), 'fees = gross fees − offsets');
}
for (const key of ['waterfall_european', 'waterfall_european_80', 'waterfall_european_nocu']) {
  const w = A.waterfall(X[key].in), o = X[key].out;
  ok(near(w.lp, o.lp, 1e-10) && near(w.gp, o.gp, 1e-10), `${key}: LP and GP`);
  ok(near(w.tiers.returnOfCapital, o.tiers.roc, 1e-10) && near(w.tiers.preferred, o.tiers.pref, 1e-10) && near(w.tiers.catchUpGp, o.tiers.cu_gp, 1e-10) && near(w.tiers.splitGp, o.tiers.sp_gp, 1e-10), `${key}: each tier`);
  ok(near(w.lp + w.gp, sum(X[key].in.distributions.map((d) => d.amount)), 1e-12), `identity: ${key} LP + GP = distributions`);
}
{
  const w = A.waterfall(X.waterfall_european.in);
  ok(near(w.gp, 0.2 * w.profit, 1e-10), 'full catch-up, enough profit: the GP ends with exactly 20% of the profit');
  ok(w.clawback === 0, 'European: no clawback');
}
{
  const w = A.waterfall(X.waterfall_american.in), o = X.waterfall_american.out;
  ok(near(w.lp, o.lp, 1e-10) && near(w.gp, o.gp, 1e-10) && near(w.clawback, o.clawback, 1e-10), 'American waterfall and clawback');
  ok(near(w.lp + w.gp, w.distributed, 1e-12), 'identity: American LP + GP = distributions');
  ok(w.clawback > 0, 'a losing deal: deal-by-deal carry exceeds 20% of the fund profit, so a clawback is due');
  // European = American when every deal makes money above the hurdle and all money comes in at once and out at once
  const deals = [
    { name: 'x', contributions: [{ t: 0, amount: 50 }], distributions: [{ t: 4, amount: 110 }] },
    { name: 'y', contributions: [{ t: 0, amount: 50 }], distributions: [{ t: 4, amount: 95 }] },
  ];
  const am = A.waterfall({ deals, style: 'american' });
  const eu = A.waterfall({ contributions: deals.flatMap((d) => d.contributions), distributions: deals.flatMap((d) => d.distributions) });
  ok(near(am.gp, eu.gp, 1e-12) && near(am.lp, eu.lp, 1e-12), 'identity: European = American when every deal makes money (same timing)');
  const lossy = [deals[0], { name: 'z', contributions: [{ t: 0, amount: 50 }], distributions: [{ t: 4, amount: 30 }] }];
  const am2 = A.waterfall({ deals: lossy, style: 'american' });
  const eu2 = A.waterfall({ contributions: lossy.flatMap((d) => d.contributions), distributions: lossy.flatMap((d) => d.distributions) });
  ok(am2.gp > eu2.gp + 1, 'identity: with a losing deal, American pays the GP more than European');
}
{
  const h = A.hedgeFundFees(X.hedgeFundFees.in), o = X.hedgeFundFees.out;
  ok(all(h.net, o.net, 1e-11) && near(h.netGrowth, o.netGrowth, 1e-12) && near(h.mgmtFees, o.mgmtFees, 1e-12), 'hedge-fund fees: 2 and 20 with a high-water mark');
  const h2 = A.hedgeFundFees(X.hedgeFundFeesHurdle.in), o2 = X.hedgeFundFeesHurdle.out;
  ok(all(h2.net, o2.net, 1e-11) && near(h2.netGrowth, o2.netGrowth, 1e-12), 'hedge-fund fees: with a hurdle');
  ok(h.netGrowth < h.grossGrowth && h.mgmtFees > 0 && h.perfFees >= 0 && h.hwm.every((m, i) => i === 0 || m >= h.hwm[i - 1]), 'net below gross; the high-water mark never falls');
  const flat = A.hedgeFundFees({ returns: [0.1, -0.1, 0.05], mgmt: 0, perf: 0 });
  ok(all(flat.net, [0.1, -0.1, 0.05], 1e-15), 'no fees: net = gross');
  const f = A.fundOfFundsNet(X.fundOfFundsNet.in);
  ok(all(f.portfolio, X.fundOfFundsNet.out.portfolio, 1e-12) && near(f.netGrowth, X.fundOfFundsNet.out.netGrowth, 1e-12), 'fund of funds: second layer of fees');
}

// ---------------------------------------------------------------- J-curve and pacing
{
  const t = A.takahashiAlexander(X.takahashiAlexander.in), o = X.takahashiAlexander.out;
  ok(all(t.navs, o.navs, 1e-11) && all(t.contributions, o.contributions, 1e-11) && all(t.distributions, o.distributions, 1e-11), 'Takahashi–Alexander');
  const full = A.takahashiAlexander({ ...X.takahashiAlexander.in, contributionRates: [0.25, 0.333, 0.5, 1] });
  ok(near(sum(full.contributions), 100, 1e-12), 'identity: TA contributions sum to the commitment when the last rate is 1');
  ok(Math.abs(full.navs.at(-1)) < 1e-12, 'TA: the fund is fully distributed at the end of its life');
  const cum = full.rows.map((r) => r.cumulativeNet);
  ok(cum[0] < 0 && Math.min(...cum) < cum[0] && cum.at(-1) > 0, 'TA: the J-curve dips, then recovers');
  const s = A.takahashiAlexander(X.takahashiAlexanderStart.in), o2 = X.takahashiAlexanderStart.out;
  ok(all(s.navs, o2.navs, 1e-11) && all(s.distributions, o2.distributions, 1e-11), 'Takahashi–Alexander continuing an existing fund');
}
{
  const p = A.pacing(X.pacing.in);
  ok(all(p.weights, X.pacing.out.weights, 1e-11), 'pacing plan weights');
  const sol = A.pacingSolve({ ...X.pacing.in, mode: 'horizon', horizon: 8, hi: 500 });
  ok(near(sol.plan.rows[7].weight, 0.15, 1e-8), 'pacingSolve: the commitment that hits the target in year 8');
  const pk = A.pacingSolve({ ...X.pacing.in, mode: 'peak', hi: 500 });
  ok(pk.plan.peak <= 0.15 + 1e-8 && pk.commitment <= sol.commitment + 1e-9, 'pacingSolve: never above the target');
  const d = A.denominatorEffect(X.denominatorEffect.in);
  ok(near(d.before, X.denominatorEffect.out.before, 1e-14) && near(d.after, X.denominatorEffect.out.after, 1e-14), 'denominator effect');
}

// ---------------------------------------------------------------- buyouts and venture
{
  const v = A.valueBridge(X.valueBridge.in), o = X.valueBridge.out;
  ok(near(v.total.gain, o.gain) && near(v.total.ebitdaGrowth, o.ebitdaGrowth) && near(v.total.multiple, o.multiple) && near(v.total.deleveraging, o.deleveraging), 'value bridge');
  ok(v.rows.every((r) => near(r.ebitdaGrowth + r.multiple + r.deleveraging, r.gain, 1e-12)), 'identity: each deal\'s bridge adds up to its gain');
  ok(near(v.shares.ebitdaGrowth + v.shares.multiple + v.shares.deleveraging, 1, 1e-12), 'the shares of the gain sum to 1');
  const d = A.dealStats(X.dealStats.in), od = X.dealStats.out;
  ok(near(d.pooled, od.pooled) && near(d.lossRatio, od.lossRatio) && near(d.sd, od.sd, 1e-12) && near(d.median, od.median), 'deal statistics: pooled multiple, loss ratio, dispersion');
}
{
  const c = A.capTable(X.capTable.in), o = X.capTable.out;
  const [seed, a] = c.rounds;
  ok(near(seed.price, o.seedPrice, 1e-12) && near(seed.poolTopUp, o.seedPool, 1e-9) && near(a.price, o.aPrice, 1e-12), 'cap table: prices and pool');
  ok(near(a.shares, o.shares, 1e-9) && near(a.postMoney, o.post, 1e-9), 'cap table: shares and post-money');
  ok(near(a.holders.find((h) => h.name === 'Founders').ownership, o.founders, 1e-12) && near(a.holders.find((h) => h.name === 'Option pool').ownership, o.pool, 1e-12), 'cap table: founders and pool after the A');
  ok(c.rounds.every((r) => near(sum(r.holders.map((h) => h.ownership)), 1, 1e-12)), 'identity: ownership sums to 1 after every round');
  ok(near(seed.holders.find((h) => h.name === 'Option pool').ownership, 0.10, 1e-12), 'the pool is exactly its target after the seed');
}
{
  for (const [V, o] of Object.entries(X.exitWaterfall.out)) {
    const e = A.exitWaterfall({ exitValue: Number(V), ...X.exitWaterfall.in });
    ok(e.classes.every((k, i) => k.converts === o.converts[i] && near(k.payout, o.payout[i], 1e-9)) && near(e.common, o.common, 1e-9), `exit waterfall at ${V}`);
    ok(near(e.total, Number(V), 1e-12), `identity: the exit waterfall pays exactly the exit value (${V})`);
  }
  const p = A.exitWaterfall(X.exitWaterfallParticipating.in);
  ok(near(p.classes[0].payout, X.exitWaterfallParticipating.out.payout, 1e-9) && near(p.common, X.exitWaterfallParticipating.out.common, 1e-9), 'exit waterfall: participating preferred');
  const capd = A.exitWaterfall({ exitValue: 100e6, classes: [{ name: 'A', invested: 8e6, shares: 4e6, participating: true, cap: 2 }], common: 10e6 });
  ok(capd.classes[0].converts && near(capd.classes[0].payout, 100e6 * 4 / 14, 1e-9), 'a capped participating class converts when that pays more than its cap');
  ok(near(capd.total, 100e6, 1e-12), 'capped participating: pays exactly the exit value');
}
{
  const p = A.powerLaw(X.powerLaw.in), o = X.powerLaw.out;
  ok(near(p.multiple, o.multiple) && near(p.topShare, o.topShare) && near(p.belowCost, o.belowCost), 'power law');
  const s = A.survivalAdjusted(X.survivalAdjusted.in), os = X.survivalAdjusted.out;
  ok(near(s.expected, os.expected, 1e-12) && near(s.neededOnSuccess, os.neededOnSuccess, 1e-12), 'survival-adjusted value');
}

// ---------------------------------------------------------------- credit
X.loanYield.in.forEach((inp, i) => {
  const l = A.loanYield(inp);
  ok(near(l.coupon, X.loanYield.out[i].coupon, 1e-14) && near(l.yield, X.loanYield.out[i].yield, 1e-10), `loan yield ${i + 1}${inp.base < inp.floor ? ' (floor binds)' : ''}`);
});
ok(near(A.loanYield({ base: 0.05, spread: 0.02, life: 3 }).yield, 0.07, 1e-12), 'a loan bought at par yields its coupon');
ok(near(A.expectedLoss({ pd: 0.035, recovery: 0.65 }), 0.01225, 1e-15) && near(A.expectedLoss({ pd: 0.02, lgd: 0.4 }), 0.008, 1e-15), 'expected loss = PD × LGD');
{
  const c = A.creditFundReturn(X.creditFundReturn.in), o = X.creditFundReturn.out;
  ok(near(c.asset, o.asset, 1e-14) && near(c.levered, o.levered, 1e-14) && near(c.net, o.net, 1e-14), 'levered credit fund return');
}

// ---------------------------------------------------------------- hedge funds
{
  const f = A.factorRegression(X.factorRegression.in.y, X.factorRegression.in.X), o = X.factorRegression.out;
  ok(near(f.alpha, o.alpha, 1e-10) && near(f.alphaT, o.alphaT, 1e-8) && all(f.betas.map((b) => b.beta), o.betas, 1e-10), 'factor regression: alpha, t and betas');
  ok(near(f.r2, o.r2, 1e-10) && near(f.residualSd, o.residualSd, 1e-10), 'factor regression: R² and residual SD');
  const m = A.mergerArb(X.mergerArb.in), om = X.mergerArb.out;
  ok(near(m.ret, om.ret, 1e-14) && near(m.annualised, om.annualised, 1e-14) && near(m.impliedProbability, om.impliedProbability, 1e-14) && near(m.breakReturn, om.breakReturn, 1e-14), 'merger arbitrage');
  const pv = (m.impliedProbability * (38 + 0.375) + (1 - m.impliedProbability) * (30.5 + 0.375)) / 1.0385 ** 0.5;
  ok(near(pv, 36.90, 1e-12), 'identity: the implied probability reprices the shares');
  const h = X.hfStats.in, oh = X.hfStats.out;
  ok(near(A.sortino(h).ratio, oh.sortino, 1e-10), 'Sortino ratio');
  ok(near(A.skew(h), oh.skew, 1e-10) && near(A.kurtosis(h), oh.kurtosis, 1e-10), 'skew and excess kurtosis (scipy, bias-corrected)');
  ok(near(A.calmar(h).ratio, oh.calmar, 1e-10) && near(A.calmar(h).maxDrawdown, oh.maxDrawdown, 1e-12), 'Calmar ratio');
  ok(near(A.autocorr(h), oh.autocorr1, 1e-12), 'first-order autocorrelation');
}

// ---------------------------------------------------------------- real estate
{
  const p = A.propertyIrr(X.propertyIrr.in), o = X.propertyIrr.out;
  ok(near(p.unleveredIrr, o.unleveredIrr, 1e-10) && near(p.leveredIrr, o.leveredIrr, 1e-10), 'property: unlevered and levered IRR');
  ok(near(p.payment, o.payment, 1e-12) && near(p.balanceAtExit, o.balanceAtExit, 1e-10) && near(p.dscr, o.dscr, 1e-12) && near(p.equityMultiple, o.equityMultiple, 1e-12), 'property: payment, balance, DSCR, multiple');
  ok(p.unleveredIrr > X.propertyIrr.in.loan.rate && p.leveredIrr > p.unleveredIrr, 'identity: levered IRR > unlevered IRR when the unlevered IRR beats the cost of debt');
  const io = A.propertyIrr(X.propertyIrrIO.in);
  ok(near(io.leveredIrr, X.propertyIrrIO.out.leveredIrr, 1e-10), 'property: interest-only loan');
  ok(io.unleveredIrr < 0.0725 && io.leveredIrr < io.unleveredIrr, 'identity: negative leverage when the cost of debt beats the unlevered IRR');
  ok(near(A.capRateValue({ noi: 3.52, cap: 0.055 }), 64, 1e-12) && near(A.noi({ potentialRent: 100, vacancy: 0.05, otherIncome: 2, opex: 30 }), 67, 1e-12), 'cap rate value and NOI');
  ok(near(A.dscr({ noi: 3.52, debtService: 2 }), 1.76) && near(A.debtYield({ noi: 3.52, loan: 35.2 }), 0.1) && near(A.ltv({ loan: 35.2, value: 64 }), 0.55), 'DSCR, debt yield, LTV');
  const r = X.reit.in, or = X.reit.out;
  const f = A.ffo(r);
  ok(near(f, or.ffo) && near(A.affo({ ffo: f, recurringCapex: r.recurringCapex, straightLineRent: r.straightLineRent }), or.affo), 'FFO and AFFO');
  ok(near(A.navPremium(r).nav, or.nav, 1e-12), 'REIT NAV per share');
}

// ---------------------------------------------------------------- commodities and infrastructure
{
  const d = A.futuresReturnDecomposition({ spot0: 6.55, spot1: 6.40, fut0: 6.64, rate: 0.039, T: 0.25 });
  ok(near(1 + d.excess, (1 + d.spot) * (1 + d.roll), 1e-14), 'identity: excess = (1 + spot)(1 + roll) − 1');
  ok(near(d.excess, d.spot + d.roll + d.cross, 1e-14), 'identity: excess = spot + roll + spot × roll');
  ok(d.roll < 0, 'contango: negative roll yield');
  const r = A.rolledFutures(X.rolledFutures.in), o = X.rolledFutures.out;
  ok(near(r.total, o.total, 1e-12) && near(r.roll, o.roll, 1e-12) && near(r.spot, o.spot, 1e-12), 'rolled futures: total, roll and spot');
  ok(near(r.spot + r.roll + r.collateral + r.interaction, r.total, 1e-14), 'rolled futures: the parts plus the interaction make the total');
  const y = A.rollYield(X.rollYield.in);
  ok(near(y.whole, X.rollYield.out.whole, 1e-12) && near(y.pairs[0].roll, X.rollYield.out.first, 1e-12), 'annualised roll yield along the curve');
  const c = A.concessionValue(X.concessionValue.in);
  ok(near(c.value, X.concessionValue.out.value, 1e-11) && near(c.equity, c.value - 120, 1e-12), 'concession value');
  ok(near(c.value, npv(0.07, [0, ...c.flows]), 1e-12), 'concession value = invest.js npv() of its flows');
}

// ---------------------------------------------------------------- smoothing and bias
{
  const g = A.geltnerUnsmooth(X.geltner.in.reported, X.geltner.in.rho);
  ok(all(g, X.geltner.out.unsmoothed, 1e-12), 'Geltner unsmoothing');
  const truth = [0.03, -0.06, 0.05, 0.02, -0.04, 0.07, 0.01];
  ok(all(A.geltnerUnsmooth(A.smooth(truth, 0.6), 0.6), truth.slice(1), 1e-14), 'identity: unsmoothing inverts smoothing');
  ok(near(A.smoothedVolRatio({ rho: 0.6 }).theory, X.geltner.out.theoryRatio, 1e-14) && near(A.smoothedVolRatio({ rho: 0.6 }).theory, 0.5, 1e-14), 'ρ = 0.6 halves the volatility in theory');
  const b = X.bias.in, ob = X.bias.out;
  const s = A.survivorshipBias(b);
  ok(near(s.live, ob.live, 1e-14) && near(s.all, ob.all, 1e-14) && near(s.bias, ob.survivorship, 1e-14), 'survivorship bias (pooled)');
  ok(near(A.survivorshipBias(b, { method: 'funds' }).bias, ob.fundsMethod, 1e-14), 'survivorship bias (fund averages)');
  const bf = A.backfillBias(b);
  ok(near(bf.backfilled, ob.backfilled, 1e-14) && near(bf.reported, ob.reported, 1e-14) && near(bf.bias, ob.backfill, 1e-14), 'backfill bias');
}

// ---------------------------------------------------------------- allocation
{
  const l = A.liquidityCoverage(X.liquidityCoverage.in), o = X.liquidityCoverage.out;
  ok(near(l.available, o.available, 1e-12) && near(l.need, o.need) && near(l.coverage, o.coverage, 1e-12), 'liquidity coverage');
  const ms = A.maxSharpe([0.08, 0.05, 0.03], [[0.03, 0.005, 0], [0.005, 0.01, 0], [0, 0, 0.002]], 0.02);
  ok(Array.isArray(ms) && near(sum(ms), 1, 1e-9), 'portfolio functions are re-exported from core/portfolio.js');
}

console.log(`alts: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
