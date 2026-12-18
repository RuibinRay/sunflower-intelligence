// why-firms-hedge.js — F08 · Why firms hedge. Content only; exercises are in why-firms-hedge.ex.js. Every figure comes from
// case.js: COFFEE (Kilnworth's price, its fixed-price offer and Ana's forecast), ebitda2029 (F07's base-case EBITDA with
// the coffee bill changed), DEBT_SERVICE_2029 (F07's 2029 interest and scheduled principal on the $80,000 loan Coastline
// accepted), FINANCING and COVENANT_2029 (the stepped covenant and the coffee price that would break its 2029 step) and EURO.
import { COFFEE as K, EURO as E, DERIVED as D, ebitda2029, DEBT_SERVICE_2029 as DS, FINANCING as FIN, COVENANT_2029 as CV, currentRatio2029 } from './case.js?v=47';

const $ = (x) => Math.round(x).toLocaleString('en-US');
const $2 = (x) => x.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const perDollar = K.kgRoasted;                                   // $2,400 of EBITDA for each $1 a kg
const prices = [30, 36, 43.2, 54];
const unhedged = prices.map((p) => ebitda2029(p, 0));
const hedged = ebitda2029(36, 1);
const expCost = K.kgRoasted * (K.forwardPerKg - K.expected2029);   // the hedge's expected cost: $1,200
const distress = { prob: 0.10, cost: 20_000 };
const expDistress = distress.prob * distress.cost;
const half = ebitda2029(43.2, 0.5);
const dscr = D.ebitda2029 / DS;                                  // 2.95: almost three times
const breakPrice = Math.round(CV.breakPrice);                   // about $56 a kg
const breakEbitda = Math.round(CV.ebitdaAtBreak / 1000) * 1000;   // about $38,000
const ratioAt54 = currentRatio2029(54);

