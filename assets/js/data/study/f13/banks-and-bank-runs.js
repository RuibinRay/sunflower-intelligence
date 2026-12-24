// banks-and-bank-runs.js — F13 · Banks and bank runs. Content only; exercises are in banks-and-bank-runs.ex.js. Figures from
// case.js: COASTLINE, EPISODE, RUN, DEPOSIT_INSURANCE, TIMELINE and DERIVED (bank, episode, run and the one stated CET1 ratio),
// computed with core/institutions.js. This lesson uses equity ÷ assets and that one stated CET1 figure only: risk-weighted
// capital and the marked ratio belong to “Financial regulation”. No new case facts. Everything about Coastline and Gull Rock is
// fictional; the facts about Silicon Valley Bank and Northern Rock come from the references.
import { COASTLINE as K, EPISODE as E, RUN, DEPOSIT_INSURANCE as DI, DERIVED as D } from './case.js?v=51';

const f0 = (x) => Math.round(x).toLocaleString('en-US');
const f1 = (x) => x.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const pc = (x, d = 1) => `${(x * 100).toFixed(d)}%`;
const mn = (x) => (x < 0 ? `−${f0(-x)}` : f0(x));                 // $ millions, real minus sign
const paren = (x) => (x < 0 ? `(${f0(-x)})` : f0(x));

const A = K.assets, L = K.liabilities, S = K.securities, I = K.income2030, B = D.bank, INC = B.income, R = D.run, EP = D.episode;
const tot = (o) => Object.values(o).reduce((s, x) => s + x, 0);
const interestIn = tot(I.interestIncome), interestOut = tot(I.interestExpense);
const afsCost = S.afs.treasuries.cost + S.afs.agencies.cost, htmFair = S.htm.treasuries.fair + S.htm.agencies.fair;
const freeCost = A.htm - S.pledged.cost, freeFair = htmFair - S.pledged.fair;
const [quarter, half] = RUN.discounts, all = R.table[2], [at25, at50] = all.at;
const withLoan = EP.withLoan.rows, without = EP.without.rows;
const bondsFree = A.afs + freeFair;
const fourDays = E.flows.slice(0, 4).reduce((s, x) => s + x, 0);        // Monday to Thursday, before money came back on Friday

// the picture: what pays for the first $398 million, 1.5 px per $1 million from x = 30
const px = (m) => 30 + 1.5 * m;
const bars = [['Reserves', A.cash, 'var(--series-1)', 0.25], ['Bonds for sale', A.afs, 'var(--series-2)', 0.25], ['Other free bonds', freeFair, 'var(--series-2)', 0.45], ['Loans', R.needAll, 'var(--series-3)', 0.4]];
let from = 0;
const barSvg = bars.map(([name, m, fill, o]) => {
  const x = px(from), w = 1.5 * m, mid = x + w / 2; from += m;
  return `<rect x="${x}" y="50" width="${w}" height="56" fill="${fill}" fill-opacity="${o}" stroke="var(--ink-3)" stroke-width="1"/><text x="${mid}" y="74" text-anchor="middle">${name}</text><text x="${mid}" y="93" text-anchor="middle">$${m}m</text>`;
}).join('');
const layersSvg = `<svg viewBox="0 0 660 160" xmlns="http://www.w3.org/2000/svg" font-family="inherit" font-size="13"><g fill="var(--ink)">${barSvg}</g><g stroke="var(--ink-3)" stroke-width="1.2" stroke-dasharray="4 3"><line x1="${px(R.liquid)}" y1="28" x2="${px(R.liquid)}" y2="126"/><line x1="${px(RUN.withdrawals.all)}" y1="28" x2="${px(RUN.withdrawals.all)}" y2="126"/></g><g fill="var(--ink)"><text x="${px(R.liquid) - 6}" y="36" text-anchor="end">no loan sale needed up to $${R.liquid}m</text><text x="${px(R.liquid)}" y="144" text-anchor="middle">${R.liquid}</text><text x="${px(RUN.withdrawals.all)}" y="144" text-anchor="middle">${RUN.withdrawals.all}</text><text x="30" y="144" text-anchor="middle">0</text></g></svg>`;

