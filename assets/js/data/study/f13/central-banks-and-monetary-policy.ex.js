// central-banks-and-monetary-policy.ex.js — F13 · Central banks and monetary policy: widgets, practice and the knowledge check.
// Figures from case.js (POLICY, COASTLINE and DERIVED.policy), computed with core/institutions.js; taylor() works in PERCENT.
// Every num item's `check` recomputes its answer by hand. Rates in the items are fictional unless the item gives a real date.
import { POLICY as P, COASTLINE as K, DERIVED as D } from './case.js?v=52';
import * as N from '../../../core/institutions.js?v=52';

const f0 = (x) => Math.round(x).toLocaleString('en-US');
const r2 = (x) => Math.round(x * 100) / 100 + 0;
const t2 = (x) => `${r2(x) < 0 ? '−' : ''}${Math.abs(r2(x)).toFixed(2)}%`;
const m2 = (x) => `${r2(x) < 0 ? '−' : ''}$${Math.abs(r2(x)).toFixed(2)} million`;

const T = P.taylor, [lo, hi] = P.range.map((x) => r2(x * 100)), RR = D.policy.rateRise, NII = D.bank.income.nii;
const gapAt = (passThrough, points) => N.incomeGap({ assets: RR.assets, liabilities: [{ amount: K.deposits.savings, beta: passThrough }, { amount: K.deposits.certificates, beta: 1 }, { amount: K.liabilities.advances, beta: 1 }], change: points / 100 });

export const widgets = {
  'cm-taylor': {
    type: 'formula', title: 'Taylor rule explorer',
    intro: `Starts at the story’s figures for spring 2031 (fictional), where the actual range is ${lo.toFixed(2)}–${hi.toFixed(2)}%. The target is 2% and both weights are 0.5. Everything is in percent.`,
    inputs: [
      { id: 'pi', label: 'Inflation over the past year', min: 0, max: 10, step: 0.1, value: T.inflation, fmt: 'pct' },
      { id: 'gap', label: 'Output gap', min: -6, max: 6, step: 0.5, value: T.gap, fmt: 'pct' },
      { id: 'rstar', label: 'Neutral real rate', min: 0, max: 3, step: 0.5, value: T.neutral.case, fmt: 'pct' },
    ],
    compute: (v) => {
      const rate = N.taylor({ inflation: v.pi, gap: v.gap, neutral: v.rstar }), xs = [0, 1, 2, 3, 4, 5, 6, 7, 8];
      const off = r2(rate) > hi ? r2(rate) - hi : r2(rate) < lo ? r2(rate) - lo : 0;
      return {
        headline: { label: 'Rate the rule gives', value: t2(rate) },
        rows: [
          ['Neutral real rate + inflation', t2(v.rstar + v.pi)],
          ['Half of inflation above the 2% target', t2(0.5 * (v.pi - 2))],
          ['Half of the output gap', t2(0.5 * v.gap)],
          ['That rate less past inflation (a real rate)', t2(rate - v.pi)],
          ['Compared with the actual range', off === 0 ? 'Inside it' : `${Math.abs(off).toFixed(2)} points ${off > 0 ? 'above' : 'below'} it`],
        ],
        note: rate < 0 ? 'The rule gives a rate below zero. Central banks can’t go far below zero, because people can hold cash instead; this is when they have turned to QE.' : 'Changing the neutral rate moves the answer one for one, and nobody can observe the neutral rate.',
        chart: { kind: 'line', endLabels: false, x: { label: 'Inflation (%)', values: xs },
          series: [{ name: 'Rule at your neutral rate', values: xs.map((x) => r2(N.taylor({ inflation: x, gap: v.gap, neutral: v.rstar }))) },
            { name: 'Rule at a 2% neutral rate', values: xs.map((x) => r2(N.taylor({ inflation: x, gap: v.gap, neutral: 2 }))) },
            { name: 'Rate equal to inflation', values: xs }],
          y: { label: 'Interest rate (%)', format: 'num' } },
      };
    },
  },
  'cm-bank': {
    type: 'formula', title: 'What a rate change does to Coastline’s income in the first year',
    intro: `$${f0(RR.assets)} million of assets and $${f0(K.deposits.certificates + K.liabilities.advances)} million of certificates and advances reprice in full. The pass-through setting applies to $${f0(K.deposits.savings)} million of savings and money market deposits. Fictional.`,
    inputs: [
      { id: 'points', label: 'Change in the policy rate (percentage points)', min: -3, max: 3, step: 0.25, value: 1, fmt: 'num' },
      { id: 'pass', label: 'Share passed on to savers', min: 0, max: 100, step: 1, value: Math.round(K.repricing.passThrough * 100), fmt: 'pct' },
    ],
    compute: (v) => {
      const g = gapAt(v.pass / 100, v.points), xs = [0, 20, 40, 60, 80, 100];
      return {
        headline: { label: 'Change in net interest income over a year', value: m2(g.change) },
        rows: [['Assets that reprice', `$${f0(RR.assets)} million`], ['Debts that reprice', `$${f0(g.liabilities)} million`], ['Assets less debts', `${g.gap < -0.5 ? '−' : ''}$${f0(Math.abs(g.gap))} million`], ['As a share of 2030 net interest income', t2((g.change / NII) * 100)]],
        note: g.gap < 0 ? 'More debts than assets reprice, so a rise in rates costs Coastline money at first and a fall helps it.' : 'At least as many assets as debts reprice, so a rise in rates does not hurt.',
        chart: { kind: 'line', x: { label: 'Share passed on to savers (%)', values: xs }, series: [{ name: 'Change in income', values: xs.map((x) => r2(gapAt(x / 100, v.points).change)) }], y: { label: 'Change in income ($ millions)', format: 'num' } },
      };
    },
  },
};

