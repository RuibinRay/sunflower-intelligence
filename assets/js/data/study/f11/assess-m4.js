// assess-m4.js — F11 module 4 test: Risk, bias and allocation (smoothed-returns-and-biases, due-diligence-and-allocation).
// No hints; full solutions shown on review. Northfield’s buyout returns (SIMULATED), its smoothing parameter, its
// private and total assets and its stress-year liquidity are the case’s (fictional); the property fund, the hedge fund,
// the $80 million commitment and every other figure are fictional and introduced here.
import { QUARTERS, QSERIES, SMOOTHING, DERIVED } from './case.js?v=49';
import * as AL from '../../../core/alts.js?v=49';

const pc = (x, d = 1) => (x * 100).toFixed(d);
const f2 = (x) => x.toFixed(2);
const usd = (x, d = 0) => x.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const sgn = (x, d = 2) => `${x < 0 ? '−' : ''}${Math.abs(x).toFixed(d)}`;

// Northfield’s buyouts in the first quarter of 2022 (SIMULATED), unsmoothed
const iQ = QUARTERS.indexOf('2022-Q1'), RHO = SMOOTHING.pe;
const rNow = Math.round(QSERIES.peReported[iQ] * 1e4) / 100, rPrev = Math.round(QSERIES.peReported[iQ - 1] * 1e4) / 100;
const bUns = (rNow - RHO * rPrev) / (1 - RHO);
const bNext = RHO * rNow;   // the next quarter’s report if the true return were zero
// how much of a one-off fall a smoothed series has shown after n quarters
const SH = { rho: 0.6, fall: 0.2, n: 4 };
const shShown = 1 - SH.rho ** SH.n;
const shCompounded = 1 - Array.from({ length: SH.n }, (_, k) => 1 - SH.fall * (1 - SH.rho) * SH.rho ** k).reduce((a, x) => a * x, 1);
// a Takahashi–Alexander commitment with a yield
const TA = { commitment: 80, contributionRates: [0.3, 0.4, 0.5, 0.5, 0.5, 1], growth: 0.08, bow: 3, yield: 0.04, life: 10 };
const taRun = AL.takahashiAlexander({ ...TA, years: 6 });
const taNoYield = AL.takahashiAlexander({ ...TA, yield: 0, years: 3 });
const taFirstYear = taRun.rows.find((r) => (r.t / TA.life) ** TA.bow > TA.yield).t;
// Northfield’s denominator effect: the public fall that makes private assets half the portfolio
const NF = DERIVED.northfield, privateShock = -0.05;
const pubValue = NF.total - NF.privateValue;
const needFall = NF.privateValue * (1 + privateShock) / pubValue - 1;
const needFallFlat = NF.privateValue / pubValue - 1;
// Northfield’s stress year: the share of unfunded commitments that could be called before coverage reaches 2×
const LQ = NF.liquidity, distShare = 0.05, coverTo = 2;
const maxCall = (LQ.available / coverTo - NF.spending + distShare * NF.privateValue) / NF.unfunded;
const maxCallNoDist = (LQ.available / coverTo - NF.spending) / NF.unfunded;
const maxCallOne = (LQ.available - NF.spending + distShare * NF.privateValue) / NF.unfunded;

