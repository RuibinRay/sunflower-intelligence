// yield-measures.ex.js — F09 · Yield measures: widgets, practice and the knowledge check (answer keys live here).
// Figures from case.js (BRIGHTCUP_OLD, NOTES, DERIVED) and core/fixedincome.js; every num item's `check` recomputes.
import { BRIGHTCUP_OLD as O, NOTES as N, DERIVED as D } from './case.js?v=50';
import { yieldToWorst, horizonReturn, accrued, priceAtYield, flowsTo, yieldOfFlows } from '../../../core/fixedincome.js?v=50';

const r2 = (x) => Math.round(x * 100) / 100;
const spec = { couponRate: N.couponRate, freq: 2, years: N.years };

export const widgets = {
  'ym-ytw': {
    type: 'formula', title: 'Yield to worst for Brightcup’s notes',
    intro: 'Brightcup’s 6.25% semi-annual notes due 2039 (fictional), on a coupon date with ten years left. They are callable on 2 January 2034 at 103.125, 2035 at 102.083, 2036 at 101.042 and 2037 at 100.',
    inputs: [{ id: 'price', label: 'Clean price per 100', min: 92, max: 112, step: 0.001, value: N.issuePrice, fmt: 'num' }],
    compute: (v) => {
      const w = yieldToWorst({ ...spec, price: v.price }, N.calls);
      const labels = [...N.calls.map((c) => `Call ${c.date.slice(0, 4)}`), 'Maturity 2039'];
      const ys = [...w.calls.map((c) => c.ytc * 100), w.ytm * 100];
      return {
        headline: { label: 'Yield to worst', value: `${(w.ytw * 100).toFixed(2)}%` },
        rows: [['Yield to maturity', `${(w.ytm * 100).toFixed(2)}%`], ...w.calls.map((c, i) => [`Yield to the ${N.calls[i].date.slice(0, 4)} call at ${c.price.toFixed(3)}`, `${(c.ytc * 100).toFixed(2)}%`]), ['Worst date', w.worst === 'maturity' ? 'maturity (2039)' : `the ${2029 + w.worst} call`]],
        note: w.worst === 'maturity' ? 'Below the call prices every call would hand the holder a gain sooner, so the worst case is holding to maturity.' : 'Above the call prices a call takes away the premium early, so the worst case is a call; quote this yield, not the yield to maturity.',
        chart: { kind: 'bar', x: { label: 'Redemption date', values: labels }, series: [{ name: 'Yield (%)', values: ys.map(r2) }], y: { label: 'Yield (%)', format: 'num' } },
      };
    },
  },
  'ym-horizon': {
    type: 'formula', title: 'What will the notes actually return?',
    intro: 'Buy Brightcup’s notes at the issue price of 99.268 (yield 6.35%; fictional). Choose a holding period, the rate coupons are reinvested at and the yield when you sell. Held to 2039, the notes repay 100 and the sale yield doesn’t matter.',
    inputs: [
      { id: 'h', label: 'Years held', min: 1, max: 10, step: 1, value: 5, fmt: 'int' },
      { id: 'r', label: 'Reinvestment rate', min: 0, max: 10, step: 0.05, value: 6.35, fmt: 'pct' },
      { id: 'x', label: 'Yield when sold', min: 3, max: 10, step: 0.05, value: 6.35, fmt: 'pct' },
    ],
    compute: (v) => {
      const hr = (h, r, x) => horizonReturn({ ...spec, price: N.issuePrice, horizon: h, reinvest: r / 100, exitYield: x / 100 });
      const res = hr(v.h, v.r, v.x), rs = Array.from({ length: 11 }, (_, i) => i);
      return {
        headline: { label: 'Realised yield (bond-equivalent)', value: `${(res.realised * 100).toFixed(2)}%` },
        rows: [['Coupons received', res.coupons.toFixed(2)], ['Interest on interest', res.interestOnInterest.toFixed(2)], [v.h === 10 ? 'Redemption at maturity' : 'Sale price', res.saleValue.toFixed(2)], ['Total at the horizon', res.fv.toFixed(2)], ['Effective annual', `${(res.annual * 100).toFixed(2)}%`]],
        note: 'With reinvestment and the sale both at 6.35%, the realised yield equals the 6.35% yield at purchase whatever the horizon. Change either and it moves away.',
        chart: { kind: 'line', x: { label: 'Reinvestment rate (%)', values: rs },
          series: [{ name: `Held ${v.h} yrs, sold at ${v.x.toFixed(2)}%`, values: rs.map((r) => r2(hr(v.h, r, v.x).realised * 100)) }, { name: 'Held to maturity', values: rs.map((r) => r2(hr(10, r, v.x).realised * 100)) }],
          y: { label: 'Realised yield (%)', format: 'num' } },
      };
    },
  },
};

