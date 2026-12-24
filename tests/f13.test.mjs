// f13.test.mjs — F13 Financial Markets, Institutions and Ethics's case: identities with earlier courses hold, the figures
// the lessons quote come from core/institutions.js (not typed), the simulated data gives its published results, and the
// project's data stays apart. Lesson sections are appended below the marker at the end (one section per lesson).
// Run: node tests/f13.test.mjs
import { readFileSync } from 'node:fs';
import * as C from '../assets/js/data/study/f13/case.js';
import * as N from '../assets/js/core/institutions.js';
import * as DATA from '../assets/js/data/study/f13/data.js';
import { fxForward } from '../assets/js/core/derivatives.js';

let pass = 0, fail = 0;
const ok = (cond, what) => { if (cond) pass++; else { fail++; console.error(`✗ ${what}`); } };
const D = C.DERIVED, P = C.PROJECT_DERIVED;
const fix = (x, d = 0) => x.toFixed(d).replace(/^-(0(?:\.0+)?)$/, '$1');
const pct = (x, d = 1) => fix(x * 100, d);
/** Printed figures, compared as strings. */
const shows = (what, got, want) => { const g = [].concat(got).join(' '), w = [].concat(want).join(' '); ok(g === w, `${what}: ${g} (expected ${w})`); };

for (const [what, holds] of C.IDENTITIES) ok(holds === true, `identity: ${what}`);
const leaves = (o, path = '') => Object.entries(o).flatMap(([k, v]) => (typeof v === 'number' ? [[path + k, v]] : v && typeof v === 'object' ? leaves(v, `${path}${k}.`) : []));
for (const [path, v] of [...leaves(D), ...leaves(P)]) if (!Number.isFinite(v)) ok(false, `${path} is ${v}`);

// ---------------------------------------------------------------- data (SIMULATED): the seeds' published results
const source = readFileSync(new URL('../assets/js/data/study/f13/data.js', import.meta.url), 'utf8');
ok(source.includes('EVERYTHING HERE IS SIMULATED') && source.includes('SEEDS WERE SEARCHED') && DATA.SEARCHED.join() === 'harbourline,pools,accounts,sanderling', 'data.js says it is simulated and which seeds were searched');
ok(Object.values(C.DATA_NOTES).every((t) => t.startsWith('Simulated data')), 'every dataset has its disclosure');
ok(DATA.HARBOURLINE_DAYS.length === 141 && DATA.HARBOURLINE_DAYS[0][0] === '2030-10-28' && DATA.HARBOURLINE_DAYS.at(-1)[0] === '2031-05-20', 'Harbourline: 141 days, 28 Oct 2030 – 20 May 2031');
const row = (s) => s.windows.map((x) => `${pct(x.car, 2)}/${fix(x.t, 2)}`);
shows('Harbourline, stock − market', row(D.news.studies.adjusted), ['3.15/2.86', '2.47/1.59', '2.54/0.73', '1.92/0.55', '7.61/1.51']);
shows('Harbourline, market model', row(D.news.studies.market), ['3.18/2.89', '2.64/1.69', '4.10/1.18', '3.16/0.91', '10.45/2.07']);
shows('market model alpha, beta, sd; adjusted sd', [pct(D.news.studies.market.alpha, 2), fix(D.news.studies.market.beta, 2), pct(D.news.studies.market.sd, 2), pct(D.news.studies.adjusted.sd, 2)], ['-0.11', '0.87', '1.10', '1.10']);
shows('pools, independent sd', D.pools.independent.map((x) => fix(x.sd)), ['1344', '644', '287', '117']); shows('pools, shared sd', D.pools.shared.map((x) => fix(x.sd)), ['1378', '978', '763', '730']);
shows('one policy with random loss sizes', fix(C.POOL_SD_ONE), '6218');
shows('disposition effect', [D.accounts.realisedGains, D.accounts.gains, D.accounts.realisedLosses, D.accounts.losses, fix(D.accounts.pgr, 3), fix(D.accounts.plr, 3), fix(D.accounts.ratio, 2)], ['720', '4778', '455', '4646', '0.151', '0.098', '1.54']);
shows('turnover fifths, gross', D.accounts.fifths.map((x) => pct(x.gross, 2)), ['6.32', '6.00', '5.85', '5.98', '5.86']); shows('turnover fifths, net', D.accounts.fifths.map((x) => pct(x.net, 2)), ['6.09', '5.54', '5.05', '4.72', '3.05']);
shows('turnover, lowest and highest fifth', [fix(D.accounts.fifths[0].turnover, 2), fix(D.accounts.fifths[4].turnover, 2)], ['0.19', '2.35']);
shows('funds without skill', [DATA.FUND_LUCK.yearsBeaten.join(), pct(D.luck.stayedTop, 0)], ['4,22,85,195,250,222,145,59,13,5,0', '22']);

