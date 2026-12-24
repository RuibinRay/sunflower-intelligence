// assess-diagnostic.js — F10 diagnostic: ten items across the three modules; `route` suggests where to start. Alnwick
// Bakeries, Galloway Ferries, Rothbury Cafés, Hexham Group, Morland Cinemas, Ashwell Paints and every figure about them
// are fictional and introduced here.
const pc = (x, d = 1) => (x * 100).toFixed(d);
const f2 = (x) => x.toFixed(2);

const AB = { ebit: 100, tax: 0.25, da: 20, capex: 30, dNwc: 5 };
const abFcff = AB.ebit * (1 - AB.tax) + AB.da - AB.capex - AB.dNwc;
const GF = { cf1: 50, r: 0.09, g: 0.025 };
const gfTv = GF.cf1 / (GF.r - GF.g);
const RC = { price: 20, shares: 50, debt: 300, cash: 50, ebitda: 125 };
const rcMult = (RC.price * RC.shares + RC.debt - RC.cash) / RC.ebitda;
const HG = { brewing: { ebitda: 50, mult: 10 }, distribution: { ebitda: 30, mult: 6 }, netDebt: 200, shares: 40 };
const hgEv = HG.brewing.ebitda * HG.brewing.mult + HG.distribution.ebitda * HG.distribution.mult, hgPer = (hgEv - HG.netDebt) / HG.shares;
const MH = { undisturbed: 24.00, ratio: 0.75, bidderPrice: 40.00, now: 28.50 };
const mhOffer = MH.ratio * MH.bidderPrice, mhPremium = mhOffer / MH.undisturbed - 1;
const AP = { ni: 100, shares: 50, targetNi: 12, price: 200, rate: 0.05, tax: 0.25 };
const apChange = (AP.ni + AP.targetNi - AP.price * AP.rate * (1 - AP.tax)) / AP.ni - 1;

