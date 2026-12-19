// terminal-value.ex.js — F10 · Terminal value: widgets, practice and the knowledge check.
// Figures from case.js (MORROW, MORROW_FORECAST, DERIVED.morrow's forecast, ROIC and terminal-value variants); every num
// item's `check` recomputes its answer.
import { MORROW, MORROW_FORECAST, DERIVED as D } from './case.js?v=48';
import * as DL from '../../../core/deals.js?v=48';

const f = (x, d = 1) => x.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const pc = (x, d = 1) => (x * 100).toFixed(d);
const M = D.morrow, T = M.terminal, F = M.forecast, last = F[F.length - 1], B = MORROW.balance;
const wacc = M.costOfCapital.wacc, roic = M.roic, gBase = MORROW_FORECAST.terminalGrowth;
const perFor = (tv) => {
  const ev = DL.dcf({ flows: F.map((r) => r.fcff), rate: wacc, tv, offset: 0.5 }).value;
  const eq = DL.equityBridge({ ev, debt: B.debt, cash: B.cash, minorities: B.minorities, pensions: B.pensionAfterTax, associates: B.associates }).equity;
  return DL.perShareValue({ equity: eq, shares: MORROW.shares, options: MORROW.options }).perShare;
};
const driverTv = (g, ronic) => DL.valueDriverTV({ nopat1: last.nopat * (1 + g), g, ronic, r: wacc });
const noGrowthPer = perFor(last.nopat * (1 + gBase) / wacc);

export const widgets = {
  'tv-driver': {
    type: 'formula', title: 'Morrow & Pike: growth, returns and the terminal value',
    intro: `WACC ${pc(wacc, 2)}%. 2033 NOPAT $${f(last.nopat)} million, FCFF $${f(last.fcff)} million, EBITDA $${f(last.ebitda)} million; FY2028 ROIC ${pc(roic, 2)}% (fictional).`,
    inputs: [
      { id: 'g', label: 'Terminal growth rate', min: 0, max: 4.5, step: 0.1, value: Math.round(gBase * 1000) / 10, fmt: 'pct' },
      { id: 'ronic', label: 'Return on new invested capital', min: 5, max: 30, step: 0.01, value: Math.round(roic * 10000) / 100, fmt: 'pct' },
    ],
    compute: (v) => {
      const g = v.g / 100, ronic = v.ronic / 100;
      const tv = driverTv(g, ronic), per = perFor(tv), gordon = last.fcff * (1 + g) / (wacc - g);
      const ronics = Array.from({ length: 13 }, (_, i) => 6 + 2 * i);
      return {
        headline: { label: 'Value per share (value driver)', value: `$${per.toFixed(2)}` },
        rows: [
          ['Reinvestment rate needed (g ÷ RONIC)', `${pc(g / ronic, 1)}% of NOPAT`],
          ['Terminal value, end-2033', `$${f(tv)}m (${(tv / last.ebitda).toFixed(2)}× 2033 EBITDA)`],
          ['No-growth terminal value (NOPAT ÷ WACC)', `$${f(last.nopat * (1 + g) / wacc)}m`],
          ['Gordon on 2033’s FCFF at this g', `$${f(gordon)}m → $${perFor(gordon).toFixed(2)} a share`],
          ['RONIC the Gordon value implies', `${pc(g / (1 - last.fcff / last.nopat), 1)}%`],
        ],
        note: Math.abs(ronic - wacc) < 0.0005 ? 'RONIC equals the WACC: growth neither adds nor destroys value, so changing g leaves the terminal value unchanged.' : ronic > wacc ? 'RONIC is above the WACC, so growth adds value; the more growth, the higher the value.' : 'RONIC is below the WACC: every dollar reinvested earns less than it costs, so faster growth lowers the value.',
        chart: { kind: 'line', x: { label: 'RONIC (%)', values: ronics },
          series: [{ name: `Value driver at g = ${v.g.toFixed(1)}% ($)`, values: ronics.map((r) => Math.round(perFor(driverTv(g, r / 100)) * 100) / 100) },
            { name: 'No growth value ($)', values: ronics.map(() => Math.round(perFor(last.nopat * (1 + g) / wacc) * 100) / 100) }],
          y: { label: '$ a share', format: 'num' } },
      };
    },
  },
};

const tv15 = driverTv(gBase, 0.15), tvG2 = driverTv(0.02, roic);
const per9 = perFor(9 * last.ebitda);
const tv95 = 9.5 * last.ebitda, g95 = (tv95 * wacc - last.fcff) / (tv95 + last.fcff);

