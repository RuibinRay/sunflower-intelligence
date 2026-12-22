// exchanges-dealers-and-clearing.ex.js — F13 · Exchanges, dealers and clearing: widgets, practice and the knowledge check
// (answer keys live here). The widget walks case.js’s Harbourline book with core/institutions.js. The exercises use
// fictional companies (Pennant Tools, Quarry Lane Books) and members (P, Q, R; K to N) that exist only here; every num
// item’s `check` recomputes its answer by hand from the numbers in the prompt.
import { HARBOURLINE31 as H, DERIVED as D } from './case.js?v=52';
import * as N from '../../../core/institutions.js?v=52';

const f0 = (x) => Math.round(x).toLocaleString('en-US');
const f2 = (x) => x.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const m2 = (x) => `${x < -0.004999 ? '−' : ''}$${f2(Math.abs(x))}`;
const ct = (x) => { const c = Math.round(x * 1e4) / 100; return `${c < 0 ? '−' : ''}${Math.abs(c).toFixed(2)}`; };   // dollars to cents
const r2 = (x) => Math.round(x * 100) / 100;
const { asks, bids } = H.book, MID = D.book.mid;

export const widgets = {
  'ec-book': {
    type: 'formula', title: 'Walk Harbourline’s order book',
    intro: `The book at the close on 5 May 2031 (fictional): midpoint $${f2(MID)}. Choose a market order and see which prices it uses up.`,
    inputs: [
      { id: 'side', label: 'Buy or sell (1 = buy, 0 = sell)', min: 0, max: 1, step: 1, value: 1, fmt: 'int' },
      { id: 'size', label: 'Shares in the order', min: 100, max: 4500, step: 100, value: H.orders.large, fmt: 'int' },
      { id: 'later', label: 'Midpoint five minutes later ($)', min: 58.10, max: 58.40, step: 0.01, value: H.midLater, fmt: 'money' },
    ],
    compute: (v) => {
      const side = v.side === 1 ? 'buy' : 'sell', levels = side === 'buy' ? asks : bids;
      const w = N.walkBook({ levels, size: v.size, mid: MID, side });
      const s = N.spreadParts({ side, price: w.average, mid: MID, midLater: v.later });
      const took = levels.map((l) => w.fills.find((x) => x.price === l.price)?.size ?? 0);
      const notes = [];
      if (w.unfilled > 0) notes.push(`The book holds only ${f0(w.filled)} shares on this side, so ${f0(w.unfilled)} are left unfilled. In a real market, new orders might arrive, at prices nobody can promise.`);
      else if (w.fills.length === 1) notes.push('The whole order fits at the best price, so the effective spread equals the quoted 4 cents.');
      else notes.push(`The order uses ${w.fills.length} price levels, so it costs more than the quoted 4 cents.`);
      if (s.realised < -0.00005) notes.push('The price moved so far in the trade’s direction that the other side lost on it: a negative realised spread.');
      else if (s.impact < -0.00005) notes.push('The price moved against the trade afterwards, so the other side kept more than the effective spread.');
      return {
        headline: { label: 'Effective spread, cents a share', value: ct(w.effectiveSpread) },
        rows: [
          [`Average price for ${f0(w.filled)} shares`, `$${w.average.toFixed(4)}`],
          ['Worst price paid or received', `$${f2(w.worst)}`],
          ['Cost against the midpoint', m2(w.cost)],
          ['Price impact, cents', ct(s.impact)],
          ['Realised spread, cents', ct(s.realised)],
        ],
        note: notes.join(' '),
        chart: { kind: 'bar', x: { label: side === 'buy' ? 'Shares offered at' : 'Shares wanted at', values: levels.map((l) => `$${f2(l.price)}`) },
          series: [{ name: 'Waiting in the book', values: levels.map((l) => l.size) }, { name: 'Taken by the order', values: took }], y: { label: 'Shares', format: 'int' } },
      };
    },
  },
};

