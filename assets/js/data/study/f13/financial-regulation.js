// financial-regulation.js — F13 · Financial regulation. Content only; exercises are in financial-regulation.ex.js.
// Figures from case.js: COASTLINE, RULEBOOK, LIQUIDITY, RULES (risk shifting, Gull Rock, the cost of capital), CRISIS (the
// four-bank chain) and DERIVED (bank, capital, liquidity, regulation), computed with core/institutions.js. Real rules are
// dated in the sentence that states them; the story's own rules are RULEBOOK, never “the 2031 US rules”.
// Added here (no new case facts): the ratio with only the add-back removed, the room for new lending on each measure, and
// the share of uninsured deposits that the liquidity test assumes will leave.
import { COASTLINE as K, RULEBOOK as RB, LIQUIDITY as LQ, RULES as RU, CRISIS, CONDUCT, DERIVED as D } from './case.js?v=52';

const f0 = (x) => Math.round(x).toLocaleString('en-US');
const f1 = (x) => x.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const f2 = (x) => x.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const fx = (x) => x.toLocaleString('en-US', { maximumFractionDigits: 2 });          // as many decimals as it needs, up to 2
const pc = (x, d = 0) => (x * 100).toFixed(d);

const C = D.capital, B = D.bank, L = D.liquidity, R = D.regulation, W = C.rwa.rows, rwa = C.rwa.total;
const taxed = 1 - K.taxRate;
const htmAfterTax = B.htmLoss * taxed;
const noAddBack = (C.cet1 - B.afsLossAfterTax) / rwa;                               // the available-for-sale loss counted
const line = RB.line * rwa, markedRoom = C.marked - line;
const roomReported = C.cet1 / RB.line - rwa, roomMarked = C.marked / RB.line - rwa; // new 100%-weighted loans before 7%
const [thin, thick] = R.shifting, S = RU.shifting, up = S.risky[0].value, down = S.risky[1].value;
const G = RU.gullRock, GR = R.gullRock, deposits = G.insured + G.uninsured;
const CC = RU.capitalCost, debtAfterTax = CC.costDebt * (1 - CC.taxRate);
const uninsuredOut = L.rows.slice(2, 5).reduce((s, x) => s + x.outflow, 0), uninsured = K.liabilities.uninsuredDeposits;
const level1 = K.assets.cash + L.free.treasuries;

// the figure: CET1 on three measures against the 7% line and the 4.5% minimum (15 px a point, zero at y = 220)
const Y = (ratio) => 220 - ratio * 100 * 15;
const BARS = [[90, C.cet1Ratio, 'Reported', ''], [230, noAddBack, 'Available-for-sale', 'loss counted'], [370, C.markedRatio, 'All bonds at', 'market value']];
const capitalFigure = `<svg viewBox="0 0 640 262" xmlns="http://www.w3.org/2000/svg" font-family="inherit" font-size="12"><g fill="var(--series-1)" fill-opacity="0.55">${BARS.map(([x, r]) => `<rect x="${x}" y="${Y(r).toFixed(1)}" width="90" height="${(220 - Y(r)).toFixed(1)}"/>`).join('')}</g><line x1="60" y1="220" x2="490" y2="220" stroke="var(--rule-strong)" stroke-width="1.2"/><g stroke="currentColor" stroke-width="1.2" stroke-dasharray="5 4"><line x1="60" y1="${Y(RB.line).toFixed(1)}" x2="490" y2="${Y(RB.line).toFixed(1)}"/><line x1="60" y1="${Y(RB.minimumCet1).toFixed(1)}" x2="490" y2="${Y(RB.minimumCet1).toFixed(1)}"/></g><g fill="currentColor"><text x="498" y="${(Y(RB.line) + 4).toFixed(1)}">7%: with the buffer</text><text x="498" y="${(Y(RB.minimumCet1) + 4).toFixed(1)}">4.5%: minimum</text></g><g fill="currentColor" text-anchor="middle">${BARS.map(([x, r, a, b]) => `<text x="${x + 45}" y="${(Y(r) - 8).toFixed(1)}" font-weight="600">${pc(r, 2)}%</text><text x="${x + 45}" y="237">${a}</text>${b ? `<text x="${x + 45}" y="252">${b}</text>` : ''}`).join('')}</g></svg>`;

