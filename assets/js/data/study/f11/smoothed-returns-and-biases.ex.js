// smoothed-returns-and-biases.ex.js — F11 · Smoothed returns, survivorship and selection bias: widgets, practice and the
// knowledge check. Figures from case.js (QUARTERS, QSERIES and SERIES, all SIMULATED; SMOOTHING; DERIVED.smoothing);
// every num item's `check` recomputes its answer.
import { QUARTERS, QSERIES, SERIES, SMOOTHING, DERIVED as D } from './case.js?v=48';
import * as AL from '../../../core/alts.js?v=48';

const f = (x, d = 1) => x.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const pc = (x, d = 1) => (x * 100).toFixed(d);
const sg = (x, d = 1) => (x < 0 ? `−${pc(-x, d)}` : pc(x, d));
const RE = D.smoothing.re, PE = D.smoothing.pe, SV = D.smoothing.survivorship, BF = D.smoothing.backfill;
const q = (r) => QUARTERS.map((_, k) => r.slice(3 * k, 3 * k + 3).reduce((p, x) => p * (1 + x), 1) - 1);
const qMkt = q(SERIES.market), qBills = q(SERIES.bills);
const corr = (x, y) => { const mx = AL.mean(x), my = AL.mean(y); let sxy = 0, sx = 0, sy = 0; x.forEach((v, i) => { sxy += (v - mx) * (y[i] - my); sx += (v - mx) ** 2; sy += (y[i] - my) ** 2; }); return sxy / Math.sqrt(sx * sy); };
const r2 = (x) => Math.round(x * 10000) / 100;   // a return as a percentage to 2 dp, for charts

// one explorer for either smoothed series: unsmooth with the chosen ρ and compare with the reported and true series
const explorer = ({ title, intro, rep, tru, rhoKnown, label }) => ({
  type: 'formula', title, intro,
  inputs: [{ id: 'rho', label: 'Smoothing parameter ρ used to unsmooth', min: 0, max: 0.8, step: 0.05, value: rhoKnown, fmt: 'num' }],
  compute: (v) => {
    const rho = v.rho, uns = AL.geltnerUnsmooth(rep, rho);
    const volR = AL.sd(rep) * 2, volU = AL.sd(uns) * 2, volT = AL.sd(tru) * 2;
    const shU = (AL.mean(uns) - AL.mean(qBills.slice(1))) * 4 / volU;
    const cU = corr(uns, qMkt.slice(1)), beta = cU * AL.sd(uns) / AL.sd(qMkt);
    const n = 20, xs = QUARTERS.slice(-n);
    return {
      headline: { label: `${label}: unsmoothed volatility`, value: `${pc(volU)}% a year` },
      rows: [
        ['Reported volatility', `${pc(volR)}% (autocorrelation ${f(AL.autocorr(rep), 2)})`],
        ['True volatility (known only because the data are simulated)', `${pc(volT)}%`],
        ['Reported ÷ unsmoothed volatility', `${f(volR / volU, 2)} (theory √((1 − ρ) ÷ (1 + ρ)) = ${f(Math.sqrt((1 - rho) / (1 + rho)), 2)})`],
        ['Sharpe ratio, unsmoothed', `${f(shU, 2)}`],
        ['Correlation with the market, unsmoothed', `${f(cU, 2)}; beta ${f(beta, 2)}`],
        ['Worst quarter, unsmoothed', `${sg(Math.min(...uns))}%`],
      ],
      note: rho === 0 ? 'At ρ = 0 the “unsmoothed” series is the reported one.' : Math.abs(rho - rhoKnown) < 1e-9 ? `At ρ = ${rhoKnown}, the smoothing parameter the SIMULATED data were built with, the unsmoothed series matches the true one.` : rho > rhoKnown ? 'ρ is above the true smoothing parameter: the unsmoothed series swings more than the true one.' : 'ρ is below the true smoothing parameter: some smoothing is left in.',
      chart: { kind: 'line', x: { label: 'Quarter', values: xs },
        series: [{ name: 'Reported (%)', values: rep.slice(-n).map(r2) }, { name: `Unsmoothed, ρ = ${f(rho, 2)} (%)`, values: uns.slice(-n).map(r2) }, { name: 'True, SIMULATED (%)', values: tru.slice(-n).map(r2) }],
        y: { label: '% a quarter', format: 'num' } },
    };
  },
});

