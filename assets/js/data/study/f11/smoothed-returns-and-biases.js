// smoothed-returns-and-biases.js — F11 · Smoothed returns, survivorship and selection bias. Content only; exercises are
// in smoothed-returns-and-biases.ex.js.
// Figures from case.js: QUARTERS and QSERIES (the SIMULATED quarterly series: Ashgrove's reported and true returns, the
// buyout portfolio's reported and true returns), SERIES (SIMULATED monthly market, REIT index and bills), SMOOTHING,
// HF_NET (SIMULATED hedge-fund net returns) and DERIVED.smoothing (reported and unsmoothed statistics; the SIMULATED
// hedge-fund database's survivorship and backfill bias). Every number is computed here and restated in `checks`.
import { QUARTERS, QSERIES, SERIES, MONTHS, SMOOTHING, ASHGROVE, HF_NET, DERIVED as D } from './case.js?v=52';
import { HF_DB_YEARS } from './data.js?v=52';
import * as AL from '../../../core/alts.js?v=52';

const f = (x, d = 1) => x.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const pc = (x, d = 1) => (x * 100).toFixed(d);
const sg = (x, d = 1) => (x < 0 ? `−${pc(-x, d)}` : pc(x, d));          // a percentage with a real minus sign
const sn = (x, d = 2) => (x < 0 ? `−${(-x).toFixed(d)}` : x.toFixed(d));   // a number with a real minus sign

const SM = D.smoothing, RE = SM.re, PE = SM.pe, SV = SM.survivorship, SF = SM.survivorshipFunds, BF = SM.backfill;
// quarterly market, REIT index and bills (compounded from the SIMULATED monthly series)
const q = (r) => QUARTERS.map((_, k) => r.slice(3 * k, 3 * k + 3).reduce((p, x) => p * (1 + x), 1) - 1);
const qMkt = q(SERIES.market), qReit = q(SERIES.reit), qBills = q(SERIES.bills);
const corr = (x, y) => { const mx = AL.mean(x), my = AL.mean(y); let sxy = 0, sx = 0, sy = 0; x.forEach((v, i) => { sxy += (v - mx) * (y[i] - my); sx += (v - mx) ** 2; sy += (y[i] - my) ** 2; }); return sxy / Math.sqrt(sx * sy); };
const qSharpe = (r, b) => (AL.mean(r) - AL.mean(b)) * 4 / (AL.sd(r) * 2);
const mktSharpe = qSharpe(qMkt, qBills), reitSharpe = qSharpe(qReit, qBills);
const reRep = QSERIES.reReported, peRep = QSERIES.peReported;
const reUns = AL.geltnerUnsmooth(reRep, SMOOTHING.re), peUns = AL.geltnerUnsmooth(peRep, SMOOTHING.pe);
const thRe = Math.sqrt((1 - SMOOTHING.re) / (1 + SMOOTHING.re)), thPe = Math.sqrt((1 - SMOOTHING.pe) / (1 + SMOOTHING.pe));
const betaRep = PE.corrMarketReported * PE.volReported / PE.volMarket, betaUns = PE.corrMarketUnsmoothed * PE.volUnsmoothed / PE.volMarket;
// the first quarter of 2020, the worst quarter in the SIMULATED series
const i20 = QUARTERS.indexOf('2020-Q1');
const c20 = { reRep: reRep[i20], rePrev: reRep[i20 - 1], reUns: reUns[i20 - 1], peRep: peRep[i20], peUns: peUns[i20 - 1], mkt: qMkt[i20], reit: qReit[i20] };
const negRep = reRep.filter((x) => x < 0).length, negUns = reUns.filter((x) => x < 0).length;
const meanUnsRe = AL.mean(reUns) * 4;
const acMkt = AL.autocorr(qMkt);
// Northfield's hedge funds: first-order autocorrelation of their SIMULATED monthly net returns
const hfAc = { saltire: AL.autocorr(HF_NET.saltire), kittiwake: AL.autocorr(HF_NET.kittiwake), meridian: AL.autocorr(HF_NET.meridian) };
const hfMaxAbs = Math.max(...Object.values(hfAc).map(Math.abs));
// bills over the database's years (2019–2028), the average of the calendar-year returns
const billsYear = (y) => { const i = MONTHS.indexOf(`${y}-01`); return SERIES.bills.slice(i, i + 12).reduce((p, x) => p * (1 + x), 1) - 1; };
const billsDb = AL.mean(HF_DB_YEARS.map(billsYear));
const totalGap = SV.live - BF.reported;
// a fictional appraised fund for the simple example: true returns, smoothed with ρ = 0.5 from a last reported 2%
const EX = { rho: 0.5, start: 0.02, trueR: [0.06, -0.04, 0.08] };
const exRep = AL.smooth(EX.trueR, EX.rho, EX.start);
const exBack = AL.geltnerUnsmooth([EX.start, ...exRep], EX.rho);

