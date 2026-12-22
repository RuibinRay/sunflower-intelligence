// floating-and-inflation-linked.js — F09 · Floating-rate and inflation-linked bonds. Content only; exercises in the .ex.js.
// Figures from case.js: FRN and DERIVED.frn (Brightcup's floating-rate notes), CPI, LINKER, NOMINAL_MATCH and
// DERIVED.linker (the government's 1.25% index-linked 2032 and its nominal twin), ANA_DEPOSIT and DERIVED.ana (Ana's
// deposit savings). The 3-year quarterly fixed-rate comparison bond is lesson-only and fictional.
import { FRN, CPI, LINKER, NOMINAL_MATCH, ANA_DEPOSIT, DERIVED as D } from './case.js?v=52';
import * as FI from '../../../core/fixedincome.js?v=52';

const f = (x, d = 2) => x.toFixed(d).replace('-', '−');
const pc = (x, d = 2) => (x * 100).toFixed(d).replace('-', '−');
const usd = (x, d = 0) => `${x < 0 ? '−' : ''}$${Math.abs(x).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d })}`;

// the FRN
const q = FRN.freq, n = FRN.years * q, cpn = (FRN.benchmark + FRN.quotedMargin) / q * 100;
const dq = (FRN.benchmark + FRN.discountMargin) / q;
const ann = (1 - (1 + dq) ** -n) / dq;
const P = D.frn.price, gap = (FRN.discountMargin - FRN.quotedMargin) / q * 100;
const pDM = FI.frnPrice({ ...FRN, discountMargin: FRN.discountMargin + 0.01 });
const pBM = FI.frnPrice({ ...FRN, benchmark: FRN.benchmark + 0.01, firstCoupon: FRN.benchmark + FRN.quotedMargin });
const dmBack = FI.discountMargin({ ...FRN, price: 99.17 });
const fixed3 = FI.flowMeasures(FI.flowsTo({ couponRate: FRN.benchmark + FRN.discountMargin, freq: 4, years: 3 }), FRN.benchmark + FRN.discountMargin, 4);

// the linker
const L = D.linker, R0 = L.indexRatio, rc = LINKER.realCoupon * 100, ry = LINKER.realYield;
const parts = [1, 2, 3].map((t) => (rc + (t === 3 ? 100 : 0)) / (1 + ry) ** t);
const realM = FI.flowMeasures(FI.flowsTo({ couponRate: LINKER.realCoupon, freq: 1, years: 3 }), ry, 1);
const nomM = FI.flowMeasures(FI.flowsTo({ couponRate: NOMINAL_MATCH.couponRate, freq: 1, years: 3 }), NOMINAL_MATCH.couponRate, 1);
const BE = L.breakeven, yN = NOMINAL_MATCH.couponRate, pi = ANA_DEPOSIT.inflation;
const grow = (infl) => ((1 + ry) * (1 + infl)) ** 3;
const GROW = [0, 0.01, BE.exact, pi, 0.04].map((x) => ({ x, g: grow(x) }));
const FA = L.flowsAtAna, FB = L.flowsAtBreakeven;
const cpiYears = Object.keys(CPI);
const floorFall = 1 - 1 / R0, floorRate = (1 / R0) ** (1 / 3) - 1;

// Ana
const A = ANA_DEPOSIT, saved = D.ana.saved;
const fvNom = saved * (1 + yN) ** 3, fvLink = saved * grow(pi), fvSave = saved * (1 + A.rate / 12) ** 36;
const realNom = (1 + yN) / (1 + pi) - 1, realSave = (1 + A.rate / 12) ** 12 / (1 + pi) - 1;
const fvLink2 = saved * grow(0.02), fvNom2 = fvNom;

