// f09-m1.test.mjs — F09 module 1 (Bonds and the yield curve): every claim the four lessons make about the case holds,
// the trades and theories do what the lessons say, and the widgets reproduce the lessons' figures at their defaults.
// Run: node tests/f09-m1.test.mjs
import * as C from '../assets/js/data/study/f09/case.js';
import * as FI from '../assets/js/core/fixedincome.js';
import { normCdf } from '../assets/js/core/stats.js';
import BF from '../assets/js/data/study/f09/bond-features-and-covenants.js';
import YM from '../assets/js/data/study/f09/yield-measures.js';
import SF from '../assets/js/data/study/f09/spot-and-forward-rates.js';
import TS from '../assets/js/data/study/f09/term-structure-theories.js';
import * as BFX from '../assets/js/data/study/f09/bond-features-and-covenants.ex.js';
import * as YMX from '../assets/js/data/study/f09/yield-measures.ex.js';
import * as SFX from '../assets/js/data/study/f09/spot-and-forward-rates.ex.js';
import * as TSX from '../assets/js/data/study/f09/term-structure-theories.ex.js';

let pass = 0, fail = 0;
const ok = (cond, what) => { if (cond) pass++; else { fail++; console.error(`✗ ${what}`); } };
const near = (a, b, tol = 1e-6) => Math.abs(a - b) <= tol;
const D = C.DERIVED, N = C.NOTES, B = C.BRIGHTCUP, O = C.BRIGHTCUP_OLD, OD = D.old, ND = D.notes, S = ND.scenario, PF = ND.proForma;
const defaults = (w) => Object.fromEntries(w.inputs.map((i) => [i.id, i.value]));
const run = (w, over = {}) => w.compute({ ...defaults(w), ...over });

