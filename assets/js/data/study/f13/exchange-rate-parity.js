// exchange-rate-parity.js — F13 · Exchange-rate parity. Content only; exercises are in exchange-rate-parity.ex.js.
// Figures from case.js: FX (spot, rates, tradedForward, carryLater, ppp), DERIVED.fx.forwards and DERIVED.parity, computed
// with core/institutions.js. No new case facts. Real evidence, dated in the text: Du, Tepper and Verdelhan (2018); the
// average of older studies as reported by Frydman and Goldberg (2002); Zigraiova et al. (2021); Taylor and Taylor (2004);
// the Big Mac index of July 2026 (a secondary copy). Carry-trade returns are profit per dollar invested.
import { FX, DERIVED as D } from './case.js?v=51';
import * as N from '../../../core/institutions.js?v=51';

const f0 = (x) => Math.round(x).toLocaleString('en-US');
const f2 = (x) => x.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const r4 = (x) => x.toFixed(4), r2 = (x) => x.toFixed(2);
const pc = (x, d = 2) => (x * 100).toFixed(d);
const sp = (x, d = 2) => `${x < 0 ? '−' : '+'}${Math.abs(x * 100).toFixed(d)}%`;

const S = FX.spot, R = FX.rates, T = FX.T, P = FX.ppp, Y = D.parity, F = D.fx.forwards, coffee = Y.coffee;
const growUsd = 1 + R.usd * T, growEur = 1 + R.eur * T;
// $1 for half a year, both ways
const euros = 1 / S.eurUsd, eurosLater = euros * growEur;
// the arbitrage if the forward trades at FX.tradedForward
const big = 10_000_000, bigEuros = big / S.eurUsd, bigLater = bigEuros * growEur, bigDollars = bigLater * FX.tradedForward, bigOwed = big * growUsd;
const bp = Y.basis * 1e4;
// the carry trade, per dollar invested
const carryAt = (later) => N.carryReturn({ spot: S.usdJpy, later, rBorrow: R.jpy, rLend: R.usd });
const yenOwed = S.usdJpy * (1 + R.jpy);
const carryRows = [150, S.usdJpy, Y.uipYen, FX.carryLater];
// what a slope means: the dollar's forward discount against the yen for one year
const premiumYen = Y.uipYen / S.usdJpy - 1;
const slope = { old: -0.88, low: 0.23, high: 0.45 };
const slopeSpot = (b) => S.usdJpy * (1 + b * premiumYen);
// prices since 2028
const usLevel = (1 + P.usInflation) ** P.years, euroLevel = (1 + P.euroInflation) ** P.years;
const gapAfter = coffee.valuation * 0.5 ** (8 / P.halfLife);
const irp = F.eurUsdYear.forward / S.eurUsd - 1, inflationGap = (1 + P.usInflation) / (1 + P.euroInflation) - 1;

const links = `<svg viewBox="0 0 680 300" xmlns="http://www.w3.org/2000/svg" font-family="inherit" font-size="13"><g fill="none" stroke="var(--rule-strong)" stroke-width="1.4"><rect x="20" y="30" width="170" height="50" rx="5"/><rect x="490" y="30" width="170" height="50" rx="5"/><rect x="20" y="220" width="170" height="50" rx="5"/><rect x="490" y="220" width="170" height="50" rx="5"/></g><g fill="currentColor" text-anchor="middle" font-weight="600"><text x="105" y="52">Difference in</text><text x="105" y="69">inflation</text><text x="575" y="52">Difference in</text><text x="575" y="69">interest rates</text><text x="105" y="242">Expected change</text><text x="105" y="259">in the spot rate</text><text x="575" y="242">Forward premium</text><text x="575" y="259">or discount</text></g><g stroke-width="2" fill="none"><path d="M575 80 V220" stroke="var(--series-1)"/><g stroke="var(--series-2)" stroke-dasharray="7 5"><path d="M190 55 H490"/><path d="M105 80 V220"/><path d="M190 245 H490"/><path d="M490 80 L190 220"/></g></g><g fill="currentColor"><text x="340" y="45" text-anchor="middle">Equal real interest rates</text><text x="116" y="146">Relative purchasing</text><text x="116" y="163">power parity</text><text x="564" y="138" text-anchor="end">Covered parity</text><text x="564" y="155" text-anchor="end">(arbitrage)</text><text x="345" y="183">Uncovered parity (forecast)</text><text x="340" y="265" text-anchor="middle">Forward rate as the average forecast</text></g></svg>`;

