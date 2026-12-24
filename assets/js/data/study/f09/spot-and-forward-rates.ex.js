// spot-and-forward-rates.ex.js — F09 · Spot and forward rates: widgets, practice and the knowledge check (answer keys
// live here). Figures from case.js (CURVE, SPOTS, DF, FORWARDS, BOND, MISPRICED) and core/fixedincome.js; every num
// item's `check` recomputes its answer.
import { CURVE, SPOTS, DF, FORWARDS, BOND, MISPRICED as M, DERIVED as D } from './case.js?v=49';
import { bootstrap, forwardCurve, forwardRate, priceFromSpots, yieldOfFlows } from '../../../core/fixedincome.js?v=49';

const r3 = (x) => Math.round(x * 1000) / 1000;
const yrs = CURVE.par.map((_, i) => i + 1);

export const widgets = {
  'sf-curves': {
    type: 'formula', title: 'Par, spot and forward curves',
    intro: 'The fictional government par curve of 2 January 2029, with the change you choose added at one year and at ten years (straight-line in between). Spot rates are bootstrapped and one-year forwards derived from them.',
    inputs: [
      { id: 'short', label: 'Change in the 1-year par yield (points)', min: -2, max: 2, step: 0.05, value: 0, fmt: 'num' },
      { id: 'long', label: 'Change in the 10-year par yield (points)', min: -2, max: 2, step: 0.05, value: 0, fmt: 'num' },
    ],
    compute: (v) => {
      const par = CURVE.par.map((p, i) => p + (v.short + (v.long - v.short) * i / 9) / 100);
      const { spots } = bootstrap(par), fw = forwardCurve(spots);
      return {
        headline: { label: '10-year spot rate', value: `${(spots[9] * 100).toFixed(3)}%` },
        rows: [['10-year par yield', `${(par[9] * 100).toFixed(2)}%`], ['One-year forward, year 9 to 10', `${(fw[9] * 100).toFixed(3)}%`], ['Two-year forward starting in one year, f(1,3)', `${(forwardRate(spots, 1, 3) * 100).toFixed(3)}%`], ['Slope of the par curve (10-year − 1-year)', `${((par[9] - par[0]) * 100).toFixed(2)} points`]],
        note: par[9] > par[0] ? 'Upward-sloping: forwards above spots, spots above par yields.' : par[9] < par[0] ? 'Downward-sloping: the order reverses, forwards below spots below par yields.' : 'Flat at the ends: the three curves lie close together.',
        chart: { kind: 'line', x: { label: 'Years', values: yrs },
          series: [{ name: 'Par yield', values: par.map((p) => r3(p * 100)) }, { name: 'Spot rate', values: spots.map((z) => r3(z * 100)) }, { name: 'One-year forward', values: fw.map((f) => r3(f * 100)) }],
          y: { label: 'Rate (%)', format: 'num' } },
      };
    },
  },
  'sf-arbitrage': {
    type: 'formula', title: 'Strip or rebuild?',
    intro: 'The fictional Government 6.00% 2032 bond (annual coupons, three years left) against the value of its three payments sold as strips on today’s spot curve.',
    inputs: [
      { id: 'quote', label: 'Offered price per 100', min: 102, max: 107, step: 0.01, value: M.quote, fmt: 'num' },
      { id: 'face', label: 'Face value traded ($ million)', min: 1, max: 50, step: 1, value: 10, fmt: 'int' },
    ],
    compute: (v) => {
      const pv = M.flows.map((f) => f.cf * DF[f.t - 1]), fair = pv.reduce((a, b) => a + b, 0), gap = fair - v.quote;
      return {
        headline: { label: 'Profit before costs', value: `$${Math.round(Math.abs(gap) / 100 * v.face * 1e6).toLocaleString('en-US')}` },
        rows: [['Value of the strips per 100', fair.toFixed(3)], ['Yield to maturity at the offer', `${(yieldOfFlows(M.flows, v.quote, 1) * 100).toFixed(3)}%`], ['Trade', gap > 0.0005 ? 'Buy the bond, strip it, sell the strips' : gap < -0.0005 ? 'Buy the strips, rebuild the bond, sell it' : 'None: the bond is fairly priced']],
        note: 'The profit is taken today; every later payment on the bond is passed straight to whoever holds the matching strip. Bid–offer spreads, stripping fees and funding would reduce it.',
        chart: { kind: 'bar', x: { label: 'Payment', values: ['Year 1 coupon', 'Year 2 coupon', 'Year 3 coupon + 100'] }, series: [{ name: 'Value as a strip (per 100 face)', values: pv.map(r3) }], y: { label: 'Value per 100', format: 'num' } },
      };
    },
  },
};

