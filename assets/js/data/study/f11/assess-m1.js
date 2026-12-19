// assess-m1.js — F11 module 1 test: What makes an investment alternative (what-makes-an-investment-alternative,
// fund-structures-fees-and-carry, measuring-private-returns). No hints; full solutions shown on review. Every fund,
// charity, wealth manager and figure in these items is fictional and introduced here, except Northfield’s $500 million
// of unfunded commitments and the Harbourline benchmark’s 2018 venture quartiles, which are the case’s (also fictional).
import { DERIVED, BENCHMARKS } from './case.js?v=49';
import * as AL from '../../../core/alts.js?v=49';

const pc = (x, d = 1) => (x * 100).toFixed(d);
const f2 = (x) => x.toFixed(2);
const usd = (x, d = 0) => x.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });

// a charity’s required return on a private stake it may have to sell at a discount
const CH = { listed: 0.08, years: 4, discount: 0.15 };
const chReq = (1 + CH.listed) / (1 - CH.discount) ** (1 / CH.years) - 1;
const chSimple = CH.listed + CH.discount / CH.years, chOneYear = (1 + CH.listed) / (1 - CH.discount) - 1;
// Pell Street Growth Fund: what is left to invest after fees
const PS = { size: 750, fee: 0.02, ip: 5, step: 0.015, invested: 500, later: 5, target: 1.6 };
const psFees = PS.fee * PS.size * PS.ip + PS.step * PS.invested * PS.later;
const psLeft = (PS.size - psFees) / PS.size;
const psNoStep = (PS.size - PS.fee * PS.size * (PS.ip + PS.later)) / PS.size;
const psOnCommit = (PS.size - PS.fee * PS.size * PS.ip - PS.step * PS.size * PS.later) / PS.size;
const psNeed = PS.target / psLeft;
// Ouse Valley Partners I: a whole-fund waterfall with an early distribution
const OV = { paid: 200, d1: { t: 2, amount: 120 }, d2: { t: 4, amount: 260 }, pref: 0.08, carry: 0.2 };
const ovW = AL.waterfall({ contributions: [{ t: 0, amount: OV.paid }], distributions: [OV.d1, OV.d2], pref: OV.pref, catchUp: 1, carry: OV.carry });
const ovRow = ovW.rows[1];
const ovPrefNoEarly = OV.paid * ((1 + OV.pref) ** OV.d2.t - 1);
const ovPrefOutstanding = (OV.paid - OV.d1.amount) * ((1 + OV.pref) ** (OV.d2.t - OV.d1.t) - 1);
const ovNet = ovW.lp / OV.paid, ovGross = ovW.distributed / OV.paid;
// the index level at which a fund only matches the index (KS-PME = 1)
const KS = { paid: 100, i0: 100, dist: 90, iDist: 130, nav: 60 };
const ksLevel = KS.nav / (1 - KS.dist / KS.iDist) * (KS.i0 / KS.paid);
const ksCheck = AL.ksPme({ flows: [{ date: '2020-01-01', cf: -KS.paid }, { date: '2024-01-01', cf: KS.dist }], nav: { date: '2029-01-01', value: KS.nav }, index: { '2020-01-01': KS.i0, '2024-01-01': KS.iDist, '2029-01-01': ksLevel } }).pme;
// a venture fund against the case’s 2018 benchmark
const VB = BENCHMARKS.venture2018, VF = { irr: 0.12, tvpi: 1.45 };
// TVPI with the carry the GP would take on a sale at the marks
const TC = { paid: 80, dist: 50, account: 70, carry: 8 };
const tcTvpi = AL.fundMultiples({ paidIn: TC.paid, distributed: TC.dist, nav: TC.account - TC.carry }).tvpi;
const UNF = DERIVED.northfield.unfunded;

