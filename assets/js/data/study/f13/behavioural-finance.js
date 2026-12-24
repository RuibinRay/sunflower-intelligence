// behavioural-finance.js — F13 · Behavioural finance. Content only; exercises are in behavioural-finance.ex.js.
// Figures from case.js: PROSPECT, CURLEW, BREAKWATER.policy, ACCOUNT_ROWS (SIMULATED; DATA_NOTES.accounts is printed
// wherever they appear) and DERIVED (prospect, accounts, curlew, insurance), recomputed with core/institutions.js.
// Real studies: every reference was opened on 22 December 2026. Tversky and Kahneman's 1992 paper was NOT opened: its
// parameters are cited to the two pages that were (Birnbaum's calculator; Brown et al.'s working paper). No new case facts.
import { PROSPECT as PR, CURLEW as CU, BREAKWATER as BW, ACCOUNT_ROWS, DATA_NOTES, DERIVED as D } from './case.js?v=51';
import * as N from '../../../core/institutions.js?v=51';

const f0 = (x) => Math.round(x).toLocaleString('en-US');
const f1 = (x) => x.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const f2 = (x) => x.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const s1 = (x) => `${x < 0 ? '−' : ''}${f1(Math.abs(x))}`;
const pc = (x, d = 0) => `${(x * 100).toFixed(d)}`;

const P = D.prospect, A = D.accounts, C = D.curlew, PT = N.PT_1992, PO = BW.policy;
const v = (x, lambda = PT.lambda) => N.ptValue(x, { ...PT, lambda });
// the gain that balances a loss of the same stake at another loss-aversion coefficient
const winAt = (lambda) => PR.stake * lambda ** (1 / PT.alpha);
// Brown et al. (2024): mean 1.955, 95% interval 1.820 to 2.102
const META = { mean: 1.955, low: 1.820, high: 2.102 };
// Odean (1998): counts for the whole year
const OD = { rg: 13_883, pg: 79_658, rl: 11_930, pl: 110_348 };
const odPgr = OD.rg / (OD.rg + OD.pg), odPlr = OD.rl / (OD.rl + OD.pl);
// Lamont and Thaler (2003): first-day closes and the exchange ratio
const PALM = { palm: 95.06, com: 81.81, ratio: 1.525 };
const stub = PALM.com - PALM.ratio * PALM.palm;
const unweighted = -N.certaintyEquivalent(PO.chance * v(PR.insurance.x));   // the policy's worth with the plain 3% chance
const at58 = C.equity[1], at55 = C.equity[0];
const posted = CU.shares * CU.price * CU.margin;
// at $58: the fewest shares whose purchase would bring equity back to the requirement (buying back leaves equity unchanged)
const buyBack = Math.ceil(CU.shares - at58.equity / (CU.maintenance * at58.price));
const tradeCost = (A.fifths[4].gross - A.fifths[4].net) / A.fifths[4].turnover;

// the value function, drawn from the engine: 1 px a dollar across, 0.55 px a unit of value down
const px = (x) => 280 + x, py = (x) => 110 - 0.55 * v(x);
const curve = Array.from({ length: 81 }, (_, i) => -200 + 5 * i).map((x, i) => `${i ? 'L' : 'M'}${px(x)},${py(x).toFixed(1)}`).join(' ');

