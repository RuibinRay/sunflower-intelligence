// deals.test.mjs — core/deals.js against an independent NumPy/SciPy implementation (tests/make_fixtures_deals.py) and
// against identities that must hold.
// Run: node tests/deals.test.mjs
import { readFileSync } from 'node:fs';
import * as DL from '../assets/js/core/deals.js';
import { gordon } from '../assets/js/core/valuation.js';
import { blackScholes } from '../assets/js/core/fin.js';

const X = JSON.parse(readFileSync(new URL('./fixtures-deals.json', import.meta.url)));
let pass = 0, fail = 0;
const ok = (c, w) => { if (c) pass++; else { fail++; console.error(`✗ ${w}`); } };
const near = (a, b, tol = 1e-9) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(b));
const sum = (a) => a.reduce((s, x) => s + x, 0);

// ---------------------------------------------------------------- free cash flow and discounting
for (const c of X.fcff) ok(near(DL.fcff(c.in), c.out, 1e-12), `fcff ${JSON.stringify(c.in)}`);
for (const c of X.fcfe) ok(near(DL.fcfe(c.in), c.out, 1e-12), 'fcfe');
for (const c of X.dcf) {
  const r = DL.dcf(c.in), tag = `dcf rate ${JSON.stringify(c.in.rate)} mid ${c.in.mid} offset ${c.in.offset}${c.in.tvTime ? ' tvTime ' + c.in.tvTime : ''}`;
  ok(r.rows.every((row, i) => near(row.pv, c.out.pv[i], 1e-11)), `${tag}: each year's PV`);
  ok(near(r.pvTv, c.out.pvTv, 1e-11) && near(r.value, c.out.value, 1e-11), `${tag}: PV of TV and value`);
  ok(near(r.tvShare, c.out.tvShare, 1e-11), `${tag}: terminal value's share`);
}
{
  const flows = [100, 110, 120];
  const a = DL.dcf({ flows, rate: 0.1, tv: 2000 });
  ok(near(a.value, DL.npv(0.1, [0, 100, 110, 2120]), 1e-12), 'dcf = invest.js npv() of the same flows');
  const b = DL.dcf({ flows, rate: 0.1, tv: 2000, offset: 0.5 });
  ok(near(b.value, a.value * Math.sqrt(1.1), 1e-12), 'half a year into the year: value × (1 + r)^½');
  const m = DL.dcf({ flows, rate: 0.1, tv: 0, mid: true });
  ok(near(m.sumPv, DL.dcf({ flows, rate: 0.1 }).sumPv * Math.sqrt(1.1), 1e-12), 'mid-year flows are worth (1 + r)^½ more');
  const flat = DL.dcf({ flows, rate: [0.1, 0.1, 0.1], tv: 2000, offset: 0.3, mid: true });
  ok(near(flat.value, DL.dcf({ flows, rate: 0.1, tv: 2000, offset: 0.3, mid: true }).value, 1e-12), 'a flat rate path = a single rate');
  ok(DL.dcf({ flows: [], rate: 0.1, tv: 0 }).sumPv === 0, 'no flows: nothing to discount');
}

