// f12-m1.test.mjs — F12 module 1 (Costs and cost behaviour): every claim the three lessons make about the case holds
// when recomputed by hand, the engine does what the lessons say, every exercise's answer agrees with its check, and the
// widgets give finite output at their defaults and extremes.
// Run: node tests/f12-m1.test.mjs
import { readFileSync } from 'node:fs';
import * as C from '../assets/js/data/study/f12/case.js';
import * as M from '../assets/js/core/managerial.js';
import MC from '../assets/js/data/study/f12/managerial-accounting-and-cost-concepts.js';
import CB from '../assets/js/data/study/f12/cost-behaviour.js';
import VP from '../assets/js/data/study/f12/cost-volume-profit.js';
import * as MCX from '../assets/js/data/study/f12/managerial-accounting-and-cost-concepts.ex.js';
import * as CBX from '../assets/js/data/study/f12/cost-behaviour.ex.js';
import * as VPX from '../assets/js/data/study/f12/cost-volume-profit.ex.js';

let pass = 0, fail = 0;
const ok = (cond, what) => { if (cond) pass++; else { fail++; console.error(`✗ ${what}`); } };
const near = (a, b, tol = 1e-6) => Math.abs(a - b) <= tol;
const defaults = (w) => Object.fromEntries(w.inputs.map((i) => [i.id, i.value]));
const run = (w, over = {}) => w.compute({ ...defaults(w), ...over });
const text = (L) => JSON.stringify(L);
const D = C.DERIVED;
const LESSONS = [['mc', MC, MCX, 'managerial-accounting-and-cost-concepts'], ['cb', CB, CBX, 'cost-behaviour'], ['vp', VP, VPX, 'cost-volume-profit']];
const src = (slug) => readFileSync(new URL(`../assets/js/data/study/f12/${slug}.js`, import.meta.url), 'utf8') + readFileSync(new URL(`../assets/js/data/study/f12/${slug}.ex.js`, import.meta.url), 'utf8');

