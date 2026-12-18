// bond-portfolio-strategies.ex.js — F09 · Bond portfolio strategies: widgets, practice and the knowledge check (answer keys
// here). Figures from case.js (CURVE, SPOTS, LATER, BOND); every num item's `check` recomputes its answer.
import { CURVE, SPOTS, LATER, BOND } from './case.js?v=47';
import * as FI from '../../../core/fixedincome.js?v=47';

const f = (x, d = 2) => x.toFixed(d).replace('-', '−');
const sgn = (x) => `${x >= 0 ? '+' : '−'}$${Math.abs(Math.round(x)).toLocaleString('en-US')}`;

// the three $1 million portfolios of par government bonds, matched to the ladder's duration
const par = (n) => FI.flowsTo({ couponRate: CURVE.par[n - 1], freq: 1, years: n });
const DUR = Array.from({ length: 10 }, (_, i) => FI.curveMeasures(par(i + 1), SPOTS).duration);
const V = 1e6, LD = DUR.reduce((a, b) => a + b, 0) / 10;
const w10 = (LD - DUR[0]) / (DUR[9] - DUR[0]), w6 = (LD - DUR[4]) / (DUR[5] - DUR[4]);
const PORTS = [
  ['Ladder', Array.from({ length: 10 }, (_, i) => [i + 1, V / 10])],
  ['Barbell', [[1, V * (1 - w10)], [10, V * w10]]],
  ['Bullet', [[5, V * (1 - w6)], [6, V * w6]]],
];
const chg = (h, sp) => h.reduce((s, [n, v]) => s + v * FI.priceFromSpots(par(n), sp) / 100, 0) - V;
const RIDERS = [['gov2', '2-year'], ['gov3', '3-year'], ['gov5', '5-year'], ['gov10', '10-year'], ['strip7', '7-year strip']];
const roll = (flows) => flows.filter((x) => x.t > 1).map((x) => ({ t: x.t - 1, cf: x.cf }));

export const widgets = {
  'ps-shapes': {
    type: 'formula', title: 'Ladder, barbell and bullet when the curve moves',
    intro: `Three $1 million portfolios of the government’s par bonds, all with a duration of ${f(LD, 2)} (fictional). The spot curve moves by your change at 1 year and at 10 years, in a straight line in between.`,
    inputs: [
      { id: 's1', label: 'Change in the 1-year spot rate (basis points)', min: -200, max: 200, step: 5, value: -25, fmt: 'int' },
      { id: 's10', label: 'Change in the 10-year spot rate (basis points)', min: -200, max: 200, step: 5, value: 50, fmt: 'int' },
    ],
    compute: (v) => {
      const sp = FI.shiftCurve(SPOTS, (t) => (v.s1 + (v.s10 - v.s1) * (t - 1) / 9) / 1e4);
      const res = PORTS.map(([name, h]) => [name, chg(h, sp)]);
      const best = res.reduce((a, b) => (b[1] > a[1] ? b : a));
      return {
        headline: { label: 'Best of the three', value: `${best[0]} (${sgn(best[1])})` },
        rows: res.map(([name, x]) => [name, sgn(x)]),
        note: v.s1 === v.s10 ? 'A parallel shift: the three are close, and the barbell’s extra convexity puts it slightly ahead for a large move either way.' : v.s10 > v.s1 ? 'A steepening: the long end rises relative to the short end, which hurts the barbell most.' : 'A flattening: the long end falls relative to the short end, which helps the barbell most.',
        chart: { kind: 'bar', x: { label: 'Portfolio', values: res.map((r) => r[0]) },
          series: [{ name: 'Change in value ($)', values: res.map((r) => Math.round(r[1])) }],
          y: { label: 'Change in value ($)', format: 'money' } },
      };
    },
  },
  'ps-ride': {
    type: 'formula', title: 'Riding the curve for a year',
    intro: 'Buy each government bond on 2 January 2029 and sell it a year later (fictional). Over the year the curve moves the chosen share of the way from today’s curve to the later curve (a bear flattener). The 1-year bond returns 4.00% whatever happens.',
    inputs: [
      { id: 'k', label: 'Share of the move to the later curve', min: 0, max: 150, step: 10, value: 0, fmt: 'pct' },
    ],
    compute: (v) => {
      const sp = SPOTS.map((z, i) => z + v.k / 100 * (LATER.spots[i] - z));
      const ret = RIDERS.map(([id, name]) => [name, ((BOND[id].flows[0].t === 1 ? BOND[id].flows[0].cf : 0) + FI.priceFromSpots(roll(BOND[id].flows), sp)) / BOND[id].price - 1]);
      const beat = ret.filter((r) => r[1] > SPOTS[0]).length;
      return {
        headline: { label: 'Longer bonds beating the 1-year bond’s 4.00%', value: `${beat} of ${ret.length}` },
        rows: ret.map(([name, r]) => [name, `${f(r * 100)}%`]),
        note: v.k === 0 ? 'Curve unchanged: every ride beats the 1-year bond; the strip earns exactly its forward rate.' : beat === 0 ? 'The rise in rates has used up all the roll-down: every ride does worse than the 1-year bond.' : 'Part of the roll-down survives the rise in rates.',
        chart: { kind: 'bar', x: { label: 'Bond', values: ['1-year', ...ret.map((r) => r[0])] },
          series: [{ name: 'Return over the year (%)', values: [Math.round(SPOTS[0] * 1e4) / 100, ...ret.map((r) => Math.round(r[1] * 1e4) / 100)] }],
          y: { label: 'Return (%)', format: 'num' } },
      };
    },
  },
};