export default {
  slug: 'financial-regulation',
  title: 'Financial regulation',
  blurb: 'Work out what problem each financial rule is meant to solve and what it costs: risk-weighted capital, the leverage backstop, liquidity, deposit insurance and moral hazard, resolution, and the unsettled question of how much capital banks should hold.',
  status: 'reviewed',
  objectives: [
    'Identify the market failure that a financial rule is meant to address.',
    'Calculate risk-weighted assets, the common equity tier 1, total capital and leverage ratios, and the loan loss that would use up a bank’s room.',
    'Explain why the same bank can report 11.25% and be worth 7.66%, and argue both sides of the accounting choice behind the gap.',
    'Calculate a liquidity coverage ratio and state what its assumptions leave out.',
    'Calculate when a thinly capitalised bank’s owners prefer a bet that destroys value, and how a failed bank’s losses are shared.',
    'Evaluate the strongest arguments for higher and for lower bank capital requirements.',
  ],
  prerequisites: [
    { lesson: 'f13/banks-and-bank-runs', why: 'You need a bank’s balance sheet, the difference between capital and cash, and why uninsured depositors run.' },
    { lesson: 'f13/bubbles-and-financial-crises', why: 'The chain of four bank failures there is the clearest picture of a cost that falls on others.' },
    { lesson: 'f00/governance-and-agency', why: 'Risk shifting, used here for bank owners, was introduced there for shareholders and lenders.' },
  ],
  case: 'lantern',

  concept: [
    { case: `Coastline Bank came through its week of withdrawals in March 2031. In April its treasurer, Sam Merrin, is asked a harder question by the board: is the bank as strong as its reports say? Its main capital ratio is ${pc(C.cet1Ratio, 2)}%, far above the ${pc(RB.line)}% it needs. If every bond it owns were valued at today’s price, the same ratio would be ${pc(C.markedRatio, 2)}%. Nothing false has been reported: both figures follow from rules, and somebody chose the rules. (Coastline, its people and its figures are fictional. Its capital rules are ${RB.name}, not a forecast of real rules in 2031.)` },
    { p: 'Most businesses are not told how to finance themselves. If Lantern borrows too much and fails, its owners, its lenders and its staff lose, and other cafés carry on. Finance is regulated more heavily than coffee because four things go wrong in it that private bargains do not fix well.' },
    { table: {
      caption: 'Four market failures and the rules aimed at them',
      head: ['Failure', 'What goes wrong', 'Rules mainly aimed at it'],
      align: ['l', 'l', 'l'],
      rows: [
        ['Externality', 'A failing bank hurts other banks, borrowers and jobs, and its owners do not pay for that harm', 'Capital requirements; extra capital for the largest banks'],
        ['Runs', 'Each depositor has a reason to leave if others leave, so even a sound bank can fall', 'Deposit insurance; a lender of last resort; liquidity rules'],
        ['Hidden information', 'The seller of a share, a loan or a policy knows more than the buyer', 'Disclosure, audited accounts, supervision'],
        ['Conflicts of interest', 'Someone paid to help you earns more by not doing so', 'Conduct rules and duties, the subject of the next lesson'],
      ],
    } },
    { p: `An <g>externality</g> is a cost or benefit of a decision that falls on people who had no say in it. In “Bubbles and financial crises”, $${CRISIS.banks.extraForB} million more of capital at bank B stopped the chain of failures there and saved bank C. B’s owners would have borne the cost of that capital while much of the benefit went to C and D, so B, left alone, had too little reason to hold it. That gap between private and social cost is the main argument for capital rules.` },
    { callout: 'key', title: 'Two questions for every rule', html: 'What problem does it solve? What does it cost, and who pays? A rule with a good answer to the first can still fail the second, and people who agree on the first often disagree on the second.' },
    { callout: 'note', title: 'Please note', html: CONDUCT.notice },
  ],

  theory: [
    { h: 'Who regulates what' },
    { p: 'Supervision comes in two kinds. <b>Prudential</b> regulators ask whether a firm is safe: does it have enough capital and cash? <b>Conduct</b> regulators ask whether it treats customers and markets fairly. Countries divide the work differently, and the table shows how it was divided at the dates given.' },
    { table: {
      caption: 'Main regulators, as described by the sources in the note',
      head: ['Where', 'Prudential', 'Conduct and markets'],
      align: ['l', 'l', 'l'],
      rows: [
        ['United States', 'The Federal Reserve (bank holding companies and state banks that are Fed members), the OCC (national banks), the FDIC (other state banks) and the NCUA (credit unions); the states supervise insurers', 'The SEC (exchanges, brokers, funds and advisers), the CFTC (futures and swaps) and the CFPB (consumer finance)'],
        ['United Kingdom', 'The Prudential Regulation Authority, part of the Bank of England', 'The Financial Conduct Authority'],
        ['European Union', 'The European Central Bank directly supervises the largest banks; national authorities supervise the rest', 'National authorities, with ESMA for securities markets across the union'],
      ],
      note: 'United States: Congressional Research Service, April 2025. United Kingdom: <a href="https://www.bankofengland.co.uk/prudential-regulation">Bank of England</a> and <a href="https://www.fca.org.uk/about/what-we-do/the-fca">FCA</a> pages, read in December 2026. European Union: the <a href="https://www.bankingsupervision.europa.eu/press/other-publications/publications/significance-assessment/pdf/ssm.sar2026.en.pdf">ECB’s list</a> published on 18 December 2026 names 112 banks for 2027.',
    } },
    { h: 'Risk weights and capital ratios' },
    { p: 'Capital is the part of a bank’s funding that can absorb losses: mainly its equity, which is what it owns less what it owes. It is not a pile of money set aside. A rule that asked for the same equity against every asset would treat cash and a loan to a new restaurant alike, so regulators weight assets by credit risk, the risk that the borrower does not pay. The weighted total is the bank’s <g>risk-weighted assets</g>.' },
    { table: {
      caption: `Coastline’s risk-weighted assets, 31 December 2030 ($ millions; fictional; ${RB.name})`,
      head: ['Asset', 'Amount', 'Weight', 'Risk-weighted'],
      align: ['l', 'r', 'r', 'r'],
      rows: W.map((x) => (x.conversion ? [`${x.name}, counted at ${pc(x.conversion)}%`, f0(x.amount), `${pc(x.weight)}%`, f0(x.rwa)] : [x.name, f0(x.amount), `${pc(x.weight)}%`, f0(x.rwa)])),
      foot: [['Total', '', '', f0(rwa)]],
      note: `“Agency securities” are bonds of government-sponsored bodies. Goodwill, the $${K.goodwill} million that Coastline once paid for another business above the value of its identifiable assets, is left out because it could not be sold to meet a loss.`,
    } },
    { p: `The strictest measure of capital is <g>common equity tier 1</g> (CET1): ordinary shareholders’ equity with some adjustments. Coastline’s is $${f0(C.cet1)} million, so its CET1 ratio is ${f0(C.cet1)} ÷ ${f0(rwa)} = ${pc(C.cet1Ratio, 2)}%. A weaker layer, tier 2, includes subordinated debt, which is repaid only after depositors and other lenders. The two together are total capital. The first worked example builds each figure.` },
    { p: `Weights change what a bank wants to do. Coastline aims for total capital of ${pc(RB.newLoan.target, 1)}% of risk-weighted assets. A new $${RB.newLoan.amount} million business loan then ties up $${f2(C.newBusinessLoan)} million of capital; a $${RB.newLoan.amount} million mortgage, at half the weight, ties up $${pc(C.newMortgage / 100, 3)} million. Whether business loans are really twice as risky as mortgages is a judgement written into a rule.` },
    { h: 'Minimums, buffers and the leverage backstop' },
    { p: `The Basel Committee, where central banks and supervisors agree common standards, set the levels most countries build on in <a href="https://www.bis.org/press/p100912.htm">September 2010</a> (Basel III): a CET1 minimum of 4.5% of risk-weighted assets, 6% for all tier 1 and 8% for total capital, plus a <g>capital conservation buffer</g> of 2.5% in CET1. That makes 7% the working line, and Coastline’s rulebook copies it. The minimum and the buffer do different jobs. A bank that falls into its buffer may keep operating, but the rule limits its dividends and other payouts until it has rebuilt. A bank below the minimum faces far more serious action.` },
    { p: 'In the United States, large banks’ CET1 requirement on 22 December 2026 was 4.5%, plus a buffer of at least 2.5% set by a <g>stress test</g>, plus a surcharge of at least 1% for banks whose size and connections make them globally important (<a href="https://www.federalreserve.gov/supervisionreg/large-bank-capital-requirements.htm">Federal Reserve</a>, page updated in June 2026).' },
    { p: `Weights can be wrong, and a bank can load up on whatever carries a low weight. The <g>leverage ratio</g> is the backstop: tier 1 capital against all assets, with no weights. Coastline’s is ${f0(C.cet1)} ÷ ${f0(B.assets)} = ${pc(C.leverage, 2)}%. The Basel minimum is 3%, on a wider measure that also counts some commitments. The simple measure is blunt: it asks as much capital against cash as against a risky loan, and if it became the tightest rule it would reward risk. Each ratio covers a weakness of the other.` },
    { h: 'The choice behind 7.66%' },
    { p: `When yields rise, existing bonds fall in price. Coastline bought its bonds before yields rose and has losses on both groups, but the rules treat them differently. Bonds it might sell are “available for sale”. They are shown at market value, so their loss of $${B.afsLoss} million, $${f0(B.afsLossAfterTax)} million after tax, has already reduced equity to $${K.equity} million; the rulebook then <i>adds the ${f0(B.afsLossAfterTax)} back</i> when it counts CET1. Bonds it intends to keep are “held to maturity”. They stay at cost, and their loss of $${B.htmLoss} million appears only in the notes to the accounts.` },
    { p: `Now count both. Take away the add-back and the ratio is ${pc(noAddBack, 2)}%. Take off the held-to-maturity loss as well, ${B.htmLoss} × (1 − ${pc(K.taxRate)}%) = ${f1(htmAfterTax)}, and CET1 falls to $${f1(C.marked)} million, or ${pc(C.markedRatio, 2)}%. About a third of the reported capital is gone, and the room above the ${pc(RB.line)}% line shrinks from $${f1(C.headroom.capital)} million to $${f1(markedRoom)} million. The risk weights gave no warning: they measure credit risk, and a Treasury bond weighted at 0% still loses value when yields rise.` },
    { figure: { svg: capitalFigure,
      caption: 'One bank, one day, three measures of the same capital (fictional). Coastline stays above the 7% line on each, but the distance is very different.',
      alt: `Bar chart of Coastline’s common equity tier 1 ratio on three measures: ${pc(C.cet1Ratio, 2)}% as reported, ${pc(noAddBack, 2)}% with the available-for-sale loss counted, and ${pc(C.markedRatio, 2)}% with every bond at market value. Dashed lines mark 4.5%, the minimum, and 7%, the minimum plus the buffer. The third bar ends just above the 7% line.` } },
    { p: '<b>The case for leaving bonds at cost.</b> A government bond held to the end pays its full face value, so the loss fades if the bank can wait. Marking everything would make capital jump with interest rates and push banks to shrink lending after every rise. It would also be lopsided: the value of cheap, loyal deposits rises when yields rise, and nobody marks that up. <b>The case for marking.</b> A bank does not always choose when to sell. Silicon Valley Bank’s holding company reported a CET1 ratio of 12% at the end of 2022, above the 10% average of similar banks, with 78% of its securities classed as held to maturity. Counting the losses on its available-for-sale bonds alone would have cut that to 10.4%, by the Federal Reserve’s own review. In March 2023 it sold bonds at a large loss, depositors took fright, and regulators closed the bank on 10 March.' },
    { callout: 'standards', title: 'The real rules on 22 December 2026', html: `On 10 December 2026 the Federal Reserve, the FDIC and the OCC issued final rules that, in their words, implement the final components of the Basel III standards; the press nickname “endgame” is not in the release. The rules take effect on 1 January 2028, some with a transition, so on 22 December 2026 the earlier rules still applied. Banks with $100 billion or more in assets must reflect unrealised gains and losses on certain securities in their capital, as the very largest already do. The release does not list the securities; a <a href="https://www.mayerbrown.com/en/insights/publications/2026/12/us-banking-regulators-finalize-reforms-to-capital-requirements">law firm’s summary</a> says that the rule covers available-for-sale bonds and leaves the treatment of held-to-maturity bonds as it was. In Coastline’s terms that is the step from ${pc(C.cet1Ratio, 2)}% to ${pc(noAddBack, 2)}%, not the step to ${pc(C.markedRatio, 2)}%, and Coastline, with $1.4 billion, would be far too small for the rule. The agencies expect requirements to fall modestly for large banks and moderately for smaller ones. Check the current position before relying on any of this.` },
    { h: 'Liquidity rules' },
    { p: `Capital absorbs losses; it does not pay departing depositors. The <g>liquidity coverage ratio</g> (LCR) asks whether a bank holds enough <g>high-quality liquid assets</g>, such as reserves and government bonds, to cover its net cash outflows over 30 days of stress. The full standard is 100%. In the US rule in force in December 2026, <a href="https://www.law.cornell.edu/cfr/text/12/249.32">each kind of funding has its own assumed outflow</a>: 3% of stable insured retail deposits, 40% of ordinary business deposits that are not fully insured. The rule applies to large banks, and some of them face a reduced version. Sam Merrin computes it as a self-test, and Coastline scores ${pc(L.ratio)}%. The third worked example shows what the figure leaves out.` },
    { h: 'Insurance and the temptation to gamble' },
    { p: '<g>Deposit insurance</g> stops runs by removing the reason to run. It also removes the reason to watch. An insured depositor has no need to ask what the bank does with the money, so a bank that takes more risk need not pay more for its deposits. That is <g>moral hazard</g>: protection changes behaviour. The owners feel it most when their own stake is small. If a bet pays off they keep the gain; if it fails they lose only what little they had, and the insurance fund pays the rest. This is the <g>risk shifting</g> of F00, with the insurer in the lender’s place.' },
    { p: `The second worked example puts numbers on it. A bank with $${S.equity[0]} of equity behind $${S.assets} of assets prefers a bet that loses value on average; the same bank with $${S.equity[1]} prefers the safe project. In that example the switch comes at $${f2(thin.threshold)}. So capital does two jobs: it absorbs losses after the event, and beforehand it gives owners something to lose. Regulators add others: insurance premiums that rise with risk, limits on what insured banks may do, and supervisors who inspect.` },
    { p: 'Does insurance make banking safer overall? In theory it can stop runs on sound banks. In practice an <a href="https://www.imf.org/en/Publications/WP/Issues/2016/12/30/Does-Deposit-Insurance-Increase-Banking-System-Stability-3382">IMF study of 61 countries from 1980 to 1997</a> (Demirgüç-Kunt and Detragiache, 2000) found that explicit insurance tended to go with more banking crises, especially where institutions were weak. The finding is a correlation across countries and the data are old. The cautious reading is that insurance needs good supervision beside it.' },
    { h: 'When a bank fails: resolution' },
    { p: `A bank cannot be left to an ordinary bankruptcy while its customers wait for their wages. <b>Resolution</b> is the process for closing it in an orderly way: insured depositors are paid quickly, and the bank’s assets are sold over time to repay everyone in order. In the story, Gull Rock Savings Bank’s assets fetch $${G.recovery} million. Secured lenders take $${G.secured} million first, and the $${f0(GR.pool)} million left is shared among $${deposits} million of deposits: ${f1(GR.dividend * 100)} cents on the dollar. The insurance fund pays the insured in full and stands in their place, so it shares the loss with the uninsured.` },
    { p: 'For the largest banks, selling the pieces may itself spread panic. The <a href="https://www.federalreservehistory.org/essays/dodd-frank-act">Dodd–Frank Act</a> of 2010 requires them to write plans for their own orderly failure, “living wills”, and created a process for winding them down. A <g>bail-in</g> goes further: the authorities cancel some of a failing bank’s debt or turn it into shares, so that its investors, not taxpayers, rebuild its capital. The trade-off is that those investors, knowing this, may run earlier.' },
    { h: 'Disclosure, conduct and avoidance' },
    { p: 'Rules on securities take a different approach. The SEC does not judge whether a share is a good buy; it requires the seller to tell the truth about it. Disclosure leaves the choice to investors, but it costs firms money to produce and protects only people who can read and use it. Where customers cannot, conduct rules put duties on the seller instead.' },
    { p: 'Every rule also invites avoidance. <g>Regulatory arbitrage</g> is arranging business to meet a rule’s letter while escaping its purpose, or moving the business to where the rule does not reach. Lending is the example most often given. Firms that are not banks made about two-thirds of US mortgages in 2025, against 39% in 2008, according to the Federal Reserve’s Vice Chair for Supervision, Michelle Bowman, in a <a href="https://www.federalreserve.gov/newsevents/pressreleases/bowman-statement-20261210.htm">statement of 10 December 2026</a>. Bank rules are one of several causes. Whether the move makes the system safer (the risk has left insured banks) or less safe (it has left the supervisors’ view) is disputed.' },
    { h: 'How much capital is enough?' },
    { p: `Start with what a rule costs. Suppose a bank must fund one more point of its loans with equity on which owners expect ${pc(CC.costEquity)}%, instead of debt at ${pc(CC.costDebt)}%, which costs ${pc(debtAfterTax, 2)}% after tax. Its loan rate must rise by 1% × (${pc(CC.costEquity, 2)}% − ${pc(debtAfterTax, 2)}%), about ${f0(R.capitalCost * 1e4)} basis points (a basis point is one-hundredth of a percentage point). That is before any fall in the return owners ask of a safer bank, which would make it smaller. Against it stands the benefit of fewer crises. If the extra capital cut the yearly chance of a crisis by ${pc(RU.benefit.crisisChanceCut, 1)} points, and a crisis cost ${pc(RU.benefit.crisisCost)}% of a year’s output, the gain would be ${pc(R.benefit, 2)}% of output a year. All of these inputs are assumptions made for the arithmetic, and the argument is about their real values.` },
    { list: [
      '<b>The strongest case for more.</b> The harm from a crisis falls on people outside the bank, so owners left alone will hold too little. The measured cost is small: Kashyap, Stein and Hanson (2010) estimated that ten points more capital would raise loan rates by only 25 to 45 basis points in the long run, in a study funded by a bank association. A Basel Committee review in 2019 found net benefits over a wide range of capital levels. Governor Michael Barr, <a href="https://www.federalreserve.gov/newsevents/pressreleases/barr-statement-20261210.htm">opposing the December 2026 rule</a>, said it would cut common equity requirements for the most important US banks by 4.1%, counting changes to the stress test.',
      '<b>The strongest case for less, or no more.</b> Requirements set above the true risk raise the price of credit for households and small firms and move lending to firms outside the rules, a danger Kashyap and co-authors stress too. The largest US banks already raised common equity from 5–6% of risk-weighted assets in early 2009 to nearly 12.5%, by Vice Chair Bowman’s figures. Capital did not stop the 2023 runs, which turned on liquidity and interest rates. And the Basel review comes from the body that writes the standards, and says its results are sensitive to assumptions.',
    ] },
    { p: 'Notice where the two sides differ. Few dispute that capital absorbs losses, or that it has some cost. They differ on how likely and how costly crises are, on how much lending moves elsewhere, and on whether supervisors can target risk more precisely than a ratio does. Those are questions of evidence and of judgement, and reasonable people weigh them differently.' },
  ],

  formulas: [
    { id: 'fr-rwa', name: 'Risk-weighted assets and the CET1 ratio',
      tex: String.raw`\text{RWA} = \sum_i w_i A_i, \qquad \text{CET1 ratio} = \frac{E + U - G}{\text{RWA}}`,
      where: [[String.raw`A_i`, 'Amount of asset i (a commitment is first multiplied by its conversion rate)', '$'], [String.raw`w_i`, 'Its risk weight', ''], [String.raw`E`, 'Book equity', '$'], [String.raw`U`, 'Unrealised loss on available-for-sale bonds already inside equity, after tax, added back', '$'], [String.raw`G`, 'Goodwill', '$']],
      assumptions: 'The course’s simple rulebook. The largest US banks do not add back this loss, and rules issued in December 2026 extend that, from 2028 and with a phase-in, to all banks with $100 billion or more in assets.' },
    { id: 'fr-marked', name: 'Marked CET1 ratio',
      tex: String.raw`\text{Marked ratio} = \frac{E - G - H\,(1 - t)}{\text{RWA}}`,
      where: [[String.raw`E`, 'Book equity, after the available-for-sale loss', '$'], [String.raw`G`, 'Goodwill', '$'], [String.raw`H`, 'Unrecognised loss on held-to-maturity bonds, before tax', '$'], [String.raw`t`, 'Tax rate', '']],
      note: 'An analyst’s measure, not a reported one. Risk-weighted assets are left unchanged.' },
    { id: 'fr-room', name: 'Loan loss that brings a bank down to a line',
      tex: String.raw`\text{Pre-tax loss} = \frac{\text{CET1} - k \times \text{RWA}}{1 - t}`,
      where: [[String.raw`k`, 'The required ratio, such as 7%', ''], [String.raw`t`, 'Tax rate', '']],
      assumptions: 'The loss is beyond the allowance already set aside; the bank has enough other profit to use the tax saving; risk-weighted assets held constant.' },
    { id: 'fr-leverage', name: 'Leverage ratio',
      tex: String.raw`\text{Leverage ratio} = \frac{\text{Tier 1 capital}}{\text{Total assets}}`,
      where: [[String.raw`\text{Tier 1 capital}`, 'For Coastline, the same as CET1', '$'], [String.raw`\text{Total assets}`, 'Balance-sheet assets; the Basel version also counts some commitments', '$']] },
    { id: 'fr-lcr', name: 'Liquidity coverage ratio',
      tex: String.raw`\text{LCR} = \frac{\text{High-quality liquid assets}}{\text{Outflows} - \text{Inflows over 30 days of stress}}`,
      where: [[String.raw`\text{Outflows}`, 'Each kind of funding × its assumed outflow rate', '$'], [String.raw`\text{Inflows}`, 'Cash expected in, counted up to 75% of outflows', '$']],
      assumptions: 'Agency securities count at 85% of value and, as “level 2A” assets, for at most 40% of the total.' },
    { id: 'fr-dividend', name: 'Paid to depositors in a resolution',
      tex: String.raw`\text{Cents on the dollar} = 100 \times \frac{\text{Recovery} - \text{Secured claims}}{\text{Insured} + \text{Uninsured deposits}}`,
      where: [[String.raw`\text{Recovery}`, 'What the failed bank’s assets fetch', '$'], [String.raw`\text{Secured claims}`, 'Lenders with collateral, paid first', '$']],
      assumptions: 'Insured and uninsured deposits rank equally, as in the case; never more than 100 cents.' },
  ],

  examples: [
    { level: 'simple', title: 'Coastline’s capital ratios', fictional: true,
      setup: `Coastline has risk-weighted assets of $${f0(rwa)} million (the table in “In depth”), total assets of $${f0(B.assets)} million, equity of $${K.equity} million after a $${f0(B.afsLossAfterTax)} million unrealised loss, goodwill of $${K.goodwill} million, subordinated debt of $${K.liabilities.subordinatedDebt} million and an allowance for loan losses of $${f0(C.allowanceCounted)} million. Under the rulebook the allowance counts as tier 2 up to ${pc(RB.allowanceCap, 2)}% of risk-weighted assets. Find the ratios, and the loan loss, beyond that allowance, that would take CET1 to ${pc(RB.line)}%. The tax rate is ${pc(K.taxRate)}%.`,
      steps: [
        `CET1: equity, plus the loss added back, less goodwill = ${K.equity} + ${f0(B.afsLossAfterTax)} − ${K.goodwill} = $${f0(C.cet1)} million.`,
        `CET1 ratio: ${f0(C.cet1)} ÷ ${f0(rwa)} = ${pc(C.cet1Ratio, 2)}%.`,
        `Tier 2: the cap on the allowance is ${pc(RB.allowanceCap, 2)}% × ${f0(rwa)} = $${f0(RB.allowanceCap * rwa)} million, so all of it counts. Total capital = ${f0(C.cet1)} + ${K.liabilities.subordinatedDebt} + ${f0(C.allowanceCounted)} = $${f0(C.total)} million, or ${pc(C.totalRatio, 2)}%.`,
        `Leverage ratio: ${f0(C.cet1)} ÷ ${f0(B.assets)} = ${pc(C.leverage, 2)}%.`,
        `Room above ${pc(RB.line)}%: ${f0(C.cet1)} − ${pc(RB.line)}% × ${f0(rwa)} = $${f1(C.headroom.capital)} million after tax. A loan loss saves tax, so the pre-tax loss is ${f1(C.headroom.capital)} ÷ (1 − ${pc(K.taxRate)}%) = $${f1(C.headroom.preTaxLoss)} million.`,
      ],
      answer: `CET1 ${pc(C.cet1Ratio, 2)}%, total capital ${pc(C.totalRatio, 2)}%, leverage ${pc(C.leverage, 2)}%. It would take loan losses of $${f1(C.headroom.preTaxLoss)} million beyond the allowance, ${pc(C.headroomShareOfLoans, 1)}% of all loans, to bring CET1 to the ${pc(RB.line)}% line.`,
      interpretation: 'On reported figures Coastline is comfortable against bad loans. The ratios say nothing about how fast its depositors could leave, or about the bonds.' },
    { level: 'challenging', title: 'When owners prefer the worse bet', fictional: true,
      setup: `A bank has $${S.assets} of assets, funded by its owners’ equity and by insured deposits that cost ${pc(S.rate)}%. It can choose a safe project that will be worth $${S.safe} in a year, or a risky one worth $${up} or $${down} with equal chances. Owners keep what is left after depositors are paid and can never lose more than their stake; the insurance fund makes up any shortfall. Which do owners prefer with $${S.equity[0]} of equity? With $${S.equity[1]}?`,
      steps: [
        `On average the risky project is worth (${up} + ${down}) ÷ 2 = $${f0(thin.riskyMean)}, less than the safe $${S.safe}. For everyone together, safe is better.`,
        `With $${S.equity[0]} of equity, deposits are $${S.assets - S.equity[0]} and depositors are owed ${S.assets - S.equity[0]} × ${f2(1 + S.rate)} = $${f2(thin.owed)}. Safe leaves owners ${S.safe} − ${f2(thin.owed)} = $${f2(thin.ownersSafe)}.`,
        `Risky leaves them ${up} − ${f2(thin.owed)} = $${f2(up - thin.owed)} half the time and nothing the other half: $${f2(thin.ownersRisky)} on average. Owners prefer the risky project. The fund pays ${f2(thin.owed)} − ${down} = $${f2(thin.owed - down)} half the time, $${f2(thin.fundLoss)} on average.`,
        `With $${S.equity[1]}, depositors are owed ${S.assets - S.equity[1]} × ${f2(1 + S.rate)} = $${f2(thick.owed)}. Safe leaves $${f2(thick.ownersSafe)}. Risky leaves $${f2(up - thick.owed)} or $${f2(down - thick.owed)}, $${f2(thick.ownersRisky)} on average. Now the owners bear the whole loss themselves, and prefer safe.`,
      ],
      answer: `With $${S.equity[0]} the owners gamble ($${f2(thin.ownersRisky)} against $${f2(thin.ownersSafe)}); with $${S.equity[1]} they do not ($${f2(thick.ownersSafe)} against $${f2(thick.ownersRisky)}). They switch at $${f2(thin.threshold)} of equity.`,
      interpretation: 'The bet destroys value whoever makes it. A thin stake hides that from the people who decide, because part of the loss belongs to someone else.' },
    { level: 'applied', title: 'Gull Rock’s losses, then Coastline’s liquidity', fictional: true,
      setup: `(a) Gull Rock’s assets fetch $${G.recovery} million. It owes secured lenders $${G.secured} million, insured depositors $${G.insured} million and uninsured depositors $${G.uninsured} million; the last two rank equally. Who loses what? (b) Sam Merrin runs the liquidity coverage ratio on Coastline as a self-test, using the outflow rates in the table. (Counting all the advances that fall due is stricter than the US rule, which assumes that a bank can renew most of such secured borrowing.) Its liquid assets are reserves of $${K.assets.cash} million, unpledged Treasuries of $${f0(L.free.treasuries)} million, and unpledged agency bonds of $${f0(L.free.agencies)} million, which count at ${pc(1 - LQ.haircut)}%. Inflows are $${LQ.inflows} million. What does the result show?`,
      table: {
        head: ['Coastline’s funding', '$ millions', 'Assumed outflow', 'Outflow'],
        align: ['l', 'r', 'r', 'r'],
        rows: L.rows.map((x) => [x.name, f0(x.amount), `${pc(x.rate)}%`, f1(x.outflow)]),
        foot: [['Total', '', '', f1(L.outflow)]],
      },
      steps: [
        `Gull Rock: after secured lenders, ${G.recovery} − ${G.secured} = $${f0(GR.pool)} million is left for ${G.insured} + ${G.uninsured} = $${deposits} million of deposits: ${f0(GR.pool)} ÷ ${deposits} = ${f1(GR.dividend * 100)} cents on the dollar.`,
        `Uninsured depositors get $${f1(GR.uninsuredGet)} million and lose $${f1(GR.uninsuredLoss)} million. The fund pays the insured $${G.insured} million and recovers ${f1(GR.dividend * 100)}% of it, so it loses $${f1(GR.fundLoss)} million.`,
        `Coastline’s liquid assets: ${K.assets.cash} + ${f0(L.free.treasuries)} = ${f0(level1)}, plus ${f0(L.free.agencies)} × ${pc(1 - LQ.haircut)}% = ${f1(L.level2)}, makes $${f1(L.hqla)} million. (Agency bonds may be at most 40% of the total; here they are ${pc(L.level2 / L.hqla)}%.)`,
        `Net outflow: ${f1(L.outflow)} − ${LQ.inflows} = $${f1(L.net)} million. LCR = ${f1(L.hqla)} ÷ ${f1(L.net)} = ${pc(L.ratio)}%.`,
        `What it assumes: only $${f1(uninsuredOut)} million of the $${uninsured} million of uninsured deposits leaves in 30 days, ${pc(uninsuredOut / uninsured)}%. Against all of them, the liquid assets cover ${f1(L.hqla)} ÷ ${uninsured} = ${pc(L.coversUninsured)}%.`,
      ],
      answer: `Gull Rock’s uninsured depositors lose $${f1(GR.uninsuredLoss)} million and the insurance fund $${f1(GR.fundLoss)} million. Coastline’s LCR is ${pc(L.ratio)}%, almost twice the full 100% standard, yet its liquid assets would not cover every uninsured deposit.`,
      interpretation: 'The ratio is only as good as its outflow assumptions. In March 2023 more than $40 billion left Silicon Valley Bank in a single day, a speed that 30-day rates do not describe. That is one reason why central banks stand ready to lend even to banks that meet every ratio.' },
  ],

  demo: [
    { widget: 'fr-capital', intro: 'Add loan losses, then raise yields. Watch which ratio responds to which shock: loan losses move both, but a rise in yields leaves the reported ratio exactly where it was.' },
    { widget: 'fr-gamble', intro: 'Give the bank more equity and see when its owners stop preferring the risky project. Then make the good outcome better, and see how much more equity it takes.' },
  ],

  mistakes: [
    { title: 'Capital as money set aside', html: 'Capital is a way of funding assets, not an asset. A bank that must “hold” more capital must fund more of its loans with owners’ money; it does not lock cash in a vault. Cash held against withdrawals is the business of liquidity rules.' },
    { title: 'Confusing the buffer with the minimum', html: `At a CET1 ratio of 6% a bank under Coastline’s rulebook is inside its buffer: payouts are limited while it rebuilds. It has not broken the ${pc(RB.minimumCet1, 1)}% minimum. Buffers are there to be used in bad times.` },
    { title: 'A high capital ratio means no risk of a run', html: `The ratio measures losses against equity, on the rules’ own values. Coastline’s ${pc(C.cet1Ratio, 2)}% came with a week in which, without a loan from the central bank, its reserves would have run out.` },
    { title: 'Deposit insurance costs nothing until a bank fails', html: 'Banks pay premiums for it, and it weakens depositors’ reason to watch their bank. That second cost is invisible until the risks taken because of it go wrong.' },
    { title: 'One law, or its absence, caused the crisis', html: 'People blame the crisis of 2007–09 on the repeal of the Glass–Steagall Act, or on government meddling. The 1999 law repealed only the sections that kept commercial and investment banks from being affiliated or sharing managers, and a <a href="https://www.everycrsreport.com/reports/R44349.html">Congressional Research Service review</a> judged repeal probably not the primary cause of the rise and fall in house prices, while citing a study in which securities sold by universal banks (lending and dealing in one group) defaulted more often than those sold by independent dealers. Ask of any single cause: which failing firms did it touch?' },
  ],

  application: [
    { p: `<b>What Sam Merrin tells the board.</b> The reported ratio is the one the rules use, and Coastline meets it easily. The marked ratio is the one a worried depositor might work out from the notes to the accounts, so the board should see both, side by side, every quarter. The practical difference shows in how much Coastline can lend. Each new dollar of business lending adds a dollar of risk-weighted assets. Starting from $${f0(rwa)} million, CET1 of $${f0(C.cet1)} million would reach the ${pc(RB.line)}% line after another $${f0(roomReported)} million of business loans. Marked capital of $${f1(C.marked)} million would reach it after $${f0(roomMarked)} million.` },
    { p: 'The treasurer then sets out options and their costs. Keeping profits instead of paying dividends rebuilds capital slowly and costs the owners income now. Selling bonds turns a loss in the notes into a loss in the accounts, but frees the money for loans that earn more. Buying only short bonds from now on reduces the next loss and the income from the bonds. Pledging more loans in advance with the central bank does nothing for capital, yet it is the measure that would matter most in another week like March.' },
    { p: 'An analyst outside the bank works through the same list with less information. Read the capital ratio, then the note on securities at fair value, then the share of deposits that are uninsured. Ask which rule applies to a bank of this size and on what date, because requirements change and depend on size. Finally, keep findings and opinions apart: “marked CET1 is 7.66%” is a calculation others can check; “the requirement should be higher” is a judgement about costs and benefits, and should be labelled as one.' },
  ],

  summary: [
    'Financial rules aim at four failures: externalities, runs, hidden information and conflicts of interest. For each rule ask what it solves and what it costs.',
    `Risk-weighted assets weight each asset by credit risk. Coastline’s CET1 of $${f0(C.cet1)} million over $${f0(rwa)} million is ${pc(C.cet1Ratio, 2)}%; the leverage ratio, ${pc(C.leverage, 2)}%, ignores weights and backs it up.`,
    `With every bond at market value the ratio is ${pc(C.markedRatio, 2)}%. The gap is an accounting and regulatory choice with a real case on each side.`,
    'Falling into the buffer limits payouts; falling below the minimum is far more serious.',
    `An LCR of ${pc(L.ratio)}% rests on assumed outflow rates. Capital and liquidity answer different questions, and neither guarantees that there will be no run.`,
    `Insurance stops runs but weakens discipline. Owners with $${S.equity[0]} at stake prefer a bet that destroys value; with $${S.equity[1]} they do not.`,
    'How much capital is enough depends on disputed values: the cost of crises, the effect on lending, and how much business moves outside the rules.',
  ],

  glossary: [
    { term: 'Externality', def: 'A cost or benefit of a decision that falls on people who took no part in it, such as the harm a bank’s failure does to other banks and borrowers.' },
    { term: 'Risk-weighted assets', def: 'A bank’s assets and some of its commitments, each multiplied by a weight that reflects its credit risk; the base for risk-based capital ratios.' },
    { term: 'Common equity tier 1', def: 'The strongest form of bank capital: ordinary shareholders’ equity after regulatory adjustments such as deducting goodwill (CET1).' },
    { term: 'Capital conservation buffer', def: 'Common equity required on top of the minimum, 2.5% of risk-weighted assets under Basel III. A bank that dips into it may keep operating, but its dividends and other payouts are limited.' },
    { term: 'Leverage ratio', def: 'In bank regulation, tier 1 capital divided by total assets (or a wider measure of exposure), with no risk weights: a backstop to risk-weighted ratios.' },
    { term: 'High-quality liquid assets', def: 'Assets that can be turned into cash quickly with little or no loss even in a stress, such as central-bank reserves and government bonds.' },
    { term: 'Liquidity coverage ratio', def: 'High-quality liquid assets divided by the net cash outflows assumed over 30 days of stress (LCR); the full standard for large banks is 100%.' },
    { term: 'Bail-in', def: 'Rebuilding a failing bank’s capital by writing down its debt or turning it into shares, so that its investors, not taxpayers, bear the loss.' },
    { term: 'Regulatory arbitrage', def: 'Arranging business to satisfy the letter of a rule while escaping its purpose, or moving it to where the rule does not apply.' },
  ],

  references: [
    { text: 'Board of Governors of the Federal Reserve System, FDIC and OCC (10 December 2026). “Agencies issue final rules to modernize the regulatory capital framework and maintain the strength of the banking system”. Press release.', url: 'https://www.federalreserve.gov/newsevents/pressreleases/bcreg20261210a.htm', checked: '2026-12-22' },
    { text: 'Basel Committee on Banking Supervision (12 September 2010). “Group of Governors and Heads of Supervision announces higher global minimum capital standards”. Bank for International Settlements.', url: 'https://www.bis.org/press/p100912.htm', checked: '2026-12-22' },
    { text: 'Congressional Research Service (1 April 2025). <i>Introduction to Financial Services: The Regulatory Framework</i>, IF11065.', url: 'https://www.everycrsreport.com/reports/IF11065.html', checked: '2026-12-22' },
    { text: 'Board of Governors of the Federal Reserve System (28 April 2023). <i>Review of the Federal Reserve’s Supervision and Regulation of Silicon Valley Bank</i>.', url: 'https://www.federalreserve.gov/publications/files/svb-review-20230428.pdf', checked: '2026-12-22' },
    { text: 'Kashyap, A. K., Stein, J. C. and Hanson, S. (2010). “An Analysis of the Impact of ‘Substantially Heightened’ Capital Requirements on Large Financial Institutions”. Working paper, funded by The Clearing House, a bank association.', url: 'https://leeds-faculty.colorado.edu/bhagat/kashyap-stein-hanson.pdf', checked: '2026-12-22' },
    { text: 'Basel Committee on Banking Supervision (2019). <i>The costs and benefits of bank capital: a review of the literature</i>. Working Paper 37.', url: 'https://www.bis.org/bcbs/publ/wp37.htm', checked: '2026-12-22' },
  ],

  checks: [
    // risk-weighted assets
    { what: 'Treasuries at cost', value: 72 + 50, shown: 122 }, { what: 'Agencies at cost', value: 60 + 180, shown: 240 },
    { what: 'Agencies weighted', value: 240 * 0.2, shown: 48 }, { what: 'Mortgages weighted', value: 204 * 0.5, shown: 102 },
    { what: 'Other loans', value: 186 + 290 + 110 + 130, shown: 716 }, { what: 'Other assets less goodwill', value: 64 - 6, shown: 58 },
    { what: 'Credit lines', value: 90 * 0.4, shown: 36 }, { what: 'RWA', value: 48 + 102 + 716 + 58 + 36, shown: 960 },
    { what: 'Cash', value: K.assets.cash, shown: 78 }, { what: 'Mortgages', value: K.loans.mortgages, shown: 204 }, { what: 'Lines', value: K.creditLines, shown: 90 },
    { what: 'Total assets', value: 78 + 120 + 230 + 920 - 12 + 64, shown: 1_400 },
    // ratios
    { what: 'CET1', value: 105 + 9 - 6, shown: 108 }, { what: 'CET1 %', value: 108 / 960 * 100, shown: 11.25 },
    { what: 'Allowance cap', value: 0.0125 * 960, shown: 12 }, { what: 'Total capital', value: 108 + 16 + 12, shown: 136 }, { what: 'Total %', value: 136 / 960 * 100, shown: 14.17 },
    { what: 'Leverage %', value: 108 / 1_400 * 100, shown: 7.71 }, { what: 'Room', value: 108 - 0.07 * 960, shown: 40.8 }, { what: 'Pre-tax room', value: 40.8 / 0.75, shown: 54.4 },
    { what: 'Room share of loans %', value: 54.4 / 920 * 100, shown: 5.9, tol: 0.05 },
    { what: 'New business loan', value: 10 * 0.105, shown: 1.05 }, { what: 'New mortgage', value: 10 * 0.5 * 0.105, shown: 0.525, tol: 0.0005 },
    // marked
    { what: 'AFS loss', value: 132 - 120, shown: 12 }, { what: 'AFS after tax', value: 12 * 0.75, shown: 9 }, { what: 'HTM loss', value: 230 - 196, shown: 34 }, { what: 'HTM after tax', value: 34 * 0.75, shown: 25.5 },
    { what: 'Without add-back %', value: 99 / 960 * 100, shown: 10.31 }, { what: 'Marked', value: 108 - 9 - 25.5, shown: 73.5 }, { what: 'Marked %', value: 73.5 / 960 * 100, shown: 7.66 },
    { what: 'Share of capital gone', value: (108 - 73.5) / 108, shown: 1 / 3, tol: 0.02 }, { what: 'Marked room', value: 73.5 - 67.2, shown: 6.3 },
    { what: 'More loans, reported', value: 108 / 0.07 - 960, shown: 583, tol: 0.5 }, { what: 'More loans, marked', value: 73.5 / 0.07 - 960, shown: 90 },
    { what: 'SVB’s CET1 with available-for-sale losses counted, % (Federal Reserve review, table 15)', value: 11_817 / 13_697 * 12.1, shown: 10.4, tol: 0.05 },
    // liquidity
    { what: 'Level 1', value: 78 + 66 + 44, shown: 188 }, { what: 'Free Treasuries', value: 66 + 44, shown: 110 }, { what: 'Free agencies', value: 54 + 152 - 68, shown: 138 }, { what: 'Level 2A', value: 138 * 0.85, shown: 117.3 },
    { what: 'HQLA', value: 188 + 117.3, shown: 305.3 }, { what: 'Level 2A share %', value: 117.3 / 305.3 * 100, shown: 38, tol: 0.5 },
    { what: 'Outflows', value: 620 * 0.03 + 186 * 0.1 + 130 * 0.25 + 108 * 0.1 + 160 * 0.4 + 20 + 90 * 0.1, shown: 173.5 }, { what: 'Net outflow', value: 173.5 - 12, shown: 161.5 },
    { what: 'LCR %', value: 305.3 / 161.5 * 100, shown: 189, tol: 0.5 }, { what: 'Uninsured outflow', value: 32.5 + 10.8 + 64, shown: 107.3 }, { what: 'Uninsured outflow share %', value: 107.3 / 398 * 100, shown: 27, tol: 0.5 },
    { what: 'HQLA over uninsured %', value: 305.3 / 398 * 100, shown: 77, tol: 0.5 },
    // risk shifting
    { what: 'Risky mean', value: (112 + 88) / 2, shown: 100 }, { what: 'Owed, $5', value: 95 * 1.02, shown: 96.9 }, { what: 'Safe, $5', value: 102 - 96.9, shown: 5.1 }, { what: 'Win, $5', value: 112 - 96.9, shown: 15.1 },
    { what: 'Risky, $5', value: 15.1 / 2, shown: 7.55 }, { what: 'Fund shortfall', value: 96.9 - 88, shown: 8.9 }, { what: 'Fund mean', value: 8.9 / 2, shown: 4.45 },
    { what: 'Owed, $20', value: 80 * 1.02, shown: 81.6 }, { what: 'Safe, $20', value: 102 - 81.6, shown: 20.4 }, { what: 'Risky good, $20', value: 112 - 81.6, shown: 30.4 }, { what: 'Risky bad, $20', value: 88 - 81.6, shown: 6.4 }, { what: 'Risky, $20', value: (30.4 + 6.4) / 2, shown: 18.4 },
    { what: 'Threshold: (112 − X) ÷ 2 = 102 − X, X = 92', value: 100 - 92 / 1.02, shown: 9.8 },
    // Gull Rock
    { what: 'Pool', value: 540 - 40, shown: 500 }, { what: 'Deposits', value: 380 + 180, shown: 560 }, { what: 'Cents', value: 500 / 560 * 100, shown: 89.3, tol: 0.05 },
    { what: 'Uninsured get', value: 180 * 500 / 560, shown: 160.7, tol: 0.05 }, { what: 'Uninsured lose', value: 180 * 60 / 560, shown: 19.3, tol: 0.05 }, { what: 'Fund loses', value: 380 * 60 / 560, shown: 40.7, tol: 0.05 },
    // the cost and benefit of capital
    { what: 'Debt after tax %', value: 5 * 0.75, shown: 3.75 }, { what: 'Loan rate, bp', value: 0.01 * (0.11 - 0.0375) * 1e4, shown: 7, tol: 0.5 }, { what: 'Benefit % of output', value: 0.004 * 0.6 * 100, shown: 0.24 },
    { what: 'Extra capital for B', value: CRISIS.banks.extraForB, shown: 2 },
  ],
};
