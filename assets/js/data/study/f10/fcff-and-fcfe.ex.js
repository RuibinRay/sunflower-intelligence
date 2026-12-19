// fcff-and-fcfe.ex.js — F10 · Free cash flow to the firm and to equity: widgets, practice and the knowledge check.
// Figures from case.js (MARKET, MORROW, RECAP, TAX, DERIVED.morrow's routes and recapitalisation); every num item's
// `check` recomputes its answer.
import { MARKET, MORROW, RECAP, TAX, DERIVED as D } from './case.js?v=48';
import * as DL from '../../../core/deals.js?v=48';

const f = (x, d = 1) => x.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const pc = (x, d = 2) => (x * 100).toFixed(d);
const M = D.morrow, K = M.costOfCapital, R = M.routes, F = M.forecast, B = MORROW.balance, RC = M.recap;
const fcffs = F.map((r) => r.fcff);
// APV of a recapitalisation built the way the case builds it: debt B.debt + borrow at the start of 2029, repaid
// `repay` a year for five years, the balance then kept for ever
const recapApv = (borrow, repay, spread) => {
  const d0 = B.debt + borrow, rd = MARKET.rf + spread;
  const path = Array.from({ length: RECAP.years + 1 }, (_, t) => Math.max(0, d0 - repay * t));
  return { path, rd, a: DL.apv({ fcff: fcffs, ku: K.ku, tvUnlevered: RC.tvUnlevered, tax: TAX, rd, debtPath: path, tsRate: rd, g: 0 }) };
};

export const widgets = {
  'ff-apv': {
    type: 'formula', title: 'Morrow & Pike’s recapitalisation by adjusted present value',
    intro: `Valued on 1 January 2029. Without the extra debt the business is worth $${f(RC.apv.unlevered)} million unlevered; at its target leverage the WACC route gives $${f(M.evJan)} million (fictional).`,
    inputs: [
      { id: 'borrow', label: 'Extra borrowing at the start of 2029 ($m)', min: 0, max: 500, step: 10, value: RECAP.borrow, fmt: 'num', unit: '$m' },
      { id: 'repay', label: 'Repaid each year, 2029–33 ($m)', min: 0, max: 60, step: 5, value: RECAP.repay, fmt: 'num', unit: '$m' },
      { id: 'spread', label: `Spread over the ${pc(MARKET.rf)}% risk-free rate`, min: 0.5, max: 4, step: 0.05, value: Math.round(RECAP.spread * 10000) / 100, fmt: 'pct' },
    ],
    compute: (v) => {
      const { path, rd, a } = recapApv(v.borrow, v.repay, v.spread / 100);
      const bs = Array.from({ length: 11 }, (_, i) => 50 * i);
      return {
        headline: { label: 'Adjusted present value', value: `$${f(a.value)}m` },
        rows: [
          ['Value without debt (FCFF at k_u)', `$${f(a.unlevered)}m`],
          ['Debt during 2029 → kept after 2033', `$${f(path[0], 0)}m → $${f(path[path.length - 1], 0)}m`],
          [`Tax shields 2029–33 at ${pc(rd)}%`, `$${f(a.pvShields)}m`],
          ['Shields on the debt kept after 2033', `$${f(a.pvShieldTv)}m`],
          ['APV less the WACC-route value', `${a.value >= M.evJan ? '+' : '−'}$${f(Math.abs(a.value - M.evJan))}m`],
          ['Opening debt ÷ FY2028 EBITDA', `${(path[0] / MORROW.fy2028.ebitda).toFixed(1)}×`],
        ],
        note: path[0] / MORROW.fy2028.ebitda > 4 ? 'At this much debt, a spread fixed in advance is hard to believe: lenders would charge more as the risk of distress rises, and APV still has no term for distress costs.' : 'APV counts the tax saving on every dollar borrowed and nothing for the risk of distress, so it always rewards more debt. That last term is the judgement you add.',
        chart: { kind: 'line', x: { label: 'Extra borrowing ($m)', values: bs },
          series: [{ name: 'APV ($m)', values: bs.map((b) => Math.round(recapApv(b, v.repay, v.spread / 100).a.value * 10) / 10) },
            { name: 'Unlevered value ($m)', values: bs.map(() => Math.round(RC.apv.unlevered * 10) / 10) }],
          y: { label: '$m', format: 'num' } },
      };
    },
  },
};

