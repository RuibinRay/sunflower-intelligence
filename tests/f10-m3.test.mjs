// f10-m3.test.mjs — F10 module 3, first half (Mergers and acquisitions; Accretion and dilution): every claim the two
// lessons make about the case holds, the engine does what the lessons say it does, and the widgets reproduce the
// lessons' figures at their defaults. (The second half of the module is tested in f10-m3b.test.mjs.)
// Run: node tests/f10-m3.test.mjs
import * as C from '../assets/js/data/study/f10/case.js';
import * as DL from '../assets/js/core/deals.js';
import MA from '../assets/js/data/study/f10/mergers-and-acquisitions.js';
import AD from '../assets/js/data/study/f10/accretion-and-dilution.js';
import * as MAX from '../assets/js/data/study/f10/mergers-and-acquisitions.ex.js';
import * as ADX from '../assets/js/data/study/f10/accretion-and-dilution.ex.js';

let pass = 0, fail = 0;
const ok = (cond, what) => { if (cond) pass++; else { fail++; console.error(`✗ ${what}`); } };
const near = (a, b, tol = 1e-6) => Math.abs(a - b) <= tol;
const D = C.DERIVED, X = D.deal, DEAL = C.DEAL, M = C.MORROW, H = C.HARBOUR, T = C.TAX;
const defaults = (w) => Object.fromEntries(w.inputs.map((i) => [i.id, i.value]));
const run = (w, over = {}) => w.compute({ ...defaults(w), ...over });
const text = (L) => JSON.stringify(L);

// ---------------------------------------------------------------- lesson 1: mergers and acquisitions
// the offer
ok(DEAL.offer === 38 && M.undisturbed.price === 29, 'offer $38.00 against a $29.00 undisturbed price');
ok(near(X.premium * 100, 31.0, 0.05) && near(X.premiumPerShare, 9, 1e-12), 'premium 31.0%, $9.00 a share');
ok(near(X.purchase, 1557.6, 0.05) && near(X.premiumTotal, 368.9, 0.05), 'equity price $1,557.6m; premium $368.9m in total');
ok(near(X.evEbitdaAtOffer, 13.26, 0.005) && X.evEbitdaAtOffer > D.morrow.market.undisturbed.evEbitda, '13.26× EBITDA paid, above the undisturbed 10.26×');
ok(near(D.morrow.perShare, 29.43, 0.005), 'module 1’s standalone value $29.43');
// the synergies, valued stream by stream as the lesson does
const S = DEAL.synergies, wacc = D.morrow.costOfCapital.wacc;
const syn = DL.synergyNpv({ cost: S.cost, revenue: S.revenue, margin: S.margin, phaseIn: S.phaseIn, integration: S.integration, tax: T, rate: { cost: wacc, revenue: S.revenueRate }, g: S.g });
ok(near(syn.npv, X.synergy.npv, 1e-9), 'the lesson’s synergy valuation is the case’s');
const pv = (xs, r) => xs.reduce((s, c, i) => s + c / (1 + r) ** (i + 1), 0);
const costAT = [0.4, 0.8 * 1.02, 1.02 ** 2].map((f) => S.cost * f * (1 - T));
const revAT = [0, 0.5 * 1.02, 1.02 ** 2].map((f) => S.revenue * S.margin * f * (1 - T));
const hand = pv(costAT, wacc) + S.cost * (1 - T) * 1.02 ** 3 / (wacc - 0.02) / (1 + wacc) ** 3
  + pv(revAT, S.revenueRate) + S.revenue * S.margin * (1 - T) * 1.02 ** 3 / (S.revenueRate - 0.02) / (1 + S.revenueRate) ** 3
  - pv([30 * (1 - T), 15 * (1 - T)], wacc);
