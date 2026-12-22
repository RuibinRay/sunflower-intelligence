// cost-volume-profit.js — F12 · Cost-volume-profit analysis. Content only; exercises are in cost-volume-profit.ex.js.
// Figures from case.js: BUDGET_2030, PRICES_2030, KILNWORTH_2030, WHOLESALE_TERMS, ROASTERY, TAX_RATE and DERIVED
// (cvp, indifference, budget, foh): the roastery as a whole at the 2030 budget mix, with the coffee Lantern uses itself
// valued at the Kilnworth prices it would otherwise pay. Computed here with core/managerial.js: break-even, target
// profit, margin of safety, operating leverage, the wholesale mix break-even and the indifference point with Kilnworth.
// F05's roaster break-even is cited from that lesson. OpenStax is real and sourced. `checks` recompute every figure by
// hand from the recipe, the formats and the prices.
import { BUDGET_2030, KILNWORTH_2030, WHOLESALE_TERMS, ROASTERY, TAX_RATE, PRODUCTS, PEOPLE, DERIVED as D } from './case.js?v=52';
import { ROASTER as F05_ROASTER } from '../f05/case.js?v=52';
import * as M from '../../../core/managerial.js?v=52';

const f0 = (x) => Math.round(x).toLocaleString('en-US').replace(/^-/, '−');
const f2 = (x) => x.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).replace(/^-/, '−');
const pc = (x, d = 1) => (x * 100).toFixed(d);

// ---------------------------------------------------------------- the roastery at the 2030 budget mix
const C = D.cvp, B = D.budget, IN = D.indifference, FOH = D.foh.total;
const kg = B.kg, kgInt = B.internal, kgWs = B.wholesale;
const trade = WHOLESALE_TERMS.tradeMarketing;
const revenue = B.internalAtKilnworth + B.wholesaleRevenue;
const varTotal = B.variable + B.delivery + B.commission;
const cmTotal = revenue - varTotal, oi = cmTotal - C.fixed;
const be = M.breakEvenUnits(C), beRev = M.breakEvenRevenue({ fixed: C.fixed, cmRatio: C.cmRatio });
const mos = M.marginOfSafety({ sales: kg, breakEven: be, price: C.price });
const dol = M.operatingLeverage({ contribution: cmTotal, operatingIncome: oi });
const target = M.targetVolume({ ...C, targetProfit: 30_000, taxRate: TAX_RATE });
const down10 = M.profitAt(kg * 0.9, C);
const at4000 = M.profitAt(4_000, C), dol4000 = 4_000 * C.cm / at4000;
const k250 = KILNWORTH_2030.perKg['250g'];
const whatIf = [
  ['Budget', C.price, C.variable, C.fixed],
  ['Average price 5% lower', C.price * 0.95, C.variable, C.fixed],
  ['Variable cost 10% higher', C.price, C.variable * 1.1, C.fixed],
  ['Fixed costs 10% higher', C.price, C.variable, C.fixed * 1.1],
].map(([name, P, V, F]) => ({ name, cm: P - V, be: F / (P - V), oi: kg * (P - V) - F }));
const cashFixed = D.foh.cash + trade, cashBe = cashFixed / C.cm;

// wholesale mix (per kg: price, variable incl. delivery and commission)
const WS = C.wholesaleMix, wsKg = WS.reduce((s, p) => s + p.mix, 0);
// Lantern's own coffee: each format at its own Kilnworth price and its own variable cost
// (the same basis as DERIVED.cvp.internalShortfall and wholesaleBreakEven)
const internalVar = B.variable - B.wholesaleVariable, internalCm = B.internalAtKilnworth - internalVar;
const uncovered = FOH - internalCm, wsNeed = uncovered + trade;
const wsBE = M.multiProductBreakEven({ products: WS, fixed: wsNeed });
const indiffOwn = FOH / (B.internalAtKilnworth / kgInt - internalVar / kgInt);
const ownPrice = B.internalAtKilnworth / kgInt, ownVar = internalVar / kgInt;
const wsGrowth = (target.pretax - oi) / wsBE.weightedCm;   // extra wholesale kg for the target if Lantern's own use does not grow
const hbOnly = { cm: WS[0].price - WS[0].variable, be: wsNeed / (WS[0].price - WS[0].variable) };
const zeroCheck = internalCm + wsBE.units * wsBE.weightedCm - FOH - trade;

// ---------------------------------------------------------------- independent recomputations for checks
const GP = { Brazil: 8.2, Colombia: 10.4, Ethiopia: 12.6, Sumatra: 11.8 };
const REC = { HB: { Brazil: 0.6, Colombia: 0.25, Ethiopia: 0.15 }, ER: { Brazil: 0.7, Sumatra: 0.3 }, CO: { Colombia: 1 }, ET: { Ethiopia: 1 }, SU: { Sumatra: 1 } };
const PACK = { '250g': 1.4, '1kg': 0.9, '5kg': 0.4 }, PACKH = { '250g': 0.16, '1kg': 0.05, '5kg': 0.02 };
const vHand = (p, f) => 1.19 * Object.entries(REC[p]).reduce((s, [o, w]) => s + w * GP[o], 0) + PACK[f] + (0.04 + PACKH[f]) * (25 + 6);
const LINES = [['HB', '250g', 0, 500], ['HB', '1kg', 0, 150], ['HB', '1kg', 0, 150], ['HB', '5kg', 0, 100], ['HB', '1kg', 1, 1300], ['ER', '250g', 0, 200], ['ER', '1kg', 0, 100], ['ER', '5kg', 0, 1000], ['ER', '5kg', 1, 400], ['CO', '250g', 0, 200], ['CO', '1kg', 1, 250], ['ET', '250g', 0, 200], ['ET', '1kg', 1, 200], ['SU', '250g', 0, 150], ['SU', '1kg', 1, 100]];
const WSP = { HB: 30, ER: 29, CO: 36, ET: 40, SU: 38 }, KW = { '250g': 37.5, '1kg': 36.5, '5kg': 35 };
const h = {};
h.kg = LINES.reduce((s, l) => s + l[3], 0);
h.int = LINES.filter((l) => !l[2]).reduce((s, l) => s + l[3], 0);
h.ws = h.kg - h.int;
h.var = LINES.reduce((s, l) => s + l[3] * vHand(l[0], l[1]), 0);
h.wsRev = LINES.filter((l) => l[2]).reduce((s, l) => s + l[3] * WSP[l[0]], 0);
h.intKw = LINES.filter((l) => !l[2]).reduce((s, l) => s + l[3] * KW[l[1]], 0);
h.rev = h.wsRev + h.intKw;
h.vtot = h.var + 1.2 * h.ws + 0.05 * h.wsRev;
h.fixed = 45_000 + 7_000 + 2_500 + 3_600 + 1_400 + 1_500 + 2_000 + 1_500;
h.price = h.rev / h.kg; h.v = h.vtot / h.kg; h.cm = h.price - h.v;
h.be = h.fixed / h.cm;
h.oi = h.kg * h.cm - h.fixed;
h.avgVar = h.var / h.kg;
h.indiff = (h.fixed - 1_500) / (37.5 - h.avgVar);
const wsLine = (p, f) => ({ price: WSP[p], v: vHand(p, f) + 1.2 + 0.05 * WSP[p] });
h.wsLines = { HB: [wsLine('HB', '1kg'), 1300], ER: [wsLine('ER', '5kg'), 400], CO: [wsLine('CO', '1kg'), 250], ET: [wsLine('ET', '1kg'), 200], SU: [wsLine('SU', '1kg'), 100] };
h.wsCm = Object.values(h.wsLines).reduce((s, [l, m]) => s + m * (l.price - l.v), 0) / 2250;
h.intVar = LINES.filter((l) => !l[2]).reduce((s, l) => s + l[3] * vHand(l[0], l[1]), 0);
h.wsBe = (64_500 - (h.intKw - h.intVar)) / h.wsCm;

