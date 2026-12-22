// The F13 engine against independent NumPy/SciPy fixtures (tests/make_fixtures_institutions.py), plus identities and
// edge cases. Run: node tests/institutions.test.mjs
import { readFileSync } from 'node:fs';
import * as I from '../assets/js/core/institutions.js';
import { HARBOURLINE_DAYS, SANDERLING_DAYS, FUND_LUCK } from '../assets/js/data/study/f13/data.js';

const fx = JSON.parse(readFileSync(new URL('./fixtures-institutions.json', import.meta.url)));
let pass = 0, fail = 0;
const ok = (cond, what) => { if (cond) pass++; else { fail++; console.error('  ✗', what); } };
const near = (a, b, what, tol = 1e-9) => ok(typeof a === 'number' && typeof b === 'number' && (a === b || Math.abs(a - b) <= tol * Math.max(1, Math.abs(b))), `${what}: ${a} vs ${b}`);
const section = (name) => console.log(name);

/** Compare only the keys the fixture gives; numbers within tol (relative above 1, absolute below). */
function same(got, want, what, tol) {
  if (typeof want === 'number') return near(got, want, what, tol);
  if (want === null || typeof want !== 'object') return ok(got === want, `${what}: ${got} vs ${want}`);
  if (Array.isArray(want)) { ok(got?.length === want.length, `${what}: length`); want.forEach((w, i) => same(got?.[i], w, `${what}[${i}]`, tol)); return; }
  for (const [k, w] of Object.entries(want)) if (!k.startsWith('_')) same(got?.[k], w, `${what}.${k}`, tol);
}

// ---------------------------------------------------------------- fixtures
const SPECIAL = new Set(['poolSimulation', 'datasets']);
let covered = 0;
for (const [name, cases] of Object.entries(fx)) {
  if (SPECIAL.has(name)) continue;
  section(name);
  ok(typeof I[name] === 'function', `${name} is exported`);
  covered++;
  cases.forEach((c, i) => {
    const got = I[name](...c.in);
    same(got, c.out, `${name}#${i}`, name === 'uipSpot' || name === 'forwardFx' ? 1e-8 : 1e-9);
    if (c.out?._members) ok([...got.members].sort().join() === c.out._members.join(), `${name}#${i} members`);
    if (c.out?._failed) ok([...got.failed].sort().join() === c.out._failed.join(), `${name}#${i} failed banks`);
  });
}
const functions = Object.keys(I).filter((k) => typeof I[k] === 'function' && !['ols', 'mean', 'sd', 'normQuantile', 'feeDrag'].includes(k));
const untested = functions.filter((k) => !fx[k]);
ok(untested.join() === 'crossRate', `every function has fixtures except crossRate (a product), found: ${untested.join()}`);

section('poolStats against simulation');
for (const c of fx.poolSimulation) near(I.poolStats(...c.in).sdMean / c.sdMean, 1, 'sd of the average loss, simulated', 0.01);

section('published datasets');
for (const [name, rows] of [['HARBOURLINE_DAYS', HARBOURLINE_DAYS], ['SANDERLING_DAYS', SANDERLING_DAYS]]) for (const model of ['adjusted', 'market']) {
  const want = fx.datasets[name][model];
  same(I.eventStudy({ days: rows.map((r) => r[1]), market: rows.map((r) => r[2]), stock: rows.map((r) => r[3]), estimation: want.estimation, windows: want.win, model }), { alpha: want.alpha, beta: want.beta, sd: want.sd, windows: want.windows }, `${name} ${model}`);
}

