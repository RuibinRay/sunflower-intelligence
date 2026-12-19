// f11-m1.test.mjs — F11 module 1 (Private markets and how funds work): every claim the three lessons make about the
// case holds, the engine does what the lessons say, and the widgets reproduce the lessons' figures at their defaults.
// Run: node tests/f11-m1.test.mjs
import * as C from '../assets/js/data/study/f11/case.js';
import * as AL from '../assets/js/core/alts.js';
import WA from '../assets/js/data/study/f11/what-makes-an-investment-alternative.js';
import FS from '../assets/js/data/study/f11/fund-structures-fees-and-carry.js';
import MR from '../assets/js/data/study/f11/measuring-private-returns.js';
import * as WAX from '../assets/js/data/study/f11/what-makes-an-investment-alternative.ex.js';
import * as FSX from '../assets/js/data/study/f11/fund-structures-fees-and-carry.ex.js';
import * as MRX from '../assets/js/data/study/f11/measuring-private-returns.ex.js';

let pass = 0, fail = 0;
const ok = (cond, what) => { if (cond) pass++; else { fail++; console.error(`✗ ${what}`); } };
const near = (a, b, tol = 1e-6) => Math.abs(a - b) <= tol;
const defaults = (w) => Object.fromEntries(w.inputs.map((i) => [i.id, i.value]));
const run = (w, over = {}) => w.compute({ ...defaults(w), ...over });
const D = C.DERIVED, NF = C.NORTHFIELD, IB = C.IRONBRIDGE, I = D.ironbridge, LK = D.larkspur, T = NF.total;
const cls = Object.fromEntries(NF.classes.map((c) => [c.id, c]));
const text = (L) => JSON.stringify(L);
const idx = C.MARKET_INDEX;

// ---------------------------------------------------------------- lesson 1: what makes an investment alternative
const gap = (id) => (cls[id].actual - cls[id].policy) * T;
ok([['buyouts', 60], ['venture', 24], ['realEstate', 12], ['privateCredit', -12], ['realAssets', -24], ['publicEquity', -24], ['bonds', -36]].every(([id, g]) => near(gap(id), g, 1e-6)), 'weight gaps: buyouts +60, venture +24, real estate +12, credit −12, real assets −24, public equity −24, bonds −36');
ok(gap('buyouts') > 0 && gap('venture') > 0 && gap('bonds') < 0, 'Northfield is overweight private equity and underweight bonds');
const altShare = NF.classes.filter((c) => !['publicEquity', 'bonds', 'cash'].includes(c.id)).reduce((s, c) => s + c.actual, 0);
ok(near(altShare * T, 1380, 1e-6) && near(altShare, 0.575, 1e-9), 'alternatives are $1,380m, 57.5% of the endowment');
ok(near(D.northfield.privateValue, 1008, 1e-6) && near(D.northfield.privateValue / T, 0.42, 1e-9), 'illiquid private holdings $1,008m (42.0%), excluding the listed REIT and commodity funds');
ok(near(NF.classes.reduce((s, c) => s + (c.unfunded ?? 0), 0), 500, 1e-9) && near(D.northfield.unfunded, 500, 1e-9), 'unfunded commitments $500m');
ok(near(NF.spendingRate * NF.trailingAverage, 102.6, 0.05), 'spending $102.6m a year');
const insensitive = cls.bonds.actual + cls.cash.actual + cls.hedgeFunds.actual;
ok(near(insensitive, 0.255, 1e-9) && insensitive < 0.30, 'Northfield’s market-insensitive assets, 25.5%, are below Yale’s 30% minimum');
ok(D.northfield.privateValue / T < 0.50, 'Northfield’s illiquid share is within Yale’s 50% cap');
ok(near(0.23 + 0.215 + 0.165 + 0.10 + 0.055, 0.765, 1e-12) && altShare < 0.765, 'Yale’s alternatives (76.5%) exceed Northfield’s (57.5%)');
const rm = C.MARKET.rf + C.MARKET.mrp, rp = rm + 0.03, disc = 1 - IB.secondaryBid;
ok(near(rm, 0.1033, 1e-9) && near(disc, 0.10, 1e-12), 'listed return 10.33%; secondary discount 10%');
const be = Math.log(1 / (1 - disc)) / Math.log((1 + rp) / (1 + rm));
ok(near(be, 3.9, 0.05) && be < 5, 'break-even holding period 3.9 years, under five');
ok(near(((1 + rp) * (1 - disc) ** 0.2 - 1) * 100, 10.97, 0.005) && (1 + rp) * (1 - disc) ** 0.2 - 1 > rm, 'sold in year 5 earns 10.97%, still above the listed 10.33%');
ok((1 + rp) * (1 - disc) - 1 < rm, 'sold after one year, the private investment trails the listed market');
ok(near(I.navNorthfield, 14.69, 0.005) && near((1 - IB.secondaryBid) * I.navNorthfield, 1.47, 0.005), 'Ironbridge NAV $14.69m; a sale at the bid loses $1.47m');
ok(D.smoothing.re.volReported < D.smoothing.re.volUnsmoothed && D.smoothing.re.volUnsmoothed < D.smoothing.re.volReit, 'Ashgrove: reported vol < unsmoothed vol < REIT vol (SIMULATED)');
ok(near(D.smoothing.re.volReported, 0.051, 0.0005) && near(D.smoothing.re.volReit, 0.191, 0.0005) && near(D.smoothing.re.volUnsmoothed, 0.100, 0.0005), 'Ashgrove 5.1%, REIT 19.1%, unsmoothed 10.0%');
ok(run(WAX.widgets['wa-lockup']).headline.value === '10.97%', 'wa-lockup default headline 10.97%');