// fictional curves for practice
const P1 = [0.03, 0.035], df1 = 1 / 1.03, df2 = (1 - 0.035 * df1) / 1.035;
export const guided = [
  {
    id: 'f09-sf-g1', type: 'steps', kind: 'numerical',
    prompt: 'A fictional government’s annual-pay par yields are 3.00% for one year and 3.50% for two years.',
    steps: [
      { id: 'f09-sf-g1a', type: 'num', kind: 'numerical', prompt: 'What is the one-year discount factor (6 decimals)?', answer: 0.970874, check: () => df1, unit: '', places: 6, tol: 5e-7,
        wrong: [{ value: 0.97, say: 'That is 1 − 0.03. A discount factor is 1 ÷ (1 + r): 1 ÷ 1.03.' }],
        hints: ['DF₁ = 1 ÷ (1 + z₁), and z₁ equals the one-year par yield.'] },
      { id: 'f09-sf-g1b', type: 'num', kind: 'numerical', prompt: 'What is the two-year discount factor (6 decimals)?', answer: 0.933352, check: () => df2, unit: '', places: 6, tol: 5e-7,
        wrong: [{ value: 0.966184, say: 'That is 1 ÷ 1.035, which ignores the first coupon. Take its value (0.035 × DF₁) away from 1 first.' }],
        hints: ['A two-year par bond pays 3.50 and 103.50, and is worth 100.', 'DF₂ = (1 − 0.035 × DF₁) ÷ 1.035.'] },
      { id: 'f09-sf-g1c', type: 'num', kind: 'numerical', prompt: 'What is the two-year spot rate (%, 4 decimals)?', answer: 3.5088, check: () => (df2 ** -0.5 - 1) * 100, unit: '%', places: 4, tol: 0.00005,
        wrong: [{ value: 3.5, say: 'That is the par yield. The spot rate is DF₂^(−½) − 1, a little higher on an upward-sloping curve.' }],
        hints: ['z₂ = DF₂^(−1/2) − 1.'] },
    ],
    solution: 'DF₁ = 1 ÷ 1.03 = 0.970874. DF₂ = (1 − 0.035 × 0.970874) ÷ 1.035 = 0.933352. z₂ = 0.933352^(−½) − 1 = 3.5088%.',
  },
  {
    id: 'f09-sf-g2', type: 'steps', kind: 'numerical',
    prompt: `Using the case’s spot rates (1 year ${(SPOTS[0] * 100).toFixed(4)}%, 2 years ${(SPOTS[1] * 100).toFixed(4)}%), value the ${BOND.gov2.name}, which pays 3 a year for two years and 100 at the end.`,
    steps: [
      { id: 'f09-sf-g2a', type: 'num', kind: 'numerical', prompt: 'What is the second payment (103) worth today (4 decimals)?', answer: 94.9495, check: () => 103 * DF[1], unit: '', places: 4, tol: 0.00005,
        wrong: [{ value: 94.9552, say: 'That discounts at the two-year par yield (4.15%). Use the two-year spot rate, 4.1531%.' }],
        hints: ['103 ÷ (1 + z₂)².'] },
      { id: 'f09-sf-g2b', type: 'num', kind: 'numerical', prompt: 'What is the bond worth (per 100, 4 decimals)?', answer: 97.8341, check: () => priceFromSpots(BOND.gov2.flows, SPOTS), unit: '', places: 4, tol: 0.00005,
        wrong: [{ value: 94.9495, say: 'Add the value of the first coupon, 3 ÷ 1.04 = 2.8846.' }],
        hints: ['Add 3 ÷ 1.04 to your answer above.'] },
    ],
    solution: `3 ÷ 1.04 = 2.8846; 103 ÷ ${(1 + SPOTS[1]).toFixed(6)}² = 94.9495; total 97.8341.`,
  },
  {
    id: 'f09-sf-g3', type: 'num', kind: 'numerical',
    prompt: 'A fictional curve has a two-year spot rate of 5.00% and a three-year spot rate of 5.40%. What is the one-year forward rate from year 2 to year 3 (%, 2 decimals)?',
    answer: 6.20, check: () => (1.054 ** 3 / 1.05 ** 2 - 1) * 100, unit: '%', places: 2, tol: 0.005,
    wrong: [{ value: 5.2, say: 'That is the average of the two spot rates. Compound instead: 1.054³ ÷ 1.05² − 1.' }, { value: 5.8, say: 'That adds the difference to the three-year rate. Use (1 + z₃)³ ÷ (1 + z₂)² − 1.' }],
    hints: ['(1 + z₃)³ = (1 + z₂)² × (1 + f₂,₃).', '1.054³ = 1.170905; 1.05² = 1.1025.'],
    solution: '1.170905 ÷ 1.1025 − 1 = 6.20%. The forward is well above both spot rates: on a rising curve the marginal year carries the rise.',
  },
  {
    id: 'f09-sf-g4', type: 'mc', kind: 'conceptual',
    prompt: 'A government bond trades at a price above the value of its payments sold separately as strips. Which trade captures the difference?',
    options: ['Buy the strips, rebuild the bond, sell it', 'Buy the bond, strip it, sell the strips', 'Buy the bond and hold it to maturity', 'Sell the strips short and hold the cash'],
    answer: 0,
    feedback: { 1: 'That is the trade when the bond is cheap. Here the bond is dear: sell it, and make it from cheaper pieces.', 2: 'Buying something overpriced loses the difference.', 3: 'Selling strips short without the offsetting bond leaves you exposed to rates.' },
    hints: ['Buy the cheaper side, sell the dearer side.', 'Which is dearer here, the bond or its pieces?'],
    solution: 'The bond is dear and the strips cheap: buy the strips, reconstitute the bond and sell it, keeping the difference.',
  },
];

