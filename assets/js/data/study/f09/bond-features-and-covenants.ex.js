// bond-features-and-covenants.ex.js — F09 · Bond features and covenants: widgets, practice and the knowledge check
// (answer keys live here). Figures from case.js (NOTES, BRIGHTCUP, DERIVED.notes, BOND, RECOVERY); every num item's
// `check` recomputes its answer.
import { NOTES as N, BRIGHTCUP as B, BOND, RECOVERY as R, DERIVED as D } from './case.js?v=46';
import { priceAtYield, priceToWorst, flowsTo } from '../../../core/fixedincome.js?v=46';

const PF = D.notes.proForma, inc = N.covenants.incurrence.max, mnt = B.bankCovenant.max;
const r1 = (x) => Math.round(x * 10) / 10, r2 = (x) => Math.round(x * 100) / 100;
const worstOf = (y) => {
  const straight = priceAtYield(N.flows, y, 2);
  const list = [{ label: 'maturity (2039)', p: straight }, ...N.calls.map((c) => ({ label: `call at ${c.price.toFixed(3)} in ${c.date.slice(0, 4)}`, p: priceAtYield(flowsTo({ couponRate: N.couponRate, freq: 2, years: c.years, redemption: c.price }), y, 2) }))];
  return list.reduce((a, b) => (b.p < a.p ? b : a));
};

export const widgets = {
  'bf-covenant': {
    type: 'formula', title: 'Brightcup’s leverage against its covenants',
    intro: `Net debt is $${PF.netDebtSpent} million once the notes’ cash is spent (fictional case). The notes allow new debt only up to ${inc.toFixed(1)}× EBITDA; the bank loan must stay at or below ${mnt.toFixed(1)}× every quarter.`,
    inputs: [
      { id: 'ebitda', label: 'EBITDA, last four quarters ($ million)', min: 150, max: 320, step: 5, value: B.ebitda2028, fmt: 'num' },
      { id: 'extra', label: 'Further net borrowing ($ million)', min: 0, max: 300, step: 10, value: 0, fmt: 'num' },
    ],
    compute: (v) => {
      const nd = PF.netDebtSpent + v.extra, lev = nd / v.ebitda, room = inc * v.ebitda - nd;
      const xs = Array.from({ length: 18 }, (_, i) => 150 + 10 * i);
      return {
        headline: { label: 'Net debt ÷ EBITDA', value: `${lev.toFixed(2)}×` },
        rows: [
          ['Net debt', `$${nd.toFixed(0)} million`],
          ['Incurrence headroom (more net debt allowed)', room >= 0 ? `$${room.toFixed(1)} million` : `none: $${(-room).toFixed(1)} million over`],
          ['EBITDA at which the 3.5× test bites', `$${(nd / inc).toFixed(1)} million`],
          ['EBITDA at which the bank’s 4.0× covenant is breached', `$${(nd / mnt).toFixed(1)} million`],
        ],
        note: lev > mnt ? 'Above 4.0×: the bank covenant is breached at the next quarter end, a default on the loan unless the bank waives it.' : lev > inc ? 'Between 3.5× and 4.0×: Brightcup cannot borrow more under the notes, but it is not in default anywhere.' : 'Below 3.5×: both tests are met; the headroom shows how much more Brightcup could borrow.',
        chart: { kind: 'line', x: { label: 'EBITDA ($ million)', values: xs },
          series: [{ name: 'Leverage (×)', values: xs.map((e) => r2(nd / e)) }, { name: 'Incurrence limit', values: xs.map(() => inc) }, { name: 'Bank covenant', values: xs.map(() => mnt) }],
          y: { label: 'Net debt ÷ EBITDA (×)', format: 'num' } },
      };
    },
  },
  'bf-callable': {
    type: 'formula', title: 'A call caps the price',
    intro: 'Brightcup’s 6.25% notes due 2039 (fictional), callable from 2034 at 103.125 stepping down to par in 2037, against a straight bond with the same coupon. The callable price is the lowest of the prices to maturity and to each call date at the yield.',
    inputs: [{ id: 'y', label: 'Yield (bond-equivalent)', min: 3, max: 9, step: 0.05, value: N.reofferYield * 100, fmt: 'pct' }],
    compute: (v) => {
      const y = v.y / 100, straight = priceAtYield(N.flows, y, 2), call = priceToWorst(N, N.calls, y), w = worstOf(y);
      const xs = Array.from({ length: 25 }, (_, i) => 3 + 0.25 * i);
      return {
        headline: { label: 'Callable notes, valued to the worst date', value: call.toFixed(2) },
        rows: [['Straight 10-year 6.25% bond', straight.toFixed(2)], ['Price given up to the call', (straight - call).toFixed(2)], ['Worst date for the holder', w.label]],
        note: straight - call < 0.005 ? 'At this yield the notes are worth less than any call price, so Brightcup would not call: they price like a straight bond to maturity.' : 'Here the issuer would gain by calling, so investors value the notes to the call date that is worst for them, and the price stops rising with the straight bond’s.',
        chart: { kind: 'line', x: { label: 'Yield (%)', values: xs },
          series: [{ name: 'Straight bond', values: xs.map((x) => r2(priceAtYield(N.flows, x / 100, 2))) }, { name: 'Callable notes', values: xs.map((x) => r2(priceToWorst(N, N.calls, x / 100))) }],
          y: { label: 'Price per 100', format: 'num' } },
      };
    },
  },
};

