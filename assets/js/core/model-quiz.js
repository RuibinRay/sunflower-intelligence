// model-quiz.js — practice questions without a language model. Each question is a template filled either with the
// figures in the student's own valuation workbook (read by report-check.js › readModelFigures) or, when a figure is
// missing or there is no workbook, with practice numbers. Answers are a number or one of four choices and are
// marked by formula, so the same workbook always gives the same questions and the same marks.
// Pure functions: pass `seed` for a repeatable set.

/** Small seeded generator (mulberry32). */
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const pc = (x, d = 2) => `${(x * 100).toFixed(d)}%`;
const usd = (x, d = 2) => `$${x.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d })}`;
const mm = (x) => `$${Math.round(x).toLocaleString('en-US')}m`;
const fin = (...xs) => xs.every((x) => typeof x === 'number' && Number.isFinite(x));

export const TOPICS = { wacc: 'Cost of capital', dcf: 'DCF', asm: 'Assumptions and scenarios', stmts: 'Three statements', mult: 'Peer multiples', fcst: 'Forecasting methods' };

/**
 * Each maker gets `m` (model figures as plain numbers, possibly empty) and `r` (random 0..1) and returns a question.
 * `own` is true when the numbers came from the workbook. Numeric answers: `answer` in the unit shown, `tol` absolute.
 */
