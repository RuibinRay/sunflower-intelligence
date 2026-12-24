// private-credit.js — F11 · Private credit. Content only; exercises are in private-credit.ex.js.
// Figures from case.js: TERN (Tern Direct Lending Fund II: its typical loan, F09's default and recovery rates, the
// fund's leverage, fees and portfolio), SHORT_RATE (F09's 3.85% benchmark), NORTHFIELD and DERIVED.tern (the loan's
// yield, expected loss, levered and unlevered fund returns, the floor case). Stress cases (the Federal Reserve note's
// 33% recovery, a 0.5% base rate) are run here with core/alts.js on the case's own inputs. Every printed number is
// restated in `checks`, most by an independent re-computation.
import { TERN, NORTHFIELD, SHORT_RATE, DERIVED as D } from './case.js?v=50';
import * as AL from '../../../core/alts.js?v=50';

const f0 = (x) => x.toLocaleString('en-US', { maximumFractionDigits: 0 });
const f1 = (x) => x.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const f2 = (x) => x.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const pc = (x, d = 2) => (x * 100).toFixed(d);

const T = TERN, L = T.loan, F = T.fund, Td = D.tern, ly = Td.loan, lev = Td.levered, un = Td.unlevered;
const pcCls = NORTHFIELD.classes.find((c) => c.id === 'privateCredit');
const pcHeld = pcCls.actual * NORTHFIELD.total, pcPolicy = pcCls.policy * NORTHFIELD.total;
const maxDrop = 1 - 5.0 / 6.25;        // EBITDA can fall this far before net debt ÷ EBITDA passes the covenant
// the floor: a base rate of 0.5%, with and without the 1% floor
const fl = Td.floorBinds, noFl = AL.loanYield({ ...L, base: 0.005, floor: 0 });
// the Federal Reserve note's recovery (about 33% for direct loans) in place of F09's 65%
const FED_REC = 0.33;
const el33 = AL.expectedLoss({ pd: T.pd, recovery: FED_REC });
const lev33 = AL.creditFundReturn({ assetYield: ly.effective, loss: el33, leverage: F.leverage, costOfLeverage: F.costOfLeverage, fees: F.fees, expenses: F.expenses });
const un33 = AL.creditFundReturn({ assetYield: ly.effective, loss: el33, leverage: 0, costOfLeverage: 0, fees: F.fees, expenses: F.expenses });
const hurdleTop = F.fees.hurdle / (1 - F.fees.incentive);

