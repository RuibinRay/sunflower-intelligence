// floating-and-inflation-linked.ex.js — F09 · Floating-rate and inflation-linked bonds: widgets, practice and the knowledge
// check (answer keys here). Figures from case.js (FRN, LINKER, NOMINAL_MATCH, ANA_DEPOSIT, DERIVED); every num item's
// `check` recomputes its answer.
import { FRN, LINKER, NOMINAL_MATCH, ANA_DEPOSIT, DERIVED as D } from './case.js?v=48';
import * as FI from '../../../core/fixedincome.js?v=48';

const f = (x, d = 2) => x.toFixed(d).replace('-', '−');
const usd = (x) => `${x < 0 ? '−' : ''}$${Math.abs(Math.round(x)).toLocaleString('en-US')}`;
const R0 = D.linker.indexRatio, ry = LINKER.realYield, yN = NOMINAL_MATCH.couponRate, saved = D.ana.saved;

export const widgets = {
  'fi-frn': {
    type: 'formula', title: 'Brightcup’s FRN against a fixed-rate bond',
    intro: 'Three years of quarterly coupons left (fictional). The FRN pays the benchmark + 1.10%; the coupon for the coming quarter was set today at 4.95%. The fixed-rate bond pays 5.25% a year quarterly and is priced at the benchmark + the discount margin.',
    inputs: [
      { id: 'dm', label: 'Discount margin the market requires', min: 0.5, max: 3, step: 0.05, value: 1.4, fmt: 'pct' },
      { id: 'db', label: 'Change in the benchmark rate (basis points)', min: -200, max: 200, step: 25, value: 0, fmt: 'int' },
    ],
    compute: (v) => {
      const frn = (db) => FI.frnPrice({ ...FRN, discountMargin: v.dm / 100, benchmark: FRN.benchmark + db / 1e4, firstCoupon: FRN.benchmark + FRN.quotedMargin });
      const fixedFlows = FI.flowsTo({ couponRate: FRN.benchmark + FRN.discountMargin, freq: 4, years: 3 });
      const fixed = (db) => FI.priceAtYield(fixedFlows, FRN.benchmark + db / 1e4 + v.dm / 100, 4);
      const xs = Array.from({ length: 9 }, (_, i) => -200 + 50 * i);
      return {
        headline: { label: 'FRN price (per $100)', value: f(frn(v.db)) },
        rows: [['Fixed-rate bond price', f(fixed(v.db))], ['FRN coupons after this quarter (a year)', `${f((FRN.benchmark + v.db / 1e4 + FRN.quotedMargin) * 100)}%`], ['Discount margin − quoted margin', `${f(v.dm - FRN.quotedMargin * 100)} points`]],
        note: Math.abs(v.dm - FRN.quotedMargin * 100) < 1e-9 ? 'With the discount margin equal to the quoted margin the FRN is close to par whatever the benchmark does (exactly par when the benchmark has not moved).' : v.dm > FRN.quotedMargin * 100 ? 'The market asks more than the FRN pays, so it trades below par; the benchmark barely matters.' : 'The market asks less than the FRN pays, so it trades above par.',
        chart: { kind: 'line', x: { label: 'Change in the benchmark (basis points)', values: xs },
          series: [{ name: 'FRN', values: xs.map((x) => Math.round(frn(x) * 100) / 100) }, { name: 'Fixed-rate bond', values: xs.map((x) => Math.round(fixed(x) * 100) / 100) }],
          y: { label: 'Price per $100', format: 'num' } },
      };
    },
  },
  'fi-linker': {
    type: 'formula', title: 'Ana’s savings in three places',
    intro: `Ana has ${usd(saved)} to put away until January 2032 (fictional). The linker costs ${f(D.linker.nominal)} (index ratio ${f(R0, 3)}, real yield 1.65%); the nominal bond yields 4.27%; the savings account pays 3.6% a year compounded monthly. Coupons are reinvested at each bond’s own yield.`,
    inputs: [
      { id: 'pi', label: 'Inflation a year, 2029–2031', min: -4, max: 6, step: 0.1, value: 2.8, fmt: 'pct' },
    ],
    compute: (v) => {
      const out = (p) => {
        const ratios = FI.projectIndexRatios({ start: R0, inflation: p, years: 3 });
        const fl = FI.linkerFlows({ realCoupon: LINKER.realCoupon, ratios });
        const g = (1 + ry) * (1 + p);
        return { ratios, fl, link: saved / D.linker.nominal * fl.reduce((s, x) => s + x.cf * g ** (3 - x.t), 0), nom: saved * (1 + yN) ** 3, sav: saved * (1 + ANA_DEPOSIT.rate / 12) ** 36 };
      };
      const p = v.pi / 100, o = out(p), deflator = (1 + p) ** 3;
      const xs = Array.from({ length: 11 }, (_, i) => -4 + i);
      const floorBinds = o.ratios[2] < 1;
      return {
        headline: { label: 'Linker: value in January 2032', value: usd(o.link) },
        rows: [['Nominal bond', usd(o.nom)], ['Savings account', usd(o.sav)], ['Linker in today’s money', usd(o.link / deflator)], ['Nominal bond in today’s money', usd(o.nom / deflator)], ['Index ratio at maturity', f(o.ratios[2], 4)]],
        note: floorBinds ? 'Prices have fallen so far that the index ratio is below 1: the deflation floor repays face value, so the linker does a little better than its real yield alone.' : p > D.linker.breakeven.exact + 1e-9 ? `Inflation above breakeven (${f(D.linker.breakeven.exact * 100)}%): the linker beats the nominal bond.` : p < D.linker.breakeven.exact - 1e-9 ? `Inflation below breakeven (${f(D.linker.breakeven.exact * 100)}%): the nominal bond wins, but the linker still keeps its real value.` : 'At breakeven the two bonds are level.',
        chart: { kind: 'line', x: { label: 'Inflation a year (%)', values: xs },
          series: [{ name: 'Linker', values: xs.map((x) => Math.round(out(x / 100).link)) }, { name: 'Nominal bond', values: xs.map((x) => Math.round(out(x / 100).nom)) }, { name: 'Savings account', values: xs.map((x) => Math.round(out(x / 100).sav)) }],
          y: { label: 'Value in January 2032 ($)', format: 'money' } },
      };
    },
  },
};

