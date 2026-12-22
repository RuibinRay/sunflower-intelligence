// responsibility-centres-and-transfer-pricing.js — F12 · Responsibility centres and transfer pricing. Content only;
// exercises are in responsibility-centres-and-transfer-pricing.ex.js.
// Figures from case.js: BUDGET_2030 / DERIVED.budget (the roastery's 2030 budget), DERIVED.actual (2030 actual),
// PERFORMANCE (12% hurdle, average assets), PACKING_UPGRADE, KILNWORTH_2030, PRICES_2030, WHOLESALE_TERMS, CAFES
// (Farah's 2030 actuals), KITCHEN_2030 / DERIVED.kitchen (pastries), costCard, ROASTERY, TAX_RATE; F05's WACC for EVA
// (rounded to 11.2%, as case.js states it). Every figure is recomputed below with the engine and again by hand in
// `checks`. The packing-upgrade, transfer-price and segment figures are the case's; the hotel laundry and other
// businesses in the exercises are fictional and defined there. Narrative added here (fictional): the board's February
// 2031 decision to report the roastery as an investment centre with Kilnworth-price transfers, residual income at the
// 12% hurdle beside ROI, and Kwame's controllable cost report.
import { BUDGET_2030, PERFORMANCE, PACKING_UPGRADE, KILNWORTH_2030, PRICES_2030, WHOLESALE_TERMS, CAFES, KITCHEN_2030, ROASTERY, TAX_RATE, costCard, DERIVED as D } from './case.js?v=52';
import { DERIVED as F05 } from '../f05/case.js?v=52';
import * as M from '../../../core/managerial.js?v=52';

const f0 = (x) => Math.round(x).toLocaleString('en-US');
const s0 = (x) => `${Math.round(x) < 0 ? '−' : ''}${f0(Math.abs(x))}`;
const f2 = (x) => x.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const pc = (x, d = 2) => (x * 100).toFixed(d);
const sum = (a) => a.reduce((s, x) => s + x, 0);

// ---- the roastery's 2030 budget with internal transfers at Kilnworth's prices (Hollis's view)
const B = D.budget, FOH = D.foh.total, TM = WHOLESALE_TERMS.tradeMarketing;
const commissionB = B.selling - TM;
const revenueB = B.internalAtKilnworth + B.wholesaleRevenue;
const cmB = revenueB - B.variable - B.delivery - commissionB;
const incomeB = B.roasteryIncome;
const PA = PERFORMANCE.assets, assets = sum(Object.values(PA)), hurdle = PERFORMANCE.hurdle;
const R = M.roi({ income: incomeB, assets, revenue: revenueB });
const riB = M.residualIncome({ income: incomeB, assets, rate: hurdle });
const charge = hurdle * assets;

// ---- 2030 actual
const AC = D.actual;
const revenueA = AC.internalAtKilnworth + AC.wholesaleRevenue;
const commissionA = AC.selling - TM;
const RA = M.roi({ income: AC.roasteryIncome, assets, revenue: revenueA });
const riA = M.residualIncome({ income: AC.roasteryIncome, assets, rate: hurdle });

// ---- the packing upgrade: ROI against residual income
const PU = PACKING_UPGRADE, puReturn = PU.income / PU.investment;
const UP = M.projectAcceptance({ roiNow: R.roi, projectRoi: puReturn, rate: hurdle, income: incomeB, assets, projectIncome: PU.income, projectAssets: PU.investment });

// ---- EVA (F05's WACC, rounded to 11.2% as case.js states it)
const wacc = Math.round(F05.wacc * 1000) / 1000;
const EV = M.eva({ nopat: incomeB * (1 - TAX_RATE), capital: assets, wacc });

// ---- the segmented statement, 2030 actual: the roastery and Farah's two cafés
const cafeSeg = (c) => {
  const a = CAFES.actual[c];
  const wages = a.baristaHours * a.baristaWage, rent = CAFES.rentMonthly * 12;
  return { name: c, revenue: a.revenue, variable: a.variable, traceableFixed: wages + a.utilities + a.otherFixed + rent, wages, rent };
};
const H = cafeSeg('Harbourside'), Mb = cafeSeg('Millbrook');
const roastSeg = { name: 'Roastery', revenue: revenueA, variable: AC.variableCost + AC.delivery + commissionA, traceableFixed: AC.foh.actual + TM };
const SEG = M.segmentedStatement({ segments: [roastSeg, H, Mb] });
const sg = Object.fromEntries(SEG.segments.map((s) => [s.name, s]));

// ---- transfer prices for the 2,750 internal kg: Kilnworth's prices, standard full cost, variable cost
const internalVar = B.variable - B.wholesaleVariable;
const sellerNet = B.variable + B.delivery + FOH + B.selling - B.wholesaleRevenue;   // roastery's costs less its wholesale revenue
const bases = [
  ['Kilnworth’s 2030 prices (market)', B.internalAtKilnworth],
  ['Standard full cost (cost cards)', B.internalAtFullCost],
  ['Standard variable cost', internalVar],
].map(([name, t]) => ({ name, transfer: t, ...M.transferProfits({ units: 1, transferPrice: t, sellerCosts: sellerNet, buyerRevenue: B.internalAtKilnworth }) }));

// ---- the general rule: Espresso Roast in 5 kg bags for the cafés, and the kitchen's pastries
const er5 = costCard('ER', '5kg');
const cafesErKg = sum(BUDGET_2030.lines.filter((l) => l.product === 'ER' && l.format === '5kg' && l.channel === 'cafes').map((l) => l.kg));
const erSpare = M.transferPriceRange({ variable: er5.variable, opportunityCost: 0, market: KILNWORTH_2030.perKg['5kg'] });
const erWs = PRICES_2030.wholesale.ER, erWsCm = erWs - er5.variable - WHOLESALE_TERMS.deliveryPerKg - WHOLESALE_TERMS.commission * erWs;
const erFull = M.transferPriceRange({ variable: er5.variable, opportunityCost: erWsCm, market: KILNWORTH_2030.perKg['5kg'] });
const KP = KITCHEN_2030.pastries, q4n = KP.perYear / KP.quarters;
const q4Opp = KP.q4HolidayOrder.revenue * (1 - KP.q4HolidayOrder.variableShare);
const pSpare = M.transferPriceRange({ variable: KP.variable, opportunityCost: 0, market: KP.larderLane });
const pQ4 = M.transferPriceRange({ variable: KP.variable, opportunityCost: q4Opp / q4n, market: KP.larderLane });
const negotiated = 0.84;

// ---- independent recomputations (by hand) for `checks`
const chk = {
  revenueB: sum(BUDGET_2030.lines.filter((l) => l.channel !== 'wholesale').map((l) => l.kg * KILNWORTH_2030.perKg[l.format])) + B.wholesaleRevenue,
  incomeB: B.internalAtKilnworth + B.wholesaleRevenue - B.variable - B.delivery - 0.05 * B.wholesaleRevenue - FOH - 1500,
  assets: (ROASTERY.cost + ROASTERY.cost - ROASTERY.depreciation) / 2 + 14000 + 7500 + 4000,
};