export default {
  slug: 'private-credit',
  title: 'Private credit',
  blurb: 'Loans made and held by funds rather than banks: why the market grew, what a floating-rate unitranche loan yields, what defaults cost, and how fund leverage and fees turn the loans’ yield into an investor’s return.',
  status: 'reviewed',
  objectives: [
    'Explain what private credit and direct lending are, why the market grew after 2008, and who borrows from it.',
    'Calculate a floating-rate loan’s coupon with a floor and its yield to an expected life when it is bought at a discount.',
    'Calculate the expected loss on a loan portfolio from default and recovery rates, and the asset return it leaves.',
    'Calculate a credit fund’s net return from its loans’ yield, its leverage, its management and incentive fees and its expenses.',
    'Assess the risks of a private-credit fund: covenants, recoveries, borrowers’ interest cover, leverage and valuation.',
  ],
  prerequisites: [
    { lesson: 'f09/credit-risk', why: 'Default probabilities, recovery rates and expected loss are used here as defined there.' },
    { lesson: 'f09/floating-and-inflation-linked', why: 'A direct loan is priced like a floating-rate note, with a discount margin.' },
    { lesson: 'f10/leveraged-buyouts', why: 'Most direct loans finance buyouts like the one followed there.' },
  ],
  case: 'lantern',
  concept: [
    { case: `Northfield holds $${f0(pcHeld)} million of private credit, ${pc(pcCls.actual, 1)}% of its $${f0(NORTHFIELD.total)} million, against a policy weight of ${pc(pcCls.policy, 0)}% ($${f0(pcPolicy)} million), with $${f0(pcCls.unfunded)} million committed but not yet called. Its largest holding is a $${f0(T.northfield)} million commitment to ${T.name}, a ${T.vintage} fund of $${f0(T.size)} million that lends to companies owned by buyout sponsors; Northfield’s stake has a NAV of $${f1(T.navNorthfield)} million. The investment committee asks what Tern’s return is made of, how much of it comes from the fund’s own borrowing, and what would happen to it if defaults rose or interest rates fell. (Tern and its loans are fictional.)` },
    { h: 'Loans without a bank' },
    { p: `Private credit is lending by funds and other non-bank investors, negotiated directly with the borrower and usually held until it is repaid. Its largest part is <g>direct lending</g>: loans to mid-sized companies, most of them owned by private-equity sponsors, which before 2008 would have come from a bank or been sold to many investors as a syndicated loan. A Federal Reserve note put the market at nearly $1.7 trillion by mid-2023, about half of it direct lending, and described the loans as generally senior secured and floating rate. Borrowers pay a premium for the speed and certainty of a deal with one lender or a small group, and some cannot get enough funding from heavily regulated banks.` },
    { p: 'Block, Jang, Kaplan and Schulze surveyed the managers of private debt funds in the United States and Europe. They describe a market that grew as tighter bank regulation after the 2007–09 financial crisis pushed corporate lending outside banks. The funds raise commitments through closed-end funds like the buyout funds of <i>Private equity</i>, and lend directly to middle-market companies. Compared with banks, they lend more relative to a borrower’s earnings, charge higher rates, use less leverage themselves, monitor their borrowers more often, and lend against cash flow rather than against assets. Private-equity sponsors matter to them: the survey found that sponsors help with the quality and sourcing of deals.' },
    { h: 'The unitranche loan' },
    { p: `A leveraged buyout used to be financed with several layers of debt: a senior bank loan, then junior or mezzanine debt at a higher rate. A <g>unitranche loan</g> replaces the layers with one loan from one lender or a small club, at a single blended rate. It costs more than a senior loan alone, but the sponsor negotiates with one party and can close quickly. Tern’s loans are typical: senior secured unitranche loans of about ${L.leverage} to companies with EBITDA of about $${f0(T.portfolio.avgEbitda)} million, all of them backed by sponsors.` },
    { table: {
      caption: `${T.name}: the fund and its typical loan (fictional)`,
      head: ['Item', 'Value'],
      rows: [
        ['Fund size; Northfield’s commitment', `$${f0(T.size)} million; $${f0(T.northfield)} million`],
        ['Loans; largest; sponsor-backed', `${T.portfolio.loans}; ${pc(T.portfolio.largest, 1)}% of the fund; ${pc(T.portfolio.sponsorBacked, 0)}%`],
        ['Coupon', `base rate (${pc(SHORT_RATE)}%, floor ${pc(L.floor, 0)}%) + ${pc(L.spread)}%, paid quarterly`],
        ['Price at issue', `${f0(100 - L.oid)} (an original issue discount of ${f0(L.oid)} points)`],
        ['Expected life', `${L.life} years`],
        ['Borrower’s leverage; interest cover', `${L.leverage}; ${f2(L.interestCover)}×`],
        ['Covenant', L.covenant],
        ['Default rate a year; recovery', `${pc(T.pd, 1)}%; ${pc(T.recovery, 0)}% (F09’s B rating, senior secured loans)`],
        ['Fund leverage', `${f1(F.leverage)} × equity, ${F.facility}, at base + ${pc(F.costSpread)}%`],
        ['Fees', `${pc(F.fees.mgmt)}% a year on assets; ${pc(F.fees.incentive, 0)}% incentive fee over a ${pc(F.fees.hurdle, 0)}% hurdle, full catch-up; expenses ${pc(F.expenses, 1)}%`],
      ],
      align: ['l', 'l'],
    } },
  ],
  theory: [
    { h: 'What the loan yields' },
    { p: `A direct loan is a private <g>floating-rate note</g>. Its coupon is the base rate plus a fixed spread, reset each quarter, with an <g>interest-rate floor</g> under the base rate. With the base at ${pc(SHORT_RATE)}%, above Tern’s ${pc(L.floor, 0)}% floor, the coupon is ${pc(SHORT_RATE)}% + ${pc(L.spread)}% = ${pc(ly.coupon)}%. The lender also buys the loan at ${f0(ly.price)}, below its face value: an <g>original issue discount</g> of ${f0(L.oid)} points, which the borrower repays at par. Spread over the loan’s life, the discount is extra yield.` },
    { p: `How much extra depends on how long the loan lasts. Direct loans are often repaid before they mature, when the borrower is sold or refinances, so lenders quote a yield to an expected life, here ${L.life} years. Solving for the quarterly rate that prices the coupons and the repayment at ${f0(ly.price)} gives ${pc(ly.yield)}% a year, compounded quarterly, or ${pc(ly.effective)}% as an effective annual rate. A quick approximation adds the discount spread evenly over the life: ${pc(ly.coupon)}% + ${f0(L.oid)}% ÷ ${L.life} = ${pc(ly.approx)}%. The yield’s margin over the base rate, ${pc(ly.spreadOverBase)}%, is the loan’s <g>discount margin</g> in F09’s sense: the spread plus the discount’s share.` },
    { p: `The floor matters when rates are low. If the base rate fell to 0.5%, Tern’s coupon would be ${pc(L.floor, 0)}% + ${pc(L.spread)}% = ${pc(fl.coupon)}% rather than ${pc(noFl.coupon)}%, and its yield ${pc(fl.yield)}% rather than ${pc(noFl.yield)}% (nominal, quarterly). Floating rates cut both ways. When base rates rise, lenders earn more, but borrowers with ${L.leverage} of debt pay more. The Federal Reserve note put the average interest cover of private-credit borrowers at about 2.0×, and falling, against about 2.7× in 2023 for borrowers in the leveraged loan market.` },
    { p: `What is the ${pc(ly.spreadOverBase)}% over the base rate paid for? Expected defaults take ${pc(Td.expectedLoss, 3)} points of it (below). The other ${pc(ly.spreadOverBase - Td.expectedLoss)} points pay for what the lender gives up and does: it cannot sell the loan quickly, it must find, negotiate and monitor each loan itself, and it bears the risk that losses turn out worse than expected. Whether that is generous is the question an investor in a credit fund has to answer, and it can only be answered after fees, which take a large share of it.` },
    { h: 'What defaults cost' },
    { p: `A loan’s yield is what it pays if nothing goes wrong. Some borrowers will default, and the lender then recovers only part of what it is owed. The <g>expected loss</g> a year is the <g>probability of default</g> times the <g>loss given default</g>, which is one minus the <g>recovery rate</g>. Tern’s loans are rated like F09’s B borrowers, with a ${pc(T.pd, 1)}% chance of default a year, and are assumed to recover ${pc(T.recovery, 0)}%, the F09 rate for senior secured loans: an expected loss of ${pc(T.pd, 1)}% × ${pc(1 - T.recovery, 0)}% = ${pc(Td.expectedLoss, 3)}% a year. The loans’ return after expected losses is ${pc(ly.effective)}% − ${pc(Td.expectedLoss, 3)}% = ${pc(lev.asset)}%.` },
    { p: `The recovery assumption is doing a lot of work. The Federal Reserve note estimated that a defaulted direct loan was worth about 33% of its face value, against 52% for syndicated loans and 39% for high-yield bonds. At a ${pc(FED_REC, 0)}% recovery Tern’s expected loss would be ${pc(T.pd, 1)}% × ${pc(1 - FED_REC, 0)}% = ${pc(el33, 3)}%, nearly twice as much, and the loans’ return after losses ${pc(ly.effective - el33)}%.` },
    { p: 'An expected loss is an average over good years and bad. Defaults cluster in recessions, when recoveries also tend to be lower, so a bad year can cost a lender several times the average while a good year costs almost nothing. F09’s <i>Credit risk</i> calls the gap unexpected loss; it is the reason a credit fund’s investors want a margin well above the expected loss, and the reason leverage on top of the loans needs care.' },
    { h: 'Fund leverage and fees' },
    { p: `Tern borrows from two banks against the value of its loans, a <g>NAV facility</g>, at the base rate plus ${pc(F.costSpread)}% = ${pc(F.costOfLeverage)}%. With $${f1(F.leverage)} of borrowing for each dollar of investors’ equity, the return on equity before fees is the loans’ return plus the leverage times the margin between the loans’ return and the cost of borrowing:` },
    { math: String.raw`r_{\text{equity}} = r_a + L\,(r_a - c) = ${pc(lev.asset)}\% + ${f1(F.leverage)} \times (${pc(lev.asset)}\% - ${pc(F.costOfLeverage)}\%) = ${pc(lev.levered)}\%` },
    { p: `The fees then come off. The ${pc(F.fees.mgmt)}% management fee is charged on assets, so with leverage it is ${pc(lev.mgmt)}% of equity; expenses take ${pc(lev.expenses, 1)}%. That leaves ${pc(lev.preIncentive)}% before the incentive fee. Because this is above the ${pc(F.fees.hurdle, 0)}% hurdle and beyond the catch-up (which ends at ${pc(F.fees.hurdle, 0)}% ÷ ${f1(1 - F.fees.incentive)} = ${pc(hurdleTop)}%), the manager takes ${pc(F.fees.incentive, 0)}% of the whole return, ${pc(lev.incentive)}%, and investors get ${pc(lev.net)}%.` },
    { table: {
      caption: 'Tern’s return a year, with and without fund leverage (fictional; % of equity)',
      head: ['Step', `Leverage ${f1(F.leverage)}×`, 'No leverage'],
      rows: [
        ['Loans’ yield (effective)', pc(ly.effective), pc(ly.effective)],
        ['− expected loss', pc(Td.expectedLoss, 3), pc(Td.expectedLoss, 3)],
        ['= return on the loans', pc(lev.asset), pc(un.asset)],
        ['Return on equity before fees', pc(lev.levered), pc(un.levered)],
        ['− management fee', pc(lev.mgmt), pc(un.mgmt)],
        ['− expenses', pc(lev.expenses), pc(un.expenses)],
        ['− incentive fee', pc(lev.incentive), pc(un.incentive)],
        ['<b>= net return to investors</b>', `<b>${pc(lev.net)}</b>`, `<b>${pc(un.net)}</b>`],
        ['Fees and expenses (points of return)', pc(lev.feeLoad), pc(un.feeLoad)],
      ],
      align: ['l', 'r', 'r'],
    } },
    { p: `Leverage adds ${pc(Td.leverageAdds)} points to the net return, and nearly doubles the fees: ${pc(lev.feeLoad)} points against ${pc(un.feeLoad)}. It also doubles the effect of any extra loss on investors’ equity. The survey by Block and co-authors found that the funds themselves use less leverage than banks do; Tern’s ${f1(F.leverage)} times equity is modest by bank standards but turns a ${pc(el33 - Td.expectedLoss)}-point rise in expected losses into a ${pc(lev.net - lev33.net)}-point fall in investors’ net return (${pc(lev33.net)}% at a ${pc(FED_REC, 0)}% recovery).` },
    { h: 'Covenants and what can go wrong' },
    { p: `Tern’s loans carry a <g>maintenance covenant</g>: the borrower’s net debt must stay at or below 6.25 times EBITDA, tested every quarter. At ${L.leverage} today, EBITDA can fall ${pc(maxDrop, 0)}% (5.0 ÷ 6.25 = ${f2(1 - maxDrop)}) before the covenant is broken, at which point the lender can renegotiate the loan, raise its price or demand repayment, long before a default. A <g>covenant-lite</g> loan has no such test, only <g>incurrence covenants</g> checked when the borrower acts, for example by borrowing more. The Federal Reserve note reported industry commentary that some recent private deals have no financial maintenance covenants at all, as private lenders compete with banks to finance large companies, and the survey by Block and co-authors found that lenders rely on negative covenants and on renegotiating when a financial covenant is broken.` },
    { p: 'The International Monetary Fund’s April 2024 Global Financial Stability Report called private credit a rapidly growing asset class that now rivals other major credit markets in size. It listed its vulnerabilities: valuations that are infrequent and may be subjective, several layers of leverage (in the borrowers, the funds and the funds’ investors), relatively fragile borrowers, unclear links between participants, and a growing share of semi-liquid vehicles that offer investors withdrawals. For an endowment the most immediate is valuation: a loan fund’s NAV is set by models rather than prices, so its returns look smoother than a traded loan index’s. <i>Smoothed returns, survivorship and selection bias</i> shows how to correct for that.' },
  ],
  formulas: [
    { id: 'pc-coupon', name: 'Coupon and yield of a floating-rate loan with a floor',
      tex: String.raw`c = \max(b, f) + s, \qquad P = \sum_{k=1}^{mN} \frac{100\,c/m}{(1 + y/m)^k} + \frac{100}{(1 + y/m)^{mN}}, \qquad y \approx c + \frac{\text{OID}}{N}`,
      where: [[String.raw`b`, 'Base (reference) rate', ''], [String.raw`f`, 'Floor on the base rate', ''], [String.raw`s`, 'Spread', ''], [String.raw`c`, 'Coupon rate', ''], [String.raw`P`, 'Price paid (100 − original issue discount)', 'per 100'], [String.raw`m`, 'Payments a year', ''], [String.raw`N`, 'Expected life', 'years'], [String.raw`y`, 'Yield to the expected life, compounded m times a year', ''], [String.raw`\text{OID}`, 'Original issue discount, as a fraction of par', '']],
      assumptions: 'The base rate stays where it is for the loan’s life, and the loan is repaid at par at the end of the expected life.' },
    { id: 'pc-el', name: 'Expected loss and the return on the loans',
      tex: String.raw`\text{EL} = \text{PD} \times (1 - R), \qquad r_a = y_{\text{eff}} - \text{EL}`,
      where: [[String.raw`\text{PD}`, 'Probability of default in a year', ''], [String.raw`R`, 'Recovery rate', ''], [String.raw`y_{\text{eff}}`, 'Effective annual yield', ''], [String.raw`r_a`, 'Return on the loans after expected losses', '']] },
    { id: 'pc-fund', name: 'A levered credit fund’s net return',
      tex: String.raw`r_{\text{pre}} = r_a + L\,(r_a - c_L) - m\,(1 + L) - e, \qquad r_{\text{net}} = r_{\text{pre}} - \min\!\big(r_{\text{pre}} - h,\; i\,r_{\text{pre}}\big)^{+}`,
      where: [[String.raw`r_a`, 'Return on the loans after expected losses', ''], [String.raw`r_{\text{pre}}`, 'Return on equity before the incentive fee', ''], [String.raw`r_{\text{net}}`, 'Net return to investors', ''], [String.raw`L`, 'Fund borrowing ÷ investors’ equity', ''], [String.raw`c_L`, 'Cost of the fund’s borrowing', ''], [String.raw`m`, 'Management fee on assets', ''], [String.raw`e`, 'Expenses, on equity', ''], [String.raw`h`, 'Hurdle rate', ''], [String.raw`i`, 'Incentive fee rate (full catch-up)', '']],
      note: 'With a full catch-up the manager takes nothing below the hurdle, everything between h and h ÷ (1 − i), and i of the whole return above that.' },
  ],
  examples: [
    { level: 'simple', title: 'The yield on Tern’s loan', fictional: true,
      setup: `Tern lends at the base rate (${pc(SHORT_RATE)}%, floor ${pc(L.floor, 0)}%) plus ${pc(L.spread)}%, paid quarterly, and buys the loan at ${f0(100 - L.oid)}. It expects to be repaid at par in ${L.life} years. Find the coupon, an approximate yield and the exact yield.`,
      steps: [
        `Coupon: the base rate is above the floor, so ${pc(SHORT_RATE)}% + ${pc(L.spread)}% = ${pc(ly.coupon)}% a year, ${pc(ly.coupon / 4, 3)}% a quarter.`,
        `Approximate yield: the ${f0(L.oid)}-point discount spread over ${L.life} years adds ${pc(L.oid / 100 / L.life)}% a year: ${pc(ly.approx)}%.`,
        `Exact yield: the quarterly rate that makes ${L.life * 4} payments of ${f2(100 * ly.coupon / 4)} plus 100 at the end worth ${f0(ly.price)} is ${pc(ly.yield / 4, 3)}%, or ${pc(ly.yield)}% a year compounded quarterly.`,
        `Effective annual rate: (1 + ${pc(ly.yield / 4, 3)}%)<sup>4</sup> − 1 = ${pc(ly.effective)}%.`,
      ],
      answer: `Coupon ${pc(ly.coupon)}%; approximate yield ${pc(ly.approx)}%; yield ${pc(ly.yield)}% (quarterly compounding), ${pc(ly.effective)}% effective.`,
      interpretation: `The approximation understates the yield a little, because the discount is earned on a price below 100 and the coupon is reinvested each quarter. The loan pays ${pc(ly.spreadOverBase)}% over the base rate: compensation for credit risk, illiquidity and the work of originating the loan.` },
    { level: 'challenging', title: 'From the loans’ yield to investors’ return', fictional: true,
      setup: `Tern’s loans yield ${pc(ly.effective)}% (effective) and lose ${pc(Td.expectedLoss, 3)}% a year on average to defaults. The fund borrows ${f1(F.leverage)} times its equity at ${pc(F.costOfLeverage)}%. It charges ${pc(F.fees.mgmt)}% a year on assets, has expenses of ${pc(F.expenses, 1)}% of equity, and takes a ${pc(F.fees.incentive, 0)}% incentive fee over a ${pc(F.fees.hurdle, 0)}% hurdle with a full catch-up. What do investors earn, and how much does leverage add?`,
      steps: [
        `Return on the loans: ${pc(ly.effective)}% − ${pc(Td.expectedLoss, 3)}% = ${pc(lev.asset)}%.`,
        `Return on equity before fees: ${pc(lev.asset)}% + ${f1(F.leverage)} × (${pc(lev.asset)}% − ${pc(F.costOfLeverage)}%) = ${pc(lev.levered)}%.`,
        `Management fee on assets: ${pc(F.fees.mgmt)}% × (1 + ${f1(F.leverage)}) = ${pc(lev.mgmt)}% of equity; less expenses: ${pc(lev.levered)}% − ${pc(lev.mgmt)}% − ${pc(lev.expenses, 1)}% = ${pc(lev.preIncentive)}%.`,
        `Incentive fee: ${pc(lev.preIncentive)}% is above ${pc(hurdleTop)}%, the end of the catch-up, so the fee is ${pc(F.fees.incentive, 0)}% × ${pc(lev.preIncentive)}% = ${pc(lev.incentive)}%. Net: ${pc(lev.net)}%.`,
        `Without leverage: ${pc(un.asset)}% − ${pc(un.mgmt)}% − ${pc(un.expenses, 1)}% = ${pc(un.preIncentive)}%; incentive ${pc(un.incentive)}%; net ${pc(un.net)}%.`,
      ],
      answer: `${pc(lev.net)}% a year with leverage, ${pc(un.net)}% without: leverage adds ${pc(Td.leverageAdds)} points.`,
      interpretation: `Of the ${pc(lev.levered)}% the levered fund earns on equity before fees, ${pc(lev.feeLoad)} points go in fees and expenses. Leverage pays because the loans earn ${pc(lev.asset - F.costOfLeverage)} points more than the fund’s borrowing costs; it would cost investors if losses rose or the spread narrowed.` },
    { level: 'applied', title: 'What if recoveries are as low as the Fed found?', fictional: true,
      setup: `The committee asks the analyst to rerun Tern with the Federal Reserve note’s estimate that defaulted direct loans recover about ${pc(FED_REC, 0)}%, instead of the ${pc(T.recovery, 0)}% in Tern’s model. Everything else stays the same.`,
      steps: [
        `Expected loss: ${pc(T.pd, 1)}% × (1 − ${pc(FED_REC, 0)}%) = ${pc(el33, 3)}%, against ${pc(Td.expectedLoss, 3)}%.`,
        `Return on the loans: ${pc(ly.effective)}% − ${pc(el33, 3)}% = ${pc(lev33.asset)}%.`,
        `With leverage: ${pc(lev33.asset)}% + ${f1(F.leverage)} × (${pc(lev33.asset)}% − ${pc(F.costOfLeverage)}%) = ${pc(lev33.levered)}%; less ${pc(lev33.mgmt)}% and ${pc(lev33.expenses, 1)}% = ${pc(lev33.preIncentive)}%; incentive ${pc(lev33.incentive)}%; net ${pc(lev33.net)}%.`,
        `Without leverage: ${pc(un33.preIncentive)}% before the incentive fee; the fee is ${pc(un33.incentive)}%; net ${pc(un33.net)}%.`,
      ],
      answer: `Net ${pc(lev33.net)}% with leverage (down ${pc(lev.net - lev33.net)} points) and ${pc(un33.net)}% without (down ${pc(un.net - un33.net)}).`,
      interpretation: `The levered fund loses about twice as much as the unlevered one. Tern still earns more than the base rate, but the gap between its marketed return and a stressed one is mostly an assumption about recoveries that its own record cannot yet test: the fund is young and has seen few defaults. The committee should ask for Tern’s actual defaults and recoveries, loan by loan, and how many loans have maintenance covenants.` },
  ],
  demo: [
    { widget: 'pc-yield', intro: 'Move the base rate, spread, floor and discount, and see the coupon and the yield to a three-year life. The chart shows the yield across base rates with Tern’s floor and without one.' },
    { widget: 'pc-fund', intro: 'Change the fund’s leverage, the default rate and the recovery rate. The chart shows the net return to investors at each level of leverage.' },
  ],
  mistakes: [
    { title: 'Treating the coupon as the return', html: `A ${pc(ly.coupon)}% coupon on a loan bought at ${f0(ly.price)} yields more (${pc(ly.effective)}% effective); after an expected loss of ${pc(Td.expectedLoss, 3)}% it returns less (${pc(lev.asset)}%). Count the discount and the defaults.` },
    { title: 'Ignoring the floor when rates are low, or relying on it when they are high', html: `At a ${pc(SHORT_RATE)}% base rate Tern’s ${pc(L.floor, 0)}% floor is worth nothing; at 0.5% it adds ${pc(fl.coupon - noFl.coupon)} points to the coupon. Value it in the rate scenario that matters.` },
    { title: 'Taking the recovery rate as given', html: `Tern’s model assumes ${pc(T.recovery, 0)}% recoveries; the Federal Reserve note’s estimate for defaulted direct loans is about 33%. The difference costs investors ${pc(lev.net - lev33.net)} points a year at Tern’s leverage. Ask for evidence.` },
    { title: 'Comparing a levered fund’s net return with an unlevered one’s', html: `Tern’s ${pc(lev.net)}% includes ${pc(Td.leverageAdds)} points from borrowing ${f1(F.leverage)} times equity. A fund that does not borrow is not worse because it returns ${pc(un.net)}%: it carries less risk.` },
    { title: 'Forgetting that management fees on assets grow with leverage', html: `${pc(F.fees.mgmt)}% on assets is ${pc(lev.mgmt)}% of investors’ equity when the fund borrows as much as it has in equity.` },
  ],
  application: [
    { p: '<b>The endowment.</b> A limited partner compares a direct-lending fund’s net return with what it could earn from traded leveraged loans or high-yield bonds, adjusting for leverage, fees and the fund’s marks. The illiquidity and the work of lending are what it is paid for; it should check it is not also being paid simply for leverage it could add more cheaply itself.' },
    { p: '<b>The borrower and its sponsor.</b> A buyout sponsor chooses between a unitranche loan and a syndicated loan by weighing the higher spread against speed, certainty, confidentiality and one lender to deal with if things go wrong.' },
    { p: `<b>The fund’s structure.</b> Tern is a closed-end fund like the buyout funds of <i>Private equity</i>: investors commit, the fund calls money as it lends, and it returns money as loans are repaid; there are no withdrawals. Unlike a buyout fund, it earns interest from its first loan, so investors receive cash early. Some private-credit funds are instead semi-liquid vehicles that let investors withdraw part of their money each quarter, although the loans they hold cannot be sold quickly; the IMF counted their growing share among the market’s vulnerabilities. An investor in one should read its limits on withdrawals as carefully as its loans.` },
    { p: '<b>The regulator.</b> Official bodies such as the IMF and the Federal Reserve watch private credit because its losses are hard to see: loans are rarely traded, valuations are infrequent, and leverage sits at several levels. Rapid growth with little history of defaults makes the expected loss the least certain input.' },
    { case: `The committee keeps Tern. Its loans pay ${pc(ly.spreadOverBase)}% over the base rate, have maintenance covenants and are senior, and the fund’s leverage is modest. It asks Tern for loan-level defaults and recoveries and notes that at the Fed’s recovery estimate the fund would return ${pc(lev33.net)}%. Getting back to the ${pc(pcCls.policy, 0)}% policy weight is a pacing question, treated in <i>Due diligence and allocation</i>. Module 3 turns to hedge funds and real assets.` },
  ],
  summary: [
    `Private credit is lending by funds rather than banks; direct lending to mid-sized, mostly sponsor-owned companies is the largest part. It grew after 2008 as tighter bank regulation pushed corporate lending outside banks.`,
    'A unitranche loan replaces senior and junior debt with one loan from one lender or a small club, at a single blended rate.',
    `Coupon = max(base, floor) + spread. Bought at a discount and repaid at par, a loan yields more than its coupon: Tern’s ${pc(ly.coupon)}% coupon at ${f0(ly.price)} yields ${pc(ly.effective)}% (effective) to a ${L.life}-year life.`,
    `Expected loss = default rate × (1 − recovery): ${pc(Td.expectedLoss, 3)}% a year for Tern at a ${pc(T.recovery, 0)}% recovery, ${pc(el33, 3)}% at the Fed’s 33% estimate.`,
    `A fund’s return on equity = r<sub>a</sub> + L(r<sub>a</sub> − cost of borrowing), less fees and expenses. Tern returns ${pc(lev.net)}% net with ${f1(F.leverage)}× leverage and ${pc(un.net)}% without; fees take ${pc(lev.feeLoad)} points.`,
    'Maintenance covenants give lenders an early say when a borrower weakens; covenant-lite loans do not.',
    'The main risks are low recoveries, weak interest cover at higher base rates, leverage at several levels, and model-based valuations.',
  ],
  glossary: [
    { term: 'Direct lending', def: 'Loans negotiated directly between a non-bank lender, usually a fund, and a borrower, typically a mid-sized company, and held by the lender until they are repaid.' },
    { term: 'Unitranche loan', def: 'A single loan, from one lender or a small group, that replaces the separate senior and junior loans of a leveraged financing, at one blended interest rate.' },
    { term: 'Interest-rate floor', def: 'A minimum level for the base rate used to set a floating-rate coupon: if the base rate falls below the floor, the coupon is the floor plus the spread.' },
    { term: 'Original issue discount', def: 'The amount by which a loan or bond’s issue price is below the amount the borrower must repay; it adds to the lender’s yield.' },
    { term: 'Covenant-lite', def: 'Describes a loan with no maintenance covenants, only incurrence covenants that are tested when the borrower takes a specified action.' },
    { term: 'NAV facility', def: 'A loan to a fund secured by the value of the fund’s investments, used to add leverage or to provide cash before investments are sold.' },
  ],
  references: [
    { text: 'Cai, F. &amp; Haque, S. (2024). “Private Credit: Characteristics and Risks”. <i>FEDS Notes</i>, Board of Governors of the Federal Reserve System, 23 February 2024.', url: 'https://www.federalreserve.gov/econres/notes/feds-notes/private-credit-characteristics-and-risks-20240223.html', checked: '2026-12-19' },
    { text: 'Block, J., Jang, Y. S., Kaplan, S. N. &amp; Schulze, A. “A Survey of Private Debt Funds”, research brief, Becker Friedman Institute for Economics, University of Chicago (published in <i>Review of Corporate Finance Studies</i>, 13(2), 2024).', url: 'https://bfi.uchicago.edu/wp-content/uploads/2023/03/BFI_RB_Jang-Kaplan_022723v2.pdf', checked: '2026-12-19' },
    { text: 'International Monetary Fund (2024). <i>Global Financial Stability Report</i>, April 2024, chapter 2: “The Rise and Risks of Private Credit”.', url: 'https://www.imf.org/en/Publications/GFSR/Issues/2024/04/16/global-financial-stability-report-april-2024', checked: '2026-12-19' },
  ],
  checks: [
    // the case
    { what: 'Held', value: 0.065 * 2400, shown: 156 }, { what: 'Policy', value: 0.07 * 2400, shown: 168 }, { what: 'Weights', value: 6.5 + 7, shown: 13.5 },
    { what: 'Unfunded / commitment / size / NAV', value: 95 + 40 + 1500 + 34.5, shown: 1669.5 },
    { what: 'Loans / largest / sponsor / EBITDA', value: 46 + 4.2 + 100 + 38, shown: 188.2 },
    { what: 'Base / floor / spread', value: 3.85 + 1 + 5.75, shown: 10.60 }, { what: 'Price / OID / life', value: 98 + 2 + 3, shown: 103 },
    { what: 'Interest cover (EBITDA ÷ interest at the coupon)', value: 1 / (5 * (0.0385 + 0.0575)), shown: 2.08 }, { what: 'PD / recovery', value: 3.5 + 65, shown: 68.5 },
    { what: 'Leverage / cost spread', value: 1.0 + 2.25, shown: 3.25 },
    { what: 'Fees', value: 1.25 + 10 + 6 + 0.3, shown: 17.55 },
    // the loan
    { what: 'Coupon', value: (0.0385 + 0.0575) * 100, shown: 9.60 }, { what: 'Coupon a quarter', value: 9.6 / 4, shown: 2.400, tol: 0.0005 },
    { what: 'Quarterly payment', value: 100 * 0.096 / 4, shown: 2.40 }, { what: 'Payments', value: 3 * 4, shown: 12 },
    { what: 'Approx', value: (0.096 + 0.02 / 3) * 100, shown: 10.27 }, { what: 'OID a year', value: 2 / 3, shown: 0.67 },
    { what: 'Yield prices at 98', value: (() => { const q = ly.yield / 4; let v = 0; for (let k = 1; k <= 12; k++) v += 2.4 / (1 + q) ** k; return v + 100 / (1 + q) ** 12; })(), shown: 98, tol: 1e-6 },
    { what: 'Yield', value: ly.yield * 100, shown: 10.38 }, { what: 'Yield a quarter', value: ly.yield / 4 * 100, shown: 2.596, tol: 0.0005 },
    { what: 'Effective', value: ((1 + ly.yield / 4) ** 4 - 1) * 100, shown: 10.80 },
    { what: 'Spread over base', value: (ly.yield - 0.0385) * 100, shown: 6.53 },
    // floor
    { what: 'Floor coupon', value: (Math.max(0.005, 0.01) + 0.0575) * 100, shown: 6.75 }, { what: 'No-floor coupon', value: (0.005 + 0.0575) * 100, shown: 6.25 },
    { what: 'Floor yield', value: fl.yield * 100, shown: 7.50 }, { what: 'No-floor yield', value: noFl.yield * 100, shown: 6.99 },
    { what: 'Floor adds', value: 6.75 - 6.25, shown: 0.50 },
    { what: 'Fed ICR', value: 2.0 + 2.7, shown: 4.7 },
    // expected loss
    { what: 'EL', value: 0.035 * (1 - 0.65) * 100, shown: 1.225, tol: 0.0005 }, { what: 'LGD', value: 100 - 65, shown: 35 },
    { what: 'Asset return', value: ((1 + ly.yield / 4) ** 4 - 1 - 0.01225) * 100, shown: 9.57 },
    { what: 'Fed recoveries', value: 33 + 52 + 39, shown: 124 },
    { what: 'EL 33', value: 0.035 * 0.67 * 100, shown: 2.345, tol: 0.0005 }, { what: 'LGD 33', value: 100 - 33, shown: 67 },
    { what: 'Asset at 33', value: ((1 + ly.yield / 4) ** 4 - 1 - 0.02345) * 100, shown: 8.45 },
    // fund
    { what: 'Cost of leverage', value: (0.0385 + 0.0225) * 100, shown: 6.10 },
    { what: 'Levered', value: (() => { const a = ly.effective - 0.01225; return (a + 1 * (a - 0.061)) * 100; })(), shown: 13.04 },
    { what: 'Mgmt on equity', value: 1.25 * 2, shown: 2.50 }, { what: 'Expenses', value: 0.3, shown: 0.30 },
    { what: 'Pre-incentive', value: (() => { const a = ly.effective - 0.01225; return (2 * a - 0.061 - 0.025 - 0.003) * 100; })(), shown: 10.24 },
    { what: 'Catch-up end', value: 6 / 0.9, shown: 6.67 }, { what: 'One minus incentive', value: 0.9, shown: 0.9 },
    { what: 'Incentive', value: (() => { const a = ly.effective - 0.01225; return 0.1 * (2 * a - 0.089) * 100; })(), shown: 1.02 },
    { what: 'Net', value: (() => { const a = ly.effective - 0.01225; return 0.9 * (2 * a - 0.089) * 100; })(), shown: 9.22 },
    { what: 'Unlevered pre', value: (ly.effective - 0.01225 - 0.0125 - 0.003) * 100, shown: 8.02 },
    { what: 'Unlevered incentive', value: 0.1 * (ly.effective - 0.01225 - 0.0155) * 100, shown: 0.80 },
    { what: 'Unlevered net', value: 0.9 * (ly.effective - 0.01225 - 0.0155) * 100, shown: 7.22 },
    { what: 'Unlevered mgmt', value: 1.25, shown: 1.25 },
    { what: 'Leverage adds', value: (0.9 * (2 * (ly.effective - 0.01225) - 0.089) - 0.9 * (ly.effective - 0.01225 - 0.0155)) * 100, shown: 2.00 },
    { what: 'Fee load levered', value: (() => { const a = ly.effective - 0.01225; return ((2 * a - 0.061) - 0.9 * (2 * a - 0.089)) * 100; })(), shown: 3.82 },
    { what: 'Fee load unlevered', value: ((ly.effective - 0.01225) - 0.9 * (ly.effective - 0.01225 - 0.0155)) * 100, shown: 2.35 },
    { what: 'Loans minus cost of leverage', value: (ly.effective - 0.01225 - 0.061) * 100, shown: 3.47 },
    // stress at 33%
    { what: 'Levered 33', value: (2 * (ly.effective - 0.02345) - 0.061) * 100, shown: 10.80 },
    { what: 'Pre 33', value: (2 * (ly.effective - 0.02345) - 0.089) * 100, shown: 8.00 },
    { what: 'Incentive 33', value: Math.min((2 * (ly.effective - 0.02345) - 0.089) - 0.06, 0.1 * (2 * (ly.effective - 0.02345) - 0.089)) * 100, shown: 0.80 },
    { what: 'Net 33', value: 0.9 * (2 * (ly.effective - 0.02345) - 0.089) * 100, shown: 7.20 },
    { what: 'Unlev pre 33', value: (ly.effective - 0.02345 - 0.0155) * 100, shown: 6.90 },
    { what: 'Unlev incentive 33', value: Math.min(ly.effective - 0.02345 - 0.0155 - 0.06, 0.1 * (ly.effective - 0.02345 - 0.0155)) * 100, shown: 0.69 },
    { what: 'Unlev net 33', value: (ly.effective - 0.02345 - 0.0155 - Math.min(ly.effective - 0.02345 - 0.0155 - 0.06, 0.1 * (ly.effective - 0.02345 - 0.0155))) * 100, shown: 6.21 },
    { what: 'Net falls', value: (0.9 * (2 * (ly.effective - 0.01225) - 0.089) - 0.9 * (2 * (ly.effective - 0.02345) - 0.089)) * 100, shown: 2.02 },
    { what: 'Unlev falls', value: (0.9 * (ly.effective - 0.01225 - 0.0155) - (ly.effective - 0.02345 - 0.0155 - 0.1 * (ly.effective - 0.02345 - 0.0155))) * 100, shown: 1.01 },
    { what: 'EL rise', value: 2.345 - 1.225, shown: 1.12 },
    { what: 'Spread left after EL', value: (ly.yield - 0.0385 - 0.01225) * 100, shown: 5.31 },
    // covenant
    { what: 'EBITDA headroom', value: (1 - 5 / 6.25) * 100, shown: 20 }, { what: 'Ratio', value: 5 / 6.25, shown: 0.80 },
    { what: 'Covenant / leverage', value: 6.25 + 5.0, shown: 11.25 },
    // sources
    { what: 'Fed market size', value: 1.7, shown: 1.7 }, { what: 'Fed year', value: 2023 + 2024, shown: 4047 },
    { what: 'IMF / GFC years', value: 2024 + 2007 + 2009 + 2008, shown: 8048 },
    { what: 'Vintage / policy pc', value: 2022 + 7 + 3, shown: 2032 },
  ],
};