// Morrow & Pike's 2030 step of the FCFE route
const d1 = R.debt[1], d2 = R.debt[2], nb2 = d2 - d1, fcfe2 = F[1].fcff - K.kd * d1 * (1 - TAX) + nb2;
// a smaller recapitalisation
const small = recapApv(200, RECAP.repay, RECAP.spread);
const wide = recapApv(RECAP.borrow, RECAP.repay, 0.025);

export const guided = [
  {
    id: 'f10-ff-g1', type: 'num', kind: 'numerical',
    prompt: 'A fictional brewer’s FCFF this year is $120 million. It pays $20 million of interest, its tax rate is 25%, and it borrows $30 million of new debt while repaying $10 million. What is its FCFE ($ million)?',
    answer: 125, check: () => 120 - 20 * (1 - 0.25) + (30 - 10), unit: '$m', places: 1, tol: 0.05,
    wrong: [{ value: 120, say: 'Interest is deductible: the shareholders give up only 20 × (1 − 0.25) = 15.' }, { value: 105, say: 'Add the net borrowing: the $20 million of new debt (net of repayments) is cash available to shareholders.' }],
    hints: ['FCFE = FCFF − interest × (1 − t) + net borrowing.', '120 − 15 + 20.'],
    solution: 'Interest after tax: 20 × 0.75 = 15. Net borrowing: 30 − 10 = 20. FCFE = 120 − 15 + 20 = $125 million.',
  },
  {
    id: 'f10-ff-g2', type: 'steps', kind: 'numerical',
    prompt: `Continue Morrow &amp; Pike’s FCFE route into 2030. The value of the operations is $${f(R.values[1])} million at the start of 2030 and $${f(R.values[2])} million at its end; debt is kept at ${pc(K.dv)}% of value; the cost of debt is ${pc(K.kd)}%, tax 25%, and 2030 FCFF is $${f(F[1].fcff, 2)} million.`,
    steps: [
      { id: 'f10-ff-g2a', type: 'num', kind: 'numerical', prompt: 'What is the debt at the start of 2030 ($ million)?', answer: d1, check: () => R.values[1] * 0.15 / 1.15, unit: '$m', places: 2, tol: 0.01, hints: ['Debt-to-value × value.'] },
      { id: 'f10-ff-g2b', type: 'num', kind: 'numerical', prompt: 'What is the net borrowing in 2030 ($ million)?', answer: nb2, check: () => (R.values[2] - R.values[1]) * 0.15 / 1.15, unit: '$m', places: 2, tol: 0.01, wrong: [{ value: d2, say: 'That is the closing debt. Net borrowing is the change in debt over the year.' }], hints: ['Closing debt − opening debt.', `Both are ${pc(K.dv)}% of the values.`] },
      { id: 'f10-ff-g2c', type: 'num', kind: 'numerical', prompt: 'What is the 2030 FCFE ($ million)?', answer: fcfe2, check: () => F[1].fcff - 0.0623 * (R.values[1] * 0.15 / 1.15) * 0.75 + (R.values[2] - R.values[1]) * 0.15 / 1.15, unit: '$m', places: 2, tol: 0.01, wrong: [{ value: F[1].fcff - K.kd * d1 + nb2, say: 'Interest is tax-deductible: use the after-tax cost, × (1 − 0.25).' }], hints: ['Interest = cost of debt × opening debt.', 'FCFE = FCFF − interest × 0.75 + net borrowing.'] },
    ],
    solution: `Opening debt: ${pc(K.dv)}% × ${f(R.values[1])} = $${f(d1, 2)} million. Closing: ${pc(K.dv)}% × ${f(R.values[2])} = $${f(d2, 2)} million; net borrowing $${f(nb2, 2)} million. Interest ${pc(K.kd)}% × ${f(d1, 2)} = $${f(K.kd * d1, 2)} million, after tax $${f(K.kd * d1 * 0.75, 2)} million. FCFE = ${f(F[1].fcff, 2)} − ${f(K.kd * d1 * 0.75, 2)} + ${f(nb2, 2)} = $${f(fcfe2, 2)} million.`,
  },
  {
    id: 'f10-ff-g3', type: 'mc', kind: 'conceptual',
    prompt: 'An analyst has a forecast of a retailer’s free cash flow to equity. At which rate should it be discounted?',
    options: ['The weighted average cost of capital, blending debt and equity', 'The cost of equity at the leverage the forecast assumes', 'The after-tax cost of the company’s debt, as interest is deducted', 'The unlevered cost of capital, as if the company had no debt'],
    answer: 1,
    feedback: { 0: 'The WACC is for cash flows to all investors. FCFE has already paid the lenders.', 2: 'The cost of debt is the lenders’ rate; shareholders bear more risk and need more.', 3: 'The unlevered rate ignores the extra risk debt puts on the shareholders; it belongs with FCFF in APV.' },
    hints: ['Whose cash is FCFE?'],
    solution: 'FCFE belongs to the shareholders, so it is discounted at the cost of equity, set for the same debt that produced the FCFE.',
  },
  {
    id: 'f10-ff-g4', type: 'num', kind: 'numerical',
    prompt: 'A fictional toll-road operator earns EBIT of $60 million a year for ever with no growth. Its tax rate is 25%, its unlevered cost of capital 9%, and it has $200 million of permanent debt. What is its value by APV ($ million)?',
    answer: 60 * 0.75 / 0.09 + 0.25 * 200, check: () => 45 / 0.09 + 0.25 * 200, unit: '$m', places: 0, tol: 0.5,
    wrong: [{ value: 500, say: 'That is the value without debt. Add the present value of the tax shields, t × D for permanent debt.' }],
    hints: ['Unlevered value: FCFF ÷ k_u.', 'Permanent debt’s shields are worth t × D.'],
    solution: 'FCFF = 60 × 0.75 = 45; unlevered value 45 ÷ 0.09 = 500. Shields: 0.25 × 200 = 50. APV = $550 million (before distress costs); equity 350.',
  },
];

