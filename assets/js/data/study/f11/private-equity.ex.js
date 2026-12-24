// private-equity.ex.js — F11 · Private equity: widgets, practice and the knowledge check (answer keys live here).
// Figures from case.js (IRONBRIDGE, DERIVED.ironbridge) and core/alts.js; every num item's `check` recomputes its answer.
// Other settings (a four-deal fund, a dental roll-up, a co-investment) are fictional and defined in the prompts.
import { IRONBRIDGE, DERIVED as D } from './case.js?v=51';
import * as AL from '../../../core/alts.js?v=51';

const f1 = (x) => x.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const f2 = (x) => x.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const pc = (x, d = 1) => (x * 100).toFixed(d);
const r1 = (x) => Math.round(x * 10) / 10;
const r2 = (x) => Math.round(x * 100) / 100;

const IB = IRONBRIDGE, I = D.ironbridge, nav = I.multiples.nav;
const short = (n) => n.split(' ')[0];

export const widgets = {
  'pe-marks': {
    type: 'formula', title: 'Ironbridge IV: how much rests on the marks',
    intro: `Ironbridge Capital Partners IV (fictional) has sold four companies and marks three it still holds: Brackwater Foods, Pellow Dental Group and Ostler Industrial. Change their EBITDA and EV/EBITDA multiples from the 30 June 2029 marks; the four sold deals do not change. A company whose debt exceeds its value is worth nothing to the fund.`,
    inputs: [
      { id: 'dE', label: 'EBITDA of the held companies against the marks', min: -30, max: 20, step: 5, value: 0, fmt: 'pct' },
      { id: 'dM', label: 'Change in their EV/EBITDA multiples (turns)', min: -3, max: 2, step: 0.5, value: 0, fmt: 'num' },
    ],
    compute: (v) => {
      const deals = IB.deals.map((d) => (d.exit ? { ...d } : { ...d, ebitda1: d.ebitda1 * (1 + v.dE / 100), multiple1: d.multiple1 + v.dM }));
      const value = (d) => Math.max(0, d.ebitda1 * d.multiple1 - d.netDebt1);
      const st = AL.dealStats(deals.map((d) => ({ name: d.name, invested: d.equity0, value: value(d) })));
      const br = AL.valueBridge(deals);
      const held = deals.filter((d) => !d.exit), heldValue = held.reduce((s, d) => s + value(d), 0);
      const total = deals.reduce((s, d) => s + value(d), 0), cost = deals.reduce((s, d) => s + d.equity0, 0);
      const wiped = held.filter((d) => d.ebitda1 * d.multiple1 - d.netDebt1 < 0).map((d) => d.name);
      return {
        headline: { label: 'Pooled gross multiple of the seven deals', value: `${f2(st.pooled)}×` },
        rows: [
          ['Held companies: value against $745.0m cost', `$${f1(heldValue)}m (${f2(heldValue / 745)}×)`],
          ['Fund: value against cost', `$${f1(total)}m on $${f1(cost)}m`],
          ['Loss ratio (capital in deals below cost)', `${pc(st.lossRatio)}%`],
          ['Deals below cost', `${Math.round(st.lossCount * deals.length)} of ${deals.length}`],
          ['Bridge: EBITDA growth / multiple / debt paydown', `$${f1(br.total.ebitdaGrowth)}m / $${f1(br.total.multiple)}m / $${f1(br.total.deleveraging)}m`],
        ],
        note: wiped.length ? `At these settings ${wiped.join(' and ')} would be worth nothing: its debt exceeds its value, and the fund loses all the equity it put in (the bridge, which does not floor values, then overstates the loss).`
          : st.pooled >= I.dealStats.pooled ? 'At or above the marks the fund more than doubles its money gross; the held deals add little either way because they are only a quarter of the value.'
            : `Each turn off the held companies’ multiples costs the fund about $${f1(held.reduce((s, d) => s + d.ebitda1, 0))} million of value: their combined EBITDA.`,
        chart: { kind: 'bar', x: { label: 'Deal', values: deals.map((d) => short(d.name)) },
          series: [{ name: 'Multiple of cost', values: deals.map((d) => r2(value(d) / d.equity0)) }],
          y: { label: 'Value ÷ cost (×)', format: 'num' } },
      };
    },
  },
  'pe-secondary': {
    type: 'formula', title: 'Selling a fund stake on the secondary market',
    intro: `Northfield’s Ironbridge IV stake has a NAV of $${f2(nav)} million (fictional). A buyer bids a percentage of NAV, then collects whatever the three remaining companies fetch when they are sold. The buyer’s return is the return Northfield gives up by selling.`,
    inputs: [
      { id: 'bid', label: 'Bid as a share of NAV', min: 70, max: 100, step: 1, value: IB.secondaryBid * 100, fmt: 'pct' },
      { id: 'n', label: 'Years until the companies are sold', min: 1, max: 5, step: 0.5, value: 2, fmt: 'num' },
      { id: 'q', label: 'What they fetch, as a share of NAV', min: 60, max: 140, step: 5, value: 100, fmt: 'pct' },
    ],
    compute: (v) => {
      const price = (v.bid / 100) * nav, out = (v.q / 100) * nav;
      const irr = (n) => (out / price) ** (1 / n) - 1;
      const years = [1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5];
      return {
        headline: { label: 'Buyer’s return a year', value: `${pc(irr(v.n))}%` },
        rows: [
          ['Price paid', `$${f2(price)}m`],
          ['Discount to NAV', `$${f2(nav - price)}m`],
          ['Proceeds when the companies are sold', `$${f2(out)}m`],
          ['Buyer’s gain (multiple)', `$${f2(out - price)}m (${f2(out / price)}×)`],
        ],
        note: irr(v.n) < 0 ? 'The buyer loses money: the companies fetch less than it paid. A seller who believed this would happily take the bid.'
          : irr(v.n) > 0.15 ? 'A return this high for a few years’ wait on known companies means the bid is cheap, or the marks are prudent: Northfield should hold or ask for more.'
            : 'A modest return for the buyer: selling costs Northfield little if it needs the cash or wants to cut its buyout weight.',
        chart: { kind: 'line', x: { label: 'Years until sold', values: years },
          series: [{ name: 'Buyer’s return (%)', values: years.map((n) => r1(irr(n) * 100)) }],
          y: { label: '% a year', format: 'num' } },
      };
    },
  },
};

