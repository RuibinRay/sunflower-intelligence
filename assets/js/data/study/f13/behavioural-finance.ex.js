// behavioural-finance.ex.js — F13 · Behavioural finance: widgets, practice and the knowledge check.
// Figures from case.js (PROSPECT, CURLEW, ACCOUNT_ROWS and DERIVED), recomputed with core/institutions.js. Every num item's
// `check` recomputes its answer by hand. The simulated accounts carry DATA_NOTES.accounts wherever they appear. All people and
// funds in the exercises are fictional; the bias definitions are printed in the items that need them.
import { PROSPECT as PR, CURLEW as CU, DATA_NOTES, DERIVED as D } from './case.js?v=52';
import * as N from '../../../core/institutions.js?v=52';

const f0 = (x) => Math.round(x).toLocaleString('en-US');
const f1 = (x) => x.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const f2 = (x) => x.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const s1 = (x) => `${x < 0 ? '−' : ''}${f1(Math.abs(x))}`;
const m0 = (x) => `${x < 0 ? '−' : ''}$${f0(Math.abs(x))}`;
const pc = (x, d = 0) => `${(x * 100).toFixed(d)}`;
const r1 = (x) => Math.round(x * 10) / 10, r2 = (x) => Math.round(x * 100) / 100, r3 = (x) => Math.round(x * 1000) / 1000;

const PT = N.PT_1992;
const val = (x) => N.ptValue(x, PT);
const RULE = 'Use v(x) = x^0.88 for a gain and v(x) = −2.25 × (size of the loss)^0.88 for a loss.';

const G2 = { bought: 40, now: 34, swing: 6, shares: 100 };            // Idris's holding
const g2loss = (G2.bought - G2.now) * G2.shares;
const G3 = { rg: 96, pg: 504, rl: 54, pl: 546 };                      // a fictional adviser's client records
const G4 = { shares: 500, price: 80, margin: 0.5, maintenance: 0.3 };
const g4 = N.shortSqueeze(G4);
const I2 = { stake: 200, lambda: 1.955 };
const I3 = { gross: 0.064, turnover: 1.8, cost: 0.012, calmTurnover: 0.2 };
const K2 = { rg: 45, pg: 255, rl: 28, pl: 322 };
const K4 = { shares: 2000, price: 30, value: 24, margin: 0.5, fee: 0.1, years: 1.5 };
const k4gain = K4.shares * (K4.price - K4.value), k4fee = K4.shares * K4.price * K4.fee * K4.years;