// ---------------------------------------------------------------- lesson 1: managerial accounting and cost concepts
// House Blend 250 g card by hand: a roasted kilogram needs 1.19 kg of green coffee (60/25/15 Brazil/Colombia/Ethiopia)
const green250 = 1.19 * (0.6 * 8.2 + 0.25 * 10.4 + 0.15 * 12.6);
const hb250 = D.cards['HB-250g'];
ok(near(green250, 11.1979, 1e-9), 'House Blend green coffee $11.20 a kilogram');
ok(near(hb250.full, green250 + 4 * 0.35 + 0.2 * 25 + 0.2 * 6 + 63000 / 5000, 1e-9) && near(hb250.full, 31.40, 0.005), 'House Blend 250 g full cost $31.40');
ok(near(green250 + 1.4 + 5, 17.60, 0.005), 'House Blend 250 g prime cost $17.60 (green, bags, labour)');
ok(near(5 + 1.2 + 12.6, 18.80, 1e-9), 'House Blend 250 g conversion cost $18.80 (labour, variable and fixed overhead)');
ok(near(D.cards['HB-1kg'].full, 27.49, 0.005) && near(D.cards['HB-1kg'].full, green250 + 0.9 + 0.09 * 31 + 12.6, 1e-9), 'House Blend 1 kg full cost $27.49 (0.09 labour hours a kilogram)');
ok(near(D.foh.total, 63000, 1e-9) && near(D.foh.rate, 12.6, 1e-9) && near(D.foh.total / D.budget.kg, D.foh.rate, 1e-12), 'fixed overhead $63,000 over 5,000 kg: $12.60 a kilogram');
ok(near(D.foh.total / D.budget.internal, 22.91, 0.005) && D.cards['HB-1kg'].variable + D.foh.total / D.budget.internal > C.KILNWORTH_2030.perKg['1kg'], 'roasting only the 2,750 internal kg, fixed overhead is $22.91 a kg and the 1 kg card passes Kilnworth’s price');
ok(D.cards['HB-1kg'].full < C.KILNWORTH_2030.perKg['1kg'], 'at 5,000 kg the 1 kg card is below Kilnworth’s 1 kg price');
// the lesson's fictional pottery schedule
const potDM = 4200 + 18600 - 3900 - 1200, potMOH = 1200 + 4800 + 6000 + 3600;
const potCogm = 2500 + potDM + 24000 + potMOH - 3100, potCogs = 6000 + potCogm - 7400;
ok(potCogm === 56700 && potCogs === 55300 && 98000 - potCogs === 42700 && 42700 - 4800 - 9000 - 5400 === 23500, 'Saltmarsh Pottery: COGM $56,700, COGS $55,300, gross profit $42,700, operating income $23,500');
ok(/56,700/.test(text(MC)) && /55,300/.test(text(MC)), 'the pottery example states COGM and COGS');
// the 100 kg lot: every lesson journal entry balances and uses chart accounts
const chartNames = new Set(C.CHART.map((a) => a.name));
const journals = [];
const walk = (o) => { if (o && typeof o === 'object') { if (o.journal?.entries) journals.push(o.journal); Object.values(o).forEach(walk); } };
walk(MC);
ok(journals.length >= 2, 'mc lesson has the overhead journal and the lot journal');
const lines = journals.flatMap((j) => j.entries.flatMap((e) => e.lines));
ok(journals.every((j) => j.entries.every((e) => near(e.lines.reduce((s, l) => s + (l.dr ?? 0), 0), e.lines.reduce((s, l) => s + (l.cr ?? 0), 0), 0.005))), 'every lesson journal entry balances');
ok(lines.every((l) => chartNames.has(l.acct)), `every lesson journal account is in the F12 chart (${[...new Set(lines.filter((l) => !chartNames.has(l.acct)).map((l) => l.acct))].join(', ') || 'all found'})`);
const lot = journals.find((j) => j.entries.length === 12);
ok(!!lot, 'the lot journal has twelve entries');
if (lot) {
  const cogs = lot.entries.flatMap((e) => e.lines).filter((l) => l.acct === 'Cost of Goods Sold' && l.dr).reduce((s, l) => s + l.dr, 0);
  ok(near(cogs, 100 * (green250 + 0.9 + 0.09 * 31 + 12.6), 0.01) && near(cogs, 2748.79, 0.005), 'the lot reaches cost of goods sold at $2,748.79 (100 kg × $27.49)');
  ok(near(100 * C.PRICES_2030.wholesale.HB - cogs, 251.21, 0.005), 'the lot sold at $30 a kg earns gross profit $251.21');
  const applied = lot.entries.flatMap((e) => e.lines).filter((l) => l.acct === 'Manufacturing Overhead' && l.cr).reduce((s, l) => s + l.cr, 0);
  ok(near(applied, 1314, 1e-9) && /1,314\.00/.test(text(MC)), 'overhead applied to the lot is $1,314.00 in all, and the lesson says so');
}
const mw = MCX.widgets['mc-cost-card'];
ok(run(mw).headline.value === '$27.49', 'mc-cost-card default: $27.49 a kilogram');
ok(run(mw, { kg: 2750 }).rows.find((r) => /Fixed overhead a kilogram/.test(r[0]))[1] === '$22.91', 'mc-cost-card at 2,750 kg: fixed overhead $22.91 a kilogram');

