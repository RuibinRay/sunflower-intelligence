// responsibility-centres-and-transfer-pricing.ex.js — F12 · Responsibility centres and transfer pricing: widgets,
// practice and the knowledge check (answer keys live here). Figures from case.js (DERIVED.budget, DERIVED.actual,
// PERFORMANCE, PACKING_UPGRADE, KILNWORTH_2030, PRICES_2030, WHOLESALE_TERMS, KITCHEN_2030, costCard) and
// core/managerial.js; every num item's `check` recomputes its answer by hand. The hotel laundry, the two divisions and
// the bakery division are fictional and defined in their prompts.
import { BUDGET_2030, PERFORMANCE, PACKING_UPGRADE, KILNWORTH_2030, PRICES_2030, WHOLESALE_TERMS, KITCHEN_2030, costCard, DERIVED as D } from './case.js?v=52';
import * as M from '../../../core/managerial.js?v=52';

const f0 = (x) => Math.round(x).toLocaleString('en-US');
const s0 = (x) => `${Math.round(x) < 0 ? '−' : ''}$${f0(Math.abs(x))}`;
const f2 = (x) => x.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const pc = (x, d = 2) => (x * 100).toFixed(d);
const r2 = (x) => Math.round(x * 100) / 100;
const sum = (a) => a.reduce((s, x) => s + x, 0);

const B = D.budget, AC = D.actual, TM = WHOLESALE_TERMS.tradeMarketing;
const assets = sum(Object.values(PERFORMANCE.assets)), hurdle = PERFORMANCE.hurdle;
const incomeB = B.roasteryIncome, revenueB = B.internalAtKilnworth + B.wholesaleRevenue;
const revenueA = AC.internalAtKilnworth + AC.wholesaleRevenue;
const PU = PACKING_UPGRADE;
const er5 = costCard('ER', '5kg'), erMax = KILNWORTH_2030.perKg['5kg'], erWs = PRICES_2030.wholesale.ER;
const erCm = erWs - er5.variable - WHOLESALE_TERMS.deliveryPerKg - WHOLESALE_TERMS.commission * erWs;
const cafesErKg = sum(BUDGET_2030.lines.filter((l) => l.product === 'ER' && l.format === '5kg' && l.channel === 'cafes').map((l) => l.kg));
const KP = KITCHEN_2030.pastries, q4n = KP.perYear / KP.quarters, q4Opp = KP.q4HolidayOrder.revenue * (1 - KP.q4HolidayOrder.variableShare);

