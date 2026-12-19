// f11-m3.test.mjs — F11 module 3 (Hedge funds and real assets): every claim the three lessons make about the case
// holds, the engine does what the lessons say, and the widgets reproduce the lessons' figures at their defaults.
// Run: node tests/f11-m3.test.mjs
import * as C from '../assets/js/data/study/f11/case.js';
import * as AL from '../assets/js/core/alts.js';
import HF from '../assets/js/data/study/f11/hedge-fund-strategies.js';
import RE from '../assets/js/data/study/f11/real-estate.js';
import CI from '../assets/js/data/study/f11/commodities-and-infrastructure.js';
import * as HFX from '../assets/js/data/study/f11/hedge-fund-strategies.ex.js';
import * as REX from '../assets/js/data/study/f11/real-estate.ex.js';
import * as CIX from '../assets/js/data/study/f11/commodities-and-infrastructure.ex.js';

let pass = 0, fail = 0;
const ok = (cond, what) => { if (cond) pass++; else { fail++; console.error(`✗ ${what}`); } };
const near = (a, b, tol = 1e-6) => Math.abs(a - b) <= tol;
const D = C.DERIVED;
const defaults = (w) => Object.fromEntries(w.inputs.map((i) => [i.id, i.value]));
const run = (w, over = {}) => w.compute({ ...defaults(w), ...over });
const text = (L) => JSON.stringify([L.concept, L.theory, L.application, L.examples, L.summary, L.mistakes]);

