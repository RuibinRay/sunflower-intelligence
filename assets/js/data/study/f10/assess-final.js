// assess-final.js — F10 final test: 22 items across the three modules. 70% passes. No hints; full solutions shown on
// review. Ormside Chemicals, Ivel Logistics, Wharfe Water, Hawkshead Labs, Kelda Foods, Garrow
// Group, Esk Valley Foods, Swale Brewing, Sowerby Mills, Ravel Retail and every figure about them are fictional and
// introduced here.
import * as DL from '../../../core/deals.js?v=51';

const pc = (x, d = 1) => (x * 100).toFixed(d);
const f1 = (x) => x.toFixed(1), f2 = (x) => x.toFixed(2);
const usd = (x, d = 0) => x.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });

// Ivel Logistics: from enterprise value to equity
const IL = { ev: 2500, debt: 700, cash: 150, preferred: 100, minorities: 60, associates: 90 };
const ilEquity = DL.equityBridge({ ev: IL.ev, debt: IL.debt, cash: IL.cash, preferred: IL.preferred, minorities: IL.minorities, associates: IL.associates }).equity;
// Wharfe Water: APV with permanent debt and expected distress costs
const AV = { vu: 1000, debt: 400, tax: 0.25, distress: 30 };
const avValue = AV.vu + AV.tax * AV.debt - AV.distress;
// a terminal value's share of the enterprise value
const TS = { pvFlows: 400, tv: 1800, df5: 0.62 };
const tsShare = TS.tv * TS.df5 / (TS.tv * TS.df5 + TS.pvFlows);
// Hawkshead Labs: the survival chance a price implies
const HL = { price: 20, success: 50, failure: 2 };
const hlP = (HL.price - HL.failure) / (HL.success - HL.failure);
// Kelda Foods: consolidated EBITDA, net debt and a minority interest
const KF = { ebitda: 150, mult: 9, netDebt: 400, minority: 60 };
const kfEquity = KF.ebitda * KF.mult - KF.netDebt - KF.minority;
// Garrow Group: a break-up per share
const GG = { segmentsEv: 2000, dissyn: 5, dissynMult: 8, separation: 20, tax: 0.25, netDebt: 500, shares: 50 };
const ggEquity = GG.segmentsEv - GG.dissyn * GG.dissynMult - GG.separation * (1 - GG.tax) - GG.netDebt, ggPer = ggEquity / GG.shares;
// Esk Valley Foods: the most a buyer can pay per share, with the target's options counted
const EV_ = { standalone: 1200, shares: 60, options: [{ n: 3, strike: 18 }], synergies: 300, fees: 30 };
const evMax = DL.perShareValue({ equity: EV_.standalone + EV_.synergies - EV_.fees, shares: EV_.shares, options: EV_.options }).perShare;
// Swale Brewing: a cash deal paid from the buyer's own cash
const TB = { ni: 150, shares: 60, cash: 300, cashRate: 0.04, targetNi: 20, tax: 0.25 };
const tbNi = TB.ni + TB.targetNi - TB.cash * TB.cashRate * (1 - TB.tax), tbChange = tbNi / TB.ni - 1;
// a buyout's multiple of money from its IRR
const MO = { irr: 0.18, years: 6 };
const moMoic = (1 + MO.irr) ** MO.years;
// Sowerby Mills: Altman's Z from its ratios
const SM = { wc: 0.05, re: 0.10, ebit: 0.02, mveTl: 0.30, sales: 1.20 };
const smZ = DL.ALTMAN.coefficients.reduce((s, c, i) => s + c * [SM.wc, SM.re, SM.ebit, SM.mveTl, SM.sales][i], 0);
// Ormside Chemicals: WACC
const BC = { e: 0.70, d: 0.30, ke: 0.10, kd: 0.06, tax: 0.25 };
const bcWacc = DL.wacc({ E: BC.e, D: BC.d, rE: BC.ke, rD: BC.kd, tax: BC.tax }).wacc;
// Ravel Retail: the growth a market price implies
const RR = { ev: 1500, fcff1: 75, wacc: 0.085 };
const rrG = RR.wacc - RR.fcff1 / RR.ev;

