// assistant-rules.test.mjs — the no-key modes of Learn › Model assistant: the SEC company-facts autofill (against
// Costco's real tagged figures), the rule-based report check and the practice quiz. Run: node tests/assistant-rules.test.mjs
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { factsToInputs } from '../assets/js/core/facts-inputs.js';
import { readModelFigures, checkReport, SECTION_NAMES } from '../assets/js/core/report-check.js';
import { buildQuiz, mark, observations, TOPICS } from '../assets/js/core/model-quiz.js';
import { INPUT_LINES, MODEL_CELLS } from '../assets/js/data/valuation-inputs.js';

const require = createRequire(import.meta.url);
const XLSX = require('../assets/vendor/xlsx.full.min.js');
let pass = 0, fail = 0;
const eq = (what, got, want) => { if (JSON.stringify(got) === JSON.stringify(want)) pass++; else { fail++; console.log(`✗ ${what}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`); } };
const ok = (what, cond) => eq(what, !!cond, true);
const near = (what, got, want, tol = 1e-6) => { if (Math.abs(got - want) <= tol) pass++; else { fail++; console.log(`✗ ${what}: got ${got}, want ${want}`); } };

// ---------------------------------------------------------------- 1. company facts → the 31 input lines
const fx = JSON.parse(readFileSync(new URL('./fixtures-companyfacts-cost.json', import.meta.url), 'utf8'));
const prevEnd = (end) => fx.ends[fx.ends.indexOf(end) - 1];
const plusDay = (iso) => new Date(Date.parse(iso) + 86400000).toISOString().slice(0, 10);
function expand(tags) {
  const gaap = {};
  for (const [tag, spec] of Object.entries(tags)) {
    const [unit, ...rows] = spec.split(' ');
    const list = rows.map((r) => { const m = /^(\d{4}-\d\d-\d\d)=([-\d.]+)@(\d{4}-\d\d-\d\d)(i?)$/.exec(r); return { end: m[1], val: +m[2], filed: m[3], form: '10-K', accn: `0000909832-${m[3].slice(2, 4)}-000001`, fy: +m[1].slice(0, 4), fp: 'FY', ...(m[4] ? {} : { start: plusDay(prevEnd(m[1])) }) }; });
    // a quarter and an older filing of the same period, which must both be ignored
    if (!rows[0].endsWith('i')) list.push({ ...list.at(-1), val: 1, start: plusDay('2026-05-10'), form: '10-Q' }, { ...list.at(-1), val: 2, filed: '2020-01-01' });
    gaap[tag] = { label: tag, units: tag === 'EarningsPerShareDiluted' ? { pure: [], [unit]: list } : { [unit]: list } };
  }
  return { cik: fx.cik, entityName: fx.entityName, facts: { dei: {}, 'us-gaap': gaap } };
}
const facts = expand(fx.tags);
const r = factsToInputs(facts);
ok('no error', !r.error);
eq('five fiscal years, oldest first', r.years, [{ fy: 2022, end: '2022-08-28' }, { fy: 2023, end: '2023-09-03' }, { fy: 2024, end: '2024-09-01' }, { fy: 2025, end: '2025-08-31' }, { fy: 2026, end: '2026-08-30' }]);
eq('company', [r.company.name, r.company.ticker, r.company.currency, r.mode], ['COSTCO WHOLESALE CORP /NEW', 'COST', 'USD', 'xbrl']);
eq('every template line is returned, in order', r.lines.map((l) => l.key), INPUT_LINES.map((l) => l.key));
// the figures already in the template for Costco (tools/templates/build_valuation.py › HIST), typed from the 10-Ks
const HIST = {
  rev: [226954, 242290, 254453, 275235, 303154], cogs: [199382, 212586, 222358, 239886, 264279], sga: [19779, 21590, 22810, 24966, 27190], rnd: [0, 0, 0, 0, 0], oox: [0, 0, 0, 0, 0],
  ebit_r: [7793, 8114, 9285, 10383, 11685], intexp: [158, 160, 169, 154, 145], intinc: [205, 533, 624, 589, 711], tax: [1925, 2195, 2373, 2719, 3025], nci: [71, 0, 0, 0, 0], ni_r: [5844, 6292, 7367, 8099, 9226],
  shares: [444.757, 444.452, 444.759, 444.803, 444.427], eps_r: [13.14, 14.16, 16.56, 18.21, 20.76], cash: [10203, 13700, 9906, 14161, 20207], sti: [846, 1534, 1238, 1123, 1094], ar: [2241, 2285, 2721, 3203, 3959],
  inv: [17907, 16651, 18647, 18116, 19324], tca: [32696, 35879, 34246, 38380, 46582], ppe: [24646, 26684, 29032, 31909, 35633], ta: [64166, 68994, 69831, 77099, 89045], ap: [17848, 17483, 19421, 19783, 22591],
  std: [73, 1081, 103, 75, 2248], tcl: [31998, 33583, 35464, 37108, 43952], ltd: [6484, 5377, 5794, 5713, 3914], tl: [43519, 43936, 46209, 47935, 53242], eq: [20647, 25058, 23622, 29164, 35803],
  cfo: [7392, 11068, 11339, 13335, 15817], da: [1900, 2077, 2237, 2426, 2674], capex: [3891, 4323, 4710, 5498, 6435], div: [1498, 1251, 9041, 2183, 2458], bb: [439, 676, 700, 903, 848],
};
for (const l of r.lines) eq(`Costco ${l.key} matches the template`, l.values, HIST[l.key]);
const line = (k, res = r) => res.lines.find((l) => l.key === k);
ok('a line names its tag', line('cogs').caption === 'us-gaap:CostOfGoodsAndServicesSold');
ok('a line names its filing', /10-K filed 2026-10-07/.test(line('cogs').where));
ok('remainder lines are marked', line('oox').derived && line('intinc').derived && !line('rev').derived && /remainder/.test(line('intinc').note));
ok('a tag that stops is replaced by the next one for later years', /Revenues/.test(line('rev').caption) && /RevenueFromContractWithCustomer/.test(line('rev').caption));
ok('equity falls back to the parent-only tag when the total is not tagged', /us-gaap:StockholdersEquity$/.test(line('eq').caption) || /StockholdersEquity\b/.test(line('eq').caption));
ok('missing optional line is zero with a note', line('rnd').values.every((v) => v === 0) && /taken as zero/.test(line('rnd').note));
eq('source lists a filing per year', r.source.filings.map((f) => f.filed), ['2024-10-09', '2025-10-08', '2026-10-07', '2026-10-07', '2026-10-07']);
// the template's own four checks hold on what was read
for (let i = 0; i < 5; i++) {
  const v = (k) => line(k).values[i];
  ok(`operating income reconciles, year ${i}`, Math.abs(v('rev') - v('cogs') - v('sga') - v('rnd') - v('oox') - v('ebit_r')) < 1);
  ok(`net income reconciles, year ${i}`, Math.abs(v('ebit_r') - v('intexp') + v('intinc') - v('tax') - v('nci') - v('ni_r')) < 2);
  ok(`balance sheet balances, year ${i}`, Math.abs(v('ta') - v('tl') - v('eq')) < 1);
}
// shapes that differ from Costco
const alt = structuredClone(facts); const g = alt.facts['us-gaap'];
delete g.SellingGeneralAndAdministrativeExpense; delete g.Liabilities; delete g.LongTermDebtNoncurrent; delete g.DepreciationDepletionAndAmortization;
const dur = (vals) => ({ units: { USD: fx.ends.slice(2).map((end, i) => ({ end, start: plusDay(prevEnd(end)), val: vals[i] * 1e6, form: '10-K', filed: '2026-10-07', accn: 'x' })) } });
const inst = (vals) => ({ units: { USD: fx.ends.slice(2).map((end, i) => ({ end, val: vals[i] * 1e6, form: '10-K', filed: '2026-10-07', accn: 'x' })) } });
g.SellingAndMarketingExpense = dur([10000, 11000, 12000, 13000, 14000]); g.GeneralAndAdministrativeExpense = dur([9000, 9500, 10000, 11000, 12000]);
g.ResearchAndDevelopmentExpense = dur([500, 600, 700, 800, 900]); g.LongTermDebt = inst([6557, 6458, 5897, 5788, 6162]); g.Depreciation = dur([1700, 1800, 1900, 2000, 2100]); g.AmortizationOfIntangibleAssets = dur([200, 277, 337, 426, 574]);
const a = factsToInputs(alt);
eq('SG&A is the sum of its two parts', line('sga', a).values, [19000, 20500, 22000, 24000, 26000]);
eq('R&D is read when tagged', line('rnd', a).values, [500, 600, 700, 800, 900]);
eq('other operating expenses is the remainder', line('oox', a).values[4], 303154 - 264279 - 26000 - 900 - 11685);
eq('long-term debt excludes the current portion', line('ltd', a).values, [6484, 5377, 5794, 5713, 3914]);
eq('total liabilities from assets − equity', line('tl', a).values, HIST.tl);
eq('D&A is depreciation + amortization', line('da', a).values, HIST.da);
ok('sums name both tags', /SellingAndMarketingExpense \+ us-gaap:GeneralAndAdministrativeExpense/.test(line('sga', a).caption));
eq('IFRS filers are refused, not guessed', /IFRS/.test(factsToInputs({ cik: 1, entityName: 'X', facts: { 'ifrs-full': { Revenue: {} } } }).error), true);
ok('not a facts file', !!factsToInputs({ hello: 1 }).error && !!factsToInputs(null).error);
const bank = structuredClone(facts); for (const t of ['OperatingIncomeLoss', 'AssetsCurrent', 'CostOfGoodsAndServicesSold']) delete bank.facts['us-gaap'][t];
const b = factsToInputs(bank);
ok('no operating income: lines left empty and a warning', line('ebit_r', b).values.every((v) => v === null) && line('oox', b).values.every((v) => v === null) && b.warnings.some((w) => /bank/i.test(w)));
const jan = structuredClone(facts); for (const f of Object.values(jan.facts['us-gaap'])) for (const rows of Object.values(f.units)) for (const row of rows) { if (row.end === '2026-08-30') row.end = '2027-01-02'; if (row.start === plusDay('2025-08-31')) row.start = '2026-01-04'; }
eq('a year ending in the first days of January belongs to the year before', factsToInputs(jan).years.at(-1), { fy: 2026, end: '2027-01-02' });