// APV
for (const c of X.apv) {
  const r = DL.apv(c.in);
  ok(near(r.unlevered, c.out.unlevered, 1e-11) && near(r.taxShields, c.out.taxShields, 1e-11) && near(r.value, c.out.value, 1e-11), `apv tsRate ${c.in.tsRate ?? 'rd'} g ${c.in.g ?? 'none'}`);
}
// Harris–Pettit: with debt at a constant share of value and the shields discounted at ku, FCFF at the WACC, FCFE at the
// cost of equity and APV agree exactly.
{
  const ku = 0.09, rd = 0.06, tax = 0.25, L = 0.3, g = 0.03;
  const flows = [80, 86, 91, 95, 98];
  const W = ku - tax * rd * L, ke = ku + ((ku - rd) * L) / (1 - L);
  const tv = DL.gordonTV({ cf1: flows[4] * (1 + g), r: W, g });
  const firm = DL.dcf({ flows, rate: W, tv });
  const V = [firm.value];
  for (let t = 1; t <= 5; t++) V.push(V[t - 1] * (1 + W) - flows[t - 1]);
  const D = V.map((v) => L * v);
  const fcfe = flows.map((f, i) => DL.fcfe({ fcff: f, interest: rd * D[i], tax, netBorrowing: D[i + 1] - D[i] }));
  const eq = DL.dcf({ flows: fcfe, rate: ke, tv: V[5] - D[5] });
  ok(near(eq.value, V[0] - D[0], 1e-10), 'FCFE at ke = FCFF at the WACC − debt (debt at a constant share of value)');
  // APV with shields at ku: unlevered value + PV(shields), the tail of shields valued like the firm (rate ku, growth g)
  const tvU = DL.gordonTV({ cf1: flows[4] * (1 + g), r: ku, g });
  const shieldsTail = D[5] * rd * tax * (1 + ku) / (ku - g);   // shields on debt growing with the firm, a year in arrears
  const ap = DL.apv({ fcff: flows, ku, tvUnlevered: tvU, tax, rd, debtPath: D, tsRate: ku });
  const apvValue = ap.value + shieldsTail / (1 + ku) ** 5;
  // Harris–Pettit's discrete WACC (ku − T rd L) holds when each year's shield is discounted at ku for one year from
  // the year it is set: so APV is within a fraction of a percent; exactly equal when shields are rebalanced continuously
  ok(Math.abs(apvValue / firm.value - 1) < 0.01, 'APV (shields at ku) is within 1% of the WACC value');
}

// ---------------------------------------------------------------- terminal values
for (const c of X.gordonTV) ok(near(DL.gordonTV(c.in), c.out, 1e-12), 'gordonTV');
ok(near(DL.gordonTV({ cf1: 50, r: 0.1, g: 0.04 }), gordon({ d1: 50, g: 0.04, ke: 0.1 }).value, 0), 'gordonTV is valuation.js gordon()');
ok(Number.isNaN(DL.gordonTV({ cf1: 50, r: 0.03, g: 0.04 })), 'gordonTV: NaN when r ≤ g');
for (const c of X.valueDriverTV) ok(near(DL.valueDriverTV(c.in), c.out, 1e-12), `valueDriverTV g ${c.in.g} RONIC ${c.in.ronic}`);
ok(near(DL.valueDriverTV({ nopat1: 100, g: 0.05, ronic: 0.09, r: 0.09 }), 100 / 0.09, 1e-12) && near(DL.valueDriverTV({ nopat1: 100, g: 0.0, ronic: 0.5, r: 0.09 }), 100 / 0.09, 1e-12), 'value driver: RONIC = r or g = 0 gives NOPAT ÷ r');
ok(Number.isNaN(DL.valueDriverTV({ nopat1: 100, g: 0.1, ronic: 0.2, r: 0.09 })), 'valueDriverTV: NaN when r ≤ g');
for (const c of X.impliedGrowth) ok(near(DL.impliedGrowth(c.in), c.out, 1e-12), 'impliedGrowth');
{
  const tv = DL.gordonTV({ cf1: 100 * 1.025, r: 0.09, g: 0.025 });
  ok(near(DL.impliedGrowth({ tv, r: 0.09, cfN: 100 }), 0.025, 1e-12), 'implied growth inverts the Gordon formula');
  ok(near(DL.reinvestmentRate({ g: 0.03, ronic: 0.12 }), 0.25, 1e-12) && near(DL.impliedMultiple({ tv: 1500, metric: 150 }), 10, 0) && near(DL.tvShare({ pvTv: 75, pvFlows: 25 }), 0.75, 0), 'reinvestment rate, implied multiple, TV share');
}

