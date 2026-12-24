// financial-regulation.ex.js — F13 · Financial regulation: widgets, practice and the knowledge check (answer keys live here).
// Coastline's figures come from case.js. Every num item's `check` recomputes its answer by hand. Banks other than Coastline
// are fictional and live only here. The capital explorer adds one assumption of its own, stated on the page: bonds lose 5%
// of their market value for each further point of yield.
import { COASTLINE as K, RULEBOOK as RB, RULES as RU, DERIVED as D } from './case.js?v=51';
import * as N from '../../../core/institutions.js?v=51';

const f0 = (x) => Math.round(x).toLocaleString('en-US');
const f1 = (x) => x.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const f2 = (x) => x.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const neg = (x, f) => `${x < 0 ? '−' : ''}${f(Math.abs(x))}`;
const pct = (x, d = 2) => `${neg(x * 100, (v) => v.toFixed(d))}%`;
const r2 = (x) => Math.round(x * 100) / 100;

const PER_POINT = 0.05;                                                              // of market value, per point of yield
const C = D.capital, B = D.bank, rwa = C.rwa.total;
const afsFair = K.assets.afs, htmFair = K.assets.htm - B.htmLoss;
/** Coastline's ratios after a loan loss ($ millions, before tax, beyond the allowance) and a further rise in yields (points). */
const shocked = (loss, points) => {
  const drop = PER_POINT * points, afs = afsFair * drop * (1 - K.taxRate);
  return N.capitalRatios({ equity: K.equity - loss * (1 - K.taxRate) - afs, unrealisedLoss: B.afsLossAfterTax + afs, goodwill: K.goodwill, rwa, assets: B.assets, htmLoss: B.htmLoss + htmFair * drop, taxRate: K.taxRate });
};
const S = RU.shifting;
const gamble = (equity, good) => N.riskShift({ ...S, equity, risky: [{ p: 0.5, value: good }, { p: 0.5, value: S.risky[1].value }] });

