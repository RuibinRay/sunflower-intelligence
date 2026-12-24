// real-estate.ex.js — F11 · Real estate: widgets, practice and the knowledge check (answer keys live here).
// Figures from case.js (RIVERSIDE, CALLOWAY, DERIVED) and core/alts.js; every num item's `check` recomputes its answer
// by hand. Buildings and companies in the exercises are fictional.
import { RIVERSIDE as RV, CALLOWAY as CW, DERIVED as D } from './case.js?v=49';
import * as AL from '../../../core/alts.js?v=49';

const f1 = (x) => x.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const f2 = (x) => x.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const pc = (x, d = 1) => `${x < 0 ? '−' : ''}${Math.abs(x * 100).toFixed(d)}`;
const r1 = (x) => Math.round(x * 10) / 10;
const r2 = (x) => Math.round(x * 100) / 100;

const R = D.riverside, I = R.irr, CD = D.calloway;
const covenant = +RV.loan.covenants.match(/DSCR at least ([\d.]+)/)[1];
const runRV = ({ exitCap, growth, ltv, rate }) => {
  const path = Array.from({ length: RV.hold + 1 }, (_, i) => RV.noi * (1 + growth) ** i);
  return AL.propertyIrr({ price: RV.price, noiPath: path, exitCap, years: RV.hold, costs: RV.costs, loan: ltv > 0 ? { ltv, rate, amort: RV.loan.amort } : null });
};

