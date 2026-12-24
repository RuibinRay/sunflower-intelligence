// foreign-exchange-markets.ex.js — F13 · Foreign-exchange markets: widgets, practice and the knowledge check.
// Figures from case.js (FX, DERIVED.fx), recomputed with core/institutions.js. Every num item's `check` recomputes its
// answer by hand. Facts defined here (fictional): Coastline's yen forward of 137.80 and Kanda's dollar price of $15,300.
// Businesses other than Lantern and its suppliers are fictional too.
import { FX, DERIVED as D } from './case.js?v=52';
import * as N from '../../../core/institutions.js?v=52';

const f0 = (x) => Math.round(x).toLocaleString('en-US');
const f2 = (x) => x.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const round = (x, d = 2) => Math.round(x * 10 ** d) / 10 ** d;
const signed = (x) => (Math.round(x) === 0 ? '$0' : `${x < 0 ? '−' : '+'}$${f0(Math.abs(x))}`);

const Q = FX.quotes, V = FX.varese, K = FX.kanda, W = D.fx.varese, cross = D.fx.impliedCross;
const SPOTS = [1, 1.02, 1.04, 1.06, 1.08, 1.1, 1.12, 1.14, 1.16, 1.18, 1.2, 1.22, 1.24];
const START = 1_000_000;
/** Profit on $1 million round the triangle each way, for a dealer's EUR/JPY bid and ask. */
const viaEuros = (bid) => N.triangular({ start: START, legs: [{ rate: Q.eurUsd.ask, op: '÷' }, { rate: bid, op: '×' }, { rate: Q.usdJpy.ask, op: '÷' }] }).profit;
const viaYen = (ask) => N.triangular({ start: START, legs: [{ rate: Q.usdJpy.bid, op: '×' }, { rate: ask, op: '÷' }, { rate: Q.eurUsd.bid, op: '×' }] }).profit;

export const widgets = {
  'fx-exposure': {
    type: 'formula', title: `Lantern’s €${f0(V.amount)} bill: hedged and unhedged`,
    intro: `Starts with a euro at $1.18 in November and half the bill hedged at Coastline’s forward, ${W.bankForward.toFixed(4)} (fictional).`,
    inputs: [
      { id: 'later', label: 'EUR/USD on 28 November', min: 1, max: 1.24, step: 0.01, value: 1.18, fmt: 'num' },
      { id: 'share', label: 'Share of the bill bought forward', min: 0, max: 100, step: 10, value: 50, fmt: 'pct' },
    ],
    compute: (v) => {
      const cost = (s) => V.amount * (v.share / 100 * W.bankForward + (1 - v.share / 100) * s);
      const now = cost(v.later), open = V.amount * v.later, diff = now - open;
      return {
        headline: { label: 'Cost of the bill in November', value: `$${f0(now)}` },
        rows: [
          ['Bought forward', `€${f0(V.amount * v.share / 100)}`],
          ['Bought in November', `€${f0(V.amount * (1 - v.share / 100))}`],
          ['Cost with no hedge', `$${f0(open)}`],
          ['Change in cost for each 6 cents on the euro', `$${f0(V.amount * (1 - v.share / 100) * 0.06)}`],
        ],
        note: v.share === 0 ? 'Nothing is hedged: the cost follows the euro all the way up and down.'
          : v.share === 100 ? 'Everything is hedged: the cost is the same at every November rate.'
            : `With hindsight the hedge ${diff < 0 ? 'saved' : 'cost'} $${f0(Math.abs(diff))} at this rate. What it did for certain, on 30 May, was cut the size of the swing by ${v.share}%.`,
        chart: { kind: 'line', endLabels: false, x: { label: 'EUR/USD on 28 November', values: SPOTS },
          series: [{ name: 'No hedge', values: SPOTS.map((s) => Math.round(V.amount * s)) }, { name: 'With the hedge', values: SPOTS.map((s) => Math.round(cost(s))) }],
          y: { label: 'Cost of the bill ($)', format: 'int' } },
      };
    },
  },
  'fx-triangle': {
    type: 'formula', title: 'Is there a trade round the triangle?',
    intro: `EUR/USD ${Q.eurUsd.bid.toFixed(4)}/${Q.eurUsd.ask.toFixed(4)} and USD/JPY ${Q.usdJpy.bid.toFixed(2)}/${Q.usdJpy.ask.toFixed(2)} (fictional) stay fixed. Change the price at which another dealer quotes euros in yen.`,
    inputs: [
      { id: 'mid', label: 'Dealer’s EUR/JPY mid price', min: 156, max: 158, step: 0.05, value: Q.eurJpyOffMid, fmt: 'num' },
      { id: 'spread', label: 'Dealer’s bid-ask spread (yen)', min: 0.02, max: 1, step: 0.02, value: 0.1, fmt: 'num' },
    ],
    compute: (v) => {
      const bid = v.mid - v.spread / 2, ask = v.mid + v.spread / 2, a = viaEuros(bid), b = viaYen(ask), best = Math.max(a, b);
      const mids = Array.from({ length: 21 }, (_, i) => round(156 + i * 0.1, 1));
      return {
        headline: { label: 'Better of the two round trips, from $1,000,000', value: signed(best) },
        rows: [
          ['Dealer’s quote', `${bid.toFixed(2)}/${ask.toFixed(2)}`],
          ['Quote implied through the dollar', `${cross.bid.toFixed(2)}/${cross.ask.toFixed(2)}`],
          ['Dollars → euros → yen → dollars', signed(a)],
          ['Dollars → yen → euros → dollars', signed(b)],
        ],
        note: best > 0.5 ? (a > b ? 'The dealer’s bid is above the implied ask: buy euros with dollars and sell them to this dealer.' : 'The dealer’s ask is below the implied bid: buy euros from this dealer with yen.')
          : 'The two quotes overlap or touch, so neither direction earns anything after spreads.',
        chart: { kind: 'line', x: { label: 'Dealer’s EUR/JPY mid price', values: mids },
          series: [{ name: 'Via euros', values: mids.map((m) => Math.round(viaEuros(m - v.spread / 2))) }, { name: 'Via yen', values: mids.map((m) => Math.round(viaYen(m + v.spread / 2))) }],
          y: { label: 'Profit on $1 million ($)', format: 'int' } },
      };
    },
  },
};