export const widgets = {
  'sb-ashgrove': explorer({ title: 'Ashgrove Core Property Fund: unsmoothing appraisal returns', intro: 'Quarterly returns 2013–2029, SIMULATED (fictional fund). The chart shows the last 20 quarters.', rep: QSERIES.reReported, tru: QSERIES.reTrue.slice(1), rhoKnown: SMOOTHING.re, label: 'Ashgrove' }),
  'sb-buyouts': explorer({ title: 'Northfield’s buyout portfolio: unsmoothing NAV returns', intro: 'Quarterly returns 2013–2029, SIMULATED (fictional portfolio). The chart shows the last 20 quarters.', rep: QSERIES.peReported, tru: QSERIES.peTrue.slice(1), rhoKnown: SMOOTHING.pe, label: 'Buyouts' }),
};

// figures for the exercises, rounded as the prompts show them
const i22 = QUARTERS.indexOf('2022-Q2');
const rNow = Math.round(QSERIES.reReported[i22] * 10000) / 100, rPrev = Math.round(QSERIES.reReported[i22 - 1] * 10000) / 100;
const peVol = Math.round(PE.volUnsmoothed * 1000) / 10, peCorr = Math.round(PE.corrMarketUnsmoothed * 100) / 100, mVol = Math.round(PE.volMarket * 1000) / 10;

export const guided = [
  {
    id: 'f11-sb-g1', type: 'num', kind: 'numerical',
    prompt: 'A fictional property fund reported 3.0% this quarter and 2.0% last quarter. Its smoothing parameter is 0.6. What is this quarter’s unsmoothed return (%)?',
    answer: 4.5, check: () => (3.0 - 0.6 * 2.0) / (1 - 0.6), unit: '%', places: 2, tol: 0.01,
    wrong: [{ value: 1.8, say: 'That subtracts last quarter’s share but forgets to divide by 1 − ρ: only 40% of the true return shows up this quarter.' }, { value: 3.0 / 0.4, say: 'Subtract ρ × last quarter’s reported return before scaling up.' }],
    hints: ['r = (r*ₜ − ρ r*ₜ₋₁) ÷ (1 − ρ).', '(3.0 − 1.2) ÷ 0.4.'],
    solution: 'r = (3.0% − 0.6 × 2.0%) ÷ 0.4 = 1.8% ÷ 0.4 = 4.5%.',
  },
  {
    id: 'f11-sb-g2', type: 'steps', kind: 'numerical',
    prompt: 'A fictional infrastructure fund’s quarterly returns have a first-order autocorrelation of 0.6, and its reported volatility is 6% a year. Assume AR(1) smoothing of uncorrelated true returns.',
    steps: [
      { id: 'f11-sb-g2a', type: 'num', kind: 'numerical', prompt: 'What is the ratio of reported to true volatility?', answer: 0.5, check: () => Math.sqrt((1 - 0.6) / (1 + 0.6)), unit: '', places: 2, tol: 0.005, wrong: [{ value: 0.4, say: 'That is 1 − ρ. The ratio is the square root of (1 − ρ) ÷ (1 + ρ).' }], hints: ['√((1 − ρ) ÷ (1 + ρ)).'] },
      { id: 'f11-sb-g2b', type: 'num', kind: 'numerical', prompt: 'What is the fund’s true volatility (% a year)?', answer: 12, check: () => 6 / Math.sqrt(0.4 / 1.6), unit: '%', places: 1, tol: 0.05, wrong: [{ value: 3, say: 'Divide by the ratio: the true volatility is larger than the reported one.' }], hints: ['True = reported ÷ ratio.'] },
    ],
    solution: 'Ratio √(0.4 ÷ 1.6) = 0.5; true volatility 6% ÷ 0.5 = 12%.',
  },
  {
    id: 'f11-sb-g3', type: 'mc', kind: 'conceptual',
    prompt: 'Which statistic of a long series of appraisal-based returns is least affected by smoothing?',
    options: ['Its correlation with the stock market', 'Its average return', 'Its standard deviation', 'Its worst quarter'],
    answer: 1,
    feedback: { 0: 'Smoothing spreads market shocks over several quarters, so the same-quarter correlation is understated.', 2: 'Averaging successive returns cancels part of each shock, so the standard deviation is understated.', 3: 'A loss spread over several quarters makes each quarter look milder.' },
    hints: ['Smoothing delays returns. What does a delay do to a long-run average?'],
    solution: 'Smoothing moves returns between quarters but does not remove them, so the long-run average is almost unchanged; the risk statistics are what it distorts.',
  },
  {
    id: 'f11-sb-g4', type: 'num', kind: 'numerical',
    prompt: 'A fictional database holds 10 funds with equal histories. The 6 live funds averaged 8% a year; the 4 that closed averaged 2%. What is the survivorship bias of the live-fund average (percentage points)?',
    answer: 2.4, check: () => 8 - (6 * 8 + 4 * 2) / 10, unit: 'percentage points', places: 1, tol: 0.05,
    wrong: [{ value: 6, say: 'That is live minus dead. The bias is live minus all funds.' }, { value: 3, say: 'Weight the two groups by how many funds each has: (6 × 8 + 4 × 2) ÷ 10.' }],
    hints: ['All funds: (6 × 8% + 4 × 2%) ÷ 10.', 'Bias = live average − all-fund average.'],
    solution: 'All funds: (48 + 8) ÷ 10 = 5.6%. Bias = 8% − 5.6% = 2.4 percentage points.',
  },
];