// a fictional corporate bond for the guided accrued-interest item
const G1 = { couponRate: 0.06, freq: 2, lastCoupon: '2029-03-15', nextCoupon: '2029-09-15', settle: '2029-06-30' };
const g1Act = accrued({ ...G1, basis: 'act/act' }), g1360 = accrued({ ...G1, basis: '30/360' });

export const guided = [
  {
    id: 'f09-ym-g1', type: 'steps', kind: 'numerical',
    prompt: 'A fictional 6% semi-annual corporate bond pays coupons on 15 March and 15 September. You buy it for settlement on 30 June 2029 at a clean price of 98.40.',
    steps: [
      { id: 'f09-ym-g1a', type: 'num', kind: 'numerical', prompt: 'Using 30/360, how many days of interest have accrued?', answer: 105, check: () => g1360.days, unit: 'days', places: 0, tol: 0.5,
        wrong: [{ value: 107, say: 'That is the actual number of days. Under 30/360 every month counts as 30 days: 3 months × 30 + (30 − 15).' }],
        hints: ['Count whole months from 15 March to 15 June, then the days to 30 June.', '3 × 30 + 15.'] },
      { id: 'f09-ym-g1b', type: 'num', kind: 'numerical', prompt: 'What is the accrued interest per 100 (30/360)?', answer: 1.75, check: () => g1360.accrued, unit: '', places: 4, tol: 0.0005,
        wrong: [{ value: 3.5, say: 'That uses the whole year’s coupon. A half-year coupon is 3.00; accrued = 3.00 × 105 ÷ 180.' }, { value: 1.7446, say: 'That counts actual days (107 of 184). The bond uses 30/360: 105 of 180.' }],
        hints: ['The half-year coupon is 3.00 and a 30/360 half-year has 180 days.', '3.00 × 105 ÷ 180.'] },
      { id: 'f09-ym-g1c', type: 'num', kind: 'numerical', prompt: 'What dirty price do you pay per 100?', answer: 100.15, check: () => 98.4 + g1360.accrued, unit: '', places: 2, tol: 0.005,
        wrong: [{ value: 96.65, say: 'Accrued interest is added to the clean price, not taken from it.' }],
        hints: ['Dirty = clean + accrued.'] },
    ],
    solution: `30/360 days: 3 × 30 + 15 = 105. Accrued: 3.00 × 105 ÷ 180 = 1.7500. Dirty price: 98.40 + 1.75 = 100.15. (Actual/actual would give 3.00 × ${g1Act.days} ÷ ${g1Act.period} = ${g1Act.accrued.toFixed(4)}.)`,
  },
  {
    id: 'f09-ym-g2', type: 'steps', kind: 'numerical',
    prompt: 'A fictional 5% annual bond with eight years left trades at 104.00. It is callable in three years at 101.',
    steps: [
      { id: 'f09-ym-g2a', type: 'num', kind: 'numerical', prompt: 'What is its current yield (%)?', answer: 4.81, check: () => 5 / 104 * 100, unit: '%', places: 2, tol: 0.005,
        wrong: [{ value: 5, say: 'That is the coupon rate. Divide the coupon by the price: 5 ÷ 104.' }],
        hints: ['Current yield = annual coupon ÷ price.'] },
      { id: 'f09-ym-g2b', type: 'num', kind: 'numerical', prompt: 'Its yield to maturity is 4.40%. Its yield to call is the rate that makes 5, 5 and 106 in years 1–3 worth 104. What is it (%)?', answer: 3.88, check: () => yieldOfFlows([{ t: 1, cf: 5 }, { t: 2, cf: 5 }, { t: 3, cf: 106 }], 104, 1) * 100, unit: '%', places: 2, tol: 0.01,
        wrong: [{ value: 4.4, say: 'That is the yield to maturity. Redeem at 101 in year 3 instead.' }],
        hints: ['Try 4%: 5/1.04 + 5/1.04² + 106/1.04³ = 103.66, a little low, so the yield is a little below 4%.', 'Use the RATE function, or the widget’s method: 3.88% gives 104.00.'] },
      { id: 'f09-ym-g2c', type: 'mc', kind: 'conceptual', prompt: 'Which yield should a dealer quote to a buyer?', options: ['The current yield, 4.81%', 'The yield to call, 3.88%', 'The yield to maturity, 4.40%'], answer: 1,
        feedback: { 0: 'Current yield ignores the loss of the 3-point premium as the bond is redeemed.', 2: 'At a premium the issuer is likely to call; the lower yield to call is the worst case.' },
        hints: ['Which is the lowest of the yields to maturity and to call?'] },
    ],
    solution: 'Current yield 5 ÷ 104 = 4.81%. Yield to call 3.88% (5, 5, 106 discounted to 104). It is below the 4.40% yield to maturity, so it is the yield to worst: quote 3.88%.',
  },
  {
    id: 'f09-ym-g3', type: 'num', kind: 'numerical',
    prompt: 'A fictional semi-annual bond is quoted at a bond-equivalent yield of 7.20%. What is its effective annual yield (%)?',
    answer: 7.33, check: () => ((1 + 0.072 / 2) ** 2 - 1) * 100, unit: '%', places: 2, tol: 0.005,
    wrong: [{ value: 7.2, say: 'That is the quoted bond-equivalent yield; compound the 3.6% half-year rate twice.' }, { value: 14.92, say: 'That compounds the full 7.2% twice. The half-year rate is 3.6%.' }],
    hints: ['The half-year rate is 7.20 ÷ 2 = 3.60%.', '(1.036)² − 1.'],
    solution: '(1 + 0.036)² − 1 = 7.33%.',
  },
  {
    id: 'f09-ym-g4', type: 'steps', kind: 'applied',
    prompt: 'You buy a fictional 8% annual bond with three years left at par (100). You reinvest the coupons at 4% and hold to maturity.',
    steps: [
      { id: 'f09-ym-g4a', type: 'num', kind: 'numerical', prompt: 'What are the coupons worth at maturity, with interest (per 100)?', answer: 24.97, check: () => 8 * 1.04 ** 2 + 8 * 1.04 + 8, unit: '', places: 2, tol: 0.005,
        wrong: [{ value: 24, say: 'That leaves out interest on interest: the first coupon earns two years at 4%, the second one year.' }],
        hints: ['8 × 1.04² + 8 × 1.04 + 8.'] },
      { id: 'f09-ym-g4b', type: 'num', kind: 'numerical', prompt: 'What is the realised annual yield (%)?', answer: 7.71, check: () => (((8 * 1.04 ** 2 + 8 * 1.04 + 8 + 100) / 100) ** (1 / 3) - 1) * 100, unit: '%', places: 2, tol: 0.01,
        wrong: [{ value: 8, say: 'That is the yield to maturity, which assumes reinvestment at 8%. At 4% you earn less.' }],
        hints: ['Total at maturity = 24.97 + 100.', '(124.97 ÷ 100)^(1/3) − 1.'] },
    ],
    solution: 'Coupons with interest: 8.6528 + 8.32 + 8 = 24.97. Total 124.97. Realised yield (1.2497)^(1/3) − 1 = 7.71%, below the 8% yield to maturity because coupons earned only 4%.',
  },
];

