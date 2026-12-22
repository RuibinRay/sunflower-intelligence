// duration-and-convexity.ex.js — F09 · Duration and convexity: widgets, practice and the knowledge check (answer keys here).
// Figures from case.js (BOND, DERIVED.bonds, krd10, krdStrip, NOTES); every num item's `check` recomputes its answer.
import { BOND, SPOTS, NOTES, DERIVED as D } from './case.js?v=52';
import * as FI from '../../../core/fixedincome.js?v=52';

const f = (x, d = 2) => x.toFixed(d).replace('-', '−');
const sg = (x, d = 2) => `${x >= 0 ? '+' : '−'}${Math.abs(x).toFixed(d)}`;
const LIST = [['gov2', 'Government 3.00% 2031 (2 years)'], ['gov5', 'Government 4.00% 2034 (5 years)'], ['gov10', 'Government 5.50% 2039 (10 years)'], ['strip7', 'Government strip 2036 (7 years, zero coupon)']];
const KEYS = [1, 2, 3, 5, 7, 10];
const ptw = (y) => FI.priceToWorst(NOTES, NOTES.calls, y);
const straight = (y) => FI.priceAtYield(NOTES.flows, y, NOTES.freq);

export const widgets = {
  'dc-shock': {
    type: 'formula', title: 'Duration, convexity and the exact price',
    intro: 'Four government bonds on 2 January 2029 (fictional), each at its own yield.',
    inputs: [
      { id: 'b', label: 'Bond (1 = 2-year, 2 = 5-year, 3 = 10-year, 4 = 7-year strip)', min: 1, max: 4, step: 1, value: 3, fmt: 'int' },
      { id: 'bp', label: 'Change in yield (basis points)', min: -300, max: 300, step: 25, value: 100, fmt: 'int' },
    ],
    compute: (v) => {
      const [id, name] = LIST[v.b - 1], b = BOND[id], m = D.bonds[id], dy = v.bp / 1e4;
      const pct = (d) => (FI.priceAtYield(b.flows, m.ytm + d, 1) / m.price - 1) * 100;
      const dur = (d) => -m.modified * d * 100, dc = (d) => (-m.modified * d + 0.5 * m.convexity * d * d) * 100;
      const xs = Array.from({ length: 13 }, (_, i) => -300 + 50 * i);
      return {
        headline: { label: `${name}: exact price change`, value: `${sg(pct(dy))}%` },
        rows: [['Price now (per $100)', `$${f(m.price)}`], ['Yield now', `${f(m.ytm * 100)}%`], ['Modified duration; convexity', `${f(m.modified, 3)}; ${f(m.convexity, 2)}`], ['Duration estimate', `${sg(dur(dy))}%`], ['Duration + convexity estimate', `${sg(dc(dy))}%`], ['DV01 for $1 million of face', `$${f(m.dv01 * 1e4)}`]],
        note: Math.abs(v.bp) <= 25 ? 'For a small move the straight-line duration estimate is close to the exact change.' : `Duration alone is off by ${f(Math.abs(dur(dy) - pct(dy)))} points; with convexity, by ${f(Math.abs(dc(dy) - pct(dy)))}. Positive convexity makes the exact change better than the straight line in both directions.`,
        chart: { kind: 'line', x: { label: 'Change in yield (basis points)', values: xs },
          series: [{ name: 'Exact (%)', values: xs.map((x) => Math.round(pct(x / 1e4) * 100) / 100) }, { name: 'Duration (%)', values: xs.map((x) => Math.round(dur(x / 1e4) * 100) / 100) }, { name: 'Duration + convexity (%)', values: xs.map((x) => Math.round(dc(x / 1e4) * 100) / 100) }],
          y: { label: 'Price change (%)', format: 'num' } },
      };
    },
  },
  'dc-callable': {
    type: 'formula', title: 'Brightcup’s callable notes: price to worst',
    intro: 'The 6.25% notes due 2039 (semi-annual coupons, fictional), callable from 2034 at 103.125, 102.083, 101.042 and 100. The price to worst is the course’s approximation, not an option model.',
    inputs: [
      { id: 'y', label: 'Yield of the notes', min: 4, max: 8, step: 0.05, value: 6.35, fmt: 'pct' },
      { id: 's', label: 'Shift used for the effective measures (basis points)', min: 25, max: 100, step: 25, value: 50, fmt: 'int' },
    ],
    compute: (v) => {
      const y = v.y / 100, dy = v.s / 1e4, p0 = ptw(y), pm = ptw(y - dy), pp = ptw(y + dy);
      const ed = (pm - pp) / (2 * p0 * dy), ec = (pm + pp - 2 * p0) / (p0 * dy * dy), sm = FI.flowMeasures(NOTES.flows, y, 2);
      const w = FI.yieldToWorst({ couponRate: NOTES.couponRate, freq: 2, years: 10, price: p0 }, NOTES.calls);
      const ys = Array.from({ length: 17 }, (_, i) => 4 + 0.25 * i);
      return {
        headline: { label: 'Effective duration', value: f(ed, 2) },
        rows: [['Price to worst', f(p0, 3)], ['Straight bond to 2039', f(straight(y), 3)], ['Worst redemption', w.worst === 'maturity' ? 'maturity (2039)' : `call after ${w.worst} years`], ['Straight modified duration', f(sm.modified, 2)], ['Effective convexity', f(ec, 1)], ['Straight convexity', f(sm.convexity, 1)]],
        note: y >= NOTES.couponRate + dy ? 'Above 6.25% plus the step no call is worth making at these yields: the notes behave like a straight bond.' : y > NOTES.couponRate - dy ? 'The step straddles 6.25%, where the approximation switches sharply from maturity to the par call: the negative convexity here is exaggerated, because a real call keeps its time value.' : 'Below 6.25% the notes are priced to a call: shorter duration, a capped price, and negative convexity.',
        chart: { kind: 'line', x: { label: 'Yield (%)', values: ys },
          series: [{ name: 'Straight bond', values: ys.map((x) => Math.round(straight(x / 100) * 100) / 100) }, { name: 'Price to worst', values: ys.map((x) => Math.round(ptw(x / 100) * 100) / 100) }],
          y: { label: 'Price per $100', format: 'num' } },
      };
    },
  },
  'dc-krd': {
    type: 'formula', title: 'Key-rate durations and a twist in the curve',
    intro: 'The spot curve moves by your change at 1 year and at 10 years, in a straight line in between (fictional curve of 2 January 2029).',
    inputs: [
      { id: 's1', label: 'Change in the 1-year spot rate (basis points)', min: -100, max: 100, step: 5, value: -25, fmt: 'int' },
      { id: 's10', label: 'Change in the 10-year spot rate (basis points)', min: -100, max: 100, step: 5, value: 50, fmt: 'int' },
    ],
    compute: (v) => {
      const sh = (t) => (v.s1 + (v.s10 - v.s1) * (t - 1) / 9) / 1e4;
      const row = (id, K) => {
        const est = -K.reduce((s, k) => s + k.duration * sh(k.key), 0) * 100;
        const ex = (FI.priceFromSpots(BOND[id].flows, FI.shiftCurve(SPOTS, sh)) / FI.priceFromSpots(BOND[id].flows, SPOTS) - 1) * 100;
        return { est, ex, contrib: K.map((k) => Math.round(-k.duration * sh(k.key) * 1e4) / 100) };
      };
      const a = row('gov10', D.krd10.list), b = row('strip7', D.krdStrip.list);
      return {
        headline: { label: '10-year bond: key-rate estimate', value: `${sg(a.est)}%` },
        rows: [['10-year bond: exact', `${sg(a.ex)}%`], ['Strip 2036: key-rate estimate', `${sg(b.est)}%`], ['Strip 2036: exact', `${sg(b.ex)}%`], ['Change at the 7-year key', `${sg(sh(7) * 1e4, 1)} basis points`]],
        note: v.s1 === v.s10 ? 'A parallel shift: the key-rate estimate is the duration estimate.' : 'A twist: the strip responds only to the 7-year rate, the 10-year bond mostly to the 10-year rate. The gap between estimate and exact is convexity.',
        chart: { kind: 'bar', x: { label: 'Key maturity (years)', values: KEYS },
          series: [{ name: '10-year bond: contribution (%)', values: a.contrib }, { name: 'Strip: contribution (%)', values: b.contrib }],
          y: { label: 'Contribution to price change (%)', format: 'num' } },
      };
    },
  },
};

