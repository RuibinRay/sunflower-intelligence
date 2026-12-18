// term-structure-theories.ex.js — F09 · Term-structure theories: widgets, practice and the knowledge check (answer keys
// live here). Figures from case.js (CURVE, SPOTS, DF, FORWARDS, LATER) and core/fixedincome.js; every num item's `check`
// recomputes. The spread history is this lesson's quarterly averages of FRED's daily series T10Y3M (10-year Treasury
// constant maturity minus 3-month, percentage points), 1982 Q1 to 2026 Q3, and the quarters in which FRED's monthly USREC
// series (NBER-based) marks a recession month; both retrieved 18 December 2026.
import { CURVE, SPOTS, DF, FORWARDS, LATER } from './case.js?v=46';
import { forwardRate } from '../../../core/fixedincome.js?v=46';
import { normCdf } from '../../../core/stats.js?v=46';

const SPREAD_Q = [0.8,0.89,3.44,2.49,2.16,1.82,2.11,2.53,2.41,3.03,2.13,2.6,3.12,3.1,3.0,2.37,1.45,1.28,1.62,1.76,1.5,2.5,2.63,3.06,2.51,2.5,1.86,0.96,0.36,0.05,-0.01,-0.0,0.4,0.66,0.98,1.19,1.81,2.39,2.4,2.67,3.3,3.61,3.47,3.6,3.23,2.95,2.54,2.48,2.76,2.98,2.72,2.39,1.55,0.83,0.8,0.48,0.84,1.56,1.53,1.24,1.37,1.51,1.06,0.68,0.4,0.48,0.25,0.3,0.48,0.96,1.09,0.94,0.76,0.29,-0.31,-0.63,0.11,1.54,1.71,2.81,3.32,3.36,2.6,2.64,2.75,2.56,3.28,3.35,3.08,3.5,2.79,2.13,1.71,1.23,0.78,0.57,0.07,0.24,-0.14,-0.4,-0.44,-0.03,0.3,0.77,1.56,2.23,2.34,2.92,2.52,3.15,3.36,3.4,3.61,3.34,2.63,2.74,3.33,3.16,2.39,2.03,1.97,1.74,1.54,1.62,1.86,1.93,2.67,2.68,2.72,2.59,2.47,2.25,1.94,2.15,2.18,2.06,1.62,1.49,1.27,1.71,1.84,1.35,1.19,1.14,1.18,1.05,0.85,0.68,0.21,-0.02,-0.23,0.18,0.26,0.55,0.54,0.77,1.28,1.57,1.28,1.48,1.64,1.83,0.35,-0.36,-1.14,-1.67,-1.39,-1.08,-1.3,-1.02,-1.27,-0.3,0.12,-0.01,-0.0,0.24,0.51,0.69,0.81];
const REC_Q = [1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0];
const QX = SPREAD_Q.map((_, i) => 1982 + i / 4);
const NYF = { a: -0.5333, b: -0.6330 };
const r3 = (x) => Math.round(x * 1000) / 1000;
const yrs = CURVE.par.map((_, i) => i + 1);

