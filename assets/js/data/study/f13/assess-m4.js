// assess-m4.js — F13 module 4 test: Rules and duties (financial-regulation, ethics-and-professional-standards). No
// hints; full solutions shown on review. Every bank, broker, adviser and customer here is fictional and introduced here.
// Capital items use the course’s simple rulebook, modelled on the US standardised approach in force in 2026. Legal items
// describe US rules as in force in December 2026, for teaching: the student refers a matter and never decides guilt.
// Answers come from core/institutions.js or the constants below; each `check` is separate hand arithmetic.
import * as N from '../../../core/institutions.js?v=52';

const n = (x, d = 0) => x.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const usd = (x, d = 0) => `${x < 0 ? '−' : ''}$${n(Math.abs(x), d)}`;
const pc = (x, d = 1) => (x * 100).toFixed(d);

// a commuter-town bank, $ millions
const CB = { cash: 100, treasuries: 150, agencies: 200, mortgages: 400, loans: 500, other: 50, lines: 100, equity: 85, afsLoss: 6, goodwill: 10, tax: 0.25, line: 0.07 };
const cbRwa = N.rwa([{ amount: CB.cash + CB.treasuries, weight: 0 }, { amount: CB.agencies, weight: 0.2 }, { amount: CB.mortgages, weight: 0.5 }, { amount: CB.loans + CB.other, weight: 1 }, { amount: CB.lines, weight: 1, conversion: 0.4 }]).total;
const cbReported = CB.equity + CB.afsLoss - CB.goodwill, cbAfs = CB.equity - CB.goodwill, cbRoom = (cbAfs - CB.line * cbRwa) / (1 - CB.tax);
// room to lend, $ millions
const LR = { cet1: 90, rwa: 1_100, line: 0.07, weight: 0.5 };
const lrRoom = LR.cet1 / LR.line - LR.rwa, lrLoans = lrRoom / LR.weight;
// a liquidity self-test with a cap that bites, $ millions
const LQ = { level1: 60, agencies: 50, out: 70, in: 10 };
const lq = N.lcr({ level1: LQ.level1, level2a: LQ.agencies, outflows: [{ amount: LQ.out, rate: 1 }], inflows: LQ.in });
// two funds and two horizons
const FD = { amount: 25_000, r: 0.06, a: { load: 0.04, fee: 0.002 }, b: { load: 0, fee: 0.009 } };
const fdWorth = (f, years) => FD.amount * (1 - f.load) * ((1 + FD.r) * (1 - f.fee)) ** years;
const fdFive = fdWorth(FD.b, 5) - fdWorth(FD.a, 5), fdTen = fdWorth(FD.a, 10) - fdWorth(FD.b, 10);
// a busy account
const AC = { average: 80_000, turnover: 4, cost: 0.009 };
const acCost = 2 * AC.turnover * AC.average * AC.cost, acEven = acCost / AC.average;