// ---------------------------------------------------------------- identities
section('identities');
{
  const owed = [[0, 90, 40, 10], [70, 0, 55, 30], [25, 60, 0, 45], [20, 15, 50, 0]], n = I.netting(owed);
  near(n.net.reduce((a, b) => a + b, 0), 0, 'net positions sum to zero');
  ok(n.gross === 510 && n.bilateral === 70 && n.multilateral === 25, `510 → 70 → 25, got ${n.gross} ${n.bilateral} ${n.multilateral}`);
  const s = I.spreadParts({ side: 'sell', price: 9.9, mid: 10, midLater: 9.96 });
  near(s.effective, s.impact + s.realised, 'effective = impact + realised'); near(s.impact, 0.08, 'the mid falling after a sale is impact');
  const loop = I.triangular({ start: 1e6, legs: [{ rate: 1.12, op: '÷' }, { rate: 1.12 * 140, op: '×' }, { rate: 140, op: '÷' }] });
  near(loop.profit, 0, 'a loop at consistent mid quotes returns the start', 1e-6);
  const T = 0.5, eu = I.forwardFx({ spot: 1.12, rQuote: 0.045, rBase: 0.0275, T }), uj = I.forwardFx({ spot: 140, rQuote: 0.015, rBase: 0.045, T, pip: 0.01 }), ej = I.forwardFx({ spot: 156.8, rQuote: 0.015, rBase: 0.0275, T, pip: 0.01 });
  near(I.crossRate(eu.forward, uj.forward), ej.forward, 'forward EUR/JPY = forward EUR/USD × forward USD/JPY');
  near(I.basis({ spot: 1.12, forward: eu.forward, rQuote: 0.045, rBase: 0.0275, T }), 0, 'the basis is zero at the parity forward');
  near(I.uipSpot({ spot: 140, rQuote: 0.015, rBase: 0.045, T: 1 }), I.forwardFx({ spot: 140, rQuote: 0.015, rBase: 0.045, T: 1 }).forward, 'uncovered parity uses the forward’s arithmetic');
  const even = I.uipSpot({ spot: 140, rQuote: 0.015, rBase: 0.045, T: 1 });
  near(I.carryReturn({ spot: 140, later: even, rBorrow: 0.015, rLend: 0.045 }), 0, 'a carry trade breaks even at the parity spot');
  const base = { withdrawals: 398, layers: [{ name: 'liquid', cash: 326, loss: 22 }], loans: 920, equity: 105, unrealised: 34 };
  let last = Infinity, falls = true;
  for (let d = 0; d <= 0.9; d += 0.05) { const m = I.fireSale({ ...base, discount: d }).markedEquity; if (m > last + 1e-9) falls = false; last = m; }
  ok(falls, 'marked equity never rises with the discount');
  near(I.fireSale({ ...base, discount: I.breakingDiscount({ need: 72, equity: 71 }) }).markedEquity, 0, 'the breaking discount leaves nothing');
  near(I.fireSale({ ...base, withdrawals: I.breakingRun({ liquid: 326, equity: 71, discount: 0.5 }), discount: 0.5 }).markedEquity, 0, 'so does the breaking run');
  const q = I.shortSqueeze({ shares: 1000, price: 50, margin: 0.5, maintenance: 0.3 });
  near(q.ratioAt(q.callPrice), 0.3, 'equity is 30% at the call price'); near(q.equityAt(50), 25_000, 'and starts at the margin');
  const r = I.resolution({ recovery: 540, secured: 40, insured: 380, uninsured: 180 });
  near(r.fundLoss + r.uninsuredLoss, 60, 'the fund and the uninsured share the shortfall');
  const n1 = I.newsMove({ value: 54, shares: 18, probability: 0.4 });
  near(0.4 * n1.move + 0.6 * n1.ifNot, 0, 'the expected surprise is zero'); near(n1.priced + n1.move, n1.full, 'priced + move = full value');
  const f = FUND_LUCK.yearsBeaten;
  ok(f.reduce((a, b) => a + b, 0) === FUND_LUCK.funds && FUND_LUCK.transition.every((row) => row.reduce((a, b) => a + b, 0) === 200), 'fund counts add up');
  const order = I.claimPayment({ loss: 18_400, deductible: 2_500, value: 75_000, insured: 45_000, clause: 0.8 });
  near(order.payment, 18_400 * 0.75 - 2_500, 'coinsurance: scale first, then the deductible'); ok(order.payment !== (18_400 - 2_500) * 0.75, 'which is not the other order');
}

