// sum-of-the-parts.ex.js — F10 · Sum of the parts: widgets, practice and the knowledge check (answer keys live here).
// Figures from case.js (HARBOUR, SEGMENTS, CORPORATE, ACTIVIST, DERIVED.harbour) and core/deals.js; companies named only
// in an exercise are fictional and defined in it. Every num item's `check` recomputes.
import { HARBOUR as H, SEGMENTS, CORPORATE, ACTIVIST as A, TAX, DERIVED as D } from './case.js?v=48';
import * as DL from '../../../core/deals.js?v=48';

const S = D.harbour.sotp, B = D.harbour.breakUp;
const seg = (id) => SEGMENTS.find((s) => s.id === id);
const FR = seg('frozen');
const netDebt = H.balance.debt - H.balance.cash, claims = netDebt + H.balance.pensionAfterTax;
const marketEv = H.undisturbed.price * H.shares + claims;
const r2 = (x) => Math.round(x * 100) / 100;

// the sum of the parts and break-up for any multiples and yearly separation cost
const run = (v) => {
  const sotp = DL.sumOfParts({
    segments: [{ name: 'Coffee', metric: seg('coffee').ebitda, multiple: v.co }, { name: 'Snacks', metric: seg('snacks').ebitda, multiple: v.sn }, { name: 'Frozen meals', metric: FR.ebitda, multiple: v.fr }],
    corporate: { cost: CORPORATE.cost, multiple: v.cm }, netDebt, claims: H.balance.pensionAfterTax, shares: H.shares, marketEv,
  });
  const yearly = v.yearly * A.dissynergyMultiple, sep = A.separationCosts * (1 - TAX), tax = TAX * Math.max(0, FR.ebitda * v.fr - A.frozenTaxBasis);
  const buEv = sotp.ev - yearly - sep - tax, buPs = (buEv - claims) / H.shares;
  return { sotp, yearly, sep, tax, buEv, buPs };
};

export const widgets = {
  'sp-sotp': {
    type: 'formula',
    title: 'Harbour Street Foods: sum of the parts and break-up value',
    intro: `Harbour Street Foods (fictional): segment EBITDA Coffee $${seg('coffee').ebitda.toFixed(1)}m, Snacks $${seg('snacks').ebitda.toFixed(1)}m, Frozen meals $${FR.ebitda.toFixed(1)}m; head office $${CORPORATE.cost.toFixed(1)}m a year; net debt and pension $${claims.toFixed(0)}m; ${H.shares}m shares at $${H.undisturbed.price.toFixed(2)} (14 May). The break-up adds separation costs of $${A.separationCosts}m before tax and tax on selling Frozen meals at its segment value.`,
    inputs: [
      { id: 'co', label: 'Coffee EV/EBITDA', min: 7, max: 15, step: 0.1, value: seg('coffee').multiple, fmt: 'num', unit: '×' },
      { id: 'sn', label: 'Snacks EV/EBITDA', min: 6, max: 14, step: 0.1, value: seg('snacks').multiple, fmt: 'num', unit: '×' },
      { id: 'fr', label: 'Frozen meals EV/EBITDA', min: 4, max: 10, step: 0.1, value: FR.multiple, fmt: 'num', unit: '×' },
      { id: 'cm', label: 'Head-office cost multiple', min: 0, max: 12, step: 0.5, value: CORPORATE.multiple, fmt: 'num', unit: '×' },
      { id: 'yearly', label: 'Dis-synergies + stranded costs a year ($m)', min: 0, max: 50, step: 1, value: A.dissynergies + A.strandedCosts, fmt: 'int' },
    ],
    compute: (v) => {
      const x = run(v), disc = x.sotp.discount;
      return {
        headline: { label: 'Sum of the parts per share', value: `$${x.sotp.perShare.toFixed(2)}` },
        rows: [
          ...x.sotp.rows.map((r) => [`${r.name}: ${r.metric.toFixed(1)} × ${r.multiple.toFixed(1)}`, `$${r.ev.toFixed(0)}m`]),
          ['Head office', `−$${(-x.sotp.corporateValue).toFixed(0)}m`],
          ['Enterprise value', `$${x.sotp.ev.toFixed(0)}m`],
          [disc >= 0 ? 'Conglomerate discount (on EV)' : 'Market premium over the parts (on EV)', `${(Math.abs(disc) * 100).toFixed(1)}%`],
          ['Break-up costs (capitalised, after tax)', `$${(x.yearly + x.sep + x.tax).toFixed(1)}m`],
          ['Break-up value per share', `$${x.buPs.toFixed(2)}`],
        ],
        note: x.buPs > H.undisturbed.price ? `After its costs the break-up is worth $${(x.buPs - H.undisturbed.price).toFixed(2)} a share more than the 14 May price.` : 'After its costs the break-up is worth no more than the 14 May price: the paper discount does not survive the separation.',
        chart: { kind: 'bar', x: { label: 'Value per share', values: ['Market, 14 May', 'Market, 30 June', 'Sum of the parts', 'After break-up costs'] },
          series: [{ name: '$ per share', values: [H.undisturbed.price, H.june30.price, r2(x.sotp.perShare), r2(x.buPs)] }], y: { label: '$ per share', format: 'num' } },
      };
    },
  },
};

