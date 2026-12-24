// distress-and-restructuring.js — F10 · Distress and restructuring. Content only; exercises are in distress-and-restructuring.ex.js.
// Figures from case.js: KESTREL (FY2026–FY2028 figures, covenant, filing), KESTREL_CLAIMS, KESTREL_PLAN, EXCHANGE,
// KESTREL_MERTON and DERIVED.kestrel (Altman Z, the absolute-priority waterfall, the debt-for-equity plan, the exchange
// offer, equity as a call), and F09's case (BOND.kestrel, RECOVERY, DEFAULT_TABLE). Every printed number is restated in
// `checks`, most of them by an independent re-computation below.
import { KESTREL, KESTREL_CLAIMS, KESTREL_PLAN, EXCHANGE, DERIVED as D } from './case.js?v=51';
import { BOND, RECOVERY, DEFAULT_TABLE } from '../f09/case.js?v=51';
import * as DL from '../../../core/deals.js?v=51';

const f0 = (x) => x.toLocaleString('en-US', { maximumFractionDigits: 0 });
const f1 = (x) => x.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const f2 = (x) => x.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const f3 = (x) => x.toLocaleString('en-US', { minimumFractionDigits: 3, maximumFractionDigits: 3 });
const pc = (x, d = 1) => (x * 100).toFixed(d);

const K = D.kestrel, Kx = KESTREL;
const z28 = K.z[2], [z26, z27] = K.z;
const zone = (z) => (z.zone === 'grey' ? 'grey zone' : `${z.zone} zone`);
const byShort = (s) => KESTREL_CLAIMS.find((c) => c.short === s);
const R = K.recoveries, abl = byShort('ABL'), tl = byShort('Term loan'), notes = byShort('Senior notes'), trade = byShort('Trade'), sub = byShort('Subordinated');
const pool1 = K.apr.byRank[0];
const planRow = (c) => K.plan.rows.find((r) => r.class === c);
const pTL = planRow('Term loan'), pNotes = planRow('Senior notes'), pTrade = planRow('Trade');
const ex95 = K.exchange.atNinetyFive, ex80 = K.exchange.atEighty, P95 = ex95.debtCut / (notes.face * (1 - EXCHANGE.newFace / 100));   // the participation behind DERIVED's 95% case
const kPrice = BOND.kestrel.price;
const ltmLev = K.debt / Kx.ltmEbitdaMar2029;
const debtAfterOffer = ex95.debtAfter + (K.debt - notes.face);
// F03's Z″ for non-manufacturers (book equity, no sales term), for comparison
const bookEq = Kx.totalAssets[2] - Kx.totalLiabilities[2];
const zdd = 6.56 * Kx.workingCapital[2] / Kx.totalAssets[2] + 3.26 * Kx.retainedEarnings[2] / Kx.totalAssets[2] + 6.72 * Kx.ebit[2] / Kx.totalAssets[2] + 1.05 * bookEq / Kx.totalLiabilities[2];
// the insurer in the applied example: $10 million face of the notes
const hold = 10, holdShare = hold / notes.face;
// if the subordinated notes ranked with trade and turned their recovery over to senior debt (the notes and the term
// loan's deficiency), instead of ranking behind trade as the case assumes
const poolSubAlt = pool1.claims + sub.amount, rateSubAlt = pool1.paid / poolSubAlt, seniorDebt = (tl.amount - tl.collateral) + notes.amount;
const subNotesAlt = notes.amount * rateSubAlt * (seniorDebt + sub.amount) / seniorDebt, subTradeAlt = trade.amount * rateSubAlt;
// the distressed-debt investor: value at which the notes recover $25 per $100, and the notes' share of each extra dollar
const breakEvenValue = (0.25 * notes.face / notes.amount) * pool1.claims + abl.amount + tl.collateral;
const perTenM = (10 * notes.amount / pool1.claims) / (notes.face / 100);

// ---- independent re-computations (for `checks` only)
const zOf = (wc, re, ebit, mve, sales, ta, tl_) => 1.2 * wc / ta + 1.4 * re / ta + 3.3 * ebit / ta + 0.6 * mve / tl_ + 0.999 * sales / ta;
const zI = [zOf(230, 260, 128, 6.33 * 60, 2420, 1640, 1180), zOf(190, 255, 92, 4.17 * 60, 2300, 1600, 1200), zOf(120, 215, 38, 1.58 * 60, 2080, 1520, 1230)];
const accruedI = 400 * 0.085 * (4 * 30 + 2 + 30) / 360;             // 2 January to 4 June, 30/360: 152 days
const notesClaimI = 400 + accruedI;
const valueI = 95 * 5.5;
const leftI = valueI - 150 - 225;
const poolI = 25 + notesClaimI + 85, rateI = leftI / poolI;
const equityI = valueI - 150 - 175;

