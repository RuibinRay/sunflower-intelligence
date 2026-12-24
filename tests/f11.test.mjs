// f11.test.mjs — F11 Alternative Investments' case: identities with earlier courses hold, the figures the lessons quote
// come from core/alts.js (not typed), and the project's data stays apart.
// Lesson sections are appended below the marker at the end (one section per lesson, as in tests/f10.test.mjs).
// Run: node tests/f11.test.mjs
import * as C from '../assets/js/data/study/f11/case.js';
import * as AL from '../assets/js/core/alts.js';
import { RETURNS as F06_RETURNS } from '../assets/js/data/study/f06/data.js';

let pass = 0, fail = 0;
const ok = (cond, what) => { if (cond) pass++; else { fail++; console.error(`✗ ${what}`); } };
const near = (a, b, tol = 1e-6) => Math.abs(a - b) <= tol;
const D = C.DERIVED;
const pct = (x, d = 1) => (x * 100).toFixed(d);
const fix = (x, d = 1) => x.toFixed(d);
const sum = (a) => a.reduce((s, x) => s + x, 0);

for (const [what, holds] of C.IDENTITIES) ok(holds, `identity: ${what}`);

// ---------------------------------------------------------------- data
ok(C.MONTHS.length === 198 && C.MONTHS[0] === '2013-01' && C.MONTHS.at(-1) === '2029-06' && F06_RETURNS.length === 180, '198 months, January 2013 – June 2029, extending F06’s 180');
ok(C.QUARTERS.length === 66 && C.QUARTERS.at(-1) === '2029-Q2', '66 quarters to 2029 Q2');
ok(C.SERIES.saltire.slice(0, 120).every((x) => x === null) && C.SERIES.saltire.slice(120).every(Number.isFinite), 'hedge funds start in January 2023');
ok(near(C.MARKET_INDEX['2029-06-30'], 100 * C.SERIES.market.reduce((p, x) => p * (1 + x), 1), 1e-9), 'the market index compounds the monthly returns');

// ---------------------------------------------------------------- Northfield
ok(fix(D.northfield.spending) === '102.6' && D.northfield.unfunded === 500, 'spending $102.6m (4.5% of $2,280m); unfunded commitments $500m');
ok(pct(D.northfield.denominator.before) === '42.0' && pct(D.northfield.denominator.after) === '47.0', 'denominator effect: 42.0% → 47.0%');
ok(fix(D.northfield.liquidity.coverage, 2) === '3.60', 'stress-year liquidity coverage 3.60×');

// ---------------------------------------------------------------- Ironbridge IV
const IB = D.ironbridge;
ok(pct(IB.irr) === '11.4' && fix(IB.multiples.tvpi, 2) === '1.66' && fix(IB.multiples.dpi, 2) === '1.32' && fix(IB.multiples.rvpi, 2) === '0.34', 'Ironbridge net: IRR 11.4%, TVPI 1.66, DPI 1.32, RVPI 0.34');
ok(fix(IB.multiples.paidIn, 2) === '42.74' && fix(IB.navNorthfield, 2) === '14.69' && fix(IB.secondaryPrice, 2) === '13.22', 'Northfield paid in $42.74m; NAV $14.69m; a 90% secondary bid $13.22m');
ok(pct(IB.grossToNet.grossIrr) === '15.4' && fix(IB.grossToNet.grossMoic, 2) === '2.09', 'gross: IRR 15.4%, MOIC 2.09');
ok(fix(IB.pme.ks, 2) === '1.58' && pct(IB.pme.directAlpha) === '11.4', 'KS-PME 1.58; direct alpha 11.4%');
ok(fix(IB.feesTotal, 1) === '272.1' && fix(IB.contributedFund, 1) === '2137.1' && fix(IB.accruedCarry, 1) === '353.7' && IB.carryPaid === 0, 'fees $272.1m; $2,137.1m called; carry accrued $353.7m, none paid yet');
ok(pct(IB.bridge.shares.ebitdaGrowth) === '73.8' && pct(IB.bridge.shares.multiple) === '14.9' && pct(IB.bridge.shares.deleveraging) === '11.3', 'value creation: 73.8% EBITDA growth, 14.9% multiple, 11.3% debt paydown');
ok(pct(IB.dealStats.lossRatio) === '23.3', 'loss ratio 23.3%');
ok(near(IB.irr, AL.xirr([...IB.lp.flows, { date: '2029-06-30', cf: IB.navNorthfield }]), 1e-12), 'the IRR is alts.js xirr() of the LP flows and NAV');
ok(near(sum(IB.lp.flows.filter((f) => f.cf < 0).map((f) => -f.cf)), IB.contributedFund * IB.share, 1e-9), 'Northfield’s calls are 2% of the fund’s');

