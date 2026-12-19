// f10-m3b.test.mjs — F10 module 3, second half (leveraged buyouts; distress and restructuring): every claim the two
// lessons make about the case holds, the engine does what the lessons say, and the widgets reproduce the lessons'
// figures at their defaults and work across their ranges.
// Run: node tests/f10-m3b.test.mjs
import * as C from '../assets/js/data/study/f10/case.js';
import * as F09 from '../assets/js/data/study/f09/case.js';
import * as DL from '../assets/js/core/deals.js';
import LB from '../assets/js/data/study/f10/leveraged-buyouts.js';
import DR from '../assets/js/data/study/f10/distress-and-restructuring.js';
import * as LBX from '../assets/js/data/study/f10/leveraged-buyouts.ex.js';
import * as DRX from '../assets/js/data/study/f10/distress-and-restructuring.ex.js';

let pass = 0, fail = 0;
const ok = (cond, what) => { if (cond) pass++; else { fail++; console.error(`✗ ${what}`); } };
const near = (a, b, tol = 1e-6) => Math.abs(a - b) <= tol;
const defaults = (w) => Object.fromEntries(w.inputs.map((i) => [i.id, i.value]));
const run = (w, over = {}) => w.compute({ ...defaults(w), ...over });
const D = C.DERIVED, L = D.lbo, R = L.run, K = D.kestrel;
const { LBO, MORROW, MORROW_FORECAST, DEAL, TAX, KESTREL, KESTREL_CLAIMS, KESTREL_PLAN, EXCHANGE } = C;
const claims = D.morrow.claims;
const dilAt = (p) => DL.dilutedShares({ price: p, shares: MORROW.shares, options: MORROW.options });
const evAt = (p) => p * dilAt(p) + claims;
const perShareOf = (ev) => DL.perShareValue({ equity: ev - claims, shares: MORROW.shares, options: MORROW.options }).perShare;
const spec = { ebitda0: MORROW.ltm.ebitda, plan: L.plan, fees: LBO.fees, tranches: LBO.tranches, minCash: LBO.minCash, tax: TAX, exitYear: LBO.exitYear, exitMultiple: LBO.exitMultiple };