ok(near(hand, X.synergy.npv, 1e-6), 'synergy NPV by hand (Gordon after 2032, cost at WACC, revenue at 11%) = $241.8m');
ok(near(X.synergy.npv, 241.8, 0.05) && near(X.synergyPerShare, 5.90, 0.005), 'synergies $241.8m, $5.90 a share');
ok(near(X.synergyShareOfPremium * 100, 65.5, 0.05) && X.synergy.npv < X.premiumTotal, 'synergies cover 65.5% of the premium');
// the most Harbour Street can pay, and the split of value
const maxEq = D.morrow.equity + X.synergy.npv - DEAL.fees;
ok(near((maxEq + 68.8) / 42.8, X.strategicMax, 1e-6) && M.options.every((o) => o.strike < X.strategicMax), 'max price by the closed form with every option in the money');
ok(near(X.strategicMax, 34.57, 0.005) && X.strategicMax < DEAL.offer && near(X.overpayPerShare, 3.43, 0.005), 'walk-away $34.57; $3.43 overpaid at $38');
const npvH = D.morrow.equity + X.synergy.npv - DEAL.fees - X.purchase, gainM = X.purchase - D.morrow.equity;
ok(near(npvH, -146.9, 0.05) && near(gainM, 363.7, 0.05) && near(npvH + gainM, X.synergy.npv - DEAL.fees, 1e-9), 'Harbour −$146.9m + Morrow +$363.7m = synergies − fees $216.8m');
ok(near(X.harbourReaction * 100, -4.4, 0.05) && near(X.harbourValueChange, -108.0, 0.05), 'Harbour fell 4.4%, $108.0m');
ok(near(D.morrow.market.june30.spreadToOffer * 100, 2.98, 0.005), 'arbitrage spread 2.98% at $36.90');
ok(D.lbo.max.perShare < X.strategicMax && near(D.lbo.max.perShare, 32.08, 0.005), 'Ironbridge’s $32.08 is below Harbour’s $34.57');
// timing: the synergies are valued at completion; brought back to 30 June they lose $10.3m and the walk-away price is $34.33
const synJune = X.synergy.npv / Math.sqrt(1 + wacc);
ok(near(X.synergy.npv - synJune, 10.3, 0.05) && near((maxEq - X.synergy.npv + synJune + 68.8) / 42.8, 34.33, 0.005) && (maxEq - X.synergy.npv + synJune + 68.8) / 42.8 < DEAL.offer, 'timing: −$10.3m, walk-away $34.33, still below $38');
ok(text(MA).includes('$10.3 million') && text(MA).includes('$34.33'), 'the lesson states the timing simplification and its size');
// the premium figure is premium per share × diluted shares (not purchase − undisturbed market value)
ok(near(X.premiumTotal, 9 * X.dilutedAtOffer, 1e-9) && !text(MA).includes('more than the market valued it'), 'premium total described as $9.00 × diluted shares');
// the winner's curse example: estimates unbiased, the winner overpays
const hotel = [420, 470, 500, 540, 570];
ok(hotel.reduce((s, x) => s + x, 0) / hotel.length === 500 && text(MA).includes('$420, $470, $500, $540, $570 million') && text(MA).includes('loses $45 million'), 'winner’s curse: right on average ($500m), winner pays $545m, loses $45m');
// sources: primary court opinions, not an encyclopaedia
ok(!MA.references.some((r) => /wikipedia/i.test(r.url)) && MA.references.some((r) => r.url.includes('static.case.law/a2d/506')) && MA.references.some((r) => r.url.includes('static.case.law/a2d/493')), 'Revlon and Unocal cited to the opinions');
// the widget at its defaults reproduces the lesson
const ws = run(MAX.widgets['ma-synergies']);
ok(ws.headline.value === '−$146.9 million', 'widget: Harbour Street −$146.9m at defaults');
ok(ws.rows[0][1].startsWith('$241.8 million') && ws.rows[1][1] === '$34.57 a share' && ws.rows[3][1] === '$363.7 million', 'widget: synergies, walk-away, Morrow gain at defaults');
const wsLo = run(MAX.widgets['ma-synergies'], { offer: 34.5 });
ok(wsLo.headline.value.startsWith('$') && !wsLo.headline.value.startsWith('−'), 'widget: at $34.50 (below $34.57) Harbour Street gains');
ok(run(MAX.widgets['ma-synergies'], { cost: 0, revenue: 0 }).rows[1][1] !== '$34.57 a share', 'widget: no synergies changes the walk-away price');

