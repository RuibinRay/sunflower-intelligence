// ratings-and-spreads.ex.js — F09 · Ratings and spreads: widgets, practice and the knowledge check (answer keys live here).
// Figures from case.js (BOND, DERIVED.bonds, SPOTS, SPREADS, DEFAULT_TABLE, MIGRATION, CURVE); every num item's `check`
// recomputes its answer.
import { BOND, DERIVED as D, SPOTS, SPREADS, DEFAULT_TABLE as DT, MIGRATION as M, RATINGS, CURVE } from './case.js?v=49';
import * as FI from '../../../core/fixedincome.js?v=49';

const IDS = ['westmere', 'skyharbor', 'kestrel'];
const sdOf = (b, z) => { const p = (s) => FI.priceFromSpots(b.flows, SPOTS, z + s); return -(p(1e-4) - p(-1e-4)) / (2e-4 * p(0)); };
const h5 = (r) => -Math.log(1 - DT[r][4]) / 5;
const A2 = FI.migration(M, 2)[2][M.length - 1];
const yrA2 = M[2].slice(0, -1).reduce((acc, p, k) => acc + p * M[k][M.length - 1], 0);
const pc = (x) => (x * 100).toFixed(2);
const sky = BOND.skyharbor, skyZ = D.bonds.skyharbor.zSpread;

export const widgets = {
  'rs-spread': {
    type: 'formula', title: 'A change in spread and the bond’s price',
    intro: 'Bond 1: Westmere Water 5.25% 2037 (A). Bond 2: Skyharbor Airlines 7.00% 2035 secured (BB). Bond 3: Kestrel Retail 8.50% 2034 (B). All fictional; the government spot curve stays where it is.',
    inputs: [
      { id: 'bond', label: 'Bond (1 Westmere, 2 Skyharbor, 3 Kestrel)', min: 1, max: 3, step: 1, value: 3, fmt: 'int' },
      { id: 'ds', label: 'Change in z-spread (basis points)', min: -200, max: 300, step: 25, value: 100, fmt: 'int' },
    ],
    compute: (v) => {
      const b = BOND[IDS[v.bond - 1]], z = D.bonds[IDS[v.bond - 1]].zSpread, sd = sdOf(b, z);
      const at = (bp) => FI.priceFromSpots(b.flows, SPOTS, z + bp / 1e4), p0 = b.price, p1 = at(v.ds), est = p0 * (1 - sd * v.ds / 1e4);
      const xs = Array.from({ length: 21 }, (_, i) => -200 + 25 * i);
      return {
        headline: { label: `${b.name}: new price`, value: `$${p1.toFixed(2)}` },
        rows: [
          ['Price today and z-spread', `$${p0.toFixed(2)} at ${(z * 1e4).toFixed(1)} bp`],
          ['Spread duration', sd.toFixed(2)],
          ['Exact change', `${p1 >= p0 ? '+' : '−'}$${Math.abs(p1 - p0).toFixed(2)} (${((p1 / p0 - 1) * 100).toFixed(2)}%)`],
          ['Spread-duration estimate', `$${est.toFixed(2)}`],
        ],
        note: Math.abs(v.ds) <= 50 ? 'For small moves the duration estimate is almost exact.' : 'For a large move the estimate is too low (convexity): the exact price is always above the straight-line estimate.',
        chart: { kind: 'line', x: { label: 'Change in spread (bp)', values: xs },
          series: [{ name: 'Exact price', values: xs.map((x) => Math.round(at(x) * 100) / 100) }, { name: 'Duration estimate', values: xs.map((x) => Math.round(p0 * (1 - sd * x / 1e4) * 100) / 100) }],
          y: { label: 'Price per $100', format: 'num' } },
      };
    },
  },
  'rs-puzzle': {
    type: 'formula', title: 'How much of the spread is expected loss?',
    intro: 'The case’s fictional spreads by rating (about five years) against expected loss: the five-year average hazard from the fictional default table × (1 − recovery).',
    inputs: [
      { id: 'r', label: 'Rating (1 AAA, 2 AA, 3 A, 4 BBB, 5 BB, 6 B, 7 CCC)', min: 1, max: 7, step: 1, value: 4, fmt: 'int' },
      { id: 'rec', label: 'Recovery rate', min: 0, max: 80, step: 5, value: 40, fmt: 'pct' },
    ],
    compute: (v) => {
      const r = RATINGS[v.r - 1], lgd = 1 - v.rec / 100, s = SPREADS[r], h = h5(r), el = h * lgd;
      return {
        headline: { label: `${r}: expected loss as a share of the spread`, value: `${(el / s * 100).toFixed(1)}%` },
        rows: [
          ['Spread', `${(s * 100).toFixed(2)}%`],
          ['Five-year average hazard (historical, fictional)', `${(h * 100).toFixed(3)}%`],
          ['Expected loss a year (hazard × LGD)', `${(el * 100).toFixed(3)}%`],
          ['Premium beyond expected loss', `${((s - el) * 100).toFixed(3)} points`],
          ['Risk-neutral hazard (spread ÷ LGD)', `${(s / lgd * 100).toFixed(2)}%`],
        ],
        note: el / s < 0.3 ? 'Most of the spread is premium: compensation for systematic risk, liquidity, taxes and downgrades, not for average losses.' : el / s < 0.9 ? 'Expected loss is a large part of the spread, as for high-yield bonds in the research; a premium remains.' : 'At this recovery the expected loss would use up almost the whole spread, or more: a low recovery assumption makes the bond look expensive.',
        chart: { kind: 'bar', x: { label: 'Rating', values: RATINGS },
          series: [{ name: 'Spread (%)', values: RATINGS.map((q) => Math.round(SPREADS[q] * 1e4) / 100) }, { name: 'Expected loss (%)', values: RATINGS.map((q) => Math.round(h5(q) * lgd * 1e4) / 100) }],
          y: { label: '% a year', format: 'num' } },
      };
    },
  },
};