// ---------------------------------------------------------------- lesson 2: cost behaviour
const ols = (pts) => {
  const n = pts.length, mx = pts.reduce((s, p) => s + p.x, 0) / n, my = pts.reduce((s, p) => s + p.y, 0) / n;
  const sxy = pts.reduce((s, p) => s + (p.x - mx) * (p.y - my), 0), sxx = pts.reduce((s, p) => s + (p.x - mx) ** 2, 0), syy = pts.reduce((s, p) => s + (p.y - my) ** 2, 0);
  const b = sxy / sxx; return { variable: b, fixed: my - b * mx, r2: (sxy * sxy) / (sxx * syy) };
};
const hl = (pts) => { const lo = pts.reduce((a, p) => (p.x < a.x ? p : a)), hi = pts.reduce((a, p) => (p.x > a.x ? p : a)); const b = (hi.y - lo.y) / (hi.x - lo.x); return { variable: b, fixed: hi.y - b * hi.x, lo, hi }; };
const O = C.CAFE_MONTHS.outlier;
const pts = (cafe, drop) => C.CAFE_MONTHS.rows.filter((r) => r.cafe === cafe && !(drop && r.cafe === O.cafe && r.month === O.month)).map((r) => ({ x: r.transactions, y: r.operatingCost, month: r.month }));
const EH = D.cafes.estimates.Harbourside, EM = D.cafes.estimates.Millbrook;
const hH = hl(pts('Harbourside')), rH = ols(pts('Harbourside')), hM = hl(pts('Millbrook')), rM = ols(pts('Millbrook'));
const hM2 = hl(pts('Millbrook', true)), rM2 = ols(pts('Millbrook', true));
ok(pts('Harbourside').length === 24 && pts('Millbrook').length === 24, 'twenty-four months for each café');
ok(near(hH.variable, EH.highLow.variable, 1e-9) && near(hH.variable, 3.41, 0.005) && near(hH.fixed, 1353, 0.5), 'Harbourside high-low: $1,353 + $3.41 a transaction');
ok(near(rH.variable, EH.regression.variable, 1e-9) && near(rH.variable, 3.09, 0.005) && near(rH.fixed, 2301, 0.5) && near(rH.r2, 0.927, 0.0005), 'Harbourside least squares: $2,301 + $3.09, R² 92.7%');
ok(rH.variable > D.cafes.variablePerTransaction.Harbourside + C.CAFES.budget.Harbourside.utilities.perTransaction, 'Harbourside’s regression slope exceeds its strictly variable cost a transaction (barista steps behave as variable over months)');
ok(near(hM.variable, EM.highLow.variable, 1e-9) && near(hM.variable, 3.04, 0.005) && near(hM.fixed, -1232, 0.5) && hM.fixed < 0, 'Millbrook high-low: −$1,232 + $3.04, a negative fixed cost');
ok(hM.hi.month === O.month && O.month === '2029-12' && O.cafe === 'Millbrook', 'the high-low high month is the burst-pipe month, December 2029');
ok(near(rM.variable, 2.50, 0.005) && near(rM.fixed, 215, 0.5) && near(rM.r2, 0.813, 0.0005), 'Millbrook least squares: $215 + $2.50, R² 81.3%');
ok(near(hM2.variable, 1.61, 0.005) && near(hM2.fixed, 3600, 0.5) && hM2.hi.month === '2028-12' && hM2.hi.x === 4729 && hM2.hi.y === 11208, 'without the pipe: high-low $3,600 + $1.61, high month December 2028 (4,729, $11,208)');
ok(near(rM2.variable, 1.91, 0.005) && near(rM2.fixed, 2429, 0.5) && near(rM2.r2, 0.761, 0.0005), 'without the pipe: least squares $2,429 + $1.91, R² 76.1%');
ok(Math.abs(hM.variable - hM2.variable) > 2 * Math.abs(rM.variable - rM2.variable), 'the outlier moves the high-low slope more than twice as far as the least-squares slope');
ok(near(EM.withoutOutlier.regression.variable, rM2.variable, 1e-9) && near(EM.withoutOutlier.highLow.variable, hM2.variable, 1e-9), 'the case’s without-outlier estimates match the hand calculation');
const engHL = M.highLow(pts('Millbrook')), engR = M.costRegression(pts('Millbrook'));
ok(near(engHL.variable, hM.variable, 1e-9) && near(engR.variable, rM.variable, 1e-9) && near(engR.r2, rM.r2, 1e-9), 'the engine’s highLow and costRegression agree with the hand formulas');
// Harbourside 2030 budget
const HB = C.CAFES.budget.Harbourside, vH = D.cafes.variablePerTransaction.Harbourside;
ok(near(vH, (35 * 420 + 0.62 * 29950) / 26000 + 0.30 + 0.15 + 0.08, 1e-9), 'Harbourside variable cost a transaction: coffee, pastries, milk, cups and card fees');
const blocksH = Math.ceil(26000 / 7200), baristaH = (1008 + blocksH * 504) * 20.2;
ok(blocksH === 4 && near(baristaH, 61084.80, 0.005), 'Harbourside at 26,000 transactions: four barista blocks, $61,084.80');
const cmTx = 5.6 - vH - 0.04, oiHand = 26000 * cmTx - baristaH - 2900 - 5000 - 24000;
ok(near(cmTx, 3.75, 0.005) && near(cmTx / 5.6, 0.670, 0.0005) && near(26000 * 5.6, 145600, 1e-9) && near(26000 * cmTx, 97511, 0.5), 'Harbourside: sales $145,600, contribution $97,511 (67.0%), $3.75 a transaction');
ok(near(oiHand, 4526.20, 0.005), 'Harbourside 2030 operating income $4,526.20');
ok(near(26000 * 1.1 * cmTx - baristaH - 31900, 14277.30, 0.005) && near(26000 * 1.15 * cmTx - (1008 + 5 * 504) * 20.2 - 31900, 8972.05, 0.005), '+10% trade: $14,277.30; +15% crosses a barista step: $8,972.05');
ok(near(1300 * cmTx, 4875.55, 0.005) && 1300 * cmTx < 504 * 20.2 && /makes it fall, by \$5,305\.25/.test(text(CB)), 'from +10% to +15% income falls by $5,305.25: the step costs more than the extra contribution');
ok(/−\$1,232/.test(text(CB)) && !/\$−/.test(text(CB) + text([CBX.guided, CBX.independent, CBX.check])), 'negative dollars are written −$1,232');
ok(near(2900 + 0.04 * 26000, 3940, 1e-9), 'Harbourside utilities $2,900 + $0.04 a transaction');
ok(/SIMULATED/.test(text(CB)), 'cost-behaviour labels the café months SIMULATED');
const hw = CBX.widgets['cb-harbourside'], ew = CBX.widgets['cb-estimate'], sw = CBX.widgets['cb-millbrook-scatter'];
ok(run(hw).headline.value === '$4,526', 'cb-harbourside default: $4,526');
ok(run(ew).headline.value === '$215 + $2.50 × transactions' && run(ew, { pipe: 0 }).headline.value === '$2,429 + $1.91 × transactions', 'cb-estimate: Millbrook $215 + $2.50; without the pipe $2,429 + $1.91');
ok(run(ew, { cafe: 0 }).headline.value === '$2,301 + $3.09 × transactions', 'cb-estimate: Harbourside $2,301 + $3.09');
ok(/SIMULATED/.test(ew.title) && /SIMULATED/.test(sw.title), 'the café-data widgets are labelled SIMULATED');
ok(sw.x.values.length === 24 && sw.x.values.every(Number.isFinite) && sw.y.values.every(Number.isFinite), 'cb-millbrook-scatter: 24 finite points');

