// f09-m2.test.mjs — F09 module 2, Interest-rate risk: the claims the four lessons make in words hold on the case's numbers
// (duration and convexity, immunisation, floating-rate and inflation-linked bonds, portfolio strategies), the widgets
// reproduce the lessons' figures at their defaults and work across their ranges, and every answer agrees with its check.
// Run: node tests/f09-m2.test.mjs
import * as C from '../assets/js/data/study/f09/case.js';
import * as FI from '../assets/js/core/fixedincome.js';
import DC from '../assets/js/data/study/f09/duration-and-convexity.js';
import IMm from '../assets/js/data/study/f09/immunisation.js';
import FIL from '../assets/js/data/study/f09/floating-and-inflation-linked.js';
import PS from '../assets/js/data/study/f09/bond-portfolio-strategies.js';
import * as DCX from '../assets/js/data/study/f09/duration-and-convexity.ex.js';
import * as IMX from '../assets/js/data/study/f09/immunisation.ex.js';
import * as FIX from '../assets/js/data/study/f09/floating-and-inflation-linked.ex.js';
import * as PSX from '../assets/js/data/study/f09/bond-portfolio-strategies.ex.js';

let pass = 0, fail = 0;
const ok = (cond, what) => { if (cond) pass++; else { fail++; console.error(`✗ ${what}`); } };
const near = (a, b, tol = 1e-6) => Math.abs(a - b) <= tol;
const { BOND, SPOTS, SCENARIOS, LATER, NOTES, FRN, LINKER, NOMINAL_MATCH, ANA_DEPOSIT, CURVE, FORWARDS, DERIVED: D } = C;
const LESSONS = [['duration-and-convexity', DC, DCX], ['immunisation', IMm, IMX], ['floating-and-inflation-linked', FIL, FIX], ['bond-portfolio-strategies', PS, PSX]];

// ---------------------------------------------------------------- every lesson: checks, answers and widgets
for (const [slug, L, X] of LESSONS) {
  ok(L.slug === slug && L.status === 'reviewed', `${slug}: slug and reviewed status`);
  for (const c of L.checks) ok(Math.abs(c.value - c.shown) <= (c.tol ?? 0.005), `${slug} check ${c.what}: ${c.value} vs ${c.shown}`);
  for (const set of ['guided', 'independent', 'check']) for (const it of X[set]) for (const x of it.type === 'steps' ? it.steps : [it]) {
    if (x.check) ok(Math.abs(x.check() - x.answer) <= (x.tol ?? 0.005), `${slug} ${x.id}: answer agrees with check`);
    if (x.type === 'mc') {
      const lens = x.options.map((o) => o.length);
      ok(lens[x.answer] < Math.max(...lens) || lens.filter((n) => n === lens[x.answer]).length > 1, `${slug} ${x.id}: the key is not the longest option`);
      for (let i = 0; i < x.options.length; i++) if (i !== x.answer) ok(x.feedback && x.feedback[i], `${slug} ${x.id}: feedback for option ${i}`);
    }
  }
  for (const d of L.demo) ok(X.widgets[d.widget], `${slug}: demo widget ${d.widget} exists`);
  for (const [name, w] of Object.entries(X.widgets)) {
    const at = (pick) => Object.fromEntries(w.inputs.map((i) => [i.id, pick(i)]));
    for (const [label, v] of [['min', at((i) => i.min)], ['max', at((i) => i.max)], ['default', at((i) => i.value)]]) {
      const out = w.compute(v), text = JSON.stringify(out);
      ok(!/NaN|Infinity|undefined/.test(text), `${slug} ${name} at ${label}: no NaN, Infinity or undefined`);
      ok(out.chart.series.every((s) => s.values.length === out.chart.x.values.length && s.values.every(Number.isFinite)), `${slug} ${name} at ${label}: chart series are finite and the right length`);
    }
    for (const i of w.inputs) ok(near(Math.round((i.value - i.min) / i.step) * i.step + i.min, i.value, 1e-9), `${slug} ${name}: default ${i.id} on the step grid`);
  }
}

