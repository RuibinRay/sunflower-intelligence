// f11-m2.test.mjs — F11 module 2 (Private equity, venture capital and private credit): every claim the three lessons
// make about the case holds, the engine does what the lessons say, and the widgets reproduce the lessons' figures at
// their defaults. Run: node tests/f11-m2.test.mjs
import * as C from '../assets/js/data/study/f11/case.js';
import * as AL from '../assets/js/core/alts.js';
import PE from '../assets/js/data/study/f11/private-equity.js';
import VC from '../assets/js/data/study/f11/venture-capital.js';
import PC from '../assets/js/data/study/f11/private-credit.js';
import * as PEX from '../assets/js/data/study/f11/private-equity.ex.js';
import * as VCX from '../assets/js/data/study/f11/venture-capital.ex.js';
import * as PCX from '../assets/js/data/study/f11/private-credit.ex.js';

let pass = 0, fail = 0;
const ok = (cond, what) => { if (cond) pass++; else { fail++; console.error(`✗ ${what}`); } };
const near = (a, b, tol = 1e-6) => Math.abs(a - b) <= tol;
const sum = (a) => a.reduce((s, x) => s + x, 0);
const D = C.DERIVED;
const defaults = (w) => Object.fromEntries(w.inputs.map((i) => [i.id, i.value]));
const run = (w, over = {}) => w.compute({ ...defaults(w), ...over });
const text = (L) => JSON.stringify([L.concept, L.theory, L.application, L.examples, L.mistakes, L.summary]);

