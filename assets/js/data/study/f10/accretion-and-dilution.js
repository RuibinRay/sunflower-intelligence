// accretion-and-dilution.js — F10 · Accretion and dilution. Content only; exercises are in accretion-and-dilution.ex.js.
// Figures from case.js: DEAL (the $38.00 offer, fees, Harbour Street's 6.50% cost of new debt, FY2030 as the basis year),
// HARBOUR (its FY2028 figures, shares, 30 June price, balance sheet), MORROW (shares, options, balance sheet), MARKET (F09's
// ten-year yield and spreads by rating) and DERIVED.deal (FY2030 net incomes, accretion/dilution for cash, shares and half
// and half, with 2030 and run-rate synergies, breakeven synergies, leverage). The engine (core/deals.js
// accretionDilution) leaves Morrow & Pike's own debt in place and ignores the amortisation of acquired intangibles; the
// lesson says so. Every number is computed here and restated in `checks` by an independent route.
import { DEAL, MORROW, HARBOUR, MARKET, TAX, DERIVED as D } from './case.js?v=51';

const usd = (x, d = 2) => x.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const m1 = (x) => usd(x, 1);
const pc = (x, d = 1) => (x * 100).toFixed(d);
const fx = (x, d = 2) => x.toFixed(d);
const sg = (x, d = 1) => `${x < 0 ? '−' : '+'}${pc(Math.abs(x), d)}%`;      // signed percentage for accretion

const X = D.deal, A = X.accretion, R = X.accretionRunRate, Z = X.accretionNoSynergies, BE = X.breakeven;
const H = HARBOUR, M = MORROW, offer = DEAL.offer, hp = H.june30.price;
const niH = X.ni2030.harbour, niM = X.ni2030.morrow, epsH = niH / H.shares;
const ebitH2030 = H.fy2028.ebit * (1 + H.growth) ** 2, ebitM2030 = D.morrow.forecast[1].ebit;
const dil = X.dilutedAtOffer, purchase = X.purchase;
const epsM = niM / dil;                                  // Morrow & Pike's 2030 earnings per share bought
const peH = hp / epsH, pePaid = offer / epsM, ey = epsM / offer, kdAT = DEAL.debtRate * (1 - TAX);
const syn30 = X.synergies2030, synRun = X.synergiesRunRate;
// leverage: net debt ÷ FY2028 EBITDA (combined, no synergies)
const ndH = H.balance.debt - H.balance.cash, ndM = M.balance.debt - M.balance.cash, ebitdaC = H.fy2028.ebitda + M.fy2028.ebitda;
const lev = (cashShare) => (ndH + purchase * cashShare + DEAL.fees + ndM) / ebitdaC;
const levCash = lev(1), levHalf = lev(0.5), levStock = lev(0), levNow = X.harbourLeverageNow;
const spreadNew = DEAL.debtRate - MARKET.rf;
// value view (module 3, lesson 1): Harbour Street's shareholders lose at $38 in cash
const npvHarbour = D.morrow.equity + X.synergyNpv - DEAL.fees - purchase;
// who bears a synergy shortfall in an all-share deal
const ownT = A.stock.ownership.target, ownA = A.stock.ownership.acquirer;
// the cash break-even rate: Morrow & Pike's earnings ÷ (price × (1 − tax)), fees ignored
const rBE = niM / (purchase * (1 - TAX));
// a fictional collar on a share offer (defined in this lesson)
const collar = { lo: 18.00, hi: 21.00 };
const ratioAt = (p) => offer / Math.min(Math.max(p, collar.lo), collar.hi);
const pLow = 17.00, pHigh = 23.00;

