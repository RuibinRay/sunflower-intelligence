// fixedincome.test.mjs — core/fixedincome.js against an independent NumPy/SciPy implementation
// (tests/make_fixtures_fixedincome.py) and against identities that must hold.
// Run: node tests/fixedincome.test.mjs
import { readFileSync } from 'node:fs';
import * as FI from '../assets/js/core/fixedincome.js';
import { bondAtYield, bondYield } from '../assets/js/core/fin.js';
import { duration as bulletDuration } from '../assets/js/core/investments.js';

const X = JSON.parse(readFileSync(new URL('./fixtures-fixedincome.json', import.meta.url)));
let pass = 0, fail = 0;
const ok = (c, w) => { if (c) pass++; else { fail++; console.error(`✗ ${w}`); } };
const near = (a, b, tol = 1e-9) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(b));
const flows = (couponRate, freq, years, redemption = 100) => FI.flowsTo({ couponRate, freq, years, redemption });

// ---------------------------------------------------------------- day counts, accrued interest, dirty and clean prices
for (const b of X.between) {
  const tag = `${b.couponRate} ${b.basis} settle ${b.settle}`;
  ok(FI.days360(b.lastCoupon, b.settle) === b.days360, `30/360 days ${b.lastCoupon} → ${b.settle}`);
  ok(FI.actualDays(b.lastCoupon, b.settle) === b.actual, `actual days ${b.lastCoupon} → ${b.settle}`);
  const p = FI.priceBetween({ ...b });
  ok(p.n === b.n, `coupons remaining (${tag})`);
  ok(near(p.accrued, b.accrued, 1e-12) && near(p.fraction, b.fraction, 1e-12), `accrued interest (${tag})`);
  ok(near(p.dirty, b.dirty, 1e-11) && near(p.clean, b.clean, 1e-11), `dirty and clean price (${tag})`);
  ok(near(FI.dirtyPrice(b), p.dirty, 0) && near(FI.cleanPrice(b), p.clean, 0), 'dirtyPrice/cleanPrice wrappers');
  ok(near(FI.yieldFromClean(b, b.clean), b.ytm, 1e-10), `yield from clean price (${tag})`);
  ok(near(p.dirty - p.clean, p.accrued, 1e-12), 'dirty − clean = accrued');
}
// settlement on a coupon date: nothing accrued and the price is the ordinary one
const onDate = X.between.find((b) => b.settle === b.lastCoupon);
ok(onDate.accrued === 0 && near(FI.priceBetween(onDate).clean, bondAtYield({ face: 100, couponRate: onDate.couponRate, years: 5, freq: 1 }, onDate.ytm).price, 1e-12), 'on a coupon date the price between coupons is core/fin.js’s price');
// a zero-coupon bond accrues nothing
const zeroB = X.between.find((b) => b.couponRate === 0);
ok(FI.priceBetween(zeroB).accrued === 0, 'a zero-coupon bond accrues no interest');
// the clean price is smoother than the dirty: dirty jumps down by the coupon on the coupon date, clean does not
{
  const spec = { couponRate: 0.06, freq: 2, ytm: 0.06, lastCoupon: '2028-07-02', nextCoupon: '2029-01-02', maturity: '2033-01-02' };
  const before = FI.priceBetween({ ...spec, settle: '2029-01-01' });
  const after = FI.priceBetween({ ...spec, lastCoupon: '2029-01-02', nextCoupon: '2029-07-02', settle: '2029-01-02' });
  ok(Math.abs(before.dirty - after.dirty - 3) < 0.05 && Math.abs(before.clean - after.clean) < 0.02, 'the dirty price drops by the coupon on the coupon date; the clean price hardly moves');
  ok(near(after.clean, 100, 1e-12), 'a bond whose yield equals its coupon is priced at par on a coupon date');
}
ok(FI.addMonths('2029-08-31', 6) === '2030-02-28' && FI.addMonths('2028-08-31', 6) === '2029-02-28' && FI.addMonths('2027-08-31', 6) === '2028-02-29', 'addMonths keeps month ends (and leap years)');
ok(FI.days360('2028-01-31', '2028-03-31') === 60 && FI.days360('2028-01-15', '2028-03-31') === 76, '30/360: a 31st end date is the 30th only after a 30th or 31st start');