// ---------------------------------------------------------------- lesson 1: private equity
const IB = C.IRONBRIDGE, I = D.ironbridge, S = I.dealStats, B = I.bridge, M = I.multiples;
const deal = (n) => IB.deals.find((d) => d.name.startsWith(n));
const realised = IB.deals.filter((d) => d.exit), held = IB.deals.filter((d) => !d.exit);
ok(IB.deals.length === 7 && realised.length === 4 && held.length === 3, 'seven deals: four sold, three held');
const bb19 = C.BENCHMARKS.buyout2019;
ok(near((bb19.irr.q1 - bb19.irr.q3) * 100, 8, 1e-9) && (bb19.irr.q1 - bb19.irr.q3) * 100 > 2 * 3, 'buyout 2019 interquartile spread 8 points, more than twice the 3% a year average outperformance');
ok(sum(IB.deals.map((d) => d.equity0)) === 1865, 'equity invested $1,865m');
ok(near(sum(realised.map((d) => d.equity1)) / sum(realised.map((d) => d.equity0)), 2.52, 0.005), 'sold deals 2.52×');
ok(near(sum(held.map((d) => d.equity1)) / sum(held.map((d) => d.equity0)), 1.46, 0.005), 'held deals 1.46×');
ok(near(S.pooled, sum(IB.deals.map((d) => d.equity1)) / 1865, 1e-9) && near(S.pooled, 2.09, 0.005), 'pooled gross multiple 2.09×');
ok(near(S.lossRatio, (160 + 275) / 1865, 1e-12) && near(S.lossRatio * 100, 23.3, 0.05), 'loss ratio 23.3%: Fenwick and Brackwater');
ok(IB.deals.filter((d) => d.equity1 < d.equity0).map((d) => d.name).join() === 'Fenwick Retail,Brackwater Foods', 'only Fenwick and Brackwater are below cost');
ok(near(sum(S.moics) / 7, 1.87, 0.005) && sum(S.moics) / 7 < S.pooled, 'simple mean 1.87× is below the pooled 2.09×');
ok(near(S.median, 1.93, 0.005) && near(S.sd, 1.24, 0.005), 'median 1.93×, SD 1.24');
const big = [...IB.deals].sort((a, b) => b.equity0 - a.equity0).slice(0, 2).map((d) => d.name);
ok(big.includes('Halden Packaging') && big.includes('Corvane Software'), 'Halden and Corvane were the two largest deals (pooled > mean)');
ok(near(B.total.ebitdaGrowth, 1506, 1e-6) && near(B.total.multiple, 304.5, 1e-6) && near(B.total.deleveraging, 230, 1e-6), 'bridge: 1,506 + 304.5 + 230');
ok(near(B.total.gain, 2040.5, 1e-6) && near(B.total.gain, sum(IB.deals.map((d) => d.equity1)) - 1865, 1e-6), 'bridge gain $2,040.5m = value − cost');
ok(near(B.total.ebitdaGrowth / B.total.gain * 100, 73.8, 0.05), 'EBITDA growth is 73.8% of the gain');
ok(deal('Pellow').netDebt1 - deal('Pellow').netDebt0 === 175, 'Pellow’s net debt rose by $175m (buy-and-build)');
const corv = B.rows.find((r) => r.name.startsWith('Corvane'));
ok(near(corv.multiple, (17 - 15) * 78, 1e-9) && near(corv.ebitdaGrowth, (78 - 40) * 15, 1e-9), 'Corvane: multiple 156, EBITDA growth 570 (k2)');
ok(near(M.tvpi, 1.66, 0.005) && near(M.dpi, 1.32, 0.005) && near(M.rvpi, 0.34, 0.005), 'Northfield TVPI 1.66, DPI 1.32, RVPI 0.34');
ok(near(I.irr * 100, 11.40, 0.005), 'net IRR 11.40%');
const bb = C.BENCHMARKS.buyout2019;
ok(I.irr > bb.irr.median && I.irr < bb.irr.q1 && M.tvpi > bb.tvpi.median && M.tvpi < bb.tvpi.q1, 'Ironbridge IV is second quartile on IRR and TVPI');
ok(near(M.nav, 14.69, 0.005) && IB.secondaryBid === 0.9 && near(I.secondaryPrice, 0.9 * M.nav, 1e-9), 'NAV $14.69m, bid 90%, price $13.22m');
ok(near(I.secondaryPrice, 13.22, 0.005) && near(M.nav - I.secondaryPrice, 1.47, 0.005), 'discount $1.47m');
const bIrr = (n) => (1 / 0.9) ** (1 / n) - 1;
ok(near(bIrr(2) * 100, 5.4, 0.05) && near(bIrr(3) * 100, 3.6, 0.05), 'buyer earns 5.4% over 2 years, 3.6% over 3, if NAV is realised');
const NB = D.northfield.byClass.buyouts, after = (NB.value - M.nav) / (C.NORTHFIELD.total - (M.nav - I.secondaryPrice));
ok(near(after * 100, 16.9, 0.05) && after > 0.15, 'after the sale buyouts would still be 16.9%, above the 15% policy');
ok(/\bhold/i.test(JSON.stringify(PE.examples.find((e) => e.level === 'applied'))) && /decides to hold/.test(JSON.stringify(PE.application)), 'PE applied example and the case recommend holding');
// widgets
const pm = run(PEX.widgets['pe-marks']);
ok(pm.headline.value === '2.09×' && /23\.3%/.test(pm.rows.find((r) => /Loss ratio/.test(r[0]))[1]), 'pe-marks default: 2.09×, 23.3%');
ok(near(pm.chart.series[0].values[0], 3.13, 0.005) && pm.chart.series[0].values.length === 7, 'pe-marks chart: Halden 3.13×');
const pmLow = run(PEX.widgets['pe-marks'], { dE: -30, dM: -3 });
ok(/worth nothing/.test(pmLow.note) && !/NaN/.test(JSON.stringify(pmLow)), 'pe-marks stress wipes out a held company without NaN');
const heldEbitda = sum(held.map((d) => d.ebitda1));
const pm1 = run(PEX.widgets['pe-marks'], { dM: -1 });
ok(near(parseFloat(pm.rows[1][1].replace(/[$,]/g, '')) - parseFloat(pm1.rows[1][1].replace(/[$,]/g, '')), heldEbitda, 0.11), 'one turn off the held multiples costs their combined EBITDA');
const ps = run(PEX.widgets['pe-secondary']);
ok(ps.headline.value === '5.4%' && /\$13\.22m/.test(ps.rows[0][1]), 'pe-secondary default: 5.4% on $13.22m');

