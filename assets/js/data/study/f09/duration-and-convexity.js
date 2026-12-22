// duration-and-convexity.js — F09 · Duration and convexity. Content only; exercises are in duration-and-convexity.ex.js.
// Figures from case.js: BOND/DERIVED.bonds (the government bonds priced on the spot curve), DERIVED.krd10 and krdStrip
// (key-rate durations), SCENARIOS (parallel, steepener, flattener), NOTES and DERIVED.notes (Brightcup’s callable notes,
// effective duration and convexity by the price-to-worst approximation). The Harrow College endowment in the applied
// example is fictional and lesson-only: $4 million each in the 2-year and 10-year bonds and $2 million in the strip.
import { BOND, SPOTS, SCENARIOS, NOTES, DERIVED as D } from './case.js?v=52';
import * as FI from '../../../core/fixedincome.js?v=52';

const pc = (x, d = 2) => (x * 100).toFixed(d).replace('-', '−');
const f = (x, d = 2) => x.toFixed(d).replace('-', '−');
const usd = (x, d = 0) => `${x < 0 ? '−' : ''}$${Math.abs(x).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d })}`;
const B = D.bonds, g10 = B.gov10, g2 = B.gov2, g5 = B.gov5, s7 = B.strip7;
const KEYS = [1, 2, 3, 5, 7, 10];

// the 10-year bond and a one-point rise in its yield
const up = FI.priceAtYield(BOND.gov10.flows, g10.ytm + 0.01, 1), down = FI.priceAtYield(BOND.gov10.flows, g10.ytm - 0.01, 1);
const durOnly = -g10.modified * 0.01, withConv = -g10.modified * 0.01 + 0.5 * g10.convexity * 0.01 ** 2;
const durOnlyDn = g10.modified * 0.01, withConvDn = g10.modified * 0.01 + 0.5 * g10.convexity * 0.01 ** 2;
const dv01m = g10.dv01 * 1e4, dv01m5 = g5.dv01 * 1e4, hedge = g10.dv01 / g5.dv01;

// Brightcup's notes: price to worst at the re-offer yield and in the 5.25% scenario, ±50 basis points
const N = D.notes, SC = N.scenario, dy = 0.005;
const ptw = (y) => FI.priceToWorst(NOTES, NOTES.calls, y), straight = (y) => FI.priceAtYield(NOTES.flows, y, NOTES.freq);
const y0 = NOTES.reofferYield, y1 = SC.yield;
const P0 = ptw(y0), Pm = ptw(y0 - dy), Pp = ptw(y0 + dy), Sm = straight(y0 - dy);
const Q0 = ptw(y1), Qm = ptw(y1 - dy), Qp = ptw(y1 + dy), straight1 = FI.flowMeasures(NOTES.flows, y1, NOTES.freq);
// how much the approximation depends on the step (the kink sits 10 basis points below the re-offer yield)
const effAt = (h) => ({ dur: (ptw(y0 - h) - ptw(y0 + h)) / (2 * P0 * h), conv: (ptw(y0 - h) + ptw(y0 + h) - 2 * P0) / (P0 * h * h) });
const dyS = 0.0025, dyL = 0.01, effS = effAt(dyS), effL = effAt(dyL), effT = effAt(0.001);

// key-rate durations and the steepener
const K10 = D.krd10.list, Ks = D.krdStrip.list, steep = SCENARIOS.steepener.shift;
const steepKeys = KEYS.map((k) => steep(k));
const steepEst = -K10.reduce((s, k) => s + k.duration * steep(k.key), 0);
const steepExact = FI.priceFromSpots(BOND.gov10.flows, SCENARIOS.steepener.spots) / g10.price - 1;
const stripFlat = FI.priceFromSpots(BOND.strip7.flows, SCENARIOS.flattener.spots) / s7.price - 1;

// the endowment (fictional): $4m in the 2-year, $4m in the 10-year, $2m in the strip
const K2 = FI.keyRateDurations(BOND.gov2.flows, SPOTS).list;
const HOLD = [['gov2', 4e6, K2], ['gov10', 4e6, K10], ['strip7', 2e6, Ks]];
const TOTAL = HOLD.reduce((s, h) => s + h[1], 0);
const pDur = HOLD.reduce((s, [id, v]) => s + v * B[id].curve.duration, 0) / TOTAL;
const pDv01 = TOTAL * pDur * 1e-4;
const pKrd = KEYS.map((_, i) => HOLD.reduce((s, [, v, K]) => s + v * K[i].duration, 0) / TOTAL);
const scen = (k) => HOLD.reduce((s, [id, v]) => s + v * (FI.priceFromSpots(BOND[id].flows, SCENARIOS[k].spots) / BOND[id].price - 1), 0);
const krdEst = (k) => -TOTAL * KEYS.reduce((s, key, i) => s + pKrd[i] * SCENARIOS[k].shift(key), 0);

