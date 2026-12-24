// central-banks-and-monetary-policy.js — F13 · Central banks and monetary policy. Content only; exercises are in
// central-banks-and-monetary-policy.ex.js. Figures from case.js: POLICY (the story's fictional 2031 rates), COASTLINE and
// DERIVED.policy, computed with core/institutions.js. taylor() takes and returns PERCENT (2.9 = 2.9%); everything else is a
// decimal. No new case facts. Real rates are the ones in force in December 2026 and are always printed with their dates.
import { POLICY as P, COASTLINE as K, DERIVED as D } from './case.js?v=51';

const f0 = (x) => Math.round(x).toLocaleString('en-US');
const f2 = (x) => x.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const pc = (x, d = 2) => `${(x * 100).toFixed(d)}%`;
const t2 = (x) => `${x.toFixed(2)}%`;                             // Taylor results are already in percent

const X = D.policy, T = P.taylor, TX = X.taylor, B = D.bank, RR = X.rateRise;
const [lo, hi] = P.range, bills = P.bill.rates.map((r, i) => [r, X.bills[i]]);
const range = `${pc(lo)}–${pc(hi)}`;
const nightly = P.interestOnReserves - P.effective;
const passed = K.deposits.savings * K.repricing.passThrough;

// the corridor: 400 px per percentage point, 4.40% at y = 210
const y = (r) => 210 - (r * 100 - 4.4) * 400;
const lines = [[P.discountRate, 'Discount rate: what banks pay to borrow from the central bank', 'var(--series-3)'], [P.interestOnReserves, 'Interest on reserve balances: what banks earn there', 'var(--series-1)'], [P.effective, 'The market rate: what banks and others actually trade at', 'var(--ink)'], [P.reverseRepo, 'Reverse repo rate: what money funds can earn there', 'var(--series-2)']];
const corridor = `<svg viewBox="0 0 660 200" xmlns="http://www.w3.org/2000/svg" font-family="inherit" font-size="13"><rect x="70" y="${y(hi).toFixed(0)}" width="150" height="${(y(lo) - y(hi)).toFixed(0)}" fill="var(--series-1)" fill-opacity="0.12"/>${lines.map(([r, t, c]) => `<line x1="70" y1="${y(r).toFixed(0)}" x2="220" y2="${y(r).toFixed(0)}" stroke="${c}" stroke-width="2.5"/><text x="60" y="${(y(r) + 4).toFixed(0)}" text-anchor="end" fill="var(--ink)">${pc(r)}</text><text x="232" y="${(y(r) + 4).toFixed(0)}" fill="var(--ink)">${t}</text>`).join('')}<text x="145" y="192" text-anchor="middle" fill="var(--ink-3)">shaded: the target range</text></svg>`;