export default {
  slug: 'distress-and-restructuring',
  title: 'Distress and restructuring',
  blurb: 'When a company cannot pay its debts, who gets what? Follow Kestrel Retail, the B-rated issuer of F09’s 8.50% notes, from the first warning signs through a failed exchange offer to Chapter 11: rank its creditors’ claims, share out the reorganised company’s value by absolute priority, turn debt into equity, and work out what F09’s bondholders actually recover.',
  status: 'reviewed',
  objectives: [
    'Identify the warning signs of financial distress, including Altman’s Z-score, covenant breaches and ratings, and interpret them for a real borrower.',
    'Compare an out-of-court restructuring, a Chapter 11 reorganisation and a Chapter 7 liquidation, and explain what each does for the company and its creditors.',
    'Calculate each class’s claim and recovery under the absolute priority rule, including secured lenders’ deficiency claims.',
    'Construct a debt-for-equity plan of reorganisation and calculate who owns the reorganised company.',
    'Explain the holdout problem in an exchange offer and evaluate a bondholder’s choice to tender or hold out.',
  ],
  prerequisites: [
    { lesson: 'f09/credit-risk', why: 'Default probabilities, recovery by seniority and the expected loss on Kestrel’s 8.50% notes come from there.' },
    { lesson: 'f03/distress-scores', why: 'Altman’s Z-score, its zones and its limits were introduced there.' },
    { lesson: 'f09/bond-features-and-covenants', why: 'Seniority, security and maintenance covenants decide who is paid first and when a borrower is in default.' },
    { lesson: 'f05/capital-structure', why: 'The costs of financial distress and debt overhang explain why restructuring matters.' },
    { lesson: 'f10/young-cyclical-and-distressed', why: 'Kestrel’s equity was valued there as a call option on its assets; this lesson follows what that option turned into.' },
  ],
  case: 'lantern',
  concept: [
    { case: `In January 2029, F09 priced Kestrel Retail’s 8.50% senior unsecured notes due 2034 at $${f2(kPrice)} per $100. Kestrel, a discount department-store chain rated B, had $${f0(K.debt)} million of debt. Its sales were falling, from $${f0(Kx.sales[0])} million in 2026 to $${f0(Kx.sales[2])} million in 2028, and EBITDA with them, from $${f0(Kx.ebitda[0])} million to $${f0(Kx.ebitda[2])} million. At the ${Kx.covenant.breached} covenant test its EBITDA for the previous twelve months was $${f0(Kx.ltmEbitdaMar2029)} million; it breached its covenant, was cut to ${Kx.downgraded.to} the same month, and on ${Kx.filedText} filed for Chapter 11. This lesson follows what happens next, and answers the question F09’s bondholders are asking: what will we get back? (Kestrel, its lenders and its plan are fictional.)` },
    { h: 'Seeing distress coming' },
    { p: `<g>Financial distress</g> rarely arrives without warning. Three kinds of signal pointed at Kestrel well before it filed.` },
    { p: `<b>Scores.</b> F03’s <g>Altman Z-score</g> combines five ratios into one number, using the weights from Altman’s 1968 study of public manufacturers: Z = 1.2 × working capital ÷ total assets + 1.4 × retained earnings ÷ total assets + 3.3 × EBIT ÷ total assets + 0.6 × market value of equity ÷ total liabilities + 0.999 × sales ÷ total assets (textbooks often round the last weight to 1.0). Scores above 2.99 fall in the safe zone, below 1.81 in the distress zone, and between them in the <g>grey zone</g>. Kestrel’s score fell from ${f3(z26.z)} in 2026 to ${f3(z27.z)} in 2027, both in the grey zone, and to ${f3(z28.z)} in 2028, in the distress zone.` },
    { table: {
      caption: 'Kestrel Retail: warning signs, years to 31 December ($ millions; fictional)',
      head: ['', String(Kx.years[0]), String(Kx.years[1]), String(Kx.years[2])],
      rows: [
        ['Sales', ...Kx.sales.map(f0)],
        ['EBITDA', ...Kx.ebitda.map(f0)],
        ['EBIT', ...Kx.ebit.map(f0)],
        ['Share price at year end ($)', ...Kx.sharePrice.map(f2)],
        ['Market value of equity', ...Kx.mve.map(f1)],
        ['Altman Z', ...K.z.map((z) => f3(z.z))],
        ['Zone', ...K.z.map((z) => z.zone)],
      ],
      align: ['l', 'r', 'r', 'r'],
    } },
    { p: `Look at what holds the 2028 score up. Sales ÷ total assets contributes ${f3(z28.parts[4])} of the ${f3(z28.z)}: a retailer turns its assets over quickly, so the sales term flatters it, as F03 warned. Without it the other four terms add up to only ${f3(z28.z - z28.parts[4])}. F03’s Z″ for non-manufacturers, which drops the sales term and uses book equity, gives ${f2(zdd)}, still in its grey zone (1.10 to 2.60), because Kestrel’s books still showed $${f0(bookEq)} million of equity when the market valued it at $${f1(Kx.mve[2])} million. A score is a screen, not a verdict; the share price was saying more.` },
    { p: `<b>Covenants.</b> Kestrel’s loans carried a <g>maintenance covenant</g>: net debt no more than ${f1(Kx.covenant.max)} times EBITDA, tested ${Kx.covenant.tested}. With $${f0(K.debt)} million of debt, gross leverage was ${f2(K.leverage2028)} times 2028 EBITDA and ${f2(ltmLev)} times the $${f0(Kx.ltmEbitdaMar2029)} million earned in the year to March 2029. To pass on the March figure, Kestrel would have needed at least $${f0(K.debt - Kx.covenant.max * Kx.ltmEbitdaMar2029)} million of cash to bring net debt down to ${f1(Kx.covenant.max)} × $${f0(Kx.ltmEbitdaMar2029)} million = $${f0(Kx.covenant.max * Kx.ltmEbitdaMar2029)} million. It failed the test, and a breach is a default under the loan agreement (F09) that hands the lenders the next move.` },
    { p: `<b>Markets and ratings.</b> The shares fell ${pc(1 - Kx.sharePrice[2] / Kx.sharePrice[0], 0)}% in two years, to $${f2(Kx.sharePrice[2])}. The downgrade to ${Kx.downgraded.to} moved Kestrel into the rating class whose three-year cumulative default rate in F09’s table is ${pc(DEFAULT_TABLE.CCC[2], 2)}%, against ${pc(DEFAULT_TABLE.B[2], 2)}% for B.` },
  ],
  theory: [
    { h: 'Three ways out' },
    { p: 'A company that cannot pay its debts as they fall due has three broad routes. It can negotiate with its creditors outside court: waivers, new maturities, or an exchange of old debt for new. It can file under Chapter 11 of the US Bankruptcy Code and reorganise under the court’s protection. Or it can be liquidated under Chapter 7. Which route makes sense depends on whether the business is worth more alive than sold for parts, and on whether its creditors can agree.' },
    { p: `<b>An out-of-court restructuring</b> is cheaper and quicker, and keeps the company out of the headlines, but it needs creditors’ consent. That is the weak point for bonds. Under section 316(b) of the Trust Indenture Act, which governs the indentures of publicly registered US bonds, a holder’s right to be paid principal and interest when due cannot be impaired without that holder’s consent (with narrow exceptions); an indenture usually lets a majority of holders change much of the rest of its terms, but not that. A company cannot force a bondholder to accept less, so it makes an <g>exchange offer</g>: new securities worth less than the old ones, which each holder may accept or not.` },
    { p: `<b>Chapter 11</b> is the US court process for reorganising a business. According to the US Courts’ guide, filing a petition starts an <g>automatic stay</g> that stops most collection efforts, and the company normally carries on as the <g>debtor in possession</g>, running the business itself with a trustee’s duties to its creditors; trustees are appointed only rarely. The debtor has 120 days in which only it may file a <g>plan of reorganisation</g>, which the court can extend to no more than 18 months. Creditors vote by class: a class accepts the plan if creditors holding two-thirds of the amount and more than half of the number of claims voting in it accept.` },
    { p: 'To confirm a plan, the court must find, among other things, that every dissenting creditor in an impaired class gets at least what it would receive in a Chapter 7 liquidation (the “best interests” test), that the plan is not likely to be followed by liquidation or another reorganisation (feasibility), and that at least one impaired class, not counting insiders, has accepted. If a class rejects the plan, the court can still confirm it over that class’s objection, a <g>cramdown</g>, if the plan does not discriminate unfairly and is “fair and equitable” to that class.' },
    { p: `To keep operating, a debtor usually needs new money. Under section 364 of the Code, the court can authorise <g>DIP financing</g> (lending to the debtor in possession) and, if credit cannot be obtained otherwise, give the new lender priority over other administrative expenses, a lien on unencumbered assets, or even a lien equal or senior to existing liens, the last only if the existing lienholders are adequately protected. A <g>prepackaged plan</g> is negotiated with the main creditors, and voted on, before filing, which can make the case far shorter than the years an unplanned Chapter 11 can last.` },
    { p: '<b>Chapter 7</b> is liquidation. A trustee collects and sells the debtor’s assets and pays creditors in the order the Code sets, each class in full before the next; a corporation, unlike an individual, receives no discharge. It suits a business worth more in pieces than as a going concern.' },
    { callout: 'note', title: 'The law here is US law', html: 'Chapter 7 and Chapter 11 are the US Bankruptcy Code. Other countries have their own procedures (administration, schemes of arrangement, safeguard proceedings) with different rules on who controls the company and how creditors vote. The economics of this lesson (priority, recovery, holdouts) carry over; the procedures do not.' },
    { h: 'Who is owed what' },
    { p: `The first step is to fix each claim. A claim is measured as of the filing date (section 502(b) of the Code), and a claim “for unmatured interest” is disallowed: interest that accrued before the filing is part of the claim, interest for the period after it is not. The notes paid their annual coupon on 2 January; from then to ${Kx.filedText} is ${K.notesAccruedDays} days on the 30/360 basis, so the noteholders’ claim is $${f0(notes.face)} million of face plus ${pc(BOND.kestrel.couponRate, 2)}% × $${f0(notes.face)} million × ${K.notesAccruedDays}/360 = $${f2(notes.accrued)} million of interest: $${f2(notes.amount)} million.` },
    { p: `A secured claim is secured only up to the value of its collateral; any excess is an unsecured <g>deficiency claim</g>. Kestrel’s asset-based revolver (the ABL) is secured on inventory and receivables appraised at $${f0(abl.collateral)} million, more than the $${f0(abl.amount)} million it is owed, so it is fully secured. (An oversecured lender may also add post-filing interest and reasonable fees; the case leaves them out, as if the plan took effect at once.) The term loan is owed $${f0(tl.amount)} million against collateral worth $${f0(tl.collateral)} million: $${f0(tl.collateral)} million is secured and the other $${f0(tl.amount - tl.collateral)} million ranks with the unsecured claims.` },
    { table: {
      caption: `Kestrel Retail’s claims on ${Kx.filedText} ($ millions; fictional)`,
      head: ['Class', 'Claim', 'Collateral', 'Secured', 'Unsecured'],
      rows: KESTREL_CLAIMS.filter((c) => !c.equity).map((c, i) => [c.class, f1(c.amount), c.collateral ? f0(c.collateral) : '—', f1(K.apr.rows[i].secured), f1(c.amount - K.apr.rows[i].secured)]),
      foot: [['<b>Total</b>', `<b>${f1(K.claims)}</b>`, '', '', '']],
      note: `Unsecured claims of rank 1 (the term loan’s deficiency, the notes and trade) rank equally. The case assumes the subordinated notes rank behind all of them (see below). Shareholders come last.`,
      align: ['l', 'r', 'r', 'r', 'r'],
    } },
    { p: `Subordination is a contract, which the Code enforces as it would be enforced outside bankruptcy (section 510(a)). The subordinated notes’ indenture puts them behind “senior debt” as it defines the term, and that definition usually covers borrowed money but often not trade claims. This lesson’s case treats the subordinated notes as junior to trade creditors as well, which keeps the waterfall simple. If they ranked only behind senior debt, they would share pro rata with the rank-1 claims, trade included, and hand what they received to the senior debt (the notes and the term loan’s deficiency) until it was paid in full. At Kestrel the senior noteholders would then recover $${f2(subNotesAlt)} million instead of $${f2(R['Senior notes'].recovery)} million, and trade only $${f2(subTradeAlt)} million instead of $${f2(R.Trade.recovery)} million: the subordinated notes would still keep nothing.` },
    { h: 'Reorganisation value and absolute priority' },
    { p: `What is there to share is the value of the reorganised business, its <g>reorganisation value</g>. After closing 60 stores, Kestrel’s advisers expect EBITDA of $${f0(KESTREL_PLAN.ebitda)} million; at ${f1(KESTREL_PLAN.multiple)} times, a multiple for distressed discount retailers, the business is worth $${f1(K.reorgValue)} million, about half of the $${f1(K.claims)} million of claims.` },
    { p: `The <g>absolute priority rule</g> says how a crammed-down plan must share that value: for a dissenting class of unsecured creditors to be treated fairly, either it is paid in full or no junior class receives or keeps anything on account of its junior claims. Applied all the way down, it gives a waterfall. Secured claims are paid first, up to their collateral. What is left goes to the senior unsecured claims, pro rata, and only if they are paid in full does anything reach the subordinated notes, and then the shareholders.` },
    { table: {
      caption: `Absolute priority at a reorganisation value of $${f1(K.reorgValue)} million ($ millions; fictional)`,
      head: ['Class', 'Claim', 'Paid as secured', 'Paid as unsecured', 'Recovery', 'Recovery rate'],
      rows: KESTREL_CLAIMS.map((c, i) => { const r = K.apr.rows[i]; return c.equity ? [c.class, '—', '—', '—', f1(r.recovery), '—'] : [c.class, f1(r.claim), f1(r.securedPaid), f1(r.unsecuredPaid), f1(r.recovery), `${pc(r.rate)}%`]; }),
      foot: [['<b>Total</b>', `<b>${f1(K.claims)}</b>`, '', '', `<b>${f1(K.apr.distributed)}</b>`, '']],
      align: ['l', 'r', 'r', 'r', 'r', 'r'],
    } },
    { p: `After the ABL’s $${f0(abl.amount)} million and the term loan’s $${f0(tl.collateral)} million of secured claim, $${f1(K.reorgValue - abl.amount - tl.collateral)} million is left for $${f2(pool1.claims)} million of rank-1 claims: ${pc(pool1.rate, 2)} cents on the dollar. The subordinated notes and the shareholders get nothing. The term loan recovers ${pc(R['Term loan'].rate)}% in all, because its deficiency claim shares in the unsecured pool.` },
    { p: 'Because the rule is imposed only when a class rejects the plan and it is crammed down, classes can agree a plan that departs from strict priority: senior creditors may give junior ones something to win their votes and avoid the cost and delay of a fight over value. The reorganisation value itself is the biggest source of argument, because a lower value gives seniors a bigger share of the company.' },
    { h: 'Debt for equity' },
    { p: `Kestrel cannot pay $${f1(K.apr.distributed)} million in cash, so the plan pays mostly in new securities. New lenders provide a $${f0(KESTREL_PLAN.exitAbl)} million exit ABL that repays the old one in cash. The term loan lenders take a new $${f0(KESTREL_PLAN.newTermLoan)} million term loan for most of their recovery. Everything else is paid in the new equity: the business is worth $${f1(K.reorgValue)} million, so the equity is worth $${f1(K.reorgValue)} − $${f0(KESTREL_PLAN.exitAbl)} − $${f0(KESTREL_PLAN.newTermLoan)} = $${f1(K.plan.equity)} million, shared out in proportion to each class’s remaining recovery as ${f0(KESTREL_PLAN.newShares)} million new shares. The old shares are cancelled.` },
    { table: {
      caption: 'Kestrel Retail’s plan of reorganisation ($ millions; fictional)',
      head: ['Class', 'Recovery', 'Cash', 'New debt', 'New equity', 'Share of equity', 'New shares (m)'],
      rows: K.plan.rows.map((r) => [r.class, f1(r.recovery), f1(r.cash), f1(r.newDebt), f1(r.equityValue), `${pc(r.share)}%`, f2(r.shares)]),
      foot: [['<b>Total</b>', `<b>${f1(K.apr.distributed)}</b>`, `<b>${f1(K.plan.cash)}</b>`, `<b>${f1(K.plan.newDebt)}</b>`, `<b>${f1(K.plan.equity)}</b>`, '<b>100.0%</b>', `<b>${f2(KESTREL_PLAN.newShares)}</b>`]],
      note: `Each new share is worth $${f1(K.plan.equity)} million ÷ ${f0(KESTREL_PLAN.newShares)} million = $${f3(K.plan.pricePerShare)}.`,
      align: ['l', 'r', 'r', 'r', 'r', 'r', 'r'],
    } },
    { p: `The plan cuts debt from $${f0(K.debt)} million to $${f0(KESTREL_PLAN.exitAbl + KESTREL_PLAN.newTermLoan)} million, ${f2(K.exitLeverage)} times the expected EBITDA, against ${f2(K.leverage2028)} times before. That matters for feasibility: a plan that left Kestrel unable to pay its new debt would fail the court’s test. The noteholders, who lent to a retailer, now own ${pc(pNotes.share)}% of one.` },
    { h: 'The exchange offer and the holdout problem' },
    { p: `Before filing, Kestrel tried to avoid court. It offered each noteholder $${f0(EXCHANGE.newFace)} face of new second-lien notes, worth about $${f0(EXCHANGE.tenderValue)}, for each $100 of old notes, on condition that at least ${pc(EXCHANGE.minParticipation, 0)}% of the notes were tendered. Look at the choice from one holder’s seat, taking the case’s assumption that if the offer succeeds Kestrel can pay the old notes left outstanding in full:` },
    { table: {
      caption: 'One noteholder’s payoff per $100 of old notes (fictional)',
      head: ['', 'The offer succeeds', 'The offer fails (Chapter 11)'],
      rows: [['Tender', `$${f2(ex95.tenderPayoff)}`, `$${f2(ex80.tenderPayoff)}`], ['Hold out', `$${f2(ex95.holdoutPayoff)}`, `$${f2(ex80.holdoutPayoff)}`]],
      note: 'If the offer succeeds, a holdout keeps an old note with its full claim, which the case assumes a less indebted Kestrel can pay. If it fails, every note gets what the plan of reorganisation gives it.',
      align: ['l', 'r', 'r'],
    } },
    { p: `Whatever the others do, each holder does at least as well by holding out: $${f0(ex95.holdoutPayoff)} instead of $${f0(ex95.tenderPayoff)} if the offer succeeds, the same $${f2(ex80.tenderPayoff)} if it fails. But if enough holders reason that way, the offer fails and they all get $${f2(ex80.tenderPayoff)}. At ${pc(P95, 0)}% participation the noteholders as a group would have received $${f0(ex95.valueToBondholders)} million; in Chapter 11 they receive $${f1(ex80.valueToBondholders)} million. This is the <g>holdout problem</g>: a collective-action problem, like a prisoner’s dilemma, in which each creditor’s best choice makes the group worse off. Kestrel filed, so its offer did not reach ${pc(EXCHANGE.minParticipation, 0)}%.` },
    { p: `Chapter 11 is partly an answer to it: a class vote by two-thirds in amount and more than half in number binds the dissenters, and a prepackaged plan lets a company use that vote while negotiating out of court. Even success would not have saved Kestrel. At ${pc(P95, 0)}% participation the offer cuts the notes from $${f0(notes.face)} million to $${f0(ex95.debtAfter)} million, a cut of $${f0(ex95.debtCut)} million, leaving total debt of $${f0(debtAfterOffer)} million, still ${f2(debtAfterOffer / Kx.ltmEbitdaMar2029)} times LTM EBITDA, with the new second-lien notes ranking ahead of the holdouts. The holdouts’ hope of being paid in full would be only a hope; but as long as an old note is worth more to its holder than the $${f0(EXCHANGE.tenderValue)} on offer, the incentive to hold out remains. Companies can blunt it with exit consents, in which tendering holders also vote to strip the old notes’ covenants, but section 316(b) leaves the holdouts’ right to payment intact. An exchange offer can buy time for a company with a temporary problem; it does not fix one whose business has shrunk.` },
    { h: 'What F09’s bondholders get' },
    { p: `The notes’ claim of $${f2(notes.amount)} million recovers $${f2(R['Senior notes'].recovery)} million in new shares: ${pc(R['Senior notes'].rate, 2)}% of the claim, or $${f2(K.notesPer100)} per $100 of face, since the claim includes accrued interest. F09 assumed a <g>recovery rate</g> of ${pc(RECOVERY.seniorUnsecured.rate, 0)}% for senior unsecured bonds, an average across many defaults; Kestrel’s noteholders did worse, because secured lenders took most of the value. An investor who bought at $${f2(kPrice)} in January has lost $${f2(kPrice - K.notesPer100)} per $100, about ${pc(1 - K.notesPer100 / kPrice, 0)}%, in five months, and now holds shares in a retailer instead of a bond.` },
    { table: {
      caption: 'Recovery at Kestrel against F09’s average recovery by seniority (fictional)',
      head: ['Kestrel class', 'F09 average for its kind', 'Kestrel'],
      rows: [
        [`ABL (${RECOVERY.securedLoan.name.toLowerCase()})`, `${pc(RECOVERY.securedLoan.rate, 0)}%`, `${pc(R.ABL.rate, 0)}%`],
        [`Term loan (${RECOVERY.securedLoan.name.toLowerCase()})`, `${pc(RECOVERY.securedLoan.rate, 0)}%`, `${pc(R['Term loan'].rate)}%`],
        [`Senior notes (${RECOVERY.seniorUnsecured.name.toLowerCase()})`, `${pc(RECOVERY.seniorUnsecured.rate, 0)}%`, `${pc(R['Senior notes'].rate)}%`],
        [`Subordinated notes (${RECOVERY.subordinated.name.toLowerCase()})`, `${pc(RECOVERY.subordinated.rate, 0)}%`, `${pc(R.Subordinated.rate, 0)}%`],
      ],
      align: ['l', 'r', 'r'],
    } },
    { p: `Recovery depends on two things an average cannot see: how much the business is worth, and how much of that value sits ahead of you. Kestrel’s secured debt took $${f0(abl.amount + tl.collateral)} million of the $${f1(K.reorgValue)} million before the unsecured creditors saw anything.` },
    { p: `The shareholders get nothing. At the end of 2028 the market valued them at $${f1(Kx.mve[2])} million, and module 1 valued Kestrel’s equity as a call option on its assets at $${f1(K.merton.equity)} million: worth something only because there was a chance that the business would recover and be worth more than the debt. The chance did not come: the plan values the business far below the claims and cancels the old shares, so the option ends worthless years before its five-year horizon. That time value is also why shareholders of a distressed company prefer risky gambles to safe ones, and why they will not put in new money that mainly helps the lenders (F05’s <g>debt overhang</g>).` },
  ],
  formulas: [
    { id: 'dr-altman', name: 'Altman’s Z-score (public manufacturers)',
      tex: String.raw`Z = 1.2X_1 + 1.4X_2 + 3.3X_3 + 0.6X_4 + 0.999X_5`,
      where: [[String.raw`Z`, 'The Z-score', ''], [String.raw`X_1`, 'Working capital ÷ total assets', ''], [String.raw`X_2`, 'Retained earnings ÷ total assets', ''], [String.raw`X_3`, 'EBIT ÷ total assets', ''], [String.raw`X_4`, 'Market value of equity ÷ book value of total liabilities', ''], [String.raw`X_5`, 'Sales ÷ total assets', '']],
      assumptions: 'Above 2.99 safe; below 1.81 distress; between them the grey zone. Built for public manufacturers; F03 gives the versions for private firms and non-manufacturers.' },
    { id: 'dr-claim', name: 'A secured claim and its deficiency',
      tex: String.raw`S = \min(C,\ A), \qquad \text{deficiency} = C - S`,
      where: [[String.raw`C`, 'Allowed claim: principal plus interest accrued to the filing date', '$'], [String.raw`A`, 'Value of the collateral', '$'], [String.raw`S`, 'Secured part of the claim', '$']],
      assumptions: 'The deficiency is an unsecured claim and ranks with the other general unsecured claims.' },
    { id: 'dr-priority', name: 'Recovery rate in an unsecured class under absolute priority',
      tex: String.raw`r_k = \min\!\left(1,\ \frac{V - \sum S - \sum_{j=1}^{k-1} P_j}{\sum_{i \in k} C_i}\right)`,
      where: [[String.raw`r_k`, 'Recovery rate of each claim in unsecured rank k', ''], [String.raw`V`, 'Reorganisation (or liquidation) value to distribute', '$'], [String.raw`\sum S`, 'Secured claims paid out of their collateral', '$'], [String.raw`P_j`, 'Amount paid to each more senior unsecured rank j (ranks numbered from 1, the most senior)', '$'], [String.raw`C_i`, 'Unsecured claims in rank k (including deficiency claims)', '$']],
      assumptions: 'Claims of equal rank share pro rata; a rank receives nothing until every senior rank is paid in full; equity takes what is left after all claims.' },
    { id: 'dr-exchange', name: 'Value to bondholders of an exchange offer',
      tex: String.raw`\text{Value} = \frac{F}{100}\,\big[\,p\,v_T + (1-p)\,v_H\,\big] \text{ if } p \ge p_{\min}; \quad \frac{F}{100}\,R \text{ otherwise}`,
      where: [[String.raw`F`, 'Face value of the old bonds', '$'], [String.raw`p`, 'Share of the face tendered', ''], [String.raw`p_{\min}`, 'Minimum participation for the offer to complete', ''], [String.raw`v_T, v_H`, 'Value per $100 to a holder who tenders and to one who holds out', '$'], [String.raw`R`, 'Recovery per $100 in bankruptcy if the offer fails', '$']],
      note: 'Because v_H > v_T whenever the offer succeeds, each holder prefers to hold out: the holdout problem.' },
  ],
  examples: [
    { level: 'simple', title: 'Kestrel’s Z-score for 2028', fictional: true,
      setup: `At the end of 2028 Kestrel had working capital of $${f0(Kx.workingCapital[2])} million, retained earnings of $${f0(Kx.retainedEarnings[2])} million, EBIT of $${f0(Kx.ebit[2])} million, sales of $${f0(Kx.sales[2])} million, total assets of $${f0(Kx.totalAssets[2])} million and total liabilities of $${f0(Kx.totalLiabilities[2])} million. Its ${f0(Kx.shares)} million shares closed the year at $${f2(Kx.sharePrice[2])}. Calculate Altman’s Z and its zone.`,
      steps: [
        `Ratios: X₁ = ${f0(Kx.workingCapital[2])} ÷ ${f0(Kx.totalAssets[2])} = ${z28.x[0].toFixed(4)}; X₂ = ${f0(Kx.retainedEarnings[2])} ÷ ${f0(Kx.totalAssets[2])} = ${z28.x[1].toFixed(4)}; X₃ = ${f0(Kx.ebit[2])} ÷ ${f0(Kx.totalAssets[2])} = ${z28.x[2].toFixed(4)}.`,
        `Market value of equity: ${f0(Kx.shares)} × $${f2(Kx.sharePrice[2])} = $${f1(Kx.mve[2])} million, so X₄ = ${f1(Kx.mve[2])} ÷ ${f0(Kx.totalLiabilities[2])} = ${z28.x[3].toFixed(4)}; X₅ = ${f0(Kx.sales[2])} ÷ ${f0(Kx.totalAssets[2])} = ${z28.x[4].toFixed(4)}.`,
        `Weighted: 1.2 × ${z28.x[0].toFixed(4)} + 1.4 × ${z28.x[1].toFixed(4)} + 3.3 × ${z28.x[2].toFixed(4)} + 0.6 × ${z28.x[3].toFixed(4)} + 0.999 × ${z28.x[4].toFixed(4)} = ${z28.parts.map((p) => p.toFixed(4)).join(' + ')} = ${f3(z28.z)}.`,
      ],
      answer: `Z = ${f3(z28.z)}, below 1.81: the distress zone (down from ${f3(z27.z)} in 2027).`,
      interpretation: `The sales term supplies ${f3(z28.parts[4])} of the score. A retailer with fast-turning assets can look healthier on Z than it is; the collapse in market value (X₄) and in EBIT (X₃) is the real news.` },
    { level: 'challenging', title: 'The absolute-priority waterfall', fictional: true,
      setup: `Kestrel’s reorganisation value is ${f1(KESTREL_PLAN.multiple)} times expected EBITDA of $${f0(KESTREL_PLAN.ebitda)} million. Its claims: an ABL of $${f0(abl.amount)} million secured on collateral worth $${f0(abl.collateral)} million; a term loan of $${f0(tl.amount)} million secured on collateral worth $${f0(tl.collateral)} million; $${f0(notes.face)} million of ${pc(BOND.kestrel.couponRate, 2)}% senior unsecured notes with an annual coupon last paid on 2 January (filing on ${Kx.filedText}, 30/360); $${f0(trade.amount)} million of trade claims ranking with the notes; and $${f0(sub.amount)} million of subordinated notes. Share out the value by absolute priority.`,
      steps: [
        `Value: ${f1(KESTREL_PLAN.multiple)} × $${f0(KESTREL_PLAN.ebitda)} million = $${f1(K.reorgValue)} million.`,
        `Notes’ claim: $${f0(notes.face)} million + ${pc(BOND.kestrel.couponRate, 2)}% × $${f0(notes.face)} million × ${K.notesAccruedDays}/360 = $${f0(notes.face)} + $${f2(notes.accrued)} = $${f2(notes.amount)} million.`,
        `Secured claims: the ABL is paid its $${f0(abl.amount)} million in full (collateral $${f0(abl.collateral)} million); the term loan gets $${f0(tl.collateral)} million, its collateral’s value, and has a $${f0(tl.amount - tl.collateral)} million deficiency claim. Left: $${f1(K.reorgValue)} − $${f0(abl.amount)} − $${f0(tl.collateral)} = $${f1(pool1.paid)} million.`,
        `Rank-1 pool: $${f0(tl.amount - tl.collateral)} + $${f2(notes.amount)} + $${f0(trade.amount)} = $${f2(pool1.claims)} million of claims share $${f1(pool1.paid)} million, a rate of ${pc(pool1.rate, 2)}%. Notes: $${f2(R['Senior notes'].recovery)} million; trade: $${f2(R.Trade.recovery)} million; term loan deficiency: $${f2(R['Term loan'].unsecuredPaid)} million.`,
        `Nothing is left for the subordinated notes or the shareholders.`,
      ],
      answer: `ABL ${pc(R.ABL.rate, 0)}%, term loan ${pc(R['Term loan'].rate)}% ($${f2(R['Term loan'].recovery)} million), notes and trade ${pc(pool1.rate, 2)}%, subordinated notes and equity 0.`,
      interpretation: 'The same value shared differently would give different answers: if the term loan’s collateral were worth more, it would take more and the noteholders less. Collateral values are fought over as hard as the reorganisation value.' },
    { level: 'applied', title: 'An insurer’s $10 million of Kestrel notes', fictional: true,
      setup: `An insurer holds $${f0(hold)} million face of Kestrel’s notes, bought at $${f2(kPrice)} in January 2029. Before filing, Kestrel offers $${f0(EXCHANGE.newFace)} of new notes worth about $${f0(EXCHANGE.tenderValue)} per $100 if ${pc(EXCHANGE.minParticipation, 0)}% tender. Its credit committee asks: tender or hold out, and what do we get if Kestrel files?`,
      steps: [
        `If the offer succeeds: tendering gives $${f0(hold)} million × ${f0(EXCHANGE.tenderValue)}% = $${f1(hold * EXCHANGE.tenderValue / 100)} million of new notes; holding out keeps notes Kestrel can pay, worth $${f1(hold * ex95.holdoutPayoff / 100)} million.`,
        `If it fails: Chapter 11 gives $${f2(K.notesPer100)} per $100 of face, $${f2(hold * K.notesPer100 / 100)} million, whatever the insurer chose.`,
        `In the plan its claim is ${f0(hold)}/${f0(notes.face)} = ${pc(holdShare, 1)}% of the notes’ claim, so it receives ${pc(holdShare, 1)}% × ${f2(pNotes.shares)} million = ${f3(holdShare * pNotes.shares)} million new shares at $${f3(K.plan.pricePerShare)}: $${f2(holdShare * pNotes.shares * K.plan.pricePerShare)} million.`,
        `Its loss against cost: $${f2(hold * kPrice / 100)} million − $${f2(hold * K.notesPer100 / 100)} million = $${f2(hold * (kPrice - K.notesPer100) / 100)} million.`,
      ],
      answer: `Holding out is privately better if the offer goes through ($${f1(hold * ex95.holdoutPayoff / 100)} million against $${f1(hold * EXCHANGE.tenderValue / 100)} million), but if too many think so the insurer ends with $${f2(hold * K.notesPer100 / 100)} million in new shares.`,
      interpretation: 'Tendering is the right answer for the group, holding out for the individual. Large holders can negotiate together as a group, and a company can sweeten the offer for those who tender early or turn it into a prepackaged Chapter 11 plan, whose class vote binds the holdouts.' },
  ],
  demo: [
    { widget: 'dr-waterfall', intro: 'Change Kestrel’s expected EBITDA, the multiple and the term loan’s collateral value, and see who is paid. When does anything reach the subordinated notes, or the shareholders?' },
    { widget: 'dr-exchange', intro: 'Change how many noteholders tender, what the new notes are worth and the minimum participation. Compare what the noteholders get as a group with what they get in Chapter 11, and what one holdout gains.' },
  ],
  mistakes: [
    { title: 'Using face value as the claim', html: `A bond’s claim is its principal plus interest accrued to the filing date, not its face value, and interest after the filing date is not added (except for oversecured creditors). Kestrel’s notes claim $${f2(notes.amount)} million, not $${f0(notes.face)} million; recovery per $100 of face ($${f2(K.notesPer100)}) is therefore higher than the recovery rate on the claim (${pc(R['Senior notes'].rate, 2)}%).` },
    { title: 'Treating an undersecured loan as fully secured', html: `A loan is secured only up to its collateral’s value. Kestrel’s term loan has $${f0(tl.collateral)} million of secured claim and a $${f0(tl.amount - tl.collateral)} million deficiency that shares with the unsecured creditors. Paying the whole $${f0(tl.amount)} million first would take value from the noteholders.` },
    { title: 'Applying average recovery rates to one company', html: `F09’s ${pc(RECOVERY.seniorUnsecured.rate, 0)}% for senior unsecured bonds is an average. Kestrel’s notes recover ${pc(R['Senior notes'].rate)}% because most of the value went to secured lenders. Work out recovery from the value and the claims ahead of you when you can.` },
    { title: 'Reading Altman’s Z as a probability or a verdict', html: 'Z is a discriminant score from samples of manufacturers, not a probability of default, and its zones describe how those samples fell. For a retailer the sales term can flatter the score. Use it to ask questions, then look at covenants, cash and the market.' },
    { title: 'Thinking a successful exchange offer solves the problem', html: `Even at ${pc(P95, 0)}% participation, Kestrel’s offer would have left debt at ${f2(debtAfterOffer / Kx.ltmEbitdaMar2029)} times EBITDA, and the holdouts would be paid in full ahead of those who took a loss. An exchange buys time; it fixes a company only if the debt cut matches the fall in the business.` },
  ],
  application: [
    { p: `<b>The distressed-debt investor.</b> Funds that buy the bonds of troubled companies do this lesson’s arithmetic for a living. Their question is where the “fulcrum” sits: the class that is not paid in full but receives most of the new equity, and so ends up controlling the company. At Kestrel it is the notes (${pc(pNotes.share)}% of the new shares). An investor who buys them at, say, $25 per $100, below the plan’s $${f2(K.notesPer100)}, is betting that the business is worth at least about $${f0(breakEvenValue)} million: at that value the notes recover exactly $25, and each $10 million of value above it adds about $${f2(perTenM)} per $100.` },
    { p: `<b>The company’s board and advisers.</b> Directors of a distressed company must choose a route early, while there is still cash to run the business and value to negotiate over. They weigh the cost and delay of court against the holdout problem out of court, and often prepare a prepackaged plan so that a filing is short. They also need financing for the period of the case, so a DIP loan, with the priority the court can give it, has to be lined up before filing.` },
    { p: `<b>The credit analyst.</b> F09’s expected loss for Kestrel’s notes used a B-rated default probability and a ${pc(RECOVERY.seniorUnsecured.rate, 0)}% recovery. Looking at the capital structure would have flagged that $${f0(abl.amount + tl.amount)} million of secured debt sat ahead of the notes, so their recovery in a default was likely to be well below average. Structure belongs in a credit analysis alongside the probability of default.` },
    { case: `Kestrel’s plan is confirmed. The term loan lenders get a new $${f0(KESTREL_PLAN.newTermLoan)} million loan and ${pc(pTL.share)}% of the shares; the noteholders, F09’s investors among them, get ${pc(pNotes.share)}%; trade creditors ${pc(pTrade.share)}%. The subordinated noteholders and the old shareholders get nothing. Kestrel leaves court with ${f2(K.exitLeverage)} times leverage and 60 fewer stores. That completes the course’s deals module: a strategic buyer, a financial buyer and a borrower that borrowed too much.` },
  ],
  summary: [
    'Warning signs of distress include a falling Altman Z-score, a covenant breach, a downgrade and a collapsing share price; read them together, not alone.',
    'A company can restructure out of court (by consent, usually through an exchange offer), reorganise under Chapter 11, or be liquidated under Chapter 7.',
    'In Chapter 11 the automatic stay stops collection, the debtor usually stays in control, classes vote on a plan (two-thirds by amount, more than half by number), and the court checks best interests and feasibility, or crams the plan down on a dissenting class.',
    'Claims are fixed at the filing date; a secured claim is secured only up to its collateral, and the rest is an unsecured deficiency claim.',
    `Under absolute priority, secured claims are paid from collateral, then each unsecured rank in turn, pro rata within a rank; equity gets what is left. At Kestrel: ABL ${pc(R.ABL.rate, 0)}%, term loan ${pc(R['Term loan'].rate)}%, notes and trade ${pc(pool1.rate, 1)}%, the rest nothing.`,
    'A debt-for-equity plan pays creditors in new debt and new shares; the class that is not paid in full but takes most of the equity controls the reorganised company.',
    'In an exchange offer each bondholder gains by holding out, so offers fail unless they bind or reward enough holders; Chapter 11 voting by class overcomes the holdout problem.',
  ],
  glossary: [
    { term: 'Chapter 11', def: 'The US Bankruptcy Code’s procedure for reorganising a business, under which the company usually keeps operating while it negotiates a plan with its creditors under the court’s supervision.' },
    { term: 'Chapter 7', def: 'The US Bankruptcy Code’s liquidation procedure, in which a trustee sells the debtor’s assets and pays its creditors in the order the Code sets.' },
    { term: 'Automatic stay', def: 'The halt to most collection actions, lawsuits and foreclosures against a debtor that takes effect as soon as a bankruptcy petition is filed.' },
    { term: 'Debtor in possession', def: 'A company in Chapter 11 that keeps running its business and holding its assets, with a trustee’s duties to its creditors; abbreviated DIP.' },
    { term: 'DIP financing', def: 'New lending to a debtor in possession, approved by the court, which can be given priority over other claims or a lien on the debtor’s assets.' },
    { term: 'Plan of reorganisation', def: 'The document, voted on by classes of creditors and confirmed by the court, that sets out how a company in Chapter 11 will treat each class of claims and how it will be financed afterwards.' },
    { term: 'Cramdown', def: 'Confirmation of a plan of reorganisation over the objection of a class of creditors, allowed only if the plan does not discriminate unfairly and is fair and equitable to that class.' },
    { term: 'Absolute priority rule', def: 'The principle that a class of creditors must be paid in full before any more junior class, or the shareholders, receives or keeps anything.' },
    { term: 'Deficiency claim', def: 'The part of a secured lender’s claim that exceeds the value of its collateral, which is treated as an unsecured claim.' },
    { term: 'Reorganisation value', def: 'The value of a company as it will emerge from a restructuring, which is shared among its creditors (and, if anything is left, its shareholders).' },
    { term: 'Exchange offer', def: 'An offer by a company to swap its existing bonds for new securities, usually worth less, which each holder may accept or reject; used to cut debt without going to court.' },
    { term: 'Holdout problem', def: 'In a voluntary restructuring, each creditor’s incentive to refuse the offer and keep its full claim while others accept, which can make the restructuring fail and leave all creditors worse off.' },
    { term: 'Prepackaged plan', def: 'A plan of reorganisation negotiated and voted on by creditors before the company files for Chapter 11, so that the case can be completed quickly.' },
  ],
  references: [
    { text: 'United States Courts. “Chapter 11 – Bankruptcy Basics”.', url: 'https://www.uscourts.gov/court-programs/bankruptcy/bankruptcy-basics/chapter-11-bankruptcy-basics', checked: '2026-12-18' },
    { text: 'United States Courts. “Chapter 7 – Bankruptcy Basics”.', url: 'https://www.uscourts.gov/court-programs/bankruptcy/bankruptcy-basics/chapter-7-bankruptcy-basics', checked: '2026-12-18' },
    { text: '11 U.S. Code § 1129 – Confirmation of plan (Legal Information Institute, Cornell Law School).', url: 'https://www.law.cornell.edu/uscode/text/11/1129', checked: '2026-12-18' },
    { text: '11 U.S. Code § 502 – Allowance of claims or interests (Legal Information Institute, Cornell Law School).', url: 'https://www.law.cornell.edu/uscode/text/11/502', checked: '2026-12-18' },
    { text: '11 U.S. Code § 506 – Determination of secured status (Legal Information Institute, Cornell Law School).', url: 'https://www.law.cornell.edu/uscode/text/11/506', checked: '2026-12-18' },
    { text: '11 U.S. Code § 510 – Subordination (Legal Information Institute, Cornell Law School).', url: 'https://www.law.cornell.edu/uscode/text/11/510', checked: '2026-12-18' },
    { text: '11 U.S. Code § 364 – Obtaining credit (Legal Information Institute, Cornell Law School).', url: 'https://www.law.cornell.edu/uscode/text/11/364', checked: '2026-12-18' },
    { text: '15 U.S. Code § 77ppp – Directions and waivers by bondholders; prohibition of impairment of holder’s right to payment (Trust Indenture Act of 1939, § 316) (Legal Information Institute, Cornell Law School).', url: 'https://www.law.cornell.edu/uscode/text/15/77ppp', checked: '2026-12-18' },
    { text: 'Altman, E. I. (1968). “Financial Ratios, Discriminant Analysis and the Prediction of Corporate Bankruptcy”. <i>Journal of Finance</i>, 23(4), 589–609 (issue page, American Finance Association).', url: 'https://afajof.org/issue/volume-23-issue-4/', checked: '2026-12-18' },
    { text: 'Altman, E. I. (2000). “Predicting Financial Distress of Companies: Revisiting the Z-Score and ZETA® Models”. Working paper, NYU Stern School of Business, July 2000 (university course mirror).', url: 'https://moodle2.units.it/pluginfile.php/322514/mod_resource/content/0/Zscores.pdf', checked: '2026-12-18' },
    { text: 'Altman, E. I. (2017). “The Evolution &amp; Applications of the Altman Z-Score Family of Models &amp; Global Credit Markets Commentary”. Presentation, Global Finance Conference, Hofstra University, 5 May 2017 (slides 10–11).', url: 'https://www.hofstra.edu/pdf/community/bdc/breslin/breslin-evolution-of-altman-z-score.pdf', checked: '2026-12-18' },
  ],
  checks: [
    // the story
    { what: 'F09 price', value: kPrice, shown: 98.13 },
    { what: 'Debt', value: 150 + 250 + 400 + 120, shown: 920 },
    { what: 'Sales 2026', value: 2420, shown: 2420 }, { what: 'Sales 2027', value: 2300, shown: 2300 }, { what: 'Sales 2028', value: 2080, shown: 2080 },
    { what: 'EBITDA 2026', value: 128 + 60, shown: 188 }, { what: 'EBITDA 2027', value: 92 + 60, shown: 152 }, { what: 'EBITDA 2028', value: 38 + 60, shown: 98 },
    { what: 'EBIT 2026', value: 128, shown: 128 }, { what: 'EBIT 2027', value: 92, shown: 92 }, { what: 'EBIT 2028', value: 38, shown: 38 },
    { what: 'Price 2026', value: 6.33, shown: 6.33 }, { what: 'Price 2027', value: 4.17, shown: 4.17 }, { what: 'Price 2028', value: 1.58, shown: 1.58 },
    { what: 'MVE 2026', value: 6.33 * 60, shown: 379.8, tol: 0.05 }, { what: 'MVE 2027', value: 4.17 * 60, shown: 250.2, tol: 0.05 }, { what: 'MVE 2028', value: 1.58 * 60, shown: 94.8, tol: 0.05 },
    { what: 'Shares', value: 60, shown: 60 },
    { what: 'LTM EBITDA March 2029', value: 85, shown: 85 },
    { what: 'Z 2026', value: zI[0], shown: 2.315 }, { what: 'Z 2027', value: zI[1], shown: 2.117 }, { what: 'Z 2028', value: zI[2], shown: 1.789 },
    { what: 'Engine Z 2028 agrees', value: z28.z, shown: 1.789 },
    { what: 'Z weights', value: 1.2 + 1.4 + 3.3 + 0.6 + 0.999, shown: 7.499 },
    { what: 'Rounded weight', value: 1.0, shown: 1.0 },
    { what: 'Safe cut-off', value: 2.99, shown: 2.99 }, { what: 'Distress cut-off', value: 1.81, shown: 1.81 },
    { what: 'Z sales part 2028', value: 0.999 * 2080 / 1520, shown: 1.367 },
    { what: 'Z without sales', value: zI[2] - 0.999 * 2080 / 1520, shown: 0.422 },
    { what: 'Z double prime 2028', value: 6.56 * 120 / 1520 + 3.26 * 215 / 1520 + 6.72 * 38 / 1520 + 1.05 * 290 / 1230, shown: 1.39 },
    { what: 'Z″ zones', value: 1.10 + 2.60, shown: 3.70 },
    { what: 'Book equity 2028', value: 1520 - 1230, shown: 290 },
    { what: 'Covenant max', value: 7.0, shown: 7.0 },
    { what: 'Leverage 2028', value: 920 / 98, shown: 9.39 },
    { what: 'Leverage LTM', value: 920 / 85, shown: 10.82 },
    { what: 'Cash needed', value: 920 - 7 * 85, shown: 325 },
    { what: 'Covenant debt limit', value: 7 * 85, shown: 595 },
    { what: 'Share-price fall', value: (1 - 1.58 / 6.33) * 100, shown: 75, tol: 0.5 },
    { what: 'CCC 3y default', value: DEFAULT_TABLE.CCC[2] * 100, shown: 50.57 },
    { what: 'B 3y default', value: DEFAULT_TABLE.B[2] * 100, shown: 11.74 },
    // claims
    { what: 'Accrued days', value: 4 * 30 + 2 + 30, shown: 152 },
    { what: 'Coupon', value: 8.5, shown: 8.50 },
    { what: 'Accrued interest', value: accruedI, shown: 14.36 },
    { what: 'Notes claim', value: notesClaimI, shown: 414.36 },
    { what: 'Notes face', value: 400, shown: 400 },
    { what: 'ABL', value: 150, shown: 150 }, { what: 'ABL collateral', value: 190, shown: 190 },
    { what: 'Term loan', value: 250, shown: 250 }, { what: 'TL collateral', value: 225, shown: 225 },
    { what: 'Deficiency', value: 250 - 225, shown: 25 },
    { what: 'Trade', value: 85, shown: 85 }, { what: 'Subordinated', value: 120, shown: 120 },
    { what: 'Total claims', value: 150 + 250 + notesClaimI + 85 + 120, shown: 1019.4, tol: 0.05 },
    { what: 'Claims table notes', value: notesClaimI, shown: 414.4, tol: 0.05 },
    { what: 'Claims table ABL', value: 150, shown: 150.0 }, { what: 'Claims table TL secured', value: 225, shown: 225.0 },
    { what: 'Claims table TL unsecured', value: 25, shown: 25.0 },
    // value and waterfall
    { what: 'Plan EBITDA', value: 95, shown: 95 }, { what: 'Multiple', value: 5.5, shown: 5.5 },
    { what: 'Reorganisation value', value: valueI, shown: 522.5 },
    { what: 'Stores closed', value: 60, shown: 60 },
    { what: 'Left after secured', value: leftI, shown: 147.5 },
    { what: 'Rank-1 claims', value: poolI, shown: 524.36 },
    { what: 'Rank-1 rate', value: rateI * 100, shown: 28.13 },
    { what: 'Rank-1 rate 1dp', value: rateI * 100, shown: 28.1, tol: 0.05 },
    { what: 'Notes recovery', value: notesClaimI * rateI, shown: 116.56 },
    { what: 'Notes recovery 1dp', value: notesClaimI * rateI, shown: 116.6, tol: 0.05 },
    { what: 'Trade recovery', value: 85 * rateI, shown: 23.91 },
    { what: 'Trade recovery 1dp', value: 85 * rateI, shown: 23.9, tol: 0.05 },
    { what: 'TL deficiency recovery', value: 25 * rateI, shown: 7.03 },
    { what: 'TL unsecured 1dp', value: 25 * rateI, shown: 7.0, tol: 0.05 },
    { what: 'TL recovery', value: 225 + 25 * rateI, shown: 232.03 },
    { what: 'TL recovery 1dp', value: 225 + 25 * rateI, shown: 232.0, tol: 0.05 },
    { what: 'TL rate', value: (225 + 25 * rateI) / 250 * 100, shown: 92.8, tol: 0.05 },
    { what: 'ABL rate', value: 100, shown: 100 },
    { what: 'Distributed', value: valueI, shown: 522.5, tol: 0.05 },
    { what: 'Sub and equity', value: 0, shown: 0 },
    { what: 'Half of claims', value: valueI / (150 + 250 + notesClaimI + 85 + 120), shown: 0.5, tol: 0.03 },
    // plan
    { what: 'Exit ABL', value: 150, shown: 150 }, { what: 'New TL', value: 175, shown: 175 },
    { what: 'New equity', value: equityI, shown: 197.5 },
    { what: 'New shares', value: 100, shown: 100 },
    { what: 'Price per share', value: equityI / 100, shown: 1.975 },
    { what: 'TL equity value', value: 225 + 25 * rateI - 175, shown: 57.0, tol: 0.05 },
    { what: 'TL share', value: (225 + 25 * rateI - 175) / equityI * 100, shown: 28.9, tol: 0.05 },
    { what: 'TL shares', value: (225 + 25 * rateI - 175) / equityI * 100, shown: 28.88 },
    { what: 'Notes share', value: notesClaimI * rateI / equityI * 100, shown: 59.0, tol: 0.05 },
    { what: 'Notes shares', value: notesClaimI * rateI / equityI * 100, shown: 59.02 },
    { what: 'Trade share', value: 85 * rateI / equityI * 100, shown: 12.1, tol: 0.05 },
    { what: 'Trade shares', value: 85 * rateI / equityI * 100, shown: 12.11 },
    { what: 'Share total', value: 100, shown: 100.0 },
    { what: 'ABL cash', value: 150, shown: 150.0 }, { what: 'ABL row recovery', value: 150, shown: 150.0 },
    { what: 'New debt total', value: 175, shown: 175.0 }, { what: 'Cash total', value: 150, shown: 150.0 },
    { what: 'Equity rows', value: 0, shown: 0.0 },
    { what: 'Debt after plan', value: 150 + 175, shown: 325 },
    { what: 'Exit leverage', value: 325 / 95, shown: 3.42 },
    // exchange offer
    { what: 'New face', value: 60, shown: 60 }, { what: 'Tender value', value: 55, shown: 55 },
    { what: 'Min participation', value: 90, shown: 90 }, { what: 'Participation', value: 95, shown: 95 },
    { what: 'Holdout payoff', value: 100, shown: 100 },
    { what: 'Tender payoff 2dp', value: 55, shown: 55.00 }, { what: 'Holdout payoff 2dp', value: 100, shown: 100.00 },
    { what: 'Recovery per 100', value: notesClaimI * rateI / 4, shown: 29.14 },
    { what: 'Value at 95%', value: 4 * (0.95 * 55 + 0.05 * 100), shown: 229 },
    { what: 'Value in Chapter 11', value: notesClaimI * rateI, shown: 116.6, tol: 0.05 },
    { what: 'Notes after offer', value: 400 * 0.05 + 400 * 0.95 * 0.6, shown: 248 },
    { what: 'Debt cut', value: 400 - (400 * 0.05 + 400 * 0.95 * 0.6), shown: 152 },
    { what: 'Debt after offer', value: 920 - 400 + 248, shown: 768 },
    { what: 'Leverage after offer', value: 768 / 85, shown: 9.04 },
    // what bondholders get
    { what: 'Notes recovery rate 2dp', value: rateI * 100, shown: 28.13 },
    { what: 'F09 recovery', value: RECOVERY.seniorUnsecured.rate * 100, shown: 40 },
    { what: 'F09 secured loan', value: RECOVERY.securedLoan.rate * 100, shown: 65 },
    { what: 'F09 subordinated', value: RECOVERY.subordinated.rate * 100, shown: 25 },
    { what: 'Loss per 100', value: kPrice - notesClaimI * rateI / 4, shown: 68.99 },
    { what: 'Loss share', value: (1 - notesClaimI * rateI / 4 / kPrice) * 100, shown: 70, tol: 0.5 },
    { what: 'Kestrel ABL rate', value: 100, shown: 100 },
    { what: 'Kestrel sub rate', value: 0, shown: 0 },
    { what: 'Secured ahead', value: 150 + 225, shown: 375 },
    { what: 'Secured debt ahead (face)', value: 150 + 250, shown: 400 },
    { what: 'Merton equity', value: D.kestrel.merton.equity, shown: 100.1, tol: 0.05 },
    // the insurer
    { what: 'Insurer face', value: 10, shown: 10 },
    { what: 'Insurer tender', value: 10 * 0.55, shown: 5.5, tol: 0.05 },
    { what: 'Insurer holdout', value: 10, shown: 10.0, tol: 0.05 },
    { what: 'Insurer Chapter 11', value: 10 * notesClaimI * rateI / 400, shown: 2.91 },
    { what: 'Insurer share of notes', value: 10 / 400 * 100, shown: 2.5, tol: 0.05 },
    { what: 'Insurer new shares', value: 10 / 400 * notesClaimI * rateI / equityI * 100, shown: 1.475 },
    { what: 'Notes new shares (m)', value: notesClaimI * rateI / equityI * 100, shown: 59.02 },
    { what: 'Insurer cost', value: 10 * kPrice / 100, shown: 9.81 },
    { what: 'Insurer loss', value: 10 * (kPrice - notesClaimI * rateI / 4) / 100, shown: 6.90 },
    { what: 'Example 1 ratios', value: 120 / 1520 + 215 / 1520 + 38 / 1520, shown: 0.0789 + 0.1414 + 0.0250, tol: 0.0003 },
    { what: 'X4', value: 94.8 / 1230, shown: 0.0771, tol: 0.00005 },
    { what: 'X5', value: 2080 / 1520, shown: 1.3684, tol: 0.00005 },
    { what: 'Parts', value: zI[2], shown: 0.0947 + 0.1980 + 0.0825 + 0.0462 + 1.3671, tol: 0.0005 },
    { what: 'Ad hoc', value: 25, shown: 25 },
    // Chapter 11 facts
    { what: 'Exclusivity days', value: 120, shown: 120 }, { what: 'Exclusivity months', value: 18, shown: 18 },
    { what: 'Section 364', value: 364, shown: 364 },
    { what: 'Vote by amount', value: 2 / 3, shown: 0.667, tol: 0.001 },
    { what: 'Distribution check', value: K.apr.distributed, shown: 522.5, tol: 0.05 },
    { what: 'Section numbers', value: 316 + 502 + 510, shown: 1328 },
    { what: 'Alt: notes recovery with turnover', value: notesClaimI * (leftI / (poolI + 120)) * (25 + notesClaimI + 120) / (25 + notesClaimI), shown: 120.76 },
    { what: 'Alt: trade recovery', value: 85 * leftI / (poolI + 120), shown: 19.46 },
    { what: 'Notes recovery (for comparison)', value: notesClaimI * rateI, shown: 116.56 },
    { what: 'Trade recovery (for comparison)', value: 85 * rateI, shown: 23.91 },
    { what: 'Investor price', value: 25, shown: 25 },
    { what: 'Break-even value', value: (25 * 4 / notesClaimI) * poolI + 375, shown: 502, tol: 0.5 },
    { what: 'Per $10m of value', value: 10 * notesClaimI / poolI / 4, shown: 1.98 },
    { what: 'Five-year horizon', value: 5, shown: 5 },
  ],
};
