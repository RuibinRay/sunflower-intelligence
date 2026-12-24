// assess-m3.js — F11 module 3 test: Hedge funds and real assets (hedge-fund-strategies, real-estate,
// commodities-and-infrastructure). No hints; full solutions shown on review. Halsey Foods, Brannock Capital, Ferrybridge
// Court, the office building and the metal futures are fictional and introduced here; Saltire’s exposures and
// Northfield’s stake in it, and the Sedge Valley concession, are the case’s (also fictional).
import { HEDGE_FUNDS, SEDGE_VALLEY } from './case.js?v=49';
import * as AL from '../../../core/alts.js?v=49';

const pc = (x, d = 1) => (x * 100).toFixed(d);
const f2 = (x) => x.toFixed(2);
const usd = (x, d = 1) => x.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });

// Saltire: dollars held short against Northfield’s stake
const SA = HEDGE_FUNDS.saltire;
const saLong = (SA.gross + SA.netLong) / 2, saShort = (SA.gross - SA.netLong) / 2;
// Halsey Foods: what a merger arbitrageur risks for what it can make
const HF = { price: 52.4, offer: 55, fallback: 41 };
const hfArb = AL.mergerArb({ price: HF.price, offer: HF.offer, T: 0.5, fallback: HF.fallback });
const hfRatio = hfArb.downside / hfArb.upside;
// Brannock Capital: alpha to investors after fees
const BC = { gross: 0.13, mgmt: 0.02, perf: 0.2, rf: 0.04, mkt: 0.10, beta: 0.6 };
const bcNet = BC.gross - BC.mgmt - BC.perf * (BC.gross - BC.mgmt);
const bcAlpha = bcNet - BC.rf - BC.beta * (BC.mkt - BC.rf);
const bcGrossAlpha = BC.gross - BC.rf - BC.beta * (BC.mkt - BC.rf);
// Ferrybridge Court: the largest loan the lender will make
const FC = { value: 30, noi: 1.8, ltv: 0.65, dscr: 1.3, rate: 0.06, years: 25 };
const fcConst = AL.mortgagePayment(1, FC.rate, FC.years);
const fcByDscr = FC.noi / FC.dscr / fcConst, fcByLtv = FC.ltv * FC.value, fcLoan = Math.min(fcByDscr, fcByLtv);
const fcIo = FC.noi / FC.dscr / FC.rate;
// an office building: growth and a higher cap rate three years on
const OB = { noi: 4.0, cap0: 0.05, g: 0.025, years: 3, cap1: 0.06 };
const ob0 = AL.capRateValue({ noi: OB.noi, cap: OB.cap0 });
const ob1 = AL.capRateValue({ noi: OB.noi * (1 + OB.g) ** OB.years, cap: OB.cap1 });
const obChange = ob1 / ob0 - 1, obNoGrowth = OB.cap0 / OB.cap1 - 1;
const obCurrentNoi = AL.capRateValue({ noi: OB.noi * (1 + OB.g) ** (OB.years - 1), cap: OB.cap1 }) / ob0 - 1;
// a metal’s futures: the spot rise that earns just the bill rate
const MF = { spot: 72, fut: 75, bills: 0.04 };
const mfNeed = MF.fut / MF.spot - 1, mfRoll = MF.spot / MF.fut - 1;
const mfCheck = AL.futuresReturnDecomposition({ spot0: MF.spot, spot1: MF.fut, fut0: MF.fut, rate: MF.bills, T: 1 });
// Sedge Valley if its costs rose faster than its payments
const SV = SEDGE_VALLEY, svCostG = 0.04;
const svFast = AL.concessionValue({ payment: SV.payment, indexation: SV.indexation, years: SV.years, rate: SV.rate, costs: SV.opex, costIndexation: svCostG, debt: SV.debt });
const svBase = AL.concessionValue({ payment: SV.payment, indexation: SV.indexation, years: SV.years, rate: SV.rate, costs: SV.opex, debt: SV.debt });
const svFixedCosts = AL.concessionValue({ payment: SV.payment, indexation: SV.indexation, years: SV.years, rate: SV.rate, costs: SV.opex, costIndexation: 0, debt: SV.debt });

