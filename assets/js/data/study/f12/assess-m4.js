// assess-m4.js — F12 module 4 test: Measuring performance (responsibility-centres-and-transfer-pricing,
// balanced-scorecard-and-control-systems). No hints; full solutions shown on review. Every business and figure here is
// fictional and introduced here; none of the items uses Lantern’s transfer prices or scorecard.
import * as M from '../../../core/managerial.js?v=51';

const n = (x, d = 0) => x.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const usd = (x, d = 0) => `${x < 0 ? '−' : ''}$${n(Math.abs(x), d)}`;
const pc = (x, d = 1) => (x * 100).toFixed(d);
const p2 = (x) => Math.round(x * 1e4) / 100;

// a garden-furniture division with idle stock
const GF = { revenue: 800_000, income: 96_000, assets: 640_000, rate: 0.11, idle: 80_000 };
const gf = M.roi(GF), gfNew = M.roi({ ...GF, assets: GF.assets - GF.idle });
const gfRi = M.residualIncome(GF), gfRiNew = M.residualIncome({ ...GF, assets: GF.assets - GF.idle });
// an electric-motor division asked for more than its spare capacity
const EM = { capacity: 20_000, outside: 17_000, price: 60, variable: 34, selling: 3, wanted: 5_000 };
const emLost = EM.wanted - (EM.capacity - EM.outside), emCm = EM.price - EM.variable, emVar = EM.variable - EM.selling;
const em = M.transferPriceRange({ variable: emVar, opportunityCost: emLost * emCm / EM.wanted, market: EM.price });
// a cloth division with spare looms, charging full cost inside
const CL = { variable: 12, fixed: 7, outside: 16 };
// an optician’s branch as a segment
const SM = { revenue: 420_000, variable: 168_000, traceableFixed: 190_000, common: 75_000 };
const sm = M.segmentMargin(SM);
// a physiotherapy clinic's scorecard
const PY = { cap: 1.2, measures: [{ perspective: 'Customer', name: 'Missed appointments', target: 5, actual: 4, weight: 1, higherIsBetter: false }, { perspective: 'Customer', name: 'Patient rating (out of 5)', target: 4.6, actual: 4.37, weight: 2 }, { perspective: 'Internal process', name: 'Treatment rooms in use', target: 80, actual: 76, weight: 1 }] };
const py = M.scorecard(PY), pyNoCap = M.scorecard({ ...PY, cap: 9 });

