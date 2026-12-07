// facts-inputs.js — fills the valuation template's 31 input lines from SEC EDGAR's XBRL "company facts" document,
// with fixed rules and no language model. Every 10-K figure is tagged by the company when it files; this picks the
// tag for each line, takes the annual value for each fiscal year, converts to millions, and says which tag and which
// filing each number came from. Two lines the template defines as "everything else" (other operating expenses, and
// interest income and other, net) are worked out as the remainder and are marked as such.
// Pure function: the same JSON always gives the same result. US GAAP filers only.
import { CIKS, filingIndexUrl } from './valuation-edgar.js?v=41';

const FORMS = /^(10-K|10-K\/A|20-F|20-F\/A|40-F|40-F\/A)$/;
const DAY = 86400000;
const days = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / DAY);
const r3 = (x) => Math.round(x * 1000) / 1000;

/** Annual values of one tag, keyed by period end. The figure from the latest filing wins, so a restated year
 *  replaces the original. Duration facts must span about a year (a 53-week year is 371 days). */
function series(fact, instant) {
  const units = fact?.units || {};
  const unit = ['USD', 'USD/shares', 'shares'].find((u) => units[u]) || Object.keys(units)[0];
  const out = new Map();
  if (!unit) return out;
  for (const r of units[unit]) {
    if (!FORMS.test(r.form || '') || !r.end) continue;
    if (!instant) { if (!r.start) continue; const d = days(r.start, r.end); if (d < 350 || d > 380) continue; }
    const cur = out.get(r.end);
    if (!cur || (r.filed || '') > (cur.filed || '')) out.set(r.end, { val: r.val, filed: r.filed || '', accn: r.accn || '', form: r.form, unit });
  }
  return out;
}

/** Fiscal year label for a period end: the calendar year it ends in, except that a 52/53-week year that runs a few
 *  days into January belongs to the year before. */
const fyOf = (end) => { const y = +end.slice(0, 4), m = +end.slice(5, 7), d = +end.slice(8, 10); return m === 1 && d <= 7 ? y - 1 : y; };

// Tags tried for each line, in order. Duration lines (flows) and instant lines (balances) are read differently.
const T = {
  rev: ['Revenues', 'RevenueFromContractWithCustomerExcludingAssessedTax', 'SalesRevenueNet', 'RevenueFromContractWithCustomerIncludingAssessedTax', 'RevenuesNetOfInterestExpense'],
  cogs: ['CostOfRevenue', 'CostOfGoodsAndServicesSold', 'CostOfGoodsSold', 'CostOfServices'],
  sga: ['SellingGeneralAndAdministrativeExpense'],
  selling: ['SellingAndMarketingExpense', 'MarketingExpense', 'SellingExpense'],
  ga: ['GeneralAndAdministrativeExpense'],
  rnd: ['ResearchAndDevelopmentExpense', 'ResearchAndDevelopmentExpenseExcludingAcquiredInProcessCost'],
  ebit: ['OperatingIncomeLoss'],
  intexp: ['InterestExpense', 'InterestExpenseNonoperating', 'InterestExpenseDebt', 'InterestAndDebtExpense'],
  tax: ['IncomeTaxExpenseBenefit'],
  nci: ['NetIncomeLossAttributableToNoncontrollingInterest'],
  ni: ['NetIncomeLoss'],
  profit: ['ProfitLoss'],
  shares: ['WeightedAverageNumberOfDilutedSharesOutstanding', 'WeightedAverageNumberOfShareOutstandingBasicAndDiluted'],
  eps: ['EarningsPerShareDiluted', 'EarningsPerShareBasicAndDiluted'],
  cash: ['CashAndCashEquivalentsAtCarryingValue', 'Cash', 'CashCashEquivalentsRestrictedCashAndRestrictedCashEquivalents'],
  sti: ['ShortTermInvestments', 'MarketableSecuritiesCurrent', 'AvailableForSaleSecuritiesDebtSecuritiesCurrent'],
  ar: ['AccountsReceivableNetCurrent', 'ReceivablesNetCurrent', 'AccountsNotesAndLoansReceivableNetCurrent'],
  inv: ['InventoryNet'],
  tca: ['AssetsCurrent'],
  ppe: ['PropertyPlantAndEquipmentNet', 'PropertyPlantAndEquipmentAndFinanceLeaseRightOfUseAssetAfterAccumulatedDepreciationAndAmortization'],
  ta: ['Assets'],
  ap: ['AccountsPayableCurrent', 'AccountsPayableTradeCurrent', 'AccountsPayableAndAccruedLiabilitiesCurrent'],
  debtCur: ['DebtCurrent'],
  ltdCur: ['LongTermDebtCurrent', 'LongTermDebtAndCapitalLeaseObligationsCurrent'],
  stb: ['ShortTermBorrowings', 'CommercialPaper'],
  tcl: ['LiabilitiesCurrent'],
  ltd: ['LongTermDebtNoncurrent', 'LongTermDebtAndCapitalLeaseObligations'],
  ltdAll: ['LongTermDebt'],
  tl: ['Liabilities'],
  eq: ['StockholdersEquityIncludingPortionAttributableToNoncontrollingInterest', 'StockholdersEquity'],
  cfo: ['NetCashProvidedByUsedInOperatingActivities', 'NetCashProvidedByUsedInOperatingActivitiesContinuingOperations'],
  da: ['DepreciationDepletionAndAmortization', 'DepreciationAndAmortization', 'DepreciationAmortizationAndAccretionNet'],
  dep: ['Depreciation'],
  amort: ['AmortizationOfIntangibleAssets'],
  capex: ['PaymentsToAcquirePropertyPlantAndEquipment', 'PaymentsToAcquireProductiveAssets'],
  div: ['PaymentsOfDividends', 'PaymentsOfDividendsCommonStock', 'PaymentsOfOrdinaryDividends'],
  bb: ['PaymentsForRepurchaseOfCommonStock'],
};
const INSTANT = new Set(['cash', 'sti', 'ar', 'inv', 'tca', 'ppe', 'ta', 'ap', 'debtCur', 'ltdCur', 'stb', 'tcl', 'ltd', 'ltdAll', 'tl', 'eq']);
const ORDER = ['rev', 'cogs', 'sga', 'rnd', 'oox', 'ebit_r', 'intexp', 'intinc', 'tax', 'nci', 'ni_r', 'shares', 'eps_r', 'cash', 'sti', 'ar', 'inv', 'tca', 'ppe', 'ta', 'ap', 'std', 'tcl', 'ltd', 'tl', 'eq', 'cfo', 'da', 'capex', 'div', 'bb'];
const ZERO = 'No tag for this line in any year: taken as zero. Confirm in the filing that the company has none.';