// Pennant Tools (fictional): one book used by three guided items and one independent item
const PT = { bids: [[24.90, 300], [24.86, 500], [24.80, 1200]], asks: [[24.96, 200], [25.00, 600], [25.07, 1000]] };
const PT_MID = (24.90 + 24.96) / 2;
const ptTable = { caption: 'Pennant Tools, order book (fictional)', head: ['Bid', 'Shares', 'Ask', 'Shares'], align: ['r', 'r', 'r', 'r'], rows: PT.bids.map((b, i) => [`$${f2(b[0])}`, f0(b[1]), `$${f2(PT.asks[i][0])}`, f0(PT.asks[i][1])]) };
const buy500 = N.walkBook({ levels: PT.asks.map(([price, size]) => ({ price, size })), size: 500, mid: PT_MID });
const sell600 = N.walkBook({ levels: PT.bids.map(([price, size]) => ({ price, size })), size: 600, mid: PT_MID, side: 'sell' });
const lim = N.walkBook({ levels: PT.asks.map(([price, size]) => ({ price, size })), size: 1000, mid: PT_MID, limit: 25.00 });

// three members, $ millions; row pays column
const M3 = [[0, 50, 20], [35, 0, 45], [30, 25, 0]], NET3 = N.netting(M3);

export const guided = [
  {
    id: 'f13-ec-g1', type: 'num', kind: 'numerical',
    prompt: 'What average price a share does a market order to <b>buy 500</b> Pennant Tools shares pay? Give it to the tenth of a cent (three decimals).',
    data: { table: ptTable },
    answer: 24.984, check: () => (200 * 24.96 + 300 * 25.00) / 500, unit: '$', places: 3, tol: 0.0006,
    wrong: [
      { value: 24.96, say: 'Only 200 shares are offered at $24.96. The other 300 come from the next price.' },
      { value: 24.98, say: 'That is the simple average of the two prices. Weight each price by the shares bought at it.' },
      { value: 24.884, say: 'A buyer trades with the people selling, so read the ask side.' },
    ],
    hints: ['Buyers take from the ask side, lowest price first.', '200 shares at $24.96, then 300 of the 600 at $25.00.', 'Total paid ÷ 500.'],
    solution: `200 × $24.96 + 300 × $25.00 = $${f2(200 * 24.96 + 300 * 25)}. Divided by 500, that is $${buy500.average.toFixed(3)}, 2.4 cents above the best ask.`,
  },
  {
    id: 'f13-ec-g2', type: 'steps', kind: 'numerical',
    prompt: 'Use the same order book for a market order to <b>sell 600</b> Pennant Tools shares. Five minutes after the sale the midpoint is $24.90.',
    data: { table: ptTable },
    steps: [
      { id: 'f13-ec-g2a', type: 'num', kind: 'numerical', prompt: 'What is the midpoint when the order arrives?', answer: 24.93, check: () => (24.90 + 24.96) / 2, unit: '$', places: 2, tol: 0.004, wrong: [{ value: 24.90, say: 'That is the best bid. The midpoint is halfway between the best bid and the best ask.' }], hints: ['Average the best bid and the best ask.'] },
      { id: 'f13-ec-g2b', type: 'num', kind: 'numerical', prompt: 'What average price does the seller receive?', answer: 24.88, check: () => (300 * 24.90 + 300 * 24.86) / 600, unit: '$', places: 2, tol: 0.004, wrong: [{ value: r2((200 * 24.96 + 400 * 25) / 600), say: 'That is the price a buyer of 600 would pay. A seller takes the bids.' }, { value: 24.90, say: 'Only 300 shares are wanted at $24.90.' }], hints: ['Sellers take the highest bid first: 300 at $24.90.', 'The other 300 go to the $24.86 bid.'] },
      { id: 'f13-ec-g2c', type: 'num', kind: 'numerical', prompt: 'What is the effective spread, in cents a share?', answer: 10, check: () => 200 * (24.93 - (300 * 24.90 + 300 * 24.86) / 600), unit: 'cents', places: 1, tol: 0.05, wrong: [{ value: 5, say: 'That is the distance from the midpoint. The effective spread doubles it.' }, { value: 6, say: 'That is the quoted spread. The order was too large for the best bid.' }], hints: ['For a sale: 2 × (midpoint − average price).'] },
      { id: 'f13-ec-g2d', type: 'num', kind: 'numerical', prompt: 'How much of that is price impact, in cents a share?', answer: 6, check: () => 200 * (24.93 - 24.90), unit: 'cents', places: 1, tol: 0.05, wrong: [{ value: 3, say: 'Double the move, so that it is on the same footing as the effective spread.' }, { value: 4, say: 'That is the realised spread, what is left for the buyers. Price impact is the move in the midpoint, doubled.' }, { value: -6, say: 'The price fell after a sale: that is a move in the trade’s direction, so impact is positive.' }], hints: ['For a sale: 2 × (midpoint before − midpoint after).'] },
    ],
    solution: `Midpoint $${f2(PT_MID)}; average $${f2(sell600.average)}; effective spread 2 × 5 = 10 cents. The midpoint fell 3 cents, so impact is 6 cents and the realised spread 4. The sale cost 600 × $0.05 = $${f2(sell600.cost)} against the midpoint.`,
  },
  {
    id: 'f13-ec-g3', type: 'order', kind: 'conceptual',
    prompt: 'Put the life of a share trade in order, from first to last.',
    items: ['The broker sends the customer’s order to a market', 'The order is matched and a trade is made', 'The central counterparty replaces the contract with two, by novation', 'Each member’s purchases and sales are netted to one figure', 'Shares are delivered against payment'],
    hints: ['Nothing can be cleared until there is a trade.', 'Netting needs every member to face the same counterparty first.', 'Delivery against payment is settlement, which finishes the trade.'],
    solution: 'Order, trade, novation, netting, settlement. Novation and netting are both parts of clearing; settlement comes a business day after the trade for most US shares since 28 May 2024.',
  },
  {
    id: 'f13-ec-g4', type: 'fill', kind: 'conceptual',
    prompt: 'Complete the summary of who does what.',
    text: 'A firm that sends a customer’s order to a market and acts for that customer is a [[0]]. A firm that posts prices to buy and to sell, and trades with its own money, is a [[1]]. After the trade, a [[2]] becomes the buyer to every seller and the seller to every buyer. If a member fails, the first money used is [[3]].',
    blanks: [
      { options: ['market maker', 'broker', 'central counterparty'], answer: 1 },
      { options: ['market maker', 'broker', 'central counterparty'], answer: 0 },
      { options: ['market maker', 'broker', 'central counterparty'], answer: 2 },
      { options: ['the other members’ contributions', 'the clearing house’s own money', 'that member’s own margin'], answer: 2 },
    ],
    hints: ['A broker acts for a customer; a market maker trades for itself.', 'The waterfall starts with the firm that caused the loss.'],
    solution: 'Broker, market maker, central counterparty, and the failed member’s own margin. Its contribution to the default fund comes next, then the clearing house’s own money, then the other members’.',
  },
];

