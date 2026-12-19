// measuring-private-returns.ex.js — F11 · Measuring private returns: widgets, practice and the knowledge check (answer
// keys live here). Figures from case.js (IRONBRIDGE's deals, DERIVED's net flows, MARKET_INDEX, SIMULATED) and
// core/alts.js; every num item's `check` recomputes its answer.
import { IRONBRIDGE, MARKET_INDEX, REPORTING_DATE, DERIVED as D } from './case.js?v=49';
import * as AL from '../../../core/alts.js?v=49';

const f2 = (x) => x.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const pc = (x, d = 1) => (x * 100).toFixed(d);
const r2 = (x) => Math.sign(x) * Math.round(Math.abs(x) * 100) / 100;
const pct = (x) => (Number.isFinite(x) ? `${pc(x, 2)}%` : '—');

/** The month-end date q quarters after (or before) a month-end ISO date. */
const addQ = (iso, q) => { const [y, m] = iso.split('-').map(Number); return new Date(Date.UTC(y, m + 3 * q, 0)).toISOString().slice(0, 10); };
const qLabel = (iso) => { const [y, m] = iso.split('-').map(Number); return `Q${Math.ceil(m / 3)} ${y}`; };

// ---------------------------------------------------------------- Ironbridge IV's gross deal flows, with Halden moved
const IB = IRONBRIDGE, HALDEN = IB.deals.find((d) => d.name === 'Halden Packaging');
const unrealised = IB.deals.filter((d) => !d.exit).reduce((s, d) => s + d.equity1, 0);
const grossAt = (shift, scale) => {
  const flows = [...IB.deals.map((d) => ({ date: d.entry, cf: -d.equity0 })),
    ...IB.deals.filter((d) => d.exit).map((d) => (d === HALDEN ? { date: addQ(d.exit, shift), cf: d.equity1 * scale } : { date: d.exit, cf: d.equity1 }))];
  const nav = { date: REPORTING_DATE, value: unrealised };
  const paid = IB.deals.reduce((s, d) => s + d.equity0, 0), out = flows.filter((f) => f.cf > 0).reduce((s, f) => s + f.cf, 0);
  return {
    irr: AL.xirr([...flows, { date: REPORTING_DATE, cf: unrealised }]),
    moic: (out + unrealised) / paid,
    ks: AL.ksPme({ flows, nav, index: MARKET_INDEX }).pme,
    da: AL.directAlpha({ flows, nav, index: MARKET_INDEX }).alpha,
    date: addQ(HALDEN.exit, shift), proceeds: HALDEN.equity1 * scale,
  };
};

// ---------------------------------------------------------------- the J-curves, quarter by quarter
const quarters = []; for (let d = '2018-09-30'; d <= REPORTING_DATE; d = addQ(d, 1)) quarters.push(d);
const cumulative = (flows) => { let c = 0; return quarters.map((q) => { c += flows.filter((f) => f.date === q).reduce((s, f) => s + f.cf, 0); return r2(c); }); };

