// immunisation.js — F09 · Immunisation and liability matching. Content only; exercises are in immunisation.ex.js.
// Figures from case.js: SPOTS, SCENARIOS, LATER (the curve a year on), BOND (gov2, gov3, gov5, gov10) and
// DERIVED.immunise (the single $40,000 liability in three years, immunised with the 2- and 5-year bonds). The client,
// the purpose of the payment and the $36,500 fund in the contingent-immunisation example are fictional and lesson-only.
import { BOND, SPOTS, SCENARIOS, LATER, DERIVED as D } from './case.js?v=50';
import * as FI from '../../../core/fixedincome.js?v=50';

const f = (x, d = 2) => x.toFixed(d).replace('-', '−');
const pc = (x, d = 2) => (x * 100).toFixed(d).replace('-', '−');
const usd = (x, d = 0) => `${x < 0 ? '−' : ''}$${Math.abs(x).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d })}`;
const sgn = (x, d = 0) => `${x >= 0 ? '+' : '−'}$${Math.abs(x).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d })}`;

// the liability and the two-bond solution
const AMT = 40_000, LIAB = [{ t: 3, amount: AMT }];
const IM = D.immunise, L = IM.liability, [H2, H5] = IM.holdings, PF = IM.portfolio;
const z3 = SPOTS[2];
const assetsAt = (sp) => H2.units * FI.priceFromSpots(BOND.gov2.flows, sp) + H5.units * FI.priceFromSpots(BOND.gov5.flows, sp);
const liabAt = (sp) => AMT * FI.dfAt(sp, 3);
const SC = ['parallelUp', 'parallelDown', 'steepener', 'flattener'].map((k) => ({ k, name: SCENARIOS[k].name, a: assetsAt(SCENARIOS[k].spots), l: liabAt(SCENARIOS[k].spots) }));
const S = Object.fromEntries(SC.map((r) => [r.k, r]));
const single = ['gov2', 'gov5', 'gov10'].map((id) => {
  const u = L.price / BOND[id].price;
  const at = (k) => u * FI.priceFromSpots(BOND[id].flows, SCENARIOS[k].spots) - liabAt(SCENARIOS[k].spots);
  return { id, name: BOND[id].name, dur: D.bonds[id].curve.duration, up: at('parallelUp'), down: at('parallelDown') };
});

// the same liability immunised with the 2- and 10-year bonds instead
const IM10 = FI.immunise({ liabilities: LIAB, bonds: [{ name: 'gov2', flows: BOND.gov2.flows }, { name: 'gov10', flows: BOND.gov10.flows }], curve: SPOTS });
const sur10 = (k) => IM10.holdings[0].units * FI.priceFromSpots(BOND.gov2.flows, SCENARIOS[k].spots) + IM10.holdings[1].units * FI.priceFromSpots(BOND.gov10.flows, SCENARIOS[k].spots) - liabAt(SCENARIOS[k].spots);
const D32 = FI.curveMeasures(BOND.gov3.flows, SPOTS).duration;

// dedication with the 3-year bond (coupons before the liability held at 0% or reinvested at the 1-year rate, 4.00%)
const gov3 = { name: 'gov3', years: 3, couponRate: BOND.gov3.couponRate, price: BOND.gov3.price };
const ded0 = FI.cashFlowMatch({ liabilities: LIAB, bonds: [gov3], carry: 0 });
const ded4 = FI.cashFlowMatch({ liabilities: LIAB, bonds: [gov3], carry: SPOTS[0] });
const u0 = ded0.holdings[0].units;

// a year later, on the LATER curve (2 January 2030)
const roll = (flows) => flows.filter((x) => x.t > 1).map((x) => ({ t: x.t - 1, cf: x.cf }));
const r2 = roll(BOND.gov2.flows), r5 = roll(BOND.gov5.flows), SL = LATER.spots;
const cash = H2.units * BOND.gov2.flows[0].cf + H5.units * BOND.gov5.flows[0].cf;
const m2 = FI.curveMeasures(r2, SL), m5 = FI.curveMeasures(r5, SL), mL = FI.curveMeasures([{ t: 2, cf: AMT }], SL);
const v2 = H2.units * m2.price, v5 = H5.units * m5.price, assetsLater = cash + v2 + v5;
const durLater = (v2 * m2.duration + v5 * m5.duration) / assetsLater;
const durNoCash = (v2 * m2.duration + v5 * m5.duration) / (v2 + v5);
const RE = FI.immunise({ liabilities: [{ t: 2, amount: AMT }], bonds: [{ name: 'gov2', flows: r2 }, { name: 'gov5', flows: r5 }], curve: SL });

// contingent immunisation (fictional fund of $36,500, all in the 10-year bond)
const FUND = 36_500, g10 = D.bonds.gov10;
const cushion = FUND - L.price, floorRet = (AMT / FUND) ** (1 / 3) - 1;
const fundAt = (s) => FUND / g10.price * FI.priceFromSpots(BOND.gov10.flows, FI.shiftCurve(SPOTS, s));
const trigger = FI.solve((s) => fundAt(s) - liabAt(FI.shiftCurve(SPOTS, s)), 0, 0.05);
const triggerApprox = cushion / (FUND * g10.curve.duration - L.price * L.duration);
const fundUp = fundAt(0.01) - liabAt(FI.shiftCurve(SPOTS, 0.01));