export const independent = [
  {
    id: 'f10-ff-i1', type: 'num', kind: 'numerical',
    prompt: `Morrow &amp; Pike’s operations are worth $${f(M.evJan)} million on 1 January 2029 and its WACC is ${pc(K.wacc, 3)}%. With every cash flow at a year’s end, by how much does the value rise by 30 June 2029 ($ million)?`,
    answer: M.ev - M.evJan, check: () => M.evJan * (Math.sqrt(1 + K.wacc) - 1), unit: '$m', places: 1, tol: 0.05,
    wrong: [{ value: M.evJan * K.wacc / 2, say: 'Half the yearly rate is simple interest; compound for half a year with (1 + WACC)^0.5.' }],
    solution: `${f(M.evJan)} × (${(1 + K.wacc).toFixed(5)}<sup>0.5</sup> − 1) = ${f(M.evJan)} × ${(Math.sqrt(1 + K.wacc) - 1).toFixed(5)} = $${f(M.ev - M.evJan)} million: the $${f(M.ev)} million of the 30 June bridge.`,
  },
  {
    id: 'f10-ff-i2', type: 'num', kind: 'applied',
    prompt: `Suppose Morrow &amp; Pike borrowed $200 million instead of $${RECAP.borrow} million, with the same $${RECAP.repay} million yearly repayments, the same ${pc(MARKET.rf + RECAP.spread)}% cost of debt, and the balance left after 2033 kept for ever. What would the tax shields be worth on 1 January 2029 ($ million)?`,
    answer: small.a.taxShields, check: () => { const rd = 0.0653, path = [360, 320, 280, 240, 200, 160]; let pv = 0; for (let i = 0; i < 5; i++) pv += 0.25 * rd * path[i] / (1 + rd) ** (i + 1); return pv + 0.25 * path[5] / (1 + rd) ** 5; }, unit: '$m', places: 1, tol: 0.05,
    wrong: [{ value: small.a.pvShields, say: 'Add the value of the debt kept after 2033: t × D at the end of 2033, discounted five years.' }],
    solution: `Debt during 2029 is $${f(B.debt + 200, 0)} million, falling to $${f(small.path[5], 0)} million after five repayments. Shields 2029–33 are worth $${f(small.a.pvShields, 2)} million and the permanent debt’s $${f(small.a.pvShieldTv, 2)} million: $${f(small.a.taxShields)} million in all, against $${f(RC.taxShields)} million for the $${RECAP.borrow} million plan.`,
  },
  {
    id: 'f10-ff-i3', type: 'mc', kind: 'conceptual',
    prompt: 'A buyout model repays debt on a fixed schedule from cash, but discounts FCFE at one cost of equity throughout. Why does its equity value disagree with an FCFF valuation?',
    options: ['FCFE always gives a lower value than FCFF, because the cost of equity is the higher rate', 'As debt is repaid the shareholders’ risk falls, so a constant cost of equity is wrong', 'Repayments are not cash flows to shareholders at all, so they should be left out of FCFE entirely', 'Interest is deducted twice, once in FCFF and again in FCFE, so the equity is understated by the tax'],
    answer: 1,
    feedback: { 0: 'Done consistently, the two routes give the same equity; neither is biased.', 2: 'Repayments are cash the shareholders cannot have, so they rightly reduce FCFE.', 3: 'FCFF is before interest; interest is deducted once, in going from FCFF to FCFE.' },
    solution: 'The cost of equity is a function of leverage. With a falling debt schedule, the shareholders’ risk falls, so a constant rate is wrong; APV, or year-by-year rates, keeps the routes consistent.',
  },
  {
    id: 'f10-ff-i4', type: 'num', kind: 'numerical',
    prompt: 'A fictional chemicals company has FCFF of $80 million. It pays $10 million of interest (tax rate 25%) and $4 million of preferred dividends, and repays $5 million of debt net of new borrowing. What is the FCFE to common shareholders ($ million)?',
    answer: 63.5, check: () => 80 - 10 * 0.75 - 4 - 5, unit: '$m', places: 1, tol: 0.05,
    wrong: [{ value: 64.5, say: 'Preferred dividends are not tax-deductible: deduct the full $4 million.' }, { value: 73.5, say: 'Net repayment reduces the cash left for shareholders: subtract the $5 million.' }],
    solution: '80 − 7.5 − 4 − 5 = $63.5 million.',
  },
  {
    id: 'f10-ff-i5', type: 'classify', kind: 'applied',
    prompt: 'Which method fits each valuation best?',
    items: ['A retail bank whose deposits and loans are its business', 'A buyout with a fixed schedule for repaying its loans', 'A mature food company that keeps its debt at about 15% of its value', 'A wind farm financed partly with a government loan at below-market interest'],
    categories: ['FCFF at the WACC', 'FCFE at the cost of equity', 'Adjusted present value'],
    answer: [1, 2, 0, 2],
    feedback: { 0: 'For a bank, debt is raw material, not just financing; value the equity directly.', 1: 'Debt fixed in dollars changes the leverage every year; APV handles that cleanly.', 3: 'APV shows the subsidy as a separate value: the gap between the loan’s rate and a market rate.' },
    solution: 'Bank: FCFE. Buyout: APV. Steady leverage: FCFF at the WACC. Subsidised loan: APV, so the subsidy is valued on its own.',
  },
];