// ---------------------------------------------------------------- lesson 5: duration and convexity
const g10 = D.bonds.gov10, s7 = D.bonds.strip7, g2 = D.bonds.gov2, g5 = D.bonds.gov5;
ok(near(g10.price, 105.27, 0.005) && near(g10.modified, 7.643, 0.0005) && near(g10.convexity, 73.97, 0.005), 'gov10: 105.27, modified 7.643, convexity 73.97 (coordinator’s figures)');
ok(near(g10.dv01 * 1e4, 804.52, 0.005), 'gov10 DV01 is $804.52 per $1 million of face');
ok(near(s7.macaulay, 7, 1e-12), 'the strip’s Macaulay duration is its maturity');
for (const id of ['gov2', 'gov5', 'gov10']) ok(D.bonds[id].macaulay < BOND[id].years, `${id}: a coupon bond’s duration is shorter than its maturity`);
ok(g10.curve.duration < g10.modified, 'gov10 curve (Fisher–Weil) duration is a little below its modified duration');
const up = FI.priceAtYield(BOND.gov10.flows, g10.ytm + 0.01), dn = FI.priceAtYield(BOND.gov10.flows, g10.ytm - 0.01);
const durEst = (dy) => -g10.modified * dy, dcEst = (dy) => -g10.modified * dy + 0.5 * g10.convexity * dy * dy;
ok(up / g10.price - 1 > durEst(0.01) && dn / g10.price - 1 > durEst(-0.01), 'positive convexity: the exact change beats the duration line both ways');
ok(Math.abs(up / g10.price - 1 - dcEst(0.01)) < Math.abs(up / g10.price - 1 - durEst(0.01)) / 10, 'adding convexity brings a 1-point estimate within a tenth of duration’s error');
ok(near(D.notes.effDuration, 6.87, 0.005) && near(D.notes.straight.modified, 7.34, 0.005) && D.notes.effDuration < D.notes.straight.modified, 'notes: effective duration 6.87 below the straight 7.34 at issue');
ok(near(D.notes.scenario.effDuration, 5.55, 0.005) && D.notes.scenario.effDuration < D.notes.effDuration, 'notes: effective duration 5.55 in the 5.25% scenario, shorter still');
ok(near(D.notes.effConvexity, -122, 0.5) && near(D.notes.scenario.effConvexity, -256, 0.5), 'notes: effective convexity −122 at issue and −256 in the scenario');
const ptw = (y) => FI.priceToWorst(NOTES, NOTES.calls, y), straight = (y) => FI.priceAtYield(NOTES.flows, y, 2);
ok(near(ptw(NOTES.couponRate + 1e-6), straight(NOTES.couponRate + 1e-6), 1e-9) && ptw(NOTES.couponRate - 1e-4) < straight(NOTES.couponRate - 1e-4) - 1e-6, 'the price-to-worst kink sits at the 6.25% coupon');
ok(NOTES.reofferYield - 0.005 < NOTES.couponRate && NOTES.couponRate < NOTES.reofferYield, 'a ±50bp step from the re-offer yield straddles the kink, 10 basis points away');
ok(ptw(0.0425) / ptw(0.0525) - 1 < straight(0.0425) / straight(0.0525) - 1, 'a further point down adds less to the notes than to a straight bond');
const effAt = (y, h) => [(ptw(y - h) - ptw(y + h)) / (2 * ptw(y) * h), (ptw(y - h) + ptw(y + h) - 2 * ptw(y)) / (ptw(y) * h * h)];
const [dT, cT] = effAt(NOTES.reofferYield, 0.001), [dS, cS] = effAt(NOTES.reofferYield, 0.0025), [dW, cW] = effAt(NOTES.reofferYield, 0.01);
ok(near(dT, D.notes.straight.modified, 1e-3) && near(cT, D.notes.straight.convexity, 0.05), 'a step that does not pass the kink gives the straight bond’s duration and convexity');
ok(cS < D.notes.effConvexity && D.notes.effConvexity < cW && cW < 0 && dS > D.notes.effDuration && D.notes.effDuration > dW, 'the price-to-worst measures depend on the step: −210 at ±25bp, −122 at ±50bp, −44 at ±100bp');
ok(near(D.krd10.total, g10.curve.duration, 1e-4) && near(D.krdStrip.total, s7.curve.duration, 1e-4), 'key-rate durations add up to the curve duration');
ok(D.krdStrip.list.every((k) => (k.key === 7 ? k.duration > 6 : Math.abs(k.duration) < 1e-9)), 'the strip’s key-rate duration sits entirely at 7 years');
ok(D.krd10.list[5].duration > 0.8 * D.krd10.total, 'the 10-year bond’s risk sits mostly at the 10-year key');
ok(near(SCENARIOS.flattener.shift(7), 0, 1e-15) && near(FI.priceFromSpots(BOND.strip7.flows, SCENARIOS.flattener.spots), s7.price, 1e-9), 'the flattener leaves the 7-year rate, and the strip’s price, unchanged');
const steepEst = -D.krd10.list.reduce((s, k) => s + k.duration * SCENARIOS.steepener.shift(k.key), 0);
const steepExact = FI.priceFromSpots(BOND.gov10.flows, SCENARIOS.steepener.spots) / g10.price - 1;
ok(Math.abs(steepEst - steepExact) < 0.001, 'steepener: the key-rate estimate is within 0.1 points of the exact change for the 10-year bond');
ok(FI.priceFromSpots(BOND.gov10.flows, SCENARIOS.flattener.spots) > g10.price, 'flattener: the 10-year bond gains');
// the endowment
const HOLD = [['gov2', 4e6], ['gov10', 4e6], ['strip7', 2e6]];
const scenE = (k) => HOLD.reduce((s, [id, v]) => s + v * (FI.priceFromSpots(BOND[id].flows, SCENARIOS[k].spots) / BOND[id].price - 1), 0);
const pDur = HOLD.reduce((s, [id, v]) => s + v * D.bonds[id].curve.duration, 0) / 1e7;
ok(near(pDur, 5.142, 0.0005), 'endowment duration 5.142');
ok(scenE('steepener') < 0 && scenE('flattener') > 0 && scenE('parallelUp') < 0, 'endowment loses in the steepener and the parallel rise, gains in the flattener');
const k2 = FI.keyRateDurations(BOND.gov2.flows, SPOTS).list;
const pK = [0, 1, 2, 3, 4, 5].map((i) => (4e6 * k2[i].duration + 4e6 * D.krd10.list[i].duration + 2e6 * D.krdStrip.list[i].duration) / 1e7);
ok(near(pK.reduce((a, b) => a + b, 0), pDur, 1e-3) && (pK[4] + pK[5]) / pDur > 0.75, 'endowment KRDs add up, and about four-fifths of its risk is at the 7- and 10-year keys');
ok(near(g10.dv01 / g5.dv01, 1.857, 0.0005), 'hedge ratio 10-year to 5-year 1.857');
// widgets at their defaults
const dw = (n) => DCX.widgets[n].compute(Object.fromEntries(DCX.widgets[n].inputs.map((i) => [i.id, i.value])));
ok(dw('dc-shock').headline.value === `−${Math.abs((up / g10.price - 1) * 100).toFixed(2)}%`, 'dc-shock default shows the lesson’s −7.29%');
ok(dw('dc-callable').headline.value === D.notes.effDuration.toFixed(2), 'dc-callable default shows the effective duration 6.87');
ok(dw('dc-krd').headline.value === `−${Math.abs(steepEst * 100).toFixed(2)}%`, 'dc-krd default (the steepener) shows the lesson’s −3.26%');

