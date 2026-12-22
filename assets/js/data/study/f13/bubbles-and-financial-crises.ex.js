// bubbles-and-financial-crises.ex.js — F13 · Bubbles and financial crises: widgets, practice and the knowledge check.
// Figures from case.js (CRISIS), recomputed with core/institutions.js. cascade().losses are final losses, and are labelled so.
// Every num item's `check` recomputes its answer by hand. Households, funds, banks and firms in the exercises are fictional.
import { CRISIS as CR } from './case.js?v=52';
import * as N from '../../../core/institutions.js?v=52';

const f0 = (x) => Math.round(x).toLocaleString('en-US');
const f1 = (x) => x.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const f2 = (x) => x.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const pc = (x, d = 0) => `${(x * 100).toFixed(d)}`;
const r1 = (x) => Math.round(x * 10) / 10, r2 = (x) => Math.round(x * 100) / 100;

const F = CR.fund, K = CR.banks, BANKS = Object.keys(K.capital);

const G1 = { price: 400_000, down: 0.10, fall: 0.06 };
const g1eq = G1.price * G1.down, g1after = g1eq - G1.price * G1.fall;
const G2 = { equity: 10, leverage: 8, shock: 0.03, impact: 0 };
const g2 = N.deleverage(G2).rounds[0];
const G4 = { required: 0.06, crash: 0.15 };
const g4 = N.bubbleGrowth(G4);
const I1 = { capital: { P: 10, Q: 5, R: 6 }, claims: [{ lender: 'Q', borrower: 'P', amount: 11 }, { lender: 'R', borrower: 'P', amount: 8 }, { lender: 'R', borrower: 'Q', amount: 6 }], lgd: 0.5, first: 'P' };
const i1 = N.cascade(I1);
const K4 = { capital: 12, claims: [25, 10], lgd: 0.4 };
const k4lost = K4.lgd * (K4.claims[0] + K4.claims[1]);