// ---------------------------------------------------------------- lesson 1: bond features and covenants
// the issue: $250m notes repay the $100m revolver; the rest sits in cash, so leverage is unchanged until it is spent
ok(N.useOfProceeds.repayRevolver + N.useOfProceeds.storesAndPlant === N.amount, 'use of proceeds adds to the issue');
ok(PF.debtAfter === B.debtBefore + N.amount - N.useOfProceeds.repayRevolver, 'debt after = 630 + 250 − 100 = 780');
ok(PF.cashAfter === B.cashBefore + N.useOfProceeds.storesAndPlant, 'cash after = 40 + 150 = 190');
ok(near(PF.leverageNow, (B.debtBefore - B.cashBefore) / B.ebitda2028, 1e-12), 'leverage straight after the issue equals leverage before it');
ok(near(PF.leverageSpent, 740 / 255, 1e-12) && PF.leverageSpent <= N.covenants.incurrence.max, 'leverage once spent, 2.90×, passes the 3.5× test');
ok(near(PF.headroom, 3.5 * 255 - 740, 1e-9), 'incurrence headroom $152.5m');
ok(near(PF.ebitdaFloor, 740 / 3.5, 1e-9) && PF.ebitdaFloor > 740 / B.bankCovenant.max, 'the 3.5× incurrence test bites before the bank’s 4.0× covenant');
ok(near((1 - PF.ebitdaFloor / 255) * 100, 17.1, 0.05) && near((1 - 185 / 255) * 100, 27.5, 0.05), 'EBITDA falls of 17.1% and 27.5% before each test bites');
ok(N.covenants.incurrence.max < B.bankCovenant.max, 'the notes’ incurrence limit is tighter than the bank’s maintenance limit');
ok(N.calls.every((c, i) => i === 0 || c.price < N.calls[i - 1].price) && N.calls.at(-1).price === 100 && N.calls.at(-1).date.startsWith('2037'), 'the call schedule declines to par in 2037');
ok(N.calls[0].years === 5, 'five years of call protection');
ok(N.changeOfControlPut === 101 && N.covenants.negativePledge.basket === 50, 'put at 101; $50m negative-pledge basket');
ok(N.sinkingFund == null && N.convertible === false, 'no sinking fund and not convertible');
// the call caps the price when yields fall
ok(S.straightPrice > S.price && near(S.straightPrice - S.price, 1.24, 0.005), 'at 5.25% the call costs the holder 1.24');
ok(S.worst === 8, 'at 5.25% the worst date is the 2037 par call');
ok(near(FI.priceToWorst(N, N.calls, N.reofferYield), FI.priceAtYield(N.flows, N.reofferYield, 2), 1e-9), 'at the re-offer yield the call does not bind');
// seniority and the other issuers
const R = C.RECOVERY;
ok(R.securedLoan.rate > R.securedBond.rate && R.securedBond.rate > R.seniorUnsecured.rate && R.seniorUnsecured.rate > R.seniorSub.rate && R.seniorSub.rate > R.subordinated.rate && R.subordinated.rate > R.juniorSub.rate, 'recovery falls with seniority');
const W = C.BOND.westmere, SK = C.BOND.skyharbor, K = C.BOND.kestrel;
ok(near(W.ytm, 0.0562, 1e-12) && near(W.ytm - C.CURVE.par[7], 0.009, 1e-12), 'Westmere yields 5.62%, 0.90 over the government');
ok(SK.seniority === 'securedBond' && K.seniority === 'seniorUnsecured' && SK.ytm < K.ytm, 'secured Skyharbor yields less than unsecured Kestrel');
ok(near(N.reofferYield - C.CURVE.par[9], 0.0152, 1e-12), 'the notes priced 1.52 over the ten-year par yield');
// municipal tax-equivalent yields (the city bond is defined in the lesson)
const tey = (y, t) => y / (1 - t);
ok(tey(0.036, 0.35) < W.ytm && tey(0.036, 0.37) > W.ytm, 'the city bond loses to Westmere at 35% tax and wins at 37%');
ok(near((1 - 0.036 / W.ytm) * 100, 35.94, 0.005), 'break-even tax rate 35.9%');
// widgets
const cov = run(BFX.widgets['bf-covenant']);
ok(cov.headline.value === '2.90×', 'bf-covenant default shows 2.90×');
ok(cov.rows[1][1] === '$152.5 million' && cov.rows[2][1] === '$211.4 million' && cov.rows[3][1] === '$185.0 million', 'bf-covenant default rows: headroom and floors');
const cal = run(BFX.widgets['bf-callable']);
ok(cal.headline.value === FI.priceAtYield(N.flows, 0.0635, 2).toFixed(2) && cal.headline.value === '99.27', 'bf-callable at 6.35% shows 99.27');
const cal525 = run(BFX.widgets['bf-callable'], { y: 5.25 });
ok(cal525.headline.value === '106.46' && cal525.rows[0][1] === '107.70' && cal525.rows[1][1] === '1.24', 'bf-callable at 5.25% reproduces the lesson’s 106.46, 107.70 and 1.24');
ok(/2037/.test(cal525.rows[2][1]), 'bf-callable at 5.25% names the 2037 call');

