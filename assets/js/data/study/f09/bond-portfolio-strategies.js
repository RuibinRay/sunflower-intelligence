// bond-portfolio-strategies.js — F09 · Bond portfolio strategies. Content only; exercises in bond-portfolio-strategies.ex.js.
// Figures from case.js: CURVE (par yields), SPOTS, SCENARIOS, LATER, FORWARDS, BOND and DERIVED.ride (a year's return on
// each government bond if the curve is unchanged or moves to LATER). The ladder, barbell and bullet are lesson-only
// portfolios of the government's par bonds (fictional): $1 million each, the barbell and bullet matched to the ladder's
// duration.
import { CURVE, SPOTS, SCENARIOS, LATER, FORWARDS, BOND, DERIVED as D } from './case.js?v=51';
import * as FI from '../../../core/fixedincome.js?v=51';

const f = (x, d = 2) => x.toFixed(d).replace('-', '−');
const pc = (x, d = 2) => (x * 100).toFixed(d).replace('-', '−');
const usd = (x, d = 0) => `${x < 0 ? '−' : ''}$${Math.abs(x).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d })}`;
const sgn = (x) => `${x >= 0 ? '+' : '−'}$${Math.abs(Math.round(x)).toLocaleString('en-US')}`;

// par bonds of 1–10 years, priced at 100 on the spot curve
const par = (n) => FI.flowsTo({ couponRate: CURVE.par[n - 1], freq: 1, years: n });
const M = Array.from({ length: 10 }, (_, i) => FI.curveMeasures(par(i + 1), SPOTS));
const V = 1e6;
const stats = (h) => ({ dur: h.reduce((s, [n, v]) => s + v * M[n - 1].duration, 0) / V, conv: h.reduce((s, [n, v]) => s + v * M[n - 1].convexity, 0) / V, yld: h.reduce((s, [n, v]) => s + v * CURVE.par[n - 1], 0) / V });
const ladder = Array.from({ length: 10 }, (_, i) => [i + 1, V / 10]);
const LS = stats(ladder);
const w10 = (LS.dur - M[0].duration) / (M[9].duration - M[0].duration);
const barbell = [[1, V * (1 - w10)], [10, V * w10]];
const w6 = (LS.dur - M[4].duration) / (M[5].duration - M[4].duration);
const bullet = [[5, V * (1 - w6)], [6, V * w6]];
const BS = stats(barbell), US = stats(bullet);
const chg = (h, sp) => h.reduce((s, [n, v]) => s + v * FI.priceFromSpots(par(n), sp) / 100, 0) - V;
const KEYS = ['parallelUp', 'parallelDown', 'steepener', 'flattener'];
const OUT = KEYS.map((k) => ({ k, name: SCENARIOS[k].name, L: chg(ladder, SCENARIOS[k].spots), B: chg(barbell, SCENARIOS[k].spots), U: chg(bullet, SCENARIOS[k].spots) }));
const O = Object.fromEntries(OUT.map((r) => [r.k, r]));
const big = [0.02, -0.02].map((s) => { const sp = FI.shiftCurve(SPOTS, s); return { s, L: chg(ladder, sp), B: chg(barbell, sp), U: chg(bullet, sp) }; });

// riding the curve
const RIDE = ['gov2', 'gov3', 'gov5', 'gov10', 'strip7'].map((id) => ({ id, name: BOND[id].name, ...D.ride[id] }));
const R = Object.fromEntries(RIDE.map((r) => [r.id, r]));
const roll = (flows) => flows.filter((x) => x.t > 1).map((x) => ({ t: x.t - 1, cf: x.cf }));
const g10 = BOND.gov10, rest10 = roll(g10.flows);
const pU = FI.priceFromSpots(rest10, SPOTS), pL = FI.priceFromSpots(rest10, LATER.spots);
const incomeR = g10.flows[0].cf / g10.price, rollR = pU / g10.price - 1, rateR = (pL - pU) / g10.price;
const s7 = BOND.strip7, s7U = 100 * FI.dfAt(SPOTS, 6), s7L = 100 * FI.dfAt(LATER.spots, 6);
const beRise10 = FI.solve((s) => (g10.flows[0].cf + FI.priceFromSpots(rest10, FI.shiftCurve(SPOTS, s))) / g10.price - 1 - SPOTS[0], 0, 0.05);
const laterChg = LATER.par.map((x, i) => (x - CURVE.par[i]) * 1e4);

