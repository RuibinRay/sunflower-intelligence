// accretion-and-dilution.ex.js — F10 · Accretion and dilution: widgets, practice and the knowledge check (answer keys live
// here). Figures from case.js (DEAL, HARBOUR, MORROW, DERIVED.deal); every num item's `check` recomputes its answer.
// Businesses outside the case (a pharmacy chain, a cinema group, a software firm, a brewer) are fictional.
import { DEAL, HARBOUR, MORROW, TAX, DERIVED as D } from './case.js?v=51';
import * as DL from '../../../core/deals.js?v=51';

const X = D.deal, A = X.accretion;
const niH = X.ni2030.harbour, niM = X.ni2030.morrow, dil = X.dilutedAtOffer;
const ndH = HARBOUR.balance.debt - HARBOUR.balance.cash, ndM = MORROW.balance.debt - MORROW.balance.cash;
const ebitdaC = HARBOUR.fy2028.ebitda + MORROW.fy2028.ebitda;
const r1 = (x) => Math.round(x * 10) / 10, r2 = (x) => Math.round(x * 100) / 100;
const sg = (x, d = 1) => `${x < 0 ? '−' : '+'}${Math.abs(x * 100).toFixed(d)}%`;
// figures quoted (rounded) in prompts
const niHr = r1(niH), niMr = r1(niM), newSh = r2(A.stock.newShares), feesAT = r2(A.stock.afterTaxCost), half = A.half;

const spec = (v, synergies) => ({
  acquirer: { netIncome: niH, shares: HARBOUR.shares, price: v.price }, target: { netIncome: niM, shares: dil },
  offerPrice: DEAL.offer, mix: { cash: 1 - v.stock / 100, stock: v.stock / 100 }, debtRate: v.rate / 100, tax: TAX, synergies, fees: DEAL.fees,
});

export const widgets = {
  'ad-mix': {
    type: 'formula', title: 'Harbour Street’s 2030 EPS: cash, shares or a mix',
    intro: `Harbour Street pays $${DEAL.offer.toFixed(2)} for each of Morrow & Pike’s ${dil.toFixed(2)} million diluted shares. Its 2030 earnings without the deal are $${niH.toFixed(1)} million on ${HARBOUR.shares} million shares; Morrow & Pike’s are $${niM.toFixed(1)} million; the $${DEAL.fees} million of fees are always borrowed (fictional).`,
    inputs: [
      { id: 'stock', label: 'Share of the price paid in Harbour Street shares', min: 0, max: 100, step: 10, value: 50, fmt: 'pct' },
      { id: 'syn', label: 'Synergies in 2030 ($ millions, pre-tax)', min: 0, max: 80, step: 0.1, value: X.synergies2030, fmt: 'num' },
      { id: 'price', label: 'Harbour Street share price', min: 15, max: 25, step: 0.25, value: HARBOUR.june30.price, fmt: 'money' },
      { id: 'rate', label: 'Interest rate on new debt', min: 5, max: 9, step: 0.25, value: DEAL.debtRate * 100, fmt: 'pct' },
    ],
    compute: (v) => {
      const r = DL.accretionDilution(spec(v, v.syn)), be = DL.breakevenSynergies(spec(v, v.syn));
      const lev = (ndH + r.newDebt + ndM) / ebitdaC;
      const xs = Array.from({ length: 11 }, (_, i) => i * 10);
      const acc = (s, syn) => Math.round(DL.accretionDilution(spec({ ...v, stock: s }, syn)).accretion * 1000) / 10;
      return {
        headline: { label: 'Harbour Street’s 2030 EPS after the deal', value: `$${r.eps.toFixed(4)} (${sg(r.accretion)})` },
        rows: [
          ['EPS without the deal', `$${r.epsBefore.toFixed(4)}`],
          ['New debt and new shares', `$${r.newDebt.toFixed(1)} million; ${r.newShares.toFixed(2)} million shares`],
          ['Paid per Morrow & Pike share at this mix', `${r.exchangeRatio.toFixed(4)} Harbour Street shares + $${(DEAL.offer * (1 - v.stock / 100)).toFixed(2)} in cash`],
          ['Morrow & Pike’s holders own', `${(r.ownership.target * 100).toFixed(1)}% of Harbour Street`],
          ['Breakeven synergies (pre-tax, a year)', be <= 0 ? `none needed (cushion of $${(-be).toFixed(1)} million)` : `$${be.toFixed(1)} million`],
          ['Net debt ÷ FY2028 EBITDA after the deal', `${lev.toFixed(2)} times (now ${X.harbourLeverageNow.toFixed(2)})`],
          ['Harbour Street’s P/E against the P/E paid', `${r.peAcquirer.toFixed(1)} against ${r.pePaid.toFixed(1)}`],
        ],
        note: r.accretion >= 0 ? (v.stock === 0 ? 'Accretive: the earnings yield paid beats the after-tax interest rate. That says nothing about whether $38.00 is a good price, and leverage has risen.' : 'Accretive at this mix. Check the leverage line: the EPS gain may be bought with a weaker credit rating.') : 'Dilutive: Harbour Street’s P/E is below the P/E it pays, so each new share buys less than a share’s worth of earnings. Raise the share price or the synergies to see what it would take.',
        chart: { kind: 'line', x: { label: 'Share of the price paid in shares (%)', values: xs },
          series: [{ name: 'Accretion at these synergies (%)', values: xs.map((s) => acc(s, v.syn)) }, { name: 'Accretion with no synergies (%)', values: xs.map((s) => acc(s, 0)) }],
          y: { label: 'Change in 2030 EPS (%)', format: 'num' } },
      };
    },
  },
};