export const guided = [
  {
    id: 'f09-bf-g1', type: 'steps', kind: 'numerical',
    prompt: 'A fictional hotel group has $420 million of debt, $60 million of cash and EBITDA of $110 million. Its bonds allow new debt only if net debt ÷ EBITDA stays at or below 4.0×.',
    steps: [
      { id: 'f09-bf-g1a', type: 'num', kind: 'numerical', prompt: 'What is its leverage now (×, 2 decimals)?', answer: 3.27, check: () => (420 - 60) / 110, unit: '×', places: 2, tol: 0.005,
        wrong: [{ value: 3.82, say: 'That uses gross debt. The test is on net debt: subtract the cash first.' }],
        hints: ['Net debt = debt − cash.', '(420 − 60) ÷ 110.'] },
      { id: 'f09-bf-g1b', type: 'num', kind: 'numerical', prompt: 'How much more net debt could it take on before the test blocks it ($ million)?', answer: 80, check: () => 4.0 * 110 - (420 - 60), unit: '$ million', places: 0, tol: 0.5,
        wrong: [{ value: 20, say: 'That uses gross debt of 420. The limit applies to net debt: 440 − 360.' }],
        hints: ['Headroom = limit × EBITDA − net debt.', '4.0 × 110 − 360.'] },
    ],
    solution: 'Net debt = 420 − 60 = 360; 360 ÷ 110 = 3.27×. Headroom = 4.0 × 110 − 360 = $80 million.',
  },
  {
    id: 'f09-bf-g2', type: 'classify', kind: 'conceptual',
    prompt: 'Classify each promise in a fictional airline’s bond indenture.',
    items: ['The airline must send audited accounts to the trustee within 120 days of its year end', 'The airline may not pledge its aircraft to new lenders unless these bonds are secured equally', 'The airline may borrow more only if, counting the new debt, debt ÷ EBITDA is at most 4.5×', 'The airline must keep debt ÷ EBITDA at or below 5.0× at every quarter end'],
    categories: ['Affirmative covenant', 'Negative covenant', 'Incurrence covenant', 'Maintenance covenant'],
    answer: [0, 1, 2, 3],
    feedback: { 2: 'It is tested only when the airline wants to borrow: an incurrence test.', 3: 'Tested at set dates whatever the airline does: a maintenance test.' },
    hints: ['Does the promise require an action, forbid one, or set a test?', 'A test applied only when the borrower acts is an incurrence test; one applied every quarter is a maintenance test.'],
    solution: 'Sending accounts is a duty (affirmative); the pledge restriction forbids (negative, a negative pledge); the 4.5× test applies only to new borrowing (incurrence); the quarterly 5.0× test is maintenance.',
  },
  {
    id: 'f09-bf-g3', type: 'mc', kind: 'conceptual',
    prompt: 'Two bonds from the same issuer are identical except for one feature. Which one should trade at the higher price (lower yield)?',
    options: ['The bond with a put letting holders sell it back at par', 'The bond the issuer may call at par after three years', 'The bond that ranks behind the issuer’s other unsecured debt', 'The bond without the negative pledge the other one has'],
    answer: 0,
    feedback: { 1: 'The call is the issuer’s option, used when it hurts holders; they pay less for the bond.', 2: 'Subordination lowers recovery in default, so holders ask more yield.', 3: 'Removing a protection makes the bond worth less, not more.' },
    hints: ['Ask who holds the right in each case.', 'A right that belongs to the holder adds value for the holder.'],
    solution: 'A put belongs to the holder, who will use it when the bond would otherwise be worth less than par; holders pay for that right with a lower yield.',
  },
  {
    id: 'f09-bf-g4', type: 'steps', kind: 'applied',
    prompt: 'A fictional investor who pays 32% tax on interest can buy a tax-exempt water-district revenue bond yielding 3.20% or a taxable corporate bond of similar quality yielding 4.90%.',
    steps: [
      { id: 'f09-bf-g4a', type: 'num', kind: 'numerical', prompt: 'What is the revenue bond’s tax-equivalent yield (%, 2 decimals)?', answer: 4.71, check: () => 3.2 / (1 - 0.32), unit: '%', places: 2, tol: 0.005,
        wrong: [{ value: 4.22, say: 'That multiplies by 1.32. Divide by (1 − 0.32) instead: the taxable yield must be higher by enough that 68% of it equals 3.20%.' }, { value: 2.18, say: 'That taxes the tax-exempt bond. Gross it up: 3.20 ÷ 0.68.' }],
        hints: ['Tax-equivalent yield = tax-exempt yield ÷ (1 − tax rate).', '3.20 ÷ 0.68.'] },
      { id: 'f09-bf-g4b', type: 'mc', kind: 'applied', prompt: 'Which bond gives this investor the higher after-tax yield?', options: ['The taxable corporate bond', 'The tax-exempt revenue bond', 'Neither: after tax they pay the same'], answer: 0,
        feedback: { 1: '4.71% is below 4.90%: after tax the corporate bond still pays more (4.90 × 0.68 = 3.33% against 3.20%).', 2: 'They would be equal only at a tax rate of 1 − 3.20 ÷ 4.90 = 34.7%; at 32% the corporate bond wins.' },
        hints: ['Compare 4.71% with 4.90%.'] },
    ],
    solution: '3.20 ÷ 0.68 = 4.71%, below the corporate bond’s 4.90%. After tax the corporate pays 4.90 × 0.68 = 3.33%, more than 3.20%.',
  },
];

