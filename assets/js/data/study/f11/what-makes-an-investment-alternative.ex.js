// what-makes-an-investment-alternative.ex.js — F11 · What makes an investment alternative: widgets, practice and the
// knowledge check (answer keys live here). Figures from case.js (NORTHFIELD, MARKET, IRONBRIDGE, DERIVED); every num
// item's `check` recomputes its answer.
import { NORTHFIELD, MARKET, IRONBRIDGE, DERIVED as D } from './case.js?v=49';

const f0 = (x) => x.toLocaleString('en-US', { maximumFractionDigits: 0 });
const f1 = (x) => x.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const f2 = (x) => x.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const pc = (x, d = 1) => (x * 100).toFixed(d);
const r1 = (x) => Math.round(x * 10) / 10;
const r2 = (x) => Math.round(x * 100) / 100;

const NF = NORTHFIELD, T = NF.total, cls = Object.fromEntries(NF.classes.map((c) => [c.id, c]));
const rm0 = MARKET.rf + MARKET.mrp;
const insensitive = cls.bonds.actual + cls.cash.actual + cls.hedgeFunds.actual;
const liquid = (cls.publicEquity.actual + cls.bonds.actual + cls.cash.actual) * T;
const unfunded = NF.classes.reduce((s, c) => s + (c.unfunded ?? 0), 0);

/** The private investment's annualised return if sold after H years at discount d. */
const sold = (rp, d, H) => (1 + rp) * (1 - d) ** (1 / H) - 1;

export const widgets = {
  'wa-lockup': {
    type: 'formula', title: 'Does locking money up pay?',
    intro: `A private investment is expected to beat listed shares by a premium, but if it must be sold early it fetches less than its value. Starts at F10’s expected market return (${pc(rm0, 2)}%), a 3-point premium and the ${pc(1 - IRONBRIDGE.secondaryBid, 0)}% discount a buyer wants for Northfield’s Ironbridge stake.`,
    inputs: [
      { id: 'rm', label: 'Expected return on listed shares (% a year)', min: 4, max: 14, step: 0.01, value: r2(rm0 * 100), fmt: 'pct' },
      { id: 'prem', label: 'Premium expected from the private investment (points)', min: 0, max: 8, step: 0.5, value: 3, fmt: 'num' },
      { id: 'd', label: 'Discount to value on an early sale', min: 0, max: 50, step: 5, value: 10, fmt: 'pct' },
      { id: 'h', label: 'Year of the forced sale', min: 1, max: 15, step: 1, value: 5, fmt: 'int' },
    ],
    compute: (v) => {
      const rm = v.rm / 100, rp = rm + v.prem / 100, d = v.d / 100, H = v.h;
      const r = sold(rp, d, H);
      const be = d === 0 ? 0 : v.prem === 0 ? Infinity : Math.log(1 / (1 - d)) / Math.log((1 + rp) / (1 + rm));
      const need = (1 + rm) / (1 - d) ** (1 / H) - 1 - rm;
      const years = Array.from({ length: 15 }, (_, i) => i + 1);
      return {
        headline: { label: `Annualised return if sold in year ${H}`, value: `${pc(r, 2)}%` },
        rows: [
          ['Listed shares', `${pc(rm, 2)}% a year`],
          ['Private investment, never sold early', `${pc(rp, 2)}% a year`],
          ['Holding period at which the premium covers the discount', Number.isFinite(be) ? `${f1(be)} years` : 'never: with no premium a discount is never earned back'],
          [`Premium needed to break even on a sale in year ${H}`, `${pc(need, 2)} points`],
          [`$100 invested, then sold in year ${H}`, `$${f2(100 * (1 + rp) ** H * (1 - d))} against $${f2(100 * (1 + rm) ** H)} in listed shares`],
        ],
        note: r >= rm ? `Sold in year ${H}, the private investment still beats listed shares: the premium has had time to cover the discount.` : `Sold in year ${H}, the private investment does worse than listed shares: the discount costs more than ${H} year${H > 1 ? 's' : ''} of premium earned. Hold illiquid assets only with money that can stay put.`,
        chart: {
          kind: 'line', x: { label: 'Year of the sale', values: years },
          series: [
            { name: 'Private, sold that year at the discount (% a year)', values: years.map((y) => r2(sold(rp, d, y) * 100)) },
            { name: 'Listed shares (% a year)', values: years.map(() => r2(rm * 100)) },
            { name: 'Private, not sold early (% a year)', values: years.map(() => r2(rp * 100)) },
          ],
          y: { label: '% a year', format: 'num' },
        },
      };
    },
  },
};