/** Fictional, defined here: a forward quote and a dollar price for Kanda's cups. */
const KANDA = { bankForward: 137.80, usd: 15_300 };
const kandaForward = K.amount / KANDA.bankForward;

export const guided = [
  {
    id: 'f13-fx-g1', type: 'steps', kind: 'numerical',
    prompt: 'On 30 May 2031 a dealer quotes EUR/USD 1.1198/1.1202 and USD/JPY 139.97/140.03 (fictional).',
    steps: [
      { id: 'f13-fx-g1a', type: 'num', kind: 'numerical', prompt: 'Lantern buys €42,000 today with dollars. How many dollars does it pay (to the cent)?', answer: 47_048.4, check: () => 42_000 * 1.1202, unit: '$', places: 2, tol: 0.005,
        wrong: [{ value: 47_031.6, say: 'That uses the bid, the price at which the dealer buys euros. Lantern is buying the base currency, so it pays the ask.' }, { value: 37_493.3, tol: 0.05, say: 'That divides. The euro is the base, so euros × rate gives dollars.' }],
        hints: ['The euro is the base. Is Lantern buying it or selling it?', '42,000 × the ask, 1.1202.'] },
      { id: 'f13-fx-g1b', type: 'num', kind: 'numerical', prompt: 'Officine Varese refunds €1,500 for a damaged grinder, and Lantern sells the euros at the same quote. How many dollars does it receive (to the cent)?', answer: 1_679.7, check: () => 1_500 * 1.1198, unit: '$', places: 2, tol: 0.005,
        wrong: [{ value: 1_680.3, say: 'That is the ask. Lantern is now selling euros, so it gets the bid.' }],
        hints: ['Now Lantern sells the base currency.'] },
      { id: 'f13-fx-g1c', type: 'num', kind: 'numerical', prompt: 'Lantern buys ¥2,100,000 with dollars. How many dollars does it pay (to the cent)?', answer: 15_003.21, check: () => 2_100_000 / 139.97, unit: '$', places: 2, tol: 0.01,
        wrong: [{ value: 14_996.79, tol: 0.01, say: 'That uses 140.03. In USD/JPY the base is the dollar, and Lantern is selling dollars, so it gets the bid, 139.97.' }],
        hints: ['Which currency is the base of USD/JPY, and is Lantern buying it or selling it?', 'Yen ÷ yen per dollar = dollars, at the bid.'] },
    ],
    solution: '42,000 × 1.1202 = $47,048.40. 1,500 × 1.1198 = $1,679.70. 2,100,000 ÷ 139.97 = $15,003.21. In each case the customer deals at the less favourable of the two prices.',
  },
  {
    id: 'f13-fx-g2', type: 'steps', kind: 'numerical',
    prompt: 'A dealer quotes GBP/USD 1.3000/1.3004 and USD/JPY 139.97/140.03 (fictional).',
    steps: [
      { id: 'f13-fx-g2a', type: 'num', kind: 'numerical', prompt: 'What bid for GBP/JPY do these imply (yen per pound, 2 decimals)?', answer: 181.96, check: () => 1.3 * 139.97, unit: '', places: 2, tol: 0.006,
        wrong: [{ value: 107.67, tol: 0.05, say: 'That divides. Dollars per pound × yen per dollar = yen per pound.' }], hints: ['Someone selling pounds for yen sells pounds, then sells dollars.', 'Bid × bid.'] },
      { id: 'f13-fx-g2b', type: 'num', kind: 'numerical', prompt: 'What ask do they imply (2 decimals)?', answer: 182.1, check: () => 1.3004 * 140.03, unit: '', places: 2, tol: 0.006, hints: ['Ask × ask.'] },
      { id: 'f13-fx-g2c', type: 'num', kind: 'numerical', prompt: 'Another dealer bids 182.50 yen for pounds. Starting with $1,000,000, what profit does the round trip through pounds and yen earn (to the nearest dollar)?', answer: 2_224, check: () => 1e6 / 1.3004 * 182.5 / 140.03 - 1e6, unit: '$', places: 0, tol: 2,
        wrong: [{ value: 2_593, tol: 3, say: 'That uses mid prices. Buy pounds at 1.3004 and buy dollars back at 140.03.' }, { value: 2_961, tol: 3, say: 'You have used the bids for the two dollar trades. You buy pounds and buy dollars, so both are at the ask.' }],
        hints: ['Dollars → pounds → yen → dollars.', '1,000,000 ÷ 1.3004 × 182.50 ÷ 140.03 − 1,000,000.'] },
    ],
    solution: 'Bid 1.3000 × 139.97 = 181.96; ask 1.3004 × 140.03 = 182.10. The rival bid, 182.50, is above the implied ask, so a trip pays: 1,000,000 ÷ 1.3004 × 182.50 ÷ 140.03 = $1,002,224, a profit of $2,224.',
  },
  {
    id: 'f13-fx-g3', type: 'mc', kind: 'conceptual',
    prompt: 'A Japanese tour operator (fictional) has yen and needs dollars to pay hotels. The quote is USD/JPY 139.97/140.03. At which rate does it deal?',
    options: ['139.97, because it is selling yen', '140.03, because it is buying dollars', '140.00, the middle of the quote', 'Either, since only the amount matters'],
    answer: 1,
    feedback: { 0: 'It is selling yen, but the quote prices dollars. Ask what the customer does with the base currency: it buys it, at the ask.', 2: 'The mid price is a reference point. Dealers trade at the bid or the ask.', 3: 'The two prices are for different directions, and the customer cannot choose the better one.' },
    hints: ['Find the base currency, then decide whether the customer buys it or sells it.'],
    solution: 'The dollar is the base and the operator buys it, so it pays the ask, 140.03 yen a dollar: more yen than the bid would need.',
  },
  {
    id: 'f13-fx-g4', type: 'rows', kind: 'applied',
    prompt: `Lantern owes Kanda Ceramics ¥${f0(K.amount)} on 28 November 2031 (fictional). Select every choice that fixes the bill’s dollar cost today.`,
    data: { table: { head: ['Choice', 'What Lantern would do', 'Dollars'], align: ['l', 'l', 'r'], rows: [
      ['Wait', 'Buy the yen on 28 November at that day’s rate', `About $${f0(D.fx.kanda.atSpot)} if nothing moves`],
      ['Forward', `Agree today to buy the yen in November at ${KANDA.bankForward.toFixed(2)} yen a dollar`, `$${f0(kandaForward)}`],
      ['Buy now', 'Buy yen today and deposit them until November', `About $${f0(D.fx.kanda.atForward)} in November terms`],
      ['Dollar bill', 'Accept Kanda’s offer to be paid in dollars on the same day', `$${f0(KANDA.usd)}`],
    ] } },
    answer: [1, 2, 3],
    hints: ['For each choice ask: could a change in USD/JPY between now and November change what Lantern pays?'],
    solution: `The forward, buying now and the dollar bill all fix the cost; only waiting leaves it open. The forward costs 2,100,000 ÷ ${KANDA.bankForward.toFixed(2)} = $${f0(kandaForward)}, less than the $${f0(KANDA.usd)} Kanda asks for carrying the risk itself.`,
  },
];

