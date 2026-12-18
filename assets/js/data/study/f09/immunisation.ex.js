// immunisation.ex.js — F09 · Immunisation and liability matching: widgets, practice and the knowledge check (answer keys here).
// Figures from case.js (BOND, SPOTS, DERIVED.immunise); every num item's `check` recomputes its answer.
import { BOND, SPOTS, SCENARIOS, DERIVED as D } from './case.js?v=46';
import * as FI from '../../../core/fixedincome.js?v=46';

const usd = (x, d = 0) => `${x < 0 ? '−' : ''}$${Math.abs(x).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d })}`;
const sgn = (x, d = 2) => `${x >= 0 ? '+' : '−'}$${Math.abs(x).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d })}`;
const IM = D.immunise, [H2, H5] = IM.holdings;
const STEEP = SCENARIOS.steepener.spots;
const steepSurplus = H2.units * FI.priceFromSpots(BOND.gov2.flows, STEEP) + H5.units * FI.priceFromSpots(BOND.gov5.flows, STEEP) - 40000 * FI.dfAt(STEEP, 3);
const ONE = [['gov2', 'Government 3.00% 2031'], ['gov5', 'Government 4.00% 2034'], ['gov10', 'Government 5.50% 2039']];

export const widgets = {
  'im-shift': {
    type: 'formula', title: 'Is the $40,000 still covered?',
    intro: `The client has ${usd(H2.value)} in the 2-year bond and ${usd(H5.value)} in the 5-year (immunised), or the same ${usd(IM.liability.price)} in one bond. The curve moves at once; the change is straight-line between the 1-year and 10-year rates (fictional).`,
    inputs: [
      { id: 's1', label: 'Change in the 1-year spot rate (basis points)', min: -200, max: 200, step: 10, value: 100, fmt: 'int' },
      { id: 's10', label: 'Change in the 10-year spot rate (basis points)', min: -200, max: 200, step: 10, value: 100, fmt: 'int' },
      { id: 'b', label: 'Comparison: all in one bond (1 = 2-year, 2 = 5-year, 3 = 10-year)', min: 1, max: 3, step: 1, value: 3, fmt: 'int' },
    ],
    compute: (v) => {
      const [id, name] = ONE[v.b - 1], u = IM.liability.price / BOND[id].price;
      const liab = (sp) => 40000 * FI.dfAt(sp, 3);
      const imm = (sp) => H2.units * FI.priceFromSpots(BOND.gov2.flows, sp) + H5.units * FI.priceFromSpots(BOND.gov5.flows, sp) - liab(sp);
      const one = (sp) => u * FI.priceFromSpots(BOND[id].flows, sp) - liab(sp);
      const sp = FI.shiftCurve(SPOTS, (t) => (v.s1 + (v.s10 - v.s1) * (t - 1) / 9) / 1e4);
      const xs = Array.from({ length: 9 }, (_, i) => -200 + 50 * i);
      const par = (x) => FI.shiftCurve(SPOTS, x / 1e4);
      return {
        headline: { label: 'Immunised portfolio: surplus', value: sgn(imm(sp)) },
        rows: [['Liability (present value)', usd(liab(sp), 2)], ['Immunised assets', usd(imm(sp) + liab(sp), 2)], [`All in the ${name}: surplus`, sgn(one(sp))]],
        note: v.s1 === v.s10 ? 'A parallel shift: the immunised portfolio stays just ahead, as Redington’s conditions promise.' : 'A twist: the immunised portfolio is no longer protected. It loses when the 5-year rate rises relative to the 3-year rate.',
        chart: { kind: 'line', x: { label: 'Parallel shift (basis points)', values: xs },
          series: [{ name: 'Immunised: surplus ($)', values: xs.map((x) => Math.round(imm(par(x)) * 100) / 100) }, { name: `All in the ${name}: surplus ($)`, values: xs.map((x) => Math.round(one(par(x)) * 100) / 100) }],
          y: { label: 'Surplus ($)', format: 'num' } },
      };
    },
  },
};

