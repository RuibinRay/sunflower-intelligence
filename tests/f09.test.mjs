// f09.test.mjs — F09 Fixed Income and Credit's case: identities with earlier courses hold, the curve is bootstrapped
// (not typed), the figures the lessons quote come from core/fixedincome.js, and the project's data stays apart.
// Lesson sections are appended below the marker at the end (one section per lesson, as in tests/f08.test.mjs).
// Run: node tests/f09.test.mjs
import * as C from '../assets/js/data/study/f09/case.js';
import * as FI from '../assets/js/core/fixedincome.js';
import { bondAtYield, bondYield } from '../assets/js/core/fin.js';
import { duration as bulletDuration } from '../assets/js/core/investments.js';
import { BOOK, SWAP as F08_SWAP, FINANCING } from '../assets/js/data/study/f08/case.js';
import { termLoan } from '../assets/js/data/study/f07/case.js';

let pass = 0, fail = 0;
const ok = (cond, what) => { if (cond) pass++; else { fail++; console.error(`✗ ${what}`); } };
const near = (a, b, tol = 1e-6) => Math.abs(a - b) <= tol;
const D = C.DERIVED, flows = (c, f, y) => FI.flowsTo({ couponRate: c, freq: f, years: y });

for (const [what, holds] of C.IDENTITIES) ok(holds, `identity: ${what}`);

// ---------------------------------------------------------------- the curve: typed par yields, everything else derived
ok(C.CURVE.par.length === 10 && C.SPOTS.length === 10 && C.FORWARDS.length === 10, 'ten maturities');
C.CURVE.par.forEach((y, i) => ok(Math.round(y * 1e4) === y * 1e4 || near(Math.round(y * 1e4), y * 1e4, 1e-9), `par yield ${i + 1} is a whole number of basis points`));
ok(C.SPOTS.every((z, i) => near(z, FI.bootstrap(C.CURVE.par).spots[i], 0)), 'spot rates are the bootstrap of the par yields');
ok(C.DF.every((d, i) => near(d, (1 + C.SPOTS[i]) ** -(i + 1), 1e-15)), 'discount factors are (1 + z)^−t');
ok(near(C.FORWARDS[0], C.SPOTS[0], 1e-15), 'the first forward rate is the one-year spot rate');
// lesson-quoted figures (rounded as the lessons print them)
const pct = (x, d = 2) => (x * 100).toFixed(d);
ok(C.SPOTS.map((z) => pct(z, 3)).join() === '4.000,4.153,4.277,4.393,4.500,4.598,4.687,4.766,4.834,4.892', 'spot rates as printed');
ok(C.FORWARDS.map((f) => pct(f)).join() === '4.00,4.31,4.53,4.74,4.93,5.09,5.22,5.32,5.38,5.41', 'one-year forward rates as printed');
ok(pct(D.forward.f12) === '4.31' && pct(D.forward.f35) === '4.84' && pct(D.forward.f510) === '5.29', 'forward rates 1→2, 3→5, 5→10');
F08_SWAP.zeros.forEach((z, i) => ok(Math.abs(C.SPOTS[i] - z) <= 0.001, `F08's ${i + 1}-year zero (${pct(z, 1)}%) is within 0.1 point of the January curve`));

// ---------------------------------------------------------------- the bonds
for (const b of C.BONDS) {
  ok(near(FI.priceAtYield(b.flows, b.ytm, b.freq), b.price, 1e-9), `${b.name}: price and yield agree`);
  ok(near(bondAtYield({ face: 100, couponRate: b.couponRate, years: b.years, freq: b.freq }, b.ytm).price, b.price, 1e-9), `${b.name}: core/fin.js agrees`);
  ok(near(bulletDuration({ couponRate: b.couponRate, years: b.years, freq: b.freq, ytm: b.ytm }).macaulay, D.bonds[b.id].macaulay, 1e-10), `${b.name}: core/investments.js duration agrees`);
}
ok(D.bonds.gov3.price > 100 && D.bonds.gov2.price < 100 && D.bonds.gov5.price < 100 && D.bonds.gov10.price > 100, 'premium and discount government bonds');
ok(D.bonds.westmere.zSpread < D.bonds.skyharbor.zSpread && D.bonds.skyharbor.zSpread < D.bonds.kestrel.zSpread, 'z-spreads rise as ratings fall (A, BB, B)');
ok(near(D.mispriced.stripValues.reduce((a, b) => a + b, 0), D.mispriced.fair, 1e-10), 'the mispriced bond’s strips add up to its fair value');
ok(pct(D.mispriced.fair - C.MISPRICED.quote, 2) === '48.40' || near(D.mispriced.fair - C.MISPRICED.quote, 0.484, 0.001), 'the arbitrage profit is about $0.48 per $100');