export const widgets = {
  'fr-capital': {
    type: 'formula', title: 'Two shocks, two ratios: Coastline’s CET1',
    intro: `Starts at 31 December 2030 (fictional): CET1 ${pct(C.cet1Ratio)} as reported, ${pct(C.markedRatio)} with every bond at market value. Loan losses are before tax and beyond the allowance. We assume that bonds lose 5% of their market value for each further point of yield, a round figure (bonds with longer to run lose more), and hold risk-weighted assets at $${f0(rwa)} million.`,
    inputs: [
      { id: 'loss', label: 'Loan losses ($ millions)', min: 0, max: 80, step: 2, value: 0, fmt: 'num' },
      { id: 'rise', label: 'Further rise in yields (points)', min: 0, max: 3, step: 0.25, value: 0, fmt: 'num' },
    ],
    compute: (v) => {
      const s = shocked(v.loss, v.rise), xs = [0, 0.5, 1, 1.5, 2, 2.5, 3];
      const where = (r) => (r >= RB.line - 1e-12 ? 'above the 7% line' : r >= RB.minimumCet1 - 1e-12 ? 'inside the buffer' : r >= 0 ? 'below the 4.5% minimum' : 'below zero: no capital left');
      const at = xs.map((x) => shocked(v.loss, x));
      return {
        headline: { label: 'CET1 ratio: reported, then marked to market', value: `${pct(s.cet1Ratio)} and ${pct(s.markedRatio)}` },
        rows: [
          ['Reported CET1', `${s.cet1 < 0 ? '−' : ''}$${f1(Math.abs(s.cet1))} million: ${where(s.cet1Ratio)}`],
          ['Marked CET1', `${s.marked < 0 ? '−' : ''}$${f1(Math.abs(s.marked))} million: ${where(s.markedRatio)}`],
          ['Gap between the two', `$${f1(s.cet1 - s.marked)} million`],
        ],
        note: v.rise > 0 ? 'The rise in yields has not moved the reported ratio: the rulebook adds back the loss on available-for-sale bonds, and held-to-maturity bonds stay at cost. Only the marked ratio falls.' : 'Loan losses reduce both ratios by the same amount, because a loss on a loan is recognised in the accounts. Now raise yields.',
        chart: { kind: 'line', x: { label: 'Further rise in yields (points)', values: xs },
          series: [{ name: 'Reported (%)', values: at.map((a) => r2(a.cet1Ratio * 100)) }, { name: 'Marked (%)', values: at.map((a) => r2(a.markedRatio * 100)) }, { name: '7% line', values: xs.map(() => 7) }],
          y: { label: 'CET1 ratio (%)', format: 'num' } },
      };
    },
  },
  'fr-gamble': {
    type: 'formula', title: 'When do owners gamble?',
    intro: `A bank with $${S.assets} of assets (fictional), funded by equity and insured deposits at 2%. The safe project is worth $${S.safe}; the risky one is worth $${S.risky[1].value} or the good outcome you choose, with equal chances.`,
    inputs: [
      { id: 'equity', label: 'Owners’ equity ($)', min: 1, max: 30, step: 1, value: S.equity[0], fmt: 'money' },
      { id: 'good', label: 'Good outcome of the risky project ($)', min: 104, max: 115, step: 1, value: S.risky[0].value, fmt: 'money' },
    ],
    compute: (v) => {
      const g = gamble(v.equity, v.good), xs = [1, 5, 10, 15, 20, 25, 30], at = xs.map((e) => gamble(e, v.good)), risky = g.ownersRisky > g.ownersSafe + 1e-9;
      return {
        headline: { label: 'Owners prefer', value: risky ? 'the risky project' : 'the safe project' },
        rows: [
          ['Owners’ average payoff, safe', `$${f2(g.ownersSafe)}`], ['Owners’ average payoff, risky', `$${f2(g.ownersRisky)}`],
          ['Insurance fund’s average loss, risky', `$${f2(g.fundLoss)}`],
          ['Average value of the risky project', `$${f2(g.riskyMean)} (safe: $${f2(S.safe)})`],
          ['Equity at which owners switch', g.threshold === null ? 'they never prefer the risky project' : `$${f2(g.threshold)}`],
        ],
        note: `The risky project is worth $${f2(S.safe - g.riskyMean)} less than the safe one on average, whoever owns it. ${risky ? 'Owners prefer it because the insurance fund carries part of the loss.' : 'With this much at stake, owners see that.'}`,
        chart: { kind: 'line', endLabels: false, x: { label: 'Owners’ equity ($)', values: xs }, series: [{ name: 'Safe', values: at.map((a) => r2(a.ownersSafe)) }, { name: 'Risky', values: at.map((a) => r2(a.ownersRisky)) }], y: { label: 'Owners’ average payoff ($)', format: 'num' } },
      };
    },
  },
};

const RULE = 'Use the course’s simple rulebook: cash and Treasuries 0%, agency securities 20%, mortgages 50%, other loans and other assets 100%.';