const OD = D.old;
const W103 = yieldToWorst({ ...spec, price: 103.5 }, N.calls), W108 = yieldToWorst({ ...spec, price: 108 }, N.calls);
const pc2 = (x) => (x * 100).toFixed(2);
const H3 = horizonReturn({ ...spec, price: N.issuePrice, horizon: 10, reinvest: 0.03 });
const H65 = horizonReturn({ ...spec, price: N.issuePrice, horizon: 5, reinvest: 0.05, exitYield: 0.065 });
export const independent = [
  {
    id: 'f09-ym-i1', type: 'num', kind: 'numerical',
    prompt: `Brightcup’s old 5% annual bond (fictional) last paid on 15 February 2028. For settlement on 2 January 2029, how much accrued interest per 100 would a buyer pay if the bond counted days 30/360 (4 decimals)?`,
    answer: 4.4028, check: () => accrued({ ...O, basis: '30/360' }).accrued, unit: '', places: 4, tol: 0.00005,
    wrong: [{ value: 4.3989, say: 'That is the actual/actual figure (322 of 366 days). Under 30/360 it is 317 of 360.' }, { value: 4.4167, say: 'That counts 318 days. 30/360 from 15 February 2028 to 2 January 2029 is 360 × 1 + 30 × (1 − 2) + (2 − 15) = 317.' }],
    solution: '30/360 days: 360 × (2029 − 2028) + 30 × (1 − 2) + (2 − 15) = 360 − 30 − 13 = 317. Accrued = 5 × 317 ÷ 360 = 4.4028.',
  },
  {
    id: 'f09-ym-i2', type: 'num', kind: 'numerical',
    prompt: `A dealer quotes Brightcup’s old 5% bond at a clean price of 97.00 for settlement on 2 January 2029; accrued interest is ${OD.accrued.toFixed(4)} (actual/actual). How much does a buyer pay for $250,000 of face value ($)?`,
    answer: 253497.27, check: () => (97 + OD.accrued) / 100 * 250000, unit: '$', places: 2, tol: 0.02,
    wrong: [{ value: 242500, say: 'That is the clean price only. The buyer also pays the accrued interest.' }, { value: 231502.73, say: 'Accrued interest is added to the clean price, not subtracted.' }],
    solution: `(97.00 + ${OD.accrued.toFixed(4)}) ÷ 100 × 250,000 = $253,497.27.`,
  },
  {
    id: 'f09-ym-i3', type: 'num', kind: 'numerical',
    prompt: 'Brightcup’s notes trade at 103.50 on a coupon date with ten years left (fictional). What is their yield to the first call, in 2034 at 103.125 (%, bond-equivalent)?',
    answer: 5.98, check: () => yieldOfFlows(flowsTo({ couponRate: 0.0625, freq: 2, years: 5, redemption: 103.125 }), 103.5, 2) * 100, unit: '%', places: 2, tol: 0.01,
    wrong: [{ value: 5.78, say: 'That is the yield to maturity. Redeem at 103.125 after ten half-years instead.' }],
    solution: `Solve 103.50 = Σ 3.125 ÷ (1 + y/2)^k for k = 1…10 + 103.125 ÷ (1 + y/2)^10: y = ${pc2(W103.calls[0].ytc)}%.`,
  },
  {
    id: 'f09-ym-i4', type: 'mc', kind: 'applied',
    prompt: `At 103.50 the notes’ yields are: maturity ${pc2(W103.ytm)}%, 2034 call ${pc2(W103.calls[0].ytc)}%, 2035 call ${pc2(W103.calls[1].ytc)}%, 2036 call ${pc2(W103.calls[2].ytc)}%, 2037 call ${pc2(W103.calls[3].ytc)}%. What is the yield to worst?`,
    options: [`${pc2(W103.ytw)}%, to the 2037 call`, `${pc2(W103.ytm)}%, to maturity`, `${pc2(W103.calls[0].ytc)}%, to the 2034 call`, `${pc2((W103.ytm + W103.calls.reduce((a, c) => a + c.ytc, 0)) / 5)}%, the average of all five`],
    answer: 0,
    feedback: { 1: 'Yield to worst is the lowest of all of them; the 2036 and 2037 calls both give less.', 2: 'That is the highest yield, the best case for the holder.', 3: 'Yield to worst is a minimum, not an average.' },
    solution: `The lowest is ${pc2(W103.ytw)}%, if Brightcup calls at par in 2037. Note that the 2036 call (${pc2(W103.calls[2].ytc)}%) is also below the yield to maturity.`,
  },
  {
    id: 'f09-ym-i5', type: 'num', kind: 'numerical',
    prompt: 'Westmere Water’s 5.25% bonds pay annually and yield 5.62% (fictional). What is that yield on a semi-annual bond-equivalent basis (%, 3 decimals)?',
    answer: 5.543, check: () => 2 * (Math.sqrt(1.0562) - 1) * 100, unit: '%', places: 3, tol: 0.0005,
    wrong: [{ value: 5.699, say: 'That converts the other way (treats 5.62% as semi-annual). An annual 5.62% is already effective; take the square root of 1.0562.' }],
    solution: '2 × (√1.0562 − 1) = 5.543%.',
  },
  {
    id: 'f09-ym-i6', type: 'num', kind: 'applied',
    prompt: 'You buy Brightcup’s notes at 99.268, reinvest coupons at 3% and hold them to maturity in 2039 (fictional). What is your realised yield (%, bond-equivalent)?',
    answer: 5.59, check: () => horizonReturn({ ...spec, price: N.issuePrice, horizon: 10, reinvest: 0.03 }).realised * 100, unit: '%', places: 2, tol: 0.01,
    wrong: [{ value: 6.35, say: 'That is the yield to maturity, which assumes reinvestment at 6.35%. At 3% you earn less.' }],
    solution: `Coupons with interest at 1.5% a half-year: 3.125 × Σ 1.015^k (k = 0…19) = ${(H3.fv - 100).toFixed(2)}; plus 100 = ${H3.fv.toFixed(2)}. Realised = 2 × ((${H3.fv.toFixed(2)} ÷ 99.268)^(1/20) − 1) = ${pc2(H3.realised)}%.`,
  },
];