// ---------------------------------------------------------------- lesson 2: accretion and dilution
const A = X.accretion, R = X.accretionRunRate, Z = X.accretionNoSynergies, BE = X.breakeven;
ok(DEAL.basisYear === 2030 && near(X.ni2030.harbour, 205.3, 0.05) && near(X.ni2030.morrow, 79.3, 0.05), '2030 net incomes $205.3m and $79.3m');
ok(near(A.cash.accretion * 100, 3.7, 0.05) && near(A.stock.accretion * 100, -15.5, 0.05) && near(A.half.accretion * 100, -8.3, 0.05), 'cash +3.7%, shares −15.5%, half −8.3%');
ok(near(R.cash.accretion * 100, 12.2, 0.05) && near(R.stock.accretion * 100, -10.4, 0.05) && near(R.half.accretion * 100, -1.9, 0.05), 'run rate: +12.2%, −10.4%, −1.9%');
// by hand, the cash deal
const epsB = X.ni2030.harbour / H.shares;
const cashEps = (X.ni2030.harbour + X.ni2030.morrow + 7.2 * 0.75 - (X.purchase + 25) * 0.065 * 0.75) / H.shares;
ok(near(cashEps, A.cash.eps, 1e-9) && near(epsB, 1.7107, 0.00005), 'cash EPS by hand matches the engine');
// by hand, the share deal
const newSh = X.purchase / H.june30.price;
const stockEps = (X.ni2030.harbour + X.ni2030.morrow + 7.2 * 0.75 - 25 * 0.065 * 0.75) / (H.shares + newSh);
ok(near(stockEps, A.stock.eps, 1e-9) && near(newSh, A.stock.newShares, 1e-9), 'share-deal EPS by hand matches the engine');
ok(near(X.exchangeRatio, 38 / 19.5, 1e-9) && near(A.stock.ownership.target * 100, 40.0, 0.05) && near(A.half.ownership.target * 100, 25.0, 0.05), 'exchange ratio 1.9487; Morrow holders own 40% (25% half and half)');
// the P/E and earnings-yield rules agree with the signs
ok(A.stock.peAcquirer < A.stock.pePaid && Z.stock.accretion < 0, 'P/E rule: 11.4 < 19.6, so the all-share deal dilutes without synergies');
ok(near(A.stock.peAcquirer, 11.4, 0.05) && near(A.stock.pePaid, 19.6, 0.05), 'P/E 11.4 against 19.6 paid');
ok(A.cash.earningsYieldPaid > 0.065 * 0.75 && near(A.cash.earningsYieldPaid * 100, 5.09, 0.005) && Z.cash.accretion > 0, 'earnings-yield rule: 5.09% > 4.875%, so cash is accretive without synergies');
const rBE = X.ni2030.morrow / (X.purchase * 0.75);
ok(near(rBE * 100, 6.79, 0.005) && rBE > DEAL.debtRate, 'cash breakeven rate 6.79%, above the 6.50% charged');
ok(near(BE.stock, 78.0, 0.05) && near(BE.half, 37.6, 0.05) && BE.cash < 0, 'breakeven synergies $78.0m (shares), $37.6m (half), none for cash');
// at breakeven synergies the share deal's EPS is unchanged
const atBE = DL.accretionDilution({ acquirer: { netIncome: X.ni2030.harbour, shares: H.shares, price: H.june30.price }, target: { netIncome: X.ni2030.morrow, shares: X.dilutedAtOffer }, offerPrice: 38, mix: { cash: 0, stock: 1 }, debtRate: DEAL.debtRate, tax: T, synergies: BE.stock, fees: DEAL.fees });
ok(near(atBE.accretion, 0, 1e-12), 'at $78.0m of synergies the share deal neither accretes nor dilutes');
// leverage and credit
const ebitdaC = H.fy2028.ebitda + M.fy2028.ebitda, ndH = H.balance.debt - H.balance.cash, ndM = M.balance.debt - M.balance.cash;
ok(near(X.harbourLeverageNow, 2.51, 0.005) && near(X.leverageAfterCash, 5.00, 0.005), 'leverage 2.51× now, 5.00× after a cash deal');
ok(near((ndH + 1582.6 + ndM) / ebitdaC, X.leverageAfterCash, 0.001), 'the lesson’s leverage arithmetic matches the case');
ok(near((ndH + 803.8 + ndM) / ebitdaC, 3.60, 0.005) && near((ndH + 25 + ndM) / ebitdaC, 2.20, 0.005), 'half and half 3.60×, shares 2.20×');
ok(C.MARKET.spreads.BBB < DEAL.debtRate - C.MARKET.rf && DEAL.debtRate - C.MARKET.rf < C.MARKET.spreads.BB, 'the 1.67-point deal spread lies between BBB and BB');
// accretion is not value: the accretive cash deal still loses value for Harbour Street's holders
ok(A.cash.accretion > 0 && npvH < 0, 'the cash deal is accretive and value-destroying at once');
ok(near(A.stock.ownership.target * X.synergy.npv, 96.6, 0.05) && near(A.stock.ownership.acquirer * X.synergy.npv, 145.2, 0.05), 'share deal: a synergy shortfall falls $145.2m / $96.6m');
// the collar example
ok(near(38 / 18 * 17, 35.89, 0.005) && near(38 / 21 * 23, 41.62, 0.005), 'collar: $35.89 at $17, $41.62 at $23');
ok(text(AD).includes('fixed-value collar') && !/exchange-ratio collar/i.test(text(AD)) && !text(AD).includes('how much value Morrow & Pike’s holders can lose'), 'collar named as a fixed-value collar, its effect stated correctly');
ok(near(A.half.exchangeRatio, 0.5 * X.exchangeRatio, 1e-12) && run(ADX.widgets['ad-mix']).rows.some((r) => r[1].startsWith(`${A.half.exchangeRatio.toFixed(4)} Harbour Street shares + $19.00 in cash`)), 'half and half: 0.9744 shares plus $19.00 cash per share, not the full ratio');
ok(text(AD).includes('ASC 805') && text(AD).includes('IAS 36') && text(AD).includes('not amortised but tested for impairment'), 'acquisition accounting stated with IFRS 3 / ASC 805, IAS 38 and IAS 36');
// the widget at its defaults (half and half) reproduces the lesson
const wa = ADX.widgets['ad-mix'];
const wd = run(wa);
ok(wd.headline.value === `$${A.half.eps.toFixed(4)} (−8.3%)`, 'widget: half-and-half EPS and −8.3% at defaults');
ok(wd.rows.some((r) => r[1] === '3.60 times (now 2.51)') && wd.rows.some((r) => r[1] === '25.0% of Harbour Street') && wd.rows.some((r) => r[1] === '$37.6 million'), 'widget: leverage, ownership and breakeven at defaults');
ok(run(wa, { stock: 0 }).headline.value.endsWith('(+3.7%)') && run(wa, { stock: 100 }).headline.value.endsWith('(−15.5%)'), 'widget: all cash +3.7%, all shares −15.5%');
ok(run(wa, { stock: 0 }).rows.some((r) => r[1] === '5.00 times (now 2.51)'), 'widget: all cash takes leverage to 5.00×');
ok(run(wa, { stock: 100, syn: 78.1 }).headline.value.includes('(+'), 'widget: just above breakeven synergies the share deal accretes');
// the simplifications are stated
ok(text(AD).includes('own debt stays in place') && text(AD).includes('amortisation of acquired intangibles'), 'the lesson states the engine’s two simplifications');