export const guided = [
  {
    id: 'f09-rs-g1', type: 'num', kind: 'numerical',
    prompt: `A fictional city’s hospital trust has a 7-year bond yielding 5.95%. The government’s 7-year par yield is ${(CURVE.par[6] * 100).toFixed(2)}% and its 10-year par yield ${(CURVE.par[9] * 100).toFixed(2)}%. What is the bond’s nominal spread (basis points)?`,
    answer: 130, check: () => (0.0595 - CURVE.par[6]) * 1e4, unit: 'bp', places: 0, tol: 0.5,
    wrong: [{ value: 112, say: 'That compares with the 10-year yield. Use the government yield of the same maturity, 7 years.' }, { value: 1.3, say: 'That is the spread in percentage points; one point is 100 basis points.' }],
    hints: ['Nominal spread = the bond’s yield − the government yield of the same maturity.', `5.95% − ${(CURVE.par[6] * 100).toFixed(2)}% in basis points.`],
    solution: `5.95% − ${(CURVE.par[6] * 100).toFixed(2)}% = 1.30 points = 130 basis points.`,
  },
  {
    id: 'f09-rs-g2', type: 'steps', kind: 'numerical',
    prompt: `The fictional agency’s one-year row for an A issuer is: AAA ${(M[2][0] * 100).toFixed(2)}%, AA ${(M[2][1] * 100).toFixed(2)}%, A ${(M[2][2] * 100).toFixed(2)}%, BBB ${(M[2][3] * 100).toFixed(2)}%, BB ${(M[2][4] * 100).toFixed(2)}%, B ${(M[2][5] * 100).toFixed(2)}%, CCC ${(M[2][6] * 100).toFixed(2)}%, default ${(M[2][7] * 100).toFixed(2)}%.`,
    steps: [
      { id: 'f09-rs-g2a', type: 'num', kind: 'numerical', prompt: 'What is the probability that an A issuer is downgraded (to any lower rating, or into default) within a year (%)?', answer: 5.85, check: () => (M[2][3] + M[2][4] + M[2][5] + M[2][6] + M[2][7]) * 100, unit: '%', places: 2, tol: 0.001, hints: ['Add every entry to the right of A.'] },
      { id: 'f09-rs-g2b', type: 'num', kind: 'numerical', prompt: 'What is the probability that it falls into high yield or default within a year (%)?', answer: 0.65, check: () => (M[2][4] + M[2][5] + M[2][6] + M[2][7]) * 100, unit: '%', places: 2, tol: 0.001, wrong: [{ value: 5.85, say: 'BBB is still investment grade. Start from BB.' }], hints: ['High yield starts at BB.'] },
      { id: 'f09-rs-g2c', type: 'num', kind: 'numerical', prompt: `Using the whole matrix, what is the probability that an A issuer defaults within two years (%, 4 decimals)? The one-year default rates are ${RATINGS.slice(1).map((r) => `${r} ${pc(M[RATINGS.indexOf(r)][7])}%`).join(', ')} (AAA ${pc(M[0][7])}%).`, answer: Math.round(A2 * 1e6) / 1e4, check: () => FI.migration(M, 2)[2][7] * 100, unit: '%', places: 4, tol: 0.0001, wrong: [{ value: 0.12, say: 'Doubling the one-year rate ignores downgrades: issuers that slip to BBB or below in year 1 default more often in year 2.' }], hints: ['Year 2 defaults: Σ (chance of each rating after year 1 × that rating’s one-year default rate).', 'Add the 0.06% that default in year 1.'] },
    ],
    solution: `Downgraded: ${[3, 4, 5, 6, 7].map((k) => pc(M[2][k])).join(' + ')} = ${pc(M[2].slice(3).reduce((a, b) => a + b, 0))}%. High yield or default: ${[4, 5, 6, 7].map((k) => pc(M[2][k])).join(' + ')} = ${pc(M[2].slice(4).reduce((a, b) => a + b, 0))}%. Two years: ${pc(M[2][7])}% + (${[1, 2, 3, 4, 5, 6].map((k) => `${pc(M[2][k])}% × ${pc(M[k][7])}%`).join(' + ')}) = ${pc(M[2][7])}% + ${(yrA2 * 100).toFixed(4)}% = ${(A2 * 100).toFixed(4)}%, which the default table prints as ${(DT.A[1] * 100).toFixed(2)}%.`,
  },
  {
    id: 'f09-rs-g3', type: 'num', kind: 'numerical',
    prompt: 'A bond trades at $102.40 and has a spread duration of 6.2. Its spread widens by 40 basis points while government yields stay put. Estimate its new price ($).',
    answer: 99.86, check: () => 102.4 * (1 - 6.2 * 0.004), unit: '$', places: 2, tol: 0.01,
    wrong: [{ value: 104.94, say: 'A wider spread means a higher yield and a lower price.' }, { value: 77.01, say: '40 basis points is 0.40%, or 0.004, not 0.04.' }],
    hints: ['ΔP ≈ −D<sub>s</sub> × Δs × P.', '−6.2 × 0.004 × 102.40 = −2.54.'],
    solution: '−6.2 × 0.004 × 102.40 = −$2.54, so about $99.86.',
  },
  {
    id: 'f09-rs-g4', type: 'mc', kind: 'conceptual',
    prompt: 'On an upward-sloping government curve, a corporate bond with a 7% coupon has a slightly wider z-spread than nominal spread over the 4.6% government par yield. Why?',
    options: ['Its high coupons weight its yield towards early, lower spot rates', 'The z-spread includes expected default losses and the nominal spread leaves them out', 'The nominal spread is quoted in basis points and the z-spread in percentage points', 'The z-spread discounts every coupon at the bond’s own yield to maturity'],
    answer: 0,
    feedback: { 1: 'Both measure the whole spread; neither separates out expected loss.', 2: 'Either can be quoted in either unit.', 3: 'It discounts each flow at the government spot rate for its date plus one constant spread.' },
    hints: ['A yield is a weighted average of the spot rates over the bond’s life.', 'Compared with a government par bond, does a 7% bond get more of its value early or late?'],
    solution: 'A bond’s yield averages the spot rates it is discounted at, weighted towards the dates that carry most of its value. A 7% bond gets more of its value from early coupons than a 4.6% government par bond, and early spot rates are the lowest on a rising curve. So its yield averages lower spot rates than the par yield does, and the yield gap (nominal spread) comes out a little smaller than the constant spread over each spot rate (z-spread). In the case the z-spreads exceed the nominal spreads by 0.6 to 1.8 basis points.',
  },
];

