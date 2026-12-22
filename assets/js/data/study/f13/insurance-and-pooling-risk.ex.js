// insurance-and-pooling-risk.ex.js — F13 · Insurance and pooling risk: widgets, practice and the knowledge check.
// Figures from case.js (BREAKWATER, CLAIM, DATA_NOTES and DERIVED.insurance) and data.js (CLAIM_POOLS, simulated), computed with
// core/institutions.js. Every num item's `check` recomputes its answer by hand. Tern Street Bakery, Fell Insurance and the other
// names are fictional and used only here. Every claim item states the order of the calculation, because it is a policy term.
import { BREAKWATER as BW, DATA_NOTES, DERIVED as D } from './case.js?v=52';
import { CLAIM_POOLS as CP } from './data.js?v=52';
import * as N from '../../../core/institutions.js?v=52';

const f0 = (x) => Math.round(x).toLocaleString('en-US');
const PO = BW.policy, I = D.insurance;
const poolOf = (n, rho) => N.poolStats({ p: PO.chance, severity: PO.severity, n, rho }).sdMean;

// CLAIM_POOLS (tools/study/f13-data.py): loss sizes with sd half their mean; one year in ten has a 9% chance of a loss, the
// others 7% ÷ 3, so 3% on average. What the standard deviation per policy tends to over many years, 2,500 policies:
const CV = 0.5, YEARS = [[0.1, 0.09], [0.9, 0.07 / 3]], inPool = 2_500;
const longRun = {
  unrelated: N.poolStats({ p: PO.chance, severity: PO.severity, n: inPool, severityCv: CV }).sdMean,
  shared: Math.sqrt(YEARS.reduce((s, [w, p]) => s + w * (N.poolStats({ p, severity: PO.severity, n: inPool, severityCv: CV }).sdMean ** 2 + ((p - PO.chance) * PO.severity) ** 2), 0)),
};

export const widgets = {
  'ip-years': {
    type: 'chart', kind: 'line', endLabels: false, title: `Average claim cost per policy in ${CP.years} simulated years, 2,500 policies`,
    x: { label: 'Year', values: Array.from({ length: CP.years }, (_, i) => i + 1) },
    series: [{ name: 'Unrelated losses', values: CP.independent[2500] }, { name: 'Shared storm years', values: CP.shared[2500] }],
    y: { label: 'Average claim cost per policy ($)', format: 'num' },
    note: `${DATA_NOTES.pools} The standard deviation over these years is $${f0(N.sd(CP.independent[2500]))} for unrelated losses and $${f0(N.sd(CP.shared[2500]))} with shared storm years. The lesson’s table shows $${f0(poolOf(inPool, 0))} and $${f0(poolOf(inPool, BW.correlation))} for the same number of policies because it assumes something simpler: every loss is the same size, and policies are linked by a fixed correlation of ${BW.correlation}. Here losses vary in size, and the chance of one is ${YEARS[0][1] * 100}% in a storm year and about ${(YEARS[1][1] * 100).toFixed(1)}% in others. Over very many years that would give about $${f0(longRun.unrelated)} and $${f0(longRun.shared)}; the rest of the difference is the luck of ${CP.years} years.`,
  },
  'ip-pool': {
    type: 'formula', title: 'Pool size, shared causes and uncertainty per policy',
    intro: `Each policy has a ${PO.chance * 100}% chance of a $${f0(PO.severity)} loss, an average of $${f0(I.one.expected)} a year (fictional).`,
    inputs: [
      { id: 'n', label: 'Number of policies', min: 25, max: 10_000, step: 25, value: 100, fmt: 'int' },
      { id: 'rho', label: 'Correlation between policies', min: 0, max: 0.05, step: 0.005, value: 0, fmt: 'num' },
    ],
    compute: (v) => {
      const s = poolOf(v.n, v.rho), ns = [25, 100, 400, 1_000, 2_500, 10_000];
      return {
        headline: { label: 'Standard deviation per policy', value: `$${f0(s)}` },
        rows: [
          ['Average claim cost per policy', `$${f0(I.one.expected)}`],
          ['Standard deviation as a share of the average', `${f0((s / I.one.expected) * 100)}%`],
          ['Capital per policy for a 1-in-200 year', `$${f0(N.poolCapital({ sdMean: s, tail: BW.tail }))}`],
          ['Standard deviation in an endless pool', `$${f0(I.one.sdOne * Math.sqrt(v.rho))}`],
        ],
        note: v.rho === 0 ? 'Unrelated losses: four times as many policies halves the uncertainty per policy.' : 'A shared cause puts a floor under the uncertainty. More policies can’t remove it.',
        chart: { kind: 'bar', x: { label: 'Policies', values: ns.map(f0) }, series: [{ name: 'Your correlation', values: ns.map((n) => Math.round(poolOf(n, v.rho))) }, { name: 'Unrelated', values: ns.map((n) => Math.round(poolOf(n, 0))) }], y: { label: 'Standard deviation per policy ($)', format: 'num' } },
      };
    },
  },
};

