// hedge-fund-strategies.ex.js — F11 · Hedge-fund strategies: widgets, practice and the knowledge check (answer keys live here).
// Figures from case.js (HEDGE_FUNDS, KITTIWAKE_POSITION, DERIVED.hedgeFunds) and core/alts.js; every num item's `check`
// recomputes its answer by hand. Companies and funds in the exercises are fictional.
import { HEDGE_FUNDS, KITTIWAKE_POSITION as KP, DERIVED as D } from './case.js?v=49';
import * as AL from '../../../core/alts.js?v=49';

const f1 = (x) => x.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const f2 = (x) => x.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const f3 = (x) => x.toLocaleString('en-US', { minimumFractionDigits: 3, maximumFractionDigits: 3 });
const pc = (x, d = 1) => `${x < 0 ? '−' : ''}${Math.abs(x * 100).toFixed(d)}`;
const r1 = (x) => Math.round(x * 10) / 10;
const r2 = (x) => Math.round(x * 100) / 100;

const H = D.hedgeFunds, S = H.stats, REG = H.regression, ARB = H.kittiwake, HF = HEDGE_FUNDS;
const arbAt = (o) => AL.mergerArb({ price: KP.price, offer: KP.offer, date: KP.date, close: KP.close, dividends: KP.dividends, fallback: KP.fallback, rate: KP.rate, ...o });
const arbUndisturbed = arbAt({ fallback: KP.undisturbed });