export const guided = [
  { id: 'f13-cm-g1', type: 'order', kind: 'conceptual',
    prompt: 'A central bank raises its policy rate to bring inflation down. Put the steps by which the rise works through bank loans in order, starting with the first.',
    items: ['The central bank raises the interest it pays on reserves', 'Overnight market rates rise', 'Banks raise the rates on new and variable-rate loans', 'Households and firms borrow and spend less', 'Firms find it harder to raise prices, and inflation slows'],
    hints: ['Which rate does the central bank set directly?', 'Prices respond last, because spending has to change first.'],
    solution: 'The rate the central bank sets moves the overnight market rate, which moves banks’ loan rates, then spending, then prices. The last steps can take a year or more.' },
  { id: 'f13-cm-g2', type: 'num', kind: 'numerical',
    prompt: 'Inflation is 4%, the target 2%, the output gap −1% and the neutral real rate 1%. What policy rate does the Taylor rule give, in percent?',
    answer: 5.5, check: () => 1 + 4 + 0.5 * (4 - 2) + 0.5 * -1, tol: 0.005, unit: '%', places: 2,
    wrong: [{ value: 1.5, say: 'You left out inflation itself. The rule starts from the neutral real rate plus inflation.' }, { value: 6.5, say: 'The output gap is negative, so its half is subtracted.' }, { value: 6, say: 'That leaves out the output gap.' }],
    hints: ['Start with the neutral real rate plus inflation: 1 + 4.', 'Add half of the 2 points above target, then half of the output gap with its sign.'],
    solution: '1 + 4 + 0.5 × 2 + 0.5 × (−1) = 5.50%.' },
  { id: 'f13-cm-g3', type: 'classify', kind: 'conceptual',
    prompt: 'Under an ample-reserves system, what is each of these mainly for?',
    items: ['Interest on reserve balances', 'The overnight reverse repo rate', 'The discount rate', 'Large purchases of ten-year bonds'],
    categories: ['Puts a floor under overnight rates', 'Limits how high overnight rates go', 'Lowers long-term rates'], answer: [0, 0, 1, 2],
    feedback: { 0: 'A bank won’t lend for less than it earns at the central bank.', 1: 'It gives lenders that can’t earn interest on reserves a similar safe choice.', 2: 'A bank that can borrow here has little reason to pay much more elsewhere.', 3: 'This is quantitative easing.' },
    hints: ['Ask whether each is a rate somebody earns or a rate somebody pays.'],
    solution: 'The two rates that lenders can earn hold the market rate up. The rate at which banks can borrow holds it down. Bond purchases act on longer rates.' },
  { id: 'f13-cm-g4', type: 'rows', kind: 'applied',
    prompt: 'The central bank buys $20 million of bonds from an insurance company that banks with Fulmar Bank (fictional). Select every change that appears on <b>Fulmar Bank’s</b> balance sheet.',
    data: { table: { head: ['Item', 'Change ($ millions)'], align: ['l', 'r'], index: 1, rows: [['Reserve balances owned', '+20'], ['Treasury bonds owned', '−20'], ['Customer deposits owed', '+20'], ['Equity', '+20'], ['Loans owned', '+20']] } },
    answer: [0, 2],
    feedback: { 1: 'The insurance company sold the bonds. Fulmar never owned them.', 3: 'Assets and liabilities rose by the same amount, so equity is unchanged.', 4: 'Nobody has borrowed anything.' },
    hints: ['How does the central bank pay, and into whose account does the money finally go?', 'The two sides of the balance sheet must change by the same amount.'],
    solution: 'Rows 1 and 3. Fulmar receives $20 million of reserves and owes its customer $20 million more. Its equity does not change.' },
];

