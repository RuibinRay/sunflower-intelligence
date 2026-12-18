// f09-m3.test.mjs — F09 module 3 (Credit and securitisation): every claim the three lessons make about the case holds,
// computed independently of the lessons' own helpers where practical, and the widgets reproduce the lessons' figures at
// their defaults and run at their input limits.
// Run: node tests/f09-m3.test.mjs
import * as C from '../assets/js/data/study/f09/case.js';
import * as FI from '../assets/js/core/fixedincome.js';
import CR from '../assets/js/data/study/f09/credit-risk.js';
import RS from '../assets/js/data/study/f09/ratings-and-spreads.js';
import SE from '../assets/js/data/study/f09/securitisation.js';
import * as CRX from '../assets/js/data/study/f09/credit-risk.ex.js';
import * as RSX from '../assets/js/data/study/f09/ratings-and-spreads.ex.js';
import * as SEX from '../assets/js/data/study/f09/securitisation.ex.js';

let pass = 0, fail = 0;
const ok = (cond, what) => { if (cond) pass++; else { fail++; console.error(`✗ ${what}`); } };
const near = (a, b, tol = 1e-6) => Math.abs(a - b) <= tol;
const D = C.DERIVED, DT = C.DEFAULT_TABLE, M = C.MIGRATION, LL = C.LANTERN_LOAN, POOL = C.POOL;
const dIdx = M[0].length - 1;

// ---------------------------------------------------------------- the lessons' own checks and answer keys
for (const L of [CR, RS, SE]) for (const c of L.checks) ok(Math.abs(c.value - c.shown) <= (c.tol ?? 0.005) + 1e-9, `${L.slug} check: ${c.what} (${c.value} vs ${c.shown})`);
for (const [name, X] of [['credit-risk', CRX], ['ratings-and-spreads', RSX], ['securitisation', SEX]]) {
  for (const it of [...X.guided, ...X.independent, ...X.check]) for (const x of it.type === 'steps' ? it.steps : [it]) {
    if (x.check) ok(Math.abs(x.check() - x.answer) <= (x.tol ?? 0.005) + 1e-9, `${name} ${x.id}: answer agrees with check`);
    if (x.wrong) for (const w of x.wrong) ok(Math.abs(w.value - x.answer) > (x.tol ?? 0.005), `${name} ${x.id}: wrong value ${w.value} is not accepted`);
  }
}