// ---------------------------------------------------------------- lesson 2: venture capital
const BB = C.BREWBOX, Bd = D.brewbox, R = Bd.cap.rounds, fin = Bd.cap.final;
ok(near(R[0].price, 0.5) && near(R[1].price, 1.0) && near(R[2].price, 1.1), 'round prices $0.50, $1.00, $1.10: each above the last');
ok(near(R[2].postMoney, 44) && near(R[2].shares, 40) && near(R[2].newShares, 10), 'Series A: 10m new shares, 40m in all, $44m post-money');
ok(near(33 / 27, AL.capTable({ holders: [{ name: 'Founders', shares: 10 }], rounds: BB.rounds.map((r, i) => (i === 2 ? { ...r, poolTopUp: 0 } : r)) }).rounds[2].price, 1e-9), 'without the top-up the price would be 33 ÷ 27 = $1.22');
ok(near(Bd.foundersOwn, 0.25) && near(10 / 36, 0.2778, 1e-4), 'founders 25.0% with the top-up, 27.8% without');
ok(near(33 - 3 * 1.1, 29.7, 1e-9), 'effective pre-money $29.7m');
ok(near(Bd.larkspurInvested, 7.25) && near(Bd.larkspurShares, 4.5 + 3 + 2 / 1.1) && near(Bd.larkspurOwn * 100, 23.3, 0.05), 'Larkspur IV: $7.25m for 9.32m shares, 23.3%');
ok(Bd.prefStack === 24 && Bd.common === 14, 'preference stack $24m; 14m common shares');
const wf = (v) => AL.exitWaterfall({ exitValue: v, classes: Bd.classes, common: Bd.common });
const conv = (v) => wf(v).classes.map((c) => c.converts);
ok(!conv(30.9)[2] && conv(31.1)[2], 'Seed converts just above $31m');
ok(!conv(40.9)[1] && conv(41.1)[1], 'Seed II converts just above $41m');
ok(!conv(43.9)[0] && conv(44.1)[0], 'Series A converts just above $44m, its post-money');
ok(wf(23.9).common === 0 && wf(24.5).common > 0 && wf(20).common === 0, 'common gets nothing below $24m');
const w40 = wf(40);
ok(near(w40.commonPerShare, 0.95) && near(w40.classes[2].payout, 5.7) && near(w40.common, 13.3), '$40m: common $0.95 a share, Seed $5.70m, common $13.30m');
ok(near(w40.classes[0].payout, 11) && near(w40.classes[1].payout, 10), '$40m: Series A and Seed II take their preferences');
const lk40 = 4.5 * 0.95 + 3 + 2;
ok(near(lk40, 9.275, 1e-9) && lk40 > Bd.larkspurInvested, 'Larkspur IV gets $9.28m at $40m, more than it put in');
const w20 = wf(20);
ok(near(w20.classes[1].payout, 9 * 10 / 13, 1e-9) && near(w20.classes[2].payout, 9 * 3 / 13, 1e-9), '$20m: Seed II and Seed share $9m pro rata to preferences (k3)');
ok(near(wf(60).commonPerShare, 1.5) && wf(60).classes.every((c) => c.converts), '$60m: all convert at $1.50');
ok(near(Bd.f10Value, 27.55, 1e-9) && near(33 / 27.55 - 1, 0.198, 0.001), 'pre-money is 20% above F10’s $27.55m');
ok([11, 15, 24, 30, 43.9].every((v) => near(wf(v).classes[0].payout, 11, 1e-9)) && near(wf(BB.ifFails).classes[0].payout, BB.ifFails, 1e-9) && BB.ifFails === 1 && near(1 - BB.survival, 0.55, 1e-12), 'Series A takes exactly $11m in any sale from $11m to $44m, and only the $1m in F10’s 55% failure case');
const vm = AL.vcMethod({ exitYear: 5, exitMetric: 30, exitMultiple: 4, targetReturn: 0.5, investment: 6, retention: 0.75 });
ok(near(vm.postMoney, 15.80, 0.005) && near(vm.ownership * 100, 38.0, 0.05) && near(vm.ownershipToday * 100, 50.6, 0.05), 'Tansy Health: post $15.80m, 38.0% at exit, 50.6% today');
const PL = D.larkspur.power;
ok(PL.cost === 314 && PL.total === 922 && near(PL.multiple, 2.94, 0.005), 'Larkspur III: $922m on $314m, 2.94×');
ok(PL.rows[0].name === 'Quillfeather' && PL.rows[1].name === 'Sablewood' && near(PL.topShare * 100, 73.8, 0.05), 'top two are 73.8% of the value');
ok(near((922 - 680) / (314 - 40), 0.88, 0.005), 'the other twenty: 0.88×');
ok(near(PL.belowCost * 22, 13) && D.larkspur.failed === 10 && near(PL.zeroOrNear * 22, 7), '13 below cost, 10 failed, 7 near zero');
ok(C.LARKSPUR.companies.filter((c) => c.value > 5 * c.cost).length === 2, 'two companies above 5× cost');
const heldLk = C.LARKSPUR.companies.filter((c) => c.status === 'held');
ok(near(260 / sum(heldLk.map((c) => c.value)) * 100, 65.5, 0.05), 'Sablewood is 65.5% of the unrealised value');
const vb = C.BENCHMARKS.venture2018;
ok(D.larkspur.multiples.tvpi > vb.tvpi.q1 && D.larkspur.irr > vb.irr.median && D.larkspur.irr < vb.irr.q1, 'Larkspur III: top-quartile TVPI, second-quartile IRR');
ok(near(vb.irr.q1 - vb.irr.q3, 0.135, 1e-12) && near(bb.irr.q1 - bb.irr.q3, 0.08, 1e-12), 'IRR spreads 13.5 (venture) and 8.0 points (buyout)');
// widgets
const ve = run(VCX.widgets['vc-exit']);
ok(/\$9\.28m on \$7\.25m/.test(ve.headline.value) && ve.chart.series.length === 3, 'vc-exit default: Larkspur IV $9.28m on $7.25m');
const vr = run(VCX.widgets['vc-round']);
ok(vr.headline.value === '$1.10' && /\$44\.0m/.test(vr.rows[0][1]) && /25\.0%/.test(vr.rows[3][1]), 'vc-round default: $1.10, $44.0m, founders 25.0%');
ok(/down round/.test(run(VCX.widgets['vc-round'], { pre: 25 }).rows[5][1]), 'vc-round flags a down round below $1.00');
ok(VCX.widgets['vc-power'].series[0].values.length === 22, 'vc-power chart has 22 companies');

