// fund-structures-fees-and-carry.ex.js — F11 · Fund structures, fees and carry: widgets, practice and the knowledge
// check (answer keys live here). Figures from case.js (IRONBRIDGE, DERIVED.ironbridge) and core/alts.js; every num
// item's `check` recomputes its answer.
import { IRONBRIDGE, REPORTING_DATE, DERIVED as D } from './case.js?v=50';
import * as AL from '../../../core/alts.js?v=50';

const f1 = (x) => x.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const f2 = (x) => x.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const pc = (x, d = 1) => (x * 100).toFixed(d);
const r1 = (x) => Math.round(x * 10) / 10;
const r2 = (x) => Math.round(x * 100) / 100;

const IB = IRONBRIDGE, TM = IB.terms, I = D.ironbridge, F = I.fund, share = I.share;
const C = F.contributions.map((c) => ({ date: c.date, amount: c.amount }));
const realised = F.distributions.map((d) => ({ date: d.date, amount: d.amount }));
/** The whole-fund waterfall with the unsold companies sold for `sale` × their marks on 30 June 2029. */
const runAt = ({ sale = 1, pref = TM.pref, cu = TM.catchUp, carry = TM.carry } = {}) => AL.waterfall({ contributions: C, distributions: [...realised, { date: REPORTING_DATE, amount: F.unrealised * sale }], pref, catchUp: cu, carry });
/** Northfield's net flows, NAV, TVPI and IRR from a waterfall run (the last row is the hypothetical sale). */
const northfield = (W) => {
  const flows = [...C.map((c) => ({ date: c.date, cf: -c.amount * share })), ...W.rows.slice(0, -1).map((r) => ({ date: r.date, cf: r.lp * share }))];
  const nav = W.rows.at(-1).lp * share;
  const paidIn = share * W.contributed, out = share * W.rows.slice(0, -1).reduce((s, r) => s + r.lp, 0);
  const irr = AL.xirr([...flows, { date: REPORTING_DATE, cf: nav }]);
  return { nav, tvpi: (out + nav) / paidIn, irr };
};
const qLabel = (iso) => { const [y, m] = iso.split('-').map(Number); return `Q${Math.ceil(m / 3)} ${y}`; };