// ---------------------------------------------------------------- lesson 6: immunisation
const IM = D.immunise, [H2, H5] = IM.holdings, LP = IM.liability;
ok(near(LP.price, 35276.87, 0.005) && near(H2.value, 21559.53, 0.005) && near(H5.value, 13717.34, 0.005), 'PV $35,277: $21,560 in the 2-year and $13,717 in the 5-year');
ok(near(IM.portfolio.value, LP.price, 1e-9) && near(IM.portfolio.duration, LP.duration, 1e-12) && IM.portfolio.convexity > LP.convexity && IM.redington, 'Redington’s three conditions hold');
ok(near(LP.macaulay, 3, 1e-12) && near(LP.duration, 3 / (1 + SPOTS[2]), 1e-9), 'a single payment: Macaulay 3, curve duration 3 ÷ (1 + z₃)');
const assetsAt = (sp) => H2.units * FI.priceFromSpots(BOND.gov2.flows, sp) + H5.units * FI.priceFromSpots(BOND.gov5.flows, sp);
const sur = (sp) => assetsAt(sp) - 40000 * FI.dfAt(sp, 3);
ok(sur(SCENARIOS.parallelUp.spots) > 0 && sur(SCENARIOS.parallelDown.spots) > 0 && sur(SCENARIOS.parallelUp.spots) < 10, 'parallel ±1 point: a surplus of a few dollars');
for (const s of [-0.03, -0.02, -0.005, 0.005, 0.02, 0.03]) ok(sur(FI.shiftCurve(SPOTS, s)) > 0, `immunised: surplus after a parallel shift of ${s * 100} points`);
ok(sur(SCENARIOS.steepener.spots) < -50 && sur(SCENARIOS.flattener.spots) > 50, 'the steepener leaves a shortfall, the flattener a surplus');
const one = (id, k) => LP.price / BOND[id].price * FI.priceFromSpots(BOND[id].flows, SCENARIOS[k].spots) - 40000 * FI.dfAt(SCENARIOS[k].spots, 3);
ok(one('gov2', 'parallelDown') < 0 && one('gov2', 'parallelUp') > 0, 'all in the 2-year: short when rates fall (reinvestment risk)');
ok(one('gov5', 'parallelUp') < 0 && one('gov10', 'parallelUp') < one('gov5', 'parallelUp'), 'all in the 5- or 10-year: short when rates rise, the 10-year most');
const gov3 = { name: 'gov3', years: 3, couponRate: BOND.gov3.couponRate, price: BOND.gov3.price };
const d0 = FI.cashFlowMatch({ liabilities: [{ t: 3, amount: 40000 }], bonds: [gov3], carry: 0 }), d4 = FI.cashFlowMatch({ liabilities: [{ t: 3, amount: 40000 }], bonds: [gov3], carry: 0.04 });
ok(d0.cost > d4.cost && d4.cost > LP.price, 'dedication with the coupon bond costs more than the PV, less if coupons earn 4%');
ok(near(d0.schedule[2].balance, 0, 1e-6), 'dedication meets the $40,000 exactly');
ok(FI.curveMeasures(BOND.gov3.flows, SPOTS).duration < LP.duration, 'the 3-year coupon bond’s duration is shorter than the liability’s');
// a year later
const roll = (flows) => flows.filter((x) => x.t > 1).map((x) => ({ t: x.t - 1, cf: x.cf }));
const r2 = roll(BOND.gov2.flows), r5 = roll(BOND.gov5.flows);
const cash = H2.units * 3 + H5.units * 4, v2 = H2.units * FI.priceFromSpots(r2, LATER.spots), v5 = H5.units * FI.priceFromSpots(r5, LATER.spots);
const liabL = 40000 * FI.dfAt(LATER.spots, 2), dL = 2 / (1 + LATER.spots[1]);
const durB = (v2 * FI.curveMeasures(r2, LATER.spots).duration + v5 * FI.curveMeasures(r5, LATER.spots).duration) / (v2 + v5);
ok(cash + v2 + v5 - liabL > 0, 'a year on, after a bear flattener, the plan still has a surplus');
ok(durB > dL && Math.abs(durB * (v2 + v5) / (cash + v2 + v5) - dL) < 0.01, 'the bonds alone are too long; with the coupon cash the duration is close to the liability’s');
const RE = FI.immunise({ liabilities: [{ t: 2, amount: 40000 }], bonds: [{ name: 'a', flows: r2 }, { name: 'b', flows: r5 }], curve: LATER.spots });
ok(near(RE.holdings[0].value + RE.holdings[1].value, liabL, 1e-6) && RE.holdings[1].value < v5, 're-immunising sells part of the 4-year bond');
const IM10 = FI.immunise({ liabilities: [{ t: 3, amount: 40000 }], bonds: [{ name: 'gov2', flows: BOND.gov2.flows }, { name: 'gov10', flows: BOND.gov10.flows }], curve: SPOTS });
const sur10 = (sp) => IM10.holdings[0].units * FI.priceFromSpots(BOND.gov2.flows, sp) + IM10.holdings[1].units * FI.priceFromSpots(BOND.gov10.flows, sp) - 40000 * FI.dfAt(sp, 3);
ok(IM10.portfolio.convexity > IM.portfolio.convexity && sur10(SCENARIOS.parallelUp.spots) > sur(SCENARIOS.parallelUp.spots) && sur10(SCENARIOS.steepener.spots) < sur(SCENARIOS.steepener.spots), '2-and-10 pair: more convexity, more parallel surplus, more twist risk');
const fundAt = (s) => 36500 / g10.price * FI.priceFromSpots(BOND.gov10.flows, FI.shiftCurve(SPOTS, s)) - 40000 * FI.dfAt(FI.shiftCurve(SPOTS, s), 3);
const trig = FI.solve(fundAt, 0, 0.05), approx = (36500 - LP.price) / (36500 * g10.curve.duration - LP.price * LP.duration);
ok(near(trig, 0.00726, 0.00001) && trig > approx && fundAt(0.01) < 0, 'contingent: the cushion runs out at a 0.73-point rise, above the duration estimate; a point overshoots it');
ok(IMX.widgets['im-shift'].compute({ s1: 100, s10: 100, b: 3 }).headline.value === `+$${sur(SCENARIOS.parallelUp.spots).toFixed(2)}`, 'im-shift default shows the +$3.21 surplus');

