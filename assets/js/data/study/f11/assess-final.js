// assess-final.js — F11 final test: two items on each of the eleven lessons. No hints; full solutions shown on review.
// Tern’s loan terms and the Sedge Valley concession are the case’s (fictional); every other fund, company, database and
// figure is fictional and introduced here.
import { TERN, SEDGE_VALLEY } from './case.js?v=49';
import * as AL from '../../../core/alts.js?v=49';

const pc = (x, d = 1) => (x * 100).toFixed(d);
const f2 = (x) => x.toFixed(2);

// a pension fund that sold a private stake at a discount
const PF = { paid: 40, value: 50, years: 3, want: 0.04 };
const pfBid = PF.paid * (1 + PF.want) ** PF.years / PF.value;
// a fee offset
const FO = { size: 1200, fee: 0.02, txn: 2.5, monitor: 0.5, offset: 0.8 };
const foFee = FO.size * FO.fee / 4 - FO.offset * (FO.txn + FO.monitor);
// an LP’s IRR on two calls, a distribution and a NAV
const IR = [{ date: '2025-06-30', cf: -50 }, { date: '2026-06-30', cf: -50 }, { date: '2028-06-30', cf: 60 }, { date: '2029-06-30', cf: 80 }];
const irIrr = AL.xirr(IR);
const irMultiple = AL.fundMultiples({ flows: IR.slice(0, 3), nav: 80 }).tvpi;
// a buyout fund’s uncalled commitments
const DP = { size: 1000, invested: 620, fees: 60 };
const dpLeft = DP.size - DP.invested - DP.fees;
// a founder’s stake after a Series A with a pool
const FD = { before: 0.6, investor: 0.2, pool: 0.1 };
const fdAfter = FD.before * (1 - FD.investor - FD.pool);
// a borrower’s interest cover at Tern’s terms, before and after a rise in the base rate
const L = TERN.loan, lev = parseFloat(L.leverage), rise = 0.02;
const coverNow = 1 / (lev * (Math.max(L.base, L.floor) + L.spread));
const coverUp = 1 / (lev * (Math.max(L.base + rise, L.floor) + L.spread));
// a hedge fund’s gross return from its net
const HN = { net: 0.085, mgmt: 0.015, perf: 0.15 };
const hnGross = HN.net / (1 - HN.perf) + HN.mgmt;
// a levered property return
const LP = { unlev: 0.07, debtShare: 0.5, rate: 0.05 };
const lpLev = LP.unlev + LP.debtShare / (1 - LP.debtShare) * (LP.unlev - LP.rate);
// the discount rate at which Sedge Valley’s equity is worth nothing
const SV = SEDGE_VALLEY;
const svSpec = { payment: SV.payment, indexation: SV.indexation, years: SV.years, costs: SV.opex };
const svBreak = AL.solve((r) => AL.concessionValue({ ...svSpec, rate: r }).value - SV.debt, 0.01, 0.5, 1e-12);
// survivorship bias with unequal histories
const SB = { live: 70, liveYears: 10, liveRet: 0.08, dead: 30, deadYears: 5, deadRet: 0 };
const sbAll = (SB.live * SB.liveYears * SB.liveRet + SB.dead * SB.deadYears * SB.deadRet) / (SB.live * SB.liveYears + SB.dead * SB.deadYears);
const sbBias = SB.liveRet - sbAll;
const sbByFund = SB.liveRet - (SB.live * SB.liveRet + SB.dead * SB.deadRet) / (SB.live + SB.dead);
// a foundation’s spending capacity in a stress year
const SP = { liquid: 400, unfunded: 250, call: 0.3, dist: 20, cover: 2 };
const spMax = SP.liquid / SP.cover - SP.call * SP.unfunded + SP.dist;