/**
 * @param {object} facts  the companyfacts JSON from data.sec.gov
 * @returns {{error: string} | {mode: 'xbrl', company, years, lines, warnings, source}}  the same shape the page's
 *   result table, checks and template download already use.
 */
export function factsToInputs(facts, { maxYears = 5 } = {}) {
  if (!facts || typeof facts !== 'object' || !facts.facts) return { error: 'This is not a company facts file. It should be the JSON document from data.sec.gov/api/xbrl/companyfacts/.' };
  const gaap = facts.facts['us-gaap'];
  if (!gaap || !Object.keys(gaap).length) {
    return { error: facts.facts['ifrs-full'] ? `${facts.entityName || 'This company'} reports under IFRS, and this autofill only knows US GAAP tags. Fill the Inputs sheet by hand from the annual report, or use the Claude mode.` : 'This file has no US GAAP figures in it.' };
  }
  const cache = new Map();
  const ser = (tag, instant) => { const k = `${tag}|${instant}`; if (!cache.has(k)) cache.set(k, series(gaap[tag], instant)); return cache.get(k); };

  // fiscal years: the period ends of annual net income (or revenue), newest five
  const endSet = new Set();
  for (const tag of [...T.ni, ...T.profit, ...T.rev]) for (const e of ser(tag, false).keys()) endSet.add(e);
  let ends = [...endSet].sort();
  ends = ends.filter((e, i) => i === ends.length - 1 || days(e, ends[i + 1]) > 200);   // a restated end a few days off: keep the later
  ends = ends.slice(-maxYears);
  if (!ends.length) return { error: 'No annual figures from a 10-K were found in this file.' };

  /** First tag in the list with a value for this fiscal year end (within four days, for balance dates). */
  const get = (name, end, { largest = false } = {}) => {
    const instant = INSTANT.has(name);
    let best = null;
    for (const tag of T[name]) {
      const s = ser(tag, instant);
      let hit = s.get(end);
      if (!hit) { const near = [...s.keys()].find((e) => Math.abs(days(e, end)) <= 4); if (near) hit = s.get(near); }
      if (!hit) continue;
      const got = { v: hit.val, tag, filed: hit.filed, accn: hit.accn, form: hit.form, unit: hit.unit };
      if (!largest) return got;
      if (!best || got.v > best.v) best = got;
    }
    return best;
  };

  const M = 1e6;
  const rows = Object.fromEntries(ORDER.map((k) => [k, { key: k, values: [], tags: new Set(), filings: new Set(), notes: new Set(), derived: false }]));
  const put = (key, val, parts = [], note = '') => {
    const row = rows[key];
    row.values.push(val == null || !Number.isFinite(val) ? null : r3(val));
    for (const p of parts) if (p) { row.tags.add(p.tag); if (p.filed) row.filings.add(`${p.form} filed ${p.filed}`); }
    if (note) row.notes.add(note);
  };
  const money = (p) => (p ? p.v / M : null);
  const optional = (key, p) => put(key, p ? p.v / M : 0, [p], p ? '' : ZERO);
  let currency = 'USD', anyOpInc = false, anyCurrent = false;
  const yearSrc = [];

  for (const end of ends) {
    const g = (name, o) => get(name, end, o);
    const rev = g('rev', { largest: true }), cogs = g('cogs'), ebit = g('ebit'), tax = g('tax'), ta = g('ta');
    if (rev?.unit && rev.unit !== 'USD') currency = rev.unit;
    yearSrc.push(g('ni') || g('profit') || rev || ta);
    put('rev', money(rev), [rev], rev && T.rev.filter((t) => ser(t, false).has(end)).length > 1 ? 'More than one revenue tag is reported for the year; the largest (total revenue) is used.' : '');
    put('cogs', money(cogs), [cogs]);
    // SG&A: the combined tag, or selling/marketing plus general and administrative
    let sga = g('sga'), sgaParts = [sga], sgaVal = money(sga), sgaNote = '';
    if (!sga) { const s1 = g('selling'), s2 = g('ga'); if (s1 || s2) { sgaParts = [s1, s2]; sgaVal = (money(s1) || 0) + (money(s2) || 0); sgaNote = 'Sum of the selling/marketing and general and administrative tags.'; } }
    put('sga', sgaVal, sgaParts, sgaNote);
    const rnd = g('rnd'); optional('rnd', rnd);
    if (ebit) anyOpInc = true;
    // other operating expenses: whatever else sits between revenue and operating income
    const haveOp = rev && cogs && sgaVal != null && ebit;
    let oox = haveOp ? r3(money(rev) - money(cogs) - sgaVal - (rnd ? money(rnd) : 0) - money(ebit)) : null;
    if (oox != null && Math.abs(oox) < 0.5) oox = 0;
    rows.oox.derived = true;
    put('oox', oox, [], haveOp ? 'Worked out as the remainder: revenue − cost of revenue − SG&A − R&D − reported operating income. It is every other operating line added together.' : 'Could not be worked out: a line above is missing.');
    put('ebit_r', money(ebit), [ebit]);
    const intexp = g('intexp'); put('intexp', intexp ? Math.abs(money(intexp)) : 0, [intexp], intexp ? '' : 'No interest expense tag: taken as zero, so any interest is inside the next line.');
    // net income to the company; noncontrolling share
    const nci = g('nci'); let ni = g('ni'); const profit = g('profit');
    const nciVal = nci ? money(nci) : profit && ni ? r3(money(profit) - money(ni)) : 0;
    let niVal = ni ? money(ni) : profit ? r3(money(profit) - nciVal) : null;
    if (!ni && profit) ni = profit;
    // interest income and other, net: what takes operating income to pre-tax income, apart from interest expense
    const haveNi = ebit && tax && niVal != null;
    rows.intinc.derived = true;
    put('intinc', haveNi ? r3(niVal + nciVal + money(tax) - money(ebit) + (intexp ? Math.abs(money(intexp)) : 0)) : null, [], haveNi ? 'Worked out as the remainder: net income + noncontrolling share + income tax − operating income + interest expense. It is interest income and every other non-operating item, net.' : 'Could not be worked out: a line above is missing.');
    put('tax', money(tax), [tax]);
    put('nci', nciVal, [nci], nci ? '' : profit && g('ni') ? 'Net income including noncontrolling interests − net income to the company.' : ZERO);
    put('ni_r', niVal, [ni]);
    const sh = g('shares'); put('shares', sh ? sh.v / M : null, [sh]);
    const eps = g('eps'); put('eps_r', eps ? eps.v : null, [eps]);

    const cash = g('cash'); put('cash', money(cash), [cash], cash && /Restricted/.test(cash.tag) ? 'Only a cash total that includes restricted cash is tagged.' : '');
    optional('sti', g('sti'));
    put('ar', money(g('ar')), [g('ar')]);
    optional('inv', g('inv'));
    const tca = g('tca'); if (tca) anyCurrent = true; put('tca', money(tca), [tca]);
    put('ppe', money(g('ppe')), [g('ppe')]);
    put('ta', money(ta), [ta]);
    put('ap', money(g('ap')), [g('ap')]);
    const dc = g('debtCur'), lc = g('ltdCur'), sb = g('stb');
    if (dc) put('std', money(dc), [dc]);
    else if (lc || sb) put('std', (money(lc) || 0) + (money(sb) || 0), [lc, sb], lc && sb ? 'Current portion of long-term debt + short-term borrowings.' : '');
    else put('std', 0, [], ZERO);
    put('tcl', money(g('tcl')), [g('tcl')]);
    const ltd = g('ltd'), ltdAll = g('ltdAll');
    if (ltd) put('ltd', money(ltd), [ltd]);
    else if (ltdAll) put('ltd', r3(money(ltdAll) - (lc ? money(lc) : 0)), [ltdAll, lc], lc ? 'Total long-term debt − its current portion.' : 'Only total long-term debt is tagged; check whether it includes a current portion.');
    else put('ltd', 0, [], ZERO);
    const eq = g('eq'), tl = g('tl');
    if (tl && ta && eq && Math.abs(money(ta) - money(tl) - money(eq)) < 1) put('tl', money(tl), [tl]);
    else if (ta && eq) put('tl', r3(money(ta) - money(eq)), [ta, eq], tl ? 'Total assets − total equity. The tagged total liabilities leaves out an item printed between liabilities and equity (such as redeemable interests), which the template counts as a liability.' : 'Total assets − total equity: the company does not tag total liabilities.');
    else put('tl', money(tl), [tl]);
    put('eq', money(eq), [eq]);

    put('cfo', money(g('cfo')), [g('cfo')]);
    const da = g('da'), dep = g('dep'), am = g('amort');
    if (da) put('da', money(da), [da]);
    else if (dep) put('da', (money(dep) || 0) + (money(am) || 0), [dep, am], am ? 'Depreciation + amortization of intangibles.' : 'Only depreciation is tagged; amortization may be missing.');
    else put('da', null, []);
    const capex = g('capex'); put('capex', capex ? Math.abs(money(capex)) : null, [capex]);
    const dv = g('div'); put('div', dv ? Math.abs(money(dv)) : 0, [dv], dv ? '' : ZERO);
    const bb = g('bb'); put('bb', bb ? Math.abs(money(bb)) : 0, [bb], bb ? '' : ZERO);
  }

  const warnings = [];
  if (!anyOpInc) warnings.push('No operating income is tagged. Banks, insurers and some utilities report this way, and the template is not built for them: several lines will be empty.');
  else if (!anyCurrent) warnings.push('The balance sheet has no “total current assets”. The company may not split current from non-current; fill those lines from the filing.');
  if (currency !== 'USD') warnings.push(`Figures are reported in ${currency}, not US dollars.`);
  if (ends.length < maxYears) warnings.push(`Only ${ends.length} fiscal year${ends.length === 1 ? ' is' : 's are'} tagged in this file.`);
  const lines = ORDER.map((k) => {
    const r = rows[k];
    const missing = r.values.filter((v) => v == null).length;
    if (missing && !r.derived) r.notes.add(missing === r.values.length ? 'No tag was recognised for this line. Type it in from the filing.' : `No tagged figure for ${missing} of the ${r.values.length} years.`);
    return { key: k, values: r.values, caption: [...r.tags].map((t) => `us-gaap:${t}`).join(' + '), where: [...r.filings].sort().slice(-2).join('; '), note: [...r.notes].join(' '), derived: r.derived };
  });
  const cik = +facts.cik || 0;
  const known = CIKS.find((r) => r[1] === cik);
  return {
    mode: 'xbrl',
    company: { name: facts.entityName || (known ? known[2] : ''), ticker: known ? known[0] : '', exchange: '', units: 'in whole currency units in SEC’s data', currency },
    years: ends.map((end) => ({ fy: fyOf(end), end })),
    lines, warnings,
    source: { cik, retrieved: new Date().toISOString().slice(0, 10), filings: ends.map((end, i) => ({ fy: fyOf(end), end, form: yearSrc[i]?.form || '', filed: yearSrc[i]?.filed || '', accn: yearSrc[i]?.accn || '', url: yearSrc[i]?.accn && cik ? filingIndexUrl(cik, yearSrc[i].accn) : '' })) },
  };
}