// ---------------------------------------------------------------- credit-risk: Lantern and the Coastline book
const elL = LL.balance * LL.pd * LL.lgd;
ok(near(elL, 502.71, 0.005), 'Lantern EL is $502.71');
ok(near(LL.balance * LL.lgd * Math.sqrt(LL.pd * (1 - LL.pd)), 3713.10, 0.005), 'Lantern UL is $3,713.10');
ok(LL.balance * LL.lgd * Math.sqrt(LL.pd * (1 - LL.pd)) / elL > 7, 'UL is more than seven times EL');
const book = C.COASTLINE_BOOK.reduce((s, r) => s + r.ead * r.pd * r.lgd, 0), bookEAD = C.COASTLINE_BOOK.reduce((s, r) => s + r.ead, 0);
ok(near(book, 1_102_850, 0.01) && near(bookEAD, 168e6), 'Coastline book: EL $1,102,850 on $168m');
const rates = C.COASTLINE_BOOK.map((r) => r.pd * r.lgd);
ok(rates[0] === Math.max(...rates) && C.COASTLINE_BOOK[0].ead * rates[0] === Math.max(...C.COASTLINE_BOOK.map((r) => r.ead * r.pd * r.lgd)), 'cafés carry the largest EL in dollars and per dollar');
ok(rates[2] === Math.min(...rates), 'commercial property has the lowest EL rate');
ok(rates[0] / rates[2] > 3.5 && rates[0] / rates[2] < 4, 'cafés’ EL rate is almost four times property’s');
ok(near((LL.rate - C.SPOTS[0] - LL.pd * LL.lgd) * 100, 2.78, 0.005), 'Lantern leaves 2.78 points after EL over the one-year government rate');
// diversification illustration
const ul1 = 1e6 * 0.5 * Math.sqrt(0.02 * 0.98);
ok(near(ul1, 70000, 0.5) && near(ul1 / 10, 7000, 0.05), 'one $1m loan UL $70,000; 100 independent loans UL $7,000');
// default table claims
ok(C.RATINGS.every((r) => DT[r].every((c, i) => i === 0 || c >= DT[r][i - 1])), 'cumulative PDs never fall with horizon');
for (let i = 0; i < 10; i++) ok(C.RATINGS.every((r, k) => k === 0 || DT[r][i] >= DT[C.RATINGS[k - 1]][i]), `cumulative PDs rise as ratings fall (year ${i + 1})`);
const condBBB = DT.BBB.map((c, i) => (c - (i ? DT.BBB[i - 1] : 0)) / (1 - (i ? DT.BBB[i - 1] : 0)));
ok(condBBB.every((q, i) => i === 0 || q > condBBB[i - 1]), 'BBB conditional default rate rises every year');
const condCCC = DT.CCC.map((c, i) => (c - (i ? DT.CCC[i - 1] : 0)) / (1 - (i ? DT.CCC[i - 1] : 0)));
ok(condCCC.every((q, i) => i === 0 || q < condCCC[i - 1]), 'CCC conditional default rate falls every year');
ok(near(D.bbb.conditional[4], condBBB[4], 1e-12) && near(D.bbb.averageHazard[9], -Math.log(1 - DT.BBB[9]) / 10, 1e-12), 'engine marginal PDs and hazards agree with the formulas');
ok(DT.CCC[0] * 10 > 1, 'ten times CCC’s one-year PD exceeds 100%');
const rec = Object.values(C.RECOVERY).map((r) => r.rate);
ok(rec.every((r, i) => i === 0 || r < rec[i - 1]), 'recovery falls down the capital structure in the case table order');
// Kestrel with table survival, recomputed by hand
const K = C.BOND.kestrel;
let kp = 0;
K.flows.forEach(({ t, cf }, i) => { const S = 1 - DT.B[i], dq = DT.B[i] - (i ? DT.B[i - 1] : 0); kp += (S * cf + dq * 40) / (1 + C.SPOTS[t - 1]) ** t; });
ok(near(kp, 104.656, 0.0005), `Kestrel expected-loss price is 104.656 (${kp})`);
ok(kp > K.price, 'Kestrel’s market price is below the expected-loss price');
ok(FI.zSpread({ flows: K.flows, spots: C.SPOTS, price: kp }) < D.bonds.kestrel.zSpread, 'expected loss explains only part of Kestrel’s z-spread');
ok(D.notes.credit.model.price > C.NOTES.issuePrice && D.notes.credit.modelZ < D.notes.zSpread, 'Brightcup notes: model price above issue price, model z below market z');

