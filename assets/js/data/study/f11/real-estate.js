// real-estate.js — F11 · Real estate. Content only; exercises are in real-estate.ex.js.
// Figures from case.js: RIVERSIDE (the warehouse Northfield bought on 30 June 2029 and its loan), ASHGROVE (a core
// open-end fund), CALLOWAY (a listed industrial REIT), REAL_ESTATE_HOLDINGS, NORTHFIELD, QSERIES (SIMULATED quarterly
// returns) and DERIVED (riverside, calloway, smoothing.re). Every figure is recomputed below by hand (own annuity
// payment, amortisation loop and IRR by bisection) and restated in `checks`. The apartment block in the simple example
// is fictional and defined here. No new case facts.
import { RIVERSIDE as RV, ASHGROVE, CALLOWAY as CW, REAL_ESTATE_HOLDINGS as REH, NORTHFIELD, SERIES, QSERIES, QUARTERS, DERIVED as D } from './case.js?v=52';
import * as AL from '../../../core/alts.js?v=52';

const f0 = (x) => x.toLocaleString('en-US', { maximumFractionDigits: 0 });
const f1 = (x) => x.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const f2 = (x) => x.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const f3 = (x) => x.toLocaleString('en-US', { minimumFractionDigits: 3, maximumFractionDigits: 3 });
const pc = (x, d = 1) => `${x < 0 ? '−' : ''}${Math.abs(x * 100).toFixed(d)}`;

const R = D.riverside, I = R.irr, CD = D.calloway, SM = D.smoothing.re;
const noiPath = R.noiPath;
const reTotal = REH.ashgrove + REH.riversideEquity + REH.reitFund.value;
const reClass = NORTHFIELD.classes.find((c) => c.id === 'realEstate');

// ---- independent recomputation (own annuity, loop and IRR)
const irrI = (cf) => { let lo = -0.9, hi = 1; const npv = (r) => cf.reduce((s, c, t) => s + c / (1 + r) ** t, 0); for (let k = 0; k < 200; k++) { const m = (lo + hi) / 2; if (npv(m) > 0) lo = m; else hi = m; } return (lo + hi) / 2; };
const runI = ({ exitCap = RV.exitCap, rate = RV.loan.rate, ltv = RV.loan.ltv, buy = RV.costs.buy, sell = RV.costs.sell } = {}) => {
  const N = RV.hold, path = Array.from({ length: N + 1 }, (_, i) => RV.noi * (1 + RV.growth) ** i);
  const sale = path[N] / exitCap, saleNet = sale * (1 - sell), outlay = RV.price * (1 + buy);
  const unlev = [-outlay, ...path.slice(0, N)]; unlev[N] += saleNet;
  const loan = ltv * RV.price, pay = loan * rate / (1 - (1 + rate) ** -RV.loan.amort);
  let bal = loan; const cfs = [];
  for (let t = 1; t <= N; t++) { bal -= pay - bal * rate; cfs.push(path[t - 1] - pay); }
  const lev = [-(outlay - loan), ...cfs]; lev[N] += saleNet - bal;
  return { path, sale, saleNet, outlay, unlev, unlevIrr: irrI(unlev), loan, pay, bal, lev, levIrr: irrI(lev), equity: outlay - loan, coc: cfs[0] / (outlay - loan), dscr: path[0] / pay, int1: loan * rate };
};
const base = runI(), same = runI({ exitCap: RV.noi / RV.price }), hi = runI({ rate: 0.075 }), noCost = runI({ exitCap: RV.noi / RV.price, buy: 0, sell: 0 });
const capAt = (c) => RV.noi / c;
const covenant = +RV.loan.covenants.match(/DSCR at least ([\d.]+)/)[1], ltvCovenant = +RV.loan.covenants.match(/LTV at most (\d+)%/)[1] / 100;
const maxLoanHi = (RV.noi / covenant) / (0.075 / (1 - 1.075 ** -RV.loan.amort));
const engMaxLoanHi = (RV.noi / covenant) / (AL.mortgagePayment(1, 0.075, RV.loan.amort));

// ---- listed vs appraisal (SIMULATED quarterly series), by hand
const meanQ = (a) => a.reduce((s, x) => s + x, 0) / a.length;
const sdQ = (a) => { const m = meanQ(a); return Math.sqrt(a.reduce((s, x) => s + (x - m) ** 2, 0) / (a.length - 1)); };
const corrQ = (a, b) => { const ma = meanQ(a), mb = meanQ(b); return a.reduce((s, x, i) => s + (x - ma) * (b[i] - mb), 0) / ((a.length - 1) * sdQ(a) * sdQ(b)); };
const qReitI = QUARTERS.map((_, q) => SERIES.reit.slice(3 * q, 3 * q + 3).reduce((p, x) => p * (1 + x), 1) - 1);
const volReitI = sdQ(qReitI) * 2, volAshI = sdQ(QSERIES.reReported) * 2, corrI = corrQ(qReitI, QSERIES.reReported);

// ---- the fictional apartment block (simple example)
const APT = { rent: 2.4, vacancy: 0.05, other: 0.1, opex: 0.9, cap: 0.0525, cap2: 0.0575 };
const aptNoi = AL.noi({ potentialRent: APT.rent, vacancy: APT.vacancy, otherIncome: APT.other, opex: APT.opex });
const aptV = AL.capRateValue({ noi: aptNoi, cap: APT.cap }), aptV2 = AL.capRateValue({ noi: aptNoi, cap: APT.cap2 });

// ---- Calloway by hand
const ffoI = CW.netIncome + CW.depreciation - CW.gains + CW.impairments, affoI = ffoI - CW.recurringCapex - CW.straightLineRent;
const gavI = CW.noi / CW.cap, navI = (gavI + CW.otherAssets - CW.debt) / CW.shares;
const impliedCapI = CW.noi / (CW.price * CW.shares + CW.debt - CW.otherAssets);