export default {
  slug: 'duration-and-convexity',
  title: 'Duration and convexity',
  blurb: 'Go beyond the yield-based duration of F06: measure risk in dollars with DV01, find the effective duration and convexity of a bond whose cash flows depend on rates (Brightcup’s new callable notes), add durations across a portfolio, and use key-rate durations to see what a twist in the yield curve does.',
  status: 'reviewed',
  objectives: [
    'Calculate a bond’s DV01 and use DV01s to size a hedge with another bond.',
    'Calculate effective duration and effective convexity by repricing a bond after a shift up and down, and explain why they replace modified duration for a callable bond.',
    'Explain negative convexity and estimate a price change with duration and convexity, for positive and negative convexity.',
    'Calculate the duration and DV01 of a portfolio as value-weighted averages and sums.',
    'Use key-rate durations to estimate the effect of a non-parallel shift in the yield curve.',
  ],
  prerequisites: [
    { lesson: 'f06/bond-prices-and-yields', why: 'Macaulay and modified duration, convexity and the duration-plus-convexity price estimate.' },
    { lesson: 'f09/spot-and-forward-rates', why: 'Pricing a bond on the spot curve.' },
    { lesson: 'f09/yield-measures', why: 'Yield to call and yield to worst for Brightcup’s callable notes.' },
  ],
  case: 'lantern',
  concept: [
    { case: `On 2 January 2029 Brightcup Coffee sold $${NOTES.amount} million of ${pc(NOTES.couponRate)}% senior notes due 2039 at $${f(NOTES.issuePrice, 3)}, a yield of ${pc(N.ytm)}%. The notes are a <g>callable bond</g>: Brightcup may call them from 2034 at prices stepping down to par in 2037. The pension funds and insurers that bought them must now report how much the notes could lose if interest rates move. F06 gave them one number for that: modified duration. It works well for the government’s ${pc(BOND.gov10.couponRate)}% 2039 bond, whose payments are fixed. For Brightcup’s notes it overstates the risk of a fall in rates and misses the shape of the price curve, because Brightcup will call the notes if rates fall far enough. All the bonds and prices in this lesson are fictional.` },
    { p: 'This lesson keeps F06’s tools and adds four: <g>DV01</g>, which states rate risk in dollars; <g>effective duration</g> and <g>effective convexity</g>, which work for any bond you can reprice, options and all; portfolio duration; and <g>key-rate duration</g>, which handles moves in the yield curve that are not parallel.' },
    { h: 'What F06 gave you' },
    { p: `<g>Modified duration</g> is the approximate percentage fall in a bond’s price for a one-point rise in its yield, and <g>convexity</g> corrects that straight-line estimate for the curve in the price–yield relationship. Both come from the bond’s own fixed cash flows discounted at its own yield. The table gives them for four of the government’s bonds on 2 January 2029, each priced on the spot curve from the spot-and-forward-rates lesson.` },
    { table: {
      caption: 'Government bonds on 2 January 2029 (fictional; annual coupons, prices per $100 of face value)',
      head: ['Bond', 'Price', 'Yield', 'Modified duration', 'Convexity', 'DV01'],
      rows: [['gov2', g2], ['gov5', g5], ['gov10', g10], ['strip7', s7]].map(([id, b]) => [BOND[id].name, f(b.price), `${pc(b.ytm)}%`, f(b.modified, 3), f(b.convexity, 2), f(b.dv01, 4)]),
      align: ['l', 'r', 'r', 'r', 'r', 'r'],
      note: 'DV01 is the price change for a one-basis-point change in yield, per $100 of face value.',
    } },
    { p: `Two things in the table recall F06. The strip pays nothing until 2036, so its Macaulay duration is exactly ${f(s7.macaulay, 0)} years, its maturity; every coupon bond’s duration is shorter than its maturity. And convexity grows roughly with the square of duration: the 10-year bond’s ${f(g10.convexity, 2)} is almost fourteen times the 2-year’s ${f(g2.convexity, 2)}.` },
    { h: 'DV01: rate risk in dollars' },
    { p: `A trader or a risk manager rarely thinks in percentages. They ask how many dollars a position gains or loses when rates move one <g>basis point</g>, a hundredth of a percentage point. That is the bond’s DV01 (dollar value of an 01, also called the price value of a basis point, PVBP): modified duration × price × 0.0001. The 10-year bond’s is ${f(g10.modified, 3)} × ${f(g10.price)} × 0.0001 = ${f(g10.dv01, 4)} per $100 of face, so $1 million of face value gains or loses about ${usd(dv01m, 2)} for each basis point. The product modified duration × price is called <g>dollar duration</g>; DV01 is dollar duration scaled to one basis point.` },
    { p: `DV01 makes hedging arithmetic simple. To offset the rate risk of $1 million of the 10-year bond with the 5-year, sell enough of the 5-year that the two DV01s cancel: ${f(g10.dv01, 4)} ÷ ${f(g5.dv01, 4)} = ${f(hedge, 3)}, so about $${f(hedge, 3)} million of face value of the 5-year, whose DV01 is ${usd(dv01m5, 2)} per million. The hedge protects against parallel moves only: if the 10-year yield rises and the 5-year falls, both legs lose.` },
    { h: 'When the cash flows depend on rates' },
    { p: 'Modified duration assumes the cash flows stay put while the yield moves. That is true of a government bond, but not of Brightcup’s notes. If rates fall well below the notes’ coupon, Brightcup can call them and refinance more cheaply, so the investor gets the call price early instead of high coupons to 2039. The price cannot rise far above the call price, however low rates go. For such a bond the only honest measure is to reprice it after rates move, with the call taken into account, and to read the sensitivity from those prices. That is effective duration.' },
  ],
  theory: [
    { h: 'Effective duration and effective convexity' },
    { p: 'Shift rates down and up by the same small amount Δy, reprice the bond each time with whatever model fits it, and compare the three prices:' },
    { math: String.raw`D_{\text{eff}} = \frac{P_{-} - P_{+}}{2\,P_0\,\Delta y} \qquad C_{\text{eff}} = \frac{P_{-} + P_{+} - 2P_0}{P_0\,(\Delta y)^2}` },
    { p: 'Effective duration is the slope of the price curve, averaged over the two moves; effective convexity is its bend. For an option-free bond repriced at its yield, they give modified duration and convexity back (to within the rounding of the finite step). The shift can be a move in the bond’s yield or a parallel move in the whole spot curve. Repricing on the spot curve gives the curve duration of Fisher and Weil (1971): for the 10-year bond it is ' + `${f(g10.curve.duration, 3)}, a little below its modified duration of ${f(g10.modified, 3)}, because a one-point move in every spot rate is not quite a one-point move in its yield.` },
    { h: 'Brightcup’s callable notes' },
    { p: `To reprice the notes this course uses a simple stand-in for an option model, the <i>price to worst</i>: at any yield, the notes are worth the lowest of their price to maturity and their price to each call date at that call’s price. It assumes Brightcup will redeem on whichever date costs the investor most. Shifting the yield ${f(dy * 1e4, 0)} basis points each way from the re-offer yield of ${pc(y0)}% gives:` },
    { table: {
      caption: 'Brightcup 6.25% notes due 2039: price to worst ±50 basis points (fictional; per $100 of face)',
      head: ['', `Yield ${pc(y0 - dy)}%`, `Yield ${pc(y0)}%`, `Yield ${pc(y0 + dy)}%`],
      rows: [
        ['Straight bond to 2039', f(Sm, 2), f(P0, 2), f(Pp, 2)],
        ['Price to worst', f(Pm, 2), f(P0, 2), f(Pp, 2)],
      ],
      align: ['l', 'r', 'r', 'r'],
    } },
    { p: `Effective duration = (${f(Pm, 4)} − ${f(Pp, 4)}) ÷ (2 × ${f(P0, 4)} × ${f(dy, 3)}) = ${f(N.effDuration, 2)}, against a straight modified duration of ${f(N.straight.modified, 2)}. Effective convexity = (${f(Pm, 4)} + ${f(Pp, 4)} − 2 × ${f(P0, 4)}) ÷ (${f(P0, 4)} × ${f(dy, 3)}²) = ${f(N.effConvexity, 0)}, against a straight bond’s +${f(N.straight.convexity, 1)}. The convexity is negative: the notes gain less when yields fall than they lose when yields rise. That is <g>negative convexity</g>, the price an investor pays for having sold Brightcup the right to call.` },
    { p: `If the notes’ yield fell to ${pc(y1)}% (the case’s scenario, with rates lower and Brightcup’s credit better), the year-8 call at par becomes the worst case: the <g>yield to worst</g> is the yield to the 2037 call. The price to worst is ${f(Q0, 2)} against ${f(SC.straightPrice, 2)} for a straight bond, the effective duration falls to ${f(SC.effDuration, 2)} (a straight bond at that yield: ${f(straight1.modified, 2)}) and the effective convexity is ${f(SC.effConvexity, 0)}. The deeper in the money the call, the more the notes behave like a shorter bond whose upside is capped.` },
    { callout: 'warn', title: 'An approximation, not an option model', html: `The price to worst switches from the maturity cash flows to the call cash flows the moment the call becomes cheaper at today’s yield. For these notes that happens at a yield of exactly ${pc(NOTES.couponRate)}%, the coupon, ten basis points below the re-offer yield, so a ±50-basis-point step straddles a sharp kink and the answer depends on the step: ±${f(dyS * 1e4, 0)} basis points gives an effective duration of ${f(effS.dur, 2)} and a convexity of ${f(effS.conv, 0)}, ±${f(dyL * 1e4, 0)} gives ${f(effL.dur, 2)} and ${f(effL.conv, 0)}, and a step of ten basis points or less, which never passes the kink, gives the straight bond’s ${f(N.straight.modified, 2)} and +${f(N.straight.convexity, 0)}. A real call is an option with time value. Brightcup will not call in 2037 just because yields are a little below ${pc(NOTES.couponRate)}% today, since they may rise again before then; and the call is worth something even while yields are above ${pc(NOTES.couponRate)}%, since they may fall. Practitioners price callable bonds on an interest-rate tree or with an option-adjusted spread (OAS) model, which averages over many future rate paths; that is beyond this course, though F08’s binomial-pricing lesson builds the same kind of tree for a share. Such a model smooths the kink away: with typical rate volatility it gives these notes an effective convexity only a little below zero, nothing like ${f(N.effConvexity, 0)}, and, because the call has value at every yield, an effective duration at issue somewhat shorter than ${f(N.effDuration, 2)}. The approximation gets the direction right, not the size: a callable bond’s duration is shorter than a straight bond’s, and its convexity turns negative near the call price.` },
    { h: 'The convexity correction, both ways' },
    { p: `For the government’s 10-year bond, a one-point rise in yield to ${pc(g10.ytm + 0.01)}% gives an exact price of ${f(up, 2)}, a change of ${pc(up / g10.price - 1)}%. Duration alone predicts ${pc(durOnly)}%; adding ½ × ${f(g10.convexity, 2)} × 0.01² = +${pc(0.5 * g10.convexity * 1e-4)}% gives ${pc(withConv)}%. For a one-point fall the exact change is +${pc(down / g10.price - 1)}%, against +${pc(durOnlyDn)}% from duration and +${pc(withConvDn)}% with convexity. Positive convexity helps both ways. With negative convexity the sign of the correction flips: the estimate is lowered whether rates rise or fall, which is why a callable bond underperforms a straight one when rates move a lot in either direction.` },
    { h: 'Portfolio duration and DV01' },
    { p: 'A portfolio’s duration is the value-weighted average of its holdings’ durations, and its DV01 is the sum of their DV01s. The average works only if every duration is measured the same way (all against a parallel shift in the same curve, say), and it assumes every rate moves together. Convexity averages the same way.' },
    { h: 'Key-rate durations' },
    { p: 'Yield curves rarely move in parallel. A <g>key-rate duration</g> measures sensitivity to one part of the curve: bump the spot rate at one key maturity by a basis point, let the bump fade linearly to zero at the neighbouring keys, reprice, and read a duration as before. With keys at 1, 2, 3, 5, 7 and 10 years, the six bumps together make a parallel shift, so the key-rate durations add up to the curve duration.' },
    { table: {
      caption: 'Key-rate durations on 2 January 2029 (fictional)',
      head: ['Key (years)', ...KEYS.map(String), 'Sum'],
      rows: [
        ['Government 5.50% 2039', ...K10.map((k) => f(k.duration, 3)), f(D.krd10.total, 3)],
        ['Strip 2036', ...Ks.map((k) => f(k.duration, 3)), f(D.krdStrip.total, 3)],
      ],
      align: ['l', 'r', 'r', 'r', 'r', 'r', 'r', 'r'],
    } },
    { p: `The 10-year bond’s risk sits mostly at the 10-year key (${f(K10[5].duration, 3)}), with its coupons spread across the rest; the strip’s single payment in year 7 puts all of its ${f(D.krdStrip.total, 3)} at the 7-year key. To estimate a non-parallel move, multiply each key-rate duration by the change at its key, add, and change the sign. The case’s <g>steepener</g> lowers the 1-year spot rate by 0.25 points and raises the 10-year by 0.50, linearly in between, so the changes at the keys are ${steepKeys.map((x) => pc(x, 3)).join(', ')} points. For the 10-year bond the estimate is ${pc(steepEst)}%; repricing on the steepened curve gives ${pc(steepExact)}%, the gap being convexity. In the case’s flattener the 7-year rate does not move at all, so the strip’s price is unchanged (${Math.abs(stripFlat) < 5e-5 ? '0.00' : pc(stripFlat)}%) while every rate around it moves.` },
    { callout: 'key', title: 'Which duration to use', html: 'Modified duration: an option-free bond and a change in its own yield. Curve (Fisher–Weil) duration: an option-free bond and a parallel shift of the spot curve. Effective duration: any bond, including those with calls, puts or prepayments, repriced with a model. Key-rate durations: any bond and a change in the curve’s shape. All are first-order measures; add convexity for large moves.' },
  ],
  formulas: [
    { id: 'dc-dv01', name: 'DV01 (price value of a basis point)',
      tex: String.raw`\text{DV01} = D_{\text{mod}} \times P \times 0.0001 \qquad h = \frac{\text{DV01}_{\text{position}}}{\text{DV01}_{\text{hedge}}}`,
      where: [[String.raw`D_{\text{mod}}`, 'Modified (or effective) duration', 'years'], [String.raw`P`, 'Price (per 100 of face, or the position’s value)', '$'], [String.raw`h`, 'Face value of the hedging bond to sell for each unit of face value held', '']],
      assumptions: 'A one-basis-point move; the hedge works for parallel moves in which both yields change by the same amount.' },
    { id: 'dc-eff-dur', name: 'Effective duration',
      tex: String.raw`D_{\text{eff}} = \frac{P_{-} - P_{+}}{2\,P_0\,\Delta y}`,
      where: [[String.raw`D_{\text{eff}}`, 'Effective duration', 'years'], [String.raw`P_0`, 'Price now', '$'], [String.raw`P_{-}`, 'Price after rates fall by Δy', '$'], [String.raw`P_{+}`, 'Price after rates rise by Δy', '$'], [String.raw`\Delta y`, 'The shift, as a decimal (0.005 = 50 basis points)', '']],
      assumptions: 'Each price comes from a model that lets the cash flows change with rates (for a callable bond, the call).' },
    { id: 'dc-eff-conv', name: 'Effective convexity',
      tex: String.raw`C_{\text{eff}} = \frac{P_{-} + P_{+} - 2P_0}{P_0\,(\Delta y)^2}`,
      where: [[String.raw`C_{\text{eff}}`, 'Effective convexity', ''], [String.raw`P_0, P_{-}, P_{+}`, 'Price now, after a fall and after a rise in rates', '$'], [String.raw`\Delta y`, 'The shift, as a decimal', '']],
      note: 'Negative when the price curve bends down, as for a callable bond near its call price.' },
    { id: 'dc-portfolio', name: 'Portfolio duration and DV01',
      tex: String.raw`D_p = \sum_i \frac{V_i}{V_p}\,D_i \qquad \text{DV01}_p = \sum_i \text{DV01}_i = V_p\,D_p \times 0.0001`,
      where: [[String.raw`V_i`, 'Market value of holding i', '$'], [String.raw`V_p`, 'Market value of the portfolio', '$'], [String.raw`D_i`, 'Duration of holding i (all measured the same way)', 'years']] },
    { id: 'dc-krd', name: 'Price change from key-rate durations',
      tex: String.raw`\frac{\Delta P}{P} \approx -\sum_k \text{KRD}_k \,\Delta z_k \qquad \sum_k \text{KRD}_k = D_{\text{eff}}`,
      where: [[String.raw`\text{KRD}_k`, 'Key-rate duration at key maturity k', 'years'], [String.raw`\Delta z_k`, 'Change in the spot rate at key k, as a decimal', ''], [String.raw`\Delta P / P`, 'Percentage change in price', ''], [String.raw`D_{\text{eff}}`, 'Effective (curve) duration for a parallel shift', 'years']],
      assumptions: 'Between keys the change in the curve is linear; first order only (no convexity).' },
  ],
  examples: [
    { level: 'simple', title: 'The 10-year bond and a one-point rise', fictional: true,
      setup: `The government’s 5.50% 2039 bond is priced at $${f(g10.price, 2)} to yield ${pc(g10.ytm)}%, with modified duration ${f(g10.modified, 3)} and convexity ${f(g10.convexity, 2)}. Find its DV01 for $1 million of face value, and estimate its price if its yield rises one percentage point, with duration alone and with convexity. Compare with the exact price.`,
      steps: [
        `DV01 per $100: ${f(g10.modified, 3)} × ${f(g10.price, 2)} × 0.0001 = ${f(g10.dv01, 4)}. For $1 million of face (10,000 × $100): ${usd(dv01m, 2)} a basis point.`,
        `Duration alone: −${f(g10.modified, 3)} × 0.01 = ${pc(durOnly)}%, a price of ${f(g10.price, 2)} × (1 ${pc(durOnly).replace('−', '− ')}%) = ${f(g10.price * (1 + durOnly), 2)}.`,
        `Convexity term: ½ × ${f(g10.convexity, 2)} × 0.01² = +${pc(0.5 * g10.convexity * 1e-4)}%, so ${pc(withConv)}% and a price of ${f(g10.price * (1 + withConv), 2)}.`,
        `Exact: discount the flows at ${pc(g10.ytm + 0.01)}%: ${f(up, 2)}, a change of ${pc(up / g10.price - 1)}%.`,
      ],
      answer: `DV01 ${usd(dv01m, 2)} per $1 million; estimated price ${f(g10.price * (1 + durOnly), 2)} (duration) or ${f(g10.price * (1 + withConv), 2)} (with convexity), against an exact ${f(up, 2)}.`,
      interpretation: 'For a one-point move duration alone is out by about a third of a point on this bond; the convexity term brings the estimate within about a hundredth. The DV01 tells a desk holding $1 million of the bond what one basis point means in dollars.' },
    { level: 'challenging', title: 'Brightcup’s notes when rates have fallen', fictional: true,
      setup: `Suppose the notes’ yield falls to ${pc(y1)}%. Using the price to worst, the notes are worth ${f(Q0, 4)}; at ${pc(y1 - dy)}% they would be worth ${f(Qm, 4)} and at ${pc(y1 + dy)}% ${f(Qp, 4)}. A straight 6.25% bond to 2039 would be worth ${f(SC.straightPrice, 2)} with modified duration ${f(straight1.modified, 2)} and convexity ${f(straight1.convexity, 1)}. Find the notes’ effective duration and convexity, and estimate their price change if yields fall a further point.`,
      steps: [
        `Effective duration: (${f(Qm, 4)} − ${f(Qp, 4)}) ÷ (2 × ${f(Q0, 4)} × 0.005) = ${f(SC.effDuration, 2)}.`,
        `Effective convexity: (${f(Qm, 4)} + ${f(Qp, 4)} − 2 × ${f(Q0, 4)}) ÷ (${f(Q0, 4)} × 0.005²) = ${f(SC.effConvexity, 1)}.`,
        `A further one-point fall, estimated: +${f(SC.effDuration, 2)} × 0.01 + ½ × (${f(SC.effConvexity, 1)}) × 0.01² = +${pc(SC.effDuration * 0.01 + 0.5 * SC.effConvexity * 1e-4)}%. For the straight bond: +${pc(straight1.modified * 0.01 + 0.5 * straight1.convexity * 1e-4)}%.`,
        `Check by repricing at ${pc(y1 - 0.01)}%: the price to worst is ${f(ptw(y1 - 0.01), 2)}, a change of +${pc(ptw(y1 - 0.01) / Q0 - 1)}%; the straight bond would rise +${pc(straight(y1 - 0.01) / SC.straightPrice - 1)}%.`,
      ],
      answer: `Effective duration about ${f(SC.effDuration, 1)} and effective convexity about ${f(SC.effConvexity, 0)}: a further one-point fall adds only about ${pc(SC.effDuration * 0.01 + 0.5 * SC.effConvexity * 1e-4, 1)}% (repriced: ${pc(ptw(y1 - 0.01) / Q0 - 1, 1)}%), against about ${pc(straight(y1 - 0.01) / SC.straightPrice - 1, 0)}% for a straight bond.`,
      interpretation: 'Near the call prices the notes’ upside is capped: the investor keeps most of the downside of a 10-year bond but only part of the upside. The approximation exaggerates the cap (it treats the call as certain); an option model would show a gentler version of the same shape.' },
    { level: 'applied', title: 'An endowment’s risk report', fictional: true,
      setup: `The Harrow College endowment (fictional) holds $4 million (market value) of the 2-year government bond, $4 million of the 10-year and $2 million of the 7-year strip. Its trustees ask for the portfolio’s duration and DV01, and what the case’s parallel rise, steepener and flattener would do to it.`,
      steps: [
        `Curve durations: 2-year ${f(g2.curve.duration, 3)}, 10-year ${f(g10.curve.duration, 3)}, strip ${f(s7.curve.duration, 3)}. Portfolio: 0.4 × ${f(g2.curve.duration, 3)} + 0.4 × ${f(g10.curve.duration, 3)} + 0.2 × ${f(s7.curve.duration, 3)} = ${f(pDur, 3)}.`,
        `DV01: $10 million × ${f(pDur, 3)} × 0.0001 = ${usd(pDv01)} a basis point. A parallel one-point rise: about −${usd(pDv01 * 100)} from duration; repricing every bond gives ${usd(scen('parallelUp'))}.`,
        `Key-rate durations of the portfolio (value-weighted): ${pKrd.map((x, i) => `${KEYS[i]}y ${f(x, 3)}`).join(', ')}; they add up to ${f(pKrd.reduce((a, b) => a + b, 0), 3)}.`,
        `Steepener (key changes ${steepKeys.map((x) => pc(x, 3)).join(', ')} points): estimate −$10 million × Σ KRD × Δz = ${usd(krdEst('steepener'))}; repriced, ${usd(scen('steepener'))}. Flattener: estimate ${usd(krdEst('flattener'))}; repriced, ${usd(scen('flattener'))}.`,
      ],
      answer: `Duration ${f(pDur, 2)} and DV01 ${usd(pDv01)}. A parallel one-point rise costs about ${usd(-scen('parallelUp'))}; the steepener about ${usd(-scen('steepener'))}; the flattener gains about ${usd(scen('flattener'))}.`,
      interpretation: 'The duration hides where the risk sits: about four-fifths of it is at the 7- and 10-year keys, so the endowment is exposed to the long end rising, as in a steepener, even if the short end falls. Key-rate durations show the trustees which part of the curve to hedge.' },
  ],
  demo: [
    { widget: 'dc-shock', intro: 'Pick a bond and a shift in its yield. Compare the exact price change with the duration estimate and the duration-plus-convexity estimate; then try the 10-year bond with a 300-basis-point move.' },
    { widget: 'dc-callable', intro: 'Move the yield of Brightcup’s notes from 8% down to 4% and watch the price to worst flatten below 6.25%. Effective duration shortens and effective convexity turns sharply negative near the kink; widen the step to see how much the measures depend on it.' },
    { widget: 'dc-krd', intro: 'Set the change in the 1-year and 10-year spot rates (straight-line in between) and compare the key-rate estimate with the exact repricing for the 10-year bond and the strip.' },
  ],
  mistakes: [
    { title: 'Using modified duration for a callable bond', html: `Modified duration assumes the cash flows stay fixed. Brightcup’s notes have a straight modified duration of ${f(N.straight.modified, 2)}, but their price cannot rise far above the call prices, so their effective duration is shorter (${f(N.effDuration, 2)} at issue by the course’s approximation, ${f(SC.effDuration, 2)} if yields fall to ${pc(y1)}%). Reprice with the call and use effective duration.` },
    { title: 'Assuming convexity is always positive', html: 'Option-free bonds have positive convexity, but a callable bond near its call price, or a mortgage-backed security whose borrowers repay early when rates fall, has negative convexity: it gains less than duration predicts when rates fall and loses more when they rise.' },
    { title: 'Mixing up DV01 units', html: `DV01 per $100 of face (${f(g10.dv01, 4)} for the 10-year bond) is not DV01 per position. Multiply by the face value ÷ 100: $1 million of face is ${usd(dv01m, 2)} a basis point. A hedge ratio must use DV01s on the same basis.` },
    { title: 'Reading a matched duration as no risk', html: 'Two portfolios with the same duration respond alike to a parallel shift, but not to a twist. The endowment’s risk sits mostly at the long end; the key-rate durations, not the single duration, show that a steepener hurts it.' },
    { title: 'Averaging durations measured differently', html: 'A portfolio duration is a value-weighted average only when every holding’s duration is measured against the same shift. Mixing one bond’s modified duration (its own yield) with another’s effective duration (the spot curve) adds unlike things; with options in the portfolio, use effective durations throughout.' },
  ],
  application: [
    { p: 'In practice almost every bond portfolio is managed in DV01s and durations. A fund’s fact sheet reports its duration; FINRA tells investors that a bond with a duration of 10 would be expected to fall about 10% if rates rose one percentage point, and that call features are among the things that shape a bond’s duration. Risk systems at banks, insurers and asset managers report each portfolio’s DV01 and its key-rate durations every day, and traders size hedges with DV01 ratios, using government bonds, futures or swaps.' },
    { p: 'For bonds with embedded options, effective duration is the standard. The CFA Institute’s curriculum describes effective duration and effective convexity as the appropriate measures for bonds with embedded options, and notes that the weighted key-rate durations of a portfolio’s bonds add up to its effective duration. Practitioners compute them with option models; the price-to-worst approximation in this lesson shows the direction of the effect, not its size.' },
    { case: `An insurer that bought $10 million of Brightcup’s notes wants them to match liabilities with a duration of about 7 years. On the straight modified duration of ${f(N.straight.modified, 2)} the notes look a little long; on the course’s effective duration of ${f(N.effDuration, 2)} they look about right today, though an option model would put them somewhat shorter; either way they would drift shorter as rates fall, just as falling rates make the insurer’s liabilities more valuable. The insurer’s risk team therefore reports the notes’ effective duration and convexity alongside the government bonds’, and stress-tests the portfolio for a large fall in rates, where the negative convexity bites. The next lesson uses duration and convexity to match assets to a liability.` },
  ],
  summary: [
    'DV01 = modified duration × price × 0.0001: the dollar change for a one-basis-point move. Hedge ratios are ratios of DV01s.',
    'Effective duration (P₋ − P₊) ÷ (2P₀Δy) and effective convexity (P₋ + P₊ − 2P₀) ÷ (P₀Δy²) come from repricing, so they work for bonds whose cash flows change with rates.',
    `Brightcup’s callable notes: effective duration ${f(N.effDuration, 2)} against a straight ${f(N.straight.modified, 2)} at issue, and negative convexity near the call prices, by a price-to-worst approximation that exaggerates the kink; practitioners use option (OAS) models.`,
    'Negative convexity means a bond gains less than duration predicts when rates fall and loses more when they rise.',
    'Portfolio duration is the value-weighted average of holdings’ durations; portfolio DV01 is the sum of their DV01s.',
    'Key-rate durations split duration by maturity, add up to the effective duration, and estimate non-parallel moves: ΔP/P ≈ −Σ KRD × Δz.',
  ],
  glossary: [
    { term: 'DV01', def: 'The change in a bond’s or portfolio’s value for a one-basis-point change in yield: modified duration × price × 0.0001. Also called the price value of a basis point (PVBP).' },
    { term: 'Dollar duration', def: 'Modified duration × price: the approximate change in value, in dollars, for a change of one (100 percentage points) in yield; DV01 is dollar duration × 0.0001.' },
    { term: 'Effective duration', def: 'Duration measured by repricing a bond after rates shift down and up by the same amount, (P₋ − P₊) ÷ (2P₀Δy), so that cash flows which change with rates, such as a call, are taken into account.' },
    { term: 'Effective convexity', def: 'Convexity measured by repricing a bond after rates shift down and up: (P₋ + P₊ − 2P₀) ÷ (P₀Δy²). It can be negative for bonds with embedded options.' },
    { term: 'Negative convexity', def: 'A price–yield curve that bends downward, so the bond gains less than its duration predicts when rates fall and loses more when they rise; typical of callable bonds and mortgage-backed securities near the money.' },
    { term: 'Key-rate duration', def: 'The sensitivity of a bond’s price to a change in the spot rate at one key maturity, with the change fading to zero at the neighbouring keys; a bond’s key-rate durations add up to its effective duration.' },
  ],
  references: [
    { text: 'FINRA. “Brush Up on Bonds: Interest Rate Changes and Duration”. Investor Insights.', url: 'https://www.finra.org/investors/insights/bonds-interest-rate-changes-duration', checked: '2026-12-18' },
    { text: 'CFA Institute (2026). “Curve-Based and Empirical Fixed-Income Risk Measures”. CFA Program Level I refresher reading.', url: 'https://www.cfainstitute.org/insights/professional-learning/refresher-readings/2026/curve-based-and-empirical-fixed-income-risk-measures', checked: '2026-12-18' },
    { text: 'Fisher, L. and Weil, R. L. (1971). Coping with the risk of interest-rate fluctuations: returns to bondholders from naive and optimal strategies. <i>Journal of Business</i>, 44(4), 408–431.', url: 'https://ideas.repec.org/a/ucp/jnlbus/v44y1971i4p408-31.html', checked: '2026-12-18' },
  ],
  checks: [
    // the table
    { what: 'gov2 price', value: BOND.gov2.flows.reduce((s, { t, cf }) => s + cf / (1 + SPOTS[t - 1]) ** t, 0), shown: 97.83 },
    { what: 'gov2 yield %', value: FI.yieldOfFlows(BOND.gov2.flows, g2.price, 1) * 100, shown: 4.15 },
    { what: 'gov2 modified', value: FI.macaulay(BOND.gov2.flows, g2.ytm) / (1 + g2.ytm), shown: 1.892, tol: 0.0005 },
    { what: 'gov2 convexity', value: g2.convexity, shown: 5.42 },
    { what: 'gov2 DV01', value: g2.modified * g2.price * 1e-4, shown: 0.0185, tol: 0.00005 },
    { what: 'gov5 price', value: BOND.gov5.flows.reduce((s, { t, cf }) => s + cf / (1 + SPOTS[t - 1]) ** t, 0), shown: 97.88 },
    { what: 'gov5 yield %', value: g5.ytm * 100, shown: 4.48 },
    { what: 'gov5 modified', value: FI.macaulay(BOND.gov5.flows, g5.ytm) / (1 + g5.ytm), shown: 4.427, tol: 0.0005 },
    { what: 'gov5 convexity', value: g5.convexity, shown: 24.75 },
    { what: 'gov5 DV01', value: g5.modified * g5.price * 1e-4, shown: 0.0433, tol: 0.00005 },
    { what: 'gov10 price', value: BOND.gov10.flows.reduce((s, { t, cf }) => s + cf / (1 + SPOTS[t - 1]) ** t, 0), shown: 105.27 },
    { what: 'gov10 yield %', value: g10.ytm * 100, shown: 4.82 },
    { what: 'gov10 modified', value: FI.macaulay(BOND.gov10.flows, g10.ytm) / (1 + g10.ytm), shown: 7.643, tol: 0.0005 },
    { what: 'gov10 convexity', value: BOND.gov10.flows.reduce((s, { t, cf }) => s + cf * t * (t + 1) / (1 + g10.ytm) ** (t + 2), 0) / g10.price, shown: 73.97 },
    { what: 'gov10 DV01', value: g10.modified * g10.price * 1e-4, shown: 0.0805, tol: 0.00005 },
    { what: 'gov10 DV01 4dp', value: (FI.priceAtYield(BOND.gov10.flows, g10.ytm - 1e-6) - FI.priceAtYield(BOND.gov10.flows, g10.ytm + 1e-6)) / 2e-6 * 1e-4, shown: 0.0805, tol: 0.00005 },
    { what: 'strip price', value: 100 / (1 + SPOTS[6]) ** 7, shown: 72.57 },
    { what: 'strip yield %', value: SPOTS[6] * 100, shown: 4.69 },
    { what: 'strip modified', value: 7 / (1 + SPOTS[6]), shown: 6.687, tol: 0.0005 },
    { what: 'strip convexity', value: 7 * 8 / (1 + SPOTS[6]) ** 2, shown: 51.10 },
    { what: 'strip DV01', value: s7.modified * s7.price * 1e-4, shown: 0.0485, tol: 0.00005 },
    { what: 'strip Macaulay', value: s7.macaulay, shown: 7 },
    { what: 'coupon 5.50', value: BOND.gov10.couponRate * 100, shown: 5.5 },
    // DV01 and hedging
    { what: 'gov10 DV01 per $1m', value: g10.modified * g10.price * 1e-4 * 1e4, shown: 804.52 },
    { what: 'gov5 DV01 per $1m', value: g5.modified * g5.price, shown: 433.32 },
    { what: 'hedge ratio', value: (g10.modified * g10.price) / (g5.modified * g5.price), shown: 1.857, tol: 0.0005 },
    // notes
    { what: 'issue price', value: NOTES.issuePrice, shown: 99.268, tol: 0.0005 },
    { what: 'notes YTM %', value: FI.yieldOfFlows(NOTES.flows, NOTES.issuePrice, 2) * 100, shown: 6.35 },
    { what: 'notes coupon %', value: NOTES.couponRate * 100, shown: 6.25 },
    { what: 'notes amount', value: NOTES.amount, shown: 250 },
    { what: 'y0 − dy %', value: (y0 - dy) * 100, shown: 5.85 },
    { what: 'y0 + dy %', value: (y0 + dy) * 100, shown: 6.85 },
    { what: 'straight at 5.85', value: FI.priceAtYield(NOTES.flows, 0.0585, 2), shown: 103.00 },
    { what: 'P0', value: FI.priceAtYield(NOTES.flows, 0.0635, 2), shown: 99.27 },
    { what: 'P0 4dp', value: P0, shown: 99.2680, tol: 0.00005 },
    { what: 'P− (year-8 par call at 5.85%)', value: FI.priceAtYield(FI.flowsTo({ couponRate: 0.0625, freq: 2, years: 8, redemption: 100 }), 0.0585, 2), shown: 102.53 },
    { what: 'P− 4dp', value: Pm, shown: 102.5267, tol: 0.00005 },
    { what: 'P+', value: FI.priceAtYield(NOTES.flows, 0.0685, 2), shown: 95.71 },
    { what: 'P+ 4dp', value: Pp, shown: 95.7072, tol: 0.00005 },
    { what: 'eff duration at issue', value: (Pm - Pp) / (2 * P0 * 0.005), shown: 6.87 },
    { what: 'straight modified at issue', value: FI.flowMeasures(NOTES.flows, 0.0635, 2).modified, shown: 7.34 },
    { what: 'eff convexity at issue', value: (Pm + Pp - 2 * P0) / (P0 * 0.005 ** 2), shown: -122, tol: 0.5 },
    { what: 'straight convexity at issue', value: N.straight.convexity, shown: 67.4, tol: 0.05 },
    { what: 'scenario yield %', value: y1 * 100, shown: 5.25 },
    { what: 'scenario ptw', value: FI.priceAtYield(FI.flowsTo({ couponRate: 0.0625, freq: 2, years: 8, redemption: 100 }), 0.0525, 2), shown: 106.46 },
    { what: 'scenario ptw 4dp', value: Q0, shown: 106.4645, tol: 0.00005 },
    { what: 'scenario straight', value: FI.priceAtYield(NOTES.flows, 0.0525, 2), shown: 107.70 },
    { what: 'scenario P− 4dp', value: Qm, shown: 109.0779, tol: 0.00005 },
    { what: 'scenario P+ 4dp', value: Qp, shown: 103.1705, tol: 0.00005 },
    { what: 'scenario eff duration', value: (Qm - Qp) / (2 * Q0 * 0.005), shown: 5.55 },
    { what: 'scenario eff duration 1dp', value: SC.effDuration, shown: 5.5, tol: 0.05 },
    { what: 'scenario eff convexity', value: (Qm + Qp - 2 * Q0) / (Q0 * 0.005 ** 2), shown: -256, tol: 0.5 },
    { what: 'scenario eff convexity 1dp', value: SC.effConvexity, shown: -255.7, tol: 0.05 },
    { what: 'scenario straight modified', value: straight1.modified, shown: 7.49 },
    { what: 'scenario straight convexity', value: straight1.convexity, shown: 69.5, tol: 0.05 },
    { what: 'scenario worst is year-8 call', value: SC.worst, shown: 8 },
    { what: 'scenario 4.75 %', value: (y1 - dy) * 100, shown: 4.75 },
    { what: 'scenario 5.75 %', value: (y1 + dy) * 100, shown: 5.75 },
    { what: 'further fall estimate %', value: (SC.effDuration * 0.01 + 0.5 * SC.effConvexity * 1e-4) * 100, shown: 4.27 },
    { what: 'further fall estimate 1dp', value: (SC.effDuration * 0.01 + 0.5 * SC.effConvexity * 1e-4) * 100, shown: 4.3, tol: 0.05 },
    { what: 'straight estimate %', value: (straight1.modified * 0.01 + 0.5 * straight1.convexity * 1e-4) * 100, shown: 7.84 },
    { what: '4.25 %', value: (y1 - 0.01) * 100, shown: 4.25 },
    { what: 'ptw at 4.25', value: ptw(0.0425), shown: 111.46 },
    { what: 'ptw change %', value: (ptw(0.0425) / Q0 - 1) * 100, shown: 4.69 },
    { what: 'ptw change 1dp', value: (ptw(0.0425) / Q0 - 1) * 100, shown: 4.7, tol: 0.05 },
    { what: 'straight change %', value: (straight(0.0425) / SC.straightPrice - 1) * 100, shown: 7.85 },
    { what: 'straight change 0dp', value: (straight(0.0425) / SC.straightPrice - 1) * 100, shown: 8, tol: 0.5 },
    { what: 'eff duration 1dp at issue', value: N.effDuration, shown: 6.9, tol: 0.05 },
    { what: '±25bp eff duration', value: effS.dur, shown: 6.99 },
    { what: '±25bp eff convexity', value: effS.conv, shown: -210, tol: 0.5 },
    { what: '±100bp eff duration', value: effL.dur, shown: 6.79 },
    { what: '±100bp eff convexity', value: effL.conv, shown: -44, tol: 0.5 },
    { what: '±10bp eff duration = straight', value: effT.dur, shown: 7.34 },
    { what: '±10bp eff convexity = straight', value: effT.conv, shown: 67, tol: 0.5 },
    { what: 'straight convexity 0dp', value: N.straight.convexity, shown: 67, tol: 0.5 },
    { what: 'eff convexity 0dp', value: N.effConvexity, shown: -122, tol: 0.5 },
    // convexity correction
    { what: 'gov10 +1 yield %', value: (g10.ytm + 0.01) * 100, shown: 5.82 },
    { what: 'gov10 up price', value: up, shown: 97.60 },
    { what: 'gov10 up %', value: (up / g10.price - 1) * 100, shown: -7.29 },
    { what: 'duration only %', value: -g10.modified, shown: -7.64 },
    { what: 'convexity term %', value: 0.5 * 73.968 * 1e-4 * 100, shown: 0.37 },
    { what: 'with convexity %', value: withConv * 100, shown: -7.27 },
    { what: 'gov10 down %', value: (down / g10.price - 1) * 100, shown: 8.03 },
    { what: 'duration only dn %', value: g10.modified, shown: 7.64 },
    { what: 'with convexity dn %', value: withConvDn * 100, shown: 8.01 },
    { what: 'price duration only', value: g10.price * (1 - g10.modified / 100), shown: 97.22 },
    { what: 'price with convexity', value: g10.price * (1 + withConv), shown: 97.61 },
    // curve duration
    { what: 'gov10 curve duration', value: D.krd10.total, shown: 7.619, tol: 0.0005 },
    { what: 'gov10 curve duration 3dp', value: g10.curve.duration, shown: 7.619, tol: 0.0005 },
    // KRDs
    { what: 'KRD 1', value: K10[0].duration, shown: 0.048, tol: 0.0005 },
    { what: 'KRD 2', value: K10[1].duration, shown: 0.092, tol: 0.0005 },
    { what: 'KRD 3', value: K10[2].duration, shown: 0.217, tol: 0.0005 },
    { what: 'KRD 5', value: K10[3].duration, shown: 0.399, tol: 0.0005 },
    { what: 'KRD 7', value: K10[4].duration, shown: 0.649, tol: 0.0005 },
    { what: 'KRD 10', value: K10[5].duration, shown: 6.214, tol: 0.0005 },
    { what: 'strip KRD 7', value: Ks[4].duration, shown: 6.687, tol: 0.0005 },
    { what: 'strip KRD others', value: Ks.filter((k) => k.key !== 7).reduce((s, k) => s + Math.abs(k.duration), 0), shown: 0, tol: 0.0005 },
    { what: 'strip KRD total', value: 7 / (1 + SPOTS[6]), shown: 6.687, tol: 0.0005 },
    { what: 'steep key 1', value: (-0.0025) * 100, shown: -0.25, tol: 0.0005 },
    { what: 'steep key 2', value: steep(2) * 100, shown: -0.167, tol: 0.0005 },
    { what: 'steep key 3', value: steep(3) * 100, shown: -0.083, tol: 0.0005 },
    { what: 'steep key 5', value: steep(5) * 100, shown: 0.083, tol: 0.0005 },
    { what: 'steep key 7', value: steep(7) * 100, shown: 0.25, tol: 0.0005 },
    { what: 'steep key 10', value: steep(10) * 100, shown: 0.5, tol: 0.0005 },
    { what: 'steep estimate %', value: steepEst * 100, shown: -3.26 },
    { what: 'steep exact %', value: steepExact * 100, shown: -3.18 },
    { what: 'strip flattener %', value: stripFlat * 100, shown: 0 },
    { what: 'gov2 conv ×14 ≈ gov10', value: g10.convexity / g2.convexity, shown: 13.6, tol: 0.5 },
    // endowment
    { what: 'gov2 curve duration', value: g2.curve.duration, shown: 1.892, tol: 0.0005 },
    { what: 'strip curve duration', value: s7.curve.duration, shown: 6.687, tol: 0.0005 },
    { what: 'portfolio duration', value: 0.4 * g2.curve.duration + 0.4 * g10.curve.duration + 0.2 * s7.curve.duration, shown: 5.142, tol: 0.0005 },
    { what: 'portfolio duration 2dp', value: pDur, shown: 5.14 },
    { what: 'portfolio DV01', value: 1e7 * pDur * 1e-4, shown: 5142, tol: 0.5 },
    { what: 'parallel duration estimate', value: 1e7 * pDur * 0.01, shown: 514189, tol: 0.5 },
    { what: 'parallel exact', value: scen('parallelUp'), shown: -493953, tol: 0.5 },
    { what: 'pKRD 1', value: pKrd[0], shown: 0.031, tol: 0.0005 },
    { what: 'pKRD 2', value: pKrd[1], shown: 0.782, tol: 0.0005 },
    { what: 'pKRD 3', value: pKrd[2], shown: 0.087, tol: 0.0005 },
    { what: 'pKRD 5', value: pKrd[3], shown: 0.160, tol: 0.0005 },
    { what: 'pKRD 7', value: pKrd[4], shown: 1.597, tol: 0.0005 },
    { what: 'pKRD 10', value: pKrd[5], shown: 2.485, tol: 0.0005 },
    { what: 'pKRD sum', value: pKrd.reduce((a, b) => a + b, 0), shown: 5.142, tol: 0.0005 },
    { what: 'long-end share of risk', value: (pKrd[4] + pKrd[5]) / pDur, shown: 0.79, tol: 0.05 },
    { what: 'steep KRD estimate', value: krdEst('steepener'), shown: -150994, tol: 0.5 },
    { what: 'steep exact', value: scen('steepener'), shown: -147412, tol: 0.5 },
    { what: 'flat KRD estimate', value: krdEst('flattener'), shown: 22447, tol: 0.5 },
    { what: 'flat exact', value: scen('flattener'), shown: 23481, tol: 0.5 },
    // application
    { what: 'insurer notes', value: 10, shown: 10 },
  ],
};