// ---------------------------------------------------------------- lesson 1: hedge-fund strategies
const H = D.hedgeFunds, S = H.stats, REG = H.regression, ARB = H.kittiwake, HFS = C.HEDGE_FUNDS;
ok(HFS.saltire.northfield + HFS.kittiwake.northfield + HFS.meridian.northfield === 288, 'the three funds are $288m');
ok(near(288 / C.NORTHFIELD.total, C.NORTHFIELD.classes.find((c) => c.id === 'hedgeFunds').actual, 1e-12), '$288m is the 12% hedge-fund weight');
ok(near((HFS.saltire.gross + HFS.saltire.netLong) / 2, 1.0, 1e-12) && near((HFS.saltire.gross - HFS.saltire.netLong) / 2, 0.6, 1e-12), 'Saltire: 100% long, 60% short');
// Saltire is mostly beta
ok(Math.abs(REG.saltire.betas[0].beta - HFS.saltire.netLong) < 0.05, 'Saltire’s market beta is close to its 40% net exposure');
ok(REG.saltire.betas[0].t > 5 && Math.abs(REG.saltire.alphaT) < 2, 'Saltire: beta clearly estimated, alpha not significant');
ok(REG.saltire.r2 > REG.kittiwake.r2 && REG.kittiwake.r2 > REG.meridian.r2 && REG.meridian.r2 < 0.1, 'R²: Saltire > Kittiwake > Meridian (almost nothing)');
ok(REG.kittiwake.betas[0].beta > 0 && REG.kittiwake.betas[0].t > 2, 'Kittiwake has a small but real market beta');
const i0 = C.MONTHS.indexOf('2023-01');
const rep = C.SERIES.bills.slice(i0).map((b, t) => b + REG.saltire.betas[0].beta * (C.SERIES.market[i0 + t] - b));
const repYr = AL.annualise.geometric(AL.geometric(rep));
ok(repYr < S.saltire.mean && near(S.saltire.mean - repYr, REG.saltire.alphaYear, 0.005), 'Saltire beats its beta replica by about its alpha');
ok(H.feeDrag.saltire > 0.04 && H.feeDrag.saltire > H.gross.saltire.mean / 3 - 0.001, 'Saltire’s fees take about a third of its gross return');
ok(H.feeDrag.saltire > H.feeDrag.meridian && H.feeDrag.meridian > H.feeDrag.kittiwake, 'fee drag: Saltire > Meridian > Kittiwake');
// merger arbitrage
ok(near(ARB.ret, (38.375 / 36.9) - 1, 1e-12) && near(ARB.annualised, 0.0809, 0.0001), 'Kittiwake: 4.00% if completed, 8.09% a year');
ok(near(ARB.impliedProbability, 0.898, 0.001) && near(ARB.breakReturn, -0.1633, 0.0001), 'implied probability 89.8%, break −16.3%');
ok(ARB.annualised > C.SHORT_RATE, 'the annualised spread beats the short rate');
const pUnd = AL.mergerArb({ ...C.KITTIWAKE_POSITION, fallback: C.KITTIWAKE_POSITION.undisturbed }).impliedProbability;
ok(pUnd > ARB.impliedProbability, 'a lower fallback price implies a higher completion probability');
const expAtP = (p) => (p * (38.375) + (1 - p) * 30.875) / 36.9;
ok(near(expAtP(ARB.impliedProbability), (1 + C.SHORT_RATE) ** ARB.years, 1e-9), 'at the implied probability the expected return is the short rate');
// tail risk
ok(S.kittiwake.skew < -1 && S.kittiwake.kurtosis > 5 && S.kittiwake.vol < S.saltire.vol, 'Kittiwake: low volatility, negative skew, fat tails');
ok(S.kittiwake.sortino > S.saltire.sortino && S.kittiwake.sortino > S.meridian.sortino, 'Kittiwake has the highest Sortino ratio');
ok(S.kittiwake.crisis < -0.04 && Math.abs(S.kittiwake.crisis - S.saltire.crisis) < 0.002, 'Kittiwake lost as much as Saltire in October 2028');
ok(S.meridian.crisis > 0 && S.meridian.skew > 0 && S.meridian.sharpe < S.kittiwake.sharpe && S.meridian.vol > S.saltire.vol, 'Meridian: gained in the crisis, positive skew, lowest Sharpe, most volatile');
ok(S.market.crisis < -0.10, 'the market fell more than 10% in October 2028');
const direct = C.HF_NET.saltire.map((_, t) => ['saltire', 'kittiwake', 'meridian'].reduce((s, id) => s + HFS[id].northfield / 288 * C.HF_NET[id][t], 0));
ok(S.fundOfFunds.mean < AL.annualise.geometric(AL.geometric(direct)), 'the fund of funds returns less than the direct portfolio');
ok(near(H.fofExtraFee, 0.0168, 0.0005), 'the fund of funds costs about 1.7 points a year');
// the fee example
const ex = AL.hedgeFundFees({ returns: [0.25, -0.2, 0.3], mgmt: 0.02, perf: 0.2, hwm: true, crystallise: 1, perYear: 1 });
ok(near(ex.nav[3] * 100, 118.21, 0.005) && near(ex.perfFees * 100, 4.6, 1e-9), 'fee example: $118.21m after three years, $4.60m of performance fees');
ok(ex.perfCrystallised[2].fee === 0, 'fee example: no performance fee in year 3 (below the high-water mark)');
const hf = run(HFX.widgets['hf-fees']);
ok(hf.headline.value === '$118.21', 'hf-fees default shows $118.21');
ok(run(HFX.widgets['hf-fees'], { hwm: 0 }).headline.value !== '$118.21', 'hf-fees without a high-water mark charges more');
const arbW = run(HFX.widgets['hf-arb']);
ok(arbW.headline.value === `${(ARB.impliedProbability * 100).toFixed(1)}%` && arbW.headline.value === '89.8%', 'hf-arb default shows 89.8%');
ok(/LTCM|Long-Term Capital/.test(text(HF)) && /SIMULATED/.test(text(HF)), 'LTCM is discussed; simulated data are labelled');