export const independent = [
  {
    id: 'f13-ec-i1', type: 'steps', kind: 'numerical',
    prompt: 'A buyer sends a <b>limit order</b> for 1,000 Pennant Tools shares at $25.00 to this book.',
    data: { table: ptTable },
    steps: [
      { id: 'f13-ec-i1a', type: 'num', kind: 'numerical', prompt: 'How many shares are bought at once?', answer: 800, check: () => 200 + 600, unit: 'shares', places: 0, tol: 0.5, wrong: [{ value: 1000, say: 'A limit order never pays more than its limit, and too few shares are offered at $25.00 or less.' }, { value: 600, say: 'The order also takes the 200 offered at $24.96, a better price than the limit.' }], hints: ['Add the shares offered at $25.00 or less.'] },
      { id: 'f13-ec-i1b', type: 'num', kind: 'numerical', prompt: 'What is their average price?', answer: 24.99, check: () => (200 * 24.96 + 600 * 25.00) / 800, unit: '$', places: 2, tol: 0.004, wrong: [{ value: 25.00, say: 'The limit is the most the buyer will pay. The first 200 shares cost $24.96.' }, { value: 24.98, say: 'Weight the two prices by 200 and 600 shares.' }], hints: ['Total paid ÷ 800.'] },
      { id: 'f13-ec-i1c', type: 'num', kind: 'numerical', prompt: 'What is the new best bid straight afterwards?', answer: 25.00, check: () => Math.max(24.90, 25.00), unit: '$', places: 2, tol: 0.004, wrong: [{ value: 24.90, say: 'The unfilled 200 shares now wait in the book at the limit price, which is higher.' }, { value: 25.07, say: 'That is the new best ask.' }], hints: ['The unfilled part waits in the book at its limit.'] },
    ],
    solution: `The order buys 200 at $24.96 and 600 at $25.00, ${f0(lim.filled)} shares at an average of $${f2(lim.average)}. The other ${f0(lim.unfilled)} wait at $25.00, the new best bid. The new best ask is $25.07.`,
  },
  {
    id: 'f13-ec-i2', type: 'steps', kind: 'numerical',
    prompt: 'Three clearing members (fictional) owe one another these amounts at the end of the day.',
    data: { table: { caption: 'Owed by the row to the column, $ millions', head: ['', 'To P', 'To Q', 'To R'], align: ['l', 'r', 'r', 'r'], rows: M3.map((r, i) => [`${'PQR'[i]} owes`, ...r.map((x, j) => (i === j ? '–' : f0(x)))]) } },
    steps: [
      { id: 'f13-ec-i2a', type: 'num', kind: 'numerical', prompt: 'How much is paid in total if nothing is netted?', answer: 205, check: () => 50 + 20 + 35 + 45 + 30 + 25, unit: '$ millions', places: 0, tol: 0.5, wrong: [{ value: 70, say: 'That is what P owes. Add every member’s payments.' }], hints: ['Add all six amounts.'] },
      { id: 'f13-ec-i2b', type: 'num', kind: 'numerical', prompt: 'And if each pair nets?', answer: 45, check: () => Math.abs(50 - 35) + Math.abs(20 - 30) + Math.abs(45 - 25), unit: '$ millions', places: 0, tol: 0.5, wrong: [{ value: 25, say: 'P and R net to 10 in P’s favour. That is still a payment: add the differences without their signs.' }], hints: ['P and Q: 50 against 35. Do the same for the other two pairs.'] },
      { id: 'f13-ec-i2c', type: 'num', kind: 'numerical', prompt: 'What is R’s net position with a central counterparty (positive if R is paid)?', answer: 10, check: () => (20 + 45) - (30 + 25), unit: '$ millions', places: 0, tol: 0.5, wrong: [{ value: -10, say: 'Right size, wrong direction. R is due 65 and owes 55.' }], hints: ['What R is due (its column) less what it owes (its row).'] },
      { id: 'f13-ec-i2d', type: 'num', kind: 'numerical', prompt: 'How much do members pay in to the central counterparty altogether?', answer: 10, check: () => Math.max(0, 70 - 65) + Math.max(0, 80 - 75) + Math.max(0, 55 - 65), unit: '$ millions', places: 0, tol: 0.5, wrong: [{ value: 20, say: 'That counts both the money paid in and the money paid out. Count only the members that pay.' }, { value: 0, say: 'All net positions add up to zero, but the members that owe must still pay in.' }], hints: ['Add up the net positions of the members that owe.'] },
    ],
    solution: `Gross $${f0(NET3.gross)} million; pair by pair 15 + 10 + 20 = $${f0(NET3.bilateral)} million. Net positions: P 65 − 70 = −5, Q 75 − 80 = −5, R 65 − 55 = +10. P and Q pay in $5 million each and R receives $${f0(NET3.multilateral)} million.`,
  },
  {
    id: 'f13-ec-i3', type: 'rows', kind: 'applied',
    prompt: 'After multilateral netting, which of these members (fictional) must <b>pay in</b> to the central counterparty?',
    data: { table: { caption: 'One day’s totals, $ millions', head: ['Member', 'Owes to others', 'Is due from others'], align: ['l', 'r', 'r'], index: { col: 0 }, rows: [['K', '310', '285'], ['L', '95', '120'], ['M', '40', '40'], ['N', '150', '145'], ['O', '205', '210']] } },
    answer: [0, 3],
    feedback: { 1: 'L is due 25 more than it owes, so it is paid.', 2: 'M’s two totals cancel, so it neither pays nor receives.', 3: 'N owes 5 more than it is due, so it pays in 5.', 4: 'O is due 5 more than it owes, so it is paid.' },
    solution: 'K owes 25 more than it is due and N owes 5 more, so together they pay in $30 million. L (+25) and O (+5) receive the same $30 million, and M is flat. The size of a member’s trading says nothing about which way its net payment goes.',
  },
  {
    id: 'f13-ec-i4', type: 'mc', kind: 'applied',
    prompt: 'Quarry Lane Books (fictional) trades rarely: 100 shares are offered at $18.10, and the next 2,000 at prices from $18.60 to $19.40. An investor wants 1,000 shares, is in no hurry, and will not pay more than $18.50. Which order fits?',
    options: ['A market order, because it is certain to trade', 'A limit order at $18.50, most of which may wait', 'A market order for 100 shares, repeated ten times in a row', 'A limit order at $19.40, so that all 1,000 are bought now'],
    answer: 1,
    feedback: { 0: 'It would trade, but 900 of the shares would cost $18.60 or more, above the investor’s ceiling.', 2: 'After the first 100 shares the next offers are at $18.60 and above. Splitting helps only if new shares are offered at the old price.', 3: 'That limit allows prices up to $19.40, well above the $18.50 ceiling.' },
    solution: 'The investor cares about price and not about time, which is what a limit order is for. It buys 100 shares at $18.10 and the other 900 wait as a bid at $18.50. The cost is uncertainty: they may never be filled.',
  },
  {
    id: 'f13-ec-i5', type: 'steps', kind: 'applied',
    prompt: 'A clearing house (fictional) uses these layers in order: the failed member’s margin, $12 million; its share of the default fund, $4 million; the clearing house’s own money, $2 million; the other members’ default fund, $30 million.',
    steps: [
      { id: 'f13-ec-i5a', type: 'num', kind: 'numerical', prompt: 'Closing out a failed member’s trades costs $25 million. How much do the other members lose?', answer: 7, check: () => 25 - 12 - 4 - 2, unit: '$ millions', places: 0, tol: 0.05, wrong: [{ value: 13, say: 'The failed member’s default-fund share and the clearing house’s own money come before the other members.' }, { value: 9, say: 'The clearing house’s own $2 million is used before the other members’ money.' }], hints: ['Take off each layer in turn until the loss is used up.'] },
      { id: 'f13-ec-i5b', type: 'num', kind: 'numerical', prompt: 'What if it costs $60 million: how much is left uncovered by these four layers?', answer: 12, check: () => 60 - (12 + 4 + 2 + 30), unit: '$ millions', places: 0, tol: 0.05, wrong: [{ value: 30, say: 'That is the last layer’s size. Subtract all four layers from the loss.' }], hints: ['Add up the layers first.'] },
      { id: 'f13-ec-i5c', type: 'mc', kind: 'conceptual', prompt: 'Why does the clearing house put its own money ahead of the other members’?', options: ['It gives the clearing house a reason to set margins carefully', 'The law of large numbers makes its own loss very unlikely', 'The other members have already paid through the spread'], answer: 0, feedback: { 1: 'Defaults tend to come in the same bad markets; nothing averages them away here.', 2: 'The spread is paid to whoever supplied the shares. It does not fund losses at the clearing house.' }, hints: ['Think about who decides how much margin to collect.'] },
    ],
    solution: 'With a $25 million loss: 12 + 4 + 2 = 18 is covered first, and the other members bear 7. The four layers hold $48 million, so a $60 million loss leaves 12 uncovered, and the clearing house’s survival would depend on further arrangements. Having its own money at stake gives it a reason to collect enough margin in the first place.',
  },
  {
    id: 'f13-ec-i6', type: 'short', kind: 'applied',
    prompt: 'A friend says: “My broker charges no commission, so I trade for free. And payment for order flow is a scandal that should be banned.” In about 120 words, correct the first sentence and give the strongest case on each side of the second.',
    rubric: ['Says that the investor still pays the distance between the trade price and the midpoint (half the spread)', 'Explains that a wholesaler pays the broker for sending it orders', 'Gives the best case for it: small orders are cheap to serve, prices can beat the quote, and it helps to fund commission-free trading', 'Gives the best case against it: the broker has a conflict of interest, and orders face less competition', 'Names a fair test, such as total cost against the midpoint'],
    model: 'Trading isn’t free. If shares are quoted at $20.00 and $20.04, buying at $20.04 costs 2 cents a share against the midpoint, whatever the commission. As for payment for order flow, a wholesaler pays the broker for sending it customers’ orders. Its defenders say that small investors’ orders are cheap to serve, so wholesalers can fill them at slightly better than the quoted price and still help to pay for commission-free trading. Its critics say that the payment rewards the broker, not the customer, tempts it to choose the wholesaler that pays most, and shields orders from competition that might give better prices. The fair test is what customers pay in total, commission plus distance from the midpoint, compared with what they would have paid elsewhere.',
    solution: 'Either conclusion can earn full marks if it is argued: what matters is the correct cost, both cases at their strongest, and a test that could settle the question.',
  },
];

