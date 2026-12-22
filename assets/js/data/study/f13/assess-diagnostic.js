// assess-diagnostic.js — F13 placement check: one item per lesson, 11 in all, with no hints. It routes a student past
// modules 2, 3 and 4; module 1 is where every student starts. Every business and figure here is fictional and introduced
// here. Answers come from core/institutions.js or the constants below; each `check` is separate hand arithmetic.
import * as N from '../../../core/institutions.js?v=52';

const n = (x, d = 0) => x.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const usd = (x, d = 0) => `${x < 0 ? '−' : ''}$${n(Math.abs(x), d)}`;
const pc = (x, d = 1) => (x * 100).toFixed(d);

const RR = { nominal: 5.2, past: 4.0, expected: 3.1 };                         // a real rate, percent
const PO = { sd: 6_000, policies: 2_500 };                                     // a pool of unrelated policies
const AB = { share: -1.2, market: -2.9 };                                      // one day’s returns, percent
const IN = { bought: 50_000, own: 20_000, fall: 0.18 };                        // shares bought with a loan
const inLoss = IN.bought * IN.fall;
const MU = { pounds: 40_000, bid: 1.2510, ask: 1.2516 };                       // a museum’s bill
const BA = { mortgages: 80, loans: 30, treasuries: 40, cet1: 7.7 };            // a small bank, $ millions
const baRwa = N.rwa([{ amount: BA.mortgages, weight: 0.5 }, { amount: BA.loans, weight: 1 }, { amount: BA.treasuries, weight: 0 }]).total;

/** Skip a module when at least four-fifths of its items are right. */
export const route = [{ module: 2, ifAtLeast: 0.8 }, { module: 3, ifAtLeast: 0.8 }, { module: 4, ifAtLeast: 0.8 }];

