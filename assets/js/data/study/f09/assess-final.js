// assess-final.js — F09 final test: 24 items across the three modules. No hints; full solutions shown on review.
// Saltmarsh Utilities, Tovey Brothers, Quillon Power, Harrowgate Rail, the Fernhill auto-loan trust and every figure
// about them are fictional and introduced here; the curve, spreads and recovery table are the F09 case's (fictional).
import { SPOTS, DF, SPREADS, RECOVERY } from './case.js?v=49';
import * as FI from '../../../core/fixedincome.js?v=49';

const pct = (x, d = 2) => (x * 100).toFixed(d);
const usd = (x, d = 0) => `${x < 0 ? '−' : ''}$${Math.abs(x).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d })}`;

// Tovey Brothers' convertible
const CV = { ratio: 40, share: 27, price: 1120 };
const cvValue = CV.ratio * CV.share, cvPremium = CV.price / cvValue - 1;
// a horizon return: 5-year 5% bond bought at par, coupons reinvested at 3%, sold after 3 years at a 6% yield
const hzCoupons = 5 * (1.03 ** 2 + 1.03 + 1), hzSale = FI.priceAtYield(FI.flowsTo({ couponRate: 0.05, freq: 1, years: 2 }), 0.06, 1);
const hzRet = ((hzCoupons + hzSale) / 100) ** (1 / 3) - 1;
// a 3-year 4% government bond on the case's curve
const p3 = FI.priceFromSpots(FI.flowsTo({ couponRate: 0.04, freq: 1, years: 3 }), SPOTS);
// Macaulay duration of a 3-year 6% bond at 5%
const m3 = FI.flowMeasures(FI.flowsTo({ couponRate: 0.06, freq: 1, years: 3 }), 0.05, 1);
// cutting a position's DV01 by selling part of it
const DV = { face: 20e6, price: 0.98, dur: 4.5, target: 5000 };
const dvNow = DV.face * DV.price * DV.dur * 1e-4, dvSell = (dvNow - DV.target) / (DV.price * DV.dur * 1e-4);
// hedging only the 10-year key-rate exposure
const KR = { value: 50e6, k2: 0.5, k5: 1.0, k10: 3.5, hedge10: 8.0 };
const krHedge = KR.value * KR.k10 / KR.hedge10;
// Saltmarsh Utilities' pension: rebalancing a two-bond immunised portfolio
const SU = { pv: 2_400_000, dL: 7.4, dA: 3.2, dB: 11.5, heldA: 1_500_000, heldB: 900_000 };
const suLong = SU.pv * (SU.dL - SU.dA) / (SU.dB - SU.dA), suMove = suLong - SU.heldB;
// a linker coupon
const lkCoupon = 100_000 * 0.015 / 2 * 1.0834;
// riding the curve with a 3-year strip
const ride = DF[1] / DF[2] - 1;
// constant hazard
const pd5 = 1 - Math.exp(-0.02 * 5);
// a one-year risky zero
const rz = (0.95 * 100 + 0.05 * 40) / 1.04, rzY = 100 / rz - 1;
// downgrade from BBB to BB
const dgLoss = 6 * (SPREADS.BB - SPREADS.BBB);
// PSA
const cpr150 = FI.psa({ speed: 150, month: 20 }), smm150 = FI.smm(cpr150);
// Fernhill: mezzanine loss
const FH = FI.waterfall(28e6, [{ name: 'Senior', size: 160e6 }, { name: 'Mezzanine', size: 24e6 }, { name: 'Equity', size: 16e6 }]);