export const items = [
  {
    id: 'f13-m4-1', lesson: 'financial-regulation', type: 'steps', kind: 'applied',
    prompt: `The table shows a bank’s assets (fictional). It has also promised ${usd(CB.lines)} million of credit lines that are not yet used. Its equity is ${usd(CB.equity)} million, after a loss of ${usd(CB.afsLoss)} million (after tax) on available-for-sale bonds, and it has ${usd(CB.goodwill)} million of goodwill, left out of the table. Use the course’s simple rulebook: cash and Treasuries 0%, agency securities 20%, mortgages 50%, other loans and other assets 100%, and unused lines counted at 40% of their amount and weighted 100%. Tax is ${pc(CB.tax, 0)}%.`,
    data: { table: { head: ['Asset', '$ millions'], align: ['l', 'r'], rows: [['Cash', n(CB.cash)], ['Treasuries', n(CB.treasuries)], ['Agency securities', n(CB.agencies)], ['Mortgages', n(CB.mortgages)], ['Other loans', n(CB.loans)], ['Other assets, less goodwill', n(CB.other)]] } },
    steps: [
      { id: 'f13-m4-1a', type: 'num', kind: 'numerical', prompt: 'Weigh the whole table, and the promised credit lines, by the rulebook. What total does that give, in $ millions?',
        answer: cbRwa, check: () => 40 + 200 + 500 + 50 + 40, unit: '$ million', places: 0, tol: 0.5,
        wrong: [
          { value: cbRwa - 0.4 * CB.lines, say: 'That leaves out the unused credit lines. A promise to lend counts, at 40% of its amount.' },
          { value: cbRwa + 0.6 * CB.lines, say: 'That counts the unused lines in full. Only 40% of the amount counts.' },
        ] },
      { id: 'f13-m4-1b', type: 'num', kind: 'applied', prompt: 'Suppose the bank had to count the loss on its available-for-sale bonds in its common equity tier 1 (CET1), and nothing else changed. What would its CET1 ratio be, in percent to two decimal places?',
        answer: cbAfs / cbRwa * 100, check: () => 75 / 830 * 100, unit: '%', places: 2, tol: 0.02,
        wrong: [
          { value: cbReported / cbRwa * 100, say: 'That adds the loss back, which is the rulebook’s usual treatment. Here the loss must count, and equity already shows it.' },
          { value: CB.equity / cbRwa * 100, say: 'Goodwill still has to come off.' },
          { value: (cbAfs - CB.afsLoss) / cbRwa * 100, say: 'That counts the loss twice. The equity given is already after it.' },
        ] },
      { id: 'f13-m4-1c', type: 'num', kind: 'applied', prompt: `Its held-to-maturity bonds are also worth less than cost. How large could that loss be, before tax, before the ratio with every bond at market value fell to ${pc(CB.line, 0)}%? Answer in $ millions to one decimal place, leaving risk-weighted assets unchanged.`,
        answer: cbRoom, check: () => (75 - 58.1) / 0.75, unit: '$ million', places: 1, tol: 0.15,
        wrong: [
          { value: cbAfs - CB.line * cbRwa, say: `That is the capital above the line, after tax. A loss before tax can be larger, because it saves ${pc(CB.tax, 0)}% in tax.` },
          { value: (cbReported - CB.line * cbRwa) / (1 - CB.tax), say: 'That starts from the reported figure. With every bond at market value, the loss on the available-for-sale bonds counts as well.' },
        ] },
    ],
    solution: `Risk-weighted assets: 20% × ${CB.agencies} + 50% × ${CB.mortgages} + ${CB.loans} + ${CB.other} + 40% × ${CB.lines} = ${usd(cbRwa)} million. Reported CET1 would be ${CB.equity} + ${CB.afsLoss} − ${CB.goodwill} = ${usd(cbReported)} million (${pc(cbReported / cbRwa, 2)}%). Without the add-back it is ${usd(cbAfs)} million, ${pc(cbAfs / cbRwa, 2)}%. The line needs ${pc(CB.line, 0)}% × ${cbRwa} = ${usd(CB.line * cbRwa, 1)} million, so ${usd(cbAfs - CB.line * cbRwa, 1)} million can go after tax, or ${usd(cbRoom, 1)} million before it. Reported capital would show none of that second loss.`,
  },
  {
    id: 'f13-m4-2', lesson: 'financial-regulation', type: 'mc', kind: 'conceptual',
    prompt: 'A bank (fictional) lets $50 million of business loans run off and puts the money into Treasury bonds. Its capital and total assets do not change. Under the course’s simple rulebook, what happens to its ratios?',
    options: [
      'Both its CET1 ratio and its leverage ratio rise, because Treasuries are safer than loans',
      'Neither ratio changes, because capital has not changed',
      'Its CET1 ratio rises, and its leverage ratio stays the same',
      'Its leverage ratio rises, and its CET1 ratio stays the same',
    ],
    answer: 2,
    feedback: {
      0: 'The leverage ratio has no weights. A dollar of Treasuries counts as much as a dollar of loans.',
      1: 'Capital is the top of the ratio. The bottom of the CET1 ratio has fallen, because loans carry a weight and Treasuries carry none.',
      3: 'It is the other way round. Risk-weighted assets have fallen by $50 million and total assets have not moved.',
    },
    solution: 'Business loans carry a weight of 100% and Treasuries 0%, so risk-weighted assets fall by $50 million and the CET1 ratio rises. Total assets are the same, so the leverage ratio does not move. The weight measures credit risk only: a long Treasury bond still loses value when yields rise, and neither ratio warns of it.',
  },
  {
    id: 'f13-m4-3', lesson: 'financial-regulation', type: 'num', kind: 'numerical',
    prompt: `A bank (fictional) has ${usd(LR.cet1)} million of CET1 and ${usd(LR.rwa)} million of risk-weighted assets, and will not let its CET1 ratio fall below ${pc(LR.line, 0)}%. It makes only new mortgages, which carry a weight of ${pc(LR.weight, 0)}%, and funds them with deposits. Ignoring any profit or loss on them, how much can it lend, in $ millions?`,
    answer: lrLoans, check: () => (90 / 0.07 - 1_100) * 2, unit: '$ million', places: 0, tol: 1.6,
    wrong: [
      { value: lrRoom, say: 'That is the room in risk-weighted assets. Each dollar of mortgage uses only half a dollar of it.' },
      { value: lrRoom * LR.weight, say: 'Divide by the weight. A lower weight means that more can be lent, not less.' },
      { value: LR.cet1 - LR.line * LR.rwa, tol: 0.5, say: 'That is the capital above the line. Each dollar of it supports many dollars of loans.' },
    ],
    solution: `CET1 of ${usd(LR.cet1)} million supports ${LR.cet1} ÷ ${n(LR.line, 2)} = ${usd(LR.cet1 / LR.line, 1)} million of risk-weighted assets, ${usd(lrRoom, 1)} million more than now. At a weight of ${pc(LR.weight, 0)}%, that is ${n(lrRoom, 1)} ÷ ${n(LR.weight, 1)} = ${usd(lrLoans, 0)} million of mortgages. As business loans it would be half as much. Capital does not sit in a vault while this happens: it is part of what funds the loans.`,
  },
  {
    id: 'f13-m4-4', lesson: 'financial-regulation', type: 'multi', kind: 'conceptual',
    prompt: 'Owners with little of their own money in an insured bank may prefer gambles whose losses fall on the insurance fund. Which of these work against that temptation? Select all that apply.',
    options: [
      'Requiring more of the bank’s funding to come from its owners',
      'Raising the amount of each deposit that is insured',
      'Charging a higher insurance premium to banks that take more risk',
      'Limiting the kinds of business an insured bank may do',
      'Charging every bank the same premium for each dollar of deposits',
      'Sending supervisors to inspect the bank’s lending',
    ],
    answer: [0, 2, 3, 5],
    feedback: {
      1: 'More insurance gives depositors even less reason to watch what the bank does. It may be justified for other reasons, such as stopping runs.',
      4: 'A flat premium costs a careful bank as much as a reckless one, so it does nothing to discourage the gamble.',
    },
    solution: 'The temptation comes from a thin stake and from losses that somebody else pays. More equity makes owners bear more of the loss; a premium that rises with risk charges them for it; limits and inspections narrow what they can do. A higher insured amount and a flat premium leave the incentive where it was, or make it stronger.',
  },
  {
    id: 'f13-m4-5', lesson: 'financial-regulation', type: 'num', kind: 'numerical',
    prompt: `A bank (fictional) runs the liquidity coverage ratio as a self-test. It has ${usd(LQ.level1)} million of reserves and Treasuries and ${usd(LQ.agencies)} million of agency bonds. The agency bonds count at 85% of their value, and after that reduction may make up at most 40% of the liquid assets counted. Over 30 days of stress it assumes outflows of ${usd(LQ.out)} million and inflows of ${usd(LQ.in)} million. What is its ratio, in percent to one decimal place?`,
    answer: lq.ratio * 100, check: () => 100 / 60 * 100, unit: '%', places: 1, tol: 0.7,
    wrong: [
      { value: (LQ.level1 + 0.85 * LQ.agencies) / (LQ.out - LQ.in) * 100, say: `That ignores the 40% limit. Beside ${usd(LQ.level1)} million of reserves and Treasuries, at most ${usd(lq.level2)} million of agency bonds can count.` },
      { value: (LQ.level1 + LQ.agencies) / (LQ.out - LQ.in) * 100, say: 'That counts the agency bonds in full, without the reduction or the limit.' },
      { value: lq.hqla / LQ.out * 100, say: 'The liquid assets are right. Take the inflows off the outflows before dividing.' },
    ],
    solution: `The agency bonds are worth ${LQ.agencies} × 85% = ${usd(LQ.agencies * 0.85, 1)} million after the reduction. If they are at most 40% of the total, reserves and Treasuries are at least 60% of it, so the total cannot exceed ${LQ.level1} ÷ 0.6 = ${usd(lq.hqla)} million. Net outflow is ${LQ.out} − ${LQ.in} = ${usd(lq.net)} million, and ${lq.hqla} ÷ ${lq.net} = ${pc(lq.ratio, 1)}%. The result is only as good as the assumed outflow: a run can be much faster.`,
  },
  {
    id: 'f13-m4-6', lesson: 'financial-regulation', type: 'classify', kind: 'conceptual',
    prompt: 'Is each rule or action (all fictional) mainly prudential, about whether a firm is safe, or mainly about conduct, how it treats customers and markets?',
    categories: ['Prudential', 'Conduct'],
    items: [
      'A broker must tell customers in writing what it is paid for a sale',
      'A bank must hold enough liquid assets for 30 days of stress',
      'A fund company is fined for an advertisement that leaves out its charges',
      'A bank whose capital has fallen into its buffer must limit its dividend',
      'An insurer must hold capital against the chance of a very bad year',
    ],
    answer: [1, 0, 1, 0, 0],
    solution: 'Prudential rules ask whether the firm can meet its promises: liquid assets, capital, and limits on payouts while capital is rebuilt. Conduct rules ask whether people are treated fairly: clear charges and honest advertising. A firm can pass one kind and fail the other. A very safe bank can still mislead its customers.',
  },
  {
    id: 'f13-m4-7', lesson: 'ethics-and-professional-standards', type: 'classify', kind: 'conceptual',
    prompt: 'Under US rules as in force in December 2026, which standard applies to the person at that moment? Everyone is fictional, and each acts only in the capacity described.',
    categories: ['An investment adviser’s fiduciary duty', 'Regulation Best Interest', 'Neither of the two'],
    items: [
      'A broker-dealer’s representative recommends a bond fund to a teacher who is saving for retirement',
      'A registered investment adviser reviews the portfolio it manages for a client, though it recommends no change',
      'A broker-dealer’s representative carries out an order that a retail customer chose without any recommendation',
      'A registered investment adviser advises a retired couple to pay off a loan before buying more shares through it',
      'A broker-dealer’s representative recommends a bond to the treasury department of a large company',
    ],
    answer: [1, 0, 2, 0, 2],
    solution: 'Capacity and situation decide. An adviser’s fiduciary duty runs through the whole relationship, whether or not a trade follows. Regulation Best Interest applies when a broker-dealer’s representative recommends securities, or a strategy using them, to a retail customer. With no recommendation, or with a customer that is not a retail customer, it does not apply. Other duties, such as best execution, still can.',
  },
  {
    id: 'f13-m4-8', lesson: 'ethics-and-professional-standards', type: 'mc', kind: 'applied',
    prompt: 'A consultant (fictional) signs a confidentiality agreement with a US drug company and is told that its main trial has failed. The news is unannounced and would clearly move the price. The next morning, still bound by the agreement and with no trading plan made earlier, the consultant sells shares in the company. The consultant is not a CFA Institute member. You work in compliance at the consultant’s firm. What should you do, under US law as in force in 2026?',
    options: [
      'Take no action: the consultant is not an officer or an employee of the drug company, so owes it no duty',
      'Take no action unless the consultant told somebody else in return for a benefit',
      'Record that the consultant broke CFA Standard II(A), and close the case',
      'Refer it: the consultant sold while aware of the news and in breach of a duty of confidence',
    ],
    answer: 3,
    feedback: {
      0: 'The duty here comes from the confidentiality agreement. It can be owed by an outsider.',
      1: 'The benefit test concerns someone who is tipped. The consultant traded personally.',
      2: 'The Standards bind members and candidates. The ground here is the law, and it is not for you to close the case.',
    },
    solution: 'The elements to look for are: material (it would clearly move the price), nonpublic (unannounced), a duty (the agreement to keep the confidence), awareness at the moment of sale, and no earlier plan. The facts given point to each of them, which is why the matter goes to the firm’s lawyers and is not left to you. A referral states facts. Whether the law was broken is for a regulator or a court.',
  },
  {
    id: 'f13-m4-9', lesson: 'ethics-and-professional-standards', type: 'steps', kind: 'numerical',
    prompt: `An investor (fictional) has ${usd(FD.amount)}. Fund A has a sales charge of ${pc(FD.a.load, 0)}% on entry and a yearly fee of ${pc(FD.a.fee, 1)}%. Fund B has no sales charge and a yearly fee of ${pc(FD.b.fee, 1)}%. Assume that both earn ${pc(FD.r, 0)}% a year before fees and that each fee is taken at the end of the year. Give answers to the nearest dollar.`,
    steps: [
      { id: 'f13-m4-9a', type: 'num', kind: 'numerical', prompt: 'After 5 years, by how much is fund B worth more than fund A?',
        answer: fdFive, check: () => 25_000 * (1.06 * 0.991) ** 5 - 24_000 * (1.06 * 0.998) ** 5, unit: '$', places: 0, tol: 6,
        wrong: [
          { value: FD.amount * FD.a.load, say: 'That is the sales charge on the first day. Fund A’s lower yearly fee has been making up for it since.' },
        ] },
      { id: 'f13-m4-9b', type: 'num', kind: 'numerical', prompt: 'After 10 years, by how much is fund A worth more than fund B?',
        answer: fdTen, check: () => 24_000 * (1.06 * 0.998) ** 10 - 25_000 * (1.06 * 0.991) ** 10, unit: '$', places: 0, tol: 12,
        wrong: [
          { value: FD.amount * (((1 + FD.r) * (1 - FD.a.fee)) ** 10 - ((1 + FD.r) * (1 - FD.b.fee)) ** 10), say: 'That leaves out fund A’s sales charge. Only 96% of the money was invested.' },
        ] },
    ],
    solution: `Fund A starts with ${usd(FD.amount * (1 - FD.a.load))} and grows by a factor of ${n(1 + FD.r, 2)} × ${n(1 - FD.a.fee, 3)} a year; fund B starts with ${usd(FD.amount)} and grows by ${n(1 + FD.r, 2)} × ${n(1 - FD.b.fee, 3)}. After 5 years A is worth ${usd(fdWorth(FD.a, 5))} and B ${usd(fdWorth(FD.b, 5))}, so B is ahead by ${usd(fdFive)}. After 10 years they are worth ${usd(fdWorth(FD.a, 10))} and ${usd(fdWorth(FD.b, 10))}, and A is ahead by ${usd(fdTen)}. The cheaper fund depends on how long the client will hold it, which is one reason to ask about the client’s time horizon first.`,
  },
  {
    id: 'f13-m4-10', lesson: 'ethics-and-professional-standards', type: 'mc', kind: 'conceptual',
    prompt: 'A portfolio manager (fictional) is a CFA Institute member and an employee of an asset manager. A client offers to pay the manager a personal bonus, on top of the client’s normal fee, if the client’s account does well. CFA Standard IV(B) covers outside pay that could create a conflict with the employer’s interests. What must the manager do before accepting?',
    options: [
      'Get written consent from everyone involved, the employer included',
      'Tell the employer about the arrangement once the bonus has been paid',
      'Make sure that the bonus is no larger than the client’s normal fee for the year',
      'Nothing: the client is free to reward good work',
    ],
    answer: 0,
    feedback: {
      1: 'Afterwards is too late. The employer needs to judge the conflict before it exists.',
      2: 'The Standard turns on the conflict and on consent, not on a size limit.',
      3: 'The bonus gives the manager a reason to favour this account over others, which concerns the employer and its other clients.',
    },
    solution: 'The trigger is outside pay that could compete with what the manager owes the employer: here, time and the best trades might flow to the client who pays extra. The Standard asks for written consent from all parties beforehand. It binds the manager as a member. Someone who is not a member or candidate would have to look to the employer’s own rules and the law.',
  },
  {
    id: 'f13-m4-11', lesson: 'ethics-and-professional-standards', type: 'multi', kind: 'applied',
    prompt: 'Each statement below comes from sales material for retail customers (fictional), and each is literally true. Which ones mislead because of what is left out? Select all that apply.',
    options: [
      '“Up 31% in five years.” The fund takes a 5% sales charge first, which the page does not mention.',
      '“This fund has a yearly fee of 0.3% and no sales charge.” The full price list is printed beside it.',
      '“Our fund ranks first.” The firm started eight such funds and closed the other seven, and does not say so.',
      '“The fund returned 4.1% a year after all fees. The index it follows returned 4.4%.”',
      '“We may receive payments.” The firm is paid 5% of every sale of the fund on the page.',
    ],
    answer: [0, 2, 4],
    feedback: {
      1: 'The cost is stated and complete. Nothing that a reader would need is hidden.',
      3: 'It gives the return after fees and a fair comparison, even though the comparison is unflattering.',
    },
    solution: 'A true statement misleads when the missing part would change what a reasonable reader concludes: a return without the charge that comes off first, a first place without the failures that were closed, a certain payment described as a possible one. The fault lies in the omission, so the remedy is to state the missing fact as plainly as the attractive one.',
  },
  {
    id: 'f13-m4-12', lesson: 'ethics-and-professional-standards', type: 'num', kind: 'applied',
    prompt: `A representative of a broker-dealer recommends every trade in a retail customer’s account (fictional). The account averages ${usd(AC.average)}. In a year purchases are ${AC.turnover} times that average, and sales are the same amount as purchases. Trading costs ${pc(AC.cost, 1)}% of every purchase and of every sale. What return does the account need just to cover its trading costs, in percent to one decimal place?`,
    answer: acEven * 100, check: () => 2 * 4 * 0.9, unit: '%', places: 1, tol: 0.06,
    wrong: [
      { value: acEven * 50, say: 'That covers the purchases only. The sales cost as much again.' },
      { value: AC.cost * 200, say: 'That is the cost of replacing the account once. It was replaced four times.' },
    ],
    solution: `Purchases are ${AC.turnover} × ${n(AC.average)} = ${usd(AC.turnover * AC.average)}, and sales the same. Costs are ${pc(AC.cost, 1)}% × ${usd(2 * AC.turnover * AC.average)} = ${usd(acCost)}, and ${n(acCost)} ÷ ${n(AC.average)} = ${pc(acEven, 1)}%. Neither figure proves churning, and the rule sets no number. They show that the series of trades needs a reason, even if each trade could be defended alone.`,
  },
];
