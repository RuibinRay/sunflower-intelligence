// what-makes-an-investment-alternative.js — F11 · What makes an investment alternative. Content only; exercises are in
// what-makes-an-investment-alternative.ex.js.
// Figures from case.js: NORTHFIELD (policy and actual weights, unfunded commitments, spending rule), DERIVED.northfield,
// MARKET (F10's expected market return), IRONBRIDGE.secondaryBid and DERIVED.ironbridge.navNorthfield, ANA (F06),
// REAL_ESTATE_HOLDINGS and REAL_ASSETS_HOLDINGS (the listed funds inside two classes), Ashgrove via DERIVED.smoothing.re
// (a preview of module 4). Yale's targets and rules and the SEC's accredited-investor tests are real and sourced.
// Every number is computed here and restated in `checks`.
import { NORTHFIELD, MARKET, IRONBRIDGE, ANA, REAL_ESTATE_HOLDINGS, REAL_ASSETS_HOLDINGS, SERIES, QUARTERS, QSERIES, SMOOTHING, DERIVED as D } from './case.js?v=52';

const f0 = (x) => x.toLocaleString('en-US', { maximumFractionDigits: 0 });
const f1 = (x) => x.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const f2 = (x) => x.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const pc = (x, d = 1) => (x * 100).toFixed(d);
const sgn = (x, fmt = f0) => (x > 0 ? `+${fmt(x)}` : x < 0 ? `−${fmt(-x)}` : fmt(0));

// ---------------------------------------------------------------- Northfield's portfolio on 30 June 2029
const NF = NORTHFIELD, T = NF.total, cls = Object.fromEntries(NF.classes.map((c) => [c.id, c]));
const val = (id) => cls[id].actual * T, pol = (id) => cls[id].policy * T, gap = (id) => (cls[id].actual - cls[id].policy) * T;
const traditional = ['publicEquity', 'bonds', 'cash'];
const altIds = NF.classes.map((c) => c.id).filter((id) => !traditional.includes(id));
const altShare = altIds.reduce((s, id) => s + cls[id].actual, 0), altValue = altShare * T;
const reit = REAL_ESTATE_HOLDINGS.reitFund.value, comm = REAL_ASSETS_HOLDINGS.commodityFund.value;
const illiquid = val('buyouts') + val('venture') + (val('realEstate') - reit) + val('privateCredit') + (val('realAssets') - comm);
const liquid = traditional.reduce((s, id) => s + val(id), 0);
const unfunded = NF.classes.reduce((s, c) => s + (c.unfunded ?? 0), 0);
const spending = NF.spendingRate * NF.trailingAverage;
const insensitive = cls.bonds.actual + cls.cash.actual + cls.hedgeFunds.actual;      // Yale's “market-insensitive” assets
// ---------------------------------------------------------------- Yale (Yale News, 27 September 2019): fiscal 2020 targets
const YALE = { absoluteReturn: 0.23, venture: 0.215, buyouts: 0.165, foreignEquity: 0.1375, realEstate: 0.10, bondsCash: 0.07, naturalResources: 0.055, domesticEquity: 0.0275 };
const yaleAlt = YALE.absoluteReturn + YALE.venture + YALE.buyouts + YALE.realEstate + YALE.naturalResources;
const yaleTrad = YALE.foreignEquity + YALE.bondsCash + YALE.domesticEquity;
const yaleMinInsensitive = 0.30, yaleMaxIlliquid = 0.50, yale10 = 0.111, yale20 = 0.114;
// ---------------------------------------------------------------- the price of liquidity
const rm = MARKET.rf + MARKET.mrp;                    // F10's expected return on the market
const prem = 0.03, rp = rm + prem, disc = 1 - IRONBRIDGE.secondaryBid, h = 5;
const soldAfter = (H) => (1 + rp) * (1 - disc) ** (1 / H) - 1;
const breakEven = Math.log(1 / (1 - disc)) / Math.log((1 + rp) / (1 + rm));
const premNeeded = (1 + rm) / (1 - disc) ** (1 / h) - 1 - rm;
const ibNav = D.ironbridge.navNorthfield, ibBid = IRONBRIDGE.secondaryBid * ibNav, ibLoss = ibNav - ibBid;
// ---------------------------------------------------------------- smoothing preview (module 4; SIMULATED)
const S = D.smoothing.re;
// ---------------------------------------------------------------- independent recomputations for checks
const chk = {
  bo: (0.175 - 0.15) * 2400, vc: (0.07 - 0.06) * 2400, re: (0.095 - 0.09) * 2400, pcr: (0.065 - 0.07) * 2400, ra: (0.05 - 0.06) * 2400, pe: (0.29 - 0.30) * 2400, bd: (0.105 - 0.12) * 2400,
  illiquid: 420 + 168 + (228 - 48) + 156 + (120 - 36), unfunded: 230 + 75 + 40 + 95 + 60,
  breakEven: Math.log(1 / 0.9) / Math.log(1.1333 / 1.1033),
  sold5: 1.1333 * 0.9 ** 0.2 - 1,
  qVolReit: (() => { const q = QUARTERS.map((_, k) => SERIES.reit.slice(3 * k, 3 * k + 3).reduce((p, x) => p * (1 + x), 1) - 1); const m = q.reduce((s, x) => s + x, 0) / q.length; return 2 * Math.sqrt(q.reduce((s, x) => s + (x - m) ** 2, 0) / (q.length - 1)); })(),
  qVolUns: (() => { const q = QSERIES.reReported, u = q.slice(1).map((x, t) => (x - SMOOTHING.re * q[t]) / (1 - SMOOTHING.re)); const m = u.reduce((s, x) => s + x, 0) / u.length; return 2 * Math.sqrt(u.reduce((s, x) => s + (x - m) ** 2, 0) / (u.length - 1)); })(),
  qVolRep: (() => { const q = QSERIES.reReported; const m = q.reduce((s, x) => s + x, 0) / q.length; return 2 * Math.sqrt(q.reduce((s, x) => s + (x - m) ** 2, 0) / (q.length - 1)); })(),
};