export const independent = [
  {
    id: 'f11-sb-i1', type: 'num', kind: 'applied',
    prompt: `Ashgrove reported ${rPrev.toFixed(2)}% for the first quarter of 2022 and ${sg(rNow / 100, 2)}% for the second. Using the case’s smoothing parameter of ${SMOOTHING.re}, what is the unsmoothed return for the second quarter of 2022 (%)?`,
    answer: (rNow - 0.6 * rPrev) / 0.4, check: () => (rNow - SMOOTHING.re * rPrev) / (1 - SMOOTHING.re), unit: '%', places: 2, tol: 0.02,
    wrong: [{ value: rNow - 0.6 * rPrev, say: 'Divide by 1 − ρ = 0.4 after subtracting last quarter’s share.' }, { value: (rNow + 0.6 * rPrev) / 0.4, say: 'Subtract ρ × last quarter’s reported return; do not add it.' }, { value: rNow / 0.4, say: 'Subtract ρ × last quarter’s reported return before scaling up: much of this quarter’s report is last quarter’s news.' }],
    solution: `(${sg(rNow / 100, 2)}% − 0.6 × ${rPrev.toFixed(2)}%) ÷ 0.4 = ${sg((rNow - 0.6 * rPrev) / 0.4 / 100, 2)}%. Most of the reported gain was the previous quarter’s strong return arriving late; the quarter itself lost money.`,
  },
  {
    id: 'f11-sb-i2', type: 'num', kind: 'numerical',
    prompt: 'A fictional private-credit fund reports a volatility of 6% and a Sharpe ratio of 1.2. Its returns’ first-order autocorrelation is 0.5. Assuming AR(1) smoothing of uncorrelated true returns and an unchanged average return, what is its unsmoothed Sharpe ratio?',
    answer: 1.2 * Math.sqrt(0.5 / 1.5), check: () => { const vol = 6 / Math.sqrt((1 - 0.5) / (1 + 0.5)); return 1.2 * 6 / vol; }, unit: '', places: 2, tol: 0.01,
    wrong: [{ value: 0.6, say: 'Halving would be right for ρ = 0.6. At ρ = 0.5 the ratio is √(0.5 ÷ 1.5).' }, { value: 1.2 / Math.sqrt(0.5 / 1.5), say: 'The true volatility is larger, so the Sharpe ratio falls, not rises.' }],
    solution: `Ratio √(0.5 ÷ 1.5) = ${f(Math.sqrt(1 / 3), 3)}; true volatility 6% ÷ ${f(Math.sqrt(1 / 3), 3)} = ${f(6 / Math.sqrt(1 / 3), 2)}%; Sharpe 1.2 × ${f(Math.sqrt(1 / 3), 3)} = ${f(1.2 * Math.sqrt(1 / 3), 2)}.`,
  },
  {
    id: 'f11-sb-i3', type: 'classify', kind: 'conceptual',
    prompt: 'Which distortion does each describe?',
    items: ['A fund that lost money for two years closes and its history is removed from the database', 'A fund joins a database after three strong years and its earlier returns are added', 'Funds that are closed to new investors stop sending returns to the database', 'A fund marks a bond that has not traded for six weeks at its last traded price', 'An appraiser starts each quarter’s valuation from last quarter’s value'],
    categories: ['Survivorship bias', 'Backfill bias', 'Selection bias', 'Smoothing or stale pricing'],
    answer: [0, 1, 2, 3, 3],
    feedback: { 2: 'Funds choosing whether to report is self-selection; survivorship and backfill are particular forms of it.', 3: 'A price that is not updated is stale; it smooths the fund’s returns.' },
    solution: 'Removing dead funds is survivorship; adding pre-listing history is backfill; voluntary reporting is selection; stale marks and anchored appraisals both smooth returns.',
  },
  {
    id: 'f11-sb-i4', type: 'num', kind: 'numerical',
    prompt: `Unsmoothed, Northfield’s buyout portfolio has a volatility of ${peVol}% and a correlation of ${peCorr.toFixed(2)} with the market, whose volatility is ${mVol}%. What is its beta?`,
    answer: peCorr * peVol / mVol, check: () => peCorr * (peVol / mVol), unit: '', places: 2, tol: 0.01,
    wrong: [{ value: peCorr, say: 'Beta is the correlation scaled by the ratio of the two volatilities.' }, { value: peCorr * mVol / peVol, say: 'The ratio is the portfolio’s volatility over the market’s, not the other way round.' }],
    solution: `β = ${peCorr.toFixed(2)} × ${peVol} ÷ ${mVol} = ${f(peCorr * peVol / mVol, 2)}, against ${f(PE.corrMarketReported * PE.volReported / PE.volMarket, 2)} on the reported returns.`,
  },
  {
    id: 'f11-sb-i5', type: 'mc', kind: 'applied',
    prompt: 'A hedge fund holding thinly traded distressed loans shows monthly returns with an autocorrelation of 0.45, only six losing months in eight years and a Sharpe ratio twice its peers’. What should Northfield do first?',
    options: ['Unsmooth its returns and ask how and by whom the loans are valued', 'Treat the steady record as evidence of skill and invest', 'Reject the fund, because autocorrelation proves fraud', 'Use its reported volatility, since its auditor has signed the accounts'],
    answer: 0,
    feedback: { 1: 'A steady record from illiquid holdings is more likely stale marks than skill.', 2: 'Autocorrelation is a warning about pricing, not proof of fraud; it needs questions, not a verdict.', 3: 'An audit tests year-end values; it does not make monthly marks reflect the market.' },
    solution: 'High autocorrelation in a fund of illiquid assets points to smoothed or stale marks. Unsmooth the returns to see the true risk, and examine the valuation policy in operational due diligence.',
  },
];