export const independent = [
  {
    id: 'f09-rs-i1', type: 'num', kind: 'numerical',
    prompt: 'A bond’s spread is 2.4% and investors assume a 40% recovery. What risk-neutral hazard rate does the spread imply (% a year)?',
    answer: 4, check: () => 0.024 / (1 - 0.40) * 100, unit: '%', places: 2, tol: 0.01,
    wrong: [{ value: 6, say: 'That divides by the recovery. Divide by the loss given default, 1 − 0.40 = 60%.' }, { value: 1.44, say: 'That multiplies by LGD. Spread ≈ hazard × LGD, so hazard ≈ spread ÷ LGD.' }],
    solution: 'h ≈ s ÷ LGD = 2.4% ÷ 0.60 = 4.0% a year: far above historical default rates for most ratings, because the spread also pays a premium.',
  },
  {
    id: 'f09-rs-i2', type: 'num', kind: 'numerical',
    prompt: `Skyharbor Airlines’ notes are rated BB and secured on aircraft. The fictional default table gives BB a five-year cumulative PD of ${(DT.BB[4] * 100).toFixed(2)}%, and senior secured bonds recover 55% on average. What expected loss a year does that imply (% a year, 3 decimals)? (Use the five-year average hazard.)`,
    answer: Math.round(-Math.log(1 - DT.BB[4]) / 5 * 0.45 * 1e5) / 1e3, check: () => -Math.log(1 - DT.BB[4]) / 5 * (1 - 0.55) * 100, unit: '%', places: 3, tol: 0.001,
    wrong: [{ value: Math.round(-Math.log(1 - DT.BB[4]) / 5 * 0.6 * 1e5) / 1e3, say: 'That uses the 40% unsecured recovery. These notes are secured: LGD = 1 − 0.55 = 45%.' }, { value: Math.round(DT.BB[4] / 5 * 0.45 * 1e5) / 1e3, say: 'Close, but dividing the cumulative PD by 5 is the simple average. The hazard is −ln(1 − c) ÷ 5.' }],
    solution: `Hazard: −ln(1 − ${(DT.BB[4] * 100).toFixed(2)}%) ÷ 5 = ${(h5('BB') * 100).toFixed(3)}%. × 45% = ${(h5('BB') * 0.45 * 100).toFixed(3)}% a year, about ${(h5('BB') * 0.45 / skyZ * 100).toFixed(0)}% of Skyharbor’s ${(skyZ * 100).toFixed(2)}% z-spread. On unsecured terms (60% LGD) the same hazard would mean ${(h5('BB') * 0.6 * 100).toFixed(3)}% a year: the aircraft security takes a quarter off the expected loss.`,
  },
  {
    id: 'f09-rs-i3', type: 'num', kind: 'numerical',
    prompt: 'A bond at $98.13 has a spread duration of 3.91. Its spread tightens by 75 basis points. Estimate its new price ($).',
    answer: 101.01, check: () => 98.13 * (1 + 3.91 * 0.0075), unit: '$', places: 2, tol: 0.01,
    wrong: [{ value: 95.25, say: 'A tighter (smaller) spread lowers the yield, so the price rises.' }],
    solution: '+3.91 × 0.0075 × 98.13 = +$2.88, so about $101.01.',
  },
  {
    id: 'f09-rs-i4', type: 'classify', kind: 'conceptual',
    prompt: 'Each statement explains part of a corporate bond’s spread over government bonds. Which part?',
    items: ['On average 0.3% of face value is lost to defaults each year', 'Defaults cluster in recessions, when investors’ other assets are also falling', 'The bond trades a few times a month and is costly to sell quickly', 'US state income tax applies to its interest but not to Treasury interest', 'The issuer may redeem the bond early at a fixed price'],
    categories: ['Expected loss', 'Risk premium', 'Liquidity premium', 'Taxes', 'Embedded option'],
    answer: [0, 1, 2, 3, 4],
    solution: 'Average losses are expected loss; compensation for losses that arrive in bad times is a risk premium; trading costs and the difficulty of selling are a liquidity premium; Elton and colleagues measured the state-tax effect; and a z-spread on a callable bond includes the issuer’s option.',
  },
  {
    id: 'f09-rs-i5', type: 'mc', kind: 'applied',
    prompt: 'A pension fund may hold only investment-grade bonds. One of its bonds, rated BBB−, is downgraded to BB+. Why might the bond’s spread widen by more than the gap between average BBB and BB spreads?',
    options: ['Investors with investment-grade limits must sell, while fewer buyers can take the bond', 'The downgrade changes the bond’s coupon to the average BB coupon from that date', 'Downgraded bonds stop paying interest until the agency restores the investment-grade rating', 'Its z-spread is now measured against a different government curve'],
    answer: 0,
    feedback: { 1: 'A fixed-rate bond’s coupon does not change with its rating (unless its terms include a step-up, which this one does not mention).', 2: 'A downgrade is not a default; payments continue.', 3: 'The benchmark curve is the same; it is the bond’s price that falls.' },
    solution: 'A fallen angel faces forced selling by holders whose rules require investment grade, and the pool of buyers is smaller, so its price can fall further than the new rating alone would suggest.',
  },
];