export default {
  slug: 'behavioural-finance',
  title: 'Behavioural finance',
  blurb: 'How people judge gains, losses and chances, how to measure a bias instead of only naming one, and why a wrong price can last even when someone knows it is wrong: prospect theory, the disposition effect, overtrading and the limits to arbitrage.',
  status: 'reviewed',
  objectives: [
    'Calculate how prospect theory values gains, losses and small chances, and state how uncertain its parameters are.',
    'Measure the disposition effect with the proportions of gains and losses realised, and evaluate rival explanations.',
    'Distinguish loss aversion, anchoring, mental accounting, herding and the disposition effect from the facts of a case.',
    'Explain why a mispricing can persist, and calculate the price at which a short seller faces a margin call.',
    'Evaluate the evidence that biases reach market prices, and the main criticisms of behavioural finance.',
  ],
  prerequisites: [
    { lesson: 'f13/market-efficiency', why: 'It sets out what an efficient price means and why beating one is hard; this lesson asks what happens when people misjudge.' },
    { lesson: 'f00/decision-principles', why: 'Arbitrage and the law of one price: the forces that should correct a wrong price.' },
    { lesson: 'f00/finance-time-and-risk', why: 'Expected value and risk aversion.' },
  ],
  case: 'lantern',

  concept: [
    { case: `Ana Lim pays Breakwater Mutual $${f0(PR.premium)} a year to insure the roastery against fire, although the expected claim is $${f0(D.insurance.one.expected)}. Meanwhile ${CU.name}, a small fund, is losing money on a share it is sure is overpriced. (Lantern, Breakwater, Curlew and their figures are fictional.) One of these looks like a mistake and may not be; the other looks like a sound judgement and may still end in a loss.` },
    { p: 'Much of finance assumes that people weigh outcomes by their probabilities, care about their final wealth and treat a dollar the same wherever it came from. <b>Behavioural finance</b> studies what people do instead, and what that does to markets. It makes two separate claims, and each needs its own evidence.' },
    { ol: [
      '<b>People depart from that model in regular ways.</b> The evidence comes from experiments and from records of what investors did.',
      '<b>Some of those departures move prices, and the prices stay wrong for a while.</b> This is a much stronger claim. One person’s mistake is another’s opportunity, so someone has to explain why the opportunity is not taken.',
    ] },
    { callout: 'key', title: 'The question for this lesson', html: 'If some investors misjudge, why doesn’t someone smarter trade against them until the price is right? Part of the answer is that they often do. The rest is that being right about a price is not enough: you must be able to hold the position until others agree.' },
  ],

  theory: [
    { h: 'Gains and losses, from a reference point' },
    { p: '<g>Prospect theory</g>, set out by Daniel Kahneman and Amos Tversky in 1979, describes how people choose between risky options. In it, people judge outcomes as gains or losses from a <g>reference point</g>, such as the price they paid or what they have now, not as levels of wealth. In one of their survey questions 80% of 95 people preferred 3,000 for certain to an 80% chance of 4,000. With the same amounts as losses, 92% preferred an 80% chance of losing 4,000 to losing 3,000 for certain. Most people avoided risk in gains and took it in losses.' },
    { p: 'The choices were hypothetical, but the pattern has travelled well. In 2020 a team repeated the 1979 questions with 4,098 people in 19 countries: <a href="https://ora.ox.ac.uk/objects/uuid:9da308a9-010d-4e44-9943-9cbd989e5e01">94% of the items replicated</a>, though some effects were smaller. That supports the survey results. It does not show that markets misprice anything.' },
    { h: 'The value function' },
    { p: 'In 1992 the same authors put numbers on the shape. The value of a gain grows less than in proportion to its size, and a loss is scaled up by a coefficient of <g>loss aversion</g>:' },
    { math: String.raw`v(x) = x^{0.88}\ \text{ for gains}, \qquad v(x) = -2.25\,(-x)^{0.88}\ \text{ for losses}` },
    { figure: {
      svg: `<svg viewBox="0 0 560 262" xmlns="http://www.w3.org/2000/svg" font-family="inherit" font-size="12"><g stroke="var(--rule-strong)" stroke-width="1"><line x1="60" y1="110" x2="500" y2="110"/><line x1="280" y1="20" x2="280" y2="250"/></g><path d="${curve}" fill="none" stroke="var(--series-1)" stroke-width="2.5"/><g stroke="var(--ink-3)" stroke-dasharray="3 3"><line x1="${px(100)}" y1="110" x2="${px(100)}" y2="${py(100).toFixed(1)}"/><line x1="${px(-100)}" y1="110" x2="${px(-100)}" y2="${py(-100).toFixed(1)}"/></g><g fill="var(--ink)"><circle cx="${px(100)}" cy="${py(100).toFixed(1)}" r="4.5"/><circle cx="${px(-100)}" cy="${py(-100).toFixed(1)}" r="4.5"/><text x="${px(100)}" y="50" text-anchor="middle">Gain of $100: value ${s1(P.gain)}</text><text x="${px(-100) + 14}" y="${(py(-100) + 16).toFixed(1)}">Loss of $100:</text><text x="${px(-100) + 14}" y="${(py(-100) + 32).toFixed(1)}">${s1(P.loss)}</text></g><g fill="var(--ink-3)"><text x="${px(100)}" y="126" text-anchor="middle">+$100</text><text x="${px(-100)}" y="103" text-anchor="middle">−$100</text><text x="500" y="103" text-anchor="end">Gains</text><text x="60" y="103">Losses</text><text x="288" y="30">Value</text></g></svg>`,
      caption: 'The value function with the 1992 parameters: steeper for losses, and flattening in both directions.',
      alt: `A curve through the origin. A gain of $100 has value ${f1(P.gain)}; a loss of $100 has value minus ${f1(-P.loss)}, more than twice as far from zero.` } },
    { p: `A gain of $${PR.stake} is worth ${s1(P.gain)} and a loss of $${PR.stake} is worth ${s1(P.loss)}. The units mean nothing by themselves; only comparisons do. On these numbers, and before the probability weights described below, a person offered a coin toss that could lose $${PR.stake} would want to win about $${f0(P.winNeeded)} before accepting.` },
    { callout: 'warn', title: '2.25 is an estimate, not a law', html: `The figure is the median from <a href="https://epub.ub.uni-muenchen.de/75121/1/275.pdf">25 graduate students choosing between hypothetical lotteries</a>, with no measure of spread reported. A 2024 review of 607 estimates from 150 articles puts the mean at ${META.mean}, with a 95% interval from ${META.low.toFixed(3)} to ${META.high.toFixed(3)}. Estimates differ widely between studies, methods and people. Use 2.25 to see how the theory works, not to predict what a given person will do.` },
    { h: 'Small chances loom large' },
    { p: `The theory’s second part is <g>probability weighting</g>: people act as if small chances were larger than they are, and moderate or large ones smaller. With the <a href="https://psych.fullerton.edu/mbirnbaum/calculators/cpt_calculator.htm">1992 weighting parameters</a> (${PT.gammaGain} for gains, ${PT.gammaLoss} for losses), a 1% chance of a gain gets a weight of ${pc(P.weights.longShot, 1)}% and a 3% chance of a loss ${pc(P.weights.fire, 1)}%. That can make the same person buy a lottery ticket and an insurance policy.` },
    { p: `Take Lantern’s policy: a ${pc(PO.chance)}% chance of losing $${f0(PO.severity)}. Weighted this way, the risk feels as bad as a certain loss of $${f0(P.insuranceWorth)}, so a premium of $${f0(PR.premium)} looks cheap. With the plain ${pc(PO.chance)}% the same formula gives only $${f0(unweighted)}, and Ana would refuse. But prospect theory is not the only explanation. Ordinary <g>risk aversion</g> could be enough: a loss of $${f0(PO.severity)} could stop a small business from paying its bills, and avoiding that may well be worth the $${f0(PR.premium - D.insurance.one.expected)} the policy costs above its expected claim. A choice that fits a bias may also be sensible.` },
    { h: 'The disposition effect: measuring, not naming' },
    { p: `Suppose a share you bought is $${PR.disposition} up, and by next month it will either gain $${PR.disposition} more or fall back to your purchase price, with equal chances. Leaving the weights out, selling now has value ${s1(P.disposition.sellGain)} and holding ${s1(P.disposition.holdGain)}, so you sell. If it is $${PR.disposition} down and will either lose $${PR.disposition} more or recover, selling has value ${s1(P.disposition.sellLoss)} and holding ${s1(P.disposition.holdLoss)}, so you hold. The purchase price decides, though it says nothing about the share’s future. The <g>disposition effect</g> is this tendency to sell winners sooner than losers.` },
    { p: 'To test it, counting sales is not enough: in a rising market most holdings are winners, so most sales will be too. Terrance Odean compared sales with what could have been sold. On each day an investor sells something, count every holding as a realised gain, a realised loss, a gain on paper or a loss on paper. Then compare the <b>proportion of gains realised</b> (PGR) with the <b>proportion of losses realised</b> (PLR).' },
    { math: String.raw`\text{PGR} = \frac{\text{realised gains}}{\text{realised gains} + \text{paper gains}}, \qquad \text{PLR} = \frac{\text{realised losses}}{\text{realised losses} + \text{paper losses}}` },
    { p: `In 10,000 accounts at a large US discount broker from 1987 to 1993, PGR was ${odPgr.toFixed(3)} and PLR ${odPlr.toFixed(3)}: a gain was about ${f1(odPgr / odPlr)} times as likely to be realised as a loss. Naming the reference point is one explanation. A careful study looks for others:` },
    { table: {
      caption: 'Rival explanations for selling winners and keeping losers (Odean, 1998)',
      head: ['Explanation', 'What it predicts', 'What the records showed'],
      align: ['l', 'l', 'l'],
      rows: [
        ['Rebalancing: trim holdings that have grown', 'Partial sales; little effect when a whole holding is sold', 'The gap stayed when only sales of whole holdings were counted'],
        ['Private information: losers will recover', 'Losers kept should beat winners sold', 'Winners sold did better, by 3.4 percentage points on average over the next year'],
        ['Tax: realise losses to cut the bill', 'PLR above PGR', 'True in December only (PGR 0.108, PLR 0.128)'],
      ],
    } },
    { p: 'So the behaviour was real and, on average, costly. Why people did it is less settled: a mistaken belief that prices bounce back would leave the same trace as loss aversion.' },
    { h: 'Mental accounting' },
    { p: `<g>Mental accounting</g> is keeping money in separate mental pots, each with its own reference point, though a dollar in one is worth a dollar in another. Richard Thaler’s work on it was part of the reason for <a href="https://www.kva.se/en/news/ekonomipriset-2017-2/">the 2017 prize in economic sciences</a>. The value function shows why the grouping matters. Two gains of $${PR.separate[0]} and $${PR.separate[1]} are worth ${s1(P.accounting.gainsApart)} felt separately and ${s1(P.accounting.gainsTogether)} as one gain of $${f0(PR.separate[0] + PR.separate[1])}. Two losses are worth ${s1(P.accounting.lossesApart)} apart and ${s1(P.accounting.lossesTogether)} together. So the theory predicts that people would sooner have good news in pieces and bad news all at once. An investor who judges each holding alone, not the portfolio, is doing mental accounting too.` },
    { h: 'Overconfidence, anchoring and herding' },
    { p: `<b><g>Overconfidence</g></b> means trusting one’s own information or judgement more than it deserves. (“Fundamental analysis” in F06 covers it as a problem for stock pickers.) Brad Barber and Terrance Odean studied 66,465 US households from 1991 to 1996. The most active traders earned 11.4% a year; the market returned 17.9%. Before costs, returns hardly differed with trading. Costs made the gap, and commissions were far higher then, so its size does not carry over to commission-free trading today. The authors offer overconfidence as the reason for so much trading; the records cannot show what people believed.` },
    { table: {
      caption: 'Simulated accounts in five groups by turnover: average return, % a year (fictional)',
      head: ['Fifth', 'Turnover (× the portfolio a year)', 'Before costs', 'After costs'],
      align: ['l', 'r', 'r', 'r'],
      rows: A.fifths.map((q, i) => [['Trades least', 'Second', 'Third', 'Fourth', 'Trades most'][i], f2(q.turnover), pc(q.gross, 2), pc(q.net, 2)]),
      note: `${DATA_NOTES.accounts} ${ACCOUNT_ROWS.length} accounts; trading costs ${pc(tradeCost, 1)}% of the amount turned over.`,
    } },
    { p: '<b><g>Anchoring</g></b> pulls an estimate towards a number seen first: “it was $80 last year, so $50 must be cheap”. <b><g>Herding</g></b> is copying what others do in place of using one’s own information. It is not always foolish, since others may know something, but it makes errors line up instead of cancelling out. That matters for the next step.' },
    { h: 'From a bias to a price: the limits to arbitrage' },
    { p: `Suppose a share trades at $${CU.price} and is worth $${CU.value}. <g>Arbitrage</g>, in the textbook, is riskless. In practice the usual trade against an overpriced share is <g>short selling</g>: borrow the share, sell it, and buy it back later for less. ${CU.name} shorts ${f0(CU.shares)} shares. Its broker holds the $${f0(CU.shares * CU.price)} from the sale plus $${f0(posted)} that Curlew posts, $${f0(C.cash)} in all, and requires Curlew’s equity (the cash less the cost of buying the shares back) to stay at or above ${pc(CU.maintenance)}% of the shares’ value.` },
    { math: String.raw`\text{Margin-call price} = \frac{\text{cash held}}{\text{shares} \times (1 + \text{maintenance requirement})}` },
    { p: `That is $${f0(C.cash)} ÷ (${f0(CU.shares)} × ${f2(1 + CU.maintenance)}) = $${f2(C.callPrice)}. If the price climbs above it on the way to $${CU.value}, the broker makes a margin call: Curlew must post more cash or cut the position by buying shares back at a loss. If it does neither, the broker can close the position. The <g>limits to arbitrage</g> are the reasons why people who see a wrong price may not correct it:` },
    { list: [
      '<b>The price can get more wrong first.</b> A position must survive until others agree, and nobody can say when that will be.',
      `<b>Holding costs money.</b> If borrowing the shares cost ${pc(CU.borrowFee)}% a year of their $${f0(CU.shares * CU.price)} value, ${CU.years} years would cost $${f0(C.fee)}, more than the $${f0(C.prize)} Curlew hopes to gain.`,
      '<b>The money is often other people’s.</b> Andrei Shleifer and Robert Vishny’s 1997 model has clients judge a fund by its recent results. When a mispricing widens, the fund loses, clients leave, and it must close the trade just when it looks best.',
      `<b>The arbitrageur may be mistaken.</b> The value of $${CU.value} is an estimate, and there is no identical share to buy as a hedge.`,
    ] },
    { h: 'Do biases reach prices?' },
    { p: `Sometimes a wrong price can be shown without any model of value. In March 2000 the company 3Com sold a small part of its subsidiary Palm to the public and planned to give the rest to its shareholders, about ${PALM.ratio} Palm shares for each 3Com share. A 3Com share should therefore have been worth at least ${PALM.ratio} Palm shares. At the end of the first day Palm closed at $${f2(PALM.palm)} and 3Com at $${f2(PALM.com)}, which valued everything else 3Com owned at ${f2(PALM.com)} − ${PALM.ratio} × ${f2(PALM.palm)} = −$${f0(-stub)} a share. Owen Lamont and Richard Thaler found that Palm shares were scarce and expensive to borrow, so few could profit from the gap.` },
    { p: '<b>The case that biases matter for prices.</b> Relative prices as plainly wrong as Palm’s did exist and lasted. If prices fail where the test is easy, they may fail where nobody can check. Errors shared by many people do not cancel, and arbitrage is limited.' },
    { p: '<b>The case that they matter little.</b> Such episodes are rare and get written about because they are striking. They persisted because they could not be traded, not because everyone missed them. Professional managers should profit if prices were often wrong, yet most funds that hold large US companies trail an index after costs (“Market efficiency” gives the figures, and an exception among small companies). Both sides can accept one conclusion: prices can be wrong and still be hard to beat.' },
    { h: 'What the critics say' },
    { list: [
      '<b>Small samples and hypothetical choices.</b> Many parameters came from a few dozen students with nothing at stake. The answer is replication, which has supported some results and shrunk others.',
      '<b>Too many biases.</b> With a long list, some bias fits any outcome: overreaction if prices reverse, underreaction if they drift. A useful theory says in advance which will happen and could turn out false.',
      '<b>Hindsight.</b> After a fall it is easy to find the investors who were “clearly” overconfident. Were they more so than those whose bets paid off?',
      '<b>From people to markets.</b> A bias in a survey need not survive competition, experience or real money.',
    ] },
  ],

  formulas: [
    { id: 'bf-value', name: 'Prospect theory’s value function',
      tex: String.raw`v(x) = \begin{cases} x^{\alpha} & x \ge 0 \\ -\lambda\,(-x)^{\alpha} & x < 0 \end{cases}`,
      where: [[String.raw`v`, 'Value felt', 'no unit'], [String.raw`x`, 'Gain or loss from the reference point', '$'], [String.raw`\alpha`, 'Curvature: below 1, each extra dollar counts for less (0.88 in 1992)', 'number'], [String.raw`\lambda`, 'Loss-aversion coefficient (2.25 in 1992; mean 1.955 in the 2024 review)', 'number']],
      note: 'Parameters are estimates from particular samples and differ between people and settings.' },
    { id: 'bf-weight', name: 'Probability weighting',
      tex: String.raw`w(p) = \frac{p^{\gamma}}{\left(p^{\gamma} + (1-p)^{\gamma}\right)^{1/\gamma}}`,
      where: [[String.raw`w`, 'Weight given to the chance', '0 to 1'], [String.raw`p`, 'Probability', '0 to 1'], [String.raw`\gamma`, 'Curvature: 0.61 for gains and 0.69 for losses in 1992', 'number']],
      assumptions: 'One gain, or one loss, against no change. Options with several outcomes need the cumulative version.' },
    { id: 'bf-pgr', name: 'Proportions of gains and losses realised',
      tex: String.raw`\text{PGR} = \frac{RG}{RG + PG}, \qquad \text{PLR} = \frac{RL}{RL + PL}`,
      where: [[String.raw`RG, RL`, 'Realised gains and losses, counted on days when something is sold', 'holdings'], [String.raw`PG, PL`, 'Gains and losses still on paper on those days', 'holdings']],
      note: 'PGR above PLR is the disposition effect. Both count holdings, not investors.' },
    { id: 'bf-call', name: 'Margin-call price of a short position',
      tex: String.raw`P_{\text{call}} = \frac{n\,P_0\,(1 + m)}{n\,(1 + k)} = \frac{P_0\,(1 + m)}{1 + k}`,
      where: [[String.raw`P_0`, 'Price at which the shares were sold short', '$'], [String.raw`n`, 'Shares sold short', 'shares'], [String.raw`m`, 'Cash posted as a share of the sale', 'fraction'], [String.raw`k`, 'Maintenance requirement as a share of the shares’ current value', 'fraction']],
      assumptions: 'No interest on the cash, borrowing fee or dividends.' },
  ],

  examples: [
    { level: 'simple', title: `Why a fair coin needs a prize of $${f0(P.winNeeded)}`, fictional: true,
      setup: `A friend offers a coin toss: tails, you lose $${PR.stake}; heads, you win some amount G. Using the 1992 value function and leaving the probability weights out, how large must G be before you accept? How does the answer change with the later average for loss aversion, ${META.mean}?`,
      steps: [
        `Value of losing $${PR.stake}: −2.25 × ${PR.stake}^0.88 = ${s1(P.loss)}.`,
        `The chances are equal, so you accept when the value of winning is at least as large: G^0.88 = ${f1(-P.loss)}.`,
        `Undo the power: G = ${f1(-P.loss)}^(1 ÷ 0.88) = $${f0(P.winNeeded)}.`,
        `With ${META.mean} in place of 2.25: G = ${PR.stake} × ${META.mean}^(1 ÷ 0.88) = $${f0(winAt(META.mean))}. Across the review’s interval, ${META.low.toFixed(3)} to ${META.high.toFixed(3)}, G runs from $${f0(winAt(META.low))} to $${f0(winAt(META.high))}.`,
      ],
      answer: `About $${f0(P.winNeeded)} with the 1992 numbers; about $${f0(winAt(META.mean))} with the later average.`,
      interpretation: `The toss has a positive expected value for any G above $${PR.stake}. In this model a refusal comes from loss aversion alone: with a coefficient of 1, G would be $${PR.stake}. How large G must be depends on whose estimate you use. (With the probability weights in, the 1992 answer is $${f0(P.winNeededWeighted)}: a 50% chance is weighted ${pc(N.ptWeight(0.5, PT.gammaLoss), 1)}% for the loss and ${pc(N.ptWeight(0.5, PT.gammaGain), 1)}% for the gain.)` },
    { level: 'challenging', title: 'Do these investors sell winners too readily?', fictional: true,
      setup: `Across ${ACCOUNT_ROWS.length} simulated accounts, on days when something was sold, there were ${f0(A.realisedGains)} realised gains among ${f0(A.gains)} holdings showing a gain, and ${f0(A.realisedLosses)} realised losses among ${f0(A.losses)} showing a loss. ${DATA_NOTES.accounts} Is there a disposition effect, and what would explain it?`,
      steps: [
        `PGR = ${f0(A.realisedGains)} ÷ ${f0(A.gains)} = ${A.pgr.toFixed(3)}.`,
        `PLR = ${f0(A.realisedLosses)} ÷ ${f0(A.losses)} = ${A.plr.toFixed(3)}.`,
        `PGR ÷ PLR = ${f2(A.ratio)}: a holding with a gain is about one and a half times as likely to be sold. Odean’s real accounts gave ${odPgr.toFixed(3)} and ${odPlr.toFixed(3)}.`,
        'Explanation 1, a reference point: selling a winner books a gain, while keeping a loser puts off a loss that hurts more.',
        'Explanation 2, rebalancing: a holding that has risen is trimmed. Test it by counting only sales of whole holdings; trimming would leave them out.',
        'Explanation 3, tax: in a taxable account, realising losses lowers the bill, so tax pushes the other way and cannot explain the gap.',
      ],
      answer: `Yes: PGR ${A.pgr.toFixed(3)} is above PLR ${A.plr.toFixed(3)}. The counts alone cannot say why.`,
      interpretation: 'The ratios are shares of holdings, not of people: 15.1% does not mean that 15.1% of investors sell winners. The evidence that real investors behave this way is Odean’s study, not this simulated sample.' },
    { level: 'applied', title: `${CU.name}: right about the value, forced out by the price`, fictional: true,
      setup: `${CU.name} (fictional) sells short ${f0(CU.shares)} borrowed shares at $${CU.price}, posting ${pc(CU.margin)}% of the sale in cash. It values them at $${CU.value}. The maintenance requirement is ${pc(CU.maintenance)}%. The price rises to $${CU.squeeze[0]}, then $${CU.squeeze[1]}, and a year later falls to $${CU.value}. Curlew’s clients will not add money, and its broker closes the whole position if a margin call is not met. What happens?`,
      steps: [
        `Cash with the broker: $${f0(CU.shares * CU.price)} + $${f0(posted)} = $${f0(C.cash)}. Equity is that cash minus the cost of buying the shares back.`,
        `At $${at55.price}: equity $${f0(C.cash)} − $${f0(CU.shares * at55.price)} = $${f0(at55.equity)}, or ${pc(at55.ratio, 1)}% of the shares’ value. No call yet.`,
        `Margin-call price: $${f0(C.cash)} ÷ (${f0(CU.shares)} × ${f2(1 + CU.maintenance)}) = $${f2(C.callPrice)}.`,
        `At $${at58.price}: equity $${f0(at58.equity)}, or ${pc(at58.ratio, 1)}%, below ${pc(CU.maintenance)}%. The margin call comes, Curlew has no more cash, and the broker buys all the shares back at $${at58.price}. Curlew loses $${f0(CU.shares * (at58.price - CU.price))}.`,
        `Had it been able to hold, equity at $${CU.value} would have been $${f0(C.right)}: a gain of $${f0(C.prize)} on $${f0(posted)} posted, before any fee for borrowing the shares.`,
      ],
      answer: `Curlew loses $${f0(CU.shares * (at58.price - CU.price))}, though its estimate of $${CU.value} proves right.`,
      interpretation: `The forced purchase also pushes the price up a little more, away from value. A gentler broker might have let Curlew buy back only ${buyBack} shares, enough to restore ${pc(CU.maintenance)}% at $${at58.price}, but any further rise would have brought another call. A smaller position, more cash or patient clients would each have raised the odds of surviving. The first two also lower the return on the money set aside, and that trade-off limits how hard anyone pushes against a wrong price.` },
  ],

  demo: [
    { widget: 'bf-value', intro: 'Change the stake, the loss-aversion coefficient and the curvature. Set loss aversion to 1 and curvature to 1 to see someone who treats a dollar lost like a dollar gained.' },
    { widget: 'bf-squeeze', intro: `Curlew is right that the share is worth $${CU.value}. Change how high the price goes first, how much cash it posts and how long it waits, and see whether being right pays.` },
  ],

  mistakes: [
    { title: 'Treating loss aversion as risk aversion', html: 'Risk aversion is preferring a certain amount to a gamble with the same expected value. Loss aversion is weighing losses more than equal gains from a reference point. In prospect theory a loss-averse person can seek risk: many gamble to avoid a sure loss.' },
    { title: 'Reading PGR as the share of investors who sell winners', html: `A PGR of ${odPgr.toFixed(3)} means that, on days when something was sold, ${pc(odPgr, 1)}% of holdings showing a gain were sold. It says nothing about how many investors have the habit.` },
    { title: 'Calling every anomaly a bias', html: 'An odd pattern may be a payment for risk, a trading cost, a tax rule or chance. A bias is an explanation to test against those rivals, not a name for whatever is left over.' },
    { title: 'Thinking a mispricing is free money', html: `${CU.name} had the value right and still lost. A trade that needs the price to move your way before the cash runs out is a risky trade.` },
    { title: 'Using 2.25 as a constant of human nature', html: `It is a median from 25 students in 1992. The later average is ${META.mean}, and people, stakes and methods differ. A conclusion that holds only at 2.25 is fragile.` },
  ],

  application: [
    { p: `<b>Was Ana’s insurance a mistake?</b> The policy costs $${f0(PR.premium - D.insurance.one.expected)} more than its expected claim. Overweighting a small chance would explain buying it; so would a sound wish not to risk $${f0(PO.severity)} that the business could not easily find. The test is to ask what would separate the two. Overweighting predicts that Ana would also insure small, unlikely losses, such as a $200 grinder, at poor prices. Ordinary risk aversion predicts cover for the large loss only, with a deductible for the small ones.` },
    { p: '<b>From a bias to a rule.</b> Knowing about a bias seldom removes it. A rule made in advance helps more, provided that it targets a behaviour you have measured:' },
    { table: {
      caption: 'Name it, measure it, then set a rule',
      head: ['Bias', 'Measure in your own records', 'Rule made in advance'],
      align: ['l', 'l', 'l'],
      rows: [
        ['Disposition effect', 'PGR and PLR over the past few years', 'Review each holding without its purchase price: would you buy it today?'],
        ['Overconfidence', 'Turnover, and return after costs against an index', 'Write down the reason and what would prove it wrong; wait a week before trading'],
        ['Anchoring', 'How often your estimate stays near the last price or first quote', 'Write your own estimate before looking at the price'],
        ['Mental accounting', 'Cash in one pot while another borrows at a higher rate', 'List every asset and debt on one page before deciding'],
      ],
    } },
    { p: 'The rules have costs too. A week’s wait will sometimes miss a good price. And a rule cannot tell you whether the market is wrong; it only keeps your own errors in check. This lesson is educational, not investment advice.' },
    { case: `${CU.name} was one fund with one position. When many borrowers must sell at once, each sale lowers the price for the rest. The next lesson, “Bubbles and financial crises”, follows that chain.` },
  ],

  summary: [
    'Prospect theory describes choices by gains and losses from a reference point: losses weigh more than equal gains, and small chances are overweighted.',
    `The 1992 loss-aversion figure, 2.25, is a median from 25 students; a 2024 review of 607 estimates finds a mean of ${META.mean}. Treat both as estimates.`,
    'The disposition effect is measured by comparing the proportion of gains realised with the proportion of losses realised, then testing rivals such as rebalancing, tax and private information.',
    'Active traders in Barber and Odean’s records earned less after costs, not before them; overconfidence is an interpretation.',
    `Limits to arbitrage let wrong prices last: a short seller faces a margin call at cash ÷ (shares × (1 + maintenance)), which for ${CU.name} is $${f2(C.callPrice)}.`,
    'Whether biases move prices much is disputed. A price can be wrong and still be hard to profit from.',
    'A named bias is a claim to test: say what it predicts, measure it, and rule out ordinary explanations.',
  ],

  glossary: [
    { term: 'Prospect theory', def: 'A description of how people choose between risky options, in which outcomes are gains or losses from a reference point, losses weigh more than equal gains, and small probabilities are overweighted.' },
    { term: 'Reference point', def: 'The level from which a person counts an outcome as a gain or a loss, such as the price paid for a share, current wealth or what was expected.' },
    { term: 'Loss aversion', def: 'The tendency for a loss to weigh more than a gain of the same size, both measured from a reference point (Kahneman and Tversky, 1979). It is different from risk aversion.' },
    { term: 'Probability weighting', def: 'Acting as if small probabilities were larger, and moderate or large ones smaller, than they are.' },
    { term: 'Disposition effect', def: 'The tendency of investors to sell holdings that show a gain more readily than holdings that show a loss.' },
    { term: 'Mental accounting', def: 'Keeping money in separate mental accounts, each judged on its own, although a dollar in one is worth the same as a dollar in another.' },
    { term: 'Anchoring', def: 'The tendency for an estimate of an uncertain value, such as what a price should be, to be pulled towards a number seen first, even an irrelevant one (Tversky and Kahneman, 1974).' },
    { term: 'Herding', def: 'Copying what other investors do in place of acting on one’s own information.' },
    { term: 'Limits to arbitrage', def: 'The risks, costs and constraints that can stop traders who see a mispricing from correcting it, such as margin calls, borrowing fees and clients who withdraw their money.' },
  ],

  references: [
    { text: 'Kahneman, D. &amp; Tversky, A. (1979). Prospect theory: an analysis of decision under risk. <i>Econometrica</i>, 47(2), 263–292.', url: 'https://www.econometricsociety.org/publications/econometrica/1979/03/01/prospect-theory-analysis-decision-under-risk', checked: '2026-12-22' },
    { text: 'Brown, A. L., Imai, T., Vieider, F. M. &amp; Camerer, C. F. (2024). Meta-analysis of empirical estimates of loss aversion. <i>Journal of Economic Literature</i>, 62(2), 485–516. Its working paper describes the 1992 sample.', url: 'https://www.aeaweb.org/doi/10.1257/jel.20221698', checked: '2026-12-22' },
    { text: 'Odean, T. (1998). Are investors reluctant to realize their losses? <i>The Journal of Finance</i>, 53(5), 1775–1798.', url: 'https://faculty.haas.berkeley.edu/odean/papers%20current%20versions/areinvestorsreluctant.pdf', checked: '2026-12-22' },
    { text: 'Barber, B. M. &amp; Odean, T. (2000). Trading is hazardous to your wealth: the common stock investment performance of individual investors. <i>The Journal of Finance</i>, 55(2), 773–806.', url: 'https://faculty.haas.berkeley.edu/odean/Papers%20current%20versions/Individual_Investor_Performance_Final.pdf', checked: '2026-12-22' },
    { text: 'Shleifer, A. &amp; Vishny, R. W. (1997). The limits of arbitrage. <i>The Journal of Finance</i>, 52(1), 35–55.', url: 'https://ms.mcmaster.ca/~grasselli/ShleiferVishny97.pdf', checked: '2026-12-22' },
    { text: 'Lamont, O. A. &amp; Thaler, R. H. (2003). Can the market add and subtract? Mispricing in tech stock carve-outs. <i>Journal of Political Economy</i>, 111(2), 227–268.', url: 'https://www.johnhcochrane.com/s/lamont-and-thaler-add-and-subtract-jpe.pdf', checked: '2026-12-22' },
  ],

  checks: [
    { what: 'value of a gain of 100', value: 100 ** 0.88, shown: 57.5, tol: 0.05 },
    { what: 'value of a loss of 100', value: 2.25 * 100 ** 0.88, shown: 129.5, tol: 0.05 },
    { what: 'win needed at 2.25', value: 100 * 2.25 ** (1 / 0.88), shown: 251, tol: 0.5 },
    { what: 'win needed at 1.955', value: 100 * 1.955 ** (1 / 0.88), shown: 214, tol: 0.5 },
    { what: 'win needed at 1.820', value: 100 * 1.82 ** (1 / 0.88), shown: 197, tol: 0.5 },
    { what: 'win needed at 2.102', value: 100 * 2.102 ** (1 / 0.88), shown: 233, tol: 0.5 },
    { what: 'win needed with weights', value: P.winNeededWeighted, shown: 274, tol: 0.5 },
    { what: 'weight of a 1% gain, %', value: 100 * 0.01 ** 0.61 / (0.01 ** 0.61 + 0.99 ** 0.61) ** (1 / 0.61), shown: 5.5, tol: 0.05 },
    { what: 'weight of a 3% loss, %', value: 100 * 0.03 ** 0.69 / (0.03 ** 0.69 + 0.97 ** 0.69) ** (1 / 0.69), shown: 8.1, tol: 0.05 },
    { what: 'insurance worth, weighted', value: 32500 * (0.03 ** 0.69 / (0.03 ** 0.69 + 0.97 ** 0.69) ** (1 / 0.69)) ** (1 / 0.88), shown: 1865, tol: 0.5 },
    { what: 'insurance worth, unweighted', value: 32500 * 0.03 ** (1 / 0.88), shown: 604, tol: 0.5 },
    { what: 'expected claim', value: 0.03 * 32500, shown: 975 },
    { what: 'premium above expected claim', value: 1500 - 975, shown: 525 },
    { what: 'sell a $600 gain', value: 600 ** 0.88, shown: 278.5, tol: 0.05 },
    { what: 'hold a $600 gain', value: 0.5 * 1200 ** 0.88, shown: 256.2, tol: 0.05 },
    { what: 'sell a $600 loss', value: 2.25 * 600 ** 0.88, shown: 626.5, tol: 0.06 },
    { what: 'hold a $600 loss', value: 0.5 * 2.25 * 1200 ** 0.88, shown: 576.5, tol: 0.05 },
    { what: 'gains apart', value: 300 ** 0.88 + 200 ** 0.88, shown: 257.2, tol: 0.05 },
    { what: 'gains together', value: 500 ** 0.88, shown: 237.2, tol: 0.05 },
    { what: 'losses apart', value: 2.25 * (300 ** 0.88 + 200 ** 0.88), shown: 578.7, tol: 0.05 },
    { what: 'losses together', value: 2.25 * 500 ** 0.88, shown: 533.7, tol: 0.05 },
    { what: 'Odean PGR', value: 13883 / (13883 + 79658), shown: 0.148, tol: 0.0005 },
    { what: 'Odean PLR', value: 11930 / (11930 + 110348), shown: 0.098, tol: 0.0005 },
    { what: 'simulated PGR', value: 720 / 4778, shown: 0.151, tol: 0.0005 },
    { what: 'simulated PLR', value: 455 / 4646, shown: 0.098, tol: 0.0005 },
    { what: 'simulated ratio', value: (720 / 4778) / (455 / 4646), shown: 1.54, tol: 0.005 },
    { what: 'cash held', value: 1000 * 50 * 1.5, shown: 75000 },
    { what: 'margin-call price', value: 75000 / 1300, shown: 57.69, tol: 0.005 },
    { what: 'equity at 58', value: 75000 - 58000, shown: 17000 },
    { what: 'equity ratio at 58, %', value: 17000 / 58000 * 100, shown: 29.3, tol: 0.05 },
    { what: 'equity ratio at 55, %', value: 20000 / 55000 * 100, shown: 36.4, tol: 0.05 },
    { what: 'shares to buy back at 58 to restore 30%', value: Math.ceil(1000 - 17000 / (0.3 * 58)), shown: 23 },
    { what: 'win needed with no loss aversion', value: 100 * 1 ** (1 / 0.88), shown: 100 },
    { what: 'borrowing fee', value: 50000 * 0.12 * 2, shown: 12000 },
    { what: '3Com stub', value: 81.81 - 1.525 * 95.06, shown: -63, tol: 0.5 },
  ],
};
