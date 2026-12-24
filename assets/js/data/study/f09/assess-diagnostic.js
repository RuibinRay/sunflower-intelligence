// assess-diagnostic.js — F09 diagnostic: ten items across the three modules; `route` suggests where to start. The
// issuers and figures here are fictional and introduced here.
import * as FI from '../../../core/fixedincome.js?v=50';

const pct = (x, d = 2) => (x * 100).toFixed(d);
const p4 = FI.priceAtYield(FI.flowsTo({ couponRate: 0.06, freq: 1, years: 4 }), 0.05, 1);
const f13 = ((1.044 ** 3) / 1.035) ** 0.5 - 1;
const dP = -6.2 / 1.05 * 0.005;
const be = FI.breakevenInflation(0.046, 0.021);

export const items = [
  {
    id: 'f09-dg-1', lesson: 'bond-features-and-covenants', type: 'order', kind: 'conceptual',
    prompt: 'Brennock Foods has gone into liquidation. Put its claims in the order they are paid, first to last.',
    items: ['A bank loan secured on its factories', 'Its senior unsecured bonds', 'Its subordinated bonds', 'Its shareholders'],
    solution: 'Secured lenders are paid first from the assets they hold security over; then senior unsecured creditors; then subordinated creditors, who agreed to rank behind them; shareholders get only what is left, usually nothing.',
  },
  {
    id: 'f09-dg-2', lesson: 'yield-measures', type: 'num', kind: 'numerical',
    prompt: 'A 6% annual-coupon bond has four years to run. What is its price per 100 of face value if its yield to maturity is 5% (2 decimals)?',
    answer: Math.round(p4 * 100) / 100, check: () => 6 * (1 - 1.05 ** -4) / 0.05 + 100 / 1.05 ** 4, unit: '', places: 2, tol: 0.01,
    wrong: [{ value: 104, say: 'That adds the yield gap for each year without discounting: 4 × (6 − 5). Discount each payment at 5% a year.' }],
    solution: `Price = 6 × [1 − 1.05<sup>−4</sup>] ÷ 0.05 + 100 ÷ 1.05⁴ = 21.276 + 82.270 = ${p4.toFixed(2)}. The coupon is above the yield, so the bond trades above par.`,
  },
  {
    id: 'f09-dg-3', lesson: 'spot-and-forward-rates', type: 'num', kind: 'numerical',
    prompt: 'The one-year spot rate is 3.50% and the three-year spot rate 4.40% (annual compounding). What annual rate does the curve imply for a two-year loan starting in one year (%, 3 decimals)?',
    answer: Math.round(f13 * 1e5) / 1e3, check: () => (1.044 ** 3 / 1.035) ** 0.5 * 100 - 100, unit: '%', places: 3, tol: 0.002,
    wrong: [{ value: 4.85, say: 'That is the simple average, (3 × 4.40 − 3.50) ÷ 2. Compound: (1.044³ ÷ 1.035)<sup>1/2</sup> − 1.' }],
    solution: `(1 + f)² = 1.044³ ÷ 1.035, so f = ${pct(f13, 3)}% a year. Investing for three years must earn the same as one year at 3.50% followed by two at the forward rate.`,
  },
  {
    id: 'f09-dg-4', lesson: 'term-structure-theories', type: 'mc', kind: 'conceptual',
    prompt: 'The government yield curve slopes down: 2-year yields are above 10-year yields. Under the pure expectations theory, what does the market expect?',
    options: ['Short-term rates to fall in the years ahead', 'Short-term rates to rise in the years ahead', 'Inflation to be the same at every maturity', 'Long bonds to return more than short ones'],
    answer: 0,
    feedback: { 1: 'That is what an upward-sloping curve signals under pure expectations.', 2: 'The theory is about expected short rates, not inflation.', 3: 'Under pure expectations every maturity has the same expected return over any period.' },
    solution: 'Under pure expectations a long yield is the average of expected future short rates. Long yields below short ones mean short rates are expected to fall, often because the market expects a central bank to cut rates in a slowdown.',
  },
  {
    id: 'f09-dg-5', lesson: 'duration-and-convexity', type: 'num', kind: 'numerical',
    prompt: 'A bond with annual coupons has a Macaulay duration of 6.2 years and a yield of 5%. Using modified duration, by about what percentage does its price change if its yield rises 0.5 percentage points (%, 2 decimals; negative for a fall)?',
    answer: Math.round(dP * 1e4) / 100, check: () => -(6.2 / 1.05) * 0.5, unit: '%', places: 2, tol: 0.01,
    wrong: [{ value: -3.1, say: 'That uses the Macaulay duration. Divide by (1 + y) first: modified duration = 6.2 ÷ 1.05 = 5.905.' }, { value: 2.95, say: 'Prices fall when yields rise.' }],
    solution: `Modified duration = 6.2 ÷ 1.05 = ${(6.2 / 1.05).toFixed(3)}. ΔP/P ≈ −${(6.2 / 1.05).toFixed(3)} × 0.005 = ${pct(dP)}%.`,
  },
  {
    id: 'f09-dg-6', lesson: 'immunisation', type: 'mc', kind: 'applied',
    prompt: 'A charity must pay $500,000 in exactly five years. Which holding matches that liability most closely, whatever happens to rates?',
    options: ['A five-year government zero-coupon bond of $500,000 face', 'A five-year government bond paying a 5% coupon', 'A ten-year government bond with a duration of five years', 'Five one-year government bills, rolled over each year'],
    answer: 0,
    feedback: { 1: 'Its coupons must be reinvested at unknown rates, so its value in year 5 is not certain.', 2: 'It matches duration today, but must be sold in year 5 at an unknown price and needs rebalancing as time passes.', 3: 'Rolling bills leaves the return on years 2–5 unknown.' },
    solution: 'A zero maturing on the liability date pays exactly the amount needed, on the day it is needed: no reinvestment or price risk. Coupon bonds and duration-matched portfolios get close, but only a matching zero removes the risk.',
  },
  {
    id: 'f09-dg-7', lesson: 'floating-and-inflation-linked', type: 'num', kind: 'numerical',
    prompt: 'A 10-year nominal government bond yields 4.60% and the 10-year inflation-linked bond has a real yield of 2.10%. What is the breakeven inflation rate, using the exact (Fisher) relation (%, 2 decimals)?',
    answer: Math.round(be.exact * 1e4) / 100, check: () => (1.046 / 1.021 - 1) * 100, unit: '%', places: 2, tol: 0.01,
    wrong: [{ value: 2.5, say: 'That is the approximation, nominal − real. The exact relation divides: 1.046 ÷ 1.021 − 1.' }],
    solution: `(1 + nominal) = (1 + real)(1 + inflation), so breakeven = 1.046 ÷ 1.021 − 1 = ${pct(be.exact)}%. If inflation averages more than that, the linker will have returned more.`,
  },
  {
    id: 'f09-dg-8', lesson: 'credit-risk', type: 'num', kind: 'applied',
    prompt: 'A bank lends $5 million to Marlow Shipping. The one-year probability of default is 2% and the bank expects to recover 45% of what is owed in a default. What is the expected loss over the year ($)?',
    answer: 55000, check: () => 5e6 * 0.02 * (1 - 0.45), unit: '$', places: 0, tol: 1,
    wrong: [{ value: 45000, say: 'That uses the recovery rate as the loss. Loss given default = 1 − 45% = 55%.' }, { value: 100000, say: 'That assumes nothing is recovered.' }],
    solution: 'EL = EAD × PD × LGD = 5,000,000 × 0.02 × 0.55 = $55,000.',
  },
  {
    id: 'f09-dg-9', lesson: 'ratings-and-spreads', type: 'mc', kind: 'conceptual',
    prompt: 'Which is the lowest rating that still counts as investment grade on the S&P and Fitch scale?',
    options: ['BBB−', 'BB+', 'A−', 'B'],
    answer: 0,
    feedback: { 1: 'BB+ is the highest speculative-grade (“high-yield”) rating.', 2: 'A− is well inside investment grade; two more notches remain below it.', 3: 'B is deep in speculative grade.' },
    solution: 'Ratings of BBB− (Baa3 at Moody’s) and above are investment grade; BB+ and below are speculative grade. Many funds may hold only investment-grade bonds, so the boundary matters for prices.',
  },
  {
    id: 'f09-dg-10', lesson: 'securitisation', type: 'mc', kind: 'applied',
    prompt: 'Mortgage rates fall sharply. What happens to a fixed-rate mortgage pass-through security?',
    options: ['Prepayments speed up and principal returns early', 'Prepayments slow, so its life lengthens', 'Its coupon falls with mortgage rates', 'Nothing, because borrowers must keep to their schedules'],
    answer: 0,
    feedback: { 1: 'That happens when rates rise: extension risk.', 2: 'A fixed-rate pass-through pays the mortgages’ fixed rates less fees.', 3: 'Most borrowers can repay early without penalty, and do so to refinance when rates fall.' },
    solution: 'Borrowers refinance when rates fall, so principal returns early just when it can only be reinvested at lower rates: contraction risk. It also caps the security’s price gains, which is its negative convexity.',
  },
];

/** Start at module 2 or 3 when the items for the earlier modules are answered well. */
export const route = [
  { module: 2, ifAtLeast: 0.8 },
  { module: 3, ifAtLeast: 0.8 },
];