export const guided = [
  {
    id: 'f10-tv-g1', type: 'num', kind: 'numerical',
    prompt: 'A fictional laundry chain’s FCFF in the last forecast year is $40 million. It is expected to grow 2.5% a year for ever and its WACC is 8.5%. What is its Gordon terminal value at the end of the forecast ($ million)?',
    answer: 40 * 1.025 / 0.06, check: () => 40 * (1 + 0.025) / (0.085 - 0.025), unit: '$m', places: 1, tol: 0.05,
    wrong: [{ value: 40 / 0.06, say: 'The formula needs next year’s cash flow: grow the final year’s $40 million by 2.5% first.' }],
    hints: ['TV = FCFF(N) × (1 + g) ÷ (WACC − g).', '41 ÷ 0.06.'],
    solution: 'Next year’s FCFF: 40 × 1.025 = 41. TV = 41 ÷ (0.085 − 0.025) = $683.3 million.',
  },
  {
    id: 'f10-tv-g2', type: 'steps', kind: 'numerical',
    prompt: 'A fictional packaging firm expects NOPAT of $80 million in the first year after its forecast, growing 3% a year for ever. New investment earns 12%, and its WACC is 9%.',
    steps: [
      { id: 'f10-tv-g2a', type: 'num', kind: 'numerical', prompt: 'What share of NOPAT must it reinvest to grow 3% (%)?', answer: 25, check: () => 0.03 / 0.12 * 100, unit: '%', places: 1, tol: 0.05, hints: ['Reinvestment rate = g ÷ RONIC.'] },
      { id: 'f10-tv-g2b', type: 'num', kind: 'numerical', prompt: 'What is its free cash flow in that year ($ million)?', answer: 60, check: () => 80 * (1 - 0.03 / 0.12), unit: '$m', places: 1, tol: 0.05, wrong: [{ value: 80, say: 'Growth must be paid for: subtract the reinvestment.' }], hints: ['FCFF = NOPAT × (1 − reinvestment rate).'] },
      { id: 'f10-tv-g2c', type: 'num', kind: 'numerical', prompt: 'What is its terminal value ($ million)?', answer: 1000, check: () => 80 * (1 - 0.03 / 0.12) / (0.09 - 0.03), unit: '$m', places: 0, tol: 0.5, wrong: [{ value: 80 / 0.06, say: 'That capitalises NOPAT at WACC − g without paying for the growth.' }], hints: ['TV = FCFF ÷ (WACC − g).'] },
    ],
    solution: `Reinvestment 3% ÷ 12% = 25%; FCFF 80 × 0.75 = 60; TV = 60 ÷ 0.06 = $1,000 million. With no growth it would be 80 ÷ 0.09 = $${f(80 / 0.09)} million, so growth at 12% adds $${f(1000 - 80 / 0.09)} million.`,
  },
  {
    id: 'f10-tv-g3', type: 'num', kind: 'numerical',
    prompt: 'A fictional analyst’s terminal value for a pharmacy chain is $1,200 million, from an exit multiple. The final-year FCFF is $70 million and the WACC 9%. What perpetual growth rate does the terminal value imply, taking the final year’s reinvestment as given (%)?',
    answer: (1200 * 0.09 - 70) / (1200 + 70) * 100, check: () => { const g = (1200 * 0.09 - 70) / 1270; return Math.abs(70 * (1 + g) / (0.09 - g) - 1200) < 1e-6 ? g * 100 : NaN; }, unit: '%', places: 2, tol: 0.01,
    wrong: [{ value: (0.09 - 70 / 1200) * 100, say: 'That treats $70 million as next year’s flow. It is the final year’s: solve TV = 70(1 + g) ÷ (0.09 − g).' }],
    hints: ['g = (TV × WACC − FCFF) ÷ (TV + FCFF).', '(108 − 70) ÷ 1,270.'],
    solution: `g = (1,200 × 0.09 − 70) ÷ (1,200 + 70) = 38 ÷ 1,270 = ${((1200 * 0.09 - 70) / 1270 * 100).toFixed(2)}%. Check: 70 × ${(1 + (1200 * 0.09 - 70) / 1270).toFixed(4)} ÷ (0.09 − ${((1200 * 0.09 - 70) / 1270).toFixed(4)}) = ${f(70 * (1 + 38 / 1270) / (0.09 - 38 / 1270), 0)}.`,
  },
  {
    id: 'f10-tv-g4', type: 'mc', kind: 'conceptual',
    prompt: 'A firm’s new investments will earn exactly its WACC. An analyst raises its terminal growth rate from 2% to 3%, using the value-driver formula. What happens to the terminal value?',
    options: ['It rises, because faster growth always means larger cash flows later', 'It is unchanged, because growth at a return equal to the WACC adds no value', 'It falls, because the extra reinvestment reduces this year’s free cash flow too', 'It becomes infinite, because growth approaches the WACC'],
    answer: 1,
    feedback: { 0: 'Faster growth needs more reinvestment, and at RONIC = WACC the extra cash flow later exactly pays for the investment now.', 2: 'Free cash flow does fall, but the faster growth makes up for it exactly when RONIC = WACC.', 3: 'At 3% growth the WACC is still well above g.' },
    hints: ['Set RONIC = WACC in the value-driver formula.'],
    solution: 'With RONIC = WACC the formula reduces to NOPAT ÷ WACC, whatever g is: growth adds nothing.',
  },
];

