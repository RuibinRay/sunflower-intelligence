// project.js — F13 applied project: Sanderling Bancorp, a bank under examination. It is late April 2031 and the student is
// a (fictional) state examiner’s analyst. Stages: read the bank, measure its capital three ways, run it through a loss of
// uninsured deposits, read the share price’s verdict on its rescue plan, test the plan, size a euro position, judge two
// matters of conduct, and write the examiner a memo.
// Data: case.js SANDERLING, SANDERLING_SERIES and PROJECT_DERIVED (project only). Facts stated here for the student:
//   - the run stages ignore tax and mark every bond, pledged ones included, at today’s price;
//   - the share issue is taken as certain, with no fees, and its cash as held at a 0% weight (stages 4 and 5 say so);
//   - the bank’s published reports had already shown the available-for-sale loss; Petrov’s plan was finished by 3 April;
//   - existing owners buy none of the new shares;
//   - the announcement of 8 April held two pieces of news at once (bond sale and share issue), which the study cannot part.
// What stage 4 claims: the fall was far outside the share’s ordinary days; the new shares’ low price alone would explain a
// price of about $10.34, not $8.53; the study names no cause. The share prices are SIMULATED and chosen, and say so.
// Bank rules are the course’s simple rulebook; US law is as in force in December 2026, for teaching. Checks are hand
// arithmetic.
import { SANDERLING as S, SANDERLING_SERIES as DAYS, PROJECT_DERIVED as PD, RULEBOOK as RB, sanderlingRun } from './case.js?v=52';
import * as N from '../../../core/institutions.js?v=52';

const sum = (a) => a.reduce((s, x) => s + x, 0);
const n = (x, d = 0) => x.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const neg = (x, d) => x < 0 && Number(Math.abs(x).toFixed(d)) !== 0;
const usd = (x, d = 0) => `${neg(x, d) ? '−' : ''}$${n(Math.abs(x), d)}`;
const num = (x, d = 0) => `${neg(x, d) ? '−' : ''}${n(Math.abs(x), d)}`;
const pc = (x, d = 1) => `${neg(x * 100, d) ? '−' : ''}${(Math.abs(x) * 100).toFixed(d)}`;
const m = (x, d = 0) => `${usd(x, d)} million`;

// ——— the year’s income and the balance sheet, $ millions
const A = S.assets, L = S.liabilities, I = S.income, INC = PD.income;
const INTEREST_IN = sum(Object.values(I.interestIncome)), INTEREST_OUT = sum(Object.values(I.interestExpense));
const SIZE = sum(Object.values(A)), DEPOSITS = L.insuredDeposits + L.uninsuredDeposits;
const COASTLINE = { nim: 3.32, cet1: 11.25, breaking: 49.7 };                  // the lessons’ bank, percent, for comparison
// ——— capital
const RWA = PD.capital.rwa.total, CET1 = PD.capital.cet1, AFS_ONLY = CET1 - PD.afsLossAfterTax, HTM_TAX = PD.htmLoss * (1 - S.taxRate), MARKED = PD.capital.marked;
const AFS_GROSS = S.securities.afsCost - A.afs, BONDS_COST = S.securities.afsCost + A.htm;
// ——— the run
const UN = L.uninsuredDeposits, R = PD.run, FREE = { cost: A.htm - S.securities.pledged.cost, fair: S.securities.htmFair - S.securities.pledged.fair };
const MARKED_EQ = S.equity - PD.htmLoss, AT = R.at, W = S.run.window, PLEDGE_BONDS = A.afs + FREE.fair;
const LOANS_AT_BREAK = R.need + MARKED_EQ;
// ——— the announcement
const ST = PD.market.study, DAY0 = DAYS.find((r) => r.day === 0), EVE = DAYS.find((r) => r.day === -1), AR0 = ST.adjusted.windows[0].car, SD = ST.adjusted.sd;
const LATE = DAYS.filter((r) => r.day >= -20 && r.day <= -1).map((r) => r.stock - r.market), SD_LATE = N.sd(LATE);
const CAP = PD.market.marketCap, NEW = PD.after.newShares, PLAIN = (CAP + S.news.issue) / (S.shares + NEW);
const IMPLIED = DAY0.price * (S.shares + NEW) - S.news.issue, BUYERS = NEW * (DAY0.price - S.news.issuePrice);
const WIN = ['on 8 April alone', '7 to 9 April', '25 March to 7 April (the ten days before)', '10 to 23 April (days 2 to 10 after)'];
const SIM = 'Simulated data. We chose this simulated series because it shows a clear fall on the day of the news and little drift around it. It is an illustration, not evidence of how bank shares behave.';
// ——— after the plan
const AF = PD.after, SALE = AF.sale, RAISE = AF.raise, BPS = AF.bookPerShare;
// cash and the window once the bonds are sold and the shares issued; the same loans are pledged as before
const WINDOW_AFTER = A.cash + A.afs + S.news.issue + W.securities * FREE.fair + W.loans * W.pledgedLoans, SPARE_AFTER = WINDOW_AFTER - UN;
// ——— euros
const EU = S.euro, SPOT = 1.12, FWD = 1.1297, EURO_USD = EU.loans * SPOT;
// ——— conduct
const P = S.conduct.petrov, O = S.conduct.okonkwo, P_PRICE = DAYS.find((r) => r.date === P.date).price;

const balance = {
  head: ['Assets', '$m', 'Liabilities and equity', '$m'], align: ['l', 'r', 'l', 'r'], caption: 'Sanderling Bancorp, 31 March 2031, $ millions (fictional)',
  rows: [
    ['Cash and reserves', num(A.cash), 'Insured deposits', num(L.insuredDeposits)],
    [`Bonds available for sale (cost ${n(S.securities.afsCost)})`, num(A.afs), 'Uninsured deposits', num(L.uninsuredDeposits)],
    [`Bonds held to maturity (worth ${n(S.securities.htmFair)})`, num(A.htm), 'Advances', num(L.advances)],
    [`Loans (${n(S.mortgages)} are mortgages)`, num(A.loans), 'Subordinated debt', num(L.subordinatedDebt)],
    ['Allowance for loan losses', num(A.allowance), 'Other', num(L.other)],
    [`Other (${S.goodwill} is goodwill)`, num(A.other), 'Equity', num(S.equity)],
    ['Total', num(SIZE), 'Total', num(sum(Object.values(L)) + S.equity)],
  ],
};

