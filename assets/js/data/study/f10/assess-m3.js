// assess-m3.js — F10 module 3 test: Deals and restructuring (mergers-and-acquisitions, accretion-and-dilution,
// leveraged-buyouts, distress-and-restructuring). No hints; full solutions shown on review. Holbeck Foods, Mallard
// Snacks, Garside Retail, Langdale Dairies, Calver Capital, Redmire Packaging, Hawes Outdoor, Brigham Hotels and every
// figure about them are fictional and introduced here.
import { TAX } from './case.js?v=48';
import * as DL from '../../../core/deals.js?v=48';

const pc = (x, d = 1) => (x * 100).toFixed(d);
const f1 = (x) => x.toFixed(1), f2 = (x) => x.toFixed(2);

// Holbeck Foods bids for Mallard Snacks: the market's verdict on the announcement day ($ millions)
const HB = { cap: 4000, fall: 0.03 }, MS = { shares: 40, before: 20.00, after: 25.50, offer: 26.00 };
const hbChange = -HB.cap * HB.fall, msChange = MS.shares * (MS.after - MS.before), netChange = hbChange + msChange;
// Garside Retail: the interest rate at which a debt-financed cash deal leaves EPS unchanged
const GR = { ni: 240, shares: 120, targetNi: 36, price: 600 };
const grRate = GR.targetNi / (GR.price * (1 - TAX));
// Langdale Dairies: pre-tax synergies that keep an all-share deal from diluting EPS
const LD = { ni: 300, shares: 150, targetNi: 40, newShares: 25 };
const ldEps = LD.ni / LD.shares, ldSyn = (ldEps * (LD.shares + LD.newShares) - LD.ni - LD.targetNi) / (1 - TAX);
// Calver Capital's buyout: a dividend recapitalisation in year 2, then the sale in year 5
const CC = { equityIn: 300, dividend: 120, divYear: 2, exitEquity: 650, exitYear: 5 };
const ccFlows = [-CC.equityIn, 0, CC.dividend, 0, 0, CC.exitEquity];
const ccIrr = DL.irr(ccFlows);
const ccMoic = (CC.dividend + CC.exitEquity) / CC.equityIn;
// Redmire Packaging: debt capacity under a leverage limit and an interest-cover test
const RP = { ebitda: 80, maxLeverage: 5.5, minCover: 2.25, rate: 0.09 };
const rpByLeverage = RP.maxLeverage * RP.ebitda, rpByCover = RP.ebitda / RP.minCover / RP.rate;
const rpDebt = Math.min(rpByLeverage, rpByCover);
// Hawes Outdoor's plan: what the senior notes receive per 100 of face
const HO = { notesFace: 400, equityShare: 0.80, equityValue: 250, bought: 30 };
const hoPer100 = HO.equityShare * HO.equityValue / HO.notesFace * 100;
// Brigham Hotels: where the fulcrum sits
const BH = { value: 600, claims: [{ class: 'Secured bank loan', amount: 250, secured: true }, { class: 'Senior notes', amount: 500 }, { class: 'Subordinated notes', amount: 200 }] };
const bhSeniorShare = (BH.value - 250) / 500;

