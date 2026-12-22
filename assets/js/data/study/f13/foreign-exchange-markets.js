// foreign-exchange-markets.js — F13 · Foreign-exchange markets. Content only; exercises are in
// foreign-exchange-markets.ex.js. Figures from case.js: FX (spot, quotes, rates, varese, kanda), RATE_CONVENTION and
// DERIVED.fx, computed with core/institutions.js. Facts defined here because the case lacks them (all fictional): the
// dollar price Officine Varese offers for the same machines (VARESE_USD) and the €1 million swap in “Spot, forward and
// swap”. Real figures: BIS (30 September 2025; 15 June 2026), New York Fed (2025) and IMF (30 April 2026), dated in the text.
import { FX, RATE_CONVENTION, DERIVED as D } from './case.js?v=51';

const f0 = (x) => Math.round(x).toLocaleString('en-US');
const fx = (x, d) => x.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const f2 = (x) => fx(x, 2), r4 = (x) => x.toFixed(4), r2 = (x) => x.toFixed(2);

const pc = (x, d = 2) => (x * 100).toFixed(d);

const S = FX.spot, R = FX.rates, T = FX.T, Q = FX.quotes, V = FX.varese, K = FX.kanda, X = D.fx, W = X.varese, F = X.forwards;
const cross = X.impliedCross, A = X.arbitrage;
/** Fictional, defined here: Officine Varese’s price in dollars for the same machines, payable on the same day. */
export const VARESE_USD = 47_900;
const buyNow = V.amount * Q.eurUsd.ask, sellNow = V.amount * Q.eurUsd.bid;
const growUsd = 1 + R.usd * T, growEur = 1 + R.eur * T;
const move = V.later[2] - V.later[1], swing = V.amount * move;
const [low, , high] = V.later.map((s) => V.amount * s);
const askExtra = W.eurosNow * (Q.eurUsd.ask - S.eurUsd) * growUsd;
const kandaBid = K.amount / Q.usdJpy.bid;
const swap = { euros: 1_000_000 }; swap.now = swap.euros * S.eurUsd; swap.back = swap.euros * +r4(F.eurUsd.forward);
const IMF = { hard: 27, soft: 92, other: 11, floating: 65 }, imfTotal = IMF.hard + IMF.soft + IMF.other + IMF.floating;
const ways = [
  ['Do nothing: buy euros in November', V.later.map((s) => V.amount * s)],
  [`Coastline’s forward at ${r4(W.bankForward)}`, V.later.map(() => W.forwardCost)],
  ['Buy euros now and deposit them', V.later.map(() => W.moneyMarketCost)],
  ['Ask to be billed in dollars', V.later.map(() => VARESE_USD)],
];

