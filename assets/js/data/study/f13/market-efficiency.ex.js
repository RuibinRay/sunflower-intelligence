// market-efficiency.ex.js — F13 · Market efficiency: widgets, practice and the knowledge check (answer keys live here).
// The event-study widget runs case.js’s harbourlineStudy on the SIMULATED Harbourline series and prints
// DATA_NOTES.harbourline; the luck widget uses core/institutions.js. The companies, funds and figures in the exercises are
// fictional and exist only here; every num item’s `check` recomputes its answer by hand from the numbers in the prompt.
import { LUCK, DATA_NOTES, harbourlineStudy } from './case.js?v=51';
import * as N from '../../../core/institutions.js?v=51';

const f0 = (x) => Math.round(x).toLocaleString('en-US');
const pc = (x, d = 2) => { const r = Number(Math.abs(x * 100).toFixed(d)); return `${x < 0 && r > 0 ? '−' : ''}${r.toFixed(d)}`; };
const mn = (x, d = 2) => { const r = Number(Math.abs(x).toFixed(d)); return `${x < 0 && r > 0 ? '−' : ''}${r.toFixed(d)}`; };
const r2 = (x) => Math.round(x * 100) / 100;
const dayName = (d) => (d === 0 ? '0' : d > 0 ? `+${d}` : `−${-d}`);

const FULL = [...Array(21).keys()].map((i) => i - 10);
const path = (model) => { const st = harbourlineStudy(model, [[-10, 10]]); let c = 0; return st.ar.slice(-21).map((x) => { c += x; return r2(c * 100); }); };
const PATHS = { adjusted: path('adjusted'), market: path('market') };

export const widgets = {
  'me-study': {
    type: 'formula', title: 'One event, many verdicts',
    intro: `Harbourline’s announcement of 6 May 2031 (day 0). Choose the window and the benchmark. ${DATA_NOTES.harbourline}`,
    inputs: [
      { id: 'model', label: 'Benchmark (0 = the market’s return, 1 = market model)', min: 0, max: 1, step: 1, value: 0, fmt: 'int' },
      { id: 'before', label: 'Days before the news to include', min: 0, max: 10, step: 1, value: 10, fmt: 'int' },
      { id: 'after', label: 'Days after the news to include', min: 0, max: 10, step: 1, value: 10, fmt: 'int' },
    ],
    compute: (v) => {
      const from = v.before ? -v.before : 0, to = v.after;
      const one = (model) => { const st = harbourlineStudy(model, [[from, to]]); return { sd: st.sd, ...st.windows[0] }; };
      const model = v.model === 1 ? 'market' : 'adjusted', me = one(model), other = one(model === 'market' ? 'adjusted' : 'market');
      const beyond = (w) => Math.abs(w.t) >= 2;
      return {
        headline: { label: 't-statistic', value: mn(me.t) },
        rows: [
          ['Window', from === to ? 'day 0 only' : `day ${dayName(from)} to day ${dayName(to)} (${me.days} days)`],
          ['Cumulative abnormal return', `${pc(me.car)}%`],
          ['Typical one-day move', `${pc(me.sd, 3)}%`],
          ['Yardstick for the window', `${pc(me.sd * Math.sqrt(me.days), 3)}%`],
          ['t with the other benchmark', mn(other.t)],
        ],
        note: `${beyond(me) ? 'Beyond 2: chance alone would rarely give this.' : 'Short of 2: noise could explain it.'} ${beyond(me) === beyond(other) ? 'The other benchmark gives the same verdict.' : 'The other benchmark gives the opposite verdict: what counts as normal decides it.'} Both use the simple formula, which treats α and β as known and so flatters the market model a little. The chart always shows all 21 days. ${DATA_NOTES.harbourline}`,
        chart: { kind: 'line', endLabels: false, x: { label: 'Day (0 = the news)', values: FULL }, series: [{ name: 'Share minus market', values: PATHS.adjusted }, { name: 'Market model', values: PATHS.market }], y: { label: 'Cumulative abnormal return from day −10 (%)', format: 'num' } },
      };
    },
  },
  'me-luck': {
    type: 'formula', title: 'Winning streaks from luck alone',
    intro: 'Managers with no skill, each year independent of the last. The defaults are the lesson’s example.',
    inputs: [
      { id: 'n', label: 'Managers', min: 100, max: 5000, step: 100, value: LUCK.funds.n, fmt: 'int' },
      { id: 'p', label: 'Chance of beating the market in a year', min: 30, max: 60, step: 1, value: LUCK.funds.p * 100, fmt: 'pct' },
      { id: 'years', label: 'Years in a row', min: 1, max: 15, step: 1, value: LUCK.funds.years, fmt: 'int' },
    ],
    compute: (v) => {
      const l = N.luck({ n: v.n, p: v.p / 100, years: v.years }), ys = [...Array(v.years).keys()].map((k) => k + 1);
      const chance = l.atLeastOne * 100;
      return {
        headline: { label: v.years === 1 ? 'Expected managers who beat the market in one year' : `Expected managers with ${v.years} winning years in a row`, value: l.expected >= 10 ? f0(l.expected) : l.expected < 0.005 ? 'under 0.01' : l.expected.toFixed(2) },
        rows: [
          ['Chance for one named manager', `1 in ${1 / l.each < 10 ? (1 / l.each).toFixed(1) : f0(1 / l.each)}`],
          ['Chance that at least one does it', chance > 99.95 ? 'over 99.9%' : chance < 0.05 ? 'under 0.1%' : `${chance.toFixed(1)}%`],
        ],
        note: 'The first row is the test for a manager you picked in advance. The second is the test for a manager who was brought to you because of the record.',
        chart: { kind: 'bar', x: { label: 'Years in a row', values: ys.map(String) }, series: [{ name: 'Managers still unbeaten', values: ys.map((k) => r2(v.n * (v.p / 100) ** k)) }], y: { label: 'Expected managers', format: 'num' } },
      };
    },
  },
};