export const widgets = {
  'fs-waterfall': {
    type: 'formula', title: 'Ironbridge IV’s waterfall',
    intro: `Ironbridge IV has called $${f1(I.contributedFund)} million and paid out $${f1(realised.reduce((s, d) => s + d.amount, 0))} million from four sales. Its three unsold companies are marked at $${f1(F.unrealised)} million. Suppose they are sold on 30 June 2029 for a share of their marks, and change the terms to see who gets what.`,
    inputs: [
      { id: 'sale', label: 'Sale price of the unsold companies (% of their marks)', min: 0, max: 200, step: 10, value: 100, fmt: 'pct' },
      { id: 'pref', label: 'Preferred return (% a year)', min: 0, max: 12, step: 1, value: TM.pref * 100, fmt: 'pct' },
      { id: 'cu', label: 'GP catch-up (% of proceeds; 0 = none)', min: 0, max: 100, step: 10, value: TM.catchUp * 100, fmt: 'pct' },
      { id: 'carry', label: 'Carried interest (% of profit)', min: 0, max: 30, step: 1, value: TM.carry * 100, fmt: 'pct' },
    ],
    compute: (v) => {
      const W = runAt({ sale: v.sale / 100, pref: v.pref / 100, cu: v.cu / 100, carry: v.carry / 100 });
      const T = W.tiers, nf = northfield(W);
      const paidSoFar = W.rows.slice(0, -1).reduce((s, r) => s + r.gp, 0);
      const sales = [0, 20, 40, 60, 80, 100, 120, 140, 160, 180, 200];
      const runs = sales.map((s) => runAt({ sale: s / 100, pref: v.pref / 100, cu: v.cu / 100, carry: v.carry / 100 }));
      return {
        headline: { label: 'Carry to the GP over the fund’s life', value: W.profit > 0 ? `$${f1(W.gp)} million (${pc(W.gp / W.profit)}% of the profit)` : `$${f1(W.gp)} million (the fund made no profit)` },
        rows: [
          ['Profit over the fund’s life', `$${f1(W.profit)} million`],
          ['Capital and preferred return to the LPs', `$${f1(T.returnOfCapital + T.preferred)} million`],
          ['Catch-up to the GP', `$${f1(T.catchUpGp)} million`],
          ['Split: LPs / GP', `$${f1(T.splitLp)} million / $${f1(T.splitGp)} million`],
          ['Carry already paid from the four sales', `$${f1(paidSoFar)} million`],
          ['Northfield: NAV after accrued carry', `$${f2(nf.nav)} million`],
          ['Northfield: net TVPI and IRR', `${f2(nf.tvpi)}×; ${Number.isFinite(nf.irr) ? `${pc(nf.irr, 2)}%` : '—'}`],
        ],
        note: W.profit <= 0 ? 'The fund has lost money: the GP earns no carry and the LPs bear the loss.'
          : W.gp === 0 ? 'The LPs have not yet received their preferred return, so the GP earns nothing.'
            : v.cu / 100 > v.carry / 100 && Math.abs(W.gp / W.profit - v.carry / 100) < 1e-9 ? `The catch-up is complete, so the GP ends with exactly ${v.carry}% of the profit: the preferred return has delayed its carry, not reduced it.`
              : `The GP ends with less than ${v.carry}% of the profit: with ${v.cu / 100 > v.carry / 100 ? 'a catch-up that is not complete' : 'no effective catch-up'}, the preferred return comes out of the GP’s share.`,
        chart: {
          kind: 'line', x: { label: 'Sale price of the unsold companies (% of marks)', values: sales },
          series: [
            { name: 'Carry to the GP ($m)', values: runs.map((w) => r1(w.gp)) },
            { name: 'Profit to the LPs ($m)', values: runs.map((w) => r1(w.lp - w.contributed)) },
          ],
          y: { label: '$ millions', format: 'num' },
        },
      };
    },
  },
  'fs-fees': {
    type: 'chart', kind: 'bar',
    title: 'Ironbridge IV’s management fee, quarter by quarter ($ millions, whole fund)',
    x: { label: 'Quarter', values: F.quarters.map(qLabel) },
    series: [
      { name: 'Fee paid, after offsets', values: F.fees.rows.map((r) => r2(r.fee)) },
      { name: 'Transaction fees offset', values: F.fees.rows.map((r) => r2(r.offset)) },
    ],
    y: { label: '$ millions', format: 'num' },
    note: `${pc(TM.fee, 0)}% a year of the $${f1(IB.size)} million commitments for ${TM.investmentPeriod} years ($${f2(TM.fee * IB.size / 4)} million a quarter, less offsets in the quarters a company was bought), then ${pc(TM.stepDown.rate)}% a year of the cost of the companies still held: the fee falls as companies are sold. Total $${f1(F.fees.total)} million after $${f1(F.fees.offsetTotal)} million of offsets. Fictional.`,
  },
};

