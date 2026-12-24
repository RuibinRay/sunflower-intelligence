// young-cyclical-and-distressed.ex.js — F10 · Young, cyclical and distressed companies: widgets, practice and the
// knowledge check. Figures from case.js (LANTERN, BREWBOX, CARRICK, KESTREL, KESTREL_MERTON, KESTREL_VALUES, DERIVED);
// every num item's `check` recomputes its answer.
import { LANTERN, BREWBOX, CARRICK, KESTREL, KESTREL_MERTON, KESTREL_VALUES, TAX, DERIVED as D } from './case.js?v=50';
import * as DL from '../../../core/deals.js?v=50';

const f = (x, d = 1) => x.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const pc = (x, d = 1) => (x * 100).toFixed(d);
const KM = KESTREL_MERTON, KV = KESTREL_VALUES, MT = D.kestrel.merton, r = MT.r, mcap = KESTREL.mve[KESTREL.mve.length - 1];
const call = (V, sigma, T) => DL.equityAsCall({ V, D: KM.D, T, r, sigma });

export const widgets = {
  'yc-merton': {
    type: 'formula', title: 'Kestrel Retail’s equity as a call option',
    intro: `Debt of $${f(KM.D, 0)} million treated as one zero-coupon claim; risk-free rate ${pc(KM.rAnnual, 2)}% a year (${pc(r, 2)}% continuously compounded). Kestrel’s market value at the end of 2028 was $${f(mcap)} million (fictional).`,
    inputs: [
      { id: 'V', label: 'Value of the assets ($m)', min: 200, max: 1400, step: 10, value: KM.V, fmt: 'num', unit: '$m' },
      { id: 'sigma', label: 'Volatility of the assets', min: 10, max: 80, step: 1, value: Math.round(KM.sigma * 100), fmt: 'pct' },
      { id: 'T', label: 'Years until the debt falls due', min: 1, max: 10, step: 0.5, value: KM.T, fmt: 'num', unit: 'years' },
    ],
    compute: (v) => {
      const m = call(v.V, v.sigma / 100, v.T), pvD = KM.D * Math.exp(-r * v.T);
      const Vs = Array.from({ length: 13 }, (_, i) => 200 + 100 * i);
      return {
        headline: { label: 'Value of the equity', value: `$${f(m.equity)}m` },
        rows: [
          ['Value of the debt (assets − equity)', `$${f(m.debt)}m for $${f(KM.D, 0)}m face`],
          ['Yield on the debt (continuous)', `${pc(m.yield, 2)}%, spread ${pc(m.spread, 2)} points`],
          ['Risk-neutral probability the assets end below the debt', `${pc(m.pDefault, 1)}%`],
          ['Equity if the debt were due today (assets − face, at least 0)', `$${f(Math.max(0, v.V - KM.D))}m`],
          ['Present value of the face value', `$${f(pvD)}m`],
        ],
        note: v.V < pvD ? 'The assets are worth less than the present value of the debt: all of the equity’s value is time value, the chance that the assets recover before the debt is due.' : 'The assets exceed the present value of the debt: the equity has intrinsic value as well as time value.',
        chart: { kind: 'line', x: { label: 'Value of the assets ($m)', values: Vs },
          series: [{ name: `Equity, σ = ${v.sigma}%, T = ${v.T} ($m)`, values: Vs.map((x) => Math.round(call(x, v.sigma / 100, v.T).equity * 10) / 10) },
            { name: 'Payoff if the debt were due now ($m)', values: Vs.map((x) => Math.max(0, x - KM.D)) }],
          y: { label: '$m', format: 'num' } },
      };
    },
  },
};

const eq600 = call(600, KM.sigma, KM.T).equity, eqT3 = call(KM.V, KM.sigma, 3).equity;
const C = CARRICK, n = C.years.length, last5 = C.ebitMargin.slice(n - 5), m5 = last5.reduce((a, b) => a + b, 0) / 5;
const eps5 = (m5 * C.revenue[n - 1] - C.interest) * (1 - TAX) / C.shares, pe5 = C.price / eps5;