// ---------------------------------------------------------------- lesson 2: yield measures
ok(OD.days === 322 && OD.periodDays === 366 && OD.days360 === 317, 'old bond: 322 of 366 actual days; 317 days on 30/360');
ok(near(OD.accrued, 5 * 322 / 366, 1e-12) && near(OD.accrued360, 5 * 317 / 360, 1e-12) && OD.accrued360 > OD.accrued, '30/360 accrues slightly more here');
ok(near((OD.accrued360 - OD.accrued) / 100 * 1e6, 38.71, 0.005), 'the conventions differ by $38.71 on $1 million');
ok(near(OD.dirty, OD.clean + OD.accrued, 1e-12) && near(OD.clean, 96.10, 0.005), 'dirty = clean + accrued; clean 96.10');
ok(near(OD.dirty * 1000, 100503.52, 0.005), 'Hollis pays $100,503.52 for $100,000 of face');
const pBetween = FI.priceBetween({ ...O, ytm: O.ytm });
ok(near(pBetween.dirty, OD.dirty, 1e-9) && pBetween.n === 6, 'six payments left; street-convention dirty price agrees');
ok(OD.currentYield < O.ytm, 'a discount bond’s current yield is below its yield to maturity');
ok(near(OD.ytmFeb2028, 0.0577, 0.00005) && O.ytm > OD.ytmFeb2028 && near(OD.clean, O.priceFeb2028, 0.15) && OD.clean < O.priceFeb2028, 'the old bond’s yield rose since February 2028 and its price barely moved (96.20 to 96.10)');
ok(near(FI.priceBetween({ ...O, ytm: OD.ytmFeb2028 }).clean, 96.67, 0.005), 'at its February 2028 yield the old bond would now be 96.67 (pull to par)');
ok(ND.calls.every((c) => c.ytc > ND.ytm) && ND.worst === 'maturity' && near(ND.ytw, 0.0635, 1e-6), 'at issue every yield to call exceeds the 6.35% yield to maturity');
ok(S.calls.every((c) => c.ytc < S.ytm) && near(S.ytw, 0.0525, 1e-6) && S.ytw === S.calls[3].ytc, 'at 106.46 every yield to call is below the yield to maturity; the 2037 call is worst');
ok(near(ND.effectiveAnnual, 1.03175 ** 2 - 1, 1e-12), 'effective annual yield 6.45%');
ok(near(FI.bondEquivalent(0.0562, 2), 2 * (Math.sqrt(1.0562) - 1), 1e-12) && near(0.0562 - FI.bondEquivalent(0.0562, 2), 0.00077, 0.000005), 'Westmere on a semi-annual basis: 5.543%, 0.077 lower');
const hz = (r, h = 10, x) => FI.horizonReturn({ couponRate: 0.0625, freq: 2, years: 10, price: N.issuePrice, horizon: h, reinvest: r, exitYield: x });
ok(near(hz(0.0635).realised, 0.0635, 1e-6), 'reinvesting at the yield to maturity realises it');
ok(hz(0.04).realised < 0.0635 && hz(0.08).realised > 0.0635 && near(hz(0.04).realised, 0.0581, 0.00005) && near(hz(0.08).realised, 0.0676, 0.00005), 'reinvestment at 4% and 8% gives 5.81% and 6.76%');
ok(near(hz(0.0635).interestOnInterest / (hz(0.0635).fv - N.issuePrice), 0.27, 0.005), 'interest on interest is 27% of the gain');
const ins = hz(0.05, 5, 0.07), ins6 = hz(0.05, 5, 0.06), ins8 = hz(0.08, 5, 0.07);
ok(near(ins.realised, 0.0576, 0.00005) && near(ins6.realised, 0.0641, 0.00005) && near(ins8.realised, 0.0615, 0.00005), 'insurer: 5.76%, 6.41% and 6.15%');
ok(ins6.realised - ins.realised > ins8.realised - ins.realised, 'over five years the sale yield matters more than the reinvestment rate');
const ytw = run(YMX.widgets['ym-ytw']);
ok(ytw.headline.value === '6.35%' && /maturity/.test(ytw.rows.at(-1)[1]), 'ym-ytw default: 6.35% to maturity');
ok(/2034/.test(run(YMX.widgets['ym-ytw'], { price: 108 }).rows.at(-1)[1]), 'ym-ytw at 108: the 2034 call is worst');
const hzw = run(YMX.widgets['ym-horizon']);
ok(hzw.headline.value === '6.35%', 'ym-horizon default realises 6.35%');
ok(run(YMX.widgets['ym-horizon'], { h: 10, r: 4 }).headline.value === '5.81%', 'ym-horizon held to maturity at 4% shows 5.81%');

