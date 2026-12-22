// banks-and-bank-runs.ex.js — F13 · Banks and bank runs: widgets, practice and the knowledge check.
// Figures from case.js (COASTLINE, EPISODE, RUN, DEPOSIT_INSURANCE and DERIVED), computed with core/institutions.js. Every num
// item's `check` recomputes its answer by hand. Fulmar Bank and the named depositors are fictional and used only here.
import { COASTLINE as K, EPISODE as E, RUN, DEPOSIT_INSURANCE as DI, DERIVED as D, runOutcome } from './case.js?v=52';
import * as N from '../../../core/institutions.js?v=52';

const f0 = (x) => Math.round(x).toLocaleString('en-US');
const f1 = (x) => x.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const m1 = (x) => `${x < -0.05 ? '−' : ''}$${f1(Math.abs(x))} million`;
const pc = (x, d = 1) => `${(x * 100).toFixed(d)}%`;
const r1 = (x) => Math.round(x * 10) / 10;

const R = D.run, EP = D.episode;
const weekOf = (loan, scale) => N.runPath({ reserves: K.assets.cash, flows: E.flows.map((x) => (x > 0 ? x * scale : x)), borrow: { [E.loan.dayIndex]: loan } });

export const widgets = {
  'bk-run': {
    type: 'formula', title: 'Run explorer: what is left of Coastline’s equity?',
    intro: `A fictional what-if in $ millions: no lender of last resort, no tax, every bond counted at today’s price. Coastline pays from reserves and bonds ($${R.liquid} million) first, then sells loans.`,
    inputs: [
      { id: 'out', label: 'Withdrawals ($ millions)', min: 0, max: 600, step: 1, value: RUN.withdrawals.all, fmt: 'int' },
      { id: 'd', label: 'Discount on loans sold in a hurry', min: 0, max: 60, step: 1, value: 50, fmt: 'pct' },
    ],
    compute: (v) => {
      const d = v.d / 100, o = runOutcome(v.out, d), xs = [0, 100, 200, 300, 350, 400, 450, 500, 550, 600];
      const need = Math.max(0, v.out - R.liquid);
      return {
        headline: { label: 'Equity left, bonds at today’s price', value: m1(o.markedEquity) },
        rows: [
          ['Paid from reserves and bonds', m1(Math.min(v.out, R.liquid))],
          ['Raised by selling loans', m1(need)],
          ['Loans sold (book value)', m1(o.loansSold)],
          ['Lost on the loans sold', m1(o.loanLoss)],
          ['Discount that would leave nothing', need > 0 ? pc(R.markedEquity / (R.markedEquity + need)) : 'No loans sold'],
        ],
        note: o.markedEquity < -0.05 ? 'Coastline now owes more than it owns. Its borrowers have done nothing different.' : need > 0 ? 'Still solvent, but every loan sold in a hurry has cost its owners money.' : 'No loan has been sold, so the discount makes no difference yet.',
        chart: { kind: 'line', endLabels: false, x: { label: 'Withdrawals ($ millions)', values: xs },
          series: [{ name: 'Equity left at your discount', values: xs.map((x) => r1(runOutcome(x, d).markedEquity)) },
            { name: 'Equity left at 25% off', values: xs.map((x) => r1(runOutcome(x, 0.25).markedEquity)) }],
          y: { label: 'Equity left ($ millions)', format: 'num' } },
      };
    },
  },
  'bk-week': {
    type: 'formula', title: 'Coastline’s week in March 2031',
    intro: `Reserves start at $${K.assets.cash} million. The size setting multiplies the four days of net withdrawals; Friday’s $${-E.flows[4]} million inflow stays the same. Fictional.`,
    inputs: [
      { id: 'loan', label: 'Borrowed from the discount window on Tuesday ($ millions)', min: 0, max: 200, step: 5, value: E.loan.amount, fmt: 'int' },
      { id: 'size', label: 'Size of withdrawals (100% = what happened)', min: 50, max: 300, step: 5, value: 100, fmt: 'pct' },
    ],
    compute: (v) => {
      const w = weekOf(v.loan, v.size / 100), none = weekOf(0, v.size / 100);
      const first = w.rows.findIndex((r) => r.reserves < -0.05);
      return {
        headline: { label: 'Lowest end-of-day reserves', value: m1(Math.min(...w.rows.map((r) => r.reserves))) },
        rows: [...w.rows.map((r, i) => [`${E.days[i]}, end of day`, m1(r.reserves)]), ['Net outflow in the week', m1(w.net)], ['Share of deposits', pc(w.net / D.bank.deposits)]],
        note: first >= 0 ? `Reserves run out on ${E.days[first]}. Coastline would have to sell bonds or borrow more.` : 'Coastline can make every payment from its reserves.',
        chart: { kind: 'bar', x: { label: 'Day', values: E.days.map((d) => d.slice(0, 3)) }, series: [{ name: 'Your loan', values: w.rows.map((r) => r1(r.reserves)) }, { name: 'No loan', values: none.rows.map((r) => r1(r.reserves)) }], y: { label: 'Reserves ($ millions)', format: 'num' } },
      };
    },
  },
};