export const widgets = {
  'bf-value': {
    type: 'formula', title: 'The value function',
    intro: 'Starts at the 1992 parameters. The headline is the prize that would make a 50/50 bet acceptable, leaving probability weights out.',
    inputs: [
      { id: 'stake', label: 'Amount at stake ($)', min: 10, max: 1_000, step: 10, value: PR.stake, fmt: 'money' },
      { id: 'lambda', label: 'Loss aversion (1 = none)', min: 1, max: 3, step: 0.05, value: PT.lambda, fmt: 'num' },
      { id: 'alpha', label: 'Curvature (1 = a straight line)', min: 0.5, max: 1, step: 0.01, value: PT.alpha, fmt: 'num' },
    ],
    compute: (v) => {
      const params = { ...PT, alpha: v.alpha, beta: v.alpha, lambda: v.lambda };
      const at = (x) => N.ptValue(x, params), win = v.stake * v.lambda ** (1 / v.alpha);
      const xs = Array.from({ length: 17 }, (_, i) => (i - 8) / 4 * v.stake);
      return {
        headline: { label: `Prize needed to risk $${f0(v.stake)} on a fair coin`, value: `$${f0(win)}` },
        rows: [
          [`Value of gaining $${f0(v.stake)}`, s1(at(v.stake))],
          [`Value of losing $${f0(v.stake)}`, s1(at(-v.stake))],
          ['Loss compared with gain', `${f2(v.lambda)} times as large`],
          ['Expected value of the bet at that prize', m0((win - v.stake) / 2)],
        ],
        note: v.lambda === 1 ? 'With no loss aversion, a fair coin with equal stakes is acceptable at every curvature.' : 'The 2024 review’s mean for loss aversion was 1.955; try 1.95. The parameters are averages or medians from studies, not facts about any one person.',
        chart: { kind: 'line', endLabels: false, x: { label: 'Gain or loss ($)', values: xs.map((x) => Math.round(x * 10) / 10) },
          series: [{ name: 'Value felt', values: xs.map((x) => r2(at(x))) }, { name: 'No loss aversion', values: xs.map((x) => r2(N.ptValue(x, { ...params, lambda: 1 }))) }],
          y: { label: 'Value', format: 'num' } },
      };
    },
  },
  'bf-squeeze': {
    type: 'formula', title: `${CU.name}’s short: right, but in time?`,
    intro: `${CU.name} (fictional) shorts ${f0(CU.shares)} shares at $${CU.price}. The price rises to a peak, then falls to $${CU.value}, as Curlew expected. The maintenance requirement is ${pc(CU.maintenance)}%, Curlew cannot add cash later, and its broker closes the whole position if a margin call is not met.`,
    inputs: [
      { id: 'peak', label: 'Highest price on the way ($)', min: 50, max: 80, step: 1, value: CU.squeeze[1], fmt: 'money' },
      { id: 'margin', label: 'Cash posted (% of the sale)', min: 50, max: 150, step: 10, value: CU.margin * 100, fmt: 'pct' },
      { id: 'years', label: 'Years until the price falls', min: 0, max: 4, step: 0.5, value: 1, fmt: 'num' },
      { id: 'fee', label: 'Fee to borrow the shares (% a year)', min: 0, max: 20, step: 1, value: 0, fmt: 'pct' },
    ],
    compute: (v) => {
      const s = N.shortSqueeze({ ...CU, margin: v.margin / 100 }), out = s.ratioAt(v.peak) < CU.maintenance;
      const fee = out ? 0 : CU.shares * CU.price * v.fee / 100 * v.years;
      const result = out ? CU.shares * (CU.price - v.peak) : CU.shares * (CU.price - CU.value) - fee;
      const prices = [40, 45, 50, 55, 60, 65, 70, 75, 80];
      return {
        headline: { label: out ? 'Forced out at the peak: result' : 'Holds on to the end: result', value: m0(result) },
        rows: [
          ['Cash posted by Curlew', `$${f0(s.cash - CU.shares * CU.price)}`],
          ['Margin-call price', `$${f2(s.callPrice)}`],
          ['Equity ÷ value of the shares at the peak', `${pc(s.ratioAt(v.peak), 1)}%`],
          ['Borrowing fee paid', out ? 'not counted' : `$${f0(fee)}`],
          ['Result ÷ cash posted', `${s1(result / (s.cash - CU.shares * CU.price) * 100)}%`],
        ],
        note: out ? 'The estimate of value was right, and the trade lost money (this assumes it buys back at the peak). More cash would have moved the margin-call price up.' : result <= 0 ? 'Curlew was right about the value and never faced a call, but the borrowing fee took the whole gain or more.' : 'Curlew survived the peak. More cash makes that likelier but spreads the same gain over more money.',
        chart: { kind: 'line', endLabels: false, x: { label: 'Share price ($)', values: prices },
          series: [{ name: 'Equity (% of the shares’ value)', values: prices.map((p) => r1(s.ratioAt(p) * 100)) }, { name: 'Maintenance requirement', values: prices.map(() => CU.maintenance * 100) }],
          y: { label: '%', format: 'num' } },
      };
    },
  },
};

