// commodities-and-infrastructure.ex.js — F11 · Commodities and infrastructure: widgets, practice and the knowledge check
// (answer keys live here). Figures from case.js (COFFEE, SEDGE_VALLEY, SHORT_RATE, DERIVED) and core/alts.js; every num
// item's `check` recomputes its answer by hand. Contracts, companies and concessions in the exercises are fictional.
import { COFFEE as CF, SEDGE_VALLEY as SV, SHORT_RATE, DERIVED as D } from './case.js?v=49';
import * as AL from '../../../core/alts.js?v=49';

const f0 = (x) => x.toLocaleString('en-US', { maximumFractionDigits: 0 });
const f2 = (x) => x.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const pc = (x, d = 1) => `${x < 0 ? '−' : ''}${Math.abs(x * 100).toFixed(d)}`;
const r1 = (x) => Math.round(x * 10) / 10;
const r2 = (x) => Math.round(x * 100) / 100;

const SVD = D.sedgeValley, CM = D.commodities, CO = D.coffee;
const sept = CF.curve[1];
const svAt = (o) => AL.concessionValue({ payment: SV.payment, indexation: SV.indexation, years: SV.years, rate: SV.rate, costs: SV.opex, debt: SV.debt, ...o });

export const widgets = {
  'ci-roll': {
    type: 'formula', title: 'One quarter on a fully collateralised futures position',
    intro: `Starts at the coffee curve on 30 June 2029 (fictional): spot $${f2(CF.curve[0].price)} a kg, September contract $${f2(sept.price)}, bills ${pc(SHORT_RATE, 2)}%, and spot unchanged at the end of the quarter.`,
    inputs: [
      { id: 's0', label: 'Spot price today ($ a kg)', min: 5.5, max: 7, step: 0.01, value: CF.curve[0].price, fmt: 'money' },
      { id: 'f0', label: 'Three-month futures price ($ a kg)', min: 5.5, max: 7, step: 0.01, value: sept.price, fmt: 'money' },
      { id: 's1', label: 'Spot price in three months ($ a kg)', min: 5, max: 7.5, step: 0.01, value: CF.curve[0].price, fmt: 'money' },
      { id: 'rate', label: 'Bill rate a year', min: 0, max: 8, step: 0.05, value: SHORT_RATE * 100, fmt: 'pct' },
    ],
    compute: (v) => {
      const r = AL.futuresReturnDecomposition({ spot0: v.s0, spot1: v.s1, fut0: v.f0, rate: v.rate / 100, T: 0.25 });
      const yrRoll = (v.s0 / v.f0) ** 4 - 1;
      const shape = v.f0 > v.s0 ? 'contango' : v.f0 < v.s0 ? 'backwardation' : 'a flat curve';
      return {
        headline: { label: 'Total return for the quarter', value: `${pc(r.total, 2)}%` },
        rows: [
          ['Spot return', `${pc(r.spot, 2)}%`],
          ['Roll yield (a year if the curve keeps its shape)', `${pc(r.roll, 2)}% (${pc(yrRoll, 2)}%)`],
          ['Cross term', `${pc(r.cross, 3)}%`],
          ['Excess return (spot, roll and cross)', `${pc(r.excess, 2)}%`],
          ['Collateral return', `${pc(r.collateral, 2)}%`],
        ],
        note: `The curve is in ${shape}. ${v.f0 > v.s0 ? 'Buying above spot costs the long investor the gap as the contract converges.' : v.f0 < v.s0 ? 'Buying below spot earns the long investor the gap as the contract converges.' : 'With no gap there is no roll yield.'}`,
        chart: { kind: 'bar', x: { label: 'Component', values: ['Spot', 'Roll', 'Collateral', 'Total'] },
          series: [{ name: 'Return for the quarter (%)', values: [r.spot, r.roll, r.collateral, r.total].map((x) => r2(x * 100)) }],
          y: { label: '%', format: 'num' } },
      };
    },
  },
  'ci-concession': {
    type: 'formula', title: 'The Sedge Valley Hospital concession',
    intro: `Starts at the case (fictional): $${f0(SV.payment)} million a year less $${f0(SV.opex)} million of costs, both indexed at ${pc(SV.indexation, 1)}%, for ${SV.years} years, discounted at ${pc(SV.rate, 0)}%, with $${f0(SV.debt)} million of project debt.`,
    inputs: [
      { id: 'rate', label: 'Discount rate', min: 4, max: 11, step: 0.25, value: Math.round(SV.rate * 1e4) / 100, fmt: 'pct' },
      { id: 'g', label: 'Indexation a year', min: 0, max: 5, step: 0.5, value: SV.indexation * 100, fmt: 'pct' },
      { id: 'years', label: 'Years left', min: 10, max: 30, step: 1, value: SV.years, fmt: 'int' },
    ],
    compute: (v) => {
      const at = (rate, g) => svAt({ rate: rate / 100, indexation: g / 100, years: v.years });
      const c = at(v.rate, v.g);
      const rates = [4, 5, 6, 7, 8, 9, 10, 11];
      return {
        headline: { label: 'Value of the concession', value: `$${f2(c.value)}m` },
        rows: [
          ['Equity after the debt', `$${f2(c.equity)}m`],
          ['First and last net cash flow', `$${f2(c.flows[0])}m; $${f2(c.flows.at(-1))}m`],
          ['Against the case value', `${c.value >= SVD.value ? '+' : '−'}${pc(Math.abs(c.value / SVD.value - 1))}%`],
          ['Value with no indexation', `$${f2(at(v.rate, 0).value)}m`],
        ],
        note: c.equity < 0 ? 'The concession is worth less than its debt: the equity would be worthless and the lenders would bear the loss.' : 'Each point on the discount rate moves the equity several times as much, in percentage terms, as the concession, because the debt is fixed.',
        chart: { kind: 'line', x: { label: 'Discount rate (%)', values: rates },
          series: [{ name: `Indexed at ${v.g}% ($m)`, values: rates.map((r) => r1(at(r, v.g).value)) }, { name: 'Not indexed ($m)', values: rates.map((r) => r1(at(r, 0).value)) }, { name: 'Debt ($m)', values: rates.map(() => SV.debt) }],
          y: { label: '$ millions', format: 'num' } },
      };
    },
  },
};

