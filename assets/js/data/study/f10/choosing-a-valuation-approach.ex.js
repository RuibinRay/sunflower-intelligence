// choosing-a-valuation-approach.ex.js — F10 · Choosing a valuation approach: widgets, practice and the knowledge check.
// Figures from case.js (MORROW's balance sheet and options, DERIVED.morrow's DCF and bridge, DEAL and LBO); every num
// item's `check` recomputes its answer.
import { MORROW, LBO, DERIVED as D } from './case.js?v=47';
import * as DL from '../../../core/deals.js?v=47';

const f = (x, d = 1) => x.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const M = D.morrow, B = MORROW.balance, O = MORROW.options, N = MORROW.shares;
const r1 = (x) => Math.round(x * 10) / 10;
// the bridge as a function of the enterprise value, with the two wrong turns as switches
const bridgeAt = (ev, leases, options) => {
  const eq = DL.equityBridge({ ev, debt: B.debt, cash: B.cash, leases: leases ? B.leases : 0, minorities: B.minorities, pensions: B.pensionAfterTax, associates: B.associates }).equity;
  return { eq, per: options ? DL.perShareValue({ equity: eq, shares: N, options: O }).perShare : eq / N };
};

export const widgets = {
  'va-bridge': {
    type: 'formula', title: 'Morrow & Pike: from enterprise value to a value per share',
    intro: `Starts at the DCF enterprise value on 30 June 2029, $${f(M.ev)} million, with claims from the ${B.date} balance sheet (fictional).`,
    inputs: [
      { id: 'ev', label: 'Enterprise value ($m)', min: 1000, max: 1700, step: 0.1, value: r1(M.ev), fmt: 'num', unit: '$m' },
      { id: 'leases', label: 'Deduct the lease liabilities too (1 = yes)', min: 0, max: 1, step: 1, value: 0, fmt: 'int' },
      { id: 'opts', label: 'Count the employee options (1 = yes)', min: 0, max: 1, step: 1, value: 1, fmt: 'int' },
    ],
    compute: (v) => {
      const b = bridgeAt(v.ev, v.leases === 1, v.opts === 1), right = bridgeAt(v.ev, false, true);
      const evs = Array.from({ length: 15 }, (_, i) => 1000 + 50 * i);
      return {
        headline: { label: 'Value per share', value: `$${b.per.toFixed(2)}` },
        rows: [
          ['Debt − cash', `−$${f(B.debt - B.cash)}m`],
          ['Minority interest, pension after tax', `−$${f(B.minorities)}m, −$${f(B.pensionAfterTax)}m`],
          ['Associate (Lowland Green, 25%)', `+$${f(B.associates)}m`],
          ['Lease liabilities', v.leases === 1 ? `−$${f(B.leases)}m (rent already in FCFF: counted twice)` : 'not deducted (rent is in FCFF)'],
          ['Equity value', `$${f(b.eq)}m`],
          ['Change in value per share for a 1% change in EV', `${(((bridgeAt(v.ev * 1.01, v.leases === 1, v.opts === 1).per) / b.per - 1) * 100).toFixed(2)}%`],
          ['Consistent value (no lease deduction, options counted)', `$${right.per.toFixed(2)}`],
        ],
        note: v.leases === 1 || v.opts === 0 ? `Off the consistent basis by $${(b.per - right.per).toFixed(2)} a share.` : 'Consistent: leases left out because the rent is inside the cash flows, options diluting at the value they create.',
        chart: { kind: 'line', x: { label: 'Enterprise value ($m)', values: evs },
          series: [{ name: 'Value per share, consistent ($)', values: evs.map((e) => Math.round(bridgeAt(e, false, true).per * 100) / 100) },
            { name: 'Undisturbed price ($)', values: evs.map(() => MORROW.undisturbed.price) }],
          y: { label: '$ a share', format: 'num' } },
      };
    },
  },
};

