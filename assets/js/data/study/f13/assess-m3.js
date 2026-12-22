// assess-m3.js — F13 module 3 test: Money across borders (foreign-exchange-markets, exchange-rate-parity). No hints;
// full solutions shown on review. Every business, dealer, rate, price and currency quote here is fictional and
// introduced here. Part-years use simple interest, as the lessons do. Answers come from core/institutions.js or the
// constants below; each `check` is separate hand arithmetic.
import * as N from '../../../core/institutions.js?v=52';

const n = (x, d = 0) => x.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const usd = (x, d = 0) => `${x < 0 ? '−' : ''}$${n(Math.abs(x), d)}`;
const pc = (x, d = 1) => `${x < 0 ? '−' : ''}${(Math.abs(x) * 100).toFixed(d)}`;
const r4 = (x) => Math.round(x * 1e4) / 1e4;

// a Toronto furniture maker with dollars going both ways
const TO = { bid: 1.3620, ask: 1.3626, owes: 60_000, owed: 25_000 };
const toPay = TO.owes * TO.ask, toGet = TO.owed * TO.bid, toSave = TO.owed * (TO.ask - TO.bid);
// pounds against Swiss francs through the dollar
const TX = { gbp: { bid: 1.2840, ask: 1.2846 }, chf: { bid: 0.8800, ask: 0.8805 } };
const tx = N.impliedCross({ ab: TX.gbp, bc: TX.chf });
const DEALERS = [['P', 1.1302, 1.1308], ['Q', 1.1314, 1.1320], ['R', 1.1290, 1.1296], ['S', 1.1307, 1.1313], ['T', 1.1297, 1.1303]];
const dealersPay = DEALERS.map(([, b, a], i) => (b > tx.ask || a < tx.bid ? i : -1)).filter((i) => i >= 0);
// an instrument maker's pounds, due in six months
const IM = { pounds: 300_000, spot: 1.2840, usd: 0.046, gbp: 0.038, T: 0.5, margin: 0.0020 };
const im = N.forwardFx({ spot: IM.spot, rQuote: IM.usd, rBase: IM.gbp, T: IM.T }).forward, imQuote = r4(im) - IM.margin, imGets = IM.pounds * imQuote;
// the franc rate hidden in a forward
const FR = { spot: 0.8800, forward: 0.8600, usd: 0.044 };
const frRate = FR.forward / FR.spot * (1 + FR.usd) - 1;
// francs borrowed, dollars held
const CT = { spot: 0.8800, chf: 0.012, usd: 0.044, fall: 0.02 };
const ctLater = CT.spot * (1 - CT.fall), ctProfit = N.carryReturn({ spot: CT.spot, later: ctLater, rBorrow: CT.chf, rLend: CT.usd }), ctEven = N.uipSpot({ spot: CT.spot, rQuote: CT.chf, rBase: CT.usd, T: 1 });
// a currency with faster inflation
const CR = { then: 20, now: 22.5, home: 0.025, abroad: 0.07, years: 4 };
const crPpp = CR.then * ((1 + CR.abroad) / (1 + CR.home)) ** CR.years, crReal = crPpp / CR.now - 1;
// a forward out of line
const AR = { start: 1_000_000, spot: 1.2500, forward: 1.2850, usd: 0.05, gbp: 0.03 };
const arPounds = AR.start / AR.spot, arGrown = arPounds * (1 + AR.gbp), arEnd = arGrown * AR.forward, arOwed = AR.start * (1 + AR.usd), arProfit = arEnd - arOwed;
const arParity = N.forwardFx({ spot: AR.spot, rQuote: AR.usd, rBase: AR.gbp, T: 1 }).forward;
// a gap that closes slowly
const HL = { gap: 24, half: 4, years: 6 };
const hlLeft = HL.gap * 0.5 ** (HL.years / HL.half);