export const guided = [
  { id: 'f13-ip-g1', type: 'num', kind: 'numerical',
    prompt: 'A bicycle shop (fictional) has a 2% chance a year of a burglary that costs $14,000 on average. An insurer’s expenses take 25% of premiums and its margin 5%. What premium covers all three, in dollars?',
    answer: 400, check: () => (0.02 * 14000) / (1 - 0.25 - 0.05), tol: 0.5, unit: '$', places: 0,
    wrong: [{ value: 280, say: 'That covers the claims only. Divide by the share of the premium that is left for claims.' }, { value: 364, say: 'You added 30% of the claims. The percentages are shares of the premium, so divide by 0.70.' }],
    hints: ['First find the average cost of claims: 2% × 14,000.', 'Claims get 70% of the premium.'],
    solution: '0.02 × 14,000 = $280. 280 ÷ 0.70 = $400.' },
  { id: 'f13-ip-g2', type: 'classify', kind: 'conceptual',
    prompt: 'Is each of these adverse selection, moral hazard or fraud?',
    items: ['People who know they have a family illness buy the most generous health plan', 'A driver parks on the street instead of in the garage after buying theft cover', 'A shop owner claims for stock that never existed', 'Firms in a flood-prone street rush to buy flood cover, and firms uphill don’t'],
    categories: ['Adverse selection', 'Moral hazard', 'Fraud'], answer: [0, 1, 2, 0],
    feedback: { 0: 'What matters is what they knew before buying.', 1: 'The behaviour changed because somebody else now bears the loss.', 2: 'This is a lie on a claim.', 3: 'The buyers are the ones who know they are riskier.' },
    hints: ['Does the problem arise from who buys, or from what they do afterwards?', 'A change in care isn’t a lie.'],
    solution: 'The first and last are about who buys. The second is about behaviour once insured. The third is a crime.' },
  { id: 'f13-ip-g3', type: 'steps', kind: 'applied',
    prompt: 'Tern Street Bakery (fictional) has a fire that does $24,000 of damage. Replacing its contents would cost $100,000. It is insured for $60,000 under an 80% clause with a $1,000 deductible. Its policy, like Breakwater’s, multiplies the loss by insurance carried ÷ insurance required (at most 1) and <b>then</b> subtracts the deductible.',
    steps: [
      { id: 'f13-ip-g3a', type: 'num', kind: 'numerical', prompt: 'How much insurance did the policy require, in dollars?', answer: 80000, check: () => 0.8 * 100000, tol: 0.5, unit: '$', places: 0,
        wrong: [{ value: 48000, say: 'Take 80% of what the property is worth, not of the sum insured.' }], hints: ['The clause applies to the value of the property.'], solution: '80% × 100,000 = $80,000.' },
      { id: 'f13-ip-g3b', type: 'num', kind: 'numerical', prompt: 'What does the insurer pay, in dollars?', answer: 17000, check: () => 24000 * (60000 / 80000) - 1000, tol: 0.5, unit: '$', places: 0,
        wrong: [{ value: 17250, say: 'You subtracted the deductible first. This policy scales the loss first.' }, { value: 23000, say: 'That ignores the under-insurance.' }, { value: 18200, say: 'You paid 80% of the loss. The clause sets how much insurance is required.' }],
        hints: ['Carried ÷ required is 60,000 ÷ 80,000.', 'Scale the loss, then subtract the deductible.'], solution: '24,000 × 0.75 = $18,000. Less $1,000 is $17,000.' },
      { id: 'f13-ip-g3c', type: 'num', kind: 'numerical', prompt: 'How much more would it have received if it had been insured for $80,000, in dollars?', answer: 6000, check: () => (24000 - 1000) - (24000 * 0.75 - 1000), tol: 0.5, unit: '$', places: 0,
        wrong: [{ value: 23000, say: 'That is the whole payment if properly insured. Subtract what it actually received.' }], hints: ['With enough insurance the ratio is 1.'], solution: '24,000 − 1,000 = $23,000, which is $6,000 more than $17,000.' },
    ],
    hints: ['Find the insurance required first.', 'Then scale the loss, then subtract the deductible.'],
    solution: 'Required $80,000; carried ÷ required 0.75; payment $17,000, which is $6,000 less than a properly insured bakery would have received.' },
  { id: 'f13-ip-g4', type: 'num', kind: 'numerical',
    prompt: 'Fell Insurance (fictional) earned premiums of $80 million, paid claims of $58 million and had expenses of $26 million. What was its combined ratio, in percent?',
    answer: 105, check: () => ((58 + 26) / 80) * 100, tol: 0.05, unit: '%', places: 1,
    wrong: [{ value: 72.5, say: 'That is the claims ratio. Add expenses.' }, { value: 95.2, say: 'You divided premiums by costs. It is the other way round.' }],
    hints: ['Add claims and expenses.', 'Divide by premiums.'],
    solution: '(58 + 26) ÷ 80 = 105.0%. Its insurance business lost $4 million before investment income.' },
];

