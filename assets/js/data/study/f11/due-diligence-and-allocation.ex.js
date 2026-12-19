// due-diligence-and-allocation.ex.js — F11 · Due diligence and portfolio allocation: widgets, practice and the knowledge
// check. Figures from case.js (NORTHFIELD, CREDIT_PACING, DERIVED.northfield and DERIVED.pacing; all fictional); every
// num item's `check` recomputes its answer.
import { NORTHFIELD, CREDIT_PACING, DERIVED as D } from './case.js?v=49';
import * as AL from '../../../core/alts.js?v=49';

const f = (x, d = 1) => x.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const pc = (x, d = 1) => (x * 100).toFixed(d);
const ND = D.northfield, TA = D.pacing.ta.rows;
const pubValue = NORTHFIELD.total - ND.privateValue, buy = ND.byClass.buyouts.value;
const RANGE = 0.03;   // the ±3-point rebalancing range used in the lesson (fictional)

export const widgets = {
  'da-pacing': {
    type: 'formula', title: 'Pacing Northfield’s private-credit commitments',
    intro: 'A constant yearly commitment to new private-credit funds, on top of the funds Northfield already holds (fictional). Target 7%, range 4–10%.',
    inputs: [
      { id: 'c', label: 'New commitments each year ($m)', min: 0, max: 150, step: 1, value: 72, fmt: 'int' },
      { id: 'g', label: 'Growth of total assets a year', min: 0, max: 0.07, step: 0.005, value: CREDIT_PACING.growth, fmt: 'pct' },
    ],
    compute: (v) => {
      const plan = AL.pacing({ ...CREDIT_PACING, growth: v.g, commitments: v.c });
      const none = AL.pacing({ ...CREDIT_PACING, growth: v.g, commitments: 0 });
      const R = plan.rows, lo = Math.min(...plan.weights), hi = plan.peak, tgt = CREDIT_PACING.target;
      const inRange = lo >= tgt - RANGE && hi <= tgt + RANGE;
      return {
        headline: { label: 'Private credit in year 4', value: `${pc(R[3].weight, 2)}% of assets` },
        rows: [
          ['Weights, years 1–6', R.map((r) => `${pc(r.weight, 1)}%`).join(', ')],
          ['Highest and lowest weight', `${pc(hi, 2)}% and ${pc(lo, 2)}%`],
          ['Within 4–10%?', inRange ? 'Yes' : 'No'],
          ['Unfunded commitments at the end of year 6', `$${f(R.at(-1).unfunded)} million`],
          ['Total assets in year 6', `$${f(R.at(-1).totalAssets, 0)} million`],
        ],
        note: inRange ? 'Inside the range every year. Check the unfunded commitments against the liquidity budget.' : 'Outside the range in at least one year: change the commitment.',
        chart: { kind: 'line', x: { label: 'Year', values: R.map((r) => String(r.year)) },
          series: [{ name: `$${v.c}m a year (%)`, values: R.map((r) => Math.round(r.weight * 10000) / 100) }, { name: 'No new commitments (%)', values: none.rows.map((r) => Math.round(r.weight * 10000) / 100) }, { name: 'Target (%)', values: R.map(() => tgt * 100) }],
          y: { label: '% of total assets', format: 'num' } },
      };
    },
  },
  'da-jcurve': {
    type: 'formula', title: 'One commitment in the Takahashi–Alexander model',
    intro: 'A $100 commitment to a fictional buyout fund, called at 25%, 33.3%, 50% and 100% of the uncalled amount in years 1–4, with no yield.',
    inputs: [
      { id: 'bow', label: 'Bow B', min: 1, max: 4, step: 0.5, value: 2.5, fmt: 'num' },
      { id: 'g', label: 'Growth of the fund’s assets a year', min: 0, max: 0.2, step: 0.01, value: 0.12, fmt: 'pct' },
      { id: 'life', label: 'Fund life L (years)', min: 8, max: 15, step: 1, value: 12, fmt: 'int' },
    ],
    compute: (v) => {
      const m = AL.takahashiAlexander({ commitment: 100, years: v.life, contributionRates: [0.25, 0.333, 0.5, 1], bow: v.bow, growth: v.g, yield: 0, life: v.life });
      const R = m.rows, trough = R.reduce((a, r) => (r.cumulativeNet < a.cumulativeNet ? r : a), R[0]);
      const pos = R.find((r) => r.cumulativeNet > 0), peak = R.reduce((a, r) => (r.nav > a.nav ? r : a), R[0]);
      return {
        headline: { label: 'Total distributions on $100', value: `$${f(m.totalDistributed)}` },
        rows: [
          ['Deepest point of the J-curve', `−$${f(-trough.cumulativeNet)} in year ${trough.year}`],
          ['Cumulative net cash flow turns positive', pos ? `Year ${pos.year}` : 'Never'],
          ['Peak NAV', `$${f(peak.nav)} in year ${peak.year}`],
          ['Multiple of capital paid in', `${f(m.totalDistributed / m.totalContributed, 2)}×`],
        ],
        note: 'A higher bow holds distributions back, deepening and lengthening the J-curve.',
        chart: { kind: 'line', x: { label: 'Year', values: R.map((r) => String(r.year)) },
          series: [{ name: 'Cumulative net cash flow ($)', values: R.map((r) => Math.round(r.cumulativeNet * 100) / 100) }, { name: 'NAV ($)', values: R.map((r) => Math.round(r.nav * 100) / 100) }, { name: 'Distributions ($)', values: R.map((r) => Math.round(r.distribution * 100) / 100) }],
          y: { label: '$ per $100 committed', format: 'num' } },
      };
    },
  },
  'da-denominator': {
    type: 'formula', title: 'The denominator effect at Northfield',
    intro: `Northfield’s $${f(ND.privateValue, 0)} million of illiquid assets and $${f(pubValue, 0)} million of everything else (fictional). Shock each and see the private share and the buyout weight.`,
    inputs: [
      { id: 'pub', label: 'Return on public assets', min: -0.5, max: 0.2, step: 0.05, value: -0.25, fmt: 'pct' },
      { id: 'priv', label: 'Return on private valuations', min: -0.3, max: 0.1, step: 0.01, value: -0.08, fmt: 'pct' },
    ],
    compute: (v) => {
      const d = AL.denominatorEffect({ privateValue: ND.privateValue, publicValue: pubValue, publicShock: v.pub, privateShock: v.priv });
      const bw = buy * (1 + v.priv) / d.total, top = NORTHFIELD.classes.find((c) => c.id === 'buyouts').policy + RANGE;
      return {
        headline: { label: 'Private share after the shock', value: `${pc(d.after, 2)}%` },
        rows: [
          ['Private share before', `${pc(d.before, 2)}%`],
          ['Change', `${d.change < 0 ? '−' : '+'}${pc(Math.abs(d.change), 2)} points`],
          ['Total assets after', `$${f(d.total, 1)} million`],
          ['Buyouts after', `${pc(bw, 2)}% (top of range ${pc(top, 0)}%)`],
        ],
        note: bw > top ? 'Buyouts are above their range: slow new commitments rather than sell.' : 'Buyouts stay within their range.',
        chart: { kind: 'bar', x: { label: '', values: ['Private assets', 'Buyouts'] },
          series: [{ name: 'Before (%)', values: [Math.round(d.before * 10000) / 100, Math.round(buy / NORTHFIELD.total * 10000) / 100] }, { name: 'After (%)', values: [Math.round(d.after * 10000) / 100, Math.round(bw * 10000) / 100] }],
          y: { label: '% of total assets', format: 'num' } },
      };
    },
  },
};