export const items = [
  {
    id: 'f11-m1-1', lesson: 'what-makes-an-investment-alternative', type: 'num', kind: 'applied',
    prompt: `A charity (fictional) could put money in a listed index fund expected to return ${pc(CH.listed, 0)}% a year. A private fund is the alternative, but the trustees think they might be forced to sell the stake after ${CH.years} years, at ${pc(CH.discount, 0)}% below its value. What expected return a year must the private fund offer for a forced sale then to leave the charity no worse off than the index fund (%, 2 decimals)?`,
    answer: Math.round(chReq * 1e4) / 100, check: () => (1.08 / 0.85 ** 0.25 - 1) * 100, unit: '%', places: 2, tol: 0.01,
    wrong: [
      { value: Math.round(chSimple * 1e4) / 100, say: 'That spreads the discount evenly over the years and adds it to 8%. The discount comes off the compounded value: (1 + r)⁴ × 0.85 must equal 1.08⁴.' },
      { value: Math.round(chOneYear * 1e4) / 100, say: 'That recovers the whole discount in a single year. Over four years each year needs to earn only part of it.' },
    ],
    solution: `The stake must satisfy (1 + r)<sup>${CH.years}</sup> × ${f2(1 - CH.discount)} = ${f2(1 + CH.listed)}<sup>${CH.years}</sup>, so 1 + r = ${f2(1 + CH.listed)} ÷ ${f2(1 - CH.discount)}<sup>1/${CH.years}</sup> = ${(1 + chReq).toFixed(4)}, and r = ${pc(chReq, 2)}%. The private fund needs a premium of about ${pc(chReq - CH.listed, 1)} points a year to cover the risk of an early sale at that discount; the longer the charity can hold, the smaller the premium it needs.`,
  },
  {
    id: 'f11-m1-2', lesson: 'what-makes-an-investment-alternative', type: 'mc', kind: 'conceptual',
    prompt: `Northfield has $${usd(UNF)} million of unfunded commitments: money it has promised to private funds that their managers have not yet called. How should its investment committee treat that sum?`,
    options: [
      'As cash that is already invested, since the commitments count in the private weights',
      'As a claim on its liquid assets that must be met when called, in good markets or bad',
      'As an option it can let lapse if markets fall, since an unpaid call costs nothing',
      'As spare money it can use freely until the call notices come in',
    ],
    answer: 1,
    feedback: {
      0: 'Uncalled money is not yet in the funds: it sits in Northfield’s liquid assets and does not count in the private weights until it is called.',
      2: 'A limited partner that fails to meet a call can lose much of what it has already paid in; the partnership agreement makes the commitment binding.',
      3: 'The calls can come at any time over the investment period, often when markets are weak, so the money has to be kept available.',
    },
    solution: 'A commitment is a binding promise. The managers call it as they find deals, typically over four or five years, and a fall in public markets does not stop the calls. The committee should hold enough liquid assets, after a stress, to meet the calls on top of spending, and count the unfunded commitments when it sizes new ones.',
  },
  {
    id: 'f11-m1-3', lesson: 'what-makes-an-investment-alternative', type: 'mc', kind: 'applied',
    prompt: 'A wealth manager (fictional) sells clients an evergreen private-credit fund that lets investors withdraw up to 5% of the fund each quarter at NAV. It holds loans with no ready buyers. In a downturn, investors holding a quarter of the fund ask to withdraw at once. What is the most likely outcome?',
    options: [
      'The fund sells loans quickly at NAV and pays everyone',
      'Every request is paid in full, because NAV pricing fixes the value',
      'It gates, paying part of each request now',
      'The manager must wind the fund up and return all capital that quarter',
    ],
    answer: 2,
    feedback: {
      0: 'Loans with no ready buyers can be sold quickly only at a discount, which would hurt the investors who stay.',
      1: 'NAV is an estimate of value, not a promise of cash; the fund still has to raise the cash.',
      3: 'Winding up is a last resort; the fund’s terms let it limit withdrawals instead.',
    },
    solution: 'The fund’s liquidity is only as good as its assets’. With a 5% quarterly limit and requests of 25%, the fund pays about a fifth of each request and queues the rest, so investors may wait many quarters for their money. Evergreen structures do not make private assets liquid; they ration the liquidity there is.',
  },
  {
    id: 'f11-m1-4', lesson: 'fund-structures-fees-and-carry', type: 'num', kind: 'numerical',
    prompt: `Pell Street Growth Fund (fictional) has $${PS.size} million of commitments. Its fee is ${pc(PS.fee, 0)}% of commitments a year until the end of year ${PS.ip}, then ${pc(PS.step, 1)}% a year of the cost of the companies it still holds, a cost that averages $${PS.invested} million over years ${PS.ip + 1}–${PS.ip + PS.later}. The fees are drawn from the commitments, with no offsets, and everything else buys companies. For the LPs to get back ${f2(PS.target)} times their commitments before carry, what multiple of their cost must the companies return (×, 2 decimals)?`,
    answer: Math.round(psNeed * 100) / 100, check: () => 1.6 / ((750 - 0.02 * 750 * 5 - 0.015 * 500 * 5) / 750), unit: '×', places: 2, tol: 0.005,
    wrong: [
      { value: PS.target, say: 'That leaves out the fees. Only part of each committed dollar buys companies, so the companies must return more than 1.6× on what they cost.' },
      { value: Math.round(PS.target / psNoStep * 100) / 100, say: 'That charges 2% of commitments for all ten years. After year 5 the fee steps down to 1.5% of the cost still held.' },
      { value: Math.round(PS.target / psOnCommit * 100) / 100, say: 'After the investment period the 1.5% is charged on the $500 million of cost still held, not on the $750 million of commitments.' },
    ],
    solution: `Fees = ${pc(PS.fee, 0)}% × ${PS.size} × ${PS.ip} + ${pc(PS.step, 1)}% × ${PS.invested} × ${PS.later} = ${usd(PS.fee * PS.size * PS.ip, 1)} + ${usd(PS.step * PS.invested * PS.later, 1)} = $${usd(psFees, 1)} million, so $${usd(PS.size - psFees, 1)} million (${pc(psLeft, 1)}% of commitments) buys companies. To return ${f2(PS.target)} × ${PS.size} = $${usd(PS.target * PS.size)} million, they must earn ${usd(PS.target * PS.size)} ÷ ${usd(PS.size - psFees, 1)} = ${f2(psNeed)}× their cost: fees alone open a gap of ${f2(psNeed - PS.target)} between the gross and the net multiple, before any carry.`,
  },
  {
    id: 'f11-m1-5', lesson: 'fund-structures-fees-and-carry', type: 'steps', kind: 'applied',
    prompt: `Ouse Valley Partners I (fictional) drew $${OV.paid} million from its LPs at the start and made only two distributions: $${OV.d1.amount} million at the end of year ${OV.d1.t} and $${OV.d2.amount} million at the end of year ${OV.d2.t}. Its whole-fund waterfall has an ${pc(OV.pref, 0)}% preferred return compounded annually, a full catch-up and ${pc(OV.carry, 0)}% carry.`,
    steps: [
      { id: 'f11-m1-5a', type: 'num', kind: 'applied', prompt: `How much of the year-${OV.d2.t} distribution reaches the LPs as preferred return ($ millions, 2 decimals)?`,
        answer: Math.round(ovRow.preferred * 100) / 100, check: () => 200 * 1.08 ** 4 - 120 * 1.08 ** 2 - 80, unit: '$ million', places: 2, tol: 0.01,
        wrong: [
          { value: Math.round(ovPrefNoEarly * 100) / 100, say: 'That ignores the $120 million paid in year 2. Money returned early stops accruing the preferred return: take it off, compounded to year 4.' },
          { value: Math.round(ovPrefOutstanding * 100) / 100, say: 'That counts only the return owed on the $80 million still out after year 2. The $120 million paid in year 2 was all return of capital, so the 8% on the full $200 million for those two years is still owed.' },
        ] },
      { id: 'f11-m1-5b', type: 'num', kind: 'applied', prompt: `What share of the year-${OV.d2.t} distribution goes to the GP, catch-up and split together (%, 2 decimals)?`,
        answer: Math.round(ovW.gp / OV.d2.amount * 1e4) / 100, check: () => 0.2 * (120 + 260 - 200) / 260 * 100, unit: '%', places: 2, tol: 0.01,
        wrong: [
          { value: OV.carry * 100, say: 'Carry is 20% of the profit, not of each distribution. Most of this one is capital and preferred return owed to the LPs.' },
          { value: Math.round(ovRow.catchUpGp / OV.d2.amount * 1e4) / 100, say: 'That counts only the catch-up. The GP also takes 20% of what is left after it.' },
        ] },
      { id: 'f11-m1-5c', type: 'num', kind: 'applied', prompt: 'What multiple of their money do the LPs receive, after carry (×, 2 decimals)?',
        answer: Math.round(ovNet * 100) / 100, check: () => (380 - 0.2 * (380 - 200)) / 200, unit: '×', places: 2, tol: 0.005,
        wrong: [{ value: Math.round(ovGross * 100) / 100, say: 'That is the gross multiple. The GP’s carry comes out of the distributions before they reach the LPs.' }] },
    ],
    solution: `Year 2: the $${OV.d1.amount} million is all return of capital. Year 4: $${OV.paid - OV.d1.amount} million of capital is still owed. The hurdle compounds the contributions and subtracts the distributions, both at ${pc(OV.pref, 0)}%: ${OV.paid} × 1.08⁴ − ${OV.d1.amount} × 1.08² = ${f2(OV.paid * 1.08 ** 4 - OV.d1.amount * 1.08 ** 2)}, so the preferred return is ${f2(OV.paid * 1.08 ** 4 - OV.d1.amount * 1.08 ** 2)} − ${OV.paid - OV.d1.amount} = $${f2(ovRow.preferred)} million. The catch-up then gives the GP $${f2(ovRow.catchUpGp)} million (20% of the profit paid so far), and the remaining $${f2(ovRow.splitLp + ovRow.splitGp)} million splits 80/20. The GP ends with $${f2(ovW.gp)} million, 20% of the $${usd(ovW.profit)} million profit and ${pc(ovW.gp / OV.d2.amount, 2)}% of the year-${OV.d2.t} distribution; the LPs receive $${f2(ovW.lp)} million, ${f2(ovNet)}× their money.`,
  },
  {
    id: 'f11-m1-6', lesson: 'fund-structures-fees-and-carry', type: 'mc', kind: 'conceptual',
    prompt: 'A buyout fund’s partnership agreement has a 100% fee offset. What does that do?',
    options: [
      'Refunds the portfolio companies the fees the GP charged them',
      'Deducts those fees from the management fee the LPs owe',
      'Lets the GP keep those fees and count them toward the preferred return',
      'Removes the management fee for any quarter in which a company pays the GP a fee',
    ],
    answer: 1,
    feedback: {
      0: 'The companies still pay; the offset decides who in the fund benefits, not whether the fee is charged.',
      2: 'The preferred return is measured on the LPs’ contributions and distributions; company fees do not count toward it.',
      3: 'The offset is dollar for dollar, up to the management fee due: a small company fee reduces the management fee only by that amount.',
    },
    solution: 'Fees the GP charges portfolio companies (for arranging deals, for monitoring) come out of value the LPs own. A 100% offset credits all of them against the management fee, so the GP keeps nothing extra; with a 50% offset the GP keeps half. LPs should check the offset share and which fees it covers.',
  },
  {
    id: 'f11-m1-7', lesson: 'fund-structures-fees-and-carry', type: 'fill', kind: 'conceptual',
    prompt: 'Complete the description of the two waterfall styles.',
    text: 'Under a [[0]] waterfall the GP takes no carry until the LPs have their contributions and the preferred return back across the whole fund. Under a [[1]] waterfall the GP can take carry on each profitable exit, so the LPs depend on its [[2]] obligation at the end of the fund, ideally backed by [[3]] holding part of the carry.',
    blanks: [
      { options: ['whole-fund (European)', 'deal-by-deal (American)', 'clawback', 'an escrow account', 'catch-up'], answer: 0 },
      { options: ['whole-fund (European)', 'deal-by-deal (American)', 'clawback', 'an escrow account', 'catch-up'], answer: 1 },
      { options: ['whole-fund (European)', 'deal-by-deal (American)', 'clawback', 'an escrow account', 'catch-up'], answer: 2 },
      { options: ['whole-fund (European)', 'deal-by-deal (American)', 'clawback', 'an escrow account', 'catch-up'], answer: 3 },
    ],
    solution: 'A whole-fund waterfall pays carry only once the fund as a whole has returned the LPs’ money and the preferred return, so early winners cannot be paid for by later losers. A deal-by-deal waterfall pays carry sooner; if later deals lose money the GP may have been overpaid, and the clawback makes it give the excess back. A clawback is a promise by individuals; an escrow of part of the carry makes it collectable.',
  },
  {
    id: 'f11-m1-8', lesson: 'measuring-private-returns', type: 'num', kind: 'numerical',
    prompt: `An LP’s only payment into a fund (fictional) was $${KS.paid} million, made when a total-return stock index stood at ${KS.i0}. The fund has since returned $${KS.dist} million to it, on a day the index stood at ${KS.iDist}, and the LP’s remaining stake is valued at $${KS.nav} million. How high would the index have to stand today for the fund to have done exactly as well as the index on the Kaplan–Schoar measure (index level, 1 decimal)?`,
    answer: Math.round(ksLevel * 10) / 10, check: () => 60 / (1 - 90 / 130), unit: '', places: 1, tol: 0.05,
    wrong: [
      { value: KS.dist + KS.nav, say: 'That compares the fund’s $150 million with the $100 million paid in as if the distribution came today. The $90 million is grown by the index from the day it was paid.' },
    ],
    solution: `With the index at I today, the KS-PME = (${KS.dist} × I ÷ ${KS.iDist} + ${KS.nav}) ÷ (${KS.paid} × I ÷ ${KS.i0}). Setting it to 1: I − ${KS.dist} × I ÷ ${KS.iDist} = ${KS.nav}, so I = ${KS.nav} ÷ (1 − ${KS.dist} ÷ ${KS.iDist}) = ${ksLevel.toFixed(1)} (the PME there is ${f2(ksCheck)}). Above that level the index would have beaten the fund on the same timing; the higher the index has risen, the more a fund needs to earn to keep up.`,
  },
  {
    id: 'f11-m1-9', lesson: 'measuring-private-returns', type: 'mc', kind: 'applied',
    prompt: `A venture manager’s pitch book calls its 2018 fund (fictional) “top half” on the ${BENCHMARKS.name}: net IRR ${pc(VF.irr)}%, TVPI ${f2(VF.tvpi)}×. The benchmark’s ${VB.funds} venture funds of 2018 have quartile boundaries of IRR ${pc(VB.irr.q1)}% / ${pc(VB.irr.median)}% / ${pc(VB.irr.q3)}% and TVPI ${f2(VB.tvpi.q1)}× / ${f2(VB.tvpi.median)}× / ${f2(VB.tvpi.q3)}× (top quartile boundary / median / bottom quartile boundary). What is the fair reading?`,
    options: [
      'Top half on both measures, as the pitch book says',
      'Top quartile: 12.0% is far above the 9.5% median',
      'Second quartile on IRR but third on TVPI: the IRR’s rank may owe something to timing',
      'Bottom half, since a TVPI under the median means it lost money',
    ],
    answer: 2,
    feedback: {
      0: `The TVPI of ${f2(VF.tvpi)}× is below the ${f2(VB.tvpi.median)}× median: on money returned the fund is in the bottom half.`,
      1: `The top quartile starts at ${pc(VB.irr.q1)}%; ${pc(VF.irr)}% is between the median and that boundary.`,
      3: `A TVPI of ${f2(VF.tvpi)}× means the fund has returned or holds ${f2(VF.tvpi)} dollars per dollar paid in; below the median is not a loss.`,
    },
    solution: `On IRR the fund sits between the median (${pc(VB.irr.median)}%) and the top-quartile boundary (${pc(VB.irr.q1)}%): second quartile. On TVPI it sits between the bottom-quartile boundary (${f2(VB.tvpi.q3)}×) and the median (${f2(VB.tvpi.median)}×): third quartile. A higher rank on IRR than on the multiple suggests early distributions or a subscription line flattered the rate; “top half” is true for one measure only.`,
  },
  {
    id: 'f11-m1-10', lesson: 'measuring-private-returns', type: 'multi', kind: 'conceptual',
    prompt: 'Which of these would raise a fund’s IRR while leaving its TVPI about the same? Select all that apply.',
    options: [
      'Paying for deals with a subscription line for a year before calling the LPs’ money',
      'Returning the same total proceeds two years sooner',
      'Holding the companies two years longer and selling them for the same amount',
      'Charging the management fee on invested capital instead of commitments',
      'Marking the unsold companies up by 20%',
    ],
    answer: [0, 1],
    feedback: {
      2: 'The same money over a longer time lowers the IRR.',
      3: 'Lower fees leave the LPs more money, so the TVPI rises as well as the IRR.',
      4: 'A higher NAV raises the TVPI too.',
    },
    solution: 'The IRR depends on when money moves; the TVPI only on how much. Delaying calls with a subscription line shortens the time the LPs’ money is at work (the line’s interest trims the multiple slightly), and returning the same proceeds sooner does the same at the other end. Lower fees and higher marks change the amounts, so they move the multiple too.',
  },
  {
    id: 'f11-m1-11', lesson: 'measuring-private-returns', type: 'num', kind: 'applied',
    prompt: `An LP (fictional) has paid $${TC.paid} million into a buyout fund and received $${TC.dist} million back. The GP’s statement values its capital account at $${TC.account} million before carry; if the fund sold everything at those values, $${TC.carry} million of that would go to the GP as carried interest. What is the LP’s TVPI (×, 2 decimals)?`,
    answer: Math.round(tcTvpi * 100) / 100, check: () => (50 + 70 - 8) / 80, unit: '×', places: 2, tol: 0.005,
    wrong: [
      { value: (TC.dist + TC.account) / TC.paid, say: 'That counts the capital account before carry. If the companies were sold at those values the GP would take $8 million of it.' },
      { value: Math.round(TC.dist / TC.paid * 1000) / 1000, say: 'That is the DPI, the cash returned only. TVPI adds the value still held.' },
    ],
    solution: `The LP’s share of the value still held, net of the carry a sale at those values would pay, is ${TC.account} − ${TC.carry} = $${TC.account - TC.carry} million. TVPI = (${TC.dist} + ${TC.account - TC.carry}) ÷ ${TC.paid} = ${f2(tcTvpi)}×, of which DPI is ${(TC.dist / TC.paid).toFixed(3)} and RVPI ${((TC.account - TC.carry) / TC.paid).toFixed(3)}. Reports should say whether a NAV is before or after accrued carry.`,
  },
  {
    id: 'f11-m1-12', lesson: 'fund-structures-fees-and-carry', type: 'order', kind: 'conceptual',
    prompt: 'Put these events in a closed-end buyout fund’s life in order, earliest first.',
    items: [
      'The first close: LPs sign the partnership agreement and commit capital',
      'Capital calls as the GP buys companies during the investment period',
      'The management fee steps down to the cost of the companies still held',
      'Most of the exits: proceeds go out through the waterfall',
      'Extensions of the fund’s term while the last companies are sold',
      'The final distribution and the test of whether the GP owes a clawback',
    ],
    solution: 'A fund raises commitments at one or more closes, calls them as it invests over the investment period (usually about five years), then charges a lower fee on what it still holds. Most exits come in the second half of its ten-year life, often with one or two one-year extensions; at the end the final waterfall shows whether the GP was overpaid and owes a clawback.',
  },
];
