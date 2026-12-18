// video-plan.js — the plan for each finance lesson's video. Every lesson already has a generated video that narrates
// all of it (tools/study/video.mjs). This file plans the authored opening chapter that each one gets next: the
// moment from the lesson that is acted out on screen, and the stage visual (assets/js/study/video.js, VISUALS) it
// needs. A lesson counts as written when its <slug>.video.js exists. tools/study-video-plan.mjs turns this into
// FINANCE_VIDEO_PLAN.md with each video's length and chapters.
//
// Visuals: built = timeline. Planned, in the order they unlock the most lessons: growth (bars compounding or
// shrinking period by period), equation (two pans of the accounting equation kept level), ledger (an entry posting
// to T-accounts), bridge (a waterfall from one total to another), tree (a ratio split into its drivers), curve (a
// line or frontier traced point by point), payoff (option and project payoff lines).
export const VISUAL_KINDS = {
  timeline: 'Amounts on a dated line, moved one period at a time (built).',
  growth: 'Bars that compound or shrink period by period, with the factor on each step.',
  equation: 'Assets on one side, liabilities and equity on the other, kept level as each transaction lands.',
  ledger: 'A journal entry posting to T-accounts, then the balances carried to a trial balance.',
  bridge: 'A waterfall from one total to another (net income to cash, enterprise value to equity).',
  tree: 'A ratio split into its drivers, each branch lighting as it is computed.',
  curve: 'A line, curve or frontier traced point by point (yield curve, efficient frontier, NPV profile).',
  payoff: 'Payoff and profit lines that move as the inputs change.',
};