export const guided = [
  {
    id: 'f11-wa-g1', type: 'num', kind: 'numerical',
    prompt: `Northfield is worth $${f0(T)} million. Its policy weight for buyouts is ${pc(cls.buyouts.policy)}% and its actual weight ${pc(cls.buyouts.actual)}%. By how many dollars is it overweight buyouts ($ millions)?`,
    answer: 60, check: () => (0.175 - 0.15) * 2400, unit: '$m', places: 0, tol: 0.5,
    wrong: [{ value: 2.5, say: 'That is the gap in percentage points. Multiply by the $2,400 million total.' }, { value: 420, say: 'That is the whole buyout holding. The overweight is the part above policy.' }],
    hints: ['Gap = (actual − policy) × total.', '(17.5% − 15%) × $2,400m.'],
    solution: 'Gap = (0.175 − 0.15) × $2,400m = 0.025 × $2,400m = $60 million overweight.',
  },
  {
    id: 'f11-wa-g2', type: 'steps', kind: 'numerical',
    prompt: 'A family office (fictional) expects a private real-estate fund to return 12% a year against 9% from listed property shares. If it had to sell its stake early, it expects to get only 85% of the stake’s value.',
    steps: [
      { id: 'f11-wa-g2a', type: 'num', kind: 'numerical', prompt: 'What annualised return would the stake earn if it were sold after 2 years (% a year, two decimals)?', answer: r2(sold(0.12, 0.15, 2) * 100), check: () => (1.12 * Math.sqrt(0.85) - 1) * 100, unit: '%', places: 2, tol: 0.01, wrong: [{ value: 4.5, say: 'That takes the discount off in a straight line (12% − 15% ÷ 2). The discount is applied to the value once: (1.12² × 0.85)^(1/2) − 1.' }], hints: ['After 2 years the value is 1.12² per dollar, and the sale gets 85% of it.', 'Annualise: (1.12² × 0.85)^(1/2) − 1 = 1.12 × 0.85^(1/2) − 1.'] },
      { id: 'f11-wa-g2b', type: 'num', kind: 'numerical', prompt: 'How many years must the stake be held before the 3-point premium makes up a 15% discount (two decimals)?', answer: r2(Math.log(1 / 0.85) / Math.log(1.12 / 1.09)), check: () => Math.log(1 / 0.85) / Math.log(1.12 / 1.09), unit: 'years', places: 2, tol: 0.02, wrong: [{ value: 5, say: 'That divides 15 by 3, ignoring compounding. Use h* = ln(1 ÷ 0.85) ÷ ln(1.12 ÷ 1.09).' }], hints: ['h* = ln(1/(1 − d)) ÷ ln((1 + r<sub>p</sub>)/(1 + r<sub>m</sub>)).'] },
    ],
    solution: `Sold after 2 years: 1.12 × 0.85<sup>1/2</sup> − 1 = 1.12 × 0.9220 − 1 = ${pc(sold(0.12, 0.15, 2), 2)}% a year, well below the 9% from listed property. Break-even: ln(1/0.85) ÷ ln(1.12/1.09) = 0.1625 ÷ 0.0272 = ${f2(Math.log(1 / 0.85) / Math.log(1.12 / 1.09))} years.`,
  },
  {
    id: 'f11-wa-g3', type: 'classify', kind: 'conceptual',
    prompt: 'Match each investment to the main source of its return.',
    items: ['A fund that buys mature companies with borrowed money and sells them five years later', 'A fund that lends to mid-sized companies at a floating rate plus 5.75%', 'A fund that owns warehouses let to logistics firms', 'A fund that buys minority stakes in young software companies, most of which will fail'],
    categories: ['Profit growth, debt repaid and a higher exit multiple', 'Interest, less losses on defaults', 'Rent, less costs, plus changes in value', 'A few very large successes'],
    answer: [0, 1, 2, 3],
    hints: ['Ask what has to happen for each fund to make money.', 'The buyout is the levered one; the venture fund is the one where most investments fail.'],
    solution: 'Buyouts earn from improving a levered company and selling it; private credit earns interest less losses; real estate earns rent and changes in value; venture capital depends on a few very large winners paying for many failures.',
  },
  {
    id: 'f11-wa-g4', type: 'mc', kind: 'applied',
    prompt: 'Under the SEC’s tests, which of these people is an accredited investor?',
    options: ['A couple with $1.4 million of net worth, $700,000 of it in their home', 'A surgeon who earned $250,000 in each of the last two years and expects the same', 'A graduate with $40,000 in an index fund who would now like to try private equity', 'A pensioner with an income of $150,000 a year, a paid-off home and no other assets'],
    answer: 1,
    feedback: { 0: 'The main home is excluded: their net worth without it is $700,000, below $1 million.', 2: 'Wanting the risk is not a test; neither her wealth nor her income qualifies.', 3: 'The income test is above $200,000 alone (or $300,000 with a spouse or partner) in each of the last two years.' },
    hints: ['The net-worth test excludes the main home.', 'The income test needs more than $200,000 alone in each of the last two years.'],
    solution: 'The surgeon passes the income test: above $200,000 in each of the last two years with the same expected this year. The couple’s net worth excluding their home is $700,000, and neither of the others passes either test.',
  },
];

