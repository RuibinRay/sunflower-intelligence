// f10.test.mjs — F10 Valuation, Mergers and Restructuring's case: identities with earlier courses hold, the figures the
// lessons quote come from core/deals.js (not typed), and the project's data stays apart.
// Lesson sections are appended below the marker at the end (one section per lesson, as in tests/f09.test.mjs).
// Run: node tests/f10.test.mjs
import * as C from '../assets/js/data/study/f10/case.js';
import * as DL from '../assets/js/core/deals.js';
import { COMPANIES } from '../assets/js/data/study/f06/case.js';
import { CURVE, BOND as F09_BOND } from '../assets/js/data/study/f09/case.js';

let pass = 0, fail = 0;
const ok = (cond, what) => { if (cond) pass++; else { fail++; console.error(`✗ ${what}`); } };
const near = (a, b, tol = 1e-6) => Math.abs(a - b) <= tol;
const D = C.DERIVED;
const pct = (x, d = 1) => (x * 100).toFixed(d);
const fix = (x, d = 1) => x.toFixed(d);

for (const [what, holds] of C.IDENTITIES) ok(holds, `identity: ${what}`);

// ---------------------------------------------------------------- Morrow & Pike: cost of capital and DCF
const M = D.morrow;
ok(pct(M.costOfCapital.ke, 2) === '9.78' && pct(M.costOfCapital.kd, 2) === '6.23' && pct(M.costOfCapital.wacc, 2) === '9.11', 'cost of equity 9.78%, cost of debt 6.23%, WACC 9.11%');
ok(near(M.costOfCapital.ke, CURVE.par[9] + 0.9 * 0.055, 1e-15), 'cost of equity = F09’s ten-year yield + 0.90 × 5.5%');
ok(M.forecast.map((r) => fix(r.revenue)).join() === '886.5,948.5,1005.4,1055.7,1097.9', 'revenue 2029–2033 as printed');
ok(M.fcff.map((x) => fix(x)).join() === '69.4,74.8,79.8,84.3,88.3', 'FCFF 2029–2033 as printed');
ok(M.forecast.every((r) => near(r.fcff, DL.fcff({ ebit: r.ebit, tax: 0.25, da: r.da, capex: r.capex, dNwc: r.dNwc }), 1e-12)), 'FCFF from deals.js fcff()');
ok(fix(M.tv) === '1487.9' && fix(M.ev) === '1322.9' && pct(M.tvShare) === '76.0', 'terminal value $1,487.9m; EV $1,322.9m at 30 June 2029; 76% from the terminal value');
ok(fix(M.equity) === '1193.9' && fix(M.perShare, 2) === '29.43' && fix(M.diluted, 3) === '40.571', 'equity $1,193.9m; $29.43 a share on 40.571m diluted shares');
ok(near(M.bridge.equity, M.ev - 160 + 36 - 16 - 0.75 * 12 + 20, 1e-9), 'the bridge by hand');
ok(fix(M.leasesIfDeducted, 2) === '28.36', 'deducting the leases as well would double count them: $28.36 (diluted)');
ok(fix(M.market.undisturbed.pe) === '17.1' && fix(M.market.undisturbed.evEbitda, 2) === '10.26', 'undisturbed: P/E 17.1, EV/EBITDA 10.26');
ok(fix(M.eps2028, 3) === '1.693', 'FY2028 EPS $1.693');
ok(fix(M.terminal.impliedMultiple, 2) === '8.74' && pct(M.terminal.impliedGrowthExit, 2) === '3.86', 'Gordon TV is 8.74× 2033 EBITDA; the 10.26× exit multiple implies 3.86% growth');
ok(fix(M.terminal.perShareExit, 2) === '33.56' && fix(M.terminal.perShareDriver, 2) === '25.07', 'per share with an exit multiple $33.56; with the value driver $25.07');
ok(pct(M.roic, 2) === '10.92', 'ROIC 10.92%');
ok(fix(M.routes.equityFcff) === '1101.3', 'FCFF and FCFE routes: $1,101.3m at 1 January 2029');
ok(fix(M.recap.apv.value) === '1306.1' && fix(M.recap.taxShields) === '73.5' && pct(M.recap.rd, 2) === '6.53', 'recapitalisation APV $1,306.1m, of which tax shields $73.5m; new debt at 6.53%');