export const widgets = {
  'bc-spiral': {
    type: 'formula', title: 'A selling spiral',
    intro: `Starts at the lesson’s fund (fictional): $${F.equity} million of equity, a leverage limit of ${F.leverage} and a ${pc(F.shock)}% shock. After each fall the fund sells enough to return to its limit, and its sales lower the price.`,
    inputs: [
      { id: 'leverage', label: 'Leverage limit (assets ÷ equity)', min: 1, max: 20, step: 1, value: F.leverage, fmt: 'int' },
      { id: 'shock', label: 'First fall in price (%)', min: 1, max: 20, step: 1, value: F.shock * 100, fmt: 'pct' },
      { id: 'impact', label: 'Price fall per $1 million sold (%)', min: 0, max: 0.5, step: 0.05, value: F.impacts[1] * 100, fmt: 'num' },
    ],
    compute: (v) => {
      const start = F.equity * v.leverage;
      const d = N.deleverage({ equity: F.equity, leverage: v.leverage, shock: v.shock / 100, impact: v.impact / 100 });
      const gone = d.bust || d.equity < 0.005, selling = d.rounds.filter((x) => x.sold >= 0.05).length;
      const rounds = Array.from({ length: 11 }, (_, i) => i);
      const price = rounds.map((i) => (i === 0 ? 100 : r2(100 * (d.rounds[i - 1] ?? d.rounds.at(-1)).price)));
      const shrinking = d.rounds.every((x, i) => i === 0 || x.sold <= d.rounds[i - 1].sold + 1e-9);
      const next = (v.leverage - 1) * v.leverage * Math.max(0, d.rounds[0].equity) * v.impact / 100;
      return {
        headline: { label: gone ? 'The fund’s equity is wiped out: total fall in price' : 'Total fall in price', value: `${f1(d.totalFall * 100)}%` },
        rows: [
          ['Assets at the start', `$${f0(start)} million`],
          ['Leverage after the first fall', d.rounds[0].equity > 0.005 ? `${f2(d.rounds[0].leverage)}×` : 'no equity left'],
          ['Rounds of selling ($50,000 or more)', f0(selling)],
          ['Assets sold in all', `$${f1(d.sold)} million`],
          ['Equity left', gone ? 'none' : `$${f2(d.equity)} million of ${F.equity}`],
          ['Second-round sales caused by each $1 sold', d.rounds[0].equity > 0.005 ? `$${f2(next)}` : 'not applicable'],
        ],
        note: gone ? 'The lenders now own what is left, and any further fall is their loss.' : v.leverage === 1 ? 'With no debt there is no limit to breach, so nothing is sold.' : v.impact === 0 ? 'With no price impact, one sale is enough.' : shrinking ? 'Each round is smaller than the last, so the selling dies out.' : 'The rounds grew before they shrank. Each sale left the fund with fewer assets, and in the end too few to keep the selling going.',
        chart: { kind: 'line', endLabels: false, x: { label: 'Round (0 = before the shock)', values: rounds }, series: [{ name: 'Price', values: price }, { name: 'Price with the first fall only', values: rounds.map((i) => (i === 0 ? 100 : 100 - v.shock)) }], y: { label: 'Price (start = 100)', format: 'num' } },
      };
    },
  },
  'bc-chain': {
    type: 'formula', title: 'Four banks, one failure',
    intro: `The lesson’s four banks (fictional; $ millions). Bank A fails, and lenders lose a share of what each failed bank owes them. Capital: A ${K.capital.A}, B ${K.capital.B}, C ${K.capital.C}, D ${K.capital.D}.`,
    inputs: [
      { id: 'extra', label: 'Extra capital at bank B ($ millions)', min: 0, max: 4, step: 0.5, value: 0, fmt: 'num' },
      { id: 'lgd', label: 'Share lenders lose (%)', min: 20, max: 100, step: 5, value: K.lgd * 100, fmt: 'pct' },
    ],
    compute: (v) => {
      const capital = { ...K.capital, B: K.capital.B + v.extra }, c = N.cascade({ capital, claims: K.claims, lgd: v.lgd / 100, first: K.first });
      const others = BANKS.filter((b) => b !== K.first);
      return {
        headline: { label: 'Banks that fail', value: `${c.failed.length} of ${BANKS.length}` },
        rows: [
          ['Order of failure', c.rounds.map((x) => x.join(' and ')).join(' → ')],
          ...others.map((b) => [`Bank ${b}: final loss against capital`, `${f1(c.losses[b])} against ${f1(capital[b])}${c.failed.includes(b) ? ' (fails)' : ''}`]),
        ],
        note: 'Final losses count every bank that failed, including those that failed after the bank in question. The order of failure shows how the losses arrived.',
        chart: { kind: 'bar', x: { label: 'Bank', values: others },
          series: [{ name: 'Final loss', values: others.map((b) => r2(c.losses[b])) }, { name: 'Capital', values: others.map((b) => capital[b]) }],
          y: { label: '$ millions', format: 'num' } },
      };
    },
  },
};

