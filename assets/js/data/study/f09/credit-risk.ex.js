// credit-risk.ex.js — F09 · Credit risk: widgets, practice and the knowledge check (answer keys live here).
// Figures from case.js (LANTERN_LOAN, COASTLINE_BOOK, BOND.kestrel, SPOTS); every num item's `check` recomputes its answer.
import { LANTERN_LOAN as LL, BOND, SPOTS, DEFAULT_TABLE as DT } from './case.js?v=48';
import * as FI from '../../../core/fixedincome.js?v=48';

const usd = (x, d = 2) => x.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const K = BOND.kestrel;
const kz = FI.zSpread({ flows: K.flows, spots: SPOTS, price: K.price });
const kTable = FI.riskyBondPrice({ flows: K.flows, spots: SPOTS, hazard: FI.hazardFromCumulative(DT.B).piecewise, recovery: 0.4 }).price;
const kPrice = (h, r) => FI.riskyBondPrice({ flows: K.flows, spots: SPOTS, hazard: h, recovery: r }).price;

export const widgets = {
  'cr-loss': {
    type: 'formula', title: 'Expected and unexpected loss on one loan',
    intro: `Starts at Lantern’s loan: about $${usd(LL.balance, 0)} owed, PD ${(LL.pd * 100).toFixed(1)}%, LGD ${(LL.lgd * 100).toFixed(0)}% (fictional).`,
    inputs: [
      { id: 'ead', label: 'Exposure at default', min: 10000, max: 200000, step: 1, value: Math.round(LL.balance), fmt: 'money' },
      { id: 'pd', label: 'Probability of default (one year)', min: 0.1, max: 20, step: 0.1, value: LL.pd * 100, fmt: 'pct' },
      { id: 'lgd', label: 'Loss given default', min: 0, max: 100, step: 5, value: LL.lgd * 100, fmt: 'pct' },
    ],
    compute: (v) => {
      const pd = v.pd / 100, lgd = v.lgd / 100, el = FI.expectedLoss({ ead: v.ead, pd, lgd }), ul = FI.unexpectedLoss({ ead: v.ead, pd, lgd });
      const xs = Array.from({ length: 21 }, (_, i) => i);
      return {
        headline: { label: 'Expected loss', value: `$${usd(el)}` },
        rows: [
          ['Loss if the borrower defaults (EAD × LGD)', `$${usd(v.ead * lgd)}`],
          ['Unexpected loss (standard deviation)', `$${usd(ul)}`],
          ['Unexpected ÷ expected loss', el > 0 ? `${(ul / el).toFixed(2)} times` : 'no loss expected'],
          ['Expected loss rate (PD × LGD)', `${(pd * lgd * 100).toFixed(3)}% a year`],
        ],
        note: el === 0 ? 'With no loss given default (fully secured, say) nothing is lost even if the borrower defaults.' : ul / el > 3 ? 'A rare loss: the unexpected loss is several times the expected one, so one loan’s outcome is nearly all or nothing. Pricing covers the average; capital covers the spread.' : 'At a high PD defaults are common enough that losses are closer to their average, relative to it.',
        chart: { kind: 'line', x: { label: 'PD (%)', values: xs },
          series: [{ name: 'Expected loss ($)', values: xs.map((p) => Math.round(v.ead * p / 100 * lgd)) }, { name: 'Unexpected loss ($)', values: xs.map((p) => Math.round(v.ead * lgd * Math.sqrt(p / 100 * (1 - p / 100)))) }],
          y: { label: '$', format: 'num' } },
      };
    },
  },
  'cr-bond': {
    type: 'formula', title: 'Kestrel Retail’s bond priced with default risk',
    intro: `Kestrel Retail 8.50% 2034 (B, senior unsecured, five annual coupons left; fictional). Market price $${K.price.toFixed(2)}, z-spread ${(kz * 100).toFixed(2)}%.`,
    inputs: [
      { id: 'h', label: 'Hazard rate (constant)', min: 0, max: 10, step: 0.1, value: 4.4, fmt: 'pct' },
      { id: 'r', label: 'Recovery rate (share of face)', min: 0, max: 80, step: 5, value: 40, fmt: 'pct' },
    ],
    compute: (v) => {
      const h = v.h / 100, r = v.r / 100, m = FI.riskyBondPrice({ flows: K.flows, spots: SPOTS, hazard: h, recovery: r });
      const z = FI.zSpread({ flows: K.flows, spots: SPOTS, price: m.price });
      const hs = Array.from({ length: 21 }, (_, i) => i / 2);
      return {
        headline: { label: 'Expected-loss price per $100', value: `$${m.price.toFixed(2)}` },
        rows: [
          ['Same flows with no default risk', `$${m.riskFree.toFixed(2)}`],
          ['Value of expected credit loss', `$${m.creditLoss.toFixed(2)}`],
          ['Survival to the last coupon (5 years)', `${(m.survival[4] * 100).toFixed(2)}%`],
          ['Z-spread the model price implies', `${(z * 100).toFixed(2)}%`],
          ['Market price and its z-spread', `$${K.price.toFixed(2)}, ${(kz * 100).toFixed(2)}%`],
        ],
        note: m.price > K.price + 0.005 ? 'The expected-loss price is above the market’s: investors want more than compensation for average losses (the next lesson).' : m.price < K.price - 0.005 ? 'At this hazard the model price is below the market’s: the market is not pricing defaults this frequent (or recoveries this low).' : 'At this hazard and recovery, expected losses alone match the market price.',
        chart: { kind: 'line', x: { label: 'Hazard rate (% a year)', values: hs },
          series: [{ name: `Model price at ${v.r}% recovery`, values: hs.map((x) => Math.round(kPrice(x / 100, r) * 100) / 100) }, { name: 'Market price', values: hs.map(() => Math.round(K.price * 100) / 100) }],
          y: { label: 'Price per $100', format: 'num' } },
      };
    },
  },
};