// ---------------------------------------------------------------- Brightcup
ok(D.old.n === 6 && D.old.days === 322 && D.old.periodDays === 366 && D.old.days360 === 317, 'old bond: six coupons left; 322 of 366 days; 317 days 30/360');
ok(D.old.accrued.toFixed(2) === '4.40' && D.old.clean.toFixed(2) === '96.10' && D.old.dirty.toFixed(2) === '100.50', 'old bond: accrued $4.40, clean $96.10, dirty $100.50');
ok(near(FI.yieldFromClean(C.BRIGHTCUP_OLD, D.old.clean), C.BRIGHTCUP_OLD.ytm, 1e-10), 'old bond: the clean price gives back the 5.90% yield');
ok(near(bondYield({ face: 100, couponRate: 0.05, years: 6, freq: 1 }, 96.2), D.old.ytmFeb2028, 1e-9), 'F05: the February 2028 yield is core/fin.js’s');
ok(C.NOTES.issuePrice === 99.268 && pct(D.notes.ytm) === '6.35', 'notes issued at 99.268 to yield 6.35%');
ok(D.notes.calls.map((c) => pct(c.ytc)).join() === '6.96,6.69,6.50,6.37', 'notes: yields to the four call dates at the issue price');
ok(D.notes.scenario.price.toFixed(2) === '106.46' && D.notes.scenario.straightPrice.toFixed(2) === '107.70' && pct(D.notes.scenario.ytm) === '5.40', 'notes at 5.25% to worst: $106.46 (straight $107.70), YTM 5.40%');
ok(near(FI.yieldToCall({ face: 100, couponRate: C.NOTES.couponRate, freq: 2, price: D.notes.scenario.price, callYears: 8, callPrice: 100 }), C.NOTES_SCENARIO.yield, 1e-9), 'notes: at the scenario price the par call yields 5.25%');
ok(D.notes.effDuration < D.notes.straight.modified && D.notes.scenario.effDuration < D.notes.effDuration, 'notes: the call shortens effective duration, more so when it is in the money');
ok(D.notes.proForma.debtAfter === 780 && D.notes.proForma.leverageSpent.toFixed(2) === '2.90' && D.notes.proForma.headroom === 152.5, 'notes: $780m of debt, 2.90× once the cash is spent, $152.5m of headroom');
ok(D.frn.price.toFixed(2) === '99.17' && pct(D.frn.coupon) === '4.95', 'FRN: price $99.17; coupon 3.85% + 1.10% = 4.95%');
ok(near(FI.discountMargin({ ...C.FRN, price: D.frn.price }), C.FRN.discountMargin, 1e-10), 'FRN: the discount margin solves back to 1.40%');

// ---------------------------------------------------------------- inflation and Ana
ok(D.linker.indexRatio === 329.4 / 300 && D.linker.nominal.toFixed(2) === '108.52' && D.linker.real.toFixed(2) === '98.84', 'linker: real price $98.84, invoice price $108.52');
ok(pct(D.linker.breakeven.exact) === '2.58' && pct(D.linker.breakeven.approx) === '2.62', 'breakeven inflation 2.58% (approximately 2.62%)');
ok(near(D.ana.saved, 914.19 * (1.003 ** 21 - 1) / 0.003, 1e-9) && Math.round(D.ana.saved) === 19_785, 'Ana has about $19,785 saved after 21 deposits');