export const guided = [
  {
    id: 'f09-im-g1', type: 'num', kind: 'numerical',
    prompt: 'A business must pay $50,000 in exactly four years. The 4-year spot rate is 4.50% a year (annual compounding). What is the liability’s present value ($)?',
    answer: 41928.07, check: () => 50000 / 1.045 ** 4, unit: '$', places: 2, tol: 0.5,
    wrong: [{ value: 42372.88, say: 'That uses simple interest (1 + 4 × 0.045). Discount with compounding: divide by 1.045⁴.' }],
    hints: ['A single payment is discounted at the spot rate for its date.', '50,000 ÷ 1.045⁴.'],
    solution: '1.045⁴ = 1.19252; 50,000 ÷ 1.19252 = $41,928.07.',
  },
  {
    id: 'f09-im-g2', type: 'steps', kind: 'numerical',
    prompt: 'A liability has a present value of $100,000 and a duration of 4.0. Bond A has a duration of 1.9 and bond B a duration of 6.2 (measured the same way).',
    steps: [
      { id: 'f09-im-g2a', type: 'num', kind: 'numerical', prompt: 'How much should be held in bond A ($)?', answer: 51162.79, check: () => 100000 * (4 - 6.2) / (1.9 - 6.2), unit: '$', places: 2, tol: 1, hints: ['w_A = (D_L − D_B) ÷ (D_A − D_B).', '(4.0 − 6.2) ÷ (1.9 − 6.2) = 0.5116.'], wrong: [{ value: 48837.21, say: 'That is the amount for bond B. Bond A’s weight is (D_L − D_B) ÷ (D_A − D_B).' }] },
      { id: 'f09-im-g2b', type: 'num', kind: 'numerical', prompt: 'And in bond B ($)?', answer: 48837.21, check: () => 100000 - 100000 * (4 - 6.2) / (1.9 - 6.2), unit: '$', places: 2, tol: 1, hints: ['The two values must add up to the liability’s present value.'] },
    ],
    solution: 'w_A = (4.0 − 6.2) ÷ (1.9 − 6.2) = 0.5116, so $51,162.79 in A and $48,837.21 in B. Check: 0.5116 × 1.9 + 0.4884 × 6.2 = 4.0.',
  },
  {
    id: 'f09-im-g3', type: 'mc', kind: 'conceptual',
    prompt: 'Assets and a liability have equal present values and equal durations. Which extra condition makes sure that a small parallel shift in rates, up or down, leaves the assets worth at least the liability?',
    options: ['The assets must have a longer maturity than the liability, so that they are still held on the day the payment is due', 'The assets’ convexity must exceed the liability’s', 'The assets must pay higher coupons than the yield on the liability, so they earn more over time', 'The assets must be bought at a price below par'],
    answer: 1,
    feedback: { 0: 'Maturity is not the issue; with durations matched, it is the curvature of the value that decides the sign of the surplus.', 2: 'Higher coupons change duration, but the condition that makes the surplus curve upward is about convexity.', 3: 'Buying below par does not change how value responds to rates.' },
    hints: ['With equal values and durations, the surplus is flat at today’s rates. What makes it curve upward?'],
    solution: 'Redington’s third condition: with value and duration matched, the surplus has zero slope, and greater convexity for the assets makes it curve upward, so a small move either way leaves a small surplus.',
  },
  {
    id: 'f09-im-g4', type: 'steps', kind: 'applied',
    prompt: 'A fund holds $60,000 to meet a payment of $70,000 in five years. The payment’s present value on today’s curve is $56,000. The manager uses contingent immunisation.',
    steps: [
      { id: 'f09-im-g4a', type: 'num', kind: 'numerical', prompt: 'What is the cushion ($)?', answer: 4000, check: () => 60000 - 56000, unit: '$', places: 0, tol: 0.5, hints: ['Assets − present value of the liability.'] },
      { id: 'f09-im-g4b', type: 'num', kind: 'numerical', prompt: 'What is the lowest acceptable return a year (%, 2 decimals)?', answer: 3.13, check: () => ((70000 / 60000) ** (1 / 5) - 1) * 100, unit: '%', places: 2, tol: 0.01, hints: ['The fund must grow from $60,000 to $70,000 in five years.', '(70,000 ÷ 60,000)^(1/5) − 1.'], wrong: [{ value: 3.33, say: 'That divides the total gain by five (simple interest). Use the compound rate: (70,000 ÷ 60,000)^(1/5) − 1.' }] },
    ],
    solution: 'Cushion = $60,000 − $56,000 = $4,000. Minimum return = (70,000 ÷ 60,000)^(1/5) − 1 = 3.13% a year. While the surplus stays positive the manager may take active positions; if it reaches zero the fund is immunised and locks in the $70,000.',
  },
];