export default {
  slug: 'bond-portfolio-strategies',
  title: 'Bond portfolio strategies',
  blurb: 'How bond portfolios are run: track an index, or build a ladder, a barbell or a bullet and see how each fares when the curve moves in parallel or twists; ride a sloping curve for extra return and measure the risk; break a year’s return into income, roll-down and rate change; and the active bets managers make on duration, curve and credit.',
  status: 'reviewed',
  objectives: [
    'Compare passive (index-tracking) and active bond management, and explain where an index fund’s tracking error comes from.',
    'Build a ladder, a barbell and a bullet with the same duration, and calculate how each responds to parallel and non-parallel moves in the curve.',
    'Calculate the one-year return from riding the yield curve, explain why it equals the forward rate for a zero-coupon bond when the curve does not move, and identify its risk.',
    'Calculate the income, roll-down and rate-change parts of a bond’s return over a horizon.',
    'Explain the main active strategies (duration, curve, credit and sector) and the costs that limit them.',
  ],
  prerequisites: [
    { lesson: 'f09/duration-and-convexity', why: 'Duration, convexity and key-rate durations.' },
    { lesson: 'f09/spot-and-forward-rates', why: 'Forward rates and pricing on the spot curve.' },
    { lesson: 'f06/funds-and-indexing', why: 'Index funds, tracking difference and tracking error.' },
  ],
  case: 'lantern',
  concept: [
    { case: `Coastline Bank’s wealth desk (fictional) runs bond portfolios for its clients. On 2 January 2029 its investment committee asks three questions about a new $1 million government-bond portfolio: should it simply track an index, how should its maturities be spread if not, and is it worth buying longer bonds because the curve slopes upward? This lesson answers each with the course’s government curve, which runs from ${pc(CURVE.par[0])}% at 1 year to ${pc(CURVE.par[9])}% at 10 years. All portfolios and outcomes are fictional, and every bond is priced on the same spot curve as in the earlier lessons of this module.` },
    { h: 'Passive or active' },
    { p: 'A passive manager tracks a bond index: an <g>index fund</g> aims to earn the index’s return, less its costs. A broad bond index can hold thousands of bonds, many of which trade rarely, so bond index funds commonly hold a sample chosen to match the index’s duration, key-rate exposures, sectors and credit quality rather than every bond. The gaps between the fund and the index, from sampling, trading costs, cash and fees, show up as <g>tracking error</g>. An active manager tries to beat the index by departing from it: holding a longer or shorter duration, a different curve shape, or more or less credit.' },
    { callout: 'standards', title: 'A real index fund (iShares, checked December 2026)', html: 'The iShares Core U.S. Aggregate Bond ETF states that it seeks to track an index of US investment-grade bonds, and names its benchmark as the Bloomberg US Aggregate Bond Index. On 17 December 2026 its fact page listed 13,486 holdings and an effective duration of 5.67 years. A fund like this gives a passive investor the index’s duration and its exposure to rates, which is the investor’s main risk.' },
    { p: 'Passive management has a catch for an investor with a dated goal: the investor gets whatever duration the index happens to have, and that drifts as issuers borrow longer or shorter. An index fund suits an investor who wants broad bond exposure at low cost; an investor who must meet a payment on a date is better served by the dedication or immunisation of the previous lesson.' },
    { h: 'Shaping the maturities' },
    { p: 'A manager who chooses individual bonds must decide how to spread them across maturities. Three shapes recur:' },
    { list: [
      '<b><g>Bond ladder</g></b>: equal amounts maturing every year. As each rung matures, the cash is reinvested at the long end, so the ladder needs little management and spreads reinvestment across time.',
      '<b><g>Barbell portfolio</g></b>: money at the two ends of the curve, short and long, and nothing in the middle.',
      '<b><g>Bullet portfolio</g></b>: money concentrated around one maturity.',
    ] },
    { p: 'The three can be built with the same duration, so a small parallel move in rates affects them alike. They differ in convexity and in how they respond when the curve changes shape.' },
  ],
  theory: [
    { h: 'Three portfolios with one duration' },
    { p: `Build each from the government’s par bonds (priced at 100 on the curve). The ladder holds $100,000 of each maturity from 1 to 10 years; its duration is ${f(LS.dur, 3)}. The barbell matches that with the 1-year bond (duration ${f(M[0].duration, 3)}) and the 10-year (${f(M[9].duration, 3)}): (${f(LS.dur, 3)} − ${f(M[0].duration, 3)}) ÷ (${f(M[9].duration, 3)} − ${f(M[0].duration, 3)}) = ${pc(w10, 1)}% in the 10-year. The bullet matches it with the 5-year (${f(M[4].duration, 3)}) and 6-year (${f(M[5].duration, 3)}) bonds, ${pc(w6, 1)}% in the 6-year.` },
    { table: {
      caption: 'Three $1 million government-bond portfolios on 2 January 2029 (fictional)',
      head: ['', 'Ladder', 'Barbell', 'Bullet'],
      rows: [
        ['Holdings', '$100,000 in each of 1–10 years', `${usd(barbell[0][1])} 1-year, ${usd(barbell[1][1])} 10-year`, `${usd(bullet[0][1])} 5-year, ${usd(bullet[1][1])} 6-year`],
        ['Duration', f(LS.dur, 3), f(BS.dur, 3), f(US.dur, 3)],
        ['Convexity', f(LS.conv, 1), f(BS.conv, 1), f(US.conv, 1)],
        ['Average yield (value-weighted)', `${pc(LS.yld, 3)}%`, `${pc(BS.yld, 3)}%`, `${pc(US.yld, 3)}%`],
      ],
      align: ['l', 'r', 'r', 'r'],
    } },
    { p: `The ladder runs itself. Each January $100,000 matures and is reinvested in a new 10-year bond, at ${pc(CURVE.par[9])}% if the curve is unchanged, so the ladder keeps the same shape and duration and the rates at which it reinvests are averaged over the years. It needs no view on rates, which is why it is popular with individuals and charities. The barbell and the bullet need rebalancing to keep their duration as their bonds age.` },
    { p: 'The barbell has the most convexity, because its cash flows are spread furthest from its duration; the bullet the least. On this upward-sloping, concave curve the barbell also yields least: convexity is not free, and the market charges for it in yield.' },
    { table: {
      caption: 'Change in value after an immediate move in the curve (fictional)',
      head: ['Curve', 'Ladder', 'Barbell', 'Bullet'],
      rows: [...OUT.map((r) => [r.name, sgn(r.L), sgn(r.B), sgn(r.U)]), ...big.map((r) => [`Parallel ${r.s > 0 ? 'rise' : 'fall'} of 2 points`, sgn(r.L), sgn(r.B), sgn(r.U)])],
      align: ['l', 'r', 'r', 'r'],
    } },
    { p: `For parallel moves the three are close, and the barbell’s convexity puts it slightly ahead either way: it loses ${usd(-O.parallelUp.B)} against the bullet’s ${usd(-O.parallelUp.U)} for a one-point rise, and gains ${usd(big[1].B)} against ${usd(big[1].U)} for a two-point fall. Twists matter far more. The <g>steepener</g> raises the long end, where the barbell holds most of its risk, so the barbell loses ${usd(-O.steepener.B)} while the bullet, sitting in the middle where rates barely move, loses ${usd(-O.steepener.U)}. The flattener reverses it: the barbell gains ${usd(O.flattener.B)} and the bullet loses ${usd(-O.flattener.U)}. Choosing a shape is a bet on the curve, whether or not the manager means it as one.` },
    { h: 'Riding the yield curve' },
    { p: `When the curve slopes upward, a manager with a one-year horizon can buy a longer bond and sell it after a year. If the curve has not moved, the bond is then valued at a lower yield (it has “rolled down” the curve) and its price has risen relative to where it would otherwise be. That strategy is <g>riding the yield curve</g>. The table compares a year’s <g>total return</g> on each government bond with ${pc(SPOTS[0])}% from a 1-year bond held to maturity.` },
    { table: {
      caption: 'A year’s total return, bought 2 January 2029 and sold 2 January 2030 (fictional)',
      head: ['Bond', 'Curve unchanged', `Curve moves to the later curve`],
      rows: RIDE.map((r) => [r.name, `${pc(r.unchanged)}%`, `${pc(r.later)}%`]),
      align: ['l', 'r', 'r'],
      note: `The 1-year bond returns ${pc(SPOTS[0])}% in both cases. The later curve is a bear flattener: par yields rise by ${f(laterChg[0], 0)} basis points at 1 year down to ${f(laterChg[9], 0)} at 10 years.`,
    } },
    { p: `With the curve unchanged, every longer bond beats the 1-year bond, and the 7-year strip earns ${pc(R.strip7.unchanged, 3)}%: exactly the one-year forward rate from year 6 to year 7, ${pc(FORWARDS[6], 3)}%. That is no coincidence. A zero-coupon bond bought at the 7-year spot rate and sold at the 6-year spot rate earns (1 + z₇)⁷ ÷ (1 + z₆)⁶ − 1, which is the definition of the forward rate. Riding the curve beats the short bond only if rates turn out lower than the forward rates implied. If the curve moves to the later one, every ride falls below ${pc(SPOTS[0])}%: the 7-year strip earns only ${pc(R.strip7.later)}%. For the 10-year bond the extra return is used up by a parallel rise of just ${f(beRise10 * 100, 2)} points over the year.` },
    { p: 'The term-structure-theories lesson explains why riding is not a free lunch. If forward rates were simply the market’s expectation of future rates (the <g>pure expectations theory</g>), riding would earn no more than the short bond on average: the expected rise in rates would cancel the roll-down. If forward rates include a <g>term premium</g> (the <g>liquidity preference theory</g>), riding earns that premium on average, in exchange for the risk that rates rise more than expected in a particular year. Either way, the extra return in the unchanged-curve column is a reward for risk, not a sure gain.' },
    { h: 'Where a year’s return comes from' },
    { p: `A bond’s return over a horizon splits into three parts. For the 10-year bond bought at ${f(g10.price, 2)}: <b>income</b>, the $${f(g10.flows[0].cf, 2)} coupon, is ${pc(incomeR)}%; <b>roll-down</b>, the change in price from ageing a year on an unchanged curve (to ${f(pU, 2)}), is ${pc(rollR)}%; and the <b>rate change</b>, the further change from the curve moving to the later curve (to ${f(pL, 2)}), is ${pc(rateR)}%. Together: ${pc(incomeR + rollR + rateR)}%. The roll-down is slightly negative because the bond is priced above par and its premium shrinks as it ages; for the strip, which has no coupon, the whole unchanged-curve return is roll-down: ${f(s7.price, 2)} rises to ${f(s7U, 2)}. A manager who expects the curve to stay put earns income plus roll-down; the third part is the bet. This decomposition is how fund managers explain their returns, and the yield-measures lesson’s <g>realised yield</g> applies the same idea, with reinvested coupons, to any holding period.` },
    { h: 'Active strategies' },
    { list: [
      '<b>Duration</b>: lengthen duration relative to the index if rates are expected to fall, shorten it if they are expected to rise. The gain or loss relative to the index is roughly the duration difference × the change in rates.',
      '<b>Curve</b>: position for a steepening or a flattening, for example with a barbell against a bullet of the same duration. A <g>butterfly trade</g> buys the body of the curve and sells the wings (or the reverse) with matched duration, a pure bet on the curve’s shape.',
      '<b>Riding and carry</b>: hold longer bonds on a steep curve to earn income and roll-down, accepting the risk of a rise in rates.',
      '<b>Credit and sector</b>: hold more corporate or securitised bonds than the index to earn their spread, or switch between sectors and issuers as spreads widen and narrow; the module on credit covers the risks.',
    ] },
    { p: `A duration bet in numbers: a manager benchmarked to the ladder (duration ${f(LS.dur, 2)}) who expects rates to fall lengthens the portfolio to a duration of 5.50. If yields then fall 0.50 points in parallel, the portfolio beats the ladder by about (5.50 − ${f(LS.dur, 2)}) × 0.50 = ${f((5.5 - LS.dur) * 0.5, 2)} percentage points, roughly ${usd((5.5 - LS.dur) * 0.005 * V)} on $1 million; if yields rise 0.50 points instead, it falls behind by the same amount.` },
    { p: 'Every active position costs money to trade, and bonds are mostly traded through dealers, so bid–ask spreads on less liquid bonds can be wide. The extra return from an active strategy has to beat those costs and the fees, as F06 showed for funds in general.' },
  ],
  formulas: [
    { id: 'ps-barbell', name: 'Matching a portfolio’s duration with two bonds',
      tex: String.raw`w_L = \frac{D^{*} - D_S}{D_L - D_S} \qquad w_S = 1 - w_L`,
      where: [[String.raw`D^{*}`, 'Target duration (for example a ladder’s or an index’s)', 'years'], [String.raw`D_S, D_L`, 'Durations of the shorter and longer bond', 'years'], [String.raw`w_S, w_L`, 'Shares of the portfolio in each', '']] },
    { id: 'ps-ride', name: 'Riding a zero-coupon bond on an unchanged curve',
      tex: String.raw`1 + r = \frac{(1 + z_n)^{n}}{(1 + z_{n-1})^{n-1}} = 1 + f_{n-1,n}`,
      where: [[String.raw`r`, 'One-year return', ''], [String.raw`z_n`, 'Spot rate for n years', ''], [String.raw`f_{n-1,n}`, 'One-year forward rate from year n − 1 to year n', ''], [String.raw`n`, 'Years to maturity when bought', 'years']],
      assumptions: 'The curve is the same a year later; the return beats the 1-year rate exactly when the forward rate does.' },
    { id: 'ps-horizon', name: 'Horizon return decomposition (one year)',
      tex: String.raw`r = \underbrace{\frac{C}{P_0}}_{\text{income}} + \underbrace{\frac{P_1^{\text{same}} - P_0}{P_0}}_{\text{roll-down}} + \underbrace{\frac{P_1 - P_1^{\text{same}}}{P_0}}_{\text{rate change}}`,
      where: [[String.raw`r`, 'Total return over the year', ''], [String.raw`C`, 'Coupon received', '$'], [String.raw`P_0`, 'Price at the start', '$'], [String.raw`P_1^{\text{same}}`, 'Price a year later if the curve has not moved', '$'], [String.raw`P_1`, 'Price a year later on the actual curve', '$']] },
    { id: 'ps-duration-bet', name: 'Return relative to the index from a duration bet',
      tex: String.raw`r_p - r_b \approx -(D_p - D_b)\,\Delta y`,
      where: [[String.raw`r_p, r_b`, 'Returns of the portfolio and the index', ''], [String.raw`D_p, D_b`, 'Their durations', 'years'], [String.raw`\Delta y`, 'Parallel change in yields, as a decimal', '']],
      assumptions: 'A parallel move; ignores convexity, and differences in income and roll-down.' },
  ],
  examples: [
    { level: 'simple', title: 'A barbell to match the ladder', fictional: true,
      setup: `The ladder of par government bonds has a duration of ${f(LS.dur, 3)}. Build a barbell from the 1-year bond (duration ${f(M[0].duration, 4)}, convexity ${f(M[0].convexity, 2)}) and the 10-year (duration ${f(M[9].duration, 4)}, convexity ${f(M[9].convexity, 2)}) with the same duration, for $1 million, and find its convexity.`,
      steps: [
        `Weight in the 10-year: (${f(LS.dur, 4)} − ${f(M[0].duration, 4)}) ÷ (${f(M[9].duration, 4)} − ${f(M[0].duration, 4)}) = ${f(w10, 4)}.`,
        `Holdings: ${usd(barbell[1][1])} in the 10-year and ${usd(barbell[0][1])} in the 1-year.`,
        `Convexity: ${f(1 - w10, 4)} × ${f(M[0].convexity, 2)} + ${f(w10, 4)} × ${f(M[9].convexity, 2)} = ${f(BS.conv, 1)}, against the ladder’s ${f(LS.conv, 1)}.`,
      ],
      answer: `${usd(barbell[1][1])} in the 10-year bond and ${usd(barbell[0][1])} in the 1-year; convexity ${f(BS.conv, 1)}.`,
      interpretation: `Same duration, more convexity, but about ${f((LS.yld - BS.yld) * 1e4, 1)} basis points less average yield than the ladder.` },
    { level: 'challenging', title: 'Which shape for which curve move', fictional: true,
      setup: 'The committee wants to know how the ladder, barbell and bullet, all with the same duration, would fare in the case’s steepener (1-year rate down 0.25 points, 10-year up 0.50) and flattener (1-year up 0.50, 10-year down 0.25).',
      steps: [
        `Reprice every bond on each moved spot curve and add up. Steepener: ladder ${sgn(O.steepener.L)}, barbell ${sgn(O.steepener.B)}, bullet ${sgn(O.steepener.U)}.`,
        `Flattener: ladder ${sgn(O.flattener.L)}, barbell ${sgn(O.flattener.B)}, bullet ${sgn(O.flattener.U)}.`,
        `Why: ${pc(w10, 0)}% of the barbell sits in the 10-year bond, whose rate moves most; the bullet sits at 5–6 years, near the middle where the twists move rates least; the ladder is in between.`,
      ],
      answer: `The bullet does best in the steepener (loss ${usd(-O.steepener.U)}), the barbell best in the flattener (gain ${usd(O.flattener.B)}).`,
      interpretation: 'Duration alone says the three are equally risky. The curve’s shape decides which wins, which is why curve strategies use barbells and bullets as their tools.' },
    { level: 'applied', title: 'Should the wealth desk ride the curve?', fictional: true,
      setup: `A client with a one-year horizon could hold the 1-year government bond (${pc(SPOTS[0])}%) or buy the 10-year 5.50% bond at ${f(g10.price, 2)} and sell it in a year. What return does each give if the curve stays put, and if it moves to the later curve?`,
      steps: [
        `Unchanged curve: coupon $${f(g10.flows[0].cf, 2)} (${pc(incomeR)}%), price after a year ${f(pU, 2)} (roll-down ${pc(rollR)}%): total ${pc(R.gov10.unchanged)}%.`,
        `Later curve: price after a year ${f(pL, 2)}, a further ${pc(rateR)}%: total ${pc(R.gov10.later)}%.`,
        `Break-even: a parallel rise of ${f(beRise10 * 100, 2)} points during the year would bring the ride down to ${pc(SPOTS[0])}%.`,
      ],
      answer: `Riding earns ${pc(R.gov10.unchanged)}% if the curve stays put, ${pc(R.gov10.unchanged - SPOTS[0])} points more than the 1-year bond, but ${pc(R.gov10.later)}% if it moves to the later curve.`,
      interpretation: 'Riding the curve is a bet that rates will rise by less than the forward rates imply. For a client whose money is needed in a year, the 1-year bond is the safe choice; the ride suits only a client who can accept a lower return.' },
  ],
  demo: [
    { widget: 'ps-shapes', intro: 'Move the 1-year and 10-year spot rates (straight-line in between) and compare the ladder, barbell and bullet. Equal changes give a parallel shift; try a steepener and a flattener.' },
    { widget: 'ps-ride', intro: 'Choose how far the curve moves, over the year, towards the later curve, and compare a year’s return on each government bond with the 1-year bond’s 4.00%.' },
  ],
  mistakes: [
    { title: 'Thinking equal duration means equal risk', html: `The ladder, barbell and bullet all have a duration of ${f(LS.dur, 2)}, yet in the steepener their losses range from ${usd(-O.steepener.U)} to ${usd(-O.steepener.B)}. Duration measures parallel risk only.` },
    { title: 'Treating convexity as free', html: `The barbell’s extra convexity comes with a lower average yield (${pc(BS.yld)}% against ${pc(US.yld)}% for the bullet). It pays off only if rates move a lot, or the curve flattens.` },
    { title: 'Counting roll-down as a sure thing', html: 'Roll-down is earned only if the curve does not rise. On a zero-coupon bond, riding the curve beats the short rate exactly when rates end up lower than the forward rates implied; the forward rate is not a forecast that will come true.' },
    { title: 'Comparing average yields as if they were returns', html: 'A portfolio’s value-weighted yield is only a rough guide to its return: the return depends on reinvestment, roll-down and changes in rates over the horizon.' },
    { title: 'Ignoring trading costs', html: 'Active bond strategies trade more than a ladder or an index fund, and bond trading costs can be high for less liquid issues. A strategy’s expected extra return has to cover them.' },
  ],
  application: [
    { p: 'The CFA Institute’s curriculum on yield-curve strategies sets out the same toolkit: with an upward-sloping curve expected to stay put, extend duration, roll down the curve or borrow short to hold longer bonds (a carry trade); for an expected change in slope, steepener or flattener positions; and for a change in curvature, butterfly trades that set a bullet against a barbell, which has more convexity for the same duration. Managers usually express these views relative to an index, so that the bet is the difference in duration, curve exposure or credit, not the whole portfolio.' },
    { p: `Credit strategies trade yield for default risk. The case’s ${BOND.westmere.name}, rated A, yields ${pc(D.bonds.westmere.ytm)}%, ${f(D.bonds.westmere.spread * 1e4, 0)} basis points above the 8-year government par yield; the ${BOND.kestrel.name}, rated B, yields ${pc(D.bonds.kestrel.ytm)}%, ${f(D.bonds.kestrel.spread * 1e4, 0)} basis points above the 5-year. A manager who holds more of such bonds than the index earns those spreads only if defaults and widening spreads cost less than the spread; the credit lessons that follow measure both.` },
    { p: 'For individuals, a ladder of bonds or certificates of deposit is the common do-it-yourself strategy: it needs little monitoring, provides cash every year, and averages out the rates at which money is reinvested. A bond index fund is the common passive alternative; its duration, shown on its fact sheet, tells the investor how much it will move with rates.' },
    { case: `The wealth desk’s recommendation: for clients who simply want bond exposure, an index fund or a ladder; for clients with a dated need, the immunisation or dedication of the previous lessons; and no ride down the curve for money needed within a year. With the curve as steep as it is, the committee may lengthen duration modestly for long-term clients, knowing that a rise in rates of about ${f(beRise10 * 100, 2)} points in a year would wipe out the 10-year bond’s advantage.` },
  ],
  summary: [
    'Passive bond management tracks an index, usually by sampling; its tracking error comes from sampling, costs, cash and fees.',
    'A ladder, a barbell and a bullet can share a duration; the barbell has the most convexity and, on a concave curve, the lowest yield.',
    `Shapes win in different curve moves: in the case’s steepener the bullet lost ${usd(-O.steepener.U)} and the barbell ${usd(-O.steepener.B)}; in the flattener the barbell gained.`,
    'Riding the curve earns income plus roll-down if the curve does not move; for a zero-coupon bond that return is the forward rate, so it beats the short rate only if rates end below the forwards.',
    'A year’s return = income + roll-down + the effect of the change in rates.',
    'Active strategies bet on duration, curve shape, credit and sectors; each must beat its trading costs and fees.',
  ],
  glossary: [
    { term: 'Bond ladder', def: 'A bond portfolio with roughly equal amounts maturing at regular intervals, such as every year for ten years; each maturing rung is reinvested at the longest maturity.' },
    { term: 'Barbell portfolio', def: 'A bond portfolio concentrated at short and long maturities, with little in between; it has more convexity than a bullet portfolio of the same duration.' },
    { term: 'Bullet portfolio', def: 'A bond portfolio concentrated around a single maturity.' },
    { term: 'Riding the yield curve', def: 'Buying bonds longer than the investment horizon on an upward-sloping curve and selling them at the horizon, to earn the price rise as they roll down the curve; it beats holding a bond that matures at the horizon only if rates rise by less than the forward rates imply.' },
    { term: 'Roll-down return', def: 'The part of a bond’s return over a period that comes from its ageing on an unchanged yield curve: the change in its price, valued at the yield for its shorter remaining maturity.' },
    { term: 'Butterfly trade', def: 'A position that buys bonds in the middle of the yield curve and sells bonds at both ends (or the reverse), with matched duration, to profit from a change in the curve’s curvature.' },
  ],
  references: [
    { text: 'CFA Institute (2026). “Yield Curve Strategies”. CFA Program Level III refresher reading.', url: 'https://www.cfainstitute.org/insights/professional-learning/refresher-readings/2026/yield-curve-strategies', checked: '2026-12-18' },
    { text: 'BlackRock. “iShares Core U.S. Aggregate Bond ETF (AGG)”. Fund page.', url: 'https://www.ishares.com/us/products/239458/ishares-core-total-us-bond-market-etf', checked: '2026-12-18' },
  ],
  checks: [
    { what: '1y par %', value: CURVE.par[0] * 100, shown: 4.00 },
    { what: '10y par %', value: CURVE.par[9] * 100, shown: 4.83 },
    { what: 'ladder duration', value: M.reduce((s, m) => s + m.duration, 0) / 10, shown: 4.604, tol: 0.0005 },
    { what: 'ladder duration 2dp', value: LS.dur, shown: 4.60 },
    { what: '1y duration', value: 1 / 1.04, shown: 0.9615, tol: 0.00005 },
    { what: '10y duration', value: M[9].duration, shown: 7.7641, tol: 0.00005 },
    { what: '5y duration', value: M[4].duration, shown: 4.390, tol: 0.0005 },
    { what: '6y duration', value: M[5].duration, shown: 5.142, tol: 0.0005 },
    { what: 'w10', value: (LS.dur - 1 / 1.04) / (M[9].duration - 1 / 1.04), shown: 0.5354, tol: 0.00005 },
    { what: 'w10 %', value: w10 * 100, shown: 53.5, tol: 0.05 },
    { what: 'w10 0dp', value: w10 * 100, shown: 54, tol: 0.5 },
    { what: 'w6 %', value: (LS.dur - M[4].duration) / (M[5].duration - M[4].duration) * 100, shown: 28.4, tol: 0.05 },
    { what: 'barbell 1y', value: V * (1 - w10), shown: 464550, tol: 0.5 },
    { what: 'barbell 10y', value: V * w10, shown: 535450, tol: 0.5 },
    { what: 'bullet 5y', value: V * (1 - w6), shown: 715938, tol: 0.5 },
    { what: 'bullet 6y', value: V * w6, shown: 284062, tol: 0.5 },
    { what: 'barbell duration', value: BS.dur, shown: 4.604, tol: 0.0005 },
    { what: 'bullet duration', value: US.dur, shown: 4.604, tol: 0.0005 },
    { what: 'ladder convexity', value: LS.conv, shown: 32.7, tol: 0.05 },
    { what: 'barbell convexity', value: (1 - w10) * M[0].convexity + w10 * M[9].convexity, shown: 41.3, tol: 0.05 },
    { what: 'bullet convexity', value: US.conv, shown: 26.9, tol: 0.05 },
    { what: '1y convexity', value: 2 / 1.04 ** 2, shown: 1.85 },
    { what: '10y convexity', value: M[9].convexity, shown: 75.60 },
    { what: 'ladder yield %', value: CURVE.par.reduce((a, b) => a + b, 0) / 10 * 100, shown: 4.483, tol: 0.0005 },
    { what: 'barbell yield %', value: ((1 - w10) * 0.04 + w10 * 0.0483) * 100, shown: 4.444, tol: 0.0005 },
    { what: 'bullet yield %', value: US.yld * 100, shown: 4.506, tol: 0.0005 },
    { what: 'barbell yield 2dp', value: BS.yld * 100, shown: 4.44 },
    { what: 'bullet yield 2dp', value: US.yld * 100, shown: 4.51 },
    { what: 'yield gap bp', value: (LS.yld - BS.yld) * 1e4, shown: 3.9, tol: 0.05 },
    { what: 'up L', value: O.parallelUp.L, shown: -44450, tol: 0.5 },
    { what: 'up B', value: O.parallelUp.B, shown: -44045, tol: 0.5 },
    { what: 'up U', value: O.parallelUp.U, shown: -44724, tol: 0.5 },
    { what: 'down L', value: O.parallelDown.L, shown: 47727, tol: 0.5 },
    { what: 'down B', value: O.parallelDown.B, shown: 48183, tol: 0.5 },
    { what: 'down U', value: O.parallelDown.U, shown: 47418, tol: 0.5 },
    { what: 'steep L', value: O.steepener.L, shown: -9204, tol: 0.5 },
    { what: 'steep B', value: O.steepener.B, shown: -16480, tol: 0.5 },
    { what: 'steep U', value: O.steepener.U, shown: -4252, tol: 0.5 },
    { what: 'flat L', value: O.flattener.L, shown: -2067, tol: 0.5 },
    { what: 'flat B', value: O.flattener.B, shown: 5551, tol: 0.5 },
    { what: 'flat U', value: O.flattener.U, shown: -7205, tol: 0.5 },
    { what: '+2 L', value: big[0].L, shown: -85899, tol: 0.5 },
    { what: '+2 B', value: big[0].B, shown: -84375, tol: 0.5 },
    { what: '+2 U', value: big[0].U, shown: -86932, tol: 0.5 },
    { what: '−2 L', value: big[1].L, shown: 99038, tol: 0.5 },
    { what: '−2 B', value: big[1].B, shown: 100982, tol: 0.5 },
    { what: '−2 U', value: big[1].U, shown: 97723, tol: 0.5 },
    { what: '1y spot %', value: SPOTS[0] * 100, shown: 4.00 },
    { what: 'ride gov2 u', value: (3 + 103 / 1.04) / BOND.gov2.price * 100 - 100, shown: 4.30 },
    { what: 'ride gov3 u', value: R.gov3.unchanged * 100, shown: 4.49 },
    { what: 'ride gov5 u', value: R.gov5.unchanged * 100, shown: 4.85 },
    { what: 'ride gov10 u', value: R.gov10.unchanged * 100, shown: 5.17 },
    { what: 'ride strip u', value: (s7U / s7.price - 1) * 100, shown: 5.22 },
    { what: 'ride strip u 3dp', value: ((1 + SPOTS[6]) ** 7 / (1 + SPOTS[5]) ** 6 - 1) * 100, shown: 5.220, tol: 0.0005 },
    { what: 'forward 6-7 3dp', value: FORWARDS[6] * 100, shown: 5.220, tol: 0.0005 },
    { what: 'ride gov2 l', value: (3 + 103 / (1 + LATER.spots[0])) / BOND.gov2.price * 100 - 100, shown: 3.91 },
    { what: 'ride gov3 l', value: R.gov3.later * 100, shown: 3.82 },
    { what: 'ride gov5 l', value: R.gov5.later * 100, shown: 3.69 },
    { what: 'ride gov10 l', value: R.gov10.later * 100, shown: 3.62 },
    { what: 'ride strip l', value: (s7L / s7.price - 1) * 100, shown: 3.57 },
    { what: 'later 1y bp', value: (LATER.par[0] - CURVE.par[0]) * 1e4, shown: 40, tol: 1e-6 },
    { what: 'later 10y bp', value: (LATER.par[9] - CURVE.par[9]) * 1e4, shown: 20, tol: 1e-6 },
    { what: 'gov10 price', value: g10.price, shown: 105.27 },
    { what: 'coupon', value: g10.flows[0].cf, shown: 5.5 },
    { what: 'income %', value: 5.5 / g10.price * 100, shown: 5.22 },
    { what: 'pU', value: pU, shown: 105.21 },
    { what: 'roll %', value: rollR * 100, shown: -0.05 },
    { what: 'pL', value: pL, shown: 103.58 },
    { what: 'rate %', value: rateR * 100, shown: -1.56 },
    { what: 'sum %', value: (5.5 + pL) / g10.price * 100 - 100, shown: 3.62 },
    { what: 'strip price', value: s7.price, shown: 72.57 },
    { what: 'strip after', value: 100 / (1 + SPOTS[5]) ** 6, shown: 76.36 },
    { what: 'be rise 10', value: beRise10 * 100, shown: 0.17 },
    { what: 'westmere ytm', value: D.bonds.westmere.ytm * 100, shown: 5.62 },
    { what: 'westmere spread bp', value: (D.bonds.westmere.ytm - CURVE.par[7]) * 1e4, shown: 90, tol: 0.5 },
    { what: 'kestrel ytm', value: D.bonds.kestrel.ytm * 100, shown: 8.98 },
    { what: 'kestrel spread bp', value: (D.bonds.kestrel.ytm - CURVE.par[4]) * 1e4, shown: 450, tol: 0.5 },
    { what: 'bet points', value: (5.5 - LS.dur) * 0.5, shown: 0.45 },
    { what: 'bet dollars', value: (5.5 - LS.dur) * 0.005 * 1e6, shown: 4480, tol: 0.5 },
    { what: 'extra over 1y', value: (R.gov10.unchanged - 0.04) * 100, shown: 1.17 },
  ],
};