export const widgets = {
  'rt-roi-ri': {
    type: 'formula', title: 'ROI or residual income: would the roastery propose the project?',
    intro: `The roastery earns $${f0(incomeB)} on $${f0(assets)} of average assets (2030 budget, transfers at Kilnworth’s prices): ROI ${pc(incomeB / assets)}%. Change the project and the hurdle.`,
    inputs: [
      { id: 'inv', label: 'Project investment', min: 1000, max: 60000, step: 1000, value: PU.investment, fmt: 'money' },
      { id: 'inc', label: 'Project income a year', min: 0, max: 15000, step: 100, value: PU.income, fmt: 'money' },
      { id: 'hurdle', label: 'Hurdle rate', min: 8, max: 20, step: 0.5, value: hurdle * 100, fmt: 'pct' },
    ],
    compute: (v) => {
      const h = v.hurdle / 100, ret = v.inc / v.inv;
      const P = M.projectAcceptance({ roiNow: incomeB / assets, projectRoi: ret, rate: h, income: incomeB, assets, projectIncome: v.inc, projectAssets: v.inv });
      const rets = [0, 4, 8, 12, 16, 20, 24, 28, 32, 36, 40];
      const conflict = P.byRoi !== P.company;
      return {
        headline: { label: 'Return on the project', value: `${pc(ret, 1)}%` },
        rows: [
          ['Roastery ROI: now → with the project', `${pc(P.roiBefore)}% → ${pc(P.roiAfter)}%`],
          ['Residual income: now → with the project', `${s0(P.riBefore)} → ${s0(P.riAfter)} (change ${s0(P.riChange)})`],
          ['A manager judged on ROI', P.byRoi ? 'proposes it' : 'turns it down'],
          ['A manager judged on residual income', P.byRi ? 'proposes it' : 'turns it down'],
          ['Lantern (return against the hurdle)', P.company ? 'wants it' : 'does not want it'],
        ],
        note: conflict
          ? `Goal conflict: the project’s ${pc(ret, 1)}% beats the ${pc(h, 1)}% hurdle but not the roastery’s ${pc(P.roiBefore)}%, so ROI falls while residual income rises.`
          : P.company ? 'Both measures agree with Lantern: the project beats the roastery’s current ROI as well as the hurdle.'
            : Math.abs(ret - h) < 1e-9 ? 'The project earns exactly the hurdle: residual income does not change, and Lantern is indifferent.'
              : 'Both measures agree with Lantern: the project earns less than the hurdle, so residual income falls and nobody should want it.',
        chart: {
          kind: 'line', x: { label: 'Return on the project (%)', values: rets },
          series: [
            { name: 'Roastery ROI with the project (%)', values: rets.map((r) => r2((incomeB + r / 100 * v.inv) / (assets + v.inv) * 100)) },
            { name: 'Roastery ROI now (%)', values: rets.map(() => r2(incomeB / assets * 100)) },
            { name: 'Hurdle (%)', values: rets.map(() => r2(v.hurdle)) },
          ],
          y: { label: 'Per cent', format: 'num' },
        },
      };
    },
  },
  'rt-transfer': {
    type: 'formula', title: 'A transfer price for the cafés’ Espresso Roast',
    intro: `The cafés use ${f0(cafesErKg)} kg a year of Espresso Roast in 5 kg bags. The roastery’s standard variable cost is $${f2(er5.variable)} a kg; Kilnworth would charge $${f2(erMax)}. If the roaster were full, each kilogram for the cafés would displace wholesale Espresso Roast worth $${f2(erCm)} a kg of contribution.`,
    inputs: [
      { id: 'tp', label: 'Transfer price (per kg)', min: 10, max: 40, step: 0.5, value: 24, fmt: 'money' },
      { id: 'full', label: 'Share of the cafés’ coffee that would displace wholesale sales', min: 0, max: 100, step: 10, value: 0, fmt: 'pct' },
    ],
    compute: (v) => {
      const opp = v.full / 100 * erCm;
      const R = M.transferPriceRange({ variable: er5.variable, opportunityCost: opp, market: erMax });
      const gain = (tp) => ({ roastery: (tp - R.minimum) * cafesErKg, cafes: (erMax - tp) * cafesErKg });
      const g = gain(v.tp), lantern = (erMax - R.minimum) * cafesErKg;
      const willing = v.tp >= R.minimum - 1e-9 && v.tp <= R.maximum + 1e-9;
      const tps = [10, 12.5, 15, 17.5, 20, 22.5, 25, 27.5, 30, 32.5, 35, 37.5, 40];
      return {
        headline: { label: 'Workable range of transfer prices', value: `$${f2(R.minimum)} to $${f2(R.maximum)} a kg` },
        rows: [
          ['Roastery’s gain on the transfer (above its minimum)', s0(g.roastery)],
          ['Cafés’ saving against Kilnworth', s0(g.cafes)],
          ['Lantern’s gain (the two added)', s0(lantern)],
          ['Both managers willing?', willing ? 'yes: the price is inside the range' : v.tp < R.minimum ? 'no: below the roastery’s minimum' : 'no: above Kilnworth’s price, so the cafés would buy outside'],
        ],
        note: `Lantern’s gain, $${f0(lantern)}, does not move with the transfer price; only its split does. ${v.full > 0 ? `Displacing wholesale sales adds $${f2(opp)} a kg of opportunity cost, so the minimum rises to $${f2(R.minimum)}.` : 'With spare capacity there is no opportunity cost: the minimum is the variable cost.'}`,
        chart: {
          kind: 'line', x: { label: 'Transfer price ($ a kg)', values: tps },
          series: [
            { name: 'Roastery’s gain ($ thousands)', values: tps.map((t) => r2(gain(t).roastery / 1000)) },
            { name: 'Cafés’ saving ($ thousands)', values: tps.map((t) => r2(gain(t).cafes / 1000)) },
            { name: 'Lantern’s gain ($ thousands)', values: tps.map(() => r2(lantern / 1000)) },
          ],
          y: { label: '$ thousands a year', format: 'num' },
        },
      };
    },
  },
};

