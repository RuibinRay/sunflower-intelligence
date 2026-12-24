// terminal-value.js — F10 · Terminal value. Content only; exercises are in terminal-value.ex.js.
// Figures from case.js: MARKET, MORROW, MORROW_FORECAST and DERIVED.morrow (the forecast, the DCF on 30 June 2029, ROIC,
// the 2033 reinvestment rate and the terminal-value variants: Gordon, exit multiple and value driver). Every number is
// computed here and restated in `checks`.
import { MARKET, MORROW, MORROW_FORECAST, DEAL, DERIVED as D } from './case.js?v=51';
import * as DL from '../../../core/deals.js?v=51';

const f = (x, d = 1) => x.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const pc = (x, d = 1) => (x * 100).toFixed(d);

const M = D.morrow, T = M.terminal, F = M.forecast, last = F[F.length - 1], B = MORROW.balance;
const wacc = M.costOfCapital.wacc, g = MORROW_FORECAST.terminalGrowth, roic = M.roic;
const fcff34 = last.fcff * (1 + g), nopat34 = last.nopat * (1 + g);
const rr33 = M.reinvestment2033, rrNeed = T.reinvestmentNeeded;
const ronicGordon = g / (1 - fcff34 / nopat34);          // the return on new capital the Gordon TV implies
const growthGordon = T.gordon - T.noGrowth, growthDriver = T.valueDriver - T.noGrowth;
// per-share values for each terminal value, through the 30 June DCF and the bridge
const perFor = (tv) => {
  const ev = DL.dcf({ flows: F.map((r) => r.fcff), rate: wacc, tv, offset: 0.5 }).value;
  const eq = DL.equityBridge({ ev, debt: B.debt, cash: B.cash, minorities: B.minorities, pensions: B.pensionAfterTax, associates: B.associates }).equity;
  return { ev, per: DL.perShareValue({ equity: eq, shares: MORROW.shares, options: MORROW.options }).perShare };
};
const pG = perFor(T.gordon), pX = perFor(T.exit), pV = perFor(T.valueDriver), pN = perFor(T.noGrowth);
const shareX = DL.dcf({ flows: F.map((r) => r.fcff), rate: wacc, tv: T.exit, offset: 0.5 }).tvShare;
// capex and depreciation in 2033
const capexDa = last.capex / last.da;
// sensitivity of the value per share to g, by Gordon and by the value driver at the FY2028 ROIC
const gs = [0.02, 0.025, 0.03, 0.035];
const sens = gs.map((gg) => ({ g: gg, gordon: perFor(last.fcff * (1 + gg) / (wacc - gg)).per, driver: perFor(DL.valueDriverTV({ nopat1: last.nopat * (1 + gg), g: gg, ronic: roic, r: wacc })).per }));
const dfTv = 1 / (1 + wacc) ** 4.5;
const minStep = Math.min(...sens.slice(1).map((r, i) => r.gordon - sens[i].gordon));
// a fictional business for the simple example
const S = { nopat: 50, wacc: 0.09, g: 0.03 };
const sTv = (ronic) => DL.valueDriverTV({ nopat1: S.nopat, g: S.g, ronic, r: S.wacc });