export const guided = [
  {
    id: 'f09-cr-g1', type: 'num', kind: 'numerical',
    prompt: 'A bank lends a hotel $250,000. It estimates a one-year probability of default of 3% and expects to recover 55% of the balance if the hotel defaults. What is the expected loss over the year ($)?',
    answer: 3375, check: () => 250000 * 0.03 * (1 - 0.55), unit: '$', places: 0, tol: 0.5,
    wrong: [{ value: 4125, say: 'That uses the 55% recovery as the loss. The loss given default is 1 − 0.55 = 45%.' }, { value: 7500, say: 'That is EAD × PD: it assumes nothing is recovered. Multiply by the loss given default too.' }],
    hints: ['EL = EAD × PD × LGD, and LGD = 1 − recovery.', '250,000 × 0.03 × 0.45.'],
    solution: 'LGD = 1 − 0.55 = 0.45. EL = 250,000 × 0.03 × 0.45 = $3,375.',
  },
  {
    id: 'f09-cr-g2', type: 'steps', kind: 'numerical',
    prompt: 'A fictional agency’s table gives a regional airline’s rating category cumulative default probabilities of 2.0% within one year and 4.5% within two years.',
    steps: [
      { id: 'f09-cr-g2a', type: 'num', kind: 'numerical', prompt: 'What is the unconditional probability of defaulting in year 2, seen from today (%)?', answer: 2.5, check: () => (0.045 - 0.02) * 100, unit: '%', places: 2, tol: 0.001, hints: ['The difference between the two cumulative figures.'] },
      { id: 'f09-cr-g2b', type: 'num', kind: 'numerical', prompt: 'What is the probability of defaulting in year 2 for an airline that survived year 1 (%, 3 decimals)?', answer: 2.551, check: () => (0.045 - 0.02) / (1 - 0.02) * 100, unit: '%', places: 3, tol: 0.001, wrong: [{ value: 2.5, say: 'That is the unconditional figure. Divide by the 98% that survived year 1.' }], hints: ['Divide the unconditional figure by the share still alive after year 1.', '2.5% ÷ 98%.'] },
      { id: 'f09-cr-g2c', type: 'num', kind: 'numerical', prompt: 'What average hazard rate over the two years does the 4.5% cumulative PD imply (% a year, 3 decimals)?', answer: 2.302, check: () => -Math.log(1 - 0.045) / 2 * 100, unit: '%', places: 3, tol: 0.001, wrong: [{ value: 2.25, say: 'Halving 4.5% ignores compounding through survival. Use −ln(1 − 0.045) ÷ 2.' }], hints: ['h̄ = −ln(1 − c) ÷ t.', '−ln(0.955) ÷ 2.'] },
    ],
    solution: 'Year 2 unconditional: 4.5% − 2.0% = 2.5%. Conditional: 2.5% ÷ 98% = 2.551%. Average hazard: −ln(0.955) ÷ 2 = 0.04604 ÷ 2 = 2.302% a year.',
  },
  {
    id: 'f09-cr-g3', type: 'num', kind: 'numerical',
    prompt: 'A $500,000 loan has a PD of 4% and an LGD of 50%. What is its unexpected loss, the standard deviation of the loss ($)?',
    answer: 48989.79, check: () => 500000 * 0.5 * Math.sqrt(0.04 * 0.96), unit: '$', places: 2, tol: 0.5,
    wrong: [{ value: 10000, say: 'That is the expected loss, EAD × PD × LGD. Unexpected loss uses √(PD × (1 − PD)) in place of PD.' }, { value: 9600, say: 'That is a variance-like product, not a standard deviation: take the square root of PD × (1 − PD).' }],
    hints: ['UL = EAD × LGD × √(PD × (1 − PD)).', '250,000 × √(0.04 × 0.96) = 250,000 × 0.19596.'],
    solution: 'EAD × LGD = $250,000. √(0.04 × 0.96) = √0.0384 = 0.195959. UL = 250,000 × 0.195959 = $48,989.79, almost five times the $10,000 expected loss.',
  },
  {
    id: 'f09-cr-g4', type: 'mc', kind: 'conceptual',
    prompt: 'A retailer defaults owing money on four kinds of debt. Which lender should expect the highest recovery?',
    options: ['A bank with a senior secured loan against the stores’ inventory', 'Holders of its senior unsecured bonds, which rank alongside its trade suppliers', 'Holders of its subordinated bonds', 'Holders of its junior subordinated notes'],
    answer: 0,
    feedback: { 1: 'Senior unsecured holders rank behind secured lenders for the pledged assets.', 2: 'Subordinated holders agreed to be paid after the senior creditors.', 3: 'Junior subordinated notes are near the end of the queue, just ahead of shareholders.' },
    hints: ['Who is paid first from the assets?', 'Security puts a lender first in line for the pledged assets.'],
    solution: 'Under the absolute priority rule, secured lenders are paid first from the assets pledged to them, so the secured bank loan expects the highest recovery (65% on the case’s fictional averages, against 40% for senior unsecured and 15% for junior subordinated).',
  },
];

