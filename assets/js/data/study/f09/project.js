// project.js — F09 applied project: the Avery Trust's bond portfolio. Hollis Avery moves the $150,000 of bonds he
// held in a fund (F08 BOOK.bonds) into the Avery Trust (fictional), which must pay $40,000 of university fees on
// 2 January 2032, 2033, 2034 and 2035. The student values the fees on the 2 January 2029 curve, matches them with the
// government bonds offered, immunises them with two bonds, tests both under the case's shifts and twists, weighs
// Brightcup's new notes and Kestrel's bonds, and writes a memo to Hollis. Every figure is computed below from case.js
// and the engine, and checked by `verify`. The stage tools are built here on the engine, not taken from the lessons.
import { TRUST, TRUST_BONDS, TRUST_DERIVED as TD, CURVE, SPOTS, FORWARDS as FWD, SCENARIOS, NOTES, DERIVED as D, BOND, DEFAULT_TABLE, RECOVERY, SPREADS } from './case.js?v=47';
import * as FI from '../../../core/fixedincome.js?v=47';

const n = (x, d = 0) => x.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const usd = (x, d = 0) => `${x < 0 ? '−' : ''}$${n(Math.abs(x), d)}`;
const sgn = (x, d = 2) => `${x < 0 ? '−' : '+'}$${n(Math.abs(x), d)}`;
const r2 = (x) => x.toFixed(2);

// ——— stage 1: the liabilities on the 2 January 2029 curve
const B = Object.fromEntries(TRUST_BONDS.map((b) => [b.id, b]));
const LF = TRUST.liabilities.map((l) => ({ t: l.t, cf: l.amount }));
const PV = TD.pv, SURPLUS = TD.surplus, MAC = TD.macaulay, DUR = TD.duration, CONV = TD.convexity;
const pvEach = LF.map((f) => f.cf * FI.dfAt(SPOTS, f.t));
const pvAtPar = LF.reduce((s, f) => s + f.cf / (1 + CURVE.par[f.t - 1]) ** f.t, 0);
const liabYield = FI.yieldOfFlows(LF, PV, 1);

// ——— stage 2: cash-flow matching with the bonds offered. The engine's rule (last fee first, the highest-yielding bond
// maturing on each date) picks the 2035 strip over the 5.00% 2035; that is also the cheapest match these seven bonds
// allow with idle cash earning nothing (checked against a linear programme in review). The coupon-bonds-only match
// (case.js TRUST_DERIVED.cashFlowMatch) is shown for comparison.
const COUPON_BONDS = TRUST_BONDS.filter((b) => b.couponRate > 0);
const CFM = FI.cashFlowMatch({ liabilities: TRUST.liabilities, bonds: TRUST_BONDS }), CFM_COST = CFM.cost, CFM_EXTRA = CFM_COST - PV;
const CFM_C = TD.cashFlowMatch;                                      // with the 5.00% 2035 instead of the strip
const hold = (id) => CFM.holdings.find((h) => h.bond.id === id);
const HS = hold('s35'), H34 = hold('t34'), H33 = hold('t33');
const H35C = CFM_C.holdings.find((h) => h.bond.id === 't35');
const idle = CFM.schedule[0].cashIn;                                 // coupons received in 2030 (and again in 2031) with no fee due
const yS35 = FI.yieldOfFlows(B.s35.flows, B.s35.price, 1), yT35 = FI.yieldOfFlows(B.t35.flows, B.t35.price, 1);
const extraAt4 = FI.cashFlowMatch({ liabilities: TRUST.liabilities, bonds: TRUST_BONDS, carry: 0.04 }).cost - PV;
const cfmHold = CFM.holdings.map((h) => ({ flows: h.bond.flows, units: h.units }));

// ——— stage 3: immunisation with the 2031 and 2039 bonds
const IM = TD.immunise, I31 = IM.holdings[0], I39 = IM.holdings[1];
const immHold = [{ flows: B.t31.flows, units: I31.units }, { flows: B.t39.flows, units: I39.units }];
const immCostAtQuotes = I31.units * B.t31.price + I39.units * B.t39.price;
const twist = (s1, s10) => (t) => (s1 + (s10 - s1) * (t - 1) / 9) / 1e4;
const surplusOf = (holdings, shift) => FI.surplus({ liabilities: TRUST.liabilities, holdings, spots: SPOTS, shift });
const SC = Object.fromEntries(Object.entries(SCENARIOS).map(([k, s]) => [k, { name: s.name, imm: surplusOf(immHold, s.shift), cfm: surplusOf(cfmHold, s.shift) }]));
const BASE = { imm: surplusOf(immHold, 0), cfm: surplusOf(cfmHold, 0) };   // surplus on today's curve (curve values, not quotes)
const pvDown = FI.priceFromSpots(LF, SCENARIOS.parallelDown.spots);
const feesSteep = FI.priceFromSpots(LF, SCENARIOS.steepener.spots) - PV;
// the given (rounded) inputs for the immunisation questions
const G = { pv: Math.round(PV * 100) / 100, dL: Math.round(DUR * 1e4) / 1e4, d31: Math.round(I31.duration * 1e4) / 1e4, d39: Math.round(I39.duration * 1e4) / 1e4,
  w31: Math.round(I31.weight * 1e4) / 1e4, c31: Math.round(I31.convexity * 1000) / 1000, c39: Math.round(I39.convexity * 1000) / 1000, cL: Math.round(CONV * 100) / 100 };
const portConv = IM.portfolio.convexity;

// ——— stage 4: credit
const t39Yield = FI.yieldOfFlows(B.t39.flows, B.t39.price, 1);
const notesEAY = D.notes.effectiveAnnual, pickup = notesEAY - t39Yield;
const ptw = (y) => FI.priceToWorst(NOTES, NOTES.calls, y);
const P0 = Math.round(ptw(NOTES.reofferYield) * 1000) / 1000, Pdn = Math.round(ptw(NOTES.reofferYield - 0.005) * 1000) / 1000, Pup = Math.round(ptw(NOTES.reofferYield + 0.005) * 1000) / 1000;
const effDur = (Pdn - Pup) / (2 * P0 * 0.005);
// the price-to-worst duration depends on the step (a kink at the 6.25% coupon): the duration-and-convexity lesson's caveat
const effDurAt = (dy) => FI.effectiveDuration((s) => ptw(NOTES.reofferYield + s), dy);
const swapDur = (I31.value * I31.duration + I39.value * effDur) / PV;   // the immunised pair with notes in place of the 2039s
const LGD_UNSEC = 1 - RECOVERY.seniorUnsecured.rate;
const NOTES_FACE = 50_000, notesEL = NOTES_FACE * DEFAULT_TABLE.BBB[5] * LGD_UNSEC;
const KS = BOND.kestrel, KQ = Math.round(KS.price * 100) / 100;
const kestrelBond = { id: 'kestrel', name: KS.name, couponRate: KS.couponRate, years: KS.years, price: KQ };
const CFM_K = FI.cashFlowMatch({ liabilities: TRUST.liabilities, bonds: [...TRUST_BONDS, kestrelBond] });
const HK = CFM_K.holdings.find((h) => h.bond.id === 'kestrel');
const kFace = HK.units * 100, kEL = kFace * DEFAULT_TABLE.B[KS.years - 1] * LGD_UNSEC, kSaving = CFM_COST - CFM_K.cost;
const kShort = Math.round((kFace * (1 + KS.couponRate) - RECOVERY.seniorUnsecured.rate * kFace) / 100) * 100;   // 2034 fee short if Kestrel defaults just before