export default {
  slug: 'cost-volume-profit',
  title: 'Cost-volume-profit analysis',
  blurb: 'Contribution margin, break-even, target profit, margin of safety and operating leverage for Lantern’s planned roastery, the break-even for a mix of wholesale coffees, and the volume at which roasting becomes cheaper than buying from Kilnworth.',
  status: 'reviewed',
  objectives: [
    'Calculate contribution margin per unit and the contribution margin ratio, and explain what they measure.',
    'Calculate break-even volume and revenue, and the volume needed for a target profit before and after tax.',
    'Calculate the margin of safety and the degree of operating leverage, and explain why leverage rises near break-even.',
    'Find the break-even point for a mix of products using a weighted average contribution margin.',
    'Find the indifference point between two cost structures and use it in a make-or-buy decision.',
    'State the assumptions of cost-volume-profit analysis and when they fail.',
  ],
  prerequisites: [
    { lesson: 'f12/cost-behaviour', why: 'Fixed and variable costs, the relevant range and contribution margin.' },
  ],
  case: 'lantern',
  concept: [
    { case: `October 2029. Ana Lim must decide this month whether to order ${ROASTERY.machine} for $${f0(ROASTERY.price)} and hire ${PEOPLE.kwame.name} as head roaster, or renew with Kilnworth Roasting. The 2030 plan is to roast ${f0(kg)} kg: ${f0(kgInt)} kg for Lantern’s own shop, events and cafés, and ${f0(kgWs)} kg for wholesale customers. Before the board meets, Hollis Avery wants three answers: how many kilograms the roastery must sell to break even, how far sales could fall before it loses money, and whether roasting only for Lantern’s own use would ever pay.` },
    { p: `<g>Cost-volume-profit analysis</g> (CVP) answers questions like these by modelling profit as a function of volume, given prices and a split of costs into variable and fixed. It is the cost behaviour of the previous lesson put to work. For the roastery, “sales” has two parts: wholesale coffee, sold for cash, and the coffee Lantern uses itself, which saves what Kilnworth would have charged. CVP values that internal coffee at Kilnworth’s 2030 prices ($${f2(KILNWORTH_2030.perKg['250g'])}, $${f2(KILNWORTH_2030.perKg['1kg'])} and $${f2(KILNWORTH_2030.perKg['5kg'])} a kilogram for 250 g, 1 kg and 5 kg bags), because that is the cost Lantern avoids by roasting.` },
    { p: `Valuing the internal coffee this way is a choice, and an important one. If Lantern roasts, the money it stops paying Kilnworth is exactly as real as cash from a wholesale customer; if it does not roast, that money is spent. Valuing internal coffee at the roastery’s own cost instead would make the roastery look as if it earned nothing on more than half its output, and would hide the question that matters: is roasting cheaper than buying? Pricing an internal transfer at what the buyer would otherwise pay returns in the Performance and control module.` },
  ],
  theory: [
    { h: 'Contribution margin' },
    { p: `At the 2030 budget mix the roastery’s ${f0(kg)} kg would bring in $${f0(revenue)}: $${f0(B.internalAtKilnworth)} of Kilnworth purchases avoided and $${f0(B.wholesaleRevenue)} of wholesale sales, an average of $${f2(C.price)} a kilogram. Variable costs are green coffee, bags, labour and variable overhead ($${f0(B.variable)}), delivery to wholesale customers at $${f2(WHOLESALE_TERMS.deliveryPerKg)} a kilogram ($${f0(B.delivery)}) and the rep’s ${pc(WHOLESALE_TERMS.commission, 0)}% commission ($${f0(B.commission)}): $${f2(C.variable)} a kilogram on average. The <g>contribution margin</g> is therefore $${f2(C.cm)} a kilogram, and the contribution margin ratio is ${pc(C.cmRatio)}%: each dollar of sales contributes about ${f0(C.cmRatio * 100)} cents towards fixed costs.` },
    { p: `Fixed costs are the $${f0(FOH)} fixed overhead budget from the cost card (Kwame’s salary, depreciation, maintenance, the kitchen corner’s sublet value, utilities, insurance and cupping) plus the $${f0(trade)} trade-marketing budget for wholesale: $${f0(C.fixed)}. Interest on the $${f0(ROASTERY.loan.amount)} Coastline equipment loan is a financing cost and is left out of operating CVP.` },
    { math: String.raw`\text{Operating income} = (P - V) \times Q - F` },
    { h: 'Break-even and target profit' },
    { p: `The <g>break-even point</g> is where contribution just covers fixed costs: <m>Q^* = F \\div (P - V)</m> in units, or <m>F \\div \\text{CM ratio}</m> in revenue. To earn a target operating income, add it to the fixed costs before dividing. A target <i>after</i> tax must first be grossed up: operating income needed = after-tax target ÷ (1 − tax rate). Lantern’s tax rate is ${pc(TAX_RATE, 0)}%. Break-even is a floor for planning, not a goal: at break-even the owners earn nothing on the $${f0(ROASTERY.cost)} the installed roaster costs, which is why Hollis also asks what volume would earn a reasonable profit.` },
    { math: String.raw`Q_{\text{target}} = \frac{F + \dfrac{\text{target after tax}}{1 - t}}{P - V}` },
    { h: 'Margin of safety and operating leverage' },
    { p: `The <b>margin of safety</b> in CVP is how far budgeted sales can fall before the business reaches break-even: budgeted volume minus break-even volume, in units or dollars, or as a share of budgeted sales. (In investing, the same phrase means something different: the gap between a share’s estimated value and its price.)` },
    { p: `<g>Operating leverage</g> measures how sensitive operating income is to volume. The <g>degree of operating leverage</g> at a given volume is contribution margin ÷ operating income; a 1% change in volume changes operating income by that many per cent. Because operating income is contribution minus fixed costs, it is small near break-even, so the ratio is large there and falls as volume grows. At any volume, DOL is exactly 1 ÷ the margin-of-safety ratio. A business that swaps variable costs for fixed ones, as Lantern does by roasting instead of buying, raises its operating leverage.` },
    { p: `Buying from Kilnworth has no fixed cost at all: if Lantern sells 10% less coffee, it simply buys 10% less. Roasting turns most of that per-kilogram price into a salary, a machine and a kitchen corner, whose cost Lantern bears whatever happens. The reward is a lower cost on every kilogram above the indifference point; the risk is that a fall in volume now hits operating income several times as hard. Neither structure is better in general. A business that is confident of its volume, or that can sell spare output elsewhere, can afford more leverage.` },
    { figure: {
      svg: '<svg viewBox="0 0 560 260" xmlns="http://www.w3.org/2000/svg" font-family="inherit" font-size="12"><g stroke="var(--rule-strong)" stroke-width="1"><line x1="50" y1="220" x2="540" y2="220"/><line x1="50" y1="20" x2="50" y2="220"/></g><line x1="50" y1="220" x2="530" y2="28" stroke="var(--series-1)" stroke-width="2.5"/><line x1="50" y1="150" x2="530" y2="78" stroke="var(--series-2)" stroke-width="2.5"/><line x1="50" y1="150" x2="530" y2="150" stroke="var(--ink-3)" stroke-width="1.5" stroke-dasharray="5 4"/><line x1="330" y1="108" x2="330" y2="220" stroke="var(--ink-3)" stroke-dasharray="3 3"/><circle cx="330" cy="108" r="4.5" fill="var(--ink)"/><g fill="var(--ink)"><text x="440" y="52" text-anchor="end">Revenue</text><text x="455" y="108">Total cost</text><text x="455" y="166" fill="var(--ink-3)">Fixed cost</text><text x="318" y="96" text-anchor="end">Break-even</text><text x="300" y="238" text-anchor="middle">Volume</text><text x="16" y="120" transform="rotate(-90 16 120)" text-anchor="middle">Dollars</text><text x="480" y="72" fill="var(--ink-3)">profit</text><text x="120" y="174" fill="var(--ink-3)">loss</text></g></svg>',
      caption: 'A cost-volume-profit chart: revenue rises from zero; total cost starts at the fixed cost and rises by the variable cost per unit. They cross at the break-even point; the gap above it is profit, below it loss.',
      alt: 'A line chart with volume on the horizontal axis and dollars on the vertical. A revenue line starts at the origin and rises steeply. A total cost line starts higher, at the level of a dashed horizontal fixed-cost line, and rises less steeply. The two lines cross at a marked break-even point; to the left the gap is labelled loss and to the right profit.',
    } },
    { h: 'What if? Changing one input at a time' },
    { p: `Because every CVP relationship is a short formula, a manager can change one input and see the effect at once. The table shows the roastery’s break-even and budgeted operating income when price, variable cost or fixed costs move. A 5% cut in average price does more damage than a 10% rise in fixed costs, because the base is larger: 5% of $${f0(revenue)} of sales is $${f0(0.05 * revenue)}, while 10% of $${f0(C.fixed)} of fixed costs is $${f0(0.1 * C.fixed)}; that is why Ana is wary of the volume discounts some wholesale buyers ask for.` },
    { table: {
      caption: 'The roastery’s break-even and operating income at the budget volume, one change at a time (fictional)',
      head: ['Case', 'Contribution a kg ($)', 'Break-even (kg)', `Operating income at ${f0(kg)} kg ($)`],
      rows: whatIf.map((w) => [w.name, f2(w.cm), f0(w.be), f0(w.oi)]),
      align: ['l', 'r', 'r', 'r'],
    } },
    { p: `Two other break-evens are worth knowing. A <b>cash break-even</b> leaves out fixed costs that are not paid in cash: the $${f0(ROASTERY.depreciation)} of depreciation and the $${f0(ROASTERY.occupancy.annual)} sublet value Lantern gives up but does not pay. Cash fixed costs are $${f0(cashFixed)}, so the roastery covers its cash costs at ${f0(cashBe)} kg, before repaying the equipment loan. And a break-even for one product alone shows the effect of mix: if every wholesale kilogram were House Blend in 1 kg bags, the lowest-margin wholesale coffee at $${f2(hbOnly.cm)} a kilogram, the wholesale break-even in the applied example below would be ${f0(hbOnly.be)} kg instead of ${f0(wsBE.units)}.` },
    { p: `The CVP chart in the explorer below draws revenue and total cost against volume, with operating income (a profit-volume line) underneath. The profit line starts at minus the fixed costs, crosses zero at break-even, and rises with a slope equal to the contribution margin. The vertical distance between the budget volume and break-even on that line is the margin of safety; the steepness of the line relative to its height at the budget is operating leverage.` },
    { h: 'More than one product: the sales mix' },
    { p: `When a business sells several products, break-even depends on the <g>sales mix</g>, the proportions in which they are sold. Under an assumed mix, the products can be treated as one composite product whose contribution margin is the average of the products’ margins weighted by their shares of volume, the <g>weighted average contribution margin</g>. Break-even in total units is fixed costs ÷ that weighted margin; each product’s break-even is its share of the total. If the mix shifts towards lower-margin products, break-even rises even though no price or cost has changed.` },
    { table: {
      caption: 'Wholesale coffee, 2030 budget mix (fictional)',
      head: ['Coffee', 'Budget kg', 'Price a kg ($)', 'Variable cost a kg incl. delivery and commission ($)', 'Contribution a kg ($)'],
      rows: WS.map((p) => [PRODUCTS[p.name].name, f0(p.mix), f2(p.price), f2(p.variable), f2(p.price - p.variable)]),
      foot: [['Weighted average', f0(wsKg), f2(wsBE.weightedPrice), f2(wsBE.weightedPrice - wsBE.weightedCm), f2(wsBE.weightedCm)]],
      align: ['l', 'r', 'r', 'r', 'r'],
    } },
    { h: 'Indifference: roast or buy?' },
    { p: `Two ways of getting the same thing often differ in cost structure: one with high fixed and low variable costs, the other the reverse. The <g>indifference point</g> is the volume at which their total costs are equal: <m>Q = (F_A - F_B) \\div (V_B - V_A)</m>. Below it the low-fixed option is cheaper; above it the low-variable one. As a quick estimate, take buying from Kilnworth to cost its 2029 contract price, $${f2(k250)} a kilogram, and nothing fixed, and roasting to cost $${f0(FOH)} a year of fixed overhead plus the plan’s average variable production cost, $${f2(B.avgVariable)} a kilogram.` },
    { math: String.raw`Q = \frac{${f0(FOH).replace(',', '{,}')}}{${f2(k250)} - ${f2(B.avgVariable)}} \approx ${f0(IN.volume).replace(',', '{,}')}\ \text{kg}` },
    { p: `The quick estimate is not quite like with like. It prices every kilogram as a 250 g bag, but the cafés’ 5 kg bags would cost only $${f2(KILNWORTH_2030.perKg['5kg'])} from Kilnworth, so Lantern’s own coffee would cost $${f2(ownPrice)} a kilogram on average. And it uses the average variable cost of the whole plan, but Lantern’s own coffee has more small bags, which take more labour to pack, so it costs $${f2(ownVar)} to roast. Matching Lantern’s own mix, format by format, cuts the saving to about $${f2(ownPrice - ownVar)} a kilogram and raises the indifference point:` },
    { math: String.raw`Q = \frac{${f0(FOH).replace(',', '{,}')}}{${f2(ownPrice)} - ${f2(ownVar)}} \approx ${f0(indiffOwn).replace(',', '{,}')}\ \text{kg}` },
    { p: `Trust the second figure: it compares what Lantern would really stop paying with what it would really spend. The quick one is a screen, useful when you have only a headline price. Here both give the same answer. Lantern uses about ${f0(kgInt)} kg itself, ${f0(IN.internalShort)} kg short of the quick estimate and ${f0(indiffOwn - kgInt)} kg short of the better one, so roasting only for its own needs would cost more than buying, by $${f0(uncovered)} a year. Wholesale volume is what tips the decision. In 2028 F05 asked the same question in NPV form for a smaller operation: roasting broke even at about 90% of the ${f0(F05_ROASTER.kg)} kg a year Lantern needed, a thin margin, and the roaster did not fit that year’s $40,000 capital budget.` },
    { p: `The indifference point is sensitive to the gap between the two variable costs, because a small gap means each kilogram saves little. If Kilnworth cut its price to $${f2(35)} a kilogram to keep Lantern’s business, the quick estimate would rise to ${f0(FOH / (35 - B.avgVariable))} kg; at $${f2(40)} it would fall to ${f0(FOH / (40 - B.avgVariable))} kg, below Lantern’s own use. That second result shows the danger of the shortcut: with the same $${f2(40 - k250)} added to every format, the format-by-format figure is ${f0(FOH / (ownPrice - ownVar + 40 - k250))} kg, still above it. A rise in green coffee prices narrows the gap too, since it raises roasting’s variable cost but not a fixed-price contract. Kilnworth’s 2029 contract ends on 31 December 2029, so its next offer is one of the numbers Ana should test before signing anything.` },
    { h: 'Assumptions and limits' },
    { list: [
      `Costs are linear within the <g>relevant range</g>. The roaster’s practical capacity is about ${f0(ROASTERY.practicalKg)} kg a year; beyond it a second shift or machine would add a step in fixed costs.`,
      'Selling prices are constant: no volume discounts for large wholesale customers.',
      'The sales mix is constant. A shift from Ethiopia Yirgacheffe to Espresso Roast in 5 kg bags lowers the average margin.',
      'Production equals sales, so no fixed overhead is carried into or out of inventory.',
      `Fixed costs include non-cash items (depreciation of $${f0(ROASTERY.depreciation)}) and an opportunity cost (the $${f0(ROASTERY.occupancy.annual)} sublet value). Cash break-even is lower; the decision uses the full figure because both are real costs of roasting.`,
    ] },
  ],
  formulas: [
    { id: 'vp-cm', name: 'Contribution margin and ratio', tex: String.raw`\text{CM} = P - V, \quad \text{CM ratio} = \frac{P - V}{P}`, where: [['P', 'Selling price per unit', '$'], ['V', 'Variable cost per unit', '$']] },
    { id: 'vp-be', name: 'Break-even point', tex: String.raw`Q^* = \frac{F}{P - V}, \quad \text{Revenue}^* = \frac{F}{\text{CM ratio}}`, where: [[String.raw`Q^*`, 'Break-even volume', 'units'], ['F', 'Fixed costs for the period', '$'], ['P - V', 'Contribution margin per unit', '$'], [String.raw`\text{CM ratio}`, 'Contribution margin ÷ price', '%']] },
    { id: 'vp-target', name: 'Volume for a target profit after tax', tex: String.raw`Q = \frac{F + \text{target} \div (1 - t)}{P - V}`, where: [['Q', 'Volume needed', 'units'], ['F', 'Fixed costs', '$'], [String.raw`\text{target}`, 'Operating income wanted after tax', '$'], ['t', 'Tax rate', '%'], ['P - V', 'Contribution margin per unit', '$']] },
    { id: 'vp-mos', name: 'Margin of safety', tex: String.raw`\text{MoS} = Q_{\text{budget}} - Q^*, \quad \text{MoS ratio} = \frac{Q_{\text{budget}} - Q^*}{Q_{\text{budget}}}`, where: [[String.raw`Q_{\text{budget}}`, 'Budgeted (or actual) volume', 'units'], [String.raw`Q^*`, 'Break-even volume', 'units']] },
    { id: 'vp-dol', name: 'Degree of operating leverage', tex: String.raw`\text{DOL} = \frac{\text{Contribution margin}}{\text{Operating income}} = \frac{1}{\text{MoS ratio}}`, where: [[String.raw`\text{Contribution margin}`, 'Total contribution at the current volume', '$'], [String.raw`\text{Operating income}`, 'Contribution minus fixed costs at that volume', '$']] },
    { id: 'vp-indifference', name: 'Indifference point', tex: String.raw`Q = \frac{F_A - F_B}{V_B - V_A}`, where: [['Q', 'Volume at which the two total costs are equal', 'units'], [String.raw`F_A, V_A`, 'Fixed cost and variable cost per unit of option A (the higher fixed cost)', '$'], [String.raw`F_B, V_B`, 'The same for option B', '$']], note: 'Above Q the option with the lower variable cost is cheaper.' },
  ],
  examples: [
    {
      level: 'simple', title: 'The roastery’s break-even and margin of safety', fictional: true,
      setup: `At the 2030 budget mix the roastery’s average price (including internal coffee at Kilnworth’s prices) is $${f2(C.price)} a kilogram, its variable cost $${f2(C.variable)} and its fixed costs $${f0(C.fixed)}. The budget is ${f0(kg)} kg. Find break-even in kilograms and dollars, and the margin of safety.`,
      steps: [
        `Contribution margin: $${f2(C.price)} − $${f2(C.variable)} = $${f2(C.cm)} a kilogram; ratio $${f2(C.cm)} ÷ $${f2(C.price)} = ${pc(C.cmRatio)}%.`,
        `Break-even, carrying the unrounded margin and ratio: $${f0(C.fixed)} ÷ $${f2(C.cm)} = ${f0(be)} kg, or $${f0(C.fixed)} ÷ ${pc(C.cmRatio)}% = $${f0(beRev)}. (The rounded figures shown give slightly different answers.)`,
        `Margin of safety: ${f0(kg)} − ${f0(be)} = ${f0(mos.units)} kg, $${f0(mos.value)} of sales, ${pc(mos.ratio)}% of the budget.`,
      ],
      answer: `Break-even ${f0(be)} kg ($${f0(beRev)}); margin of safety ${f0(mos.units)} kg, ${pc(mos.ratio)}%.`,
      interpretation: `Sales could fall by about a quarter before the roastery made a loss. Note that this break-even assumes internal and wholesale coffee in the budget proportions. Lantern’s own use does not shrink when wholesale demand does, so the applied example asks the question the other way round: how much wholesale is needed on top of it?`,
    },
    {
      level: 'challenging', title: 'A target after tax, and what operating leverage implies', fictional: true,
      setup: `Hollis Avery asks what volume would give the roastery $30,000 of operating income after Lantern’s ${pc(TAX_RATE, 0)}% tax, and how sensitive the budgeted income is to volume.`,
      steps: [
        `Operating income needed before tax: $30,000 ÷ (1 − ${TAX_RATE}) = $${f0(target.pretax)}.`,
        `Volume: ($${f0(C.fixed)} + $${f0(target.pretax)}) ÷ $${f2(C.cm)} = ${f0(target.units)} kg, $${f0(target.revenue)} of sales.`,
        `At the budget of ${f0(kg)} kg: contribution ${f0(kg)} × $${f2(C.cm)} = $${f0(cmTotal)}; operating income $${f0(cmTotal)} − $${f0(C.fixed)} = $${f0(oi)}; DOL = $${f0(cmTotal)} ÷ $${f0(oi)} = ${f2(dol)}, which is 1 ÷ ${pc(mos.ratio)}%.`,
        `A 10% fall in volume to ${f0(kg * 0.9)} kg cuts operating income by about ${f2(dol)} × 10% = ${pc(dol * 0.1, 0)}%, to $${f0(down10)}. At ${f0(4_000)} kg, nearer break-even, DOL would be ${f2(dol4000)}.`,
      ],
      answer: `${f0(target.units)} kg for $30,000 after tax. DOL at the budget is ${f2(dol)}: a 10% fall in volume cuts operating income by ${pc(dol * 0.1, 0)}%.`,
      interpretation: `The target needs ${pc(target.units / kg - 1, 0)}% more volume than the budget, still inside the ${f0(ROASTERY.practicalKg)} kg practical capacity. It also assumes that Lantern’s own use grows in step. If own use stays at ${f0(kgInt)} kg and only wholesale grows, the extra $${f0(target.pretax - oi)} needs ${f0(wsGrowth)} more wholesale kilograms at $${f2(wsBE.weightedCm)} each, about ${f0(kg + wsGrowth)} kg in all. The high DOL is the price of swapping Kilnworth’s per-kilogram price for a salary and a machine: good years are much better, bad years much worse.`,
    },
    {
      level: 'applied', title: 'Is wholesale worth it? Indifference and the mix break-even', fictional: true,
      setup: `Ana wants to know whether roasting pays without wholesale, and if not, how many wholesale kilograms it needs at the budget mix. Use Kilnworth’s $${f2(k250)} a kilogram, the roastery’s $${f0(FOH)} of fixed overhead, a variable production cost of $${f2(B.avgVariable)} a kilogram and the wholesale mix in the table above, which must also pay for the $${f0(trade)} trade-marketing budget.`,
      steps: [
        `Quick indifference: $${f0(FOH)} ÷ ($${f2(k250)} − $${f2(B.avgVariable)}) = ${f0(IN.volume)} kg. Lantern’s own ${f0(kgInt)} kg is ${f0(IN.internalShort)} kg short.`,
        `That quick estimate prices every internal kilogram at $${f2(k250)} and at the plan’s average variable cost. The figure to trust uses each format at its own Kilnworth price and its own variable cost. Lantern’s own coffee would cost $${f0(B.internalAtKilnworth)} from Kilnworth (an average of $${f2(B.internalAtKilnworth / kgInt)} a kilogram, because the cafés’ 5 kg bags cost only $${f2(KILNWORTH_2030.perKg['5kg'])}) and $${f0(internalVar)} to roast: a saving of $${f0(internalCm)}, $${f0(uncovered)} short of the fixed overhead. Indifference is $${f0(FOH)} ÷ ($${f2(ownPrice)} − $${f2(ownVar)}) ≈ ${f0(indiffOwn)} kg, ${f0(indiffOwn - kgInt)} kg above Lantern’s own use.`,
        `Wholesale must cover the $${f0(uncovered)} plus the $${f0(trade)} trade marketing: $${f0(wsNeed)}.`,
        `Weighted average contribution margin of the wholesale mix: $${f2(wsBE.weightedCm)} a kilogram (ratio ${pc(wsBE.weightedCmRatio)}%). Break-even: $${f0(wsNeed)} ÷ $${f2(wsBE.weightedCm)} = ${f0(wsBE.units)} kg, $${f0(wsBE.revenue)} of wholesale sales.`,
        `By coffee, in the budget mix: ${WS.map((p, i) => `${PRODUCTS[p.name].name} ${f2(wsBE.byProduct[i].units)} kg`).join(', ')}.`,
      ],
      answer: `Roasting for internal use alone costs $${f0(uncovered)} a year more than buying (indifference is about ${f0(indiffOwn)} kg, or ${f0(IN.volume)} on the quick estimate, against ${f0(kgInt)} kg of own use); about ${f0(wsBE.units)} kg of wholesale sales at the budget mix makes it break even, against ${f0(kgWs)} kg budgeted.`,
      interpretation: `The roastery’s case rests on wholesale: the ${f0(kgWs)} kg budgeted is about ${(kgWs / wsBE.units).toFixed(1)} times the ${f0(wsBE.units)} kg needed, a reasonable cushion, but if the wholesale customers do not appear, Lantern would be paying $${f0(uncovered)} a year more for its own coffee than Kilnworth charges, while still repaying the $${f0(ROASTERY.loan.amount)} equipment loan.`,
    },
  ],
  demo: [
    { widget: 'vp-explorer', intro: 'Change the roastery’s volume, prices, variable costs and fixed costs and watch break-even, the margin of safety and operating leverage. The chart is a CVP chart with the profit line underneath.' },
    { widget: 'vp-indifference', intro: 'Roast or buy: change Kilnworth’s price, green coffee prices and the roastery’s fixed overhead, and see where the cost lines cross relative to Lantern’s own use.' },
  ],
  mistakes: [
    { title: 'Dividing fixed costs by price instead of contribution margin', html: 'Break-even is fixed costs ÷ (price − variable cost). Dividing by price alone ignores that each unit also uses up its own variable cost.' },
    { title: 'Forgetting to gross up an after-tax target', html: `$30,000 after a ${pc(TAX_RATE, 0)}% tax needs $${f0(30_000 / (1 - TAX_RATE))} of operating income, not $${f0(30_000 * (1 + TAX_RATE))}: divide by (1 − t), do not multiply by (1 + t).` },
    { title: 'Averaging contribution margins without weights', html: 'A multi-product break-even uses the average weighted by the sales mix. A simple average of five coffees’ margins treats 100 kg of Sumatra as if it mattered as much as 1,300 kg of House Blend.' },
    { title: 'Using full cost per unit as the variable cost', html: `The cost card’s full cost includes $${f2(D.foh.rate)} a kilogram of fixed overhead. Using it as V counts the fixed costs twice: once in F and again in every unit.` },
    { title: 'Reading break-even outside the relevant range', html: `A break-even volume above practical capacity (${f0(ROASTERY.practicalKg)} kg) or one that assumes prices no customer will pay is not a plan. Check the answer against the range the cost and price assumptions came from.` },
  ],
  application: [
    { p: `The board paper Ana takes to the October 2029 meeting has four numbers on its first page: break-even ${f0(be)} kg; a margin of safety of ${pc(mos.ratio)}% at the ${f0(kg)} kg budget; operating income of $${f0(oi)} at budget with a DOL of ${f2(dol)}; and an indifference point with Kilnworth of about ${f0(indiffOwn)} kg (${f0(IN.volume)} on the quick estimate), above Lantern’s own ${f0(kgInt)} kg. Hollis Avery’s question, whether roasting would ever pay for internal use alone, has a clear answer: not at today’s volumes; internal use would have to grow by about ${pc(indiffOwn / kgInt - 1, 0)}% (${pc(IN.internalShort / kgInt, 0)}% on the quick estimate). The real case is wholesale, which needs about ${f0(wsBE.units)} of the ${f0(kgWs)} budgeted kilograms to cover what internal savings leave uncovered.` },
    { p: `The board approves the roaster on one condition: the monthly report will track wholesale kilograms against the ${f0(wsBE.units)} kg break-even, and the wholesale mix against budget, because a mix tilted towards House Blend in 1 kg bags (the lowest margin a kilogram) would raise it. The Master budget lesson turns this plan into a full budget for 2030.` },
    { p: `Kwame, for their part, points out what CVP leaves out: a new roaster needs commissioning batches before its first saleable coffee, green coffee prices move with the futures market, and a wholesale customer who leaves takes a whole slice of the mix with them. Each is a reason to read the break-even as a range rather than a single number, and to watch the monthly figures closely in the first year.` },
    { callout: 'key', title: 'What CVP tells a manager', html: 'Contribution margin says what each unit adds; break-even says how many are needed; the margin of safety says how much room there is; operating leverage says how hard a change in volume will hit profit; the indifference point says when one cost structure beats another.' },
  ],
  summary: [
    'Contribution margin is price minus variable cost per unit; the ratio is contribution ÷ price.',
    'Break-even volume = fixed costs ÷ contribution margin per unit; break-even revenue = fixed costs ÷ CM ratio.',
    'For a target profit after tax, gross it up by ÷ (1 − t) and add it to fixed costs before dividing.',
    'The margin of safety is budgeted minus break-even sales; DOL = contribution ÷ operating income = 1 ÷ the margin-of-safety ratio, and it rises near break-even.',
    'With several products, use the weighted average contribution margin for the assumed sales mix; a shift in mix moves break-even.',
    'The indifference point between two cost structures is the difference in fixed costs ÷ the difference in variable costs per unit.',
    'CVP assumes linear costs within the relevant range, constant prices and mix, and production equal to sales.',
  ],
  glossary: [
    { term: 'Cost-volume-profit analysis', def: 'Analysis of how operating income responds to changes in volume, price, variable cost, fixed cost and sales mix, using a split of costs into fixed and variable. Also called CVP analysis.' },
    { term: 'Break-even point', def: 'The volume (or revenue) at which total contribution equals fixed costs, so profit is zero: fixed costs ÷ contribution margin per unit.' },
    { term: 'Sales mix', def: 'The proportions in which a business’s products are sold, by units or by revenue. Break-even for several products holds only for an assumed mix.' },
    { term: 'Weighted average contribution margin', def: 'The contribution margin per unit of a composite product made up in the sales mix: each product’s contribution margin weighted by its share of units sold.' },
    { term: 'Indifference point', def: 'The volume at which two alternatives with different cost structures have equal total costs; above it the alternative with the lower variable cost per unit is cheaper.' },
  ],
  references: [
    { text: 'Franklin, M., Graybeal, P. and Cooper, D. (2019). <i>Principles of Accounting, Volume 2: Managerial Accounting</i>, section 3.1 “Explain Contribution Margin and Calculate Contribution Margin per Unit, Contribution Margin Ratio, and Total Contribution Margin”. OpenStax.', url: 'https://openstax.org/books/principles-managerial-accounting/pages/3-1-explain-contribution-margin-and-calculate-contribution-margin-per-unit-contribution-margin-ratio-and-total-contribution-margin', checked: '2026-12-22' },
    { text: 'Franklin, M., Graybeal, P. and Cooper, D. (2019). <i>Principles of Accounting, Volume 2: Managerial Accounting</i>, section 3.2 “Calculate a Break-Even Point in Units and Dollars” (including the assumptions of CVP analysis). OpenStax.', url: 'https://openstax.org/books/principles-managerial-accounting/pages/3-2-calculate-a-break-even-point-in-units-and-dollars', checked: '2026-12-22' },
    { text: 'Franklin, M., Graybeal, P. and Cooper, D. (2019). <i>Principles of Accounting, Volume 2: Managerial Accounting</i>, section 3.5 “Calculate and Interpret a Company’s Margin of Safety and Operating Leverage”. OpenStax.', url: 'https://openstax.org/books/principles-managerial-accounting/pages/3-5-calculate-and-interpret-a-companys-margin-of-safety-and-operating-leverage', checked: '2026-12-22' },
  ],
  checks: [
    { what: 'Roaster price', value: 48_000, shown: 48000, tol: 0 },
    { what: 'Budget kg', value: h.kg, shown: 5000, tol: 0 },
    { what: 'Internal kg', value: h.int, shown: 2750, tol: 0 },
    { what: 'Wholesale kg', value: h.ws, shown: 2250, tol: 0 },
    { what: 'Kilnworth 250 g', value: 37.5, shown: 37.50, tol: 1e-9 },
    { what: 'Kilnworth 1 kg', value: 36.5, shown: 36.50, tol: 1e-9 },
    { what: 'Kilnworth 5 kg', value: 35, shown: 35.00, tol: 1e-9 },
    { what: 'Revenue incl. internal', value: h.rev, shown: 171375, tol: 0.5 },
    { what: 'Internal at Kilnworth', value: h.intKw, shown: 99975, tol: 0.5 },
    { what: 'Wholesale revenue', value: h.wsRev, shown: 71400, tol: 0.5 },
    { what: 'Average price', value: h.price, shown: 34.28, tol: 0.0051 },
    { what: 'Production variable', value: h.var, shown: 79679, tol: 0.5 },
    { what: 'Delivery a kg', value: 1.2, shown: 1.20, tol: 1e-9 },
    { what: 'Delivery', value: 1.2 * h.ws, shown: 2700, tol: 0.5 },
    { what: 'Commission', value: 0.05 * h.wsRev, shown: 3570, tol: 0.5 },
    { what: 'Commission rate', value: 5, shown: 5, tol: 0 },
    { what: 'Average variable', value: h.v, shown: 17.19, tol: 0.005 },
    { what: 'CM a kg', value: h.cm, shown: 17.09, tol: 0.005 },
    { what: 'CM ratio (%)', value: h.cm / h.price * 100, shown: 49.8, tol: 0.05 },
    { what: 'Cents a dollar', value: h.cm / h.price * 100, shown: 50, tol: 0.5 },
    { what: 'Fixed overhead', value: h.fixed - 1_500, shown: 63000, tol: 0 },
    { what: 'Trade marketing', value: 1_500, shown: 1500, tol: 0 },
    { what: 'Fixed costs', value: h.fixed, shown: 64500, tol: 0 },
    { what: 'Equipment loan', value: 40_000, shown: 40000, tol: 0 },
    { what: 'Tax rate (%)', value: 25, shown: 25, tol: 0 },
    { what: 'Break-even kg', value: h.be, shown: 3775, tol: 0.5 },
    { what: 'Break-even revenue', value: h.be * h.price, shown: 129394, tol: 0.5 },
    { what: 'Margin of safety kg', value: h.kg - h.be, shown: 1225, tol: 0.5 },
    { what: 'Margin of safety $', value: (h.kg - h.be) * h.price, shown: 41981, tol: 0.5 },
    { what: 'Margin of safety (%)', value: (h.kg - h.be) / h.kg * 100, shown: 24.5, tol: 0.05 },
    { what: 'Wholesale needed above internal', value: h.be - h.int, shown: 1025, tol: 0.5 },
    { what: 'Pre-tax target', value: 30_000 / 0.75, shown: 40000, tol: 1e-6 },
    { what: 'Target kg', value: (h.fixed + 40_000) / h.cm, shown: 6116, tol: 0.5 },
    { what: 'Target revenue', value: (h.fixed + 40_000) / h.cm * h.price, shown: 209639, tol: 0.5 },
    { what: 'Target vs budget (%)', value: ((h.fixed + 40_000) / h.cm / h.kg - 1) * 100, shown: 22, tol: 0.5 },
    { what: 'Total contribution', value: h.kg * h.cm, shown: 85426, tol: 0.5 },
    { what: 'Operating income', value: h.oi, shown: 20926, tol: 0.5 },
    { what: 'DOL', value: h.kg * h.cm / h.oi, shown: 4.08, tol: 0.005 },
    { what: 'DOL = 1 / MoS ratio', value: 1 / ((h.kg - h.be) / h.kg), shown: 4.08, tol: 0.005 },
    { what: '90% volume', value: 4_500, shown: 4500, tol: 0 },
    { what: 'Fall in OI for 10% (%)', value: h.kg * h.cm / h.oi * 10, shown: 41, tol: 0.5 },
    { what: 'OI at 4,500', value: 4_500 * h.cm - h.fixed, shown: 12384, tol: 0.5 },
    { what: 'DOL at 4,000', value: 4_000 * h.cm / (4_000 * h.cm - h.fixed), shown: 17.79, tol: 0.005 },
    { what: 'Practical capacity', value: 7_200, shown: 7200, tol: 0 },
    { what: 'Depreciation', value: (57_000 - 8_000) / 7, shown: 7000, tol: 0 },
    { what: 'Occupancy', value: 12 * 300, shown: 3600, tol: 0 },
    { what: 'Average production variable', value: h.avgVar, shown: 15.94, tol: 0.005 },
    { what: 'Indifference kg', value: h.indiff, shown: 2921, tol: 0.5 },
    { what: 'Short of indifference', value: h.indiff - h.int, shown: 171, tol: 0.5 },
    { what: 'Short as % of internal', value: (h.indiff - h.int) / h.int * 100, shown: 6, tol: 0.5 },
    { what: 'F05 kg', value: F05_ROASTER.kg, shown: 2400, tol: 0 },
    { what: 'F05 break-even share (%), cited from F05 project-risk', value: 90, shown: 90, tol: 0 },
    { what: 'Internal average Kilnworth price', value: h.intKw / h.int, shown: 36.35, tol: 0.006 },
    { what: 'Internal variable', value: h.intVar, shown: 45477, tol: 0.5 },
    { what: 'Internal saving', value: h.intKw - h.intVar, shown: 54498, tol: 0.5 },
    { what: 'Uncovered overhead', value: 63_000 - (h.intKw - h.intVar), shown: 8502, tol: 0.5 },
    { what: 'Format-by-format indifference', value: 63_000 / ((h.intKw - h.intVar) / h.int), shown: 3179, tol: 0.5 },
    { what: 'Internal average variable', value: h.intVar / h.int, shown: 16.54, tol: 0.005 },
    { what: 'Internal saving a kg', value: (h.intKw - h.intVar) / h.int, shown: 19.82, tol: 0.005 },
    { what: 'Short of the format-by-format indifference', value: 63_000 / ((h.intKw - h.intVar) / h.int) - h.int, shown: 429, tol: 0.5 },
    { what: 'Growth in own use needed (%)', value: (63_000 / (h.intKw - h.intVar) - 1) * 100, shown: 16, tol: 0.5 },
    { what: 'Extra a kg at $40', value: 40 - 37.5, shown: 2.50, tol: 1e-9 },
    { what: 'Format-by-format indifference with $2.50 more a kg', value: 63_000 / ((h.intKw + 2.5 * h.int - h.intVar) / h.int), shown: 2823, tol: 0.5 },
    { what: 'F05 capital budget, cited from F05 choosing-between-projects', value: 40_000, shown: 40000, tol: 0 },
    { what: '5% of sales', value: 0.05 * h.rev, shown: 8569, tol: 0.5 },
    { what: '10% of fixed costs', value: 0.1 * h.fixed, shown: 6450, tol: 1e-6 },
    { what: 'Extra income for the target', value: 40_000 - h.oi, shown: 19074, tol: 0.5 },
    { what: 'Extra wholesale kg for the target', value: (40_000 - h.oi) / h.wsCm, shown: 1388, tol: 0.5 },
    { what: 'Total kg for the target, wholesale growth only', value: h.kg + (40_000 - h.oi) / h.wsCm, shown: 6388, tol: 0.5 },
    { what: 'To cover from wholesale', value: 64_500 - (h.intKw - h.intVar), shown: 10002, tol: 0.5 },
    { what: 'Roastery breaks even at the wholesale break-even', value: zeroCheck, shown: 0, tol: 1e-6 },
    { what: 'HB ws kg', value: 1_300, shown: 1300, tol: 0 },
    { what: 'HB ws price', value: 30, shown: 30.00, tol: 1e-9 },
    { what: 'HB ws variable', value: h.wsLines.HB[0].v, shown: 17.59, tol: 0.005 },
    { what: 'HB ws CM', value: 30 - h.wsLines.HB[0].v, shown: 12.41, tol: 0.005 },
    { what: 'ER ws kg', value: 400, shown: 400, tol: 0 },
    { what: 'ER ws price', value: 29, shown: 29.00, tol: 1e-9 },
    { what: 'ER ws variable', value: h.wsLines.ER[0].v, shown: 15.95, tol: 0.005 },
    { what: 'ER ws CM', value: 29 - h.wsLines.ER[0].v, shown: 13.05, tol: 0.005 },
    { what: 'CO ws kg', value: 250, shown: 250, tol: 0 },
    { what: 'CO ws price', value: 36, shown: 36.00, tol: 1e-9 },
    { what: 'CO ws variable', value: h.wsLines.CO[0].v, shown: 19.07, tol: 0.005 },
    { what: 'CO ws CM', value: 36 - h.wsLines.CO[0].v, shown: 16.93, tol: 0.005 },
    { what: 'ET ws kg', value: 200, shown: 200, tol: 0 },
    { what: 'ET ws price', value: 40, shown: 40.00, tol: 1e-9 },
    { what: 'ET ws variable', value: h.wsLines.ET[0].v, shown: 21.88, tol: 0.005 },
    { what: 'ET ws CM', value: 40 - h.wsLines.ET[0].v, shown: 18.12, tol: 0.005 },
    { what: 'SU ws kg', value: 100, shown: 100, tol: 0 },
    { what: 'SU ws price', value: 38, shown: 38.00, tol: 1e-9 },
    { what: 'SU ws variable', value: h.wsLines.SU[0].v, shown: 20.83, tol: 0.005 },
    { what: 'SU ws CM', value: 38 - h.wsLines.SU[0].v, shown: 17.17, tol: 0.005 },
    { what: 'Weighted price', value: h.wsRev / 2_250, shown: 31.73, tol: 0.005 },
    { what: 'Weighted variable', value: h.wsRev / 2_250 - h.wsCm, shown: 17.99, tol: 0.005 },
    { what: 'Weighted CM', value: h.wsCm, shown: 13.75, tol: 0.005 },
    { what: 'Weighted CM ratio (%)', value: h.wsCm / (h.wsRev / 2_250) * 100, shown: 43.3, tol: 0.05 },
    { what: 'Wholesale break-even kg', value: h.wsBe, shown: 728, tol: 0.5 },
    { what: 'Wholesale break-even revenue', value: h.wsBe * h.wsRev / 2_250, shown: 23090, tol: 0.5 },
    { what: 'HB share', value: h.wsBe * 1_300 / 2_250, shown: 420.40, tol: 0.005 },
    { what: 'ER share', value: h.wsBe * 400 / 2_250, shown: 129.35, tol: 0.005 },
    { what: 'CO share', value: h.wsBe * 250 / 2_250, shown: 80.85, tol: 0.005 },
    { what: 'ET share', value: h.wsBe * 200 / 2_250, shown: 64.68, tol: 0.005 },
    { what: 'SU share', value: h.wsBe * 100 / 2_250, shown: 32.34, tol: 0.005 },
    { what: 'Cushion multiple', value: 2_250 / h.wsBe, shown: 3.1, tol: 0.05 },
    { what: 'Wrong gross-up', value: 30_000 * 1.25, shown: 37500, tol: 1e-6 },
    { what: 'FOH rate', value: 63_000 / 5_000, shown: 12.60, tol: 1e-9 },
    { what: 'What-if budget CM', value: h.cm, shown: 17.09, tol: 0.005 },
    { what: 'What-if price -5% CM', value: h.price * 0.95 - h.v, shown: 15.37, tol: 0.005 },
    { what: 'What-if price -5% BE', value: h.fixed / (h.price * 0.95 - h.v), shown: 4196, tol: 0.5 },
    { what: 'What-if price -5% OI', value: 5_000 * (h.price * 0.95 - h.v) - h.fixed, shown: 12358, tol: 0.5 },
    { what: 'What-if var +10% CM', value: h.price - h.v * 1.1, shown: 15.37, tol: 0.005 },
    { what: 'What-if var +10% BE', value: h.fixed / (h.price - h.v * 1.1), shown: 4197, tol: 0.5 },
    { what: 'What-if var +10% OI', value: 5_000 * (h.price - h.v * 1.1) - h.fixed, shown: 12332, tol: 0.5 },
    { what: 'What-if fixed +10% BE', value: h.fixed * 1.1 / h.cm, shown: 4153, tol: 0.5 },
    { what: 'What-if fixed +10% OI', value: h.oi - 0.1 * h.fixed, shown: 14476, tol: 0.5 },
    { what: 'What-if 5%', value: 5, shown: 5, tol: 0 },
    { what: 'What-if 10%', value: 10, shown: 10, tol: 0 },
    { what: 'Cash fixed costs', value: 45_000 + 2_500 + 1_400 + 1_500 + 2_000 + 1_500, shown: 53900, tol: 0 },
    { what: 'Cash break-even', value: 53_900 / h.cm, shown: 3155, tol: 0.5 },
    { what: 'HB-only wholesale break-even', value: (64_500 - (h.intKw - h.intVar)) / (30 - h.wsLines.HB[0].v), shown: 806, tol: 0.5 },
    { what: 'Kilnworth $35 alternative', value: 35, shown: 35.00, tol: 1e-9 },
    { what: 'Indifference at $35', value: 63_000 / (35 - h.avgVar), shown: 3305, tol: 0.5 },
    { what: 'Kilnworth $40 alternative', value: 40, shown: 40.00, tol: 1e-9 },
    { what: 'Indifference at $40', value: 63_000 / (40 - h.avgVar), shown: 2618, tol: 0.5 },
    { what: 'Installed roaster', value: 48_000 + 9_000, shown: 57000, tol: 0 },
    { what: 'Indifference equals case', value: IN.volume, shown: h.indiff, tol: 1e-6 },
    { what: 'Break-even equals case', value: be, shown: h.be, tol: 1e-6 },
  ],
};
