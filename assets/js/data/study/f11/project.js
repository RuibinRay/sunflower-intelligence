// project.js — F11 applied project: Calder Ridge Fund III. It is September 2029. Calder Ridge Partners (fictional; F10’s
// buyer of Brightcup) is raising Fund III and has asked Northfield to commit. The student judges the manager’s track
// record (Fund I and Fund II, net to LPs, against the SIMULATED market index, with Fund II’s subscription line), turns
// the manager’s gross case for Fund III into net returns, unsmooths Fund II’s reported quarterly returns, sizes a
// commitment with Takahashi–Alexander pacing so that buyouts come back to target without overshooting, checks the
// stress-year liquidity, and writes the investment committee a memo. Data: case.js CALDER, FUND_III,
// NORTHFIELD_PACING and PROJECT_DERIVED (project only), DERIVED.northfield and MARKET_INDEX (shared), data.js
// PROJECT_CALDER_II (SIMULATED). The fund flows are rebuilt here so the tools can mark down the unsold companies; the
// rebuild reproduces PROJECT_DERIVED (verify rows). Checks use hand-written arithmetic, not the engine.
import { CALDER, FUND_III, NORTHFIELD_PACING as NP, PROJECT_DERIVED as PD, DERIVED, MARKET_INDEX, REPORTING_DATE } from './case.js?v=51';
import { PROJECT_CALDER_II } from './data.js?v=51';
import * as AL from '../../../core/alts.js?v=51';

const sum = (a) => a.reduce((s, x) => s + x, 0);
const n = (x, d = 0) => x.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const usd = (x, d = 1) => `${x < 0 ? '−' : ''}$${n(Math.abs(x), d)}`;
const pc = (x, d = 1) => `${x < 0 ? '−' : ''}${(Math.abs(x) * 100).toFixed(d)}`;
const f2 = (x) => x.toFixed(2);

// ——— hand-written arithmetic for the checks (no engine)
const yf = (d0, d1) => (Date.parse(d1) - Date.parse(d0)) / 864e5 / 365;
const bisect = (f, lo, hi) => { let a = lo, b = hi; const fa = f(a); for (let i = 0; i < 200; i++) { const m = (a + b) / 2; if (f(m) * fa > 0) a = m; else b = m; } return (a + b) / 2; };
const hxirr = (flows) => { const d0 = flows[0].date; return bisect((r) => sum(flows.map((f) => f.cf / (1 + r) ** yf(d0, f.date))), -0.5, 1); };
const hqirr = (cf) => (1 + bisect((r) => sum(cf.map((c, k) => c / (1 + r) ** k)), -0.2, 0.5)) ** 4 - 1;
function hTA({ commitment, rates, bow, growth, life, age = 0, nav = 0, paid = 0, years }) {
  const out = [];
  for (let s = 1; s <= years; s++) {
    const t = age + s, c = rates[Math.min(t, rates.length) - 1] * (commitment - paid);
    const g = nav * (1 + growth), d = (t >= life ? 1 : (t / life) ** bow) * g;
    nav = g + c - d; paid += c; out.push({ nav, unfunded: commitment - paid });
  }
  return out;
}
const G3 = [[0.5, 220, 5, 2.6], [1, 250, 5.5, 2.2], [1.5, 230, 6.5, 1.0], [2, 240, 7, 3.0], [3, 220, 8, 2.4], [4, 190, 9, 2.0]];
const hFees = () => { const out = []; for (let k = 0; k < 40; k++) out.push(k < 20 ? 0.02 * 1500 / 4 : 0.015 * sum(G3.filter(([t, , x]) => t <= k / 4 && x > k / 4).map(([, c]) => c)) / 4); return out; };
// a whole-fund waterfall with full catch-up, by hand: the LPs' share of each distribution
function hLP(contribs, dists, pref = 0.08, carry = 0.2) {
  let lpCum = 0, gpCum = 0; const paid = [];
  return dists.map(([t, amt]) => {
    const cin = contribs.filter(([tc]) => tc <= t), sc = sum(cin.map(([, a]) => a));
    const cap = Math.max(0, sc - lpCum);
    const pr = Math.max(0, sum(cin.map(([tc, a]) => a * (1 + pref) ** (t - tc))) - sum(paid.map(([tp, a]) => a * (1 + pref) ** (t - tp))) - cap);
    let left = amt; const roc = Math.min(left, cap); left -= roc; const p = Math.min(left, pr); left -= p;
    const x = Math.min(left, Math.max(0, (carry * (lpCum + roc + p - sc + gpCum) - gpCum) / (1 - carry))); left -= x;
    const lp = roc + p + left * (1 - carry); lpCum += lp; gpCum += x + left * carry; paid.push([t, lp]);
    return [t, lp];
  });
}
function hWeights(c3, other = 50) {
  const f = { rates: [0.25, 0.333, 0.5, 0.5, 0.5, 1], bow: 2.5, growth: 0.11, life: 12 };
  const ex = [[220, 11, 95, 220], [260, 8, 205, 240], [340, 4, 120, 130]].map(([commitment, age, nav, paid]) => hTA({ ...f, commitment, age, nav, paid, years: 10 }));
  const nw = Array.from({ length: 10 }, (_, i) => hTA({ ...f, commitment: other + (i === 0 ? c3 : 0), years: 10 - i }));
  return Array.from({ length: 10 }, (_, i) => (sum(ex.map((e) => e[i].nav)) + sum(nw.filter((_, j) => j <= i).map((w, j) => w[i - j].nav))) / (2400 * 1.035 ** (i + 1)));
}