// figures for the exercises
const sh = { pub: -0.35, priv: -0.10 };
const i1 = ND.privateValue * (1 + sh.priv) / (ND.privateValue * (1 + sh.priv) + pubValue * (1 + sh.pub));
const i3 = buy * 0.95 / (ND.privateValue * 0.95 + pubValue * 0.8);
const r2 = (x) => Math.round(x * 100) / 100;
const taCalls = TA.slice(0, 4).map((r) => r2(r.contribution)), taDist = TA.slice(0, 4).map((r) => r2(r.distribution));

export const guided = [
  {
    id: 'f11-da-g1', type: 'mc', kind: 'conceptual',
    prompt: 'Which of these is a question for operational, rather than investment, due diligence?',
    options: ['Does the fund’s net IRR beat a public market equivalent over the same years?', 'Will the strategy still work at twice the fund size?', 'Who calculates the NAV, independently of the manager?', 'How is the carried interest shared within the team?'],
    answer: 2,
    feedback: { 0: 'Performance against a benchmark is the track record: investment due diligence.', 1: 'Capacity is a question about the strategy: investment due diligence.', 3: 'Carry sharing is about the team and alignment: investment due diligence.' },
    hints: ['Operational due diligence asks whether the assets and the reported numbers are real.'],
    solution: 'An independent administrator calculating the NAV is an operational control: it stops the manager reporting its own performance.',
  },
  {
    id: 'f11-da-g2', type: 'num', kind: 'numerical',
    prompt: 'A fictional foundation holds $400m of private assets and $600m of public assets. Public assets fall 20% and private valuations 5%. What is the private share afterwards (%)?',
    answer: 380 / (380 + 480) * 100, check: () => 400 * 0.95 / (400 * 0.95 + 600 * 0.8) * 100, unit: '%', places: 2, tol: 0.02,
    wrong: [{ value: 40, say: 'That is the share before the shock.' }, { value: 400 / (400 + 480) * 100, say: 'The private valuations fell too: use $380m, not $400m.' }],
    hints: ['Private after: 400 × 0.95. Public after: 600 × 0.80.', 'Share = private ÷ (private + public), after the shock.'],
    solution: 'Private $380m, public $480m: 380 ÷ 860 = 44.19%, up from 40%.',
  },
  {
    id: 'f11-da-g3', type: 'steps', kind: 'numerical',
    prompt: 'A fictional $50m commitment: 30% of the uncalled amount is called in year 1 and 50% in year 2; assets grow 10% a year; life 10 years, bow 2, no yield. Year 1 calls $15m and distributes nothing.',
    steps: [
      { id: 'f11-da-g3a', type: 'num', kind: 'numerical', prompt: 'How much is called in year 2 ($m)?', answer: 17.5, check: () => 0.5 * (50 - 0.3 * 50), unit: '$m', places: 2, tol: 0.01, wrong: [{ value: 25, say: 'The rate applies to the uncalled amount, $50m − $15m, not the whole commitment.' }], hints: ['Uncalled after year 1: $35m.'] },
      { id: 'f11-da-g3b', type: 'num', kind: 'numerical', prompt: 'What is distributed in year 2 ($m)?', answer: 0.66, check: () => (2 / 10) ** 2 * 15 * 1.1, unit: '$m', places: 2, tol: 0.01, wrong: [{ value: 0.6, say: 'Apply the rate to last year’s NAV after growth: $15m × 1.1.' }, { value: 6.6, say: 'The rate is (t ÷ L)^B = (2 ÷ 10)² = 0.04, not 0.4.' }], hints: ['RD = (2 ÷ 10)² = 0.04.', 'D = 0.04 × $15m × 1.1.'] },
      { id: 'f11-da-g3c', type: 'num', kind: 'numerical', prompt: 'What is the NAV at the end of year 2 ($m)?', answer: 33.34, check: () => 15 * 1.1 + 17.5 - 0.04 * 16.5, unit: '$m', places: 2, tol: 0.01, wrong: [{ value: 32.5, say: 'Grow last year’s NAV by 10% before adding the call.' }], hints: ['NAV = 15 × 1.1 + call − distribution.'] },
    ],
    solution: 'Call 0.5 × $35m = $17.50m; distribution 0.04 × $16.50m = $0.66m; NAV $16.50m + $17.50m − $0.66m = $33.34m.',
  },
  {
    id: 'f11-da-g4', type: 'num', kind: 'numerical',
    prompt: 'A fictional endowment holds public equity of $300m, bonds of $100m and cash of $20m. In a stress year equity falls 30%, bonds gain 2%; it spends $40m; its funds call 30% of $200m unfunded and distribute 5% of $600m of private assets. What is its liquidity coverage (×)?',
    answer: 332 / 70, check: () => (300 * 0.7 + 100 * 1.02 + 20) / (40 + 0.3 * 200 - 0.05 * 600), unit: '×', places: 2, tol: 0.01,
    wrong: [{ value: 3.32, say: 'Distributions reduce the need: subtract the $30m the funds pay out.' }, { value: 6, say: 'Value the liquid assets after the shock, not before.' }],
    hints: ['Available: 300 × 0.7 + 100 × 1.02 + 20.', 'Need: spending + calls − distributions = 40 + 60 − 30.'],
    solution: 'Available $332m; need $70m; coverage 332 ÷ 70 = 4.74×.',
  },
];