export const guided = [
  {
    id: 'f13-bf-g1', type: 'num', kind: 'numerical',
    prompt: `${RULE} What is the value of losing $250?`,
    answer: r1(val(-250)), check: () => -2.25 * Math.exp(0.88 * Math.log(250)), unit: '', places: 1, tol: 0.2,
    wrong: [
      { value: r1(-val(-250)), say: 'The size is right, but a loss has a negative value.' },
      { value: r1(-val(250)), say: 'That is the value of a $250 gain with a minus sign. A loss is also multiplied by 2.25.' },
      { value: r1(-((2.25 * 250) ** 0.88)), say: 'Raise the loss to the power 0.88 first, then multiply by 2.25.' },
    ],
    hints: ['Work out 250^0.88 first: about 128.9.', 'Multiply by 2.25 and give the result a minus sign.'],
    solution: `250^0.88 = ${f1(val(250))}, and −2.25 × ${f1(val(250))} = ${s1(val(-250))}.`,
  },
  {
    id: 'f13-bf-g2', type: 'steps', kind: 'applied',
    prompt: `Idris (fictional) bought ${G2.shares} shares at $${G2.bought}. They now trade at $${G2.now}. Suppose that next month they will be at $${G2.bought} or $${G2.now - G2.swing} with equal chances. ${RULE} Leave probability weights out, and take the purchase price as the reference point.`,
    steps: [
      { id: 'f13-bf-g2a', type: 'num', kind: 'numerical', prompt: 'What is the value of selling now and taking the loss?', answer: r1(val(-g2loss)), check: () => -2.25 * 600 ** 0.88, unit: '', places: 1, tol: 0.5,
        wrong: [{ value: r1(-val(g2loss)), say: 'Multiply by 2.25: this is a loss.' }, { value: r1(val(-6)), say: 'That values a $6 loss. Idris loses $6 on each of 100 shares.' }],
        hints: ['The loss is 100 × ($40 − $34).', '600^0.88 is about 278.5.'] },
      { id: 'f13-bf-g2b', type: 'num', kind: 'numerical', prompt: 'What is the value of holding for the month?', answer: r1(0.5 * val(-2 * g2loss)), check: () => 0.5 * -2.25 * 1200 ** 0.88, unit: '', places: 1, tol: 0.5,
        wrong: [{ value: r1(val(-2 * g2loss)), say: 'That is the value of losing $1,200 for certain. It happens half the time; the other half, Idris breaks even at a value of 0.' }],
        hints: ['Half the time the loss is 0; half the time it is $1,200.'] },
      { id: 'f13-bf-g2c', type: 'mc', kind: 'conceptual', prompt: 'What does the theory predict, and what is it in the calculation that drives it?',
        options: ['Idris sells, because the expected loss is smaller', 'Idris holds, because a bigger loss hurts less than in proportion', 'Idris holds, because the shares are now more likely to rise than to fall', 'Idris sells, because losses are multiplied by 2.25'],
        answer: 1,
        feedback: { 0: 'The expected loss is $600 either way.', 2: 'The chances are equal by assumption.', 3: 'Both choices are losses and both are multiplied by 2.25, so the multiplier does not separate them. The curvature does.' },
        hints: ['Compare the two values. Which feature of the formula makes them differ, 2.25 or the power 0.88?'] },
    ],
    solution: `Selling: −2.25 × 600^0.88 = ${s1(val(-g2loss))}. Holding: ½ × (−2.25 × 1,200^0.88) = ${s1(0.5 * val(-2 * g2loss))}, which is less bad, so Idris holds. The expected loss is $600 either way; the curvature of the value function makes the gamble feel better.`,
    why: 'The purchase price affects the choice only because Idris uses it as a reference point. For someone deciding whether to own the shares, only their future matters (and any tax).',
  },
  {
    id: 'f13-bf-g3', type: 'num', kind: 'numerical',
    prompt: `An adviser (fictional) reviews clients’ records on days when they sold something: ${G3.rg} gains were realised and ${G3.pg} stayed on paper; ${G3.rl} losses were realised and ${G3.pl} stayed on paper. What is the ratio PGR ÷ PLR? Give two decimals.`,
    answer: r2(N.disposition([{ realisedGains: G3.rg, paperGains: G3.pg, realisedLosses: G3.rl, paperLosses: G3.pl }]).ratio), check: () => (96 / 600) / (54 / 600), unit: '', places: 2, tol: 0.011,
    wrong: [
      { value: r2((G3.rg / G3.pg) / (G3.rl / G3.pl)), say: 'Divide realised gains by all gains (realised plus paper), not by paper gains alone.' },
      { value: r2((G3.rl / 600) / (G3.rg / 600)), say: 'That is PLR ÷ PGR. The question asks for the other way up.' },
    ],
    hints: ['PGR = realised gains ÷ (realised gains + paper gains) = 96 ÷ 600.', 'PLR = 54 ÷ 600.'],
    solution: 'PGR = 96 ÷ 600 = 0.16; PLR = 54 ÷ 600 = 0.09; ratio = 1.78. Gains are realised more readily than losses, which is the disposition effect.',
  },
  {
    id: 'f13-bf-g4', type: 'num', kind: 'numerical',
    prompt: `A fund (fictional) sells short ${G4.shares} shares at $${G4.price} and posts ${pc(G4.margin)}% of the sale in cash. Its broker requires equity of at least ${pc(G4.maintenance)}% of the shares’ current value. Above what share price does the fund face a margin call?`,
    answer: r2(g4.callPrice), check: () => 500 * 80 * 1.5 / (500 * 1.3), unit: '$', places: 2, tol: 0.02,
    wrong: [
      { value: 104, say: 'That adds 30% to the sale price. Divide all the cash held by the shares × 1.30.' },
      { value: r2(80 / 1.3), say: 'Include the cash the fund posted: the broker holds the sale proceeds plus 50%.' },
      { value: 120, say: 'At $120 the fund’s equity is zero. The call comes earlier, when equity falls to 30% of the shares’ value.' },
    ],
    hints: ['Cash held = 500 × $80 × 1.5 = $60,000.', 'Price = cash ÷ (500 × 1.30).'],
    solution: `Cash $${f0(g4.cash)} ÷ (500 × 1.30) = $${f2(g4.callPrice)}. There, the shares cost $${f0(500 * g4.callPrice)} to buy back and equity is $${f0(g4.equityAt(g4.callPrice))}, which is 30% of that.`,
  },
];

