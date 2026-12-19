// assess-m2.js — F07 module 2 test: The three statements (working-capital-and-capex, debt-schedules,
// linking-the-statements). No hints; full solutions shown on review. Larkspur Pottery Studio and its figures are
// fictional and introduced here; the Lantern items ask new questions of case.js's model.
import { MODEL as M, OPENING as O, TERM_LOAN as T } from './case.js?v=48';

const R = M.rows;

export const items = [
  {
    id: 'f07-m2-1', lesson: 'working-capital-and-capex', type: 'num', kind: 'numerical',
    prompt: 'Larkspur Pottery Studio (fictional) sells to galleries on invoice and to walk-in customers by card. Next year it expects $146,000 of gallery sales and $219,000 of walk-in sales. Galleries pay in 40 days. What receivables should the model forecast at the year end?',
    answer: 16000, check: () => 146000 * 40 / 365, unit: '$', places: 0, tol: 1,
    wrong: [{ value: (146000 + 219000) * 40 / 365, say: 'Card sales are paid on the day: only the gallery sales leave receivables.' }],
    solution: '146,000 × 40 ÷ 365 = 16,000 dollars.',
  },
  {
    id: 'f07-m2-2', lesson: 'working-capital-and-capex', type: 'mc', kind: 'conceptual',
    prompt: 'On 1 December Larkspur pays $3,600 for twelve months of kiln servicing. What should its model show for the year ending 31 December?',
    options: ['A $300 expense and a $3,300 prepaid expense, a current asset', 'A $3,600 expense, because the cash has already been paid', 'Capital spending of $3,600, depreciated over the next year', 'Nothing until the twelve months of servicing start in January'],
    answer: 0,
    feedback: { 1: 'Only December’s servicing has been used; the rest is paid for but not yet received.', 2: 'Servicing is an operating cost, not a long-lived asset.', 3: 'The cash left in December, and one month of servicing has been used.' },
    solution: 'One month of the twelve is this year’s cost: 3,600 ÷ 12 = 300. The other 3,300 is paid ahead, an asset in operating working capital until it is used.',
  },
  {
    id: 'f07-m2-3', lesson: 'working-capital-and-capex', type: 'mc', kind: 'applied',
    prompt: 'Lantern’s operating working capital rises by about $6,200 in 2029. Where does that appear in the model?',
    options: ['As a $6,200 deduction in 2029’s operating cash flow', 'As extra revenue in 2029 of about $6,200', 'As an investing cash outflow alongside capital spending', 'Nowhere: working capital is a balance sheet item only'],
    answer: 0,
    feedback: { 1: 'Working capital changes cash, not revenue.', 2: 'Working capital belongs to operating cash flow; investing is for long-lived assets.', 3: 'Its change runs through the cash flow statement; that is how the balance sheet stays balanced.' },
    solution: 'More receivables and stock than suppliers’ credit ties up cash: the increase is subtracted in operating cash flow.',
  },
  {
    id: 'f07-m2-4', lesson: 'debt-schedules', type: 'mc', kind: 'conceptual',
    prompt: 'Larkspur repays a kiln loan in equal monthly payments over three years. Why does the principal due within the next year, the current portion, grow from one year end to the next?',
    options: ['Interest falls with the balance, so more of each payment repays principal', 'The bank raises the monthly payment each year so that the loan is cleared on time', 'Interest is charged on the original amount, so payments grow over the loan', 'The current portion is the whole balance from the first year end onwards'],
    answer: 0,
    feedback: { 1: 'The payments are equal throughout; it is their split that changes.', 2: 'Interest is charged on the balance outstanding, which falls with each payment.', 3: 'Only the next twelve months’ principal is current; the rest is long-term.' },
    solution: 'Each payment covers the month’s interest on what is still owed, and the rest repays principal. As the balance falls, interest falls and principal rises, so each year’s twelve payments repay more principal than the last.',
  },
  {
    id: 'f07-m2-5', lesson: 'debt-schedules', type: 'num', kind: 'numerical',
    prompt: 'A business begins the year with $8,000 drawn on a $25,000 line of credit and wants $10,000 of cash at the year end. Before the line moves, cash would end at $26,500. What is the line’s balance at the year end?',
    answer: 0, check: () => Math.min(25000, Math.max(0, 8000 + 10000 - 26500)), unit: '$', places: 0, tol: 0.5,
    wrong: [{ value: -8500, say: 'A line of credit cannot go below zero: the spare cash repays it in full and the rest stays as cash.' }],
    solution: 'max(0, 8,000 + 10,000 − 26,500) = 0: the line is repaid in full and cash ends at 26,500 − 8,000 = 18,500.',
  },
  {
    id: 'f07-m2-6', lesson: 'debt-schedules', type: 'num', kind: 'numerical',
    prompt: `Coastline’s term loan has ${T.rows.length} monthly payments of $${T.pay.toFixed(2)}. How much interest does Lantern pay over the whole life of the $60,000 loan?`,
    answer: Math.round(T.pay * 60 - 60000), check: () => T.pay * 60 - 60000, unit: '$', places: 0, tol: 1,
    solution: `60 × ${T.pay.toFixed(2)} − 60,000 = ${Math.round(T.pay * 60 - 60000).toLocaleString('en-US')} dollars of interest.`,
  },
  {
    id: 'f07-m2-7', lesson: 'debt-schedules', type: 'mc', kind: 'conceptual',
    prompt: 'A modeller charges interest on the average of the line of credit’s opening and closing balances, and Excel warns of a circular reference. Which fix keeps the model loop-free?',
    options: ['Charge interest on the opening balance', 'Turn on iterative calculation and ignore the warning', 'Type the year’s interest in as a number', 'Remove the line of credit from the model'],
    answer: 0,
    feedback: { 1: 'Iteration hides the loop; the model becomes slow and harder to check.', 2: 'A typed number stops updating when anything changes.', 3: 'The line is the model’s balancing item; removing it breaks the cash.' },
    solution: 'The opening balance is known before the year’s cash is worked out, so nothing loops; the small cost in accuracy is stated in the model.',
  },
  {
    id: 'f07-m2-8', lesson: 'linking-the-statements', type: 'num', kind: 'numerical',
    prompt: `Lantern’s retained earnings were $${O.retained.toLocaleString('en-US')} at the end of 2027. Its net income is $${Math.round(R[0].netIncome).toLocaleString('en-US')} in 2028, $${Math.round(R[1].netIncome).toLocaleString('en-US')} in 2029 and $${Math.round(R[2].netIncome).toLocaleString('en-US')} in 2030; the only dividend in those years is $${Math.round(R[2].dividends).toLocaleString('en-US')}, paid in 2030. What are retained earnings at the end of 2030?`,
    answer: Math.round(R[2].retained), check: () => O.retained + Math.round(R[0].netIncome) + Math.round(R[1].netIncome) + Math.round(R[2].netIncome) - Math.round(R[2].dividends), unit: '$', places: 0, tol: 2,
    solution: `${O.retained.toLocaleString('en-US')} − ${Math.round(-R[0].netIncome).toLocaleString('en-US')} + ${Math.round(R[1].netIncome).toLocaleString('en-US')} + ${Math.round(R[2].netIncome).toLocaleString('en-US')} − ${Math.round(R[2].dividends).toLocaleString('en-US')} = ${Math.round(R[2].retained).toLocaleString('en-US')} dollars.`,
  },
  {
    id: 'f07-m2-9', lesson: 'linking-the-statements', type: 'mc', kind: 'applied',
    prompt: 'A model’s balance check (assets − liabilities − equity) is +4,000 in its first forecast year and in every year after, never changing. That year a $4,000 deposit paid to a landlord was added to the balance sheet as an asset. What is the most likely cause?',
    options: ['The deposit’s payment is missing from the cash flow statement', 'Depreciation was added back twice in operating cash flow', 'The opening retained earnings were typed in wrong', 'Dividends were not deducted from retained earnings'],
    answer: 0,
    feedback: { 1: 'That would make the check positive and growing every year.', 2: 'An opening error would appear in the opening column too.', 3: 'That would grow with each dividend, not appear once.' },
    solution: 'The deposit was added to assets, but the cash paid for it never left: there is no outflow in the cash flow statement, so cash is $4,000 too high and assets exceed liabilities and equity by $4,000. The difference appears in the year of the deposit and carries forward unchanged, the signature of a one-time item missing from one statement. Add the outflow and the check returns to zero.',
  },
  {
    id: 'f07-m2-10', lesson: 'linking-the-statements', type: 'mc', kind: 'applied',
    prompt: 'Larkspur’s covenant requires current assets of at least 1.3 times current liabilities. At the year end it expects current assets of $59,000 and current liabilities of $50,000. Which plan brings it to 1.3?',
    options: ['Defer $6,000 of equipment purchases into the next year', 'Draw $6,000 on its line of credit and hold it as cash', 'Borrow $6,000 for three years, repaid $2,000 a year, and hold the cash', 'Pay $6,000 of supplier invoices before the year end'],
    answer: 0,
    feedback: { 1: 'The line is a current liability too: 65,000 ÷ 56,000 = 1.16.', 2: 'The first $2,000 repayment is due within a year, a current liability: 65,000 ÷ 52,000 = 1.25. A longer loan or a larger one would be needed.', 3: 'Paying suppliers lowers both sides by $6,000: 53,000 ÷ 44,000 = 1.20, lower than before.' },
    solution: 'Keeping $6,000 of cash that would have gone on equipment raises current assets to 65,000 with current liabilities unchanged: 65,000 ÷ 50,000 = 1.30. Any borrowing adds its current portion to current liabilities, so it must be larger to do the same job.',
  },
];