// ---------------------------------------------------------------- banks and rules
const b = D.bank, k = D.capital;
shows('Coastline income', [fix(b.income.nii, 1), fix(b.income.netIncome, 1), pct(b.income.nim, 2), pct(b.assetYield, 2), pct(b.income.roa, 2), pct(b.income.roe), fix(b.income.multiplier, 1), pct(b.income.efficiency)], ['43.6', '11.7', '3.32', '5.25', '0.85', '11.5', '13.5', '65.7']);
shows('uninsured share', pct(b.uninsuredShare), '33.1');
shows('capital', [k.rwa.total, k.cet1, pct(k.cet1Ratio, 2), pct(k.totalRatio, 2), pct(k.leverage, 2), k.marked, pct(k.markedRatio, 2)], ['960', '108', '11.25', '14.17', '7.71', '73.5', '7.66']);
shows('room above 7%', [fix(k.headroom.capital, 1), fix(k.headroom.preTaxLoss, 1), pct(k.headroomShareOfLoans)], ['40.8', '54.4', '5.9']); shows('capital for a new loan', [k.newBusinessLoan, k.newMortgage], ['1.05', '0.525']);
shows('liquidity self-test', [fix(D.liquidity.hqla, 1), fix(D.liquidity.outflow, 1), fix(D.liquidity.net, 1), pct(D.liquidity.ratio, 0), pct(D.liquidity.coversUninsured, 0)], ['305.3', '173.5', '161.5', '189', '77']);
shows('the week with the loan', D.episode.withLoan.rows.map((r) => r.reserves), [57, 83, 65, 59, 64]); shows('and without', D.episode.without.rows.map((r) => r.reserves), [57, 23, 5, -1, 4]);
shows('the episode', [D.episode.withLoan.net, pct(D.episode.shareOfUninsured), pct(D.episode.shareOfDeposits), D.episode.loanCost], ['74', '18.6', '6.1', '237500']);
shows('what-if table', D.run.table.flatMap((r) => r.at.map((x) => fix(x.markedEquity))), [71, 71, 71, 71, 47, -1]);
shows('breaking points', [pct(D.run.breakingDiscount), ...D.run.breakingRun.map((x) => fix(x))], ['49.7', '539', '397']); shows('the window', [fix(D.run.windowCapacity, 1), fix(D.run.windowWithReserves, 1), fix(D.run.windowCover, 1)], ['879.6', '957.6', '2.4']);
shows('risk shifting', D.regulation.shifting.flatMap((x) => [fix(x.ownersSafe, 2), fix(x.ownersRisky, 2)]).concat(fix(D.regulation.shifting[0].fundLoss, 2), fix(D.regulation.shifting[0].threshold, 2)), ['5.10', '7.55', '20.40', '18.40', '4.45', '9.80']);
shows('Gull Rock', [pct(D.regulation.gullRock.dividend), fix(D.regulation.gullRock.uninsuredLoss, 1), fix(D.regulation.gullRock.fundLoss, 1)], ['89.3', '19.3', '40.7']); shows('capital cost, basis points; benefit', [fix(D.regulation.capitalCost * 1e4, 2), pct(D.regulation.benefit, 2)], ['7.25', '0.24']);