export const guided = [
  {
    id: 'f10-ad-g1', type: 'num', kind: 'numerical',
    prompt: 'A pharmacy chain (fictional) offers $45.00 a share for a rival, paid entirely in its own shares, which trade at $30.00. How many of its shares does it give for each of the rival’s shares?',
    answer: 1.5, check: () => 45 / 30, unit: 'shares', places: 2, tol: 0.005,
    wrong: [{ value: 0.67, say: 'That is the rival’s shares per buyer share. The exchange ratio is buyer shares per target share: offer ÷ buyer’s price.' }],
    hints: ['Exchange ratio = offer per target share ÷ buyer’s share price.'],
    solution: '45 ÷ 30 = 1.5 buyer shares for each target share.',
  },
  {
    id: 'f10-ad-g2', type: 'steps', kind: 'numerical',
    prompt: 'A cinema group (fictional) earns $100 million on 50 million shares, which trade at $40.00. It buys a smaller chain earning $20 million, with 10 million shares, for $30.00 a share, paid entirely in new shares. No synergies, no fees.',
    steps: [
      { id: 'f10-ad-g2a', type: 'num', kind: 'numerical', prompt: 'How many new shares does it issue (millions)?', answer: 7.5, check: () => 30 * 10 / 40, unit: 'm shares', places: 2, tol: 0.005, wrong: [{ value: 10, say: 'That gives one share for each target share. The price of $300 million is paid with shares worth $40 each.' }], hints: ['Price paid ÷ buyer’s share price.', '$300 million ÷ $40.'] },
      { id: 'f10-ad-g2b', type: 'num', kind: 'numerical', prompt: 'What is the pro-forma EPS ($, 4 decimals)?', answer: 2.087, check: () => 120 / 57.5, unit: '$', places: 4, tol: 0.0005, wrong: [{ value: 2.4, say: 'You added the earnings but not the 7.5 million new shares.' }], hints: ['(100 + 20) ÷ (50 + 7.5).'] },
      { id: 'f10-ad-g2c', type: 'num', kind: 'numerical', prompt: 'By how much does EPS change (%)?', answer: 4.35, check: () => (120 / 57.5 / 2 - 1) * 100, unit: '%', places: 2, tol: 0.01, wrong: [{ value: 0.09, say: 'That is the change in dollars ($0.087). Divide it by the old EPS of $2.00 for the percentage.' }], hints: ['Old EPS is 100 ÷ 50 = $2.00.'] },
    ],
    solution: 'New shares 300 ÷ 40 = 7.5 million. EPS = 120 ÷ 57.5 = $2.0870 against $2.00: +4.35%. Accretive because the buyer’s P/E (20) is above the P/E paid (30 ÷ 2 = 15).',
  },
  {
    id: 'f10-ad-g3', type: 'num', kind: 'numerical',
    prompt: 'A software firm (fictional) earns $80 million on 40 million shares. It buys a business earning $30 million for $500 million, all borrowed at 6%. Tax is 25%; no synergies or fees. By how much does its EPS change (%)?',
    answer: 9.375, check: () => ((80 + 30 - 500 * 0.06 * 0.75) / 40 / 2 - 1) * 100, unit: '%', places: 2, tol: 0.01,
    wrong: [{ value: 0, say: 'The interest is tax-deductible: the after-tax cost is 500 × 6% × 0.75 = $22.5 million, not $30 million.' }, { value: 37.5, say: 'Subtract the after-tax interest on the $500 million borrowed.' }],
    hints: ['After-tax interest = 500 × 0.06 × (1 − 0.25).', 'EPS = (80 + 30 − 22.5) ÷ 40, against 80 ÷ 40 = $2.00.'],
    solution: 'After-tax interest $22.5 million. EPS = (80 + 30 − 22.5) ÷ 40 = $2.1875, +9.375%: the earnings yield paid, 30 ÷ 500 = 6%, is above the 4.5% after-tax cost of debt.',
  },
  {
    id: 'f10-ad-g4', type: 'mc', kind: 'conceptual',
    prompt: 'Ignoring synergies and fees, when is an all-share acquisition accretive to the buyer’s EPS?',
    options: ['When the target’s earnings are growing faster than the buyer’s over the next five years', 'When the buyer’s P/E is higher than the P/E it pays', 'When the target’s own P/E ratio is higher than the buyer’s P/E ratio at the time of the offer', 'When the premium is below 30%'],
    answer: 1,
    feedback: { 0: 'Growth matters for value, but one year’s EPS arithmetic depends only on the two P/E ratios.', 2: 'That is the dilutive case: the buyer pays more per dollar of earnings than its own shares fetch.', 3: 'The premium matters only through the P/E it implies; a 10% premium on a high-P/E target can still dilute.' },
    hints: ['Each new share is priced at the buyer’s P/E; each dollar of target earnings is bought at the P/E paid.'],
    solution: 'The buyer issues shares worth its P/E times their earnings to buy earnings at the P/E paid. If it pays a lower multiple than its own, it gets more earnings per share issued, and EPS rises.',
  },
];