// ---------------------------------------------------------------- lesson 3: cost-volume-profit
const V = D.cvp, B = D.budget;
const price = (B.internalAtKilnworth + B.wholesaleRevenue) / B.kg, varKg = (B.variable + B.delivery + B.commission) / B.kg, cm = price - varKg;
ok(near(price, V.price, 1e-9) && near(price, 34.275, 1e-9) && price.toLocaleString('en-US', { maximumFractionDigits: 2 }) === '34.28' && near(varKg, 17.19, 0.005) && near(cm, 17.09, 0.005) && (100 * cm / price).toFixed(1) === '49.8', 'roastery price $34.28, variable $17.19, contribution $17.09 (49.8%)');
ok(near(V.fixed, 63000 + 1500, 1e-9), 'fixed costs $64,500: overhead plus trade marketing');
const be = 64500 / cm;
ok(near(be, V.breakEvenKg, 1e-6) && near(be, 3775, 0.5) && near(be * price, 129394, 0.5), 'break-even 3,775 kg, $129,394');
ok(near(5000 - be, 1225, 0.5) && near((5000 - be) / 5000, 0.245, 0.0005), 'margin of safety 1,225 kg, 24.5%');
const oi = 5000 * cm - 64500;
ok(near(5000 * cm / oi, 4.08, 0.005) && near(V.operatingLeverage, 5000 * cm / oi, 1e-9), 'degree of operating leverage 4.08');
ok(near((64500 + 30000 / 0.75) / cm, 6116, 0.5) && near(V.targetAfterTax.units, (64500 + 30000 / 0.75) / cm, 1e-6), '$30,000 after 25% tax needs 6,116 kg');
ok(near(4500 * cm - 64500, 12384, 0.5) && near(4000 * cm / (4000 * cm - 64500), 17.79, 0.005), 'volume −10%: operating income $12,384; DOL at 4,000 kg 17.79');
ok(near(64500 / (0.95 * price - varKg), 4196, 0.5) && near(5000 * (0.95 * price - varKg) - 64500, 12358, 0.5), 'price −5%: break-even 4,196 kg, income $12,358');
ok(near(64500 / (price - 1.1 * varKg), 4197, 0.5) && near(5000 * (price - 1.1 * varKg) - 64500, 12332, 0.5), 'variable cost +10%: break-even 4,197 kg, income $12,332');
ok(near(70950 / cm, 4153, 0.5) && near(5000 * cm - 70950, 14476, 0.5), 'fixed cost +10%: break-even 4,153 kg, income $14,476');
ok(near(D.foh.cash + 1500, 53900, 1e-9) && near(53900 / cm, 3155, 0.5), 'cash break-even 3,155 kg on $53,900 of cash fixed costs');
// indifference: the quick estimate the case derives
const quick = 63000 / (37.5 - B.avgVariable);
ok(near(quick, D.indifference.volume, 1e-6) && near(quick, 2921, 0.5) && quick > B.internal && near(quick - B.internal, 171, 0.5), 'quick indifference 2,921 kg, 171 kg above Lantern’s own 2,750');
ok(near(63000 / (35 - B.avgVariable), 3305, 0.5) && near(63000 / (40 - B.avgVariable), 2618, 0.5), 'Kilnworth at $35: 3,305 kg; at $40: 2,618 kg');
// the consistent wholesale break-even (format prices and format variable costs for internal coffee)
const internalVar = B.variable - B.wholesaleVariable, internalCm = B.internalAtKilnworth - internalVar;
ok(near(B.internalAtKilnworth, 99975, 1e-9) && near(internalVar, 45476.57, 0.005) && near(internalCm, 54498, 0.5), 'internal coffee: $99,975 from Kilnworth, $45,477 to roast, a saving of $54,498');
const need = 63000 - internalCm + 1500;
const WS = V.wholesaleMix, wsKg = WS.reduce((s, p) => s + p.mix, 0), wcm = WS.reduce((s, p) => s + p.mix * (p.price - p.variable), 0) / wsKg;
ok(near(63000 - internalCm, 8502, 0.5) && near(need, 10002, 0.5) && near(wcm, 13.75, 0.005), 'wholesale must cover $8,502 + $1,500 = $10,002 at a weighted $13.75 a kilogram');
const wsBE = need / wcm;
ok(near(wsBE, 728, 0.5) && near(wsBE * WS.reduce((s, p) => s + p.mix * p.price, 0) / wsKg, 23090, 0.5), 'consistent wholesale break-even 728 kg, $23,090');
const roasteryOI = (wsUnits) => internalCm + wsUnits * wcm - 63000 - 1500;
ok(near(roasteryOI(wsBE), 0, 1e-6), 'at 728 wholesale kilograms the roastery’s operating income is zero');
ok(near(roasteryOI(B.wholesale), oi, 0.01), 'at the 2,250 kg budget the same formula gives the plan’s operating income');
ok(near(63000 / (B.internalAtKilnworth / B.internal - internalVar / B.internal), 3179, 0.5), 'format-by-format indifference about 3,179 kg');
const ownSaving = internalCm / B.internal;
ok(near(ownSaving, 19.82, 0.005) && near(63000 / ownSaving - B.internal, 429, 0.5) && near(63000 / (ownSaving + 2.5), 2823, 0.5) && 63000 / (ownSaving + 2.5) > B.internal, 'own mix: $19.82 saved a kilogram, 429 kg short; still short with $2.50 more on every format');
ok(/3,179/.test(text(VP)) && /Trust the second figure/.test(text(VP)), 'the lesson says which indifference figure to trust');
ok(near((40000 - oi) / wcm, 1388, 0.5) && near(5000 + (40000 - oi) / wcm, 6388, 0.5), 'the after-tax target with wholesale growth only: 6,388 kg');
// the CVP figure: the marker sits where the revenue and total-cost lines cross
const svg = VP.theory.find((b) => b.figure).figure.svg, seg = (series) => svg.match(new RegExp(`<line x1="([\\d.]+)" y1="([\\d.]+)" x2="([\\d.]+)" y2="([\\d.]+)" stroke="var\\(--${series}\\)"`)).slice(1).map(Number);
const at = ([x1, y1, x2, y2], x) => y1 + (y2 - y1) * (x - x1) / (x2 - x1), [cx, cy] = svg.match(/<circle cx="([\d.]+)" cy="([\d.]+)"/).slice(1).map(Number);
ok(near(at(seg('series-1'), cx), cy, 0.5) && near(at(seg('series-2'), cx), cy, 0.5), 'the CVP figure marks break-even where revenue meets total cost');
ok(near(B.wholesale / wsBE, 3.1, 0.05), 'the budgeted wholesale is about 3.1 times its break-even');
ok(near(need / (30 - WS[0].variable), 806, 0.5), 'all-House-Blend-1kg wholesale break-even 806 kg');