// ---------------------------------------------------------------- ratings-and-spreads
const bbb = M[3];
ok(near(bbb.slice(0, 3).reduce((a, b) => a + b, 0), 0.0402, 1e-12) && near(bbb.slice(4, 7).reduce((a, b) => a + b, 0), 0.049, 1e-12), 'BBB: 4.02% upgraded, 4.90% into high yield');
ok(M.every((r) => near(r.reduce((a, b) => a + b, 0), 1, 1e-9)), 'every matrix row sums to 100%');
let two = bbb[dIdx]; for (let k = 0; k < dIdx; k++) two += bbb[k] * M[k][dIdx];
ok(near(two, FI.migration(M, 2)[3][dIdx], 1e-12) && near(two, 0.0044844, 1e-9), 'BBB two-year default by paths = matrix squared = 0.44844%');
ok(near(Math.round(two * 1e4) / 1e4, DT.BBB[1], 1e-12), 'default table prints the two-year BBB PD as 0.45%');
const viaDown = [4, 5, 6].reduce((s, k) => s + bbb[k] * M[k][dIdx], 0);
ok(viaDown / (two - bbb[dIdx]) > 0.375 && viaDown / (two - bbb[dIdx]) < 0.385, 'about 38% of year-2 BBB defaults come through a downgrade');
for (const id of ['westmere', 'skyharbor', 'kestrel']) ok(D.bonds[id].zSpread > D.bonds[id].spread, `${id}: z-spread a little wider than nominal`);
const zgap = ['westmere', 'skyharbor', 'kestrel'].map((id) => (D.bonds[id].zSpread - D.bonds[id].spread) * 1e4);
ok(near(Math.min(...zgap), 0.6, 0.05) && near(Math.max(...zgap), 1.8, 0.05), 'z minus nominal runs 0.6 to 1.8 bp');
for (const id of ['westmere', 'skyharbor', 'kestrel']) { const b = C.BOND[id], n = b.flows.length; ok(b.flows[0].cf > C.CURVE.par[n - 1] * 100, `${id}: coupon above the government par yield of its maturity`); }
const kAt = (s) => FI.priceFromSpots(K.flows, C.SPOTS, D.bonds.kestrel.zSpread + s);
ok(near(kAt(0.01), 94.39, 0.005), 'Kestrel at z + 100bp is $94.39');
ok(K.price - kAt(0.01) < K.price * 0.01 * (-(kAt(1e-4) - kAt(-1e-4)) / (2e-4 * K.price)), 'convexity: exact fall smaller than the spread-duration estimate');
const sv = C.RATINGS.map((r) => D.spreadVsLoss[r].lossRate / D.spreadVsLoss[r].spread);
ok(sv.every((x, i) => i === 0 || x > sv[i - 1]), 'expected loss explains a larger share of the spread as ratings fall');
ok(sv.every((x) => x < 1), 'every spread exceeds its expected loss');
ok(near(C.SPREADS.BB - C.SPREADS.BBB, 0.014, 1e-12) && near(FI.priceAtYield(C.NOTES.flows, C.NOTES.reofferYield + 0.014, C.NOTES.freq), 89.69, 0.005), 'Brightcup downgrade scenario prices at $89.69');
ok(C.BRIGHTCUP.rating.startsWith('BBB'), 'Brightcup is rated BBB−');
// Brightcup's z-spread split, printed in basis points to one decimal so the parts add up as printed
const zB = Math.round(D.notes.zSpread * 1e5) / 10, eB = Math.round(D.notes.credit.modelZ * 1e5) / 10;
ok(near(zB, 164.1, 1e-9) && near(eB, 33.5, 1e-9) && near(Math.round((D.notes.zSpread - D.notes.credit.modelZ) * 1e5) / 10, zB - eB, 1e-9), 'notes: 164.1 = 33.5 + 130.6 basis points, consistently rounded');
// the full expected-cash-flow model needs more spread than hazard × LGD (Kestrel, B row)
const kModel = FI.riskyBondPrice({ flows: K.flows, spots: C.SPOTS, hazard: FI.hazardFromCumulative(DT.B).piecewise, recovery: 0.4 }).price;
ok(FI.zSpread({ flows: K.flows, spots: C.SPOTS, price: kModel }) > D.spreadVsLoss.B.lossRate && FI.zSpread({ flows: K.flows, spots: C.SPOTS, price: kModel }) < C.SPREADS.B, 'Kestrel: model z between hazard × LGD and the B spread');
// credit-risk: a small hazard and the one-year PD it implies round to the same 0.51%
ok((1 - Math.exp(-D.bbb.averageHazard[9])).toFixed(4) === D.bbb.averageHazard[9].toFixed(4), 'BBB ten-year hazard and its one-year PD both 0.51%');

// ---------------------------------------------------------------- securitisation
const P = D.pool;
const pay = POOL.balance * (POOL.wac / 12) / (1 - (1 + POOL.wac / 12) ** -POOL.months);
ok(near(P.month1.payment, pay, 1e-6), 'month-1 payment is the level payment');
ok(near(P.month1.cpr, 0.006, 1e-12) && near(P.month1.smm, 1 - 0.994 ** (1 / 12), 1e-12), 'month 1 at 100% PSA: CPR 0.6% (loan age 3), SMM by the formula');
ok(near(P.month1.cash, 769969.75, 0.005), 'cash to investors in month 1 is $769,969.75');
ok(near(FI.psa({ speed: 100, month: P.plateauMonth, seasoning: POOL.seasoning }), 0.06, 1e-12) && FI.psa({ speed: 100, month: P.plateauMonth - 1, seasoning: POOL.seasoning }) < 0.06, 'the pool reaches 6% CPR in pool month 28');
ok(P.wal.fast < P.wal.base && P.wal.base < P.wal.slow, 'WAL shortens as prepayments speed up');
const SQ = P.sequential;
for (const k of ['slow', 'base', 'fast']) ok(SQ[k][0].wal < SQ[k][1].wal && SQ[k][1].wal < SQ[k][2].wal, `${k}: A shorter than B shorter than C`);
for (let i = 0; i < 3; i++) ok(SQ.fast[i].wal < SQ.base[i].wal && SQ.base[i].wal < SQ.slow[i].wal, `tranche ${SEQUENTIAL_NAME(i)}: life changes with speed`);
function SEQUENTIAL_NAME(i) { return C.SEQUENTIAL[i].name; }
ok(SQ.slow[0].wal > 5 && SQ.base[0].wal < 5, 'tranche A fits a five-year horizon at 100% PSA but extends past it at 50%');
ok(SQ.base[2].wal >= 15 && SQ.base[2].wal <= 25 && SQ.fast[2].wal < 15, 'tranche C fits 15–25 years at 100% PSA, contracts below 15 at 300%');
const L = P.losses;
ok(L.mild.tranches[0].loss === 0 && L.mild.tranches[1].loss === 0 && near(L.mild.tranches[2].lossShare, 0.4), 'mild: only equity, 40%');
ok(L.severe.tranches[0].loss === 0 && near(L.severe.tranches[1].loss, 3.6e6) && L.severe.tranches[2].lossShare === 1, 'severe: equity wiped, mezz $3.6m, senior nothing');
ok(near(L.crisis.tranches[0].loss, 6e6) && L.crisis.tranches[1].lossShare === 1, 'crisis: mezz wiped, senior $6m');
// tranche formula in the lesson
const trancheLoss = (Lp, A, Dd) => Math.min(Math.max(Lp - A, 0), Dd - A) * POOL.balance;
for (const k of ['mild', 'severe', 'crisis']) L[k].tranches.forEach((t) => ok(near(trancheLoss(C.LOSS_SCENARIOS[k], t.attach, t.detach), t.loss, 1e-3), `${k} ${t.name}: formula agrees with the engine`));