export const independent = [
  {
    id: 'f09-bf-i1', type: 'num', kind: 'numerical',
    prompt: `Brightcup’s net debt is $${PF.netDebtSpent} million once the notes’ cash is spent (fictional case). If its EBITDA fell to $230 million, how much more net debt could it take on under the notes’ ${inc.toFixed(1)}× incurrence test ($ million)?`,
    answer: 65, check: () => 3.5 * 230 - PF.netDebtSpent, unit: '$ million', places: 0, tol: 0.5,
    wrong: [{ value: 180, say: 'That uses the bank’s 4.0× limit. The notes’ incurrence test is 3.5×.' }, { value: 152.5, say: 'That is the headroom at 2028’s EBITDA of $255 million; recompute at $230 million.' }],
    solution: `3.5 × 230 − ${PF.netDebtSpent} = 805 − ${PF.netDebtSpent} = $65 million.`,
  },
  {
    id: 'f09-bf-i2', type: 'num', kind: 'applied',
    prompt: `Suppose a private-equity firm agrees to buy Brightcup with borrowed money, and its notes fall to 94.50 in the market. A pension fund holds $2,000,000 face of the notes. Using the change-of-control put at ${N.changeOfControlPut}, how much more does it receive than by selling in the market ($)?`,
    answer: 130000, check: () => (N.changeOfControlPut - 94.5) / 100 * 2_000_000, unit: '$', places: 0, tol: 1,
    wrong: [{ value: 110000, say: 'That compares 94.50 with par (100). The put pays 101.' }, { value: 6.5, say: 'That is the gain per 100 of face; scale it to $2,000,000 of face.' }],
    solution: `(${N.changeOfControlPut} − 94.50) ÷ 100 × 2,000,000 = $130,000.`,
  },
  {
    id: 'f09-bf-i3', type: 'order', kind: 'conceptual',
    prompt: 'Order these claims on a failed company from first repaid to last.',
    items: ['Senior secured bank loan', 'Senior unsecured bonds', 'Subordinated bonds', 'Common shares'],
    solution: 'Secured creditors are paid from their collateral first; senior unsecured creditors share what is left; subordinated debt has agreed to wait for senior debt; shareholders take whatever remains, often nothing.',
  },
  {
    id: 'f09-bf-i4', type: 'num', kind: 'numerical',
    prompt: `Skyharbor Airlines’ secured notes and Kestrel Retail’s senior unsecured bonds both default (fictional). Using the case’s average recoveries (${(R.securedBond.rate * 100).toFixed(0)}% for senior secured bonds, ${(R.seniorUnsecured.rate * 100).toFixed(0)}% for senior unsecured), how much more does a holder of $1,000,000 face of Kestrel lose than a holder of the same face of Skyharbor ($)?`,
    answer: 150000, check: () => ((1 - R.seniorUnsecured.rate) - (1 - R.securedBond.rate)) * 1_000_000, unit: '$', places: 0, tol: 1,
    wrong: [{ value: 600000, say: 'That is Kestrel’s whole loss (60% of face). The question asks for the difference from Skyharbor’s 45% loss.' }],
    solution: 'Losses: Kestrel (1 − 0.40) × 1,000,000 = 600,000; Skyharbor (1 − 0.55) × 1,000,000 = 450,000; difference $150,000.',
  },
  {
    id: 'f09-bf-i5', type: 'classify', kind: 'conceptual',
    prompt: 'Compared with an otherwise identical plain bond, does each feature make investors ask a higher or a lower yield?',
    items: ['The issuer may call the bond at 102 after four years', 'Holders may exchange each bond for 25 shares', 'The bond is secured on the issuer’s head office', 'Holders may sell the bond back at 101 if the issuer is taken over', 'The bond is subordinated to the issuer’s bank debt'],
    categories: ['Higher yield', 'Lower yield'],
    answer: [0, 1, 1, 1, 0],
    feedback: { 0: 'The call is the issuer’s option, so holders want paying for it.', 1: 'Conversion is the holder’s option; they accept a lower coupon for it.', 4: 'Subordination lowers recovery, so holders ask more.' },
    solution: 'Options and protections held by investors (conversion, security, the put) lower the yield asked; the issuer’s call and subordination raise it.',
  },
];