const MAKERS = [
  { topic: 'wacc', make(m, r) {
    const own = fin(m.rf, m.beta, m.erp);
    const rf = own ? m.rf : 0.035 + Math.round(r() * 20) / 1000, beta = own ? m.beta : 0.7 + Math.round(r() * 80) / 100, erp = own ? m.erp : 0.04 + Math.round(r() * 20) / 1000;
    return { own, refs: own ? ['rf', 'beta', 'erp'] : [], kind: 'num', unit: '%', prompt: `The risk-free rate is ${pc(rf)}, beta is ${beta.toFixed(2)} and the equity risk premium is ${pc(erp)}. What is the cost of equity by CAPM?`, answer: (rf + beta * erp) * 100, tol: 0.06,
      hint: 'Cost of equity = risk-free rate + beta × equity risk premium.', explain: `${pc(rf)} + ${beta.toFixed(2)} × ${pc(erp)} = ${pc(rf + beta * erp)}. Beta scales the premium investors want for holding shares rather than Treasuries.`, check: own ? 'ke' : null };
  } },
  { topic: 'wacc', make(m, r) {
    const own = fin(m.kd, m.t);
    const kd = own ? m.kd : 0.045 + Math.round(r() * 30) / 1000, t = own ? m.t : 0.21 + Math.round(r() * 6) / 100;
    return { own, refs: own ? ['kd', 't'] : [], kind: 'num', unit: '%', prompt: `The pre-tax cost of debt is ${pc(kd)} and the tax rate is ${pc(t, 1)}. What is the after-tax cost of debt?`, answer: kd * (1 - t) * 100, tol: 0.06,
      hint: 'Interest is deducted before tax, so each dollar of interest costs (1 − tax rate).', explain: `${pc(kd)} × (1 − ${pc(t, 1)}) = ${pc(kd * (1 - t))}.`, check: own ? 'kd_at' : null };
  } },
  { topic: 'wacc', make(m, r) {
    const own = fin(m.we, m.wd, m.ke, m.kd_at);
    const we = own ? m.we : 0.7 + Math.round(r() * 25) / 100, wd = own ? m.wd : +(1 - we).toFixed(4), ke = own ? m.ke : 0.07 + Math.round(r() * 40) / 1000, kd = own ? m.kd_at : 0.03 + Math.round(r() * 20) / 1000;
    return { own, refs: own ? ['we', 'wd', 'ke', 'kd_at'] : [], kind: 'num', unit: '%', prompt: `Equity is ${pc(we, 1)} of capital at a cost of ${pc(ke)}; debt is ${pc(wd, 1)} at an after-tax cost of ${pc(kd)}. What is the WACC?`, answer: (we * ke + wd * kd) * 100, tol: 0.06,
      hint: 'WACC = equity weight × cost of equity + debt weight × after-tax cost of debt.', explain: `${pc(we, 1)} × ${pc(ke)} + ${pc(wd, 1)} × ${pc(kd)} = ${pc(we * ke + wd * kd)}. The weights use market values, not book values.`, check: own ? 'wacc' : null };
  } },
  { topic: 'wacc', make(m) {
    const own = fin(m.beta);
    return { own, refs: own ? ['beta'] : [], kind: 'mc', prompt: `${own ? `Your model uses a beta of ${m.beta.toFixed(2)}.` : 'A model uses a beta of 0.90.'} If you raised beta by 0.20 and changed nothing else, what happens to the DCF value per share?`,
      choices: ['It falls, because the cost of equity and so the WACC rise', 'It rises, because a riskier share earns more', 'Nothing: beta only affects the multiples', 'It falls, because free cash flow falls'], correct: 0,
      hint: 'Follow beta through CAPM to the WACC, then to the discount factors.', explain: 'A higher beta raises the cost of equity, which raises the WACC. Every free cash flow and the terminal value are then discounted harder. The cash flows themselves do not change.' };
  } },
  { topic: 'dcf', make(m, r) {
    let own = fin(m.y1_ebit, m.y1_taxr, m.y1_da, m.y1_capex, m.y1_dnwc, m.y1_fcff);
    let ebit = m.y1_ebit, t = m.y1_taxr, da = m.y1_da, capex = Math.abs(m.y1_capex), dnwc = m.y1_dnwc;
    if (own && Math.abs(ebit * (1 - t) + da - capex - dnwc - m.y1_fcff) > Math.max(1, Math.abs(m.y1_fcff) * 0.002)) own = false;   // the sheet is laid out differently: use practice numbers
    if (!own) { ebit = 800 + Math.round(r() * 60) * 10; t = 0.21 + Math.round(r() * 5) / 100; da = 150 + Math.round(r() * 20) * 5; capex = 200 + Math.round(r() * 30) * 5; dnwc = 20 + Math.round(r() * 12) * 5; }
    const ans = ebit * (1 - t) + da - capex - dnwc;
    return { own, refs: own ? ['y1_ebit', 'y1_taxr', 'y1_da', 'y1_capex', 'y1_dnwc'] : [], kind: 'num', unit: '$m', prompt: `In the first forecast year EBIT is ${mm(ebit)}, the tax rate is ${pc(t, 1)}, depreciation and amortization is ${mm(da)}, capital expenditure is ${mm(capex)} and working capital increases by ${mm(dnwc)}. What is free cash flow to the firm?`, answer: ans, tol: Math.max(1, Math.abs(ans) * 0.005),
      hint: 'FCFF = EBIT × (1 − t) + D&A − capex − increase in working capital.', explain: `${mm(ebit)} × (1 − ${pc(t, 1)}) = ${mm(ebit * (1 - t))} of NOPAT; add ${mm(da)}, subtract ${mm(capex)} and ${mm(dnwc)}: ${mm(ans)}. Interest is left out because FCFF belongs to lenders and shareholders together.`, check: own ? 'y1_fcff' : null };
  } },
  { topic: 'dcf', make(m, r) {
    let own = fin(m.fcff5, m.wacc, m.g, m.tv) && m.wacc > m.g;
    let f = m.fcff5, w = m.wacc, g = m.g;
    if (own && Math.abs(f * (1 + g) / (w - g) - m.tv) > Math.abs(m.tv) * 0.002) own = false;
    if (!own) { f = 600 + Math.round(r() * 80) * 10; w = 0.07 + Math.round(r() * 30) / 1000; g = 0.02 + Math.round(r() * 15) / 1000; }
    const ans = f * (1 + g) / (w - g);
    return { own, refs: own ? ['fcff5', 'wacc', 'g'] : [], kind: 'num', unit: '$m', prompt: `Free cash flow in the last forecast year is ${mm(f)}, the WACC is ${pc(w)} and the terminal growth rate is ${pc(g)}. What is the terminal value at the end of the forecast (Gordon growth)?`, answer: ans, tol: Math.abs(ans) * 0.005,
      hint: 'Terminal value = FCF × (1 + g) ÷ (WACC − g).', explain: `${mm(f)} × ${(1 + g).toFixed(4)} ÷ (${pc(w)} − ${pc(g)}) = ${mm(ans)}. The denominator is only ${((w - g) * 100).toFixed(2)} points wide, which is why small changes in either rate move the value so much.`, check: own ? 'tv' : null };
  } },
  { topic: 'dcf', make(m, r) {
    const own = fin(m.wacc, m.g) && m.wacc > m.g + 0.006;
    const w = own ? m.wacc : 0.075 + Math.round(r() * 20) / 1000, g = own ? m.g : 0.02 + Math.round(r() * 10) / 1000;
    const ans = ((1 + g + 0.005) / (w - g - 0.005)) / ((1 + g) / (w - g)) - 1;
    return { own, refs: own ? ['wacc', 'g'] : [], kind: 'num', unit: '%', prompt: `With a WACC of ${pc(w)} and terminal growth of ${pc(g)}, by what percentage does the terminal value rise if terminal growth is raised by half a point to ${pc(g + 0.005)}?`, answer: ans * 100, tol: 0.6,
      hint: 'Work out (1 + g) ÷ (WACC − g) before and after, and compare.', explain: `Before: ${((1 + g) / (w - g)).toFixed(2)}× the final cash flow. After: ${((1 + g + 0.005) / (w - g - 0.005)).toFixed(2)}×. That is ${pc(ans, 1)} more from half a point of growth. This is why the terminal growth rate needs an argument, and why it should not exceed long-run nominal GDP growth.` };
  } },
  { topic: 'dcf', make(m) {
    const own = fin(m.tvshare);
    return { own, refs: own ? ['tvshare'] : [], kind: 'mc', prompt: `${own ? `In your model the terminal value is ${pc(m.tvshare, 0)} of enterprise value.` : 'In a model the terminal value is 78% of enterprise value.'} Which one change would lower that share?`,
      choices: ['A longer explicit forecast period, so more value falls in the years you forecast line by line', 'A higher terminal growth rate', 'A lower WACC', 'More diluted shares'], correct: 0,
      hint: 'The share is PV of terminal value ÷ enterprise value. Which change moves value out of the terminal value?', explain: 'A longer forecast period shifts cash flows out of the terminal value into the explicit years. Higher growth or a lower WACC both raise the terminal value faster than the near-term cash flows. Shares divide equity value at the end and do not touch the split. A share above about 80% means most of the value rests on two numbers, WACC and g.' };
  } },
  { topic: 'dcf', make(m, r) {
    let own = fin(m.ev, m.debt, m.cash, m.sh, m.eqv) && m.sh > 0;
    let ev = m.ev, debt = m.debt, cash = m.cash, nci = fin(m.nci) ? m.nci : 0, sh = m.sh;
    if (own && Math.abs(ev - debt + cash - nci - m.eqv) > Math.abs(m.eqv) * 0.002) own = false;
    if (!own) { ev = 20000 + Math.round(r() * 300) * 100; debt = 2000 + Math.round(r() * 40) * 100; cash = 500 + Math.round(r() * 30) * 100; nci = 0; sh = 200 + Math.round(r() * 60) * 5; }
    const ans = (ev - debt + cash - nci) / sh;
    return { own, refs: own ? ['ev', 'debt', 'cash', 'sh'] : [], kind: 'num', unit: '$', prompt: `Enterprise value is ${mm(ev)}, debt is ${mm(debt)}, cash and short-term investments are ${mm(cash)}${nci ? `, noncontrolling interests are ${mm(nci)}` : ''} and there are ${sh.toLocaleString('en-US', { maximumFractionDigits: 1 })} million diluted shares. What is the value per share?`, answer: ans, tol: Math.max(0.05, ans * 0.005),
      hint: 'Equity value = enterprise value − debt + cash − noncontrolling interests. Then divide by diluted shares.', explain: `${mm(ev)} − ${mm(debt)} + ${mm(cash)}${nci ? ` − ${mm(nci)}` : ''} = ${mm(ev - debt + cash - nci)} of equity; ÷ ${sh.toLocaleString('en-US', { maximumFractionDigits: 1 })}m shares = ${usd(ans)}. Enterprise value belongs to lenders and shareholders, so the lenders’ claim comes off first.` };
  } },
  { topic: 'dcf', make(m, r) {
    const own = fin(m.wacc);
    const w = own ? m.wacc : 0.07 + Math.round(r() * 30) / 1000;
    return { own, refs: own ? ['wacc'] : [], kind: 'num', unit: '', prompt: `At a WACC of ${pc(w)}, what is the discount factor for a cash flow three years away? Give four decimals.`, answer: 1 / (1 + w) ** 3, tol: 0.002,
      hint: 'Discount factor = 1 ÷ (1 + WACC)^t.', explain: `1 ÷ ${(1 + w).toFixed(4)}³ = ${(1 / (1 + w) ** 3).toFixed(4)}. A dollar three years out is worth about ${Math.round(100 / (1 + w) ** 3)} cents today.` };
  } },
  { topic: 'asm', make(m, r) {
    const own = fin(m.target, m.price) && m.price > 0;
    const target = own ? m.target : 80 + Math.round(r() * 120), price = own ? m.price : Math.round((own ? 1 : 0.75 + r() * 0.5) * target);
    return { own, refs: own ? ['target', 'price'] : [], kind: 'num', unit: '%', prompt: `The target price is ${usd(target)} and the shares trade at ${usd(price)}. What is the upside (use a minus sign for downside)?`, answer: (target / price - 1) * 100, tol: 0.15,
      hint: 'Upside = target price ÷ current price − 1.', explain: `${usd(target)} ÷ ${usd(price)} − 1 = ${pc(target / price - 1, 1)}. Expected total return adds the dividend yield to this.`, check: own ? 'upside' : null };
  } },
  { topic: 'asm', make(m, r) {
    const own = fin(m.tr, m.buy, m.sell);
    const tr = own ? m.tr : (Math.round(r() * 50) - 20) / 100, buy = own ? m.buy : 0.15, sell = own ? m.sell : -0.15;
    const ans = tr >= buy ? 0 : tr <= sell ? 2 : 1;
    return { own, refs: own ? ['tr', 'buy', 'sell'] : [], kind: 'mc', prompt: `The rule is BUY when the expected total return is at least ${pc(buy, 0)} and SELL when it is ${pc(sell, 0)} or lower. The expected total return is ${pc(tr, 1)}. What does the rule give?`, choices: ['BUY', 'HOLD', 'SELL', 'The rule cannot say'], correct: ans,
      hint: 'Compare the return with the two thresholds.', explain: `${pc(tr, 1)} is ${ans === 0 ? `at or above ${pc(buy, 0)}: BUY` : ans === 2 ? `at or below ${pc(sell, 0)}: SELL` : `between ${pc(sell, 0)} and ${pc(buy, 0)}: HOLD`}. The rating is an output of the rule, so a report whose rating differs from this needs to say why.` };
  } },
  { topic: 'asm', make(m, r) {
    const bear = 60 + Math.round(r() * 20), base = bear + 25 + Math.round(r() * 20), bull = base + 25 + Math.round(r() * 30);
    return { own: false, refs: [], kind: 'num', unit: '$', prompt: `A bear case worth ${usd(bear, 0)} has a 25% probability, a base case worth ${usd(base, 0)} has 50% and a bull case worth ${usd(bull, 0)} has 25%. What is the probability-weighted value per share?`, answer: 0.25 * bear + 0.5 * base + 0.25 * bull, tol: 0.06,
      hint: 'Multiply each value by its probability and add.', explain: `0.25 × ${bear} + 0.50 × ${base} + 0.25 × ${bull} = ${usd(0.25 * bear + 0.5 * base + 0.25 * bull)}. If this is far from the base case, the outcomes are lopsided and the report should say which way.` };
  } },
  { topic: 'stmts', make(m, r) {
    const ar0 = 300 + Math.round(r() * 20) * 10, inv0 = 500 + Math.round(r() * 30) * 10, ap0 = 400 + Math.round(r() * 20) * 10, ar1 = ar0 + Math.round(r() * 8) * 10, inv1 = inv0 + Math.round(r() * 10) * 10, ap1 = ap0 + Math.round(r() * 6) * 10;
    const ans = (ar1 + inv1 - ap1) - (ar0 + inv0 - ap0);
    return { own: false, refs: [], kind: 'num', unit: '$m', prompt: `Receivables go from ${mm(ar0)} to ${mm(ar1)}, inventories from ${mm(inv0)} to ${mm(inv1)} and payables from ${mm(ap0)} to ${mm(ap1)}. What is the increase in working capital (the amount subtracted in free cash flow)?`, answer: ans, tol: 0.5,
      hint: 'Working capital here = receivables + inventories − payables. Take this year minus last year.', explain: `This year ${mm(ar1 + inv1 - ap1)}, last year ${mm(ar0 + inv0 - ap0)}: an increase of ${mm(ans)}. Growing receivables and inventories tie up cash; growing payables give some back.` };
  } },
  { topic: 'stmts', make() {
    return { own: false, refs: [], kind: 'mc', prompt: 'In the template’s forecast, cash before financing would fall below the minimum cash balance in a year. What keeps the balance sheet in balance?',
      choices: ['The model draws on the revolver for the shortfall, and repays it when cash allows', 'Total assets are reduced until they equal liabilities and equity', 'Retained earnings are raised to cover it', 'The model leaves cash negative and flags the year'], correct: 0,
      hint: 'Look at the cash flow block on the Model sheet: the lines after “cash before the revolver”.', explain: 'The revolver is the plug. Cash is held at the minimum and short-term borrowing rises by the shortfall, so both sides of the balance sheet move together. Forcing assets or retained earnings would hide the funding gap rather than show it.' };
  } },
  { topic: 'stmts', make(m, r) {
    const ni = 500 + Math.round(r() * 50) * 10, div = Math.round(ni * (0.2 + Math.round(r() * 4) / 10) / 10) * 10, bb = Math.round(r() * 10) * 10, re0 = 3000 + Math.round(r() * 40) * 50;
    return { own: false, refs: [], kind: 'num', unit: '$m', prompt: `Equity starts the year at ${mm(re0)}. Net income is ${mm(ni)}, dividends are ${mm(div)} and share repurchases are ${mm(bb)}. With no share issues, what is equity at the end of the year?`, answer: re0 + ni - div - bb, tol: 0.5,
      hint: 'Equity rises by what the company earns and falls by what it returns to shareholders.', explain: `${mm(re0)} + ${mm(ni)} − ${mm(div)} − ${mm(bb)} = ${mm(re0 + ni - div - bb)}. This is the link from the income statement to the balance sheet.` };
  } },
  { topic: 'mult', make(m, r) {
    const eps = 4 + Math.round(r() * 80) / 10, pe = 14 + Math.round(r() * 14);
    return { own: false, refs: [], kind: 'num', unit: '$', prompt: `Next year’s EPS is forecast at ${usd(eps)} and the peer median forward P/E is ${pe}×. What price does the P/E method give?`, answer: eps * pe, tol: 0.06,
      hint: 'Price = EPS × P/E.', explain: `${usd(eps)} × ${pe} = ${usd(eps * pe)}. The method assumes your company deserves the peers’ multiple; if its growth or margins differ, say whether it should trade above or below them.` };
  } },
  { topic: 'mult', make(m, r) {
    const ebitda = 1500 + Math.round(r() * 100) * 10, x = 9 + Math.round(r() * 8), debt = 2000 + Math.round(r() * 30) * 100, cash = 400 + Math.round(r() * 20) * 50, sh = 150 + Math.round(r() * 50) * 2;
    const ans = (ebitda * x - debt + cash) / sh;
    return { own: false, refs: [], kind: 'num', unit: '$', prompt: `EBITDA is ${mm(ebitda)} and the peer median EV/EBITDA is ${x}×. Debt is ${mm(debt)}, cash is ${mm(cash)} and there are ${sh} million shares. What value per share does the EV/EBITDA method give?`, answer: ans, tol: Math.max(0.06, ans * 0.005),
      hint: 'The multiple gives enterprise value. Take off debt, add cash, divide by shares.', explain: `${mm(ebitda)} × ${x} = ${mm(ebitda * x)} of enterprise value; − ${mm(debt)} + ${mm(cash)} = ${mm(ebitda * x - debt + cash)} of equity; ÷ ${sh}m = ${usd(ans)}. P/E goes straight to a share price; EV multiples need the bridge.` };
  } },
  { topic: 'mult', make() {
    return { own: false, refs: [], kind: 'mc', prompt: 'Why does the template use the peer median rather than the mean for each multiple?',
      choices: ['One peer with a very high or negative multiple would pull the mean but hardly move the median', 'The median is always lower, so it is more conservative', 'The mean cannot be calculated for ratios', 'Analysts are required to use medians'], correct: 0,
      hint: 'Think about a peer whose earnings are close to zero.', explain: 'A peer earning almost nothing has a P/E in the hundreds. The mean follows that one number; the median does not. Neither is automatically conservative.' };
  } },
  { topic: 'fcst', make(m, r) {
    const a = [0, 0, 0].map(() => 100 + Math.round(r() * 40)), f = a.map((x) => x + Math.round((r() - 0.5) * 24));
    const ans = a.reduce((s, x, i) => s + Math.abs(x - f[i]) / x, 0) / 3 * 100;
    return { own: false, refs: [], kind: 'num', unit: '%', prompt: `Actual sales were ${a.join(', ')} and the forecasts were ${f.join(', ')}. What is the mean absolute percentage error (MAPE)?`, answer: ans, tol: 0.15,
      hint: 'For each period take |actual − forecast| ÷ actual, then average.', explain: `${a.map((x, i) => `${Math.abs(x - f[i])}/${x}`).join(', ')} average to ${ans.toFixed(1)}%. MAPE treats a miss of 10 on 100 the same as 20 on 200, which is what makes methods comparable across products.` };
  } },
  { topic: 'fcst', make(m, r) {
    const fprev = 200 + Math.round(r() * 40), act = fprev + Math.round((r() - 0.4) * 40), al = [0.2, 0.3, 0.4, 0.5][Math.floor(r() * 4)];
    return { own: false, refs: [], kind: 'num', unit: '', prompt: `With simple exponential smoothing and α = ${al}, last period’s forecast was ${fprev} and the actual was ${act}. What is the forecast for the next period?`, answer: fprev + al * (act - fprev), tol: 0.06,
      hint: 'New forecast = old forecast + α × (actual − old forecast).', explain: `${fprev} + ${al} × (${act} − ${fprev}) = ${(fprev + al * (act - fprev)).toFixed(1)}. A higher α follows the latest actual more closely and smooths less.` };
  } },
  { topic: 'fcst', make() {
    return { own: false, refs: [], kind: 'mc', prompt: 'Quarterly sales rise every year and the fourth quarter is always the highest. Which method fits that pattern?',
      choices: ['Holt-Winters, which tracks a level, a trend and a seasonal index', 'A simple moving average of the last four quarters', 'Simple exponential smoothing', 'A naive forecast: next quarter equals this quarter'], correct: 0,
      hint: 'Name the two patterns in the data and pick the method that models both.', explain: 'The data has a trend and a season. A moving average and simple smoothing lag a trend and flatten the season; the naive forecast repeats the wrong quarter. Compare methods on error over periods they were not fitted to.' };
  } },
  { topic: 'fcst', make(m, r) {
    const trend = 400 + Math.round(r() * 60) * 5, idx = [0.85, 0.92, 1.08, 1.25][Math.floor(r() * 4)];
    return { own: false, refs: [], kind: 'num', unit: '', prompt: `The trend line gives ${trend} for next quarter, and that quarter’s seasonal index is ${idx}. What is the seasonal forecast?`, answer: trend * idx, tol: 0.6,
      hint: 'Forecast = trend value × seasonal index.', explain: `${trend} × ${idx} = ${(trend * idx).toFixed(1)}. An index above 1 marks a quarter that runs above the trend.` };
  } },
];