export const independent = [
  {
    id: 'f11-da-i1', type: 'num', kind: 'applied',
    prompt: `Northfield has $${f(ND.privateValue, 0)}m of illiquid assets and $${f(pubValue, 0)}m of other assets. In a severe crisis public assets fall 35% and private valuations 10%. What is the private share afterwards (%)?`,
    answer: i1 * 100, check: () => { const p = ND.privateValue * 0.9, q = (NORTHFIELD.total - ND.privateValue) * 0.65; return p / (p + q) * 100; }, unit: '%', places: 2, tol: 0.02,
    wrong: [{ value: ND.privateValue / (ND.privateValue + pubValue * 0.65) * 100, say: 'The private valuations fall 10% as well.' }, { value: 42, say: 'That is the share before the crisis.' }],
    solution: `Private $${f(ND.privateValue * 0.9, 1)}m, other $${f(pubValue * 0.65, 1)}m: share ${pc(i1, 2)}%, against ${pc(ND.privateValue / NORTHFIELD.total, 1)}% before. Half of Northfield would be illiquid.`,
  },
  {
    id: 'f11-da-i2', type: 'classify', kind: 'conceptual',
    prompt: 'Sort each question into investment or operational due diligence.',
    items: ['How did the fund’s deals perform against a public market equivalent?', 'Which bank holds the fund’s securities and cash?', 'Who signs off a payment out of the fund’s bank account?', 'What happens if the two founding partners leave?', 'Who values the fund’s unlisted loans, and how often?', 'How large can the fund grow before the strategy suffers?'],
    categories: ['Investment due diligence', 'Operational due diligence'],
    answer: [0, 1, 1, 0, 1, 0],
    feedback: { 0: 'Track record, team and strategy capacity are investment questions: can the manager earn the return?', 1: 'Custody, cash controls and valuation are operational questions: are the assets and numbers real?' },
    solution: 'Investment: track record, key people, capacity. Operational: custody, cash controls, valuation.',
  },
  {
    id: 'f11-da-i3', type: 'num', kind: 'applied',
    prompt: `Northfield’s buyouts are $${f(buy, 0)}m of a $${f(NORTHFIELD.total, 0)}m portfolio with $${f(ND.privateValue, 0)}m of illiquid assets. If public assets fall 20% and all private valuations 5%, what is the buyout weight afterwards (%)?`,
    answer: i3 * 100, check: () => (420 * 0.95) / (1008 * 0.95 + 1392 * 0.8) * 100, unit: '%', places: 2, tol: 0.02,
    wrong: [{ value: 420 * 0.95 / 2400 * 100, say: 'Divide by the total after the shock, not before.' }, { value: 420 / (1008 + 1392 * 0.8) * 100, say: 'The buyouts and the other private assets fall 5% too.' }],
    solution: `Buyouts $399m; total $957.6m + $1,113.6m = $2,071.2m; weight ${pc(i3, 2)}%, above the 18% top of the range.`,
  },
  {
    id: 'f11-da-i4', type: 'mc', kind: 'applied',
    prompt: 'A fictional hedge fund has returned about 1% a month for nine years with almost no losing months and no correlation with the stock market. It holds its own securities, its auditor is a three-person firm, and its NAV is calculated in-house. What should Northfield do?',
    options: ['Invest a small amount first and add more if the returns continue', 'Decline unless an independent custodian confirms the assets', 'Invest, because a return uncorrelated with the market is valuable', 'Ask the manager for a letter confirming that its assets exist'],
    answer: 1,
    feedback: { 0: 'A small investment in a fraud is still lost; the returns are the red flag, not the reassurance.', 2: 'Steady returns uncorrelated with the market were among the red flags the SEC’s Inspector General listed in the Madoff case, where the firm also held its clients’ securities itself and the SEC alleged that the auditor did no meaningful audit.', 3: 'A letter from the manager is not independent verification.' },
    solution: 'Self-custody, an in-house NAV and a tiny auditor mean nobody independent confirms the assets. Without independent custody and administration, the fund fails operational due diligence.',
  },
  {
    id: 'f11-da-i5', type: 'num', kind: 'numerical',
    prompt: `In the Takahashi–Alexander example a $100 commitment is called as $${taCalls.map((x) => f(x, 2)).join(', $')} in years 1–4, and distributes $${taDist.map((x) => f(x, 2)).join(', $')}. What is the cumulative net cash flow at the end of year 4 ($)?`,
    answer: taDist.reduce((a, b) => a + b, 0) - taCalls.reduce((a, b) => a + b, 0), check: () => taDist.reduce((a, b, i) => a + b - taCalls[i], 0), unit: '$', places: 2, tol: 0.02,
    wrong: [{ value: -100, say: 'Add back the distributions received.' }, { value: taDist.reduce((a, b) => a + b, 0), say: 'Net cash flow subtracts the capital paid in.' }],
    solution: `Distributions $${f(taDist.reduce((a, b) => a + b, 0), 2)} − calls $${f(taCalls.reduce((a, b) => a + b, 0), 2)} = −$${f(taCalls.reduce((a, b) => a + b, 0) - taDist.reduce((a, b) => a + b, 0), 2)}: the bottom of the J-curve.`,
  },
  {
    id: 'f11-da-i6', type: 'mc', kind: 'conceptual',
    prompt: `Why does a rule of never letting private credit exceed its 7% target limit Northfield to about $${f(AL.pacingSolve({ ...CREDIT_PACING, mode: 'peak', hi: 400 }).commitment, 0)}m a year?`,
    options: ['Because credit funds lose money in their first year', 'Because calls on old funds fill the year-1 room', 'Because the target was set too low by the committee', 'Because new funds distribute nothing until year 8'],
    answer: 1,
    feedback: { 0: 'The model’s credit funds grow from the start and pay out from their second year.', 2: 'The target is a policy choice; the problem is the timing of calls, whatever the target.', 3: 'In the model a credit fund pays out from its second year, at least its 9% yield and a rising share of its NAV after that.' },
    solution: 'The $95m of old unfunded commitments are called in year 1, taking the weight close to 7% before any new commitment counts; only a small new commitment fits under the cap, and the weight then collapses as old funds repay.',
  },
];