// fictional figures used in the exercises
const T = { ev: 850, debt: 300, cash: 50, mi: 40, assoc: 25, pension: 60, tax: 0.25 };
const tEq = T.ev - T.debt + T.cash - T.mi - T.pension * (1 - T.tax) + T.assoc;
const G = { eq: 900, shares: 50, opts: [{ n: 3, strike: 12 }, { n: 2, strike: 20 }] };
const gPer = (G.eq + 3 * 12) / (G.shares + 3);

export const guided = [
  {
    id: 'f10-va-g1', type: 'num', kind: 'numerical',
    prompt: 'Tidewater Bottling (fictional, US GAAP) has an enterprise value of $850 million from free cash flows after rent. It has $300 million of debt, $50 million of cash, a $40 million minority interest in a bottling plant it controls, a 30% stake in a glass maker worth $25 million (an associate), and a $60 million pension deficit whose funding is tax-deductible at 25%. What is its equity value ($ million)?',
    answer: tEq, check: () => 850 - 300 + 50 - 40 - 60 * 0.75 + 25, unit: '$m', places: 0, tol: 0.5,
    wrong: [{ value: 525, say: 'That subtracts the pension deficit before tax. Paying it in is deductible, so the claim on the shareholders is 60 × (1 − 0.25) = 45.' },
      { value: 490, say: 'That subtracts the associate. Its income is not in the free cash flow, so its value is added.' }],
    hints: ['Subtract debt, the minority interest and the pension after tax; add cash and the associate.', '850 − 300 + 50 − 40 − 45 + 25.'],
    solution: 'Pension after tax: 60 × 0.75 = 45. Equity = 850 − 300 + 50 − 40 − 45 + 25 = $540 million. Leases are left out because the rent is already inside the cash flows.',
  },
  {
    id: 'f10-va-g2', type: 'steps', kind: 'numerical',
    prompt: 'A fictional software firm has an equity value of $900 million and 50 million shares. Employees hold 3 million options at $12 and 2 million at $20.',
    steps: [
      { id: 'f10-va-g2a', type: 'num', kind: 'numerical', prompt: 'What is the value per share if the options are ignored ($)?', answer: G.eq / G.shares, check: () => 900 / 50, unit: '$', places: 2, tol: 0.005, hints: ['Equity ÷ basic shares.'] },
      { id: 'f10-va-g2b', type: 'num', kind: 'numerical', prompt: 'Assume only the options at $12 are in the money. What is the value per share once they are exercised, the exercise money joining the equity ($)?', answer: gPer, check: () => (900 + 3 * 12) / (50 + 3), unit: '$', places: 2, tol: 0.005, wrong: [{ value: (900 + 36 + 40) / 55, say: 'At this value the $20 options are out of the money; leave them out.' }, { value: 900 / 53, say: 'The exercise money belongs to the shareholders too: add 3 × $12 to the equity.' }], hints: ['p = (equity + Σ nK) ÷ (shares + Σ n) over the options in the money.', '(900 + 36) ÷ 53.'] },
      { id: 'f10-va-g2c', type: 'num', kind: 'numerical', prompt: 'At that value, how many diluted shares does the treasury-stock method give (million, 3 decimals)?', answer: G.shares + 3 - 36 / gPer, check: () => 50 + 3 - (3 * 12) / ((900 + 36) / 53), unit: 'm', places: 3, tol: 0.001, wrong: [{ value: 53, say: 'The exercise money buys shares back at the value per share; subtract those.' }], hints: ['Net new shares = n − nK ÷ p.', '3 − 36 ÷ 17.66.'] },
    ],
    solution: `Ignoring options: 900 ÷ 50 = $18.00, so only the $12 options are in the money. With them: (900 + 36) ÷ 53 = $${gPer.toFixed(2)}, below $20, so the set is consistent. Diluted shares: 50 + 3 − 36 ÷ ${gPer.toFixed(2)} = ${f(G.shares + 3 - 36 / gPer, 3)} million; × $${gPer.toFixed(2)} = $900 million, the equity value.`,
  },
  {
    id: 'f10-va-g3', type: 'mc', kind: 'conceptual',
    prompt: 'A hotel group reports under IFRS 16, and an analyst values it from free cash flow built on its reported EBITDA. What should the analyst do with its lease liabilities in the bridge?',
    options: ['Subtract them like debt: the cash flows are before lease payments', 'Leave them out, because leases are operating items', 'Add them back, because the right-of-use assets are worth something', 'Subtract half, since lease payments are part interest and part repayment'],
    answer: 0,
    feedback: { 1: 'Under IFRS 16 the rent is no longer in EBITDA, so FCFF built on it is before lease payments: leaving the leases out would ignore the rent altogether.', 2: 'The right-of-use assets are the operations already valued in the enterprise value; adding them counts them twice.', 3: 'The split between interest and principal does not matter: the whole liability is a claim the cash flows have not paid.' },
    hints: ['Where is the rent: inside the cash flows or outside them?', 'IFRS 16 replaces rent in EBITDA with depreciation and interest.'],
    solution: 'Under IFRS 16 EBITDA is before lease costs, so a value built on it is before rent and the lease liabilities must come off like debt. For a US GAAP reporter such as Morrow & Pike the rent is inside EBITDA and the leases stay out.',
  },
  {
    id: 'f10-va-g4', type: 'classify', kind: 'conceptual',
    prompt: 'Which standard of value does each figure measure?',
    items: ['The price at which a few hundred shares of a listed company trade on the exchange', 'A food group’s estimate of what a rival is worth to it, including the costs it can cut by merging their factories', 'A tax valuer’s estimate of what a willing buyer would pay a willing seller for a family company’s shares, neither under pressure to deal', 'An analyst’s DCF of a company’s cash flows under its current management and strategy', 'An accountant’s estimate of the price market participants would pay for an acquired brand at the reporting date'],
    categories: ['Market value', 'Investment value', 'Fair market value', 'Intrinsic value', 'Fair value (IFRS 13)'],
    answer: [0, 1, 2, 3, 4],
    feedback: { 1: 'Synergies only this buyer can achieve make this the value to that buyer.', 2: 'The hypothetical willing buyer and seller is the tax standard.', 4: 'An exit price to market participants is the accounting standard.' },
    hints: ['Ask whose plans and which buyer each figure assumes.'],
    solution: 'The exchange price is market value; the food group’s figure includes its own synergies, so it is investment value; the tax valuer’s hypothetical willing buyer and seller is fair market value; the standalone DCF is intrinsic value; the accountant’s exit price to market participants is fair value under IFRS 13.',
  },
];