export const guided = [
  {
    id: 'f11-pe-g1', type: 'num', kind: 'numerical',
    prompt: 'A small buyout fund (fictional) made four deals. Equity invested and value now, in $ millions: A 100 → 260; B 50 → 0; C 200 → 380; D 150 → 120. What is the fund’s pooled gross multiple (×, 2 decimals)?',
    answer: 1.52, check: () => (260 + 0 + 380 + 120) / (100 + 50 + 200 + 150), unit: '×', places: 2, tol: 0.005,
    wrong: [{ value: 1.33, say: 'That is the average of the four multiples (2.6, 0, 1.9 and 0.8). Pool instead: total value ÷ total cost.' }, { value: 0.52, say: 'That is the gain ÷ cost. The multiple is value ÷ cost, including the capital returned.' }],
    hints: ['Add the values and add the costs.', '760 ÷ 500.'],
    solution: 'Total value 260 + 0 + 380 + 120 = $760m; total cost 100 + 50 + 200 + 150 = $500m. Pooled multiple = 760 ÷ 500 = 1.52×. (The average of the four deal multiples, 1.33×, is lower because the large deal C did better than the small deal B.)',
  },
  {
    id: 'f11-pe-g2', type: 'num', kind: 'numerical',
    prompt: 'Same fund: A 100 → 260; B 50 → 0; C 200 → 380; D 150 → 120 ($ millions). What is its loss ratio (%)?',
    answer: 40, check: () => (50 + 150) / (100 + 50 + 200 + 150) * 100, unit: '%', places: 1, tol: 0.05,
    wrong: [{ value: 50, say: 'That counts deals (two of four). The loss ratio counts capital: the cost of the losing deals ÷ total cost.' }, { value: 16, say: 'That is the amount lost (50 + 30) as a share of cost. The loss ratio is the cost of the deals that lost money, all of it.' }],
    hints: ['Which deals are worth less than they cost?', 'B and D cost 50 + 150.'],
    solution: 'B (0 against 50) and D (120 against 150) are below cost. Their cost, $200m, is 40% of the $500m invested.',
  },
  {
    id: 'f11-pe-g3', type: 'steps', kind: 'numerical',
    prompt: 'A sponsor bought a dental-practice group (fictional) at 10 times EBITDA of $20 million with net debt of $120 million. Four years later EBITDA is $45 million, $15 million of it from practices bought with borrowed money; the multiple is 11 and net debt $250 million. Attribute the gain in the equity, $ millions.',
    steps: [
      { id: 'f11-pe-g3a', type: 'num', kind: 'numerical', prompt: 'Equity in and equity now ($ millions, entered as now − in)?', answer: 165, check: () => (45 * 11 - 250) - (20 * 10 - 120), unit: '$m', places: 0, tol: 0.5, hints: ['Equity = EBITDA × multiple − net debt, at each date.'] },
      { id: 'f11-pe-g3b', type: 'num', kind: 'numerical', prompt: 'How much is attributed to EBITDA growth?', answer: 250, check: () => (45 - 20) * 10, unit: '$m', places: 0, tol: 0.5, wrong: [{ value: 275, say: 'EBITDA growth is valued at the entry multiple, 10, not the exit multiple.' }, { value: 100, say: 'That counts only the organic $10m of growth. The attribution counts all $25m, which is exactly its blind spot.' }], hints: ['(EBITDA now − EBITDA at entry) × entry multiple.'] },
      { id: 'f11-pe-g3c', type: 'num', kind: 'numerical', prompt: 'How much to the change in multiple?', answer: 45, check: () => (11 - 10) * 45, unit: '$m', places: 0, tol: 0.5, wrong: [{ value: 20, say: 'Apply the change in multiple to today’s EBITDA, $45m.' }], hints: ['(11 − 10) × EBITDA now.'] },
      { id: 'f11-pe-g3d', type: 'num', kind: 'numerical', prompt: 'How much to debt paydown (negative if net debt rose)?', answer: -130, check: () => 120 - 250, unit: '$m', places: 0, tol: 0.5, wrong: [{ value: 130, say: 'Net debt rose, so this part is negative: the equity owes more than at entry.' }], hints: ['Net debt at entry − net debt now.'] },
    ],
    solution: 'Equity in 20 × 10 − 120 = $80m; now 45 × 11 − 250 = $245m; gain $165m. EBITDA growth (45 − 20) × 10 = $250m; multiple (11 − 10) × 45 = $45m; debt paydown 120 − 250 = −$130m. 250 + 45 − 130 = 165. The $250m of “growth” includes $150m (15 × 10) of EBITDA bought with debt, which is why the debt line is so negative.',
  },
  {
    id: 'f11-pe-g4', type: 'steps', kind: 'numerical',
    prompt: 'Northfield can put $10 million into a buyout either through the fund or as a co-investment alongside it (fictional). The deal returns 2.5 times its cost in five years. Through the fund, Northfield also pays a 2% management fee a year on the $10 million, and the sponsor takes 20% of the profit (proceeds less everything Northfield paid in) as carry. The co-investment pays no fee or carry.',
    steps: [
      { id: 'f11-pe-g4a', type: 'num', kind: 'numerical', prompt: 'Total management fees over the five years ($ millions)?', answer: 1, check: () => 0.02 * 10 * 5, unit: '$m', places: 2, tol: 0.005, hints: ['2% × $10m × 5 years.'] },
      { id: 'f11-pe-g4b', type: 'num', kind: 'numerical', prompt: 'Carried interest ($ millions)?', answer: 2.8, check: () => 0.2 * (2.5 * 10 - 10 - 0.02 * 10 * 5), unit: '$m', places: 2, tol: 0.005, wrong: [{ value: 3, say: 'Profit is net of everything paid in, fees included: 25 − 11 = 14, and 20% of 14 is 2.8.' }], hints: ['Proceeds $25m; paid in $10m + $1m of fees.'] },
      { id: 'f11-pe-g4c', type: 'num', kind: 'numerical', prompt: 'Northfield’s net multiple through the fund (×, 2 decimals)?', answer: 2.02, check: () => (25 - 0.2 * (25 - 11)) / 11, unit: '×', places: 2, tol: 0.005, wrong: [{ value: 2.22, say: 'Divide by everything Northfield paid in, $11m, not just the $10m invested.' }], hints: ['(25 − carry) ÷ 11.'] },
    ],
    solution: 'Fees 0.02 × 10 × 5 = $1m. Profit 25 − 11 = $14m; carry 20% × 14 = $2.8m. Net to Northfield 25 − 2.8 = $22.2m on $11m paid in: 2.02×, against 2.50× as a co-investment. (A real waterfall with a preferred return and catch-up gives the same carry here, because the deal is far above the hurdle.)',
  },
];