// ---------------------------------------------------------------- Larkspur III
const LK = D.larkspur;
ok(pct(LK.irr) === '12.1' && fix(LK.multiples.tvpi, 2) === '2.14' && fix(LK.multiples.dpi, 2) === '1.30' && fix(LK.navNorthfield, 2) === '15.88', 'Larkspur net: IRR 12.1%, TVPI 2.14, DPI 1.30, NAV $15.88m');
ok(fix(LK.pme.ks, 2) === '1.63' && pct(LK.pme.directAlpha) === '8.0', 'KS-PME 1.63; direct alpha 8.0%');
ok(pct(LK.power.topShare) === '73.8' && fix(LK.power.multiple, 2) === '2.94', 'top two companies 73.8% of value; gross multiple 2.94');
ok(fix(LK.carryPaid, 2) === '30.17' && fix(LK.accruedCarry, 2) === '79.40', 'carry paid $30.17m (on Quillfeather); $79.40m more accrued');

// ---------------------------------------------------------------- Brewbox
const BB = D.brewbox;
ok(pct(BB.foundersOwn) === '25.0' && pct(BB.larkspurOwn) === '23.3' && fix(BB.postMoney) === '44.0', 'after the A: founders 25.0%, Larkspur IV 23.3%; post-money $44.0m');
ok(BB.exits.map((e) => e.classes.map((c) => fix(c.payout, 2)).join('/') + '|' + fix(e.common, 2)).join(' ') === '1.00/0.00/0.00|0.00 10.00/0.00/0.00|0.00 11.00/6.92/2.08|0.00 11.00/10.00/5.70|13.30 15.00/15.00/9.00|21.00 25.00/25.00/15.00|35.00', 'payoffs (A/Seed II/Seed|common) at $1m, 10m, 20m, 40m, 60m, 100m');
ok(BB.exits.find((e) => e.exitValue === 40).classes.map((c) => c.converts).join() === 'false,false,true', 'at $40m only the seed converts');

// ---------------------------------------------------------------- Tern
ok(pct(D.tern.loan.yield, 2) === '10.38' && pct(D.tern.loan.effective, 2) === '10.80' && pct(D.tern.expectedLoss, 3) === '1.225', 'loan yield 10.38% (10.80% effective); expected loss 1.225%');
ok(pct(D.tern.levered.net, 2) === '9.22' && pct(D.tern.unlevered.net, 2) === '7.22', 'net to LPs: 9.22% with 1× leverage, 7.22% without');

// ---------------------------------------------------------------- hedge funds
const S = D.hedgeFunds.stats;
ok(['saltire', 'kittiwake', 'meridian', 'fundOfFunds', 'market'].map((id) => [pct(S[id].mean), pct(S[id].vol), fix(S[id].skew, 2), pct(S[id].maxDrawdown), pct(S[id].crisis)].join()).join(' ') === '8.7,7.5,-0.22,-5.6,-4.7 6.3,3.8,-2.35,-4.8,-4.8 5.9,11.0,1.30,-10.5,5.9 5.6,4.3,0.43,-2.2,-1.4 11.2,14.1,0.05,-19.4,-10.7', 'net return, volatility, skew, drawdown and crisis month, 2023 – June 2029');
const R = D.hedgeFunds.regression.saltire;
ok(fix(R.betas[0].beta, 2) === '0.36' && pct(R.alphaYear) === '1.7' && fix(R.alphaT, 2) === '0.77' && fix(R.r2, 2) === '0.47', 'Saltire: market beta 0.36, alpha 1.7% a year (t = 0.77), R² 0.47');
const K = D.hedgeFunds.kittiwake;
ok(pct(K.spreadPct, 2) === '2.98' && pct(K.ret, 2) === '4.00' && pct(K.annualised, 2) === '8.09' && pct(K.impliedProbability) === '89.8' && pct(K.breakReturn) === '-16.3', 'Kittiwake: spread 2.98%, 4.00% if it completes (8.09% a year), implied probability 89.8%, −16.3% if it breaks');