export const items = [
  {
    id: 'f12-m4-1', lesson: 'responsibility-centres-and-transfer-pricing', type: 'steps', kind: 'applied',
    prompt: `A garden-furniture division (fictional) earns operating income of ${usd(GF.income)} on revenue of ${usd(GF.revenue)} and average operating assets of ${usd(GF.assets)}. The company requires ${pc(GF.rate, 0)}%. The division finds ${usd(GF.idle)} of stock it can clear at book value, handing the cash to head office, with no effect on its income. Take the change for a full year.`,
    steps: [
      { id: 'f12-m4-1a', type: 'num', kind: 'numerical', prompt: 'What is its asset turnover before the stock is cleared (2 decimals)?',
        answer: gf.turnover, check: () => 800 / 640, unit: '×', places: 2, tol: 0.005,
        wrong: [{ value: GF.assets / GF.revenue, say: 'That is upside down. Turnover is revenue per dollar of assets.' }] },
      { id: 'f12-m4-1b', type: 'num', kind: 'applied', prompt: 'What would its ROI be after clearing the stock (%, 2 decimals)?',
        answer: p2(gfNew.roi), check: () => 96 / 560 * 100, unit: '%', places: 2, tol: 0.01,
        wrong: [{ value: p2(gf.roi), say: 'That is the ROI before the stock goes. The assets fall by $80,000.' }] },
      { id: 'f12-m4-1c', type: 'num', kind: 'applied', prompt: 'By how much would its residual income rise ($)?',
        answer: Math.round(gfRiNew - gfRi), check: () => 0.11 * 80_000, unit: '$', places: 0, tol: 0.5,
        wrong: [
          { value: GF.idle, say: 'That is the cash released. Residual income gains the charge no longer paid on it.' },
          { value: Math.round(gfRiNew), say: 'That is the new residual income. The question asks for the rise.' },
        ] },
    ],
    solution: `Margin ${pc(gf.margin)}% × turnover ${gf.turnover.toFixed(2)} = ROI of ${pc(gf.roi, 2)}%. With assets of ${usd(GF.assets - GF.idle)}, turnover rises to ${gfNew.turnover.toFixed(2)} and ROI to ${pc(gfNew.roi, 2)}%. Residual income rises by the charge saved, ${pc(GF.rate, 0)}% × ${n(GF.idle)} = ${usd(gfRiNew - gfRi)}. Here both measures reward what the company wants: idle assets put to better use.`,
  },
  {
    id: 'f12-m4-2', lesson: 'responsibility-centres-and-transfer-pricing', type: 'num', kind: 'applied',
    prompt: `An electric-motor division (fictional) can make ${n(EM.capacity)} motors a year and sells ${n(EM.outside)} outside at ${usd(EM.price)}. Its variable cost is ${usd(EM.variable)} a motor, ${usd(EM.selling)} of it a selling cost that inside sales avoid. A sister division wants ${n(EM.wanted)} motors, all or none. What is the lowest transfer price a motor, averaged over the ${n(EM.wanted)}, that leaves the motor division no worse off ($, 2 decimals)?`,
    answer: em.minimum, check: () => 31 + 2_000 * 26 / 5_000, unit: '$', places: 2, tol: 0.005,
    wrong: [
      { value: emVar, say: 'That is right only for the 3,000 motors made with spare capacity. The other 2,000 displace outside sales.' },
      { value: emVar + emCm, say: 'That charges a lost outside sale on every motor. Only 2,000 of the 5,000 displace one.' },
      { value: EM.variable + emLost * emCm / EM.wanted, say: 'That includes the $3 selling cost, which inside sales avoid.' },
    ],
    solution: `Variable cost inside = ${EM.variable} − ${EM.selling} = ${usd(emVar)}. Spare capacity covers ${n(EM.capacity - EM.outside)} motors; the other ${n(emLost)} displace outside sales worth ${EM.price} − ${EM.variable} = ${usd(emCm)} each, ${usd(emLost * emCm)} in all. Minimum = ${emVar} + ${n(emLost * emCm)} ÷ ${n(EM.wanted)} = ${usd(em.minimum, 2)}. The opportunity cost is counted only where a sale is given up.`,
  },
  {
    id: 'f12-m4-3', lesson: 'responsibility-centres-and-transfer-pricing', type: 'mc', kind: 'applied',
    prompt: `A clothing company’s (fictional) cloth division has idle looms. It charges the shirt division full cost, ${usd(CL.variable + CL.fixed)} a metre: ${usd(CL.variable)} variable and ${usd(CL.fixed)} of fixed overhead that does not change with output. An outside mill offers the same cloth at ${usd(CL.outside)}, and each manager is free to choose and is judged on divisional profit. What is likely to happen?`,
    options: [
      `The shirt division buys outside, and the company loses ${usd(CL.outside - CL.variable)} a metre`,
      `The shirt division buys outside, and the company saves ${usd(CL.variable + CL.fixed - CL.outside)} a metre`,
      'The shirt division buys inside, since full cost only covers the cloth division’s costs',
      'The shirt division buys outside, but the company’s profit is unchanged, as with any transfer price',
    ],
    answer: 0,
    feedback: {
      1: `The ${usd(CL.fixed)} of fixed overhead is spent either way. The company pays ${usd(CL.outside)} for cloth it could make for ${usd(CL.variable)}.`,
      2: `The shirt manager compares ${usd(CL.variable + CL.fixed)} with ${usd(CL.outside)} and is judged on the difference.`,
      3: 'A transfer price alone only splits profit, but here it changes where the cloth is bought, and that changes the total.',
    },
    solution: `With idle looms, a metre made inside costs the company ${usd(CL.variable)}. The shirt manager sees ${usd(CL.variable + CL.fixed)} and buys at ${usd(CL.outside)}, so the company pays ${usd(CL.outside - CL.variable)} a metre more than it needed to. Any price from ${usd(CL.variable)} to ${usd(CL.outside)} would have kept the work inside. A transfer price matters through the decisions it causes.`,
  },
  {
    id: 'f12-m4-4', lesson: 'responsibility-centres-and-transfer-pricing', type: 'num', kind: 'numerical',
    prompt: `A chain of opticians (fictional) reports on its Eastgate branch: fees ${usd(SM.revenue)}, variable costs ${usd(SM.variable)}, Eastgate’s own staff, rent and equipment ${usd(SM.traceableFixed)}, and a ${usd(SM.common)} share of the chain’s head office, which would cost the same without Eastgate. What is Eastgate’s segment margin ($)?`,
    answer: sm.segmentMargin, check: () => 420_000 - 168_000 - 190_000, unit: '$', places: 0, tol: 0.5,
    wrong: [
      { value: sm.segmentMargin - SM.common, say: 'That charges Eastgate a share of common costs, which closing it would not save.' },
      { value: sm.contribution, say: 'That is the contribution. Take off the fixed costs traceable to Eastgate too.' },
    ],
    solution: `Contribution = ${n(SM.revenue)} − ${n(SM.variable)} = ${usd(sm.contribution)}; less traceable fixed costs of ${usd(SM.traceableFixed)}, the segment margin is ${usd(sm.segmentMargin)}. After the head-office allocation Eastgate seems to lose ${usd(SM.common - sm.segmentMargin)}, but that share would fall on the other branches if it closed.`,
  },
  {
    id: 'f12-m4-5', lesson: 'responsibility-centres-and-transfer-pricing', type: 'mc', kind: 'conceptual',
    prompt: 'A division’s ROI (income ÷ net book value) has risen every year for eight years. Its income, sales and machines have not changed. What explains the rise?',
    options: [
      'The division has learned to run the same machines better',
      'The required rate of return has fallen over the period',
      'Depreciation shrinks the asset base each year',
      'Inflation has raised the value of its assets',
    ],
    answer: 2,
    feedback: {
      0: 'Better running would show in income or sales, and neither has changed.',
      1: 'ROI does not use a required rate. Residual income does.',
      3: 'Net book value follows historical cost, and a larger base would lower ROI, not raise it.',
    },
    solution: 'The same income is divided by a smaller net book value each year. Nothing has improved, and the manager now has a reason to resist new machines, which would put the asset base back up and pull ROI down. Gross cost, or a view of ROI beside the age of the assets, limits the effect.',
  },
  {
    id: 'f12-m4-6', lesson: 'responsibility-centres-and-transfer-pricing', type: 'classify', kind: 'applied',
    prompt: 'Which kind of responsibility centre does each arrangement create?',
    categories: ['Cost centre', 'Revenue centre', 'Profit centre', 'Investment centre'],
    items: [
      'A hospital kitchen is judged on its cost a meal against a standard',
      'A country manager answers for profit and chooses which plants to build and close',
      'A ticket office is set a target for sales, at prices head office fixes',
      'A shop manager sets prices and staffing, in premises head office picks and owns',
    ],
    answer: [0, 3, 1, 2],
    solution: 'Match the measure to what the manager controls. The kitchen controls cost only. The country manager controls the assets as well as the profit, so a return on them is fair. The ticket office controls how much is sold but neither prices nor costs. The shop manager controls revenue and running costs but not the investment, so profit is the right measure and ROI would not be.',
  },
  {
    id: 'f12-m4-7', lesson: 'balanced-scorecard-and-control-systems', type: 'steps', kind: 'numerical',
    prompt: `A physiotherapy clinic (fictional) scores three measures. Attainment is capped at ${pc(PY.cap, 0)}%, and the score is the weighted average attainment. Fewer missed appointments are better; for the other two, higher is better.`,
    data: { table: { head: ['Measure', 'Target', 'Actual', 'Weight'], rows: [['Missed appointments', '5%', '4%', '1'], ['Patient rating (out of 5)', '4.60', '4.37', '2'], ['Treatment rooms in use', '80%', '76%', '1']] } },
    steps: [
      { id: 'f12-m4-7a', type: 'num', kind: 'numerical', prompt: 'What attainment does the clinic score for missed appointments (%)?',
        answer: p2(py.measures[0].attainment), check: () => Math.min(5 / 4 * 100, 120), unit: '%', places: 1, tol: 0.05,
        wrong: [
          { value: 80, say: 'That is actual ÷ target. Lower is better here, so use target ÷ actual.' },
          { value: 125, say: 'That is target ÷ actual before the cap.' },
        ] },
      { id: 'f12-m4-7b', type: 'num', kind: 'numerical', prompt: 'What is the clinic’s overall score (%, 2 decimals)?',
        answer: p2(py.score), check: () => (120 + 2 * 95 + 95) / 4, unit: '%', places: 2, tol: 0.01,
        wrong: [
          { value: p2((py.measures[0].attainment + py.measures[1].attainment + py.measures[2].attainment) / 3), say: 'That ignores the weights. The patient rating counts twice.' },
          { value: p2(pyNoCap.score), say: 'That leaves the first measure uncapped.' },
        ] },
      { id: 'f12-m4-7c', type: 'mc', kind: 'conceptual', prompt: 'What should the clinic’s owner conclude from the overall score?',
        options: ['The clinic met its targets, so nothing needs attention', 'One strong measure is hiding two misses', 'The cap has made a good year look like a poor one'],
        answer: 1,
        feedback: { 0: 'Two of the three measures missed their targets, including the one with the most weight.', 2: 'Without the cap the score would be a little higher, and the two misses would be hidden even better.' } },
    ],
    solution: `Missed appointments: 5 ÷ 4 = 125%, capped at ${pc(PY.cap, 0)}%. Patient rating 4.37 ÷ 4.60 = ${pc(py.measures[1].attainment, 0)}%; rooms 76 ÷ 80 = ${pc(py.measures[2].attainment, 0)}%. Score = (120 + 2 × 95 + 95) ÷ 4 = ${pc(py.score, 2)}%. It is above 100%, yet only ${py.met} of ${py.of} measures met its target. Read the misses, not just the total.`,
  },
  {
    id: 'f12-m4-8', lesson: 'balanced-scorecard-and-control-systems', type: 'classify', kind: 'applied',
    prompt: 'A hospital pharmacy (fictional) wants fewer dispensing errors. In Merchant and Van der Stede’s terms, what kind of control is each of these?',
    categories: ['Results', 'Action', 'Personnel', 'Cultural'],
    items: [
      'Two people must sign before any controlled drug is released',
      'Only pharmacists with hospital experience are hired for night shifts',
      'A yearly bonus rises as the team’s error rate falls',
      'At an open weekly meeting, senior staff go first in describing their own mistakes',
      'The computer refuses a dose above the safe limit',
    ],
    answer: [1, 2, 0, 3, 1],
    solution: 'Two signatures and the dose block restrict what people do (action controls). Hiring experienced staff puts people in place who will act well unprompted (personnel). The bonus rewards an outcome (results). The meeting builds shared expectations, led by example (cultural). A bonus tied to reported errors also tempts people not to report them, so the other three matter.',
  },
  {
    id: 'f12-m4-9', lesson: 'balanced-scorecard-and-control-systems', type: 'fill', kind: 'conceptual',
    prompt: 'Complete this description of Simons’s levers of control at a building company (fictional).',
    text: 'The founder’s one-page statement of what the company stands for is part of its [[0]] system. “We never start work without a signed safety plan” belongs to its [[1]] system. Monthly cost reports, read only when a project is off target, are a [[2]] system. The weekly talk between directors and site managers about how timber prices may change the business belongs to its [[3]] system.',
    blanks: [
      { options: ['boundary', 'interactive control', 'belief', 'diagnostic control'], answer: 2 },
      { options: ['boundary', 'interactive control', 'belief', 'diagnostic control'], answer: 0 },
      { options: ['boundary', 'interactive control', 'belief', 'diagnostic control'], answer: 3 },
      { options: ['boundary', 'interactive control', 'belief', 'diagnostic control'], answer: 1 },
    ],
    solution: 'Belief systems communicate values; boundary systems mark what is off limits; diagnostic control systems compare results with targets and need attention only for exceptions; interactive control systems are the few that senior managers discuss personally and often, because they bear on strategic uncertainty.',
  },
  {
    id: 'f12-m4-10', lesson: 'balanced-scorecard-and-control-systems', type: 'mc', kind: 'applied',
    prompt: 'A software company’s (fictional) sales staff push customers to sign early in some years and to wait until January in others, depending on how close they are to the annual target. Which pay plan would Jensen recommend to stop it?',
    options: [
      '$5,000 for reaching the target, paid in January',
      'A bonus that starts at 90% of target and stops at 110%',
      '$40 for every licence sold, whatever the target',
      '$40 for every licence sold beyond the annual target',
    ],
    answer: 2,
    feedback: {
      0: 'A single jump at the target is the strongest reason to move a sale from one year to the next.',
      1: 'The floor and the cap leave two points at which a sale is worth moving.',
      3: 'Sales below the target still earn nothing, so in a poor year it pays to hold them back.',
    },
    solution: 'Jensen’s remedy is pay that rises in a straight line with performance, with no jump, floor or cap and no reference to the target. Then a sale earns the same whichever year it falls in, and there is nothing to gain from its timing or from arguing the target down.',
  },
  {
    id: 'f12-m4-11', lesson: 'balanced-scorecard-and-control-systems', type: 'mc', kind: 'conceptual',
    prompt: 'A call centre’s (fictional) strategy map says shorter calls lead to lower cost and happier customers. Since calls were timed, average length has fallen by a third, but customers now ring twice about the same problem. What does this say about the map?',
    options: [
      'The timing should be stricter, since the first link is working well',
      'The link from shorter calls to happier customers is wrong as measured',
      'Customer measures should come off the map, since they lag',
      'Nothing: a strategy map describes objectives, not results',
    ],
    answer: 1,
    feedback: {
      0: 'Shorter calls are only a means. Stricter timing would push more problems into a second call.',
      2: 'The customer measure is what shows that the plan is failing.',
      3: 'The arrows are claims about cause and effect, and results can prove them wrong.',
    },
    solution: 'Each arrow on a strategy map is a hypothesis. Staff improved the number (call length) without improving what it stood for (problems solved quickly), so the link does not hold as it is measured. Pair call length with problems solved at the first call, or replace it.',
  },
];
