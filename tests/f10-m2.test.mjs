// f10-m2.test.mjs — F10 module 2 (Relative and sum-of-the-parts): every claim the two lessons make about the case
// holds, the adjustments and the break-up do what the lessons say, and the widgets reproduce the lessons' figures at
// their defaults. Run: node tests/f10-m2.test.mjs
import * as C from '../assets/js/data/study/f10/case.js';
import * as DL from '../assets/js/core/deals.js';
import { fit } from '../assets/js/core/regression.js';
import MU from '../assets/js/data/study/f10/choosing-and-adjusting-multiples.js';
import SP from '../assets/js/data/study/f10/sum-of-the-parts.js';
import * as MUX from '../assets/js/data/study/f10/choosing-and-adjusting-multiples.ex.js';
import * as SPX from '../assets/js/data/study/f10/sum-of-the-parts.ex.js';

let pass = 0, fail = 0;
const ok = (cond, what) => { if (cond) pass++; else { fail++; console.error(`✗ ${what}`); } };
const near = (a, b, tol = 1e-6) => Math.abs(a - b) <= tol;
const defaults = (w) => Object.fromEntries(w.inputs.map((i) => [i.id, i.value]));
const run = (w, over = {}) => w.compute({ ...defaults(w), ...over });
const median = (a) => { const s = [...a].sort((x, y) => x - y), n = s.length; return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2; };
const D = C.DERIVED, M = C.MORROW, H = C.HARBOUR, A = C.ACTIVIST, R = D.peers.rows, F = D.peers.fit;
const row = (id) => R.find((r) => r.id === id), src = (id) => C.PEERS.find((p) => p.id === id);
const text = (L) => JSON.stringify([L.concept, L.theory, L.examples, L.mistakes, L.application, L.summary]);