export const widgets = {
  'hf-arb': {
    type: 'formula', title: 'Kittiwake’s merger-arbitrage position',
    intro: `Starts at the case (fictional): Morrow & Pike at $${f2(KP.price)} against Harbour Street’s $${f2(KP.offer)} cash offer on 30 June 2029, a $${f3(KP.dividends)} dividend before completion on 31 December 2029, a ${pc(KP.rate, 2)}% short rate and Kittiwake’s estimate that the shares would fall to $${f2(KP.fallback)} if the deal broke.`,
    inputs: [
      { id: 'price', label: 'Morrow & Pike’s share price ($)', min: 30, max: 38, step: 0.1, value: KP.price, fmt: 'money' },
      { id: 'fallback', label: 'Price if the deal breaks ($)', min: 25, max: 34, step: 0.5, value: KP.fallback, fmt: 'money' },
      { id: 'p', label: 'Your probability that the deal completes', min: 50, max: 100, step: 1, value: 90, fmt: 'pct' },
    ],
    compute: (v) => {
      const a = arbAt({ price: v.price, fallback: v.fallback });
      const expRet = (p) => (p * (KP.offer + KP.dividends) + (1 - p) * (v.fallback + KP.dividends)) / v.price - 1;
      const yr = (r) => (r > -1 ? (1 + r) ** (1 / a.years) - 1 : -1);
      const mine = expRet(v.p / 100);
      const ps = [50, 60, 70, 80, 85, 90, 95, 100];
      return {
        headline: { label: 'Probability of completion implied by the price', value: a.impliedProbability >= 0 && a.impliedProbability <= 1 ? `${pc(a.impliedProbability)}%` : `${pc(a.impliedProbability)}% (outside 0–100%: the price is inconsistent with these inputs)` },
        rows: [
          ['Return if the deal completes', `${pc(a.ret, 2)}% (${pc(a.annualised, 2)}% a year)`],
          ['Return if the deal breaks', `${pc(a.breakReturn, 2)}%`],
          ['Gain and loss per share', `+$${f3(a.upside)} / −$${f3(a.downside)}`],
          ['Your expected return a year', `${pc(yr(mine), 2)}%, against ${pc(KP.rate, 2)}% on bills`],
        ],
        note: v.p / 100 > a.impliedProbability
          ? 'You think completion is more likely than the price implies: on your view the position earns more than bills. The extra return is your reward for being right about the deal.'
          : 'You think completion is less likely than the price implies: on your view the position earns less than bills, and an arbitrageur would sell or stay out.',
        chart: { kind: 'line', x: { label: 'Probability the deal completes (%)', values: ps },
          series: [{ name: 'Expected return a year (%)', values: ps.map((p) => r1(yr(expRet(p / 100)) * 100)) }, { name: 'Bill rate (%)', values: ps.map(() => r2(KP.rate * 100)) }],
          y: { label: '% a year', format: 'num' } },
      };
    },
  },
  'hf-fees': {
    type: 'formula', title: 'Two and twenty, year by year',
    intro: 'A fictional fund: $100 at the start, fees charged on each year’s gross return, the performance fee paid each year end. The defaults are the lesson’s worked example.',
    inputs: [
      { id: 'y1', label: 'Year 1 gross return', min: -40, max: 60, step: 5, value: 25, fmt: 'pct' },
      { id: 'y2', label: 'Year 2 gross return', min: -40, max: 60, step: 5, value: -20, fmt: 'pct' },
      { id: 'y3', label: 'Year 3 gross return', min: -40, max: 60, step: 5, value: 30, fmt: 'pct' },
      { id: 'mgmt', label: 'Management fee a year', min: 0, max: 3, step: 0.5, value: 2, fmt: 'pct' },
      { id: 'perf', label: 'Performance fee', min: 0, max: 30, step: 5, value: 20, fmt: 'pct' },
      { id: 'hwm', label: 'High-water mark (1 = yes, 0 = no)', min: 0, max: 1, step: 1, value: 1, fmt: 'int' },
      { id: 'hurdle', label: 'Hurdle rate a year', min: 0, max: 8, step: 1, value: 0, fmt: 'pct' },
    ],
    compute: (v) => {
      const g = [v.y1, v.y2, v.y3].map((x) => x / 100);
      const run = AL.hedgeFundFees({ returns: g, mgmt: v.mgmt / 100, perf: v.perf / 100, hwm: v.hwm === 1, hurdle: v.hurdle / 100, crystallise: 1, perYear: 1 });
      const gross = [100]; g.forEach((r) => gross.push(gross.at(-1) * (1 + r)));
      const nav = run.nav.map((x) => x * 100);
      const perfYear = run.perfCrystallised.map((c) => c.fee * 100);
      const gain = gross.at(-1) - 100;
      return {
        headline: { label: 'Investor’s value after three years (from $100)', value: `$${f2(nav.at(-1))}` },
        rows: [
          ...g.map((r, k) => [`Year ${k + 1}: gross ${pc(r, 0)}%`, `net ${pc(run.net[k])}%; performance fee $${f2(perfYear[k])}`]),
          ['Management fees in all', `$${f2(run.mgmtFees * 100)}`],
          ['Performance fees in all', `$${f2(run.perfFees * 100)}`],
          ['Gross value without fees', `$${f2(gross.at(-1))}`],
          ['Share of the gross gain kept', gain > 0 ? `${pc((nav.at(-1) - 100) / gain, 0)}%` : 'no gross gain'],
        ],
        note: v.hwm === 1 ? 'With a high-water mark the manager earns a performance fee only on value above the highest level reached on a previous fee date.' : 'Without a high-water mark the manager is paid again for recovering earlier losses.',
        chart: { kind: 'bar', x: { label: 'End of year', values: ['Start', 'Year 1', 'Year 2', 'Year 3'] },
          series: [{ name: 'Before fees ($)', values: gross.map(r2) }, { name: 'After fees ($)', values: nav.map(r2) }],
          y: { label: '$', format: 'num' } },
      };
    },
  },
};

// guided g2: a fictional cash deal
const G2 = { price: 47, offer: 50, T: 0.75, fallback: 38, rate: 0.04 };
const g2ret = G2.offer / G2.price - 1, g2yr = (1 + g2ret) ** (1 / G2.T) - 1, g2p = (G2.price * (1 + G2.rate) ** G2.T - G2.fallback) / (G2.offer - G2.fallback);