export const independent = [
  {
    id: 'f11-wa-i1', type: 'num', kind: 'numerical',
    prompt: 'A university endowment (fictional) is worth $900 million. Its private-credit policy weight is 8% and its actual weight 5.5%. By how many dollars is it underweight ($ millions)?',
    answer: 22.5, check: () => (0.08 - 0.055) * 900, unit: '$m', places: 1, tol: 0.05,
    wrong: [{ value: 2.5, say: 'That is the gap in percentage points, not dollars.' }, { value: 49.5, say: 'That is the actual holding (5.5% × $900m). The gap is the difference from policy.' }],
    solution: 'Gap = (0.055 − 0.08) × $900m = −$22.5 million: $22.5 million underweight.',
  },
  {
    id: 'f11-wa-i2', type: 'num', kind: 'numerical',
    prompt: 'An investor expects a private fund stake to grow at 14% a year. If it were sold after 3 years at a 20% discount to its value, what annualised return would it have earned (% a year, two decimals)?',
    answer: r2(sold(0.14, 0.2, 3) * 100), check: () => (1.14 * 0.8 ** (1 / 3) - 1) * 100, unit: '%', places: 2, tol: 0.01,
    wrong: [{ value: 7.33, say: 'That subtracts a third of the discount from 14% each year. The discount is a one-off haircut: (1.14³ × 0.8)^(1/3) − 1.' }, { value: -8.8, say: 'That applies the whole 20% discount to one year’s growth. Spread it over 3 years: 1.14 × 0.8^(1/3) − 1.' }],
    solution: `Value after 3 years per dollar: 1.14³ = 1.4815; sold at 80%: 1.1852. Annualised: 1.1852<sup>1/3</sup> − 1 = 1.14 × 0.8<sup>1/3</sup> − 1 = ${pc(sold(0.14, 0.2, 3), 2)}% a year.`,
  },
  {
    id: 'f11-wa-i3', type: 'multi', kind: 'conceptual',
    prompt: 'Which traits are typical of alternative investments? (Select all that apply.)',
    options: ['Values estimated by appraisal or by the manager rather than by a market price', 'Returns that depend heavily on which manager you choose', 'Fees of a few hundredths of a percent a year', 'Money locked up for years, or redeemable only with notice'],
    answer: [0, 1, 3],
    feedback: { 2: 'That describes an index fund. Alternatives typically charge 1–2% a year plus a share of the profits.' },
    solution: 'Private valuation, manager-driven returns and illiquidity are typical. Fees are high, not low: usually a management fee plus a share of the profits.',
  },
  {
    id: 'f11-wa-i4', type: 'num', kind: 'numerical',
    prompt: `Northfield has $${f0(unfunded)} million of unfunded commitments and $${f0(liquid)} million in public equity, bonds and cash. What are the unfunded commitments as a percentage of the liquid assets (one decimal)?`,
    answer: r1(unfunded / liquid * 100), check: () => 500 / (696 + 252 + 72) * 100, unit: '%', places: 1, tol: 0.05,
    wrong: [{ value: r1(unfunded / T * 100), say: 'That divides by the whole endowment. The question asks about the liquid assets, which are what calls must be paid from.' }],
    solution: `$${f0(unfunded)}m ÷ $${f0(liquid)}m = ${pc(unfunded / liquid)}%. Nearly half of the liquid assets is already promised to private funds, before a dollar of spending.`,
  },
  {
    id: 'f11-wa-i5', type: 'mc', kind: 'conceptual',
    prompt: 'A core property fund reports an annual volatility of 5% from quarterly appraisals; a listed REIT index has 19%. What is the best first reading of the gap?',
    options: ['Owning buildings directly is about a quarter as risky as owning listed property companies', 'The REIT index includes far riskier kinds of property', 'Much of the gap comes from appraisals smoothing and delaying the fund’s reported returns', 'The fund must be using no leverage at all'],
    answer: 2,
    feedback: { 0: 'The buildings are similar; what differs is how their value is measured. Appraisals move slowly.', 1: 'Possibly in part, but the first suspect is the measurement: appraisal-based returns are smoothed.', 3: 'Leverage could explain some of it, but a gap this large is the signature of smoothing.' },
    solution: 'Appraisal-based returns are smoothed and lag the market, so their measured volatility understates the true risk. Unsmoothing (module 4) roughly doubles the fund’s volatility; only what remains after that can be compared.',
  },
];