// ---------------------------------------------------------------- yield measures
for (const b of X.ytw) {
  const r = FI.yieldToWorst({ couponRate: b.couponRate, freq: b.freq, years: b.years, price: b.price }, b.calls.map(({ years, price }) => ({ years, price })));
  ok(near(r.ytm, b.ytm, 1e-10), `YTM ${b.couponRate} at ${b.price}`);
  r.calls.forEach((c, i) => ok(near(c.ytc, b.calls[i].ytc, 1e-10), `YTC to year ${c.years} at ${b.price}`));
  ok(near(r.ytw, b.ytw, 1e-10), `yield to worst at ${b.price}`);
  ok(near(r.ytm, bondYield({ face: 100, couponRate: b.couponRate, years: b.years, freq: b.freq }, b.price), 1e-9), 'YTM agrees with core/fin.js bondYield');
  ok(near(FI.currentYield(b.couponRate, b.price), b.currentYield, 1e-14), `current yield at ${b.price}`);
  for (const [y, p] of Object.entries(b.priceToWorst)) ok(near(FI.priceToWorst({ couponRate: b.couponRate, freq: b.freq, years: b.years }, b.calls, +y), p, 1e-11), `price to worst at ${y}`);
}
const atPar = X.ytw[0], prem = X.ytw[1];
ok(FI.yieldToWorst(atPar, atPar.calls).worst === 'maturity' && FI.yieldToWorst(prem, prem.calls).worst !== 'maturity', 'at par the worst case is maturity; at a premium it is a call');
for (const e of X.ear) {
  ok(near(FI.effectiveAnnual(e.y, e.f), e.ear, 1e-14), `effective annual yield ${e.y} × ${e.f}`);
  ok(near(FI.bondEquivalent(e.ear, e.f), e.y, 1e-13), 'bond-equivalent yield inverts the effective annual yield');
}
for (const h of X.horizon) {
  const r = FI.horizonReturn({ couponRate: h.couponRate, freq: h.freq, years: h.years, price: h.price, horizon: h.horizon, reinvest: h.reinvest, exitYield: h.exitYield });
  ok(near(r.fv, h.fv, 1e-11) && near(r.saleValue, h.sale, 1e-11) && near(r.interestOnInterest, h.interestOnInterest, 1e-10), `horizon value ${h.couponRate} over ${h.horizon} years`);
  ok(near(r.realised, h.realised, 1e-12) && near(r.annual, h.annual, 1e-12), `realised return ${h.couponRate} over ${h.horizon} years`);
}
// a par bond held to maturity with coupons reinvested at its yield earns its yield
{
  const r = FI.horizonReturn({ couponRate: 0.05, freq: 2, years: 10, price: 100, horizon: 10, reinvest: 0.05 });
  ok(near(r.realised, 0.05, 1e-12), 'realised yield = YTM when coupons are reinvested at the YTM and the bond is held to maturity');
}

