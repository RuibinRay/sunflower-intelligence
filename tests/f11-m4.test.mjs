// f11-m4.test.mjs — F11 module 4 (Judging alternatives): every claim the two lessons make about the case holds, the
// methods do what the lessons say, and the widgets reproduce the lessons' figures at their defaults.
// Run: node tests/f11-m4.test.mjs
import * as C from '../assets/js/data/study/f11/case.js';
import { HF_DB, HF_DB_YEARS } from '../assets/js/data/study/f11/data.js';
import * as AL from '../assets/js/core/alts.js';
import SB from '../assets/js/data/study/f11/smoothed-returns-and-biases.js';
import DA from '../assets/js/data/study/f11/due-diligence-and-allocation.js';
import * as SBX from '../assets/js/data/study/f11/smoothed-returns-and-biases.ex.js';
import * as DAX from '../assets/js/data/study/f11/due-diligence-and-allocation.ex.js';

let pass = 0, fail = 0;
const ok = (cond, what) => { if (cond) pass++; else { fail++; console.error(`✗ ${what}`); } };
const near = (a, b, tol = 1e-6) => Math.abs(a - b) <= tol;
const defaults = (w) => Object.fromEntries(w.inputs.map((i) => [i.id, i.value]));
const run = (w, over = {}) => w.compute({ ...defaults(w), ...over });
const { QUARTERS, QSERIES, SERIES, SMOOTHING, NORTHFIELD: N, CREDIT_PACING: CP, DERIVED: D, SHORT_RATE } = C;
const q = (r) => QUARTERS.map((_, k) => r.slice(3 * k, 3 * k + 3).reduce((p, x) => p * (1 + x), 1) - 1);
const sdA = (r) => AL.sd(r) * 2;
const corr = (x, y) => { const mx = AL.mean(x), my = AL.mean(y); let a = 0, b = 0, c = 0; x.forEach((v, i) => { a += (v - mx) * (y[i] - my); b += (v - mx) ** 2; c += (y[i] - my) ** 2; }); return a / Math.sqrt(b * c); };
const qMkt = q(SERIES.market), qReit = q(SERIES.reit), qBills = q(SERIES.bills);
const sharpeQ = (r, b) => (AL.mean(r) - AL.mean(b)) * 4 / sdA(r);
const text = (L) => JSON.stringify(L);