export const widgets = {
  'mr-timing': {
    type: 'formula', title: 'When Halden was sold: IRR, multiple and PME',
    intro: `Ironbridge IV’s seven deals on their own (gross) cash flows: the price paid for each company, the proceeds of the four sold and the $${f2(unrealised)} million marks of the three still held. Halden Packaging, bought for $${f2(HALDEN.equity0)} million, was sold for $${f2(HALDEN.equity1)} million in June 2024. Move the sale earlier or later, or change its price, and see which measures move. The index is SIMULATED.`,
    inputs: [
      { id: 'shift', label: 'Move Halden’s sale (quarters; negative = earlier)', min: -8, max: 8, step: 1, value: 0, fmt: 'int' },
      { id: 'scale', label: 'Halden’s sale proceeds (% of the actual $1,187.5m)', min: 50, max: 200, step: 10, value: 100, fmt: 'pct' },
    ],
    compute: (v) => {
      const g = grossAt(v.shift, v.scale / 100);
      const shifts = []; for (let s = -8; s <= 8; s += 1) shifts.push(s);
      const runs = shifts.map((s) => grossAt(s, v.scale / 100));
      return {
        headline: { label: 'Gross IRR of the seven deals', value: pct(g.irr) },
        rows: [
          ['Halden sold', `${qLabel(g.date)} for $${f2(g.proceeds)} million`],
          ['Gross multiple (MOIC)', `${f2(g.moic)}×`],
          ['KS-PME against the index (SIMULATED)', f2(g.ks)],
          ['Direct alpha', pct(g.da)],
        ],
        note: v.shift === 0 && v.scale === 100 ? 'These are the deals’ actual flows. Move the sale: the multiple does not change, the IRR does, and the PME moves with the index level on the new date.'
          : v.shift !== 0 && v.scale === 100 ? `The multiple is unchanged at ${f2(g.moic)}×. The IRR is ${v.shift < 0 ? 'higher because the money came back sooner' : 'lower because the money came back later'}; the PME depends on where the index stood on the new date.`
            : 'The price changes the multiple, the IRR and the PME together; timing changes only the IRR and the PME.',
        chart: {
          kind: 'line', x: { label: 'Quarters Halden’s sale is moved', values: shifts },
          series: [
            { name: 'Gross IRR (%)', values: runs.map((r) => r2(r.irr * 100)) },
            { name: 'Direct alpha (%)', values: runs.map((r) => r2(r.da * 100)) },
          ],
          y: { label: '% a year', format: 'num' },
        },
      };
    },
  },
  'mr-jcurve': {
    type: 'chart', kind: 'line',
    title: 'Northfield’s cumulative net cash flow in its two oldest funds ($ millions)',
    x: { label: 'Quarter', values: quarters.map(qLabel) },
    series: [
      { name: 'Ironbridge Capital Partners IV', values: cumulative(D.ironbridge.lp.flows) },
      { name: 'Larkspur Ventures III', values: cumulative(D.larkspur.lp.flows) },
    ],
    y: { label: '$ millions (distributions less contributions, to date)', format: 'num' },
    note: 'Below zero, Northfield is still out of pocket. Both curves fall for years as capital is called and fees paid, then rise as companies are sold. They exclude the NAVs still in the funds. Fictional.',
  },
};

export const guided = [
  {
    id: 'f11-mr-g1', type: 'steps', kind: 'numerical',
    prompt: 'An LP (fictional) has paid $50 million into a fund, received $30 million in distributions, and its stake has a NAV of $45 million.',
    steps: [
      { id: 'f11-mr-g1a', type: 'num', kind: 'numerical', prompt: 'What is the DPI?', answer: 0.6, check: () => 30 / 50, unit: '×', places: 2, tol: 0.005, wrong: [{ value: 0.9, say: 'That is the RVPI: NAV ÷ paid-in. DPI uses the distributions.' }], hints: ['DPI = distributions ÷ paid-in.'] },
      { id: 'f11-mr-g1b', type: 'num', kind: 'numerical', prompt: 'What is the RVPI?', answer: 0.9, check: () => 45 / 50, unit: '×', places: 2, tol: 0.005, wrong: [{ value: 0.6, say: 'That is the DPI. RVPI = NAV ÷ paid-in.' }], hints: ['RVPI = NAV ÷ paid-in.'] },
      { id: 'f11-mr-g1c', type: 'num', kind: 'numerical', prompt: 'What is the TVPI?', answer: 1.5, check: () => (30 + 45) / 50, unit: '×', places: 2, tol: 0.005, wrong: [{ value: 0.5, say: 'That is the profit per dollar paid in. TVPI includes the capital: (30 + 45) ÷ 50.' }], hints: ['TVPI = DPI + RVPI.'] },
    ],
    solution: 'DPI = 30 ÷ 50 = 0.60×; RVPI = 45 ÷ 50 = 0.90×; TVPI = 1.50×. Three-fifths of the value is still a NAV, so most of the gain is not yet cash.',
  },
  {
    id: 'f11-mr-g2', type: 'num', kind: 'numerical',
    prompt: 'A fund (fictional) calls $100 million when a total-return index is at 100. It distributes $60 million when the index is at 120. Today the index is at 150 and the LP’s NAV is $90 million. What is the Kaplan–Schoar PME?',
    answer: 1.1, check: () => (60 * 150 / 120 + 90) / (100 * 150 / 100), unit: '', places: 2, tol: 0.005,
    wrong: [{ value: 1.5, say: 'That is the TVPI, (60 + 90) ÷ 100. The PME grows each flow by the index first.' }, { value: r2((60 + 90) / 150), say: 'Grow the distribution too: 60 × 150 ÷ 120 = 75.' }],
    hints: ['Grow each flow to today: multiply by 150 ÷ (the index on its date).', 'Contributions grow to 150; the distribution to 75.', 'PME = (75 + 90) ÷ 150.'],
    solution: 'Contribution grown: 100 × 150 ÷ 100 = 150. Distribution grown: 60 × 150 ÷ 120 = 75. KS-PME = (75 + 90) ÷ 150 = 1.10: the fund beat the index by 10% over its life, on its own timing.',
  },
  {
    id: 'f11-mr-g3', type: 'num', kind: 'numerical',
    prompt: 'A fund (fictional) buys a company for $100 million and sells it for $170 million four years later. Instead of calling capital at once, it borrows the $100 million on a subscription line at 5% a year and calls $105 million from its LPs a year later to repay it. What is the LPs’ IRR (% a year, two decimals)?',
    answer: r2(((170 / 105) ** (1 / 3) - 1) * 100), check: () => ((170 / 105) ** (1 / 3) - 1) * 100, unit: '%', places: 2, tol: 0.01,
    wrong: [{ value: r2((1.7 ** 0.25 - 1) * 100), say: 'That is the IRR without the line. The LPs pay in a year later, so their money is out for three years.' }, { value: r2(((170 / 100) ** (1 / 3) - 1) * 100), say: 'The LPs pay in $105 million, not $100 million: the interest is theirs.' }],
    hints: ['The LPs pay $105 million at year 1 and receive $170 million at year 4.', 'IRR = (170 ÷ 105)^(1/3) − 1.'],
    solution: `The LPs’ flows: −105 at year 1, +170 at year 4. IRR = (170 ÷ 105)^(1/3) − 1 = ${pc((170 / 105) ** (1 / 3) - 1, 2)}%, against ${pc(1.7 ** 0.25 - 1, 2)}% without the line, while the multiple falls from 1.70× to ${f2(170 / 105)}×.`,
  },
  {
    id: 'f11-mr-g4', type: 'mc', kind: 'applied',
    prompt: 'A 2019 buyout fund has a net IRR of 12.0% and a TVPI of 1.80×. Its peer group’s quartiles are: IRR 13.5% / 9.5% / 5.5% and TVPI 1.75× / 1.45× / 1.22× (top quartile boundary / median / bottom quartile boundary). How should it be described?',
    options: ['Second on IRR, top on TVPI', 'Top quartile on both measures', 'Second quartile on both', 'Third quartile on IRR, top on TVPI'],
    answer: 0,
    feedback: { 1: 'Its IRR, 12.0%, is below the 13.5% top-quartile boundary.', 2: 'Its TVPI, 1.80×, is above the 1.75× top-quartile boundary.', 3: 'Third quartile means between the median and the bottom boundary; 12.0% is above the 9.5% median.' },
    hints: ['Compare each measure with its own three boundaries.', 'Above the first boundary is top quartile; between it and the median is second.'],
    solution: 'IRR 12.0% lies between the median (9.5%) and the top boundary (13.5%): second quartile. TVPI 1.80× is above 1.75×: top quartile. A GP would market it as “top quartile”; the honest description names both.',
  },
];