export const guided = [
  {
    id: 'f10-yc-g1', type: 'num', kind: 'numerical',
    prompt: 'A fictional biotech start-up would be worth $200 million if its drug is approved and $10 million (for its lab and patents) if not. Its investors put the chance of approval at 30%. What is its probability-weighted value ($ million)?',
    answer: 67, check: () => 0.3 * 200 + 0.7 * 10, unit: '$m', places: 1, tol: 0.05,
    wrong: [{ value: 60, say: 'If it fails, it is still worth $10 million: add 70% × 10.' }, { value: 105, say: 'That averages the two values as if each were equally likely. Weight them by 30% and 70%.' }],
    hints: ['Value = p(success) × success value + p(failure) × failure value.', '0.3 × 200 + 0.7 × 10.'],
    solution: '0.3 × 200 + 0.7 × 10 = 60 + 7 = $67 million.',
  },
  {
    id: 'f10-yc-g2', type: 'steps', kind: 'numerical',
    prompt: 'A fictional chemicals maker’s EBIT margins over the last five years were 4%, 10%, 6%, 12% and 8%, a full cycle. This year’s revenue is $500 million; it pays $5 million of interest and 25% tax, and has 10 million shares.',
    steps: [
      { id: 'f10-yc-g2a', type: 'num', kind: 'numerical', prompt: 'What is its average EBIT margin over the cycle (%)?', answer: 8, check: () => (4 + 10 + 6 + 12 + 8) / 5, unit: '%', places: 1, tol: 0.05, hints: ['Add the five margins and divide by 5.'] },
      { id: 'f10-yc-g2b', type: 'num', kind: 'numerical', prompt: 'What is its normalised EBIT ($ million)?', answer: 40, check: () => 0.08 * 500, unit: '$m', places: 1, tol: 0.05, wrong: [{ value: 60, say: 'That uses the 12% peak margin. Apply the average.' }], hints: ['Average margin × current revenue.'] },
      { id: 'f10-yc-g2c', type: 'num', kind: 'numerical', prompt: 'What are its normalised earnings per share ($)?', answer: 2.625, check: () => (40 - 5) * (1 - 0.25) / 10, unit: '$', places: 3, tol: 0.001, wrong: [{ value: 3, say: 'Deduct interest before tax: (40 − 5) × 0.75.' }], hints: ['(EBIT − interest) × (1 − tax) ÷ shares.'] },
    ],
    solution: 'Average margin (4 + 10 + 6 + 12 + 8) ÷ 5 = 8%. Normalised EBIT 8% × 500 = $40 million. EPS (40 − 5) × 0.75 ÷ 10 = $2.625.',
  },
  {
    id: 'f10-yc-g3', type: 'mc', kind: 'conceptual',
    prompt: 'The managers of a firm whose debts exceed the value of its assets propose a risky project that makes the firm’s assets more volatile but adds nothing to their expected value. Who gains, in the option view?',
    options: ['The lenders, because a riskier firm pays them a higher rate of interest', 'The shareholders, at the lenders’ expense', 'Nobody gains, because the project adds nothing to the firm’s expected value', 'Both groups gain, because volatility raises the value of the whole firm’s assets'],
    answer: 1,
    feedback: { 0: 'The lenders’ interest rate is fixed in their contract; with more volatile assets their claim, like a short put, loses value.', 2: 'The total is unchanged, but it is shared differently: the option holders gain and the lenders lose.', 3: 'The firm’s total value is unchanged by assumption; volatility only moves value between the claims.' },
    hints: ['How does volatility affect a call option’s value?', 'Equity + debt = assets.'],
    solution: 'Equity is a call on the assets, and a call is worth more when the underlying is more volatile. With assets fixed in value, the shareholders’ gain is the lenders’ loss.',
  },
  {
    id: 'f10-yc-g4', type: 'num', kind: 'numerical',
    prompt: `If Kestrel’s assets were worth $600 million instead of $${f(KM.V, 0)} million, with the same ${pc(KM.sigma, 0)}% volatility, $${f(KM.D, 0)} million of debt due in ${KM.T} years and ${pc(r, 3)}% continuous risk-free rate, what would its equity be worth ($ million)? You may use the widget.`,
    answer: eq600, check: () => { const V = 600, Dv = 920, T = 5, s = 0.35, rr = Math.log(1.045); const d1 = (Math.log(V / Dv) + (rr + s * s / 2) * T) / (s * Math.sqrt(T)), d2 = d1 - s * Math.sqrt(T); const N = (x) => { const t = 1 / (1 + 0.2316419 * Math.abs(x)), y = 1 - Math.exp(-x * x / 2) / Math.sqrt(2 * Math.PI) * t * (0.319381530 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429)))); return x >= 0 ? y : 1 - y; }; return V * N(d1) - Dv * Math.exp(-rr * T) * N(d2); }, unit: '$m', places: 1, tol: 0.1,
    wrong: [{ value: 0, say: 'The assets are below the debt, but the debt is not due for five years: the equity has time value.' }],
    hints: ['E = V N(d₁) − D e^(−rT) N(d₂).', 'Set the asset value to 600 in the widget.'],
    solution: `d<sub>1</sub> and d<sub>2</sub> rise as the assets rise; the equity is worth $${f(eq600)} million, $${f(eq600 - MT.equity)} million more than at $${f(KM.V, 0)} million. A $${f(600 - KM.V, 0)} million rise in the assets adds about half as much to the equity, because the option’s delta, N(d<sub>1</sub>), is close to one half (${MT.delta.toFixed(2)} at $${f(KM.V, 0)} million).`,
  },
];