// ---------------------------------------------------------------- lesson 1: smoothed returns, survivorship and selection bias
const reRep = QSERIES.reReported, peRep = QSERIES.peReported, reTrue = QSERIES.reTrue, peTrue = QSERIES.peTrue;
const reUns = AL.geltnerUnsmooth(reRep, SMOOTHING.re), peUns = AL.geltnerUnsmooth(peRep, SMOOTHING.pe);
// Ashgrove reports about a quarter of the listed REITs' volatility and a far higher Sharpe ratio
ok(near(sdA(reRep), 0.0509, 0.0005) && near(sdA(qReit), 0.1913, 0.0005), 'Ashgrove reported vol 5.1%, REIT index 19.1%');
ok(sdA(reRep) / sdA(qReit) > 0.2 && sdA(reRep) / sdA(qReit) < 0.3 && /about a quarter of the volatility/.test(SB.blurb), 'the blurb’s “about a quarter” of the REIT volatility (5.1 ÷ 19.1 = 0.27)');
ok(sdA(reRep) < 1.05 * sdA(q(SERIES.bonds)), 'reported Ashgrove is barely riskier than the bond fund');
ok(sharpeQ(reRep, qBills) > 3 * sharpeQ(qMkt, qBills), 'Ashgrove’s reported Sharpe ratio is more than three times the market’s');
ok(sdA(peRep) < sdA(qMkt), 'buyouts reported as less volatile than the market');
// the reported series' autocorrelation estimates the smoothing parameter; the market's is near zero
ok(near(AL.autocorr(reRep), SMOOTHING.re, 0.05) && near(AL.autocorr(peRep), SMOOTHING.pe, 0.07), 'autocorrelations 0.61 and 0.44 are close to 0.6 and 0.5');
ok(Math.abs(AL.autocorr(qMkt)) < 0.15 && near(AL.autocorr(qMkt), -0.117, 0.001), 'the market’s own quarterly autocorrelation is near zero (−0.12)');
ok(near(sdA(reUns), sdA(reTrue.slice(1)), 1e-4), 'unsmoothed Ashgrove volatility equals the true one over the same 65 quarters');
// unsmoothing with the known ρ recovers the true series exactly (the simulation smoothed with the same ρ)
ok(reUns.every((x, i) => near(x, reTrue[i + 1], 1e-5)) && peUns.every((x, i) => near(x, peTrue[i + 1], 1e-5)), 'Geltner with the known ρ recovers the SIMULATED true returns (to the series’ six-decimal rounding)');
ok(reUns.length === reRep.length - 1, 'the unsmoothed series has one value fewer');
// what smoothing does: mean about unchanged, vol about halved (theory ratio 0.5), correlation and beta up, Sharpe down
ok(Math.abs(AL.mean(reUns) * 4 - AL.mean(reRep) * 4) < 0.005, 'Ashgrove’s average barely moves (10.1% vs 10.5%)');
ok(near(sdA(reRep) / sdA(reUns), Math.sqrt(0.4 / 1.6), 0.02), 'Ashgrove ratio 0.51 vs theory 0.50');
ok(corr(reUns, qMkt.slice(1)) > corr(reRep, qMkt) && corr(peUns, qMkt.slice(1)) > corr(peRep, qMkt), 'correlation with the market rises when unsmoothed');
ok(sdA(peUns) > sdA(qMkt), 'unsmoothed buyouts are more volatile than the market');
const betaU = corr(peUns, qMkt.slice(1)) * AL.sd(peUns) / AL.sd(qMkt), betaR = corr(peRep, qMkt) * AL.sd(peRep) / AL.sd(qMkt);
ok(betaR < 1 && betaU > 1 && near(betaU, 1.20, 0.005), 'buyout beta rises from 0.58 to 1.20');
ok(sharpeQ(reUns, qBills.slice(1)) < sharpeQ(reRep, qBills) / 1.5 && sharpeQ(reUns, qBills.slice(1)) > sharpeQ(qMkt, qBills), 'Ashgrove’s Sharpe roughly halves yet stays above the market’s');
ok(sdA(reUns) < sdA(qReit), 'Ashgrove remains less volatile than listed REITs after unsmoothing');
// losing quarters and the first quarter of 2020
ok(reRep.filter((x) => x < 0).length === 12 && reUns.filter((x) => x < 0).length === 17, 'Ashgrove: 12 losing quarters reported, 17 unsmoothed');
const i20 = QUARTERS.indexOf('2020-Q1');
ok(Math.min(...reUns) === reUns[i20 - 1] && Math.min(...qMkt) === qMkt[i20], '2020-Q1 is Ashgrove’s worst unsmoothed quarter and the market’s worst');
ok(reUns[i20 - 1] / qReit[i20] < 0.5 && reUns[i20 - 1] < 4 * reRep[i20], 'Ashgrove’s 2020-Q1 loss is under half the REIT loss and over four times the reported one');
// the hedge funds show no sign of stale pricing
ok(['saltire', 'kittiwake', 'meridian'].every((k) => Math.abs(AL.autocorr(C.HF_NET[k])) < 0.15), 'Northfield’s three hedge funds: |autocorrelation| below 0.15');
// the database: 200 funds, 127 live, 73 dead; survivorship and backfill bias
const funds = HF_DB.map(([id, strategy, inception, joined, last, returns]) => ({ id, strategy, inception, joined, last, live: last === null, years: HF_DB_YEARS, returns }));
ok(funds.length === 200 && funds.filter((x) => x.live).length === 127, 'database: 200 funds, 127 live');
const sv = AL.survivorshipBias(funds, { method: 'pooled' }), bf = AL.backfillBias(funds);
ok(sv.live > sv.all && sv.dead < sv.all && near(sv.bias, 0.01144, 0.0001), 'pooled survivorship bias 1.14 points');
ok(near(AL.survivorshipBias(funds, { method: 'funds' }).bias, 0.0246, 0.0001), 'fund-average survivorship bias 2.46 points');
ok(bf.backfilled > bf.reported && near(bf.bias, 0.0090, 0.0001) && bf.nBackfilled === 272 && bf.nReported === 916, 'backfill: 272 backfilled years at 9.28%, 916 real-time at 5.35%');
ok(near(sv.live - bf.reported, 0.0204, 0.0001), 'live average less real-time average: 2.04 points');
const billsY = HF_DB_YEARS.map((y) => { const i = C.MONTHS.indexOf(`${y}-01`); return SERIES.bills.slice(i, i + 12).reduce((p, x) => p * (1 + x), 1) - 1; });
ok(near(AL.mean(billsY), 0.03155, 0.0001) && bf.reported > AL.mean(billsY), 'bills averaged 3.15% over 2019–2028; real-time hedge-fund average still above bills');

