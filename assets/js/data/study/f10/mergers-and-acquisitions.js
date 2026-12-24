// mergers-and-acquisitions.js — F10 · Mergers and acquisitions. Content only; exercises are in mergers-and-acquisitions.ex.js.
// Figures from case.js: DEAL (Harbour Street's $38.00 offer for Morrow & Pike and its synergy case), MORROW (the undisturbed
// price, options, the 30 June price), HARBOUR (its share price before and after the offer), LBO (Ironbridge Capital's
// proposal, a forward reference only) and DERIVED.deal / DERIVED.morrow / DERIVED.lbo (the premium, the synergies' NPV, the
// most Harbour Street can pay, Morrow & Pike's standalone DCF value from module 1). Every number is computed here and
// restated in `checks` by an independent route.
import { DEAL, MORROW, HARBOUR, LBO, TAX, DERIVED as D } from './case.js?v=49';
import * as DL from '../../../core/deals.js?v=49';

const usd = (x, d = 2) => x.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const m1 = (x) => usd(x, 1);
const pc = (x, d = 1) => (x * 100).toFixed(d);
const fx = (x, d = 2) => x.toFixed(d);

const X = D.deal, S = DEAL.synergies, M = MORROW, H = HARBOUR, CC = D.morrow.costOfCapital;
const offer = DEAL.offer, undist = M.undisturbed.price;
const wacc = CC.wacc;
// Morrow & Pike's standalone value (module 1's DCF on 30 June 2029)
const standalone = D.morrow.perShare, eqStandalone = D.morrow.equity;
// the synergy case
const syn = X.synergy, rows = syn.rows;
const costAT = S.cost * (1 - TAX), revAT = S.revenue * S.margin * (1 - TAX);
const g = S.g, rr = S.revenueRate;
const tvCost = costAT * (1 + g) ** 3 / (wacc - g), tvRev = revAT * (1 + g) ** 3 / (rr - g);
const pvTvCost = tvCost / (1 + wacc) ** 3, pvTvRev = tvRev / (1 + rr) ** 3;
// what each side gets in the deal (values in $ millions, Harbour Street paying cash)
const npvHarbour = eqStandalone + syn.npv - DEAL.fees - X.purchase;
const gainMorrow = X.purchase - eqStandalone;
const combined = syn.npv - DEAL.fees;
// the closed-form maximum price: all three option tranches are in the money at about $34.57
const optN = M.options.reduce((s, o) => s + o.n, 0), optNK = M.options.reduce((s, o) => s + o.n * o.strike, 0);
const maxEquity = eqStandalone + syn.npv - DEAL.fees;
// the stricter timing: synergies (valued at completion, 31 December 2029) brought back half a year to 30 June
const synJune = syn.npv / (1 + wacc) ** 0.5, synTimingGap = syn.npv - synJune;
const maxJune = (eqStandalone + synJune - DEAL.fees + optNK) / (M.shares + optN);
// the market's verdict
const harbourDrop = X.harbourReaction, harbourLoss = X.harbourValueChange;
const arbSpread = D.morrow.market.june30.spreadToOffer;
// Ironbridge (forward reference to the LBO lesson)
const lboMax = D.lbo.max.perShare, lboPrem = D.lbo.premium;
// an outside example: a hotel group (fictional) — the winner's curse in numbers
const hotelTrue = 500, hotelEst = [420, 470, 500, 540, 570];
const hotelMeanEst = hotelEst.reduce((s, x) => s + x, 0) / hotelEst.length, hotelWin = Math.max(...hotelEst);
const hotelSecond = [...hotelEst].sort((a, b) => b - a)[1];
const hotelLoss = hotelSecond + 5 - hotelTrue;