export const guided = [
  {
    id: 'f13-fr-g1', type: 'steps', kind: 'numerical',
    prompt: `A small savings bank (fictional) has the assets in the table. Its equity is $30 million, after an unrealised loss of $3 million (after tax) on available-for-sale bonds, and it has $1 million of goodwill, left out of the table. Its held-to-maturity bonds are worth $12 million less than cost, before tax. The tax rate is 25%. ${RULE}`,
    data: { table: { head: ['Asset', '$ millions'], align: ['l', 'r'], rows: [['Cash', '40'], ['Agency securities (at cost)', '50'], ['Mortgages', '200'], ['Business loans', '150'], ['Other assets, less goodwill', '20']] } },
    steps: [
      { id: 'f13-fr-g1a', type: 'num', kind: 'numerical', prompt: 'What are its risk-weighted assets ($ millions)?', answer: 280, check: () => 50 * 0.2 + 200 * 0.5 + 150 + 20, unit: '$ millions', places: 0, tol: 0.5, wrong: [{ value: 460, say: 'That is the unweighted total. Multiply each asset by its weight first.' }, { value: 260, say: 'Other assets carry a 100% weight: add their $20 million.' }], hints: ['Multiply each amount by its weight, then add: cash counts as zero.', '10 + 100 + 150 + 20.'] },
      { id: 'f13-fr-g1b', type: 'num', kind: 'numerical', prompt: 'What is its reported CET1 ratio (%, to two decimals)?', answer: 11.43, check: () => (30 + 3 - 1) / 280 * 100, unit: '%', places: 2, tol: 0.01, wrong: [{ value: 10.71, say: 'That is 30 ÷ 280. The rulebook adds back the available-for-sale loss and deducts goodwill.' }, { value: 6.96, say: 'That divides by the unweighted total of $460 million, as a leverage ratio does.' }], hints: ['CET1 = equity + the loss added back − goodwill.', '32 ÷ 280.'] },
      { id: 'f13-fr-g1c', type: 'num', kind: 'numerical', prompt: 'What is its CET1 ratio with every bond at market value (%, to two decimals)?', answer: 7.14, check: () => (30 - 1 - 12 * 0.75) / 280 * 100, unit: '%', places: 2, tol: 0.01, wrong: [{ value: 6.07, say: 'The $12 million is before tax. After tax at 25% it is $9 million.' }, { value: 8.21, say: 'You took off the held-to-maturity loss but kept the $3 million add-back. Marking everything removes both.' }], hints: ['Remove the add-back and take off the held-to-maturity loss after tax.', '(32 − 3 − 9) ÷ 280.'] },
      { id: 'f13-fr-g1d', type: 'mc', kind: 'conceptual', prompt: 'The rulebook’s line is 7%. What do the two ratios say together?', options: ['The bank has broken the rules, because its bonds have lost value', 'It meets the rule comfortably, but at market prices it has almost no room', 'The second ratio is wrong, because held-to-maturity bonds cannot lose value', 'The bank is short of cash'], answer: 1, feedback: { 0: 'The rule is applied to the reported ratio, which is well above 7%.', 2: 'Their market value has fallen. The accounts keep them at cost, which is a choice about reporting.', 3: 'Neither ratio measures cash. That is a question for liquidity rules.' }, hints: ['Compare each ratio with 7%, and ask which one the rule uses.'] },
    ],
    solution: 'RWA = 10 + 100 + 150 + 20 = $280 million. Reported CET1 = 30 + 3 − 1 = 32, or 11.43%. Marked: 32 − 3 − 12 × 0.75 = 20, or 7.14%. The bank meets the rule, and has only 0.14 points of room at market prices.',
  },
  {
    id: 'f13-fr-g2', type: 'classify', kind: 'conceptual',
    prompt: 'Match each rule to the market failure it is mainly aimed at, using the lesson’s four.',
    items: ['Extra capital for banks whose failure would damage many other firms', 'Insurance of small deposits up to a limit', 'A company selling shares to the public must publish audited accounts', 'A firm must eliminate sales contests that reward staff for pushing one product', 'Enough liquid assets to meet 30 days of withdrawals', 'A lender must state a loan’s full cost in a standard form'],
    categories: ['Externality', 'Runs', 'Hidden information', 'Conflicts of interest'],
    answer: [0, 1, 2, 3, 1, 2],
    feedback: { 0: 'The damage falls on others, who are not paid for it.', 1: 'An insured depositor has no reason to join a queue.', 2: 'The seller knows more than the buyers; accounts narrow the gap.', 3: 'The contest pays staff to put their own interest before the customer’s.', 4: 'It lets a bank meet withdrawals without dumping loans.', 5: 'The lender knows the cost better than the borrower does.' },
    hints: ['Ask who would be hurt without the rule, and why they could not protect themselves.', 'Two rules are about depositors leaving, and two are about one side knowing more.'],
    solution: 'Externality: extra capital for the most connected banks. Runs: deposit insurance and liquid assets. Hidden information: audited accounts and the statement of a loan’s cost. Conflict of interest: the ban on sales contests. Many rules serve more than one aim; these are the main ones.',
  },
  {
    id: 'f13-fr-g3', type: 'num', kind: 'numerical',
    prompt: 'A bank (fictional) has CET1 of $60 million, risk-weighted assets of $500 million and a tax rate of 25%. Holding risk-weighted assets constant, what pre-tax loan loss, beyond any allowance already set aside, would bring its CET1 ratio down to 7% ($ millions, to one decimal)?',
    answer: 33.3, check: () => (60 - 0.07 * 500) / (1 - 0.25), unit: '$ millions', places: 1, tol: 0.05,
    wrong: [{ value: 25, say: 'That is the after-tax room. A loan loss also saves tax, so the pre-tax loss can be larger: divide by 1 − 25%.' }, { value: 18.75, say: 'You multiplied by 1 − 25%. The bank bears only 75% of each dollar lost, so divide.' }, { value: 50, say: 'That measures the room above 4.5%, the minimum without the buffer.' }],
    hints: ['Find the capital above 7% of risk-weighted assets first.', '60 − 35 = 25 after tax. Each $1 of loss costs $0.75 after tax.'],
    solution: 'Room = 60 − 7% × 500 = $25 million after tax. Pre-tax loss = 25 ÷ 0.75 = $33.3 million.',
  },
  {
    id: 'f13-fr-g4', type: 'steps', kind: 'applied',
    prompt: 'A failed bank’s assets (fictional) fetch $300 million. It owes $20 million to secured lenders, $240 million to insured depositors and $110 million to uninsured depositors. Insured and uninsured deposits rank equally, and the insurance fund pays the insured in full and takes their place.',
    steps: [
      { id: 'f13-fr-g4a', type: 'num', kind: 'numerical', prompt: 'How many cents on the dollar do depositors’ claims receive?', answer: 80, check: () => (300 - 20) / (240 + 110) * 100, unit: 'cents', places: 1, tol: 0.05, wrong: [{ value: 85.7, say: 'Secured lenders are paid first: take their $20 million off the $300 million.' }], hints: ['Pay secured lenders first, then divide what is left by all deposits.'] },
      { id: 'f13-fr-g4b', type: 'num', kind: 'numerical', prompt: 'How much do uninsured depositors lose in all ($ millions)?', answer: 22, check: () => 110 * (1 - 280 / 350), unit: '$ millions', places: 1, tol: 0.05, wrong: [{ value: 70, say: 'That is the whole shortfall. The insurance fund bears its share of it.' }, { value: 88, say: 'That is what they receive. The question asks for the loss.' }], hints: ['They lose the cents they do not receive, on $110 million.'] },
      { id: 'f13-fr-g4c', type: 'num', kind: 'numerical', prompt: 'How much does the insurance fund lose ($ millions)?', answer: 48, check: () => 240 - 240 * 280 / 350, unit: '$ millions', places: 1, tol: 0.05, wrong: [{ value: 240, say: 'That is what the fund pays out. It then receives the insured depositors’ share of the assets.' }], hints: ['It pays $240 million and recovers the same cents on the dollar.'] },
    ],
    solution: '(300 − 20) ÷ 350 = 80 cents. Uninsured depositors lose 20% of 110 = $22 million; the fund loses 20% of 240 = $48 million. Together that is the $70 million shortfall.',
  },
];

