// f12-m3.test.mjs — F12 module 3 (Budgets and variances): every claim the three lessons make about the case holds, the
// engine does what the lessons say, and the widgets reproduce the lessons' figures at their defaults and stay finite at
// their extremes. Figures are recomputed here by hand from the case's inputs wherever that is practical.
// Run: node tests/f12-m3.test.mjs
import * as C from '../assets/js/data/study/f12/case.js';
import * as M from '../assets/js/core/managerial.js';
import MB from '../assets/js/data/study/f12/master-budget.js';
import FB from '../assets/js/data/study/f12/flexible-budgets-and-variances.js';
import SV from '../assets/js/data/study/f12/standard-costing.js';
import * as MBX from '../assets/js/data/study/f12/master-budget.ex.js';
import * as FBX from '../assets/js/data/study/f12/flexible-budgets-and-variances.ex.js';
import * as SVX from '../assets/js/data/study/f12/standard-costing.ex.js';

let pass = 0, fail = 0;
const ok = (cond, what) => { if (cond) pass++; else { fail++; console.error(`✗ ${what}`); } };
const near = (a, b, tol = 1e-6) => Math.abs(a - b) <= tol;
const defaults = (w) => Object.fromEntries(w.inputs.map((i) => [i.id, i.value]));
const run = (w, over = {}) => w.compute({ ...defaults(w), ...over });
const text = (L) => JSON.stringify(L);
const sum = (a) => a.reduce((s, x) => s + x, 0);
const finite = (out) => !/NaN|Infinity|undefined/.test(JSON.stringify(out));
const D = C.DERIVED, A = D.actual, AC = C.ACTUAL_2030, ST = C.STANDARDS, G = C.GREEN, P = C.PRODUCTS;

// ---------------------------------------------------------------- lesson 1: the master budget
const cash = D.cash;
ok(near(cash.opening.cash, 18_076, 0.5), 'opening cash $18,076');
ok(cash.budget.rows.every((r) => r.end >= 15_000 && r.borrow === 0) && cash.budget.peakDebt === 0, 'cash never falls below $15,000 and the line of credit is never drawn');
ok(near(cash.budget.endCash, cash.opening.cash + sum(cash.receipts) - sum(cash.payments), 0.01), 'closing cash = opening + receipts − payments');
ok(near(cash.covenant2030.ratio, 2.22, 0.005) && cash.covenant2030.required === 1.2, 'current ratio 2.22 against the 1.2 covenant');
const L = C.EQUIPMENT_LOAN, r = L.rate / 12, n = L.years * 12;
ok(near(L.payment, L.amount * r / (1 - (1 + r) ** -n), 1e-6) && near(L.payment, 807.23, 0.005), 'equipment loan payment $807.23 a month (annuity formula)');
ok(near(D.cafes.f07Difference, 70.06, 0.005), 'F07 forecast vs 2030 budget: café difference $70.06');
ok(text(MB).includes('F07') && MB.content !== null, 'master budget carries the F07 reconciliation');
const prod = D.budget.production;
ok(near(prod[0], 5_000 * 0.22 + 2 / 13 * 5_000 * (0.24 - 0.22), 1e-6), 'Q1 production = sales + closing − opening finished stock (two weeks)');
ok(near(sum(prod), D.budget.productionTotal ?? sum(prod), 1e-9) && prod.every((q) => q > 1_000 && q < 1_500), 'quarterly production between 1,000 and 1,500 kg');
const stock = run(MBX.widgets['mb-stock']);
ok(stock.headline.value === '$10,851' && near(cash.opening.finished + cash.opening.green, 10_851, 0.5), 'mb-stock default: $10,851 of opening stocks');
const cw = run(MBX.widgets['mb-cash']);
ok(cw.headline.value === '$0' && cw.rows[0][1].includes('$74,717'), 'mb-cash default: no borrowing, closing cash $74,717');