// ---------------------------------------------------------------- lesson 3: spot and forward rates
const boot = FI.bootstrap(C.CURVE.par);
ok(boot.spots.every((z, i) => near(z, C.SPOTS[i], 1e-15)), 'bootstrapping the par curve gives the case’s spot rates');
ok(near(C.SPOTS[0], C.CURVE.par[0], 1e-15), 'the one-year spot rate is the one-year par yield');
ok(C.SPOTS.slice(1).every((z, i) => z > C.CURVE.par[i + 1]) && C.FORWARDS.slice(1).every((f, i) => f > C.SPOTS[i + 1]), 'upward curve: forward > spot > par beyond one year');
ok(FI.parYields(C.SPOTS).every((p, i) => near(p, C.CURVE.par[i], 1e-12)), 'par yields recovered from the spot curve');
const g3 = C.BOND.gov3;
ok(near(g3.price, 103.4013, 0.00005) && near(g3.ytm, 0.0427, 0.00005), 'the 5.50% 2032 is worth 103.4013 and yields 4.27%');
ok(near(FI.priceFromSpots(C.BOND.gov2.flows, C.SPOTS), 97.8341, 0.00005), 'the 3.00% 2031 is worth 97.8341');
ok(C.BOND.gov10.ytm < C.CURVE.par[9] && near(C.BOND.gov10.price - FI.priceAtYield(C.BOND.gov10.flows, C.CURVE.par[9], 1), 0.05, 0.005), 'coupon effect: the 5.50% 2039 yields below the 10-year par yield; discounting at it undervalues by 0.05');
const MP = D.mispriced;
ok(MP.fair > C.MISPRICED.quote && near(MP.fair - C.MISPRICED.quote, 0.484, 0.0005), 'the 6% 2032 is 0.484 cheap to its strips');
ok(near((MP.fair - C.MISPRICED.quote) / 100 * 1e7, 48397, 0.5), 'arbitrage profit $48,397 on $10 million');
ok(MP.ytmAtQuote > g3.ytm && MP.ytmAtQuote > C.SPOTS[2], 'at 104.30 the 6% bond yields more than the 5.50% bond and the 3-year spot rate');
ok(near(MP.stripValues.reduce((a, b) => a + b, 0), MP.fair, 1e-12), 'the strips add up to the fair value');
const f13 = FI.forwardRate(C.SPOTS, 1, 3), gift = 1e7, at3 = gift * C.DF[0] / C.DF[2];
ok(near(Math.sqrt(at3 / gift) - 1, f13, 1e-12), 'borrowing one-year and lending three-year locks in f(1,3)');
ok(near(f13, 0.044163, 0.0000005) && Math.abs(f13 - (C.SPOTS[1] + C.SPOTS[2]) / 2) > 0.001, 'f(1,3) = 4.416%, not the average of spot rates');
ok(near(D.forward.f12, (1 + C.SPOTS[1]) ** 2 / (1 + C.SPOTS[0]) - 1, 1e-12), 'f(1,2) from the spot rates');
ok(near(FI.spotsFromForwards(C.FORWARDS)[2], C.SPOTS[2], 1e-12), 'the 3-year spot is the geometric average of the forwards');
ok(near(C.FORWARDS[9] - C.SPOTS[9], 0.0052, 0.00005) && near(C.SPOTS[9] - C.SPOTS[8], 0.0006, 0.00005), 'the last forward sits 0.52 above the 10-year spot; spots rise 0.06 from 9 to 10');
const cur = run(SFX.widgets['sf-curves']);
ok(cur.headline.value === `${(C.SPOTS[9] * 100).toFixed(3)}%` && cur.headline.value === '4.892%', 'sf-curves default: 10-year spot 4.892%');
ok(cur.chart.series[2].values.every((v, i) => near(v, C.FORWARDS[i] * 100, 0.0005)), 'sf-curves default forwards match the lesson table');
ok(/reverses/.test(run(SFX.widgets['sf-curves'], { short: 1, long: -1 }).note), 'sf-curves inverted: the order reverses');
const arb = run(SFX.widgets['sf-arbitrage']);
ok(arb.headline.value === '$48,397' && /strip it/.test(arb.rows[2][1]), 'sf-arbitrage default: $48,397, strip the bond');
ok(/rebuild/.test(run(SFX.widgets['sf-arbitrage'], { quote: 105.5 }).rows[2][1]), 'sf-arbitrage above fair value: rebuild and sell');