// Morrow & Pike variants for the independent items and the check
const eqM = M.equity;
const perNoAssoc = DL.perShareValue({ equity: eqM - B.associates, shares: N, options: O }).perShare;
const perPensionPre = DL.perShareValue({ equity: eqM - (B.pensionDeficit - B.pensionAfterTax), shares: N, options: O }).perShare;
const p30 = MORROW.june30.price;
const itm = O.filter((o) => o.strike < M.perShare), nI = itm.reduce((s, o) => s + o.n, 0), kI = itm.reduce((s, o) => s + o.n * o.strike, 0);
const nAll = O.reduce((s, o) => s + o.n, 0), kAll = O.reduce((s, o) => s + o.n * o.strike, 0);
const pensionGap = B.pensionDeficit - B.pensionAfterTax;
const dil30 = N + O.filter((o) => o.strike < p30).reduce((s, o) => s + o.n - o.n * o.strike / p30, 0);

export const independent = [
  {
    id: 'f10-va-i1', type: 'num', kind: 'numerical',
    prompt: `Morrow &amp; Pike’s bridge adds its 25% stake in Lowland Green Coffee Importers at $${f(B.associates, 0)} million. If an analyst forgot it, what value per share would the bridge give, with the options solved by the treasury-stock method ($)? (Equity value with the associate: $${f(eqM)} million; ${N} million shares; options ${O.map((o) => `${f(o.n)} million at $${o.strike}`).join(', ')}.)`,
    answer: perNoAssoc, check: () => { const e = eqM - 20; const p = (e + 1.2 * 18 + 0.9 * 26) / (40 + 2.1); return p; }, unit: '$', places: 2, tol: 0.005,
    wrong: [{ value: (eqM - B.associates) / N, say: 'That ignores the options. Solve p = (equity + Σ nK) ÷ (shares + Σ n) over the options in the money.' }, { value: (eqM + B.associates + kI) / (N + nI), say: `Forgetting the associate removes it from the equity: subtract the $${f(B.associates, 0)} million, don’t add it again.` }],
    solution: `Equity without the associate: ${f(eqM)} − ${f(B.associates, 0)} = $${f(eqM - B.associates)} million. At about $${((eqM - B.associates) / N).toFixed(2)} basic, the options at $${itm[0].strike} and $${itm[1].strike} are in the money: p = (${f(eqM - B.associates)} + ${f(kI)}) ÷ ${f(N + nI)} = $${perNoAssoc.toFixed(2)}, ${(M.perShare - perNoAssoc).toFixed(2)} below $${M.perShare.toFixed(2)}.`,
  },
  {
    id: 'f10-va-i2', type: 'num', kind: 'numerical',
    prompt: `On 30 June 2029 Morrow &amp; Pike’s shares trade at $${p30.toFixed(2)}. Using the treasury-stock method at that price, how many diluted shares does it have (million, 3 decimals)? It has ${N} million shares and options ${O.map((o) => `${f(o.n)} million at $${o.strike}`).join(', ')}.`,
    answer: dil30, check: () => 40 + (1.2 + 0.9 + 0.7) - (1.2 * 18 + 0.9 * 26 + 0.7 * 34) / 36.9, unit: 'm', places: 3, tol: 0.001,
    wrong: [{ value: N + nAll, say: `The exercise money buys shares back at $${p30.toFixed(2)}; only the net new shares dilute.` }, { value: N + nI - kI / p30, say: `At $${p30.toFixed(2)} the options at $${O[2].strike} are in the money too.` }],
    solution: `All three tranches are in the money at $${p30.toFixed(2)}. Exercise money: ${O.map((o) => f(o.n * o.strike)).join(' + ')} = $${f(kAll)} million, buying back ${f(kAll)} ÷ ${p30.toFixed(2)} = ${f(kAll / p30, 3)} million shares. Diluted: ${N} + ${f(nAll)} − ${f(kAll / p30, 3)} = ${f(dil30, 3)} million (the case’s ${f(M.market.june30.diluted, 3)}), so the market values the equity at $${f(p30 * dil30)} million.`,
  },
  {
    id: 'f10-va-i3', type: 'classify', kind: 'applied',
    prompt: 'Which approach would you lead with for each business (fictional)?',
    items: ['A company whose only assets are twelve let office buildings, each with recent sales of similar buildings nearby', 'A regional water utility with regulated prices and steady, forecastable cash flows', 'A mid-sized grocer being priced for a sale, with ten listed grocers and five recent grocery takeovers to compare', 'The shares of a miner whose debts exceed the value of its mines and are due in three years'],
    categories: ['Asset-based', 'Discounted cash flow', 'Relative (multiples)', 'Contingent-claim (option)'],
    answer: [0, 1, 2, 3],
    feedback: { 0: 'A holding company is worth roughly the value of what it holds; the buildings can be valued one by one from comparable sales.', 3: 'With debts above the asset value, the shares are a call on the assets: worth something only because the assets might recover before the debt is due.' },
    solution: 'The property company is valued asset by asset; the utility’s forecastable cash flows suit a DCF; the grocer has close peers and recent deals for multiples (a cross-check DCF is still wise); the miner’s equity is an option on its assets with the debt as the strike price.',
  },
  {
    id: 'f10-va-i4', type: 'mc', kind: 'conceptual',
    prompt: 'Why does a buyer of all of a company’s shares usually pay more than the price of a few shares on the exchange?',
    options: ['Buying many shares at once pushes up the price, and the buyer cannot avoid that cost', 'Control lets the buyer change strategy, costs and financing, and it pays for the value of the changes', 'The exchange price is a minority price that is always too low because small investors are badly informed', 'Takeover rules require a premium of at least a fixed percentage above the market price'],
    answer: 1,
    feedback: { 0: 'Buying pressure is real in the market, but a negotiated offer is set by what the buyer can do with the business.', 2: 'The market price of a minority stake can be a fair price for what it is: a share with no say in how the company is run.', 3: 'Takeover rules govern disclosure and equal treatment; they do not set a minimum premium.' },
    solution: 'A minority share gives no say. Control lets the buyer cut costs, change strategy or financing and combine the business with its own; a buyer pays for some of what those changes are worth to it.',
  },
  {
    id: 'f10-va-i5', type: 'num', kind: 'applied',
    prompt: `By what percentage does ${LBO.sponsor}’s $${LBO.proposal.toFixed(2)} proposal exceed Morrow &amp; Pike’s standalone DCF value of $${M.perShare.toFixed(2)} a share (%)?`,
    answer: (LBO.proposal / M.perShare - 1) * 100, check: () => (32 / ((M.equity + 45) / 42.1) - 1) * 100, unit: '%', places: 1, tol: 0.05,
    wrong: [{ value: (LBO.proposal / MORROW.undisturbed.price - 1) * 100, say: 'That is the premium to the undisturbed price. The question asks about the DCF value.' }],
    solution: `${LBO.proposal.toFixed(2)} ÷ ${M.perShare.toFixed(2)} − 1 = ${((LBO.proposal / M.perShare - 1) * 100).toFixed(1)}%. The premium to the undisturbed $${MORROW.undisturbed.price.toFixed(2)} is larger, ${((LBO.proposal / MORROW.undisturbed.price - 1) * 100).toFixed(1)}%, because the DCF sits a little above that price.`,
  },
];