export const widgets = {
  're-riverside': {
    type: 'formula', title: 'Riverside Distribution Centre: unlevered and levered returns',
    intro: `Starts at the case (fictional): $${f1(RV.price)} million for $${f2(RV.noi)} million of NOI, a ${RV.hold}-year hold, ${pc(RV.costs.buy, 1)}% buying and ${pc(RV.costs.sell, 0)}% selling costs, and a ${pc(RV.loan.ltv, 0)}% loan at ${pc(RV.loan.rate, 2)}% amortised over ${RV.loan.amort} years.`,
    inputs: [
      { id: 'exitCap', label: 'Exit cap rate', min: 4.5, max: 7.5, step: 0.25, value: RV.exitCap * 100, fmt: 'pct' },
      { id: 'growth', label: 'NOI growth a year', min: 0, max: 5, step: 0.5, value: RV.growth * 100, fmt: 'pct' },
      { id: 'ltv', label: 'Loan-to-value', min: 0, max: 75, step: 5, value: Math.round(RV.loan.ltv * 100), fmt: 'pct' },
      { id: 'rate', label: 'Loan interest rate', min: 4, max: 9, step: 0.05, value: Math.round(RV.loan.rate * 1e4) / 100, fmt: 'pct' },
    ],
    compute: (v) => {
      const spec = { exitCap: v.exitCap / 100, growth: v.growth / 100, ltv: v.ltv / 100, rate: v.rate / 100 };
      const r = runRV(spec);
      const levered = spec.ltv > 0;
      const caps = [4.5, 5, 5.5, 6, 6.5, 7, 7.5];
      const at = (c) => runRV({ ...spec, exitCap: c / 100 });
      const rows = [
        ['Sale price (before costs)', `$${f1(r.sale)}m`],
        ['Unlevered IRR', `${pc(r.unleveredIrr, 2)}%`],
      ];
      if (levered) rows.push(['Levered IRR', `${pc(r.leveredIrr, 2)}%`], ['Equity invested; equity multiple', `$${f2(r.equity)}m; ${f2(r.equityMultiple)}×`], ['Year-1 DSCR', `${f2(r.dscr)}× (covenant ${f2(covenant)}×)`], ['Year-1 cash-on-cash', `${pc(r.cashOnCash, 2)}%`], ['Debt yield', `${pc(r.debtYield, 1)}%`]);
      return {
        headline: { label: levered ? 'Levered IRR (unlevered in brackets)' : 'Unlevered IRR (no loan)', value: levered ? `${pc(r.leveredIrr, 2)}% (${pc(r.unleveredIrr, 2)}%)` : `${pc(r.unleveredIrr, 2)}%` },
        rows,
        note: !levered ? 'With no loan the equity return is the building’s return.'
          : r.dscr < covenant ? `The DSCR is below the ${f2(covenant)}× covenant: no lender would make this loan. Lower the loan-to-value or the rate.`
            : r.leveredIrr < r.unleveredIrr ? 'Negative leverage: the debt costs more than the building is expected to earn, so borrowing lowers the expected return to equity while adding risk.'
              : 'Positive leverage: the building is expected to earn more than the debt costs. Raise the exit cap rate to see how quickly the levered IRR falls.',
        chart: { kind: 'line', x: { label: 'Exit cap rate (%)', values: caps },
          series: [{ name: 'Unlevered IRR (%)', values: caps.map((c) => r1(at(c).unleveredIrr * 100)) }, ...(levered ? [{ name: 'Levered IRR (%)', values: caps.map((c) => r1(at(c).leveredIrr * 100)) }] : [])],
          y: { label: 'IRR (%)', format: 'num' } },
      };
    },
  },
  're-reit': {
    type: 'formula', title: 'Calloway Industrial REIT: NAV and the implied cap rate',
    intro: `Starts at the case (fictional): NOI $${CW.noi} million, other assets $${CW.otherAssets} million, debt $${CW.debt.toLocaleString('en-US')} million, ${CW.shares} million shares, FFO of $${f2(CD.ffoPerShare)} and AFFO of $${f2(CD.affoPerShare)} a share, and a $${f2(CW.dps)} dividend.`,
    inputs: [
      { id: 'cap', label: 'Private-market cap rate', min: 4.5, max: 7, step: 0.25, value: CW.cap * 100, fmt: 'pct' },
      { id: 'price', label: 'Share price ($)', min: 30, max: 45, step: 0.1, value: CW.price, fmt: 'money' },
    ],
    compute: (v) => {
      const nav = (c) => AL.navPremium({ price: v.price, noi: CW.noi, cap: c / 100, otherAssets: CW.otherAssets, debt: CW.debt, shares: CW.shares });
      const n = nav(v.cap);
      const implied = CW.noi / (v.price * CW.shares + CW.debt - CW.otherAssets);
      const caps = [4.5, 5, 5.5, 6, 6.5, 7];
      return {
        headline: { label: 'Premium (+) or discount (−) to NAV', value: `${n.premium >= 0 ? '+' : '−'}${pc(Math.abs(n.premium))}%` },
        rows: [
          ['NAV per share', `$${f2(n.nav)}`],
          ['Value of the properties', `$${Math.round(n.grossAssets).toLocaleString('en-US')}m`],
          ['Cap rate implied by the share price', `${pc(implied, 2)}%`],
          ['Price ÷ FFO; price ÷ AFFO', `${f1(v.price / CD.ffoPerShare)}; ${f1(v.price / CD.affoPerShare)}`],
          ['Dividend yield', `${pc(CW.dps / v.price, 2)}%`],
        ],
        note: implied > v.cap / 100 ? 'The share price values the buildings at a higher cap rate (a lower value) than the private market: a discount. Either listed investors expect property values to fall, or the private cap rate is stale.' : 'The share price values the buildings at a lower cap rate (a higher value) than the private market: a premium, which lets the REIT issue shares to buy property on good terms.',
        chart: { kind: 'line', x: { label: 'Private-market cap rate (%)', values: caps },
          series: [{ name: 'NAV per share ($)', values: caps.map((c) => r2(nav(c).nav)) }, { name: 'Share price ($)', values: caps.map(() => r2(v.price)) }],
          y: { label: '$ a share', format: 'num' } },
      };
    },
  },
};