// ——— the track record: Fund I and Fund II rebuilt from their deals (marks optionally cut by `markdown`)
const lastDay = (y, m) => new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10);
const quarterEnds = (from, to) => { const out = []; let [y, m] = from.split('-').map(Number); for (;;) { const d = lastDay(y, m); if (d > to) break; out.push(d); m += 3; if (m > 12) { m -= 12; y += 1; } } return out; };
function fundFlows(F, markdown = 0) {
  const T = F.terms, qs = quarterEnds(F.firstFee, REPORTING_DATE), live = (d) => !d.exit || d.exit > REPORTING_DATE;
  const invested = qs.map((q) => sum(F.deals.filter((d) => d.entry < q && (!d.exit || d.exit >= q)).map((d) => d.cost)));
  const offsets = qs.map((q) => sum(F.deals.filter((d) => d.entry === q).map((d) => T.transactionFee * d.cost)) * T.offset);
  const fees = AL.managementFees({ commitment: F.size, rate: T.fee, investmentPeriod: T.investmentPeriod, stepDown: T.stepDown, invested, offsets, periods: qs.length, freq: 4 });
  const contributions = qs.map((q, k) => ({ date: q, amount: sum(F.deals.filter((d) => d.entry === q).map((d) => d.cost)) + fees.fees[k] })).filter((c) => c.amount > 0);
  const distributions = F.deals.filter((d) => !live(d)).map((d) => ({ date: d.exit, amount: d.value })).sort((a, b) => (a.date < b.date ? -1 : 1));
  const unrealised = sum(F.deals.filter(live).map((d) => d.value)) * (1 - markdown);
  return { qs, fees, contributions, distributions, unrealised };
}
function track(F, { line = false, markdown = 0 } = {}) {
  const ff = fundFlows(F, markdown), T = F.terms, w = { pref: T.pref, catchUp: T.catchUp, carry: T.carry };
  const realised = AL.waterfall({ contributions: ff.contributions, distributions: ff.distributions, ...w });
  const liq = AL.waterfall({ contributions: ff.contributions, distributions: [...ff.distributions, { date: REPORTING_DATE, amount: ff.unrealised }], ...w });
  const last = liq.rows.at(-1);
  const order = (a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.cf - b.cf);
  let flows = [...ff.contributions.map((c) => ({ date: c.date, cf: -c.amount })), ...realised.rows.map((r) => ({ date: r.date, cf: r.lp }))].sort(order);
  let nav = last.lp, owed = 0;
  if (line && F.subscriptionLine) {
    const { lag, rate } = F.subscriptionLine, out = [];
    for (const f of flows) {
      if (f.cf >= 0) { out.push(f); continue; }
      const i = ff.qs.indexOf(f.date);
      if (i + lag < ff.qs.length) out.push({ date: ff.qs[i + lag], cf: f.cf * (1 + rate) ** (lag / 4) });
      else owed += -f.cf * (1 + rate) ** AL.yearFrac(f.date, REPORTING_DATE);
    }
    flows = out.sort(order); nav -= owed;
  }
  const navObj = { date: REPORTING_DATE, value: nav };
  return {
    ff, flows, nav, owed, accruedCarry: last.gp, carryPaid: realised.gp, unrealised: ff.unrealised,
    irr: AL.xirr([...flows, { date: REPORTING_DATE, cf: nav }]), m: AL.fundMultiples({ flows, nav }),
    ks: AL.ksPme({ flows, nav: navObj, index: MARKET_INDEX }).pme, da: AL.directAlpha({ flows, nav: navObj, index: MARKET_INDEX }).alpha,
  };
}
const FI = CALDER.fundI, FII = CALDER.fundII;
const T1 = track(FI), T2 = track(FII), T2L = track(FII, { line: true });
const grossFlows = (F) => [...F.deals.map((d) => ({ date: d.entry, cf: -d.cost })), ...F.deals.map((d) => ({ date: d.exit && d.exit <= REPORTING_DATE ? d.exit : REPORTING_DATE, cf: d.value }))].sort((a, b) => (a.date < b.date ? -1 : 1));
const GROSS1 = AL.xirr(grossFlows(FI));
const BOOST = T2L.irr - T2.irr;
// the markdown of Fund II’s unsold companies at which its TVPI (with the line) falls to Fund I’s
const MD_MATCH = AL.solve((x) => track(FII, { line: true, markdown: x }).m.tvpi - T1.m.tvpi, 0, 0.9, 1e-12);
const INDEX_GAIN_I = MARKET_INDEX[REPORTING_DATE] / MARKET_INDEX[FI.firstFee];

// ——— Fund III: the manager’s gross case to the LPs’ net
const F3 = FUND_III;
function fund3({ scale = 1, fee = F3.terms.fee, carry = F3.terms.carry, pref = F3.terms.pref, delay = 0 } = {}) {
  const deals = F3.grossCase.map((d) => ({ ...d, exitT: d.exitT + delay, moic: d.moic * scale }));
  const Q = F3.terms.life * 4;
  const inv = Array.from({ length: Q }, (_, k) => sum(deals.filter((d) => d.t <= k / 4 && d.exitT > k / 4).map((d) => d.cost)));
  const fees = AL.managementFees({ commitment: F3.size, rate: fee, investmentPeriod: F3.terms.investmentPeriod, stepDown: F3.terms.stepDown, invested: inv, periods: Q, freq: 4 });
  const contribs = [...deals.map((d) => ({ t: d.t, amount: d.cost })), ...fees.fees.map((x, k) => ({ t: k / 4, amount: x }))];
  const dists = deals.map((d) => ({ t: d.exitT, amount: d.cost * d.moic }));
  const w = AL.waterfall({ contributions: contribs, distributions: dists, pref, catchUp: F3.terms.catchUp, carry });
  const gcf = Array.from({ length: Q + 1 }, () => 0), ncf = Array.from({ length: Q + 1 }, () => 0);
  deals.forEach((d) => { gcf[Math.round(d.t * 4)] -= d.cost; gcf[Math.round(d.exitT * 4)] += d.cost * d.moic; });
  contribs.forEach((c) => { ncf[Math.round(c.t * 4)] -= c.amount; });
  w.rows.forEach((r) => { ncf[Math.round(r.t * 4)] += r.lp; });
  const q = (cf) => (1 + AL.irr(cf)) ** 4 - 1;
  return { fees: fees.total, w, gross: { irr: q(gcf), moic: sum(dists.map((d) => d.amount)) / sum(deals.map((d) => d.cost)) }, net: { irr: q(ncf), tvpi: w.lp / w.contributed } };
}
const B3 = fund3(), NOCARRY = fund3({ carry: 0 });
const F3_COST = sum(F3.grossCase.map((d) => d.cost)), F3_PROCEEDS = sum(F3.grossCase.map((d) => d.cost * d.moic));
const GAP = B3.gross.irr - B3.net.irr, FEE_PART = B3.gross.irr - NOCARRY.net.irr;
const DELAY1 = fund3({ delay: 1 });

// ——— Fund II’s reported quarterly returns (SIMULATED)
const REP = PROJECT_CALDER_II.reported, QTR = PROJECT_CALDER_II.quarters;
const unsmooth = (rho) => AL.geltnerUnsmooth(REP, rho);
const RHO = AL.autocorr(REP), VOL_REP = AL.sd(REP) * 2, VOL_UNS = AL.sd(unsmooth(RHO)) * 2;
const VOL_RATIO_FORMULA = Math.sqrt((1 + RHO) / (1 - RHO));

// ——— pacing (Takahashi–Alexander) and the stress year
const plan = (c, other = NP.otherCommitments) => AL.pacing({ totalAssets: NP.totalAssets, growth: NP.growth, target: NP.target, years: NP.years, existing: NP.existing, fund: NP.fund, commitments: Array.from({ length: NP.years }, (_, i) => other + (i === 0 ? c : 0)) });
const peakFrom3 = (p) => Math.max(...p.rows.slice(NP.firstYearAtTarget - 1).map((r) => r.weight));
const maxFor = (other) => { const f = (c) => peakFrom3(plan(c, other)) - NP.target; return f(0) > 0 ? 0 : f(600) < 0 ? 600 : AL.solve(f, 0, 600, 1e-10); };
const MAXC = maxFor(NP.otherCommitments), PLAN = plan(MAXC), PLAN0 = plan(0);
const NF = DERIVED.northfield, LQ = NF.liquidity, S = NP.stress;
const cover = (c, call = S.callShare) => LQ.available / (NF.spending + call * (NF.unfunded + c) - S.distributionShare * NF.privateValue);
const COVER = cover(MAXC), COVER0 = cover(0);
const OTHER_FOR_TARGET = AL.solve((o) => plan(0, o).rows.at(-1).weight - NP.target, 0, 400, 1e-10);