export const guided = [
  { id: 'f13-bk-g1', type: 'classify', kind: 'conceptual',
    prompt: 'You are reading a bank’s balance sheet. Put each item where the <b>bank</b> would show it.',
    items: ['Loans to local businesses', 'Customers’ current accounts', 'Reserves held at the central bank', 'An advance borrowed from a Federal Home Loan Bank', 'Treasury bonds held to maturity', 'Profits kept in the bank over the years'],
    categories: ['Asset', 'Liability', 'Equity'], answer: [0, 1, 0, 1, 0, 2],
    feedback: { 0: 'The borrower owes this to the bank, so it is the bank’s asset.', 1: 'The bank must pay this back whenever customers ask.', 3: 'The bank borrowed this and must repay it.', 5: 'Profits that were not paid out belong to the owners.' },
    hints: ['Ask who owes whom.', 'If the bank must pay it back, it is a liability. If somebody else must pay the bank, it is an asset.'],
    solution: 'Loans, reserves and bonds are things the bank owns. Deposits and advances are owed to somebody else. Profits kept in the bank are part of its equity.' },
  { id: 'f13-bk-g2', type: 'num', kind: 'numerical',
    prompt: 'Fulmar Bank (fictional) earned $21.6 million of interest last year and paid $8.4 million. Its average earning assets were $400 million. What was its net interest margin, in percent?',
    answer: 3.3, check: () => ((21.6 - 8.4) / 400) * 100, tol: 0.005, unit: '%', places: 2,
    wrong: [{ value: 5.4, say: 'That is the yield on its assets. Take off the interest it paid first.' }, { value: 2.1, say: 'That is the interest it paid as a share of assets. The margin uses income less expense.' }],
    hints: ['Start with interest earned less interest paid.', 'Then divide by average earning assets.'],
    solution: 'Net interest income is 21.6 − 8.4 = $13.2 million. 13.2 ÷ 400 = 3.30%.' },
  { id: 'f13-bk-g3', type: 'order', kind: 'conceptual',
    prompt: 'Put the stages of a run that ends in insolvency in order, starting with the first.',
    items: ['Bad news makes large depositors doubt the bank', 'Uninsured deposits leave and use up the bank’s reserves', 'The bank sells its most easily sold bonds', 'The bank sells loans in a hurry, at a discount', 'Losses on the sales use up the bank’s equity'],
    hints: ['What does a bank use first to pay withdrawals?', 'The loss comes from the sale, so it can’t come before it.'],
    solution: 'Doubt comes first, then withdrawals paid from reserves, then sales of bonds, then of loans. The loan sales cause the losses that use up equity.' },
  { id: 'f13-bk-g4', type: 'steps', kind: 'numerical',
    prompt: 'Fulmar Bank (fictional) has $40 million of reserves, bonds worth $60 million today, and $300 million of loans. Counting bonds at today’s price, its equity is $30 million. Depositors withdraw $140 million, it cannot borrow, and tax is ignored.',
    steps: [
      { id: 'f13-bk-g4a', type: 'num', kind: 'numerical', prompt: 'How much must it raise by selling loans, in $ millions?', answer: 40, check: () => 140 - 40 - 60, tol: 0.05, unit: '$ million', places: 0,
        wrong: [{ value: 100, say: 'That uses up the reserves but not the bonds.' }], hints: ['Reserves and bonds are used first.'], solution: '140 − 40 − 60 = $40 million.' },
      { id: 'f13-bk-g4b', type: 'num', kind: 'numerical', prompt: 'Loans sell at 20% below book value. What book value of loans must it sell, in $ millions?', answer: 50, check: () => 40 / (1 - 0.2), tol: 0.05, unit: '$ million', places: 0,
        wrong: [{ value: 48, say: 'You added 20% of the cash. The discount applies to the loans sold: 80 cents is raised for each $1 of loans.' }], hints: ['How many cents does it receive for each $1 of loans?'], solution: 'Each $1 of loans raises 80 cents: 40 ÷ 0.80 = $50 million.' },
      { id: 'f13-bk-g4c', type: 'num', kind: 'numerical', prompt: 'What is its equity afterwards, in $ millions?', answer: 20, check: () => 30 - (40 / 0.8 - 40), tol: 0.05, unit: '$ million', places: 0,
        wrong: [{ value: -20, say: 'You took off all the loans sold. The bank received $40 million for them; only the difference is lost.' }], hints: ['The loss is what the loans were worth on the books less the cash received.'], solution: 'The loss is 50 − 40 = $10 million, so 30 − 10 = $20 million.' },
    ],
    hints: ['Use reserves and bonds before loans.', 'The loss is the book value of the loans sold less the cash received.'],
    solution: 'Loans must raise $40 million. At 20% off the bank sells $50 million of them and loses $10 million, so $20 million of equity is left.' },
];

