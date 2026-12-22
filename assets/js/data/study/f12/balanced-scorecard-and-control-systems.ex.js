// balanced-scorecard-and-control-systems.ex.js — F12 · Balanced scorecard and control systems: widgets, practice and
// the knowledge check (answer keys live here). Figures from case.js (SCORECARD_2031 via DERIVED.scorecard) and
// core/managerial.js (scorecard); every num item's `check` recomputes its answer by hand. The library and the other
// businesses in the prompts are fictional and defined there.
import { DERIVED as D } from './case.js?v=50';
import * as M from '../../../core/managerial.js?v=50';

const pc = (x, d = 1) => (x * 100).toFixed(d);
const r2 = (x) => Math.round(x * 100) / 100;

const S = D.scorecard, P = S.perspectives;
const ORDER = ['Financial', 'Customer', 'Internal process', 'Learning and growth'];
const by = (start) => S.measures.find((m) => m.name.startsWith(start));
const turnover = by('Staff turnover'), yieldM = by('Yield'), onTime = by('On-time'), cupping = by('Average cupping');
const W = S.measures.reduce((s, m) => s + m.weight, 0);

export const widgets = {
  'bc-score': {
    type: 'formula', title: 'Lantern’s 2030 scorecard: weights, cap and one measure',
    intro: `Each slider multiplies a perspective’s weights (1 = the board’s weights). Lantern’s score at the board’s settings is ${pc(S.score)}% with ${S.met} of ${S.of} measures met.`,
    inputs: [
      { id: 'wF', label: 'Financial weight (× the board’s)', min: 0, max: 3, step: 0.5, value: 1, fmt: 'num' },
      { id: 'wC', label: 'Customer weight (×)', min: 0, max: 3, step: 0.5, value: 1, fmt: 'num' },
      { id: 'wP', label: 'Internal process weight (×)', min: 0, max: 3, step: 0.5, value: 1, fmt: 'num' },
      { id: 'wL', label: 'Learning and growth weight (×)', min: 0, max: 3, step: 0.5, value: 1, fmt: 'num' },
      { id: 'cap', label: 'Cap on any one attainment', min: 100, max: 150, step: 5, value: 120, fmt: 'pct' },
      { id: 'turn', label: 'Staff turnover, 2030 actual', min: 15, max: 45, step: 1, value: Math.round(turnover.actual * 100), fmt: 'pct' },
    ],
    compute: (v) => {
      const mult = { Financial: v.wF, Customer: v.wC, 'Internal process': v.wP, 'Learning and growth': v.wL };
      const measures = S.measures.map((m) => ({ ...m, weight: m.weight * mult[m.perspective], actual: m === turnover ? v.turn / 100 : m.actual }));
      const totalW = measures.reduce((s, m) => s + m.weight, 0);
      if (totalW === 0) return { headline: { label: 'Overall score', value: '—' }, rows: [], note: 'Give at least one perspective a weight above zero.', error: 'Give at least one perspective a weight above zero.' };
      const R = M.scorecard({ measures: measures.filter((m) => m.weight > 0), cap: v.cap / 100 });
      const all = M.scorecard({ measures: measures.map((m) => ({ ...m, weight: 1 })), cap: v.cap / 100 });   // attainment of every perspective, for the chart
      const persp = (p) => (R.perspectives[p] ? R.perspectives[p].attainment : all.perspectives[p].attainment);
      const scored = ORDER.filter((p) => mult[p] > 0), worst = scored.reduce((a, p) => (persp(p) < persp(a) ? p : a), scored[0]);   // only perspectives that count
      return {
        headline: { label: 'Overall score', value: `${pc(R.score)}%` },
        rows: [
          ...ORDER.map((p) => [`${p}${mult[p] === 0 ? ' (weight 0: not in the score)' : ''}`, `${pc(persp(p))}% (${all.perspectives[p].met} of ${all.perspectives[p].measures} met)`]),
          ['Measures met (all twelve)', `${all.met} of ${all.of}`],
        ],
        note: R.score >= 1 && persp(worst) < 1
          ? `The score is above 100% although ${worst.toLowerCase()} is at ${pc(persp(worst))}%: strong perspectives are compensating for a weak one.`
          : R.score >= 1 ? 'Every perspective in the score is at or above target.' : `The score is below 100%; ${worst.toLowerCase()} is the weakest perspective at ${pc(persp(worst))}%.`,
        chart: {
          kind: 'bar', x: { label: 'Perspective', values: ORDER },
          series: [{ name: 'Weighted attainment (%)', values: ORDER.map((p) => r2(persp(p) * 100)) }, { name: 'Target (%)', values: ORDER.map(() => 100) }],
          y: { label: 'Per cent of target', format: 'num' },
        },
      };
    },
  },
};