export const items = [
  {
    id: 'f10-dg-1', lesson: 'choosing-a-valuation-approach', type: 'classify', kind: 'conceptual',
    prompt: 'A DCF of free cash flow to the firm gives the enterprise value of a company’s operations. To reach the value of its ordinary shares, is each item added or subtracted?',
    items: ['Cash and short-term investments', 'Bank loans and bonds', 'Minority interests in subsidiaries the company consolidates', 'A stake in an associate, whose profits are not in EBIT', 'A pension deficit, after tax', 'Preferred shares'],
    categories: ['Added', 'Subtracted'],
    answer: [0, 1, 1, 0, 1, 1],
    feedback: { 0: 'Cash is not part of the operations but belongs to the shareholders, so it is added.', 2: 'The company’s cash flows include all of each subsidiary’s; the outside owners’ share is theirs, not the shareholders’.', 3: 'The associate’s value is not in the operating cash flows, so it is added separately.', 4: 'A pension deficit is a debt-like claim on the company, net of the tax saved when it is funded.', 5: 'Preferred shareholders are paid before ordinary shareholders.' },
    solution: 'Equity = enterprise value + cash + non-operating assets (associates, investments) − debt − preferred shares − minority interests − debt-like claims such as pension deficits after tax. Each claim ranks ahead of the ordinary shareholders, and each extra asset is theirs.',
  },
  {
    id: 'f10-dg-2', lesson: 'fcff-and-fcfe', type: 'num', kind: 'numerical',
    prompt: `Alnwick Bakeries’ EBIT is $${AB.ebit} million and its tax rate ${pc(AB.tax, 0)}%. Depreciation is $${AB.da} million, capital spending $${AB.capex} million and working capital rises by $${AB.dNwc} million. What is its free cash flow to the firm ($ million)?`,
    answer: abFcff, check: () => 100 * 0.75 + 20 - 30 - 5, unit: '$ million', places: 0, tol: 0.5,
    wrong: [
      { value: AB.ebit + AB.da - AB.capex - AB.dNwc, say: 'Tax on operating profit comes off first: EBIT × (1 − 25%).' },
      { value: abFcff - 2 * AB.da, say: 'Depreciation is a cost that uses no cash, so it is added back.' },
      { value: abFcff + 2 * AB.dNwc, say: 'More working capital ties up cash, so the increase is subtracted.' },
    ],
    solution: `FCFF = EBIT × (1 − t) + depreciation − capital spending − increase in working capital = 75 + 20 − 30 − 5 = $${abFcff} million.`,
  },
  {
    id: 'f10-dg-3', lesson: 'terminal-value', type: 'num', kind: 'numerical',
    prompt: `Galloway Ferries’ free cash flow in the first year after its forecast will be $${GF.cf1} million, growing ${pc(GF.g)}% a year for ever after; its WACC is ${pc(GF.r, 0)}%. What is its terminal value at the end of the forecast ($ million, 1 decimal)?`,
    answer: Math.round(gfTv * 10) / 10, check: () => 50 / (0.09 - 0.025), unit: '$ million', places: 1, tol: 0.5,
    wrong: [
      { value: Math.round(GF.cf1 * (1 + GF.g) / (GF.r - GF.g) * 10) / 10, say: 'The $50 million is already the first year after the forecast; growing it again counts a year twice.' },
      { value: Math.round(GF.cf1 / GF.r * 10) / 10, say: 'That values a flat perpetuity. With growth, divide by WACC − g.' },
    ],
    solution: `Gordon terminal value = cash flow next year ÷ (WACC − g) = 50 ÷ 0.065 = $${gfTv.toFixed(1)} million, at the end of the last forecast year; discount it back with that year’s factor.`,
  },
  {
    id: 'f10-dg-4', lesson: 'young-cyclical-and-distressed', type: 'mc', kind: 'conceptual',
    prompt: 'A two-year-old company has no profits and a real chance of failing. Which is the most defensible way to value it?',
    options: ['Value each outcome and weight it by its chance', 'Discount the founders’ plan at the WACC of mature firms in its industry', 'Apply the P/E ratio of listed firms in its industry to next year’s forecast', 'Use its book value, since it has too little history for anything else'],
    answer: 0,
    feedback: { 1: 'A plan that assumes success, at a mature firm’s rate, ignores the chance of failure altogether.', 2: 'It has no earnings for a P/E to multiply, and next year’s forecast is the least reliable part of the plan.', 3: 'Book value records what was spent, not what the business may become.' },
    solution: 'Model the outcomes (success, slower growth, failure), value each on its own cash flows at a normal cost of capital, and weight the values by their probabilities. The probabilities carry the risk of failure explicitly, rather than hiding it in an inflated discount rate.',
  },
  {
    id: 'f10-dg-5', lesson: 'choosing-and-adjusting-multiples', type: 'num', kind: 'numerical',
    prompt: `Rothbury Cafés has ${RC.shares} million shares at $${f2(RC.price)}, debt of $${RC.debt} million, cash of $${RC.cash} million and EBITDA of $${RC.ebitda} million. What is its EV/EBITDA (×, 1 decimal)?`,
    answer: Math.round(rcMult * 10) / 10, check: () => (20 * 50 + 300 - 50) / 125, unit: '×', places: 1, tol: 0.05,
    wrong: [
      { value: Math.round(RC.price * RC.shares / RC.ebitda * 10) / 10, say: 'That divides the equity alone by EBITDA. EBITDA is earned for lenders too, so use enterprise value.' },
      { value: Math.round((RC.price * RC.shares + RC.debt + RC.cash) / RC.ebitda * 10) / 10, say: 'Cash is subtracted: enterprise value counts debt net of the cash that could repay it.' },
    ],
    solution: `EV = 50 × $20 + 300 − 50 = $${RC.price * RC.shares + RC.debt - RC.cash} million; ÷ 125 = ${rcMult.toFixed(1)}×.`,
  },
  {
    id: 'f10-dg-6', lesson: 'sum-of-the-parts', type: 'num', kind: 'applied',
    prompt: `Hexham Group has two divisions: brewing, with EBITDA of $${HG.brewing.ebitda} million, whose peers trade at ${HG.brewing.mult}× EBITDA, and distribution, with EBITDA of $${HG.distribution.ebitda} million, whose peers trade at ${HG.distribution.mult}×. Its net debt is $${HG.netDebt} million and it has ${HG.shares} million shares. What is its sum of the parts per share ($, 2 decimals)?`,
    answer: Math.round(hgPer * 100) / 100, check: () => (50 * 10 + 30 * 6 - 200) / 40, unit: '$', places: 2, tol: 0.005,
    wrong: [
      { value: Math.round(hgEv / HG.shares * 100) / 100, say: 'That is enterprise value per share. Take off the net debt first.' },
      { value: Math.round(((HG.brewing.ebitda + HG.distribution.ebitda) * HG.brewing.mult - HG.netDebt) / HG.shares * 100) / 100, say: 'That values distribution at brewing’s multiple. Each division takes its own peers’ multiple.' },
    ],
    solution: `EV = 50 × 10 + 30 × 6 = $${hgEv} million; equity = ${hgEv} − 200 = $${hgEv - HG.netDebt} million; ÷ 40 = $${f2(hgPer)} a share.`,
  },
  {
    id: 'f10-dg-7', lesson: 'mergers-and-acquisitions', type: 'num', kind: 'applied',
    prompt: `Morland Cinemas’ shares closed at $${f2(MH.undisturbed)} the day before rumours of a bid. A rival now offers ${f2(MH.ratio)} of its own shares, which trade at $${f2(MH.bidderPrice)}, for each Morland share, and Morland’s shares trade at $${f2(MH.now)}. What premium does the offer pay (%, 1 decimal)?`,
    answer: Math.round(mhPremium * 1000) / 10, check: () => (0.75 * 40 / 24 - 1) * 100, unit: '%', places: 1, tol: 0.05,
    wrong: [
      { value: Math.round((mhOffer / MH.now - 1) * 1000) / 10, say: 'That compares the offer with today’s price, which already includes the chance of a deal. The premium is measured from the undisturbed price.' },
      { value: Math.round((mhOffer - MH.undisturbed) / mhOffer * 1000) / 10, say: 'Divide by the undisturbed price, not the offer.' },
      { value: Math.round((MH.bidderPrice / MH.undisturbed - 1) * 1000) / 10, say: 'Each Morland share gets 0.75 of a bidder share, not a whole one: the offer is worth 0.75 × $40.00.' },
    ],
    solution: `The offer is worth ${f2(MH.ratio)} × $${f2(MH.bidderPrice)} = $${f2(mhOffer)} a share. Premium = ${f2(mhOffer)} ÷ ${f2(MH.undisturbed)} − 1 = ${pc(mhPremium)}%. The gap between today’s $${f2(MH.now)} and the offer’s value is the market’s doubt that the deal will complete, and the time until it does; in a share offer the bidder’s own price can move too.`,
  },
  {
    id: 'f10-dg-8', lesson: 'accretion-and-dilution', type: 'num', kind: 'applied',
    prompt: `Ashwell Paints earns $${AP.ni} million on ${AP.shares} million shares. It borrows $${AP.price} million at ${pc(AP.rate, 0)}% to buy, for cash, a business that earns $${AP.targetNi} million after tax. Tax is ${pc(AP.tax, 0)}% and there are no synergies or fees. By how much does its EPS change (%, 1 decimal)?`,
    answer: Math.round(apChange * 1000) / 10, check: () => ((100 + 12 - 200 * 0.05 * 0.75) / 100 - 1) * 100, unit: '%', places: 1, tol: 0.05,
    wrong: [
      { value: Math.round(AP.targetNi / AP.ni * 1000) / 10, say: 'The new debt costs interest, which comes out of the combined earnings.' },
      { value: Math.round((AP.targetNi - AP.price * AP.rate) / AP.ni * 1000) / 10, say: 'Interest is deductible: its after-tax cost is $10 million × (1 − 25%).' },
    ],
    solution: `Combined net income = 100 + 12 − 200 × 5% × (1 − 0.25) = $${AP.ni + AP.targetNi - AP.price * AP.rate * (1 - AP.tax)} million, on the same 50 million shares: EPS rises from $2.00 to $${f2((AP.ni + AP.targetNi - AP.price * AP.rate * (1 - AP.tax)) / AP.shares)}, by ${pc(apChange)}%. The deal is accretive because the target’s earnings yield, 12 ÷ 200 = 6%, is above the after-tax cost of the debt, 3.75%.`,
  },
  {
    id: 'f10-dg-9', lesson: 'leveraged-buyouts', type: 'multi', kind: 'conceptual',
    prompt: 'A buyout firm sells a company five years after buying it, for more equity than it put in. Which of these can have contributed to its gain? Select all that apply.',
    options: ['Growth in the company’s EBITDA', 'Selling at a higher multiple of EBITDA than it paid', 'Paying down debt from the company’s cash flow', 'Cash piling up in the company, which the buyer pays for on exit', 'The fees paid to advisers and lenders when the deal was done'],
    answer: [0, 1, 2, 3],
    feedback: { 4: 'Fees are paid out at the start from the sponsor’s money and the debt; they reduce the gain.' },
    solution: 'The equity gain splits into EBITDA growth (at the entry multiple), the change in the multiple (on the exit EBITDA), and the fall in net debt, whether the cash repays debt or sits in the company; the fees paid at entry come off the total.',
  },
  {
    id: 'f10-dg-10', lesson: 'distress-and-restructuring', type: 'order', kind: 'conceptual',
    prompt: 'A company is liquidated. Put its claims in the order they are paid under absolute priority, first to last.',
    items: ['A bank loan, up to the value of the assets it is secured on', 'Senior unsecured bonds', 'Subordinated notes', 'Preferred shares', 'Ordinary shares'],
    solution: 'Secured creditors take the value of their collateral first (any shortfall becomes an unsecured claim). Then senior unsecured creditors, then those who agreed to be subordinated to them, then preferred shareholders, and ordinary shareholders last. Each class is paid in full before the next receives anything.',
  },
];

export const route = [{ module: 2, ifAtLeast: 0.8 }, { module: 3, ifAtLeast: 0.8 }];