export const guided = [
  {
    id: 'f11-hf-g1', type: 'num', kind: 'numerical',
    prompt: 'An equity long/short fund (fictional) has $500 million of capital. It holds long positions worth $650 million and short positions worth $350 million. What is its net exposure (% of capital)?',
    answer: 60, check: () => (650 - 350) / 500 * 100, unit: '%', places: 0, tol: 0.5,
    wrong: [{ value: 200, say: 'That is the gross exposure, longs plus shorts. Net exposure subtracts the shorts.' }, { value: 30, say: 'Divide by the fund’s capital ($500m), not by the total of the positions ($1,000m).' }],
    hints: ['Net = (long − short) ÷ capital.', '(650 − 350) ÷ 500.'],
    solution: 'Net exposure = ($650m − $350m) ÷ $500m = 60%. Gross exposure is ($650m + $350m) ÷ $500m = 200%. If its longs and shorts move with the market, a 10% market fall costs the fund about 6%.',
  },
  {
    id: 'f11-hf-g2', type: 'steps', kind: 'numerical',
    prompt: `A target company (fictional) trades at $${f2(G2.price)} after a $${f2(G2.offer)} cash offer that should complete in nine months (${f2(G2.T)} of a year). It pays no dividend meanwhile. You estimate the shares would fall to $${f2(G2.fallback)} if the deal broke, and the short rate is ${pc(G2.rate, 0)}%.`,
    steps: [
      { id: 'f11-hf-g2a', type: 'num', kind: 'numerical', prompt: 'What is the return if the deal completes (% over the nine months)?', answer: r2(g2ret * 100), check: () => (50 / 47 - 1) * 100, unit: '%', places: 2, tol: 0.01, wrong: [{ value: 6, say: 'Divide the $3 gain by the price you pay ($47), not by the offer ($50).' }], hints: ['(Offer ÷ price) − 1.'] },
      { id: 'f11-hf-g2b', type: 'num', kind: 'numerical', prompt: 'What is that return a year, compounded (%)?', answer: r2(g2yr * 100), check: () => ((50 / 47) ** (1 / 0.75) - 1) * 100, unit: '%', places: 2, tol: 0.02, wrong: [{ value: r2(g2ret * 100 / 0.75), say: 'Close, but that is simple interest (6.38 ÷ 0.75). Compound: (1.0638)^(1/0.75) − 1.' }, { value: r2(g2ret * 100 * 0.75), say: 'Nine months is less than a year, so the yearly rate is higher than the nine-month return, not lower.' }], hints: ['Raise 1 + return to the power 1 ÷ 0.75.'] },
      { id: 'f11-hf-g2c', type: 'num', kind: 'numerical', prompt: 'What probability of completion does the price imply (%)?', answer: r1(g2p * 100), check: () => (47 * 1.04 ** 0.75 - 38) / (50 - 38) * 100, unit: '%', places: 1, tol: 0.1, wrong: [{ value: r1((47 - 38) / 12 * 100), say: 'That leaves out the time value of money: grow the price at the short rate to completion first.' }], hints: ['Grow the price to completion: 47 × 1.04^0.75.', 'p = (grown price − fallback) ÷ (offer − fallback).'] },
    ],
    solution: `Return if it completes: 50 ÷ 47 − 1 = ${pc(g2ret, 2)}%; a year, 1.0638^(1/0.75) − 1 = ${pc(g2yr, 2)}%. Grown price ${f2(47 * 1.04 ** 0.75)}; p = (${f2(47 * 1.04 ** 0.75)} − 38) ÷ 12 = ${pc(g2p)}%.`,
  },
  {
    id: 'f11-hf-g3', type: 'num', kind: 'numerical',
    prompt: 'A hedge fund (fictional) last charged a performance fee when an investor’s units were worth $120. They then fell to $100. This year they rose to $130 after the management fee. The performance fee is 20% with a high-water mark. What performance fee is due this year (per unit, $)?',
    answer: 2, check: () => 0.2 * (130 - 120), unit: '$', places: 2, tol: 0.01,
    wrong: [{ value: 6, say: 'That charges 20% of the whole gain from $100. With a high-water mark, only the value above $120 counts.' }, { value: 0, say: 'The units are now above the $120 high-water mark, so the gain above $120 does earn a fee.' }],
    hints: ['Which level must be beaten: the start of the year or the high-water mark?', '20% × (130 − 120).'],
    solution: 'The high-water mark is $120. Only the $10 above it earns a fee: 20% × $10 = $2. The recovery from $100 to $120 is fee-free.',
  },
  {
    id: 'f11-hf-g4', type: 'mc', kind: 'conceptual',
    prompt: 'A long/short fund (fictional) regresses its monthly excess returns on the market’s over five years. Market beta 0.85 (t = 12), alpha 0.6% a year (t = 0.3), R² 80%. Which description fits best?',
    options: ['A skilled stock picker whose alpha makes up for its fees', 'Mostly market exposure, with no reliable evidence of skill', 'A market-neutral fund, since its alpha is positive', 'A low-risk fund, since the market explains 80% of its returns'],
    answer: 1,
    feedback: { 0: 'An alpha with a t-statistic of 0.3 cannot be told apart from zero; there is no evidence it covers the fees.', 2: 'A market-neutral fund would have a beta near zero; 0.85 is close to the market’s own.', 3: 'A high R² means the market explains most of the fund’s ups and downs: the risk is real, it is just market risk.' },
    hints: ['Which estimate is reliable, and which could be zero?'],
    solution: 'Beta 0.85 is precisely estimated and the market explains 80% of the variation: this fund is mostly the market. The alpha is small and statistically indistinguishable from zero, so an index fund with 85% in shares would have done almost as well for a fraction of the fees.',
  },
];