// ---------------------------------------------------------------- both lessons
for (const [name, Xm] of [['ma', MAX], ['ad', ADX]])
  for (const it of [...Xm.guided, ...Xm.independent, ...Xm.check])
    for (const x of it.type === 'steps' ? it.steps : [it]) if (x.check) ok(Math.abs(x.check() - x.answer) <= (x.tol ?? 0.005), `${name} ${x.id}: answer agrees with check`);
for (const [name, Xm] of [['ma', MAX], ['ad', ADX]])
  for (const w of Object.values(Xm.widgets)) for (const pick of ['min', 'max', 'value']) {
    const out = JSON.stringify(w.compute(Object.fromEntries(w.inputs.map((i) => [i.id, i[pick]]))));
    ok(!/NaN|undefined|Infinity/.test(out), `${name} widget works at every input’s ${pick}`);
  }
for (const L of [MA, AD]) {
  ok(L.status === 'reviewed' && L.references.every((r) => r.checked === '2026-12-18'), `${L.slug}: reviewed, every reference opened`);
  ok(!/Brightcup/.test(text(L)), `${L.slug}: no project data`);
}

console.log(fail ? `${fail} failed, ${pass} passed` : `${pass}/${pass} F10 module 3 (first half) checks passed`);
process.exit(fail ? 1 : 0);