export const check = [
  {
    id: 'f10-ff-k1', type: 'mc', kind: 'conceptual',
    prompt: 'Why do FCFF at the WACC and FCFE at the cost of equity give the same equity value in Morrow & Pike’s model?',
    options: ['Because both routes start from the same forecast of revenue, margins and investment', 'Because its FCFE keeps debt at the debt-to-value ratio the rates assume', 'Because the cost of equity and the WACC are close to each other here', 'Because both terminal values use the same perpetual growth rate'],
    answer: 1,
    feedback: { 0: 'A shared revenue forecast is necessary but not sufficient: the routes also need the same financing.', 2: 'The rates differ by design; agreement comes from consistency, not closeness.', 3: 'Growth in the terminal value must match, but the routes agree because the debt assumptions do.' },
    solution: `The rates are set for a debt-to-value ratio of ${pc(K.dv)}%; the FCFE is built from debt kept at that ratio each year, so both routes describe the same balance sheet.`,
  },
  {
    id: 'f10-ff-k2', type: 'num', kind: 'numerical',
    prompt: 'A fictional software company has FCFF of $45 million, interest of $8 million, a 25% tax rate, and net borrowing of $3 million. What is its FCFE ($ million)?',
    answer: 42, check: () => 45 - 8 * 0.75 + 3, unit: '$m', places: 1, tol: 0.05,
    wrong: [{ value: 40, say: 'Interest is tax-deductible: subtract 8 × 0.75 = 6, not 8.' }, { value: 36, say: 'Net borrowing adds cash for shareholders; it is not subtracted.' }],
    solution: '45 − 6 + 3 = $42 million.',
  },
  {
    id: 'f10-ff-k3', type: 'num', kind: 'numerical',
    prompt: 'A fictional firm is worth $900 million without debt. It borrows $100 million at 6% for five years, interest paid yearly and the loan repaid at the end; its tax rate is 25%. Ignoring distress costs, what is its APV ($ million)?',
    answer: 900 + Array.from({ length: 5 }, (_, i) => 1.5 / 1.06 ** (i + 1)).reduce((a, b) => a + b, 0), check: () => 900 + 1.5 * (1 - 1.06 ** -5) / 0.06, unit: '$m', places: 2, tol: 0.01,
    wrong: [{ value: 925, say: 't × D values the shields of permanent debt. This loan lasts only five years: discount five shields of $1.5 million.' }, { value: 907.5, say: 'Discount the five $1.5 million shields at the 6% cost of debt rather than adding them up.' }],
    solution: `Shield: 0.25 × 6% × 100 = $1.5 million a year for five years. PV at 6%: 1.5 × ${((1 - 1.06 ** -5) / 0.06).toFixed(4)} = $${(1.5 * (1 - 1.06 ** -5) / 0.06).toFixed(2)} million. APV = $${(900 + 1.5 * (1 - 1.06 ** -5) / 0.06).toFixed(2)} million.`,
  },
  {
    id: 'f10-ff-k4', type: 'mc', kind: 'applied',
    prompt: `The committee asks why the FCFE route gives Morrow &amp; Pike’s equity as $${f(R.equityFcfe)} million but the bridge gives $${f(M.equity)} million. Which answer is right?`,
    options: ['The FCFE route must contain an error, since two equity values for one company should match', 'The routes are on 1 January with target debt; the bridge on 30 June with actual claims', 'The bridge deducts the lease liabilities and the FCFE route does not', 'The cost of equity exceeds the WACC, so the FCFE route always gives less'],
    answer: 1,
    feedback: { 0: 'Each is right for what it values: the routes, the company with debt at target and no other claims, on 1 January; the bridge, the company as it stands on 30 June. The gap reconciles exactly.', 2: 'Neither deducts the leases: the rent is inside FCFF under US GAAP.', 3: 'A higher rate applies to a smaller cash flow; done consistently, the routes agree on the same date and claims.' },
    solution: `Rolling the value from 1 January to 30 June adds $${f(M.ev - M.evJan)} million; the actual claims ($${f(M.claims)} million) are below the target debt ($${f(R.debt[0])} million) by $${f(R.debt[0] - M.claims)} million. Together: $${f(M.equity - R.equityFcff)} million, the whole gap.`,
  },
  {
    id: 'f10-ff-k5', type: 'num', kind: 'applied',
    prompt: `If Morrow &amp; Pike’s $${RECAP.borrow} million recapitalisation cost the risk-free rate plus 2.50 points instead of ${pc(RECAP.spread)} points, with the same debt schedule, what would its APV be on 1 January 2029 ($ million)?`,
    answer: wide.a.value, check: () => { const rd = 0.0483 + 0.025, path = [460, 420, 380, 340, 300, 260]; let pv = 0; for (let i = 0; i < 5; i++) pv += 0.25 * rd * path[i] / (1 + rd) ** (i + 1); return RC.apv.unlevered + pv + 0.25 * path[5] / (1 + rd) ** 5; }, unit: '$m', places: 1, tol: 0.05,
    wrong: [{ value: RC.apv.value, say: 'A different rate changes both the shields (more interest) and their discount rate.' }],
    solution: `At ${pc(wide.rd)}% the shields 2029–33 are worth $${f(wide.a.pvShields, 2)} million and the permanent shields $${f(wide.a.pvShieldTv, 2)} million, so APV = ${f(RC.apv.unlevered)} + ${f(wide.a.taxShields, 2)} = $${f(wide.a.value)} million. The permanent shields are worth t × D whatever the rate, but are discounted at a higher one, so the total barely moves; a higher spread is a sign of distress risk APV has not priced.`,
  },
  {
    id: 'f10-ff-k6', type: 'mc', kind: 'conceptual',
    prompt: 'An APV that adds interest tax shields but nothing else rises with every dollar borrowed. What is missing?',
    options: ['The expected costs of financial distress, which rise with the debt', 'The value of the debt itself, which should be added to the APV', 'The cost of equity, which APV should use to discount the free cash flow', 'Nothing: a firm should borrow as much as its lenders are willing to allow'],
    answer: 0,
    feedback: { 1: 'APV values the business; the debt is a claim on it, subtracted to reach equity.', 2: 'In APV, FCFF is discounted at the unlevered cost of capital.', 3: 'Lenders’ limits come from distress risk; ignoring it is how firms end up in distress.' },
    solution: 'APV = unlevered value + tax shields − expected distress costs. The last term rises with leverage and offsets the shields at some point.',
  },
];