// ---------------------------------------------------------------- 2. the model's figures, and the report check
function workbook(values, extra = {}) {
  const wb = XLSX.utils.book_new();
  const sheets = {};
  for (const [key, [sheet, addr]] of Object.entries(MODEL_CELLS)) if (values[key] !== undefined) (sheets[sheet] ||= {})[addr] = values[key];
  for (const name of ['Summary', 'Inputs', 'WACC', 'DCF', ...Object.keys(extra)]) {
    const ws = {}; let maxR = 1, maxC = 1;
    for (const [addr, v] of Object.entries(sheets[name] || {})) { ws[addr] = { t: typeof v === 'number' ? 'n' : 's', v }; const c = XLSX.utils.decode_cell(addr); maxR = Math.max(maxR, c.r); maxC = Math.max(maxC, c.c); }
    ws['!ref'] = XLSX.utils.encode_range({ s: { r: 0, c: 0 }, e: { r: maxR, c: maxC } });
    XLSX.utils.book_append_sheet(wb, ws, name);
  }
  return new Uint8Array(XLSX.write(wb, { type: 'array', bookType: 'xlsx' }));
}
const V = { name: 'Costco Wholesale', ticker: 'COST', price: 921.4, target: 1052.37, upside: 0.14214, dy: 0.0064, tr: 0.14854, buy: 0.15, sell: -0.15, rating: 'HOLD', rf: 0.0501, beta: 0.82, erp: 0.0423, ke: 0.084786, kd: 0.0571, t: 0.247,
  kd_at: 0.0429963, we: 0.985, wd: 0.015, wacc: 0.0841592, g: 0.03, sum_pv: 41000, tv: 14860 * 1.03 / (0.0841592 - 0.03), pv_tv: 194000, ev_fye: 235000, ev: 238000, debt: 6162, cash: 21301, nci: 0, eqv: 253139, sh: 444.427, tvshare: 0.8255,
  y1_ebit: 12900, y1_taxr: 0.247, y1_nopat: 9713.7, y1_da: 2950, y1_capex: 7000, y1_dnwc: -150, y1_fcff: 5813.7, fcff5: 14860, chk_ebit: 'OK', chk_ni: 'OK', chk_bs: 'Check', chk_ca: 'OK' };
