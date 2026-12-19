// private-credit.ex.js — F11 · Private credit: widgets, practice and the knowledge check (answer keys live here).
// Figures from case.js (TERN, SHORT_RATE, DERIVED.tern) and core/alts.js; every num item's `check` recomputes its answer.
// Other loans and funds in the prompts are fictional and defined there.
import { TERN, SHORT_RATE, DERIVED as D } from './case.js?v=48';
import * as AL from '../../../core/alts.js?v=48';

const pc = (x, d = 2) => (x * 100).toFixed(d);
const r2 = (x) => Math.round(x * 100) / 100;
const T = TERN, L = T.loan, F = T.fund;

export const widgets = {
  'pc-yield': {
    type: 'formula', title: 'A floating-rate loan’s coupon and yield',
    intro: `A ${L.life}-year loan paying quarterly, bought below par and repaid at 100, like Tern Direct Lending Fund II’s typical loan (fictional). Its coupon is the base rate, or the floor if that is higher, plus the spread.`,
    inputs: [
      { id: 'base', label: 'Base rate', min: 0, max: 8, step: 0.05, value: 3.85, fmt: 'pct' },
      { id: 'spread', label: 'Spread', min: 3, max: 9, step: 0.25, value: L.spread * 100, fmt: 'pct' },
      { id: 'floor', label: 'Floor on the base rate', min: 0, max: 3, step: 0.25, value: L.floor * 100, fmt: 'pct' },
      { id: 'oid', label: 'Original issue discount (points)', min: 0, max: 4, step: 0.5, value: L.oid, fmt: 'num' },
    ],
    compute: (v) => {
      const loan = (base, floor) => AL.loanYield({ base: base / 100, spread: v.spread / 100, floor: floor / 100, oid: v.oid, life: L.life, freq: L.freq });
      const y = loan(v.base, v.floor);
      const grid = Array.from({ length: 17 }, (_, i) => i * 0.5);
      return {
        headline: { label: 'Yield to a three-year life (effective)', value: `${pc(y.effective)}%` },
        rows: [
          ['Coupon', `${pc(y.coupon)}%${v.base < v.floor ? ' (the floor binds)' : ''}`],
          ['Price', `${y.price.toFixed(1)}`],
          ['Yield, compounded quarterly', `${pc(y.yield)}%`],
          ['Approximation: coupon + discount ÷ life', `${pc(y.approx)}%`],
          ['Yield over the base rate', `${pc(y.spreadOverBase)}%`],
        ],
        note: v.base < v.floor ? `The base rate is below the ${v.floor}% floor, so the floor sets the coupon: the lender earns ${pc((v.floor - v.base) / 100)} points more than it would without one.`
          : 'The floor is not binding at this base rate; it is insurance against rates falling below it.',
        chart: { kind: 'line', x: { label: 'Base rate (%)', values: grid },
          series: [{ name: `With a ${v.floor}% floor`, values: grid.map((b) => r2(loan(b, v.floor).effective * 100)) }, { name: 'No floor', values: grid.map((b) => r2(loan(b, 0).effective * 100)) }],
          y: { label: 'Effective yield (%)', format: 'num' } },
      };
    },
  },
  'pc-fund': {
    type: 'formula', title: 'From the loans to investors’ net return',
    intro: `Tern’s loans yield ${pc(D.tern.loan.effective)}% (effective) at today’s ${pc(SHORT_RATE)}% base rate. The fund borrows at the base rate + ${pc(F.costSpread)}%, charges ${pc(F.fees.mgmt)}% a year on assets and ${pc(F.fees.incentive, 0)}% over a ${pc(F.fees.hurdle, 0)}% hurdle (full catch-up), with expenses of ${pc(F.expenses, 1)}% (fictional).`,
    inputs: [
      { id: 'lev', label: 'Fund borrowing ÷ equity', min: 0, max: 2, step: 0.25, value: F.leverage, fmt: 'num' },
      { id: 'pd', label: 'Default rate a year', min: 0, max: 10, step: 0.5, value: T.pd * 100, fmt: 'pct' },
      { id: 'rec', label: 'Recovery rate', min: 20, max: 80, step: 5, value: T.recovery * 100, fmt: 'pct' },
    ],
    compute: (v) => {
      const loss = AL.expectedLoss({ pd: v.pd / 100, recovery: v.rec / 100 });
      const run = (lev) => AL.creditFundReturn({ assetYield: D.tern.loan.effective, loss, leverage: lev, costOfLeverage: F.costOfLeverage, fees: F.fees, expenses: F.expenses });
      const r = run(v.lev), r0 = run(0);
      const grid = [0, 0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];
      return {
        headline: { label: 'Net return to investors', value: `${pc(r.net)}% a year` },
        rows: [
          ['Expected loss', `${pc(loss, 3)}%`],
          ['Return on the loans', `${pc(r.asset)}%`],
          ['Return on equity before fees', `${pc(r.levered)}%`],
          ['Management fee and expenses', `${pc(r.mgmt + r.expenses)}%`],
          ['Incentive fee', `${pc(r.incentive)}%`],
          ['Net with no fund leverage', `${pc(r0.net)}%`],
        ],
        note: r.asset < F.costOfLeverage ? `The loans now return less than the ${pc(F.costOfLeverage)}% the fund pays to borrow, so leverage lowers investors’ return.`
          : r.preIncentive < F.fees.hurdle ? 'Below the hurdle the manager earns no incentive fee; the management fee is still paid.'
            : `Leverage adds ${pc(r.net - r0.net)} points here, because the loans earn more than the fund pays to borrow.`,
        chart: { kind: 'line', x: { label: 'Fund borrowing ÷ equity', values: grid },
          series: [{ name: 'Net return (%)', values: grid.map((g) => r2(run(g).net * 100)) }, { name: 'Before fees (%)', values: grid.map((g) => r2(run(g).levered * 100)) }],
          y: { label: '% a year', format: 'num' } },
      };
    },
  },
};

