// bubbles-and-financial-crises.js — F13 · Bubbles and financial crises. Content only; exercises are in
// bubbles-and-financial-crises.ex.js. Figures from case.js: CRISIS (house, fund, bubble, banks) and DERIVED.crisis, computed
// with core/institutions.js (deleverage, bubbleGrowth, cascade). cascade().losses are FINAL losses, counting every failure,
// so the round-by-round losses in the bank example are computed here from the claims. Real events: every source was opened
// on 22 December 2026. The Inquiry Commission's figures (40 to 1; under 3%) were checked against PBS's quotation of the
// report, because digits are lost when text is extracted from the PDF. No new case facts.
import { CRISIS as CR, DERIVED as D } from './case.js?v=52';

const f0 = (x) => Math.round(x).toLocaleString('en-US');
const f1 = (x) => x.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const f2 = (x) => x.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const m0 = (x) => `${x < 0 ? '−' : ''}$${f0(Math.abs(x))}`;
const pc = (x, d = 0) => `${(x * 100).toFixed(d)}`;
const sp = (x, d = 0) => `${x < 0 ? '−' : ''}${(Math.abs(x) * 100).toFixed(d)}`;

const X = D.crisis, H = CR.house, F = CR.fund, BU = CR.bubble, K = CR.banks;
const [h5, h20] = X.house;
const [low, mid, high] = X.fund;                                   // price impact 0.05%, 0.10%, 0.20% per $1 million
const assets0 = F.equity * F.leverage, debt0 = assets0 - F.equity;
const r = mid.rounds, impact = F.impacts[1];
const noImpactEquity = F.equity - assets0 * F.shock;
const extraSale = (assets, i) => (F.leverage - 1) * assets * i;     // sales caused by each $1 already sold
// the bank chain, round by round
const claim = (lender, borrower) => K.claims.find((c) => c.lender === lender && c.borrower === borrower)?.amount ?? 0;
const hit = (lender, borrower) => K.lgd * claim(lender, borrower);
const cap = K.capital, capB2 = cap.B + K.extraForB;
const cAfterB = hit('C', 'A') + hit('C', 'B'), dAfterB = hit('D', 'A') + hit('D', 'B');
const dFinal = X.cascade.losses.D;
const growth10 = (1 + X.bubble) ** BU.years;
const DOW = { peak: 381.17, low: 41.22 }, NASDAQ = { peak: 5_048.62, low: 1_114.11 };
const dowFall = 1 - DOW.low / DOW.peak, nasdaqFall = 1 - NASDAQ.low / NASDAQ.peak;