export const widgets = {
  'ts-expectations': {
    type: 'formula', title: 'Same curve, different expectations',
    intro: 'The one-year forward rates on the fictional government curve of 2 January 2029. Choose how much term premium each extra year of maturity carries; the expected one-year rate for year t is the forward minus the premium × (t − 1).',
    inputs: [{ id: 'tp', label: 'Term premium per year of maturity (points)', min: 0, max: 0.3, step: 0.01, value: 0, fmt: 'num' }],
    compute: (v) => {
      const exp = FORWARDS.map((f, i) => f * 100 - v.tp * i);
      return {
        headline: { label: 'Expected one-year rate in year 10', value: `${exp[9].toFixed(2)}%` },
        rows: [['One-year forward for year 10', `${(FORWARDS[9] * 100).toFixed(2)}%`], ['Term premium in that forward', `${(v.tp * 9).toFixed(2)} points`], ['Expected rise in the one-year rate over nine years', `${(exp[9] - SPOTS[0] * 100).toFixed(2)} points`]],
        note: v.tp === 0 ? 'Pure expectations: the forwards are the expected rates, so the market expects the one-year rate to climb from 4.00% to about 5.4%.' : exp[9] - SPOTS[0] * 100 > 0.05 ? 'Part of the slope is premium, part an expected rise.' : exp[9] - SPOTS[0] * 100 < -0.05 ? 'With this much premium, the same curve implies rates are expected to fall.' : 'With this premium, the curve is consistent with rates expected to stay where they are.',
        chart: { kind: 'line', x: { label: 'Year', values: yrs },
          series: [{ name: 'One-year forward', values: FORWARDS.map((f) => r3(f * 100)) }, { name: 'Expected one-year rate', values: exp.map(r3) }, { name: 'Today’s one-year rate', values: yrs.map(() => SPOTS[0] * 100) }],
          y: { label: 'Rate (%)', format: 'num' } },
      };
    },
  },
  'ts-spread-history': {
    type: 'chart', kind: 'line', title: 'The 10-year minus 3-month Treasury spread and US recessions',
    x: { label: 'Year', values: QX, format: 'year' },
    series: [
      { name: '10-year minus 3-month spread (points, quarterly average)', values: SPREAD_Q },
      { name: 'Recession (NBER-based; marked at −2.5)', values: REC_Q.map((r) => (r ? -2.5 : null)) },
    ],
    y: { label: 'Percentage points', format: 'num' },
    note: 'Source: Federal Reserve Bank of St. Louis, FRED series T10Y3M (daily, averaged by quarter here) and USREC (a quarter is marked if any of its months is a recession month), retrieved 18 December 2026. The last quarter shown is July–September 2026.',
    endLabels: false,
  },
  'ts-probit': {
    type: 'formula', title: 'The New York Fed’s recession probability',
    intro: 'P = Φ(−0.5333 − 0.6330 × spread), the model the Federal Reserve Bank of New York publishes, estimated on monthly data from 1959 to 2009. The spread is the 10-year Treasury yield minus the 3-month bill yield, a monthly average in percentage points.',
    inputs: [{ id: 's', label: '10-year minus 3-month spread (points)', min: -2.5, max: 3.5, step: 0.01, value: 0.75, fmt: 'num' }],
    compute: (v) => {
      const p = (s) => normCdf(NYF.a + NYF.b * s), xs = Array.from({ length: 25 }, (_, i) => -2.5 + 0.25 * i);
      return {
        headline: { label: 'Probability of a recession in 12 months', value: `${(p(v.s) * 100).toFixed(1)}%` },
        rows: [['At a spread of zero', `${(p(0) * 100).toFixed(1)}%`], ['Change for a spread 0.5 points lower', `${((p(v.s - 0.5) - p(v.s)) * 100).toFixed(1)} points`]],
        note: 'A model of one variable, fitted to the past. It gives a probability, not a date, and says nothing about how severe a recession would be.',
        chart: { kind: 'line', x: { label: 'Spread (points)', values: xs }, series: [{ name: 'Probability (%)', values: xs.map((s) => r3(p(s) * 100)) }], y: { label: 'Probability (%)', format: 'num' } },
      };
    },
  },
};