export const guided = [
  {
    id: 'f11-re-g1', type: 'num', kind: 'numerical',
    prompt: 'An office building (fictional) would earn $5.0 million a year in rent if fully let; vacancy and bad debts are expected to be 8%. Parking brings in $0.2 million. Operating costs (maintenance, property tax, insurance, management) are $1.6 million, and the owner pays $1.2 million of mortgage interest. What is the building’s NOI ($ millions)?',
    answer: 3.2, check: () => 5.0 * (1 - 0.08) + 0.2 - 1.6, unit: '$m', places: 1, tol: 0.05,
    wrong: [{ value: 2, say: 'Mortgage interest is not an operating expense: NOI is before debt service.' }, { value: 3.6, say: 'Take off the 8% vacancy: rent collected is $4.6m, not $5.0m.' }],
    hints: ['Rent collected = potential rent × (1 − vacancy).', 'NOI = 4.6 + 0.2 − 1.6; leave the interest out.'],
    solution: 'Rent collected $5.0m × 0.92 = $4.6m. NOI = $4.6m + $0.2m − $1.6m = $3.2m. The $1.2m of interest is paid out of NOI to the lender; it does not change what the building earns.',
  },
  {
    id: 'f11-re-g2', type: 'steps', kind: 'numerical',
    prompt: 'The office building’s NOI next year is $3.2 million.',
    steps: [
      { id: 'f11-re-g2a', type: 'num', kind: 'numerical', prompt: 'Similar buildings sell at a 6.5% cap rate. What is it worth ($ millions)?', answer: r2(3.2 / 0.065), check: () => 3.2 / 0.065, unit: '$m', places: 2, tol: 0.05, wrong: [{ value: r2(3.2 * 0.065), say: 'Divide by the cap rate; multiplying gives a tiny number.' }], hints: ['Value = NOI ÷ cap rate.'] },
      { id: 'f11-re-g2b', type: 'num', kind: 'numerical', prompt: 'If cap rates for such buildings rise to 7.0%, what is it worth ($ millions)?', answer: r2(3.2 / 0.07), check: () => 3.2 / 0.07, unit: '$m', places: 2, tol: 0.05, hints: ['Same NOI, new cap rate.'] },
      { id: 'f11-re-g2c', type: 'num', kind: 'numerical', prompt: 'By what percentage does the value fall?', answer: r2((1 - 0.065 / 0.07) * 100), check: () => (1 - (3.2 / 0.07) / (3.2 / 0.065)) * 100, unit: '%', places: 2, tol: 0.05, wrong: [{ value: 0.5, say: 'That is the change in the cap rate, in points. The value falls by 1 − 6.5 ÷ 7.0.' }, { value: r2((0.07 / 0.065 - 1) * 100), say: 'That divides the other way round: the fall is measured from the old value, 1 − 45.71 ÷ 49.23.' }], hints: ['New value ÷ old value − 1.'] },
    ],
    solution: `At 6.5%: 3.2 ÷ 0.065 = $${f2(3.2 / 0.065)}m. At 7.0%: 3.2 ÷ 0.07 = $${f2(3.2 / 0.07)}m. A fall of ${f2((1 - 0.065 / 0.07) * 100)}%, with no change in income.`,
  },
  {
    id: 'f11-re-g3', type: 'steps', kind: 'numerical',
    prompt: 'A lender is asked for a $26 million interest-only loan at 6.0% on a warehouse (fictional) worth $40 million, with NOI of $2.4 million.',
    steps: [
      { id: 'f11-re-g3a', type: 'num', kind: 'numerical', prompt: 'What is the loan-to-value ratio (%)?', answer: 65, check: () => 26 / 40 * 100, unit: '%', places: 0, tol: 0.5, hints: ['Loan ÷ value.'] },
      { id: 'f11-re-g3b', type: 'num', kind: 'numerical', prompt: 'What is the debt service coverage ratio (times, 2 decimals)?', answer: r2(2.4 / (26 * 0.06)), check: () => 2.4 / (26 * 0.06), unit: '×', places: 2, tol: 0.01, wrong: [{ value: r2(2.4 / 26), say: 'That is NOI ÷ loan, the debt yield. DSCR divides NOI by the year’s debt service: interest of 6% × $26m.' }], hints: ['Interest-only: debt service = 6% × $26m.'] },
      { id: 'f11-re-g3c', type: 'num', kind: 'numerical', prompt: 'What is the debt yield (%)?', answer: r2(2.4 / 26 * 100), check: () => 2.4 / 26 * 100, unit: '%', places: 2, tol: 0.02, hints: ['NOI ÷ loan.'] },
    ],
    solution: `LTV = 26 ÷ 40 = 65%. Debt service = 0.06 × 26 = $1.56m; DSCR = 2.4 ÷ 1.56 = ${f2(2.4 / 1.56)}×. Debt yield = 2.4 ÷ 26 = ${f2(2.4 / 26 * 100)}%.`,
  },
  {
    id: 'f11-re-g4', type: 'mc', kind: 'conceptual',
    prompt: 'When does borrowing against a property raise the expected return on the owner’s equity?',
    options: ['Whenever the loan-to-value ratio is kept below about half the value', 'When the property is expected to earn more than the debt costs', 'Whenever the loan is amortising rather than interest-only', 'When the cap rate is above the rate of inflation'],
    answer: 1,
    feedback: { 0: 'A small loan that costs more than the property earns still lowers the expected return; the size changes how much, not the direction.', 2: 'Amortisation changes the timing of cash flows, not whether the debt is cheaper than the property’s return.', 3: 'Inflation is not the comparison: what matters is the property’s return against the cost of the debt.' },
    hints: ['Compare two rates: what each borrowed dollar earns and what it costs.'],
    solution: 'Each borrowed dollar earns the property’s return and costs the loan’s rate. If the property’s expected unlevered return is higher, the difference goes to the equity (positive leverage); if lower, the equity pays it (negative leverage). Either way, leverage increases the risk.',
  },
];