export const guided = [
  {
    id: 'f11-fs-g1', type: 'num', kind: 'numerical',
    prompt: 'A $500 million buyout fund (fictional) charges 2% a year on commitments for its 5-year investment period, then 1.5% a year on invested capital, which averages $350 million over the next 5 years. There are no offsets. What are its total management fees over the ten years ($ millions)?',
    answer: 76.25, check: () => 0.02 * 500 * 5 + 0.015 * 350 * 5, unit: '$m', places: 2, tol: 0.01,
    wrong: [{ value: 100, say: 'That charges 2% on commitments for all ten years. After the investment period the fee steps down to 1.5% of invested capital.' }, { value: 87.5, say: 'After the step-down the base is invested capital ($350m), not commitments.' }],
    hints: ['Investment period: rate × commitments × years.', 'Then: 1.5% × $350m × 5 years.'],
    solution: 'Investment period: 2% × $500m × 5 = $50m. After: 1.5% × $350m × 5 = $26.25m. Total $76.25 million, 15.25% of commitments.',
  },
  {
    id: 'f11-fs-g2', type: 'steps', kind: 'numerical',
    prompt: 'A small fund (fictional) calls $100 million at the start and makes a single distribution of $200 million exactly three years later. Its waterfall has an 8% preferred return compounded annually, a full (100%) catch-up and 20% carry.',
    steps: [
      { id: 'f11-fs-g2a', type: 'num', kind: 'numerical', prompt: 'After the $100 million of capital, how much preferred return do the LPs receive ($ millions, two decimals)?', answer: r2(100 * (1.08 ** 3 - 1)), check: () => 100 * (1.08 ** 3 - 1), unit: '$m', places: 2, tol: 0.01, wrong: [{ value: 24, say: 'That is simple interest. The preferred return compounds: 100 × (1.08³ − 1).' }], hints: ['The hurdle is 100 × 1.08³.'] },
      { id: 'f11-fs-g2b', type: 'num', kind: 'numerical', prompt: 'How much does the GP receive in the catch-up ($ millions, two decimals)?', answer: r2(0.2 * 100 * (1.08 ** 3 - 1) / 0.8), check: () => 0.2 * 100 * (1.08 ** 3 - 1) / 0.8, unit: '$m', places: 2, tol: 0.01, wrong: [{ value: r2(0.2 * 100 * (1.08 ** 3 - 1)), say: 'The catch-up must leave the GP with 20% of all the profit paid so far, including the catch-up itself: x = 0.2 × (25.97 + x).' }], hints: ['After the catch-up, GP = 20% of (preferred return + catch-up).', 'x = 0.2 × (25.97 + x), so x = 0.2 × 25.97 ÷ 0.8.'] },
      { id: 'f11-fs-g2c', type: 'num', kind: 'numerical', prompt: 'What does the GP receive in total ($ millions, two decimals)?', answer: 20, check: () => 0.2 * (200 - 100), unit: '$m', places: 2, tol: 0.01, wrong: [{ value: r2(0.2 * (200 - 100 - 100 * (1.08 ** 3 - 1))), say: 'That gives the GP 20% only of the profit above the hurdle, which is what happens with no catch-up. With a full catch-up it gets 20% of all the profit.' }], hints: ['The rest after the catch-up is split 80/20.', 'With a full catch-up the GP ends with 20% of the whole $100m profit.'] },
    ],
    solution: `Capital: $100m. Preferred return: 100 × (1.08³ − 1) = $${f2(100 * (1.08 ** 3 - 1))}m. Catch-up: 0.2 × ${f2(100 * (1.08 ** 3 - 1))} ÷ 0.8 = $${f2(0.2 * 100 * (1.08 ** 3 - 1) / 0.8)}m. Remaining $${f2(200 - 100 * 1.08 ** 3 - 0.2 * 100 * (1.08 ** 3 - 1) / 0.8)}m split 80/20: GP $${f2(0.2 * (200 - 100 * 1.08 ** 3 - 0.2 * 100 * (1.08 ** 3 - 1) / 0.8))}m. GP total $20.00m = 20% of the $100m profit.`,
  },
  {
    id: 'f11-fs-g3', type: 'mc', kind: 'conceptual',
    prompt: 'A fund sells its first investment for a large gain in year 3; two later investments are written off. Compared with a whole-fund (European) waterfall, what does a deal-by-deal (American) waterfall do?',
    options: ['Pays carry on the first sale at once, with a clawback at the end if the GP is overpaid', 'Pays the GP nothing until the fund is wound up, then 20% of the total profit over its life', 'Gives the LPs a higher preferred return on each deal to make up for the extra risk', 'Lets the GP net the written-off investments against its management fee instead of its carry'],
    answer: 0,
    feedback: { 1: 'That is closer to the whole-fund waterfall, which pays carry only once all capital and the preferred return are back.', 2: 'The preferred return is the same in both; only the unit it is measured on (one deal or the whole fund) differs.', 3: 'Write-offs and fees are separate. Losses matter to carry only through the clawback.' },
    hints: ['Deal by deal: each deal runs through the tiers on its own.', 'What happens when the later deals lose money?'],
    solution: 'Deal by deal, each investment goes through the waterfall on its own, so the GP takes carry on the winner at once. Later losses are not netted against it until the end, when any excess carry must be repaid through the clawback.',
  },
  {
    id: 'f11-fs-g4', type: 'num', kind: 'numerical',
    prompt: 'A hedge fund (fictional) charges a 20% performance fee each year above a high-water mark. An investor’s holding is at its mark of $100. After management fees it is worth $130 at the end of year 1, $110 at the end of year 2 (after the year-1 performance fee was paid) and $128 at the end of year 3, before any performance fee. What performance fee is charged for year 3 ($, per $100 invested)?',
    answer: 0.8, check: () => 0.2 * (128 - (130 - 0.2 * 30)), unit: '$', places: 2, tol: 0.01,
    wrong: [{ value: 3.6, say: 'That charges 20% of the gain from $110, ignoring the high-water mark. The mark is the value after the year-1 fee, $124.' }, { value: 5.6, say: 'The mark moved up after year 1’s fee was paid: it is $124, not $100.' }],
    hints: ['After year 1’s fee of 20% × $30 = $6, the holding and the new mark are $124.', 'Year 3’s fee is 20% of the gain above $124.'],
    solution: 'Year 1 fee: 20% × (130 − 100) = $6, leaving $124, the new mark. Year 2: $110, below the mark, so no fee. Year 3: 20% × (128 − 124) = $0.80.',
  },
];