// ——— stage tools
const RATING_KEYS = ['A', 'BBB', 'BB', 'B'];
const TOOLS = {
  liabilities: {
    type: 'formula', title: 'The trust’s fees on the 2 January 2029 curve',
    intro: 'Four fees of $40,000, each discounted at the case’s spot rate for its date. Move the whole curve to see how their value responds.',
    inputs: [{ id: 'shift', label: 'Parallel shift in every spot rate (basis points)', min: -200, max: 200, step: 25, value: 0, fmt: 'int' }],
    compute: (v) => {
      const sp = FI.shiftCurve(SPOTS, v.shift / 1e4), m = FI.curveMeasures(LF, sp);
      const each = LF.map((f) => f.cf * FI.dfAt(sp, f.t));
      return {
        headline: { label: 'Present value of the fees', value: usd(m.price, 2) },
        rows: [...LF.map((f, i) => [`2 January ${2029 + f.t} (year ${f.t}, spot ${(FI.spotAt(sp, f.t) * 100).toFixed(4)}%)`, usd(each[i], 2)]),
          ['Macaulay duration (years)', m.macaulay.toFixed(4)], ['Duration for a parallel shift', m.duration.toFixed(4)], ['Convexity', m.convexity.toFixed(4)],
          ['$150,000 less the present value', sgn(TRUST.funds - m.price)]],
        note: v.shift === 0 ? 'On the case’s curve. A surplus here assumes the $150,000 is invested at these rates; it says nothing yet about how.' : v.shift > 0 ? 'Higher rates lower the value of the fees: less money is needed today to meet them.' : 'Lower rates raise the value of the fees: more money is needed today to meet them.',
        chart: { kind: 'bar', x: { label: 'Fee date', values: LF.map((f) => `Jan ${2029 + f.t}`) },
          series: [{ name: 'Present value ($)', values: each.map((x) => Math.round(x * 100) / 100) }], y: { label: 'Present value ($)', format: 'money' } },
      };
    },
  },
  match: {
    type: 'formula', title: 'Cash-flow matching the fees',
    intro: 'The engine buys, for each fee from the last to the first, enough of the highest-yielding bond maturing on that date to cover what the bonds already bought leave unpaid. Coupons that arrive before a fee is due are kept as cash until then, earning the rate you set.',
    inputs: [
      { id: 'carry', label: 'Interest on cash held between payments (% a year)', min: 0, max: 5, step: 0.5, value: 0, fmt: 'pct' },
      { id: 'strip', label: 'Offer the 2035 strip (0 = no, 1 = yes)', min: 0, max: 1, step: 1, value: 1, fmt: 'int' },
    ],
    compute: (v) => {
      const res = FI.cashFlowMatch({ liabilities: TRUST.liabilities, bonds: v.strip ? TRUST_BONDS : COUPON_BONDS, carry: v.carry / 100 });
      return {
        headline: { label: 'Cost of the matched portfolio', value: usd(res.cost, 2) },
        rows: [...res.holdings.map((h) => [`${h.bond.name} at ${h.bond.price.toFixed(2)}: face ${usd(h.units * 100, 2)}`, usd(h.cost, 2)]),
          ['Cost less the fees’ present value', sgn(res.cost - PV)], ['$150,000 less the cost', sgn(TRUST.funds - res.cost)]],
        note: v.carry > 0 ? 'Interest on the idle coupons means fewer bonds are needed, but the engine assumes the trust can earn this rate with certainty, which nobody can promise today.' : v.strip ? 'With no interest on cash, the coupons of 2030 and 2031 sit idle until the first fee, so the trust buys a little more than the fees are worth.' : 'Without the strip, the 5.00% 2035 covers the last fee, and its coupons for 2030 and 2031 sit idle as well: the match costs more.',
        chart: { kind: 'bar', x: { label: 'Year', values: res.schedule.map((s) => `${2029 + s.t}`) },
          series: [{ name: 'Bond cash flows ($)', values: res.schedule.map((s) => Math.round(s.cashIn)) }, { name: 'Fees ($)', values: res.schedule.map((s) => s.liability) }],
          y: { label: 'Cash ($)', format: 'money' } },
      };
    },
  },
  shifts: {
    type: 'formula', title: 'Immunised or matched: test the curve',
    intro: `The immunised portfolio holds ${usd(I31.value, 2)} of the 4.00% 2031 and ${usd(I39.value, 2)} of the 4.75% 2039; the matched portfolio is the one from stage 2. The curve moves at once, in a straight line between the 1-year and 10-year changes you set. Surplus is the portfolio’s value less the fees’ value, both on the new curve.`,
    inputs: [
      { id: 's1', label: 'Change in the 1-year spot rate (basis points)', min: -200, max: 200, step: 25, value: -25, fmt: 'int' },
      { id: 's10', label: 'Change in the 10-year spot rate (basis points)', min: -200, max: 200, step: 25, value: 50, fmt: 'int' },
    ],
    compute: (v) => {
      const f = twist(v.s1, v.s10), im = surplusOf(immHold, f), cm = surplusOf(cfmHold, f);
      const xs = Array.from({ length: 9 }, (_, i) => -200 + 50 * i);
      return {
        headline: { label: 'Immunised portfolio: surplus', value: sgn(im) },
        rows: [['Matched portfolio: surplus', sgn(cm)], ['Fees: present value on the new curve', usd(FI.priceFromSpots(LF, FI.shiftCurve(SPOTS, f)), 2)],
          ['4.00% 2031: price per 100', FI.priceFromSpots(B.t31.flows, FI.shiftCurve(SPOTS, f)).toFixed(4)], ['4.75% 2039: price per 100', FI.priceFromSpots(B.t39.flows, FI.shiftCurve(SPOTS, f)).toFixed(4)]],
        note: v.s1 === v.s10 ? 'A parallel shift: the immunised portfolio stays just ahead, as Redington’s conditions promise.' : v.s10 > v.s1 ? 'A steepening: the 2039 bond falls further than the fees, and the immunised portfolio falls behind. The matched portfolio does not care: its bonds pay the fees whatever their prices.' : 'A flattening: the long bond gains on the fees, so the immunised portfolio comes out ahead this time.',
        chart: { kind: 'line', x: { label: 'Parallel shift (basis points)', values: xs },
          series: [{ name: 'Immunised: surplus ($)', values: xs.map((x) => Math.round(surplusOf(immHold, x / 1e4) * 100) / 100) }, { name: 'Matched: surplus ($)', values: xs.map((x) => Math.round(surplusOf(cfmHold, x / 1e4) * 100) / 100) }],
          y: { label: 'Surplus ($)', format: 'num' } },
      };
    },
  },
  credit: {
    type: 'formula', title: 'What does the extra spread pay for?',
    intro: 'Expected default loss on a corporate holding, from the case’s cumulative default table, against the spread income it earns at the case’s average spread for its rating. Both are simple sums over the years held, not discounted.',
    inputs: [
      { id: 'r', label: 'Rating (1 = A, 2 = BBB, 3 = BB, 4 = B)', min: 1, max: 4, step: 1, value: 2, fmt: 'int' },
      { id: 'face', label: 'Face value held', min: 5000, max: 60000, step: 5000, value: 50000, fmt: 'money' },
      { id: 'years', label: 'Years held', min: 1, max: 10, step: 1, value: 6, fmt: 'int' },
      { id: 'rec', label: 'Recovery rate', min: 0, max: 80, step: 5, value: 40, fmt: 'pct' },
    ],
    compute: (v) => {
      const key = RATING_KEYS[v.r - 1], cum = DEFAULT_TABLE[key], lgd = 1 - v.rec / 100, s = SPREADS[key];
      const el = (y) => v.face * cum[y - 1] * lgd, inc = (y) => v.face * s * y;
      const ys = Array.from({ length: 10 }, (_, i) => i + 1);
      return {
        headline: { label: `Expected default loss over ${v.years} year${v.years > 1 ? 's' : ''}`, value: usd(el(v.years), 2) },
        rows: [['Rating', key], ['Cumulative default probability', `${(cum[v.years - 1] * 100).toFixed(2)}%`], ['Average spread for the rating', `${(s * 100).toFixed(2)} points`],
          ['Spread income over the period', usd(inc(v.years), 2)], ['Expected loss as a share of spread income', `${(el(v.years) / inc(v.years) * 100).toFixed(1)}%`]],
        note: el(v.years) < inc(v.years) ? 'The spread more than covers the average loss. The rest pays for losses that come in bad times, for downgrades and for the cost of selling a corporate bond in a hurry.' : 'At this rating and recovery the expected loss uses up the whole spread.',
        chart: { kind: 'bar', x: { label: 'Years held', values: ys },
          series: [{ name: 'Expected loss ($)', values: ys.map((y) => Math.round(el(y))) }, { name: 'Spread income ($)', values: ys.map((y) => Math.round(inc(y))) }],
          y: { label: '$', format: 'money' } },
      };
    },
  },
};