// ---------------------------------------------------------------- the deal
const X = D.deal;
ok(pct(X.premium) === '31.0' && fix(X.synergyNpv) === '241.8' && fix(X.synergyPerShare, 2) === '5.90', 'premium 31.0%; synergies worth $241.8m, $5.90 a share');
ok(fix(X.premiumTotal) === '368.9' && pct(X.synergyShareOfPremium) === '65.5' && fix(X.strategicMax, 2) === '34.57', 'premium $368.9m; synergies cover 65.5%; Harbour Street can pay at most $34.57');
ok(fix(X.evEbitdaAtOffer, 2) === '13.26' && fix(X.peAtOffer) === '22.4' && fix(X.exchangeRatio, 4) === '1.9487', 'at $38: 13.26× EBITDA, 22.4× earnings; 1.9487 Harbour shares a share');
ok(['cash', 'stock', 'half'].map((k) => pct(X.accretion[k].accretion)).join() === '3.7,-15.5,-8.3', '2030 EPS: cash +3.7%, shares −15.5%, half and half −8.3%');
ok(['cash', 'stock', 'half'].map((k) => pct(X.accretionRunRate[k].accretion)).join() === '12.2,-10.4,-1.9', 'at the run-rate synergies: +12.2%, −10.4%, −1.9%');
ok(fix(X.breakeven.stock) === '78.0' && fix(X.breakeven.cash) === '-2.9', 'breakeven synergies: $78.0m for shares; none needed for cash');
ok(pct(X.accretion.stock.ownership.target) === '40.0', 'Morrow & Pike’s holders would own 40.0% of the combined firm');
ok(fix(X.leverageAfterCash, 2) === '5.00' && fix(X.harbourLeverageNow, 2) === '2.51', 'an all-cash deal takes Harbour Street from 2.51× to 5.00× net debt ÷ EBITDA');

// ---------------------------------------------------------------- the LBO
const L = D.lbo;
ok(fix(L.ev) === '1431.2' && fix(L.entryMultiple, 2) === '10.84' && pct(L.premium) === '10.3', 'Ironbridge at $32: EV $1,431.2m, 10.84× LTM EBITDA, a 10.3% premium');
ok(fix(L.uses.total) === '1494.6' && fix(L.debt0) === '792.0' && fix(L.equityIn) === '702.6', 'uses $1,494.6m: debt $792.0m, sponsor equity $702.6m');
ok(pct(L.irr) === '20.1' && fix(L.moic, 2) === '2.50' && fix(L.equityOut) === '1757.0', 'IRR 20.1%, MOIC 2.50×, equity out $1,757.0m');
ok(fix(L.run.exitDebt) === '528.3' && fix(L.run.exitEbitda) === '206.4', 'at exit: debt $528.3m, EBITDA $206.4m');
ok(fix(L.max.entryMultiple, 2) === '10.87' && fix(L.max.perShare, 2) === '32.08' && pct(L.consensus.irr) === '13.8', 'Ironbridge’s 20% maximum: 10.87×, $32.08; on the analysts’ plan IRR 13.8%');
ok(near(L.max.ev, L.max.entryMultiple * C.MORROW.ltm.ebitda, 1e-9), 'the maximum EV is the multiple × LTM EBITDA');