export const independent = [
  {
    id: 'f10-tv-i1', type: 'num', kind: 'applied',
    prompt: `If Morrow &amp; Pike could earn 15% on new investment after 2033, what would its value-driver terminal value be at the end of 2033 ($ million)? NOPAT 2033 is $${f(last.nopat, 2)} million, growth ${pc(gBase, 0)}%, WACC ${pc(wacc, 3)}%.`,
    answer: tv15, check: () => last.nopat * 1.03 * (1 - 0.03 / 0.15) / (wacc - 0.03), unit: '$m', places: 1, tol: 0.05,
    wrong: [{ value: last.nopat * (1 - 0.03 / 0.15) / (wacc - 0.03), say: `Grow the 2033 NOPAT by ${pc(gBase, 0)}% to get the first year after the forecast.` }],
    solution: `NOPAT 2034 = ${f(last.nopat, 2)} × ${(1 + gBase).toFixed(2)} = $${f(last.nopat * (1 + gBase), 2)} million; reinvestment ${pc(gBase, 0)}% ÷ 15% = ${pc(gBase / 0.15, 0)}%; TV = ${f(last.nopat * (1 + gBase), 2)} × ${(1 - gBase / 0.15).toFixed(2)} ÷ (${pc(wacc, 3)}% − ${pc(gBase, 0)}%) = $${f(tv15)} million, between the value-driver $${f(T.valueDriver)} million at ${pc(roic, 2)}% and the Gordon $${f(T.gordon)} million.`,
  },
  {
    id: 'f10-tv-i2', type: 'num', kind: 'numerical',
    prompt: `At Morrow &amp; Pike’s ${pc(roic, 2)}% return on capital, what is the value-driver terminal value if terminal growth is 2% instead of ${pc(gBase, 0)}% ($ million)? NOPAT 2033 is $${f(last.nopat, 2)} million; WACC ${pc(wacc, 3)}%.`,
    answer: tvG2, check: () => last.nopat * 1.02 * (1 - 0.02 / roic) / (wacc - 0.02), unit: '$m', places: 1, tol: 0.05,
    wrong: [{ value: T.valueDriver, say: `That is the ${pc(gBase, 0)}% figure. Lower growth needs less reinvestment but grows from a smaller base.` }],
    solution: `TV = ${f(last.nopat, 2)} × 1.02 × (1 − 0.02 ÷ ${roic.toFixed(4)}) ÷ (${pc(wacc, 3)}% − 2%) = $${f(tvG2)} million, only $${f(T.valueDriver - tvG2)} million below the ${pc(gBase, 0)}% value: with RONIC only a little above the WACC, growth is worth little.`,
  },
  {
    id: 'f10-tv-i3', type: 'mc', kind: 'conceptual',
    prompt: 'A US company’s cash flows and WACC are in nominal dollars, and the ten-year Treasury yield is 4%. An analyst uses 6% perpetual growth. What is the main objection?',
    options: ['Perpetual growth must be zero for a mature company like this one', 'No firm can outgrow the nominal economy for ever; 4% is a sensible cap', 'Growth should be real, so the 6% must first be reduced by expected inflation', 'The terminal growth rate must equal the WACC for the Gordon model to work'],
    answer: 1,
    feedback: { 0: 'Positive nominal growth is reasonable: inflation alone makes nominal cash flows grow.', 2: 'With nominal cash flows and a nominal WACC, the growth rate should be nominal too.', 3: 'At g = WACC the Gordon formula divides by zero.' },
    solution: 'A stable growth rate cannot exceed the economy’s nominal growth for ever; the risk-free rate, which also contains expected inflation, is a simple proxy for it.',
  },
  {
    id: 'f10-tv-i4', type: 'classify', kind: 'applied',
    prompt: 'Does each choice in the final forecast year make a Gordon terminal value too high, too low, or leave it about right?',
    items: ['Setting capital spending equal to depreciation while keeping 3% growth', 'Using a year in which a large customer prepaid, cutting working capital sharply', 'Using margins from the top of the industry’s cycle', 'Rebuilding the final year so that reinvestment equals growth ÷ a defensible RONIC', 'Using a year with a one-off restructuring charge that will not recur'],
    categories: ['Too high', 'Too low', 'About right'],
    answer: [0, 0, 0, 2, 1],
    feedback: { 0: 'Growth needs net investment; capex = depreciation assumes it is free.', 1: 'A one-off release of working capital inflates the cash flow that is multiplied for ever.', 4: 'A non-recurring cost depresses the base year and so the perpetuity.' },
    solution: 'Free growth, a one-off working-capital release and peak margins all inflate the terminal value; a one-off charge deflates it; rebuilding the year consistently is the cure.',
  },
  {
    id: 'f10-tv-i5', type: 'num', kind: 'applied',
    prompt: `If Morrow &amp; Pike’s terminal value used 9.0 times 2033 EBITDA ($${f(last.ebitda)} million) instead of the Gordon model, what would its value per share be on 30 June 2029, through the same bridge and options ($)?`,
    answer: per9, check: () => { const ev = M.dcf.sumPv + 9 * last.ebitda / (1 + wacc) ** 4.5; const eq = ev - M.claims; return (eq + 45) / 42.1; }, unit: '$', places: 2, tol: 0.01,
    wrong: [{ value: (M.dcf.sumPv + 9 * last.ebitda / (1 + wacc) ** 4.5 - M.claims) / MORROW.shares, say: `Solve for the options too: the $${MORROW.options[0].strike} and $${MORROW.options[1].strike} tranches are in the money.` }],
    solution: `TV = 9.0 × ${f(last.ebitda)} = $${f(9 * last.ebitda)} million; EV = ${f(M.dcf.sumPv)} + ${f(9 * last.ebitda)} × ${((1 + wacc) ** -4.5).toFixed(4)} = $${f(M.dcf.sumPv + 9 * last.ebitda / (1 + wacc) ** 4.5)} million; equity after $${f(M.claims)} million of claims, then the options: $${per9.toFixed(2)} a share. A multiple only a little above the Gordon’s implied ${f(T.impliedMultiple, 2)} times moves the value by $${(per9 - M.perShare).toFixed(2)}.`,
  },
];