export const independent = [
  {
    id: 'f13-fr-i1', type: 'num', kind: 'numerical',
    prompt: 'A bank (fictional) has $90 million of reserves and Treasuries and $40 million of agency bonds, which count at 85%. Its assumed 30-day outflows are 3% of $500 million of stable insured deposits, 10% of $200 million of other retail deposits and 40% of $150 million of uninsured business deposits. Inflows are $10 million. What is its liquidity coverage ratio (%, to the nearest whole number)?',
    answer: 146, check: () => (90 + 40 * 0.85) / (500 * 0.03 + 200 * 0.1 + 150 * 0.4 - 10) * 100, unit: '%', places: 0, tol: 0.6,
    wrong: [{ value: 131, say: 'Subtract the $10 million of inflows from the outflows.' }, { value: 153, say: 'The agency bonds count at 85% of their value, not in full.' }],
    solution: 'Liquid assets: 90 + 34 = $124 million (the agency bonds are 27% of the total, below the 40% limit). Outflows: 15 + 20 + 60 = 95, less 10 = $85 million. 124 ÷ 85 = 146%.',
  },
  {
    id: 'f13-fr-i2', type: 'multi', kind: 'conceptual',
    prompt: 'A bank replaces some of its deposits with new equity. Its assets do not change. Which statements follow? Select all that apply.',
    options: ['It can absorb a larger loss before its remaining depositors or the insurance fund lose anything', 'Its owners have more to lose from a bet that goes wrong', 'It holds more cash in its vault', 'Its depositors can no longer run', 'The same profit before interest is a smaller percentage gain on owners’ money in a good year'],
    answer: [0, 1, 4],
    feedback: { 2: 'Its assets did not change, so its cash did not either. Capital is a source of funds.', 3: 'Uninsured depositors can still leave. More capital gives them less reason to, but does not make the bank’s assets easier to sell.' },
    solution: 'More equity absorbs more loss, gives owners more to lose, and spreads a good year’s profit over a larger stake, which is why owners may resist it. It adds no cash and does not rule out a run.',
  },
  {
    id: 'f13-fr-i3', type: 'num', kind: 'numerical',
    prompt: 'A bank (fictional) wants total capital of 10.5% of risk-weighted assets. It can lend $30 million as mortgages (weight 50%) or as business loans (weight 100%). How much more capital do the business loans tie up ($ millions, to three decimals)?',
    answer: 1.575, check: () => 30 * 0.105 - 30 * 0.5 * 0.105, unit: '$ millions', places: 3, tol: 0.002,
    wrong: [{ value: 3.15, say: 'That is the capital for the business loans. Subtract what the mortgages would need.' }, { value: 15, say: 'That is the difference in risk-weighted assets. Capital is 10.5% of it.' }],
    solution: 'Business loans: 30 × 100% × 10.5% = $3.150 million. Mortgages: 30 × 50% × 10.5% = $1.575 million. The difference is $1.575 million.',
  },
  {
    id: 'f13-fr-i4', type: 'mc', kind: 'applied',
    prompt: 'A bank (fictional) has $1,000 million of assets, mostly government bonds, with risk-weighted assets of $150 million and tier 1 capital, all of it CET1, of $25 million. It must meet a CET1 ratio of 7% and a leverage ratio of 3%, measured on total assets. Which requirement does it fail?',
    options: ['The CET1 ratio, because $25 million is small beside $1,000 million', 'The leverage ratio only', 'Both, because the two ratios use the same capital', 'Neither: at 16.7% of risk-weighted assets it is far above every requirement that applies to it'],
    answer: 1,
    feedback: { 0: 'The CET1 ratio divides by risk-weighted assets: 25 ÷ 150 = 16.7%.', 2: 'The capital is the same but the bases differ: $150 million and $1,000 million.', 3: 'The leverage ratio ignores weights: 25 ÷ 1,000 = 2.5%, below 3%.' },
    solution: 'CET1: 25 ÷ 150 = 16.7%, met. Leverage: 25 ÷ 1,000 = 2.5%, below 3%. This is what the backstop is for: low weights can let a bank grow very large on little equity.',
  },
  {
    id: 'f13-fr-i5', type: 'steps', kind: 'applied',
    prompt: 'A bank (fictional) has $100 of assets, $4 of equity and $96 of insured deposits costing 3%. A safe project will be worth $104; a risky one $115 or $85 with equal chances. Owners cannot lose more than their stake, and the insurance fund covers any shortfall.',
    steps: [
      { id: 'f13-fr-i5a', type: 'num', kind: 'numerical', prompt: 'What is the owners’ payoff from the safe project ($, to the cent)?', answer: 5.12, check: () => 104 - 96 * 1.03, unit: '$', places: 2, tol: 0.005, wrong: [{ value: 8, say: 'Depositors are owed interest too: 96 × 1.03.' }] },
      { id: 'f13-fr-i5b', type: 'num', kind: 'numerical', prompt: 'What is the owners’ average payoff from the risky project ($, to the cent)?', answer: 8.06, check: () => 0.5 * (115 - 96 * 1.03) + 0.5 * 0, unit: '$', places: 2, tol: 0.005, wrong: [{ value: 1.12, say: 'That lets owners lose more than their stake in the bad outcome. They get zero, not a negative amount.' }] },
      { id: 'f13-fr-i5c', type: 'num', kind: 'numerical', prompt: 'What does the insurance fund lose on average if owners choose the risky project ($, to the cent)?', answer: 6.94, check: () => 0.5 * (96 * 1.03 - 85), unit: '$', places: 2, tol: 0.005, wrong: [{ value: 13.88, say: 'That is the loss in the bad outcome, which happens half the time.' }] },
    ],
    solution: 'Depositors are owed 96 × 1.03 = $98.88. Safe: 104 − 98.88 = $5.12. Risky: half of 115 − 98.88 = $8.06. The fund loses half of 98.88 − 85 = $6.94. Owners prefer the risky project although it is worth $100 on average against $104: they gain $2.94, the fund loses $6.94, and the difference of $4 is the value destroyed.',
  },
  {
    id: 'f13-fr-i6', type: 'short', kind: 'applied',
    prompt: 'A city councillor asks you: “Should banks have to hold more capital?” Write a balanced brief of two short paragraphs (about 150 words): the strongest case for higher requirements, then the strongest case against. Do not say which you favour. End with one fact that would help to settle the question.',
    rubric: ['Says what capital is (owners’ funding that absorbs losses), not “cash set aside”', 'For: harm falls on others, and owners with little at stake take worse risks', 'Against: dearer credit, or lending that moves outside the rules, or capital not being what failed in 2023', 'Any real figure has its source and date, and its limits', 'Each side is stated as its supporters would put it, with no hint of your own view', 'Names evidence that could change minds, such as how much lending moved after the last rise'],
    model: 'Capital is owners’ money funding a bank’s loans; it takes the first loss. The case for more: when a bank fails, other banks, borrowers and workers are hurt and its owners do not pay for that, so owners left alone choose too little. Owners with little at stake also gain from risky bets whose losses fall on the insurance fund. A 2010 study by Kashyap, Stein and Hanson put the cost of ten points more capital at only 25 to 45 basis points on loan rates.<br><br>The case against: equity costs more than deposits, and borrowers pay part of the difference. If rules ask for more than the risk deserves, lending moves to firms that supervisors do not see. The largest US banks’ common equity has risen from 5–6% of risk-weighted assets in early 2009 to nearly 12.5%, by the Federal Reserve’s figures of December 2026, and the runs of 2023 were about liquidity and bond losses. It would help to know how much lending left banks after past increases, and whether it became riskier.',
  },
];

