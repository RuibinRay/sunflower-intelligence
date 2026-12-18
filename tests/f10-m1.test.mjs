// f10-m1.test.mjs — F10 module 1 (Valuing a business): every claim the four lessons make about the case holds, the
// engine does what the lessons say, and the widgets reproduce the lessons' figures at their defaults.
// Run: node tests/f10-m1.test.mjs
import * as C from '../assets/js/data/study/f10/case.js';
import * as DL from '../assets/js/core/deals.js';
import VA from '../assets/js/data/study/f10/choosing-a-valuation-approach.js';
import FF from '../assets/js/data/study/f10/fcff-and-fcfe.js';
import TV from '../assets/js/data/study/f10/terminal-value.js';
import YC from '../assets/js/data/study/f10/young-cyclical-and-distressed.js';
import * as VAX from '../assets/js/data/study/f10/choosing-a-valuation-approach.ex.js';
import * as FFX from '../assets/js/data/study/f10/fcff-and-fcfe.ex.js';
import * as TVX from '../assets/js/data/study/f10/terminal-value.ex.js';
import * as YCX from '../assets/js/data/study/f10/young-cyclical-and-distressed.ex.js';

let pass = 0, fail = 0;
const ok = (cond, what) => { if (cond) pass++; else { fail++; console.error(`✗ ${what}`); } };
const near = (a, b, tol = 1e-6) => Math.abs(a - b) <= tol;
const D = C.DERIVED, M = D.morrow, K = M.costOfCapital, B = C.MORROW.balance, O = C.MORROW.options, T = M.terminal;
const defaults = (w) => Object.fromEntries(w.inputs.map((i) => [i.id, i.value]));
const run = (w, over = {}) => w.compute({ ...defaults(w), ...over });
const perShareAt = (equity) => DL.perShareValue({ equity, shares: C.MORROW.shares, options: O }).perShare;

// ---------------------------------------------------------------- lesson 1: choosing a valuation approach
ok(near(M.ev, 1322.911, 0.001) && near(M.equity, 1193.911, 0.001), 'EV $1,322.9m and equity $1,193.9m');
ok(near(M.ev - B.debt + B.cash - B.minorities - B.pensionAfterTax + B.associates, M.equity, 1e-9), 'bridge: EV − debt + cash − minority − pension after tax + associate');
ok(near(M.perShare, 29.43, 0.005) && near(M.diluted, 40.5708, 0.0001), '$29.43 a share on 40.571m diluted shares');
ok(near(M.perShare / C.MORROW.undisturbed.price - 1, 0.015, 0.001), 'standalone DCF 1.5% above the $29.00 undisturbed price');
const itm = O.filter((o) => o.strike < M.perShare);
ok(itm.length === 2 && near(itm.reduce((s, o) => s + o.n, 0), 2.1, 1e-12), 'two option tranches in the money, 2.1m options');
ok(near(M.diluted - C.MORROW.shares, 2.1 - 45 / M.perShare, 1e-9), 'treasury-stock method: 2.1m − $45m ÷ price');
ok(near(perShareAt(M.equity - B.leases), 28.36, 0.005), 'deducting leases too gives $28.36 (double count)');
ok(near(M.leasesIfDeducted, perShareAt(M.equity - B.leases), 1e-9), 'case leasesIfDeducted is diluted, like the headline value');
ok(C.LBO.proposal > M.perShare && C.DEAL.offer > C.LBO.proposal && C.DEAL.offer > C.MORROW.june30.price, 'ladder: DCF < Ironbridge < June price < Harbour');
ok(near(C.DEAL.offer / C.MORROW.undisturbed.price - 1, 0.310, 0.001) && near(C.LBO.proposal / C.MORROW.undisturbed.price - 1, 0.103, 0.001), 'premiums 31.0% and 10.3%');
const va = run(VAX.widgets['va-bridge']);
ok(va.headline.value === `$${M.perShare.toFixed(2)}` && va.headline.value === '$29.43', 'va-bridge default shows $29.43');
ok(run(VAX.widgets['va-bridge'], { leases: 1 }).headline.value === '$28.36', 'va-bridge with leases deducted shows $28.36');