// ---------------------------------------------------------------- lesson 2: real estate
const R = D.riverside, I = R.irr;
ok(near(R.goingInCap, 0.055, 1e-12), 'Riverside: 5.5% going-in cap rate');
ok(near(I.unleveredIrr, 0.0691, 0.0001) && near(I.leveredIrr, 0.0788, 0.0001), 'unlevered 6.91%, levered 7.88%');
ok(I.leveredIrr > I.unleveredIrr && I.unleveredIrr > C.RIVERSIDE.loan.rate, 'positive leverage: the building earns more than the 5.95% debt');
ok(I.cashOnCash < R.goingInCap && I.constant > R.goingInCap, 'but the loan constant exceeds the cap rate, so year-1 cash-on-cash is lower');
ok(R.highRate.leveredIrr < R.highRate.unleveredIrr, 'at 7.50% the leverage is negative');
ok(R.highRate.dscr < 1.25 && I.dscr > 1.25 && I.ltv <= 0.65, 'DSCR covenant met at 5.95%, breached at 7.50%; LTV within 65%');
ok(near(I.debtYield, 0.10, 1e-12), 'debt yield 10%');
ok(R.sameCap.unleveredIrr > I.unleveredIrr, 'selling at the going-in cap rate would raise the IRR');
const noCost = AL.propertyIrr({ price: 64, noiPath: R.noiPath, exitCap: 0.055, years: 7 });
ok(near(noCost.unleveredIrr, 0.085, 1e-6), 'no costs and a constant cap: IRR = cap rate + growth = 8.5%');
const CD = D.calloway;
ok(CD.ffo === 345 && CD.affo === 290 && near(CD.priceToFfo, 16, 1e-9), 'Calloway: FFO $345m, AFFO $290m, P/FFO 16');
ok(CD.premium < 0 && near(CD.premium, -0.0472, 0.0001) && CD.impliedCap > C.CALLOWAY.cap && CD.impliedCap > R.goingInCap, 'Calloway trades at a 4.7% discount; implied cap above 5.75% and Riverside’s 5.5%');
ok(C.CALLOWAY.dps < CD.affoPerShare, 'Calloway’s dividend is covered by AFFO');
ok(D.smoothing.re.volReit > 3 * D.smoothing.re.volReported && D.smoothing.re.corrReitReported < 0.6, 'the REIT index is far more volatile than Ashgrove; correlation only 0.53');
ok(near(C.REAL_ESTATE_HOLDINGS.ashgrove + C.REAL_ESTATE_HOLDINGS.riversideEquity + C.REAL_ESTATE_HOLDINGS.reitFund.value, 228, 0.5), 'real estate is $228m');
const rw = run(REX.widgets['re-riverside']);
ok(rw.headline.value === '7.88% (6.91%)', 're-riverside default shows 7.88% (6.91%)');
ok(/^6\.31%/.test(run(REX.widgets['re-riverside'], { rate: 7.5 }).headline.value), 're-riverside at 7.50% shows 6.31%');
ok(run(REX.widgets['re-riverside'], { ltv: 0 }).headline.value === '6.91%', 're-riverside with no loan shows 6.91%');
ok(run(REX.widgets['re-reit']).headline.value === '−4.7%', 're-reit default shows −4.7%');

