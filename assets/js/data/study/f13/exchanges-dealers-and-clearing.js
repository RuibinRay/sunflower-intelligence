// exchanges-dealers-and-clearing.js — F13 · Exchanges, dealers and clearing. Content only; exercises are in
// exchanges-dealers-and-clearing.ex.js. Figures from case.js: HARBOURLINE31 (the order book of 5 May 2031, the orders,
// the later midpoint), CLEARING (four members’ payments, the default waterfall) and DERIVED.book, computed with
// core/institutions.js. The orders are what-ifs sent to that book. No new case facts. Two small illustrations live only
// here and are labelled invented: a broker paid for order flow (PF) and an order sent in three parts (SPLIT).
// Real-world facts: source dossier EC-1 to EC-7, opened 22 December 2026, each dated in the sentence that uses it.
import { HARBOURLINE31 as H, CLEARING as CL, DERIVED as D } from './case.js?v=51';
import * as N from '../../../core/institutions.js?v=51';

const f0 = (x) => Math.round(x).toLocaleString('en-US');
const f2 = (x) => x.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const f4 = (x) => x.toFixed(4);
const ct = (x, d = 2) => (x * 100).toFixed(d);                                       // dollars to cents
const pc = (x, d = 1) => `${(x * 100).toFixed(d)}`;
const sg = (x) => (x < 0 ? `−${f0(-x)}` : x > 0 ? `+${f0(x)}` : '0');

const B = D.book, { asks, bids } = H.book, BIG = H.orders.large, SMALL = H.orders.small, L = B.large, P = B.parts;
const bought = (l) => L.fills.find((x) => x.price === l.price)?.size ?? 0;
const at = (fills) => fills.map((x) => `${f0(x.size)} × $${f2(x.price)}`).join(' + ');
const paid = (fills) => fills.reduce((s, x) => s + x.price * x.size, 0);
const depth = { ask: asks.reduce((s, l) => s + l.size, 0), bid: bids.reduce((s, l) => s + l.size, 0) };
const limitMid = (B.limit.left[0].price + H.orders.limit) / 2;

// ---- netting: what each member pays and is due
const NM = CL.members, O = CL.owed, NT = B.netting;
const pays = NM.map((_, i) => O[i].reduce((s, x) => s + x, 0)), due = NM.map((_, i) => O.reduce((s, r) => s + r[i], 0));
const pairs = NM.flatMap((a, i) => NM.slice(i + 1).map((b, k) => ({ a, b, gap: Math.abs(O[i][i + 1 + k] - O[i + 1 + k][i]) })));
const W = B.waterfall.rows;

// ---- invented illustrations
const PF = { size: SMALL, price: 58.255, perShare: 0.002 };                            // a fill half a cent inside the ask; paid to the broker
const pfCost = PF.size * (PF.price - B.mid), pfSaved = PF.size * (asks[0].price - PF.price), pfPaid = PF.size * PF.perShare;
const SPLIT = { parts: 3, drift: 0.02 };                                              // the book refills, 2 cents higher each time
const part = N.walkBook({ levels: asks, size: BIG / SPLIT.parts, mid: B.mid });
const splitCosts = [0, 1, 2].map((k) => (part.average + k * SPLIT.drift - B.mid) * part.filled), splitTotal = splitCosts.reduce((s, x) => s + x, 0);

// ---- the figure: the book as bars, sizes to scale (0.1 px a share)
const figure = (() => {
  const px = 0.1, h = 20, rows = [...[...asks].reverse().map((l, i) => ({ ...l, side: 'ask', y: 34 + i * 27 })), ...bids.map((l, i) => ({ ...l, side: 'bid', y: 172 + i * 27 }))];
  const bar = (r) => {
    const w = r.size * px, took = r.side === 'ask' ? bought(r) * px : 0, mid = r.y + h / 2 + 4;
    const x = r.side === 'ask' ? 320 : 240 - w;
    return `<rect x="${x}" y="${r.y}" width="${w}" height="${h}" fill="var(${r.side === 'ask' ? '--series-2' : '--series-1'})" fill-opacity="0.28" stroke="var(--rule-strong)"/>`
      + (took ? `<rect x="320" y="${r.y}" width="${took}" height="${h}" fill="var(--series-2)"/>` : '')
      + `<text x="280" y="${mid}" text-anchor="middle" fill="var(--ink)">$${f2(r.price)}</text>`
      + (r.side === 'ask' ? `<text x="${x + w + 8}" y="${mid}" fill="var(--ink)">${f0(r.size)}${took ? ` (${f0(bought(r))} bought)` : ''}</text>` : `<text x="${x - 8}" y="${mid}" text-anchor="end" fill="var(--ink)">${f0(r.size)}</text>`);
  };
  return `<svg viewBox="0 0 560 290" xmlns="http://www.w3.org/2000/svg" font-family="inherit" font-size="12"><g fill="var(--ink-3)"><text x="240" y="20" text-anchor="end">Shares wanted (bids)</text><text x="280" y="20" text-anchor="middle">Price</text><text x="320" y="20">Shares offered (asks)</text></g><line x1="40" y1="155" x2="540" y2="155" stroke="var(--ink-3)" stroke-dasharray="4 4"/><text x="40" y="149" fill="var(--ink-3)">Midpoint $${f2(B.mid)}</text>${rows.map(bar).join('')}</svg>`;
})();