const rows = NF.classes.map((c) => [c.name, `${pc(c.policy)}%`, `${pc(c.actual)}%`, f0(c.actual * T), sgn((c.actual - c.policy) * T), c.unfunded ? f0(c.unfunded) : '—']);

export default {
  slug: 'what-makes-an-investment-alternative',
  title: 'What makes an investment alternative',
  blurb: 'Private equity, venture capital, hedge funds, real estate, private credit and real assets: what they share, how each earns its return, what it costs to lock money up, and how the Northfield University Endowment holds them.',
  status: 'reviewed',
  objectives: [
    'Explain the traits that make an investment alternative: illiquidity, private valuation, manager-driven returns, leverage, high fees and restricted access.',
    'Distinguish the main families of alternatives by how each earns its return.',
    'Calculate the return on a private investment that has to be sold early at a discount, and the holding period at which an illiquidity premium pays for that risk.',
    'Compare an endowment’s actual weights with its policy portfolio, in percentages and dollars.',
    'Explain why returns reported for private assets cannot be compared directly with listed returns.',
  ],
  prerequisites: [
    { lesson: 'f06/measuring-returns', why: 'Holding-period, geometric and time- and money-weighted returns.' },
    { lesson: 'f06/funds-and-indexing', why: 'Index funds, fees and their drag: the cheap alternative every alternative is judged against.' },
    { lesson: 'f10/leveraged-buyouts', why: 'How a buyout makes money for its sponsor: F11 now looks at it from the investors in the sponsor’s fund.' },
  ],
  case: 'lantern',
  concept: [
    { case: `It is September 2029. You are the analyst at the <b>${NF.name}</b> (fictional), which managed $${f0(T)} million on 30 June 2029 and pays the university ${pc(NF.spendingRate)}% a year of its average value over the last twelve quarters: $${f1(spending)} million this year. More than half of it, $${f0(altValue)} million (${pc(altShare)}%), is in assets that are not listed shares, bonds or cash. The chief investment officer wants you to understand those holdings before the investment committee meets.` },
    { p: 'An <g>alternative investment</g> is anything other than the three traditional asset classes: listed shares, bonds and cash. The definition is negative, so the group is varied, but the investments in it tend to share six traits. Not every alternative has all six; most have several.' },
    { list: [
      '<b>Illiquidity.</b> A private fund ties money up for ten years or more; a property or a stake in a private company can take months to sell and may sell only at a discount. Listed shares can be sold in seconds at a quoted price.',
      '<b>Private valuation.</b> There is no market price. The value is an estimate: an appraisal of a building, or a manager’s mark on a company it owns. Estimates move slowly and smoothly, which matters for every statistic computed from them.',
      '<b>Manager-driven returns.</b> An <g>index fund</g> gives you the market. In private equity, venture capital and hedge funds there is no index to buy: you get the manager you choose, and the gap between good and bad managers is wide.',
      '<b>Leverage.</b> Buyouts borrow against the companies they buy, property is financed with mortgages, many hedge funds and credit funds borrow. <g>Leverage</g> magnifies both gains and losses.',
      '<b>High fees.</b> Typically a management fee of 1–2% a year plus a share of the profits, against a few hundredths of a percent for an index fund. Fund structures, fees and carry shows how they work.',
      '<b>Restricted access.</b> Most private funds may be sold only to investors that the law treats as able to bear the risk, and the minimum commitment is often millions of dollars.',
    ] },
    { h: 'The families and how each earns its return' },
    { table: {
      caption: 'The main alternatives, the engine of each one’s return, and Northfield’s holdings in the case (all fictional)',
      head: ['Family', 'Where the return comes from', 'In the case'],
      rows: [
        ['Buyouts (private equity)', 'Buying mature companies with mostly borrowed money, improving them and selling them: profit growth, debt repaid, and any rise in the price multiple', 'Ironbridge Capital Partners IV'],
        ['Venture capital', 'Minority stakes in young companies; most fail, and a few huge successes pay for all the losses', 'Larkspur Ventures III and IV'],
        ['Private credit', 'Interest on loans to mid-sized companies, at a spread over a floating rate, less losses on defaults', 'Tern Direct Lending Fund II'],
        ['Hedge funds', 'A manager’s strategy: long and short positions, arbitrage, macro bets; the return depends on skill and on the risks taken', 'Saltire, Kittiwake and Meridian'],
        ['Real estate', 'Rent, minus costs, plus or minus changes in property values; often levered', 'Ashgrove Core Property Fund; Riverside Distribution Centre'],
        ['Infrastructure', 'Long-term contracted or regulated payments for an essential asset, often linked to inflation', 'Tamsin Infrastructure Partners II (Sedge Valley Hospital)'],
        ['Commodities', 'Futures: changes in the spot price, the roll from one contract to the next, and interest on the cash held as collateral', 'Harbourline Broad Commodity Index Fund'],
      ],
      align: ['left', 'left', 'left'],
      note: 'Each family has its own lesson in this course; Fund structures, fees and carry and Measuring private returns cover what they share.',
    } },
    { p: `Northfield holds each family to a target weight. The <g>policy portfolio</g> is the long-run mix the investment committee has approved; the actual weights drift as markets move and as private funds call and return money. Alongside its holdings, Northfield has $${f0(unfunded)} million of <g>unfunded commitments</g>: money it has promised to private funds that they have not yet asked for.` },
    { table: {
      caption: `Northfield University Endowment on 30 June 2029 (fictional; total $${f0(T)} million)`,
      head: ['Asset class', 'Policy', 'Actual', 'Actual ($m)', 'Over (+) or under (−) policy ($m)', 'Unfunded commitments ($m)'],
      rows,
      align: ['left', 'right', 'right', 'right', 'right', 'right'],
      foot: [['Total', '100.0%', '100.0%', f0(T), '0', f0(unfunded)]],
      note: `The over and under amounts are (actual − policy) × $${f0(T)} million. Real estate includes $${f0(reit)} million in a listed REIT index fund and real assets $${f0(comm)} million in a commodity index fund; the rest of both classes is private.`,
    } },
    { callout: 'key', title: 'How private is Northfield?', html: `Take out the two listed funds and the illiquid holdings are $${f0(illiquid)} million, ${pc(illiquid / T)}% of the endowment. Hedge funds ($${f0(val('hedgeFunds'))} million) can be redeemed, but only quarterly or monthly with notice. The fully liquid assets, public equity, bonds and cash, are $${f0(liquid)} million.` },
  ],
  theory: [
    { h: 'The illiquidity premium' },
    { p: `Why lock money up? Because investors who can wait should be paid for waiting. An <g>illiquidity premium</g> is the extra expected return an investor demands for holding an asset that cannot be sold quickly at a fair price. Northfield can bear illiquidity better than most investors: it exists in perpetuity, its spending is ${pc(NF.spendingRate)}% a year of a smoothed value, and it has no depositors who can demand their money back. An investor that must be able to sell at any moment should not hold assets that cannot be sold.` },
    { p: `The premium is not free money. If Northfield ever had to sell a fund stake before the fund wound up, it would sell on the <g>secondary market</g>, usually at a discount to the stake’s <g>net asset value</g>. A buyer has offered ${pc(IRONBRIDGE.secondaryBid, 0)}% of NAV for Northfield’s $${f2(ibNav)} million stake in Ironbridge IV: $${f2(ibBid)} million, a loss of $${f2(ibLoss)} million the moment it sold. A premium earned slowly can be lost in one forced sale.` },
    { p: 'Suppose a private investment is expected to earn r<sub>p</sub> a year and a listed one r<sub>m</sub>, and the private one is sold after h years at a discount d to its value. Its annualised return is then (1 + r<sub>p</sub>) × (1 − d)<sup>1/h</sup> − 1. The private investment wins only if it is held long enough for the extra return to make up the discount:' },
    { math: String.raw`h^{*} = \frac{\ln\big(1/(1-d)\big)}{\ln\big((1+r_p)/(1+r_m)\big)}` },
    { p: `Take F10’s expected market return, ${pc(MARKET.rf, 2)}% + ${pc(MARKET.mrp, 1)}% = ${pc(rm, 2)}%, a premium of ${pc(prem, 0)} percentage points, so r<sub>p</sub> = ${pc(rp, 2)}%, and a ${pc(disc, 0)}% discount. The break-even holding period is ln(1/${f2(1 - disc)}) ÷ ln(${(1 + rp).toFixed(4)}/${(1 + rm).toFixed(4)}) = ${f1(breakEven)} years. Sold after ${h} years, the private investment returns ${pc(soldAfter(h), 2)}% a year, only ${pc(soldAfter(h) - rm, 2)} points more than the market; to break even after ${h} years it needs a premium of at least ${pc(premNeeded, 2)} points.` },
    { callout: 'warn', title: 'A premium is expected, not promised', html: 'Whether private assets have earned more than listed ones after fees is one of the most argued questions in finance; the answer differs by asset class, period and manager. Measuring private returns shows how to test it for a single fund. What is not in doubt is the cost side: fees, the discount on a forced sale and the risk of picking a poor manager.' },
    { p: 'Illiquidity costs more than the discount on a forced sale. Three other costs are easy to miss. First, an illiquid portfolio cannot be rebalanced: when listed shares fall, the private holdings cannot be sold to buy them back to target, so the mix drifts for years. Second, the investor carries promises as well as assets: a fund can call committed money at any time in its investment period, and calls do not stop in a recession. Third, the investor is tied to the manager: if the team leaves or the strategy goes wrong, there is no exit at a fair price. A premium has to pay for all of these, not just for the wait.' },
    { p: 'The return also depends on whom you invest with far more than in listed markets. Two index funds tracking the same index earn almost the same return; two buyout funds raised in the same year can differ by many points a year, and a venture fund’s result can depend on one company. That dispersion is why the Yale approach stresses picking managers, why due diligence gets a lesson of its own, and why a premium earned by the average fund may not be earned by yours.' },
    { h: 'The endowment model' },
    { p: `Yale University’s endowment, run by David Swensen as chief investment officer from 1985 to 2021, made the case that a long-lived institution should hold most of its money in equity-like assets and much of that in alternatives, whose returns depend on choosing skilled managers. Its fiscal 2020 targets, announced in September 2019, put ${pc(YALE.absoluteReturn)}% in absolute return (hedge-fund strategies), ${pc(YALE.venture)}% in venture capital, ${pc(YALE.buyouts)}% in buyouts, ${pc(YALE.realEstate)}% in real estate and ${pc(YALE.naturalResources)}% in natural resources: ${pc(yaleAlt)}% in alternatives, against ${pc(yaleTrad)}% in listed shares, bonds and cash. Two rules limit the risk: at least ${pc(yaleMinInsensitive, 0)}% in assets that do not move with the stock market (cash, bonds and absolute return) and at most ${pc(yaleMaxIlliquid, 0)}% in illiquid assets.` },
    { p: `Yale reported returns of ${pc(yale10)}% a year over the ten years and ${pc(yale20)}% over the twenty years to June 2019. The approach is widely known as the endowment model, and Northfield’s policy is a milder version of it. Copying the weights does not copy the results: the approach depends on access to the best managers, which is scarce.` },
    { h: 'Who may invest' },
    { p: `Access is limited by law as well as by minimum sizes. In the United States, many of the offering exemptions that private funds rely on limit them to <g>accredited investors</g>. A person qualifies with net worth above $1 million, excluding the main home (alone or with a spouse or partner); or income above $200,000 in each of the last two years ($300,000 with a spouse or partner) and a reasonable expectation of the same this year; or certain securities licences (Series 7, 65 or 82). Entities such as companies, trusts and 501(c)(3) charities qualify with assets above $5 million. Northfield clears that test hundreds of times over. Ana Lim, from F06, with a $${f0(ANA.lump)} retirement account and $${f0(ANA.monthly)} a month, does not, and her route into these asset classes is listed vehicles: a REIT index fund, a commodity index fund or the shares of listed private-equity firms.` },
    { h: 'Why their returns don’t compare' },
    { p: `A listed share has a price every second. A private fund reports a NAV once a quarter, built from appraisals and the manager’s marks, which change slowly. The reported returns are smoothed: they look steadier than the assets really are, and they lag the market. Northfield’s core property fund, Ashgrove, values its buildings by external appraisal each quarter. Its reported returns have a volatility of ${pc(S.volReported)}% a year; the listed REIT index’s quarterly returns have a volatility of ${pc(S.volReit)}% (both SIMULATED, 2013–2029). Part of the gap is the smoothing: Smoothed returns and biases shows how to undo it, and Ashgrove’s volatility roughly doubles, to ${pc(S.volUnsmoothed)}%. Until then, any <g>Sharpe ratio</g> or correlation computed from reported private returns flatters the asset.` },
    { p: 'Private funds also report a money-weighted return, the IRR of the investors’ cash flows, rather than the time-weighted return that listed funds report, because the manager decides when money goes in and out. Yale’s own reports make the same distinction: time-weighted returns for its marketable assets, dollar-weighted IRRs for its illiquid ones. Measuring private returns explains both and how to put a private fund next to an index.' },
  ],
  formulas: [
    { id: 'wa-gap', name: 'Over- or underweight in dollars', tex: String.raw`\text{Gap} = (w_{\text{actual}} - w_{\text{policy}}) \times V`, where: [[String.raw`w_{\text{actual}}`, 'Actual weight of the asset class', 'decimal'], [String.raw`w_{\text{policy}}`, 'Policy (target) weight', 'decimal'], ['V', 'Total value of the portfolio', '$']], note: 'Positive: overweight. The gaps across all classes add up to zero.' },
    { id: 'wa-sold', name: 'Annualised return of an investment sold at a discount', tex: String.raw`r_h = (1 + r_p)(1 - d)^{1/h} - 1`, where: [['r_h', 'Annualised return actually earned', '% a year'], ['r_p', 'Expected return while held', '% a year'], ['d', 'Discount to value on the sale', 'decimal'], ['h', 'Years held', 'years']], assumptions: 'The value grows at r<sub>p</sub> a year and the whole stake is sold once, at the end.' },
    { id: 'wa-breakeven', name: 'Break-even holding period for an illiquidity premium', tex: String.raw`h^{*} = \frac{\ln\big(1/(1-d)\big)}{\ln\big((1+r_p)/(1+r_m)\big)}`, where: [['h^{*}', 'Years the investment must be held to match the listed alternative', 'years'], ['d', 'Discount on an early sale', 'decimal'], ['r_p', 'Expected return of the private investment', '% a year'], ['r_m', 'Expected return of the listed alternative', '% a year']], note: 'Sold before h*, the listed investment would have done better; after it, the private one wins. A bigger premium or a smaller discount shortens it.' },
  ],
  examples: [
    {
      level: 'simple', title: 'Where Northfield is over and under its policy', fictional: true,
      setup: `Northfield’s policy and actual weights are in the table above; the endowment is worth $${f0(T)} million. Which classes are overweight and underweight, and by how many dollars?`,
      steps: [
        `Apply Gap = (actual − policy) × V to each class. Buyouts: (${pc(cls.buyouts.actual)}% − ${pc(cls.buyouts.policy)}%) × $${f0(T)}m = ${sgn(gap('buyouts'))} million.`,
        `The other private classes: venture ${sgn(gap('venture'))}, real estate ${sgn(gap('realEstate'))}, private credit ${sgn(gap('privateCredit'))} and real assets ${sgn(gap('realAssets'))} ($ millions).`,
        `The listed classes: public equity ${sgn(gap('publicEquity'))} and bonds ${sgn(gap('bonds'))}; hedge funds and cash are on target.`,
        `Check: the gaps add up to zero, because the weights each add up to 100%: ${sgn(gap('buyouts'))} ${sgn(gap('venture'))} ${sgn(gap('realEstate'))} ${sgn(gap('privateCredit'))} ${sgn(gap('realAssets'))} ${sgn(gap('publicEquity'))} ${sgn(gap('bonds'))} = 0.`,
      ],
      answer: `Buyouts are $${f0(gap('buyouts'))} million overweight, the largest gap; venture and real estate are also over. Private credit is $${f0(-gap('privateCredit'))} million and real assets $${f0(-gap('realAssets'))} million under, and so are public equity and bonds.`,
      interpretation: 'The overweight private classes are the old programmes, whose funds have grown; the underweight ones are newer and still calling capital. Private weights cannot be fixed by trading: the endowment can only slow its new commitments to buyouts and speed up those to credit and real assets, and wait.',
    },
    {
      level: 'challenging', title: 'What a forced sale of the Ironbridge stake would cost', fictional: true,
      setup: `Northfield’s stake in Ironbridge Capital Partners IV has a NAV of $${f2(ibNav)} million, and a secondary buyer bids ${pc(IRONBRIDGE.secondaryBid, 0)}% of NAV. Suppose that when it committed, Northfield expected buyouts to earn ${pc(prem, 0)} points a year more than the market’s ${pc(rm, 2)}%. How much would a sale cost now, and how long must such an investment be held for the premium to cover a ${pc(disc, 0)}% discount?`,
      steps: [
        `The sale price: ${pc(IRONBRIDGE.secondaryBid, 0)}% × $${f2(ibNav)}m = $${f2(ibBid)} million, a loss of $${f2(ibLoss)} million against NAV.`,
        `The break-even holding period: h* = ln(1 ÷ ${f2(1 - disc)}) ÷ ln(${(1 + rp).toFixed(4)} ÷ ${(1 + rm).toFixed(4)}) = ${(Math.log(1 / (1 - disc))).toFixed(4)} ÷ ${(Math.log((1 + rp) / (1 + rm))).toFixed(4)} = ${f1(breakEven)} years.`,
        `Sold after ${h} years instead: (1 + ${pc(rp, 2)}%) × ${f2(1 - disc)}<sup>1/${h}</sup> − 1 = ${pc(soldAfter(h), 2)}% a year, against ${pc(rm, 2)}% from the market.`,
        `Sold after 1 year: (1 + ${pc(rp, 2)}%) × ${f2(1 - disc)} − 1 = ${pc(soldAfter(1), 2)}%: far below the market.`,
      ],
      answer: `A sale today would cost $${f2(ibLoss)} million of NAV. With a ${pc(prem, 0)}-point premium, the investment must be held about ${f1(breakEven)} years before a ${pc(disc, 0)}% discount on a sale stops it losing to the market.`,
      interpretation: 'The discount is a one-off cost and the premium accrues every year, so illiquid assets suit only money that will not be needed for many years. The same arithmetic warns that a premium of a point or two is quickly wiped out by a forced sale, and the discount on a sale is largest in a crisis, exactly when sellers are forced.',
    },
    {
      level: 'applied', title: 'Is Northfield running the endowment model?', fictional: true,
      setup: `The chief investment officer asks whether Northfield’s policy follows Yale’s approach and whether it meets Yale’s two risk rules. Treat Northfield’s hedge funds as Yale’s “absolute return”.`,
      steps: [
        `Alternatives: Northfield’s actual weights outside listed shares, bonds and cash add up to ${pc(altShare)}%; Yale’s fiscal 2020 targets put ${pc(yaleAlt)}% there.`,
        `Market-insensitive assets: Northfield’s bonds (${pc(cls.bonds.actual)}%), cash (${pc(cls.cash.actual)}%) and hedge funds (${pc(cls.hedgeFunds.actual)}%) make ${pc(insensitive)}%, below Yale’s ${pc(yaleMinInsensitive, 0)}% minimum.`,
        `Illiquid assets: $${f0(illiquid)} million, ${pc(illiquid / T)}% of the endowment, within Yale’s ${pc(yaleMaxIlliquid, 0)}% maximum.`,
        `Unfunded commitments: $${f0(unfunded)} million more will be called over the next few years, against $${f0(liquid)} million of liquid assets and $${f1(spending)} million of spending a year.`,
      ],
      answer: `Northfield is a milder version of the endowment model: ${pc(altShare)}% in alternatives against Yale’s ${pc(yaleAlt)}%. It is inside the illiquidity limit, but by Yale’s rule its buffer of market-insensitive assets, ${pc(insensitive)}%, is too thin by ${pc(yaleMinInsensitive - insensitive)} points.`,
      interpretation: `The buffer matters because spending and capital calls must be paid in cash in a bad year, when listed shares have fallen and private funds pay out little. Due diligence and allocation tests whether Northfield’s liquid assets would cover a stress year; the weights alone already show where to look.`,
    },
  ],
  demo: [{ widget: 'wa-lockup', intro: 'Set the premium you expect from a private investment, the discount on an early sale and when you might be forced to sell, and see whether locking money up pays.' }],
  mistakes: [
    { title: 'Treating a fund’s NAV as cash', html: `A private fund’s NAV is an estimate, and it can be turned into cash early only on the secondary market, at a discount: Northfield’s $${f2(ibNav)} million in Ironbridge IV would fetch $${f2(ibBid)} million today. Count it as an illiquid asset, not a reserve.` },
    { title: 'Reading smooth reported returns as low risk', html: `Ashgrove’s reported volatility of ${pc(S.volReported)}% reflects quarterly appraisals, not the risk of owning buildings. Compare private and listed assets only after unsmoothing (module 4).` },
    { title: 'Assuming “alternative” means “uncorrelated”', html: 'Buyouts are levered equity, private credit is lending to the same companies, and real estate falls in recessions. Many alternatives move with the stock market; their reported returns just show it late.' },
    { title: 'Forgetting the unfunded commitments', html: `Northfield’s private weights show what it holds, not what it has promised. Its $${f0(unfunded)} million of unfunded commitments will be called whether or not markets are kind, so they belong in any liquidity plan.` },
    { title: 'Copying an endowment’s weights and expecting its returns', html: 'The endowment model rests on choosing managers well, and the spread between good and bad managers in private markets is wide. Without that edge, the same weights deliver the fees and the illiquidity without the premium.' },
  ],
  application: [
    { p: `The investment committee’s papers for September list three questions about the alternatives programme. First, buyouts are $${f0(gap('buyouts'))} million over policy: should new buyout commitments slow? Second, private credit and real assets are under policy: how fast can the gap be closed when each new fund invests over three to five years? Third, is the programme earning its keep after fees? The first two are pacing questions, answered in Due diligence and allocation. The third needs the rest of module 1: what Northfield pays its managers (Fund structures, fees and carry) and how to compare a private fund’s return with the market’s (Measuring private returns).` },
    { p: `Before any of that, the committee wants a view on liquidity. Northfield’s liquid assets are $${f0(liquid)} million. Against them stand $${f1(spending)} million of spending a year and $${f0(unfunded)} million of commitments that will be called over several years. If listed shares fell sharply, the liquid assets would shrink just as private funds slowed their distributions, and the private share of the endowment would rise without a single trade. That is why an endowment sets limits like Yale’s on illiquid assets and keeps a buffer of bonds and cash.` },
    { p: 'The analyst’s first job is therefore to describe the programme in the committee’s own terms: how much is in each family against policy, how much is promised but not yet called, how much could be sold within a quarter, and how the returns being reported are measured. The tables in this lesson do the first three; the fourth needs care, because every number a private fund reports is an estimate made by the manager it is meant to judge.' },
    { callout: 'note', title: 'What to tell the committee', html: `Northfield holds ${pc(altShare)}% in alternatives and ${pc(illiquid / T)}% in illiquid assets, has $${f0(unfunded)} million of unfunded commitments, and is overweight its oldest private programmes. Locking money up is worth it only if the premium is earned and the endowment never has to sell early: with a ${pc(prem, 0)}-point premium, a ${pc(disc, 0)}% secondary discount takes ${f1(breakEven)} years to earn back. Reported private returns flatter their asset classes until they are unsmoothed.` },
  ],
  summary: [
    'An alternative investment is anything but listed shares, bonds and cash; alternatives are usually illiquid, privately valued, manager-driven, often levered, expensive and open only to qualified investors.',
    'Each family earns its return differently: buyouts from improving and selling levered companies, venture from a few big winners, private credit from interest, hedge funds from a manager’s strategy, real estate from rent, infrastructure from contracted payments, commodities from spot moves, the roll and collateral.',
    'An illiquidity premium pays long-term investors for locking money up; a forced sale at a discount d wipes it out unless the investment has been held for at least ln(1/(1 − d)) ÷ ln((1 + r<sub>p</sub>)/(1 + r<sub>m</sub>)) years.',
    `Northfield holds ${pc(altShare)}% in alternatives and ${pc(illiquid / T)}% in illiquid assets; buyouts are overweight its policy and private credit and real assets underweight, and it has $${f0(unfunded)} million of unfunded commitments.`,
    'Yale’s endowment model puts most of the portfolio in equity-like alternatives but limits illiquid assets and keeps a buffer of market-insensitive ones.',
    'In the US most private funds are open only to accredited investors: $1 million of net worth excluding the home, $200,000 of income ($300,000 jointly), certain licences, or $5 million of assets for an entity.',
    'Reported private returns are appraisal-based, smoothed and money-weighted, so they cannot be set beside listed returns without adjustment.',
  ],
  glossary: [
    { term: 'Alternative investment', def: 'Any investment other than listed shares, bonds and cash, such as private equity, venture capital, hedge funds, real estate, private credit, infrastructure and commodities. Alternatives are usually less liquid, privately valued and more expensive to own.' },
    { term: 'Illiquidity premium', def: 'The extra expected return investors demand for holding an asset that cannot be sold quickly at a fair price.' },
    { term: 'Policy portfolio', def: 'The long-run mix of asset classes, as target weights, that an institution’s governing body has approved. Actual weights drift away from it as markets move and private funds call and return money.' },
    { term: 'Unfunded commitment', def: 'Money an investor has promised to a private fund that the fund has not yet called. The investor must pay it when asked.' },
    { term: 'Endowment model', def: 'The approach associated with Yale’s endowment: a long-lived institution holds most of its portfolio in equity-like assets, much of it in alternatives run by carefully chosen managers, with limits on illiquid assets.' },
    { term: 'Accredited investor', def: 'In the United States, an investor that securities law treats as able to bear the risks of private offerings, such as a person with net worth above $1 million excluding the main home or income above $200,000 a year, or an entity with assets above $5 million. Many private funds may be sold only to accredited investors.' },
  ],
  references: [
    { text: 'Yale University, “Investment return of 5.7% brings Yale endowment value to $30.3 billion”, Yale News, 27 September 2019 (asset-class targets for fiscal 2020, the limits on illiquid and market-insensitive assets, 10- and 20-year returns, and time- versus dollar-weighted reporting).', url: 'https://news.yale.edu/2019/09/27/investment-return-57-brings-yale-endowment-value-303-billion', checked: '2026-12-19' },
    { text: 'Yale Investments Office, home page (David Swensen, chief investment officer 1985–2021).', url: 'https://investments.yale.edu/', checked: '2026-12-19' },
    { text: 'US Securities and Exchange Commission, “Accredited investors”, Capital raising building blocks (the financial and professional tests for people and entities).', url: 'https://www.sec.gov/resources-small-businesses/capital-raising-building-blocks/accredited-investors', checked: '2026-12-19' },
  ],
  checks: [
    { what: 'Spending this year ($m)', value: 0.045 * 2280, shown: 102.6, tol: 0.05 },
    { what: 'Alternatives ($m)', value: (0.175 + 0.07 + 0.12 + 0.095 + 0.065 + 0.05) * 2400, shown: 1380, tol: 0.5 },
    { what: 'Alternatives share (%)', value: (1 - 0.29 - 0.105 - 0.03) * 100, shown: 57.5, tol: 0.05 },
    { what: 'Unfunded commitments ($m)', value: chk.unfunded, shown: 500, tol: 0.5 },
    { what: 'Illiquid holdings ($m)', value: chk.illiquid, shown: 1008, tol: 0.5 },
    { what: 'Illiquid share (%)', value: chk.illiquid / 2400 * 100, shown: 42.0, tol: 0.05 },
    { what: 'Hedge funds ($m)', value: 0.12 * 2400, shown: 288, tol: 0.5 },
    { what: 'Liquid assets ($m)', value: (0.29 + 0.105 + 0.03) * 2400, shown: 1020, tol: 0.5 },
    { what: 'Public equity actual ($m)', value: 0.29 * 2400, shown: 696, tol: 0.5 },
    { what: 'Bonds actual ($m)', value: 0.105 * 2400, shown: 252, tol: 0.5 },
    { what: 'Buyouts actual ($m)', value: 0.175 * 2400, shown: 420, tol: 0.5 },
    { what: 'Venture actual ($m)', value: 0.07 * 2400, shown: 168, tol: 0.5 },
    { what: 'Real estate actual ($m)', value: 0.095 * 2400, shown: 228, tol: 0.5 },
    { what: 'Private credit actual ($m)', value: 0.065 * 2400, shown: 156, tol: 0.5 },
    { what: 'Real assets actual ($m)', value: 0.05 * 2400, shown: 120, tol: 0.5 },
    { what: 'Cash actual ($m)', value: 0.03 * 2400, shown: 72, tol: 0.5 },
    { what: 'Buyouts gap ($m)', value: chk.bo, shown: 60, tol: 0.5 },
    { what: 'Venture gap ($m)', value: chk.vc, shown: 24, tol: 0.5 },
    { what: 'Real estate gap ($m)', value: chk.re, shown: 12, tol: 0.5 },
    { what: 'Private credit gap ($m)', value: chk.pcr, shown: -12, tol: 0.5 },
    { what: 'Real assets gap ($m)', value: chk.ra, shown: -24, tol: 0.5 },
    { what: 'Public equity gap ($m)', value: chk.pe, shown: -24, tol: 0.5 },
    { what: 'Bonds gap ($m)', value: chk.bd, shown: -36, tol: 0.5 },
    { what: 'Gaps sum to zero', value: chk.bo + chk.vc + chk.re + chk.pcr + chk.ra + chk.pe + chk.bd, shown: 0, tol: 1e-9 },
    { what: 'Market expected return (%)', value: (0.0483 + 0.055) * 100, shown: 10.33, tol: 0.005 },
    { what: 'Private expected return (%)', value: (0.0483 + 0.055 + 0.03) * 100, shown: 13.33, tol: 0.005 },
    { what: 'Secondary bid on the Ironbridge stake ($m)', value: 0.9 * D.ironbridge.lp.liquidation.rows.at(-1).lp * 0.02, shown: 13.22, tol: 0.005 },
    { what: 'Ironbridge stake NAV ($m)', value: D.ironbridge.lp.liquidation.rows.at(-1).lp * 45 / 2250, shown: 14.69, tol: 0.005 },
    { what: 'Loss on the sale ($m)', value: 0.1 * D.ironbridge.lp.liquidation.rows.at(-1).lp * 0.02, shown: 1.47, tol: 0.005 },
    { what: 'ln(1/0.9)', value: Math.log(1 / 0.9), shown: 0.1054, tol: 0.00005 },
    { what: 'ln(1.1333/1.1033)', value: Math.log(1.1333 / 1.1033), shown: 0.0268, tol: 0.00005 },
    { what: 'Break-even holding period (years)', value: chk.breakEven, shown: 3.9, tol: 0.05 },
    { what: 'Return if sold after 5 years (%)', value: chk.sold5 * 100, shown: 10.97, tol: 0.005 },
    { what: 'Excess over the market after 5 years (points)', value: (chk.sold5 - 0.1033) * 100, shown: 0.64, tol: 0.005 },
    { what: 'Premium needed for a 5-year sale (points)', value: (1.1033 / 0.9 ** 0.2 - 1 - 0.1033) * 100, shown: 2.35, tol: 0.005 },
    { what: 'Return if sold after 1 year (%)', value: (1.1333 * 0.9 - 1) * 100, shown: 2.00, tol: 0.005 },
    { what: 'Yale alternatives target (%)', value: 23 + 21.5 + 16.5 + 10 + 5.5, shown: 76.5, tol: 0.05 },
    { what: 'Yale traditional target (%)', value: 13.75 + 7 + 2.75, shown: 23.5, tol: 0.05 },
    { what: 'Northfield market-insensitive share (%)', value: 10.5 + 3 + 12, shown: 25.5, tol: 0.05 },
    { what: 'Shortfall against Yale’s 30% (points)', value: 30 - (10.5 + 3 + 12), shown: 4.5, tol: 0.05 },
    { what: 'Ashgrove reported volatility (%)', value: chk.qVolRep * 100, shown: 5.1, tol: 0.05 },
    { what: 'Listed REIT index quarterly volatility (%)', value: chk.qVolReit * 100, shown: 19.1, tol: 0.05 },
    { what: 'Ashgrove unsmoothed volatility (%)', value: chk.qVolUns * 100, shown: 10.0, tol: 0.05 },
  ],
};