export const independent = [
  { id: 'f13-bk-i1', type: 'num', kind: 'numerical',
    prompt: `Coastline has $${K.equity} million of equity. Suppose $45 million of its loans prove worthless and it had not set anything aside for them. Ignoring tax, how much equity is left, in $ millions?`,
    answer: 60, check: () => 105 - 45, tol: 0.05, unit: '$ million', places: 0,
    wrong: [{ value: 105, say: 'The assets fell by $45 million and the bank still owes the same amount, so equity must fall.' }, { value: 33, say: 'You used reserves less the loss. Loan losses come off equity; they don’t use up cash.' }],
    solution: 'Assets fall by $45 million and liabilities do not change, so equity falls by the same amount: 105 − 45 = $60 million.' },
  { id: 'f13-bk-i2', type: 'num', kind: 'numerical',
    prompt: 'Toni Larkin (fictional) has $180,000 in a current account and $120,000 in a savings account, both in Toni’s name alone, at one insured US bank. Toni also owns half of a $400,000 joint account there. Under the standard 2026 limit, how much of Toni’s money is uninsured?',
    answer: 50000, check: () => Math.max(0, 180000 + 120000 - 250000) + Math.max(0, 400000 / 2 - 250000), tol: 0.5, unit: '$', places: 0,
    wrong: [{ value: 0, say: 'You checked each account separately. Accounts in the same category at the same bank are added together.' }, { value: 250000, say: 'You added everything together. The joint account is a separate ownership category with its own limit.' }],
    solution: 'Accounts in Toni’s name alone: 180,000 + 120,000 = $300,000, which is $50,000 over the limit. Toni’s share of the joint account is $200,000, under that category’s own $250,000 limit. Uninsured: $50,000.' },
  { id: 'f13-bk-i3', type: 'num', kind: 'numerical',
    prompt: 'Fulmar Bank (fictional) has $30 million of equity with bonds at today’s price, and must raise $40 million by selling loans. At what discount on the loans would it have no equity left? Answer in percent, to one decimal place.',
    answer: 42.9, check: () => (30 / (30 + 40)) * 100, tol: 0.06, unit: '%', places: 1,
    wrong: [{ value: 75, say: 'You divided equity by the cash needed. The bank must sell more than $40 million of loans to raise $40 million, so divide by 30 + 40.' }, { value: 57.1, say: 'That is the price it would get per $1 of loans. The discount is the rest.' }],
    solution: '30 ÷ (30 + 40) = 42.9%. Check: at 57.1 cents per $1 it sells $70 million of loans to raise $40 million, and loses $30 million.' },
  { id: 'f13-bk-i4', type: 'mc', kind: 'conceptual',
    prompt: 'Two banks have the same capital ratio and the same bonds, which have lost the same value. Bank X’s deposits are 95% insured and Bank Y’s 10% insured. What follows?',
    options: ['Both face the same risk of a run, since their capital is the same', 'X is riskier, because insured depositors pay no attention to their bank', 'Y is insolvent, because its uninsured deposits exceed its capital', 'Y is more exposed to a run, though both can absorb the same losses'],
    answer: 3,
    feedback: { 0: 'Capital measures losses it can absorb, not who might leave tomorrow.', 1: 'Paying no attention is exactly why insured depositors tend to stay.', 2: 'Insolvency compares all assets with all liabilities. Uninsured deposits always exceed capital at a normal bank.' },
    solution: 'The loss each can absorb is the same. The difference is who has a reason to leave: Y’s depositors could lose money and X’s mostly could not. That is much of the difference between Silicon Valley Bank and its peers.' },
  { id: 'f13-bk-i5', type: 'multi', kind: 'applied',
    prompt: `Coastline’s board wants the bank to survive a bigger outflow of deposits than the $${EP.withLoan.net} million of March 2031. Which steps would help it <b>pay out</b> more without a loss? Select all that apply.`,
    options: ['Pledge more loans at the discount window and test the arrangement', 'Reclassify more bonds as held to maturity, so that losses don’t show', 'Hold more reserves and fewer long-term loans', 'Report the capital ratio to depositors more often', 'Buy long-term bonds with the spare reserves, for their higher yield'],
    answer: [0, 2],
    feedback: { 1: 'The label changes what is reported, not what the bonds would fetch.', 3: 'This may calm depositors, but it adds no cash.', 4: 'This uses up cash, and long-term bonds lose value when rates rise.' },
    solution: 'Collateral that is ready to borrow against and reserves both raise what the bank can pay without selling at a loss. Reserves cost it income: that is the trade-off.' },
  { id: 'f13-bk-i6', type: 'short', kind: 'applied',
    prompt: `Rosa Field runs the catering firm with $${f0(DI.caterer)} at Coastline (fictional). On Monday 17 March 2031 Rosa writes: “The website says your capital is far above the minimum, so my money is completely safe, right?” Draft an honest reply of four or five sentences.`,
    rubric: [`Says that $${f0(DI.limit)} is insured and $${f0(D.bank.catererExposed)} is not`, 'Explains that capital absorbs losses but does not guarantee cash or repayment of uninsured money', 'Does not promise safety or spread alarm', 'Offers a practical step, such as spreading balances between banks or categories that qualify'],
    model: `Thank you for asking directly. Of the firm’s $${f0(DI.caterer)}, $${f0(DI.limit)} is covered by federal deposit insurance and $${f0(D.bank.catererExposed)} is above the limit. Our capital is there to absorb losses, and we have a good deal of it, but it isn’t a guarantee of the amount above the limit, and I shouldn’t describe it as one. We are meeting all payments and can borrow against our loans and bonds if we need to. If you would prefer all of the firm’s cash to be insured, you can keep part of it at another insured bank, and we will help you set that up.`,
    solution: 'A good reply separates the insured part from the uninsured part and separates capital from a guarantee.' },
];

