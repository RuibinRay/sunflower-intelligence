// assess-m1.js — F10 module 1 test: Valuing a business (choosing-a-valuation-approach, fcff-and-fcfe, terminal-value,
// young-cyclical-and-distressed). No hints; full solutions shown on review. Tealby Water, Haddon Tiles, Ravenglass
// Mills, Selby Glass, Tarrant Foods, Pitcairn Robotics and every figure about them are fictional and introduced here;
// Carrick Steel's history and the market's risk-free rate and premium are the case's (fictional).
import { MARKET, CARRICK, TAX } from './case.js?v=52';
import * as DL from '../../../core/deals.js?v=52';

const pc = (x, d = 1) => (x * 100).toFixed(d);
const f1 = (x) => x.toFixed(1), f2 = (x) => x.toFixed(2);
const usd = (x, d = 1) => x.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });

// Tealby Water: the enterprise value its share price implies ($ millions; options by the treasury-stock method)
const TW = { price: 15, shares: 80, options: [{ n: 4, strike: 10 }], debt: 900, cash: 60, preferred: 100, minorities: 50, associate: 80, pension: 40 };
const twDiluted = DL.dilutedShares({ price: TW.price, shares: TW.shares, options: TW.options });
const twEquity = twDiluted * TW.price;
const twEv = twEquity + TW.debt - TW.cash + TW.preferred + TW.minorities - TW.associate + TW.pension * (1 - TAX);
// Haddon Tiles: FCFE from net income
const HT = { ni: 54, da: 30, capex: 45, dNwc: 6, borrow: 20, repay: 12 };
const htFcfe = HT.ni + HT.da - HT.capex - HT.dNwc + (HT.borrow - HT.repay);
// Ravenglass Mills: relevered cost of equity after a recapitalisation
const RM = { betaU: 0.80, de: 0.60 };
const rmBeta = DL.releverBeta(RM.betaU, RM.de, TAX);
const rmKe = MARKET.rf + rmBeta * MARKET.mrp;
const rmKeNoTax = MARKET.rf + RM.betaU * (1 + RM.de) * MARKET.mrp, rmKeU = MARKET.rf + RM.betaU * MARKET.mrp;
const rmKeDV = MARKET.rf + RM.betaU * (1 + (1 - TAX) * RM.de / (1 + RM.de)) * MARKET.mrp;
// Selby Glass: the exit multiple a Gordon terminal value implies
const SG = { fcff: 110, ebitda: 200, r: 0.085, g: 0.025 };
const sgTv = DL.gordonTV({ cf1: SG.fcff * (1 + SG.g), r: SG.r, g: SG.g });
const sgMult = sgTv / SG.ebitda;
// Tarrant Foods: what its Gordon terminal value assumes about new investment
const TF = { nopat1: 160, fcff1: 144, g: 0.03, r: 0.09, roic: 0.12 };
const tfRR = 1 - TF.fcff1 / TF.nopat1, tfRonic = TF.g / tfRR;
const tfGordon = DL.gordonTV({ cf1: TF.fcff1, r: TF.r, g: TF.g });
const tfDriver = DL.valueDriverTV({ nopat1: TF.nopat1, g: TF.g, ronic: TF.roic, r: TF.r });
// Pitcairn Robotics: three outcomes
const PR = [{ p: 0.25, value: 400, what: 'it wins a defence contract and scales' }, { p: 0.45, value: 120, what: 'it grows slowly in civilian markets' }, { p: 0.30, value: 5, what: 'it fails and its patents are sold' }];
const prValue = DL.probabilityWeighted({ scenarios: PR });
// Carrick Steel: normalised on the decade's average EBIT in dollars rather than its average margin
const cEbit = CARRICK.revenue.map((r, i) => r * CARRICK.ebitMargin[i]);
const cAvg = DL.normalisedEarnings({ earnings: cEbit, method: 'average' }).earnings;
const cMargin = DL.normalisedEarnings({ revenue: CARRICK.revenue.at(-1), margins: CARRICK.ebitMargin }).earnings;
const epsOf = (ebit) => (ebit - CARRICK.interest) * (1 - TAX) / CARRICK.shares;
const cEps = epsOf(cAvg), cEpsMargin = epsOf(cMargin), cEps2028 = epsOf(cEbit.at(-1));