const g10 = D.bonds.gov10, g5 = D.bonds.gov5;

export const guided = [
  {
    id: 'f09-dc-g1', type: 'num', kind: 'numerical',
    prompt: 'A corporate bond is priced at $96.50 per $100 of face value and has a modified duration of 6.20. A fund holds $5 million of face value. What is the position’s DV01, in dollars per basis point?',
    answer: 2991.5, check: () => 6.2 * 96.5 * 0.0001 * (5e6 / 100), unit: '$', places: 2, tol: 0.5,
    wrong: [{ value: 0.05983, say: 'That is the DV01 per $100 of face. Scale it to the position: $5 million of face is 50,000 lots of $100.' }, { value: 3100, say: 'Use the price, not the face value: DV01 = modified duration × price × 0.0001.' }],
    hints: ['DV01 per $100 = modified duration × price × 0.0001.', '6.20 × 96.50 × 0.0001 = 0.05983; multiply by 5,000,000 ÷ 100.'],
    solution: 'Per $100: 6.20 × 96.50 × 0.0001 = 0.05983. The position is 50,000 lots of $100, so DV01 = 0.05983 × 50,000 = $2,991.50 a basis point.',
  },
  {
    id: 'f09-dc-g2', type: 'steps', kind: 'numerical',
    prompt: 'A callable utility bond (fictional) is worth 101.20 today. Repriced with a call model, it is worth 103.10 if rates fall 50 basis points and 98.70 if they rise 50 basis points.',
    steps: [
      { id: 'f09-dc-g2a', type: 'num', kind: 'numerical', prompt: 'Effective duration (2 decimals)?', answer: 4.35, check: () => (103.1 - 98.7) / (2 * 101.2 * 0.005), unit: '', places: 2, tol: 0.005, hints: ['(P₋ − P₊) ÷ (2 × P₀ × Δy), with Δy = 0.005.'], wrong: [{ value: 8.70, say: 'Divide by 2 × P₀ × Δy: the price change is spread over a total move of 100 basis points.' }] },
      { id: 'f09-dc-g2b', type: 'num', kind: 'numerical', prompt: 'Effective convexity (whole number)?', answer: -237, check: () => (103.1 + 98.7 - 2 * 101.2) / (101.2 * 0.005 ** 2), unit: '', places: 0, tol: 0.5, hints: ['(P₋ + P₊ − 2P₀) ÷ (P₀ × Δy²).', '103.10 + 98.70 − 202.40 = −0.60; divide by 101.20 × 0.000025.'], wrong: [{ value: 237, say: 'The numerator is negative (the two shifted prices add to less than twice today’s), so the convexity is negative.' }] },
    ],
    solution: 'Effective duration = (103.10 − 98.70) ÷ (2 × 101.20 × 0.005) = 4.40 ÷ 1.012 = 4.35. Effective convexity = (103.10 + 98.70 − 202.40) ÷ (101.20 × 0.000025) = −0.60 ÷ 0.00253 = −237: the bond gains 1.90 when rates fall but loses 2.50 when they rise.',
  },
  {
    id: 'f09-dc-g3', type: 'num', kind: 'numerical',
    prompt: 'A portfolio holds $3 million of bonds with duration 2.0, $5 million with duration 6.0 and $2 million with duration 9.0 (all measured against the same parallel shift). What is the portfolio’s duration?',
    answer: 5.4, check: () => (3 * 2 + 5 * 6 + 2 * 9) / 10, unit: 'years', places: 2, tol: 0.005,
    wrong: [{ value: 5.67, say: 'That is the simple average of 2, 6 and 9. Weight each duration by its holding’s market value.' }],
    hints: ['Weight each duration by its share of the $10 million.', '0.3 × 2.0 + 0.5 × 6.0 + 0.2 × 9.0.'],
    solution: '0.3 × 2.0 + 0.5 × 6.0 + 0.2 × 9.0 = 0.6 + 3.0 + 1.8 = 5.4 years.',
  },
  {
    id: 'f09-dc-g4', type: 'mc', kind: 'conceptual',
    prompt: 'Why does modified duration overstate how much Brightcup’s callable notes would gain if rates fell sharply?',
    options: ['It ignores the notes’ semi-annual coupons, which would shorten their duration if they were counted properly', 'Modified duration applies only to government bonds and cannot be used for any corporate bond', 'It treats the cash flows as fixed, but Brightcup would call the notes early', 'It is built for a one-point move, and rates seldom move that far in a single year'],
    answer: 2,
    feedback: { 0: 'The coupon frequency is already in the calculation (yield ÷ 2 a period); the problem is that the cash flows change.', 3: 'The size of the move matters for convexity, but the bias here comes from the call, which changes the cash flows.', 1: 'It applies to any option-free bond, corporate or government; it fails for bonds whose cash flows depend on rates.' },
    hints: ['What happens to the notes’ cash flows if rates fall well below 6.25%?'],
    solution: 'Modified duration discounts fixed cash flows. If rates fall, Brightcup calls the notes and the investor gets the call price early, so the price is capped near the call prices. Effective duration, from repricing with the call, captures that.',
  },
];

