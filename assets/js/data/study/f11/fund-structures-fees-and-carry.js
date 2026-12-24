// fund-structures-fees-and-carry.js — F11 · Fund structures, fees and carry. Content only; exercises are in
// fund-structures-fees-and-carry.ex.js.
// Figures from case.js: IRONBRIDGE (terms and deals) and DERIVED.ironbridge (the fund's calls, fees and offsets, the
// realised waterfall, the hypothetical sale of the unrealised deals at their marks, gross against net). Computed here:
// a deal-by-deal (American) waterfall on the deals' own cash flows for comparison, and a small fictional hedge-fund
// example of a high-water mark. ILPA's principles and Metrick and Yasuda's finding are real and sourced.
// Every number is computed here and restated in `checks`.
import { IRONBRIDGE, REPORTING_DATE, DERIVED as D } from './case.js?v=52';
import * as AL from '../../../core/alts.js?v=52';

const f0 = (x) => x.toLocaleString('en-US', { maximumFractionDigits: 0 });
const f1 = (x) => x.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const f2 = (x) => x.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const pc = (x, d = 1) => (x * 100).toFixed(d);
const sum = (a) => a.reduce((s, x) => s + x, 0);
const dateText = (iso) => { const [y, m, d] = iso.split('-').map(Number); return `${d} ${['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][m - 1]} ${y}`; };

const IB = IRONBRIDGE, TM = IB.terms, I = D.ironbridge, F = I.fund, share = I.share;
// ---------------------------------------------------------------- calls and fees
const called = I.contributedFund, calledShare = called / IB.size;
const first = F.contributions[0];
const feeQ = TM.fee * IB.size / 4, ipQuarters = TM.investmentPeriod * 4;
const stepRow = F.fees.rows[ipQuarters];                 // the first quarter after the investment period
const lastRow = F.fees.rows.at(-1);
const feeGross = F.fees.grossTotal, feeOffset = F.fees.offsetTotal, feeNet = F.fees.total;
const ipFees = sum(F.fees.rows.slice(0, ipQuarters).map((r) => r.gross));
// ---------------------------------------------------------------- the waterfall
const R = I.lp.realised, L = I.lp.liquidation, lastL = L.rows.at(-1);
const realisedTotal = R.distributed;                     // everything distributed to 30 June 2029
const lpProfitSoFar = realisedTotal - called;
const capPref = L.tiers.returnOfCapital + L.tiers.preferred, prefPart = capPref - called;
const stillOwed = lastL.preferred;                       // what the LPs still need before any carry
const corvane = R.rows.find((r) => r.date === '2025-12-31');
const fees2026 = sum(F.contributions.filter((c) => c.date > '2025-12-31' && c.date <= '2026-06-30').map((c) => c.amount));   // repaid in the second tier
const nfNav = I.navNorthfield, nfCarry = share * I.accruedCarry, nfFees = share * feeNet, nfPaidIn = share * called;
// ---------------------------------------------------------------- whole fund against deal by deal, on the deals' own flows (no fees)
const dealsAll = IB.deals.map((d) => ({ name: d.name, contributions: [{ date: d.entry, amount: d.equity0 }], distributions: [{ date: d.exit ?? REPORTING_DATE, amount: d.equity1 }] }));
const euAll = AL.waterfall({ contributions: dealsAll.flatMap((d) => d.contributions), distributions: dealsAll.flatMap((d) => d.distributions), pref: TM.pref, catchUp: TM.catchUp, carry: TM.carry });
const amAll = AL.waterfall({ deals: dealsAll, style: 'american', pref: TM.pref, catchUp: TM.catchUp, carry: TM.carry });
const realisedDeals = dealsAll.filter((d) => IB.deals.find((x) => x.name === d.name).exit);
const euReal = AL.waterfall({ contributions: dealsAll.flatMap((d) => d.contributions), distributions: realisedDeals.flatMap((d) => d.distributions), pref: TM.pref, catchUp: TM.catchUp, carry: TM.carry });
const amReal = AL.waterfall({ deals: realisedDeals, style: 'american', pref: TM.pref, catchUp: TM.catchUp, carry: TM.carry });
const amGp = (n) => amAll.deals.find((d) => d.name === n).gp;
// ---------------------------------------------------------------- gross against net
const G = I.grossToNet;
// ---------------------------------------------------------------- a hedge fund's high-water mark (fictional)
const HFR = [0.20, -0.10, 0.15];
const hf = AL.hedgeFundFees({ returns: HFR, mgmt: 0.02, perf: 0.20, hwm: true, crystallise: 1, perYear: 1 });
const hfNo = AL.hedgeFundFees({ returns: HFR, mgmt: 0.02, perf: 0.20, hwm: false, crystallise: 1, perYear: 1 });
const hfY3NoHwm = hfNo.perfCrystallised[2].fee;
// ---------------------------------------------------------------- a simple fee schedule (fictional)
const S = { size: 600, fee: 0.02, ip: 5, step: 0.015, invested: 400, after: 5 };
const sFees = S.fee * S.size * S.ip + S.step * S.invested * S.after;