export const guided = [
  {
    id: 'f12-rt-g1', type: 'classify', kind: 'conceptual',
    prompt: 'What kind of responsibility centre is each of these?',
    items: [
      'The roastery as Ana sees it: Kwame is judged on cost per kg against the standard',
      `The roastery as Hollis proposes: profit with Kilnworth-price transfers, measured against its $${f0(assets)} of assets`,
      'Harbourside café: Farah answers for its sales and its running costs',
      'A wholesale sales rep judged on accounts won and kilograms sold',
      'Lantern’s office: bookkeeping and payroll, run to a spending budget',
    ],
    categories: ['Cost centre', 'Revenue centre', 'Profit centre', 'Investment centre'],
    answer: [0, 3, 2, 1, 0],
    feedback: { 1: 'Profit and the assets used to earn it: that is an investment centre.', 3: 'Revenue without the cost of what is sold: a revenue centre.', 4: 'The office earns no revenue; it is judged on what it spends, a (discretionary) cost centre.' },
    hints: ['Ask what the manager is judged on: costs, revenue, profit, or profit relative to assets.', 'Only one of them is judged on the assets it uses.'],
    solution: 'Ana’s roastery and the office are cost centres (costs only); the sales rep is a revenue centre; Harbourside is a profit centre (revenue and costs); Hollis’s roastery is an investment centre (profit relative to assets).',
  },
  {
    id: 'f12-rt-g2', type: 'steps', kind: 'numerical',
    prompt: `In 2030 the roastery actually earned $${f0(AC.roasteryIncome)} on revenue of $${f0(revenueA)} ($${f0(AC.internalAtKilnworth)} of internal transfers at Kilnworth’s prices and $${f0(AC.wholesaleRevenue)} of wholesale sales). Its average operating assets were $${f0(assets)}.`,
    steps: [
      { id: 'f12-rt-g2a', type: 'num', kind: 'numerical', prompt: 'What was its margin (income ÷ revenue), as a percentage to two decimals?', answer: r2(AC.roasteryIncome / revenueA * 100), check: () => 17193 / (98200 + 81200) * 100, unit: '%', places: 2, tol: 0.01, wrong: [{ value: r2(17193 / 79000 * 100), say: 'That divides by assets, which gives ROI. Margin divides income by revenue.' }], hints: ['Revenue is internal transfers plus wholesale.'] },
      { id: 'f12-rt-g2b', type: 'num', kind: 'numerical', prompt: 'What was its asset turnover (revenue ÷ average assets), to two decimals?', answer: r2(revenueA / assets), check: () => 179400 / 79000, unit: '×', places: 2, tol: 0.01, wrong: [{ value: r2(81200 / 79000), say: 'Revenue includes the internal transfers at Kilnworth’s prices, not only wholesale.' }], hints: ['Revenue per dollar of assets.'] },
      { id: 'f12-rt-g2c', type: 'num', kind: 'numerical', prompt: 'What was its ROI, as a percentage to two decimals?', answer: r2(AC.roasteryIncome / assets * 100), check: () => 17193 / 79000 * 100, unit: '%', places: 2, tol: 0.02, wrong: [{ value: r2(9.58 + 2.27), say: 'Multiply margin by turnover; do not add them.' }], hints: ['Margin × turnover, or income ÷ assets directly.'] },
      { id: 'f12-rt-g2d', type: 'num', kind: 'numerical', prompt: 'What was its residual income at the 12% hurdle (to the dollar)?', answer: Math.round(AC.roasteryIncome - hurdle * assets), check: () => 17193 - 0.12 * 79000, unit: '$', places: 0, tol: 1, wrong: [{ value: Math.round(AC.roasteryIncome - 0.12 * revenueA), say: `The charge is on assets, not revenue: 12% × $${f0(assets)}.` }], hints: ['Income − 12% × average assets.'] },
    ],
    solution: `Margin $${f0(AC.roasteryIncome)} ÷ $${f0(revenueA)} = ${pc(AC.roasteryIncome / revenueA)}%; turnover $${f0(revenueA)} ÷ $${f0(assets)} = ${(revenueA / assets).toFixed(2)}; ROI ${pc(AC.roasteryIncome / assets)}%; RI $${f0(AC.roasteryIncome)} − $${f0(hurdle * assets)} = $${f0(AC.roasteryIncome - hurdle * assets)}. Against the budget’s ${pc(incomeB / assets)}%, turnover rose and margin fell.`,
  },
  {
    id: 'f12-rt-g3', type: 'num', kind: 'numerical',
    prompt: `In Q4 the second kitchen’s ovens could bake the cafés’ ${f0(q4n)} pastries (variable cost $${f2(KP.variable)} each) or a holiday order that would earn $${f0(q4Opp)} of contribution, but not both. What is the lowest transfer price per pastry the kitchen should accept from the cafés in Q4 (two decimals)?`,
    answer: r2(KP.variable + q4Opp / q4n), check: () => 0.62 + 11000 * (1 - 0.42) / 13000, unit: '$', places: 2, tol: 0.005,
    wrong: [
      { value: 0.62, say: 'That is the minimum with spare capacity. In Q4 the ovens are full, so add the contribution the holiday order would lose, per pastry.' },
      { value: 1.17, say: 'That is full cost (variable plus allocated fixed). Fixed costs do not change with the decision; the opportunity cost does.' },
      { value: 1.05, say: 'That is Larder Lane’s price, the buyer’s maximum, not the seller’s minimum.' },
    ],
    hints: ['Minimum = variable cost + opportunity cost per unit.', `Opportunity cost per pastry = $${f0(q4Opp)} ÷ ${f0(q4n)}.`],
    solution: `$${f2(KP.variable)} + $${f0(q4Opp)} ÷ ${f0(q4n)} = $${f2(KP.variable)} + $${f2(q4Opp / q4n)} = $${f2(KP.variable + q4Opp / q4n)}, above Larder Lane’s $${f2(KP.larderLane)}: no workable transfer price, so the cafés should buy outside in Q4.`,
  },
  {
    id: 'f12-rt-g4', type: 'mc', kind: 'conceptual',
    prompt: `Kwame’s $${f0(PU.investment)} packing upgrade would earn ${pc(PU.income / PU.investment, 0)}% a year. The roastery’s ROI is ${pc(incomeB / assets)}% and the hurdle is 12%. Which statement is right?`,
    options: [
      'Lantern wants it, and a manager judged on residual income proposes it, but one judged on ROI does not',
      'Nobody should want it, because its return is below the roastery’s current return on investment',
      'A manager judged on ROI proposes it, because any project with a positive return will raise the division’s ROI',
      'Both measures agree here, because the project’s return is above the 12% hurdle that the board has set for Lantern',
    ],
    answer: 0,
    feedback: {
      1: `Lantern’s test is the hurdle, not the roastery’s current ROI. ${pc(PU.income / PU.investment, 0)}% beats 12%, so the project adds value.`,
      2: `A project raises ROI only if its own return exceeds the current ROI. ${pc(PU.income / PU.investment, 0)}% is below ${pc(incomeB / assets)}%, so ROI falls to ${pc((incomeB + PU.income) / (assets + PU.investment))}%.`,
      3: 'RI agrees with Lantern; ROI does not, because it compares the project with the division’s average, not the hurdle.',
    },
    hints: [`Compare ${pc(PU.income / PU.investment, 0)}% with 12% (Lantern’s test) and with ${pc(incomeB / assets)}% (ROI’s test).`],
    solution: `${pc(PU.income / PU.investment, 0)}% > 12%, so Lantern and an RI-judged manager want it (RI rises by $${f0(PU.income - hurdle * PU.investment)}); 18% < ${pc(incomeB / assets)}%, so ROI falls and an ROI-judged manager turns it down.`,
  },
];