export const independent = [
  {
    id: 'f10-ad-i1', type: 'num', kind: 'numerical',
    prompt: 'A buyer with 70 million shares issues 30 million new shares to buy a target in an all-share deal (fictional). What share of the combined company do the target’s former holders own (%)?',
    answer: 30, check: () => 30 / (70 + 30) * 100, unit: '%', places: 1, tol: 0.05,
    wrong: [{ value: 42.86, say: 'That divides by the buyer’s 70 million shares only. Divide by the 100 million after the deal.' }],
    solution: '30 ÷ (70 + 30) = 30%.',
  },
  {
    id: 'f10-ad-i2', type: 'num', kind: 'numerical',
    prompt: 'A brewer (fictional) earns $100 million on 50 million shares. An all-share deal adds a target earning $30 million and issues 25 million new shares. Tax is 25%. What pre-tax synergies a year would leave its EPS unchanged ($ millions)?',
    answer: 26.67, check: () => (2 * 75 - 130) / 0.75, unit: '$m', places: 2, tol: 0.05,
    wrong: [{ value: 20, say: 'That is the after-tax amount. Divide by 1 − 0.25 for the pre-tax synergies.' }],
    solution: 'EPS now $2.00; to keep it, earnings must be 2 × 75 = $150 million. They are $130 million, so after-tax synergies of $20 million are needed: $20 ÷ 0.75 = $26.67 million before tax.',
  },
  {
    id: 'f10-ad-i3', type: 'mc', kind: 'applied',
    prompt: 'A buyer announces a cash acquisition that will add 6% to next year’s EPS. Its share price falls 5% on the news. What is the most likely explanation?',
    options: ['Investors have misread the deal, because accretive deals always raise the buyer’s share price in the end', 'The share price fell because no new shares were issued, so existing holders gained no new partners', 'The fall reflects the tax that will be charged on the extra earnings per share the deal produces', 'Investors think it overpays, whatever the EPS effect'],
    answer: 3,
    feedback: { 0: 'Accretion depends on the earnings yield versus the interest rate; it says nothing about whether the price is worth paying.', 1: 'Not issuing shares is why the deal is accretive; it is not a reason for the price to fall.', 2: 'Pro-forma EPS is already after tax.' },
    solution: 'EPS accretion and value are different. A cash deal is accretive whenever the target’s earnings yield beats the after-tax cost of debt, even if the buyer overpays; the market prices the overpayment and the extra leverage.',
  },
  {
    id: 'f10-ad-i4', type: 'classify', kind: 'conceptual',
    prompt: 'Classify each term of a deal as a fixed exchange ratio, a fixed value or an earn-out.',
    items: ['Target holders get 1.5 buyer shares each, whatever the buyer’s price at completion', 'Target holders get buyer shares worth exactly $45 each, at the buyer’s average price before completion', 'Sellers get $5 a share more if the business’s 2031 revenue exceeds $200 million', 'The number of buyer shares rises if the buyer’s price falls before completion'],
    categories: ['Fixed exchange ratio', 'Fixed value', 'Earn-out'],
    answer: [0, 1, 2, 1],
    feedback: { 0: 'The number of shares is fixed, so the value received moves with the buyer’s price.', 1: 'The value is fixed and the number of shares adjusts.', 2: 'A payment contingent on performance after the deal is an earn-out.', 3: 'More shares when the price falls keeps the value fixed.' },
    solution: 'A fixed ratio fixes the number of shares (target holders bear the buyer’s price risk); a fixed value fixes the dollar amount (the buyer’s holders bear it); an earn-out makes part of the price contingent on later results.',
  },
  {
    id: 'f10-ad-i5', type: 'num', kind: 'numerical',
    prompt: `Suppose (fictional) Harbour Street offers $${DEAL.offer.toFixed(2)} in shares with a collar: the exchange ratio is $${DEAL.offer.toFixed(2)} ÷ its average price between $18.00 and $21.00, and is fixed at its limit outside that range. If the average price falls to $16.50, what is each Morrow & Pike share worth in Harbour Street shares at $16.50 ($)?`,
    answer: r2(DEAL.offer / 18 * 16.5), check: () => 38 / 18 * 16.5, unit: '$', places: 2, tol: 0.01,
    wrong: [{ value: 38, say: 'Below $18.00 the collar fixes the ratio at 38 ÷ 18 = 2.1111 shares, so the value falls with the price.' }, { value: 29.86, say: 'That uses the upper limit, $21.00. Below the range the ratio is fixed at the lower limit’s: 38 ÷ 18.' }],
    solution: 'Below $18.00 the ratio is fixed at 38 ÷ 18 = 2.1111 shares. At $16.50 they are worth 2.1111 × 16.50 = $34.83: Morrow & Pike’s holders bear the fall below the collar.',
  },
];