// ---------------------------------------------------------------- independent recomputations for checks
const chk = {
  feeQ: 0.02 * 2250 / 4,
  stepQ: 0.015 * (340 + 240 + 275 + 230 + 240) / 4,
  offsets: 0.01 * (380 + 160 + 340 + 240 + 275 + 230 + 240),
  deals: 380 + 160 + 340 + 240 + 275 + 230 + 240,
  realised: (125 * 11.5 - 250) + (30 * 6.5 - 175) + (78 * 17 - 180) + (72 * 9.5 - 220),
  unrealised: (48 * 9 - 310) + (70 * 13.5 - 400) + (62 * 10.5 - 230),
};
chk.called = chk.deals + F.fees.rows.reduce((s, r) => s + r.rate * r.base / 4 - r.offset, 0);
chk.profit = chk.realised + chk.unrealised - chk.called;
chk.ostler = Math.min(0.2 * (421 - 240), 421 - 240 * 1.08 ** ((Date.parse('2029-06-30') - Date.parse('2023-03-31')) / 864e5 / 365));
chk.amTotal = 0.2 * ((1187.5 - 380) + (1146 - 340) + (464 - 240) + (545 - 230)) + chk.ostler;
{ const t = (a) => (Date.parse('2029-06-30') - Date.parse(a)) / 864e5 / 365; chk.owed = F.contributions.reduce((s, c) => s + c.amount * 1.08 ** t(c.date), 0) - [[20, '2023-06-30'], [1187.5, '2024-06-30'], [1146, '2025-12-31'], [464, '2026-06-30']].reduce((s, [a, d]) => s + a * 1.08 ** t(d), 0); }
const tierRows = [
  ['Capital and the 8% preferred return to the LPs', f1(capPref), f1(0), f1(capPref)],
  ['GP catch-up', f1(0), f1(L.tiers.catchUpGp), f1(L.tiers.catchUpGp)],
  ['Split, 80% to the LPs and 20% to the GP', f1(L.tiers.splitLp), f1(L.tiers.splitGp), f1(L.tiers.splitLp + L.tiers.splitGp)],
];

