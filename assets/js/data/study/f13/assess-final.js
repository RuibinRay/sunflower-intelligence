// assess-final.js — F13 final assessment: 22 items, two from each of the 11 lessons, with no hints; full solutions shown
// on review. Every bank, insurer, fund, dealer and person here is fictional and introduced here. Bank rules are the
// course’s simple rulebook; US legal items describe the rules as in force in December 2026, for teaching. Answers come
// from core/institutions.js or the constants below; each `check` is separate hand arithmetic.
import * as N from '../../../core/institutions.js?v=51';

const n = (x, d = 0) => x.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const usd = (x, d = 0) => `${x < 0 ? '−' : ''}$${n(Math.abs(x), d)}`;
const pc = (x, d = 1) => (x * 100).toFixed(d);

// how large a run a bank can pay for, $ millions
const MX = { liquid: 140, equity: 45, discount: 0.25 };
const mxLoans = MX.equity * (1 - MX.discount) / MX.discount, mx = N.breakingRun(MX);
// one bill, two rates
const BL = { face: 1_000, before: 0.055, after: 0.048 };
const blOld = N.billPrice({ face: BL.face, rate: BL.before }), blNew = N.billPrice({ face: BL.face, rate: BL.after });
// linked policies
const LK = { sd: 8_000, rho: 0.04 };
const lkFloor = LK.sd * Math.sqrt(LK.rho);
// sprinklers
const SP = { cost: 300, before: 0.04, after: 0.015, loss: 60_000 };
const sp = N.preventionGain({ dp: SP.before - SP.after, severity: SP.loss, deductible: 5_000, cost: SP.cost });
// a sale filled inside the quote
const SI = { bid: 18.40, ask: 18.46, fill: 18.41, shares: 700 };
const siMid = (SI.bid + SI.ask) / 2, siCost = SI.shares * (siMid - SI.fill);
// forty rules tried
const RT = { rules: 40, chance: 0.05 };
const rtAny = N.luck({ n: RT.rules, p: RT.chance }).atLeastOne;
// a coin toss
const CO = { loss: 60, lambda: 1.8, power: 0.88 };
const coWin = CO.loss * CO.lambda ** (1 / CO.power);
// three banks, $ millions
const CX = { capital: { J: 8, K: 5, L: 10 }, jk: 12, jl: 10, kl: 8, lgd: 0.5, own: 13 };
const cx = N.cascade({ capital: CX.capital, claims: [{ lender: 'K', borrower: 'J', amount: CX.jk }, { lender: 'L', borrower: 'J', amount: CX.jl }, { lender: 'L', borrower: 'K', amount: CX.kl }], lgd: CX.lgd, first: 'J' });
const cxFirst = CX.lgd * CX.jl, cxLeft = CX.capital.L - cx.losses.L;
// euros bought early
const EU = { bill: 90_000, rate: 0.03, T: 0.5, ask: 1.1040 };
const euNow = EU.bill / (1 + EU.rate * EU.T), euPay = euNow * EU.ask;
// Canadian dollars in a year
const CA = { spot: 1.36, us: 0.045, ca: 0.03 };
const caLater = N.uipSpot({ spot: CA.spot, rQuote: CA.ca, rBase: CA.us, T: 1 });
// the price of more capital
const KC = { points: 0.02, equity: 0.10, debt: 0.048, tax: 0.25 };
const kcDebt = KC.debt * (1 - KC.tax), kcRise = KC.points * (KC.equity - kcDebt);
// five banks against two ratios, $ millions: CET1, risk-weighted assets, total assets
const TB = [['A', 50, 600, 1_500], ['B', 40, 500, 1_600], ['C', 66, 1_000, 1_100], ['D', 84, 1_100, 2_400], ['E', 21, 280, 720]];
const tbOk = TB.map(([, c, w, a], i) => (c / w >= 0.07 && c / a >= 0.03 ? i : -1)).filter((i) => i >= 0);
const tbSay = (i) => `${n(TB[i][1] / TB[i][2] * 100, 1)}% of risk-weighted assets and ${n(TB[i][1] / TB[i][3] * 100, 1)}% of all assets`;