export const check = [
  {
    id: 'f09-bf-k1', type: 'mc', kind: 'conceptual',
    prompt: 'A borrower’s EBITDA falls and it now fails the leverage test in its bonds’ incurrence covenant. What follows?',
    options: ['It may not take on new debt that the test forbids', 'The bonds are in default and holders may demand repayment', 'The trustee must sell the company’s assets to repay holders', 'The coupon resets to a penalty rate until the test is passed'],
    answer: 0,
    feedback: { 1: 'That is what a breached maintenance covenant does. An incurrence test only blocks the action.', 2: 'The trustee enforces the indenture after a default; failing an incurrence test is not one.', 3: 'Some loans have step-up coupons, but that is a separate term, not what an incurrence test does.' },
    solution: 'An incurrence covenant is tested only when the borrower acts; failing it blocks the action (here, new borrowing) and is not a default.',
  },
  {
    id: 'f09-bf-k2', type: 'num', kind: 'numerical',
    prompt: `Brightcup’s net debt will be $${PF.netDebtSpent} million. Below what EBITDA would it breach its bank loan’s ${mnt.toFixed(1)}× maintenance covenant ($ million)?`,
    answer: 185, check: () => PF.netDebtSpent / mnt, unit: '$ million', places: 1, tol: 0.05,
    wrong: [{ value: 211.4, say: 'That is the floor for the notes’ 3.5× incurrence test; the bank’s covenant is 4.0×.' }],
    solution: `${PF.netDebtSpent} ÷ ${mnt.toFixed(1)} = $185.0 million.`,
  },
  {
    id: 'f09-bf-k3', type: 'mc', kind: 'applied',
    prompt: `Rates fall sharply and the yield on Brightcup’s notes drops to ${(D.notes.scenario.yield * 100).toFixed(2)}%. A straight ten-year 6.25% bond would be worth ${D.notes.scenario.straightPrice.toFixed(2)}. Why are the callable notes worth about ${D.notes.scenario.price.toFixed(2)}?`,
    options: ['Buyers expect a call: valued to the 2037 par call date', 'The change-of-control put now limits how high the price may go', 'Brightcup’s rating has been cut, so the spread has widened', 'Accrued interest has to be taken off the straight bond’s price'],
    answer: 0,
    feedback: { 1: 'The put sets a floor for holders, not a ceiling.', 2: 'The yield is given; a lower price at the same yield comes from the cash flows, here the call.', 3: 'Both prices are on a coupon date with no accrued interest.' },
    solution: 'Brightcup would gain by calling, so the notes are valued to the call date worst for the holder, the 2037 call at par, and their price stops rising with the straight bond’s.',
  },
  {
    id: 'f09-bf-k4', type: 'multi', kind: 'conceptual',
    prompt: 'Which of these are negative covenants? Select all that apply.',
    options: ['No new security over the issuer’s assets unless the bonds are secured equally', 'No merger unless the buyer takes on the bonds', 'Deliver quarterly financial statements to the trustee', 'Keep the issuer’s properties insured'],
    answer: [0, 1],
    feedback: { 2: 'A duty to act: an affirmative covenant.', 3: 'A duty to act: an affirmative covenant.' },
    solution: 'The negative pledge and the merger restriction forbid actions (negative covenants); reporting and insurance are duties (affirmative).',
  },
  {
    id: 'f09-bf-k5', type: 'num', kind: 'numerical',
    prompt: 'A fictional city general obligation bond yields 3.40%, tax-exempt. What is its tax-equivalent yield for an investor taxed at 40% (%)?',
    answer: 5.67, check: () => 3.4 / (1 - 0.4), unit: '%', places: 2, tol: 0.005,
    wrong: [{ value: 4.76, say: 'That multiplies by 1.4; divide by (1 − 0.40) instead.' }, { value: 2.04, say: 'That taxes the tax-exempt yield; gross it up instead.' }],
    solution: '3.40 ÷ 0.60 = 5.67%.',
  },
  {
    id: 'f09-bf-k6', type: 'mc', kind: 'conceptual',
    prompt: 'What does an indenture trustee do for bondholders?',
    options: ['Monitors the issuer’s compliance and enforces the indenture for all holders', 'Guarantees the coupons if the issuer cannot pay them', 'Sets the bonds’ credit rating each year', 'Buys back the bonds whenever their price falls below par'],
    answer: 0,
    feedback: { 1: 'The trustee is not a guarantor; it acts for holders but does not pay them from its own money.', 2: 'Ratings come from rating agencies.', 3: 'No one is obliged to support the price; a put or sinking fund would be a separate term.' },
    solution: 'The trustee represents the scattered holders: it receives reports, checks compliance and can take legal action after a default.',
  },
];