export const guided = [
  {
    id: 'f09-fi-g1', type: 'num', kind: 'numerical',
    prompt: 'A floating-rate note pays the 3-month benchmark rate plus a quoted margin of 0.90%, quarterly. At today’s reset the benchmark is 4.10%. What coupon will it pay at the end of this quarter, per $100 of face ($)?',
    answer: 1.25, check: () => (4.10 + 0.90) / 4, unit: '$', places: 4, tol: 0.0001,
    wrong: [{ value: 5, say: 'That is the annual rate. A quarterly coupon is a quarter of it.' }, { value: 1.025, say: 'Add the quoted margin to the benchmark before dividing by four.' }],
    hints: ['Coupon rate = benchmark + quoted margin.', '(4.10% + 0.90%) ÷ 4 of $100.'],
    solution: '(4.10% + 0.90%) = 5.00% a year; ÷ 4 = 1.25% a quarter: $1.25 per $100.',
  },
  {
    id: 'f09-fi-g2', type: 'steps', kind: 'numerical',
    prompt: 'A 2-year FRN pays quarterly with a quoted margin of 1.00%. The benchmark is 4.00% (assume it stays there) and the market now requires a discount margin of 1.50%. Today is a reset date.',
    steps: [
      { id: 'f09-fi-g2a', type: 'num', kind: 'numerical', prompt: 'What is the discount rate per quarter (%)?', answer: 1.375, check: () => (4 + 1.5) / 4, unit: '%', places: 3, tol: 0.0005, hints: ['(Benchmark + discount margin) ÷ 4.'] },
      { id: 'f09-fi-g2b', type: 'num', kind: 'numerical', prompt: 'What is the price per $100 (2 decimals)?', answer: 99.06, check: () => 100 - 0.125 * (1 - 1.01375 ** -8) / 0.01375, unit: '$', places: 2, tol: 0.01, hints: ['Price = 100 − (DM − QM) ÷ 4 × 100 × annuity factor.', 'Shortfall 0.125 a quarter for 8 quarters, discounted at 1.375%.'], wrong: [{ value: 99, say: 'That subtracts the shortfall without discounting it. Multiply 0.125 by the annuity factor for 8 quarters at 1.375%.' }] },
    ],
    solution: 'Discount rate 5.50% ÷ 4 = 1.375% a quarter. The note pays 0.50 points a year (0.125 a quarter per $100) less than the market asks. Annuity factor for 8 quarters: (1 − 1.01375⁻⁸) ÷ 0.01375 = 7.53. Price = 100 − 0.125 × 7.53 = 99.06.',
  },
  {
    id: 'f09-fi-g3', type: 'steps', kind: 'numerical',
    prompt: 'An inflation-linked bond was issued when the reference index was 250.0. Today the index is 270.0 and the bond’s real price is 97.50.',
    steps: [
      { id: 'f09-fi-g3a', type: 'num', kind: 'numerical', prompt: 'What is the index ratio (3 decimals)?', answer: 1.08, check: () => 270 / 250, unit: '', places: 3, tol: 0.0005, hints: ['Today’s index ÷ the index at issue.'], wrong: [{ value: 0.926, say: 'Upside down: today’s index goes on top.' }] },
      { id: 'f09-fi-g3b', type: 'num', kind: 'numerical', prompt: 'What does a buyer pay per $100 of face (2 decimals)?', answer: 105.3, check: () => 97.5 * 270 / 250, unit: '$', places: 2, tol: 0.005, hints: ['Invoice price = real price × index ratio.'] },
    ],
    solution: 'Index ratio 270.0 ÷ 250.0 = 1.080. Invoice price 97.50 × 1.080 = $105.30.',
  },
  {
    id: 'f09-fi-g4', type: 'mc', kind: 'conceptual',
    prompt: 'A 5-year nominal government bond yields 4.6% and a 5-year inflation-linked bond yields 1.9% real. An investor expects inflation of 3.0% a year. What follows?',
    options: ['The investor should prefer the nominal bond, because its yield is higher', 'The two bonds are equally attractive, because breakeven always equals expected inflation', 'If the investor is right, the linker should return more, as breakeven is about 2.65%', 'The investor cannot compare them without knowing the bonds’ prices'],
    answer: 2,
    feedback: { 0: 'The nominal yield is higher, but it is not protected from inflation; compare 3.0% with breakeven.', 1: 'Breakeven is set by the market; an investor’s own expectation can differ from it.', 3: 'The yields already contain the prices; breakeven comes from the yields alone.' },
    hints: ['Breakeven = (1 + nominal) ÷ (1 + real) − 1.'],
    solution: 'Breakeven = 1.046 ÷ 1.019 − 1 = 2.65%. Inflation of 3.0% is above it, so the linker should return more: about 1.019 × 1.030 − 1 = 4.96% a year nominal, against 4.6%.',
  },
];