export const PLAN = {
  f00: {
    'finance-time-and-risk': { moment: 'Ana is offered $1,000 today or $1,000 in a year, then a risky $1,200: time and risk priced side by side.', visual: 'timeline' },
    'finance-accounting-economics': { moment: 'One year of Lantern seen three ways: accounting profit, operating cash flow and economic profit, from the same numbers.', visual: 'bridge' },
    'decision-principles': { moment: 'Six principles as six quick decisions Ana faces in one week, each settled by one rule.', visual: 'timeline' },
    'capital-and-liquidity': { moment: 'Lantern is profitable and nearly runs out of cash: current and quick ratios fall as payables come due.', visual: 'bridge' },
    'value-and-valuation-words': { moment: 'Market capitalisation becomes enterprise value: add debt, subtract cash, and the EV/EBITDA multiple appears.', visual: 'bridge' },
    'interest-and-inflation': { moment: 'Savings growing at 5% while prices grow at 3%: the real return is the gap, computed exactly.', visual: 'growth' },
    'financial-markets': { moment: 'Ana’s savings flow through a bank, a bond and a share into a business: the channels of the financial system.', visual: 'bridge' },
    'market-participants': { moment: 'One share order travels from a broker to an exchange to a market maker and a clearing house.', visual: 'timeline' },
    'governance-and-agency': { moment: 'A manager’s bonus rewards growth while owners want value: the agency cost measured in one project choice.', visual: 'payoff' },
  },
  f01: {
    'what-is-accounting': { moment: 'Ana’s shoebox of receipts becomes a set of records that a bank, an investor and the tax office each read differently.', visual: 'ledger' },
    'accounts-and-classifications': { moment: 'Twelve of Lantern’s items sorted into the five kinds of account, one by one.', visual: 'equation' },
    'accounting-equation': { moment: 'Five transactions land and the equation stays level every time.', visual: 'equation' },
    'debits-and-credits': { moment: 'The same transactions as debits and credits: which side each account grows on, and why.', visual: 'ledger' },
    'journal-entries': { moment: 'A week of Lantern’s transactions written as journal entries, each balanced before the next.', visual: 'ledger' },
    'general-ledger': { moment: 'The journal posts to the ledger: every line lands in its T-account and the balances build up.', visual: 'ledger' },
    'trial-balance': { moment: 'The balances listed, the columns added, and an error that a trial balance cannot catch.', visual: 'ledger' },
    'accrual-vs-cash': { moment: 'A catering job paid next month: cash basis and accrual basis tell two different stories about March.', visual: 'timeline' },
    'adjusting-entries': { moment: 'Month end: prepaid insurance used up, wages owed and revenue earned but not billed, each adjusted.', visual: 'ledger' },
    'financial-statements': { moment: 'The adjusted trial balance splits into the income statement, retained earnings and the balance sheet.', visual: 'bridge' },
    'closing-entries': { moment: 'Revenue and expense accounts emptied into retained earnings, ready for April.', visual: 'ledger' },
    'accounting-cycle': { moment: 'One month at Lantern from first transaction to closed books, the cycle drawn as it turns.', visual: 'timeline' },
  },
  f02: {
    'revenue-recognition': { moment: 'A bundled training contract split into its promises, with revenue recognised as each is delivered.', visual: 'timeline' },
    'inventory-and-cost-of-goods-sold': { moment: 'The same bean purchases costed by FIFO and by weighted average: two gross margins from one warehouse.', visual: 'bridge' },
    'income-statement': { moment: 'Revenue walks down the multi-step income statement to net income, one subtotal at a time.', visual: 'bridge' },
    'receivables-and-payables': { moment: 'An ageing schedule turns overdue invoices into an allowance for bad debts.', visual: 'bridge' },
    'long-lived-assets': { moment: 'An espresso machine depreciated three ways, then sold: the gain or loss on disposal.', visual: 'growth' },
    'balance-sheet-and-equity': { moment: 'Lantern’s classified balance sheet assembled section by section, and equity traced to its sources.', visual: 'equation' },
    'cash-flow-statement': { moment: 'Every cash movement of the year sorted into operating, investing and financing.', visual: 'bridge' },
    'indirect-method': { moment: 'Net income to operating cash flow: each adjustment added or subtracted on screen.', visual: 'bridge' },
    'linking-the-statements': { moment: 'One transaction followed through all three statements at once.', visual: 'bridge' },
    'gaap-and-ifrs': { moment: 'The same lease and the same inventory under US GAAP and IFRS, side by side.', visual: 'bridge' },
  },
  f04: {
    'simple-and-compound-interest': { moment: 'Simple and compound interest race for 30 years: interest on interest opens the gap.', visual: 'growth' },
    'effective-annual-rates': { moment: 'One quoted 12% compounded yearly, monthly and daily: three effective rates.', visual: 'growth' },
    'present-and-future-value': { moment: 'Lantern’s $10,000 repayment moved back to today one quarter at a time.', visual: 'timeline' },
    'discounting-cash-flows': { moment: 'A note’s coupons and principal each discounted to today and stacked into one price.', visual: 'timeline' },
    'annuities': { moment: 'The “0% interest” instalment plan: 24 payments discounted and compared with the cash price.', visual: 'timeline' },
    'perpetuities-and-growth': { moment: 'A payment that never stops still has a finite value: the shrinking discounted bars sum to C/(r − g).', visual: 'growth' },
    'loan-amortisation': { moment: 'Each payment split into interest and principal while the balance falls to zero.', visual: 'growth' },
    'inflation-and-real-returns': { moment: 'Nominal growth and price growth drawn together; the real return is what is left.', visual: 'growth' },
    'mortgages': { moment: 'Two mortgage offers, points paid up front, and the balance after five years.', visual: 'growth' },
  },
  f03: {
    'horizontal-analysis': { moment: 'Two years of statements laid side by side, each line’s change lit by size.', visual: 'bridge' },
    'common-size-statements': { moment: 'Every line divided by revenue: a small shop and a large chain become comparable.', visual: 'bridge' },
    'liquidity': { moment: 'Brightwater’s current, quick and cash ratios computed as the bank would.', visual: 'bridge' },
    'solvency-and-leverage': { moment: 'More debt lifts return on equity until interest cover breaks.', visual: 'curve' },
    'efficiency-and-working-capital': { moment: 'The cash conversion cycle: days of inventory plus days of receivables minus days of payables.', visual: 'timeline' },
    'return-on-assets-and-equity': { moment: 'Two businesses with the same profit and very different returns.', visual: 'tree' },
    'dupont-analysis': { moment: 'Return on equity split into margin, turnover and leverage, branch by branch.', visual: 'tree' },
    'cash-flow-and-earnings-quality': { moment: 'Profit rises while operating cash flow falls: the accruals that explain the gap.', visual: 'bridge' },
    'distress-scores': { moment: 'An Altman Z-score built term by term and placed in its zone.', visual: 'tree' },
    'benchmarking-and-annual-reports': { moment: 'Brightwater’s ratios set against its peers’ range, one ratio at a time.', visual: 'curve' },
  },
  f05: {
    'net-present-value': { moment: 'The cargo bike: savings discounted at 11% and set against the outlay, and the NPV rule decides.', visual: 'timeline' },
    'investment-criteria': { moment: 'The NPV profile crosses zero at the IRR; two projects cross each other at the crossover rate.', visual: 'curve' },
    'project-cash-flows': { moment: 'Incremental cash flows built year by year: tax, depreciation shield, working capital and salvage.', visual: 'bridge' },
    'choosing-between-projects': { moment: 'Two machines with different lives compared by equivalent annual cost.', visual: 'timeline' },
    'project-risk': { moment: 'The second kitchen’s NPV under best, base and worst cases, and its break-even sales.', visual: 'curve' },
    'cost-of-debt-and-equity': { moment: 'A bond’s yield and a share’s required return found from their prices.', visual: 'curve' },
    'weighted-average-cost-of-capital': { moment: 'Equity and debt costs blended by market weights, with the tax saving on interest.', visual: 'bridge' },
    'capital-structure': { moment: 'Leverage moves value: the tax shield gained against the expected cost of distress.', visual: 'curve' },
    'payout-policy': { moment: 'A dividend and a buyback of the same size: what each shareholder ends up with.', visual: 'bridge' },
    'financial-planning': { moment: 'Sales growth that needs external financing: the additional funds needed, computed.', visual: 'bridge' },
  },
  f06: {
    'shares-and-markets': { moment: 'An order book fills: bids, asks and the spread a trader pays.', visual: 'curve' },
    'bond-prices-and-yields': { moment: 'Yields rise and a bond’s price falls along its price–yield curve.', visual: 'curve' },
    'measuring-returns': { moment: 'Arithmetic and geometric averages of the same returns, and why they differ.', visual: 'growth' },
    'measuring-risk': { moment: 'A return distribution drawn from monthly data, with its standard deviation and tails.', visual: 'curve' },
    'diversification': { moment: 'Adding shares one at a time: portfolio risk falls to the market’s floor.', visual: 'curve' },
    'efficient-portfolios': { moment: 'The efficient frontier traced, then the capital market line from the risk-free rate.', visual: 'curve' },
    'capm-and-beta': { moment: 'Beta estimated from returns, then the required return read off the security market line.', visual: 'curve' },
    'funds-and-indexing': { moment: 'An index fund and an active fund compounded for 30 years: the cost of fees.', visual: 'growth' },
    'discounted-cash-flow-valuation': { moment: 'Brightcup’s free cash flows discounted and the terminal value added: a value per share.', visual: 'bridge' },
    'relative-valuation': { moment: 'Peers’ multiples applied to Brightcup, and the range of values they give.', visual: 'curve' },
    'fundamental-analysis': { moment: 'From industry to company to share price: a top-down research path.', visual: 'tree' },
  },
  f07: {
    'modelling-principles': { moment: 'One input changes and every year downstream updates, while a hard-coded cell stays frozen and is caught.', visual: 'timeline' },
    'setting-up-the-history': { moment: 'Reported 2027 EBITDA of $52,587 becomes the normalised $73,587, one labelled adjustment at a time.', visual: 'bridge' },
    'revenue-and-cost-forecasts': { moment: 'Six revenue lines stack into 2028’s total, then the EBITDA bridge shows Cold Brew’s launch dip.', visual: 'bridge' },
    'working-capital-and-capex': { moment: 'Sales grow and cash is tied up in receivables and inventory, day by day.', visual: 'bridge' },
    'debt-schedules': { moment: 'Coastline’s $60,000 loan amortising month by month, with interest and the year-end balance.', visual: 'growth' },
    'linking-the-statements': { moment: 'One forecast year closes: profit flows to equity, cash flow to the balance sheet, and the check reads zero.', visual: 'bridge' },
    'dcf-model': { moment: 'The model’s free cash flows discounted and summed into a value for Hollis Avery’s 30%.', visual: 'timeline' },
    'scenarios-and-sensitivity': { moment: 'The current ratio under base, slow-growth and late-kitchen scenarios against the 1.2 covenant line.', visual: 'curve' },
    'model-review-and-presentation': { moment: 'A reviewer’s checklist run over the model, each check turning from red to zero.', visual: 'tree' },
  },
  f08: {
    'why-firms-hedge': { moment: 'Lantern’s 2029 EBITDA swings with the price of coffee, then flattens at $81,093 once the price is fixed at $37.50.', visual: 'payoff' },
    'forwards-and-futures': { moment: 'A week of coffee settlement prices passes through the margin account, with a $750 call on day 2.', visual: 'timeline' },
    'pricing-by-no-arbitrage': { moment: 'Two routes to €38,000 on 31 March, a forward and a money-market hedge, arrive at the same $1.0905.', visual: 'bridge' },
    'swaps': { moment: 'Brightcup’s floating payments cancel against the swap, leaving a fixed 5.98% whatever the benchmark does.', visual: 'curve' },
    'options-payoffs': { moment: 'Lantern’s coffee bill under no hedge, the fixed price and the $40 cap, drawn as three payoff lines that cross at $36.30.', visual: 'payoff' },
    'put-call-parity': { moment: 'A call plus a deposit and a share plus a put pay the same at every price, so a $2.60 put leaves $0.48 on the table.', visual: 'payoff' },
    'binomial-pricing': { moment: 'Brightcup’s two-step tree filled in from the end, with the American put exercised early at the down node.', visual: 'tree' },
    'black-scholes-and-greeks': { moment: 'The call’s value curve above its payoff, with delta as its slope and the curve sinking towards the payoff as expiry nears.', visual: 'curve' },
    'hedging-with-derivatives': { moment: 'Risk left in Brightcup’s coffee bill traced against the hedge ratio, falling to its lowest at 0.57 and rising again at 1.', visual: 'curve' },
    'margin-leverage-and-short-selling': { moment: 'Brightcup falls month by month while Hollis’s margin shrinks twice as fast, until the $28 call.', visual: 'timeline' },
    'value-at-risk-and-stress-tests': { moment: 'Fifteen years of simulated months sorted into a histogram, the 5% tail shaded, then a stress scenario stepping past it.', visual: 'growth' },
  },
  f09: {
    'bond-features-and-covenants': { moment: 'Brightcup’s $250 million of notes raise net debt from $590 million to $740 million once the cash is spent: 2.90 times EBITDA, under the 3.5 times incurrence line with $152.5 million to spare.', visual: 'bridge' },
    'yield-measures': { moment: 'The notes at 99.268 yield 6.35% to maturity and more to every call; yields fall to 5.25%, the price stops at $106.46 instead of $107.70, and the worst case becomes the 2037 par call.', visual: 'curve' },
    'spot-and-forward-rates': { moment: 'Par yields of 4.00% to 4.83% bootstrapped one year at a time into spot rates up to 4.89% and forward rates up to 5.41%, then a bond quoted at $104.30 that its strips value at $104.78.', visual: 'curve' },
    'term-structure-theories': { moment: 'The 4.31% forward rate for 2030 set against what the one-year rate turned out to be a year later, 4.40%, under each theory’s reading of the upward slope.', visual: 'curve' },
    'duration-and-convexity': { moment: 'The 10-year 5.50% government bond at $105.27: the duration line (7.64) and the true price curve drawn together, the gap between them growing as yields move a point either way.', visual: 'curve' },
    'immunisation': { moment: '$40,000 due in three years, worth $35,277 today, covered by $21,560 of the 2-year bond and $13,717 of the 5-year; rates jump and the surplus never goes below zero.', visual: 'timeline' },
    'floating-and-inflation-linked': { moment: 'Brightcup’s FRN resets to 4.95% each quarter and stays near par at $99.17, while the linker’s index ratio climbs to 1.098 and breakeven inflation of 2.58% sits under Ana’s 2.8%.', visual: 'timeline' },
    'bond-portfolio-strategies': { moment: 'Riding the curve: each government bond’s return over a year if the curve stays put (4.30% to 5.22%), then the bear flattener a year later pulls the long bonds down to about 3.6%.', visual: 'growth' },
    'credit-risk': { moment: 'Coastline’s $168 million small-business book split into five segments, PD × LGD × exposure for each, adding up to $1.10 million of expected loss, with Lantern’s $69,821 loan contributing $503.', visual: 'bridge' },
    'ratings-and-spreads': { moment: 'The notes’ 1.64% spread over the government curve split into the third of a point that BBB expected loss explains and the 1.3 points of premium left over.', visual: 'bridge' },
    'securitisation': { moment: 'Coastline’s $120 million pool paid down at PSA 100 and at PSA 300: the average life falls from 11.35 to 5.62 years, tranche A’s from 4.90 to 2.42, then an 8% loss wipes out the $6 million equity tranche and reaches the mezzanine.', visual: 'growth' },
  },
};