const model = readModelFigures(XLSX, workbook(V));
ok('valuation workbook recognised', model.isValuation && !model.stale);
eq('a figure carries its cell', [model.figs.target.v, model.figs.target.ref, model.figs.wacc.ref, model.figs.rating.v], [1052.37, 'Summary!C11', 'WACC!D25', 'HOLD']);
ok('a workbook with no stored results is reported as stale', readModelFigures(XLSX, workbook({ name: 'X' })).stale);
ok('another workbook is not mistaken for the template', !readModelFigures(XLSX, new Uint8Array(XLSX.write((() => { const w = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(w, XLSX.utils.aoa_to_sheet([[1]]), 'Sheet1'); return w; })(), { type: 'array', bookType: 'xlsx' }))).isValuation);

const para = (n) => Array.from({ length: n }, (_, i) => `Costco sells a limited range of goods to members at low margins and earns most of its profit from membership fees, which renew at high rates year ${i}.`).join(' ');
const good = `Costco Wholesale (COST)
Rating: HOLD. Target price of $1,052, against a current price of $921.40, an upside of 14.2%.
We think the shares are fairly valued because membership growth is already in the price.
Business Description
${para(6)}
Industry Overview and Competitive Positioning
${para(6)}
Investment Summary
${para(6)}
Valuation
We discount free cash flow at a WACC of 8.4% with terminal growth of 3.0%. The cost of equity is 8.48%, from a risk-free rate of 5.01%, a beta of 0.82 and an equity risk premium of 4.23%.
A sensitivity table shows the target between bear and bull scenarios, and peer multiples give a cross-check. ${para(4)}
Figure 1: DCF value per share
Source: Author’s model; Costco 10-K FY2026.
Financial Analysis
We expect revenue to grow 7.5% in FY2027 because Costco plans 28 new warehouses and renewal rates are stable. ${para(5)}
Table 1: Key ratios
Revenue | 303,154
Source: Costco 10-K FY2026.
Investment Risks
The most likely risk is a fall in renewal rates; its impact on the target is about 6% and is mitigated by the fee increase. ${para(5)}
Environmental, Social and Governance
${para(6)}
`;
const g1 = checkReport(good, model);
eq('all nine sections reported', g1.sections.map((s) => s.section), SECTION_NAMES);
eq('a complete draft: every section present', g1.sections.map((s) => s.status), Array(9).fill('present'));
eq('a complete draft: no number mismatches', g1.findings.filter((f) => f.kind === 'number_mismatch').length, 0);
eq('figures that were checked', g1.stats.checked, ['target price', 'current share price', 'upside', 'WACC', 'terminal growth rate', 'cost of equity', 'risk-free rate', 'equity risk premium', 'beta', 'rating']);
eq('a supported forecast is not flagged', g1.findings.filter((f) => f.kind === 'unsupported_assumption').length, 0);
ok('strengths say what agreed', g1.strengths.some((s) => /agree with the model/.test(s)) && g1.strengths.some((s) => /source line/.test(s)));
eq('rounding is not a mismatch ($1,052 for 1052.37; 8.4% for 8.42%)', g1.findings.filter((f) => f.severity === 'must_fix').length, 0);