// ---------------------------------------------------------------- lesson 7: floating-rate and inflation-linked bonds
ok(near(D.frn.price, 99.17, 0.005) && D.frn.price < 100 && near(D.frn.parIfDmEqualsQm, 100, 1e-10), 'FRN at 99.17, below par because DM > QM; par when they are equal');
const dq = (FRN.benchmark + FRN.discountMargin) / 4, ann = (1 - (1 + dq) ** -12) / dq;
ok(near(D.frn.price, 100 - (FRN.discountMargin - FRN.quotedMargin) / 4 * 100 * ann, 1e-9), 'FRN shortcut: par less the PV of the margin shortfall');
ok(near(FI.discountMargin({ ...FRN, price: D.frn.price }), FRN.discountMargin, 1e-9), 'the discount margin solver recovers 1.40%');
ok(D.frn.rate < 0.25 && Math.abs(D.frn.spread - FI.flowMeasures(FI.flowsTo({ couponRate: 0.0525, freq: 4, years: 3 }), 0.0525, 4).modified) < 0.05, 'FRN: rate duration under a quarter; spread duration close to a 3-year fixed bond’s');
const pDM = FI.frnPrice({ ...FRN, discountMargin: FRN.discountMargin + 0.01 }), pBM = FI.frnPrice({ ...FRN, benchmark: FRN.benchmark + 0.01, firstCoupon: FRN.benchmark + FRN.quotedMargin });
ok(D.frn.price - pDM > 10 * (D.frn.price - pBM), 'a point on the margin costs over ten times a point on the benchmark');
const LK = D.linker;
ok(near(LK.indexRatio, 1.098, 1e-12) && near(LK.real, 98.84, 0.005) && near(LK.nominal, 108.52, 0.005), 'linker: index ratio 1.098, real price 98.84, invoice 108.52');
ok(near(LK.breakeven.exact, 0.02577, 0.000005) && near(LK.breakeven.approx, 0.0262, 1e-12), 'breakeven 2.577% exact, 2.62% approximate');
const grow = (p) => ((1 + LINKER.realYield) * (1 + p)) ** 3, nomG = (1 + NOMINAL_MATCH.couponRate) ** 3;
ok(near(grow(LK.breakeven.exact), nomG, 1e-12), 'at breakeven the linker and the nominal bond grow alike');
ok(grow(ANA_DEPOSIT.inflation) > nomG && grow(0.02) < nomG, 'above breakeven (Ana’s 2.8%) the linker wins; at 2% the nominal bond does');
ok(near(D.ana.saved * (nomG - grow(0.02)), 376.68, 0.005), 'at 2% inflation the nominal bond beats the linker by $377 on Ana’s savings (hundreds, not a few dollars)');
const fl = FI.linkerFlows({ realCoupon: LINKER.realCoupon, ratios: FI.projectIndexRatios({ start: LK.indexRatio, inflation: 0.025, years: 3 }) });
ok(near(fl.reduce((s, x) => s + x.cf * ((1 + LINKER.realYield) * 1.025) ** (3 - x.t), 0), LK.nominal * grow(0.025), 1e-9), 'with coupons reinvested at its own yield the linker’s value grows by g³');
ok(near(D.ana.saved, 19785.02, 0.005) && D.ana.depositsLeft === 39, 'Ana has $19,785.02 after 21 deposits, 39 to go');
const sv = D.ana.saved, fvS = sv * (1 + ANA_DEPOSIT.rate / 12) ** 36;
ok(sv * grow(0.028) > sv * nomG && sv * nomG > fvS, 'at 2.8% inflation: linker > nominal bond > savings account');
ok(near(sv * (1 + LINKER.realYield) ** 3, sv * grow(0.028) / 1.028 ** 3, 1e-6), 'the linker fixes purchasing power: its real value does not depend on inflation');
ok(near((1 - 1 / LK.indexRatio) * 100, 8.93, 0.005) && LK.indexRatio * (1 - 0.0892) > 1 && LK.indexRatio * (1 - 0.0893) < 1, 'the floor binds only after an 8.93% fall in the index');
ok(LK.flowsAtAna.every((x) => x.ratio > 1) && near(LK.flowsAtAna[2].cf, 120.77491, 1e-5), 'at 2.8% inflation the final payment is 120.77 per $100');
ok(FIX.widgets['fi-frn'].compute({ dm: 1.4, db: 0 }).headline.value === '99.17', 'fi-frn default shows 99.17');
ok(FIX.widgets['fi-linker'].compute({ pi: 2.8 }).headline.value === `$${Math.round(sv * grow(0.028)).toLocaleString('en-US')}`, 'fi-linker default shows $22,576');
ok(/floor/.test(FIX.widgets['fi-linker'].compute({ pi: -4 }).note), 'fi-linker at −4% inflation reports the floor binding');