export const independent = [
  { id: 'f13-cm-i1', type: 'num', kind: 'numerical',
    prompt: 'A one-year loan charges 7%, and expected inflation is 3%. What is the expected real interest rate by the exact formula, in percent to two decimal places?',
    answer: 3.88, check: () => (1.07 / 1.03 - 1) * 100, tol: 0.006, unit: '%', places: 2,
    wrong: [{ value: 4, say: 'That is the quick approximation. Divide 1.07 by 1.03 and subtract 1.' }, { value: 10.21, say: 'You multiplied. Inflation reduces what the interest is worth.' }],
    solution: '1.07 ÷ 1.03 − 1 = 3.88%. Subtracting gives 4%, which is close.' },
  { id: 'f13-cm-i2', type: 'num', kind: 'numerical',
    prompt: 'A one-year bill will pay $5,000. The one-year rate rises from 4% to 6%. By how many dollars does the bill’s price fall?',
    answer: 90.71, check: () => 5000 / 1.04 - 5000 / 1.06, tol: 0.02, unit: '$', places: 2,
    wrong: [{ value: 100, say: 'That is 2% of $5,000. The price is $5,000 divided by 1 plus the rate, so work out both prices.' }],
    solution: '5,000 ÷ 1.04 = $4,807.69 and 5,000 ÷ 1.06 = $4,716.98. The price falls by $90.71.' },
  { id: 'f13-cm-i3', type: 'mc', kind: 'conceptual',
    prompt: 'Interest on reserve balances is 3.40%. Why would you not expect the overnight market rate to fall to 2.50%?',
    options: ['The law forbids banks to lend to each other below the target range', 'The central bank would run out of reserves to lend at that rate', 'Banks would borrow at 2.50% and leave the money at 3.40%, pushing the rate up', 'Depositors would withdraw their cash'],
    answer: 2,
    feedback: { 0: 'No law sets the rate at which banks lend to each other. The range is a target.', 1: 'The central bank creates reserves. It can’t run out of them.', 3: 'Overnight lending between banks isn’t something depositors see.' },
    solution: 'The gap is an almost riskless profit. Banks’ demand for the cheap money bids its price back up, close to the interest on reserves.' },
  { id: 'f13-cm-i4', type: 'num', kind: 'applied',
    prompt: 'Fulmar Bank (fictional) has $120 million of assets whose rates change with the policy rate. It has $200 million of savings, to which it passes on 30% of any change, and $90 million of other debts that reprice in full. The policy rate rises by 2 points. By how much does its net interest income change over a year, in $ millions? Use a minus sign for a fall.',
    answer: -0.6, check: () => (120 - 200 * 0.3 - 90) * 0.02, tol: 0.005, unit: '$ million', places: 2,
    wrong: [{ value: -3.4, say: 'You passed the whole rise on to savers. Only 30% reaches them.' }, { value: 0.6, say: 'Right size, wrong sign. More debts than assets reprice.' }, { value: -0.3, say: 'That is the effect of a 1-point rise.' }],
    solution: 'Debts that reprice: 200 × 30% + 90 = $150 million. (120 − 150) × 2% = −$0.6 million.' },
  { id: 'f13-cm-i5', type: 'num', kind: 'numerical',
    prompt: 'The policy rate is 4%. Inflation is 3%, the target 2% and the output gap 0%. What neutral real rate would make the Taylor rule agree with the actual policy rate, in percent?',
    answer: 0.5, check: () => 4 - 3 - 0.5 * (3 - 2), tol: 0.005, unit: '%', places: 2,
    wrong: [{ value: 1, say: 'You forgot the extra half point for inflation above target.' }, { value: 1.5, say: 'Inflation is above target, so the half point is part of the 4%. Subtract it.' }],
    solution: '4 − 3 − 0.5 × 1 = 0.5%. Someone who says this policy is about right is assuming a neutral real rate of about half a percent.' },
  { id: 'f13-cm-i6', type: 'short', kind: 'conceptual',
    prompt: 'A friend says: “QE was just printing money for the rich.” In about 120 words, correct what is inaccurate, then give the strongest version of the worry and the strongest reply.',
    rubric: ['Explains that QE swaps bonds for reserves and deposits of equal value, so it is not a gift', 'States the fair version of the worry: higher asset prices help owners of assets first', 'States a reply: lower long-term rates can support jobs and borrowers when the policy rate is near zero', 'Notes that the size of the effects is disputed'],
    model: 'QE does create new reserves and deposits, but sellers hand over bonds worth the same amount, so nobody is simply given money. The serious worry is about side effects: buying bonds is meant to raise their price, and other assets tend to follow, so households that own assets gain first while others may see little. The best reply is that when the policy rate is near zero there are few other tools, and lower long-term rates help borrowers and support employment, which matters most to people without wealth. How large each effect was is disputed, and studies by central bankers tend to find larger benefits than studies by academics. So the claim is half wrong about the mechanism and raises a fair question about who gains.',
    solution: 'A strong answer corrects the mechanism first, then treats both sides fairly. Which side you find more convincing doesn’t affect the mark.' },
];