const bad = good.replace('Target price of $1,052', 'Target price of $1,120').replace('WACC of 8.4%', 'WACC of 9.1%').replace('Rating: HOLD', 'Rating: BUY').replace('Source: Costco 10-K FY2026.\n', '')
  .replace('because Costco plans 28 new warehouses and renewal rates are stable', 'and margins will improve').replace(/Environmental, Social and Governance\n[^\n]*\n/, '').replace('A sensitivity table shows the target between bear and bull scenarios, and peer multiples give a cross-check. ', '');
const b1 = checkReport(bad, model);
const find = (res, kind, re) => res.findings.find((f) => f.kind === kind && re.test(f.problem));
ok('wrong target price is a must-fix with the cell', find(b1, 'number_mismatch', /target price as \$1,120/)?.severity === 'must_fix' && /Summary!C11 = \$1,052\.37/.test(find(b1, 'number_mismatch', /target price/).model_ref));
ok('wrong WACC is found with a quote from the text', /WACC of 9\.1%/.test(find(b1, 'number_mismatch', /WACC as 9\.1%/)?.quote || ''));
ok('rating that differs from the model', !!find(b1, 'number_mismatch', /says BUY; the model’s rating is HOLD/));
ok('a table with no source line', find(b1, 'missing_source', /No line starting/)?.quote.startsWith('Table 1'));
ok('the sourced figure is not flagged', b1.stats.captions === 2 && b1.stats.unsourced === 1);
ok('a forecast with no reason word', /We expect revenue to grow 7\.5%/.test(b1.findings.find((f) => f.kind === 'unsupported_assumption')?.quote || ''));
ok('missing section', b1.sections.find((s) => /Environmental/.test(s.section)).status === 'missing' && !!find(b1, 'structure', /Environmental/));
ok('valuation with no sensitivity or cross-check is raised to consider', b1.findings.filter((f) => f.severity === 'consider' && /valuation section never mentions/.test(f.problem)).length === 3);
ok('findings are ordered by severity', b1.findings.map((f) => ({ must_fix: 0, should_fix: 1, consider: 2 }[f.severity])).every((x, i, arr) => i === 0 || arr[i - 1] <= x));
ok('where: the heading the finding sits under', find(b1, 'number_mismatch', /WACC/).where === 'Valuation');
ok('each finding ends with a question, never replacement text', b1.findings.every((f) => f.question && /\?|\.$/.test(f.question)));
const noModel = checkReport(`${good}\nIn summary our target price is $1,090 and we rate the shares a BUY.`);
ok('without a model: the same figure quoted two ways', !!find(noModel, 'number_mismatch', /target price is given as \$1,052 and \$1,090/) && /No model was read/.test(noModel.summary));
ok('without a model: two ratings', !!find(noModel, 'number_mismatch', /more than one rating/));
const empty = checkReport('Hello.');
ok('an empty draft: everything missing, nothing thrown', empty.sections.filter((s) => s.status === 'missing').length >= 7 && empty.findings.length > 0);
ok('a stale model is ignored rather than compared', /No model was read/.test(checkReport(good, readModelFigures(XLSX, workbook({ name: 'X' }))).summary));