export const independent = [
  {
    id: 'f09-im-i1', type: 'classify', kind: 'conceptual',
    prompt: 'A liability has a present value of $50,000, a duration of 4.0 and a convexity of 20. Which of these portfolios immunise it?',
    items: ['Value $50,000, duration 4.0, convexity 25', 'Value $50,000, duration 4.0, convexity 15', 'Value $50,000, duration 5.0, convexity 30', 'Value $48,000, duration 4.0, convexity 25'],
    categories: ['Meets all three conditions', 'Fails a condition'],
    answer: [0, 1, 1, 1],
    feedback: { 1: 'Its convexity is below the liability’s, so a move either way leaves a shortfall.', 2: 'Its duration is too long: a rise in rates hurts the assets more than the liability.', 3: 'It is worth less than the liability from the start.' },
    solution: 'Only the first: equal value, equal duration and greater convexity. The others fail the convexity, duration and value conditions in turn.',
  },
  {
    id: 'f09-im-i2', type: 'num', kind: 'applied',
    prompt: 'A client must pay $30,000 in two years and wants to dedicate a 2-year bond paying a 5% annual coupon, priced at $101.20 per $100 of face. The first coupon will be held as cash earning nothing. What does the bond cost ($)?',
    answer: 27600, check: () => 30000 / (5 + 105) * 101.2, unit: '$', places: 0, tol: 1,
    wrong: [{ value: 28914, say: 'That covers the liability with the final payment alone ($105 a unit). The first-year coupon is also there on the day, so each unit provides $110.' }],
    solution: 'Each $100 of face pays $5 after one year (held) and $105 at maturity: $110 on the day. Units = 30,000 ÷ 110 = 272.73; cost = 272.73 × $101.20 = $27,600.',
  },
  {
    id: 'f09-im-i3', type: 'mc', kind: 'conceptual',
    prompt: 'A year after a portfolio was immunised, rates have not moved. The liability is a year closer. What has happened, and what should the manager do?',
    options: ['Nothing has changed, because rates are the same as a year ago and the conditions still hold', 'The bonds’ duration fell by less than the liability’s; shift to the shorter bond', 'The bonds’ duration fell by more than the liability’s, so buy more of the longer bond to restore the match', 'The surplus is now negative, so the portfolio must be sold and the payment funded from elsewhere'],
    answer: 1,
    feedback: { 0: 'Time alone changes durations: a single payment’s duration falls one-for-one with time, a coupon bond’s more slowly.', 2: 'It is the other way round: coupon bonds’ durations fall by less than a year in a year.', 3: 'With no change in rates the surplus need not be negative; the problem is that the durations no longer match.' },
    solution: 'A single payment’s duration falls about one-for-one with time; a coupon bond’s falls more slowly. The bonds become too long and must be shortened, by moving from the longer bond to the shorter one; the year’s coupons, held as cash, shorten the portfolio too, so they are reinvested as part of the rebalance.',
  },
  {
    id: 'f09-im-i4', type: 'num', kind: 'numerical',
    prompt: 'A fund has assets of $105,000 with a duration of 8.0 and a liability with present value $100,000 and duration 5.0. Using durations only, how large a parallel rise in rates would wipe out the surplus (percentage points, 2 decimals)?',
    answer: 1.47, check: () => (105000 - 100000) / (105000 * 8 - 100000 * 5) * 100, unit: 'points', places: 2, tol: 0.01,
    wrong: [{ value: 1.67, say: 'The liability also falls in value when rates rise. Divide the cushion by assets × their duration − liability × its duration.' }],
    solution: 'Cushion $5,000. For a rise Δy the surplus falls by about (105,000 × 8 − 100,000 × 5) × Δy = 340,000 × Δy. Δy = 5,000 ÷ 340,000 = 0.0147, about 1.47 points.',
  },
  {
    id: 'f09-im-i5', type: 'mc', kind: 'applied',
    prompt: 'The client’s $40,000 is immunised with the 2-year and 5-year government bonds. Which of these could still leave the client short on the day?',
    options: ['A parallel rise of half a point in every spot rate', 'A parallel fall of half a point in every spot rate', 'A steepening of the curve between 2 and 5 years', 'A rise in the price of both bonds by the same percentage as the liability'],
    answer: 2,
    feedback: { 0: 'Redington’s conditions protect against small parallel shifts in either direction.', 1: 'A parallel fall is covered too; the convexity condition leaves a small surplus.', 3: 'If assets and liability change by the same percentage, and start equal, the surplus stays at zero.' },
    solution: 'A twist: the steepener lowers the 3-year rate (raising the liability) while raising the 5-year rate (lowering the 5-year bond). In the case’s steepener the immunised portfolio is about $58 short.',
  },
];