// ---------------------------------------------------------------- lesson 3: private credit
const T = C.TERN, Td = D.tern, ly = Td.loan, lev = Td.levered, un = Td.unlevered;
const pcCls = C.NORTHFIELD.classes.find((c) => c.id === 'privateCredit');
ok(near(pcCls.actual * 2400, 156) && near(pcCls.policy * 2400, 168) && pcCls.unfunded === 95, 'private credit $156m against a $168m policy; $95m unfunded');
ok(near(ly.coupon, 0.096, 1e-12) && C.SHORT_RATE > T.loan.floor, 'coupon 9.60%; the floor does not bind at 3.85%');
ok(near(ly.yield * 100, 10.38, 0.005) && near(ly.effective * 100, 10.80, 0.005) && near(ly.approx * 100, 10.27, 0.005), 'yield 10.38%, effective 10.80%, approximation 10.27%');
ok(ly.approx < ly.yield, 'the approximation understates the yield');
ok(near(ly.spreadOverBase * 100, 6.53, 0.005), '6.53% over the base rate');
const noFl = AL.loanYield({ ...T.loan, base: 0.005, floor: 0 });
ok(near(Td.floorBinds.coupon, 0.0675, 1e-12) && near(noFl.coupon, 0.0625, 1e-12), 'at a 0.5% base the floor gives 6.75% not 6.25%');
ok(near(Td.floorBinds.yield * 100, 7.50, 0.005) && near(noFl.yield * 100, 6.99, 0.005), 'and a yield of 7.50% not 6.99%');
ok(near(Td.expectedLoss, 0.01225, 1e-12) && near(lev.asset * 100, 9.57, 0.005), 'EL 1.225%; loans return 9.57%');
const el33 = AL.expectedLoss({ pd: T.pd, recovery: 0.33 });
ok(near(el33, 0.02345, 1e-12) && el33 / Td.expectedLoss > 1.9 && el33 / Td.expectedLoss < 2, 'EL at 33% recovery 2.345%: nearly twice');
ok(near(Td.costOfLeverage, 0.061, 1e-12) && near(lev.levered * 100, 13.04, 0.005), 'cost of leverage 6.10%; 13.04% before fees');
ok(near(lev.mgmt, 0.025, 1e-12) && near(lev.preIncentive * 100, 10.24, 0.005) && lev.preIncentive > 0.06 / 0.9, 'fees 2.50% of equity; 10.24% is past the catch-up');
ok(near(lev.incentive, 0.1 * lev.preIncentive, 1e-12) && near(lev.net * 100, 9.22, 0.005), 'incentive 10% of the whole; net 9.22%');
ok(near(un.net * 100, 7.22, 0.005) && near(Td.leverageAdds * 100, 2.00, 0.005), 'unlevered 7.22%; leverage adds 2.00 points');
ok(near(lev.feeLoad * 100, 3.82, 0.005) && near(un.feeLoad * 100, 2.35, 0.005), 'fee load 3.82 against 2.35 points');
const lev33 = AL.creditFundReturn({ assetYield: ly.effective, loss: el33, leverage: 1, costOfLeverage: Td.costOfLeverage, fees: T.fund.fees, expenses: T.fund.expenses });
const un33 = AL.creditFundReturn({ assetYield: ly.effective, loss: el33, leverage: 0, costOfLeverage: 0, fees: T.fund.fees, expenses: T.fund.expenses });
ok(near(lev33.net * 100, 7.20, 0.005) && near((lev.net - lev33.net) * 100, 2.02, 0.005), 'at 33% recovery: 7.20%, down 2.02 points');
ok(near(un33.net * 100, 6.21, 0.005) && near((un.net - un33.net) * 100, 1.01, 0.005), 'unlevered at 33%: 6.21%, down 1.01');
ok((lev.net - lev33.net) / (un.net - un33.net) > 1.9, 'the levered fund loses about twice as much');
ok(near(1 - 5 / 6.25, 0.2, 1e-12) && /6\.25/.test(T.loan.covenant), 'EBITDA can fall 20% before the 6.25× covenant');
ok(T.portfolio.sponsorBacked === 1 && T.portfolio.loans === 46, '46 loans, all sponsor-backed');
// widgets
const py = run(PCX.widgets['pc-yield']);
ok(py.headline.value === '10.80%' && /9\.60%/.test(py.rows[0][1]), 'pc-yield default: 10.80% on a 9.60% coupon');
ok(/floor binds/.test(run(PCX.widgets['pc-yield'], { base: 0.5 }).rows[0][1]), 'pc-yield: the floor binds at 0.5%');
const pf = run(PCX.widgets['pc-fund']);
ok(pf.headline.value === '9.22% a year' && /7\.22%/.test(pf.rows[5][1]), 'pc-fund default: 9.22%, 7.22% unlevered');
ok(/7\.20%/.test(run(PCX.widgets['pc-fund'], { rec: 35 }).headline.value) === false && near(parseFloat(run(PCX.widgets['pc-fund'], { rec: 35 }).headline.value), 7.4, 0.2), 'pc-fund at 35% recovery is near the 33% stress');