export const guided = [
  {
    id: 'f13-bc-g1', type: 'num', kind: 'numerical',
    prompt: `A household (fictional) buys a $${f0(G1.price)} flat with ${pc(G1.down)}% down. Its price falls ${pc(G1.fall)}% before any of the loan is repaid. By what percentage does the household’s equity change? Enter a fall as a negative number.`,
    answer: r1((g1after / g1eq - 1) * 100), check: () => (400000 * 0.94 - 360000) / 40000 * 100 - 100, unit: '%', places: 0, tol: 0.5,
    wrong: [
      { value: -6, say: 'That is the change in the price. The household owns only 10% of it but bears the whole loss.' },
      { value: 60, say: 'The size is right, but equity falls: enter a negative number.' },
      { value: -40, say: 'That matches the share of equity that remains (40%). The question asks for the change.' },
    ],
    hints: ['Leverage is price ÷ equity: $400,000 ÷ $40,000.', 'Multiply leverage by the change in price.'],
    solution: `Equity starts at $${f0(g1eq)}. The price falls $${f0(G1.price * G1.fall)}, all of it borne by equity, leaving $${f0(g1after)}. That is −60%, or 10 × −6%.`,
  },
  {
    id: 'f13-bc-g2', type: 'num', kind: 'numerical',
    prompt: `A fund (fictional) has $${G2.equity} million of equity and a leverage limit of ${G2.leverage}, fully used. Its assets fall ${pc(G2.shock)}%. How much must it sell to return to its limit, if its sales do not move the price? ($ millions, one decimal)`,
    answer: r1(g2.sold), check: () => 80 * 0.97 - 8 * (80 * 0.97 - 70), unit: '$ millions', places: 1, tol: 0.06,
    wrong: [
      { value: 2.4, say: 'That is the loss. The fund must sell much more than it lost, because its limit is 8 times a smaller equity.' },
      { value: 19.2, say: 'That compares the new limit with the assets before the fall. They have already dropped to $77.6 million.' },
    ],
    hints: ['Assets were $80 million and debt $70 million. Assets are now $77.6 million, so equity is $7.6 million.', 'The most it can hold is 8 × $7.6 million.'],
    solution: `Assets fall to $${f1(g2.assets)} million and equity to $${f1(g2.equity)} million. The limit allows 8 × ${f1(g2.equity)} = $${f1(8 * g2.equity)} million, so the fund sells $${f1(g2.sold)} million: seven times its loss.`,
  },
  {
    id: 'f13-bc-g3', type: 'classify', kind: 'conceptual',
    prompt: 'Sort each borrower (all fictional) by Minsky’s types. Each has a $1,000,000 loan. “Repayment” is the part of the loan that falls due this year; cash flow is what the borrower earns this year before paying lenders.',
    items: [
      'Interest $60,000; repayment $50,000; cash flow $130,000',
      'Interest $60,000; the whole loan falls due this year; cash flow $75,000',
      'Interest $60,000; no repayment due; cash flow $35,000, and the shortfall is added to the loan',
      'Interest $50,000; repayment $100,000; cash flow $110,000, and the lender is expected to renew what is not repaid',
      'Interest $70,000; no repayment due; cash flow nil: the borrower plans to sell the land at a higher price',
    ],
    categories: ['Hedge finance', 'Speculative finance', 'Ponzi finance'],
    answer: [0, 1, 2, 1, 2],
    feedback: { 0: 'Cash flow of $130,000 covers the $110,000 due.', 1: 'Interest is covered, but the loan must be renewed.', 2: 'Cash flow does not cover the interest, so the debt grows.', 3: 'After $50,000 of interest, $60,000 is left for a $100,000 repayment.', 4: 'With no cash flow, everything depends on the land’s price.' },
    hints: ['First ask whether cash flow covers the interest. If not, it is Ponzi finance.', 'If it does, ask whether it also covers the repayment due.'],
    solution: 'Hedge; speculative; Ponzi; speculative; Ponzi. Two questions settle each: is the interest covered, and is the repayment covered?',
  },
  {
    id: 'f13-bc-g4', type: 'num', kind: 'numerical',
    prompt: `Everyone agrees that an asset’s price could collapse to nothing, with a ${pc(G4.crash)}% chance each year. Buyers require an expected return of ${pc(G4.required)}% a year. How fast must the price rise in each year that the bubble lasts? (%, one decimal)`,
    answer: r1(g4 * 100), check: () => (106 / 0.85) - 100, unit: '%', places: 1, tol: 0.06,
    wrong: [
      { value: 21, say: 'Adding 6% and 15% is close but not exact. Divide 1.06 by the chance of surviving, 0.85.' },
      { value: r1((1.06 / 1.15 - 1) * 100), say: 'Divide by the chance that the bubble survives (0.85), not by 1.15.' },
    ],
    hints: ['On average, 0.85 × (1 + growth) must equal 1.06.', 'Growth = 1.06 ÷ 0.85 − 1.'],
    solution: `1.06 ÷ 0.85 − 1 = ${pc(g4, 1)}%. Check: 0.85 × ${f2(1 + g4)} + 0.15 × 0 = ${f2(0.85 * (1 + g4))}.`,
  },
];