const TOOLS = {
  capital: {
    type: 'formula', title: 'One bank, several ratios',
    intro: 'Choose how much of each unrealised loss to count against capital, and how much new equity to add. Risk-weighted assets stay at the 31 March figure.',
    inputs: [
      { id: 'afs', label: 'Share of the available-for-sale loss counted (%)', min: 0, max: 100, step: 10, value: 0, fmt: 'int' },
      { id: 'htm', label: 'Share of the held-to-maturity loss counted (%)', min: 0, max: 100, step: 10, value: 0, fmt: 'int' },
      { id: 'raise', label: 'New equity ($ millions)', min: 0, max: 300, step: 10, value: 0, fmt: 'int' },
    ],
    compute: (v) => {
      const c = CET1 - v.afs / 100 * PD.afsLossAfterTax - v.htm / 100 * HTM_TAX + v.raise, room = c - RB.line * RWA;
      return {
        headline: { label: 'CET1 ratio', value: `${pc(c / RWA, 2)}%` },
        rows: [['CET1 capital', m(c, 1)], ['Risk-weighted assets', m(RWA)], [`Room above the ${pc(RB.line, 0)}% line`, m(room, 1)]],
        note: room < 0 ? 'Below the line on this measure. Only the reported ratio decides whether the rule is met.' : 'Above the line on this measure.',
      };
    },
  },
  run: {
    type: 'formula', title: 'How far can the loans be marked down?',
    intro: 'Uninsured depositors leave and nothing can be borrowed. Cash goes first, then the bonds that are not pledged, then loans at the discount you set. Every bond is marked to today’s price and tax is ignored.',
    inputs: [
      { id: 'share', label: 'Share of uninsured deposits that leaves (%)', min: 5, max: 100, step: 5, value: 100, fmt: 'int' },
      { id: 'discount', label: 'Discount on loans sold (%)', min: 0, max: 60, step: 1, value: 20, fmt: 'int' },
    ],
    compute: (v) => {
      const out = v.share / 100 * UN, r = sanderlingRun(v.discount / 100, out), grid = Array.from({ length: 13 }, (_, i) => i * 5);
      return {
        headline: { label: 'Marked equity afterwards', value: m(r.markedEquity, 1) },
        rows: [['Withdrawals', m(out)], ['Raised by selling loans', m(r.loansNeeded)], ['Book value of loans sold', m(r.loansSold, 1)], ['Loss on those loans', m(r.loanLoss, 1)]],
        note: r.loansNeeded > 0 ? 'The line shows marked equity at each discount for this share of withdrawals.' : 'Cash and unpledged bonds cover these withdrawals, so no loan has to be sold and the discount does not matter.',
        chart: { kind: 'line', x: { label: 'Discount on loans (%)', values: grid }, series: [{ name: 'Marked equity ($ millions)', values: grid.map((d) => sanderlingRun(d / 100, out).markedEquity) }], y: { label: '$ millions', format: 'num' } },
      };
    },
  },
  market: {
    type: 'formula', title: 'What would a share be worth after the issue?',
    intro: 'Set what the bank is worth without the new money. The tool adds the cash raised and divides by all the shares. It says what a price would mean, not what the price should be.',
    inputs: [
      { id: 'worth', label: 'Worth of the bank before the new money ($ millions)', min: 250, max: 550, step: 1, value: 448, fmt: 'int' },
      { id: 'raise', label: 'Money raised ($ millions)', min: 50, max: 250, step: 10, value: 150, fmt: 'int' },
      { id: 'price', label: 'Price of the new shares ($)', min: 6, max: 11.2, step: 0.1, value: 8.4, fmt: 'num' },
    ],
    compute: (v) => {
      const more = v.raise / v.price, each = (v.worth + v.raise) / (S.shares + more);
      return {
        headline: { label: 'Worth of each share after the issue', value: usd(each, 2) },
        rows: [['New shares', `${n(more, 2)} million`], ['Existing owners’ part of the bank', `${pc(S.shares / (S.shares + more))}%`], ['Gain (or loss) to buyers of the new shares', m(more * (each - v.price), 1)]],
        note: `Before the news a share cost ${usd(EVE.price, 2)}; it closed at ${usd(DAY0.price, 2)} on the day.`,
      };
    },
  },
  euro: {
    type: 'formula', title: 'How much does the euro matter?',
    intro: `The bank has €${EU.loans} million of loans funded in dollars. Move the euro and choose how much is hedged. The ratio uses 31 March’s risk-weighted assets.`,
    inputs: [
      { id: 'fall', label: 'Fall in the euro (%)', min: 0, max: 30, step: 1, value: 8, fmt: 'int' },
      { id: 'hedged', label: 'Share hedged (%)', min: 0, max: 100, step: 10, value: 0, fmt: 'int' },
    ],
    compute: (v) => {
      const loss = EURO_USD * v.fall / 100 * (1 - v.hedged / 100), after = loss * (1 - S.taxRate);
      return {
        headline: { label: 'Loss before tax', value: m(loss, 2) },
        rows: [['Loss after tax', m(after, 2)], ['Effect on the CET1 ratio', `${n(after / RWA * 1e4, 1)} basis points`], ['Loss waiting in the held-to-maturity bonds, for comparison', m(PD.htmLoss)]],
        note: 'The forward points are left out: they are the difference between two interest rates.',
      };
    },
  },
};