export const guided = [
  {
    id: 'f11-pc-g1', type: 'num', kind: 'numerical',
    prompt: 'A direct loan (fictional) pays the base rate plus 6.25%, with a 1.5% floor on the base rate. The base rate is 1.0%. What is the coupon (%)?',
    answer: 7.75, check: () => Math.max(1.0, 1.5) + 6.25, unit: '%', places: 2, tol: 0.005,
    wrong: [{ value: 7.25, say: 'The base rate (1.0%) is below the 1.5% floor, so the floor sets the coupon: 1.5% + 6.25%.' }, { value: 8.75, say: 'The floor replaces the base rate; it is not added to it.' }],
    hints: ['Which is higher, the base rate or the floor?', 'Coupon = max(base, floor) + spread.'],
    solution: 'max(1.0%, 1.5%) + 6.25% = 7.75%.',
  },
  {
    id: 'f11-pc-g2', type: 'num', kind: 'numerical',
    prompt: 'A loan with a 9.0% coupon is bought at 97 (an original issue discount of 3 points) and is expected to be repaid at par in 4 years. Using the approximation coupon + discount ÷ life, what is its yield (%)?',
    answer: 9.75, check: () => 9 + 3 / 4, unit: '%', places: 2, tol: 0.005,
    wrong: [{ value: 12, say: 'The 3-point discount is earned over four years, not in one: add 3 ÷ 4 = 0.75 a year.' }, { value: 9.28, say: 'That divides the coupon by the price. Add the discount spread over the life instead.' }],
    hints: ['The discount, 3 points, is spread over 4 years.'],
    solution: '9.0% + 3% ÷ 4 = 9.75%. (The exact yield is a little higher, because the price is below 100.)',
  },
  {
    id: 'f11-pc-g3', type: 'steps', kind: 'numerical',
    prompt: 'A credit fund’s loans (fictional) yield 11.0% and are expected to default at 4% a year, recovering 60% of what is owed. The fund borrows 0.5 times its equity at 7.0%.',
    steps: [
      { id: 'f11-pc-g3a', type: 'num', kind: 'numerical', prompt: 'What is the expected loss a year (%)?', answer: 1.6, check: () => 4 * (1 - 0.6), unit: '%', places: 2, tol: 0.005, wrong: [{ value: 2.4, say: 'That multiplies by the recovery. The loss is the part not recovered: 1 − 60% = 40%.' }], hints: ['Default rate × (1 − recovery).'] },
      { id: 'f11-pc-g3b', type: 'num', kind: 'numerical', prompt: 'What do the loans return after expected losses (%)?', answer: 9.4, check: () => 11 - 4 * 0.4, unit: '%', places: 2, tol: 0.005, hints: ['Yield − expected loss.'] },
      { id: 'f11-pc-g3c', type: 'num', kind: 'numerical', prompt: 'What is the return on the fund’s equity before fees (%)?', answer: 10.6, check: () => 9.4 + 0.5 * (9.4 - 7), unit: '%', places: 2, tol: 0.005, wrong: [{ value: 14.1, say: 'Leverage earns the margin over the cost of borrowing, not the whole return: 9.4 + 0.5 × (9.4 − 7.0).' }, { value: 11.4, say: 'Apply leverage to the return after losses (9.4%), not the yield.' }], hints: ['r + L × (r − cost of borrowing).'] },
    ],
    solution: 'Expected loss 4% × 40% = 1.6%. Return on the loans 11.0% − 1.6% = 9.4%. Equity before fees: 9.4% + 0.5 × (9.4% − 7.0%) = 10.6%.',
  },
  {
    id: 'f11-pc-g4', type: 'steps', kind: 'numerical',
    prompt: 'The same fund earns 10.6% on equity before fees, borrows 0.5 times equity, charges 1.0% a year on assets, has expenses of 0.4% of equity, and takes a 12.5% incentive fee over a 6% hurdle with a full catch-up.',
    steps: [
      { id: 'f11-pc-g4a', type: 'num', kind: 'numerical', prompt: 'What is the management fee as a percentage of equity?', answer: 1.5, check: () => 1.0 * (1 + 0.5), unit: '%', places: 2, tol: 0.005, wrong: [{ value: 1, say: 'The fee is on assets, which are 1.5 times equity when the fund borrows half its equity.' }], hints: ['Assets = equity × (1 + leverage).'] },
      { id: 'f11-pc-g4b', type: 'num', kind: 'numerical', prompt: 'What is the return before the incentive fee (%)?', answer: 8.7, check: () => 10.6 - 1.5 - 0.4, unit: '%', places: 2, tol: 0.005, hints: ['10.6 − management fee − expenses.'] },
      { id: 'f11-pc-g4c', type: 'num', kind: 'numerical', prompt: 'What is the net return to investors (%, 3 decimals)?', answer: 7.6125, check: () => 8.7 - Math.min(8.7 - 6, 0.125 * 8.7), unit: '%', places: 3, tol: 0.0005, wrong: [{ value: 8.3625, say: 'With a full catch-up the manager ends up with 12.5% of the whole return, not just of the part above the hurdle.' }, { value: 6, say: 'The catch-up ends at 6 ÷ 0.875 = 6.86%; above that the manager takes only 12.5% of the whole.' }], hints: ['The catch-up ends at hurdle ÷ (1 − 12.5%) = 6.86%.', 'Above it the fee is 12.5% × 8.7%.'] },
    ],
    solution: 'Management fee 1.0% × 1.5 = 1.5% of equity. Before the incentive fee: 10.6 − 1.5 − 0.4 = 8.7%. That is above the end of the catch-up (6 ÷ 0.875 = 6.86%), so the fee is 12.5% × 8.7% = 1.0875% and investors get 7.6125%.',
  },
];