export const independent = [
  {
    id: 'f13-bc-i1', type: 'steps', kind: 'applied',
    prompt: `Three banks (fictional) have capital of $${I1.capital.P}m (P), $${I1.capital.Q}m (Q) and $${I1.capital.R}m (R). P owes Q $11m and owes R $8m; Q owes R $6m. Lenders to a failed bank lose ${pc(I1.lgd)}% of what it owed them, and a bank fails when its losses reach its capital. P loses $14m on its own loans and fails.`,
    steps: [
      { id: 'f13-bc-i1a', type: 'num', kind: 'numerical', prompt: 'What does Q lose when P fails ($ millions)?', answer: 5.5, check: () => 11 * 50 / 100, unit: '$ millions', places: 1, tol: 0.01, wrong: [{ value: 11, say: 'Lenders lose half of what they are owed, not all of it.' }] },
      { id: 'f13-bc-i1b', type: 'num', kind: 'numerical', prompt: 'What is R’s total loss once every failure has worked through ($ millions)?', answer: r1(i1.losses.R), check: () => 8 / 2 + 6 / 2, unit: '$ millions', places: 1, tol: 0.01, wrong: [{ value: 4, say: 'That is R’s loss from P alone. Check whether Q survives.' }, { value: 3, say: 'That is R’s loss from Q. Add its loss from P.' }] },
      { id: 'f13-bc-i1c', type: 'mc', kind: 'applied', prompt: 'A supervisor could have required $1m more capital at one bank beforehand. Which choice leaves the fewest failures?', options: ['P: it is where the trouble starts', 'Q: it would then survive P’s failure', 'R: its total loss is larger than Q’s', 'None: $1m is less than every bank’s loss'], answer: 1,
        feedback: { 0: 'With $11m P would still fail, because it lost $14m on its own loans. Q and R would then fail as before.', 2: 'R would then have $7m against a loss of $7m, which still reaches its capital, and Q fails anyway.', 3: 'What matters is the gap between loss and capital. Q’s gap is only $0.5m.' } },
    ],
    solution: 'Q loses 50% × 11 = $5.5m against $5m of capital, so it fails. R loses 50% × 8 = $4m, then 50% × 6 = $3m more: $7m against $6m, so it fails too. With $6m, Q survives its $5.5m loss, and R loses only $4m.',
  },
  {
    id: 'f13-bc-i2', type: 'num', kind: 'numerical',
    prompt: 'A bubble has a 15% chance of collapsing each year, whatever has happened before. What is the chance that it lasts at least five years? (%, one decimal)',
    answer: r1(0.85 ** 5 * 100), check: () => 100 * Math.exp(5 * Math.log(1 - 0.15)), unit: '%', places: 1, tol: 0.06,
    wrong: [
      { value: 25, say: 'That is 100% − 5 × 15%. The chance applies only to bubbles that have survived so far, so multiply: 0.85 five times.' },
      { value: r1((1 - 0.85 ** 5) * 100), say: 'That is the chance that it has collapsed by then.' },
    ],
    solution: `0.85^5 = ${pc(0.85 ** 5, 1)}%. About 44 in 100 such bubbles would still be rising after five years, and anyone who had already called the top of one of those would look wrong.`,
  },
  {
    id: 'f13-bc-i3', type: 'order', kind: 'conceptual',
    prompt: 'Put these events of the crisis in order, earliest first.',
    items: ['New Century Financial, a lender to borrowers with weak credit, files for bankruptcy', 'The US recession begins', 'Bear Stearns agrees to be bought by JPMorgan Chase', 'Lehman Brothers files for bankruptcy', 'The Federal Reserve announces its first large purchases of mortgage securities'],
    answer: [0, 1, 2, 3, 4],
    solution: 'April 2007; December 2007; March 2008; 15 September 2008; November 2008. The first lenders failed about a year and a half before Lehman: the crisis built up slowly and then broke quickly.',
  },
  {
    id: 'f13-bc-i4', type: 'mc', kind: 'applied',
    prompt: 'Someone argues that weak US financial regulation, on its own, explains the housing bubble of the 2000s. Which finding would be the most direct difficulty for that claim?',
    options: ['US house prices more than doubled on average between 1998 and 2006', 'Some US banks failed although they had been supervised closely', 'Countries with different rules had housing bubbles too', 'Unemployment in the United States had reached 10% by late 2009'],
    answer: 2,
    feedback: { 0: 'This is the thing to be explained; every account agrees on it.', 1: 'Close supervision can still be weak or mistaken, so this does not separate the explanations.', 3: 'This is a consequence of the crisis, not evidence about what caused the bubble.' },
    solution: 'If a cause is absent and the effect still appears, that cause is not the whole story. Three of the Commission’s dissenters made this point. It does not show that regulation was sound, or that it played no part in the losses that followed.',
  },
  {
    id: 'f13-bc-i5', type: 'num', kind: 'numerical',
    prompt: 'A share index falls 60%. By what percentage must it then rise to return to its old level?',
    answer: 150, check: () => (100 / 40 - 1) * 100, unit: '%', places: 0, tol: 0.5,
    wrong: [
      { value: 60, say: 'A 60% rise from 40 reaches only 64. The rise is measured from the lower level.' },
      { value: 250, say: 'The index must reach 2.5 times its low, which is a rise of 150%.' },
    ],
    solution: 'From 100 the index falls to 40. It must grow to 100 ÷ 40 = 2.5 times that level, a rise of 150%.',
  },
  {
    id: 'f13-bc-i6', type: 'short', kind: 'applied',
    prompt: 'A large bank is about to fail, and the government is asked to rescue it. In six to eight sentences, give the strongest argument for the rescue, the strongest argument against, and one condition or alternative that would meet part of the objection. You need not say which side you take.',
    rubric: ['For: failure would harm people who took no part in the bank’s risks, through claims, common assets or fear.', 'Against: expected rescues reward risk-taking and encourage more of it, or favour large firms over small ones.', 'Puts each side in a form that its supporters would accept, not a weak version.', 'Gives a condition or alternative and says which objection it meets.', 'Recognises that nobody can observe what would have happened otherwise.'],
    model: 'The case for a rescue is that the bank’s failure would not stop with its owners. Its lenders would lose money, some might fail in turn, and depositors elsewhere might run, so workers and savers who never chose the risk would pay. The case against is that a rescue shifts losses from those who took the risk to the public. If banks and their lenders expect one, they will take more risk and the next crisis may be larger; small banks, which nobody would save, are put at a disadvantage. One condition is that shareholders lose everything and long-term lenders bear losses before any public money is used. That keeps the bank’s payments running while leaving most of the cost with those who gained from the risk. It does not remove the problem, because frightened officials may drop the condition, and because nobody will ever see how bad the failure would have been.',
    solution: 'A strong answer states both sides fairly and links the condition to a particular objection. There is no single right conclusion.',
  },
];