/** Things in this particular model worth looking at before any question, each with the cell it comes from. */
export function observations(model) {
  const f = model?.figs || {}, out = [];
  const v = (k) => (typeof f[k]?.v === 'number' ? f[k].v : null);
  for (const k of ['chk_ebit', 'chk_ni', 'chk_bs', 'chk_ca']) if (typeof f[k]?.v === 'string' && !/^ok$/i.test(f[k].v.trim())) out.push({ ref: f[k].ref, text: `${f[k].label} reads “${f[k].v}”, not OK. Fix the inputs before trusting anything downstream.` });
  if (v('tvshare') != null && v('tvshare') > 0.8) out.push({ ref: f.tvshare.ref, text: `Terminal value is ${pc(v('tvshare'), 0)} of enterprise value. Most of the valuation rests on WACC and terminal growth.` });
  if (v('wacc') != null && v('g') != null && v('wacc') - v('g') < 0.03) out.push({ ref: `${f.wacc.ref}, ${f.g.ref}`, text: `WACC (${pc(v('wacc'))}) is only ${((v('wacc') - v('g')) * 100).toFixed(2)} points above terminal growth (${pc(v('g'))}). The terminal value is very sensitive in that range.` });
  if (v('g') != null && v('g') > 0.04) out.push({ ref: f.g.ref, text: `Terminal growth of ${pc(v('g'))} is above long-run nominal GDP growth for most economies. A company cannot outgrow the economy for ever.` });
  if (v('beta') != null && (v('beta') < 0.5 || v('beta') > 1.8)) out.push({ ref: f.beta.ref, text: `Beta is ${v('beta').toFixed(2)}, far from 1. Check the regression on the Beta sheet and what the published beta says.` });
  if (v('upside') != null && Math.abs(v('upside')) > 0.5) out.push({ ref: f.upside.ref, text: `Upside to target is ${pc(v('upside'), 0)}. A gap that wide means the market disagrees strongly with an assumption: find which one.` });
  return out;
}