export default {
  slug: 'mergers-and-acquisitions',
  title: 'Mergers and acquisitions',
  blurb: 'Why companies buy other companies, how much a buyer can afford to pay, and who ends up with the value. Value Harbour Street Foods’ synergies from buying Morrow & Pike, set them against the premium it offered, and see how boards, tender-offer rules and competition law shape the deal.',
  status: 'reviewed',
  objectives: [
    'Distinguish motives for a merger that can create value for the buyer’s shareholders from motives that cannot.',
    'Calculate the value of cost and revenue synergies with phase-in, growth, integration costs and a discount rate that fits their risk.',
    'Calculate a takeover premium and the most a buyer can pay (standalone value plus synergies less deal costs), and split a deal’s value between the two sets of shareholders.',
    'Explain the winner’s curse and summarise the evidence on who gains from acquisitions.',
    'Explain why a strategic buyer can usually pay more than a financial buyer, and describe the deal process and the main rules on boards’ duties, takeover defences, tender offers and merger notification.',
  ],
  prerequisites: [
    { lesson: 'f10/choosing-a-valuation-approach', why: 'Morrow & Pike’s standalone value of $29.43 a share, and the bridge from enterprise to equity value per share, come from there.' },
    { lesson: 'f05/net-present-value', why: 'Synergies are valued as a project: the present value of extra after-tax cash flows less the cost of getting them.' },
    { lesson: 'f05/weighted-average-cost-of-capital', why: 'Cost synergies are discounted at Morrow & Pike’s WACC.' },
    { lesson: 'f00/governance-and-agency', why: 'Boards of directors and the agency problem explain several bad reasons to buy a company.' },
  ],
  case: 'lantern',
  concept: [
    { case: `On 4 June 2029 Harbour Street Foods made a public offer for Morrow & Pike Roasters: $${fx(offer)} a share. This lesson treats it as paid in cash; the next lesson asks whether Harbour Street should pay in cash, in its own shares or with a mix. Morrow & Pike roasts the beans for Harbour Street’s own coffee brand, and Harbour Street’s managers say the two companies would save money on buying, distribution and head-office costs, and sell more Morrow & Pike coffee through Harbour Street’s grocery channel. Morrow & Pike’s shares had closed at $${fx(undist)} on ${M.undisturbed.date}, before reports that a private-equity firm, Ironbridge Capital, was weighing a buyout. (Every company, price and forecast here is fictional.)` },
    { h: 'Mergers and acquisitions' },
    { p: `In an <g>acquisition</g> one company buys control of another, usually all its shares; in a <g>merger</g> two companies combine into one, and one set of shareholders (sometimes both) exchange their shares for shares in the combined company. The words are used loosely, and the finance is the same: a buyer pays a price for a business, and the deal is good for the buyer’s shareholders only if what they get is worth more than what they give. What they get is the target’s business as it stands, its <g>standalone value</g>, plus whatever extra value the combination creates.` },
    { p: `Module 1 valued Morrow & Pike on its own on 30 June 2029: $${fx(standalone)} a share by discounted cash flow, close to the $${fx(undist)} <g>undisturbed price</g>. Harbour Street offers $${fx(offer)}, a <g>takeover premium</g> of $${fx(offer - undist)} or ${pc(X.premium)}% over the undisturbed price. Across the ${fx(X.dilutedAtOffer)} million diluted shares (the 40 million basic shares plus the options, by the treasury-stock method at $${fx(offer)}), Harbour Street would pay $${m1(X.purchase)} million for the equity, of which the premium, $${fx(offer - undist)} on each of those shares, is $${m1(X.premiumTotal)} million. So the question in this lesson is concrete: what does Harbour Street get for that $${m1(X.premiumTotal)} million?` },
    { h: 'Good and bad reasons to buy a company' },
    { p: `The only lasting source of value in a merger is a <g>synergy</g>: cash flow the two companies generate together that they could not generate apart. Synergies come in two kinds. <b>Cost synergies</b> come from doing the same work once: buying in larger lots, sharing warehouses and lorries, closing a head office. <b>Revenue synergies</b> come from selling more: one company’s products through the other’s customers or channels. Cost synergies are largely within the buyer’s control; revenue synergies depend on customers and competitors, so they are less certain and are worth less per dollar of promised profit.` },
    { p: 'Other motives can create value too, though they are not synergies in the narrow sense: replacing a target’s weak management, using tax losses the target cannot use on its own, or buying a capability (a technology, a licence, a team) faster than it could be built. One motive creates value for the buyer but not for the economy: <b>market power</b>, raising prices because a competitor has gone. That is the motive competition law exists to stop.' },
    { p: `Several common reasons do not create value for the buyer’s shareholders. <b>Diversification</b> smooths the combined company’s earnings, but shareholders can diversify more cheaply by holding both shares themselves; they will not pay a premium for something they can do for nothing. <b>Growth for its own sake</b> makes the company bigger, and managers of bigger companies are paid more and have more status: an <g>agency problem</g>. <b>Earnings per share</b> can rise after a deal by arithmetic alone; the next lesson shows why that is not value. And <b>overconfidence</b>, managers believing they can run the target better than the market expects, leads buyers to pay too much.` },
    { h: 'The most a buyer can pay' },
    { p: 'For the buyer’s shareholders, an acquisition is a project. Its cost is the price paid for the target plus the deal’s costs (advisers’ and financing fees); its benefit is the target’s standalone value plus the synergies’ net present value. The deal’s net present value to the buyer is the difference:' },
    { math: String.raw`\text{NPV}_{\text{buyer}} = \big(V_{\text{target}} + \text{NPV}_{\text{synergies}}\big) - \big(\text{Price} + \text{Costs}\big)` },
    { p: 'Rearranged, the price at which this NPV is zero is the most the buyer can pay: standalone value plus synergies less costs. Every dollar paid above standalone value is a dollar of the synergies handed to the target’s shareholders. The premium is how the synergies are shared, and a buyer that pays a premium larger than the synergies are worth destroys value for its own shareholders, however good the strategic logic sounds.' },
  ],
  theory: [
    { h: 'Valuing Harbour Street’s synergies' },
    { p: `Harbour Street’s case (fictional) has $${S.cost} million a year of cost synergies at full run rate (procurement $${S.costParts.procurement} million, distribution $${S.costParts.distribution} million, head office $${S.costParts.overhead} million) and $${S.revenue} million a year of extra sales at a ${pc(S.margin, 0)}% margin, $${m1(S.revenue * S.margin)} million of profit. Neither arrives at once. The deal is expected to complete on ${DEAL.completes}; cost savings phase in at ${S.phaseIn.cost.map((x) => `${pc(x, 0)}%`).join(', ')} of run rate in 2030, 2031 and 2032, revenue synergies at ${S.phaseIn.revenue.map((x) => `${pc(x, 0)}%`).join(', ')}. Integration costs, the severance, systems and rebranding that getting the savings requires, are $${S.integration[0]} million in 2030 and $${S.integration[1]} million in 2031. Everything is taxed at ${pc(TAX, 0)}% and grows at ${pc(g, 0)}% a year from 2030, and after 2032 the synergies run on as a growing perpetuity.` },
    { p: `Which rate? Cost synergies have about the risk of Morrow & Pike’s own operations, so they are discounted at its WACC, ${pc(wacc, 2)}% (module 1). Revenue synergies depend on whether grocery shoppers buy the coffee, so the case discounts them at ${pc(rr, 0)}%. Using one rate for all synergies, or the buyer’s own WACC because it is the buyer paying, are both common shortcuts; the rate should fit the risk of the cash flows being valued, as F05 argued for any project.` },
    { table: {
      caption: 'Harbour Street’s synergies, $ millions (fictional; pre-tax amounts, then the after-tax total)',
      head: ['Year', 'Cost synergies', 'Revenue synergies (profit)', 'Integration costs', 'After tax'],
      rows: rows.map((r) => [String(2029 + r.t), m1(r.cost), m1(r.revenue), m1(r.integration), m1(r.afterTax)]),
      align: ['l', 'r', 'r', 'r', 'r'],
      note: `From 2033 the after-tax synergies grow at ${pc(g, 0)}% a year for ever.`,
    } },
    { p: `Each stream is valued on its own. Cost synergies: the three years’ after-tax savings plus, at the end of 2032, a Gordon value of the 2033 savings, $${m1(costAT)} million × 1.02<sup>3</sup> ÷ (${pc(wacc, 2)}% − ${pc(g, 0)}%) = $${m1(tvCost)} million, all discounted at the WACC: $${m1(syn.pvCost)} million. Revenue synergies the same way at ${pc(rr, 0)}%: $${m1(syn.pvRevenue)} million. Integration costs after tax: $${m1(syn.pvIntegration)} million. The synergies are worth $${m1(syn.pvCost)} + $${m1(syn.pvRevenue)} − $${m1(syn.pvIntegration)} = $${m1(syn.npv)} million, or $${fx(X.synergyPerShare)} for each of Morrow & Pike’s diluted shares. (A simplification on timing: the synergies are valued at completion, the end of 2029, when the price and the fees are also paid, but the standalone value is the one at 30 June. Treating all of them as falling on one date is the usual shortcut. Bringing the synergies back the half year to 30 June at the WACC would take $${m1(synTimingGap)} million off them and the walk-away price below would fall from $${fx(X.strategicMax)} to $${fx(maxJune)}; rolling the standalone value forward to completion would push the other way. Neither changes the conclusion.)` },
    { p: `Two things stand out. The perpetuity is most of the value: synergies are assumed to last for ever, which is generous, because competitors copy savings and customers’ habits change. And the integration costs are real cash spent early, while the savings come later; a deal whose savings arrive a year late loses value even if they eventually arrive in full.` },
    { h: 'Who gets the synergies' },
    { p: `The premium of $${m1(X.premiumTotal)} million is more than the synergies’ $${m1(syn.npv)} million: the synergies cover ${pc(X.synergyShareOfPremium)}% of it. Measured against Morrow & Pike’s standalone value rather than its undisturbed price, the most Harbour Street can pay is the standalone equity plus the synergies less its $${DEAL.fees} million of fees: $${m1(eqStandalone)} + $${m1(syn.npv)} − $${DEAL.fees} = $${m1(maxEquity)} million. Per share, with Morrow & Pike’s options (they are all in the money at that price, so they add ${fx(optN, 1)} million shares and $${m1(optNK)} million of exercise money): ($${m1(maxEquity)} + $${m1(optNK)}) ÷ (${M.shares} + ${fx(optN, 1)}) = $${fx(X.strategicMax)}. At $${fx(offer)} Harbour Street pays $${fx(X.overpayPerShare)} a share more than it can justify.` },
    { table: {
      caption: 'Who gets what if Harbour Street pays $38.00 in cash, $ millions (fictional)',
      head: ['', 'Value'],
      rows: [
        ['Morrow & Pike’s holders: price paid − standalone equity value', m1(gainMorrow)],
        ['Harbour Street’s holders: standalone value + synergies − fees − price', m1(npvHarbour)],
        ['Total: synergies − fees', m1(combined)],
      ],
      align: ['l', 'r'],
    } },
    { p: `The combination creates $${m1(combined)} million, but Morrow & Pike’s shareholders take $${m1(gainMorrow)} million and Harbour Street’s lose $${m1(-npvHarbour)} million. That is a common shape for a large acquisition, and the market saw it: between the undisturbed date and 30 June, Harbour Street’s shares fell from $${fx(H.undisturbed.price)} to $${fx(H.june30.price)}, ${pc(-harbourDrop)}%, a loss of $${m1(-harbourLoss)} million. (A buyer’s share price can also fall because the bid makes investors think less of the buyer itself, so the market’s verdict is evidence, not a measurement of overpayment.) Morrow & Pike’s shares traded at $${fx(M.june30.price)} on 30 June; the offer was ${pc(arbSpread, 2)}% above that price. That gap, the <g>merger arbitrage spread</g>, is what investors demand for waiting until completion and for the risk that the deal fails and the price falls back.` },
    { h: 'The winner’s curse' },
    { p: `Why would a buyer pay more than the synergies are worth? Partly because bidders estimate synergies with error, and the one that wins an auction is the one with the highest estimate. Suppose five bidders (fictional) estimate a hotel group’s value, truly $${hotelTrue} million, at $${hotelEst.join(', $')} million. Their estimates are right on average ($${hotelMeanEst} million, the true value), but the winner is the bidder at $${hotelWin} million, who need only beat the $${hotelSecond} million bid. Winning at $${hotelSecond + 5} million loses $${hotelLoss} million. This is the <g>winner’s curse</g>: winning is itself evidence that you overestimated. A careful bidder shades its bid below its estimate, more so the more bidders there are and the more uncertain the value, and walks away when the price passes its limit.` },
    { h: 'Who gains: the evidence' },
    { p: 'Researchers measure who gains from acquisitions with event studies: the change in each company’s share price around the announcement, after allowing for the market’s movement. Andrade, Mitchell and Stafford, reviewing US mergers from 1973 to 1998, report that the stock market’s reaction to announcements was positive for the target and buyer combined, and that merged firms’ operating performance improved relative to their industry peers: mergers, on average, created value.' },
    { p: 'The buyers’ side is weaker. Moeller, Schlingemann and Stulz found that acquiring companies’ shareholders lost about 12 cents per dollar spent on acquisitions around announcements from 1998 to 2001, $240 billion in all, against $7 billion (1.6 cents per dollar) across the 1980s. In the 1980s the buyers’ losses were more than offset by the targets’ gains; from 1998 to 2001 they exceeded them by $134 billion. The total was so large because of a small number of announcements by companies with extremely high valuations; without them, the buyers’ shareholders would have gained. The authors also suggest that part of the losses reflects investors revising what they thought the buyers themselves were worth. The practical reading: acquisitions can create value, the seller is the reliable winner, and buyers should treat a premium near or above the synergies as a warning.' },
    { h: 'Strategic and financial buyers' },
    { p: `A strategic buyer is a company in the same or a related business that expects synergies; a financial buyer is an investor, usually a private-equity fund, that buys the business to own it for some years and sell it, and has no business of its own to combine it with. Ironbridge Capital proposed $${fx(LBO.proposal)} a share on ${LBO.date}, a premium of ${pc(lboPrem)}%. The leveraged-buyout lesson shows that at its ${pc(LBO.targetIrr, 0)}% target return Ironbridge can pay at most $${fx(lboMax)}. Harbour Street’s synergies let it pay up to $${fx(X.strategicMax)}. That is the usual pattern: strategic buyers can outbid financial ones because they bring synergies a fund cannot. A financial buyer competes with debt, management incentives and operating discipline, and the next two lessons put numbers on both sides.` },
    { h: 'The deal process' },
    { p: 'A friendly acquisition usually runs through the same stages. The buyer approaches the target’s board; the two sign a confidentiality agreement; the buyer carries out <g>due diligence</g>, examining the target’s contracts, accounts, liabilities and operations; the boards negotiate price and terms, the target’s board usually advised by bankers who give an opinion on whether the price is fair; they sign a merger agreement with conditions (shareholder approval, regulatory clearance, financing) and protections (a break fee if the target accepts another offer); then the conditions are met and the deal completes. A buyer that cannot agree terms with the board can go round it, offering to buy the shares directly from the shareholders: a <g>hostile takeover</g>.' },
    { h: 'Boards, defences and the rules of a bid' },
    { p: 'For a company incorporated in Delaware, as many large US companies are, Delaware’s corporate law sets the board’s role. A merger agreement must be approved by the board of each merging company and, in general, adopted by the holders of a majority of each company’s outstanding shares entitled to vote, though the statute allows some mergers without a vote (for example, by the surviving company’s holders when the merger leaves its charter and their shares unchanged and adds no more than 20% to its common shares, or after a tender offer for a listed company has bought enough shares to approve the merger). When the board decides to sell the company, its duty changes. In <i>Revlon v. MacAndrews & Forbes</i> (Delaware Supreme Court, 1986) the court held that once the break-up of the company was inevitable, the directors’ role changed from defending the company to that of auctioneers charged with getting the best price for the shareholders. Revlon’s board had agreed a buyout with one bidder, Forstmann Little, and given it an option to buy some of Revlon’s assets (a lock-up), a promise not to deal with other bidders (a no-shop clause) and a $25 million cancellation fee; the court upheld the injunction that barred all three.' },
    { p: 'Before a sale is decided, a board may resist an unwanted bid with <g>takeover defences</g>, the best known being the <g>poison pill</g>, a rights plan that lets every shareholder except the hostile bidder buy shares cheaply once the bidder’s stake passes a threshold, making it ruinous to cross. Delaware courts look harder at such defences than at ordinary business decisions: under the earlier <i>Unocal</i> decision (1985), directors must show that they had reasonable grounds for believing that a danger to the company’s policy and effectiveness existed, and that their response was reasonable in relation to the threat posed. Defences can protect shareholders by buying time for a better offer, or entrench managers against a good one; that tension is the agency problem again.' },
    { p: 'A <g>tender offer</g>, an offer made to all shareholders to buy their shares, usually at a premium and subject to conditions, is regulated in the United States by the Securities and Exchange Commission’s tender offer rules. A tender offer must stay open for at least 20 business days, and for at least 10 business days after any change in the price or the percentage sought; it must be open to all holders of the class; and every tendering holder must receive the highest price paid to any other. Finally, competition law: under the Hart–Scott–Rodino Act, the parties to large deals must notify the Federal Trade Commission and the Department of Justice and may not complete until a waiting period has passed, 30 days after a complete filing (15 days for a cash tender offer). If the reviewing agency issues a second request for information, the waiting period is extended until the parties have substantially complied with it and a further 30 days (10 for a cash tender offer) have run; the agency can ask a federal court to block a deal it believes would lessen competition.' },
  ],
  formulas: [
    { id: 'ma-premium', name: 'Takeover premium',
      tex: String.raw`\text{Premium} = \frac{P_{\text{offer}}}{P_{\text{undisturbed}}} - 1`,
      where: [[String.raw`P_{\text{offer}}`, 'Price offered per target share', '$'], [String.raw`P_{\text{undisturbed}}`, 'Target’s share price before news of the bid moved it', '$']],
      assumptions: 'Measured against the undisturbed price, not the price after rumours or the announcement.' },
    { id: 'ma-synergy-npv', name: 'Net present value of synergies',
      tex: String.raw`\text{NPV}_{S} = \sum_{t=1}^{N} \frac{(C_t + R_t - I_t)(1-T)}{(1+r)^t} + \frac{1}{(1+r)^N}\cdot\frac{(C_{N+1} + R_{N+1})(1-T)}{r - g}`,
      where: [[String.raw`C_t`, 'Pre-tax cost synergies in year t (run rate × phase-in share × growth)', '$'], [String.raw`R_t`, 'Pre-tax profit from revenue synergies in year t (extra sales × margin)', '$'], [String.raw`I_t`, 'Pre-tax integration costs in year t', '$'], [String.raw`T`, 'Tax rate', ''], [String.raw`r`, 'Discount rate for the stream (revenue synergies may take a higher one)', ''], [String.raw`g`, 'Growth of synergies after year N', ''], [String.raw`N`, 'Last phase-in year', 'years']],
      assumptions: 'Year-end flows; synergies last for ever after phase-in, growing at g < r.',
      note: 'With a different rate for revenue synergies, value each stream separately and add.' },
    { id: 'ma-max-price', name: 'The most a buyer can pay',
      tex: String.raw`\text{Max price} = V_{\text{target}} + \text{NPV}_{S} - \text{Costs}`,
      where: [[String.raw`V_{\text{target}}`, 'Target’s standalone equity value', '$'], [String.raw`\text{NPV}_{S}`, 'Net present value of the synergies', '$'], [String.raw`\text{Costs}`, 'Buyer’s deal costs (advisory and financing fees)', '$']],
      assumptions: 'Per share: divide by the target’s diluted shares at that price (options by the treasury-stock method).' },
    { id: 'ma-npv-buyer', name: 'Value of a deal to the buyer’s shareholders',
      tex: String.raw`\text{NPV}_{\text{buyer}} = V_{\text{target}} + \text{NPV}_{S} - \text{Price} - \text{Costs} = \text{NPV}_{S} - \text{Costs} - \text{Premium paid over } V_{\text{target}}`,
      where: [[String.raw`\text{Price}`, 'Total paid for the target’s equity', '$'], [String.raw`\text{Premium paid over } V_{\text{target}}`, 'Price − standalone value: the target holders’ gain', '$']],
      assumptions: 'A cash deal; in a share deal the target’s holders also own part of the combined company (next lesson).' },
  ],
  examples: [
    { level: 'simple', title: 'What Harbour Street is offering', fictional: true,
      setup: `Harbour Street offers $${fx(offer)} a share for Morrow & Pike. The undisturbed price was $${fx(undist)}; at $${fx(offer)} Morrow & Pike has ${fx(X.dilutedAtOffer)} million diluted shares; its debt, cash, minorities, pension deficit and associate add $${m1(D.morrow.claims)} million to the equity value to give enterprise value; its FY2028 EBITDA was $${m1(M.fy2028.ebitda)} million and its EPS $${fx(M.fy2028.eps)}. Find the premium, the price for the equity, and the EV/EBITDA and P/E paid.`,
      steps: [
        `Premium: $${fx(offer)} ÷ $${fx(undist)} − 1 = ${pc(X.premium)}%, or $${fx(offer - undist)} a share.`,
        `Equity price: $${fx(offer)} × ${fx(X.dilutedAtOffer)} million = $${m1(X.purchase)} million. The premium in total is $${fx(offer - undist)} × ${fx(X.dilutedAtOffer)} = $${m1(X.premiumTotal)} million.`,
        `Enterprise value paid: $${m1(X.purchase)} + $${m1(D.morrow.claims)} = $${m1(X.evAtOffer)} million; ÷ $${m1(M.fy2028.ebitda)} million = ${fx(X.evEbitdaAtOffer)} times FY2028 EBITDA.`,
        `P/E paid on FY2028 earnings: $${fx(offer)} ÷ $${fx(M.fy2028.eps)} = ${fx(X.peAtOffer, 1)}.`,
      ],
      answer: `A ${pc(X.premium)}% premium; $${m1(X.purchase)} million for the equity; ${fx(X.evEbitdaAtOffer)}× EBITDA and ${fx(X.peAtOffer, 1)}× earnings.`,
      interpretation: `Before the bid the market valued Morrow & Pike at ${fx(D.morrow.market.undisturbed.evEbitda)}× EBITDA. A buyer paying ${fx(X.evEbitdaAtOffer)}× is paying for something the market price did not include, and the rest of the lesson asks whether the synergies are it.` },
    { level: 'challenging', title: 'Valuing the synergies and the most Harbour Street can pay', fictional: true,
      setup: `Value Harbour Street’s synergies (the table in “In depth”): cost synergies at the ${pc(wacc, 2)}% WACC, revenue synergies at ${pc(rr, 0)}%, ${pc(g, 0)}% growth, ${pc(TAX, 0)}% tax. Then find the most Harbour Street can pay per share, given Morrow & Pike’s standalone equity of $${m1(eqStandalone)} million (module 1), $${DEAL.fees} million of fees, ${M.shares} million shares and options on ${M.options.map((o) => `${fx(o.n, 1)} million shares at $${fx(o.strike)}`).join(', ')}.`,
      steps: [
        `Cost synergies after tax: ${rows.map((r) => `$${m1(r.costAfterTax)}`).join(', ')} million in 2030–2032. Terminal value at the end of 2032: $${m1(costAT)} × 1.02<sup>3</sup> ÷ (${pc(wacc, 2)}% − ${pc(g, 0)}%) = $${m1(tvCost)} million, worth $${m1(pvTvCost)} million today. With the three years: $${m1(syn.pvCost)} million.`,
        `Revenue synergies after tax: ${rows.map((r) => `$${m1(r.revenueAfterTax)}`).join(', ')} million; terminal value $${m1(revAT)} × 1.02<sup>3</sup> ÷ (${pc(rr, 0)}% − ${pc(g, 0)}%) = $${m1(tvRev)} million (present value $${m1(pvTvRev)} million). In all, $${m1(syn.pvRevenue)} million.`,
        `Integration costs after tax: $${m1(rows[0].integrationAfterTax)} million and $${m1(rows[1].integrationAfterTax)} million, present value $${m1(syn.pvIntegration)} million. Synergy NPV = $${m1(syn.pvCost)} + $${m1(syn.pvRevenue)} − $${m1(syn.pvIntegration)} = $${m1(syn.npv)} million.`,
        `Most Harbour Street can pay for the equity: $${m1(eqStandalone)} + $${m1(syn.npv)} − $${DEAL.fees} = $${m1(maxEquity)} million.`,
        `Per share: guess that every option is in the money. Then p = (equity + exercise money) ÷ (shares + options) = ($${m1(maxEquity)} + $${m1(optNK)}) ÷ ${fx(M.shares + optN, 1)} = $${fx(X.strategicMax)}. Every strike ($${M.options.map((o) => fx(o.strike)).join(', $')}) is below $${fx(X.strategicMax)}, so the guess holds.`,
      ],
      answer: `Synergies worth $${m1(syn.npv)} million; the most Harbour Street can pay is $${fx(X.strategicMax)} a share, against its $${fx(offer)} offer.`,
      interpretation: `The offer is $${fx(X.overpayPerShare)} a share above the walk-away price. On its own synergy case, Harbour Street’s shareholders lose about $${m1(-npvHarbour)} million at $${fx(offer)}; the deal makes sense for them only if the synergies are larger than the case says.` },
    { level: 'applied', title: 'Harbour Street’s board decides whether to stay at $38', fictional: true,
      setup: `Pell Street Capital, an activist holding ${pc(0.048)}% of Harbour Street (fictional), writes to the board after the offer: “You are overpaying.” The board has the figures above, the market’s reaction and the knowledge that Ironbridge’s ${pc(LBO.targetIrr, 0)}% target lets it pay at most $${fx(lboMax)}. What should it conclude?`,
      steps: [
        `Value to Harbour Street’s holders at $${fx(offer)}: $${m1(eqStandalone)} + $${m1(syn.npv)} − $${DEAL.fees} − $${m1(X.purchase)} = −$${m1(-npvHarbour)} million. The synergies needed just to break even at $${fx(offer)} are $${m1(X.purchase + DEAL.fees - eqStandalone)} million, ${pc((X.purchase + DEAL.fees - eqStandalone) / syn.npv - 1, 0)}% more than the case.`,
        `The market agrees in direction: Harbour Street’s value fell $${m1(-harbourLoss)} million (${pc(-harbourDrop)}%) after the offer, the same order as the $${m1(-npvHarbour)} million the model says.`,
        `The competition: Ironbridge can pay at most $${fx(lboMax)}. Harbour Street could have won at any price above that; it does not need $${fx(offer)}, unless another strategic buyer is in the race.`,
        `The decision rule: stay below $${fx(X.strategicMax)}, the walk-away price; above it, every extra dollar is a transfer from Harbour Street’s holders to Morrow & Pike’s.`,
      ],
      answer: `The activist is right on the case’s numbers: $${fx(offer)} is above Harbour Street’s $${fx(X.strategicMax)} limit. The board should either find more synergies it can defend or renegotiate below the limit, not raise the bid.`,
      interpretation: 'A strategic buyer can outbid a financial buyer because of synergies, but it should not give all of them away, let alone more. The board’s discipline is the walk-away price, set before the auction starts.' },
  ],
  demo: [
    { widget: 'ma-synergies', intro: 'Change the synergies and the offer price. Watch the synergy NPV, the walk-away price and the split of value between the two sets of shareholders. Find the offer at which Harbour Street’s shareholders break even.' },
  ],
  mistakes: [
    { title: 'Counting the target’s standalone value as a gain', html: 'The buyer pays for the target’s existing business; owning it is not a gain unless it is bought below its value. Only synergies (less costs) are new value, and the premium decides who gets them.' },
    { title: 'Measuring the premium from the price after the news', html: `Once a bid is rumoured or announced the target’s price moves towards the offer. Morrow & Pike traded at $${fx(M.june30.price)} on 30 June: measured from that the premium looks like ${pc(arbSpread, 1)}%. Use the undisturbed price, $${fx(undist)}.` },
    { title: 'Forgetting integration costs and phase-in', html: 'Run-rate synergies capitalised from day one overstate value. Savings take years to arrive and cost money to get; both reduce the NPV, and a delay hurts more than it seems because the early years are discounted least.' },
    { title: 'Discounting all synergies at one low rate', html: 'Revenue synergies depend on customers and are riskier than cost savings. A rate that fits their risk, or a probability-weighted estimate, keeps a deal from being justified by the least certain part of its case.' },
    { title: 'Treating diversification as a reason to pay a premium', html: 'Shareholders can diversify on their own by holding both companies’ shares. A smoother combined income is not worth a premium to them.' },
  ],
  application: [
    { p: '<b>A corporate development team.</b> Before Harbour Street approached Morrow & Pike, its corporate development team would have built exactly this model: standalone value, synergies by source with owners named for each saving, integration costs and timing, and a walk-away price agreed by the board before talks began. Writing down the walk-away price early is protection against the winner’s curse and against deal fever, the pressure to win once a team has spent months on a deal.' },
    { p: '<b>The target’s board.</b> Morrow & Pike’s directors, once they decide to sell, must seek the best price for their shareholders. Their bankers compare the offer with standalone value, trading multiples and what other buyers could pay, and give an opinion on whether it is fair. Knowing that Ironbridge could pay about $32 and Harbour Street much more, the board can push for a price near the top of the range.' },
    { p: '<b>An investor in the buyer.</b> Shareholders like Pell Street Capital read the synergy case for what is missing: integration costs, delays, how much of the value is in revenue synergies and the perpetuity. A buyer whose shares fall on an announcement is being told that the market thinks it is paying away more than it gets.' },
    { case: `Harbour Street’s board keeps its offer at $${fx(offer)} but asks its team for a firmer synergy plan, and the activist’s letter turns the question to how the offer is paid for. Paying in cash borrows $${m1(X.accretion.cash.newDebt)} million; paying in shares hands Morrow & Pike’s holders part of Harbour Street. The next lesson compares the two.` },
  ],
  summary: [
    'An acquisition creates value for the buyer’s shareholders only if the target’s standalone value plus the synergies, less costs, exceeds the price paid.',
    `Synergies are valued like a project: phase-in, growth, integration costs, tax and a rate that fits their risk. Harbour Street’s are worth $${m1(syn.npv)} million ($${fx(X.synergyPerShare)} a share).`,
    `The premium shares the synergies. Harbour Street’s ${pc(X.premium)}% premium ($${m1(X.premiumTotal)} million) is more than its synergies; its walk-away price is $${fx(X.strategicMax)}, below its $${fx(offer)} offer.`,
    'Diversification, size and EPS growth are not reasons to pay a premium; overconfidence and the winner’s curse explain why buyers overpay.',
    'Evidence: targets’ shareholders gain; combined value rises on average; buyers’ shareholders gain little or lose, heavily so in 1998–2001.',
    `Strategic buyers can pay more than financial buyers because of synergies; in the case, $${fx(X.strategicMax)} against Ironbridge’s $${fx(lboMax)}.`,
    'Boards selling the company must seek the best price (Revlon); defences must be proportionate (Unocal); tender offers stay open at least 20 business days at one price for all; large deals wait for antitrust review under Hart–Scott–Rodino.',
  ],
  glossary: [
    { term: 'Acquisition', def: 'The purchase of control of one company by another, usually by buying all or most of its shares or its business.' },
    { term: 'Merger', def: 'The combination of two companies into one, in which the shareholders of one or both exchange their shares for shares (or cash) of the combined company.' },
    { term: 'Standalone value', def: 'What a company is worth on its own, run as it is now, without any gains from combining it with a buyer.' },
    { term: 'Takeover premium', def: 'The amount by which the price offered for a target’s shares exceeds their undisturbed price, usually stated as a percentage of it.' },
    { term: 'Synergy', def: 'Extra cash flow that two businesses generate together and could not generate apart: cost savings (cost synergies) or extra sales (revenue synergies).' },
    { term: 'Merger arbitrage spread', def: 'The gap between the offer price and the target’s share price after a deal is announced: the return to buying the target’s shares and waiting for completion, and the market’s charge for the risk that the deal fails.' },
    { term: 'Winner’s curse', def: 'The tendency of the winner of an auction for an asset of uncertain value to have overestimated it, because the highest estimate wins.' },
    { term: 'Due diligence', def: 'A buyer’s investigation of a target’s accounts, contracts, liabilities and operations before committing to a deal.' },
    { term: 'Hostile takeover', def: 'An acquisition pursued against the wishes of the target’s board, usually by an offer made directly to its shareholders.' },
    { term: 'Takeover defences', def: 'Measures a target’s board uses to resist or slow an unwanted bid, such as a poison pill or a staggered board.' },
    { term: 'Poison pill', def: 'A shareholder rights plan that lets every shareholder except a hostile bidder buy shares cheaply once the bidder’s stake passes a threshold, making it very costly to cross without the board’s agreement.' },
    { term: 'Tender offer', def: 'A public offer to a company’s shareholders to buy their shares, usually at a premium and subject to conditions, for a stated period.' },
  ],
  references: [
    { text: 'Andrade, G., Mitchell, M. &amp; Stafford, E. (2001). New evidence and perspectives on mergers. <i>Journal of Economic Perspectives</i>, 15(2), 103–120 (abstract).', url: 'https://www.aeaweb.org/articles?id=10.1257/jep.15.2.103', checked: '2026-12-18' },
    { text: 'Moeller, S. B., Schlingemann, F. P. &amp; Stulz, R. M. (2005). Wealth destruction on a massive scale? A study of acquiring-firm returns in the recent merger wave. <i>Journal of Finance</i>, 60(2), 757–782 (abstract; the figures are also in the abstract of NBER Working Paper 10200, 2003).', url: 'https://econpapers.repec.org/RePEc:bla:jfinan:v:60:y:2005:i:2:p:757-782', checked: '2026-12-18' },
    { text: '<i>Revlon, Inc. v. MacAndrews &amp; Forbes Holdings, Inc.</i>, 506 A.2d 173 (Del. 1986), opinion of the Delaware Supreme Court. Caselaw Access Project, Harvard Law School Library.', url: 'https://static.case.law/a2d/506/html/0173-01.html', checked: '2026-12-18' },
    { text: '<i>Unocal Corp. v. Mesa Petroleum Co.</i>, 493 A.2d 946 (Del. 1985), opinion of the Delaware Supreme Court. Caselaw Access Project, Harvard Law School Library.', url: 'https://static.case.law/a2d/493/html/0946-01.html', checked: '2026-12-18' },
    { text: 'Delaware Code, Title 8 (General Corporation Law), chapter 1, subchapter IX, § 251: merger of domestic corporations (board approval; adoption by a majority of the outstanding stock entitled to vote).', url: 'https://delcode.delaware.gov/title8/c001/sc09/index.html', checked: '2026-12-18' },
    { text: 'US Code of Federal Regulations, 17 CFR § 240.14e-1, Unlawful tender offer practices (20 business days; 10 business days after a change), and § 240.14d-10 (all holders, best price). Legal Information Institute, Cornell Law School.', url: 'https://www.law.cornell.edu/cfr/text/17/240.14e-1', checked: '2026-12-18' },
    { text: 'Federal Trade Commission. <i>Premerger Notification and the Merger Review Process</i> (Hart–Scott–Rodino Act: the 30-day and 15-day waiting periods, second requests).', url: 'https://www.ftc.gov/advice-guidance/competition-guidance/guide-antitrust-laws/mergers/premerger-notification-merger-review-process', checked: '2026-12-18' },
  ],
  checks: [
    // the offer
    { what: 'Offer', value: 38, shown: 38.00 },
    { what: 'Undisturbed price', value: 29, shown: 29.00 },
    { what: 'Premium %', value: (38 / 29 - 1) * 100, shown: 31.0, tol: 0.05 },
    { what: 'Premium per share', value: 38 - 29, shown: 9.00 },
    { what: 'Diluted shares at $38 (treasury stock)', value: 40 + (1.2 * (38 - 18) + 0.9 * (38 - 26) + 0.7 * (38 - 34)) / 38, shown: 40.99 },
    { what: 'Equity purchase $m', value: 38 * 40 + 1.2 * 20 + 0.9 * 12 + 0.7 * 4, shown: 1557.6, tol: 0.05 },
    { what: 'Premium total $m', value: 9 * (40 + (24 + 10.8 + 2.8) / 38), shown: 368.9, tol: 0.05 },
    { what: 'Claims EV − equity $m', value: 160 - 36 + 16 + 12 * 0.75 - 20, shown: 129.0, tol: 0.05 },
    { what: 'EV at offer $m', value: 1557.6 + 129, shown: 1686.6, tol: 0.05 },
    { what: 'FY2028 EBITDA', value: 99.3 + 27.9, shown: 127.2, tol: 0.05 },
    { what: 'EV/EBITDA paid', value: 1686.6 / 127.2, shown: 13.26 },
    { what: 'FY2028 EPS', value: (99.3 - 9) * 0.75 / 40, shown: 1.69 },
    { what: 'P/E paid', value: 38 / ((99.3 - 9) * 0.75 / 40), shown: 22.4, tol: 0.05 },
    { what: 'Undisturbed EV/EBITDA', value: (29 * D.morrow.market.undisturbed.diluted + 129) / 127.2, shown: 10.26 },
    { what: 'Standalone value per share (module 1)', value: (eqStandalone + 1.2 * 18 + 0.9 * 26) / 42.1, shown: 29.43 },
    { what: 'Standalone equity $m', value: D.morrow.ev - 129, shown: 1193.9, tol: 0.05 },
    // synergies
    { what: 'Cost synergies run rate', value: 8 + 6 + 4, shown: 18 },
    { what: 'Procurement', value: S.costParts.procurement, shown: 8 },
    { what: 'Distribution', value: S.costParts.distribution, shown: 6 },
    { what: 'Overhead', value: S.costParts.overhead, shown: 4 },
    { what: 'Revenue synergies', value: S.revenue, shown: 50 },
    { what: 'Margin %', value: S.margin * 100, shown: 25 },
    { what: 'Revenue synergy profit', value: 50 * 0.25, shown: 12.5, tol: 0.05 },
    { what: 'Integration 2030', value: S.integration[0], shown: 30 },
    { what: 'Integration 2031', value: S.integration[1], shown: 15 },
    { what: 'Tax %', value: TAX * 100, shown: 25 },
    { what: 'Growth %', value: g * 100, shown: 2 },
    { what: 'WACC %', value: (CC.ke * (1 - CC.dv) + CC.kd * 0.75 * CC.dv) * 100, shown: 9.11 },
    { what: 'Revenue rate %', value: rr * 100, shown: 11 },
    { what: 'Fees', value: DEAL.fees, shown: 25 },
    { what: 'Cost 2030', value: 18 * 0.4, shown: 7.2, tol: 0.05 },
    { what: 'Cost 2031', value: 18 * 0.8 * 1.02, shown: 14.7, tol: 0.05 },
    { what: 'Cost 2032', value: 18 * 1.02 ** 2, shown: 18.7, tol: 0.05 },
    { what: 'Revenue 2030', value: 0, shown: 0.0 },
    { what: 'Revenue 2031', value: 12.5 * 0.5 * 1.02, shown: 6.4, tol: 0.05 },
    { what: 'Revenue 2032', value: 12.5 * 1.02 ** 2, shown: 13.0, tol: 0.05 },
    { what: 'Integration 2032', value: 0, shown: 0.0 },
    { what: 'After tax 2030', value: (7.2 - 30) * 0.75, shown: -17.1, tol: 0.05 },
    { what: 'After tax 2031', value: (18 * 0.8 * 1.02 + 6.375 - 15) * 0.75, shown: 4.5, tol: 0.05 },
    { what: 'After tax 2032', value: (18 + 12.5) * 1.02 ** 2 * 0.75, shown: 23.8, tol: 0.05 },
    { what: 'Cost after tax run rate', value: 18 * 0.75, shown: 13.5, tol: 0.05 },
    { what: 'Cost after tax 2030', value: 7.2 * 0.75, shown: 5.4, tol: 0.05 },
    { what: 'Cost after tax 2031', value: 14.688 * 0.75, shown: 11.0, tol: 0.05 },
    { what: 'Cost after tax 2032', value: 18 * 1.0404 * 0.75, shown: 14.0, tol: 0.05 },
    { what: 'TV cost', value: 13.5 * 1.02 ** 3 / (wacc - 0.02), shown: 201.4, tol: 0.05 },
    { what: 'PV TV cost', value: 13.5 * 1.02 ** 3 / (wacc - 0.02) / (1 + wacc) ** 3, shown: 155.0, tol: 0.05 },
    { what: 'PV cost synergies', value: [5.4, 14.688 * 0.75, 18.7272 * 0.75].reduce((s, c, i) => s + c / (1 + wacc) ** (i + 1), 0) + 13.5 * 1.02 ** 3 / (wacc - 0.02) / (1 + wacc) ** 3, shown: 180.0, tol: 0.05 },
    { what: 'Revenue after tax run rate', value: 12.5 * 0.75, shown: 9.4, tol: 0.05 },
    { what: 'Revenue after tax 2030', value: 0, shown: 0.0 },
    { what: 'Revenue after tax 2031', value: 6.375 * 0.75, shown: 4.8, tol: 0.05 },
    { what: 'Revenue after tax 2032', value: 13.005 * 0.75, shown: 9.8, tol: 0.05 },
    { what: 'TV revenue', value: 9.375 * 1.02 ** 3 / 0.09, shown: 110.5, tol: 0.06 },
    { what: 'PV TV revenue', value: 9.375 * 1.02 ** 3 / 0.09 / 1.11 ** 3, shown: 80.8, tol: 0.05 },
    { what: 'PV revenue synergies', value: 4.78125 / 1.11 ** 2 + 9.75375 / 1.11 ** 3 + 9.375 * 1.02 ** 3 / 0.09 / 1.11 ** 3, shown: 91.8, tol: 0.05 },
    { what: 'Integration after tax 2030', value: 30 * 0.75, shown: 22.5, tol: 0.05 },
    { what: 'Integration after tax 2031', value: 15 * 0.75, shown: 11.3, tol: 0.06 },
    { what: 'PV integration', value: 22.5 / (1 + wacc) + 11.25 / (1 + wacc) ** 2, shown: 30.1, tol: 0.05 },
    { what: 'Synergy NPV', value: syn.pvCost + syn.pvRevenue - syn.pvIntegration, shown: 241.8, tol: 0.05 },
    { what: 'Synergy per share', value: 241.8056 / 40.98947, shown: 5.90 },
    { what: 'Share of premium', value: 241.8056 / 368.9053 * 100, shown: 65.5, tol: 0.05 },
    { what: 'Max equity $m', value: 1193.911 + 241.806 - 25, shown: 1410.7, tol: 0.05 },
    { what: 'Options total (m)', value: 1.2 + 0.9 + 0.7, shown: 2.8, tol: 0.05 },
    { what: 'Exercise money $m', value: 1.2 * 18 + 0.9 * 26 + 0.7 * 34, shown: 68.8, tol: 0.05 },
    { what: 'Shares + options', value: 40 + 2.8, shown: 42.8, tol: 0.05 },
    { what: 'Max price per share', value: (1193.911 + 241.806 - 25 + 68.8) / 42.8, shown: 34.57 },
    { what: 'Overpay per share', value: 38 - (1193.911 + 241.806 - 25 + 68.8) / 42.8, shown: 3.43 },
    // who gets what
    { what: 'Morrow holders gain', value: 1557.6 - 1193.911, shown: 363.7, tol: 0.05 },
    { what: 'Harbour holders NPV', value: 1193.911 + 241.806 - 25 - 1557.6, shown: -146.9, tol: 0.05 },
    { what: 'Harbour loss shown positive', value: -(1193.911 + 241.806 - 25 - 1557.6), shown: 146.9, tol: 0.05 },
    { what: 'Combined', value: 241.806 - 25, shown: 216.8, tol: 0.05 },
    // timing: synergies brought back from 31 December to 30 June
    { what: 'Synergy timing gap $m', value: 241.8056 * (1 - 1 / Math.sqrt(1 + CC.wacc)), shown: 10.3, tol: 0.05 },
    { what: 'Walk-away price with synergies at 30 June', value: (1193.911 + 241.8056 / Math.sqrt(1 + CC.wacc) - 25 + 68.8) / 42.8, shown: 34.33 },
    // §251(f)
    { what: 'DGCL 251(f) share limit %', value: 20, shown: 20 },
    { what: 'Revlon cancellation fee $m', value: 25, shown: 25 },
    { what: 'HSR second-request tender days', value: 10, shown: 10 },
    { what: 'Harbour undisturbed price', value: H.undisturbed.price, shown: 20.40 },
    { what: 'Harbour 30 June price', value: H.june30.price, shown: 19.50 },
    { what: 'Harbour drop %', value: (1 - 19.5 / 20.4) * 100, shown: 4.4, tol: 0.05 },
    { what: 'Harbour loss $m', value: (20.4 - 19.5) * 120, shown: 108.0, tol: 0.05 },
    { what: 'Morrow 30 June', value: M.june30.price, shown: 36.90 },
    { what: 'Arb spread %', value: (38 / 36.9 - 1) * 100, shown: 2.98 },
    { what: 'Arb spread % 1dp', value: (38 / 36.9 - 1) * 100, shown: 3.0, tol: 0.05 },
    // winner's curse
    { what: 'Hotel true value', value: 500, shown: 500 },
    { what: 'Hotel estimate 1', value: 500 - 80, shown: 420 },
    { what: 'Hotel estimate 2', value: 500 - 30, shown: 470 },
    { what: 'Hotel mean estimate', value: (420 + 470 + 500 + 540 + 570) / 5, shown: 500 },
    { what: 'Hotel winner estimate', value: 570, shown: 570 },
    { what: 'Hotel second bid', value: 540, shown: 540 },
    { what: 'Hotel winning price', value: 540 + 5, shown: 545 },
    { what: 'Hotel loss', value: 545 - 500, shown: 45 },
    // evidence (sourced)
    { what: 'MSS cents per dollar', value: 12, shown: 12 },
    { what: 'MSS loss $bn', value: 240, shown: 240 },
    { what: 'MSS 1980s $bn', value: 7, shown: 7 },
    { what: 'MSS 1980s cents', value: 1.6, shown: 1.6 },
    { what: 'MSS excess $bn', value: 134, shown: 134 },
    // Ironbridge
    { what: 'Ironbridge proposal', value: LBO.proposal, shown: 32.00 },
    { what: 'Ironbridge premium %', value: (32 / 29 - 1) * 100, shown: 10.3, tol: 0.05 },
    { what: 'Ironbridge target %', value: LBO.targetIrr * 100, shown: 20 },
    { what: 'Ironbridge max', value: lboMax, shown: 32.08 },
    // applied example
    { what: 'Activist stake %', value: 4.8, shown: 4.8 },
    { what: 'Break-even synergies at $38 $m', value: 1557.6 + 25 - 1193.911, shown: 388.7, tol: 0.05 },
    { what: 'Break-even synergies vs case %', value: ((1557.6 + 25 - 1193.911) / 241.806 - 1) * 100, shown: 61, tol: 0.5 },
    { what: 'Cash deal new debt $m', value: 1557.6 + 25, shown: 1582.6, tol: 0.05 },
    // rules (sourced)
    { what: 'Tender minimum business days', value: 20, shown: 20 },
    { what: 'Tender after change', value: 10, shown: 10 },
    { what: 'HSR waiting days', value: 30, shown: 30 },
    { what: 'HSR cash tender days', value: 15, shown: 15 },
    { what: 'Revlon year', value: 1986, shown: 1986 },
    { what: 'Unocal year', value: 1985, shown: 1985 },
    { what: 'AMS sample start', value: 1973, shown: 1973 },
    { what: 'AMS sample end', value: 1998, shown: 1998 },
    { what: 'Basic shares', value: M.shares, shown: 40 },
    { what: 'Phase-in cost 2030 %', value: S.phaseIn.cost[0] * 100, shown: 40 },
    { what: 'Phase-in cost 2031 %', value: S.phaseIn.cost[1] * 100, shown: 80 },
    { what: 'Phase-in revenue 2031 %', value: S.phaseIn.revenue[1] * 100, shown: 50 },
    { what: 'Summary walk-away', value: 34.57, shown: 34.57 },
  ],
};