// ---------------------------------------------------------------- the curve
const C = X.curve;
{
  const b = FI.bootstrap(C.par);
  b.df.forEach((d, i) => ok(near(d, C.df[i], 1e-13), `bootstrapped discount factor ${i + 1}`));
  b.spots.forEach((z, i) => ok(near(z, C.spots[i], 1e-12), `bootstrapped spot rate ${i + 1}`));
  FI.forwardCurve(b.spots).forEach((f, i) => ok(near(f, C.forwards[i], 1e-12), `one-year forward rate ${i}→${i + 1}`));
  for (const p of C.pairs) ok(near(FI.forwardRate(b.spots, p.t1, p.t2), p.f, 1e-12), `forward rate ${p.t1}→${p.t2}`);
  FI.parYields(b.spots).forEach((y, i) => ok(near(y, C.parYields[i], 1e-13) && near(y, C.par[i], 1e-12), `par yield ${i + 1} recovered from the spots`));
  for (const s of C.spotAt) ok(near(FI.spotAt(b.spots, s.t), s.z, 1e-14), `spot rate interpolated at ${s.t} years`);
  ok(near(FI.priceFromSpots(flows(0.06375, 2, 10), b.spots), C.semiPrice, 1e-12), 'semi-annual bond priced off the annual spot curve');
  ok(near(FI.priceFromSpots(flows(0.06375, 2, 10), b.spots, 0.015), C.semiPriceSpread, 1e-12), '… and with a 150bp spread');
  // identities: every par bond prices at par; forward rates compound back to the spot rates; the curve rebuilds from its bonds
  C.par.forEach((c, i) => ok(near(FI.priceFromSpots(flows(c, 1, i + 1), b.spots), 100, 1e-11), `the ${i + 1}-year par bond prices at par on the spot curve`));
  FI.spotsFromForwards(FI.forwardCurve(b.spots)).forEach((z, i) => ok(near(z, b.spots[i], 1e-13), `forward rates reproduce the ${i + 1}-year spot rate`));
  ok(b.spots.every((z, i) => !i || (1 + z) ** (i + 1) === (1 + b.spots[i - 1]) ** i * (1 + FI.forwardRate(b.spots, i, i + 1)) || near((1 + z) ** (i + 1), (1 + b.spots[i - 1]) ** i * (1 + FI.forwardRate(b.spots, i, i + 1)), 1e-14)), '(1 + z_n)^n = (1 + z_{n−1})^{n−1} (1 + f_{n−1,n})');
  ok(near(FI.dfAt(b.spots, 3), b.df[2], 1e-14), 'dfAt on a whole year is the bootstrapped discount factor');
  ok(FI.shiftCurve(b.spots, 0.01).every((z, i) => near(z, b.spots[i] + 0.01, 1e-15)), 'a parallel shift adds to every spot');
}
{
  const cb = FI.bootstrap(C.coupon.bonds);
  cb.df.forEach((d, i) => ok(near(d, C.coupon.df[i], 1e-12), `bootstrap from priced coupon bonds: DF ${i + 1}`));
  cb.spots.forEach((z, i) => ok(near(z, C.coupon.spots[i], 1e-12), `bootstrap from priced coupon bonds: spot ${i + 1}`));
  C.coupon.bonds.forEach((b) => ok(near(FI.priceFromSpots(flows(b.couponRate, 1, b.years), cb.spots), b.price, 1e-11), `bond ${b.years} reprices on its own curve`));
  let threw = false; try { FI.bootstrap([{ years: 1, couponRate: 0.03, price: 99 }, { years: 3, couponRate: 0.04, price: 99 }]); } catch { threw = true; }
  ok(threw, 'bootstrap refuses a gap in maturities');
}