// ---------------------------------------------------------------- policy and insurance
const p = D.policy;
shows('Taylor rule', [p.taylor.case, p.taylor.original, p.taylor.low, p.taylor.downturn].map((x) => fix(x, 2)), ['4.60', '5.60', '4.10', '2.95']);
shows('bills, floor trade', [...p.bills.map((x) => fix(x, 2)), fix(p.floorTrade)], ['956.94', '954.65', '952.38', '97']); shows('real rate (1.725% sits on a rounding edge: print three decimals)', [pct(p.real.approx, 3), pct(p.real.exact, 2), pct(p.realExpected.exact, 2)], ['1.725', '1.68', '2.17']);
shows('a one-point rise', [p.rateRise.assets, p.rateRise.liabilities, fix(p.rateRise.change, 1), pct(p.rateRise.shareOfNii), pct(p.leverageAfterQe, 2)], ['388', '538', '-1.5', '3.4', '7.45']);
const ins = D.insurance;
shows('premium', [fix(ins.one.expected), fix(ins.one.sdOne), fix(ins.premium), ...Object.values(ins.premiumParts).map((x) => fix(x))], [975, 5544, 1500, 975, 465, 60]);
shows('pooling', ins.pools.map((x) => `${fix(x.sd)}/${fix(x.capital)}`), ['554/1428', '277/714', '111/286', '55/143']); shows('correlated, 10,000 policies', fix(ins.correlated[3].sd), '557');
shows('Breakwater', [pct(ins.years[2029].combined, 0), fix(ins.years[2029].underwriting, 2), pct(ins.years[2030].combined, 0), fix(ins.years[2030].underwriting, 2), fix(ins.years[2030].result, 2)], ['96', '1.92', '111', '-5.28', '-1.68']);
shows('the claim', [ins.claim.required, ins.claim.scale, ins.claim.payment, ins.claim.borne, ins.claimIfInsuredToValue.borne], [60000, 0.75, 11300, 7100, 2500]);
ok(C.CLAIM.order.length === 3 && /Other policies subtract the deductible first/.test(C.CLAIM.orderText) && /time of the loss/.test(C.CLAIM.valueBasis), 'the claim states its order as a term of the policy, and when value is measured');
shows('selection and prevention', [ins.selection[0.25].rounds[0].price, ins.selection[0.25].price, ins.selection[0.1].price, fix(1 / ins.selectionBreak, 1), ins.prevention[0].saved, ins.prevention[0].ownerSaves, ins.prevention[1].ownerSaves, fix(ins.prevention[0].breakDeductible)], [875, 2000, 650, '6.0', 487.5, 37.5, 75, 4000]);

// ---------------------------------------------------------------- markets
const m = D.book;
shows('walking the book', [fix(m.large.average, 4), fix(m.large.effectiveSpread * 100, 2), fix(m.large.cost, 2), fix(m.small.cost, 2), fix(m.sell.average, 4), fix(m.sell.effectiveSpread * 100, 1), fix(m.sell.cost, 2)], ['58.2847', '8.93', '67.00', '4.00', '58.1920', '9.6', '72.00']);
shows('spread parts, limit order, clearing', [fix(m.parts.impact * 100, 2), fix(m.parts.realised * 100, 2), m.limit.filled, m.limit.unfilled, m.netting.gross, m.netting.bilateral, m.netting.multilateral, pct(m.netting.cut, 0), m.waterfall.rows.map((r) => r.used).join('+')], ['4.00', '4.93', 1000, 500, 510, 70, 25, 95, '22+5+3+4']);
shows('the news', [fix(D.news.move, 2), pct(D.news.predicted, 2), fix(D.news.ifNot, 2), fix(D.news.day0.price, 2), pct(D.news.day0.abnormal, 2), fix(D.news.day0.dollars, 2)], ['1.80', '3.09', '-1.20', '59.73', '3.15', '1.83']);
shows('luck', [fix(D.luck.funds.expected, 2), pct(D.luck.funds.atLeastOne, 0), pct(D.luck.rules.atLeastOne, 0)], ['0.98', '62', '64']);