// ---------------------------------------------------------------- 3. the practice quiz
const quiz = buildQuiz(model, { count: 30, seed: 7 });
ok('questions on the student’s own numbers come first', quiz[0].own && quiz.findIndex((q) => !q.own) > quiz.filter((q) => q.own).length - 1);
const capm = quiz.find((q) => /CAPM/.test(q.prompt));
ok('CAPM uses the workbook’s inputs and names the cells', /5\.01%/.test(capm.prompt) && /0\.82/.test(capm.prompt) && capm.refs.includes('WACC!D7') && /WACC!D13/.test(capm.inModel));
near('CAPM answer', capm.answer, (0.0501 + 0.82 * 0.0423) * 100, 1e-9);
eq('right answer, typed three ways', [mark(capm, '8.48').ok, mark(capm, '8.48%').ok, mark(capm, '0.0848').ok], [true, true, true]);
eq('wrong and unreadable answers', [mark(capm, '9.2').ok, mark(capm, 'abc').invalid, mark(capm, '').invalid], [false, true, true]);
const fcff = quiz.find((q) => /free cash flow to the firm\?$/.test(q.prompt));
near('FCFF from the model’s first forecast year', fcff.answer, 5813.7, 1e-6);
ok('FCFF marks with thousands separators and a $ sign', mark(fcff, '$5,814').ok && !mark(fcff, '5,400').ok);
const tv = quiz.find((q) => /Gordon growth/.test(q.prompt));
near('terminal value', tv.answer, 14860 * 1.03 / (0.0841592 - 0.03), 1e-6);
const bridge = quiz.find((q) => /value per share\?$/.test(q.prompt) && /Enterprise value is/.test(q.prompt));
near('equity bridge', bridge.answer, (238000 - 6162 + 21301) / 444.427, 1e-9);
const rule = quiz.find((q) => /What does the rule give/.test(q.prompt));
eq('rating rule: 14.9% is a HOLD', [rule.choices[rule.correct], mark(rule, rule.correct).ok, mark(rule, 0).ok], ['HOLD', true, false]);
const mc = quiz.find((q) => /Which one change would lower that share/.test(q.prompt));
ok('multiple choice is shuffled but still marked right', /longer explicit forecast/.test(mc.choices[mc.correct]) && /83%/.test(mc.prompt));
ok('every question has a hint and an explanation', quiz.every((q) => q.hint && q.explain && (q.kind === 'mc' ? q.choices.length === 4 : Number.isFinite(q.answer) && q.tol > 0)));
ok('every numeric answer marks itself right', quiz.filter((q) => q.kind === 'num').every((q) => mark(q, String(q.answer)).ok));
eq('same seed, same quiz', JSON.stringify(buildQuiz(model, { seed: 3 })), JSON.stringify(buildQuiz(model, { seed: 3 })));
ok('different seed, different practice numbers', JSON.stringify(buildQuiz(null, { seed: 3 })) !== JSON.stringify(buildQuiz(null, { seed: 4 })));
const plain = buildQuiz(null, { count: 30, seed: 2 });
ok('no workbook: practice numbers for every question', plain.length >= 20 && plain.every((q) => !q.own && !q.refs.length));
for (const t of Object.keys(TOPICS)) ok(`topic ${t} has at least three questions`, buildQuiz(null, { topic: t, count: 30 }).length >= 3 && buildQuiz(null, { topic: t, count: 30 }).every((q) => q.topic === t));
eq('count is respected', buildQuiz(model, { count: 5 }).length, 5);
// a workbook laid out differently (FCFF does not tie to its parts) falls back to practice numbers for that question
const odd = readModelFigures(XLSX, workbook({ ...V, y1_fcff: 1 }));
ok('figures that do not tie are not used', !buildQuiz(odd, { count: 30 }).find((q) => /free cash flow to the firm\?$/.test(q.prompt)).own);
const obs = observations(model);
ok('observations: the failed check, and terminal value above 80%', obs.some((o) => o.ref === 'Inputs!H65' && /not OK/.test(o.text)) && obs.some((o) => o.ref === 'DCF!C37' && /83%/.test(o.text)));
eq('observations: nothing to say without a model', observations(null), []);

console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