export default {
  slug: 'exchanges-dealers-and-clearing',
  title: 'Exchanges, dealers and clearing',
  blurb: 'Follow a share purchase from the button to ownership. Fill an order from the order book, measure what it really cost, see who is paid along the way, and learn how clearing, netting and settlement turn millions of promises into a few payments, and what happens when someone cannot pay.',
  status: 'reviewed',
  objectives: [
    'Read an order book and calculate the average price of a market or limit order that uses several price levels.',
    'Measure the cost of a trade with the effective spread, and separate price impact from the realised spread.',
    'Explain what the bid-ask spread pays for, and compare the arguments for and against payment for order flow.',
    'Distinguish clearing, netting and settlement, and calculate bilateral and multilateral net payments.',
    'Trace a member’s default through a central counterparty’s waterfall, and explain why a central counterparty both reduces and concentrates risk.',
  ],
  prerequisites: [
    { lesson: 'f00/market-participants', why: 'Brokers, dealers, market makers and the bid-ask spread were introduced there.' },
    { lesson: 'f00/financial-markets', why: 'You need the difference between an exchange and an over-the-counter market.' },
  ],
  case: 'lantern',

  concept: [
    { case: `Harbourline Roasters, the listed company that sells beans to cafés like Ana Lim’s Lantern, has ${H.shares} million shares. At the close on Monday 5 May 2031 its shares are quoted at $${f2(bids[0].price)} bid and $${f2(asks[0].price)} ask, a gap of ${ct(B.quoted, 0)} cents a share. Suppose a small pension fund had pressed “buy” for ${f0(BIG)} shares against that quote. It might expect the ${ct(B.quoted, 0)}-cent spread to be its cost of trading. Measured in the same way, it would have paid ${ct(P.effective)} cents a share, more than twice as much, and under a settlement timetable like that of 2026 it would not have owned the shares until the next day. (Harbourline, the fund and every price here are fictional.)` },
    { p: 'This lesson follows that order. First it meets the shares on offer, at prices that get worse as it grows. Then someone is paid: a <g>market maker</g>, perhaps a <g>broker</g>. Then, out of sight, a clearing house steps between buyer and seller, millions of trades are boiled down to a few payments, and a day later the shares and the money change hands.' },
    { h: 'The order book' },
    { p: `The <g>bid</g> and <g>ask</g> you see quoted are only the top of a longer list. An <g>order book</g> is an exchange’s record of all the waiting orders for a security: at each price, how many shares people are willing to buy or sell. Most of the waiting orders are <g>limit orders</g>, instructions to trade at a stated price or better, and many come from market makers such as Oystercatcher Markets (fictional). A <g>market order</g>, an instruction to trade now at whatever price is available, does not wait: it takes the best-priced orders first and, among orders at the same price, on many exchanges, the ones that arrived first.` },
    { figure: { svg: figure,
      caption: `Harbourline’s order book at the close on 5 May 2031 (fictional). Solid bars show the shares a market order for ${f0(BIG)} would take.`,
      alt: `A chart of an order book with prices down the middle. On the right are shares offered for sale: ${asks.map((l) => `${f0(l.size)} at $${f2(l.price)}`).join(', ')}. On the left are shares wanted: ${bids.map((l) => `${f0(l.size)} at $${f2(l.price)}`).join(', ')}. A dashed line marks the midpoint, $${f2(B.mid)}. Solid shading shows an order for ${f0(BIG)} shares taking ${L.fills.map((x) => `${f0(x.size)} at $${f2(x.price)}`).join(', ')}.` } },
    { p: `<g>Market depth</g> is how many shares are waiting at each price. Only ${f0(asks[0].size)} shares are offered at the best ask, $${f2(asks[0].price)}. The best ask is a promise about those ${f0(asks[0].size)} and no others. An order for ${f0(BIG)} takes them, then all ${f0(asks[1].size)} at $${f2(asks[1].price)}, then ${f0(L.fills[2].size)} of the ${f0(asks[2].size)} at $${f2(asks[2].price)}. Traders call this walking the book.` },
    { p: `The average price is the total paid divided by the shares: (${at(L.fills)}) ÷ ${f0(BIG)} = $${f4(L.average)}. To judge it you need a benchmark, and the usual one is the midpoint between the best bid and the best ask when the order arrives, here $${f2(B.mid)}. The fund paid ${ct(L.average - B.mid)} cents a share more than the midpoint, $${f2(L.cost)} in all.` },
    { callout: 'key', title: 'The quote is a price for a size', html: `“$${f2(asks[0].price)}” means “$${f2(asks[0].price)} for up to ${f0(asks[0].size)} shares”. For a larger order, the price you will pay is written further down the book.` },
  ],

  theory: [
    { h: 'Measuring the cost: the effective spread' },
    { p: `A <g>bid-ask spread</g> is the cost, for each share, of a round trip: buying and then selling at once. One purchase or one sale crosses half of it. To compare a single trade with a quoted spread, measure how far its price was from the midpoint and double it. That is the <g>effective spread</g>. The fund’s was 2 × ($${f4(L.average)} − $${f2(B.mid)}) = ${ct(P.effective)} cents a share, against a quoted ${ct(B.quoted, 0)}. What it actually paid above the midpoint, one way, was half of that. A purchase of ${f0(SMALL)} shares would have been filled entirely at $${f2(asks[0].price)}, and its effective spread would have been exactly the quoted ${ct(B.small.effectiveSpread, 0)} cents.` },
    { p: `For a sale, turn the subtraction round: midpoint minus price. Selling ${f0(BIG)} shares into the same book averages $${f4(B.sell.average)}, an effective spread of ${ct(B.sell.effectiveSpread, 1)} cents. The two sides differ because the depth on them differs. The measure can also be smaller than the quoted spread, when a trade is filled inside the quote.` },
    { h: 'What the spread pays for' },
    { p: 'Someone who always stands ready to trade has three costs to recover.' },
    { list: [
      '<b>Running costs.</b> Systems, staff, exchange fees and clearing cost money on every trade.',
      '<b>Inventory risk.</b> A market maker that has just bought holds shares it did not particularly want. If the price falls before it can sell, it bears the loss. The more a price jumps about, and the longer it takes to find a buyer, the wider the spread must be.',
      '<b>Better-informed traders.</b> Some of the people who trade with the market maker know something it doesn’t. They buy just before good news and sell just before bad. It cannot tell who they are, so it charges everyone a little more to cover what it loses to them: the same hidden-information problem that insurers face in “Insurance and pooling risk”.',
    ] },
    { p: `The third cost can be seen in what happens after a trade. Suppose that five minutes after the fund’s purchase the midpoint stands at $${f2(H.midLater)}, ${ct(H.midLater - B.mid, 0)} cents higher. <g>Price impact</g> is how far the midpoint moves in the direction of the trade, doubled to put it on the same footing as the spread: ${ct(P.impact)} cents. The sellers sold at $${f4(L.average)} something that is now worth $${f2(H.midLater)}. What is left for them, the <g>realised spread</g>, is 2 × ($${f4(L.average)} − $${f2(H.midLater)}) = ${ct(P.realised)} cents, out of which they still have to pay their running costs.` },
    { math: String.raw`\underbrace{${ct(P.effective)}}_{\text{effective spread}} = \underbrace{${ct(P.impact)}}_{\text{price impact}} + \underbrace{${ct(P.realised)}}_{\text{realised spread}} \quad \text{(cents a share)}` },
    { p: 'One trade proves little: the midpoint might have risen anyway. Averaged over thousands of trades, the split is informative. A large price impact says that the people sending market orders tend to know something, or that their orders push the price; a large realised spread says that the firms on the other side are keeping more of the cost.' },
    { h: 'Market order or limit order?' },
    { p: `The fund could instead have sent a limit order for ${f0(BIG)} shares at $${f2(H.orders.limit)}. It would have bought ${f0(asks[0].size)} at $${f2(asks[0].price)} and ${f0(asks[1].size)} at $${f2(asks[1].price)}, an average of $${f2(B.limit.average)}00, and stopped. The other ${f0(B.limit.unfilled)} would wait in the book as the new best bid. A market order is certain to trade while anyone is offering, and uncertain in price; a limit order never trades at a price worse than its limit, but may not trade at all. The waiting ${f0(B.limit.unfilled)} may never be filled, and they are most likely to be filled when the price is falling, which is when the fund would least want them.`.replace(`$${f2(B.limit.average)}00`, `$${f4(B.limit.average)}`) },
    { h: 'Where orders go, and who pays whom' },
    { p: 'Not every order reaches an exchange. In the US many orders from individual investors are sent by their broker to a wholesaler, a market maker that trades with them directly, away from the exchanges. The SEC said in December 2022 that brokers routed more than 90% of individual investors’ marketable orders to a small group of such firms. Some wholesalers pay the broker for sending the orders: <g>payment for order flow</g>. Whether that is good for investors is disputed.' },
    { list: [
      '<b>The case for it.</b> Individual investors’ orders are small and rarely carry private information, so they are cheap to serve. A wholesaler can fill them at prices slightly better than the quote and still profit, and its payments help brokers to charge no commission. On this view the arrangement passes a real saving on to small investors.',
      '<b>The case against it.</b> The payment goes to the broker, not the customer, and gives the broker a reason to prefer the wholesaler that pays more over the one that fills better. The SEC estimated in December 2022 that individual investors lost about $1.5 billion a year because their orders were not exposed to more competition. That was the agency’s own estimate, made in support of a proposal that it withdrew in June 2025 without adopting it. Critics add that orders filled privately do not add to the prices everyone else sees.',
    ] },
    { p: `Both sides can agree on the test: what the customer ends up paying. Invent some figures. A broker charges no commission on a purchase of ${f0(PF.size)} Harbourline shares, a wholesaler fills it at $${PF.price.toFixed(3)}, and pays the broker ${ct(PF.perShare, 1)} of a cent a share. The customer has done $${f2(pfSaved)} better than the quoted ask and paid no commission. The trade still cost $${f2(pfCost)} against the midpoint, and the broker received $${f2(pfPaid)} that the customer may not have noticed. Whether a rival would have done better is the question to ask.` },
    { p: 'In the US a broker must use reasonable diligence to find the best market for a customer’s order, a duty set out in FINRA Rule 5310. As FINRA restated in July 2026, payment for order flow may not interfere with that duty. It is a duty of diligence, not a promise of the best price on every trade.' },
    { callout: 'note', title: 'A rule on its way out (as of 22 December 2026)', html: 'Many textbooks say that US markets may not trade through a better price displayed elsewhere. That was the order protection rule, Rule 611 of Regulation NMS, adopted in 2005. The SEC rescinded it on 18 December 2026, with effect 180 days after publication in the Federal Register, so for now it still applies. The SEC’s case is that automated, linked markets no longer need it and that it added complexity; the case for the rule was that it protected displayed orders from being passed over. Brokers’ duty to seek the best execution remains. Harbourline’s 2031 story assumes nothing about the rule.' },
    { h: 'After the trade: clearing' },
    { p: 'At the moment of the trade, nothing has changed hands. Two parties have made promises: one to pay, one to deliver. <b>Clearing</b> is everything done to those promises between the trade and the exchange of shares for money: confirming the details, working out who owes what, and making sure the promises will be kept.' },
    { p: 'In share markets the main protection is a <g>central counterparty</g>, a kind of <g>clearing house</g>. By <g>novation</g> it replaces the single contract between buyer and seller with two: it buys from the seller and sells to the buyer. Neither now depends on the other. If the seller’s firm fails that night, the buyer still has a contract with the central counterparty. For US shares that role is played by the National Securities Clearing Corporation (NSCC), part of the Depository Trust and Clearing Corporation (DTCC).' },
    { p: `Because everyone now faces the same counterparty, promises can be offset. This is <g>netting</g>. If A owes B $90 million and B owes A $70 million, only $20 million needs to move: bilateral netting, pair by pair. With a central counterparty in the middle, everything A owes to anyone can be set against everything anyone owes A: multilateral netting. In the applied example below, four firms’ payments of $${f0(NT.gross)} million shrink to $${f0(NT.bilateral)} million pair by pair and $${f0(NT.multilateral)} million through a central counterparty. DTCC’s guide puts the average reduction in payment obligations from multilateral netting at 98%, as of the last quarter of 2025.` },
    { p: 'Netting shrinks more than the payments. If a member fails, only its net position has to be replaced, not every trade it made, so there is less to lose. Less is not nothing: until settlement, the price of what remains can still move.' },
    { h: 'After clearing: settlement' },
    { p: '<g>Settlement</g> is the exchange itself: the shares are credited to the buyer’s side, usually to its broker’s account at a central depository, and the money goes to the seller’s. Only then is the trade finished. Since 28 May 2024 most US share trades have settled one business day after the trade, called T+1; before that it was two days, and until 2017 three. A trade on a Monday settles on Tuesday, and one on a Friday settles on Monday, unless a holiday intervenes.' },
    { table: {
      caption: 'Three words that are often confused',
      head: ['', 'What it does', 'What it does not do'],
      align: ['l', 'l', 'l'],
      rows: [
        ['Clearing', 'Confirms the trade, puts the central counterparty between the two sides and works out what each owes', 'Move any shares or money for the trade itself'],
        ['Netting', 'A step within clearing: offsets what members owe against what they are due, leaving one figure each', 'Change who ends up owning what, or remove the risk that a member fails'],
        ['Settlement', 'Delivers the shares and pays the money, completing the trade', 'Happen at the moment of the trade'],
      ],
    } },
    { p: 'A shorter cycle leaves fewer unfinished trades at any moment, so less can go wrong between promise and payment and less collateral is needed. It also leaves less time to correct a mistake, find shares that have been lent out, or change currency when the buyer is abroad. Settling instantly would remove the wait altogether, but every trade would have to be paid for in full on the spot, and most of the benefit of netting would go with it.' },
    { h: 'When a member fails' },
    { p: `A central counterparty has promised to complete the trades of a member that cannot. It must buy or sell the missing shares at whatever the price now is, and may lose money doing so. Its defences are used in an order fixed in advance, a waterfall. A typical one runs: first the failed member’s own margin (collateral posted against its unsettled trades), then that member’s contribution to the <g>default fund</g>, a pool that all members pay into, then a slice of the central counterparty’s own money, and only then the other members’ contributions. Details differ. At NSCC, for example, a member’s deposit in a single Clearing Fund does the work of the first two layers. The order matters. The firm that caused the loss pays first, and the central counterparty has something of its own at stake before it reaches for anyone else’s money.` },
    { p: 'So a central counterparty both reduces and concentrates risk. It removes the web of exposures in which one failure could topple the next, a danger that “Bubbles and financial crises” studies. In exchange, everyone depends on one institution. If its margin is set too low, or if it asks every member for more collateral at the worst moment, it becomes a source of trouble itself, which is why such institutions are closely supervised.' },
    { h: 'When depth vanishes: 6 May 2010' },
    { p: 'Depth can disappear. On 6 May 2010, an already nervous day, a large investor began a computer program at 2:32 pm to sell 75,000 stock-index futures contracts worth about $4.1 billion. Buyers had already thinned out, and automated traders passed the contracts among themselves. The report by the US regulators’ staff found that over 98% of shares traded between 2:40 and 3:00 pm still changed hands within 10% of their 2:40 price, but more than 20,000 trades took place at prices 60% or more away from it, some at a penny and some at $100,000. Those trades were cancelled. The report describes several causes interacting, not one culprit. For anyone using a market order the lesson is plain: it says “any price”, and occasionally the market takes it literally.' },
  ],

  formulas: [
    { id: 'ec-average', name: 'Average price of an order that walks the book',
      tex: String.raw`\bar{P} = \frac{\sum_i q_i\,p_i}{\sum_i q_i}`,
      where: [[String.raw`\bar{P}`, 'Average price a share', '$'], [String.raw`p_i`, 'Price at level i of the book', '$'], [String.raw`q_i`, 'Shares traded at that level', 'shares']],
      assumptions: 'Best price first, and only the shares actually filled.' },
    { id: 'ec-effective', name: 'Effective spread',
      tex: String.raw`\text{Effective spread} = 2\,d\,(\bar{P} - M), \qquad \text{Cost against the midpoint} = d\,(\bar{P} - M)\,Q`,
      where: [[String.raw`\bar{P}`, 'Average price of the trade', '$ a share'], [String.raw`M`, 'Midpoint of the best bid and ask when the order arrives', '$ a share'], [String.raw`d`, '+1 for a purchase, −1 for a sale', ''], [String.raw`Q`, 'Shares traded', 'shares']],
      note: 'The effective spread is per share and round trip; the cost is in dollars, one way, for the whole order. Doubling puts a one-way trade on the same footing as the quoted spread, which is a round trip. Add any commission to get the whole cost.' },
    { id: 'ec-split', name: 'Splitting the effective spread',
      tex: String.raw`\underbrace{2d(\bar{P} - M)}_{\text{effective}} = \underbrace{2d(M' - M)}_{\text{price impact}} + \underbrace{2d(\bar{P} - M')}_{\text{realised}}`,
      where: [[String.raw`\bar{P}`, 'Average price of the trade', '$'], [String.raw`M`, 'Midpoint when the order arrives', '$'], [String.raw`M'`, 'Midpoint some minutes later (five here)', '$'], [String.raw`d`, '+1 for a purchase, −1 for a sale', '']],
      assumptions: 'The waiting time is a choice; a different one gives a different split.' },
    { id: 'ec-net', name: 'A member’s net position with a central counterparty',
      tex: String.raw`\text{Net}_i = \sum_j \text{owed to } i \text{ by } j \;-\; \sum_j \text{owed by } i \text{ to } j`,
      where: [[String.raw`i`, 'The member', ''], [String.raw`j`, 'Each other member', '']],
      note: 'Positive: the member is paid. Negative: it pays. All members’ net positions add up to zero.' },
  ],

  examples: [
    { level: 'simple', title: 'Two purchases, one quote', fictional: true,
      setup: `Using Harbourline’s order book at the close on 5 May 2031 (fictional), compare a market order to buy ${f0(SMALL)} shares with one to buy ${f0(BIG)}. The best bid is $${f2(bids[0].price)}. What does each cost against the midpoint, and what is its effective spread?`,
      table: { caption: 'Shares offered for sale', head: ['Price', 'Shares'], align: ['r', 'r'], rows: asks.map((l) => [`$${f2(l.price)}`, f0(l.size)]) },
      steps: [
        `Find the benchmark. Midpoint: ($${f2(bids[0].price)} + $${f2(asks[0].price)}) ÷ 2 = $${f2(B.mid)}. Quoted spread: $${f2(asks[0].price)} − $${f2(bids[0].price)} = ${ct(B.quoted, 0)} cents, or ${pc(B.quoted / B.mid, 3)}% of the midpoint.`,
        `Fill the small order from the best price down. All ${f0(SMALL)} shares fit within the ${f0(asks[0].size)} at $${f2(asks[0].price)}. Cost against the midpoint: ${f0(SMALL)} × $${f2(asks[0].price - B.mid)} = $${f2(B.small.cost)}. Effective spread: 2 × ${ct(asks[0].price - B.mid, 0)} = ${ct(B.small.effectiveSpread, 0)} cents.`,
        `Fill the large order. ${at(L.fills)} = $${f2(paid(L.fills))}, an average of $${f4(L.average)}.`,
        `Cost against the midpoint: $${f2(paid(L.fills))} − ${f0(BIG)} × $${f2(B.mid)} = $${f2(L.cost)}. Effective spread: 2 × ($${f4(L.average)} − $${f2(B.mid)}) = ${ct(L.effectiveSpread)} cents.`,
      ],
      answer: `The small order costs $${f2(B.small.cost)} (${ct(B.small.effectiveSpread, 0)} cents a share as an effective spread); the large one costs $${f2(L.cost)} (${ct(L.effectiveSpread)} cents).`,
      interpretation: `The large order is ${(BIG / SMALL).toFixed(1)} times the size and costs almost ${(L.cost / B.small.cost).toFixed(0)} times as much. Neither cost appears on a statement as a fee, which is why traders measure it.` },
    { level: 'challenging', title: 'Who kept the 8.93 cents, and what a limit order leaves behind', fictional: true,
      setup: `Five minutes after the fund’s ${f0(BIG)}-share purchase the midpoint is $${f2(H.midLater)}. (a) Split the effective spread, and the $${f2(L.cost)}, between price impact and the sellers. (b) Suppose the fund had sent a limit order for ${f0(BIG)} at $${f2(H.orders.limit)} instead. What would it have bought, and what would the top of the book look like straight afterwards?`,
      steps: [
        `Price impact: 2 × ($${f2(H.midLater)} − $${f2(B.mid)}) = ${ct(P.impact)} cents. Realised spread: 2 × ($${f4(L.average)} − $${f2(H.midLater)}) = ${ct(P.realised)} cents. They add up to ${ct(P.effective)}.`,
        `In dollars, halve the spreads (they are round-trip measures) and multiply by ${f0(BIG)}: $${f2(P.impact / 2 * BIG)} of impact and $${f2(P.realised / 2 * BIG)} for the sellers, which add up to $${f2(L.cost)}.`,
        `The limit order takes everything offered at $${f2(H.orders.limit)} or less: ${at(B.limit.fills)} = ${f0(B.limit.filled)} shares at an average of $${f4(B.limit.average)}. Against the midpoint, that costs $${f2(B.limit.cost)}.`,
        `The remaining ${f0(B.limit.unfilled)} shares wait at $${f2(H.orders.limit)}, above the old best bid of $${f2(bids[0].price)}, so they become the new best bid. The cheapest shares still offered are at $${f2(B.limit.left[0].price)}: the quote is now $${f2(H.orders.limit)}/$${f2(B.limit.left[0].price)}, a spread of ${ct(B.limit.left[0].price - H.orders.limit, 0)} cents around a midpoint of $${limitMid.toFixed(3)}.`,
      ],
      answer: `(a) ${ct(P.impact)} cents of impact and ${ct(P.realised)} cents of realised spread, or $${f2(P.impact / 2 * BIG)} and $${f2(P.realised / 2 * BIG)}. (b) ${f0(B.limit.filled)} shares at $${f4(B.limit.average)}, with ${f0(B.limit.unfilled)} left waiting as the best bid.`,
      interpretation: 'The fund’s cost was not all the sellers’ gain: almost half reflects a price that moved. The limit order is cheaper on the shares it buys, but the fund is a third short of what it wanted, and has shown the market that a buyer is waiting.' },
    { level: 'applied', title: 'From $510 million to $25 million, and then a default', fictional: true,
      setup: `At the end of a day four clearing members (fictional) owe one another the amounts below. (a) How much must be paid if every debt is paid in full, if each pair nets, and if everything is netted through a central counterparty? (b) On another day a member fails, and closing out its unsettled trades costs $${f0(CL.default.loss)} million. Who pays?`,
      table: { caption: 'Owed by the row to the column, $ millions', head: ['', ...NM.map((m) => `To ${m}`), 'Pays in all'], align: ['l', 'r', 'r', 'r', 'r', 'r'],
        rows: NM.map((m, i) => [`${m} owes`, ...O[i].map((x, j) => (i === j ? '–' : f0(x))), f0(pays[i])]), foot: [['Is due in all', ...due.map(f0), f0(NT.gross)]] },
      steps: [
        `Gross: add every amount, ${pays.map(f0).join(' + ')} = $${f0(NT.gross)} million.`,
        `Pair by pair, only the differences move: ${pairs.map((p) => `${p.a} and ${p.b} ${f0(p.gap)}`).join(', ')}. Total $${f0(NT.bilateral)} million.`,
        `Through the central counterparty, each member has one figure, what it is due less what it owes: ${NM.map((m, i) => `${m} ${f0(due[i])} − ${f0(pays[i])} = ${sg(NT.net[i])}`).join('; ')}. The four add up to zero, as they must.`,
        `So A pays $${f0(-NT.net[0])} million in, B receives $${f0(NT.net[1])} million and C $${f0(NT.net[2])} million, and D neither pays nor receives. The $${f0(NT.multilateral)} million paid in is the same money that is paid out, so count it once. Payments fall by 1 − ${f0(NT.multilateral)} ÷ ${f0(NT.gross)} = ${pc(NT.cut, 0)}%.`,
        `The default. The $${f0(CL.default.loss)} million loss runs down the waterfall: ${W.map((r) => `${r.name}, $${f0(r.used)} million of $${f0(r.amount)} million`).join('; ')}.`,
      ],
      answer: `(a) $${f0(NT.gross)} million gross, $${f0(NT.bilateral)} million after bilateral netting, $${f0(NT.multilateral)} million through the central counterparty. (b) The failed member’s own money covers $${f0(W[0].used + W[1].used)} million, the clearing house $${f0(W[2].used)} million and the surviving members $${f0(W[3].used)} million.`,
      interpretation: `Netting made the payments small; it did not make the trades small, and it did not stop a member from failing. The survivors lost $${f0(W[3].used)} million because of a firm they may never have dealt with. That is the price of the protection they all receive, and the reason members care how much margin the others must post.` },
  ],

  demo: [
    { widget: 'ec-book', intro: `Start with the purchase of ${f0(BIG)} shares. Cut it to ${f0(asks[0].size)} and watch the effective spread fall to the quoted one; raise it past ${f0(depth.ask)} and the book runs out. Then switch to a sale, and move the later midpoint to see who ends up with the cost.` },
  ],

  mistakes: [
    { title: 'Treating the quoted price as the price for any size', html: `The best ask covers only the shares waiting at that price. For Harbourline that was ${f0(asks[0].size)} shares; the fund needed ${f0(BIG)}. Read the depth before you estimate a cost.` },
    { title: '“Commission-free means free”', html: 'The commission is one part of the cost. You still pay the distance between your price and the midpoint, and your broker may be paid by the firm that filled your order. Compare total cost: commission plus distance from the midpoint, times the shares.' },
    { title: 'Counting the whole spread as the market maker’s profit', html: `Part of what the buyer pays is lost again when the price moves against the seller. Here ${ct(P.impact)} of the ${ct(P.effective)} cents went that way, and running costs come out of the rest.` },
    { title: 'Using “clearing” and “settlement” as synonyms', html: 'Clearing works out and secures what is owed; settlement delivers the shares and the money. A trade can be cleared today and settled tomorrow, and the risk that needs managing sits in between.' },
    { title: 'Thinking that netting removes risk', html: `Netting cuts the payments, here from $${f0(NT.gross)} million to $${f0(NT.multilateral)} million. It also cuts what is at stake if a member fails, but not to zero. The central counterparty must still complete that member’s net trades at the new prices, and a member whose cash nets to nothing may still owe one share and be due another.` },
  ],

  application: [
    { p: `<b>How a trading desk would handle the order.</b> The person buying ${f0(BIG)} shares for the pension fund has three tools: a market order, a limit order, and time. The market order costs $${f2(L.cost)} if the book is still as shown when it arrives. The obvious alternative is patience: send ${SPLIT.parts} orders of ${f0(BIG / SPLIT.parts)} and let the book refill between them. Each would pay an average of $${f2(part.average)}0 if nothing else changed, $${f2(part.cost)} against the midpoint, or $${f2(part.cost * SPLIT.parts)} in all. That looks like a saving of almost half.`.replace(`$${f2(part.average)}0`, `$${part.average.toFixed(3)}`) },
    { p: `Now suppose the whole book moves up ${ct(SPLIT.drift, 0)} cents after each order, as it did after the large one. Measured against the midpoint at the start, the three orders cost ${splitCosts.map((x) => `$${f2(x)}`).join(', ')}: $${f2(splitTotal)}, almost the same as trading at once. Splitting saves money only to the extent that each order leaves the price alone for the next. (Both cases are invented to show the trade-off.) A desk therefore looks at depth, at how quickly it refills and at how urgent the order is, and records the midpoint at the moment of the decision so that the cost can be measured afterwards.` },
    { p: '<b>Questions for a broker.</b> An investor choosing where to trade can ask for the commission, where orders are sent and whether the broker is paid for sending them, and how its fills compare with the midpoint and the quote at the time. In the US, brokers that do not review orders one by one must review the quality of their execution regularly and rigorously, at least every quarter, under FINRA Rule 5310 as it stood in December 2026. A broker that can answer with figures is telling you something.' },
    { p: '<b>Questions for a treasurer.</b> Because settlement follows a day later, a buyer must have the cash ready on the next business day, and the proceeds of a sale normally arrive only then. A firm that trades abroad also has to line up the currency, where the settlement date and even the public holidays may differ. A purchase agreed today is a payment to plan for tomorrow.' },
    { case: `Anyone who sold at Monday’s close received about $${f2(bids[0].price)} a share. Before the market opens on Tuesday, Harbourline will announce a large new supply contract. How fast and how far should the price move? The next lesson tests it.` },
  ],

  summary: [
    `An order book lists the shares wanted and offered at each price. A market order takes the best prices first, so a large one pays more than the quote: ${f0(BIG)} Harbourline shares cost an average of $${f4(L.average)}, not $${f2(asks[0].price)}.`,
    `The effective spread is twice the distance from the midpoint: ${ct(P.effective)} cents here, against ${ct(B.quoted, 0)} quoted. It splits into price impact (${ct(P.impact)}) and the realised spread (${ct(P.realised)}).`,
    'The spread pays for running costs, inventory risk and losses to better-informed traders. A limit order controls the price but may not be filled.',
    'Payment for order flow is disputed: it helps to fund commission-free trading, and it gives brokers a conflict of interest. Judge it by the customer’s total cost.',
    `Clearing secures and works out what is owed, netting offsets it (from $${f0(NT.gross)} million to $${f0(NT.multilateral)} million in the example), and settlement delivers shares and money, one business day after the trade in the US since 28 May 2024.`,
    'A central counterparty stands between buyer and seller. When a member fails, the member’s own margin and default-fund share pay first, then the clearing house, then the other members. Risk is reduced, and concentrated.',
  ],

  glossary: [
    { term: 'Order book', def: 'The record of all waiting orders to buy and sell a security, showing how many shares are wanted or offered at each price.' },
    { term: 'Market depth', def: 'The quantity waiting to be bought or sold at each price in an order book: the more depth, the larger an order can be before it moves to worse prices.' },
    { term: 'Effective spread', def: 'Twice the distance between a trade’s average price and the midpoint of the best bid and ask when the order arrived: what the trade really cost, on the same footing as the quoted spread.' },
    { term: 'Price impact', def: 'The movement of the market price in the direction of a trade: up after a purchase, down after a sale. As part of the effective spread it is twice the change in the midpoint.' },
    { term: 'Realised spread', def: 'The part of the effective spread that the party on the other side of the order keeps after the price has moved: twice the distance between the trade price and the midpoint some minutes later.' },
    { term: 'Payment for order flow', def: 'Money a market maker pays a broker for sending it customers’ orders to fill.' },
    { term: 'Novation', def: 'The replacement of one contract by another. In clearing, the contract between buyer and seller becomes two contracts, each with the central counterparty.' },
    { term: 'Netting', def: 'Offsetting what a party owes against what it is owed, so that only the difference is paid: bilateral between two parties, multilateral when one central counterparty stands between all of them.' },
    { term: 'Central counterparty', def: 'An institution that becomes the buyer to every seller and the seller to every buyer after a trade, so that members look to it, and not to one another, for the completion of their trades. Abbreviated CCP.' },
    { term: 'Settlement', def: 'The completion of a trade: the seller delivers the security and the buyer pays for it.' },
    { term: 'Default fund', def: 'A pool of money that a central counterparty’s members contribute in advance, used to cover losses when a failed member’s own margin is not enough.' },
  ],

  references: [
    { text: 'US Securities and Exchange Commission (2024). Press release 2024-62, on the move to a one-day settlement cycle.', url: 'https://www.sec.gov/newsroom/press-releases/2024-62', checked: '2026-12-22' },
    { text: 'US Securities and Exchange Commission (December 2026). “Fact Sheet: Regulation NMS Reforms”, release 34-107265 (Rule 611 rescinded).', url: 'https://www.sec.gov/files/rules/final/2026/34-107265-fact-sheet.pdf', checked: '2026-12-22' },
    { text: 'US Securities and Exchange Commission (2022). Press release 2022-225, on a proposal for order competition (the 90% and $1.5 billion estimates).', url: 'https://www.sec.gov/news/press-release/2022-225', checked: '2026-12-22' },
    { text: 'US Securities and Exchange Commission (17 June 2025). “Withdrawal of Proposed Regulatory Actions”. <i>Federal Register</i>, 90 (the order competition proposal withdrawn).', url: 'https://www.govinfo.gov/content/pkg/FR-2025-06-17/html/2025-11110.htm', checked: '2026-12-22' },
    { text: 'FINRA. Rule 5310, “Best Execution and Interpositioning”; see also Regulatory Notice 26-15 (July 2026) on payment for order flow.', url: 'https://www.finra.org/rules-guidance/rulebooks/finra-rules/5310', checked: '2026-12-22' },
    { text: 'Depository Trust and Clearing Corporation. “Clearance and Settlement Guide”.', url: 'https://www.dtcc.com/clearance-settlement-guide/', checked: '2026-12-22' },
    { text: 'US Securities and Exchange Commission (4 September 2018). Order approving changes to the loss allocation rules of the National Securities Clearing Corporation, release 34-83971. <i>Federal Register</i>, 83.', url: 'https://www.govinfo.gov/content/pkg/FR-2018-09-04/html/2018-19053.htm', checked: '2026-12-22' },
    { text: 'Staffs of the CFTC and SEC (2010). <i>Findings Regarding the Market Events of May 6, 2010</i>.', url: 'https://www.sec.gov/files/marketevents-report.pdf', checked: '2026-12-22' },
  ],

  checks: [
    // the book and the large purchase
    { what: 'Shares (million)', value: 18, shown: 18 }, { what: 'Quoted spread, cents', value: (58.26 - 58.22) * 100, shown: 4 }, { what: 'Midpoint', value: (58.22 + 58.26) / 2, shown: 58.24 },
    { what: 'Relative spread %', value: 0.04 / 58.24 * 100, shown: 0.069, tol: 0.0005 },
    { what: 'Shares at the third level', value: 1500 - 400 - 600, shown: 500 },
    { what: 'Paid for 1,500', value: 400 * 58.26 + 600 * 58.28 + 500 * 58.31, shown: 87427.00 },
    { what: 'Average for 1,500', value: 87427 / 1500, shown: 58.2847, tol: 0.00005 }, { what: 'Above the midpoint, cents', value: (87427 / 1500 - 58.24) * 100, shown: 4.47 },
    { what: 'Cost against the midpoint', value: 87427 - 1500 * 58.24, shown: 67.00 }, { what: 'Effective spread, cents', value: 200 * (87427 / 1500 - 58.24), shown: 8.93 },
    { what: 'Small purchase cost', value: 200 * 0.02, shown: 4.00 }, { what: 'Small purchase effective spread', value: 2 * 2, shown: 4 },
    { what: 'Size ratio', value: 1500 / 200, shown: 7.5 }, { what: 'Cost ratio (almost 17)', value: 67 / 4, shown: 17, tol: 0.5 },
    { what: 'Sale of 1,500, average', value: (500 * 58.22 + 700 * 58.19 + 300 * 58.15) / 1500, shown: 58.1920, tol: 0.00005 }, { what: 'Sale effective spread', value: 200 * (58.24 - 58.192), shown: 9.6 },
    { what: 'Ask depth', value: 400 + 600 + 900 + 1500, shown: 3400 },
    // impact and realised
    { what: 'Midpoint move, cents', value: (58.26 - 58.24) * 100, shown: 2 }, { what: 'Price impact', value: 200 * (58.26 - 58.24), shown: 4.00 }, { what: 'Realised spread', value: 200 * (87427 / 1500 - 58.26), shown: 4.93 },
    { what: 'Impact + realised', value: 4 + 200 * (87427 / 1500 - 58.26), shown: 8.93 }, { what: 'Impact in dollars', value: 1500 * 0.02, shown: 30.00 }, { what: 'Realised in dollars', value: 87427 - 1500 * 58.26, shown: 37.00 },
    // the limit order
    { what: 'Limit fills', value: 400 + 600, shown: 1000 }, { what: 'Limit average', value: (400 * 58.26 + 600 * 58.28) / 1000, shown: 58.2720, tol: 0.00005 }, { what: 'Limit cost', value: 1000 * (58.272 - 58.24), shown: 32.00 }, { what: 'Limit unfilled', value: 1500 - 1000, shown: 500 },
    { what: 'New spread, cents', value: (58.31 - 58.28) * 100, shown: 3 }, { what: 'New midpoint', value: (58.31 + 58.28) / 2, shown: 58.295, tol: 0.0005 },
    // payment for order flow (invented)
    { what: 'Better than the ask', value: 200 * (58.26 - 58.255), shown: 1.00 }, { what: 'Cost against the midpoint', value: 200 * (58.255 - 58.24), shown: 3.00 }, { what: 'Paid to the broker', value: 200 * 0.002, shown: 0.40 },
    // netting
    { what: 'A pays', value: 90 + 40 + 10, shown: 140 }, { what: 'B pays', value: 70 + 55 + 30, shown: 155 }, { what: 'C pays', value: 25 + 60 + 45, shown: 130 }, { what: 'D pays', value: 20 + 15 + 50, shown: 85 },
    { what: 'A is due', value: 70 + 25 + 20, shown: 115 }, { what: 'B is due', value: 90 + 60 + 15, shown: 165 }, { what: 'C is due', value: 40 + 55 + 50, shown: 145 }, { what: 'D is due', value: 10 + 30 + 45, shown: 85 },
    { what: 'Gross', value: 140 + 155 + 130 + 85, shown: 510 }, { what: 'A–B', value: 90 - 70, shown: 20 }, { what: 'A–C', value: 40 - 25, shown: 15 }, { what: 'A–D', value: 20 - 10, shown: 10 }, { what: 'B–C', value: 60 - 55, shown: 5 }, { what: 'B–D', value: 30 - 15, shown: 15 }, { what: 'C–D', value: 50 - 45, shown: 5 },
    { what: 'Bilateral', value: 20 + 15 + 10 + 5 + 15 + 5, shown: 70 }, { what: 'Net A', value: 115 - 140, shown: -25 }, { what: 'Net B', value: 165 - 155, shown: 10 }, { what: 'Net C', value: 145 - 130, shown: 15 }, { what: 'Net D', value: 85 - 85, shown: 0 },
    { what: 'Multilateral', value: 10 + 15, shown: 25 }, { what: 'Cut %', value: (1 - 25 / 510) * 100, shown: 95, tol: 0.5 },
    // default
    { what: 'Loss', value: 22 + 5 + 3 + 4, shown: 34 }, { what: 'Defaulter pays', value: 22 + 5, shown: 27 }, { what: 'Other members pay', value: 34 - 22 - 5 - 3, shown: 4 }, { what: 'Other members’ fund', value: 40, shown: 40 },
    // splitting the order (invented)
    { what: 'A part’s size', value: 1500 / 3, shown: 500 }, { what: 'A part’s average', value: (400 * 58.26 + 100 * 58.28) / 500, shown: 58.264, tol: 0.0005 }, { what: 'A part’s cost', value: 500 * 0.024, shown: 12.00 }, { what: 'Three parts, no drift', value: 3 * 12, shown: 36.00 },
    { what: 'Second part', value: 500 * 0.044, shown: 22.00 }, { what: 'Third part', value: 500 * 0.064, shown: 32.00 }, { what: 'Three parts with drift', value: 12 + 22 + 32, shown: 66.00 },
  ],
};