export const check = [
  {
    id: 'f10-tv-k1', type: 'mc', kind: 'conceptual',
    prompt: `Why is Morrow &amp; Pike’s value-driver terminal value ($${f(T.valueDriver)} million) so far below its Gordon terminal value ($${f(T.gordon)} million)?`,
    options: ['The value-driver formula uses a higher discount rate than the Gordon model does', 'Gordon grows a cash flow that reinvests too little for the growth it assumes', 'The value-driver formula leaves growth out and values only current profits', 'The Gordon model capitalises EBITDA, which is larger than free cash flow'],
    answer: 1,
    feedback: { 0: 'Both use the same WACC and growth.', 2: 'It includes growth, but charges for the reinvestment growth needs.', 3: 'Both are built on cash flow or NOPAT, not EBITDA.' },
    solution: `2033 reinvests ${pc(M.reinvestment2033, 1)}% of NOPAT; at the ${pc(roic, 1)}% ROIC, ${pc(gBase, 0)}% growth needs ${pc(T.reinvestmentNeeded, 1)}%. The Gordon value assumes the growth comes almost free.`,
  },
  {
    id: 'f10-tv-k2', type: 'num', kind: 'numerical',
    prompt: 'A fictional utility’s final-year FCFF is $150 million; its WACC is 7% and its perpetual growth 2%. What is its Gordon terminal value ($ million)?',
    answer: 150 * 1.02 / 0.05, check: () => 150 * (1 + 0.02) / (0.07 - 0.02), unit: '$m', places: 0, tol: 0.5,
    wrong: [{ value: 3000, say: 'Grow the final-year cash flow by 2% before dividing.' }],
    solution: `150 × 1.02 ÷ 0.05 = $${f(150 * 1.02 / 0.05, 0)} million.`,
  },
  {
    id: 'f10-tv-k3', type: 'num', kind: 'numerical',
    prompt: 'A fictional retailer expects NOPAT of $40 million in the first year after its forecast, growing 2% for ever, with a 6% return on new investment and an 8% WACC. What is its value-driver terminal value ($ million)?',
    answer: 40 * (1 - 0.02 / 0.06) / 0.06, check: () => 40 * (1 - 0.02 / 0.06) / (0.08 - 0.02), unit: '$m', places: 1, tol: 0.05,
    wrong: [{ value: 500, say: 'That is NOPAT ÷ WACC, the no-growth value. With RONIC below the WACC, growth lowers the value below it.' }, { value: 40 / 0.06, say: 'Growth must be paid for: reinvest 2% ÷ 6% of NOPAT.' }],
    solution: `Reinvestment 2% ÷ 6% = ${pc(0.02 / 0.06)}%. TV = 40 × ${(1 - 0.02 / 0.06).toFixed(4)} ÷ 0.06 = $${f(40 * (1 - 0.02 / 0.06) / 0.06)} million, below the no-growth $${f(40 / 0.08, 0)} million: growth at 6% destroys value when capital costs 8%.`,
  },
  {
    id: 'f10-tv-k4', type: 'num', kind: 'applied',
    prompt: `An adviser suggests a terminal value for Morrow &amp; Pike of 9.5 times its 2033 EBITDA of $${f(last.ebitda)} million. With 2033 FCFF of $${f(last.fcff, 2)} million and a ${pc(wacc, 3)}% WACC, what perpetual growth rate does it imply (%)?`,
    answer: g95 * 100, check: () => { const tv = 9.5 * last.ebitda; return (tv * wacc - last.fcff) / (tv + last.fcff) * 100; }, unit: '%', places: 2, tol: 0.01,
    wrong: [{ value: (wacc - last.fcff / tv95) * 100, say: 'That treats the 2033 flow as next year’s. Use g = (TV × WACC − FCFF) ÷ (TV + FCFF).' }],
    solution: `TV = 9.5 × ${f(last.ebitda)} = $${f(tv95)} million; g = (${f(tv95)} × ${pc(wacc, 3)}% − ${f(last.fcff, 2)}) ÷ (${f(tv95)} + ${f(last.fcff, 2)}) = ${pc(g95, 2)}%.`,
  },
  {
    id: 'f10-tv-k5', type: 'mc', kind: 'conceptual',
    prompt: 'When does faster growth in the terminal period raise a company’s value?',
    options: ['Always, because larger future cash flows are always worth more today', 'Only when the return on new invested capital exceeds the WACC', 'Only when growth is below the risk-free rate', 'Only when the terminal value is less than half of the enterprise value'],
    answer: 1,
    feedback: { 0: 'Growth needs reinvestment; if it earns less than the WACC, the investment costs more than it returns.', 2: 'Keeping growth below the risk-free rate keeps the assumption plausible; it does not make growth valuable.', 3: 'The share of value in the terminal value does not decide whether growth creates value.' },
    solution: 'Value rises with growth only when new capital earns more than it costs: RONIC > WACC.',
  },
  {
    id: 'f10-tv-k6', type: 'mc', kind: 'applied',
    prompt: 'A pitch book values a target with a terminal value of 12 times EBITDA, “in line with where peers trade today”. What is the most useful challenge?',
    options: ['Ask what growth and return on new capital 12 times implies, and whether they can last', 'Replace the peer multiple with the target’s own trading multiple from last year', 'Raise the WACC until the DCF value falls back to the target’s market price', 'Drop the terminal value and value the target on its forecast years alone'],
    answer: 0,
    feedback: { 1: 'Last year’s multiple is still a market price, not an intrinsic estimate.', 2: 'Adjusting the WACC to hit a price is reverse engineering the answer, not testing the assumption.', 3: 'The forecast years are usually a minority of the value; dropping the terminal value undervalues any going concern.' },
    solution: 'A peer multiple imports today’s pricing. Translating it into implied growth and RONIC shows what the market must believe, and whether the target can deliver it.',
  },
];