// ---------------------------------------------------------------- duration and convexity
for (const d of X.duration) {
  const m = FI.flowMeasures(flows(d.couponRate, d.freq, d.years), d.ytm, d.freq);
  ok(near(m.price, d.price, 1e-11) && near(m.macaulay, d.macaulay, 1e-11) && near(m.modified, d.modified, 1e-11) && near(m.convexity, d.convexity, 1e-10), `yield measures ${d.couponRate} ${d.years}y ×${d.freq}`);
  const iv = bulletDuration({ couponRate: d.couponRate, years: d.years, freq: d.freq, ytm: d.ytm });
  ok(near(iv.macaulay, m.macaulay, 1e-12) && near(iv.convexity, m.convexity, 1e-12), 'agrees with core/investments.js duration()');
  ok(near(FI.macaulay(flows(d.couponRate, d.freq, d.years), d.ytm, d.freq), d.macaulay, 1e-11) && near(FI.modified(flows(d.couponRate, d.freq, d.years), d.ytm, d.freq), d.modified, 1e-11), 'macaulay/modified wrappers');
  const P = (s) => FI.priceAtYield(flows(d.couponRate, d.freq, d.years), d.ytm + s, d.freq);
  ok(Math.abs(FI.effectiveDuration(P) - d.modified) < 1e-5 * d.modified, `effective duration ≈ modified duration for an option-free bond (${d.years}y)`);
  ok(Math.abs(FI.effectiveConvexity(P, 1e-3) - d.convexity) / d.convexity < 1e-3, `effective convexity ≈ convexity (${d.years}y)`);
  ok(near(FI.dv01(P), m.dv01, 1e-6), `DV01 = modified duration × price × 0.0001 (${d.years}y)`);
  ok(near(FI.effectiveDuration({ price: P, dy: 1e-4 }), FI.effectiveDuration(P), 1e-15), 'effectiveDuration also takes { price, dy }');
}
const zero = X.duration.find((d) => d.couponRate === 0);
ok(near(zero.macaulay, zero.years, 1e-12) && near(FI.macaulay(flows(0, 1, 7), 0.046, 1), 7, 1e-12), 'the Macaulay duration of a zero-coupon bond is its maturity');
const spots = FI.bootstrap(C.par).spots;
for (const c of X.curveMeasures) {
  const m = FI.curveMeasures(flows(c.couponRate, c.freq, c.years), spots);
  ok(near(m.price, c.price, 1e-12) && near(m.macaulay, c.macaulay, 1e-12) && near(m.duration, c.duration, 1e-12) && near(m.convexity, c.convexity, 1e-12), `Fisher–Weil measures ${c.couponRate} ${c.years}y`);
  const P = (s) => FI.priceFromSpots(flows(c.couponRate, c.freq, c.years), FI.shiftCurve(spots, s));
  ok(Math.abs(FI.effectiveDuration(P) - m.duration) < 1e-5 * m.duration, `curve duration = effective duration for a parallel shift (${c.years}y)`);
}
ok(near(FI.curveMeasures(flows(0, 1, 6), spots).macaulay, 6, 1e-12), 'a zero’s Fisher–Weil duration is its maturity');
{
  const flat = Array(10).fill(0.05), f = flows(0.05, 1, 10);
  const a = FI.curveMeasures(f, flat), b = FI.flowMeasures(f, 0.05, 1);
  ok(near(a.duration, b.modified, 1e-12) && near(a.macaulay, b.macaulay, 1e-12) && near(a.convexity, b.convexity, 1e-12), 'on a flat curve the curve measures equal the yield measures');
}
for (const k of X.krd) {
  const f = flows(k.couponRate, k.freq, k.years), r = FI.keyRateDurations(f, spots);
  r.list.forEach((x, i) => ok(near(x.duration, k.krd[i], 1e-7), `key-rate duration ${x.key}y of ${k.couponRate} ${k.years}y`));
  ok(Math.abs(r.total - k.effective) < 1e-6, `key-rate durations add up to the effective duration (${k.years}y)`);
}
ok(FI.keyRateDurations(flows(0, 1, 6), spots).list.filter((x) => Math.abs(x.duration) > 1e-9).map((x) => x.key).join() === '5,7', 'a 6-year zero is exposed only to the 5- and 7-year key rates');
{
  const pd = FI.portfolioDuration([{ value: 60, duration: 2, convexity: 5 }, { value: 40, duration: 7, convexity: 60 }]);
  ok(near(pd.value, 100) && near(pd.duration, 4, 1e-14) && near(pd.convexity, 27, 1e-14), 'portfolio duration and convexity are value-weighted');
  const m = FI.flowMeasures(flows(0.05, 1, 10), 0.06, 1);
  ok(near(FI.priceChange(m, 0.01), m.price * (-m.modified * 0.01 + 0.5 * m.convexity * 1e-4), 1e-12), 'price change from duration and convexity');
}