ok(near(V.wholesaleBreakEven.units, wsBE, 1e-6), 'the case’s wholesale break-even is the lesson’s 728 kg');
ok(/728/.test(text(VP)) && /2,921/.test(text(VP)) && /3,775/.test(text(VP)) && /24\.5%/.test(text(VP)), 'the CVP lesson states 3,775 kg, 24.5%, 2,921 kg and 728 kg');
const xw = VPX.widgets['vp-explorer'], iw = VPX.widgets['vp-indifference'];
ok(run(xw).headline.value === '$20,926' && near(oi, 20926, 0.5), 'vp-explorer default: operating income $20,926');
ok(run(xw).rows.find((r) => /Break-even/.test(r[0]))[1] === '3,775 kg, $129,394', 'vp-explorer default break-even 3,775 kg, $129,394');
ok(run(iw).headline.value === '2,921 kg a year', 'vp-indifference default: 2,921 kg');
ok(run(xw, { kg: 0 }).headline.value === '−$64,500' && run(hw, { tx: 15000 }).headline.value.startsWith('−$'), 'widgets write losses as −$');
ok(typeof run(xw, { dp: -30, dv: 50 }).error === 'string', 'vp-explorer reports an error when the contribution margin is not positive');

// ---------------------------------------------------------------- every widget at its defaults and extremes
const finiteDeep = (o) => { if (typeof o === 'number') return Number.isFinite(o); if (typeof o === 'string') return !/NaN|Infinity/.test(o); if (Array.isArray(o)) return o.every(finiteDeep); if (o && typeof o === 'object') return Object.values(o).every(finiteDeep); return true; };
for (const [code, , X] of LESSONS) for (const [id, w] of Object.entries(X.widgets)) {
  if (w.type !== 'formula') { ok(finiteDeep(w), `${code} ${id}: finite data`); continue; }
  const cases = [{}, Object.fromEntries(w.inputs.map((i) => [i.id, i.min])), Object.fromEntries(w.inputs.map((i) => [i.id, i.max]))];
  for (const i of w.inputs) cases.push({ [i.id]: i.min }, { [i.id]: i.max });
  for (const over of cases) {
    const out = run(w, over);
    ok(finiteDeep(out) && (out.error || out.headline), `${code} ${id} ${JSON.stringify(over)}: finite output`);
    if (out.chart) ok(out.chart.series.length <= 3 && out.chart.series.every((s) => s.values.length === (out.chart.x.values ?? out.chart.x).length), `${code} ${id} ${JSON.stringify(over)}: chart series match x`);
  }
}