export const independent = [
  {
    id: 'f11-pe-i1', type: 'num', kind: 'numerical',
    prompt: `Ironbridge IV invested $1,865.0 million in seven deals; Fenwick Retail ($160 million) and Brackwater Foods ($275 million) are below cost. Suppose Ostler Industrial ($240 million invested) were marked down to $200 million. What would the fund’s loss ratio be (%, 1 decimal)?`,
    answer: 36.2, check: () => (160 + 275 + 240) / 1865 * 100, unit: '%', places: 1, tol: 0.05,
    wrong: [{ value: 23.3, say: 'That is today’s loss ratio. Ostler would now be below cost too, so its whole $240m counts.' }, { value: 42.9, say: 'That is three deals of seven. The loss ratio weights by capital.' }, { value: 2.1, say: 'That counts only the $40m markdown. The loss ratio includes the whole cost of every deal below cost.' }],
    solution: 'Deals below cost would cost 160 + 275 + 240 = $675m; 675 ÷ 1,865 = 36.2%.',
  },
  {
    id: 'f11-pe-i2', type: 'mc', kind: 'conceptual',
    prompt: `Ironbridge IV’s pooled gross multiple is ${f2(I.dealStats.pooled)}×, but the simple average of its seven deal multiples is ${f2(I.dealStats.moics.reduce((s, x) => s + x, 0) / 7)}×. Why is the pooled figure higher?`,
    options: ['Its biggest deals had the highest multiples', 'The average leaves out the three unsold deals', 'Fees are deducted from the average but not the pool', 'Pooling ignores the deals that lost money'],
    answer: 0,
    feedback: { 1: 'Both figures use all seven deals, sold ones at their proceeds and held ones at their marks.', 2: 'Both are gross: neither deducts fees.', 3: 'Pooling includes Fenwick and Brackwater at their (low) values; they pull it down.' },
    solution: 'Pooling weights each deal by its cost. Halden ($380m) and Corvane ($340m), the two best deals, were among the largest, so they count for more in the pooled multiple than in an equal-weighted average.',
  },
  {
    id: 'f11-pe-i3', type: 'classify', kind: 'conceptual',
    prompt: 'Classify each transaction (all fictional).',
    items: ['Northfield sells its Ironbridge IV interest to a secondary fund at 90% of NAV', 'Ironbridge moves Pellow Dental into a new vehicle it manages; Fund IV’s investors may sell or roll over', 'Northfield invests $5 million directly in Ostler Industrial alongside the fund, with no carry', 'Northfield commits $50 million to Ironbridge’s next fund', 'A pension fund buys another investor’s stake in Larkspur Ventures III'],
    categories: ['Primary commitment', 'LP-led secondary', 'GP-led secondary', 'Co-investment'],
    answer: [1, 2, 3, 0, 1],
    feedback: { 0: 'A limited partner selling its fund interest is an LP-led secondary sale.', 1: 'The manager moving a company into a vehicle it also manages is a GP-led secondary: a continuation fund.', 2: 'A direct stake in one deal, alongside the fund, is a co-investment.', 3: 'Committing to a new fund is a primary commitment.', 4: 'One limited partner selling to another is an LP-led secondary, whoever the fund is.' },
    solution: 'Selling a fund interest (items 1 and 5) is an LP-led secondary; the manager-run sale into a new vehicle is a GP-led secondary (continuation fund); the direct stake is a co-investment; a new commitment is a primary.',
  },
  {
    id: 'f11-pe-i4', type: 'num', kind: 'numerical',
    prompt: 'A secondary buyer pays 85% of NAV for a buyout fund interest. It expects the remaining companies to be sold in three years for 110% of today’s NAV. What annual return does it expect (%, 2 decimals)?',
    answer: 8.97, check: () => ((1.10 / 0.85) ** (1 / 3) - 1) * 100, unit: '%', places: 2, tol: 0.01,
    wrong: [{ value: 9.80, say: 'That spreads the 29.4% gain evenly over three years. Compound: (1.10 ÷ 0.85)^(1/3) − 1.' }, { value: 5.57, say: 'That assumes the companies fetch exactly NAV. The buyer expects 110% of it.' }],
    solution: 'Multiple = 1.10 ÷ 0.85 = 1.2941. Annual return = 1.2941^(1/3) − 1 = 8.97%.',
  },
  {
    id: 'f11-pe-i5', type: 'mc', kind: 'applied',
    prompt: 'Ironbridge proposes moving Pellow Dental from Fund IV into a continuation fund it would also manage, priced by a secondary investor it has chosen. Which request by Northfield on the advisory committee follows ILPA’s 2023 guidance?',
    options: ['Rolling investors must be offered their present terms', 'Every investor must roll over into the new vehicle, so the fund is not split', 'Ironbridge may set the price itself if the committee is told afterwards', 'Investors who sell should pay the new vehicle’s first-year fee'],
    answer: 0,
    feedback: { 1: 'ILPA’s guidance gives investors the choice to sell or roll; forcing either is the opposite.', 2: 'The manager’s conflict is the point: the price should come from a process the committee can rely on, and conflicts go to the committee before the deal.', 3: 'Selling investors are leaving; charging them the new vehicle’s fees has no basis.' },
    solution: 'ILPA asks that a true status-quo option, with no change to management fees, carry or terms, always be offered to investors who roll, that rolling investors be no worse off than with no transaction, and that the manager take its conflicts to the advisory committee.',
  },
];