// ——— stage tools
const TOOLS = {
  track: {
    type: 'formula', title: 'Calder Ridge’s track record, net to the LPs',
    intro: 'Fund I (2015) and Fund II (2020) rebuilt from their deals: management fees each quarter with transaction fees offset, the whole-fund waterfall (8% preferred return, full catch-up, 20% carry) on what has been sold, and the unsold companies at their 30 June 2029 marks, net of the carry they would pay. The comparisons use the case’s SIMULATED market index.',
    inputs: [
      { id: 'fund', label: 'Fund (1 = Fund I, 2 = Fund II)', min: 1, max: 2, step: 1, value: 2, fmt: 'int' },
      { id: 'line', label: 'Fund II’s subscription line (0 = as if calls were paid at once, 1 = as it ran)', min: 0, max: 1, step: 1, value: 1, fmt: 'int' },
      { id: 'cut', label: 'Cut in the unsold companies’ marks (%)', min: 0, max: 50, step: 5, value: 0, fmt: 'pct' },
    ],
    compute: (v) => {
      const F = v.fund === 1 ? FI : FII, line = v.fund === 2 && v.line === 1;
      const r = track(F, { line, markdown: v.cut / 100 });
      return {
        headline: { label: `${F.name}: net IRR`, value: `${pc(r.irr, 2)}%` },
        rows: [['Paid in', usd(r.m.paidIn)], ['Distributed to LPs', usd(r.m.distributed)], ['NAV (net of accrued carry' + (line ? ' and the line' : '') + ')', usd(r.nav)],
          ['TVPI', `${f2(r.m.tvpi)}×`], ['DPI', `${f2(r.m.dpi)}×`], ['Unrealised share of value', `${pc(r.m.unrealisedShare)}%`],
          ['KS-PME (SIMULATED index)', `${f2(r.ks)}`], ['Direct alpha', `${pc(r.da, 2)}%`], ['Owed to the line on 30 June 2029', usd(r.owed)]],
        note: line ? 'The line delays each call by a year, so the LPs’ money is at work for less time: the IRR rises, while the multiple falls a little because the line’s interest is added to the calls.' : (v.fund === 1 ? 'Fund I had no subscription line, so the line setting does nothing here.' : 'Without the line, each call is paid when the investment is made.'),
      };
    },
  },
  fund3: {
    type: 'formula', title: 'Fund III: from the manager’s gross case to the LPs’ net',
    intro: 'The six deals in Calder Ridge’s case for Fund III, with fees of the rate you set on the $1,500 million of commitments for five years and then 1.5% of the cost of unsold deals, paid quarterly by the LPs; the whole-fund waterfall with full catch-up. Returns are computed on quarterly cash flows and annualised.',
    inputs: [
      { id: 'scale', label: 'Scale every deal’s multiple by (×)', min: 0.6, max: 1.4, step: 0.05, value: 1, fmt: 'num' },
      { id: 'fee', label: 'Management fee in the investment period (%)', min: 1, max: 2.5, step: 0.25, value: 2, fmt: 'pct' },
      { id: 'carry', label: 'Carried interest (%)', min: 0, max: 30, step: 5, value: 20, fmt: 'pct' },
      { id: 'pref', label: 'Preferred return (%)', min: 0, max: 10, step: 1, value: 8, fmt: 'pct' },
      { id: 'delay', label: 'Delay every exit by (years)', min: 0, max: 1, step: 0.5, value: 0, fmt: 'num' },
    ],
    compute: (v) => {
      const r = fund3({ scale: v.scale, fee: v.fee / 100, carry: v.carry / 100, pref: v.pref / 100, delay: v.delay });
      return {
        headline: { label: 'Net IRR to the LPs', value: `${pc(r.net.irr, 2)}%` },
        rows: [['Gross IRR on the deals', `${pc(r.gross.irr, 2)}%`], ['Gross multiple', `${f2(r.gross.moic)}×`], ['Management fees over the life', usd(r.fees, 2)],
          ['LPs paid in (deals and fees)', usd(r.w.contributed, 2)], ['Carried interest', usd(r.w.gp, 2)], ['LPs receive', usd(r.w.lp, 2)], ['Net TVPI', `${f2(r.net.tvpi)}×`],
          ['Gross − net IRR', `${(100 * (r.gross.irr - r.net.irr)).toFixed(2)} points`]],
        note: r.net.tvpi < 1 ? 'At these multiples the LPs lose money after fees.' : 'Fees are paid whatever happens; carry only when the LPs have their money and preferred return back.',
      };
    },
  },
  smoothing: {
    type: 'formula', title: 'Fund II’s reported quarterly returns, unsmoothed',
    intro: 'Calder Ridge’s reported quarterly returns for Fund II, 2020-Q3 to 2029-Q2 (NAV-based, SIMULATED). Unsmooth them with r = (r*ₜ − ρ r*ₜ₋₁) ÷ (1 − ρ) for the ρ you set; volatilities are the quarterly standard deviation × 2.',
    inputs: [{ id: 'rho', label: 'Smoothing parameter ρ', min: 0, max: 0.8, step: 0.01, value: 0.6, fmt: 'num' }],
    compute: (v) => {
      const u = unsmooth(v.rho);
      return {
        headline: { label: 'Unsmoothed volatility', value: `${pc(AL.sd(u) * 2)}% a year` },
        rows: [['Reported volatility', `${pc(VOL_REP)}% a year`], ['Ratio, unsmoothed ÷ reported', `${f2(AL.sd(u) * 2 / VOL_REP)}×`], ['Autocorrelation of the reported returns', f2(RHO)],
          ['Autocorrelation after unsmoothing', f2(AL.autocorr(u))], ['Mean quarterly return, reported', `${pc(AL.mean(REP), 2)}%`], ['Mean quarterly return, unsmoothed', `${pc(AL.mean(u), 2)}%`]],
        note: Math.abs(AL.autocorr(u)) < 0.1 ? 'At this ρ the unsmoothed returns are close to uncorrelated from quarter to quarter.' : 'The unsmoothed returns are still autocorrelated: ρ is too low or too high for this series.',
        chart: { kind: 'line', x: { label: 'Quarter', values: QTR.slice(1) }, series: [{ name: 'Reported (%)', values: REP.slice(1).map((x) => Math.round(x * 1e4) / 100) }, { name: 'Unsmoothed (%)', values: u.map((x) => Math.round(x * 1e4) / 100) }], y: { label: '% a quarter', format: 'num' } },
      };
    },
  },
  pacing: {
    type: 'formula', title: 'Northfield’s buyout weight with a Fund III commitment',
    intro: 'Northfield’s three groups of existing buyout funds and each year’s new commitments follow the Takahashi–Alexander model (calls 25%, 33.3%, 50% … of what is uncalled; growth 11% a year; bow 2.5; 12-year life). The portfolio grows 3.5% a year. Fund III is committed in year 1; the other commitments are made every year. The stress year: public equity −30%, the given share of unfunded commitments called, distributions of 5% of private assets.',
    inputs: [
      { id: 'c', label: 'Fund III commitment ($ million)', min: 0, max: 150, step: 5, value: 65, fmt: 'money' },
      { id: 'other', label: 'Other buyout commitments each year ($ million)', min: 0, max: 100, step: 10, value: 50, fmt: 'money' },
      { id: 'call', label: 'Stress year: share of unfunded commitments called (%)', min: 20, max: 60, step: 5, value: 35, fmt: 'pct' },
    ],
    compute: (v) => {
      const p = plan(v.c, v.other), pk = peakFrom3(p), cv = cover(v.c, v.call / 100);
      return {
        headline: { label: 'Highest buyout weight from year 3', value: `${pc(pk, 2)}%` },
        rows: [...p.rows.map((r) => [`Year ${r.year}: weight (NAV $ million)`, `${pc(r.weight, 2)}% (${n(r.nav, 1)})`]), ['Largest Fund III commitment that keeps it at or below 15% from year 3', usd(maxFor(v.other), 2)], ['Stress-year liquidity coverage', `${f2(cv)}×`]],
        note: pk > NP.target ? 'Above the 15% target from year 3: commit less.' : (p.rows.at(-1).weight < NP.target - 0.03 ? 'Within target from year 3, but the weight drifts well below it later: the other commitments are too small to hold it there.' : 'Within the target from year 3.'),
        chart: { kind: 'line', x: { label: 'Year', values: p.rows.map((r) => r.year) }, series: [{ name: 'Buyout weight (%)', values: p.rows.map((r) => Math.round(r.weight * 1e4) / 100) }, { name: 'Target (%)', values: p.rows.map(() => NP.target * 100) }], y: { label: '% of total assets', format: 'num' } },
      };
    },
  },
};

