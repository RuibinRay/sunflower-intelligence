// commodities-and-infrastructure.js — F11 · Commodities and infrastructure. Content only; exercises are in
// commodities-and-infrastructure.ex.js.
// Figures from case.js: COFFEE (F08's fictional green-coffee contract: a year of quarterly rolls from 30 June 2028 and
// the curve on 30 June 2029), SEDGE_VALLEY (a fictional availability-payment hospital concession), REAL_ASSETS_HOLDINGS,
// NORTHFIELD, SERIES and MONTHS (SIMULATED monthly returns, January 2013 – June 2029), SHORT_RATE and DERIVED (coffee,
// sedgeValley, commodities). Every figure is recomputed below by hand (own decomposition, growing-annuity formula,
// correlations and yearly compounding) and restated in `checks`. The one-year commodity outlook in the applied example
// is an illustration built from the case's curve and the short rate, not a forecast. No new case facts.
import { COFFEE as CF, SEDGE_VALLEY as SV, REAL_ASSETS_HOLDINGS as RAH, NORTHFIELD, SERIES, MONTHS, SHORT_RATE, DERIVED as D } from './case.js?v=50';
import * as AL from '../../../core/alts.js?v=50';

const f0 = (x) => x.toLocaleString('en-US', { maximumFractionDigits: 0 });
const f1 = (x) => x.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const f2 = (x) => x.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const pc = (x, d = 1) => `${x < 0 ? '−' : ''}${Math.abs(x * 100).toFixed(d)}`;
const sg = (x, d = 2) => `${x < 0 ? '−' : ''}${Math.abs(x).toFixed(d)}`;

const CO = D.coffee, RO = CO.roll, CM = D.commodities, SVD = D.sedgeValley;
const ra = NORTHFIELD.classes.find((c) => c.id === 'realAssets');
const raTotal = RAH.infrastructureFund.value + RAH.commodityFund.value;
const gap = (ra.policy - ra.actual) * NORTHFIELD.total;
const qLabel = ['July–September 2028', 'October–December 2028', 'January–March 2029', 'April–June 2029'];

// ---- coffee, by hand
const spots = [...CF.rolls.map((r) => r.spot), CF.spotEnd];
const rowsI = CF.rolls.map((r, k) => { const s = spots[k + 1] / r.spot - 1, roll = r.spot / r.next - 1, ex = spots[k + 1] / r.next - 1, col = (1 + CO.collateralRates[k]) ** 0.25 - 1; return { s, roll, ex, col, tot: ex + col }; });
const compI = (key) => rowsI.reduce((g, r) => g * (1 + r[key]), 1) - 1;
const spotI = CF.spotEnd / CF.rolls[0].spot - 1, rollI = compI('roll'), colI = compI('col'), totI = compI('tot'), exI = compI('ex');
const curve = CF.curve, dec = curve[2], mar = curve[3];
const wholeRollI = (curve[0].price / mar.price) ** (1 / mar.T) - 1;
const fullCarryI = (curve[0].price + CF.storagePV6m) * (1 + SHORT_RATE) ** dec.T;
const contangoDecI = dec.price / curve[0].price - 1;
// the applied example: a one-year outlook built from the curve (illustration)
const outlook = { spot: 0.025, roll: wholeRollI, collateral: SHORT_RATE };
const outlookTotal = (1 + outlook.spot) * (1 + outlook.roll) - 1 + outlook.collateral; // spot × roll compounded, plus collateral

// ---- SIMULATED statistics, by hand (January 2013 – June 2029, and calendar years 2013–2028)
const mean = (a) => a.reduce((s, x) => s + x, 0) / a.length;
const sd = (a) => { const m = mean(a); return Math.sqrt(a.reduce((s, x) => s + (x - m) ** 2, 0) / (a.length - 1)); };
const corr = (a, b) => { const ma = mean(a), mb = mean(b); return a.reduce((s, x, i) => s + (x - ma) * (b[i] - mb), 0) / ((a.length - 1) * sd(a) * sd(b)); };
const geoYear = (a) => a.reduce((p, x) => p * (1 + x), 1) ** (12 / a.length) - 1;
const yearsOf = (a) => Array.from({ length: 16 }, (_, y) => a.slice(12 * y, 12 * y + 12).reduce((p, x) => p * (1 + x), 1) - 1);
const yC = yearsOf(SERIES.commodity), yI = yearsOf(SERIES.inflation), yM = yearsOf(SERIES.market), yB = yearsOf(SERIES.bonds);
const firstYear = +MONTHS[0].slice(0, 4), lastFull = firstYear + 15;
const y21 = 2021 - firstYear, y22 = 2022 - firstYear;
const statI = Object.fromEntries(['commodity', 'market', 'bonds', 'reit', 'bills'].map((k) => [k, { mean: geoYear(SERIES[k]), vol: sd(SERIES[k]) * Math.sqrt(12) }]));
const corrMktI = corr(SERIES.commodity, SERIES.market), corrInflI = corr(yC, yI), corrBondInflI = corr(yB, yI), corrMktInflI = corr(yM, yI);

// ---- Sedge Valley, by the growing-annuity formula (payment and cost both indexed, so the net flow grows at g)
const net0 = SV.payment - SV.opex;
const gaPV = (c, r, g, n) => c / (r - g) * (1 - ((1 + g) / (1 + r)) ** n);
const svI = gaPV(net0, SV.rate, SV.indexation, SV.years), sv8I = gaPV(net0, SV.rate + 0.01, SV.indexation, SV.years);
const svFlatI = net0 / SV.rate * (1 - (1 + SV.rate) ** -SV.years);
const eq7 = svI - SV.debt, eq8 = sv8I - SV.debt;
const durI = (gaPV(net0, SV.rate - 0.0001, SV.indexation, SV.years) - gaPV(net0, SV.rate + 0.0001, SV.indexation, SV.years)) / (0.0002 * svI);