export const items = [
  {
    id: 'f10-fn-1', lesson: 'choosing-a-valuation-approach', type: 'mc', kind: 'conceptual',
    prompt: 'A food group values a bakery chain it wants to buy, including the savings it alone could make by moving the chain’s production into its own plants. Which standard of value does the result measure?',
    options: ['Investment value: the worth to one particular buyer', 'Fair market value: a price between a hypothetical willing buyer and seller', 'Fair value under IFRS 13: an exit price to market participants in general', 'Intrinsic value: the cash the chain produces as it is run now'],
    answer: 0,
    feedback: { 1: 'Fair market value assumes a hypothetical buyer, not this one with its plants.', 2: 'IFRS 13 uses what market participants in general would assume, not one owner’s plans.', 3: 'Intrinsic value is the standalone value, without any buyer’s synergies.' },
    solution: 'A value that includes what only one buyer can do with the business (its synergies, its tax position, its financing) is that buyer’s investment value. It sets the most that buyer should pay; the seller’s standalone value sets the least it should accept.',
  },
  {
    id: 'f10-fn-2', lesson: 'choosing-a-valuation-approach', type: 'num', kind: 'numerical',
    prompt: `A DCF values Ivel Logistics’ operations at $${usd(IL.ev)} million. It has debt of $${IL.debt} million, cash of $${IL.cash} million, preferred shares of $${IL.preferred} million and minority interests of $${IL.minorities} million, and owns stakes in associates worth $${IL.associates} million that are not in its cash flows. What is its ordinary equity worth ($ million)?`,
    answer: ilEquity, check: () => 2500 - 700 + 150 - 100 - 60 + 90, unit: '$ million', places: 0, tol: 0.5,
    wrong: [
      { value: ilEquity - 2 * IL.associates, say: 'The associates are assets the DCF left out, so they are added.' },
      { value: ilEquity - 2 * IL.cash, say: 'Cash belongs to the shareholders: add it.' },
      { value: ilEquity + IL.preferred + IL.minorities, say: 'Preferred shareholders and the minority owners of subsidiaries rank ahead of the ordinary shares: subtract their claims.' },
    ],
    solution: `Equity = 2,500 − 700 + 150 − 100 − 60 + 90 = $${usd(ilEquity)} million.`,
  },
  {
    id: 'f10-fn-3', lesson: 'fcff-and-fcfe', type: 'num', kind: 'applied',
    prompt: `Wharfe Water is worth $${usd(AV.vu)} million with no debt. It borrows $${AV.debt} million, which it will keep for ever, at a ${pc(AV.tax, 0)}% tax rate. The analyst puts the present value of its expected costs of financial distress at $${AV.distress} million. What is it worth with the debt, by adjusted present value ($ million)?`,
    answer: avValue, check: () => 1000 + 0.25 * 400 - 30, unit: '$ million', places: 0, tol: 0.5,
    wrong: [
      { value: AV.vu + AV.tax * AV.debt, say: 'That leaves out the expected costs of distress, which the analyst has estimated: APV subtracts them.' },
      { value: AV.vu + AV.debt - AV.distress, say: 'The debt itself adds nothing: the gain is the tax shield, 25% × $400 million for permanent debt.' },
    ],
    solution: `Permanent debt’s tax shields are worth tax rate × debt = 0.25 × 400 = $${AV.tax * AV.debt} million. APV = 1,000 + 100 − 30 = $${usd(avValue)} million.`,
  },
  {
    id: 'f10-fn-4', lesson: 'fcff-and-fcfe', type: 'mc', kind: 'conceptual',
    prompt: 'An analyst discounts a company’s free cash flow to the firm at its cost of equity, then subtracts net debt. What does this do to the equity value?',
    options: ['Too low: FCFF is for lenders too, at the lower WACC', 'Nothing, since the net debt is subtracted at the end anyway', 'It makes it too high: the cost of equity leaves out the interest tax shield', 'Nothing, because the shareholders own the whole company'],
    answer: 0,
    feedback: { 1: 'Subtracting debt is right only after the operations are valued at the rate for all capital, the WACC.', 2: 'The cost of equity is above the WACC, so the value comes out lower, not higher.', 3: 'Lenders have a claim on FCFF before the shareholders: that is why debt is subtracted.' },
    solution: 'Cash flows and rates must match: FCFF (to lenders and shareholders) at the WACC gives the enterprise value; FCFE (to shareholders) at the cost of equity gives the equity. FCFF at the higher cost of equity undervalues the operations, and the equity with them.',
  },
  {
    id: 'f10-fn-5', lesson: 'terminal-value', type: 'num', kind: 'numerical',
    prompt: `A DCF’s five forecast cash flows are worth $${TS.pvFlows} million today. Its terminal value at the end of year 5 is $${usd(TS.tv)} million and the year-5 discount factor is ${f2(TS.df5)}. What share of the enterprise value does the terminal value provide (%, 1 decimal)?`,
    answer: Math.round(tsShare * 1000) / 10, check: () => 1800 * 0.62 / (1800 * 0.62 + 400) * 100, unit: '%', places: 1, tol: 0.05,
    wrong: [{ value: Math.round(TS.tv / (TS.tv + TS.pvFlows) * 1000) / 10, say: 'Discount the terminal value first: it arrives at the end of year 5.' }],
    solution: `PV of the terminal value = 1,800 × 0.62 = $${usd(TS.tv * TS.df5, 1)} million; EV = ${usd(TS.tv * TS.df5, 1)} + 400 = $${usd(TS.tv * TS.df5 + TS.pvFlows, 1)} million; share = ${pc(tsShare)}%.`,
  },
  {
    id: 'f10-fn-6', lesson: 'terminal-value', type: 'mc', kind: 'applied',
    prompt: 'An analyst’s terminal value for a mature brewer grows its cash flows at 5% a year for ever, in an economy whose nominal output is expected to grow about 4% a year. What is the main problem?',
    options: ['None: the WACC is above 5%, so the formula still works', 'Growth should be stated in real terms, so 5% is too low', 'A firm outgrowing the economy for ever would become larger than the economy', 'Terminal growth should equal the brewer’s growth over the last five years'],
    answer: 2,
    feedback: { 0: 'The formula works whenever the rate exceeds growth, but working is not the same as being plausible.', 1: 'Nominal cash flows and a nominal WACC need nominal growth; the issue is the level, not the units.', 3: 'Recent growth is a poor guide to growth for ever, especially for a mature firm.' },
    solution: 'Perpetual growth is a claim about forever. A firm that grows faster than the economy in every year would in time outgrow it, so for a mature business terminal growth should sit at or below long-run nominal growth (and should match the reinvestment it needs).',
  },
  {
    id: 'f10-fn-7', lesson: 'young-cyclical-and-distressed', type: 'num', kind: 'applied',
    prompt: `Investors value Hawkshead Labs, a start-up, at $${HL.price} million. If it succeeds it will be worth $${HL.success} million; if it fails, its equipment and patents will fetch $${HL.failure} million. What chance of success does the $${HL.price} million value imply (%, 1 decimal)?`,
    answer: Math.round(hlP * 1000) / 10, check: () => (20 - 2) / (50 - 2) * 100, unit: '%', places: 1, tol: 0.05,
    wrong: [{ value: Math.round(HL.price / HL.success * 1000) / 10, say: 'That ignores the $2 million it is worth even if it fails. Solve 20 = p × 50 + (1 − p) × 2.' }],
    solution: `20 = p × 50 + (1 − p) × 2, so p = (20 − 2) ÷ (50 − 2) = ${pc(hlP)}%. Turning a price into the probability it implies is a useful check on whether the market’s view, or the founders’, is plausible.`,
  },
  {
    id: 'f10-fn-8', lesson: 'young-cyclical-and-distressed', type: 'mc', kind: 'conceptual',
    prompt: 'A retailer’s assets are worth less than the face value of its debt, which falls due in three years. Its shares still trade above zero. Why?',
    options: ['Shareholders keep any rise in the assets before the debt is due', 'The market is mispricing them: shares in an insolvent firm are worth nothing', 'Shareholders are paid before unsecured creditors when a firm is liquidated', 'The shares’ book value is what the market price is based on'],
    answer: 0,
    feedback: { 1: 'Equity is worthless only at the debt’s maturity if the assets are then below the debt; before then there is a chance they recover.', 2: 'Shareholders rank last.', 3: 'Market prices look forward to cash flows, not back to book values.' },
    solution: 'Equity is a call option on the firm’s assets with the debt as the exercise price (Merton). With limited liability and time before the debt is due, the shareholders gain if the assets recover and lose no more than their shares if they don’t, so the option is worth something even when it is out of the money today.',
  },
  {
    id: 'f10-fn-9', lesson: 'choosing-and-adjusting-multiples', type: 'num', kind: 'numerical',
    prompt: `Kelda Foods’ consolidated EBITDA of $${KF.ebitda} million includes all of the EBITDA of a subsidiary it owns 80% of. Its peers trade at ${KF.mult}× EBITDA. Its net debt is $${KF.netDebt} million and the outside shareholders’ 20% of the subsidiary is worth $${KF.minority} million. What is Kelda’s equity worth at the peers’ multiple ($ million)?`,
    answer: kfEquity, check: () => 150 * 9 - 400 - 60, unit: '$ million', places: 0, tol: 0.5,
    wrong: [{ value: kfEquity + KF.minority, say: 'The consolidated EBITDA includes the outside owners’ share of the subsidiary, so their claim must be subtracted.' }, { value: KF.ebitda * KF.mult - KF.netDebt + KF.minority, say: 'The minority interest is a claim on the company, not an asset: subtract it.' }],
    solution: `EV = 9 × 150 = $${KF.ebitda * KF.mult} million. Subtract net debt and the minority interest: ${KF.ebitda * KF.mult} − 400 − 60 = $${kfEquity} million. Numerator and denominator stay consistent: the EBITDA includes 100% of the subsidiary, so the enterprise value does too, and the minority’s share comes out in the bridge.`,
  },
  {
    id: 'f10-fn-10', lesson: 'choosing-and-adjusting-multiples', type: 'mc', kind: 'applied',
    prompt: 'A family trust holds 4% of a listed food company, too little to change how the company is run, and wants to check the shares’ price against what other companies are worth. Which multiples suit the job best?',
    options: ['Trading multiples: listed peers’ prices for small stakes', 'Transaction multiples, because takeovers show what whole companies fetch', 'The highest multiple in the sector, since the trust may sell to a bidder', 'Its own multiple at the last takeover rumour, before the market settled'],
    answer: 0,
    feedback: { 1: 'Takeover prices include a premium for control, which a 4% holder doesn’t have.', 2: 'A bid is possible, but the stake should be valued on what it is today; any bid premium is a separate chance.', 3: 'Rumours move prices away from fundamentals; the undisturbed price, or peers’ prices, is the guide.' },
    solution: 'Trading multiples come from share prices: prices for small, liquid stakes with no control, which is what the trust holds. Transaction multiples suit valuing a whole company for sale, because they include what buyers paid for control and synergies.',
  },
  {
    id: 'f10-fn-11', lesson: 'sum-of-the-parts', type: 'fill', kind: 'conceptual',
    prompt: 'Complete the statement about breaking up a group.',
    text: 'A break-up loses [[0]], the savings the group made through its scale; it leaves [[1]], head-office costs the separate companies still carry; and a sale of a division can bring [[2]], which a qualifying spin-off avoids.',
    blanks: [
      { options: ['dis-synergies', 'stranded costs', 'tax on the gain', 'a control premium'], answer: 0 },
      { options: ['dis-synergies', 'stranded costs', 'tax on the gain', 'a control premium'], answer: 1 },
      { options: ['dis-synergies', 'stranded costs', 'tax on the gain', 'a control premium'], answer: 2 },
    ],
    solution: 'A sum of the parts values each division on its own, but separating them is not free: dis-synergies (lost purchasing scale, shared services), stranded costs, one-off separation costs and, for a sale, tax on the gain over the tax basis. A break-up releases value only if the discount exceeds these costs.',
  },
  {
    id: 'f10-fn-12', lesson: 'sum-of-the-parts', type: 'num', kind: 'applied',
    prompt: `Garrow Group’s divisions are worth $${usd(GG.segmentsEv)} million on their peers’ multiples. Splitting them up would lose $${GG.dissyn} million a year of purchasing savings, which the analyst capitalises at ${GG.dissynMult}×, and cost $${GG.separation} million once, before tax (deductible at ${pc(GG.tax, 0)}%). Garrow’s net debt is $${GG.netDebt} million and it has ${GG.shares} million shares. What is the break-up worth per share ($, 2 decimals)?`,
    answer: Math.round(ggPer * 100) / 100, check: () => (2000 - 40 - 15 - 500) / 50, unit: '$', places: 2, tol: 0.005,
    wrong: [
      { value: Math.round((ggEquity - GG.separation * GG.tax) / GG.shares * 100) / 100, say: 'The separation cost is deductible, so it costs $20 million × (1 − 25%) after tax.' },
      { value: Math.round((ggEquity + GG.dissyn * GG.dissynMult) / GG.shares * 100) / 100, say: 'The lost savings are a cost of the break-up for every year after it: subtract their capitalised value.' },
    ],
    solution: `Break-up equity = 2,000 − 5 × 8 − 20 × 0.75 − 500 = $${usd(ggEquity)} million; ÷ 50 = $${f2(ggPer)} a share. Set that against the share price to see whether a break-up releases value.`,
  },
  {
    id: 'f10-fn-13', lesson: 'mergers-and-acquisitions', type: 'num', kind: 'numerical',
    prompt: `Esk Valley Foods’ equity is worth $${usd(EV_.standalone)} million on its own; it has ${EV_.shares} million shares and employees hold ${EV_.options[0].n} million options at $${EV_.options[0].strike}. A buyer values the synergies at $${EV_.synergies} million after integration costs and expects $${EV_.fees} million of fees. What is the most it can offer per share without destroying value for its own shareholders ($, 2 decimals)?`,
    answer: Math.round(evMax * 100) / 100, check: () => (1200 + 300 - 30 + 3 * 18) / (60 + 3), unit: '$', places: 2, tol: 0.005,
    wrong: [
      { value: Math.round((EV_.standalone + EV_.synergies - EV_.fees) / EV_.shares * 100) / 100, say: 'That ignores the options. At any price above $18 they will be exercised, so the buyer pays for 63 million shares and receives the $54 million exercise money.' },
      { value: Math.round((EV_.standalone + EV_.synergies) / (EV_.shares + 3) * 100) / 100, say: 'The fees reduce what the buyer can afford, and the options’ exercise money is cash the buyer receives.' },
    ],
    solution: `The buyer can pay at most standalone + synergies − fees = 1,200 + 300 − 30 = $${usd(EV_.standalone + EV_.synergies - EV_.fees)} million for the equity. With the options exercised: price = (1,470 + 3 × 18) ÷ (60 + 3) = $${f2(evMax)}, above $18, so the options are indeed in the money. Paying that much hands every dollar of synergy to the target’s holders.`,
  },
  {
    id: 'f10-fn-14', lesson: 'mergers-and-acquisitions', type: 'mc', kind: 'conceptual',
    prompt: 'A US bidder wants control of a target company as fast as possible and will pay cash. Why might it make a tender offer to the target’s shareholders rather than agree a merger that the shareholders vote on?',
    options: ['A tender offer avoids antitrust review, which applies only to mergers', 'A merger can pay only in the buyer’s shares, never in cash', 'A tender offer can close soon after 20 business days, with no vote', 'A tender offer lets the bidder pay some holders more than others'],
    answer: 2,
    feedback: { 0: 'Large deals face Hart–Scott–Rodino review either way; a cash tender offer’s waiting period is shorter (15 days rather than 30), not absent.', 1: 'Mergers can pay cash, shares or both.', 3: 'The SEC’s rules require a tender offer to be open to all holders at the best price paid to any.' },
    solution: 'A merger needs board approval and a vote of the shareholders (Delaware §251), with a proxy statement and a meeting. A tender offer goes straight to the holders and must stay open at least 20 business days, at one price for all; once enough shares are tendered the bidder has control.',
  },
  {
    id: 'f10-fn-15', lesson: 'accretion-and-dilution', type: 'num', kind: 'numerical',
    prompt: `Swale Brewing earns $${TB.ni} million on ${TB.shares} million shares. It pays $${TB.cash} million from its own cash, which was earning ${pc(TB.cashRate, 0)}% before tax, for a brewer that earns $${TB.targetNi} million after tax. Tax is ${pc(TB.tax, 0)}%, with no synergies or fees. By how much does Swale’s EPS change (%, 2 decimals)?`,
    answer: Math.round(tbChange * 1e4) / 100, check: () => ((150 + 20 - 300 * 0.04 * 0.75) / 150 - 1) * 100, unit: '%', places: 2, tol: 0.01,
    wrong: [
      { value: Math.round(TB.targetNi / TB.ni * 1e4) / 100, say: 'Spending the cash gives up the interest it earned, after tax.' },
      { value: Math.round((TB.targetNi - TB.cash * TB.cashRate) / TB.ni * 1e4) / 100, say: 'The lost interest would have been taxed, so the earnings forgone are $12 million × (1 − 25%).' },
    ],
    solution: `Lost interest after tax = 300 × 4% × 0.75 = $9 million. Net income = 150 + 20 − 9 = $${tbNi} million on the same 60 million shares: EPS rises from $2.50 to $${(tbNi / TB.shares).toFixed(4)}, by ${pc(tbChange, 2)}%. Cash earning little makes almost any purchase look accretive.`,
  },
  {
    id: 'f10-fn-16', lesson: 'accretion-and-dilution', type: 'mc', kind: 'applied',
    prompt: 'A buyer will pay $150 million for a company whose founders want $200 million: the founders are sure their new product will sell, the buyer is not. Which term would best bridge the gap?',
    options: ['A fixed exchange ratio, so the founders share the buyer’s share-price risk', 'An earn-out: more is paid only if the product meets agreed targets', 'A larger break fee, payable if the buyer walks away before completion', 'Paying in cash instead of shares, so the founders are paid at once'],
    answer: 1,
    feedback: { 0: 'An exchange ratio shares the risk in the buyer’s shares, not in the target’s product.', 2: 'A break fee protects against the deal failing to complete; it says nothing about what the business turns out to be worth.', 3: 'Cash settles the price now, which is the problem: the two sides disagree about it.' },
    solution: 'An earn-out pays part of the price later, if the business meets targets (sales or profit of the new product) agreed now. Each side gets the price it believes in: the founders are paid more if they are right, the buyer pays less if they are not.',
  },
  {
    id: 'f10-fn-17', lesson: 'leveraged-buyouts', type: 'num', kind: 'numerical',
    prompt: `A buyout fund reports an IRR of ${pc(MO.irr, 0)}% a year on an investment it held for ${MO.years} years, with no cash paid out before the sale. What multiple of its money did it make (×, 2 decimals)?`,
    answer: Math.round(moMoic * 100) / 100, check: () => 1.18 ** 6, unit: '×', places: 2, tol: 0.005,
    wrong: [{ value: Math.round((1 + MO.irr * MO.years) * 100) / 100, say: 'That adds 18% a year without compounding. An IRR compounds: (1.18)⁶.' }],
    solution: `With a single cash flow in and out, MOIC = (1 + IRR)ⁿ = 1.18⁶ = ${f2(moMoic)}×. The same IRR over a shorter hold means a smaller multiple, which is why investors look at both.`,
  },
  {
    id: 'f10-fn-18', lesson: 'leveraged-buyouts', type: 'mc', kind: 'conceptual',
    prompt: 'Which of these businesses is the best candidate for a leveraged buyout?',
    options: ['A biotech start-up with one drug in trials and no sales', 'A software firm that reinvests all its cash to grow fast', 'A mature packaging maker with steady cash flow and little need for new investment', 'A copper miner whose profits swing with the metal price'],
    answer: 2,
    feedback: { 0: 'No cash flow to pay interest: lenders won’t lend much against hopes.', 1: 'Cash spent on growth is not available to repay debt.', 3: 'Swinging profits make heavy debt dangerous: one bad year can breach covenants.' },
    solution: 'Buyout debt is repaid from cash flow, so sponsors look for steady, predictable cash generation, modest capital needs and assets lenders can rely on. Growth helps, but only if it doesn’t consume the cash the debt needs.',
  },
  {
    id: 'f10-fn-19', lesson: 'distress-and-restructuring', type: 'num', kind: 'numerical',
    prompt: `Sowerby Mills’ ratios are: working capital ÷ total assets ${f2(SM.wc)}; retained earnings ÷ total assets ${f2(SM.re)}; EBIT ÷ total assets ${f2(SM.ebit)}; market value of equity ÷ total liabilities ${f2(SM.mveTl)}; sales ÷ total assets ${f2(SM.sales)}. What is its Altman Z-score (2 decimals)?`,
    answer: Math.round(smZ * 100) / 100, check: () => 1.2 * 0.05 + 1.4 * 0.10 + 3.3 * 0.02 + 0.6 * 0.30 + 0.999 * 1.20, unit: '', places: 2, tol: 0.011,
    wrong: [{ value: Math.round((SM.wc + SM.re + SM.ebit + SM.mveTl + SM.sales) * 100) / 100, say: 'The ratios are weighted: 1.2, 1.4, 3.3, 0.6 and 0.999.' }],
    solution: `Z = 1.2 × 0.05 + 1.4 × 0.10 + 3.3 × 0.02 + 0.6 × 0.30 + 0.999 × 1.20 = ${smZ.toFixed(4)}, or 1.64 (1.65 with the common rounding of the last coefficient to 1.0): below 1.81, in Altman’s distress zone. Its low profitability and thin equity cushion do the damage; the sales ratio keeps it from being lower still.`,
  },
  {
    id: 'f10-fn-20', lesson: 'distress-and-restructuring', type: 'mc', kind: 'conceptual',
    prompt: 'A Chapter 11 plan gives one unsecured creditor, who voted against it, less than it would receive if the company were liquidated under Chapter 7. Can the court confirm the plan?',
    options: ['Yes, if two-thirds of the class by amount voted to accept it', 'Yes: the court can always cram a plan down on dissenting creditors', 'No: each dissenter must get at least its liquidation value', 'No: unsecured creditors must be paid in full before any plan is confirmed'],
    answer: 2,
    feedback: { 0: 'A class vote binds the class, but the best-interests test protects each dissenting member of an impaired class, whatever the class decided.', 1: 'Cramdown overrides a dissenting class, and only if the plan is fair and equitable; it doesn’t override the best-interests test.', 3: 'Plans routinely pay unsecured creditors less than in full; the test is against liquidation, not full payment.' },
    solution: 'Among the conditions for confirmation, the best-interests test requires that every creditor in an impaired class who rejects the plan receives at least what it would in a Chapter 7 liquidation. The plan must also be feasible, and at least one impaired class must accept it.',
  },
  {
    id: 'f10-fn-21', lesson: 'fcff-and-fcfe', type: 'num', kind: 'numerical',
    prompt: `Ormside Chemicals is financed ${pc(BC.e, 0)}% by equity and ${pc(BC.d, 0)}% by debt at market values. Its cost of equity is ${pc(BC.ke, 0)}%, its pre-tax cost of debt ${pc(BC.kd, 0)}% and its tax rate ${pc(BC.tax, 0)}%. What is its WACC (%, 2 decimals)?`,
    answer: Math.round(bcWacc * 1e4) / 100, check: () => (0.7 * 0.10 + 0.3 * 0.06 * 0.75) * 100, unit: '%', places: 2, tol: 0.01,
    wrong: [{ value: Math.round((BC.e * BC.ke + BC.d * BC.kd) * 1e4) / 100, say: 'Interest is deductible, so the debt costs 6% × (1 − 25%) after tax.' }],
    solution: `WACC = 0.70 × 10% + 0.30 × 6% × (1 − 0.25) = ${pc(bcWacc, 2)}%. It is the rate for FCFF, which is computed as if the company paid tax on all its operating profit; the tax saving on interest enters here instead.`,
  },
  {
    id: 'f10-fn-22', lesson: 'terminal-value', type: 'num', kind: 'applied',
    prompt: `Ravel Retail’s enterprise value is $${usd(RR.ev)} million. Next year’s FCFF is expected to be $${RR.fcff1} million and its WACC is ${pc(RR.wacc)}%. If the market values it as a growing perpetuity, what growth rate for ever does the price imply (%, 1 decimal)?`,
    answer: Math.round(rrG * 1000) / 10, check: () => (0.085 - 75 / 1500) * 100, unit: '%', places: 1, tol: 0.05,
    wrong: [{ value: Math.round(RR.fcff1 / RR.ev * 1000) / 10, say: 'That is the free-cash-flow yield. Growth is the WACC less that yield: EV = FCFF ÷ (WACC − g).' }],
    solution: `EV = FCFF ÷ (WACC − g), so g = 0.085 − 75 ÷ 1,500 = ${pc(rrG)}%. Turning a price into the growth it implies tells you what you must believe to buy the shares.`,
  },
];