export const independent = [
  {
    id: 'f10-yc-i1', type: 'num', kind: 'applied',
    prompt: `After a strong year Brewbox’s investors raise their estimate of its chance of survival from ${pc(BREWBOX.survival, 0)}% to 60%. With the same values if it succeeds ($${f(BREWBOX.ifSurvives)} million) or fails ($${f(BREWBOX.ifFails)} million), what is it now worth ($ million)?`,
    answer: 0.6 * BREWBOX.ifSurvives + 0.4 * BREWBOX.ifFails, check: () => 0.6 * 60 + 0.4 * 1, unit: '$m', places: 2, tol: 0.005,
    wrong: [{ value: D.brewbox.value, say: 'That is the value at the old estimate.' }],
    solution: `0.6 × ${f(BREWBOX.ifSurvives)} + 0.4 × ${f(BREWBOX.ifFails)} = $${f(0.6 * BREWBOX.ifSurvives + 0.4 * BREWBOX.ifFails, 2)} million, up $${f(0.6 * BREWBOX.ifSurvives + 0.4 * BREWBOX.ifFails - D.brewbox.value, 2)} million: surviving each year is itself what raises a young firm’s value.`,
  },
  {
    id: 'f10-yc-i2', type: 'num', kind: 'applied',
    prompt: `An analyst normalises Carrick Steel’s earnings with only the last five years’ margins (${last5.map((m) => pc(m, 0) + '%').join(', ')}) on ${C.years[n - 1]} revenue of $${f(C.revenue[n - 1], 0)} million. With $${C.interest} million of interest, ${pc(TAX, 0)}% tax and ${C.shares} million shares at $${C.price.toFixed(2)}, what P/E does that give?`,
    answer: pe5, check: () => 18 / (((0.05 + 0.03 + 0.07 + 0.11 + 0.14) / 5 * 2700 - 30) * 0.75 / 100), unit: '×', places: 2, tol: 0.01,
    wrong: [{ value: D.carrick.peNormalised, say: 'That uses all ten years. Average only 2024–2028.' }],
    solution: `Average margin ${pc(m5, 1)}%; EBIT ${pc(m5, 1)}% × ${f(C.revenue[n - 1], 0)} = $${f(m5 * C.revenue[n - 1])} million; EPS (${f(m5 * C.revenue[n - 1])} − ${C.interest}) × 0.75 ÷ ${C.shares} = $${eps5.toFixed(4)}; P/E ${pe5.toFixed(2)}. Five years cover about one cycle here and give a similar answer to ten; a window that missed the downturn would not.`,
  },
  {
    id: 'f10-yc-i3', type: 'mc', kind: 'conceptual',
    prompt: 'An analyst discounts a start-up’s business-plan cash flows at a venture-capital target rate of 60% and then multiplies the result by a 40% chance of survival. What is wrong?',
    options: ['Nothing: a start-up needs both a high rate and a survival weighting', 'The 60% rate already allows for failure, so weighting by survival counts it twice', 'The survival probability should be folded into the discount rate instead of the value', 'Venture-capital target rates are too low for a firm this young and risky, so raise it'],
    answer: 1,
    feedback: { 0: 'Each adjustment alone is a way of allowing for failure; using both doubles it.', 2: 'Folding survival into the rate is exactly what the VC method does, and it hides the assumption.', 3: 'The high VC rates are high precisely because they include the chance of failure.' },
    solution: 'Venture-capital target rates are high because they include the risk of failure. Either use them alone, or use a going-concern discount rate with an explicit survival probability, not both.',
  },
  {
    id: 'f10-yc-i4', type: 'num', kind: 'numerical',
    prompt: `If Kestrel’s probability of distress were 30% rather than ${pc(KV.pDistress, 2)}%, what would its probability-weighted value be, with going-concern value $${f(KV.goingConcern, 0)} million and distress-sale value $${f(KV.distressSale, 0)} million ($ million)?`,
    answer: 0.7 * KV.goingConcern + 0.3 * KV.distressSale, check: () => 0.7 * 780 + 0.3 * 420, unit: '$m', places: 1, tol: 0.05,
    wrong: [{ value: 0.3 * KV.goingConcern + 0.7 * KV.distressSale, say: 'The weights are the wrong way round: 30% is the chance of distress.' }],
    solution: `0.7 × ${f(KV.goingConcern, 0)} + 0.3 × ${f(KV.distressSale, 0)} = $${f(0.7 * KV.goingConcern + 0.3 * KV.distressSale)} million, still well below the $${f(KM.D, 0)} million of debt.`,
  },
  {
    id: 'f10-yc-i5', type: 'classify', kind: 'applied',
    prompt: 'Which adaptation does each valuation need most (all fictional)?',
    items: ['A two-year-old food-delivery app with growing revenue and large losses', 'A memory-chip maker in a year of record prices', 'A hotel chain that has missed an interest payment and whose bonds trade at 40% of face', 'A water utility with forty years of steady, regulated profits'],
    categories: ['Weight by the probability of survival', 'Normalise earnings over the cycle', 'Weight against a distress sale, or value the equity as an option', 'None: a standard DCF fits'],
    answer: [0, 1, 2, 3],
    feedback: { 1: 'Record prices mean peak margins: normalise them before applying any multiple.', 2: 'With a missed payment the going-concern assumption is in doubt.' },
    solution: 'Start-up: survival weighting. Chip maker: normalise across the cycle. Hotel chain: probability of distress and the option view of its equity. Utility: a standard DCF.',
  },
];