// ---------------------------------------------------------------- bridge, options, value per share
{
  const b = DL.equityBridge({ ev: 1000, debt: 200, cash: 50, leases: 30, minorities: 20, pensions: 15, associates: 25, preferred: 10, other: 5 });
  ok(near(b.equity, 1000 - 200 + 50 - 30 - 20 - 15 + 25 - 10 - 5, 0) && b.steps.length === 9 && b.netDebt === 150, 'equity bridge');
}
for (const c of X.treasury) ok(near(DL.dilutedShares(c.in), c.out, 1e-12), `treasury stock at $${c.in.price}`);
ok(DL.treasuryStock({ price: 18, shares: 40, options: [{ n: 1, strike: 18 }] }).net === 0, 'an option at the money is not exercised');
for (const c of X.perShare) {
  const r = DL.perShareValue(c.in);
  ok(near(r.perShare, c.out.perShare, 1e-11) && near(r.diluted, c.out.diluted, 1e-11), `value per share (equity ${c.in.equity}) = bisection`);
  ok(near(r.perShare * DL.dilutedShares({ price: r.perShare, shares: c.in.shares, options: c.in.options }), c.in.equity, 1e-11), `value per share × diluted shares at it = equity (${c.in.equity})`);
}
ok(near(DL.perShareValue({ equity: 500, shares: 50 }).perShare, 10, 0), 'no options: equity ÷ shares');
{
  // a strike exactly at the closed-form price: still consistent
  const r = DL.perShareValue({ equity: 40 * 25, shares: 40, options: [{ n: 2, strike: 25 }] });
  ok(near(r.perShare, 25, 1e-12) && r.inTheMoney === 0, 'an option struck exactly at the value is left out (at the money)');
}

// ---------------------------------------------------------------- young, cyclical and distressed
{
  const n = DL.normalisedEarnings({ revenue: 2000, margins: [0.05, 0.10, 0.15] });
  ok(near(n.margin, 0.10, 1e-12) && near(n.earnings, 200, 1e-12), 'normalised earnings: average margin × revenue');
  const a = DL.normalisedEarnings({ earnings: [100, 200, 300], method: 'average', revenue: 2000 });
  ok(near(a.earnings, 200, 1e-12) && near(a.margin, 0.1, 1e-12), 'normalised earnings: average of earnings');
  ok(near(DL.probabilityWeighted({ survival: 0.45, goingConcern: 60, distressSale: 1 }), 27.55, 1e-12), 'probability-weighted value');
  ok(near(DL.probabilityWeighted({ scenarios: [{ p: 0.2, value: 10 }, { p: 0.5, value: 20 }, { p: 0.3, value: 50 }] }), 27, 1e-12), 'probability-weighted scenarios');
}
for (const c of X.equityAsCall) {
  const r = DL.equityAsCall(c.in);
  ok(near(r.equity, c.out.equity, 1e-9) && near(r.debt, c.out.debt, 1e-9), `equity as a call V ${c.in.V} D ${c.in.D}: equity and debt`);
  ok(near(r.yield, c.out.yield, 1e-9) && near(r.spread, c.out.spread, 1e-9) && near(r.pDefault, c.out.pDefault, 1e-9), `equity as a call V ${c.in.V}: yield, spread, default probability`);
  ok(near(r.equity, blackScholes({ S: c.in.V, K: c.in.D, T: c.in.T, r: c.in.r, sigma: c.in.sigma, type: 'call' }).call, 0), 'equity as a call is fin.js blackScholes()');
}

