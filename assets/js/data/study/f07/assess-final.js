// assess-final.js — F07 final: all three modules, 22 items (six, eight and eight); 70% passes. No hints; solutions on review. Marlow Garden
// Centre and its figures are fictional and introduced here; the Lantern items ask new questions of case.js's model.
import { MODEL as M, scenario, FORECAST as F, ASSUME as A } from './case.js?v=52';

const R = M.rows;
const s70 = scenario({ termAmount: 70000 });
const MG = '$#,##0';
const f0 = (x) => Math.round(x).toLocaleString('en-US');
// Cold Brew's 2030 break-even volume: fixed costs over the margin on a can
const cbMargin = A.coldBrew.netPrice - A.coldBrew.costPerCan, cbBreakEven = Math.ceil(F.coldBrewFixed[2] / cbMargin);
// Marlow's third-year cash flow, year-end and mid-year
const pvEnd = 60000 / 1.12 ** 3, pvMid = 60000 / 1.12 ** 2.5;
// Marlow's terminal value: the normalised year, and the raw last year grown (with the one-off rebuild in it)
const mgTv = (150000 * 1.02 - 0.02 * 40000) / (0.10 - 0.02), mgRawTv = (150000 + 30000 - 90000 - 1000) * 1.02 / (0.10 - 0.02);