export default {
  slug: 'immunisation',
  title: 'Immunisation and liability matching',
  blurb: 'A client must pay $40,000 in three years. Match the payment with bonds three ways: buy cash flows that arrive on the day (dedication), hold a portfolio whose value moves with the liability’s (immunisation, with Redington’s three conditions), or manage actively above a safety net (contingent immunisation); then see what each leaves exposed.',
  status: 'reviewed',
  objectives: [
    'Calculate the present value, duration and convexity of a single future liability on a spot curve.',
    'Build a two-bond portfolio that meets Redington’s three conditions for a single liability.',
    'Test an immunised portfolio against parallel and twisting moves in the yield curve and explain the results.',
    'Explain why an immunised portfolio must be rebalanced as time passes and rates move, and calculate the new holdings.',
    'Compare dedication, immunisation and contingent immunisation, and calculate a contingent-immunisation cushion and trigger.',
  ],
  prerequisites: [
    { lesson: 'f09/duration-and-convexity', why: 'Curve duration and convexity, and what twists in the curve do to a portfolio.' },
    { lesson: 'f09/spot-and-forward-rates', why: 'Valuing a future payment with a spot rate.' },
  ],
  case: 'lantern',
  concept: [
    { case: `A client of Coastline Bank’s wealth desk (fictional) has agreed to pay ${usd(AMT)} on 2 January 2032, three years from today, as the last instalment on a share of a business. The client wants to set money aside now, in government bonds, so that the payment is covered whatever happens to interest rates. The question is not which bonds will return most, but which will be worth ${usd(AMT)} on the day. The client, the payment and the figures are fictional; the bonds and the curve are the course’s government bonds on 2 January 2029.` },
    { p: 'A future payment is a short position in a zero-coupon bond: its present value falls when rates rise and rises when they fall. Assets set aside to meet it face two opposite risks. If rates fall, coupons must be reinvested at lower rates (<g>reinvestment risk</g>); if rates rise, bonds that must be sold before they mature are worth less (<i>price risk</i>). The two risks pull in opposite directions, and they balance when the assets’ duration equals the time to the payment: a rise in rates cuts the bonds’ price but lets the coupons earn more, and a fall does the reverse. Fisher and Weil (1971) showed that a portfolio held this way earns close to its starting yield over the horizon whatever parallel move occurs. The three strategies in this lesson manage those risks in different ways.' },
    { list: [
      '<b>Dedication</b> (<g>cash-flow matching</g>): buy bonds whose payments arrive when the liability is due, so nothing has to be sold or reinvested at an unknown rate. A zero-coupon bond maturing on the day is the perfect match.',
      `<b><g>Immunisation</g></b>: hold bonds whose present value and duration equal the liability’s, so a parallel move in rates changes both by about the same amount. Price risk and reinvestment risk offset.`,
      '<b><g>Contingent immunisation</g></b>: start with more money than the liability’s present value and manage actively, switching to an immunised portfolio if the surplus falls to a set floor.',
    ] },
    { h: 'The liability' },
    { p: `The ${usd(AMT)} is due in exactly three years. On the spot curve its present value is ${usd(AMT)} ÷ (1 + ${pc(z3, 3)}%)³ = ${usd(L.price, 2)}. As a single payment, its <g>Macaulay duration</g> is exactly ${f(L.macaulay, 0)} years; its curve duration (for a parallel shift in the spot curve) is 3 ÷ (1 + ${pc(z3, 3)}%) = ${f(L.duration, 3)} and its convexity is ${f(L.convexity, 2)}.` },
  ],
  theory: [
    { h: 'Redington’s conditions' },
    { p: 'In 1952 the actuary Frank Redington set out the conditions under which a life insurer’s assets would protect it against small changes in interest rates. For a single liability they are:' },
    { ol: [
      'the present value of the assets equals the present value of the liability;',
      'the duration of the assets equals the duration of the liability;',
      'the convexity of the assets is greater than the convexity of the liability.',
    ] },
    { p: 'The first two make the surplus (assets − liability) zero and flat for a small parallel shift. The third makes it curve upward, so a small shift either way leaves a small surplus rather than a shortfall. Convexity is higher when cash flows are spread more widely around the duration, so the third condition asks the assets’ payments to be more spread out than the liability’s single payment: a 2-year and a 5-year bond around a 3-year liability, not two 3-year bonds.' },
    { h: 'Two bonds, two equations' },
    { p: `With two bonds, values V₂ and V₅, conditions 1 and 2 are two equations: V₂ + V₅ = ${usd(L.price, 2)} and V₂ × ${f(H2.duration, 3)} + V₅ × ${f(H5.duration, 3)} = ${usd(L.price, 2)} × ${f(L.duration, 3)}. The weight in the 2-year bond is (${f(L.duration, 3)} − ${f(H5.duration, 3)}) ÷ (${f(H2.duration, 3)} − ${f(H5.duration, 3)}) = ${f(H2.weight, 4)}, so:` },
    { table: {
      caption: 'Immunising $40,000 due 2 January 2032 (fictional; values on the spot curve of 2 January 2029)',
      head: ['Bond', 'Price', 'Units (of $100 face)', 'Value', 'Weight', 'Curve duration', 'Convexity'],
      rows: [
        [BOND.gov2.name, f(H2.unitPrice), f(H2.units, 2), usd(H2.value, 2), `${pc(H2.weight, 1)}%`, f(H2.duration, 3), f(H2.convexity, 2)],
        [BOND.gov5.name, f(H5.unitPrice), f(H5.units, 2), usd(H5.value, 2), `${pc(H5.weight, 1)}%`, f(H5.duration, 3), f(H5.convexity, 2)],
        ['Portfolio', '', '', usd(PF.value, 2), '100.0%', f(PF.duration, 3), f(PF.convexity, 2)],
        ['Liability', '', '', usd(L.price, 2), '', f(L.duration, 3), f(L.convexity, 2)],
      ],
      align: ['l', 'r', 'r', 'r', 'r', 'r', 'r'],
    } },
    { p: `All three conditions hold: equal value, equal duration, and a portfolio convexity of ${f(PF.convexity, 2)} against the liability’s ${f(L.convexity, 2)}.` },
    { h: 'Testing it' },
    { p: 'Revalue the bonds and the liability on each of the case’s four moved curves:' },
    { table: {
      caption: 'The immunised portfolio after an immediate move in the curve (fictional)',
      head: ['Curve', 'Assets', 'Liability', 'Surplus'],
      rows: SC.map((r) => [r.name, usd(r.a, 2), usd(r.l, 2), sgn(r.a - r.l, 2)]),
      align: ['l', 'r', 'r', 'r'],
    } },
    { p: `For parallel moves of a full point either way the surplus stays a few dollars positive: the convexity condition at work. The twists are another matter. The steepener lowers the 3-year rate and raises the 5-year, so the liability gains and the 5-year bond loses: a shortfall of ${usd(-(S.steepener.a - S.steepener.l), 2)}. The flattener does the opposite. Immunisation protects against parallel shifts only; the portfolio is a small bet that the curve will not steepen between 2 and 5 years.` },
    { p: 'Compare putting the whole present value into a single bond:' },
    { table: {
      caption: 'Surplus if the whole $35,277 went into one bond (fictional)',
      head: ['Bond', 'Curve duration', 'Rates up 1 point', 'Rates down 1 point'],
      rows: single.map((r) => [r.name, f(r.dur, 3), sgn(r.up, 2), sgn(r.down, 2)]),
      align: ['l', 'r', 'r', 'r'],
    } },
    { p: `The 2-year bond is too short: if rates fall, its proceeds must be reinvested for the last year at a lower rate, and the client is ${usd(-single[0].down)} short. The 5- and 10-year bonds are too long: if rates rise they must be sold before maturity at a loss, up to ${usd(-single[2].up)} for the 10-year bond.` },
    { h: 'Choosing the pair' },
    { p: `Any two bonds whose durations bracket the liability’s will satisfy the first two conditions. The 2-year and 10-year bonds would do it with ${usd(IM10.holdings[0].value)} and ${usd(IM10.holdings[1].value)}. That pair is more spread out, so its convexity is higher (${f(IM10.portfolio.convexity, 2)} against ${f(PF.convexity, 2)}) and its surplus after a parallel point is larger (${sgn(sur10('parallelUp'), 2)} up, ${sgn(sur10('parallelDown'), 2)} down). But it is more exposed to a twist: the steepener leaves it ${usd(-sur10('steepener'), 2)} short instead of ${usd(-(S.steepener.a - S.steepener.l), 2)}. Extra convexity is not free protection; it is a bet that the curve moves in parallel. The closer the bonds sit to the liability date, the less the twist risk, and in the limit a single zero-coupon bond maturing on the date has none at all.` },
    { p: `A single coupon bond cannot do the job on its own unless its duration happens to equal the liability’s. The government 5.50% 2032 bond matures on the payment date but its curve duration is only ${f(D32, 3)}, because its coupons arrive earlier.` },
    { h: 'Dedication: matching the cash flows' },
    { p: `The simplest match is a 3-year <g>zero-coupon bond</g>, such as a government strip: buy ${usd(AMT)} of face value maturing on 2 January 2032 for ${usd(L.price, 2)}, its present value, and there is nothing left to manage. With coupon bonds, dedication buys the bond maturing on the day, in enough units that its payments cover the liability. With the government 5.50% 2032 bond, each unit pays $${f(BOND.gov3.flows[0].cf)} in each of the first two years and $${f(BOND.gov3.flows[2].cf)} at maturity. If the early coupons are simply held as cash (earning nothing), the client needs ${usd(AMT)} ÷ $${f(BOND.gov3.flows.reduce((s, x) => s + x.cf, 0))} = ${f(u0, 2)} units, costing ${usd(ded0.cost, 2)}; if they can be reinvested at ${pc(SPOTS[0])}% a year, ${usd(ded4.cost, 2)}. Either is a little more than the liability’s present value: a cautious reinvestment assumption costs money, and an optimistic one brings back reinvestment risk.` },
    { h: 'Immunisation is not set and forget' },
    { p: `A year later the liability is two years away, but the bonds have not aged in step: durations fall more slowly than time passes, and rates will have moved. Suppose that on 2 January 2030 the curve has moved to the case’s later curve (a bear flattener: the 1-year par yield up 0.40 points, the 10-year up 0.20). The bonds have paid ${usd(cash, 2)} of coupons; the 2-year bond (now one year from maturity) is worth ${usd(v2, 2)} and the 5-year (four years left) ${usd(v5, 2)}, a total with the cash of ${usd(assetsLater, 2)} against a liability now worth ${usd(mL.price, 2)}: a surplus of ${usd(assetsLater - mL.price, 2)}. The plan has held. The liability’s duration is now ${f(mL.duration, 3)}; the bonds alone have a duration of ${f(durNoCash, 3)}, too long, and counting the coupon cash (duration zero) the whole portfolio’s is ${f(durLater, 3)}. Here the passing year and the rise in rates have roughly cancelled out, but only by chance, and the cash earns nothing until it is invested. Re-solving the two equations with the bonds as they now stand gives ${usd(RE.holdings[0].value, 2)} in the 1-year bond and ${usd(RE.holdings[1].value, 2)} in the 4-year bond, with the surplus left in cash: invest the coupons and move about ${usd(v5 - RE.holdings[1].value)} from the 4-year bond to the 1-year. Each rebalancing costs trading costs, which is one reason dedication is popular for short, certain liabilities.` },
    { h: 'Contingent immunisation' },
    { p: `Leibowitz and Weinberger (1982) proposed a middle way for a fund that starts with more than it needs. Suppose the client has ${usd(FUND)}, ${usd(cushion, 2)} more than the liability’s present value. Any portfolio that ends with ${usd(AMT)} is acceptable, which sets a floor on the return of (${usd(AMT)} ÷ ${usd(FUND)})^(1/3) − 1 = ${pc(floorRet)}% a year; the manager may take active positions as long as the surplus stays positive, and must immunise the moment it reaches zero. If the whole ${usd(FUND)} goes into the 10-year bond, a parallel rise of ${f(trigger * 100, 2)} points in the curve would wipe out the cushion; the duration estimate, cushion ÷ (assets × their duration − liability × its duration), gives ${f(triggerApprox * 100, 2)} points. Beyond that the manager would have to switch to the immunised portfolio, which (for parallel moves) locks in the ${usd(AMT)}.` },
    { callout: 'warn', title: 'What immunisation does not cover', html: 'Twists in the curve, as above; large moves, where convexity is only an approximation; default, since a corporate bond’s cash flows are not certain (which is why liability-matching portfolios lean on government bonds); bonds with embedded options, whose durations change with rates; and liabilities whose amount or date is uncertain. Immunising the single date of a single payment is the simplest case; a stream of payments needs every condition to hold for the whole stream.' },
  ],
  formulas: [
    { id: 'im-liability', name: 'A single liability on the spot curve',
      tex: String.raw`PV_L = \frac{L}{(1+z_T)^T} \qquad D_L = \frac{T}{1+z_T} \qquad C_L = \frac{T(T+1)}{(1+z_T)^2}`,
      where: [[String.raw`L`, 'Amount of the liability', '$'], [String.raw`T`, 'Years until it is due', 'years'], [String.raw`z_T`, 'Spot rate for T years', ''], [String.raw`PV_L`, 'Present value of the liability', '$'], [String.raw`D_L`, 'Its curve duration (Macaulay duration is T)', 'years'], [String.raw`C_L`, 'Its convexity', '']] },
    { id: 'im-redington', name: 'Redington’s conditions',
      tex: String.raw`PV_A = PV_L \qquad D_A = D_L \qquad C_A > C_L`,
      where: [[String.raw`PV_A, PV_L`, 'Present values of the assets and the liability', '$'], [String.raw`D_A, D_L`, 'Their durations, measured the same way', 'years'], [String.raw`C_A, C_L`, 'Their convexities', '']],
      assumptions: 'Small parallel shifts in the curve; the conditions must be restored as time passes and rates move.' },
    { id: 'im-weights', name: 'Two-bond immunising weights',
      tex: String.raw`w_a = \frac{D_L - D_b}{D_a - D_b} \qquad w_b = 1 - w_a \qquad V_i = w_i \, PV_L`,
      where: [[String.raw`w_a, w_b`, 'Shares of the liability’s present value in bonds a and b', ''], [String.raw`D_a, D_b`, 'Durations of bonds a and b', 'years'], [String.raw`D_L`, 'Duration of the liability', 'years'], [String.raw`V_i`, 'Value to hold in bond i', '$'], [String.raw`PV_L`, 'Present value of the liability', '$']],
      note: 'Both weights are positive when the liability’s duration lies between the bonds’ durations.' },
    { id: 'im-contingent', name: 'Contingent immunisation',
      tex: String.raw`\text{cushion} = A_0 - PV_L \qquad r_{\min} = \left(\frac{L}{A_0}\right)^{1/T} - 1 \qquad \Delta y^{*} \approx \frac{A_0 - PV_L}{A_0 D_A - PV_L D_L}`,
      where: [[String.raw`A_0`, 'Assets at the start', '$'], [String.raw`L`, 'Amount of the liability', '$'], [String.raw`T`, 'Years until it is due', 'years'], [String.raw`r_{\min}`, 'Lowest acceptable return a year', ''], [String.raw`\Delta y^{*}`, 'Parallel rise in rates that uses up the cushion (first-order estimate)', ''], [String.raw`D_A, D_L`, 'Durations of the assets and the liability', 'years'], [String.raw`PV_L`, 'Present value of the liability', '$']] },
  ],
  examples: [
    { level: 'simple', title: 'Immunising the $40,000', fictional: true,
      setup: `The client must pay ${usd(AMT)} in three years. The 3-year spot rate is ${pc(z3, 3)}%. The 2-year government bond has curve duration ${f(H2.duration, 3)} and the 5-year ${f(H5.duration, 3)}. How much should the client hold in each?`,
      steps: [
        `Present value: ${usd(AMT)} ÷ ${f(1 + z3, 5)}³ = ${usd(L.price, 2)}. Curve duration: 3 ÷ ${f(1 + z3, 5)} = ${f(L.duration, 3)}.`,
        `Weight in the 2-year bond: (${f(L.duration, 3)} − ${f(H5.duration, 3)}) ÷ (${f(H2.duration, 3)} − ${f(H5.duration, 3)}) = ${f(H2.weight, 4)}; in the 5-year, ${f(H5.weight, 4)}.`,
        `Values: ${f(H2.weight, 4)} × ${usd(L.price, 2)} = ${usd(H2.value, 2)} and ${usd(H5.value, 2)}; at prices of ${f(H2.unitPrice)} and ${f(H5.unitPrice)}, that is ${f(H2.units, 2)} and ${f(H5.units, 2)} units of $100 face.`,
        `Convexity check: ${f(H2.weight, 4)} × ${f(H2.convexity, 2)} + ${f(H5.weight, 4)} × ${f(H5.convexity, 2)} = ${f(PF.convexity, 2)}, above the liability’s ${f(L.convexity, 2)}.`,
      ],
      answer: `About ${usd(H2.value)} in the 2-year bond and ${usd(H5.value)} in the 5-year; all three of Redington’s conditions hold.`,
      interpretation: `A parallel point up or down leaves the client a few dollars ahead (${sgn(S.parallelUp.a - S.parallelUp.l, 2)} and ${sgn(S.parallelDown.a - S.parallelDown.l, 2)}); a steepener leaves the client ${usd(-(S.steepener.a - S.steepener.l), 2)} short.` },
    { level: 'challenging', title: 'One year on: rebalancing', fictional: true,
      setup: `It is 2 January 2030 and the curve has moved to the case’s later curve. The client still holds ${f(H2.units, 2)} units of the 2-year bond and ${f(H5.units, 2)} of the 5-year, and has received the coupons. The ${usd(AMT)} is now two years away. Is the plan on track, and what should be held now?`,
      steps: [
        `Coupons received: ${f(H2.units, 2)} × $3 + ${f(H5.units, 2)} × $4 = ${usd(cash, 2)}.`,
        `Bonds on the later curve: the 2-year (one payment of $103 left) is worth ${usd(v2, 2)}, the 5-year (four years left) ${usd(v5, 2)}. Assets: ${usd(assetsLater, 2)}.`,
        `Liability: ${usd(AMT)} discounted for two years at the new 2-year spot rate, ${pc(SL[1], 3)}%: ${usd(mL.price, 2)}, duration ${f(mL.duration, 3)}. Surplus: ${usd(assetsLater - mL.price, 2)}.`,
        `The bonds’ duration, ${f(durNoCash, 3)}, is longer than the liability’s ${f(mL.duration, 3)}; with ${usd(cash, 2)} of cash (duration zero) the whole portfolio’s is ${f(durLater, 3)}. Re-solving with the two bonds: ${usd(RE.holdings[0].value, 2)} in the 1-year bond (duration ${f(RE.holdings[0].duration, 3)}) and ${usd(RE.holdings[1].value, 2)} in the 4-year (duration ${f(RE.holdings[1].duration, 3)}).`,
      ],
      answer: `On track, with a surplus of ${usd(assetsLater - mL.price, 2)}. Put the coupon cash to work: hold about ${usd(RE.holdings[0].value)} in the 1-year bond and ${usd(RE.holdings[1].value)} in the 4-year (selling about ${usd(v5 - RE.holdings[1].value)} of it), keeping the small surplus.`,
      interpretation: 'Immunisation held through a year in which rates rose, because the conditions were met at the start. But the match decays with time and moves in rates, so it has to be restored, usually at each coupon date or after a large move.' },
    { level: 'applied', title: 'A contingent plan', fictional: true,
      setup: `Another client has ${usd(FUND)} to meet the same ${usd(AMT)} in three years, and would like the extra return of the 10-year government bond (curve duration ${f(g10.curve.duration, 3)}) while it is safe. The adviser proposes contingent immunisation.`,
      steps: [
        `Cushion: ${usd(FUND)} − ${usd(L.price, 2)} = ${usd(cushion, 2)}. Minimum return: (${usd(AMT)} ÷ ${usd(FUND)})^(1/3) − 1 = ${pc(floorRet)}% a year.`,
        `Trigger, by duration: ${usd(cushion, 2)} ÷ (${usd(FUND)} × ${f(g10.curve.duration, 3)} − ${usd(L.price, 2)} × ${f(L.duration, 3)}) = ${f(triggerApprox, 6)}, a rise of about ${f(triggerApprox * 100, 2)} points.`,
        `Trigger, by repricing both sides on shifted curves: ${f(trigger * 100, 2)} points (convexity helps the long bond more than the liability).`,
        `If rates rose a full point at once, the fund would be ${usd(-fundUp, 2)} short of the liability’s new value: the trigger must be watched continuously, not once a year.`,
      ],
      answer: `Hold the 10-year bond while the surplus is positive; if the curve rises about ${f(trigger * 100, 1)} points, switch to the immunised 2- and 5-year portfolio, which locks in ${usd(AMT)}.`,
      interpretation: 'Contingent immunisation buys upside with the cushion. A fast jump in rates can carry the surplus through the floor before the manager acts, so practitioners set the trigger above zero surplus.' },
  ],
  demo: [
    { widget: 'im-shift', intro: 'Move the 1-year and 10-year spot rates (straight-line in between) and compare the immunised portfolio with putting everything into a single bond. Set both changes equal for a parallel shift, then try a steepener.' },
  ],
  mistakes: [
    { title: 'Matching duration but not convexity', html: 'Two bonds whose durations match the liability can still fail Redington’s third condition if their payments are bunched closer together than the liability’s. Check that the assets’ convexity is at least the liability’s; bracketing the liability date with a shorter and a longer bond does that for a single payment.' },
    { title: 'Matching maturity instead of duration', html: `Holding a bond that matures on the liability date is dedication only if the bond pays nothing before then. A 3-year coupon bond has a duration under 3 years, so its coupons must be reinvested at unknown rates; the dedication above needed ${usd(ded0.cost - L.price, 2)} more than the present value to cover that cautiously.` },
    { title: 'Immunising once and walking away', html: 'Durations fall more slowly than time passes, and moves in rates change them again. An immunised portfolio drifts out of balance and must be rebalanced, which costs trading costs each time.' },
    { title: 'Forgetting non-parallel moves', html: `Redington’s conditions protect against small parallel shifts. The immunised portfolio here loses ${usd(-(S.steepener.a - S.steepener.l), 2)} in the steepener because the curve between 2 and 5 years twists; key-rate durations show the exposure.` },
    { title: 'Immunising with bonds that may not pay', html: 'Corporate bonds can default and callable bonds can be repaid early. Liability matching uses government bonds or strips wherever possible, and allows for credit risk where it cannot.' },
  ],
  application: [
    { p: 'Insurers, pension funds and banks match assets to liabilities every day, under names such as asset–liability management and liability-driven investment. Redington developed his conditions for life offices; Fisher and Weil (1971) showed that a portfolio with the duration of the investment horizon locks in its yield against a parallel shift in the curve. Leibowitz and Weinberger (1982) described contingent immunisation: active management while the surplus stays above a safety net, and immunisation as soon as it is needed to secure the minimum return.' },
    { p: 'Practitioners refine the textbook version in three ways. They rebalance on a schedule (at coupon dates, or when the duration gap passes a tolerance) rather than continuously, trading off drift against trading costs. They adjust duration with interest-rate futures or swaps instead of buying and selling bonds, which is cheaper and leaves the bond holdings alone (F08 covers both instruments). And they match key-rate durations, not just the single duration, so that the assets respond to each part of the curve as the liabilities do; that closes most of the twist risk this lesson’s two-bond portfolio leaves open.' },
    { p: 'Individuals use the same ideas in simpler forms: a zero-coupon bond or a certificate of deposit maturing on the date a payment is due is dedication; a bond fund whose duration matches the time to a goal is approximate immunisation, rebalanced by the fund manager.' },
    { case: 'The course project uses the same tools for a longer problem: several payments in successive years, matched by dedication and by immunisation and tested on the same moved curves. This lesson’s single payment is the building block.' },
  ],
  summary: [
    'A future payment is a short zero-coupon bond: its value and duration come from the spot rate for its date.',
    'Redington’s conditions for immunisation: assets’ present value equals the liability’s, durations are equal, and the assets’ convexity exceeds the liability’s.',
    `Two bonds bracketing the liability solve the first two conditions: w = (D_L − D_b) ÷ (D_a − D_b). For the $40,000, ${usd(H2.value)} in the 2-year and ${usd(H5.value)} in the 5-year bond.`,
    'Immunisation protects against small parallel shifts only; twists in the curve, default and options can still cause shortfalls.',
    'An immunised portfolio must be rebalanced as time passes and rates move.',
    'Dedication matches cash flows exactly (a zero-coupon bond is perfect); contingent immunisation manages actively above a floor and immunises when the cushion runs out.',
  ],
  glossary: [
    { term: 'Immunisation', def: 'Holding assets whose present value and duration equal a liability’s, and whose convexity is greater, so that a small parallel shift in interest rates does not leave the assets short of the liability.' },
    { term: 'Redington’s conditions', def: 'The three conditions for immunising a liability: equal present values, equal durations, and greater convexity for the assets than for the liability (Redington, 1952).' },
    { term: 'Cash-flow matching', def: 'Buying bonds whose payments arrive when liabilities fall due, so that nothing has to be sold or reinvested at an unknown rate. Also called dedication.' },
    { term: 'Contingent immunisation', def: 'Managing a bond portfolio actively while its surplus over the present value of its liabilities stays above a set floor, and switching to an immunised portfolio when the surplus reaches it.' },
  ],
  references: [
    { text: 'Redington, F. M. (1952). Review of the principles of life-office valuations. <i>Journal of the Institute of Actuaries</i>, 78(3), 286–340.', url: 'https://www.cambridge.org/core/journals/journal-of-the-institute-of-actuaries/article/review-of-the-principles-of-lifeoffice-valuations/42DE39108ADCAD8D476B8E633F8E606F', checked: '2026-12-18' },
    { text: 'Fisher, L. and Weil, R. L. (1971). Coping with the risk of interest-rate fluctuations: returns to bondholders from naive and optimal strategies. <i>Journal of Business</i>, 44(4), 408–431.', url: 'https://ideas.repec.org/a/ucp/jnlbus/v44y1971i4p408-31.html', checked: '2026-12-18' },
    { text: 'Leibowitz, M. L. and Weinberger, A. (1982). Contingent immunization—Part I: risk control procedures. <i>Financial Analysts Journal</i>, 38(6).', url: 'https://rpc.cfainstitute.org/research/financial-analysts-journal/1982/contingent-immunizationpart-i-risk-control-procedures', checked: '2026-12-18' },
  ],
  checks: [
    { what: 'liability', value: 40000, shown: 40000 },
    { what: 'PV', value: AMT / (1 + z3) ** 3, shown: 35276.87 },
    { what: 'PV whole', value: AMT * D.df[2], shown: 35277, tol: 0.5 },
    { what: 'z3 %', value: ((AMT / L.price) ** (1 / 3) - 1) * 100, shown: 4.277, tol: 0.0005 },
    { what: '1 + z3', value: 1 + z3, shown: 1.04277, tol: 0.000005 },
    { what: 'Macaulay', value: L.macaulay, shown: 3 },
    { what: 'curve duration', value: 3 / (1 + z3), shown: 2.877, tol: 0.0005 },
    { what: 'liability convexity', value: 12 / (1 + z3) ** 2, shown: 11.04 },
    { what: 'gov2 duration', value: FI.curveMeasures(BOND.gov2.flows, SPOTS).duration, shown: 1.892, tol: 0.0005 },
    { what: 'gov5 duration', value: FI.curveMeasures(BOND.gov5.flows, SPOTS).duration, shown: 4.425, tol: 0.0005 },
    { what: 'w2', value: (L.duration - H5.duration) / (H2.duration - H5.duration), shown: 0.6112, tol: 0.00005 },
    { what: 'w5', value: (H2.duration - L.duration) / (H2.duration - H5.duration), shown: 0.3888, tol: 0.00005 },
    { what: 'w2 %', value: H2.weight * 100, shown: 61.1, tol: 0.05 },
    { what: 'w5 %', value: H5.weight * 100, shown: 38.9, tol: 0.05 },
    { what: 'V2', value: L.price * (L.duration - H5.duration) / (H2.duration - H5.duration), shown: 21559.53 },
    { what: 'V5', value: L.price - H2.value, shown: 13717.34 },
    { what: 'V2 round', value: H2.value, shown: 21560, tol: 0.5 },
    { what: 'V5 round', value: H5.value, shown: 13717, tol: 0.5 },
    { what: 'gov2 price', value: BOND.gov2.price, shown: 97.83 },
    { what: 'gov5 price', value: BOND.gov5.price, shown: 97.88 },
    { what: 'units 2', value: H2.value / BOND.gov2.price, shown: 220.37 },
    { what: 'units 5', value: H5.value / BOND.gov5.price, shown: 140.14 },
    { what: 'portfolio value', value: H2.value + H5.value, shown: 35276.87 },
    { what: 'portfolio duration', value: (H2.value * H2.duration + H5.value * H5.duration) / L.price, shown: 2.877, tol: 0.0005 },
    { what: 'gov2 convexity', value: H2.convexity, shown: 5.42 },
    { what: 'gov5 convexity', value: H5.convexity, shown: 24.73 },
    { what: 'portfolio convexity', value: H2.weight * H2.convexity + H5.weight * H5.convexity, shown: 12.93 },
    { what: 'up assets', value: S.parallelUp.a, shown: 34284.34 },
    { what: 'up liab', value: AMT / (1 + z3 + 0.01) ** 3, shown: 34281.13 },
    { what: 'up surplus', value: S.parallelUp.a - S.parallelUp.l, shown: 3.21 },
    { what: 'down assets', value: S.parallelDown.a, shown: 36315.03 },
    { what: 'down liab', value: AMT / (1 + z3 - 0.01) ** 3, shown: 36311.54 },
    { what: 'down surplus', value: S.parallelDown.a - S.parallelDown.l, shown: 3.48 },
    { what: 'steep assets', value: S.steepener.a, shown: 35303.15 },
    { what: 'steep liab', value: S.steepener.l, shown: 35361.58 },
    { what: 'steep surplus', value: S.steepener.a - S.steepener.l, shown: -58.43 },
    { what: 'flat assets', value: S.flattener.a, shown: 34998.70 },
    { what: 'flat liab', value: S.flattener.l, shown: 34940.72 },
    { what: 'flat surplus', value: S.flattener.a - S.flattener.l, shown: 57.98 },
    { what: 'single gov2 up', value: single[0].up, shown: 337.75 },
    { what: 'single gov2 down', value: single[0].down, shown: -357.56 },
    { what: 'single gov2 down round', value: -single[0].down, shown: 358, tol: 0.5 },
    { what: 'single gov5 up', value: single[1].up, shown: -522.59 },
    { what: 'single gov5 down', value: single[1].down, shown: 570.93 },
    { what: 'single gov10 up', value: single[2].up, shown: -1566.94 },
    { what: 'single gov10 up round', value: -single[2].up, shown: 1567, tol: 0.5 },
    { what: 'single gov10 down', value: single[2].down, shown: 1787.94 },
    { what: 'gov10 duration', value: single[2].dur, shown: 7.619, tol: 0.0005 },
    { what: 'gov3 coupon', value: 100 * 0.055, shown: 5.5 },
    { what: 'gov3 final', value: BOND.gov3.flows[2].cf, shown: 105.5 },
    { what: 'gov3 first', value: BOND.gov3.flows[0].cf, shown: 5.5 },
    { what: 'gov3 total', value: 5.5 * 2 + 105.5, shown: 116.5 },
    { what: 'ded units', value: 40000 / 116.5, shown: 343.35 },
    { what: 'ded cost', value: 40000 / 116.5 * BOND.gov3.price, shown: 35502.60 },
    { what: 'ded cost 4%', value: 40000 / (5.5 * 1.04 ** 2 + 5.5 * 1.04 + 105.5) * BOND.gov3.price, shown: 35299.95 },
    { what: '1y rate', value: SPOTS[0] * 100, shown: 4 },
    { what: 'ded extra', value: ded0.cost - L.price, shown: 225.73 },
    { what: 'LATER 1y change', value: (LATER.par[0] - 0.04) * 100, shown: 0.4, tol: 1e-9 },
    { what: 'LATER 10y change', value: (LATER.par[9] - 0.0483) * 100, shown: 0.2, tol: 1e-9 },
    { what: 'coupons', value: H2.units * 3 + H5.units * 4, shown: 1221.66 },
    { what: 'v2 later', value: H2.units * 103 / (1 + SL[0]), shown: 21741.31 },
    { what: 'v5 later', value: v5, shown: 13662.92 },
    { what: 'assets later', value: H2.units * 3 + H5.units * 4 + v2 + v5, shown: 36625.89 },
    { what: 'liab later', value: AMT / (1 + SL[1]) ** 2, shown: 36620.45 },
    { what: '2y spot later %', value: SL[1] * 100, shown: 4.512, tol: 0.0005 },
    { what: 'surplus later', value: assetsLater - AMT / (1 + SL[1]) ** 2, shown: 5.44 },
    { what: 'liab duration later', value: 2 / (1 + SL[1]), shown: 1.914, tol: 0.0005 },
    { what: 'bond duration later', value: durNoCash, shown: 1.978, tol: 0.0005 },
    { what: 'move 4y to 1y', value: v5 - RE.holdings[1].value, shown: 425, tol: 0.5 },
    { what: 'IM10 gov2', value: IM10.holdings[0].value, shown: 29210, tol: 0.5 },
    { what: 'IM10 gov10', value: L.price - IM10.holdings[0].value, shown: 6067, tol: 0.5 },
    { what: 'IM10 convexity', value: IM10.portfolio.convexity, shown: 17.15 },
    { what: 'IM10 up', value: sur10('parallelUp'), shown: 10.20 },
    { what: 'IM10 down', value: sur10('parallelDown'), shown: 11.41 },
    { what: 'IM10 steep', value: -sur10('steepener'), shown: 184.36 },
    { what: 'gov3 curve duration', value: D32, shown: 2.732, tol: 0.0005 },
    { what: 'all duration later', value: durLater, shown: 1.912, tol: 0.0005 },
    { what: 'reimmunise 1y', value: RE.holdings[0].value, shown: 23382.12 },
    { what: 'reimmunise 4y', value: RE.holdings[1].value, shown: 13238.33 },
    { what: 'reimmunise 1y round', value: RE.liability.price * (RE.liability.duration - m5.duration) / (m2.duration - m5.duration), shown: 23382, tol: 0.5 },
    { what: 'reimmunise 4y round', value: RE.holdings[1].value, shown: 13238, tol: 0.5 },
    { what: '1y bond duration later', value: 1 / (1 + SL[0]), shown: 0.958, tol: 0.0005 },
    { what: '4y bond duration later', value: m5.duration, shown: 3.602, tol: 0.0005 },
    { what: 'fund', value: FUND, shown: 36500 },
    { what: 'cushion', value: 36500 - AMT / (1 + z3) ** 3, shown: 1223.13 },
    { what: 'floor %', value: ((40000 / 36500) ** (1 / 3) - 1) * 100, shown: 3.10 },
    { what: 'trigger approx', value: (36500 - L.price) / (36500 * g10.curve.duration - L.price * L.duration), shown: 0.006925, tol: 0.0000005 },
    { what: 'trigger approx pts', value: triggerApprox * 100, shown: 0.69 },
    { what: 'trigger exact pts', value: trigger * 100, shown: 0.73 },
    { what: 'trigger exact 1dp', value: trigger * 100, shown: 0.7, tol: 0.05 },
    { what: 'fund up 1pt shortfall', value: -fundUp, shown: 432.66 },
    { what: 'gov10 curve dur', value: g10.curve.duration, shown: 7.619, tol: 0.0005 },
  ],
};
