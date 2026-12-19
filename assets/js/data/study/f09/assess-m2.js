// assess-m2.js — F09 module 2 test: Interest-rate risk (duration-and-convexity, immunisation,
// floating-and-inflation-linked, bond-portfolio-strategies). No hints; full solutions shown on review. Thornbury
// University, Marrow & Finch Insurance, Halden Pension Fund and every figure about them are fictional and introduced
// here; bonds marked “case” are from the F09 case (fictional).
import { SPOTS, DERIVED as D } from './case.js?v=49';
import * as FI from '../../../core/fixedincome.js?v=49';

const usd = (x, d = 0) => `${x < 0 ? '−' : ''}$${Math.abs(x).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d })}`;
const G10 = D.bonds.gov10;
// the government 5.50% 2039 after a 0.75-point fall in its yield: duration and convexity estimate
const g10 = { P: Math.round(G10.price * 100) / 100, Dm: Math.round(G10.modified * 100) / 100, C: Math.round(G10.convexity * 10) / 10 };
const g10Est = g10.P * (1 + g10.Dm * 0.0075 + 0.5 * g10.C * 0.0075 ** 2);
// Thornbury University's endowment shortens its duration with a one-year bill
const TU = { value: 12, d: 7.2, target: 5.0, bill: 0.96 };
const tuSell = TU.value * (TU.d - TU.target) / (TU.d - TU.bill);
// a $2 million payment in five years: its convexity on the case's curve
const L5conv = 5 * 6 / (1 + SPOTS[4]) ** 2;
// Halden Pension Fund: surplus after a parallel fall from a convexity gap
const HP = { pv: 50_000_000, cA: 52, cL: 40, dy: 0.015 };
const hpGain = HP.pv * 0.5 * (HP.cA - HP.cL) * HP.dy ** 2;
// Brightcup's FRN (case): rate and spread durations
const frn = { P: Math.round(D.frn.price * 100) / 100, rate: Math.round(D.frn.rate * 100) / 100, spread: Math.round(D.frn.spread * 100) / 100 };
const frnEst = frn.P * (1 - frn.rate * 0.01 - frn.spread * 0.004);
// a barbell against a bullet of the same duration: the convexity gain in a two-point fall
const BB = { each: 5_000_000, cBar: 46, cBul: 24, dy: 0.02 };
const bbGap = BB.each * 0.5 * (BB.cBar - BB.cBul) * BB.dy ** 2;