export const items = [
  // ——— module 1
  {
    id: 'f09-fn-1', lesson: 'bond-features-and-covenants', type: 'mc', kind: 'conceptual',
    prompt: 'Quillon Power’s bonds are unsecured and include a negative pledge. Quillon now wants a secured bank loan to build a wind farm. What does the negative pledge require?',
    options: ['It may not give the bank security unless the bonds are secured equally', 'It may not borrow any more money, from anyone, while the bonds are still outstanding', 'It must repay the bonds before the bank loan is drawn', 'It must offer bondholders the chance to lend on the same terms'],
    answer: 0,
    feedback: { 1: 'That would be a debt incurrence ban; a negative pledge is about security, not the amount of debt.', 2: 'The covenant does not force repayment; it stops bondholders being pushed behind a new secured lender.', 3: 'Bondholders get equal security, not a right to lend.' },
    solution: 'A negative pledge protects unsecured bondholders from being subordinated in practice: if the issuer pledges assets to a new lender, it must secure the bonds equally (subject to any permitted basket).',
  },
  {
    id: 'f09-fn-2', lesson: 'bond-features-and-covenants', type: 'num', kind: 'numerical',
    prompt: `Tovey Brothers’ convertible bond can be exchanged for ${CV.ratio} shares per $1,000 of face value. The shares trade at $${CV.share} and the bond at $${CV.price.toLocaleString('en-US')} per $1,000. The conversion premium is how much more the bond costs than its conversion value, the market value of the shares it can be exchanged for, as a percentage of that value. What is it (%, 2 decimals)?`,
    answer: Math.round(cvPremium * 1e4) / 100, check: () => (1120 / (40 * 27) - 1) * 100, unit: '%', places: 2, tol: 0.01,
    wrong: [{ value: 12, say: 'That compares the price with the face value. The premium is measured against the conversion value, 40 × $27 = $1,080.' }, { value: Math.round((1 - cvValue / CV.price) * 1e4) / 100, say: 'Divide by the conversion value, not the bond price.' }],
    solution: `Conversion value = 40 × $27 = $${cvValue.toLocaleString('en-US')}. Premium = 1,120 ÷ 1,080 − 1 = ${pct(cvPremium)}%: what a buyer pays for the bond’s floor and coupons over the value of converting now.`,
  },
  {
    id: 'f09-fn-3', lesson: 'yield-measures', type: 'num', kind: 'applied',
    prompt: 'An investor buys a 5-year 5% annual-coupon bond at par, reinvests each coupon at 3% a year and sells the bond after three years, when its yield is 6%. What is the annual return over the three years (%, 2 decimals)?',
    answer: Math.round(hzRet * 1e4) / 100, check: () => (((5 * (1.03 ** 2 + 1.03 + 1)) + 5 / 1.06 + 105 / 1.06 ** 2) / 100) ** (1 / 3) * 100 - 100, unit: '%', places: 2, tol: 0.01,
    wrong: [{ value: 5, say: 'That is the yield bought at, which is earned only if coupons are reinvested at 5% and the bond is held to maturity or sold at a 5% yield.' }, { value: Math.round((((15 + hzSale) / 100) ** (1 / 3) - 1) * 1e4) / 100, say: 'That leaves out interest on the reinvested coupons.' }],
    solution: `Coupons with interest: 5 × (1.03² + 1.03 + 1) = ${hzCoupons.toFixed(4)}. Sale price of a 2-year 5% bond at 6%: ${hzSale.toFixed(4)}. Total ${(hzCoupons + hzSale).toFixed(4)} per 100 invested, so the annual return = (${((hzCoupons + hzSale) / 100).toFixed(5)})<sup>1/3</sup> − 1 = ${pct(hzRet)}%. Both the lower reinvestment rate and the higher sale yield cut it below 5%.`,
  },
  {
    id: 'f09-fn-4', lesson: 'yield-measures', type: 'fill', kind: 'conceptual',
    prompt: 'Complete the statements about a fixed-coupon bond.',
    text: 'Bought at a discount, its current yield is [[0]] its coupon rate and its yield to maturity is [[1]] its current yield. Bought at a premium, its yield to maturity is [[2]] its current yield.',
    blanks: [{ options: ['above', 'equal to', 'below'], answer: 0 }, { options: ['above', 'equal to', 'below'], answer: 0 }, { options: ['above', 'equal to', 'below'], answer: 2 }],
    solution: 'At a discount the coupon is divided by a price below 100, so the current yield exceeds the coupon rate, and the yield to maturity adds the gain from pulling up to par. At a premium the order reverses: coupon rate > current yield > yield to maturity.',
  },
  {
    id: 'f09-fn-5', lesson: 'spot-and-forward-rates', type: 'num', kind: 'numerical',
    prompt: `Using the case’s discount factors (${DF.slice(0, 3).map((d) => d.toFixed(6)).join(', ')} for years 1–3), what is the no-arbitrage price of a 3-year 4% annual-coupon government bond (per 100, 2 decimals)?`,
    answer: Math.round(p3 * 100) / 100, check: () => 4 * 0.961538 + 4 * 0.92184 + 104 * 0.881922, unit: '', places: 2, tol: 0.01,
    wrong: [{ value: Math.round(FI.priceAtYield(FI.flowsTo({ couponRate: 0.04, freq: 1, years: 3 }), SPOTS[2], 1) * 100) / 100, say: 'That discounts every payment at the 3-year spot rate. Each payment has its own discount factor.' }],
    solution: `4 × ${DF[0].toFixed(6)} + 4 × ${DF[1].toFixed(6)} + 104 × ${DF[2].toFixed(6)} = ${p3.toFixed(4)}. Any other price would let a dealer buy or sell strips against the bond for a riskless profit.`,
  },
  {
    id: 'f09-fn-6', lesson: 'spot-and-forward-rates', type: 'mc', kind: 'conceptual',
    prompt: 'On a rising spot curve, two government bonds mature on the same day: one pays a 2% coupon, the other 8%. Which has the higher yield to maturity, and why?',
    options: ['The 2% bond: more of its value sits at maturity', 'The 8% bond, since it pays more interest every year until maturity', 'Neither, since both are priced off the same spot curve', 'The 8% bond, because its price is above par'],
    answer: 0,
    feedback: { 1: 'Higher coupons give more weight to the early, lower spot rates, which pulls the yield down.', 2: 'The same spot curve prices both, but a yield is a weighted blend of spot rates and the weights differ.', 3: 'Trading above par does not raise a yield; the weighting of cash flows does the work here.' },
    solution: 'A yield to maturity is a blend of the spot rates for each payment date, weighted by value. A low-coupon bond’s value is concentrated at maturity, where spot rates are highest on a rising curve, so its yield is higher: the coupon effect.',
  },
  {
    id: 'f09-fn-7', lesson: 'term-structure-theories', type: 'classify', kind: 'conceptual',
    prompt: 'Which theory of the term structure does each statement belong to?',
    items: ['A forward rate is the market’s unbiased forecast of the future short rate', 'Long yields include a premium for tying money up longer', 'Each maturity’s yield is set by its own buyers and sellers, who never switch to another maturity', 'Investors will leave their favourite maturity only for enough extra yield'],
    categories: ['Pure expectations', 'Liquidity preference', 'Segmented markets', 'Preferred habitat'],
    answer: [0, 1, 2, 3],
    feedback: { 2: 'Investors who never leave their maturity, whatever the yields elsewhere, are the segmented-markets view; preferred habitat lets them move for enough extra yield.', 3: 'Preferred habitat lets investors move maturity, but only when paid to.' },
    solution: 'Pure expectations: forwards forecast rates. Liquidity preference: forwards = expected rates + a term premium. Segmented markets: separate supply and demand by maturity. Preferred habitat: separate habitats, but investors cross for a premium.',
  },
  {
    id: 'f09-fn-8', lesson: 'term-structure-theories', type: 'mc', kind: 'applied',
    prompt: 'The US 10-year less 3-month Treasury spread was negative from late 2022 to late 2024. A colleague says a recession is now certain because inversions have preceded past US recessions. What is the best reply?',
    options: ['Inversion raises the odds of a recession, but has not always been followed by one', 'Inversions have nothing to say about recessions', 'Inversion means long rates must rise, so bond prices will fall', 'The term premium is always zero, so inversion only forecasts rate cuts'],
    answer: 0,
    feedback: { 1: 'The curve’s slope has had a good record as a signal; models such as the New York Fed’s turn it into a probability.', 2: 'Inversion says nothing certain about long rates.', 3: 'Term premia vary and can be negative, which is one reason the signal is noisy.' },
    solution: 'Probit models such as the New York Fed’s turn the spread into a recession probability. The signal has a good record, but the 2022–24 inversion had not been followed by a recession as of November 2026, a reminder that a low or negative term premium can invert the curve without a downturn.',
  },
  // ——— module 2
  {
    id: 'f09-fn-9', lesson: 'duration-and-convexity', type: 'num', kind: 'numerical',
    prompt: 'What is the Macaulay duration of a 3-year 6% annual-coupon bond priced at a 5% yield (years, 3 decimals)?',
    answer: Math.round(m3.macaulay * 1000) / 1000, check: () => (1 * 6 / 1.05 + 2 * 6 / 1.05 ** 2 + 3 * 106 / 1.05 ** 3) / (6 / 1.05 + 6 / 1.05 ** 2 + 106 / 1.05 ** 3), unit: 'years', places: 3, tol: 0.002,
    wrong: [{ value: Math.round(m3.modified * 1000) / 1000, say: 'That is the modified duration, Macaulay ÷ 1.05.' }, { value: 3, say: 'Only a zero-coupon bond has a duration equal to its maturity; the coupons pull it earlier.' }],
    solution: `PVs: 6 ÷ 1.05 = 5.7143, 6 ÷ 1.05² = 5.4422, 106 ÷ 1.05³ = 91.5668; price ${m3.price.toFixed(4)}. Macaulay = (1 × 5.7143 + 2 × 5.4422 + 3 × 91.5668) ÷ ${m3.price.toFixed(4)} = ${m3.macaulay.toFixed(3)} years.`,
  },
  {
    id: 'f09-fn-10', lesson: 'duration-and-convexity', type: 'num', kind: 'applied',
    prompt: 'A fund holds $20 million face of a bond priced at 98.00 with a modified duration of 4.5. Its risk limit allows a DV01, the dollar change for a one-basis-point move in yield, of at most $5,000 on this position. How much face value must it sell to bring the DV01 down to exactly $5,000 ($)?',
    answer: Math.round(dvSell), check: () => (20e6 * 0.98 * 4.5e-4 - 5000) / (0.98 * 4.5e-4), unit: '$', places: 0, tol: 50,
    wrong: [{ value: Math.round((DV.face * DV.dur * 1e-4 - DV.target) / (DV.dur * 1e-4)), say: 'That works with face value throughout. DV01 depends on market value: each $1 of face is worth $0.98.' }, { value: Math.round(DV.target / (DV.price * DV.dur * 1e-4)), say: 'That is the face value the fund keeps. It sells the rest.' }],
    solution: `DV01 now = 20,000,000 × 0.98 × 4.5 × 0.0001 = ${usd(dvNow)}. Each $1 of face carries 0.98 × 4.5 × 0.0001 = $0.000441 of DV01, so cutting ${usd(dvNow - DV.target)} of DV01 means selling ${usd(dvNow - DV.target)} ÷ 0.000441 = ${usd(dvSell)} of face.`,
  },
  {
    id: 'f09-fn-11', lesson: 'duration-and-convexity', type: 'num', kind: 'applied',
    prompt: 'A $50 million portfolio has key-rate durations of 0.5 at 2 years, 1.0 at 5 years and 3.5 at 10 years. Its manager wants to remove only the exposure to the 10-year rate, by selling short a 10-year government bond whose 10-year key-rate duration is 8.0 and whose other key-rate durations are zero. What market value of the bond must be sold ($)?',
    answer: Math.round(krHedge), check: () => 50e6 * 3.5 / 8, unit: '$', places: 0, tol: 500,
    wrong: [{ value: Math.round(KR.value * (KR.k2 + KR.k5 + KR.k10) / KR.hedge10), say: 'That hedges the whole duration of 5.0. Only the 10-year exposure, 3.5, is to be removed.' }, { value: Math.round(KR.value * KR.hedge10 / KR.k10), say: 'The ratio is upside down: the hedge’s 8.0 × its value must equal the portfolio’s 3.5 × $50 million.' }],
    solution: `The hedge must lose what the portfolio gains, and gain what it loses, when the 10-year rate moves: 8.0 × H = 3.5 × 50,000,000, so H = ${usd(krHedge)}. The 2- and 5-year exposures, 0.5 and 1.0, are left in place.`,
  },
  {
    id: 'f09-fn-12', lesson: 'immunisation', type: 'mc', kind: 'conceptual',
    prompt: 'A portfolio immunised a year ago still matches its liability’s present value, but rates have not changed at all since. Why might it still need rebalancing?',
    options: ['Its duration and the liability’s fall at different rates as time passes', 'Coupons must be paid back to the issuer once a year', 'Immunisation needs a rate change before it starts to work', 'A matched duration holds only for the first year, after which it must be reset from scratch'],
    answer: 0,
    feedback: { 1: 'Coupons are paid to the holder, not back to the issuer.', 2: 'Immunisation protects against changes from the day it is set up.', 3: 'There is no fixed expiry; the match drifts continuously.' },
    solution: 'A liability’s duration shortens one year for each year that passes; a coupon bond’s shortens by less. The durations drift apart even with no rate change, so the portfolio is rebalanced periodically.',
  },
  {
    id: 'f09-fn-13', lesson: 'immunisation', type: 'num', kind: 'applied',
    prompt: `Saltmarsh Utilities’ pension promises have a present value of $${(SU.pv / 1e6).toFixed(1)} million and a duration of ${SU.dL}. Its pension fund holds $${(SU.heldA / 1e6).toFixed(1)} million of a government bond with a duration of ${SU.dA} and $${(SU.heldB / 1e6).toFixed(1)} million of one with a duration of ${SU.dB} (measured the same way). How much must it move from the shorter bond into the longer one to match the promises’ duration ($)?`,
    answer: Math.round(suMove), check: () => 2.4e6 * (7.4 - 3.2) / (11.5 - 3.2) - 900000, unit: '$', places: 0, tol: 5,
    wrong: [{ value: Math.round(suLong), say: 'That is the whole amount the longer bond should hold. The fund already has $900,000 in it.' }, { value: 300000, say: 'That moves to half in each bond, a duration of 7.35, not 7.4. Solve for the weight.' }],
    solution: `Today’s duration = (1.5 × 3.2 + 0.9 × 11.5) ÷ 2.4 = ${((SU.heldA * SU.dA + SU.heldB * SU.dB) / SU.pv).toFixed(2)}, too short. Weight in the long bond w: 3.2 (1 − w) + 11.5 w = 7.4, so w = 4.2 ÷ 8.3 = ${(suLong / SU.pv).toFixed(4)}, or ${usd(suLong)}. It holds $900,000, so it moves ${usd(suMove)}.`,
  },
  {
    id: 'f09-fn-14', lesson: 'floating-and-inflation-linked', type: 'num', kind: 'numerical',
    prompt: 'An inflation-linked bond has a real coupon of 1.50%, paid half-yearly. On the next payment date its index ratio is 1.0834. What does $100,000 of face value receive on that date ($, to the cent)?',
    answer: Math.round(lkCoupon * 100) / 100, check: () => 1e5 * 0.0075 * 1.0834, unit: '$', places: 2, tol: 0.01,
    wrong: [{ value: 750, say: 'That leaves out the inflation adjustment. Coupons are paid on the indexed principal.' }, { value: Math.round(lkCoupon * 200) / 100, say: 'The 1.50% is annual; half is paid each half-year.' }],
    solution: `Indexed principal = 100,000 × 1.0834 = $108,340. Coupon = 108,340 × 0.015 ÷ 2 = ${usd(lkCoupon, 2)}.`,
  },
  {
    id: 'f09-fn-15', lesson: 'floating-and-inflation-linked', type: 'mc', kind: 'conceptual',
    prompt: 'A floating-rate note pays the benchmark rate plus a fixed quoted margin and resets every quarter. If the issuer’s credit is unchanged, why does its price barely move when the benchmark moves?',
    options: ['The next reset brings its coupon back into line with the market', 'Its quoted margin rises and falls with the benchmark, offsetting each move', 'Floating-rate notes are always priced at par by law', 'Its cash flows are discounted at the quoted margin alone'],
    answer: 0,
    feedback: { 1: 'The quoted margin is fixed for the note’s life; only the benchmark part resets.', 2: 'No rule fixes a price; credit changes move floaters away from par.', 3: 'Flows are discounted at the benchmark plus the discount margin investors require.' },
    solution: 'At each reset the coupon is set to the market rate, so the note is worth about par on reset dates when the quoted margin equals the required discount margin. Only the coupon already fixed until the next reset is exposed, so rate duration is about the time to that reset.',
  },
  {
    id: 'f09-fn-16', lesson: 'bond-portfolio-strategies', type: 'num', kind: 'numerical',
    prompt: `A manager buys a 3-year government strip on the case’s curve (discount factors ${DF[1].toFixed(6)} at 2 years and ${DF[2].toFixed(6)} at 3 years). If the curve is the same a year later, what return does the strip earn over the year as it rolls down to two years (%, 2 decimals)?`,
    answer: Math.round(ride * 1e4) / 100, check: () => (0.92184 / 0.881922 - 1) * 100, unit: '%', places: 2, tol: 0.01,
    wrong: [{ value: Math.round(SPOTS[2] * 1e4) / 100, say: 'That is the 3-year spot rate, which the strip earns a year only if held to maturity. Rolling down a rising curve earns more in the first year.' }],
    solution: `Price now = 100 × ${DF[2].toFixed(6)}; a year later, as a 2-year strip on the same curve, 100 × ${DF[1].toFixed(6)}. Return = ${DF[1].toFixed(6)} ÷ ${DF[2].toFixed(6)} − 1 = ${pct(ride)}%, which equals the forward rate for year 3. It beats the 1-year rate of ${pct(SPOTS[0])}% only if the curve does not rise by more than the forwards imply.`,
  },
  // ——— module 3
  {
    id: 'f09-fn-17', lesson: 'credit-risk', type: 'num', kind: 'numerical',
    prompt: 'An issuer has a constant hazard rate of 2% a year. What is its probability of defaulting within five years (%, 2 decimals)?',
    answer: Math.round(pd5 * 1e4) / 100, check: () => (1 - Math.exp(-0.1)) * 100, unit: '%', places: 2, tol: 0.01,
    wrong: [{ value: 10, say: 'That adds the hazard five times. Survival is e<sup>−h t</sup>, and the default probability is 1 − e<sup>−0.10</sup>.' }],
    solution: `Survival to year 5 = e<sup>−0.02 × 5</sup> = ${(1 - pd5).toFixed(5)}; cumulative default probability = ${pct(pd5)}%.`,
  },
  {
    id: 'f09-fn-18', lesson: 'credit-risk', type: 'mc', kind: 'conceptual',
    prompt: `Harrowgate Rail defaults. Using the case’s average recovery rates, which of its debts should recover the most per dollar owed?`,
    options: [`Its senior secured bonds (${pct(RECOVERY.securedBond.rate, 0)}%)`, `Its senior unsecured bonds (${pct(RECOVERY.seniorUnsecured.rate, 0)}%)`, `Its subordinated bonds (${pct(RECOVERY.subordinated.rate, 0)}%)`, `Its junior subordinated bonds (${pct(RECOVERY.juniorSub.rate, 0)}%)`],
    answer: 0,
    feedback: { 1: 'Unsecured holders are paid after secured ones from the pledged assets.', 2: 'Subordinated bonds agreed to rank behind senior debt.', 3: 'Junior subordinated debt ranks last among the bonds.' },
    solution: 'Recovery falls with seniority: security gives a claim on specific assets, and subordination puts a bond behind other creditors. Averages vary widely around these figures, but the ranking is stable.',
  },
  {
    id: 'f09-fn-19', lesson: 'credit-risk', type: 'num', kind: 'numerical',
    prompt: 'A one-year zero-coupon bond pays 100 unless its issuer defaults, which it does with a probability of 5%; in a default holders recover 40. The risk-free rate is 4%. Treating these as the probabilities investors price with, what is the bond’s yield (%, 2 decimals)?',
    answer: Math.round(rzY * 1e4) / 100, check: () => (104 / (0.95 * 100 + 0.05 * 40) - 1) * 100, unit: '%', places: 2, tol: 0.01,
    wrong: [{ value: 7, say: 'That adds the expected loss rate, 5% × 60% = 3%, to 4%. Price the bond first, then work out its yield: the two differ slightly.' }, { value: 9, say: 'That adds the whole default probability; holders recover 40 in a default.' }],
    solution: `Expected payoff = 0.95 × 100 + 0.05 × 40 = 97; price = 97 ÷ 1.04 = ${rz.toFixed(4)}; yield = 100 ÷ ${rz.toFixed(4)} − 1 = ${pct(rzY)}%, a spread of ${pct(rzY - 0.04)} points.`,
  },
  {
    id: 'f09-fn-20', lesson: 'ratings-and-spreads', type: 'num', kind: 'applied',
    prompt: `A bond has a spread duration of 6. Its issuer is cut from BBB to BB, and its spread moves from the case’s average BBB spread (${pct(SPREADS.BBB)} points) to the BB average (${pct(SPREADS.BB)} points). Estimate the fall in its price (%, 1 decimal).`,
    answer: Math.round(dgLoss * 1000) / 10, check: () => 6 * (2.8 - 1.4), unit: '%', places: 1, tol: 0.05,
    wrong: [{ value: 1.4, say: 'That is the change in spread. Multiply by the spread duration.' }, { value: 16.8, say: 'That uses the whole BB spread. Only the change, 1.4 points, moves the price.' }],
    solution: `ΔP/P ≈ −spread duration × Δspread = −6 × 1.40% = −${pct(dgLoss, 1)}%. Crossing from investment grade to speculative grade can also force some holders to sell, which can push the spread further in the short run.`,
  },
  {
    id: 'f09-fn-21', lesson: 'ratings-and-spreads', type: 'multi', kind: 'conceptual',
    prompt: 'Which statements about credit ratings are true? Select all that apply.',
    options: ['A rating ranks the relative risk of default; it is not a promised probability', 'In the US, agencies whose ratings may be used in regulation are registered with the SEC as NRSROs', 'An issuer’s rating changes every day as its bond spread moves', 'A BB bond is investment grade if the issuer’s outlook is positive', 'Bonds with the same rating trade at the same spread'],
    answer: [0, 1],
    feedback: { 2: 'Ratings change rarely, after review; spreads move every day, and often move first.', 3: 'Outlooks do not change the grade: BB is speculative grade whatever the outlook.', 4: 'Spreads within a rating band differ with maturity, liquidity and each issuer’s prospects.' },
    solution: 'Ratings are ordinal opinions, reviewed occasionally, from agencies registered with the SEC as NRSROs. Spreads are market prices that move daily and differ within a rating band with liquidity, maturity and each issuer’s prospects.',
  },
  {
    id: 'f09-fn-22', lesson: 'securitisation', type: 'num', kind: 'numerical',
    prompt: 'A mortgage pool prepays at 150% of the PSA benchmark. What is its single monthly mortality rate in month 20 (%, 3 decimals)?',
    answer: Math.round(smm150 * 1e5) / 1e3, check: () => (1 - (1 - 1.5 * 0.06 * 20 / 30) ** (1 / 12)) * 100, unit: '%', places: 3, tol: 0.002,
    wrong: [{ value: 0.5, say: 'That divides the annual CPR by 12. SMM = 1 − (1 − CPR)<sup>1/12</sup>.' }, { value: Math.round((1 - 0.96 ** (1 / 12)) * 1e5) / 1e3, say: 'That is the 100% PSA rate. At 150% PSA the CPR in month 20 is 1.5 × 6% × 20 ÷ 30 = 6%.' }],
    solution: `100% PSA in month 20: CPR = 6% × 20 ÷ 30 = 4%; at 150%, ${pct(cpr150)}%. SMM = 1 − (1 − ${cpr150.toFixed(2)})<sup>1/12</sup> = ${pct(smm150, 3)}% of the balance each month.`,
  },
  {
    id: 'f09-fn-23', lesson: 'securitisation', type: 'mc', kind: 'applied',
    prompt: 'A trust pools BBB-rated loans and issues a large AAA senior tranche protected by junior tranches. What risk most threatens the senior tranche’s rating, as the 2007–09 crisis showed?',
    options: ['That defaults in the pool turn out far more correlated than modelled', 'That a few loans prepay early', 'That the equity tranche earns too much', 'That interest rates fall'],
    answer: 0,
    feedback: { 1: 'Prepayments shift timing; they rarely threaten a senior tranche’s principal.', 2: 'The equity tranche’s return is paid only after the senior tranche is served.', 3: 'Falling rates speed prepayments but do not cause credit losses.' },
    solution: 'Subordination protects the senior tranche only if losses stay below its attachment point. If defaults move together, as in a nationwide housing slump, pool losses can reach senior tranches that independent-default models rated AAA.',
  },
  {
    id: 'f09-fn-24', lesson: 'securitisation', type: 'num', kind: 'applied',
    prompt: 'The Fernhill auto-loan trust has a $200 million pool and three tranches: senior $160 million, mezzanine $24 million and equity $16 million. Losses on the pool reach $28 million. What share of the mezzanine tranche is lost (%)?',
    answer: Math.round(FH.tranches[1].lossShare * 1000) / 10, check: () => (28 - 16) / 24 * 100, unit: '%', places: 1, tol: 0.05,
    wrong: [{ value: 100, say: 'The equity tranche absorbs the first $16 million, leaving $12 million for the mezzanine.' }, { value: 14, say: 'That is the loss as a share of the pool.' }],
    solution: `Equity takes the first $16 million and is wiped out; the remaining $12 million falls on the mezzanine, ${(FH.tranches[1].lossShare * 100).toFixed(0)}% of its $24 million. The senior tranche, attaching at 20%, is untouched.`,
  },
];