export const items = [
  {
    id: 'f13-dg-1', lesson: 'banks-and-bank-runs', type: 'mc', kind: 'conceptual',
    prompt: 'A firm (fictional) has $2 million on deposit at one US bank, far above the insurance limit. Its owner believes that the bank’s loans are sound. Why might it still be sensible to move the money when other large depositors start to leave?',
    options: [
      'Deposit insurance stops covering every account once a run has begun',
      'Paying them may force the bank to sell assets at a loss, and those who are last may not be paid in full',
      'A bank with sound loans is always solvent, so it can pay everyone at once',
      'A bank must repay its largest depositors before anybody else',
    ],
    answer: 1,
    feedback: {
      0: 'Insurance goes on covering what it covers. The point is that most of this deposit is above the limit.',
      2: 'Being solvent does not mean having cash. Sound loans may take years to be repaid.',
      3: 'No such order applies to depositors who come for their money.',
    },
    solution: 'What is best for one depositor depends on what the others do. If they stay, the bank holds its loans until they are repaid. If they leave, it may have to sell quickly and cheaply, and the losses fall on whoever is left. That is how a run can bring down a bank that was sound when it began.',
  },
  {
    id: 'f13-dg-2', lesson: 'central-banks-and-monetary-policy', type: 'num', kind: 'numerical',
    prompt: `A one-year loan costs ${n(RR.nominal, 1)}%. Prices rose ${n(RR.past, 1)}% over the past year and are expected to rise ${n(RR.expected, 1)}% over the next one (fictional). By simple subtraction, what real rate does the borrower expect to pay, in percent?`,
    answer: RR.nominal - RR.expected, check: () => 2.1, unit: '%', places: 1, tol: 0.08,
    wrong: [
      { value: RR.nominal - RR.past, say: 'That uses last year’s inflation. The loan will be repaid in next year’s money, so use the inflation expected over its life.' },
      { value: RR.nominal + RR.expected, say: 'Inflation makes the money that is repaid worth less, so it is taken off the interest rate, not added.' },
    ],
    solution: `${n(RR.nominal, 1)}% − ${n(RR.expected, 1)}% = ${n(RR.nominal - RR.expected, 1)}%. (Dividing instead, ${n(1 + RR.nominal / 100, 3)} ÷ ${n(1 + RR.expected / 100, 3)} − 1, gives ${n(((1 + RR.nominal / 100) / (1 + RR.expected / 100) - 1) * 100, 2)}%.) Say which inflation figure you used: last year’s would give ${n(RR.nominal - RR.past, 1)}%.`,
  },
  {
    id: 'f13-dg-3', lesson: 'insurance-and-pooling-risk', type: 'num', kind: 'numerical',
    prompt: `The yearly claims on one insurance policy have a standard deviation of ${usd(PO.sd)}. An insurer (fictional) sells ${n(PO.policies)} such policies, and the claims are unrelated to one another. What is the standard deviation of the average claim cost per policy, in dollars?`,
    answer: N.poolStats({ p: 0.5, severity: 2 * PO.sd, n: PO.policies }).sdMean, check: () => 6_000 / 50, unit: '$', places: 0, tol: 0.6,
    wrong: [
      { value: PO.sd / PO.policies, say: 'Divide by the square root of the number of policies, not by the number itself.' },
      { value: PO.sd, say: 'That is the figure for one policy. High and low claims partly cancel in the average.' },
    ],
    solution: `${n(PO.sd)} ÷ √${n(PO.policies)} = ${n(PO.sd)} ÷ ${Math.sqrt(PO.policies)} = ${usd(PO.sd / Math.sqrt(PO.policies))}. Pooling makes the average predictable, as long as one claim has nothing to do with another. If a single storm could hit many of the policies, it would not fall so far.`,
  },
  {
    id: 'f13-dg-4', lesson: 'exchanges-dealers-and-clearing', type: 'mc', kind: 'conceptual',
    prompt: 'In 2026 an investor buys shares on a US exchange on a Friday. The following week has no holidays. On which day does the trade settle?',
    options: ['The same Friday', 'The Monday after', 'The Tuesday after', 'The Wednesday after'],
    answer: 1,
    feedback: {
      0: 'The price is fixed on Friday, but the shares and the money change hands later.',
      2: 'That was right when settlement took two business days, before 28 May 2024.',
      3: 'That is three business days, the rule until 2017.',
    },
    solution: 'Most US share trades settle one business day after the trade (T+1). The weekend does not count, so a Friday trade settles on Monday. Until then each side has a promise, which the clearing house stands behind.',
  },
  {
    id: 'f13-dg-5', lesson: 'market-efficiency', type: 'num', kind: 'numerical',
    prompt: `On the day a company (fictional) reports its results, its share returns −${n(-AB.share, 1)}% and the market −${n(-AB.market, 1)}%. Using the market’s return as the benchmark, what is the share’s abnormal return, in percent? Use a minus sign if it is negative.`,
    answer: AB.share - AB.market, check: () => 2.9 - 1.2, unit: '%', places: 1, tol: 0.05,
    wrong: [
      { value: AB.share, say: 'That is the return itself. Take away what the market did that day.' },
      { value: AB.market - AB.share, say: 'That is the market less the share. The abnormal return is the share less the market.' },
      { value: AB.share + AB.market, say: 'The market’s return is subtracted, not added.' },
    ],
    solution: `−${n(-AB.share, 1)}% − (−${n(-AB.market, 1)}%) = +${n(AB.share - AB.market, 1)}%. The share fell, but by less than the market, so against this benchmark the news looks good. Whether ${n(AB.share - AB.market, 1)}% is a lot depends on how much the share moves on ordinary days.`,
  },
  {
    id: 'f13-dg-6', lesson: 'behavioural-finance', type: 'mc', kind: 'applied',
    prompt: 'Somebody who has never paid more than $120 for a hotel room receives a $900 tax refund and books three nights at $300. “It isn’t money from my pay,” they say. A bonus of $900 last month went straight into savings. Which idea from behavioural finance describes this best?',
    options: ['Herding', 'Anchoring', 'Mental accounting', 'The disposition effect'],
    answer: 2,
    feedback: {
      0: 'Herding is copying what others do. Nobody else’s behaviour is mentioned.',
      1: 'Anchoring is an estimate pulled towards a number seen first. No estimate is being made here.',
      3: 'The disposition effect is about selling investments that have gained sooner than those that have lost.',
    },
    solution: 'The refund sits in its own mental pot, where spending rules are looser, although a dollar of refund buys exactly what a dollar of pay buys. Being $900 better off could change what anybody spends. What points to mental accounting is that the same sum, arriving under another name, was treated differently.',
  },
  {
    id: 'f13-dg-7', lesson: 'bubbles-and-financial-crises', type: 'num', kind: 'numerical',
    prompt: `An investor (fictional) buys ${usd(IN.bought)} of shares with ${usd(IN.own)} of their own money and a loan for the rest. The shares fall ${pc(IN.fall, 0)}%. Ignoring interest, what percentage of the investor’s own money is lost?`,
    answer: inLoss / IN.own * 100, check: () => 2.5 * 18, unit: '%', places: 0, tol: 0.5,
    wrong: [
      { value: IN.fall * 100, say: 'That is the fall in the shares. The loan has to be repaid in full, so the whole loss falls on the investor’s own money.' },
      { value: inLoss / (IN.bought - IN.own) * 100, say: 'That compares the loss with the loan. Compare it with the investor’s own money.' },
    ],
    solution: `The loss is ${pc(IN.fall, 0)}% × ${n(IN.bought)} = ${usd(inLoss)}, and ${n(inLoss)} ÷ ${n(IN.own)} = ${pc(inLoss / IN.own, 0)}%. Leverage is ${n(IN.bought)} ÷ ${n(IN.own)} = ${n(IN.bought / IN.own, 1)}, and it multiplies the fall: ${n(IN.bought / IN.own, 1)} × ${pc(IN.fall, 0)}%.`,
  },
  {
    id: 'f13-dg-8', lesson: 'foreign-exchange-markets', type: 'num', kind: 'applied',
    prompt: `A museum in Chicago (fictional) must pay £${n(MU.pounds)} for a loan of paintings. Its bank quotes GBP/USD ${n(MU.bid, 4)}/${n(MU.ask, 4)}. How many dollars does the museum pay?`,
    answer: MU.pounds * MU.ask, check: () => 40_000 * 1.2516, unit: '$', places: 0, tol: 1,
    wrong: [
      { value: MU.pounds * MU.bid, say: 'The bid is what the bank pays for pounds. The museum is buying them, so it pays the ask.' },
      { value: MU.pounds / MU.ask, say: 'The quote is dollars per pound, so pounds are multiplied by it.' },
    ],
    solution: `The museum buys pounds, the base currency, so it deals at the ask: ${n(MU.pounds)} × ${n(MU.ask, 4)} = ${usd(MU.pounds * MU.ask)}. The customer always gets the less favourable of the two prices.`,
  },
  {
    id: 'f13-dg-9', lesson: 'exchange-rate-parity', type: 'mc', kind: 'conceptual',
    prompt: 'Over many years prices rise about 6% a year in one country and 2% a year in another (both fictional). According to relative purchasing power parity, what should happen to the first country’s currency against the second’s?',
    options: [
      'It should strengthen by about 4% a year, as prices there rise faster',
      'It should stay where it is, since goods trade at one price',
      'It should lose about 6% a year',
      'It should weaken by about 4% a year',
    ],
    answer: 3,
    feedback: {
      0: 'Its money buys less at home each year, so it should be worth less abroad, not more.',
      1: 'An unchanged rate would make the first country’s goods dearer and dearer for foreigners.',
      2: 'What counts is the difference between the two inflation rates, not one of them alone.',
    },
    solution: 'Relative parity says that the exchange rate offsets the difference in inflation: roughly 6% − 2% = 4% a year. The evidence supports it only over long periods. For a payment due in a few months it is close to useless.',
  },
  {
    id: 'f13-dg-10', lesson: 'financial-regulation', type: 'num', kind: 'applied',
    prompt: `A bank (fictional) has ${usd(BA.mortgages)} million of mortgages (risk weight 50%), ${usd(BA.loans)} million of business loans (100%) and ${usd(BA.treasuries)} million of Treasury bonds (0%), and no other assets or commitments. Its common equity tier 1 capital is ${usd(BA.cet1, 1)} million. What is its CET1 ratio, in percent?`,
    answer: BA.cet1 / baRwa * 100, check: () => 7.7 / 70 * 100, unit: '%', places: 1, tol: 0.06,
    wrong: [
      { value: BA.cet1 / (BA.mortgages + BA.loans + BA.treasuries) * 100, say: 'That divides by the assets without their weights. That is a leverage ratio.' },
      { value: BA.cet1 / (BA.mortgages + BA.loans) * 100, say: 'Mortgages carry only half their amount, at a weight of 50%.' },
    ],
    solution: `Risk-weighted assets = 50% × ${BA.mortgages} + 100% × ${BA.loans} + 0% × ${BA.treasuries} = ${usd(baRwa)} million. ${n(BA.cet1, 1)} ÷ ${baRwa} = ${pc(BA.cet1 / baRwa, 1)}%.`,
  },
  {
    id: 'f13-dg-11', lesson: 'ethics-and-professional-standards', type: 'mc', kind: 'conceptual',
    prompt: 'A trader (fictional) learns that a customer is about to place an order for 90,000 shares, and first buys 1,000 of the same shares for a personal account. What is this called?',
    options: ['Churning', 'Front-running', 'Misrepresentation', 'The mosaic approach'],
    answer: 1,
    feedback: {
      0: 'Churning is trading a customer’s account heavily to earn commissions.',
      2: 'Misrepresentation is a false or misleading statement. Here the problem is the trade.',
      3: 'The mosaic approach is a legitimate way for an analyst to combine public facts with small ones that are not material.',
    },
    solution: 'The trader uses knowledge of the customer’s order to trade ahead of it. The order is likely to push the price up, so the trader gains and the customer pays more. In the US, FINRA Rule 5270 bars it for brokers and their staff, with some exceptions.',
  },
];