export const check = [
  { id: 'f13-cm-k1', type: 'mc', kind: 'conceptual',
    prompt: 'In an ample-reserves system, how does a central bank normally raise the overnight rate?',
    options: ['It raises the rates it pays and charges itself', 'It orders commercial banks to charge each other more for overnight loans', 'It raises the reserve requirement', 'It sells just enough bonds each morning to make reserves scarce'],
    answer: 0,
    feedback: { 1: 'It gives no such order. Banks choose, given what they can earn at the central bank.', 2: 'The US requirement has been zero since 2020.', 3: 'That is closer to how the Fed worked when reserves were scarce, before 2008.' },
    solution: 'With plenty of reserves, small changes in their quantity hardly matter. The rates the central bank pays and charges do the work.' },
  { id: 'f13-cm-k2', type: 'num', kind: 'numerical',
    prompt: 'Inflation is 1%, the target 2%, the output gap −3% and the neutral real rate 1%. What rate does the Taylor rule give, in percent?',
    answer: 0, check: () => 1 + 1 + 0.5 * (1 - 2) + 0.5 * -3, tol: 0.005, unit: '%', places: 2,
    wrong: [{ value: 4, say: 'Both adjustments are negative here: inflation is below target and output is below its sustainable level.' }, { value: 1, say: 'You added the inflation term. Inflation is below target, so subtract half a point.' }],
    solution: '1 + 1 − 0.5 − 1.5 = 0.00%. With a slightly weaker economy the rule would ask for a rate below zero.' },
  { id: 'f13-cm-k3', type: 'mc', kind: 'conceptual',
    prompt: 'Two economists use the same Taylor rule and the same data for inflation and output. One says policy is too tight and the other too loose. What is the likeliest reason?',
    options: ['One of them has made an arithmetic error', 'They hold different views on the neutral rate', 'The rule gives random answers', 'One of them uses nominal rates and the other uses only prices from the bond market'],
    answer: 1,
    feedback: { 0: 'Possible, but there is a much more ordinary reason.', 2: 'The rule is a fixed formula: the same inputs always give the same answer.', 3: 'Both use the rule, which gives a nominal rate.' },
    solution: 'The neutral rate cannot be observed, and it moves the rule’s answer one for one. Half a point of disagreement is enough to change the verdict.' },
  { id: 'f13-cm-k4', type: 'num', kind: 'numerical',
    prompt: 'What is the price today of a one-year bill that pays $2,000, if the one-year rate is 5%? Answer to the nearest cent.',
    answer: 1904.76, check: () => 2000 / 1.05, tol: 0.01, unit: '$', places: 2,
    wrong: [{ value: 1900, say: 'You took 5% off the face value. Divide by 1.05 instead.' }, { value: 2100, say: 'That is what $2,000 would grow to. You need its value today.' }],
    solution: '2,000 ÷ 1.05 = $1,904.76.' },
  { id: 'f13-cm-k5', type: 'mc', kind: 'applied',
    prompt: 'The policy rate rises by 1 point. Lantern has $90,000 of fixed-rate loans and a $30,000 variable-rate line, fully drawn. How much more interest does it pay over the next year?',
    options: ['$1,200', '$900', 'Nothing', '$300'],
    answer: 3,
    feedback: { 0: 'The fixed-rate loans don’t reprice.', 1: 'That is 1% of the loans whose rate is fixed.', 2: 'The line’s rate moves with the policy rate.' },
    solution: 'Only the variable-rate line reprices: 30,000 × 1% = $300. The amounts here are for practice.' },
  { id: 'f13-cm-k6', type: 'fill', kind: 'conceptual',
    prompt: 'Complete the sentences about quantitative easing.',
    text: 'The central bank buys [[0]] and pays with new [[1]]. The seller’s wealth is at first [[2]].',
    blanks: [{ options: ['long-term bonds', 'bank shares', 'foreign currency'], answer: 0 }, { options: ['taxes', 'banknotes', 'reserve balances'], answer: 2 }, { options: ['higher', 'unchanged', 'lower'], answer: 1 }],
    solution: 'QE swaps long-term bonds for reserves and deposits of the same value. The seller holds a different asset, not a larger one.' },
];