// ---------------------------------------------------------------- lesson 2: due diligence and portfolio allocation
const ND = D.northfield;
ok(near(ND.spending, 102.6, 1e-9) && ND.unfunded === 500 && near(ND.privateValue, 1008, 1e-9), 'Northfield: spending 102.6, unfunded 500, illiquid 1,008');
ok(near(ND.privateValue, (0.175 + 0.07 + 0.095 + 0.065 + 0.05) * 2400 - C.REAL_ESTATE_HOLDINGS.reitFund.value - C.REAL_ASSETS_HOLDINGS.commodityFund.value, 1e-9), 'illiquid = private classes less the listed REIT and commodity index funds');
// optimiser: reported risk → all illiquid; true risk twice what is believed; unsmoothed optimum still mostly illiquid
const sl = (r) => r.slice(1);
const cov = (cols) => cols.map((a) => cols.map((b) => { const ma = AL.mean(a), mb = AL.mean(b); return a.reduce((s, x, i) => s + (x - ma) * (b[i] - mb), 0) / (a.length - 1) * 4; }));
const Vr = cov([sl(qMkt), sl(q(SERIES.bonds)), sl(peRep), sl(reRep)]), Vu = cov([sl(qMkt), sl(q(SERIES.bonds)), peUns, reUns]);
const mu = [0.085, 0.048, 0.105, 0.07];
const wr = AL.maxSharpe(mu, Vr, SHORT_RATE), wu = AL.maxSharpe(mu, Vu, SHORT_RATE);
const vol = (w, V) => Math.sqrt(AL.portVar(w, V)), shp = (w, V) => (AL.portRet(w, mu) - SHORT_RATE) / vol(w, V);
ok(wr[0] + wr[1] < 0.005, 'reported-risk optimum holds no public equity or bonds');
ok(near(vol(wr, Vu) / vol(wr, Vr), 2, 0.05), 'its true volatility is about twice the believed one');
ok(Math.abs(shp(wr, Vu) - shp(wu, Vu)) < 0.005 && shp(wr, Vr) > 1.9 * shp(wr, Vu), 'its true Sharpe ≈ the unsmoothed optimum’s; believed Sharpe about double');
ok(wu[1] > 0.15 && wu[2] + wu[3] > 0.75, 'unsmoothed optimum adds bonds but stays mostly illiquid');
const wp = [0.30, 0.12, 0.15, 0.09].map((x) => x / 0.66);
ok(near(vol(wp, Vr), 0.113, 0.0005) && near(vol(wp, Vu), 0.143, 0.0005), 'policy mix: 11.3% reported vs 14.3% unsmoothed');
// liquidity and denominator
ok(near(ND.liquidity.need, 227.2, 1e-9) && near(ND.liquidity.available, 818.76, 1e-9) && near(ND.liquidity.coverage, 3.6037, 0.0001), 'stress-year coverage 3.60×');
ok(near(ND.denominator.before, 0.42, 1e-12) && near(ND.denominator.after, 0.4704, 0.0001), 'denominator: 42.0% → 47.0%');
const bAfter = 420 * 0.92 / ND.denominator.total;
ok(bAfter > 0.18 && N.classes.find((c) => c.id === 'buyouts').actual < 0.18, 'buyouts within 18% now, above it after the shock (19.6%)');
// Takahashi–Alexander example
const ta = D.pacing.ta;
const cred1 = AL.takahashiAlexander({ commitment: 100, years: CP.fund.life, ...CP.fund });
ok(near(Math.max(...cred1.navs), 82.41, 0.01) && cred1.rows[2].nav === Math.max(...cred1.navs) && cred1.rows[0].distribution === 0 && cred1.rows[1].distribution > 0, 'a $100 direct-lending commitment peaks at a NAV of $82.4 in year 3 and pays out from its second year');
ok(ta.rows[0].nav < 30 && ta.rows[1].nav < 60, 'the buyout-style example has $25.0 and $52.7 of NAV after one and two years');
const tr = ta.rows.reduce((m, r) => (r.cumulativeNet < m.cumulativeNet ? r : m));
ok(tr.year === 4 && near(tr.cumulativeNet, -91.94, 0.01) && ta.rows.find((r) => r.cumulativeNet > 0).year === 8, 'J-curve bottoms at −91.9 in year 4, positive in year 8');
ok(Math.max(...ta.navs) < 100 * 1.12 && near(Math.max(...ta.navs), 111.11, 0.01), 'NAV peaks at 111.1');
// private-credit pacing
const P0 = D.pacing.credit.plan0.rows, H = D.pacing.credit.horizon, PK = AL.pacingSolve({ ...CP, mode: 'peak', hi: 400 });
ok(P0[0].weight > N.classes.find((c) => c.id === 'privateCredit').actual && P0[2].weight < 0.02, 'no commitments: 6.66% then collapses to 1.84% by year 3');
ok(near(PK.commitment, 21.18, 0.01) && PK.plan.rows.at(-1).weight < 0.025, 'never-above-target rule: $21.2m a year, 2.03% in year 6');
ok(near(H.commitment, 71.97, 0.01) && near(H.plan.rows[3].weight, 0.07, 1e-6), '$72.0m a year hits 7% in year 4');
ok(H.plan.weights.every((w) => w >= 0.04 && w <= 0.10) && near(H.plan.peak, 0.0782, 0.0001), 'stays within 4–10%; peak 7.82% in year 1');
ok(H.plan.rows.at(-1).unfunded < 95, 'unfunded private credit settles below today’s $95m');
// no Calder Ridge
ok(!/Calder/i.test(text(SB) + text(DA)), 'neither lesson mentions the project');