export const independent = [
  {
    id: 'f09-cr-i1', type: 'num', kind: 'numerical',
    prompt: 'Coastline’s equipment and vehicle finance segment has $24 million of exposure, a PD of 1.6% and an LGD of 35% (fictional). If a slowdown raised its PD to 2.4%, by how much would its expected loss rise ($)?',
    answer: 67200, check: () => 24e6 * (0.024 - 0.016) * 0.35, unit: '$', places: 0, tol: 0.5,
    wrong: [{ value: 201600, say: 'That is the new expected loss, not the increase. Subtract the old $134,400.' }, { value: 192000, say: 'Multiply by the 35% LGD as well: only part of a defaulted exposure is lost.' }],
    solution: 'Old EL: 24,000,000 × 0.016 × 0.35 = $134,400. New: 24,000,000 × 0.024 × 0.35 = $201,600. Increase: $67,200, the extra 0.8 points of PD × 35% × $24 million.',
  },
  {
    id: 'f09-cr-i2', type: 'num', kind: 'numerical',
    prompt: 'A borrower has a constant hazard rate of 2.5% a year. What is the probability that it survives three years without defaulting (%)?',
    answer: 92.77, check: () => Math.exp(-0.025 * 3) * 100, unit: '%', places: 2, tol: 0.01,
    wrong: [{ value: 92.5, say: 'Subtracting 3 × 2.5% treats the hazard as simple. Survival is e^(−h t).' }, { value: 92.69, say: 'That is 0.975³, treating 2.5% as a yearly PD. With a hazard rate, survival is e^(−0.075).' }],
    solution: 'S(3) = e^(−0.025 × 3) = e^(−0.075) = 0.9277, or 92.77%.',
  },
  {
    id: 'f09-cr-i3', type: 'num', kind: 'numerical',
    prompt: 'A one-year zero-coupon bond (face $100) is issued by a fictional builder with a 5% probability of default and a 30% recovery rate. The one-year risk-free rate is 4%. What is its price if investors want only to be compensated for expected loss ($)?',
    answer: 92.79, check: () => (0.95 * 100 + 0.05 * 30) / 1.04, unit: '$', places: 2, tol: 0.01,
    wrong: [{ value: 91.35, say: 'That ignores the recovery: a defaulted bond still pays $30. The expected payoff is 0.95 × 100 + 0.05 × 30 = 96.50.' }, { value: 96.15, say: 'That discounts the promised $100 with no allowance for default.' }],
    solution: 'Expected payoff: 0.95 × 100 + 0.05 × 30 = $96.50. Discounted at 4%: 96.50 ÷ 1.04 = $92.79. Its yield is 100 ÷ 92.79 − 1 = 7.77%, a spread of 3.77 points over the risk-free rate, close to PD × LGD = 5% × 70% = 3.5%.',
  },
  {
    id: 'f09-cr-i4', type: 'classify', kind: 'conceptual',
    prompt: 'For a bank’s loan to a manufacturer, does each change raise the expected loss, lower it, or leave it unchanged?',
    items: ['The manufacturer pledges its factory as security for the loan', 'The manufacturer draws down the rest of its credit line', 'A recession raises the manufacturer’s probability of default', 'The bank raises new capital from its shareholders'],
    categories: ['Raises EL', 'Lowers EL', 'No effect on EL'],
    answer: [1, 0, 0, 2],
    feedback: { 0: 'Security raises recovery, which lowers LGD.', 1: 'Drawing the line raises the exposure at default.', 3: 'Capital absorbs losses; it does not change how likely or how large they are.' },
    solution: 'Collateral lowers LGD and so EL; a bigger drawn balance raises EAD and a higher PD raises EL; new capital changes the bank’s ability to absorb losses, not the expected loss itself.',
  },
  {
    id: 'f09-cr-i5', type: 'mc', kind: 'applied',
    prompt: 'Two banks each have $200 million of small-business loans with the same expected loss. Bank A lends to restaurants in one city; Bank B lends to firms in many industries and regions. Which statement is right?',
    options: ['Bank A needs more capital, because its defaults are likely to come together', 'Both need the same capital, because their expected losses are the same', 'Bank B needs more capital, because it has more kinds of borrower to analyse', 'Neither needs capital for credit risk, because expected loss is in their prices'],
    answer: 0,
    feedback: { 1: 'Expected loss is the same, but unexpected loss depends on correlation, and Bank A’s borrowers share one local economy.', 2: 'Variety in borrowers diversifies; it lowers unexpected loss.', 3: 'Prices cover the average loss. Capital is for losses above it.' },
    solution: 'Capital covers unexpected loss, which depends on how defaults move together. Restaurants in one city tend to struggle in the same years, so Bank A’s losses are more variable around the same average.',
  },
];

