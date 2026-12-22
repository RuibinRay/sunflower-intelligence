// assess-m1.js — F13 module 1 test: Banks, central banks and insurers (banks-and-bank-runs,
// central-banks-and-monetary-policy, insurance-and-pooling-risk). No hints; full solutions shown on review. Every bank,
// insurer and customer here is fictional and introduced here. Answers come from core/institutions.js or the constants
// below; each `check` is separate hand arithmetic.
import * as N from '../../../core/institutions.js?v=52';

const n = (x, d = 0) => x.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const usd = (x, d = 0) => `${x < 0 ? '−' : ''}$${n(Math.abs(x), d)}`;
const pc = (x, d = 1) => (x * 100).toFixed(d);

// a savings bank's year, $ millions
const SB = { earned: 52, paid: 19, earning: 880, provision: 3, fees: 7, costs: 21, tax: 0.25, equity: 80 };
const sb = N.bankIncome({ interestIncome: SB.earned, interestExpense: SB.paid, provision: SB.provision, fees: SB.fees, costs: SB.costs, taxRate: SB.tax, earningAssets: SB.earning, assets: 1_000, equity: SB.equity });
// a bank that must meet a run without help, $ millions
const RU = { cash: 90, cost: 130, worth: 110, equity: 80, out: 260, discount: 0.30 };
const ruMarked = RU.equity - (RU.cost - RU.worth), ruNeed = RU.out - RU.cash - RU.worth, ruSold = ruNeed / (1 - RU.discount), ruLoss = ruSold - ruNeed;
const ruLeft = N.fireSale({ withdrawals: RU.out, layers: [{ name: 'cash', cash: RU.cash }, { name: 'bonds', cash: RU.worth, loss: RU.cost - RU.worth }], discount: RU.discount, loans: 700, equity: RU.equity, unrealised: RU.cost - RU.worth }).markedEquity;
const ruBreak = N.breakingDiscount({ need: ruNeed, equity: ruMarked });
// five banks: cash, bonds at cost, bonds today, uninsured deposits, $ millions
const FIVE = [['V', 40, 90, 75, 110], ['W', 25, 120, 96, 130], ['X', 60, 50, 48, 100], ['Y', 15, 200, 170, 190], ['Z', 80, 30, 29, 140]];
const fiveCan = FIVE.map(([, cash, , today, out], i) => (cash + today >= out ? i : -1)).filter((i) => i >= 0);
// a Taylor rule, percent in and percent out
const TY = { inflation: 3.8, gap: -1, neutral: 1, target: 2, drop: 1.2 };
const tyRate = N.taylor(TY), tyCut = tyRate - N.taylor({ ...TY, inflation: TY.inflation - TY.drop });
// a bank whose income should not move with rates, $ millions
const PT = { loans: 500, savings: 640, other: 130 };
const ptShare = (PT.loans - PT.other) / PT.savings;
// overnight money
const ON = { reserves: 3.40, repo: 3.25, discount: 3.50, lend: 3.30, borrow: 3.32 };
// a central bank sells bonds
const SELL = 30;
// cover for a workshop
const WK = { p: 0.016, claim: 42_500, expenses: 0.27, margin: 0.05 };
const wkCost = WK.p * WK.claim, wkPremium = N.grossPremium({ expected: wkCost, expenseRatio: WK.expenses, marginRatio: WK.margin });
// a travel insurer's year, $ millions
const TI = { premiums: 30, claims: 22.5, expenses: 8.1, investment: 2 };
const ti = N.combinedRatio({ premiums: TI.premiums, losses: TI.claims, expenses: TI.expenses, investment: TI.investment });
// a print shop's claim
const PS = { loss: 36_000, value: 150_000, clause: 0.8, insured: 90_000, deductible: 1_000 };
const ps = N.claimPayment(PS), psOther = (PS.loss - PS.deductible) * ps.scale;

