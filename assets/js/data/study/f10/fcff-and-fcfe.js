// fcff-and-fcfe.js — F10 · Free cash flow to the firm and to equity. Content only; exercises are in fcff-and-fcfe.ex.js.
// Figures from case.js: MARKET, MORROW, RECAP, TAX and DERIVED.morrow (cost of capital, forecast, the two routes valued at
// 1 January 2029 with debt held at the target share of value, the 30 June bridge, the recapitalisation's APV). Every number
// is computed here and restated in `checks`.
import { MARKET, MORROW, MORROW_FORECAST, RECAP, TAX, DERIVED as D } from './case.js?v=51';
import * as DL from '../../../core/deals.js?v=51';

const f = (x, d = 1) => x.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const pc = (x, d = 2) => (x * 100).toFixed(d);

const gT = MORROW_FORECAST.terminalGrowth;
const M = D.morrow, K = M.costOfCapital, R = M.routes, F = M.forecast, B = MORROW.balance;
const ke = K.ke, kd = K.kd, wacc = K.wacc, dv = K.dv, ku = K.ku;
// year 1 of the FCFE route, rebuilt from its parts
const int1 = kd * R.debt[0], intAT1 = int1 * (1 - TAX), borrow1 = R.debt[1] - R.debt[0];
const tvE = R.values[5] - R.debt[5];
// reconciliation of the 1 January routes with the 30 June bridge
const roll = M.ev - M.evJan, claimGap = R.debt[0] - M.claims, gap = M.equity - R.equityFcff;
const halfYear = Math.sqrt(1 + wacc);
// the recapitalisation
const RC = M.recap, A = RC.apv, debtEnd = RC.debt[RC.debt.length - 1], rd = RC.rd;
const extra = A.value - M.evJan, wShield = M.evJan - A.unlevered;   // shields implied in the WACC value
// a fictional no-growth firm on which all three methods agree
const P = { ebit: 100, tax: 0.25, debt: 300, kd: 0.05, ku: 0.10 };
const pFcff = P.ebit * (1 - P.tax), pVu = pFcff / P.ku, pTs = P.tax * P.debt, pV = pVu + pTs, pE = pV - P.debt;
const pFcfe = pFcff - P.kd * P.debt * (1 - P.tax);
const pKe = P.ku + (P.ku - P.kd) * (1 - P.tax) * P.debt / pE;
const pWacc = (pE / pV) * pKe + (P.debt / pV) * P.kd * (1 - P.tax);
const pWrong = pFcfe / P.ku;
// leverage and the cost of equity: Morrow & Pike's unlevered beta relevered at a higher debt-to-equity ratio
const deHigh = 0.5, betaHigh = DL.releverBeta(K.betaU, deHigh, TAX), keHigh = DL.capm({ rf: MARKET.rf, beta: betaHigh, mrp: MARKET.mrp });
const divs = MORROW.fy2028.dps * MORROW.shares;