// ================================================================ leveraged buyouts
// sources and uses balance, and the equity is the plug
ok(near(L.uses.total, L.sources.total, 1e-9), 'LBO: sources equal uses');
ok(near(L.equityIn, L.uses.total - L.debt0, 1e-9), 'LBO: equity = uses − debt');
ok(near(L.uses.ev, evAt(LBO.proposal), 1e-9), 'LBO: EV = $32 × diluted shares + other claims');
ok(near(L.uses.transactionFees, LBO.fees.transaction * L.ev, 1e-9) && near(L.uses.financingFees, LBO.fees.financing * L.debt0, 1e-9), 'LBO: fees on EV and on debt');
ok(L.equityIn / L.uses.total > 0.40 && L.equityIn / L.uses.total < 0.50, 'LBO: equity is between 40% and 50% of sources (above K&S’s typical 10–40%, as the lesson says)');
ok(L.premium > 0.10 && L.premium < 0.15, 'LBO: the premium is about 10%, below K&S’s typical 15–50%');
// the schedule: interest on opening balances, amortisation then sweep, notes untouched, no shortfall
R.rows.forEach((r, i) => {
  ok(near(r.interestTotal, LBO.tranches[0].rate * r.open[0] + LBO.tranches[1].rate * r.open[1], 1e-9), `LBO year ${i + 1}: interest on opening balances`);
  ok(near(r.tax, TAX * Math.max(0, r.ebitda - r.da - r.interestTotal), 1e-9), `LBO year ${i + 1}: tax on EBIT less interest`);
  ok(near(r.close[1], r.open[1], 1e-9), `LBO year ${i + 1}: the notes are not swept`);
  ok(near(r.mandatory[0] + r.swept[0], r.fcf, 1e-9), `LBO year ${i + 1}: all free cash flow repays the term loan`);
  ok(!r.shortfall, `LBO year ${i + 1}: no shortfall`);
});
ok(R.rows.every((r, i) => i === 0 || (r.leverage < R.rows[i - 1].leverage && r.coverage > R.rows[i - 1].coverage)), 'LBO: leverage falls and coverage rises every year');
ok(R.rows[0].coverage < 2.5 && R.rows[0].interestTotal / R.rows[0].ebitda > 0.45, 'LBO: interest takes almost half of first-year EBITDA');
// returns
ok(near(L.irr, L.moic ** (1 / LBO.exitYear) - 1, 1e-12) && near(DL.irr(R.flows), L.irr, 1e-9), 'LBO: IRR = MOIC^(1/N) − 1 = IRR of the flows');
ok(L.irr > LBO.targetIrr && L.irr - LBO.targetIrr < 0.005, 'LBO: the proposal just clears the 20% hurdle');
const A = L.attribution;
ok(near(A.ebitdaGrowth + A.multiple + A.deleveraging + A.fees, R.gain, 1e-9) && near(R.gain, L.equityOut - L.equityIn, 1e-9), 'LBO: attribution adds up to the gain');
ok(A.ebitdaGrowth / A.total > 0.7 && A.multiple / A.total < 0.05, 'LBO: most of the gain is EBITDA growth; little is multiple expansion');
ok(L.moic ** (1 / 3) - 1 > L.irr && L.moic ** (1 / 7) - 1 < L.irr, 'LBO: the same multiple is a higher IRR over 3 years, lower over 7');
// leverage magnifies; the plan carries the risk
const allEquity = DL.lbo({ ...spec, tranches: [], ev: L.ev });
const consPlan = (() => { let rev = MORROW.ltm.revenue; return MORROW_FORECAST.growth.map((g) => { const r = rev * (1 + g); const row = { revenue: r, ebitda: r * (MORROW_FORECAST.ebitMargin + MORROW_FORECAST.daShare), da: MORROW_FORECAST.daShare * r, capex: MORROW_FORECAST.capexShare * r, dNwc: MORROW_FORECAST.nwcShare * (r - rev) }; rev = r; return row; }); })();
const cons = DL.lbo({ ...spec, plan: consPlan, ev: L.ev }), consAll = DL.lbo({ ...spec, plan: consPlan, tranches: [], ev: L.ev });
ok(near(cons.irr, L.consensus.irr, 1e-9), 'LBO: the lesson’s analysts’ plan reproduces the case’s consensus IRR');
ok(L.irr > allEquity.irr && cons.irr < L.irr && L.irr - cons.irr > allEquity.irr - consAll.irr, 'LBO: leverage raises the IRR and widens the gap between plans');
ok(near(LBO.plan.ebitdaMargin.at(-1) - (MORROW_FORECAST.ebitMargin + MORROW_FORECAST.daShare), 0.02, 1e-9), 'LBO: Ironbridge’s plan raises the EBITDA margin by two points');
// maximum price and the strategic buyer
ok(near(DL.lbo({ ...spec, ev: L.max.ev }).irr, LBO.targetIrr, 1e-6), 'LBO: the maximum price gives exactly the target IRR');
ok(L.max.perShare > LBO.proposal && L.max.perShare - LBO.proposal < 0.25, 'LBO: the proposal is close to the maximum');
const m15 = perShareOf(DL.maxEntryForIrr({ ...spec, targetIrr: 0.15 }).ev), m25 = perShareOf(DL.maxEntryForIrr({ ...spec, targetIrr: 0.25 }).ev);
ok(m15 > D.deal.strategicMax && D.deal.strategicMax > L.max.perShare && L.max.perShare > m25, 'LBO: at 15% the sponsor outbids Harbour Street’s maximum; at 20% and 25% it cannot');
ok(D.deal.strategicMax < DEAL.offer, 'LBO: Harbour Street’s offer is above the maximum its synergies justify');
const at38 = DL.lbo({ ...spec, ev: evAt(DEAL.offer) });
ok(at38.irr < 0.13 && at38.irr > 0.12, 'LBO: matching $38 gives about 12.8%');
ok(perShareOf(DL.maxEntryForIrr({ ...spec, plan: consPlan, targetIrr: LBO.targetIrr }).ev) < MORROW.undisturbed.price, 'LBO: on the analysts’ plan the 20% price is below the undisturbed price');
const exitIrr = (m) => DL.lbo({ ...spec, exitMultiple: m, ev: L.ev }).irr;
ok(exitIrr(9) < exitIrr(10) && exitIrr(10) < L.irr && L.irr < exitIrr(12), 'LBO: IRR rises with the exit multiple');
ok(L.irr - exitIrr(10) > 0.025 && L.irr - exitIrr(10) < 0.035, 'LBO: one turn of exit multiple is about three points of IRR');
// widgets
const W1 = LBX.widgets['lb-returns'], W2 = LBX.widgets['lb-maxprice'];
const w1 = run(W1);
ok(w1.headline.value === `${(L.irr * 100).toFixed(1)}%`, 'lb-returns: default IRR matches the lesson');
ok(w1.chart.series[0].values[3] === Math.round(L.irr * 1000) / 10, 'lb-returns: chart at 11× matches the lesson');
const w2 = run(W2);
ok(w2.headline.value === `$${L.max.perShare.toFixed(2)}`, 'lb-maxprice: default maximum price matches the lesson');
for (const W of [W1, W2]) for (const i of W.inputs) for (const v of [i.min, i.max, i.value]) {
  ok(near(Math.round((v - i.min) / i.step) * i.step + i.min, v, 1e-9), `${W.title}: ${i.id}=${v} on the step grid`);
  let r; try { r = run(W, { [i.id]: v }); } catch (e) { r = null; }
  ok(r && r.headline && Array.isArray(r.rows), `${W.title}: works at ${i.id}=${v}`);
}
ok(run(W1, { tl: 5, nt: 3, s: 0 }).note.includes('revolver') || run(W1, { tl: 5, nt: 3, s: 0 }).headline, 'lb-returns: heavy debt on a flat plan is handled');
ok(run(W1, { tl: 0, nt: 0 }).headline.value === `${(allEquity.irr * 100).toFixed(1)}%`, 'lb-returns: no debt gives the all-equity IRR');