export const check = [
  {
    id: 'f11-wa-k1', type: 'mc', kind: 'conceptual',
    prompt: 'What is an illiquidity premium?',
    options: ['The discount a buyer demands to take a private fund stake off a seller’s hands', 'The extra expected return for holding an asset that is hard to sell at a fair price', 'The higher management fee charged by funds that lock investors’ money up for ten years', 'The gain made by selling an illiquid asset once its market has recovered from a fall'],
    answer: 1,
    feedback: { 0: 'That discount is the cost of illiquidity when you have to sell; the premium is the reward for bearing it.', 2: 'Fees go to the manager; a premium is a return to the investor.', 3: 'A recovery gain is luck in timing, not a reward for illiquidity.' },
    solution: 'The illiquidity premium is the extra expected return for holding assets that cannot be sold quickly at a fair price. Investors who can wait, like a perpetual endowment, can earn it; those who might be forced to sell should not try.',
  },
  {
    id: 'f11-wa-k2', type: 'num', kind: 'numerical',
    prompt: `Northfield’s real-assets policy weight is ${pc(cls.realAssets.policy)}% and its actual weight ${pc(cls.realAssets.actual)}% of $${f0(T)} million. By how many dollars is it under policy ($ millions)?`,
    answer: 24, check: () => (0.06 - 0.05) * 2400, unit: '$m', places: 0, tol: 0.5,
    wrong: [{ value: 1, say: 'That is the gap in percentage points.' }, { value: 120, say: 'That is the whole holding, not the gap.' }],
    solution: 'Gap = (0.05 − 0.06) × $2,400m = −$24 million: $24 million under policy.',
  },
  {
    id: 'f11-wa-k3', type: 'num', kind: 'numerical',
    prompt: 'A private fund is expected to return 11% a year and listed shares 9%. A forced sale would be at a 12% discount. How many years must the stake be held for the premium to make up the discount (two decimals)?',
    answer: r2(Math.log(1 / 0.88) / Math.log(1.11 / 1.09)), check: () => Math.log(1 / 0.88) / Math.log(1.11 / 1.09), unit: 'years', places: 2, tol: 0.02,
    wrong: [{ value: 6, say: 'That divides 12 by 2. The discount and the returns compound: use ln(1/0.88) ÷ ln(1.11/1.09).' }],
    solution: `h* = ln(1/0.88) ÷ ln(1.11/1.09) = 0.1278 ÷ 0.0182 = ${f2(Math.log(1 / 0.88) / Math.log(1.11 / 1.09))} years.`,
  },
  {
    id: 'f11-wa-k4', type: 'mc', kind: 'applied',
    prompt: `Yale’s rules call for at least 30% in assets that do not move with the stock market (cash, bonds and absolute return). Northfield holds ${pc(cls.bonds.actual)}% in bonds, ${pc(cls.cash.actual)}% in cash and ${pc(cls.hedgeFunds.actual)}% in hedge funds. What should the analyst tell the committee?`,
    options: [`Its ${pc(insensitive)}% buffer is below Yale’s 30% minimum, risking a cash squeeze in a bad year`, 'Northfield meets the rule, because its private funds do not move with the stock market either', 'The rule does not apply to Northfield, because it has more listed shares than Yale', 'Northfield should sell its private-fund stakes to raise the buffer to 30% this quarter'],
    answer: 0,
    feedback: { 1: 'Buyouts, venture and credit are equity- and credit-like; their reported values just react late. They are not market-insensitive.', 2: 'The buffer exists to pay spending and calls in bad markets; holding more listed shares makes it more necessary, not less.', 3: 'Selling private stakes in a hurry means selling at a discount. The buffer is rebuilt gradually, through new commitments and rebalancing.' },
    solution: `Bonds, cash and hedge funds make ${pc(insensitive)}%, ${pc(0.30 - insensitive)} points short of Yale’s 30%. Northfield also has $${f0(unfunded)} million of commitments to meet, so the thin buffer is a real risk in a downturn.`,
  },
  {
    id: 'f11-wa-k5', type: 'mc', kind: 'conceptual',
    prompt: 'Why can’t a buyout fund’s reported annual returns be set directly beside the stock market’s to compare risk?',
    options: ['Because buyout funds invest only in companies that are not listed anywhere', 'Because its values are smoothed estimates, so its risk looks too low', 'Because the fund reports its returns in a different currency', 'Because the fund’s reported returns are after the management fee it pays'],
    answer: 1,
    feedback: { 0: 'True of most buyouts, but private companies can still be compared with listed ones; the problem is how their values are measured.', 2: 'Nothing in the case suggests that; and a currency difference could be converted.', 3: 'Net returns after fees are what an investor gets; fees affect the level of return, not the measured volatility.' },
    solution: 'NAVs are appraisals and manager marks, updated slowly, so reported returns are smoothed: volatility and correlation with the market are understated. They must be unsmoothed before any comparison of risk.',
  },
  {
    id: 'f11-wa-k6', type: 'mc', kind: 'applied',
    prompt: `A secondary buyer offers ${pc(IRONBRIDGE.secondaryBid, 0)}% of NAV for Northfield’s $${f2(D.ironbridge.navNorthfield)} million Ironbridge IV stake. Northfield has no need for cash. What should it do?`,
    options: ['Sell: the bid is close to NAV and frees the money for listed shares', `Keep it: selling gives up $${f2((1 - IRONBRIDGE.secondaryBid) * D.ironbridge.navNorthfield)} million for cash it does not need`, 'Sell half of the stake now, to cut the buyout overweight in a single step', 'Keep the stake, but ask the GP to buy it back at its full NAV instead'],
    answer: 1,
    feedback: { 0: 'A 10% discount is a real cost, paid only when liquidity is worth more than that. Northfield does not need the cash.', 2: 'Selling to rebalance pays the discount on half the stake; slowing new buyout commitments closes the gap without it.', 3: 'Private funds do not redeem stakes; the secondary market is the only exit before the fund winds up.' },
    solution: `The sale would realise ${pc(IRONBRIDGE.secondaryBid, 0)}% × $${f2(D.ironbridge.navNorthfield)}m = $${f2(IRONBRIDGE.secondaryBid * D.ironbridge.navNorthfield)}m, giving up $${f2((1 - IRONBRIDGE.secondaryBid) * D.ironbridge.navNorthfield)}m. With no need for cash, Northfield should keep the stake and correct the overweight through new commitments.`,
  },
];