// ---------------------------------------------------------------- immunisation and dedication
for (const im of X.immunise) {
  const bonds = im.bonds.map(([c, f, y], i) => ({ name: `b${i}`, flows: flows(c, f, y) }));
  const curve = im.curve === 'spots' ? spots : im.curve;
  const r = FI.immunise({ liabilities: im.liabilities, bonds, curve });
  ok(near(r.liability.price, im.pv, 1e-11) && near(r.liability.duration, im.duration, 1e-11) && near(r.liability.convexity, im.convexity, 1e-11), `liability PV, duration, convexity (${im.liabilities.length} payments)`);
  r.holdings.forEach((h, i) => ok(near(h.value, im.values[i], 1e-9) && near(h.units, im.units[i], 1e-9), `immunising holding ${i} (${im.liabilities.length} payments)`));
  ok(near(r.portfolio.convexity, im.pfConvexity, 1e-10), 'portfolio convexity');
  ok(near(r.portfolio.value, r.liability.price, 1e-12) && near(r.portfolio.duration, r.liability.duration, 1e-12), 'immunised: PV and duration equal the liabilities’');
  const holdings = bonds.map((b, i) => ({ flows: b.flows, units: r.holdings[i].units }));
  const sp = r.spots;
  ok(Math.abs(FI.surplus({ liabilities: im.liabilities, holdings, spots: sp })) < 1e-7, 'surplus is zero on the day');
  if (r.redington) for (const s of [-0.02, -0.005, 0.005, 0.02]) ok(FI.surplus({ liabilities: im.liabilities, holdings, spots: sp, shift: s }) >= -1e-7, `Redington: a parallel shift of ${s * 1e4}bp does not create a deficit`);
}
{ // a single liability is immunised by a zero maturing on its date, with nothing to rebalance
  const r = FI.immunise({ liabilities: [{ t: 4, amount: 50_000 }], bonds: [{ flows: flows(0, 1, 4) }, { flows: flows(0.05, 1, 9) }], curve: spots });
  ok(near(r.holdings[0].weight, 1, 1e-12) && Math.abs(r.holdings[1].value) < 1e-8 && near(r.holdings[0].units * 100, 50_000, 1e-10), 'a zero maturing on the liability date immunises it alone');
}
for (const m of X.cashFlowMatch) {
  const r = FI.cashFlowMatch({ liabilities: m.liabilities, bonds: m.bonds, carry: m.carry });
  r.holdings.forEach((h, i) => ok(near(h.units, m.units[i], 1e-10), `cash-flow match units ${h.bond.name} (carry ${m.carry})`));
  ok(near(r.cost, m.cost, 1e-10), `cash-flow match cost (carry ${m.carry})`);
  ok(m.liabilities.every((l) => Math.abs(r.schedule.find((s) => s.t === l.t).balance) < 1e-6 || r.schedule.find((s) => s.t === l.t).balance > 0), 'every liability is met');
  ok(Math.abs(r.schedule.at(-1).balance) < 1e-6, 'nothing is left after the last liability');
}
{
  let threw = false; try { FI.cashFlowMatch({ liabilities: [{ t: 3, amount: 100 }], bonds: [{ name: 'x', years: 2, couponRate: 0.04, price: 100 }] }); } catch { threw = true; }
  ok(threw, 'cash-flow matching needs a bond maturing on each liability date');
  // with two bonds on a date it picks the higher yield
  const r = FI.cashFlowMatch({ liabilities: [{ t: 2, amount: 1000 }], bonds: [{ name: 'rich', years: 2, couponRate: 0.04, price: 101 }, { name: 'cheap', years: 2, couponRate: 0.04, price: 99 }] });
  ok(r.holdings[0].bond.name === 'cheap', 'cash-flow matching picks the highest-yielding bond on a date');
}

// ---------------------------------------------------------------- floating-rate notes
for (const f of X.frn) {
  const spec = { quotedMargin: f.quotedMargin, discountMargin: f.discountMargin, benchmark: f.benchmark, years: f.years, freq: f.freq };
  ok(near(FI.frnPrice(spec), f.price, 1e-12), `FRN price QM ${f.quotedMargin} DM ${f.discountMargin}`);
  ok(near(FI.discountMargin({ ...spec, price: f.price }), f.discountMargin, 1e-10), `discount margin solved back (${f.discountMargin})`);
  const d = FI.frnDurations(spec);
  ok(near(d.spread, f.spreadDuration, 1e-7) && near(d.rate, f.rateDuration, 1e-7), `FRN rate and spread durations (${f.years}y)`);
  if (f.quotedMargin === f.discountMargin && !Array.isArray(f.benchmark)) ok(near(f.price, 100, 1e-12), 'an FRN with DM = QM is priced at par on a reset date');
  ok(d.rate > 0 && d.rate < 1.1 / f.freq && d.spread > d.rate, 'rate duration is close to the time to the next reset; spread duration is longer');
  if (f.quotedMargin === f.discountMargin) ok(Math.abs(d.rate - (1 / f.freq) / (1 + (f.benchmark + f.discountMargin) / f.freq)) < 1e-6, 'at par the rate duration is the modified duration of one period');
}