// ---------------------------------------------------------------- lesson 1: choosing and adjusting multiples
// the peer table: ten companies, one price date, Brightcup only a row (no figure about it in the prose)
ok(R.length === 10 && C.PEERS.every((p) => p.price > 0), 'ten peers, all priced');
ok(!/Brightcup/.test(JSON.stringify([MU.theory, MU.examples, MU.mistakes, MU.application, MU.summary])), 'Brightcup appears only as a row of the peer table');
ok(!/Brightcup/.test(JSON.stringify([SP.concept, SP.theory, SP.examples, SP.application])), 'the sum-of-the-parts lesson does not mention Brightcup');
// medians: adjusted 9.34× (the case), as reported 9.08×, Morrow 9.9% above
ok(near(D.peers.medianEvEbitda, 9.336, 0.0005) && near(median(R.map((r) => r.evEbitda)), D.peers.medianEvEbitda, 1e-12), 'adjusted median 9.34×');
const asRep = R.map((r) => { const p = src(r.id); return r.evReported / (p.fyEnd === 3 ? p.ebitdaFy[2029] : p.fyEnd === 9 ? p.ebitdaFy[2028] : p.ebitda); });
ok(near(median(asRep), 9.08, 0.005) && median(asRep) < D.peers.medianEvEbitda, 'median as reported 9.08×, below the adjusted median');
ok(near(row('morrow').evEbitda / D.peers.medianEvEbitda - 1, 0.099, 0.0005), 'Morrow & Pike 9.9% above the median');
// one-offs: Tidewater’s charge added back, Bellwether’s gain removed
ok(near(row('tidewater').evEbitdaReported, 11.51, 0.005) && near(row('tidewater').evEbitda, 10.66, 0.005), 'Tidewater 11.51× → 10.66×');
ok(near(row('bellwether').evEbitdaReported, 7.86, 0.005) && near(row('bellwether').evEbitda, 8.38, 0.005), 'Bellwether 7.86× → 8.38×');
// leases: Saltmarsh on the US GAAP basis; both one-sided fixes wrong in opposite directions
const sa = row('saltmarsh');
ok(sa.reportedEbitda - sa.ebitda === 14 && near(sa.evReported - sa.ev, 90, 1e-9), 'Saltmarsh: rent out of EBITDA, leases out of EV');
ok(near(sa.evEbitda, 9.73, 0.005) && near(sa.evEbitdaReported, 9.34, 0.005), 'Saltmarsh 9.73× adjusted, 9.34× reported');
ok(sa.evReported / sa.ebitda > sa.evEbitda && sa.ev / sa.reportedEbitda < sa.evEbitda, 'one-sided lease fixes err in opposite directions');
// stock pay: kept as a cost; adding it back flatters Quayside
const qu = row('quayside');
ok(near(qu.evEbitda, 11.33, 0.005) && near(qu.ev / (qu.ebitda + src('quayside').stockPay), 10.34, 0.005), 'Quayside 11.33×, 10.34× with stock pay added back');
// calendarising and LTM
ok(row('copperline').ebitda === 94 && row('quayside').ebitda === 62.5, 'calendar 2028 EBITDA: Copperline 94, Quayside 62.5');
ok(near(row('copperline').ev / 96, 8.76, 0.005) && near(row('quayside').ev / 60, 11.80, 0.005), 'latest-year multiples 8.76× and 11.80×');
ok(M.ltm.ebitda === 132 && near(row('morrow').ev / M.ltm.ebitda, 9.89, 0.005), 'LTM EBITDA 132.0, 9.89× LTM');
// the regression and Morrow’s place on it
ok(near(F.intercept, 7.00, 0.005) && near(F.slope, 38.86, 0.005) && near(F.r2, 0.78, 0.005) && F.n === 10, 'EV/EBITDA = 7.00 + 38.86 g, R² 0.78');
ok(near(D.peers.morrowFitted, 9.72, 0.005) && near(D.peers.morrowResidual, 0.54, 0.005) && D.peers.morrowResidual < F.se, 'Morrow fitted 9.72×, 0.54 above, within one standard error');
const share = (D.peers.morrowFitted - D.peers.medianEvEbitda) / (row('morrow').evEbitda - D.peers.medianEvEbitda);
ok(share > 0.35 && share < 0.45, 'growth explains about two-fifths of Morrow’s gap over the median');
const F2 = fit(R.map((r) => r.evEbitda), { growth: R.map((r) => r.growth), roic: R.map((r) => r.roic) });
ok(F2.r2 > F.r2 && near(F2.r2, 0.93, 0.005) && F2.coefs[2].estimate > 0, 'adding ROIC raises R² to 0.93 with a positive coefficient');
const resid = F.residuals, ro = R.map((r) => r.roic);
const ri = (id) => R.findIndex((r) => r.id === id);
ok(resid[ri('harbour')] < -0.5 && resid[ri('graniteview')] < -0.5 && Math.min(...C.PEERS.map((p) => p.roic)) === src('tidewater').roic, 'Harbour Street and Graniteview well below the line; Tidewater has the lowest ROIC');
const resid2 = row('morrow').evEbitda - (F2.coefs[0].estimate + F2.coefs[1].estimate * src('morrow').growth + F2.coefs[2].estimate * src('morrow').roic);
ok(near(F2.sigma, 0.41, 0.005) && near(resid2 / F2.sigma, 1.4, 0.05) && resid2 > F2.sigma, 'two-variable SE 0.41: Morrow 1.4 standard errors above, not within one');
ok(near(F.adjR2, 0.75, 0.005) && near(F2.adjR2, 0.90, 0.005), 'adjusted R² 0.75 and 0.90');
ok(resid[R.findIndex((r) => r.id === 'saltmarsh')] > 0.9 && resid[R.findIndex((r) => r.id === 'fernhill')] > 0.8 && Math.abs(resid[R.findIndex((r) => r.id === 'tidewater')]) < 0.05, 'Saltmarsh and Fernhill well above the line; Tidewater on it');
ok([...C.PEERS].sort((a, b) => b.growth - a.growth)[1].id === 'tidewater', 'Tidewater grows faster than all but one peer');
ok(ro.length === 10 && MU.checks.find((c) => c.what === 'Residual–ROIC correlation').value > 0.8, 'residuals correlate 0.81 with ROIC');
const implied = (row('morrow').evEbitda - F.intercept) / F.slope;
ok(near(implied, 0.084, 0.0005) && implied > src('morrow').growth, 'Morrow’s multiple implies 8.4% growth on the line, above the analysts’ 7.0%');
// values at the yardsticks; the DCF
const claims = row('morrow').ev - row('morrow').marketCap;
ok(claims === 129, 'net debt and other claims $129m');
const ps = (m) => DL.perShareValue({ equity: m * M.fy2028.ebitda - claims, shares: M.shares, options: M.options }).perShare;
ok(near(ps(D.peers.medianEvEbitda), 26.21, 0.005) && near(ps(D.peers.morrowFitted), 27.37, 0.005) && near(D.morrow.perShare, 29.43, 0.005), 'median $26.21, line $27.37, DCF $29.43');
ok(near(ps(row('morrow').evEbitda), M.undisturbed.price, 0.01), 'the closed-form bridge reproduces $29.00 at the trading multiple');
const lo = ps(D.peers.morrowFitted - F.se), hi = ps(D.peers.morrowFitted + F.se);
ok(near(hi - ps(D.peers.morrowFitted), 2.01, 0.005) && lo < M.undisturbed.price && M.undisturbed.price < hi && D.morrow.perShare > hi && D.morrow.perShare - hi < 0.1, 'the line ± one SE ($25.35–$29.37) holds the $29.00 price; the DCF’s $29.43 sits at its upper edge');
ok(near(D.morrow.terminal.perShareDriver, 25.07, 0.005) && near(0.03 / D.morrow.reinvestment2033, 0.264, 0.001), 'the DCF’s Gordon TV implies 26% on new capital; with the value-driver TV it gives $25.07');
// transaction multiples
ok(near(D.deal.evEbitdaAtOffer, 13.26, 0.005) && near(D.deal.evAtOffer / M.ltm.ebitda, 12.78, 0.005) && near(D.deal.premium, 0.3103, 0.0001), 'offer 13.26× (12.78× LTM), 31.0% premium');
ok(near(D.deal.evAtOffer / row('morrow').ev - 1, 0.293, 0.0005) && D.deal.evAtOffer / row('morrow').ev - 1 < D.deal.premium, 'enterprise premium 29.3%, smaller than the share premium');
ok(near(D.lbo.entryMultipleFy2028, 11.25, 0.005) && near(D.lbo.entryMultiple, 10.84, 0.005), 'Ironbridge 11.25× FY2028, 10.84× LTM');
ok(near(D.lbo.entryMultiple, D.lbo.ev / M.ltm.ebitda, 1e-9) && near(D.lbo.entryMultipleFy2028, D.lbo.ev / M.fy2028.ebitda, 1e-9), 'the LBO lesson’s 10.84× is the same enterprise value on LTM EBITDA');
ok(near(D.morrow.market.june30.ev / M.fy2028.ebitda, 12.89, 0.005), '30 June price is 12.89× FY2028');
// what the multiple implies through the value driver
const W = D.morrow.costOfCapital.wacc, eb = M.fy2028.ebit / M.fy2028.ebitda;
const just = (g, r = D.morrow.roic) => 0.75 * eb * (1 + g) * (1 - g / r) / (W - g);
ok(near(just(0.03), 7.16, 0.005), 'value driver at 3% justifies 7.16×');
ok(just(0.068) < row('morrow').evEbitda && just(0.0685) > row('morrow').evEbitda, 'constant growth of about 6.8% justifies 10.26×');
ok(C.MORROW_FORECAST.growth.join() === '0.08,0.07,0.06,0.05,0.04' && C.MORROW_FORECAST.terminalGrowth === 0.03, 'DCF growth 8% to 4% then 3%');
// widgets
const wi = run(MUX.widgets['mu-implied']);
ok(wi.headline.value === '$29.00', 'implied-value widget gives $29.00 at the default multiple');
ok(run(MUX.widgets['mu-implied'], { m: 13.26 }).headline.value === `$${ps(13.26).toFixed(2)}`, 'implied-value widget at the offer multiple');
for (const m of [6, 15]) ok(/^\$-?\d/.test(run(MUX.widgets['mu-implied'], { m }).headline.value), `implied-value widget works at ${m}×`);
ok(MUX.widgets['mu-regression'].y.values.length === 10 && MUX.widgets['mu-regression'].xs.every((x) => x.values.length === 10), 'regression widget has ten peers');