export const check = [
  {
    id: 'f10-yc-k1', type: 'mc', kind: 'conceptual',
    prompt: 'Why do cyclical companies often trade at their lowest P/E ratios near the top of their cycle?',
    options: ['Investors expect peak earnings to fall, so they pay a low multiple of them', 'Accounting rules require higher depreciation at the peak', 'Interest rates are always highest at the top of the cycle', 'Cyclical companies pay no dividends at the peak'],
    answer: 0,
    feedback: { 1: 'Depreciation follows the assets, not the cycle.', 2: 'Rates and cycles are linked loosely at best; the low P/E comes from high, temporary earnings.', 3: 'Dividends do not explain the P/E pattern.' },
    solution: 'The price reflects normal earnings across the cycle; dividing it by peak earnings gives a low P/E. At the trough the same price over depressed earnings gives a high one.',
  },
  {
    id: 'f10-yc-k2', type: 'num', kind: 'numerical',
    prompt: 'A fictional mining-services firm is worth $500 million as a going concern and $150 million in a forced sale. Its probability of distress is 35%. What is its probability-weighted value ($ million)?',
    answer: 0.65 * 500 + 0.35 * 150, check: () => 500 * (1 - 0.35) + 150 * 0.35, unit: '$m', places: 1, tol: 0.05,
    wrong: [{ value: 325, say: 'Add the distress-sale value in the 35% of outcomes where the firm fails.' }],
    solution: '0.65 × 500 + 0.35 × 150 = 325 + 52.5 = $377.5 million.',
  },
  {
    id: 'f10-yc-k3', type: 'num', kind: 'numerical',
    prompt: 'A fictional cement maker’s average EBIT margin over its last cycle is 11%. This year it earns 18% on revenue of $1,000 million. It pays $20 million of interest and 25% tax and has 50 million shares. What are its normalised earnings per share ($)?',
    answer: (110 - 20) * 0.75 / 50, check: () => (0.11 * 1000 - 20) * (1 - 0.25) / 50, unit: '$', places: 2, tol: 0.005,
    wrong: [{ value: (180 - 20) * 0.75 / 50, say: 'That uses this year’s 18% margin. Normalise with the cycle average.' }],
    solution: 'Normalised EBIT 11% × 1,000 = $110 million; EPS (110 − 20) × 0.75 ÷ 50 = $1.35.',
  },
  {
    id: 'f10-yc-k4', type: 'num', kind: 'applied',
    prompt: `Suppose Kestrel’s $${f(KM.D, 0)} million of debt fell due in 3 years instead of ${KM.T}. With assets of $${f(KM.V, 0)} million, ${pc(KM.sigma, 0)}% volatility and a ${pc(r, 3)}% continuous risk-free rate, what would the equity be worth as a call option ($ million)? You may use the widget.`,
    answer: eqT3, check: () => { const V = 520, Dv = 920, T = 3, s = 0.35, rr = Math.log(1.045); const d1 = (Math.log(V / Dv) + (rr + s * s / 2) * T) / (s * Math.sqrt(T)), d2 = d1 - s * Math.sqrt(T); const N = (x) => { const t = 1 / (1 + 0.2316419 * Math.abs(x)), y = 1 - Math.exp(-x * x / 2) / Math.sqrt(2 * Math.PI) * t * (0.319381530 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429)))); return x >= 0 ? y : 1 - y; }; return V * N(d1) - Dv * Math.exp(-rr * T) * N(d2); }, unit: '$m', places: 1, tol: 0.1,
    wrong: [{ value: MT.equity, say: 'That is the five-year value. With less time to recover, the option is worth less.' }],
    solution: `With 3 years the equity is worth $${f(eqT3)} million, against $${f(MT.equity)} million with ${KM.T}: less time for the assets to recover means less option value. Shareholders of a distressed firm gain from pushing maturities out.`,
  },
  {
    id: 'f10-yc-k5', type: 'mc', kind: 'conceptual',
    prompt: `Kestrel’s assets are worth about $${f(KM.V, 0)} million and it owes $${f(KM.D, 0)} million, yet its shares had a market value of $${f(mcap)} million. Why?`,
    options: ['The market had not yet noticed how much debt Kestrel was carrying', 'Limited liability makes the shares a call on the assets, with time left to recover', 'The shares trade near their book value per share, which accountants measure at historical cost', 'Shareholders will be paid ahead of the lenders once the company is in Chapter 11'],
    answer: 1,
    feedback: { 0: 'Kestrel’s debt was public and its bonds traded; the market price reflects it.', 2: 'Book value is an accounting measure at historical cost; it says nothing about the option value of the shares.', 3: 'Shareholders rank last; lenders are paid first.' },
    solution: 'Shareholders cannot lose more than they have invested and keep any value above the debt, so the shares are a call on the assets with the debt as the strike price. Before the debt is due, that call has time value.',
  },
  {
    id: 'f10-yc-k6', type: 'mc', kind: 'applied',
    prompt: `F07’s DCF values Lantern at $${Math.round(LANTERN.dcf.ev).toLocaleString('en-US')}, mostly in its terminal value; a café group offers ${f(LANTERN.buyer.multiple)} times 2029 forecast EBITDA, $${Math.round(D.lantern.buyerEv).toLocaleString('en-US')}. What is the most useful way for Lantern’s owner to read the gap?`,
    options: ['The buyer is simply trying to underpay, and the DCF is the true value of Lantern’s cafés', 'The buyer is discounting the risk that a young firm’s forecast fails; test the chance it implies', 'The DCF must contain an arithmetic error, since a buyer would never pay so much less', 'Multiples of forecast EBITDA are always lower than DCF values for young businesses, so the gap means nothing'],
    answer: 1,
    feedback: { 0: 'A buyer may be bargaining, but the DCF is a success-case value for a business with little history.', 2: 'There is no need to assume an error: the two answer different questions.', 3: 'Multiples can be above or below a DCF; it depends on the business and the market.' },
    solution: `The offer is ${pc(D.lantern.buyerEv / LANTERN.dcf.ev, 0)}% of the DCF: roughly the price of a ${pc(D.lantern.buyerEv / LANTERN.dcf.ev, 0)}% chance that the forecast comes true if failure left nothing. The owner should ask whether that chance is too low, given Lantern’s record so far.`,
  },
];