export const check = [
  {
    id: 'f13-ec-k1', type: 'mc', kind: 'conceptual',
    prompt: 'A share is quoted at $31.40 bid and $31.44 ask. What does the $31.44 tell a buyer?',
    options: ['The price at which any number of shares can be bought now', 'The fair value of the share, according to the exchange’s own estimate', 'The price of the last trade', 'The lowest price at which some shares are offered now'],
    answer: 3,
    feedback: { 0: 'It holds only for the number of shares offered at that price.', 1: 'An exchange does not estimate value. The ask is simply the best offer in the book.', 2: 'The last trade may have been at a different price. A quote is about the next one.' },
    solution: 'The ask is the best price among the waiting sell orders, for the quantity waiting there. A larger order goes on to the next price.',
  },
  {
    id: 'f13-ec-k2', type: 'num', kind: 'numerical',
    prompt: 'The best bid is $12.60 and the best ask $12.66 when an investor’s order arrives. The investor buys at an average of $12.65. What is the effective spread, in cents a share?',
    answer: 4, check: () => 2 * (1265 - (1260 + 1266) / 2), unit: 'cents', places: 1, tol: 0.05,
    wrong: [
      { value: 2, say: 'Double the distance from the midpoint: 2 × 2 cents.' },
      { value: 6, say: 'That is the quoted spread. This trade was filled inside the quote.' },
      { value: 10, say: 'Measure from the midpoint ($12.63), not from the best bid.' },
    ],
    solution: 'The midpoint is $12.63. The buyer paid 2 cents more, so the effective spread is 4 cents, less than the 6 quoted, because the order was filled 1 cent below the ask.',
  },
  {
    id: 'f13-ec-k3', type: 'classify', kind: 'conceptual',
    prompt: 'Which stage does each event belong to?',
    items: ['The buyer’s broker receives the shares and the seller’s broker the cash', 'A member’s 40 purchases and 35 sales of one share become a single figure', 'The central counterparty takes the place of each side of a trade', 'Two members find they have recorded different prices for a trade and correct it'],
    categories: ['Clearing: confirming and guaranteeing', 'Clearing: netting', 'Settlement'],
    answer: [2, 1, 0, 0],
    feedback: { 0: 'Shares against cash is settlement: the trade is finished.', 1: 'Offsetting many amounts to leave one is netting.', 2: 'That is novation, which guarantees the trade.', 3: 'Confirming the details comes before anything can be netted or settled.' },
    solution: 'Matching the details and novation come first, netting reduces what must move, and settlement moves it.',
  },
  {
    id: 'f13-ec-k4', type: 'num', kind: 'applied',
    prompt: 'You want 300 shares; the midpoint is $40.00. Broker A charges no commission and fills orders of this size at $40.05 on average. Broker B charges $3.00 and fills them at $40.02. By how much is the cheaper broker cheaper, in dollars?',
    answer: 6, check: () => Math.abs((40.05 - 40.00) * 300 - (3 + (40.02 - 40.00) * 300)), unit: '$', places: 2, tol: 0.01,
    wrong: [
      { value: 9, say: 'That is the difference in the fills. Broker B also charges $3.00.' },
      { value: 12, say: 'Broker B’s commission reduces its advantage: subtract it.' },
    ],
    solution: 'A costs 300 × $0.05 = $15.00. B costs 300 × $0.02 + $3.00 = $9.00. B is $6.00 cheaper although it charges a commission. For a smaller order the answer can reverse: at 50 shares A costs $2.50 and B $4.00.',
  },
  {
    id: 'f13-ec-k5', type: 'multi', kind: 'conceptual',
    prompt: 'Which statements about a central counterparty are true? Select all that apply.',
    options: ['If the firm on the other side of a trade fails, the central counterparty still has to complete it', 'Netting through it means that no losses can arise when a member fails', 'It concentrates risk: many firms now depend on one institution', 'A failed member’s own margin is used before the other members’ money', 'It decides the price at which shares trade'],
    answer: [0, 2, 3],
    feedback: { 1: 'It must complete the failed member’s trades at current prices, which can cost money. That is what the waterfall is for.', 4: 'Prices are set by orders in the market. The central counterparty steps in afterwards.' },
    solution: 'By novation the central counterparty owes each side its trade, the waterfall makes the failed member pay first, and the price of both is dependence on one institution. Members are not cut off from one another entirely: a loss large enough reaches the other members’ contributions.',
  },
  {
    id: 'f13-ec-k6', type: 'mc', kind: 'applied',
    prompt: 'A market maker sells 1,000 shares at $50.06 when the midpoint is $50.04. Five minutes later the midpoint is $50.15. What is the best reading of the trade?',
    options: ['The market maker earned the whole 4-cent effective spread', 'The realised spread was negative: the price rose past the sale price', 'The buyer overpaid, since $50.06 was above the midpoint', 'The market maker must have quoted an unlawful price, or else it would have gained'],
    answer: 1,
    feedback: { 0: 'It received 2 cents more than the midpoint, but it had sold something now worth $50.15.', 2: 'The buyer paid 2 cents above the midpoint and holds shares worth 9 cents more than the price paid.', 3: 'Losing to a buyer who turns out to be right is an ordinary risk of making a market.' },
    solution: 'Effective spread 4 cents; price impact 2 × 11 = 22 cents; realised spread 4 − 22 = −18 cents. Whether the buyer knew something or was lucky, losses like this are one reason spreads are as wide as they are.',
  },
];