export const independent = [
  {
    id: 'f09-dc-i1', type: 'num', kind: 'numerical',
    prompt: 'A bond has modified duration 8.50 and convexity 90. Estimate its percentage price change if its yield rises 1.5 percentage points, using duration and convexity (2 decimals).',
    answer: -11.74, check: () => (-8.5 * 0.015 + 0.5 * 90 * 0.015 ** 2) * 100, unit: '%', places: 2, tol: 0.01,
    wrong: [{ value: -12.75, say: 'That is duration alone. Add ½ × 90 × 0.015² = +1.01%.' }, { value: -13.76, say: 'The convexity term is added, not subtracted, for a bond with positive convexity: it cushions the fall.' }],
    solution: '−8.50 × 0.015 = −12.75%; ½ × 90 × 0.015² = +1.0125%; total −11.74%.',
  },
  {
    id: 'f09-dc-i2', type: 'num', kind: 'applied',
    prompt: `A dealer holds $2 million of face value of the government 5.50% 2039 bond (DV01 ${f(g10.dv01, 4)} per $100) and wants to hedge its rate risk by selling the government 4.00% 2034 bond (DV01 ${f(g5.dv01, 4)} per $100). How much face value of the 2034 bond should it sell ($)?`,
    answer: Math.round(2e6 * g10.dv01 / g5.dv01), check: () => 2e6 * (g10.modified * g10.price) / (g5.modified * g5.price), unit: '$', places: 0, tol: 1500,
    wrong: [{ value: Math.round(2e6 * g5.dv01 / g10.dv01), say: 'The ratio is upside down: the 2034 bond is less sensitive, so more of it is needed, not less.' }],
    solution: `Hedge ratio = ${f(g10.dv01, 4)} ÷ ${f(g5.dv01, 4)} = ${f(g10.dv01 / g5.dv01, 3)}; face to sell = $2,000,000 × ${f(g10.dv01 / g5.dv01, 3)} ≈ $${Math.round(2e6 * g10.dv01 / g5.dv01).toLocaleString('en-US')}. The DV01s then cancel for a parallel move.`,
  },
  {
    id: 'f09-dc-i3', type: 'num', kind: 'numerical',
    prompt: 'A bond’s key-rate durations are 0.5 at 2 years, 1.8 at 5 years and 3.0 at 10 years (zero elsewhere). The 2-year spot rate rises 0.30 points, the 5-year rises 0.10 and the 10-year falls 0.20. Estimate the percentage price change (2 decimals).',
    answer: 0.27, check: () => -(0.5 * 0.003 + 1.8 * 0.001 + 3.0 * -0.002) * 100, unit: '%', places: 2, tol: 0.005,
    wrong: [{ value: -0.27, say: 'Prices move opposite to rates: the large fall at 10 years outweighs the rises, so the price goes up.' }],
    solution: '−(0.5 × 0.003 + 1.8 × 0.001 + 3.0 × (−0.002)) = −(0.0015 + 0.0018 − 0.0060) = +0.0027, a rise of 0.27%.',
  },
  {
    id: 'f09-dc-i4', type: 'classify', kind: 'conceptual',
    prompt: 'For which holdings is modified (yield) duration an adequate measure of rate risk, and for which do you need effective duration from a model?',
    items: ['A 7-year government bond with fixed annual coupons', 'A corporate bond callable at par next year, trading at 101', 'A pool of fixed-rate mortgages whose borrowers can repay early', 'A 10-year zero-coupon government strip'],
    categories: ['Modified duration is adequate', 'Needs effective duration'],
    answer: [0, 1, 1, 0],
    feedback: { 1: 'A bond trading above its call price is likely to be called: its cash flows depend on rates.', 2: 'Borrowers repay faster when rates fall, so the pool’s cash flows change with rates (the securitisation lesson).' },
    solution: 'Option-free bonds (the government bond and the strip) have fixed cash flows, so modified duration works. The callable bond and the mortgage pool have cash flows that change with rates: reprice them with a model and use effective duration.',
  },
  {
    id: 'f09-dc-i5', type: 'mc', kind: 'applied',
    prompt: 'In the case’s flattener the 1-year spot rate rises 0.50 points, the 10-year falls 0.25, and the change is linear in between, so the 7-year rate does not move. A manager holds the 7-year strip and the 10-year 5.50% bond. What happens?',
    options: ['Both prices rise, because rates at the long end of the curve fall', 'The strip is unchanged; the 10-year bond rises', 'Both prices fall, because rates at the short end of the curve rise', 'The strip rises and the 10-year bond’s price does not change'],
    answer: 1,
    feedback: { 0: 'The strip’s single payment sits at the 7-year key, where the rate does not move.', 2: 'The 10-year bond’s risk is mostly at the 10-year key, where rates fall.', 3: 'The 7-year rate is the one that does not move, not the 10-year.' },
    solution: 'The strip’s key-rate duration is all at 7 years, where the change is zero, so its price does not move. The 10-year bond’s key-rate durations sit mostly at 10 years, where rates fall, so it gains (about 1.4%).',
  },
];