// ---------------------------------------------------------------- lesson 2: sum of the parts
const S = D.harbour.sotp, B = D.harbour.breakUp;
ok(S.rows.map((r) => r.ev).join() === '1232,2055,1071' && S.segmentsEv === 4358 && S.corporateValue === -340 && S.ev === 4018, 'segments 1,232 + 2,055 + 1,071 − 340 = 4,018');
ok(S.equity === 2908 && near(S.perShare, 24.23, 0.005), 'equity 2,908, $24.23 a share');
ok(D.harbour.evUndisturbed === 3558 && near(S.discount, 0.114, 0.0005), 'market EV 3,558; discount 11.4%');
ok(near(1 - H.undisturbed.price * H.shares / S.equity, 0.158, 0.0005), 'equity discount 15.8%');
ok(near((S.ev - 3558) / 470.5, 0.98, 0.005), 'a 0.98-turn cut in every segment closes the gap');
ok(near(D.harbour.evEbitda, 8.26, 0.006) && near(S.ev / H.fy2028.ebitda, 9.33, 0.005), 'group 8.26× against parts 9.33×');
// the net-debt split changes nothing in total
for (const lev of [0, 2, 3, 4]) {
  const d = lev * 205.5, eq = (2055 - d) + (1232 + 1071 - 340 - (1080 - d) - 30);
  ok(near(eq, S.equity, 1e-9), `splitting the debt (Snacks at ${lev}×) leaves total equity at 2,908`);
}
// break-up
ok(B.dissynergies === 102 && B.stranded === 102 && B.separation === 33.75 && B.saleTax === 117.75 && B.costs === 355.5, 'break-up costs 102 + 102 + 33.75 + 117.75 = 355.5');
ok(B.ev === 3662.5 && B.equity === 2552.5 && near(B.perShare, 21.27, 0.005), 'break-up $21.27 a share');
ok(near((B.ev - 3558) / (H.undisturbed.price * H.shares), B.perShare / H.undisturbed.price - 1, 1e-12), 'the per-share gain is the same $104.5m on market capitalisation');
ok(near(B.gainOverMarket, 0.029, 0.0005) && near(B.perShare / H.undisturbed.price - 1, 0.043, 0.0005) && near(B.perShare / H.june30.price - 1, 0.091, 0.0005), 'gain 2.9% on EV, 4.3% per share, 9.1% over 30 June');
ok(B.costs / (S.ev - 3558) > 0.75, 'costs absorb more than three-quarters of the paper discount');
ok(A.stake < 0.05 && near(A.stake * H.shares, 5.76, 1e-9), 'Pell Street’s 4.8% (5.76m shares) is below 5%');
ok(near((S.segmentsEv - 1110) / H.shares, 27.07, 0.005), 'leaving out the head office gives $27.07');
// widget at defaults reproduces the case; extremes work
const ws = run(SPX.widgets['sp-sotp']);
ok(ws.headline.value === '$24.23' && ws.rows.at(-1)[1] === '$21.27' && ws.rows.find((r) => /discount/.test(r[0]))[1] === '11.4%', 'SOTP widget reproduces $24.23, $21.27 and 11.4%');
const wlo = run(SPX.widgets['sp-sotp'], { co: 7, sn: 6, fr: 4, cm: 12, yearly: 50 }), whi = run(SPX.widgets['sp-sotp'], { co: 15, sn: 14, fr: 10, cm: 0, yearly: 0 });
ok(/premium/.test(wlo.rows.find((r) => /EV\)/.test(r[0]))[0]) && /discount/.test(whi.rows.find((r) => /EV\)/.test(r[0]))[0]), 'SOTP widget labels a premium or a discount at the extremes');
// Halden (fictional): equity-valued insurer added after the debt
ok(near(SP.checks.find((c) => c.what === 'Halden per share').value, 11.5, 1e-9) && near(SP.checks.find((c) => c.what === 'Halden discount').value, 17.39, 0.005), 'Halden $11.50, 17.4% discount');

// ---------------------------------------------------------------- the texts carry the figures
ok(/9\.34×/.test(text(MU)) && /7\.00 \+ 38\.86/.test(text(MU)) && /13\.26/.test(text(MU)), 'lesson 1 states the median, the line and the offer multiple');
ok(/24\.23/.test(text(SP)) && /21\.27/.test(text(SP)) && /11\.4%/.test(text(SP)) && /15\.8%/.test(text(SP)), 'lesson 2 states the values and both discounts');

// ---------------------------------------------------------------- every exercise's answer agrees with its check
for (const [name, X] of [['mu', MUX], ['sp', SPX]])
  for (const it of [...X.guided, ...X.independent, ...X.check])
    for (const x of it.type === 'steps' ? it.steps : [it]) if (x.check) ok(Math.abs(x.check() - x.answer) <= (x.tol ?? 0.005), `${name} ${x.id}: answer agrees with check`);
for (const L of [MU, SP]) ok(L.status === 'reviewed' && L.references.every((r) => r.checked === '2026-12-18'), `${L.slug}: reviewed, every reference opened`);

console.log(fail ? `${fail} failed, ${pass} passed` : `${pass}/${pass} F10 module 2 checks passed`);
process.exit(fail ? 1 : 0);
