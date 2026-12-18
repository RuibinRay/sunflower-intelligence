// term-structure-theories.js — F09 · Term-structure theories. Content only; exercises are in term-structure-theories.ex.js.
// Figures from case.js: CURVE, SPOTS, DF, FORWARDS (2 January 2029), LATER and DERIVED.laterForwards (the curve a year
// on: a bear flattener), SCENARIOS (the flattener's humped spot curve). Real-world evidence only from sources opened on
// 18 December 2026: FRED series T10Y3M (daily, from 1982) and USREC (NBER-based recession months), the New York Fed's
// recession-probability page, Estrella and Mishkin (1996), Engstrom and Sharpe (2018) and Bauer and Mertens (2022).
// The FRED episode table and the model value for May 2023 are this lesson's own calculations from those series.
import { CURVE, SPOTS, DF, FORWARDS, LATER, SCENARIOS, DERIVED as D } from './case.js?v=46';
import { forwardRate } from '../../../core/fixedincome.js?v=46';
import { normCdf } from '../../../core/stats.js?v=46';

const pc = (x, d = 2) => (x * 100).toFixed(d);
const f2 = (x) => x.toFixed(2), f3 = (x) => x.toFixed(3), f4 = (x) => x.toFixed(4);
const yrs = CURVE.par.map((_, i) => i + 1);
// what the 2029 curve implied for the 2030 curve under pure expectations: the n-year spot rate in one year = f(1, 1 + n)
const implied = Array.from({ length: 9 }, (_, n) => forwardRate(SPOTS, 1, n + 2));
const slopeNow = CURVE.par[9] - CURVE.par[0], slopeLater = LATER.par[9] - LATER.par[0];
// one-year holding-period returns on zero-coupon government bonds bought on 2 January 2029
const hold = (n, curve) => (1 + curve[n - 2]) ** -(n - 1) / DF[n - 1] - 1;
const H = [2, 5, 10].map((n) => ({ n, implied: hold(n, implied), actual: hold(n, LATER.spots) }));
// liquidity preference: if the one-year rate is expected to stay at 4.00%, the forward's excess is a term premium
const tp12 = FORWARDS[1] - SPOTS[0];
const p2 = DF[1] * 100, p1flat = 100 / (1 + SPOTS[0]), ret2flat = p1flat / p2 - 1;
const flatTp = (FORWARDS[9] - FORWARDS[0]) / 9;   // a premium rising this much a year explains the whole slope
const FL = SCENARIOS.flattener.spots, flPeak = FL.indexOf(Math.max(...FL));
// the New York Fed's model (sourced parameters), and FRED figures used in the text
const NYF = { a: -0.5333, b: -0.6330, spreadNov2026: 0.74882, probNov2027: 0.156895 };
const probit = (s) => normCdf(NYF.a + NYF.b * s);
const may2023 = -1.73;                     // FRED T10Y3M, May 2023 monthly average of daily values
const nyfMay2023 = -1.71, fredNov2026 = 0.67; // NY Fed spread (GS10 minus TB3MS on a bond-equivalent basis); FRED T10Y3M
const EPISODES = [
  ['June–August and November–December 1989', '−0.16', 'August 1990', 14],
  ['July 2000 – January 2001', '−0.70', 'April 2001', 9],
  ['August 2006 – May 2007', '−0.52', 'January 2008', 17],
  ['May – September 2019', '−0.36', 'March 2020', 10],
  ['November 2022 – November 2024', '−1.73', 'None to November 2026', null],
];