export const check = [
  {
    id: 'f09-cr-k1', type: 'mc', kind: 'conceptual',
    prompt: 'Why does a bank cover expected loss with pricing and provisions but hold capital for unexpected loss?',
    options: ['Expected loss is a predictable cost; capital absorbs losses above that average', 'Expected loss is never realised, so it needs no funding at all', 'Capital is cheaper than provisions, so it is used for the larger amount', 'Regulators do not allow banks to hold provisions for losses that have not yet happened'],
    answer: 0,
    feedback: { 1: 'Across many loans, expected loss is realised year after year: it is a cost of lending.', 2: 'The split follows what each amount is for, not which is cheaper.', 3: 'Expected-credit-loss accounting requires allowances for losses expected but not yet incurred.' },
    solution: 'Expected loss happens on average every year, so it is priced in and provided for. Losses vary around that average, and capital absorbs a bad year’s excess.',
  },
  {
    id: 'f09-cr-k2', type: 'num', kind: 'numerical',
    prompt: 'An insurer holds $2 million of a company’s senior subordinated bonds. The company’s one-year PD is 1.2%, and senior subordinated bonds recover 30% on average. What is the expected loss over the year ($)?',
    answer: 16800, check: () => 2e6 * 0.012 * (1 - 0.30), unit: '$', places: 0, tol: 0.5,
    wrong: [{ value: 7200, say: 'That uses the 30% recovery as the loss. LGD = 1 − 0.30 = 70%.' }, { value: 24000, say: 'That assumes nothing is recovered. Multiply by the 70% LGD.' }],
    solution: 'EL = 2,000,000 × 0.012 × 0.70 = $16,800.',
  },
  {
    id: 'f09-cr-k3', type: 'num', kind: 'numerical',
    prompt: 'Cumulative default probabilities for a rating are 3.0% within one year and 6.5% within two. What is the probability that an issuer which survived year 1 defaults in year 2 (%, 3 decimals)?',
    answer: 3.608, check: () => (0.065 - 0.03) / (1 - 0.03) * 100, unit: '%', places: 3, tol: 0.001,
    wrong: [{ value: 3.5, say: 'That is the unconditional probability. Given survival, divide by the 97% still alive.' }, { value: 6.5, say: 'That is the cumulative probability over both years.' }],
    solution: '(6.5% − 3.0%) ÷ (1 − 3.0%) = 3.5% ÷ 97% = 3.608%.',
  },
  {
    id: 'f09-cr-k4', type: 'num', kind: 'numerical',
    prompt: 'A rating’s five-year cumulative default probability is 10%. What average hazard rate does it imply (% a year, 3 decimals)?',
    answer: 2.107, check: () => -Math.log(0.9) / 5 * 100, unit: '%', places: 3, tol: 0.001,
    wrong: [{ value: 2, say: '10% ÷ 5 ignores survival. Use −ln(1 − 0.10) ÷ 5.' }],
    solution: '−ln(0.90) ÷ 5 = 0.10536 ÷ 5 = 2.107% a year.',
  },
  {
    id: 'f09-cr-k5', type: 'num', kind: 'numerical',
    prompt: 'A two-year 6% annual-coupon bond (face $100) has survival probabilities of 97% to year 1 and 94% to year 2, and recovers 40% of face at the end of the year of any default. Risk-free discount factors are 0.96 and 0.92. What is its expected-loss price ($, 2 decimals)?',
    answer: 99.51, check: () => 0.96 * (0.97 * 6 + 0.03 * 40) + 0.92 * (0.94 * 106 + 0.03 * 40), unit: '$', places: 2, tol: 0.01,
    wrong: [{ value: 97.26, say: 'That leaves out the recoveries: each year’s 3% chance of default still pays $40.' }, { value: 103.28, say: 'That discounts the promised flows with no allowance for default.' }],
    solution: 'Year 1: 0.97 × 6 + 0.03 × 40 = 7.02, × 0.96 = 6.7392. Year 2: 0.94 × 106 + (0.97 − 0.94) × 40 = 100.84, × 0.92 = 92.7728. Price = $99.51.',
  },
  {
    id: 'f09-cr-k6', type: 'mc', kind: 'applied',
    prompt: `Priced with the fictional B default table and a 40% recovery, Kestrel Retail’s bond is worth about $${kTable.toFixed(2)}, but it trades at $${K.price.toFixed(2)}. What is the best reading?`,
    options: ['Investors demand more than compensation for the average default loss', 'The bond is cheap, so it is a free profit for anyone who buys it today', 'The default table must be wrong, because prices always equal expected values', 'Kestrel’s coupon must be lower than the 8.50% stated in its terms'],
    answer: 0,
    feedback: { 1: 'The lower price is the market’s charge for bearing default risk, not an arbitrage: the losses could be worse than average.', 2: 'Market prices include premiums for risk; expected-loss prices do not.', 3: 'The coupon is given; the gap comes from the price investors will pay.' },
    solution: 'The expected-loss price discounts average cash flows at risk-free rates. Investors bearing default risk demand a premium on top, so the market price is lower and the spread wider than expected loss alone explains.',
  },
];