export const independent = [
  {
    id: 'f11-mr-i1', type: 'num', kind: 'numerical',
    prompt: 'A fund doubles its LPs’ money (TVPI 2.0×) with a single call and a single distribution three years apart. What is its IRR (% a year, two decimals)?',
    answer: r2((2 ** (1 / 3) - 1) * 100), check: () => (2 ** (1 / 3) - 1) * 100, unit: '%', places: 2, tol: 0.01,
    wrong: [{ value: 33.33, say: 'That divides the 100% gain by three years. The IRR compounds: 2^(1/3) − 1.' }, { value: r2((2 ** 0.125 - 1) * 100), say: 'That is over eight years.' }],
    solution: `2^(1/3) − 1 = ${pc(2 ** (1 / 3) - 1, 2)}%. The same multiple over eight years is only ${pc(2 ** 0.125 - 1, 2)}% a year.`,
  },
  {
    id: 'f11-mr-i2', type: 'num', kind: 'numerical',
    prompt: 'An LP (fictional) pays $100 million into a fund when the index is at 100. Three years later its stake has a NAV of $150 million and the index is at 120; there have been no distributions. What is the fund’s direct alpha (% a year, two decimals)?',
    answer: r2(((150 / 120) ** (1 / 3) - 1) * 100), check: () => ((150 / (100 * 120 / 100)) ** (1 / 3) - 1) * 100, unit: '%', places: 2, tol: 0.01,
    wrong: [{ value: r2((1.5 ** (1 / 3) - 1) * 100), say: 'That is the fund’s IRR. Grow the contribution by the index first: 100 × 1.2 = 120.' }, { value: 25, say: 'That is the KS-PME minus 1, a total over three years. Direct alpha is an annual rate.' }],
    solution: `The contribution grown by the index: 100 × 120 ÷ 100 = 120. KS-PME = 150 ÷ 120 = 1.25. Direct alpha = 1.25^(1/3) − 1 = ${pc(1.25 ** (1 / 3) - 1, 2)}% a year; the fund’s own IRR is ${pc(1.5 ** (1 / 3) - 1, 2)}%.`,
  },
  {
    id: 'f11-mr-i3', type: 'num', kind: 'numerical',
    prompt: 'A fund (fictional) calls $100 million when the index is at 100 and distributes $180 million when the index is at 120. Today the index is at 150. Using the Long–Nickels method, what is the index position left today ($ millions)?',
    answer: -75, check: () => 100 * 150 / 100 - 180 * 150 / 120, unit: '$m', places: 0, tol: 0.5,
    wrong: [{ value: 75, say: 'Check the sign: the index position bought with $100 million is worth $150 million, but $225 million (180 grown to today) has been taken out of it.' }, { value: -30, say: 'Grow both flows to today before subtracting.' }],
    solution: 'Bought: 100 × 150 ÷ 100 = 150 today. Sold: 180 × 150 ÷ 120 = 225 today. Position: 150 − 225 = −$75 million, a short position: the fund paid out more than the index could have, and the Long–Nickels comparison breaks down. Use the KS-PME or direct alpha instead.',
  },
  {
    id: 'f11-mr-i4', type: 'num', kind: 'numerical',
    prompt: 'An investor (fictional) puts $100 into a fund. After a year it is worth $150 and the investor adds $100. In the second year the fund falls 20%, to $200. What is the investor’s money-weighted return (% a year)?',
    answer: 0, check: () => { const x = (-1 + Math.sqrt(1 + 8)) / 2; return (x - 1) * 100; }, unit: '%', places: 2, tol: 0.01,
    wrong: [{ value: r2((Math.sqrt(1.5 * 0.8) - 1) * 100), say: 'That is the time-weighted return, which ignores when the $100 was added.' }],
    solution: `Solve 100 + 100 ÷ (1 + r) = 200 ÷ (1 + r)²: with x = 1 + r, x² + x − 2 = 0, so x = 1 and r = 0%. The time-weighted return is (1.5 × 0.8)^(1/2) − 1 = ${pc(Math.sqrt(1.2) - 1, 2)}%: the fund did well, but the investor added money just before the fall.`,
  },
  {
    id: 'f11-mr-i5', type: 'classify', kind: 'conceptual',
    prompt: 'Which measures are a multiple of money, and which an annual rate?',
    items: ['DPI', 'Net IRR', 'TVPI', 'Direct alpha', 'KS-PME', 'RVPI'],
    categories: ['A multiple of money', 'An annual rate'],
    answer: [0, 1, 0, 1, 0, 0],
    solution: 'DPI, RVPI, TVPI and the KS-PME are ratios of money and say nothing about how long it took. The IRR and direct alpha are annual rates: the first in absolute terms, the second relative to the index.',
  },
];