export default {
  slug: 'responsibility-centres-and-transfer-pricing',
  title: 'Responsibility centres and transfer pricing',
  blurb: 'Decide what each part of Lantern should answer for, judge the roastery on profit and on the money tied up in it, and set the price the roastery charges the cafés and the shop so that the business as a whole is better off.',
  status: 'reviewed',
  objectives: [
    'Classify a part of a business as a cost, revenue, profit or investment centre, and say which costs its manager controls.',
    'Prepare a segmented income statement that separates contribution, traceable fixed costs and common costs.',
    'Calculate return on investment as margin × turnover, residual income and economic value added, and explain why ROI can make a manager turn down a project the company wants.',
    'Set the range of acceptable transfer prices from variable cost, opportunity cost and the buyer’s outside price, with and without spare capacity.',
    'Explain why a transfer price moves profit between divisions but not the company’s total, and how it still changes decisions.',
  ],
  prerequisites: [
    { lesson: 'f12/cost-volume-profit', why: 'Segment statements are built on contribution: revenue less variable costs.' },
    { lesson: 'f12/relevant-costs-for-decisions', why: 'The minimum transfer price uses opportunity cost and the kitchen’s Q4 pastry decision.' },
    { text: 'Return on assets from F03 helps (ROI is its divisional cousin) but is not required.' },
  ],
  case: 'lantern',

  concept: [
    { case: `January 2031. The roastery has finished its first year, and Ana Lim and Hollis Avery disagree about how to judge it. Ana sees it as a <b>cost centre</b>: Kwame Asante’s job is to roast good coffee for less than Kilnworth Roasting would charge, so judge Kwame on cost per kilogram against the standard. Hollis sees a business: the roastery sold ${f0(AC.wholesaleKg)} kg of its ${f0(AC.kg)} kg to wholesale customers in 2030 and ties up $${f0(assets)} of Lantern’s money, so judge it on profit and on the return it earns, charging the cafés, the online shop and the catering events what Kilnworth would have charged them.` },
    { p: 'Both are asking the question this lesson answers: what should each part of a business be held to account for? A <b><g>Responsibility centre</g></b> is a part of an organisation whose manager answers for a defined set of results. Choosing the kind of centre is choosing what its manager will pay attention to.' },
    { define: [
      ['<g>Cost centre</g>', 'The manager answers for costs only, usually against a budget or a standard. Lantern’s office, and the roastery as Ana sees it.'],
      ['<g>Revenue centre</g>', 'The manager answers for revenue (sales against target) but not for the cost of what is sold. A wholesale sales rep paid on accounts won.'],
      ['<g>Profit centre</g>', 'The manager answers for revenue and costs, and so for profit. Each café, with Farah Delgado as budget owner.'],
      ['<g>Investment centre</g>', 'The manager answers for profit and for the assets used to earn it, so for a return. The roastery as Hollis proposes.'],
    ] },
    { p: 'The guiding rule is the <b>controllability principle</b>: hold a manager responsible for what they can influence. Kwame decides how much green coffee each roast uses, how many hours the roasts take and whether a batch is scorched. Kwame does not set what Greenhaven Importers charges for green coffee, which moves with the futures market, and did not choose the $57,000 roaster whose depreciation sits in the roastery’s overhead. A <g>Controllable cost</g> is one the manager can significantly influence within the period being judged; the same cost can be uncontrollable for Kwame and controllable for Ana, who chose the roaster.' },
    { p: 'Hollis’s proposal raises a second question. If the roastery is to earn a profit, it needs revenue for the ' + `${f0(B.internal)}` + ' kg it roasts for Lantern’s own channels. The price one part of a business charges another is a <g>Transfer price</g>. It never changes Lantern’s cash: the coffee moves from the roasting room to the café counter either way. But it decides how Lantern’s profit is split between the roastery and the channels, and so how each manager looks and what each will choose to do.' },
    { callout: 'key', title: 'What you will be able to do', html: `Judge the roastery the way Hollis wants (ROI ${pc(R.roi)}%, residual income $${f0(riB)} on the 2030 budget) and the way Ana wants, and set transfer prices that lead both managers to the choices that are best for Lantern, whatever they do to the roastery’s reported profit.` },
  ],

  theory: [
    { h: 'Controllable and uncontrollable costs' },
    { p: 'A report that mixes controllable and uncontrollable costs blurs what a manager did. A good responsibility report for Kwame lists green coffee used per roasted kilogram, roasting hours and scorched batches, priced at standard so that market price changes do not hide efficiency. Costs that Kwame cannot influence, such as the roaster’s depreciation, the share of rent and insurance, and the green price itself, are shown separately or left to the level of the business that controls them.' },
    { p: 'Controllability is a matter of degree and time. Over a month almost all of the roastery’s fixed overhead is uncontrollable; over five years, the choice of roaster, shift pattern and premises is controllable by Ana and the board. That is why the same cost appears in different managers’ reports at different levels.' },

    { h: 'The segmented income statement' },
    { p: `To judge profit and investment centres, Lantern needs income by segment. A <b>segmented income statement</b> uses the contribution format: revenue less variable costs gives contribution; less the segment’s <g>Traceable fixed cost</g>s (fixed costs that exist because the segment exists and would go, in time, if it closed) gives the <g>Segment margin</g>. A <g>Common fixed cost</g> (Ana’s salary, the office, accounting, insurance for the whole company) is shown only in the total and never allocated, because no segment causes it and none could remove it by closing. Traceable does not always mean avoidable: the roaster’s depreciation is traceable to the roastery, but the money was spent in 2029 and closing would not bring it back.` },
    { table: {
      caption: 'Lantern’s roastery and cafés, 2030 actual ($, rounded to the dollar)',
      head: ['', 'Roastery', 'Harbourside', 'Millbrook', 'These three'],
      rows: [
        ['Revenue', f0(sg.Roastery.revenue), f0(sg.Harbourside.revenue), f0(sg.Millbrook.revenue), f0(SEG.totals.revenue)],
        ['Variable costs', s0(-sg.Roastery.variable), s0(-sg.Harbourside.variable), s0(-sg.Millbrook.variable), s0(-SEG.totals.variable)],
        ['Contribution', f0(sg.Roastery.contribution), f0(sg.Harbourside.contribution), f0(sg.Millbrook.contribution), f0(SEG.totals.contribution)],
        ['Traceable fixed costs', s0(-sg.Roastery.traceableFixed), s0(-sg.Harbourside.traceableFixed), s0(-sg.Millbrook.traceableFixed), s0(-SEG.totals.traceableFixed)],
        ['Segment margin', s0(sg.Roastery.segmentMargin), s0(sg.Harbourside.segmentMargin), s0(sg.Millbrook.segmentMargin), s0(SEG.totals.segmentMargin)],
      ],
      align: ['l', 'r', 'r', 'r', 'r'],
      note: `Fictional case. Roastery revenue is its internal transfers at Kilnworth’s prices ($${f0(AC.internalAtKilnworth)}) plus wholesale sales ($${f0(AC.wholesaleRevenue)}); its variable costs are production ($${f0(AC.variableCost)}), wholesale delivery ($${f0(AC.delivery)}) and 5% commission ($${f0(commissionA)}); its traceable fixed costs are fixed overhead ($${f0(AC.foh.actual)}) and trade marketing ($${f0(TM)}). The cafés’ figures are Farah’s actuals, with coffee charged at Kilnworth’s 5 kg price; their traceable fixed costs are barista wages (a step cost: $${f0(H.wages)} and $${f0(Mb.wages)}), utilities, other fixed costs and $${f0(H.rent)} of rent each. The online shop and catering, Lantern’s other segments, are left out here. Common costs are not allocated.` } },
    { p: `Three things to notice. First, Millbrook’s segment margin is negative, −$${f0(-sg.Millbrook.segmentMargin)}, in the year Millbrook Road was closed for resurfacing from July to September; whether to keep a segment depends on what closing it would save and lose, as the relevant-costs lesson showed, not on this one figure. Second, allocating a share of Ana’s salary to each segment would make Millbrook look worse without changing anything that closing it would save. Third, the total revenue of $${f0(SEG.totals.revenue)} is not Lantern’s revenue. It leaves out the online shop and catering, and it includes internal transfers that no customer paid for: the coffee is counted once as the roastery’s revenue and again inside the cafés’ sales. Lantern’s own accounts eliminate the transfers.` },

    { h: 'Return on investment' },
    { p: `An investment centre is judged on the return it earns on the assets it uses. <g>Return on investment</g> (ROI) is operating income divided by average operating assets. It splits, as F03’s <g>DuPont analysis</g> split return on equity, into a margin and a turnover: income per dollar of revenue times revenue per dollar of assets. It stops at assets because a division’s manager does not choose how Lantern finances them.` },
    { math: String.raw`\text{ROI} = \frac{\text{Operating income}}{\text{Average operating assets}} = \underbrace{\frac{\text{Income}}{\text{Revenue}}}_{\text{margin}} \times \underbrace{\frac{\text{Revenue}}{\text{Average assets}}}_{\text{turnover}}` },
    { table: {
      caption: 'The roastery’s average operating assets, 2030',
      head: ['Asset', '$'],
      rows: [
        [`Roaster, net book value (average of $${f0(ROASTERY.cost)} and $${f0(ROASTERY.cost - ROASTERY.depreciation)})`, f0(PA.roaster)],
        ['Green coffee', f0(PA.green)],
        ['Finished coffee', f0(PA.finished)],
        ['Wholesale receivables', f0(PA.receivables)],
      ],
      foot: [['Average operating assets', f0(assets)]],
      align: ['l', 'r'],
      note: 'Fictional case. Assets at net book value, averaged over the year.' } },
    { p: `On the 2030 budget, with internal transfers at Kilnworth’s prices, the roastery earns $${f0(incomeB)} on revenue of $${f0(revenueB)}: a margin of ${pc(R.margin)}% and a turnover of ${R.turnover.toFixed(4)} times, so ROI is ${pc(R.margin)}% × ${R.turnover.toFixed(4)} = ${pc(R.roi)}%. In the 2030 actual it earned $${f0(AC.roasteryIncome)} on $${f0(revenueA)}: ${pc(RA.margin)}% × ${RA.turnover.toFixed(4)} = ${pc(RA.roi)}%. The split tells Kwame where to look: turnover rose a little but margin fell, mainly because overhead and green coffee cost more than planned.` },
    { p: 'Three measurement choices change ROI and should be stated: income before interest and tax (financing is not the division’s decision); average rather than year-end assets; and net book value rather than gross cost. Net book value has a known flaw: as the roaster depreciates, the asset base shrinks and ROI rises with no improvement in the business, so an old, fully depreciated machine flatters its manager, who may then resist replacing it.' },

    { h: 'Residual income and the under-investment problem' },
    { p: `<g>Residual income</g> (RI) is income less a charge for the capital used: the assets times a required rate. Lantern’s board uses a 12% hurdle (F05 put Lantern’s cost of capital a little below it). On the budget, RI = $${f0(incomeB)} − 12% × $${f0(assets)} = $${f0(incomeB)} − $${f0(charge)} = $${f0(riB)}; on the actual, $${f0(AC.roasteryIncome)} − $${f0(charge)} = $${f0(riA)}.` },
    { p: `Why have both? In January 2031 Kwame proposes a packing-bench upgrade: $${f0(PU.investment)}, adding $${f0(PU.income)} a year to income, a return of ${pc(puReturn, 0)}%. That beats the 12% hurdle, so Lantern wants it. But ${pc(puReturn, 0)}% is below the roastery’s ${pc(R.roi)}%, so the roastery’s ROI would fall to ($${f0(incomeB)} + $${f0(PU.income)}) ÷ ($${f0(assets)} + $${f0(PU.investment)}) = ${pc(UP.roiAfter)}%. A manager judged on ROI turns it down; a manager judged on RI accepts it, because RI rises by $${f0(PU.income)} − 12% × $${f0(PU.investment)} = $${f0(UP.riChange)}. When a measure leads a manager to choose what the company wants, it has <g>Goal congruence</g>. ROI does not, for any project whose return lies between the hurdle and the division’s current ROI: the more profitable the division already is, the more good projects ROI rejects. A division earning less than the hurdle has the opposite bias: ROI tempts its manager into projects that beat its own poor average but not the hurdle.` },
    { p: 'RI has its own weakness. It is an amount, not a rate, so a large division earns a large RI from a modest return, and comparing a large division with a small one on RI is unfair. And one year’s RI is not a project’s value: a project whose income builds up slowly can lower RI at first and still be worth doing, so the decision itself belongs to net present value over the project’s life. Many businesses report both, together with the trend in each.' },

    { h: 'Economic value added, in brief' },
    { p: `<g>Economic value added</g> is residual income computed after tax, with a charge at the weighted average cost of capital and adjustments to accounting profit and capital. The acronym EVA was trademarked by the consulting firm Stern Stewart & Co., but the idea is the residual income long known in accounting. For the roastery, using F05’s WACC rounded to ${pc(wacc, 1)}%: <g>NOPAT</g> = $${f0(incomeB)} × (1 − ${pc(TAX_RATE, 0)}%) = $${f0(EV.nopat)}; charge = ${pc(wacc, 1)}% × $${f0(assets)} = $${f0(EV.charge)}; EVA = $${f0(EV.eva)}. Tax does not rescue or sink the packing upgrade either: after ${pc(TAX_RATE, 0)}% tax it earns ${pc(puReturn * (1 - TAX_RATE), 1)}%, still above ${pc(wacc, 1)}%. Typical adjustments treat spending with lasting benefit, such as training or brand building, as an investment rather than an expense, so that a manager is not penalised for it in the year it is spent.` },

    { h: 'Transfer prices: market, cost, negotiated and dual' },
    { p: 'There are four families of transfer price. A <b>market-based</b> price uses what an outside supplier charges (Kilnworth’s list), often less selling costs the seller saves by selling inside. A <b>cost-based</b> price uses variable cost, full cost, or either plus a markup (cost-plus); it should be standard cost, because charging actual cost passes the seller’s inefficiency on to the buyer. A <b>negotiated</b> price is agreed between the two managers. <b><g>Dual pricing</g></b> credits the seller with one price and charges the buyer another.' },
    { table: {
      caption: 'The roastery’s 2030 budget under three transfer prices for its 2,750 internal kg ($)',
      head: ['Transfer price basis', 'Internal transfers', 'Roastery income', 'Channels’ saving against Kilnworth', 'Lantern’s gain'],
      rows: bases.map((b) => [b.name, f0(b.transfer), s0(b.seller), f0(b.buyer), f0(b.company)]),
      align: ['l', 'r', 'r', 'r', 'r'],
      note: `Fictional case. Roastery income = internal transfers + wholesale revenue ($${f0(B.wholesaleRevenue)}) − variable costs ($${f0(B.variable)}) − delivery ($${f0(B.delivery)}) − commission and trade marketing ($${f0(B.selling)}) − fixed overhead ($${f0(FOH)}). Channels’ saving = what Kilnworth would have charged ($${f0(B.internalAtKilnworth)}) − the transfer price.` } },
    { callout: 'key', title: 'The transfer price splits the profit; it does not create it', html: `Whatever the price, Lantern gains $${f0(bases[0].company)} from roasting rather than buying. At full cost the roastery reports only $${f0(bases[1].seller)}, because internal transfers then cover their full cost and no more, so its profit is only what wholesale earns above its own full cost and selling costs; at variable cost, internal coffee pays for none of the overhead and it reports a loss of $${f0(-bases[2].seller)}. The price changes how Kwame and Farah look and what they will do, not Lantern’s total.` },
    { p: `And what they will do is the point. Suppose the roaster were full, and Kwame had to choose between a kilogram of Espresso Roast for the cafés and one for a wholesale customer. The wholesale kilogram earns the roastery $${f2(erWsCm)} after variable costs, delivery and commission. At a full-cost transfer price, $${f2(er5.total)}, the cafés’ kilogram earns it $${f2(er5.fixed)}, so a manager judged on the roastery’s profit picks wholesale. Yet Lantern saves $${f2(erSpare.maximum)} − $${f2(er5.variable)} = $${f2(erSpare.width)} by roasting the cafés’ kilogram instead of buying it. At variable cost the internal kilogram earns the roastery nothing at all. At Kilnworth’s price it earns the full $${f2(erSpare.width)}, so what is best for the roastery is best for Lantern.` },
    { p: `That is why a market price is usually preferred when a competitive outside market exists and the seller is near capacity. With spare capacity it can mislead: a café offered coffee outside at $1 below Kilnworth’s price would take it, although roasting one more kilogram would cost Lantern only $${f2(er5.variable)}. The next section gives the rule that covers both situations.` },

    { h: 'The general rule: from the seller’s minimum to the buyer’s maximum' },
    { p: 'Every workable transfer price lies between two limits. The seller will not accept less than its variable cost plus its <g>Opportunity cost</g>, the contribution it gives up on outside sales if the internal order uses capacity it would otherwise sell. The buyer will not pay more than its outside price, or more than the item is worth to it if that is less. If the minimum is below the maximum, transferring inside makes the company better off, and any price in between shares that gain; if the minimum is above the maximum, the company is better off buying outside.' },
    { math: String.raw`\text{Variable cost} + \text{Opportunity cost} \;\le\; \text{Transfer price} \;\le\; \text{Outside price to the buyer}` },
    { p: `With spare capacity the opportunity cost is zero. The 2030 plan uses ${f0(B.kg)} of the roaster’s ${f0(ROASTERY.practicalKg)} practical kilograms, so for Espresso Roast in 5 kg bags for the cafés the range runs from its standard variable cost, $${f2(erSpare.minimum)} a kg, to Kilnworth’s 5 kg price, $${f2(erSpare.maximum)}. On the cafés’ ${f0(cafesErKg)} kg, that is $${f0(erSpare.width * cafesErKg)} for Lantern to share.` },
    { p: `If the roaster were full, each kilogram roasted for the cafés would displace a kilogram of wholesale Espresso Roast, which sells at $${f2(erWs)} less $${f2(WHOLESALE_TERMS.deliveryPerKg)} delivery and ${pc(WHOLESALE_TERMS.commission, 0)}% commission. The opportunity cost is that lost contribution, $${f2(erWsCm)} a kg, and the minimum becomes $${f2(er5.variable)} + $${f2(erWsCm)} = $${f2(erFull.minimum)}: the net wholesale price. The range narrows to $${f2(erFull.minimum)}–$${f2(erFull.maximum)} but still exists.` },
    { p: `Lantern has a real full-capacity case in the second kitchen. Its pastries cost $${f2(KP.variable)} each to bake, and Larder Lane Bakery sells them for $${f2(KP.larderLane)}. In the first three quarters the ovens have spare hours, so the range is $${f2(pSpare.minimum)}–$${f2(pSpare.maximum)}. In Q4 the holiday order needs those hours: it would earn $${f0(q4Opp)} of contribution, $${f2(q4Opp / q4n)} for each of the quarter’s ${f0(q4n)} pastries, so the kitchen’s minimum rises to $${f2(pQ4.minimum)}, above Larder Lane’s $${f2(pQ4.maximum)}. No transfer price works, and none should: Lantern is better off buying Q4’s pastries outside.` },

    { h: 'Negotiated and dual prices' },
    { p: 'A negotiated price lets the two managers split the gain themselves, which respects their autonomy and works best when each has a real outside option. It costs management time, and the result reflects bargaining power as much as economics. Dual pricing avoids the argument by crediting the seller at market and charging the buyer at variable cost, so both look good; but divisional profits then add up to more than the company’s, the difference must be eliminated centrally, and neither side feels pressure on the price.' },

    { h: 'Across borders: the arm’s length principle' },
    { p: 'Between companies in different countries, a transfer price also moves taxable profit from one tax authority to another, so it is no longer a free management choice. Tax treaties based on Article 9 of the OECD Model Tax Convention apply the <g>Arm’s length principle</g>: prices between associated enterprises should be those that independent parties would have agreed in comparable circumstances, and the OECD’s Transfer Pricing Guidelines set out the accepted methods (HMRC’s guidance, for example, says that UK transfer pricing rules are to be read consistently with both). Tariffs and exchange rates complicate cross-border transfers further. None of this applies to Lantern, a single company operating in one country: its transfer prices move profit between its own reports, not between tax authorities.' },
  ],

  formulas: [
    { id: 'rt-roi', name: 'Return on investment (DuPont form)',
      tex: String.raw`\text{ROI} = \frac{I}{A} = \frac{I}{S} \times \frac{S}{A}`,
      where: [[String.raw`I`, 'Operating income of the division (before interest and tax)', '$'], [String.raw`A`, 'Average operating assets of the division', '$'], [String.raw`S`, 'Revenue of the division, including internal transfers', '$']],
      assumptions: 'Assets at net book value, averaged over the period; the basis must be the same for every division compared.',
      note: 'Margin (I ÷ S) × turnover (S ÷ A).' },
    { id: 'rt-ri', name: 'Residual income',
      tex: String.raw`\text{RI} = I - r \times A`,
      where: [[String.raw`I`, 'Operating income of the division', '$'], [String.raw`r`, 'Required rate of return (hurdle)', '%'], [String.raw`A`, 'Average operating assets', '$']],
      assumptions: 'One required rate for divisions of similar risk.',
      note: 'A project raises a year’s RI exactly when its income that year exceeds r × its assets.' },
    { id: 'rt-eva', name: 'Economic value added',
      tex: String.raw`\text{EVA} = \text{NOPAT} - \text{WACC} \times \text{Capital}`,
      where: [[String.raw`\text{NOPAT}`, 'Operating profit after tax, after any adjustments', '$'], [String.raw`\text{WACC}`, 'Weighted average cost of capital', '%'], [String.raw`\text{Capital}`, 'Capital invested, after the same adjustments', '$']],
      assumptions: 'An after-tax version of residual income.',
      note: 'The acronym was trademarked by Stern Stewart & Co.' },
    { id: 'rt-tp-min', name: 'Minimum transfer price',
      tex: String.raw`T_{\min} = v + \frac{\text{Contribution given up}}{\text{Units transferred}}`,
      where: [[String.raw`T_{\min}`, 'The lowest price the selling division should accept', '$ per unit'], [String.raw`v`, 'Variable cost per unit of the transferred good', '$ per unit']],
      assumptions: 'The opportunity cost is zero when the seller has spare capacity.',
      note: 'The maximum is the buyer’s outside price; a transfer makes the company better off only if the minimum is below it.' },
  ],

  examples: [
    { level: 'simple', title: 'The roastery’s ROI and residual income on the 2030 budget', fictional: true,
      setup: `With internal transfers at Kilnworth’s prices, the roastery’s 2030 budget shows revenue of $${f0(revenueB)} and income of $${f0(incomeB)}. Its average operating assets are $${f0(assets)}. Find its margin, turnover, ROI and residual income at the 12% hurdle.`,
      table: { head: ['Roastery, 2030 budget', '$'], rows: [
        ['Internal transfers at Kilnworth’s prices', f0(B.internalAtKilnworth)], ['Wholesale revenue', f0(B.wholesaleRevenue)], ['Variable production costs', s0(-B.variable)],
        ['Wholesale delivery', s0(-B.delivery)], ['Commission (5%)', s0(-commissionB)], ['Contribution', f0(cmB)], ['Fixed overhead', s0(-FOH)], ['Trade marketing', s0(-TM)], ['Roastery income', f0(incomeB)],
      ], align: ['l', 'r'] },
      steps: [
        `Margin (income ÷ revenue): $${f0(incomeB)} ÷ $${f0(revenueB)} = ${pc(R.margin)}%.`,
        `Turnover (revenue ÷ average assets): $${f0(revenueB)} ÷ $${f0(assets)} = ${R.turnover.toFixed(4)} times.`,
        `ROI = margin × turnover = ${pc(R.margin)}% × ${R.turnover.toFixed(4)} = ${pc(R.roi)}%, the same as $${f0(incomeB)} ÷ $${f0(assets)}.`,
        `Residual income = income − 12% × assets = $${f0(incomeB)} − $${f0(charge)} = $${f0(riB)}.`,
      ],
      answer: `ROI ${pc(R.roi)}% (${pc(R.margin)}% margin × ${R.turnover.toFixed(4)} turnover); residual income $${f0(riB)}.`,
      interpretation: `On Hollis’s measure the roastery would earn more than twice the board’s 12% hurdle. Remember that this rests on charging the channels Kilnworth’s prices: the income, and so both measures, depend on the transfer price.` },
    { level: 'challenging', title: 'The packing-bench upgrade: ROI against residual income', fictional: true,
      setup: `Kwame proposes a $${f0(PU.investment)} packing-bench upgrade that would add $${f0(PU.income)} a year to the roastery’s income. On the 2030 budget the roastery earns $${f0(incomeB)} on $${f0(assets)} of assets. Would Kwame propose it if judged on ROI? On RI? Which does Lantern want?`,
      steps: [
        `The project’s own return: $${f0(PU.income)} ÷ $${f0(PU.investment)} = ${pc(puReturn, 0)}%. Lantern wants any project that beats the 12% hurdle, so it wants this one.`,
        `ROI after: ($${f0(incomeB)} + $${f0(PU.income)}) ÷ ($${f0(assets)} + $${f0(PU.investment)}) = $${f0(incomeB + PU.income)} ÷ $${f0(assets + PU.investment)} = ${pc(UP.roiAfter)}%, down from ${pc(R.roi)}%. Judged on ROI, Kwame would not propose it.`,
        `RI after: $${f0(incomeB + PU.income)} − 12% × $${f0(assets + PU.investment)} = $${f0(UP.riAfter)}, up $${f0(UP.riChange)} from $${f0(riB)}. The change is simply $${f0(PU.income)} − 12% × $${f0(PU.investment)}. Judged on RI, Kwame would propose it.`,
        `The rule: ROI rejects every project whose return is between the hurdle (12%) and the division’s current ROI (${pc(R.roi)}%); RI accepts every project that beats the hurdle, which is the company’s own test.`,
      ],
      answer: `Lantern wants it; RI (+$${f0(UP.riChange)}) agrees, ROI (falling to ${pc(UP.roiAfter)}%) does not.`,
      interpretation: 'If the board adopts Hollis’s proposal and judges the roastery on ROI alone, it risks starving a profitable division of good investments. Reporting RI beside ROI, or approving investments centrally against the hurdle, removes the bias.' },
    { level: 'applied', title: 'A transfer price for the kitchen’s pastries, quarter by quarter', fictional: true,
      setup: `The second kitchen bakes ${f0(KP.perYear)} pastries a year for the cafés, ${f0(q4n)} a quarter, at a variable cost of $${f2(KP.variable)} each. Larder Lane Bakery would sell the cafés the same pastries for $${f2(KP.larderLane)}. In Q4 the kitchen’s ovens are needed for a holiday order that would earn $${f0(q4Opp)} of contribution. Ana wants a transfer price rule for 2031 that leads both managers to the right choice.`,
      steps: [
        `Q1–Q3, spare capacity: minimum = variable cost $${f2(pSpare.minimum)}; maximum = Larder Lane’s $${f2(pSpare.maximum)}. Lantern gains ($${f2(KP.larderLane)} − $${f2(KP.variable)}) × ${f0(q4n)} = $${f0((KP.larderLane - KP.variable) * q4n)} a quarter by baking in-house.`,
        `At a negotiated $${f2(negotiated)}, the kitchen keeps ($${f2(negotiated)} − $${f2(KP.variable)}) × ${f0(q4n)} = $${f0((negotiated - KP.variable) * q4n)} and the cafés save ($${f2(KP.larderLane)} − $${f2(negotiated)}) × ${f0(q4n)} = $${f0((KP.larderLane - negotiated) * q4n)}: together the $${f0((KP.larderLane - KP.variable) * q4n)}.`,
        `Q4, no spare capacity: opportunity cost = $${f0(q4Opp)} ÷ ${f0(q4n)} = $${f2(q4Opp / q4n)} a pastry, so the minimum is $${f2(KP.variable)} + $${f2(q4Opp / q4n)} = $${f2(pQ4.minimum)}, above the $${f2(KP.larderLane)} maximum.`,
        `No Q4 price satisfies both: the kitchen should take the holiday order and the cafés should buy from Larder Lane, which costs Lantern $${f0(KP.larderLane * q4n)} instead of $${f0(KP.variable * q4n + q4Opp)} (the bake plus the lost contribution).`,
      ],
      answer: `Q1–Q3: any price from $${f2(pSpare.minimum)} to $${f2(pSpare.maximum)} (for example $${f2(negotiated)}). Q4: no workable price; buy outside, saving $${f0(KP.variable * q4n + q4Opp - KP.larderLane * q4n)}.`,
      interpretation: `A transfer price set once a year at full cost ($${f2(KP.variable + KP.allocatedFixed)} a pastry, the kitchen’s variable cost plus its allocated fixed cost) would have got the first answer wrong and the second right only by accident. It is above Larder Lane’s $${f2(KP.larderLane)}, so the cafés would buy outside all year, losing Lantern $${f0((KP.larderLane - KP.variable) * q4n)} a quarter in Q1–Q3; and it sends them outside in Q4 for a reason that has nothing to do with the oven hours the holiday order needs.` },
  ],

  demo: [
    { widget: 'rt-roi-ri', intro: `The roastery earns $${f0(incomeB)} on $${f0(assets)} (2030 budget, Kilnworth transfer prices). Change the size and income of a proposed project, and the hurdle. Watch the band of project returns between the hurdle and ${pc(R.roi)}%: there ROI falls while RI rises.` },
    { widget: 'rt-transfer', intro: `Espresso Roast in 5 kg bags for the cafés: ${f0(cafesErKg)} kg a year, standard variable cost $${f2(er5.variable)} a kg, Kilnworth’s price $${f2(KILNWORTH_2030.perKg['5kg'])}. Move the transfer price and see the gain shift between the roastery and the cafés while Lantern’s stays put; then fill the roaster and watch the minimum rise.` },
  ],

  mistakes: [
    { title: 'Allocating common costs to segments', html: 'Spreading Ana’s salary and the office over the cafés and the roastery makes every segment look less profitable and can make one look loss-making, yet closing it would not save the allocated amount. Judge segments on segment margin, and leave common costs in the total.' },
    { title: 'Believing the transfer price changes the company’s profit', html: `Moving from Kilnworth’s prices to full cost cut the roastery’s reported income from $${f0(bases[0].seller)} to $${f0(bases[1].seller)}, but Lantern still gains $${f0(bases[1].company)}. The price shifts profit between divisions. It matters only through the decisions it causes.` },
    { title: 'Using full cost as the minimum transfer price', html: 'Fixed overhead is incurred whether or not the internal order is filled, so it is not part of the seller’s minimum. The minimum is variable cost plus any contribution given up; with spare capacity that is variable cost alone.' },
    { title: 'Forgetting opportunity cost when capacity is full', html: 'When an internal order displaces outside sales, the seller loses their contribution as well. In Q4 the kitchen’s minimum price for pastries is not $0.62 but $1.11, above Larder Lane’s price.' },
    { title: 'Ranking divisions on ROI alone', html: `A division with a high ROI turns down projects that beat the hurdle but would lower its average, as the ${pc(puReturn, 0)}% packing upgrade shows. Report residual income beside ROI, and remember that RI favours large divisions.` },
    { title: 'Holding managers to account for what they cannot control', html: 'Charging Kwame for the green price, which moves with the futures market, or for the roaster’s depreciation, tells you nothing about Kwame’s work. Show controllable costs at standard prices, and the rest separately.' },
  ],

  application: [
    { case: `February 2031. At the board meeting Ana and Hollis settle the question. The roastery will be reported as an investment centre, with internal transfers at Kilnworth’s list prices for each format, reviewed each year when Kilnworth publishes its prices. The board will look at ROI and residual income side by side, at the 12% hurdle; the 2031 scorecard carries the roastery’s ROI at Kilnworth transfer prices as one of its financial measures. Kwame’s own report stays a cost report: green coffee used per roasted kilogram, roasting hours and scorched batches, all at standard prices.` },
    { p: `Ana accepted market-based transfers because they show what in-house roasting is worth: on the 2030 actual, $${f0(AC.roasteryIncome)} of income and a ${pc(RA.roi)}% return, against $${f0(incomeB)} and ${pc(R.roi)}% in the budget. Hollis accepted that the roastery’s profit is not Kwame’s to own in full. Kilnworth’s prices, wholesale demand and the green market drive much of it, so Kwame’s bonus will rest on the controllable cost report, not on ROI.` },
    { p: `The upgrade was approved centrally against the 12% hurdle, adding $${f0(UP.riChange)} to residual income, so that Kwame’s ROI does not stand in its way. The kitchen’s rule follows the applied example: pastries move at a negotiated price in the first three quarters, and in Q4 the cafés buy from Larder Lane while the ovens bake the holiday order. Two rules were written down so that they are not reargued each year: coffee transfers use Kilnworth’s current price list, and when a division is at capacity, the minimum price includes the contribution it gives up.` },
    { callout: 'note', title: 'What a professional checks', html: 'Before adopting market-based transfers, check that the market price is a real alternative (would the cafés actually buy from Kilnworth at that price, and at that quality?), that selling costs saved inside are deducted, and that the measure still leads each manager to the decision the company wants.' },
  ],

  summary: [
    'Cost, revenue, profit and investment centres answer for costs, revenue, profit, and profit on assets; hold managers to what they control.',
    'A segmented income statement shows each segment’s contribution and segment margin; common fixed costs stay in the total and are never allocated.',
    `ROI = margin × turnover: the roastery’s 2030 budget gives ${pc(R.margin)}% × ${R.turnover.toFixed(4)} = ${pc(R.roi)}% on $${f0(assets)} of assets.`,
    `Residual income = income − hurdle × assets ($${f0(riB)} at 12%); it rises for every project that beats the hurdle, while ROI can fall (the packing upgrade).`,
    'EVA is residual income after tax, charged at the WACC, with adjustments to profit and capital.',
    'A transfer price splits profit between divisions without changing the company’s total; its effect is on the decisions managers make.',
    'Workable transfer prices run from variable cost plus opportunity cost to the buyer’s outside price; at full capacity the minimum rises and may exceed the maximum.',
    'Across borders, transfer prices must meet the arm’s length principle; Lantern, in one country, sets them for management only.',
  ],

  glossary: [
    { term: 'Responsibility centre', def: 'A part of an organisation whose manager answers for a defined set of results: costs, revenue, profit, or profit relative to the assets used.' },
    { term: 'Cost centre', def: 'A responsibility centre whose manager answers for costs only, usually against a budget or standard.' },
    { term: 'Revenue centre', def: 'A responsibility centre whose manager answers for revenue but not for the cost of what is sold.' },
    { term: 'Profit centre', def: 'A responsibility centre whose manager answers for both revenue and costs, and so for profit.' },
    { term: 'Investment centre', def: 'A responsibility centre whose manager answers for profit and for the assets used to earn it, judged by return on investment or residual income.' },
    { term: 'Controllable cost', def: 'A cost that a manager can significantly influence within the period for which the manager is judged.' },
    { term: 'Traceable fixed cost', def: 'A fixed cost that exists because a particular segment exists and would disappear if the segment were dropped.' },
    { term: 'Common fixed cost', def: 'A fixed cost that supports several segments and would not disappear if any one of them were dropped; a segmented statement does not allocate it.' },
    { term: 'Segment margin', def: 'A segment’s contribution margin less its traceable fixed costs: what the segment adds towards the business’s common costs and profit.' },
    { term: 'Return on investment', def: 'A division’s operating income divided by its average operating assets, equal to margin (income ÷ revenue) times turnover (revenue ÷ assets). Abbreviated ROI.' },
    { term: 'Residual income', def: 'Operating income less a charge for capital at a required rate of return on the division’s operating assets.' },
    { term: 'Economic value added', def: 'Net operating profit after tax less a charge for capital at the weighted average cost of capital, after adjustments to accounting profit and capital; a form of residual income. The acronym EVA was trademarked by Stern Stewart & Co.' },
    { term: 'Goal congruence', def: 'The condition in which a performance measure leads managers to make the decisions that are best for the organisation as a whole.' },
    { term: 'Transfer price', def: 'The price one part of an organisation charges another for goods or services it supplies.' },
    { term: 'Dual pricing', def: 'A transfer pricing method in which the selling division is credited at one price (often market) and the buying division is charged another (often variable cost).' },
    { term: 'Arm’s length principle', def: 'The rule, in Article 9 of the OECD Model Tax Convention, that prices between associated enterprises should be those independent parties would have agreed in comparable circumstances.' },
  ],

  references: [
    { text: 'Franklin, M., Graybeal, P. and Cooper, D. (2019). <i>Principles of Accounting, Volume 2: Managerial Accounting</i>, section 9.3, “Describe the Types of Responsibility Centers”. OpenStax.', url: 'https://openstax.org/books/principles-managerial-accounting/pages/9-3-describe-the-types-of-responsibility-centers', checked: '2026-12-22' },
    { text: 'Franklin, M., Graybeal, P. and Cooper, D. (2019). <i>Principles of Accounting, Volume 2: Managerial Accounting</i>, section 9.4, “Describe the Effects of Various Decisions on Performance Evaluation of Responsibility Centers” (transfer pricing). OpenStax.', url: 'https://openstax.org/books/principles-managerial-accounting/pages/9-4-describe-the-effects-of-various-decisions-on-performance-evaluation-of-responsibility-centers', checked: '2026-12-22' },
    { text: 'Zich, J. (2002). “Measuring Executive Accountability” (economic value added and residual income, with Stefan Reichelstein). Stanford Graduate School of Business, <i>Insights</i>.', url: 'https://www.gsb.stanford.edu/insights/measuring-executive-accountability', checked: '2026-12-22' },
    { text: 'HM Revenue &amp; Customs. <i>International Manual</i>, INTM421010, “Transfer pricing: methodologies: OECD Guidelines: overview” (the arm’s length principle, Article 9 and the OECD Transfer Pricing Guidelines).', url: 'https://www.gov.uk/hmrc-internal-manuals/international-manual/intm421010', checked: '2026-12-22' },
  ],

  checks: [
    { what: 'Internal kg (budget)', value: sum(BUDGET_2030.lines.filter((l) => l.channel !== 'wholesale').map((l) => l.kg)), shown: 2750, tol: 0.5 },
    { what: 'Wholesale and total kg, 2030 actual', value: AC.wholesaleKg + AC.kg / 1000, shown: 2600 + 5.3 },
    { what: 'Average operating assets', value: chk.assets, shown: 79000, tol: 0.5 },
    { what: 'Roaster NBV average', value: (57000 + 50000) / 2, shown: 53500, tol: 0.5 },
    { what: 'Budget revenue at Kilnworth prices', value: chk.revenueB, shown: 171375, tol: 0.5 },
    { what: 'Budget internal transfers at Kilnworth', value: chk.revenueB - 71400, shown: 99975, tol: 0.5 },
    { what: 'Budget roastery income', value: chk.incomeB, shown: 20926, tol: 0.5 },
    { what: 'Budget contribution', value: 171375 - 79678.62 - 2700 - 3570, shown: 85426, tol: 0.5 },
    { what: 'Budget statement rounds', value: 171375 - 79679 - 2700 - 3570 - 63000 - 1500, shown: 20926, tol: 0.5 },
    { what: 'Budget margin %', value: chk.incomeB / chk.revenueB * 100, shown: 12.21 },
    { what: 'Budget turnover', value: chk.revenueB / chk.assets, shown: 2.1693, tol: 0.00005 },
    { what: 'Budget ROI % (shown margin × shown turnover)', value: 12.21 * 2.1693, shown: 26.49 },
    { what: 'Budget ROI %', value: chk.incomeB / chk.assets * 100, shown: 26.49 },
    { what: 'Capital charge at 12%', value: 0.12 * 79000, shown: 9480, tol: 0.5 },
    { what: 'Budget RI', value: chk.incomeB - 0.12 * chk.assets, shown: 11446, tol: 0.5 },
    { what: 'Budget RI from rounded figures', value: 20926 - 9480, shown: 11446, tol: 0.5 },
    { what: 'Actual roastery income', value: 98200 + 81200 - AC.variableCost - 3120 - 0.05 * 81200 - 65400 - 1500, shown: 17193, tol: 0.5 },
    { what: 'Actual revenue', value: 98200 + 81200, shown: 179400, tol: 0.5 },
    { what: 'Actual margin %', value: AC.roasteryIncome / 179400 * 100, shown: 9.58 },
    { what: 'Actual turnover', value: 179400 / 79000, shown: 2.2709, tol: 0.00005 },
    { what: 'Actual ROI from shown parts', value: 9.58 * 2.2709, shown: 21.76 },
    { what: 'Actual ROI %', value: AC.roasteryIncome / 79000 * 100, shown: 21.76 },
    { what: 'Actual RI', value: AC.roasteryIncome - 9480, shown: 7713, tol: 0.5 },
    { what: 'Actual RI from rounded', value: 17193 - 9480, shown: 7713, tol: 0.5 },
    { what: 'Packing upgrade return %', value: 3600 / 20000 * 100, shown: 18 },
    { what: 'ROI after upgrade %', value: (chk.incomeB + 3600) / (79000 + 20000) * 100, shown: 24.77 },
    { what: 'ROI after upgrade from rounded %', value: 24526 / 99000 * 100, shown: 24.77 },
    { what: 'Income + upgrade', value: 20926 + 3600, shown: 24526, tol: 0.5 },
    { what: 'RI change from upgrade', value: 3600 - 0.12 * 20000, shown: 1200, tol: 0.5 },
    { what: 'RI after upgrade', value: chk.incomeB + 3600 - 0.12 * 99000, shown: 12646, tol: 0.5 },
    { what: 'Upgrade after-tax return %', value: 3600 * 0.75 / 20000 * 100, shown: 13.5 },
    { what: 'ER 5 kg full cost', value: er5.variable + 63000 / 5000, shown: 25.90 },
    { what: 'ER 5 kg contribution inside at full cost', value: 63000 / 5000, shown: 12.60 },
    { what: 'ER saving per kg against Kilnworth', value: 35 - er5.variable, shown: 21.70 },
    { what: 'ER saving per kg from shown parts', value: 35 - 13.30, shown: 21.70 },
    { what: 'Roastery income at full-cost transfers = wholesale above its own full and selling cost', value: 71400 - (B.wholesaleVariable + 12.6 * 2250) - 2700 - 5070, shown: 1078, tol: 0.5 },
    { what: 'NOPAT', value: chk.incomeB * 0.75, shown: 15695, tol: 0.5 },
    { what: 'EVA charge at 11.2%', value: 0.112 * 79000, shown: 8848, tol: 0.5 },
    { what: 'EVA', value: chk.incomeB * 0.75 - 0.112 * 79000, shown: 6847, tol: 0.5 },
    { what: 'EVA from rounded', value: 15695 - 8848, shown: 6847, tol: 0.5 },
    { what: 'F05 WACC rounds to 11.2%', value: F05.wacc * 100, shown: 11.2, tol: 0.05 },
    { what: 'Segment: roastery variable', value: AC.variableCost + 3120 + 4060, shown: 95307, tol: 0.5 },
    { what: 'Segment: roastery contribution', value: 179400 - (AC.variableCost + 3120 + 4060), shown: 84093, tol: 0.5 },
    { what: 'Segment: roastery fixed', value: 65400 + 1500, shown: 66900, tol: 0.5 },
    { what: 'Segment: roastery SM', value: 179400 - (AC.variableCost + 3120 + 4060) - 66900, shown: 17193, tol: 0.5 },
    { what: 'Segment: Harbourside wages', value: 3060 * 20.45, shown: 62577, tol: 0.5 },
    { what: 'Segment: Harbourside contribution', value: 153456 - 51380, shown: 102076, tol: 0.5 },
    { what: 'Segment: Harbourside fixed', value: 3060 * 20.45 + 4050 + 5300 + 24000, shown: 95927, tol: 0.5 },
    { what: 'Segment: Harbourside SM', value: 153456 - 51380 - (3060 * 20.45 + 4050 + 5300 + 24000), shown: 6149, tol: 0.5 },
    { what: 'Segment: Millbrook wages', value: 3540 * 20.45, shown: 72393, tol: 0.5 },
    { what: 'Segment: Millbrook contribution', value: 162336 - 57420, shown: 104916, tol: 0.5 },
    { what: 'Segment: Millbrook fixed', value: 3540 * 20.45 + 4800 + 5650 + 24000, shown: 106843, tol: 0.5 },
    { what: 'Segment: Millbrook SM', value: 162336 - 57420 - (3540 * 20.45 + 4800 + 5650 + 24000), shown: -1927, tol: 0.5 },
    { what: 'Segment: total revenue', value: 179400 + 153456 + 162336, shown: 495192, tol: 0.5 },
    { what: 'Segment: total variable', value: AC.variableCost + 3120 + 4060 + 51380 + 57420, shown: 204107, tol: 0.5 },
    { what: 'Segment: total contribution', value: 495192 - (AC.variableCost + 3120 + 4060 + 51380 + 57420), shown: 291085, tol: 0.5 },
    { what: 'Segment: total fixed', value: 66900 + 95927 + 106843, shown: 269670, tol: 0.5 },
    { what: 'Segment: total SM', value: 17192.86 + 6149 - 1927, shown: 21415, tol: 0.5 },
    { what: 'Segment: rounded rows add', value: 291085 - 269670, shown: 21415, tol: 0.5 },
    { what: 'Rent per café', value: 2000 * 12, shown: 24000, tol: 0.5 },
    { what: 'Transfers at full cost (cost cards)', value: internalVar + 12.6 * 2750, shown: 80127, tol: 0.5 },
    { what: 'Transfers at variable cost', value: 79678.62 - 34202.05, shown: 45477, tol: 0.5 },
    { what: 'Roastery income at full-cost transfers', value: 80126.57 + 71400 - 79678.62 - 2700 - 5070 - 63000, shown: 1078, tol: 0.5 },
    { what: 'Roastery income at variable-cost transfers', value: 45476.57 + 71400 - 79678.62 - 2700 - 5070 - 63000, shown: -33572, tol: 0.5 },
    { what: 'Channels’ saving at full cost', value: 99975 - 80126.57, shown: 19848, tol: 0.5 },
    { what: 'Channels’ saving at variable cost', value: 99975 - 45476.57, shown: 54498, tol: 0.5 },
    { what: 'Lantern gain at full cost', value: 1077.95 + 19848.43, shown: 20926, tol: 0.5 },
    { what: 'Lantern gain at variable cost', value: -33572.05 + 54498.43, shown: 20926, tol: 0.5 },
    { what: 'Selling costs (budget)', value: 0.05 * 71400 + 1500, shown: 5070, tol: 0.5 },
    { what: 'Budget delivery', value: 2250 * 1.2, shown: 2700, tol: 0.5 },
    { what: 'Budget commission', value: 0.05 * 71400, shown: 3570, tol: 0.5 },
    { what: 'ER 5 kg variable', value: er5.variable, shown: 13.30 },
    { what: 'ER 5 kg Kilnworth', value: 35, shown: 35.00 },
    { what: 'Cafés’ ER 5 kg kg', value: 320 + 680, shown: 1000, tol: 0.5 },
    { what: 'ER gain to share', value: (35 - er5.variable) * 1000, shown: 21697, tol: 0.5 },
    { what: 'ER wholesale CM', value: 29 - er5.variable - 1.2 - 0.05 * 29, shown: 13.05 },
    { what: 'ER full-capacity minimum', value: 29 - 1.2 - 1.45, shown: 26.35 },
    { what: 'ER full minimum from shown parts', value: 13.30 + 13.05, shown: 26.35 },
    { what: 'Commission per kg on ER', value: 0.05 * 29, shown: 1.45 },
    { what: 'Budget kg', value: 2750 + 2250, shown: 5000, tol: 0.5 },
    { what: 'Practical kg', value: ROASTERY.practicalKg, shown: 7200, tol: 0.5 },
    { what: 'Pastries a quarter', value: (29950 + 22050) / 4, shown: 13000, tol: 0.5 },
    { what: 'Q4 holiday contribution', value: 11000 * (1 - 0.42), shown: 6380, tol: 0.5 },
    { what: 'Q4 opportunity per pastry', value: 6380 / 13000, shown: 0.49 },
    { what: 'Q4 minimum', value: 0.62 + 6380 / 13000, shown: 1.11 },
    { what: 'Q4 minimum from shown parts', value: 0.62 + 0.49, shown: 1.11 },
    { what: 'Pastry gain a quarter', value: (1.05 - 0.62) * 13000, shown: 5590, tol: 0.5 },
    { what: 'Kitchen share at 0.84', value: (0.84 - 0.62) * 13000, shown: 2860, tol: 0.5 },
    { what: 'Cafés share at 0.84', value: (1.05 - 0.84) * 13000, shown: 2730, tol: 0.5 },
    { what: 'Q4 buy cost', value: 1.05 * 13000, shown: 13650, tol: 0.5 },
    { what: 'Q4 make cost incl. opportunity', value: 0.62 * 13000 + 6380, shown: 14440, tol: 0.5 },
    { what: 'Q4 saving from buying', value: 0.62 * 13000 + 6380 - 1.05 * 13000, shown: 790, tol: 0.5 },
    { what: 'Pastry full cost', value: 0.62 + 0.55, shown: 1.17 },
    { what: 'Quarterly cost of buying outside at full-cost transfers', value: (1.05 - 0.62) * 52000 / 4, shown: 5590, tol: 0.5 },
    { what: 'Pastries a year', value: 29950 + 22050, shown: 52000, tol: 0.5 },
    { what: 'Roaster cost and NBV end', value: 57000 - 7000, shown: 50000, tol: 0.5 },
    { what: 'Engine agrees: company gain constant', value: Math.max(...bases.map((b) => b.company)) - Math.min(...bases.map((b) => b.company)), shown: 0 },
    { what: 'Engine agrees: segment total = roastery + cafés', value: SEG.totals.segmentMargin - (AC.roasteryIncome + 6149 - 1927), shown: 0 },
  ],
};