export const items = [
  {
    id: 'f10-m3-1', lesson: 'mergers-and-acquisitions', type: 'num', kind: 'applied',
    prompt: `Holbeck Foods (market value $${HB.cap.toLocaleString('en-US')} million) offers $${f2(MS.offer)} a share in cash for Mallard Snacks, whose ${MS.shares} million shares traded at $${f2(MS.before)} before the news. On the day of the announcement Holbeck’s shares fall ${pc(HB.fall, 0)}% and Mallard’s rise to $${f2(MS.after)}. Taking the two price moves together, how much value does the market think the deal creates ($ million)?`,
    answer: netChange, check: () => -4000 * 0.03 + 40 * (25.5 - 20), unit: '$ million', places: 0, tol: 0.5,
    wrong: [
      { value: msChange, say: 'That is Mallard’s gain alone. Holbeck’s shareholders lost value on the same news; add the two changes.' },
      { value: MS.shares * (MS.offer - MS.before), say: 'That is the premium offered. The question is what the two share prices together say the deal is worth.' },
      { value: hbChange, say: 'That is Holbeck’s loss alone: it says Holbeck is paying away more than it gains, not that the deal destroys value overall.' },
    ],
    solution: `Holbeck: −3% × 4,000 = −$${-hbChange} million. Mallard: 40 × (25.50 − 20.00) = +$${msChange} million. Together +$${netChange} million: the market expects the deal to create about $${netChange} million (synergies less costs), but Mallard’s holders take all of it and more. Mallard trading below the $26 offer also prices in some chance that the deal fails, so the true estimate is a little higher.`,
  },
  {
    id: 'f10-m3-2', lesson: 'mergers-and-acquisitions', type: 'mc', kind: 'conceptual',
    prompt: 'A buyer’s synergy case discounts its cost savings at its WACC but the extra sales it expects from the deal at a higher rate. Why?',
    options: ['Extra sales hang on customers’ and rivals’ choices, so they are less certain', 'Extra sales arrive later, and a higher rate is the way to allow for the delay', 'Cost savings escape tax, so they need no extra margin of safety', 'Extra sales are the larger figure, so a higher rate keeps the total prudent'],
    answer: 0,
    feedback: { 1: 'Timing belongs in the cash flows (the phase-in), not in the rate; the rate reflects risk.', 2: 'Both are taxed: savings raise taxable profit just as extra sales do.', 3: 'Raising a rate because a number is large is arbitrary; the rate should match the risk of the cash flow.' },
    solution: 'Cost savings are largely in the buyer’s control (closing a warehouse, merging purchasing). Revenue synergies depend on customers buying more and rivals not responding, and they rise and fall with the economy, so they are riskier and get a higher rate (the case’s deal uses 11%). Both are counted after tax and phased in over time.',
  },
  {
    id: 'f10-m3-3', lesson: 'accretion-and-dilution', type: 'num', kind: 'numerical',
    prompt: `Garside Retail earns $${GR.ni} million on ${GR.shares} million shares. It will pay $${GR.price} million in cash, all borrowed, for a chain that earns $${GR.targetNi} million after tax. With no synergies or fees and a ${pc(TAX, 0)}% tax rate, at what pre-tax interest rate on the new debt would the deal leave Garside’s EPS unchanged (%, 2 decimals)?`,
    answer: Math.round(grRate * 1e4) / 100, check: () => 36 / 600 / 0.75 * 100, unit: '%', places: 2, tol: 0.01,
    wrong: [
      { value: Math.round(GR.targetNi / GR.price * 1e4) / 100, say: 'That is the target’s earnings yield at the price, 36 ÷ 600. Interest is deductible, so the after-tax cost equals 36 when the pre-tax rate is higher.' },
      { value: Math.round(GR.targetNi / GR.price * (1 - TAX) * 1e4) / 100, say: 'Divide by (1 − tax), don’t multiply: the deal breaks even when 600 × r × (1 − 0.25) = 36.' },
    ],
    solution: `A cash deal adds no shares, so EPS is unchanged when the target’s earnings just cover the after-tax interest: 600 × r × 0.75 = 36, r = 36 ÷ 450 = ${pc(grRate, 2)}%. Borrow more cheaply and the deal is accretive, whatever it does to value.`,
  },
  {
    id: 'f10-m3-4', lesson: 'accretion-and-dilution', type: 'mc', kind: 'conceptual',
    prompt: 'A buyer whose shares trade at 20 times earnings offers its own shares for a target, at a price of 15 times the target’s earnings. With no synergies or fees, what happens to the buyer’s earnings per share?',
    options: ['They rise: it issues shares priced at 20× to buy earnings at 15×', 'They fall, because new shares always dilute the existing holders’ earnings', 'Nothing: shares and earnings both grow in the same proportion', 'They rise only if the target grows faster than the buyer afterwards'],
    answer: 0,
    feedback: { 1: 'New shares dilute only if the earnings they buy are smaller, per share issued, than the buyer’s own: here each new share brings 20 ÷ 15 times as much.', 2: 'The proportions differ unless the two P/E ratios are equal.', 3: 'The effect on next year’s EPS comes from the prices paid, not from later growth.' },
    solution: 'In an all-share deal EPS rises when the buyer’s P/E is above the P/E it pays. Each $20 share issued (earning $1 at 20×) buys $20 of target at 15×, earning $1.33. Accretion says nothing about value: the buyer’s higher P/E may reflect faster growth that the target lacks.',
  },
  {
    id: 'f10-m3-5', lesson: 'accretion-and-dilution', type: 'num', kind: 'applied',
    prompt: `Langdale Dairies earns $${LD.ni} million on ${LD.shares} million shares. It will issue ${LD.newShares} million new shares to buy a dairy that earns $${LD.targetNi} million after tax. Tax is ${pc(TAX, 0)}%. What pre-tax synergies a year would the deal need for Langdale’s EPS not to fall ($ million, 2 decimals)?`,
    answer: Math.round(ldSyn * 100) / 100, check: () => (2 * 175 - 340) / 0.75, unit: '$ million', places: 2, tol: 0.01,
    wrong: [
      { value: Math.round(ldSyn * (1 - TAX) * 100) / 100, say: 'That is the after-tax figure. Synergies are taxed, so the pre-tax amount is that ÷ (1 − 0.25).' },
      { value: 0, say: 'Without synergies EPS falls from $2.00 to 340 ÷ 175 = $1.94: the dairy’s earnings are too small for the shares issued.' },
    ],
    solution: `EPS today = 300 ÷ 150 = $${f2(ldEps)}. To keep it, the combined company must earn ${f2(ldEps)} × 175 = $${f1(ldEps * 175)} million; it earns 300 + 40 = $340 million, so it needs $${f1(ldEps * 175 - 340)} million more after tax, or ${f1(ldEps * 175 - 340)} ÷ 0.75 = $${f2(ldSyn)} million before tax.`,
  },
  {
    id: 'f10-m3-6', lesson: 'leveraged-buyouts', type: 'num', kind: 'numerical',
    prompt: `Calver Capital puts $${CC.equityIn} million of equity into a buyout. At the end of year ${CC.divYear} the company borrows more and pays Calver a dividend of $${CC.dividend} million; at the end of year ${CC.exitYear} Calver sells its stake for $${CC.exitEquity} million. What IRR does Calver earn (%, 2 decimals)?`,
    answer: Math.round(ccIrr * 1e4) / 100, check: () => DL.solve((r) => -300 + 120 / (1 + r) ** 2 + 650 / (1 + r) ** 5, 0, 1) * 100, unit: '%', places: 2, tol: 0.02,
    wrong: [
      { value: Math.round((ccMoic ** (1 / 5) - 1) * 1e4) / 100, say: 'That treats the dividend as if it arrived at the exit. Cash returned in year 2 counts for more: solve for the rate that discounts both payments to $300 million.' },
      { value: Math.round(((CC.exitEquity / CC.equityIn) ** (1 / 5) - 1) * 1e4) / 100, say: 'That leaves out the dividend. Every cash flow to the sponsor counts.' },
    ],
    solution: `Solve 300 = 120 ÷ (1 + r)² + 650 ÷ (1 + r)⁵: r = ${pc(ccIrr, 2)}%. The multiple of money is (120 + 650) ÷ 300 = ${f2(ccMoic)}×, which alone would give ${pc(ccMoic ** 0.2 - 1, 2)}% over five years; getting $120 million back early lifts the IRR without changing the multiple, which is why sponsors like dividend recapitalisations and why investors look at both measures.`,
  },
  {
    id: 'f10-m3-7', lesson: 'leveraged-buyouts', type: 'mc', kind: 'conceptual',
    prompt: 'A buyout firm says: “We need a 20% IRR, so 20% is our cost of capital, and any company is worth to us its free cash flows discounted at 20%.” What is wrong with this?',
    options: ['Nothing: a sponsor’s required return is by definition its cost of capital', 'It is a target IRR on levered equity, not a rate for the business', 'The 20% is too low, as buyout equity is riskier than any listed share', 'It should use its cost of debt, because most of the price is borrowed'],
    answer: 1,
    feedback: { 0: 'A cost of capital is the return investors could earn elsewhere at the same risk. The target sits well above that, to allow for fees, illiquidity and plans that tend to be optimistic.', 2: 'For the steady, mature businesses buyouts favour, the cost of equity even at buyout leverage is usually well below 20%; and the target applies to the equity, not to the whole firm’s cash flows.', 3: 'The debt’s cost is the lenders’ return; the business’s cash flows carry the business’s risk, whoever finances it.' },
    solution: 'The hurdle is a target return on the sponsor’s heavily levered equity. Applied to free cash flows, which belong to lenders and shareholders together, it mixes up the two: the business is worth its cash flows at its WACC whoever owns it. The sponsor’s question is different: given the price and the debt, does its equity earn 20%?',
  },
  {
    id: 'f10-m3-8', lesson: 'leveraged-buyouts', type: 'num', kind: 'applied',
    prompt: `Lenders to a buyout of Redmire Packaging (EBITDA $${RP.ebitda} million) will lend up to ${f1(RP.maxLeverage)} times EBITDA, as long as EBITDA is at least ${f2(RP.minCover)} times the interest. The debt would cost ${pc(RP.rate, 0)}% a year. How much can the sponsor borrow ($ million, 1 decimal)?`,
    answer: Math.round(rpDebt * 10) / 10, check: () => Math.min(5.5 * 80, 80 / 2.25 / 0.09), unit: '$ million', places: 1, tol: 0.1,
    wrong: [
      { value: rpByLeverage, say: 'That meets the leverage limit, but its interest of $39.6 million would leave EBITDA only 2.02 times the interest. The cover test binds first.' },
      { value: Math.round(RP.ebitda / RP.minCover * 10) / 10, say: 'That is the most interest EBITDA can cover. Divide by the 9% rate to get the debt that interest serves.' },
    ],
    solution: `Leverage limit: 5.5 × 80 = $${rpByLeverage} million. Cover test: interest ≤ 80 ÷ 2.25 = $${(RP.ebitda / RP.minCover).toFixed(2)} million, so debt ≤ ${(RP.ebitda / RP.minCover).toFixed(2)} ÷ 0.09 = $${f1(rpByCover)} million. The lower of the two binds: $${f1(rpDebt)} million. At higher rates the cover test, not the multiple, sets how much a buyout can borrow.`,
  },
  {
    id: 'f10-m3-9', lesson: 'distress-and-restructuring', type: 'num', kind: 'numerical',
    prompt: `Under Hawes Outdoor’s plan of reorganisation, the holders of its $${HO.notesFace} million of senior notes receive ${pc(HO.equityShare, 0)}% of the new shares, and the plan values all the new equity at $${HO.equityValue} million. The notes trade at ${HO.bought} per 100. What is each 100 of face worth at the plan’s values ($)?`,
    answer: hoPer100, check: () => 0.8 * 250 / 400 * 100, unit: '$', places: 1, tol: 0.05,
    wrong: [
      { value: HO.equityValue / HO.notesFace * 100, say: 'The notes get 80% of the new equity, not all of it.' },
      { value: HO.equityShare * 100, say: 'That is their share of the shares. Their value per 100 of face is 80% × $250 million ÷ $400 million of face.' },
    ],
    solution: `The notes receive 0.80 × 250 = $200 million of new equity for $400 million of face: $${f1(hoPer100)} per 100. Bought at ${HO.bought}, that is a gain of ${pc(hoPer100 / HO.bought - 1, 0)}% if the business proves worth what the plan says; the notes are the fulcrum, so their return rises and falls with the reorganised firm’s value.`,
  },
  {
    id: 'f10-m3-10', lesson: 'distress-and-restructuring', type: 'mc', kind: 'conceptual',
    prompt: 'Why will a lender put new money into a company that has just filed for Chapter 11?',
    options: ['Filing cancels the old debts, so the new lender is the only creditor left', 'The court can give the new loan priority, even a lien ahead of existing ones', 'The government guarantees loans made to companies under Chapter 11', 'The new loan turns into the company’s equity if the plan fails'],
    answer: 1,
    feedback: { 0: 'The old claims survive the filing; the automatic stay only stops creditors from collecting while the case runs.', 2: 'Nothing in Chapter 11 guarantees the loan; the protection comes from where the court ranks it.', 3: 'A failed plan leads towards liquidation, where a loan with priority is paid first rather than converted.' },
    solution: 'Under section 364 the court can authorise DIP financing and, if credit can’t be found otherwise, rank it ahead of other administrative expenses, secure it on unencumbered assets or even give it a lien equal or senior to existing liens, as long as the existing lienholders are adequately protected. That ranking makes lending to a bankrupt company safe enough to do.',
  },
  {
    id: 'f10-m3-11', lesson: 'distress-and-restructuring', type: 'mc', kind: 'applied',
    prompt: `Brigham Hotels is reorganised at a value of $${BH.value} million. It owes a bank $250 million, fully covered by the hotels the loan is secured on; then $500 million of senior unsecured notes; then $200 million of notes subordinated to them. Under absolute priority, which class is the fulcrum, the one paid partly and so given most of the new equity?`,
    options: ['The bank, whose $250 million loan is secured', 'The holders of the $500 million of senior notes', 'The holders of the $200 million of subordinated notes', 'The shareholders, whose old shares are cancelled'],
    answer: 1,
    feedback: { 0: 'The bank is covered in full, so it is paid in full (in cash or new debt) and has no reason to want equity.', 2: 'Nothing is left for them: the senior notes take everything above the bank’s claim and are still short.', 3: 'Shareholders rank last and receive nothing while any creditor is short.' },
    solution: `After the bank’s $250 million, $${BH.value - 250} million is left for $500 million of senior notes: they recover ${pc(bhSeniorShare, 0)}%, mostly in new shares, and so will control the company. The subordinated notes and the shareholders receive nothing. Distressed investors buy the fulcrum class because its recovery moves with the value of the business.`,
  },
];
