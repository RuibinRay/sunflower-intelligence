// assess-diagnostic.js — F07 diagnostic: what a student already knows about building, linking and using a model.
// Ten items across the three modules; `route` suggests where to start. Quayside Books and its figures are fictional and
// introduced here. No hints; solutions on review.
export const items = [
  {
    id: 'f07-dg-1', lesson: 'modelling-principles', type: 'mc', kind: 'conceptual',
    prompt: 'Quayside Books (fictional) wants a model to decide whether to open a second shop. What should its builder settle first?',
    options: ['Which colour to use for input cells', 'The decision and the outputs that would inform it', 'How many years of history to type in before starting', 'Whether to use one worksheet or several, and how to name the tabs'],
    answer: 1,
    feedback: { 0: 'Conventions matter, but only once you know what the model is for.', 2: 'History comes later; first decide what the model must answer.', 3: 'Layout follows from the outputs and calculations needed.' },
    solution: 'Plan backwards from the decision: the outputs it needs, then the calculations, then the inputs. Build in the other direction.',
  },
  {
    id: 'f07-dg-2', lesson: 'modelling-principles', type: 'fill', kind: 'conceptual',
    prompt: 'Complete the rule for a forecast row.',
    text: 'Each forecast cell in a row holds [[0]] formula, and refers to assumptions in [[1]] cells rather than typing them in.',
    blanks: [{ options: ['a different', 'the same'], answer: 1 }, { options: ['input', 'output'], answer: 0 }],
    solution: 'One formula per row, filled across, referring to input cells: checking one cell checks the row.',
  },
  {
    id: 'f07-dg-3', lesson: 'setting-up-the-history', type: 'num', kind: 'numerical',
    prompt: 'Quayside’s reported EBITDA last year was $64,000, after a one-off $11,000 cost of moving premises. What is its normalised EBITDA?',
    answer: 75000, check: () => 64000 + 11000, unit: '$', places: 0, tol: 1,
    wrong: [{ value: 53000, say: 'A one-off cost is added back to normalise, not subtracted again.' }],
    solution: '64,000 + 11,000 = 75,000 dollars.',
  },
  {
    id: 'f07-dg-11', lesson: 'revenue-and-cost-forecasts', type: 'num', kind: 'numerical',
    prompt: 'Quayside will open a café in its shop on 1 October. The café’s own first year, October to September, is forecast to sell $96,000. The model runs in calendar years. How much café revenue belongs in the opening calendar year?',
    answer: 24000, check: () => 96000 * 3 / 12, unit: '$', places: 0, tol: 1,
    wrong: [{ value: 96000, say: 'That is the café’s whole first year; only October to December fall in the opening calendar year.' }, { value: 72000, say: 'That is the nine months from January to September, which fall in the next calendar year.' }],
    solution: 'October to December is 3 of the café’s first 12 months: 96,000 × 3 ÷ 12 = 24,000 dollars. The other 72,000 belongs to the next calendar year.',
  },

  {
    id: 'f07-dg-5', lesson: 'working-capital-and-capex', type: 'num', kind: 'numerical',
    prompt: 'Quayside’s cost of goods sold is $292,000 a year and it holds 75 days of stock. What inventory should the model show?',
    answer: 60000, check: () => 292000 * 75 / 365, unit: '$', places: 0, tol: 1,
    solution: '292,000 × 75 ÷ 365 = 60,000 dollars.',
  },
  {
    id: 'f07-dg-6', lesson: 'debt-schedules', type: 'mc', kind: 'conceptual',
    prompt: 'In a model, what is the job of a revolving line of credit?',
    options: ['To pay the dividends each year', 'To balance the cash: drawn to a minimum cash balance, repaid when cash allows', 'To record the interest on every other loan', 'To finance capital spending at a fixed rate over many years, repaid in equal monthly payments'],
    answer: 1,
    feedback: { 0: 'Dividends are a financing outflow decided separately.', 2: 'Each loan carries its own interest.', 3: 'Long-lived assets are usually financed by term loans.' },
    solution: 'The revolver absorbs whatever the other flows leave: it draws to keep cash at the minimum and repays when cash is spare, within its limit.',
  },
  {
    id: 'f07-dg-12', lesson: 'linking-the-statements', type: 'mc', kind: 'applied',
    prompt: 'Quayside’s forecast balance check (assets − liabilities − equity) reads +8,000 in the year its inventory rose by $4,000, and stays at +8,000 in every year after. What is the most likely error?',
    options: ['The inventory increase was added, not subtracted, in operating cash flow', 'The inventory was left off the balance sheet altogether', 'Dividends were never deducted from retained earnings in the forecast years', 'Depreciation was added back twice in operating cash flow'],
    answer: 0,
    feedback: { 1: 'Leaving stock off the balance sheet would make assets too low: the check would be negative.', 2: 'That would make the check negative and grow with each year’s dividends.', 3: 'That would grow by each year’s depreciation, not stay the same.' },
    solution: 'A difference of twice an item suggests a sign error. Adding the 4,000 increase instead of subtracting it overstates cash by 8,000; the cash carries forward, so the check stays at +8,000.',
  },

  {
    id: 'f07-dg-13', lesson: 'dcf-model', type: 'num', kind: 'numerical',
    prompt: 'A DCF values Quayside’s operations at an enterprise value of $900,000. Its free cash flow is calculated after paying rent on its shop leases. At the valuation date it owes $150,000 on loans, holds $30,000 of cash and shows $200,000 of lease liabilities. What is its equity value?',
    answer: 780000, check: () => 900000 - (150000 - 30000), unit: '$', places: 0, tol: 1,
    wrong: [{ value: 580000, say: 'The rent is already deducted in the free cash flow; subtracting the lease liabilities too counts the leases twice.' }, { value: 750000, say: 'Cash belongs to the shareholders: subtract net debt (loans less cash), not the loans alone.' }],
    solution: 'Net debt is 150,000 − 30,000 = 120,000; the leases stay out because their cost is already in the cash flows. 900,000 − 120,000 = 780,000 dollars.',
  },

  {
    id: 'f07-dg-14', lesson: 'scenarios-and-sensitivity', type: 'mc', kind: 'applied',
    prompt: 'Quayside’s lender wants the smallest loan for which the current-ratio covenant holds at every one of five year ends. Excel’s Goal Seek changes one input to make one cell equal one value. How should the modeller find the loan?',
    options: ['Try the midpoint of a failing and a passing loan, keep the half that holds the answer, and repeat', 'Goal Seek the first year’s ratio to the limit, because the first year always binds', 'Goal Seek each year’s ratio separately and add the five loans together', 'Raise the loan in $10,000 steps and report the first amount that passes'],
    answer: 0,
    feedback: { 1: 'Not necessarily: a bigger loan also adds to next year’s principal, and a later year can be the one that binds.', 2: 'One loan must pass every year; adding five answers has no meaning.', 3: 'That brackets the answer but leaves it up to $10,000 too high; halving the bracket finishes the job.' },
    solution: 'The target is a condition across all five years, not one cell reaching one value, so search: bracket the answer between a failing and a passing loan and halve the range until it is as narrow as needed.',
  },

  {
    id: 'f07-dg-15', lesson: 'model-review-and-presentation', type: 'multi', kind: 'conceptual',
    prompt: 'A model passes all of its integrity checks. Which of these does that establish? Select all that apply.',
    options: ['Assets equal liabilities plus equity in every year', 'Closing cash in the cash flow statement equals cash on the balance sheet', 'Retained earnings roll forward with profit and dividends', 'No forecast row contains a typed-in number among its formulas', 'The growth and cost assumptions are reasonable'],
    answer: [0, 1, 2],
    feedback: { 3: 'A typed number can still balance; spotting it is the consistency layer’s job.', 4: 'A model can balance on an impossible forecast; that is the reasonableness layer’s job.' },
    solution: 'Integrity checks prove the statements tie together: the balance check, the cash link and the retained earnings roll-forward. Typed numbers (consistency) and realistic assumptions (reasonableness) need their own layers of review.',
  },

];

/** Start at module 2 or 3 when the items for the earlier modules are answered well. */
export const route = [
  { module: 2, ifAtLeast: 0.8 },
  { module: 3, ifAtLeast: 0.8 },
];