export default {
  title: 'The Avery Trust’s bond portfolio',
  brief: [
    { p: `It is 2 January 2029. Hollis Avery is moving the $${n(TRUST.funds)} of bonds he held in a fund into the Avery Trust, which must pay his granddaughter’s university fees: $40,000 on 2 January of 2032, 2033, 2034 and 2035. The trustees will sell the fund and invest the cash in bonds chosen for the job. Hollis wants to know what the fees are worth today, how the trust can be sure of paying them, and whether some of the money should go into corporate bonds such as Brightcup’s new 6.25% notes, which pay more.` },
    { p: 'You are advising the trustees. Value the fees on today’s government curve, build a portfolio that matches them payment for payment, build a cheaper immunised portfolio, test both when the curve shifts and twists, weigh the corporate bonds on offer, and write Hollis a memo. The trust, its bonds and all figures are fictional; the methods are the ones a pension or endowment manager would use.' },
  ],
  deliverables: [
    'The present value of the four fees on the 2 January 2029 spot curve, their duration and convexity, and the surplus over $150,000.',
    'A cash-flow-matched portfolio of the government bonds offered, its cost and why it costs more than the fees are worth.',
    'A two-bond immunised portfolio, a check of Redington’s conditions, and both portfolios tested under parallel shifts and the case’s steepener and flattener.',
    'An assessment of replacing part of the portfolio with Brightcup’s notes or Kestrel’s bonds: expected loss, spread, effective duration and what the extra yield pays for.',
    'A memo to Hollis recommending a portfolio.',
  ],
  stages: [
    {
      id: 'liabilities', title: 'Value the fees',
      html: 'Start with what the trust owes. Each fee is a fixed dollar amount on a known date, so it is valued like a zero-coupon bond: discount it at the spot rate for its date.',
      tool: { kind: 'widget', widget: TOOLS.liabilities },
      items: [
        { id: 'f09-pj-1', type: 'num', kind: 'numerical',
          prompt: 'What is the present value of the four $40,000 fees on the case’s 2 January 2029 spot curve ($, to the cent)?',
          answer: Math.round(PV * 100) / 100, check: () => 40000 * (0.881922 + 0.842 + 0.802443 + 0.763579), unit: '$', places: 2, tol: 0.5,
          wrong: [
            { value: Math.round(pvAtPar * 100) / 100, say: 'That discounts at the par yields. A par yield is the yield on a coupon bond; a single payment is discounted at the spot rate for its date.' },
            { value: 160000, say: 'That adds the fees without discounting. Money paid in 2032–2035 is worth less today.' },
          ],
          solution: `Discount factors for years 3–6 are 0.881922, 0.842000, 0.802443 and 0.763579. PV = 40,000 × their sum = ${pvEach.map((x) => usd(x, 2)).join(' + ')} = ${usd(PV, 2)}.` },
        { id: 'f09-pj-2', type: 'num', kind: 'numerical',
          prompt: 'By how much does the trust’s $150,000 exceed the present value of the fees ($, to the cent)?',
          answer: Math.round(SURPLUS * 100) / 100, check: () => 150000 - 40000 * (0.881922 + 0.842 + 0.802443 + 0.763579), unit: '$', places: 2, tol: 0.5,
          wrong: [{ value: -10000, say: 'That compares $150,000 with the undiscounted $160,000. Compare it with the fees’ present value.' }],
          solution: `${usd(TRUST.funds)} − ${usd(PV, 2)} = ${usd(SURPLUS, 2)}: about ${(SURPLUS / TRUST.funds * 100).toFixed(0)}% of the money is not needed for the fees, if it is invested at the curve’s rates.` },
        { id: 'f09-pj-3', type: 'num', kind: 'numerical',
          prompt: 'What is the Macaulay duration of the fees: the average date of payment, weighted by present value (years, 2 decimals)?',
          answer: Math.round(MAC * 100) / 100, check: () => [3, 4, 5, 6].reduce((s, t, i) => s + t * [0.881922, 0.842, 0.802443, 0.763579][i], 0) / (0.881922 + 0.842 + 0.802443 + 0.763579), unit: 'years', places: 2, tol: 0.005,
          wrong: [{ value: 4.5, say: 'That is the plain average of the dates. Weight each date by its fee’s present value; the later fees count for less.' }, { value: Math.round(DUR * 100) / 100, say: 'That is the duration for a parallel shift in the spot curve (each term divided by 1 + its spot rate). The question asks for the Macaulay duration.' }],
          solution: `Σ t × PV<sub>t</sub> ÷ PV = (3 × ${n(pvEach[0], 2)} + 4 × ${n(pvEach[1], 2)} + 5 × ${n(pvEach[2], 2)} + 6 × ${n(pvEach[3], 2)}) ÷ ${n(PV, 2)} = ${MAC.toFixed(4)} years. The curve duration, which divides each term by 1 + its spot rate, is ${DUR.toFixed(4)}; the convexity is ${CONV.toFixed(2)}.` },
        { id: 'f09-pj-4', type: 'mc', kind: 'applied',
          prompt: `Hollis reads the result and says: “So there is about $18,000 to spare, whatever happens to interest rates.” What is wrong with that?`,
          options: ['It holds only once the money is invested to move with the fees', 'Nothing: the fees are fixed in dollars, so their value cannot change with rates', 'The surplus should be measured with the trust’s expected return on shares', 'The fees should be valued at the 10-year rate, the longest on the curve'],
          answer: 0,
          feedback: { 1: `The fees are fixed in dollars, but their present value moves with rates: the tool shows it rising about ${usd(Math.round((pvDown - PV) / 10) * 10)} if rates fall one point.`, 2: 'A fixed obligation is valued at the rate on safe bonds with the same timing; an expected return on shares would understate what is needed.', 3: 'Each fee is discounted at the spot rate for its own date.' },
          solution: `If rates fell one point, the fees would be worth ${usd(pvDown, 2)}; held as cash, the $150,000 would not move. The surplus is safe only once the money is invested in assets that move with the fees, which is what the next two stages build.` },
      ],
    },
    {
      id: 'match', title: 'Match the fees with government bonds',
      html: `The trust is offered seven fictional government bonds at market prices: ${TRUST_BONDS.map((b) => `${b.name} at ${b.price.toFixed(2)}`).join('; ')}. All mature on 2 January; all but the strip pay an annual coupon on that date, and the strip pays only its 100 at maturity. A cash-flow-matched portfolio holds bonds whose coupons and redemptions pay each fee as it falls due, so it needs no selling and no forecast of rates. Build it from the last fee backwards: for each fee, buy the highest-yielding bond maturing on its date, in just the amount that pays what the bonds already bought leave unpaid. Assume, as a cautious trustee would, that coupons received before a fee is due are kept as cash earning nothing until then: nobody can promise today what they will earn.`,
      tool: { kind: 'widget', widget: TOOLS.match },
      items: [
        { id: 'f09-pj-5', type: 'mc', kind: 'conceptual',
          prompt: `Two bonds mature on the date of the last fee: the Government 5.00% 2035 and the 2035 strip. The rule picks the strip. Why is it the better choice here?`,
          options: ['It pays nothing early, so no coupons sit idle as cash', 'A zero-coupon bond carries no interest-rate risk', 'It is quoted below its value on the spot curve', 'Its yield is the lower of the two, so it is the safer bond'],
          answer: 0,
          feedback: { 1: 'A strip has the longest duration of any bond of its maturity. Held to the fee date its price along the way does not matter, but that is true of the 5.00% 2035 as well.', 2: 'Every quote is the bond’s spot-curve value rounded to the cent; neither bond is cheap.', 3: `The strip yields more: ${(yS35 * 100).toFixed(2)}% (the 6-year spot rate) against ${(yT35 * 100).toFixed(2)}% for the 5.00% 2035, which is why the rule picks it.` },
          solution: `To pay the 2035 fee the 5.00% 2035 would need ${usd(H35C.units * 100, 2)} of face, and that would also pay ${usd(H35C.units * 5, 2)} of coupons in each of 2030 and 2031, when no fee is due; kept as cash at 0% until 2032, that money earns less than the curve assumes. The strip pays its whole value on the fee date. Set the tool’s strip switch to 0 and the match costs ${usd(CFM_C.cost, 2)}, ${usd(CFM_C.cost - CFM_COST, 2)} more than with the strip. Here the highest-yielding bond also gives the cheapest match these seven bonds allow.` },
        { id: 'f09-pj-6', type: 'num', kind: 'numerical',
          prompt: 'The strip pays the 2035 fee. The Government 4.25% 2034 is bought so that its final coupon and redemption pay the 2034 fee exactly. How much face value of the Government 4.50% 2033 does the 2033 fee then need ($, to the cent)?',
          answer: Math.round(H33.units * 100 * 100) / 100, check: () => (40000 - 4.25 * 40000 / 104.25) / 1.045, unit: '$', places: 2, tol: 0.5,
          wrong: [
            { value: Math.round(40000 / 1.045 * 100) / 100, say: 'That ignores the 2034 bond’s coupon in 2033, which already pays part of the fee.' },
            { value: Math.round((40000 - 0.0425 * 40000) / 1.045 * 100) / 100, say: 'That gives the 2034 bond $40,000 of face. Its final payment is 104.25 per 100 of face, so its face is 40,000 ÷ 1.0425 and its 2033 coupon is a little under $1,700.' },
          ],
          solution: `2034 bond: face = 40,000 ÷ 1.0425 = ${usd(H34.units * 100, 2)}, which pays a coupon of 4.25% × ${n(H34.units * 100, 2)} = ${usd(H34.units * 4.25, 2)} in 2033. The 2033 bond must pay the rest, 40,000 − ${n(H34.units * 4.25, 2)} = ${n(40000 - H34.units * 4.25, 2)}, and pays 104.50 per 100 of face: face = ${n(40000 - H34.units * 4.25, 2)} ÷ 1.045 = ${usd(H33.units * 100, 2)}.` },
        { id: 'f09-pj-7', type: 'num', kind: 'numerical',
          prompt: 'The 2032 fee is completed with the Government 3.75% 2032, counting every coupon the other bonds pay in 2030, 2031 and 2032. How much more does the whole matched portfolio cost than the fees’ present value from stage 1 ($, to the cent)? The tool, with the strip offered and no interest on cash, shows the holdings.',
          answer: Math.round(CFM_EXTRA * 100) / 100,
          check: () => { const u34 = 40000 / 104.25, u33 = (40000 - 4.25 * u34) / 104.5, u32 = (40000 - 3 * (4.25 * u34 + 4.5 * u33)) / (103.75 + 2 * 3.75); return 400 * 76.36 + u34 * 98.99 + u33 * 100.43 + u32 * 98.56 - 40000 * (0.881922 + 0.842 + 0.802443 + 0.763579); },
          unit: '$', places: 2, tol: 1,
          wrong: [
            { value: Math.round((CFM_C.cost - PV) * 100) / 100, say: 'That uses the 5.00% 2035 for the last fee. The strip is offered and yields more, so the match uses it.' },
            { value: Math.round(CFM_COST * 100) / 100, say: 'That is the cost itself. Subtract the fees’ present value from stage 1.' },
          ],
          solution: `Cost = ${CFM.holdings.map((h) => `${usd(h.cost, 2)} (${h.bond.name.replace('Government ', '')})`).join(' + ')} = ${usd(CFM_COST, 2)}, which is ${usd(CFM_EXTRA, 2)} more than the fees’ ${usd(PV, 2)}. It leaves ${usd(TRUST.funds - CFM_COST, 2)} of the $150,000 free.` },
        { id: 'f09-pj-8', type: 'mc', kind: 'conceptual',
          prompt: 'Every bond is priced on the same curve as the fees. Why does the matched portfolio still cost more than the fees are worth?',
          options: ['Early coupons sit idle as cash until the first fee', 'The government bonds are quoted above the values the spot curve gives them', 'Matching must buy whole bonds, so it rounds up every holding', 'Coupon bonds always cost more than zero-coupon bonds with the same yield'],
          answer: 0,
          feedback: { 1: 'Each bond’s quote is its spot-curve value rounded to the cent; here rounding moves the total by less than a dollar.', 2: 'The tool buys fractions of 100 face, so nothing is rounded up.', 3: 'Prices depend on discounting each payment at its spot rate, not on whether the bond pays coupons.' },
          solution: `The 2032, 2033 and 2034 bonds pay ${usd(idle, 2)} of coupons in each of 2030 and 2031, when no fee is due. Kept as cash at 0% until 2032, that money is worth less than the curve assumes: the forward rates say it could earn about ${(FWD[1] * 100).toFixed(1)}–${(FWD[2] * 100).toFixed(1)}% a year. Set the tool’s interest on cash to 4% and the extra cost falls to about ${usd(extraAt4)}; but the trust cannot be sure today of earning it, so it pays the extra for certainty.` },
      ],
    },
    {
      id: 'immunise', title: 'Immunise, then test both portfolios',
      html: 'An immunised portfolio matches the fees’ present value and duration with just two bonds, the 4.00% 2031 and the 4.75% 2039, and needs convexity at least as high as theirs. It is not tied to the fees’ dates, so it can be built from the most liquid bonds, but it must be rebalanced as time passes: the 2031 bond repays a year before the first fee, so its proceeds must be reinvested at whatever rates then hold, and 2039 bonds must be sold to pay the fees.',
      tool: { kind: 'widget', widget: TOOLS.shifts },
      items: [
        { id: 'f09-pj-9', type: 'num', kind: 'numerical',
          prompt: `The fees are worth ${usd(G.pv, 2)} with a duration of ${G.dL.toFixed(4)} (for a parallel shift of the spot curve). Measured the same way, the 2031 bond has a duration of ${G.d31.toFixed(4)} and the 2039 bond ${G.d39.toFixed(4)}. How much should the trust put in the 2031 bond ($, to the nearest dollar)?`,
          answer: Math.round(I31.value), check: () => G.pv * (G.d39 - G.dL) / (G.d39 - G.d31), unit: '$', places: 0, tol: 5,
          wrong: [{ value: Math.round(I39.value), say: 'That is the amount for the 2039 bond. The 2031 bond’s share is (D<sub>2039</sub> − D<sub>L</sub>) ÷ (D<sub>2039</sub> − D<sub>2031</sub>).' }],
          solution: `Weight in the 2031 bond = (${G.d39} − ${G.dL}) ÷ (${G.d39} − ${G.d31}) = ${(I31.weight * 100).toFixed(2)}%: ${usd(I31.value, 2)}. The other ${(I39.weight * 100).toFixed(2)}%, ${usd(I39.value, 2)}, goes in the 2039 bond. At the quoted prices the two cost ${usd(immCostAtQuotes, 2)}, ${usd(CFM_COST - immCostAtQuotes, 2)} less than the matched portfolio.` },
        { id: 'f09-pj-10', type: 'num', kind: 'numerical',
          prompt: `The 2031 bond has a convexity of ${G.c31.toFixed(3)} and the 2039 bond ${G.c39.toFixed(3)}; the portfolio holds ${(G.w31 * 100).toFixed(2)}% in the 2031 bond. What is the portfolio’s convexity (2 decimals)? The fees’ convexity is ${G.cL.toFixed(2)}.`,
          answer: Math.round(portConv * 100) / 100, check: () => G.w31 * G.c31 + (1 - G.w31) * G.c39, unit: '', places: 2, tol: 0.02,
          wrong: [{ value: Math.round((G.c31 + G.c39) / 2 * 100) / 100, say: 'That is a simple average. Weight each bond’s convexity by its share of the portfolio’s value.' }],
          solution: `${G.w31.toFixed(4)} × ${G.c31.toFixed(3)} + ${(1 - G.w31).toFixed(4)} × ${G.c39.toFixed(3)} = ${portConv.toFixed(2)}, above the fees’ ${CONV.toFixed(2)}. Value, duration and convexity conditions all hold, so a small parallel shift either way leaves a surplus: the tool shows ${sgn(SC.parallelUp.imm)} for a one-point rise and ${sgn(SC.parallelDown.imm)} for a fall.` },
        { id: 'f09-pj-11', type: 'num', kind: 'applied',
          prompt: 'Set the tool to the case’s steepener: the 1-year spot rate falls 25 basis points and the 10-year rises 50, in a straight line between. What is the immunised portfolio’s surplus ($, to the nearest dollar; negative for a shortfall)?',
          answer: Math.round(SC.steepener.imm), check: () => I31.units * FI.priceFromSpots(B.t31.flows, FI.shiftCurve(SPOTS, (t) => -0.0025 + 0.0075 * (t - 1) / 9)) + I39.units * FI.priceFromSpots(B.t39.flows, FI.shiftCurve(SPOTS, (t) => -0.0025 + 0.0075 * (t - 1) / 9)) - LF.reduce((s, f) => s + f.cf / (1 + SPOTS[f.t - 1] - 0.0025 + 0.0075 * (f.t - 1) / 9) ** f.t, 0), unit: '$', places: 0, tol: 2,
          wrong: [{ value: Math.round(SC.steepener.cfm), say: 'That is the matched portfolio. Read the immunised portfolio’s surplus, the tool’s headline.' }, { value: Math.round(SC.parallelUp.imm), say: 'That is a parallel rise of one point. Set the 1-year change to −25 and the 10-year to +50.' }],
          solution: `The 2039 bond’s price falls ${Math.abs(FI.priceFromSpots(B.t39.flows, SCENARIOS.steepener.spots) - B.t39.price).toFixed(2)} per 100 as its rates rise most, while the fees, due in years 3 to 6, sit near the pivot of the twist, where rates barely move: their value changes by only ${sgn(feesSteep)}. Surplus: ${sgn(SC.steepener.imm)}. In the flattener the same portfolio gains ${sgn(SC.flattener.imm)}: immunisation protects against parallel shifts, not twists.` },
        { id: 'f09-pj-12', type: 'classify', kind: 'applied',
          prompt: 'Which portfolio does each statement describe?',
          items: ['Costs less today at the quoted prices', 'Pays every fee from coupons and redemptions, with no bond sold early', `Ends ${usd(Math.abs(SC.steepener.imm))} short if the curve steepens as in the case’s scenario`, 'Must be rebalanced as the durations drift apart over time', 'Its surplus barely moves in any of the case’s four scenarios, twists included'],
          categories: ['Cash-flow-matched portfolio', 'Immunised portfolio'],
          answer: [1, 0, 1, 1, 0],
          feedback: { 0: `At the quotes, immunisation costs ${usd(immCostAtQuotes, 2)} against ${usd(CFM_COST, 2)}.`, 4: `On today’s curve the matched portfolio’s bonds are worth ${usd(BASE.cfm)} more than the fees; in the four scenarios the gap is ${Object.values(SC).map((s) => usd(s.cfm)).join(', ')}. The immunised portfolio’s ranges from ${sgn(SC.steepener.imm)} to ${sgn(SC.flattener.imm)}.` },
          solution: `The immunised portfolio is ${usd(CFM_COST - immCostAtQuotes, 2)} cheaper but has to sell 2039 bonds to pay fees, and loses when the long end rises relative to the short end. The matched portfolio’s bonds pay the fees whatever happens to prices; its surplus is mostly the ${usd(CFM_EXTRA)} extra it cost, and it moves little in the scenarios because its cash flows fall on the fees’ dates. Even if it moved, it would measure value, not risk to the fees.` },
      ],
    },
    {
      id: 'credit', title: 'Consider corporate bonds',
      html: `Brightcup’s new 6.25% notes (BBB−, senior unsecured, semi-annual coupons, maturing in 2039, callable from 2034) are offered at ${NOTES.issuePrice.toFixed(3)} to yield ${(NOTES.reofferYield * 100).toFixed(2)}%. Kestrel Retail’s 8.5% bonds (B, maturing 2 January 2034, annual coupons) trade at ${KQ.toFixed(2)}. The tool sets expected default loss, from the case’s default table, against spread income. The table gives whole letter grades only, so a BBB− issuer is read from the BBB column: it sits at the bottom of that grade, so the column’s figures probably understate its risk.`,
      tool: { kind: 'widget', widget: TOOLS.credit },
      items: [
        { id: 'f09-pj-13', type: 'num', kind: 'numerical',
          prompt: `The notes’ ${(NOTES.reofferYield * 100).toFixed(2)}% is a bond-equivalent yield (twice the half-year rate). The Government 4.75% 2039 at ${B.t39.price.toFixed(2)} pays annually. On an effective annual basis, how much more do the notes yield (percentage points, 2 decimals)?`,
          answer: Math.round(pickup * 1e4) / 100, check: () => ((1 + 0.0635 / 2) ** 2 - 1 - FI.yieldOfFlows(B.t39.flows, 99.37, 1)) * 100, unit: 'percentage points', places: 2, tol: 0.01,
          wrong: [{ value: Math.round((NOTES.reofferYield - t39Yield) * 1e4) / 100, say: 'That compares a semi-annual yield with an annual one. Convert the notes’ yield first: (1 + 0.0635 ÷ 2)² − 1.' }],
          solution: `Notes: (1 + 0.0635 ÷ 2)² − 1 = ${(notesEAY * 100).toFixed(4)}%. 2039 government bond at ${B.t39.price.toFixed(2)}: yield ${(t39Yield * 100).toFixed(4)}%. Pickup = ${(pickup * 100).toFixed(2)} points.` },
        { id: 'f09-pj-14', type: 'num', kind: 'numerical',
          prompt: `Suppose the trust bought $${n(NOTES_FACE)} face of the notes and held them six years, to the last fee. Using the case’s BBB column (cumulative default probability ${(DEFAULT_TABLE.BBB[5] * 100).toFixed(2)}% at six years) and the case’s 40% recovery on senior unsecured bonds, what is the expected default loss ($)?`,
          answer: Math.round(notesEL), check: () => 50000 * 0.0226 * 0.6, unit: '$', places: 0, tol: 1,
          wrong: [{ value: Math.round(NOTES_FACE * DEFAULT_TABLE.BBB[9] * LGD_UNSEC), say: 'That uses the ten-year probability. The trust holds the notes for six years.' }, { value: Math.round(NOTES_FACE * DEFAULT_TABLE.BBB[5] * RECOVERY.seniorUnsecured.rate), say: 'That multiplies by the recovery rate. The loss is the part not recovered: 60%.' }],
          solution: `EL = 50,000 × ${DEFAULT_TABLE.BBB[5]} × (1 − 0.40) = ${usd(notesEL)} over six years, about ${usd(notesEL / 6)} a year, against about ${usd(NOTES_FACE * pickup)} a year of extra yield. Brightcup is BBB−, the bottom of the grade, so its true expected loss is likely higher than the BBB average; set the tool to BB (${usd(NOTES_FACE * DEFAULT_TABLE.BB[5] * LGD_UNSEC)}) for a sense of the range.` },
        { id: 'f09-pj-15', type: 'num', kind: 'numerical',
          prompt: `Priced to the worst of maturity and each call date, the notes are worth ${P0.toFixed(3)} at a ${(NOTES.reofferYield * 100).toFixed(2)}% yield, ${Pdn.toFixed(3)} at ${((NOTES.reofferYield - 0.005) * 100).toFixed(2)}% and ${Pup.toFixed(3)} at ${((NOTES.reofferYield + 0.005) * 100).toFixed(2)}%. What effective duration do these three prices give (2 decimals)?`,
          answer: Math.round(effDur * 100) / 100, check: () => (Pdn - Pup) / (2 * P0 * 0.005), unit: '', places: 2, tol: 0.01,
          wrong: [{ value: Math.round((Pdn - Pup) / (P0 * 0.005) * 100) / 100, say: 'The two prices are 1 point of yield apart: divide by 2 × Δy.' }],
          solution: `(${Pdn.toFixed(3)} − ${Pup.toFixed(3)}) ÷ (2 × ${P0.toFixed(3)} × 0.005) = ${effDur.toFixed(2)}, against ${D.notes.straight.modified.toFixed(2)} for the same notes without the call. This is a price-to-worst approximation, not an option-adjusted figure, and it depends on the step: the ±25 basis-point prices give ${effDurAt(0.0025).toFixed(2)}, and at ±10 the call is never worth exercising, so the figure is the straight ${effDurAt(0.001).toFixed(2)}. An option-pricing model would give a somewhat shorter duration. On this approximation, if the trust swapped its 2039 government bonds for the same value of notes, the portfolio’s duration would fall from ${DUR.toFixed(2)} to about ${swapDur.toFixed(1)} (mixing a yield-based and a curve-based duration, so only roughly), and immunisation would be lost; the call would also cap the gain if rates fell.` },
        { id: 'f09-pj-16', type: 'multi', kind: 'conceptual',
          prompt: 'The notes’ extra yield is far more than their expected default loss. Why is the difference not free money for the trust? Select all that apply.',
          options: ['Defaults cluster in recessions, when losses are hardest to bear', 'The notes mature in 2039, so the trust must sell them in 2032–35 at whatever price the market sets', 'A downgrade would widen their spread and cut their price even without a default', 'Brightcup can call the notes from 2034, when that suits Brightcup', 'The expected loss figure already allows for every risk the spread pays for', 'A BBB− issuer cannot default within six years'],
          answer: [0, 1, 2, 3],
          feedback: { 4: 'Expected loss is only the average default loss, and here it comes from the BBB average for a BBB− issuer. The rest of the spread pays for bearing the risk: losses in bad times, downgrades, illiquidity and the call.', 5: `The case’s table gives even the average BBB issuer a ${(DEFAULT_TABLE.BBB[5] * 100).toFixed(2)}% chance of default within six years, and a BBB− issuer is riskier than the average.` },
          solution: 'Most of a corporate spread is not expected loss, the credit-spread puzzle the module described. The rest pays for losses that arrive in bad times, for downgrade and liquidity risk and, here, for the call and the mismatch between a 2039 maturity and 2032–35 fees. The trust exists to pay four known fees, so these are risks it is poorly placed to take.' },
        { id: 'f09-pj-17', type: 'steps', kind: 'applied',
          prompt: `Kestrel’s 8.5% bonds mature in 2034 and yield more than the Government 4.25% 2034, so the engine’s rule picks them for the 2034 fee if they are offered. The strip still pays the 2035 fee, so nothing else pays in 2034, and Kestrel’s coupons also pay part of the 2032 and 2033 fees. With them the match costs ${usd(CFM_K.cost, 2)} instead of ${usd(CFM_COST, 2)}.`,
          steps: [
            { id: 'f09-pj-17a', type: 'num', kind: 'numerical', prompt: 'How much face value of Kestrel’s bonds is needed to pay the 2034 fee ($, to the cent)?',
              answer: Math.round(kFace * 100) / 100, check: () => 40000 / 1.085, unit: '$', places: 2, tol: 0.5,
              wrong: [{ value: 40000, say: 'In 2034 each 100 of face pays its redemption and a last coupon of 8.50: divide the fee by 1.085.' }, { value: Math.round(40000 / 1.0425 * 100) / 100, say: 'That is the face of the 4.25% government bond. Kestrel’s final payment is 108.50 per 100 of face.' }] },
            { id: 'f09-pj-17b', type: 'num', kind: 'numerical', prompt: `Kestrel is rated B. The case’s table gives a B issuer a ${(DEFAULT_TABLE.B[4] * 100).toFixed(2)}% chance of default within five years; use 40% recovery. What is the expected default loss on that holding ($)?`,
              answer: Math.round(kEL), check: () => 40000 / 1.085 * 0.1964 * 0.6, unit: '$', places: 0, tol: 2,
              wrong: [{ value: Math.round(kFace * DEFAULT_TABLE.B[4]), say: 'That assumes nothing is recovered. Multiply by the loss given default, 60%.' }] },
          ],
          solution: `Face = 40,000 ÷ 1.085 = ${usd(kFace, 2)}. EL = ${usd(kFace, 2)} × ${DEFAULT_TABLE.B[4]} × 0.60 = ${usd(kEL, 2)}. The match is ${usd(kSaving, 2)} cheaper, so on average Kestrel pays. But about one time in five Kestrel defaults within the five years; a default just before 2034, even with a 40% recovery, would leave that fee about ${usd(kShort)} short, and an earlier one would also cut off the coupons meant for 2032 and 2033. Kestrel’s bonds would fall in price long before any default. A trust built to pay known fees should not take that bet with the money for the fees; if Hollis wants more yield, it belongs with the surplus.` },
      ],
    },
    {
      id: 'memo', title: 'Write to Hollis',
      html: 'Write the memo the trustees will send Hollis. Lead with the recommendation, give the numbers that support it, and say what the trust is still exposed to.',
      items: [
        { id: 'f09-pj-18', type: 'short', kind: 'applied',
          prompt: 'Write a memo to Hollis recommending how the Avery Trust should invest its $150,000 (200–300 words).',
          rubric: [
            'Leads with a clear recommendation: which bonds, how much, and what is left over.',
            'Values the fees on the spot curve and states the surplus.',
            'Compares cash-flow matching and immunisation on cost and on risk, using the steepener as evidence.',
            'Explains why the corporate bonds’ extra yield is not free: expected loss is small (and, read from the BBB column, understated for a BBB− issuer), but defaults, downgrades, the call and the 2039 maturity are risks the fees cannot bear.',
            'Says what risk remains (none on the fees if matched with government bonds; reinvestment or market risk on any surplus) and how the trust will be reviewed.',
          ],
          model: `<b>Recommendation.</b> Buy a cash-flow-matched portfolio of government bonds for ${usd(CFM_COST, 2)}: ${CFM.holdings.map((h) => `${usd(h.units * 100)} face of the ${h.bond.name.replace('Government ', '')}`).join(', ')}. Their coupons and redemptions pay each $40,000 fee on its date, with no bond sold early and no forecast of rates needed; the strip pays the last fee, so fewer coupons wait idle. <b>The numbers.</b> On the 2 January 2029 curve the fees are worth ${usd(PV, 2)}, leaving ${usd(SURPLUS, 2)} of the $150,000 to spare. Matching costs ${usd(CFM_EXTRA, 2)} more than that, because the 2030 and 2031 coupons sit as cash until the first fee. A two-bond immunised portfolio (2031 and 2039 bonds) would cost ${usd(immCostAtQuotes, 2)}, but it must sell bonds to pay the fees and be rebalanced, and in the case’s steepener it ends ${usd(Math.abs(SC.steepener.imm))} short. Saving about ${usd(Math.round((CFM_COST - immCostAtQuotes) / 100) * 100)} is not worth that. <b>Corporate bonds.</b> Brightcup’s notes yield about ${(pickup * 100).toFixed(2)} points more than the 2039 government bond, and their expected default loss on $${n(NOTES_FACE)} over six years is only ${usd(notesEL)} on the BBB average, more for a BBB− issuer. But defaults come in recessions, a downgrade would cut their price, the call caps any gain, and they mature in 2039, so the trust would have to sell them to pay fees. Kestrel’s bonds would cut the cost of the match by ${usd(kSaving)}, with an expected loss of ${usd(kEL)} and a one-in-five chance of default. Neither belongs in the money for the fees. <b>The surplus.</b> The ${usd(TRUST.funds - CFM_COST, 2)} left can be invested for growth, including some corporate bonds if you wish, without putting a fee at risk. <b>Review.</b> The matched bonds are held to maturity; we will report each year on the payments made and on the surplus.` },
      ],
    },
  ],
  rubric: [
    'The fees are valued with spot rates for their own dates, and the surplus is stated with what it assumes.',
    'The matched portfolio is built from the last fee backwards, and its extra cost is explained.',
    'The immunised portfolio meets Redington’s conditions, and both portfolios are tested under shifts and twists.',
    'The corporate analysis sets expected loss against spread and explains what the rest of the spread pays for.',
    'The memo recommends a portfolio that fits the trust’s purpose, with the numbers behind it and the risks that remain.',
  ],
  verify() {
    return [
      ['fees: present value', PV, 131597.78, 0.005],
      ['fees: surplus over $150,000', SURPLUS, 18402.22, 0.005],
      ['fees: Macaulay duration', MAC, 4.4400, 0.00005],
      ['fees: curve duration', DUR, 4.2502, 0.00005],
      ['fees: convexity', CONV, 23.2655, 0.00005],
      ['fees: single yield', liabYield, 0.044661, 5e-7],
      ['fees: PV after a one-point fall', pvDown, 137347.52, 0.005],
      ['fees: change in the steepener', feesSteep, -333.35, 0.005],
      ['match: cost', CFM_COST, 132112.55, 0.005],
      ['match: cost less PV', CFM_EXTRA, 514.77, 0.005],
      ['match: strip cost', HS.cost, 30544.00, 0.005],
      ['match: 2034 bond face', H34.units * 100, 38369.30, 0.005],
      ['match: 2033 bond face', H33.units * 100, 36717.04, 0.005],
      ['match: idle coupons a year', idle, 4299.29, 0.005],
      ['match: extra cost with 4% on cash', extraAt4, 53.50, 0.005],
      ['match without the strip: cost', CFM_C.cost, 132297.92, 0.005],
      ['immunise: 2031 bond value', I31.value, 78795.38, 0.005],
      ['immunise: 2039 bond value', I39.value, 52802.40, 0.005],
      ['immunise: 2031 bond weight', I31.weight, 0.59876, 5e-6],
      ['immunise: portfolio convexity', portConv, 33.66, 0.005],
      ['immunise: cost at quotes', immCostAtQuotes, 131599.22, 0.005],
      ['immunised surplus: parallel +1', SC.parallelUp.imm, 64.31, 0.005],
      ['immunised surplus: parallel −1', SC.parallelDown.imm, 72.81, 0.005],
      ['immunised surplus: steepener', SC.steepener.imm, -1159.21, 0.005],
      ['immunised surplus: flattener', SC.flattener.imm, 1211.95, 0.005],
      ['matched surplus: today', BASE.cfm, 513.92, 0.005],
      ['matched surplus: parallel +1', SC.parallelUp.cfm, 613.57, 0.005],
      ['matched surplus: parallel −1', SC.parallelDown.cfm, 408.85, 0.005],
      ['matched surplus: steepener', SC.steepener.cfm, 518.38, 0.005],
      ['matched surplus: flattener', SC.flattener.cfm, 534.87, 0.005],
      ['notes: effective annual yield', notesEAY, 0.0645081, 5e-7],
      ['2039 government bond: yield at 99.37', t39Yield, 0.0483091, 5e-7],
      ['notes: pickup over the 2039 bond', pickup, 0.0161990, 5e-7],
      ['notes: effective duration from three prices', effDur, 6.87, 0.005],
      ['notes: expected loss on $50,000 over six years', notesEL, 678, 1e-6],
      ['notes: effective duration from ±25bp', effDurAt(0.0025), 6.99, 0.005],
      ['notes: effective duration from ±10bp', effDurAt(0.001), 7.34, 0.005],
      ['Kestrel: face in the match', kFace, 36866.36, 0.005],
      ['Kestrel: expected loss', kEL, 4344.33, 0.005],
      ['Kestrel: saving on the match', kSaving, 7071.74, 0.005],
    ];
  },
};