// ---------------------------------------------------------------- peers and Harbour Street
ok(fix(D.peers.fit.r2, 2) === '0.78' && fix(D.peers.fit.slope) === '38.9' && fix(D.peers.fit.intercept, 2) === '7.00' && fix(D.peers.medianEvEbitda, 2) === '9.34', 'peers: EV/EBITDA = 7.00 + 38.9 × growth, R² 0.78; median 9.34×');
ok(C.PEERS.length === 10 && C.PEERS.every((p) => p.fictional), 'ten peers, all fictional');
ok(fix(D.harbour.sotp.ev) === '4018.0' && fix(D.harbour.sotp.perShare, 2) === '24.23' && pct(D.harbour.sotp.discount) === '11.4', 'Harbour Street: parts worth $4,018m, $24.23 a share; a conglomerate discount of 11.4%');
ok(fix(D.harbour.breakUp.perShare, 2) === '21.27' && fix(D.harbour.breakUp.costs, 1) === '355.5', 'break-up: $21.27 a share after $355.5m of costs');

// ---------------------------------------------------------------- Kestrel
const K = D.kestrel;
ok(K.z.map((z) => fix(z.z, 2)).join() === '2.32,2.12,1.79', 'Altman Z 2.32, 2.12, 1.79');
ok(fix(K.notesAccrued, 3) === '14.356' && near(K.notesAccrued, 400 * F09_BOND.kestrel.couponRate * 152 / 360, 1e-12), 'notes’ accrued interest $14.356m (152 days of 8.50% on $400m, 30/360)');
ok(Object.values(K.recoveries).map((r) => pct(r.rate || 0)).join() === '100.0,92.8,28.1,28.1,0.0,0.0', 'recoveries: ABL 100%, term loan 92.8%, notes and trade 28.1%, subordinated and shares nothing');
ok(fix(K.notesPer100, 2) === '29.14' && K.plan.rows.map((r) => pct(r.share)).join() === '0.0,28.9,59.0,12.1', 'notes recover $29.14 per $100; new equity 28.9% / 59.0% / 12.1%');
ok(fix(K.merton.equity) === '100.1' && pct(K.merton.spread, 2) === '11.29' && fix(K.probabilityWeighted) === '597.9', 'equity as a call $100.1m, spread 11.29%; probability-weighted value $597.9m');

// ---------------------------------------------------------------- cyclical and young
ok(fix(D.carrick.peTrailing) === '6.9' && fix(D.carrick.peNormalised) === '12.5', 'Carrick: P/E 6.9 on 2028 earnings, 12.5 on normalised');
ok(fix(D.brewbox.value, 2) === '27.55' && fix(D.brewbox.runway) === '1.6', 'Brewbox: $27.55m probability-weighted; 1.6 years of cash');

// ---------------------------------------------------------------- the project's data stays apart
ok(!JSON.stringify(Object.keys(D)).match(/bid|calder|brightcup/i), 'DERIVED has no project keys');
ok(C.BID.bidder === 'Calder Ridge Partners' && C.BID.holding === 1000, 'BID: Calder Ridge, Hollis Avery’s 1,000 shares');
ok(fix(C.BID_DERIVED.standalone, 2) === '43.56' && pct(C.BID_DERIVED.premium) === '11.0' && pct(C.BID_DERIVED.offerVsStandalone) === '5.0', 'project: standalone $43.56; $45.75 is an 11.0% premium, 5.0% above standalone');
ok(pct(C.BID_DERIVED.irrAtOffer) === '19.8' && fix(C.BID_DERIVED.maxLbo.perShare, 2) === '45.49' && fix(C.BID_DERIVED.strategicMax, 2) === '48.22', 'project: Calder’s IRR 19.8%; its 20% maximum $45.49; a strategic buyer up to $48.22');
ok(COMPANIES.brightcup.shares === 50, 'F06’s 50 million Brightcup shares');

// ================================================================ LESSON SECTIONS — append below this line
// Each lesson's agent adds one section: '// ---- module N, lesson M: <slug>' then its checks (widgets at their defaults
// reproduce the lesson's figures; worked examples agree with DERIVED). Keep the summary line last.

console.log(fail ? `${fail} failed, ${pass} passed` : `${pass}/${pass} F10 checks passed`);
process.exit(fail ? 1 : 0);
