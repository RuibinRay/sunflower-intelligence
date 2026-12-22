// institutions.js — the F13 Financial Markets, Institutions and Ethics engine: banks (income and margin, risk-weighted
// assets, capital ratios as reported and marked to market, liquidity coverage, a run paid from reserves, fire sales and
// breaking points), monetary policy (the Taylor rule, real rates, bill prices), insurance (pooling with and without
// correlation, premiums, the combined ratio, claim payments, adverse selection, prevention), markets (walking an order
// book, splitting a spread, netting, a default waterfall, event studies, news already in the price, luck), behaviour
// (prospect theory, the disposition effect, a short squeeze), crises (deleveraging, a rational bubble, contagion),
// currencies (cross rates, triangular arbitrage, simple-interest forwards, the basis, uncovered parity, purchasing power
// parity) and regulation (risk shifting, resolution, the cost of capital rules).
// Pure functions, no DOM. Least squares, means and standard deviations stay in core/stats.js, and what a yearly fund fee
// costs in core/investments.js (`feeDrag`). They are re-exported, not rewritten.
//
// Conventions (stated in the lessons):
// - money is in whatever unit the caller uses ($, $ thousand, $ million); rates, returns, weights and probabilities are
//   decimals (0.05 = 5%); losses, outflows and discounts are positive numbers;
// - an exchange rate is units of the SECOND currency per one of the FIRST: EUR/USD 1.12 is $1.12 per euro. In
//   forwardFx, uipSpot and impliedRate, `rQuote` is the second currency's interest rate and `rBase` the first's;
// - FORWARDS USE SIMPLE INTEREST, 1 + r·T, the money-market convention. core/derivatives.js's fxForward (F08) compounds,
//   (1 + r)^T. The two agree at T = 1 and differ slightly for part-years: 1.1297 here against 1.1295 in F13's case;
// - an insurance claim under a coinsurance clause is scaled first, then the deductible comes off (claimPayment);
// - capital: unrealised losses already inside equity are given AFTER tax and added back; losses on held-to-maturity
//   bonds are given BEFORE tax. The run and fire-sale functions ignore tax;
// - bad inputs give NaN, or an object with `error`; nothing throws.
// Tested in tests/institutions.test.mjs against an independent Python implementation
// (tests/make_fixtures_institutions.py) and against identities that must hold.
import { ols, mean, sd, normQuantile } from './stats.js?v=50';
import { feeDrag } from './investments.js?v=50';

export { ols, mean, sd, normQuantile, feeDrag };

const sum = (a) => a.reduce((s, x) => s + x, 0);
const EPS = 1e-9;
const pos = (x) => Math.max(0, x);

// ================================================================ banks: income, capital, liquidity
/** A bank's income statement and its main ratios. Costs and the provision are positive.
 *  earningAssets, assets and equity are averages over the year. */
export function bankIncome({ interestIncome, interestExpense, provision = 0, fees = 0, costs = 0, taxRate = 0, earningAssets, assets, equity }) {
  const nii = interestIncome - interestExpense, preTax = nii - provision + fees - costs, tax = pos(preTax) * taxRate, netIncome = preTax - tax;
  return { nii, preTax, tax, netIncome, nim: nii / earningAssets, roa: netIncome / assets, roe: netIncome / equity, multiplier: assets / equity, efficiency: costs / (nii + fees) };
}

/** Risk-weighted assets. items [{ name, amount, weight, conversion }]; conversion (default 1) turns an off-balance-sheet
 *  commitment into an asset amount first. */
export function rwa(items) {
  const rows = items.map((x) => ({ ...x, rwa: x.amount * (x.conversion ?? 1) * x.weight }));
  return { total: sum(rows.map((r) => r.rwa)), rows };
}

/**
 * Capital ratios, as reported and marked to market.
 *   equity          book equity, after any unrealised loss on available-for-sale bonds
 *   unrealisedLoss  that loss, after tax (added back in the reported ratio)
 *   goodwill        deducted
 *   htmLoss         the unrecognised loss on held-to-maturity bonds, before tax
 * → { cet1, tier1, total, cet1Ratio, tier1Ratio, totalRatio, leverage (tier 1 ÷ assets), marked, markedRatio }
 * `marked` removes the add-back and takes the held-to-maturity loss after tax; risk-weighted assets are left unchanged.
 */