// ---------------------------------------------------------------- lesson 2: flexible budgets and variances
const R = D.cafes.reports, HB = R.Harbourside.report.income, MI = R.Millbrook.report.income;
ok(near(-HB.volumeVariance, 6_751, 0.5) && near(MI.volumeVariance, 7_583, 0.5), 'café sales-volume variances: Harbourside $6,751 F, Millbrook $7,583 U');
ok(near(MI.actual, -1_927, 0.5) && near(MI.static, 4_618, 0.5), 'Millbrook after rent: −$1,927 actual against +$4,618 budget');
const MBud = C.CAFES.budget.Millbrook, MAct = C.CAFES.actual.Millbrook;
ok(near(1 - MAct.transactions / MBud.transactions, 0.07, 0.001), 'Millbrook transactions fell 7%');
const band = C.CAFES.baristaBand.Millbrook;
ok(Math.ceil(MAct.transactions / band) === Math.ceil(MBud.transactions / band), 'Millbrook’s barista step cost does not fall: both activity levels need the same blocks');
ok(near(HB.static - HB.volumeVariance - HB.flexibleVariance, HB.actual, 0.01) && near(MI.static - MI.volumeVariance - MI.flexibleVariance, MI.actual, 0.01), 'static − volume − flexible-budget variance = actual for both cafés');
const WS = A.wholesaleSales;
ok(near(WS.price, 900, 0.005) && near(WS.price, AC.cove.kg * (C.PRICES_2030.wholesale.HB - AC.cove.price), 1e-6), 'wholesale price variance $900 U (Cove)');
ok(near(WS.mix, 197.55, 0.01) && near(-WS.quantity, (WS.actualUnits - WS.budgetUnits) * WS.budgetCmPerUnit, 1e-6) && near(-WS.quantity, 5_366, 0.5), 'wholesale mix $198 U, quantity $5,366 F');
ok(near(WS.mix + WS.quantity, WS.volume, 1e-6), 'wholesale mix + quantity = volume');
// wholesale contribution per kg by hand: price − 1.19 × green cost − packaging − hours × (25 + 6) − $1.20 delivery
const cmLine = (l) => { const f = C.FORMATS[l.format];
  return C.PRICES_2030.wholesale[l.product] - G.standardYield * sum(Object.entries(P[l.product].recipe).map(([o, s]) => s * G.prices[o])) - f.packagingPerKg - (0.04 + f.packingHours) * 31 - 1.2; };
const ws = (lines) => lines.filter((l) => l.channel === 'wholesale');
const bL = ws(C.BUDGET_2030.lines), aL = ws(AC.lines), tot = (ls) => sum(ls.map((l) => l.kg));
const bCm = sum(bL.map((l) => l.kg * cmLine(l))), qtyHand = (tot(aL) - tot(bL)) * bCm / tot(bL);
const cmOf = (p) => { const ls = bL.filter((l) => l.product === p); return sum(ls.map((l) => l.kg * cmLine(l))) / tot(ls); };
const mixHand = sum([...new Set(bL.map((l) => l.product))].map((p) => (tot(aL.filter((l) => l.product === p)) - tot(aL) * tot(bL.filter((l) => l.product === p)) / tot(bL)) * cmOf(p)));
ok(near(bCm / tot(bL), 15.3324, 0.00005) && near(qtyHand, -WS.quantity, 0.01) && near(mixHand, -WS.mix, 0.01), 'wholesale contribution $15.3324 a kg, quantity and mix variances, all by hand from the inputs');
// the café split by hand from the reports' lines, against the case's DERIVED.cafes.sales
const cmCafe = (c) => R[c].report.income.volumeVariance / (C.CAFES.budget[c].transactions - C.CAFES.actual[c].transactions);
ok(near((73_400 - 75_000) * (26_000 * cmCafe('Harbourside') + 49_000 * cmCafe('Millbrook')) / 75_000, -D.cafes.sales.quantity, 0.01) && near(D.cafes.sales.mix, -3_579.42, 0.005) && near(D.cafes.sales.quantity, 4_411.63, 0.005), 'cafés: mix $3,579.42 F and quantity $4,411.63 U, tied to the level-2 reports');
const fbw = FBX.widgets['fb-millbrook'], fbd = run(fbw);
ok(fbd.headline.value === `−$${Math.round(-MI.flexible).toLocaleString('en-US')}` && fbd.rows[3][1] === '$7,583 U', 'fb-millbrook default reproduces the flexible budget and the $7,583 U volume variance');
ok(text(FB).includes('2030') && /road/i.test(text(FB)), 'fb tells the 2030 road-closure story');