export const independent = [
  {
    id: 'f09-fi-i1', type: 'num', kind: 'numerical',
    prompt: 'A 10-year nominal government bond yields 4.60% and a 10-year inflation-linked bond yields 1.90% real. What is breakeven inflation, by the exact formula (%, 2 decimals)?',
    answer: 2.65, check: () => (1.046 / 1.019 - 1) * 100, unit: '%', places: 2, tol: 0.005,
    wrong: [{ value: 2.7, say: 'That is the shortcut, nominal − real. The exact breakeven divides: (1 + nominal) ÷ (1 + real) − 1.' }],
    solution: '1.046 ÷ 1.019 − 1 = 0.02650, or 2.65%, a little below the shortcut’s 2.70%.',
  },
  {
    id: 'f09-fi-i2', type: 'num', kind: 'applied',
    prompt: 'An investor holds $10,000 of face value of a TIPS-like bond with a real coupon of 1.50%, paid every six months. On a payment date the index ratio is 1.15. What is the interest payment ($)?',
    answer: 86.25, check: () => 10000 * 1.15 * 0.015 / 2, unit: '$', places: 2, tol: 0.005,
    wrong: [{ value: 75, say: 'That ignores the index ratio: interest is paid on the adjusted principal, $10,000 × 1.15.' }, { value: 172.5, say: 'That is a full year’s interest. Each six-monthly payment is half the annual rate.' }],
    solution: 'Adjusted principal $10,000 × 1.15 = $11,500; × 1.50% ÷ 2 = $86.25.',
  },
  {
    id: 'f09-fi-i3', type: 'mc', kind: 'conceptual',
    prompt: 'A fund manager says: “Our floating-rate note fund has almost no interest-rate risk, so it is nearly as safe as cash.” What is wrong with the claim?',
    options: ['Nothing, because floating-rate notes always trade at par', 'Floating-rate notes have long rate durations, so they lose heavily when rates rise', 'Its spread duration is as long as a fixed bond’s: wider credit spreads hit prices', 'Floating-rate notes cannot default, because their coupons adjust'],
    answer: 2,
    feedback: { 0: 'They trade at par on a reset date only when the market’s discount margin equals the quoted margin.', 1: 'It is the other way round: their rate duration is about the time to the next reset.', 3: 'Floating coupons do nothing to prevent default; they can make it more likely when rates rise.' },
    solution: 'The rate duration is short, but the spread duration is long. If the issuers’ credit worsens and the discount margin widens, prices fall about as much as fixed-rate bonds’ of the same maturity, and default remains possible.',
  },
  {
    id: 'f09-fi-i4', type: 'num', kind: 'numerical',
    prompt: 'An inflation-linked bond with a deflation floor has $1,000 of face value. After a run of deflation, its index ratio at maturity is 0.970. How much principal is repaid ($)?',
    answer: 1000, check: () => 1000 * Math.max(1, 0.97), unit: '$', places: 0, tol: 0.5,
    wrong: [{ value: 970, say: 'Without a floor it would be $970, but the deflation floor repays at least the face value.' }],
    solution: 'The indexed principal would be $1,000 × 0.970 = $970, but the floor repays the larger of that and face value: $1,000. (The last coupon is still paid on $970.)',
  },
  {
    id: 'f09-fi-i5', type: 'classify', kind: 'applied',
    prompt: 'Which of these risks does holding a floating-rate note rather than a fixed-rate bond of the same issuer and maturity protect against?',
    items: ['A rise in the general level of short-term interest rates', 'A downgrade of the issuer that widens its credit spread', 'The issuer defaulting', 'A fall in rates that reduces the holder’s income'],
    categories: ['The FRN protects against it', 'The FRN does not'],
    answer: [0, 1, 1, 1],
    feedback: { 1: 'A wider spread raises the discount margin; the FRN’s spread duration is about as long as the fixed bond’s.', 2: 'Default hits floating and fixed holders alike.', 3: 'When rates fall the FRN’s coupons fall; the fixed bond keeps paying its coupon.' },
    solution: 'Only the rise in rates: the coupons reset upward. Credit risk is unchanged, and falling rates cut an FRN holder’s income while a fixed-rate holder’s stays the same.',
  },
];