export const items = [
  {
    id: 'f11-fn-1', lesson: 'what-makes-an-investment-alternative', type: 'num', kind: 'applied',
    prompt: `A pension fund (fictional) paid $${PF.paid} million for a stake in a private fund ${PF.years} years ago. The stake is now valued at $${PF.value} million, but the pension fund needs cash and must sell it. What is the lowest bid, as a percentage of the stake’s value, that still gives it a return of ${pc(PF.want, 0)}% a year on the stake (%, 2 decimals)?`,
    answer: Math.round(pfBid * 1e4) / 100, check: () => 40 * 1.04 ** 3 / 50 * 100, unit: '%', places: 2, tol: 0.01,
    wrong: [
      { value: Math.round(PF.paid / PF.value * 1e4) / 100, say: 'That bid only gives the pension fund its $40 million back: a return of zero, not 4% a year.' },
      { value: Math.round(PF.paid * (1 + PF.want * PF.years) / PF.value * 1e4) / 100, say: 'That adds 4% a year without compounding. Grow the $40 million at 4% a year for three years: 40 × 1.04³.' },
      { value: Math.round(1 / (1 + PF.want) ** PF.years * 1e4) / 100, say: 'That discounts the stake’s value at 4%. The 4% is the return on the $40 million paid, so grow that instead and compare it with the $50 million value.' },
    ],
    solution: `To earn ${pc(PF.want, 0)}% a year, the pension fund needs ${PF.paid} × ${(1 + PF.want).toFixed(2)}<sup>${PF.years}</sup> = $${f2(PF.paid * (1 + PF.want) ** PF.years)} million, which is ${f2(PF.paid * (1 + PF.want) ** PF.years)} ÷ ${PF.value} = ${pc(pfBid, 2)}% of the stake’s value. Held at full value the stake earned ${pc((PF.value / PF.paid) ** (1 / PF.years) - 1, 2)}% a year; a discount of just ${pc(1 - pfBid, 2)}% cuts that to ${pc(PF.want, 0)}%. The cost of illiquidity falls on investors who cannot wait.`,
  },
  {
    id: 'f11-fn-2', lesson: 'what-makes-an-investment-alternative', type: 'mc', kind: 'conceptual',
    prompt: 'Why are most private funds open only to investors who meet tests of wealth or sophistication?',
    options: [
      'Their managers are not allowed to accept small sums',
      'They skip the protections of a public offering',
      'Their returns are guaranteed only for large investors',
      'Smaller investors would pay higher fees',
    ],
    answer: 1,
    feedback: {
      0: 'The limit is on who may invest, set by regulation, not on the size of each sum.',
      2: 'No private fund’s returns are guaranteed, for any investor.',
      3: 'Fees are set by the fund’s terms; the access rules are about investor protection.',
    },
    solution: 'Private funds raise money without registering a public offering, so they avoid the disclosure and other protections that come with one. Securities laws generally let them do so only for investors judged able to look after themselves: those with enough wealth, income or professional knowledge. Restricted access is one of the traits that set alternatives apart.',
  },
  {
    id: 'f11-fn-3', lesson: 'fund-structures-fees-and-carry', type: 'num', kind: 'numerical',
    prompt: `A $${FO.size} million fund (fictional) charges ${pc(FO.fee, 0)}% a year on commitments, paid quarterly. This quarter its GP charged a new portfolio company a $${f2(FO.txn)} million transaction fee and a $${f2(FO.monitor)} million monitoring fee; the partnership agreement offsets ${pc(FO.offset, 0)}% of such fees against the management fee. What management fee do the LPs pay this quarter ($ millions, 2 decimals)?`,
    answer: Math.round(foFee * 100) / 100, check: () => 1200 * 0.02 / 4 - 0.8 * 3, unit: '$ million', places: 2, tol: 0.005,
    wrong: [
      { value: FO.size * FO.fee / 4, say: 'That ignores the offset. 80% of the $3 million of company fees comes off.' },
      { value: FO.size * FO.fee / 4 - FO.txn - FO.monitor, say: 'The offset is 80%, not 100%: the GP keeps $0.6 million of the company fees.' },
    ],
    solution: `The quarter’s fee = ${pc(FO.fee, 0)}% × ${FO.size} ÷ 4 = $${f2(FO.size * FO.fee / 4)} million. Company fees of $${f2(FO.txn + FO.monitor)} million are offset at ${pc(FO.offset, 0)}%: $${f2(FO.offset * (FO.txn + FO.monitor))} million. The LPs pay $${f2(foFee)} million; the GP keeps $${f2((1 - FO.offset) * (FO.txn + FO.monitor))} million of the company fees on top.`,
  },
  {
    id: 'f11-fn-4', lesson: 'fund-structures-fees-and-carry', type: 'mc', kind: 'conceptual',
    prompt: 'LPs usually ask the GP of a buyout fund to make a GP commitment. What is it, and why do they want it?',
    options: [
      'The GP puts its own money in, so it shares in the losses too',
      'A promise by the GP to invest all the commitments within the investment period',
      'The GP’s undertaking to return carry it was overpaid',
      'A guarantee that the fund will earn its preferred return',
    ],
    answer: 0,
    feedback: {
      1: 'GPs promise to invest the money only if suitable deals appear; the GP commitment is about the GP’s own money.',
      2: 'That is the clawback.',
      3: 'No GP guarantees a return; the preferred return only decides when carry starts.',
    },
    solution: 'Carry is an option on the fund’s profits: the GP gains from the upside and loses nothing on the downside. A GP commitment, usually a small percentage of the fund, puts the GP’s own money at risk alongside the LPs’, so it also feels the losses.',
  },
  {
    id: 'f11-fn-5', lesson: 'measuring-private-returns', type: 'num', kind: 'numerical',
    prompt: 'An LP (fictional) paid $50 million into a fund on 30 June 2025 and another $50 million a year later. It received $60 million on 30 June 2028, and on 30 June 2029 its stake is valued at $80 million. What is its IRR to date (% a year, 2 decimals)?',
    answer: Math.round(irIrr * 1e4) / 100,
    check: () => { const f = (r) => -50 - 50 / (1 + r) + 60 / (1 + r) ** 3 + 80 / (1 + r) ** 4; let lo = 0, hi = 1; for (let i = 0; i < 100; i++) { const m = (lo + hi) / 2; if (f(m) > 0) lo = m; else hi = m; } return lo * 100; },
    unit: '%', places: 2, tol: 0.02,
    wrong: [
      { value: Math.round((irMultiple ** (1 / 4) - 1) * 1e4) / 100, say: 'That spreads the 1.40× multiple over four years as if all the money went in at the start and came out at the end. Half went in a year later and $60 million came back early.' },
      { value: Math.round((irMultiple - 1) / 4 * 1e4) / 100, say: 'That divides the gain by four years without compounding or timing. The IRR is the rate that sets the dated flows’ present value to zero.' },
    ],
    solution: `The IRR r solves −50 − 50 ÷ (1 + r) + 60 ÷ (1 + r)³ + 80 ÷ (1 + r)⁴ = 0 (the NAV counted as if received on the valuation date): r = ${pc(irIrr, 2)}% a year. The multiple is (60 + 80) ÷ 100 = ${f2(irMultiple)}×; the IRR is higher than a four-year compounding of it because half the money went in late and some came back early.`,
  },
  {
    id: 'f11-fn-6', lesson: 'measuring-private-returns', type: 'multi', kind: 'conceptual',
    prompt: 'Which of these measures cannot be computed without a public market index? Select all that apply.',
    options: ['Kaplan–Schoar PME', 'Direct alpha', 'Long–Nickels PME', 'TVPI', 'Net IRR', 'DPI', 'RVPI'],
    answer: [0, 1, 2],
    feedback: {
      3: 'TVPI uses only the fund’s own flows and NAV.',
      4: 'The IRR uses only the fund’s own dated flows and NAV.',
      5: 'DPI is distributions ÷ paid-in.',
      6: 'RVPI is NAV ÷ paid-in.',
    },
    solution: 'The PMEs compare the fund with what the same money would have earned in an index on the same dates: the KS-PME as a ratio, direct alpha as an annual rate, and the Long–Nickels method as an index-based IRR. The multiples and the IRR describe the fund alone and say nothing about whether the market did better.',
  },
  {
    id: 'f11-fn-7', lesson: 'private-equity', type: 'num', kind: 'numerical',
    prompt: `A $${DP.size} million buyout fund (fictional) has invested $${DP.invested} million in companies and called $${DP.fees} million of management fees, all from its LPs’ commitments. How much of the commitments is still uncalled ($ millions)?`,
    answer: dpLeft, check: () => 1000 - 620 - 60, unit: '$ million', places: 0, tol: 0.5,
    wrong: [{ value: DP.size - DP.invested, say: 'Fees are called from the commitments too, so they use up part of the dry powder.' }],
    solution: `Uncalled = ${DP.size} − ${DP.invested} − ${DP.fees} = $${dpLeft} million. Some of it must be kept for fees and for follow-on investments in the companies already held, so less than that is free for new deals.`,
  },
  {
    id: 'f11-fn-8', lesson: 'private-equity', type: 'mc', kind: 'conceptual',
    prompt: 'A buyout fund’s pooled gross multiple on its deals is 2.2×, but its LPs’ net TVPI is 1.7×. What accounts for most of the gap?',
    options: [
      'The LPs’ multiple counts only cash already paid out',
      'Fees and carry, which the gross multiple leaves in',
      'The deals are valued at cost in the LPs’ figures',
      'An error: the two should be equal',
    ],
    answer: 1,
    feedback: {
      0: 'That would be the DPI; the TVPI includes the NAV of what is still held.',
      2: 'Both figures value unsold companies at the same marks.',
      3: 'They measure different things: the deals before the GP’s costs and the LPs’ money after them.',
    },
    solution: 'The gross multiple compares what the deals are worth with what they cost. The LPs also paid management fees, which bought no companies, and the GP takes carry from the profit; net of both, the LPs’ multiple is lower. Compare a manager’s gross figures only with other gross figures, and judge the fund on the net.',
  },
  {
    id: 'f11-fn-9', lesson: 'venture-capital', type: 'num', kind: 'numerical',
    prompt: `A start-up’s founders (fictional) own ${pc(FD.before, 0)}% of it. In its Series A the new investor ends with ${pc(FD.investor, 0)}% of the company, and a new option pool is created equal to ${pc(FD.pool, 0)}% of the company after the round. What share do the founders own after the round (%)?`,
    answer: Math.round(fdAfter * 1000) / 10, check: () => 60 * (1 - 0.2 - 0.1), unit: '%', places: 1, tol: 0.05,
    wrong: [
      { value: Math.round(FD.before * (1 - FD.investor) * 1000) / 10, say: 'That leaves out the new option pool, which dilutes the existing holders too.' },
      { value: Math.round(FD.before * (1 - FD.investor) * (1 - FD.pool) * 1000) / 10, say: 'Both percentages are of the company after the round, so together they take 30% of it.' },
    ],
    solution: `After the round the investor holds ${pc(FD.investor, 0)}% and the pool ${pc(FD.pool, 0)}%, so the existing holders keep ${pc(1 - FD.investor - FD.pool, 0)}% between them. The founders’ ${pc(FD.before, 0)}% becomes ${pc(FD.before, 0)}% × ${f2(1 - FD.investor - FD.pool)} = ${pc(fdAfter)}%.`,
  },
  {
    id: 'f11-fn-10', lesson: 'venture-capital', type: 'mc', kind: 'conceptual',
    prompt: 'Why do venture investors provide money in stages (seed, Series A, Series B …) rather than all at once?',
    options: [
      'Each round gives the option to stop funding if the company stalls',
      'Tax rules forbid a company from raising all its funding in a single round',
      'It lets the founders sell their shares at each round',
      'Investors want the company to run out of money',
    ],
    answer: 0,
    feedback: {
      1: 'No tax rule requires staging; it is a way to manage risk.',
      2: 'Founders sometimes sell a few shares in later rounds, but that is not why money is staged.',
      3: 'Investors want the company to reach its next milestone; the stage sets that milestone.',
    },
    solution: 'Staging gives the investor an option: it puts in enough to reach the next milestone and decides then whether to continue, at a price that reflects what has been learnt. It limits losses on failures, and it prices later money better for both sides.',
  },
  {
    id: 'f11-fn-11', lesson: 'private-credit', type: 'num', kind: 'applied',
    prompt: `${TERN.name}’s typical borrower owes ${L.leverage} at the base rate plus ${pc(L.spread, 2)}%, with a ${pc(L.floor, 0)}% floor; the base rate is ${pc(L.base, 2)}%. If the base rate rose ${pc(rise, 0)} points, what would the borrower’s interest cover (EBITDA ÷ interest) become, if its EBITDA and debt did not change (×, 2 decimals)?`,
    answer: Math.round(coverUp * 100) / 100, check: () => 1 / (5 * (0.0385 + 0.02 + 0.0575)), unit: '×', places: 2, tol: 0.005,
    wrong: [
      { value: Math.round(coverNow * 100) / 100, say: 'That is the cover at today’s base rate. The loan floats, so its interest rises with the base rate.' },
      { value: Math.round(1 / (lev * (L.spread + rise)) * 100) / 100, say: 'The coupon is the base rate plus the spread: add the 2 points to 3.85%, then add 5.75%.' },
    ],
    solution: `Interest ÷ EBITDA = debt ÷ EBITDA × coupon. Today: ${lev} × ${pc(L.base + L.spread, 2)}% = ${pc(lev * (L.base + L.spread), 1)}% of EBITDA, a cover of ${f2(coverNow)}×. With the base at ${pc(L.base + rise, 2)}%: ${lev} × ${pc(L.base + rise + L.spread, 2)}% = ${pc(lev * (L.base + rise + L.spread), 1)}% of EBITDA, a cover of ${f2(coverUp)}×. Floating-rate loans pass rising rates straight to borrowers, which is when defaults rise.`,
  },
  {
    id: 'f11-fn-12', lesson: 'private-credit', type: 'mc', kind: 'conceptual',
    prompt: 'What mainly explains the growth of direct lending since 2008?',
    options: [
      'Interest rates were far too high for banks to lend profitably to mid-sized companies',
      'Tighter capital rules made banks lend less to indebted mid-sized firms',
      'Direct loans were exempt from default',
      'Companies stopped borrowing from banks altogether and turned to bond markets instead',
    ],
    answer: 1,
    feedback: {
      0: 'What drove the growth was a change in banks’ rules and appetite, not the level of interest rates.',
      2: 'Direct loans default like other loans; lenders price that risk.',
      3: 'Banks still lend widely, especially to larger companies and through syndicated loans.',
    },
    solution: 'After the crisis, higher capital charges made it costly for banks to hold loans to leveraged mid-sized companies. Funds raised from institutions stepped in, offering speed, certainty and flexible terms; investors were drawn by floating-rate income above public bonds.',
  },
  {
    id: 'f11-fn-13', lesson: 'hedge-fund-strategies', type: 'num', kind: 'numerical',
    prompt: `A hedge fund (fictional) charges ${pc(HN.mgmt)}% a year of assets and ${pc(HN.perf, 0)}% of the return left after that fee (no hurdle; it is above its high-water mark). Its investors earned ${pc(HN.net)}% last year. What did the fund earn before fees (%)?`,
    answer: Math.round(hnGross * 1e4) / 100, check: () => (0.085 / 0.85 + 0.015) * 100, unit: '%', places: 2, tol: 0.01,
    wrong: [
      { value: Math.round((HN.net + HN.mgmt + HN.perf * HN.net) * 1e4) / 100, say: 'The performance fee is 15% of the return before it is taken, not 15% of the net return: gross after the management fee = 8.5% ÷ 0.85.' },
      { value: Math.round((HN.net + HN.mgmt) * 1e4) / 100, say: 'Add back the performance fee as well as the management fee.' },
    ],
    solution: `After the management fee the fund earned x, and investors kept 85% of it: 0.85x = ${pc(HN.net)}%, so x = ${pc(HN.net / (1 - HN.perf), 2)}%. Adding back the ${pc(HN.mgmt)}% fee: gross = ${pc(hnGross, 2)}%. Fees took ${pc(hnGross - HN.net, 2)} points, about a quarter of what the fund earned.`,
  },
  {
    id: 'f11-fn-14', lesson: 'hedge-fund-strategies', type: 'classify', kind: 'conceptual',
    prompt: 'What is the main risk each strategy (all fictional managers) is exposed to?',
    items: [
      'Fixed-income relative value at 20 times leverage',
      'Merger arbitrage',
      'Managed futures (trend following)',
      'Convertible-bond arbitrage financed by prime brokers',
    ],
    categories: ['Deals failing', 'Choppy markets without trends', 'Funding and liquidity drying up'],
    answer: [2, 0, 1, 2],
    feedback: {
      0: 'Tiny price gaps need heavy borrowing to pay; when lenders pull back the fund must sell into a falling market.',
      1: 'The spread is the price of the risk that the deal breaks.',
      2: 'Trend followers lose when markets reverse before a trend forms.',
      3: 'Convertible arbitrage is financed by borrowing; a funding squeeze forces sales of illiquid convertibles.',
    },
    solution: 'Each strategy is paid for bearing a particular risk: merger arbitrage for deals breaking, trend following for whipsaw markets, and levered relative-value strategies (fixed income, convertibles) for the chance that funding and liquidity vanish together, which tends to happen in a crisis.',
  },
  {
    id: 'f11-fn-15', lesson: 'real-estate', type: 'num', kind: 'numerical',
    prompt: `A building (fictional) is expected to return ${pc(LP.unlev)}% a year unlevered. Its owner borrows ${pc(LP.debtShare, 0)}% of its value, interest-only at ${pc(LP.rate)}%. What return on equity does the owner expect, ignoring costs (%)?`,
    answer: Math.round(lpLev * 1000) / 10, check: () => 7 + 1 * (7 - 5), unit: '%', places: 1, tol: 0.05,
    wrong: [
      { value: Math.round(LP.unlev * 2 * 1000) / 10, say: 'Borrowing doubles the equity’s exposure to the property, but the interest on the loan comes off: 7% + 1 × (7% − 5%).' },
      { value: Math.round((LP.unlev - LP.debtShare * LP.rate) * 1000) / 10, say: 'Divide by the owner’s equity, half the price: (7% − 0.5 × 5%) ÷ 0.5.' },
    ],
    solution: `Return on equity = unlevered return + debt ÷ equity × (unlevered return − loan rate) = ${pc(LP.unlev)}% + 1 × (${pc(LP.unlev)}% − ${pc(LP.rate)}%) = ${pc(lpLev)}%. Leverage helps only while the property earns more than the loan costs; if the return fell to 3%, the owner would earn 1%.`,
  },
  {
    id: 'f11-fn-16', lesson: 'real-estate', type: 'mc', kind: 'applied',
    prompt: 'An analyst (fictional) values a building by dividing this year’s NOI by a cap rate taken from recent sales, which were priced on the buildings’ expected NOI for the next year. The building’s rents are rising. What does this do to the value?',
    options: [
      'Nothing: a cap rate can be applied to any year’s NOI',
      'It makes the value too high, because this year’s NOI includes one-off income',
      'Too low: the cap rate belongs with next year’s higher NOI',
      'It doubles the value',
    ],
    answer: 2,
    feedback: {
      0: 'A cap rate is a ratio of a particular NOI to a price; mixing years mismatches them.',
      1: 'This year’s NOI is lower than next year’s when rents rise, so dividing it by a forward cap rate gives too little.',
      3: 'The error is about the size of a year’s NOI growth, a few per cent, not a factor of two.',
    },
    solution: 'A cap rate taken from sales priced on forward NOI must be applied to the building’s forward NOI. Applied to this year’s lower NOI it understates the value by about one year’s NOI growth; the reverse mismatch overstates it.',
  },
  {
    id: 'f11-fn-17', lesson: 'commodities-and-infrastructure', type: 'num', kind: 'applied',
    prompt: `The ${SV.name} pays $${SV.payment} million a year and costs $${SV.opex} million a year to run, both rising ${pc(SV.indexation)}% a year, for ${SV.years} more years (first flows in a year). Its project company owes $${SV.debt} million. At what discount rate would the equity be worth nothing (%, 2 decimals)?`,
    answer: Math.round(svBreak * 1e4) / 100,
    check: () => { const v = (r) => { let s = 0; for (let t = 1; t <= 22; t++) s += 20 * 1.025 ** (t - 1) / (1 + r) ** t; return s; }; let lo = 0.01, hi = 0.5; for (let i = 0; i < 100; i++) { const m = (lo + hi) / 2; if (v(m) > 180) lo = m; else hi = m; } return lo * 100; },
    unit: '%', places: 2, tol: 0.01,
    wrong: [
      { value: Math.round(((SV.payment - SV.opex) / SV.debt + SV.indexation) * 1e4) / 100, say: 'That is the Gordon formula for payments that go on for ever. The concession ends after 22 years, so the rate that values it at $180 million is lower.' },
      { value: SV.rate * 100, say: 'At 7% the concession is worth well over $180 million, so the equity is worth something. Find the rate at which the value equals the debt.' },
    ],
    solution: `The equity is worthless when the concession’s value equals the $${SV.debt} million of debt: Σ 20 × 1.025<sup>t−1</sup> ÷ (1 + r)<sup>t</sup> = ${SV.debt}, t = 1…${SV.years}. The rate that does it is ${pc(svBreak, 2)}%, about ${pc(svBreak - SV.rate, 1)} points above the 7% used to value it. The equity is a thin, leveraged slice: a rise in the rate investors require falls on it first.`,
  },
  {
    id: 'f11-fn-18', lesson: 'commodities-and-infrastructure', type: 'mc', kind: 'conceptual',
    prompt: 'Which infrastructure investment (all fictional) behaves most like a bond?',
    options: [
      'A stake in a toll road whose traffic is growing',
      'A concession paid a fixed, inflation-linked availability fee by a creditworthy public authority',
      'A merchant power plant selling at market prices',
      'A start-up building a new airport',
    ],
    answer: 1,
    feedback: {
      0: 'Toll revenue moves with traffic and the economy, more like an equity.',
      2: 'Market power prices make its cash flows volatile.',
      3: 'Construction and demand risk make a greenfield airport the least bond-like.',
    },
    solution: 'An availability-payment concession earns contracted, indexed cash flows from a strong counterparty: its value depends mainly on interest rates and the counterparty’s credit, like an index-linked bond. Assets exposed to traffic, prices or construction carry equity-like risks.',
  },
  {
    id: 'f11-fn-19', lesson: 'smoothed-returns-and-biases', type: 'num', kind: 'numerical',
    prompt: `A fictional hedge-fund database holds ${SB.live} funds still reporting, each with ${SB.liveYears} years of returns averaging ${pc(SB.liveRet, 0)}% a year, and ${SB.dead} funds that stopped reporting after ${SB.deadYears} years, which averaged ${pc(SB.deadRet, 0)}%. Weighting every fund-year equally, how far does the live funds’ average overstate the average of all the funds’ returns (percentage points, 2 decimals)?`,
    answer: Math.round(sbBias * 1e4) / 100, check: () => (0.08 - 70 * 10 * 0.08 / (70 * 10 + 30 * 5)) * 100, unit: 'points', places: 2, tol: 0.01,
    wrong: [
      { value: Math.round(sbByFund * 1e4) / 100, say: 'That weights each fund equally. The dead funds reported for only five years, so they are fewer fund-years.' },
      { value: Math.round(SB.liveRet * 1e4) / 100, say: 'That is the gap to the dead funds alone. The bias is the gap between the live average and the average of all funds.' },
    ],
    solution: `All fund-years: (${SB.live} × ${SB.liveYears} × ${pc(SB.liveRet, 0)}% + ${SB.dead} × ${SB.deadYears} × ${pc(SB.deadRet, 0)}%) ÷ (${SB.live * SB.liveYears} + ${SB.dead * SB.deadYears}) = ${pc(sbAll, 2)}%. The live funds’ ${pc(SB.liveRet, 0)}% overstates it by ${pc(sbBias, 2)} points. Funds that close usually do so after losses, so a database of survivors flatters the strategy.`,
  },
  {
    id: 'f11-fn-20', lesson: 'smoothed-returns-and-biases', type: 'mc', kind: 'conceptual',
    prompt: 'Why might a private fund’s NAV be smoothed by more than appraisal lags alone would cause?',
    options: [
      'Managers mark their own holdings and may avoid showing losses while raising a fund',
      'Auditors require each fund’s NAV to change by no more than a set amount every quarter',
      'Accounting rules forbid writing private assets down below cost until they are sold',
      'NAV is computed each quarter from the stock market’s level at the quarter end',
    ],
    answer: 0,
    feedback: {
      1: 'There is no such limit; auditors check the method, not the size of the change.',
      2: 'Fair-value rules require write-downs when values fall; the question is how promptly and how far.',
      3: 'Private holdings have no market price; their NAV is an estimate.',
    },
    solution: 'Private holdings are valued by models and judgement, often the manager’s own. Discretion plus an incentive (fundraising, fees on NAV) can let marks lag the market on the way down. Smoothing in private funds is partly mechanical and partly chosen.',
  },
  {
    id: 'f11-fn-21', lesson: 'due-diligence-and-allocation', type: 'num', kind: 'applied',
    prompt: `After a stress shock a foundation’s (fictional) liquid assets would be worth $${SP.liquid} million. In that year its funds would call ${pc(SP.call, 0)}% of its $${SP.unfunded} million of unfunded commitments and distribute $${SP.dist} million. What is the most it could spend that year and keep its liquidity coverage at ${SP.cover}.0× ($ millions)?`,
    answer: spMax, check: () => 400 / 2 - 0.3 * 250 + 20, unit: '$ million', places: 0, tol: 0.5,
    wrong: [
      { value: SP.liquid / SP.cover - SP.call * SP.unfunded - SP.dist, say: 'Distributions come in, so they reduce what must be paid from the liquid assets.' },
      { value: SP.liquid - SP.call * SP.unfunded + SP.dist, say: 'That is the spending at a coverage of 1.0×. At 2.0× the needs may be only half the liquid assets.' },
    ],
    solution: `Coverage = liquid assets ÷ (spending + calls − distributions). At ${SP.cover}.0×, the needs can be ${SP.liquid} ÷ ${SP.cover} = $${SP.liquid / SP.cover} million: spending + ${SP.call * SP.unfunded} − ${SP.dist} = ${SP.liquid / SP.cover}, so spending = $${spMax} million.`,
  },
  {
    id: 'f11-fn-22', lesson: 'due-diligence-and-allocation', type: 'mc', kind: 'applied',
    prompt: 'Which finding in operational due diligence should stop an investment until it is fixed?',
    options: [
      'The portfolio manager runs a concentrated book of twenty stocks',
      'The fund lost money last year',
      'The fund charges 2% and 20%',
      'The fund’s assets are held by the manager itself, with no independent custodian or administrator',
    ],
    answer: 3,
    feedback: {
      0: 'Concentration is an investment risk to judge in investment due diligence, not an operational failing.',
      1: 'A poor year says little about whether the fund is run safely.',
      2: 'Fees matter to the return, but they are not an operational red flag.',
    },
    solution: 'Independent custody and administration let an investor check that the assets exist and the NAV is right. Without them the manager controls both the money and the records of it, and nobody outside can confirm either. That is a deal-breaker until fixed, whatever the returns look like.',
  },
];