// ---------------------------------------------------------------- inflation-linked bonds
for (const l of X.linker) {
  const ratios = FI.projectIndexRatios({ start: l.start, inflation: l.inflation, years: l.years });
  ratios.forEach((r, i) => ok(near(r, l.ratios[i], 1e-13), `index ratio ${i + 1} (${JSON.stringify(l.inflation)})`));
  const fl = FI.linkerFlows({ realCoupon: l.realCoupon, ratios, floor: l.floor });
  fl.forEach((x, i) => ok(near(x.coupon, l.coupons[i], 1e-12), `linker coupon ${i + 1}`));
  ok(near(fl.at(-1).principal, l.principal, 1e-12), `linker principal (floor ${l.floor}, inflation ${JSON.stringify(l.inflation)})`);
}
const defl = X.linker.filter((l) => l.inflation === -0.02);
ok(defl.find((l) => l.floor).principal === 100 && defl.find((l) => !l.floor).principal < 100, 'deflation floor: principal is repaid at no less than face');
for (const p of X.linkerPrice) {
  const r = FI.linkerPrice({ realCoupon: p.realCoupon, realYield: p.realYield, years: p.years, ratio: p.ratio });
  ok(near(r.real, p.real, 1e-12) && near(r.nominal, p.nominal, 1e-12), `linker price real yield ${p.realYield}`);
}
for (const b of X.breakeven) {
  const r = FI.breakevenInflation(b.n, b.r);
  ok(near(r.exact, b.exact, 1e-14) && near(r.approx, b.approx, 1e-14), `breakeven inflation ${b.n} vs ${b.r}`);
}
ok(near(FI.indexRatio(329.4, 300), 1.098, 1e-14), 'index ratio');