export function capitalRatios({ equity, unrealisedLoss = 0, goodwill = 0, at1 = 0, tier2 = 0, rwa: weighted, assets, htmLoss = 0, taxRate = 0 }) {
  const cet1 = equity + unrealisedLoss - goodwill, tier1 = cet1 + at1, total = tier1 + tier2;
  const marked = cet1 - unrealisedLoss - htmLoss * (1 - taxRate);
  return { cet1, tier1, total, cet1Ratio: cet1 / weighted, tier1Ratio: tier1 / weighted, totalRatio: total / weighted, leverage: tier1 / assets, marked, markedRatio: marked / weighted };
}

/** The capital above a required ratio, and the pre-tax loss that would use it up (risk-weighted assets held constant). */
export function lossHeadroom({ cet1, rwa: weighted, floor, taxRate = 0 }) {
  const capital = cet1 - floor * weighted;
  return { capital, preTaxLoss: capital / (1 - taxRate) };
}

/** Liquidity coverage: high-quality liquid assets ÷ net outflows over a 30-day stress. Level 2A assets take a haircut and
 *  may be at most 40% of the total (two-thirds of level 1); inflows count up to 75% of outflows.
 *  outflows [{ name, amount, rate }]. */
export function lcr({ level1, level2a = 0, haircut = 0.15, outflows, inflows = 0 }) {
  const level2 = level2a * (1 - haircut), counted = Math.min(level2, (2 / 3) * level1), hqla = level1 + counted;
  const rows = outflows.map((x) => ({ ...x, outflow: x.amount * x.rate })), outflow = sum(rows.map((r) => r.outflow));
  const inflow = Math.min(inflows, 0.75 * outflow), net = outflow - inflow;
  return { hqla, level2: counted, capped: level2 > counted + EPS, rows, outflow, inflow, net, ratio: net > 0 ? hqla / net : Infinity };
}

/** What one-year net interest income gains or loses when market rates move. liabilities [{ amount, beta }]: beta is the
 *  share of the move the bank passes on. `gap` is assets that reprice less (pass-through-weighted) liabilities. */
export function incomeGap({ assets, liabilities, change }) {
  const repricing = sum(liabilities.map((l) => l.amount * (l.beta ?? 1))), gap = assets - repricing;
  return { liabilities: repricing, gap, change: gap * change };
}

// ================================================================ runs and fire sales
/** Reserves through a run. flows: net withdrawals by day (negative = money coming in); borrow { dayIndex: amount }
 *  arrives on that day. → { rows [{ day, flow, borrowed, reserves }], net, short (first day index below zero, or null), low } */
export function runPath({ reserves, flows, borrow = {} }) {
  let r = reserves;
  const rows = flows.map((flow, day) => { const borrowed = borrow[day] ?? 0; r += borrowed - flow; return { day, flow, borrowed, reserves: r }; });
  const at = rows.findIndex((x) => x.reserves < -EPS);
  return { rows, net: sum(flows), short: at < 0 ? null : at, low: Math.min(reserves, ...rows.map((x) => x.reserves)) };
}

/**
 * Paying withdrawals by selling assets in order, with no lender of last resort and no tax.
 *   layers      liquid assets in the order used: [{ name, cash, loss }]; cash is what the whole layer raises, loss the
 *               loss realised if all of it is sold (pro rata for a part). Leave loss at 0 when equity already shows it.
 *   loans       the loans that can be sold after the layers run out, at `discount` below book
 *   equity      book equity at the start
 *   unrealised  all bond losses not yet in book equity, before tax (including those in `layers`)
 * → { steps, loansNeeded, loansSold, loanLoss, layerLoss, bookEquity, markedEquity, solvent, unmet }
 * bookEquity takes realised losses only; markedEquity values every bond at market, whether or not it was sold.
 */
export function fireSale({ withdrawals, layers = [], discount, loans, equity, unrealised = 0 }) {
  if (!(discount >= 0 && discount <= 1)) return { error: 'The discount must be between 0 and 1.' };
  let need = withdrawals;
  const steps = layers.map((l) => { const raised = Math.min(pos(need), l.cash); need -= raised; return { name: l.name, raised, loss: l.cash > 0 ? (l.loss ?? 0) * raised / l.cash : 0 }; });
  const layerLoss = sum(steps.map((s) => s.loss)), loansNeeded = pos(need), can = loans * (1 - discount), raised = Math.min(loansNeeded, can);
  const loansSold = raised > 0 ? raised / (1 - discount) : 0, loanLoss = loansSold - raised;
  steps.push({ name: 'loans', raised, loss: loanLoss });
  const bookEquity = equity - layerLoss - loanLoss, markedEquity = equity - unrealised - loanLoss, unmet = loansNeeded - raised;
  return { steps, loansNeeded, loansSold, loanLoss, layerLoss, bookEquity, markedEquity, unmet: unmet > EPS ? unmet : 0, solvent: markedEquity >= -EPS && unmet <= EPS };
}