// ---------------------------------------------------------------- lesson 2: fund structures, fees and carry
const F = I.fund, L = I.lp.liquidation, R = I.lp.realised;
ok(near(I.share, 0.02, 1e-12), 'Northfield owns 2% of Ironbridge IV');
ok(near(F.contributions[0].amount, 387.45, 1e-9) && F.contributions[0].deals === 380 && near(F.contributions[0].fee, 7.45, 1e-9), 'first call $387.45m = $380m Halden + $7.45m fee');
ok(near(F.fees.rows[0].fee, 11.25 - 3.8, 1e-9) && near(F.fees.rows[1].fee, 11.25 - 1.6, 1e-9), 'commitment fee $11.25m a quarter less offsets');
ok(F.fees.rows.slice(0, 20).every((r) => near(r.rate * r.base / 4, 11.25, 1e-9)), 'twenty quarters of 2% on $2,250m');
ok(near(F.fees.rows[20].fee, 0.015 * 1325 / 4, 1e-9), 'after the step-down: 1.5% of the $1,325m still invested, $4.97m a quarter');
ok(near(F.fees.grossTotal, 290.76, 0.005) && near(F.fees.offsetTotal, 18.65, 1e-9) && near(F.fees.total, 272.11, 0.005), 'fees $290.76m gross, $18.65m offsets, $272.11m net');
ok(near(F.fees.total / IB.size, 0.121, 0.0005), 'fees are 12.1% of commitments');
ok(near(I.contributedFund, 2137.11, 0.005) && near(I.contributedFund / IB.size, 0.95, 0.0005), 'called $2,137.1m, 95.0% of commitments');
ok(near(R.distributed, 2817.5, 1e-9) && R.distributed > I.contributedFund, 'distributed $2,817.5m, more than was called');
ok(I.carryPaid === 0 && R.gp === 0, 'no carry paid to the GP so far');
ok(R.rows.find((r) => r.date === '2025-12-31').preferred > 0 && near(R.rows.find((r) => r.date === '2025-12-31').preferred, 257.31, 0.005), 'Corvane’s distribution moves into the preferred return ($257.31m)');
ok(near(L.rows.at(-1).preferred, 115.0, 0.05), 'the LPs are still owed $115.0m of capital and preferred return');
ok(near(L.gp / L.profit, 0.2, 1e-9) && near(L.gp, 353.68, 0.005), 'with a full catch-up the GP ends with exactly 20%: $353.7m');
ok(near(L.tiers.catchUpGp, 198.85, 0.005) && near(L.tiers.splitLp, 619.32, 0.005) && near(L.tiers.splitGp, 154.83, 0.005), 'catch-up $198.85m; split $619.3m / $154.8m');
ok(near(L.lp + L.gp, L.distributed, 1e-9) && near(L.distributed, 3905.5, 1e-9), 'every dollar distributed goes to an LP or the GP');
ok(near(L.tiers.returnOfCapital + L.tiers.preferred, 2932.5, 0.005), 'LPs’ capital and preferred return $2,932.5m');
ok(near(I.navNorthfield, I.share * L.rows.at(-1).lp, 1e-9) && near(I.share * I.accruedCarry, 7.07, 0.005), 'Northfield’s NAV is its share of the LPs’ sale proceeds, after $7.07m of accrued carry');
ok(I.grossToNet.grossIrr > I.grossToNet.netIrr && I.grossToNet.grossMoic > I.grossToNet.netTvpi, 'net is below gross');
ok(near(I.grossToNet.grossIrr, 0.15364, 0.00001) && near(I.grossToNet.netIrr, 0.11398, 0.00001), 'gross IRR 15.36%, net 11.40%');
// European against American on the deals' own flows
const deals = IB.deals.map((d) => ({ name: d.name, contributions: [{ date: d.entry, amount: d.equity0 }], distributions: [{ date: d.exit ?? C.REPORTING_DATE, amount: d.equity1 }] }));
const wf = { pref: IB.terms.pref, catchUp: IB.terms.catchUp, carry: IB.terms.carry };
const eu = AL.waterfall({ contributions: deals.flatMap((d) => d.contributions), distributions: deals.flatMap((d) => d.distributions), ...wf });
const am = AL.waterfall({ deals, style: 'american', ...wf });
ok(am.gp > eu.gp && near(am.clawback, am.gp - eu.gp, 1e-6) && near(am.clawback, 55.0, 0.05), 'deal by deal pays the GP $55.0m more, all of it subject to clawback');
ok(near(eu.gp, 408.1, 0.05) && near(am.gp, 463.1, 0.05), 'whole fund $408.1m against deal by deal $463.1m');
ok(am.deals.filter((d) => d.gp === 0).map((d) => d.name).sort().join() === 'Brackwater Foods,Fenwick Retail', 'Fenwick and Brackwater earn no carry deal by deal');
ok(am.deals.find((d) => d.name === 'Ostler Industrial').gp < 0.2 * (421 - 240), 'Ostler’s catch-up is incomplete');
const real = deals.filter((d) => IB.deals.find((x) => x.name === d.name).exit);
const amR = AL.waterfall({ deals: real, style: 'american', ...wf });
const euR = AL.waterfall({ contributions: deals.flatMap((d) => d.contributions), distributions: real.flatMap((d) => d.distributions), ...wf });
ok(near(amR.gp, 367.5, 0.05) && near(euR.gp, 190.5, 0.05), 'by June 2026: $367.5m deal by deal against $190.5m whole fund');
// the hedge-fund high-water mark
const hf = AL.hedgeFundFees({ returns: [0.2, -0.1, 0.15], mgmt: 0.02, perf: 0.2, hwm: true, crystallise: 1, perYear: 1 });
const hfNo = AL.hedgeFundFees({ returns: [0.2, -0.1, 0.15], mgmt: 0.02, perf: 0.2, hwm: false, crystallise: 1, perYear: 1 });
ok(near(hf.nav[1], 1.144, 1e-9) && near(hf.nav[3], 1.13759, 0.00001) && hf.nav[3] < hf.nav[1], 'HWM example: $114.40 after year 1; $113.76 after year 3, below the mark');
ok(hf.perfCrystallised[2].fee === 0 && near(hfNo.perfCrystallised[2].fee * 100, 2.62, 0.005), 'no performance fee in year 3; $2.62 without a high-water mark');
// the widget
const fw = FSX.widgets['fs-waterfall'];
ok(/^\$353\.7 million \(20\.0% of the profit\)$/.test(run(fw).headline.value), 'fs-waterfall default headline: $353.7m, 20.0%');
ok(run(fw).rows.find((r) => /Northfield: NAV/.test(r[0]))[1] === '$14.69 million', 'fs-waterfall default Northfield NAV $14.69m');
ok(run(fw).rows.find((r) => /net TVPI/.test(r[0]))[1] === '1.66×; 11.40%', 'fs-waterfall default net TVPI 1.66×, IRR 11.40%');
ok(/^\$194\.6 million \(11\.0%/.test(run(fw, { cu: 0 }).headline.value), 'without a catch-up the GP gets $194.6m, 11.0% of the profit');
ok(/^\$0\.0 million/.test(run(fw, { sale: 0 }).headline.value), 'with the unsold companies worth nothing, no carry');
ok(FSX.widgets['fs-fees'].series[0].values.length === 39 && near(FSX.widgets['fs-fees'].series[0].values.reduce((s, x) => s + x, 0), 272.11, 0.05), 'fs-fees: 39 quarters summing to $272.1m');

// ---------------------------------------------------------------- lesson 3: measuring private returns
const IM = I.multiples, LM = LK.multiples;
ok(near(IM.dpi + IM.rvpi, IM.tvpi, 1e-12) && near(LM.dpi + LM.rvpi, LM.tvpi, 1e-12), 'DPI + RVPI = TVPI for both funds');
ok(near(IM.tvpi, 1.66, 0.005) && near(IM.dpi, 1.32, 0.005) && near(LM.tvpi, 2.14, 0.005) && near(LM.dpi, 1.30, 0.005), 'Ironbridge 1.66× (DPI 1.32×), Larkspur 2.14× (DPI 1.30×)');
ok(IM.dpi > 1 && LM.dpi > 1, 'both funds have returned more cash than Northfield paid in');
ok(LM.unrealisedShare > IM.unrealisedShare && near(IM.unrealisedShare, 0.207, 0.0005) && near(LM.unrealisedShare, 0.391, 0.0005), 'Larkspur’s value is more unrealised (39.1% against 20.7%)');
const held = C.LARKSPUR.companies.filter((c) => c.status === 'held');
ok(held.find((c) => c.name === 'Sablewood').value > 0.5 * held.reduce((s, c) => s + c.value, 0), 'Sablewood is most of Larkspur’s unrealised value');
const BO = C.BENCHMARKS.buyout2019, VC = C.BENCHMARKS.venture2018;
ok(I.irr > BO.irr.median && I.irr < BO.irr.q1 && IM.tvpi > BO.tvpi.median && IM.tvpi < BO.tvpi.q1, 'Ironbridge second quartile on IRR and TVPI');
ok(LM.tvpi > VC.tvpi.q1 && LK.irr > VC.irr.median && LK.irr < VC.irr.q1, 'Larkspur top quartile on TVPI, second on IRR');
const ks = AL.ksPme({ flows: I.lp.flows, nav: I.lp.nav, index: idx }), lks = AL.ksPme({ flows: LK.lp.flows, nav: LK.lp.nav, index: idx });
ok(ks.pme > 1 && lks.pme > 1 && near(ks.pme, 1.58, 0.005) && near(lks.pme, 1.63, 0.005), 'both beat the index: KS-PME 1.58 and 1.63');
ok(near(I.pme.directAlpha, 0.1140, 0.00005) && near(LK.pme.directAlpha, 0.0802, 0.00005), 'direct alpha 11.40% and 8.02%');
ok(LK.pme.directAlpha < LK.irr, 'Larkspur’s outperformance (direct alpha) is well below its IRR');
const lkLn = AL.lnPme({ flows: LK.lp.flows, nav: LK.lp.nav, index: idx });
ok(I.pme.lnNav < 0 && lkLn.negativeNav && near(I.pme.lnNav, -27.80, 0.005) && near(lkLn.lnNav, -4.57, 0.005), 'Long–Nickels gives a negative index position for both funds (−$27.80m and −$4.57m)');
ok(idx['2019-12-31'] > idx['2024-06-30'] && near(Math.min(...Object.entries(idx).filter(([d]) => d >= '2019-12-31').map(([, v]) => v)), 196.5, 0.05), 'the index was lower when Halden was sold than at the first call; its low was 196.5');
// the J-curve
const jc = (flows) => { const by = {}; flows.forEach((f) => { by[f.date] = (by[f.date] ?? 0) + f.cf; }); let c = 0, low = 0, lowD, back = null; for (const d of Object.keys(by).sort()) { c += by[d]; if (c < low) { low = c; lowD = d; } if (back === null && low < 0 && c >= 0) back = d; } return { low, lowD, back }; };
const ij = jc(I.lp.flows), lj = jc(LK.lp.flows);
ok(near(ij.low, -40.58, 0.005) && ij.lowD === '2024-03-31' && ij.back === '2025-12-31', 'Ironbridge J-curve: −$40.58m in March 2024, back in December 2025');
ok(near(lj.low, -17.97, 0.005) && lj.lowD === '2023-03-31' && lj.back === '2026-09-30', 'Larkspur J-curve: −$17.97m in March 2023, back in September 2026 with Quillfeather');
ok(C.LARKSPUR.companies.find((c) => c.name === 'Quillfeather').exit === '2026-09-30', 'Quillfeather sold in September 2026');
// timing, subscription lines, TWR against MWR
ok(near((2 ** (1 / 3) - 1) * 100, 25.99, 0.005) && near((2 ** 0.125 - 1) * 100, 9.05, 0.005), '2.0× over 3 years 25.99%, over 8 years 9.05%');
ok((180 / 106) ** (1 / 3) - 1 > 1.8 ** 0.25 - 1 && 180 / 106 < 1.8, 'a subscription line raises the IRR and lowers the multiple');
const tw = AL.twr({ nav: [100, 320, 288], contributions: [100, 200, 0], distributions: [0, 0, 0], perYear: 1 });
ok(near(tw.twr, 0.0392, 0.00005) && near(tw.mwr, -0.0302, 0.00005), 'TWR 3.92% against MWR −3.02%');
// the widgets
const tm = MRX.widgets['mr-timing'];
ok(run(tm).headline.value === '15.36%' && near(I.grossToNet.grossIrr * 100, 15.36, 0.005), 'mr-timing default: gross IRR 15.36%, the lesson’s figure');
ok(run(tm).rows.find((r) => /MOIC/.test(r[0]))[1] === '2.09×' && run(tm, { shift: -4 }).rows.find((r) => /MOIC/.test(r[0]))[1] === '2.09×', 'moving the sale leaves the multiple at 2.09×');
ok(run(tm, { shift: -4 }).headline.value === '16.89%' && run(tm, { shift: 4 }).headline.value === '14.23%', 'a year earlier 16.89%, a year later 14.23%');
ok(run(tm).rows.find((r) => /KS-PME/.test(r[0]))[1] === '1.93' && run(tm, { shift: -4 }).rows.find((r) => /KS-PME/.test(r[0]))[1] === '1.79', 'gross KS-PME 1.93; 1.79 a year earlier');
const jw = MRX.widgets['mr-jcurve'];
ok(near(Math.min(...jw.series[0].values), -40.58, 0.005) && Math.min(...jw.series[1].values) === -17.97, 'mr-jcurve troughs match the lesson');

// ---------------------------------------------------------------- the lessons' text
ok(/second quartile/.test(text(MR)) && /top quartile on TVPI/.test(text(MR)), 'measuring-private-returns states both quartile results');
ok(!/Calder|CALDER|FUND_III|NORTHFIELD_PACING/.test(text(WA) + text(FS) + text(MR)), 'no project material in the lessons');
ok([WA, MR].every((L) => /SIMULATED/.test(text(L))) && /SIMULATED/.test(text(MRX.widgets)), 'simulated series are labelled SIMULATED (fund-structures uses none)');

// ---------------------------------------------------------------- every exercise's answer agrees with its check; every check holds
for (const [name, X] of [['wa', WAX], ['fs', FSX], ['mr', MRX]])
  for (const it of [...X.guided, ...X.independent, ...X.check])
    for (const x of it.type === 'steps' ? it.steps : [it]) if (x.check) ok(Math.abs(x.check() - x.answer) <= (x.tol ?? 0.005), `${name} ${x.id}: answer agrees with check`);
for (const L of [WA, FS, MR]) {
  ok(L.checks.every((c) => Math.abs(c.value - c.shown) <= (c.tol ?? 0.005) + 1e-12), `${L.slug}: every shown figure matches its recomputation`);
  ok(L.references.every((r) => r.checked === '2026-12-19'), `${L.slug}: every reference opened`);
}

console.log(fail ? `${fail} failed, ${pass} passed` : `${pass}/${pass} F11 module 1 checks passed`);
process.exit(fail ? 1 : 0);