// ---------------------------------------------------------------- credit
const K = X.credit;
{
  const m = FI.marginalPD(K.cumulative), h = FI.hazardFromCumulative(K.cumulative);
  m.unconditional.forEach((x, i) => ok(near(x, K.unconditional[i], 1e-14), `unconditional marginal PD ${i + 1}`));
  m.conditional.forEach((x, i) => ok(near(x, K.conditional[i], 1e-13), `conditional marginal PD ${i + 1}`));
  h.piecewise.forEach((x, i) => ok(near(x, K.piecewise[i], 1e-13), `piecewise hazard ${i + 1}`));
  h.average.forEach((x, i) => ok(near(x, K.average[i], 1e-13), `average hazard ${i + 1}`));
  K.cumulative.forEach((c, i) => ok(near(FI.survival(h.piecewise, i + 1), 1 - c, 1e-13) && near(FI.survival(h.average[i], i + 1), 1 - c, 1e-13), `survival to ${i + 1} = 1 − cumulative PD`));
  for (const s of K.survival) ok(near(FI.survival(0.02, s.t), s.const, 1e-14) && near(FI.survival(h.piecewise, s.t), s.piecewise, 1e-13), `survival at ${s.t} years`);
  ok(near(m.unconditional.reduce((a, b) => a + b, 0), K.cumulative.at(-1), 1e-14), 'marginal PDs add up to the cumulative PD');
}
for (const e of K.el) {
  ok(near(FI.expectedLoss(e), e.el, 1e-14) && near(FI.unexpectedLoss(e), e.ul, 1e-13), `expected and unexpected loss EAD ${e.ead}`);
}
{
  const b = FI.lossBook(K.el.map((e, i) => ({ name: `s${i}`, ...e })));
  ok(near(b.el, K.el.reduce((s, e) => s + e.el, 0), 1e-13) && near(b.elRate, b.el / b.ead, 1e-15), 'loan book EL adds up');
}
for (const s of K.spread) {
  const r = FI.creditSpreadApprox(s.pd, s.lgd, s.r);
  ok(near(r.approx, s.approx, 1e-15) && near(r.exact, s.exact, 1e-14), `credit spread from PD ${s.pd}, LGD ${s.lgd}`);
  // the one-period identity: the exact spread prices the bond at its expected payoff
  ok(near(100 / (1 + s.r + r.exact), 100 * (1 - s.pd * s.lgd) / (1 + s.r), 1e-13), 'exact spread discounts the promise to its expected value');
}
for (const r of X.risky) {
  const f = flows(r.couponRate, r.freq, r.years), got = FI.riskyBondPrice({ flows: f, spots, hazard: r.hazard, recovery: r.recovery });
  ok(near(got.price, r.price, 1e-12) && near(got.riskFree, r.riskFree, 1e-12), `risky bond price ${r.couponRate} ${r.years}y hazard ${r.hazard}`);
  ok(near(FI.zSpread({ flows: f, spots, price: r.price }), r.zSpread, 1e-10), `z-spread ${r.couponRate} ${r.years}y`);
  ok(Math.abs(FI.staticSpread({ flows: f, spots, price: got.riskFree })) < 1e-10, 'z-spread of a risk-free price is zero');
  ok(near(FI.riskyBondPrice({ flows: f, spots, hazard: 0, recovery: r.recovery }).price, got.riskFree, 1e-12), 'with no default risk the risky price is the risk-free price');
  ok(got.price < got.riskFree && FI.riskyBondPrice({ flows: f, spots, hazard: r.hazard, recovery: r.recovery + 0.2 }).price > got.price, 'default lowers the price; more recovery raises it');
}
{
  const M = X.migration;
  FI.migration(M.matrix, 3).forEach((row, i) => row.forEach((v, j) => ok(near(v, M.m3[i][j], 1e-13), `migration³ [${i}][${j}]`)));
  FI.cumulativeDefaults(M.matrix, 10).forEach((row, i) => row.forEach((v, y) => ok(near(v, M.cumulative[i][y], 1e-13), `cumulative default rating ${i} year ${y + 1}`)));
  ok(FI.migration(M.matrix, 5).every((row) => near(row.reduce((a, b) => a + b, 0), 1, 1e-12)), 'migration rows still sum to 1 after five years');
}