const g2 = { s0: 100, s1: 104, f0: 102, rate: 0.04 };
const g2c = (1 + g2.rate) ** 0.25 - 1;

export const guided = [
  {
    id: 'f11-ci-g1', type: 'num', kind: 'numerical',
    prompt: 'Crude oil (fictional prices) trades at $80 a barrel spot, and the three-month futures contract at $78. If the spot price is unchanged in three months, what return does a long futures position earn over the quarter, before collateral (%)?',
    answer: r2((80 / 78 - 1) * 100), check: () => (80 / 78 - 1) * 100, unit: '%', places: 2, tol: 0.02,
    wrong: [{ value: r2((78 / 80 - 1) * 100), say: 'Check the sign: the contract was bought at $78 and converges up to the $80 spot price, a gain.' }, { value: 2.5, say: 'Divide the $2 gain by the $78 you paid for the contract, not by the spot price.' }],
    hints: ['At expiry the futures price equals the spot price.', 'Return = 80 ÷ 78 − 1.'],
    solution: `The curve is in backwardation. The contract bought at $78 converges to the unchanged $80 spot: 80 ÷ 78 − 1 = ${f2((80 / 78 - 1) * 100)}%, all of it roll yield.`,
  },
  {
    id: 'f11-ci-g2', type: 'steps', kind: 'numerical',
    prompt: `A commodity (fictional) is at $${g2.s0} spot; the three-month futures contract is $${g2.f0}. Three months later spot is $${g2.s1}. Bills pay ${pc(g2.rate, 0)}% a year.`,
    steps: [
      { id: 'f11-ci-g2a', type: 'num', kind: 'numerical', prompt: 'What is the roll yield for the quarter (%)?', answer: r2((100 / 102 - 1) * 100), check: () => (100 / 102 - 1) * 100, unit: '%', places: 2, tol: 0.02, wrong: [{ value: 2, say: 'Roll yield is spot ÷ futures − 1, and here the futures price is above spot: negative.' }], hints: ['Spot at the start ÷ futures price − 1.'] },
      { id: 'f11-ci-g2b', type: 'num', kind: 'numerical', prompt: 'What is the excess return on the futures position (%)?', answer: r2((104 / 102 - 1) * 100), check: () => (104 / 102 - 1) * 100, unit: '%', places: 2, tol: 0.02, wrong: [{ value: 4, say: 'That is the spot return. The futures position was bought at $102, not $100.' }], hints: ['End spot ÷ futures price paid − 1.'] },
      { id: 'f11-ci-g2c', type: 'num', kind: 'numerical', prompt: 'Adding the collateral return, what is the total return for the quarter (%)?', answer: r2(((104 / 102 - 1) + g2c) * 100), check: () => ((104 / 102 - 1) + (1.04 ** 0.25 - 1)) * 100, unit: '%', places: 2, tol: 0.02, wrong: [{ value: r2((104 / 102 - 1 + 0.04) * 100), say: 'The bills earn 4% a year, so only about 1% for a quarter.' }], hints: ['Quarterly collateral = 1.04^0.25 − 1.'] },
    ],
    solution: `Roll ${pc(100 / 102 - 1, 2)}%; spot +4%; excess 104 ÷ 102 − 1 = ${f2((104 / 102 - 1) * 100)}% (= 1.04 × 0.9804 − 1). Collateral ${f2(g2c * 100)}%. Total ${f2(((104 / 102 - 1) + g2c) * 100)}%.`,
  },
  {
    id: 'f11-ci-g3', type: 'mc', kind: 'conceptual',
    prompt: 'A commodity’s futures curve is in steep backwardation: each contract is cheaper than the one before. What does that usually tell a long investor?',
    options: ['Stocks are tight, and the roll should add to the return', 'Storage is plentiful, so rolling the position will cost money', 'The market expects prices to rise sharply from here', 'The futures are mispriced and can be arbitraged for profit'],
    answer: 0,
    feedback: { 1: 'Plentiful storage produces contango, with futures above spot at about full carry.', 2: 'A falling curve is, if anything, consistent with an expected fall in spot prices; the investor’s gain comes from the contract converging up to spot.', 3: 'Backwardation below full carry is explained by convenience yield; the cash-and-carry arbitrage of F08 only works against prices above full carry.' },
    hints: ['Think of convenience yield (F08) and which way the contract converges.'],
    solution: 'Backwardation means futures below spot, usually because holders of the physical commodity value having it now (a high convenience yield when stocks are short). A long futures position bought below spot rises towards spot as delivery approaches, a positive roll yield.',
  },
  {
    id: 'f11-ci-g4', type: 'num', kind: 'numerical',
    prompt: 'A school-building concession (fictional) pays its owner a fixed net $10 million a year, with no indexation, for 20 more years, starting in a year. At an 8% discount rate, what is it worth ($ millions)?',
    answer: r2(10 * (1 - 1.08 ** -20) / 0.08), check: () => 10 * (1 - 1.08 ** -20) / 0.08, unit: '$m', places: 2, tol: 0.05,
    wrong: [{ value: 125, say: 'That is a perpetuity (10 ÷ 0.08). The concession ends after 20 years.' }, { value: 200, say: 'That adds up the payments without discounting.' }],
    hints: ['A level annuity: C × [1 − (1 + r)^−N] ÷ r.'],
    solution: `10 × (1 − 1.08^−20) ÷ 0.08 = $${f2(10 * (1 - 1.08 ** -20) / 0.08)}m.`,
  },
];