export const items = [
  {
    id: 'f10-m1-1', lesson: 'choosing-a-valuation-approach', type: 'num', kind: 'applied',
    prompt: `Tealby Water’s ${TW.shares} million shares trade at $${f2(TW.price)}, and employees hold ${TW.options[0].n} million options with an exercise price of $${f2(TW.options[0].strike)}. Its balance sheet shows debt of $${TW.debt} million, cash of $${TW.cash} million, preferred shares of $${TW.preferred} million and minority interests of $${TW.minorities} million; it owns a stake in an associate worth $${TW.associate} million, and its pension plan is $${TW.pension} million short before tax (contributions are deductible at ${pc(TAX, 0)}%). What enterprise value does the share price imply ($ million)?`,
    answer: Math.round(twEv * 10) / 10, check: () => (80 + 4 - 4 * 10 / 15) * 15 + 900 - 60 + 100 + 50 - 80 + 40 * 0.75, unit: '$ million', places: 1, tol: 0.5,
    wrong: [
      { value: Math.round((TW.shares * TW.price + twEv - twEquity) * 10) / 10, say: 'That uses the basic shares only. The options are in the money at $15, so count the extra shares the treasury-stock method gives: 4 − 4 × 10 ÷ 15.' },
      { value: Math.round((twEv + TW.pension * TAX) * 10) / 10, say: 'That adds the pension deficit before tax. Funding it is deductible, so the claim on the firm is $40 million × (1 − 25%).' },
      { value: Math.round((twEv + 2 * TW.associate) * 10) / 10, say: 'The associate is a non-operating asset: its earnings are not in EBITDA. Going from the market value of equity to the operations, subtract it.' },
    ],
    solution: `Diluted shares = 80 + 4 − 4 × 10 ÷ 15 = ${twDiluted.toFixed(3)} million, so the equity is worth ${twDiluted.toFixed(3)} × $15 = $${usd(twEquity)} million. Add the other claims and take away what is not part of the operations: $${usd(twEquity)} + 900 − 60 + 100 + 50 − 80 + 40 × 0.75 = $${usd(twEv)} million. That is the figure to set against EBITDA for a multiple, or against a DCF of the operations.`,
  },
  {
    id: 'f10-m1-2', lesson: 'choosing-a-valuation-approach', type: 'mc', kind: 'conceptual',
    prompt: 'A dry-bulk shipping company has earned less than its cost of capital for five years and trades at $12 a share. Ship brokers value its fleet, less its debt, at $18 a share, and second-hand ships of its type sell readily. Which figure is the most useful anchor for its value?',
    options: ['What its ships would fetch if sold, less the debt that must be repaid', 'A DCF of management’s forecast, since a going concern is worth its cash flows', 'Its P/E against the other listed dry-bulk shipping companies', 'Its share price, because the market has already weighed the fleet’s value'],
    answer: 0,
    feedback: { 1: 'A DCF is right in principle, but a business that earns less than its cost of capital on assets that sell readily is worth more sold than run: the asset value is the floor the DCF should be compared with.', 2: 'Its earnings are depressed and cyclical, so its P/E says little; and the peers share the same problem.', 3: 'The gap between the price and the fleet’s value is the question; the price can’t answer it.' },
    solution: 'When assets have a liquid second-hand market and the business earns less than its cost of capital, the asset-based value (what the assets fetch, less the claims on them) sets a floor: owners could do better by selling the ships. The $6 gap says the market expects the losses to go on and doubts that anyone will sell, or that the broker values are stale.',
  },
  {
    id: 'f10-m1-3', lesson: 'fcff-and-fcfe', type: 'num', kind: 'numerical',
    prompt: `Haddon Tiles earned net income of $${HT.ni} million. Depreciation was $${HT.da} million, capital spending $${HT.capex} million and its working capital rose by $${HT.dNwc} million. It borrowed $${HT.borrow} million of new debt and repaid $${HT.repay} million. What was its free cash flow to equity ($ million)?`,
    answer: htFcfe, check: () => 54 + 30 - 45 - 6 + 20 - 12, unit: '$ million', places: 0, tol: 0.5,
    wrong: [
      { value: htFcfe - (HT.borrow - HT.repay), say: 'That leaves out the net borrowing. Money borrowed is cash the shareholders can take out; repayments are cash they can’t.' },
      { value: htFcfe - 2 * (HT.borrow - HT.repay), say: 'Net borrowing adds to FCFE: the $8 million of new debt, net of repayments, is available to shareholders.' },
      { value: htFcfe + 2 * HT.dNwc, say: 'A rise in working capital uses cash, so it is subtracted.' },
    ],
    solution: `FCFE = net income + depreciation − capital spending − increase in working capital + net borrowing = 54 + 30 − 45 − 6 + (20 − 12) = $${htFcfe} million. Net income is already after interest, so nothing more is taken off for it.`,
  },
  {
    id: 'f10-m1-4', lesson: 'fcff-and-fcfe', type: 'mc', kind: 'conceptual',
    prompt: 'A company will keep exactly $200 million of debt for ever, whatever happens to the value of its business. In an adjusted present value (APV), at what rate should its interest tax shields be discounted?',
    options: ['The cost of debt, as the shields are as safe as the interest', 'The unlevered cost of capital, the rate for the business’s own cash flows', 'The WACC, since the shields are part of the firm’s free cash flow', 'The risk-free rate, because the tax rate is fixed by law and can’t change'],
    answer: 0,
    feedback: { 1: 'That is the rate when the debt is rebalanced to a fixed share of value, so the shields rise and fall with the business. A fixed dollar amount of debt makes them as safe as the interest payments.', 2: 'The WACC already contains the tax saving through the after-tax cost of debt; APV adds the shields separately, so using the WACC would mix the two methods.', 3: 'The shields depend on the firm paying its interest and having profits to deduct it from, so they carry the debt’s risk, not none.' },
    solution: 'With a fixed amount of debt, each year’s shield is tax rate × interest, received as long as the interest is paid and can be deducted: it is as risky as the debt, so it is discounted at the cost of debt (and a permanent shield is worth tax rate × debt). If the debt were rebalanced to a fixed share of value, the shields would move with the business and be discounted at the unlevered cost of capital.',
  },
  {
    id: 'f10-m1-5', lesson: 'fcff-and-fcfe', type: 'num', kind: 'applied',
    prompt: `Ravenglass Mills has an unlevered beta of ${f2(RM.betaU)} and plans to borrow and buy back shares until its debt is ${f2(RM.de)} times its equity at market value. Its tax rate is ${pc(TAX, 0)}%; the risk-free rate is ${pc(MARKET.rf, 2)}% and the market risk premium ${pc(MARKET.mrp, 1)}%. What will its cost of equity be (%, 2 decimals)?`,
    answer: Math.round(rmKe * 1e4) / 100, check: () => (0.0483 + 0.8 * (1 + 0.75 * 0.6) * 0.055) * 100, unit: '%', places: 2, tol: 0.01,
    wrong: [
      { value: Math.round(rmKeNoTax * 1e4) / 100, say: 'That relevers without tax. Interest is deductible, so the debt adds less risk to the equity: β = βᵤ × [1 + (1 − t) × D/E].' },
      { value: Math.round(rmKeU * 1e4) / 100, say: 'That is the unlevered cost of capital. The shareholders now bear the business risk on a smaller base of equity, so their beta rises.' },
      { value: Math.round(rmKeDV * 1e4) / 100, say: 'That uses debt ÷ total value (0.375). The relevering formula takes debt ÷ equity.' },
    ],
    solution: `Relevered beta = ${f2(RM.betaU)} × [1 + (1 − 0.25) × 0.60] = ${rmBeta.toFixed(3)}. Cost of equity = ${pc(MARKET.rf, 2)}% + ${rmBeta.toFixed(3)} × ${pc(MARKET.mrp, 1)}% = ${pc(rmKe, 2)}%. The unlevered rate, ${pc(rmKeU, 2)}%, would still be the right rate for the business’s own cash flows.`,
  },
  {
    id: 'f10-m1-6', lesson: 'terminal-value', type: 'num', kind: 'numerical',
    prompt: `Selby Glass’s last forecast year has FCFF of $${SG.fcff} million and EBITDA of $${SG.ebitda} million. Its WACC is ${pc(SG.r)}% and its cash flows are expected to grow ${pc(SG.g)}% a year after that. What multiple of last-year EBITDA does its Gordon terminal value represent (×, 2 decimals)?`,
    answer: Math.round(sgMult * 100) / 100, check: () => 110 * 1.025 / (0.085 - 0.025) / 200, unit: '×', places: 2, tol: 0.01,
    wrong: [
      { value: Math.round(SG.fcff / (SG.r - SG.g) / SG.ebitda * 100) / 100, say: 'The Gordon value at the end of the last year uses the next year’s cash flow, FCFF × (1 + g). (Dividing the right value by next year’s EBITDA gives the same slip.)' },
      { value: Math.round(sgTv / SG.fcff * 100) / 100, say: 'That is a multiple of FCFF. Compare the terminal value with EBITDA to set it beside the peers’ EV/EBITDA.' },
    ],
    solution: `Terminal value = 110 × 1.025 ÷ (0.085 − 0.025) = $${usd(sgTv)} million; ÷ 200 = ${f2(sgMult)}× EBITDA. If peers trade far from that, either the growth and WACC are out of line or the peers are priced on other prospects: the cross-check is the point.`,
  },
  {
    id: 'f10-m1-7', lesson: 'terminal-value', type: 'mc', kind: 'conceptual',
    prompt: 'In a five-year DCF of a growing food company, the terminal value supplies 76% of the enterprise value. What does that tell you?',
    options: ['That the forecast is too short and should run until the share falls below half', 'That its terminal assumptions need the closest testing', 'That the discount rate is too low, since a higher rate would cut the share', 'That the company is overvalued, since buyers don’t pay for cash flows so far off'],
    answer: 1,
    feedback: { 0: 'A longer forecast only moves value from the terminal value into later forecast years built on similar assumptions; a high share is normal for a growing firm.', 2: 'A higher rate does lower the share, but the share is not a test of the rate; the rate comes from the cost of capital.', 3: 'Buyers do pay for the long run: a share in any company is a claim on cash flows long after five years.' },
    solution: 'Three-quarters of the value comes from beyond the forecast, which is typical for a growing business. It is not an error, but it means the growth rate, the return on new investment it implies and the cross-check against peers’ multiples matter more than any single forecast year.',
  },
  {
    id: 'f10-m1-8', lesson: 'terminal-value', type: 'steps', kind: 'applied',
    prompt: `In the first year after Tarrant Foods’ forecast, its NOPAT is $${TF.nopat1} million and its FCFF $${TF.fcff1} million; the analyst’s Gordon terminal value grows both at ${pc(TF.g, 0)}% a year for ever and discounts them at its ${pc(TF.r, 0)}% WACC. Tarrant earns ${pc(TF.roic, 0)}% on the capital it has today.`,
    steps: [
      { id: 'f10-m1-8a', type: 'num', kind: 'applied', prompt: 'What return on new investment does the analyst’s terminal value assume (%)?',
        answer: Math.round(tfRonic * 1000) / 10, check: () => 0.03 / ((160 - 144) / 160) * 100, unit: '%', places: 1, tol: 0.05,
        wrong: [{ value: Math.round(tfRR * 1000) / 10, say: 'That is the share of NOPAT reinvested. The return on new investment is growth ÷ reinvestment rate.' }, { value: TF.roic * 100, say: 'That is the return on today’s capital. The FCFF the analyst uses implies a different return on the new capital.' }] },
      { id: 'f10-m1-8b', type: 'num', kind: 'applied', prompt: `If new investment earned only the ${pc(TF.roic, 0)}% Tarrant earns today, what would the terminal value be, by the value-driver formula ($ million)?`,
        answer: Math.round(tfDriver * 10) / 10, check: () => 160 * (1 - 0.03 / 0.12) / (0.09 - 0.03), unit: '$ million', places: 1, tol: 0.5,
        wrong: [{ value: Math.round(tfGordon * 10) / 10, say: 'That is the analyst’s Gordon value, which assumes the higher return. Reinvest g ÷ RONIC of NOPAT and value what is left.' }, { value: Math.round(TF.nopat1 / (TF.r - TF.g) * 10) / 10, say: 'That pays out all of NOPAT while still growing 3%: growth needs reinvestment.' }] },
    ],
    solution: `Reinvestment = 160 − 144 = $16 million, ${pc(tfRR, 0)}% of NOPAT; growing ${pc(TF.g, 0)}% on that implies a return on new capital of 3% ÷ 10% = ${pc(tfRonic, 0)}%, far above the ${pc(TF.roic, 0)}% Tarrant earns now. At 12%, growth of 3% needs 25% of NOPAT reinvested: TV = 160 × (1 − 0.25) ÷ 0.06 = $${usd(tfDriver)} million instead of $${usd(tfGordon)} million. A terminal value should say what it assumes about new investment, and the assumption should be defensible.`,
  },
  {
    id: 'f10-m1-9', lesson: 'young-cyclical-and-distressed', type: 'num', kind: 'numerical',
    prompt: `Pitcairn Robotics has no profits yet. Its investors see three outcomes: ${PR.map((s) => `${s.what} (equity worth $${s.value} million, chance ${pc(s.p, 0)}%)`).join('; ')}. What is its equity worth on these estimates ($ million)?`,
    answer: prValue, check: () => 0.25 * 400 + 0.45 * 120 + 0.30 * 5, unit: '$ million', places: 1, tol: 0.5,
    wrong: [
      { value: Math.round((400 + 120 + 5) / 3 * 10) / 10, say: 'That weights the outcomes equally. Weight each by its chance.' },
      { value: 0.25 * 400 + 0.45 * 120, say: 'Include the failure outcome too: the patents are worth something even then.' },
    ],
    solution: `Value = 0.25 × 400 + 0.45 × 120 + 0.30 × 5 = $${f1(prValue)} million. Each outcome’s value should come from its own plan, discounted at a normal cost of capital; the probabilities, not an inflated discount rate, carry the chance of failure.`,
  },
  {
    id: 'f10-m1-10', lesson: 'young-cyclical-and-distressed', type: 'num', kind: 'applied',
    prompt: `A second analyst normalises Carrick Steel’s earnings differently: instead of applying the decade’s average EBIT margin to 2028 revenue, this analyst averages the ten years’ EBIT in dollars (revenue × margin each year, 2019–2028, from the case). With $${CARRICK.interest} million of interest, ${pc(TAX, 0)}% tax and ${CARRICK.shares} million shares, what normalised EPS does her method give ($, 2 decimals)?`,
    answer: Math.round(cEps * 100) / 100, check: () => ((1800 * 0.06 + 1650 * 0.02 + 2100 * 0.09 + 2600 * 0.15 + 2300 * 0.10 + 2050 * 0.05 + 1950 * 0.03 + 2200 * 0.07 + 2500 * 0.11 + 2700 * 0.14) / 10 - 30) * 0.75 / 100, unit: '$', places: 2, tol: 0.005,
    wrong: [
      { value: Math.round(cEpsMargin * 100) / 100, say: 'That is the margin method: the average margin times 2028 revenue. Her method averages the dollars of EBIT.' },
      { value: Math.round(cEps2028 * 100) / 100, say: 'That is 2028’s EPS, near the top of the cycle.' },
    ],
    solution: `Average EBIT 2019–2028 = $${usd(cAvg)} million. EPS = (${usd(cAvg)} − 30) × 0.75 ÷ 100 = $${f2(cEps)}, against $${f2(cEpsMargin)} by the margin method. Revenue has grown over the decade, so the average dollar EBIT describes a smaller company than today’s: the margin method, which applies the cycle’s average margin to today’s size, suits a growing cyclical better.`,
  },
  {
    id: 'f10-m1-11', lesson: 'young-cyclical-and-distressed', type: 'multi', kind: 'conceptual',
    prompt: 'In the Merton model, a heavily indebted firm’s equity is a call option on its assets, with the face value of its debt as the exercise price. Which of these, other things equal, raise the value of its equity? Select all that apply.',
    options: ['A rise in the volatility of the firm’s assets', 'More time until the debt falls due', 'A higher risk-free interest rate', 'A larger face value of debt due at maturity', 'A fall in the market value of the firm’s assets'],
    answer: [0, 1, 2],
    feedback: { 3: 'A higher exercise price lowers a call’s value: more must be repaid before the shareholders get anything.', 4: 'The call is on the assets; less of them is worth less to the shareholders.' },
    solution: 'Limited liability means the shareholders keep any upside but can lose no more than their shares, so more volatility and more time raise the equity’s value (at the creditors’ expense), and a higher interest rate lowers the present value of the debt to be repaid. A larger debt or smaller assets lower it.',
  },
];