// ---------------------------------------------------------------- lesson 2: FCFF and FCFE
const R = M.routes;
ok(near(R.equityFcff, R.equityFcfe, 1e-6) && near(R.equityFcff, 1101.268, 0.001), 'FCFF and FCFE routes both give $1,101.3m at 1 January');
const roll = M.ev - M.evJan, gap = R.debt[0] - (B.debt - B.cash + B.minorities + B.pensionAfterTax - B.associates);
ok(near(M.ev, M.evJan * Math.sqrt(1 + K.wacc), 1e-6), '30 June EV is the 1 January EV rolled forward half a year at the WACC');
ok(near(roll, 56.45, 0.005) && near(gap, 36.19, 0.005), 'differences: roll-forward $56.45m and target debt − actual claims $36.19m');
ok(near(R.equityFcff + roll + gap, M.equity, 1e-6), 'reconciliation: 1,101.27 + 56.45 + 36.19 = 1,193.91 exactly');
ok(R.debt.every((d, i) => near(d, K.dv * R.values[i], 1e-6)), 'FCFE route keeps debt at the target D/V each year');
const A = M.recap.apv;
ok(near(A.value, 1306.126, 0.001) && near(A.taxShields, 73.477, 0.001), 'APV $1,306.1m with $73.5m of tax shields');
ok(near(A.unlevered + A.taxShields, A.value, 1e-9) && near(A.pvShields + A.pvShieldTv, A.taxShields, 1e-9), 'APV = unlevered + shields; shields = forecast + permanent');
ok(near(A.value - M.evJan, 39.7, 0.05), 'APV $39.7m above the WACC-route value at 1 January');
ok(M.recap.debt.at(-1) === 260 && near(A.pvShieldTv, C.TAX * 260 / (1 + M.recap.rd) ** 5, 1e-3), 'permanent shields are on the $260m left after five repayments');
const ff = run(FFX.widgets['ff-apv']);
ok(ff.headline.value === '$1,306.1m', 'ff-apv default shows $1,306.1m');
ok(near(parseFloat(run(FFX.widgets['ff-apv'], { spread: 2.5 }).headline.value.replace(/[$,m]/g, '')), 1307.0, 0.05), 'a wider spread barely moves the APV ($1,307.0m)');

// ---------------------------------------------------------------- lesson 3: terminal value
ok(near(T.gordon, 1487.934, 0.001) && near(M.tvShare, 0.76, 0.001) && near(T.impliedMultiple, 8.74, 0.005), 'Gordon TV $1,487.9m, 76% of EV, 8.74× EBITDA');
ok(near(T.perShareExit, 33.56, 0.005) && near(T.perShareDriver, 25.07, 0.005) && near(T.impliedGrowthExit, 0.0386, 0.00005), 'exit $33.56 (3.86% growth); driver $25.07');
ok(T.perShareExit > M.perShare && M.perShare > T.perShareDriver, 'exit multiple > Gordon > value driver per share');
const nopat34 = M.forecast.at(-1).nopat * (1 + C.MORROW_FORECAST.terminalGrowth);
ok(near(DL.valueDriverTV({ nopat1: nopat34, g: 0.03, ronic: K.wacc, r: K.wacc }), nopat34 / K.wacc, 1e-6) && near(T.noGrowth, nopat34 / K.wacc, 1e-6), 'growth at RONIC = WACC adds nothing: NOPAT ÷ WACC');
ok(M.roic > K.wacc && near(M.roic, 0.1092, 0.0001), 'ROIC 10.92% > WACC 9.11%: growth adds a little value');
ok(M.reinvestment2033 < T.reinvestmentNeeded && near(0.03 / M.reinvestment2033, 0.264, 0.001), 'Gordon reinvests 11.4% but implies a 26.4% RONIC');
ok(0.03 / M.reinvestment2033 > 2 * M.roic, 'implied RONIC more than twice the ROIC earned');
ok(near(T.valueDriver - T.noGrowth, 91.6, 0.05) && near(T.gordon - T.noGrowth, 361.9, 0.05), 'value of growth: $91.6m (driver) vs $361.9m (Gordon)');
const tv = run(TVX.widgets['tv-driver']);
ok(tv.headline.value === '$25.07', 'tv-driver default shows $25.07');
ok(parseFloat(run(TVX.widgets['tv-driver'], { ronic: 30 }).headline.value.slice(1)) > 25.07, 'tv-driver: a higher RONIC raises the value');