// guided g2: five days around an announcement by Tamar Foods (fictional), returns in %
const T5 = [['−1', 0.4, 0.1], ['0', -1.1, 2.4], ['+1', 0.3, 0.8], ['+2', 0.6, 0.2], ['+3', -0.2, 0.3]];
const sg = (x) => `${x < 0 ? '−' : '+'}${Math.abs(x).toFixed(1)}%`;

export const guided = [
  {
    id: 'f13-me-g1', type: 'num', kind: 'numerical',
    prompt: 'Tamar Foods (fictional) has 8 million shares. A licence it has applied for would be worth $24 million to its shareholders, and investors give it a 25% chance. By how much should the share price rise if the licence is granted?',
    answer: 2.25, check: () => 24 / 8 - 0.25 * (24 / 8), unit: '$', places: 2, tol: 0.005,
    wrong: [
      { value: 3, say: 'That is the licence’s full value a share. A quarter of it was already in the price.' },
      { value: 0.75, say: 'That is the part already in the price. The rise is the rest.' },
    ],
    hints: ['Find the full value a share first.', 'Investors have already paid for 25% of it.', '$3.00 × (1 − 0.25).'],
    solution: 'The licence is worth $24 million ÷ 8 million = $3.00 a share. $0.75 of that was in the price, so the grant should add $2.25. If the application were refused, the price should fall by $0.75.',
  },
  {
    id: 'f13-me-g2', type: 'steps', kind: 'numerical',
    prompt: 'Tamar Foods (fictional) announced its results before trading on day 0. On ordinary days the gap between its return and the market’s has a standard deviation of 1.5%. Use the market’s return as the benchmark.',
    data: { table: { caption: 'Daily returns (invented)', head: ['Day', 'Market', 'Tamar Foods'], align: ['l', 'r', 'r'], rows: T5.map(([d, m, s]) => [d, sg(m), sg(s)]) } },
    steps: [
      { id: 'f13-me-g2a', type: 'num', kind: 'numerical', prompt: 'What is the abnormal return on day 0 (%)?', answer: 3.5, check: () => 2.4 - -1.1, unit: '%', places: 1, tol: 0.05, wrong: [{ value: 1.3, say: 'Subtracting a fall adds it: 2.4 − (−1.1).' }, { value: 2.4, say: 'That is the raw return. Take away what the market did.' }], hints: ['Share’s return minus the market’s return.'] },
      { id: 'f13-me-g2b', type: 'num', kind: 'numerical', prompt: 'What is the cumulative abnormal return over days 0 to +2 (%)?', answer: 3.6, check: () => (2.4 + 0.8 + 0.2) - (-1.1 + 0.3 + 0.6), unit: '%', places: 1, tol: 0.05, wrong: [{ value: 3.4, say: 'That adds the raw returns. Subtract the market’s return each day.' }, { value: 3.3, say: 'That includes day −1. The window starts on day 0.' }, { value: 4.1, say: 'That includes day +3. The window ends on day +2.' }], hints: ['Find the abnormal return for each of the three days.', '3.5 + 0.5 − 0.4.'] },
      { id: 'f13-me-g2c', type: 'num', kind: 'numerical', prompt: 'What is its t-statistic?', answer: 1.39, check: () => 3.6 / (1.5 * Math.sqrt(3)), unit: '', places: 2, tol: 0.011, wrong: [{ value: 2.4, say: 'Three days have a larger yardstick than one: multiply 1.5% by √3.' }, { value: 0.8, say: 'The yardstick grows with the square root of the days, not with the days.' }], hints: ['The yardstick is 1.5% × √3 = 2.60%.'] },
      { id: 'f13-me-g2d', type: 'mc', kind: 'conceptual', prompt: 'On day 0 alone, t = 3.5 ÷ 1.5 = 2.33. How do the two results fit together?', options: ['The later days cancelled the reaction, so the news had no real effect', 'Nearly all of the move came on day 0; later days added noise', 'The three-day test is the right one, because it uses more of the data'], answer: 1, feedback: { 0: 'Day 0’s reaction was not cancelled: the total is still +3.6%.', 2: 'The extra days hold no extra news here, only extra noise.' }, hints: ['Compare how much the total grew after day 0 with how much the yardstick grew.'] },
    ],
    solution: 'Abnormal returns are −0.3, +3.5, +0.5, −0.4 and +0.5%. Days 0 to +2 add up to 3.6%, against a yardstick of 2.60%, so t = 1.39. Almost all of the move came on day 0.',
  },
  {
    id: 'f13-me-g3', type: 'classify', kind: 'conceptual',
    prompt: 'Suppose each finding below held up in new data, after costs and a fair allowance for risk. Which forms of efficiency would it count against?',
    items: ['Buying shares that rose last month beats the market', 'Buying the day after good results are published beats the market', 'Directors who trade on unpublished results beat the market', 'Prices jump on an earthquake nobody foresaw, and then show no pattern'],
    categories: ['Weak, semi-strong and strong', 'Semi-strong and strong', 'Strong only', 'None of them'],
    answer: [0, 1, 2, 3],
    feedback: { 0: 'Past prices are the narrowest information set, and the wider forms include them.', 1: 'Published results are public information, but not past prices.', 2: 'Unpublished results are private information. Only the strong form covers it.', 3: 'Nobody could have known it beforehand, so even the strong form allows the jump, and nothing predictable follows.' },
    hints: ['Ask what information the trader used: past prices, public or private?', 'Each wider form contains the narrower ones.'],
    solution: 'Past prices: against all three. Public news: against semi-strong and strong. Private information: against strong only. A prompt jump on something nobody knew: against none. (A jump on news that insiders already had would count against the strong form.)',
  },
];