export default {
  slug: 'accretion-and-dilution',
  title: 'Accretion and dilution',
  blurb: 'Paying for an acquisition in cash, in shares or with a mix changes the buyer’s earnings per share, its ownership and its debt. Work out Harbour Street’s 2030 EPS under each way of paying for Morrow & Pike, see why the answer follows a simple rule about P/E ratios, and why an accretive deal can still destroy value.',
  status: 'reviewed',
  objectives: [
    'Calculate the exchange ratio, the new shares issued, the ownership split and the pro-forma EPS of a deal paid in cash, shares or a mix.',
    'Apply the P/E rule (shares) and the earnings-yield rule (cash) to predict whether a deal is accretive or dilutive.',
    'Calculate the synergies at which a deal breaks even on EPS.',
    'Explain why EPS accretion is not value creation, and how paying with debt changes leverage, the credit rating and the cost of borrowing.',
    'Compare who bears the risk of synergies falling short in cash and share deals, and describe how collars and earn-outs share price and performance risk.',
  ],
  prerequisites: [
    { lesson: 'f10/mergers-and-acquisitions', why: 'The $38.00 offer, the synergies and the value Harbour Street’s shareholders gain or lose come from there.' },
    { lesson: 'f06/relative-valuation', why: 'P/E ratios and earnings yields are the heart of the accretion rules.' },
    { lesson: 'f05/capital-structure', why: 'Borrowing raises EPS and risk together; Modigliani and Miller explain why higher EPS need not mean a higher share price.' },
    { lesson: 'f09/ratings-and-spreads', why: 'A cash deal doubles Harbour Street’s leverage; ratings and spreads show what that costs.' },
  ],
  case: 'lantern',
  concept: [
    { case: `Harbour Street has offered $${fx(offer)} a share for Morrow & Pike, $${m1(purchase)} million for the equity. Its board must now decide how to pay. It can borrow the money at ${pc(DEAL.debtRate, 2)}% and pay cash; it can issue new Harbour Street shares, worth $${fx(hp)} each on 30 June, and give them to Morrow & Pike’s holders; or it can do half of each. Its finance director has been asked the question boards always ask first: what happens to our earnings per share? (Every figure is fictional.)` },
    { h: 'Accretive and dilutive' },
    { p: `A deal is <g>accretive</g> if the buyer’s <g>earnings per share</g> after the deal, its <g>pro-forma EPS</g>, is higher than it would have been without the deal, and <g>dilutive</g> if it is lower. The comparison is made for a stated year, usually the first full year after completion. Harbour Street’s deal would complete on ${DEAL.completes}, so the comparison year is ${DEAL.basisYear}. Pro-forma EPS is simple to state:` },
    { math: String.raw`\text{EPS}_{\text{pro forma}} = \dfrac{NI_A + NI_T + S\,(1-T) - \text{financing cost after tax}}{N_A + N_{\text{new}}}` },
    { p: `The numerator adds the buyer’s net income (<i>NI</i><sub>A</sub>), the target’s (<i>NI</i><sub>T</sub>) and the after-tax synergies, and subtracts the after-tax interest on any money borrowed to pay. The denominator adds the buyer’s existing shares and any new shares issued. Cash raises the numerator’s costs and leaves the denominator alone; shares do the opposite.` },
    { p: `In ${DEAL.basisYear} Harbour Street is expected to earn $${m1(niH)} million on its ${H.shares} million shares: EPS of $${fx(epsH, 4)}. (Its FY2028 EBIT of $${m1(H.fy2028.ebit)} million grown at ${pc(H.growth, 0)}% for two years, less today’s $${m1(H.fy2028.interest)} million of interest, taxed at ${pc(TAX, 0)}%.) Morrow & Pike is expected to earn $${m1(niM)} million (its forecast 2030 EBIT of $${m1(ebitM2030)} million less its $${m1(M.fy2028.interest)} million of interest, taxed). In 2030 the synergies are still phasing in: $${m1(syn30)} million before tax, against a run rate of $${m1(synRun)} million.` },
    { h: 'Paying in shares: the exchange ratio' },
    { p: `In a share deal each Morrow & Pike share is exchanged for a number of Harbour Street shares, the <g>exchange ratio</g>: $${fx(offer)} ÷ $${fx(hp)} = ${fx(X.exchangeRatio, 4)}. Across ${fx(dil)} million diluted Morrow & Pike shares, Harbour Street issues ${fx(A.stock.newShares)} million new shares, and Morrow & Pike’s holders end up owning ${fx(A.stock.newShares)} ÷ (${H.shares} + ${fx(A.stock.newShares)}) = ${pc(ownT)}% of the combined company. The fees, $${DEAL.fees} million, are borrowed in every version of the deal.` },
    { p: `Earnings rise to $${m1(niH)} + $${m1(niM)} + $${m1(syn30)} × 0.75 − $${m1(A.stock.afterTaxCost, 1)} (interest on the fees) = $${m1(A.stock.netIncome)} million, but the shares rise by two-thirds, to ${fx(A.stock.shares)} million. EPS falls to $${fx(A.stock.eps, 4)}: the deal is dilutive by ${pc(-A.stock.accretion)}%.` },
    { h: 'Paying in cash' },
    { p: `In a cash deal Harbour Street borrows $${m1(purchase)} million plus the fees, $${m1(A.cash.newDebt)} million, at ${pc(DEAL.debtRate, 2)}%. The interest after tax is $${m1(A.cash.newDebt)} × ${pc(DEAL.debtRate, 2)}% × 0.75 = $${m1(A.cash.afterTaxCost)} million a year. No new shares: EPS = ($${m1(niH)} + $${m1(niM)} + $${m1(syn30 * (1 - TAX))} − $${m1(A.cash.afterTaxCost)}) ÷ ${H.shares} = $${fx(A.cash.eps, 4)}, accretive by ${pc(A.cash.accretion)}%. Half and half sits between them: EPS $${fx(A.half.eps, 4)}, dilutive by ${pc(-A.half.accretion)}%.` },
    { table: {
      caption: `Harbour Street’s ${DEAL.basisYear} EPS after buying Morrow & Pike at $${fx(offer)} (fictional)`,
      head: ['Paid in', 'New debt ($m)', 'New shares (m)', 'EPS, 2030 synergies', 'Accretion', 'At run-rate synergies'],
      rows: [['Cash', A.cash], ['Half and half', A.half], ['Shares', A.stock]].map(([k, r], i) => [k, m1(r.newDebt), fx(r.newShares), `$${fx(r.eps, 4)}`, sg(r.accretion), sg([R.cash, R.half, R.stock][i].accretion)]),
      align: ['l', 'r', 'r', 'r', 'r', 'r'],
      note: `Without the deal: EPS $${fx(epsH, 4)} on ${H.shares} million shares. Run-rate synergies: $${m1(synRun)} million before tax.`,
    } },
    { p: `Even at the full run rate of synergies, the share deal dilutes (${sg(R.stock.accretion)}), while the cash deal adds ${pc(R.cash.accretion)}%. The board is tempted to pay cash. The rest of the lesson explains why the arithmetic comes out this way, and why it should not decide the question.` },
  ],
  theory: [
    { h: 'The P/E rule for share deals' },
    { p: `Leave synergies and fees aside. In an all-share deal the buyer gives up shares priced at its own P/E to buy earnings priced at the P/E it pays. If it pays a lower multiple than its own, it buys more earnings per share issued than each existing share earns, and EPS rises; if it pays a higher multiple, EPS falls. The rule: <b>an all-share deal is accretive when the buyer’s P/E is higher than the P/E it pays for the target, and dilutive when it is lower.</b>` },
    { p: `Harbour Street’s shares trade at $${fx(hp)} ÷ $${fx(epsH, 4)} = ${fx(peH)} times its 2030 earnings. It pays $${fx(offer)} for each Morrow & Pike share, which will earn $${m1(niM)} million ÷ ${fx(dil)} million = $${fx(epsM, 4)} in 2030: a <g>P/E ratio</g> of ${fx(pePaid)}. Paying ${fx(pePaid)} times earnings with currency valued at ${fx(peH)} times must dilute. Without any synergies (the fees still borrowed) the dilution is ${pc(-Z.stock.accretion)}%; the 2030 synergies reduce it to ${pc(-A.stock.accretion)}%.` },
    { p: 'The rule explains a pattern that otherwise looks odd: companies with high P/E ratios find acquisitions accretive almost whatever they buy, and companies with low P/E ratios find them dilutive. That says nothing about whether the deals are good. A high-P/E buyer that buys a low-P/E target reports rising EPS without any synergies at all; if investors kept valuing the combined earnings at the buyer’s old P/E, the buyer’s share price would rise by arithmetic. They should not, because the combined company is a mixture of a high-growth and a low-growth business and deserves a P/E in between.' },
    { h: 'The earnings-yield rule for cash deals' },
    { p: `A cash deal swaps interest for the target’s earnings. Each dollar paid earns the target’s <g>earnings yield</g> at the offer price (EPS ÷ price, the inverse of the P/E paid) and costs the after-tax interest rate. The rule: <b>a cash deal is accretive when the earnings yield paid exceeds the after-tax cost of the borrowing</b>. Harbour Street pays an earnings yield of 1 ÷ ${fx(pePaid)} = ${pc(ey, 2)}%; its new debt costs ${pc(DEAL.debtRate, 2)}% × (1 − ${pc(TAX, 0)}%) = ${pc(kdAT, 3)}% after tax. The yield is slightly higher, so the cash deal is accretive even with no synergies (${sg(Z.cash.accretion, 2)}). Above an interest rate of $${m1(niM)} ÷ ($${m1(purchase)} × 0.75) = ${pc(rBE, 2)}% (ignoring fees), it would turn dilutive.` },
    { p: 'In a period of low interest rates, almost any cash deal is accretive by this rule, because the after-tax cost of debt is below most companies’ earnings yields. That is a fact about interest rates, not about the deals.' },
    { h: 'Breakeven synergies' },
    { p: `The <g>breakeven synergies</g> are the pre-tax synergies that leave pro-forma EPS exactly equal to the buyer’s EPS without the deal. Set the formula equal to the old EPS and solve: pre-tax synergies = (old EPS × new share count − net income before synergies) ÷ (1 − T). For the share deal: ($${fx(epsH, 4)} × ${fx(A.stock.shares)} − $${m1(Z.stock.netIncome)}) ÷ 0.75 = $${m1(BE.stock)} million a year, ${fx(BE.stock / synRun, 1)} times the run rate of $${m1(synRun)} million. For half and half it is $${m1(BE.half)} million; the cash deal needs none: without synergies it already has a cushion equal to $${m1(-BE.cash)} million of pre-tax synergies. An analyst who sees breakeven synergies far above anything the companies have promised knows the deal will be dilutive for years.` },
    { h: 'Why accretion is not value creation' },
    { p: `The previous lesson valued the deal: at $${fx(offer)} Harbour Street’s shareholders lose about $${m1(-npvHarbour)} million, because the premium exceeds the synergies. The cash deal adds ${pc(A.cash.accretion)}% to 2030 EPS. Both are true at once, because EPS and value answer different questions.` },
    { list: [
      `<b>EPS ignores the price paid beyond its interest cost.</b> The cash deal is accretive because Morrow & Pike’s earnings yield (${pc(ey, 2)}%) is above ${pc(kdAT, 3)}%. Value asks whether the cash flows are worth the $${m1(purchase)} million, and at a ${pc(D.morrow.costOfCapital.wacc, 2)}% cost of capital they are not, without more synergies.`,
      '<b>EPS ignores risk.</b> Debt-financed EPS growth comes with more leverage, so each dollar of earnings is riskier and deserves a lower P/E. F05’s Modigliani–Miller argument applies: borrowing raises expected EPS and its risk together, and need not change the value of the shares.',
      '<b>EPS is one year.</b> A deal can be dilutive in year one and add value over a decade (synergies phase in; growth comes later), or accretive in year one and destroy value.',
      '<b>EPS depends on accounting.</b> Pro-forma EPS here leaves out the amortisation of intangible assets recognised in the deal (below), and reported EPS would include it, without any change in cash.',
    ] },
    { p: 'Investors know this. Boards still report accretion because it is easy to explain and because managers are often paid on EPS. A finance director should present it as a constraint (how long until the deal stops diluting?) and decide on value.' },
    { h: 'Paying with debt: leverage, the rating and the spread' },
    { p: `Cash has a cost the EPS arithmetic hides. Harbour Street’s net debt is $${m1(ndH)} million, ${fx(levNow)} times its FY2028 EBITDA. A cash deal adds $${m1(A.cash.newDebt)} million and Morrow & Pike’s own $${m1(ndM)} million of net debt; on the two companies’ FY2028 EBITDA of $${m1(ebitdaC)} million (no synergies yet) leverage would be ${fx(levCash)} times. Half and half gives ${fx(levHalf)} times; an all-share deal, with only the fees borrowed, ${fx(levStock)} times, lower than today because Morrow & Pike is less indebted than Harbour Street.` },
    { p: `F09 showed what leverage does to a borrower’s <g>credit rating</g> and its <g>credit spread</g>. Harbour Street is rated ${H.rating}; F09’s average spreads (fictional) are ${pc(MARKET.spreads.BBB, 2)} points over government bonds for BBB and ${pc(MARKET.spreads.BB, 2)} for BB. The lenders’ ${pc(DEAL.debtRate, 2)}% for the deal debt is ${pc(spreadNew, 2)} points over the ${pc(MARKET.rf, 2)}% ten-year government yield: they already expect a downgrade to the bottom of <g>investment grade</g>, or below it. A fall to BB would cost more than the gap in average spreads, raise the cost of Harbour Street’s existing debt when it is refinanced, and could trip covenants. The accretion figures assume ${pc(DEAL.debtRate, 2)}% holds; at a higher rate the cash deal’s small accretion would disappear, and its equity would be riskier too.` },
    { h: 'Who bears the synergy risk' },
    { p: `Synergies are forecasts. In a cash deal Harbour Street’s shareholders bear all of the risk that they fall short: Morrow & Pike’s holders take their $${fx(offer)} and leave. In a share deal Morrow & Pike’s holders become owners of ${pc(ownT)}% of the combined company, so they bear ${pc(ownT)}% of any shortfall. If the $${m1(X.synergyNpv)} million of synergies never came, Harbour Street’s holders would lose $${m1(ownA * X.synergyNpv)} million of it and Morrow & Pike’s former holders $${m1(ownT * X.synergyNpv)} million. The same is true of the target’s own value: a buyer unsure what it is buying, or that believes its own shares are overvalued, prefers to pay in shares; a buyer confident in the synergies and in its own shares prefers cash. Investors know this too, which is why a decision to pay in shares can itself be read as a signal that the buyer thinks its shares are expensive. Share deals are common all the same: Andrade, Mitchell and Stafford report that most US mergers of the 1990s were stock swaps.` },
    { h: 'Collars and earn-outs' },
    { p: `Between signing and completion, months may pass, and the buyer’s share price moves. In a <b>fixed exchange ratio</b> deal the target’s holders receive a set number of buyer shares (${fx(X.exchangeRatio, 4)} here), so the value they receive moves with the buyer’s price. In a <b>fixed-value</b> deal they receive shares worth a set amount ($${fx(offer)}), so the number of shares moves instead and the buyer’s holders bear the price risk. A collar limits either arrangement to a range of the buyer’s price. A <g>fixed-value collar</g> keeps the value fixed while the buyer’s price stays inside the range and fixes the ratio at its limit outside it. Suppose (fictional) Harbour Street offered $${fx(offer)} in shares at its average price before completion, with a range of $${fx(collar.lo)}–$${fx(collar.hi)}. Inside the range Morrow & Pike’s holders receive $${fx(offer)} whatever the price. At $${fx(pLow)} they would receive ${fx(ratioAt(pLow), 4)} shares (the ratio fixed at $${fx(offer)} ÷ $${fx(collar.lo)}), worth $${fx(ratioAt(pLow) * pLow)}; at $${fx(pHigh)}, ${fx(ratioAt(pHigh), 4)} shares (fixed at $${fx(offer)} ÷ $${fx(collar.hi)}), worth $${fx(ratioAt(pHigh) * pHigh)}. The lower limit caps how many shares Harbour Street can be made to issue if its price falls, leaving Morrow & Pike’s holders to bear a fall below $${fx(collar.lo)}; the upper limit stops the number of shares shrinking further if its price rises, so the sellers share in a rise above $${fx(collar.hi)}. The mirror image, a fixed exchange ratio inside the range with the value fixed at the range’s limits outside it, protects the sellers against a large fall in the buyer’s price and caps their gain from a large rise.` },
    { p: `An <g>earn-out</g> makes part of the price contingent on the target’s performance after the deal: a payment if sales or profits reach stated levels over a stated period. It bridges a gap between what a seller believes its business will earn and what a buyer will pay for, and moves part of the risk back to the seller. Cain, Denis and Denis studied earn-out contracts and found wide variation in their potential size, the performance measure, the period, the form of payment and how sharply the payment depends on performance; their tests suggest the terms are set to reduce the costs of uncertainty about the target’s value and of moral hazard (sellers who stay on to run the business acting in their own interest). Earn-outs are hard to use when the target is fully merged into the buyer, because its separate performance can no longer be measured, and they invite disputes over how that performance is counted.` },
    { h: 'What the model leaves out' },
    { p: 'The case’s accretion model makes two simplifications that a real one would not. First, Morrow & Pike’s own debt stays in place, its interest already in Morrow & Pike’s net income; in practice a change of control often lets lenders demand repayment (F09’s change-of-control put), and the buyer refinances at its own, different rate. Second, it ignores the amortisation of acquired intangibles and the other effects of acquisition accounting. Under IFRS 3, and its US counterpart ASC 805, the buyer recognises the target’s identifiable assets and liabilities at their fair values on the acquisition date, including intangible assets the target never recorded itself, such as brands and customer relationships, and records the rest of the price as <g>goodwill</g>.' },
    { p: 'After the deal, acquired intangibles with a finite useful life are amortised (IAS 38 under IFRS; F02), and assets written up to fair value are depreciated from the higher amount, so reported earnings fall without any change in cash. Goodwill, and intangibles with an indefinite life, are not amortised but tested for impairment every year (IAS 36); US GAAP does the same for public companies, while private companies may choose to amortise goodwill over ten years or less. Companies often report EPS both with and without the amortisation, and analysts should know which one a deal’s accretion claim uses.' },
  ],
  formulas: [
    { id: 'ad-exchange-ratio', name: 'Exchange ratio and new shares',
      tex: String.raw`ER = \frac{P_{\text{offer}}}{P_A}, \qquad N_{\text{new}} = s \times ER \times N_T`,
      where: [[String.raw`ER`, 'Buyer’s shares given for each target share (all-share deal)', ''], [String.raw`P_{\text{offer}}`, 'Offer per target share', '$'], [String.raw`P_A`, 'Buyer’s share price', '$'], [String.raw`s`, 'Share of the price paid in shares', ''], [String.raw`N_T`, 'Target’s diluted shares at the offer price', 'shares']] },
    { id: 'ad-pro-forma-eps', name: 'Pro-forma EPS',
      tex: String.raw`\text{EPS}_{\text{pf}} = \frac{NI_A + NI_T + S(1-T) - D_{\text{new}}\, r_D (1-T)}{N_A + N_{\text{new}}}`,
      where: [[String.raw`NI_A,\ NI_T`, 'Buyer’s and target’s net income in the year', '$'], [String.raw`S`, 'Pre-tax synergies in the year', '$'], [String.raw`D_{\text{new}}`, 'New debt: cash part of the price plus fees', '$'], [String.raw`r_D`, 'Interest rate on the new debt', ''], [String.raw`T`, 'Tax rate', ''], [String.raw`N_A`, 'Buyer’s existing shares', 'shares']],
      assumptions: 'Target’s existing debt stays in place; no amortisation of acquired intangibles; new shares issued at the buyer’s price.' },
    { id: 'ad-rules', name: 'Accretion rules (no synergies or fees)',
      tex: String.raw`\text{Shares: accretive if } \frac{P_A}{EPS_A} > \frac{P_{\text{offer}}}{EPS_T}; \qquad \text{Cash: accretive if } \frac{EPS_T}{P_{\text{offer}}} > r_D(1-T)`,
      where: [[String.raw`P_A / EPS_A`, 'Buyer’s P/E', ''], [String.raw`P_{\text{offer}} / EPS_T`, 'P/E paid for the target', ''], [String.raw`EPS_T / P_{\text{offer}}`, 'Earnings yield paid', ''], [String.raw`r_D`, 'Interest rate on new debt', ''], [String.raw`T`, 'Tax rate', '']] },
    { id: 'ad-breakeven', name: 'Breakeven synergies',
      tex: String.raw`S^{*} = \frac{EPS_A \times (N_A + N_{\text{new}}) - \big(NI_A + NI_T - D_{\text{new}}\, r_D (1-T)\big)}{1 - T}`,
      where: [[String.raw`S^{*}`, 'Pre-tax synergies that leave EPS unchanged (negative: accretive without synergies)', '$'], [String.raw`EPS_A`, 'Buyer’s EPS without the deal', '$'], [String.raw`N_A,\ N_{\text{new}}`, 'Buyer’s existing shares and new shares issued', 'shares'], [String.raw`NI_A,\ NI_T`, 'Buyer’s and target’s net income', '$'], [String.raw`D_{\text{new}}`, 'New debt: cash part of the price plus fees', '$'], [String.raw`r_D`, 'Interest rate on new debt', ''], [String.raw`T`, 'Tax rate', '']] },
    { id: 'ad-ownership', name: 'Ownership after a share deal',
      tex: String.raw`\text{Target holders’ share} = \frac{N_{\text{new}}}{N_A + N_{\text{new}}}`,
      where: [[String.raw`N_{\text{new}}`, 'New shares issued to the target’s holders', 'shares'], [String.raw`N_A`, 'Buyer’s existing shares', 'shares']] },
  ],
  examples: [
    { level: 'simple', title: 'A share deal between two bakeries', fictional: true,
      setup: 'Ovenstone Bakeries (fictional) earns $100 million on 50 million shares and trades at $40.00, a P/E of 20. It offers $30.00 a share in its own shares for Crumbwell, which earns $20 million on 10 million shares. No synergies, no fees. Is the deal accretive?',
      steps: [
        'Ovenstone’s EPS: $100 million ÷ 50 million = $2.00. P/E paid: $30.00 ÷ ($20 million ÷ 10 million) = $30.00 ÷ $2.00 = 15.',
        'Exchange ratio: $30.00 ÷ $40.00 = 0.75; new shares 0.75 × 10 million = 7.5 million.',
        'Pro-forma EPS: ($100 + $20) million ÷ (50 + 7.5) million = $2.0870.',
        'Accretion: $2.0870 ÷ $2.00 − 1 = +4.35%. The P/E rule agrees: Ovenstone’s 20 is above the 15 it pays.',
      ],
      answer: 'Accretive: EPS rises from $2.00 to $2.09 (+4.35%), and Crumbwell’s holders own 7.5 ÷ 57.5 = 13.0% of the combined company.',
      interpretation: 'The accretion comes entirely from the P/E gap, with no synergies. Whether Ovenstone’s shareholders are better off depends on whether Crumbwell is worth $300 million, which EPS cannot tell them.' },
    { level: 'challenging', title: 'Cash, shares or half and half for Morrow & Pike', fictional: true,
      setup: `Work out Harbour Street’s ${DEAL.basisYear} EPS under each way of paying, with ${DEAL.basisYear}’s $${m1(syn30)} million of synergies and the $${DEAL.fees} million of fees borrowed at ${pc(DEAL.debtRate, 2)}%. Then find the breakeven synergies for the share deal.`,
      steps: [
        `Without the deal: $${m1(niH)} million ÷ ${H.shares} million = $${fx(epsH, 4)}. Synergies after tax: $${m1(syn30)} × 0.75 = $${m1(syn30 * 0.75)} million.`,
        `Cash: new debt $${m1(purchase)} + $${DEAL.fees} = $${m1(A.cash.newDebt)} million; after-tax interest $${m1(A.cash.afterTaxCost)} million. EPS ($${m1(niH)} + $${m1(niM)} + $${m1(syn30 * 0.75)} − $${m1(A.cash.afterTaxCost)}) ÷ ${H.shares} = $${fx(A.cash.eps, 4)}: ${sg(A.cash.accretion, 2)}.`,
        `Shares: ${fx(A.stock.newShares)} million new shares; only the fees are borrowed ($${m1(A.stock.afterTaxCost, 2)} million after tax). EPS $${m1(A.stock.netIncome)} ÷ ${fx(A.stock.shares)} = $${fx(A.stock.eps, 4)}: ${sg(A.stock.accretion, 2)}.`,
        `Half and half: debt $${m1(A.half.newDebt)} million, ${fx(A.half.newShares)} million new shares. EPS $${m1(A.half.netIncome)} ÷ ${fx(A.half.shares)} = $${fx(A.half.eps, 4)}: ${sg(A.half.accretion, 2)}.`,
        `Breakeven for shares: $${fx(epsH, 4)} × ${fx(A.stock.shares)} = $${m1(epsH * A.stock.shares)} million needed; without synergies earnings are $${m1(Z.stock.netIncome)} million; the gap ÷ 0.75 = $${m1(BE.stock)} million a year before tax.`,
      ],
      answer: `Cash ${sg(A.cash.accretion)}, half and half ${sg(A.half.accretion)}, shares ${sg(A.stock.accretion)}. The share deal needs $${m1(BE.stock)} million of pre-tax synergies a year to break even, against $${m1(synRun)} million at full run rate.`,
      interpretation: `Paying ${fx(pePaid, 1)} times earnings with shares valued at ${fx(peH, 1)} times dilutes heavily; no plausible synergy case closes the gap. Paying with ${pc(kdAT, 3)}% after-tax debt for a ${pc(ey, 2)}% earnings yield adds a little.` },
    { level: 'applied', title: 'The board’s recommendation on how to pay', fictional: true,
      setup: `Harbour Street’s board must recommend cash, shares or a mix. It has the EPS table, the value analysis (shareholders lose about $${m1(-npvHarbour)} million at $${fx(offer)} on the case’s synergies), leverage of ${fx(levNow)} times today, and lenders pricing the new debt at ${pc(DEAL.debtRate, 2)}%. Which should it choose, and what should it tell investors?`,
      steps: [
        `EPS favours cash (${sg(A.cash.accretion)} against ${sg(A.stock.accretion)}), but leverage would rise from ${fx(levNow)} to ${fx(levCash)} times, at the edge of investment grade or below it; the accretion depends on the ${pc(DEAL.debtRate, 2)}% rate holding.`,
        `Value: the deal loses about $${m1(-npvHarbour)} million for Harbour Street’s holders at $${fx(offer)}. In cash they bear all of it and all the synergy risk; in shares, Morrow & Pike’s holders, owning ${pc(ownT)}%, bear ${pc(ownT)}% of any shortfall.`,
        `Half and half: leverage ${fx(levHalf)} times, which keeps the rating within reach; dilution ${sg(A.half.accretion)} in 2030 and ${sg(R.half.accretion)} at run-rate synergies; Morrow & Pike’s holders own ${pc(A.half.ownership.target)}% and share a quarter of the risk.`,
        'What it should tell investors: the deal is judged on the value of the synergies against the premium, not on year-one EPS; the mix is chosen to protect the credit rating and to share the synergy risk with the sellers.',
      ],
      answer: `A mix (half and half) is the defensible choice: leverage ${fx(levHalf)} times instead of ${fx(levCash)}, the sellers sharing a quarter of the synergy risk, and dilution of ${pc(-R.half.accretion)}% at run-rate synergies. But no way of paying fixes a price above the walk-away value.`,
      interpretation: 'Financing decisions move EPS, risk and who bears the uncertainty; they do not change whether the price is right. The board’s real lever is the price.' },
  ],
  demo: [
    { widget: 'ad-mix', intro: 'Choose how much of the $38.00 is paid in shares, the synergies in 2030, Harbour Street’s share price and the interest rate on new debt. Watch EPS, ownership and leverage move together, and find the share price at which the all-share deal stops diluting.' },
  ],
  mistakes: [
    { title: 'Reading accretion as value creation', html: `A deal is accretive whenever the earnings yield paid beats the after-tax interest rate, or the buyer’s P/E beats the P/E paid. Harbour Street’s cash deal is accretive (${sg(A.cash.accretion)}) while its shareholders lose about $${m1(-npvHarbour)} million. Judge deals by NPV; use EPS to understand how they will be reported.` },
    { title: 'Leaving out the new shares or the interest', html: 'Adding the target’s earnings to the buyer’s without adding the shares issued (or the interest on the money borrowed) makes every deal look accretive. The financing cost belongs in the pro-forma EPS.' },
    { title: 'Using basic shares for the target', html: 'The buyer pays for options too. At $38.00 Morrow & Pike’s options add about a million shares by the treasury-stock method; leaving them out understates the price and the new shares.' },
    { title: 'Ignoring what the debt does to risk', html: 'A cash deal’s EPS gain comes with higher leverage, a weaker rating and riskier equity. A lower P/E on a higher EPS can leave the share price unchanged, or lower.' },
    { title: 'Quoting run-rate synergies for year one', html: `Synergies phase in. Harbour Street has $${m1(syn30)} million in 2030, not $${m1(synRun)} million; accretion in the first full year should use what will actually be achieved, net of integration costs if they fall in earnings.` },
  ],
  application: [
    { p: '<b>Investment bankers and the buyer’s finance team.</b> Every merger proposal comes with an accretion/dilution table like the one above, usually for two or three years and with sensitivities to the price, the mix and the synergies. Its use is to show how the deal will look in reported numbers and how long dilution lasts; the decision rests on the valuation in the previous lesson.' },
    { p: '<b>Credit analysts and rating agencies.</b> A rating analyst at an agency looks at the same deal through leverage: net debt to EBITDA before and after, how fast the buyer can pay the debt down from cash flow and synergies, and whether it has committed to issue shares or sell assets to protect the rating. A buyer that wants to stay investment grade may choose a mix of cash and shares for exactly that reason.' },
    { p: '<b>The target’s shareholders.</b> Morrow & Pike’s holders compare offers in different currencies. Cash is certain on completion; shares carry the buyer’s price risk and the synergy risk, and the right to share in the upside. A collar or a fixed-value structure changes who bears the price risk before completion; an earn-out ties part of the price to results after it.' },
    { case: `Harbour Street’s board proposes to pay half in cash and half in shares, borrowing $${m1(A.half.newDebt)} million. Morrow & Pike’s board, advised that Ironbridge Capital could pay about $32 a share, now has two very different buyers to compare. The next lesson builds Ironbridge’s leveraged buyout.` },
  ],
  summary: [
    'Pro-forma EPS = (buyer’s + target’s earnings + after-tax synergies − after-tax financing cost) ÷ (buyer’s shares + new shares).',
    `Shares: accretive if the buyer’s P/E exceeds the P/E paid. Harbour Street (${fx(peH, 1)}×) paying ${fx(pePaid, 1)}× dilutes: ${sg(A.stock.accretion)} in 2030; Morrow & Pike’s holders would own ${pc(ownT, 0)}%.`,
    `Cash: accretive if the earnings yield paid (${pc(ey, 2)}%) exceeds the after-tax cost of debt (${pc(kdAT, 3)}%): ${sg(A.cash.accretion)}; half and half ${sg(A.half.accretion)}.`,
    `Breakeven synergies for the share deal are $${m1(BE.stock)} million a year, ${fx(BE.stock / synRun, 1)} times the run rate.`,
    'Accretion is not value: it ignores the price beyond its interest cost, risk, later years and accounting choices.',
    `A cash deal would take Harbour Street’s leverage from ${fx(levNow)} to ${fx(levCash)} times EBITDA, risking its investment-grade rating and raising its spreads.`,
    'Cash puts all the synergy risk on the buyer; shares share it with the target’s holders; collars limit price risk before completion; earn-outs tie part of the price to results.',
  ],
  glossary: [
    { term: 'Pro-forma EPS', def: 'Earnings per share calculated as if a deal had already happened: the combined earnings, synergies and financing costs over the combined share count.' },
    { term: 'Accretive', def: 'Describes a deal that raises the buyer’s earnings per share above what it would have been without the deal, for a stated year.' },
    { term: 'Dilutive', def: 'Describes a deal that lowers the buyer’s earnings per share below what it would have been without the deal, for a stated year.' },
    { term: 'Exchange ratio', def: 'The number of the buyer’s shares given for each share of the target in a share deal.' },
    { term: 'Earnings yield', def: 'Earnings per share divided by the share price: the inverse of the P/E ratio.' },
    { term: 'Breakeven synergies', def: 'The pre-tax synergies that leave a buyer’s pro-forma earnings per share equal to what they would have been without the deal.' },
    { term: 'Fixed-value collar', def: 'A term of a share deal that lets the exchange ratio float to deliver a fixed value while the buyer’s share price stays within a range, and fixes the ratio at its limit outside the range.' },
    { term: 'Earn-out', def: 'Part of an acquisition price paid later only if the acquired business meets stated performance targets.' },
  ],
  references: [
    { text: 'IFRS Foundation. <i>IFRS 3 Business Combinations</i> (summary of the standard: fair values of identifiable assets and liabilities; goodwill).', url: 'https://www.ifrs.org/issued-standards/list-of-standards/ifrs-3-business-combinations/', checked: '2026-12-18' },
    { text: 'IFRS Foundation. <i>IAS 38 Intangible Assets</i> (summary: finite-life intangibles amortised; indefinite-life intangibles tested annually).', url: 'https://www.ifrs.org/issued-standards/list-of-standards/ias-38-intangible-assets/', checked: '2026-12-18' },
    { text: 'IFRS Foundation. <i>IAS 36 Impairment of Assets</i> (summary: goodwill acquired in a business combination tested every year).', url: 'https://www.ifrs.org/issued-standards/list-of-standards/ias-36-impairment-of-assets/', checked: '2026-12-18' },
    { text: 'Herron, T. L. &amp; Herbold, J. (2019, 1 March). Private company GAAP alternatives: It’s not too late. <i>Journal of Accountancy</i> (US GAAP: goodwill tested for impairment, or amortised over ten years or less by private companies that elect to).', url: 'https://www.journalofaccountancy.com/issues/2019/mar/private-company-gaap-alternatives/', checked: '2026-12-18' },
    { text: 'Cain, M. D., Denis, D. J. &amp; Denis, D. K. (2011). Earnouts: A study of financial contracting in acquisition agreements. <i>Journal of Accounting and Economics</i>, 51(1), 151–170 (abstract).', url: 'https://econpapers.repec.org/RePEc:eee:jaecon:v:51:y:2011:i:1:p:151-170', checked: '2026-12-18' },
    { text: 'Andrade, G., Mitchell, M. &amp; Stafford, E. (2001). New evidence and perspectives on mergers. <i>Journal of Economic Perspectives</i>, 15(2), 103–120 (abstract: most 1990s mergers were stock swaps).', url: 'https://www.aeaweb.org/articles?id=10.1257/jep.15.2.103', checked: '2026-12-18' },
  ],
  checks: [
    // inputs
    { what: 'Offer', value: 38, shown: 38.00 },
    { what: 'Purchase $m', value: 38 * 40 + 1.2 * 20 + 0.9 * 12 + 0.7 * 4, shown: 1557.6, tol: 0.05 },
    { what: 'Debt rate %', value: DEAL.debtRate * 100, shown: 6.50 },
    { what: 'Harbour price', value: H.june30.price, shown: 19.50 },
    { what: 'Fees', value: DEAL.fees, shown: 25 },
    { what: 'Basis year', value: DEAL.basisYear, shown: 2030 },
    { what: 'Harbour shares', value: H.shares, shown: 120 },
    { what: 'Harbour NI 2030', value: (304.5 * 1.05 ** 2 - 62) * 0.75, shown: 205.3, tol: 0.05 },
    { what: 'Harbour EPS 2030', value: (304.5 * 1.05 ** 2 - 62) * 0.75 / 120, shown: 1.7107, tol: 0.00005 },
    { what: 'Harbour EBIT FY2028', value: H.fy2028.ebit, shown: 304.5, tol: 0.05 },
    { what: 'Harbour growth %', value: H.growth * 100, shown: 5 },
    { what: 'Harbour interest', value: H.fy2028.interest, shown: 62.0, tol: 0.05 },
    { what: 'Tax %', value: TAX * 100, shown: 25 },
    { what: 'Morrow EBIT 2030', value: 820.8 * 1.08 * 1.07 * 0.121, shown: 114.8, tol: 0.05 },
    { what: 'Morrow interest', value: M.fy2028.interest, shown: 9.0, tol: 0.05 },
    { what: 'Morrow NI 2030', value: (820.8 * 1.08 * 1.07 * 0.121 - 9) * 0.75, shown: 79.3, tol: 0.05 },
    { what: '2030 synergies', value: 18 * 0.4 + 50 * 0.25 * 0, shown: 7.2, tol: 0.05 },
    { what: 'Run-rate synergies', value: 18 + 50 * 0.25, shown: 30.5, tol: 0.05 },
    { what: '2030 synergies after tax', value: 7.2 * 0.75, shown: 5.4, tol: 0.05 },
    // share deal
    { what: 'Exchange ratio', value: 38 / 19.5, shown: 1.9487, tol: 0.00005 },
    { what: 'Diluted shares', value: 40 + 37.6 / 38, shown: 40.99 },
    { what: 'New shares (stock)', value: 1557.6 / 19.5, shown: 79.88 },
    { what: 'Morrow ownership %', value: 79.8769 / (120 + 79.8769) * 100, shown: 40.0, tol: 0.05 },
    { what: 'Morrow ownership % 0dp', value: 79.8769 / (120 + 79.8769) * 100, shown: 40, tol: 0.5 },
    { what: 'Fees interest after tax (stock)', value: 25 * 0.065 * 0.75, shown: 1.2, tol: 0.05 },
    { what: 'Fees interest after tax 2dp', value: 25 * 0.065 * 0.75, shown: 1.22, tol: 0.005 },
    { what: 'Stock NI', value: 205.2834 + 79.3279 + 5.4 - 1.21875, shown: 288.8, tol: 0.05 },
    { what: 'Stock shares', value: 120 + 1557.6 / 19.5, shown: 199.88 },
    { what: 'Stock EPS', value: (205.2834 + 79.3279 + 5.4 - 1.21875) / (120 + 1557.6 / 19.5), shown: 1.4449, tol: 0.00005 },
    { what: 'Stock dilution %', value: (1 - 1.444852 / 1.710695) * 100, shown: 15.5, tol: 0.05 },
    { what: 'Stock dilution 2dp', value: (1.444852 / 1.710695 - 1) * 100, shown: -15.54, tol: 0.005 },
    // cash deal
    { what: 'Cash new debt', value: 1557.6 + 25, shown: 1582.6, tol: 0.05 },
    { what: 'Cash after-tax interest', value: 1582.6 * 0.065 * 0.75, shown: 77.2, tol: 0.05 },
    { what: 'Cash EPS', value: (205.2834 + 79.3279 + 5.4 - 1582.6 * 0.065 * 0.75) / 120, shown: 1.7738, tol: 0.00005 },
    { what: 'Cash accretion %', value: (1.77383 / 1.710695 - 1) * 100, shown: 3.7, tol: 0.05 },
    { what: 'Cash accretion 2dp', value: (1.77383 / 1.710695 - 1) * 100, shown: 3.69, tol: 0.005 },
    // half
    { what: 'Half new debt', value: 1557.6 / 2 + 25, shown: 803.8, tol: 0.05 },
    { what: 'Half new shares', value: 778.8 / 19.5, shown: 39.94 },
    { what: 'Half NI', value: 205.2834 + 79.3279 + 5.4 - 803.8 * 0.065 * 0.75, shown: 250.8, tol: 0.05 },
    { what: 'Half shares', value: 120 + 778.8 / 19.5, shown: 159.94 },
    { what: 'Half EPS', value: (205.2834 + 79.3279 + 5.4 - 803.8 * 0.065 * 0.75) / (120 + 778.8 / 19.5), shown: 1.5683, tol: 0.00005 },
    { what: 'Half dilution %', value: (1 - 1.568266 / 1.710695) * 100, shown: 8.3, tol: 0.05 },
    { what: 'Half dilution 2dp', value: (1.568266 / 1.710695 - 1) * 100, shown: -8.33, tol: 0.005 },
    { what: 'Half ownership %', value: 39.9385 / 159.9385 * 100, shown: 25.0, tol: 0.05 },
    // run rate
    { what: 'Run-rate cash %', value: ((205.2834 + 79.3279 + 30.5 * 0.75 - 77.15175) / 120 / 1.710695 - 1) * 100, shown: 12.2, tol: 0.05 },
    { what: 'Run-rate stock %', value: ((205.2834 + 79.3279 + 30.5 * 0.75 - 1.21875) / 199.87692 / 1.710695 - 1) * 100, shown: -10.4, tol: 0.05 },
    { what: 'Run-rate half %', value: ((205.2834 + 79.3279 + 30.5 * 0.75 - 39.18525) / 159.93846 / 1.710695 - 1) * 100, shown: -1.9, tol: 0.05 },
    { what: 'Run-rate half % positive', value: -((205.2834 + 79.3279 + 30.5 * 0.75 - 39.18525) / 159.93846 / 1.710695 - 1) * 100, shown: 1.9, tol: 0.05 },
    // P/E rule
    { what: 'Harbour P/E 2030', value: 19.5 / 1.710695, shown: 11.40 },
    { what: 'Harbour P/E 1dp', value: 19.5 / 1.710695, shown: 11.4, tol: 0.05 },
    { what: 'Morrow EPS 2030 bought', value: 79.3279 / 40.98947, shown: 1.9353, tol: 0.00005 },
    { what: 'P/E paid', value: 38 / (79.3279 / 40.98947), shown: 19.63 },
    { what: 'P/E paid 1dp', value: 38 / (79.3279 / 40.98947), shown: 19.6, tol: 0.05 },
    { what: 'Stock no-synergy dilution %', value: -((205.2834 + 79.3279 - 1.21875) / 199.87692 / 1.710695 - 1) * 100, shown: 17.1, tol: 0.05 },
    // cash rule
    { what: 'Earnings yield %', value: 79.3279 / 1557.6 * 100, shown: 5.09 },
    { what: 'After-tax debt %', value: 6.5 * 0.75, shown: 4.875, tol: 0.0005 },
    { what: 'Cash no-synergy accretion 2dp', value: ((205.2834 + 79.3279 - 77.15175) / 120 / 1.710695 - 1) * 100, shown: 1.06, tol: 0.005 },
    { what: 'Break-even rate %', value: 79.3279 / (1557.6 * 0.75) * 100, shown: 6.79 },
    // breakeven
    { what: 'Stock needed earnings', value: 1.710695 * 199.87692, shown: 341.9, tol: 0.05 },
    { what: 'Stock NI no synergies', value: 205.2834 + 79.3279 - 1.21875, shown: 283.4, tol: 0.05 },
    { what: 'Breakeven stock', value: (1.710695 * 199.87692 - (205.2834 + 79.3279 - 1.21875)) / 0.75, shown: 78.0, tol: 0.05 },
    { what: 'Breakeven stock ÷ run rate', value: 78.048 / 30.5, shown: 2.6, tol: 0.05 },
    { what: 'Breakeven half', value: (1.710695 * 159.93846 - (205.2834 + 79.3279 - 39.18525)) / 0.75, shown: 37.6, tol: 0.05 },
    { what: 'Cash cushion', value: -(1.710695 * 120 - (205.2834 + 79.3279 - 77.15175)) / 0.75, shown: 2.9, tol: 0.05 },
    // value
    { what: 'Harbour holders lose $m', value: 1557.6 + 25 - D.morrow.equity - X.synergyNpv, shown: 146.9, tol: 0.05 },
    { what: 'WACC %', value: D.morrow.costOfCapital.wacc * 100, shown: 9.11 },
    // leverage
    { what: 'Harbour net debt', value: 1150 - 70, shown: 1080.0, tol: 0.05 },
    { what: 'Harbour leverage now', value: 1080 / 430.5, shown: 2.51 },
    { what: 'Morrow net debt', value: 160 - 36, shown: 124.0, tol: 0.05 },
    { what: 'Combined EBITDA', value: 430.5 + 127.2, shown: 557.7, tol: 0.05 },
    { what: 'Leverage cash', value: (1080 + 1582.6 + 124) / 557.7, shown: 5.00 },
    { what: 'Leverage half', value: (1080 + 778.8 + 25 + 124) / 557.7, shown: 3.60 },
    { what: 'Leverage stock', value: (1080 + 25 + 124) / 557.7, shown: 2.20 },
    { what: 'BBB spread', value: MARKET.spreads.BBB * 100, shown: 1.40 },
    { what: 'BB spread', value: MARKET.spreads.BB * 100, shown: 2.80 },
    { what: 'Spread of new debt', value: (0.065 - 0.0483) * 100, shown: 1.67 },
    { what: 'Ten-year yield', value: MARKET.rf * 100, shown: 4.83 },
    // synergy risk
    { what: 'Synergy NPV', value: X.synergy.pvCost + X.synergy.pvRevenue - X.synergy.pvIntegration, shown: 241.8, tol: 0.05 },
    { what: 'Harbour share of shortfall', value: 120 / 199.87692 * 241.8056, shown: 145.2, tol: 0.05 },
    { what: 'Morrow share of shortfall', value: 79.87692 / 199.87692 * 241.8056, shown: 96.6, tol: 0.05 },
    // collar
    { what: 'Collar low', value: 18, shown: 18.00 },
    { what: 'Collar high', value: 21, shown: 21.00 },
    { what: 'Price low', value: 17, shown: 17.00 },
    { what: 'Price high', value: 23, shown: 23.00 },
    { what: 'Ratio at 17', value: 38 / 18, shown: 2.1111, tol: 0.00005 },
    { what: 'Value at 17', value: 38 / 18 * 17, shown: 35.89 },
    { what: 'Ratio at 23', value: 38 / 21, shown: 1.8095, tol: 0.00005 },
    { what: 'Value at 23', value: 38 / 21 * 23, shown: 41.62 },
    { what: 'Private-company goodwill amortisation, years', value: 10, shown: 10 },
    // bakery example
    { what: 'Ovenstone EPS', value: 100 / 50, shown: 2.00 },
    { what: 'Ovenstone price', value: 40, shown: 40.00 },
    { what: 'Ovenstone P/E', value: 40 / 2, shown: 20 },
    { what: 'Crumbwell price', value: 30, shown: 30.00 },
    { what: 'P/E paid bakery', value: 30 / (20 / 10), shown: 15 },
    { what: 'Exchange ratio bakery', value: 30 / 40, shown: 0.75 },
    { what: 'New shares bakery', value: 0.75 * 10, shown: 7.5 },
    { what: 'Pro-forma EPS bakery', value: 120 / 57.5, shown: 2.0870, tol: 0.00005 },
    { what: 'Pro-forma EPS bakery 2dp', value: 120 / 57.5, shown: 2.09 },
    { what: 'Bakery accretion', value: (120 / 57.5 / 2 - 1) * 100, shown: 4.35 },
    { what: 'Bakery ownership', value: 7.5 / 57.5 * 100, shown: 13.0, tol: 0.05 },
    { what: 'Bakery total shares', value: 50 + 7.5, shown: 57.5, tol: 0.05 },
    { what: 'Bakery Crumbwell value', value: 30 * 10, shown: 300 },
    { what: 'Bakery earnings', value: 100 + 20, shown: 120 },
    { what: 'Ovenstone NI', value: 100, shown: 100 },
    { what: 'Ovenstone shares', value: 50, shown: 50 },
    { what: 'Crumbwell NI', value: 20, shown: 20 },
    { what: 'Crumbwell shares', value: 10, shown: 10 },
    { what: 'Ironbridge about', value: D.lbo.max.perShare, shown: 32, tol: 0.5 },
  ],
};