export default {
  slug: 'why-firms-hedge',
  title: 'Why firms hedge',
  blurb: 'A business is exposed to prices it does not control: what it pays for its materials, the exchange rate on what it buys abroad, the interest rate on its loans. Measure Lantern’s exposure to the price of coffee, see what a fixed-price contract does to it, and work out when removing a risk adds value and when it only costs money.',
  status: 'reviewed',
  objectives: [
    'Identify a business’s exposures to commodity prices, exchange rates and interest rates, and measure each as the change in cash flow for a change in the price.',
    'Explain what a derivative is and name the four basic contracts: forwards, futures, swaps and options.',
    'Calculate a business’s earnings with and without a hedge across a range of prices, and explain why a hedge gives up gains as well as losses.',
    'Explain why hedging at a fair price does not change a firm’s value in perfect markets, and the frictions (distress costs, covenants, taxes, investment plans and undiversified owners) that make it worth doing.',
    'Distinguish hedging from speculation, and recognise natural hedges that reduce an exposure without a contract.',
  ],
  prerequisites: [
    { lesson: 'f00/financial-markets', why: 'What the derivatives and commodity markets are, and what hedging means.' },
    { lesson: 'f05/capital-structure', why: 'The costs of financial distress, which are the strongest reason for a business to hedge.' },
    { lesson: 'f07/scenarios-and-sensitivity', why: 'Lantern’s five-year model, its covenant and the scenarios a lender asks about.' },
  ],
  case: 'lantern',
  concept: [
    { case: `It is September 2028. Lantern’s second kitchen is open and Hollis Avery owns 30% of the company. Coastline accepted Ana’s proposal from F07: an $${$(FIN.termLoan)} term loan, now drawn, with a stepped covenant that Lantern’s current ratio be at least ${FIN.covenant[0].toFixed(1)} at the end of 2028, ${FIN.covenant[1].toFixed(1)} at the end of 2029 and ${FIN.covenant[2].toFixed(1)} after. Ana’s five-year model shows 2029 EBITDA of $${$(D.ebitda2029)}, enough to pay the year’s debt service of $${$(DS)} almost three times over. But the model takes one thing for granted: what Lantern pays Kilnworth Roasting for coffee. Lantern buys about ${$(K.kgRoasted)} kg of roasted coffee a year at $${$2(K.spotPerKg)} a kg, a bill of $${$(D.coffeeCost)}. Kilnworth has just written to say that green coffee prices have been rising, and offers to fix its price for every delivery in 2029 at $${$2(K.forwardPerKg)} a kg if Lantern signs by the end of October. At the same time Ana has ordered two espresso machines from ${E.maker}, €${$(E.amount)} payable on delivery on ${E.due}. She has to decide whether to fix these prices now or take her chances.` },
    { h: 'Exposure: how much a price moves the business' },
    { p: 'A business faces many risks, but some come from prices set in markets it cannot influence: the price of what it buys or sells, the exchange rate on payments in another currency, the interest rate on floating-rate debt. A <g>risk exposure</g> measures how much a cash flow, or earnings, changes when one of those prices changes. It turns a vague worry (“coffee is getting dearer”) into a number that can be compared with the business’s capacity to bear it.' },
    { p: `Lantern’s exposure to coffee is simple to measure. Every $1 a kg added to Kilnworth’s price costs ${$(perDollar)} × $1 = $${$(perDollar)} a year, and F07’s forecast assumed the cost of goods stays at 2027’s share of sales, which in effect assumes the price stays where it is. The exposure is $${$(perDollar)} of EBITDA for each $1 a kg, for as long as Lantern cannot pass the change on in its own prices.` },
    { math: String.raw`\text{EBITDA}_{2029}(P) = \text{EBITDA}_{\text{plan}} - Q\,(P - P_0)` },
    { p: `Here <i>Q</i> is ${$(K.kgRoasted)} kg, <i>P</i><sub>0</sub> the $${$2(K.spotPerKg)} the plan assumes and <i>P</i> the price Lantern actually pays. A 20% rise, to $43.20 a kg, takes EBITDA from $${$(D.ebitda2029)} to $${$(unhedged[2])}. A 50% rise, to $54, takes it to $${$(unhedged[3])}. Coffee prices can move that much in a year or two, because harvests in a few producing countries depend on the weather.` },
    { p: `The same measure works for the other two kinds of price. Lantern’s euro bill is an exposure too: each $0.01 rise in the dollar price of a euro adds €${$(E.amount)} × $0.01 = $${$(E.amount * 0.01)} to what the espresso machines cost. And a business with $100,000 of floating-rate debt pays $100,000 × 1% = $${$(100_000 * 0.01)} more interest a year for each percentage point its rate rises.` },
    { h: 'A contract that fixes the price' },
    { p: `Kilnworth’s offer is a <g>forward contract</g> in everything but name: an agreement today on the price of future deliveries. (Strictly, a forward also fixes the quantity; Kilnworth’s offer covers whatever Lantern orders, which it expects to be about ${$(K.kgRoasted)} kg.) If Lantern signs, its 2029 coffee bill is ${$(K.kgRoasted)} × $${$2(K.forwardPerKg)} = $${$(D.coffeeAtForward)} whatever happens to the market, and its EBITDA is $${$(hedged)} in every case.` },
    { table: {
      caption: 'Lantern’s 2029 EBITDA at different coffee prices (dollars)',
      head: ['Kilnworth’s 2029 price a kg', '$30.00', '$36.00', '$43.20', '$54.00'],
      rows: [
        ['Coffee bill without the contract', ...prices.map((p) => $(K.kgRoasted * p))],
        ['EBITDA without the contract', ...unhedged.map($)],
        ['EBITDA with the fixed price ($37.50)', ...prices.map(() => $(hedged))],
        ['Gain (loss) from fixing the price', ...unhedged.map((u) => (hedged - u >= 0 ? $(hedged - u) : `(${$(u - hedged)})`))],
      ],
      align: ['l', 'r', 'r', 'r', 'r'],
      note: 'EBITDA without the contract is F07’s base-case 2029 EBITDA less 2,400 × (price − $36). With the contract the bill is 2,400 × $37.50 = $90,000 at every price.',
    } },
    { p: 'The table shows the whole bargain. Fixing the price removes the bad outcomes and the good ones together: if coffee falls to $30, Lantern still pays $37.50 and is $18,000 worse off than if it had waited. A hedge is not a bet that prices will rise. It is a decision to give up what a favourable move would bring in return for protection against an unfavourable one.' },
    { h: 'Derivatives: contracts on a price' },
    { p: 'A <g>derivative</g> is a contract whose value depends on the price of something else, its <g>underlying asset</g>: a commodity such as coffee, a currency, an interest rate, a share or an index. Four kinds of contract are the building blocks of the <g>derivatives market</g>, and this course takes them in turn.' },
    { list: [
      '<b>Forwards</b>: a private agreement to buy or sell at a fixed price on a future date. Kilnworth’s offer, and the currency forward a bank would sell Lantern for its euros.',
      '<b>Futures</b>: standardised forwards traded on an exchange, settled every day through a clearing house (lesson 2).',
      '<b>Swaps</b>: an exchange of one stream of payments for another, such as a floating interest rate for a fixed one (lesson 4).',
      '<b>Options</b>: the right, but not the obligation, to buy or sell at a fixed price. An option protects against the bad outcome and keeps the good one, for a price paid up front (module 2).',
    ] },
    { p: 'The same contract can serve opposite purposes. A café that buys coffee for delivery in 2029 at a fixed price is <g>hedging</g>: the contract offsets a risk it already has. A trader with no use for coffee who makes the same purchase is engaged in <g>speculation</g>: taking on a risk in the hope of profit. Whether a position is a hedge depends on what else its holder owns, not on the contract itself.' },
  ],
  theory: [
    { h: 'When hedging cannot add value' },
    { p: 'Start with a world without frictions, the one Modigliani and Miller used for capital structure (F05): no taxes, no costs of financial distress, everyone able to trade at the same prices. In that world hedging cannot make a firm more valuable. A forward at a fair price costs nothing to enter and is worth zero: any gap between the forward price and the expected future price is fair pay for the risk passed on, not a loss of value. It changes the spread of outcomes, not the firm’s value. And if shareholders want less coffee risk, they can hedge it themselves, or hold Lantern in a diversified portfolio where coffee prices hardly matter. What investors can do for themselves at the same cost, they will not pay a firm to do for them.' },
    { p: 'The argument also shows how to measure what a hedge costs. The cost is not the difference between the fixed price and today’s price. It is the difference between the fixed price and the price expected when the coffee is bought, because that is what Lantern gives up on average.' },
    { math: String.raw`\text{Expected cost of the hedge} = Q\,\big(F - \mathbb{E}[P_T]\big)` },
    { p: `Ana’s best guess of Kilnworth’s 2029 price, from its recent increases, is $${$2(K.expected2029)} a kg. On that view the fixed price costs ${$(K.kgRoasted)} × ($${$2(K.forwardPerKg)} − $${$2(K.expected2029)}) = $${$(expCost)} a year in expected terms, not the $${$(D.coffeeAtForward - D.coffeeCost)} that comparing it with today’s $${$2(K.spotPerKg)} suggests. Kilnworth charges something to carry the risk Lantern is passing to it, and that charge is the price of the insurance.` },
    { h: 'Frictions that make hedging worth doing' },
    { p: 'Real markets have frictions, and each one gives a reason to hedge.' },
    { list: [
      '<b>The costs of financial distress.</b> A business that breaks a loan covenant or runs short of cash pays for it: waiver fees, a higher interest rate, suppliers who want cash on delivery, plans postponed. These costs fall only in the bad outcomes, so a hedge that removes the bad outcomes removes their expected cost. This is the main reason small and heavily borrowed firms hedge.',
      '<b>Covenants and lenders.</b> A lender that can see a hedge in place may lend more, or more cheaply, because the borrower’s cash flow is more predictable.',
      '<b>Investment plans.</b> A firm that pays for investment from its own cash flow may have to cut good projects in a bad year if raising outside money is expensive. Hedging keeps the money for the plan available when it is needed.',
      '<b>Taxes.</b> When losses earn no immediate tax credit, a firm with volatile profits pays more tax on average than one with steady profits of the same average. Smoothing taxable income can lower the expected tax bill.',
      '<b>Owners and managers who cannot diversify.</b> Ana has most of her wealth in Lantern. The diversified investor of the frictionless argument does not describe her, and a risk she cannot spread is worth paying something to remove.',
    ] },
    { p: `Ana puts rough numbers on the first reason. With the kitchen’s first year still uncertain, she thinks there is roughly a ${(distress.prob * 100).toFixed(0)}% chance, all told, that coffee rises by more than half, above about $${breakPrice} a kg, taking EBITDA below about $${$(breakEbitda)}. (A rise of exactly half, to $54, would leave the current ratio at ${ratioAt54.toFixed(2)}, only just clear.) 2029 would then end with Lantern below the ${CV.step.toFixed(1)} current ratio Coastline’s stepped covenant requires at the end of 2029, because the lost profit is lost cash, and needing a waiver, new terms and some postponed spending, costing perhaps $${$(distress.cost)}. The expected cost of distress the hedge removes is ${distress.prob.toFixed(2)} × $${$(distress.cost)} = $${$(expDistress)}, more than the $${$(expCost)} the hedge is expected to cost. These are judgements, not facts, but writing them down makes the decision one that can be argued with.` },
    { math: String.raw`\text{Hedge if}\quad \Pr(\text{distress}) \times \text{Cost of distress avoided} > Q\,\big(F - \mathbb{E}[P_T]\big)` },
    { h: 'How much to hedge' },
    { p: `Hedging is not all or nothing. The <g>hedge ratio</g> is the share of the exposure covered. If Lantern fixed the price for half its coffee, EBITDA at $43.20 would be $${$(half)}, halfway between the unhedged $${$(unhedged[2])} and the fully hedged $${$(hedged)}. Many firms hedge a high share of the next year’s needs, which they know well, and less of later years, which are less certain. Hedging more than the exposure, or for a quantity the business may not need, is no longer a hedge: the excess is a position that gains or loses on its own.` },
    { h: 'Natural hedges and pass-through' },
    { p: 'Some exposures shrink without any contract. A business can raise its own prices when its costs rise: if Lantern could pass on half of any rise in the price of coffee through its menu, its exposure would be $1,200 a year for each $1 a kg, not $2,400. A business with costs and revenues in the same foreign currency has a <g>natural hedge</g>: a fall in the currency lowers both. Measuring the exposure net of these offsets comes before choosing a contract, because hedging an exposure that is already offset creates a new risk instead of removing one.' },
    { h: 'A hedging policy' },
    { p: 'Firms that hedge write down a policy, approved by the board or the owners, so that hedging decisions are not made trade by trade on a feeling about prices. A policy answers a few questions: which exposures are hedged and which are accepted; how much of each, and for how far ahead; which contracts may be used and with whom; who may sign; and how results are reported. Lantern’s policy can be one page. A large company’s runs to many, but the questions are the same.' },
    { table: {
      caption: 'The four basic contracts compared',
      head: ['', 'Forward', 'Futures', 'Swap', 'Option'],
      rows: [
        ['Obligation or right', 'Obligation', 'Obligation', 'Obligation', 'Right for the buyer'],
        ['Traded', 'Privately', 'On an exchange', 'Privately (often cleared)', 'Both'],
        ['Paid up front', 'Nothing', 'Margin (returned, less any losses)', 'Nothing', 'The premium'],
        ['Settled', 'At maturity', 'Every day', 'At each payment date', 'At exercise'],
        ['Risk the other side fails', 'Yes', 'Small (clearing house)', 'Yes, reduced by collateral', 'Yes if private'],
      ],
      align: ['l', 'l', 'l', 'l', 'l'],
    } },
  ],
  formulas: [
    { id: 'wh-exposure', name: 'Earnings with an exposure to a price',
      tex: String.raw`\text{EBITDA}(P) = \text{EBITDA}_{\text{plan}} - Q\,(P - P_0)`,
      where: [[String.raw`Q`, 'The quantity bought (or sold, with the sign reversed)', 'kg'], [String.raw`P_0`, 'The price the plan assumes', '$ a kg'], [String.raw`P`, 'The price actually paid', '$ a kg']],
      assumptions: 'None of the change is passed on to customers; with a pass-through share s, multiply the exposure by (1 − s).' },
    { id: 'wh-hedged', name: 'Cost with a share h fixed by a forward',
      tex: String.raw`\text{Cost} = Q\,\big(h\,F + (1-h)\,P\big)`,
      where: [[String.raw`Q`, 'The quantity bought', 'kg'], [String.raw`h`, 'The hedge ratio: the share of the quantity fixed', ''], [String.raw`F`, 'The fixed (forward) price', '$ a kg'], [String.raw`P`, 'The market price paid on the rest', '$ a kg']],
      assumptions: 'The quantity is known; with h = 1 the cost does not depend on P.' },
    { id: 'wh-cost', name: 'Expected cost of a forward hedge',
      tex: String.raw`Q\,\big(F - \mathbb{E}[P_T]\big)`,
      where: [[String.raw`Q`, 'The quantity hedged', 'kg'], [String.raw`F`, 'The fixed (forward) price', '$ a kg'], [String.raw`\mathbb{E}[P_T]`, 'The price expected when the purchase is made', '$ a kg']],
      note: 'Compare the fixed price with the expected future price, not with today’s price.' },
  ],
  examples: [
    { level: 'simple', title: 'Lantern’s exposure to coffee', fictional: true,
      setup: `Lantern buys ${$(K.kgRoasted)} kg of roasted coffee a year. Its 2029 plan assumes $${$2(K.spotPerKg)} a kg and EBITDA of $${$(D.ebitda2029)}. Find the exposure, and EBITDA if Kilnworth’s price rises 20%.`,
      steps: [
        `Exposure: ${$(K.kgRoasted)} kg × $1 = $${$(perDollar)} of EBITDA for each $1 a kg.`,
        `A 20% rise: $${$2(K.spotPerKg)} × 1.2 = $43.20, so $7.20 a kg more.`,
        `EBITDA: ${$(D.ebitda2029)} − ${$(perDollar)} × 7.20 = ${$(D.ebitda2029)} − ${$(D.coffeeUp20)} = ${$(unhedged[2])}.`,
      ],
      answer: `$${$(perDollar)} for each $1 a kg; EBITDA $${$(unhedged[2])} after a 20% rise.`,
      interpretation: `A 20% rise in one input takes ${(D.coffeeUp20 / D.ebitda2029 * 100).toFixed(0)}% off EBITDA, because coffee is a large cost and the margin is thin.` },
    { level: 'challenging', title: 'Fixing the price for 60%', fictional: true,
      setup: `Lantern fixes the price of 60% of its 2029 coffee at $${$2(K.forwardPerKg)} a kg and buys the rest at Kilnworth’s list price. Find EBITDA if the list price is $43.20, and if it is $30.00.`,
      steps: [
        `At $43.20: cost = 2,400 × (0.6 × 37.50 + 0.4 × 43.20) = 2,400 × 39.78 = ${$(K.kgRoasted * (0.6 * 37.5 + 0.4 * 43.2))}. EBITDA = ${$(D.ebitda2029)} − (${$(K.kgRoasted * (0.6 * 37.5 + 0.4 * 43.2))} − ${$(D.coffeeCost)}) = ${$(ebitda2029(43.2, 0.6))}.`,
        `At $30.00: cost = 2,400 × (0.6 × 37.50 + 0.4 × 30.00) = 2,400 × 34.50 = ${$(K.kgRoasted * 34.5)}. EBITDA = ${$(ebitda2029(30, 0.6))}.`,
        `The range of outcomes is ${$(ebitda2029(30, 0.6) - ebitda2029(43.2, 0.6))}, against ${$(unhedged[0] - unhedged[2])} unhedged: 40% of it.`,
      ],
      answer: `$${$(ebitda2029(43.2, 0.6))} at $43.20 and $${$(ebitda2029(30, 0.6))} at $30.00.`,
      interpretation: 'A hedge ratio of 0.6 leaves 40% of the price risk with Lantern, in both directions.' },
    { level: 'applied', title: 'Is the fixed price worth it?', fictional: true,
      setup: `Ana expects Kilnworth’s 2029 price to be $${$2(K.expected2029)} a kg. She estimates a ${(distress.prob * 100).toFixed(0)}% chance that, without a hedge, coffee rises far enough to cost Lantern about $${$(distress.cost)} in waiver fees, higher interest and postponed plans. Should she accept the fixed price of $${$2(K.forwardPerKg)} for the whole year?`,
      steps: [
        `Expected cost of the hedge: ${$(K.kgRoasted)} × (37.50 − 37.00) = ${$(expCost)}.`,
        `Expected cost of distress removed: ${distress.prob.toFixed(2)} × ${$(distress.cost)} = ${$(expDistress)}.`,
        `The hedge removes more expected cost than it adds: ${$(expDistress)} − ${$(expCost)} = ${$(expDistress - expCost)} a year in Lantern’s favour, before counting the value to Ana of a steadier income.`,
      ],
      answer: `Yes, on these estimates: an expected cost of $${$(expCost)} against $${$(expDistress)} of expected distress costs avoided.`,
      interpretation: 'The answer depends on the estimates. If Ana thought coffee would be $37.50 anyway, the hedge would cost nothing in expected terms; if distress were unlikely, it would be harder to justify. The method makes the judgement explicit.' },
  ],
  demo: [{ widget: 'wh-coffee', intro: 'Set Kilnworth’s 2029 price and the share of the coffee Lantern fixes at $37.50, and watch 2029 EBITDA and debt-service cover. The chart shows EBITDA at every price for no hedge, a full hedge and your choice.' }],
  mistakes: [
    { title: 'Measuring the cost of a hedge against today’s price', html: 'What a forward costs is the fixed price less the price expected at the date of purchase. Comparing it with today’s price overstates the cost when prices are expected to rise, and understates it when they are expected to fall.' },
    { title: 'Judging a hedge by whether it made money', html: 'A hedge that loses money because prices fell has done its job: the business paid more for coffee than it might have, but it knew the price in advance. Judge a hedge by whether it reduced the risk it was meant to reduce.' },
    { title: 'Hedging more than the exposure', html: 'Fixing the price of more coffee than Lantern will use, or for years it may not trade, creates a position that gains and loses on its own. That is speculation, whatever the policy calls it.' },
    { title: 'Ignoring natural hedges', html: 'If a business can pass a cost on to its customers, or earns in the same currency it spends, part of the exposure is already offset. Hedging the gross amount over-hedges.' },
    { title: 'Assuming hedging always adds value', html: 'In frictionless markets it adds none. The case for hedging rests on specific frictions, such as distress costs and owners who cannot diversify, and should name them.' },
  ],
  application: [
    { p: 'Businesses of every size hedge the prices that matter most to them. Airlines fix the price of part of their fuel; food manufacturers buy wheat, sugar and cocoa forward; exporters sell foreign currency forward to fix the value of their sales; companies with floating-rate loans swap them into fixed rates. Large companies’ annual reports describe these hedges and their policies in the notes on financial risk management, usually exposure by exposure: what the risk is, how much is hedged and how. Reading those notes is a good way to see the ideas of this lesson applied.' },
    { p: 'Most firms hedge less than all of an exposure and for a limited period, often one or two years ahead, because their needs further out are uncertain and because a competitor that does not hedge will have lower costs if prices fall. A café that fixed its coffee price high while the café across the street bought cheaply could find itself unable to match its rival’s prices. Hedging is a way to buy time to adjust, not a way to escape the market for ever.' },
    { case: `Ana takes Kilnworth’s offer for 2029 at $${$2(K.forwardPerKg)}. On her estimates it is expected to cost $${$(expCost)} a year and removes the outcome she most fears, a covenant breach in the year Coastline is watching most closely. For the espresso machines she will look at what a bank charges to fix the euro rate, which is the next lesson’s forward contract.` },
  ],
  summary: [
    'An exposure measures how much a cash flow changes when a price changes: Lantern loses $2,400 of EBITDA for each $1 a kg on coffee.',
    'A derivative’s value depends on an underlying price; the building blocks are forwards, futures, swaps and options.',
    'A forward fixes the price: it removes the bad outcomes and the good ones together.',
    'The expected cost of a forward hedge is the fixed price less the expected future price, times the quantity.',
    'In frictionless markets hedging at a fair price adds no value; distress costs, covenants, investment plans, taxes and undiversified owners are what make it worth doing.',
    'The hedge ratio is the share of an exposure covered; hedging more than the exposure is speculation.',
    'Measure an exposure net of natural hedges and pass-through before choosing a contract.',
  ],
  glossary: [
    { term: 'Risk exposure', def: 'How much a cash flow or earnings changes for a given change in a market price, such as a commodity price, an exchange rate or an interest rate.' },
    { term: 'Derivative', def: 'A contract whose value depends on the price of an underlying asset or rate. Forwards, futures, swaps and options are the basic kinds.' },
    { term: 'Underlying asset', def: 'The asset, rate or index whose price determines a derivative’s value: for example coffee, a currency, an interest rate or a share.' },
    { term: 'Forward contract', def: 'A private agreement to buy or sell a set quantity of an asset at a price fixed today (the delivery price), on a set future date.' },
    { term: 'Speculation', def: 'Taking on a risk in the hope of profit, rather than to offset a risk already held.' },
    { term: 'Hedge ratio', def: 'The size of a hedge relative to the exposure it covers: the share of a quantity whose price is fixed, or, for a futures hedge, the number of units of futures per unit of exposure.' },
    { term: 'Natural hedge', def: 'An offset that reduces an exposure without a financial contract, such as costs and revenues in the same currency or the ability to pass cost increases on to customers.' },
  ],
  references: [
    { text: 'Froot, K. A., Scharfstein, D. S. &amp; Stein, J. C. (1993). Risk management: coordinating corporate investment and financing policies. <i>The Journal of Finance</i>, 48(5), 1629–1658.', url: 'https://doi.org/10.1111/j.1540-6261.1993.tb05123.x' },
    { text: 'Smith, C. W. &amp; Stulz, R. M. (1985). The determinants of firms’ hedging policies. <i>Journal of Financial and Quantitative Analysis</i>, 20(4), 391–405.', url: 'https://doi.org/10.2307/2330757' },
  ],
  checks: [
    { what: 'Coffee bill', value: D.coffeeCost, shown: 86400 },
    { what: 'EBITDA 2029', value: D.ebitda2029, shown: 85176, tol: 0.5 },
    { what: 'Debt service 2029', value: DS, shown: 28845, tol: 0.5 },
    { what: 'Debt-service cover 2029 (almost three)', value: dscr, shown: 2.95, tol: 0.005 },
    { what: 'Covenant 2029 step', value: CV.step, shown: 1.0 },
    { what: 'Price that breaks the 2029 step', value: CV.breakPrice, shown: 56, tol: 0.5 },
    { what: 'EBITDA at that price', value: CV.ebitdaAtBreak, shown: 38000, tol: 500 },
    { what: 'Current ratio at $54', value: ratioAt54, shown: 1.06, tol: 0.005 },
    { what: 'A rise of more than half', value: CV.breakPrice / K.spotPerKg - 1, shown: 0.55, tol: 0.01 },
    { what: 'Exposure', value: perDollar, shown: 2400 },
    { what: 'EBITDA at $30', value: unhedged[0], shown: 99576, tol: 0.5 },
    { what: 'EBITDA at $43.20', value: unhedged[2], shown: 67896, tol: 0.5 },
    { what: 'EBITDA at $54', value: unhedged[3], shown: 41976, tol: 0.5 },
    { what: 'Hedged EBITDA', value: hedged, shown: 81576, tol: 0.5 },
    { what: 'Bill at the fixed price', value: D.coffeeAtForward, shown: 90000 },
    { what: 'Loss at $30 from fixing', value: unhedged[0] - hedged, shown: 18000, tol: 0.5 },
    { what: 'Fixed vs $30 bill', value: K.kgRoasted * (K.forwardPerKg - 30), shown: 18000 },
    { what: 'Expected cost', value: expCost, shown: 1200 },
    { what: 'Cost against today', value: D.coffeeAtForward - D.coffeeCost, shown: 3600 },
    { what: 'Expected distress', value: expDistress, shown: 2000 },
    { what: 'Half hedged at 43.20', value: half, shown: 74736, tol: 0.5 },
    { what: '20% rise', value: D.coffeeUp20, shown: 17280 },
    { what: 'Share of EBITDA', value: D.coffeeUp20 / D.ebitda2029 * 100, shown: 20, tol: 0.5 },
    { what: '60% hedged cost at 43.20', value: K.kgRoasted * (0.6 * 37.5 + 0.4 * 43.2), shown: 95472, tol: 0.5 },
    { what: '60% hedged EBITDA at 43.20', value: ebitda2029(43.2, 0.6), shown: 76104, tol: 0.5 },
    { what: '60% hedged cost at 30', value: K.kgRoasted * 34.5, shown: 82800 },
    { what: '60% hedged EBITDA at 30', value: ebitda2029(30, 0.6), shown: 88776, tol: 0.5 },
    { what: '60% range', value: ebitda2029(30, 0.6) - ebitda2029(43.2, 0.6), shown: 12672, tol: 0.5 },
    { what: 'Unhedged range', value: unhedged[0] - unhedged[2], shown: 31680, tol: 0.5 },
    { what: 'Net advantage', value: expDistress - expCost, shown: 800 },
    { what: 'Pass-through half', value: perDollar / 2, shown: 1200 },
    { what: 'Euro exposure per cent', value: E.amount * 0.01, shown: 380 },
    { what: 'Floating-rate exposure per point', value: 100_000 * 0.01, shown: 1000 },
  ],
};