// independent i1: a Sortino ratio by hand
const I1 = [0.02, -0.01, 0.03, -0.02, 0.01, 0.03];
const i1m = I1.reduce((s, x) => s + x, 0) / I1.length, i1dd = Math.sqrt(I1.reduce((s, x) => s + Math.min(0, x) ** 2, 0) / I1.length);

export const independent = [
  {
    id: 'f11-hf-i1', type: 'num', kind: 'numerical',
    prompt: `A fund’s monthly returns over six months were ${I1.map((x) => `${pc(x, 0)}%`).join(', ')}. With a target of 0, what is its Sortino ratio a year (monthly ratio × √12, 2 decimals)?`,
    answer: r2(i1m / i1dd * Math.sqrt(12)), check: () => (0.01 / Math.sqrt((0.0001 + 0.0004) / 6)) * Math.sqrt(12), unit: '', places: 2, tol: 0.02,
    wrong: [{ value: r2(i1m / Math.sqrt((0.0001 + 0.0004) / 2) * Math.sqrt(12)), say: 'Average the squared shortfalls over all six months, not only the two losing months.' }, { value: r2(i1m / i1dd), say: 'That is the monthly ratio. Multiply by √12 to put it on a yearly basis.' }],
    solution: `Mean = 6% ÷ 6 = 1% a month. Squared shortfalls: 0.01² and 0.02², total 0.0005; ÷ 6 = 0.0000833; √ = ${pc(i1dd, 3)}%. Monthly ratio 1 ÷ ${f2(i1dd * 100)} = ${f2(i1m / i1dd)}; × √12 = ${f2(i1m / i1dd * Math.sqrt(12))}.`,
  },
  {
    id: 'f11-hf-i2', type: 'num', kind: 'numerical',
    prompt: 'A fund of funds (fictional) holds hedge funds that return 8% in a year after their own fees. It charges 1% of the value at the start of the year and 10% of its remaining gain (there is no hurdle and it is above its high-water mark). What does its investor earn (%)?',
    answer: 6.3, check: () => ((100 * 1.08 - 1) - 0.1 * (100 * 1.08 - 1 - 100) - 100), unit: '%', places: 1, tol: 0.05,
    wrong: [{ value: 6.2, say: 'The performance fee is on the gain left after the management fee (7%), not on the full 8%.' }, { value: 7, say: 'That deducts only the management fee: the 10% performance fee is still due on the remaining 7% gain.' }],
    solution: 'Start $100. After the funds’ returns, $108; less the 1% management fee, $107. Performance fee 10% × $7 = $0.70. The investor has $106.30: 6.3%, against 8% for holding the funds directly.',
  },
  {
    id: 'f11-hf-i3', type: 'classify', kind: 'conceptual',
    prompt: 'Which strategy is each manager (all fictional) describing?',
    items: ['“We buy shares in companies that have agreed to be taken over for cash.”', '“We are long the stocks we like and short the ones we don’t, about 50% net long.”', '“Our rules buy any market whose price has risen over the past year and sell any that has fallen.”', '“We buy a ten-year bond and sell a nearly identical one when their yields drift apart, using leverage.”', '“We expect a rate cut and a weaker currency, and position through futures.”'],
    categories: ['Equity long/short', 'Merger arbitrage', 'Managed futures', 'Relative value', 'Global macro'],
    answer: [1, 0, 2, 3, 4],
    feedback: { 0: 'Buying cash takeover targets to earn the gap to the offer is merger arbitrage.', 2: 'Rules that follow price trends across markets are managed futures (trend following).', 3: 'Small price gaps between nearly identical securities, magnified by leverage, is relative value.', 4: 'A discretionary view on rates and currencies is global macro.' },
    solution: 'Merger arbitrage; equity long/short; managed futures; relative value; global macro.',
  },
  {
    id: 'f11-hf-i4', type: 'mc', kind: 'applied',
    prompt: `On the SIMULATED record, Kittiwake has a Sharpe ratio of ${f2(S.kittiwake.sharpe)} and Meridian ${f2(S.meridian.sharpe)}. In October 2028, when the market fell ${pc(-S.market.crisis)}%, Kittiwake returned ${pc(S.kittiwake.crisis)}% and Meridian ${pc(S.meridian.crisis)}%. A trustee proposes moving Meridian’s money to Kittiwake “because Kittiwake is the better fund”. What is the best reply?`,
    options: [
      'Agree: a higher Sharpe ratio is always the better choice',
      'Agree: Kittiwake has lower fees, which explains its result',
      'Disagree: Meridian gains in a crash; Kittiwake loses',
      'Disagree: Meridian’s fees are lower, so it will do better',
    ],
    answer: 2,
    feedback: { 0: `The Sharpe ratio ignores when the returns come. Kittiwake’s skewness of ${S.kittiwake.skew < 0 ? '−' : ''}${f2(Math.abs(S.kittiwake.skew))} shows its losses come in crashes, when the endowment can least afford them.`, 1: 'Kittiwake’s fees are lower, but that is not the point: what matters is what each fund adds to the endowment in a crisis.', 3: `Meridian charges ${pc(HF.meridian.fees.mgmt, 0)}% and ${pc(HF.meridian.fees.perf, 0)}%, more than Kittiwake; its value is its behaviour in sell-offs, not its fees.` },
    solution: `Meridian gained ${pc(S.meridian.crisis)}% in the crash month while Kittiwake lost ${pc(-S.kittiwake.crisis)}%. For a portfolio already full of equity risk, Meridian’s positive skewness (${f2(S.meridian.skew)}) is worth more than its Sharpe ratio suggests; Kittiwake adds more equity-crash risk.`,
  },
  {
    id: 'f11-hf-i5', type: 'num', kind: 'numerical',
    prompt: `Recompute the probability that Harbour Street’s deal completes implied by Morrow & Pike’s $${f2(KP.price)} price if the shares would fall all the way back to the undisturbed $${f2(KP.undisturbed)} on a break. Keep the $${f3(KP.dividends)} dividend, the ${pc(KP.rate, 2)}% short rate and 184 days (${ARB.years.toFixed(4)} of a year) to completion (%, 1 decimal).`,
    answer: r1(arbUndisturbed.impliedProbability * 100),
    check: () => (36.9 * 1.0385 ** (184 / 365) - 0.375 - 29) / (38 - 29) * 100, unit: '%', places: 1, tol: 0.1,
    wrong: [{ value: r1(ARB.impliedProbability * 100), say: `That is the probability with Kittiwake’s $${f2(KP.fallback)} fallback. Use $${f2(KP.undisturbed)}.` }, { value: r1((KP.price - KP.undisturbed) / (KP.offer - KP.undisturbed) * 100), say: 'Grow the price at the short rate to completion and subtract the dividend before comparing it with the offer and fallback.' }],
    solution: `Grown price ${f2(KP.price * (1 + KP.rate) ** ARB.years)}; p = (${f2(KP.price * (1 + KP.rate) ** ARB.years)} − ${f3(KP.dividends)} − ${f2(KP.undisturbed)}) ÷ (${f2(KP.offer)} − ${f2(KP.undisturbed)}) = ${pc(arbUndisturbed.impliedProbability)}%. A lower fallback means a break would hurt more, so the same price implies a higher chance of completion.`,
  },
];