export const check = [
  {
    id: 'f09-dc-k1', type: 'mc', kind: 'conceptual',
    prompt: 'What does negative convexity mean for a bond’s holder?',
    options: ['The bond’s price rises when interest rates rise, the opposite of a normal bond', 'The bond has a negative duration, so it can hedge a long bond position', 'The bond’s duration is longer than its maturity, because of the bend in its price curve', 'It gains less than duration predicts when rates fall, and loses more when they rise'],
    answer: 3,
    feedback: { 0: 'That would be negative duration; negative convexity concerns the bend of the price curve, not its slope.', 1: 'A callable bond still has positive duration; it is the curvature that turns negative.', 2: 'Duration does not exceed maturity for an ordinary bond; convexity is about the curve’s shape.' },
    solution: 'The price–yield curve bends downward, so the bond underperforms the duration line in both directions: a capped upside and a full downside.',
  },
  {
    id: 'f09-dc-k2', type: 'num', kind: 'numerical',
    prompt: `The government 5.50% 2039 bond is priced at $${f(g10.price)} with modified duration ${f(g10.modified, 3)}. What is the DV01 of $10 million of face value, in dollars per basis point?`,
    answer: Math.round(g10.modified * g10.price * 1e-4 * 1e5), check: () => g10.modified * g10.price * 0.0001 * (10e6 / 100), unit: '$', places: 0, tol: 5,
    wrong: [{ value: Math.round(g10.modified * 1e7 * 1e-4), say: `Use the price, not the face value: the position is worth $10 million × ${f(g10.price / 100, 4)}.` }],
    solution: `${f(g10.modified, 3)} × ${f(g10.price)} × 0.0001 = ${f(g10.dv01, 5)} per $100; × 100,000 = about $${Math.round(g10.dv01 * 1e5).toLocaleString('en-US')} a basis point.`,
  },
  {
    id: 'f09-dc-k3', type: 'num', kind: 'numerical',
    prompt: 'A mortgage-backed bond is worth 98.00. Repriced with a prepayment model it is worth 99.60 if rates fall 25 basis points and 96.10 if they rise 25 basis points. What is its effective convexity (whole number)?',
    answer: -490, check: () => (99.6 + 96.1 - 2 * 98) / (98 * 0.0025 ** 2), unit: '', places: 0, tol: 1,
    wrong: [{ value: -4.9, say: 'Divide by Δy², with Δy = 0.0025: 0.0025² = 0.00000625.' }],
    solution: '(99.60 + 96.10 − 196.00) ÷ (98.00 × 0.0025²) = −0.30 ÷ 0.0006125 = −490.',
  },
  {
    id: 'f09-dc-k4', type: 'mc', kind: 'applied',
    prompt: 'An insurer holds Brightcup’s callable notes and government bonds, and wants one number for the whole portfolio’s rate risk. What should it do?',
    options: ['Average the modified durations of all the holdings, giving each bond the same weight in the result', 'Use the notes’ straight modified duration, since Brightcup may never exercise the call at all', 'Value-weight effective durations, all found by repricing against the same shift', 'Report the notes’ maturity in place of their duration, because callable bonds have no duration'],
    answer: 2,
    feedback: { 0: 'An equal-weight average ignores the holdings’ sizes, and modified duration ignores the call.', 1: 'The call changes the cash flows whenever it is close to the money; effective duration allows for that.', 3: 'Maturity is not a duration, and for a callable bond the effective life is shorter than maturity.' },
    solution: 'Measure every holding the same way (effective duration against the same parallel shift; for option-free bonds it equals curve duration) and take the value-weighted average.',
  },
  {
    id: 'f09-dc-k5', type: 'num', kind: 'applied',
    prompt: 'A fund holds three bonds with DV01s of $1,200, $3,450 and $2,350 a basis point. The fund is worth $14 million. What is its duration (2 decimals)?',
    answer: 5, check: () => (1200 + 3450 + 2350) / (14e6 * 0.0001), unit: 'years', places: 2, tol: 0.005,
    wrong: [{ value: 7000, say: 'That is the portfolio’s DV01. Duration = DV01 ÷ (value × 0.0001).' }],
    solution: 'Portfolio DV01 = 1,200 + 3,450 + 2,350 = $7,000. Duration = 7,000 ÷ (14,000,000 × 0.0001) = 5.00.',
  },
  {
    id: 'f09-dc-k6', type: 'mc', kind: 'conceptual',
    prompt: 'A bond’s key-rate durations at 1, 2, 3, 5, 7 and 10 years add up to what?',
    options: ['Its Macaulay duration measured at its own yield to maturity', 'Its effective duration for a parallel shift', 'Its maturity in years, for coupon bonds and zero-coupon bonds alike', 'Zero, because the up and down bumps cancel each other out'],
    answer: 1,
    feedback: { 0: 'Close in size, but key-rate bumps move the spot curve, so they add up to the curve (effective) duration, not a yield-based Macaulay duration.', 2: 'Only a zero-coupon bond’s Macaulay duration equals its maturity; its key-rate durations add up to its curve duration, which is a little shorter.', 3: 'The bumps all have the same sign and together make a parallel shift.' },
    solution: 'The triangular bumps at the keys add up to a parallel shift of the whole curve, so the key-rate durations add up to the effective (curve) duration.',
  },
];
