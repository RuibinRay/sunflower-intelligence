// assess-diagnostic.js — F11 diagnostic: ten short items across the four modules, used to suggest where to start. No
// hints. Every fund, company and figure here is fictional and introduced here.

const pc = (x, d = 1) => (x * 100).toFixed(d);
const f2 = (x) => x.toFixed(2);

// a fund with no preferred return
const NP = { paid: 250, dist: 400, carry: 0.2 };
const npNet = (NP.dist - NP.carry * (NP.dist - NP.paid)) / NP.paid;
// a buyout’s EBITDA growth, valued at the entry multiple
const EB = { m0: 8, e0: 25, m1: 9, e1: 40 };
const ebGrowth = (EB.e1 - EB.e0) * EB.m0;
// a venture round
const VR = { money: 6, pre: 18 };
const vrStake = VR.money / (VR.pre + VR.money);
// expected loss on a loan book
const EL = { pd: 0.025, recovery: 0.6 };
const elLoss = EL.pd * (1 - EL.recovery);
// a warehouse valued on its cap rate
const WH = { noi: 2.6, cap: 0.052 };
const whValue = WH.noi / WH.cap;

export const items = [
  {
    id: 'f11-dg-1', lesson: 'what-makes-an-investment-alternative', type: 'multi', kind: 'conceptual',
    prompt: 'Which of these make an investor better able to hold illiquid assets? Select all that apply.',
    options: [
      'A long horizon with no large payments due in the next few years',
      'Spending that its liquid assets could cover for several years',
      'A lender who can demand repayment if the portfolio’s value falls',
      'Members who may withdraw their money at short notice',
    ],
    answer: [0, 1],
    feedback: {
      2: 'A lender who can call its loan in a fall could force sales of illiquid assets at the worst time.',
      3: 'Money that can leave at short notice must be held in assets that can be sold at short notice.',
    },
    solution: 'Illiquid assets suit investors who will not be forced to sell: a long horizon, predictable outflows covered by liquid assets, and no claims that can be called in a crisis. Those who might need cash suddenly would sell illiquid assets at a discount when it hurts most.',
  },
  {
    id: 'f11-dg-2', lesson: 'fund-structures-fees-and-carry', type: 'num', kind: 'numerical',
    prompt: `A fund (fictional) with no preferred return takes ${pc(NP.carry, 0)}% of the fund’s profit as carried interest. Its LPs paid in $${NP.paid} million and it distributed $${NP.dist} million before carry. What multiple of their money do the LPs receive after carry (×, 2 decimals)?`,
    answer: Math.round(npNet * 100) / 100, check: () => (400 - 0.2 * 150) / 250, unit: '×', places: 2, tol: 0.005,
    wrong: [
      { value: NP.dist / NP.paid, say: 'That is before carry. The GP takes 20% of the $150 million profit.' },
      { value: Math.round(NP.dist * (1 - NP.carry) / NP.paid * 100) / 100, say: 'Carry is a share of the profit, not of everything distributed: the LPs’ capital comes back first.' },
    ],
    solution: `Profit = ${NP.dist} − ${NP.paid} = $${NP.dist - NP.paid} million; carry = ${pc(NP.carry, 0)}% × ${NP.dist - NP.paid} = $${NP.carry * (NP.dist - NP.paid)} million. The LPs receive ${NP.dist} − ${NP.carry * (NP.dist - NP.paid)} = $${NP.dist - NP.carry * (NP.dist - NP.paid)} million, ${f2(npNet)}× their money.`,
  },
  {
    id: 'f11-dg-3', lesson: 'measuring-private-returns', type: 'mc', kind: 'conceptual',
    prompt: 'Two funds of the same year: Fund A has an IRR of 35% and a TVPI of 1.3×; Fund B has an IRR of 14% and a TVPI of 2.4×. What best explains the difference?',
    options: [
      'Fund A is better, because the IRR is what investors actually earn',
      'Fund B charges lower fees',
      'A made a small gain fast; B made far more money over longer',
      'Fund A still holds companies that will lift its TVPI above Fund B’s',
    ],
    answer: 2,
    feedback: {
      0: 'An IRR is a rate on the money while it is invested; a high rate on a short, small investment can leave investors with less money than a lower rate for longer.',
      1: 'Fees affect both measures; they don’t explain one fund leading on IRR and the other on TVPI.',
      3: 'Nothing here says so; a TVPI already includes the value still held.',
    },
    solution: 'The IRR rewards speed; the TVPI counts the money. A quick small gain gives a high IRR on a low multiple; a long-held big gain gives a modest IRR on a high multiple. Read both, with the time the money was invested.',
  },
  {
    id: 'f11-dg-4', lesson: 'private-equity', type: 'num', kind: 'applied',
    prompt: `A sponsor bought a company (fictional) at ${EB.m0} times EBITDA of $${EB.e0} million and sold it at ${EB.m1} times EBITDA of $${EB.e1} million. In the value bridge, how much of the gain comes from EBITDA growth ($ millions)?`,
    answer: ebGrowth, check: () => (40 - 25) * 8, unit: '$ million', places: 0, tol: 0.5,
    wrong: [
      { value: (EB.e1 - EB.e0) * EB.m1, say: 'The bridge values EBITDA growth at the entry multiple; the multiple’s rise is counted separately, on the exit EBITDA.' },
      { value: (EB.m1 - EB.m0) * EB.e1, say: 'That is the gain from the higher multiple.' },
    ],
    solution: `EBITDA growth × entry multiple = (${EB.e1} − ${EB.e0}) × ${EB.m0} = $${ebGrowth} million. The multiple’s rise adds (${EB.m1} − ${EB.m0}) × ${EB.e1} = $${(EB.m1 - EB.m0) * EB.e1} million, and any fall in net debt adds the rest.`,
  },
  {
    id: 'f11-dg-5', lesson: 'venture-capital', type: 'num', kind: 'numerical',
    prompt: `A start-up (fictional) raises $${VR.money} million at a pre-money valuation of $${VR.pre} million. What share of the company does the new investor own after the round (%)?`,
    answer: Math.round(vrStake * 1000) / 10, check: () => 6 / 24 * 100, unit: '%', places: 1, tol: 0.05,
    wrong: [{ value: Math.round(VR.money / VR.pre * 1000) / 10, say: 'Divide by the post-money valuation, which includes the new money: 18 + 6 = $24 million.' }],
    solution: `Post-money = ${VR.pre} + ${VR.money} = $${VR.pre + VR.money} million; the investor owns ${VR.money} ÷ ${VR.pre + VR.money} = ${pc(vrStake)}%.`,
  },
  {
    id: 'f11-dg-6', lesson: 'private-credit', type: 'num', kind: 'numerical',
    prompt: `A lender (fictional) expects ${pc(EL.pd)}% of its loans to default each year and to recover ${pc(EL.recovery, 0)}% of what defaulted borrowers owe. What is its expected loss a year (% of the loans)?`,
    answer: Math.round(elLoss * 1e4) / 100, check: () => 2.5 * 0.4, unit: '%', places: 2, tol: 0.005,
    wrong: [
      { value: Math.round(EL.pd * EL.recovery * 1e4) / 100, say: 'That multiplies by the recovery rate. The loss is the part not recovered: 1 − 60% = 40%.' },
      { value: EL.pd * 100, say: 'That assumes nothing is recovered.' },
    ],
    solution: `Expected loss = probability of default × loss given default = ${pc(EL.pd)}% × (1 − ${pc(EL.recovery, 0)}%) = ${pc(elLoss, 2)}% a year.`,
  },
  {
    id: 'f11-dg-7', lesson: 'hedge-fund-strategies', type: 'mc', kind: 'numerical',
    prompt: 'A hedge fund (fictional) holds long positions worth 120% of its capital and short positions worth 45%. What are its net and gross exposures?',
    options: ['165% net, 75% gross', '75% net, 165% gross', '120% net, 45% gross', '75% net, 120% gross'],
    answer: 1,
    feedback: {
      0: 'Net exposure is longs less shorts; gross is longs plus shorts.',
      2: 'Those are the long and short books themselves.',
      3: 'Gross exposure adds the shorts to the longs.',
    },
    solution: 'Net = 120% − 45% = 75%, which drives the fund’s market exposure; gross = 120% + 45% = 165%, which measures how much is at risk if the longs and shorts move against each other.',
  },
  {
    id: 'f11-dg-8', lesson: 'real-estate', type: 'num', kind: 'numerical',
    prompt: `A warehouse (fictional) is expected to earn net operating income of $${f2(WH.noi)} million next year. Buyers of similar warehouses accept an initial yield (cap rate) of ${pc(WH.cap)}%. What price does that imply ($ millions)?`,
    answer: Math.round(whValue * 10) / 10, check: () => 2.6 / 0.052, unit: '$ million', places: 1, tol: 0.05,
    wrong: [{ value: Math.round(WH.noi * WH.cap * 100 * 100) / 100, say: 'Divide the NOI by the cap rate: value = NOI ÷ cap rate.' }],
    solution: `Value = NOI ÷ cap rate = ${f2(WH.noi)} ÷ ${f2(WH.cap)} = $${whValue.toFixed(1)} million.`,
  },
  {
    id: 'f11-dg-9', lesson: 'smoothed-returns-and-biases', type: 'mc', kind: 'conceptual',
    prompt: 'A private fund’s reported quarterly returns have a first-order autocorrelation of 0.7. What is most likely true?',
    options: [
      'Its manager has an unusual skill at timing the market',
      'Its returns are about to reverse, as smoothed returns always do',
      'Its long-run average return is overstated by about 70%',
      'Its reported volatility understates the risk of its assets',
    ],
    answer: 3,
    feedback: {
      0: 'Timing skill would not make one quarter’s reported return predict the next.',
      1: 'Positive autocorrelation means returns persist, not reverse.',
      2: 'Smoothing changes when returns are reported, not their long-run average.',
    },
    solution: 'Strong positive autocorrelation is the mark of smoothing: each report carries over part of the last. Smoothed returns understate volatility and correlation with markets, so the fund is riskier than its reported figures show.',
  },
  {
    id: 'f11-dg-10', lesson: 'due-diligence-and-allocation', type: 'mc', kind: 'applied',
    prompt: 'A foundation (fictional) with no private equity wants 10% of its assets in it, and this year commits an amount equal to 10% of its assets to buyout funds. Why will its private-equity weight probably stay well below 10%?',
    options: [
      'Buyout funds always lose money in their first years',
      'Only part of a commitment is called in any year, and the funds start returning capital before the last of it is called',
      'The managers can refuse to call more than half a commitment',
      'Commitments are counted at cost, so they never show any gains',
    ],
    answer: 1,
    feedback: {
      0: 'The early dip comes from fees and the timing of calls, not certain losses; it is not why the weight falls short.',
      2: 'Managers call commitments as they invest; there is no such rule.',
      3: 'Fund investments are valued at NAV, which includes gains.',
    },
    solution: 'A commitment is called over several years, and early investments are sold and distributed while later ones are still being made. The NAV of one commitment typically peaks well below the commitment, so reaching a target means committing more than the target and doing it every year.',
  },
];

export const route = [{ module: 2, ifAtLeast: 0.8 }, { module: 3, ifAtLeast: 0.8 }, { module: 4, ifAtLeast: 0.8 }];