export const items = [
  {
    id: 'f13-fn-1', lesson: 'banks-and-bank-runs', type: 'num', kind: 'applied',
    prompt: `A bank (fictional) has ${usd(MX.liquid)} million of cash and bonds, valued at today’s prices, and equity of ${usd(MX.equity)} million on the same basis. It cannot borrow, and loans can be sold only at ${pc(MX.discount, 0)}% below book value. Ignore tax. How much could depositors withdraw before its equity was used up, in $ millions?`,
    answer: mx, check: () => 140 + 180 * 0.75, unit: '$ million', places: 0, tol: 0.5,
    wrong: [
      { value: MX.liquid + MX.equity, say: 'Equity is not a store of cash. It is the loss the bank can bear, and here each dollar of loss comes with three dollars raised.' },
      { value: MX.liquid + MX.equity / MX.discount, say: 'That is the book value of the loans that could be sold. They bring in less than their book value.' },
      { value: MX.liquid, say: 'Cash and bonds go first, but the bank can also sell loans until the losses reach its equity.' },
    ],
    solution: `Selling loans loses ${pc(MX.discount, 0)}% of their book value, so ${usd(MX.equity)} million of equity covers the sale of ${MX.equity} ÷ ${n(MX.discount, 2)} = ${usd(MX.equity / MX.discount)} million of loans, which raises ${usd(mxLoans)} million. With ${usd(MX.liquid)} million of cash and bonds, that makes ${usd(mx)} million. A credit line from a central bank would change the answer completely, because nothing would have to be sold.`,
  },
  {
    id: 'f13-fn-2', lesson: 'banks-and-bank-runs', type: 'classify', kind: 'conceptual',
    prompt: 'Which defence against a bank run does each sentence describe?',
    categories: ['Deposit insurance', 'Lender of last resort', 'Capital'],
    items: [
      'It gives the bank cash against its loans, so that they need not be sold',
      'It works by being believed, and in a good year pays out nothing',
      'It decides how large a loss the bank can take before its debts are more than its assets',
      'It gives no comfort to a firm with $5 million in one account',
      'It helps most when the loans have been pledged and checked in advance',
    ],
    answer: [1, 0, 2, 0, 1],
    solution: 'Insurance removes the reason to run for deposits within the limit, which does little for a $5 million balance. A lender of last resort turns good assets into cash without a sale, and is quick only if the loans are ready to pledge. Capital pays nobody out; it absorbs losses. A bank needs all three because each leaves a gap.',
  },
  {
    id: 'f13-fn-3', lesson: 'central-banks-and-monetary-policy', type: 'num', kind: 'numerical',
    prompt: `A bill pays ${usd(BL.face)} in one year. The one-year interest rate falls from ${pc(BL.before, 1)}% to ${pc(BL.after, 1)}%. By how much does the bill’s price rise, in dollars to the cent?`,
    answer: blNew - blOld, check: () => 1_000 / 1.048 - 1_000 / 1.055, unit: '$', places: 2, tol: 0.02,
    wrong: [
      { value: BL.face * (BL.before - BL.after), say: 'That multiplies the payment by the change in the rate. The price is the payment divided by 1 + the rate, so work out both prices.' },
    ],
    solution: `At ${pc(BL.before, 1)}% the bill costs ${n(BL.face)} ÷ ${n(1 + BL.before, 3)} = ${usd(blOld, 2)}; at ${pc(BL.after, 1)}% it costs ${n(BL.face)} ÷ ${n(1 + BL.after, 3)} = ${usd(blNew, 2)}. The rise is ${usd(blNew - blOld, 2)}. Prices of existing bonds move against interest rates, and longer bonds move much further than this.`,
  },
  {
    id: 'f13-fn-4', lesson: 'central-banks-and-monetary-policy', type: 'mc', kind: 'conceptual',
    prompt: 'Actual and expected inflation both rise by 2 points. The central bank (fictional) raises its policy rate by 1.2 points, and nothing else changes. Has policy become tighter?',
    options: [
      'Yes, because the policy rate is higher than it was',
      'No: the real rate has fallen by about 0.8 of a point',
      'It cannot be known without an estimate of the output gap',
      'Yes, by about 0.8 of a point, the difference between the two rises',
    ],
    answer: 1,
    feedback: {
      0: 'Borrowers also repay in money that loses value faster. What matters to them is the rate after inflation.',
      2: 'The output gap helps to decide where the rate should be. Whether the real rate rose or fell needs only the two changes given.',
      3: 'The size is right and the direction is wrong. Inflation rose by more than the policy rate.',
    },
    solution: 'The real rate is roughly the nominal rate less inflation: +1.2 − 2 = −0.8. Borrowing has become cheaper in real terms. That is why the Taylor rule raises the rate by 1.5 points for each point of inflation: anything less than one for one would loosen policy just as inflation picks up.',
  },
  {
    id: 'f13-fn-5', lesson: 'insurance-and-pooling-risk', type: 'num', kind: 'numerical',
    prompt: `Each policy in a pool has yearly claims with a standard deviation of ${usd(LK.sd)}, and the correlation between any two policies is ${n(LK.rho, 2)}. The insurer (fictional) keeps adding identical policies. Towards what figure does the standard deviation of the average claim cost per policy fall, in dollars?`,
    answer: lkFloor, check: () => 8_000 * 0.2, unit: '$', places: 0, tol: 8,
    wrong: [
      { value: 0, say: 'That would be right for unrelated policies. Even a small correlation leaves a part that no amount of pooling removes.' },
      { value: LK.sd * LK.rho, say: 'Multiply by the square root of the correlation, not by the correlation itself.' },
    ],
    solution: `The figure for n policies is ${n(LK.sd)} × √(1 ÷ n + (1 − 1 ÷ n) × ${n(LK.rho, 2)}). As n grows it approaches ${n(LK.sd)} × √${n(LK.rho, 2)} = ${usd(lkFloor)}. The shared part, such as one storm over the whole coast, has to be spread wider, through reinsurance, or backed by capital.`,
  },
  {
    id: 'f13-fn-6', lesson: 'insurance-and-pooling-risk', type: 'num', kind: 'applied',
    prompt: `Sprinklers would cost a furniture store (fictional) ${usd(SP.cost)} a year and cut its chance of a fire from ${pc(SP.before, 1)}% to ${pc(SP.after, 1)}% a year. An average fire costs ${usd(SP.loss)}, and every fire costs more than the deductible. The insurer cannot see whether there are sprinklers, so the premium is the same either way, and the owner compares only average yearly costs. Above what deductible would the owner choose to install them, in dollars?`,
    answer: sp.breakDeductible, check: () => 300 / 0.025, unit: '$', places: 0, tol: 5,
    wrong: [
      { value: SP.cost / SP.before, say: 'Divide by the cut in the chance of a fire, not by the chance before. A fire can still happen with sprinklers.' },
      { value: (SP.before - SP.after) * SP.loss, say: 'That is what the sprinklers save on average each year for the owner and the insurer together. The question is how large the owner’s own share of a loss must be.' },
    ],
    solution: `The owner saves ${pc(SP.before - SP.after, 1)}% × the deductible each year. That covers ${usd(SP.cost)} once the deductible is above ${SP.cost} ÷ ${n(SP.before - SP.after, 3)} = ${usd(sp.breakDeductible)}. For everyone together the sprinklers save ${pc(SP.before - SP.after, 1)}% × ${n(SP.loss)} = ${usd(sp.saved)} a year and are well worth having. With a smaller deductible the owner skips them, which is moral hazard. If the insurer could check, it could reward sprinklers with a lower premium instead.`,
  },
  {
    id: 'f13-fn-7', lesson: 'exchanges-dealers-and-clearing', type: 'num', kind: 'applied',
    prompt: `A share is quoted at ${usd(SI.bid, 2)} bid and ${usd(SI.ask, 2)} ask. An investor (fictional) sells ${n(SI.shares)} shares and is filled at ${usd(SI.fill, 2)}, with no commission. Measured from the midpoint, what did this sale cost, in dollars in all?`,
    answer: siCost, check: () => 700 * 0.02, unit: '$', places: 2, tol: 0.05,
    wrong: [
      { value: 2 * siCost, say: 'That doubles the cost. The effective spread is doubled so that it can be compared with a quoted spread, but one sale pays the distance only once.' },
      { value: SI.shares * (SI.ask - SI.bid), say: 'That is the quoted spread on every share, the cost of buying and selling at the quotes. This was one sale, filled inside them.' },
      { value: SI.shares * (SI.fill - SI.bid), say: 'That is how much better the sale did than the best bid. It is an improvement on the quote, not the cost.' },
    ],
    solution: `The midpoint is ${usd(siMid, 2)}, and the sale was filled ${n((siMid - SI.fill) * 100, 0)} cents below it: ${n(SI.shares)} × $0.02 = ${usd(siCost, 2)}. The effective spread is twice that distance, 4 cents a share, smaller than the quoted 6 because the order was filled inside the quote. No commission does not mean no cost.`,
  },
  {
    id: 'f13-fn-8', lesson: 'exchanges-dealers-and-clearing', type: 'order', kind: 'conceptual',
    prompt: 'A member of a central counterparty fails, and closing out its trades loses a very large sum. In a typical default waterfall, as the lesson sets it out, which money is used first? Put the layers in order, starting with the first.',
    items: ['The failed member’s own margin', 'The failed member’s contribution to the default fund', 'A slice of the central counterparty’s own money', 'The other members’ contributions to the default fund'],
    solution: 'The firm that caused the loss pays first, with its margin and then its share of the default fund. The central counterparty comes next, so that it has a reason to set margins with care. Only then do members who did nothing wrong lose money. The details differ between institutions, but members always depend on one another to some extent, which is why they care how much margin the others post.',
  },
  {
    id: 'f13-fn-9', lesson: 'market-efficiency', type: 'num', kind: 'numerical',
    prompt: `A student tests ${RT.rules} unrelated trading rules on past prices. None of them has any value, and each has a ${pc(RT.chance, 0)}% chance of looking good by accident. What is the chance that at least one looks good, in percent to one decimal place?`,
    answer: rtAny * 100, check: () => (1 - Math.exp(40 * Math.log(0.95))) * 100, unit: '%', places: 1, tol: 0.3,
    wrong: [
      { value: RT.chance * 100, say: 'That is the chance for one rule chosen in advance. There were many chances here.' },
      { value: (1 - RT.chance) ** RT.rules * 100, say: 'That is the chance that no rule looks good. Take it from 100%.' },
    ],
    solution: `The chance that none looks good is ${n(1 - RT.chance, 2)}<sup>${RT.rules}</sup> = ${pc(1 - rtAny, 1)}%, so the chance of at least one is ${pc(rtAny, 1)}%. On average ${n(RT.rules * RT.chance)} of them would. A report should therefore say how many rules were tried, and the winner should be tested again on new data.`,
  },
  {
    id: 'f13-fn-10', lesson: 'market-efficiency', type: 'multi', kind: 'conceptual',
    prompt: 'An event study of one announcement (fictional) gives an abnormal return of 1.9% on the day, with a t-statistic of 2.6. Which statements are justified? Select all that apply.',
    options: [
      'There is at least a 95% chance that the announcement had an effect',
      'If nothing had happened that day, a move this far from zero would be unusual',
      'The announcement caused the move',
      'Other news on the same day could account for some or all of the move',
      'The move is large enough to matter to the company’s owners',
    ],
    answer: [1, 3],
    feedback: {
      0: 'The t-statistic starts from “no effect” and says how odd the result would then be. That is not the chance that there is an effect.',
      2: 'The study compares the day with ordinary days. It cannot tell one cause from another on that day.',
      4: 'A t-statistic compares a move with ordinary scatter. Whether 1.9% matters to an owner is a separate judgement.',
    },
    solution: 'A t of 2.6 says that the move stands out from this share’s ordinary days. That is all it says. To connect it to the announcement you must check what else was published, and to call it important you must look at its size in money. The figure also depends on the benchmark chosen for a normal day.',
  },
  {
    id: 'f13-fn-11', lesson: 'behavioural-finance', type: 'num', kind: 'numerical',
    prompt: `Suppose that one person’s value function is v(x) = x^${CO.power} for a gain and v(x) = −${n(CO.lambda, 1)} × (size of the loss)^${CO.power} for a loss, and leave probability weights out. The person is offered a fair coin toss that could lose ${usd(CO.loss)}. How large must the possible win be for the person to accept, to the nearest dollar?`,
    answer: coWin, check: () => 60 * Math.exp(Math.log(1.8) / 0.88), unit: '$', places: 0, tol: 0.8,
    wrong: [
      { value: CO.loss * CO.lambda, say: 'That multiplies the loss by the coefficient and stops. Gains also count for less as they grow, so undo the power of 0.88 as well.' },
      { value: CO.loss, say: 'That bet is fair in dollars, but a loss weighs more than an equal gain for this person.' },
    ],
    solution: `The win G must satisfy G<sup>${CO.power}</sup> = ${n(CO.lambda, 1)} × ${CO.loss}<sup>${CO.power}</sup>, so G = ${CO.loss} × ${n(CO.lambda, 1)}<sup>1 ÷ ${CO.power}</sup> = ${usd(coWin)}. The coefficient describes this imagined person. Estimates differ between studies and people, so the sum shows how the theory works, not what a real person would do.`,
  },
  {
    id: 'f13-fn-12', lesson: 'behavioural-finance', type: 'mc', kind: 'conceptual',
    prompt: 'A careful experiment finds that most of 300 students (fictional) need to win far more than they risk losing before they accept a bet. A blogger concludes that share prices must therefore be wrong. What is the main gap in the argument?',
    options: [
      'Students are never a fair sample of the public, so the finding should be ignored',
      'Loss aversion has been shown not to exist outside the laboratory',
      'Share prices are always right, whatever individuals do',
      'Traders without the bias may still set the price',
    ],
    answer: 3,
    feedback: {
      0: 'The sample is a fair question, but the finding might well hold for others too. Even then, the step from people to prices would be missing.',
      1: 'Many studies find it. They differ on its size.',
      2: 'That is as bold as the blogger’s claim. Some prices have been shown to be wrong, such as Palm’s and 3Com’s in March 2000.',
    },
    solution: 'A bias in people is not yet a bias in prices. Others may trade against the error and remove it. For a bias to reach prices, many people must make the same mistake and something must hold back those who see it: the cost of borrowing shares, the risk that the price gets more wrong first, or clients who leave.',
  },
  {
    id: 'f13-fn-13', lesson: 'bubbles-and-financial-crises', type: 'steps', kind: 'applied',
    prompt: `Three banks (fictional) have capital of ${usd(CX.capital.J)} million (J), ${usd(CX.capital.K)} million (K) and ${usd(CX.capital.L)} million (L). J owes K ${usd(CX.jk)} million and owes L ${usd(CX.jl)} million; K owes L ${usd(CX.kl)} million. Lenders to a failed bank lose ${pc(CX.lgd, 0)}% of what it owed them, and a bank fails when its losses reach its capital. J loses ${usd(CX.own)} million on its own loans and fails.`,
    steps: [
      { id: 'f13-fn-13a', type: 'num', kind: 'applied', prompt: 'How much does L lose in the first round, from J’s failure alone, in $ millions?',
        answer: cxFirst, check: () => 0.5 * 10, unit: '$ million', places: 1, tol: 0.05,
        wrong: [
          { value: CX.jl, say: `Lenders lose ${pc(CX.lgd, 0)}% of the claim, not all of it.` },
        ] },
      { id: 'f13-fn-13b', type: 'num', kind: 'applied', prompt: 'How much capital does L have left once every failure has worked through, in $ millions?',
        answer: cxLeft, check: () => 10 - 5 - 4, unit: '$ million', places: 1, tol: 0.05,
        wrong: [
          { value: CX.capital.L - cxFirst, say: 'That stops after the first round. Check whether K survives what it lost to J.' },
          { value: CX.capital.L - CX.jl * CX.lgd - CX.kl, say: `L recovers part of what K owed it: it loses ${pc(CX.lgd, 0)}% of the claim.` },
        ] },
    ],
    solution: `From J’s failure K loses ${pc(CX.lgd, 0)}% × ${CX.jk} = ${usd(CX.jk * CX.lgd)} million, more than its ${usd(CX.capital.K)} million of capital, so K fails too. L loses ${pc(CX.lgd, 0)}% × ${CX.jl} = ${usd(cxFirst)} million in the first round and ${pc(CX.lgd, 0)}% × ${CX.kl} = ${usd(CX.kl * CX.lgd)} million in the second, ${usd(cx.losses.L)} million in all. It survives with ${usd(cxLeft)} million. Looking only at its claim on J, L would have thought itself comfortable.`,
  },
  {
    id: 'f13-fn-14', lesson: 'bubbles-and-financial-crises', type: 'mc', kind: 'conceptual',
    prompt: 'A government (fictional) rescues a bank in a panic by buying its shares. Four years later it sells them for slightly more than it paid. A minister says: “This proves that the rescue was right.” What does the repayment show?',
    options: [
      'Only that the money came back, not that the risk was worth taking',
      'That the bank had been solvent all along and had only been short of cash',
      'That rescues do not lead banks to take more risk',
      'That the rescue was wrong, since a private investor would have asked for a larger profit',
    ],
    answer: 0,
    feedback: {
      1: 'The bank may have recovered because of the rescue. Later success does not reveal its state in the panic.',
      2: 'That is about how banks behave afterwards. One repayment says nothing about it.',
      3: 'A low return for the risk is a fair criticism of the price, but it does not settle whether the rescue prevented greater harm.',
    },
    solution: 'The outcome is one draw, seen afterwards. A judgement needs the risk at the time, the harm that failure would have done, and the effect on later behaviour, and none of these can be read from the sale price. Supporters and critics of rescues can agree on the accounts and still disagree about the decision.',
  },
  {
    id: 'f13-fn-15', lesson: 'foreign-exchange-markets', type: 'num', kind: 'numerical',
    prompt: `A US school (fictional) owes €${n(EU.bill)} in six months. It decides to buy euros now and leave them in a euro deposit that pays ${pc(EU.rate, 1)}% a year, so that they grow to exactly the sum it owes. EUR/USD is quoted at 1.1036/${n(EU.ask, 4)}. Using simple interest, how many dollars does it pay today, to the nearest dollar?`,
    answer: euPay, check: () => 90_000 / 1.015 * 1.104, unit: '$', places: 0, tol: 6,
    wrong: [
      { value: EU.bill * EU.ask, say: 'That buys the whole sum today. The deposit earns interest, so fewer euros are needed now.' },
      { value: EU.bill / (1 + EU.rate) * EU.ask, say: 'That allows a full year of interest. The money is on deposit for half a year.' },
      { value: euNow * 1.1036, say: 'The school is buying euros, so it pays the ask, not the bid.' },
    ],
    solution: `It needs ${n(EU.bill)} ÷ ${n(1 + EU.rate * EU.T, 3)} = €${n(euNow, 2)} today, which costs ${n(euNow, 2)} × ${n(EU.ask, 4)} = ${usd(euPay)}. The dollar cost is now fixed, as it would be with a forward contract. The difference is that the school must find the dollars today and gives up the interest they could have earned.`,
  },
  {
    id: 'f13-fn-16', lesson: 'foreign-exchange-markets', type: 'mc', kind: 'conceptual',
    prompt: 'A US importer (fictional) owes ¥50 million in three months and has no other yen payments. Its treasurer buys ¥80 million forward, “because the yen looks cheap and we should hedge while we can”. How should the position be described?',
    options: [
      'A full hedge, since every yen owed has been covered',
      'A hedge of ¥50 million and a bet with the other ¥30 million',
      'A larger hedge than usual, which lowers the importer’s risk further',
      'Not a hedge at all, because the forward was bought for profit',
    ],
    answer: 1,
    feedback: {
      0: 'The debt is covered, but the position does not end there. The extra yen have nothing to pay for.',
      2: 'Beyond the amount owed, more yen adds risk. If the yen falls, the extra ¥30 million loses money and no bill becomes cheaper to match.',
      3: 'Most of it does offset a real payment. The motive does not change what the first ¥50 million does.',
    },
    solution: 'A hedge offsets an exposure, so it can be no larger than the exposure. The first ¥50 million fixes the cost of the bill. The rest gains if the yen rises and loses if it falls, like any bet. It may turn out well, but it should be approved, sized and judged as a bet.',
  },
  {
    id: 'f13-fn-17', lesson: 'exchange-rate-parity', type: 'num', kind: 'numerical',
    prompt: `USD/CAD is ${n(CA.spot, 4)}: Canadian dollars per US dollar. One-year interest rates are ${pc(CA.us, 2)}% on US dollars and ${pc(CA.ca, 2)}% on Canadian dollars (fictional). What rate does uncovered parity expect in a year, to four decimal places?`,
    answer: caLater, check: () => 1.36 * 1.03 / 1.045, unit: '', places: 4, tol: 0.0004,
    wrong: [
      { value: CA.spot * (1 + CA.us) / (1 + CA.ca), say: 'That has the US dollar rising. Under the theory the currency with the higher interest rate is expected to weaken.' },
      { value: CA.spot, say: 'With different interest rates, an unchanged exchange rate would leave one currency the better one to hold.' },
    ],
    solution: `The US dollar is the base currency, so its interest goes underneath: ${n(CA.spot, 4)} × ${n(1 + CA.ca, 3)} ÷ ${n(1 + CA.us, 3)} = ${n(caLater, 4)}. Read as a forward rate, this is a price that arbitrage keeps roughly in place. Read as a forecast, as here, it has a poor record.`,
  },
  {
    id: 'f13-fn-18', lesson: 'exchange-rate-parity', type: 'fill', kind: 'conceptual',
    prompt: 'Complete this advice to the owner of a small importing firm (fictional).',
    text: 'To check whether a bank’s forward quote is fair, use [[0]]. To ask whether a currency’s fall since 2020 has matched the gap in inflation, use [[1]]. To compare what a whole basket of goods costs in two countries today, use [[2]]. The claim that a high-interest currency will on average weaken enough to cancel its extra interest is [[3]].',
    blanks: [
      { options: ['absolute purchasing power parity', 'uncovered interest parity', 'covered interest parity', 'relative purchasing power parity'], answer: 2 },
      { options: ['covered interest parity', 'relative purchasing power parity', 'absolute purchasing power parity', 'uncovered interest parity'], answer: 1 },
      { options: ['relative purchasing power parity', 'covered interest parity', 'uncovered interest parity', 'absolute purchasing power parity'], answer: 3 },
      { options: ['uncovered interest parity', 'relative purchasing power parity', 'covered interest parity', 'absolute purchasing power parity'], answer: 0 },
    ],
    solution: 'Covered parity prices a contract from today’s spot rate and interest rates. Relative parity follows changes in prices since a chosen date; absolute parity compares price levels now. Uncovered parity is a theory about expectations. Only the first is backed by an arbitrage, and even that has held only approximately since 2008.',
  },
  {
    id: 'f13-fn-19', lesson: 'financial-regulation', type: 'num', kind: 'numerical',
    prompt: `A rule makes a bank (fictional) replace ${pc(KC.points, 0)} points of the funding behind its loans, now debt, with equity. Its owners expect ${pc(KC.equity, 0)}% a year. The debt costs ${pc(KC.debt, 1)}% before tax, and the tax rate is ${pc(KC.tax, 0)}%. If the bank passes on the whole cost, taking owners’ required return as after tax and unchanged, and using the lesson’s simple calculation (points × the gap in after-tax cost), by how many basis points does its loan rate rise?`,
    answer: kcRise * 1e4, check: () => 200 * (0.10 - 0.036), unit: 'basis points', places: 1, tol: 0.1,
    wrong: [
      { value: KC.points * KC.equity * 1e4, say: 'That counts the cost of the equity and forgets that the debt it replaces no longer has to be paid for.' },
      { value: KC.points * (KC.equity - KC.debt) * 1e4, say: 'Interest on debt saves tax, so compare the owners’ return with the cost of debt after tax.' },
    ],
    solution: `Debt costs ${pc(KC.debt, 1)}% × (1 − ${n(KC.tax, 2)}) = ${pc(kcDebt, 1)}% after tax. The rise is ${pc(KC.points, 0)}% × (${pc(KC.equity, 0)}% − ${pc(kcDebt, 1)}%) = ${pc(kcRise, 3)}%, or ${n(kcRise * 1e4, 1)} basis points. If a safer bank’s owners accept a lower return, the rise is smaller. Whether it is worth paying depends on how much the extra capital cuts the cost of crises, which is the part people disagree about.`,
  },
  {
    id: 'f13-fn-20', lesson: 'financial-regulation', type: 'rows', kind: 'applied',
    prompt: 'A supervisor (fictional) asks for common equity tier 1 (CET1) of at least 7% of risk-weighted assets and at least 3% of total assets. All of these banks’ tier 1 capital is CET1. Which banks meet both? Select every such row.',
    data: { table: { head: ['Bank', 'CET1', 'Risk-weighted assets', 'Total assets'], align: ['l', 'r', 'r', 'r'], index: 0, caption: 'Five banks, $ millions (fictional)', rows: TB.map(([k, ...v]) => [k, ...v.map((x) => n(x))]) } },
    answer: tbOk,
    feedback: {
      1: `B has ${tbSay(1)}. The low risk weights hide how much it has borrowed.`,
      2: `C has ${tbSay(2)}. It borrows little, but its assets are risky ones.`,
      4: `E has ${tbSay(4)}, just short on the second.`,
    },
    solution: `A has ${tbSay(0)}; D has ${tbSay(3)}. Both pass. B and E fail the ratio without weights, and C fails the one with them. Each ratio catches what the other misses: weights can be wrong, and a ratio without weights cannot tell a Treasury bond from a risky loan.`,
  },
  {
    id: 'f13-fn-21', lesson: 'ethics-and-professional-standards', type: 'mc', kind: 'applied',
    prompt: 'A director of a listed US company (fictional) tells a brother, as a gift, that the company will announce a large loss next week. The brother knows that the news is confidential and where it came from, sells shares the next day, and had made no plan to sell before. The director gets nothing in return. No takeover is involved. You work in compliance at the brother’s brokerage and learn all of this. What follows under US law as in force in 2026?',
    options: [
      'No referral is needed, because the director received no payment for the information',
      'No referral is needed, because the brother does not work for the company',
      'Refer it: a gift to a relative who trades counts as a benefit',
      'Tell the brother that the sale was a crime, and close the account yourself',
    ],
    answer: 2,
    feedback: {
      0: 'The benefit need not be money. The Supreme Court confirmed in 2016 that a gift to a relative or friend who trades is enough.',
      1: 'A person who is tipped can be liable if the insider broke a duty and the person knew, or should have known, of it.',
      3: 'Whether a law was broken is not yours to settle. Record the facts and take them to the people whose job it is.',
    },
    solution: 'The facts that matter are all here: the news is material and unannounced; the director owes a duty to the company’s shareholders; the gift to a relative is a benefit; the brother knew the source and that it was confidential, and sold while aware of it; and there was no earlier plan. That is a reason to refer the matter. It is not a finding, which belongs to a regulator or a court.',
  },
  {
    id: 'f13-fn-22', lesson: 'ethics-and-professional-standards', type: 'classify', kind: 'conceptual',
    prompt: 'Is each firm (all fictional) avoiding a conflict of interest, disclosing it, or managing it?',
    categories: ['Avoiding', 'Disclosing', 'Managing'],
    items: [
      'It tells each client in writing that it earns 3% whenever the client buys its own fund',
      'It pays its sales staff the same whichever product a customer chooses',
      'It turns down a supplier’s offer of free travel for its fund managers',
      'It keeps its merger advisers’ files where its traders cannot reach them',
      'It gives up selling the one product that paid it a hidden commission',
    ],
    answer: [1, 2, 0, 2, 0],
    solution: 'Avoiding removes the conflict: the travel is refused, the product is dropped. Managing leaves the business in place and changes its structure: equal pay, or an information barrier. Disclosing leaves the conflict and lets the client allow for it, which works only if the client is told something specific and understands it. It does not repair advice that is wrong for the client.',
  },
];