// ---------------------------------------------------------------- lesson 3: standard costing and variance analysis
const O = Object.keys(G.prices);
const kg = sum(AC.lines.map((l) => l.kg));
const roasted = (o) => sum(AC.lines.map((l) => l.kg * (P[l.product].recipe[o] ?? 0)));
const shift = (o) => AC.hbMix.roastedKg * ((AC.hbMix.recipe[o] ?? 0) - (P.HB.recipe[o] ?? 0));
const SQ = Object.fromEntries(O.map((o) => [o, G.standardYield * roasted(o)]));
const AQ = Object.fromEntries(O.map((o) => [o, AC.yield * (roasted(o) + shift(o))]));
const price = sum(O.map((o) => (AC.greenPrices[o] - G.prices[o]) * AQ[o]));
const usage = sum(O.map((o) => (AQ[o] - SQ[o]) * G.prices[o]));
ok(kg === 5_300 && near(sum(Object.values(SQ)), 6_307, 1e-6) && near(sum(Object.values(AQ)), 6_386.5, 1e-6), '5,300 kg roasted; SQ 6,307 and AQ 6,386.5 green kg');
ok(near(price, A.materials.price, 1e-6) && near(price, 1_959, 0.5), 'materials price variance $1,959 U (by hand = engine)');
ok(near(usage, A.materials.usage, 1e-6) && near(usage, 860, 0.5), 'materials usage variance $860 U (by hand = engine)');
const priceP = sum(O.map((o) => (AC.greenPrices[o] - G.prices[o]) * A.greenPurchased[o]));
ok(near(priceP, A.materials.priceAtPurchase, 1e-6) && priceP > price, 'price variance at purchase ($1,968.77) exceeds the variance at use');
ok(near(SV.theory.find((b) => b.journal).journal.entries[0].lines.find((l) => l.acct === 'Materials Price Variance').dr, 1_968.77, 0.001), 'the journal and the text show the same price variance at purchase');
ok(near((5_300 * 1.205 - AC.scorched.greenKg) / 5_300, 1.194, 0.0005) && text(SV).includes('1.194'), 'yield without the scorched lot is 1.194');
ok(A.greenPurchased.Brazil > A.greenUsed.Brazil && sum(Object.values(A.greenPurchased)) < sum(Object.values(A.greenUsed)), 'the gap comes from building Brazil stock while total green stock fell slightly');
const hb = M.mixYieldVariances({ inputs: Object.keys(P.HB.recipe).map((o) => ({ name: o, sp: G.prices[o], stdShare: P.HB.recipe[o], actualQty: AC.yield * ((2_385 - 300) * P.HB.recipe[o] + 300 * AC.hbMix.recipe[o]) })), inputPerOutput: G.standardYield, actualOutput: 2_385 });
ok(near(hb.mix, 80, 0.5) && near(hb.yield, 337, 0.5) && near(hb.mix, A.hbMixYield.mix, 1e-6), 'House Blend mix $80 U and yield $337 U');
ok(near(hb.mix + hb.yield, hb.usage, 1e-9), 'mix + yield = House Blend usage variance');
const SH = sum(AC.lines.map((l) => l.kg * (ST.roastingHours + C.FORMATS[l.format].packingHours)));
const lab = M.labourVariances({ sh: SH, sr: ST.labourRate, ah: AC.labour.hours, ar: AC.labour.rate });
ok(near(lab.rate, 354, 1e-6) && near(lab.efficiency, 585, 1e-6), 'labour rate $354 U, efficiency $585 U');
ok(near(AC.voh - ST.vohRate * AC.labour.hours, 160, 1e-9) && near((AC.labour.hours - SH) * ST.vohRate, 140.4, 1e-6), 'variable overhead spending $160 U, efficiency $140.40 U');
const fb = sum(Object.values(ST.foh)), fa = sum(Object.values(AC.foh)), applied = fb / ST.denominatorKg * kg;
ok(near(fa - fb, 2_400, 1e-9) && near(fb - applied, -3_780, 1e-6) && near(A.foh.volume, -3_780, 1e-6), 'fixed overhead spending $2,400 U, volume $3,780 F');
ok(fa > fb && A.foh.volume < 0, 'the favourable volume variance comes with overspending: not a saving');
ok(/not a saving/i.test(text(SV)), 'sv teaches that the volume variance is not a saving');
const rep = A.report.income;
const mfg = A.materials.price + A.materials.usage + lab.rate + lab.efficiency + 160 + 140.4 + 2_400;
ok(near(rep.flexibleVariance, 900 + mfg - 45, 0.005) && near(rep.flexibleVariance, 7_313.20, 0.005), 'roastery flexible-budget variance $7,313.20 U reconciles to its parts');
ok(near(rep.static - rep.volumeVariance - rep.flexibleVariance, rep.actual, 0.005), 'static − volume − flexible variances = actual roastery income');
const sv = SV.theory.find((b) => b.journal).journal.entries;
ok(sv.every((e) => near(sum(e.lines.map((l) => l.dr ?? 0)), sum(e.lines.map((l) => l.cr ?? 0)), 0.005)), 'every standard-cost journal entry balances');
const names = new Set(C.CHART.map((a) => a.name));
ok(sv.every((e) => e.lines.every((l) => names.has(l.acct))), 'journal entries use only F12 chart accounts');
const fw = run(SVX.widgets['sv-foh']), lw = run(SVX.widgets['sv-labour']);
ok(fw.headline.value === '$3,780.00 F' && fw.rows[2][1] === '$2,400.00 U' && fw.rows[4][1] === '$1,380', 'sv-foh default: $3,780 F volume, $2,400 U spending, $1,380 over-applied');
ok(lw.rows[1][1] === '$354.00 U' && lw.rows[2][1] === '$585.00 U' && lw.rows[3][1] === '$160.00 U' && lw.rows[4][1] === '$140.40 U', 'sv-labour default reproduces the four variances');
ok(run(SVX.widgets['sv-foh'], { kg: ST.denominatorKg }).rows[3][1] === '$0.00', 'at the denominator there is no volume variance');