export default {
  slug: 'exchange-rate-parity',
  title: 'Exchange-rate parity',
  blurb: 'Three parity conditions give three different answers to “what should the euro be worth?”. Learn which one is an arbitrage, which is a forecast with a poor record, which works only over years, and when to use each.',
  status: 'reviewed',
  objectives: [
    'Calculate a forward rate from covered parity, and the interest rate implied by a forward that departs from it.',
    'Distinguish covered parity, an arbitrage relation, from uncovered parity, a forecast.',
    'Calculate the return and break-even exchange rate of a carry trade, and explain what risk it pays for.',
    'Calculate exchange rates implied by absolute and relative purchasing power parity, and the real exchange rate.',
    'Choose the parity condition that fits a question and a horizon, and state what the evidence says about it.',
  ],
  prerequisites: [
    { lesson: 'f13/foreign-exchange-markets', why: 'You need base and quote currencies, forward rates and forward points.' },
    { lesson: 'f00/interest-and-inflation', why: 'Parity conditions compare interest rates and inflation in two countries.' },
    { lesson: 'f00/decision-principles', why: 'Two of the three conditions rest on arbitrage and the law of one price.' },
  ],
  case: 'lantern',

  concept: [
    { case: `Ana Lim has fixed the price of the euros Lantern will pay in November. The next question is what the euro ought to be worth, and there are three numbers on the desk. On 30 May 2031 the euro costs $${r4(S.eurUsd)}. The six-month forward rate, from two interest rates, is <b>${r4(F.eurUsd.forward)}</b>. Prices have risen faster in the United States than in the euro area since 2028, and allowing for that gives <b>${r4(Y.relative)}</b>. And a flat white costs $${f2(P.coffeeUsd)} at Lantern and €${f2(P.coffeeEur)} in a café in Varese, which would be the same money at <b>${r4(coffee.implied)}</b>. (All fictional.)` },
    { p: 'Each number is called a “parity” rate, and no two agree. Nobody has made a mistake in the arithmetic. The three numbers answer different questions, and the skill is to know which question you are asking.' },
    { list: [
      '<b>Interest rates and the forward.</b> At what rate can I agree today to exchange currencies later? This is covered parity.',
      '<b>Interest rates and the future spot rate.</b> Where will the currency go? Uncovered parity gives a forecast.',
      '<b>Prices and the spot rate.</b> At what rate would money buy the same goods in both places? This is purchasing power parity.',
    ] },
    { p: 'All three grow from the <g>law of one price</g>: the same thing should cost the same wherever you buy it. How closely each holds depends on how easily people can act on a difference. Money moves between currencies in seconds, goods move in weeks, and a café seat in Varese does not move at all.' },
    { callout: 'key', title: 'Arbitrage, forecast or tendency', html: 'Covered parity is held in place by trades with every price fixed in advance. Uncovered parity is a theory about what people expect. Purchasing power parity is a slow pull over years. Trust them, and use them, accordingly.' },
  ],

  theory: [
    { h: 'How prices, interest rates and currencies are linked' },
    { figure: { svg: links, caption: 'Four quantities and the links between them. The solid line is an arbitrage; the dashed lines are theories about what people expect.',
      alt: 'A square of four boxes. Top left: difference in inflation. Top right: difference in interest rates. Bottom left: expected change in the spot rate. Bottom right: forward premium or discount. A solid line down the right side is labelled covered parity (arbitrage). Dashed lines: along the top, equal real interest rates; down the left, relative purchasing power parity; along the bottom, forward rate as the average forecast; and a diagonal from interest rates to the expected change in the spot rate, uncovered parity (forecast).' } },
    { p: `If every link held, the whole square would give one answer. In Ana’s figures it does not. One-year interest rates favour the dollar by ${pc(irp)}%, but the average inflation gap since 2028 is only ${pc(inflationGap)}% a year. If that gap is any guide to the coming year, <g>real interest rate</g>s differ between the two economies. So a forward rate and a price comparison need not agree, even before anyone makes a poor forecast.` },

    { h: 'Covered parity: a price set by arbitrage' },
    { p: `Put $1 to work until November in two ways. Keep it in dollars at ${pc(R.usd)}% a year, and half a year’s simple interest makes it $${r4(growUsd)}. Or buy euros at ${r4(S.eurUsd)}, deposit the €${euros.toFixed(6)} at ${pc(R.eur)}% and sell the resulting €${eurosLater.toFixed(6)} forward today. Every rate in the second route is fixed today too, so it carries no currency risk. Two riskless routes should pay the same:` },
    { math: String.raw`${eurosLater.toFixed(6)} \times F = ${r4(growUsd)} \quad\Rightarrow\quad F = ${r4(F.eurUsd.forward)}` },
    { p: `That is <g>covered interest-rate parity</g>. “Covered” means that the future exchange is locked in by the forward contract. Suppose instead that the forward traded at ${r4(FX.tradedForward)} (a fictional quote). A trader could borrow $${f0(big)} at ${pc(R.usd)}%, buy euros, deposit them and sell them forward, ending with $${f0(bigDollars)} against a debt of $${f0(bigOwed)}: $${f0(bigDollars - bigOwed)} for no currency risk. Everyone selling euros forward would push the forward rate back down.` },

    { h: 'The cross-currency basis: when the arbitrage is not free' },
    { p: `Turn the same trade round and it becomes a way to borrow. Borrow euros, swap them for dollars at spot and agree to buy the euros back at ${r4(FX.tradedForward)}. The dollars obtained this way cost ${pc(Y.impliedDollarRate)}% a year, against ${pc(R.usd)}% for borrowing them directly. The difference, ${f0(bp)} <g>basis point</g>s (hundredths of a percentage point) here, is a <g>cross-currency basis</g>. Under exact covered parity it is zero.` },
    { p: `It is often said that arbitrage always keeps it there. That was close to true before 2007. Du, Tepper and Verdelhan (2018) show that around the failure of Lehman Brothers in 2008 the three-month gap reached about 200 basis points for some currencies, and that from 2010 to 2015 it still averaged about 24 basis points in absolute size for the G10 group of major currencies. Neither credit risk nor trading costs explained it. It widened when contracts crossed the end of a quarter, when banks report their balance sheets, which points to a cause: the arbitrage uses a bank’s balance sheet, and since the crisis that space has had a price.` },
    { p: 'So say that covered parity held closely before the crisis and has held <b>only approximately since 2008</b>. The figures above end in 2015, and this lesson gives no current one because we could not verify it. A few tenths of a per cent is large for something called an arbitrage and small for a business checking a quote: parity is still the right first calculation for a forward price.' },
    { callout: 'note', title: 'The sign of the basis', html: `This course measures the basis as the cost of dollars through the other currency minus the direct dollar rate, so a positive number means that dollars are dearer through the swap. Dealers usually quote the gap on the other currency’s interest rate, which reverses the sign: they would call this about −${f0(bp)}. In F08 “basis” means something else, the gap between spot and futures prices.` },

    { h: 'Uncovered parity: the same sum, read as a forecast' },
    { p: `Now remove the forward contract. An investor who holds a foreign currency without cover earns its interest and takes whatever the exchange rate does. <g>Uncovered interest-rate parity</g> says that, on average, the two cancel: the currency with the higher interest rate is expected to weaken by the interest difference. One-year rates are ${pc(R.usd)}% on dollars and ${pc(R.jpy)}% on yen, so the dollar, at ${r2(S.usdJpy)} yen today, would be expected to buy ${r2(S.usdJpy)} × ${(1 + R.jpy).toFixed(3)} ÷ ${(1 + R.usd).toFixed(3)} = ${r2(Y.uipYen)} yen in a year.` },
    { p: 'The arithmetic is identical to covered parity. The claim is not. Covered parity says what a contract costs today, and a trader can profit if it is wrong. Uncovered parity says what people expect. It can fail for years without offering anyone a riskless profit.' },
    { p: `And as a forecast it has done badly. Researchers compare many past forward premiums with what the spot rate then did, and fit a line (a regression). Its slope says how far the spot rate moved, on average, for each 1% of forward premium. If the theory held, the slope would be 1: a currency at a 3% premium would go on to rise by 3%. A negative slope means that it tended to fall instead. The average over more than 75 published studies was ${pc(slope.old / 100).replace('-', '−')}, reported by Froot and Thaler in 1990: high-interest currencies had tended to rise, not fall. A 2021 re-examination of 3,643 estimates from 91 articles found the puzzle smaller. After allowing for publication bias and faulty specifications, slopes were about ${slope.low} to ${slope.high} for developed countries’ currencies, still well short of 1, and about 0.95 to 1.16 for emerging ones, close to the theory.` },
    { table: { caption: 'What each slope would mean for the dollar against the yen over a year (fictional rates)', head: ['Slope', 'Where it comes from', 'Change in the dollar', 'USD/JPY'], align: ['r', 'l', 'r', 'r'],
      rows: [
        ['1', 'Uncovered parity', sp(premiumYen), r2(Y.uipYen)],
        [`${slope.low} to ${slope.high}`, 'Re-estimate of 2021, developed currencies', `${sp(slope.low * premiumYen)} to ${sp(slope.high * premiumYen)}`, `${r2(slopeSpot(slope.low))} to ${r2(slopeSpot(slope.high))}`],
        ['0', 'If the premium told us nothing', '0.00%', r2(S.usdJpy)],
        ['−0.88', 'Average of older studies', sp(slope.old * premiumYen), r2(slopeSpot(slope.old))],
      ], note: 'Change in the dollar = slope × −2.87%, leaving out the regression’s constant. The slopes are averages across many currencies and years. Actual yearly moves are far larger than any of these numbers, so none is a useful forecast on its own.' } },
    { p: 'Why does the theory miss? One side says that the extra return is fair pay for risk: a high-interest currency may be the one that falls hardest just when investors can least afford it. The other side says that investors make repeated errors, adjusting too slowly to changes in interest rates. Economists still disagree, and both can be true at once.' },

    { h: 'The carry trade' },
    { p: `A <g>carry trade</g> is a bet against uncovered parity: borrow the low-interest currency, hold the high-interest one and leave the exchange rate uncovered. Take $1 invested, funded by borrowing ¥${f0(S.usdJpy)} at ${pc(R.jpy)}%. After a year the dollar has become $${(1 + R.usd).toFixed(3)}, and ¥${f2(yenOwed)} is owed.` },
    { table: { caption: 'Yen carry trade for one year: profit per dollar invested (fictional)', head: ['USD/JPY in a year', 'Dollars held', 'Dollars to repay the yen', 'Profit'], align: ['r', 'r', 'r', 'r'],
      rows: carryRows.map((x) => [r2(x), (1 + R.usd).toFixed(4), (yenOwed / x).toFixed(4), Math.abs(carryAt(x)) < 1e-9 ? '0.00%' : sp(carryAt(x))]) } },
    { p: `If nothing moves the trade earns the interest difference, ${pc(carryAt(S.usdJpy))}%. It breaks even at ${r2(Y.uipYen)}, the rate uncovered parity expects. If the yen strengthens to ${f0(FX.carryLater)} it loses ${pc(-carryAt(FX.carryLater))}%, more than a year and a half of carry. The interest is certain and the exchange rate is not, so the ${pc(carryAt(S.usdJpy), 0)}% comes with a risk attached: it is not a gift. Losses can also feed on themselves in a <g>liquidity spiral</g>: when many traders have borrowed the same currency, a rise in it forces some to buy it back, which pushes it up further.` },

    { h: 'Purchasing power parity in levels' },
    { p: `<g>Purchasing power parity</g> (PPP) applies the law of one price to goods. In its <b>absolute</b> form, the exchange rate should make a basket of goods cost the same in both countries. For the flat white: $${f2(P.coffeeUsd)} ÷ €${f2(P.coffeeEur)} = $${r4(coffee.implied)} a euro. The market rate is ${r4(S.eurUsd)}, so judged by coffee alone the euro is ${r4(S.eurUsd)} ÷ ${r4(coffee.implied)} − 1 = −${pc(-coffee.valuation, 0)}%: undervalued by about a sixth.` },
    { p: 'Nobody can profit from that gap. A flat white cannot be shipped from Varese, and most of its price is not coffee: it is rent, wages and tax, which are local. Goods that cannot be traded keep price levels apart, and since rent and wages are usually lower in poorer countries, their currencies usually look “undervalued” on this test.' },
    { p: '<i>The Economist</i>’s Big Mac index makes the comparison with a burger. In July 2026 the raw index, read from a public copy of its data, put the euro area 14% <i>above</i> the dollar and Japan 50% below it. Burgers in 2026 called the euro dear; Ana’s fictional coffee in 2031 calls it cheap. A one-product index is a light guide to price levels. It is not a forecast, and certainly not a trading signal.' },

    { h: 'Purchasing power parity in changes, and the real exchange rate' },
    { p: `The <b>relative</b> form asks less: whatever the starting gap, the exchange rate should change to offset the difference in inflation. The euro cost $${r4(P.spot2028)} in 2028. In the three years since, US prices rose ${pc(P.usInflation, 1)}% a year and euro-area prices ${pc(P.euroInflation, 1)}% (fictional):` },
    { math: String.raw`${r4(P.spot2028)} \times \left(\frac{1.029}{1.020}\right)^{3} = ${r4(Y.relative)}` },
    { p: `Prices rose faster in the United States, so the dollar should have lost ground, and it did. The market rate, ${r4(S.eurUsd)}, is ${pc(Y.aboveRelative, 1)}% above that level. The <g>real exchange rate</g> says the same thing directly: it is the nominal rate adjusted for price levels, S × (foreign prices ÷ home prices). Set it to 1 in 2028 and it is ${r2(S.eurUsd / P.spot2028 * euroLevel / usLevel)} now. European goods have become about ${pc(Y.real - 1, 0)}% dearer for Americans, compared with American goods, in three years.` },
    { callout: 'key', title: 'Why 1.3529 and 1.1088 do not contradict each other', html: `Absolute PPP asks whether the <i>level</i> of prices is equal: it is not, by ${pc(-coffee.valuation, 0)}% for one drink. Relative PPP asks whether the exchange rate has kept up with <i>changes</i> in prices since 2028: it has, within ${pc(Y.aboveRelative, 0)}%. A gap that rent and wages keep open can stay the same size for decades while relative PPP holds perfectly.` },
    { p: `The evidence favours patience. Taylor and Taylor (2004), reviewing data that include two centuries of dollar–sterling rates, conclude that neither form holds closely in the short run and that both hold reasonably well over long periods. They report a consensus from the 1990s that half of a deviation disappears in three to five years, though newer studies they review find that large gaps close faster. With a half-life of ${P.halfLife} years, 1 − 0.5<sup>1/${P.halfLife}</sup> = ${pc(Y.gapClosesPerYear, 0)}% of a gap closes each year. That is far too slow to help with a payment due in November.` },

    { h: 'Which parity for which question?' },
    { table: { caption: 'Choosing a parity condition', head: ['Question', 'Use', 'Here', 'How far to trust it'], align: ['l', 'l', 'r', 'l'],
      rows: [
        ['What is a fair price today for euros in November?', 'Covered parity', r4(F.eurUsd.forward), 'To within a few tenths of a per cent a year'],
        ['Where will the euro be in a year?', 'Uncovered parity, at best a starting point', r4(F.eurUsdYear.forward), 'Hardly at all: moves are much larger than the forecast'],
        ['Has the euro kept pace with prices since 2028?', 'Relative PPP', r4(Y.relative), 'Over many years, roughly'],
        ['How do price levels compare?', 'Absolute PPP, with a broad basket', r4(coffee.implied), 'A comparison of living costs, not a target for the rate'],
      ], note: 'Fictional rates and prices. The uncovered-parity figure uses one-year interest rates.' } },
  ],

  formulas: [
    { id: 'xp-covered', name: 'Covered interest-rate parity (simple interest)',
      tex: String.raw`F = S \times \frac{1 + r_q T}{1 + r_b T}`,
      where: [['F', 'Forward rate, quote currency per unit of base', ''], ['S', 'Spot rate, quoted the same way', ''], ['r_q', 'Yearly interest rate on the quote currency', 'decimal'], ['r_b', 'Yearly interest rate on the base currency', 'decimal'], ['T', 'Time to delivery', 'years']],
      assumptions: 'No trading costs, equal borrowing and lending rates, no default, and free use of a balance sheet.',
      note: 'Uncovered parity uses the same expression for the expected future spot rate. There it is a forecast, not an arbitrage.' },
    { id: 'xp-basis', name: 'Implied interest rate and cross-currency basis',
      tex: String.raw`i = \frac{1}{T}\left[(1 + r_b T)\,\frac{F}{S} - 1\right], \qquad \text{Basis} = i - r_q`,
      where: [['i', 'Yearly cost of the quote currency when borrowed through the base currency and a swap', 'decimal'], ['F', 'Forward rate actually traded', ''], ['S', 'Spot rate', ''], ['r_b', 'Yearly rate on the base currency', 'decimal'], ['r_q', 'Yearly rate on the quote currency, borrowed directly', 'decimal'], ['T', 'Time to delivery', 'years']],
      assumptions: 'Zero under exact covered parity. Dealers usually quote the opposite sign.' },
    { id: 'xp-carry', name: 'Carry-trade return, per unit of the currency held',
      tex: String.raw`\text{Return} = (1 + r_h) - (1 + r_f)\,\frac{S_0}{S_1}`,
      where: [['r_h', 'Interest rate on the currency held', 'decimal'], ['r_f', 'Interest rate on the currency borrowed', 'decimal'], ['S_0', 'Spot rate at the start, borrowed currency per unit of the held one', ''], ['S_1', 'Spot rate at the end, quoted the same way', '']],
      assumptions: 'One year, no margin costs or spreads.',
      note: 'The return is zero when the later spot rate equals the uncovered-parity rate.' },
    { id: 'xp-ppp', name: 'Purchasing power parity',
      tex: String.raw`S_{\text{abs}} = \frac{P_h}{P_f}, \qquad S_{\text{rel}} = S_0\left(\frac{1 + \pi_h}{1 + \pi_f}\right)^{n}`,
      where: [[String.raw`S_{\text{abs}}`, 'Rate that equalises price levels, home currency per foreign unit', ''], [String.raw`S_{\text{rel}}`, 'Rate that offsets inflation since the start date', ''], ['P_h', 'Price at home, in home currency', ''], ['P_f', 'Price abroad, in foreign currency', ''], ['S_0', 'Spot rate at the start', ''], [String.raw`\pi_h`, 'Yearly inflation at home', 'decimal'], [String.raw`\pi_f`, 'Yearly inflation abroad', 'decimal'], ['n', 'Years since the start', 'years']],
      assumptions: 'Home is the quote currency’s country. Relative PPP assumes nothing real changed since the start date.' },
    { id: 'xp-real', name: 'Real exchange rate',
      tex: String.raw`Q = S \times \frac{P_f}{P_h}`,
      where: [['Q', 'Real exchange rate: foreign prices in home money, relative to home prices', ''], ['S', 'Nominal rate, home currency per foreign unit', ''], ['P_f', 'Foreign price level', ''], ['P_h', 'Home price level', '']],
      assumptions: 'With price indices, only changes in Q mean anything.', note: 'A rising Q means that foreign goods are becoming dearer compared with home goods.' },
  ],

  examples: [
    { level: 'simple', title: 'A forward rate from two deposit rates', fictional: true,
      setup: `Spot EUR/USD is ${r4(S.eurUsd)}. Yearly rates are ${pc(R.usd)}% on dollars and ${pc(R.eur)}% on euros. What six-month forward rate leaves nothing to arbitrage? Check it with $1,000,000.`,
      steps: [
        `Half a year of simple interest: dollars grow by 1 + ${R.usd} × 0.5 = ${r4(growUsd)}, euros by 1 + ${R.eur} × 0.5 = ${growEur.toFixed(5)}.`,
        `The dollar is the quote currency, so its growth goes on top: ${r4(S.eurUsd)} × ${r4(growUsd)} ÷ ${growEur.toFixed(5)} = ${r4(F.eurUsd.forward)}.`,
        `Check the dollar route: $1,000,000 × ${r4(growUsd)} = $${f0(1e6 * growUsd)}.`,
        `Check the euro route: $1,000,000 ÷ ${r4(S.eurUsd)} = €${f0(1e6 * euros)}; with interest, €${f0(1e6 * eurosLater)}; sold forward at ${F.eurUsd.forward.toFixed(6)}, $${f0(1e6 * eurosLater * F.eurUsd.forward)}. The same.`,
      ],
      answer: `${r4(F.eurUsd.forward)} dollars a euro.`,
      interpretation: `The euro’s forward price is higher because euros earn less interest, not because anyone expects a rise. Coastline’s quote to Lantern, ${r4(D.fx.varese.bankForward)}, can now be judged: it is parity plus the bank’s margin.` },
    { level: 'challenging', title: 'A carry trade, and a gap in covered parity', fictional: true,
      setup: `(a) A fund borrows yen at ${pc(R.jpy)}% and holds dollars at ${pc(R.usd)}% for a year from USD/JPY ${r2(S.usdJpy)}. What does it earn per dollar invested if the rate is unchanged, and if it falls to ${f0(FX.carryLater)}? (b) Separately, the six-month EUR/USD forward trades at ${r4(FX.tradedForward)}. What do dollars cost when borrowed through euros? Which of the two gaps is an arbitrage?`,
      steps: [
        `(a) For each dollar held, borrow ¥${f0(S.usdJpy)}. In a year the dollar is worth $${(1 + R.usd).toFixed(3)} and the debt is ¥${f0(S.usdJpy)} × ${(1 + R.jpy).toFixed(3)} = ¥${f2(yenOwed)}.`,
        `Rate unchanged: the debt costs ${f2(yenOwed)} ÷ ${r2(S.usdJpy)} = $${(yenOwed / S.usdJpy).toFixed(4)}. Profit ${(1 + R.usd).toFixed(4)} − ${(yenOwed / S.usdJpy).toFixed(4)} = ${sp(carryAt(S.usdJpy))}.`,
        `At ${f0(FX.carryLater)}: the debt costs ${f2(yenOwed)} ÷ ${f0(FX.carryLater)} = $${(yenOwed / FX.carryLater).toFixed(4)}. Profit ${(1 + R.usd).toFixed(4)} − ${(yenOwed / FX.carryLater).toFixed(4)} = ${sp(carryAt(FX.carryLater))}.`,
        `(b) Borrow €1 and sell it for $${r4(S.eurUsd)}. In six months €${growEur.toFixed(5)} is owed, which costs ${growEur.toFixed(5)} × ${r4(FX.tradedForward)} = $${(growEur * FX.tradedForward).toFixed(5)} at the forward.`,
        `The dollars cost ${(growEur * FX.tradedForward).toFixed(5)} ÷ ${r4(S.eurUsd)} − 1 = ${(Y.impliedDollarRate * T * 100).toFixed(3)}% for half a year, or ${pc(Y.impliedDollarRate)}% a year. Against ${pc(R.usd)}% directly, the basis is ${f0(bp)} basis points.`,
      ],
      answer: `(a) ${sp(carryAt(S.usdJpy))} and ${sp(carryAt(FX.carryLater))} per dollar invested. (b) ${pc(Y.impliedDollarRate)}% a year, a basis of ${f0(bp)} basis points.`,
      interpretation: `The larger gap is the risky one. The carry trade’s ${pc(carryAt(S.usdJpy), 0)}% depends on a rate nobody knows. In (b) every price is fixed at the start, so the ${f0(bp)} basis points are close to an arbitrage. They survive only if using a bank’s balance sheet costs about that much.` },
    { level: 'applied', title: 'Is the euro cheap? Two tests, two answers', fictional: true,
      setup: `Farah Delgado, Lantern’s operations manager, sees that a flat white is $${f2(P.coffeeUsd)} at Lantern and €${f2(P.coffeeEur)} in Varese and suggests that Lantern buy extra euros now, “because they are bound to rise”. The euro is ${r4(S.eurUsd)}; it was ${r4(P.spot2028)} three years ago, and inflation has averaged ${pc(P.usInflation, 1)}% in the US and ${pc(P.euroInflation, 1)}% in the euro area. What should Ana make of it?`,
      steps: [
        `Absolute PPP: ${f2(P.coffeeUsd)} ÷ ${f2(P.coffeeEur)} = ${r4(coffee.implied)}. The market rate is ${pc(-coffee.valuation, 0)}% lower, so on this drink the euro looks cheap.`,
        `Ask what holds the gap open. Coffee beans are traded worldwide, but rent, wages and tax are local. The gap may only show that a café costs more to run in one town than in the other.`,
        `Relative PPP: ${r4(P.spot2028)} × (1.029 ÷ 1.020)³ = ${r4(Y.relative)}. The market rate is ${pc(Y.aboveRelative, 1)}% <i>higher</i>. Since 2028 the euro has risen slightly more than inflation justifies.`,
        `Speed: suppose the whole ${pc(-coffee.valuation, 0)}% gap were real and had a half-life of ${P.halfLife} years. After eight years ${pc(-gapAfter, 1)}% would still remain, and the correction could come through prices instead of the exchange rate.`,
      ],
      answer: `Do not buy extra euros. One test calls the euro ${pc(-coffee.valuation, 0)}% cheap, the other calls it ${pc(Y.aboveRelative, 0)}% dear, and neither says when it will move.`,
      interpretation: 'Price comparisons can inform a decision that lasts for years, such as where to open a roastery. They cannot justify a currency position for six months. Lantern needs the euros it owes, and no more.' },
  ],

  demo: [
    { widget: 'xp-paths', intro: 'Start with the case’s rates and a slope of 0.34, the middle of the 2021 range for developed currencies: the forecast rises much less than the forward. Set the slope to 1 and the two lines become one, which is uncovered parity. Set it to −0.88 and the forecast turns the other way. The forward never moves. Then set both inflation rates equal and see which line goes flat.' },
    { widget: 'xp-carry', intro: 'Move the later dollar–yen rate until the profit is zero, and compare that rate with uncovered parity’s forecast. How large a move in the yen wipes out a year of interest?' },
  ],

  mistakes: [
    { title: 'Thinking that the high-rate currency should strengthen under parity', html: 'News reports often say that a currency rose because its interest rate went up, and a surprise rise can do that at once. But both interest parities say that, from then on, the higher-rate currency is at a forward <i>discount</i> and is expected to weaken. The interest is compensation for that.' },
    { title: 'Mixing up covered and uncovered parity', html: 'They share a formula, not a meaning. Covered parity prices a contract and is enforced by trades. Uncovered parity forecasts a rate and is enforced by nothing. Evidence against the forecast is not evidence that forwards are mispriced.' },
    { title: 'Saying that covered parity always holds', html: 'It held closely before the financial crisis and has held only approximately since 2008. Say “approximately”, and explain why: the trade uses a balance sheet that is not free.' },
    { title: 'Using PPP as a trading signal', html: `A currency can look ${pc(-coffee.valuation, 0)}% cheap for decades if rent and wages keep price levels apart. Even true gaps close at perhaps ${pc(Y.gapClosesPerYear, 0)}% a year.` },
    { title: 'Turning the inflation ratio upside down', html: `Home inflation goes on top when the rate is quoted in home currency per foreign unit. The upside-down version gives ${r4(P.spot2028 * (euroLevel / usLevel))}, a stronger dollar after higher US inflation. Check the direction: the currency losing purchasing power faster should weaken.` },
  ],

  application: [
    { p: `<b>Checking a quote.</b> A treasurer’s everyday use of parity is covered parity. Coastline’s ${r4(D.fx.varese.bankForward)} can be compared with ${r4(F.eurUsd.forward)} in a minute, using spot and two interest rates. A gap of 15 points on a small order is a margin; a gap of 150 would be a reason to ring another bank.` },
    { p: `<b>Setting a budget rate.</b> A company planning next year’s costs in euros needs one number. Many use the forward rate. It is a price at which the plan can be locked in, whatever its record as a forecast. If the company does not hedge, the budget should show a range as well as a number.` },
    { p: `<b>Answering “free money”.</b> Offers to “earn ${pc(carryAt(S.usdJpy), 0)}% by borrowing in yen” appear whenever interest rates differ. Three questions deal with them. At what exchange rate does the profit disappear? (Here, ${r2(Y.uipYen)}: a fall of ${pc(-premiumYen, 1)}% in the dollar.) What happens if the yen rises by 10%? Who bears the loss, and with how much borrowed money? A household or a café with dollar income that borrows in yen has taken on a currency risk it did not have before. (This is education, not investment advice.)` },
    { p: '<b>Comparing countries.</b> When a hotel group or a university compares salaries or prices abroad, market exchange rates mislead, because they ignore local price levels. Broad PPP rates from international statistical agencies, built from thousands of prices, are the right tool. One coffee is not.' },
    { case: 'Ana keeps the forward already bought and turns down the extra euros. The forward was the price of a contract, not a view. The next module turns from prices to rules: who regulates banks and markets, and what a professional owes a client.' },
  ],

  summary: [
    `Three parity rates for one euro: ${r4(F.eurUsd.forward)} (six-month forward), ${r4(Y.relative)} (inflation since 2028) and ${r4(coffee.implied)} (one coffee). They answer different questions.`,
    'Covered parity sets the forward rate by arbitrage. It held closely before the crisis and has held only approximately since 2008; the gap is the cross-currency basis.',
    'Uncovered parity reads the same sum as a forecast: the higher-rate currency should weaken. The older average slope was −0.88 instead of 1; a 2021 re-estimate puts it at about 0.23 to 0.45 for developed currencies.',
    `A carry trade earns the interest difference if the rate stands still (${sp(carryAt(S.usdJpy))} here) and breaks even at the uncovered-parity rate. It is never riskless: the exchange rate is left open.`,
    'Absolute PPP compares price levels, which rent and wages keep apart. Relative PPP compares changes, and works roughly over many years.',
    `The real exchange rate adjusts the nominal rate for price levels. With a half-life of ${P.halfLife} years, about ${pc(Y.gapClosesPerYear, 0)}% of a gap closes each year.`,
  ],

  glossary: [
    { term: 'Uncovered interest-rate parity', def: 'The theory that the currency with the higher interest rate is expected to weaken by the interest difference, so that holding either currency earns the same on average. It is a forecast, not an arbitrage.' },
    { term: 'Carry trade', def: 'Borrowing a currency with a low interest rate to hold one with a higher rate, without covering the exchange-rate risk. It earns the interest difference unless the borrowed currency strengthens enough to wipe it out.' },
    { term: 'Cross-currency basis', def: 'The gap between the cost of borrowing a currency directly and the cost of obtaining it by borrowing another currency and swapping it. It is zero when covered interest-rate parity holds exactly.' },
    { term: 'Purchasing power parity', def: 'The theory that exchange rates reflect prices. The absolute form says that a basket of goods should cost the same in both countries; the relative form says that the exchange rate changes to offset the difference in inflation. Abbreviated PPP.' },
    { term: 'Real exchange rate', def: 'The exchange rate adjusted for price levels: foreign prices converted into home currency, divided by home prices. A rise means that foreign goods have become dearer compared with home goods.' },
  ],

  references: [
    { text: 'Du, W., Tepper, A. and Verdelhan, A. (2018). Deviations from covered interest rate parity. <i>Journal of Finance</i>, 73(3), 915–957. (The basis figures here are from the authors’ <a href="https://www.haas.berkeley.edu/wp-content/uploads/Du_Tepper_Verdelhan_Nov12_2016_Manuscript.pdf">November 2016 manuscript</a>.)', url: 'https://econpapers.repec.org/RePEc:bla:jfinan:v:73:y:2018:i:3:p:915-957', checked: '2026-12-22' },
    { text: 'Frydman, R. and Goldberg, M. D. (2002). <i>Imperfect Knowledge, Temporal Instability and an Uncertainty Premium</i>. University of Copenhagen, Department of Economics, Discussion Paper 02-17. (Our source for Froot and Thaler’s 1990 average of −0.88.)', url: 'https://www.economics.ku.dk/research/publications/wp/2002/0217.pdf', checked: '2026-12-22' },
    { text: 'Zigraiova, D., Havranek, T., Irsova, Z. and Novak, J. (2021). How puzzling is the forward premium puzzle? A meta-analysis. <i>European Economic Review</i>, 134.', url: 'https://econpapers.repec.org/RePEc:cpr:ceprdp:15817', checked: '2026-12-22' },
    { text: 'Taylor, A. M. and Taylor, M. P. (2004). The purchasing power parity debate. <i>Journal of Economic Perspectives</i>, 18(4), 135–158. (Reports the half-life consensus of three to five years found by Rogoff in 1996.)', url: 'https://users.ssc.wisc.edu/~mchinn/taylor&taylor_PPP_JEP.pdf', checked: '2026-12-22' },
    { text: '<i>The Economist</i>, Big Mac index, July 2026, read from the copy published by DataHub (not an official <i>Economist</i> page).', url: 'https://datahub.io/core/big-mac-index', checked: '2026-12-22' },
  ],

  checks: [
    { what: 'six-month forward', value: 1.12 * 1.0225 / 1.01375, shown: 1.1297, tol: 0.00005 },
    { what: 'one-year forward and uncovered-parity rate', value: 1.12 * 1.045 / 1.0275, shown: 1.1391, tol: 0.00005 },
    { what: 'relative PPP', value: 1.08 * (1.029 / 1.02) ** 3, shown: 1.1088, tol: 0.00005 },
    { what: 'flat-white PPP', value: 4.6 / 3.4, shown: 1.3529, tol: 0.00005 },
    { what: 'one-year interest gap, per cent', value: (1.045 / 1.0275 - 1) * 100, shown: 1.7 },
    { what: 'yearly inflation gap, per cent', value: (1.029 / 1.02 - 1) * 100, shown: 0.88 },
    { what: '$1 for half a year', value: 1 + 0.045 / 2, shown: 1.0225, tol: 1e-9 },
    { what: 'euros for $1', value: 1 / 1.12, shown: 0.892857, tol: 5e-7 },
    { what: 'those euros with interest', value: 1.01375 / 1.12, shown: 0.905134, tol: 5e-7 },
    { what: 'arbitrage at 1.1310: dollars received', value: 1e7 / 1.12 * 1.01375 * 1.131, shown: 10_237_065, tol: 0.5 },
    { what: 'arbitrage at 1.1310: dollars owed', value: 1e7 * 1.0225, shown: 10_225_000 },
    { what: 'arbitrage at 1.1310: profit', value: 1e7 / 1.12 * 1.01375 * 1.131 - 10_225_000, shown: 12_065, tol: 0.5 },
    { what: 'implied dollar rate, per cent', value: (1.01375 * 1.131 / 1.12 - 1) * 2 * 100, shown: 4.74 },
    { what: 'basis in basis points', value: ((1.01375 * 1.131 / 1.12 - 1) * 2 - 0.045) * 1e4, shown: 24, tol: 0.5 },
    { what: 'implied rate for half a year, per cent', value: (1.01375 * 1.131 / 1.12 - 1) * 100, shown: 2.371, tol: 0.0005 },
    { what: 'dollars owed per euro borrowed', value: 1.01375 * 1.131, shown: 1.14655, tol: 5e-6 },
    { what: 'uncovered-parity USD/JPY', value: 140 * 1.015 / 1.045, shown: 135.98 },
    { what: 'expected change in the dollar at slope 1, per cent', value: (1.015 / 1.045 - 1) * 100, shown: -2.87 },
    { what: 'change at slope 0.23, per cent', value: 0.23 * (1.015 / 1.045 - 1) * 100, shown: -0.66 },
    { what: 'change at slope 0.45, per cent', value: 0.45 * (1.015 / 1.045 - 1) * 100, shown: -1.29 },
    { what: 'change at slope −0.88, per cent', value: -0.88 * (1.015 / 1.045 - 1) * 100, shown: 2.53 },
    { what: 'USD/JPY at slope 0.23', value: 140 * (1 + 0.23 * (1.015 / 1.045 - 1)), shown: 139.08 },
    { what: 'USD/JPY at slope 0.45', value: 140 * (1 + 0.45 * (1.015 / 1.045 - 1)), shown: 138.19 },
    { what: 'USD/JPY at slope −0.88', value: 140 * (1 - 0.88 * (1.015 / 1.045 - 1)), shown: 143.54 },
    { what: 'middle of the 2021 range', value: (0.23 + 0.45) / 2, shown: 0.34 },
    { what: 'yen owed per dollar invested', value: 140 * 1.015, shown: 142.1 },
    { what: 'carry at 150, per cent', value: (1.045 - 142.1 / 150) * 100, shown: 9.77 },
    { what: 'carry unchanged, per cent', value: (1.045 - 142.1 / 140) * 100, shown: 3 },
    { what: 'carry at 135.98', value: 1.045 - 142.1 / (140 * 1.015 / 1.045), shown: 0, tol: 1e-9 },
    { what: 'carry at 130, per cent', value: (1.045 - 142.1 / 130) * 100, shown: -4.81 },
    { what: 'cost of the yen at 150, 140, 135.98 and 130', value: 142.1 / 150 + 1.015 + 1.045 + 142.1 / 130, shown: 0.9473 + 1.015 + 1.045 + 1.0931, tol: 0.0001 },
    { what: 'years of carry lost at 130', value: 4.8077 / 3, shown: 1.6, tol: 0.05 },
    { what: 'coffee: undervaluation, per cent', value: (1 - 1.12 / (4.6 / 3.4)) * 100, shown: 17, tol: 0.5 },
    { what: 'above relative PPP, per cent', value: (1.12 / (1.08 * (1.029 / 1.02) ** 3) - 1) * 100, shown: 1, tol: 0.05 },
    { what: 'real exchange rate, 2028 = 1', value: 1.12 / 1.08 * 1.02 ** 3 / 1.029 ** 3, shown: 1.01 },
    { what: 'share of a gap closed each year, per cent', value: (1 - Math.sqrt(Math.sqrt(0.5))) * 100, shown: 16, tol: 0.5 },
    { what: 'gap left after eight years, per cent', value: (1 - 1.12 / (4.6 / 3.4)) / 4 * 100, shown: 4.3, tol: 0.05 },
    { what: 'inflation ratio upside down', value: 1.08 * (1.02 / 1.029) ** 3, shown: 1.0519, tol: 0.00005 },
    { what: '$1 million in dollars', value: 1e6 * 1.0225, shown: 1_022_500 },
    { what: '$1 million in euros', value: 1e6 / 1.12, shown: 892_857, tol: 0.5 },
    { what: 'with interest', value: 1e6 / 1.12 * 1.01375, shown: 905_134, tol: 0.5 },
    { what: 'Coastline’s margin in points', value: (1.1312 - 1.1297) * 1e4, shown: 15 },
  ],
};