export default {
  slug: 'terminal-value',
  title: 'Terminal value',
  blurb: 'Three-quarters of Morrow & Pike’s value lies beyond its five-year forecast. Compare the Gordon growth, exit-multiple and value-driver terminal values, see why growth adds value only when new investment earns more than the cost of capital, and learn the checks that keep a terminal value honest.',
  status: 'reviewed',
  objectives: [
    'Calculate a terminal value with the Gordon growth model, an exit multiple and the value-driver formula, and the value per share each implies.',
    'Explain why growth adds value only when the return on new invested capital exceeds the WACC, using the value-driver formula.',
    'Calculate the growth rate implied by an exit multiple and the multiple implied by a growth rate, and judge whether they are plausible.',
    'Assess a terminal value for consistency: growth against the risk-free rate, reinvestment against growth, and a normal final year.',
    'Evaluate how much of a DCF value rests on the terminal value and how sensitive the value is to its assumptions.',
  ],
  prerequisites: [
    { lesson: 'f06/discounted-cash-flow-valuation', why: 'The Gordon terminal value, PVGO and F06’s first consistency check on Morrow & Pike’s terminal value.' },
    { lesson: 'f07/dcf-model', why: 'The implied exit multiple as a sense check.' },
    { lesson: 'f10/choosing-a-valuation-approach', why: 'The 30 June bridge that turns each enterprise value into a value per share.' },
  ],
  case: 'lantern',
  concept: [
    { case: `Morrow &amp; Pike’s DCF puts $${f(M.dcf.sumPv)} million of value in the five forecast years and $${f(M.dcf.pvTv)} million in the <g>terminal value</g>: ${pc(M.tvShare, 0)}% of the $${f(M.ev)} million enterprise value. The committee’s second question is whether that number deserves its weight. (All figures fictional.)` },
    { p: 'A forecast has to stop somewhere, but the business does not. The terminal value stands for every cash flow after the last forecast year, valued at that year’s end. Because the business is expected to last decades beyond the forecast, the terminal value is usually most of the value, and small changes in its assumptions move the whole valuation. The share is larger the shorter the forecast, the lower the discount rate and the faster the business is still growing at the end of the forecast: a five-year forecast for a growing business will almost always leave most of the value in the terminal value. There are three common ways to estimate it.' },
    { list: [
      `<b>The <g>Gordon growth model</g>.</b> Assume the cash flow grows at a constant rate g for ever: TV = FCFF<sub>N+1</sub> ÷ (WACC − g). Morrow &amp; Pike’s 2033 FCFF of $${f(last.fcff)} million grows ${pc(g, 0)}% to $${f(fcff34)} million; at a ${pc(wacc, 2)}% WACC the terminal value at the end of 2033 is $${f(T.gordon)} million.`,
      `<b>An <g>exit multiple</g>.</b> Assume the business could be sold at the end of the forecast at a multiple of its EBITDA, often today’s multiple for similar firms. At the ${f(T.exitMultiple, 2)} times FY2028 EBITDA at which Morrow &amp; Pike’s enterprise value stood at its undisturbed price, its 2033 EBITDA of $${f(last.ebitda)} million gives $${f(T.exit)} million.`,
      `<b>The <g>value-driver formula</g>.</b> Recognise that growth must be paid for. To grow, a business reinvests part of its after-tax operating profit (NOPAT); how much depends on the return that new investment earns. TV = NOPAT<sub>N+1</sub> × (1 − g ÷ RONIC) ÷ (WACC − g). At Morrow &amp; Pike’s current return on capital of ${pc(roic, 2)}% this gives $${f(T.valueDriver)} million.`,
    ] },
    { table: {
      caption: 'Morrow & Pike: three terminal values on 30 June 2029 (fictional)',
      head: ['Method', 'Terminal value, end-2033 ($m)', 'Multiple of 2033 EBITDA', 'Enterprise value ($m)', 'Value per share'],
      rows: [
        ['Gordon growth, g = ' + pc(g, 0) + '%', f(T.gordon), `${f(T.impliedMultiple, 2)}×`, f(pG.ev), `$${pG.per.toFixed(2)}`],
        ['Exit multiple, ' + f(T.exitMultiple, 2) + '×', f(T.exit), `${f(T.exitMultiple, 2)}×`, f(pX.ev), `$${pX.per.toFixed(2)}`],
        ['Value driver, RONIC = ' + pc(roic, 2) + '%', f(T.valueDriver), `${f(T.valueDriver / last.ebitda, 2)}×`, f(pV.ev), `$${pV.per.toFixed(2)}`],
      ],
      align: ['l', 'r', 'r', 'r', 'r'],
      note: `The undisturbed share price was $${MORROW.undisturbed.price.toFixed(2)}.`,
    } },
    { p: `The three methods spread the value per share from $${pV.per.toFixed(2)} to $${pX.per.toFixed(2)}, a range of $${(pX.per - pV.per).toFixed(2)} around a central $${pG.per.toFixed(2)}. Nothing in the five forecast years differs between them. Which one to believe is a question about what Morrow &amp; Pike can earn on its investment after 2033.` },
  ],
  theory: [
    { h: 'Growth is not free' },
    { p: `Every dollar of growth needs investment. If new investment earns a return on new invested capital (<g>return on new invested capital</g>, RONIC), then to grow NOPAT by g a year the business must reinvest g ÷ RONIC of its NOPAT: the <g>reinvestment rate</g>. Only the rest is free cash flow: FCFF = NOPAT × (1 − g ÷ RONIC). Put that into the Gordon model and you have the value-driver formula. Damodaran’s slides on terminal value put the same link the other way round: stable growth = reinvestment rate × return on capital.` },
    { p: `Now set RONIC equal to the WACC. Then (1 − g ÷ WACC) ÷ (WACC − g) = 1 ÷ WACC, and the terminal value is NOPAT<sub>N+1</sub> ÷ WACC whatever g is. For Morrow &amp; Pike that is $${f(nopat34)} ÷ ${pc(wacc, 2)}% = $${f(T.noGrowth)} million. Growth that earns exactly the cost of capital adds nothing: the extra profit is just enough to pay for the capital it uses. Growth adds value only when RONIC is above the WACC, and destroys it when RONIC is below.` },
    { callout: 'key', title: 'Growth adds value only when RONIC > WACC', html: `At Morrow &amp; Pike’s ${pc(roic, 2)}% return on capital, against a ${pc(wacc, 2)}% WACC, ${pc(g, 0)}% growth adds $${f(growthDriver)} million to the no-growth terminal value of $${f(T.noGrowth)} million. The Gordon terminal value adds $${f(growthGordon)} million, almost four times as much, because it assumes far less reinvestment than that growth needs. The same idea appeared in F06 as the <g>present value of growth opportunities</g>: what investors pay for growth is the value of investments that earn more than they cost.` },
    { h: 'What the Gordon terminal value assumes' },
    { p: `The Gordon model grows 2033’s FCFF by ${pc(g, 0)}%. In 2033 Morrow &amp; Pike reinvests capex less depreciation plus the rise in working capital: $${f(last.capex)} − $${f(last.da)} + $${f(last.dNwc)} = $${f(last.capex - last.da + last.dNwc)} million, ${pc(rr33, 1)}% of its NOPAT of $${f(last.nopat)} million. Growing ${pc(g, 0)}% a year on that reinvestment means earning ${pc(g, 0)}% ÷ ${pc(rr33, 2)}% = ${pc(ronicGordon, 1)}% on new capital for ever, more than twice its current ${pc(roic, 2)}%. At ${pc(roic, 2)}% the same growth needs a reinvestment rate of ${pc(g, 0)}% ÷ ${pc(roic, 2)}% = ${pc(rrNeed, 1)}%. F06 found the same gap with an earlier forecast. Either Morrow &amp; Pike will earn much more on new roasting capacity and supply contracts than on its existing business, or the Gordon terminal value is too high. Put plainly, the base case’s terminal value is generous: the $${pG.per.toFixed(2)} a share that the earlier lessons carried forward holds only if Morrow &amp; Pike keeps earning about ${pc(ronicGordon, 0)}% on new investment. At its current ${pc(roic, 2)}% the value is $${pV.per.toFixed(2)}, below the undisturbed $${MORROW.undisturbed.price.toFixed(2)}, so the market price itself needs faster growth and high returns on new capital (or a lower WACC).` },
    { h: 'What an exit multiple assumes' },
    { p: `An exit multiple taken from today’s market imports today’s pricing into the end of the forecast. Damodaran’s slides make the point sharply: a DCF whose terminal value is a peer multiple is mostly a pricing, not an intrinsic valuation. The cure is to turn the multiple back into the growth it implies. Solving TV = FCFF<sub>2033</sub> × (1 + g) ÷ (WACC − g) for g, the exit terminal value of $${f(T.exit)} million implies g = (TV × WACC − FCFF) ÷ (TV + FCFF) = ${pc(T.impliedGrowthExit, 2)}% for ever, with the 2033 reinvestment rate. In the other direction, the Gordon terminal value implies a multiple of $${f(T.gordon)} ÷ $${f(last.ebitda)} = ${f(T.impliedMultiple, 2)} times 2033 EBITDA (the <g>implied exit multiple</g> of F07). With the exit multiple, the terminal value is ${pc(shareX, 0)}% of the enterprise value.` },
    { h: 'Gordon and the value driver are the same model' },
    { p: 'The value-driver formula is not a rival to the Gordon model; it is the Gordon model with the final-year cash flow rebuilt so that its reinvestment matches its growth. If an analyst’s terminal-year FCFF already reinvests g ÷ RONIC of NOPAT, the two give exactly the same number. They differ for Morrow &amp; Pike only because 2033’s cash flow reinvests too little for the growth assumed. Writing the terminal value in value-driver form is therefore a discipline: it forces the analyst to state a RONIC, and a RONIC can be argued about.' },
    { h: 'Which RONIC?' },
    { p: `There are three defensible choices, and the committee should see all three. <b>The current return on capital</b> (${pc(roic, 2)}% for Morrow &amp; Pike) assumes new investment does as well as the old. <b>The WACC</b> assumes competition removes any excess return on new investment, so growth adds nothing: $${pN.per.toFixed(2)} a share. <b>A higher return</b> needs a reason: a brand that lets new products earn more than old ones, or capacity that can be added cheaply. The Gordon value of $${pG.per.toFixed(2)} needs about ${pc(ronicGordon, 0)}%. Note that RONIC applies only to new capital; the existing business keeps earning its current return in every case, which is why even the no-growth value is well above zero.` },
    { h: 'How sensitive is the value?' },
    { p: `The terminal value sits at the end of 2033 and is discounted 4½ years back to 30 June 2029, by a factor of ${dfTv.toFixed(4)}. Even so, under the Gordon model each half-point change in g moves the value per share by $${minStep.toFixed(2)} or more. The table shows why the RONIC assumption matters as much as g: under the value driver, extra growth at ${pc(roic, 2)}% adds little, because the return is not far above the ${pc(wacc, 2)}% WACC.` },
    { table: {
      caption: 'Morrow & Pike: value per share by terminal growth rate (fictional)',
      head: ['Terminal growth', 'Gordon (2033 reinvestment)', 'Value driver (RONIC ' + pc(roic, 2) + '%)'],
      rows: sens.map((r) => [`${pc(r.g, 1)}%`, `$${r.gordon.toFixed(2)}`, `$${r.driver.toFixed(2)}`]),
      align: ['l', 'r', 'r'],
    } },
    { h: 'How fast can anything grow for ever?' },
    { p: `A business cannot grow faster than the economy it operates in for ever, or it would eventually become the economy. Damodaran treats this as a constraint, not a judgement, and uses the risk-free rate as a simple proxy for the economy’s nominal growth: both contain expected inflation, and both are in the same currency as the cash flows. Morrow &amp; Pike’s ${pc(g, 1)}% sits below the ${pc(MARKET.rf, 2)}% risk-free rate in the case; the exit multiple’s implied ${pc(T.impliedGrowthExit, 2)}% is closer to it. The growth rate must be nominal if the cash flows and WACC are nominal, as they are here. The cap is a ceiling, not a target: a mature business in a slow-growing market may justify much less, and the case gives no separate forecast of its fictional economy’s nominal growth to compare with.` },
    { h: 'Traps in the final year' },
    { list: [
      '<b>An abnormal last year.</b> The terminal value multiplies the final year’s cash flow into perpetuity. A year with unusually high margins, a pause in capital spending or a one-off release of working capital is multiplied with it. Rebuild a normal year before applying the formula.',
      `<b>Capex against depreciation.</b> A business that grows must spend more than its depreciation. Morrow &amp; Pike’s 2033 capex is ${f(capexDa, 2)} times its depreciation. Setting capex equal to depreciation in the terminal year while growing at ${pc(g, 0)}% assumes the growth needs no new capital at all.`,
      '<b>Working capital.</b> Inventories and receivables grow with sales. Leave out the working-capital investment and the terminal cash flow is too high.',
      '<b>Peak margins.</b> A forecast that ends with the business at its best margins, after years of improvement or at the top of a cycle, assumes it stays there for ever. The next lesson normalises a cyclical firm’s margins across its cycle.',
      '<b>Growth that outlives the advantage.</b> Excess returns attract competitors. Some analysts set RONIC equal to the WACC in the terminal value for that reason; Damodaran notes that excess returns often last longer than high growth, so a RONIC somewhat above the WACC can be defended.',
    ] },
  ],
  formulas: [
    { id: 'tv-gordon', name: 'Gordon growth terminal value',
      tex: String.raw`TV_N = \frac{FCFF_{N}\,(1+g)}{WACC - g}`,
      where: [[String.raw`TV_N`, 'Terminal value at the end of year N', '$'], [String.raw`FCFF_N`, 'Free cash flow to the firm in the final forecast year', '$'], [String.raw`g`, 'Constant nominal growth rate after year N', '%'], [String.raw`WACC`, 'Weighted average cost of capital', '%']],
      assumptions: 'WACC > g; the final year is a normal year whose reinvestment supports g.' },
    { id: 'tv-driver', name: 'Value-driver terminal value',
      tex: String.raw`TV_N = \frac{NOPAT_{N+1}\left(1 - \dfrac{g}{RONIC}\right)}{WACC - g}`,
      where: [[String.raw`NOPAT_{N+1}`, 'Net operating profit after tax in the first year after the forecast', '$'], [String.raw`RONIC`, 'Return on new invested capital', '%'], [String.raw`g/RONIC`, 'Reinvestment rate needed for growth g', '']],
      assumptions: 'Constant g, RONIC and WACC after year N; WACC > g. With RONIC = WACC, TV = next year’s NOPAT ÷ WACC.' },
    { id: 'tv-implied', name: 'Growth implied by a terminal value',
      tex: String.raw`g = \frac{TV_N \times WACC - FCFF_N}{TV_N + FCFF_N}`,
      where: [[String.raw`g`, 'Perpetual growth rate the terminal value implies', '%'], [String.raw`TV_N`, 'A terminal value from any method, such as an exit multiple', '$'], [String.raw`WACC`, 'Weighted average cost of capital', '%'], [String.raw`FCFF_N`, 'Final-year free cash flow', '$']],
      assumptions: 'Solves the Gordon formula for g; the reinvestment in FCFF_N is taken as given.' },
  ],
  examples: [
    { level: 'simple', title: 'Same growth, three returns', fictional: true,
      setup: `A fictional regional bus operator expects NOPAT of $${S.nopat} million next year, growing ${pc(S.g, 0)}% a year for ever. Its WACC is ${pc(S.wacc, 0)}%. Value it if new investment earns 15%, ${pc(S.wacc, 0)}% and 6%.`,
      steps: [
        `RONIC 15%: reinvest ${pc(S.g, 0)}% ÷ 15% = ${pc(S.g / 0.15, 0)}% of NOPAT. TV = ${S.nopat} × ${(1 - S.g / 0.15).toFixed(2)} ÷ (${pc(S.wacc, 0)}% − ${pc(S.g, 0)}%) = $${f(sTv(0.15))} million.`,
        `RONIC ${pc(S.wacc, 0)}%: reinvest ${pc(S.g / S.wacc, 1)}%. TV = ${S.nopat} × ${(1 - S.g / S.wacc).toFixed(4)} ÷ ${pc(S.wacc - S.g, 0)}% = $${f(sTv(S.wacc))} million, which equals ${S.nopat} ÷ ${pc(S.wacc, 0)}%.`,
        `RONIC 6%: reinvest ${pc(S.g / 0.06, 0)}% of NOPAT. TV = ${S.nopat} × ${(1 - S.g / 0.06).toFixed(2)} ÷ ${pc(S.wacc - S.g, 0)}% = $${f(sTv(0.06))} million.`,
      ],
      answer: `$${f(sTv(0.15))} million, $${f(sTv(S.wacc))} million and $${f(sTv(0.06))} million.`,
      interpretation: `The same ${pc(S.g, 0)}% growth is worth $${f(sTv(0.15) - sTv(S.wacc))} million at a 15% return, nothing at ${pc(S.wacc, 0)}%, and costs $${f(sTv(S.wacc) - sTv(0.06))} million at 6%. Growth is good news only for a business that earns more than its cost of capital on what it invests.` },
    { level: 'challenging', title: 'What Morrow & Pike’s Gordon terminal value assumes', fictional: true,
      setup: `Morrow &amp; Pike’s 2033 forecast: NOPAT $${f(last.nopat)} million, FCFF $${f(last.fcff)} million. Its FY2028 return on invested capital is ${pc(roic, 2)}%; WACC ${pc(wacc, 2)}%; terminal growth ${pc(g, 0)}%. What return on new capital does the Gordon terminal value assume, and what would the value-driver formula give at ${pc(roic, 2)}%?`,
      steps: [
        `2033 reinvestment rate: 1 − ${f(last.fcff)} ÷ ${f(last.nopat)} = ${pc(rr33, 2)}%. Growth of ${pc(g, 0)}% on it implies RONIC = ${pc(g, 0)}% ÷ ${pc(rr33, 2)}% = ${pc(ronicGordon, 1)}%.`,
        `At RONIC = ${pc(roic, 2)}%: reinvestment ${pc(g, 0)}% ÷ ${pc(roic, 2)}% = ${pc(rrNeed, 2)}%. NOPAT 2034 = ${f(last.nopat)} × ${(1 + g).toFixed(2)} = $${f(nopat34)} million. TV = ${f(nopat34)} × (1 − ${rrNeed.toFixed(4)}) ÷ (${pc(wacc, 2)}% − ${pc(g, 0)}%) = $${f(T.valueDriver)} million.`,
        `With no value from growth (RONIC = WACC): $${f(nopat34)} ÷ ${pc(wacc, 2)}% = $${f(T.noGrowth)} million.`,
        `Through the bridge: $${pV.per.toFixed(2)} a share with the value-driver terminal value, $${pN.per.toFixed(2)} with no value from growth, against $${pG.per.toFixed(2)} with Gordon.`,
      ],
      answer: `The Gordon terminal value assumes ${pc(ronicGordon, 1)}% on new capital; at ${pc(roic, 2)}% the terminal value is $${f(T.valueDriver)} million and the value $${pV.per.toFixed(2)} a share.`,
      interpretation: `$${(pG.per - pV.per).toFixed(2)} a share of the DCF value rests on the assumption that Morrow &amp; Pike will earn ${pc(ronicGordon, 0)}% on new investment for ever. The committee can defend that only if it believes new capacity and contracts will be far more profitable than the existing business; otherwise the standalone value is nearer $${pV.per.toFixed(0)} than $${pG.per.toFixed(0)}, below the undisturbed $${MORROW.undisturbed.price.toFixed(2)}.` },
    { level: 'applied', title: 'An adviser’s exit multiple', fictional: true,
      setup: `A bank advising Morrow &amp; Pike’s board proposes a terminal value at ${f(T.exitMultiple, 2)} times 2033 EBITDA, the multiple at which the company traded before the bids. Test it.`,
      steps: [
        `TV = ${f(T.exitMultiple, 2)} × $${f(last.ebitda)} = $${f(T.exit)} million; through the bridge $${pX.per.toFixed(2)} a share, $${(pX.per - pG.per).toFixed(2)} above the Gordon value.`,
        `Implied perpetual growth: (${f(T.exit)} × ${pc(wacc, 2)}% − ${f(last.fcff)}) ÷ (${f(T.exit)} + ${f(last.fcff)}) = ${pc(T.impliedGrowthExit, 2)}%, with 2033’s low reinvestment.`,
        `At the ${pc(roic, 2)}% return on capital, growing ${pc(T.impliedGrowthExit, 2)}% would need reinvestment of ${pc(T.impliedGrowthExit / roic, 1)}% of NOPAT, not ${pc(rr33, 1)}%.`,
        `And the multiple is a 2029 market price for a company then growing ${pc(MORROW_FORECAST.growth[0], 0)}% a year, applied to the company in 2033 when growth has slowed to ${pc(MORROW_FORECAST.growth[4], 0)}%.`,
      ],
      answer: `The exit multiple implies ${pc(T.impliedGrowthExit, 2)}% growth for ever with almost no reinvestment: it values Morrow &amp; Pike at $${pX.per.toFixed(2)} by assuming today’s pricing lasts.`,
      interpretation: 'Exit multiples are useful as a check on a Gordon or value-driver terminal value, and as a description of how buyers price businesses. Used as the terminal value itself, they turn a DCF into a dressed-up multiple. Translate every multiple into its growth and return, and ask whether you believe them.' },
  ],
  demo: [
    { widget: 'tv-driver', intro: 'Set the perpetual growth rate and the return Morrow & Pike earns on new capital. Push RONIC down to the WACC and growth stops mattering; push it below and more growth lowers the value.' },
  ],
  mistakes: [
    { title: 'Growing the cash flow without paying for the growth', html: `Growing the last year’s FCFF at g assumes its reinvestment is enough for g. Morrow &amp; Pike’s 2033 reinvestment implies a ${pc(ronicGordon, 0)}% return on new capital; check the implied RONIC every time.` },
    { title: 'A growth rate above the economy’s', html: `A perpetual growth rate above the nominal growth of the economy (for which the risk-free rate, ${pc(MARKET.rf, 2)}% here, is a usable proxy) eventually makes the company bigger than the economy. And as g approaches the WACC the value explodes.` },
    { title: 'Treating an exit multiple as intrinsic', html: 'A peer multiple puts today’s market pricing into the terminal value. Convert it to its implied growth and return, and use it as a check, not the answer.' },
    { title: 'Normalising nothing', html: 'Peak margins, capex at or below depreciation, and no working-capital investment in the final year all inflate the terminal value, and the formula multiplies the error for ever.' },
    { title: 'Mixing real and nominal', html: 'A nominal WACC needs a nominal growth rate that includes inflation; a real growth rate with a nominal WACC understates the terminal value, and the reverse overstates it.' },
  ],
  application: [
    { p: '<b>Fairness opinions.</b> When a board’s adviser presents a DCF range in support of a deal, it usually shows the terminal value both ways, by perpetual growth and by exit multiple, with each one’s implied counterpart. A wide gap between them is a warning that one of the two is inconsistent.' },
    { p: '<b>Equity research.</b> Analysts who use the value-driver form make the source of value explicit: a company’s worth is its current profit capitalised at the WACC, plus the value of its future growth, which depends on the spread between RONIC and the WACC. It is a direct way to argue about competitive advantage.' },
    { p: '<b>Buyouts.</b> A private-equity fund really does plan to sell, usually after about five years, so an exit multiple is a natural way to model its proceeds. The discipline is the same: a fund that assumes it will sell at a higher multiple than it paid is betting on the market, not on the business. The leveraged-buyout lesson tests Ironbridge’s exit assumptions.' },
    { p: '<b>Assets with a finite life.</b> A mine, a lease or a licence does not last for ever. Damodaran suggests a growing annuity, or a liquidation value, in place of a perpetuity when the business has a natural end.' },
    { p: '<b>Reverse engineering a price.</b> F06’s <g>reverse discounted cash flow</g> solves for the growth a share price implies; the same logic applied to the terminal value turns any multiple into an implied growth and return.' },
    { case: `The committee records that its central $${pG.per.toFixed(2)} rests on a terminal value that assumes high returns on new investment. On Morrow &amp; Pike’s current ${pc(roic, 1)}% return on capital the standalone value is $${pV.per.toFixed(2)}; on the pre-bid multiple, $${pX.per.toFixed(2)}. Its standalone range is therefore roughly $${pV.per.toFixed(0)}–${pX.per.toFixed(0)} a share, and Harbour Street’s $${DEAL.offer.toFixed(2)} is above the top of it.` },
  ],
  summary: [
    `The terminal value is ${pc(M.tvShare, 0)}% of Morrow &amp; Pike’s enterprise value; its assumptions matter more than anything in the forecast years.`,
    'Gordon: TV = FCFF(N+1) ÷ (WACC − g). Exit multiple: TV = final EBITDA × multiple. Value driver: TV = NOPAT(N+1) × (1 − g ÷ RONIC) ÷ (WACC − g).',
    `Growth adds value only when RONIC > WACC; at RONIC = WACC the terminal value is NOPAT ÷ WACC whatever g is ($${f(T.noGrowth)} million for Morrow &amp; Pike).`,
    `Morrow &amp; Pike’s Gordon terminal value implies a ${pc(ronicGordon, 0)}% return on new capital; at its ${pc(roic, 1)}% ROIC the value is $${pV.per.toFixed(2)} a share, not $${pG.per.toFixed(2)}.`,
    `Translate methods into each other: the Gordon value implies ${f(T.impliedMultiple, 2)} times EBITDA; the ${f(T.exitMultiple, 2)} times exit multiple implies ${pc(T.impliedGrowthExit, 2)}% growth for ever.`,
    'Keep g below the economy’s nominal growth (the risk-free rate is a usable cap), and normalise the final year before multiplying it into perpetuity.',
  ],
  glossary: [
    { term: 'Exit multiple', def: 'A multiple, usually of EBITDA, at which a DCF or buyout model assumes the business could be sold at the end of its forecast, used to estimate a terminal value.' },
    { term: 'Return on new invested capital', def: 'The after-tax operating return earned on capital invested from now on, as opposed to the return on the capital already in the business. Abbreviated RONIC.' },
    { term: 'Reinvestment rate', def: 'The share of after-tax operating profit (NOPAT) reinvested in capital spending net of depreciation and in working capital; in a steady state it equals growth ÷ the return on new invested capital.' },
    { term: 'Value-driver formula', def: 'A terminal value that pays for growth: NOPAT(N+1) × (1 − g ÷ RONIC) ÷ (WACC − g). It shows that growth adds value only when the return on new invested capital exceeds the WACC.' },
    { term: 'Stable growth rate', def: 'The constant growth rate assumed for ever after a forecast; it cannot exceed the long-run nominal growth of the economy in which the business operates.' },
  ],
  references: [
    { text: 'Damodaran, A. <i>Terminal Value: The Tail That Wags the Dog?</i> Slide deck, Stern School of Business, New York University (the growth cap and the risk-free rate as its proxy; growth = reinvestment rate × return on capital; exit multiples as pricing).', url: 'https://pages.stern.nyu.edu/~adamodar/pdfiles/country/TerminalValue.pdf', checked: '2026-12-18' },
    { text: 'Damodaran, A. (2006). <i>Valuation Approaches and Metrics: A Survey of the Theory and Evidence</i>. Stern School of Business, New York University.', url: 'https://pages.stern.nyu.edu/~adamodar/pdfiles/papers/valuesurvey.pdf', checked: '2026-12-18' },
  ],
  checks: [
    { what: 'PV of forecast FCFF, $m', value: F.reduce((a, r, i) => a + r.fcff / (1 + wacc) ** (i + 0.5), 0), shown: 318.0, tol: 0.05 },
    { what: 'PV of terminal value, $m', value: T.gordon / (1 + wacc) ** 4.5, shown: 1004.9, tol: 0.05 },
    { what: 'EV, $m', value: M.dcf.sumPv + M.dcf.pvTv, shown: 1322.9, tol: 0.05 },
    { what: 'TV share, %', value: M.dcf.pvTv / M.ev * 100, shown: 76, tol: 0.5 },
    { what: 'FCFF 2033, $m', value: last.nopat + last.da - last.capex - last.dNwc, shown: 88.3, tol: 0.05 },
    { what: 'FCFF 2034, $m', value: last.fcff * 1.03, shown: 91.0, tol: 0.05 },
    { what: 'Gordon TV, $m', value: last.fcff * 1.03 / (wacc - 0.03), shown: 1487.9, tol: 0.05 },
    { what: 'WACC, %', value: wacc * 100, shown: 9.11, tol: 0.005 },
    { what: 'exit multiple', value: (MORROW.undisturbed.price * M.market.undisturbed.diluted + M.claims) / MORROW.fy2028.ebitda, shown: 10.26, tol: 0.005 },
    { what: 'EBITDA 2033, $m', value: last.ebit + last.da, shown: 170.2, tol: 0.05 },
    { what: 'exit TV, $m', value: T.exitMultiple * last.ebitda, shown: 1745.8, tol: 0.05 },
    { what: 'ROIC FY2028, %', value: MORROW.fy2028.ebit * 0.75 / (B.bookEquity + B.debt - B.cash) * 100, shown: 10.92, tol: 0.005 },
    { what: 'value-driver TV, $m', value: nopat34 * (1 - 0.03 / roic) / (wacc - 0.03), shown: 1217.6, tol: 0.05 },
    { what: 'Gordon implied multiple', value: T.gordon / last.ebitda, shown: 8.74, tol: 0.005 },
    { what: 'value-driver multiple', value: T.valueDriver / last.ebitda, shown: 7.16, tol: 0.005 },
    { what: 'EV with Gordon, $m', value: pG.ev, shown: 1322.9, tol: 0.05 },
    { what: 'EV with exit, $m', value: M.dcf.sumPv + T.exit / (1 + wacc) ** 4.5, shown: pX.ev, tol: 1e-6 },
    { what: 'EV with driver, $m', value: M.dcf.sumPv + T.valueDriver / (1 + wacc) ** 4.5, shown: pV.ev, tol: 1e-6 },
    { what: 'per share Gordon', value: M.perShare, shown: 29.43, tol: 0.005 },
    { what: 'per share exit', value: T.perShareExit, shown: 33.56, tol: 0.005 },
    { what: 'per share driver', value: T.perShareDriver, shown: 25.07, tol: 0.005 },
    { what: 'per share exit (lesson)', value: pX.per, shown: 33.56, tol: 0.005 },
    { what: 'per share driver (lesson)', value: pV.per, shown: 25.07, tol: 0.005 },
    { what: 'per share with no value from growth', value: pN.per, shown: 23.57, tol: 0.005 },
    { what: 'per share Gordon (lesson)', value: pG.per, shown: 29.43, tol: 0.005 },
    { what: 'implied RONIC rounded, %', value: 0.03 / 0.1136 * 100, shown: 26, tol: 0.5 },
    { what: 'undisturbed price, $', value: MORROW.undisturbed.price, shown: 29.00, tol: 1e-9 },
    { what: 'value-driver value below the undisturbed price', value: pV.per < MORROW.undisturbed.price ? 1 : 0, shown: 1, tol: 0 },
    { what: 'range exit − driver, $', value: T.perShareExit - T.perShareDriver, shown: 8.49, tol: 0.005 },
    { what: 'NOPAT 2033, $m', value: last.ebit * 0.75, shown: 99.6, tol: 0.05 },
    { what: 'NOPAT 2034, $m', value: last.ebit * 0.75 * 1.03, shown: 102.6, tol: 0.05 },
    { what: 'no-growth TV, $m', value: last.ebit * 0.75 * 1.03 / wacc, shown: 1126.0, tol: 0.05 },
    { what: 'value driver at RONIC = WACC equals NOPAT/WACC', value: DL.valueDriverTV({ nopat1: nopat34, g: 0.03, ronic: wacc, r: wacc }), shown: 1126.0, tol: 0.05 },
    { what: 'growth value at ROIC, $m', value: T.valueDriver - T.noGrowth, shown: 91.6, tol: 0.05 },
    { what: 'growth value in Gordon, $m', value: T.gordon - T.noGrowth, shown: 361.9, tol: 0.05 },
    { what: 'Gordon growth value ÷ driver growth value (almost four)', value: growthGordon / growthDriver, shown: 3.95, tol: 0.05 },
    { what: '2033 reinvestment, $m', value: last.capex - last.da + last.dNwc, shown: 11.3, tol: 0.05 },
    { what: 'capex 2033, $m', value: last.capex, shown: 46.1, tol: 0.05 },
    { what: 'D&A 2033, $m', value: last.da, shown: 37.3, tol: 0.05 },
    { what: 'ΔNWC 2033, $m', value: last.dNwc, shown: 2.5, tol: 0.05 },
    { what: '2033 reinvestment rate, %', value: (last.capex - last.da + last.dNwc) / last.nopat * 100, shown: 11.36, tol: 0.005 },
    { what: '2033 reinvestment rate = 1 − FCFF/NOPAT, %', value: (1 - last.fcff / last.nopat) * 100, shown: 11.36, tol: 0.005 },
    { what: 'implied RONIC of the Gordon TV, %', value: 0.03 / (1 - fcff34 / nopat34) * 100, shown: 26.4, tol: 0.05 },
    { what: 'reinvestment needed at ROIC, %', value: 0.03 / roic * 100, shown: 27.46, tol: 0.005 },
    { what: 'value driver (1 − g/RONIC)', value: 1 - 0.03 / roic, shown: 0.7254, tol: 0.00005 },
    { what: 'implied growth of the exit TV, %', value: (T.exit * wacc - last.fcff) / (T.exit + last.fcff) * 100, shown: 3.86, tol: 0.005 },
    { what: 'reinvestment for exit growth at ROIC, %', value: T.impliedGrowthExit / roic * 100, shown: 35.3, tol: 0.05 },
    { what: 'exit per share above Gordon, $', value: T.perShareExit - M.perShare, shown: 4.14, tol: 0.005 },
    { what: 'Gordon above driver, $', value: M.perShare - T.perShareDriver, shown: 4.36, tol: 0.005 },
    { what: 'exit TV share of EV, %', value: shareX * 100, shown: 79, tol: 0.5 },
    { what: 'capex ÷ D&A 2033', value: last.capex / last.da, shown: 1.24, tol: 0.005 },
    { what: 'per share at no growth value (Which RONIC)', value: T.noGrowth > 0 ? pN.per : 0, shown: 23.57, tol: 0.005 },
    { what: 'TV discount factor 4.5 years', value: (1 + wacc) ** -4.5, shown: 0.6754, tol: 0.00005 },
    { what: 'sensitivity rows: Gordon at 3% equals the base value', value: sens[2].gordon, shown: 29.43, tol: 0.005 },
    { what: 'sensitivity rows: driver at 3% equals the value-driver value', value: sens[2].driver, shown: 25.07, tol: 0.005 },
    { what: 'half-point change in g moves Gordon value by more than $1 (smallest step)', value: Math.min(...sens.slice(1).map((r, i) => r.gordon - sens[i].gordon)), shown: 1.65, tol: 0.005 },
    { what: 'bus operator TV at 15%', value: 50 * (1 - 0.03 / 0.15) / 0.06, shown: 666.7, tol: 0.05 },
    { what: 'bus operator TV at 9%', value: 50 / 0.09, shown: 555.6, tol: 0.05 },
    { what: 'bus operator TV at 6%', value: 50 * 0.5 / 0.06, shown: 416.7, tol: 0.05 },
    { what: 'bus reinvestment at 9%, %', value: 0.03 / 0.09 * 100, shown: 33.3, tol: 0.05 },
    { what: 'bus growth value at 15%', value: 50 * 0.8 / 0.06 - 50 / 0.09, shown: 111.1, tol: 0.05 },
    { what: 'bus growth loss at 6%', value: 50 / 0.09 - 50 * 0.5 / 0.06, shown: 138.9, tol: 0.05 },
  ],
};
