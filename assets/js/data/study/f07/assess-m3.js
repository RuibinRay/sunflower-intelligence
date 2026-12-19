// assess-m3.js — F07 module 3 test: Valuation and review (dcf-model, scenarios-and-sensitivity,
// model-review-and-presentation). No hints; full solutions shown on review. Tidewater Kayaks and its figures are
// fictional and introduced here; the Lantern items ask new questions of case.js's model and scenarios.
import { SCENARIO_RESULTS as S, MODEL as M } from './case.js?v=49';

const TW = { ebit: 60000, tax: 0.25, dep: 14000, capex: 22000, dNwc: 3000 };
const twFcff = TW.ebit * (1 - TW.tax) + TW.dep - TW.capex - TW.dNwc;
const twEv = 30000 / 1.12 + 36000 / 1.12 ** 2 + (40000 + 500000) / 1.12 ** 3;
// Lantern's capital spending and depreciation, and the balance check if capital spending never left cash (cumulative)
const capexRun = M.capex.map((c, t) => M.capex.slice(0, t + 1).reduce((a, b) => a + b, 0));
const usd = (x) => `$${Math.round(x).toLocaleString('en-US')}`;

export const items = [
  {
    id: 'f07-m3-1', lesson: 'dcf-model', type: 'num', kind: 'numerical',
    prompt: 'Tidewater Kayaks (fictional) expects EBIT of $60,000 next year, depreciation of $14,000, capital spending of $22,000 and a $3,000 increase in working capital. Its tax rate is 25% and it pays $5,000 of interest. What is its free cash flow to the firm?',
    answer: twFcff, check: () => 60000 * 0.75 + 14000 - 22000 - 3000, unit: '$', places: 0, tol: 1,
    wrong: [{ value: twFcff - 5000, say: 'Interest is not deducted from FCFF: it is a payment to lenders, whose cost is in the WACC.' }],
    solution: '60,000 × 0.75 + 14,000 − 22,000 − 3,000 = 34,000 dollars; the $5,000 of interest plays no part.',
  },  {
    id: 'f07-m3-11', lesson: 'dcf-model', type: 'num', kind: 'numerical',
    prompt: 'Tidewater’s forecast free cash flow to the firm is $30,000, $36,000 and $40,000 in the next three years, each arriving at the year end, and its terminal value at the end of year 3 is $500,000. Its WACC is 12%. What is its enterprise value today?',
    answer: Math.round(twEv), check: () => 30000 / 1.12 + 36000 / 1.12 ** 2 + 40000 / 1.12 ** 3 + 500000 / 1.12 ** 3, unit: '$', places: 0, tol: 2,
    wrong: [{ value: Math.round(30000 / 1.12 + 36000 / 1.12 ** 2 + 40000 / 1.12 ** 3 + 500000), say: 'The terminal value is a value at the end of year 3: discount it for three years like year 3’s cash flow.' }, { value: Math.round(30000 / 1.12 + 36000 / 1.12 ** 2 + 40000 / 1.12 ** 3 + 500000 / 1.12 ** 4), say: 'The terminal value is dated at the end of year 3, not year 4: discount it for three years.' }],
    solution: `30,000 ÷ 1.12 + 36,000 ÷ 1.12² + (40,000 + 500,000) ÷ 1.12³ = 26,786 + 28,699 + 384,361 = ${Math.round(twEv).toLocaleString('en-US')} dollars.`,
  },
  {
    id: 'f07-m3-3', lesson: 'dcf-model', type: 'mc', kind: 'conceptual',
    prompt: 'A valuation subtracts lease liabilities as debt, but its free cash flow is calculated after paying rent on those leases. What is wrong?',
    options: ['The leases are counted twice', 'Nothing: leases should always be treated as debt', 'Rent should be added to EBIT before any tax', 'The WACC should be raised to compensate'],
    answer: 0,
    feedback: { 1: 'Treating leases as debt is allowed, but then their cost must be added back to the cash flows.', 2: 'Adding rent back is half of the alternative treatment; doing only that is still inconsistent.', 3: 'Changing the rate does not undo a double count.' },
    solution: 'Either keep leases as operating costs and out of net debt, or treat them as debt and add their cost back to FCFF. Mixing the two counts them twice.',
  },  {
    id: 'f07-m3-12', lesson: 'dcf-model', type: 'num', kind: 'numerical',
    prompt: 'Tidewater’s founders are offered $120,000 for 30% of the company, paid in as new shares. Their DCF of the business as it stands, before any new money, values the equity at $310,000. By how much does the DCF value exceed the like-for-like value the offer implies?',
    answer: 30000, check: () => 310000 - (120000 / 0.30 - 120000), unit: '$', places: 0, tol: 1,
    wrong: [{ value: -90000, say: '$400,000 is the post-money value, which includes the investor’s own $120,000. A DCF before the new money compares with the pre-money value.' }, { value: 190000, say: '$120,000 is what the investor pays for 30%, not the value of the business.' }],
    solution: 'Post-money 120,000 ÷ 0.30 = 400,000; pre-money 400,000 − 120,000 = 280,000. The DCF before new money is a pre-money figure: 310,000 − 280,000 = 30,000 dollars more.',
  },
  {
    id: 'f07-m3-13', lesson: 'dcf-model', type: 'mc', kind: 'conceptual',
    prompt: 'In Tidewater’s DCF the terminal value supplies 85% of the enterprise value. What should the modeller conclude?',
    options: ['The value rests mostly on long-run growth and the discount rate: test them', 'The forecast is too short: add years until the share falls below half', 'The valuation is invalid, because a terminal value may never exceed half the total', 'Nothing: the share tells you nothing about how reliable the answer is'],
    answer: 0,
    feedback: { 1: 'A longer forecast moves value into the explicit years but still rests on the same long-run assumptions; no threshold makes it safe.', 2: 'High shares are common for young businesses whose cash flows come later; they are a warning, not an error.', 3: 'The share shows how much of the answer depends on two uncertain inputs.' },
    solution: 'A high terminal share is normal for a growing business but means the answer hangs on growth after the forecast and on the discount rate: show a range of both, and an implied exit multiple, before relying on it.',
  },
  {
    id: 'f07-m3-14', lesson: 'scenarios-and-sensitivity', type: 'num', kind: 'numerical',
    prompt: 'A hotel’s modeller searches for the smallest equity injection that keeps cash above its minimum at every year end. $200,000 fails and $400,000 passes. Halving the range each time, how many more tries does she need before the range between the highest failure and the lowest pass is under $1,000?',
    answer: 8, check: () => Math.ceil(Math.log2(200000 / 1000)), unit: '', places: 0, tol: 0,
    wrong: [{ value: 200, say: 'That is stepping through the range $1,000 at a time. Halving shrinks it far faster: 200,000 ÷ 2 ÷ 2 …' }, { value: 7, say: 'After seven halvings the range is 200,000 ÷ 128 = 1,563, still over $1,000.' }],
    solution: 'Each try halves the $200,000 range: after n tries it is 200,000 ÷ 2ⁿ. 2⁷ = 128 leaves 1,563; 2⁸ = 256 leaves 781. Eight tries.',
  },
  {
    id: 'f07-m3-7', lesson: 'scenarios-and-sensitivity', type: 'multi', kind: 'conceptual',
    prompt: 'Which of these are sound practice when building scenarios? Select all that apply.',
    options: ['One model with a block of scenario inputs and a selector', 'Changing together the inputs that a story would change together', 'A separate copy of the model for each scenario', 'Choosing ranges for a tornado that are equally plausible for each input', 'Averaging a covenant pass and a breach into one expected ratio'],
    answer: [0, 1, 3],
    feedback: { 2: 'Copies drift apart as they are corrected.', 4: 'A covenant either holds or it does not; averaging hides a breach.' },
    solution: 'One model with scenario inputs, consistent stories and comparable ranges. Copies drift; averaging pass and fail hides the risk a lender cares about.',
  },  {
    id: 'f07-m3-15', lesson: 'scenarios-and-sensitivity', type: 'mc', kind: 'conceptual',
    prompt: 'Why is a DCF’s equity value usually shown in a two-way table of the WACC against long-run growth, instead of two separate one-way sensitivities?',
    options: ['The two interact through the terminal value’s denominator', 'A two-way table shows how likely each combination of the two inputs is', 'A spreadsheet data table cannot vary a discount rate on its own', 'One-way sensitivities apply only to operating assumptions, not to rates'],
    answer: 0,
    feedback: { 1: 'Sensitivity tables show outcomes, not probabilities.', 2: 'A one-input data table works for any input, rates included.', 3: 'Any input can be varied one at a time; the problem is that these two interact.' },
    solution: 'The terminal value divides by (WACC − g), so the effect of one depends on the level of the other. A grid shows every combination; two one-way lines would miss the interaction.',
  },
  {
    id: 'f07-m3-8', lesson: 'scenarios-and-sensitivity', type: 'mc', kind: 'applied',
    prompt: `Under slow growth, Lantern’s current ratio is ${S.slow.ratios[0].toFixed(2)} in 2028 and ${S.slow.ratios[1].toFixed(2)} in 2029 with the original $60,000 loan. What does that tell Coastline?`,
    options: ['A realistic downside breaks the 1.2 covenant for two years', 'Lantern will certainly breach its covenant in 2028', 'The base case is wrong and should be replaced by the slow-growth case in the proposal', 'The covenant should be removed from the loan entirely'],
    answer: 0,
    feedback: { 1: 'A scenario shows what happens if; it is not a prediction.', 2: 'The downside complements the base case; it does not replace it.', 3: 'Lenders keep covenants; they may agree to change their levels.' },
    solution: 'It shows the plan’s weak point: a plausible slowdown breaches for two years, which is why Ana proposes a larger loan and a stepped covenant.',
  },  {
    id: 'f07-m3-9', lesson: 'model-review-and-presentation', type: 'mc', kind: 'applied',
    prompt: 'Reviewing a model, you set every growth rate to zero and revenue still rises in 2030. What does that tell you?',
    options: ['Something besides the growth inputs drives 2030 revenue: find it', 'The model is working correctly, because inflation always raises revenue whatever the growth inputs say', 'The growth inputs need to be set to a negative value instead', 'Nothing, because extreme-input tests are not meaningful'],
    answer: 0,
    feedback: { 1: 'A forecast with no growth should be flat unless another input says otherwise; find which one.', 2: 'Negative growth would hide the problem, not explain it.', 3: 'Obvious inputs with obvious answers are exactly how logic errors surface.' },
    solution: 'With growth at zero, revenue should be flat unless another input drives it, such as a new line planned volume by volume. Trace the 2030 cell: a driver you can name is fine; a typed number or a wrong reference is an error.',
  },  {
    id: 'f07-m3-16', lesson: 'model-review-and-presentation', type: 'mc', kind: 'applied',
    prompt: 'After an edit to Lantern’s model, the balance check (assets − liabilities − equity) reads as in the table. What is the most likely error?',
    data: { table: { head: ['', '2028', '2029', '2030', '2031', '2032'], rows: [['Balance check', ...capexRun.map(usd)], ['Capital spending', ...M.capex.map(usd)], ['Depreciation', ...M.dep.map(usd)]] } },
    options: ['Capital spending is added to fixed assets but never leaves cash', 'Depreciation is added back twice in operating cash flow every year', 'Dividends are never deducted from retained earnings', 'The opening balance sheet does not balance'],
    answer: 0,
    feedback: { 1: 'Then the check would grow by each year’s depreciation, starting at about $36,000, not by capital spending.', 2: 'That would make the check negative and start only when dividends do, in 2030.', 3: 'An opening error is the same amount every year; this one grows.' },
    solution: 'The check is positive (assets too high) and equals the running total of capital spending: 105,000, then + 25,000 a year, then + 79,000. The assets were added but the cash paid for them never left the investing section. Add the outflow and the check returns to zero.',
  },
  {
    id: 'f07-m3-17', lesson: 'model-review-and-presentation', type: 'mc', kind: 'applied',
    prompt: 'Ana’s draft for Coastline has one chart with revenue, every cost line, EBITDA, cash and the current ratio for five years on the same axes, drawn from figures she typed in from the model. What should a reviewer ask her to change?',
    options: ['One point per chart, such as the current ratio against the covenant, linked to the model', 'A larger chart with every line in its own colour, so that nothing at all is left out of it', 'A table of every figure instead, because credit committees prefer not to read charts', 'Nothing, provided the typed figures match the model on the day that she sends it'],
    answer: 0,
    feedback: { 1: 'Colour does not fix a chart with ten messages; the reader still cannot see the one that matters.', 2: 'A chart of the covenant against its limit makes the point faster than any table.', 3: 'Typed figures stop matching as soon as the model changes; link them.' },
    solution: 'Each chart should make one point: for Coastline, the current ratio against the covenant line by scenario, and cash by year. Drawn from a dashboard linked to the model, the summary can never disagree with it.',
  },
];