// independent i5: five companies, window 0 to +1 fixed in advance
const FIVE = [['Alder', 4.0, 1.2], ['Birch', 5.0, 2.9], ['Cedar', -3.1, 1.0], ['Damson', 2.2, 0.9], ['Elm', 1.9, 0.6]];
const t5 = FIVE.map(([, c, s]) => c / (s * Math.SQRT2));

export const independent = [
  {
    id: 'f13-me-i1', type: 'num', kind: 'numerical',
    prompt: 'A market model for a share (fictional) gives α = 0.02% a day and β = 1.4. On the day of a product recall the market returns −1.5% and the share −3.0%. What is the abnormal return (%)?',
    answer: -0.92, check: () => -3.0 - 0.02 + 1.4 * 1.5, unit: '%', places: 2, tol: 0.006,
    wrong: [
      { value: -1.5, say: 'That subtracts the market’s return as it stands. The model expects this share to fall 1.4 times as far as the market.' },
      { value: -0.9, say: 'You left out α, which is part of the normal return.' },
      { value: 0.92, say: 'Right size, wrong sign: the share fell by more than the model expected.' },
    ],
    solution: 'Normal return = 0.02 + 1.4 × (−1.5) = −2.08%. Abnormal return = −3.0 − (−2.08) = −0.92%. Most of the day’s 3% fall was the market’s doing, not the recall’s.',
  },
  {
    id: 'f13-me-i2', type: 'steps', kind: 'applied',
    prompt: 'In a town with 500 tipsters (fictional), each predicts at random whether the market will rise or fall next month, with an even chance of being right.',
    steps: [
      { id: 'f13-me-i2a', type: 'num', kind: 'numerical', prompt: 'How many would you expect to be right eight months in a row? Give two decimals.', answer: 1.95, check: () => 500 / (2 * 2 * 2 * 2 * 2 * 2 * 2 * 2), unit: 'tipsters', places: 2, tol: 0.006, wrong: [{ value: 31.25, say: 'That divides by 16, which is four months. Halve the number eight times.' }, { value: 62.5, say: 'A chance of 1 in 8 is not eight halves multiplied together: that is 1 in 256.' }], hints: ['One tipster’s chance is 0.5 multiplied by itself eight times.'] },
      { id: 'f13-me-i2b', type: 'num', kind: 'numerical', prompt: 'What is the chance that at least one manages it (%)?', answer: 85.9, check: () => 100 - 100 * Math.exp(500 * Math.log(255 / 256)), unit: '%', places: 1, tol: 0.1, wrong: [{ value: 0.4, say: 'That is the chance for one tipster you named in advance.' }], hints: ['One minus the chance that all 500 fail.', 'Each fails with probability 255 ÷ 256.'] },
      { id: 'f13-me-i2c', type: 'mc', kind: 'applied', prompt: 'One of them writes to you, offering month nine for $200. What do eight correct calls tell you?', options: ['That there is a 50% chance the tipster has some skill', 'That the next call is due to be wrong', 'Little, until you know how many others were guessing'], answer: 2, feedback: { 0: 'The record alone gives no such figure. It depends on how many tipsters there are and how many could plausibly have skill.', 1: 'Independent guesses have no memory. The next call is right half of the time.' }, hints: ['Would someone be writing to you even if nobody had any skill?'] },
    ],
    solution: 'One tipster’s chance is 1 in 256, so 500 ÷ 256 = 1.95 are expected and the chance of at least one is 1 − (255/256)^500 = 85.9%. A perfect record was likely to exist, and its owner was always going to be the one who wrote.',
  },
  {
    id: 'f13-me-i3', type: 'multi', kind: 'conceptual',
    prompt: 'Which of these does an event study need in order to measure what one announcement did? Select all that apply.',
    options: ['The market as a whole did not move that day', 'The earlier days used to define “normal” were not affected by the news', 'No other important news about the company came out in the window', 'The share was correctly valued beforehand', 'The benchmark is a fair estimate of the return without the news'],
    answer: [1, 2, 4],
    feedback: { 0: 'The benchmark is there to deal with market moves.', 3: 'The study measures a change in the price. It needs no view about whether the starting level was right.' },
    solution: 'The study needs clean earlier days, one piece of news in the window, and a believable benchmark. The last is where the joint-hypothesis problem enters.',
  },
  {
    id: 'f13-me-i4', type: 'mc', kind: 'applied',
    prompt: 'A company (fictional) reports profits up 8% on the year. Its shares fall 4% within minutes and stay there. The market is flat. Which explanation fits an efficient market best?',
    options: ['Traders misread the report, since a rise in profits is good news', 'The shares were overvalued, and the report happened to coincide with the correction', 'Investors had expected a larger rise', 'The fall was noise, because profits and prices move together'],
    answer: 2,
    feedback: { 0: 'Good compared with last year is not the same as good compared with what was expected.', 1: 'Possible, but it needs a coincidence. A disappointed expectation explains the timing and the direction.', 3: 'A 4% move within minutes of a report, in a flat market, is unlikely to be noise.' },
    solution: 'The price already contained the expected profit. If investors had been counting on, say, 12%, then 8% is bad news. The prompt, lasting move is what the hypothesis predicts.',
  },
  {
    id: 'f13-me-i5', type: 'rows', kind: 'applied',
    prompt: 'An analyst decided in advance to use days 0 and +1 (two days) and to report only results with a t-statistic beyond 2 in either direction. Which announcements qualify?',
    data: { table: { caption: 'Five announcements (fictional)', head: ['Company', 'Two-day cumulative abnormal return', 'Standard deviation of one ordinary day'], align: ['l', 'r', 'r'], index: { col: 0 }, rows: FIVE.map(([n, c, s]) => [n, sg(c), `${s.toFixed(1)}%`]) } },
    answer: [0, 2, 4],
    feedback: { 1: `Birch has the biggest return and the noisiest shares: 5.0 ÷ (2.9 × √2) = ${t5[1].toFixed(2)}.`, 2: `The direction does not matter: −3.1 ÷ (1.0 × √2) = ${mn(t5[2])}.`, 3: `2.2 ÷ (0.9 × √2) = ${t5[3].toFixed(2)}. Dividing by one day’s 0.9% gives 2.44, which forgets the √2.`, 4: `A small move in a quiet share: 1.9 ÷ (0.6 × √2) = ${t5[4].toFixed(2)}.` },
    solution: `The t-statistics are ${t5.map((t, i) => `${FIVE[i][0]} ${mn(t)}`).join(', ')}. The largest return does not qualify and the smallest does, because what counts is size relative to ordinary noise.`,
  },
  {
    id: 'f13-me-i6', type: 'short', kind: 'applied',
    prompt: 'An advertisement says: “Our Pinnacle strategy beat the S&amp;P 500 in nine of the last ten years. In a world where markets are inefficient, skill pays.” (Fictional.) In about 120 words, say what you would need to know before believing it, and what the record does and does not show about market efficiency.',
    rubric: ['Asks how many strategies or funds were started, and whether closed ones are counted', 'Asks whether results are after fees and trading costs', 'Asks what risk was taken, or whether the S&amp;P 500 is a fair benchmark', 'Asks for results after the record was first advertised, or on new data', 'Says that one good record is consistent with luck in an efficient market, and does not disprove skill either'],
    model: 'I would first ask how many strategies this firm and its rivals have run, and what happened to the ones that closed. If hundreds were tried, a nine-out-of-ten record is likely to turn up by chance. Next, is the result after fees and trading costs, and is the S&amp;P 500 the right comparison? A strategy that holds smaller or riskier shares may beat it for taking more risk, not for being cleverer. Then I would want results from after the record was first advertised. The record does not show that markets are inefficient: a few such winners are expected even if nobody has skill, and the choice of benchmark is part of any test. Nor does it prove that the manager has no skill. It is one selected result, and too little to tell.',
    solution: 'The strongest answers separate the three problems (selection, benchmark and costs) and do not claim that the record proves either side right.',
  },
];