export const items = [
  {
    id: 'f13-m1-1', lesson: 'banks-and-bank-runs', type: 'steps', kind: 'numerical',
    prompt: `Last year a savings bank (fictional) earned ${usd(SB.earned)} million of interest and paid ${usd(SB.paid)} million. It set aside ${usd(SB.provision)} million for loans that may not be repaid, earned ${usd(SB.fees)} million of fees and spent ${usd(SB.costs)} million on running costs. Tax is ${pc(SB.tax, 0)}% of profit. Over the year its earning assets averaged ${usd(SB.earning)} million and its equity ${usd(SB.equity)} million.`,
    steps: [
      { id: 'f13-m1-1a', type: 'num', kind: 'numerical', prompt: 'What was its net interest margin, in percent to two decimal places?',
        answer: sb.nim * 100, check: () => (33 / 880) * 100, unit: '%', places: 2, tol: 0.011,
        wrong: [
          { value: SB.earned / SB.earning * 100, say: 'That uses interest earned alone. Take off the interest paid to depositors and other lenders first.' },
          { value: (SB.earned - SB.paid - SB.provision) / SB.earning * 100, say: 'That also takes off the provision for loan losses. The net interest margin stops at interest earned less interest paid.' },
        ] },
      { id: 'f13-m1-1b', type: 'num', kind: 'numerical', prompt: 'What was its return on equity, in percent?',
        answer: sb.roe * 100, check: () => (52 - 19 - 3 + 7 - 21) * 0.75 / 80 * 100, unit: '%', places: 1, tol: 0.11,
        wrong: [
          { value: sb.preTax / SB.equity * 100, say: 'That is before tax. Return on equity uses net income.' },
          { value: sb.netIncome / SB.earning * 100, tol: 0.02, say: 'That divides net income by earning assets. Return on equity divides it by the owners’ money.' },
        ] },
    ],
    solution: `Net interest income = ${SB.earned} − ${SB.paid} = ${usd(sb.nii)} million, and ${sb.nii} ÷ ${SB.earning} = ${pc(sb.nim, 2)}%. Profit before tax = ${sb.nii} − ${SB.provision} + ${SB.fees} − ${SB.costs} = ${usd(sb.preTax)} million; after ${pc(SB.tax, 0)}% tax, ${usd(sb.netIncome)} million. Return on equity = ${sb.netIncome} ÷ ${SB.equity} = ${pc(sb.roe, 1)}%.`,
  },
  {
    id: 'f13-m1-2', lesson: 'banks-and-bank-runs', type: 'steps', kind: 'applied',
    prompt: `Depositors take ${usd(RU.out)} million out of a bank (fictional) in two days. It has ${usd(RU.cash)} million of reserves and bonds that cost ${usd(RU.cost)} million and are worth ${usd(RU.worth)} million today; none are pledged. Its published equity of ${usd(RU.equity)} million still shows the bonds at cost. It cannot borrow, so it uses its reserves, then sells the bonds, then sells loans. Ignore tax.`,
    steps: [
      { id: 'f13-m1-2a', type: 'num', kind: 'applied', prompt: 'How much must it raise from selling loans, in $ millions?',
        answer: ruNeed, check: () => 260 - 90 - 110, unit: '$ million', places: 0, tol: 0.5,
        wrong: [
          { value: RU.out - RU.cash - RU.cost, say: 'That counts the bonds at cost. A sale today brings in only what they are worth today.' },
          { value: RU.out - RU.cash, say: 'Reserves are not its only liquid asset. The bonds are sold before the loans.' },
        ] },
      { id: 'f13-m1-2b', type: 'num', kind: 'applied', prompt: `Loans sell at ${pc(RU.discount, 0)}% below book value. With every loss counted, how much equity is left once everyone has been paid, in $ millions to one decimal place?`,
        answer: ruLeft, check: () => 60 - (60 / 0.7 - 60), unit: '$ million', places: 1, tol: 0.35,
        wrong: [
          { value: ruMarked - RU.discount * ruNeed, say: `That takes ${pc(RU.discount, 0)}% of the cash raised. The discount applies to the loans sold, and more loans than that must go to raise the cash.` },
          { value: RU.equity - ruLoss, say: 'The loss on the loans is right, but the loss on the bonds is missing. The published equity does not show it yet.' },
        ] },
      { id: 'f13-m1-2c', type: 'num', kind: 'applied', prompt: 'At what discount on the loans would no equity be left at all, in percent?',
        answer: ruBreak * 100, check: () => 60 / (60 + 60) * 100, unit: '%', places: 1, tol: 0.5,
        wrong: [
          { value: RU.equity / (RU.equity + ruNeed) * 100, say: 'That starts from the published equity. The bonds’ loss has to come off first.' },
        ] },
    ],
    solution: `Reserves and bonds raise ${RU.cash} + ${RU.worth} = ${usd(RU.cash + RU.worth)} million, so loans must raise ${usd(ruNeed)} million. Equity with the bonds at today’s price is ${RU.equity} − ${RU.cost - RU.worth} = ${usd(ruMarked)} million. At a ${pc(RU.discount, 0)}% discount the bank sells ${ruNeed} ÷ ${n(1 - RU.discount, 2)} = ${usd(ruSold, 1)} million of loans and loses ${usd(ruLoss, 1)} million, which leaves ${usd(ruLeft, 1)} million. Equity runs out at ${ruMarked} ÷ (${ruMarked} + ${ruNeed}) = ${pc(ruBreak, 0)}%.`,
  },
  {
    id: 'f13-m1-3', lesson: 'banks-and-bank-runs', type: 'mc', kind: 'conceptual',
    prompt: 'A bank (fictional) has sound loans and assets worth more than its debts. A rumour empties a third of its deposit accounts in a day. The central bank lends it enough, against its loans, to pay everyone who asks, so it sells nothing. What did the central bank’s loan do?',
    options: [
      'It made an insolvent bank solvent by adding to its capital',
      'It kept a shortage of cash from turning into losses',
      'It insured the deposits that stayed, so that nobody had a reason to leave',
      'It took the risk of the bank’s borrowers off its balance sheet for good',
    ],
    answer: 1,
    feedback: {
      0: 'The bank was solvent already, and a loan adds as much to its debts as to its cash. It adds nothing to capital.',
      2: 'A loan to the bank gives depositors no guarantee. They may well feel calmer, but deposit insurance is a separate promise.',
      3: 'The loans were pledged, not sold. If a borrower fails to pay, the bank still bears the loss.',
    },
    solution: 'The bank was solvent but illiquid. Left alone it would have had to sell loans in a hurry at low prices, and those losses could have made it insolvent. Borrowing against good assets fills the gap in cash and leaves its equity as it was. The same loan to a bank whose assets were worth less than its debts would only have put off the end.',
  },
  {
    id: 'f13-m1-4', lesson: 'banks-and-bank-runs', type: 'rows', kind: 'applied',
    prompt: 'Which of these banks (fictional) could pay all their uninsured depositors from cash and bonds alone, without borrowing or selling loans? No bonds are pledged, and any sale is at today’s price. Select every such row.',
    data: { table: { head: ['Bank', 'Cash', 'Bonds at cost', 'Bonds at today’s price', 'Uninsured deposits'], align: ['l', 'r', 'r', 'r', 'r'], index: 0, caption: 'Five banks, $ millions', rows: FIVE.map(([k, ...v]) => [k, ...v.map((x) => n(x))]) } },
    answer: fiveCan,
    feedback: {
      1: `W has ${FIVE[1][1]} + ${FIVE[1][3]} = ${FIVE[1][1] + FIVE[1][3]}, less than ${FIVE[1][4]}. It would pass only if its bonds could be sold for what they cost.`,
      3: `Y has ${FIVE[3][1]} + ${FIVE[3][3]} = ${FIVE[3][1] + FIVE[3][3]}, just short of ${FIVE[3][4]}. Its bonds have lost too much value.`,
      4: `Z holds the most cash, but ${FIVE[4][1]} + ${FIVE[4][3]} = ${FIVE[4][1] + FIVE[4][3]} against ${FIVE[4][4]} of uninsured deposits.`,
    },
    solution: `Add cash and bonds at today’s price: V ${FIVE[0][1] + FIVE[0][3]} against ${FIVE[0][4]}, X ${FIVE[2][1] + FIVE[2][3]} against ${FIVE[2][4]}: both can pay. W, Y and Z cannot. W and Y look safe if the bonds are read at cost, which is the figure that no buyer will pay.`,
  },
  {
    id: 'f13-m1-5', lesson: 'central-banks-and-monetary-policy', type: 'steps', kind: 'numerical',
    prompt: `In a fictional economy inflation is ${TY.inflation}%, the target is ${TY.target}%, output is ${n(-TY.gap, 1)}% below the level it can sustain, and the neutral real rate is put at ${n(TY.neutral, 1)}%. Use the Taylor rule with weights of 0.5 on both gaps.`,
    steps: [
      { id: 'f13-m1-5a', type: 'num', kind: 'numerical', prompt: 'What policy rate does the rule give, in percent?',
        answer: tyRate, check: () => 1 + 3.8 + 0.5 * 1.8 - 0.5, unit: '%', places: 2, tol: 0.02,
        wrong: [
          { value: N.taylor({ ...TY, gap: -TY.gap }), say: 'Output is below its sustainable level, so the output gap is negative and lowers the rate.' },
          { value: tyRate - TY.inflation, say: 'That leaves out inflation itself. It enters the rule twice: once in full, and once as half of the excess over target.' },
        ] },
      { id: 'f13-m1-5b', type: 'num', kind: 'numerical', prompt: `If inflation were ${n(TY.drop, 1)} points lower and nothing else changed, by how many percentage points would the rule’s rate be lower?`,
        answer: tyCut, check: () => 1.5 * 1.2, unit: 'points', places: 2, tol: 0.02,
        wrong: [
          { value: TY.drop, say: 'That only keeps the real rate where it was. The rule also takes off half of the change in the gap between inflation and target.' },
          { value: 0.5 * TY.drop, say: 'That is the half-weight on the inflation gap alone. Inflation also enters in full.' },
        ] },
    ],
    solution: `Rate = ${n(TY.neutral, 1)} + ${TY.inflation} + 0.5 × (${TY.inflation} − ${TY.target}) + 0.5 × (−${n(-TY.gap, 1)}) = ${n(tyRate, 2)}%. Each point of inflation moves the rule by 1.5 points, so ${n(TY.drop, 1)} points less inflation lowers it by ${n(tyCut, 1)}. The first answer depends on a neutral rate that nobody can observe; the second does not.`,
  },
  {
    id: 'f13-m1-6', lesson: 'central-banks-and-monetary-policy', type: 'mc', kind: 'conceptual',
    prompt: `In a system with ample reserves (fictional rates), the central bank pays banks ${n(ON.reserves, 2)}% on reserves, pays money market funds ${n(ON.repo, 2)}% at its overnight reverse repo, and lends to banks at ${n(ON.discount, 2)}%. A bank with plenty of spare reserves can lend to another bank overnight at ${n(ON.lend, 2)}%, or borrow from a money market fund at ${n(ON.borrow, 2)}%. Looking only at the interest, what should it do?`,
    options: [
      `Lend its spare reserves to the other bank at ${n(ON.lend, 2)}%`,
      'Neither, because it has more reserves than it needs',
      'Borrow from the fund, and leave the money at the central bank',
      `Borrow from the central bank at ${n(ON.discount, 2)}% and lend to the other bank`,
    ],
    answer: 2,
    feedback: {
      0: `The same money earns ${n(ON.reserves, 2)}% at the central bank, which is also the safer borrower.`,
      1: `Having plenty is no reason to refuse a gain. Money borrowed at ${n(ON.borrow, 2)}% earns ${n(ON.reserves, 2)}% on reserve.`,
      3: `It would pay ${n(ON.discount, 2)}% and receive ${n(ON.lend, 2)}%, a loss on every dollar.`,
    },
    solution: `Borrowing at ${n(ON.borrow, 2)}% and earning ${n(ON.reserves, 2)}% on reserves gains ${n(ON.reserves - ON.borrow, 2)} of a point. When many banks do this they bid up the rate that funds receive, which pulls the market rate towards the rate on reserves. The central bank steers the market with the rates it sets, without having to make reserves scarce.`,
  },
  {
    id: 'f13-m1-7', lesson: 'central-banks-and-monetary-policy', type: 'num', kind: 'numerical',
    prompt: `A bank (fictional) has ${usd(PT.loans)} million of loans whose rates move in full with the policy rate. It is funded by ${usd(PT.savings)} million of savings and ${usd(PT.other)} million of other debts whose rates also move in full; its remaining assets and debts have fixed rates. What share of a change in the policy rate would it have to pass on to savers for its net interest income to stay the same whichever way rates move? Answer in percent, to one decimal place.`,
    answer: ptShare * 100, check: () => 370 / 640 * 100, unit: '%', places: 1, tol: 0.35,
    wrong: [
      { value: PT.loans / PT.savings * 100, say: `That leaves out the ${usd(PT.other)} million of other debts, which also cost more when rates rise.` },
      { value: PT.loans / (PT.savings + PT.other) * 100, say: 'That spreads the change over both kinds of debt. The other debts already move in full; only the savings rate is the bank’s to choose.' },
    ],
    solution: `Income is unchanged when the assets that reprice equal the debts that reprice, with savings counted at the share passed on: ${PT.loans} = ${PT.other} + share × ${PT.savings}. Share = ${PT.loans - PT.other} ÷ ${PT.savings} = ${pc(ptShare, 1)}%. If savers get less than that, the bank gains when rates rise and loses when they fall.`,
  },
  {
    id: 'f13-m1-8', lesson: 'central-banks-and-monetary-policy', type: 'fill', kind: 'conceptual',
    prompt: `A central bank reverses some of its bond purchases: it sells ${usd(SELL)} million of Treasury bonds to a pension fund, which pays from its account at a commercial bank (all fictional). Complete the description of what happens at that moment.`,
    text: 'The fund’s deposit at the commercial bank [[0]]. The commercial bank’s balance at the central bank [[1]]. The commercial bank’s equity [[2]], and as a share of its assets that equity [[3]].',
    blanks: [
      { options: ['stays the same', 'falls', 'rises'], answer: 1 },
      { options: ['falls', 'rises', 'stays the same'], answer: 0 },
      { options: ['falls', 'rises', 'stays the same'], answer: 2 },
      { options: ['rises', 'stays the same', 'falls'], answer: 0 },
    ],
    solution: `It is the purchase run backwards. The fund swaps ${usd(SELL)} million of deposit for bonds. Its bank pays the central bank with reserves, so the bank’s assets and its debts both fall by ${usd(SELL)} million. Its equity has not changed, but it is now a larger share of a smaller balance sheet.`,
  },
  {
    id: 'f13-m1-9', lesson: 'insurance-and-pooling-risk', type: 'num', kind: 'numerical',
    prompt: `An insurer (fictional) covers workshops against flooding. Each has a ${pc(WK.p, 1)}% chance of one claim a year, on which the insurer pays an average of ${usd(WK.claim)} after the deductible. Expenses take ${pc(WK.expenses, 0)}% of each premium and the insurer wants a margin of ${pc(WK.margin, 0)}% of the premium. Ignoring investment income, what premium should it charge, in dollars?`,
    answer: wkPremium, check: () => 680 / 0.68, unit: '$', places: 0, tol: 2,
    wrong: [
      { value: wkCost * (1 + WK.expenses + WK.margin), say: 'That adds the percentages to the claim cost. They are shares of the premium, so divide by what is left of it for claims.' },
      { value: wkCost / (1 - WK.expenses), say: 'That covers claims and expenses but leaves no margin.' },
      { value: wkCost, say: 'That is the average claim cost alone. The premium must also pay expenses and the margin.' },
    ],
    solution: `Average claim cost = ${pc(WK.p, 1)}% × ${n(WK.claim)} = ${usd(wkCost)}. Claims can take 1 − ${n(WK.expenses, 2)} − ${n(WK.margin, 2)} = ${n(1 - WK.expenses - WK.margin, 2)} of the premium, so the premium is ${n(wkCost)} ÷ ${n(1 - WK.expenses - WK.margin, 2)} = ${usd(wkPremium)}.`,
  },
  {
    id: 'f13-m1-10', lesson: 'insurance-and-pooling-risk', type: 'steps', kind: 'applied',
    prompt: `A travel insurer (fictional) earned ${usd(TI.premiums)} million of premiums last year. Claims cost ${usd(TI.claims, 1)} million, expenses were ${usd(TI.expenses, 1)} million, and its investments earned ${usd(TI.investment, 1)} million. Ignore tax.`,
    steps: [
      { id: 'f13-m1-10a', type: 'num', kind: 'applied', prompt: 'What was its combined ratio, in percent?',
        answer: ti.combined * 100, check: () => 30.6 / 30 * 100, unit: '%', places: 1, tol: 0.15,
        wrong: [
          { value: ti.claims * 100, say: 'That is the claims ratio alone. Add the expense ratio.' },
          { value: (TI.claims + TI.expenses - TI.investment) / TI.premiums * 100, say: 'The combined ratio leaves investment income out on purpose, so that it judges the insurance business alone.' },
        ] },
      { id: 'f13-m1-10b', type: 'mc', kind: 'conceptual', prompt: 'Which reading of the year is right?',
        options: ['It lost money on insurance and made a profit overall', 'It lost money overall, so its capital fell', 'It made money on insurance and on its investments', 'It is insolvent, because claims and expenses were more than premiums'],
        answer: 0,
        feedback: {
          1: 'The loss on insurance was smaller than the investment income, so the year ended in profit.',
          2: 'Claims and expenses together were more than the premiums, so insuring lost money.',
          3: 'Insolvency compares everything owned with everything owed. One year’s ratio says little about that, and here the year made a profit.',
        } },
    ],
    solution: `Combined ratio = (${n(TI.claims, 1)} + ${n(TI.expenses, 1)}) ÷ ${TI.premiums} = ${pc(ti.combined, 0)}%. Insurance lost ${usd(-ti.underwriting, 1)} million; with ${usd(TI.investment, 1)} million of investment income the insurer made ${usd(ti.result, 1)} million. Premiums come in before claims go out, and the money earns a return in between.`,
  },
  {
    id: 'f13-m1-11', lesson: 'insurance-and-pooling-risk', type: 'num', kind: 'applied',
    prompt: `A print shop’s equipment (fictional) is worth ${usd(PS.value)} and insured for ${usd(PS.insured)}. The policy has an ${pc(PS.clause, 0)}% coinsurance clause and a ${usd(PS.deductible)} deductible. Its terms say: multiply the loss by the insurance carried ÷ the insurance required (never more than 1), then subtract the deductible; the payment cannot exceed the sum insured. A burst pipe causes a loss of ${usd(PS.loss)}. What does the insurer pay, in dollars?`,
    answer: ps.payment, check: () => 36_000 * 90 / 120 - 1_000, unit: '$', places: 0, tol: 1,
    wrong: [
      { value: psOther, say: 'That takes the deductible off before scaling. This policy scales the loss first.' },
      { value: PS.loss - PS.deductible, say: 'That ignores the coinsurance clause. The shop carried less insurance than the clause requires.' },
      { value: PS.loss * PS.insured / PS.value - PS.deductible, say: `That compares the sum insured with the full value. The clause asks for only ${pc(PS.clause, 0)}% of the value.` },
      { value: PS.loss * PS.clause - PS.deductible, say: `An ${pc(PS.clause, 0)}% clause does not mean that the insurer pays ${pc(PS.clause, 0)}% of a loss. It sets how much insurance the shop had to carry.` },
    ],
    solution: `Insurance required = ${pc(PS.clause, 0)}% × ${n(PS.value)} = ${usd(ps.required)}. Carried ÷ required = ${n(PS.insured)} ÷ ${n(ps.required)} = ${n(ps.scale, 2)}. The loss counts as ${n(PS.loss)} × ${n(ps.scale, 2)} = ${usd(PS.loss * ps.scale)}; less the deductible, the insurer pays ${usd(ps.payment)} and the shop bears ${usd(ps.borne)}. A policy that took the deductible off first would pay ${usd(psOther)}.`,
  },
  {
    id: 'f13-m1-12', lesson: 'insurance-and-pooling-risk', type: 'classify', kind: 'conceptual',
    prompt: 'Is each of these adverse selection, moral hazard, or neither?',
    categories: ['Adverse selection', 'Moral hazard', 'Neither'],
    items: [
      'After buying phone insurance, a customer stops using a protective case',
      'People who already know that illness runs in their family are the likeliest to buy a health policy that asks no questions',
      'A hailstorm damages four thousand insured cars in one afternoon',
      'A shop owner who knows that the roof is failing buys cover without telling the insurer',
      'A firm drops its night guard once theft is fully covered',
    ],
    answer: [1, 0, 2, 0, 1],
    feedback: { 2: 'Nobody chose this policy because of a hidden risk, and nobody became less careful. The losses share a cause, which is a different problem for the insurer.' },
    solution: 'Adverse selection comes from hidden risk, before the policy is bought: the family history and the failing roof were known to the buyer and not to the insurer. Moral hazard is changed behaviour once somebody else bears the loss: no case, no guard. The hailstorm is neither. It is a set of linked losses, which pooling on its own does not remove.',
  },
];