export const independent = [
  {
    id: 'f11-fs-i1', type: 'num', kind: 'numerical',
    prompt: 'Under a deal-by-deal waterfall, a GP has received $30 million of carry from its early winners. When the fund is wound up, its total profit is $100 million and the carry rate is 20%. How much must the GP give back ($ millions)?',
    answer: 10, check: () => Math.max(0, 30 - 0.2 * 100), unit: '$m', places: 0, tol: 0.5,
    wrong: [{ value: 20, say: 'That is the carry the GP is entitled to; the clawback is what it received above that.' }, { value: 30, say: 'The GP keeps the carry it is entitled to on the whole fund: 20% of $100m.' }],
    solution: 'Entitled to 20% × $100m = $20m; received $30m; clawback $10 million.',
  },
  {
    id: 'f11-fs-i2', type: 'num', kind: 'numerical',
    prompt: 'A $1,000 million fund (fictional) charges 1.75% a year on commitments for a 4-year investment period, then 1.25% a year on invested capital averaging $600 million for 6 years. It charged its portfolio companies $10 million of transaction fees and offsets 80% of them. What are the management fees after offsets ($ millions)?',
    answer: 107, check: () => 0.0175 * 1000 * 4 + 0.0125 * 600 * 6 - 0.8 * 10, unit: '$m', places: 1, tol: 0.05,
    wrong: [{ value: 115, say: 'That leaves out the offset: 80% of the $10m of transaction fees is credited against the fee.' }, { value: 105, say: 'Only 80% of the transaction fees is offset, not all of them.' }],
    solution: '1.75% × $1,000m × 4 = $70m; 1.25% × $600m × 6 = $45m; less 80% × $10m = $8m. Total $107 million.',
  },
  {
    id: 'f11-fs-i3', type: 'classify', kind: 'conceptual',
    prompt: 'Which side does each term favour?',
    items: ['Management fee charged on commitments rather than on invested capital', 'Transaction fees offset 100% against the management fee', 'A deal-by-deal waterfall', 'Carry held in escrow until the fund is wound up', 'A full catch-up rather than none', 'A higher preferred return in a fund that earns little'],
    categories: ['The limited partners', 'The general partner'],
    answer: [1, 0, 1, 0, 1, 0],
    solution: 'The LPs gain from full offsets, escrowed carry and a higher hurdle in a weak fund. The GP gains from fees on commitments (paid on money not yet invested), deal-by-deal carry (paid early) and a full catch-up (the hurdle no longer reduces its share).',
  },
  {
    id: 'f11-fs-i4', type: 'num', kind: 'numerical',
    prompt: 'A fund (fictional) invests $100 million in companies and charges $15 million of fees, all called from the LPs. The companies are sold for $200 million. The GP takes 20% of the fund’s profit as carry (it clears the hurdle with a full catch-up). What is the LPs’ net multiple (TVPI)?',
    answer: r2((200 - 0.2 * (200 - 115)) / 115), check: () => (200 - 0.2 * (200 - 115)) / 115, unit: '×', places: 2, tol: 0.01,
    wrong: [{ value: 2, say: 'That is the gross multiple of the companies. The LPs paid in the fees too and give up the carry.' }, { value: r2(200 * 0.8 / 115), say: 'Carry is 20% of the profit, not of the proceeds.' }],
    solution: 'Paid in: $115m. Profit: 200 − 115 = $85m; carry 20% = $17m. LPs receive 200 − 17 = $183m. TVPI = 183 ÷ 115 = 1.59×, against a gross 2.00×.',
  },
  {
    id: 'f11-fs-i5', type: 'mc', kind: 'conceptual',
    prompt: 'A fund has an 8% preferred return and 20% carry. What changes if it has no catch-up instead of a full one?',
    options: ['The GP gets 20% only of the profit above the hurdle', 'The LPs lose their preferred return, which is paid to the GP instead', 'The GP is paid its carry earlier, as soon as the LPs have their capital back', 'Nothing, provided the fund clears the hurdle by enough to pay the GP in full'],
    answer: 0,
    feedback: { 1: 'The preferred return is still paid to the LPs first; the catch-up comes after it.', 2: 'The catch-up affects how much the GP gets, not when the first carry is paid.', 3: 'That is true of a full catch-up: it returns to the GP what the hurdle held back. Without one, the hurdle permanently reduces the carry.' },
    solution: 'Without a catch-up, after the preferred return everything is split 80/20, so the GP gets 20% of the profit above the hurdle only. A full catch-up restores it to 20% of the whole profit.',
  },
];