section('edge cases');
{
  ok(I.ptWeight(0, 0.61) === 0 && I.ptWeight(1, 0.61) === 1, 'weights are exact at 0 and 1');
  ok(I.ptProspect([]) === 0 && Number.isNaN(I.ptProspect([{ x: 1, p: 0.7 }, { x: 2, p: 0.7 }])), 'an empty prospect is worth 0; probabilities above 1 give NaN');
  const none = I.fireSale({ withdrawals: 0, layers: [{ name: 'cash', cash: 78 }], discount: 0.5, loans: 100, equity: 10 });
  ok(none.loansSold === 0 && none.bookEquity === 10 && none.solvent, 'no withdrawals, no sale');
  const free = I.fireSale({ withdrawals: 100, layers: [], discount: 0, loans: 100, equity: 10 });
  ok(free.loansSold === 100 && free.loanLoss === 0, 'a zero discount costs nothing');
  const worthless = I.fireSale({ withdrawals: 100, layers: [], discount: 1, loans: 100, equity: 10 });
  ok(worthless.unmet === 100 && !worthless.solvent, 'unsaleable loans raise nothing'); ok(!!I.fireSale({ withdrawals: 1, discount: 1.2, loans: 1, equity: 1 }).error, 'a discount above 1 is an error');
  ok(I.breakingDiscount({ need: 100, equity: 0 }) === 0 && I.breakingDiscount({ need: 0, equity: 10 }) === 1 && I.breakingRun({ liquid: 10, equity: 5, discount: 0 }) === Infinity, 'breaking points at the limits');
  const thin = I.walkBook({ levels: [{ price: 10, size: 100 }], size: 500, mid: 9.99 });
  ok(thin.filled === 100 && thin.unfilled === 400 && thin.left.length === 0, 'an order larger than the book is part-filled');
  const nothing = I.walkBook({ levels: [{ price: 10, size: 100 }], size: 50, mid: 9.99, limit: 9.95 });
  ok(nothing.filled === 0 && nothing.cost === 0 && Number.isNaN(nothing.average) && nothing.left[0].size === 100, 'an unmarketable limit order fills nothing');
  const one = { p: 0.03, severity: 1000 };
  near(I.poolStats({ ...one, n: 500, rho: 1 }).sdMean, I.poolStats(one).sdOne, 'perfectly correlated losses do not pool');
  near(I.poolStats({ ...one, n: 400 }).sdMean * 20, I.poolStats(one).sdOne, 'independent losses fall with √n');
  ok(I.poolStats({ p: 1, severity: 1000, n: 9 }).sdMean === 0, 'a certain loss has no risk');
  ok(Number.isNaN(I.grossPremium({ expected: 100, expenseRatio: 0.7, marginRatio: 0.3 })) && Number.isNaN(I.bubbleGrowth({ required: 0.1, crash: 1 })), 'impossible ratios give NaN');
  const full = I.claimPayment({ loss: 18_400, deductible: 2_500, value: 75_000, insured: 90_000, clause: 0.8 }), total = I.claimPayment({ loss: 75_000, deductible: 2_500, value: 75_000, insured: 60_000, clause: 0.8 });
  ok(full.scale === 1 && full.payment === 15_900, 'over-insuring never pays more than the loss'); ok(total.payment === 60_000, 'nor more than the sum insured');
  ok(I.eventStudy({ market: [0], stock: [0, 1], days: [0], estimation: [-5, -1], windows: [] }).error && I.eventStudy({ market: [0, 0, 0, 0], stock: [0, 0, 0, 1], days: [-3, -2, -1, 0], estimation: [-3, -1], windows: [[-1, 0]] }).error, 'bad lengths and overlapping windows are errors');
  const flat = I.deleverage({ equity: 20, leverage: 5, shock: 0.05, impact: 0 });
  near(flat.totalFall, 0.05, 'no price impact, no spiral'); ok(I.deleverage({ equity: 5, leverage: 20, shock: 0.06, impact: 0.001 }).bust, '20 times leverage does not survive a 6% fall');
  ok(I.runPath({ reserves: 78, flows: [21, 34, 18, 6, -5] }).short !== null, 'without the loan reserves run out');
  ok(I.lcr({ level1: 10, level2a: 100, outflows: [{ amount: 100, rate: 0.1 }] }).capped, 'level 2 assets are capped');
  near(I.realRate({ nominal: -0.005, inflation: -0.01 }).exact, 0.995 / 0.99 - 1, 'negative rates work');
  ok(I.riskShift({ equity: 5, rate: 0.02, safe: 102, risky: [{ p: 1, value: 90 }] }).threshold !== undefined, 'risk shifting returns a threshold or null');
}

console.log(`\n${pass} passed, ${fail} failed (${covered} functions with fixtures)`);
process.exit(fail ? 1 : 0);