export const check = [
  { id: 'f13-bk-k1', type: 'mc', kind: 'conceptual',
    prompt: 'A bank “holds $90 million of capital”. Which statement is right?',
    options: ['It has $90 million in cash ready for withdrawals', 'Its assets could fall by $90 million before it owed more than it owned', 'Its depositors have $90 million of insurance', 'It has deposited $90 million with the central bank as a safety reserve against losses on its loans'],
    answer: 1,
    feedback: { 0: 'Cash is an asset. Capital is on the other side of the balance sheet.', 2: 'Deposit insurance is separate and does not depend on the bank’s capital.', 3: 'Money at the central bank is reserves, an asset. It is not capital.' },
    solution: 'Capital is assets less liabilities, so it measures the loss the bank can take. How that money is invested is a different question.' },
  { id: 'f13-bk-k2', type: 'num', kind: 'numerical',
    prompt: 'A bank (fictional) has net income of $6.6 million, average assets of $750 million and average equity of $60 million. What is its return on equity, in percent?',
    answer: 11, check: () => (6.6 / 60) * 100, tol: 0.05, unit: '%', places: 1,
    wrong: [{ value: 0.88, say: 'That is return on assets. Divide by equity instead.' }, { value: 12.5, say: 'That is assets per dollar of equity.' }],
    solution: '6.6 ÷ 60 = 11.0%.' },
  { id: 'f13-bk-k3', type: 'num', kind: 'numerical',
    prompt: 'A bank must raise $90 million from loans that sell at 40% below book value. How much does it lose on the sale, in $ millions? Ignore tax.',
    answer: 60, check: () => 90 / 0.6 - 90, tol: 0.05, unit: '$ million', places: 0,
    wrong: [{ value: 36, say: 'You took 40% of the cash. The bank must sell more than $90 million of loans to raise $90 million.' }, { value: 150, say: 'That is the book value of the loans sold. The loss is that less the cash received.' }],
    solution: 'It sells 90 ÷ 0.60 = $150 million of loans and loses 150 − 90 = $60 million.' },
  { id: 'f13-bk-k4', type: 'mc', kind: 'conceptual',
    prompt: 'In Diamond and Dybvig’s account, why can a sound bank suffer a run?',
    options: ['Its managers have hidden losses that depositors discover', 'Its loans are certain to default when interest rates rise', 'Each depositor’s best choice depends on what the others are expected to do', 'Deposit insurance encourages people to withdraw'],
    answer: 2,
    feedback: { 0: 'That can happen, but it would not be a sound bank.', 1: 'The model’s run does not need any bad loans.', 3: 'Insurance removes the reason to withdraw.' },
    solution: 'If you expect others to stay, staying is best. If you expect them to run, running is best. Both outcomes can come true.' },
  { id: 'f13-bk-k5', type: 'mc', kind: 'applied',
    prompt: `Coastline faces heavy withdrawals. It holds plenty of good loans and is solvent, but loans sold this week would fetch about half their value. Which response deals most directly with the problem?`,
    options: ['Raise the interest rate on new loans', 'Borrow from the central bank against the loans', 'Announce last year’s profit again', 'Sell the loans quickly before their price falls even further than it already has'],
    answer: 1,
    feedback: { 0: 'New lending uses cash. It doesn’t bring any in.', 2: 'This adds no cash.', 3: 'Selling at half price is what turns the shortage of cash into a loss.' },
    solution: 'The bank is short of cash, not value. Borrowing against sound loans gets the cash without taking the fire-sale loss.' },
  { id: 'f13-bk-k6', type: 'fill', kind: 'conceptual',
    prompt: 'Complete the sentences.',
    text: 'A bank that owes more than it owns is [[0]]. A bank that can’t make a payment due today is [[1]]. Funding long loans with deposits that can leave at any time is called [[2]].',
    blanks: [{ options: ['illiquid', 'insolvent', 'uninsured'], answer: 1 }, { options: ['illiquid', 'insolvent', 'undercapitalised'], answer: 0 }, { options: ['a fire sale', 'deposit insurance', 'maturity transformation'], answer: 2 }],
    solution: 'Insolvent compares what is owned with what is owed. Illiquid is about paying on time. Maturity transformation is what makes a sound bank vulnerable to a run.' },
];