export default {
  slug: 'floating-and-inflation-linked',
  title: 'Floating-rate and inflation-linked bonds',
  blurb: 'Two bonds whose coupons are not fixed: a floating-rate note resets with short-term rates, so it carries little interest-rate risk but all of its issuer’s credit risk; an inflation-linked bond grows with prices, so it fixes a real return. Price both, read breakeven inflation from the gap between nominal and real yields, and help Ana decide where her deposit savings should wait.',
  status: 'reviewed',
  objectives: [
    'Calculate a floating-rate note’s coupon and price from its quoted margin, discount margin and benchmark rate.',
    'Explain why a floating-rate note has a short rate duration but a long spread duration, and estimate price changes with each.',
    'Calculate an inflation-linked bond’s index ratio, real price, invoice price and projected cash flows.',
    'Calculate breakeven inflation, exactly and approximately, and explain why it is not a pure forecast of inflation.',
    'Compare a nominal bond, an inflation-linked bond and a savings account for a goal fixed in real terms.',
  ],
  prerequisites: [
    { lesson: 'f04/inflation-and-real-returns', why: 'Real returns, TIPS and the break-even inflation rate.' },
    { lesson: 'f09/duration-and-convexity', why: 'Duration as the sensitivity of price to a change in a rate.' },
  ],
  case: 'lantern',
  concept: [
    { case: `Two questions reach Ana in January 2029. Hollis Avery asks why Brightcup’s ${FRN.name.replace('Brightcup Coffee ', '')} trade below par when their coupon rises with interest rates. And Ana has her own: she has ${usd(saved, 2)} saved towards a ${usd(A.target)} deposit due in April 2032, and wonders whether to hold it in a savings account, a 3-year government bond, or the government’s inflation-linked bond. Both questions are about bonds whose coupons are not fixed. All the bonds, rates and index values are fictional.` },
    { h: 'Floating-rate notes' },
    { p: `A <g>floating-rate note</g> (FRN) pays a coupon that resets with a short-term benchmark rate. Brightcup sold $${FRN.amount} million of them in 2027, due in 2032. They pay, every quarter, the 3-month benchmark rate plus a <g>quoted margin</g> of ${pc(FRN.quotedMargin)}%, set when they were issued in 2027 and fixed for their life. Today is a reset date: the benchmark is ${pc(FRN.benchmark)}%, so the coupon for the coming quarter is ${pc(FRN.benchmark + FRN.quotedMargin)}% a year, $${f(cpn, 4)} per $100.` },
    { p: `Because the coupon follows the benchmark, a rise in rates raises the coupons as well as the rate at which they are discounted, and the two effects nearly cancel. On a reset date an FRN whose margin is what the market asks is worth par, whatever the level of rates. Its price moves for another reason: the market’s view of the issuer. The margin investors now require over the benchmark is the <g>discount margin</g>. Brightcup’s is ${pc(FRN.discountMargin)}%, more than the ${pc(FRN.quotedMargin)}% the notes pay, because investors now demand more for Brightcup’s credit risk than when the notes were sold in 2027 (its credit may have weakened, or spreads across the market may have widened). So the notes trade below par.` },
    { h: 'Inflation-linked bonds' },
    { p: `An <g>inflation-linked bond</g> scales its payments by a price index. F04 described the US version, <g>Treasury Inflation-Protected Securities</g>; the course’s government has a 3-year one, the ${LINKER.name}, issued in January 2025 when the index stood at ${f(LINKER.baseCpi, 1)}. Each payment is the real coupon or the face value times the <g>index ratio</g> (the index on the payment date ÷ the index at issue), so the bond promises a fixed amount of purchasing power instead of a fixed number of dollars. Its yield, computed on the unindexed (real) flows, is a <g>real yield</g>.` },
  ],
  theory: [
    { h: 'Pricing the FRN' },
    { p: `With the benchmark projected flat at ${pc(FRN.benchmark)}%, each of the ${n} remaining quarterly coupons is $${f(cpn, 4)} and is discounted at (${pc(FRN.benchmark)}% + ${pc(FRN.discountMargin)}%) ÷ 4 = ${pc(dq, 4)}% a quarter. The present value of the coupons is $${f(cpn * ann, 4)} and of the face value $${f(100 * (1 + dq) ** -n, 4)}, a price of $${f(P, 2)}. A shortcut shows where the discount comes from: the note pays ${pc(FRN.discountMargin - FRN.quotedMargin)} points a year (${f(gap, 3)} a quarter per $100) less than the market asks, for ${n} quarters, so it is worth par less the present value of that shortfall: 100 − ${f(gap, 3)} × ${f(ann, 4)} = ${f(100 - gap * ann, 2)}. Turned round, a price of 99.17 implies a discount margin of ${pc(dmBack, 2)}%.` },
    { math: String.raw`P = \sum_{k=1}^{n} \frac{100\,(b + QM)/f}{(1 + (b + DM)/f)^{k}} + \frac{100}{(1 + (b + DM)/f)^{n}} = 100 - 100\,\frac{DM - QM}{f} \times \frac{1 - (1 + (b + DM)/f)^{-n}}{(b + DM)/f}` },
    { h: 'Two durations' },
    { p: `An FRN has two sensitivities. Its rate duration measures a move in the benchmark: every future coupon and every discount rate move together, and only the coupon already set today stays put, so the rate duration is about the time to the next reset. For Brightcup’s notes it is ${f(D.frn.rate, 3)}: a one-point rise in the benchmark, with the coming coupon already fixed, moves the price from ${f(P, 2)} to ${f(pBM, 2)}. Its <g>spread duration</g> measures a move in the discount margin alone, with coupons unchanged, and is close to a fixed-rate bond’s duration for the same maturity: ${f(D.frn.spread, 2)}, against ${f(fixed3.modified, 2)} for a 3-year quarterly bond paying ${pc(FRN.benchmark + FRN.discountMargin)}%. If the market came to require ${pc(FRN.discountMargin + 0.01)}% over the benchmark, the price would fall to ${f(pDM, 2)} (the spread-duration estimate gives ${f(P * (1 - D.frn.spread * 0.01), 2)}).` },
    { p: 'Between reset dates the coupon for the current period is already fixed, so for those weeks the note behaves like a very short fixed-rate bond that matures at the next reset: its price can drift a little below or above par as rates move, and it carries accrued interest like any other bond. At the reset the coupon catches up and the drift disappears. That is why the rate duration is about the time to the next reset, and why it is never quite zero.' },
    { callout: 'key', title: 'What an FRN protects against, and what it does not', html: 'It protects the holder’s price against changes in the general level of rates. It does not protect against the issuer’s credit getting worse (the spread duration is as long as a fixed bond’s), against default, or against falling income: when the benchmark falls, so do the coupons. The module on credit takes up spreads in detail.' },
    { callout: 'standards', title: 'US Treasury floating rate notes (TreasuryDirect, checked December 2026)', html: 'The US Treasury issues floating rate notes that mature in two years. Their interest rate is an index rate plus a spread; the index is tied to the highest accepted discount rate in the most recent auction of 13-week bills, and is reset every week, while the spread is set at the note’s first auction and stays fixed for its life. Interest accrues daily and is paid four times a year.' },
    { h: 'The linker’s cash flows and price' },
    { p: `The index stood at ${cpiYears.map((y) => f(CPI[y], 1)).join(', ')} on 2 January ${cpiYears[0]}–${cpiYears[cpiYears.length - 1]} (inflation of ${L.cpiInflation.map((x) => `${pc(x, 2)}%`).join(', ')} a year). Today’s index ratio is ${f(CPI[cpiYears[cpiYears.length - 1]], 1)} ÷ ${f(LINKER.baseCpi, 1)} = ${f(R0, 3)}. The market prices the bond at a real yield of ${pc(ry)}%. Its real price discounts the unindexed flows at that yield: ${f(parts[0], 4)} + ${f(parts[1], 4)} + ${f(parts[2], 4)} = ${f(L.real, 4)}. The buyer pays the real price times the index ratio, the invoice (nominal) price: ${f(L.real, 4)} × ${f(R0, 3)} = ${f(L.nominal, 2)}.` },
    { p: `What the buyer receives depends on inflation. If it runs at Ana’s assumption of ${pc(pi, 1)}% a year, the index ratios on the three payment dates are ${FA.map((x) => f(x.ratio, 4)).join(', ')}, and the bond pays:` },
    { table: {
      caption: `${LINKER.name} per $100 of face, if inflation is ${pc(pi, 1)}% a year (fictional)`,
      head: ['Payment date', 'Index ratio', 'Coupon', 'Principal', 'Total'],
      rows: FA.map((x, i) => [`2 January ${2030 + i}`, f(x.ratio, 4), f(x.coupon, 4), x.principal ? f(x.principal, 4) : '—', f(x.cf, 4)]),
      align: ['l', 'r', 'r', 'r', 'r'],
    } },
    { p: `The bond’s duration also differs in kind. Its real modified duration, ${f(realM.modified, 2)}, measures sensitivity to the real yield; a 3-year nominal bond’s ${f(nomM.modified, 2)} measures sensitivity to the nominal yield. If nominal yields rise because expected inflation rises, real yields may not move at all, and the linker’s price need not fall.` },
    { h: 'Deflation floor' },
    { p: `If prices fell, the index ratio would fall and so would the payments. Like TIPS, the course’s linker has a <g>deflation floor</g>: at maturity it repays the larger of face value × index ratio and face value. The floor applies to the principal relative to face value, not to the inflation accrued since the holder bought. Since the index ratio is already ${f(R0, 3)}, the floor would only matter if the index fell ${pc(floorFall, 2)}% from today by 2032, about ${pc(-floorRate, 2)}% a year of deflation for three years. Coupons have no floor.` },
    { callout: 'standards', title: 'The index lag in US TIPS', html: 'Actual inflation-linked bonds use the index with a lag, because the index for a month is published after the month ends. US Treasury regulations set the reference CPI for the first day of any calendar month as the CPI for the third preceding calendar month, find the reference CPI for any other day by linear interpolation between the values for the first days of that month and the next, and define the index ratio as the reference CPI on a date divided by the reference CPI on the bond’s original dated date. The course’s fictional linker uses its index on 2 January with no lag, to keep the arithmetic short.' },
    { h: 'Breakeven inflation' },
    { p: `The nominal twin, the ${NOMINAL_MATCH.name}, is priced at par, so its yield is ${pc(yN)}%. The inflation rate at which the two bonds return the same is the <g>break-even inflation rate</g>: (1 + ${pc(yN)}%) ÷ (1 + ${pc(ry)}%) − 1 = ${pc(BE.exact, 3)}%, or about ${pc(BE.approx)}% by the shortcut nominal yield − real yield. With coupons reinvested at each bond’s own yield, $1 in the nominal bond grows to (1 + ${pc(yN)}%)³ = ${f(grow(BE.exact), 4)} in three years; $1 in the linker grows to ((1 + ${pc(ry)}%) × (1 + inflation))³:` },
    { table: {
      caption: 'What $1 grows to in three years (coupons reinvested at each bond’s own yield; fictional)',
      head: ['Inflation a year', 'Linker', 'Nominal bond', 'Better choice'],
      rows: GROW.map((r) => [`${pc(r.x, 2)}%${r.x === BE.exact ? ' (breakeven)' : r.x === pi ? ' (Ana’s assumption)' : ''}`, f(r.g, 4), f((1 + yN) ** 3, 4), Math.abs(r.g - (1 + yN) ** 3) < 1e-12 ? 'the same' : r.g > (1 + yN) ** 3 ? 'linker' : 'nominal']),
      align: ['l', 'r', 'r', 'l'],
    } },
    { p: `What the linker fixes is purchasing power. ${usd(saved, 2)} put into it today is worth ${usd(saved, 2)} × ${f(1 + ry, 4)}³ = ${usd(saved * (1 + ry) ** 3, 2)} in today’s money in January 2032, whatever inflation turns out to be (as long as the coupons can be reinvested at the same real yield). The nominal bond fixes dollars instead: ${usd(fvNom, 2)} in 2032, which is ${usd(fvNom / 1.01 ** 3)} in today’s money if inflation runs at 1%, ${usd(fvNom / (1 + pi) ** 3)} at ${pc(pi, 1)}% and only ${usd(fvNom / 1.04 ** 3)} at 4%. The holder of the nominal bond bears the inflation risk; the holder of the linker has handed it to the government.` },
    { p: 'Breakeven is often read as the market’s forecast of inflation, and FRED publishes the US 10-year breakeven daily and says that it implies what market participants expect inflation to average over the next ten years. But it is a price, not a survey. Holders of nominal bonds bear the risk that inflation surprises upward and may demand a premium for it, which pushes breakeven above expected inflation; linkers are usually less liquid than nominal bonds, so their real yields may include a liquidity premium, which pushes breakeven below. Read breakeven as expected inflation plus or minus those premiums.' },
  ],
  formulas: [
    { id: 'fi-frn', name: 'FRN price on a reset date (flat benchmark)',
      tex: String.raw`P = 100 - 100\,\frac{DM - QM}{f} \times \frac{1 - (1 + (b + DM)/f)^{-n}}{(b + DM)/f}`,
      where: [[String.raw`P`, 'Price per 100 of face', '$'], [String.raw`b`, 'Benchmark rate a year', ''], [String.raw`QM`, 'Quoted margin a year (fixed in the terms)', ''], [String.raw`DM`, 'Discount margin a year (what the market requires)', ''], [String.raw`f`, 'Coupons a year', ''], [String.raw`n`, 'Coupons remaining', '']],
      assumptions: 'Priced on a reset date with the benchmark projected flat; the price is par when DM = QM.' },
    { id: 'fi-index', name: 'Index ratio, real price and invoice price',
      tex: String.raw`IR_t = \frac{CPI_t}{CPI_0} \qquad P_{\text{real}} = \sum_{t=1}^{T} \frac{c}{(1+r)^t} + \frac{100}{(1+r)^T} \qquad P_{\text{invoice}} = P_{\text{real}} \times IR_{\text{today}}`,
      where: [[String.raw`IR_t`, 'Index ratio on date t', ''], [String.raw`CPI_t, CPI_0`, 'Reference index on date t and at issue', ''], [String.raw`c`, 'Real coupon per 100 of face', '$'], [String.raw`r`, 'Real yield', ''], [String.raw`T`, 'Years to maturity', 'years'], [String.raw`P_{\text{real}}, P_{\text{invoice}}`, 'Real price and the price actually paid', '$']],
      note: 'Each payment is the real coupon (or face value) × the index ratio on its date; at maturity the principal is at least face value if the bond has a deflation floor.' },
    { id: 'fi-breakeven', name: 'Breakeven inflation',
      tex: String.raw`\pi^{*} = \frac{1 + y_N}{1 + y_R} - 1 \;\approx\; y_N - y_R`,
      where: [[String.raw`\pi^{*}`, 'Breakeven inflation a year', ''], [String.raw`y_N`, 'Nominal yield', ''], [String.raw`y_R`, 'Real yield of the same maturity', '']],
      assumptions: 'Both bonds held to maturity, with the same maturity and credit; ignores risk and liquidity premiums.' },
  ],
  examples: [
    { level: 'simple', title: 'Brightcup’s FRN', fictional: true,
      setup: `Brightcup’s notes have ${FRN.years} years (${n} quarterly coupons) left, a quoted margin of ${pc(FRN.quotedMargin)}% and a discount margin of ${pc(FRN.discountMargin)}%; the benchmark is ${pc(FRN.benchmark)}%. Find the coming coupon and the price, and what happens if the market’s discount margin rises a point.`,
      steps: [
        `Coupon: (${pc(FRN.benchmark)}% + ${pc(FRN.quotedMargin)}%) ÷ 4 × $100 = $${f(cpn, 4)} a quarter.`,
        `Discount rate: (${pc(FRN.benchmark)}% + ${pc(FRN.discountMargin)}%) ÷ 4 = ${pc(dq, 4)}% a quarter; annuity factor for ${n} quarters: ${f(ann, 4)}.`,
        `Price: 100 − (${pc(FRN.discountMargin)}% − ${pc(FRN.quotedMargin)}%) ÷ 4 × 100 × ${f(ann, 4)} = 100 − ${f(gap, 3)} × ${f(ann, 4)} = ${f(P, 2)}.`,
        `Discount margin up to ${pc(FRN.discountMargin + 0.01)}%: repricing gives ${f(pDM, 2)}, a fall of ${pc(1 - pDM / P)}%; the spread duration of ${f(D.frn.spread, 2)} predicted about ${pc(D.frn.spread * 0.01)}%.`,
      ],
      answer: `Coupon $${f(cpn, 4)} a quarter; price ${f(P, 2)}; ${f(pDM, 2)} if the discount margin rises a point.`,
      interpretation: `A one-point rise in the benchmark would cost only about ${pc(1 - pBM / P)}%; a one-point widening in what the market asks of Brightcup costs ${pc(1 - pDM / P, 1)}%. An FRN sheds interest-rate risk but keeps all of the credit risk.` },
    { level: 'challenging', title: 'Pricing the linker and its breakeven', fictional: true,
      setup: `The ${LINKER.name} pays a real coupon of ${pc(LINKER.realCoupon)}% annually and matures in 3 years; its base index is ${f(LINKER.baseCpi, 1)} and today’s is ${f(CPI['2029'], 1)}. Its real yield is ${pc(ry)}%; the nominal 3-year bond yields ${pc(yN)}%. Find the invoice price, breakeven inflation and the payments if inflation equals breakeven.`,
      steps: [
        `Index ratio: ${f(CPI['2029'], 1)} ÷ ${f(LINKER.baseCpi, 1)} = ${f(R0, 3)}.`,
        `Real price: ${f(rc, 2)} ÷ ${f(1 + ry, 4)} + ${f(rc, 2)} ÷ ${f(1 + ry, 4)}² + ${f(100 + rc, 2)} ÷ ${f(1 + ry, 4)}³ = ${f(L.real, 4)}. Invoice price: × ${f(R0, 3)} = ${f(L.nominal, 4)}.`,
        `Breakeven: ${f(1 + yN, 4)} ÷ ${f(1 + ry, 4)} − 1 = ${pc(BE.exact, 3)}% (approximately ${pc(yN)}% − ${pc(ry)}% = ${pc(BE.approx)}%).`,
        `Payments at breakeven: index ratios ${FB.map((x) => f(x.ratio, 4)).join(', ')}; flows ${FB.map((x) => f(x.cf, 4)).join(', ')}. Discounted at the nominal yield of ${pc(yN)}% they are worth ${f(FI.priceAtYield(FB, yN, 1), 4)}: exactly the invoice price.`,
      ],
      answer: `Invoice price ${f(L.nominal, 2)}; breakeven inflation ${pc(BE.exact, 2)}% a year (${pc(BE.approx)}% by the shortcut).`,
      interpretation: 'At breakeven inflation the linker’s flows, valued at the nominal yield, are worth exactly what the linker costs: the investor is indifferent. Above breakeven the linker wins, below it the nominal bond does.' },
    { level: 'applied', title: 'Where Ana’s deposit savings should wait', fictional: true,
      setup: `Ana has made ${A.depositsMade} of her ${A.depositsMade + D.ana.depositsLeft} monthly deposits of $${f(A.monthly, 2)}, and has ${usd(saved, 2)} in her savings account at ${pc(A.rate, 1)}% a year compounded monthly. The deposit is a share of a home whose price will rise with inflation, so her goal is in real terms; she assumes ${pc(pi, 1)}% inflation. She could leave the money where it is for three years, buy the 3-year nominal bond, or buy the linker (both maturing on 2 January 2032, three months before the deposit is due). Ignore taxes and costs.`,
      steps: [
        `Savings: ${usd(saved, 2)} × (1 + ${pc(A.rate, 1)}% ÷ 12)³⁶ = ${usd(fvSave, 2)}; real return ${pc(realSave)}% a year at ${pc(pi, 1)}% inflation.`,
        `Nominal bond: ${usd(saved, 2)} × ${f(1 + yN, 4)}³ = ${usd(fvNom, 2)}; real return ${f(1 + yN, 4)} ÷ ${f(1 + pi, 3)} − 1 = ${pc(realNom)}% a year.`,
        `Linker: ${usd(saved, 2)} × (${f(1 + ry, 4)} × ${f(1 + pi, 3)})³ = ${usd(fvLink, 2)}; real return ${pc(ry)}% a year whatever inflation turns out to be.`,
        `If inflation is instead 2.0% (below breakeven), the linker gives ${usd(fvLink2, 2)} against the nominal bond’s ${usd(fvNom2, 2)}.`,
      ],
      answer: `At ${pc(pi, 1)}% inflation the linker leads (${usd(fvLink)} against ${usd(fvNom)} and ${usd(fvSave)}). More important for Ana, it fixes her real return at ${pc(ry)}%, which suits a goal that rises with prices.`,
      interpretation: `Ana’s ${pc(pi, 1)}% is above breakeven (${pc(BE.exact, 2)}%), so she expects the linker to win; if inflation comes in lower, the nominal bond would have been better (by ${usd(fvNom2 - fvLink2)} at 2.0%), but the linker would still have kept its real value. Both bonds mature three months before the deposit is due, so the proceeds would wait in her savings account until April 2032.` },
  ],
  demo: [
    { widget: 'fi-frn', intro: 'Change the discount margin the market requires of Brightcup, and move the benchmark rate. Compare the FRN with a 3-year fixed-rate bond: the FRN shrugs off the benchmark but not the margin.' },
    { widget: 'fi-linker', intro: 'Set the inflation rate for the next three years and compare what Ana’s savings grow to in the linker, the nominal bond and the savings account. Find the breakeven, then try deflation steep enough to hit the floor.' },
  ],
  mistakes: [
    { title: 'Thinking an FRN carries no risk', html: `An FRN’s rate duration is tiny (${f(D.frn.rate, 2)} for Brightcup’s notes), but its spread duration (${f(D.frn.spread, 2)}) is as long as a fixed-rate bond’s. If the issuer’s credit worsens, the price falls just as far, and if it defaults, the floating coupon does not help.` },
    { title: 'Confusing the quoted and discount margins', html: 'The quoted margin is in the bond’s terms and fixed for life; the discount margin is what the market requires today. The price is below par when the discount margin is above the quoted margin, and above par when it is below.' },
    { title: 'Forgetting the index ratio in the price', html: `A linker’s quoted real price (${f(L.real, 2)} here) is not what the buyer pays. The invoice price multiplies it by the index ratio: ${f(L.nominal, 2)}.` },
    { title: 'Reading breakeven as a forecast', html: 'Breakeven inflation is the inflation rate that equalises the two bonds’ returns. It mixes expected inflation with an inflation risk premium and a liquidity premium, so it is not a clean forecast.' },
    { title: 'Overstating the deflation floor', html: `The floor guarantees face value at maturity, not the inflation accrued so far. With an index ratio of ${f(R0, 3)}, a fall in prices would cut the payments well before the floor applied.` },
  ],
  application: [
    { p: 'Floating-rate debt is common wherever borrowers want, or lenders insist on, a rate that moves with the market: bank loans, many corporate and bank bonds, and the US Treasury’s own two-year FRNs. Investors who expect rates to rise, or who fund themselves at floating rates (banks, money-market funds), buy them to avoid interest-rate risk while still taking credit risk for a spread. F08’s swaps let a borrower turn floating-rate debt into fixed and back again.' },
    { p: 'FRNs and fixed-rate bonds are linked by swaps. A holder of an FRN who also enters an interest-rate swap paying the floating rate and receiving a fixed rate has, in effect, a fixed-rate bond: the floating coupons in and out cancel, leaving the quoted margin plus the swap rate. Banks and companies use that equivalence in both directions, which is why the spread on an FRN and the spread on a fixed bond of the same issuer tend to move together.' },
    { p: 'Inflation-linked bonds are issued by many governments, including the United States (TIPS, in 5-, 10- and 30-year terms), and are held by pension funds and insurers with liabilities linked to prices, and by individuals saving for goals that rise with prices. The breakeven between nominal and inflation-linked yields is watched by central banks and investors as one reading of the market’s inflation outlook, with the caveats above.' },
    { case: `Ana’s answer to herself: the money she has saved is safest from inflation in the linker, which locks in ${pc(ry)}% a year above inflation until January 2032. Her future monthly deposits will still go into the savings account, whose rate floats with the market, a little like an FRN. Her answer to Hollis: Brightcup’s FRN trades at ${f(P, 2)} because the market now asks ${pc(FRN.discountMargin)}% over the benchmark for Brightcup’s credit, not because of the level of rates.` },
  ],
  summary: [
    'A floating-rate note pays the benchmark plus a fixed quoted margin; on a reset date it is worth par when the discount margin the market asks equals the quoted margin.',
    `Price = 100 − the present value of (DM − QM) ÷ f per period: Brightcup’s FRN, at a discount margin ${pc(FRN.discountMargin - FRN.quotedMargin)} points above its quoted margin, is worth ${f(P, 2)}.`,
    'An FRN’s rate duration is about the time to the next reset; its spread duration is close to a fixed-rate bond’s, so it keeps its issuer’s credit risk.',
    'An inflation-linked bond pays real coupons and principal × the index ratio; invoice price = real price × index ratio; the deflation floor guarantees face value at maturity.',
    `Breakeven inflation = (1 + nominal yield) ÷ (1 + real yield) − 1: ${pc(BE.exact, 2)}% for the 3-year bonds. Inflation above it favours the linker.`,
    'Breakeven is not a pure forecast: inflation risk and liquidity premiums push it up or down.',
  ],
  glossary: [
    { term: 'Spread duration', def: 'The approximate percentage change in a bond’s price for a one-percentage-point change in its spread, with government rates unchanged.' },
    { term: 'Floating-rate note', def: 'A bond whose coupon resets at regular intervals to a short-term benchmark rate plus a fixed margin. Often shortened to FRN.' },
    { term: 'Quoted margin', def: 'The fixed margin over the benchmark rate that a floating-rate note pays, set in its terms when it is issued.' },
    { term: 'Discount margin', def: 'The margin over the benchmark rate that the market requires of a floating-rate note today, used to discount its cash flows; the note is worth par on a reset date when it equals the quoted margin.' },
    { term: 'Inflation-linked bond', def: 'A bond whose coupons and principal are scaled by a price index, so that it promises a fixed real return; US Treasury Inflation-Protected Securities are one example.' },
    { term: 'Index ratio', def: 'The reference price index on a date divided by the reference index when an inflation-linked bond was issued; the bond’s payments and invoice price are its real amounts times the index ratio.' },
    { term: 'Real yield', def: 'The yield of an inflation-linked bond computed on its unindexed (real) cash flows: the return it promises above inflation if held to maturity.' },
    { term: 'Deflation floor', def: 'A feature of some inflation-linked bonds that repays at least the original face value at maturity, even if the price index has fallen below its level at issue.' },
  ],
  references: [
    { text: 'TreasuryDirect. “Floating Rate Notes (FRNs)”. US Department of the Treasury.', url: 'https://www.treasurydirect.gov/marketable-securities/floating-rate-notes/', checked: '2026-12-18' },
    { text: 'TreasuryDirect. “Treasury Inflation-Protected Securities (TIPS)”. US Department of the Treasury.', url: 'https://www.treasurydirect.gov/marketable-securities/tips/', checked: '2026-12-18' },
    { text: 'Code of Federal Regulations, 31 CFR Part 356, Appendix B: Formulas and Tables (inflation-protected securities). Legal Information Institute, Cornell Law School.', url: 'https://www.law.cornell.edu/cfr/text/31/appendix-B_to_part_356', checked: '2026-12-18' },
    { text: 'Federal Reserve Bank of St. Louis. “10-Year Breakeven Inflation Rate (T10YIE)”. FRED.', url: 'https://fred.stlouisfed.org/series/T10YIE', checked: '2026-12-18' },
  ],
  checks: [
    // FRN
    { what: 'FRN years', value: FRN.years, shown: 3 },
    { what: 'FRN amount', value: FRN.amount, shown: 150 },
    { what: 'quarters', value: 3 * 4, shown: 12 },
    { what: 'QM %', value: FRN.quotedMargin * 100, shown: 1.10 },
    { what: 'DM %', value: FRN.discountMargin * 100, shown: 1.40 },
    { what: 'benchmark %', value: FRN.benchmark * 100, shown: 3.85 },
    { what: 'coupon %', value: (0.0385 + 0.011) * 100, shown: 4.95 },
    { what: 'coupon $', value: 4.95 / 4, shown: 1.2375, tol: 0.00005 },
    { what: 'discount rate %', value: (0.0385 + 0.014) / 4 * 100, shown: 1.3125, tol: 0.00005 },
    { what: 'annuity', value: (1 - 1.013125 ** -12) / 0.013125, shown: 11.0360, tol: 0.00005 },
    { what: 'PV coupons', value: 1.2375 * (1 - 1.013125 ** -12) / 0.013125, shown: 13.6570, tol: 0.00005 },
    { what: 'PV face', value: 100 / 1.013125 ** 12, shown: 85.5153, tol: 0.00005 },
    { what: 'price', value: D.frn.price, shown: 99.17 },
    { what: 'gap', value: (0.014 - 0.011) / 4 * 100, shown: 0.075, tol: 0.0005 },
    { what: 'price shortcut', value: 100 - 0.075 * (1 - 1.013125 ** -12) / 0.013125, shown: 99.17 },
    { what: 'DM back %', value: dmBack * 100, shown: 1.40 },
    { what: 'DM gap pts', value: (0.014 - 0.011) * 100, shown: 0.30, tol: 1e-9 },
    { what: 'rate duration', value: D.frn.rate, shown: 0.236, tol: 0.0005 },
    { what: 'rate duration 2dp', value: D.frn.rate, shown: 0.24 },
    { what: 'benchmark +1 price', value: pBM, shown: 98.94 },
    { what: 'spread duration', value: (FI.frnPrice({ ...FRN, discountMargin: 0.0139 }) - FI.frnPrice({ ...FRN, discountMargin: 0.0141 })) / (2 * D.frn.price * 0.0001), shown: 2.77 },
    { what: 'fixed modified', value: fixed3.modified, shown: 2.76 },
    { what: 'fixed coupon %', value: (0.0385 + 0.014) * 100, shown: 5.25 },
    { what: 'DM +1 %', value: (0.014 + 0.01) * 100, shown: 2.40 },
    { what: 'price DM +1', value: pDM, shown: 96.47 },
    { what: 'spread estimate', value: D.frn.price * (1 - D.frn.spread * 0.01), shown: 96.43 },
    { what: 'fall DM +1 %', value: (1 - pDM / D.frn.price) * 100, shown: 2.73 },
    { what: 'fall DM +1 1dp', value: (1 - pDM / D.frn.price) * 100, shown: 2.7, tol: 0.05 },
    { what: 'spread est %', value: D.frn.spread, shown: 2.77 },
    { what: 'fall benchmark +1 %', value: (1 - pBM / D.frn.price) * 100, shown: 0.24 },
    // linker
    { what: 'base CPI', value: CPI['2025'], shown: 300 },
    { what: 'CPI 2026', value: CPI['2026'], shown: 307.8 },
    { what: 'CPI 2027', value: CPI['2027'], shown: 315.1 },
    { what: 'CPI 2028', value: CPI['2028'], shown: 322.0 },
    { what: 'CPI 2029', value: CPI['2029'], shown: 329.4 },
    { what: 'infl 2026 %', value: (307.8 / 300 - 1) * 100, shown: 2.60 },
    { what: 'infl 2027 %', value: (315.1 / 307.8 - 1) * 100, shown: 2.37 },
    { what: 'infl 2028 %', value: (322.0 / 315.1 - 1) * 100, shown: 2.19 },
    { what: 'infl 2029 %', value: (329.4 / 322.0 - 1) * 100, shown: 2.30 },
    { what: 'index ratio', value: 329.4 / 300, shown: 1.098, tol: 0.0005 },
    { what: 'real coupon %', value: LINKER.realCoupon * 100, shown: 1.25 },
    { what: 'real yield %', value: LINKER.realYield * 100, shown: 1.65 },
    { what: 'part 1', value: 1.25 / 1.0165, shown: 1.2297, tol: 0.00005 },
    { what: 'part 2', value: 1.25 / 1.0165 ** 2, shown: 1.2097, tol: 0.00005 },
    { what: 'part 3', value: 101.25 / 1.0165 ** 3, shown: 96.3991, tol: 0.00005 },
    { what: 'real price', value: 1.25 / 1.0165 + 1.25 / 1.0165 ** 2 + 101.25 / 1.0165 ** 3, shown: 98.8385, tol: 0.00005 },
    { what: 'real price 2dp', value: L.real, shown: 98.84 },
    { what: 'invoice', value: (1.25 / 1.0165 + 1.25 / 1.0165 ** 2 + 101.25 / 1.0165 ** 3) * 1.098, shown: 108.52 },
    { what: 'invoice 4dp', value: L.nominal, shown: 108.5247, tol: 0.00005 },
    { what: 'Ana inflation %', value: pi * 100, shown: 2.8 },
    { what: 'ratio 1 at 2.8', value: 1.098 * 1.028, shown: 1.1287, tol: 0.00005 },
    { what: 'ratio 2 at 2.8', value: 1.098 * 1.028 ** 2, shown: 1.1603, tol: 0.00005 },
    { what: 'ratio 3 at 2.8', value: 1.098 * 1.028 ** 3, shown: 1.1928, tol: 0.00005 },
    { what: 'coupon 1', value: 1.25 * 1.098 * 1.028, shown: 1.4109, tol: 0.00005 },
    { what: 'coupon 2', value: 1.25 * 1.098 * 1.028 ** 2, shown: 1.4504, tol: 0.00005 },
    { what: 'coupon 3', value: 1.25 * 1.098 * 1.028 ** 3, shown: 1.4910, tol: 0.00005 },
    { what: 'principal 3', value: 100 * 1.098 * 1.028 ** 3, shown: 119.2839, tol: 0.00005 },
    { what: 'total 3', value: 101.25 * 1.098 * 1.028 ** 3, shown: 120.7749, tol: 0.00005 },
    { what: 'total 1', value: FA[0].cf, shown: 1.4109, tol: 0.00005 },
    { what: 'total 2', value: FA[1].cf, shown: 1.4504, tol: 0.00005 },
    { what: 'real modified', value: realM.modified, shown: 2.91 },
    { what: 'nominal modified', value: nomM.modified, shown: 2.76 },
    { what: 'floor fall %', value: (1 - 300 / 329.4) * 100, shown: 8.93 },
    { what: 'floor rate %', value: (1 - (300 / 329.4) ** (1 / 3)) * 100, shown: 3.07 },
    { what: 'nominal yield %', value: NOMINAL_MATCH.couponRate * 100, shown: 4.27 },
    { what: 'breakeven exact %', value: (1.0427 / 1.0165 - 1) * 100, shown: 2.577, tol: 0.0005 },
    { what: 'breakeven exact 2dp', value: BE.exact * 100, shown: 2.58 },
    { what: 'breakeven approx %', value: (0.0427 - 0.0165) * 100, shown: 2.62 },
    { what: 'nominal growth', value: 1.0427 ** 3, shown: 1.1336, tol: 0.00005 },
    { what: 'growth 0', value: 1.0165 ** 3, shown: 1.0503, tol: 0.00005 },
    { what: 'growth 1', value: (1.0165 * 1.01) ** 3, shown: 1.0821, tol: 0.00005 },
    { what: 'growth BE', value: (1.0165 * (1 + BE.exact)) ** 3, shown: 1.1336, tol: 0.00005 },
    { what: 'growth 2.8', value: (1.0165 * 1.028) ** 3, shown: 1.1410, tol: 0.00005 },
    { what: 'growth 4', value: (1.0165 * 1.04) ** 3, shown: 1.1815, tol: 0.00005 },
    { what: 'BE ratio 1', value: 1.098 * (1 + BE.exact), shown: 1.1263, tol: 0.00005 },
    { what: 'BE ratio 2', value: 1.098 * (1 + BE.exact) ** 2, shown: 1.1553, tol: 0.00005 },
    { what: 'BE ratio 3', value: 1.098 * (1 + BE.exact) ** 3, shown: 1.1851, tol: 0.00005 },
    { what: 'BE cf 1', value: 1.25 * 1.098 * (1 + BE.exact), shown: 1.4079, tol: 0.00005 },
    { what: 'BE cf 2', value: 1.25 * 1.098 * (1 + BE.exact) ** 2, shown: 1.4442, tol: 0.00005 },
    { what: 'BE cf 3', value: 101.25 * 1.098 * (1 + BE.exact) ** 3, shown: 119.9923, tol: 0.00005 },
    { what: 'BE PV', value: FB.reduce((s, x) => s + x.cf / 1.0427 ** x.t, 0), shown: 108.5247, tol: 0.00005 },
    // Ana
    { what: 'deposits made', value: A.depositsMade, shown: 21 },
    { what: 'deposits total', value: A.depositsMade + D.ana.depositsLeft, shown: 60 },
    { what: 'monthly', value: A.monthly, shown: 914.19 },
    { what: 'target', value: A.target, shown: 60000 },
    { what: 'saved', value: 914.19 * (1.003 ** 21 - 1) / 0.003, shown: 19785.02 },
    { what: 'savings rate %', value: A.rate * 100, shown: 3.6 },
    { what: 'fv savings', value: saved * 1.003 ** 36, shown: 22037.90 },
    { what: 'fv savings round', value: fvSave, shown: 22038, tol: 0.5 },
    { what: 'real savings %', value: (1.003 ** 12 / 1.028 - 1) * 100, shown: 0.84 },
    { what: 'fv nominal', value: saved * 1.0427 ** 3, shown: 22429.24 },
    { what: 'fv nominal round', value: fvNom, shown: 22429, tol: 0.5 },
    { what: 'real nominal %', value: (1.0427 / 1.028 - 1) * 100, shown: 1.43 },
    { what: 'fv linker', value: saved * (1.0165 * 1.028) ** 3, shown: 22575.53 },
    { what: 'fv linker round', value: fvLink, shown: 22576, tol: 0.5 },
    { what: 'fv linker 2%', value: saved * (1.0165 * 1.02) ** 3, shown: 22052.57 },
    { what: 'nominal beats linker at 2% by', value: saved * 1.0427 ** 3 - saved * (1.0165 * 1.02) ** 3, shown: 377, tol: 0.5 },
    { what: 'real value linker', value: saved * 1.0165 ** 3, shown: 20780.63 },
    { what: 'real value linker round', value: fvLink / 1.028 ** 3, shown: 20781, tol: 0.5 },
    { what: 'nominal real at 2.8', value: fvNom / 1.028 ** 3, shown: 20646, tol: 0.5 },
    { what: 'nominal real at 4', value: fvNom / 1.04 ** 3, shown: 19940, tol: 0.5 },
    { what: 'nominal real at 1', value: fvNom / 1.01 ** 3, shown: 21770, tol: 0.5 },
    { what: 'ana pi 1dp', value: pi * 100, shown: 2.8 },
  ],
};
