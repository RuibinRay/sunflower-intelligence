// assess-m1.js — F09 module 1 test: Bonds and the yield curve (bond-features-and-covenants, yield-measures,
// spot-and-forward-rates, term-structure-theories). No hints; full solutions shown on review. Larkspur Hotels, Calder
// Rail, Orrin Telecom, Pinehollow County and every figure about them are fictional and introduced here; the government
// curve is the case's (fictional) curve of 2 January 2029.
import { SPOTS, DF, FORWARDS, LATER } from './case.js?v=51';
import * as FI from '../../../core/fixedincome.js?v=51';

const pct = (x, d = 2) => (x * 100).toFixed(d);
const usd = (x, d = 0) => `$${x.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d })}`;

// Larkspur's acquisition headroom under a 4.0× incurrence test (fictional, $ millions)
const LK = { netDebt: 380, ebitda: 100, limit: 4.0, targetEbitda: 20 };
const lkMax = LK.limit * (LK.ebitda + LK.targetEbitda) - LK.netDebt;
// Calder Rail's invoice price between coupon dates (act/act)
const CR = { couponRate: 0.054, freq: 2, lastCoupon: '2029-09-01', nextCoupon: '2030-03-01', settle: '2029-11-20', clean: 101.25, face: 500_000 };
const crAcc = FI.accrued({ ...CR, face: 100 });
const crPay = CR.face * (CR.clean + crAcc.accrued) / 100;
// Orrin Telecom's callable bond
const OT = { couponRate: 0.07, freq: 1, years: 6, price: 105.8, callYears: 2, callPrice: 102 };
const otW = FI.yieldToWorst(OT, [{ years: OT.callYears, price: OT.callPrice }]);
// annual against semi-annual
const eaySemi = FI.effectiveAnnual(0.055, 2);
// bootstrapping from prices: a 1-year zero at 97.00 and a 2-year 6% annual bond at 102.50
const bs = FI.bootstrap([{ years: 1, couponRate: 0, price: 97 }, { years: 2, couponRate: 0.06, price: 102.5 }]);
const bsYtm = FI.yieldOfFlows([{ t: 1, cf: 6 }, { t: 2, cf: 106 }], 102.5, 1);
// a rich two-year bond against the case's discount factors
const richValue = 6 * DF[0] + 106 * DF[1], richQuote = 104.4, richFace = 10_000_000;
const richGain = (richQuote - richValue) / 100 * richFace;
// Pinehollow County: borrow in four years for three
const f47 = FI.forwardRate(SPOTS, 4, 7);
// the pure-expectations forecast of the one-year rate against the outcome a year later
const peErrBp = (LATER.par[0] - FORWARDS[1]) * 1e4;