export default {
  slug: 'fcff-and-fcfe',
  title: 'Free cash flow to the firm and to equity',
  blurb: 'Value the equity directly from the cash left for shareholders, at the cost of equity, and see why it agrees with the enterprise route only when the debt policy is consistent. Then value a recapitalisation with adjusted present value, adding the tax shields to the value of the business without debt.',
  status: 'reviewed',
  objectives: [
    'Calculate free cash flow to equity from free cash flow to the firm, interest and net borrowing.',
    'Calculate equity value by discounting free cash flow to equity at the cost of equity, and show that it equals the enterprise value less debt when leverage is consistent.',
    'Explain why the two routes diverge when the debt policy assumed in the discount rates differs from the debt in the cash flows.',
    'Apply adjusted present value to a change in financing: the unlevered value plus the present value of the interest tax shields.',
    'Reconcile equity values calculated on different dates and with different claims.',
  ],
  prerequisites: [
    { lesson: 'f10/choosing-a-valuation-approach', why: 'The bridge from enterprise value to equity value on 30 June 2029.' },
    { lesson: 'f05/weighted-average-cost-of-capital', why: 'The WACC, the cost of equity and the after-tax cost of debt.' },
    { lesson: 'f05/capital-structure', why: 'Interest tax shields and value additivity, which adjusted present value rests on.' },
  ],
  case: 'lantern',
  concept: [
    { case: `The previous lesson valued Morrow &amp; Pike’s operations and then took off the claims ahead of the shareholders. Its independent committee wants a second opinion on the equity: value it directly, from the cash the shareholders themselves can expect. Ironbridge Capital’s bid raises a second question. A buyout firm, and some activist shareholders, would load Morrow &amp; Pike with debt; how much is the debt itself worth? (All figures fictional.)` },
    { p: `There are two cash flows a valuer can discount. <g>Free cash flow to the firm</g> (FCFF) is the cash the operations produce after tax and investment, before any payment to lenders or shareholders. Discounted at the <g>weighted average cost of capital</g>, it gives the enterprise value; subtracting debt gives equity. <g>Free cash flow to equity</g> (FCFE) is what is left for shareholders after the lenders have been paid their interest and any repayments, plus any new borrowing. Discounted at the <g>cost of equity</g>, it gives the equity value in one step.` },
    { p: 'FCFE starts from FCFF and follows the cash to the lenders. Interest is paid, but it is tax-deductible, so it costs the shareholders only interest × (1 − tax rate). New borrowing is cash the shareholders can spend; repayments are cash they cannot. So FCFE = FCFF − interest × (1 − tax rate) + net borrowing, where net borrowing is new debt raised less debt repaid.' },
    { callout: 'key', title: 'Match the cash flow to the rate', html: 'FCFF belongs to every provider of capital, so it is discounted at the WACC, the blended return they require. FCFE belongs to shareholders alone, so it is discounted at the cost of equity. Mixing them, FCFE at the WACC or FCFF at the cost of equity, gives a number that measures nothing.' },
    { h: 'When would you use FCFE?' },
    { list: [
      'When debt is part of the business, not just its financing. For a bank, deposits and loans are the raw material; there is no sensible “value of operations” before them. Banks and insurers are normally valued from cash flows to equity.',
      'When the debt is set in dollars, not as a share of value: a buyout or a recapitalisation that repays a fixed schedule. Then the leverage, and so the cost of equity, changes every year, and adjusted present value is usually cleaner.',
      'As a check. A valuation that holds together should give the same equity both ways; if it does not, the assumptions about debt are inconsistent somewhere.',
    ] },
  ],
  theory: [
    { h: 'Morrow & Pike’s rates' },
    { p: `The case sets Morrow &amp; Pike’s <g>cost of equity</g> with the CAPM: a risk-free rate of ${pc(MARKET.rf)}%, a beta of ${MORROW.beta} and a market risk premium of ${pc(MARKET.mrp, 1)}% give ${pc(MARKET.rf)}% + ${MORROW.beta} × ${pc(MARKET.mrp, 1)}% = ${pc(ke)}%. Its BBB debt costs ${pc(kd)}% before tax, ${pc(K.kdAfterTax, 3)}% after. At its target debt of ${pc(MORROW.targetDE, 0)}% of equity, debt is ${pc(dv)}% of value, and the WACC is ${pc(1 - dv)}% × ${pc(ke)}% + ${pc(dv)}% × ${pc(K.kdAfterTax, 3)}% = ${pc(wacc)}%.` },
    { p: `The cost of equity depends on the debt. Shareholders are paid after the lenders, so the more a firm borrows, the more their returns swing, and the higher the return they need. F05’s formula relevers the beta: β<sub>L</sub> = β<sub>U</sub> × (1 + (1 − t) × D/E). Morrow &amp; Pike’s unlevered beta of ${K.betaU.toFixed(3)} gives back ${MORROW.beta} at its target D/E of ${MORROW.targetDE.toFixed(2)}; at a D/E of ${deHigh.toFixed(2)} it would be ${betaHigh.toFixed(3)}, and the cost of equity ${pc(keHigh)}%. Any FCFE valuation therefore carries a debt assumption twice: once in the interest and borrowing that turn FCFF into FCFE, and once in the cost of equity. The two must describe the same balance sheet.` },
    { h: 'Two routes to the same equity' },
    { p: `The two routes agree only if they assume the same debt. The WACC is computed at a debt-to-value ratio of ${pc(dv)}%; the cost of equity of ${pc(ke)}% is the return shareholders need <i>at that leverage</i>. So the FCFE must come from a debt balance that stays at ${pc(dv)}% of the value every year. The case builds exactly that, valued on 1 January 2029 with each year’s cash at the year’s end:` },
    { ol: [
      `Value the operations at the WACC: $${f(R.values[0])} million on 1 January 2029. Roll the value forward each year: next year’s value = this year’s value × (1 + WACC) − that year’s FCFF.`,
      `Set debt at ${pc(dv)}% of each year’s value: $${f(R.debt[0])} million at the start, rising to $${f(R.debt[5])} million at the end of 2033 as the business grows.`,
      'Each year, FCFE = FCFF − cost of debt × opening debt × (1 − tax rate) + (closing debt − opening debt).',
      `Discount FCFE at ${pc(ke)}%, with a terminal equity value of the end-2033 enterprise value less the debt then: $${f(R.values[5])} − $${f(R.debt[5])} = $${f(tvE)} million.`,
    ] },
    { table: {
      caption: 'Morrow & Pike: the FCFE route with debt at the target share of value ($ million, fictional)',
      head: ['Year', 'Opening value', 'Opening debt', 'FCFF', 'Interest after tax', 'Net borrowing', 'FCFE'],
      rows: F.map((r, i) => [String(r.year), f(R.values[i]), f(R.debt[i]), f(r.fcff), `−${f(kd * R.debt[i] * (1 - TAX))}`, f(R.debt[i + 1] - R.debt[i]), f(R.fcfe[i])]),
      align: ['l', 'r', 'r', 'r', 'r', 'r', 'r'],
      foot: [['Equity value, 1 January 2029', '', '', '', '', '', f(R.equityFcfe)]],
    } },
    { p: `The FCFE route gives $${f(R.equityFcfe)} million. The FCFF route gives $${f(R.values[0])} − $${f(R.debt[0])} = $${f(R.equityFcff)} million: the same to the cent. That is not luck. When debt is a constant share of value, the WACC and the cost of equity describe the same financing, and the two routes are two ways of adding up the same cash.` },
    { callout: 'warn', title: 'Why is this not the $1,193.9 million of the last lesson?', html: `The bridge gave $${f(M.equity)} million. Two things differ, and they account for the whole $${f(gap)} million gap. <b>The date.</b> The routes value Morrow &amp; Pike on 1 January 2029; the bridge on 30 June. Half a year later the operations are worth the 1 January value × (1 + WACC)<sup>½</sup> = $${f(M.evJan)} × ${halfYear.toFixed(5)} = $${f(M.ev)} million, $${f(roll)} million more, because the first year’s cash is half a year closer. <b>The claims.</b> The routes assume debt at its target, ${pc(dv)}% of value: $${f(R.debt[0])} million. The bridge uses the claims on the balance sheet: $${f(B.debt)} million of debt less $${f(B.cash)} million of cash, plus the minority interest and pension, less the associate, $${f(M.claims)} million in all. Morrow &amp; Pike is a little less indebted than its target, which leaves the shareholders $${f(claimGap)} million more. Check: $${f(R.equityFcff)} + $${f(roll)} + $${f(claimGap)} = $${f(R.equityFcff + roll + claimGap)} million.` },
    { h: 'When the routes disagree' },
    { p: 'The routes part company whenever the debt in the cash flows is not the debt in the discount rates. The commonest case is a debt schedule fixed in dollars, as in a buyout that repays its loans from cash. As the debt falls, the shareholders’ risk falls, and the cost of equity should fall with it each year; an analyst who keeps one cost of equity throughout overstates the risk late in the forecast and understates it early. The WACC has the same problem, because its weights change every year. The answer is to stop forcing the financing into the discount rate.' },
    { p: 'Two quieter causes of disagreement are worth checking for. If the debt in the WACC is weighted at market values but the firm’s actual debt was issued long ago at a different coupon, the interest in the FCFE is not the cost of debt × debt, and the routes drift apart. And if the market value of the equity used in the WACC weights is not the value the model produces, the rates describe a different balance sheet from the one valued. Damodaran’s survey of valuation methods lists both among the conditions for the two approaches to agree.' },
    { h: 'Dates: a valuation on 30 June' },
    { p: `F05’s <g>mid-year convention</g> discounts each year’s cash flow at t − ½ because the cash arrives through the year, not on 31 December. The case does something different that also moves things by half a year: it keeps every cash flow at its year’s end but values the company on 30 June, so the first flow is ½ year away, the second 1½, and so on. That is the same as valuing on 1 January and rolling the value forward half a year at the WACC, which is why the bridge’s enterprise value is the routes’ value × ${halfYear.toFixed(5)}. Whichever convention you use, say which, and make every figure you compare sit on the same date.` },
    { h: 'What else comes between FCFF and FCFE?' },
    { p: 'Anything paid to a non-equity claimant. Preferred dividends come out, like interest (without the tax saving, since they are not deductible). For an IFRS 16 reporter whose FCFF is before rent, the lease payments come out too, both the interest and the repayment of the lease liability. FCFE is also not the same as the dividend. FCFE is what the company <i>could</i> pay its shareholders; the dividend is what it chooses to pay, and the rest piles up as cash or buys back shares.' },
    { h: 'Adjusted present value' },
    { p: `<g>Adjusted present value</g> (APV), introduced by Stewart Myers in 1974, values the business as if it had no debt and then adds the value the financing brings: APV = value without debt + present value of the interest tax shields − expected costs of financial distress. The first term discounts FCFF at the <g>unlevered cost of capital</g>, the return required on the business’s assets alone. For Morrow &amp; Pike the case removes the debt from the beta (${MORROW.beta} becomes ${K.betaU.toFixed(3)} with the F05 formula) and applies the CAPM: k<sub>u</sub> = ${pc(MARKET.rf)}% + ${K.betaU.toFixed(3)} × ${pc(MARKET.mrp, 1)}% = ${pc(ku)}%. Each year’s <g>interest tax shield</g> is tax rate × interest, and when the debt is set in dollars it is about as risky as the debt, so it is discounted at the cost of debt, as in Myers’s original APV. If instead the debt is rebalanced to stay a constant share of value, the shields rise and fall with the business and are usually discounted at k<sub>u</sub>; that is the financing the WACC and the FCFE route above assume.` },
    { p: 'APV makes the debt visible: the value of the borrowing is a line of its own, not hidden in a discount rate. Its weakness is the last term. Distress costs are real (lost customers, distracted managers, lawyers’ fees) but hard to estimate, and an APV that leaves them out always says more debt is better.' },
  ],
  formulas: [
    { id: 'ff-fcfe', name: 'Free cash flow to equity',
      tex: String.raw`FCFE_t = FCFF_t - \text{Interest}_t\,(1 - \tau) + (D_t - D_{t-1})`,
      where: [[String.raw`FCFF_t`, 'Free cash flow to the firm in year t', '$'], [String.raw`\text{Interest}_t`, 'Interest paid in year t (cost of debt × opening debt)', '$'], [String.raw`\tau`, 'Tax rate', ''], [String.raw`D_t - D_{t-1}`, 'Net borrowing: new debt less repayments', '$']],
      assumptions: 'Interest is fully deductible; no preferred dividends or other non-equity claims.' },
    { id: 'ff-routes', name: 'The two routes agree',
      tex: String.raw`E_0 = \sum_{t=1}^{N} \frac{FCFE_t}{(1+k_e)^t} + \frac{V_N - D_N}{(1+k_e)^N} = V_0 - D_0`,
      where: [[String.raw`E_0`, 'Equity value today', '$'], [String.raw`k_e`, 'Cost of equity at the target leverage', '%'], [String.raw`V_t`, 'Enterprise value at the end of year t, from FCFF at the WACC', '$'], [String.raw`D_t`, 'Debt at the end of year t, a constant share of V_t', '$']],
      assumptions: 'Debt is kept at the debt-to-value ratio used in the WACC and the cost of equity, and interest is the cost of debt × debt.' },
    { id: 'ff-apv', name: 'Adjusted present value',
      tex: String.raw`APV = \sum_{t=1}^{N} \frac{FCFF_t}{(1+k_u)^t} + \frac{TV^{u}_N}{(1+k_u)^N} + \sum_{t=1}^{N} \frac{\tau\,r_d D_{t-1}}{(1+r_d)^t} + \frac{\tau\,D_N}{(1+r_d)^N} - \text{distress costs}`,
      where: [[String.raw`k_u`, 'Unlevered cost of capital (the CAPM with the unlevered beta)', '%'], [String.raw`TV^{u}_N`, 'Terminal value of the business without debt, at k_u', '$'], [String.raw`\tau`, 'Tax rate', ''], [String.raw`r_d`, 'Cost of the debt, also used to discount its tax shields', '%'], [String.raw`D_{t-1}`, 'Debt outstanding during year t', '$'], [String.raw`\tau\,D_N`, 'Value at year N of permanent debt D_N: its shields τ r_d D_N for ever, discounted at r_d', '$']],
      assumptions: 'Debt fixed in dollars, so its shields are as risky as the debt; the debt left after year N is kept for ever; distress costs estimated separately.' },
  ],
  examples: [
    { level: 'simple', title: 'One firm, three methods', fictional: true,
      setup: `Fenwick Mills earns EBIT of $${P.ebit} million a year for ever, with no growth and no investment beyond depreciation. It pays ${pc(P.tax, 0)}% tax, has $${P.debt} million of permanent debt at ${pc(P.kd, 0)}%, and its unlevered cost of capital is ${pc(P.ku, 0)}%. Value its equity with APV, with FCFE, and with the WACC.`,
      steps: [
        `FCFF = $${P.ebit} × (1 − ${pc(P.tax, 0)}%) = $${f(pFcff, 0)} million a year. Without debt the firm is worth $${f(pFcff, 0)} ÷ ${pc(P.ku, 0)}% = $${f(pVu, 0)} million.`,
        `APV: the permanent debt’s tax shield is ${pc(P.tax, 0)}% × ${pc(P.kd, 0)}% × $${P.debt} = $${f(P.tax * P.kd * P.debt, 2)} million a year, worth $${f(P.tax * P.kd * P.debt, 2)} ÷ ${pc(P.kd, 0)}% = $${f(pTs, 0)} million. Value $${f(pV, 0)} million; equity $${f(pV, 0)} − $${P.debt} = $${f(pE, 0)} million.`,
        `FCFE: $${f(pFcff, 0)} − ${pc(P.kd, 0)}% × $${P.debt} × (1 − ${pc(P.tax, 0)}%) = $${f(pFcfe, 2)} million, with no net borrowing. At this leverage the cost of equity is k<sub>u</sub> + (k<sub>u</sub> − k<sub>d</sub>)(1 − t)D/E = ${pc(P.ku, 0)}% + ${pc(P.ku - P.kd, 0)}% × ${pc(1 - P.tax, 0)}% × ${P.debt}/${f(pE, 0)} = ${pc(pKe, 3)}%. Equity = $${f(pFcfe, 2)} ÷ ${pc(pKe, 3)}% = $${f(pFcfe / pKe, 0)} million.`,
        `WACC: ${f(pE, 0)}/${f(pV, 0)} × ${pc(pKe, 3)}% + ${P.debt}/${f(pV, 0)} × ${pc(P.kd * (1 - P.tax), 2)}% = ${pc(pWacc, 3)}%. Value $${f(pFcff, 0)} ÷ ${pc(pWacc, 3)}% = $${f(pFcff / pWacc, 0)} million; equity $${f(pFcff / pWacc - P.debt, 0)} million.`,
      ],
      answer: `Equity $${f(pE, 0)} million by all three methods.`,
      interpretation: `The methods agree because each uses the same debt and the same assumptions about its risk. Discount the FCFE at the unlevered ${pc(P.ku, 0)}% instead and the equity looks like $${f(pWrong, 1)} million, $${f(pWrong - pE, 1)} million too much: the shareholders bear the extra risk of the debt, and their rate must show it.` },
    { level: 'challenging', title: 'Morrow & Pike’s equity both ways', fictional: true,
      setup: `On 1 January 2029 Morrow &amp; Pike’s operations are worth $${f(R.values[0])} million at the ${pc(wacc)}% WACC. Its debt is kept at ${pc(dv)}% of value, its cost of debt is ${pc(kd)}% and its cost of equity ${pc(ke)}%. Its 2029 FCFF is $${f(F[0].fcff)} million and the value at the end of 2029 is $${f(R.values[1])} million. Find the 2029 FCFE, and check that the two routes give the same equity.`,
      steps: [
        `Opening debt: ${pc(dv)}% × $${f(R.values[0])} = $${f(R.debt[0])} million. Closing debt: ${pc(dv)}% × $${f(R.values[1])} = $${f(R.debt[1])} million, so net borrowing is $${f(borrow1, 2)} million.`,
        `Interest: ${pc(kd)}% × $${f(R.debt[0])} = $${f(int1, 2)} million; after tax $${f(intAT1, 2)} million.`,
        `FCFE 2029 = $${f(F[0].fcff, 2)} − $${f(intAT1, 2)} + $${f(borrow1, 2)} = $${f(R.fcfe[0], 2)} million.`,
        `Repeating for 2030–33 and adding the terminal equity of $${f(tvE)} million, all at ${pc(ke)}%, gives $${f(R.equityFcfe)} million. The FCFF route: $${f(R.values[0])} − $${f(R.debt[0])} = $${f(R.equityFcff)} million.`,
      ],
      answer: `$${f(R.equityFcfe)} million both ways on 1 January 2029.`,
      interpretation: `Shareholders receive a little less than the FCFF each year, because interest outweighs new borrowing, and they discount it at a higher rate; and at the end of 2033 they receive the value of the business less the debt then outstanding, $${f(tvE)} million. The agreement is the test that the debt assumptions hang together. To compare with the bridge’s $${f(M.equity)} million, move to 30 June and use the actual claims.` },
    { level: 'applied', title: 'A $300 million recapitalisation', fictional: true,
      setup: `An activist shareholder proposes that Morrow &amp; Pike borrow $${RECAP.borrow} million at the start of 2029 and use it to buy back shares. After the borrowing the company would be rated one notch lower, BBB−, and the case assumes all its debt, the existing $${f(B.debt, 0)} million refinanced with the new, costs ${pc(MARKET.rf)}% + ${pc(RECAP.spread)}% = ${pc(rd)}%. Debt of $${f(RC.debt[0], 0)} million would be repaid at $${RECAP.repay} million a year from 2029 to 2033 and the remaining $${f(debtEnd, 0)} million kept for good. Value the business on 1 January 2029 with APV.`,
      table: { head: ['Year', 'Debt during the year', 'Tax shield (25% × ' + pc(rd) + '% × debt)'], rows: F.map((r, i) => [String(r.year), f(RC.debt[i], 0), f(A.shields[i], 2)]), align: ['l', 'r', 'r'] },
      steps: [
        `Value without debt: FCFF at k<sub>u</sub> = ${pc(ku)}%, with a terminal value of $${f(F[4].fcff)} × ${(1 + gT).toFixed(2)} ÷ (${pc(ku)}% − ${pc(gT, 0)}%) = $${f(RC.tvUnlevered)} million. Present value: $${f(A.pvFcff)} + $${f(A.pvTv)} = $${f(A.unlevered)} million.`,
        `Tax shields 2029–33 (table), discounted at ${pc(rd)}%: $${f(A.pvShields, 2)} million.`,
        `The $${f(debtEnd, 0)} million kept after 2033 shields ${pc(TAX, 0)}% × ${pc(rd)}% × $${f(debtEnd, 0)} = $${f(TAX * rd * debtEnd, 2)} million a year for ever, worth ${pc(TAX, 0)}% × $${f(debtEnd, 0)} = $${f(TAX * debtEnd, 2)} million at the end of 2033 and $${f(A.pvShieldTv, 2)} million today.`,
        `APV = $${f(A.unlevered)} + $${f(A.pvShields, 2)} + $${f(A.pvShieldTv, 2)} = $${f(A.value)} million, of which $${f(A.taxShields)} million is tax shields.`,
      ],
      answer: `$${f(A.value)} million on 1 January 2029, before any costs of financial distress.`,
      interpretation: `At its target leverage the WACC route values the business at $${f(M.evJan)} million on the same date, $${f(wShield)} million more than without debt: that is the value of the tax shields the WACC implies. The recapitalisation’s shields are worth $${f(A.taxShields)} million, so it adds about $${f(A.taxShields)} − $${f(wShield)} = $${f(extra)} million. The comparison is approximate, because the WACC rests on F05’s relevering formula, which treats the debt as riskless, while APV discounts fixed-dollar shields at the cost of debt. Whether that is worth having depends on the term APV has not yet filled in: a BBB− company with $${f(RC.debt[0], 0)} million of debt, ${(RC.debt[0] / MORROW.fy2028.ebitda).toFixed(1)} times its FY2028 EBITDA, has a real chance of distress in a bad year, and its customers and suppliers know it.` },
  ],
  demo: [
    { widget: 'ff-apv', intro: 'Change how much Morrow & Pike borrows, how fast it repays and the spread it pays. The tax shields rise with the debt; the APV has no term for distress, so it never stops rising: that is the judgement left to you.' },
  ],
  mistakes: [
    { title: 'Discounting FCFE at the WACC', html: 'FCFE is the shareholders’ cash; it needs the shareholders’ rate. At the lower WACC the equity is overstated, and the overstatement grows with leverage.' },
    { title: 'Leaving out net borrowing', html: 'A growing firm that keeps its debt ratio borrows more each year, and that cash is available to shareholders. Dropping it understates FCFE; adding borrowing that the WACC did not assume overstates it.' },
    { title: 'A fixed debt schedule with a constant cost of equity', html: 'If the debt is repaid on a schedule, leverage falls and so should the cost of equity. Holding it constant makes FCFE and FCFF disagree. Use APV, or let the rates change year by year.' },
    { title: 'Comparing equity values from different dates and claims', html: `Morrow &amp; Pike’s routes give $${f(R.equityFcff)} million on 1 January with target debt; the bridge gives $${f(M.equity)} million on 30 June with actual claims. Each is right for what it values: the routes, a company with its debt at target and no other claims; the bridge, the company as it stands. Roll values to one date and use one set of claims before comparing.` },
    { title: 'An APV with no distress costs', html: 'Tax shields grow with every dollar borrowed. Without an estimate of expected distress costs, APV always recommends more debt, which is how firms end up in the last lesson of this module.' },
  ],
  application: [
    { p: '<b>Banks and insurers.</b> Analysts value banks from cash flows to equity (dividends and the capital they can release) at the cost of equity, because borrowing is how a bank makes money, not just how it is financed.' },
    { p: `<b>Payout policy.</b> Morrow &amp; Pike paid $${MORROW.fy2028.dps.toFixed(2)} a share in FY2028, $${f(divs)} million on ${MORROW.shares} million shares, while the route above puts its 2029 FCFE at $${f(R.fcfe[0])} million. The gap is cash it could return and is keeping, or using to buy back shares. An activist reads a gap like that as an argument for a higher payout or a recapitalisation; a cautious board reads it as a cushion.` },
    { p: '<b>Buyouts.</b> A private-equity fund borrows a fixed amount and repays it from cash. Its model follows the cash to equity year by year and measures the return on its own money; the leveraged-buyout lesson in module 3 works through Ironbridge’s plan for Morrow &amp; Pike that way.' },
    { p: '<b>Project and acquisition finance.</b> When the debt is sized in dollars (a loan for a power station, the debt raised for a takeover) APV shows the value of the financing, and of any subsidised loan, separately from the value of the project.' },
    { case: `The committee notes three things. Valued directly, the equity matches the enterprise route, so the DCF’s debt assumptions are consistent. The $${f(gap)} million difference from the bridge is the date and the actual claims, not an error. And a $${RECAP.borrow} million recapitalisation would add about $${f(extra)} million of tax shields before distress costs: real, but small beside the premiums the bidders are offering.` },
  ],
  summary: [
    'FCFE = FCFF − interest × (1 − t) + net borrowing: the cash left for shareholders.',
    'Discount FCFF at the WACC and FCFE at the cost of equity; never mix them.',
    `The two routes give the same equity when debt is kept at the leverage the rates assume: $${f(R.equityFcff)} million for Morrow &amp; Pike on 1 January 2029.`,
    `Equity values on different dates with different claims differ for those reasons: rolling to 30 June adds $${f(roll)} million and the actual claims another $${f(claimGap)} million, giving the bridge’s $${f(M.equity)} million.`,
    'With a fixed debt schedule, use adjusted present value: unlevered value + present value of tax shields − expected distress costs.',
    `The $${RECAP.borrow} million recapitalisation’s APV is $${f(A.value)} million, including $${f(A.taxShields)} million of tax shields.`,
  ],
  glossary: [
    { term: 'Free cash flow to equity', def: 'The cash a business generates for its shareholders after operating costs, taxes, investment, interest (after tax) and debt repayments, plus any new borrowing: FCFF − interest × (1 − t) + net borrowing.' },
    { term: 'Net borrowing', def: 'New debt raised during a period less debt repaid; positive net borrowing adds to the cash available to shareholders.' },
    { term: 'Adjusted present value', def: 'A valuation that adds the value of financing effects to the value of the business as if it had no debt: unlevered value + present value of interest tax shields − expected costs of financial distress. Abbreviated APV.' },
    { term: 'Unlevered cost of capital', def: 'The return investors require on a business’s assets alone, as if it had no debt; usually the CAPM with the unlevered beta. It discounts free cash flow to the firm in adjusted present value.' },
    { term: 'Recapitalisation', def: 'A change in a company’s mix of debt and equity without a change in its operations, such as borrowing to buy back shares or pay a special dividend.' },
  ],
  references: [
    { text: 'Myers, S. C. (1974). “Interactions of Corporate Financing and Investment Decisions: Implications for Capital Budgeting”. <i>Journal of Finance</i>, 29(1), 1–25.', url: 'https://econpapers.repec.org/RePEc:bla:jfinan:v:29:y:1974:i:1:p:1-25', checked: '2026-12-18' },
    { text: 'Damodaran, A. (2006). <i>Valuation Approaches and Metrics: A Survey of the Theory and Evidence</i>. Stern School of Business, New York University (the conditions under which firm and equity valuations agree; adjusted present value).', url: 'https://pages.stern.nyu.edu/~adamodar/pdfiles/papers/valuesurvey.pdf', checked: '2026-12-18' },
    { text: 'Myers, S. C. &amp; Read, J. A. (2018). “Real Options, Taxes and Financial Leverage”. Working paper, 30 March 2018 (adjusted present value as the present value of unlevered cash flows plus the present value of interest tax shields).', url: 'https://cfr.ivo-welch.org/published/papers/myers-read.pdf', checked: '2026-12-18' },
  ],
  checks: [
    { what: 'cost of equity, %', value: (MARKET.rf + MORROW.beta * MARKET.mrp) * 100, shown: 9.78, tol: 0.005 },
    { what: 'after-tax cost of debt, %', value: kd * (1 - 0.25) * 100, shown: 4.673, tol: 0.0005 },
    { what: 'debt to value, %', value: 0.15 / 1.15 * 100, shown: 13.04, tol: 0.005 },
    { what: 'WACC, %', value: ((1 - dv) * ke + dv * kd * (1 - TAX)) * 100, shown: 9.11, tol: 0.005 },
    { what: 'equity weight, %', value: (1 - dv) * 100, shown: 86.96, tol: 0.005 },
    { what: 'unlevered beta', value: MORROW.beta / (1 + (1 - TAX) * MORROW.targetDE), shown: 0.809, tol: 0.0005 },
    { what: 'unlevered cost of capital, %', value: (MARKET.rf + K.betaU * MARKET.mrp) * 100, shown: 9.28, tol: 0.005 },
    { what: 'value on 1 January (WACC route), $m', value: DL.dcf({ flows: F.map((r) => r.fcff), rate: wacc, tv: M.tv }).value, shown: 1266.5, tol: 0.05 },
    { what: 'opening debt at target, $m', value: dv * R.values[0], shown: 165.2, tol: 0.05 },
    { what: 'end-2029 value = V0 × (1 + WACC) − FCFF', value: R.values[0] * (1 + wacc) - F[0].fcff, shown: 1312.5, tol: 0.05 },
    { what: 'closing 2029 debt, $m', value: dv * R.values[1], shown: 171.2, tol: 0.05 },
    { what: 'net borrowing 2029, $m', value: dv * (R.values[1] - R.values[0]), shown: 6.00, tol: 0.005 },
    { what: 'interest 2029, $m', value: kd * dv * R.values[0], shown: 10.29, tol: 0.005 },
    { what: 'interest after tax 2029, $m', value: kd * dv * R.values[0] * 0.75, shown: 7.72, tol: 0.005 },
    { what: 'FCFE 2029, $m', value: F[0].fcff - kd * dv * R.values[0] * 0.75 + dv * (R.values[1] - R.values[0]), shown: 67.70, tol: 0.005 },
    { what: 'FCFF 2029, $m', value: F[0].nopat + F[0].da - F[0].capex - F[0].dNwc, shown: 69.42, tol: 0.005 },
    { what: 'end-2033 value, $m', value: R.values[5], shown: 1487.9, tol: 0.05 },
    { what: 'end-2033 debt, $m', value: dv * R.values[5], shown: 194.1, tol: 0.05 },
    { what: 'terminal equity, $m', value: R.values[5] * (1 - dv), shown: 1293.9, tol: 0.05 },
    { what: 'equity by FCFE at ke, $m', value: DL.dcf({ flows: R.fcfe, rate: ke, tv: R.values[5] * (1 - dv) }).value, shown: 1101.3, tol: 0.05 },
    { what: 'equity by FCFF less debt, $m', value: R.values[0] * (1 - dv), shown: 1101.3, tol: 0.05 },
    { what: 'bridge equity on 30 June, $m', value: M.equity, shown: 1193.9, tol: 0.05 },
    { what: 'gap between bridge and routes, $m', value: M.equity - R.values[0] * (1 - dv), shown: 92.6, tol: 0.05 },
    { what: 'half-year factor', value: Math.pow(1 + wacc, 0.5), shown: 1.04458, tol: 0.000005 },
    { what: 'EV rolled to 30 June, $m', value: R.values[0] * Math.pow(1 + wacc, 0.5), shown: 1322.9, tol: 0.05 },
    { what: 'roll-forward gain, $m', value: R.values[0] * (Math.pow(1 + wacc, 0.5) - 1), shown: 56.5, tol: 0.05 },
    { what: 'actual net claims, $m', value: B.debt - B.cash + B.minorities + B.pensionAfterTax - B.associates, shown: 129.0, tol: 0.05 },
    { what: 'target debt less actual claims, $m', value: dv * R.values[0] - (B.debt - B.cash + B.minorities + B.pensionAfterTax - B.associates), shown: 36.2, tol: 0.05 },
    { what: 'reconciliation sum, $m', value: R.values[0] * (1 - dv) + R.values[0] * (Math.pow(1 + wacc, 0.5) - 1) + dv * R.values[0] - M.claims, shown: 1193.9, tol: 0.05 },
    { what: 'recap rate, %', value: (MARKET.rf + RECAP.spread) * 100, shown: 6.53, tol: 0.005 },
    { what: 'recap opening debt, $m', value: B.debt + RECAP.borrow, shown: 460, tol: 1e-9 },
    { what: 'recap debt after five repayments, $m', value: B.debt + RECAP.borrow - 5 * RECAP.repay, shown: 260, tol: 1e-9 },
    { what: 'first-year shield, $m', value: 0.25 * 0.0653 * 460, shown: 7.51, tol: 0.005 },
    { what: 'last-year shield, $m', value: 0.25 * 0.0653 * 300, shown: 4.90, tol: 0.005 },
    { what: 'unlevered terminal value, $m', value: F[4].fcff * 1.03 / (ku - 0.03), shown: 1448.7, tol: 0.05 },
    { what: 'PV of unlevered FCFF, $m', value: F.reduce((s, r, i) => s + r.fcff / (1 + ku) ** (i + 1), 0), shown: 303.1, tol: 0.05 },
    { what: 'PV of unlevered TV, $m', value: RC.tvUnlevered / (1 + ku) ** 5, shown: 929.6, tol: 0.05 },
    { what: 'unlevered value, $m', value: A.pvFcff + A.pvTv, shown: 1232.6, tol: 0.05 },
    { what: 'PV of shields 2029–33, $m', value: [460, 420, 380, 340, 300].reduce((s, d, i) => s + 0.25 * 0.0653 * d / 1.0653 ** (i + 1), 0), shown: 26.10, tol: 0.005 },
    { what: 'permanent shield a year, $m', value: 0.25 * 0.0653 * 260, shown: 4.24, tol: 0.005 },
    { what: 'permanent shields at end-2033, $m', value: 0.25 * 260, shown: 65.00, tol: 1e-9 },
    { what: 'PV of permanent shields, $m', value: 0.25 * 260 / 1.0653 ** 5, shown: 47.38, tol: 0.005 },
    { what: 'APV, $m', value: A.unlevered + A.pvShields + A.pvShieldTv, shown: 1306.1, tol: 0.05 },
    { what: 'tax shields in APV, $m', value: A.pvShields + A.pvShieldTv, shown: 73.5, tol: 0.05 },
    { what: 'APV less WACC value, $m', value: A.value - R.values[0], shown: 39.7, tol: 0.05 },
    { what: 'WACC value less unlevered value (shields implied in the WACC), $m', value: R.values[0] - A.unlevered, shown: 33.8, tol: 0.05 },
    { what: 'recap shields less WACC-implied shields, $m', value: A.taxShields - (R.values[0] - A.unlevered), shown: 39.7, tol: 0.05 },
    { what: 'recap tax shields, $m', value: A.pvShields + A.pvShieldTv, shown: 73.5, tol: 0.05 },
    { what: 'equity at end-2033 on the FCFE route, $m', value: R.values[5] - R.debt[5], shown: 1293.9, tol: 0.05 },
    { what: 'Morrow & Pike existing debt, $m', value: B.debt, shown: 160, tol: 1e-9 },
    { what: 'recap debt / FY2028 EBITDA', value: 460 / MORROW.fy2028.ebitda, shown: 3.6, tol: 0.05 },
    { what: 'relevered beta at D/E 0.5', value: 0.9 / 1.1125 * (1 + 0.75 * 0.5), shown: 1.112, tol: 0.0005 },
    { what: 'cost of equity at D/E 0.5, %', value: (0.0483 + 0.9 / 1.1125 * 1.375 * 0.055) * 100, shown: 10.95, tol: 0.005 },
    { what: 'FY2028 dividends, $m', value: 0.75 * 40, shown: 30.0, tol: 1e-9 },
    { what: 'Fenwick FCFF', value: pFcff, shown: 75, tol: 1e-9 },
    { what: 'Fenwick unlevered value', value: 75 / 0.10, shown: 750, tol: 1e-9 },
    { what: 'Fenwick shield a year', value: 0.25 * 0.05 * 300, shown: 3.75, tol: 1e-9 },
    { what: 'Fenwick PV of shields', value: 3.75 / 0.05, shown: 75, tol: 1e-9 },
    { what: 'Fenwick APV', value: pV, shown: 825, tol: 1e-9 },
    { what: 'Fenwick equity', value: pE, shown: 525, tol: 1e-9 },
    { what: 'Fenwick FCFE', value: 75 - 15 * 0.75, shown: 63.75, tol: 1e-9 },
    { what: 'Fenwick cost of equity, %', value: (0.10 + 0.05 * 0.75 * 300 / 525) * 100, shown: 12.143, tol: 0.0005 },
    { what: 'Fenwick equity by FCFE', value: pFcfe / pKe, shown: 525, tol: 1e-6 },
    { what: 'Fenwick WACC, %', value: pWacc * 100, shown: 9.091, tol: 0.0005 },
    { what: 'Fenwick value by WACC', value: 75 / pWacc, shown: 825, tol: 1e-6 },
    { what: 'Fenwick wrong equity at ku', value: 63.75 / 0.10, shown: 637.5, tol: 1e-9 },
    { what: 'Fenwick overstatement', value: 63.75 / 0.10 - 525, shown: 112.5, tol: 1e-9 },
  ],
};