// ---------------------------------------------------------------- lesson 4: term-structure theories
const L = C.LATER;
ok(L.par.every((p, i) => p > C.CURVE.par[i]), 'a year on, every par yield is higher (bear)');
ok(L.par.every((p, i) => i === 0 || p - C.CURVE.par[i] < L.par[i - 1] - C.CURVE.par[i - 1]), 'short yields rose most (flattener)');
ok(near(C.CURVE.par[9] - C.CURVE.par[0], 0.0083, 1e-12) && near(L.par[9] - L.par[0], 0.0063, 1e-12), 'the 1–10 slope narrowed from 0.83 to 0.63');
const FL = C.SCENARIOS.flattener.spots, peak = FL.indexOf(Math.max(...FL));
ok(peak === 6 && FL[9] < FL[peak], 'the flattener scenario’s spot curve is humped, peaking at 7 years');
ok(L.spots[0] > C.FORWARDS[1], 'the one-year rate in 2030 came out above the forward');
const implied = Array.from({ length: 9 }, (_, n) => FI.forwardRate(C.SPOTS, 1, n + 2));
ok(implied.every((z, n) => L.spots[n] > z), 'the 2030 spot curve lies above the forward-implied curve at every maturity');
const hold = (n, curve) => (1 + curve[n - 2]) ** -(n - 1) / C.DF[n - 1] - 1;
ok([2, 5, 10].every((n) => near(hold(n, implied), C.SPOTS[0], 1e-12)), 'on the forward-implied curve every zero returns the one-year rate');
const hr = [2, 5, 10].map((n) => hold(n, L.spots));
ok(hr[0] > hr[1] && hr[1] > hr[2] && hr[0] < C.SPOTS[0], 'longer zeros did worse, all below 4.00%');
ok(near(hr[0], 0.0391, 0.00005) && near(hr[1], 0.0366, 0.00005) && near(hr[2], 0.0355, 0.00005), 'holding returns 3.91%, 3.66%, 3.55%');
ok(near(100 / 1.04 / (100 * C.DF[1]) - 1, C.FORWARDS[1], 1e-12), 'if the rate stays at 4%, the 2-year zero earns the forward: the premium is 0.31');
const flatTp = (C.FORWARDS[9] - C.FORWARDS[0]) / 9;
ok(near(flatTp, 0.00157, 0.000005), 'a premium of 0.157 a year explains the whole forward slope');
ok(near(normCdf(-0.5333 - 0.6330 * 0.74882), 0.156895, 0.000005), 'the NY Fed model reproduces its 15.69% for a 0.74882 spread');
ok(near(normCdf(-0.5333 + 0.6330 * 1.73), 0.71, 0.005), 'the model gives about 71% at −1.73');
const ex = run(TSX.widgets['ts-expectations']);
ok(ex.headline.value === '5.41%', 'ts-expectations default: forwards are the expected rates, 5.41% in year 10');
ok(/stay where they are/.test(run(TSX.widgets['ts-expectations'], { tp: 0.16 }).note), 'ts-expectations at 0.16: rates expected to stay flat');
ok(run(TSX.widgets['ts-probit']).headline.value === '15.7%', 'ts-probit at 0.75 shows 15.7%, close to the NY Fed’s 15.69% at 0.74882');
const SH = TSX.widgets['ts-spread-history'];
ok(SH.series[0].values.length === SH.x.values.length && SH.x.values[0] === 1982 && SH.x.values.length === 179, 'spread history: 179 quarters from 1982 Q1');
const q = (y, k) => (y - 1982) * 4 + k;
ok(SH.series[0].values.slice(q(2022, 3), q(2024, 3)).every((v) => v < 0), 'the spread averaged below zero every quarter from 2022 Q4 to 2024 Q3');
ok(SH.series[1].values.slice(q(2020, 2)).every((v) => v === null), 'no recession quarter marked after 2020 Q2');
ok([q(1990, 2), q(2001, 1), q(2008, 0), q(2020, 0)].every((i) => SH.series[1].values[i] === -2.5), 'recessions marked in 1990, 2001, 2008 and 2020');
ok(Math.min(...SH.series[0].values) === SH.series[0].values[q(2023, 1)], 'the deepest quarterly inversion was in 2023 Q2');
// the NY Fed's spread uses the 3-month bill on a bond-equivalent basis: May 2023 is −1.71 (GS10 3.57, TB3MS 5.14), still about 71%
const nyfMay = 3.57 - 365 * 0.0514 / (360 - 91 * 0.0514) * 100;
ok(near(nyfMay, -1.71, 0.005) && near(normCdf(-0.5333 - 0.6330 * nyfMay), 0.71, 0.005), 'NY Fed spread for May 2023 −1.71 gives about 71%');
ok(near(4.97 - 365 * 0.0412 / (360 - 91 * 0.0412) * 100, 0.74882, 0.000005), 'NY Fed spread reproduced from GS10 and TB3MS for November 2026');