// ---------------------------------------------------------------- behaviour and crises
const q = D.prospect;
shows('prospect theory', [fix(q.gain, 1), fix(q.loss, 1), fix(q.winNeeded), fix(q.winNeededWeighted), fix(q.certainGain), fix(q.certainLoss), pct(q.weights.longShot), pct(q.weights.fire), fix(q.insuranceWorth)], ['57.5', '-129.5', '251', '274', '374', '-408', '5.5', '8.1', '1865']);
shows('mental accounting', Object.values(q.accounting).map((x) => fix(x, 1)), ['257.2', '237.2', '-578.7', '-533.7']); shows('selling winners', Object.values(q.disposition).map((x) => fix(x, 1)), ['278.5', '256.2', '-626.5', '-576.5']);
shows('Curlew', [...D.curlew.equity.map((x) => x.equity), pct(D.curlew.equity[2].ratio), fix(D.curlew.callPrice, 2), D.curlew.right, D.curlew.fee, D.curlew.prize], [20000, 17000, 15000, '25.0', '57.69', 35000, 12000, 10000]);
shows('the house', D.crisis.house.flatMap((x) => [fix(x.after), pct(x.change, 0)]), ['-9000', '-160', '36000', '-40']);
shows('deleveraging', D.crisis.fund.flatMap((x) => [pct(x.totalFall), fix(x.equity, 2)]), ['6.1', '14.13', '7.7', '12.95', '12.7', '9.56']); shows('its rounds', D.crisis.fund[1].rounds.slice(0, 4).map((r) => fix(r.sold, 2)), ['20.00', '6.00', '1.62', '0.42']);
shows('bubble', [pct(D.crisis.bubble, 0), pct(D.crisis.bubbleSurvives, 0)], ['20', '35']); shows('contagion', [...['B', 'C', 'D'].map((x) => fix(D.crisis.cascade.losses[x], 1)), D.crisis.cascadeProtected.losses.B.toFixed(1)], ['9.0', '7.8', '12.6', '7.2']);

// ---------------------------------------------------------------- currencies
const x = D.fx, y = D.parity;
shows('cross rate', [fix(x.eurJpy, 2), fix(x.impliedCross.bid, 2), fix(x.impliedCross.ask, 2), fix(x.arbitrage.profit), fix(x.arbitrageAtMids.profit)], ['156.80', '156.74', '156.86', '4389', '5102']);
shows('forwards', [fix(x.forwards.eurUsd.forward, 4), fix(x.forwards.eurUsd.points), fix(x.forwards.usdJpy.forward, 2), fix(x.forwards.usdJpy.points), fix(x.forwards.eurJpy.forward, 2), fix(x.forwards.eurUsdYear.forward, 4)], ['1.1297', '97', '137.95', '-205', '155.83', '1.1391']);
shows('F08’s compounding convention', fix(fxForward({ spot: 1.12, rDomestic: 0.045, rForeign: 0.0275, T: 0.5 }), 4), '1.1295');
shows('Lantern’s bill', [fix(x.varese.atSpot), ...x.varese.later.map((r) => fix(r.cost)), fix(x.varese.forwardCost, 2), fix(x.varese.eurosNow, 2), fix(x.varese.dollarsNow, 2), fix(x.varese.moneyMarketCost, 2), fix(x.varese.bankFee), fix(x.varese.card)], [47040, 44520, 47040, 49560, '47510.40', '41430.33', '46401.97', '47446.02', 64, 1411]);
shows('Kanda', [fix(x.kanda.atSpot), fix(x.kanda.atForward)], [15000, 15223]);
shows('parity', [pct(y.impliedDollarRate, 2), fix(y.basis * 1e4), fix(y.uipYen, 2), pct(y.carry[0], 2), pct(y.carry[1], 2), fix(y.coffee.implied, 4), pct(y.coffee.valuation, 0), fix(y.relative, 4), pct(y.aboveRelative), fix(y.real, 3), pct(y.gapClosesPerYear, 0)], ['4.74', '24', '135.98', '3.00', '-4.81', '1.3529', '-17', '1.1088', '1.0', '1.010', '16']);

