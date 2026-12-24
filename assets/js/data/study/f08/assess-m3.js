// assess-m3.js — F08 module 3 test: Managing risk (hedging-with-derivatives, margin-leverage-and-short-selling,
// value-at-risk-and-stress-tests). No hints; full solutions shown on review. Copperline Foods, Westbay Pension Fund and
// all their figures are fictional and introduced here.
import { hedgeRatio, contractsNeeded } from '../../../core/derivatives.js?v=47';
import { kupiec } from '../../../core/risk.js?v=47';

const h = hedgeRatio({ rho: 0.9, sdSpot: 0.025, sdFutures: 0.03 }).h;

export const items = [
  {
    id: 'f08-m3-1', lesson: 'hedging-with-derivatives', type: 'steps', kind: 'numerical',
    prompt: 'Copperline Foods will buy $3,000,000 of soybean oil next month. Changes in its price have a standard deviation of 2.5% a month; soybean-oil futures 3.0%; correlation 0.90. Each futures contract is worth $60,000.',
    steps: [
      { id: 'f08-m3-1a', type: 'num', kind: 'numerical', prompt: 'What is the minimum-variance hedge ratio?', answer: 0.75, check: () => hedgeRatio({ rho: 0.9, sdSpot: 0.025, sdFutures: 0.03 }).h, unit: '', places: 4, tol: 0.0001 },
      { id: 'f08-m3-1b', type: 'num', kind: 'numerical', prompt: 'How many futures contracts should Copperline buy (1 decimal)?', answer: 37.5, check: () => contractsNeeded({ h, exposure: 3e6, size: 60000 }), unit: '', places: 1, tol: 0.05 },
    ],
    solution: 'h* = 0.90 × 0.025 ÷ 0.030 = 0.75; N* = 0.75 × 3,000,000 ÷ 60,000 = 37.5, so 37 or 38 contracts.',
  },
  {
    id: 'f08-m3-14', lesson: 'hedging-with-derivatives', type: 'steps', kind: 'applied',
    prompt: 'Copperline buys soybean-oil futures at $0.48 a pound to fix the cost of oil it will buy in two months. From past seasons it expects the basis (spot − futures) to be −$0.02 on the day it buys the oil and closes the futures.',
    steps: [
      { id: 'f08-m3-14a', type: 'num', kind: 'applied', prompt: 'What cost does Copperline expect to lock in ($ a pound)?', answer: 0.46, check: () => 0.48 - 0.02, unit: '$', places: 2, tol: 0.005,
        wrong: [{ value: 0.48, say: 'The futures price is locked in only if the basis closes at zero. The effective cost is F₀ plus the closing basis.' }, { value: 0.5, say: 'Check the sign: the effective cost is F₀ + b₁, and b₁ is negative here.' }] },
      { id: 'f08-m3-14b', type: 'num', kind: 'applied', prompt: 'If the basis instead closes at +$0.03, what is its effective cost ($ a pound)?', answer: 0.51, check: () => 0.48 + 0.03, unit: '$', places: 2, tol: 0.005,
        wrong: [{ value: 0.45, say: 'Check the sign: a buyer’s effective cost is F₀ + b₁, so a stronger (higher) basis raises it.' }, { value: 0.46, say: 'That is the cost at the basis it expected, not the basis that occurred.' }] },
    ],
    solution: 'A long hedger pays S₁ and gains F₁ − F₀, so its cost is S₁ − (F₁ − F₀) = F₀ + b₁. Expected: 0.48 − 0.02 = $0.46. Actual: 0.48 + 0.03 = $0.51. The basis strengthened by $0.05, which costs a buyer $0.05 a pound: the futures removed the price risk but not the basis risk.',
  },
  {
    id: 'f08-m3-3', lesson: 'hedging-with-derivatives', type: 'num', kind: 'numerical',
    prompt: 'Westbay Pension Fund holds $8,000,000 of shares with a beta of 1.1 and wants a beta of 0.5 for three months. Index futures are at 5,200 with a $50 multiplier. How many contracts must it sell (2 decimals)?',
    answer: Math.round((1.1 - 0.5) * 8e6 / 260000 * 100) / 100, check: () => (1.1 - 0.5) * 8e6 / (5200 * 50), unit: '', places: 2, tol: 0.01,
    solution: '(1.1 − 0.5) × 8,000,000 ÷ 260,000 = 18.46, so about 18 contracts.',
  },
  {
    id: 'f08-m3-15', lesson: 'hedging-with-derivatives', type: 'steps', kind: 'applied',
    prompt: 'Westbay collars its index fund for a year at no net cost: it buys index puts struck 5% below today’s level and writes index calls struck 8% above, each covering the whole fund. Ignore dividends.',
    steps: [
      { id: 'f08-m3-15a', type: 'num', kind: 'applied', prompt: 'If the index rises 15%, what return does the collared fund earn (%)?', answer: 8, check: () => Math.min(Math.max(15, -5), 8), unit: '%', places: 1, tol: 0.05,
        wrong: [{ value: 15, say: 'The written calls pay away every gain above the 8% strike.' }, { value: 7, say: 'The calls take only the rise above 8%: 15 − (15 − 8) = 8%.' }] },
      { id: 'f08-m3-15b', type: 'num', kind: 'applied', prompt: 'If the index falls 20%, what return does the collared fund earn (%)?', answer: -5, check: () => Math.min(Math.max(-20, -5), 8), unit: '%', places: 1, tol: 0.05,
        wrong: [{ value: -20, say: 'The puts pay the fall below the 5% floor.' }, { value: 15, say: 'That is the puts’ payoff, 15% of the fund. Add it to the 20% fall: −20% + 15% = −5%.' }] },
    ],
    solution: 'The collar keeps the fund’s return between −5% and +8%. Up 15%: the calls pay away 7%, leaving 8%. Down 20%: the puts pay 15%, leaving −5%. With no net premium, the price of the floor is the gain given up above 8%.',
  },
  {
    id: 'f08-m3-5', lesson: 'margin-leverage-and-short-selling', type: 'num', kind: 'numerical',
    prompt: 'An investor buys 400 shares at $75, paying 60% and borrowing the rest. The broker’s maintenance margin is 30%. Below what price does a margin call come?',
    answer: Math.round(12000 / (400 * 0.7) * 100) / 100, check: () => (400 * 75 * 0.4) / (400 * 0.7), unit: '$', places: 2, tol: 0.005,
    solution: 'Loan 400 × 75 × 40% = 12,000. P* = 12,000 ÷ (400 × 0.70) = $42.86.',
  },
  {
    id: 'f08-m3-16', lesson: 'margin-leverage-and-short-selling', type: 'num', kind: 'applied',
    prompt: 'An investor wants a 20% return on her own money over the next year. She will borrow 40% of the cost of her shares from her broker at 6%. What return must the shares earn for her to reach her target (%)? Ignore dividends.',
    answer: 14.4, check: () => (0.2 + (0.4 / 0.6) * 0.06) / (1 + 0.4 / 0.6) * 100, unit: '%', places: 1, tol: 0.05,
    wrong: [
      { value: 12, say: 'That is 20% × 60%, which ignores the interest on the loan. Solve r<sub>E</sub> = r<sub>A</sub> + (L/E)(r<sub>A</sub> − i) for r<sub>A</sub>.' },
      { value: 20, say: 'With borrowing, the shares need to earn less than her target: leverage magnifies their return.' },
      { value: 9.6, say: 'Check the leverage ratio: L/E = 0.4 ÷ 0.6, not 0.4 ÷ 1.' },
    ],
    solution: 'r<sub>E</sub> = r<sub>A</sub> + (L/E)(r<sub>A</sub> − i) with L/E = 0.4 ÷ 0.6 = 2/3: 0.20 = r<sub>A</sub>(1 + 2/3) − (2/3)(0.06), so r<sub>A</sub> = (0.20 + 0.04) ÷ (5/3) = 14.4%.',
  },
  {
    id: 'f08-m3-17', lesson: 'margin-leverage-and-short-selling', type: 'mc', kind: 'conceptual',
    prompt: 'A short seller’s account holds the sale proceeds plus her margin deposit, and its cash balance does not change when the share price moves. Why does a rise in the price still bring her closer to a margin call?',
    options: ['Buying the shares back costs more, so equity falls', 'The broker charges interest that grows with the price', 'The sale proceeds must be paid to the lender as it rises', 'The maintenance margin is raised whenever the price rises'],
    answer: 0,
    feedback: { 1: 'A borrowing fee is charged, but it is small and is not what drives the margin ratio.', 2: 'The proceeds stay in the account as collateral until the position is closed.', 3: 'The maintenance percentage is fixed by the rules and the broker; it is the equity that falls.' },
    solution: 'Her equity is the account less the cost of buying back nP. As P rises, nP rises and equity falls, so (A − nP) ÷ nP drops towards the maintenance margin: a call comes at P* = A ÷ n(1 + m<sub>s</sub>).',
  },
  {
    id: 'f08-m3-8', lesson: 'value-at-risk-and-stress-tests', type: 'num', kind: 'numerical',
    prompt: 'Westbay reports a ten-day 99% VaR for its $5,000,000 bond portfolio. Daily returns have mean zero and standard deviation 0.9%, and are assumed independent. What is the ten-day VaR ($)? (z = 2.326)',
    answer: Math.round(2.326 * 0.009 * Math.sqrt(10) * 5e6), check: () => 2.326 * 0.009 * Math.sqrt(10) * 5e6, unit: '$', places: 0, tol: 2,
    wrong: [{ value: Math.round(2.326 * 0.009 * 10 * 5e6), say: 'With independent days the standard deviation grows with √10, not 10.' }],
    solution: `One day: 2.326 × 0.009 × 5,000,000 = 104,670; ten days: × √10 = $${Math.round(2.326 * 0.009 * Math.sqrt(10) * 5e6).toLocaleString('en-US')}.`,
  },
  {
    id: 'f08-m3-10', lesson: 'value-at-risk-and-stress-tests', type: 'mc', kind: 'applied',
    prompt: `A 99% one-day VaR was exceeded on 9 of 250 days (2.5 were expected; Kupiec’s p-value is ${kupiec(9, 250, 0.01).p.toFixed(3)}). What should the risk manager conclude?`,
    options: ['The model understates risk and should be revised', 'The model is conservative, since it erred on the safe side', 'Nine exceptions is within normal luck at 99%', 'VaR models cannot be tested with only 250 days'],
    answer: 0,
    feedback: { 1: 'More exceptions than expected means the VaR was too low, not too high.', 2: 'The p-value is far below 0.05: so many exceptions are very unlikely if the model were right.', 3: 'A year of daily data is the standard regulatory backtest.' },
    solution: 'Losses beat the VaR far more often than 1%: the model understates risk.',
  },
  {
    id: 'f08-m3-11', lesson: 'value-at-risk-and-stress-tests', type: 'num', kind: 'applied',
    prompt: 'Westbay stress-tests a scenario: shares fall 30% and interest rates rise 1 percentage point. It holds $2,000,000 of shares and $1,000,000 of bonds with a modified duration of 6 (ignore convexity). What is the total loss ($)?',
    answer: 660000, check: () => 2e6 * 0.3 + 1e6 * 6 * 0.01, unit: '$', places: 0, tol: 1,
    wrong: [{ value: 540000, say: 'Rising rates lower bond prices: the bonds lose 60,000 too, they do not gain.' }, { value: 6600000, say: 'Check the units: a 1 percentage point rise is Δy = 0.01, so the bonds lose 6 × 0.01 = 6% of $1,000,000.' }],
    solution: 'Shares 600,000; bonds 1,000,000 × 6 × 1% = 60,000; total $660,000.',
  },
  {
    id: 'f08-m3-12', lesson: 'value-at-risk-and-stress-tests', type: 'mc', kind: 'conceptual',
    prompt: 'Two desks each report a 95% VaR of $1 million. Desk A’s worst days lose about $1.2 million; desk B’s lose up to $6 million. Which measure shows the difference?',
    options: ['Expected shortfall', 'The VaR at 90% confidence', 'The number of trades on each desk', 'The square-root-of-time rule'],
    answer: 0,
    feedback: { 1: 'A lower confidence level looks even less far into the tail.', 2: 'Trade counts say nothing about tail losses.', 3: 'Scaling changes the horizon, not what is measured.' },
    solution: 'Expected shortfall averages the losses beyond VaR, so it is far larger for desk B.',
  },
  {
    id: 'f08-m3-13', lesson: 'hedging-with-derivatives', type: 'mc', kind: 'conceptual',
    prompt: 'Why does a minimum-variance cross hedge usually leave some risk, however many contracts are used?',
    options: ['The futures and the exposure are not perfectly correlated', 'Exchanges limit how many contracts any one firm may hold at once', 'Futures prices never move by more than the spot price does', 'Margin calls cancel part of every gain made on the futures'],
    answer: 0,
    feedback: { 1: 'Position limits exist but are not why risk remains.', 2: 'Futures can move more than spot; that is why h* can be below 1.', 3: 'Margin moves cash in time; it does not change the gain.' },
    solution: 'The risk left is σ<sub>S</sub>√(1 − ρ²): with ρ below 1, part of the exposure moves independently of the futures.',
  },
];