export const items = [
  {
    id: 'f11-m3-1', lesson: 'hedge-fund-strategies', type: 'num', kind: 'numerical',
    prompt: `${SA.name} runs a net long exposure of ${pc(SA.netLong, 0)}% and a gross exposure of ${pc(SA.gross, 0)}% of its capital. Against Northfield’s $${SA.northfield} million in the fund, how many dollars of shares does it hold short ($ millions)?`,
    answer: Math.round(saShort * SA.northfield * 10) / 10, check: () => (1.6 - 0.4) / 2 * 110, unit: '$ million', places: 1, tol: 0.05,
    wrong: [
      { value: Math.round(SA.netLong * SA.northfield * 10) / 10, say: 'That is the net exposure in dollars: longs less shorts.' },
      { value: Math.round(saLong * SA.northfield * 10) / 10, say: 'That is the long book. Long + short = 160% and long − short = 40%, so the shorts are 60%.' },
    ],
    solution: `Long + short = ${pc(SA.gross, 0)}% and long − short = ${pc(SA.netLong, 0)}%, so long = ${pc(saLong, 0)}% and short = ${pc(saShort, 0)}% of capital. On $${SA.northfield} million: $${usd(saLong * SA.northfield)} million long and $${usd(saShort * SA.northfield)} million short. The net figure drives the fund’s market beta; the gross figure shows how much is at stake if its longs and shorts move against each other.`,
  },
  {
    id: 'f11-m3-2', lesson: 'hedge-fund-strategies', type: 'num', kind: 'numerical',
    prompt: `Halsey Foods (fictional) trades at $${f2(HF.price)} after a $${f2(HF.offer)} cash offer. If the deal fails, its shares are expected to fall to $${f2(HF.fallback)}. For each dollar an arbitrageur who buys now stands to make if the deal completes, how many dollars could it lose if the deal breaks (2 decimals)?`,
    answer: Math.round(hfRatio * 100) / 100, check: () => (52.4 - 41) / (55 - 52.4), unit: '', places: 2, tol: 0.005,
    wrong: [
      { value: Math.round(1 / hfRatio * 100) / 100, say: 'That is the gain per dollar at risk, the other way round.' },
      { value: Math.round((HF.offer - HF.fallback) / (HF.offer - HF.price) * 100) / 100, say: 'Measure the loss from today’s $52.40, not from the $55.00 offer.' },
    ],
    solution: `Gain if it completes = ${f2(HF.offer)} − ${f2(HF.price)} = $${f2(hfArb.upside)}; loss if it breaks = ${f2(HF.price)} − ${f2(HF.fallback)} = $${f2(hfArb.downside)}. The arbitrageur risks $${f2(hfRatio)} for each $1 it can make. Merger arbitrage earns small, steady gains and takes occasional large losses: its returns are negatively skewed, which a Sharpe ratio does not show.`,
  },
  {
    id: 'f11-m3-3', lesson: 'hedge-fund-strategies', type: 'mc', kind: 'conceptual',
    prompt: 'Which strategy has tended to do best in a sharp, sustained fall in the stock market?',
    options: [
      'Merger arbitrage',
      'Equity long/short with a net long book',
      'Managed futures (trend following)',
      'Fixed-income relative value at high leverage',
    ],
    answer: 2,
    feedback: {
      0: 'Deals tend to break when markets fall and financing dries up, so merger arbitrage loses in sell-offs.',
      1: 'A net long book loses money when the market falls, if less than the market.',
      3: 'Highly levered relative-value funds suffer when funding and liquidity dry up, which is what happens in a crash.',
    },
    solution: 'Trend followers go short markets that have been falling. A slide that lasts for weeks gives them time to turn short, so they have often made money in sustained sell-offs, which is why investors hold them as a diversifier; they lose in choppy markets that reverse before a trend forms.',
  },
  {
    id: 'f11-m3-4', lesson: 'hedge-fund-strategies', type: 'num', kind: 'applied',
    prompt: `Brannock Capital (fictional) earned ${pc(BC.gross)}% before fees last year. It charges ${pc(BC.mgmt, 0)}% of assets and ${pc(BC.perf, 0)}% of the return left after the management fee (no hurdle; it is above its high-water mark). Bills returned ${pc(BC.rf)}% and the stock market ${pc(BC.mkt)}%; the fund’s market beta is ${f2(BC.beta)}. What alpha did its investors earn after fees (percentage points)?`,
    answer: Math.round(bcAlpha * 1000) / 10, check: () => (0.13 - 0.02 - 0.2 * 0.11 - 0.04 - 0.6 * 0.06) * 100, unit: 'points', places: 1, tol: 0.05,
    wrong: [
      { value: Math.round(bcGrossAlpha * 1000) / 10, say: 'That is the alpha before fees. Investors receive the return after the 2% fee and the 20% performance fee.' },
      { value: Math.round((bcNet - BC.mkt) * 1000) / 10, say: 'That compares the net return with the whole market return. With a beta of 0.6 the benchmark is bills + 0.6 × the market’s excess return.' },
    ],
    solution: `Net return = ${pc(BC.gross)}% − ${pc(BC.mgmt)}% − 20% × ${pc(BC.gross - BC.mgmt)}% = ${pc(bcNet)}%. The return its beta would have earned = ${pc(BC.rf)}% + ${f2(BC.beta)} × (${pc(BC.mkt)}% − ${pc(BC.rf)}%) = ${pc(BC.rf + BC.beta * (BC.mkt - BC.rf))}%. Alpha after fees = ${pc(bcNet)}% − ${pc(BC.rf + BC.beta * (BC.mkt - BC.rf))}% = ${pc(bcAlpha)} points, against ${pc(bcGrossAlpha)} before fees: the manager kept most of the value it added.`,
  },
  {
    id: 'f11-m3-5', lesson: 'real-estate', type: 'num', kind: 'applied',
    prompt: `Ferrybridge Court (fictional) is valued at $${FC.value} million and has net operating income of $${f2(FC.noi)} million. A lender will lend up to ${pc(FC.ltv, 0)}% of value, provided the debt service coverage ratio is at least ${f2(FC.dscr)}× on a loan at ${pc(FC.rate)}% repaid in equal annual payments over ${FC.years} years. What is the largest loan it will make ($ millions, 2 decimals)?`,
    answer: Math.round(fcLoan * 100) / 100, check: () => 1.8 / 1.3 / (0.06 / (1 - 1.06 ** -25)), unit: '$ million', places: 2, tol: 0.01,
    wrong: [
      { value: Math.round(fcByLtv * 100) / 100, say: 'That is the loan-to-value limit alone. At that size the coverage ratio would be below 1.30×.' },
      { value: Math.round(fcIo * 100) / 100, say: 'That treats the loan as interest-only. Repaying over 25 years adds principal to each payment.' },
    ],
    solution: `Each $1 of the loan costs ${(fcConst).toFixed(4)} a year (0.06 ÷ (1 − 1.06<sup>−25</sup>)). The most debt service the NOI supports is ${f2(FC.noi)} ÷ ${f2(FC.dscr)} = $${(FC.noi / FC.dscr).toFixed(3)} million, so the coverage test allows ${(FC.noi / FC.dscr).toFixed(3)} ÷ ${fcConst.toFixed(4)} = $${f2(fcByDscr)} million. The value test allows $${f2(fcByLtv)} million. The lender takes the smaller: $${f2(fcLoan)} million, ${pc(fcLoan / FC.value)}% of value. When rates are high, coverage, not value, limits the loan.`,
  },
  {
    id: 'f11-m3-6', lesson: 'real-estate', type: 'mc', kind: 'conceptual',
    prompt: 'A listed REIT (fictional) trades 12% above the NAV analysts compute by applying private-market cap rates to its buildings. What is the most reasonable reading?',
    options: [
      'The appraisers have valued its buildings too low and should raise them at once',
      'The REIT has too little debt',
      'Investors price its buildings at a lower cap rate, or value its management',
      'REITs always return to NAV, so the shares should be sold short',
    ],
    answer: 2,
    feedback: {
      0: 'Appraisals follow private-market evidence; the share price is a separate market’s view, and either may be off.',
      1: 'Debt is subtracted in computing NAV; a premium is about the price against that NAV, not the amount of debt.',
      3: 'Premiums and discounts can persist for years, and they close as often by NAV moving as by the price.',
    },
    solution: 'A premium to NAV means the stock market values the REIT’s assets more highly than private buyers would, through a lower implied cap rate, or values what NAV leaves out: a management team that adds value, a development pipeline, or the ability to raise equity cheaply and buy. A REIT at a premium can issue shares to buy buildings and add to NAV per share.',
  },
  {
    id: 'f11-m3-7', lesson: 'real-estate', type: 'num', kind: 'numerical',
    prompt: `An office building (fictional) is bought on next year’s net operating income of $${f2(OB.noi)} million at a ${pc(OB.cap0)}% cap rate. Over the next ${OB.years} years its NOI grows ${pc(OB.g)}% a year, and buyers then want a ${pc(OB.cap1)}% cap rate. Valuing it then on the following year’s NOI, by how much has its value changed (%, 2 decimals; enter a fall as negative)?`,
    answer: Math.round(obChange * 1e4) / 100, check: () => (4 * 1.025 ** 3 / 0.06 / (4 / 0.05) - 1) * 100, unit: '%', places: 2, tol: 0.01,
    wrong: [
      { value: Math.round(obNoGrowth * 1e4) / 100, say: 'That leaves NOI unchanged. Three years of 2.5% growth offset part of the higher cap rate.' },
      { value: Math.round(obCurrentNoi * 1e4) / 100, say: 'That values it on that year’s NOI. A cap rate is applied to the next year’s NOI, three years of growth from today’s forward figure.' },
    ],
    solution: `Today: ${f2(OB.noi)} ÷ ${pc(OB.cap0)}% = $${usd(ob0)} million. In ${OB.years} years the forward NOI is ${f2(OB.noi)} × 1.025³ = $${(OB.noi * (1 + OB.g) ** OB.years).toFixed(3)} million, worth ${(OB.noi * (1 + OB.g) ** OB.years).toFixed(3)} ÷ ${pc(OB.cap1)}% = $${usd(ob1, 2)} million: a change of ${obChange < 0 ? '−' : ''}${pc(Math.abs(obChange), 2)}%. A one-point rise in the cap rate from 5% costs about a sixth of the value, more than three years of rent growth can recover.`,
  },
  {
    id: 'f11-m3-8', lesson: 'commodities-and-infrastructure', type: 'num', kind: 'numerical',
    prompt: `A metal (fictional prices) trades at $${MF.spot} spot and $${MF.fut} for delivery in a year. Bills pay ${pc(MF.bills, 0)}% a year. By how much must the spot price rise over the year for a long, fully collateralised futures position to earn exactly the bill rate (%)?`,
    answer: Math.round(mfNeed * 1e4) / 100, check: () => (75 / 72 - 1) * 100, unit: '%', places: 2, tol: 0.01,
    wrong: [
      { value: 0, say: `If spot is unchanged the futures price falls from $${MF.fut} to $${MF.spot} as it converges, a loss: the curve is in contango.` },
      { value: Math.round(-mfRoll * 1e4) / 100, say: `That is the size of the roll yield, measured on the futures price. The spot price must reach $${MF.fut}, which is ${pc(mfNeed, 2)}% above $${MF.spot}.` },
    ],
    solution: `The futures position earns the bill rate on its collateral plus spot₁ ÷ ${MF.fut} − 1. For that excess to be zero, spot must end at $${MF.fut}: a rise of ${MF.fut} ÷ ${MF.spot} − 1 = ${pc(mfNeed, 2)}% (check: excess return ${pc(mfCheck.excess, 2)}%, total ${pc(mfCheck.total, 2)}%). In contango a long investor needs the spot price to rise by the slope of the curve just to break even with bills.`,
  },
  {
    id: 'f11-m3-9', lesson: 'commodities-and-infrastructure', type: 'num', kind: 'applied',
    prompt: `The ${SV.name} pays $${SV.payment} million a year and costs $${SV.opex} million a year to run, for ${SV.years} more years (first flows in a year). The payments rise ${pc(SV.indexation)}% a year. Suppose its running costs rose ${pc(svCostG)}% a year instead of keeping pace with the payments. At a ${pc(SV.rate, 0)}% discount rate, and with the project company’s $${SV.debt} million of debt, what would its equity be worth ($ millions, 2 decimals)?`,
    answer: Math.round(svFast.equity * 100) / 100,
    check: () => { let v = 0; for (let t = 1; t <= 22; t++) v += (24 * 1.025 ** (t - 1) - 4 * 1.04 ** (t - 1)) / 1.07 ** t; return v - 180; },
    unit: '$ million', places: 2, tol: 0.01,
    wrong: [
      { value: Math.round(svBase.equity * 100) / 100, say: 'That lets the costs rise at 2.5%, as the payments do. Here they rise 4% a year.' },
      { value: Math.round(svFast.value * 100) / 100, say: 'That is the value of the whole concession. The equity is what is left after the $180 million of debt.' },
      { value: Math.round(svFixedCosts.equity * 100) / 100, say: 'That holds the costs flat. They rise 4% a year.' },
    ],
    solution: `Each year’s net flow is 24 × 1.025<sup>t−1</sup> − 4 × 1.04<sup>t−1</sup>, discounted at 7% for t = 1…22: $${f2(svFast.value)} million, against $${f2(svBase.value)} million when costs keep pace with the payments. Equity = ${f2(svFast.value)} − ${SV.debt} = $${f2(svFast.equity)} million, down from $${f2(svBase.equity)} million: a ${pc(1 - svFast.equity / svBase.equity, 0)}% fall, because the debt is fixed and absorbs none of the loss. A concession’s inflation protection depends on its costs as well as its revenue.`,
  },
  {
    id: 'f11-m3-10', lesson: 'commodities-and-infrastructure', type: 'multi', kind: 'applied',
    prompt: `The ${SV.name} is paid an inflation-linked availability fee by a health authority for as long as the hospital is open and maintained. Which of these would lower the value of the equity in it? Select all that apply.`,
    options: [
      'Investors come to require a higher return on infrastructure',
      'Fewer patients use the hospital than the authority forecast',
      'The health authority’s credit rating is cut, making its payments less certain',
      'Inflation runs higher than expected, while discount rates stay the same',
      'Wards are closed for a month because the operator failed to maintain them',
    ],
    answer: [0, 2, 4],
    feedback: {
      1: 'An availability fee does not depend on how much the hospital is used: the authority keeps the demand risk.',
      3: 'The fee rises with inflation and is larger than the costs, so higher inflation at the same discount rate raises the net cash flows.',
    },
    solution: 'A higher required return lowers the value of long, contracted cash flows, and the project debt magnifies the fall for the equity. A weaker authority makes the payments less certain: the counterparty is the main credit risk. The fee is paid only while the hospital is available, so closures the operator causes cost the owner income. How many patients use it does not matter, and indexed payments gain from inflation as long as discount rates do not rise with it.',
  },
  {
    id: 'f11-m3-11', lesson: 'hedge-fund-strategies', type: 'fill', kind: 'conceptual',
    prompt: 'Complete the description of a hedge fund’s liquidity terms.',
    text: 'A [[0]] limits how much of the fund investors can take out on any one redemption date; a [[1]] stops a new investor redeeming at all for an initial period; a [[2]] charges an investor a percentage of the money it takes out; and the [[3]] is how far ahead a redemption must be requested.',
    blanks: [
      { options: ['gate', 'lock-up', 'redemption fee', 'notice period'], answer: 0 },
      { options: ['gate', 'lock-up', 'redemption fee', 'notice period'], answer: 1 },
      { options: ['gate', 'lock-up', 'redemption fee', 'notice period'], answer: 2 },
      { options: ['gate', 'lock-up', 'redemption fee', 'notice period'], answer: 3 },
    ],
    solution: 'Gates, lock-ups, redemption fees and notice periods all match how fast investors can leave to how fast the fund can sell. They protect the investors who stay from those who leave first, but they also mean an investor’s money may not be available when it is most needed.',
  },
];