const PB = [{ t: 1, cf: 7 }, { t: 2, cf: 7 }, { t: 3, cf: 107 }];
export const independent = [
  {
    id: 'f09-sf-i1', type: 'num', kind: 'numerical',
    prompt: `Using the case’s discount factors (DF₁ = ${DF[0].toFixed(6)}, DF₂ = ${DF[1].toFixed(6)}) and the four-year par yield of ${(CURVE.par[3] * 100).toFixed(2)}% with DF₃ = ${DF[2].toFixed(6)}, bootstrap the four-year discount factor (6 decimals).`,
    answer: 0.842, check: () => (1 - CURVE.par[3] * (DF[0] + DF[1] + DF[2])) / (1 + CURVE.par[3]), unit: '', places: 6, tol: 5e-6,
    wrong: [{ value: 0.842424, say: 'That discounts at the four-year par yield: 1 ÷ 1.0438⁴. Bootstrap instead: (1 − 0.0438 × (DF₁ + DF₂ + DF₃)) ÷ 1.0438.' }],
    solution: `(1 − 0.0438 × ${(DF[0] + DF[1] + DF[2]).toFixed(6)}) ÷ 1.0438 = ${DF[3].toFixed(6)}.`,
  },
  {
    id: 'f09-sf-i2', type: 'num', kind: 'numerical',
    prompt: `A fictional 7% annual government bond has three years left. Using the case’s discount factors (${DF[0].toFixed(6)}, ${DF[1].toFixed(6)}, ${DF[2].toFixed(6)}), what is it worth per 100 (3 decimals)?`,
    answer: 107.549, check: () => PB.reduce((s, f) => s + f.cf * DF[f.t - 1], 0), unit: '', places: 3, tol: 0.0005,
    wrong: [{ value: 107.549 - 7 * DF[0], say: 'You have left out the first coupon.' }],
    solution: `7 × ${DF[0].toFixed(6)} + 7 × ${DF[1].toFixed(6)} + 107 × ${DF[2].toFixed(6)} = ${PB.reduce((s, f) => s + f.cf * DF[f.t - 1], 0).toFixed(3)}.`,
  },
  {
    id: 'f09-sf-i3', type: 'num', kind: 'applied',
    prompt: `The ${M.name} (fictional) is offered at 104.10 instead of ${M.quote.toFixed(2)}. Its strips are worth ${D.mispriced.fair.toFixed(3)} per 100. How much does a desk make, before costs, by buying $5,000,000 face and selling the strips ($)?`,
    answer: 34198, check: () => (D.mispriced.fair - 104.1) / 100 * 5_000_000, unit: '$', places: 0, tol: 1,
    wrong: [{ value: 24198, say: 'That uses the old quote of 104.30. At 104.10 the gap is 0.684 per 100.' }, { value: 68397, say: 'That is for $10 million of face; the desk buys $5 million.' }],
    solution: `(${D.mispriced.fair.toFixed(3)} − 104.10) ÷ 100 × 5,000,000 = $${Math.round((D.mispriced.fair - 104.1) / 100 * 5e6).toLocaleString('en-US')}.`,
  },
  {
    id: 'f09-sf-i4', type: 'num', kind: 'numerical',
    prompt: `From the case’s spot curve (3 years ${(SPOTS[2] * 100).toFixed(4)}%, 5 years ${(SPOTS[4] * 100).toFixed(4)}%), what is the two-year forward rate starting in three years, f(3,5) (%, 3 decimals)?`,
    answer: 4.835, check: () => forwardRate(SPOTS, 3, 5) * 100, unit: '%', places: 3, tol: 0.0005,
    wrong: [{ value: 4.389, say: 'That is the average of the two spot rates. Compound: [(1 + z₅)⁵ ÷ (1 + z₃)³]^½ − 1.' }, { value: 9.905, say: 'That is the two-year growth, not an annual rate: take the square root.' }],
    solution: `[(1 + z₅)⁵ ÷ (1 + z₃)³]^½ − 1 = [${((1 + SPOTS[4]) ** 5).toFixed(6)} ÷ ${((1 + SPOTS[2]) ** 3).toFixed(6)}]^½ − 1 = ${(forwardRate(SPOTS, 3, 5) * 100).toFixed(3)}%.`,
  },
  {
    id: 'f09-sf-i5', type: 'order', kind: 'conceptual',
    prompt: `On the case’s upward-sloping curve, order the ten-year rates from lowest to highest.`,
    items: ['Ten-year par yield', 'Ten-year spot rate', 'One-year forward rate for year 10'],
    solution: `Par ${(CURVE.par[9] * 100).toFixed(2)}% < spot ${(SPOTS[9] * 100).toFixed(2)}% < forward ${(FORWARDS[9] * 100).toFixed(2)}%: on a rising curve the par yield blends earlier, lower spot rates, and the forward is the marginal rate that pulls the spot rate up.`,
  },
];