export const independent = [
  {
    id: 'f13-fx-i1', type: 'num', kind: 'numerical',
    prompt: 'EUR/USD is 1.1200 at spot. One-year rates are 4.50% on dollars and 2.75% on euros (fictional). How many forward points does the one-year forward carry (points of 0.0001, to the nearest point)?',
    answer: 191, check: () => (1.12 * 1.045 / 1.0275 - 1.12) * 1e4, unit: 'points', places: 0, tol: 1,
    wrong: [{ value: -188, tol: 1.5, say: 'The ratio is upside down. The quote currency’s rate, the dollar’s, goes on top.' }, { value: 97, tol: 1, say: 'That is the six-month figure. Here T = 1.' }, { value: 196, tol: 0.5, say: 'That multiplies spot by the difference in rates. Divide by 1 + the euro rate as well.' }],
    solution: '1.12 × 1.045 ÷ 1.0275 = 1.1391. 1.1391 − 1.1200 = 0.0191, or 191 points: a forward premium on the euro.',
  },
  {
    id: 'f13-fx-i2', type: 'num', kind: 'numerical',
    prompt: 'EUR/USD is 1.1198/1.1202 and USD/JPY 139.97/140.03 (fictional). Another dealer sells euros at 156.50 yen. A trader takes $1,000,000 round the triangle: dollars to yen, yen to euros at that dealer, euros to dollars. What is the profit (to the nearest dollar)?',
    answer: 1_523, check: () => 1e6 * 139.97 / 156.5 * 1.1198 - 1e6, unit: '$', places: 0, tol: 2,
    wrong: [{ value: 1_917, tol: 3, say: 'That uses mid prices. The trader sells dollars at 139.97 and sells euros at 1.1198.' }, { value: 2_311, tol: 4, say: 'That uses the asks. The trader sells the base currency in both dollar pairs, so both trades are at the bid.' }],
    solution: 'Sell dollars at the bid: 1,000,000 × 139.97 = ¥139,970,000. Buy euros: ÷ 156.50 = €894,377. Sell euros at the bid: × 1.1198 = $1,001,523. It pays because the dealer’s ask, 156.50, is below the implied bid, 156.74.',
  },
  {
    id: 'f13-fx-i3', type: 'classify', kind: 'conceptual',
    prompt: 'Classify each exchange-rate arrangement.',
    items: ['A country has no money of its own and uses the US dollar', 'A law ties each unit of local currency to US dollars held in reserve', 'The central bank keeps the rate close to a target against the euro and could change the target', 'The central bank lets the rate drift along a path it steers', 'The rate moves all day with buying and selling, and the central bank sets interest rates with home inflation in mind'],
    categories: ['Hard peg', 'Soft peg', 'Floating'],
    answer: [0, 0, 1, 1, 2],
    feedback: { 0: 'Giving up a national currency is the hardest peg of all.', 1: 'This is a currency board, which the IMF counts as a hard peg.', 2: 'A peg that policy can change is a soft peg.', 3: 'Steering the rate along a path is a soft peg, even if the rate moves a little each day.', 4: 'The market sets the rate: floating.' },
    solution: 'Hard pegs: using another country’s currency, and a currency board. Soft pegs: a changeable target and a steered path. Floating: the market sets the rate and policy looks after inflation at home.',
  },
  {
    id: 'f13-fx-i4', type: 'mc', kind: 'applied',
    prompt: `Lantern bought €42,000 forward at ${W.bankForward.toFixed(4)}. In November the euro is at 1.06, and Hollis Avery, who owns part of Lantern, says: “The hedge lost us $${f0(W.forwardCost - 42_000 * 1.06)}. We should not have done it.” What is the best reply?`,
    options: [
      'The bank should refund the difference, because its forward rate turned out to be wrong',
      'Agreed: next time Lantern should wait and see where the euro goes before it hedges',
      'It removed a risk Lantern could not predict; judge it on what was known in May',
      'The hedge did not lose money, because a forward premium always means that the euro was expected to rise',
    ],
    answer: 2,
    feedback: { 0: 'The forward rate was never a forecast, so it cannot be “wrong” in this way. Both sides agreed to it.', 1: 'By the time you can see where the euro went, the risk has already happened and it is too late to hedge.', 3: 'The premium came from the difference in interest rates, not from an expected rise.' },
    solution: 'With hindsight waiting was cheaper. But at 1.18 the same hedge would have saved about $2,050, and in May nobody knew which would happen. The right test is whether removing the risk was worth about $64 on that day.',
  },
  {
    id: 'f13-fx-i5', type: 'num', kind: 'applied',
    prompt: 'Lantern hedges half of its €42,000 bill at 1.1312 and buys the rest at the November spot rate, which turns out to be 1.18. What does the bill cost in dollars (to the cent)?',
    answer: 48_535.2, check: () => 21_000 * 1.1312 + 21_000 * 1.18, unit: '$', places: 2, tol: 0.5,
    wrong: [{ value: 47_510.4, say: 'That is the cost if the whole bill is hedged.' }, { value: 49_560, say: 'That is the cost with no hedge at all.' }],
    solution: '€21,000 × 1.1312 = $23,755.20 and €21,000 × 1.18 = $24,780.00: $48,535.20 in all. Half the bill was hedged, so half of the swing remained.',
  },
  {
    id: 'f13-fx-i6', type: 'short', kind: 'applied',
    prompt: 'Write a note of about 120 words from Lantern’s bookkeeper to Ana Lim recommending how to handle the €42,000 bill due on 28 November 2031. Give the figures the file needs, say what the forward does and does not do, and say how the decision should be judged later.',
    rubric: [
      'States the exposure in dollars: about $47,040 at spot, and $2,520 for each 6 cents on the euro.',
      'Recommends a choice and gives its cost, comparing at least two alternatives.',
      'Says that the forward rate reflects interest rates and is not a forecast.',
      'Names one obligation or limit, such as having to buy the euros even if the order is cancelled.',
      'Says that the hedge should be judged by the risk it removed on the day, not by the November rate.',
    ],
    model: '“Ana, we owe Officine Varese €42,000 on 28 November: $47,040 at today’s rate, but each 6-cent move in the euro changes it by $2,520. I recommend Coastline’s forward at 1.1312, which fixes the cost at $47,510.40. That is about $64 more than buying the euros now and depositing them, and $390 less than the maker’s dollar price of $47,900. The forward rate is above today’s because dollar interest rates are higher than euro rates; it does not mean that the bank expects the euro to rise. We must buy the euros even if the order falls through, so please confirm that it is final. In November waiting may turn out to have been cheaper. That will not make this a mistake: we are paying a small sum to know the bill today.”',
    solution: 'A good note gives the size of the risk, one recommendation with its cost, the condition attached to it and the test by which it should be judged.',
  },
];