export const guided = [
  {
    id: 'f09-ps-g1', type: 'num', kind: 'numerical',
    prompt: 'A five-rung ladder holds equal amounts of par bonds maturing in 1, 2, 3, 4 and 5 years, with durations 0.96, 1.88, 2.76, 3.60 and 4.39. What is its duration (3 decimals)?',
    answer: 2.718, check: () => (0.96 + 1.88 + 2.76 + 3.6 + 4.39) / 5, unit: 'years', places: 3, tol: 0.0005,
    wrong: [{ value: 3, say: 'That is the average maturity. Duration is the value-weighted average of the bonds’ durations.' }],
    hints: ['Equal amounts, so equal weights.', 'Add the five durations and divide by 5.'],
    solution: '(0.96 + 1.88 + 2.76 + 3.60 + 4.39) ÷ 5 = 13.59 ÷ 5 = 2.718.',
  },
  {
    id: 'f09-ps-g2', type: 'steps', kind: 'numerical',
    prompt: 'A manager wants a $500,000 barbell with a duration of 4.0, using a 1-year bond (duration 0.96, convexity 1.85) and a 10-year bond (duration 7.76, convexity 75.6).',
    steps: [
      { id: 'f09-ps-g2a', type: 'num', kind: 'numerical', prompt: 'How much goes into the 10-year bond ($)?', answer: 223529.41, check: () => 500000 * (4 - 0.96) / (7.76 - 0.96), unit: '$', places: 2, tol: 1, hints: ['w_L = (D* − D_S) ÷ (D_L − D_S).', '(4.0 − 0.96) ÷ (7.76 − 0.96) = 0.4471.'], wrong: [{ value: 276470.59, say: 'That is the amount for the 1-year bond.' }] },
      { id: 'f09-ps-g2b', type: 'num', kind: 'numerical', prompt: 'What is the barbell’s convexity (2 decimals)?', answer: 34.82, check: () => { const w = 3.04 / 6.8; return (1 - w) * 1.85 + w * 75.6; }, unit: '', places: 2, tol: 0.01, hints: ['Value-weight the two convexities.'] },
    ],
    solution: 'w₁₀ = 3.04 ÷ 6.80 = 0.4471: $223,529.41 in the 10-year and $276,470.59 in the 1-year. Convexity 0.5529 × 1.85 + 0.4471 × 75.6 = 34.82.',
  },
  {
    id: 'f09-ps-g3', type: 'mc', kind: 'conceptual',
    prompt: 'A barbell and a bullet have the same duration. Rates then move a long way in parallel, two percentage points. Which does better, and why?',
    options: ['The bullet, because its cash flows are concentrated in the part of the curve where the risk is easiest to predict', 'The barbell, whose greater convexity makes it gain more in a fall and lose less in a rise', 'Neither, because portfolios with the same duration always move by the same amount', 'The barbell only if rates rise; the bullet if they fall'],
    answer: 1,
    feedback: { 0: 'Concentration lowers convexity, which hurts in large moves either way.', 2: 'Equal duration means equal response to small parallel moves only; convexity matters for large ones.', 3: 'Convexity helps in both directions.' },
    hints: ['Which has its cash flows spread more widely around its duration?'],
    solution: 'The barbell. Its cash flows are spread further from its duration, so it has more convexity, which adds value in a large move either way (in the lesson, about $2,600 to $3,300 on $1 million for a two-point move).',
  },
  {
    id: 'f09-ps-g4', type: 'num', kind: 'numerical',
    prompt: 'The 3-year spot rate is 4.30% and the 2-year spot rate is 4.15%. A manager buys a 3-year zero-coupon bond and sells it in a year. If the curve does not move, what is the one-year return (%, 2 decimals)?',
    answer: 4.6, check: () => (1.043 ** 3 / 1.0415 ** 2 - 1) * 100, unit: '%', places: 2, tol: 0.005,
    wrong: [{ value: 4.3, say: 'That is the yield when bought. After a year it is valued at the lower 2-year rate, which adds roll-down.' }],
    hints: ['Price now: 100 ÷ 1.043³. Price in a year: 100 ÷ 1.0415².', 'Return = 1.043³ ÷ 1.0415² − 1.'],
    solution: '1.043³ ÷ 1.0415² − 1 = 1.13463 ÷ 1.08472 − 1 = 4.60%: the one-year forward rate two years ahead.',
  },
];