const fw = (a, b) => forwardRate(SPOTS, a, b);
export const guided = [
  {
    id: 'f09-ts-g1', type: 'steps', kind: 'numerical',
    prompt: 'A fictional curve has spot rates of 3.00% for one year and 3.60% for two years. Assume the pure expectations theory holds.',
    steps: [
      { id: 'f09-ts-g1a', type: 'num', kind: 'numerical', prompt: 'What one-year rate does the market expect a year from now (%, 2 decimals)?', answer: 4.2, check: () => (1.036 ** 2 / 1.03 - 1) * 100, unit: '%', places: 2, tol: 0.005,
        wrong: [{ value: 3.6, say: 'That is today’s two-year rate. The expected one-year rate in a year is the forward: 1.036² ÷ 1.03 − 1.' }, { value: 3.3, say: 'That is the average of the two spot rates; the forward compounds.' }],
        hints: ['Under pure expectations, the expected rate is the forward rate f(1,2).', '1.036² = 1.073296.'] },
      { id: 'f09-ts-g1b', type: 'mc', kind: 'conceptual', prompt: 'Under this theory, what return should an investor expect from buying the two-year zero and selling it after one year?', options: ['3.00%, as on a one-year bond', '3.60%, the two-year spot rate it was bought at', '4.20%, the forward rate for the second year'], answer: 0,
        feedback: { 1: 'The two-year rate is earned over two years. Over one year, the theory makes every bond’s expected return equal.', 2: 'The forward applies to the second year, which this investor doesn’t hold.' },
        hints: ['Pure expectations means investors don’t demand extra for risk.'] },
    ],
    solution: 'f(1,2) = 1.073296 ÷ 1.03 − 1 = 4.20%. Under pure expectations every bond’s expected one-year return equals the one-year rate, 3.00%.',
  },
  {
    id: 'f09-ts-g2', type: 'num', kind: 'numerical',
    prompt: `On the case’s 2029 curve the one-year forward rate for year 3 is ${(FORWARDS[2] * 100).toFixed(3)}%. An economist expects the one-year rate in year 3 to be 4.20%. Under liquidity preference, what term premium does that imply for year 3 (points, 3 decimals)?`,
    answer: 0.326, check: () => FORWARDS[2] * 100 - 4.2, unit: 'points', places: 3, tol: 0.0005,
    wrong: [{ value: 0.526, say: 'That compares the forward with today’s one-year rate (4.00%). Use the economist’s expected 4.20%.' }],
    hints: ['Forward = expected rate + term premium.', `${(FORWARDS[2] * 100).toFixed(3)} − 4.200.`],
    solution: `${(FORWARDS[2] * 100).toFixed(3)}% − 4.200% = ${(FORWARDS[2] * 100 - 4.2).toFixed(3)} points.`,
  },
  {
    id: 'f09-ts-g3', type: 'steps', kind: 'applied',
    prompt: `A fictional bank buys a three-year government zero on 2 January 2029 at DF₃ = ${DF[2].toFixed(6)} per 1 of face and values it a year later, when the two-year spot rate is ${(LATER.spots[1] * 100).toFixed(4)}%.`,
    steps: [
      { id: 'f09-ts-g3a', type: 'num', kind: 'numerical', prompt: 'What is the bond worth a year later, per 1 of face (6 decimals)?', answer: 0.915511, check: () => (1 + LATER.spots[1]) ** -2, unit: '', places: 6, tol: 5e-6,
        wrong: [{ value: 0.875982, say: 'That discounts three years. A year later the bond has two years left.' }],
        hints: ['A year later it is a two-year zero.', '(1 + z₂′)^(−2).'] },
      { id: 'f09-ts-g3b', type: 'num', kind: 'numerical', prompt: 'What was its one-year holding-period return (%, 2 decimals)?', answer: 3.81, check: () => ((1 + LATER.spots[1]) ** -2 / DF[2] - 1) * 100, unit: '%', places: 2, tol: 0.005,
        wrong: [{ value: 4.0, say: 'That is the return the forward-implied curve would have given. Use the actual 2030 rate.' }],
        hints: ['Return = price a year later ÷ price paid − 1.'] },
    ],
    solution: `Price in 2030: 1 ÷ ${(1 + LATER.spots[1]).toFixed(6)}² = ${((1 + LATER.spots[1]) ** -2).toFixed(6)}. Return: ${((1 + LATER.spots[1]) ** -2).toFixed(6)} ÷ ${DF[2].toFixed(6)} − 1 = ${(((1 + LATER.spots[1]) ** -2 / DF[2] - 1) * 100).toFixed(2)}%, below the 4.00% one-year rate because rates rose more than the forwards implied.`,
  },
  {
    id: 'f09-ts-g4', type: 'classify', kind: 'conceptual',
    prompt: 'Which theory does each statement best fit?',
    items: ['Long yields are low because pension funds must buy long bonds to match their promises', 'The curve slopes up only because rates are expected to rise', 'Lenders need extra yield to tie money up for longer, so the curve usually slopes up', 'Insurers prefer long bonds but will buy medium-term ones if they pay enough more'],
    categories: ['Pure expectations', 'Liquidity preference', 'Segmented markets', 'Preferred habitat'],
    answer: [2, 0, 1, 3],
    feedback: { 0: 'Demand fixed to one maturity setting its yield is market segmentation.', 3: 'A preference that can be overcome by enough yield is a preferred habitat.' },
    hints: ['Ask what each statement says sets the long yield: expectations, a premium, or supply and demand.'],
    solution: 'Pension-fund demand: segmented markets. Slope from expected rises only: pure expectations. Extra yield for lending long: liquidity preference. A preference that yields to price: preferred habitat.',
  },
];