export const guided = [
  {
    id: 'f12-bc-g1', type: 'classify', kind: 'conceptual',
    prompt: 'Which perspective of Lantern’s scorecard does each measure belong to?',
    items: ['Average cupping score', 'Wholesale accounts retained', 'Roastery cost per kg', 'Roaster certifications held', 'Repeat online orders (share)', 'Staff turnover'],
    categories: ['Financial', 'Customer', 'Internal process', 'Learning and growth'],
    answer: [2, 1, 0, 3, 1, 3],
    feedback: { 0: 'Cupping measures how well the roastery does its core process.', 3: 'Certifications build capability for the future: learning and growth.', 5: 'Turnover measures whether Lantern keeps its people: learning and growth.' },
    hints: ['Ask whether the measure is about owners (financial), customers, what Lantern must do well, or its people’s capability.'],
    solution: 'Financial: cost per kg. Customer: wholesale accounts, repeat online orders. Internal process: cupping score. Learning and growth: certifications, staff turnover.',
  },
  {
    id: 'f12-bc-g2', type: 'steps', kind: 'numerical',
    prompt: `Lantern’s internal-process perspective weights yield ${yieldM.weight}, cupping ${cupping.weight} and on-time delivery ${onTime.weight}. In 2030: yield ${yieldM.actual.toFixed(3)} green kg per roasted kg against a ${yieldM.target.toFixed(3)} standard (lower is better); cupping ${cupping.actual.toFixed(1)} against ${cupping.target}; on-time deliveries ${pc(onTime.actual, 0)}% against ${pc(onTime.target, 0)}%.`,
    steps: [
      { id: 'f12-bc-g2a', type: 'num', kind: 'numerical', prompt: 'What is the on-time delivery attainment (%, two decimals)?', answer: r2(onTime.attainment * 100), check: () => 92 / 95 * 100, unit: '%', places: 2, tol: 0.01, wrong: [{ value: r2(95 / 92 * 100), say: 'Higher is better for on-time delivery, so divide actual by target.' }], hints: ['Higher is better: actual ÷ target.'] },
      { id: 'f12-bc-g2b', type: 'num', kind: 'numerical', prompt: 'What is the yield attainment (%, two decimals)?', answer: r2(yieldM.attainment * 100), check: () => 1.19 / 1.205 * 100, unit: '%', places: 2, tol: 0.01, wrong: [{ value: r2(1.205 / 1.19 * 100), say: 'Lower is better for yield (green kg used per roasted kg), so divide target by actual.' }], hints: ['Lower is better: target ÷ actual.'] },
      { id: 'f12-bc-g2c', type: 'num', kind: 'numerical', prompt: 'What is the perspective’s weighted attainment (%, two decimals)?', answer: r2(P['Internal process'].attainment * 100), check: () => (2 * 1.19 / 1.205 + 85.1 / 84 + 0.92 / 0.95) / 4 * 100, unit: '%', places: 2, tol: 0.02, wrong: [{ value: r2((1.19 / 1.205 + 85.1 / 84 + 0.92 / 0.95) / 3 * 100), say: 'That is the simple average. Yield has weight 2, so count it twice and divide by 4.' }], hints: ['Σ weight × attainment ÷ Σ weight.', 'Cupping attainment is 85.1 ÷ 84.'] },
    ],
    solution: `On time ${pc(onTime.attainment, 2)}%; yield ${pc(yieldM.attainment, 2)}%; cupping ${pc(cupping.attainment, 2)}%. Weighted: (2 × ${pc(yieldM.attainment, 2)} + ${pc(cupping.attainment, 2)} + ${pc(onTime.attainment, 2)}) ÷ 4 = ${pc(P['Internal process'].attainment, 2)}%. Below target, with only cupping met.`,
  },
  {
    id: 'f12-bc-g3', type: 'classify', kind: 'conceptual',
    prompt: 'For Lantern’s future sales and profit, is each measure a leading indicator or a lagging record of results already achieved?',
    items: ['Barista training hours this quarter', 'Café sales revenue for 2030', 'New loyalty members this month', 'The roastery’s ROI for 2030', 'Share of this month’s wholesale deliveries arriving on time'],
    categories: ['Leading indicator', 'Lagging indicator'],
    answer: [0, 1, 0, 1, 0],
    feedback: { 2: 'Loyalty sign-ups come before the repeat visits and sales they are meant to predict.', 4: 'Late deliveries come before lost wholesale accounts: on-time delivery leads.' },
    hints: ['Does the measure come before the sales and profit it might predict, or record them afterwards?'],
    solution: 'Training, loyalty sign-ups and on-time delivery come before the results they should predict (leading). Café sales and ROI record results already achieved (lagging).',
  },
  {
    id: 'f12-bc-g4', type: 'classify', kind: 'conceptual',
    prompt: 'What kind of control is each of these (Merchant and Van der Stede’s categories)?',
    items: [
      'Kwame’s bonus rises with every kilogram of green coffee saved per 100 kg roasted',
      'Every batch is cupped and signed off before it is packed',
      'Lantern pays for a second roaster to take a certification course',
      'The whole team tastes the week’s roasts together every Friday',
      'Ana must approve any spending above the roastery’s budget',
    ],
    categories: ['Results control', 'Action control', 'Personnel control', 'Cultural control'],
    answer: [0, 1, 2, 3, 1],
    feedback: { 1: 'The cupping sign-off checks an action (shipping a batch) before it happens: an action control.', 3: 'Shared tasting builds norms and peer expectations: a cultural control.', 4: 'A pre-approval restricts an action: an action control.' },
    hints: ['Results: rewards outcomes. Action: checks or restricts what people do. Personnel: the right people, trained. Cultural: shared norms.'],
    solution: 'Bonus on green coffee saved: results. Cupping sign-off and spending approval: action. Certification course: personnel. Friday tasting: cultural.',
  },
];