export const check = [
  {
    id: 'f11-mr-k1', type: 'num', kind: 'numerical',
    prompt: `Northfield has paid $${f2(D.larkspur.multiples.paidIn)} million into Larkspur Ventures III and received $${f2(D.larkspur.multiples.distributed)} million. What is its DPI (two decimals)?`,
    answer: r2(D.larkspur.multiples.dpi), check: () => D.larkspur.lp.flows.filter((f) => f.cf > 0).reduce((s, f) => s + f.cf, 0) / -D.larkspur.lp.flows.filter((f) => f.cf < 0).reduce((s, f) => s + f.cf, 0), unit: '×', places: 2, tol: 0.005,
    wrong: [{ value: r2(D.larkspur.multiples.tvpi), say: 'That is the TVPI, which adds the NAV. DPI counts cash only.' }, { value: r2(1 / D.larkspur.multiples.dpi), say: 'Divide distributions by paid-in, not the other way round.' }],
    solution: `${f2(D.larkspur.multiples.distributed)} ÷ ${f2(D.larkspur.multiples.paidIn)} = ${f2(D.larkspur.multiples.dpi)}×: Northfield has its money back in cash, and more.`,
  },
  {
    id: 'f11-mr-k2', type: 'mc', kind: 'conceptual',
    prompt: `A trustee says: “Larkspur III’s net IRR is ${pc(D.larkspur.irr)}%, so it beat the stock market by ${pc(D.larkspur.irr)}% a year.” What is wrong?`,
    options: ['The IRR is an absolute return; the outperformance is direct alpha, about 8% a year', 'Nothing, because the IRR is measured net of fees and carry, after all costs', 'The IRR should be compared with the fund’s TVPI and DPI before any conclusion is drawn', 'Venture IRRs cannot be compared with anything, because each fund is unique'],
    answer: 0,
    feedback: { 1: 'Net of fees, yes, but still not relative to the market: the market rose too.', 2: 'TVPI and IRR are both absolute measures; neither says anything about the market.', 3: 'They can: a PME puts the index on the fund’s own timing.' },
    solution: `The IRR is what Northfield earned, not what it earned over the market. Larkspur’s direct alpha against the index (SIMULATED) is ${pc(D.larkspur.pme.directAlpha, 2)}% a year and its KS-PME ${f2(D.larkspur.pme.ks)}.`,
  },
  {
    id: 'f11-mr-k3', type: 'mc', kind: 'conceptual',
    prompt: 'Why does an LP’s cumulative net cash flow in a new private fund trace a J-curve?',
    options: ['Calls come years before sales, and failures show up before winners', 'The GP takes its carried interest out of the first few years’ distributions', 'Distributions are paid out first and the capital is called from LPs only later', 'The NAV is marked down by auditors for the first five years of the fund’s life'],
    answer: 0,
    feedback: { 1: 'Carry comes only after the LPs have their capital and preferred return back, late in a fund’s life.', 2: 'It is the other way round: calls come first.', 3: 'The J-curve in cash flows does not depend on the NAV at all.' },
    solution: 'Calls for investments and fees come first, and good companies take years to sell, while failures show up early. So the curve falls for several years before rising.',
  },
  {
    id: 'f11-mr-k4', type: 'num', kind: 'numerical',
    prompt: 'A fund (fictional) calls $100 million when the index is at 200 and returns $130 million, its only distribution, when the index is at 240; nothing is left. What is its KS-PME (two decimals)?',
    answer: r2(130 / (100 * 240 / 200)), check: () => (130 * 240 / 240) / (100 * 240 / 200), unit: '', places: 2, tol: 0.005,
    wrong: [{ value: 1.3, say: 'That is the TVPI. The index rose 20% over the same period.' }, { value: r2(130 * 1.2 / 100), say: 'Grow the contribution to the distribution date, not the distribution.' }],
    solution: 'Grow both flows to the distribution date: the contribution becomes 100 × 240 ÷ 200 = 120. KS-PME = 130 ÷ 120 = 1.08: the fund beat the index, but by much less than its 1.30× multiple suggests.',
  },
  {
    id: 'f11-mr-k5', type: 'mc', kind: 'applied',
    prompt: 'The committee wants one number to show whether Ironbridge IV did better than an index fund would have with the same money on the same dates. Which should the analyst give?',
    options: ['The net IRR against the index’s annual return over 2019–2029', 'The fund’s quartile in its vintage year', `The KS-PME (${f2(D.ironbridge.pme.ks)}), with direct alpha as the annual rate`, 'The TVPI against the index’s total return over ten years'],
    answer: 2,
    feedback: { 0: 'The index’s return is time-weighted over the whole period; the fund’s IRR is weighted by its own flows. They are not comparable.', 1: 'Quartiles compare the fund with other private funds, not with an index.', 3: 'A TVPI ignores when money went in and came out; an index return assumes it was all in for ten years.' },
    solution: `The KS-PME invests each of Northfield’s flows in the index on its own date. At ${f2(D.ironbridge.pme.ks)}, Ironbridge returned ${f2(D.ironbridge.pme.ks)} times what the index would have; direct alpha, ${pc(D.ironbridge.pme.directAlpha, 2)}% a year, puts that as an annual rate.`,
  },
  {
    id: 'f11-mr-k6', type: 'mc', kind: 'conceptual',
    prompt: 'Why can the Long–Nickels method fail for a successful fund?',
    options: ['It cannot handle a fund that makes more than one distribution', 'Its index position can go negative, a short position', 'It ignores the fund’s NAV at the reporting date', 'It needs the fund’s gross cash flows rather than its net ones'],
    answer: 1,
    feedback: { 0: 'It handles any number of flows: each is a purchase or sale of the index.', 2: 'The fund’s NAV is the last flow of the fund’s own IRR; the method compares it with the index position.', 3: 'It works on any set of flows, usually net.' },
    solution: `Each distribution sells the index. If the fund pays out more than the index position is worth, the position goes short and its IRR is meaningless. Ironbridge IV’s position is −$${f2(-D.ironbridge.pme.lnNav)} million.`,
  },
];