export default {
  slug: 'real-estate',
  title: 'Real estate',
  blurb: 'Northfield has just bought a warehouse. Work out its net operating income and cap rate, value it, finance it with a mortgage and see what the debt does to the return. Then compare owning buildings directly or through a private fund with owning shares in a REIT, using funds from operations and net asset value.',
  status: 'reviewed',
  objectives: [
    'Calculate a property’s net operating income and value it with a capitalisation rate, and explain what moves cap rates.',
    'Calculate a property’s unlevered and levered IRR, and explain when borrowing raises the return to equity and when it lowers it.',
    'Assess a property loan with the loan-to-value ratio, the debt service coverage ratio and the debt yield.',
    'Distinguish core, value-add and opportunistic strategies, and private funds from listed REITs.',
    'Calculate a REIT’s funds from operations, adjusted funds from operations and net asset value, and interpret its premium or discount to NAV.',
  ],
  prerequisites: [
    { lesson: 'f04/loan-amortisation', why: 'The warehouse’s mortgage is an amortising loan: each payment covers interest and repays part of the balance.' },
    { lesson: 'f05/investment-criteria', why: 'A property’s return is the IRR of its purchase, yearly income and sale.' },
    { lesson: 'f11/hedge-fund-strategies', why: 'The previous lesson’s idea of separating what you are exposed to from what you pay for carries over to property funds.' },
  ],
  case: 'lantern',
  concept: [
    { case: `On 30 June 2029 the Northfield University Endowment bought the ${RV.name}, a ${RV.size} ${RV.type.split(' (')[0]} warehouse, ${pc(RV.occupancy, 0)}% let, for $${f1(RV.price)} million, with a loan from ${RV.loan.lender}. Counting Riverside at Northfield’s $${f1(REH.riversideEquity)} million of equity (the price and buying costs less the loan), and with $${f0(REH.ashgrove)} million in the ${ASHGROVE.name} and $${f0(REH.reitFund.value)} million in the ${REH.reitFund.name}, real estate is now $${f0(reTotal)} million, ${pc(reClass.actual, 1)}% of the endowment against a ${pc(reClass.policy, 0)}% policy weight. The investment committee wants to know whether it paid a sensible price, what the loan does to the return, and why the listed REIT fund’s value swings so much more than Ashgrove’s. (Northfield, the properties, the funds, the REIT and their figures are fictional.)` },
    { h: 'What an investor in property owns' },
    { p: 'A property investor owns a stream of rents and the right to sell the building later. The main property types differ in how long their leases run and how sensitive their rents are to the economy: offices, industrial (warehouses and distribution centres), retail (shops and shopping centres), residential (apartment blocks let to tenants), hotels (in effect, rent that resets every night) and specialised types such as data centres, student housing and care homes. Long leases to strong tenants make income look like a bond’s; short leases make it look more like an operating business.' },
    { p: `The basic measure of what a building earns is its <g>net operating income</g> (NOI): rent actually collected (potential rent less vacancy and bad debts), plus other income such as parking, less the owner’s operating costs (maintenance, property tax, insurance, management). NOI is before mortgage payments, income tax, depreciation and major capital spending, so it measures the building, not how it is financed. Riverside’s expected NOI for the next twelve months is $${f2(RV.noi)} million.` },
    { h: 'The capitalisation rate' },
    { p: `The <g>capitalisation rate</g> (cap rate) is next year’s NOI divided by the property’s value or price: an income yield on the building. Northfield paid $${f1(RV.price)} million for $${f2(RV.noi)} million of NOI, a going-in cap rate of ${f2(RV.noi)} ÷ ${f1(RV.price)} = ${pc(R.goingInCap, 1)}%. Turn it around and a cap rate values a building: value = NOI ÷ cap rate. Appraisers and buyers do exactly that, using the cap rates at which similar buildings have recently sold.` },
    { p: `Why do cap rates differ? If NOI is expected to grow at a steady rate <i>g</i> for ever and investors want a total return <i>r</i>, the growing-perpetuity formula from F04 gives value = NOI ÷ (<i>r</i> − <i>g</i>), so the cap rate is roughly <i>r</i> − <i>g</i>. Cap rates rise when interest rates and investors’ required returns rise, when expected rent growth falls, and for riskier buildings (older, worse located, shorter leases, weaker tenants). For Riverside, a ${pc(R.goingInCap, 1)}% cap rate and ${pc(RV.growth, 0)}% expected growth imply a required return of about ${pc(R.goingInCap + RV.growth, 1)}% before costs.` },
    { p: `Small changes in the cap rate move values a lot. At ${pc(0.05, 1)}% Riverside’s $${f2(RV.noi)} million would be worth $${f1(capAt(0.05))} million; at ${pc(0.06, 1)}%, $${f1(capAt(0.06))} million. Half a point either side of ${pc(R.goingInCap, 1)}% is a swing of about ${pc(capAt(0.05) / RV.price - 1, 0)}% up or ${pc(1 - capAt(0.06) / RV.price, 0)}% down: a cap rate behaves like the yield on a long bond, and its <g>duration</g> is long.` },
  ],
  theory: [
    { h: 'Valuing Riverside: the unlevered return' },
    { p: `Northfield plans to hold Riverside for ${RV.hold} years. It expects NOI to grow ${pc(RV.growth, 0)}% a year and assumes it will sell at a ${pc(RV.exitCap, 1)}% cap rate on the following year’s NOI: higher than today’s ${pc(R.goingInCap, 1)}%, because the building will be older and rates may not stay where they are. Buying costs ${pc(RV.costs.buy, 1)}% of the price (taxes and fees) and selling ${pc(RV.costs.sell, 0)}%.` },
    { table: {
      caption: `Riverside Distribution Centre, unlevered ($ millions; fictional)`,
      head: ['Year', 'NOI', 'Sale (net of costs)', 'Cash flow'],
      rows: I.unleveredFlows.map((c, t) => [t === 0 ? '0 (30 June 2029)' : `${t}`, t === 0 ? '' : f2(noiPath[t - 1]), t === RV.hold ? f2(I.saleNet) : '', `${c < 0 ? '−' : ''}${f2(Math.abs(c))}`]),
      foot: [['IRR', '', '', `${pc(I.unleveredIrr, 2)}%`]],
      note: `Year 0 is the price plus ${pc(RV.costs.buy, 1)}% buying costs. The sale is year-8 NOI of $${f3(noiPath[RV.hold])} million ÷ ${pc(RV.exitCap, 1)}% = $${f2(I.sale)} million, less ${pc(RV.costs.sell, 0)}%.`,
      align: ['l', 'r', 'r', 'r'],
    } },
    { p: `The unlevered IRR, the return on the building with no debt, is ${pc(I.unleveredIrr, 2)}% a year. Two assumptions drive it. If Riverside could be sold at the ${pc(R.goingInCap, 1)}% cap rate Northfield paid, the IRR would be ${pc(R.sameCap.unleveredIrr, 2)}%: the assumed half-point rise in the cap rate costs about ${pc(R.sameCap.unleveredIrr - I.unleveredIrr, 1)} points a year. And with no transaction costs as well, the return would be exactly the cap rate plus growth, ${pc(noCost.unlevIrr, 2)}%. Buying and selling a building is expensive; property is a long-term holding.` },
    { h: 'Borrowing against the building' },
    { p: `Northfield financed ${pc(RV.loan.ltv, 0)}% of the price with a $${f1(I.loan)} million fixed-rate <g>mortgage</g> from ${RV.loan.lender}, at ${pc(RV.loan.rate, 2)}% and amortised over ${RV.loan.amort} years (annual payments here, for simplicity). The payment is $${f2(I.loan)}m × ${f2(RV.loan.rate * 100)}% ÷ (1 − ${f4(1 + RV.loan.rate)}<sup>−${RV.loan.amort}</sup>) = $${f3(I.payment)} million a year: $${f3(I.rows[0].interest)} million of interest and $${f3(I.rows[0].principal)} million of principal in the first year. Northfield’s equity is the price plus costs less the loan: $${f2(I.outlay)}m − $${f1(I.loan)}m = $${f2(I.equity)} million.` },
    { p: 'Lenders size and police property loans with three ratios:' },
    { define: [
      ['<g>Loan-to-value ratio</g>', `Loan ÷ the property’s value: $${f1(I.loan)}m ÷ $${f1(RV.price)}m = ${pc(I.ltv, 0)}%. It measures how far the value can fall before the loan is underwater. Riverside’s loan agreement requires LTV to stay at or below ${pc(ltvCovenant, 0)}%.`],
      ['<g>Debt service coverage ratio</g>', `NOI ÷ the year’s debt payments: ${f2(RV.noi)} ÷ ${f3(I.payment)} = ${f2(I.dscr)}×. It measures how comfortably income covers the loan; Riverside’s covenant requires at least ${f2(covenant)}×.`],
      ['<g>Debt yield</g>', `NOI ÷ loan: ${f2(RV.noi)} ÷ ${f1(I.loan)} = ${pc(I.debtYield, 1)}%. The lender’s income yield if it had to take the building over; unlike the DSCR it does not depend on the interest rate or the amortisation.`],
    ] },
    { p: `What does the loan do to the return? The table shows Northfield’s equity cash flows: NOI less the loan payment each year, and at the end the net sale proceeds less the $${f2(I.balanceAtExit)} million still owed.` },
    { table: {
      caption: 'Riverside, levered: Northfield’s equity ($ millions; fictional)',
      head: ['Year', 'NOI', 'Loan payment', 'Loan balance (end)', 'Equity cash flow'],
      rows: I.leveredFlows.map((c, t) => [t === 0 ? '0' : `${t}`, t === 0 ? '' : f2(noiPath[t - 1]), t === 0 ? '' : f3(I.payment), t === 0 ? f2(I.loan) : f2(I.rows[t - 1].balance), `${c < 0 ? '−' : ''}${f2(Math.abs(c))}`]),
      foot: [['IRR', '', '', '', `${pc(I.leveredIrr, 2)}%`]],
      align: ['l', 'r', 'r', 'r', 'r'],
    } },
    { p: `The levered IRR is ${pc(I.leveredIrr, 2)}%, against ${pc(I.unleveredIrr, 2)}% unlevered, and the equity multiple (total cash returned ÷ equity invested) is ${f2(I.equityMultiple)}×, against ${f2(I.unleveredMultiple)}×. The rule: borrowing raises the expected return to equity when the building is expected to earn more than the debt costs. Here the unlevered IRR of ${pc(I.unleveredIrr, 2)}% beats the ${pc(RV.loan.rate, 2)}% interest rate, so leverage is positive, but only modestly, because the margin is thin.` },
    { callout: 'warn', title: 'The first years look worse with debt', html: `In year 1 Northfield’s equity earns $${f3(I.rows[0].cashFlow)} million on $${f2(I.equity)} million, a <b>cash-on-cash</b> yield of ${pc(I.cashOnCash, 2)}%, well below the ${pc(R.goingInCap, 1)}% cap rate. The loan’s payment is ${pc(I.constant, 2)}% of the loan a year (interest plus principal), more than the building yields, so each borrowed dollar costs more cash than it earns today. The levered IRR is higher only because the principal repaid and the rising NOI come back at the sale. Leverage shifts the return towards the exit price.` },
    { p: `If the loan had cost 7.50% instead, the levered IRR would fall to ${pc(R.highRate.leveredIrr, 2)}%, below the unlevered ${pc(R.highRate.unleveredIrr, 2)}%: <b>negative leverage</b>, where debt adds risk and lowers the expected return. The DSCR would also be only ${f2(R.highRate.dscr)}×, below the ${f2(covenant)}× covenant, so the lender would not have lent ${pc(RV.loan.ltv, 0)}%. At 7.50% the most it could lend while keeping a ${f2(covenant)}× DSCR is $${f2(engMaxLoanHi)} million, ${pc(engMaxLoanHi / RV.price, 0)}% of the price. When interest rates rise, buyers can borrow less and must accept lower levered returns, and that is one channel through which higher rates push cap rates up.` },
    { p: 'Leverage also magnifies the effect of the exit cap rate. Use the widget to see that a one-point change in the exit cap rate moves the levered IRR by more than the unlevered IRR: the equity bears all of the change in the building’s value, on a smaller base.' },
    { h: 'Ways to own property: direct, funds and REITs' },
    { p: 'Few investors buy buildings one at a time. Private real-estate funds are grouped by how much risk they take:' },
    { list: [
      '<b>Core</b>: fully let, good-quality buildings in major markets, low leverage; most of the return is income. Often open-end funds that investors can enter and leave each quarter, valued by appraisals.',
      '<b>Value-add</b>: buildings that need work (re-leasing, refurbishment, better management), more leverage; more of the return comes from the rise in value when the work is done.',
      '<b>Opportunistic</b>: development, distressed buildings, new markets and high leverage; closed-end funds with a fixed life and fees like private equity’s; most of the return comes from the sale.',
    ] },
    { p: `${ASHGROVE.name} is ${ASHGROVE.style}; it is valued by ${ASHGROVE.valuation}, and investors can redeem ${ASHGROVE.redemption}.` },
    { p: `A <g>real estate investment trust</g> (REIT) is a company that owns property and passes most of its income to shareholders. The SEC’s investor bulletin explains that Congress created REITs in 1960 so that ordinary investors could own large-scale property. To qualify, a REIT must, among other tests, invest at least 75% of its assets in real estate and cash, earn at least 75% of its gross income from real-estate sources, have at least 100 shareholders and pay out at least 90% of its taxable income as dividends; the dividends are deductible, so most REITs pay no corporate tax. Most REITs are equity REITs that own buildings; mortgage REITs hold property loans instead. Listed REITs trade on exchanges like any share. The bulletin warns that non-traded REITs are illiquid, typically charge upfront fees of about 9–10% of the investment and may not report a value per share until 18 months after their offering closes.` },
    { h: 'Reading a REIT: FFO, AFFO and NAV' },
    { p: `A REIT’s net income is a poor guide to its cash earnings, because accounting depreciates buildings that often hold or gain value. Nareit, the REIT industry association, created <g>funds from operations</g> (FFO) in 1991 for that reason: net income, adding back real-estate depreciation and amortisation and impairment write-downs, and taking out gains and losses on property sales. Nareit stresses that FFO is not meant to measure the cash a REIT generates or its capacity to pay dividends. Analysts therefore also use <g>adjusted funds from operations</g> (AFFO), which subtracts the recurring capital spending needed to keep buildings lettable and non-cash rent (straight-lining of rent increases); AFFO has no single standard definition, so always check which adjustments are made.` },
    { p: `The other yardstick is <g>net asset value</g> per share: the market value of the REIT’s properties (NOI ÷ a market cap rate), plus other assets, less debt, divided by the shares. A share price above NAV is a premium, below it a discount. A discount means the stock market values the buildings at a higher cap rate than private buyers do: either listed investors expect property values to fall, or they doubt the appraisals, or they expect the REIT’s overheads and management to cost more than they add.` },
    { h: 'Listed and private returns are not the same' },
    { p: `Over the ${QUARTERS.length} quarters from ${QUARTERS[0].replace('-', ' ')} to ${QUARTERS.at(-1).replace('-', ' ')} the SIMULATED listed REIT index had a volatility of ${pc(SM.volReit, 1)}% a year on quarterly returns, while Ashgrove’s reported returns, based on appraisals, had ${pc(SM.volReported, 1)}%, and their correlation was only ${f2(SM.corrReitReported)}. The buildings are similar; the measurement is not. Appraisals move slowly and lag the market, so a private fund’s reported returns are smoothed. “Smoothed returns and biases” shows how to undo the smoothing, and how much more alike the two become.` },
  ],
  formulas: [
    { id: 're-noi', name: 'Net operating income and value',
      tex: String.raw`\text{NOI} = \text{Rent} \times (1 - v) + \text{Other} - \text{Opex}, \qquad V = \frac{\text{NOI}_1}{c}`,
      where: [[String.raw`v`, 'Vacancy and collection loss, as a share of potential rent', ''], [String.raw`\text{Opex}`, 'Owner’s operating expenses (not debt service, depreciation, income tax or major capital spending)', '$'], [String.raw`\text{NOI}_1`, 'Next year’s NOI', '$'], [String.raw`c`, 'Capitalisation rate', '% a year'], [String.raw`V`, 'Property value', '$']] },
    { id: 're-cap', name: 'What a cap rate implies',
      tex: String.raw`c \approx r - g`,
      where: [[String.raw`c`, 'Capitalisation rate', '% a year'], [String.raw`r`, 'Investors’ required unlevered return', '% a year'], [String.raw`g`, 'Expected long-run growth in NOI', '% a year']],
      assumptions: 'NOI grows at a constant rate for ever (the growing perpetuity); a guide to what moves cap rates, not a valuation formula.' },
    { id: 're-loan', name: 'Loan ratios',
      tex: String.raw`\text{LTV} = \frac{L}{V}, \qquad \text{DSCR} = \frac{\text{NOI}}{\text{Debt service}}, \qquad \text{Debt yield} = \frac{\text{NOI}}{L}`,
      where: [[String.raw`L`, 'Loan balance', '$'], [String.raw`V`, 'Property value', '$'], [String.raw`\text{Debt service}`, 'Interest plus scheduled principal for the year', '$']] },
    { id: 're-ffo', name: 'FFO, AFFO and NAV',
      tex: String.raw`\text{FFO} = \text{NI} + \text{Dep} - \text{Gains} + \text{Imp}, \qquad \text{AFFO} = \text{FFO} - \text{Capex}_{\text{rec}} - \text{SL}, \qquad \text{NAV} = \frac{\text{NOI}/c + A - D}{N}`,
      where: [[String.raw`\text{NI}`, 'Net income', '$'], [String.raw`\text{Dep}`, 'Real-estate depreciation and amortisation', '$'], [String.raw`\text{Gains}`, 'Gains on property sales (losses enter with a minus sign)', '$'], [String.raw`\text{Imp}`, 'Impairment write-downs of real estate', '$'], [String.raw`\text{Capex}_{\text{rec}}`, 'Recurring capital spending', '$'], [String.raw`\text{SL}`, 'Straight-line rent adjustment', '$'], [String.raw`A`, 'Other assets', '$'], [String.raw`D`, 'Debt', '$'], [String.raw`N`, 'Shares outstanding', ''], [String.raw`c`, 'Market cap rate for the REIT’s properties', '% a year']],
      note: 'FFO follows Nareit’s definition, simplified. AFFO has no standard definition.' },
  ],
  examples: [
    { level: 'simple', title: 'NOI and value for an apartment block', fictional: true,
      setup: `An apartment block (fictional) could let for $${f2(APT.rent)} million a year if full. Vacancy and bad debts average ${pc(APT.vacancy, 0)}% of that, parking and laundry bring in $${f2(APT.other)} million, and the owner’s operating costs are $${f2(APT.opex)} million. Similar blocks sell at a ${pc(APT.cap, 2)}% cap rate. What is it worth, and what if cap rates rise to ${pc(APT.cap2, 2)}%?`,
      steps: [
        `Rent collected: $${f2(APT.rent)}m × (1 − ${f2(APT.vacancy)}) = $${f2(APT.rent * (1 - APT.vacancy))}m.`,
        `NOI: $${f2(APT.rent * (1 - APT.vacancy))}m + $${f2(APT.other)}m − $${f2(APT.opex)}m = $${f2(aptNoi)}m.`,
        `Value at ${pc(APT.cap, 2)}%: $${f2(aptNoi)}m ÷ ${f4(APT.cap)} = $${f2(aptV)}m.`,
        `Value at ${pc(APT.cap2, 2)}%: $${f2(aptNoi)}m ÷ ${f4(APT.cap2)} = $${f2(aptV2)}m, ${pc(1 - aptV2 / aptV, 1)}% less.`,
      ],
      answer: `About $${f1(aptV)} million at a ${pc(APT.cap, 2)}% cap rate; $${f1(aptV2)} million at ${pc(APT.cap2, 2)}%.`,
      interpretation: 'Half a point on the cap rate takes almost a tenth off the value with no change in the building’s income. A mortgage interest payment is not an operating expense: NOI is the same whoever owns the block and however it is financed.' },
    { level: 'challenging', title: 'Riverside with and without the loan', fictional: true,
      setup: `Riverside costs $${f1(RV.price)} million plus ${pc(RV.costs.buy, 1)}% costs. NOI is $${f2(RV.noi)} million in year 1, growing ${pc(RV.growth, 0)}% a year; the building is sold after ${RV.hold} years at a ${pc(RV.exitCap, 1)}% cap rate on year-8 NOI, less ${pc(RV.costs.sell, 0)}%. The loan is ${pc(RV.loan.ltv, 0)}% of the price at ${pc(RV.loan.rate, 2)}%, amortised over ${RV.loan.amort} years with annual payments. Compare the unlevered and levered returns.`,
      steps: [
        `Outlay: $${f1(RV.price)}m × ${f3(1 + RV.costs.buy)} = $${f2(base.outlay)}m. Sale: $${f3(base.path[RV.hold])}m ÷ ${f3(RV.exitCap)} = $${f2(base.sale)}m, $${f2(base.saleNet)}m after costs.`,
        `Unlevered: −$${f2(base.outlay)}m, then NOI from $${f2(base.path[0])}m to $${f2(base.path[RV.hold - 1])}m, plus the sale in year ${RV.hold}. IRR ${pc(base.unlevIrr, 2)}%.`,
        `Loan $${f1(base.loan)}m; payment $${f3(base.pay)}m a year; balance after ${RV.hold} years $${f2(base.bal)}m. Equity $${f2(base.equity)}m.`,
        `Levered: −$${f2(base.equity)}m, then NOI less $${f3(base.pay)}m each year (year 1: $${f3(base.path[0] - base.pay)}m), plus $${f2(base.saleNet)}m − $${f2(base.bal)}m in year ${RV.hold}. IRR ${pc(base.levIrr, 2)}%.`,
      ],
      answer: `${pc(I.unleveredIrr, 2)}% unlevered and ${pc(I.leveredIrr, 2)}% levered.`,
      interpretation: `The loan adds about ${pc(I.leveredIrr - I.unleveredIrr, 1)} points because the building is expected to earn more than ${pc(RV.loan.rate, 2)}%, but it takes the year-1 cash yield on the equity down to ${pc(I.cashOnCash, 1)}% and makes the equity far more sensitive to the exit price.` },
    { level: 'applied', title: 'Is Calloway Industrial REIT cheap?', fictional: true,
      setup: `${CW.name} (fictional) reported FY2028 net income of $${f0(CW.netIncome)} million, real-estate depreciation of $${f0(CW.depreciation)} million, gains on property sales of $${f0(CW.gains)} million and no impairments. Recurring capital spending was $${f0(CW.recurringCapex)} million and straight-line rent $${f0(CW.straightLineRent)} million. Its buildings produce NOI of $${f0(CW.noi)} million; similar warehouses sell privately at a ${pc(CW.cap, 2)}% cap rate. It has $${f0(CW.otherAssets)} million of other assets, $${f0(CW.debt)} million of debt and ${f0(CW.shares)} million shares, priced at $${f2(CW.price)} on 30 June 2029; it pays $${f2(CW.dps)} a share in dividends.`,
      steps: [
        `FFO = ${f0(CW.netIncome)} + ${f0(CW.depreciation)} − ${f0(CW.gains)} + ${f0(CW.impairments)} = $${f0(ffoI)}m, $${f2(ffoI / CW.shares)} a share; price ÷ FFO = ${f1(CW.price / (ffoI / CW.shares))}.`,
        `AFFO = ${f0(ffoI)} − ${f0(CW.recurringCapex)} − ${f0(CW.straightLineRent)} = $${f0(affoI)}m, $${f2(affoI / CW.shares)} a share. The $${f2(CW.dps)} dividend is ${pc(CW.dps / (affoI / CW.shares), 0)}% of AFFO a share, a yield of ${pc(CW.dps / CW.price, 2)}% on the price.`,
        `Property value at ${pc(CW.cap, 2)}%: $${f0(CW.noi)}m ÷ ${f4(CW.cap)} = $${f1(gavI)}m. NAV = ($${f1(gavI)}m + $${f0(CW.otherAssets)}m − $${f0(CW.debt)}m) ÷ ${f0(CW.shares)}m = $${f2(navI)} a share.`,
        `Price ÷ NAV − 1 = ${f2(CW.price)} ÷ ${f2(navI)} − 1 = ${pc(CW.price / navI - 1, 1)}%. At $${f2(CW.price)}, the stock market values the buildings at a cap rate of ${f0(CW.noi)} ÷ (${f2(CW.price)} × ${f0(CW.shares)} + ${f0(CW.debt)} − ${f0(CW.otherAssets)}) = ${pc(impliedCapI, 2)}%.`,
      ],
      answer: `A ${pc(-CD.premium, 1)}% discount to NAV of $${f2(CD.nav)}: the market is pricing Calloway’s warehouses at a ${pc(CD.impliedCap, 2)}% cap rate, not ${pc(CW.cap, 2)}%.`,
      interpretation: 'The discount is cheap only if the private-market cap rate is right. Listed prices react to interest rates at once; appraisals and private deals follow months later. A discount can be the stock market seeing a fall in property values before appraisals do.' },
  ],
  demo: [
    { widget: 're-riverside', intro: 'Change the exit cap rate, rent growth, the loan’s size and its interest rate. Watch when the levered IRR drops below the unlevered IRR, and when the DSCR falls below the 1.25× covenant.' },
    { widget: 're-reit', intro: 'Value Calloway Industrial REIT at different private-market cap rates and share prices, and see how the premium or discount to NAV and the cap rate implied by the share price move.' },
  ],
  mistakes: [
    { title: 'Subtracting mortgage payments from NOI', html: 'NOI is before debt service. Two identical buildings have the same NOI whether one is mortgaged or not; the loan payments come out of the equity’s cash flow, below NOI. Capital spending and depreciation are not in NOI either.' },
    { title: 'Using this year’s NOI with a forward cap rate', html: `By convention a cap rate is on next year’s NOI. Riverside’s ${pc(R.goingInCap, 1)}% is $${f2(RV.noi)}m of year-1 NOI on the price; its sale price uses year-8 NOI, the year after the sale. Mixing years overstates or understates value by a year’s growth.` },
    { title: 'Assuming debt always raises returns', html: `Leverage raises the expected return to equity only if the property earns more than the debt costs. At a 7.50% loan rate Riverside’s levered IRR (${pc(R.highRate.leveredIrr, 2)}%) is below its unlevered IRR (${pc(R.highRate.unleveredIrr, 2)}%). Even when leverage is positive, it raises risk: the equity absorbs every change in value.` },
    { title: 'Assuming the exit cap rate equals today’s', html: `Selling at the going-in cap rate assumes nothing changes in ${RV.hold} years. Riverside’s IRR falls from ${pc(R.sameCap.unleveredIrr, 2)}% to ${pc(I.unleveredIrr, 2)}% with a half-point higher exit cap rate. Check how much of a projected return depends on the exit.` },
    { title: 'Treating FFO as cash available for dividends', html: 'Nareit says FFO is not a measure of cash flow or dividend capacity. Buildings need recurring capital spending, and straight-lined rent is not cash yet: use AFFO (and check its definition) to judge whether a dividend is covered.' },
  ],
  application: [
    { p: `<b>Did Northfield pay a sensible price?</b> At $${f1(RV.price)} million Riverside’s going-in cap rate is ${pc(R.goingInCap, 1)}%. Its expected unlevered IRR of ${pc(I.unleveredIrr, 2)}% is only modestly above the ${pc(RV.loan.rate, 2)}% that a lender charges on a first mortgage, and that IRR already assumes ${pc(RV.growth, 0)}% rent growth and a sale at ${pc(RV.exitCap, 1)}%. The analyst tells the committee that the price is full: the return depends on rent growth continuing.` },
    { p: `<b>The loan.</b> At ${pc(RV.loan.ltv, 0)}% LTV, a DSCR of ${f2(I.dscr)}× and a ${pc(I.debtYield, 0)}% debt yield, the loan is comfortably within its covenants today. It lifts the expected IRR to ${pc(I.leveredIrr, 2)}%, but leaves only a thin margin of positive leverage: if Northfield had to refinance at 7.50%, the debt would lower its return rather than raise it.` },
    { p: `<b>Ashgrove and the REIT fund.</b> The listed REIT fund’s value moves with the stock market; Ashgrove’s with appraisals. Calloway trades at a ${pc(-CD.premium, 1)}% discount to NAV, which says listed investors value warehouses like Riverside at a cap rate of about ${pc(CD.impliedCap, 1)}%, higher than the ${pc(R.goingInCap, 1)}% Northfield paid. If private cap rates move up towards that level, Riverside and Ashgrove will be marked down, just later.` },
    { case: `The committee keeps Riverside and its loan but asks for a yearly check of the DSCR and LTV against the covenants, and notes that real estate is already ${pc(reClass.actual - reClass.policy, 1)} points over its policy weight. The next lesson turns to the endowment’s other real assets: commodities and infrastructure, which are ${pc(NORTHFIELD.classes.find((c) => c.id === 'realAssets').policy - NORTHFIELD.classes.find((c) => c.id === 'realAssets').actual, 0)} point below their target.` },
  ],
  summary: [
    'NOI is rent collected plus other income less operating costs, before financing, depreciation, income tax and major capital spending.',
    `The cap rate is next year’s NOI ÷ value; value = NOI ÷ cap rate. Cap rates are roughly the required return less growth, and rise with interest rates and risk. Riverside: ${pc(R.goingInCap, 1)}%.`,
    `A property’s unlevered IRR comes from its price and costs, NOI and sale price. Riverside: ${pc(I.unleveredIrr, 2)}%, sensitive to the exit cap rate.`,
    `Debt raises the expected return to equity when the property earns more than the debt costs (Riverside: ${pc(I.leveredIrr, 2)}% levered) and lowers it when it does not; it always raises risk. Lenders watch LTV, DSCR and debt yield.`,
    'Core, value-add and opportunistic strategies take increasing risk; private funds report appraisal-based values, listed REITs market prices.',
    `A REIT is judged on FFO, AFFO (for dividend cover) and its premium or discount to NAV. Calloway: ${pc(-CD.premium, 1)}% below NAV.`,
  ],
  glossary: [
    { term: 'Net operating income', def: 'A property’s rent collected plus other income, less the owner’s operating expenses; before debt service, depreciation, income tax and major capital spending. Abbreviated NOI.' },
    { term: 'Capitalisation rate', def: 'A property’s next-year net operating income divided by its value or price: its income yield. Value = NOI ÷ cap rate. Also called the cap rate.' },
    { term: 'Loan-to-value ratio', def: 'A loan’s balance divided by the value of the property securing it. Abbreviated LTV.' },
    { term: 'Debt yield', def: 'A property’s net operating income divided by the loan on it: the income yield a lender would earn if it took over the property.' },
    { term: 'Real estate investment trust', def: 'A company that owns (or finances) income-producing property and, to avoid corporate income tax, pays most of its taxable income to shareholders as dividends. Abbreviated REIT.' },
    { term: 'Funds from operations', def: 'A REIT’s net income with real-estate depreciation, amortisation and impairments added back and gains or losses on property sales taken out (Nareit’s definition). Abbreviated FFO.' },
    { term: 'Adjusted funds from operations', def: 'Funds from operations less recurring capital spending and non-cash items such as straight-line rent; a closer guide to cash available for dividends, with no single standard definition. Abbreviated AFFO.' },
  ],
  references: [
    { text: 'US Securities and Exchange Commission, Office of Investor Education and Advocacy. <i>Investor Bulletin: Real Estate Investment Trusts (REITs)</i> (December 2011).', url: 'https://www.sec.gov/files/reits.pdf', checked: '2026-12-19' },
    { text: 'Nareit (2018). <i>Nareit Funds From Operations White Paper – 2018 Restatement</i>.', url: 'https://www.reit.com/sites/default/files/2018-FFO-white-paper-(11-27-18).pdf', checked: '2026-12-19' },
  ],
  checks: [
    // the case and holdings
    { what: 'Price', value: 64, shown: 64.0, tol: 0.05 }, { what: 'NOI', value: 3.52, shown: 3.52 }, { what: 'Size', value: 620000, shown: 620000 },
    { what: 'Occupancy', value: 97, shown: 97 }, { what: 'Ashgrove', value: 150, shown: 150 }, { what: 'REIT fund', value: 48, shown: 48 },
    { what: 'Real estate total', value: 150 + 64 * 1.015 - 0.55 * 64 + 48, shown: 228, tol: 0.5 },
    { what: 'Real estate weight', value: 9.5, shown: 9.5, tol: 0.05 }, { what: 'Policy weight', value: 9, shown: 9 },
    { what: 'Over policy', value: 9.5 - 9, shown: 0.5, tol: 0.05 }, { what: 'Real assets under target', value: 6 - 5, shown: 1, tol: 0.5 },
    // cap rates
    { what: 'Going-in cap', value: 3.52 / 64 * 100, shown: 5.5, tol: 0.05 },
    { what: 'Growth', value: 3, shown: 3 }, { what: 'Cap + growth', value: 5.5 + 3, shown: 8.5, tol: 0.05 },
    { what: 'Value at 5%', value: 3.52 / 0.05, shown: 70.4, tol: 0.05 }, { what: 'Value at 6%', value: 3.52 / 0.06, shown: 58.7, tol: 0.05 },
    { what: 'Up', value: (70.4 / 64 - 1) * 100, shown: 10, tol: 0.5 }, { what: 'Down', value: (1 - 3.52 / 0.06 / 64) * 100, shown: 8, tol: 0.5 },
    { what: 'Rates in text', value: 5.0 + 6.0, shown: 11.0, tol: 0.05 },
    // unlevered
    { what: 'Hold', value: 7, shown: 7 }, { what: 'Exit cap', value: 6.0, shown: 6.0, tol: 0.05 },
    { what: 'Buy cost', value: 1.5, shown: 1.5, tol: 0.05 }, { what: 'Sell cost', value: 2, shown: 2 },
    ...base.path.map((n, i) => ({ what: `NOI year ${i + 1}`, value: n, shown: +noiPath[i].toFixed(2) })),
    { what: 'Year-8 NOI', value: 3.52 * 1.03 ** 7, shown: 4.329, tol: 0.0005 },
    { what: 'Outlay', value: 64 * 1.015, shown: 64.96 },
    { what: 'Sale', value: 3.52 * 1.03 ** 7 / 0.06, shown: 72.15 },
    { what: 'Sale net', value: 3.52 * 1.03 ** 7 / 0.06 * 0.98, shown: 70.71 },
    { what: 'Year-7 flow', value: 3.52 * 1.03 ** 6 + 3.52 * 1.03 ** 7 / 0.06 * 0.98, shown: +I.unleveredFlows[7].toFixed(2) },
    { what: 'Unlevered IRR', value: base.unlevIrr * 100, shown: 6.91 },
    { what: 'Same-cap IRR', value: same.unlevIrr * 100, shown: 7.98 },
    { what: 'Exit-cap cost', value: (same.unlevIrr - base.unlevIrr) * 100, shown: 1.1, tol: 0.05 },
    { what: 'No-cost IRR', value: noCost.unlevIrr * 100, shown: 8.50 },
    { what: 'Unlevered multiple', value: base.unlev.slice(1).reduce((s, x) => s + x, 0) / base.outlay, shown: 1.50 },
    // loan
    { what: 'LTV', value: 55, shown: 55 }, { what: 'Loan', value: 0.55 * 64, shown: 35.2, tol: 0.05 },
    { what: 'Loan rate', value: 5.95, shown: 5.95 }, { what: 'Amortisation', value: 30, shown: 30 }, { what: 'Growth factor', value: 1.0595, shown: 1.0595 },
    { what: 'Payment', value: 35.2 * 0.0595 / (1 - 1.0595 ** -30), shown: 2.544, tol: 0.0005 },
    { what: 'Year-1 interest', value: 35.2 * 0.0595, shown: 2.094, tol: 0.0005 },
    { what: 'Year-1 principal', value: base.pay - 35.2 * 0.0595, shown: 0.449, tol: 0.0005 },
    { what: 'Equity', value: 64.96 - 35.2, shown: 29.76 },
    { what: 'Equity 1dp (case paragraph)', value: 64.96 - 35.2, shown: 29.8, tol: 0.05 },
    { what: 'Covenant LTV', value: 65, shown: 65 },
    { what: 'DSCR', value: 3.52 / base.pay, shown: 1.38 }, { what: 'Covenant DSCR', value: covenant, shown: 1.25 },
    { what: 'Debt yield', value: 3.52 / 35.2 * 100, shown: 10.0, tol: 0.05 }, { what: 'Debt yield 0dp', value: 10, shown: 10 },
    { what: 'Balance at exit', value: base.bal, shown: 31.44 },
    ...I.rows.map((r, t) => ({ what: `Balance year ${t + 1}`, value: (() => { let b = 35.2; for (let k = 0; k <= t; k++) b -= base.pay - b * 0.0595; return b; })(), shown: +r.balance.toFixed(2) })),
    ...I.leveredFlows.map((c, t) => ({ what: `Equity flow ${t}`, value: base.lev[t], shown: +c.toFixed(2) })),
    { what: 'Levered IRR', value: base.levIrr * 100, shown: 7.88 },
    { what: 'Equity multiple', value: base.lev.slice(1).reduce((s, x) => s + x, 0) / base.equity, shown: 1.63 },
    { what: 'Leverage adds', value: (base.levIrr - base.unlevIrr) * 100, shown: 1.0, tol: 0.05 },
    { what: 'Year-1 equity cash', value: 3.52 - base.pay, shown: 0.976, tol: 0.0005 },
    { what: 'Year-1 equity cash 2dp', value: 3.52 - base.pay, shown: 0.98, tol: 0.006 },
    { what: 'Cash-on-cash', value: (3.52 - base.pay) / base.equity * 100, shown: 3.28 },
    { what: 'Cash-on-cash 1dp', value: (3.52 - base.pay) / base.equity * 100, shown: 3.3, tol: 0.05 },
    { what: 'Loan constant', value: base.pay / 35.2 * 100, shown: 7.23 },
    { what: 'High-rate levered', value: hi.levIrr * 100, shown: 6.31 },
    { what: 'High-rate unlevered', value: hi.unlevIrr * 100, shown: 6.91 },
    { what: 'High-rate DSCR', value: hi.dscr, shown: 1.18 },
    { what: 'High rate', value: 7.5, shown: 7.50 },
    { what: 'Max loan at 7.5%', value: maxLoanHi, shown: 33.26 },
    { what: 'Max LTV at 7.5%', value: maxLoanHi / 64 * 100, shown: 52, tol: 0.5 },
    // REIT rules (SEC bulletin)
    { what: 'REIT year', value: 1960, shown: 1960 }, { what: 'Asset test', value: 75, shown: 75 }, { what: 'Shareholders', value: 100, shown: 100 },
    { what: 'Payout', value: 90, shown: 90 }, { what: 'Non-traded fees', value: 9 + 10, shown: 19 }, { what: 'Months to NAV', value: 18, shown: 18 },
    { what: 'FFO year', value: 1991, shown: 1991 },
    // Calloway
    { what: 'Net income', value: 210, shown: 210 }, { what: 'Depreciation', value: 160, shown: 160 }, { what: 'Gains', value: 25, shown: 25 },
    { what: 'Impairments', value: 0, shown: 0 }, { what: 'Capex', value: 40, shown: 40 }, { what: 'SL rent', value: 15, shown: 15 },
    { what: 'Calloway NOI', value: 520, shown: 520 }, { what: 'Cap', value: 5.75, shown: 5.75 }, { what: 'Other assets', value: 150, shown: 150 },
    { what: 'Debt', value: 3400, shown: 3400 }, { what: 'Shares', value: 150, shown: 150 }, { what: 'Price', value: 36.8, shown: 36.80 }, { what: 'DPS', value: 1.7, shown: 1.70 },
    { what: 'FFO', value: ffoI, shown: 345 }, { what: 'Engine FFO', value: CD.ffo, shown: 345 },
    { what: 'FFO/share', value: 345 / 150, shown: 2.30 }, { what: 'P/FFO', value: 36.8 / 2.3, shown: 16.0, tol: 0.05 },
    { what: 'AFFO', value: affoI, shown: 290 }, { what: 'AFFO/share', value: 290 / 150, shown: 1.93 },
    { what: 'Payout of AFFO', value: 1.7 / (290 / 150) * 100, shown: 88, tol: 0.5 },
    { what: 'Dividend yield', value: 1.7 / 36.8 * 100, shown: 4.62 },
    { what: 'Gross assets', value: 520 / 0.0575, shown: 9043.5, tol: 0.05 },
    { what: 'NAV', value: navI, shown: 38.62 },
    { what: 'Premium', value: (36.8 / navI - 1) * 100, shown: -4.7, tol: 0.05 },
    { what: 'Discount', value: (1 - 36.8 / navI) * 100, shown: 4.7, tol: 0.05 },
    { what: 'Implied cap', value: impliedCapI * 100, shown: 5.93 },
    { what: 'Implied cap 1dp', value: impliedCapI * 100, shown: 5.9, tol: 0.05 },
    // the apartment block
    { what: 'Apt rent', value: 2.4, shown: 2.40 }, { what: 'Apt vacancy', value: 5, shown: 5 }, { what: 'Apt vacancy factor', value: 0.05, shown: 0.05 },
    { what: 'Apt other', value: 0.1, shown: 0.10 }, { what: 'Apt opex', value: 0.9, shown: 0.90 },
    { what: 'Apt cap', value: 5.25, shown: 5.25 }, { what: 'Apt cap 2', value: 5.75, shown: 5.75 },
    { what: 'Apt collected', value: 2.4 * 0.95, shown: 2.28 },
    { what: 'Apt NOI', value: 2.4 * 0.95 + 0.1 - 0.9, shown: 1.48 },
    { what: 'Apt value', value: 1.48 / 0.0525, shown: 28.19 }, { what: 'Apt value 1dp', value: 1.48 / 0.0525, shown: 28.2, tol: 0.05 },
    { what: 'Apt value 2', value: 1.48 / 0.0575, shown: 25.74 }, { what: 'Apt value 2 1dp', value: 1.48 / 0.0575, shown: 25.7, tol: 0.05 },
    { what: 'Apt fall', value: (1 - 5.25 / 5.75) * 100, shown: 8.7, tol: 0.05 },
    // smoothing (SIMULATED)
    { what: 'REIT vol', value: volReitI * 100, shown: +(SM.volReit * 100).toFixed(1), tol: 0.05 }, { what: 'Ashgrove vol', value: volAshI * 100, shown: +(SM.volReported * 100).toFixed(1), tol: 0.05 },
    { what: 'Correlation', value: corrI, shown: +SM.corrReitReported.toFixed(2) }, { what: 'Quarters', value: 66, shown: QUARTERS.length },
  ],
};

function f4(x) { return x.toFixed(4); }