/** The loan discount at which raising `need` from loans uses up all of `equity`: E ÷ (E + need). 1 if no loans need selling. */
export const breakingDiscount = ({ need, equity }) => (equity <= 0 ? 0 : need <= 0 ? 1 : equity / (equity + need));
/** The withdrawals that use up all of `equity` at a given loan discount: liquid + E(1 − d) ÷ d. */
export const breakingRun = ({ liquid, equity, discount }) => (discount > 0 ? liquid + equity * (1 - discount) / discount : Infinity);
/** What a lender of last resort would advance: assets [{ value, advance }]. */
export const borrowingCapacity = (assets) => sum(assets.map((a) => a.value * a.advance));

// ================================================================ monetary policy
/** The Taylor rule: neutral real rate + inflation + a(inflation − target) + b·output gap. PERCENT IN, PERCENT OUT, the one
 *  exception to the decimals rule, because the rule is always written that way (2.9 = 2.9%). */
export const taylor = ({ inflation, gap = 0, neutral = 2, target = 2, a = 0.5, b = 0.5 }) => neutral + inflation + a * (inflation - target) + b * gap;
/** The real rate by subtraction and exactly (Fisher). */
export const realRate = ({ nominal, inflation }) => ({ approx: nominal - inflation, exact: (1 + nominal) / (1 + inflation) - 1 });
/** The price today of `face` paid in T years, simple interest. */
export const billPrice = ({ face = 1000, rate, T = 1 }) => face / (1 + rate * T);

// ================================================================ insurance
/** A pool of n identical policies, each with chance p of a loss averaging `severity`. severityCv is the loss size's
 *  sd ÷ mean (0 = fixed size); rho the correlation between any two policies' losses.
 *  → { expected, sdOne, sdMean (of the average loss per policy), cv } */
export function poolStats({ p, severity, n = 1, rho = 0, severityCv = 0 }) {
  const expected = p * severity, sdOne = Math.sqrt(p * severity ** 2 * (1 + severityCv ** 2) - expected ** 2), sdMean = sdOne * Math.sqrt((1 + (n - 1) * rho) / n);
  return { expected, sdOne, sdMean, cv: sdMean / expected };
}
/** Capital per policy that covers the average loss in all but `tail` of years, above the expected loss (normal approximation). */
export const poolCapital = ({ sdMean, tail = 0.005 }) => normQuantile(1 - tail) * sdMean;
/** A premium in which expenses and margin are shares of the premium itself: expected ÷ (1 − expenses − margin). */
export const grossPremium = ({ expected, expenseRatio = 0, marginRatio = 0 }) => (expenseRatio + marginRatio < 1 ? expected / (1 - expenseRatio - marginRatio) : NaN);
/** Claims ratio + expense ratio, both on earned premiums. */
export function combinedRatio({ premiums, losses, expenses, investment = 0 }) {
  const underwriting = premiums - losses - expenses;
  return { claims: losses / premiums, expense: expenses / premiums, combined: (losses + expenses) / premiums, underwriting, result: underwriting + investment };
}
/**
 * What an insurer pays on one claim.
 *   With `clause` (a property policy's coinsurance clause, e.g. 0.8), in this order:
 *     1. loss × carried ÷ required, where required = clause × value and the ratio is capped at 1;
 *     2. subtract the deductible (never below 0);
 *     3. cap the payment at the sum insured.
 *   THIS ORDER IS A CONVENTION. Real policies differ (some take the deductible off first, which pays more to an
 *   underinsured owner), so a lesson states it as a term of the policy it uses.
 *   Without a clause, step 1 is skipped. `share` is the part of the loss above the deductible the policyholder keeps.
 */