export default {
  slug: 'commodities-and-infrastructure',
  title: 'Commodities and infrastructure',
  blurb: 'Two real assets that are meant to protect an endowment against inflation, for very different reasons. Take a rolled coffee futures position apart into spot, roll and collateral returns, see why contango costs a long investor money, weigh the evidence on commodities as an inflation hedge, and value a hospital concession whose payments rise with inflation.',
  status: 'reviewed',
  objectives: [
    'Explain how a fully collateralised commodity futures position earns its return, and calculate its spot, roll and collateral components.',
    'Explain why contango produces a negative roll yield and backwardation a positive one, using a futures curve.',
    'Evaluate the evidence on commodities as a diversifier and an inflation hedge.',
    'Describe how infrastructure assets earn their cash flows (availability payments, regulation, contracts or demand) and what makes them sensitive to interest rates and inflation.',
    'Calculate the value of an infrastructure concession, and of the equity in it, by discounting its indexed cash flows.',
  ],
  prerequisites: [
    { lesson: 'f08/forwards-and-futures', why: 'Commodity investors hold futures: you need marking to market, margin and how a futures price converges to the spot price.' },
    { lesson: 'f08/pricing-by-no-arbitrage', why: 'The cost of carry, contango, backwardation and convenience yield explain the shape of the coffee curve.' },
    { lesson: 'f04/perpetuities-and-growth', why: 'An infrastructure concession is valued as a growing annuity.' },
  ],
  case: 'lantern',
  concept: [
    { case: `On 30 June 2029 the Northfield University Endowment held $${f0(raTotal)} million of real assets, ${pc(ra.actual, 0)}% of the fund against a ${pc(ra.policy, 0)}% policy weight: $${f0(RAH.infrastructureFund.value)} million in ${RAH.infrastructureFund.name.replace(/ \(.*\)/, '')}, which owns the ${SV.name} among nine assets, and $${f0(RAH.commodityFund.value)} million in the ${RAH.commodityFund.name}. To reach the target the endowment would add about $${f0(gap)} million. The investment committee asks where it should go, and whether either asset really protects the endowment against inflation, its stated reason for owning them. (Northfield, the funds, the concession and the coffee contract are fictional; the index returns are SIMULATED.)` },
    { h: 'How investors own commodities' },
    { p: `Few investors buy barrels of oil or tonnes of coffee: storing, insuring and transporting them is expensive. Instead they buy <g>futures contracts</g>, and since a futures contract costs nothing to enter (apart from margin), they put the full value of the position, the notional, in Treasury bills as <g>collateral</g>. This is a fully collateralised futures position: $1 invested buys $1 of commodity exposure with no leverage. When a contract approaches delivery the investor sells it and buys the next one, rolling the position forward. A <g>commodity index</g> such as the (fictional) ${RAH.commodityFund.name.replace(' Fund', '')} does this mechanically for a basket of commodities.` },
    { p: 'The return on such a position comes from three sources:' },
    { define: [
      ['Spot return', 'The change in the commodity’s spot price. This is what most people mean by “the price of coffee went up”.'],
      ['<g>Roll yield</g>', 'The gain or loss from buying a futures contract at a price different from the spot price and holding it as it converges towards the spot price at delivery (F08). If the futures price is below spot (<g>backwardation</g>), the contract rises towards spot even when spot is unchanged: a positive roll yield. If it is above spot (<g>contango</g>), it falls towards spot: a negative roll yield.'],
      ['<g>Collateral return</g>', 'The interest earned on the bills held as collateral.'],
    ] },
    { p: `Over one period, (1 + spot return) × (1 + roll yield) − 1 is the futures position’s excess return, and adding the collateral return gives the total. The roll yield is the curve’s shape seen from an investor’s side. In F08 a commodity’s futures price is the spot price carried forward at the <g>cost of carry</g> (interest plus storage) less any <g>convenience yield</g>. When storage is plentiful, prices are near full carry and in contango, so a long investor pays roughly the cost of carry through the roll; when stocks are short, the convenience yield pushes prices into backwardation and the long investor is paid for providing insurance against a shortage.` },
  ],
  theory: [
    { h: 'A year of rolling coffee futures' },
    { p: `Take F08’s ${CF.contract}, each contract for ${f0(CF.size)} kg of standard-grade green coffee. An investor buys the contract expiring in three months on 30 June 2028, holds it to the next roll date, and rolls into the next contract each quarter, with the notional in bills. The table decomposes each quarter’s return (prices in $ a kg).` },
    { table: {
      caption: 'A long, fully collateralised position in green-coffee futures, rolled quarterly (fictional prices; bill returns SIMULATED)',
      head: ['Quarter', 'Spot at start', 'Futures bought', 'Spot return', 'Roll yield', 'Collateral', 'Total'],
      rows: CF.rolls.map((r, k) => [qLabel[k], f2(r.spot), f2(r.next), `${pc(RO.rows[k].spot, 2)}%`, `${pc(RO.rows[k].roll, 2)}%`, `${pc(RO.rows[k].collateral, 2)}%`, `${pc(RO.rows[k].total, 2)}%`]),
      foot: [['The year (compounded)', f2(CF.rolls[0].spot), `spot at end ${f2(CF.spotEnd)}`, `${pc(RO.spot, 2)}%`, `${pc(RO.roll, 2)}%`, `${pc(RO.collateral, 2)}%`, `${pc(RO.total, 2)}%`]],
      note: `Each quarter, the contract bought at the start is assumed to converge to the next quarter’s spot price. Roll yield = spot at start ÷ futures bought − 1. The year’s components do not add exactly to the total: the cross terms come to ${pc(RO.interaction, 3)}%.`,
      align: ['l', 'r', 'r', 'r', 'r', 'r', 'r'],
    } },
    { p: `Over the year the spot price fell ${pc(-RO.spot, 1)}%, from $${f2(CF.rolls[0].spot)} to $${f2(CF.spotEnd)}. The futures investor lost more: ${pc(-RO.total, 1)}% in total, even after earning ${pc(RO.collateral, 1)}% on the collateral, because the curve was in contango at every roll. Each quarter the investor paid about 9 cents a kg more than spot for a contract that then converged down towards spot, a roll yield of ${pc(RO.roll, 1)}% over the year. A buyer who simply watches the coffee price misjudges what a coffee investment earns.` },
    { p: 'A commodity index is a set of rules: which commodities it holds, how much of each, which contract months it buys and when it rolls. Each choice changes the return. Weighting by world production puts most of the money in energy; weighting equally gives coffee as much as crude oil; weighting by trading volume favours the most liquid markets. Some indices roll into contracts further out or choose the contract with the least contango, to reduce the roll cost. Two indices called “broad commodities” can therefore earn quite different returns over the same years, and a fund that tracks one inherits its rules. When you compare commodity returns, check the index methodology, just as you would check a hedge fund’s strategy before comparing its returns.' },
    { h: 'Reading the curve on 30 June 2029' },
    { table: {
      caption: 'Green-coffee futures prices on 30 June 2029 ($ a kg; fictional)',
      head: ['Contract', 'Years to delivery', 'Price', 'Roll yield a year if spot is unchanged'],
      rows: curve.map((c, i) => [c.month === 'spot' ? 'Spot' : c.month, f2(c.T), f2(c.price), i === 0 ? '' : `${pc(CO.curve.pairs[i - 1].roll, 2)}% (from the previous contract)`]),
      align: ['l', 'r', 'r', 'r'],
    } },
    { p: `The curve is still in contango: December is ${pc(CO.contangoDec, 2)}% above spot. Is that more than carry? With F08’s storage cost of $${f2(CF.storagePV6m)} a kg for six months (present value) and the ${pc(SHORT_RATE, 2)}% short rate, the full-carry price for December is ($${f2(curve[0].price)} + $${f2(CF.storagePV6m)}) × ${f4(1 + SHORT_RATE)}<sup>${f1(dec.T)}</sup> = $${f2(CO.fullCarryDec)}. The actual $${f2(dec.price)} is a cent below it: the market is close to full carry, with a small convenience yield, the sign of ample stocks. If the spot price stays at $${f2(curve[0].price)}, a long position rolled through to March 2030 loses ${pc(-CO.curve.whole, 2)}% a year to the roll: (${f2(curve[0].price)} ÷ ${f2(mar.price)})<sup>1/${f2(mar.T)}</sup> − 1.` },
    { callout: 'key', title: 'Who pays and who is paid', html: 'A long futures investor in contango pays the cost of storage and finance that someone holding the physical commodity would pay; in backwardation, the investor is paid by producers and users who want to lock in prices or secure supplies. The roll yield is not an accounting artefact: it is the price of providing or using storage and insurance.' },
    { h: 'Do commodities hedge inflation?' },
    { p: `Gorton and Rouwenhorst built an equally weighted index of commodity futures from July 1959 to March 2004. They found that fully collateralised commodity futures had earned about the same return and Sharpe ratio as US shares, that their returns were negatively correlated with those of shares and bonds, and that they were positively correlated with inflation, unexpected inflation and changes in expected inflation. Erb and Harvey were more sceptical: they found that commodity futures’ historical average returns depended heavily on how an index was weighted, that a long-only allocation is in effect a bet on the future shape of the futures curves, and that commodities were an inconsistent hedge against unexpected inflation.` },
    { p: `Northfield’s SIMULATED data, January ${firstYear} to June 2029, tell a story that fits both papers:` },
    { table: {
      caption: `Returns a year, January ${firstYear} – June 2029 (SIMULATED), and correlation with inflation (calendar years ${firstYear}–${lastFull})`,
      head: ['Index', 'Return a year', 'Volatility a year', 'Correlation with inflation'],
      rows: [['Commodity index', 'commodity', corrInflI], ['Stock market', 'market', corrMktInflI], ['Bonds', 'bonds', corrBondInflI], ['Listed REITs', 'reit', null], ['Bills', 'bills', null]].map(([name, k, c]) => [name, `${pc(CM.monthly[k].mean, 2)}%`, `${pc(CM.monthly[k].vol, 2)}%`, c === null ? '' : sg(c)]),
      note: 'Returns are compound rates a year; volatility is the monthly standard deviation × √12. Correlations with inflation use calendar-year returns and the year’s change in the price index.',
      align: ['l', 'r', 'r', 'r'],
    } },
    { p: `Over the whole period the commodity index returned only ${pc(CM.monthly.commodity.mean, 2)}% a year, barely above bills (${pc(CM.monthly.bills.mean, 2)}%), and well below shares (${pc(CM.monthly.market.mean, 2)}%). But its correlation with the stock market was low (${f2(CM.corrMarket)} on monthly returns) and its yearly returns rose with inflation (correlation ${f2(CM.corrInflationYearly)}), while bonds and shares fell with it. The test came in 2021–22, when simulated inflation reached ${pc(yI[y21], 1)}% and then ${pc(yI[y22], 1)}%. Commodities returned ${pc(yC[y21], 1)}% and ${pc(yC[y22], 1)}%; in 2022 the stock market lost ${pc(-yM[y22], 1)}%. Commodities paid off when inflation surprised, and cost the endowment return the rest of the time: insurance, not a growth asset.` },
    { h: 'Infrastructure' },
    { p: '<g>Infrastructure</g> means the physical systems an economy runs on: transport (toll roads, airports, ports), energy (power networks, pipelines, renewable generation), utilities (water, telecoms towers and fibre) and social infrastructure (hospitals, schools, prisons). The assets are long-lived, expensive to build and often natural monopolies, so their revenue is usually set by a contract or a regulator rather than by competition. Investors distinguish them by who bears the demand risk:' },
    { list: [
      '<b>Availability-based</b>: a public body pays a fixed, usually inflation-linked <g>availability payment</g> as long as the asset is open and maintained, however much it is used. Demand risk stays with the public body.',
      '<b>Regulated</b>: a regulator sets the prices a utility can charge so it earns an allowed return on its asset base, typically reset every few years.',
      '<b>Contracted</b>: long-term contracts with users, such as a power plant selling to a utility or a pipeline leasing its capacity.',
      '<b>Demand-based</b>: revenue depends on use, as with toll roads and airports. These behave more like ordinary businesses.',
    ] },
    { p: 'Investors reach infrastructure in three main ways. Unlisted funds, like private-equity funds, buy controlling stakes in assets: closed-end funds with a fixed life, often for assets that need building or improving, and open-end funds that hold mature assets indefinitely and are valued by appraisals. Listed infrastructure companies and utilities trade every day and move with the stock market. And large investors buy assets directly or co-invest alongside a fund. Whatever the route, the assets are usually financed with long-term project debt secured on the contract’s cash flows, which raises the return to equity and its sensitivity to interest rates.' },
    { p: `The ${SV.name} is availability-based. A private company built the hospital and, under a ${SV.years}-year <g>concession</g> from ${SV.counterparty}, maintains it in return for $${f0(SV.payment)} million a year. Its operating costs are $${f0(SV.opex)} million a year. Both are indexed to inflation, assumed to run at ${pc(SV.indexation, 1)}% a year. The project company has $${f0(SV.debt)} million of debt.` },
    { p: `The net cash flow starts at $${f0(net0)} million and grows ${pc(SV.indexation, 1)}% a year for ${SV.years} years: a <g>growing annuity</g>. At a ${pc(SV.rate, 0)}% discount rate its value is ${f0(net0)} ÷ (${f2(SV.rate)} − ${f3(SV.indexation)}) × [1 − (${f3(1 + SV.indexation)} ÷ ${f2(1 + SV.rate)})<sup>${SV.years}</sup>] = $${f2(SVD.value)} million, and the equity is worth $${f2(SVD.value)}m − $${f0(SV.debt)}m = $${f2(SVD.equity)} million.` },
    { p: `Two features make this asset behave like a long inflation-linked bond. First, its <g>duration</g> is long, about ${f1(durI)} years: at an ${pc(SV.rate + 0.01, 0)}% discount rate its value falls to $${f2(SVD.at8)} million (${pc(SVD.at8 / SVD.value - 1, 1)}%), and because the debt is fixed, the equity falls from $${f2(SVD.equity)} million to $${f2(eq8)} million (${pc(eq8 / SVD.equity - 1, 1)}%). Second, the indexation is worth a great deal: without it the same payments would be worth $${f2(SVD.flat)} million, $${f2(SVD.value - SVD.flat)} million less. If inflation runs above the ${pc(SV.indexation, 1)}% assumed, an indexed payment rises with it, which a fixed-rate bond’s coupons cannot do. But higher inflation usually brings higher interest rates and discount rates too, which lower the value. Infrastructure protects the real value of the cash flows, not the market value of the asset from one year to the next.` },
  ],
  formulas: [
    { id: 'ci-decomp', name: 'Return on a fully collateralised futures position (one period)',
      tex: String.raw`R_{\text{total}} = \underbrace{\frac{S_1}{F_0} - 1}_{\text{excess}} + c, \qquad 1 + \frac{S_1}{F_0} - 1 = \Big(1 + \underbrace{\frac{S_1}{S_0} - 1}_{\text{spot}}\Big)\Big(1 + \underbrace{\frac{S_0}{F_0} - 1}_{\text{roll}}\Big)`,
      where: [[String.raw`S_0, S_1`, 'Spot price at the start and the end of the period', '$'], [String.raw`F_0`, 'Price of the futures contract bought at the start, expiring at the end', '$'], [String.raw`c`, 'Return on the collateral (bills) over the period', '%'], [String.raw`R_{\text{total}}`, 'Total return on the position over the period', '%']],
      assumptions: 'The contract converges to the spot price at expiry; the full notional is held in bills.' },
    { id: 'ci-roll', name: 'Roll yield implied by the curve',
      tex: String.raw`y_{\text{roll}} = \left(\frac{F_{T_1}}{F_{T_2}}\right)^{1/(T_2 - T_1)} - 1`,
      where: [[String.raw`F_{T_1}, F_{T_2}`, 'Prices of the nearer and the further contract (spot for T₁ = 0)', '$'], [String.raw`T_1, T_2`, 'Their times to delivery', 'years'], [String.raw`y_{\text{roll}}`, 'Roll yield a year if the curve keeps its shape', '% a year']],
      note: 'Negative in contango (further contracts dearer), positive in backwardation.' },
    { id: 'ci-concession', name: 'Value of an indexed concession (growing annuity)',
      tex: String.raw`V = \frac{C_1}{r - g}\left[1 - \left(\frac{1 + g}{1 + r}\right)^{N}\right], \qquad E = V - D`,
      where: [[String.raw`C_1`, 'Net cash flow in year 1 (payment less operating cost)', '$'], [String.raw`g`, 'Indexation of the payment and the cost', '% a year'], [String.raw`r`, 'Discount rate', '% a year'], [String.raw`N`, 'Years left in the concession', 'years'], [String.raw`V`, 'Value of the concession', '$'], [String.raw`D`, 'Debt of the project company', '$'], [String.raw`E`, 'Value of the equity', '$']],
      assumptions: 'Year-end flows; the payment and the cost are indexed at the same rate; no value at the end of the concession.' },
  ],
  examples: [
    { level: 'simple', title: 'One quarter of coffee futures', fictional: true,
      setup: `On 30 June 2028 green coffee is $${f2(CF.rolls[0].spot)} a kg and the September contract $${f2(CF.rolls[0].next)}. On 30 September spot is $${f2(spots[1])}. Bills return ${pc(CO.collateralRates[0], 2)}% a year (SIMULATED). Decompose the quarter’s return on a long, fully collateralised position.`,
      steps: [
        `Spot return: ${f2(spots[1])} ÷ ${f2(CF.rolls[0].spot)} − 1 = ${pc(rowsI[0].s, 2)}%.`,
        `Roll yield: ${f2(CF.rolls[0].spot)} ÷ ${f2(CF.rolls[0].next)} − 1 = ${pc(rowsI[0].roll, 2)}%: the contract cost more than spot and converges down to it.`,
        `Excess return: ${f2(spots[1])} ÷ ${f2(CF.rolls[0].next)} − 1 = ${pc(rowsI[0].ex, 2)}% (= ${f4(1 + rowsI[0].s)} × ${f4(1 + rowsI[0].roll)} − 1).`,
        `Collateral: ${f4(1 + CO.collateralRates[0])}<sup>0.25</sup> − 1 = ${pc(rowsI[0].col, 2)}%. Total: ${pc(rowsI[0].ex, 2)}% + ${pc(rowsI[0].col, 2)}% = ${pc(rowsI[0].tot, 2)}%.`,
      ],
      answer: `${pc(rowsI[0].tot, 2)}% for the quarter: spot ${pc(rowsI[0].s, 2)}%, roll ${pc(rowsI[0].roll, 2)}%, collateral ${pc(rowsI[0].col, 2)}%.`,
      interpretation: 'More than half of the futures loss before collateral came from the spot price; the rest was the cost of rolling in contango. The collateral recovered part of it.' },
    { level: 'challenging', title: 'Valuing the Sedge Valley concession', fictional: true,
      setup: `The hospital concession pays $${f0(SV.payment)} million a year and costs $${f0(SV.opex)} million to run, both rising ${pc(SV.indexation, 1)}% a year, for ${SV.years} more years (first flows in a year). The project company owes $${f0(SV.debt)} million. Value the concession and its equity at ${pc(SV.rate, 0)}% and at ${pc(SV.rate + 0.01, 0)}%, and without indexation.`,
      steps: [
        `Net flow in year 1: $${f0(SV.payment)}m − $${f0(SV.opex)}m = $${f0(net0)}m, growing ${pc(SV.indexation, 1)}% a year; the last flow (year ${SV.years}) is $${f2(SVD.flows.at(-1))}m.`,
        `At ${pc(SV.rate, 0)}%: ${f0(net0)} ÷ ${f3(SV.rate - SV.indexation)} × [1 − (${f3(1 + SV.indexation)} ÷ ${f2(1 + SV.rate)})<sup>${SV.years}</sup>] = $${f2(svI)}m. Equity $${f2(eq7)}m.`,
        `At ${pc(SV.rate + 0.01, 0)}%: ${f0(net0)} ÷ ${f3(SV.rate + 0.01 - SV.indexation)} × [1 − (${f3(1 + SV.indexation)} ÷ ${f2(1 + SV.rate + 0.01)})<sup>${SV.years}</sup>] = $${f2(sv8I)}m (${pc(sv8I / svI - 1, 1)}%). Equity $${f2(eq8)}m (${pc(eq8 / eq7 - 1, 1)}%).`,
        `No indexation, at ${pc(SV.rate, 0)}%: a level annuity of $${f0(net0)}m, ${f0(net0)} × [1 − ${f2(1 + SV.rate)}<sup>−${SV.years}</sup>] ÷ ${f2(SV.rate)} = $${f2(svFlatI)}m.`,
      ],
      answer: `$${f2(SVD.value)} million (equity $${f2(SVD.equity)} million) at ${pc(SV.rate, 0)}%; $${f2(SVD.at8)} million at ${pc(SV.rate + 0.01, 0)}%; $${f2(SVD.flat)} million without indexation.`,
      interpretation: `A one-point rise in the discount rate costs the concession ${pc(1 - sv8I / svI, 1)}% and its leveraged equity ${pc(1 - eq8 / eq7, 0)}%. The asset’s cash flows are safe; its value is very sensitive to interest rates.` },
    { level: 'applied', title: 'What might a coffee position earn over the next year?', fictional: true,
      setup: `On 30 June 2029 the coffee curve implies a roll yield of ${pc(CO.curve.whole, 2)}% a year if it keeps its shape, and bills pay about ${pc(SHORT_RATE, 2)}%. Suppose (an illustration, not a forecast) the spot price rises ${pc(outlook.spot, 1)}% over the year, in line with general inflation. What would a long, fully collateralised position return?`,
      steps: [
        `Excess return: (1 + ${pc(outlook.spot, 1)}%) × (1 ${outlook.roll < 0 ? '−' : '+'} ${pc(Math.abs(outlook.roll), 2)}%) − 1 = ${pc((1 + outlook.spot) * (1 + outlook.roll) - 1, 2)}%.`,
        `Add the collateral: ${pc((1 + outlook.spot) * (1 + outlook.roll) - 1, 2)}% + ${pc(outlook.collateral, 2)}% = ${pc(outlookTotal, 2)}%.`,
        `Against bills alone (${pc(SHORT_RATE, 2)}%), the position falls ${pc(SHORT_RATE - outlookTotal, 2)} points short: the spot gain does not cover the roll.`,
        `For the position to beat bills, spot would have to rise more than the roll cost: 1 ÷ (1 ${outlook.roll < 0 ? '−' : '+'} ${pc(Math.abs(outlook.roll), 2)}%) − 1 = ${pc(1 / (1 + outlook.roll) - 1, 2)}%.`,
      ],
      answer: `About ${pc(outlookTotal, 1)}% if spot rises with inflation, less than bills; spot must rise ${pc(1 / (1 + outlook.roll) - 1, 1)}% just to match them.`,
      interpretation: 'In a market at full carry, a long commodity position beats bills only if the spot price rises by more than the futures premium, which reflects the cost of carry, not a forecast. Rises that large come mainly from surprises such as an inflation shock, which is why commodities are an inflation hedge rather than a source of steady return.' },
  ],
  demo: [
    { widget: 'ci-roll', intro: 'Set the spot price today and in three months, the price of the three-month contract and the bill rate. Put the futures price below spot to see backwardation’s positive roll yield.' },
    { widget: 'ci-concession', intro: `Change the discount rate, the indexation and the years left on the Sedge Valley concession, and see what happens to the concession and to the equity after the $${f0(SV.debt)} million of debt.` },
  ],
  mistakes: [
    { title: 'Using the spot price as the investment return', html: `Coffee’s spot price fell ${pc(-RO.spot, 1)}% over the year to June 2029, but a futures investor lost ${pc(-RO.total, 1)}% after collateral. In contango the roll costs money; in backwardation it earns money. Always decompose.` },
    { title: 'Forgetting the collateral', html: 'A fully collateralised futures index earns the bill rate on its collateral. Comparing an index’s excess return with a share’s total return understates the index; compare total with total, or excess with excess.' },
    { title: 'Reading contango as a forecast that prices will rise', html: 'A futures curve near full carry reflects storage and interest costs, not a forecast. Buying the March contract because it is above spot does not profit from the expected rise: it pays for it.' },
    { title: 'Treating inflation linkage as protection from rising rates', html: `Indexed payments keep the cash flows’ real value, but a higher discount rate still lowers the asset’s value: Sedge Valley loses ${pc(1 - sv8I / svI, 1)}% for a one-point rise. Leverage magnifies the effect on equity.` },
    { title: 'Assuming all infrastructure is low-risk', html: 'An availability-based hospital and a toll road are both infrastructure, but the toll road carries traffic risk. Ask who bears the demand risk, the regulatory risk and the construction risk before calling an asset “bond-like”.' },
  ],
  application: [
    { p: `<b>Commodities.</b> The ${RAH.commodityFund.name} earned little more than bills over sixteen and a half simulated years, but it rose in the inflation shock of 2021–22 while shares and bonds fell. The analyst recommends keeping the $${f0(RAH.commodityFund.value)} million as a hedge, sized for its insurance value, not for its expected return. With the curve near full carry, a long position must outrun the roll before it earns anything.` },
    { p: `<b>Infrastructure.</b> Assets like Sedge Valley offer contracted, inflation-linked cash flows with little demand risk, and a ${pc(SV.rate, 0)}% discount rate is a long way above bills. Their risks are interest rates (a long duration, magnified by project debt), the counterparty and the contract’s terms. For a perpetual endowment that spends ${pc(NORTHFIELD.spendingRate, 1)}% a year of the average of its recent values, long, real cash flows are a good match.` },
    { case: `The committee directs most of the $${f0(gap)} million shortfall to infrastructure, through further commitments to funds like Tamsin, and keeps the commodity fund at its current size as an inflation hedge. Before it commits, it wants to know how much of the infrastructure fund’s smooth reported return is real and how much is the result of appraisal: the subject of “Smoothed returns and biases”.` },
  ],
  summary: [
    'Investors hold commodities through fully collateralised futures; the return is spot return, roll yield and collateral return (plus a small cross term).',
    `Contango makes the roll yield negative and backwardation positive. Coffee, rolled through contango: spot ${pc(RO.spot, 1)}%, roll ${pc(RO.roll, 1)}%, collateral ${pc(RO.collateral, 1)}%, total ${pc(RO.total, 1)}%.`,
    'A curve near full carry (F08) implies a roll cost about equal to interest and storage; a long investor then beats bills only if the spot price rises by more than that roll cost.',
    `The evidence: commodity futures have diversified shares and bonds and risen with inflation surprises (Gorton–Rouwenhorst), but their long-run returns depend on index weighting and the curve (Erb–Harvey). SIMULATED: ${pc(CM.monthly.commodity.mean, 1)}% a year against ${pc(CM.monthly.bills.mean, 1)}% for bills, correlation ${f2(CM.corrInflationYearly)} with inflation.`,
    'Infrastructure earns availability payments, regulated returns, contracted revenue or demand-based revenue; ask who bears the demand risk.',
    `An indexed concession is valued as a growing annuity. Sedge Valley: $${f1(SVD.value)} million at ${pc(SV.rate, 0)}%, ${pc(SVD.at8 / SVD.value - 1, 1)}% at ${pc(SV.rate + 0.01, 0)}%; its long duration makes it rate-sensitive.`,
  ],
  glossary: [
    { term: 'Roll yield', def: 'The part of a futures position’s return that comes from the futures price converging towards the spot price: positive when futures are below spot (backwardation), negative when above (contango).' },
    { term: 'Collateral return', def: 'The interest earned on the cash or Treasury bills held against a fully collateralised futures position.' },
    { term: 'Commodity index', def: 'A rules-based basket of commodity futures, rolled forward as contracts near delivery and usually measured fully collateralised, used as a benchmark or tracked by funds.' },
    { term: 'Infrastructure', def: 'Long-lived physical assets that provide essential services, such as transport, energy, water, telecoms and social facilities, whose revenues are usually set by contract or regulation.' },
    { term: 'Availability payment', def: 'A payment by a public body to the private owner of an infrastructure asset for keeping it available and maintained to an agreed standard, regardless of how much it is used; often indexed to inflation.' },
    { term: 'Concession', def: 'A long-term contract under which a public body grants a private company the right to build, operate or maintain an asset and earn its revenues for a fixed period, after which the asset usually returns to the public body.' },
  ],
  references: [
    { text: 'Gorton, G. &amp; Rouwenhorst, K. G. (2004). “Facts and Fantasies about Commodity Futures”. NBER Working Paper 10595; published in the <i>Financial Analysts Journal</i>, 62(2), 2006 (abstract, RePEc/IDEAS).', url: 'https://ideas.repec.org/p/nbr/nberwo/10595.html', checked: '2026-12-19' },
    { text: 'Erb, C. B. &amp; Harvey, C. R. (2005). “The Tactical and Strategic Value of Commodity Futures”. NBER Working Paper 11222 (abstract, RePEc/IDEAS).', url: 'https://ideas.repec.org/p/nbr/nberwo/11222.html', checked: '2026-12-19' },
  ],
  checks: [
    // holdings
    { what: 'Real assets', value: 84 + 36, shown: 120 }, { what: 'Weight', value: 5, shown: 5 }, { what: 'Policy', value: 6, shown: 6 },
    { what: 'Infrastructure fund', value: 84, shown: 84 }, { what: 'Commodity fund', value: 36, shown: 36 },
    { what: 'Gap', value: (0.06 - 0.05) * 2400, shown: 24, tol: 0.5 }, { what: 'Contract size', value: 5000, shown: 5000 },
    // coffee rolls (own decomposition)
    ...rowsI.flatMap((r, k) => [
      { what: `Q${k + 1} spot`, value: r.s * 100, shown: +(RO.rows[k].spot * 100).toFixed(2) },
      { what: `Q${k + 1} roll`, value: r.roll * 100, shown: +(RO.rows[k].roll * 100).toFixed(2) },
      { what: `Q${k + 1} collateral`, value: r.col * 100, shown: +(RO.rows[k].collateral * 100).toFixed(2) },
      { what: `Q${k + 1} total`, value: r.tot * 100, shown: +(RO.rows[k].total * 100).toFixed(2) },
    ]),
    ...CF.rolls.flatMap((r, k) => [{ what: `Roll ${k} spot`, value: r.spot, shown: r.spot }, { what: `Roll ${k} next`, value: r.next, shown: r.next }]),
    { what: 'Spot end', value: 6.1, shown: 6.10 },
    { what: 'Year spot', value: spotI * 100, shown: -6.87 }, { what: 'Year roll', value: rollI * 100, shown: -5.34 },
    { what: 'Year collateral', value: colI * 100, shown: 3.97 }, { what: 'Year total', value: totI * 100, shown: -8.23 },
    { what: 'Interaction', value: (totI - spotI - rollI - colI) * 100, shown: 0.011, tol: 0.0005 },
    { what: 'Year spot 1dp', value: -spotI * 100, shown: 6.9, tol: 0.05 }, { what: 'Year total 1dp', value: -totI * 100, shown: 8.2, tol: 0.05 },
    { what: 'Year roll 1dp', value: rollI * 100, shown: -5.3, tol: 0.05 }, { what: 'Year collateral 1dp', value: colI * 100, shown: 4.0, tol: 0.05 },
    { what: 'Roll premium in cents', value: mean(CF.rolls.map((r) => r.next - r.spot)) * 100, shown: 9, tol: 0.5 },
    { what: 'Excess check', value: exI * 100, shown: +(RO.excess * 100).toFixed(2) },
    // the curve
    ...curve.map((c) => ({ what: `Curve ${c.month}`, value: c.price, shown: c.price })), ...curve.map((c) => ({ what: `T ${c.month}`, value: c.T, shown: c.T })),
    ...CO.curve.pairs.map((p, i) => ({ what: `Pair ${i}`, value: ((curve[i].price / curve[i + 1].price) ** (1 / (curve[i + 1].T - curve[i].T)) - 1) * 100, shown: +(p.roll * 100).toFixed(2) })),
    { what: 'Contango to Dec', value: contangoDecI * 100, shown: 3.11 },
    { what: 'Storage', value: 0.08, shown: 0.08 }, { what: 'Short rate', value: 3.85, shown: 3.85 }, { what: 'Rate factor', value: 1.0385, shown: 1.0385 },
    { what: 'Full carry Dec', value: fullCarryI, shown: 6.30 },
    { what: 'A cent below', value: (fullCarryI - dec.price) * 100, shown: 1, tol: 0.5 },
    { what: 'Whole-curve roll', value: wholeRollI * 100, shown: -5.81 },
    // evidence
    { what: 'G–R dates', value: 1959 + 2004, shown: 3963 },
    // SIMULATED statistics (own)
    ...['commodity', 'market', 'bonds', 'reit', 'bills'].flatMap((k) => [
      { what: `${k} mean`, value: statI[k].mean * 100, shown: +(CM.monthly[k].mean * 100).toFixed(2) },
      { what: `${k} vol`, value: statI[k].vol * 100, shown: +(CM.monthly[k].vol * 100).toFixed(2) },
    ]),
    { what: 'Commodity mean 1dp', value: statI.commodity.mean * 100, shown: 3.0, tol: 0.05 }, { what: 'Bills mean 1dp', value: statI.bills.mean * 100, shown: 2.2, tol: 0.05 },
    { what: 'Corr commodity–inflation', value: corrInflI, shown: +CM.corrInflationYearly.toFixed(2) },
    { what: 'Corr market–inflation', value: corrMktInflI, shown: +CM.corrMarketInflationYearly.toFixed(2) },
    { what: 'Corr bonds–inflation', value: corrBondInflI, shown: +CM.corrBondsInflationYearly.toFixed(2) },
    { what: 'Corr commodity–market', value: corrMktI, shown: +CM.corrMarket.toFixed(2) },
    { what: 'First year', value: 2013, shown: firstYear }, { what: 'Last full year', value: 2028, shown: lastFull },
    { what: 'Inflation 2021', value: yI[y21] * 100, shown: 4.3, tol: 0.05 }, { what: 'Inflation 2022', value: yI[y22] * 100, shown: 7.2, tol: 0.05 },
    { what: 'Commodity 2021', value: yC[y21] * 100, shown: 4.1, tol: 0.05 }, { what: 'Commodity 2022', value: yC[y22] * 100, shown: 15.5, tol: 0.05 },
    { what: 'Market 2022', value: -yM[y22] * 100, shown: 26.9, tol: 0.05 },
    { what: 'Years of data', value: MONTHS.length / 12, shown: 16.5, tol: 0.05 },
    // Sedge Valley (growing annuity by formula)
    { what: 'Payment', value: 24, shown: 24 }, { what: 'Opex', value: 4, shown: 4 }, { what: 'Net', value: 20, shown: 20 }, { what: 'Years', value: 22, shown: 22 },
    { what: 'Indexation', value: 2.5, shown: 2.5, tol: 0.05 }, { what: 'Rate', value: 7, shown: 7 }, { what: 'Rate + 1', value: 8, shown: 8 }, { what: 'Debt', value: 180, shown: 180 },
    { what: 'r − g', value: 0.07 - 0.025, shown: 0.045, tol: 0.0005 }, { what: 'r+1 − g', value: 0.08 - 0.025, shown: 0.055, tol: 0.0005 },
    { what: '1+g', value: 1.025, shown: 1.025, tol: 0.0005 }, { what: '1+r', value: 1.07, shown: 1.07 }, { what: '1+r+1', value: 1.08, shown: 1.08 },
    { what: 'Value', value: svI, shown: 271.74 }, { what: 'Value 1dp', value: svI, shown: 271.7, tol: 0.05 }, { what: 'Equity', value: eq7, shown: 91.74 },
    { what: 'Engine agrees', value: SVD.value, shown: 271.74 },
    { what: 'Value at 8%', value: sv8I, shown: 248.48 }, { what: 'Change', value: (sv8I / svI - 1) * 100, shown: -8.6, tol: 0.05 },
    { what: 'Equity at 8%', value: eq8, shown: 68.48 }, { what: 'Equity change', value: (eq8 / eq7 - 1) * 100, shown: -25.4, tol: 0.05 },
    { what: 'Equity change 0dp', value: (1 - eq8 / eq7) * 100, shown: 25, tol: 0.5 },
    { what: 'Flat', value: svFlatI, shown: 221.22 }, { what: 'Indexation worth', value: svI - svFlatI, shown: 50.52 },
    { what: 'Last flow', value: 20 * 1.025 ** 21, shown: 33.59 },
    { what: 'Duration', value: durI, shown: 9.2, tol: 0.05 },
    { what: 'Spending rate', value: 4.5, shown: 4.5, tol: 0.05 },
    // the applied example
    { what: 'Outlook spot', value: 2.5, shown: 2.5, tol: 0.05 },
    { what: 'Outlook excess', value: (1.025 * (6.10 / 6.38) ** (1 / 0.75) - 1) * 100, shown: -3.45, tol: 0.006 },
    { what: 'Outlook total', value: (1.025 * (6.10 / 6.38) ** (1 / 0.75) - 1 + 0.0385) * 100, shown: 0.40, tol: 0.006 },
    { what: 'Outlook total 1dp', value: (1.025 * (6.10 / 6.38) ** (1 / 0.75) - 1 + 0.0385) * 100, shown: 0.4, tol: 0.05 },
    { what: 'Outlook short of bills', value: -(1.025 * (6.10 / 6.38) ** (1 / 0.75) - 1) * 100, shown: 3.45, tol: 0.006 },
    { what: 'Break-even spot', value: ((6.38 / 6.10) ** (1 / 0.75) - 1) * 100, shown: 6.17, tol: 0.006 },
    { what: 'Break-even spot 1dp', value: ((6.38 / 6.10) ** (1 / 0.75) - 1) * 100, shown: 6.2, tol: 0.05 },
    { what: 'Q1 collateral rate', value: CO.collateralRates[0] * 100, shown: 4.01 },
    { what: 'Q1 excess', value: rowsI[0].ex * 100, shown: -3.61 }, { what: 'Q1 factor spot', value: 1 + rowsI[0].s, shown: 0.9771, tol: 0.00005 },
    { what: 'Q1 factor roll', value: 1 + rowsI[0].roll, shown: 0.9864, tol: 0.00005 }, { what: 'Q1 collateral factor', value: 1 + CO.collateralRates[0], shown: 1.0401, tol: 0.00005 },
    { what: 'Nine assets', value: 9, shown: 9 },
  ],
};

function f3(x) { return x.toFixed(3); }
function f4(x) { return x.toFixed(4); }