export const check = [
  {
    id: 'f10-va-k1', type: 'mc', kind: 'conceptual',
    prompt: 'A food group buys a bakery chain and must record the chain’s brand at fair value under IFRS 13. The group could earn more from the brand than anyone else, by selling it through its own shops. What does the fair value include?',
    options: ['The full value to the group, including what selling the brand through its own shops adds', 'The price market participants would pay, on their assumptions, not the group’s plans', 'The brand’s historical cost to the bakery chain, adjusted for amortisation', 'Nothing until the brand is sold, because unrealised gains are never recognised in accounts'],
    answer: 1,
    feedback: { 0: 'That is investment value: IFRS 13 uses market participants’ assumptions, not one owner’s plans.', 2: 'Historical cost is a different measurement basis, not fair value.', 3: 'In an acquisition the identifiable assets are measured at fair value on the acquisition date.' },
    solution: 'IFRS 13 fair value is an exit price to market participants, using their assumptions. Benefits only this owner can get belong in investment value, not fair value.',
  },
  {
    id: 'f10-va-k2', type: 'num', kind: 'numerical',
    prompt: 'A fictional distributor reports under IFRS 16 and has been valued at $1,200 million from cash flows before lease payments. It has $350 million of debt, $80 million of cash, $150 million of lease liabilities and $50 million of preferred shares. What is the common equity worth ($ million)?',
    answer: 730, check: () => 1200 - 350 + 80 - 150 - 50, unit: '$m', places: 0, tol: 0.5,
    wrong: [{ value: 880, say: 'The cash flows are before lease payments, so the lease liabilities must come off too.' }, { value: 780, say: 'Preferred shares rank ahead of common shares: subtract them.' }],
    solution: '1,200 − 350 + 80 − 150 − 50 = $730 million.',
  },
  {
    id: 'f10-va-k3', type: 'num', kind: 'numerical',
    prompt: 'A fictional firm’s equity is worth $600 million on 40 million shares. Employees hold 4 million options at $10 and 2 million at $25. What is the value per share, solving for the options in the money ($)?',
    answer: (600 + 40) / 44, check: () => { const p = (600 + 4 * 10) / (40 + 4); return p < 25 ? p : (600 + 40 + 50) / 46; }, unit: '$', places: 2, tol: 0.005,
    wrong: [{ value: 15, say: 'That ignores the options entirely.' }, { value: 600 / 44, say: 'Add the exercise money, 4 × $10, to the equity.' }],
    solution: 'Basic value $15.00, so only the $10 options are in the money. p = (600 + 40) ÷ 44 = $14.55, still below $25: consistent.',
  },
  {
    id: 'f10-va-k4', type: 'mc', kind: 'applied',
    prompt: `An analyst’s draft of Morrow &amp; Pike’s bridge subtracts its $${f(B.leases, 0)} million of lease liabilities. Morrow &amp; Pike reports under US GAAP and the forecast FCFF is after its $${f(B.rent)} million of rent. What is wrong?`,
    options: ['Nothing: leases are debt and must always be subtracted', 'The rent is counted twice, once in the cash flows and again as a claim', 'Only the right-of-use asset should be subtracted, not the liability', 'The leases should be subtracted at half their value because they are operating leases'],
    answer: 1,
    feedback: { 0: 'Leases can be treated as debt, but only if the rent is taken out of the cash flows as well.', 2: 'The right-of-use asset is part of the operations already valued; it is not a claim.', 3: 'There is no such convention; the question is where the rent sits.' },
    solution: `Under US GAAP the operating lease cost is inside EBITDA and FCFF. Subtracting the leases as well charges the rent twice and lowers the value from $${M.perShare.toFixed(2)} to $${bridgeAt(M.ev, true, true).per.toFixed(2)} a share.`,
  },
  {
    id: 'f10-va-k5', type: 'mc', kind: 'conceptual',
    prompt: 'A group owns 80% of a subsidiary, which it consolidates, and 30% of an associate, which it accounts for with the equity method. In the bridge from its enterprise value to its equity value, what happens to each?',
    options: ['Add both stakes, since both are investments the group owns', 'Subtract the subsidiary’s minority interest and add the value of the associate', 'Subtract both, since neither is fully owned', 'Add the subsidiary’s minority interest and subtract the associate'],
    answer: 1,
    feedback: { 0: 'The subsidiary is already in the consolidated cash flows at 100%; only the 20% that others own needs adjusting.', 2: 'The associate is not in the cash flows, so it must be added, not subtracted.', 3: 'The signs are reversed: the minority owners’ share is a claim, the associate an asset outside FCFF.' },
    solution: 'The subsidiary is in FCFF at 100%, so the 20% minority interest comes off. The associate’s income is a single line below EBIT, outside FCFF, so the value of the 30% stake is added.',
  },
  {
    id: 'f10-va-k6', type: 'num', kind: 'applied',
    prompt: `If Morrow &amp; Pike’s bridge subtracted its pension deficit before tax ($${f(B.pensionDeficit, 0)} million) instead of after tax ($${f(B.pensionAfterTax, 0)} million), what value per share would it give, with the options solved ($)?`,
    answer: perPensionPre, check: () => (M.equity - 3 + 45) / 42.1, unit: '$', places: 2, tol: 0.005,
    wrong: [{ value: (M.equity - pensionGap) / N, say: `Count the options: solve with the $${itm[0].strike} and $${itm[1].strike} tranches in the money.` }],
    solution: `Equity falls by ${f(B.pensionDeficit, 0)} − ${f(B.pensionAfterTax, 0)} = $${f(pensionGap, 0)} million to $${f(M.equity - pensionGap)} million; p = (${f(M.equity - pensionGap)} + ${f(kI)}) ÷ ${f(N + nI)} = $${perPensionPre.toFixed(2)}, ${Math.round((M.perShare - perPensionPre) * 100)} cents less.`,
  },
];