export default {
  slug: 'smoothed-returns-and-biases',
  title: 'Smoothed returns, survivorship and selection bias',
  blurb: 'Ashgrove’s property fund reports about a quarter of the volatility of listed property and a Sharpe ratio three times the market’s. Learn why appraisal and NAV returns are smooth, unsmooth them with Geltner’s method, and see how survivorship, backfill and selection flatter hedge-fund databases.',
  status: 'reviewed',
  objectives: [
    'Explain why appraisal-based and NAV-based returns are smoothed and what smoothing does to their mean, volatility, correlation and Sharpe ratio.',
    'Estimate a smoothing parameter from a return series’ first-order autocorrelation.',
    'Calculate unsmoothed returns with Geltner’s method and compare volatility, correlation, beta and Sharpe ratio before and after.',
    'Calculate survivorship and backfill bias in a fund database and distinguish them from selection bias.',
    'Evaluate a reported track record or database average for smoothing, stale prices and bias before using it in an allocation.',
  ],
  prerequisites: [
    { lesson: 'f06/measuring-risk', why: 'Volatility, annualising a standard deviation, and drawdowns.' },
    { lesson: 'f06/efficient-portfolios', why: 'The Sharpe ratio and why an optimiser favours assets with high ones.' },
    { lesson: 'f11/real-estate', why: 'Ashgrove Core Property Fund, appraisals and the listed REIT comparison.' },
    { lesson: 'f11/hedge-fund-strategies', why: 'Northfield’s three hedge funds and how each earns its return.' },
  ],
  case: 'lantern',
  concept: [
    { case: `September 2029. The chief investment officer of the Northfield University Endowment hands you, the analyst, the risk report for the investment committee. Ashgrove Core Property Fund, where Northfield has $${f(ASHGROVE.northfield, 0)} million, shows an annualised volatility of ${pc(RE.volReported)}% and a Sharpe ratio of ${f(RE.sharpeReported, 2)} since 2013. The listed REIT index, which owns similar buildings, shows ${pc(RE.volReit)}% and ${f(reitSharpe, 2)}. The committee wants to know which number to believe before it sets next year’s allocation. (Northfield, Ashgrove and every series here are fictional; the return series are SIMULATED.)` },
    { p: 'Most private assets have no market price. A property fund’s value is what its appraisers say each quarter; a buyout fund’s value is the general partner’s estimate of what its companies are worth. Returns computed from these values are reported returns, not market returns, and they behave differently. They move slowly, because an appraisal starts from the last one and the evidence it uses (recent sales of similar buildings, the multiples of comparable companies) arrives late. The result is a return series that is <b>smoothed</b>: its ups and downs are spread over several quarters.' },
    { table: {
      caption: 'Reported risk and return, quarterly data 2013–2029 (fictional; SIMULATED series)',
      head: ['Series', 'Volatility (annualised)', 'Sharpe ratio', 'Correlation with the market', 'Worst quarter'],
      rows: [
        ['Ashgrove Core Property Fund (appraisal-based)', `${pc(RE.volReported)}%`, f(RE.sharpeReported, 2), f(RE.corrMarketReported, 2), `${sg(Math.min(...reRep))}%`],
        ['Listed REIT index', `${pc(RE.volReit)}%`, f(reitSharpe, 2), f(corr(qReit, qMkt), 2), `${sg(Math.min(...qReit))}%`],
        ['Northfield’s buyout portfolio (NAV-based)', `${pc(PE.volReported)}%`, f(PE.sharpeReported, 2), f(PE.corrMarketReported, 2), `${sg(Math.min(...peRep))}%`],
        ['Public equity market', `${pc(PE.volMarket)}%`, f(mktSharpe, 2), '1.00', `${sg(Math.min(...qMkt))}%`],
      ],
      align: ['l', 'r', 'r', 'r', 'r'],
      note: 'Sharpe ratio: the mean quarterly return above one-month bills × 4, divided by the quarterly standard deviation × 2.',
    } },
    { p: `Taken at face value, private property is barely riskier than a bond fund and barely related to the stock market, and buyouts are less risky than the listed shares they are made of. Neither is plausible. A warehouse does not become half as risky because nobody sells it this quarter, and a buyout company carrying more debt than a listed peer is riskier, not safer. This lesson shows how to undo the smoothing, how much it matters for Ashgrove and for Northfield’s buyout funds, and then turns to a different set of distortions: the biases in the databases from which hedge-fund returns are usually measured.` },
  ],
  theory: [
    { h: 'Why appraisal and NAV returns are smooth' },
    { list: [
      '<b>Anchoring on the last value.</b> An appraiser updates last quarter’s value with this quarter’s evidence rather than starting afresh, partly because the evidence is thin and partly because a stable valuation is easier to defend.',
      '<b>Lagged evidence.</b> Comparable sales close months after their prices were agreed, and buyout marks lean on last quarter’s comparable-company multiples. By the time the evidence reaches the valuation, the market has moved on.',
      '<b>Infrequent valuation.</b> Many properties are valued externally only once a year and rolled forward in between; a fund’s quarterly return is then partly last year’s news.',
      '<b><g>Stale pricing</g>.</b> A hedge fund that holds thinly traded bonds or loans marks them at the last traded or quoted price. When the market falls and the asset does not trade, the mark does not fall, so the loss appears in later months.',
    ] },
    { p: `All four have the same effect on the series: this period’s reported return contains part of this period’s true return and part of earlier periods’. Returns that are close in time become alike, which is positive <g>autocorrelation</g>. Market prices of liquid assets show little: the SIMULATED market’s own quarterly returns have a first-order autocorrelation of ${sn(acMkt)}, close to zero.` },
    { h: 'A model of smoothing' },
    { p: `The simplest model, the starting point of Geltner’s (1993) method for appraisal-based property indices, makes the reported return a weighted average of the true return and the last reported return:` },
    { math: String.raw`r^{*}_t = (1-\rho)\,r_t + \rho\,r^{*}_{t-1}` },
    { p: `Here r<sub>t</sub> is the true (market) return, r*<sub>t</sub> the reported one, and ρ, between 0 and 1, the <b>smoothing parameter</b>: the weight on the past. With ρ = 0 the reported return is the true one; with ρ = ${SMOOTHING.re} only ${pc(1 - SMOOTHING.re, 0)}% of this quarter’s true return shows up this quarter, and the rest arrives over the following quarters. If the true returns are uncorrelated over time, the reported series has a first-order autocorrelation of ρ (in a long sample), which is how ρ is most often estimated in practice. That assumption is itself a judgement: Geltner’s 1993 method was designed to avoid it, because property market returns may be predictable, and it also corrects for how indices are built (temporal aggregation and the seasonal timing of reappraisals). In reality the true return is never observed; only the SIMULATED data in this lesson let you see it.` },
    { h: 'What smoothing does to the numbers' },
    { list: [
      '<b>The average return is almost unchanged.</b> Smoothing delays returns; it does not remove them. Over a long period the reported and true means are close.',
      `<b>Volatility is understated.</b> Averaging cancels part of each shock. For uncorrelated true returns the reported standard deviation is √((1 − ρ) ÷ (1 + ρ)) of the true one: ${f(thRe, 2)} at ρ = ${SMOOTHING.re}, so the reported <g>volatility</g> is half the true volatility.`,
      '<b>Correlation and beta are understated.</b> Only part of a market shock appears in the same quarter, so the contemporaneous <g>correlation coefficient</g> with listed markets, and the <g>beta</g>, look lower than they are. The rest of the co-movement hides in the lags.',
      '<b>The <g>Sharpe ratio</g> is overstated,</b> because the same excess return is divided by a volatility that is too small, and drawdowns look shallower than an investor who had to sell would have experienced.',
    ] },
    { h: 'Unsmoothing: Geltner’s method' },
    { p: 'Solve the smoothing equation for the true return and you have the <g>Geltner unsmoothing</g> formula:' },
    { math: String.raw`r_t = \frac{r^{*}_t - \rho\,r^{*}_{t-1}}{1-\rho}` },
    { p: `Subtract the part of this quarter’s reported return that is left over from last quarter, then scale up the remainder. Each quarter needs the one before it, so the unsmoothed series has one value fewer. For Ashgrove the reported series has a first-order autocorrelation of ${f(RE.rho, 2)}, close to the ${SMOOTHING.re} with which the SIMULATED data were built, and for the buyout portfolio ${f(PE.rho, 2)}, against ${SMOOTHING.pe}. Because the data are simulated, the true returns are known and the method can be tested: unsmoothing Ashgrove with ρ = ${SMOOTHING.re} gives back the true series quarter by quarter (to the data’s rounding), with a volatility of ${pc(RE.volUnsmoothed)}%; using the estimated ${f(RE.rho, 2)} instead gives ${pc(RE.volUnsmoothedEst)}%.` },
    { table: {
      caption: 'Reported against unsmoothed, quarterly 2013–2029 (fictional; SIMULATED series)',
      head: ['Statistic', 'Ashgrove: reported', `Ashgrove: unsmoothed, ρ = ${SMOOTHING.re}`, 'Buyouts: reported', `Buyouts: unsmoothed, ρ = ${SMOOTHING.pe}`],
      rows: [
        ['First-order autocorrelation', f(RE.rho, 2), sn(AL.autocorr(reUns)), f(PE.rho, 2), sn(AL.autocorr(peUns))],
        ['Volatility (annualised)', `${pc(RE.volReported)}%`, `${pc(RE.volUnsmoothed)}%`, `${pc(PE.volReported)}%`, `${pc(PE.volUnsmoothed)}%`],
        ['Sharpe ratio', f(RE.sharpeReported, 2), f(RE.sharpeUnsmoothed, 2), f(PE.sharpeReported, 2), f(PE.sharpeUnsmoothed, 2)],
        ['Correlation with the market', f(RE.corrMarketReported, 2), f(RE.corrMarketUnsmoothed, 2), f(PE.corrMarketReported, 2), f(PE.corrMarketUnsmoothed, 2)],
        ['First quarter of 2020', `${sg(c20.reRep)}%`, `${sg(c20.reUns)}%`, `${sg(c20.peRep)}%`, `${sg(c20.peUns)}%`],
      ],
      align: ['l', 'r', 'r', 'r', 'r'],
      note: `In the first quarter of 2020 the SIMULATED market returned ${sg(c20.mkt)}% and the REIT index ${sg(c20.reit)}%.`,
    } },
    { p: `Unsmoothing roughly doubles Ashgrove’s volatility, from ${pc(RE.volReported)}% to ${pc(RE.volUnsmoothed)}% (a ratio of ${f(RE.ratio, 2)}, close to the theoretical ${f(thRe, 2)}), and halves its Sharpe ratio, from ${f(RE.sharpeReported, 2)} to ${f(RE.sharpeUnsmoothed, 2)}. Its correlation with the market rises from ${f(RE.corrMarketReported, 2)} to ${f(RE.corrMarketUnsmoothed, 2)} and with the REIT index from ${f(RE.corrReitReported, 2)} to ${f(RE.corrReitUnsmoothed, 2)}. The average return barely moves: ${pc(RE.meanReported)}% a year reported and ${pc(meanUnsRe)}% unsmoothed. Ashgrove reported ${negRep} losing quarters out of ${reRep.length}; the unsmoothed series has ${negUns} out of ${reUns.length}. Ashgrove is still less volatile than listed REITs, which carry more leverage and trade every day, but the gap is far narrower than the report suggested.` },
    { p: `The buyout portfolio’s volatility rises from ${pc(PE.volReported)}% to ${pc(PE.volUnsmoothed)}%, above the market’s ${pc(PE.volMarket)}%, and its correlation with the market from ${f(PE.corrMarketReported, 2)} to ${f(PE.corrMarketUnsmoothed, 2)}. Its beta (correlation × its volatility ÷ the market’s) rises from ${f(betaRep, 2)} to ${f(betaUns, 2)}. That is what finance theory predicts for companies bought with debt: equity in a leveraged company is riskier than the market, not half as risky.` },
    { callout: 'key', title: 'Smoothing delays returns; it does not remove risk', html: `The losses a smoothed series hides are still there; they are reported later and spread out. Ashgrove’s worst unsmoothed quarter is ${sg(Math.min(...reUns))}%; reported, it is ${sg(Math.min(...reRep))}%. Use unsmoothed volatility, correlation and beta whenever private assets sit next to listed ones in a risk model or an optimiser.` },
    { h: 'The limits of unsmoothing' },
    { list: [
      '<b>ρ is an estimate.</b> With a few dozen quarters the autocorrelation is measured with error, and a ρ that is too high produces too much volatility. Report the result for a range of ρ, not one number.',
      '<b>The model is simple.</b> Real appraisals may react to several past quarters, to the seasons of the valuation calendar, or more strongly in falling markets than in rising ones. Unsmoothing with one ρ removes first-order autocorrelation but cannot recover every pattern.',
      '<b>It fixes timing, not level.</b> If a manager’s marks are too high, unsmoothing will not lower them. That is a matter for the valuation policy, the auditor and, at the end, the cash the fund returns.',
      '<b>The unsmoothed series is noisier,</b> because dividing by 1 − ρ magnifies measurement error in each reported return.',
    ] },
    { h: 'Stale prices in hedge-fund returns' },
    { p: `Getmansky, Lo and Makarov (2004) found strong positive serial correlation in many hedge funds’ monthly returns and argued that the most likely cause is exposure to illiquid securities and the smoothing of their marks, not predictable performance. In their model the reported returns are smoother than the true ones, which understates volatility and inflates Sharpe ratios; they propose a smoothing-adjusted Sharpe ratio. The check is quick: compute the autocorrelation of a fund’s monthly returns. Northfield’s three <g>hedge fund</g> managers trade listed shares, deal stocks and futures, and their SIMULATED net returns show little: ${sn(hfAc.saltire)} for Saltire, ${sn(hfAc.kittiwake)} for Kittiwake and ${sn(hfAc.meridian)} for Meridian. A credit or distressed fund with an autocorrelation of 0.4 deserves Ashgrove’s treatment.` },
    { h: 'Biases in hedge-fund databases' },
    { p: `Hedge funds do not have to publish their returns. The databases used to measure the industry are built from what funds choose to report, and that choice biases them. Fung and Hsieh (2000) open their study by noting that the pro forma performance of a sample of funds contains biases, and that collecting data on private, often offshore funds is hard. The case includes a SIMULATED database of ${SM.dbFunds} funds with yearly net returns for ${HF_DB_YEARS[0]}–${HF_DB_YEARS.at(-1)}: ${SV.nLive} still report and ${SV.nDead} have stopped.` },
    { list: [
      `<b><g>Survivorship bias</g>.</b> Funds that close stop reporting, usually after losses, and some databases drop their histories. In the simulated database the live funds’ fund-years average ${pc(SV.live, 2)}%; the dead funds’ average ${pc(SV.dead, 2)}%; all funds together ${pc(SV.all, 2)}%. Studying only today’s funds overstates the average fund-year by ${pc(SV.bias, 2)} percentage points. Averaging each fund’s mean instead (so that short-lived funds count as much as long-lived ones), the gap is ${pc(SF.bias, 2)} points: ${pc(SF.live, 2)}% for live funds against ${pc(SF.all, 2)}% for all.`,
      `<b><g>Backfill bias</g>.</b> A fund usually joins a database after an incubation period and brings its earlier returns with it, but only if they were good. The database’s ${BF.nBackfilled} backfilled fund-years average ${pc(BF.backfilled, 2)}%, against ${pc(BF.reported, 2)}% for the ${BF.nReported} years reported as they happened. Including the backfilled years raises the database average by ${pc(BF.bias, 2)} points. This is also called instant-history bias.`,
      '<b><g>Selection bias</g>.</b> Reporting is voluntary, so the funds in a database are not a random sample of funds. In the simulation a fund joins only if it beat bills while it was incubated; in reality, funds that are closed to new money may stop reporting, and funds that are doing badly may never start. Selection bias is the general problem; survivorship and backfill are two particular forms.',
    ] },
    { p: `Put together, the gap between the live funds’ ${pc(SV.live, 2)}% and the ${pc(BF.reported, 2)}% of all funds’ real-time returns is ${pc(totalGap, 2)} points, against an average bills return of ${pc(billsDb, 2)}% a year over ${HF_DB_YEARS[0]}–${HF_DB_YEARS.at(-1)}. Malkiel and Saha (2005) reached the real-world version of this conclusion: correcting for backfill and survivorship bias, they found hedge funds riskier and less rewarding than commonly supposed, with a very wide dispersion of returns between funds.` },
    { callout: 'warn', title: 'Biases add up, and they do not wash out with more data', html: 'A larger database with the same reporting rules has the same biases. Ask how the average was built: which funds, which years, whether dead funds were kept, and whether returns before the listing date were included.' },
  ],
  formulas: [
    { id: 'sb-smoothing', name: 'Smoothed (reported) return',
      tex: String.raw`r^{*}_t = (1-\rho)\,r_t + \rho\,r^{*}_{t-1}`,
      where: [[String.raw`r^{*}_t`, 'Reported (appraisal- or NAV-based) return in period t', '%'], [String.raw`r_t`, 'True (market) return in period t', '%'], [String.raw`\rho`, 'Smoothing parameter, the weight on last period’s reported return', '0 to 1']],
      assumptions: 'A first-order (AR(1)) smoothing process with a constant ρ. If the true returns are uncorrelated, ρ equals the reported series’ first-order autocorrelation.' },
    { id: 'sb-geltner', name: 'Geltner unsmoothing',
      tex: String.raw`r_t = \frac{r^{*}_t - \rho\,r^{*}_{t-1}}{1-\rho}`,
      where: [[String.raw`r_t`, 'Unsmoothed return in period t', '%'], [String.raw`r^{*}_t,\ r^{*}_{t-1}`, 'Reported returns this period and last period', '%'], [String.raw`\rho`, 'Smoothing parameter, usually estimated by the first-order autocorrelation', '0 to 1']],
      assumptions: 'The smoothing model holds with the ρ used; the unsmoothed series has one value fewer than the reported series.' },
    { id: 'sb-volratio', name: 'How much smoothing hides',
      tex: String.raw`\frac{\sigma^{*}}{\sigma} = \sqrt{\frac{1-\rho}{1+\rho}}`,
      where: [[String.raw`\sigma^{*}`, 'Standard deviation of the reported returns', '%'], [String.raw`\sigma`, 'Standard deviation of the true returns', '%'], [String.raw`\rho`, 'Smoothing parameter', '0 to 1']],
      assumptions: 'True returns uncorrelated over time and AR(1) smoothing; a long series.' },
    { id: 'sb-survivorship', name: 'Survivorship bias',
      tex: String.raw`\text{bias} = \bar r_{\text{live}} - \bar r_{\text{all}}`,
      where: [[String.raw`\bar r_{\text{live}}`, 'Average return of the funds still reporting', '%'], [String.raw`\bar r_{\text{all}}`, 'Average return of all funds, live and dead', '%']],
      assumptions: 'The averages can weight every fund-year equally (pooled) or every fund equally; say which.' },
  ],
  examples: [
    { level: 'simple', title: 'Smoothing three quarters and undoing it', fictional: true,
      setup: `A fictional property fund’s true quarterly returns are ${EX.trueR.map((x) => `${sg(x, 0)}%`).join(', ')}. Its appraisers smooth with ρ = ${EX.rho}, and last quarter it reported ${pc(EX.start, 0)}%. What does it report, and does Geltner’s formula give the true returns back?`,
      steps: [
        `Quarter 1: r* = ${1 - EX.rho} × ${pc(EX.trueR[0], 0)}% + ${EX.rho} × ${pc(EX.start, 0)}% = ${pc(exRep[0], 0)}%.`,
        `Quarter 2: r* = ${1 - EX.rho} × (${sg(EX.trueR[1], 0)}%) + ${EX.rho} × ${pc(exRep[0], 0)}% = ${pc(exRep[1], 0)}%. Quarter 3: r* = ${1 - EX.rho} × ${pc(EX.trueR[2], 0)}% + ${EX.rho} × ${pc(exRep[1], 0)}% = ${pc(exRep[2], 0)}%.`,
        `Unsmooth quarter 2: (${pc(exRep[1], 0)}% − ${EX.rho} × ${pc(exRep[0], 0)}%) ÷ ${1 - EX.rho} = ${sg(exBack[1], 0)}%; quarter 3: (${pc(exRep[2], 0)}% − ${EX.rho} × ${pc(exRep[1], 0)}%) ÷ ${1 - EX.rho} = ${pc(exBack[2], 0)}%.`,
      ],
      answer: `It reports ${exRep.map((x) => `${pc(x, 0)}%`).join(', ')}; unsmoothing gives back ${exBack.map((x) => `${sg(x, 0)}%`).join(', ')}.`,
      interpretation: `The true returns swing between ${sg(EX.trueR[1], 0)}% and ${pc(EX.trueR[2], 0)}%; the reported ones between ${pc(Math.min(...exRep), 0)}% and ${pc(Math.max(...exRep), 0)}%. The loss in quarter 2 never appears as a loss at all. With the right ρ, Geltner’s formula is exact; in practice ρ has to be estimated.` },
    { level: 'challenging', title: 'Ashgrove in the first quarter of 2020', fictional: true,
      setup: `Ashgrove reported ${pc(c20.rePrev, 2)}% for the fourth quarter of 2019 and ${sg(c20.reRep, 2)}% for the first quarter of 2020. Its reported series has a first-order autocorrelation of ${f(RE.rho, 2)}; the case’s known smoothing parameter is ${SMOOTHING.re}. Unsmooth the quarter and judge the fund’s risk.`,
      steps: [
        `With ρ = ${SMOOTHING.re}: r = (${sg(c20.reRep, 2)}% − ${SMOOTHING.re} × ${pc(c20.rePrev, 2)}%) ÷ ${f(1 - SMOOTHING.re, 1)} = ${sg(c20.reUns, 2)}%.`,
        `The same quarter, the SIMULATED REIT index returned ${sg(c20.reit, 1)}% and the market ${sg(c20.mkt, 1)}%. The unsmoothed loss is less than half the listed losses, as a lightly leveraged core fund’s should be, but it is a real loss; the reported one looks like a quiet quarter.`,
        `Across the whole series, the theory says reported volatility is √(${f(1 - SMOOTHING.re, 1)} ÷ ${f(1 + SMOOTHING.re, 1)}) = ${f(thRe, 2)} of the true. Reported ${pc(RE.volReported)}% ÷ ${f(thRe, 2)} ≈ ${pc(RE.volReported / thRe)}%; unsmoothing the series gives ${pc(RE.volUnsmoothed)}%.`,
        `The Sharpe ratio falls from ${f(RE.sharpeReported, 2)} to ${f(RE.sharpeUnsmoothed, 2)}, still above the market’s ${f(mktSharpe, 2)} in this simulated sample.`,
      ],
      answer: `The first quarter of 2020 was a ${sg(c20.reUns, 1)}% quarter, not ${sg(c20.reRep, 1)}%; Ashgrove’s volatility is about ${pc(RE.volUnsmoothed, 0)}%, not ${pc(RE.volReported, 0)}%.`,
      interpretation: 'Ashgrove remains a reasonable core holding, with a Sharpe ratio still above the market’s in this simulated sample, but it is not the near-riskless diversifier the reported numbers describe. A committee that sized it on the reported volatility would hold too much of it.' },
    { level: 'applied', title: 'A consultant’s hedge-fund average', fictional: true,
      setup: `A consultant tells Northfield’s committee that hedge funds in a database “averaged ${pc(SV.live, 1)}% a year over ${HF_DB_YEARS[0]}–${HF_DB_YEARS.at(-1)}”, using the funds reporting today. The database (SIMULATED) has ${SV.nLive} live and ${SV.nDead} dead funds and records which years were backfilled. Correct the figure.`,
      steps: [
        `Survivorship: adding back the dead funds’ years (average ${pc(SV.dead, 2)}%) lowers the pooled average from ${pc(SV.live, 2)}% to ${pc(SV.all, 2)}%, a bias of ${pc(SV.bias, 2)} points.`,
        `Backfill: the ${BF.nBackfilled} backfilled years average ${pc(BF.backfilled, 2)}%. Removing them leaves the ${BF.nReported} real-time years, averaging ${pc(BF.reported, 2)}%, a further ${pc(BF.bias, 2)} points.`,
        `Total: ${pc(SV.live, 2)}% − ${pc(BF.reported, 2)}% = ${pc(totalGap, 2)} points, against bills averaging ${pc(billsDb, 2)}% a year.`,
      ],
      answer: `About ${pc(BF.reported, 1)}% a year, not ${pc(SV.live, 1)}%: the two biases account for ${pc(totalGap, 1)} percentage points.`,
      interpretation: 'The corrected figure is still only the average fund; selection bias (funds that never joined because they did badly) means even it may be flattering. The committee should judge each manager on its own audited, real-time record, and use databases for what they can do: describe the range of outcomes, not the average.' },
  ],
  demo: [
    { widget: 'sb-ashgrove', intro: 'Choose the smoothing parameter used to unsmooth Ashgrove’s reported returns (SIMULATED). At ρ = 0 nothing changes; at the case’s 0.6 the unsmoothed series lies on the true one; push ρ higher and you add volatility that was never there.' },
    { widget: 'sb-buyouts', intro: 'The same for Northfield’s buyout portfolio’s NAV-based returns (SIMULATED). Watch the beta against the market as ρ rises.' },
  ],
  mistakes: [
    { title: 'Putting reported private returns into an optimiser', html: `An optimiser fed Ashgrove’s reported ${pc(RE.volReported)}% volatility and ${f(RE.corrMarketReported, 2)} correlation will load up on it. Unsmooth first, or the allocation reflects the appraisal process, not the asset.` },
    { title: 'Thinking smoothing changes the return', html: 'Smoothing moves returns between quarters; over a long period the average is almost unchanged. It is the risk statistics (volatility, correlation, beta, drawdown, Sharpe ratio) that are wrong.' },
    { title: 'Unsmoothing with one unchecked ρ', html: 'The autocorrelation is an estimate. Show the results for a range of ρ, and do not treat a negative or tiny autocorrelation in a short series as proof that there is no smoothing.' },
    { title: 'Trusting a database average', html: `Live-fund averages ignore the funds that closed and include returns from before funds chose to report. In the simulated database the two biases add ${pc(totalGap, 2)} points a year.` },
    { title: 'Confusing smoothing with skill', html: 'A steady, autocorrelated return stream from a fund holding illiquid assets is more likely stale marks than a manager who never has a bad month. Steadiness is a question for operational due diligence, not a reason to invest.' },
  ],
  application: [
    { p: '<b>Risk budgets and policy portfolios.</b> Endowments, pension funds and their consultants routinely unsmooth private-asset returns, or use a listed proxy with an adjustment, before estimating the volatility of a policy portfolio. The next lesson does this for Northfield’s allocation.' },
    { p: '<b>Private and listed side by side.</b> The listed REIT index and a core property fund own similar buildings, but one is priced every second and the other appraised every quarter. Comparing them only after unsmoothing separates what differs (leverage, sector mix, liquidity) from what merely looks different. The real-estate lesson discusses the gap between listed and appraisal returns.' },
    { p: '<b>Manager selection.</b> A track record with high autocorrelation, few losing months and a Sharpe ratio far above its peers’ is a prompt for questions about pricing: who values the hard-to-price positions, how often, and against what evidence.' },
    { p: '<b>Industry statistics.</b> Every published average for hedge funds, private equity or venture capital comes from a dataset that someone had to collect. Before quoting one, ask who reported, who dropped out, and whether returns were added after the fact.' },
    { case: `Your note to the committee: use Ashgrove’s unsmoothed volatility of about ${pc(RE.volUnsmoothed, 0)}% and the buyout portfolio’s ${pc(PE.volUnsmoothed, 0)}% (beta ${f(betaUns, 1)}) in the risk model, not the reported ${pc(RE.volReported, 0)}% and ${pc(PE.volReported, 0)}%; Northfield’s hedge funds show no sign of stale pricing; and any database average quoted by a consultant should be restated without survivorship and backfill, which together add about ${pc(totalGap, 0)} points a year in the simulated universe.` },
  ],
  summary: [
    'Appraisal- and NAV-based returns are smoothed: each reported return mixes this period’s true return with earlier ones, which shows up as positive first-order autocorrelation.',
    'Smoothing leaves the average return about the same but understates volatility, correlation and beta and overstates the Sharpe ratio; with AR(1) smoothing, reported volatility is √((1 − ρ) ÷ (1 + ρ)) of the true.',
    'Geltner unsmoothing: r = (r*ₜ − ρ r*ₜ₋₁) ÷ (1 − ρ), with ρ usually estimated by the first-order autocorrelation.',
    `Unsmoothing Ashgrove doubles its volatility (${pc(RE.volReported)}% to ${pc(RE.volUnsmoothed)}%) and halves its Sharpe ratio; the buyout portfolio’s volatility rises above the market’s and its beta from ${f(betaRep, 2)} to ${f(betaUns, 2)}.`,
    'Stale prices in illiquid hedge-fund holdings smooth returns in the same way; a fund’s monthly autocorrelation is the first check.',
    `Fund databases suffer survivorship bias (dead funds missing), backfill bias (good pre-listing returns added) and selection bias (voluntary reporting); in the simulated database the first two add ${pc(totalGap, 2)} points a year.`,
  ],
  glossary: [
    { term: 'Appraisal smoothing', def: 'The tendency of returns computed from appraised or estimated values, such as a property fund’s or a private-equity fund’s, to spread market moves over several periods, because each valuation leans on the last one and on lagged evidence.' },
    { term: 'Geltner unsmoothing', def: 'A method for recovering market returns from a smoothed return series: r = (r*ₜ − ρ r*ₜ₋₁) ÷ (1 − ρ), where r* is the reported return and ρ the smoothing parameter, usually estimated by the series’ first-order autocorrelation.' },
    { term: 'Stale pricing', def: 'Valuing an asset that has not traded recently at its last traded or quoted price, so that its reported value lags the market and its returns appear smoother than they are.' },
    { term: 'Backfill bias', def: 'The overstatement of a fund database’s average return caused by adding a fund’s earlier returns when it joins, which funds tend to do only after a good start. Also called instant-history bias.' },
    { term: 'Autocorrelation', def: 'The correlation of a series with itself shifted by one or more periods; in regression, the tendency of residuals that are close in time to be alike.' },
    { term: 'Survivorship bias', def: 'Systematic error from studying only the people or things that passed some filter, such as current customers, while those that dropped out are invisible.' },
    { term: 'Selection bias', def: 'Systematic error that arises when the rows in the data were chosen by a process related to the variables being studied, creating or distorting associations.' },
  ],
  references: [
    { text: 'Geltner, D. (1993). “Estimating Market Values from Appraised Values without Assuming an Efficient Market”. <i>Journal of Real Estate Research</i>, 8(3), 325–346 (abstract page, RePEc).', url: 'https://ideas.repec.org/a/jre/issued/v8n31993p325-346.html', checked: '2026-12-19' },
    { text: 'Getmansky, M., Lo, A. W. &amp; Makarov, I. (2004). “An Econometric Model of Serial Correlation and Illiquidity in Hedge-Fund Returns”. <i>Journal of Financial Economics</i>, 74, 529–609 (author’s page with abstract).', url: 'https://web.mit.edu/Alo/www/Papers/serialhf.html', checked: '2026-12-19' },
    { text: 'Malkiel, B. G. &amp; Saha, A. (2005). “Hedge Funds: Risk and Return”. <i>Financial Analysts Journal</i>, 61(6), 80–88 (abstract page, RePEc).', url: 'https://ideas.repec.org/a/taf/ufajxx/v61y2005i6p80-88.html', checked: '2026-12-19' },
    { text: 'Fung, W. &amp; Hsieh, D. A. (2000). “Performance Characteristics of Hedge Funds and Commodity Funds: Natural vs. Spurious Biases”. <i>Journal of Financial and Quantitative Analysis</i>, 35(3), 291–307 (abstract page, RePEc).', url: 'https://ideas.repec.org/a/cup/jfinqa/v35y2000i03p291-307_00.html', checked: '2026-12-19' },
  ],
  checks: [
    // concept table
    { what: 'Ashgrove reported vol, %', value: AL.sd(QSERIES.reReported) * 2 * 100, shown: 5.1, tol: 0.05 },
    { what: 'Ashgrove reported Sharpe', value: RE.sharpeReported, shown: 1.54, tol: 0.005 },
    { what: 'REIT vol, %', value: AL.sd(qReit) * 2 * 100, shown: 19.1, tol: 0.05 },
    { what: 'REIT Sharpe', value: (AL.mean(qReit) - AL.mean(qBills)) * 4 / (AL.sd(qReit) * 2), shown: 0.34, tol: 0.005 },
    { what: 'Ashgrove reported corr market', value: corr(QSERIES.reReported, qMkt), shown: 0.31, tol: 0.005 },
    { what: 'REIT corr market', value: corr(qReit, qMkt), shown: 0.74, tol: 0.005 },
    { what: 'Ashgrove worst reported quarter, %', value: Math.min(...QSERIES.reReported) * 100, shown: -2.2, tol: 0.05 },
    { what: 'REIT worst quarter, %', value: Math.min(...qReit) * 100, shown: -21.6, tol: 0.05 },
    { what: 'buyouts reported vol, %', value: AL.sd(QSERIES.peReported) * 2 * 100, shown: 12.4, tol: 0.05 },
    { what: 'buyouts reported Sharpe', value: (AL.mean(QSERIES.peReported) - AL.mean(qBills)) * 4 / (AL.sd(QSERIES.peReported) * 2), shown: 1.17, tol: 0.005 },
    { what: 'buyouts reported corr market', value: corr(QSERIES.peReported, qMkt), shown: 0.83, tol: 0.005 },
    { what: 'buyouts worst reported quarter, %', value: Math.min(...QSERIES.peReported) * 100, shown: -12.3, tol: 0.05 },
    { what: 'market vol, %', value: AL.sd(qMkt) * 2 * 100, shown: 17.8, tol: 0.05 },
    { what: 'market Sharpe', value: mktSharpe, shown: 0.48, tol: 0.005 },
    { what: 'market worst quarter, %', value: Math.min(...qMkt) * 100, shown: -24.6, tol: 0.05 },
    { what: 'Ashgrove holding, $m', value: ASHGROVE.northfield, shown: 150, tol: 0 },
    // theory
    { what: 'share of true return shown this quarter at 0.6, %', value: (1 - 0.6) * 100, shown: 40, tol: 0 },
    { what: 'theory ratio at 0.6', value: Math.sqrt(0.4 / 1.6), shown: 0.50, tol: 0.005 },
    { what: 'Ashgrove autocorrelation', value: AL.autocorr(QSERIES.reReported), shown: 0.61, tol: 0.005 },
    { what: 'buyouts autocorrelation', value: AL.autocorr(QSERIES.peReported), shown: 0.44, tol: 0.005 },
    { what: 'Ashgrove unsmoothed vol (0.6), %', value: AL.sd(AL.geltnerUnsmooth(QSERIES.reReported, 0.6)) * 2 * 100, shown: 10.0, tol: 0.05 },
    { what: 'Ashgrove true vol over the same 65 quarters equals the unsmoothed, %', value: AL.sd(QSERIES.reTrue.slice(1)) * 2 * 100, shown: 10.0, tol: 0.05 },
    { what: 'market quarterly autocorrelation', value: AL.autocorr(qMkt), shown: -0.12, tol: 0.005 },
    { what: 'Ashgrove unsmoothed vol (estimated ρ), %', value: AL.sd(AL.geltnerUnsmooth(QSERIES.reReported, AL.autocorr(QSERIES.reReported))) * 2 * 100, shown: 10.3, tol: 0.05 },
    { what: 'Ashgrove unsmoothed autocorrelation', value: AL.autocorr(AL.geltnerUnsmooth(QSERIES.reReported, 0.6)), shown: -0.02, tol: 0.005 },
    { what: 'buyouts unsmoothed autocorrelation', value: AL.autocorr(AL.geltnerUnsmooth(QSERIES.peReported, 0.5)), shown: -0.07, tol: 0.005 },
    { what: 'buyouts unsmoothed vol, %', value: AL.sd(AL.geltnerUnsmooth(QSERIES.peReported, 0.5)) * 2 * 100, shown: 22.5, tol: 0.05 },
    { what: 'Ashgrove unsmoothed Sharpe', value: (AL.mean(reUns) - AL.mean(qBills.slice(1))) * 4 / (AL.sd(reUns) * 2), shown: 0.83, tol: 0.005 },
    { what: 'buyouts unsmoothed Sharpe', value: (AL.mean(peUns) - AL.mean(qBills.slice(1))) * 4 / (AL.sd(peUns) * 2), shown: 0.68, tol: 0.005 },
    { what: 'Ashgrove unsmoothed corr market', value: corr(reUns, qMkt.slice(1)), shown: 0.59, tol: 0.005 },
    { what: 'buyouts unsmoothed corr market', value: corr(peUns, qMkt.slice(1)), shown: 0.95, tol: 0.005 },
    { what: 'Ashgrove 2020-Q1 reported, %', value: QSERIES.reReported[QUARTERS.indexOf('2020-Q1')] * 100, shown: -2.2, tol: 0.05 },
    { what: 'Ashgrove 2020-Q1 reported (2 dp), %', value: c20.reRep * 100, shown: -2.18, tol: 0.005 },
    { what: 'Ashgrove 2019-Q4 reported, %', value: QSERIES.reReported[QUARTERS.indexOf('2019-Q4')] * 100, shown: 2.81, tol: 0.005 },
    { what: 'Ashgrove 2020-Q1 unsmoothed, %', value: (c20.reRep - 0.6 * c20.rePrev) / 0.4 * 100, shown: -9.65, tol: 0.005 },
    { what: 'buyouts 2020-Q1 reported, %', value: QSERIES.peReported[i20] * 100, shown: -11.8, tol: 0.05 },
    { what: 'buyouts 2020-Q1 unsmoothed, %', value: (QSERIES.peReported[i20] - 0.5 * QSERIES.peReported[i20 - 1]) / 0.5 * 100, shown: -27.6, tol: 0.05 },
    { what: 'market 2020-Q1, %', value: SERIES.market.slice(3 * i20, 3 * i20 + 3).reduce((p, x) => p * (1 + x), 1) * 100 - 100, shown: -24.6, tol: 0.05 },
    { what: 'REIT 2020-Q1, %', value: SERIES.reit.slice(3 * i20, 3 * i20 + 3).reduce((p, x) => p * (1 + x), 1) * 100 - 100, shown: -21.6, tol: 0.05 },
    { what: 'Ashgrove vol ratio', value: RE.volReported / RE.volUnsmoothed, shown: 0.51, tol: 0.005 },
    { what: 'Ashgrove corr REIT reported', value: corr(QSERIES.reReported, qReit), shown: 0.53, tol: 0.005 },
    { what: 'Ashgrove corr REIT unsmoothed', value: corr(reUns, qReit.slice(1)), shown: 0.71, tol: 0.005 },
    { what: 'Ashgrove mean reported, %', value: AL.mean(QSERIES.reReported) * 400, shown: 10.1, tol: 0.05 },
    { what: 'Ashgrove mean unsmoothed, %', value: AL.mean(reUns) * 400, shown: 10.5, tol: 0.05 },
    { what: 'Ashgrove losing quarters reported', value: QSERIES.reReported.filter((x) => x < 0).length, shown: 12, tol: 0 },
    { what: 'quarters reported', value: QUARTERS.length, shown: 66, tol: 0 },
    { what: 'Ashgrove losing quarters unsmoothed', value: reUns.filter((x) => x < 0).length, shown: 17, tol: 0 },
    { what: 'buyouts beta reported', value: corr(QSERIES.peReported, qMkt) * AL.sd(QSERIES.peReported) / AL.sd(qMkt), shown: 0.58, tol: 0.005 },
    { what: 'buyouts beta unsmoothed', value: corr(peUns, qMkt.slice(1)) * AL.sd(peUns) / AL.sd(qMkt), shown: 1.20, tol: 0.005 },
    { what: 'Ashgrove worst unsmoothed quarter, %', value: Math.min(...AL.geltnerUnsmooth(QSERIES.reReported, 0.6)) * 100, shown: -9.7, tol: 0.05 },
    { what: 'Ashgrove 2020-Q1 unsmoothed loss less than half the REIT loss', value: c20.reUns / c20.reit < 0.5 ? 1 : 0, shown: 1, tol: 0 },
    { what: 'Saltire autocorrelation', value: AL.autocorr(HF_NET.saltire), shown: -0.11, tol: 0.005 },
    { what: 'Kittiwake autocorrelation', value: AL.autocorr(HF_NET.kittiwake), shown: 0.06, tol: 0.005 },
    { what: 'Meridian autocorrelation', value: AL.autocorr(HF_NET.meridian), shown: -0.11, tol: 0.005 },
    { what: 'largest |autocorrelation| of the three, below 0.15', value: hfMaxAbs < 0.15 ? 1 : 0, shown: 1, tol: 0 },
    // database
    { what: 'database funds', value: SM.dbFunds, shown: 200, tol: 0 },
    { what: 'live funds', value: SV.nLive, shown: 127, tol: 0 },
    { what: 'dead funds', value: SV.nDead, shown: 73, tol: 0 },
    { what: 'live pooled mean, %', value: SV.live * 100, shown: 7.39, tol: 0.005 },
    { what: 'dead pooled mean, %', value: SV.dead * 100, shown: 3.04, tol: 0.005 },
    { what: 'all pooled mean, %', value: BF.all * 100, shown: 6.25, tol: 0.005 },
    { what: 'survivorship bias pooled, pts', value: (SV.live - BF.all) * 100, shown: 1.14, tol: 0.005 },
    { what: 'survivorship bias by fund, pts', value: (SF.live - SF.all) * 100, shown: 2.46, tol: 0.005 },
    { what: 'live by fund, %', value: SF.live * 100, shown: 7.99, tol: 0.005 },
    { what: 'all by fund, %', value: SF.all * 100, shown: 5.53, tol: 0.005 },
    { what: 'backfilled years', value: BF.nBackfilled, shown: 272, tol: 0 },
    { what: 'real-time years', value: BF.nReported, shown: 916, tol: 0 },
    { what: 'backfilled mean, %', value: BF.backfilled * 100, shown: 9.28, tol: 0.005 },
    { what: 'real-time mean, %', value: BF.reported * 100, shown: 5.35, tol: 0.005 },
    { what: 'backfill bias, pts', value: (BF.all - BF.reported) * 100, shown: 0.90, tol: 0.005 },
    { what: 'backfilled + real-time = all fund-years', value: (BF.nBackfilled * BF.backfilled + BF.nReported * BF.reported) / (BF.nBackfilled + BF.nReported) * 100, shown: 6.25, tol: 0.005 },
    { what: 'total gap, pts', value: (SV.live - BF.reported) * 100, shown: 2.04, tol: 0.005 },
    { what: 'bills average 2019–2028, %', value: billsDb * 100, shown: 3.15, tol: 0.005 },
    { what: 'consultant figure, %', value: SV.live * 100, shown: 7.4, tol: 0.05 },
    { what: 'corrected figure, %', value: BF.reported * 100, shown: 5.3, tol: 0.05 },
    // simple example
    { what: 'example q1 reported, %', value: (0.5 * 0.06 + 0.5 * 0.02) * 100, shown: 4, tol: 1e-9 },
    { what: 'example q2 reported, %', value: (0.5 * -0.04 + 0.5 * 0.04) * 100, shown: 0, tol: 1e-9 },
    { what: 'example q3 reported, %', value: (0.5 * 0.08 + 0.5 * 0) * 100, shown: 4, tol: 1e-9 },
    { what: 'example q2 unsmoothed, %', value: (0 - 0.5 * 0.04) / 0.5 * 100, shown: -4, tol: 1e-9 },
    { what: 'example q3 unsmoothed, %', value: (0.04 - 0.5 * 0) / 0.5 * 100, shown: 8, tol: 1e-9 },
    // challenging example
    { what: 'reported ÷ theory ratio, %', value: RE.volReported / 0.5 * 100, shown: 10.2, tol: 0.05 },
    // application
    { what: 'Ashgrove unsmoothed vol rounded, %', value: RE.volUnsmoothed * 100, shown: 10, tol: 0.5 },
    { what: 'buyouts unsmoothed vol rounded, %', value: PE.volUnsmoothed * 100, shown: 22, tol: 0.5 },
    { what: 'buyouts beta 1 dp', value: betaUns, shown: 1.2, tol: 0.05 },
    { what: 'Ashgrove reported vol rounded, %', value: RE.volReported * 100, shown: 5, tol: 0.5 },
    { what: 'buyouts reported vol rounded, %', value: PE.volReported * 100, shown: 12, tol: 0.5 },
    { what: 'total gap rounded, pts', value: totalGap * 100, shown: 2, tol: 0.5 },
  ],
};