// ---------------------------------------------------------------- conduct
const c = D.conduct;
shows('Ana’s savings', [fix(c.anaSaved), fix(c.load), fix(c.afterBadYear)], [49236, 2831, 36927]); shows('Beaumont', [c.beaumont.charge, fix(c.beaumont.sold), fix(c.beaumont.index), fix(c.beaumont.difference)], [2300, 61991, 71348, 9357]);
shows('churning and front-running', [c.churning.turnover, pct(c.churning.breakEven, 0), c.frontRun.gain, c.frontRun.clientLoses], [6, 8, 900, 4800]);
const CO = C.CONDUCT;
ok(/brokerage account/.test(CO.recommendation.account) && /Regulation Best Interest/.test(CO.recommendation.law) && /brokerage account/.test(CO.beaumont.capacity) && /brokerage account/.test(CO.churning.capacity) && CO.frontRun.capacity && C.PEOPLE.alcott.cfaMember === true && C.PEOPLE.castellan.cfaMember === false, 'every conduct fact states the capacity, and membership where a Standard matters');
ok(['material', 'nonpublic', 'aware'].every((key) => CO.remark[key] && C.SANDERLING.conduct.petrov[key]) && C.SANDERLING.conduct.petrov.plan && C.SANDERLING.conduct.petrov.capacity.includes('duty') && !/guilty/i.test(JSON.stringify(C.SANDERLING.conduct)), 'inside information: every element is stated, and nobody is called guilty');

// ---------------------------------------------------------------- the project (Sanderling) and its separation
shows('Sanderling reads', [fix(P.income.nii, 1), pct(P.income.nim, 2), fix(P.income.netIncome, 1), pct(P.income.roa, 2), pct(P.income.efficiency, 0), pct(P.uninsuredShare, 0)], ['181.6', '2.18', '29.7', '0.35', '74', '47']);
shows('its capital', [P.capital.rwa.total, P.capital.cet1, pct(P.capital.cet1Ratio, 2), P.capital.marked, pct(P.capital.markedRatio, 2), pct(P.capital.leverage)], ['5250', '595', '11.33', '317.5', '6.05', '7.1']);
shows('its run', [P.run.dayOne, P.run.liquid, P.run.layerLoss, P.run.need, pct(P.run.breakingDiscount), ...P.run.at.map((r) => fix(r.markedEquity, 2)), fix(P.run.window), fix(P.run.windowShort), fix(P.run.morePledged)], [825, 2161, 159, 1139, '20.3', '5.25', '-198.14', 3194, 106, 152]);
shows('the verdict', P.market.study.adjusted.windows.map((r) => `${pct(r.car, 2)}/${fix(r.t, 1)}`), ['-22.62/-14.2', '-26.17/-9.5', '-1.94/-0.4', '-1.82/-0.4']); shows('and in dollars', [pct(P.market.study.market.windows[0].car, 2), fix(P.market.marketCap), fix(P.market.valueLost)], ['-22.60', 448, 101]);
shows('after the raise', [pct(P.after.sale.cet1Ratio, 2), pct(P.after.raise.cet1Ratio, 2), pct(P.after.raise.markedRatio, 2), pct(P.after.breakingDiscount), fix(P.after.newShares, 2), pct(P.after.oldOwners), fix(P.after.bookPerShare[1], 2)], ['10.30', '13.27', '9.26', '30.8', '17.86', '69.1', '12.27']);
shows('euro loans and conduct', [fix(P.euro.loss, 1), fix(P.euro.cet1Points * 1e4), fix(P.euro.forwardPoints, 2), fix(P.conduct.petrovAvoided), P.conduct.okonkwoUninsured], ['5.4', 8, '0.58', 58600, 1650000]);
ok(C.SANDERLING_SERIES[0].date === '2030-09-17' && C.SANDERLING_SERIES.at(-1).date === '2031-04-23' && C.SANDERLING_SERIES.find((r) => r.day === 1).price === 8.53, 'Sanderling: 17 Sep 2030 – 23 Apr 2031');
const caseSource = readFileSync(new URL('../assets/js/data/study/f13/case.js', import.meta.url), 'utf8');
ok(caseSource.indexOf('LESSON SECTIONS') < caseSource.indexOf('==== PROJECT ONLY') && caseSource.indexOf('export const SANDERLING') > caseSource.indexOf('==== PROJECT ONLY'), 'the project sits below the PROJECT ONLY line');
ok(N.PT_1992.lambda === 2.25 && C.LIQUID_LAYERS.length === 3, 'shared constants');

// ================================================================ lesson sections (append below, one per lesson)

console.log(`f13: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