export const independent = [
  {
    id: 'f11-pc-i1', type: 'num', kind: 'numerical',
    prompt: `Tern’s loans default at ${pc(T.pd, 1)}% a year. The Federal Reserve note estimated that defaulted direct loans recover about 33% of face value. What expected loss a year does that imply (%, 3 decimals)?`,
    answer: 2.345, check: () => T.pd * (1 - 0.33) * 100, unit: '%', places: 3, tol: 0.0005,
    wrong: [{ value: 1.155, say: 'That multiplies by the recovery. Expected loss uses the part not recovered: 1 − 33% = 67%.' }, { value: 1.225, say: 'That uses the case’s 65% recovery. Use 33%.' }],
    solution: '3.5% × (1 − 0.33) = 3.5% × 0.67 = 2.345% a year, against 1.225% at a 65% recovery.',
  },
  {
    id: 'f11-pc-i2', type: 'mc', kind: 'conceptual',
    prompt: 'Why does a credit fund’s management fee, charged at 1.25% of assets, cost investors 2.5% a year when the fund borrows as much as its equity?',
    options: ['Assets are twice equity, and the fee is paid from equity’s return', 'The lender to the fund charges the same fee again', 'Leverage doubles the hurdle, so the fee doubles', 'The fee is charged on investors’ commitments rather than on the fund’s assets'],
    answer: 0,
    feedback: { 1: 'The fund’s lender charges interest, not a management fee; the fee is the manager’s.', 2: 'The hurdle is a return threshold for the incentive fee; it does not change the management fee.', 3: 'Tern charges on assets, and assets are what grow with leverage.' },
    solution: 'With $1 of borrowing for each $1 of equity, the fund holds $2 of loans. 1.25% of $2 is 2.5 cents, all of it paid out of the $1 of investors’ equity.',
  },
  {
    id: 'f11-pc-i3', type: 'num', kind: 'numerical',
    prompt: 'A borrower (fictional) has net debt of 5.5 times EBITDA. Its loan’s maintenance covenant requires net debt to stay at or below 6.5 times EBITDA. If its debt does not change, by what percentage can EBITDA fall before it breaks the covenant (%, 1 decimal)?',
    answer: 15.4, check: () => (1 - 5.5 / 6.5) * 100, unit: '%', places: 1, tol: 0.05,
    wrong: [{ value: 18.2, say: 'That is 1 ÷ 5.5: the covenant is about EBITDA falling until 5.5 ÷ (1 − x) = 6.5.' }, { value: 1, say: 'That is the gap in turns of EBITDA. Convert it to a fall in EBITDA: 1 − 5.5 ÷ 6.5.' }],
    solution: 'Net debt ÷ EBITDA reaches 6.5 when EBITDA has fallen to 5.5 ÷ 6.5 = 84.6% of today’s: a fall of 15.4%.',
  },
  {
    id: 'f11-pc-i4', type: 'classify', kind: 'conceptual',
    prompt: 'Is each feature more typical of a direct (private) loan or of a broadly syndicated loan?',
    items: ['Negotiated with one lender or a small club', 'Traded among many investors after it is made', 'Usually held by the lender until it is repaid', 'Priced daily from dealer quotes', 'A single unitranche loan in place of senior and junior debt'],
    categories: ['Direct loan', 'Syndicated loan'],
    answer: [0, 1, 0, 1, 0],
    feedback: { 0: 'Dealing with one lender or a club is the point of direct lending.', 1: 'Syndicated loans are sold to many investors and traded.', 2: 'Direct lenders typically hold to maturity or refinancing.', 3: 'Direct loans are rarely traded, so they are valued by models.', 4: 'Unitranche loans are a direct-lending product.' },
    solution: 'Direct loans are negotiated privately, held to repayment, valued by models and often unitranche; syndicated loans are sold to many investors and traded with dealer prices.',
  },
  {
    id: 'f11-pc-i5', type: 'mc', kind: 'applied',
    prompt: 'Base rates fall from 3.85% to 0.5%. Which of Tern’s loan terms protects its investors’ income most directly?',
    options: ['The original issue discount', 'The interest-rate floor', 'The maintenance covenant', 'The three-year expected life'],
    answer: 1,
    feedback: { 0: 'The discount adds the same yield whatever the base rate; it does not offset a fall in rates.', 2: 'The covenant protects against a weaker borrower, not lower rates.', 3: 'A shorter life spreads the discount over fewer years but does not stop the coupon falling.' },
    solution: `With a ${pc(L.floor, 0)}% floor the coupon stops falling at ${pc(L.floor, 0)}% + ${pc(L.spread)}% = ${pc(D.tern.floorBinds.coupon)}%, instead of 6.25%. The other terms do not respond to the base rate.`,
  },
];