// fictional figures for exercises
const ASH = { eng: { ebitda: 90, multiple: 8 }, soft: { ebitda: 40, multiple: 16 }, corp: { cost: 10, multiple: 8 }, netDebt: 500, shares: 50 };
const ashEv = ASH.eng.ebitda * ASH.eng.multiple + ASH.soft.ebitda * ASH.soft.multiple - ASH.corp.cost * ASH.corp.multiple;
const ashPs = (ashEv - ASH.netDebt) / ASH.shares;

export const guided = [
  {
    id: 'f10-sp-g1', type: 'steps', kind: 'numerical',
    prompt: `Harbour Street’s segments (fictional) are worth $${S.segmentsEv.toLocaleString('en-US')} million on their peers’ multiples. Head-office costs of $${CORPORATE.cost.toFixed(1)} million a year are capitalised at ${CORPORATE.multiple.toFixed(1)}×. Net debt is $${netDebt.toLocaleString('en-US')} million, the pension deficit after tax $${H.balance.pensionAfterTax} million, and there are ${H.shares} million shares.`,
    steps: [
      { id: 'f10-sp-g1a', type: 'num', kind: 'numerical', prompt: 'What is the sum-of-the-parts enterprise value ($ millions)?', answer: 4018, check: () => S.segmentsEv - CORPORATE.cost * CORPORATE.multiple, unit: '$m', places: 0, tol: 0.5,
        wrong: [{ value: 4318, say: 'That subtracts the yearly cost once. Capitalise it: 40 × 8.5 = 340.' }, { value: 4358, say: 'That leaves out the head office, a real yearly cost to the group.' }],
        hints: ['Subtract the capitalised head-office cost from the segments’ total.', '4,358 − 40 × 8.5.'] },
      { id: 'f10-sp-g1b', type: 'num', kind: 'numerical', prompt: 'What is it worth per share ($, 2 decimals)?', answer: 24.23, check: () => (S.segmentsEv - CORPORATE.cost * CORPORATE.multiple - claims) / H.shares, unit: '$', places: 2, tol: 0.005,
        wrong: [{ value: 24.48, say: 'You subtracted the net debt but not the pension deficit, which is also a claim ahead of the shareholders.' }, { value: 33.48, say: 'That divides the enterprise value by the shares. Subtract the net debt and pension first.' }],
        hints: ['Equity = enterprise value − net debt − pension deficit after tax.', '(4,018 − 1,080 − 30) ÷ 120.'] },
    ],
    solution: `Enterprise value = ${S.segmentsEv} − ${CORPORATE.cost} × ${CORPORATE.multiple} = $${S.ev} million. Equity = ${S.ev} − ${netDebt} − ${H.balance.pensionAfterTax} = $${S.equity} million; ÷ ${H.shares} = $${S.perShare.toFixed(2)} a share.`,
  },
  {
    id: 'f10-sp-g2', type: 'num', kind: 'numerical',
    prompt: `At $${H.undisturbed.price.toFixed(2)} a share Harbour Street’s market enterprise value is $${marketEv.toLocaleString('en-US')} million; its sum of the parts is $${S.ev.toLocaleString('en-US')} million. What is the conglomerate discount on enterprise value (%, 1 decimal)?`,
    answer: 11.4, check: () => (1 - marketEv / S.ev) * 100, unit: '%', places: 1, tol: 0.05,
    wrong: [{ value: 12.9, say: 'That divides the gap by the market value. The discount is measured against the sum of the parts.' }, { value: 15.8, say: 'That is the discount on equity (market capitalisation against equity value). The question asks for enterprise value.' }],
    hints: ['Discount = 1 − market EV ÷ sum-of-the-parts EV.', '1 − 3,558 ÷ 4,018.'],
    solution: `1 − ${marketEv} ÷ ${S.ev} = ${(S.discount * 100).toFixed(1)}%. On equity it is 1 − ${(H.undisturbed.price * H.shares).toFixed(0)} ÷ ${S.equity} = ${((1 - H.undisturbed.price * H.shares / S.equity) * 100).toFixed(1)}%.`,
  },
  {
    id: 'f10-sp-g3', type: 'steps', kind: 'numerical',
    prompt: `Pell Street’s plan (fictional) sells Frozen meals for its segment value of $${(FR.ebitda * FR.multiple).toLocaleString('en-US')} million. Its tax basis is $${A.frozenTaxBasis} million; the tax rate is ${TAX * 100}%. The separation will also cost $${A.separationCosts} million before tax, which is deductible.`,
    steps: [
      { id: 'f10-sp-g3a', type: 'num', kind: 'numerical', prompt: 'What tax is due on the sale ($ millions, 2 decimals)?', answer: 117.75, check: () => TAX * (FR.ebitda * FR.multiple - A.frozenTaxBasis), unit: '$m', places: 2, tol: 0.005,
        wrong: [{ value: 267.75, say: 'That taxes the whole sale price. Tax is due on the gain over the tax basis.' }], hints: ['Gain = sale price − tax basis.', '25% × (1,071 − 600).'] },
      { id: 'f10-sp-g3b', type: 'num', kind: 'numerical', prompt: 'What do the separation costs cost after tax ($ millions, 2 decimals)?', answer: 33.75, check: () => A.separationCosts * (1 - TAX), unit: '$m', places: 2, tol: 0.005,
        wrong: [{ value: 11.25, say: 'That is the tax saved. The after-tax cost is the other 75%.' }], hints: ['A deductible cost saves tax at 25%.'] },
    ],
    solution: `Tax on the sale = ${TAX} × (${FR.ebitda * FR.multiple} − ${A.frozenTaxBasis}) = $${B.saleTax.toFixed(2)} million. Separation after tax = ${A.separationCosts} × ${1 - TAX} = $${B.separation.toFixed(2)} million.`,
  },
  {
    id: 'f10-sp-g4', type: 'mc', kind: 'conceptual',
    prompt: 'Why is Harbour Street’s unallocated head-office cost subtracted as a capitalised amount rather than ignored?',
    options: [
      'It is a recurring cost that the segments’ cash flows must bear every year',
      'Accounting standards require unallocated costs to be deducted from enterprise value',
      'It will disappear once the segments are separated',
      'It is paid only once, when the group is formed',
    ],
    answer: 0,
    feedback: { 1: 'It is a valuation choice about cash flows, not an accounting requirement.', 2: 'Separation usually raises central costs (stranded costs); it does not remove the need for boards and finance teams.', 3: 'It recurs every year, which is why it is capitalised like a negative segment.' },
    hints: ['Who pays for the board, group finance and the listing?', 'Is the cost one-off or recurring?'],
    solution: 'Segment EBITDA is before the head office, but the group pays for it every year. Capitalised at about the group’s multiple, it is a negative segment: −$340 million for Harbour Street.',
  },
];