export default {
  slug: 'foreign-exchange-markets',
  title: 'Foreign-exchange markets',
  blurb: 'Read a currency quote, deal on the right side of it, work out cross rates and forward rates, and decide how Lantern should pay a €42,000 bill due in six months.',
  status: 'reviewed',
  objectives: [
    'Convert between currencies, naming the base currency and the side of the quote on which the customer deals.',
    'Calculate a cross rate with its bid and ask, and test whether a triangular trade earns anything after spreads.',
    'Calculate a forward rate and its forward points from two interest rates, using simple interest for part of a year.',
    'Compare four ways of handling a payment in a foreign currency, and judge a hedge by the risk it removed when it was made.',
    'Explain settlement risk, and describe how fixed, managed and floating exchange rates differ.',
  ],
  prerequisites: [
    { lesson: 'f00/market-participants', why: 'Dealers, the bid, the ask and the spread were introduced there.' },
    { lesson: 'f00/interest-and-inflation', why: 'Forward rates come from the interest rates of two currencies.' },
    { lesson: 'f00/decision-principles', why: 'Triangular arbitrage applies the law of one price.' },
  ],
  case: 'lantern',

  concept: [
    { case: `On Friday 30 May 2031 Ana Lim, founder of Lantern Coffee & Catering, orders €${f0(V.amount)} of ${V.what}. The maker, Officine Varese in Italy, wants its money on Friday 28 November. Lantern earns dollars. At today’s exchange rate the bill is $${f0(W.atSpot)}, but nobody knows today’s rate for November. Coastline Bank offers to fix it now at a slightly higher price. (Lantern, its suppliers, its bank and every 2031 rate here are fictional.)` },
    { p: 'Two questions follow: what is the risk, and what does it cost to remove it? Both start with reading an exchange rate correctly, which is where most mistakes are made.' },
    { h: 'An exchange rate is a price' },
    { p: `The <g>spot exchange rate</g> is the price of one currency in another for settlement now. Quotes name a pair. In EUR/USD ${r4(S.eurUsd)} the first currency, the euro, is the <g>base currency</g>: the thing being priced. The second, the dollar, is the quote currency: the money it is priced in. So one euro costs $${r4(S.eurUsd)}, just as one bag of coffee might cost $18.` },
    { p: `In USD/JPY ${r2(S.usdJpy)} the base is the dollar: one dollar costs ${r2(S.usdJpy)} yen. The same dollar is the pricing money in one pair and the thing priced in the other, so “the rate went up” means nothing until you name the base. If EUR/USD rises, the euro has strengthened and the dollar weakened. If USD/JPY rises, the dollar has strengthened.` },
    { list: [
      `<b>From base to quote currency, multiply.</b> €${f0(V.amount)} × ${r4(S.eurUsd)} = $${f0(W.atSpot)}.`,
      `<b>From quote to base currency, divide.</b> Kanda Ceramics (fictional) bills Lantern ¥${f0(K.amount)} for cups: ¥${f0(K.amount)} ÷ ${r2(S.usdJpy)} = $${f0(X.kanda.atSpot)}.`,
      `<b>To turn a quote round, take 1 ÷ the rate.</b> One dollar buys 1 ÷ ${r4(S.eurUsd)} = €${r4(1 / S.eurUsd)}.`,
    ] },
    { callout: 'key', title: 'Before any calculation', html: 'Say three things aloud: which currency is the base, which currency you have, and which you need. Then check the size of the answer: a euro is worth a little more than a dollar here, so the dollar figure must be a little larger than the euro figure.' },
    { h: 'The largest market' },
    { p: 'Currencies trade <b>over the counter</b>: there is no central exchange, only dealers (mostly large banks) quoting prices to each other and to customers. The Bank for International Settlements (BIS) surveys the market every three years. Its latest survey, published on 30 September 2025 with preliminary figures, put turnover in April 2025 at $9.6 trillion a day; the BIS’s <a href="https://www.bis.org/publ/qtrpdf/r_qt2512_foreword.htm">December 2025 review</a> uses $9.5 trillion. The shares below come from the September figures. The US dollar was on one side of 89% of trades. Dealers trading with each other made up 46% of turnover, other financial institutions 50%, and non-financial customers, the group Lantern belongs to, about 5%. April 2025 was also a busy month, after US tariff announcements unsettled the dollar, so read the figure as one month’s snapshot.' },
  ],

  theory: [
    { h: 'Two prices, and which one is yours' },
    { p: `A <g>dealer</g> quotes two prices, a <g>bid</g> and an ask, and both are for the <b>base</b> currency. Take EUR/USD ${r4(Q.eurUsd.bid)}/${r4(Q.eurUsd.ask)}. The dealer buys euros at ${r4(Q.eurUsd.bid)} and sells them at ${r4(Q.eurUsd.ask)}. The customer is on the other side: sell euros at the bid, buy euros at the ask. You always get the worse of the two prices.` },
    { table: { caption: 'Which side does the customer deal on?', head: ['The customer', 'In the pair', 'Deals at', 'Result'], align: ['l', 'l', 'l', 'r'],
      rows: [
        [`Lantern buys €${f0(V.amount)} with dollars`, 'Buys the base (EUR/USD)', `Ask, ${r4(Q.eurUsd.ask)}`, `Pays $${f2(buyNow)}`],
        [`An exporter sells €${f0(V.amount)} for dollars`, 'Sells the base (EUR/USD)', `Bid, ${r4(Q.eurUsd.bid)}`, `Gets $${f2(sellNow)}`],
        [`Lantern buys ¥${f0(K.amount)} with dollars`, 'Sells the base (USD/JPY)', `Bid, ${r2(Q.usdJpy.bid)}`, `Pays $${f2(kandaBid)}`],
      ], note: 'Fictional quotes of 30 May 2031. In the third row Lantern is buying yen, but what the dealer’s quote prices is the dollar, and Lantern is selling dollars: it gets the bid.' } },
    { p: `The gap between the first two rows, $${f2(buyNow - sellNow)}, is the <g>bid-ask spread</g> in money. Dealers count small moves in <b>points</b> (or pips): 0.0001 for most pairs and 0.01 for pairs quoted in yen. The euro spread here is ${((Q.eurUsd.ask - Q.eurUsd.bid) * 1e4).toFixed(0)} points. A small customer usually faces a much wider one. A payment card that adds ${(V.cardMarkup * 100).toFixed(0)}% to the market rate would cost Lantern $${f0(W.card)} on this bill at today’s rate.` },

    { h: 'Cross rates' },
    { p: `A <g>cross rate</g> is the rate between two currencies worked out through a third, usually the dollar. EUR/USD is dollars per euro and USD/JPY is yen per dollar. Multiply and the dollars cancel: ${r4(S.eurUsd)} × ${r2(S.usdJpy)} = ${r2(X.eurJpy)} yen per euro. These are <b>mid prices</b>, halfway between bid and ask, and nobody deals at them.` },
    { p: `With two-way quotes, follow the customer. Selling euros for yen through the dollar means selling euros at the bid, ${r4(Q.eurUsd.bid)}, then selling dollars at the bid, ${r2(Q.usdJpy.bid)}: ${r2(cross.bid)} yen a euro. Buying euros with yen means the ask twice: ${r4(Q.eurUsd.ask)} × ${r2(Q.usdJpy.ask)} = ${r2(cross.ask)}. So the implied quote is EUR/JPY ${r2(cross.bid)}/${r2(cross.ask)}. If both rates had the dollar as the base, you would divide one by the other instead, so write the units out each time.` },

    { h: 'Triangular arbitrage' },
    { p: `Suppose a dealer quotes EUR/JPY directly at a price that disagrees with the implied one. <g>Triangular arbitrage</g> goes round three currencies and ends with more than it started with. By the <g>law of one price</g> such gaps should not last, because the trades that exploit them also close them: buying euros with dollars and selling them for yen pushes the direct euro–yen price down.` },
    { figure: { svg: `<svg viewBox="0 0 640 300" xmlns="http://www.w3.org/2000/svg" font-family="inherit" font-size="13"><defs><marker id="fx-arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L8 4 L0 8 Z" fill="var(--series-1)"/></marker></defs><g fill="none" stroke="var(--rule-strong)" stroke-width="1.4"><rect x="30" y="218" width="120" height="44" rx="5"/><rect x="260" y="30" width="120" height="44" rx="5"/><rect x="490" y="218" width="120" height="44" rx="5"/></g><g fill="currentColor" text-anchor="middle" font-weight="600"><text x="90" y="245">Dollars</text><text x="320" y="57">Euros</text><text x="550" y="245">Yen</text></g><g stroke="var(--series-1)" stroke-width="2" fill="none" marker-end="url(#fx-arrow)"><path d="M110 218 L270 76"/><path d="M370 74 L530 216"/><path d="M490 240 L152 240"/></g><g fill="currentColor"><text x="174" y="128" text-anchor="end">1. Buy euros at the ask</text><text x="174" y="146" text-anchor="end">÷ ${r4(Q.eurUsd.ask)}</text><text x="466" y="128">2. Sell euros at the bid</text><text x="466" y="146">× ${r2(Q.eurJpyOff)}</text><text x="320" y="264" text-anchor="middle">3. Buy dollars at the ask</text><text x="320" y="282" text-anchor="middle">÷ ${r2(Q.usdJpy.ask)}</text></g></svg>`,
      caption: `One way round the triangle when a dealer bids ${r2(Q.eurJpyOff)} yen a euro. At every step the trader accepts a dealer’s price: the ask to buy the base currency, the bid to sell it. (Fictional quotes.)`,
      alt: `A triangle of three boxes: dollars bottom left, euros at the top, yen bottom right. Arrow 1 from dollars to euros: buy euros at the ask, divide by ${r4(Q.eurUsd.ask)}. Arrow 2 from euros to yen: sell euros at the bid, multiply by ${r2(Q.eurJpyOff)}. Arrow 3 from yen back to dollars: buy dollars at the ask, divide by ${r2(Q.usdJpy.ask)}.` } },
    { p: `Spreads decide whether the trip pays. Going round this way earns something only if the dealer’s <b>bid</b> for euros is above the implied <b>ask</b>, ${r2(cross.ask)}. Going the other way pays only if the dealer’s ask is below the implied bid, ${r2(cross.bid)}. A direct price between the two offers nothing, even though it differs from ${r2(X.eurJpy)}. The second worked example does the arithmetic. In practice computers watch these gaps, so a customer who thinks they have found one has usually compared stale prices, or mid prices nobody will deal at.` },

    { h: 'Spot, forward and swap' },
    { p: 'The survey definitions used by the Federal Reserve Bank of New York in 2025 separate three deals by when the money moves. A <b>spot</b> deal settles within two business days. An <b>outright forward</b> fixes a rate today for an exchange more than two business days ahead (it is a <g>forward contract</g> on a currency). An <g>FX swap</g> is two exchanges agreed together: the currencies are swapped on one date and swapped back on a later one, at a rate also fixed today.' },
    { p: `Why would anyone want a swap? Picture a European business (fictional) with €${f0(swap.euros)} to spare that needs dollars for six months. It sells the euros spot at ${r4(S.eurUsd)} for $${f0(swap.now)} and agrees to buy them back at ${r4(F.eurUsd.forward)}, for $${f0(swap.back)}. It has borrowed dollars against euros and has no currency risk, because both rates are fixed. The extra $${f0(swap.back - swap.now)} is the difference between dollar and euro interest. Banks and funds use swaps in this way all the time, mostly for a week or less, and swaps, not spot deals, are the largest part of the market: 42% of turnover in April 2025, against 31% for spot and 19% for outright forwards (BIS).` },

    { h: 'Where the forward rate comes from' },
    { p: `A forward rate is not the bank’s guess about November. It is today’s spot rate adjusted for the interest the two currencies earn until then. One-year rates on 30 May 2031 (fictional) are ${pc(R.usd)}% on dollars and ${pc(R.eur)}% on euros, and November is half a year away. Anyone who holds euros instead of dollars earns less interest; the forward price of the euro is higher by just enough to make up for it.` },
    { math: String.raw`F = S \times \frac{1 + r_{\text{USD}}\,T}{1 + r_{\text{EUR}}\,T} = ${r4(S.eurUsd)} \times \frac{${growUsd.toFixed(4)}}{${growEur.toFixed(5)}} = ${r4(F.eurUsd.forward)}` },
    { p: `The difference from spot, ${f0(F.eurUsd.points)} points, is quoted as <g>forward points</g>. The euro is at a <g>forward premium</g> (it costs more for November than for today) and the dollar is at a forward discount: the currency with the higher interest rate is always the one at the discount. The next lesson, “Exchange-rate parity”, shows why any other price would hand traders a profit, and how far real markets depart from it.` },
    { callout: 'note', title: 'Simple interest for part of a year', html: RATE_CONVENTION },
    { table: { caption: 'Six-month forward rates, 30 May 2031 (fictional)', head: ['Pair', 'Spot', 'Interest: base', 'Interest: quote', 'Forward', 'Points'], align: ['l', 'r', 'r', 'r', 'r', 'r'],
      rows: [
        ['EUR/USD', r4(S.eurUsd), `${pc(R.eur)}%`, `${pc(R.usd)}%`, r4(F.eurUsd.forward), `+${f0(F.eurUsd.points)}`],
        ['USD/JPY', r2(S.usdJpy), `${pc(R.usd)}%`, `${pc(R.jpy)}%`, r2(F.usdJpy.forward), `−${f0(-F.usdJpy.points)}`],
        ['EUR/JPY', r2(X.eurJpy), `${pc(R.eur)}%`, `${pc(R.jpy)}%`, r2(F.eurJpy.forward), `−${f0(-F.eurJpy.points)}`],
      ], note: `Points of 0.0001 for EUR/USD and 0.01 for the yen pairs. The forward cross rate agrees with the other two: multiply the unrounded EUR/USD and USD/JPY forwards and you get ${r2(F.eurJpy.forward)} (the rounded ones give 155.84).` } },

    { h: 'Transaction exposure and four ways to deal with it' },
    { p: `<g>Transaction exposure</g> is the risk that a payment already agreed in a foreign currency will be worth more or less in your own by the time it is settled. Lantern’s began when Ana signed the order. Each 6-cent move in the euro changes the bill by €${f0(V.amount)} × 0.06 = $${f0(swing)}. Lantern has four choices.` },
    { ol: [
      `<b>Do nothing</b> and buy euros in November. The cost is unknown: $${f0(low)} if the euro is at ${r2(V.later[0])}, $${f0(high)} at ${r2(V.later[2])}.`,
      `<b>Buy euros forward.</b> Coastline quotes ${r4(W.bankForward)}, the parity rate plus ${f0(V.bankMargin * 1e4)} points. The cost is fixed at €${f0(V.amount)} × ${r4(W.bankForward)} = $${f2(W.forwardCost)}, and no money moves until November.`,
      `<b>Buy the euros now</b> and deposit them until November (a <g>money-market hedge</g>). Lantern needs €${f0(V.amount)} ÷ ${growEur.toFixed(5)} = €${f2(W.eurosNow)} today, which costs $${f2(W.dollarsNow)}. That money could have earned six months of dollar interest instead, so the cost in November terms is $${f2(W.dollarsNow)} × ${growUsd.toFixed(4)} = $${f0(W.moneyMarketCost)}. (This uses the mid rate; buying at the ask, ${r4(Q.eurUsd.ask)}, adds about $${f0(askExtra)}.)`,
      `<b>Ask for a dollar bill.</b> Officine Varese offers $${f0(VARESE_USD)}, payable the same day. The risk has not vanished: the maker now carries it, and has priced it.`,
    ] },
    { p: `Choices 2 and 3 fix the same exchange in two ways, so their gap, $${f0(W.bankFee)}, measures Coastline’s margin over the mid-rate calculation. It can still be worth paying, since a small business rarely earns the full market rate on a euro deposit or borrows dollars at ${pc(R.usd)}%. The forward has conditions of its own. It is an obligation, so Lantern must buy the euros even if the machines never arrive, and Coastline will want to know that Lantern can pay.` },
    { callout: 'warn', title: 'Judge a hedge on the day it was made', html: `If the euro falls to ${r2(V.later[0])}, the forward will have cost $${f0(W.forwardCost - low)} more than waiting. If it rises to ${r2(V.later[2])}, the forward will have saved $${f0(high - W.forwardCost)}. Neither outcome says whether hedging was right. On 30 May the question was whether paying about $${f0(W.bankFee)} was worth removing a swing of thousands of dollars from a bill Lantern had to pay. Fire insurance is not a mistake in a year without a fire.` },

    { h: 'Settlement risk' },
    { p: 'A currency trade has two payments, often in different time zones. If you pay first and the other side fails before paying you, you can lose the whole amount, not merely the change in the rate. The classic case is Bankhaus Herstatt, a German bank closed on 26 June 1974 at 3.30 p.m. Frankfurt time. Its trading partners had already paid it Deutsche marks and had not yet received their dollars in New York. The Basel Committee on Banking Supervision was set up at the end of that year.' },
    { p: 'The main defence is <b>payment versus payment</b>: neither payment becomes final unless the other does. CLS Bank, which opened in 2002, settles trades this way in 18 currencies (June 2026). The BIS estimates that in April 2025 about 10% of daily settlement obligations, over $1.4 trillion, were still fully exposed. That figure uses a new method, so it should not be compared with the results of the 2019 and 2022 surveys.' },

    { h: 'Fixed, floating and in between' },
    { p: 'Whether a rate moves freely is a policy choice. The International Monetary Fund (IMF) classifies countries by what they are seen to do, not by what they announce.' },
    { table: { caption: 'Exchange-rate arrangements in practice, 30 April 2026 (IMF, preliminary)', head: ['Group', 'How it works', 'Examples', 'Number'], align: ['l', 'l', 'l', 'r'],
      rows: [
        ['Hard peg', 'Uses another country’s currency, or ties its own to one by law (a currency board)', 'Ecuador, Hong Kong SAR', String(IMF.hard)],
        ['Soft peg', 'Holds or steers the rate against a currency or basket, and can change it', 'Denmark, Saudi Arabia, China', String(IMF.soft)],
        ['Other managed', 'Steered without a clear pattern', '—', String(IMF.other)],
        ['Floating', 'Set mainly by the market', 'Japan, Britain, Brazil', String(IMF.floating)],
      ], foot: [['Total', '', '', String(imfTotal)]], note: 'Euro-area countries are counted one by one, as floating. Group totals add up the IMF’s ten detailed categories.' } },
    { p: 'To hold a peg, the central bank must stand ready to buy its own currency with foreign reserves when the market wants to sell, or to raise interest rates. Supporters of fixed rates stress certainty: trade, loans and prices can be planned, and a country with a history of high inflation borrows the discipline of a steadier currency. Supporters of floating rates stress freedom: interest rates can serve conditions at home, the currency absorbs shocks, and there is no peg for speculators to attack. For a business, the lesson is practical. A peg makes daily moves small, but it does not make the risk zero, because pegs are sometimes changed, and then the move is large.' },
  ],

  formulas: [
    { id: 'fx-cross-rate', name: 'Cross rate',
      tex: String.raw`\frac{C}{A} = \frac{B}{A} \times \frac{C}{B}`,
      where: [[String.raw`\dfrac{C}{A}`, 'Units of currency C per unit of A (the pair A/C)', 'C per A'], [String.raw`\dfrac{B}{A}`, 'Units of B per unit of A (the pair A/B)', 'B per A'], [String.raw`\dfrac{C}{B}`, 'Units of C per unit of B (the pair B/C)', 'C per B']],
      assumptions: 'B is the quote currency of one pair and the base of the other. For a customer selling A, use both bids; for one buying A, both asks.',
      note: 'If B is the base (or the quote currency) of both pairs, divide instead.' },
    { id: 'fx-forward-rate', name: 'Forward rate (simple interest)',
      tex: String.raw`F = S \times \frac{1 + r_q T}{1 + r_b T}`,
      where: [['F', 'Forward rate, in quote currency per unit of base', ''], ['S', 'Spot rate, quoted the same way', ''], ['r_q', 'Yearly interest rate on the quote currency', 'decimal'], ['r_b', 'Yearly interest rate on the base currency', 'decimal'], ['T', 'Time to delivery', 'years']],
      assumptions: 'Money-market (simple) interest for part of a year; the same borrowing and lending rates; no spreads.',
      note: 'The quote currency’s rate goes on top. If it is the higher rate, F is above S.' },
    { id: 'fx-forward-points', name: 'Forward points',
      tex: String.raw`\text{Points} = \frac{F - S}{\text{size of one point}}`,
      where: [['F', 'Forward rate', ''], ['S', 'Spot rate', ''], [String.raw`\text{size of one point}`, '0.0001 for most pairs, 0.01 for pairs quoted in yen', '']],
      assumptions: 'Positive points mean the base currency is at a forward premium.' },
  ],

  examples: [
    { level: 'simple', title: 'A euro–yen quote through the dollar', fictional: true,
      setup: `A Dutch homeware importer (fictional) has euros and needs yen. Its bank quotes EUR/USD ${r4(Q.eurUsd.bid)}/${r4(Q.eurUsd.ask)} and USD/JPY ${r2(Q.usdJpy.bid)}/${r2(Q.usdJpy.ask)}. What two-way EUR/JPY quote do these imply, and how many yen does €100,000 buy?`,
      steps: [
        `Units: dollars per euro × yen per dollar = yen per euro. The dollar is the quote currency of one pair and the base of the other, so multiply.`,
        `The importer sells euros, the base of EUR/USD: it gets the bid, ${r4(Q.eurUsd.bid)} dollars a euro. It then sells those dollars, the base of USD/JPY: the bid again, ${r2(Q.usdJpy.bid)}. Implied bid: ${r4(Q.eurUsd.bid)} × ${r2(Q.usdJpy.bid)} = ${r2(cross.bid)}.`,
        `A customer going the other way buys dollars and then euros, at both asks: ${r4(Q.eurUsd.ask)} × ${r2(Q.usdJpy.ask)} = ${r2(cross.ask)}.`,
        `€100,000 × ${r4(Q.eurUsd.bid)} = $${f0(100_000 * Q.eurUsd.bid)}; $${f0(100_000 * Q.eurUsd.bid)} × ${r2(Q.usdJpy.bid)} = ¥${f0(100_000 * cross.bid)}.`,
      ],
      answer: `EUR/JPY ${r2(cross.bid)}/${r2(cross.ask)}; €100,000 buys ¥${f0(100_000 * cross.bid)}.`,
      interpretation: `The implied spread, ${f0((cross.ask - cross.bid) * 100)} yen points, is wider than either spread alone suggests because the customer pays both. If a dealer quotes EUR/JPY directly at a tighter price, the direct deal is better.` },
    { level: 'challenging', title: 'Round the triangle, with spreads', fictional: true,
      setup: `With the same quotes, a dealer bids ${r2(Q.eurJpyOff)} yen for euros. A trader starts with $1,000,000. What does the round trip earn? What if the bid were ${r2(Q.eurJpyFair)}? (Amounts are carried unrounded.)`,
      steps: [
        `Direction: the dealer pays more yen for euros than the implied ${r2(cross.ask)}, so sell euros to that dealer. The trader must first buy euros with dollars.`,
        `Buy euros at the EUR/USD ask: $1,000,000 ÷ ${r4(Q.eurUsd.ask)} = €${f2(A.steps[0].amount)}.`,
        `Sell them at the dealer’s bid: × ${r2(Q.eurJpyOff)} = ¥${f0(A.steps[1].amount)}.`,
        `Buy dollars with the yen. The dollar is the base of USD/JPY, so pay the ask: ÷ ${r2(Q.usdJpy.ask)} = $${f2(A.end)}. Profit: $${f0(A.profit)}, or ${pc(A.profit / 1e6)}%.`,
        `At a bid of ${r2(Q.eurJpyFair)}, the same trip ends with $${f0(X.noArbitrage.end)}: a loss of $${f0(-X.noArbitrage.profit)}. The bid is below the implied ask, ${r2(cross.ask)}, so there is no trade.`,
      ],
      answer: `+$${f0(A.profit)} at ${r2(Q.eurJpyOff)}; −$${f0(-X.noArbitrage.profit)} at ${r2(Q.eurJpyFair)}.`,
      interpretation: `Compare mid prices alone, ${r2(Q.eurJpyOffMid)} against ${r2(X.eurJpy)}, and the trip seems to earn $${f0(X.arbitrageAtMids.profit)}. The spreads take $${f0(X.arbitrageAtMids.profit - A.profit)} of that. A gap smaller than the spreads is a quotation, not an opportunity.` },
    { level: 'applied', title: 'Four ways to pay Officine Varese', fictional: true,
      setup: `Lantern owes €${f0(V.amount)} on 28 November 2031. The table shows what each choice costs in November dollars if the euro is then at ${V.later.map(r2).join(', ')}. Which should Ana choose?`,
      table: { head: ['Choice', ...V.later.map((s) => `Euro at ${r2(s)}`)], align: ['l', 'r', 'r', 'r'], rows: ways.map(([n, c]) => [n, ...c.map((x) => `$${f0(x)}`)]) },
      steps: [
        `Do nothing: €${f0(V.amount)} × the November rate. The three outcomes run from $${f0(low)} to $${f0(high)}, a range of $${f0(high - low)}.`,
        `Forward: €${f0(V.amount)} × ${r4(W.bankForward)} = $${f2(W.forwardCost)} whatever happens. That is $${f0(W.forwardCost - W.atSpot)} above today’s spot cost, but $${f0(W.moneyMarketCost - W.atSpot)} of it is the interest difference, not a charge; Coastline’s margin is the other $${f0(W.bankFee)}.`,
        `Buy euros now: €${f2(W.eurosNow)} × ${r4(S.eurUsd)} = $${f2(W.dollarsNow)} today, or × ${growUsd.toFixed(4)} = $${f0(W.moneyMarketCost)} in November terms. Cheapest of the fixed choices on paper, but it ties up $${f0(W.dollarsNow)} for six months and assumes Lantern gets the full ${pc(R.eur)}% on euros.`,
        `Dollar bill: $${f0(VARESE_USD)}, which is $${f0(VARESE_USD - W.forwardCost)} more than the forward for the same certainty.`,
      ],
      answer: `Take Coastline’s forward: $${f2(W.forwardCost)}, fixed today.`,
      interpretation: `The forward removes the whole swing for about $${f0(W.bankFee)}, keeps Lantern’s cash free until November and beats the dollar bill. It is not a bet that the euro will rise: it is the right choice even if the rate is equally likely to move either way. If the order could still be cancelled, Lantern should wait to hedge until it is firm, or hedge only the part that is certain.` },
  ],

  demo: [
    { widget: 'fx-exposure', intro: 'Move the November spot rate and the share hedged. Watch the hedged line flatten as the share rises, and notice that it crosses the unhedged line at the forward rate, whatever the share.' },
    { widget: 'fx-triangle', intro: 'Move the dealer’s euro–yen price. Find the band in which neither direction round the triangle makes money, then widen the dealer’s spread.' },
  ],

  mistakes: [
    { title: 'Dividing when you should multiply', html: `¥${f0(K.amount)} × ${f0(S.usdJpy)} would make a box of cups cost $294 million. Name the base currency first: from base to quote, multiply; from quote to base, divide. Then ask whether the size makes sense.` },
    { title: 'Dealing on the wrong side of the quote', html: 'Bid and ask are the dealer’s prices for the base currency. A customer buying the base pays the ask; one selling it gets the bid. When you buy yen with dollars at a USD/JPY quote, you are selling the base, so your price is the bid.' },
    { title: 'Reading the forward rate as a forecast', html: `The euro’s ${f0(F.eurUsd.points)}-point premium comes from two interest rates, ${pc(R.usd)}% and ${pc(R.eur)}%. It would be the same if every trader expected the euro to fall.` },
    { title: 'Judging a hedge by the later spot rate', html: `If the euro ends at ${r2(V.later[0])}, someone will say the forward “lost” $${f0(W.forwardCost - low)}. Hindsight can always find a cheaper choice. Judge the decision by what was known on the day: the size of the risk, what Lantern could afford to lose and the price of certainty.` },
    { title: 'Building a cross rate from mid prices alone', html: `Mid prices give ${r2(X.eurJpy)}, a rate at which nobody will deal. Use both bids or both asks, and call a gap an arbitrage only if it survives the spreads.` },
  ],

  application: [
    { p: `<b>What Ana decides.</b> Ana takes Coastline’s forward for the whole €${f0(V.amount)}. The order is signed, the date is fixed and the amount is certain, so a full hedge matches the exposure. Ana writes the reason in the file on the day: “Removes a $${f0(swing)} swing for each 6 cents on the euro; cost about $${f0(W.bankFee)} over the parity rate.” In November nobody will need to argue about whether the euro went the right way.` },
    { p: `<b>A rule instead of a debate.</b> Businesses with regular foreign bills usually write a short policy, so that hedging does not depend on who feels strongly about the dollar that week. Lantern’s might say: hedge signed commitments above $10,000; leave smaller ones; never hedge more than is owed; ask two providers for a quote and compare each with the parity rate. The third part matters most. Buying €60,000 forward against a €${f0(V.amount)} bill is not a bigger hedge but a bet on €${f0(60_000 - V.amount)}.` },
    { p: `<b>Comparing providers.</b> “No commission” tells you nothing if the rate is poor. Convert every offer into total dollars for the same euros on the same day, and measure the gap from a benchmark: the mid rate for a spot payment, the parity forward for a later one. Against today’s mid rate, a ${(V.cardMarkup * 100).toFixed(0)}% card mark-up costs $${f0(W.card)}. Against the parity forward, Coastline’s margin is $${f0(W.bankFee)}.` },
    { p: `<b>The yen bill is smaller but works the other way.</b> Kanda’s ¥${f0(K.amount)} costs $${f0(X.kanda.atSpot)} at spot and ¥${f0(K.amount)} ÷ ${F.usdJpy.forward.toFixed(3)} = $${f0(X.kanda.atForward)} at the parity forward. Yen interest rates are below dollar rates, so the yen, like the euro, is at a forward premium, and buying it ahead costs a little more than spot. The USD/JPY forward is <i>lower</i> than spot because the dollar, its base, is the currency at a discount.` },
    { case: 'Ana now has a fixed bill and a new question. If the forward is not a forecast, what is? The next lesson, “Exchange-rate parity”, compares three theories of what the euro should be worth.' },
  ],

  summary: [
    'Name the base currency first. From base to quote currency, multiply; from quote to base, divide.',
    'Bid and ask are the dealer’s prices for the base currency: the customer sells the base at the bid and buys it at the ask.',
    `Cross rates multiply through a common currency, using both bids or both asks: EUR/JPY ${r2(cross.bid)}/${r2(cross.ask)}. A triangular trade pays only when a direct quote lies outside that band.`,
    `A forward rate is spot adjusted for two interest rates, not a forecast: ${r4(S.eurUsd)} becomes ${r4(F.eurUsd.forward)}, or +${f0(F.eurUsd.points)} points, over six months. The higher-rate currency is at a forward discount.`,
    `Transaction exposure can be left open, fixed with a forward, fixed by buying the currency now, or passed to the other side. Coastline’s forward removes Lantern’s risk for about $${f0(W.bankFee)}.`,
    'Judge a hedge by the risk it removed when it was made, not by the spot rate that followed.',
    'Paying first in a currency trade creates settlement risk; payment versus payment removes it. Pegs reduce daily moves but can break.',
  ],

  glossary: [
    { term: 'Spot exchange rate', def: 'The price of one currency in units of another for settlement now, in practice within two business days.' },
    { term: 'Base currency', def: 'The first currency in a pair: the one being priced. EUR/USD 1.12 means that one euro, the base, costs 1.12 dollars.' },
    { term: 'Cross rate', def: 'An exchange rate between two currencies worked out from the rate of each against a third, usually the US dollar.' },
    { term: 'Triangular arbitrage', def: 'Trading round three currencies to profit when a direct exchange rate disagrees with the rate implied by the other two. It pays only if the gap is larger than the bid-ask spreads.' },
    { term: 'Forward points', def: 'The forward exchange rate minus the spot rate, counted in the pair’s smallest usual unit (0.0001 for most pairs, 0.01 for pairs quoted in yen).' },
    { term: 'FX swap', def: 'An agreement to exchange two currencies on one date and to exchange them back on a later date, with both rates fixed at the start. It works like borrowing one currency against the other.' },
    { term: 'Transaction exposure', def: 'The risk that a payment or receipt already agreed in a foreign currency will change in home-currency value before it is settled.' },
  ],

  references: [
    { text: 'Bank for International Settlements (2025). <i>OTC foreign exchange turnover in April 2025</i> (Triennial Central Bank Survey, preliminary results), 30 September 2025.', url: 'https://www.bis.org/statistics/rpfx25_fx.htm', checked: '2026-12-22' },
    { text: 'McGuire, P., Schrimpf, A. and von Peter, G. (2025). Foreword: Shifting currents in FX and interest rate derivatives: highlights from the 2025 Triennial Survey. <i>BIS Quarterly Review</i>, December 2025. (Why April 2025 was unusually busy.)', url: 'https://www.bis.org/publ/qtrpdf/r_qt2512_foreword.htm', checked: '2026-12-22' },
    { text: 'Federal Reserve Bank of New York (2025). <i>The Foreign Exchange and Interest Rate Derivatives Markets: Turnover in the United States, April 2025</i>, Annex I (definitions of spot, outright forward and swap).', url: 'https://www.newyorkfed.org/medialibrary/media/markets/triennial/2025/2025triennialreport.pdf', checked: '2026-12-22' },
    { text: 'Drehmann, M., McGuire, P., Shirakami, T., Conway, M. and Lovell, N. (2026). Uncovering FX settlement risk: new measures from the 2025 BIS Triennial Survey. <i>BIS Quarterly Review</i>, June 2026.', url: 'https://www.bis.org/publ/qtrpdf/r_qt2606c.htm', checked: '2026-12-22' },
    { text: 'International Monetary Fund (2026). <i>Annual Report 2026</i>, Appendix II.9, De Facto Classification of Exchange Rate Arrangements, as of 30 April 2026 (preliminary).', url: 'https://www.imf.org/annual-report/2026/pdfs/imf-annual-report-2026-appendices.pdf', checked: '2026-12-22' },
  ],

  checks: [
    { what: 'the bill at spot', value: 42_000 * 1.12, shown: W.atSpot },
    { what: 'Kanda’s cups at spot', value: 2_100_000 / 140, shown: X.kanda.atSpot },
    { what: 'euros per dollar', value: 1 / 1.12, shown: 0.8929, tol: 0.00005 },
    { what: 'Lantern buys euros at the ask', value: 42_000 * 1.1202, shown: buyNow },
    { what: 'an exporter sells euros at the bid', value: 42_000 * 1.1198, shown: sellNow },
    { what: 'the spread on €42,000', value: 42_000 * 0.0004, shown: 16.8 },
    { what: 'Lantern buys yen, selling dollars at the bid', value: 2_100_000 / 139.97, shown: 15_003.21 },
    { what: 'EUR/USD spread in points', value: (1.1202 - 1.1198) * 1e4, shown: 4 },
    { what: 'card mark-up of 3%', value: 42_000 * 1.12 * 0.03, shown: 1_411.2 },
    { what: 'EUR/JPY at mid', value: 1.12 * 140, shown: 156.8 },
    { what: 'implied EUR/JPY bid', value: 1.1198 * 139.97, shown: 156.74 },
    { what: 'implied EUR/JPY ask', value: 1.1202 * 140.03, shown: 156.86 },
    { what: 'implied spread in yen points', value: (1.1202 * 140.03 - 1.1198 * 139.97) * 100, shown: 12, tol: 0.5 },
    { what: '€100,000 in yen', value: 100_000 * 1.1198 * 139.97, shown: 15_673_841, tol: 0.5 },
    { what: 'swap: dollars received', value: 1_000_000 * 1.12, shown: swap.now },
    { what: 'swap: repaid at the quoted 1.1297', value: 1_000_000 * 1.1297, shown: swap.back, tol: 0.5 },
    { what: 'swap: interest difference', value: 1_000_000 * (1.1297 - 1.12), shown: 9_700, tol: 0.5 },
    { what: 'buying the euros at the ask instead of the mid', value: 42_000 / 1.01375 * 0.0002 * 1.0225, shown: 8, tol: 0.5 },
    { what: 'six-month EUR/USD forward', value: 1.12 * (1 + 0.045 / 2) / (1 + 0.0275 / 2), shown: 1.1297, tol: 0.00005 },
    { what: 'EUR/USD forward points', value: (1.12 * 1.0225 / 1.01375 - 1.12) * 1e4, shown: 97, tol: 0.5 },
    { what: 'six-month USD/JPY forward', value: 140 * 1.0075 / 1.0225, shown: 137.95 },
    { what: 'USD/JPY forward points', value: (140 * 1.0075 / 1.0225 - 140) * 100, shown: -205, tol: 0.5 },
    { what: 'six-month EUR/JPY forward', value: 156.8 * 1.0075 / 1.01375, shown: 155.83 },
    { what: 'EUR/JPY forward from rounded rates', value: 1.1297 * 137.95, shown: 155.84 },
    { what: 'EUR/JPY forward points', value: (156.8 * 1.0075 / 1.01375 - 156.8) * 100, shown: -97, tol: 0.5 },
    { what: 'a 6-cent move on €42,000', value: 42_000 * 0.06, shown: 2_520 },
    { what: 'cost at 1.06', value: 42_000 * 1.06, shown: 44_520 },
    { what: 'cost at 1.18', value: 42_000 * 1.18, shown: 49_560 },
    { what: 'range from 1.06 to 1.18', value: 42_000 * 0.12, shown: high - low },
    { what: 'Coastline’s forward, parity rounded to four decimals plus 15 points', value: Math.round(1.12 * 1.0225 / 1.01375 * 1e4) / 1e4 + 0.0015, shown: 1.1312, tol: 1e-9 },
    { what: 'cost with the forward', value: 42_000 * 1.1312, shown: W.forwardCost },
    { what: 'forward cost over spot', value: 42_000 * (1.1312 - 1.12), shown: 470, tol: 0.5 },
    { what: 'of which interest difference', value: 42_000 / 1.01375 * 1.12 * 1.0225 - 47_040, shown: 406, tol: 0.5 },
    { what: 'euros to buy now', value: 42_000 / 1.01375, shown: 41_430.33 },
    { what: 'their dollar cost now', value: 42_000 / 1.01375 * 1.12, shown: 46_401.97 },
    { what: 'their cost in November terms', value: 42_000 / 1.01375 * 1.12 * 1.0225, shown: 47_446, tol: 0.5 },
    { what: 'Coastline’s margin', value: 47_510.4 - 42_000 / 1.01375 * 1.12 * 1.0225, shown: 64, tol: 0.5 },
    { what: 'forward against waiting at 1.06', value: 47_510.4 - 44_520, shown: 2_990, tol: 0.5 },
    { what: 'forward against waiting at 1.18', value: 49_560 - 47_510.4, shown: 2_050, tol: 0.5 },
    { what: 'dollar bill against the forward', value: 47_900 - 47_510.4, shown: 390, tol: 0.5 },
    { what: 'triangle: euros', value: 1e6 / 1.1202, shown: 892_697.73 },
    { what: 'triangle: yen', value: 1e6 / 1.1202 * 157.55, shown: 140_644_528, tol: 0.5 },
    { what: 'triangle: dollars', value: 1e6 / 1.1202 * 157.55 / 140.03, shown: 1_004_388.54 },
    { what: 'triangle: profit in per cent', value: (157.55 / (1.1202 * 140.03) - 1) * 100, shown: 0.44 },
    { what: 'triangle at 156.80: loss', value: 1e6 * (1 - 156.8 / (1.1202 * 140.03)), shown: 393, tol: 0.5 },
    { what: 'triangle at mid prices', value: 1e6 * (157.6 / 156.8 - 1), shown: 5_102, tol: 0.5 },
    { what: 'taken by the spreads', value: 1e6 * (157.6 / 156.8 - 157.55 / (1.1202 * 140.03)), shown: 713, tol: 0.7 },
    { what: 'Kanda at the parity forward', value: 2_100_000 / (140 * 1.0075 / 1.0225), shown: 15_223, tol: 0.5 },
    { what: 'the slip of multiplying yen by the rate ($ million)', value: 2_100_000 * 140 / 1e6, shown: 294 },
    { what: 'over-hedge of €60,000', value: 60_000 - 42_000, shown: 18_000 },
    { what: 'IMF hard pegs: 15 + 12', value: 15 + 12, shown: IMF.hard },
    { what: 'IMF soft pegs: 40 + 25 + 1 + 25 + 1', value: 40 + 25 + 1 + 25 + 1, shown: IMF.soft },
    { what: 'IMF floating: 34 + 31', value: 34 + 31, shown: IMF.floating },
    { what: 'IMF total', value: 27 + 92 + 11 + 65, shown: imfTotal },
  ],
};