export function claimPayment({ loss, deductible = 0, share = 0, value, insured = Infinity, clause = 0 }) {
  const required = clause > 0 ? clause * value : 0, scale = required > 0 ? Math.min(1, insured / required) : 1;
  const payment = Math.min(insured, pos(loss * scale - deductible) * (1 - share));
  return { payment, borne: loss - payment, required, scale };
}
/** Adverse selection: the pool is priced at its members' average expected loss, anyone unwilling to pay that leaves, and it
 *  is priced again. groups [{ name, share, expected, willing }]. → { rounds [{ price, members, leave }], price, members } */
export function poolSpiral({ groups }) {
  let inside = groups.slice();
  const rounds = [];
  while (inside.length) {
    const weight = sum(inside.map((g) => g.share)), price = sum(inside.map((g) => g.share * g.expected)) / weight;
    const leave = inside.filter((g) => g.willing < price - EPS);
    rounds.push({ price, members: inside.map((g) => g.name), leave: leave.map((g) => g.name) });
    if (!leave.length) return { rounds, price, members: inside.map((g) => g.name) };
    inside = inside.filter((g) => !leave.includes(g));
  }
  return { rounds, price: null, members: [] };
}
/** Moral hazard: a measure costing `cost` cuts the chance of a loss by dp. What it saves everyone, what it saves an owner who
 *  bears only the deductible, and the deductible at which the owner would pay for it. */
export function preventionGain({ dp, severity, deductible, cost }) {
  const saved = dp * severity, ownerSaves = dp * Math.min(deductible, severity);
  return { saved, ownerSaves, social: saved - cost, owner: ownerSaves - cost, breakDeductible: cost / dp, worthDoing: saved > cost, ownerDoes: ownerSaves > cost };
}

// ================================================================ markets: order book, spread, netting
/**
 * Fill a market or limit order against one side of the book.
 *   levels  [{ price, size }], best price first (asks for a buy, bids for a sell); limit is optional
 * → { fills, filled, unfilled, average, worst, effectiveSpread, cost, left }
 * effectiveSpread = 2 × the distance of the average price from the mid; cost = what the order pays compared with
 * trading at the mid; left = the levels that remain.
 */
export function walkBook({ levels, size, mid, side = 'buy', limit = null }) {
  const s = side === 'buy' ? 1 : -1;
  let need = size;
  const fills = [], left = [];
  for (const l of levels) {
    const ok = limit === null || s * (l.price - limit) <= EPS, take = ok ? Math.min(need, l.size) : 0;
    if (take > 0) { fills.push({ price: l.price, size: take }); need -= take; }
    if (l.size - take > 0) left.push({ price: l.price, size: l.size - take });
  }
  const filled = size - need, average = filled > 0 ? sum(fills.map((f) => f.price * f.size)) / filled : NaN;
  return { fills, filled, unfilled: need, average, worst: fills.length ? fills.at(-1).price : NaN, effectiveSpread: 2 * s * (average - mid), cost: filled > 0 ? s * (average - mid) * filled : 0, left };
}
/** Effective spread = price impact + realised spread, per share. midLater is the mid some minutes after the trade. */
export function spreadParts({ side = 'buy', price, mid, midLater }) {
  const s = side === 'buy' ? 1 : -1;
  return { effective: 2 * s * (price - mid), impact: 2 * s * (midLater - mid), realised: 2 * s * (price - midLater) };
}
/** Payment obligations: owed[i][j] is what i owes j. gross; `bilateral`, after each pair nets; `net[i]`, what i is due
 *  (+) or owes (−) against a central counterparty; `multilateral`, the total paid to the central counterparty. */
export function netting(owed) {
  const n = owed.length;
  let gross = 0, bilateral = 0;
  const net = Array(n).fill(0);
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    if (i === j) continue;
    gross += owed[i][j]; net[i] -= owed[i][j]; net[j] += owed[i][j];
    if (j > i) bilateral += Math.abs(owed[i][j] - owed[j][i]);
  }
  const multilateral = sum(net.filter((x) => x > 0));
  return { gross, bilateral, net, multilateral, cut: gross > 0 ? 1 - multilateral / gross : 0 };
}
/** A loss met by layers in order: [{ name, amount }]. → { rows [{ name, amount, used }], uncovered } */
export function waterfall({ loss, layers }) {
  let left = loss;
  const rows = layers.map((l) => { const used = Math.min(left, l.amount); left -= used; return { ...l, used }; });
  return { rows, uncovered: left > EPS ? left : 0 };
}