export const independent = [
  {
    id: 'f10-sp-i1', type: 'num', kind: 'numerical',
    prompt: `Ashby Industrial (fictional) has an engineering division (EBITDA $${ASH.eng.ebitda} million; peers trade at ${ASH.eng.multiple}×) and a software division (EBITDA $${ASH.soft.ebitda} million; peers at ${ASH.soft.multiple}×). Head office costs $${ASH.corp.cost} million a year (capitalise at ${ASH.corp.multiple}×). Net debt is $${ASH.netDebt} million and there are ${ASH.shares} million shares. What is the sum of the parts per share ($, 2 decimals)?`,
    answer: 15.6, check: () => ashPs, unit: '$', places: 2, tol: 0.005,
    wrong: [{ value: 17.2, say: 'That leaves out the head office: subtract 10 × 8 = 80.' }, { value: 25.6, say: 'That leaves out the net debt: shareholders own what is left after it.' }],
    solution: `${ASH.eng.ebitda} × ${ASH.eng.multiple} + ${ASH.soft.ebitda} × ${ASH.soft.multiple} − ${ASH.corp.cost} × ${ASH.corp.multiple} = $${ashEv} million; less ${ASH.netDebt} = $${ashEv - ASH.netDebt} million; ÷ ${ASH.shares} = $${ashPs.toFixed(2)}.`,
  },
  {
    id: 'f10-sp-i2', type: 'num', kind: 'numerical',
    prompt: `Suppose a buyer paid 8.0× instead of ${FR.multiple.toFixed(1)}× EBITDA of $${FR.ebitda.toFixed(1)} million for Harbour Street’s Frozen meals, with the gain taxed at ${TAX * 100}%. By how much would the break-up value per share rise (${H.shares} million shares; $, 2 decimals)?`,
    answer: 0.96, check: () => FR.ebitda * (8 - FR.multiple) * (1 - TAX) / H.shares, unit: '$', places: 2, tol: 0.005,
    wrong: [{ value: 1.28, say: 'That ignores the tax: the extra proceeds are all gain, taxed at 25%.' }, { value: 0.32, say: 'That is the extra tax alone. The rise is the extra proceeds less the extra tax.' }],
    solution: `Extra proceeds ${FR.ebitda} × 1.0 = $${FR.ebitda} million; extra tax 25% of that; after tax $${(FR.ebitda * 0.75).toFixed(2)} million ÷ ${H.shares} = $${(FR.ebitda * 0.75 / H.shares).toFixed(2)} a share.`,
  },
  {
    id: 'f10-sp-i3', type: 'classify', kind: 'conceptual',
    prompt: 'For Pell Street’s break-up of Harbour Street, does each item reduce the value shareholders end up with, or leave it unchanged?',
    items: ['Lost purchasing scale once Snacks buys alone', 'Moving $200 million of the group’s debt from Coffee to Snacks', 'Tax on the gain from selling Frozen meals', 'A second board and finance team for the spun-off Snacks', 'Distributing Snacks’ shares in a spin-off that qualifies as tax-free'],
    categories: ['Reduces value', 'Leaves the total unchanged'],
    answer: [0, 1, 0, 0, 1],
    feedback: { 0: 'Dis-synergies cut EBITDA every year.', 1: 'Splitting the debt moves value between the pieces; the total claim is the same.', 2: 'Tax is a cash cost of selling.', 3: 'Stranded costs are an extra yearly cost.', 4: 'A qualifying spin-off triggers no tax; shareholders simply hold two companies’ shares.' },
    solution: 'Dis-synergies, stranded costs and taxes are real costs. Re-splitting the debt and a tax-free distribution change who holds what, not the total.',
  },
  {
    id: 'f10-sp-i4', type: 'mc', kind: 'conceptual',
    prompt: 'Graham, Lemmon and Wolf (2002) studied firms that expanded by acquiring other businesses. What did they conclude about the fall in the acquirers’ excess values?',
    options: [
      'It came entirely from overpaying for the acquisitions, as the announcement returns showed',
      'Much of it arose because the units acquired were already trading at a discount',
      'It disappeared once the firms changed how they reported their segments to investors',
      'It was larger for acquisitions in the same industry',
    ],
    answer: 1,
    feedback: { 0: 'They found the combined market reaction to the announcements was positive; the fall was largely about what was bought.', 2: 'They reported no decline from reporting changes alone.', 3: 'That is not their finding; their point is the discount the targets already carried.' },
    solution: 'Much of the decline in excess value came from buying business units that were already discounted, not from diversification destroying value, which is why they argue the benchmark for measuring the discount needs reconsidering.',
  },
  {
    id: 'f10-sp-i5', type: 'num', kind: 'numerical',
    prompt: `Harbour Street’s sum of the parts is $${S.ev.toLocaleString('en-US')} million against a market enterprise value of $${marketEv.toLocaleString('en-US')} million. If all three segment multiples were cut by the same number of turns, how many would close the gap (turns, 2 decimals)? Segment EBITDA totals $${SEGMENTS.reduce((s, x) => s + x.ebitda, 0).toFixed(1)} million.`,
    answer: 0.98, check: () => (S.ev - marketEv) / SEGMENTS.reduce((s, x) => s + x.ebitda, 0), unit: 'turns', places: 2, tol: 0.005,
    wrong: [{ value: 1.07, say: 'That divides by group EBITDA (after the head office). The cut applies to the segments’ multiples, so divide by segment EBITDA.' }],
    solution: `Gap ${S.ev - marketEv} ÷ ${SEGMENTS.reduce((s, x) => s + x.ebitda, 0)} = ${((S.ev - marketEv) / SEGMENTS.reduce((s, x) => s + x.ebitda, 0)).toFixed(2)} turns: less than one turn on each segment removes the whole discount.`,
  },
];