/**
 * @param {object} [model] readModelFigures() result, or nothing for practice numbers
 * @param {{topic?: string, count?: number, seed?: number}} [o]
 */
export function buildQuiz(model, { topic = '', count = 8, seed = 1 } = {}) {
  const m = Object.fromEntries(Object.entries(model?.figs || {}).map(([k, f]) => [k, f.v]));
  const r = rng(seed);
  let pool = MAKERS.filter((x) => !topic || x.topic === topic).map((x) => ({ topic: x.topic, ...x.make(m, r) }));
  // questions on the student's own numbers first, then a shuffled mix
  const own = pool.filter((q) => q.own), rest = pool.filter((q) => !q.own);
  for (let i = rest.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [rest[i], rest[j]] = [rest[j], rest[i]]; }
  pool = [...own, ...rest].slice(0, count);
  return pool.map((q, i) => {
    const refs = (q.refs || []).map((k) => model.figs[k]?.ref).filter(Boolean);
    let choices = q.choices, correct = q.correct;
    if (q.kind === 'mc' && !/^(BUY|HOLD|SELL)/.test(q.choices[0])) {   // shuffle, keeping track of the right one
      const order = q.choices.map((_, k) => k); for (let a = order.length - 1; a > 0; a--) { const b = Math.floor(r() * (a + 1)); [order[a], order[b]] = [order[b], order[a]]; }
      choices = order.map((k) => q.choices[k]); correct = order.indexOf(q.correct);
    }
    const inModel = q.check && model?.figs?.[q.check] ? `Your model has this at ${model.figs[q.check].ref}.` : '';
    return { id: i + 1, topic: q.topic, topicName: TOPICS[q.topic], own: !!q.own, kind: q.kind, prompt: q.prompt, unit: q.unit || '', answer: q.answer, tol: q.tol, choices, correct, hint: q.hint, explain: q.explain, refs, inModel };
  });
}

/** Marks one answer. Numbers may be typed with $ , % or "m"; a percentage may be typed as 8.4 or 0.084. */
export function mark(q, input) {
  if (q.kind === 'mc') { const i = +input; return { ok: i === q.correct, given: q.choices[i] ?? '', right: q.choices[q.correct] }; }
  const s = String(input ?? '').trim().replace(/[$,\s]|%|m$|x$/gi, '').replace(/^\((.*)\)$/, '-$1').replace('−', '-');
  const v = s === '' ? NaN : Number(s);
  const right = q.unit === '%' ? `${q.answer.toFixed(2)}%` : q.unit === '$' ? usd(q.answer) : q.unit === '$m' ? mm(q.answer) : String(+q.answer.toFixed(4));
  if (!Number.isFinite(v)) return { ok: false, invalid: true, right };
  const ok = Math.abs(v - q.answer) <= q.tol || (q.unit === '%' && Math.abs(v * 100 - q.answer) <= q.tol);
  return { ok, given: v, right };
}