export const check = [
  {
    id: 'f13-fr-k1', type: 'mc', kind: 'conceptual',
    prompt: 'A news report says a bank “must set aside $50 million more in capital”. What does the requirement mean?',
    options: ['The bank must lock $50 million of cash away in a reserve where it cannot lend it', 'It must pay $50 million more to the deposit insurance fund this year', 'Owners, not lenders, must fund $50 million more of its assets', 'It must sell $50 million of loans'],
    answer: 2,
    feedback: { 0: 'Capital is on the funding side. Rules on holding liquid assets are liquidity rules.', 1: 'Insurance premiums are a separate cost.', 3: 'Selling loans is one way to raise a ratio, but not what the requirement says.' },
    solution: 'Capital is a source of funds. The bank can raise it by keeping profits or issuing shares, and can lend the money.',
  },
  {
    id: 'f13-fr-k2', type: 'num', kind: 'numerical',
    prompt: `A bank (fictional) has $60 million of cash, $100 million of agency securities, $300 million of mortgages, $240 million of business loans and $20 million of other assets. ${RULE} It has no commitments. What are its risk-weighted assets ($ millions)?`,
    answer: 430, check: () => 100 * 0.2 + 300 * 0.5 + 240 + 20, unit: '$ millions', places: 0, tol: 0.5,
    wrong: [{ value: 720, say: 'That is the unweighted total.' }, { value: 490, say: 'Cash has a weight of 0%.' }],
    solution: '0 + 20 + 150 + 240 + 20 = $430 million.',
  },
  {
    id: 'f13-fr-k3', type: 'num', kind: 'numerical',
    prompt: 'A bank (fictional) reports CET1 of $80 million, which includes an add-back of $6 million (after tax) for losses on available-for-sale bonds. Its held-to-maturity bonds are worth $20 million less than cost, before tax. Risk-weighted assets are $700 million and the tax rate is 25%. What is its CET1 ratio with every bond at market value (%, to two decimals)?',
    answer: 8.43, check: () => (80 - 6 - 20 * 0.75) / 700 * 100, unit: '%', places: 2, tol: 0.01,
    wrong: [{ value: 7.71, say: 'The $20 million is before tax: take off $15 million.' }, { value: 9.29, say: 'Remove the $6 million add-back as well.' }, { value: 11.43, say: 'That is the reported ratio.' }],
    solution: '80 − 6 − 15 = $59 million. 59 ÷ 700 = 8.43%.',
  },
  {
    id: 'f13-fr-k4', type: 'mc', kind: 'applied',
    prompt: 'Under the course’s rulebook (a 4.5% minimum and a 2.5% buffer), a bank’s CET1 ratio falls from 9% to 6.2% after loan losses. What follows?',
    options: ['It has broken the minimum, so the regulator must close it and sell its assets', 'Nothing changes, because the rule that matters is the minimum, and 6.2% is above it', 'It may keep operating, with limits on payouts until the buffer is rebuilt', 'Its insured depositors lose part of their money'],
    answer: 2,
    feedback: { 0: 'The minimum is 4.5%. The bank is inside its buffer.', 1: 'It is above the minimum but below 7%, and the buffer has consequences of its own.', 3: 'The bank is still solvent, and insured deposits are protected in any case.' },
    solution: '6.2% lies between 4.5% and 7%, so the bank is using its buffer. That is allowed; payouts are limited until it recovers.',
  },
  {
    id: 'f13-fr-k5', type: 'num', kind: 'applied',
    prompt: 'A failed bank’s assets (fictional) fetch $450 million. Secured lenders are owed $50 million, insured depositors $350 million and uninsured depositors $150 million, with all deposits ranking equally. A café has $400,000 on deposit, of which $250,000 is insured. How much does the café lose ($)?',
    answer: 30_000, check: () => (400_000 - 250_000) * (1 - (450 - 50) / (350 + 150)), unit: '$', places: 0, tol: 1,
    wrong: [{ value: 80_000, say: 'Only the uninsured $150,000 shares in the loss.' }, { value: 150_000, say: 'Uninsured depositors receive their share of the assets: 80 cents on the dollar.' }, { value: 15_000, say: 'Pay the secured lenders’ $50 million first.' }],
    solution: 'Deposits get (450 − 50) ÷ 500 = 80 cents on the dollar. The café’s uninsured $150,000 loses 20%: $30,000.',
  },
  {
    id: 'f13-fr-k6', type: 'mc', kind: 'conceptual',
    prompt: 'A new rule raises the capital that banks need against loans to small firms. Banks sell most of these loans to investment funds that the rule does not cover, and go on finding the borrowers for a fee. What is this an example of?',
    options: ['Regulatory arbitrage', 'A bail-in', 'Moral hazard created by deposit insurance', 'A breach of the capital rule'],
    answer: 0,
    feedback: { 1: 'A bail-in turns a failing bank’s debt into capital. No bank is failing here.', 2: 'Insured depositors play no part in the move. The rule’s reach explains it.', 3: 'Nothing here breaks the rule: the loans have moved to where it does not apply.' },
    solution: 'The business has moved to where the rule does not reach. Whether that makes the system safer or not depends on who now bears the losses and who is watching.',
  },
];