// ---------------------------------------------------------------- every exercise: answers agree with checks; feedback complete
for (const [code, , X] of LESSONS) {
  const all = [...X.guided, ...X.independent, ...X.check];
  ok(X.guided.length >= 3 && X.guided.length <= 4 && X.independent.length >= 4 && X.independent.length <= 6 && X.check.length >= 5 && X.check.length <= 6, `${code}: 3–4 guided, 4–6 independent, 5–6 check items`);
  ok(['conceptual', 'numerical', 'applied'].every((k) => X.check.some((e) => e.kind === k)), `${code}: the knowledge check is conceptual, numerical and applied`);
  for (const it of all) {
    for (const x of it.type === 'steps' ? it.steps : [it]) if (x.type === 'num' || (it.type === 'steps' && typeof x.answer === 'number')) {
      ok(typeof x.check === 'function' && Math.abs(x.check() - x.answer) <= (x.tol ?? 0.005), `${code} ${x.id ?? it.id}: answer ${x.answer} agrees with check`);
      ok(typeof x.tol === 'number', `${code} ${x.id ?? it.id}: has a tolerance`);
    }
    if (it.type === 'num') ok(Array.isArray(it.wrong) && it.wrong.length > 0 && it.wrong.every((w) => Math.abs(w.value - it.answer) > it.tol), `${code} ${it.id}: wrong-answer feedback that is really wrong`);
    if (it.type === 'mc') ok(it.options.every((_, i) => i === it.answer || it.feedback?.[i]) && !it.options.some((o) => /all of the above/i.test(o)), `${code} ${it.id}: feedback for every wrong option, no “all of the above”`);
    if (it.type === 'journal') {
      ok(it.chart === 'f12', `${code} ${it.id}: journal uses the f12 chart`);
      ok(near(it.lines.reduce((s, l) => s + (l.dr ?? 0), 0), it.lines.reduce((s, l) => s + (l.cr ?? 0), 0), 0.005), `${code} ${it.id}: journal balances`);
      ok(it.lines.every((l) => it.accounts.includes(l.acct) && chartNames.has(l.acct)), `${code} ${it.id}: journal accounts offered and in the chart`);
    }
  }
}
const mi2 = MCX.independent.find((e) => e.type === 'journal');
ok(near(mi2.lines[0].dr, Math.round(40 * D.cards['HB-1kg'].full * 100) / 100, 0.005) && near(mi2.lines[0].dr, 1099.52, 0.005), 'mc journal: 40 kg × $27.4879 = $1,099.52');