export const check = [
  {
    id: 'f13-fx-k1', type: 'mc', kind: 'conceptual',
    prompt: 'EUR/USD moves from 1.12 to 1.18. What has happened?',
    options: ['The dollar has strengthened, because the number is higher', 'The euro has strengthened against the dollar', 'The euro has weakened, because each dollar now buys more euros', 'Nothing yet, until the forward rate moves as well'],
    answer: 1,
    feedback: { 0: 'The number is the price of the euro, the base currency. A higher number means a dearer euro.', 2: 'Each dollar buys fewer euros: 1 ÷ 1.18 = €0.85, down from €0.89.', 3: 'The spot rate is the price today; it has changed whatever the forward does.' },
    solution: 'The base currency, the euro, now costs $1.18 instead of $1.12: it has strengthened, and bills in euros cost a US buyer more.',
  },
  {
    id: 'f13-fx-k2', type: 'num', kind: 'numerical',
    prompt: 'A Boston hotel (fictional) receives €80,000 from a European tour company and sells the euros at a quote of EUR/USD 1.1198/1.1202. How many dollars does it receive?',
    answer: 89_584, check: () => 80_000 * 1.1198, unit: '$', places: 0, tol: 1,
    wrong: [{ value: 89_616, say: 'That is the ask. The hotel is selling the base currency, so it gets the bid.' }, { value: 71_441, tol: 30, say: 'Multiply: the rate is dollars per euro.' }],
    solution: '80,000 × 1.1198 = $89,584.',
  },
  {
    id: 'f13-fx-k3', type: 'num', kind: 'numerical',
    prompt: 'GBP/USD is 1.3000 at spot. Yearly interest rates are 4.50% on dollars and 4.00% on pounds (fictional). Using simple interest, what is the three-month forward rate (4 decimals)?',
    answer: 1.3016, check: () => 1.3 * (1 + 0.045 * 0.25) / (1 + 0.04 * 0.25), unit: '', places: 4, tol: 0.0001,
    wrong: [{ value: 1.2984, tol: 0.0001, say: 'The ratio is upside down: the quote currency’s rate, the dollar’s, goes on top.' }, { value: 1.3063, tol: 0.0002, say: 'That uses a full year of interest. Three months is T = 0.25.' }],
    solution: '1.3000 × 1.01125 ÷ 1.0100 = 1.3016.',
  },
  {
    id: 'f13-fx-k4', type: 'mc', kind: 'conceptual',
    prompt: 'The six-month forward price of the euro is 97 points above spot. Which reading is right?',
    options: ['Dollar interest rates are above euro rates', 'Dealers expect the euro to rise by 97 points', 'The euro is overvalued at today’s spot rate', 'Euro interest rates are above dollar rates'],
    answer: 0,
    feedback: { 1: 'The points come from two interest rates. They would be the same if dealers expected the euro to fall.', 2: 'A forward premium says nothing about whether the spot rate is too high.', 3: 'The other way round: the currency with the lower interest rate is at the premium.' },
    solution: 'Someone holding euros earns less interest than someone holding dollars. The higher forward price of the euro makes up the difference.',
  },
  {
    id: 'f13-fx-k5', type: 'mc', kind: 'applied',
    prompt: 'At 9 a.m. a German bank pays €5 million for dollars due later that day in New York. At noon, before any dollars arrive, the other bank is closed by its regulator. (All fictional.) Which risk has the German bank met, and what would have prevented it?',
    options: [
      'Transaction exposure; a forward contract for the same amount and date',
      'The bid-ask spread; asking several dealers for a price before the trade',
      'Settlement risk; making each payment final only if the other is',
      'Exchange-rate risk; agreeing the trade under a floating rate instead of a pegged one, so that both sides share it',
    ],
    answer: 2,
    feedback: { 0: 'The rate was already fixed. The problem is that one side paid and the other did not.', 1: 'The spread is a small, known cost. Here the whole €5 million is at stake.', 3: 'No change in the rate caused this loss, and the regime would not have changed it.' },
    solution: 'This is settlement risk, as in the Herstatt case of 1974. Payment versus payment, used by CLS Bank, prevents it: neither payment is final without the other.',
  },
  {
    id: 'f13-fx-k6', type: 'num', kind: 'applied',
    prompt: 'A US university (fictional) owes a Japanese publisher ¥30,000,000 in six months. If USD/JPY moves from 140 to 130, how many more dollars will the bill cost (to the nearest dollar)?',
    answer: 16_484, check: () => 30_000_000 / 130 - 30_000_000 / 140, unit: '$', places: 0, tol: 2,
    wrong: [{ value: -16_484, tol: 2, say: 'A lower USD/JPY means a stronger yen, so a yen bill costs more dollars, not fewer.' }, { value: 15_306, tol: 10, say: 'You applied a 7.1% change to the first figure. Convert at each rate and subtract.' }],
    solution: '30,000,000 ÷ 130 = $230,769 and ÷ 140 = $214,286: $16,484 more (from unrounded figures). The dollar buys fewer yen, so the bill costs more.',
  },
];