export const items = [
  {
    id: 'f09-m2-1', lesson: 'duration-and-convexity', type: 'num', kind: 'numerical',
    prompt: `The case’s Government 5.50% 2039 is priced at ${g10.P.toFixed(2)} with a modified duration of ${g10.Dm.toFixed(2)} and a convexity of ${g10.C.toFixed(1)} (both measured at its yield). Its yield then falls 0.75 percentage points. Estimate its new price with duration and convexity (2 decimals).`,
    answer: Math.round(g10Est * 100) / 100, check: () => 105.27 * (1 + 7.64 * 0.0075 + 0.5 * 74 * 0.0075 ** 2), unit: '', places: 2, tol: 0.02,
    wrong: [
      { value: Math.round(g10.P * (1 + g10.Dm * 0.0075) * 100) / 100, say: 'That uses duration only. Add the convexity term, ½ × C × Δy², which raises the estimate whichever way rates move.' },
      { value: Math.round(g10.P * (1 - g10.Dm * 0.0075 + 0.5 * g10.C * 0.0075 ** 2) * 100) / 100, say: 'Yields fell, so Δy = −0.0075 and the duration term is a gain.' },
    ],
    solution: `ΔP/P ≈ −D × Δy + ½ × C × Δy² = 7.64 × 0.0075 + ½ × 74.0 × 0.0075² = ${(g10.Dm * 0.0075 * 100).toFixed(3)}% + ${(0.5 * g10.C * 0.0075 ** 2 * 100).toFixed(3)}%. New price ≈ ${g10.P.toFixed(2)} × ${(g10Est / g10.P).toFixed(5)} = ${g10Est.toFixed(2)} (the exact repricing gives ${FI.priceAtYield(FI.flowsTo({ couponRate: 0.055, freq: 1, years: 10 }), G10.ytm - 0.0075, 1).toFixed(2)}).`,
  },
  {
    id: 'f09-m2-2', lesson: 'duration-and-convexity', type: 'num', kind: 'applied',
    prompt: `Thornbury University’s endowment holds $${TU.value} million of bonds with a duration of ${TU.d.toFixed(1)}. Its trustees want a duration of ${TU.target.toFixed(1)} without adding money. It will sell some of the bonds and put the proceeds in a one-year bill with a duration of ${TU.bill.toFixed(2)}. How much should it sell ($ million, 3 decimals)?`,
    answer: Math.round(tuSell * 1000) / 1000, check: () => 12 * 2.2 / 6.24, unit: '$ million', places: 3, tol: 0.002,
    wrong: [{ value: Math.round(TU.value * (TU.d - TU.target) / TU.d * 1000) / 1000, say: 'That treats the bill as having no duration. The proceeds still carry 0.96 of duration, so more must be sold.' }],
    solution: `With x sold into the bill: (12 − x) × 7.2 + x × 0.96 = 12 × 5.0, so x = 12 × (7.2 − 5.0) ÷ (7.2 − 0.96) = $${tuSell.toFixed(3)} million. Check: (${(TU.value - tuSell).toFixed(3)} × 7.2 + ${tuSell.toFixed(3)} × 0.96) ÷ 12 = 5.0.`,
  },
  {
    id: 'f09-m2-3', lesson: 'duration-and-convexity', type: 'mc', kind: 'conceptual',
    prompt: 'As yields fall towards the level where a callable bond is likely to be called, its effective duration shortens. Why?',
    options: ['The issuer’s right to cut the coupon grows more valuable', 'The likely redemption date moves forward to the call date', 'Its price rises, and a higher price always means a shorter duration', 'Its coupons will be reinvested at lower rates, which shortens its life'],
    answer: 1,
    feedback: { 0: 'A call ends the bond early; the coupon is fixed until then.', 2: 'A higher price shortens a straight bond’s duration only slightly; the large effect here comes from the call.', 3: 'Reinvestment rates change the return the holder earns, not when the bond’s own cash flows end.' },
    solution: 'Near the call price, investors value the bond as if it will be repaid on the call date: its cash flows end years earlier, so its price responds like a shorter bond’s. That is also why its price gains are capped: negative convexity.',
  },
  {
    id: 'f09-m2-4', lesson: 'immunisation', type: 'steps', kind: 'numerical',
    prompt: `Halden Pension Fund must pay $2 million in exactly five years. The case’s 5-year spot rate is ${(SPOTS[4] * 100).toFixed(4)}%. It has two candidate portfolios, each with the liability’s present value and its duration (for a parallel shift of the spot curve): X, mostly 4- to 6-year bonds, with a convexity of 26.9; and Y, split between 1-year and 10-year bonds, with a convexity of 41.3.`,
    steps: [
      { id: 'f09-m2-4a', type: 'num', kind: 'numerical', prompt: 'What is the liability’s convexity (2 decimals)?', answer: Math.round(L5conv * 100) / 100, check: () => 30 / 1.045002 ** 2, unit: '', places: 2, tol: 0.01,
        wrong: [{ value: 25, say: 'That is t², the convexity of continuously compounded flows. With annual compounding a single payment’s convexity is t(t + 1) ÷ (1 + z)².' }, { value: 30, say: 'Divide t(t + 1) by (1 + z)².' }] },
      { id: 'f09-m2-4b', type: 'mc', kind: 'applied', prompt: 'Which portfolio meets all three of Redington’s conditions?', options: ['Y only', 'X only', 'Both X and Y', 'Neither'], answer: 0,
        feedback: { 1: 'X’s convexity is below the liability’s, so a move either way leaves it slightly short.', 2: 'X fails the third condition: its convexity is below the liability’s.', 3: 'Y’s convexity exceeds the liability’s, so it passes.' } },
    ],
    solution: `Convexity of a single payment at t: t(t + 1) ÷ (1 + z)² = 30 ÷ ${(1 + SPOTS[4]).toFixed(6)}² = ${L5conv.toFixed(2)}. Value and duration match for both, so the third condition decides: Y (41.3) passes; X (26.9) falls just short. Y’s higher convexity, though, comes from spreading its cash flows far from year 5, which leaves it more exposed to a twist in the curve.`,
  },
  {
    id: 'f09-m2-5', lesson: 'immunisation', type: 'num', kind: 'applied',
    prompt: `Halden’s other liabilities have a present value of $50 million, a duration of 6.0 and a convexity of ${HP.cL}. Its assets are worth the same and have the same duration, but a convexity of ${HP.cA}. If every rate falls 1.5 percentage points at once, about how much does the surplus change ($)?`,
    answer: Math.round(hpGain), check: () => 50e6 * 0.5 * 12 * 0.015 ** 2, unit: '$', places: 0, tol: 50,
    wrong: [
      { value: 0, say: 'Equal durations cancel the first-order effect, but the convexity terms differ: the assets gain ½ × (52 − 40) × Δy² more.' },
      { value: Math.round(hpGain * 2), say: 'The convexity term has a half in front: ½ × C × Δy².' },
      { value: -Math.round(hpGain), say: 'Greater convexity in the assets makes the surplus grow whichever way rates move.' },
    ],
    solution: `Durations match, so only convexity is left: Δsurplus ≈ PV × ½ × (C<sub>A</sub> − C<sub>L</sub>) × Δy² = 50,000,000 × ½ × 12 × 0.015² = ${usd(hpGain)}. A rise of 1.5 points would add the same: Redington’s third condition at work.`,
  },
  {
    id: 'f09-m2-6', lesson: 'immunisation', type: 'mc', kind: 'applied',
    prompt: 'Two portfolios immunise the same five-year liability: one holds 4- and 6-year bonds, the other 1- and 10-year bonds. Both match its present value and duration. Which is more exposed to the curve twisting rather than shifting?',
    options: ['The 1- and 10-year mix, as its cash flows sit far from year 5', 'The 4- and 6-year mix, since its convexity is the lower of the two', 'Neither, since duration matching protects against any move', 'The one with the higher yield, whichever bonds it holds'],
    answer: 0,
    feedback: { 1: 'Its lower convexity matters for parallel moves; a twist hurts most when the assets’ rates and the liability’s rate can move apart, which needs cash flows far from the liability date.', 2: 'Duration describes a parallel shift; a twist moves different maturities by different amounts.', 3: 'Yield is not what exposes a portfolio to a twist; where its cash flows fall is.' },
    solution: 'A twist moves the 1-year, 5-year and 10-year rates by different amounts. The barbell’s value depends on the ends of the curve, the liability’s on year 5, so the two can drift apart. Bonds maturing close to the liability date move with it: less convexity, but less twist risk.',
  },
  {
    id: 'f09-m2-7', lesson: 'floating-and-inflation-linked', type: 'num', kind: 'numerical',
    prompt: `Brightcup’s floating-rate notes (case) are priced at ${frn.P.toFixed(2)}, with a rate duration of ${frn.rate.toFixed(2)} and a spread duration of ${frn.spread.toFixed(2)}. In a recession scare the benchmark rate rises 1.00 point and the discount margin investors ask widens 0.40 points. Estimate the new price (2 decimals).`,
    answer: Math.round(frnEst * 100) / 100, check: () => 99.17 * (1 - 0.24 * 0.01 - 2.77 * 0.004), unit: '', places: 2, tol: 0.02,
    wrong: [
      { value: Math.round(frn.P * (1 - frn.spread * 0.014) * 100) / 100, say: 'The benchmark move is measured with the rate duration, which is short because the coupons reset. Only the 0.40-point change in the margin uses the spread duration.' },
      { value: Math.round(frn.P * (1 - frn.spread * 0.004) * 100) / 100, say: 'The benchmark’s rise matters a little too: the coupon already set for this quarter is fixed. Add −0.24 × 0.01.' },
    ],
    solution: `ΔP/P ≈ −0.24 × 0.0100 − 2.77 × 0.0040 = −0.24% − 1.108% = ${(-(frn.rate * 0.01 + frn.spread * 0.004) * 100).toFixed(3)}%. New price ≈ ${frn.P.toFixed(2)} × ${(1 - frn.rate * 0.01 - frn.spread * 0.004).toFixed(5)} = ${frnEst.toFixed(2)}. Most of the fall comes from credit, not rates: a floater removes rate risk, not the issuer’s.`,
  },
  {
    id: 'f09-m2-8', lesson: 'floating-and-inflation-linked', type: 'multi', kind: 'conceptual',
    prompt: 'Which statements are true of an inflation-linked government bond with a deflation floor on its principal, as US TIPS have? Select all that apply.',
    options: ['Each coupon applies the fixed real coupon rate to the face value × the index ratio on the payment date', 'At maturity the holder receives at least the original face value', 'Its coupons can never be smaller than in the year it was issued', 'Its price falls when real yields rise, as a nominal bond’s does when nominal yields rise', 'Its nominal cash flows are unknown when it is bought'],
    answer: [0, 1, 3, 4],
    feedback: { 2: 'The floor applies to the principal at maturity. Coupons are paid on the adjusted principal, which falls in a deflation.' },
    solution: 'Coupons and principal are scaled by the index ratio, so their dollar amounts depend on future inflation; the real coupon rate is fixed. The deflation floor guarantees face value at maturity only. The bond still has real-rate duration: its price falls when real yields rise.',
  },
  {
    id: 'f09-m2-9', lesson: 'bond-portfolio-strategies', type: 'num', kind: 'numerical',
    prompt: `Marrow & Finch Insurance holds $5 million in a barbell (convexity ${BB.cBar}) and $5 million in a bullet (convexity ${BB.cBul}) with the same duration. If every yield falls 2 percentage points, about how much more does the barbell gain ($)?`,
    answer: Math.round(bbGap), check: () => 5e6 * 0.5 * 22 * 0.02 ** 2, unit: '$', places: 0, tol: 20,
    wrong: [{ value: Math.round(bbGap * 2), say: 'The convexity term is ½ × C × Δy².' }, { value: Math.round(BB.each * 0.5 * (BB.cBar - BB.cBul) * 0.02), say: 'Square the change in yield: 0.02² = 0.0004.' }],
    solution: `With equal durations the difference is the convexity term: 5,000,000 × ½ × (46 − 24) × 0.02² = ${usd(bbGap)}. The barbell would also lose ${usd(bbGap)} less if yields rose 2 points; that advantage is what investors pay for with a lower yield.`,
  },
  {
    id: 'f09-m2-10', lesson: 'bond-portfolio-strategies', type: 'mc', kind: 'applied',
    prompt: 'A manager benchmarked to a government-and-corporate index expects corporate spreads to narrow over the next year while government yields stay put. Which position expresses that view and nothing else?',
    options: ['Swap governments for long corporates, cutting duration back to the index’s', 'Lengthen duration by buying 30-year government bonds', 'Move the whole portfolio into floating-rate notes', 'Buy corporate bonds maturing within a year'],
    answer: 0,
    feedback: { 1: 'That is a bet on falling government yields, the opposite of the stated view.', 2: 'Floaters cut rate duration and keep only short spread duration.', 3: 'One-year bonds have little spread duration, so they gain little when spreads narrow.' },
    solution: 'The gain from narrowing spreads is about spread duration × the change in spread. Raising spread duration (more, and longer, corporates) while keeping rate duration at the index’s isolates the credit view from a rate view.',
  },
  {
    id: 'f09-m2-11', lesson: 'bond-portfolio-strategies', type: 'mc', kind: 'conceptual',
    prompt: 'On a curve that rises and then levels off, a barbell with the same duration as a bullet usually yields less. Why do investors accept that?',
    options: ['They pay, through the lower yield, for its extra convexity', 'Its short bonds are tax-free, so its yield after tax is higher', 'Its bonds trade more often, so its quoted yield understates its return', 'It has a longer duration than the bullet, so it earns more if rates fall'],
    answer: 0,
    feedback: { 1: 'Nothing about a barbell is taxed differently.', 2: 'Liquidity can matter, but it is not the reason the yields differ by shape.', 3: 'The durations are the same by construction.' },
    solution: 'Convexity is valuable: the barbell gains more when rates fall a lot and loses less when they rise a lot. On a concave curve the market prices that in, so the barbell gives up yield; it wins only if rates move by enough.',
  },
];