export const check = [
  {
    id: 'f11-fs-k1', type: 'mc', kind: 'conceptual',
    prompt: `Ironbridge IV has called $${f1(I.contributedFund)} million and paid out $${f1(realised.reduce((s, d) => s + d.amount, 0))} million, yet its GP has received no carry. Why?`,
    options: ['The LPs have their capital back but not yet the full 8% a year compounded on it', 'Carry is paid only when the fund is wound up, whatever kind of waterfall it uses', 'The transaction fees charged to the companies were offset against the GP’s carry', 'The GP agreed to waive carry on the first four sales'],
    answer: 0,
    feedback: { 1: 'Carry is paid as soon as the LPs have their capital and preferred return back; in a whole-fund waterfall that can be before the end.', 2: 'Offsets reduce the management fee, not the carry.', 3: 'Nothing in the terms waives carry; the waterfall simply has not reached the catch-up.' },
    solution: `The LPs have received their $${f1(I.contributedFund)} million back and more, but not yet their ${pc(TM.pref, 0)}% a year compounded on everything paid in; $${f1(I.lp.liquidation.rows.at(-1).preferred)} million is still owed. Until it is paid, the GP gets nothing.`,
  },
  {
    id: 'f11-fs-k2', type: 'num', kind: 'numerical',
    prompt: 'A fund (fictional) calls $100 million at the start and distributes $180 million exactly two years later. The waterfall has an 8% preferred return compounded annually, no catch-up and 20% carry. How much does the GP receive ($ millions, two decimals)?',
    answer: r2(0.2 * (180 - 100 * 1.08 ** 2)), check: () => 0.2 * (180 - 100 * 1.08 ** 2), unit: '$m', places: 2, tol: 0.01,
    wrong: [{ value: 16, say: 'That is 20% of the whole $80m profit, which needs a full catch-up. Without one, the GP gets 20% of what is left after the hurdle.' }, { value: r2(0.2 * (180 - 116)), say: 'The preferred return compounds: the hurdle is 100 × 1.08² = 116.64.' }],
    solution: `Hurdle: 100 × 1.08² = $116.64m. Left: 180 − 116.64 = $63.36m. GP: 20% × 63.36 = $${f2(0.2 * (180 - 116.64))}m, ${pc(0.2 * (180 - 116.64) / 80)}% of the profit.`,
  },
  {
    id: 'f11-fs-k3', type: 'num', kind: 'numerical',
    prompt: 'After its investment period a fund’s fee steps down to 1.5% a year of the cost of investments still held. That cost is $900 million this quarter. What is the quarter’s fee ($ millions, two decimals)?',
    answer: 3.38, check: () => 0.015 * 900 / 4, unit: '$m', places: 2, tol: 0.01,
    wrong: [{ value: 13.5, say: 'That is a year’s fee. Divide by four for the quarter.' }],
    solution: '1.5% × $900m ÷ 4 = $3.375 million, about $3.38 million.',
  },
  {
    id: 'f11-fs-k4', type: 'mc', kind: 'applied',
    prompt: 'A manager offers Northfield a new buyout fund with a deal-by-deal waterfall and a clawback, but no escrow. Which request best protects Northfield?',
    options: ['A higher preferred return, so that the GP has to wait longer before it receives any carry at all', 'A whole-fund waterfall, or else escrowed carry and unsold deals at the lower of cost or market', 'A lower management fee during the investment period, with a step-down after it', 'A shorter fund life, so that any clawback would have to be settled several years sooner than otherwise'],
    answer: 1,
    feedback: { 0: 'With a full catch-up a higher hurdle mostly delays the carry, and deal by deal it would still be paid on winners before losers are realised.', 2: 'A useful concession, but it does not address the risk of overpaid carry.', 3: 'A shorter life does not stop carry being paid early; it just shortens the wait for a clawback that may not be collectable.' },
    solution: 'The risk is carry paid on early winners and never recovered. ILPA’s answer is an all-capital-back (whole-fund) waterfall; with deal-by-deal terms, it asks for carry in escrow, return of realised cost, write-downs and fees first, and unrealised deals valued at the lower of cost or market.',
  },
  {
    id: 'f11-fs-k5', type: 'num', kind: 'numerical',
    prompt: `If Ironbridge IV’s three unsold companies were sold at their marks, its GP would receive $${f1(I.accruedCarry)} million of carry in total. How much of that comes from Northfield’s ${pc(share, 0)}% share ($ millions, two decimals)?`,
    answer: r2(share * I.accruedCarry), check: () => 45 / 2250 * I.lp.liquidation.gp, unit: '$m', places: 2, tol: 0.01,
    wrong: [{ value: r2(share * I.accruedCarry * 100), say: 'Northfield’s share is 2%, that is 0.02.' }],
    solution: `${pc(share, 0)}% × $${f1(I.accruedCarry)}m = $${f2(share * I.accruedCarry)} million: the carry already deducted from Northfield’s reported NAV.`,
  },
  {
    id: 'f11-fs-k6', type: 'mc', kind: 'conceptual',
    prompt: 'Why do LPs care whether a management fee is charged on commitments or on invested capital?',
    options: ['Because the fee is then charged on money not yet invested', 'Because fees on invested capital are not allowed during the investment period', 'Because a fee on commitments is offset against the GP’s carried interest', 'Because fees on invested capital are paid by the portfolio companies, not the fund'],
    answer: 0,
    feedback: { 1: 'Some funds do charge on invested capital throughout; it is a negotiated term.', 2: 'Fees are not offset against carry; offsets credit portfolio-company fees against the management fee.', 3: 'Management fees are paid by the fund, out of LPs’ capital, whatever the base.' },
    solution: 'A fee on commitments is the same in year one, when little is invested, as in year five. It is a fixed charge regardless of performance, which is why it makes up much of a GP’s expected revenue and why LPs press for step-downs.',
  },
];