export const check = [
  {
    id: 'f11-pc-k1', type: 'mc', kind: 'conceptual',
    prompt: 'Which statement about direct lending matches the Federal Reserve note and the survey by Block, Jang, Kaplan and Schulze?',
    options: ['Its loans are mostly unsecured and fixed rate', 'It grew as tighter bank rules pushed lending outside banks', 'Its funds use more leverage than the banks whose lending they replaced', 'Its borrowers are mostly large listed companies'],
    answer: 1,
    feedback: { 0: 'The Fed note describes the loans as generally senior secured and floating rate.', 2: 'The survey found that the funds use less leverage than banks.', 3: 'Direct lenders lend mainly to middle-market companies, many owned by private-equity sponsors.' },
    solution: 'The survey describes tightened bank regulation after the 2007–09 crisis pushing corporate lending outside banks; the funds make senior, floating-rate loans to middle-market companies.',
  },
  {
    id: 'f11-pc-k2', type: 'num', kind: 'numerical',
    prompt: 'A direct loan (fictional) pays the base rate plus 6.0% with a 1% floor; the base rate is 4.0%. It is bought at 98.5 and expected to be repaid at par in 3 years. Using coupon + discount ÷ life, what is its approximate yield (%)?',
    answer: 10.5, check: () => Math.max(4, 1) + 6 + 1.5 / 3, unit: '%', places: 2, tol: 0.005,
    wrong: [{ value: 11.5, say: 'The base rate is above the floor, so the floor plays no part: 4.0% + 6.0%, plus the discount.' }, { value: 10, say: 'That is the coupon. Add the 1.5-point discount spread over 3 years.' }],
    solution: 'Coupon max(4.0%, 1%) + 6.0% = 10.0%; discount 1.5 ÷ 3 = 0.5% a year; approximate yield 10.5%.',
  },
  {
    id: 'f11-pc-k3', type: 'num', kind: 'numerical',
    prompt: 'A credit fund’s loans return 9.0% after expected losses. It borrows 1.5 times its equity at 6.5%. What is its return on equity before fees (%)?',
    answer: 12.75, check: () => 9 + 1.5 * (9 - 6.5), unit: '%', places: 2, tol: 0.005,
    wrong: [{ value: 22.5, say: 'Leverage earns only the margin over the cost of borrowing: 1.5 × (9.0 − 6.5).' }, { value: 3.75, say: 'That is only the gain from leverage. Add the 9.0% the equity earns on its own share of the loans.' }],
    solution: '9.0% + 1.5 × (9.0% − 6.5%) = 9.0% + 3.75% = 12.75%.',
  },
  {
    id: 'f11-pc-k4', type: 'num', kind: 'numerical',
    prompt: 'A fund earns 8.0% before its incentive fee, which is 10% over a 7% hurdle with a full catch-up. What do investors receive (%, 2 decimals)?',
    answer: 7.2, check: () => 8 - Math.min(8 - 7, 0.1 * 8), unit: '%', places: 2, tol: 0.005,
    wrong: [{ value: 7.9, say: 'With a full catch-up the fee is not just 10% of the excess over the hurdle; once past the catch-up the manager has 10% of the whole return.' }, { value: 7, say: 'The catch-up ends at 7 ÷ 0.9 = 7.78%; above that, investors keep 90% of the whole return.' }],
    solution: 'The catch-up ends at 7% ÷ 0.9 = 7.78%. At 8.0% the manager takes 10% × 8.0% = 0.8%, and investors keep 7.20%.',
  },
  {
    id: 'f11-pc-k5', type: 'mc', kind: 'applied',
    prompt: 'A rival direct-lending fund (fictional) markets a 12% net return against Tern’s 9.2%. Before switching, what should Northfield check first?',
    options: ['Whether the rival’s fund is larger than Tern', 'Whether the rival charges a lower management fee on its assets than Tern', 'How much the rival borrows and what recoveries it assumes', 'Whether the rival’s loans pay quarterly'],
    answer: 2,
    feedback: { 0: 'Size says little about the source of the return.', 1: 'A lower fee would raise the net return, but cannot by itself explain a 2.8-point gap; leverage and loss assumptions can.', 3: 'Payment frequency changes the yield only slightly.' },
    solution: 'A higher net return can come from more fund leverage or from optimistic loss assumptions, both of which add risk. Compare like with like: the loans’ yield after realistic losses, then the leverage and fees.',
  },
  {
    id: 'f11-pc-k6', type: 'mc', kind: 'conceptual',
    prompt: 'What does a maintenance covenant give a direct lender that a covenant-lite loan does not?',
    options: ['A higher coupon whenever the base rate rises', 'Seniority over the borrower’s other lenders', 'A guarantee of the whole loan from the borrower’s private-equity sponsor', 'A regular test that lets it act early if the borrower weakens'],
    answer: 3,
    feedback: { 0: 'The coupon floats with the base rate whatever the covenants.', 1: 'Seniority comes from the loan’s ranking and security, not from its covenants.', 2: 'Sponsors rarely guarantee their companies’ loans; covenants are tests of the borrower’s finances.' },
    solution: 'A maintenance covenant is tested every quarter whether or not the borrower does anything. Breaking it lets the lender renegotiate, reprice or demand repayment while the company still has value; a covenant-lite loan has only incurrence covenants, tested when the borrower acts.',
  },
];