export const check = [
  {
    id: 'f09-ym-k1', type: 'mc', kind: 'conceptual',
    prompt: 'Why do dealers quote bonds at clean prices rather than dirty prices?',
    options: ['A clean price moves only with yields and time, not with the coupon cycle', 'The clean price is the amount the buyer pays on settlement', 'Accrued interest is taxed separately, so it must be left out', 'Clean prices are always lower, which makes bonds look cheaper'],
    answer: 0,
    feedback: { 1: 'The buyer pays the dirty price; the clean price is the quote.', 2: 'Tax treatment varies; it is not why prices are quoted clean.', 3: 'Clean prices are lower between coupon dates, but the point is comparability across dates.' },
    solution: 'The dirty price rises through each period and drops on the coupon date; stripping out accrued interest leaves a price that can be compared day to day.',
  },
  {
    id: 'f09-ym-k2', type: 'num', kind: 'numerical',
    prompt: 'A fictional 4% semi-annual Treasury-style note (actual/actual) last paid on 15 May; the next coupon is on 15 November (184 days later). For settlement on 1 August, 78 days after the last coupon, what is the accrued interest per 100 (4 decimals)?',
    answer: 0.8478, check: () => 2 * 78 / 184, unit: '', places: 4, tol: 0.00005,
    wrong: [{ value: 1.6957, say: 'That uses the whole year’s coupon (4). The half-year coupon is 2.' }, { value: 0.8667, say: 'That uses 30/360 (78 of 180). This note counts actual days: 78 of 184.' }],
    solution: '2 × 78 ÷ 184 = 0.8478.',
  },
  {
    id: 'f09-ym-k3', type: 'mc', kind: 'applied',
    prompt: `Rates fall and Brightcup’s notes rise to 108. Hollis is quoted a yield to maturity of ${pc2(W108.ytm)}% and a yield to worst of ${pc2(W108.ytw)}%. What should he expect to earn if nothing defaults?`,
    options: [`About ${pc2(W108.ytw)}%, as Brightcup will probably call`, `About ${pc2(W108.ytm)}%, since that is the yield to maturity`, `About ${pc2(0.0625 / 1.08)}%, the current yield of 6.25 ÷ 108`, 'At least 6.25%, the coupon on the notes'],
    answer: 0,
    feedback: { 1: 'At 108, well above every call price, Brightcup would gain by calling; the yield to maturity assumes it won’t.', 2: 'Current yield ignores the premium he loses when the notes are redeemed.', 3: 'Bought above par, he earns less than the coupon rate.' },
    solution: `Well above the call prices, a call is likely; the yield to worst (${pc2(W108.ytw)}%, to the 2034 call) is the realistic figure, and even it assumes coupons are reinvested at that rate.`,
  },
  {
    id: 'f09-ym-k4', type: 'num', kind: 'numerical',
    prompt: 'A fictional annual-pay bond yields 6.00%. What semi-annual bond-equivalent yield gives the same effective annual return (%, 3 decimals)?',
    answer: 5.913, check: () => 2 * (Math.sqrt(1.06) - 1) * 100, unit: '%', places: 3, tol: 0.0005,
    wrong: [{ value: 6.09, say: 'That converts 6% semi-annual into effective annual. Go the other way: 2 × (√1.06 − 1).' }],
    solution: '2 × (√1.06 − 1) = 5.913%.',
  },
  {
    id: 'f09-ym-k5', type: 'multi', kind: 'conceptual',
    prompt: 'Which of these make a bond’s realised yield more sensitive to the rate at which coupons are reinvested? Select all that apply.',
    options: ['A higher coupon', 'A longer time to maturity', 'A call that is certain to be exercised next year', 'Being a zero-coupon bond'],
    answer: [0, 1],
    feedback: { 2: 'A near certain early call shortens the bond, leaving little time for reinvestment to matter (though the principal itself must be reinvested).', 3: 'A zero-coupon bond has no coupons to reinvest: held to maturity, it earns exactly its yield.' },
    solution: 'More and larger coupons, reinvested for longer, make interest on interest a larger share of the return.',
  },
  {
    id: 'f09-ym-k6', type: 'num', kind: 'applied',
    prompt: 'An insurer buys Brightcup’s notes at 99.268 and plans to sell after five years, reinvesting coupons at 5%. If the notes then yield 6.50% with five years left, what is its realised yield (%, bond-equivalent)?',
    answer: 6.08, check: () => horizonReturn({ ...spec, price: N.issuePrice, horizon: 5, reinvest: 0.05, exitYield: 0.065 }).realised * 100, unit: '%', places: 2, tol: 0.01,
    wrong: [{ value: 6.35, say: 'That is the yield at purchase. The sale at 6.50% and reinvestment at 5% both pull the return down.' }],
    solution: `Coupons with interest at 2.5% a half-year: ${(H65.coupons + H65.interestOnInterest).toFixed(2)}. Sale price at 6.50% with five years left: ${H65.saleValue.toFixed(2)}. Total ${H65.fv.toFixed(2)}; realised = 2 × ((${H65.fv.toFixed(2)} ÷ 99.268)^(1/10) − 1) = ${pc2(H65.realised)}%.`,
  },
];