export const check = [
  {
    id: 'f09-im-k1', type: 'mc', kind: 'conceptual',
    prompt: 'Why is a single liability immunised with one bond shorter and one longer than the liability date, rather than with two bonds maturing on that date?',
    options: ['Bonds maturing on the liability date are always more expensive than other bonds, so they waste money', 'Two bonds maturing on the same date would have different durations, so they cannot be combined at all', 'A shorter bond pays back early, which is the safer choice for an investor when rates fall', 'Spreading cash flows around the date lifts the assets’ convexity above the liability’s'],
    answer: 3,
    feedback: { 0: 'Price is not the reason; the cash flows’ spread is.', 1: 'Durations differ with coupons, but the point is the convexity condition.', 2: 'A shorter bond alone suffers reinvestment risk when rates fall; it is the combination that works.' },
    solution: 'Convexity grows with the spread of cash flows around the duration. Bracketing the date makes the assets more convex than the single payment, so Redington’s third condition holds.',
  },
  {
    id: 'f09-im-k2', type: 'num', kind: 'numerical',
    prompt: 'A liability has a present value of $80,000 and a duration of 3.5. The manager will use a bond with duration 2.0 and a bond with duration 7.0. How much goes into the 7.0-duration bond ($)?',
    answer: 24000, check: () => 80000 * (3.5 - 2) / (7 - 2), unit: '$', places: 0, tol: 1,
    wrong: [{ value: 56000, say: 'That is the amount for the 2.0-duration bond. The longer bond’s weight is (D_L − D_short) ÷ (D_long − D_short).' }],
    solution: 'w = (3.5 − 2.0) ÷ (7.0 − 2.0) = 0.30; 0.30 × $80,000 = $24,000 in the longer bond and $56,000 in the shorter.',
  },
  {
    id: 'f09-im-k3', type: 'num', kind: 'applied',
    prompt: 'A client must pay $25,000 in two years. The 2-year spot rate is 4.00%. What does a zero-coupon bond that dedicates the payment cost ($)?',
    answer: 23113.91, check: () => 25000 / 1.04 ** 2, unit: '$', places: 2, tol: 0.5,
    wrong: [{ value: 23076.92, say: 'That is simple interest (1 + 2 × 0.04). Discount with compounding: 25,000 ÷ 1.04².' }],
    solution: '$25,000 ÷ 1.04² = $23,113.91: exactly the liability’s present value, with nothing to reinvest or rebalance.',
  },
  {
    id: 'f09-im-k4', type: 'mc', kind: 'applied',
    prompt: `In the case’s steepener (the 1-year rate down 0.25 points, the 10-year up 0.50), the 2-and-5-year immunised portfolio for the $40,000 ends ${sgn(steepSurplus)} against the liability. Why?`,
    options: ['The portfolio’s convexity is too low to protect it against any move in rates larger than a single basis point', 'The 2-year bond defaults in the steepener, so the payments it was due to make are lost', 'The steepener is a parallel shift, and immunisation protects only against twists in the curve', 'The 3-year rate falls and the 5-year rises: the liability gains, the 5-year bond loses'],
    answer: 3,
    feedback: { 0: 'The convexity condition holds and protects against parallel moves of a full point; the problem is the twist.', 1: 'Government bonds are treated as default-free here; the loss comes from the shape of the move.', 2: 'It is the other way round: immunisation protects against parallel shifts, and a steepener is a twist.' },
    solution: 'Immunisation matches value and duration for parallel shifts. In a steepener the 3-year rate falls (raising the liability) and the 5-year rises (cutting the 5-year bond), so the portfolio falls short.',
  },
  {
    id: 'f09-im-k5', type: 'num', kind: 'numerical',
    prompt: 'A fund of $45,000 must grow to meet a payment of $50,000 in four years. Under contingent immunisation, what is the lowest return a year the manager must lock in (%, 2 decimals)?',
    answer: 2.67, check: () => ((50000 / 45000) ** (1 / 4) - 1) * 100, unit: '%', places: 2, tol: 0.01,
    wrong: [{ value: 2.78, say: 'That divides the 11.1% gain by four. Use the compound rate: (50,000 ÷ 45,000)^(1/4) − 1.' }],
    solution: '(50,000 ÷ 45,000)^(1/4) − 1 = 1.1111^0.25 − 1 = 2.67% a year.',
  },
  {
    id: 'f09-im-k6', type: 'mc', kind: 'applied',
    prompt: 'A client must pay a known amount in 18 months and wants a plan that needs no further attention. What fits best?',
    options: ['A 10-year government bond, sold after 18 months', 'Two coupon bonds bracketing the date, immunised and rebalanced every quarter', 'A zero-coupon government bond maturing on the payment date', 'Contingent immunisation in a corporate bond fund, switching to government bonds if the cushion runs out'],
    answer: 2,
    feedback: { 0: 'The 10-year bond would have to be sold before maturity, so a rise in rates would leave the client short.', 1: 'That protects against parallel moves but needs rebalancing, which is the attention the client wants to avoid.', 3: 'Contingent immunisation is active management; it needs watching and carries credit risk.' },
    solution: 'Dedication with a zero-coupon bond maturing on the day: its payment is exactly the liability, with nothing to reinvest, rebalance or sell.',
  },
];