const i2 = { c: 15, g: 0.02, r: 0.08, n: 25 };
const i2v = i2.c / (i2.r - i2.g) * (1 - ((1 + i2.g) / (1 + i2.r)) ** i2.n);

export const independent = [
  {
    id: 'f11-ci-i1', type: 'num', kind: 'numerical',
    prompt: 'Copper (fictional prices) is $9,000 a tonne spot and the one-year futures contract $9,450. If spot stays at $9,000, what is the roll yield over the year on a long position (%)?',
    answer: r2((9000 / 9450 - 1) * 100), check: () => (9000 / 9450 - 1) * 100, unit: '%', places: 2, tol: 0.02,
    wrong: [{ value: 5, say: 'That is the premium of the futures over spot (9,450 ÷ 9,000 − 1). The investor pays $9,450 and receives $9,000: a loss, measured on $9,450.' }, { value: -5, say: 'Close: measure the loss on the $9,450 paid, 9,000 ÷ 9,450 − 1.' }],
    solution: `9,000 ÷ 9,450 − 1 = ${pc(9000 / 9450 - 1, 2)}%: contango costs the long investor about the futures premium.`,
  },
  {
    id: 'f11-ci-i2', type: 'num', kind: 'numerical',
    prompt: `A toll-free bridge concession (fictional) receives an availability payment net of costs of $${i2.c} million in year 1, rising ${pc(i2.g, 0)}% a year, for ${i2.n} years. What is it worth at ${pc(i2.r, 0)}% ($ millions)?`,
    answer: r2(i2v), check: () => 15 / 0.06 * (1 - (1.02 / 1.08) ** 25), unit: '$m', places: 2, tol: 0.1,
    wrong: [{ value: 250, say: 'That is a growing perpetuity, 15 ÷ (0.08 − 0.02). The concession ends after 25 years: multiply by 1 − (1.02 ÷ 1.08)²⁵.' }, { value: r2(15 * (1 - 1.08 ** -25) / 0.08), say: 'That ignores the 2% indexation: the payment grows each year.' }],
    solution: `15 ÷ (0.08 − 0.02) × [1 − (1.02 ÷ 1.08)²⁵] = 250 × ${(1 - (1.02 / 1.08) ** 25).toFixed(4)} = $${f2(i2v)}m.`,
  },
  {
    id: 'f11-ci-i3', type: 'classify', kind: 'conceptual',
    prompt: 'How does each infrastructure asset (all fictional) earn its revenue?',
    items: ['A prison maintained for a state, paid a fixed indexed sum if it meets standards', 'A water company whose prices are reset every five years to earn an allowed return', 'A pipeline that has leased all its capacity to two gas producers for 15 years', 'A toll road whose revenue rises and falls with traffic', 'An airport whose income depends on passenger numbers'],
    categories: ['Availability payment', 'Regulated', 'Contracted', 'Demand-based'],
    answer: [0, 1, 2, 3, 3],
    feedback: { 1: 'An allowed return set by a regulator is the regulated model.', 2: 'Long-term capacity contracts with users are contracted revenue.', 3: 'The toll road carries traffic risk: demand-based.', 4: 'Passenger numbers are demand risk.' },
    solution: 'Prison: availability. Water company: regulated. Pipeline: contracted. Toll road and airport: demand-based, the riskiest of the four models.',
  },
  {
    id: 'f11-ci-i4', type: 'mc', kind: 'applied',
    prompt: `Over January 2013 – June 2029 (SIMULATED) the commodity index returned ${pc(CM.monthly.commodity.mean, 2)}% a year against ${pc(CM.monthly.bills.mean, 2)}% for bills and ${pc(CM.monthly.market.mean, 2)}% for shares; its yearly returns had a correlation of ${f2(CM.corrInflationYearly)} with inflation. A trustee asks why the endowment holds an asset that barely beat cash. Which answer is best?`,
    options: ['It is expected to beat shares over the next decade or two', 'It tends to rise in inflation shocks, when shares and bonds fall', 'Its roll yield is always positive over the long run', 'Futures need no collateral, so the return is pure profit'],
    answer: 1,
    feedback: { 0: 'Nothing in the evidence suggests that; in a market near full carry a long position beats bills only if the spot price rises by more than the futures premium (the cost of carry).', 2: 'The roll yield is negative in contango, as the coffee example shows.', 3: 'A fully collateralised index holds the full notional in bills; the collateral return is part of the total.' },
    solution: 'Commodities are held for what they do in an inflation shock: in the simulated 2022 they rose while shares fell sharply. That diversification and inflation protection is the reason to own them, not their long-run return.',
  },
  {
    id: 'f11-ci-i5', type: 'num', kind: 'numerical',
    prompt: `Using F08’s cost-of-carry formula: green coffee is $${f2(CF.curve[0].price)} a kg spot, storage and insurance for six months cost $${f2(CF.storagePV6m)} a kg (present value) and the short rate is ${pc(SHORT_RATE, 2)}% a year. What is the full-carry price for delivery in six months ($ a kg, 2 decimals)?`,
    answer: r2(CO.fullCarryDec), check: () => (6.10 + 0.08) * 1.0385 ** 0.5, unit: '$', places: 2, tol: 0.006,
    wrong: [{ value: r2(6.10 * 1.0385 ** 0.5), say: 'Add the storage cost: the holder of the coffee pays it, so the futures price must cover it.' }, { value: r2((6.10 + 0.08) * 1.0385), say: 'Six months is half a year: grow at 1.0385^0.5, not 1.0385.' }],
    solution: `F = (6.10 + 0.08) × 1.0385^0.5 = $${f2(CO.fullCarryDec)}. December trades at $${f2(CF.curve[2].price)}, a cent below: close to full carry.`,
  },
];