// ---------------------------------------------------------------- widgets at their defaults reproduce the lessons' figures
const wa = run(SBX.widgets['sb-ashgrove']), wb = run(SBX.widgets['sb-buyouts']);
ok(wa.headline.value.startsWith((sdA(reUns) * 100).toFixed(1)), 'sb-ashgrove default: unsmoothed vol 10.0%');
ok(wb.headline.value.startsWith((sdA(peUns) * 100).toFixed(1)), 'sb-buyouts default: unsmoothed vol 22.5%');
ok(run(SBX.widgets['sb-ashgrove'], { rho: 0 }).headline.value.startsWith((sdA(reRep) * 100).toFixed(1)), 'sb-ashgrove at ρ = 0 gives the reported vol');
const wp1 = run(DAX.widgets['da-pacing']);
ok(wp1.headline.value.startsWith((AL.pacing({ ...CP, commitments: 72 }).rows[3].weight * 100).toFixed(2)), 'da-pacing default: year-4 weight at $72m');
ok(run(DAX.widgets['da-jcurve']).headline.value === `$${ta.totalDistributed.toFixed(1)}`, 'da-jcurve default: $181.6 distributed');
ok(run(DAX.widgets['da-denominator']).headline.value === `${(ND.denominator.after * 100).toFixed(2)}%`, 'da-denominator default: 47.04%');
for (const [id, w] of Object.entries({ ...SBX.widgets, ...DAX.widgets })) for (const edge of ['min', 'max']) {
  const out = run(w, Object.fromEntries(w.inputs.map((i) => [i.id, i[edge]])));
  ok(!/NaN|Infinity|undefined/.test(JSON.stringify(out)), `${id} at ${edge}: no NaN/Infinity`);
}

// the Ashgrove exercise uses 2022-Q2 (not the worked example's 2020-Q1) and its solution prints the answer
const sbi1 = SBX.independent.find((x) => x.id === 'f11-sb-i1');
ok(/second quarter of 2022/.test(sbi1.prompt) && sbi1.answer < 0 && sbi1.solution.includes(`−${Math.abs(sbi1.answer).toFixed(2)}%`), 'sb-i1: 2022-Q2, a reported gain that unsmooths to a loss; the solution shows the answer');

// ---------------------------------------------------------------- every exercise's answer agrees with its check
for (const [name, X] of [['sb', SBX], ['da', DAX]])
  for (const it of [...X.guided, ...X.independent, ...X.check])
    for (const x of it.type === 'steps' ? it.steps : [it]) if (x.check) ok(Math.abs(x.check() - x.answer) <= (x.tol ?? 0.005), `${name} ${x.id}: answer agrees with check`);
for (const L of [SB, DA]) ok(L.references.every((r) => r.checked === '2026-12-19'), `${L.slug}: every reference opened`);

console.log(fail ? `${fail} failed, ${pass} passed` : `${pass}/${pass} F11 module 4 checks passed`);
process.exit(fail ? 1 : 0);
