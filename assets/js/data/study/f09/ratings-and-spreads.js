// ratings-and-spreads.js — F09 · Ratings and spreads. Content only; exercises are in ratings-and-spreads.ex.js. Figures from
// case.js: RATINGS, MIGRATION and DEFAULT_TABLE (the fictional agency's one-year matrix and the cumulative defaults derived
// from it), SPREADS and DERIVED.spreadVsLoss (spreads by rating against expected loss), BOND/DERIVED.bonds (Westmere Water,
// Skyharbor Airlines and Kestrel Retail: nominal and z-spreads), NOTES and DERIVED.notes (Brightcup's new notes: z-spread
// against the BBB expected-loss model). Real-world statements about NRSROs come from the SEC pages in the references; the
// rating counts are the SEC's figures for 31 December 2025. Every number is computed here and restated in `checks`.
import { RATINGS, MIGRATION as M, DEFAULT_TABLE as DT, SPREADS, RECOVERY as RC, BOND, CURVE, SPOTS, NOTES, BRIGHTCUP, DERIVED as D } from './case.js?v=49';
import * as FI from '../../../core/fixedincome.js?v=49';

const pc = (x, d = 2) => (x * 100).toFixed(d);
const bp = (x, d = 1) => (x * 1e4).toFixed(d);
const int = (x) => Math.round(x).toLocaleString('en-US');

// the SEC's count of outstanding credit ratings by NRSRO, 31 December 2025 (sec.gov statistics page, opened 2026-12-18)
const SEC = { sp: 1_077_798, moodys: 684_055, fitch: 274_291, total: 2_192_543 };
const big3 = SEC.sp + SEC.moodys + SEC.fitch, big3Share = big3 / SEC.total;
// the fictional matrix: BBB's row
const iB = RATINGS.indexOf('BBB'), row = M[iB], dIdx = row.length - 1;
const upB = row.slice(0, iB).reduce((s, x) => s + x, 0), stayB = row[iB], hyB = row.slice(iB + 1, dIdx).reduce((s, x) => s + x, 0), defB = row[dIdx];
// two-year default for BBB by paths through the matrix
const paths = row.slice(0, dIdx).map((p, k) => p * M[k][dIdx]);
const def2 = defB + paths.reduce((s, x) => s + x, 0), yr2 = def2 - defB;
const viaStay = paths[iB], viaDown = paths.slice(iB + 1).reduce((s, x) => s + x, 0), viaUp = paths.slice(0, iB).reduce((s, x) => s + x, 0);
const M2 = FI.migration(M, 2), hy2 = M2[iB].slice(iB + 1, dIdx).reduce((s, x) => s + x, 0);
// the corporate bonds' spreads
const corp = ['westmere', 'skyharbor', 'kestrel'].map((id) => ({ id, b: BOND[id], d: D.bonds[id] }));
const K = BOND.kestrel, kz = D.bonds.kestrel.zSpread;
const kAt = (s) => FI.priceFromSpots(K.flows, SPOTS, kz + s);
const kSD = -(kAt(1e-4) - kAt(-1e-4)) / (2e-4 * kAt(0));
const kWide = kAt(0.01), kChange = kWide - K.price, kEst = -kSD * 0.01 * K.price;
// spreads against expected loss
const SV = D.spreadVsLoss, lgdSU = 1 - RC.seniorUnsecured.rate;
// Brightcup's notes
const N = D.notes, NC = N.credit, spread10 = NOTES.reofferYield - CURVE.par[9];
const impliedH = N.zSpread / lgdSU, histH = NC.hazard;
// the decomposition in basis points to one decimal, so that the parts add up to the whole as printed
const zBp = +(N.zSpread * 1e4).toFixed(1), elBp = +(NC.modelZ * 1e4).toFixed(1), premBp = +(zBp - elBp).toFixed(1);
const B5 = SV.B.lossRate, kModelZ = FI.zSpread({ flows: K.flows, spots: SPOTS, price: FI.riskyBondPrice({ flows: K.flows, spots: SPOTS, hazard: FI.hazardFromCumulative(DT.B).piecewise, recovery: RC.seniorUnsecured.rate }).price });
// a downgrade to BB: the notes' yield rises by the BB − BBB spread gap
const gap = SPREADS.BB - SPREADS.BBB, yDown = NOTES.reofferYield + gap;
const pDown = FI.priceAtYield(NOTES.flows, yDown, NOTES.freq), st = N.straight;
const approxPct = -st.modified * gap + 0.5 * st.convexity * gap ** 2, pApprox = NOTES.issuePrice * (1 + approxPct);

