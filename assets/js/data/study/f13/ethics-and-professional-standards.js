// ethics-and-professional-standards.js — F13 · Ethics and professional standards. Content only; exercises are in
// ethics-and-professional-standards.ex.js. Figures from case.js: CONDUCT (Castellan's recommendation, Beaumont's fund, the
// churned account, the front-run, the remark to Alcott), PEOPLE, ORGS and DERIVED.conduct, and from f04/case.js (Ana's monthly saving). Real rules are dated 2026 and
// described in our own words; every conclusion names the duty and the fact that triggers it.
// Added here (no new case facts): Ana's money after the charge AND the bad year, the saving that would replace it, and the
// rise the fund needs to recover its charge. The six triage scenarios in the first example are fictional and live only here.
import { CONDUCT as CO, PEOPLE as P, ORGS, DERIVED as D } from './case.js?v=51';
import { DERIVED as F04D } from '../f04/case.js?v=51';

const f0 = (x) => Math.round(x).toLocaleString('en-US');
const f2 = (x) => x.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const pc = (x, d = 0) => (x * 100).toFixed(d);

const saves = F04D.monthlySavingForDeposit;                                              // Ana's monthly saving, from F04
const X = D.conduct, REC = CO.recommendation, BE = CO.beaumont, CH = CO.churning, FR = CO.frontRun, RM = CO.remark;
const invested = X.anaSaved - X.load, worst = invested * (1 - REC.badYear), lost = X.anaSaved - worst;
const monthsLost = lost / saves, recover = 1 / (1 - REC.product.load) - 1;
const kept = BE.amount - X.beaumont.charge;