// ================================================================ distress and restructuring
const Z = K.z;
ok(Z[0].zone === 'grey' && Z[1].zone === 'grey' && Z[2].zone === 'distress' && Z[0].z > Z[1].z && Z[1].z > Z[2].z, 'DR: Z falls from grey to distress');
ok(Z[2].parts[4] / Z[2].z > 0.7, 'DR: the sales term supplies most of the 2028 score');
const bookEq = KESTREL.totalAssets[2] - KESTREL.totalLiabilities[2];
const zdd = 6.56 * KESTREL.workingCapital[2] / KESTREL.totalAssets[2] + 3.26 * KESTREL.retainedEarnings[2] / KESTREL.totalAssets[2] + 6.72 * KESTREL.ebit[2] / KESTREL.totalAssets[2] + 1.05 * bookEq / KESTREL.totalLiabilities[2];
ok(zdd > 1.10 && zdd < 2.60, 'DR: Z″ is in its grey zone');
ok(bookEq > KESTREL.mve[2] * 3, 'DR: book equity is several times market value');
ok(K.debt / KESTREL.ltmEbitdaMar2029 > KESTREL.covenant.max && K.debt - KESTREL.covenant.max * KESTREL.ltmEbitdaMar2029 > 300, 'DR: the March covenant test needed over $300m of cash to pass');
ok(K.debt === KESTREL_CLAIMS.filter((c) => !c.equity && c.short !== 'Trade').reduce((s, c) => s + (c.face ?? c.amount), 0), 'DR: debt is the four borrowings');
ok(F09.DEFAULT_TABLE.CCC[2] > 4 * F09.DEFAULT_TABLE.B[2], 'DR: CCC’s three-year default rate is several times B’s');
// claims and the waterfall
const notes = KESTREL_CLAIMS.find((c) => c.short === 'Senior notes');
ok(K.notesAccruedDays === 152 && near(notes.accrued, 400 * F09.BOND.kestrel.couponRate * 152 / 360, 1e-9), 'DR: accrued interest is 152 days on 30/360');
ok(near(K.apr.distributed, K.reorgValue, 1e-9) && K.apr.undistributed === 0, 'DR: all the value is distributed');
const rec = K.recoveries;
ok(near(rec.ABL.rate, 1) && rec['Term loan'].rate > 0.9 && near(rec['Senior notes'].rate, rec.Trade.rate, 1e-12) && rec.Subordinated.recovery === 0 && rec.Equity.recovery === 0, 'DR: ABL full, term loan most, notes = trade, subordinated and equity nothing');
ok(rec['Senior notes'].rate < F09.RECOVERY.seniorUnsecured.rate, 'DR: notes recover less than F09’s average');
ok(near(K.notesPer100, rec['Senior notes'].recovery / 4, 1e-9) && K.notesPer100 > rec['Senior notes'].rate * 100, 'DR: per $100 of face exceeds the rate on the claim (accrued interest)');
ok(K.reorgValue / K.claims > 0.45 && K.reorgValue / K.claims < 0.55, 'DR: value is about half of claims');
// plan
ok(near(K.plan.equity, K.reorgValue - KESTREL_PLAN.exitAbl - KESTREL_PLAN.newTermLoan, 1e-9), 'DR: new equity = value − new debt');
ok(near(K.plan.rows.reduce((s, r) => s + r.share, 0), 1, 1e-12), 'DR: equity shares add to 100%');
ok(K.plan.rows.find((r) => r.class === 'Senior notes').share > 0.5, 'DR: the notes are the fulcrum (majority owners)');
ok(K.exitLeverage < 3.5 && D.kestrel.leverage2028 > 9, 'DR: leverage falls from over 9× to under 3.5×');
// exchange offer
const e95 = K.exchange.atNinetyFive, e80 = K.exchange.atEighty;
ok(e95.succeeds && !e80.succeeds && e95.holdoutPayoff > e95.tenderPayoff && e80.holdoutGain === 0, 'DR: holding out dominates');
ok(e95.valueToBondholders > 1.9 * e80.valueToBondholders, 'DR: success is worth almost twice Chapter 11 to the group');
ok((K.debt - e95.debtCut) / KESTREL.ltmEbitdaMar2029 > 9, 'DR: even a successful offer leaves leverage above 9×');
ok(near(e95.debtCut / (notes.face * (1 - EXCHANGE.newFace / 100)), 0.95, 1e-12), 'DR: the 95% case is what the lesson calls it');
ok(K.merton.equity > KESTREL.mve[2] && K.merton.equity < 1.1 * KESTREL.mve[2], 'DR: module 1’s option value is close to the market value');
// widgets
const W3 = DRX.widgets['dr-waterfall'], W4 = DRX.widgets['dr-exchange'];
const w3 = run(W3);
ok(w3.headline.value === `$${K.notesPer100.toFixed(2)}`, 'dr-waterfall: default notes recovery per $100 matches the lesson');
ok(near(w3.chart.series[0].values[2], Math.round(rec['Senior notes'].rate * 1000) / 10, 1e-9), 'dr-waterfall: chart matches the lesson');
ok(run(W3, { ebitda: 130, mult: 8 }).rows.at(-1)[1] !== '$0.0m', 'dr-waterfall: at a high value the shareholders get something');
const w4 = run(W4);
ok(w4.headline.value === `$${e95.valueToBondholders.toFixed(1)}m`, 'dr-exchange: default group value matches the lesson');
ok(run(W4, { p: 80 }).headline.value === `$${e80.valueToBondholders.toFixed(1)}m`, 'dr-exchange: at 80% the offer fails, as in the lesson');
for (const W of [W3, W4]) for (const i of W.inputs) for (const v of [i.min, i.max, i.value]) {
  ok(near(Math.round((v - i.min) / i.step) * i.step + i.min, v, 1e-9), `${W.title}: ${i.id}=${v} on the step grid`);
  let r; try { r = run(W, { [i.id]: v }); } catch (e) { r = null; }
  ok(r && r.headline && Array.isArray(r.rows) && r.rows.every((row) => !String(row[1]).includes('NaN')), `${W.title}: works at ${i.id}=${v}`);
}