export const independent = [
  {
    id: 'f09-ps-i1', type: 'steps', kind: 'numerical',
    prompt: 'A bond is bought for 102.00 and pays a 5.00 coupon at the end of the year. If the curve had not moved it would then be worth 101.40; in fact rates rose and it is worth 100.20.',
    steps: [
      { id: 'f09-ps-i1a', type: 'num', kind: 'numerical', prompt: 'What was the roll-down return (%, 2 decimals)?', answer: -0.59, check: () => (101.4 - 102) / 102 * 100, unit: '%', places: 2, tol: 0.005 },
      { id: 'f09-ps-i1b', type: 'num', kind: 'numerical', prompt: 'What was the total return over the year (%, 2 decimals)?', answer: 3.14, check: () => (5 + 100.2 - 102) / 102 * 100, unit: '%', places: 2, tol: 0.005, wrong: [{ value: -1.76, say: 'That is the price change alone. Add the 5.00 coupon.' }] },
    ],
    solution: 'Income 5.00 ÷ 102 = 4.90%; roll-down (101.40 − 102.00) ÷ 102 = −0.59%; rate change (100.20 − 101.40) ÷ 102 = −1.18%. Total 3.14%.',
  },
  {
    id: 'f09-ps-i2', type: 'mc', kind: 'applied',
    prompt: 'A manager expects the curve to steepen sharply (short rates fall, long rates rise) but has to keep the portfolio’s duration fixed. Which shape should the portfolio take?',
    options: ['A barbell split between very short and very long bonds', 'A bullet concentrated in intermediate maturities', 'A ladder with equal amounts in every maturity', 'It makes no difference, as the duration is fixed'],
    answer: 1,
    feedback: { 0: 'The barbell has most of its risk at the long end, where a steepener raises rates most: it does worst.', 2: 'The ladder is in between; the bullet does better in a steepener.', 3: 'Duration covers parallel moves only; in a twist the shapes differ.' },
    solution: 'A bullet: its risk sits in the middle of the curve, where a steepener moves rates least. In the lesson’s steepener the bullet lost about $4,250 on $1 million, the barbell about $16,480.',
  },
  {
    id: 'f09-ps-i3', type: 'classify', kind: 'conceptual',
    prompt: 'Classify each approach as passive (tracking an index or buy-and-hold) or an active bet.',
    items: ['Holding a sample of bonds matched to the index’s duration, sectors and quality', 'Lengthening duration because rates are expected to fall', 'Running a ladder, reinvesting each maturing rung at the long end', 'Holding more corporate bonds than the index to earn their spread'],
    categories: ['Passive', 'Active bet'],
    answer: [0, 1, 0, 1],
    feedback: { 1: 'Choosing a duration different from the index is a bet on rates.', 3: 'An overweight in corporates is a bet that their spread will pay for their credit risk.' },
    solution: 'Sampling to track an index and running a ladder are passive; changing duration and overweighting credit relative to the index are active bets.',
  },
  {
    id: 'f09-ps-i4', type: 'num', kind: 'numerical',
    prompt: 'An index has a duration of 6.0. A manager, expecting rates to fall, holds a portfolio with a duration of 7.0. If yields fall 0.50 points in parallel, about how much does the portfolio beat the index by (percentage points)?',
    answer: 0.5, check: () => -(7 - 6) * -0.005 * 100, unit: 'points', places: 2, tol: 0.005,
    wrong: [{ value: 3.5, say: 'That is the portfolio’s own price gain. The question asks for the gain relative to the index: the duration difference × the change in yield.' }],
    solution: '−(7.0 − 6.0) × (−0.005) = +0.005, about 0.50 percentage points (before differences in income and convexity).',
  },
  {
    id: 'f09-ps-i5', type: 'mc', kind: 'conceptual',
    prompt: 'Riding the yield curve with a zero-coupon bond beats holding a bond that matures at the horizon when which of these happens?',
    options: ['The yield curve is upward sloping on the day the bond is bought', 'Rates at the horizon end up lower than the forward rates implied', 'Short-term rates rise during the year, as long as long-term rates stay the same', 'The bond is held to its maturity instead of being sold at the horizon'],
    answer: 1,
    feedback: { 0: 'An upward slope makes the ride attractive on paper, but the ride wins only if rates end below the forwards.', 2: 'If the rate for the bond’s remaining maturity rises above the forward rate, the ride loses.', 3: 'Holding to maturity is a different strategy; riding means selling at the horizon.' },
    solution: 'On an unchanged curve a zero earns exactly the forward rate. It beats the short bond only if, at the horizon, its remaining-maturity rate is below what the forward curve implied.',
  },
];