export const independent = [
  {
    id: 'f12-rt-i1', type: 'num', kind: 'numerical',
    prompt: 'A hotel group (fictional) has a laundry division working at full capacity. It washes linen for outside hotels at $3.00 a kg. Its variable cost is $1.20 a kg to wash, plus $0.20 a kg to deliver to outside customers, which it would not spend on the group’s own hotels. What is the lowest transfer price per kg the laundry should accept from the group’s own hotels?',
    answer: 2.8, check: () => 1.20 + (3.00 - 1.20 - 0.20), unit: '$', places: 2, tol: 0.005,
    wrong: [
      { value: 3, say: 'The outside price includes $0.20 of delivery the laundry saves on internal work; the contribution given up is $1.60, not $1.80.' },
      { value: 1.2, say: 'That would be the minimum with spare capacity. At full capacity add the contribution lost on outside work.' },
      { value: 1.4, say: 'Delivery is not incurred for internal hotels, so it is not part of the internal variable cost, and the lost outside contribution is missing.' },
    ],
    solution: 'Contribution lost per outside kg: $3.00 − $1.20 − $0.20 = $1.60. Minimum = $1.20 + $1.60 = $2.80, the outside price less the selling cost saved.',
  },
  {
    id: 'f12-rt-i2', type: 'num', kind: 'numerical',
    prompt: 'Two divisions of a company (fictional) face a 12% required return. North earns $450,000 on average assets of $3,000,000 (ROI 15%); South earns $120,000 on $500,000 (ROI 24%). By how much does North’s residual income exceed South’s?',
    answer: 30000, check: () => (450000 - 0.12 * 3000000) - (120000 - 0.12 * 500000), unit: '$', places: 0, tol: 1,
    wrong: [
      { value: 330000, say: 'That is the difference in income. Deduct each division’s capital charge first.' },
      { value: -30000, say: 'North’s RI ($90,000) is the larger; South’s is $60,000.' },
    ],
    solution: 'North: $450,000 − 12% × $3,000,000 = $90,000. South: $120,000 − 12% × $500,000 = $60,000. North’s RI is $30,000 higher although South’s ROI is higher: RI is an amount and favours large divisions.',
  },
  {
    id: 'f12-rt-i3', type: 'mc', kind: 'applied',
    prompt: `Suppose the roaster were full, Lantern charged the cafés standard full cost for Espresso Roast, $${f2(er5.total)} a kg ($${f2(er5.variable)} variable plus $${f2(er5.fixed)} fixed overhead), and Kwame were judged on the roastery’s profit. A wholesale kilogram earns $${f2(erCm)} after variable costs, delivery and commission; Kilnworth would charge the cafés $${f2(erMax)}. What would Kwame be most likely to do with the next kilogram?`,
    options: [
      'Sell it wholesale, although Lantern would gain more if it went to the cafés',
      'Send it to the cafés, because full cost recovers the roastery’s fixed overhead',
      'Treat the two alike, because a transfer price never changes Lantern’s profit',
      'Sell it wholesale, which is also best for Lantern because customers pay cash',
    ],
    answer: 0,
    feedback: {
      1: `The fixed overhead is the same whichever kilogram is roasted. What differs is contribution: $${f2(er5.fixed)} inside against $${f2(erCm)} wholesale.`,
      2: 'For a given kilogram the price only splits the gain, but Kwame sees only the roastery’s share, and that decides where the kilogram goes.',
      3: `Supplying the cafés saves Lantern $${f2(erMax)} − $${f2(er5.variable)} = $${f2(erMax - er5.variable)} of cash, more than wholesale’s $${f2(erCm)}.`,
    },
    solution: `Inside, the roastery earns $${f2(er5.total)} − $${f2(er5.variable)} = $${f2(er5.fixed)}; wholesale earns it $${f2(erCm)}, so Kwame sells wholesale. Lantern would gain $${f2(erMax - er5.variable)} by supplying the cafés. The full-cost price leads to a decision that costs Lantern $${f2(erMax - er5.variable - erCm)} a kg; at Kilnworth’s price Kwame would supply the cafés.`,
  },
  {
    id: 'f12-rt-i4', type: 'num', kind: 'numerical',
    prompt: 'A bakery chain’s wholesale division (fictional) has operating income of $80,000, a 25% tax rate, $400,000 of capital and a 10% weighted average cost of capital. Ignoring adjustments, what is its economic value added?',
    answer: 20000, check: () => 80000 * (1 - 0.25) - 0.10 * 400000, unit: '$', places: 0, tol: 1,
    wrong: [
      { value: 40000, say: 'EVA starts from profit after tax: NOPAT = $80,000 × 0.75 = $60,000.' },
      { value: 60000, say: 'That is NOPAT. Deduct the capital charge, 10% × $400,000.' },
    ],
    solution: 'NOPAT = $80,000 × (1 − 0.25) = $60,000; charge = 10% × $400,000 = $40,000; EVA = $20,000.',
  },
  {
    id: 'f12-rt-i5', type: 'multi', kind: 'conceptual',
    prompt: 'Which of these should appear in Kwame’s controllable cost report? Select all that apply.',
    options: [
      'Green coffee used per roasted kilogram, priced at the standard price',
      'Roasting and packing hours used for the year’s output',
      'Batches scorched and written off',
      'The price Greenhaven charges for green coffee',
      'Depreciation on the roaster',
      'Kilnworth’s list prices used for internal transfers',
    ],
    answer: [0, 1, 2],
    feedback: {
      3: 'The green price moves with the futures market; Kwame controls the quantity used, which is why it is priced at standard.',
      4: 'Ana and the board chose the roaster; its depreciation is not Kwame’s to influence this year.',
      5: 'Kilnworth sets its prices; they affect the roastery’s reported profit, not Kwame’s costs.',
    },
    solution: 'Quantities Kwame decides (green used, hours, scorched batches), at standard prices, are controllable; prices set by markets or suppliers, and the depreciation of an asset Ana chose, are not.',
  },
  {
    id: 'f12-rt-i6', type: 'mc', kind: 'conceptual',
    prompt: 'Under dual pricing the roastery is credited with Kilnworth’s prices and the cafés are charged the roastery’s variable cost. What follows?',
    options: [
      'Divisional profits add up to more than Lantern’s, so the difference must be removed centrally',
      'Lantern’s profit rises, because both divisions now report more profit than before',
      'The roastery must now set the cafés’ transfer price itself, since the market price no longer applies to it',
      'Neither division’s profit changes, because a transfer price never affects divisional results',
    ],
    answer: 0,
    feedback: {
      1: 'Lantern’s profit is unchanged; the extra divisional profit is counted twice and eliminated on consolidation.',
      2: 'Dual pricing fixes both prices in advance; there is nothing left to set.',
      3: 'Transfer prices move profit between divisions, which is the whole reason they matter.',
    },
    solution: 'Each division is credited with the more favourable price, so divisional profits add up to more than the company’s. The gap is eliminated centrally, and neither side feels pressure on the price.',
  },
];