export default {
  slug: 'fund-structures-fees-and-carry',
  title: 'Fund structures, fees and carry',
  blurb: 'How a private fund is organised, what its managers are paid and when: management fees, carried interest, the preferred return and catch-up, whole-fund and deal-by-deal waterfalls, clawbacks, and how they turn Ironbridge IV’s gross returns into Northfield’s net ones.',
  status: 'reviewed',
  objectives: [
    'Describe a limited partnership: the general and limited partners, commitments, capital calls, the investment period and the fund’s life.',
    'Calculate a fund’s management fees on commitments and on invested capital, with step-downs and fee offsets.',
    'Calculate a distribution waterfall with a preferred return, catch-up and carried interest, and the clawback in a deal-by-deal waterfall.',
    'Compare whole-fund and deal-by-deal waterfalls and explain which terms protect the limited partners.',
    'Explain the gap between a fund’s gross and net returns, and how a hedge fund’s high-water mark works.',
  ],
  prerequisites: [
    { lesson: 'f11/what-makes-an-investment-alternative', why: 'Northfield’s programme and why alternatives cost more than index funds.' },
    { lesson: 'f10/leveraged-buyouts', why: 'Ironbridge Capital, the sponsor of Ironbridge IV, and how a buyout earns its MOIC.' },
    { lesson: 'f06/funds-and-indexing', why: 'Expense ratios and how fees compound into a drag on returns.' },
  ],
  case: 'lantern',
  concept: [
    { case: `In 2019 Northfield committed $${f0(IB.northfield)} million to <b>${IB.name}</b> (fictional), a $${f0(IB.size)} million buyout fund raised by ${IB.manager}, the sponsor you met in F10. Northfield owns ${pc(share, 0)}% of the fund. By 30 June 2029 the fund has bought seven companies, sold four and paid out $${f1(realisedTotal)} million, yet ${IB.manager} has not yet been paid a cent of its share of the profits. This lesson explains why, and what Northfield pays it.` },
    { p: 'Almost every private-equity, venture-capital, private-credit and private real-estate fund is a <g>limited partnership</g> with a fixed life. The <g>general partner</g> (GP), a company controlled by the manager, runs the fund: it finds, buys, manages and sells the investments and has unlimited liability for the partnership’s debts. The <g>limited partners</g> (LPs), the pension funds, endowments, insurers and wealthy families that provide almost all the money, are passive: they cannot direct the investments, and their liability is limited to what they agreed to put in. The GP usually commits some of its own money too, a small percentage of the fund, so that it shares in losses as well as gains.' },
    { p: `An LP does not hand over its money on day one. It makes a <g>commitment</g>, a promise to provide up to a fixed amount, and the GP draws it down through <g>capital calls</g> when it buys a company or needs to pay fees, and LPs must pay at short notice. New investments may be made only during the <g>investment period</g>, typically the first five years; after that the GP manages and sells what it owns. The fund’s life is usually ten years, with extensions if investments remain unsold. When an investment is sold, the proceeds are distributed to the partners through the <g>distribution waterfall</g> set out in the limited partnership agreement.` },
    { table: {
      caption: `${IB.name}: main terms (fictional)`,
      head: ['Term', 'Ironbridge IV'],
      rows: [
        ['Fund size (total commitments)', `$${f0(IB.size)} million; Northfield $${f0(IB.northfield)} million`],
        ['Vintage year (first investment and first fee)', `${IB.vintage}`],
        ['Life', `${TM.life} years, plus ${TM.extensions} extensions`],
        ['Investment period', `${TM.investmentPeriod} years`],
        ['Management fee', `${pc(TM.fee, 0)}% a year of commitments during the investment period; then ${pc(TM.stepDown.rate)}% a year of the cost of unrealised investments`],
        ['Transaction fees', `${pc(TM.transactionFee, 0)}% of each deal’s equity, charged to the company and ${pc(TM.offset, 0)}% offset against the management fee`],
        ['Preferred return', `${pc(TM.pref, 0)}% a year, compounded annually`],
        ['GP catch-up', `${pc(TM.catchUp, 0)}% (a full catch-up)`],
        ['Carried interest', `${pc(TM.carry, 0)}% of profits`],
        ['Waterfall', 'European (whole fund)'],
      ],
      align: ['left', 'left'],
    } },
    { p: `Ironbridge’s first call came on ${dateText(first.date)}: $${f2(first.amount)} million, of which $${f0(first.deals)} million paid for Halden Packaging and $${f2(first.fee)} million was the quarter’s fee. Northfield’s ${pc(share, 0)}% was $${f2(share * first.amount)} million. By 30 June 2029 the fund had called $${f1(called)} million in ${F.contributions.length} calls, ${pc(calledShare)}% of the commitments: $${f0(chk.deals)} million for the seven companies and $${f1(feeNet)} million of fees. Funds rarely call everything; the rest stays as an unfunded commitment until the investment period ends and the GP releases it or keeps some back for follow-on investments and fees.` },
  ],
  theory: [
    { h: 'Management fees' },
    { p: `The <g>management fee</g> pays for the GP’s team and offices whatever the fund earns. During the investment period it is charged on commitments, so it is the same whether the money has been invested or not: ${pc(TM.fee, 0)}% × $${f0(IB.size)} million = $${f0(TM.fee * IB.size)} million a year, $${f2(feeQ)} million a quarter for ${ipQuarters} quarters. Afterwards most funds step the fee down, in rate, in base or both. Ironbridge charges ${pc(TM.stepDown.rate)}% on the cost of the companies it still owns: in the first quarter after the investment period that was $${f0(stepRow.base)} million, so the fee fell to $${f2(stepRow.fee)} million a quarter, and by June 2029, with three companies left, to $${f2(lastRow.fee)} million.` },
    { p: `GPs often charge their portfolio companies fees as well, for arranging deals or for monitoring. A <g>fee offset</g> credits some or all of those fees against the management fee, so the LPs do not pay twice. Ironbridge charged ${pc(TM.transactionFee, 0)}% of each deal’s equity and offsets all of it: $${f2(feeOffset)} million in total. Over ten years the fees add up to $${f2(feeGross)} million before offsets and $${f2(feeNet)} million after, ${pc(feeNet / IB.size)}% of commitments. Northfield’s ${pc(share, 0)}% share is $${f2(nfFees)} million.` },
    { p: 'Because a fee on commitments does not depend on performance, it is a large and dependable part of a GP’s pay. In a study of 238 buyout and venture funds raised from 1993 to 2006, Metrick and Yasuda found that about two-thirds of the managers’ expected revenue came from fixed components that do not vary with performance.' },
    { h: 'Carried interest and the waterfall' },
    { p: `The GP’s performance pay is <g>carried interest</g> (carry): a share of the fund’s profits, usually 20%. LPs protect themselves in the order in which proceeds are paid out. Ironbridge’s European waterfall works on cumulative amounts: at every distribution, all the money paid in so far and all the money paid out so far are compared, and the distribution goes through four tiers in turn.` },
    { ol: [
      '<b>Return of capital.</b> Everything goes to the LPs until they have received back all the capital they have paid in, for investments and fees alike.',
      `<b>Preferred return.</b> Then everything goes to the LPs until they have earned a <g>preferred return</g> of ${pc(TM.pref, 0)}% a year, compounded, on that capital from the date each call was paid. This is also called the hurdle.`,
      `<b>Catch-up.</b> Then the GP receives ${pc(TM.catchUp, 0)}% of the proceeds until it has ${pc(TM.carry, 0)}% of all the profit distributed so far. The <g>catch-up</g> gives back to the GP what the hurdle held back.`,
      `<b>Split.</b> Everything after that is split ${pc(1 - TM.carry, 0)}% to the LPs and ${pc(TM.carry, 0)}% to the GP.`,
    ] },
    { math: String.raw`H_t = \sum_i C_i (1+p)^{t-t_i} - \sum_j L_j (1+p)^{t-t_j}` },
    { p: `With a full catch-up, a fund that clears its hurdle pays its GP exactly ${pc(TM.carry, 0)}% of the whole profit: the preferred return delays the carry but does not reduce it. Without a catch-up, the GP gets ${pc(TM.carry, 0)}% only of the profit above the hurdle. A partial catch-up (80%, say) lies between.` },
    { p: `Ironbridge’s four sales so far have paid $${f1(realisedTotal)} million, every dollar to the LPs. The first $${f1(R.tiers.returnOfCapital)} million returned all the capital called by the end of 2025. The other $${f1(R.tiers.preferred)} million, beginning with $${f2(corvane.preferred)} million of the $${f0(corvane.amount)} million from Corvane Software in December 2025, went towards the preferred return. Strictly, $${f2(fees2026)} million of it repaid fees called in the first half of 2026: once the LPs have had back more than they have paid in, the waterfall repays later calls in the same tier as the preferred return. The LPs have their capital back and $${f1(lpProfitSoFar)} million more, but not yet ${pc(TM.pref, 0)}% a year compounded on everything they have paid in. Until they do, the GP earns nothing: carry paid so far is $${f0(I.carryPaid)}.` },
    { h: 'Whole fund or deal by deal' },
    { p: 'In a <b>European</b> (whole-fund) waterfall, the one Ironbridge uses, the GP earns carry only after the LPs have their capital back from the whole fund plus the preferred return. In an <b>American</b> (deal-by-deal) waterfall, each investment is run through the tiers on its own: a GP whose first sale is a big winner is paid carry on it at once, even if later deals lose money. If the fund as a whole ends with less profit than the GP has been paid carry on, the GP must hand back the excess. That obligation is the <g>clawback</g>, and an LP’s protection is only as good as the GP’s ability to pay it, often years later and after its partners have paid tax on the carry.' },
    { callout: 'standards', title: 'ILPA Principles 3.0 (2019)', html: 'The Institutional Limited Partners Association, which represents investors in private funds, sets out the terms it regards as best practice. Its best practice is a whole-of-fund waterfall that returns all the LPs’ contributions and the preferred return before any carry, and it calls such an “all capital back” structure the best way to minimise clawback. Where a deal-by-deal waterfall is used, each distribution should return the realised cost of the deal, any write-downs of other deals and all fees and expenses to date; unrealised investments should be valued at the lower of cost or market; carry should be held in escrow, with reserves against clawback. Clawbacks should be disclosed every reporting period and repaid gross of tax within two years. Fees charged to portfolio companies that are not fully offset should be disclosed.' },
    { h: 'The other terms that move money' },
    { p: 'The fee and the waterfall are the headline terms, but the partnership agreement contains others that matter as much. Fund expenses (legal, audit, administration, the cost of deals that fall through) are charged to the fund on top of the management fee; LPs negotiate what counts as an expense and cap organisational costs. Carry should be calculated net of those expenses. If the fund is extended beyond its life to sell the last investments, ILPA’s view is that no fees should be charged during the extension unless the LPs agree. A key-person clause suspends new investment if named partners leave or stop devoting enough time to the fund, and the LPs can usually remove the GP for cause, or by a large majority without cause. None of these terms shows up in a headline fee, but each can shift millions between the partners over a fund’s life.' },
    { h: 'Gross and net' },
    { p: `A fund’s <b>gross</b> return is that of its investments: the cash paid for the companies and the cash received for them. Its <b>net</b> return is the LPs’ own, after management fees, expenses and carry. For Ironbridge IV the deals have a gross IRR of ${pc(G.grossIrr, 2)}% and a gross multiple of ${f2(G.grossMoic)}×, counting the unrealised companies at their marks. Northfield’s net IRR is ${pc(G.netIrr, 2)}% and its net multiple ${f2(G.netTvpi)}×. The gap of about ${pc(G.irrGap, 1)} percentage points is the cost of fees and of carry the GP will earn if the three remaining companies are sold at their marks.` },
    { h: 'Hedge-fund fees, briefly' },
    { p: `Hedge funds charge in a similar spirit but on a value that is marked every month and can be redeemed: classically a 2% management fee on assets and a 20% performance fee on gains, paid once a year. A <g>high-water mark</g> means the performance fee is paid only on gains above the highest value the fund has reached on a previous fee date. Suppose a fund (fictional) starts at $100, makes ${pc(HFR[0], 0)}% gross in year 1, loses ${pc(-HFR[1], 0)}% in year 2 and makes ${pc(HFR[2], 0)}% in year 3, paying 2% of each year’s opening value and 20% of gains above the mark. After year 1 its value is $${f2(100 * hf.nav[1])} and the mark rises to it. Year 2 takes it to $${f2(100 * hf.nav[2])}; year 3 to $${f2(100 * hf.nav[3])}, still below the mark, so no performance fee is due. Without a high-water mark, year 3’s gain would have cost the investor $${f2(100 * hfY3NoHwm)}. Hedge fund strategies treats hurdles, crystallisation and funds of funds in full.` },
  ],
  formulas: [
    { id: 'fs-fee', name: 'Quarterly management fee', tex: String.raw`F_q = \frac{f \times B_q}{4} - O_q`, where: [['F_q', 'Fee paid for quarter q', '$'], ['f', 'Fee rate a year', 'decimal'], ['B_q', 'Fee base: commitments during the investment period, then (after a step-down to invested capital) the cost of investments not yet sold', '$'], ['O_q', 'Portfolio-company fees offset against the fee in that quarter (the fee cannot go below zero)', '$']], assumptions: 'A step-down may cut the rate, the base or both.' },
    { id: 'fs-hurdle', name: 'Preferred return still owed (the hurdle)', tex: String.raw`H_t = \sum_i C_i (1+p)^{t-t_i} - \sum_j L_j (1+p)^{t-t_j}`, where: [['H_t', 'Capital and preferred return the LPs are still owed at time t', '$'], ['C_i', 'Contribution i, paid at time t<sub>i</sub>', '$'], ['L_j', 'Distribution j already paid to the LPs at time t<sub>j</sub>', '$'], ['p', 'Preferred return a year', 'decimal'], ['t', 'Time of the distribution, in years', 'years']], note: 'The GP gets nothing until H<sub>t</sub> has been paid.' },
    { id: 'fs-carry', name: 'Carry with a full catch-up', tex: String.raw`\text{Carry} = c \times (D - C) \quad \text{if } D - C \text{ clears the hurdle}`, where: [['c', 'Carried-interest rate', 'decimal'], ['D', 'Total distributions, to LPs and GP', '$'], ['C', 'Total contributions (investments and fees)', '$']], note: 'Without a catch-up the GP gets c only of the profit above the hurdle.' },
    { id: 'fs-clawback', name: 'Clawback', tex: String.raw`\text{Clawback} = \max\big(0,\ G - c \times \max(0, D - C)\big)`, where: [['G', 'Carry the GP has received', '$'], ['c', 'Carried-interest rate', 'decimal'], ['D', 'Total distributions over the fund’s life', '$'], ['C', 'Total contributions', '$']] },
  ],
  examples: [
    {
      level: 'simple', title: 'A fund’s fees over its life', fictional: true,
      setup: `A $${f0(S.size)} million growth-equity fund (fictional) charges ${pc(S.fee, 0)}% a year on commitments for a ${S.ip}-year investment period, then ${pc(S.step)}% a year on invested capital, which averages $${f0(S.invested)} million over the next ${S.after} years. There are no offsets. What does it charge in fees over ten years, and as a share of commitments?`,
      steps: [
        `Investment period: ${pc(S.fee, 0)}% × $${f0(S.size)}m × ${S.ip} years = $${f0(S.fee * S.size * S.ip)} million.`,
        `After the step-down: ${pc(S.step)}% × $${f0(S.invested)}m × ${S.after} years = $${f0(S.step * S.invested * S.after)} million.`,
        `Total: $${f0(sFees)} million, ${pc(sFees / S.size)}% of the $${f0(S.size)} million committed.`,
      ],
      answer: `$${f0(sFees)} million, ${pc(sFees / S.size)}% of commitments.`,
      interpretation: 'Fees on commitments are paid on money that may not yet be invested, so early in a fund they are a much larger share of the capital actually at work. That is one reason a fund’s early net returns are negative: the J-curve in Measuring private returns.',
    },
    {
      level: 'challenging', title: 'Ironbridge IV’s waterfall if its last three companies were sold at their marks', fictional: true,
      setup: `By 30 June 2029 Ironbridge IV has called $${f1(called)} million and distributed $${f1(realisedTotal)} million. Its three unsold companies are marked at $${f0(chk.unrealised)} million. If they were sold for that on 30 June 2029, how would the $${f0(chk.unrealised)} million be shared, and what would each side have received in total?`,
      steps: [
        `Profit over the fund’s life: $${f1(realisedTotal)}m + $${f0(chk.unrealised)}m − $${f1(called)}m = $${f1(L.profit)} million.`,
        `Tiers 1 and 2. The LPs are still owed $${f1(stillOwed)} million of capital and preferred return (the fees called since December 2025 plus the unpaid hurdle, compounded at ${pc(TM.pref, 0)}%). The first $${f1(stillOwed)} million goes to them.`,
        `Tier 3, the catch-up. The GP takes 100% until it has ${pc(TM.carry, 0)}% of the profit distributed so far: $${f1(L.tiers.catchUpGp)} million.`,
        `Tier 4. The remaining $${f1(L.tiers.splitLp + L.tiers.splitGp)} million is split: $${f1(L.tiers.splitLp)} million to the LPs and $${f1(L.tiers.splitGp)} million to the GP.`,
        `Totals: the GP $${f1(L.gp)} million, ${pc(L.gp / L.profit)}% of the profit; the LPs $${f1(L.lp)} million, of which $${f1(lastL.lp)} million from this sale.`,
      ],
      table: { caption: 'Every distribution of Ironbridge IV, the hypothetical sale included, by tier ($ millions)', head: ['Tier', 'To the LPs', 'To the GP', 'Total'], rows: tierRows, foot: [['Total', f1(L.lp), f1(L.gp), f1(L.distributed)]], align: ['left', 'right', 'right', 'right'], note: `The LPs’ first $${f1(capPref)} million is their $${f1(called)} million of capital and $${f1(prefPart)} million of preferred return.` },
      answer: `The sale would pay the LPs $${f1(lastL.lp)} million and the GP $${f1(lastL.gp)} million. Over the fund’s life the GP would receive $${f1(L.gp)} million, exactly ${pc(TM.carry, 0)}% of the $${f1(L.profit)} million profit.`,
      interpretation: `The LPs’ share of the sale, $${f1(lastL.lp)} million, is the fund’s NAV net of the carry the GP has accrued: Northfield’s ${pc(share, 0)}% of it is the $${f2(nfNav)} million NAV it reports, after $${f2(nfCarry)} million of accrued carry. The full catch-up means the hurdle only delays the GP’s 20%; it does not reduce it.`,
    },
    {
      level: 'applied', title: 'What a deal-by-deal waterfall would have paid Ironbridge', fictional: true,
      setup: 'The investment committee asks how much the European waterfall protects Northfield. Run Ironbridge IV’s seven deals through both waterfalls on the deals’ own cash flows (the price paid for each company and the proceeds or mark, without fees), with the same 8% preferred return, full catch-up and 20% carry.',
      steps: [
        `Whole fund: profit $${f1(euAll.profit)} million, so the GP ends with ${pc(TM.carry, 0)}% of it, $${f1(euAll.gp)} million.`,
        `Deal by deal: Halden earns the GP $${f1(amGp('Halden Packaging'))} million, Corvane $${f1(amGp('Corvane Software'))} million, Tollgate $${f1(amGp('Tollgate Logistics'))} million, Pellow $${f1(amGp('Pellow Dental Group'))} million and Ostler, whose proceeds clear its own hurdle by too little for a full catch-up, $${f1(amGp('Ostler Industrial'))} million; Fenwick and Brackwater lose money and earn nothing, but their losses do not reduce the carry on the others. Total: $${f1(amAll.gp)} million.`,
        `Clawback at the end: $${f1(amAll.gp)}m − 20% × $${f1(amAll.profit)}m = $${f1(amAll.clawback)} million that the GP would have to hand back.`,
        `Timing: by June 2026, when the fourth company was sold, the deal-by-deal GP would already have received $${f1(amReal.gp)} million, against $${f1(euReal.gp)} million under the whole-fund waterfall on the same flows.`,
      ],
      answer: `Deal by deal, Ironbridge would be paid $${f1(amAll.gp - euAll.gp)} million more than it is entitled to on the whole fund, and much earlier: $${f1(amReal.gp)} million by June 2026 against $${f1(euReal.gp)} million. The excess must be clawed back at the end.`,
      interpretation: 'The whole-fund waterfall protects the LPs by making the GP wait. A deal-by-deal waterfall pays the GP on its winners while losses are still unrealised, and relies on a clawback that may be hard to collect. If Northfield ever accepts one, it should insist on ILPA’s safeguards: all realised cost, write-downs and fees returned first, unrealised deals at the lower of cost or market, and carry in escrow.',
    },
  ],
  demo: [
    { widget: 'fs-waterfall', intro: 'Change the price the three unsold companies fetch and the waterfall’s terms, and see who gets what.' },
    { widget: 'fs-fees', intro: 'Ironbridge IV’s management fee, quarter by quarter: the commitment fee, the step-down, and the transaction fees offset against it.' },
  ],
  mistakes: [
    { title: 'Thinking the preferred return reduces the GP’s carry', html: `With a full catch-up it only delays it: once the catch-up is done, the GP has ${pc(TM.carry, 0)}% of the whole profit. The hurdle protects LPs in funds that earn little; it does nothing for them in a fund that does well.` },
    { title: 'Treating the fee rate as the cost', html: `A 2% fee on commitments is charged on money that may not be invested yet, and it is paid for years. Over its life Ironbridge IV’s fees come to ${pc(feeNet / IB.size)}% of commitments, before any carry.` },
    { title: 'Quoting gross returns as if investors earned them', html: `Ironbridge IV’s deals earned ${pc(G.grossIrr, 2)}% a year; Northfield earned ${pc(G.netIrr, 2)}%. Always ask whether a return is gross or net of fees and carry.` },
    { title: 'Taking a clawback on trust', html: 'A clawback is a promise by the GP to repay carry years after receiving it. Without escrow or guarantees, the LPs may never collect it in full.' },
    { title: 'Forgetting the carry accrued in the NAV', html: `A fund’s reported NAV is usually after the carry the GP would earn on a sale at the marks. Northfield’s $${f2(nfNav)} million is after $${f2(nfCarry)} million of accrued carry; adding the carry back overstates what it owns.` },
  ],
  application: [
    { p: `What has Ironbridge IV cost Northfield so far? Its ${pc(share, 0)}% share of the calls is $${f2(nfPaidIn)} million, of which $${f2(nfFees)} million went on management fees. If the remaining companies were sold at their marks, ${IB.manager} would also receive $${f2(nfCarry)} million of carry from Northfield’s share. Together these explain why Northfield’s ${f2(G.netTvpi)}× multiple is ${f2(G.multipleGap)} below the deals’ ${f2(G.grossMoic)}×.` },
    { p: 'The committee will soon review terms for new commitments. For each proposed fund, the analyst should check: the fee basis and how it steps down after the investment period; whether portfolio-company fees are offset in full; the preferred return and how fast the catch-up is; whether the waterfall is whole-fund or deal-by-deal and, if deal-by-deal, what secures the clawback; and whether fees continue during extensions, which ILPA says they should not unless the LPs agree. Each term moves money between the LPs and the GP, and the waterfall widget shows by how much.' },
    { callout: 'note', title: 'The questions to ask a GP about its terms', html: 'Is the fee on commitments or on invested capital, and when does it step down? Are transaction and monitoring fees fully offset? Is the waterfall whole-fund, with all capital returned before carry? Is there a full catch-up, and is carry escrowed? How much of its own money does the GP commit? What are the gross and net returns of its previous funds, and what explains the gap?' },
  ],
  summary: [
    'A private fund is a limited partnership: the GP manages it and has unlimited liability; the LPs provide the money, are passive and have limited liability.',
    'LPs commit an amount that the GP calls as it invests; new investments stop after the investment period (often five years), and the fund lasts about ten years.',
    `Management fees are charged on commitments during the investment period and then usually stepped down; portfolio-company fees may be offset. Ironbridge IV’s come to ${pc(feeNet / IB.size)}% of commitments over its life.`,
    'The waterfall pays, in order: the LPs’ capital, a preferred return, a catch-up to the GP and a split (typically 80/20). With a full catch-up a successful fund pays its GP exactly 20% of the profit.',
    'A whole-fund (European) waterfall pays carry only after all capital and the hurdle are returned; a deal-by-deal (American) waterfall pays it deal by deal and relies on a clawback. ILPA prefers the whole-fund structure.',
    `Net returns are gross returns less fees and carry: ${pc(G.grossIrr, 2)}% gross against ${pc(G.netIrr, 2)}% net for Ironbridge IV.`,
    'Hedge funds charge a management fee on assets and a performance fee on gains, usually only above a high-water mark.',
  ],
  glossary: [
    { term: 'Limited partnership', def: 'The legal form of most private funds: a partnership with a general partner that manages it and has unlimited liability, and limited partners that provide capital, take no part in management and are liable only up to their commitments.' },
    { term: 'General partner', def: 'The partner, controlled by the fund manager, that runs a limited partnership and is liable for its debts. Abbreviated GP.' },
    { term: 'Limited partner', def: 'An investor in a limited partnership: it provides capital, takes no part in management and is liable only up to its commitment. Abbreviated LP.' },
    { term: 'Commitment', def: 'The amount an investor promises to provide to a private fund over its life, drawn down by capital calls.' },
    { term: 'Capital call', def: 'A request from a fund’s general partner for limited partners to pay in part of their commitments, to make an investment or pay fees. Also called a drawdown.' },
    { term: 'Investment period', def: 'The first years of a private fund’s life, often five, during which it may make new investments.' },
    { term: 'Management fee', def: 'The annual fee a fund pays its manager whatever the fund’s performance, as a percentage of commitments, invested capital or assets.' },
    { term: 'Fee offset', def: 'A credit against the management fee for fees the manager charges the fund’s portfolio companies, so that investors do not pay twice.' },
    { term: 'Carried interest', def: 'The share of a fund’s profits paid to its general partner, usually 20%, once the limited partners have received their capital and any preferred return. Also called carry.' },
    { term: 'Preferred return', def: 'The return, usually 8% a year compounded, that a fund’s limited partners receive on their contributed capital before the general partner earns carried interest. Also called the hurdle.' },
    { term: 'Catch-up', def: 'The tier of a distribution waterfall, after the preferred return, in which the general partner receives all (a full catch-up) or most of the proceeds until it has its carried-interest share of the profit so far.' },
    { term: 'Distribution waterfall', def: 'The order, set out in a fund’s partnership agreement, in which proceeds are paid to limited and general partners: return of capital, preferred return, catch-up and split. It is whole-fund (European) or deal-by-deal (American).' },
    { term: 'Clawback', def: 'The general partner’s obligation to return carried interest it has received in excess of its agreed share of the fund’s total profit, usually settled at the end of the fund.' },
    { term: 'High-water mark', def: 'The highest value a fund (or an investor’s holding) has reached on a fee date. The next performance fee is charged only on gains above it, so a manager is not paid twice for recovering a loss.' },
  ],
  references: [
    { text: 'Institutional Limited Partners Association, ILPA Principles 3.0: Fostering Transparency, Governance and Alignment of Interests for General and Limited Partners, June 2019 (waterfall structure, clawback, management fees and fee income).', url: 'https://ilpa.org/wp-content/uploads/2019/06/ILPA-Principles-3.0_2019.pdf', checked: '2026-12-19' },
    { text: 'Metrick, A. and Yasuda, A. (2010), “The Economics of Private Equity Funds”, Review of Financial Studies 23(6), 2303–2341 (abstract and bibliographic record).', url: 'https://econpapers.repec.org/RePEc:oup:rfinst:v:23:y:2010:i:6:p:2303-2341', checked: '2026-12-19' },
  ],
  checks: [
    { what: 'Northfield’s share (%)', value: 45 / 2250 * 100, shown: 2, tol: 1e-9 },
    { what: 'Distributed to 30 June 2029 ($m)', value: chk.realised, shown: 2817.5, tol: 0.05 },
    { what: 'First call ($m)', value: 380 + 0.02 * 2250 / 4 - 0.01 * 380, shown: 387.45, tol: 0.005 },
    { what: 'First call fee ($m)', value: 0.02 * 2250 / 4 - 0.01 * 380, shown: 7.45, tol: 0.005 },
    { what: 'Northfield’s share of the first call ($m)', value: 0.02 * (380 + 11.25 - 3.8), shown: 7.75, tol: 0.005 },
    { what: 'Called ($m)', value: chk.called, shown: 2137.1, tol: 0.05 },
    { what: 'Number of calls', value: F.quarters.length, shown: 39, tol: 0 },
    { what: 'Called as % of commitments', value: chk.called / 2250 * 100, shown: 95.0, tol: 0.05 },
    { what: 'Cost of the seven companies ($m)', value: chk.deals, shown: 1865, tol: 0.5 },
    { what: 'Fees after offsets ($m)', value: chk.called - chk.deals, shown: 272.1, tol: 0.05 },
    { what: 'Fee a year in the investment period ($m)', value: 0.02 * 2250, shown: 45, tol: 0.5 },
    { what: 'Fee a quarter ($m)', value: chk.feeQ, shown: 11.25, tol: 0.005 },
    { what: 'Investment-period quarters', value: 5 * 4, shown: 20, tol: 0 },
    { what: 'Cost of unrealised deals after Halden ($m)', value: 340 + 240 + 275 + 230 + 240, shown: 1325, tol: 0.5 },
    { what: 'Stepped-down fee a quarter ($m)', value: chk.stepQ, shown: 4.97, tol: 0.005 },
    { what: 'Fee in June 2029 ($m)', value: 0.015 * (275 + 230 + 240) / 4, shown: 2.79, tol: 0.005 },
    { what: 'Offsets ($m)', value: chk.offsets, shown: 18.65, tol: 0.005 },
    { what: 'Fees before offsets ($m)', value: 20 * chk.feeQ + F.fees.rows.slice(20).reduce((s, r) => s + 0.015 * r.base / 4, 0), shown: 290.76, tol: 0.005 },
    { what: 'Fees after offsets, two decimals ($m)', value: chk.called - chk.deals, shown: 272.11, tol: 0.005 },
    { what: 'Fees as % of commitments', value: (chk.called - chk.deals) / 2250 * 100, shown: 12.1, tol: 0.05 },
    { what: 'Northfield’s share of fees ($m)', value: 0.02 * (chk.called - chk.deals), shown: 5.44, tol: 0.005 },
    { what: 'Return of capital to date ($m)', value: 20 + 1187.5 + (F.contributions.filter((c) => c.date <= '2025-12-31').reduce((s, c) => s + c.amount, 0) - 20 - 1187.5), shown: 2096.2, tol: 0.05 },
    { what: 'Preferred return paid to date ($m)', value: chk.realised - F.contributions.filter((c) => c.date <= '2025-12-31').reduce((s, c) => s + c.amount, 0), shown: 721.3, tol: 0.05 },
    { what: 'Corvane’s preferred-return part ($m)', value: 1146 - (F.contributions.filter((c) => c.date <= '2025-12-31').reduce((s, c) => s + c.amount, 0) - 20 - 1187.5), shown: 257.31, tol: 0.005 },
    { what: 'Corvane’s proceeds ($m)', value: 78 * 17 - 180, shown: 1146, tol: 0.5 },
    { what: 'LP profit so far ($m)', value: chk.realised - chk.called, shown: 680.4, tol: 0.05 },
    { what: 'Carry paid so far ($)', value: R.rows.reduce((s, r) => s + r.gp, 0), shown: 0, tol: 1e-9 },
    { what: 'Unrealised marks ($m)', value: chk.unrealised, shown: 1088, tol: 0.5 },
    { what: 'Profit over the fund’s life ($m)', value: chk.profit, shown: 1768.4, tol: 0.05 },
    { what: 'Still owed to the LPs before carry ($m)', value: chk.owed, shown: 115.0, tol: 0.05 },
    { what: 'Catch-up ($m)', value: (0.2 * chk.profit - 0.2 * (1088 - chk.owed)) / 0.8, shown: 198.85, tol: 0.005 },
    { what: 'Split total ($m)', value: 1088 - chk.owed - (0.2 * chk.profit - 0.2 * (1088 - chk.owed)) / 0.8, shown: 774.2, tol: 0.06 },
    { what: 'Split to LPs ($m)', value: 0.8 * (1088 - chk.owed - (0.2 * chk.profit - 0.2 * (1088 - chk.owed)) / 0.8), shown: 619.3, tol: 0.05 },
    { what: 'Split to GP ($m)', value: 0.2 * (1088 - chk.owed - (0.2 * chk.profit - 0.2 * (1088 - chk.owed)) / 0.8), shown: 154.8, tol: 0.05 },
    { what: 'GP total ($m)', value: 0.2 * chk.profit, shown: 353.7, tol: 0.05 },
    { what: 'GP share of profit (%)', value: L.gp / chk.profit * 100, shown: 20.0, tol: 0.05 },
    { what: 'LP total ($m)', value: chk.realised + chk.unrealised - 0.2 * chk.profit, shown: 3551.8, tol: 0.05 },
    { what: 'LP from the sale ($m)', value: chk.unrealised - 0.2 * chk.profit, shown: 734.3, tol: 0.05 },
    { what: 'GP from the sale ($m)', value: 0.2 * chk.profit, shown: 353.7, tol: 0.05 },
    { what: 'Total distributed incl. sale ($m)', value: chk.realised + chk.unrealised, shown: 3905.5, tol: 0.05 },
    { what: 'Capital and preferred return to LPs ($m)', value: chk.realised + chk.owed, shown: 2932.5, tol: 0.06 },
    { what: 'Preferred-return part ($m)', value: chk.realised + chk.owed - chk.called, shown: 795.4, tol: 0.06 },
    { what: 'Northfield NAV ($m)', value: 0.02 * (chk.unrealised - 0.2 * chk.profit), shown: 14.69, tol: 0.005 },
    { what: 'Northfield accrued carry ($m)', value: 0.02 * 0.2 * chk.profit, shown: 7.07, tol: 0.005 },
    { what: 'Northfield paid in ($m)', value: 0.02 * chk.called, shown: 42.74, tol: 0.005 },
    { what: 'Gross IRR (%)', value: AL.xirr([...IB.deals.map((d) => ({ date: d.entry, cf: -d.equity0 })), ...IB.deals.filter((d) => d.exit).map((d) => ({ date: d.exit, cf: d.equity1 })), { date: '2029-06-30', cf: chk.unrealised }]) * 100, shown: 15.36, tol: 0.005 },
    { what: 'Gross MOIC', value: (chk.realised + chk.unrealised) / chk.deals, shown: 2.09, tol: 0.005 },
    { what: 'Net IRR (%)', value: AL.xirr([...I.lp.flows, { date: '2029-06-30', cf: 0.02 * (chk.unrealised - 0.2 * chk.profit) }]) * 100, shown: 11.40, tol: 0.005 },
    { what: 'Net TVPI', value: (0.02 * chk.realised + 0.02 * (chk.unrealised - 0.2 * chk.profit)) / (0.02 * chk.called), shown: 1.66, tol: 0.005 },
    { what: 'IRR gap (points)', value: G.grossIrr * 100 - G.netIrr * 100, shown: 4.0, tol: 0.05 },
    { what: 'Fees called January–June 2026 ($m)', value: 2 * 0.015 * (240 + 275 + 230 + 240) / 4, shown: 7.39, tol: 0.005 },
    { what: 'Multiple gap', value: (chk.realised + chk.unrealised) / chk.deals - (chk.realised + chk.unrealised - 0.2 * chk.profit) / chk.called, shown: 0.43, tol: 0.005 },
    { what: 'Whole-fund profit on deal flows ($m)', value: chk.realised + chk.unrealised - chk.deals, shown: 2040.5, tol: 0.05 },
    { what: 'Whole-fund GP on deal flows ($m)', value: 0.2 * (chk.realised + chk.unrealised - chk.deals), shown: 408.1, tol: 0.05 },
    { what: 'Halden carry deal by deal ($m)', value: 0.2 * (1187.5 - 380), shown: 161.5, tol: 0.05 },
    { what: 'Corvane carry deal by deal ($m)', value: 0.2 * (1146 - 340), shown: 161.2, tol: 0.05 },
    { what: 'Tollgate carry deal by deal ($m)', value: 0.2 * (464 - 240), shown: 44.8, tol: 0.05 },
    { what: 'Pellow carry deal by deal ($m)', value: 0.2 * (545 - 230), shown: 63.0, tol: 0.05 },
    { what: 'Ostler carry deal by deal ($m)', value: chk.ostler, shown: 32.6, tol: 0.06 },
    { what: 'Deal-by-deal GP total ($m)', value: chk.amTotal, shown: 463.1, tol: 0.05 },
    { what: 'Clawback ($m)', value: chk.amTotal - 0.2 * (chk.realised + chk.unrealised - chk.deals), shown: 55.0, tol: 0.05 },
    { what: 'Excess over whole fund ($m)', value: amAll.gp - euAll.gp, shown: 55.0, tol: 0.05 },
    { what: 'Deal-by-deal GP by June 2026 ($m)', value: 0.2 * ((1187.5 - 380) + (1146 - 340) + (464 - 240)), shown: 367.5, tol: 0.05 },
    { what: 'Whole-fund GP by June 2026 on deal flows ($m)', value: euReal.rows.reduce((s, r) => s + r.gp, 0), shown: 190.5, tol: 0.05 },
    { what: 'Simple example: investment-period fees ($m)', value: 0.02 * 600 * 5, shown: 60, tol: 0.5 },
    { what: 'Simple example: later fees ($m)', value: 0.015 * 400 * 5, shown: 30, tol: 0.5 },
    { what: 'Simple example: total fees ($m)', value: 60 + 30, shown: 90, tol: 0.5 },
    { what: 'Simple example: % of commitments', value: 90 / 600 * 100, shown: 15.0, tol: 0.05 },
    { what: 'Hedge fund after year 1 ($)', value: 100 * 1.2 - 2 - 0.2 * (100 * 1.2 - 2 - 100), shown: 114.40, tol: 0.005 },
    { what: 'Hedge fund after year 2 ($)', value: 114.4 * 0.9 - 0.02 * 114.4, shown: 100.67, tol: 0.005 },
    { what: 'Hedge fund after year 3 ($)', value: (114.4 * 0.9 - 0.02 * 114.4) * 1.15 - 0.02 * (114.4 * 0.9 - 0.02 * 114.4), shown: 113.76, tol: 0.005 },
    { what: 'Year-3 fee without a high-water mark ($)', value: 0.2 * ((114.4 * 0.9 - 0.02 * 114.4) * 1.15 - 0.02 * (114.4 * 0.9 - 0.02 * 114.4) - (114.4 * 0.9 - 0.02 * 114.4)), shown: 2.62, tol: 0.005 },
    { what: 'Hedge fund: year-1 gross gain (%)', value: (120 / 100 - 1) * 100, shown: 20, tol: 1e-9 },
  ],
};