export const independent = [
  {
    id: 'f09-ts-i1', type: 'num', kind: 'numerical',
    prompt: `Under pure expectations, what three-year spot rate does the case’s 2029 curve expect for 2 January 2030 (%, 3 decimals)? Use the forward rate from year 1 to year 4.`,
    answer: 4.525, check: () => fw(1, 4) * 100, unit: '%', places: 3, tol: 0.0005,
    wrong: [{ value: 4.393, say: 'That is today’s four-year spot rate. The expected three-year rate in a year is f(1,4).' }, { value: 4.741, say: 'That is the one-year forward for year 4 alone; the three-year rate averages years 2 to 4.' }],
    solution: `f(1,4) = [(1 + z₄)⁴ ÷ (1 + z₁)]^(1/3) − 1 = ${(fw(1, 4) * 100).toFixed(3)}%.`,
  },
  {
    id: 'f09-ts-i2', type: 'num', kind: 'numerical',
    prompt: 'A fictional ten-year zero-coupon bond is bought at a spot rate of 5.00% and sold a year later, when the nine-year spot rate is 4.60%. What is the one-year holding-period return (%, 2 decimals)?',
    answer: 8.67, check: () => (1.05 ** 10 / 1.046 ** 9 - 1) * 100, unit: '%', places: 2, tol: 0.005,
    wrong: [{ value: 5, say: 'That would be the return only if the nine-year rate a year later matched the forward. Rates fell, so the price rose more.' }, { value: 4.6, say: 'That is the new yield, not the return over the year.' }],
    solution: 'Price paid 1.05^(−10) = 0.613913; price a year later 1.046^(−9) = 0.667137; return 0.667137 ÷ 0.613913 − 1 = 8.67%.',
  },
  {
    id: 'f09-ts-i3', type: 'mc', kind: 'applied',
    prompt: 'On the case’s curve, between 2 January 2029 and 2 January 2030, the one-year par yield rose 0.40 points and the ten-year 0.20. How would a trader describe the move?',
    options: ['A bear flattener', 'A bull steepener', 'A bear steepener', 'A bull flattener'],
    answer: 0,
    feedback: { 1: 'Yields rose, so the move is bearish for bonds; and the long–short gap narrowed.', 2: 'Yields rose (bear), but the gap narrowed, which is flattening.', 3: 'The gap narrowed (flattener), but yields rose, which is bearish.' },
    solution: 'Yields rose (bear) and the short end rose more, narrowing the gap (flattener).',
  },
  {
    id: 'f09-ts-i4', type: 'num', kind: 'numerical',
    prompt: 'Using the New York Fed’s published model, P = Φ(−0.5333 − 0.6330 × spread), what is the probability of a recession in twelve months at a spread of −1.00 point (%, 1 decimal)?',
    answer: 54, check: () => normCdf(-0.5333 + 0.633) * 100, unit: '%', places: 1, tol: 0.05,
    wrong: [{ value: 6.0, say: 'Check the sign: −0.6330 × (−1.00) = +0.6330, so the argument is +0.0997.' }, { value: 46, say: 'That is 1 − Φ(0.0997). The model gives Φ(0.0997) itself.' }],
    solution: 'Φ(−0.5333 + 0.6330) = Φ(0.0997) = 54.0%.',
  },
  {
    id: 'f09-ts-i5', type: 'multi', kind: 'conceptual',
    prompt: 'Which statements does the evidence in this lesson support? Select all that apply.',
    options: ['Every US recession since 1955 was preceded by an inversion of the Treasury curve', 'The 2022–24 inversion had not been followed by a recession as of November 2026', 'Inversions cause recessions by making bank lending unprofitable', 'Recessions have begun exactly twelve months after an inversion starts'],
    answer: [0, 1],
    feedback: { 2: 'The lesson’s sources describe the curve as reflecting expectations; they do not show that inversions cause recessions.', 3: 'In FRED’s data since 1982 the lag has ranged from 9 to 17 months, and after 2022–24 no recession had followed.' },
    solution: 'Bauer and Mertens report inversions before all ten recessions since 1955; FRED shows none after 2022–24 through November 2026. Neither causation nor a fixed lag is supported.',
  },
];