export default {
  slug: 'banks-and-bank-runs',
  title: 'Banks and bank runs',
  blurb: 'Read a bank’s balance sheet and income statement, measure its margin, and work out how a week of withdrawals can bring down a profitable bank, and what stops it.',
  status: 'reviewed',
  objectives: [
    'Classify the main items on a bank’s balance sheet and explain why a deposit is the bank’s debt.',
    'Calculate a bank’s net interest margin, return on equity and equity-to-assets ratio.',
    'Distinguish capital from cash, and a solvency problem from a liquidity problem.',
    'Calculate how far withdrawals and forced sales reduce a bank’s equity, and the loan discount at which nothing is left.',
    'Evaluate what deposit insurance, a lender of last resort and capital each do, and do not do, to stop a run.',
  ],
  prerequisites: [
    { lesson: 'f00/market-participants', why: 'It introduces commercial banks, the FDIC and the idea of a bank run.' },
    { lesson: 'f00/capital-and-liquidity', why: 'You need the difference between equity, liquidity and solvency.' },
    { text: 'Percentages and simple division. No earlier course’s calculations are needed.' },
  ],
  case: 'lantern',
  concept: [
    { case: `Ana Lim started Lantern in 2026 with a loan from Coastline Bank. By spring 2031 Lantern has two cafés, a second kitchen and a coffee roastery, and still banks with Coastline. On Friday 14 March 2031 another bank, Gull Rock Savings Bank, fails in a different state. Over the next five days Coastline’s customers move a net $${EP.withLoan.net} million elsewhere. Coastline earned $${f1(INC.netIncome)} million in 2030 and holds far more capital than its rules require. Without a loan arranged on the Tuesday, its reserves would have run out on the Thursday. (Lantern, both banks and every 2031 figure are fictional.)` },
    { p: 'How can a profitable, well-capitalised bank run out of money in a week? The answer is in what a bank owns, what it owes, and how quickly each can turn into cash.' },
    { h: 'What a bank owns and what it owes' },
    { p: 'A balance sheet lists, on one date, what a business owns (its assets), what it owes (its liabilities) and what is left for its owners (its <g>equity</g>). The two sides always agree: assets = liabilities + equity. For a bank the sides can look upside down at first. The money in your account is <i>your</i> asset, but it is the bank’s <b>liability</b>, because the bank must give it back when you ask. The loan you owe the bank is the bank’s <b>asset</b>.' },
    { table: {
      caption: 'Coastline Bank’s balance sheet, 31 December 2030 ($ millions; fictional)',
      head: ['Assets', '$m', 'Liabilities and equity', '$m'], align: ['l', 'r', 'l', 'r'],
      rows: [
        ['Reserves and cash', f0(A.cash), 'Insured deposits', f0(L.insuredDeposits)],
        ['Bonds available for sale, at today’s price', f0(A.afs), 'Uninsured deposits', f0(L.uninsuredDeposits)],
        ['Bonds held to maturity, at cost', f0(A.htm), 'Federal Home Loan Bank advances', f0(L.advances)],
        ['Loans', f0(A.loans), 'Subordinated debt', f0(L.subordinatedDebt)],
        ['Allowance for credit losses', paren(A.allowance), 'Other liabilities', f0(L.other)],
        ['Other assets', f0(A.other), 'Equity', f0(K.equity)],
      ],
      foot: [['Total assets', f0(B.assets), 'Total liabilities and equity', f0(tot(L) + K.equity)]],
    } },
    { p: `Read down the left. Only $${A.cash} million, ${pc(A.cash / B.assets)} of assets, is cash or money at the central bank. Two-thirds is lent out. The <g>allowance for credit losses</g> is the bank’s estimate of what borrowers will never repay, taken off in advance. On the right, deposits of $${f0(B.deposits)} million pay for almost everything. The advances are loans from the Federal Home Loan Banks, which lend to member banks against collateral; subordinated debt is borrowing that is repaid only after depositors and other lenders.` },
    { p: `The bonds need a closer look. A bond pays fixed amounts, so <b>when market interest rates rise, the price of an existing bond falls</b>: nobody pays full price for old, lower payments when new bonds pay more. Coastline’s bonds were bought when rates were lower. Those classed as <i>available for sale</i> cost $${afsCost} million and are shown at today’s $${A.afs} million, and the loss (after tax) has already been taken out of equity. Those classed as <i>held to maturity</i> are shown at their cost, $${A.htm} million, although they would fetch only $${htmFair} million. That $${B.htmLoss} million gap is disclosed, but it is not in the $${K.equity} million of equity.` },
    { h: 'How a bank earns its living' },
    { p: `A bank earns interest on its assets, pays interest on its funding, and lives largely on the difference, called net interest income. In 2030 Coastline earned $${f1(interestIn)} million and paid $${f1(interestOut)} million, leaving $${f1(INC.nii)} million. Dividing by average earning assets (loans, bonds and reserves that pay interest) of $${f0(I.average.earningAssets)} million gives its <g>net interest margin</g>, ${pc(INC.nim, 2)}. For comparison, the FDIC reported an average margin of 3.39% for insured US institutions in the third quarter of 2026.` },
    { p: `The margin is not the rate on its loans, and it is not profit either. Out of it, and $${f1(I.fees)} million of fees, Coastline set aside $${f1(I.provision)} million for bad loans, paid $${f1(I.costs)} million of staff, branch and computer costs, and paid tax. Net income was $${f1(INC.netIncome)} million.` },
    { h: 'Equity absorbs losses; it is not a pile of cash' },
    { p: `Suppose $20 million of Coastline’s loans turn out to be worthless. Assets fall by $20 million. Deposits don’t: customers are still owed every dollar. So, ignoring tax, equity takes the whole loss and falls from $${K.equity} million to $${K.equity - 20} million. That is what a bank’s capital is for. It is the amount by which assets can fall before the bank owes more than it owns. Coastline’s equity is ${pc(B.equityRatio)} of its assets.` },
    { p: `Regulators use a more refined measure. Coastline reports a <i>common equity tier 1 ratio</i> of ${pc(D.capital.cet1Ratio, 2)}, comfortably above the ${pc(0.07, 0)} its rulebook asks for. “Financial regulation”, later in this course, builds that figure. Here you need only know that it measures loss-absorbing equity against the riskiness of the assets.` },
    { callout: 'key', title: 'Capital is a source of funding, not a thing in the vault', html: `Coastline’s $${K.equity} million of equity is on the right-hand side of the balance sheet. The money owners put in or left in was lent out or invested long ago, like the depositors’. A bank can have plenty of capital and very little cash. <b>Capital decides whether it can absorb a loss; cash decides whether it can pay on Thursday.</b>` },
  ],
  theory: [
    { h: 'Borrowing short, lending long' },
    { p: 'Depositors want to be able to withdraw at any time. Borrowers want years to repay. A bank gives both what they want, a service called <g>maturity transformation</g>. It works because, on an ordinary day, few depositors need their money and other customers are paying money in. The bank therefore holds a little cash and lends the rest.' },
    { p: `The service has a weakness that no amount of careful lending removes. If too many depositors ask at once, the bank cannot call in its loans to pay them. That is a problem of <g>liquidity</g>, the ability to pay when payment is due. It is different from <g>solvency</g>, which asks whether assets are worth more than everything owed. A bank can be solvent and illiquid. The danger is that curing a shortage of cash in a hurry can make a solvent bank insolvent.` },
    { h: 'Who has a reason to run?' },
    { p: `In the United States <g>deposit insurance</g> repays depositors if an insured bank fails. In 2026 the standard limit is $${f0(DI.limit)} per depositor, per insured bank, per <g>ownership category</g> (one person’s own accounts, that person’s share of joint accounts, a company’s accounts and so on), and the story keeps that limit. It is <b>not</b> per account: a current account and a savings account in the same name at the same bank are added together.` },
    { p: `Lantern’s balance is far below the limit, so Ana does nothing in March 2031, and is right not to. A catering firm with $${f0(DI.caterer)} in one Coastline account is in a different position: $${f0(B.catererExposed)} of it is above the limit. <g>Uninsured deposits</g> are ${pc(B.uninsuredShare)} of Coastline’s total. They mostly belong to businesses, are large, and can be moved with a few clicks. A run on a modern bank is mostly a run by them.` },
    { h: 'A run can make itself come true' },
    { p: 'Put yourself in the caterer’s place. If the other large depositors stay, your money is safe and moving it is a nuisance. If they leave, the bank may have to sell assets at a loss, and whoever is last in the queue may not be paid in full. So the best thing for you to do depends on what you think the others will do. If everyone expects calm, calm is sensible; if everyone expects a <g>bank run</g>, running is sensible, and the run happens.' },
    { p: 'Douglas Diamond and Philip Dybvig set this out in 1983. In their model the deposit contract that makes banks useful also allows two outcomes, one of them a run, and the run does real damage: it does not merely reveal a bank that was already bad. The model shows that a sound bank <i>can</i> be brought down. It does not show that every bank that suffers a run was sound.' },
    { h: 'Fire sales: how a cash problem becomes a loss' },
    { p: `Now take Coastline’s balance sheet and ask what would happen if things went much further than they did. This is a what-if: suppose there is no central bank to borrow from, and ignore tax. Coastline pays withdrawals from its reserves first, then sells its available-for-sale bonds, then the held-to-maturity bonds not already pledged as collateral ($${freeCost} million at cost, which fetch $${freeFair} million). Together these raise $${R.liquid} million. After that it must sell loans.` },
    { figure: { svg: layersSvg, caption: `Where Coastline would find $${RUN.withdrawals.all} million, the whole of its uninsured deposits, with no lender of last resort. Fictional, $ millions of cash raised.`, alt: `A horizontal bar 398 million dollars long, split into four parts from left to right: reserves 78, bonds for sale 120, other free bonds 128 and loans 72. A dashed line at 326 marks the point up to which no loan needs to be sold, and another at 398 marks all uninsured deposits.` } },
    { p: `Loans are hard to sell quickly. A buyer knows less about the borrowers than Coastline does, knows that Coastline is desperate, and offers less than the loans would repay over time. That is a <g>fire sale</g>. If loans sell at a discount <m>d</m> to their book value, raising an amount <m>U</m> means selling <m>U/(1-d)</m> of loans and losing the difference.` },
    { p: `To see what is left, value every bond at today’s price, sold or not. That <i>marked</i> equity starts at $${K.equity} million − $${B.htmLoss} million = $${R.markedEquity} million. Selling a bond then changes nothing, because its loss is already counted. Only loan sales reduce it further.` },
    { table: {
      caption: 'Coastline’s marked equity after a run ($ millions; a fictional what-if, no lender of last resort, no tax)',
      head: ['Withdrawals', 'Raised from loans', `Loans sold at ${pc(quarter, 0)} off`, `Loans sold at ${pc(half, 0)} off`], align: ['l', 'r', 'r', 'r'],
      rows: [
        [`${R.table[0].withdrawals}: about half of uninsured deposits`, ...[R.table[0].at[0].loansNeeded, R.table[0].at[0].markedEquity, R.table[0].at[1].markedEquity].map(mn)],
        [`${R.table[1].withdrawals}: all that cash and bonds can pay`, ...[R.table[1].at[0].loansNeeded, R.table[1].at[0].markedEquity, R.table[1].at[1].markedEquity].map(mn)],
        [`${all.withdrawals}: every uninsured deposit`, ...[at25.loansNeeded, at25.markedEquity, at50.markedEquity].map(mn)],
      ],
    } },
    { p: `The first two rows show a bank that pays everyone and is still sound. The last row shows two very different endings. If loans fetch three-quarters of their value, Coastline sells $${f0(at25.loansSold)} million of them, loses $${f0(at25.loanLoss)} million and has $${f0(at25.markedEquity)} million left. If they fetch half, it sells $${f0(at50.loansSold)} million, loses $${f0(at50.loanLoss)} million, and ends at <b>−$${f0(-at50.markedEquity)} million</b>: with every bond at today’s price it owes slightly more than it owns. Nothing about its borrowers changed. The same loans, held to the end, would have been repaid as before.` },
    { p: `Its published accounts would look a little better. They record a held-to-maturity loss only when the bond is sold, so they would show ${K.equity} − ${freeCost - freeFair} on the bonds sold − ${f0(at50.loanLoss)} on the loans = $${f0(at50.bookEquity)} million, because the pledged bonds are still shown at cost. Depositors deciding whether to stay care about the marked figure, since it is closer to what the bank could really pay.` },
    { p: `The discount that leaves exactly nothing is <m>E/(E+U)</m>, where <m>E</m> is marked equity. For Coastline that is ${R.markedEquity} ÷ (${R.markedEquity} + ${R.needAll}) = ${pc(R.breakingDiscount)}. More equity raises the discount a bank can survive, and so do more cash and bonds, because they reduce the amount loans must raise.` },
    { h: 'What stops a run' },
    { list: [
      `<b>Deposit insurance</b> removes the reason to run for everyone it covers. It pays nothing in a good year and does its work by being believed. It does nothing for deposits above the limit.`,
      `<b>A <g>lender of last resort</g></b> lends against good assets so that they need not be sold. In the US that is mainly the Federal Reserve’s <g>discount window</g>. Suppose it would advance ${pc(RUN.window.securities, 0)} of the value of Coastline’s $${bondsFree} million of free bonds and ${pc(RUN.window.loans, 0)} of its loans (fictional terms). With its own reserves Coastline could then find $${f1(R.windowWithReserves)} million, ${f1(R.windowCover)} times all its uninsured deposits, and sell nothing. The loans must be pledged and checked beforehand, which takes time a bank in trouble doesn’t have.`,
      `<b>Capital</b> makes it less likely that withdrawals or losses lead to insolvency, and so gives depositors less reason to doubt. It does not pay anyone out.`,
      `<b>Cash, liquid bonds and clear information</b> buy time. A bank that can show what it holds gives depositors something to go on other than a rumour.`,
    ] },
    { p: 'A lender of last resort cannot rescue a bank that is truly insolvent, only one that is short of cash. In a crisis the two are hard to tell apart, because the answer depends on prices that the crisis itself has pushed down.' },
    { h: 'Two real runs' },
    { p: 'In September 2007 depositors ran on Northern Rock, a British mortgage lender. The economist Hyun Song Shin argues that it does not fit the textbook story well. Its underlying weakness was high leverage and heavy borrowing from institutional investors for short periods, and those investors had begun to withdraw in August, before the queues at the branches. The professionals ran first.' },
    { p: `Silicon Valley Bank failed on 10 March 2023. According to the Federal Reserve’s review, at the end of 2022 about 94% of its parent company’s deposits were uninsured, against 41% on average at large banking organisations, and securities were 55% of its assets. Its common equity tier 1 ratio was 12%, above its peers’ average of 10%. On 8 March it announced that it had sold $21 billion of bonds at an after-tax loss of $1.8 billion and wanted to raise capital. The next day over $40 billion left; management expected more than $100 billion to follow on 10 March, and the state regulator closed the bank that day.` },
    { p: `Compare it with Coastline. The capital ratios are similar (12% and ${pc(D.capital.cet1Ratio, 2)}). The bonds, safe from default in both cases, had lost value in both. The large difference is who the depositors were: 94% uninsured against ${pc(B.uninsuredShare, 0)}. On 12 March 2023 the US authorities used an exception to protect all of Silicon Valley Bank’s depositors, insured or not. Its shareholders and certain unsecured lenders were not protected. That was a decision for that case, not a promise that uninsured deposits are safe.` },
    { callout: 'note', title: 'Should every deposit be insured?', html: `The case for: runs start with uninsured depositors; a small firm’s payroll account is not an investment, and its owner cannot audit a bank; and in 2023 the authorities covered everyone anyway, so it would be clearer to say so and charge banks for it. The case against: large depositors who could lose money have a reason to prefer safer banks; without them, a bank can fund bigger gambles at no extra cost; and other banks, and so their customers, would pay for the failures. Between the two lie partial answers, such as a higher limit for payment accounts only. The arithmetic in this lesson doesn’t settle it.` },
  ],
  formulas: [
    { id: 'net-interest-margin', name: 'Net interest margin',
      tex: String.raw`\text{NIM} = \dfrac{\text{Interest income} - \text{Interest expense}}{\text{Average earning assets}}`,
      where: [[String.raw`\text{Interest income}`, 'Interest earned on loans, bonds and reserves in the year', '$'], [String.raw`\text{Interest expense}`, 'Interest paid on deposits and other borrowing in the year', '$'], [String.raw`\text{Average earning assets}`, 'The average amount of assets that earn interest', '$']],
      assumptions: 'A full year. For a quarter, multiply by four.' },
    { id: 'fire-sale-loss', name: 'Loss from selling loans in a hurry',
      tex: String.raw`\text{Loans sold} = \dfrac{U}{1-d}, \qquad \text{Loss} = \dfrac{U\,d}{1-d}`,
      where: [[String.raw`U`, 'Cash that must be raised from loans', '$'], [String.raw`d`, 'Discount to book value, as a decimal', '']],
      assumptions: 'Every loan sells at the same discount. Tax is ignored.' },
    { id: 'breaking-discount', name: 'The discount that leaves nothing',
      tex: String.raw`d^{*} = \dfrac{E}{E + U}`,
      where: [[String.raw`d^{*}`, 'The loan discount at which equity is exactly used up', ''], [String.raw`E`, 'Equity with every bond at today’s price', '$'], [String.raw`U`, 'Cash that must be raised from loans', '$']],
      assumptions: 'Loans are sold only after cash and bonds run out; no lender of last resort; no tax.',
      note: 'It comes from setting the loss, Ud ÷ (1 − d), equal to E.' },
  ],
  examples: [
    { level: 'simple', title: 'Coastline’s margin and its return to owners', fictional: true,
      setup: `In 2030 Coastline earned $${f1(interestIn)} million of interest and paid $${f1(interestOut)} million. Provisions for bad loans were $${f1(I.provision)} million, fees $${f1(I.fees)} million, operating costs $${f1(I.costs)} million and the tax rate ${pc(K.taxRate, 0)}. Average earning assets were $${f0(I.average.earningAssets)} million, average assets $${f0(I.average.assets)} million and average equity $${I.average.equity} million. What were its net interest margin, return on assets and return on equity?`,
      steps: [
        `Net interest income: ${f1(interestIn)} − ${f1(interestOut)} = $${f1(INC.nii)} million.`,
        `Net interest margin: ${f1(INC.nii)} ÷ ${f0(I.average.earningAssets)} = ${pc(INC.nim, 2)}.`,
        `Profit before tax: ${f1(INC.nii)} − ${f1(I.provision)} + ${f1(I.fees)} − ${f1(I.costs)} = $${f1(INC.preTax)} million. Tax at ${pc(K.taxRate, 0)} is $${f1(INC.tax)} million, so net income is $${f1(INC.netIncome)} million.`,
        `Return on assets: ${f1(INC.netIncome)} ÷ ${f0(I.average.assets)} = ${pc(INC.roa, 2)}. Return on equity: ${f1(INC.netIncome)} ÷ ${I.average.equity} = ${pc(INC.roe)}.`,
      ],
      answer: `Net interest margin ${pc(INC.nim, 2)}, return on assets ${pc(INC.roa, 2)}, return on equity ${pc(INC.roe)}.`,
      interpretation: `Coastline earns less than one cent a year on each dollar of assets. Owners still earn ${pc(INC.roe)} because each dollar of equity supports $${f1(INC.multiplier)} of assets. The same leverage works in reverse: losing 1% of assets would cost owners about ${f1(INC.multiplier)}% of their equity.` },
    { level: 'challenging', title: 'Every uninsured depositor leaves', fictional: true,
      setup: `A what-if: all $${RUN.withdrawals.all} million of uninsured deposits leave Coastline, it cannot borrow, and tax is ignored. Reserves, available-for-sale bonds and free held-to-maturity bonds raise ${A.cash} + ${A.afs} + ${freeFair} = $${R.liquid} million. Equity with every bond at today’s price is $${R.markedEquity} million. What is left if loans sell at ${pc(quarter, 0)} off, and at ${pc(half, 0)} off? What discount would leave nothing?`,
      steps: [
        `Loans must raise ${RUN.withdrawals.all} − ${R.liquid} = $${R.needAll} million.`,
        `At ${pc(quarter, 0)} off, each $1 of loans fetches 75 cents, so Coastline sells ${R.needAll} ÷ 0.75 = $${f0(at25.loansSold)} million and loses ${f0(at25.loansSold)} − ${R.needAll} = $${f0(at25.loanLoss)} million. Equity: ${R.markedEquity} − ${f0(at25.loanLoss)} = $${f0(at25.markedEquity)} million.`,
        `At ${pc(half, 0)} off it sells ${R.needAll} ÷ 0.50 = $${f0(at50.loansSold)} million and loses $${f0(at50.loanLoss)} million. Equity: ${R.markedEquity} − ${f0(at50.loanLoss)} = −$${f0(-at50.markedEquity)} million.`,
        `Nothing is left when the loss equals equity: ${R.markedEquity} ÷ (${R.markedEquity} + ${R.needAll}) = ${pc(R.breakingDiscount)}.`,
        `Working back from the other side: at ${pc(half, 0)} off, each $1 raised costs $1 of loss, so the most Coastline can pay out is ${R.liquid} + ${R.markedEquity} = $${f0(R.breakingRun[1])} million.`,
      ],
      answer: `$${f0(at25.markedEquity)} million at ${pc(quarter, 0)} off, −$${f0(-at50.markedEquity)} million at ${pc(half, 0)} off; the breaking discount is ${pc(R.breakingDiscount)}.`,
      interpretation: `At half price, a run of $${f0(R.breakingRun[1])} million would leave exactly nothing, and one of $${RUN.withdrawals.all} million leaves less than nothing. Whether it is a sound bank depends on what depositors do, which depends on whether they think it is a sound bank.` },
    { level: 'applied', title: 'Coastline’s week, day by day', fictional: true,
      setup: `Sam Merrin, Coastline’s treasurer, starts Monday 17 March 2031 with $${A.cash} million of reserves. Net withdrawals through the week are $${E.flows[0]}, $${E.flows[1]}, $${E.flows[2]} and $${E.flows[3]} million, and on Friday $${-E.flows[4]} million comes back. On Tuesday Merrin borrows $${E.loan.amount} million from the discount window for ${E.loan.days} days at ${pc(E.loan.rate, 2)}. Did the bank need the loan, and what did it cost?`,
      table: { caption: 'Reserves at the end of each day ($ millions; fictional)', head: ['Day', 'Net withdrawals', 'With the loan', 'Without it'], align: ['l', 'r', 'r', 'r'],
        rows: E.days.map((d, i) => [d, mn(E.flows[i]), mn(withLoan[i].reserves), mn(without[i].reserves)]) },
      steps: [
        `Without the loan: ${A.cash} − ${E.flows[0]} = ${without[0].reserves}, then ${without[1].reserves}, ${without[2].reserves}, and on Thursday ${without[2].reserves} − ${E.flows[3]} = −${-without[3].reserves}. The bank could not have made its last payments that day from reserves.`,
        `With it: Tuesday ends at ${withLoan[0].reserves} − ${E.flows[1]} + ${E.loan.amount} = ${withLoan[1].reserves}, and reserves never fall below $${EP.withLoan.low} million.`,
        `In all $${EP.withLoan.net} million left: ${pc(EP.shareOfDeposits)} of deposits, or ${pc(EP.shareOfUninsured)} of uninsured deposits.`,
        `Cost: $${E.loan.amount},000,000 × ${pc(E.loan.rate, 2)} × ${E.loan.days} ÷ 360 = $${f0(EP.loanCost)} (money markets usually count a year as 360 days).`,
      ],
      answer: `Yes, unless it had raised cash another way: reserves would have been $${-without[3].reserves} million short on Thursday. The loan cost $${f0(EP.loanCost)} in interest.`,
      interpretation: `Coastline also had $${A.afs} million of bonds it could have sold. Borrowing was faster and gave nobody a forced sale to read about. With no loan and no sales, a bank with an ${pc(D.capital.cet1Ratio, 2)} capital ratio would have run out of reserves on the fourth day, after withdrawals of only ${pc(fourDays / B.deposits)} of its deposits. A loan costing about 2% of a year’s profit prevented it.` },
  ],
  demo: [
    { widget: 'bk-run', intro: `Start with the $${RUN.withdrawals.all} million run at half price. Lower the discount to 49%, then raise it again. Next, set the discount to 25% and find how much must leave to break the bank.` },
    { widget: 'bk-week', intro: 'Change the size of the Tuesday loan, or make every day’s withdrawals larger. How much bigger could the outflow have been with the $60 million loan before reserves ran out?' },
  ],
  mistakes: [
    { title: 'Thinking of capital as cash in a vault', html: `“The bank has $${K.equity} million of capital, so it can pay out $${K.equity} million.” Capital is on the funding side of the balance sheet. Coastline’s cash is the $${A.cash} million of reserves on the asset side, and the two numbers have nothing to do with each other.` },
    { title: 'Calling deposits the bank’s asset', html: 'A deposit is money the bank owes. When you pay in $100, the bank gains $100 of reserves (an asset) <i>and</i> owes you $100 (a liability). Its equity does not change.' },
    { title: 'Counting insurance per account', html: `Opening a second account in the same name at the same bank adds no cover. The limit is per depositor, per insured bank, per ownership category. The caterer’s $${f0(DI.caterer)} split across two of the firm’s accounts at Coastline would still leave $${f0(B.catererExposed)} uninsured.` },
    { title: 'Treating an unrealised loss as no loss', html: `“They will be repaid in full at maturity, so the bonds have lost nothing.” The bank earns a below-market return until then, and if it must sell first, the loss turns into cash. Coastline’s $${B.htmLoss} million is invisible in book equity but decides whether it survives a run.` },
    { title: 'Assuming a liquid bank is solvent, or the reverse', html: 'A bank can meet every withdrawal today with borrowed money and still owe more than it owns. It can also own far more than it owes and be unable to pay by Thursday. Ask both questions separately.' },
  ],
  application: [
    { h: 'What a treasurer watches' },
    { p: `After the March episode Sam Merrin’s weekly report to Coastline’s board starts with three numbers, none of them profit. How much is uninsured, and how much of that belongs to the ten largest depositors? How much cash could the bank raise by tomorrow without selling anything at a loss? How much collateral is already pledged and tested at the discount window? The answers decide how a bad week ends. The $${E.loan.amount} million loan worked because the arrangements were in place before 14 March.` },
    { h: 'What a business depositor can do' },
    { p: `The caterer needs $${f0(DI.caterer)} at hand for wages and suppliers. A finance manager should not have to guess whether a bank is safe. The firm can keep up to $${f0(DI.limit)} at Coastline and the rest at a second insured bank, or hold the surplus in short-term Treasury bills, which are not deposits and not FDIC-insured but are a direct claim on the US government. Moving the money in a quiet month costs little. Every firm that does so also makes the next run smaller, because it has no reason to join it.` },
    { p: 'For everyone else the useful habit is to add up balances by bank and ownership category once a year. Below the limit there is nothing to gain from joining a queue.' },
    { h: 'What outsiders can and cannot see' },
    { p: `Banks publish enough to rebuild much of this lesson: uninsured deposits, bonds at cost and at today’s price, cash. An analyst can work out marked equity and the cash needed if uninsured depositors left. Two things stay hidden: what loans would fetch in a hurry, and what depositors will do. The honest conclusion is therefore a range (“sound if less than about $${f0(R.breakingRun[1])} million leaves, or if loans fetch more than about half their value”), not a verdict.` },
  ],
  summary: [
    'A bank’s loans and bonds are its assets; deposits are its debts; equity is what is left and takes every loss first.',
    `Net interest margin is net interest income ÷ average earning assets: ${pc(INC.nim, 2)} for Coastline in 2030.`,
    'Capital absorbs losses and cash pays withdrawals. A bank can have plenty of one and too little of the other.',
    'Banks borrow short and lend long, so a run can hit even a sound bank, and the fear of a run can cause it.',
    `Selling loans in a hurry turns a shortage of cash into a loss. Coastline’s equity ends at $${f0(at25.markedEquity)} million or −$${f0(-at50.markedEquity)} million depending only on the price loans fetch.`,
    'Deposit insurance removes the reason to run up to the limit (in the US in 2026, $250,000 per depositor, per bank, per ownership category); a lender of last resort removes the need for fire sales; capital makes insolvency less likely.',
    'Silicon Valley Bank had an above-average capital ratio. About 94% of deposits were uninsured, and over $40 billion left in a day.',
  ],
  glossary: [
    { term: 'Net interest margin', def: 'A bank’s interest income less its interest expense, divided by its average interest-earning assets. Abbreviated NIM.' },
    { term: 'Maturity transformation', def: 'Funding long-term assets, such as loans, with short-term liabilities, such as deposits that can be withdrawn on demand.' },
    { term: 'Uninsured deposits', def: 'Deposits above the deposit-insurance limit, whose owners could lose money if the bank failed.' },
    { term: 'Deposit insurance', def: 'A guarantee, usually from a public body, that depositors of a failed bank will be repaid up to a limit.' },
    { term: 'Fire sale', def: 'The sale of assets in a hurry at well below the value they would have to a patient owner.' },
    { term: 'Lender of last resort', def: 'An institution, normally the central bank, that lends against good collateral to sound banks that cannot get cash elsewhere.' },
    { term: 'Discount window', def: 'The Federal Reserve’s facility for lending to banks against collateral; its main rate is called the primary credit rate or discount rate.' },
    { term: 'Allowance for credit losses', def: 'A lender’s estimate of the amount of its loans that will not be repaid, deducted from loans on the balance sheet.' },
  ],
  references: [
    { text: 'Federal Deposit Insurance Corporation. <i>Understanding Deposit Insurance</i> (the $250,000 limit per depositor, per insured bank, per ownership category).', url: 'https://www.fdic.gov/resources/deposit-insurance/understanding-deposit-insurance', checked: '2026-12-22' },
    { text: 'Federal Deposit Insurance Corporation (24 November 2026). <i>Quarterly Banking Profile, third quarter 2026</i>, news release (industry net interest margin).', url: 'https://content.govdelivery.com/accounts/USFDIC/bulletins/4333b7d', checked: '2026-12-22' },
    { text: 'Board of Governors of the Federal Reserve System (28 April 2023). <i>Review of the Federal Reserve’s Supervision and Regulation of Silicon Valley Bank</i>.', url: 'https://www.federalreserve.gov/publications/files/svb-review-20230428.pdf', checked: '2026-12-22' },
    { text: 'US Treasury, Federal Reserve and FDIC (12 March 2023). <i>Joint Statement</i> on Silicon Valley Bank and Signature Bank depositors, FDIC PR-17-2023.', url: 'https://www.fdic.gov/news/press-releases/2023/pr23017.html', checked: '2026-12-22' },
    { text: 'Diamond, D. W. and Dybvig, P. H. (1983). Bank Runs, Deposit Insurance, and Liquidity. <i>Journal of Political Economy</i> 91(3) (abstract consulted).', url: 'https://knowledge.uchicago.edu/record/4957', checked: '2026-12-22' },
    { text: 'Shin, H. S. (2009). Reflections on Northern Rock: The Bank Run That Heralded the Global Financial Crisis. <i>Journal of Economic Perspectives</i> 23(1) (abstract consulted).', url: 'https://www.aeaweb.org/articles?id=10.1257/jep.23.1.101', checked: '2026-12-22' },
  ],
  checks: [
    { what: 'Total assets', value: 78 + 120 + 230 + 920 - 12 + 64, shown: B.assets },
    { what: 'Total liabilities and equity', value: 806 + 398 + 60 + 16 + 15 + 105, shown: tot(L) + K.equity },
    { what: 'Deposits', value: 806 + 398, shown: B.deposits },
    { what: 'Cash share of assets', value: 78 / 1400, shown: 0.056, tol: 0.0005 },
    { what: 'Uninsured share of deposits', value: 398 / 1204, shown: 0.331, tol: 0.0005 },
    { what: 'Available-for-sale bonds at cost', value: 72 + 60, shown: afsCost },
    { what: 'Held-to-maturity bonds at today’s price', value: 44 + 152, shown: htmFair },
    { what: 'Loss on held-to-maturity bonds', value: 230 - 196, shown: B.htmLoss },
    { what: 'Interest income', value: 3.7 + 10.3 + 55, shown: 69.0 },
    { what: 'Interest expense', value: 21.4 + 3 + 1, shown: 25.4 },
    { what: 'Net interest income', value: 69 - 25.4, shown: 43.6 },
    { what: 'Net interest margin', value: 43.6 / 1315, shown: 0.0332, tol: 0.00005 },
    { what: 'Profit before tax', value: 43.6 - 2.6 + 9.4 - 34.8, shown: 15.6 },
    { what: 'Net income', value: 15.6 * 0.75, shown: 11.7 },
    { what: 'Return on assets', value: 11.7 / 1380, shown: 0.0085, tol: 0.00005 },
    { what: 'Return on equity', value: 11.7 / 102, shown: 0.115, tol: 0.0005 },
    { what: 'Assets per dollar of equity (averages)', value: 1380 / 102, shown: 13.5, tol: 0.05 },
    { what: 'Equity to assets', value: 105 / 1400, shown: 0.075 },
    { what: 'Equity after a $20 million loan loss', value: 105 - 20, shown: 85 },
    { what: 'CET1 ratio (stated here, built in “Financial regulation”)', value: (105 + 9 - 6) / 960, shown: 0.1125, tol: 0.00005 },
    { what: 'Caterer’s uninsured amount', value: 410000 - 250000, shown: B.catererExposed },
    { what: 'Free held-to-maturity bonds at cost', value: 230 - 80, shown: freeCost },
    { what: 'Free held-to-maturity bonds at today’s price', value: 196 - 68, shown: freeFair },
    { what: 'Cash and bonds available', value: 78 + 120 + 128, shown: R.liquid },
    { what: 'Marked equity before the run', value: 105 - 34, shown: R.markedEquity },
    { what: 'Cash needed from loans if all uninsured leave', value: 398 - 326, shown: R.needAll },
    { what: 'Loans sold at 25% off', value: 72 / 0.75, shown: at25.loansSold },
    { what: 'Equity after the run at 25% off', value: 71 - 72 * 0.25 / 0.75, shown: at25.markedEquity },
    { what: 'Loans sold at 50% off', value: 72 / 0.5, shown: at50.loansSold },
    { what: 'Equity after the run at 50% off', value: 71 - 72, shown: at50.markedEquity },
    { what: 'Published equity after the run at 50% off', value: 105 - 22 - 72, shown: at50.bookEquity },
    { what: 'Loss on the held-to-maturity bonds sold', value: 150 - 128, shown: freeCost - freeFair },
    { what: 'Monday-to-Thursday withdrawals as a share of deposits', value: (21 + 34 + 18 + 6) / 1204, shown: 0.066, tol: 0.0005 },
    { what: 'Breaking discount', value: 71 / (71 + 72), shown: 0.497, tol: 0.0005 },
    { what: 'Withdrawals that break the bank at 50% off', value: 326 + 71, shown: R.breakingRun[1] },
    { what: 'Free bonds at today’s price', value: 120 + 128, shown: bondsFree },
    { what: 'Discount-window capacity plus reserves', value: 0.95 * 248 + 0.7 * 920 + 78, shown: 957.6 },
    { what: 'Capacity as a multiple of uninsured deposits', value: 957.6 / 398, shown: 2.4, tol: 0.05 },
    { what: 'Net outflow in the week', value: 21 + 34 + 18 + 6 - 5, shown: EP.withLoan.net },
    { what: 'Outflow as a share of deposits', value: 74 / 1204, shown: 0.061, tol: 0.0005 },
    { what: 'Outflow as a share of uninsured deposits', value: 74 / 398, shown: 0.186, tol: 0.0005 },
    { what: 'Thursday’s reserves without the loan', value: 78 - 21 - 34 - 18 - 6, shown: without[3].reserves },
    { what: 'Tuesday’s reserves with the loan', value: 78 - 21 - 34 + 60, shown: withLoan[1].reserves },
    { what: 'Cost of the discount-window loan', value: 60e6 * 0.0475 * 30 / 360, shown: EP.loanCost },
    { what: 'Loan cost as a share of a year’s profit', value: 0.2375 / 11.7, shown: 0.02, tol: 0.0005 },
  ],
};