// ---------------------------------------------------------------- real estate
const RV = D.riverside.irr;
ok(pct(RV.unleveredIrr, 2) === '6.91' && pct(RV.leveredIrr, 2) === '7.88' && fix(RV.equityMultiple, 2) === '1.63' && pct(RV.cashOnCash, 2) === '3.28', 'Riverside: unlevered 6.91%, levered 7.88%, equity multiple 1.63, cash-on-cash 3.28%');
ok(fix(RV.dscr, 2) === '1.38' && fix(RV.payment, 3) === '2.544' && fix(RV.sale, 2) === '72.15' && fix(RV.equity, 2) === '29.76', 'DSCR 1.38; debt service $2.544m; sale $72.15m; equity $29.76m');
ok(fix(D.calloway.nav, 2) === '38.62' && pct(D.calloway.premium) === '-4.7' && fix(D.calloway.priceToFfo) === '16.0', 'Calloway: NAV $38.62, a 4.7% discount, 16.0× FFO');

// ---------------------------------------------------------------- commodities and infrastructure
const CF = D.coffee.roll;
ok([CF.spot, CF.roll, CF.collateral, CF.total].map((x) => pct(x, 2)).join() === '-6.87,-5.34,3.97,-8.23', 'coffee: spot −6.87%, roll −5.34%, collateral +3.97%, total −8.23%');
ok(fix(D.sedgeValley.value) === '271.7' && fix(D.sedgeValley.equity) === '91.7' && fix(D.sedgeValley.at8) === '248.5', 'Sedge Valley: $271.7m, equity $91.7m; $248.5m at 8%');

// ---------------------------------------------------------------- smoothing and bias
const SM = D.smoothing;
ok(fix(SM.re.rho, 2) === '0.61' && pct(SM.re.volReported) === '5.1' && pct(SM.re.volUnsmoothed) === '10.0', 'property fund: autocorrelation 0.61; volatility 5.1% reported, 10.0% unsmoothed');
ok(fix(SM.re.sharpeReported, 2) === '1.54' && fix(SM.re.sharpeUnsmoothed, 2) === '0.83', 'property fund Sharpe ratio 1.54 reported, 0.83 unsmoothed');
ok(fix(SM.pe.rho, 2) === '0.44' && pct(SM.pe.volReported) === '12.4' && pct(SM.pe.volUnsmoothed) === '22.5', 'buyouts: autocorrelation 0.44; volatility 12.4% reported, 22.5% unsmoothed');
ok([SM.survivorship.live, SM.survivorship.all, SM.survivorship.bias, SM.backfill.backfilled, SM.backfill.reported].map((x) => pct(x, 2)).join() === '7.39,6.25,1.14,9.28,5.35', 'database: live 7.39%, all 6.25% (bias 1.14 points); backfilled 9.28% vs reported 5.35%');
ok(fix(D.pacing.credit.horizon.commitment) === '72.0', 'private credit: $72.0m a year reaches 7% in year 4');

// ---------------------------------------------------------------- the project stays apart
const P = C.PROJECT_DERIVED;
ok(pct(P.fundII.irr) === '14.8' && pct(P.fundII.withLine.irr) === '17.3' && fix(P.fundII.withLine.m.dpi, 2) === '0.36', 'project: Fund II 14.8% without the line, 17.3% with it; DPI 0.36');
ok(pct(P.fundIII.gross.irr) === '18.1' && pct(P.fundIII.net.irr) === '13.3' && fix(P.pacing.maxCommitment) === '66.2', 'project: Fund III 18.1% gross, 13.3% net; at most $66.2m');
ok(!JSON.stringify(Object.keys(D)).match(/calder|fundIII/i), 'DERIVED has no project keys');

// ================================================================ LESSON SECTIONS — append below this line
// Each lesson's agent adds one section: '// ---- module N, lesson M: <slug>' then its checks (widgets at their defaults
// reproduce the lesson's figures; worked examples agree with DERIVED). Keep the summary line last.

console.log(fail ? `${fail} failed, ${pass} passed` : `${pass}/${pass} F11 checks passed`);
process.exit(fail ? 1 : 0);