// ---------------------------------------------------------------- all three: widgets at their extremes, shape rules
for (const X of [MBX, FBX, SVX]) for (const [id, w] of Object.entries(X.widgets)) {
  for (const pick of ['min', 'max']) {
    const out = w.compute(Object.fromEntries(w.inputs.map((i) => [i.id, i[pick]])));
    ok(finite(out) && out.chart && out.chart.series.length <= 3, `${id} at ${pick}: finite, with a chart`);
  }
}
for (const [Ls, X, code] of [[MB, MBX, 'mb'], [FB, FBX, 'fb'], [SV, SVX, 'sv']]) {
  ok(Ls.status === 'reviewed' && Ls.examples.length === 3 && Ls.mistakes.length >= 3 && Ls.mistakes.length <= 6, `${Ls.slug}: reviewed, three examples, 3–6 mistakes`);
  ok(X.guided.length >= 3 && X.guided.length <= 4 && X.independent.length >= 4 && X.independent.length <= 6 && X.check.length >= 5 && X.check.length <= 6, `${Ls.slug}: 3–4 guided, 4–6 independent, 5–6 check items`);
  const ids = [...X.guided, ...X.independent, ...X.check].flatMap((e) => [e.id, ...(e.steps ?? []).map((s) => s.id)]);
  ok(ids.every((i) => i.startsWith(`f12-${code}-`)) && new Set(ids).size === ids.length, `${Ls.slug}: exercise ids are unique f12-${code}-`);
  const mcs = [...X.guided, ...X.independent, ...X.check].flatMap((e) => [e, ...(e.steps ?? [])]).filter((e) => e.type === 'mc');
  ok(mcs.every((e) => e.options.every((_, k) => k === e.answer || e.feedback?.[k])), `${Ls.slug}: every wrong MC option has feedback`);
  const longest = (e) => { const L = e.options.map((o) => o.length), m = Math.max(...L); return L[e.answer] === m && L.filter((x) => x === m).length === 1; };
  ok(mcs.every((e) => !longest(e)), `${Ls.slug}: no MC key is alone the longest option`);
  ok(new Set(mcs.map((e) => e.answer)).size > 1, `${Ls.slug}: MC keys vary in position`);
  ok(Ls.references.length >= 2 && Ls.references.length <= 6 && Ls.references.every((x) => x.checked === '2026-12-22'), `${Ls.slug}: 2–6 references, every one opened`);
  ok(!/\b(he|she|his|him|her|hers)\b/i.test(text(Ls) + text(X)), `${Ls.slug}: nobody is given a gendered pronoun`);
}

console.log(fail ? `${fail} failed, ${pass} passed` : `${pass}/${pass} F12 module 3 checks passed`);
process.exit(fail ? 1 : 0);