// ---------------------------------------------------------------- securitisation
for (const p of X.psa) {
  ok(near(FI.psa({ speed: p.speed, month: p.month, seasoning: p.seasoning }), p.cpr, 1e-15) && near(FI.smm(p.cpr), p.smm, 1e-14), `PSA ${p.speed} month ${p.month} seasoning ${p.seasoning}`);
  ok(near(FI.cprFromSmm(FI.smm(p.cpr)), p.cpr, 1e-13), 'CPR ↔ SMM');
}
for (let m = 1; m <= 30; m++) ok(near(FI.psa({ month: m }), 0.002 * m, 1e-15), `PSA 100 ramps 0.2% a month: month ${m}`);
ok([31, 60, 200, 360].every((m) => near(FI.psa({ month: m }), 0.06, 1e-15)), 'PSA 100 holds 6% after month 30');
ok(near(FI.psa({ speed: 100, month: 1, seasoning: 29 }), 0.06, 1e-15), 'a loan seasoned 29 months is at the 6% plateau in its first pool month');
for (const p of X.passThrough) {
  const r = FI.passThrough({ balance: p.balance, wac: p.wac, netCoupon: p.netCoupon, months: p.months, psa: p.psa, cpr: p.cpr, seasoning: p.seasoning });
  const tag = `${p.cpr != null ? `CPR ${p.cpr}` : `PSA ${p.psa}`} ${p.months}m`;
  for (const [m, row] of Object.entries(p.rows)) {
    const g = r.rows[+m - 1];
    ok(near(g.begin, row.begin, 1e-9) && near(g.payment, row.payment, 1e-9) && near(g.scheduled, row.scheduled, 1e-9) && near(g.prepaid, row.prepaid, 1e-9) && near(g.interest, row.interest, 1e-9), `pass-through month ${m} (${tag})`);
  }
  ok(near(r.wal, p.wal, 1e-10), `WAL (${tag})`);
  ok(near(r.totalPrincipal, p.balance, 1e-9) && near(p.totalPrincipal, p.balance, 1e-9), `principal adds up to the balance (${tag})`);
  ok(near(r.totalInterest, p.totalInterest, 1e-9), `interest to investors (${tag})`);
  ok(Math.abs(r.rows.at(-1).end) < 1e-6 * p.balance, `the pool is repaid by the last month (${tag})`);
  ok(r.rows.every((x) => near(x.interest + x.servicing, x.begin * p.wac / 12, 1e-12)), `investors’ interest + servicing = WAC interest (${tag})`);
  if (p.tranches) {
    const tr = FI.sequentialTranches(r.rows, p.tranches.map(({ name, size }) => ({ name, size, coupon: p.netCoupon })));
    tr.forEach((t, i) => ok(near(t.wal, p.tranches[i].wal, 1e-10) && t.first === p.tranches[i].first && t.last === p.tranches[i].last, `sequential tranche ${t.name} WAL and window (${tag})`));
    ok(tr.every((t) => near(t.paid, t.size, 1e-9)), `each tranche is repaid in full (${tag})`);
    ok(r.rows.every((row, m) => near(tr.reduce((s, t) => s + t.principal[m], 0), row.principal, 1e-9)), `tranche principal adds up to the pool’s each month (${tag})`);
    ok(tr[0].wal < r.wal && tr[2].wal > r.wal, `A is shorter and C longer than the pool (${tag})`);
  }
}
{
  const fast = X.passThrough.find((p) => p.psa === 300), base = X.passThrough.find((p) => p.psa === 100 && p.balance === 120e6), slow = X.passThrough.find((p) => p.psa === 50);
  ok(fast.wal < base.wal && base.wal < slow.wal, 'faster prepayment shortens the WAL (contraction); slower lengthens it (extension)');
  let threw = false; try { FI.sequentialTranches(FI.passThrough({ balance: 100, wac: 0.06, netCoupon: 0.055, months: 12 }).rows, [{ name: 'A', size: 60 }]); } catch { threw = true; }
  ok(threw, 'tranches must add up to the pool balance');
  const z = FI.passThrough({ balance: 1e6, wac: 0.06, netCoupon: 0.055, months: 360, psa: 0 });
  ok(near(z.rows[0].payment, 1e6 * 0.005 / (1 - 1.005 ** -360), 1e-10) && z.rows.every((r) => Math.abs(r.prepaid) < 1e-12), 'with no prepayment the pool is a level-payment mortgage');
}
{
  const W = X.waterfall;
  for (const c of W.cases) {
    const r = FI.waterfall(c.loss, W.tranches);
    r.tranches.forEach((t, i) => ok(near(t.loss, c.losses[i], 1e-12), `waterfall loss ${c.loss}: ${t.name}`));
    ok(near(r.unabsorbed, c.unabsorbed, 1e-12), `unabsorbed loss ${c.loss}`);
    ok(near(r.tranches.reduce((s, t) => s + t.loss, 0) + r.unabsorbed, c.loss, 1e-12), `tranche losses add up to the pool loss (${c.loss})`);
  }
  const r = FI.waterfall(9.6e6, W.tranches);
  ok(r.tranches[2].lossShare === 1 && near(r.tranches[1].loss, 3.6e6, 1e-12) && r.tranches[0].loss === 0, 'a loss larger than the equity tranche wipes it out and reaches the mezzanine');
  ok(near(r.tranches[0].attach, 0.15, 1e-12) && near(r.tranches[1].attach, 0.05, 1e-12) && near(r.tranches[1].detach, 0.15, 1e-12) && r.tranches[2].attach === 0, 'attachment and detachment points');
}

console.log(fail ? `${fail} failed, ${pass} passed` : `${pass}/${pass} fixed-income checks passed`);
process.exit(fail ? 1 : 0);