export const check = [
  {
    id: 'f11-pe-k1', type: 'mc', kind: 'conceptual',
    prompt: 'What does a buyout fund’s loss ratio measure?',
    options: ['The share of deals that lost money', 'The capital lost as a share of the fund’s size', 'The share of capital in deals worth less than cost', 'The share of the fund’s gain wiped out by its worst deal'],
    answer: 2,
    feedback: { 0: 'That is the share of deals, which counts a small loser like a large one. The loss ratio weights by capital invested.', 1: 'It counts the whole cost of each losing deal, not only the amount lost, and divides by capital invested, not fund size.', 3: 'That is a measure of concentration, not the loss ratio.' },
    solution: 'The loss ratio is the cost of the deals now worth less than they cost, divided by total invested capital: (160 + 275) ÷ 1,865 = 23.3% for Ironbridge IV.',
  },
  {
    id: 'f11-pe-k2', type: 'num', kind: 'numerical',
    prompt: 'Corvane Software was bought at 15.0 times EBITDA of $40 million and sold at 17.0 times EBITDA of $78 million (fictional). How much of its gain does the value bridge attribute to the change in multiple ($ millions)?',
    answer: 156, check: () => (17 - 15) * 78, unit: '$m', places: 0, tol: 0.5,
    wrong: [{ value: 80, say: 'The change in multiple is applied to the EBITDA at the exit, $78m, not at entry.' }, { value: 570, say: 'That is the EBITDA growth: (78 − 40) × 15.' }],
    solution: 'Multiple change × exit EBITDA = (17 − 15) × $78m = $156m. EBITDA growth (78 − 40) × 15 = $570m and debt paydown $80m make up the rest of the $806m gain.',
  },
  {
    id: 'f11-pe-k3', type: 'num', kind: 'numerical',
    prompt: 'An endowment’s stake in a buyout fund has a NAV of $25 million. A buyer bids 88% of NAV. If the remaining companies are sold for exactly NAV in two and a half years, what annual return does the buyer earn (%, 2 decimals)?',
    answer: 5.25, check: () => ((25 / (0.88 * 25)) ** (1 / 2.5) - 1) * 100, unit: '%', places: 2, tol: 0.01,
    wrong: [{ value: 5.45, say: 'That spreads the 13.6% gain evenly over 2.5 years. Compound: (1 ÷ 0.88)^(1/2.5) − 1.' }, { value: 4.8, say: 'That divides the 12% discount by 2.5. The buyer’s gain is 25 ÷ 22 − 1 = 13.6%, compounded over 2.5 years.' }],
    solution: 'Price 0.88 × 25 = $22m. Multiple 25 ÷ 22 = 1.1364. Annual return 1.1364^(0.4) − 1 = 5.25%.',
  },
  {
    id: 'f11-pe-k4', type: 'mc', kind: 'applied',
    prompt: 'A buyout manager raising a new fund (fictional) shows a 2.6× gross multiple on its last fund, bought and sold during years of rising market multiples. Its value bridge attributes 60% of the gain to multiple expansion. What should Northfield conclude?',
    options: ['The manager’s companies grew their earnings faster than Ironbridge IV’s', 'Most of the gain came from the market, which may not repeat', 'The fund will beat Ironbridge IV net of fees', 'A high gross multiple proves the manager’s skill'],
    answer: 1,
    feedback: { 0: 'The bridge says the opposite: only part of the gain came from EBITDA growth, against 74% at Ironbridge IV.', 2: 'Gross multiples say nothing about net returns until fees and carry are deducted, and the past bridge says little about the next fund.', 3: 'A multiple earned mostly from rising market valuations shows timing or luck at least as much as skill.' },
    solution: 'Sixty per cent of the gain came from selling at higher multiples than the companies were bought at, during a period when all multiples rose. That is the part of a buyout’s return that depends most on the market. Northfield should ask how the companies’ EBITDA grew, organically and through acquisitions, and test the manager’s next deals at flat multiples.',
  },
  {
    id: 'f11-pe-k5', type: 'mc', kind: 'conceptual',
    prompt: 'Which statement does Harris, Jenkinson and Kaplan’s study of US buyout funds support?',
    options: ['Every buyout fund has beaten the S&P 500 after fees', 'Buyout funds beat public markets only because of leverage', 'Average buyout funds beat the S&P 500 by over 3% a year', 'Buyout funds’ IRRs are the best guide to relative performance'],
    answer: 2,
    feedback: { 0: 'The finding is about averages; many individual funds did worse than the index.', 1: 'The study measures performance against public markets; it does not attribute it to leverage.', 3: 'They found that multiples, not IRRs, explained relative performance better.' },
    solution: 'Using Burgiss cash-flow data on nearly 1,400 US funds, they found that average US buyout funds outperformed the S&P 500 by 20% to 27% over a fund’s life, or more than 3% a year.',
  },
  {
    id: 'f11-pe-k6', type: 'num', kind: 'applied',
    prompt: `Northfield’s stake in Ironbridge IV has a NAV of $${f2(nav)} million. If it accepts a bid of 90% of NAV, how much below NAV does it sell ($ millions, 2 decimals)?`,
    answer: r2(0.1 * nav), check: () => nav - 0.9 * nav, unit: '$m', places: 2, tol: 0.01,
    wrong: [{ value: r2(0.9 * nav), say: 'That is the price. The question asks for the discount: NAV − price.' }],
    solution: `Price 0.90 × $${f2(nav)}m = $${f2(0.9 * nav)}m; the discount is $${f2(0.1 * nav)}m, 10% of NAV.`,
  },
];