export const independent = [
  { id: 'f13-ip-i1', type: 'num', kind: 'numerical',
    prompt: 'For one policy, the standard deviation of the yearly claim cost is $6,000. An insurer has 3,600 such policies and their losses are unrelated. What is the standard deviation of the average claim cost per policy, in dollars?',
    answer: 100, check: () => 6000 / Math.sqrt(3600), tol: 0.5, unit: '$', places: 0,
    wrong: [{ value: 1.67, say: 'Divide by the square root of the number of policies, not by the number.' }, { value: 360000, say: 'That is the standard deviation of the total. You need the average per policy.' }],
    solution: '6,000 ÷ √3,600 = 6,000 ÷ 60 = $100.' },
  { id: 'f13-ip-i2', type: 'num', kind: 'numerical',
    prompt: 'For one policy the standard deviation is $6,000, and the correlation between any two policies is 0.04. As the pool grows very large, what level does the standard deviation per policy approach, in dollars?',
    answer: 1200, check: () => 6000 * Math.sqrt(0.04), tol: 0.5, unit: '$', places: 0,
    wrong: [{ value: 0, say: 'That would be right if the losses were unrelated.' }, { value: 240, say: 'Multiply by the square root of the correlation.' }],
    solution: '6,000 × √0.04 = 6,000 × 0.2 = $1,200. More policies can’t reduce it further.' },
  { id: 'f13-ip-i3', type: 'num', kind: 'applied',
    prompt: 'Kit Halloran’s health plan (fictional) has a $500 deductible and 20% coinsurance after it. Kit has met none of the deductible this year and receives a bill of $3,000 that the plan covers. How much does Kit pay, in dollars?',
    answer: 1000, check: () => 500 + 0.2 * (3000 - 500), tol: 0.5, unit: '$', places: 0,
    wrong: [{ value: 600, say: 'You took 20% of the whole bill and left out the deductible.' }, { value: 1100, say: 'The 20% applies only to the part of the bill above the deductible.' }, { value: 2500, say: 'You swapped the shares. In health insurance, coinsurance is the patient’s share.' }],
    solution: 'Kit pays the first $500, then 20% of the other $2,500, which is $500. The total is $1,000.' },
  { id: 'f13-ip-i4', type: 'mc', kind: 'applied',
    prompt: 'An insurer finds that customers who buy its bicycle policy have twice as many thefts as cyclists in general, and always had, even before buying. Which change deals most directly with the cause?',
    options: ['Advertise the policy more widely in the same places', 'Remind customers to lock their bicycles', 'Prosecute customers who claim', 'Set the price by district and past thefts'],
    answer: 3,
    feedback: { 0: 'That brings in more of the same customers.', 1: 'This would help if behaviour had changed after buying. It hadn’t.', 2: 'Nothing suggests that the claims are false.' },
    solution: 'The difference existed before they bought, so this is adverse selection. Prices based on information about the risk deal with it.' },
  { id: 'f13-ip-i5', type: 'num', kind: 'numerical',
    prompt: 'A smoke-alarm service costs $90 a year and cuts the chance of a $40,000 fire from 2% to 1%. The owner’s policy has a deductible, and the owner bears nothing else. What is the smallest deductible at which the service pays for itself for the owner, in dollars? Assume the insurer gives no discount.',
    answer: 9000, check: () => 90 / (0.02 - 0.01), tol: 0.5, unit: '$', places: 0,
    wrong: [{ value: 4500, say: 'You divided by 2%. The service removes only 1 percentage point of risk.' }, { value: 400, say: 'That is the average saving to everyone together. The owner saves 1% of the deductible.' }],
    solution: 'The owner saves 1% × deductible, which must be at least $90: 90 ÷ 0.01 = $9,000. The service saves $400 a year on average, so a discount from the insurer would make more sense than so high a deductible.' },
  { id: 'f13-ip-i6', type: 'short', kind: 'applied',
    prompt: 'Tern Street Bakery (fictional) can choose a $1,000 deductible for $1,900 a year or a $5,000 deductible for $1,500 a year. It has $12,000 in cash and a 3% chance a year of a fire that costs more than $5,000 (ignore smaller ones). In about 100 words, recommend one and say what would change your mind.',
    rubric: ['Compares the $400 saved each year with the extra $4,000 borne after a fire', 'Works out the average extra cost: 3% × $4,000 = $120', 'Considers whether the bakery could pay $5,000 from its cash', 'Names something that would change the recommendation'],
    model: 'I would choose the $5,000 deductible. It saves $400 every year for certain. In exchange, the bakery bears an extra $4,000 if there is a fire, which on average costs 3% × $4,000 = $120 a year. It has $12,000 in cash, so it could pay $5,000 and keep trading, although a second problem in the same month would be uncomfortable. I would put the $400 aside each year. I would change my mind if the cash were already needed for wages or a loan payment, if cash usually falls below about $6,000 in quiet months, or if the chance of a fire were much higher than 3%.',
    solution: 'The higher deductible is the better value here if the bakery can really pay it. A well-argued choice of the lower one, based on thin cash, also earns the marks.' },
];