export const independent = [
  {
    id: 'f11-re-i1', type: 'num', kind: 'numerical',
    prompt: 'A REIT (fictional) reports net income of $120 million. It includes $90 million of real-estate depreciation, a $30 million gain on selling a building and a $10 million impairment of another. What is its FFO ($ millions)?',
    answer: 190, check: () => 120 + 90 - 30 + 10, unit: '$m', places: 0, tol: 0.5,
    wrong: [{ value: 250, say: 'The gain on the sale is taken out of FFO, not added: it is not part of recurring operations.' }, { value: 180, say: 'Impairment write-downs of real estate are added back, like depreciation.' }],
    solution: 'FFO = 120 + 90 (depreciation) − 30 (gain on sale) + 10 (impairment) = $190m.',
  },
  {
    id: 'f11-re-i2', type: 'num', kind: 'numerical',
    prompt: 'A REIT (fictional) owns buildings with NOI of $300 million; similar buildings sell at a 6.0% cap rate. It has $100 million of other assets, $2,000 million of debt and 100 million shares. What is its NAV per share ($)?',
    answer: 31, check: () => (300 / 0.06 + 100 - 2000) / 100, unit: '$', places: 2, tol: 0.01,
    wrong: [{ value: 51, say: 'Subtract the debt: NAV belongs to the shareholders after the lenders are repaid.' }, { value: 50, say: 'That is the value of the buildings per share. Add the other assets and subtract the debt.' }],
    solution: 'Properties: 300 ÷ 0.06 = $5,000m. NAV = (5,000 + 100 − 2,000) ÷ 100 = $31.00 a share. At a $27.90 share price it would trade at a 10% discount.',
  },
  {
    id: 'f11-re-i3', type: 'classify', kind: 'conceptual',
    prompt: 'Which of these items enter a property’s net operating income?',
    items: ['Rent from tenants', 'Rent lost to vacancy', 'Property tax', 'Mortgage interest', 'Depreciation of the building', 'Building insurance', 'The owner’s income tax'],
    categories: ['Part of NOI', 'Not part of NOI'],
    answer: [0, 0, 0, 1, 1, 0, 1],
    feedback: { 1: 'Vacancy loss reduces the rent actually collected, so it is in NOI (as a deduction).', 3: 'Interest is a financing cost, paid out of NOI.', 4: 'Depreciation is an accounting charge, not a cash operating cost.', 6: 'Income tax depends on the owner, not the building.' },
    solution: 'In NOI: rent, less vacancy, less operating costs such as property tax and insurance. Not in NOI: financing (interest), depreciation and the owner’s income tax.',
  },
  {
    id: 'f11-re-i4', type: 'num', kind: 'numerical',
    prompt: 'An investor (fictional) buys a building at a 5.0% cap rate. NOI is expected to grow 2.5% a year for ever, and the investor expects to sell at the same cap rate. Ignoring transaction costs, what is the expected unlevered IRR (%)?',
    answer: 7.5, check: () => (0.05 + 0.025) * 100, unit: '%', places: 1, tol: 0.05,
    wrong: [{ value: 5, say: 'That is only the income yield. If NOI grows 2.5% and the cap rate stays the same, the value grows 2.5% a year too.' }, { value: 2.5, say: 'That is only the growth. The investor also receives the 5% income each year.' }],
    solution: 'With a constant cap rate, value grows with NOI, 2.5% a year, on top of the 5.0% income yield: IRR = 5.0% + 2.5% = 7.5%. Riverside’s IRR is lower than its 5.5% + 3% because of transaction costs and the higher exit cap rate.',
  },
  {
    id: 'f11-re-i5', type: 'mc', kind: 'applied',
    prompt: `Riverside’s unlevered IRR is ${pc(I.unleveredIrr, 2)}%. At the actual ${pc(RV.loan.rate, 2)}% loan rate the levered IRR is ${pc(I.leveredIrr, 2)}%; at 7.50% it would be ${pc(R.highRate.leveredIrr, 2)}%, with a DSCR of ${f2(R.highRate.dscr)}×. A committee member says: “Debt is cheap money; we should always borrow the maximum.” What is the best reply?`,
    options: [
      `Agree: the loan raised the IRR from ${pc(I.unleveredIrr, 1)}% to ${pc(I.leveredIrr, 1)}%`,
      'Agree: a lender would never lend if the deal were a bad one for the owner',
      'Disagree: at 7.50%, debt lowers the IRR and breaks the covenant',
      `Disagree: debt always lowers the return on a ${pc(R.goingInCap, 1)}% cap rate building`,
    ],
    answer: 2,
    feedback: { 0: 'That is true at 5.95%, but only because the building is expected to earn more than the debt costs. The margin is thin, and leverage adds risk either way.', 1: 'Lenders protect themselves with LTV and DSCR limits; they do not guarantee the equity a good return.', 3: `At ${pc(RV.loan.rate, 2)}% the loan raises the expected IRR; what matters is the property’s return against the debt’s cost, not the cap rate alone.` },
    solution: `Leverage is positive only while the building earns more than the debt costs. At 7.50% it would cut the IRR to ${pc(R.highRate.leveredIrr, 2)}% and the DSCR of ${f2(R.highRate.dscr)}× would breach the ${f2(covenant)}× covenant. Borrowing always magnifies the effect of the exit price on the equity.`,
  },
];