// ---------------------------------------------------------------- multiples
for (const c of X.harmonise) {
  const values = Object.fromEntries(Object.entries(c.in.values).map(([k, v]) => [Number(k), v]));
  ok(near(DL.harmonise({ ...c.in, values }), c.out, 1e-12), `calendarise a ${c.in.fyEnd}-month year end`);
}
ok(DL.harmonise({ fyEnd: 12, values: { 2028: 7 }, year: 2028 }) === 7, 'a December year end is left as it is');
ok(DL.ltm({ fy: 820.8, ytd: 65.8, ytdPrior: 61 }) === 820.8 + 65.8 - 61, 'LTM');
{
  const a = DL.adjustedEbitda({ reported: 150, oneOffs: [{ label: 'x', amount: 12 }, { label: 'y', amount: -6 }], rent: 14, stockPay: 6 });
  ok(a.adjusted === 170 && a.steps.length === 4, 'adjusted EBITDA: one-offs and rent; stock pay not added back by default');
  ok(DL.adjustedEbitda({ reported: 70, stockPay: 6, addBackStockPay: true }).adjusted === 76, 'adjusted EBITDA: stock pay added back when asked');
}
{
  const R = X.regress, peers = R.in.x.map((x, i) => ({ g: x, m: R.in.y[i] }));
  const fit = DL.regressMultiple(peers, 'g', 'm');
  ok(near(fit.intercept, R.out.intercept, 1e-10) && near(fit.slope, R.out.slope, 1e-10), 'regression of a multiple on growth: coefficients = numpy lstsq');
  ok(near(fit.r2, R.out.r2, 1e-10) && near(fit.se, R.out.se, 1e-10), 'regression: R² and standard error');
  ok(near(sum(fit.residuals), 0, 1e-10) && near(fit.predict(0.05), fit.intercept + 0.05 * fit.slope, 0), 'residuals add up to zero; predict()');
  const viaFn = DL.regressMultiple(peers, (p) => p.g, (p) => p.m);
  ok(viaFn.slope === fit.slope, 'regression accepts functions for x and y');
}
{
  const v = DL.impliedValue({ multiple: 9, metric: 127.2, netDebt: 124, claims: 5, shares: 40 });
  ok(near(v.value, 1144.8, 1e-12) && near(v.equity, 1015.8, 1e-12) && near(v.perShare, 1015.8 / 40, 1e-12), 'implied value from an EV multiple');
  ok(near(DL.impliedValue({ multiple: 17, metric: 1.69, basis: 'equity' }).equity, 28.73, 1e-12), 'implied value from a P/E');
}
{
  const S = X.sumOfParts, r = DL.sumOfParts(S.in);
  ok(near(r.ev, S.out.ev, 1e-12) && near(r.equity, S.out.equity, 1e-12) && near(r.perShare, S.out.perShare, 1e-12) && near(r.discount, S.out.discount, 1e-12), 'sum of the parts');
  ok(near(DL.sumOfParts({ segments: [{ value: 500 }, { metric: 10, multiple: 8 }] }).ev, 580, 0), 'sum of the parts: a segment valued directly');
}