export default {
  title: 'Calder Ridge Fund III',
  brief: [
    { p: `It is September 2029. Calder Ridge Partners, the buyout firm that bid for Brightcup in F10, is raising its third fund, ${F3.name}, with a target of $${n(F3.size)} million and a first close on 1 January 2030, and has asked Northfield to commit. Northfield’s buyout funds already make up ${pc(NF.byClass.buyouts.value / NF.total)}% of its $${n(NF.total)} million, against a 15% target. The chief investment officer wants your recommendation for the investment committee: commit or not, and if so how much.` },
    { p: `Calder Ridge’s record: ${FI.name} ($${n(FI.size)} million, first fee ${FI.firstFee.slice(0, 4)}) has sold six of its seven companies; ${FII.name} ($${n(FII.size)} million, first fee ${FII.firstFee.slice(0, 4)}) has sold one of seven and paid for its investments through a subscription line, calling the LPs’ money a year after each investment with the line’s interest added. Both charge 2% on commitments for five years and then 1.5% on the cost of unsold companies, offset all transaction fees, and have an 8% preferred return, full catch-up and 20% carry on a whole-fund waterfall. Fund III proposes the same terms; its pitch book shows six deals with gross multiples of ${F3.grossCase.map((d) => f2(d.moic)).join('×, ')}×.` },
    { p: 'Calder Ridge, its funds and companies, Northfield and every figure here are fictional. The market index used for the public-market comparisons and Fund II’s quarterly returns are SIMULATED.' },
  ],
  deliverables: [
    'Calder Ridge’s net track record: IRR, TVPI, DPI, KS-PME and direct alpha for Fund I and Fund II, how much of Fund II is still unrealised, and what its subscription line does to its IRR.',
    'Fund III’s net return to the LPs from the manager’s gross case, and how much of the gap fees and carry each take.',
    'Fund II’s reported quarterly returns unsmoothed, and what they say about its risk.',
    'The largest commitment that brings buyouts back to target without overshooting, and the stress-year liquidity with it.',
    'A memo to Northfield’s investment committee with a recommendation.',
  ],
  stages: [
    {
      id: 'track', title: 'Judge the track record',
      html: 'Start with what Calder Ridge has delivered to its investors, net of fees and carry. Measure each fund’s IRR to date and its multiples, compare it with the public market on the same timing, and ask how much of the record is still a valuation rather than cash. Then look at Fund II’s subscription line: what does paying for deals with borrowed money for a year do to the figures in the pitch book?',
      tool: { kind: 'widget', widget: TOOLS.track },
      items: [
        { id: 'f11-pj-1', type: 'num', kind: 'numerical',
          prompt: `What is Fund I’s net IRR to its LPs to 30 June 2029, counting its NAV as a final flow on that date (%, 2 decimals)?`,
          answer: Math.round(PD.fundI.irr * 1e4) / 100, check: () => 100 * hxirr([...T1.flows, { date: REPORTING_DATE, cf: T1.nav }]), unit: '%', places: 2, tol: 0.02,
          wrong: [{ value: Math.round(GROSS1 * 1e4) / 100, say: 'That is the gross IRR on the deals, before fees and carry. The LPs’ return uses what they paid in (deals and fees) and what they received after carry.' }],
          solution: `The LPs paid in $${n(T1.m.paidIn, 2)} million (deals and fees, transaction fees offset) and have received $${n(T1.m.distributed, 2)} million after $${n(T1.carryPaid, 2)} million of carry; Wexcombe Tools, still held at $${n(FI.deals.at(-1).value)} million, is worth $${n(T1.nav, 2)} million to them after the carry it would pay. Their IRR is ${pc(T1.irr, 2)}% a year, against ${pc(GROSS1, 2)}% gross on the deals.` },
        { id: 'f11-pj-2', type: 'steps', kind: 'numerical',
          prompt: 'Now Fund II, with its subscription line as it ran (calls a year after each investment, the line’s interest added; calls not yet made on 30 June 2029 are owed to the line and come off the NAV).',
          steps: [
            { id: 'f11-pj-2a', type: 'num', kind: 'numerical', prompt: 'What is its DPI (×, 2 decimals)?',
              answer: Math.round(PD.fundII.withLine.m.dpi * 100) / 100, check: () => sum(T2L.flows.filter((f) => f.cf > 0).map((f) => f.cf)) / -sum(T2L.flows.filter((f) => f.cf < 0).map((f) => f.cf)), unit: '×', places: 2, tol: 0.005,
              wrong: [{ value: Math.round(PD.fundII.withLine.m.rvpi * 100) / 100, say: 'That is the RVPI, NAV ÷ paid-in. DPI counts only cash distributed.' }] },
            { id: 'f11-pj-2b', type: 'num', kind: 'numerical', prompt: 'What is its TVPI (×, 2 decimals)?',
              answer: Math.round(PD.fundII.withLine.m.tvpi * 100) / 100, check: () => (sum(T2L.flows.filter((f) => f.cf > 0).map((f) => f.cf)) + T2L.nav) / -sum(T2L.flows.filter((f) => f.cf < 0).map((f) => f.cf)), unit: '×', places: 2, tol: 0.005,
              wrong: [{ value: Math.round(PD.fundII.m.tvpi * 100) / 100, say: 'That is the multiple without the line. With it, the LPs also pay the line’s interest and owe it the calls not yet made.' }] },
            { id: 'f11-pj-2c', type: 'num', kind: 'numerical', prompt: 'What share of its total value (distributions + NAV) is still unrealised (%, 1 decimal)?',
              answer: Math.round(PD.fundII.withLine.m.unrealisedShare * 1000) / 10, check: () => 100 * T2L.nav / (420 + T2L.nav), unit: '%', places: 1, tol: 0.05,
              wrong: [{ value: Math.round(PD.fundII.withLine.m.rvpi * 1000) / 10, say: 'That is NAV ÷ paid-in. The share of value unrealised is NAV ÷ (distributions + NAV).' }] },
          ],
          solution: `Paid in with the line’s interest: $${n(T2L.m.paidIn, 2)} million; distributed: $${n(T2L.m.distributed, 2)} million (Ellery Health); NAV $${n(T2L.nav, 2)} million after the accrued carry and the $${n(T2L.owed, 2)} million owed to the line. DPI = ${f2(T2L.m.dpi)}×, TVPI = ${f2(T2L.m.tvpi)}×, and ${pc(T2L.m.unrealisedShare)}% of the value is still the manager’s own marks: Fund II’s record is mostly a valuation, not cash.` },
        { id: 'f11-pj-3', type: 'steps', kind: 'applied',
          prompt: 'Compare Fund I with the public market (the case’s SIMULATED index), on the same dates as its cash flows.',
          steps: [
            { id: 'f11-pj-3a', type: 'num', kind: 'numerical', prompt: 'What is Fund I’s Kaplan–Schoar PME (2 decimals)?',
              answer: Math.round(PD.fundI.ks * 100) / 100, check: () => { const IT = MARKET_INDEX[REPORTING_DATE]; let c = 0, d = 0; T1.flows.forEach((f) => { const g = f.cf * IT / MARKET_INDEX[f.date]; if (f.cf < 0) c -= g; else d += g; }); return (d + T1.nav) / c; }, unit: '', places: 2, tol: 0.005,
              wrong: [{ value: Math.round(T1.m.tvpi * 100) / 100, say: 'That is the TVPI. The PME grows each flow by the index from its date to 30 June 2029 before comparing them.' }] },
            { id: 'f11-pj-3b', type: 'num', kind: 'numerical', prompt: 'What is its direct alpha (% a year, 2 decimals)?',
              answer: Math.round(PD.fundI.da * 1e4) / 100, check: () => { const IT = MARKET_INDEX[REPORTING_DATE]; return 100 * hxirr([...T1.flows.map((f) => ({ date: f.date, cf: f.cf * IT / MARKET_INDEX[f.date] })), { date: REPORTING_DATE, cf: T1.nav }]); }, unit: '%', places: 2, tol: 0.02,
              wrong: [{ value: Math.round((T1.ks - 1) * 1e4) / 100, say: 'That is the PME less 1: the fund’s lead over the index for its whole life, not a rate a year.' }] },
          ],
          solution: `Grown by the index to 30 June 2029, Fund I’s distributions and NAV are ${f2(T1.ks)} times its contributions: ${pc(T1.ks - 1, 0)}% more than the same money in the index on the same dates. Direct alpha, the IRR of those index-adjusted flows, puts that at ${pc(T1.da, 2)}% a year. (The SIMULATED index rose ${f2(INDEX_GAIN_I)}-fold from mid-2015.) Fund II’s figures are ${f2(T2L.ks)} and ${pc(T2L.da, 2)}% with the line: similar on the PME, but four-fifths of it rests on marks.` },
        { id: 'f11-pj-4', type: 'num', kind: 'applied',
          prompt: 'By how many percentage points does the subscription line raise Fund II’s net IRR (2 decimals)?',
          answer: Math.round(BOOST * 1e4) / 100, check: () => 100 * (hxirr([...T2L.flows, { date: REPORTING_DATE, cf: T2L.nav }]) - hxirr([...T2.flows, { date: REPORTING_DATE, cf: T2.nav }])), unit: 'points', places: 2, tol: 0.02,
          wrong: [{ value: Math.round(T2L.irr * 1e4) / 100, say: 'That is the IRR with the line. The question asks how much the line adds to the IRR without it.' }],
          solution: `Without the line Fund II’s IRR is ${pc(T2.irr, 2)}%; with it, ${pc(T2L.irr, 2)}%: ${(100 * BOOST).toFixed(2)} points more. The TVPI goes the other way, from ${f2(T2.m.tvpi)}× to ${f2(T2L.m.tvpi)}×, because the LPs also pay the line’s interest. The line makes the money look faster, not the companies better; compare managers on multiples and PMEs, or ask for IRRs as if called at once.` },
        { id: 'f11-pj-5', type: 'num', kind: 'applied',
          prompt: 'Use the tool. By how much would the marks on Fund II’s unsold companies have to fall for its TVPI (with the line) to drop to Fund I’s (%, 1 decimal)?',
          answer: Math.round(MD_MATCH * 1000) / 10, check: () => 100 * (420 + T2L.nav - T1.m.tvpi * T2L.m.paidIn) / (0.8 * T2.unrealised), unit: '%', places: 1, tol: 0.1,
          wrong: [{ value: Math.round((420 + T2L.nav - T1.m.tvpi * T2L.m.paidIn) / T2.unrealised * 1000) / 10, say: 'The LPs lose only 80% of a fall in the marks: the GP’s accrued carry absorbs the other 20% while the fund is in the split.' }],
          solution: `Fund I’s TVPI is ${f2(T1.m.tvpi)}×. Fund II’s value to its LPs must fall to ${f2(T1.m.tvpi)} × ${n(T2L.m.paidIn, 2)} = $${n(T1.m.tvpi * T2L.m.paidIn, 1)} million, a fall of $${n(420 + T2L.nav - T1.m.tvpi * T2L.m.paidIn, 1)} million. Each dollar off the $${n(T2.unrealised)} million of marks costs the LPs 80 cents (the fund is in the 80/20 split), so the marks must fall ${pc(MD_MATCH)}%. A modest markdown would make Fund II no better than Fund I: its lead rests on valuations.` },
      ],
    },
    {
      id: 'fund3', title: 'Fund III: gross to net',
      html: 'Calder Ridge’s pitch book shows Fund III’s six deals gross: what the companies would earn. The LPs receive what is left after the fees they pay every quarter and the carry they pay on profits. Build the fees and the waterfall, and measure how much of the gross return reaches the LPs.',
      tool: { kind: 'widget', widget: TOOLS.fund3 },
      items: [
        { id: 'f11-pj-6', type: 'num', kind: 'numerical',
          prompt: 'How much do the LPs pay in management fees over Fund III’s ten years ($ millions, 2 decimals)?',
          answer: Math.round(PD.fundIII.fees * 100) / 100,
          check: () => sum(hFees()),
          unit: '$ million', places: 2, tol: 0.01,
          wrong: [{ value: F3.size * F3.terms.fee * F3.terms.life, say: 'That charges 2% on commitments for all ten years. After the investment period the fee falls to 1.5% of the cost of the companies still held.' },
            { value: F3.size * F3.terms.fee * F3.terms.investmentPeriod, say: 'That stops the fee after the investment period. From year 6 it continues at 1.5% of the cost of unsold companies.' }],
          solution: `Years 1–5: 2% × $${n(F3.size)} million = $30 million a year, $150 million in all. Years 6–10: 1.5% a year of the cost still held, falling as deals are sold, $${n(PD.fundIII.fees - 150, 2)} million. Total $${n(PD.fundIII.fees, 2)} million, ${pc(PD.fundIII.fees / F3.size)}% of commitments: money that buys no companies.` },
        { id: 'f11-pj-7', type: 'num', kind: 'numerical',
          prompt: 'If the deals perform as the pitch book shows, how much carried interest does Calder Ridge receive ($ millions, to the nearest million)?',
          answer: Math.round(PD.fundIII.carry), check: () => 0.2 * (sum(G3.map(([, c, , m]) => c * m)) - sum(G3.map(([, c]) => c)) - sum(hFees())), unit: '$ million', places: 0, tol: 0.5,
          wrong: [{ value: Math.round(F3.terms.carry * (F3_PROCEEDS - F3_COST)), say: 'That takes 20% of the deals’ gross profit. Carry is on the LPs’ profit after the fees they paid: proceeds less everything paid in.' }],
          solution: `The deals return $${n(F3_PROCEEDS)} million on $${n(F3_COST)} million of cost. The LPs paid in $${n(F3_COST + B3.fees, 2)} million with the fees, so the profit is $${n(F3_PROCEEDS - F3_COST - B3.fees, 2)} million. The preferred return is met, and with a full catch-up the GP ends with 20% of it: $${n(0.2 * (F3_PROCEEDS - F3_COST - B3.fees), 2)} million, or $${n(0.2 * (F3_PROCEEDS - F3_COST - B3.fees))} million to the nearest million. (The tool shows $${n(B3.w.gp, 2)} million: the waterfall pays carry at each exit on the profit to date, and the fees the LPs pay after carry is first paid, at the year-${B3.w.rows.find((r) => r.gp > 0).t} exit, leave the GP $${n(PD.fundIII.waterfall.clawback, 2)} million over 20% of the final profit, which the clawback returns to them at the end.)` },
        { id: 'f11-pj-8', type: 'steps', kind: 'numerical',
          prompt: 'Compute the returns on quarterly cash flows, annualised as (1 + quarterly IRR)⁴ − 1.',
          steps: [
            { id: 'f11-pj-8a', type: 'num', kind: 'numerical', prompt: 'What is the gross IRR on the six deals (%, 2 decimals)?',
              answer: Math.round(PD.fundIII.gross.irr * 1e4) / 100, check: () => { const cf = Array(41).fill(0); G3.forEach(([t, c, x, m]) => { cf[t * 4] -= c; cf[x * 4] += c * m; }); return 100 * hqirr(cf); }, unit: '%', places: 2, tol: 0.02,
              wrong: [{ value: Math.round((PD.fundIII.gross.moic ** (1 / 5) - 1) * 1e4) / 100, say: 'That spreads the 2.21× multiple over five years. Use the dated flows: each deal has its own entry and exit.' }] },
            { id: 'f11-pj-8b', type: 'num', kind: 'numerical', prompt: 'What is the LPs’ net IRR (%, 2 decimals)?',
              answer: Math.round(PD.fundIII.net.irr * 1e4) / 100, check: () => { const fees = hFees(), cf = Array(41).fill(0), con = [...G3.map(([t, c]) => [t, c]), ...fees.map((x, k) => [k / 4, x])]; con.forEach(([t, a]) => { cf[t * 4] -= a; }); hLP(con, G3.map(([, c, x, m]) => [x, c * m]).sort((a, b) => a[0] - b[0])).forEach(([t, lp]) => { cf[t * 4] += lp; }); return 100 * hqirr(cf); }, unit: '%', places: 2, tol: 0.02,
              wrong: [{ value: Math.round(NOCARRY.net.irr * 1e4) / 100, say: 'That takes off the fees but not the carry.' }] },
            { id: 'f11-pj-8c', type: 'num', kind: 'numerical', prompt: 'What is the fee load: gross IRR less net IRR (percentage points, 2 decimals)?',
              answer: Math.round(PD.fundIII.feeLoadIrr * 1e4) / 100, check: () => { const fees = hFees(), g = Array(41).fill(0), cf = Array(41).fill(0), con = [...G3.map(([t, c]) => [t, c]), ...fees.map((x, k) => [k / 4, x])]; G3.forEach(([t, c, x, m]) => { g[t * 4] -= c; g[x * 4] += c * m; }); con.forEach(([t, a]) => { cf[t * 4] -= a; }); hLP(con, G3.map(([, c, x, m]) => [x, c * m])).forEach(([t, lp]) => { cf[t * 4] += lp; }); return 100 * (hqirr(g) - hqirr(cf)); }, unit: 'points', places: 2, tol: 0.02,
              wrong: [{ value: Math.round((PD.fundIII.gross.moic - PD.fundIII.net.tvpi) * 100) / 100, say: 'That is the gap between the multiples. The fee load here is measured in IRR points.' }] },
          ],
          solution: `Gross, the deals earn ${pc(B3.gross.irr, 2)}% a year (${f2(B3.gross.moic)}×). The LPs pay in $${n(B3.w.contributed, 2)} million and receive $${n(B3.w.lp, 2)} million: a net TVPI of ${f2(B3.net.tvpi)}× and a net IRR of ${pc(B3.net.irr, 2)}%. Fees and carry together take ${(100 * GAP).toFixed(2)} points a year.` },
        { id: 'f11-pj-9', type: 'mc', kind: 'applied',
          prompt: `Set the carry to 0% in the tool: the net IRR becomes ${pc(NOCARRY.net.irr, 2)}%. What does this say about the ${(100 * GAP).toFixed(2)}-point gap?`,
          options: [
            'Carry takes most of it',
            `Fees take about ${(100 * FEE_PART).toFixed(1)} points and carry the rest`,
            'Fees and carry take exactly half each',
            'The gap comes from the preferred return the LPs must receive first',
          ],
          answer: 1,
          feedback: {
            0: `Without carry the net IRR is still ${(100 * FEE_PART).toFixed(2)} points below gross, so fees take more of the gap than carry does.`,
            2: 'The split is not even; compute it from the two IRRs.',
            3: 'The preferred return decides when carry is paid; it does not take money from the LPs.',
          },
          solution: `Fees alone take the IRR from ${pc(B3.gross.irr, 2)}% to ${pc(NOCARRY.net.irr, 2)}%, ${(100 * FEE_PART).toFixed(2)} points; carry takes the remaining ${(100 * (GAP - FEE_PART)).toFixed(2)}. Fees are paid whether or not the deals succeed, so in a weaker case they would take a larger share of a smaller gross return: negotiate the fee (a lower step-down rate, fees on invested capital) as well as the carry.` },
      ],
    },
    {
      id: 'smoothing', title: 'Unsmooth Fund II’s returns',
      html: 'Calder Ridge also reports Fund II’s quarterly returns, from its own NAV marks (SIMULATED here). Marks lag the market, so the series is smoothed: estimate the smoothing from its first-order autocorrelation, unsmooth it, and see how volatile Fund II really is.',
      tool: { kind: 'widget', widget: TOOLS.smoothing },
      items: [
        { id: 'f11-pj-10', type: 'num', kind: 'numerical',
          prompt: 'What is the first-order autocorrelation of Fund II’s reported quarterly returns (2 decimals)?',
          answer: Math.round(RHO * 100) / 100, check: () => { const m = sum(REP) / REP.length; let a = 0, b = 0; REP.forEach((x, t) => { b += (x - m) ** 2; if (t) a += (x - m) * (REP[t - 1] - m); }); return a / b; }, unit: '', places: 2, tol: 0.005,
          wrong: [{ value: 0, say: 'Returns from honest market prices would be close to uncorrelated; these are NAV marks, and they are not.' }],
          solution: `ρ = Σ (r*ₜ − r̄)(r*ₜ₋₁ − r̄) ÷ Σ (r*ₜ − r̄)² = ${f2(RHO)}: each quarter’s report carries over about ${pc(RHO, 0)}% of the last. Market-priced returns have an autocorrelation near zero.` },
        { id: 'f11-pj-11', type: 'steps', kind: 'numerical',
          prompt: 'Annualise volatilities as the quarterly standard deviation (sample) × 2.',
          steps: [
            { id: 'f11-pj-11a', type: 'num', kind: 'numerical', prompt: 'What is the volatility of the reported returns (% a year, 2 decimals)?',
              answer: Math.round(VOL_REP * 1e4) / 100, check: () => { const m = sum(REP) / REP.length; return 200 * Math.sqrt(sum(REP.map((x) => (x - m) ** 2)) / (REP.length - 1)); }, unit: '%', places: 2, tol: 0.01,
              wrong: [{ value: Math.round(VOL_REP / 2 * 1e4) / 100, say: 'That is the quarterly figure. Multiply by √4 = 2 for a year.' }] },
            { id: 'f11-pj-11b', type: 'num', kind: 'numerical', prompt: `Unsmooth with ρ equal to the autocorrelation you found. What is the volatility of the unsmoothed returns (% a year, 2 decimals)?`,
              answer: Math.round(VOL_UNS * 1e4) / 100, check: () => { const m0 = sum(REP) / REP.length; let a = 0, b = 0; REP.forEach((x, t) => { b += (x - m0) ** 2; if (t) a += (x - m0) * (REP[t - 1] - m0); }); const r = a / b; const u = REP.slice(1).map((x, t) => (x - r * REP[t]) / (1 - r)); const m = sum(u) / u.length; return 200 * Math.sqrt(sum(u.map((x) => (x - m) ** 2)) / (u.length - 1)); }, unit: '%', places: 2, tol: 0.01,
              wrong: [{ value: Math.round(VOL_REP * VOL_RATIO_FORMULA * 1e4) / 100, say: 'That applies the textbook ratio √((1 + ρ) ÷ (1 − ρ)), which assumes the true returns are uncorrelated. Unsmooth the series itself and measure it.' }] },
          ],
          solution: `Reported: ${pc(VOL_REP, 2)}% a year. Unsmoothed with ρ = ${f2(RHO)}: ${pc(VOL_UNS, 2)}% a year, ${f2(VOL_UNS / VOL_REP)} times as much. (The shortcut √((1 + ρ) ÷ (1 − ρ)) gives ${f2(VOL_RATIO_FORMULA)}×.)` },
        { id: 'f11-pj-12', type: 'mc', kind: 'conceptual',
          prompt: 'Calder Ridge’s pitch book shows a Sharpe ratio for Fund II computed on its reported quarterly returns. What is the right response?',
          options: [
            'Accept it: the returns are net of fees',
            'Ask for monthly returns instead',
            'Recompute it on unsmoothed returns',
            'Ignore risk, since the fund is held to maturity',
          ],
          answer: 2,
          feedback: {
            0: 'Being net of fees does not stop the volatility from being understated.',
            1: 'Monthly marks would be smoothed in the same way.',
            3: 'Northfield bears the risk through its weight in buyouts, its liquidity and its spending, whatever its holding period.',
          },
          solution: `Smoothing roughly halves the volatility, so the Sharpe ratio on reported returns is about double what the fund’s risk justifies. On unsmoothed returns (${pc(VOL_UNS)}% a year) the risk is that of leveraged equity, and that is the figure an allocation should use.` },
      ],
    },
    {
      id: 'pacing', title: 'Size the commitment',
      html: 'Northfield is overweight buyouts today. A Fund III commitment adds to calls over the next few years, while the existing funds keep paying out. Use the pacing model to find the largest commitment that keeps the buyout weight at or below the 15% target from year 3 on, and check what it does to liquidity in a stress year.',
      tool: { kind: 'widget', widget: TOOLS.pacing },
      items: [
        { id: 'f11-pj-13', type: 'num', kind: 'applied',
          prompt: `With $${NP.otherCommitments} million of other buyout commitments every year, what is the largest Fund III commitment that keeps buyouts at or below ${pc(NP.target, 0)}% of total assets from year ${NP.firstYearAtTarget} on ($ millions, 2 decimals)?`,
          answer: Math.round(PD.pacing.maxCommitment * 100) / 100, check: () => bisect((c) => Math.max(...hWeights(c).slice(2)) - 0.15, 0, 600), unit: '$ million', places: 2, tol: 0.05,
          wrong: [{ value: Math.round(maxFor(0) * 100) / 100, say: 'That leaves out the $50 million of other commitments made every year. They take up part of the room under the target.' }],
          solution: `With no Fund III commitment the weight runs ${PLAN0.weights.slice(0, 4).map((w) => pc(w)).join('%, ')}% … over years 1–4. The binding year is year ${NP.firstYearAtTarget}: a commitment of $${n(MAXC, 2)} million brings it exactly to ${pc(NP.target, 0)}%. Years 1 and 2 are above it (${pc(PLAN.weights[0])}% and ${pc(PLAN.weights[1])}%): the existing funds’ NAV is already close to 15% and still growing, which is why the target is set from year 3.` },
        { id: 'f11-pj-14', type: 'num', kind: 'numerical',
          prompt: 'With that commitment, what is the buyout weight in year 10 (%, 2 decimals)?',
          answer: Math.round(PLAN.weights.at(-1) * 1e4) / 100, check: () => 100 * hWeights(bisect((c) => Math.max(...hWeights(c).slice(2)) - 0.15, 0, 600))[9], unit: '%', places: 2, tol: 0.02,
          wrong: [{ value: NP.target * 100, say: 'The constraint holds the weight at or below 15%; it does not hold it at 15%. Run the plan to year 10.' }],
          solution: `${pc(PLAN.weights.at(-1), 2)}%. As the existing funds pay out, $${NP.otherCommitments} million a year of new commitments is too little to replace them: holding buyouts near 15% in year 10 with no Fund III would need about $${n(OTHER_FOR_TARGET)} million a year. A pacing plan sizes this year’s commitment and the years after it together.` },
        { id: 'f11-pj-15', type: 'num', kind: 'applied',
          prompt: `In the stress year (public equity −30%, ${pc(S.callShare, 0)}% of unfunded commitments called, distributions of ${pc(S.distributionShare, 0)}% of private assets), what is Northfield’s liquidity coverage with the Fund III commitment added to its unfunded commitments (×, 2 decimals)?`,
          answer: Math.round(COVER * 100) / 100, check: () => 818.76 / (102.6 + 0.35 * (500 + bisect((c) => Math.max(...hWeights(c).slice(2)) - 0.15, 0, 600)) - 0.05 * 1008), unit: '×', places: 2, tol: 0.005,
          wrong: [{ value: Math.round(COVER0 * 100) / 100, say: 'That leaves out the Fund III commitment. Its uncalled amount can be called in the stress year like any other.' }],
          solution: `Needs: spending $${n(NF.spending, 1)} million + calls ${pc(S.callShare, 0)}% × $${n(NF.unfunded + MAXC, 2)} million − distributions $${n(S.distributionShare * NF.privateValue, 1)} million = $${n(LQ.available / COVER, 2)} million, against $${n(LQ.available, 2)} million of liquid assets after the shock: ${f2(COVER)}×, down from ${f2(COVER0)}×. Liquidity does not limit the commitment; the overweight does.` },
        { id: 'f11-pj-16', type: 'mc', kind: 'applied',
          prompt: 'The analyst’s draft recommends committing $150 million to Fund III, “to keep Northfield’s relationship with a top manager”. What does the pacing model say?',
          options: [
            'It is fine, since the weight falls in later years anyway',
            'It would keep buyouts above the 15% target from year 3, so the committee would be choosing to stay overweight',
            'It would make the stress-year coverage fall below 1×',
            'It cannot be judged without Fund III’s final size',
          ],
          answer: 1,
          feedback: {
            0: `The plan stays above target in year 3: the tool shows ${pc(peakFrom3(plan(150)), 2)}% at $150 million.`,
            2: `Coverage would still be ${f2(cover(150))}×.`,
            3: 'Northfield’s weight depends on its own commitment, not on how large the fund becomes.',
          },
          solution: `At $150 million the weight from year 3 peaks at ${pc(peakFrom3(plan(150)), 2)}%, above the 15% target, while liquidity coverage stays at ${f2(cover(150))}×. A relationship may be worth something, but the committee should know it is buying it with an overweight; a smaller commitment, or a larger one paired with a sale of older buyout stakes, would square the two.` },
      ],
    },
    {
      id: 'memo', title: 'Recommend to the investment committee',
      html: 'Write the memo the chief investment officer will take to the committee. Lead with the recommendation and the amount, give the numbers behind it, and say what Northfield should ask Calder Ridge for.',
      items: [
        { id: 'f11-pj-17', type: 'short', kind: 'applied',
          prompt: 'Write the memo to Northfield’s investment committee on Calder Ridge Fund III (250–350 words).',
          rubric: [
            'Leads with a clear recommendation and an amount tied to the pacing result (about $65 million, not more), and says why the amount is limited by the buyout overweight rather than by liquidity.',
            'Judges the track record net to LPs: Fund I’s 12.1% IRR, 1.69× TVPI and a KS-PME of 1.28 against the SIMULATED index; Fund II’s higher figures resting mostly (about 81%) on unrealised marks.',
            'Explains that the subscription line adds about 2.4 points to Fund II’s IRR without improving its multiple, and asks for returns without the line.',
            'Turns the gross case into net: about 18.1% gross to 13.3% net, with fees taking more of the gap than carry, and notes that the case itself is the manager’s.',
            'Uses the unsmoothed volatility (about 25%, twice the reported 12.6%) when judging risk.',
            'Notes that $50 million a year of other commitments lets buyouts drift well below target later, so the pacing plan needs revisiting.',
          ],
          model: `<b>Recommendation.</b> Commit $65 million to Fund III, not more, and ask Calder Ridge for its returns without the subscription line and for a lower fee after the investment period. <b>Track record.</b> Fund I has returned ${pc(T1.irr)}% a year net, ${f2(T1.m.tvpi)}× with a DPI of ${f2(T1.m.dpi)}, and beat the (SIMULATED) market index on the same timing: KS-PME ${f2(T1.ks)}, direct alpha ${pc(T1.da)}% a year. Fund II looks better, ${pc(T2L.irr)}% and ${f2(T2L.m.tvpi)}×, but ${pc(T2L.m.unrealisedShare, 0)}% of its value is the manager’s own marks, and a ${pc(MD_MATCH, 0)}% cut in them would bring its multiple down to Fund I’s. Its subscription line adds ${(100 * BOOST).toFixed(1)} points to its IRR while lowering its multiple; we should compare managers on multiples and PMEs. <b>Fund III.</b> If the pitch book’s deals come good, they earn ${pc(B3.gross.irr)}% gross; after fees of $${n(B3.fees)} million and carry of about $${n(B3.w.gp)} million, we would earn ${pc(B3.net.irr)}% (${f2(B3.net.tvpi)}×). Fees take ${(100 * FEE_PART).toFixed(1)} of the ${(100 * GAP).toFixed(1)} points, and they are paid whether or not the deals succeed. <b>Risk.</b> Fund II’s reported returns are smoothed (autocorrelation ${f2(RHO)}); unsmoothed, its volatility is ${pc(VOL_UNS)}% a year, not ${pc(VOL_REP)}%. <b>Sizing.</b> Buyouts are ${pc(NF.byClass.buyouts.value / NF.total)}% of the portfolio against a 15% target. With $${NP.otherCommitments} million a year of other commitments, $${n(MAXC)} million is the most that keeps buyouts at or below target from year 3; liquidity in a stress year would still be ${f2(COVER)}× covered. The plan lets buyouts fall to ${pc(PLAN.weights.at(-1))}% by year 10, so next year’s pacing review should raise the yearly commitments rather than this one.` },
      ],
    },
  ],
  rubric: [
    'The track record is measured net to the LPs, with PMEs against the index on the same dates, and the unrealised share and the subscription line’s effect are stated.',
    'Fund III’s gross case is turned into net returns with the fees and the waterfall built from the terms, and the gap is split between fees and carry.',
    'The reported returns are unsmoothed with a ρ estimated from the series, and the unsmoothed volatility is used to judge risk.',
    'The commitment is sized with the pacing model against the target from year 3, with the stress-year liquidity checked.',
    'The memo recommends an amount the numbers support and says what to ask the manager for.',
  ],
  verify() {
    return [
      ['rebuild: Fund I IRR equals the case', T1.irr, PD.fundI.irr, 1e-12],
      ['rebuild: Fund I TVPI equals the case', T1.m.tvpi, PD.fundI.m.tvpi, 1e-12],
      ['rebuild: Fund I KS-PME equals the case', T1.ks, PD.fundI.ks, 1e-12],
      ['rebuild: Fund I direct alpha equals the case', T1.da, PD.fundI.da, 1e-12],
      ['rebuild: Fund II IRR equals the case', T2.irr, PD.fundII.irr, 1e-12],
      ['rebuild: Fund II with line IRR equals the case', T2L.irr, PD.fundII.withLine.irr, 1e-12],
      ['rebuild: Fund II with line TVPI equals the case', T2L.m.tvpi, PD.fundII.withLine.m.tvpi, 1e-12],
      ['rebuild: owed to the line equals the case', T2L.owed, PD.fundII.lineOwed, 1e-9],
      ['rebuild: Fund III fees equal the case', B3.fees, PD.fundIII.fees, 1e-9],
      ['rebuild: Fund III net IRR equals the case', B3.net.irr, PD.fundIII.net.irr, 1e-12],
      ['rebuild: Fund III carry equals the case', B3.w.gp, PD.fundIII.carry, 1e-9],
      ['rebuild: pacing maximum equals the case', MAXC, PD.pacing.maxCommitment, 1e-6],
      ['rebuild: ρ equals the case', RHO, PD.fundIIReturns.rho, 1e-12],
      ['track: Fund I net IRR', T1.irr, 0.1208, 5e-5],
      ['track: Fund I gross deal IRR', GROSS1, 0.1657, 5e-5],
      ['track: Fund I TVPI', T1.m.tvpi, 1.69, 0.005],
      ['track: Fund I DPI', T1.m.dpi, 1.55, 0.005],
      ['track: Fund I KS-PME', T1.ks, 1.28, 0.005],
      ['track: Fund I direct alpha', T1.da, 0.0521, 5e-5],
      ['track: Fund II IRR without the line', T2.irr, 0.1483, 5e-5],
      ['track: Fund II IRR with the line', T2L.irr, 0.1725, 5e-5],
      ['track: Fund II DPI with the line', T2L.m.dpi, 0.36, 0.005],
      ['track: Fund II TVPI with the line', T2L.m.tvpi, 1.94, 0.005],
      ['track: Fund II TVPI without the line', T2.m.tvpi, 2.04, 0.005],
      ['track: Fund II unrealised share', T2L.m.unrealisedShare, 0.813, 5e-4],
      ['track: line IRR boost', BOOST, 0.0242, 5e-5],
      ['track: markdown matching Fund I’s TVPI', MD_MATCH, 0.172, 5e-3],
      ['fund3: fees', B3.fees, 185.55, 0.005],
      ['fund3: carry', B3.w.gp, 289.32, 0.005],
      ['fund3: carry at 20% of LP profit', 0.2 * (F3_PROCEEDS - F3_COST - B3.fees), 288.89, 0.005],
      ['fund3: gross IRR', B3.gross.irr, 0.1810, 5e-5],
      ['fund3: net IRR', B3.net.irr, 0.1328, 5e-5],
      ['fund3: net TVPI', B3.net.tvpi, 1.75, 0.005],
      ['fund3: fee load', GAP, 0.0482, 5e-5],
      ['fund3: net IRR with no carry', NOCARRY.net.irr, 0.1531, 5e-5],
      ['fund3: exits a year later, net IRR lower', DELAY1.net.irr < B3.net.irr ? 1 : 0, 1, 0],
      ['smoothing: ρ', RHO, 0.60, 0.005],
      ['smoothing: reported volatility', VOL_REP, 0.1261, 5e-5],
      ['smoothing: unsmoothed volatility', VOL_UNS, 0.2518, 5e-5],
      ['pacing: maximum commitment', MAXC, 66.15, 0.005],
      ['pacing: year-3 weight at the maximum', PLAN.weights[2], 0.15, 1e-6],
      ['pacing: year-10 weight at the maximum', PLAN.weights.at(-1), 0.0975, 5e-5],
      ['pacing: stress coverage with Fund III', COVER, 3.27, 0.005],
      ['pacing: stress coverage without Fund III', COVER0, 3.60, 0.005],
      ['pacing: $150m keeps the weight above target from year 3', peakFrom3(plan(150)) > NP.target ? 1 : 0, 1, 0],
    ];
  },
};