export const items = [
  // ---------------------------------------------------------------- module 1
  {
    id: 'f07-fn-1', lesson: 'modelling-principles', type: 'formula', kind: 'applied',
    prompt: 'Marlow Garden Centre (fictional) will lease a second glasshouse at the yearly rent in B5, starting in the year in B4. Row 2 holds the years as numbers. In C6, write the 2028 glasshouse rent so that, filled right to F6, it is zero in the years before the lease starts and the full rent from then on.',
    sheet: { cells: { A1: 'Marlow Garden Centre ($)', A2: 'Year', C2: 2028, D2: 2029, E2: 2030, F2: 2031, A4: 'Lease starts (year)', B4: 2030, A5: 'Glasshouse rent a year', B5: 30_000, A6: 'Glasshouse rent' } },
    cell: 'C6', fill: 'C6:F6', view: 'A1:F6', widths: { A: 24, B: 11, C: 11, D: 11, E: 11, F: 11 }, formats: { B5: MG, C6: MG, D6: MG, E6: MG, F6: MG },
    answer: '=IF(C$2>=$B$4,$B$5,0)',
    wrong: [{ formula: '=IF(C2>=B4,B5,0)', say: 'Filled right, B4 and B5 become C4 and C5, which are empty. Anchor the inputs: $B$4 and $B$5.' }, { formula: '=IF(C$2>=2030,30000,0)', say: 'The start year and the rent are typed into the formula, so a change in B4 or B5 never reaches it.' }, { formula: '=IF(C$2>$B$4,$B$5,0)', say: 'The lease starts in 2030, so 2030 must carry the rent: use >=, not >.' }],
    solution: '<x>=IF(C$2>=$B$4,$B$5,0)</x>: 0 in 2028 and 2029, then 30,000 from 2030. Change the start year in B4 and the rent moves with it, without editing a formula.',
  },
  {
    id: 'f07-fn-2', lesson: 'modelling-principles', type: 'mc', kind: 'applied',
    prompt: 'Marlow’s café will open on 1 September 2028. Which model design lets the opening date change without editing formulas?',
    options: ['Typing the café’s 2028 figures into each row by hand', 'A months-open input row multiplied into every café line', 'A separate worksheet for the café that is copied in when it opens', 'Leaving the café out until it has a year of actual results'],
    answer: 1,
    feedback: { 0: 'Typed figures do not move when the date does.', 2: 'Copies drift; the date would still be buried in them.', 3: 'Then the forecast ignores a decision already made.' },
    solution: 'A months-open row (4 in 2028, 12 after) carries the date into every café line; change the input and they all follow.',
  },
  {
    id: 'f07-fn-3', lesson: 'setting-up-the-history', type: 'num', kind: 'numerical',
    prompt: 'Marlow’s 2027 cost of goods was $410,000, covering plants and its small café. The café’s food cost was 30% of its $90,000 of sales. Plant sales were $640,000. What was the plants’ cost share, as a percentage?',
    answer: 59.84, check: () => (410000 - 0.30 * 90000) / 640000 * 100, unit: '%', places: 2, tol: 0.05,
    wrong: [{ value: 410000 / (640000 + 90000) * 100, say: 'That blends the café into the plants’ cost share. Take the café’s cost out first.' }],
    solution: 'Café cost 0.30 × 90,000 = 27,000; plants 410,000 − 27,000 = 383,000; 383,000 ÷ 640,000 = 59.84%.',
  },
  {
    id: 'f07-fn-5', lesson: 'revenue-and-cost-forecasts', type: 'num', kind: 'numerical',
    prompt: 'Marlow’s staff cost $210,000 last year, and pay rises 2.5% a year. From the second forecast year it also employs a greenhouse manager at a fixed $38,000 a year, with no pay rise during the forecast. What are staff costs in the third forecast year?',
    answer: Math.round(210000 * 1.025 ** 3 + 38000), check: () => 210000 * 1.025 ** 3 + 38000, unit: '$', places: 0, tol: 1,
    wrong: [{ value: Math.round(210000 * 1.025 ** 3), say: 'The manager joins from the second year: add the step cost.' }],
    solution: `210,000 × 1.025³ = ${Math.round(210000 * 1.025 ** 3).toLocaleString('en-US')}; plus the manager’s 38,000 = ${Math.round(210000 * 1.025 ** 3 + 38000).toLocaleString('en-US')} dollars.`,
  },
  {
    id: 'f07-fn-6', lesson: 'revenue-and-cost-forecasts', type: 'mc', kind: 'applied',
    prompt: 'Marlow forecasts its greenhouse heating, a fixed cost, as 3% of sales. Sales are forecast to grow 20% over three years. What does that do to the forecast margin?',
    options: ['It understates the margin’s rise as fixed costs are spread over more sales', 'It overstates profit, because heating will rise faster than sales once the glasshouses are full', 'Nothing, because 3% of sales and a fixed amount are the same thing', 'It makes the heating cost fall as sales grow over the three years'],
    answer: 0,
    feedback: { 1: 'If heating is fixed, it rises less than sales, not more.', 2: 'They agree only in the base year.', 3: 'At 3% of sales it rises with sales.' },
    solution: 'A fixed cost forecast as a share of sales grows with sales, so the margin stays flat when it would really improve.',
  },
  {
    id: 'f07-fn-7', lesson: 'revenue-and-cost-forecasts', type: 'num', kind: 'numerical',
    prompt: `In 2030 Lantern’s Cold Brew sells at a net $${A.coldBrew.netPrice} a can and each can costs $${A.coldBrew.costPerCan.toFixed(2)} to make. Promotion, the grocers’ listing fee and the brand manager cost $${f0(F.coldBrewFixed[2])} whatever the volume. How many cans must Cold Brew sell in 2030 to cover those fixed costs?`,
    answer: cbBreakEven, check: () => F.coldBrewFixed[2] / (A.coldBrew.netPrice - A.coldBrew.costPerCan), unit: '', places: 0, tol: 1,
    wrong: [{ value: Math.ceil(F.coldBrewFixed[2] / A.coldBrew.netPrice), say: 'Each can brings in its price but also costs money to make: divide the fixed costs by the margin on a can, not by the price.' }],
    solution: `Margin on a can ${A.coldBrew.netPrice} − ${A.coldBrew.costPerCan.toFixed(2)} = ${cbMargin.toFixed(4)}; ${f0(F.coldBrewFixed[2])} ÷ ${cbMargin.toFixed(4)} = ${(F.coldBrewFixed[2] / cbMargin).toFixed(1)}, so ${f0(cbBreakEven)} cans. The plan’s ${f0(A.coldBrew.cans[2])} cans are ${(A.coldBrew.cans[2] / cbBreakEven).toFixed(1)} times that.`,
  },
  // ---------------------------------------------------------------- module 2
  {
    id: 'f07-fn-23', lesson: 'working-capital-and-capex', type: 'mc', kind: 'conceptual',
    prompt: 'Marlow’s modeller forecasts inventory as 60 days of sales instead of 60 days of cost of goods sold. What does that do to the forecast?',
    options: ['It overstates inventory, because stock is held at cost, not at selling price', 'Nothing, because sales and cost of goods grow at the same rate', 'It understates inventory, because sales are smaller than the cost of goods sold', 'It moves inventory from current assets into non-current assets'],
    answer: 0,
    feedback: { 1: 'Growing at the same rate does not make the levels equal: sales include the margin.', 2: 'Sales are larger than cost of goods by the gross margin.', 3: 'The driver changes the amount, not where inventory sits on the balance sheet.' },
    solution: 'Inventory is held at cost, so its days are measured against cost of goods sold. Using sales adds the margin to every unit held and overstates the cash tied up in stock.',
  },

  {
    id: 'f07-fn-9', lesson: 'working-capital-and-capex', type: 'num', kind: 'numerical',
    prompt: 'Marlow’s net property and equipment is $180,000 at the start of the year. It builds a $48,000 glasshouse, in use from 1 April and depreciated over 20 years, and its other assets depreciate by $15,000. What is net property and equipment at the year end?',
    answer: 211200, check: () => 180000 + 48000 - (48000 / 240 * 9 + 15000), unit: '$', places: 0, tol: 1,
    solution: 'Glasshouse depreciation 48,000 ÷ 240 × 9 = 1,800; total 16,800; 180,000 + 48,000 − 16,800 = 211,200 dollars.',
  },
  {
    id: 'f07-fn-24', lesson: 'debt-schedules', type: 'mc', kind: 'conceptual',
    prompt: 'Lantern’s debt schedule splits each loan’s year-end balance into the principal due within the next year and the rest. Why does the split matter to Coastline’s current-ratio covenant?',
    options: ['The principal due within a year is a current liability, so it lowers the current ratio', 'The split changes the interest the model charges in the next year', 'Only the long-term part counts as debt when the bank tests the covenant', 'The split matters only for the tax deduction on the interest'],
    answer: 0,
    feedback: { 1: 'Interest depends on the balance outstanding, however it is split.', 2: 'The covenant’s current liabilities include the current portion; that is why it matters.', 3: 'Tax is unaffected; the split is a balance sheet classification.' },
    solution: 'Next year’s principal is a current liability: the bigger it is, the lower the current ratio. That is why a larger term loan helps the covenant by less than its full amount.',
  },

  {
    id: 'f07-fn-12', lesson: 'debt-schedules', type: 'mc', kind: 'conceptual',
    prompt: 'Marlow’s glasshouse loan charges interest for the twelve months to each 1 July and is paid on that date. Why does Marlow’s model show interest payable at 31 December?',
    options: ['Interest for July to December has been charged as an expense but not yet paid', 'The bank requires the coming year’s interest to be paid in advance each December', 'Interest is always settled at the calendar year end, whatever the loan says', 'The model brings July’s payment forward into this year to be prudent'],
    answer: 0,
    feedback: { 1: 'Paying in advance would create a prepayment, an asset, not a liability.', 2: 'The loan agreement sets the payment dates; the model follows them.', 3: 'The payment stays in July; what the model records is the cost already incurred.' },
    solution: 'Interest builds up with time. By 31 December six months have been charged as an expense but will be paid only on 1 July, so they sit in current liabilities as interest payable.',
  },
  {
    id: 'f07-fn-13', lesson: 'debt-schedules', type: 'num', kind: 'applied',
    prompt: 'Marlow starts the year with $20,000 drawn on a $50,000 line of credit and keeps at least $15,000 of cash. Before the line moves, its year-end cash would be −$22,000. What funding gap should the model show?',
    answer: 7000, check: () => Math.max(0, 20000 + 15000 + 22000 - 50000), unit: '$', places: 0, tol: 1,
    wrong: [{ value: 0, say: 'The $20,000 already drawn counts against the limit: the line would have to reach 20,000 + 15,000 + 22,000 = 57,000.' }, { value: 57000, say: 'That is what the line would need to be. It stops at its $50,000 limit; the gap is the rest.' }, { value: 37000, say: 'That is the extra the year needs. Add the $20,000 already drawn and compare the total with the limit.' }],
    solution: 'The line would need to reach 20,000 + 15,000 − (−22,000) = 57,000. It is capped at 50,000, so the model shows a 7,000 funding gap in its own row: Marlow needs more financing or less spending.',
  },
  {
    id: 'f07-fn-14', lesson: 'linking-the-statements', type: 'num', kind: 'numerical',
    prompt: 'Marlow made a tax loss of $50,000 in 2028, then pre-tax profits of $30,000 in 2029 and $45,000 in 2030. Losses are carried forward in full and the tax rate is 25%. What is Marlow’s tax for 2030?',
    answer: 6250, check: () => 0.25 * Math.max(0, 45000 - Math.max(0, 50000 - 30000)), unit: '$', places: 0, tol: 1,
    wrong: [{ value: 11250, say: 'Only $30,000 of the loss was used in 2029; the other $20,000 is carried into 2030.' }, { value: 0, say: 'The loss is used up in order: $30,000 of it against 2029’s profit leaves $20,000 for 2030, less than 2030’s profit.' }],
    solution: '2029: the loss covers all 30,000 of profit, so no tax, and 20,000 of loss is left. 2030: 25% × (45,000 − 20,000) = 6,250 dollars.',
  },
  {
    id: 'f07-fn-15', lesson: 'linking-the-statements', type: 'num', kind: 'numerical',
    prompt: `Lantern’s model shows cash of $${f0(R[1].cash)} at the end of 2029 and $${f0(R[2].cash)} at the end of 2030. In 2030 operating cash flow is $${f0(R[2].cfo)} and investing cash flow −$${f0(-R[2].cfi)}. What is 2030’s financing cash flow? Give a net outflow as a negative number.`,
    answer: Math.round(R[2].cff), check: () => Math.round(R[2].cash) - Math.round(R[1].cash) - Math.round(R[2].cfo) + Math.round(-R[2].cfi), unit: '$', places: 0, tol: 2,
    wrong: [{ value: -Math.round(R[2].cff), say: 'Cash rose by less than operating and investing cash flow together would add, so financing took money out: the answer is negative.' }],
    solution: `Change in cash ${f0(R[2].cash)} − ${f0(R[1].cash)} = ${f0(R[2].cash - R[1].cash)}; financing = ${f0(R[2].cash - R[1].cash)} − ${f0(R[2].cfo)} + ${f0(-R[2].cfi)} = ${f0(R[2].cff)} dollars: repayments and the dividend.`,
  },
  {
    id: 'f07-fn-16', lesson: 'linking-the-statements', type: 'mc', kind: 'applied',
    prompt: 'Marlow’s current ratio is about 1.1, against a covenant of 1.2. To lift it at the year end, Marlow considers delaying a $15,000 glasshouse repair into the next year. Why can that help where drawing on its line of credit cannot?',
    options: ['Cash stays higher with no new current liability', 'Repairs are not counted in any financial statement', 'Delaying spending always raises next year’s profit by the same amount', 'The line of credit is not allowed to be drawn at a year end'],
    answer: 0,
    feedback: { 1: 'A repair is an expense or capital spending; it appears.', 2: 'It moves the cost, it does not remove it.', 3: 'Lines can be drawn at any time; drawn amounts are current liabilities.' },
    solution: 'Spending less keeps cash (a current asset) up without adding to current liabilities, unlike short-term borrowing.',
  },
  // ---------------------------------------------------------------- module 3
  {
    id: 'f07-fn-17', lesson: 'dcf-model', type: 'num', kind: 'numerical',
    prompt: 'Marlow’s forecast free cash flow in its third year is $60,000 and its WACC is 12%. By how much does the present value of that cash flow rise if it is treated as arriving in the middle of the year rather than at the end?',
    answer: Math.round(pvMid - pvEnd), check: () => 60000 / 1.12 ** 2.5 - 60000 / 1.12 ** 3, unit: '$', places: 0, tol: 1,
    wrong: [{ value: Math.round(60000 / 1.12 ** 2 - pvEnd), say: 'The mid-year convention moves the cash half a year earlier, to 2.5 years, not a whole year.' }],
    solution: `60,000 ÷ 1.12^2.5 = ${f0(pvMid)} and 60,000 ÷ 1.12³ = ${f0(pvEnd)}: ${f0(pvMid - pvEnd)} dollars more, about ${((pvMid / pvEnd - 1) * 100).toFixed(1)}%, half a year at 12%.`,
  },
  {
    id: 'f07-fn-25', lesson: 'dcf-model', type: 'mc', kind: 'conceptual',
    prompt: 'A modeller values a business at 31 December 2027 and subtracts the net debt his forecast shows for 31 December 2032 to reach the equity value. What is wrong?',
    options: ['Net debt must be measured at the valuation date, before the forecast’s repayments', 'Nothing: the latest net debt in the forecast is the best estimate of what the business owes', 'Net debt should be left out, because free cash flow to the firm is after interest', 'He should subtract the average net debt over the five forecast years, to smooth the repayments'],
    answer: 0,
    feedback: { 1: 'The repayments between the two dates come out of the free cash flows being valued; using the 2032 balance counts them twice.', 2: 'FCFF is before interest; that is why debt is subtracted at the end.', 3: 'An average mixes dates and still counts part of the repayments twice.' },
    solution: 'Enterprise value is a value at the valuation date, so the claims subtracted from it must be measured then: the debt and cash at 31 December 2027.',
  },

  {
    id: 'f07-fn-26', lesson: 'dcf-model', type: 'mc', kind: 'applied',
    prompt: 'Marlow’s DCF has a terminal value of $2,400,000 at the end of its forecast, when its EBITDA is $200,000. Listed garden-centre chains (fictional comparables) trade at about 9 times EBITDA. What should the modeller conclude?',
    options: ['The terminal value implies 12 times EBITDA, above listed peers: test the growth and discount rate', 'The terminal value implies 12 times EBITDA, so Marlow is worth more than the listed chains', 'The terminal value implies 8.3% of EBITDA, so it is far too low', 'Nothing: an implied multiple cannot be compared with traded multiples'],
    answer: 0,
    feedback: { 1: 'A small private business would normally be valued below listed chains; a higher multiple is a warning, not a finding.', 2: 'The multiple is the terminal value divided by EBITDA: 2,400,000 ÷ 200,000 = 12.', 3: 'That comparison is exactly what the implied multiple is for: a sense check.' },
    solution: '2,400,000 ÷ 200,000 = 12 times EBITDA, above the 9 times listed chains fetch and well above what a small private business would. The long-run growth or the discount rate behind the terminal value is probably too generous.',
  },
  {
    id: 'f07-fn-28', lesson: 'dcf-model', type: 'num', kind: 'numerical',
    prompt: 'In the last year of Marlow’s forecast, NOPAT is $150,000, depreciation $30,000 and capital spending $90,000, including a one-off $60,000 rebuild of its oldest glasshouse. Operating working capital rose by $1,000 in the year, to $40,000. Long-run growth is 2% and the WACC 10%. Using a normalised first year after the forecast, what is the terminal value at the end of the forecast?',
    answer: Math.round(mgTv), check: () => (150000 * 1.02 - 0.02 * 40000) / (0.10 - 0.02), unit: '$', places: 0, tol: 1,
    wrong: [{ value: Math.round(mgRawTv), say: 'That grows the last year’s free cash flow, one-off rebuild and all. Normalise first: capital spending equal to depreciation, NOPAT grown 2%, working capital growing 2%.' }, { value: Math.round(150000 * 1.02 / 0.08), say: 'Growing sales need more working capital too: take 2% of the $40,000, $800, off the normalised cash flow.' }, { value: Math.round((150000 - 800) / 0.08), say: 'The normalised year is the year after the forecast: grow NOPAT by 2% first.' }],
    solution: `Normalised year: capital spending equals depreciation, so FCFF = 150,000 × 1.02 − 0.02 × 40,000 = 152,200. Terminal value = 152,200 ÷ (0.10 − 0.02) = ${f0(mgTv)} dollars.`,
  },
  {
    id: 'f07-fn-29', lesson: 'dcf-model', type: 'num', kind: 'applied',
    prompt: 'An investor offers Marlow’s owners $150,000 for 30% of the company, paid in as new shares. Marlow’s DCF values its equity, before any new money, at $600,000. If the owners hold out for a deal priced at their DCF value, what stake should the $150,000 buy, as a percentage?',
    answer: 20, check: () => 150000 / (600000 + 150000) * 100, unit: '%', places: 1, tol: 0.05,
    wrong: [{ value: 25, say: 'The investor’s stake is a share of the post-money value, which includes its own $150,000: divide by 600,000 + 150,000.' }, { value: 30, say: 'That is the offer. At 30% the pre-money value is only 500,000 − 150,000 = 350,000, well below the DCF.' }],
    solution: 'The offer implies a post-money value of 150,000 ÷ 0.30 = 500,000 and a pre-money value of 350,000, well below the DCF’s 600,000. Priced at the DCF value, post-money would be 600,000 + 150,000 = 750,000, so $150,000 buys 150,000 ÷ 750,000 = 20%.',
  },

  {
    id: 'f07-fn-20', lesson: 'scenarios-and-sensitivity', type: 'num', kind: 'numerical',
    prompt: `With a $70,000 term loan, Lantern’s current ratio at the end of 2028 is ${s70.ratios[0].toFixed(2)}. By how many points of ratio does it fall short of the 1.2 covenant?`,
    answer: Math.round((1.2 - s70.ratios[0]) * 100) / 100, check: () => 1.2 - s70.ratios[0], unit: '', places: 2, tol: 0.006,
    solution: `1.2 − ${s70.ratios[0].toFixed(2)} = ${(1.2 - s70.ratios[0]).toFixed(2)}: closer than with $60,000, but still a breach.`,
  },
  {
    id: 'f07-fn-27', lesson: 'scenarios-and-sensitivity', type: 'mc', kind: 'conceptual',
    prompt: 'Marlow’s adviser weights its base case at 70% and a downturn at 30% and reports an expected current ratio of 1.25 against a 1.2 covenant, although the downturn case alone shows 1.05. What is wrong with presenting it that way?',
    options: ['A covenant holds or it does not; the average hides the downturn’s breach', 'The probabilities should be equal, so the expected ratio should be a simple average', 'Expected values may be used only for discount rates, not for ratios', 'Nothing: 1.25 is above 1.2, so the covenant is safe'],
    answer: 0,
    feedback: { 1: 'Any weights would still blend a pass with a breach.', 2: 'Expected values can be calculated for anything; the problem is what they hide.', 3: 'In the downturn the covenant breaks; the average does not change that.' },
    solution: 'Probability weighting suits an investor comparing outcomes on one scale. A lender needs the downside on its own: show the scenarios side by side and the stress point, not an average of a pass and a breach.',
  },

  {
    id: 'f07-fn-22', lesson: 'model-review-and-presentation', type: 'mc', kind: 'applied',
    prompt: 'Marlow’s balance check is zero in the first forecast year, then +2,000, +4,000, +6,000 in the next three. Its glasshouse loan repays $2,000 of principal a year from the second year. What is the likely error?',
    options: ['Dividends are deducted twice', 'The repayments reduce the loan but never leave cash', 'The opening balance sheet does not balance at the start of the model', 'Depreciation on the glasshouse is not charged in the first year'],
    answer: 1,
    feedback: { 0: 'That would make equity too low by the dividends, not track the repayments.', 2: 'An opening error would show in the opening column and stay constant.', 3: 'That would affect one year, not grow by $2,000 a year.' },
    solution: 'A positive check means assets exceed liabilities and equity. Growing by $2,000 a year from the second year, it matches the repayments: the loan balance falls each year, but the cash paid out is missing from financing cash flow, so cash (an asset) stays too high. Add the repayment to the cash flow statement.',
  },
];