// ---------------------------------------------------------------- mergers
for (const c of X.synergy) {
  const r = DL.synergyNpv(c.in);
  ok(near(r.pvCost, c.out.pvCost, 1e-11) && near(r.pvRevenue, c.out.pvRevenue, 1e-11) && near(r.pvIntegration, c.out.pvIntegration, 1e-11), `synergy NPV parts (cost ${c.in.cost}, revenue ${c.in.revenue})`);
  ok(near(r.npv, c.out.npv, 1e-11), `synergy NPV (cost ${c.in.cost}, revenue ${c.in.revenue})`);
}
ok(near(DL.synergyNpv({ cost: 10, tax: 0.25, rate: 0.1 }).npv, 7.5 / 0.1, 1e-12), 'immediate, flat synergies: a perpetuity');
ok(near(DL.premium({ offer: 38, price: 29 }), 9 / 29, 1e-15) && near(DL.exchangeRatio({ offerPrice: 38, acquirerPrice: 19 }), 2, 0) && near(DL.exchangeRatio({ offerPrice: 38, acquirerPrice: 19, stock: 0.5 }), 1, 0), 'premium and exchange ratio');
ok(near(DL.maxPrice({ standalone: 1000, synergies: 200, costs: 20, shares: 40 }).perShare, 29.5, 1e-12), 'maximum price');
for (const c of X.accretion) {
  const r = DL.accretionDilution(c.in), tag = `accretion cash ${c.in.mix.cash} own cash ${c.in.cashUsed}`;
  ok(near(r.eps, c.out.eps, 1e-12) && near(r.accretion, c.out.accretion, 1e-12), `${tag}: EPS and accretion`);
  ok(near(r.newShares, c.out.newShares, 1e-12) && near(r.newDebt, c.out.newDebt, 1e-12) && near(r.ownership.target, c.out.targetOwnership, 1e-12), `${tag}: new shares, new debt, ownership`);
  ok(near(DL.breakevenSynergies(c.in), c.out.breakeven, 1e-10), `${tag}: breakeven synergies`);
  ok(near(DL.accretionDilution({ ...c.in, synergies: DL.breakevenSynergies(c.in) }).accretion, 0, 1e-12), `${tag}: at the breakeven synergies EPS is unchanged`);
}
{
  // the P/E rule: an all-share deal with no synergies or fees is accretive exactly when the acquirer's P/E exceeds the P/E paid
  for (const [pa, pt] of [[20, 15], [12, 18], [15, 15]]) {
    const r = DL.accretionDilution({ acquirer: { netIncome: 100, shares: 100, price: pa }, target: { netIncome: 50, shares: 50 }, offerPrice: pt, tax: 0.25 });
    ok(Math.sign(Math.round(r.accretion * 1e12)) === Math.sign(pa - pt), `P/E rule: acquirer ${pa}× buying at ${pt}×`);
  }
  // all cash: accretive exactly when the after-tax cost of debt is below the earnings yield paid
  for (const rd of [0.05, 0.10]) {
    const r = DL.accretionDilution({ acquirer: { netIncome: 100, shares: 100, price: 20 }, target: { netIncome: 50, shares: 50 }, offerPrice: 15, mix: { cash: 1, stock: 0 }, debtRate: rd, tax: 0.25 });
    ok(Math.sign(r.accretion) === Math.sign(1 / 15 - rd * 0.75), `cash deal at ${rd * 100}%: accretive iff after-tax cost of debt < earnings yield paid`);
  }
}

// ---------------------------------------------------------------- leveraged buyouts
for (const c of X.lbo) {
  const r = DL.lbo(c.in), tag = `LBO EV ${c.in.ev} exit ${c.in.exitMultiple}× in year ${c.in.exitYear}`;
  ok(near(r.uses.total, c.out.uses, 1e-12) && near(r.equityIn, c.out.equityIn, 1e-12), `${tag}: uses and sponsor equity`);
  ok(r.rows.every((row, i) => near(row.debt, c.out.debt[i], 1e-10) && near(row.cash, c.out.cash[i], 1e-10)), `${tag}: debt and cash each year`);
  ok(near(r.equityOut, c.out.equityOut, 1e-10) && near(r.moic, c.out.moic, 1e-10) && near(r.irr, c.out.irr, 1e-10), `${tag}: equity out, MOIC, IRR`);
  ok(near(r.sources.total, r.uses.total, 1e-12), `${tag}: sources = uses`);
  ok(r.rows.every((row) => row.close.every((b) => b >= 0)), `${tag}: balances never negative`);
  ok(near(r.attribution.total, r.gain, 1e-9) || r.equityOut === 0, `${tag}: attribution adds up to the gain`);
  if (r.equityOut > 0) ok(near(DL.irr(r.flows), r.irr, 1e-9), `${tag}: IRR = invest.js irr() of the flows`);
}
{
  const c = X.lbo[3].in, r = DL.lbo(c);
  ok(r.rows.some((row) => row.shortfall), 'a weak plan shows a cash shortfall after the scheduled repayments');
  const wiped = DL.lbo(X.lbo[4].in);
  ok(wiped.equityOut === 0 && wiped.irr === -1, 'an exit below the debt wipes out the sponsor (IRR −100%)');
  const swept = DL.lbo(X.lbo[0].in);
  ok(swept.rows.every((row) => near(row.cash, X.lbo[0].in.minCash, 1e-9)), 'a full sweep keeps cash at the minimum');
  ok(swept.rows.every((row) => row.close[1] === swept.rows[0].open[1]), 'the notes (no sweep, no amortisation) stay outstanding');
}
for (const c of X.maxEntry) {
  const r = DL.maxEntryForIrr(c.in);
  ok(near(r.entryMultiple, c.out, 1e-9), `highest entry multiple for ${c.in.targetIrr * 100}% = brentq`);
  ok(near(r.result.irr, c.in.targetIrr, 1e-9), `at it the IRR is ${c.in.targetIrr * 100}%`);
}
ok(Number.isNaN(DL.maxEntryForIrr({ ...X.maxEntry[0].in, targetIrr: -0.5 }).entryMultiple), 'an IRR no multiple up to 40× falls to: NaN');