// ---------------------------------------------------------------- lesson 8: portfolio strategies
const par = (n) => FI.flowsTo({ couponRate: CURVE.par[n - 1], freq: 1, years: n });
const M = Array.from({ length: 10 }, (_, i) => FI.curveMeasures(par(i + 1), SPOTS));
ok(M.every((m) => near(m.price, 100, 1e-9)), 'par bonds price at 100 on the curve');
const LDur = M.reduce((s, m) => s + m.duration, 0) / 10;
const w10 = (LDur - M[0].duration) / (M[9].duration - M[0].duration), w6 = (LDur - M[4].duration) / (M[5].duration - M[4].duration);
const P3 = { L: Array.from({ length: 10 }, (_, i) => [i + 1, 1e5]), B: [[1, 1e6 * (1 - w10)], [10, 1e6 * w10]], U: [[5, 1e6 * (1 - w6)], [6, 1e6 * w6]] };
const st = (h, key) => h.reduce((s, [n, v]) => s + v * (key === 'yld' ? CURVE.par[n - 1] : M[n - 1][key]), 0) / 1e6;
ok(near(st(P3.B, 'duration'), LDur, 1e-12) && near(st(P3.U, 'duration'), LDur, 1e-12), 'barbell and bullet match the ladder’s duration');
ok(st(P3.B, 'convexity') > st(P3.L, 'convexity') && st(P3.L, 'convexity') > st(P3.U, 'convexity'), 'convexity: barbell > ladder > bullet');
ok(st(P3.U, 'yld') > st(P3.L, 'yld') && st(P3.L, 'yld') > st(P3.B, 'yld'), 'average yield: bullet > ladder > barbell (convexity is not free)');
const chg = (h, sp) => h.reduce((s, [n, v]) => s + v * FI.priceFromSpots(par(n), sp) / 100, 0) - 1e6;
for (const s of [0.01, -0.01, 0.02, -0.02]) { const sp = FI.shiftCurve(SPOTS, s); ok(chg(P3.B, sp) > chg(P3.L, sp) && chg(P3.L, sp) > chg(P3.U, sp), `parallel ${s * 100} points: barbell ahead, bullet behind`); }
ok(chg(P3.U, SCENARIOS.steepener.spots) > chg(P3.L, SCENARIOS.steepener.spots) && chg(P3.L, SCENARIOS.steepener.spots) > chg(P3.B, SCENARIOS.steepener.spots), 'steepener: bullet best, barbell worst');
ok(chg(P3.B, SCENARIOS.flattener.spots) > 0 && chg(P3.U, SCENARIOS.flattener.spots) < chg(P3.L, SCENARIOS.flattener.spots), 'flattener: barbell gains, bullet worst');
ok(near(D.ride.strip7.unchanged, FORWARDS[6], 1e-12), 'riding the strip on an unchanged curve earns the 6-to-7-year forward rate');
ok(Object.values(D.ride).every((r) => r.unchanged > SPOTS[0] && r.later < SPOTS[0]), 'every ride beats 4.00% if the curve stays put and falls short if it moves to the later curve');
ok(LATER.par.every((x, i) => x > CURVE.par[i]) && LATER.par[0] - CURVE.par[0] > LATER.par[9] - CURVE.par[9], 'the later curve is a bear flattener');
const r10 = roll(BOND.gov10.flows), pU = FI.priceFromSpots(r10, SPOTS), pL = FI.priceFromSpots(r10, LATER.spots);
ok(near(5.5 / g10.price + (pU - g10.price) / g10.price + (pL - pU) / g10.price, D.ride.gov10.later, 1e-12) && pU < g10.price, 'income + roll-down + rate change = the 10-year bond’s return; roll-down is negative for this premium bond');
const be = FI.solve((s) => (5.5 + FI.priceFromSpots(r10, FI.shiftCurve(SPOTS, s))) / g10.price - 1 - SPOTS[0], 0, 0.05);
ok(near(be * 100, 0.17, 0.005), 'a 0.17-point rise wipes out the 10-year ride’s advantage');
const pw = PSX.widgets['ps-shapes'].compute({ s1: -25, s10: 50 });
ok(pw.headline.value.startsWith('Bullet') && pw.rows[1][1] === `−$${Math.round(-chg(P3.B, SCENARIOS.steepener.spots)).toLocaleString('en-US')}`, 'ps-shapes default (the steepener): bullet best, barbell −$16,480');
ok(PSX.widgets['ps-ride'].compute({ k: 0 }).headline.value === '5 of 5' && PSX.widgets['ps-ride'].compute({ k: 100 }).headline.value === '0 of 5', 'ps-ride: 5 of 5 rides win on an unchanged curve, none on the later curve');
ok(PSX.widgets['ps-ride'].compute({ k: 100 }).rows[3][1] === `${(D.ride.gov10.later * 100).toFixed(2)}%`, 'ps-ride at the later curve reproduces the 10-year bond’s 3.62%');

console.log(fail ? `${fail} failed, ${pass} passed` : `${pass}/${pass} F09 module 2 checks passed`);
process.exit(fail ? 1 : 0);