// ---------------------------------------------------------------- credit
ok(C.DEFAULT_TABLE.BBB[4] === 0.0171 && C.DEFAULT_TABLE.BBB[9] === 0.0498 && C.DEFAULT_TABLE.B[4] === 0.1964, 'default table: BBB 1.71% at 5 years, 4.98% at 10; B 19.64% at 5');
ok(near(D.bbb.unconditional.reduce((a, b) => a + b, 0), C.DEFAULT_TABLE.BBB[9], 1e-12), 'BBB marginal PDs add up to the 10-year cumulative');
ok(near(C.LANTERN_LOAN.balance, termLoan(FINANCING.termLoan).rows[8].end, 1e-9) && Math.round(C.LANTERN_LOAN.balance) === 69_821, 'Lantern owes $69,821 after nine payments');
ok(Math.round(D.coastline.lantern) === 503 && Math.round(D.coastline.el) === 1_102_850 && D.coastline.ead === 168_000_000, 'Coastline: EL $1,102,850 on $168 million; Lantern’s $503');

// ---------------------------------------------------------------- securitisation
ok(D.pool.wal.base.toFixed(2) === '11.35' && D.pool.wal.fast.toFixed(2) === '5.62' && D.pool.wal.slow.toFixed(2) === '14.60', 'pool WAL: 11.35 years at PSA 100, 5.62 at 300, 14.60 at 50');
ok(near(D.pool.month1.cpr, 0.006, 1e-15), 'the pool’s first month is the third month of age: 0.6% CPR at PSA 100');
ok(D.pool.plateauMonth === 28 && near(FI.psa({ month: 28, seasoning: 2 }), 0.06, 1e-15) && FI.psa({ month: 27, seasoning: 2 }) < 0.06, 'two months’ seasoning reaches the 6% plateau in pool month 28');
const seqB = D.pool.sequential.base, seqF = D.pool.sequential.fast;
ok(seqB.map((t) => t.wal.toFixed(2)).join() === '4.90,13.85,23.74' && seqF.map((t) => t.wal.toFixed(2)).join() === '2.42,6.15,12.84', 'sequential tranche WALs at PSA 100 and 300');
ok(D.pool.losses.crisis.tranches[0].loss === 6_000_000 && D.pool.losses.crisis.unabsorbed === 0, 'a 20% loss takes $6 million from the senior tranche');

// ---------------------------------------------------------------- strategies: riding the curve
const R = D.ride;
ok(['gov2', 'gov3', 'gov5', 'gov10', 'strip7'].every((k) => R[k].unchanged > C.SPOTS[0]) && R.gov2.unchanged.toFixed(4) === '0.0430' && R.strip7.unchanged.toFixed(4) === '0.0522', 'riding an upward curve that stays put beats the 4.00% one-year rate (4.30% to 5.22%)');
ok(R.gov10.later < C.SPOTS[0] && R.gov10.later < R.gov2.later, 'the bear flattener a year later leaves the long bonds below the one-year rate');
ok(near(D.notes.zSpread, D.notes.credit.modelZ + D.notes.credit.premium, 1e-15) && D.notes.zSpread.toFixed(4) === '0.0164', 'the notes’ 1.64% z-spread = expected-loss spread + premium');

// ---------------------------------------------------------------- the project's data stays apart
ok(C.TRUST.funds === BOOK.bonds && C.TRUST.liabilities.length === 4 && C.TRUST.liabilities.every((l) => l.amount === 40_000), 'the trust: $150,000, four payments of $40,000');
ok(Math.round(C.TRUST_DERIVED.pv) === 131_598 && C.TRUST_DERIVED.surplus > 18_000, 'the trust’s liabilities are worth $131,598 (surplus about $18,400)');
ok(near(C.TRUST_DERIVED.immunise.portfolio.duration, C.TRUST_DERIVED.immunise.liability.duration, 1e-12) && C.TRUST_DERIVED.immunise.redington, 'the trust can be immunised with the 2031 and 2039 bonds');
ok(!Object.keys(D).some((k) => /trust/i.test(k)), 'DERIVED (lesson data) holds nothing of the trust’s');

// ================================================================ LESSON SECTIONS — append below this line
// Each lesson's agent adds one section: '// ---- module N, lesson M: <slug>' then its checks (widgets at their defaults
// reproduce the lesson's figures; worked examples agree with DERIVED). Keep the summary line last.

console.log(fail ? `${fail} failed, ${pass} passed` : `${pass}/${pass} F09 checks passed`);
process.exit(fail ? 1 : 0);