export default {
  slug: 'term-structure-theories',
  title: 'Term-structure theories',
  blurb: 'Why does the yield curve slope the way it does, and what is it telling us? Test the expectations, liquidity-preference and market-segmentation theories against the case’s curve a year later, then look at what an inverted curve has, and has not, signalled in real data.',
  status: 'draft',
  objectives: [
    'Describe the usual shapes of the yield curve and the moves known as steepeners and flatteners.',
    'Explain the pure expectations theory and calculate the future spot rates it implies from today’s curve.',
    'Explain the liquidity preference, segmented markets and preferred habitat theories, and estimate a term premium.',
    'Calculate one-year holding-period returns on bonds of different maturities and compare them with what the theories predict.',
    'Evaluate what inversions of the 10-year minus 3-month Treasury spread have and have not been followed by, using sourced data.',
  ],
  prerequisites: [
    { lesson: 'f09/spot-and-forward-rates', why: 'Spot rates, forward rates and how to lock them in.' },
    { lesson: 'f00/finance-time-and-risk', why: 'Risk premiums.' },
  ],
  case: 'lantern',
  concept: [
    { case: `On ${CURVE.date} the government’s par yields run from ${pc(CURVE.par[0])}% at one year to ${pc(CURVE.par[9])}% at ten: the curve slopes upwards. Hollis asks Ana the question every bond investor asks sooner or later. Does the slope mean the market expects rates to rise, or are long bonds simply paying extra for being long? And he has read that when the curve turns upside down a recession follows. Is that true?` },
    { p: 'The <g>yield curve</g> plots yields on bonds of one issuer against their maturities. Its formal name is the <g>term structure of interest rates</g>, and it can be drawn with par yields, spot rates or forward rates, as in the last lesson. Its shape is usually described in four ways.' },
    { list: [
      '<b>Normal (upward-sloping):</b> long yields above short ones, as on the case’s curve.',
      '<b>Inverted (downward-sloping):</b> short yields above long ones; an <g>inverted yield curve</g>.',
      '<b>Flat:</b> yields about the same at every maturity.',
      `<b>Humped:</b> yields rise and then fall. Shift the case’s spot curve by the flattener scenario (1-year up 0.50 points, 10-year down 0.25 points) and it peaks at ${flPeak + 1} years, at ${pc(FL[flPeak], 3)}%, before easing to ${pc(FL[9], 3)}% at ten.`,
    ] },
    { p: `When a curve’s slope changes, traders say it has steepened or flattened. A <g>steepener</g> widens the gap between long and short yields and a <g>flattener</g> narrows it; “bull” means yields fell and “bear” that they rose. A year later, on ${LATER.date}, the case’s curve has moved in a bear flattener: every par yield is higher, but the one-year yield has risen ${pc(LATER.par[0] - CURVE.par[0])} points and the ten-year only ${pc(LATER.par[9] - CURVE.par[9])}, so the gap between them has narrowed from ${pc(slopeNow)} to ${pc(slopeLater)} points.` },
    { table: {
      caption: 'The government par curve a year apart (fictional)',
      head: ['Years', '2 Jan 2029 (%)', '2 Jan 2030 (%)', 'Change (points)'],
      rows: yrs.map((t, i) => [t, f2(CURVE.par[i] * 100), f2(LATER.par[i] * 100), f2((LATER.par[i] - CURVE.par[i]) * 100)]),
      align: ['r', 'r', 'r', 'r'],
    } },
    { p: 'The shape matters to every borrower. When the curve slopes up steeply, borrowing short is cheaper today but leaves the borrower exposed to rising rates when the loan is renewed; borrowing long costs more now but fixes the rate. Brightcup’s ten-year notes, priced off the ten-year end of the curve, are one side of that choice, and the floating-rate debt of lesson 7 is the other.' },
    { p: 'Three families of theory try to explain why the curve has the shape it has. They differ on one question: what does a forward rate tell us?' },
  ],
  theory: [
    { h: 'The pure expectations theory' },
    { p: `The <g>pure expectations theory</g> says that investors care only about expected return, not about risk, so bonds of every maturity must offer the same expected return over any holding period. Then the forward rate for a future year equals the one-year rate investors expect for that year, and a long-term spot rate is the average of the expected short rates over its life. An upward-sloping curve means rates are expected to rise; an inverted curve means they are expected to fall.` },
    { math: String.raw`f_{t-1,\,t} = E\left[\,r_{t-1,\,t}\,\right], \qquad (1 + z_n)^n = (1 + r_{0,1})\,E[1 + r_{1,2}] \cdots E[1 + r_{n-1,n}]` },
    { p: `On the case’s curve the forward for year 2 is ${pc(FORWARDS[1], 3)}%, so the theory says investors expect the one-year rate on 2 January 2030 to be ${pc(FORWARDS[1], 3)}%, up from ${pc(SPOTS[0])}%. More generally, the n-year spot rate expected for a year from now is the forward rate from year 1 to year 1 + n: ${pc(implied[1], 3)}% for two years, ${pc(implied[8], 3)}% for nine. The theory also predicts that every government bond, held for the coming year, is expected to return the same ${pc(SPOTS[0])}% as a one-year bond.` },
    { h: 'Liquidity preference and the term premium' },
    { p: `Most investors are not indifferent to risk. A long bond’s price swings more when rates move (the duration lesson measures by how much), and an investor who may need the money early could have to sell at a loss. The <g>liquidity preference theory</g> says lenders therefore prefer short maturities and must be paid extra to lend long. That extra is the <g>term premium</g>: the amount by which a long bond’s expected return exceeds that of rolling over short bonds, a kind of <g>risk premium</g>. Forward rates then overstate expected future rates:` },
    { math: String.raw`f_{t-1,\,t} = E\left[\,r_{t-1,\,t}\,\right] + \text{term premium}_t` },
    { p: `With a positive term premium the curve slopes upwards even if rates are expected to stay where they are, and it inverts only when rates are expected to fall by more than the premium. If investors expect the one-year rate to stay at ${pc(SPOTS[0])}%, the ${pc(FORWARDS[1], 3)}% forward for year 2 contains a premium of ${pc(tp12)} points. The same curve can therefore be read as “rates will rise” or “rates will stay put and lenders want paying for duration”. Term premiums can’t be observed directly; they are estimated with models, and the estimates differ.` },
    { h: 'Segmented markets and preferred habitat' },
    { p: 'The <g>segmented markets theory</g> goes further. It says that investors and borrowers stick to their own maturities: banks, funding themselves with deposits, buy short bonds; pension funds and life insurers, with promises decades away, buy long ones; and governments and companies borrow where they need to. Each maturity’s yield is then set by supply and demand in its own segment, and forward rates say nothing about expected rates. A government that issues more long bonds, or pension funds that buy more of them, can move long yields on their own.' },
    { p: 'The <g>preferred habitat theory</g> is the compromise most economists find realistic. Investors have preferred maturities, but will leave them if the extra yield elsewhere is large enough. So supply and demand at each maturity matter, through the term premium, and expectations matter too.' },
    { table: {
      caption: 'What each theory says about an upward-sloping curve',
      head: ['Theory', 'Forward rate equals', 'An upward slope means'],
      rows: [
        ['Pure expectations', 'The expected future short rate', 'Rates are expected to rise'],
        ['Liquidity preference', 'Expected rate plus a term premium', 'Rates may be expected to rise, or the premium may explain the slope'],
        ['Segmented markets', 'Nothing in particular', 'Long bonds are scarce relative to demand, or short bonds plentiful'],
        ['Preferred habitat', 'Expected rate plus a premium set by supply and demand', 'Some mix of expected rises and the premium'],
      ],
      align: ['l', 'l', 'l'],
    } },
    { p: `Apply the theories to the case’s curve. Under pure expectations the one-year forwards are the market’s forecast: the one-year rate climbs from ${pc(FORWARDS[0])}% today to ${pc(FORWARDS[9])}% in year 10, a rise of ${pc(FORWARDS[9] - FORWARDS[0])} points. Under liquidity preference, a term premium that grows by ${pc(flatTp, 3)} points for each extra year of maturity would explain the whole of that slope, leaving the expected one-year rate at about ${pc(FORWARDS[0])}% throughout. Anything in between is possible. The curve alone can’t tell the two stories apart; economists use surveys of rate forecasts and statistical models to try.` },
    { h: 'Testing the theories on the case' },
    { p: `A year later the case lets us check. The one-year rate on 2 January 2030 is ${pc(LATER.spots[0])}%, above the ${pc(FORWARDS[1], 3)}% forward: rates rose more than the curve implied. The whole 2030 spot curve lies above the forward-implied curve (two years: ${pc(LATER.spots[1], 3)}% against ${pc(implied[1], 3)}%; nine years: ${pc(LATER.spots[8], 3)}% against ${pc(implied[8], 3)}%), so holders of long bonds did worse than holders of one-year bonds, not better. That is one year of a fictional curve and proves nothing: under every theory, rates will sometimes rise more than forward rates implied and sometimes less. What the theories disagree about is the average over many years. Testing them needs decades of data, and the answer depends on how the market’s expectations are measured.` },
    { h: 'What an inverted curve has, and has not, signalled' },
    { p: 'In the United States the slope that has been studied most is the 10-year Treasury yield minus the 3-month Treasury bill yield. In a 1996 article published by the Federal Reserve Bank of New York, Estrella and Mishkin showed that this spread predicted US recessions two to six quarters ahead and did significantly better than other financial and macroeconomic indicators. A 2022 Economic Letter from the Federal Reserve Bank of San Francisco by Bauer and Mertens reported that the Treasury curve had inverted before every one of the ten US recessions since 1955, and that the 10-year minus 3-month spread was the most reliable of the spreads they compared, with a recession typically following within one or two years.' },
    { p: 'The Federal Reserve Bank of New York publishes a monthly estimate of the probability of a recession twelve months ahead from this spread alone, using a probit model fitted to data from January 1959 to December 2009:' },
    { math: String.raw`P(\text{recession in 12 months}) = \Phi(\alpha + \beta \times \text{spread}), \qquad \alpha = ${NYF.a},\; \beta = ${NYF.b}` },
    { p: `Here Φ is the standard normal cumulative probability and the spread is the monthly average in percentage points. In its update of 4 December 2026 the model put the November 2026 spread at ${NYF.spreadNov2026.toFixed(2)} points and the probability of a recession by November 2027 at ${pc(NYF.probNov2027, 1)}%. At a spread of zero it gives ${pc(probit(0), 1)}%. Applying the same parameters to FRED’s monthly average for May 2023, ${may2023.toFixed(2)} points, gives ${pc(probit(may2023), 0)}%. The New York Fed’s own spread is not quite FRED’s T10Y3M: it converts the 3-month bill’s discount rate to a bond-equivalent yield before subtracting, so its monthly figures differ by up to a few tenths of a point (FRED’s average for November 2026 is ${fredNov2026.toFixed(2)}). On its own spread for May 2023, ${nyfMay2023.toFixed(2)} points, the model also gives about ${pc(probit(nyfMay2023), 0)}%, its highest reading for any month since 1981.` },
    { p: 'FRED’s daily series of the spread starts in 1982. Matching the months in which its average was negative against FRED’s NBER-based recession indicator gives the record below.' },
    { table: {
      caption: 'Months in which the 10-year minus 3-month Treasury spread averaged below zero, and the recessions that followed (from FRED series T10Y3M and USREC, retrieved 18 December 2026)',
      head: ['Negative monthly averages', 'Lowest monthly average (points)', 'Next recession month', 'Months from first negative month'],
      rows: EPISODES.map((e) => [e[0], e[1], e[2], e[3] == null ? '—' : String(e[3])]),
      align: ['l', 'r', 'l', 'r'],
      note: 'Recession months are those FRED’s USREC series marks as 1 (the month after the NBER peak through the trough). Short negative spells in February 2020 and in March–April and June–August 2025 are left out. Averages are this lesson’s calculations from FRED’s daily data.',
    } },
    { p: 'Four inversions in a row were followed by recessions, 9 to 17 months later. Then came the longest and deepest inversion in the series: the spread was below zero every trading day from late October 2022 to mid-December 2024, and reached −1.89 points on 4 May 2023. As of the latest data on FRED, for November 2026, no recession had followed; NBER dates recessions only after the fact, so the latest months could still change. The 2019 case needs care too: the recession that followed began in March 2020, with the COVID-19 pandemic, which no bond market could have foreseen in 2019.' },
    { p: 'So the record supports a careful statement. Inversions have preceded every US recession of the past several decades, at variable lags of roughly one to two years; they have not been followed by a recession every time, most recently in 2022–24; and the curve gives no date. Nor does an inversion cause a recession. Engstrom and Sharpe, at the Federal Reserve Board, argued in 2018 that the spread’s forecasting power mostly reflects what the market expects the Federal Reserve to do: investors who expect a slowdown expect rate cuts, which pull long yields below short ones. On that reading the curve is a summary of the market’s forecast, and it can be wrong. They also found that a near-term forward spread (the forward rate six quarters ahead minus the 3-month rate) predicted better than long spreads, which are affected by term premiums.' },
  ],
  formulas: [
    { id: 'ts-pe', name: 'Pure expectations: the expected future spot rate',
      tex: String.raw`E[z_{n}(1)] = f_{1,\,1+n} = \left[\frac{(1 + z_{1+n})^{1+n}}{1 + z_1}\right]^{1/n} - 1`,
      where: [[String.raw`E[z_n(1)]`, 'The n-year spot rate expected one year from now', ''], [String.raw`f_{1,1+n}`, 'Today’s forward rate from year 1 to year 1 + n', ''], [String.raw`z_t`, 'Today’s t-year spot rate', '']],
      assumptions: 'Investors are indifferent to risk, so all maturities offer the same expected return.' },
    { id: 'ts-tp', name: 'Liquidity preference: forward rate and term premium',
      tex: String.raw`f_{t-1,\,t} = E[r_{t-1,\,t}] + TP_t`,
      where: [[String.raw`f_{t-1,t}`, 'One-year forward rate for year t', ''], [String.raw`E[r_{t-1,t}]`, 'Expected one-year rate in year t', ''], [String.raw`TP_t`, 'Term premium for year t, usually positive and rising with t', '']] },
    { id: 'ts-hpr', name: 'One-year holding-period return on a zero-coupon bond',
      tex: String.raw`R = \frac{P_1}{P_0} - 1 = \frac{(1 + z_{n-1}')^{-(n-1)}}{(1 + z_n)^{-n}} - 1`,
      where: [[String.raw`R`, 'Return over the year', ''], [String.raw`P_0, P_1`, 'Price today and in one year, per 1 of face', '$'], [String.raw`z_n`, 'Today’s n-year spot rate', ''], [String.raw`z_{n-1}'`, 'The (n − 1)-year spot rate in one year', '']],
      note: 'If z′ equals the forward-implied rate, R equals today’s one-year rate for every n.' },
    { id: 'ts-probit', name: 'The New York Fed’s recession-probability model',
      tex: String.raw`P = \Phi(\alpha + \beta \times S)`,
      where: [[String.raw`P`, 'Probability of a US recession twelve months ahead', ''], [String.raw`\Phi`, 'Standard normal cumulative distribution function', ''], [String.raw`S`, '10-year Treasury yield minus 3-month bill yield, monthly average', 'points'], [String.raw`\alpha, \beta`, 'Estimated on 1959–2009 data: −0.5333 and −0.6330', '']] },
  ],
  examples: [
    { level: 'simple', title: 'What the curve expects, if expectations are all that matter', fictional: true,
      setup: `Today’s spot rates are ${pc(SPOTS[0], 4)}% (1 year), ${pc(SPOTS[1], 4)}% (2 years) and ${pc(SPOTS[2], 4)}% (3 years). Under the pure expectations theory, what one-year and two-year rates does the market expect a year from now? Compare them with the curve on 2 January 2030.`,
      steps: [
        `Expected one-year rate in a year: f(1,2) = ${f4((1 + SPOTS[1]) ** 2)} ÷ ${f4(1 + SPOTS[0])} − 1 = ${pc(FORWARDS[1], 3)}%.`,
        `Expected two-year rate in a year: f(1,3) = (${f4((1 + SPOTS[2]) ** 3)} ÷ ${f4(1 + SPOTS[0])})<sup>½</sup> − 1 = ${pc(implied[1], 3)}%.`,
        `On 2 January 2030 the one-year rate is ${pc(LATER.spots[0], 3)}% and the two-year spot rate ${pc(LATER.spots[1], 3)}%.`,
        `Both came out higher than expected, by ${pc(LATER.spots[0] - FORWARDS[1], 3)} and ${pc(LATER.spots[1] - implied[1], 3)} points.`,
      ],
      answer: `Expected: ${pc(FORWARDS[1], 2)}% and ${pc(implied[1], 2)}%. Actual: ${pc(LATER.spots[0], 2)}% and ${pc(LATER.spots[1], 2)}%.`,
      interpretation: 'If the theory holds, the errors should average out to zero over many years. One year’s miss is not a test.' },
    { level: 'challenging', title: 'Pricing a term premium', fictional: true,
      setup: `An investor is sure the one-year rate will stay at ${pc(SPOTS[0])}% next year. The two-year zero-coupon bond costs ${f3(p2)} per 100 (two-year spot ${pc(SPOTS[1], 4)}%). How much does the investor expect to earn by buying it and selling after one year, and what term premium does the curve contain on this view?`,
      steps: [
        `In a year the bond will be a one-year zero; at ${pc(SPOTS[0])}% it will be worth 100 ÷ ${f2(1 + SPOTS[0])} = ${f3(p1flat)}.`,
        `Expected return: ${f3(p1flat)} ÷ ${f3(p2)} − 1 = ${pc(ret2flat, 3)}%, against ${pc(SPOTS[0])}% on a one-year bond.`,
        `The forward rate for year 2 is ${pc(FORWARDS[1], 3)}%; on this view the expected rate is ${pc(SPOTS[0])}%, so the term premium is ${pc(tp12, 3)} points.`,
        `The extra expected return on the two-year bond equals that premium: ${pc(ret2flat, 3)}% − ${pc(SPOTS[0])}% = ${pc(ret2flat - SPOTS[0], 3)} points.`,
      ],
      answer: `${pc(ret2flat, 2)}% expected, a term premium of about ${pc(tp12, 2)} points.`,
      interpretation: 'Under liquidity preference this is the reward for bearing the risk that rates rise and the bond is sold at a loss. Under pure expectations the investor’s view is simply out of line with the market, which expects the rate to rise to 4.31%.' },
    { level: 'applied', title: 'A bear flattener and three bond holders', fictional: true,
      setup: `On 2 January 2029 three fictional investors each buy government zero-coupon bonds: a bank buys two-year zeros, a fund five-year zeros and a life insurer ten-year zeros. They value them a year later on the 2030 curve. Under pure expectations each expected to earn the one-year rate of ${pc(SPOTS[0])}%. What did they earn?`,
      steps: [
        `Prices today: DF<sub>2</sub> = ${f4(DF[1])}, DF<sub>5</sub> = ${f4(DF[4])}, DF<sub>10</sub> = ${f4(DF[9])} per 1 of face.`,
        `A year later they are 1-, 4- and 9-year zeros, priced at the 2030 spot rates of ${pc(LATER.spots[0], 3)}%, ${pc(LATER.spots[3], 3)}% and ${pc(LATER.spots[8], 3)}%.`,
        `Returns: ${H.map((h) => `${h.n}-year ${pc(h.actual, 2)}%`).join('; ')}.`,
        `Had the 2030 curve matched the forward-implied one, each would have earned exactly ${pc(H[0].implied, 2)}%.`,
      ],
      answer: `${H.map((h) => `${pc(h.actual, 2)}%`).join(', ')}: the longer the bond, the further below ${pc(SPOTS[0])}%.`,
      interpretation: 'Rates rose more than the forwards implied, so every holder of a longer bond lost against the one-year rate, the insurer most. The flattening helped it a little (its yield rose less than the short end), but not enough to offset its longer duration.' },
  ],
  demo: [
    { widget: 'ts-expectations', intro: 'Pick a term premium. The forwards stay as they are; what changes is the path of one-year rates the market must be expecting. With no premium, rates are expected to climb; with enough premium, the same curve expects them to stay flat.' },
    { widget: 'ts-spread-history', intro: 'The real 10-year minus 3-month Treasury spread, quarterly, with NBER-based recessions marked. Look for the inversions before each recession, and for the long one with none after it.' },
    { widget: 'ts-probit', intro: 'The New York Fed’s published model turns a spread into a recession probability. Try the November 2026 spread of about 0.75 points, then a spread of −1.73, as in May 2023.' },
  ],
  mistakes: [
    { title: 'Reading forward rates as forecasts', html: 'Forward rates are forecasts only under the pure expectations theory. With a positive term premium they overstate expected rates, so an upward-sloping curve need not mean the market expects rates to rise.' },
    { title: '“An inverted curve causes recessions”', html: 'The evidence is that inversions have tended to come before recessions, not that they cause them. The usual explanation is that both reflect the same expectation: a slowdown, and the rate cuts that would follow.' },
    { title: 'Treating inversion as a timetable', html: 'In FRED’s data since 1982 recessions began 9 to 17 months after the first negative month, and after the 2022–24 inversion none had begun by November 2026. The curve has given no date, and has not always been right.' },
    { title: 'Mixing up spreads', html: 'The 10-year minus 3-month, the 10-year minus 2-year and near-term forward spreads behave differently and have different records. Say which spread you mean, and check whose data you are using.' },
    { title: 'Judging a theory on one year', html: 'In any single year rates may rise more or less than the forward rates implied, as on the case’s curve. Theories about the term structure are about averages over many years.' },
  ],
  application: [
    { p: 'Every bond investor takes a view on the term structure, if only by choosing a maturity. Buying a ten-year bond instead of rolling one-year bonds is a bet that rates will rise by less than the forward rates imply, or a decision to collect the term premium. Central banks watch the same curve, since long yields affect mortgages and company borrowing; their policy rates set the short end, while expectations and term premiums set the long end.' },
    { p: 'For forecasters the slope is one input among many. The New York Fed’s model is deliberately simple, a single spread and two parameters, and it says nothing about how deep a recession might be. A careful analyst would read a high probability as a reason to look harder at other evidence, not as a prediction.' },
    { case: `Ana’s note to Hollis: the case’s curve slopes upwards by ${pc(slopeNow)} points from one to ten years, consistent either with rates expected to rise or with a term premium of a few tenths of a point a year, and nobody can split the two for certain. A year later the curve flattened as short rates rose, which hurt long bonds most. As for inversions: in the United States they have come before every recession in decades, but the longest one on record, in 2022–24, had not been followed by one when we last checked. Treat an inverted curve as a warning to read, not a forecast to trade.` },
  ],
  summary: [
    'Yield curves are normal (upward), inverted, flat or humped; steepeners widen and flatteners narrow the long–short gap, “bull” when yields fall and “bear” when they rise.',
    'Pure expectations: forward rates equal expected future short rates, so every maturity offers the same expected return over a holding period.',
    'Liquidity preference: forward = expected rate + term premium, so an upward slope is normal even if rates are expected to stay flat.',
    'Segmented markets: each maturity has its own supply and demand; preferred habitat: investors favour some maturities but move for enough extra yield.',
    'A one-year holding-period return on a zero equals the one-year rate only if next year’s curve matches the forward-implied one.',
    'Inversions of the 10-year minus 3-month spread have preceded every US recession for decades, at lags of about one to two years, but the 2022–24 inversion had not been followed by one as of November 2026; inversions signal expectations, not causes.',
  ],
  glossary: [
    { term: 'Yield curve', def: 'A graph of the yields on bonds of one issuer, usually a government, against their maturities; it may be drawn with par yields, spot rates or forward rates.' },
    { term: 'Term structure of interest rates', def: 'The relationship between interest rates and maturity for bonds of the same credit quality, shown by the yield curve.' },
    { term: 'Inverted yield curve', def: 'A yield curve on which short-term yields are higher than long-term yields.' },
    { term: 'Steepener', def: 'A change in the yield curve that widens the gap between long and short yields: a bull steepener if short yields lead a fall, a bear steepener if long yields lead a rise.' },
    { term: 'Flattener', def: 'A change in the yield curve that narrows the gap between long and short yields: a bear flattener if short yields lead a rise, a bull flattener if long yields lead a fall.' },
    { term: 'Pure expectations theory', def: 'The theory that forward rates equal the market’s expected future short-term rates, so that bonds of all maturities offer the same expected return over any holding period.' },
    { term: 'Liquidity preference theory', def: 'The theory that investors prefer short maturities and must be paid a term premium to lend long, so forward rates exceed expected future short rates.' },
    { term: 'Term premium', def: 'The extra expected return that investors demand for holding a long-term bond rather than rolling over short-term bonds for the same period.' },
    { term: 'Segmented markets theory', def: 'The theory that borrowers and lenders keep to their own maturities, so each maturity’s yield is set by supply and demand in its own segment.' },
    { term: 'Preferred habitat theory', def: 'The theory that investors have preferred maturities but will move to others for a high enough premium, so both expectations and supply and demand shape the yield curve.' },
    { term: 'Holding-period return', def: 'The return on an investment over the time it is held, from its price changes and income, whatever its maturity.' },
  ],
  references: [
    { text: 'Federal Reserve Bank of St. Louis. “10-Year Treasury Constant Maturity Minus 3-Month Treasury Constant Maturity (T10Y3M)”. FRED.', url: 'https://fred.stlouisfed.org/series/T10Y3M', checked: '2026-12-18' },
    { text: 'Federal Reserve Bank of St. Louis. “NBER based Recession Indicators for the United States from the Period following the Peak through the Trough (USREC)”. FRED.', url: 'https://fred.stlouisfed.org/series/USREC', checked: '2026-12-18' },
    { text: 'Federal Reserve Bank of New York. “Probability of US Recession Predicted by Treasury Spread” (updated 4 December 2026).', url: 'https://www.newyorkfed.org/medialibrary/media/research/capital_markets/prob_rec.pdf', checked: '2026-12-18' },
    { text: 'Estrella, A. &amp; Mishkin, F. S. (1996). “The Yield Curve as a Predictor of U.S. Recessions”. <i>Current Issues in Economics and Finance</i> 2(7). Federal Reserve Bank of New York.', url: 'https://www.newyorkfed.org/research/current_issues/ci2-7.html', checked: '2026-12-18' },
    { text: 'Engstrom, E. &amp; Sharpe, S. (2018). “(Don’t Fear) The Yield Curve”. FEDS Notes, Board of Governors of the Federal Reserve System.', url: 'https://www.federalreserve.gov/econres/notes/feds-notes/dont-fear-the-yield-curve-20180628.htm', checked: '2026-12-18' },
    { text: 'Bauer, M. D. &amp; Mertens, T. M. (2022). “Current Recession Risk According to the Yield Curve”. <i>FRBSF Economic Letter</i> 2022-11. Federal Reserve Bank of San Francisco.', url: 'https://www.frbsf.org/research-and-insights/publications/economic-letter/current-recession-risk-according-to-yield-curve', checked: '2026-12-18' },
  ],
  checks: [
    ...CURVE.par.map((p, i) => ({ what: `Par 2029 ${i + 1}`, value: p * 100, shown: [4.00, 4.15, 4.27, 4.38, 4.48, 4.57, 4.65, 4.72, 4.78, 4.83][i] })),
    ...LATER.par.map((p, i) => ({ what: `Par 2030 ${i + 1}`, value: p * 100, shown: [4.40, 4.51, 4.61, 4.70, 4.78, 4.85, 4.91, 4.96, 5.00, 5.03][i] })),
    ...LATER.par.map((p, i) => ({ what: `Par change ${i + 1}`, value: (p - CURVE.par[i]) * 100, shown: [0.40, 0.36, 0.34, 0.32, 0.30, 0.28, 0.26, 0.24, 0.22, 0.20][i] })),
    { what: 'Slope now', value: (0.0483 - 0.04) * 100, shown: 0.83 },
    { what: 'Slope later', value: (0.0503 - 0.044) * 100, shown: 0.63 },
    { what: 'Flattener peak year', value: SCENARIOS.flattener.spots.indexOf(Math.max(...SCENARIOS.flattener.spots)) + 1, shown: 7 },
    { what: 'Flattener peak', value: (SPOTS[6] + 0.005 - 0.0075 * 6 / 9) * 100, shown: 4.687, tol: 0.0005 },
    { what: 'Flattener 10y', value: (SPOTS[9] + 0.005 - 0.0075) * 100, shown: 4.642, tol: 0.0005 },
    { what: 'f12', value: ((1 + SPOTS[1]) ** 2 / (1 + SPOTS[0]) - 1) * 100, shown: 4.306, tol: 0.0005 },
    { what: 'f12 2dp', value: FORWARDS[1] * 100, shown: 4.31 },
    { what: 'f13', value: (((1 + SPOTS[2]) ** 3 / (1 + SPOTS[0])) ** 0.5 - 1) * 100, shown: 4.416, tol: 0.0005 },
    { what: 'f13 2dp', value: implied[1] * 100, shown: 4.42 },
    { what: 'f(1,10)', value: (((1 + SPOTS[9]) ** 10 / 1.04) ** (1 / 9) - 1) * 100, shown: 4.992, tol: 0.0005 },
    { what: 'implied 9y', value: forwardRate(SPOTS, 1, 10) * 100, shown: 4.992, tol: 0.0005 },
    { what: 'Later 1y spot', value: LATER.spots[0] * 100, shown: 4.40 },
    { what: 'Later 1y spot 3dp', value: LATER.spots[0] * 100, shown: 4.400, tol: 0.0005 },
    { what: 'Later 2y spot', value: LATER.spots[1] * 100, shown: 4.512, tol: 0.0005 },
    { what: 'Later 2y 2dp', value: LATER.spots[1] * 100, shown: 4.51 },
    { what: 'Later 4y spot', value: LATER.spots[3] * 100, shown: 4.711, tol: 0.0005 },
    { what: 'Later 9y spot', value: LATER.spots[8] * 100, shown: 5.042, tol: 0.0005 },
    { what: 'Miss 1y', value: (LATER.spots[0] - FORWARDS[1]) * 100, shown: 0.094, tol: 0.0005 },
    { what: 'Miss 2y', value: (LATER.spots[1] - forwardRate(SPOTS, 1, 3)) * 100, shown: 0.096, tol: 0.0005 },
    { what: 'tp12', value: (FORWARDS[1] - 0.04) * 100, shown: 0.31 },
    { what: 'tp12 3dp', value: (FORWARDS[1] - 0.04) * 100, shown: 0.306, tol: 0.0005 },
    { what: 'p2', value: 100 / (1 + SPOTS[1]) ** 2, shown: 92.184, tol: 0.0005 },
    { what: 'p1flat', value: 100 / 1.04, shown: 96.154, tol: 0.0005 },
    { what: 'ret2flat', value: (100 / 1.04 / (100 * DF[1]) - 1) * 100, shown: 4.306, tol: 0.0005 },
    { what: 'ret2flat 2dp', value: ret2flat * 100, shown: 4.31 },
    { what: 'excess', value: (ret2flat - 0.04) * 100, shown: 0.306, tol: 0.0005 },
    { what: 'tp 2dp', value: tp12 * 100, shown: 0.31 },
    { what: '(1+z2)^2', value: (1 + SPOTS[1]) ** 2, shown: 1.0848, tol: 0.00005 },
    { what: '(1+z3)^3', value: (1 + SPOTS[2]) ** 3, shown: 1.1339, tol: 0.00005 },
    { what: 'DF2 4dp', value: DF[1], shown: 0.9218, tol: 0.00005 },
    { what: 'DF5 4dp', value: DF[4], shown: 0.8024, tol: 0.00005 },
    { what: 'DF10 4dp', value: DF[9], shown: 0.6203, tol: 0.00005 },
    { what: 'Hold 2', value: (1 / 1.044 / DF[1] - 1) * 100, shown: 3.91 },
    { what: 'Hold 5', value: ((1 + LATER.spots[3]) ** -4 / DF[4] - 1) * 100, shown: 3.66 },
    { what: 'Hold 10', value: ((1 + LATER.spots[8]) ** -9 / DF[9] - 1) * 100, shown: 3.55 },
    { what: 'Hold implied', value: H[2].implied * 100, shown: 4.00 },
    { what: 'NYF a', value: -0.5333, shown: -0.5333, tol: 0.00005 },
    { what: 'NYF b', value: -0.6330, shown: -0.6330, tol: 0.00005 },
    { what: 'NYF spread', value: 0.74882, shown: 0.75 },
    { what: 'NYF prob', value: normCdf(-0.5333 - 0.6330 * 0.74882) * 100, shown: 15.7, tol: 0.05 },
    { what: 'Prob at 0', value: normCdf(-0.5333) * 100, shown: 29.7, tol: 0.05 },
    { what: 'May 2023', value: -1.73, shown: -1.73 },
    { what: 'Prob May 2023', value: normCdf(-0.5333 + 0.633 * 1.73) * 100, shown: 71, tol: 0.5 },
    { what: 'FRED daily min', value: -1.89, shown: -1.89 },
    { what: 'NYF May 2023 spread', value: 3.57 - 365 * 0.0514 / (360 - 91 * 0.0514) * 100, shown: -1.71 },
    { what: 'Prob NYF May 2023', value: normCdf(-0.5333 - 0.633 * (3.57 - 365 * 0.0514 / (360 - 91 * 0.0514) * 100)) * 100, shown: 71, tol: 0.5 },
    { what: 'FRED Nov 2026 avg', value: 0.6731578947, shown: 0.67 },
    { what: 'Lag 1989', value: (1990 - 1989) * 12 + (8 - 6), shown: 14 },
    { what: 'Lag 2000', value: (2001 - 2000) * 12 + (4 - 7), shown: 9 },
    { what: 'Lag 2006', value: (2008 - 2006) * 12 + (1 - 8), shown: 17 },
    { what: 'Lag 2019', value: (2020 - 2019) * 12 + (3 - 5), shown: 10 },
    { what: 'Recessions since 1955', value: 10, shown: 10 },
    { what: 'F1', value: FORWARDS[0] * 100, shown: 4.00 },
    { what: 'F10', value: (DF[8] / DF[9] - 1) * 100, shown: 5.41 },
    { what: 'F rise', value: (FORWARDS[9] - FORWARDS[0]) * 100, shown: 1.41 },
    { what: 'flat tp', value: (FORWARDS[9] - 0.04) / 9 * 100, shown: 0.157, tol: 0.0005 },
  ],
};