export const check = [
  {
    id: 'f09-ts-k1', type: 'mc', kind: 'conceptual',
    prompt: 'Under the liquidity preference theory, what does a flat yield curve suggest about expected future short-term rates?',
    options: ['They are expected to fall a little', 'They are expected to stay the same', 'They are expected to rise a little', 'Nothing: the theory says forwards carry no information'],
    answer: 0,
    feedback: { 1: 'That would be true under pure expectations. With a positive term premium, flat forwards mean expected rates are below them.', 2: 'A rise would need forwards above today’s rate by more than the premium.', 3: 'That is closer to the segmented markets theory.' },
    solution: 'Forward = expected rate + positive term premium; if forwards equal today’s rate, expected rates must be a little lower.',
  },
  {
    id: 'f09-ts-k2', type: 'num', kind: 'numerical',
    prompt: 'Spot rates are 4.50% for one year and 4.20% for two years (fictional). Under pure expectations, what one-year rate is expected a year from now (%, 2 decimals)?',
    answer: 3.9, check: () => (1.042 ** 2 / 1.045 - 1) * 100, unit: '%', places: 2, tol: 0.005,
    wrong: [{ value: 4.35, say: 'That is the average of the spot rates. Compound: 1.042² ÷ 1.045 − 1.' }, { value: 4.5, say: 'That is today’s one-year rate. On an inverted curve the market expects it to fall.' }],
    solution: '1.042² ÷ 1.045 − 1 = 1.085764 ÷ 1.045 − 1 = 3.90%.',
  },
  {
    id: 'f09-ts-k3', type: 'mc', kind: 'applied',
    prompt: 'A client says: “The yield curve inverted, so a recession will start next year; sell everything.” Which reply is best supported by the evidence in this lesson?',
    options: ['Inversions came before every recent recession, at varying lags, but none followed 2022–24', 'The curve has never once been wrong about a recession, so the client is right to sell everything now', 'Inversions have no record of predicting anything at all and should simply be ignored', 'Recessions begin exactly twelve months after an inversion starts, so wait a year and then sell'],
    answer: 0,
    feedback: { 1: 'The 2022–24 inversion had not been followed by a recession as of November 2026.', 2: 'The record before 2022 was strong: every recession since 1955 was preceded by an inversion.', 3: 'Lags in FRED’s data since 1982 ran from 9 to 17 months.' },
    solution: 'The record is strong but not perfect, and gives no date: a warning sign to weigh with other evidence.',
  },
  {
    id: 'f09-ts-k4', type: 'num', kind: 'numerical',
    prompt: `Using the case’s curves, what one-year holding-period return did a buyer of the ten-year government zero earn from 2 January 2029 to 2 January 2030 (%, 2 decimals)? It cost DF₁₀ = ${DF[9].toFixed(6)}; a year later the nine-year spot rate was ${(LATER.spots[8] * 100).toFixed(4)}%.`,
    answer: 3.55, check: () => ((1 + LATER.spots[8]) ** -9 / DF[9] - 1) * 100, unit: '%', places: 2, tol: 0.005,
    wrong: [{ value: 4, say: 'That assumes next year’s curve matched the forwards. The actual nine-year rate was higher.' }, { value: -1.42, say: 'That discounts ten years a year later. The bond then has nine years left.' }],
    solution: `(1.050420)^(−9) = ${((1 + LATER.spots[8]) ** -9).toFixed(6)}; ÷ ${DF[9].toFixed(6)} − 1 = ${(((1 + LATER.spots[8]) ** -9 / DF[9] - 1) * 100).toFixed(2)}%.`,
  },
  {
    id: 'f09-ts-k5', type: 'mc', kind: 'conceptual',
    prompt: 'Engstrom and Sharpe (2018) offered an explanation for why the yield curve’s slope has predicted recessions. Which is it?',
    options: ['It reflects the rate cuts markets expect the Fed to make', 'Inverted curves force banks to stop lending, which in turn causes the recession', 'Long-term investors sell their bonds before recessions, pushing long yields up', 'Recessions raise the term premium on long bonds, and that inverts the curve'],
    answer: 0,
    feedback: { 1: 'They described the link as reflecting expectations, and noted that inversions of the near-term spread do not cause recessions.', 2: 'Selling long bonds would raise long yields and steepen the curve, not invert it.', 3: 'A higher term premium would steepen the curve.' },
    solution: 'They argued the spread’s predictive power mostly reflects the market’s expectation of monetary easing ahead of a slowdown.',
  },
];