export default {
  slug: 'ethics-and-professional-standards',
  title: 'Ethics and professional standards',
  blurb: 'When a client’s interest and yours part ways, what do you owe, and to whom? Separate law, professional code and conscience; apply duties to advice, inside information and trading; and follow a routine for deciding, acting and speaking up.',
  status: 'reviewed',
  objectives: [
    'Distinguish what the law requires, what a professional code requires and what conscience asks.',
    'Compare an investment adviser’s fiduciary duty with a broker-dealer’s duties under Regulation Best Interest.',
    'Evaluate a recommendation using only the facts known on the day it was made.',
    'Classify information as material or not, and public or not, and state what else US insider-trading law asks.',
    'Calculate what a sales charge, an over-traded account and a front-run cost the client.',
    'Apply a six-step routine to a conflict of interest, and say when to refer it instead of deciding it.',
  ],
  prerequisites: [
    { lesson: 'f00/governance-and-agency', why: 'A conflict of interest is an agency problem: someone paid to act for you gains by acting for themselves.' },
    { lesson: 'f13/exchanges-dealers-and-clearing', why: 'Front-running needs the idea that a large order moves the price.' },
    { lesson: 'f13/financial-regulation', why: 'You need who regulates what, and why conduct rules exist beside disclosure rules.' },
  ],
  case: 'lantern',

  concept: [
    { case: `Tuesday 3 June 2031. Ana Lim has saved $${f0(X.anaSaved)} towards a deposit on a flat. Ana has told ${P.castellan.name}, a representative of ${ORGS.broker}, three things: the money is for the deposit, it is needed in April 2032, and it could not be replaced if it fell. ${P.castellan.name} recommends moving all of it into a share fund. The fund takes a sales charge of ${pc(REC.product.load, 2)}% on the first day, and the charge is paid to ${ORGS.broker}. Is that acceptable if the charge is disclosed? What if the fund then rises? (All people, firms and figures in the story are fictional.)` },
    { p: 'You can judge a haircut when you leave the shop. Financial advice is different: the result arrives years later, luck hides bad advice and spoils good advice, and the seller usually knows far more than the buyer. When you cannot judge the work, you depend on the person doing it. That is why finance leans on <b>duties</b>, obligations to act for someone else’s benefit, and not only on rules about what to print in a brochure.' },
    { p: 'A <g>conflict of interest</g> exists when someone who should act for you has a reason to act otherwise. It is a situation, not a crime. A representative paid by the product maker has a conflict even on the days when the advice is excellent. The question is what the person does about it.' },
    { table: {
      caption: 'Three different sources of “you should”',
      head: ['', 'Law', 'Professional code', 'Conscience'],
      align: ['l', 'l', 'l', 'l'],
      rows: [
        ['Who is bound', 'Everyone the rule names', 'Those who joined, such as CFA Institute members and exam candidates', 'You'],
        ['Who enforces it', 'Regulators and courts', 'The professional body, up to loss of membership', 'You, and people’s trust in you'],
        ['Example', 'A broker-dealer must act in a retail customer’s best interest when recommending', 'A member puts clients’ trades ahead of personal ones', 'You decline a lawful product you would not sell to a friend'],
      ],
      note: 'The three overlap, but they are not the same. Always say which one you are relying on.',
    } },
    { callout: 'key', title: 'Judge the decision, not the outcome', html: 'Advice is right or wrong on what was known, or should have been asked, when it was given. A bad recommendation that happens to make money is still a bad recommendation.' },
    { callout: 'note', title: 'Please note', html: CO.notice },
  ],

  theory: [
    { h: 'Two legal standards for advice' },
    { p: 'In the United States the duty depends on the <i>capacity</i> in which someone acts, so that is the first fact to establish. The rules below are as in force on 22 December 2026.' },
    { table: {
      caption: 'Advising a client in the United States, December 2026',
      head: ['', 'Investment adviser', 'Broker-dealer and its representatives'],
      align: ['l', 'l', 'l'],
      rows: [
        ['Standard', 'Fiduciary duty: a duty of care and a duty of loyalty', 'Regulation Best Interest (Reg BI)'],
        ['When it applies', 'Throughout the relationship', 'When recommending securities, or a strategy using them, to a retail customer'],
        ['Core', 'Act in the client’s best interest; never put your own first', 'Act in the customer’s best interest at the time; do not put your own ahead'],
        ['Conflicts', 'Full and fair disclosure and the client’s informed consent', 'Disclose in writing; reduce some; eliminate certain sales contests, quotas and bonuses'],
        ['Afterwards', 'Monitor, as far as the relationship calls for it', 'No duty under Reg BI to monitor the account, unless the firm agrees to'],
      ],
      note: 'Sources: the SEC’s 2019 interpretation for advisers and 17 CFR 240.15l-1, both in the references.',
    } },
    { p: 'A <g>fiduciary duty</g> is a legal duty to act for another person’s benefit. The SEC says that an adviser’s cannot be waived, though an agreement can shape its scope, and that consent does not count if the adviser knows the client does not understand the conflict. Reg BI has four parts, and a firm must meet all of them: <b>disclosure</b>, <b>care</b>, <b>conflict of interest</b> and <b>compliance</b>. The care obligation asks for a reasonable basis to believe three things: that the product could suit at least some customers, that it is in <i>this</i> customer’s best interest, and that a series of trades is not excessive taken together. The customer’s profile includes time horizon, need for cash and tolerance for risk.' },
    { p: `Neither standard means “always sell the cheapest”. Cost must be weighed, and a dearer product needs a reason. <g>Suitability</g>, the older idea that an investment should fit the client’s circumstances, survives inside both standards. It is a floor: several products may be suitable while only some are in the client’s best interest.` },
    { h: 'A professional code: the CFA Institute Code and Standards' },
    { p: 'Many professions add a code of their own. The best known in investment is the CFA Institute Code of Ethics and Standards of Professional Conduct; the version described here took effect on 1 January 2024 and is explained in the twelfth edition of its handbook. It binds the institute’s members and exam candidates. It is not law, and a person who is neither does not breach it, though an employer may adopt it as its own policy. The wording below is ours, and this site is not affiliated with CFA Institute.' },
    { p: 'The Code makes six commitments: act with integrity, competence, diligence and respect; put clients and the profession’s integrity before yourself; use care and independent judgement; behave ethically and encourage others to; support sound markets for the good of society; and keep your own skills up while helping others with theirs. Seven Standards turn these into duties.' },
    { table: {
      caption: 'The seven Standards, in our words',
      head: ['Standard', 'What it asks, with examples'],
      align: ['l', 'l'],
      rows: [
        ['I. Professionalism', 'Where law and Code differ, follow the stricter, and take no part in violations; stay independent; do not mislead; be competent'],
        ['II. Integrity of capital markets', 'Do not act on material nonpublic information or cause others to; do not manipulate prices'],
        ['III. Duties to clients', 'Loyalty and care; fair dealing among clients; suitability; honest performance figures; confidentiality'],
        ['IV. Duties to employers', 'Loyalty; written consent from everyone involved before accepting outside pay that could create a conflict; supervise properly'],
        ['V. Analysis and recommendations', 'Have a reasonable, researched basis; tell clients about costs and risks; keep records'],
        ['VI. Conflicts of interest', 'Avoid or disclose conflicts; clients’ and employer’s trades come before your own; disclose referral fees'],
        ['VII. Responsibilities as a member or candidate', 'Protect the exams; describe the designation accurately'],
      ],
    } },
    { h: 'Handling a conflict: avoid, disclose, manage' },
    { p: '<b>Avoiding</b> it is cleanest: refuse the gift, drop the sales contest. <b>Disclosing</b> it lets the client allow for it, but only if the disclosure is specific and understood: “we may receive payments” is a poor way to say “we are paid 5.75% if you say yes”. <b>Managing</b> it means changing the structure: paying the same for every product, having someone else approve the trade, or building an <g>information barrier</g>, the controls that stop confidential information in one part of a firm from reaching another. Disclosure alone does not repair advice that is wrong for the client. FINRA, the brokers’ self-regulator, made a similar point in its <a href="https://www.finra.org/rules-guidance/guidance/reports/2026-finra-annual-regulatory-oversight-report/reg-bi-form-crs">2026 oversight report</a>: disclosure alone cannot satisfy Reg BI.' },
    { h: 'Inside information' },
    { p: '<g>Material nonpublic information</g> has two tests. It is <b>material</b> if a reasonable investor would want it before deciding, or if it would probably move the price. It is <b>nonpublic</b> until it has reached the market generally: telling forty analysts in a closed meeting does not make it public. The more specific and reliable it is, the more likely it is to be material.' },
    { p: 'Under US law as it stood in December 2026, having such information is not enough for <g>insider trading</g>. In general, a person must trade while <i>aware</i> of it and <i>in breach of a duty</i> of trust or confidence, owed to the company’s shareholders or to the source of the information. The first is called the classical theory, the second <i>misappropriation</i>, which the Supreme Court upheld in <a href="https://www.law.cornell.edu/supct/html/96-842.ZS.html"><i>United States</i> v. <i>O’Hagan</i></a> (1997). Together they reach well beyond company staff: a lawyer, a consultant or a spouse who misuses a confidence can be caught. Someone who is tipped is liable, after the Supreme Court’s decision in <i>Dirks</i> v. <i>SEC</i> (1983), only if the insider broke a duty by telling in return for a personal benefit, and the person tipped knew or should have known. A gift of information to a relative or friend who trades counts as a benefit, as the Court confirmed in <a href="https://www.law.cornell.edu/supremecourt/text/15-628"><i>Salman</i> v. <i>United States</i></a> (2016). Tender offers, public bids to buy a company’s shares from their holders, have <a href="https://www.law.cornell.edu/cfr/text/17/240.14e-3">a stricter rule</a> that needs no breach of duty.' },
    { p: 'There is a defence for trades set up in advance. If a written plan fixed the trades before the person knew the information, was made and followed in good faith, and any required waiting period has passed, it covers trades made under it, even after the person has learned something new.' },
    { callout: 'warn', title: 'The code is stricter than the law here', html: 'CFA Standard II(A) says members and candidates must not act on material nonpublic information, or cause others to act. Its wording has no test of duty or benefit. A member who cannot tell whether the source broke a duty still may not trade. The course of action the Standard’s guidance describes is: do not trade or change a recommendation, tell only the supervisor or compliance staff, and encourage the company to publish.' },
    { p: 'Analysts are still allowed to be good at their jobs. Under the <b>mosaic</b> approach, an analyst may combine public facts with small nonpublic facts that are not material, and reach a conclusion that would be material if the company announced it. Keep notes that show how the conclusion was built.' },
    { h: 'Trading against the client' },
    { list: [
      '<b><g>Front-running</g></b>: trading ahead of a client’s order that you know will move the price. <a href="https://www.finra.org/rules-guidance/rulebooks/finra-rules/5270">FINRA Rule 5270</a> bars brokers and their staff from trading on nonpublic knowledge of an imminent block, generally 10,000 shares or more, with some exceptions. For CFA Institute members, Standard VI(B) also puts clients’ trades first.',
      '<b><g>Churning</g></b>: trading a client’s account heavily to earn commissions. The third part of Reg BI’s care obligation covers it: each trade may look reasonable while the series is excessive. The rule sets no number. Two figures help: <i>turnover</i>, purchases divided by the average account value, and the <i>break-even return</i>, yearly costs divided by the average value.',
      '<b>Poor execution</b>: <g>best execution</g> is a broker’s duty to use reasonable diligence to find the best market for a customer’s order. It is a duty of effort, not a promise of the best price every time.',
      '<b>Misrepresentation</b>: a false or misleading statement, including a true one with the important half left out. “Up 40%” without “before a 5.75% charge” misleads.',
    ] },
    { h: 'A routine for deciding' },
    { p: 'Under pressure people decide first and find reasons later. A fixed order helps to prevent that.' },
    { ol: [
      '<b>Facts.</b> What do I know, what am I assuming, and what must I ask?',
      '<b>Duty.</b> In what capacity am I acting, and which law, code or promise applies?',
      '<b>People.</b> Who is affected, including those who are not in the room?',
      '<b>Options.</b> List at least three. “Wait”, “ask” and “decline” are options.',
      '<b>Act or refer.</b> Choose. If the question is whether a law was broken, take it to compliance or a lawyer; it is not yours to settle.',
      '<b>Record.</b> Write down what you knew, what you did and why, on the day.',
    ] },
    { p: 'A quick test before acting: would I be content for the client to read my notes?' },
    { h: 'Speaking up' },
    { p: 'Start inside: a supervisor, then compliance. A CFA Institute member who cannot stop a violation must step away from it, by taking their name off a report or asking for other work. The Standards do not themselves require a report to the authorities unless the law does. The law may also protect those who go outside. In the United States the SEC can act against employers who retaliate, and it pays awards of 10% to 30% of the money collected in cases with sanctions above $1 million; it <a href="https://www.sec.gov/files/fy25-annual-whistleblower-report.pdf">reported</a> paying more than $60 million to 48 people in its 2025 financial year. Take legal advice first: the protections have conditions.' },
    { h: 'Good people, bad systems' },
    { p: 'Scandals are often told as stories of bad individuals. Look also at what people were paid for and who was checking.' },
    { list: [
      '<b>Targets.</b> In September 2016 US authorities fined Wells Fargo $185 million over accounts opened to meet sales goals. The bank’s own analysis found over two million accounts that <i>may</i> have been unauthorised. In a <a href="https://fdicoig.gov/news/investigations-press-releases/wells-fargo-agrees-pay-3-billion-resolve-criminal-and-civil">settlement of February 2020</a> it agreed to pay $3 billion. The settlement says that senior leaders of the division concerned had played the problem down to the bank’s management and board, as the fault of individuals and not of the sales model.',
      '<b>Self-reported numbers.</b> LIBOR was an interest-rate benchmark built from banks’ own estimates. In June 2012 Barclays <a href="https://www.cftc.gov/PressRoom/PressReleases/6289-12">settled findings</a> of attempted manipulation and false reporting, partly to help its own trading positions. We rely on the findings about the firm: in July 2025 the UK Supreme Court <a href="https://supremecourt.uk/cases/press-summary/uksc-2024-0088">quashed two traders’ convictions</a>, one concerning LIBOR and one a similar euro rate, because their juries had been misdirected.',
      '<b>Checks nobody made.</b> The SEC received six substantive complaints about Bernard Madoff’s operations between 1992 and 2008, and opened examinations and investigations. Its <a href="https://www.sec.gov/files/oig-509-exec-summary.pdf">inspector general found</a> that staff never verified the trades with an independent third party. The review found no evidence of improper interference by senior officials. The lesson is to check with someone who does not depend on the person being checked.',
    ] },
  ],

  formulas: [
    { id: 'es-load', name: 'Value of a fund after a sales charge and yearly fees',
      tex: String.raw`V = A\,(1 - L)\,\big[(1 + r)(1 - f)\big]^{n}`,
      where: [[String.raw`V`, 'Value after n years', '$'], [String.raw`A`, 'Amount paid in', '$'], [String.raw`L`, 'Sales charge (load) taken on the first day', ''], [String.raw`r`, 'Return before fees, per year', ''], [String.raw`f`, 'Yearly fee, as a share of the fund', ''], [String.raw`n`, 'Years', '']],
      assumptions: 'The same return and fee every year; the fee is taken at the end of each year.' },
    { id: 'es-recover', name: 'Rise needed to recover a sales charge',
      tex: String.raw`\text{Rise needed} = \frac{1}{1 - L} - 1`,
      where: [[String.raw`L`, 'Sales charge', '']],
      note: 'Always a little more than the charge itself, because the rise is earned on a smaller amount.' },
    { id: 'es-turnover', name: 'Turnover and break-even return of a traded account',
      tex: String.raw`\text{Turnover} = \frac{\text{Purchases in the year}}{\text{Average value}}, \qquad \text{Break-even return} = \frac{\text{Trading costs in the year}}{\text{Average value}}`,
      where: [[String.raw`\text{Average value}`, 'Average value of the account over the year', '$'], [String.raw`\text{Trading costs}`, 'Commissions and other trading charges', '$']],
      note: 'Warning signs, not verdicts: whether trading was excessive also depends on the customer’s aims and on who chose the trades.' },
  ],

  examples: [
    { level: 'simple', title: 'Six situations, six grounds', fictional: true,
      setup: 'For each situation, name the duty and the fact that triggers it. Everyone is fictional, all of it happens in the United States, and the rules are those in force in December 2026.',
      table: {
        head: ['', 'Situation'],
        align: ['l', 'l'],
        rows: [
          ['A', 'A broker-dealer’s representative recommends a fund to a retail customer and mentions its sales charge only when the customer asks, a week after the purchase.'],
          ['B', 'An investment adviser gets a client’s signature on a conflict disclosure, knowing that the client has not understood it.'],
          ['C', 'A CFA Institute member buys shares for a personal account an hour before sending clients a recommendation to buy them.'],
          ['D', 'A company’s lawyer, told in confidence of an unannounced loss, sells the company’s shares. There was no plan to sell beforehand.'],
          ['E', 'An analyst combines a company’s published accounts with public shipping records, concludes that sales are falling, and advises clients to sell.'],
          ['F', 'A representative who is not a CFA Institute member turns down a lawful, fully disclosed bonus because accepting it “would feel wrong”.'],
        ],
      },
      steps: [
        'A: Reg BI’s disclosure obligation. Material fees must be disclosed in writing before or at the time of the recommendation. Trigger: a week late, and only on request.',
        'B: the adviser’s fiduciary duty of loyalty. Consent must be informed. Trigger: the adviser knows that the client has not understood.',
        'C: CFA Standard VI(B), priority of transactions. Trigger: a member trades personally before clients have had a chance to act.',
        'D: US insider-trading law. Triggers: material, nonpublic, a duty of confidence, awareness when selling, and no earlier plan. The matter should be referred; a court decides liability.',
        'E: no breach. Every input is public, so the conclusion is the analyst’s own work. A CFA Institute member should also keep notes, to show a reasonable basis.',
        'F: conscience. No law or code named here required it. That does not make it less serious, but it cannot be demanded of others as a rule.',
      ],
      answer: 'A: Reg BI, disclosure. B: fiduciary duty, loyalty. C: Standard VI(B). D: insider-trading law, to be referred. E: no breach. F: conscience.',
      interpretation: 'Change one fact and the ground can change. If the person in C were not a member or candidate, Standard VI(B) would not apply, and you would look to securities law and the firm’s own rules.' },
    { level: 'challenging', title: 'What three kinds of conduct cost', fictional: true,
      setup: `(a) ${P.beaumont.name}, a retired retail customer of ${ORGS.broker}, puts $${f0(BE.amount)} into a fund with a ${pc(BE.sold.load, 2)}% sales charge and a yearly fee of ${pc(BE.sold.fee, 2)}%. An index fund has no charge and a fee of ${pc(BE.index.fee, 2)}%. Assume both earn ${pc(BE.gross)}% a year before fees for ${BE.years} years. (b) In another customer’s account, where the representative recommended every trade, purchases in a year were $${f0(CH.purchases)}, the average value was $${f0(CH.average)} and trading costs were $${f0(CH.costs)}. (c) A trader at a broker-dealer, holding a customer’s order to buy ${f0(FR.client)} shares, first buys ${f0(FR.own)} for a personal account and sells them $${f2(FR.ownGain)} higher. The customer pays $${f2(FR.clientCost)} a share more as a result.`,
      steps: [
        `(a) The charge is ${pc(BE.sold.load, 2)}% × ${f0(BE.amount)} = $${f0(X.beaumont.charge)}, so $${f0(kept)} is invested.`,
        `After ${BE.years} years: ${f0(kept)} × (${f2(1 + BE.gross)} × ${(1 - BE.sold.fee).toFixed(4)})^${BE.years} = $${f0(X.beaumont.sold)}. The index fund: ${f0(BE.amount)} × (${f2(1 + BE.gross)} × ${(1 - BE.index.fee).toFixed(4)})^${BE.years} = $${f0(X.beaumont.index)}. The difference is $${f0(X.beaumont.difference)}.`,
        `(b) Turnover is ${f0(CH.purchases)} ÷ ${f0(CH.average)} = ${X.churning.turnover}: on average the whole account was replaced ${X.churning.turnover} times. The break-even return is ${f0(CH.costs)} ÷ ${f0(CH.average)} = ${pc(X.churning.breakEven)}%.`,
        `(c) The trader gains ${f0(FR.own)} × ${f2(FR.ownGain)} = $${f0(X.frontRun.gain)}. The customer loses ${f0(FR.client)} × ${f2(FR.clientCost)} = $${f0(X.frontRun.clientLoses)}.`,
      ],
      answer: `(a) $${f0(X.beaumont.difference)} over ${BE.years} years. (b) The account had to earn ${pc(X.churning.breakEven)}% a year just to cover its costs. (c) The customer lost $${f0(X.frontRun.clientLoses)} so that the trader could make $${f0(X.frontRun.gain)}.`,
      interpretation: 'The numbers do not settle the duty by themselves. In (a) the dearer fund needs a reason tied to the customer; if there is none, the care obligation is in doubt. In (b) turnover and costs point to a series that needs explaining. In (c) the ground is plain: FINRA Rule 5270, because the trader used nonpublic knowledge of a customer’s imminent block order.' },
    { level: 'applied', title: 'The recommendation to Ana', fictional: true,
      setup: `On 3 June 2031 ${P.castellan.name}, an associated person of ${ORGS.broker}, ${REC.firmType}, recommends that Ana, a retail customer with a brokerage account, move $${f2(X.anaSaved)} into a share fund with a ${pc(REC.product.load, 2)}% sales charge paid to ${ORGS.broker}. Ana has said that the money is for a deposit on a flat, is needed in April 2032 and could not be replaced. ${P.castellan.name} is not a CFA Institute member. Judge the recommendation under Reg BI as in force in 2026. For the arithmetic, take a bad year for shares to be a fall of ${pc(REC.badYear)}%.`,
      steps: [
        'Capacity: an associated person of a broker-dealer, recommending a security to a retail customer. Reg BI applies. The CFA Standards do not, because Castellan is not a member or candidate.',
        `Cost on day one: ${pc(REC.product.load, 2)}% × ${f2(X.anaSaved)} = $${f2(X.load)}. The $${f2(invested)} left must rise ${pc(recover, 1)}% in ten months just to get back to the start.`,
        `Risk: a fall of ${pc(REC.badYear)}% alone would leave $${f0(X.afterBadYear)}. With the charge as well, ${f2(invested)} × ${f2(1 - REC.badYear)} = $${f0(worst)}, which is $${f0(lost)} less than Ana had. At $${f2(saves)} a month, that is almost ${Math.ceil(monthsLost)} months of saving.`,
        'Care obligation: is there a reasonable basis to believe this is in Ana’s best interest, given the profile? The time horizon is ten months, the need for the cash is certain, and Ana cannot bear a loss. A share fund with a charge on entry conflicts with all three.',
        `Conflict: the charge goes to ${ORGS.broker}. Written disclosure is required, but it would not cure the failure of care.`,
      ],
      answer: 'The recommendation fails Reg BI’s care obligation, on the time horizon and need that Ana stated. It would also fail an investment adviser’s fiduciary duty, had the relationship been an advisory one.',
      interpretation: 'Suppose the fund had risen 20% by April. The finding would be the same, because it rests on what Castellan knew on 3 June. For someone saving over 30 years, a share fund might be reasonable; this charge would still need a reason.' },
  ],

  demo: [
    { widget: 'es-fees', intro: `Start with the fund sold to ${P.beaumont.name}. Set the sales charge to zero and see how much of the gap remains; that part is the yearly fee. Then stretch the years.` },
  ],

  mistakes: [
    { title: 'If it is legal, it is ethical', html: 'Law sets a minimum, and it lags behind new products. A code may ask for more, and conscience more again. The reverse error is as common: calling something “illegal” because you dislike it.' },
    { title: 'Disclosure cures everything', html: 'Disclosure tells the client about a conflict. It does not make unsuitable advice suitable. Ana could sign ten pages about the sales charge and still need the money in ten months.' },
    { title: 'No loss, no breach', html: 'A duty concerns the decision. A front-runner whose client happens to profit has still used the client’s order, and lucky advice has still been given without a reasonable basis.' },
    { title: 'Only insiders can break insider-trading law', html: 'The duty can be owed to the source of the information, so a consultant, a relative or a lawyer can be caught. The opposite myth is wrong too: not every trade on nonpublic information is illegal under US law.' },
    { title: '“Brokers only owe suitability”', html: 'That is out of date for US retail customers. Since 30 June 2020, recommendations to them have had to meet Regulation Best Interest. Nor did that rule turn brokers into fiduciaries.' },
  ],

  application: [
    { p: `<b>A remark on the telephone.</b> On 29 April 2031 ${P.alcott.name}, ${P.alcott.capacity}, is asking a sales director at a packaging supplier about cardboard prices. The director mentions that ${RM.said}. Nothing has been announced. The director learned it in confidence, and says so. The contract is worth about $3.00 a share to Harbourline. Neither Alcott nor the funds Alcott advises hold Harbourline shares or have a trading plan.` },
    { p: 'Run the routine. <b>Facts:</b> the news is specific, comes from someone in a position to know, and is worth about $3.00 a share, so it is material; it is unannounced, so it is nonpublic. <b>Duty:</b> Alcott is a CFA Institute member, so Standard II(A) applies and settles what to do about trading: nothing. US law asks a further question, whether the director broke a duty for a personal benefit, and Alcott cannot answer it. That is a reason to refer the matter, not a reason to trade. <b>People:</b> the clients, the sellers who do not know, the director, and Alcott’s employer. <b>Options:</b> trade, tell a colleague, keep quiet, or tell compliance.' },
    { p: '<b>Act or refer:</b> Alcott tells compliance and nobody else, makes no trade or recommendation in either company, and lets compliance decide whether to restrict trading or ask Harbourline to publish. <b>Record:</b> a dated note of the words used, the source and the time. Alcott may still use the cardboard prices if compliance agrees that they are not material. The work on Harbourline can start again once the contract is public.' },
    { p: `<b>For clients.</b> You can use the same ideas from the other side of the desk. Ask four questions: In what capacity are you acting? How are you paid if I say yes, and if I say no? What does this cost me on the first day and each year? What would make this a bad choice for someone in my position? A good professional will answer all four, in writing if you ask.` },
  ],

  summary: [
    'Clients often cannot judge advice, even afterwards. That is why finance relies on duties as well as on disclosure.',
    'Law, professional code and conscience are different grounds with different reach. Name the one you are using.',
    'In the United States, investment advisers owe a fiduciary duty; broker-dealers recommending to retail customers must meet Regulation Best Interest. Establish the capacity first.',
    'Judge a recommendation on the facts known that day. Ana’s ten-month horizon settles the case, whatever the fund does.',
    'Disclosure is necessary for a conflict you cannot avoid, but it does not repair unsuitable advice.',
    'US insider-trading law generally needs a breach of duty; CFA Standard II(A) does not. If in doubt, do not trade, and refer.',
    'Decide in order: facts, duty, people, options, act or refer, record. Then look at the incentives that produced the problem.',
  ],

  glossary: [
    { term: 'Fiduciary duty', def: 'A legal duty to act for another person’s benefit, with care and loyalty, and not to put your own interest first. US investment advisers owe it to their clients.' },
    { term: 'Suitability', def: 'The fit between an investment and a client’s circumstances: aims, time horizon, need for cash, finances and tolerance for risk.' },
    { term: 'Conflict of interest', def: 'A situation in which someone who should act for another person has a reason, such as pay, to act otherwise.' },
    { term: 'Material nonpublic information', def: 'Information that a reasonable investor would want before deciding, or that would probably move the price, and that has not reached the market generally.' },
    { term: 'Insider trading', def: 'Unlawful trading while aware of material nonpublic information. US law generally also requires a breach of a duty of trust or confidence.' },
    { term: 'Front-running', def: 'Trading for your own benefit ahead of a client’s order that you know about and expect to move the price.' },
    { term: 'Churning', def: 'Excessive trading in a client’s account to generate commissions or fees.' },
    { term: 'Information barrier', def: 'Controls inside a firm that stop confidential information held by one part from reaching people elsewhere who could misuse it.' },
    { term: 'Best execution', def: 'A broker’s duty to use reasonable diligence to find the best market for a customer’s order, so that the price is as favourable as conditions allow.' },
  ],

  references: [
    { text: 'CFA Institute (2024). <i>Code of Ethics and Standards of Professional Conduct</i>, in effect from 1 January 2024, with guidance on each Standard.', url: 'https://www.cfainstitute.org/standards/professionals/code-ethics-standards', checked: '2026-12-22' },
    { text: 'US Code of Federal Regulations, 17 CFR 240.15l-1, “Regulation best interest”. Legal Information Institute, Cornell Law School.', url: 'https://www.law.cornell.edu/cfr/text/17/240.15l-1', checked: '2026-12-22' },
    { text: 'US Securities and Exchange Commission (12 July 2019). “Commission Interpretation Regarding Standard of Conduct for Investment Advisers”, release IA-5248. <i>Federal Register</i> 84.', url: 'https://www.govinfo.gov/content/pkg/FR-2019-07-12/html/2019-12208.htm', checked: '2026-12-22' },
    { text: 'US Code of Federal Regulations, 17 CFR 240.10b5-1, on trading “on the basis of” material nonpublic information. Legal Information Institute, Cornell Law School.', url: 'https://www.law.cornell.edu/cfr/text/17/240.10b5-1', checked: '2026-12-22' },
    { text: 'Supreme Court of the United States (1983). <i>Dirks</i> v. <i>Securities and Exchange Commission</i>, 463 U.S. 646.', url: 'https://www.law.cornell.edu/supremecourt/text/463/646', checked: '2026-12-22' },
    { text: 'Consumer Financial Protection Bureau (8 September 2016). Press release on the $100 million penalty for Wells Fargo.', url: 'https://www.consumerfinance.gov/about-us/newsroom/consumer-financial-protection-bureau-fines-wells-fargo-100-million-widespread-illegal-practice-secretly-opening-unauthorized-accounts/', checked: '2026-12-22' },
  ],

  checks: [
    // Ana: 50 monthly deposits at 3.6% a year, monthly compounding
    { what: 'Ana’s savings', value: saves * (1.003 ** 50 - 1) / 0.003, shown: 49_236.46, tol: 0.5 },
    { what: 'Sales charge', value: 49_236.46 * 0.0575, shown: 2_831.10 }, { what: 'Invested', value: 49_236.46 - 2_831.10, shown: 46_405.36, tol: 0.011 },
    { what: 'Bad year, no charge', value: 49_236.46 * 0.75, shown: 36_927, tol: 0.5 }, { what: 'Bad year and charge', value: 46_405.36 * 0.75, shown: 34_804, tol: 0.5 },
    { what: 'Lost', value: 49_236.46 - 34_804.02, shown: 14_432, tol: 0.5 }, { what: 'Months of saving', value: 14_432.44 / 914.19, shown: 15.8, tol: 0.05 },
    { what: 'Rise to recover the charge %', value: (1 / 0.9425 - 1) * 100, shown: 6.1, tol: 0.05 },
    // Beaumont
    { what: 'Beaumont charge', value: 40_000 * 0.0575, shown: 2_300 }, { what: 'Beaumont invested', value: 40_000 - 2_300, shown: 37_700 },
    { what: 'Fund sold', value: 37_700 * (1.06 * 0.9915) ** 10, shown: 61_991, tol: 0.5 }, { what: 'Index fund', value: 40_000 * (1.06 * 0.9996) ** 10, shown: 71_348, tol: 0.5 },
    { what: 'Difference', value: 40_000 * (1.06 * 0.9996) ** 10 - 37_700 * (1.06 * 0.9915) ** 10, shown: 9_357, tol: 0.5 },
    // churning and front-running
    { what: 'Turnover', value: 420_000 / 70_000, shown: 6 }, { what: 'Break-even %', value: 5_600 / 70_000 * 100, shown: 8 },
    { what: 'Trader gains', value: 5_000 * 0.18, shown: 900 }, { what: 'Customer loses', value: 80_000 * 0.06, shown: 4_800 },
    // Wells Fargo, September 2016
    { what: 'Fines, $ millions', value: 100 + 35 + 50, shown: 185 },
  ],
};