// ---------------------------------------------------------------- review fixes in module 1
// Brightcup may call on any coupon date, but at any price the worst yield is to maturity or a January (step-down) date
const semi = (P, n, K) => FI.yieldOfFlows(FI.flowsTo({ couponRate: 0.0625, freq: 2, years: n / 2, redemption: K }), P, 2);
const kAt = (n) => (n < 12 ? 103.125 : n < 14 ? 102.083 : n < 16 ? 101.042 : 100);
for (const P of [95, 99.268, 103.5, 106.4645, 108, 112]) {
  const all = Math.min(semi(P, 20, 100), ...Array.from({ length: 10 }, (_, i) => semi(P, 10 + i, kAt(10 + i))));
  const jan = Math.min(semi(P, 20, 100), ...[10, 12, 14, 16].map((n) => semi(P, n, kAt(n))));
  ok(near(all, jan, 1e-9), `yield to worst at ${P}: July call dates never lower`);
}
ok(near((C.FORWARDS[1] + C.FORWARDS[2]) / 2, ((1 + C.FORWARDS[1]) * (1 + C.FORWARDS[2])) ** 0.5 - 1, 0.000005), 'f(1,3): arithmetic and geometric averages of the forwards agree to 3 decimals');
ok(/geometric average/.test(SF.examples.find((e) => /Harlow/.test(e.setup ?? '') || /Harlow/.test(e.title ?? ''))?.interpretation ?? ''), 'lock-in example says f(1,3) is the geometric average of the forwards');
ok(/premium is lost|whole/.test(YM.examples.find((e) => e.level === 'challenging').interpretation) && !/lost soonest/.test(YM.examples.find((e) => e.level === 'challenging').interpretation), 'YTW example explains the 2037 call correctly');

// ---------------------------------------------------------------- every exercise's answer agrees with its check
for (const [name, X] of [['bf', BFX], ['ym', YMX], ['sf', SFX], ['ts', TSX]])
  for (const it of [...X.guided, ...X.independent, ...X.check])
    for (const x of it.type === 'steps' ? it.steps : [it]) if (x.check) ok(Math.abs(x.check() - x.answer) <= (x.tol ?? 0.005), `${name} ${x.id}: answer agrees with check`);
for (const L of [BF, YM, SF, TS]) ok(L.status === 'reviewed' && L.references.every((r) => r.checked === '2026-12-18'), `${L.slug}: reviewed, every reference opened`);

console.log(fail ? `${fail} failed, ${pass} passed` : `${pass}/${pass} F09 module 1 checks passed`);
process.exit(fail ? 1 : 0);