export default {
  slug: 'ratings-and-spreads',
  title: 'Ratings and spreads',
  blurb: 'Rating agencies grade borrowers; markets price them. Learn what agencies do and how ratings migrate, measure a bond’s spread properly with the z-spread and its price risk with spread duration, and find out why corporate bonds pay far more than their expected default losses: the credit-spread puzzle, applied to Brightcup’s new notes.',
  status: 'reviewed',
  objectives: [
    'Describe what credit rating agencies do, how US regulation recognises them, and what separates investment grade from high yield.',
    'Use a rating migration matrix to calculate the probability of an upgrade, a downgrade or default over one and two years.',
    'Calculate a bond’s nominal spread and z-spread, and estimate its price change for a change in spread with spread duration.',
    'Analyse a credit spread as expected loss and a premium, and explain the credit-spread puzzle with published evidence.',
    'Evaluate whether a new bond’s spread pays for its expected loss and its downgrade risk.',
  ],
  prerequisites: [
    { lesson: 'f09/credit-risk', why: 'Default probabilities, recovery and the expected-loss price of a bond.' },
    { lesson: 'f06/bond-prices-and-yields', why: 'Ratings, investment grade and the credit spread were introduced there.' },
    { lesson: 'f09/duration-and-convexity', why: 'Spread duration is modified duration applied to the spread.' },
  ],
  case: 'lantern',
  concept: [
    { case: `Brightcup Coffee’s new 6.25% notes due 2039 were sold on 2 January 2029 at $${NOTES.issuePrice.toFixed(3)} to yield ${pc(NOTES.reofferYield)}%, ${pc(spread10)} points over the ten-year government par yield. A fictional agency rates them ${BRIGHTCUP.rating}, the lowest investment-grade rating on its scale. An insurer’s credit analyst (fictional) has to decide whether to buy. The previous lesson priced the notes with the BBB default rate and a 40% recovery and got $${NC.model.price.toFixed(2)}, far above the price investors paid. Either the market expects much worse than average defaults, or it charges for something else. This lesson finds out which.` },
    { h: 'What rating agencies do' },
    { p: 'A <g>credit rating</g> is an agency’s opinion of a borrower’s, or a particular debt’s, ability and willingness to pay as promised, expressed as a grade on a letter scale. OpenStax’s finance text names the three main agencies, Fitch Ratings, Moody’s Investors Service and S&P Global Ratings, and stresses that ratings are judgments: there is no fixed method for calculating one. Analysts read the issuer’s accounts, its industry, its debt terms and its management, and the agency’s committee assigns the grade, which it then reviews over the life of the debt.' },
    { p: `In the United States, credit rating agencies can register with the Securities and Exchange Commission as <g>nationally recognized statistical rating organizations</g> (NRSROs). The SEC explains that the Credit Rating Agency Reform Act of 2006 added Section 15E to the Securities Exchange Act of 1934 and gave the Commission authority to register and oversee them, and that the Dodd–Frank Act later strengthened that oversight. The SEC’s list of current NRSROs includes S&P Global Ratings, Moody’s Investors Service and Fitch Ratings alongside smaller agencies such as A.M. Best, DBRS, Egan-Jones, Japan Credit Rating Agency and Kroll Bond Rating Agency. The three largest dominate: the SEC’s figures show ${int(SEC.sp)} credit ratings outstanding from S&P, ${int(SEC.moodys)} from Moody’s and ${int(SEC.fitch)} from Fitch at the end of 2025: ${int(big3)} of the ${int(SEC.total)} outstanding ratings that all NRSROs reported, or ${pc(big3Share, 1)}%.` },
    { h: 'Investment grade and high yield' },
    { p: 'Scales run from AAA (Moody’s: Aaa) down through AA, A, BBB, BB, B and CCC towards default, which S&P and Fitch mark D (Moody’s lowest grade is C). Bonds rated BBB (Baa) or above are <g>investment grade</g>; those rated below are called <g>high-yield bonds</g>, or junk bonds. The line matters beyond the letters. Many investors, from insurers to pension funds and bond funds, are limited by their own rules or their regulators to investment-grade bonds, so a company downgraded across the line, a <g>fallen angel</g>, can face forced selling just when its news is bad. Brightcup at BBB− is one notch above it.' },
    { p: 'The case’s ratings come from a fictional agency whose scale runs AAA, AA, A, BBB, BB, B, CCC, with + and − within a grade. Its figures below have the shape of published ones but are invented for teaching.' },
    { h: 'Ratings move: the migration matrix' },
    { p: `A rating is not fixed. Agencies publish how ratings changed over a year in a <g>rating migration</g> (transition) matrix: each row is a starting rating and each entry the share of issuers that ended the year in each rating or in default. The fictional agency’s BBB row says that over one year ${pc(stayB, 2)}% of BBB issuers stay BBB, ${pc(upB, 2)}% are upgraded, ${pc(hyB, 2)}% are downgraded into high yield (BB ${pc(row[iB + 1], 2)}%, B ${pc(row[iB + 2], 2)}%, CCC ${pc(row[iB + 3], 2)}%) and ${pc(defB, 2)}% default. A BBB investor is about ${(hyB / defB).toFixed(0)} times as likely to see a downgrade into high yield as a default in any one year, and downgrades cost money too: the bond’s spread widens and its price falls.` },
    { p: `Two-year probabilities come from chaining the matrix: the chance of being in each rating after a year, times the chance of moving from there. The cumulative default table in the previous lesson was built this way, by multiplying the matrix by itself. After two years ${pc(hy2, 2)}% of today’s BBB issuers are in high yield.` },
  ],
  theory: [
    { h: 'Measuring the spread: nominal spread and z-spread' },
    { p: `The <g>credit spread</g> F06 introduced is the bond’s yield less a government yield of the same maturity: the <g>nominal spread</g>. It is easy to compute but mixes two things, because a yield to maturity is an average discount rate. A better measure uses the whole government spot curve: the <g>z-spread</g> is the constant spread that, added to every spot rate, discounts the bond’s cash flows to its price.` },
    { math: String.raw`P = \sum_{t} \frac{CF_t}{(1 + z_t + s)^{t}}` },
    { table: {
      caption: 'Three corporate bonds on 2 January 2029 (fictional; annual coupons)',
      head: ['Bond', 'Rating', 'Price', 'Yield', 'Nominal spread', 'Z-spread'],
      rows: corp.map(({ b, d }) => [b.name, b.rating, d.price.toFixed(2), `${pc(d.ytm)}%`, `${bp(d.spread, 0)} bp`, `${bp(d.zSpread)} bp`]),
      align: ['l', 'l', 'r', 'r', 'r', 'r'],
    } },
    { p: `The z-spreads are a little wider than the nominal spreads. A yield to maturity is a kind of average of the spot rates over a bond’s life, weighted towards the dates that carry most of its value. These corporate bonds pay higher coupons than a government bond priced at par, so more of their value comes early, when spot rates on this upward-sloping curve are lower. Their yields therefore average lower spot rates than the government par yield does, and the yield gap understates the spread over each spot rate. The difference grows with a steeper curve and a bigger gap between the coupons. Other spread measures exist: over swap rates (the I-spread), and for bonds with options, the <i>option-adjusted spread</i>, which takes out the value of a call or a put using a model of interest rates. A z-spread treats the cash flows as certain to be paid on schedule, so for a <g>callable bond</g> it includes the call option as well as credit risk.` },
    { h: 'Ratings and spreads move at different speeds' },
    { p: 'Ratings and spreads answer different questions. A rating ranks an issuer’s creditworthiness and is meant to be stable: an agency changes it when it judges that the issuer’s position has changed, after analysis and a committee decision. A spread is a price, set every day by investors who trade on any news about the issuer, its industry or the economy. So spreads usually move first: a company’s bonds can trade at spreads typical of a lower rating for weeks or months before any downgrade, and spreads for every rating widen together when investors become more fearful, even if no rating changes.' },
    { p: 'For an analyst the two are complements. The rating summarises a thorough, slow review; the spread is the market’s current price of the risk. A bond whose spread is far wider than its rating’s average is a question to answer: either the market knows something the rating does not yet reflect, or the bond is cheap. Within one rating, spreads also differ with maturity, seniority, liquidity and the bond’s terms, so a fair comparison holds those constant.' },
    { h: 'Spread duration' },
    { p: `A bond’s price moves when government yields move and when its spread moves. <g>Spread duration</g> is the percentage price change for a one-point change in the spread, holding the government curve still. For a fixed-rate bond it is almost exactly the bond’s modified duration, because the discount rate is the same whichever part of it moves. (For a floating-rate note the two differ: its coupon resets with the benchmark but not with the market’s spread.) Kestrel Retail’s spread duration is ${kSD.toFixed(2)}.` },
    { math: String.raw`\frac{\Delta P}{P} \approx -D_s \times \Delta s` },
    { p: `If Kestrel’s z-spread widened by 100 basis points, the estimate is −${kSD.toFixed(2)} × 1% × $${K.price.toFixed(2)} = −$${(-kEst).toFixed(2)}; repricing exactly at the wider spread gives $${kWide.toFixed(2)}, a fall of $${(-kChange).toFixed(2)} (convexity makes the true fall slightly smaller). For a portfolio manager, spread duration × the expected change in spread is the credit risk of a position in one number.` },
    { h: 'What a spread pays for' },
    { p: `If investors cared only about average losses, a bond’s spread would be about its expected loss rate, PD × LGD a year (the previous lesson’s exact version). The case’s fictional spreads by rating can be set against the expected loss each rating implies: the five-year average hazard rate from the default table, times the ${pc(lgdSU, 0)}% loss given default on senior unsecured debt.` },
    { table: {
      caption: 'Spreads against expected loss by rating (all figures fictional)',
      head: ['Rating', 'Spread', '5-year hazard', 'Expected loss a year', 'Share of spread'],
      rows: RATINGS.map((r) => [r, `${pc(SV[r].spread)}%`, `${pc(SV[r].hazard5, 3)}%`, `${pc(SV[r].lossRate, 3)}%`, `${pc(SV[r].lossRate / SV[r].spread, 1)}%`]),
      align: ['l', 'r', 'r', 'r', 'r'],
    } },
    { p: `Expected loss explains ${pc(SV.AAA.lossRate / SV.AAA.spread, 0)}% of the AAA spread, ${pc(SV.BBB.lossRate / SV.BBB.spread, 0)}% of the BBB spread and ${pc(SV.B.lossRate / SV.B.spread, 0)}% of the B spread. The rest is a <g>risk premium</g> and more. The case’s numbers are invented, but they were built to show a pattern researchers have documented in real markets, known as the <g>credit-spread puzzle</g>.` },
    { p: `Hazard × LGD is a rule of thumb. Priced in full with expected cash flows, as the previous lesson did for Kestrel Retail’s B-rated bond, expected loss needs a little more spread: ${pc(kModelZ)} points against the ${pc(B5)} in the table. Two conventions account for the gap: the hazard is a continuously compounded rate while the z-spread compounds once a year, and recovery is a share of face value on a bond whose promised flows are worth more than face. Either way, expected loss falls well short of the spread.` },
    { h: 'The credit-spread puzzle' },
    { p: 'Elton, Gruber, Agrawal and Mann (2001) decomposed the spreads of US corporate bonds over Treasuries. They found that expected default accounts for only a surprisingly small part of the spread; that state taxes, which apply to corporate bond interest but not to Treasury interest, explain a substantial part; and that most of what remains moves with the same factors that explain risk premiums on stocks, evidence that investors are paid for bearing systematic risk. Huang and Huang (2012) calibrated a wide class of credit models to historical default losses and equity risk premiums and concluded that credit risk explains only a small fraction of investment-grade spreads, a smaller fraction still for short maturities, and a much larger share of high-yield spreads, the same pattern as the table above.' },
    { p: 'Why should investors demand more than the average loss? Several reasons work together:' },
    { list: [
      '<b>Defaults come in bad times.</b> Many firms default in the same recessions, when investors’ other assets are also falling and money is most valuable. A loss that arrives then is worth more than its average suggests, so investors charge a premium, just as they do for holding stocks.',
      '<b>Downgrades and spread changes.</b> A bond can lose value long before default if its rating or its spread moves, and spreads widen across the market in a crisis.',
      '<b>Liquidity.</b> Most corporate bonds trade far less often than government bonds, and selling quickly can cost a lot in a stressed market; investors want to be paid for that.',
      '<b>Taxes and frictions.</b> In the United States, Treasury interest is exempt from state income tax and corporate interest is not, as Elton and colleagues measured.',
      '<b>Uncertain recoveries and options.</b> Recoveries vary widely around their average, and spreads measured without an option model include any call option the issuer holds.',
    ] },
    { p: `A useful way to put it: a spread implies a <i>risk-neutral</i> default rate, the hazard at which expected losses would explain the whole spread, approximately the spread ÷ LGD. Strictly it is an upper bound, because the parts of the spread that pay for liquidity, taxes or an embedded option are counted as default risk too. Market spreads imply risk-neutral default rates well above the historical, real-world ones. The real-world rate is the right one for forecasting losses; the risk-neutral one is the right one for pricing, because it includes the premium.` },
  ],
  formulas: [
    { id: 'rs-nominal', name: 'Nominal spread',
      tex: String.raw`s_{\text{nominal}} = y_{\text{bond}} - y_{\text{gov}}(T)`,
      where: [[String.raw`y_{\text{bond}}`, 'The bond’s yield to maturity', ''], [String.raw`y_{\text{gov}}(T)`, 'The government par yield for the same maturity T', ''], [String.raw`s_{\text{nominal}}`, 'The nominal (yield) spread', '']] },
    { id: 'rs-z', name: 'Z-spread',
      tex: String.raw`P = \sum_{t} CF_t\,(1 + z_t + s)^{-t}`,
      where: [[String.raw`P`, 'The bond’s full price per 100 of face', '$'], [String.raw`CF_t`, 'Promised cash flow at time t', '$'], [String.raw`z_t`, 'Government spot rate for maturity t (annual compounding)', ''], [String.raw`s`, 'The z-spread: the same for every t', ''], [String.raw`t`, 'Time of the cash flow', 'years']],
      assumptions: 'The cash flows are paid as scheduled (no option to call or put).' },
    { id: 'rs-sd', name: 'Price change from a change in spread',
      tex: String.raw`\frac{\Delta P}{P} \approx -D_s\,\Delta s`,
      where: [[String.raw`D_s`, 'Spread duration: about the modified duration for a fixed-rate bond', 'years'], [String.raw`\Delta s`, 'Change in the spread', ''], [String.raw`\Delta P / P`, 'Percentage change in price', '']],
      note: 'Add ½ × convexity × Δs² for large changes.' },
    { id: 'rs-decomp', name: 'What a spread pays for',
      tex: String.raw`s \approx \underbrace{h \times LGD}_{\text{expected loss}} + \text{premium}, \qquad h^{Q} \approx \frac{s}{LGD}`,
      where: [[String.raw`s`, 'Credit spread', ''], [String.raw`h`, 'Real-world (historical) hazard rate', 'per year'], [String.raw`LGD`, 'Loss given default', ''], [String.raw`h^{Q}`, 'Risk-neutral hazard rate implied by the whole spread', 'per year']],
      assumptions: 'Small default rates; the premium collects compensation for systematic risk, liquidity, taxes and any embedded options.' },
  ],
  examples: [
    { level: 'simple', title: 'A BBB issuer’s year in the migration matrix', fictional: true,
      setup: `The fictional agency’s one-year BBB row is AAA ${pc(row[0], 2)}%, AA ${pc(row[1], 2)}%, A ${pc(row[2], 2)}%, BBB ${pc(row[3], 2)}%, BB ${pc(row[4], 2)}%, B ${pc(row[5], 2)}%, CCC ${pc(row[6], 2)}%, default ${pc(row[7], 2)}%. What is the probability that a BBB issuer is upgraded, falls into high yield, or defaults within a year?`,
      steps: [
        `Upgrade: ${pc(row[0], 2)}% + ${pc(row[1], 2)}% + ${pc(row[2], 2)}% = ${pc(upB, 2)}%.`,
        `Into high yield (BB or below, not in default): ${pc(row[4], 2)}% + ${pc(row[5], 2)}% + ${pc(row[6], 2)}% = ${pc(hyB, 2)}%.`,
        `Default: ${pc(defB, 2)}%. Check: ${pc(upB, 2)}% + ${pc(stayB, 2)}% + ${pc(hyB, 2)}% + ${pc(defB, 2)}% = ${pc(upB + stayB + hyB + defB, 2)}%.`,
      ],
      answer: `Upgrade ${pc(upB, 2)}%, high yield ${pc(hyB, 2)}%, default ${pc(defB, 2)}%.`,
      interpretation: `A BBB holder is about ${(hyB / defB).toFixed(0)} times as likely to see the bond become a fallen angel as to see it default this year. For an investor limited to investment grade, the downgrade is the risk that matters first.` },
    { level: 'challenging', title: 'Two-year default through the matrix', fictional: true,
      setup: 'Use the fictional agency’s matrix to find the probability that a BBB issuer defaults within two years, and how much of the second year’s defaults come through a downgrade first.',
      steps: [
        `Year 1 defaults: ${pc(defB, 2)}%.`,
        `Year 2 defaults: for each rating k the issuer could hold after a year, multiply the chance of being there by that rating’s one-year default rate. Staying BBB: ${pc(row[iB], 2)}% × ${pc(M[iB][dIdx], 2)}% = ${pc(viaStay, 4)}%. Via BB: ${pc(row[iB + 1], 2)}% × ${pc(M[iB + 1][dIdx], 2)}% = ${pc(paths[iB + 1], 4)}%; via B: ${pc(row[iB + 2], 2)}% × ${pc(M[iB + 2][dIdx], 2)}% = ${pc(paths[iB + 2], 4)}%; via CCC: ${pc(row[iB + 3], 2)}% × ${pc(M[iB + 3][dIdx], 2)}% = ${pc(paths[iB + 3], 4)}%; via an upgrade: ${pc(viaUp, 4)}%.`,
        `Year 2 total: ${pc(yr2, 4)}%. Two-year cumulative default: ${pc(defB, 2)}% + ${pc(yr2, 4)}% = ${pc(def2, 4)}%, which the default table prints as ${pc(DT.BBB[1], 2)}%.`,
        `Through a downgrade first: ${pc(viaDown, 4)}% of the ${pc(yr2, 4)}%, or ${pc(viaDown / yr2, 0)}%, although only ${pc(hyB, 2)}% of issuers were downgraded into high yield in year 1.`,
      ],
      answer: `${pc(def2, 2)}% within two years; ${pc(viaDown / yr2, 0)}% of the second year’s defaults come from issuers that were downgraded first.`,
      interpretation: 'Default risk rises with the horizon partly because ratings drift: the few issuers that fall into high yield default at far higher rates. That is why the BBB conditional default rate in the previous lesson rose year by year.' },
    { level: 'applied', title: 'Does Brightcup’s spread pay enough?', fictional: true,
      setup: `The insurer’s analyst compares Brightcup’s notes (z-spread ${pc(N.zSpread)}%, ${pc(spread10)} points over the ten-year par yield) with the expected-loss model from the previous lesson (BBB ten-year average hazard ${pc(histH, 3)}%, recovery ${pc(RC.seniorUnsecured.rate, 0)}%), and asks what a downgrade to BB would cost, if Brightcup’s yield rose by the BB − BBB spread gap of ${pc(gap)} points.`,
      steps: [
        `Expected-loss part: the model price of $${NC.model.price.toFixed(2)} implies a z-spread of ${elBp.toFixed(1)} basis points (${pc(NC.modelZ)}%). The premium beyond expected loss is ${zBp.toFixed(1)} − ${elBp.toFixed(1)} = ${premBp.toFixed(1)} basis points, about ${pc(NC.premium / N.zSpread, 0)}% of the spread.`,
        `Risk-neutral view: ${pc(N.zSpread)}% ÷ ${pc(lgdSU, 0)}% = a hazard of ${pc(impliedH)}% a year, about ${(impliedH / histH).toFixed(1)} times the ${pc(histH, 2)}% historical BBB rate.`,
        `Part of the premium is not credit at all: the notes are callable from 2034, and the z-spread treats their flows as fixed to 2039, so it also pays for the call option Brightcup holds.`,
        `Downgrade: at a yield of ${pc(NOTES.reofferYield)}% + ${pc(gap)}% = ${pc(yDown)}%, the notes are worth $${pDown.toFixed(2)}, a fall of ${pc(1 - pDown / NOTES.issuePrice, 1)}%. Duration and convexity estimate it: −${st.modified.toFixed(2)} × ${pc(gap)}% + ½ × ${st.convexity.toFixed(1)} × (${pc(gap)}%)² = ${pc(approxPct, 2)}%, or $${pApprox.toFixed(2)}.`,
      ],
      answer: `Expected loss explains ${elBp.toFixed(1)} basis points of the ${zBp.toFixed(1)}-basis-point z-spread; the other ${premBp.toFixed(1)} pay for systematic default risk, downgrade risk, liquidity, taxes and the call. A downgrade to BB would cost about ${pc(1 - pDown / NOTES.issuePrice, 0)}% of the price.`,
      interpretation: 'The analyst cannot judge the notes by comparing the spread with expected loss alone: every corporate bond would look cheap. The useful comparisons are the premium with other BBB bonds of similar maturity and liquidity, and the downgrade risk the insurer can bear. Brightcup’s leverage (2.9 times EBITDA once the proceeds are spent) and its one notch of room above high yield are what the analyst watches. One more caution: the default table has whole grades only, so the expected loss here uses the BBB row for a BBB− issuer. The lowest notch of a grade usually defaults more often than the grade’s average, so the true expected loss is probably somewhat higher and the premium somewhat smaller.' },
  ],
  demo: [
    { widget: 'rs-spread', intro: 'Pick a bond and move its z-spread. Compare the exact price change with the spread-duration estimate: they agree for small moves and part for large ones.' },
    { widget: 'rs-puzzle', intro: 'Choose a rating and a recovery rate and see how much of the case’s spread expected loss explains. Lower ratings leave a smaller share to the premium.' },
  ],
  mistakes: [
    { title: 'Reading a rating as a guarantee or a probability', html: 'A rating is an agency’s opinion and a relative ranking: AAA bonds have defaulted, and two BBB bonds can carry very different risks. Use default tables for probabilities, and check the issuer yourself.' },
    { title: 'Treating the whole spread as expected loss', html: `Dividing a spread by LGD gives a risk-neutral default rate, not a forecast. Brightcup’s ${pc(N.zSpread)}% spread implies ${pc(impliedH)}% a year; the historical BBB rate is ${pc(histH, 2)}%. Forecasting losses from spreads overstates them; pricing from historical rates understates spreads.` },
    { title: 'Comparing spreads over the wrong benchmark', html: 'A ten-year bond’s spread over a two-year government yield is mostly the curve’s slope. Measure spreads against the same maturity, or better, with the z-spread over the whole spot curve.' },
    { title: 'Using a z-spread for a callable bond as pure credit', html: 'A z-spread assumes the flows are paid on schedule. For a callable bond part of it pays for the issuer’s option to call; an option-adjusted spread removes that part.' },
    { title: 'Ignoring downgrades until default', html: 'A bond loses value when its spread widens, long before any default. For investment-grade bonds, migration risk usually matters more in a given year than default.' },
  ],
  application: [
    { p: '<b>A bond portfolio manager.</b> Managers of corporate bond funds measure their credit risk as spread duration and set limits on it by sector and rating. When they expect spreads to widen, in a slowing economy for example, they shorten spread duration or move up in quality; when they expect spreads to tighten, they do the opposite. The z-spread lets them compare bonds of different maturities and coupons on one scale.' },
    { p: '<b>A pension fund or an insurer.</b> Investors with long liabilities buy corporate bonds for the premium over government bonds. Because the premium is mostly paid for risks that arrive in bad times and for illiquidity, investors who can hold bonds to maturity and do not need to sell in a crisis are natural buyers: they collect the liquidity premium without paying its cost.' },
    { p: '<b>A treasurer.</b> A company’s rating sets the spread it pays on new debt. Brightcup’s treasurer knows that a downgrade below investment grade would widen its spread by more than the gap between the two ratings’ average spreads suggests, because some of its investors would have to sell. Keeping leverage under the agency’s thresholds is part of managing the cost of capital, which F05 built from the cost of debt.' },
    { case: `The insurer’s analyst recommends buying a small position in Brightcup’s notes. Their ${premBp.toFixed(1)} basis points of premium over expected loss are in line with other BBB bonds, the insurer can hold them to maturity, and its limit on bonds one notch above high yield has room. The memo names the risk the insurer is paid for: a downgrade would cost about ${pc(1 - pDown / NOTES.issuePrice, 0)}% of the price. The last lesson of the course follows Coastline Bank as it turns home loans into bonds.` },
  ],
  summary: [
    'A credit rating is an agency’s opinion of creditworthiness on a letter scale; BBB (Baa) and above is investment grade, below it high yield.',
    `In the US, agencies register with the SEC as NRSROs; S&P, Moody’s and Fitch had ${pc(big3Share, 1)}% of NRSRO ratings outstanding at the end of 2025.`,
    'Ratings migrate: a one-year matrix gives the chances of upgrades, downgrades and default, and chaining it gives longer horizons.',
    'The nominal spread is a yield difference; the z-spread is the constant spread over the spot curve that prices the bond.',
    'Spread duration measures the price change for a change in spread: about the modified duration for a fixed-rate bond.',
    'Spreads exceed expected loss, by most for the best ratings: the credit-spread puzzle. The premium pays for systematic default risk, downgrades, liquidity, taxes and options.',
    `Brightcup’s ${pc(N.zSpread)}% z-spread (${zBp.toFixed(1)} basis points) is ${elBp.toFixed(1)} basis points of expected loss and ${premBp.toFixed(1)} of premium.`,
  ],
  glossary: [
    { term: 'Nationally recognized statistical rating organizations', def: 'Credit rating agencies registered with, and overseen by, the US Securities and Exchange Commission under Section 15E of the Securities Exchange Act of 1934. Abbreviated NRSROs.' },
    { term: 'High-yield bonds', def: 'Bonds rated below investment grade (below BBB, or Baa at Moody’s), which pay higher yields for higher credit risk; also called junk bonds or speculative-grade bonds.' },
    { term: 'Fallen angel', def: 'A bond or issuer downgraded from investment grade to high yield.' },
    { term: 'Rating migration', def: 'A change in a borrower’s credit rating over time; a migration (transition) matrix gives the probability of moving from each rating to each other rating, or to default, over a period.' },
    { term: 'Nominal spread', def: 'A bond’s yield to maturity less the yield of a government bond of the same maturity.' },
    { term: 'Credit-spread puzzle', def: 'The finding that corporate bond spreads, especially for investment-grade bonds, are much wider than expected default losses alone would justify.' },
  ],
  references: [
    { text: 'US Securities and Exchange Commission. “Learn More About NRSROs”. Office of Credit Ratings.', url: 'https://www.sec.gov/ocr/ocr-learn-nrsros', checked: '2026-12-18' },
    { text: 'US Securities and Exchange Commission. “Current NRSROs”. Office of Credit Ratings.', url: 'https://www.sec.gov/ocr/ocr-current-nrsros', checked: '2026-12-18' },
    { text: 'US Securities and Exchange Commission. “Nationally Recognized Statistical Rating Organizations (NRSROs)”: number of outstanding credit ratings by NRSRO, 31 December 2025.', url: 'https://www.sec.gov/data-research/statistics-data-visualizations/nationally-recognized-statistical-rating-organizations-nrsros', checked: '2026-12-18' },
    { text: 'Dahlquist, J. &amp; Knight, R. (2022). <i>Principles of Finance</i>, section 10.4, “Risks of Interest Rates and Default”. OpenStax.', url: 'https://openstax.org/books/principles-finance/pages/10-4-risks-of-interest-rates-and-default', checked: '2026-12-18' },
    { text: 'Elton, E. J., Gruber, M. J., Agrawal, D. &amp; Mann, C. (2001). Explaining the rate spread on corporate bonds. <i>Journal of Finance</i>, 56(1), 247–277.', url: 'https://ideas.repec.org/a/bla/jfinan/v56y2001i1p247-277.html', checked: '2026-12-18' },
    { text: 'Huang, J.-Z. &amp; Huang, M. (2012). How much of the corporate-Treasury yield spread is due to credit risk? <i>Review of Asset Pricing Studies</i>, 2(2), 153–202.', url: 'https://ideas.repec.org/a/oup/rasset/v2y2012i2p153-202..html', checked: '2026-12-18' },
  ],
  checks: [
    { what: 'Issue price', value: NOTES.issuePrice, shown: 99.268, tol: 0.0005 },
    { what: 'Re-offer yield', value: NOTES.reofferYield * 100, shown: 6.35 },
    { what: 'Spread over 10y par', value: (NOTES.reofferYield - CURVE.par[9]) * 100, shown: 1.52 },
    { what: 'Model price', value: NC.model.price, shown: 109.04 },
    { what: 'S&P ratings', value: SEC.sp, shown: 1077798 },
    { what: 'Moody’s ratings', value: SEC.moodys, shown: 684055 },
    { what: 'Fitch ratings', value: SEC.fitch, shown: 274291 },
    { what: 'Total ratings (SEC table rows add up)', value: 8385 + 73491 + 451 + 14348 + 274291 + 2308 + 5361 + 52055 + 684055 + 1077798, shown: 2192543 },
    { what: 'Big three', value: 1077798 + 684055 + 274291, shown: 2036144 },
    { what: 'Big three share', value: big3Share * 100, shown: 92.9, tol: 0.05 },
    { what: 'BBB stay', value: M[3][3] * 100, shown: 90.90 },
    { what: 'BBB up', value: (M[3][0] + M[3][1] + M[3][2]) * 100, shown: 4.02 },
    { what: 'BBB to high yield', value: (M[3][4] + M[3][5] + M[3][6]) * 100, shown: 4.90 },
    { what: 'BBB to BB', value: M[3][4] * 100, shown: 4.00 },
    { what: 'BBB to B', value: M[3][5] * 100, shown: 0.70 },
    { what: 'BBB to CCC', value: M[3][6] * 100, shown: 0.20 },
    { what: 'BBB to AAA', value: M[3][0] * 100, shown: 0.02 },
    { what: 'BBB to AA', value: M[3][1] * 100, shown: 0.20 },
    { what: 'BBB to A', value: M[3][2] * 100, shown: 3.80 },
    { what: 'BBB default', value: M[3][7] * 100, shown: 0.18 },
    { what: 'Row sums to 100', value: M[3].reduce((s, x) => s + x, 0) * 100, shown: 100.00 },
    { what: 'Downgrade vs default ratio', value: hyB / defB, shown: 27, tol: 0.5 },
    { what: 'High yield after 2 years', value: hy2 * 100, shown: 9.02, tol: 0.005 },
    { what: 'Westmere price', value: BOND.westmere.price, shown: 97.67 },
    { what: 'Skyharbor price', value: BOND.skyharbor.price, shown: 98.26 },
    { what: 'Kestrel price', value: BOND.kestrel.price, shown: 98.13 },
    { what: 'Westmere yield', value: (CURVE.par[7] + SPREADS.A) * 100, shown: 5.62 },
    { what: 'Skyharbor yield', value: (CURVE.par[5] + SPREADS.BB) * 100, shown: 7.37 },
    { what: 'Kestrel yield', value: (CURVE.par[4] + SPREADS.B) * 100, shown: 8.98 },
    { what: 'Westmere nominal', value: SPREADS.A * 1e4, shown: 90 },
    { what: 'Skyharbor nominal', value: SPREADS.BB * 1e4, shown: 280 },
    { what: 'Kestrel nominal', value: SPREADS.B * 1e4, shown: 450 },
    { what: 'Westmere z', value: FI.zSpread({ flows: BOND.westmere.flows, spots: SPOTS, price: BOND.westmere.price }) * 1e4, shown: 90.6, tol: 0.05 },
    { what: 'Skyharbor z', value: FI.zSpread({ flows: BOND.skyharbor.flows, spots: SPOTS, price: BOND.skyharbor.price }) * 1e4, shown: 281.5, tol: 0.05 },
    { what: 'Kestrel z', value: kz * 1e4, shown: 451.8, tol: 0.05 },
    { what: 'Kestrel spread duration', value: kSD, shown: 3.91 },
    { what: 'Kestrel modified duration close', value: D.bonds.kestrel.modified, shown: 3.92 },
    { what: 'Estimate', value: kSD * 0.01 * K.price, shown: 3.84 },
    { what: 'Price at +100bp', value: kWide, shown: 94.39 },
    { what: 'Fall at +100bp', value: K.price - kWide, shown: 3.74 },
    { what: 'LGD senior unsecured', value: lgdSU * 100, shown: 60 },
    ...RATINGS.flatMap((r) => [
      { what: `${r} spread`, value: SPREADS[r] * 100, shown: +(SPREADS[r] * 100).toFixed(2) },
      { what: `${r} 5y hazard`, value: -Math.log(1 - DT[r][4]) / 5 * 100, shown: +(SV[r].hazard5 * 100).toFixed(3), tol: 0.0005 },
      { what: `${r} EL rate`, value: -Math.log(1 - DT[r][4]) / 5 * lgdSU * 100, shown: +(SV[r].lossRate * 100).toFixed(3), tol: 0.0005 },
      { what: `${r} share`, value: -Math.log(1 - DT[r][4]) / 5 * lgdSU / SPREADS[r] * 100, shown: +(SV[r].lossRate / SV[r].spread * 100).toFixed(1), tol: 0.05 },
    ]),
    { what: 'AAA share 0dp', value: SV.AAA.lossRate / SV.AAA.spread * 100, shown: 2, tol: 0.5 },
    { what: 'BBB share 0dp', value: SV.BBB.lossRate / SV.BBB.spread * 100, shown: 15, tol: 0.5 },
    { what: 'B share 0dp', value: SV.B.lossRate / SV.B.spread * 100, shown: 58, tol: 0.5 },
    { what: 'Year-1 default', value: M[3][7] * 100, shown: 0.18 },
    { what: 'Via BBB', value: 0.909 * 0.0018 * 100, shown: 0.1636, tol: 0.00005 },
    { what: 'Via BB', value: 0.04 * 0.007 * 100, shown: 0.0280, tol: 0.00005 },
    { what: 'Via B', value: 0.007 * 0.035 * 100, shown: 0.0245, tol: 0.00005 },
    { what: 'Via CCC', value: 0.002 * 0.25 * 100, shown: 0.0500, tol: 0.00005 },
    { what: 'Via upgrade', value: (0.0002 * 0 + 0.002 * 0.0002 + 0.038 * 0.0006) * 100, shown: 0.0023, tol: 0.00005 },
    { what: 'BB default rate', value: M[4][7] * 100, shown: 0.70 },
    { what: 'B default rate', value: M[5][7] * 100, shown: 3.50 },
    { what: 'CCC default rate', value: M[6][7] * 100, shown: 25.00 },
    { what: 'Year 2 total', value: yr2 * 100, shown: 0.2684, tol: 0.00005 },
    { what: 'Two-year cumulative', value: def2 * 100, shown: 0.4484, tol: 0.00005 },
    { what: 'Two-year cumulative 2dp', value: def2 * 100, shown: 0.45 },
    { what: 'Table two-year', value: DT.BBB[1] * 100, shown: 0.45 },
    { what: 'Via downgrade', value: (0.04 * 0.007 + 0.007 * 0.035 + 0.002 * 0.25) * 100, shown: 0.1025, tol: 0.00005 },
    { what: 'Via downgrade share', value: viaDown / yr2 * 100, shown: 38, tol: 0.5 },
    { what: 'Notes z', value: N.zSpread * 100, shown: 1.64 },
    { what: 'Notes model z', value: NC.modelZ * 100, shown: 0.34 },
    { what: 'Notes z bp', value: N.zSpread * 1e4, shown: 164.1, tol: 0.05 },
    { what: 'Model z bp', value: NC.modelZ * 1e4, shown: 33.5, tol: 0.05 },
    { what: 'Premium bp', value: (N.zSpread - NC.modelZ) * 1e4, shown: 130.6, tol: 0.05 },
    { what: 'Printed parts add up', value: 164.1 - 33.5, shown: 130.6, tol: 1e-9 },
    { what: 'Kestrel expected-loss z', value: kModelZ * 100, shown: 2.89 },
    { what: 'B hazard × LGD', value: B5 * 100, shown: 2.62 },
    { what: 'Premium share', value: NC.premium / N.zSpread * 100, shown: 80, tol: 0.5 },
    { what: 'Historical hazard 3dp', value: histH * 100, shown: 0.511, tol: 0.0005 },
    { what: 'Historical hazard 2dp', value: histH * 100, shown: 0.51 },
    { what: 'Implied hazard', value: N.zSpread / 0.6 * 100, shown: 2.73 },
    { what: 'Implied ÷ historical', value: impliedH / histH, shown: 5.4, tol: 0.05 },
    { what: 'BB − BBB gap', value: (SPREADS.BB - SPREADS.BBB) * 100, shown: 1.40 },
    { what: 'Downgrade yield', value: (NOTES.reofferYield + 0.014) * 100, shown: 7.75 },
    { what: 'Downgrade price', value: pDown, shown: 89.69 },
    { what: 'Downgrade fall 1dp', value: (1 - pDown / NOTES.issuePrice) * 100, shown: 9.6, tol: 0.05 },
    { what: 'Downgrade fall 0dp', value: (1 - pDown / NOTES.issuePrice) * 100, shown: 10, tol: 0.5 },
    { what: 'Modified duration', value: st.modified, shown: 7.34 },
    { what: 'Convexity', value: st.convexity, shown: 67.4, tol: 0.05 },
    { what: 'Approx change', value: (-st.modified * 0.014 + 0.5 * st.convexity * 0.014 ** 2) * 100, shown: -9.62, tol: 0.005 },
    { what: 'Approx price', value: pApprox, shown: 89.72 },
    { what: 'Brightcup leverage once spent', value: D.notes.proForma.leverageSpent, shown: 2.9, tol: 0.05 },
    { what: 'Recovery senior unsecured', value: RC.seniorUnsecured.rate * 100, shown: 40 },
  ],
};