// ---------------------------------------------------------------- widgets: defaults reproduce the lessons, limits run
const runAll = (W, name) => {
  for (const [id, w] of Object.entries(W)) {
    const at = (pick) => Object.fromEntries(w.inputs.map((i) => [i.id, pick(i)]));
    for (const [label, v] of [['default', at((i) => i.value)], ['min', at((i) => i.min)], ['max', at((i) => i.max)]]) {
      let out; try { out = w.compute(v); } catch (e) { out = null; console.error(e); }
      ok(out && out.headline && !/NaN|Infinity|undefined/.test(JSON.stringify(out)), `${name} ${id} runs at ${label}`);
    }
    for (const i of w.inputs) ok(near(((i.value - i.min) / i.step) % 1, 0, 1e-9) || near(((i.value - i.min) / i.step) % 1, 1, 1e-9), `${name} ${id}.${i.id}: default on the step grid`);
  }
};
runAll(CRX.widgets, 'credit-risk'); runAll(RSX.widgets, 'ratings-and-spreads'); runAll(SEX.widgets, 'securitisation');
const crl = CRX.widgets['cr-loss'].compute({ ead: Math.round(LL.balance), pd: 1.8, lgd: 40 });
ok(crl.headline.value === `$${(Math.round(LL.balance) * 0.018 * 0.4).toFixed(2)}`, 'cr-loss default is Lantern’s EL on the rounded balance');
const crb = CRX.widgets['cr-bond'].compute({ h: 0, r: 40 });
ok(crb.headline.value === `$${FI.priceFromSpots(K.flows, C.SPOTS).toFixed(2)}`, 'cr-bond at zero hazard is the risk-free price');
const rss = RSX.widgets['rs-spread'].compute({ bond: 3, ds: 100 });
ok(rss.headline.value === '$94.39', 'rs-spread default reproduces Kestrel at +100bp');
const rsp = RSX.widgets['rs-puzzle'].compute({ r: 4, rec: 40 });
ok(rsp.headline.value === `${(D.spreadVsLoss.BBB.lossRate / D.spreadVsLoss.BBB.spread * 100).toFixed(1)}%`, 'rs-puzzle default reproduces the BBB share of the spread');
const sep = SEX.widgets['se-pool'].compute({ psa: 100 });
ok(sep.headline.value === `${P.wal.base.toFixed(2)} years`, 'se-pool default reproduces the 100% PSA WAL');
const sew = SEX.widgets['se-waterfall'].compute({ loss: 8 });
ok(sew.rows[1][1].startsWith('−$3.60m, 30.0%'), 'se-waterfall default reproduces the severe-scenario mezzanine loss');
ok(SEX.widgets['se-waterfall'].compute({ loss: 15 }).rows[0][1].startsWith('−$0.00m') && SEX.widgets['se-waterfall'].compute({ loss: 15.5 }).rows[0][1] !== SEX.widgets['se-waterfall'].compute({ loss: 15 }).rows[0][1], 'senior tranche starts losing just above 15%');

console.log(fail ? `${fail} failed, ${pass} passed` : `${pass}/${pass} F09 module 3 checks passed`);
process.exit(fail ? 1 : 0);