export const check = [
  {
    id: 'f12-rt-k1', type: 'mc', kind: 'conceptual',
    prompt: `On the 2030 budget, moving the roastery’s internal transfers from standard full cost to Kilnworth’s prices raises its income from about $${f0(D.budget.roasteryIncomeAtFullCost)} to $${f0(incomeB)}. What happens to Lantern’s total profit?`,
    options: [
      'Nothing: the channels’ costs rise by exactly what the roastery gains, so they cancel',
      `It rises by about $${f0(incomeB - B.roasteryIncomeAtFullCost)}, the extra income the roastery now reports to the board`,
      'It falls, because the cafés and the shop now pay more for their coffee than before',
      'It rises only if the roastery also sells more coffee to its wholesale customers this year',
    ],
    answer: 0,
    feedback: {
      1: 'The roastery’s gain is the channels’ extra cost; inside one company they cancel.',
      2: 'The channels’ extra cost is the roastery’s extra revenue; the company total is unchanged.',
      3: 'Wholesale volume would change profit whatever the transfer price; the price itself does not.',
    },
    solution: 'A transfer price moves profit between divisions. Lantern gains the same from roasting in-house at either price.',
  },
  {
    id: 'f12-rt-k2', type: 'num', kind: 'numerical',
    prompt: `The roastery earns $${f0(incomeB)} on average assets of $${f0(assets)}. If it adds the $${f0(PU.investment)} packing upgrade, earning $${f0(PU.income)} a year, what is its new ROI (as a percentage to two decimals)?`,
    answer: r2((incomeB + PU.income) / (assets + PU.investment) * 100), check: () => (20926 + 3600) / (79000 + 20000) * 100, unit: '%', places: 2, tol: 0.02,
    wrong: [
      { value: 18, say: 'That is the upgrade’s own return. The roastery’s ROI blends it with the existing business.' },
      { value: r2((20926 + 3600) / 79000 * 100), say: `Add the upgrade’s $${f0(PU.investment)} to the assets as well as its income.` },
    ],
    solution: `($${f0(incomeB)} + $${f0(PU.income)}) ÷ ($${f0(assets)} + $${f0(PU.investment)}) = ${pc((incomeB + PU.income) / (assets + PU.investment))}%, down from ${pc(incomeB / assets)}%.`,
  },
  {
    id: 'f12-rt-k3', type: 'num', kind: 'numerical',
    prompt: `If the board raised the roastery’s hurdle from 12% to 15%, what would its residual income be on the 2030 budget ($${f0(incomeB)} of income, $${f0(assets)} of assets), to the dollar?`,
    answer: Math.round(incomeB - 0.15 * assets), check: () => 20926 - 0.15 * 79000, unit: '$', places: 0, tol: 1,
    wrong: [
      { value: Math.round(incomeB - 0.12 * assets), say: 'That uses the 12% hurdle. Charge 15% of the assets.' },
      { value: Math.round(incomeB * 0.85), say: 'The charge is a percentage of assets, not of income.' },
    ],
    solution: `$${f0(incomeB)} − 15% × $${f0(assets)} = $${f0(incomeB)} − $${f0(0.15 * assets)} = $${f0(incomeB - 0.15 * assets)}.`,
  },
  {
    id: 'f12-rt-k4', type: 'num', kind: 'numerical',
    prompt: `Suppose the roaster were full, so every kilogram of Espresso Roast roasted for the cafés displaced a kilogram sold wholesale at $${f2(erWs)} a kg, on which Lantern pays $${f2(WHOLESALE_TERMS.deliveryPerKg)} a kg delivery and ${pc(WHOLESALE_TERMS.commission, 0)}% commission. The standard variable cost is $${f2(er5.variable)} a kg. What is the roastery’s minimum transfer price per kg?`,
    answer: r2(er5.variable + erCm), check: () => 29 - 1.20 - 0.05 * 29, unit: '$', places: 2, tol: 0.01,
    wrong: [
      { value: r2(er5.variable), say: 'That is the minimum with spare capacity. Add the contribution lost on the displaced wholesale kilogram.' },
      { value: 29, say: 'The wholesale price is not all contribution given up: delivery and commission would not be spent on an internal transfer.' },
      { value: 35, say: 'That is Kilnworth’s price, the cafés’ maximum, not the roastery’s minimum.' },
    ],
    solution: `Lost contribution = $${f2(erWs)} − $${f2(er5.variable)} − $${f2(WHOLESALE_TERMS.deliveryPerKg)} − $${f2(WHOLESALE_TERMS.commission * erWs)} = $${f2(erCm)}. Minimum = $${f2(er5.variable)} + $${f2(erCm)} = $${f2(er5.variable + erCm)}, the net wholesale price. It is still below Kilnworth’s $${f2(erMax)}, so transferring remains worthwhile.`,
  },
  {
    id: 'f12-rt-k5', type: 'mc', kind: 'applied',
    prompt: `Millbrook’s segment margin for 2030 was −$${f0(-(162336 - 57420 - (3540 * 20.45 + 4800 + 5650 + 24000)))} in the year its road was closed for three months. Hollis suggests closing it. What is the best response?`,
    options: [
      'Compare what closing would save (traceable costs) with the contribution lost, using a normal year',
      'Close it, since a negative segment margin means it is losing money for Lantern every year',
      'Allocate Ana’s salary to the cafés first, so that the comparison between the two cafés is fair',
      'Keep it whatever the figures show, because common costs are never allocated to individual segments',
    ],
    answer: 0,
    feedback: {
      1: 'One year with a three-month road closure is not a guide to the future, and the decision turns on what closing would actually change.',
      2: 'Allocating a common cost makes both cafés look worse without changing what closing either would save.',
      3: 'Not allocating common costs is right, but it does not decide the question; the avoidable costs and lost contribution do.',
    },
    solution: 'The segment margin is the right starting point, but a keep-or-close decision compares the costs that would go with the contribution that would be lost, for a representative year, as the relevant-costs lesson did for Sumatra.',
  },
  {
    id: 'f12-rt-k6', type: 'mc', kind: 'applied',
    prompt: 'The board will report the roastery as an investment centre at Kilnworth transfer prices. On what should Kwame’s bonus be based?',
    options: [
      'A report of controllable costs at standard prices: green used per kg, hours and scorched batches',
      'The roastery’s ROI, since that is the measure the board will now use to judge the roastery as a whole',
      'Lantern’s total profit for the year, so that Kwame shares in the success of the whole business',
      'The roastery’s residual income, since unlike ROI it never leads a manager to turn down a good project',
    ],
    answer: 0,
    feedback: {
      1: 'Much of the roastery’s ROI depends on Kilnworth’s prices, wholesale demand and the green market, which Kwame cannot control.',
      2: 'Lantern’s profit depends on the cafés, the shop and catering too; it would tell Kwame little about Kwame’s own work.',
      3: 'RI is the better divisional measure, but it still depends on prices Kwame does not set.',
    },
    solution: 'Judge the division on ROI and RI, but the manager on what the manager controls. Kwame controls quantities and efficiency, so Kwame’s bonus rests on the controllable cost report.',
  },
];