export const check = [
  {
    id: 'f13-me-k1', type: 'mc', kind: 'conceptual',
    prompt: 'Which statement is closest to what the semi-strong form of the efficient markets hypothesis claims?',
    options: ['Published information gives no expected profit beyond a fair return', 'The price of every share is equal to its true value at all times, not only on average', 'Prices change little from day to day unless investors panic', 'No investor will ever beat the market over ten years'],
    answer: 0,
    feedback: { 1: 'Prices can be wrong. The claim is that public information does not tell you which way.', 2: 'News arrives constantly, so an efficient price can move a lot.', 3: 'Some will, by luck or by taking more risk.' },
    solution: 'The semi-strong form is about public information and what you can expect to earn from it. It promises neither correct prices nor calm ones.',
  },
  {
    id: 'f13-me-k2', type: 'num', kind: 'numerical',
    prompt: 'A share (fictional) trades at $20.00. A possible contract would be worth $1.50 a share, and investors give it a 70% chance. The company announces that the talks have failed. What should the new price be?',
    answer: 18.95, check: () => 20 - 1.5 * 7 / 10, unit: '$', places: 2, tol: 0.005,
    wrong: [
      { value: 18.5, say: 'Only the 70% that investors had already paid for comes out of the price.' },
      { value: 19.55, say: 'That takes out the 30% that was never in the price. Take out the 70%.' },
      { value: 20.45, say: 'That is the price if the contract is won.' },
    ],
    solution: 'The price held 70% × $1.50 = $1.05 for the contract. When it fails, that comes out: $20.00 − $1.05 = $18.95.',
  },
  {
    id: 'f13-me-k3', type: 'num', kind: 'numerical',
    prompt: 'Over a nine-day window a share’s cumulative abnormal return is 4.2%. On ordinary days its abnormal return has a standard deviation of 0.8%. What is the t-statistic?',
    answer: 1.75, check: () => 4.2 / (0.8 * 3), unit: '', places: 2, tol: 0.006,
    wrong: [
      { value: 5.25, say: 'That treats nine days as one. The yardstick is 0.8% × √9.' },
      { value: 0.58, say: 'You multiplied the daily figure by 9. Use the square root, 3.' },
    ],
    solution: 'The yardstick is 0.8% × 3 = 2.4%, so t = 4.2 ÷ 2.4 = 1.75: short of 2, so noise could explain it, though that is not proof that nothing happened.',
  },
  {
    id: 'f13-me-k4', type: 'mc', kind: 'applied',
    prompt: 'You planned to use a market-adjusted benchmark and got t = 1.6 for a 15-day window. A colleague refits with a market model and gets 2.2. What should your report say?',
    options: ['Only the 2.2, because the market model uses more information about the share itself', 'Only the 1.6, because it was planned first', 'Both results, which one was planned, and that they disagree', 'Neither, because two benchmarks that disagree cancel out'],
    answer: 2,
    feedback: { 0: 'Choosing the version that passes, after seeing both, is how accidental findings get published.', 1: 'The planned test should lead, but hiding a result you know about misleads the reader.', 3: 'The disagreement is informative: it tells the reader that the finding is fragile.' },
    solution: 'Lead with what was planned, show the alternative, and say that the verdict rests on the choice. That is the joint-hypothesis problem reported openly.',
  },
  {
    id: 'f13-me-k5', type: 'multi', kind: 'conceptual',
    prompt: 'Which findings, if they held up after costs and in new data, would be hard to square with semi-strong efficiency? Select all that apply.',
    options: ['Shares jump on the day of surprising results', 'Shares go on rising for weeks after good results, by more than their risk explains', 'A few funds out of thousands beat the market ten years running', 'A rule using only last year’s prices beats the market at no extra risk', 'Share prices sometimes turn out to have been much too high'],
    answer: [1, 3],
    feedback: { 0: 'A prompt jump is what efficiency predicts.', 2: 'With thousands of funds, luck alone produces a few.', 4: 'Being wrong in hindsight is allowed. The claim is that public information did not show it in advance.' },
    solution: 'Both findings let someone earn more than a fair return from information that everyone has: published results in one case, past prices in the other.',
  },
  {
    id: 'f13-me-k6', type: 'mc', kind: 'applied',
    prompt: 'A colleague wants to say in a report that “share prices keep drifting for weeks after earnings surprises, so buy after good results”. Which correction fits the evidence described in this lesson?',
    options: ['Drift never existed: the early studies were simply mistaken', 'Drift was strong in older data; recent studies disagree about it now', 'Drift is now proven for all US companies, although it is weaker in the smallest', 'Drift would show that the strong form fails but that the semi-strong form holds'],
    answer: 1,
    feedback: { 0: 'Later studies ask whether the pattern has faded. They do not claim that it was never there.', 2: 'The reverse is nearer: where recent work finds it, the smallest companies matter a great deal.', 3: 'Earnings are public, so reliable drift would count against the semi-strong form too.' },
    solution: 'The older evidence is strong; Martineau (2022) finds that the pattern has gone, and some newer papers disagree. A trading rule would also have to pay its costs.',
  },
];