export const independent = [
  {
    id: 'f13-bf-i1', type: 'classify', kind: 'conceptual',
    prompt: 'Sort each case by the definition it meets. Anchoring: an estimate is pulled towards a number seen first. Disposition effect: holdings with gains are sold more readily than holdings with losses. Mental accounting: money in separate pots is treated as if a dollar in one were not worth a dollar in another. Herding: copying others in place of using one’s own information. Everyone is fictional.',
    items: [
      'Priya keeps $3,000 in a “holiday fund” paying 1% while owing $3,000 on a credit card at 20%, and could pay the card off at no cost',
      'Over five years Tomas sold 40 of 100 holdings showing a gain and 10 of 100 showing a loss',
      'Asked to value a firm, two teams with identical files are first shown a random number, 20 or 90; the second team’s estimates come out much higher',
      'Jo’s own research says a share is overpriced; Jo buys it anyway, saying only that everyone at the club has',
      'Lena bets last night’s $500 of winnings on long shots, and says that $500 of wages would never be used that way',
      'A manager drops a carefully researched forecast for the average of rival forecasts, giving no reason except not wanting to stand alone',
    ],
    categories: ['Anchoring', 'Disposition effect', 'Mental accounting', 'Herding'],
    answer: [2, 1, 0, 3, 2, 3],
    feedback: { 0: 'Paying the card would save far more than the fund earns. Only the separate pots stop it.', 1: 'The measure is the share of gains sold (40%) against the share of losses sold (10%).', 2: 'The number was random, so it carried no information, yet it moved the estimates.', 3: 'Jo sets private information aside to follow others.', 4: 'A dollar won and a dollar earned buy the same things.', 5: 'If the average were followed because it held better information, that would be learning. The case says that it is not the reason.' },
    solution: 'Mental accounting; disposition effect; anchoring; herding; mental accounting; herding. Each case rules out the ordinary explanation: no cost to paying off the card, a random number, no information gained from the crowd.',
  },
  {
    id: 'f13-bf-i2', type: 'num', kind: 'numerical',
    prompt: `Take the 2024 review’s mean for loss aversion, ${I2.lambda}, and a curvature of 0.88, and leave probability weights out. How large a win makes a 50/50 bet acceptable to someone who could lose $${I2.stake}? Answer to the nearest dollar.`,
    answer: Math.round(I2.stake * I2.lambda ** (1 / 0.88)), check: () => (1.955 * 200 ** 0.88) ** (1 / 0.88), unit: '$', places: 0, tol: 1,
    wrong: [
      { value: 391, say: 'That multiplies $200 by 1.955. The win is curved too, so it must be larger: raise 1.955 to the power 1 ÷ 0.88 first.' },
      { value: Math.round(200 * 2.25 ** (1 / 0.88)), say: 'That uses the 1992 figure, 2.25. The question gives 1.955.' },
    ],
    solution: `Set G^0.88 = 1.955 × 200^0.88, so G = 200 × 1.955^(1 ÷ 0.88) = $${f0(I2.stake * I2.lambda ** (1 / 0.88))}.`,
  },
  {
    id: 'f13-bf-i3', type: 'num', kind: 'numerical',
    prompt: `Two investors (fictional) hold portfolios that both return ${pc(I3.gross, 1)}% a year before costs. Trading costs ${pc(I3.cost, 1)}% of the amount turned over. One turns over ${pc(I3.turnover)}% of the portfolio a year, the other ${pc(I3.calmTurnover)}%. By how many percentage points a year does the first trail the second?`,
    answer: r2((I3.turnover - I3.calmTurnover) * I3.cost * 100), check: () => (6.4 - 0.2 * 1.2) - (6.4 - 1.8 * 1.2), unit: 'points', places: 2, tol: 0.011,
    wrong: [
      { value: r2(I3.turnover * I3.cost * 100), say: 'That is the first investor’s cost. The second pays a little too: subtract it.' },
      { value: r2((I3.gross - I3.turnover * I3.cost) * 100), say: 'That is the first investor’s return after costs. The question asks for the gap between the two.' },
    ],
    solution: `Costs are 1.8 × 1.2 = ${f2(I3.turnover * I3.cost * 100)} points and 0.2 × 1.2 = ${f2(I3.calmTurnover * I3.cost * 100)} points. After costs the returns are ${f2((I3.gross - I3.turnover * I3.cost) * 100)}% and ${f2((I3.gross - I3.calmTurnover * I3.cost) * 100)}%: a gap of ${f2((I3.turnover - I3.calmTurnover) * I3.cost * 100)} points.`,
    why: 'Neither investor picked worse shares. That was the shape of Barber and Odean’s result too: similar returns before costs, different ones after.',
  },
  {
    id: 'f13-bf-i4', type: 'mc', kind: 'applied',
    prompt: 'A broker finds that its clients’ PGR is well above their PLR. A colleague says they are only rebalancing: trimming holdings that have grown. Which finding would count most against that?',
    options: ['The gap is as large among sales of whole holdings', 'The gap is larger for clients who own a larger number of holdings', 'Most of the clients’ sales are of holdings that show a gain', 'The clients who sell most often also earn the lowest returns after costs'],
    answer: 0,
    feedback: { 1: 'This says who shows the gap, not whether trimming causes it.', 2: 'In a rising market that would happen with no bias and no rebalancing.', 3: 'This concerns the cost of trading, not the reason for choosing winners.' },
    solution: 'Rebalancing means trimming, so its trades are partial sales. If the gap is as large among sales of whole holdings, trimming cannot be the main cause. Odean used this test.',
  },
  {
    id: 'f13-bf-i5', type: 'multi', kind: 'conceptual',
    prompt: 'A fund is confident that a share is overpriced and is considering selling it short. Which of these could let the overpricing last even if the fund is right? (Choose all that apply.)',
    options: ['The price may rise further and trigger a margin call before it falls', 'Borrowing the shares may cost more than the fall is worth', 'The fund’s clients may withdraw money after a quarter of losses', 'The fund would be buying the share at more than its value'],
    answer: [0, 1, 2],
    feedback: { 3: 'A short seller sells the share first, at the high price, and buys later.' },
    solution: 'Margin calls, borrowing fees and impatient clients are all limits to arbitrage. The last statement describes a buyer, not a short seller.',
  },
  {
    id: 'f13-bf-i6', type: 'short', kind: 'applied',
    prompt: 'Choose one bias from this lesson that could affect a small investor. In four to six sentences, say how you would measure it in that investor’s records, one ordinary explanation you would rule out, a rule that would counter the bias, and one cost of the rule.',
    rubric: ['Names a bias and describes the behaviour it predicts.', 'Gives a measure that compares what was done with what could have been done, not a single example.', 'Names an ordinary rival explanation (tax, rebalancing, information, risk) and how to check it.', 'Proposes a rule set in advance that acts on the measured behaviour.', 'States a cost or limit of the rule.'],
    model: 'I would look for the disposition effect: selling holdings with gains more readily than holdings with losses. On each day the investor sold something, I would count gains and losses realised and on paper, and compare PGR with PLR. A rival explanation is rebalancing, so I would repeat the count with sales of whole holdings only. The rule: every quarter, review each holding from a list that leaves out the purchase price, and sell any the investor would not buy today. The cost is that leaving out the purchase price also hides the tax due on a sale, so that has to be checked separately before trading.',
    solution: 'A strong answer measures against a benchmark, tests a rival explanation, and admits what the rule costs.',
  },
];