// ---------------------------------------------------------------- distress
for (const c of X.altman) ok(near(DL.altmanZ(c.in).z, c.out, 1e-12), `Altman Z ${c.out.toFixed(2)}`);
ok(DL.altmanZ(X.altman[2].in).zone === 'safe' && DL.altmanZ(X.altman[1].in).zone === 'distress' && DL.altmanZ(X.altman[0].in).zone === 'grey', 'Altman zones');
for (const c of X.priority) {
  const r = DL.absolutePriority(c.in.value, c.in.claims, { deficiencyRank: c.in.deficiencyRank });
  ok(r.rows.every((row, i) => near(row.recovery, c.out[i], 1e-11)), `absolute priority at value ${c.in.value} (deficiency rank ${c.in.deficiencyRank})`);
  ok(near(sum(r.rows.map((x) => x.recovery)), c.in.value, 1e-11), `absolute priority at ${c.in.value}: everything is distributed`);
  ok(r.rows.every((x) => x.equity || x.recovery <= x.claim + 1e-9), `absolute priority at ${c.in.value}: no class gets more than its claim`);
}
{
  // a junior class is paid only when every senior class is paid in full
  const r = DL.absolutePriority(700, X.priority[0].in.claims);
  const rate = Object.fromEntries(r.byRank.map((b) => [b.rank, b.rate]));
  ok(rate[1] === 1 || !(rate[2] > 0), 'rank 2 is paid only after rank 1 in full');
  const none = DL.absolutePriority(50, [{ class: 'A', amount: 100 }]);
  ok(near(none.undistributed, 0, 0) && near(none.rows[0].rate, 0.5, 1e-15), 'no equity class: the senior class takes all');
}
{
  const D = X.debtForEquity, r = DL.debtForEquity(D.in);
  ok(near(r.equity, D.out.equity, 1e-12) && r.rows.every((row, i) => near(row.shares, D.out.shares[i], 1e-12)) && near(r.pricePerShare, D.out.pricePerShare, 1e-12), 'debt for equity: new equity and shares');
  ok(near(sum(r.rows.map((x) => x.share)), 1, 1e-12), 'debt for equity: ownership adds up to 1');
}
for (const c of X.exchange) {
  const r = DL.exchangeOffer(c.in);
  ok(r.succeeds === c.out.succeeds && near(r.holdoutGain, c.out.holdoutGain, 1e-12) && near(r.valueToBondholders, c.out.valueToBondholders, 1e-12), `exchange offer at ${c.in.participation * 100}% participation`);
  ok(c.out.debtAfter === null ? Number.isNaN(r.debtAfter) : near(r.debtAfter, c.out.debtAfter, 1e-12), `exchange offer at ${c.in.participation * 100}%: debt left`);
}

console.log(fail ? `${fail} failed, ${pass} passed` : `${pass}/${pass} deals checks passed`);
process.exit(fail ? 1 : 0);