export default {
  title: 'Sanderling Bancorp: a bank under examination',
  brief: [
    { p: `It is late April 2031. You are an analyst for a state bank examiner. Six weeks ago Gull Rock Savings Bank failed in a run, and your office is now looking at Sanderling Bancorp, a listed regional bank with ${usd(SIZE / 1000, 1)} billion of assets. On 8 April it announced a plan: sell every bond it holds as available for sale, and raise ${m(S.news.issue)} by issuing shares.` },
    { p: `The examiner wants to know whether Sanderling is solvent, whether it is liquid, whether its plan is enough, and whether two matters of conduct need to go further. Amounts are in millions of dollars unless an item says otherwise. The tax rate is ${pc(S.taxRate, 0)}%. The capital rules are the course’s simple rulebook, modelled on the US standardised approach in force in 2026, with a line of ${pc(RB.line, 0)}% for CET1. Legal points follow US law as in force in December 2026 and are for teaching, not legal advice.` },
    { p: 'Sanderling, Gull Rock, every person and every figure are fictional, and the daily share prices are SIMULATED. The analyst’s job is to measure, to say what the measures leave out, and to refer matters of conduct. It is not to decide guilt.' },
  ],
  deliverables: [
    'The bank’s margin and income, and the share of its deposits that is not insured.',
    'Its CET1 ratio as reported, with the available-for-sale loss counted, and with every bond marked to market.',
    'A run with and without the central bank’s window, with the assumptions stated.',
    'A reading of the share price on 8 April that says what an event study can and cannot show.',
    'The capital ratios after the plan, the size of the euro position, and two referrals tied to a duty.',
    'A memo of 350–450 words to the examiner.',
  ],
  stages: [
    {
      id: 'read', title: 'Read the bank',
      html: `Start with what Sanderling earns and who lends to it. For comparison, Coastline, the bank in the lessons, had a net interest margin of ${COASTLINE.nim}%.`,
      items: [
        { id: 'f13-pj-1', type: 'steps', kind: 'numerical',
          prompt: `The table gives a year’s income at the 31 March balances. Earning assets (cash, bonds at cost and loans) are ${m(I.earningAssets)}, and the tax rate is ${pc(S.taxRate, 0)}%.`,
          data: { table: { head: ['A year at the 31 March balances', '$m'], align: ['l', 'r'], rows: [['Interest received', n(INTEREST_IN, 1)], ['Interest paid', n(INTEREST_OUT, 1)], ['Provision for loan losses', n(I.provision, 1)], ['Fees received', n(I.fees, 1)], ['Running costs', n(I.costs, 1)]] } },
          steps: [
            { id: 'f13-pj-1a', type: 'num', kind: 'numerical', prompt: 'What is the net interest margin, in percent (2 decimals)?',
              answer: INC.nim * 100, check: () => (391.2 - 209.6) / 8_320 * 100, unit: '%', places: 2, tol: 0.012,
              wrong: [
                { value: INTEREST_IN / I.earningAssets * 100, say: 'That is the yield on the assets. Take the interest paid off first.' },
                { value: INC.nii / SIZE * 100, say: 'That divides by all assets. The margin is measured on earning assets.' },
              ] },
            { id: 'f13-pj-1b', type: 'num', kind: 'numerical', prompt: 'What is net income, in $ millions (1 decimal)?',
              answer: INC.netIncome, check: () => (391.2 - 209.6 - 20 + 46 - 168) * 0.75, unit: '$ million', places: 1, tol: 0.12,
              wrong: [
                { value: INC.preTax, say: 'That is income before tax.' },
                { value: (INC.preTax + I.provision) * (1 - S.taxRate), say: 'That leaves out the provision, the year’s expected loan losses.' },
              ] },
          ],
          solution: `Net interest income = ${n(INTEREST_IN, 1)} − ${n(INTEREST_OUT, 1)} = ${m(INC.nii, 1)}, a margin of ${pc(INC.nim, 2)}% on ${n(I.earningAssets)}. Then ${n(INC.nii, 1)} − ${I.provision} + ${I.fees} − ${I.costs} = ${n(INC.preTax, 1)} before tax and ${m(INC.netIncome, 1)} after it, a return on assets of ${pc(INC.roa, 2)}%. The bonds explain much of the thin margin: they earn 2.6% while deposits that pay interest cost 2.9%. The bank makes a profit, but at this pace it would take about ${n(PD.htmLoss * (1 - S.taxRate) / INC.netIncome, 0)} years of income to cover the after-tax loss waiting in the bonds it holds to maturity, which the next stage measures.` },
        { id: 'f13-pj-2', type: 'steps', kind: 'applied',
          prompt: 'Now look at the deposits.', data: { table: balance },
          steps: [
            { id: 'f13-pj-2a', type: 'num', kind: 'numerical', prompt: 'What percentage of deposits is uninsured?',
              answer: PD.uninsuredShare * 100, check: () => 3_300 / 7_000 * 100, unit: '%', places: 0, tol: 0.6,
              wrong: [
                { value: UN / SIZE * 100, say: 'That is a share of the whole balance sheet. Divide by deposits.' },
                { value: UN / L.insuredDeposits * 100, say: 'That compares uninsured deposits with insured ones. Divide by the two together.' },
              ] },
            { id: 'f13-pj-2b', type: 'mc', kind: 'conceptual', prompt: 'What does that percentage tell the examiner?',
              options: ['What part of the deposits will leave if there is a run', 'That the bank has broken the rules of deposit insurance', 'How much could leave for fear of loss, not how much will', 'That large depositors already doubt the bank'],
              answer: 2,
              feedback: {
                0: 'Some uninsured depositors stay, because they borrow from the bank or pay their staff through it. Some insured ones leave.',
                1: 'A bank may hold deposits above the limit. The part above it is simply not covered.',
                3: 'They have left their money there so far. The figure says what they stand to lose, not what they believe.',
              } },
          ],
          solution: `${n(UN)} ÷ (${n(L.insuredDeposits)} + ${n(UN)}) = ${pc(PD.uninsuredShare, 0)}%. Silicon Valley Bank’s share was about 94% before it failed in March 2023, so Sanderling’s is far lower. It is still ${usd(UN / 1000, 1)} billion that has a reason to watch the news. The balance sheet does not show how many depositors that is. A few large accounts that talk to one another would be more dangerous than thousands of small firms, so the examiner should ask for a list.` },
      ],
    },
    {
      id: 'capital', title: 'Measure its capital three ways',
      html: `Reported capital leaves out losses on bonds that have not been sold. Sanderling’s equity of ${m(S.equity)} is already ${m(PD.afsLossAfterTax)} lower for the after-tax loss on its available-for-sale bonds, but its CET1 is worked out before that loss, as US rules in 2026 let most banks choose. The loss on bonds held to maturity appears only in a note.`,
      tool: { kind: 'widget', widget: TOOLS.capital },
      items: [
        { id: 'f13-pj-3', type: 'num', kind: 'numerical',
          prompt: 'Work out risk-weighted assets, in $ millions, from the amounts and weights in the table. The bonds are taken at cost, and only 40% of the unused credit lines counts.',
          data: { table: { head: ['Exposure', '$m', 'Weight'], align: ['l', 'r', 'r'], rows: PD.capital.rwa.rows.map((r) => [r.name, n(r.amount), r.conversion ? '40% × 100%' : `${pc(r.weight, 0)}%`]) } },
          answer: RWA, check: () => 540 + 900 + 3_400 + 210 + 200, unit: '$ million', places: 0, tol: 1,
          wrong: [
            { value: RWA + (1 - RB.creditLineConversion) * S.creditLines, say: 'That counts the unused credit lines in full. Only 40% of them is converted into an exposure.' },
            { value: RWA - RB.weights.agencies * BONDS_COST, say: 'That gives the agency bonds a weight of 0%. Treasuries have that weight; agencies carry 20%.' },
          ],
          solution: `20% × ${n(BONDS_COST)} + 50% × ${n(S.mortgages)} + ${n(A.loans - S.mortgages)} + ${n(A.other - S.goodwill)} + 40% × ${S.creditLines} = ${n(BONDS_COST * 0.2)} + ${n(S.mortgages / 2)} + ${n(A.loans - S.mortgages)} + ${n(A.other - S.goodwill)} + ${n(S.creditLines * 0.4)} = ${m(RWA)}. The bonds are a third of the bank and only a tenth of this figure. The weights measure the risk of not being repaid. They say nothing about the risk that interest rates rise.` },
        { id: 'f13-pj-4', type: 'steps', kind: 'applied',
          prompt: `CET1 as reported is equity of ${n(S.equity)}, plus the ${n(PD.afsLossAfterTax)} of after-tax available-for-sale loss that the rule leaves out, less goodwill of ${S.goodwill}. The loss on held-to-maturity bonds is ${n(A.htm)} − ${n(S.securities.htmFair)} before tax. Take tax at ${pc(S.taxRate, 0)}% off every loss, and use risk-weighted assets of ${m(RWA)} throughout. Give each ratio in percent to 2 decimals.`,
          steps: [
            { id: 'f13-pj-4a', type: 'num', kind: 'numerical', prompt: 'What is the CET1 ratio as reported?',
              answer: PD.capital.cet1Ratio * 100, check: () => 595 / 5_250 * 100, unit: '%', places: 2, tol: 0.04,
              wrong: [
                { value: S.equity / RWA * 100, say: 'That is equity as it stands. Add back the loss that the rule leaves out, and take off goodwill.' },
                { value: PD.capital.leverage * 100, say: 'That divides by total assets, which gives the leverage ratio.' },
              ] },
            { id: 'f13-pj-4b', type: 'num', kind: 'numerical', prompt: 'What is it if the available-for-sale loss is counted, and only that?',
              answer: AFS_ONLY / RWA * 100, check: () => (560 - 40) / 5_250 * 100, unit: '%', places: 2, tol: 0.04,
              wrong: [
                { value: (CET1 - AFS_GROSS) / RWA * 100, say: 'That takes off the loss before tax.' },
                { value: (AFS_ONLY - PD.afsLossAfterTax) / RWA * 100, say: 'That takes the loss off twice. Equity is already lower by it.' },
              ] },
            { id: 'f13-pj-4c', type: 'num', kind: 'numerical', prompt: 'What is it with every bond marked to market?',
              answer: PD.capital.markedRatio * 100, check: () => (595 - 75 - 202.5) / 5_250 * 100, unit: '%', places: 2, tol: 0.04,
              wrong: [
                { value: (CET1 - HTM_TAX) / RWA * 100, say: 'That counts the held-to-maturity loss only. The available-for-sale loss belongs here as well.' },
                { value: (AFS_ONLY - PD.htmLoss) / RWA * 100, say: 'That takes the held-to-maturity loss off before tax.' },
              ] },
          ],
          solution: `Reported: ${S.equity} + ${n(PD.afsLossAfterTax)} − ${S.goodwill} = ${n(CET1)}, and ${n(CET1)} ÷ ${n(RWA)} = ${pc(PD.capital.cet1Ratio, 2)}%. With the available-for-sale loss: ${n(AFS_ONLY)} ÷ ${n(RWA)} = ${pc(AFS_ONLY / RWA, 2)}%. With every bond marked: ${n(AFS_ONLY)} − ${pc(1 - S.taxRate, 0)}% × ${n(PD.htmLoss)} = ${n(MARKED, 1)}, or ${pc(PD.capital.markedRatio, 2)}%. The reported figure is almost the same as Coastline’s ${COASTLINE.cet1}%, so that ratio alone would have told the examiner that nothing was unusual. The rule that US agencies issued in December 2026, for banks with $100 billion or more in assets, is read as reaching the middle measure, not the last. Sanderling, with ${usd(SIZE / 1000, 1)} billion, is far too small for it.` },
        { id: 'f13-pj-5', type: 'mc', kind: 'applied',
          prompt: `The rule’s line for CET1 is ${pc(RB.line, 0)}%, and it is applied to the reported ratio. Which reading of your three ratios would you put to the examiner?`,
          options: [
            'The bank has broken the rule, because its marked ratio is under the line',
            'It meets the rule, but would be below the line if every bond’s loss were counted',
            'It is safe, because the reported ratio is the only one that the law recognises',
            'Its real ratio must lie halfway between the reported figure and the marked one',
          ],
          answer: 1,
          feedback: {
            0: 'The rule uses the reported ratio, and that is well above the line. The marked ratio is a warning, not a breach.',
            2: 'The law decides which ratio is tested, not which losses exist. The bonds really are worth less than the books say.',
            3: 'Nothing makes the average meaningful. Which figure matters depends on whether the bonds have to be sold.',
          },
          solution: `Each ratio answers its own question. The reported one says whether the rule is met: it is. The marked one says what would be left if every bond were sold at today’s price: ${m(MARKED, 1)}, under the ${m(RB.line * RWA, 1)} that the line asks for, though far from nothing. (Selling the bonds would also remove ${n(RB.weights.agencies * BONDS_COST)} of risk-weighted assets, and the ratio would still be only ${pc(MARKED / (RWA - RB.weights.agencies * BONDS_COST))}%.) If depositors stay, the bonds are repaid in full and the loss fades. So whether the marked figure matters depends on the depositors, which is the next stage.` },
      ],
    },
    {
      id: 'run', title: 'Run it',
      html: `A stress test is a “what if”, not a forecast. Here uninsured depositors leave and insured ones stay. The bank uses its cash first, then the bonds that are not pledged: ${m(A.afs)} available for sale and held-to-maturity bonds that cost ${m(FREE.cost)} and are worth ${m(FREE.fair)}. The other held-to-maturity bonds are pledged for its advances and cannot be sold. For comparison, Coastline’s breaking discount, with all its uninsured money gone and no borrowing, was ${COASTLINE.breaking}%.`,
      tool: { kind: 'widget', widget: TOOLS.run },
      items: [
        { id: 'f13-pj-6', type: 'steps', kind: 'applied',
          prompt: `Uninsured deposits are ${m(UN)} and cash is ${m(A.cash)}. Nothing can be borrowed.`,
          steps: [
            { id: 'f13-pj-6a', type: 'num', kind: 'numerical', prompt: `If ${pc(S.run.dayOneShare, 0)}% of the uninsured deposits leave in one day, how much must the bank find beyond its cash, in $ millions?`,
              answer: R.dayOne - A.cash, check: () => 825 - 420, unit: '$ million', places: 0, tol: 0.5,
              wrong: [{ value: R.dayOne, say: 'That is the whole sum withdrawn. The cash pays part of it.' }] },
            { id: 'f13-pj-6b', type: 'num', kind: 'applied', prompt: 'If all of them leave, how much must be raised by selling loans, in $ millions?',
              answer: R.need, check: () => 3_300 - 420 - 900 - 841, unit: '$ million', places: 0, tol: 0.5,
              wrong: [
                { value: UN - A.cash - A.afs - FREE.cost, say: `That counts the held-to-maturity bonds at cost. They would sell for ${n(FREE.fair)}.` },
                { value: UN - A.cash - A.afs - S.securities.htmFair, say: 'That sells the pledged bonds as well. They already secure the advances.' },
              ] },
          ],
          solution: `${pc(S.run.dayOneShare, 0)}% × ${n(UN)} = ${n(R.dayOne)}, which is ${n(R.dayOne - A.cash)} more than the cash. For the whole ${n(UN)}, cash and unpledged bonds bring ${n(A.cash)} + ${n(A.afs)} + ${n(FREE.fair)} = ${n(R.liquid)}, so loans must bring ${m(R.need)}. Selling the free held-to-maturity bonds also turns a loss of ${n(R.layerLoss)} from a note into a fact.` },
        { id: 'f13-pj-7', type: 'steps', kind: 'applied',
          prompt: `Take the case where all uninsured deposits leave and selling loans must raise ${m(R.need)}. Start from marked equity: ${n(S.equity)} − ${n(PD.htmLoss)} = ${m(MARKED_EQ)}, with every bond, pledged ones included, at today’s price and tax ignored, since a bank making losses may have no tax to save.`,
          steps: [
            { id: 'f13-pj-7a', type: 'num', kind: 'numerical', prompt: 'At what discount on the loans sold is marked equity used up, in percent (1 decimal)?',
              answer: R.breakingDiscount * 100, check: () => 290 / 1_429 * 100, unit: '%', places: 1, tol: 0.1,
              wrong: [
                { value: MARKED_EQ / R.need * 100, say: 'That divides by the cash raised. The discount is taken off the book value of the loans sold, which is the cash raised plus the loss.' },
                { value: S.equity / (S.equity + R.need) * 100, say: 'That uses equity from the balance sheet, which leaves out the loss on the held-to-maturity bonds.' },
              ] },
            { id: 'f13-pj-7b', type: 'num', kind: 'numerical', prompt: `What would marked equity be if the loans sold at a ${pc(S.run.discounts[1], 0)}% discount, in $ millions? Use a minus sign if it is below zero.`,
              answer: AT[1].markedEquity, check: () => 290 - 1_139 / 0.7 * 0.3, unit: '$ million', places: 0, tol: 0.7,
              wrong: [
                { value: MARKED_EQ - S.run.discounts[1] * R.need, say: 'That takes 30% of the cash raised. To raise that cash the bank must sell loans with a larger book value, and the loss is 30% of that.' },
                { value: AT[1].bookEquity, say: 'That leaves the pledged bonds at cost. The question marks every bond to today’s price.' },
              ] },
          ],
          solution: `At the breaking point the loans sold have a book value of ${n(R.need)} + ${n(MARKED_EQ)} = ${n(LOANS_AT_BREAK)}, and ${n(MARKED_EQ)} ÷ ${n(LOANS_AT_BREAK)} = ${pc(R.breakingDiscount)}%. At ${pc(S.run.discounts[1], 0)}% the bank must sell ${n(R.need)} ÷ 0.7 = ${n(AT[1].loansSold, 1)} of loans and loses ${n(AT[1].loanLoss, 1)}, which leaves ${num(AT[1].markedEquity, 1)}. At ${pc(S.run.discounts[0], 0)}% it would have ${n(AT[0].markedEquity, 2)} left. Coastline could take ${COASTLINE.breaking}%. The two banks report almost the same capital ratio, and one could stand more than twice the discount.` },
        { id: 'f13-pj-8', type: 'steps', kind: 'applied',
          prompt: `Now let the bank borrow at the central bank’s window. It can pledge ${m(PLEDGE_BONDS)} of bonds, valued at today’s prices, for ${pc(W.securities, 0)}% of their value, and ${m(W.pledgedLoans)} of loans that the window has already checked, for ${pc(W.loans, 0)}%. It also has ${m(A.cash)} of cash.`,
          steps: [
            { id: 'f13-pj-8a', type: 'num', kind: 'applied', prompt: `By how much would cash and the window together fall short of all ${m(UN)} of uninsured deposits, in $ millions?`,
              answer: R.windowShort, check: () => 3_300 - 420 - 0.95 * 1_741 - 1_120, unit: '$ million', places: 0, tol: 0.7,
              wrong: [
                { value: R.windowShort + A.cash, say: 'That leaves out the cash the bank already has.' },
                { value: UN - A.cash - PLEDGE_BONDS - W.loans * W.pledgedLoans, say: 'That lends the full value of the bonds. The window lends 95% of it.' },
              ] },
            { id: 'f13-pj-8b', type: 'num', kind: 'applied', prompt: 'How many more loans, by value, should it have pledged in advance to close the gap, in $ millions?',
              answer: R.morePledged, check: () => 106 / 0.7, unit: '$ million', places: 0, tol: 1.2,
              wrong: [{ value: R.windowShort, say: `The window lends only ${pc(W.loans, 0)}% of a loan’s value, so more than the gap must be pledged.` }] },
          ],
          solution: `${n(A.cash)} + ${pc(W.securities, 0)}% × ${n(PLEDGE_BONDS)} + ${pc(W.loans, 0)}% × ${n(W.pledgedLoans)} = ${n(R.window, 2)}, which is ${n(R.windowShort, 2)} short. ${n(R.windowShort, 2)} ÷ ${n(W.loans, 1)} = ${m(R.morePledged, 1)} more loans. The bank has ${n(A.loans)} of loans, so it can do this easily, but only before it is needed: checking loans takes time that a run does not give. With the window ready, no bond or loan has to be sold and the losses need not be taken. That is the difference between a bank short of cash and a bank short of capital.` },
        { id: 'f13-pj-9', type: 'mc', kind: 'conceptual',
          prompt: 'Which sentence about the run may go into the memo as it stands?',
          options: [
            'Sanderling will fail if its uninsured depositors lose confidence, because its loans cannot be sold at a fair price',
            'Sanderling is already insolvent, because its marked equity is smaller than the equity in its balance sheet',
            'The window makes the size of the bond losses unimportant, because the bank will never need to sell',
            'With all uninsured money gone and no borrowing, a loan discount above about 20% would use up its marked equity',
          ],
          answer: 3,
          feedback: {
            0: 'The test says what would happen under its assumptions. It does not say that everyone leaves, or what the loans would fetch.',
            1: `Smaller is not negative. Marked equity is ${m(MARKED_EQ)}, so assets are still worth more than debts.`,
            2: 'Window loans have to be repaid, and they cost more than most deposits. The low-yielding bonds go on hurting income, and the window falls short of the whole sum.',
          },
          solution: 'A stress result is true only with its conditions attached: who leaves, how fast, what can be borrowed, and at what price the loans sell. The memo should give the conditions in the same sentence as the number. It should also say that nobody has observed the discount at which these loans would sell.' },
      ],
    },
    {
      id: 'market', title: 'Read the market’s verdict',
      html: `The bank’s published reports had already shown the loss on its available-for-sale bonds. On 8 April Sanderling announced that it would sell them, at a loss of ${m(AFS_GROSS)} before tax, together with ${m(S.news.issue)} of new shares at ${usd(S.news.issuePrice, 2)}. The share had closed at ${usd(EVE.price, 2)} the day before; it closed at ${usd(DAY0.price, 2)}. The normal range of its returns comes from 120 trading days that end on 10 March, before Gull Rock failed, so that the crisis does not count as normal. Ask two questions of the result: is the move unusual, and what does it mean? The study can answer only the first. <i>${SIM}</i>`,
      tool: { kind: 'widget', widget: TOOLS.market },
      items: [
        { id: 'f13-pj-10', type: 'steps', kind: 'numerical',
          prompt: `On 8 April Sanderling’s share returned ${pc(DAY0.stock, 2)}% and an index of bank shares ${pc(DAY0.market, 2)}%. Use the index’s return as the benchmark. Over the 120 estimation days the daily abnormal return had a standard deviation of ${pc(SD, 2)}%. At the last close before the news the bank’s shares were worth ${m(CAP)}. The prices are SIMULATED.`,
          data: { table: { head: ['Other windows', 'Abnormal return', 't-statistic'], align: ['l', 'r', 'r'], caption: SIM, rows: ST.adjusted.windows.slice(1).map((w, i) => [WIN[i + 1], `${pc(w.car, 2)}%`, num(w.t, 1)]) } },
          steps: [
            { id: 'f13-pj-10a', type: 'num', kind: 'numerical', prompt: 'What was the abnormal return on 8 April, in percent (2 decimals)? Use a minus sign if it is negative.',
              answer: AR0 * 100, check: () => -23.82 + 1.2, unit: '%', places: 2, tol: 0.02,
              wrong: [
                { value: (DAY0.stock + DAY0.market) * 100, say: 'That adds the index’s fall to the share’s. Take the index’s return away, and minus a minus is plus.' },
                { value: DAY0.stock * 100, say: 'That is the whole return. Part of it belongs to a poor day for all banks.' },
              ] },
            { id: 'f13-pj-10b', type: 'num', kind: 'numerical', prompt: 'What is its t-statistic (1 decimal)? Treat the benchmark as known.',
              answer: ST.adjusted.windows[0].t, check: () => -22.62 / 1.59, unit: '', places: 1, tol: 0.1,
              wrong: [
                { value: DAY0.stock / SD, say: 'That uses the share’s whole return. Use the abnormal part.' },
                { value: AR0 / (SD * Math.sqrt(3)), say: 'That uses the scatter of a three-day total. This is a single day.' },
              ] },
            { id: 'f13-pj-10c', type: 'num', kind: 'applied', prompt: 'How much market value does the abnormal return stand for, in $ millions? Give a positive number.',
              answer: PD.market.valueLost, check: () => 0.2262 * 448, unit: '$ million', places: 0, tol: 0.6,
              wrong: [{ value: -DAY0.stock * CAP, say: 'That is the whole fall, including the part shared with other banks.' }] },
          ],
          solution: `${pc(DAY0.stock, 2)}% − (${pc(DAY0.market, 2)}%) = ${pc(AR0, 2)}%, and ${pc(AR0, 2)} ÷ ${pc(SD, 2)} = ${num(ST.adjusted.windows[0].t, 1)}. In money: ${pc(-AR0, 2)}% × ${n(CAP)} = ${m(PD.market.valueLost)}. A benchmark fitted to the share’s own past gives ${pc(ST.market.windows[0].car, 2)}%, so the choice hardly matters here. The t compares the day with a calm period that ended before Gull Rock failed. If the share had become much more restless since then, t would flatter the result, so check: over the twenty trading days before the news the standard deviation was ${pc(SD_LATE, 2)}%, about the same. The fall stands out either way. No other window does, which means that the study finds no sign that the news was in the price early. It does not prove that nobody knew.` },
        { id: 'f13-pj-11', type: 'steps', kind: 'applied',
          prompt: `Selling new shares below the market price moves value from existing owners to the buyers. See how much of the fall that could explain. Suppose that the news had changed nothing about what the bank itself is worth: ${m(CAP)}, for ${S.shares} million shares. The bank now sells ${m(S.news.issue)} of new shares at ${usd(S.news.issuePrice, 2)}. None of the existing owners buys any. Take the issue as certain, and ignore fees and the index’s fall.`,
          steps: [
            { id: 'f13-pj-11a', type: 'num', kind: 'applied', prompt: 'What would each share be worth after the issue, in dollars (2 decimals)?',
              answer: PLAIN, check: () => 598 / 57.857, unit: '$', places: 2, tol: 0.02,
              wrong: [
                { value: CAP / (S.shares + NEW), say: 'That forgets the cash the issue brings in. The bank is worth more by the money raised.' },
                { value: (EVE.price + S.news.issuePrice) / 2, say: 'That averages two prices as if there were as many new shares as old. Add up the value and divide by all the shares.' },
              ] },
            { id: 'f13-pj-11b', type: 'mc', kind: 'applied', prompt: `The share closed at ${usd(DAY0.price, 2)}. What does the comparison suggest?`,
              options: [
                'The low issue price cannot explain the whole fall; the market also valued the bank itself lower',
                'The whole fall was a gift from the existing owners to the people who bought the new shares',
                `The bank lost ${m(PD.market.valueLost)} of assets on the day, and it should write that sum off in its accounts`,
                'The market overreacted, and the share is bound to return to what it would have been worth',
              ],
              answer: 0,
              feedback: {
                1: `At ${usd(DAY0.price, 2)} the buyers’ shares are worth hardly more than the ${usd(S.news.issuePrice, 2)} they paid. The gift is small.`,
                2: 'A share price is an opinion about the future. No asset left the bank because its price fell.',
                3: 'That assumes that the old price was right. The announcement may have told people something true that they had not known.',
              } },
          ],
          solution: `${usd(S.news.issue)} million ÷ ${usd(S.news.issuePrice, 2)} = ${n(NEW, 2)} million new shares, and (${n(CAP)} + ${S.news.issue}) ÷ (${S.shares} + ${n(NEW, 2)}) = ${usd(PLAIN, 2)}, a fall of ${pc(1 - PLAIN / EVE.price)}%. (Letting the ${n(CAP)} fall with the index first, by ${pc(-DAY0.market, 1)}%, gives ${usd((CAP * (1 + DAY0.market) + S.news.issue) / (S.shares + NEW), 2)}.) The share fell much further. At ${usd(DAY0.price, 2)}, all the shares together are worth ${m(DAY0.price * (S.shares + NEW))}. Take away the ${S.news.issue} of new cash and the market put the bank itself at about ${m(IMPLIED)}, not ${n(CAP)}, while the buyers of new shares gained only about ${m(BUYERS, 1)}. This is arithmetic about prices. It does not say why people changed their minds.` },
        { id: 'f13-pj-12', type: 'multi', kind: 'applied',
          prompt: 'The abnormal return is large enough to need an explanation, and the low price of the new shares accounts for only part of it. Which of these could be a main reason for the rest, as far as your figures can tell? Select all that apply.',
          options: [
            'Ordinary day-to-day movement in the share',
            'Investors took the need for new money as a hint of trouble that the bank had not described',
            `The sale took another ${m(PD.afsLossAfterTax)} off the equity in the bank’s balance sheet`,
            'After Gull Rock, the news made investors think a run on Sanderling more likely',
            'A poor day for bank shares in general',
            'Something else about Sanderling was published on the same day',
          ],
          answer: [1, 3, 5],
          feedback: {
            0: 'Ordinary movement is about 1.6% a day. It could not be a main reason for a fall about fourteen times as large.',
            2: 'Balance-sheet equity was already lower by that loss, because these bonds are carried at market value. Selling them moves the loss into income and into reported CET1.',
            4: 'The abnormal return is measured after taking the index’s fall away.',
          },
          solution: `The three that remain all fit the figures, and the study cannot choose between them. It also cannot separate the bond sale from the share issue, because both came in one announcement. The bank’s own reports add one thing that the study cannot: the loss was not new to anyone who had read the balance sheet. That makes it likely that the news lay in the decision to sell and to raise money, and in what people took it to mean. “Likely” is the strongest word the evidence allows. And a falling share price is not proof that a bank is insolvent.` },
      ],
    },
    {
      id: 'after', title: 'Test the plan',
      html: `The bank sells its available-for-sale bonds for ${m(A.afs)} and issues ${m(S.news.issue)} of shares. Treat both as done, on the 31 March balance sheet, with no fees, and with all the money raised held as cash. Selling the bonds removes ${m(RWA - AF.rwa)} of risk-weighted assets, because cash carries a weight of 0%. For the same reason the ${m(S.news.issue)} of new cash adds none.`,
      items: [
        { id: 'f13-pj-13', type: 'steps', kind: 'applied',
          prompt: `Once the bonds are sold, their after-tax loss of ${m(PD.afsLossAfterTax)} counts in reported CET1 as well: equity of ${S.equity} less goodwill of ${S.goodwill}. Risk-weighted assets are ${m(AF.rwa)} after the sale. Give each ratio in percent to 2 decimals.`,
          steps: [
            { id: 'f13-pj-13a', type: 'num', kind: 'numerical', prompt: 'What is the reported CET1 ratio after the sale alone?',
              answer: SALE.cet1Ratio * 100, check: () => 520 / 5_050 * 100, unit: '%', places: 2, tol: 0.04,
              wrong: [
                { value: CET1 / AF.rwa * 100, say: 'That still adds the loss back. It has now been taken, so it counts.' },
                { value: SALE.cet1 / RWA * 100, say: 'That keeps the old risk-weighted assets. The bonds have gone.' },
              ] },
            { id: 'f13-pj-13b', type: 'num', kind: 'numerical', prompt: 'What is it after the sale and the share issue?',
              answer: RAISE.cet1Ratio * 100, check: () => 670 / 5_050 * 100, unit: '%', places: 2, tol: 0.04,
              wrong: [{ value: (CET1 + S.news.issue) / AF.rwa * 100, say: 'That adds the new shares but forgets that the loss now counts.' }] },
            { id: 'f13-pj-13c', type: 'num', kind: 'applied', prompt: `What is it after both if the held-to-maturity loss, ${m(HTM_TAX, 1)} after tax, is counted too?`,
              answer: RAISE.markedRatio * 100, check: () => (670 - 202.5) / 5_050 * 100, unit: '%', places: 2, tol: 0.04,
              wrong: [
                { value: (RAISE.cet1 - PD.htmLoss) / AF.rwa * 100, say: `That takes off the loss before tax.` },
                { value: (RAISE.cet1 - HTM_TAX - PD.afsLossAfterTax) / AF.rwa * 100, say: 'That takes off the available-for-sale loss a second time. It was counted when the bonds were sold.' },
              ] },
          ],
          solution: `After the sale: ${n(SALE.cet1)} ÷ ${n(AF.rwa)} = ${pc(SALE.cet1Ratio, 2)}%, lower than the ${pc(PD.capital.cet1Ratio, 2)}% reported before, although the bank is no poorer: the rule has caught up with the loss. After the issue: ${n(RAISE.cet1)} ÷ ${n(AF.rwa)} = ${pc(RAISE.cet1Ratio, 2)}%. With every bond marked: ${n(RAISE.marked, 1)} ÷ ${n(AF.rwa)} = ${pc(RAISE.markedRatio, 2)}%, now above the ${pc(RB.line, 0)}% line. Existing owners paid for this. They hold ${pc(AF.oldOwners)}% of the bank instead of all of it, and book value a share falls from ${usd(BPS[0], 2)} to ${usd(BPS[1], 2)}.` },
        { id: 'f13-pj-14', type: 'classify', kind: 'conceptual',
          prompt: 'Which part of the plan does each of these? Compare dollar amounts, not ratios, with bonds at today’s prices.',
          categories: ['The bond sale', 'The share issue', 'Neither'],
          items: [
            'Adds to the bank’s marked capital',
            'Ends the risk that these available-for-sale bonds fall further',
            'Reduces the loans that would have to be sold in a run with no borrowing',
            'Shrinks the loss waiting in the held-to-maturity bonds',
            'Lowers reported CET1',
            'Cuts the amount of uninsured deposits',
          ],
          answer: [1, 0, 1, 2, 0, 2],
          solution: `The sale swaps ${n(A.afs)} of bonds for ${n(A.afs)} of cash. That adds nothing to marked capital, or to what the bank could raise in a run without borrowing, but it ends the interest-rate risk on those bonds and brings the loss into the ratio. The share issue is what brings in new money. With it, the breaking discount rises from ${pc(R.breakingDiscount)}% to ${pc(AF.breakingDiscount)}%. The window tells a similar story: with the plan done and the same loans pledged, cash and the window come to ${n(WINDOW_AFTER, 2)}, or ${n(SPARE_AFTER, 2)} more than all the uninsured deposits, where before they were ${n(R.windowShort, 2)} short. (Here the sale helps a little too, because the window lends only ${pc(W.securities, 0)}% of a bond’s value.) The two things that made the bank fragile, ${m(PD.htmLoss)} of loss on its remaining bonds and ${usd(UN / 1000, 1)} billion of uninsured deposits, are untouched. The plan makes a run easier to survive. It does not remove the reason for one.` },
      ],
    },
    {
      id: 'euro', title: 'Put the euro position in proportion',
      html: `Sanderling has €${EU.loans} million of loans to European customers, funded with dollar deposits and not hedged. A colleague calls it “the hidden risk”. The spot rate is ${n(SPOT, 4)} dollars per euro.`,
      tool: { kind: 'widget', widget: TOOLS.euro },
      items: [
        { id: 'f13-pj-15', type: 'steps', kind: 'applied',
          prompt: `Suppose that the euro falls ${pc(EU.fall, 0)}% from ${n(SPOT, 4)}. The loans keep their value in euros.`,
          steps: [
            { id: 'f13-pj-15a', type: 'num', kind: 'numerical', prompt: 'What does the bank lose before tax, in $ millions (2 decimals)?',
              answer: PD.euro.loss, check: () => 67.2 * 0.08, unit: '$ million', places: 2, tol: 0.03,
              wrong: [
                { value: EU.loans * EU.fall, say: 'That is in euros. Turn the loans into dollars first.' },
                { value: EURO_USD * EU.fall * (1 - S.taxRate), say: 'That is after tax. The question asks for the loss before tax.' },
              ] },
            { id: 'f13-pj-15b', type: 'num', kind: 'applied', prompt: `By how many basis points does that lower the CET1 ratio, after tax at ${pc(S.taxRate, 0)}% and on risk-weighted assets of ${m(RWA)} (1 decimal)?`,
              answer: PD.euro.cet1Points * 1e4, check: () => 5.376 * 0.75 / 5_250 * 10_000, unit: 'basis points', places: 1, tol: 0.1,
              wrong: [
                { value: PD.euro.loss / RWA * 1e4, say: 'That leaves out the tax saved on the loss.' },
                { value: PD.euro.loss * (1 - S.taxRate) / SIZE * 1e4, say: 'That divides by total assets. The ratio uses risk-weighted assets.' },
              ] },
          ],
          solution: `€${EU.loans} million × ${n(SPOT, 4)} = ${m(EURO_USD, 1)}, and ${pc(EU.fall, 0)}% of that is ${m(PD.euro.loss, 2)}. After tax it is ${n(PD.euro.loss * (1 - S.taxRate), 2)} ÷ ${n(RWA)} = ${n(PD.euro.cet1Points * 1e4, 1)} basis points. The loss waiting in the held-to-maturity bonds is about ${n(PD.htmLoss / PD.euro.loss, 0)} times as large. The position should be hedged, because the bank gains nothing from the bet, but it is not what threatens the bank. A memo that led with it would mislead by its order.` },
        { id: 'f13-pj-16', type: 'mc', kind: 'conceptual',
          prompt: `The bank could sell its €${EU.loans} million six months forward at ${n(FWD, 4)}, above the spot rate of ${n(SPOT, 4)}. Interest rates are 4.50% a year on dollars and 2.75% on euros. The bank’s staff write that the hedge “locks in a profit of ${m(PD.euro.forwardPoints, 2)}”. What is that sum?`,
          options: [
            'A forecast by the market that the euro will rise over the six months',
            'A fee that the bank earns from its dealer for giving up the chance of a gain',
            'The gap between dollar and euro interest rates over the six months',
            'A riskless gain, which shows that the forward rate has been set too high',
          ],
          answer: 2,
          feedback: {
            0: 'The forward follows from today’s spot rate and two interest rates. It is a poor guide to where the euro will go.',
            1: 'Nobody pays the bank to hedge. The points come from arithmetic, and they would go the other way if euro rates were the higher ones.',
            3: `Covered parity gives ${n(SPOT, 4)} × 1.0225 ÷ 1.01375 = ${n(N.forwardFx({ spot: SPOT, rQuote: 0.045, rBase: 0.0275, T: 0.5 }).forward, 4)}, which is the quote. Nothing is mispriced.`,
          },
          solution: `€${EU.loans} million × (${n(FWD, 4)} − ${n(SPOT, 4)}) = ${m(PD.euro.forwardPoints, 2)}. The loans earn euro interest, which is lower than dollar interest, and the forward points make up the difference. The hedge is worth having for the certainty it gives. It should be entered in the report as protection, not as income.` },
      ],
    },
    {
      id: 'conduct', title: 'Judge two matters of conduct',
      html: 'Two things have come up during the examination. For each, name the duty, the facts that bring it into play, and what an analyst may do about it. US law is as in force in December 2026, described for teaching. A referral is a request to look, not a verdict.',
      items: [
        { id: 'f13-pj-17', type: 'steps', kind: 'applied',
          prompt: `${P.name} is Sanderling’s treasurer, an officer who owes a duty to the company and its shareholders. Petrov drew up the plan to sell the bonds and issue shares, and it was finished by 3 April. On 4 April, four days before it was announced, Petrov sold ${n(P.shares)} Sanderling shares at that day’s close of ${usd(P_PRICE, 2)}. There was no pre-arranged trading plan. After the announcement the share closed at ${usd(DAY0.price, 2)}.`,
          steps: [
            { id: 'f13-pj-17a', type: 'num', kind: 'numerical', prompt: 'How much loss did the sale avoid, measured to the close on 8 April, in dollars?',
              answer: PD.conduct.petrovAvoided, check: () => 20_000 * 2.93, unit: '$', places: 0, tol: 5,
              wrong: [
                { value: P.shares * (EVE.price - DAY0.price), say: `That starts from the close on 7 April. Petrov sold on 4 April, at ${usd(P_PRICE, 2)}.` },
                { value: P.shares * P_PRICE, say: 'That is everything the sale brought in. The loss avoided is the difference between the two prices.' },
              ] },
            { id: 'f13-pj-17b', type: 'mc', kind: 'applied', prompt: 'Petrov points out that the share showed no unusual fall in the ten days before the news, so nothing can have leaked. How should the analyst treat this?',
              options: [
                'Accept it: without a leak in the price, there was no trading on inside information',
                'Refer the sale anyway: what matters is what Petrov knew when selling',
                'Reject it, and record in the memo that Petrov has broken the law on insider trading',
                'Set it aside, since a loss avoided is not a profit and the rules cover only profits',
              ],
              answer: 1,
              feedback: {
                0: 'One sale of 20,000 shares may well leave no trace in the price. The rule is about the person who trades, not about the effect.',
                2: 'The facts call for a referral. Whether the law was broken is for a regulator or a court.',
                3: 'Avoiding a loss with inside information is treated in the same way as making a profit with it.',
              } },
          ],
          solution: `${n(P.shares)} × (${n(P_PRICE, 2)} − ${n(DAY0.price, 2)}) = ${usd(PD.conduct.petrovAvoided)}. The elements that call for a referral are all in the file: an officer’s duty to shareholders; a plan that was not public until 8 April; information that mattered, as an investor would surely want to know that a bank is about to sell bonds at a loss and raise new capital by issuing shares; knowledge of it at the time of the sale; and no plan made earlier that would offer a defence. The fall on the day supports the view that the news was material, although materiality is judged by what a reasonable investor would have thought beforehand. Petrov may have an answer. The analyst records the facts and passes them on.` },
        { id: 'f13-pj-18', type: 'steps', kind: 'applied',
          prompt: `${O.name} manages a Sanderling branch. In writing, Okonkwo told a business with ${usd(O.deposit)} in one account, with one owner and in one ownership category, that its money was “${O.said}”. The limit is ${usd(O.limit)} for each depositor, bank and ownership category.`,
          steps: [
            { id: 'f13-pj-18a', type: 'num', kind: 'numerical', prompt: 'How much of the deposit was not insured, in dollars?',
              answer: PD.conduct.okonkwoUninsured, check: () => 1_900_000 - 250_000, unit: '$', places: 0, tol: 1,
              wrong: [{ value: O.limit, say: 'That is the part that is insured.' }, { value: O.deposit, say: 'The first part of the deposit, up to the limit, is insured.' }] },
            { id: 'f13-pj-18b', type: 'mc', kind: 'applied', prompt: 'Okonkwo says that the statement was an honest mistake and that nobody has lost any money. What should the analyst recommend?',
              options: [
                'No action, because there is no loss and so nothing to put right',
                'No action beyond training, because an honest mistake is not a false statement',
                'Tell the customer nothing, since a correction might start a run on the bank',
                'Refer the statement, and have the bank correct it with the customer now',
              ],
              answer: 3,
              feedback: {
                0: 'The customer is making a decision today on the strength of a statement that is wrong. The harm would come if the bank failed.',
                1: 'The statement was false whatever Okonkwo believed. Belief may matter to what follows, and that is for others to decide.',
                2: 'Keeping customers in place by leaving them misinformed is the very thing the duty not to mislead forbids.',
              } },
          ],
          solution: `${usd(O.deposit)} − ${usd(O.limit)} = ${usd(PD.conduct.okonkwoUninsured)}. The duty is not to make a false statement about a fact that matters to the customer, and here it was made for the bank by its manager. What brings it into play is the letter and the ownership of the account, not Okonkwo’s motive. The analyst should also ask whether other branches say the same. If they do, some of the ${usd(UN / 1000, 1)} billion may belong to people who do not know that they could lose it, and who might leave quickly once they find out.` },
      ],
    },
    {
      id: 'memo', title: 'Write to the examiner',
      html: 'Put the answer first. Keep solvency apart from liquidity, give the conditions with each number, and mark clearly where the facts end and your opinion begins.',
      items: [
        { id: 'f13-pj-19', type: 'short', kind: 'applied',
          prompt: 'Write the memo (350–450 words). Is Sanderling solvent, is it liquid and is it well run? Give three findings with numbers, one thing that the data cannot show, and the conditions you would set.',
          rubric: [
            `Gives both the reported CET1 ratio (${pc(PD.capital.cet1Ratio)}%) and the marked one (${pc(PD.capital.markedRatio)}%), says what each is for, and shows them after the plan (${pc(RAISE.cet1Ratio)}% and ${pc(RAISE.markedRatio)}%).`,
            'Separates solvency from liquidity: assets are worth more than debts even with bonds marked, but the bank could run short of cash. Says whether each figure is from before the plan or after it.',
            `States the run’s assumptions with its result: all uninsured deposits leave, nothing is borrowed, bonds at today’s prices, breaking discount about ${pc(R.breakingDiscount, 0)}% before the plan and ${pc(AF.breakingDiscount, 0)}% after it.`,
            `Reads the abnormal return (${pc(AR0)}%) with its limits: unusual for this share, two pieces of news at once, no proof of the cause or of insolvency.`,
            'Ties each matter of conduct to a duty (an officer’s to shareholders; the bank’s not to mislead a customer) and to facts, and refers it without a finding of guilt.',
            'Sets conditions that match the findings, such as more pledged loans, a limit on uninsured concentration, a hedging policy and controls on staff trading.',
            'Labels judgements about management, and opinions about policy, as the writer’s own.',
          ],
          model: `<b>Answer.</b> Sanderling is solvent and meets its capital rule. On 31 March it was not liquid enough for the most extreme run; its plan would close that gap, with little to spare. Two matters of conduct need to go further. In my judgement, interest-rate risk has been badly managed: losses of ${m(PD.htmLoss + AFS_GROSS)} before tax built up on the bonds. <b>1. Capital.</b> The reported CET1 ratio on 31 March was ${pc(PD.capital.cet1Ratio)}%, against a line of ${pc(RB.line, 0)}%. With every bond at its market price it was ${pc(PD.capital.markedRatio)}%. The first figure decides whether the rule is met; the second shows what selling every bond would leave. The plan of 8 April would lift them to ${pc(RAISE.cet1Ratio)}% and ${pc(RAISE.markedRatio)}%, because of the new shares. The bond sale alone would lower the reported ratio to ${pc(SALE.cet1Ratio)}%, by bringing in a loss that already existed. <b>2. Liquidity.</b> ${pc(PD.uninsuredShare, 0)}% of deposits, ${usd(UN / 1000, 1)} billion, are uninsured. If all of it left and nothing could be borrowed, selling loans at a discount of more than ${pc(R.breakingDiscount, 0)}% would use up marked equity; after the plan the figure is ${pc(AF.breakingDiscount, 0)}%. Cash and the central bank’s window would fall ${m(R.windowShort)} short; after the plan they would leave ${m(SPARE_AFTER)} over. These are tests of an extreme case, not forecasts. <b>3. Conduct.</b> ${P.name}, the treasurer, owes a duty to shareholders. Petrov sold ${n(P.shares)} shares four days before the announcement of a plan Petrov had drawn up, with no earlier trading plan, avoiding a loss of ${usd(PD.conduct.petrovAvoided)}. ${O.name}, speaking for the bank, told a customer that ${usd(O.deposit)} was fully insured; ${usd(PD.conduct.okonkwoUninsured)} was not. I recommend referring both, and correcting the statement now. I draw no conclusion about guilt. <b>What the data cannot show.</b> The share’s abnormal return that day was ${pc(AR0)}%, far outside its usual range. The bond sale and the share issue were announced together, so the study cannot say which mattered, or whether investors feared something else. The new shares’ low price explains only part. A falling price is not evidence of insolvency. We also do not know who holds the uninsured deposits, or what the loans would fetch. <b>Conditions.</b> Pledge at least ${m(Math.ceil(R.morePledged / 10) * 10)} more loans at the window, closing the gap even without the new shares. Report the twenty largest uninsured depositors, and limit their share. Adopt a policy for interest-rate risk. Hedge the euro loans, a small matter: a fall of ${pc(EU.fall, 0)}% would cost ${n(PD.euro.cet1Points * 1e4, 0)} basis points of CET1. Require approval before officers trade, and check what every branch says about insurance. <b>Opinion.</b> I think banks of this size should publish the marked ratio beside the reported one. Others argue this would punish banks that can wait for repayment. That is a choice for policymakers.` },
      ],
    },
  ],
  rubric: [
    'The three capital ratios reconcile with one another, and the student says which question each one answers.',
    'Solvency and liquidity are kept apart, and every result of the run is given with its assumptions.',
    'The abnormal return is computed correctly and read with care: it is unusual, two pieces of news are mixed in it, and it proves neither a cause nor insolvency.',
    'The plan is judged by what each part changes, including what it leaves unchanged.',
    'Matters of conduct are tied to a stated duty and to the facts that bring it into play, and are referred, not decided.',
    'The memo ranks its findings by size, sets conditions that follow from them, and labels opinion as opinion.',
  ],
  verify() {
    return [
      ['income: net interest income', INC.nii, 181.625, 1e-9],
      ['income: margin %', INC.nim * 100, 2.183, 5e-4],
      ['income: net income', INC.netIncome, 29.719, 5e-4],
      ['deposits: uninsured share %', PD.uninsuredShare * 100, 47.14, 5e-3],
      ['capital: risk-weighted assets', RWA, 5_250, 1e-9],
      ['capital: reported CET1 %', PD.capital.cet1Ratio * 100, 11.333, 5e-4],
      ['capital: CET1 with the available-for-sale loss %', AFS_ONLY / RWA * 100, 9.905, 5e-4],
      ['capital: marked CET1 %', PD.capital.markedRatio * 100, 6.048, 5e-4],
      ['run: loans must raise', R.need, 1_139, 1e-9],
      ['run: breaking discount %', R.breakingDiscount * 100, 20.294, 5e-4],
      ['run: marked equity at 20%', AT[0].markedEquity, 5.25, 1e-9],
      ['run: marked equity at 30%', AT[1].markedEquity, -198.143, 5e-4],
      ['run: window shortfall', R.windowShort, 106.05, 1e-6],
      ['run: more loans to pledge', R.morePledged, 151.5, 1e-6],
      ['market: abnormal return %', AR0 * 100, -22.62, 1e-6],
      ['market: t', ST.adjusted.windows[0].t, -14.18, 5e-3],
      ['market: value of the abnormal return', PD.market.valueLost, 101.34, 5e-3],
      ['market: share worth if the bank’s worth were unchanged', PLAIN, 10.336, 5e-4],
      ['market: worth of the bank implied by the close', IMPLIED, 343.52, 5e-3],
      ['market: gain to buyers of new shares', BUYERS, 2.321, 5e-4],
      ['after: CET1 after the sale %', SALE.cet1Ratio * 100, 10.297, 5e-4],
      ['after: CET1 after the issue %', RAISE.cet1Ratio * 100, 13.267, 5e-4],
      ['after: marked CET1 %', RAISE.markedRatio * 100, 9.257, 5e-4],
      ['after: breaking discount %', AF.breakingDiscount * 100, 30.791, 5e-4],
      ['after: cash and the window less all uninsured deposits', SPARE_AFTER, 88.95, 1e-6],
      ['after: book value a share', BPS[1], 12.272, 5e-4],
      ['euro: loss', PD.euro.loss, 5.376, 1e-9],
      ['euro: basis points of CET1', PD.euro.cet1Points * 1e4, 7.68, 1e-6],
      ['euro: forward points', PD.euro.forwardPoints, 0.582, 1e-6],
      ['conduct: loss avoided', PD.conduct.petrovAvoided, 58_600, 1e-6],
      ['conduct: uninsured part', PD.conduct.okonkwoUninsured, 1_650_000, 1e-9],
    ];
  },
};