// ================================================================ market efficiency
/**
 * An event study on one share.
 *   market, stock, days  equal-length arrays; days counts trading days from the event (0)
 *   estimation [a, b]    the days used for the benchmark; windows [[from, to], …] must not touch them
 *   model                'adjusted': abnormal = stock − market, daily sd with n − 1;
 *                        'market': abnormal = stock − (alpha + beta × market), residual sd with n − 2
 * → { alpha, beta, sd, n, ar, windows [{ from, to, days, car, t }] }, t = CAR ÷ (sd × √days). `sd` is the ordinary daily
 * scatter: the error in alpha and beta is ignored, as the lesson says.
 */
export function eventStudy({ market, stock, days, estimation, windows, model = 'adjusted' }) {
  if (market.length !== stock.length || market.length !== days.length) return { error: 'market, stock and days must be the same length.' };
  if (windows.some(([a, b]) => a > b || (a <= estimation[1] && b >= estimation[0]))) return { error: 'An event window is empty or overlaps the estimation days.' };
  const inside = days.map((d, i) => (d >= estimation[0] && d <= estimation[1] ? i : -1)).filter((i) => i >= 0);
  if (inside.length < 3) return { error: 'The estimation window needs at least three days.' };
  let alpha = 0, beta = 1, spread;
  if (model === 'market') {
    const fit = ols([inside.map((i) => market[i])], inside.map((i) => stock[i]));
    if (fit.error) return { error: fit.error };
    [alpha, beta] = fit.beta; spread = fit.sigma;
  } else spread = sd(inside.map((i) => stock[i] - market[i]));
  const ar = stock.map((r, i) => r - alpha - beta * market[i]);
  const rows = windows.map(([from, to]) => {
    const inWindow = ar.filter((_, i) => days[i] >= from && days[i] <= to), car = sum(inWindow);
    return { from, to, days: inWindow.length, car, t: car / (spread * Math.sqrt(inWindow.length)) };
  });
  return { model, alpha, beta, sd: spread, n: inside.length, ar, windows: rows };
}
/** News worth `value` to shareholders that the market already thought `probability` likely: per share, the full value, the
 *  part already in the price, the move if it happens and the move if it doesn't. */
export function newsMove({ value, shares, probability }) {
  const full = value / shares;
  return { full, priced: probability * full, move: (1 - probability) * full, ifNot: -probability * full };
}
/** n independent tries, each succeeding in every one of `years` with chance p a year. */
export function luck({ n, p, years = 1 }) {
  const each = p ** years;
  return { each, expected: n * each, atLeastOne: 1 - (1 - each) ** n };
}

// ================================================================ behaviour
/** Tversky and Kahneman's 1992 median estimates: one small sample, not constants of nature. */
export const PT_1992 = { alpha: 0.88, beta: 0.88, lambda: 2.25, gammaGain: 0.61, gammaLoss: 0.69 };
export const ptValue = (x, { alpha, beta, lambda } = PT_1992) => (x >= 0 ? x ** alpha : -lambda * (-x) ** beta);
/** The decision weight of probability p. */
export const ptWeight = (p, gamma) => (p <= 0 ? 0 : p >= 1 ? 1 : p ** gamma / (p ** gamma + (1 - p) ** gamma) ** (1 / gamma));
/** The prospect-theory value of outcomes [{ x, p }] measured from the reference point, with cumulative weights: gains are
 *  weighted from the best down, losses from the worst up. Any missing probability is an outcome of 0. */
export function ptProspect(outcomes, params = PT_1992) {
  if (outcomes.some((o) => o.p < 0) || sum(outcomes.map((o) => o.p)) > 1 + EPS) return NaN;
  const side = (list, gamma) => { let cum = 0, v = 0; for (const o of list) { const w = ptWeight(Math.min(1, cum + o.p), gamma) - ptWeight(cum, gamma); cum = Math.min(1, cum + o.p); v += w * ptValue(o.x, params); } return v; };
  const gains = outcomes.filter((o) => o.x > 0).sort((a, b) => b.x - a.x), losses = outcomes.filter((o) => o.x < 0).sort((a, b) => a.x - b.x);
  return side(gains, params.gammaGain) + side(losses, params.gammaLoss);
}
/** The sure amount with the prospect-theory value v. */
export const certaintyEquivalent = (v, { alpha, beta, lambda } = PT_1992) => (v >= 0 ? v ** (1 / alpha) : -((-v / lambda) ** (1 / beta)));
/** Proportions of gains and of losses realised, pooled over rows { realisedGains, paperGains, realisedLosses, paperLosses }. */
export function disposition(rows) {
  const t = (k) => sum(rows.map((r) => r[k])), rg = t('realisedGains'), g = rg + t('paperGains'), rl = t('realisedLosses'), l = rl + t('paperLosses');
  return { realisedGains: rg, gains: g, realisedLosses: rl, losses: l, pgr: rg / g, plr: rl / l, ratio: (rg / g) / (rl / l) };
}
/** A short position: cash held = sale proceeds + margin (a share of them). callPrice is where equity falls to `maintenance`
 *  × the value of the shares owed. */