export const check = [
  {
    id: 'f11-da-k1', type: 'mc', kind: 'conceptual',
    prompt: 'What causes the denominator effect?',
    options: ['Private funds calling capital faster in a downturn', 'Private valuations lagging when public markets fall', 'Investors selling private funds at a discount to NAV', 'Managers raising their fees after a market fall'],
    answer: 1,
    feedback: { 0: 'Faster calls raise private holdings, but the effect arises even with no calls at all.', 2: 'Secondary sales are a response to the effect, not its cause.', 3: 'Fees play no part in it.' },
    solution: 'Public assets are marked down at once while private valuations lag, so the private share of a shrunken total rises.',
  },
  {
    id: 'f11-da-k2', type: 'num', kind: 'numerical',
    prompt: 'A fictional fund holds $300m of private and $700m of public assets. Public assets fall 30%; private valuations do not change. What is the private share afterwards (%)?',
    answer: 300 / 790 * 100, check: () => 300 / (300 + 700 * 0.7) * 100, unit: '%', places: 2, tol: 0.02,
    wrong: [{ value: 30, say: 'That is the share before the fall.' }, { value: 300 / 700 * 100, say: 'Use the public assets after the fall, $490m, and add the private $300m to the total.' }],
    solution: '300 ÷ (300 + 490) = 37.97%.',
  },
  {
    id: 'f11-da-k3', type: 'num', kind: 'numerical',
    prompt: 'In the Takahashi–Alexander model a fictional fund aged 6 had a NAV of $80m last year; growth is 10%, life 10 years, bow 2 and no yield. What does it distribute this year ($m)?',
    answer: 31.68, check: () => (6 / 10) ** 2 * 80 * 1.1, unit: '$m', places: 2, tol: 0.01,
    wrong: [{ value: 28.8, say: 'Grow the NAV by 10% before applying the rate.' }, { value: 52.8, say: 'The rate is (6 ÷ 10)² = 0.36, not 0.6.' }],
    solution: 'RD = (6 ÷ 10)² = 0.36; D = 0.36 × $80m × 1.1 = $31.68m.',
  },
  {
    id: 'f11-da-k4', type: 'num', kind: 'applied',
    prompt: 'A fictional foundation has $250m of liquid assets after a stress shock. It spends $30m a year, its funds call 40% of $150m unfunded, and they distribute 4% of $400m of private assets. What is its liquidity coverage (×)?',
    answer: 250 / 74, check: () => 250 / (30 + 0.4 * 150 - 0.04 * 400), unit: '×', places: 2, tol: 0.01,
    wrong: [{ value: 250 / 90, say: 'Subtract the $16m of distributions from the need.' }, { value: 250 / 30, say: 'The need includes the capital calls, not just spending.' }],
    solution: 'Need = 30 + 60 − 16 = $74m; coverage 250 ÷ 74 = 3.38×.',
  },
  {
    id: 'f11-da-k5', type: 'mc', kind: 'applied',
    prompt: `After a market fall Northfield’s buyouts are at ${pc(buy * 0.92 / ND.denominator.total, 1)}%, above their 18% limit, while its liquidity coverage is ${f(ND.liquidity.coverage, 1)}×. What is the sensible response?`,
    options: ['Sell buyout interests in the secondary market at once', 'Stop all new private commitments in every single asset class until markets recover', 'Slow new buyout commitments and let distributions work', 'Sell public equity to buy more bonds'],
    answer: 2,
    feedback: { 0: 'Selling at a secondary discount locks in a loss to fix a ratio that usually corrects itself.', 1: 'Stopping everything leaves a missing vintage and starves classes, like private credit, that are below target.', 3: 'That changes the liquid mix but does nothing about the buyout overweight.' },
    solution: 'Liquidity is ample, so there is no forced sale; the cheap tool is to slow buyout commitments and wait for distributions.',
  },
  {
    id: 'f11-da-k6', type: 'multi', kind: 'conceptual',
    prompt: 'Which of these are red flags in operational due diligence? Select all that apply.',
    options: ['The manager holds its clients’ securities itself', 'Returns are steady and uncorrelated with the market, with almost no losing months', 'The fund uses a well-known independent administrator', 'The auditor is a very small firm with no fund experience', 'Trading volumes the strategy needs cannot be found in the market'],
    answer: [0, 1, 3, 4],
    feedback: { 2: 'An independent administrator is a control, not a red flag.' },
    solution: 'Self-custody, implausibly smooth uncorrelated returns, an inadequate auditor and unverifiable trading were all features of the Madoff case.',
  },
];