// the network: arrows run from a borrower to its lender, the way a loss travels
const NODE = { A: [70, 130], B: [290, 45], C: [290, 215], D: [510, 130] };
const node = ([k, [x, y]]) => `<circle cx="${x}" cy="${y}" r="26" fill="none" stroke="var(--series-1)" stroke-width="2"/><text x="${x}" y="${y - 2}" text-anchor="middle" font-weight="600">${k}</text><text x="${x}" y="${y + 13}" text-anchor="middle" font-size="11">${cap[k]}</text>`;
const arrow = (x1, y1, x2, y2) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" marker-end="url(#bc-ar)"/>`;

export default {
  slug: 'bubbles-and-financial-crises',
  title: 'Bubbles and financial crises',
  blurb: 'Why a small fall in prices sometimes stays small and sometimes becomes a crisis: bubbles and why they are hard to call, leverage, forced selling and contagion, what happened from 2007 to 2009 and the rival explanations of it, and the case for and against bailouts.',
  status: 'reviewed',
  objectives: [
    'Explain what a bubble is, why it is hard to identify in time, and how credit feeds a boom.',
    'Calculate how leverage magnifies a price change, and what fall in price wipes out the equity.',
    'Trace a round of forced selling and a chain of bank failures, and explain what makes each stop or spread.',
    'Compare competing explanations of the 2007–09 crisis and the evidence each relies on.',
    'Evaluate the strongest arguments for and against bailing out a failing financial firm.',
  ],
  prerequisites: [
    { lesson: 'f13/banks-and-bank-runs', why: 'Runs, fire sales and the lender of last resort: a crisis is often many of these at once.' },
    { lesson: 'f13/behavioural-finance', why: 'Herding and the limits to arbitrage explain why a wrong price can last.' },
    { lesson: 'f00/capital-and-liquidity', why: 'Leverage, equity, liquidity and solvency.' },
  ],
  case: 'lantern',

  concept: [
    { case: `In March 2031 the failure of Gull Rock Savings Bank, in another state, set off a week of withdrawals at Coastline Bank, where Lantern keeps its money. Coastline paid everyone, and the trouble ended there. Ana Lim’s question afterwards is a good one: why did it stop, when in 2008 trouble in one corner of the mortgage market reached banks around the world? (Gull Rock, Coastline and Ana are fictional.)` },
    { p: 'Prices fall all the time, and most falls hurt only the people who own the asset. A fall becomes a <b>crisis</b> when it forces others to act: to sell what they would have kept, call in loans they would have renewed, or fail and leave their own lenders short. The size of the first loss matters less than who bears it and what they must do next.' },
    { p: 'Three things turn a loss into a crisis, and this lesson puts numbers on each:' },
    { list: [
      '<b>Leverage</b>: borrowed money turns a small fall in price into a large fall in equity.',
      '<b>Forced selling</b>: borrowers who must cut debt sell, and their sales push the price down again.',
      '<b>Contagion</b>: a failed firm cannot repay its lenders, and people begin to doubt firms that look like it.',
    ] },
    { callout: 'key', title: 'What the numbers will show', html: `In this lesson’s fictional examples, a ${pc(F.shock)}% fall becomes ${pc(mid.totalFall, 1)}% once one borrower has to sell. And in a chain of four banks, $${K.extraForB} million more capital at one of them keeps two of the four from failing.` },
  ],

  theory: [
    { h: 'What a bubble is, and why it is hard to call' },
    { p: 'A <g>bubble</g> is a rise in price well beyond what the asset’s future income could justify, sustained by the hope of selling to someone else for more. The definition is easy to state and hard to use. Nobody observes the justified price: it depends on forecasts and on the return that investors require. A steep rise may be a bubble, or a reasonable bet on a future that did not arrive. “Market efficiency” describes the same difficulty as the joint-hypothesis problem: you cannot judge a price without assuming what return investors should require.' },
    { p: 'Hindsight hides this. After a crash, the warnings that proved right are remembered; the same warnings made years too early, and those about prices that never fell, are not. Being early is costly too, as the short seller in “Behavioural finance” found.' },
    { h: 'Stories and credit' },
    { p: 'Charles Kindleberger described a common sequence in past manias: <a href="https://ideas.repec.org/h/pal/palchp/978-0-230-53675-3_6.html">displacement, euphoria, distress, and then possibly panic and crash</a>. A displacement is a change that opens new chances of profit, so the story usually starts with something real. Credit keeps it going: rising prices make loans look safe, easier loans raise prices, and both look like proof.' },
    { p: 'Hyman Minsky sorted borrowers by how they can pay:' },
    { define: [
      ['Hedge finance', 'The borrower’s cash flow covers both interest and repayment of the loan. (Nothing to do with hedge funds.)'],
      ['Speculative finance', 'Cash flow covers the interest but not the repayment, so the loan must be renewed when it falls due.'],
      ['Ponzi finance', 'Cash flow does not cover even the interest. The borrower must borrow more or sell the asset, and so depends on its price rising.'],
    ] },
    { p: 'In Minsky’s account long good times move borrowers from the first group towards the third, because risks that have not hurt anyone lately look small. The economy becomes fragile while everything seems calm.' },
    { h: 'A bubble that careful buyers might ride' },
    { p: `A bubble does not need foolish buyers. Suppose everyone knows the price could collapse to nothing, with a ${pc(BU.crash)}% chance each year, and buyers require an expected return of ${pc(BU.required)}%. To give them that on average, the price must rise faster while the bubble lasts:` },
    { math: String.raw`(1 - q)(1 + g) = 1 + r \quad\Rightarrow\quad g = \frac{1 + r}{1 - q} - 1` },
    { p: `Here <m>g</m> is ${f2(1 + BU.required)} ÷ ${f2(1 - BU.crash)} − 1 = ${pc(X.bubble)}% a year. The more likely the crash, the faster the rise needed to hold buyers. The bubble survives ${BU.years} years with a chance of ${(1 - BU.crash).toFixed(1)}<sup>${BU.years}</sup> = ${pc(X.bubbleSurvives)}%, by which time the price has multiplied ${f1(growth10)} times and those who warned in year one look foolish. This is a model of how a bubble <i>could</i> last among people who see it, not proof that any real one did.` },
    { h: 'Leverage: the same fall, a larger loss' },
    { p: `Two households (fictional) each buy a $${f0(H.price)} home. One puts ${pc(h5.down)}% down and the other ${pc(h20.down)}%. Prices then fall ${pc(H.fall)}%, or $${f0(H.price * H.fall)}.` },
    { table: {
      caption: `An ${pc(H.fall)}% fall in the price of a $${f0(H.price)} home (fictional; before any repayments)`,
      head: ['Down payment', 'Leverage (price ÷ equity)', 'Equity before', 'Equity after', 'Change in equity'],
      align: ['l', 'r', 'r', 'r', 'r'],
      rows: X.house.map((h) => [`${pc(h.down)}%`, `${f0(1 / h.down)}×`, m0(h.equity), m0(h.after), `${sp(h.change)}%`]),
    } },
    { p: `The percentage change in equity is the percentage change in price times leverage: ${f0(1 / h5.down)} × −${pc(H.fall)}% = ${sp(h5.change)}%. Leverage works the same way upwards, which is why it is popular: a rise of ${pc(H.fall)}% would have added ${pc(H.fall / h5.down)}% to the first household’s equity and ${pc(H.fall / h20.down)}% to the second’s. Equity is gone when the price falls by 1 ÷ leverage: ${pc(h5.down)}% at ${f0(1 / h5.down)} times, ${pc(h20.down)}% at ${f0(1 / h20.down)} times. The first household now owes more than the home is worth. If it must move or loses its income, selling will not clear the loan, and the lender may bear part of the loss.` },
    { h: 'Forced selling' },
    { p: `A fund (fictional) has $${F.equity} million of equity and $${debt0} million of debt, so $${assets0} million of assets and leverage of ${F.leverage}. Its lenders will not allow more. The assets fall ${pc(F.shock)}%, to $${f0(r[0].assets)} million; equity falls to $${f0(r[0].equity)} million and leverage <i>rises</i> to ${f2(r[0].leverage)}, though the fund has done nothing. To get back to ${F.leverage} it may hold only ${F.leverage} × $${f0(r[0].equity)} million = $${f0(F.leverage * r[0].equity)} million, so it must sell $${f0(r[0].sold)} million and repay debt with the money. This is <g>deleveraging</g>.` },
    { p: `If its sales did not move the price, the story would end there. But suppose that each $1 million sold lowers the price by ${pc(impact, 1)}%. The $${f0(r[0].sold)} million sale cuts it by ${pc(r[0].sold * impact)}% more, which brings another round. The result depends on how easily the market absorbs the sales:` },
    { table: {
      caption: `The same ${pc(F.shock)}% shock in three markets (fictional; $ millions)`,
      head: ['Price fall per $1 million sold', 'Total fall in price', 'Assets sold', 'Equity left of 20', 'Change in equity'],
      align: ['l', 'r', 'r', 'r', 'r'],
      rows: [['none', `${pc(F.shock, 1)}%`, f1(r[0].sold), f2(noImpactEquity), `${sp(noImpactEquity / F.equity - 1)}%`],
        ...X.fund.map((d, i) => [`${pc(F.impacts[i], 2)}%`, `${pc(d.totalFall, 1)}%`, f1(d.sold), f2(d.equity), `${sp(d.equity / F.equity - 1)}%`])],
    } },
    { p: `Each dollar sold leads to about (leverage − 1) × assets × price impact of further sales. In the second round of the middle case that is ${F.leverage - 1} × ${f0(F.leverage * r[0].equity)} × ${impact} = ${extraSale(F.leverage * r[0].equity, impact).toFixed(2)}, so the rounds shrink and die out. If leverage or price impact were high enough to push it well above 1, the rounds would grow instead, and could go on until the equity was gone. For a given leverage, liquidity decides which: the price impact is largest when everyone holds the same assets and wants to sell on the same day.` },
    { h: 'Contagion' },
    { p: '<g>Contagion</g> is the spread of trouble from one firm to others. It has three main routes.' },
    { list: [
      '<b>Claims.</b> Firms lend to one another. When one fails, its lenders lose part of what it owed, and may fail in turn.',
      '<b>Common assets.</b> A forced seller lowers the price of what others hold. They lose money even if they have never dealt with the seller.',
      '<b>Fear.</b> When nobody knows which firms are hurt, lenders and depositors leave all the doubtful ones. A sound bank can lose its funding to a rumour.',
    ] },
    { figure: {
      svg: `<svg viewBox="0 0 580 262" xmlns="http://www.w3.org/2000/svg" font-family="inherit" font-size="13"><defs><marker id="bc-ar" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="var(--ink-3)"/></marker></defs><g stroke="var(--ink-3)" stroke-width="1.5">${arrow(95, 120, 264, 55)}${arrow(95, 140, 264, 205)}${arrow(98, 130, 482, 130)}${arrow(316, 55, 485, 120)}${arrow(316, 205, 485, 140)}${arrow(283, 72, 283, 188)}${arrow(297, 188, 297, 72)}</g><g fill="var(--ink)">${Object.entries(NODE).map(node).join('')}</g><g fill="var(--ink)" text-anchor="middle"><text x="172" y="76">${claim('B', 'A')}</text><text x="172" y="192">${claim('C', 'A')}</text><text x="205" y="123">${claim('D', 'A')}</text><text x="408" y="76">${claim('D', 'B')}</text><text x="408" y="192">${claim('D', 'C')}</text><text x="272" y="106">${claim('C', 'B')}</text><text x="308" y="164">${claim('B', 'C')}</text></g></svg>`,
      caption: 'Four banks (fictional; $ millions). The number in a circle is the bank’s capital. Each arrow runs from a borrower to its lender, the way a loss travels, and shows the amount owed.',
      alt: `Banks A, B, C and D with capital ${cap.A}, ${cap.B}, ${cap.C} and ${cap.D}. A owes B ${claim('B', 'A')}, C ${claim('C', 'A')} and D ${claim('D', 'A')}. B owes C ${claim('C', 'B')} and D ${claim('D', 'B')}. C owes D ${claim('D', 'C')} and B ${claim('B', 'C')}.` } },
    { p: `<g>Systemic risk</g> is the risk that the failure of one firm, or one shock, damages the whole financial system and the economy that depends on it. It is not the sum of each firm’s own risk. In the applied example below, bank C fails although its loss from the first failure is well within its capital, and more capital at bank B would have saved it. B’s owners would pay for that capital; much of the benefit would go to C and D. “Financial regulation” takes up what follows from that.` },
    { h: '2007 to 2009 in outline' },
    { p: 'US house prices more than doubled between 1998 and 2006, on average, while household mortgage debt rose from 61% to 97% of GDP. More loans went to borrowers with weak credit, and many were packaged into securities that banks and investors around the world held. From early 2007 prices fell, by over a fifth in the end.' },
    { table: {
      caption: 'Some of the main events',
      head: ['Date', 'Event'],
      align: ['l', 'l'],
      rows: [
        ['April 2007', 'New Century Financial, a leading lender to borrowers with weak credit, files for bankruptcy'],
        ['August 2007', 'Strain appears in short-term debt backed by assets such as mortgages'],
        ['December 2007', 'The US recession begins'],
        ['March 2008', 'Bear Stearns, an investment bank, agrees to be bought by JPMorgan Chase with Federal Reserve support'],
        ['15 September 2008', 'Lehman Brothers files for bankruptcy'],
        ['16 September 2008', 'The Federal Reserve lends to the insurer AIG'],
        ['November 2008', 'The Federal Reserve announces its first large purchases of mortgage securities'],
        ['June 2009', 'The recession ends'],
      ],
      note: 'Sources: Federal Reserve History essays on the <a href="https://www.federalreservehistory.org/essays/subprime-mortgage-crisis">subprime mortgage crisis</a>, <a href="https://www.federalreservehistory.org/essays/support-for-specific-institutions">support for specific institutions</a> and the Great Recession.',
    } },
    { p: 'The mechanisms above are easy to see. By one measure, the official inquiry reported, the five major US investment banks had leverage as high as 40 to 1 in 2007, so that a fall of less than 3% in the value of their assets could wipe out a firm. That is the highest figure on one measure, not a typical one. Much of their borrowing had to be renewed every day.' },
    { h: 'What caused it? Four answers' },
    { p: 'The Financial Crisis Inquiry Commission reported in January 2011, and its members disagreed. Six of the ten signed the main report.' },
    { list: [
      '<b>The majority</b> called the crisis avoidable. It blamed failures of regulation and supervision, poor governance and risk management at large firms, and heavy borrowing in risky and opaque investments.',
      '<b>Three dissenters</b> (Keith Hennessey, Douglas Holtz-Eakin and Bill Thomas) listed ten causes, among them a global credit bubble. They objected that the United Kingdom, Spain, Australia and other countries with different mortgage systems and rules had housing bubbles too, so US regulation could not be the whole story.',
      '<b>A fourth dissenter</b> (Peter Wallison) put US government housing policy first. In this account it led to 27 million subprime and other risky loans, half of all US mortgages, and without them there would have been no crisis on that scale. The majority concluded that Fannie Mae and Freddie Mac, the government-sponsored mortgage firms, contributed but were not a primary cause.',
      '<b>Minsky’s followers</b> would add a deeper answer: a long calm breeds fragile finance, whatever the spark.',
    ] },
    { p: 'These are not all rivals. A global flood of credit explains why bubbles appeared in many countries; housing policy may help to explain why so many weak loans were made in the United States; leverage and short-term funding explain why losses on mortgages became a banking crisis; rules and incentives help to explain why firms took those risks. To compare them, ask what each predicts for places and times where its cause was missing.' },
    { h: 'Three older stories, told with care' },
    { list: [
      '<b>Tulips, 1636–37.</b> The popular tale of a ruined country is not supported by the archives. Peter Garber argued that high, quickly falling prices for rare bulbs are normal in that trade, and that only the last month, when common bulbs rose up to twentyfold and crashed, looks like a possible bubble. Garber adds that the data are too thin for a firm conclusion. Anne Goldgar, writing in 2018, <a href="https://theconversation.com/tulip-mania-the-classic-story-of-a-dutch-financial-bubble-is-mostly-wrong-91413">found only 37 people who had paid more than 300 guilders</a>, about a craftsman’s yearly wage, and no bankruptcy that tulips had caused.',
      `<b>1929.</b> <a href="https://www.federalreservehistory.org/essays/stock-market-crash-of-1929">The Dow Jones index fell nearly 13% on Monday 28 October and nearly 12% the next day</a>. But most of the damage took almost three years: from ${DOW.peak} in September 1929 to ${DOW.low} in July 1932, a fall of ${pc(dowFall)}%. Many buyers had put down about 10% and borrowed the rest. After an ${pc(dowFall)}% fall, 11 cents of each dollar are left, and they must grow about ninefold (1 ÷ 0.11) to recover. The index did so only in November 1954; that date leaves out dividends and inflation.`,
      `<b>Dot-com shares, 2000–02.</b> <a href="https://fortune.com/2015/04/23/nasdaq-supasses-internet-bubble-peak-to-set-new-record/">The Nasdaq Composite fell about ${pc(nasdaqFall)}%</a> from its peak in March 2000 and passed that peak again in April 2015. The internet did change the economy: a true story can still support too high a price.`,
    ] },
    { h: 'What crises cost' },
    { p: 'Carmen Reinhart and Kenneth Rogoff averaged a set of severe banking crises. House prices fell 35% after inflation over about six years, shares 55% over about three and a half, output by more than 9%, and unemployment rose 7 percentage points. The real value of government debt rose 86%, mainly because tax revenue collapsed, not because of the cost of rescues. These are averages of severe cases, not a forecast. In the United States from 2007 to 2009, output fell 4.3% and unemployment rose from under 5% to 10%.' },
    { h: 'Responses, and the argument over bailouts' },
    { p: 'Governments and central banks can lend to firms that are short of cash, guarantee debts, put in capital, take over failing firms, cut interest rates and buy securities. The most disputed is the <g>bailout</g>: public money or guarantees that keep a failing firm’s creditors, and sometimes its owners, from losses they would otherwise bear.' },
    { table: {
      caption: 'Should the state rescue a large failing bank? The strongest case each way',
      head: ['For', 'Against'],
      align: ['l', 'l'],
      rows: [
        ['Failure hurts people who took no part in the risk: savers, borrowers and workers elsewhere', 'Rescue rewards those who took the risk, and they and others will take more next time'],
        ['A panic also brings down sound firms, and officials have days, not months, to sort them', 'Officials under pressure cannot tell a sound firm short of cash from an insolvent one, and will save both'],
        ['The cost of a deep crisis can be far larger than the rescue, much of which may be repaid', 'Repayment does not show the money was well used: it carried a risk no private investor would take at that price'],
        ['Conditions can limit the unfairness: wipe out shareholders, replace managers, charge for the help', 'Expected rescues give large firms cheaper funding than small rivals, and conditions tend to weaken in a crisis'],
      ],
    } },
    { p: 'The first objection is the problem of <g>moral hazard</g>: people take less care when someone else will bear the loss. Much of the disagreement, though, is about what would have happened without the rescue, which nobody observes. The accounts settle less than either side claims. The US Troubled Asset Relief Program (TARP) had $700 billion of authority at first, paid out $443.5 billion, and by September 2023 had cost a net $31.1 billion. Within it, the programme that bought shares in 707 banks and other institutions paid out $204.9 billion and made a net gain of $16.3 billion; housing support, which was not meant to be repaid, cost the most. None of these figures measures the risk taxpayers bore or the effect on later behaviour.' },
  ],

  formulas: [
    { id: 'bc-lev', name: 'Leverage and equity',
      tex: String.raw`\frac{\Delta E}{E} = L \times \frac{\Delta P}{P}, \qquad \text{equity is gone when } \frac{\Delta P}{P} = -\frac{1}{L}`,
      where: [[String.raw`E`, 'Equity', '$'], [String.raw`L`, 'Leverage: assets ÷ equity', 'times'], [String.raw`P`, 'Price of the assets', '$']],
      assumptions: 'Debt fixed; before interest and trading costs.' },
    { id: 'bc-sale', name: 'Sale needed to return to a leverage limit',
      tex: String.raw`S = A - L\,E`,
      where: [[String.raw`S`, 'Assets to sell, with the money used to repay debt', '$'], [String.raw`A`, 'Assets after the fall in price', '$'], [String.raw`E`, 'Equity after the fall', '$'], [String.raw`L`, 'Leverage limit', 'times']],
      note: 'The sale itself may lower the price, which calls for another round.' },
    { id: 'bc-bubble', name: 'Growth needed to hold buyers in a bubble',
      tex: String.raw`g = \frac{1 + r}{1 - q} - 1, \qquad \Pr(\text{lasts } n \text{ years}) = (1 - q)^n`,
      where: [[String.raw`g`, 'Growth of the price while the bubble lasts', '% a year'], [String.raw`r`, 'Expected return buyers require', '% a year'], [String.raw`q`, 'Chance each year that the price falls to nothing', 'fraction'], [String.raw`n`, 'Number of years', 'years']],
      assumptions: 'The same chance every year, whatever happened before; a crash leaves nothing.' },
  ],

  examples: [
    { level: 'simple', title: 'Two households and one fall in prices', fictional: true,
      setup: `Two households each buy a home for $${f0(H.price)}. One puts down ${pc(h5.down)}%, the other ${pc(h20.down)}%. Prices fall ${pc(H.fall)}% before either has repaid any of the loan. What happens to each household’s equity?`,
      steps: [
        `The home is now worth $${f0(H.price)} × ${f2(1 - H.fall)} = $${f0(H.price * (1 - H.fall))}, a loss of $${f0(H.price * H.fall)} for each.`,
        `${pc(h5.down)}% down: equity was $${f0(h5.equity)} and the loan is $${f0(H.price - h5.equity)}. Equity is now $${f0(H.price * (1 - H.fall))} − $${f0(H.price - h5.equity)} = ${m0(h5.after)}.`,
        `${pc(h20.down)}% down: equity was $${f0(h20.equity)} and the loan is $${f0(H.price - h20.equity)}. Equity is now $${f0(H.price * (1 - H.fall))} − $${f0(H.price - h20.equity)} = ${m0(h20.after)}.`,
        `Check with leverage: ${f0(1 / h5.down)} × −${pc(H.fall)}% = ${sp(h5.change)}% and ${f0(1 / h20.down)} × −${pc(H.fall)}% = ${sp(h20.change)}%.`,
      ],
      answer: `The first household’s equity falls from $${f0(h5.equity)} to ${m0(h5.after)}; the second’s from $${f0(h20.equity)} to ${m0(h20.after)}.`,
      interpretation: 'Both lost the same number of dollars. The second can still sell, repay the loan and move. The first cannot, so if its income stops, part of the loss may pass to the lender. That is where a fall in house prices becomes a problem for banks.' },
    { level: 'challenging', title: `How ${pc(F.shock)}% becomes ${pc(mid.totalFall, 1)}%`, fictional: true,
      setup: `A fund has $${F.equity} million of equity, $${debt0} million of debt and a leverage limit of ${F.leverage}. Its assets fall ${pc(F.shock)}%. Each $1 million it sells lowers the price of its assets by a further ${pc(impact, 1)}%. Follow the selling.`,
      steps: [
        `Round 1. Assets $${f0(r[0].assets)}m, equity $${f0(r[0].equity)}m. Sell ${f0(r[0].assets)} − ${F.leverage} × ${f0(r[0].equity)} = $${f0(r[0].sold)}m and repay debt, leaving $${f0(r[0].assets - r[0].sold)}m of assets.`,
        `Those sales lower the price by ${f0(r[0].sold)} × ${pc(impact, 1)}% = ${pc(r[0].sold * impact)}%. The remaining assets are worth ${f0(r[0].assets - r[0].sold)} × ${f2(1 - r[0].sold * impact)} = $${f1(r[1].assets)}m; equity is $${f1(r[1].equity)}m.`,
        `Round 2. Sell ${f1(r[1].assets)} − ${F.leverage} × ${f1(r[1].equity)} = $${f0(r[1].sold)}m. The price falls ${pc(r[1].sold * impact, 1)}% more.`,
        `Rounds 3 and 4: sell $${f2(r[2].sold)}m, then $${f2(r[3].sold)}m. Each round is under a third of the last, and the selling dies out.`,
        `In all the fund sells $${f1(mid.sold)}m. The price has fallen ${pc(mid.totalFall, 1)}% and equity is $${f2(mid.equity)}m.`,
      ],
      answer: `The price falls ${pc(mid.totalFall, 1)}% in total, and the fund loses ${pc(1 - mid.equity / F.equity)}% of its equity instead of ${pc(1 - noImpactEquity / F.equity)}%.`,
      interpretation: `Selling was sensible for the fund and harmful for everyone holding the same assets. If the price impact were twice as large, the same shock would cost ${pc(high.totalFall, 1)}% and leave $${f2(high.equity)}m of equity. Here one fund sells; in a crisis many do at once.` },
    { level: 'applied', title: 'Four banks, and $2 million that stops a chain', fictional: true,
      setup: `Four banks have capital of $${cap.A}m (A), $${cap.B}m (B), $${cap.C}m (C) and $${cap.D}m (D), and have lent to one another as in the figure. Lenders to a failed bank lose ${pc(K.lgd)}% of what it owed them, and a bank fails when its losses reach its capital. Bank A fails after losses on its own loans. What happens, and what if B had held $${K.extraForB}m more?`,
      steps: [
        `A fails. Losses: B ${pc(K.lgd)}% × ${claim('B', 'A')} = $${f1(hit('B', 'A'))}m; C ${pc(K.lgd)}% × ${claim('C', 'A')} = $${f1(hit('C', 'A'))}m; D ${pc(K.lgd)}% × ${claim('D', 'A')} = $${f1(hit('D', 'A'))}m.`,
        `B’s loss of $${f1(hit('B', 'A'))}m is more than its $${cap.B}m of capital, so B fails. C and D survive this round.`,
        `B’s failure costs C ${pc(K.lgd)}% × ${claim('C', 'B')} = $${f1(hit('C', 'B'))}m more, a total of $${f1(cAfterB)}m against capital of $${cap.C}m: C fails. D loses ${pc(K.lgd)}% × ${claim('D', 'B')} = $${f1(hit('D', 'B'))}m more, a total of $${f1(dAfterB)}m.`,
        `C’s failure costs D ${pc(K.lgd)}% × ${claim('D', 'C')} = $${f1(hit('D', 'C'))}m, a total of $${f1(dFinal)}m against $${cap.D}m. D survives with $${f1(cap.D - dFinal)}m left.`,
        `Now give B $${capB2}m. Its loss of $${f1(hit('B', 'A'))}m leaves $${f1(capB2 - hit('B', 'A'))}m, so B stands. C loses only $${f1(hit('C', 'A'))}m and D only $${f1(hit('D', 'A'))}m. The chain stops at A.`,
      ],
      answer: `Without the extra capital A, B and C all fail. With $${K.extraForB}m more at B, only A does.`,
      interpretation: `C never lent enough to A to be in danger from A alone. It failed because of what B’s failure added. The $${K.extraForB}m at B protects C and D, who do not pay for it. The example leaves out what usually makes things worse, forced sales and fear, and what might make them better: a supervisor who sees the whole network, or lenders who recover more than ${pc(1 - K.lgd)}%.` },
  ],

  demo: [
    { widget: 'bc-spiral', intro: `Start from the fund’s ${pc(F.shock)}% shock. Raise the leverage limit or the price impact, and watch the rounds of selling grow. At what point do they stop shrinking?` },
    { widget: 'bc-chain', intro: 'Change bank B’s extra capital and the share that lenders lose. Look for the points at which one more bank fails. The widget shows final losses: B’s is $9.0 million at the start, not the $7.2 million that brought it down, because C’s later failure costs it $1.8 million more.' },
  ],

  mistakes: [
    { title: 'Calling every large fall a burst bubble', html: 'A price can fall because the news was bad, or because investors now require a higher return. “It fell” does not show that it had been too high for what was known at the time.' },
    { title: 'Thinking the crash was easy to foresee', html: 'Some people warned before 2007, and some of them had warned for years. A useful test counts all the warnings, including those that were early or wrong, and asks what following them would have earned.' },
    { title: 'Believing leverage only magnifies losses', html: 'It magnifies gains by the same factor, which is why people use it. What differs is that losses can end the game: once equity is gone, or a lender calls, the borrower is not there for the recovery.' },
    { title: 'Giving 2008 a single cause', html: 'Loose lending, global credit, leverage, short-term funding, rules and incentives each explain part of it. An account that names one should say why the crisis reached countries, or spared firms, that do not fit.' },
    { title: 'Saying “taxpayers lost $700 billion”, or “the bailout made a profit”', html: 'Both are wrong. $700 billion was the original authority; $443.5 billion was paid out and TARP’s net cost was $31.1 billion by September 2023. Its bank programme made a gain; TARP as a whole did not.' },
  ],

  application: [
    { p: `<b>Reading a boom.</b> Nobody can name the date of a crash, but Ana can ask which kind of trouble a fall would cause. Who owns the asset, and with whose money? When must that debt be renewed? Who would have to sell, and who could buy? High prices held by unleveraged owners are a danger to those owners. High prices held with short-term debt are a danger to others too.` },
    { p: `<b>Why March 2031 stopped at Coastline.</b> Coastline had cash and could borrow from the central bank, so it did not have to dump assets; most of its deposits were insured; and depositors saw it pay. Each breaks one of the routes: no forced sales, less reason for fear, no failure to pass on to lenders. Had the bank been weaker, or its depositors better able to leave, the same rumour could have ended differently.` },
    { p: `<b>What Lantern can do.</b> A business cannot prevent a crisis, but it can avoid being forced to act in one. That means holding some cash rather than counting on a loan that must be renewed at a bad moment, keeping deposits above the insured limit in more than one bank, and not borrowing up to the limit in good years. Each has a cost: idle cash earns little and unused borrowing means slower growth. This is educational, not financial advice.` },
    { p: 'When you read an account of a crisis, separate three questions: what set it off, what made it spread, and what should be done about it. People who agree on the second often disagree on the third, because it also depends on who should bear losses, and evidence alone cannot decide that.' },
    { case: 'The next module leaves crises for a calmer market that never closes: currencies. “Financial regulation” returns to the question left open here, how to make firms carry the cost of the risks they pass on.' },
  ],

  summary: [
    'A bubble is a price far above what future income can justify. It is hard to call in time because nobody observes the justified price, and warning early is costly.',
    'Credit feeds booms. Minsky’s borrowers move from paying in full (hedge), to renewing loans (speculative), to relying on rising prices (Ponzi).',
    'The change in equity is leverage times the change in price; a fall of 1 ÷ leverage removes all the equity.',
    `Forced selling adds to a fall: in the example a ${pc(F.shock)}% shock became ${pc(mid.totalFall, 1)}%. Each round shrinks if leverage and price impact are low enough, and grows if they are not.`,
    'Trouble spreads through claims, common assets and fear. More capital at one bank can protect others that do not pay for it.',
    'Explanations of 2007–09 compete and overlap: weak regulation and governance, global credit, housing policy, fragile funding. Ask what each predicts where its cause was absent.',
    'Bailouts can stop harm to people who took no part, and can reward risk-taking. The accounts of TARP do not settle the argument, because nobody observes what would have happened without it.',
  ],

  glossary: [
    { term: 'Bubble', def: 'A rise in an asset’s price well beyond what its future income could justify, sustained by the hope of selling to someone else for more.' },
    { term: 'Deleveraging', def: 'Reducing debt relative to equity, often by selling assets and using the money to repay loans.' },
    { term: 'Contagion', def: 'The spread of financial trouble from one firm or market to others, through what they owe one another, the assets they share or loss of confidence.' },
    { term: 'Systemic risk', def: 'The risk that the failure of one firm, or a single shock, damages the financial system as a whole and the economy that depends on it.' },
    { term: 'Bailout', def: 'Public money or guarantees that keep a failing firm’s creditors, and sometimes its owners, from losses they would otherwise bear.' },
  ],

  references: [
    { text: 'Financial Crisis Inquiry Commission (2011). <i>The Financial Crisis Inquiry Report</i>, with dissenting statements.', url: 'https://www.govinfo.gov/content/pkg/GPO-FCIC/pdf/GPO-FCIC.pdf', checked: '2026-12-22' },
    { text: 'Federal Reserve History. The Great Recession and its aftermath.', url: 'https://www.federalreservehistory.org/essays/great-recession-and-its-aftermath', checked: '2026-12-22' },
    { text: 'US Government Accountability Office (2023). <i>Troubled Asset Relief Program: Lifetime Cost</i>, GAO-24-107033.', url: 'https://www.gao.gov/products/gao-24-107033', checked: '2026-12-22' },
    { text: 'Garber, P. M. (1989). Tulipmania. <i>Journal of Political Economy</i>, 97(3), 535–560.', url: 'https://ms.mcmaster.ca/~grasselli/Garber89.pdf', checked: '2026-12-22' },
    { text: 'Minsky, H. P. (1992). The financial instability hypothesis. Levy Economics Institute, Working Paper 74.', url: 'https://www.levyinstitute.org/pubs/wp74.pdf', checked: '2026-12-22' },
    { text: 'Reinhart, C. M. &amp; Rogoff, K. S. (2009). The aftermath of financial crises. <i>American Economic Review</i>, 99(2), 466–472.', url: 'https://econpapers.repec.org/RePEc:nbr:nberwo:14656', checked: '2026-12-22' },
  ],

  checks: [
    { what: 'bubble growth, %', value: (1.08 / 0.9 - 1) * 100, shown: 20 },
    { what: 'bubble lasts ten years, %', value: 0.9 ** 10 * 100, shown: 35, tol: 0.5 },
    { what: 'price multiple after ten years', value: 1.2 ** 10, shown: 6.2, tol: 0.05 },
    { what: 'equity after, 5% down', value: 300000 * 0.92 - 285000, shown: -9000 },
    { what: 'equity after, 20% down', value: 300000 * 0.92 - 240000, shown: 36000 },
    { what: 'change in equity, 5% down, %', value: 20 * -8, shown: -160 },
    { what: 'change in equity, 20% down, %', value: 5 * -8, shown: -40 },
    { what: 'gain in equity from an 8% rise, 5% down, %', value: 20 * 8, shown: 160 },
    { what: 'gain in equity from an 8% rise, 20% down, %', value: 5 * 8, shown: 40 },
    { what: 'leverage after the shock', value: 95 / 15, shown: 6.33, tol: 0.005 },
    { what: 'first-round sale', value: 95 - 5 * 15, shown: 20 },
    { what: 'assets in round 2', value: 75 * 0.98, shown: 73.5 },
    { what: 'second-round sale', value: 73.5 - 5 * 13.5, shown: 6 },
    { what: 'third-round sale', value: 67.5 * 0.994 - 5 * (67.5 * 0.994 - 54), shown: 1.62, tol: 0.005 },
    { what: 'total fall, middle case, %', value: mid.totalFall * 100, shown: 7.7, tol: 0.05 },
    { what: 'total fall, low impact, %', value: low.totalFall * 100, shown: 6.1, tol: 0.05 },
    { what: 'total fall, high impact, %', value: high.totalFall * 100, shown: 12.7, tol: 0.05 },
    { what: 'equity left, middle case', value: mid.equity, shown: 12.95, tol: 0.005 },
    { what: 'sold, middle case', value: mid.sold, shown: 28.2, tol: 0.05 },
    { what: 'further sales per dollar', value: 4 * 75 * 0.001, shown: 0.3 },
    { what: 'B’s loss from A', value: 0.6 * 12, shown: 7.2 },
    { what: 'C’s loss after B', value: 0.6 * 13, shown: 7.8 },
    { what: 'D’s loss after B', value: 0.6 * 14, shown: 8.4 },
    { what: 'D’s loss from B', value: 0.6 * 9, shown: 5.4 },
    { what: 'B’s final loss', value: 0.6 * (12 + 3), shown: 9 },
    { what: 'B’s extra loss from C', value: 0.6 * 3, shown: 1.8 },
    { what: 'D’s final loss', value: 0.6 * 21, shown: 12.6 },
    { what: 'D’s capital left', value: 14 - 12.6, shown: 1.4 },
    { what: 'B’s capital left with 2 more', value: 8 - 7.2, shown: 0.8 },
    { what: 'Dow fall, %', value: (1 - 41.22 / 381.17) * 100, shown: 89, tol: 0.5 },
    { what: 'Nasdaq fall, %', value: (1 - 1114.11 / 5048.62) * 100, shown: 78, tol: 0.5 },
    { what: 'growth to recover from 11 cents', value: 1 / 0.11, shown: 9.1, tol: 0.05 },
  ],
};