export const check = [
  {
    id: 'f10-sp-k1', type: 'mc', kind: 'conceptual',
    prompt: 'What does a conglomerate discount measure?',
    options: [
      'The tax a group would pay on selling its divisions',
      'The premium a buyer would have to pay over the market price to buy the whole group',
      'How far the market values a group below the sum of its separately valued parts',
      'The cost of running the group’s head office',
    ],
    answer: 2,
    feedback: { 0: 'Taxes are one of the costs of a break-up, not the discount itself.', 1: 'A takeover premium is measured against the market price, not the parts.', 3: 'Head-office costs are subtracted in the sum of the parts before the discount is measured.' },
    solution: 'The discount compares the market value of the group with the sum of its parts valued as stand-alone businesses, net of head-office costs, on the same basis.',
  },
  {
    id: 'f10-sp-k2', type: 'num', kind: 'numerical',
    prompt: `Harbour Street’s sum of the parts gives equity of $${S.equity.toLocaleString('en-US')} million. At $${H.undisturbed.price.toFixed(2)} its ${H.shares} million shares are worth $${(H.undisturbed.price * H.shares).toLocaleString('en-US')} million. What is the conglomerate discount on equity (%, 1 decimal)?`,
    answer: 15.8, check: () => (1 - H.undisturbed.price * H.shares / S.equity) * 100, unit: '%', places: 1, tol: 0.05,
    wrong: [{ value: 18.8, say: 'That divides the gap by the market capitalisation. Measure it against the sum-of-the-parts equity.' }, { value: 11.4, say: 'That is the discount on enterprise value.' }],
    solution: `1 − ${(H.undisturbed.price * H.shares).toFixed(0)} ÷ ${S.equity} = ${((1 - H.undisturbed.price * H.shares / S.equity) * 100).toFixed(1)}%.`,
  },
  {
    id: 'f10-sp-k3', type: 'num', kind: 'numerical',
    prompt: `Harbour Street’s sum of the parts is $${S.ev.toLocaleString('en-US')} million (enterprise value). A break-up would cost $${B.costs.toFixed(1)} million after tax. Net debt and the pension deficit total $${claims.toLocaleString('en-US')} million and there are ${H.shares} million shares. What is the break-up value per share ($, 2 decimals)?`,
    answer: 21.27, check: () => (S.ev - B.costs - claims) / H.shares, unit: '$', places: 2, tol: 0.005,
    wrong: [{ value: 24.23, say: 'That is the sum of the parts before the break-up costs.' }, { value: 30.52, say: 'That leaves out the net debt and pension.' }],
    solution: `(${S.ev} − ${B.costs} − ${claims}) ÷ ${H.shares} = $${B.perShare.toFixed(2)}.`,
  },
  {
    id: 'f10-sp-k4', type: 'mc', kind: 'applied',
    prompt: `Pell Street says its break-up is worth ${((B.perShare / H.june30.price - 1) * 100).toFixed(1)}% more than Harbour Street’s 30 June price of $${H.june30.price.toFixed(2)}. Against the undisturbed $${H.undisturbed.price.toFixed(2)} it is ${((B.perShare / H.undisturbed.price - 1) * 100).toFixed(1)}%. What best explains the difference?`,
    options: [
      'The break-up costs were lower on 30 June',
      'The segment multiples of the peers rose between 14 May and 30 June',
      'Harbour Street issued new shares to pay for its offer after 14 May',
      'Harbour Street’s shares fell after it offered for Morrow & Pike',
    ],
    answer: 3,
    feedback: { 0: 'The cost estimates are the same; only the share price used for comparison changed.', 1: 'The same segment multiples are used in both comparisons.', 2: 'The share count is unchanged; the offer has not completed.' },
    solution: `Harbour Street’s shares fell from $${H.undisturbed.price.toFixed(2)} to $${H.june30.price.toFixed(2)} after its offer: part of Pell Street’s case is shareholders’ doubt about the Morrow &amp; Pike deal, not the break-up itself.`,
  },
  {
    id: 'f10-sp-k5', type: 'multi', kind: 'applied',
    prompt: 'An analyst’s sum of the parts for a group gives $30 a share against a $25 share price. Which of these would make you doubt that a break-up would release the $5? (Choose all that apply.)',
    options: ['Each segment is valued at the multiple of its fastest-growing peer', 'The head-office cost has been left out', 'Selling one division would trigger a large tax bill', 'The group’s net debt is shown separately from the segments'],
    answer: [0, 1, 2],
    feedback: { 3: 'Net debt is subtracted once, after the segments: that is the right treatment.' },
    solution: 'Generous multiples and a missing head office overstate the parts; taxes (and dis-synergies and stranded costs) reduce what a break-up delivers. Subtracting net debt once below the segments is correct.',
  },
];