export const independent = [
  {
    id: 'f12-bc-i1', type: 'num', kind: 'numerical',
    prompt: 'A university library (fictional) scores three measures: cost per loan, lower is better (target $2.50, actual $2.40, weight 1); user satisfaction (target 80%, actual 84%, weight 2); staff training days (target 5, actual 3, weight 1). There is no cap. What is its weighted score (%, two decimals)?',
    answer: r2((2.5 / 2.4 + 2 * 84 / 80 + 3 / 5) / 4 * 100), check: () => (2.50 / 2.40 + 2 * (0.84 / 0.80) + 3 / 5) / (1 + 2 + 1) * 100, unit: '%', places: 2, tol: 0.02,
    wrong: [
      { value: r2((2.5 / 2.4 + 84 / 80 + 3 / 5) / 3 * 100), say: 'That ignores the weights: satisfaction counts twice.' },
      { value: r2((2.4 / 2.5 + 2 * 84 / 80 + 3 / 5) / 4 * 100), say: 'Cost per loan is lower-is-better, so its attainment is target ÷ actual, above 100% here.' },
    ],
    solution: 'Attainments: cost 2.50 ÷ 2.40 = 104.17%; satisfaction 84 ÷ 80 = 105%; training 3 ÷ 5 = 60%. Score = (104.17 + 2 × 105 + 60) ÷ 4 = 93.54%.',
  },
  {
    id: 'f12-bc-i2', type: 'num', kind: 'numerical',
    prompt: 'A measure has a target of 200 and an actual of 300 (higher is better). The scorecard caps attainment at 120%. What attainment does it score (%)?',
    answer: 120, check: () => Math.min(300 / 200, 1.2) * 100, unit: '%', places: 0, tol: 0.5,
    wrong: [{ value: 150, say: 'That is the uncapped attainment. The cap holds it at 120%.' }, { value: 66.67, say: 'Higher is better, so divide actual by target.' }],
    solution: '300 ÷ 200 = 150%, capped at 120%.',
  },
  {
    id: 'f12-bc-i3', type: 'mc', kind: 'conceptual',
    prompt: 'Which of these is a boundary system in Simons’s sense?',
    options: [
      'A rule that no coffee scoring below 80 on the cupping table may ever leave the roastery',
      'A monthly variance report comparing each café’s costs with its flexible budget',
      'The one-line mission on the roastery wall: coffee roasted here and served fresh',
      'A weekly discussion between Ana and Hollis about wholesale growth and Kilnworth’s prices',
    ],
    answer: 0,
    feedback: {
      1: 'Monitoring results against a budget is a diagnostic control system.',
      2: 'A mission statement communicates values and purpose: a belief system.',
      3: 'Senior managers discussing strategic uncertainties personally and often: an interactive control system.',
    },
    solution: 'A boundary system marks what is off limits. The cupping rule is a hard limit; the variance report is diagnostic, the mission is a belief system and the Ana–Hollis discussion is interactive.',
  },
  {
    id: 'f12-bc-i4', type: 'mc', kind: 'applied',
    prompt: 'A sales manager (fictional) earns a bonus only if annual sales reach the budget, and nothing extra above it. In early December it is clear the target is out of reach. What does Jensen’s argument predict?',
    options: [
      'The manager delays December’s orders into January, where they help next year’s bonus',
      'The manager works harder than ever in December, to get as close to the target as possible',
      'The manager has no reason to change anything, since bonuses do not depend on the timing of sales',
      'The manager asks for a higher target next year, to show the board some ambition and commitment',
    ],
    answer: 0,
    feedback: {
      1: 'With nothing paid below the target, getting closer earns nothing; the incentive is to save sales for next year.',
      2: 'The bonus depends on whether the year’s sales reach the target, so timing matters a great deal.',
      3: 'The same incentive pushes towards a lower target next year: slack.',
    },
    solution: 'A bonus that jumps at the target rewards moving results between years once the target is missed (or easily beaten), and setting low targets. Pay that rises steadily with performance, whatever the target says, removes both incentives.',
  },
  {
    id: 'f12-bc-i5', type: 'mc', kind: 'conceptual',
    prompt: 'What do Hope and Fraser propose in place of fixed annual budget targets?',
    options: [
      'Targets set relative to peers and external benchmarks, judged with hindsight, with rolling forecasts',
      'Tighter annual budgets set by head office, so that managers cannot build any slack into them',
      'Bonuses paid only when every manager meets the annual budget, so that the whole team pulls together',
      'Dropping performance measurement altogether and trusting managers to act in the organisation’s interest',
    ],
    answer: 0,
    feedback: {
      1: 'Imposing tighter fixed targets keeps the fixed performance contract they criticise.',
      2: 'That makes the target even more of a fixed contract, and so even more worth gaming.',
      3: 'They keep performance measurement; they change what it is measured against.',
    },
    solution: 'Beyond Budgeting replaces fixed annual targets with relative ones (against peers and external benchmarks, over two to three years, judged with hindsight), uses rolling forecasts and makes resources available as needed.',
  },
];