export const check = [
  {
    id: 'f09-fi-k1', type: 'mc', kind: 'conceptual',
    prompt: 'Why does a floating-rate note trade close to par on a reset date, even after a large change in interest rates?',
    options: ['Its issuer is required by the bond’s terms to buy it back at par on every reset date', 'A rise in rates raises both its coupons and its discount rate, and the two cancel', 'Its coupons are fixed for its life, so a change in rates does not affect them', 'Floating-rate notes are only issued by governments, which never default'],
    answer: 1,
    feedback: { 0: 'There is no such buy-back; the price stays near par because coupons and discount rates move together.', 2: 'It is the quoted margin that is fixed, not the coupon, which resets with the benchmark.', 3: 'Companies issue floating-rate notes too, and they can default.' },
    solution: 'When the benchmark rises, every future coupon rises with it and so does the rate used to discount them; the effects cancel, leaving the price near par as long as the discount margin equals the quoted margin.',
  },
  {
    id: 'f09-fi-k2', type: 'num', kind: 'numerical',
    prompt: `Brightcup’s FRN is priced at ${f(D.frn.price)} with a spread duration of ${f(D.frn.spread)}. Estimate its price if the discount margin widens by 0.50 points (2 decimals).`,
    answer: Math.round(D.frn.price * (1 - D.frn.spread * 0.005) * 100) / 100, check: () => D.frn.price * (1 - D.frn.spread * 0.005), unit: '$', places: 2, tol: 0.01,
    wrong: [{ value: Math.round(D.frn.price * (1 - D.frn.rate * 0.005) * 100) / 100, say: 'That uses the rate duration. A change in the discount margin is measured by the spread duration.' }],
    solution: `${f(D.frn.price)} × (1 − ${f(D.frn.spread)} × 0.005) = ${f(D.frn.price * (1 - D.frn.spread * 0.005))}.`,
  },
  {
    id: 'f09-fi-k3', type: 'num', kind: 'numerical',
    prompt: 'An inflation-linked bond’s real price is 101.30 and its index ratio is 1.045. What is its invoice price per $100 of face (2 decimals)?',
    answer: 105.86, check: () => 101.3 * 1.045, unit: '$', places: 2, tol: 0.005,
    wrong: [{ value: 96.94, say: 'Multiply by the index ratio, don’t divide: the buyer pays for the inflation accrued since issue.' }],
    solution: '101.30 × 1.045 = $105.86 (105.8585).',
  },
  {
    id: 'f09-fi-k4', type: 'mc', kind: 'applied',
    prompt: `Breakeven between the 3-year bonds is ${f(D.linker.breakeven.exact * 100)}%. Suppose Ana puts her savings in the linker and inflation then averages 2.0% a year. How did she do?`,
    options: ['Better than with the nominal bond, because the linker always wins when inflation is positive', 'Worse than with the savings account, because 2.0% inflation means the linker earns less than 3.6%', 'Exactly the same as with the nominal bond, because breakeven equalises the two', 'A little worse than the nominal bond, but she still earned her 1.65% real'],
    answer: 3,
    feedback: { 0: 'The linker wins only when inflation is above breakeven.', 1: 'At 2.0% inflation the linker earns about 3.68% a year nominal, a little more than the savings account’s 3.66% effective rate.', 2: 'They are equal only if inflation exactly equals breakeven.' },
    solution: `Inflation below breakeven favours the nominal bond: about $${Math.round(saved * (1 + yN) ** 3).toLocaleString('en-US')} against $${Math.round(saved * (1.0165 * 1.02) ** 3).toLocaleString('en-US')}. But the linker delivered exactly what it promised, 1.65% a year above inflation.`,
  },
  {
    id: 'f09-fi-k5', type: 'num', kind: 'numerical',
    prompt: 'The 3-year nominal bond yields 4.27%. If inflation averages 2.8% a year, what real return does it give a year (%, 2 decimals)?',
    answer: 1.43, check: () => (1.0427 / 1.028 - 1) * 100, unit: '%', places: 2, tol: 0.005,
    wrong: [{ value: 1.47, say: 'That is the shortcut 4.27% − 2.8%. The real return divides: 1.0427 ÷ 1.028 − 1.' }],
    solution: '1.0427 ÷ 1.028 − 1 = 1.43% a year, below the linker’s 1.65% real yield.',
  },
  {
    id: 'f09-fi-k6', type: 'mc', kind: 'conceptual',
    prompt: 'Why is breakeven inflation not a clean forecast of future inflation?',
    options: ['It is computed from bonds of different maturities, so the comparison is always mismatched', 'Inflation risk and liquidity premiums are mixed into the yields it is computed from', 'Real yields are set by the government each year, not by the market', 'It ignores the deflation floor, which makes linkers worth less than nominal bonds'],
    answer: 1,
    feedback: { 0: 'Breakeven is computed from bonds of the same maturity.', 2: 'Real yields are set by trading in the market, like nominal yields.', 3: 'The floor makes a linker worth slightly more, not less, and matters only near deflation.' },
    solution: 'Nominal yields may include a premium for the risk of inflation surprises (raising breakeven), and linkers’ real yields may include a liquidity premium (lowering it). Breakeven is expected inflation plus or minus those premiums.',
  },
];