export const check = [
  {
    id: 'f10-ad-k1', type: 'mc', kind: 'conceptual',
    prompt: 'Why can a deal be accretive to EPS and still destroy value for the buyer’s shareholders?',
    options: ['EPS is calculated before tax, while value is after tax, so the two can point in different directions', 'Accretive deals are always paid in shares, and shares given away are worth less than the same cash', 'EPS ignores whether the price exceeds the value bought', 'Value is long-run; EPS is short-run'],
    answer: 2,
    feedback: { 0: 'Both EPS and the valuation are after tax.', 1: 'Cash deals are the ones most often accretive; payment method is not the issue.', 3: 'Timing is part of it, but a deal can be accretive in every year and still be overpaid: the issue is what EPS measures.' },
    solution: 'Accretion only asks whether the target’s earnings exceed the financing cost (interest or new shares). Value asks whether the target’s cash flows and synergies are worth the price, and accounts for the risk that debt adds.',
  },
  {
    id: 'f10-ad-k2', type: 'num', kind: 'numerical',
    prompt: `In the half-cash, half-share version of the deal Harbour Street issues ${half.newShares.toFixed(2)} million new shares and has ${HARBOUR.shares} million already. What share of Harbour Street would Morrow & Pike’s former holders own (%)?`,
    answer: r1(half.newShares / (HARBOUR.shares + half.newShares) * 100), check: () => r2(half.newShares) / (120 + r2(half.newShares)) * 100, unit: '%', places: 1, tol: 0.05,
    wrong: [{ value: r1(half.newShares / HARBOUR.shares * 100), say: 'Divide by the shares after the deal, 120 + the new shares.' }, { value: 40, say: 'That is the all-share deal. Half the price in shares issues half as many.' }],
    solution: `${half.newShares.toFixed(2)} ÷ (120 + ${half.newShares.toFixed(2)}) = ${(half.newShares / (120 + half.newShares) * 100).toFixed(1)}%.`,
  },
  {
    id: 'f10-ad-k3', type: 'num', kind: 'numerical',
    prompt: `Harbour Street pays $${r1(X.purchase).toFixed(1)} million for Morrow & Pike, which will earn $${niMr.toFixed(1)} million in 2030. Tax is 25%. Ignoring synergies and fees, above what pre-tax interest rate on the borrowed money would an all-cash deal dilute Harbour Street’s 2030 EPS (%)?`,
    answer: r2(niMr / (r1(X.purchase) * 0.75) * 100), check: () => niMr / (r1(X.purchase) * 0.75) * 100, unit: '%', places: 2, tol: 0.01,
    wrong: [{ value: r2(niMr / r1(X.purchase) * 100), say: 'That is the earnings yield, which the after-tax rate must equal. The pre-tax rate is higher: divide by 1 − 0.25.' }],
    solution: `Breakeven when the after-tax interest equals Morrow & Pike’s earnings: r × ${r1(X.purchase).toFixed(1)} × 0.75 = ${niMr.toFixed(1)}, so r = ${(niMr / (r1(X.purchase) * 0.75) * 100).toFixed(2)}%. At the ${(DEAL.debtRate * 100).toFixed(2)}% the lenders charge, the deal is slightly accretive.`,
  },
  {
    id: 'f10-ad-k4', type: 'num', kind: 'numerical',
    prompt: `For the all-share deal: Harbour Street’s 2030 EPS without the deal is $${(niH / HARBOUR.shares).toFixed(4)}; after it there are ${(HARBOUR.shares + newSh).toFixed(2)} million shares; the combined earnings before synergies are $${niHr.toFixed(1)} + $${niMr.toFixed(1)} − $${feesAT.toFixed(2)} (after-tax interest on the fees) million. Tax is 25%. What pre-tax synergies a year would leave EPS unchanged ($ millions)?`,
    answer: r1(X.breakeven.stock), check: () => (r2(niH / 120 * 1e4) / 1e4 * (120 + newSh) - (niHr + niMr - feesAT)) / 0.75, unit: '$m', places: 1, tol: 0.5,
    wrong: [{ value: r1(X.breakeven.stock * 0.75), say: 'That is the after-tax amount. Divide by 1 − 0.25.' }],
    solution: `Needed earnings: ${(niH / 120).toFixed(4)} × ${(120 + newSh).toFixed(2)} = ${(niH / 120 * (120 + newSh)).toFixed(1)}; available ${(niHr + niMr - feesAT).toFixed(1)}; gap ÷ 0.75 ≈ $${X.breakeven.stock.toFixed(1)} million a year, ${(X.breakeven.stock / X.synergiesRunRate).toFixed(1)} times the run-rate synergies.`,
  },
  {
    id: 'f10-ad-k5', type: 'mc', kind: 'applied',
    prompt: 'A buyer’s board believes its own shares are fairly priced but is unsure whether the promised synergies will arrive. It wants the target’s shareholders to share that risk. How should it pay?',
    options: ['Largely in its own shares', 'All in cash, because cash deals are usually accretive and so reassure investors about the synergies', 'All in cash with a fixed exchange ratio, so the sellers’ payment cannot change before completion', 'In cash borrowed at a floating rate, so the interest cost falls if the synergies disappoint'],
    answer: 0,
    feedback: { 1: 'In a cash deal the sellers walk away with the cash; the buyer’s shareholders bear all of the synergy risk.', 2: 'An exchange ratio belongs to a share deal; a cash deal has none.', 3: 'The type of debt changes interest-rate risk, not who bears the synergy risk.' },
    solution: 'Paid in shares, the target’s holders own part of the combined company (40% in the Harbour Street all-share case), so they bear that share of any shortfall. An earn-out is another way to share the risk.',
  },
  {
    id: 'f10-ad-k6', type: 'mc', kind: 'applied',
    prompt: `Paying all cash would take Harbour Street’s net debt from ${X.harbourLeverageNow.toFixed(2)} to ${X.leverageAfterCash.toFixed(2)} times EBITDA, with the new debt costing ${(DEAL.debtRate * 100).toFixed(2)}%. What does F09’s work on ratings and spreads add to the ${sg(A.cash.accretion)} accretion figure?`,
    options: ['Nothing: ratings depend only on size', 'The accretion would grow, because a lower credit rating lowers the interest rate lenders charge', 'A downgrade would raise its borrowing costs and equity risk', 'Leverage matters only to the lenders, never to the shareholders, whose EPS rises with more debt'],
    answer: 2,
    feedback: { 0: 'Ratings depend heavily on leverage and cash-flow cover.', 1: 'A lower rating raises spreads and so the interest rate.', 3: 'Higher leverage makes the equity riskier (F05) and raises the cost of all future borrowing.' },
    solution: 'More leverage means a lower rating, wider spreads on new and refinanced debt, possible covenant pressure, and riskier equity deserving a lower P/E. The small accretion assumes the 6.50% rate holds; a modestly higher rate would erase it.',
  },
];