// ---------------------------------------------------------------- lesson-wide rules
for (const [code, L, , slug] of LESSONS) {
  ok(L.status === 'reviewed', `${code}: status reviewed`);
  ok(L.case === 'lantern', `${code}: Lantern case`);
  ok(L.checks.every((c) => Math.abs(c.value - c.shown) <= (c.tol ?? 0.005) + 1e-12), `${code}: every shown figure matches its recomputation (${L.checks.filter((c) => Math.abs(c.value - c.shown) > (c.tol ?? 0.005) + 1e-12).map((c) => c.what).join('; ') || 'all'})`);
  ok(L.references.length >= 2 && L.references.length <= 6 && L.references.every((r) => ['2026-12-19', '2026-12-22'].includes(r.checked) && /^https:\/\//.test(r.url)), `${code}: 2–6 references, each opened and dated`);
  ok(L.examples.length === 3 && L.mistakes.length >= 3 && L.mistakes.length <= 6, `${code}: three examples, 3–6 mistakes`);
  ok(L.demo.length >= 1, `${code}: at least one widget`);
  const s = src(slug);
  ok(!/Brightwater|BRIGHTWATER|Mateo|PROJECT_DERIVED|PROJECT ONLY/.test(s), `${code}: no project material`);
  ok(!/'[^'\n`]*\$\{[^'\n`]*'/.test(s.replace(/`[^`]*`/g, '``')), `${code}: no \${…} inside a single-quoted string`);
  ok(!/\b(he|him|his|she|her|hers)\b/i.test(text(L) + text([...LESSONS.find((x) => x[0] === code)[2].guided, ...LESSONS.find((x) => x[0] === code)[2].independent, ...LESSONS.find((x) => x[0] === code)[2].check])), `${code}: no gendered pronouns for the people in the case`);
}
const terms = LESSONS.flatMap(([, L]) => L.glossary.map((g) => g.term.toLowerCase()));
ok(new Set(terms).size === terms.length, `no glossary term is defined twice in module 1 (${terms.filter((t, i) => terms.indexOf(t) !== i).join(', ') || 'none'})`);

console.log(fail ? `${fail} failed, ${pass} passed` : `${pass}/${pass} F12 module 1 checks passed`);
process.exit(fail ? 1 : 0);