export const check = [
  {
    id: 'f09-ps-k1', type: 'mc', kind: 'conceptual',
    prompt: 'Why does a barbell have more convexity than a bullet with the same duration?',
    options: ['It holds bonds with higher coupons, and higher coupons always raise a bond’s convexity', 'It is made of fewer bonds, so its price is less stable than a bullet’s', 'Its cash flows are spread further from its duration', 'It has a higher average yield than the bullet, which adds to its convexity'],
    answer: 2,
    feedback: { 0: 'Higher coupons lower duration and convexity for a given maturity; the spread of the cash flows is what matters.', 1: 'The number of bonds is not the point; their dispersion around the duration is.', 3: 'On this curve the barbell yields less, not more; convexity comes from dispersion.' },
    solution: 'Convexity measures the spread of cash flows around the duration. A barbell’s flows sit at the two ends, a bullet’s near the middle, so the barbell is more convex.',
  },
  {
    id: 'f09-ps-k2', type: 'num', kind: 'numerical',
    prompt: 'A portfolio holds $400,000 of a bond yielding 4.00% and $600,000 of a bond yielding 4.83%. What is its value-weighted average yield (%, 2 decimals)?',
    answer: 4.5, check: () => (0.4 * 4 + 0.6 * 4.83), unit: '%', places: 2, tol: 0.005,
    wrong: [{ value: 4.42, say: 'That is the simple average of the two yields. Weight each by its share of the $1 million.' }],
    solution: '0.4 × 4.00% + 0.6 × 4.83% = 1.60% + 2.898% = 4.50%.',
  },
  {
    id: 'f09-ps-k3', type: 'num', kind: 'numerical',
    prompt: 'The 2-year spot rate is 4.20% and the 1-year is 3.90%. What does a 2-year zero-coupon bond return over one year if the curve does not move (%, 2 decimals)?',
    answer: 4.5, check: () => (1.042 ** 2 / 1.039 - 1) * 100, unit: '%', places: 2, tol: 0.005,
    wrong: [{ value: 4.2, say: 'That is its yield when bought. A year later it is valued at the 1-year rate, 3.90%, so its price has risen more.' }],
    solution: '1.042² ÷ 1.039 − 1 = 1.085764 ÷ 1.039 − 1 = 4.50%, the forward rate from year 1 to year 2.',
  },
  {
    id: 'f09-ps-k4', type: 'mc', kind: 'applied',
    prompt: 'The wealth desk expects the curve to flatten: short rates up 0.50 points, long rates down 0.25. Keeping duration at the ladder’s, which portfolio should it hold?',
    options: ['The bullet in 5- and 6-year bonds, because it has the least convexity of the three', 'The ladder, because its spread across maturities protects against any change in shape', 'The barbell: most of its risk sits in the 10-year bond, whose rate falls', 'Any of the three, since equal duration means an equal result'],
    answer: 2,
    feedback: { 0: 'In the flattener the bullet lost about $7,205; low convexity is no help.', 1: 'The ladder lost about $2,067; it sits between the other two.', 3: 'Equal duration covers parallel moves only; in the flattener the results range from a loss of $7,205 to a gain of $5,551.' },
    solution: 'The barbell gained about $5,551 in the case’s flattener, because 54% of it is in the 10-year bond, whose rate falls, while its 1-year bond, with a duration under a year, barely moves.',
  },
  {
    id: 'f09-ps-k5', type: 'num', kind: 'applied',
    prompt: 'A $20 million portfolio has a duration of 5.5 against its index’s 5.0. Yields rise 0.40 points in parallel. About how many dollars does it lose relative to the index ($)?',
    answer: 40000, check: () => 20e6 * (5.5 - 5) * 0.004, unit: '$', places: 0, tol: 1,
    wrong: [{ value: 440000, say: 'That is the portfolio’s whole loss. Relative to the index it is the duration difference × the change in yield × the value.' }],
    solution: '$20,000,000 × (5.5 − 5.0) × 0.004 = $40,000.',
  },
  {
    id: 'f09-ps-k6', type: 'mc', kind: 'conceptual',
    prompt: 'A bond index fund’s returns differ a little from its index’s each month. Which is the likeliest set of reasons?',
    options: ['The index is revalued only once a year, while the fund is revalued every day', 'Index funds must hold only government bonds, whatever their index contains', 'The fund’s manager changes its duration whenever rates are expected to move', 'Sampling, trading costs, cash holdings and the fund’s fees'],
    answer: 3,
    feedback: { 0: 'Bond indices are calculated daily, like the funds that track them.', 1: 'A bond index fund holds what its index contains, corporates included.', 2: 'That would be active management, not indexing.' },
    solution: 'Sampling, trading costs, cash holdings and fees are the usual sources of tracking difference and tracking error for a bond index fund.',
  },
];