/** Proposed modules and lessons for the finance courses not yet written, from the benchmark review in FINANCE_PLAN.md. */
export const NEW_COURSES = {
  f07: [
    { title: 'Building a model', lessons: ['Modelling principles: inputs, calculations, outputs', 'Reading a 10-K for the model', 'Error checks and model review'] },
    { title: 'The three statements', lessons: ['Revenue and cost forecasts', 'Working capital and capital spending schedules', 'Debt schedules and interest', 'Linking the three statements'] },
    { title: 'Valuation and decisions', lessons: ['A DCF model from the forecast', 'Scenarios, sensitivity and data tables', 'Dashboards and presenting a model'] },
  ],
  f08: [
    { title: 'Forwards, futures and swaps', lessons: ['Why firms hedge', 'Forwards and futures', 'Pricing by no arbitrage', 'Swaps'] },
    { title: 'Options', lessons: ['Calls, puts, payoffs and profits', 'Put–call parity', 'Binomial pricing', 'Black–Scholes–Merton and the Greeks'] },
    { title: 'Managing risk', lessons: ['Hedging with derivatives', 'Margin, leverage and short selling', 'Value at Risk and stress tests'] },
  ],
  f09: [
    { title: 'Bond pricing', lessons: ['Bond features and covenants', 'Yield measures', 'Spot and forward rates'] },
    { title: 'Interest-rate risk', lessons: ['The yield curve and its theories', 'Duration', 'Convexity and immunisation'] },
    { title: 'Credit', lessons: ['Default, recovery and expected loss', 'Ratings and spreads', 'Securitisation', 'Bond portfolio strategies'] },
  ],
  f10: [
    { title: 'Valuing a business', lessons: ['Choosing a valuation approach', 'Free cash flow to the firm and to equity', 'Terminal value', 'Young, cyclical and distressed companies'] },
    { title: 'Relative and sum-of-the-parts', lessons: ['Choosing and adjusting multiples', 'Sum of the parts'] },
    { title: 'Deals and restructuring', lessons: ['Mergers and acquisitions: synergies and premiums', 'Accretion, dilution and deal structure', 'Leveraged buyouts', 'Distress, bankruptcy and restructuring'] },
  ],
  f11: [
    { title: 'Private markets', lessons: ['What makes an investment alternative', 'Fund structures, fees and carried interest', 'Private equity', 'Venture capital'] },
    { title: 'Measuring private returns', lessons: ['IRR, multiples and public market equivalent', 'Smoothed returns and biases'] },
    { title: 'Other alternatives', lessons: ['Hedge fund strategies', 'Real estate', 'Private credit, commodities and infrastructure', 'Due diligence and allocation'] },
  ],
  f12: [
    { title: 'Costs and decisions', lessons: ['Cost behaviour', 'Cost–volume–profit analysis', 'Relevant costs for decisions'] },
    { title: 'Product costing', lessons: ['Job-order and process costing', 'Activity-based costing'] },
    { title: 'Planning and control', lessons: ['The master budget', 'Flexible budgets and variances', 'Standard costing', 'Responsibility accounting and transfer pricing', 'The balanced scorecard'] },
  ],
  f13: [
    { title: 'Institutions', lessons: ['Banks and bank runs', 'Central banks and monetary policy', 'Insurance', 'Exchanges, brokers and clearing'] },
    { title: 'How markets behave', lessons: ['Market efficiency', 'Behavioural finance', 'Bubbles and crises'] },
    { title: 'Currencies, rules and ethics', lessons: ['Foreign exchange and interest-rate parity', 'Regulation', 'Ethics and professional standards'] },
  ],
};