export const check = [
  {
    id: 'f13-bc-k1', type: 'mc', kind: 'conceptual',
    prompt: 'A share triples in two years and then falls 50%. What does this alone show about whether there was a bubble?',
    options: ['It proves a bubble, since only a bubble can fall by half', 'It rules a bubble out: the share is still above its starting price', 'It proves that buyers were irrational at the peak', 'Little: news or required returns may have changed'],
    answer: 3,
    feedback: { 0: 'Bad news about future income can halve a price that was reasonable before.', 1: 'A price can end above where it began and still have been far too high at the peak.', 2: 'Buyers might have been reasonable and unlucky, or have knowingly ridden a rise they expected to end.' },
    solution: 'A bubble is a price beyond what future income could justify at the time. The path of the price does not reveal that; you need an estimate of what was justified, and that is disputed.',
  },
  {
    id: 'f13-bc-k2', type: 'num', kind: 'numerical',
    prompt: 'A firm’s assets are 25 times its equity. What percentage fall in the value of its assets would remove all its equity?',
    answer: 4, check: () => 100 / 25, unit: '%', places: 1, tol: 0.05,
    wrong: [
      { value: 25, say: 'Leverage of 25 means that equity is one twenty-fifth of assets, not a quarter.' },
      { value: 96, say: 'That is the share financed by debt. Equity is the other 4%.' },
    ],
    solution: '1 ÷ 25 = 4%. At the 40 to 1 that the Inquiry Commission reported on one measure, it would be 2.5%.',
  },
  {
    id: 'f13-bc-k3', type: 'mc', kind: 'applied',
    prompt: 'Which statement about TARP, the US rescue programme of 2008, is accurate as of September 2023?',
    options: ['Taxpayers lost the full $700 billion that Congress first authorised', 'TARP as a whole made a profit, because banks repaid what they received', 'Its bank share programme made a net gain, but TARP as a whole had a net cost', 'Its net cost shows that rescuing the banks was a mistake'],
    answer: 2,
    feedback: { 0: '$700 billion was the authority. $443.5 billion was paid out and most of that came back.', 1: 'The bank programme gained $16.3 billion; TARP overall cost $31.1 billion, with housing support the largest cost.', 3: 'The accounts cannot settle that. They leave out both the harm avoided and the effect on later risk-taking.' },
    solution: 'The bank programme made a net gain of $16.3 billion; TARP’s lifetime cost was $31.1 billion. Neither number says whether the rescue was wise.',
  },
  {
    id: 'f13-bc-k4', type: 'num', kind: 'numerical',
    prompt: `A bank (fictional) has $${K4.capital} million of capital. It has lent $${K4.claims[0]} million to one bank that fails and $${K4.claims[1]} million to another that fails as a result. It loses ${pc(K4.lgd)}% of each loan. How much capital is left ($ millions)? Enter a negative number if losses are larger than capital.`,
    answer: r1(K4.capital - k4lost), check: () => 12 - 10 - 4, unit: '$ millions', places: 1, tol: 0.05,
    wrong: [
      { value: 2, say: 'That stops after the first failure. The second costs 40% × $10 million more.' },
      { value: 14, say: 'That is the total loss. Subtract it from the bank’s capital.' },
      { value: 2 - 10, say: 'That counts the whole second loan as lost. The bank recovers 60% of it.' },
    ],
    solution: `Losses: 40% × 25 = $10 million, then 40% × 10 = $4 million, $14 million in all. Capital left: 12 − 14 = −$${f1(k4lost - K4.capital)} million, so this bank fails too. It would have survived the first failure alone.`,
  },
  {
    id: 'f13-bc-k5', type: 'mc', kind: 'applied',
    prompt: 'Two banks have never lent to each other and have no lender in common. Each holds a large amount of the same mortgage securities. One is forced to sell its holding quickly. How could that hurt the other?',
    options: ['It cannot, because neither has a claim on the other', 'The sale lowers the price of what the other holds, cutting its equity', 'The other must repay part of the first bank’s debts', 'The other’s deposits move to the first bank to pay for the securities'],
    answer: 1,
    feedback: { 0: 'Claims are only one route. Trouble also travels through common assets and through fear.', 2: 'A bank does not owe another bank’s debts because it holds similar assets.', 3: 'A forced sale is paid for by whoever buys the securities, not by the other bank’s depositors.' },
    solution: 'This is contagion through common assets. The forced sale lowers the market price; the second bank’s holding is worth less and its leverage rises, so it may have to sell too.',
  },
  {
    id: 'f13-bc-k6', type: 'mc', kind: 'conceptual',
    prompt: 'Which change would do most to stop a round of forced selling from leading to a larger one?',
    options: ['Buyers with cash who take the assets with little fall in price', 'A higher leverage limit reached in the years before the shock', 'More investors who hold the same assets and use the same leverage limit', 'Lenders who ask for faster repayment as prices fall'],
    answer: 0,
    feedback: { 1: 'Higher leverage beforehand means larger sales for the same shock.', 2: 'If they all sell at once, the price falls further.', 3: 'Faster repayment forces larger sales, sooner.' },
    solution: 'Each dollar sold leads to about (leverage − 1) × assets × price impact of further sales. Buyers with cash reduce the price impact, so each round shrinks. It is one reason why central banks lend in a crisis.',
  },
];