export const check = [
  {
    id: 'f11-sb-k1', type: 'mc', kind: 'conceptual',
    prompt: 'Why do appraisal-based property returns show positive first-order autocorrelation?',
    options: ['Property prices trend, so good quarters follow good ones', 'Each valuation leans on the last one and on lagged evidence', 'Rents are paid quarterly, which adds a seasonal pattern', 'Appraisers are required to report returns with a lag of one quarter'],
    answer: 1,
    feedback: { 0: 'Market prices of property, such as listed REITs, show little autocorrelation; the pattern comes from the valuation process.', 2: 'Rent timing does not make one quarter’s return resemble the next.', 3: 'There is no such rule; the lag is a by-product of anchoring and slow evidence.' },
    solution: 'Anchoring on the previous value and using comparables that arrive late spread each market move over several quarters, so successive reported returns are alike.',
  },
  {
    id: 'f11-sb-k2', type: 'num', kind: 'numerical',
    prompt: 'A fictional buyout fund reported 1.5% this quarter and 2.5% last quarter; its smoothing parameter is 0.5. What is this quarter’s unsmoothed return (%)?',
    answer: 0.5, check: () => (1.5 - 0.5 * 2.5) / (1 - 0.5), unit: '%', places: 2, tol: 0.01,
    wrong: [{ value: 0.25, say: 'Divide the remainder by 1 − ρ = 0.5.' }, { value: 5.5, say: 'Subtract ρ × last quarter’s return, do not add it.' }],
    solution: '(1.5% − 0.5 × 2.5%) ÷ 0.5 = 0.25% ÷ 0.5 = 0.5%.',
  },
  {
    id: 'f11-sb-k3', type: 'num', kind: 'numerical',
    prompt: 'A fictional fund’s reported volatility is 4% and its smoothing parameter 0.7. Assuming AR(1) smoothing of uncorrelated true returns, what is its true volatility (%)?',
    answer: 4 / Math.sqrt(0.3 / 1.7), check: () => 4 * Math.sqrt(1.7 / 0.3), unit: '%', places: 2, tol: 0.02,
    wrong: [{ value: 4 / 0.3, say: 'Use √((1 − ρ) ÷ (1 + ρ)), not 1 − ρ.' }, { value: 4 * Math.sqrt(0.3 / 1.7), say: 'The true volatility is larger than the reported one: divide by the ratio.' }],
    solution: `Ratio √(0.3 ÷ 1.7) = ${f(Math.sqrt(0.3 / 1.7), 3)}; true volatility 4% ÷ ${f(Math.sqrt(0.3 / 1.7), 3)} = ${f(4 / Math.sqrt(0.3 / 1.7), 2)}%.`,
  },
  {
    id: 'f11-sb-k4', type: 'num', kind: 'numerical',
    prompt: 'A fictional database has 300 backfilled fund-years averaging 10% and 900 fund-years reported in real time averaging 5%. By how much does including the backfilled years raise the database average (percentage points)?',
    answer: 1.25, check: () => (300 * 10 + 900 * 5) / 1200 - 5, unit: 'percentage points', places: 2, tol: 0.01,
    wrong: [{ value: 5, say: 'That is the gap between the two groups. The bias is the all-years average minus the real-time average.' }, { value: 2.5, say: 'Weight each group by its number of fund-years: 300 of 1,200 are backfilled.' }],
    solution: 'All years: (300 × 10% + 900 × 5%) ÷ 1,200 = 6.25%. Bias = 6.25% − 5% = 1.25 points.',
  },
  {
    id: 'f11-sb-k5', type: 'mc', kind: 'applied',
    prompt: `Northfield is setting its risk budget. Which volatility should it use for Ashgrove Core Property Fund?`,
    options: [`The reported ${pc(RE.volReported)}%, because that is the figure the fund itself actually reported`, `About ${pc(RE.volUnsmoothed, 0)}%, from the unsmoothed returns, tested over a range of ρ`, `The REIT index’s ${pc(RE.volReit)}%, because property is property`, 'Zero, because the fund is held to maturity and never sold'],
    answer: 1,
    feedback: { 0: 'The reported figure reflects the appraisal process and understates the risk by about half.', 2: 'Listed REITs carry more leverage and different sectors; they are a check, not a substitute.', 3: 'Not selling does not remove the risk that the buildings are worth less; it only delays seeing it.' },
    solution: `Unsmoothing gives about ${pc(RE.volUnsmoothed, 0)}% (the reported ${pc(RE.volReported)}% ÷ ${f(RE.ratio, 2)}); showing a range of ρ guards against an error in the estimate.`,
  },
  {
    id: 'f11-sb-k6', type: 'multi', kind: 'conceptual',
    prompt: 'Unsmoothing a smoothed return series usually changes which of these? Select all that apply.',
    options: ['Its volatility rises', 'Its correlation with listed markets rises', 'Its Sharpe ratio falls', 'Its long-run average return doubles', 'Its first-order autocorrelation moves towards zero'],
    answer: [0, 1, 2, 4],
    feedback: { 3: 'The average is almost unchanged: smoothing delays returns, it does not shrink them.' },
    solution: 'Unsmoothing raises volatility and correlation, lowers the Sharpe ratio and removes the autocorrelation; the average return hardly changes.',
  },
];