export function shortSqueeze({ shares, price, margin, maintenance }) {
  const cash = shares * price * (1 + margin);
  return { cash, callPrice: cash / (shares * (1 + maintenance)), equityAt: (p) => cash - shares * p, ratioAt: (p) => (cash - shares * p) / (shares * p) };
}

// ================================================================ crises
/**
 * Deleveraging: prices fall by `shock`; the investor sells enough at the new price to return to `leverage` (assets ÷ equity);
 * each unit of money sold cuts the price by `impact` (a fraction); and so on.
 * → { rounds [{ round, price (index, 1 at the start), assets, equity, leverage, sold }], totalFall, equity, sold, bust }
 */
export function deleverage({ equity, leverage, shock, impact, tol = 1e-9, maxRounds = 500 }) {
  let q = equity * leverage, debt = q - equity, price = 1 - shock, sold = 0, bust = false;
  const rounds = [];
  for (let round = 1; round <= maxRounds; round++) {
    const assets = q * price, e = assets - debt;
    if (e <= 0 || price <= 0) { rounds.push({ round, price: pos(price), assets: pos(assets), equity: price > 0 ? e : -debt, leverage: Infinity, sold: 0 }); bust = true; break; }
    const sell = pos(assets - leverage * e);
    rounds.push({ round, price, assets, equity: e, leverage: assets / e, sold: sell });
    if (sell < tol) break;
    q -= sell / price; debt -= sell; sold += sell; price *= 1 - impact * sell;
  }
  return { rounds, totalFall: 1 - rounds.at(-1).price, equity: rounds.at(-1).equity, sold, bust };
}
/** How fast a bubble that may burst to nothing with chance `crash` a year must grow while it lasts to earn `required`. */
export const bubbleGrowth = ({ required, crash }) => (crash < 1 ? (1 + required) / (1 - crash) - 1 : NaN);
/** Contagion: capital { bank: amount }, claims [{ lender, borrower, amount }]; a failed bank's lenders lose `lgd` of their
 *  claims, and a bank fails when its losses reach its capital. rounds[0] is the first failure. */
export function cascade({ capital, claims, lgd, first }) {
  const failed = new Set([first]), rounds = [[first]];
  const lost = (bank) => lgd * sum(claims.filter((c) => c.lender === bank && failed.has(c.borrower)).map((c) => c.amount));
  for (;;) {
    const next = Object.keys(capital).filter((b) => !failed.has(b) && lost(b) >= capital[b] - EPS);
    if (!next.length) break;
    next.forEach((b) => failed.add(b)); rounds.push(next);
  }
  return { rounds, failed: [...failed], losses: Object.fromEntries(Object.keys(capital).map((b) => [b, lost(b)])) };
}

// ================================================================ currencies
/** A/C from A/B and B/C: 1.12 dollars per euro × 140 yen per dollar = 156.8 yen per euro. */
export const crossRate = (ab, bc) => ab * bc;
/** The two-way A/C quote implied by dealing through B: { bid, ask } for A/B and for B/C. */
export const impliedCross = ({ ab, bc }) => ({ bid: ab.bid * bc.bid, ask: ab.ask * bc.ask });
/** Follow money through conversions: legs [{ rate, op }], op '×' to sell the pair's first currency, '÷' to buy it. */
export function triangular({ start, legs }) {
  let x = start;
  const steps = legs.map((l) => ({ ...l, amount: (x = l.op === '÷' ? x / l.rate : x * l.rate) }));
  return { steps, end: x, profit: x - start };
}
/** Covered parity with simple interest: spot × (1 + rQuote·T) ÷ (1 + rBase·T). points are counted in `pip` (0.01 for yen). */
export function forwardFx({ spot, rQuote, rBase, T, pip = 0.0001 }) {
  const forward = spot * (1 + rQuote * T) / (1 + rBase * T);
  return { forward, points: (forward - spot) / pip, premium: (forward / spot - 1) / T };
}
/** The second currency's yearly rate obtained by borrowing the first, converting at spot and covering forward. */
export const impliedRate = ({ spot, forward, rBase, T }) => ((1 + rBase * T) * forward / spot - 1) / T;
/** That implied rate less the second currency's own rate: 0 when covered parity holds. (Dealers usually quote the gap on the
 *  other currency's rate, with the opposite sign.) */