export const check = [
  {
    id: 'f09-rs-k1', type: 'mc', kind: 'conceptual',
    prompt: 'Which statement about a credit rating is right?',
    options: ['It is an agency’s opinion that ranks creditworthiness; it is not a guarantee', 'It is a promise by the agency to repay the investors itself if the issuer ever defaults', 'It states the exact probability that the issuer defaults next year', 'It is set by the SEC when the issuer registers its bonds'],
    answer: 0,
    feedback: { 1: 'Agencies do not insure or guarantee the debt they rate.', 2: 'Default tables give historical frequencies by rating; a rating itself is a grade, not a probability.', 3: 'The SEC registers and oversees NRSROs; the agencies assign the ratings.' },
    solution: 'A rating is the agency’s judgment of ability and willingness to pay, a relative ranking; highly rated bonds have defaulted.',
  },
  {
    id: 'f09-rs-k2', type: 'num', kind: 'numerical',
    prompt: 'A fictional two-rating world: a Good issuer stays Good with probability 95%, becomes Weak with 4% and defaults with 1% in a year; a Weak issuer becomes Good with 10%, stays Weak with 80% and defaults with 10%. What is the probability that a Good issuer defaults within two years (%)?',
    answer: 2.35, check: () => (0.01 + 0.95 * 0.01 + 0.04 * 0.10) * 100, unit: '%', places: 2, tol: 0.001,
    wrong: [{ value: 2, say: 'Doubling the one-year rate ignores the issuers that turn Weak in year 1 and then default at 10%.' }, { value: 1.35, say: 'That is the second year’s defaults only. Add the 1% that default in year 1.' }],
    solution: 'Year 1: 1%. Year 2: 95% × 1% + 4% × 10% = 0.95% + 0.40% = 1.35%. Total 2.35%.',
  },
  {
    id: 'f09-rs-k3', type: 'num', kind: 'numerical',
    prompt: 'A subordinated bond’s spread is 1.8%, and investors expect a 25% recovery. What risk-neutral hazard rate does the spread imply (% a year)?',
    answer: 2.4, check: () => 0.018 / 0.75 * 100, unit: '%', places: 2, tol: 0.01,
    wrong: [{ value: 7.2, say: 'That divides by the recovery rate; divide by LGD = 75%.' }],
    solution: '1.8% ÷ (1 − 0.25) = 2.4% a year.',
  },
  {
    id: 'f09-rs-k4', type: 'num', kind: 'numerical',
    prompt: 'A fund holds $1,000,000 (market value) of a bond with a spread duration of 7.0. If the bond’s spread widens by 25 basis points, about how much does the position lose ($)?',
    answer: 17500, check: () => 1e6 * 7.0 * 0.0025, unit: '$', places: 0, tol: 1,
    wrong: [{ value: 175000, say: '25 basis points is 0.25%, or 0.0025.' }, { value: 7000, say: 'Multiply by the spread change too: 7.0 × 0.0025 × $1,000,000.' }],
    solution: '7.0 × 0.0025 × 1,000,000 = $17,500.',
  },
  {
    id: 'f09-rs-k5', type: 'mc', kind: 'applied',
    prompt: 'Brightcup’s notes have a z-spread of 164.1 basis points; an expected-loss model on historical BBB defaults explains 33.5 of them. Which conclusion is best supported?',
    options: ['The 130.6-basis-point gap mostly pays for risks other than average default loss', 'The market expects Brightcup to default five times as often as BBB issuers have in the past', 'The notes are mispriced by 130.6 basis points and will converge to the model price', 'The historical default table must understate BBB defaults by a factor of five'],
    answer: 0,
    feedback: { 1: 'A spread ÷ LGD is a risk-neutral rate, not the market’s forecast: it includes the premium.', 2: 'A premium beyond expected loss is normal (the credit-spread puzzle), not a mispricing.', 3: 'The same gap appears across investment-grade bonds; it is a premium, not an error in the table.' },
    solution: 'Expected loss explains a small part of investment-grade spreads; the rest pays for systematic default risk, downgrades, liquidity, taxes and, here, the call option.',
  },
  {
    id: 'f09-rs-k6', type: 'mc', kind: 'conceptual',
    prompt: 'What did Huang and Huang (2012) find about the share of corporate spreads that credit risk explains?',
    options: ['It is small for investment-grade bonds and much larger for high-yield bonds', 'It is about the same for every rating and every maturity', 'It is large for investment-grade bonds and small for high-yield bonds of every maturity', 'It is close to 100% once taxes are taken into account'],
    answer: 0,
    feedback: { 1: 'They found it varies with rating and maturity: smaller for short-maturity investment-grade bonds.', 2: 'The opposite: credit risk explains much more of high-yield spreads.', 3: 'Taxes were part of Elton and colleagues’ explanation; neither study found credit risk explains nearly all of investment-grade spreads.' },
    solution: 'Calibrated to historical default losses and equity risk premiums, their models explain only a small fraction of investment-grade spreads (smaller still at short maturities) and a much larger share for high-yield bonds.',
  },
];