export const items = [
  {
    id: 'f13-m3-1', lesson: 'foreign-exchange-markets', type: 'steps', kind: 'applied',
    prompt: `A furniture maker in Toronto (fictional) keeps its accounts in Canadian dollars (C$). Today it must pay a supplier ${usd(TO.owes)} in US dollars, and it has just received ${usd(TO.owed)} in US dollars from a customer. Its bank quotes USD/CAD ${n(TO.bid, 4)}/${n(TO.ask, 4)}: Canadian dollars per US dollar.`,
    steps: [
      { id: 'f13-m3-1a', type: 'num', kind: 'applied', prompt: `If it buys the whole ${usd(TO.owes)} from the bank, how many Canadian dollars does that cost?`,
        answer: toPay, check: () => 60_000 * 1.3626, unit: 'C$', places: 0, tol: 1,
        wrong: [
          { value: TO.owes * TO.bid, say: 'That is the bid, the rate at which the bank buys US dollars. A customer who buys them pays the ask.' },
          { value: TO.owes / TO.ask, say: 'The rate is Canadian dollars per US dollar, so US dollars are multiplied by it, not divided.' },
        ] },
      { id: 'f13-m3-1b', type: 'num', kind: 'applied', prompt: `If it sells the ${usd(TO.owed)} to the bank, how many Canadian dollars does it receive?`,
        answer: toGet, check: () => 25_000 * 1.3620, unit: 'C$', places: 0, tol: 1,
        wrong: [
          { value: TO.owed * TO.ask, say: 'That is the ask, the rate for buying US dollars. The maker is selling them, so it gets the bid.' },
        ] },
      { id: 'f13-m3-1c', type: 'num', kind: 'applied', prompt: `It could instead put the ${usd(TO.owed)} towards the payment and buy only the rest from the bank. How many Canadian dollars would that save?`,
        answer: toSave, check: () => 25_000 * 0.0006, unit: 'C$', places: 2, tol: 0.5,
        wrong: [
          { value: TO.owes * (TO.ask - TO.bid), say: `Only the ${usd(TO.owed)} is spared a trip through the bank. The rest must be bought either way.` },
          { value: TO.owed * (TO.ask - TO.bid) / 2, say: 'Selling and buying back the same dollars crosses the whole spread, not half of it.' },
        ] },
    ],
    solution: `Buying the base currency: ${n(TO.owes)} × ${n(TO.ask, 4)} = C$${n(toPay)}. Selling it: ${n(TO.owed)} × ${n(TO.bid, 4)} = C$${n(toGet)}. Doing both means selling ${usd(TO.owed)} at the bid and buying the same amount back at the ask, which costs ${n(TO.owed)} × ${n(TO.ask - TO.bid, 4)} = C$${n(toSave, 2)}. The spread here is small. On a card or at a counter it would be many times larger, and so would the saving.`,
  },
  {
    id: 'f13-m3-2', lesson: 'foreign-exchange-markets', type: 'rows', kind: 'numerical',
    prompt: `Banks quote GBP/USD ${n(TX.gbp.bid, 4)}/${n(TX.gbp.ask, 4)} and USD/CHF ${n(TX.chf.bid, 4)}/${n(TX.chf.ask, 4)}. Five dealers (all fictional) also quote pounds directly against Swiss francs. With which of them could a trader earn a triangular profit, dealing at the prices shown? Select every such row.`,
    data: { table: { head: ['Dealer', 'GBP/CHF bid', 'GBP/CHF ask'], align: ['l', 'r', 'r'], index: 0, caption: 'Swiss francs per pound', rows: DEALERS.map(([k, b, a]) => [k, n(b, 4), n(a, 4)]) } },
    answer: dealersPay,
    feedback: {
      0: 'P’s quote lies inside the implied one, so either way round the trip loses to the spreads.',
      3: `S bids more than the halfway price, but buying pounds through the dollar costs ${n(tx.ask, 4)}, which is more than S pays.`,
      4: `T’s ask is below the halfway price, but selling pounds through the dollar brings only ${n(tx.bid, 4)}, which is less than T charges.`,
    },
    solution: `Selling pounds for francs through the dollar uses both bids: ${n(TX.gbp.bid, 4)} × ${n(TX.chf.bid, 4)} = ${n(tx.bid, 4)}. Buying them uses both asks: ${n(TX.gbp.ask, 4)} × ${n(TX.chf.ask, 4)} = ${n(tx.ask, 4)}. A profit needs a dealer who bids above ${n(tx.ask, 4)} or asks below ${n(tx.bid, 4)}. Q bids ${n(DEALERS[1][1], 4)}: buy pounds through the dollar and sell them to Q. R asks ${n(DEALERS[2][2], 4)}: buy pounds from R and sell them through the dollar. The rest differ from the halfway price by less than the spreads.`,
  },
  {
    id: 'f13-m3-3', lesson: 'foreign-exchange-markets', type: 'steps', kind: 'numerical',
    prompt: `A US maker of violins (fictional) will receive £${n(IM.pounds)} in six months. The pound is at ${usd(IM.spot, 4)}. Yearly interest rates are ${pc(IM.usd, 2)}% on dollars and ${pc(IM.gbp, 2)}% on pounds. Use simple interest for the half-year.`,
    steps: [
      { id: 'f13-m3-3a', type: 'num', kind: 'numerical', prompt: 'What six-month forward rate do the interest rates imply, in dollars per pound to four decimal places?',
        answer: im, check: () => 1.284 * 1.023 / 1.019, unit: '$', places: 4, tol: 0.00012,
        wrong: [
          { value: IM.spot * (1 + IM.gbp * IM.T) / (1 + IM.usd * IM.T), say: 'The interest rates are the wrong way round. Dollars are the quote currency, so their interest goes on top.' },
          { value: IM.spot * (1 + IM.usd) / (1 + IM.gbp), say: 'That uses a full year of interest. The payment is half a year away.' },
        ] },
      { id: 'f13-m3-3b', type: 'num', kind: 'applied', prompt: `A bank offers to buy the pounds forward at ${n(IM.margin * 1e4)} points (of 0.0001) below that rate, rounded to four decimals. How many dollars would the maker lock in?`,
        answer: imGets, check: () => 300_000 * (1.2890 - 0.0020), unit: '$', places: 0, tol: 25,
        wrong: [
          { value: IM.pounds * (r4(im) + IM.margin), say: 'The maker is selling pounds, so the bank’s margin lowers the rate it gets.' },
          { value: IM.pounds * IM.spot, say: 'That converts at today’s spot rate. The contract is struck at the forward rate, less the bank’s margin.' },
        ] },
    ],
    solution: `Forward = ${n(IM.spot, 4)} × ${n(1 + IM.usd * IM.T, 4)} ÷ ${n(1 + IM.gbp * IM.T, 4)} = ${n(im, 4)}. Dollars earn more, so the pound costs more forward than today. The bank pays ${n(r4(im), 4)} − ${n(IM.margin, 4)} = ${n(imQuote, 4)}, which locks in ${n(IM.pounds)} × ${n(imQuote, 4)} = ${usd(imGets)}. The margin costs ${n(IM.pounds)} × ${n(IM.margin, 4)} = ${usd(IM.pounds * IM.margin)}. That, and not the gap between the forward rate and spot, is the price of the hedge.`,
  },
  {
    id: 'f13-m3-4', lesson: 'foreign-exchange-markets', type: 'mc', kind: 'applied',
    prompt: 'A US builder (fictional) has bid for a project that would pay it €4 million in nine months. It will hear next month whether it has won, and has no other euros coming in. Its treasurer proposes selling €4 million forward today. What is the main problem?',
    options: [
      'If the bid fails, the builder must still deliver euros it does not have',
      'The forward rate will turn out to be different from the spot rate in nine months, so the hedge will probably lose money',
      'A forward contract can only be used to buy a currency, never to sell one that has yet to arrive',
      'The builder would have to hand over €4 million on the day the contract is signed',
    ],
    answer: 0,
    feedback: {
      1: 'A gap between the forward rate and the later spot rate can go either way, and a hedge is not judged by it.',
      2: 'A forward fixes a rate for an exchange in either direction.',
      3: 'No money moves until the date of the exchange.',
    },
    solution: 'A forward is an obligation. If the payment is certain, selling euros forward removes a risk. If the bid is lost there is nothing to hedge, and the builder must buy €4 million at whatever they cost to honour the contract: the hedge has become a bet that the euro will fall. It can wait until the order is firm, or hedge only an amount that is certain.',
  },
  {
    id: 'f13-m3-5', lesson: 'foreign-exchange-markets', type: 'classify', kind: 'conceptual',
    prompt: 'Which kind of currency deal is each of these (all fictional)?',
    categories: ['Spot', 'Outright forward', 'FX swap'],
    items: [
      'A fund sells yen for dollars today and agrees at the same time to buy the yen back in a week at a set rate',
      'An airline fixes today the rate at which it will buy dollars for fuel in March',
      'A tourist agency buys euros for delivery two business days from now',
      'A bank lends pounds against dollars for a month, through two exchanges with one dealer that are agreed together',
      'A farm agrees to sell the dollars from its autumn crop at a rate fixed in June, with no other exchange attached',
    ],
    answer: [2, 1, 0, 2, 1],
    solution: 'A spot deal settles within two business days. An outright forward is a single exchange further ahead, at a rate fixed now: the airline and the farm. A swap is a pair of exchanges agreed together, one now and its reverse later. It works as a loan of one currency against another, which is why it carries no bet on the exchange rate.',
  },
  {
    id: 'f13-m3-6', lesson: 'foreign-exchange-markets', type: 'mc', kind: 'conceptual',
    prompt: 'A US importer (fictional) pays its suppliers in a currency that its government has held steady against the dollar for eleven years. The owner says: “With a peg, we have no currency risk.” Which reply is best?',
    options: [
      'Right, because eleven years of steady rates show that this peg will hold',
      'Right, as long as the suppliers agree to send their bills in dollars',
      'Wrong: under a peg, the exchange rate moves more from day to day than a floating one does',
      'Wrong: small daily moves can hide the chance of one large change if the peg is altered',
    ],
    answer: 3,
    feedback: {
      0: 'Pegs that ended had also held until they did. The calm record says little about the size of a change if one comes.',
      1: 'Billing in dollars passes the risk to the suppliers, who will price it. It does not make the owner’s reason correct.',
      2: 'Daily moves are smaller under a peg. That is what makes the risk easy to miss.',
    },
    solution: 'A government holds a peg by buying and selling its own currency or by changing interest rates. It may choose to stop, or run short of reserves, and then the move is usually large. The importer’s exposure is rare and big instead of frequent and small, so it still needs to know what a sudden change would do to its costs.',
  },
  {
    id: 'f13-m3-7', lesson: 'exchange-rate-parity', type: 'num', kind: 'numerical',
    prompt: `USD/CHF is ${n(FR.spot, 4)} at spot and ${n(FR.forward, 4)} one year forward (Swiss francs per dollar; fictional). The one-year dollar interest rate is ${pc(FR.usd, 2)}%. If covered parity holds exactly, what is the one-year interest rate on francs, in percent to two decimal places?`,
    answer: frRate * 100, check: () => (0.86 * 1.044 / 0.88 - 1) * 100, unit: '%', places: 2, tol: 0.015,
    wrong: [
      { value: (FR.spot / FR.forward * (1 + FR.usd) - 1) * 100, say: 'That has the forward and spot rates the wrong way round. The dollar is cheaper forward, so dollars must earn more than francs, not less.' },
      { value: (1 - FR.forward / FR.spot) * 100, say: 'That is the dollar’s forward discount. It is roughly the gap between the two interest rates, not the franc rate itself.' },
      { value: (FR.usd - (1 - FR.forward / FR.spot)) * 100, say: 'Subtracting the discount is only an approximation. To two decimal places, multiply: (1 + dollar rate) × forward ÷ spot.' },
    ],
    solution: `One franc’s worth of dollars today must grow to the same amount by either route: 1 + franc rate = (1 + ${n(FR.usd, 3)}) × ${n(FR.forward, 4)} ÷ ${n(FR.spot, 4)} = ${n(1 + frRate, 4)}. The franc rate is ${pc(frRate, 2)}%. The dollar has the higher interest rate and trades at a forward discount, as it must.`,
  },
  {
    id: 'f13-m3-8', lesson: 'exchange-rate-parity', type: 'steps', kind: 'applied',
    prompt: `A fund (fictional) borrows Swiss francs for a year at ${pc(CT.chf, 2)}%, changes them into dollars at USD/CHF ${n(CT.spot, 4)}, and holds the dollars at ${pc(CT.usd, 2)}%. It leaves the exchange rate uncovered. Ignore spreads.`,
    steps: [
      { id: 'f13-m3-8a', type: 'num', kind: 'applied', prompt: `The dollar falls by ${pc(CT.fall, 0)}% against the franc over the year, to ${n(ctLater, 4)}. What is the fund’s profit per dollar invested, in percent to two decimal places?`,
        answer: ctProfit * 100, check: () => (1.044 - 1.012 * 0.88 / 0.8624) * 100, unit: '%', places: 2, tol: 0.03,
        wrong: [
          { value: (CT.usd - CT.chf) * 100, say: 'That is the interest difference alone. The francs to be repaid now cost more dollars.' },
          { value: (1 + CT.usd - (1 + CT.chf) * ctLater / CT.spot) * 100, say: 'The exchange rate is applied the wrong way round. A weaker dollar makes the franc debt dearer, so it lowers the profit.' },
        ] },
      { id: 'f13-m3-8b', type: 'num', kind: 'applied', prompt: 'At what USD/CHF rate at the end of the year would the fund just break even, to four decimal places?',
        answer: ctEven, check: () => 0.88 * 1.012 / 1.044, unit: '', places: 4, tol: 0.00025,
        wrong: [
          { value: CT.spot * (1 + CT.usd) / (1 + CT.chf), say: 'That rate has the dollar rising. The fund earns more interest than it pays, so the dollar can fall before it loses.' },
          { value: CT.spot, say: 'At an unchanged rate the fund keeps the whole interest difference.' },
        ] },
    ],
    solution: `Each dollar held needs ${n(CT.spot, 4)} francs of borrowing. After a year the fund has $${n(1 + CT.usd, 4)} and owes ${n(CT.spot, 4)} × ${n(1 + CT.chf, 4)} = ${n(CT.spot * (1 + CT.chf), 5)} francs, which cost ${n(CT.spot * (1 + CT.chf), 5)} ÷ ${n(ctLater, 4)} = $${n((1 + CT.chf) * CT.spot / ctLater, 4)}. The profit is ${pc(ctProfit, 2)}%. It is zero at ${n(CT.spot, 4)} × ${n(1 + CT.chf, 3)} ÷ ${n(1 + CT.usd, 3)} = ${n(ctEven, 4)}, a fall in the dollar of ${pc(1 - ctEven / CT.spot, 1)}%. That is also the rate uncovered parity would expect: on that theory the trade earns nothing on average.`,
  },
  {
    id: 'f13-m3-9', lesson: 'exchange-rate-parity', type: 'steps', kind: 'numerical',
    prompt: `Four years ago a dollar bought ${n(CR.then, 2)} crowns, the money of a fictional country. Since then prices have risen ${pc(CR.abroad, 1)}% a year there and ${pc(CR.home, 1)}% a year in the United States. A dollar now buys ${n(CR.now, 2)} crowns.`,
    steps: [
      { id: 'f13-m3-9a', type: 'num', kind: 'numerical', prompt: 'How many crowns would a dollar buy now if relative purchasing power parity had held, to two decimal places?',
        answer: crPpp, check: () => 20 * (1.07 / 1.025) ** 4, unit: 'crowns', places: 2, tol: 0.04,
        wrong: [
          { value: CR.then * ((1 + CR.home) / (1 + CR.abroad)) ** CR.years, say: 'That has the crown gaining value. The currency with the higher inflation should weaken, so a dollar should buy more crowns.' },
          { value: CR.then * (1 + CR.abroad) / (1 + CR.home), say: 'That is one year of the inflation gap. Four years have passed.' },
        ] },
      { id: 'f13-m3-9b', type: 'mc', kind: 'applied', prompt: 'What does the actual rate mean for an American buying that country’s goods, compared with American goods?',
        options: ['They are cheaper than four years ago, because a dollar buys more crowns', 'They cost relatively more than four years ago', 'There is no change, because the crown has weakened', 'It cannot be said without knowing the price of one identical product'],
        answer: 1,
        feedback: {
          0: 'A dollar does buy more crowns, but prices in crowns have risen by more than that makes up for.',
          2: 'The crown has weakened, but by less than the difference in inflation.',
          3: 'That is what absolute parity needs. Changes in the two price levels are enough to say how the real rate has moved.',
        } },
    ],
    solution: `Relative parity gives ${n(CR.then, 0)} × (${n(1 + CR.abroad, 3)} ÷ ${n(1 + CR.home, 3)})<sup>${CR.years}</sup> = ${n(crPpp, 2)} crowns. A dollar buys only ${n(CR.now, 2)}, so the crown has weakened by less than the inflation gap. Its goods have become about ${pc(crReal, 0)}% dearer for Americans relative to American goods (${n(crPpp, 2)} ÷ ${n(CR.now, 2)}). A fall in a currency’s market rate and a rise in its real value can happen together.`,
  },
  {
    id: 'f13-m3-10', lesson: 'exchange-rate-parity', type: 'multi', kind: 'conceptual',
    prompt: 'Which statements about interest rates and exchange rates are right? Select all that apply.',
    options: [
      'If uncovered parity fails for a year, a trader could have locked in a riskless profit',
      'A currency with a high interest rate trades at a forward premium',
      'Since 2008, covered parity among major currencies has often held only roughly, because the arbitrage uses banks’ balance sheets',
      'Studies of uncovered parity have usually found a slope close to 1 for developed countries’ currencies',
      'Past profits on carry trades may be pay for risk, a sign of repeated errors, or both',
    ],
    answer: [2, 4],
    feedback: {
      0: 'Uncovered parity is about an exchange rate nobody knows in advance, so nothing was locked in. Only a breach of covered parity offers fixed prices all round.',
      1: 'It is the other way round: the currency with the higher interest rate is at a forward discount.',
      3: 'The average of older studies was negative, and a 2021 re-estimate for developed currencies was still well below 1.',
    },
    solution: 'Covered parity compares prices that are all fixed today. It can still be out by a few tenths of a per cent, because the trade that would close the gap takes up balance-sheet space that has a price. Uncovered parity is a claim about expectations. It has forecast badly, and economists still disagree about whether the profits this left for carry trades were fair pay for risk or came from mistakes.',
  },
  {
    id: 'f13-m3-11', lesson: 'exchange-rate-parity', type: 'num', kind: 'applied',
    prompt: `GBP/USD is ${n(AR.spot, 4)}. One-year interest rates are ${pc(AR.usd, 2)}% on dollars and ${pc(AR.gbp, 2)}% on pounds, and a dealer will buy or sell pounds one year forward at ${n(AR.forward, 4)} (fictional; ignore spreads and any cost of using a balance sheet). A trader can borrow ${usd(AR.start)} or the same value in pounds. What is the riskless profit at the end of the year from the profitable direction, in dollars?`,
    answer: arProfit, check: () => 1_000_000 / 1.25 * 1.03 * 1.285 - 1_050_000, unit: '$', places: 0, tol: 15,
    wrong: [
      { value: AR.start * (AR.forward / AR.spot - 1), say: 'That counts the gain on the exchange rate alone. Include the interest earned on pounds and paid on dollars.' },
      { value: arEnd - AR.start, say: 'That leaves out the interest owed on the dollar loan.' },
      { value: arGrown * (AR.forward - AR.spot), say: 'That compares the forward with spot. A forward above spot is normal here: compare it with the parity rate instead.' },
    ],
    solution: `Parity gives ${n(AR.spot, 4)} × ${n(1 + AR.usd, 2)} ÷ ${n(1 + AR.gbp, 2)} = ${n(arParity, 4)}, so pounds are too dear forward: buy them today and sell them forward. Borrow ${usd(AR.start)}, buy £${n(arPounds)}, earn ${pc(AR.gbp, 0)}% to reach £${n(arGrown)}, and deliver them for ${usd(arEnd)}. After repaying ${usd(arOwed)}, ${usd(arProfit)} is left. Every price was known at the start, which is what makes it an arbitrage and not a forecast.`,
  },
  {
    id: 'f13-m3-12', lesson: 'exchange-rate-parity', type: 'num', kind: 'numerical',
    prompt: `Judged by a broad basket of goods, a currency is ${HL.gap}% away from purchasing power parity. Suppose that such gaps have a half-life of ${HL.half} years. How large would the gap be after ${HL.years} years, in percent to one decimal place?`,
    answer: hlLeft, check: () => 24 * Math.exp(-1.5 * Math.log(2)), unit: '%', places: 1, tol: 0.11,
    wrong: [
      { value: 0, tol: 0.5, say: 'A half-life does not close the gap in two steps. Each period halves what is left, so some always remains.' },
      { value: HL.gap * (1 - HL.years / (2 * HL.half)), tol: 0.11, say: 'That closes the same number of points every year. The gap shrinks by the same proportion, so the points get smaller.' },
      { value: HL.gap / 2, say: `That is the gap after ${HL.half} years. Two more years shrink it further.` },
    ],
    solution: `${HL.gap} × 0.5<sup>${HL.years} ÷ ${HL.half}</sup> = ${n(hlLeft, 1)}%. More than a third of the gap is still there after six years, and real gaps do not close on a timetable. That is why parity of price levels is little use for a payment due in months.`,
  },
];