// ---------------------------------------------------------------- every exercise's answer agrees with its check
for (const [name, X] of [['pe', PEX], ['vc', VCX], ['pc', PCX]])
  for (const it of [...X.guided, ...X.independent, ...X.check])
    for (const x of it.type === 'steps' ? it.steps : [it]) {
      if (x.check) ok(Math.abs(x.check() - x.answer) <= (x.tol ?? 0.005), `${name} ${x.id}: answer agrees with check`);
      for (const w of x.wrong || []) ok(Math.abs(w.value - x.answer) > (x.tol ?? 0.005), `${name} ${x.id}: wrong value ${w.value} is outside the tolerance`);
      if (x.type === 'mc') ok(x.options[x.answer].length < Math.max(...x.options.map((o) => o.length)), `${name} ${x.id}: the key is not the longest option`);
    }
// lesson-level rules
for (const L of [PE, VC, PC]) {
  ok(L.status === 'reviewed' && L.references.every((r) => ['2026-12-18', '2026-12-19'].includes(r.checked)), `${L.slug}: reviewed, every reference opened`);
  ok(L.examples.every((e) => e.fictional), `${L.slug}: examples labelled fictional`);
  ok(!/CALDER|Calder Ridge|Fund III/.test(text(L)), `${L.slug}: no project (Calder Ridge) material`);
}
ok(/fictional/.test(PE.concept[0].case ?? JSON.stringify(PE.concept)) && /fictional/.test(VC.concept[0].case) && /fictional/.test(PC.concept[0].case), 'each lesson says its case is fictional');

console.log(fail ? `${fail} failed, ${pass} passed` : `${pass}/${pass} F11 module 2 checks passed`);
process.exit(fail ? 1 : 0);