// ---------------------------------------------------------------- lesson 4: young, cyclical and distressed
ok(near(D.lantern.buyerEv, C.LANTERN.buyer.multiple * C.LANTERN.ebitda[2029], 1e-6) && near(D.lantern.buyerEv, 383291.35, 0.01), 'Lantern: 4.5 × 2029 EBITDA = $383,291');
ok(near(D.lantern.buyerEv / C.LANTERN.dcf.ev, 0.554, 0.001), 'Lantern buyer pays 55% of the DCF EV');
ok(near(D.brewbox.value, 27.55, 1e-9) && D.brewbox.value > C.BREWBOX.ifFails && D.brewbox.value < C.BREWBOX.ifSurvives, 'Brewbox $27.55m, between failure and success');
ok(near(D.brewbox.runway, 1.6, 1e-9), 'Brewbox runway 1.6 years');
const CA = D.carrick;
ok(near(CA.normalised.margin, 0.082, 1e-9) && near(CA.normalised.earnings, 221.4, 1e-9), 'Carrick average margin 8.2%, normalised EBIT $221.4m');
ok(near(CA.peTrailing, 6.9, 0.005) && near(CA.peNormalised, 12.54, 0.005) && CA.peNormalised > CA.peTrailing, 'Carrick P/E 6.9 trailing vs 12.5 normalised');
ok(C.CARRICK.revenue.at(-1) === Math.max(...C.CARRICK.revenue), 'Carrick 2028 revenue is the decade high');
ok(C.CARRICK.ebitMargin.at(-1) >= [...C.CARRICK.ebitMargin].sort((a, b) => b - a)[1], 'Carrick 2028 margin near the top of its range');
const KM = D.kestrel.merton, mcap = C.KESTREL.mve.at(-1);
ok(near(KM.equity, 100.1, 0.05) && Math.abs(KM.equity / mcap - 1) < 0.1, 'Kestrel equity as a call $100.1m, within 10% of the $94.8m market value');
ok(near(KM.equity + KM.debt, C.KESTREL_MERTON.V, 1e-9), 'equity + debt = assets');
ok(near(D.kestrel.probabilityWeighted, 597.948, 0.001) && D.kestrel.probabilityWeighted < C.KESTREL_MERTON.D, 'probability-weighted $597.9m < $920m debt');
ok(C.KESTREL_MERTON.V < C.KESTREL_MERTON.D * Math.exp(-KM.r * C.KESTREL_MERTON.T), 'assets below the PV of the debt: all time value');
const lowVol = DL.equityAsCall({ V: 520, D: 920, T: 5, r: KM.r, sigma: 0.2 }).equity;
ok(lowVol < KM.equity && near(lowVol, 33.8, 0.05), 'lower volatility, lower equity ($33.8m at 20%)');
const yc = run(YCX.widgets['yc-merton']);
ok(yc.headline.value === '$100.1m', 'yc-merton default shows $100.1m');
ok(near(parseFloat(run(YCX.widgets['yc-merton'], { V: 600 }).headline.value.replace(/[$,m]/g, '')), 141.3, 0.05), 'yc-merton at $600m shows $141.3m (exercise g4)');

// ---------------------------------------------------------------- every exercise's answer agrees with its check; every check holds
for (const [name, X] of [['va', VAX], ['ff', FFX], ['tv', TVX], ['yc', YCX]])
  for (const it of [...X.guided, ...X.independent, ...X.check])
    for (const x of it.type === 'steps' ? it.steps : [it]) if (x.check) ok(Math.abs(x.check() - x.answer) <= (x.tol ?? 0.005), `${name} ${x.id}: answer agrees with check`);
for (const L of [VA, FF, TV, YC]) {
  for (const c of L.checks) ok(Math.abs(c.value - c.shown) <= (c.tol ?? 0.005), `${L.slug}: ${c.what}`);
  ok(L.references.every((r) => r.checked === '2026-12-18'), `${L.slug}: every reference opened`);
  ok(L.examples.length === 3, `${L.slug}: three examples`);
}

console.log(fail ? `${fail} failed, ${pass} passed` : `${pass}/${pass} F10 module 1 checks passed`);
process.exit(fail ? 1 : 0);