export default {
  slug: 'central-banks-and-monetary-policy',
  title: 'Central banks and monetary policy',
  blurb: 'See how a central bank sets one overnight interest rate, how that rate reaches a bank, a bond and a café’s loan, and why sensible people disagree about where it should be.',
  status: 'reviewed',
  objectives: [
    'Explain how a central bank keeps an overnight interest rate inside a range when banks hold ample reserves.',
    'Record an asset purchase on the balance sheets of the central bank, a commercial bank and its customer.',
    'Trace how a change in the policy rate reaches bank rates, bond prices, spending and inflation.',
    'Calculate a real interest rate and a one-year bill price, and say which inflation figure you used.',
    'Apply the Taylor rule and evaluate how far its answer depends on numbers nobody can observe.',
  ],
  prerequisites: [
    { lesson: 'f00/interest-and-inflation', why: 'You need nominal and real interest rates.' },
    { lesson: 'f00/market-participants', why: 'It introduces the Federal Reserve and commercial banks.' },
    { text: '“Banks and bank runs” earlier in this module is helpful: it introduces Coastline Bank’s balance sheet.' },
  ],
  case: 'lantern',
  concept: [
    { case: `In spring 2031 Ana Lim is thinking about a credit line for Lantern, a small company with two cafés, a second kitchen and a coffee roastery. Coastline Bank offers up to $${f0(P.creditLine)} at a rate that moves with the central bank’s. In this story the central bank is holding its rate in a range of ${range}, inflation over the past year was ${pc(P.inflation, 1)}, and Ana’s newspaper is full of people who say the rate is far too high or far too low. (These 2031 figures are invented. They are not a forecast.)` },
    { p: 'How does a committee’s decision about one overnight rate reach a café’s loan offer? And how would anyone know whether the committee has chosen well?' },
    { h: 'What a central bank is for' },
    { p: 'A <b>central bank</b> is the bank for banks and the issuer of a country’s money. In the US it is the <g>Federal Reserve</g>. It does many jobs, including the lending in a panic that “Banks and bank runs” describes. This lesson is about one of them, <g>monetary policy</g>: influencing interest rates and financial conditions to steer inflation and employment.' },
    { p: 'In the US, Congress sets the goals: maximum employment, stable prices and moderate long-term interest rates. The Federal Open Market Committee (FOMC) decides how to pursue them. It has chosen to define stable prices as inflation of 2% a year over the longer run, measured by the price index for personal consumption expenditures, and it reaffirmed that in January 2026. It gives no number for maximum employment, because it says that level cannot be measured directly and changes over time.' },
    { p: 'Most rich countries let the central bank set rates without asking the government each time. The case for this independence is that a government facing an election is tempted to choose cheap borrowing now and inflation later. The case against giving it too much freedom is that unelected officials are making choices that help some people and hurt others. The usual compromise is that elected politicians set the goal, and the bank chooses the means and must explain itself in public.' },
    { h: 'The rate it sets is an overnight rate' },
    { p: `A central bank does not set mortgage rates or Coastline’s loan rates. It steers one very short rate, called the <g>policy rate</g>. In the US this is the <i>federal funds rate</i>: what banks and a few other institutions charge each other to lend money overnight. The FOMC announces a target range for it.` },
    { p: `The money being lent is <g>reserve balances</g>: deposits that commercial banks hold at the central bank. Banks use them to pay each other. When Lantern’s customer pays by transfer from another bank, reserves move from that bank’s account to Coastline’s. Coastline held $${K.assets.cash} million of reserves and cash at the end of 2030.` },
    { callout: 'key', title: 'One rate, many consequences', html: 'The central bank controls an overnight rate very tightly. It <b>influences</b> all the rates that matter to households and firms, because lenders compare them with what they could earn safely overnight, now and in the future.' },
  ],
  theory: [
    { h: 'How the rate is kept in its range' },
    { p: `Suppose Coastline has spare reserves tonight. It can leave them at the central bank and earn <g>interest on reserve balances</g>, ${pc(P.interestOnReserves)} in the story. Would it lend them to another bank at 4%? No: it already has a better offer from the safest borrower there is. So this rate acts as a floor under what banks will accept.` },
    { p: `It is a slightly leaky floor. Some large lenders in the overnight market, such as the Federal Home Loan Banks and money market funds, are not allowed to earn that interest, so they accept a little less. For them the central bank offers a second facility, the overnight reverse repo, which pays ${pc(P.reverseRepo)} in the story. Banks also compete to borrow from these lenders and leave the money at the central bank for the higher rate, which pulls the market rate up towards that rate. From above, a bank that can borrow from the central bank at the discount rate of ${pc(P.discountRate)} has little reason to pay a lender much more. The market rate settles between them, at ${pc(P.effective)}.` },
    { figure: { svg: corridor, caption: 'The rates that hold the market rate in its range. Fictional rates, spring 2031.', alt: `Four horizontal lines on a scale of interest rates. From the top: the discount rate at 4.75 percent, interest on reserve balances at 4.65, the market rate at 4.58 and the reverse repo rate at 4.50. The band from 4.50 to 4.75 is shaded as the target range.` } },
    { p: 'To raise or lower the market rate, the central bank changes these rates it sets itself, and the market rate moves with them almost at once. It does not have to change the amount of reserves. This is called an <i>ample-reserves</i> system: banks hold so many reserves that adding or removing a few billion dollars hardly moves the rate.' },
    { callout: 'standards', title: 'The real rates, December 2026', html: 'On 9 December 2026 the FOMC raised its target range by a quarter of a point to 4.00–4.25%. From 10 December 2026 interest on reserve balances was 4.15%, the overnight reverse repo rate 4.00%, and the main discount rate (the primary credit rate) 4.25%. Look up today’s figures before using them.' },
    { h: 'Why the reserve multiplier no longer describes this' },
    { p: 'Many textbooks tell a different story. Banks must keep, say, 10% of deposits as reserves, so each new $100 of reserves lets the banking system create up to $1,000 of deposits, and the central bank controls lending by controlling reserves. Two facts make this a poor description of the US today. Reserve requirements have been <a href="https://www.federalreserve.gov/monetarypolicy/reservereq.htm"><b>zero</b></a> since 26 March 2020, so there is no required ratio to multiply by. And banks hold far more reserves than they need for payments, so a shortage of reserves is not what stops them lending.' },
    { p: `What does limit lending? Whether a creditworthy customer wants a loan at a rate that pays the bank for its funding and risk, and whether the bank has enough capital. When Coastline lends $${f0(P.creditLine)}, it credits the borrower’s account: loan and deposit appear together. It needs reserves only when that money is spent at another bank, and it can get them at about the policy rate.` },
    { h: 'Buying bonds: open market operations and QE' },
    { p: `A central bank can also buy and sell bonds, called <g>open market operations</g>. Before 2008, when reserves were scarce, small daily purchases and sales were how the Fed hit its target. Today routine purchases mainly keep reserves ample. Buying longer-term bonds on a large scale, to push down long-term interest rates, is <g>quantitative easing</g>, or QE.` },
    { p: `Follow the money. Suppose the central bank buys $${P.qe} million of Treasury bonds from a pension fund that banks with Coastline. It pays by adding $${P.qe} million to Coastline’s reserves, and Coastline adds $${P.qe} million to the fund’s deposit.` },
    { table: {
      caption: `A $${P.qe} million purchase of bonds from a customer of Coastline ($ millions; fictional)`,
      head: ['Balance sheet', 'What it owns', 'What it owes'], align: ['l', 'l', 'l'],
      rows: [
        ['Central bank', `+${P.qe} Treasury bonds`, `+${P.qe} reserve balances`],
        ['Coastline Bank', `+${P.qe} reserve balances`, `+${P.qe} customer’s deposit`],
        ['Pension fund', `−${P.qe} Treasury bonds, +${P.qe} deposit`, 'No change'],
      ],
    } },
    { p: 'Nobody has been given anything. The fund swapped a bond for a deposit of the same value. New reserves and a new deposit exist, so “creating money” is accurate, but it is not a gift, and nobody is richer except through any rise in bond prices. The effect is meant to come from what happens next: the fund looks for another long-term investment, bids up its price, and long-term interest rates fall.' },
    { h: 'From the policy rate to a café' },
    { p: 'A rise in the policy rate works through several channels at once.' },
    { list: [
      '<b>Bank rates.</b> Loans with variable rates cost more almost immediately, and new fixed-rate loans soon after. Rates on savings rise too, usually more slowly and by less.',
      `<b>Asset prices.</b> When yields rise, existing bonds fall in price. A bill that pays $${f0(P.bill.face)} in a year is worth $${f2(bills[0][1])} at ${pc(bills[0][0])} and $${f2(bills[2][1])} at ${pc(bills[2][0])}. Shares and houses often come under pressure for the same reason.`,
      '<b>The exchange rate.</b> Higher rates at home tend to attract foreign money and raise the currency, which makes imports cheaper and exports dearer.',
      '<b>Expectations.</b> A ten-year rate depends heavily on where people think short rates will be over ten years. A believable statement can therefore move long rates before the policy rate changes at all.',
    ] },
    { p: 'Households and firms then spend less, firms find it harder to raise prices and hire more slowly, and inflation falls. This takes time, often a year or more, and nobody knows exactly how long. A committee is always setting today’s rate for an economy it cannot yet see.' },
    { h: 'What matters is the real rate' },
    { p: `Borrowing at 4.6% is expensive if prices are flat and cheap if they rise 6% a year. The <g>real interest rate</g> is roughly the nominal rate less inflation. Using the middle of the story’s range, ${pc(X.midpoint, 3)}, and last year’s inflation of ${pc(P.inflation, 1)}, it is about ${pc(X.real.approx, 1)}. But a borrower cares about inflation over the life of the loan. With <i>expected</i> inflation of ${pc(P.expectedInflation, 1)} it is about ${pc(X.realExpected.approx, 1)}. Both are correct answers to different questions, so say which inflation figure you used.` },
    { h: 'A rule for the rate, and its limits' },
    { p: 'In 1993 John Taylor showed that a simple formula had matched the Fed’s decisions well over the previous few years. The <g>Taylor rule</g> starts from a neutral real rate, adds inflation, and then adds half of any excess of inflation over target and half of the <i>output gap</i>: how far the economy’s output is above or below the level it can sustain, in percent.' },
    { p: `Two details matter. First, inflation enters twice. If inflation rises by 1 point, the rule raises the rate by ${X.taylor.perInflationPoint.toFixed(1)} points: 1 to keep the real rate where it was, and 0.5 to push it up. A rate that rose by less than inflation would be a <i>looser</i> policy. Second, the rule needs the <g>neutral rate</g>, the real rate that neither speeds the economy up nor slows it down. No one can observe it. It has to be estimated, and estimates differ.` },
    { table: {
      caption: `The Taylor rule in the story: inflation ${T.inflation}%, output gap +${T.gap}% (fictional)`,
      head: ['Neutral real rate assumed', 'Rate the rule gives', `Against the actual range of ${range}`], align: ['r', 'r', 'l'],
      rows: [
        [`${T.neutral.low}%`, t2(TX.low), 'The actual rate is above the rule'],
        [`${T.neutral.case}%`, t2(TX.case), 'Inside the range'],
        [`${T.neutral.original}% (Taylor’s 1993 value)`, t2(TX.original), 'The actual rate is about a point below the rule'],
      ],
    } },
    { p: 'Same economy, same formula, and the committee is too tight, about right or too loose depending on one unobservable number. The output gap is an estimate as well, and is often revised years later. That is why Taylor himself described the rule as a guide to be used with judgement, not a formula to follow mechanically, and why the Fed publishes several rules and compares them.' },
    { callout: 'note', title: 'Did QE work?', html: 'The case for: when the policy rate was close to zero there was little left to cut, and bond purchases still lowered long-term rates. In a 2020 review Ben Bernanke, who ran the Fed when it began QE, cited a study that put the cumulative fall in the 10-year yield at more than 1.2 percentage points. The case against: the effect on jobs and output is much harder to measure than the effect on yields; gains in asset prices go first to people who own assets; and large holdings can be awkward to unwind. Even the evidence is debated. Fabo and co-authors <a href="https://www.ecb.europa.eu/pub/pdf/scpwps/ecb.wp2584~004629c8e7.en.pdf">compared 54 studies</a> and found that papers written by central bankers reported larger effects on output and inflation than papers by academics. That does not show who is right. It is a reason to check who is measuring.' },
    { h: 'Other central banks' },
    { p: 'The same ideas travel, with different names. The European Central Bank steers mainly with its <a href="https://www.ecb.europa.eu/stats/policy_and_exchange_rates/key_ecb_interest_rates/html/index.en.html">deposit facility rate</a>, which was 2.50% on 22 December 2026, with a rise to 2.75% taking effect the next day. The Bank of England’s Bank Rate was held at 4% in December 2026 by a vote of five to four; the other four members wanted 4.25%. Both aim for inflation of 2%. A five-to-four vote among experts with the same data and the same target is a fair picture of how uncertain the job is.' },
  ],
  formulas: [
    { id: 'taylor-rule', name: 'The Taylor rule',
      tex: String.raw`i = r^{*} + \pi + 0.5\,(\pi - \pi^{*}) + 0.5\,y`,
      where: [[String.raw`i`, 'Policy rate the rule gives', '%'], [String.raw`r^{*}`, 'Neutral real rate', '%'], [String.raw`\pi`, 'Inflation over the past year', '%'], [String.raw`\pi^{*}`, 'Inflation target', '%'], [String.raw`y`, 'Output gap: output above (+) or below (−) its sustainable level', '%']],
      assumptions: 'Work in percents throughout: enter 2.9, not 0.029.',
      note: 'The weights of 0.5 are Taylor’s 1993 choice. Other versions give the output gap a weight of 1.' },
    { id: 'real-rate', name: 'Real interest rate',
      tex: String.raw`r \approx i - \pi, \qquad r = \dfrac{1 + i}{1 + \pi} - 1`,
      where: [[String.raw`r`, 'Real interest rate', ''], [String.raw`i`, 'Nominal interest rate, as a decimal', ''], [String.raw`\pi`, 'Inflation, past or expected, as a decimal', '']],
      assumptions: 'State which inflation rate you used. The first form is close when both rates are small.' },
    { id: 'one-year-bill', name: 'Price of a one-year bill',
      tex: String.raw`P = \dfrac{F}{1 + i}`,
      where: [[String.raw`P`, 'Price today', '$'], [String.raw`F`, 'Amount paid in one year', '$'], [String.raw`i`, 'One-year interest rate, as a decimal', '']],
      assumptions: 'One payment, one year from now, no risk of default.' },
  ],
  examples: [
    { level: 'simple', title: 'One night’s arithmetic, and a bill', fictional: true,
      setup: `A Federal Home Loan Bank will lend $${f0(P.floorTrade.amount / 1e6)} million overnight at ${pc(P.effective)}. Coastline can leave the money at the central bank at ${pc(P.interestOnReserves)}. What does Coastline earn in a night? (Money markets count a year as ${P.floorTrade.dayCount} days.) Separately, what does a one-year bill paying $${f0(P.bill.face)} cost if its rate is ${pc(bills[1][0])}, and if it rises to ${pc(bills[2][0])}?`,
      steps: [
        `The gap between the rates is ${pc(P.interestOnReserves)} − ${pc(P.effective)} = ${pc(nightly)}.`,
        `For one night on $${f0(P.floorTrade.amount)}: ${f0(P.floorTrade.amount)} × ${(nightly).toFixed(4)} ÷ ${P.floorTrade.dayCount} = $${f2(X.floorTrade)}.`,
        `The bill at ${pc(bills[1][0])}: ${f0(P.bill.face)} ÷ ${(1 + bills[1][0]).toFixed(4)} = $${f2(bills[1][1])}.`,
        `At ${pc(bills[2][0])}: ${f0(P.bill.face)} ÷ ${(1 + bills[2][0]).toFixed(2)} = $${f2(bills[2][1])}, a fall of $${f2(bills[1][1] - bills[2][1])}.`,
      ],
      answer: `$${f2(X.floorTrade)} a night. The bill costs $${f2(bills[1][1])}, falling to $${f2(bills[2][1])}.`,
      interpretation: 'The first sum is tiny, but it carries almost no risk, and banks compete to earn it. Their borrowing keeps the market rate from falling far below interest on reserves. The second shows a rate change reaching the price of an asset the same day.' },
    { level: 'challenging', title: 'What QE does to a commercial bank', fictional: true,
      setup: `The central bank buys $${P.qe} million of bonds from a pension fund that banks with Coastline. Coastline has $${f0(B.assets)} million of assets and $${K.equity} million of equity. What changes on its balance sheet, and what happens to its equity as a share of assets?`,
      steps: [
        `The central bank credits Coastline’s reserve account, so assets rise by $${P.qe} million to $${f0(B.assets + P.qe)} million.`,
        `Coastline credits the fund’s deposit account, so liabilities rise by $${P.qe} million too.`,
        `Equity is assets less liabilities. Both rose by the same amount, so it is still $${K.equity} million.`,
        `Equity as a share of assets: ${K.equity} ÷ ${f0(B.assets)} = ${pc(B.equityRatio)} before, and ${K.equity} ÷ ${f0(B.assets + P.qe)} = ${pc(K.equity / (B.assets + P.qe))} after.`,
      ],
      answer: `Reserves and deposits each rise by $${P.qe} million, equity does not change, and equity ÷ assets falls from ${pc(B.equityRatio)} to ${pc(K.equity / (B.assets + P.qe))}.`,
      interpretation: 'Coastline did not ask for the reserves and is no richer. It simply has more very safe assets and more deposits. Banks must keep a minimum ratio of capital to total assets. If a bank is close to that minimum, QE can even make it a little less willing to lend, which is another way in which “more reserves, therefore more lending” goes wrong. (The official ratio counts capital slightly differently, so its figures are a little higher than these. It falls for the same reason. “Financial regulation”, later in this course, builds it.)' },
    { level: 'applied', title: 'Is the rate right, and what would another point do?', fictional: true,
      setup: `Inflation is ${T.inflation}%, the target 2% and the output gap +${T.gap}%. What does the Taylor rule give with a neutral rate of ${T.neutral.case}%, and with ${T.neutral.original}%? Suppose the committee is persuaded by the second and raises rates by 1 point. What happens over a year to Coastline’s net interest income, and to Lantern?`,
      table: { caption: 'Coastline’s assets and debts whose rates change within a year ($ millions; fictional)', head: ['Item', 'Amount', 'Share of a rate change passed on', 'Amount that reprices'], align: ['l', 'r', 'r', 'r'],
        rows: [['Reserves and variable-rate loans', f0(RR.assets), '100%', f0(RR.assets)], ['Savings and money market deposits', f0(K.deposits.savings), pc(K.repricing.passThrough, 0), f0(passed)], ['Certificates of deposit', f0(K.deposits.certificates), '100%', f0(K.deposits.certificates)], ['Advances', f0(K.liabilities.advances), '100%', f0(K.liabilities.advances)]] },
      steps: [
        `Neutral rate ${T.neutral.case}%: ${T.neutral.case} + ${T.inflation} + 0.5 × (${T.inflation} − 2) + 0.5 × ${T.gap} = ${t2(TX.case)}. With ${T.neutral.original}% it is one point higher, ${t2(TX.original)}.`,
        `Coastline’s debts that reprice: ${f0(passed)} + ${f0(K.deposits.certificates)} + ${f0(K.liabilities.advances)} = $${f0(RR.liabilities)} million, against $${f0(RR.assets)} million of assets.`,
        `One point on the difference: (${f0(RR.assets)} − ${f0(RR.liabilities)}) × 1% = −$${(-RR.change).toFixed(1)} million a year, ${pc(RR.shareOfNii, 1)} of its net interest income of $${B.income.nii.toFixed(1)} million.`,
        `Lantern’s existing loans have fixed rates, so their payments do not change. The new $${f0(P.creditLine)} line, if fully drawn, would cost ${f0(P.creditLine)} × 1% = $${f0(X.creditLinePerPoint)} a year more.`,
      ],
      answer: `${t2(TX.case)} or ${t2(TX.original)}. A 1-point rise costs Coastline about $${(-RR.change).toFixed(1)} million in the first year and adds $${f0(X.creditLinePerPoint)} a year to a fully drawn Lantern credit line.`,
      interpretation: `“Higher rates are good for banks” depends on the bank. Coastline’s funding reprices faster than its loans, so it loses at first and recovers as old loans are replaced. For Ana, $${f0(X.creditLinePerPoint)} is not the main worry. Customers whose own loans cost more, and who buy fewer coffees, may matter more.` },
  ],
  demo: [
    { widget: 'cm-taylor', intro: 'Leave inflation and the output gap alone and move only the neutral rate from 0.5% to 2%. Then raise inflation by 1 point and check that the rule’s rate rises by 1.5 points and the real rate by 0.5.' },
    { widget: 'cm-bank', intro: 'How much of a rate rise would Coastline have to pass on to savers before the rise stopped helping it? Find the share at which its income does not change.' },
  ],
  mistakes: [
    { title: '“The Fed sets mortgage rates”', html: 'It steers an overnight rate. A long mortgage rate reflects expected short rates over many years, plus extra for risk and the lender’s costs. Long rates sometimes fall when the policy rate rises, because investors expect lower inflation later.' },
    { title: '“0.5 on inflation is a weak response”', html: `Inflation appears twice in the rule. In all, 1 extra point of inflation adds ${X.taylor.perInflationPoint.toFixed(1)} points to the rate, enough to raise the real rate.` },
    { title: 'Treating QE as cash given to the public', html: 'The seller gives up a bond worth the same as the deposit it receives. Sending cheques to households is a different policy: it is normally decided by a government and leaves the recipients richer.' },
    { title: 'Quoting a real rate without saying which inflation', html: `Last year’s inflation gives ${pc(X.real.approx, 1)} in the story and expected inflation ${pc(X.realExpected.approx, 1)}. Someone who wants to show that policy is loose can pick the first, and someone who wants to show it is tight can pick the second.` },
    { title: 'Multiplying reserves by 1 ÷ the reserve ratio', html: 'The US ratio has been zero since March 2020. Banks lend when they find borrowers worth lending to and have the capital for it. They are not waiting for reserves.' },
  ],
  application: [
    { h: 'Reading a central bank’s announcement' },
    { p: 'An announcement is easier to read with four questions. What did the committee do to its range, and was that a surprise? Prices already include what people expected, so only a surprise should move them much. What did it say about the next decisions? What was the vote? And which of its goals did it say was at risk?' },
    { h: 'What Ana should take from it' },
    { p: `Ana cannot forecast the policy rate, and the table above shows that specialists cannot agree on where it should be today. The useful question is what Lantern could bear. A fully drawn $${f0(P.creditLine)} line costs $${f0(X.creditLinePerPoint)} a year more for each point. Even a 3-point rise would add $${f0(3 * X.creditLinePerPoint)} a year, which Lantern could manage. On a $1 million variable-rate loan the same rise would cost $${f0(30000)} a year. Choosing between fixed and variable is a decision about how much of that risk to carry, not a bet on the next meeting.` },
    { h: 'Judging a claim that policy is wrong' },
    { p: 'When a commentator says rates are “obviously” too high, ask which neutral rate, which measure of inflation, and how large an output gap they are assuming. If the conclusion flips when one of those moves by a point, it was an assumption rather than a finding. This does not make every view equally good. A rate far outside anything the reasonable assumptions produce does call for an explanation.' },
  ],
  summary: [
    'A central bank steers an overnight rate. Other rates follow because lenders compare them with that rate, now and in the future.',
    'With ample reserves, the rate is held in its range by the rates the central bank itself pays and charges, not by rationing reserves.',
    'US reserve requirements have been zero since March 2020, so the textbook reserve multiplier does not describe current practice.',
    'In QE the central bank swaps new reserves for bonds. Reserves and deposits rise, and nobody is given anything.',
    'A rate change works through bank rates, asset prices, the exchange rate and expectations, with long and uncertain delays.',
    `The Taylor rule raises the rate by 1.5 points for each point of inflation. In the story it gives ${t2(TX.case)} or ${t2(TX.original)}, depending on the neutral rate, which nobody can observe.`,
    'Always say which inflation rate a real rate uses, and print the date beside any current policy rate.',
  ],
  glossary: [
    { term: 'Monetary policy', def: 'A central bank’s actions to influence interest rates and financial conditions in order to reach goals such as stable prices and high employment.' },
    { term: 'Policy rate', def: 'The short-term interest rate a central bank sets or steers. In the US it is a target range for the federal funds rate.' },
    { term: 'Reserve balances', def: 'Deposits that commercial banks hold at the central bank and use to pay one another.' },
    { term: 'Interest on reserve balances', def: 'The interest a central bank pays banks on their reserve balances, which sets a floor under the rate at which banks will lend overnight. Abbreviated IORB in the US.' },
    { term: 'Open market operations', def: 'A central bank’s purchases and sales of securities in the market.' },
    { term: 'Quantitative easing', def: 'Large-scale purchases of longer-term bonds by a central bank, paid for with new reserve balances, to lower longer-term interest rates. Abbreviated QE.' },
    { term: 'Taylor rule', def: 'A formula that gives a policy rate from the neutral real rate, inflation, the inflation target and the output gap.' },
    { term: 'Neutral rate', def: 'The real interest rate that neither stimulates nor slows the economy. It cannot be observed and must be estimated.' },
  ],
  references: [
    { text: 'Federal Open Market Committee (9 December 2026). <i>Implementation Note</i> (target range, interest on reserve balances, reverse repo and primary credit rates).', url: 'https://www.federalreserve.gov/newsevents/pressreleases/monetary20261209a1.htm', checked: '2026-12-22' },
    { text: 'Federal Open Market Committee (2026). <i>Statement on Longer-Run Goals and Monetary Policy Strategy</i>, reaffirmed effective 27 January 2026.', url: 'https://www.federalreserve.gov/monetarypolicy/files/FOMC_LongerRunGoals.pdf', checked: '2026-12-22' },
    { text: 'Ihrig, J., Senyuz, Z. and Weinbach, G. C. (2020). Implementing Monetary Policy in an “Ample-Reserves” Regime: The Basics (Note 1 of 3). <i>FEDS Notes</i>, 1 July. For the zero requirement, see also the Federal Reserve’s “Reserve Requirements” page.', url: 'https://www.federalreserve.gov/econres/notes/feds-notes/implementing-monetary-policy-in-an-ample-reserves-regime-the-basics-note-1-of-3-20200701.html', checked: '2026-12-22' },
    { text: 'Taylor, J. B. (1993). Discretion versus policy rules in practice. <i>Carnegie-Rochester Conference Series on Public Policy</i> 39.', url: 'https://web.stanford.edu/~johntayl/Onlinepaperscombinedbyyear/1993/Discretion_versus_Policy_Rules_in_Practice.pdf', checked: '2026-12-22' },
    { text: 'Bernanke, B. S. (2020). <i>The New Tools of Monetary Policy</i>. Brookings Institution. Compare Fabo, B. et al. (2021), “Fifty shades of QE”, ECB Working Paper 2584.', url: 'https://www.brookings.edu/articles/the-new-tools-of-monetary-policy/', checked: '2026-12-22' },
    { text: 'Bank of England (December 2026). <i>Monetary Policy Summary and Minutes</i>. The European Central Bank’s rates are on its “Key ECB interest rates” page.', url: 'https://www.bankofengland.co.uk/monetary-policy-summary-and-minutes/2026/december-2026', checked: '2026-12-22' },
  ],
  checks: [
    { what: 'Interest earned in one night', value: 50e6 * (0.0465 - 0.0458) / 360, shown: X.floorTrade },
    { what: 'Bill at 4.50%', value: 1000 / 1.045, shown: 956.94 },
    { what: 'Bill at 4.75%', value: 1000 / 1.0475, shown: 954.65 },
    { what: 'Bill at 5.00%', value: 1000 / 1.05, shown: 952.38 },
    { what: 'Fall in the bill’s price', value: 1000 / 1.0475 - 1000 / 1.05, shown: 2.27 },
    { what: 'Middle of the range', value: (0.045 + 0.0475) / 2, shown: X.midpoint, tol: 1e-9 },
    { what: 'Real rate with past inflation', value: 0.04625 - 0.029, shown: 0.017, tol: 0.0005 },
    { what: 'Real rate with expected inflation', value: 0.04625 - 0.024, shown: 0.022, tol: 0.0005 },
    { what: 'Taylor rule, neutral rate 1%', value: 1 + 2.9 + 0.5 * 0.9 + 0.5 * 0.5, shown: TX.case },
    { what: 'Taylor rule, neutral rate 2%', value: 2 + 2.9 + 0.5 * 0.9 + 0.5 * 0.5, shown: TX.original },
    { what: 'Taylor rule, neutral rate 0.5%', value: 0.5 + 2.9 + 0.5 * 0.9 + 0.5 * 0.5, shown: TX.low },
    { what: 'Response to one point of inflation', value: 1 + 0.5, shown: TX.perInflationPoint },
    { what: 'Equity to assets before QE', value: 105 / 1400, shown: B.equityRatio, tol: 0.00005 },
    { what: 'Equity to assets after QE', value: 105 / 1450, shown: 0.0724, tol: 0.00005 },
    { what: 'Assets that reprice', value: 78 + 310, shown: RR.assets },
    { what: 'Savings that reprice', value: 720 * 0.4, shown: passed },
    { what: 'Liabilities that reprice', value: 720 * 0.4 + 190 + 60, shown: RR.liabilities },
    { what: 'Change in net interest income, $ millions', value: (388 - 538) * 0.01, shown: RR.change },
    { what: 'Change as a share of net interest income', value: 1.5 / 43.6, shown: 0.034, tol: 0.0005 },
    { what: 'Lantern’s credit line, per point', value: 30000 * 0.01, shown: X.creditLinePerPoint },
    { what: 'Lantern’s credit line, three points', value: 30000 * 0.03, shown: 900 },
    { what: 'A $1 million loan, three points', value: 1e6 * 0.03, shown: 30000 },
    { what: 'Deposits from $100 of reserves at a 10% ratio', value: 100 / 0.1, shown: 1000 },
  ],
};