// check k2 and k3
const K2 = { price: 23.1, offer: 24, div: 0.2, T: 1 / 3 };
const k2ret = (K2.offer + K2.div) / K2.price - 1, k2yr = (1 + k2ret) ** (1 / K2.T) - 1;
const k3 = (() => { const v = 100 * 1.12 - 1.5; const fee = 0.15 * Math.max(0, v - 100 * 1.04); return { v, fee, net: v - fee - 100, noHurdle: v - 0.15 * (v - 100) - 100 }; })();

export const check = [
  {
    id: 'f11-hf-k1', type: 'mc', kind: 'conceptual',
    prompt: 'What does a high-water mark do?',
    options: ['Caps the performance fee a manager can earn in any one year', 'Stops performance fees being charged twice on the same gains', 'Requires the manager to refund fees charged on gains later lost', 'Sets the return the fund must beat before any fee is paid'],
    answer: 1,
    feedback: { 0: 'There is no cap: above the mark the fee is a share of every gain.', 2: 'That would be a clawback, rare in hedge funds. A fee charged on a gain later lost is kept by the manager.', 3: 'That is a hurdle rate. A fund can have both.' },
    solution: 'The high-water mark is the highest value the fund has reached on a fee date. After a loss, the manager earns no performance fee until the investor’s value is back above that level.',
  },
  {
    id: 'f11-hf-k2', type: 'num', kind: 'numerical',
    prompt: `A target (fictional) trades at $${f2(K2.price)} after a $${f2(K2.offer)} cash offer expected to complete in four months. A $${f2(K2.div)} dividend will be paid before then. What is the return if the deal completes, as a compound rate a year (%)?`,
    answer: r2(k2yr * 100), check: () => ((24.2 / 23.1) ** 3 - 1) * 100, unit: '%', places: 2, tol: 0.05,
    wrong: [{ value: r2(k2ret * 300), say: 'That multiplies the four-month return by three (simple interest). Compound it: (1 + r)³ − 1.' }, { value: r2(((K2.offer / K2.price) ** 3 - 1) * 100), say: 'Include the dividend: you receive $24.20 per share in all.' }],
    solution: `Return to completion: (24.00 + 0.20) ÷ 23.10 − 1 = ${pc(k2ret, 2)}%. Four months is a third of a year: (1 + ${f2(k2ret * 100)}%)³ − 1 = ${pc(k2yr, 2)}% a year.`,
  },
  {
    id: 'f11-hf-k3', type: 'num', kind: 'numerical',
    prompt: 'A fund (fictional) charges 1.5% of the starting value and 15% of the gain above a 4% hurdle (measured from the start value), with a high-water mark it is already above. Gross return this year is 12%. What is the investor’s net return (%, 2 decimals)?',
    answer: r2(k3.net), check: () => (112 - 1.5) - 0.15 * ((112 - 1.5) - 104) - 100, unit: '%', places: 2, tol: 0.02,
    wrong: [{ value: r2(k3.noHurdle), say: 'That charges 15% on the whole gain. With a hurdle, only the value above $104 earns the fee.' }, { value: r2(112 - 1.5 - 100 - 0.15 * (12 - 4)), say: 'Take the management fee off first: the performance fee is on the value after it ($110.50), above $104.' }],
    solution: `Start $100. Gross $112, less 1.5% management fee $1.50 = $110.50. Hurdle value $104. Performance fee 15% × $6.50 = $${f2(k3.fee)}. Net $${f2(100 + k3.net)}: ${f2(k3.net)}%.`,
  },
  {
    id: 'f11-hf-k4', type: 'mc', kind: 'applied',
    prompt: `Saltire’s three-factor regression (SIMULATED data) gives a market beta of ${f2(REG.saltire.betas[0].beta)} (t = ${f1(REG.saltire.betas[0].t)}) and alpha of ${pc(REG.saltire.alphaYear)}% a year (t = ${f1(REG.saltire.alphaT)}). Its fees cost ${pc(H.feeDrag.saltire)} points a year. What should Northfield’s analyst conclude?`,
    options: [`Saltire adds ${pc(REG.saltire.alphaYear)}% a year of skill`, 'Saltire has no market risk, because it also holds short positions', 'Saltire is mostly market beta, with no reliable alpha', 'The regression is useless because its R² is well below 100%'],
    answer: 2,
    feedback: { 0: `A t-statistic of ${f1(REG.saltire.alphaT)} is far below 2: the alpha could easily be luck over 78 months.`, 1: `Its beta of ${f2(REG.saltire.betas[0].beta)} is clearly estimated: its shorts offset only part of its longs.`, 3: 'No fund has an R² of 100%. The regression is useful exactly because it splits the return into what the factors explain and what they do not.' },
    solution: `About ${pc(REG.saltire.r2, 0)}% of Saltire’s monthly variation is the market. The cheap way to get that exposure is an index fund; Northfield is paying ${pc(H.feeDrag.saltire)} points a year for alpha that is not statistically reliable.`,
  },
  {
    id: 'f11-hf-k5', type: 'mc', kind: 'conceptual',
    prompt: 'Why can a merger-arbitrage fund’s Sharpe ratio overstate how attractive it is?',
    options: ['Its returns are negatively skewed, like selling insurance', 'Its average return is usually lower than the risk-free rate', 'Its volatility is too high for the ratio to be meaningful', 'Its managers do not have to report monthly returns to investors'],
    answer: 0,
    feedback: { 1: 'Merger arbitrage has historically earned more than bills; the problem is the shape of its returns, not their average.', 2: 'Its volatility is usually low, which is exactly why the Sharpe ratio looks good.', 3: 'Hedge funds report returns to investors; the issue is how to read them.' },
    solution: 'The strategy is like selling insurance: most deals complete and pay a small spread; a few break, often in a crash, and cost much more. Standard deviation understates that risk, so the Sharpe ratio is too flattering. Look at skewness, kurtosis, drawdowns and crisis months.',
  },
  {
    id: 'f11-hf-k6', type: 'num', kind: 'numerical',
    prompt: 'A relative-value fund (fictional) has $1 billion of capital and borrows $25 of debt for every $1 of capital, holding all of it in bonds. If the bonds fall 2% in value, what share of the fund’s capital is lost (%)?',
    answer: 52, check: () => (1 + 25) * 0.02 / 1 * 100, unit: '%', places: 0, tol: 0.5,
    wrong: [{ value: 50, say: 'The fund holds its own capital in bonds too: $26 billion of bonds in all, not $25 billion.' }, { value: 2, say: 'That is the loss on the assets. The capital bears all of it: $520 million on $1 billion.' }],
    solution: 'Bonds held = $1bn capital + $25bn debt = $26bn. A 2% fall is $520m, 52% of the capital. LTCM had about $30 of debt per $1 of capital at the end of 1997 (Federal Reserve History): small price moves wiped out much of its capital.',
  },
];