// ---------------------------------------------------------------- lesson 3: commodities and infrastructure
const CO = D.coffee, RO = CO.roll;
ok(C.COFFEE.rolls.every((r) => r.next > r.spot) && RO.roll < 0 && RO.rows.every((r) => r.roll < 0), 'coffee: contango at every roll, negative roll yield');
ok(RO.total < RO.spot, 'the futures investor lost more than the spot fall');
ok(near(RO.spot, -0.0687, 0.0001) && near(RO.roll, -0.0534, 0.0001) && near(RO.collateral, 0.0397, 0.0001) && near(RO.total, -0.0823, 0.0001), 'spot −6.87%, roll −5.34%, collateral 3.97%, total −8.23%');
ok(near(CO.fullCarryDec, 6.30, 0.005) && C.COFFEE.curve[2].price < CO.fullCarryDec && CO.fullCarryDec - C.COFFEE.curve[2].price < 0.015, 'December is about a cent below full carry');
ok(near(CO.curve.whole, -0.0581, 0.0001), 'whole-curve roll −5.81% a year');
const CM = D.commodities;
ok(CM.monthly.commodity.mean > CM.monthly.bills.mean && CM.monthly.commodity.mean - CM.monthly.bills.mean < 0.01 && CM.monthly.commodity.mean < CM.monthly.market.mean, 'commodities barely beat bills, well below shares');
ok(CM.corrMarket < 0.35 && CM.corrInflationYearly > 0.3 && CM.corrBondsInflationYearly < 0 && CM.corrMarketInflationYearly < 0, 'low correlation with shares; positive with inflation, unlike bonds and shares');
const y22 = 2022 - 2013;
ok(CM.yearly.inflation[y22] > 0.07 && CM.yearly.commodity[y22] > 0.15 && CM.yearly.market[y22] < -0.25, '2022 (SIMULATED): inflation 7.2%, commodities +15.5%, shares −26.9%');
ok(CM.yearly.inflation[y22 - 1] > 0.04 && CM.yearly.commodity[y22 - 1] > 0, '2021: inflation 4.3%, commodities up');
const SVD = D.sedgeValley;
ok(near(SVD.value, 271.74, 0.005) && near(SVD.equity, 91.74, 0.005) && near(SVD.at8, 248.48, 0.005) && near(SVD.flat, 221.22, 0.005), 'Sedge Valley: $271.74m, equity $91.74m, $248.48m at 8%, $221.22m unindexed');
ok((SVD.at8 - C.SEDGE_VALLEY.debt) / SVD.equity - 1 < -0.25, 'a one-point rise costs the equity about a quarter');
const ciR = run(CIX.widgets['ci-roll']);
ok(ciR.headline.value === `${((6.10 / 6.18 - 1) + (1.0385 ** 0.25 - 1)) * 100 < 0 ? '−' : ''}${Math.abs(((6.10 / 6.18 - 1) + (1.0385 ** 0.25 - 1)) * 100).toFixed(2)}%`, 'ci-roll default: spot unchanged, the September contract converges to it');
ok(run(CIX.widgets['ci-concession']).headline.value === '$271.74m', 'ci-concession default shows $271.74m');
ok(run(CIX.widgets['ci-concession'], { rate: 8 }).headline.value === '$248.48m', 'ci-concession at 8% shows $248.48m');
ok(/SIMULATED/.test(text(CI)) && /Gorton/.test(text(CI)) && /Erb/.test(text(CI)), 'simulated data labelled; both papers discussed');

// ---------------------------------------------------------------- every exercise's answer agrees with its check; every check holds
for (const [name, X] of [['hf', HFX], ['re', REX], ['ci', CIX]]) {
  for (const it of [...X.guided, ...X.independent, ...X.check])
    for (const x of it.type === 'steps' ? it.steps : [it]) if (x.check) ok(Math.abs(x.check() - x.answer) <= (x.tol ?? 0.005), `${name} ${x.id}: answer agrees with check`);
  for (const [id, w] of Object.entries(X.widgets)) for (const at of ['min', 'max']) {
    const out = w.compute(Object.fromEntries(w.inputs.map((i) => [i.id, i[at]])));
    ok(!/NaN|Infinity|undefined/.test(JSON.stringify(out)), `${id} works at ${at}`);
  }
}
for (const L of [HF, RE, CI]) {
  for (const c of L.checks) ok(Math.abs(c.value - c.shown) <= (c.tol ?? 0.005), `${L.slug}: ${c.what}`);
  ok(L.references.every((r) => ['2026-12-18', '2026-12-19'].includes(r.checked)), `${L.slug}: every reference opened`);
  ok(L.examples.length === 3 && L.examples.every((e) => e.fictional), `${L.slug}: three examples, all fictional`);
  ok(L.status === 'reviewed', `${L.slug}: reviewed`);
  ok(!/Calder|Fund III|BID|PROJECT/.test(JSON.stringify(L)), `${L.slug}: the project is not used`);
}

console.log(fail ? `${fail} failed, ${pass} passed` : `${pass}/${pass} F11 module 3 checks passed`);
process.exit(fail ? 1 : 0);