export const check = [
  { id: 'f13-ip-k1', type: 'mc', kind: 'conceptual',
    prompt: 'An insurer grows from 1,000 to 100,000 similar policies with unrelated losses. What happens?',
    options: ['Average claim cost per policy falls sharply', 'Average claim cost per policy becomes more predictable', 'The chance that any one customer has a loss falls', 'The total of all claims becomes certain, so the insurer no longer needs any capital'],
    answer: 1,
    feedback: { 0: 'The expected cost per policy stays the same.', 2: 'Pooling changes nothing about a customer’s own risk.', 3: 'The total is still uncertain, and in dollars it is more uncertain than before.' },
    solution: 'The law of large numbers is about how close the average is to the expected value. It does not reduce the expected value.' },
  { id: 'f13-ip-k2', type: 'num', kind: 'numerical',
    prompt: 'A workshop (fictional) worth $50,000 to replace is insured for $20,000 under an 80% clause with a $500 deductible. A loss of $12,000 occurs. The policy multiplies the loss by insurance carried ÷ insurance required, then subtracts the deductible. What does it pay, in dollars?',
    answer: 5500, check: () => 12000 * (20000 / (0.8 * 50000)) - 500, tol: 0.5, unit: '$', places: 0,
    wrong: [{ value: 5750, say: 'You subtracted the deductible first. This policy subtracts it last.' }, { value: 4300, say: 'You divided by the full value. The requirement is 80% of it.' }, { value: 11500, say: 'That ignores the under-insurance.' }],
    solution: 'Required: $40,000. Ratio: 20,000 ÷ 40,000 = 0.5. Payment: 12,000 × 0.5 − 500 = $5,500.' },
  { id: 'f13-ip-k3', type: 'mc', kind: 'applied',
    prompt: 'A coastal insurer had combined ratios of 88%, 90% and 135% in the last three years. The 135% was a hurricane year. Which conclusion is best supported?',
    options: ['It was insolvent in the third year', 'Its two good years prove that its prices were high enough', 'It needs enough capital or reinsurance for years like the third', 'It should sell many more policies on the same coast to spread the risk'],
    answer: 2,
    feedback: { 0: 'A ratio above 100% is a loss on insurance for the year. Solvency also depends on capital and investment income.', 1: 'Two calm years say little about a risk that strikes rarely.', 3: 'Those policies would be hit by the same storm.' },
    solution: 'Losses that share a cause don’t average out within one region. They have to be carried by capital or passed on.' },
  { id: 'f13-ip-k4', type: 'num', kind: 'numerical',
    prompt: 'A town has 80% low-risk drivers, who cost $300 a year in claims, and 20% high-risk ones, who cost $1,100. An insurer can’t tell them apart and charges the average cost. What price does it charge, in dollars?',
    answer: 460, check: () => 0.8 * 300 + 0.2 * 1100, tol: 0.5, unit: '$', places: 0,
    wrong: [{ value: 700, say: 'That is the simple average of the two costs. Weight them by the share of drivers.' }, { value: 940, say: 'You swapped the shares.' }],
    solution: '0.8 × 300 + 0.2 × 1,100 = $460. If low-risk drivers will pay at most $450, they leave, and the price rises to $1,100.' },
  { id: 'f13-ip-k5', type: 'fill', kind: 'conceptual',
    prompt: 'Complete the sentences.',
    text: 'In health insurance, 20% coinsurance means that the [[0]] pays 20% of the bill above the deductible. In property insurance, an 80% coinsurance clause means that the owner should insure at least 80% of the [[1]]. An insurer that passes on part of its own risk buys [[2]].',
    blanks: [{ options: ['insurer', 'patient', 'hospital'], answer: 1 }, { options: ['last claim', 'premium', 'property’s value'], answer: 2 }, { options: ['reinsurance', 'a deductible', 'a claims ratio'], answer: 0 }],
    solution: 'The same word has two meanings, so always check which kind of policy you are reading.' },
];