export const check = [
  {
    id: 'f13-bf-k1', type: 'mc', kind: 'conceptual',
    prompt: 'Mara prefers a sure gain of $500 to a 50% chance of $1,000, but prefers a 50% chance of losing $1,000 to a sure loss of $500. Which statement fits?',
    options: ['Mara is risk averse in both choices, as most savers are assumed to be', 'Mara’s choices contradict prospect theory, which says losses are avoided', 'Mara avoids risk in gains and takes it in losses, as prospect theory describes', 'Mara gives small chances too much weight'],
    answer: 2,
    feedback: { 0: 'In the second choice Mara takes the gamble although a certain amount with the same expected value is on offer.', 1: 'Prospect theory predicts gambling to avoid a sure loss, because a second $500 lost hurts less than the first.', 3: 'A 50% chance is not small, and the 1992 weights put it a little below 50%, not above. The curve of the value function is enough to give this pattern.' },
    solution: 'Both gambles have the same expected value as the sure amounts. Avoiding risk in gains and seeking it in losses follows from a value function that flattens in both directions. Loss aversion is a different feature: the extra steepness for losses.',
  },
  {
    id: 'f13-bf-k2', type: 'num', kind: 'numerical',
    prompt: `On the days an investor (fictional) sold something, ${K2.rl} losses were realised and ${K2.pl} stayed on paper; ${K2.rg} gains were realised and ${K2.pg} stayed on paper. What is the proportion of losses realised (PLR)? Give three decimals.`,
    answer: r3(K2.rl / (K2.rl + K2.pl)), check: () => 28 / 350, unit: '', places: 3, tol: 0.0011,
    wrong: [
      { value: r3(K2.rl / K2.pl), say: 'Divide by all losses, realised and paper: 28 + 322.' },
      { value: r3(K2.rg / (K2.rg + K2.pg)), say: 'That is PGR, the proportion of gains.' },
      { value: r3(K2.rl / (K2.rl + K2.rg)), say: 'That is the share of sales that were losses. Compare with the losses that could have been realised.' },
    ],
    solution: 'PLR = 28 ÷ (28 + 322) = 0.080. PGR is 45 ÷ 300 = 0.150, so this investor shows a disposition effect.',
  },
  {
    id: 'f13-bf-k3', type: 'mc', kind: 'applied',
    prompt: `In ${f0(240)} simulated accounts, PGR is ${D.accounts.pgr.toFixed(3)} and PLR is ${D.accounts.plr.toFixed(3)}. (${DATA_NOTES.accounts}) Which conclusion is justified?`,
    options: ['About 15% of these investors sell their winners', 'Real investors must sell winners too soon, since the sample is large', 'These investors expect their losing shares to recover', 'In this sample, a holding with a gain was more likely to be sold'],
    answer: 3,
    feedback: { 0: 'PGR counts holdings, not investors.', 1: 'Simulated data chosen to show a pattern is not evidence about real investors, however many accounts it has. Odean’s study is.', 2: 'The counts show what was sold, not why. Loss aversion or a mistaken belief could each produce them.' },
    solution: 'The proportions describe what happened to holdings in this sample. They do not reveal motives, count investors, or show that real investors behave this way.',
  },
  {
    id: 'f13-bf-k4', type: 'num', kind: 'numerical',
    prompt: `A fund (fictional) shorts ${f0(K4.shares)} shares at $${K4.price}. It never faces a margin call, and after ${K4.years} years the price falls to $${K4.value}, as it expected. Borrowing the shares costs ${pc(K4.fee)}% a year of their value at the start. What is the fund’s profit?`,
    answer: k4gain - k4fee, check: () => 2000 * 6 - 60000 * 0.1 * 1.5, unit: '$', places: 0, tol: 1,
    wrong: [
      { value: k4gain, say: 'That is the gain before the fee for borrowing the shares.' },
      { value: k4gain - K4.shares * K4.price * K4.fee, say: 'The fee runs for a year and a half, not one year.' },
      { value: -k4gain, say: 'A short seller gains when the price falls.' },
    ],
    solution: `Gain: 2,000 × ($30 − $24) = $${f0(k4gain)}. Fee: $60,000 × 10% × 1.5 = $${f0(k4fee)}. Profit $${f0(k4gain - k4fee)}: waiting used up three-quarters of the reward for being right.`,
  },
  {
    id: 'f13-bf-k5', type: 'mc', kind: 'applied',
    prompt: 'In March 2000, prices implied that 3Com’s business apart from its Palm shares was worth less than nothing. What best explains why the gap was not closed at once?',
    options: ['No investor had noticed that the two prices were inconsistent', 'Few could short Palm: its shares were scarce and costly to borrow', 'The value of 3Com’s other business was too uncertain for anyone to estimate', '3Com’s shareholders had no right to receive Palm shares'],
    answer: 1,
    feedback: { 0: 'The inconsistency took one multiplication to see. Seeing it was not the obstacle.', 2: 'No estimate was needed: whatever it was worth, it could not be worth less than zero to shareholders.', 3: 'The plan to give them about 1.5 Palm shares for each 3Com share is what linked the prices.' },
    solution: 'The trade was to buy 3Com and short Palm. Lamont and Thaler found that Palm shares were hard and expensive to borrow: a limit to arbitrage.',
  },
  {
    id: 'f13-bf-k6', type: 'mc', kind: 'conceptual',
    prompt: 'A commentator explains every fall in a share as “panic” and every rise as “greed”. What is the main weakness?',
    options: ['Emotions have no effect on investors', 'Only professional investors move prices', 'It fits any outcome after the event, so nothing could show it wrong', 'Falls and rises are always caused by changes in fundamental value'],
    answer: 2,
    feedback: { 0: 'That claims far too much: experiments and trading records show regular departures from the standard model.', 1: 'Nothing in the evidence says so, and it would not make the explanation any easier to test.', 3: 'Prices such as Palm’s in 2000 are hard to reconcile with that.' },
    solution: 'A useful behavioural explanation says beforehand what will happen, and what would count against it. Labels attached afterwards cannot fail, so they teach nothing.',
  },
];