export const items = [
  {
    id: 'f09-m1-1', lesson: 'bond-features-and-covenants', type: 'mc', kind: 'conceptual',
    prompt: 'Larkspur Hotels’ bank loan requires net debt ÷ EBITDA of no more than 4.0×, tested every quarter. Its bonds contain the same 4.0× test, but only as a condition for taking on new debt. After a weak season the ratio is 4.6×, and Larkspur has no plans to borrow. Which lenders can act now?',
    options: ['Only the bank, unless it agrees to waive the breach', 'Only the bondholders, who can demand repayment at par', 'Both, because each document uses the same 4.0× ratio', 'Neither, since Larkspur is not borrowing any more'],
    answer: 0,
    feedback: { 1: 'The bonds’ test is an incurrence covenant: it blocks new borrowing, and breaching it is not a default.', 2: 'The ratio is the same, but the two tests work differently: only the bank’s is checked every quarter whatever Larkspur does.', 3: 'That is true of the bonds, but the bank’s covenant is a maintenance test: failing it is a default even with no new borrowing.' },
    solution: 'The bank loan has a maintenance covenant: failing it at a quarter end is an event of default, so the bank can demand repayment or, more often, charge a fee and tighten terms in return for a waiver. The bonds’ incurrence covenant only stops Larkspur borrowing more while the ratio is above 4.0×.',
  },
  {
    id: 'f09-m1-2', lesson: 'bond-features-and-covenants', type: 'num', kind: 'numerical',
    prompt: `Larkspur (net debt $${LK.netDebt} million, EBITDA $${LK.ebitda} million) wants to buy a rival hotel chain with $${LK.targetEbitda} million of EBITDA, paying entirely with new debt. Its bonds let it borrow only if net debt ÷ EBITDA, pro forma for the deal, stays at or below ${LK.limit.toFixed(1)}×. What is the most it can pay ($ million)?`,
    answer: lkMax, check: () => 4 * (100 + 20) - 380, unit: '$ million', places: 0, tol: 0.5,
    wrong: [
      { value: 20, say: 'That leaves out the EBITDA the rival brings. The test is pro forma: the new debt is set against the combined EBITDA of $120 million.' },
      { value: 80, say: 'That is 4.0 × the rival’s EBITDA alone. Larkspur already has $380 million of net debt against $400 million of capacity, so add the $20 million of headroom it has today.' },
    ],
    solution: `Pro forma capacity = 4.0 × (100 + 20) = $480 million of net debt. Larkspur has $380 million, so it can add $${lkMax} million. Any higher price, paid with debt, would push the ratio above 4.0× and the indenture would block the borrowing.`,
  },
  {
    id: 'f09-m1-3', lesson: 'bond-features-and-covenants', type: 'multi', kind: 'conceptual',
    prompt: 'Which of these features are options held by the bondholder rather than by the issuer? Select all that apply.',
    options: ['A put at par after the fourth year', 'The right to convert each $1,000 bond into 25 shares', 'A call at 102 from the fifth year', 'A change-of-control put at 101', 'A sinking fund the issuer may meet by buying bonds in the market'],
    answer: [0, 1, 3],
    feedback: { 2: 'A call is the issuer’s option: it will use it when it can refinance more cheaply, which is bad for the holder.', 4: 'The choice between buying in the market and redeeming at par belongs to the issuer, which picks the cheaper.' },
    solution: 'Puts and conversion rights belong to the holder, who uses them when they are worth more than the bond, so they lower the yield the bond must offer. Calls and the delivery choice in a sinking fund belong to the issuer, so they raise it.',
  },
  {
    id: 'f09-m1-4', lesson: 'yield-measures', type: 'num', kind: 'numerical',
    prompt: `Calder Rail’s 5.40% bonds pay coupons on 1 March and 1 September and count days actual/actual. A fund buys $500,000 of face value for settlement on 20 November 2029 at a quoted price of 101.25. How much cash changes hands ($, to the cent)?`,
    answer: Math.round(crPay * 100) / 100, check: () => 500000 * (101.25 + 2.7 * 80 / 181) / 100, unit: '$', places: 2, tol: 0.5,
    wrong: [
      { value: 506250, say: 'That is the quoted (clean) price only. The buyer also pays the seller the interest earned since 1 September.' },
      { value: Math.round(500000 * (101.25 + 2.7 * 79 / 180)) / 100, say: 'That counts days 30/360. Calder Rail uses actual/actual: 80 actual days out of 181 in the half-year.' },
      { value: Math.round(500000 * (101.25 + 5.4 * 80 / 181)) / 100, say: 'Each coupon is half the annual 5.40%: 2.70 per 100 for the half-year.' },
    ],
    solution: `From 1 September to 20 November is ${crAcc.days} days; the half-year to 1 March has ${crAcc.period}. Accrued = 2.70 × ${crAcc.days} ÷ ${crAcc.period} = ${crAcc.accrued.toFixed(5)} per 100. Dirty price ${(CR.clean + crAcc.accrued).toFixed(5)}, so the fund pays ${usd(crPay, 2)}.`,
  },
  {
    id: 'f09-m1-5', lesson: 'yield-measures', type: 'num', kind: 'applied',
    prompt: `Orrin Telecom’s 7% annual-coupon bonds have six years to run and trade at ${OT.price.toFixed(2)}. Orrin may call them in two years at ${OT.callPrice}. What yield to worst should a buyer be quoted (%, 2 decimals)?`,
    answer: Math.round(otW.ytw * 1e4) / 100, check: () => FI.yieldOfFlows([{ t: 1, cf: 7 }, { t: 2, cf: 109 }], 105.8, 1) * 100, unit: '%', places: 2, tol: 0.01,
    wrong: [
      { value: Math.round(otW.ytm * 1e4) / 100, say: 'That is the yield to maturity. Bought above the call price, the bond yields less if it is called, so the call is the worst case.' },
      { value: Math.round(0.07 / 1.058 * 1e4) / 100, say: 'That is the current yield, coupon ÷ price; it ignores the loss of the premium when the bond is redeemed.' },
    ],
    solution: `Yield to maturity: 105.80 = Σ 7 ÷ (1 + y)<sup>t</sup> + 100 ÷ (1 + y)<sup>6</sup>, y = ${pct(otW.ytm)}%. Yield to call: 105.80 = 7 ÷ (1 + y) + 109 ÷ (1 + y)², y = ${pct(otW.ytw)}%. The lower one is the yield to worst: ${pct(otW.ytw)}%, to the call. A premium bond callable at a lower price is likely to be called if rates stay where they are.`,
  },
  {
    id: 'f09-m1-6', lesson: 'yield-measures', type: 'mc', kind: 'applied',
    prompt: 'A treasurer can buy one of two bonds of equal credit and maturity: one quotes 5.60% and pays annually; the other quotes 5.50% and pays every six months. Which offers more, measured as an effective annual yield?',
    options: [`The annual bond, at 5.60% against ${pct(eaySemi)}%`, 'The semi-annual bond: earlier payments always win', 'The annual bond, by the full 0.10 points of quote', 'Neither: both quote a return for one whole year'],
    answer: 0,
    feedback: { 1: `Compounding twice a year lifts 5.50% only to ${pct(eaySemi)}% effective, still below 5.60%.`, 2: 'Convert first: the semi-annual bond’s compounding narrows the gap to a few hundredths of a point.', 3: 'A bond-equivalent yield and an annual yield are compounded differently, so they can’t be compared as quoted.' },
    solution: `Effective annual yield of the semi-annual bond = (1 + 0.055 ÷ 2)² − 1 = ${pct(eaySemi, 3)}%. The annual bond’s 5.60% is already effective, so it offers ${((0.056 - eaySemi) * 1e4).toFixed(1)} basis points more.`,
  },
  {
    id: 'f09-m1-7', lesson: 'spot-and-forward-rates', type: 'num', kind: 'numerical',
    prompt: 'A fictional government’s one-year zero-coupon bond trades at 97.00 and its two-year 6% annual-coupon bond at 102.50 (per 100). What two-year spot rate do these prices imply (%, 3 decimals)?',
    answer: Math.round(bs.spots[1] * 1e5) / 1e3, check: () => ((1.025 - 0.06 * 0.97) / 1.06) ** -0.5 * 100 - 100, unit: '%', places: 3, tol: 0.002,
    wrong: [{ value: Math.round(bsYtm * 1e5) / 1e3, say: 'That is the coupon bond’s yield to maturity, a blend of the one- and two-year rates. Strip out the first coupon with the one-year discount factor first.' }],
    solution: `DF₁ = 0.97000. The two-year bond: 102.50 = 6 × 0.97 + 106 × DF₂, so DF₂ = (1.0250 − 0.0582) ÷ 1.06 = ${bs.df[1].toFixed(6)}, and z₂ = DF₂<sup>−1/2</sup> − 1 = ${pct(bs.spots[1], 3)}%. The bond’s own yield, ${pct(bsYtm, 3)}%, is lower because its first coupon is discounted at the lower one-year rate.`,
  },
  {
    id: 'f09-m1-8', lesson: 'spot-and-forward-rates', type: 'num', kind: 'applied',
    prompt: `On 2 January 2029 a dealer bids ${richQuote.toFixed(2)} for a fictional government 6% annual-coupon bond with two years left. The case’s discount factors are ${DF[0].toFixed(6)} (one year) and ${DF[1].toFixed(6)} (two years), and strips trade at those values. A desk sells $10,000,000 face of the bond short and buys strips that pay exactly what it owes. What does it lock in before costs ($)?`,
    answer: Math.round(richGain), check: () => (104.4 - (6 * 0.961538 + 106 * 0.92184)) * 100000, unit: '$', places: 0, tol: 15,
    wrong: [{ value: -Math.round(richGain), say: 'The bond is dear, not cheap: it sells for more than its strips cost, so the desk gains.' }],
    solution: `Value on the curve = 6 × ${DF[0].toFixed(6)} + 106 × ${DF[1].toFixed(6)} = ${richValue.toFixed(4)} per 100. Selling to the dealer at ${richQuote.toFixed(2)} and paying ${richValue.toFixed(4)} for strips that meet both payments leaves ${(richQuote - richValue).toFixed(4)} per 100: ${usd(richGain)} on $10,000,000 face, with no risk left if the strips cover every payment.`,
  },
  {
    id: 'f09-m1-9', lesson: 'spot-and-forward-rates', type: 'num', kind: 'numerical',
    prompt: `Pinehollow County plans to borrow for three years, starting four years from now, to rebuild a bridge. On the case’s curve the 4-year spot rate is ${pct(SPOTS[3], 4)}% and the 7-year ${pct(SPOTS[6], 4)}%. What annual rate could the county lock in today for that loan (%, 3 decimals)?`,
    answer: Math.round(f47 * 1e5) / 1e3, check: () => ((1 + SPOTS[6]) ** 7 / (1 + SPOTS[3]) ** 4) ** (1 / 3) * 100 - 100, unit: '%', places: 3, tol: 0.002,
    wrong: [{ value: Math.round(SPOTS[6] * 1e5) / 1e3, say: 'That is the 7-year spot rate, which covers years 0 to 7. The county’s loan runs from year 4 to year 7.' }, { value: Math.round(((1 + SPOTS[6]) ** 7 / (1 + SPOTS[3]) ** 4 - 1) * 1e5) / 1e3, say: 'That is the growth over all three years together. Take the cube root of (1 + z₇)⁷ ÷ (1 + z₄)⁴ to get a rate a year.' }],
    solution: `f(4, 7) = [(1 + z₇)⁷ ÷ (1 + z₄)⁴]<sup>1/3</sup> − 1 = ${pct(f47, 3)}%. A forward-starting loan, or selling 7-year zeros and buying 4-year zeros, fixes it today.`,
  },
  {
    id: 'f09-m1-10', lesson: 'term-structure-theories', type: 'mc', kind: 'conceptual',
    prompt: 'A pension reform requires funds to hold far more 30-year government bonds. Long yields fall relative to short ones, though surveys show no change in anyone’s forecast of short rates. Which theory explains the move best?',
    options: ['Preferred habitat: buyers tied to long bonds bid them up', 'Pure expectations: the long yield foresees lower short rates', 'Liquidity preference: the long bonds’ term premium rose', 'None, because yields move only with forecasts of rates'],
    answer: 0,
    feedback: { 1: 'Under pure expectations a fall in long yields needs lower expected short rates, and the forecasts did not change.', 2: 'A higher term premium would push long yields up, not down.', 3: 'Supply and demand for particular maturities can move yields too; that is the point of the habitat theories.' },
    solution: 'Demand from investors who need a particular maturity moves its yield with no change in expectations: the segmented-markets and preferred-habitat theories. Here the forced demand for 30-year bonds lowers their yields and flattens the long end.',
  },
  {
    id: 'f09-m1-11', lesson: 'term-structure-theories', type: 'num', kind: 'numerical',
    prompt: `On 2 January 2029 the case’s one-year forward rate for the second year was ${pct(FORWARDS[1], 4)}%. A year later the one-year government par yield was ${pct(LATER.par[0])}%. If the pure expectations theory had held, the forward would have been the market’s forecast of that rate. By how many basis points did the outcome exceed the forecast (1 decimal)?`,
    answer: Math.round(peErrBp * 10) / 10, check: () => (0.044 - FORWARDS[1]) * 1e4, unit: 'basis points', places: 1, tol: 0.1,
    wrong: [{ value: 40, say: 'That compares the new one-year rate with the old one-year spot rate (4.00%). The forecast under pure expectations is the forward rate, not today’s rate.' }],
    solution: `The forecast was f(1, 2) = ${pct(FORWARDS[1], 4)}%; the outcome ${pct(LATER.par[0])}% (a one-year par yield is the one-year spot rate). Difference = ${peErrBp.toFixed(2)} basis points. One year proves nothing about the theory, but a forecast error of either sign is what pure expectations allows; a forward that is consistently above outcomes points to a term premium.`,
  },
  {
    id: 'f09-m1-12', lesson: 'term-structure-theories', type: 'mc', kind: 'applied',
    prompt: `A treasurer can borrow for two years at the case’s fixed 2-year spot rate of ${pct(SPOTS[1])}%, or for one year at ${pct(SPOTS[0])}% and then roll the loan for a second year at whatever the one-year rate is then. The forward rate for year 2 is ${pct(FORWARDS[1])}%. If the liquidity preference theory holds, what should the treasurer expect?`,
    options: ['Rolling to cost a little less, at the risk of a higher rate in year 2', 'Both choices to cost exactly the same over the two years', 'Rolling to cost more, as the forward is the rate expected in year 2', 'The two-year loan to cost less, since it is the lower of the two rates'],
    answer: 0,
    feedback: { 1: 'That is pure expectations, where forwards are unbiased forecasts and there is no term premium.', 2: 'Under liquidity preference the forward includes a term premium, so the expected one-year rate is below it.', 3: 'The 2-year rate is above the 1-year rate; the comparison is between the forward and the expected future rate.' },
    solution: `Fixing for two years is the same as paying ${pct(SPOTS[0])}% now and ${pct(FORWARDS[1])}% in year 2. Under liquidity preference the forward = expected rate + term premium, so the one-year rate expected for year 2 is below ${pct(FORWARDS[1])}%: rolling is cheaper on average. The fixed loan costs the term premium and buys certainty, which may be worth it if a rise would hurt.`,
  },
];