export const items = [
  {
    id: 'f11-m4-1', lesson: 'smoothed-returns-and-biases', type: 'steps', kind: 'numerical',
    prompt: `Northfield’s buyout portfolio reported returns of ${sgn(rPrev)}% for the fourth quarter of 2021 and ${sgn(rNow)}% for the first quarter of 2022 (NAV-based, SIMULATED). Take the case’s smoothing parameter for buyouts, ρ = ${f2(RHO)}, so that each reported return is ${f2(1 - RHO)} × the true return + ${f2(RHO)} × the previous reported return.`,
    steps: [
      { id: 'f11-m4-1a', type: 'num', kind: 'numerical', prompt: 'What is the unsmoothed (true) return for the first quarter of 2022 (%, 2 decimals)?',
        answer: Math.round(bUns * 100) / 100, check: () => (-9.62 - 0.5 * 1.25) / 0.5, unit: '%', places: 2, tol: 0.01,
        wrong: [
          { value: Math.round((rNow - RHO * rPrev) * 100) / 100, say: 'That leaves out the division by 1 − ρ: the reported return shows only half of each quarter’s true return.' },
          { value: Math.round((rNow + RHO * rPrev) / (1 - RHO) * 100) / 100, say: 'Subtract ρ times last quarter’s reported return: that part of this quarter’s figure is last quarter’s news carried forward.' },
        ] },
      { id: 'f11-m4-1b', type: 'num', kind: 'numerical', prompt: 'Suppose the true return in the second quarter of 2022 were zero. What return would the portfolio report for that quarter (%, 2 decimals)?',
        answer: Math.round(bNext * 100) / 100, check: () => 0.5 * 0 + 0.5 * -9.62, unit: '%', places: 2, tol: 0.01,
        wrong: [
          { value: 0, say: 'The reported return carries over ρ times the previous reported return, so a quarter in which nothing happens still shows a loss.' },
          { value: Math.round(RHO * bUns * 100) / 100, say: 'The carry-over is ρ times the previous reported return, not the previous true return.' },
        ] },
    ],
    solution: `True return = (r*<sub>t</sub> − ρ r*<sub>t−1</sub>) ÷ (1 − ρ) = (${sgn(rNow)} − ${f2(RHO)} × ${sgn(rPrev)}) ÷ ${f2(1 - RHO)} = ${sgn(bUns)}%. The reported ${sgn(rNow)}% shows only half of the quarter’s loss. With a flat second quarter the report would be ${f2(1 - RHO)} × 0 + ${f2(RHO)} × ${sgn(rNow)} = ${sgn(bNext)}%: the rest of the loss seeps into the following quarters’ reports, which is why smoothed returns are autocorrelated.`,
  },
  {
    id: 'f11-m4-2', lesson: 'smoothed-returns-and-biases', type: 'num', kind: 'numerical',
    prompt: `A property fund’s (fictional) appraisals smooth with ρ = ${f2(SH.rho)}: each quarter’s reported return is ${f2(1 - SH.rho)} × the true return + ${f2(SH.rho)} × last quarter’s reported return. In one quarter the true value of its buildings falls ${pc(SH.fall, 0)}%, and it is then flat. Counting the quarter of the fall, what do the first ${SH.n} reported quarterly returns add up to, as a share of the ${pc(SH.fall, 0)}% fall (%, 2 decimals)?`,
    answer: Math.round(shShown * 1e4) / 100, check: () => (1 - 0.6 ** 4) * 100, unit: '%', places: 2, tol: 0.01,
    wrong: [
      { value: Math.round((1 - SH.rho) * 1e4) / 100, say: 'That is only the first quarter’s share. Each later quarter reports another part of what is left.' },
      { value: Math.round(SH.rho ** SH.n * 1e4) / 100, say: 'That is the share still unreported after four quarters.' },
      { value: Math.round((1 - SH.rho ** (SH.n - 1)) * 1e4) / 100, say: 'That counts three quarters. The quarter of the fall is the first of the four.' },
      { value: Math.round(shCompounded / SH.fall * 1e4) / 100, say: 'That compounds the four reported returns into a fall in value. The question asks for their sum.' },
    ],
    solution: `The first report shows ${f2(1 - SH.rho)} of the fall; each later one shows ${f2(1 - SH.rho)} of what is still unreported, so after n quarters 1 − ${f2(SH.rho)}<sup>n</sup> has appeared: 1 − ${f2(SH.rho)}⁴ = ${pc(shShown, 2)}%. Smoothing does not hide a loss for ever; it spreads it out, so the reported series lags the market and looks less volatile than the assets.`,
  },
  {
    id: 'f11-m4-3', lesson: 'smoothed-returns-and-biases', type: 'mc', kind: 'conceptual',
    prompt: 'A hedge fund joins a database in 2026, and its manager adds the fund’s returns back to 2021. Why does this practice tend to push the database’s average return up?',
    options: [
      'The returns added are always reported gross of fees, so they look better than the rest',
      'Managers start reporting after a good run, and bring that run with them',
      'Older returns are higher because markets were generally stronger in the past',
      'The database must restate the fund’s losses as gains',
    ],
    answer: 1,
    feedback: {
      0: 'Databases ask for net returns, before and after joining; fees are not the problem.',
      2: 'Market conditions vary; the bias comes from which funds choose to report, and when.',
      3: 'Nothing is restated: the history is genuine, but it is selected.',
    },
    solution: 'Reporting to a database is voluntary. A manager with a poor start never joins; one with a good start joins and brings its history along (backfill, or instant history). The added years are a selected sample of good ones, so they lift the average; analysts drop each fund’s returns before its joining date to remove the bias.',
  },
  {
    id: 'f11-m4-4', lesson: 'due-diligence-and-allocation', type: 'steps', kind: 'numerical',
    prompt: `An $${TA.commitment} million commitment to a fictional buyout fund is modelled with Takahashi–Alexander: ${TA.contributionRates.slice(0, 3).map((r) => pc(r, 0)).join('%, ')}% of the uncalled amount is called in years 1, 2 and 3; assets grow ${pc(TA.growth, 0)}% a year; the life is ${TA.life} years and the bow ${TA.bow}; and the fund pays out at least ${pc(TA.yield, 0)}% of its grown NAV each year (its yield). Year 1 calls $${f2(taRun.rows[0].contribution)} million and distributes nothing.`,
    steps: [
      { id: 'f11-m4-4a', type: 'num', kind: 'numerical', prompt: 'What does the fund distribute in year 3 ($ millions, 2 decimals)?',
        answer: Math.round(taRun.rows[2].distribution * 100) / 100,
        check: () => { const n1 = 24, n2 = n1 * 1.08 * 0.96 + 0.4 * 56; return 0.04 * n2 * 1.08; }, unit: '$ million', places: 2, tol: 0.01,
        wrong: [{ value: Math.round(taNoYield.rows[2].distribution * 100) / 100, say: 'That uses the bow formula alone, (3 ÷ 10)³ = 2.7%. The yield sets a floor of 4%.' }] },
      { id: 'f11-m4-4b', type: 'num', kind: 'numerical', prompt: 'In which year does the bow formula first pay out more than the yield?',
        answer: taFirstYear, check: () => Math.ceil(10 * 0.04 ** (1 / 3)), unit: 'year', places: 0, tol: 0.5,
        wrong: [{ value: taFirstYear - 1, say: '(3 ÷ 10)³ = 2.7%, still below the 4% yield. Try year 4: (4 ÷ 10)³ = 6.4%.' }] },
      { id: 'f11-m4-4c', type: 'num', kind: 'numerical', prompt: 'What is the cumulative net cash flow to the investor at the end of year 3 ($ millions, 2 decimals; enter an outflow as negative)?',
        answer: Math.round(taRun.rows[2].cumulativeNet * 100) / 100,
        check: () => { const n1 = 24, d2 = 0.04 * 24 * 1.08, n2 = 24 * 1.08 - d2 + 22.4, d3 = 0.04 * n2 * 1.08; return -(24 + 22.4 + 16.8) + d2 + d3; }, unit: '$ million', places: 2, tol: 0.01,
        wrong: [{ value: -Math.round(taRun.rows.slice(0, 3).reduce((s, r) => s + r.contribution, 0) * 100) / 100, say: 'That counts the calls only. The distributions in years 2 and 3 come back to the investor.' }] },
    ],
    solution: `Calls: ${taRun.rows.slice(0, 3).map((r) => f2(r.contribution)).join(', ')} ($ millions, years 1–3). Distributions are max(${pc(TA.yield, 0)}%, (t ÷ ${TA.life})<sup>${TA.bow}</sup>) of the grown NAV: ${taRun.rows.slice(0, 3).map((r) => f2(r.distribution)).join(', ')}. NAV: ${taRun.rows.slice(0, 3).map((r) => f2(r.nav)).join(', ')}. The bow formula overtakes the yield once (t ÷ 10)³ > 0.04, that is t > 10 × 0.04<sup>1/3</sup> = ${f2(10 * TA.yield ** (1 / TA.bow))}, so from year ${taFirstYear}. After three years the investor is $${f2(-taRun.rows[2].cumulativeNet)} million out of pocket: the bottom of the J-curve is still ahead.`,
  },
  {
    id: 'f11-m4-5', lesson: 'due-diligence-and-allocation', type: 'num', kind: 'applied',
    prompt: `Northfield holds $${usd(NF.privateValue)} million of private assets in a portfolio of $${usd(NF.total)} million. Suppose a crash cuts its private valuations by ${pc(-privateShock, 0)}%. How far would its other assets have to fall for private assets to make up half the portfolio (%, 1 decimal; enter a fall as negative)?`,
    answer: Math.round(needFall * 1000) / 10, check: () => (1008 * 0.95 / 1392 - 1) * 100, unit: '%', places: 1, tol: 0.05,
    wrong: [
      { value: Math.round(needFallFlat * 1000) / 10, say: 'That leaves the private valuations unchanged. They fall 5% too, so the public side must fall further.' },
      { value: Math.round((0.5 - NF.privateShare) / NF.privateShare * -1000) / 10, say: 'That is how far the private share must rise, from 42% to 50%, as a percentage of itself. Set the private assets after the fall equal to the other assets after the fall: 1,008 × 0.95 = 1,392 × (1 + x).' },
    ],
    solution: `Private assets fall to ${usd(NF.privateValue)} × 0.95 = $${usd(NF.privateValue * 0.95, 1)} million. They are half the portfolio when the other $${usd(pubValue)} million falls to the same amount: 1 + x = ${usd(NF.privateValue * 0.95, 1)} ÷ ${usd(pubValue)}, x = ${sgn(needFall * 100, 1)}%. In practice the private funds’ calls and distributions over the same period would move the figure too.`,
  },
  {
    id: 'f11-m4-6', lesson: 'due-diligence-and-allocation', type: 'mc', kind: 'applied',
    prompt: 'An analyst puts the reported, appraisal-based returns of a core property fund (fictional) into a mean–variance optimiser alongside listed shares and bonds. What will the optimiser probably do?',
    options: [
      'Put far too much into the property fund, because its risk and its correlation with shares look much lower than they are',
      'Put too little into the property fund, because appraisals overstate its risk',
      'Allocate correctly, since appraisals are made by independent valuers',
      'Leave the property fund out, because quarterly data cannot be used',
    ],
    answer: 0,
    feedback: {
      1: 'Appraisals smooth returns, so they understate risk, not overstate it.',
      2: 'Independent valuers still base each appraisal partly on the last one and on past sales: the smoothing remains.',
      3: 'Quarterly returns can be used; the problem is that the reported ones are smoothed.',
    },
    solution: 'Smoothed returns show low volatility and low correlation with listed assets, so the optimiser sees a high-return, low-risk diversifier and loads up on it. Unsmooth the returns first (and set limits for liquidity), or the allocation will rest on risk that is not there.',
  },
  {
    id: 'f11-m4-7', lesson: 'due-diligence-and-allocation', type: 'num', kind: 'applied',
    prompt: `In Northfield’s stress year its public equity falls 30%, bonds gain 3% and cash is unchanged, leaving $${usd(LQ.available, 2)} million of liquid assets. It spends $${usd(NF.spending, 1)} million, and its funds distribute ${pc(distShare, 0)}% of its $${usd(NF.privateValue)} million of private assets. What share of its $${usd(NF.unfunded)} million of unfunded commitments could be called that year before its liquidity coverage fell to ${coverTo}.0× (%, 1 decimal)?`,
    answer: Math.round(maxCall * 1000) / 10, check: () => (818.76 / 2 - 102.6 + 0.05 * 1008) / 500 * 100, unit: '%', places: 1, tol: 0.05,
    wrong: [
      { value: Math.round(maxCallNoDist * 1000) / 10, say: 'That leaves out the distributions. Cash coming back from the funds reduces what must be paid from liquid assets.' },
      { value: Math.round(maxCallOne * 1000) / 10, say: 'That is the share at which coverage falls to 1.0×. The test here is 2.0×.' },
    ],
    solution: `Coverage = liquid assets ÷ (spending + calls − distributions). For 2.0×: ${usd(LQ.available, 2)} ÷ 2 = ${usd(LQ.available / 2, 2)} = ${usd(NF.spending, 1)} + calls − ${usd(distShare * NF.privateValue, 1)}, so calls = $${usd(LQ.available / 2 - NF.spending + distShare * NF.privateValue, 2)} million, ${pc(maxCall)}% of the unfunded commitments: about twice the 35% the case’s stress year assumes. Northfield has room to commit more, provided the liquid assets stay where they are.`,
  },
  {
    id: 'f11-m4-8', lesson: 'due-diligence-and-allocation', type: 'order', kind: 'conceptual',
    prompt: 'Put the steps of building a commitment plan for a private asset class in order.',
    items: [
      'Set the target weight and the range around it',
      'Project the existing funds’ calls, distributions and NAV',
      'Choose yearly commitments that bring the weight to target without overshooting',
      'Stress-test liquidity: calls, spending and a market fall in the same year',
      'Rerun the plan each year with the funds’ actual NAVs and cash flows',
    ],
    solution: 'The target comes first; then the funds already held, which will call and distribute whatever Northfield does; then the new commitments that fill the gap over time; then the test that the plan survives a bad year; and finally the annual update, because no model of private-fund cash flows stays right for long.',
  },
  {
    id: 'f11-m4-9', lesson: 'smoothed-returns-and-biases', type: 'fill', kind: 'conceptual',
    prompt: 'Complete the comparison of a smoothed return series with the true returns behind it.',
    text: 'Compared with the true returns, the smoothed series has [[0]] volatility, a [[1]] correlation with the stock market, and [[2]] average return over a long period. Its first-order autocorrelation is [[3]].',
    blanks: [
      { options: ['lower', 'higher', 'the same'], answer: 0 },
      { options: ['higher', 'lower', 'unchanged'], answer: 1 },
      { options: ['a higher', 'a lower', 'roughly the same'], answer: 2 },
      { options: ['near zero', 'positive', 'negative'], answer: 1 },
    ],
    solution: 'Smoothing spreads each quarter’s true return over the following quarters. That lowers the volatility and the correlation with markets that move at once, and creates positive autocorrelation; but every return eventually shows up, so the long-run average is about the same.',
  },
  {
    id: 'f11-m4-10', lesson: 'due-diligence-and-allocation', type: 'mc', kind: 'conceptual',
    prompt: 'Why do most endowments commit a steady amount to private funds every year rather than a large sum in a year when prices look low?',
    options: [
      'A commitment is invested over years, so it can’t time one year’s prices',
      'Managers usually charge lower fees to the investors who commit to them every year',
      'Regulators require endowments to commit roughly the same amount to private funds each year',
      'Private-fund returns do not depend on when a fund starts investing',
    ],
    answer: 0,
    feedback: {
      1: 'Fee discounts depend on the size of a commitment, not on its regularity.',
      2: 'There is no such rule; it is a choice.',
      3: 'Returns vary a lot by vintage year; steady commitments are a way of not betting on one.',
    },
    solution: 'Vintage years differ widely, and no one reliably knows in advance which will be good; besides, a fund invests its commitments over about five years, so a commitment cannot lock in one year’s prices. Committing steadily diversifies across vintages and keeps the private weight close to target.',
  },
];