export const check = [
  {
    id: 'f09-sf-k1', type: 'mc', kind: 'conceptual',
    prompt: 'Why is the three-year spot rate above the three-year par yield on an upward-sloping curve?',
    options: ['The par bond’s early coupons are discounted at lower rates', 'Zero-coupon bonds are riskier than coupon bonds', 'Spot rates include a premium for the cost of stripping', 'Par yields are quoted semi-annually and spot rates annually'],
    answer: 0,
    feedback: { 1: 'Both are government bonds with the same credit; the difference is arithmetic, not risk.', 2: 'Stripping costs limit arbitrage; they don’t explain the gap.', 3: 'Both are annual here.' },
    solution: 'For the par bond to be worth 100, its last payment must be discounted at a rate above the lower rates applied to its early coupons.',
  },
  {
    id: 'f09-sf-k2', type: 'num', kind: 'numerical',
    prompt: 'A fictional curve has spot rates of 3.20% (1 year) and 3.80% (2 years). What is the one-year forward rate for year 2 (%, 2 decimals)?',
    answer: 4.4, check: () => (1.038 ** 2 / 1.032 - 1) * 100, unit: '%', places: 2, tol: 0.005,
    wrong: [{ value: 3.5, say: 'That is the average of the spot rates. Use 1.038² ÷ 1.032 − 1.' }],
    solution: '1.038² ÷ 1.032 − 1 = 1.077444 ÷ 1.032 − 1 = 4.40%.',
  },
  {
    id: 'f09-sf-k3', type: 'num', kind: 'applied',
    prompt: `A fictional pension fund will receive $20,000,000 in two years and wants to invest it for the following three. Using the case’s spot curve, what annual rate can it lock in today for years 3 to 5 (%, 3 decimals)?`,
    answer: 4.732, check: () => forwardRate(SPOTS, 2, 5) * 100, unit: '%', places: 3, tol: 0.0005,
    wrong: [{ value: 4.835, say: 'That is f(3,5), a two-year rate starting in three years. The fund invests from year 2 to year 5: f(2,5).' }, { value: 4.500, say: 'That is the five-year spot rate, available only for money invested today.' }],
    solution: `f(2,5) = [(1 + z₅)⁵ ÷ (1 + z₂)²]^(1/3) − 1 = (DF₂ ÷ DF₅)^(1/3) − 1 = (${DF[1].toFixed(6)} ÷ ${DF[4].toFixed(6)})^(1/3) − 1 = ${(forwardRate(SPOTS, 2, 5) * 100).toFixed(3)}%. To lock it in: borrow $20 million × DF₂ today for two years, invest it in five-year strips.`,
  },
  {
    id: 'f09-sf-k4', type: 'mc', kind: 'applied',
    prompt: 'Two government bonds mature on the same day: a 2% coupon bond yields 4.10% and an 8% coupon bond yields 4.02%. The curve slopes upwards. What follows?',
    options: ['This is the coupon effect; neither need be mispriced', 'The 2% bond is cheap, so buy it and sell the 8% bond', 'The 8% bond is cheap, because it has the lower yield', 'One of the two yields must be quoted wrongly'],
    answer: 0,
    feedback: { 1: 'A higher yield doesn’t prove cheapness: on a rising curve low-coupon bonds naturally yield more. Value both on the spot curve first.', 2: 'A lower yield means a higher price relative to the flows, if anything dearer; but again, check against the spot curve.', 3: 'Different coupons blend spot rates differently; both yields can be right.' },
    solution: 'The high-coupon bond has more value in early payments, discounted at lower spot rates, so it yields less. Only valuing each on the spot curve shows whether either is mispriced.',
  },
  {
    id: 'f09-sf-k5', type: 'num', kind: 'numerical',
    prompt: `The case’s one-year forward rates for years 1 to 3 are ${(FORWARDS[0] * 100).toFixed(3)}%, ${(FORWARDS[1] * 100).toFixed(3)}% and ${(FORWARDS[2] * 100).toFixed(3)}%. What three-year spot rate do they imply (%, 4 decimals)?`,
    answer: 4.2774, check: () => (((1 + FORWARDS[0]) * (1 + FORWARDS[1]) * (1 + FORWARDS[2])) ** (1 / 3) - 1) * 100, unit: '%', places: 4, tol: 0.0005,
    wrong: [{ value: 13.3888, say: 'That is the growth over all three years. Take the cube root to get an annual rate: (Π(1 + f))^(1/3) − 1.' }],
    solution: `(1.04 × ${(1 + FORWARDS[1]).toFixed(5)} × ${(1 + FORWARDS[2]).toFixed(5)})^(1/3) − 1 = ${(SPOTS[2] * 100).toFixed(4)}%.`,
  },
];