const k3 = { price: 50, ltv: 0.6, rate: 0.06, noi: 3.0, rise: 0.04 };
const k3ret = (k3.noi - k3.ltv * k3.price * k3.rate + k3.price * k3.rise) / (k3.price * (1 - k3.ltv));

export const check = [
  {
    id: 'f11-re-k1', type: 'mc', kind: 'conceptual',
    prompt: 'Which change would be expected to raise cap rates on warehouses, other things equal?',
    options: ['Falling long-term interest rates across the economy', 'Stronger expected growth in warehouse rents over the decade', 'Higher required returns as investors grow more cautious', 'More investors competing to buy the same warehouses'],
    answer: 2,
    feedback: { 0: 'Lower rates lower required returns and so lower cap rates (raise values).', 1: 'Higher expected growth lowers the cap rate: c ≈ r − g.', 3: 'More buyers bid prices up, which lowers cap rates.' },
    solution: 'A cap rate is roughly the required return less expected growth. Anything that raises the required return (higher interest rates, more risk aversion, more risk in the buildings) or lowers expected growth raises cap rates and lowers values.',
  },
  {
    id: 'f11-re-k2', type: 'num', kind: 'numerical',
    prompt: 'A lender requires a DSCR of at least 1.30× and lends interest-only at 6.5%. A building (fictional) has NOI of $2.0 million. What is the largest loan it will make ($ millions, 2 decimals)?',
    answer: r2(2.0 / 1.3 / 0.065), check: () => (2.0 / 1.3) / 0.065, unit: '$m', places: 2, tol: 0.05,
    wrong: [{ value: r2(2.0 / 0.065), say: 'That uses all of the NOI for interest (a DSCR of 1.0). The lender needs NOI to be 1.30 times the debt service.' }, { value: r2(2.0 * 1.3 / 0.065), say: 'Divide the NOI by 1.30, not multiply: debt service can be at most NOI ÷ 1.30.' }],
    solution: `Maximum debt service = 2.0 ÷ 1.30 = $${f2(2 / 1.3)}m. Interest-only at 6.5%: loan = ${f2(2 / 1.3)} ÷ 0.065 = $${f2(2 / 1.3 / 0.065)}m.`,
  },
  {
    id: 'f11-re-k3', type: 'num', kind: 'numerical',
    prompt: 'An investor (fictional) buys a $50 million building with NOI of $3.0 million, financed 60% with an interest-only loan at 6%. A year later, after collecting the NOI, the building is worth 4% more. Ignoring costs, what is the return on the equity over the year (%)?',
    answer: r1(k3ret * 100), check: () => (3.0 - 30 * 0.06 + 50 * 0.04) / 20 * 100, unit: '%', places: 1, tol: 0.05,
    wrong: [{ value: 10, say: 'That is the unlevered return (6% income + 4% growth). The equity is only $20m, and it pays $1.8m of interest.' }, { value: 25, say: 'Interest is due on the $30m loan: $1.8m comes out of the NOI before the equity earns anything.' }],
    solution: `Equity $20m; loan $30m. Income to equity 3.0 − 1.8 = $1.2m; gain in value 4% × $50m = $2.0m. Return (1.2 + 2.0) ÷ 20 = ${pc(k3ret)}%, against 10% unlevered.`,
  },
  {
    id: 'f11-re-k4', type: 'mc', kind: 'applied',
    prompt: `${CW.name} trades at $${f2(CW.price)}, a ${pc(-CD.premium, 1)}% discount to its NAV of $${f2(CD.nav)} at a ${pc(CW.cap, 2)}% private-market cap rate. The share price implies a ${pc(CD.impliedCap, 2)}% cap rate. Northfield paid a ${pc(R.goingInCap, 1)}% cap rate for Riverside. What does the discount suggest?`,
    options: ['Calloway is certainly undervalued and should be bought now', 'Calloway’s FFO must have been overstated', 'Listed investors may be pricing in lower warehouse values', 'Riverside should be revalued at once at Calloway’s share price'],
    answer: 2,
    feedback: { 0: 'A discount is cheap only if the private cap rate is right; it may instead mean appraisals have not yet caught up.', 1: 'The NAV comparison does not use FFO; it compares the share price with the buildings’ private-market value.', 3: 'Riverside is one building, not a share in Calloway; the implied cap rate is a warning sign, not a valuation.' },
    solution: `Stock prices react at once; appraisals and private deals lag. The ${pc(CD.impliedCap, 2)}% implied cap rate warns that warehouse values may be falling, which would eventually reach Riverside and Ashgrove.`,
  },
  {
    id: 'f11-re-k5', type: 'num', kind: 'numerical',
    prompt: 'A REIT (fictional) has FFO of $2.40 a share. Recurring capital spending is $0.30 a share and straight-line rent $0.10 a share. It pays a dividend of $1.90 a share. What percentage of AFFO does it pay out?',
    answer: 95, check: () => 1.9 / (2.4 - 0.3 - 0.1) * 100, unit: '%', places: 0, tol: 0.5,
    wrong: [{ value: r1(1.9 / 2.4 * 100), say: 'That is the payout of FFO. AFFO first subtracts recurring capex and straight-line rent: $2.00.' }],
    solution: 'AFFO = 2.40 − 0.30 − 0.10 = $2.00. Payout = 1.90 ÷ 2.00 = 95%: covered, but with little room to spare.',
  },
  {
    id: 'f11-re-k6', type: 'mc', kind: 'conceptual',
    prompt: 'Why does a listed REIT index usually show much higher volatility than a core private property fund owning similar buildings?',
    options: ['REITs own riskier types of building', 'The fund’s appraisals smooth and lag its reported values', 'REITs pay out most of their income as dividends', 'Private funds never borrow against their buildings'],
    answer: 1,
    feedback: { 0: 'The comparison holds even for similar buildings; the difference is how value is measured.', 2: 'Dividends affect income, not how much the total return swings.', 3: 'Core funds do borrow (Ashgrove included); leverage would raise the fund’s volatility, not lower it.' },
    solution: 'REIT prices are set every day in the stock market. A private fund’s values come from periodic appraisals that anchor on past values and recent deals, so reported returns are smoothed and lag. “Smoothed returns and biases” shows how to correct for this.',
  },
];