export const basis = ({ spot, forward, rQuote, rBase, T }) => impliedRate({ spot, forward, rBase, T }) - rQuote;
/** The spot rate uncovered parity expects at T: the same arithmetic as the forward, read as a forecast. */
export const uipSpot = ({ spot, rQuote, rBase, T }) => spot * (1 + rQuote * T) / (1 + rBase * T);
/** A carry trade: borrow the second currency at rBorrow, hold the first at rLend (yen borrowed, dollars held: USD/JPY).
 *  Profit per unit of the first currency, after repaying the loan at the later spot rate. */
export const carryReturn = ({ spot, later, rBorrow, rLend, T = 1 }) => (1 + rLend * T) - (1 + rBorrow * T) * spot / later;
/** Absolute purchasing power parity: the rate that equalises two prices, and how far the first currency sits from it
 *  (negative = undervalued). homePrice is in the second currency, foreignPrice in the first. */
export function absolutePpp({ homePrice, foreignPrice, spot }) {
  const implied = homePrice / foreignPrice;
  return { implied, valuation: spot / implied - 1 };
}
/** Relative purchasing power parity after `years`; home is the second currency's economy, foreign the first's. */
export const relativePpp = ({ spot0, homeInflation, foreignInflation, years }) => spot0 * ((1 + homeInflation) / (1 + foreignInflation)) ** years;
/** The real exchange rate: foreign prices in home money ÷ home prices. */
export const realFx = ({ nominal, homePrice, foreignPrice }) => nominal * foreignPrice / homePrice;
/** The share of a gap that closes each year when half of it closes in h years. */
export const halfLife = (h) => 1 - 0.5 ** (1 / h);

// ================================================================ regulation
/** Risk shifting: a bank funds `assets` with equity and insured debt at `rate`, and chooses a safe payoff or a risky one
 *  [{ p, value }]. Owners keep what is left after the debt, never less than 0; the insurance fund meets any shortfall.
 *  threshold: the equity at which owners are indifferent (null if they never switch). */
export function riskShift({ equity, assets = 100, rate, safe, risky }) {
  const at = (e) => { const owed = (assets - e) * (1 + rate); return { owed, safe: pos(safe - owed), risky: sum(risky.map((s) => s.p * pos(s.value - owed))), fund: sum(risky.map((s) => s.p * pos(owed - s.value))) }; };
  const now = at(equity), better = (e) => { const x = at(e); return x.risky - x.safe; };
  let threshold = null;
  if (better(0) > EPS && better(assets) < -EPS) { let lo = 0, hi = assets; for (let k = 0; k < 200; k++) { const m = (lo + hi) / 2; if (better(m) > 0) lo = m; else hi = m; } threshold = (lo + hi) / 2; }
  return { owed: now.owed, ownersSafe: now.safe, ownersRisky: now.risky, fundLoss: now.fund, riskyMean: sum(risky.map((s) => s.p * s.value)), threshold };
}
/** Winding up a bank: secured lenders first, then insured and uninsured depositors equally. The fund pays insured depositors
 *  in full and takes their place in the queue. */
export function resolution({ recovery, secured = 0, insured, uninsured }) {
  const pool = pos(recovery - secured), deposits = insured + uninsured, dividend = Math.min(1, pool / deposits);
  return { pool, dividend, uninsuredGet: uninsured * dividend, uninsuredLoss: uninsured * (1 - dividend), fundPays: insured, fundLoss: insured * (1 - dividend), left: pos(pool - deposits) };
}
/** The rise in loan rates that pays for swapping `points` (0.01 = one point of loans) of debt for equity. offset: the share of
 *  the cost that disappears because safer banks pay less for funds. */
export const capitalCost = ({ points = 0.01, costEquity, costDebt, taxRate = 0, offset = 0 }) => points * (costEquity - costDebt * (1 - taxRate)) * (1 - offset);