const k2 = { s0: 60, s1: 63, f0: 62.5, rate: 0.04 };

export const check = [
  {
    id: 'f11-ci-k1', type: 'mc', kind: 'conceptual',
    prompt: 'A fully collateralised commodity index earns its return from which three sources?',
    options: ['Dividends, share buybacks and changes in the share price', 'Spot moves, roll yield and collateral interest', 'Storage income, insurance premiums and the convenience yield', 'Coupons, the pull to par and roll-down along the curve'],
    answer: 1,
    feedback: { 0: 'Those are the sources of a share’s return.', 2: 'A futures investor does not store the commodity or earn its convenience yield directly; those shape the curve and so the roll yield.', 3: 'Those are a bond’s sources of return.' },
    solution: 'Spot return (the commodity’s price change), roll yield (the futures converging to spot) and the collateral return on the bills held against the position.',
  },
  {
    id: 'f11-ci-k2', type: 'num', kind: 'numerical',
    prompt: `An investor buys a one-year futures contract on a commodity (fictional) at $${k2.f0} when spot is $${k2.s0}, and holds the full notional in bills paying ${pc(k2.rate, 0)}%. A year later spot is $${k2.s1}. What is the total return (%)?`,
    answer: r2((63 / 62.5 - 1 + 0.04) * 100), check: () => (63 / 62.5 - 1 + 0.04) * 100, unit: '%', places: 2, tol: 0.02,
    wrong: [{ value: 5, say: 'That is the spot return alone. The contract cost $62.50, and the collateral earns 4%.' }, { value: 9, say: 'That adds spot and collateral but ignores the 4% roll cost of buying above spot.' }],
    solution: `Excess: 63 ÷ 62.5 − 1 = ${f2((63 / 62.5 - 1) * 100)}% (spot +5%, roll 60 ÷ 62.5 − 1 = −4%). Plus 4% collateral: ${f2((63 / 62.5 - 1 + 0.04) * 100)}%.`,
  },
  {
    id: 'f11-ci-k3', type: 'num', kind: 'numerical',
    prompt: 'An infrastructure project company (fictional) is worth $300 million and owes $200 million of fixed-rate debt. A rise in interest rates lowers the value of its contracted cash flows by 10%, and the debt is unchanged. By what percentage does the equity fall?',
    answer: 30, check: () => (300 * 0.1) / (300 - 200) * 100, unit: '%', places: 0, tol: 0.5,
    wrong: [{ value: 10, say: 'The asset falls 10%, but the debt does not: the whole $30m loss falls on $100m of equity.' }, { value: 15, say: 'The loss is $30m; divide by the equity ($100m), not by the debt ($200m).' }],
    solution: 'The asset loses $30m (10% of $300m). Equity falls from $100m to $70m: −30%. Project debt magnifies the effect of discount rates on the equity.',
  },
  {
    id: 'f11-ci-k4', type: 'mc', kind: 'applied',
    prompt: `Sedge Valley’s indexed payments make the concession worth $${f2(SVD.value)} million at ${pc(SV.rate, 0)}%; unindexed, it would be $${f2(SVD.flat)} million. At ${pc(SV.rate + 0.01, 0)}% the indexed concession falls to $${f2(SVD.at8)} million. A trustee concludes: “Infrastructure is our inflation hedge, so it cannot lose value when inflation rises.” What is wrong with that?`,
    options: ['Nothing: indexed cash flows fix the asset’s market value for good', 'Indexation only starts once the project’s debt has been repaid', 'Higher inflation tends to raise discount rates, lowering the value', 'The payments are indexed to interest rates rather than to inflation'],
    answer: 2,
    feedback: { 0: 'Indexation protects the cash flows’ real value, not the asset’s market value: a one-point higher discount rate costs about 8.6% here.', 1: 'The payments rise every year from year 1; indexation and debt are separate.', 3: 'The payments rise with inflation (2.5% a year assumed), not with interest rates.' },
    solution: `Indexation raises the cash flows if inflation is higher, but discount rates usually rise with inflation and long-duration assets lose value when they do: ${pc(SVD.at8 / SVD.value - 1, 1)}% for a one-point rise. The hedge works over the concession’s life, not month to month.`,
  },
  {
    id: 'f11-ci-k5', type: 'mc', kind: 'conceptual',
    prompt: 'What did Gorton and Rouwenhorst and Erb and Harvey disagree about?',
    options: ['Whether commodity futures had been correlated with shares at all', 'Whether commodity futures should be fully collateralised', 'Whether past returns and the hedge are reliable', 'Whether futures prices converge to spot at delivery'],
    answer: 2,
    feedback: { 0: 'Both papers treat commodities as a diversifier; Gorton and Rouwenhorst found negative correlation with shares.', 1: 'Both measure fully collateralised returns.', 3: 'Convergence at delivery is not in dispute; it is how futures work (F08).' },
    solution: 'Gorton and Rouwenhorst found equity-like returns and a positive link with inflation; Erb and Harvey found that the returns depended on how indices were weighted and on the curves, and that the inflation hedge was inconsistent.',
  },
  {
    id: 'f11-ci-k6', type: 'num', kind: 'numerical',
    prompt: `Using the Sedge Valley concession ($${f0(SV.payment - SV.opex)} million net in year 1, growing ${pc(SV.indexation, 1)}% a year for ${SV.years} years), by what percentage does its value change if the discount rate rises from ${pc(SV.rate, 0)}% to ${pc(SV.rate + 0.01, 0)}%?`,
    answer: r1((SVD.at8 / SVD.value - 1) * 100),
    check: () => { const v = (r) => 20 / (r - 0.025) * (1 - (1.025 / (1 + r)) ** 22); return (v(0.08) / v(0.07) - 1) * 100; }, unit: '%', places: 1, tol: 0.1,
    wrong: [{ value: -1, say: 'A one-point rise in the rate changes a long-dated asset’s value by much more than one per cent: its duration is about nine years.' }, { value: r1((svAt({ rate: SV.rate + 0.01, indexation: 0, costIndexation: 0 }).value / SVD.flat - 1) * 100), say: 'That is the change for the unindexed payments. Keep the 2.5% indexation.' }],
    solution: `At 7%: $${f2(SVD.value)}m; at 8%: $${f2(SVD.at8)}m; change ${pc(SVD.at8 / SVD.value - 1, 1)}%.`,
  },
];