export const check = [
  {
    id: 'f12-bc-k1', type: 'mc', kind: 'conceptual',
    prompt: 'Why does a balanced scorecard add non-financial measures to profit and ROI?',
    options: [
      'They lead financial results, and they stop managers raising profit by damaging future performance',
      'They are easier to measure accurately than profit, so they make the scorecard more reliable overall',
      'They replace financial measures, which are no longer relevant once a business has a clear strategy',
      'They let the board pay bonuses without regard to whether the business is profitable in the year',
    ],
    answer: 0,
    feedback: {
      1: 'Many non-financial measures are harder to define and easier to game than profit; that is not the reason.',
      2: 'The financial perspective stays: the other three explain how financial results will be achieved.',
      3: 'Profitability still matters; the scorecard balances it with its drivers.',
    },
    solution: 'Financial measures lag and can be improved at the expense of the future (cutting training, maintenance or service). Non-financial measures in the other perspectives lead them and expose such trade-offs.',
  },
  {
    id: 'f12-bc-k2', type: 'num', kind: 'numerical',
    prompt: `Lantern’s learning and growth perspective has three measures, each weight 1: barista training hours (target 400, actual 452), staff turnover (lower is better; target ${pc(turnover.target, 0)}%, actual ${pc(turnover.actual, 0)}%) and roaster certifications held (target 1, actual 1). What is the perspective’s attainment (%, two decimals)?`,
    answer: r2(P['Learning and growth'].attainment * 100), check: () => (452 / 400 + 0.25 / 0.31 + 1 / 1) / 3 * 100, unit: '%', places: 2, tol: 0.02,
    wrong: [
      { value: r2((452 / 400 + 0.31 / 0.25 + 1) / 3 * 100), say: 'Staff turnover is lower-is-better: its attainment is target ÷ actual, below 100% here.' },
    ],
    solution: `Training 113.00%; turnover 25 ÷ 31 = ${pc(turnover.attainment, 2)}%; certifications 100%. Average (equal weights): ${pc(P['Learning and growth'].attainment, 2)}%.`,
  },
  {
    id: 'f12-bc-k3', type: 'num', kind: 'numerical',
    prompt: `Lantern’s 2030 scorecard scored ${pc(S.score, 2)}% over ${W} weight points. Staff turnover (weight ${turnover.weight}) scored ${pc(turnover.attainment, 2)}%. If turnover had met its target exactly (attainment 100%), and nothing else changed, what would the score have been (%, two decimals)?`,
    answer: r2((S.score * W - turnover.attainment + 1) / W * 100), check: () => (2 * 29 / D.actual.fullCostPerKg + 2 * (D.actual.roasteryIncome / 79000) / 0.20 + 0.126 / 0.135 + 4350 / 4000 + 10 / 9 + 0.43 / 0.45 + 2 * 1.19 / 1.205 + 85.1 / 84 + 0.92 / 0.95 + 452 / 400 + 1 + 1 / 1) / 15 * 100, unit: '%', places: 2, tol: 0.02,
    wrong: [
      { value: r2((S.score * W + 1) / W * 100), say: 'Replace turnover’s attainment; do not add a new measure on top of it.' },
      { value: r2((S.score + 1 - turnover.attainment) * 100), say: `Turnover is ${turnover.weight} weight point of ${W}, so its change moves the score by (100% − ${pc(turnover.attainment, 2)}%) ÷ ${W}.` },
    ],
    solution: `Weighted total ${pc(S.score * W, 2)} points of attainment over ${W}; swap turnover’s ${pc(turnover.attainment, 2)}% for 100%: (${pc(S.score * W, 2)} − ${pc(turnover.attainment, 2)} + 100) ÷ ${W} = ${pc((S.score * W - turnover.attainment + 1) / W, 2)}%.`,
  },
  {
    id: 'f12-bc-k4', type: 'mc', kind: 'applied',
    prompt: 'Farah notices that on-time wholesale deliveries have jumped since the measure was put on the scorecard, but customers complain of orders arriving in two parts. What is the best response?',
    options: [
      'Pair on-time delivery with a complete-delivery measure, so that splitting orders stops paying',
      'Drop the measure, since any measure that can be gamed is useless for running the roastery',
      'Raise the on-time target, since the jump shows the roastery can clearly do better than planned',
      'Move the measure to the financial perspective, where it would get more weight and attention',
    ],
    answer: 0,
    feedback: {
      1: 'Most measures can be gamed; the fix is a counterweight, not giving up on delivery reliability.',
      2: 'A higher target rewards even more splitting: the number has stopped tracking what it was meant to.',
      3: 'Moving it changes its weight, not the way it is being gamed.',
    },
    solution: 'The measure is being managed rather than improved. Pairing it with a measure that pulls the other way (complete deliveries) removes the gain from splitting orders.',
  },
  {
    id: 'f12-bc-k5', type: 'mc', kind: 'applied',
    prompt: 'At another roaster (fictional), a scorched batch reached a wholesale customer. Which control would best stop it happening again?',
    options: [
      'An action control: no batch is packed until it has been cupped and signed off',
      'A results control: a larger share of the head roaster’s bonus tied to annual ROI',
      'A diagnostic report showing scorched batches as a cost variance at the end of each month',
      'A belief statement on the wall about the importance of quality coffee to the business',
    ],
    answer: 0,
    feedback: {
      1: 'ROI cannot see one bad batch, and the customer has already received it before ROI moves.',
      2: 'A monthly variance records the loss after the batch has shipped; it does not stop it shipping.',
      3: 'Values help, but a specific, checkable step stops the batch.',
    },
    solution: 'The outcome to prevent is a single, observable event, and the action that prevents it (cupping before packing) can be checked. An action control is the most direct.',
  },
  {
    id: 'f12-bc-k6', type: 'mc', kind: 'conceptual',
    prompt: 'In Simons’s levers of control, how does an interactive control system differ from a diagnostic one?',
    options: [
      'Senior managers discuss it personally and often, because it bears on strategic uncertainty',
      'It uses non-financial measures, while diagnostic systems always use only financial measures',
      'It sets the limits on what employees must not do, such as a code of conduct or a credit rule',
      'It is run by the accounts team and reviewed only when results fall outside agreed limits',
    ],
    answer: 0,
    feedback: {
      1: 'Either kind can use any measure; the difference is how senior managers use it.',
      2: 'Limits on what people must not do are boundary systems.',
      3: 'Review by exception is how diagnostic systems are used.',
    },
    solution: 'Diagnostic systems monitor results against targets and are reviewed by exception; interactive systems are the few measures senior managers engage with personally and regularly because they bear on whether the strategy itself is right.',
  },
];