// ================================================================ review additions
// the 20% hurdle is well above the levered equity's cost of capital (F05 relevering at the buyout's debt-to-equity)
{
  const cc = D.morrow.costOfCapital, de = L.debt0 / L.equityIn;
  const bL = DL.releverBeta(DL.unleverBeta(MORROW.beta, MORROW.targetDE, TAX), de, TAX);
  const keL = DL.capm({ rf: cc.rf, beta: bL, mrp: cc.mrp });
  ok(keL > cc.ke && keL < LBO.targetIrr - 0.05, 'LBO: the levered cost of equity (about 13%) is above Morrow’s ke and well below the 20% hurdle');
  ok(L.max.perShare > D.morrow.perShare, 'LBO: Ironbridge’s maximum is above the standalone value (its plan is richer)');
  ok(near(1 - L.equityIn / L.uses.total, 0.53, 0.005), 'LBO: debt funds 53% of the uses');
}
// contractual subordination: if the subordinated notes ranked with trade and turned their recovery over to senior debt
{
  const p1 = K.apr.byRank[0], sub = KESTREL_CLAIMS.find((c) => c.short === 'Subordinated'), tl = KESTREL_CLAIMS.find((c) => c.short === 'Term loan');
  const r = p1.paid / (p1.claims + sub.amount), senior = (tl.amount - tl.collateral) + notes.amount;
  const notesAlt = notes.amount * r * (senior + sub.amount) / senior, tradeAlt = 85 * r;
  ok(notesAlt > rec['Senior notes'].recovery && tradeAlt < rec.Trade.recovery && notesAlt < notes.amount, 'DR: with turnover the notes gain and trade loses, as the lesson says');
  const pBreak = (0.25 * notes.face / notes.amount) * p1.claims + 150 + tl.collateral;
  ok(pBreak < K.reorgValue && Math.abs(DL.absolutePriority(pBreak, KESTREL_CLAIMS).rows[2].recovery / notes.face * 100 - 25) < 1e-9, 'DR: at the break-even value the notes recover exactly $25 per $100');
}
// no unexpanded template placeholders in any exercise text
for (const [name, X] of [['lb', LBX], ['dr', DRX]]) ok(!JSON.stringify([X.guided, X.independent, X.check]).includes('${'), `${name}: no literal \${…} in exercise text`);

// ================================================================ every exercise's answer agrees with its check
for (const [name, X] of [['lb', LBX], ['dr', DRX]])
  for (const it of [...X.guided, ...X.independent, ...X.check])
    for (const x of it.type === 'steps' ? it.steps : [it]) if (x.check) ok(Math.abs(x.check() - x.answer) <= (x.tol ?? 0.005), `${name} ${x.id}: answer agrees with check`);
for (const Ls of [LB, DR]) {
  ok(Ls.status === 'reviewed' && Ls.references.every((r) => r.checked === '2026-12-18'), `${Ls.slug}: reviewed, every reference opened`);
  for (const c of Ls.checks) ok(Math.abs(c.value - c.shown) <= (c.tol ?? 0.005), `${Ls.slug} check ${c.what}`);
}

console.log(fail ? `${fail} failed, ${pass} passed` : `${pass}/${pass} F10 module 3 (second half) checks passed`);
process.exit(fail ? 1 : 0);
