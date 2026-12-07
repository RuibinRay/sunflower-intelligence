// learn-assistant.js — Learn › Model assistant: three helpers that sit beside the valuation and forecasting guides.
//   1. 10-K autofill   fills the template's Inputs sheet for five years, with a source per line
//   2. Report coach    checks a draft report against the CFA Research Challenge format and the learner's own model
//   3. Practice tutor  quizzes the learner on their own workbook
// Each has two modes. "rules" (the default) is fixed rules in this browser: SEC's tagged company facts for the
// autofill (core/facts-inputs.js), word-and-number matching for the coach (core/report-check.js) and templated
// questions marked by formula for the quiz (core/model-quiz.js). Nothing is sent anywhere. "ai" sends the picked
// files from this browser to Anthropic with the visitor's own API key (core/ai.js).
// In both, the valuation is still done by the workbook's formulas, the four reconciliation checks below are plain
// arithmetic in this file, and none of the three produces a rating or a price.
import { initSite } from '../core/site.js?v=39';
import { $, $$, h, copyText } from '../core/dom.js?v=39';
import { ask, key, usesProxy, AiError, MODEL_NAME, estimateTokens, estimateCost, costOf, echoContent } from '../core/ai.js?v=39';
import { readForModel, loadXLSX } from '../core/ai-files.js?v=39';
import { patchWorkbook, excelDate } from '../core/xlsx-patch.js?v=39';
import { INPUT_SHEET, YEAR_COLS, INFO_ROWS, INPUT_LINES } from '../data/valuation-inputs.js?v=39';
import { factsToInputs } from '../core/facts-inputs.js?v=39';
import { lookupTicker, factsUrl, fetchFacts, companySearchUrl } from '../core/valuation-edgar.js?v=39';
import { readModelFigures, checkReport, SECTION_NAMES } from '../core/report-check.js?v=39';
import { buildQuiz, mark, observations } from '../core/model-quiz.js?v=39';

initSite();
const ROOT = document.body.dataset.root || '../../';
const n0 = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });
const n2 = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const money = (x) => (x < 0.01 ? 'under $0.01' : `about $${x < 1 ? x.toFixed(2) : x.toFixed(x < 10 ? 2 : 1)}`);

// ------------------------------------------------------------------ safe, small Markdown (no innerHTML anywhere)
function inline(text) {
  const out = [];
  const re = /\*\*([^*]+)\*\*|`([^`]+)`|\*([^*\s][^*]*)\*/g;
  let i = 0, m;
  while ((m = re.exec(text))) {
    if (m.index > i) out.push(text.slice(i, m.index));
    out.push(m[1] != null ? h('strong', {}, m[1]) : m[2] != null ? h('code', {}, m[2]) : h('em', {}, m[3]));
    i = m.index + m[0].length;
  }
  if (i < text.length) out.push(text.slice(i));
  return out;
}
function markdown(text) {
  const frag = document.createDocumentFragment();
  let list = null, para = [];
  const flush = () => { if (para.length) { frag.append(h('p', {}, inline(para.join(' ')))); para = []; } };
  for (const raw of String(text).split('\n')) {
    const line = raw.trimEnd();
    const li = /^\s*(?:[-*•]|\d+[.)])\s+(.*)$/.exec(line);
    const hd = /^#{1,4}\s+(.*)$/.exec(line);
    if (li) {
      flush();
      const ordered = /^\s*\d/.test(line);
      if (!list || (list.tagName === 'OL') !== ordered) { list = h(ordered ? 'ol' : 'ul', {}); frag.append(list); }
      list.append(h('li', {}, inline(li[1])));
    } else if (hd) { flush(); list = null; frag.append(h('p', {}, h('strong', {}, inline(hd[1])))); }
    else if (!line.trim()) { flush(); list = null; }
    else { list = null; para.push(line.trim()); }
  }
  flush();
  return frag;
}

// ------------------------------------------------------------------ the API key
const keyBox = $('#as-key');
function paintKey() {
  const has = !!key.get();
  $('#key-state').textContent = usesProxy() ? 'No key needed on this page.' : has ? (key.remembered() ? 'Key saved on this device.' : 'Key set for this tab. It is forgotten when you close the tab.') : 'No key yet.';
  $('#key-state').dataset.state = has || usesProxy() ? 'ok' : 'none';
  $('#key-forget').hidden = !has;
  $$('[data-needs-key]').forEach((b) => { b.disabled = (b.dataset.needsKey !== 'no' && !(has || usesProxy())) || b.dataset.busy === '1' || b.dataset.ready === '0'; });
}
if (keyBox) {
  $('#key-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const v = $('#key-input').value.trim();
    const err = $('#key-error');
    if (!key.looksValid(v)) { err.textContent = 'That doesn’t look like an Anthropic API key. They start with “sk-ant-”.'; err.hidden = false; return; }
    err.hidden = true;
    key.set(v, $('#key-remember').checked);
    $('#key-input').value = '';
    paintKey();
  });
  $('#key-forget').addEventListener('click', () => { key.clear(); paintKey(); });
}

// ------------------------------------------------------------------ the two modes of each helper
/** Wires the radio group `name`: shows the panel for the chosen mode, and marks `buttons` as needing a key or not. */
function modes(name, { buttons = [], onChange } = {}) {
  const radios = $$(`input[name="${name}"]`);
  const get = () => radios.find((r) => r.checked)?.value || 'rules';
  const apply = () => {
    const m = get();
    $$(`[data-mode-panel^="${name}:"]`).forEach((p) => { p.hidden = p.dataset.modePanel !== `${name}:${m}`; });
    buttons.forEach((b) => { b.dataset.needsKey = m === 'ai' ? 'yes' : 'no'; });
    onChange?.(m);
    paintKey();
  };
  radios.forEach((r) => r.addEventListener('change', apply));
  return { get, apply };
}

// ------------------------------------------------------------------ running one request with a visible status
/** Wraps a request: disables the button, shows elapsed time and the model's reasoning summary, offers Stop, and
 *  reports the cost afterwards. `job(signal, note)` does the work and returns the ai.js result. */
function runner({ button, stop, status, cost }) {
  let ctl = null;
  stop?.addEventListener('click', () => ctl?.abort());
  return async (job) => {
    ctl = new AbortController();
    button.dataset.busy = '1'; button.disabled = true;
    if (stop) stop.hidden = false;
    status.hidden = false; status.dataset.state = 'busy';
    const t0 = Date.now();
    let stage = 'Sending…', think = '';
    const paint = () => {
      const sec = Math.round((Date.now() - t0) / 1000);
      status.replaceChildren(h('strong', {}, `${stage} ${sec}s`), think ? h('span', { class: 'as-think' }, think) : '');
    };
    const tick = setInterval(paint, 1000);
    const note = { stage(s) { stage = s; paint(); }, thinking(t) { think = t.replace(/\s+/g, ' ').trim().slice(-220); stage = `${MODEL_NAME} is working…`; paint(); } };
    paint();
    try {
      const res = await job(ctl.signal, note);
      status.dataset.state = 'done';
      status.replaceChildren(h('strong', {}, `Done in ${Math.round((Date.now() - t0) / 1000)}s.`));
      if (res?.usage && cost) {
        const c = costOf(res.usage);
        cost.textContent = `This request used ${n0.format(c.input)} input and ${n0.format(c.output)} output tokens: ${money(c.usd)} on your Anthropic account${res.fellBack ? ' (answered by a fallback model)' : ''}.`;
        cost.hidden = false;
      }
      return res;
    } catch (e) {
      status.dataset.state = e instanceof AiError && e.type === 'aborted' ? 'done' : 'error';
      status.replaceChildren(h('strong', {}, e instanceof AiError || e instanceof Error ? e.message : 'Something went wrong.'));
      return null;
    } finally {
      clearInterval(tick);
      button.dataset.busy = '0';
      if (stop) stop.hidden = true;
      paintKey();
    }
  };
}

/** A file input with a list underneath: each file is read once (in the browser) and shown with its size. */
function picker({ input, list, max = 1, accept, onChange }) {
  const items = [];
  const paint = () => {
    list.replaceChildren(...items.map((it, i) => h('li', {},
      h('span', {}, it.name),
      h('small', {}, it.error ? it.error : it.kind === 'pdf' ? `PDF, ${(it.pdfBytes / 1048576).toFixed(1)} MB` : `${n0.format(it.chars)} characters of text`),
      it.info && (it.info.formulas === 0 || it.info.empty / it.info.formulas > 0.5) ? h('small', { class: 'as-warn' }, 'No calculated values were found in this workbook. A template straight from the download has formulas but no results until Excel has opened it: open it in Excel, save, and pick it again.') : '',
      it.info?.truncated ? h('small', { class: 'as-warn' }, 'Large workbook: only the first 14,000 cells are sent.') : '',
      h('button', { type: 'button', class: 'as-x', 'aria-label': `Remove ${it.name}`, onclick: () => { items.splice(i, 1); paint(); onChange?.(items); } }, '×'))));
    onChange?.(items);
  };
  input.addEventListener('change', async () => {
    for (const f of [...input.files]) {
      if (items.length >= max) items.shift();
      if (accept && !accept.test(f.name)) { items.push({ name: f.name, error: 'This file type isn’t supported here.' }); continue; }
      try { items.push(await readForModel(f, { root: ROOT })); } catch (e) { items.push({ name: f.name, error: e.message }); }
    }
    input.value = '';
    paint();
  });
  return { items, ok: () => items.filter((it) => !it.error), clear() { items.length = 0; paint(); } };
}
const estimate = (el, files, outTokens) => {
  if (!files.length) { el.textContent = ''; return; }
  const tok = estimateTokens({ chars: files.reduce((a, f) => a + (f.chars || 0), 0), pdfBytes: files.reduce((a, f) => a + (f.pdfBytes || 0), 0) });
  el.textContent = `${tok < 1000 ? 'Under 1,000' : `Roughly ${n0.format(Math.round(tok / 1000) * 1000)}`} tokens to read: ${money(estimateCost(tok, outTokens))} per run on your Anthropic account.`;
};
const setReady = (btn, ready) => { btn.dataset.ready = ready ? '1' : '0'; paintKey(); };

// ====================================================================== 1. 10-K autofill
const AF_SCHEMA = {
  type: 'object', additionalProperties: false, required: ['company', 'years', 'lines', 'warnings'],
  properties: {
    company: {
      type: 'object', additionalProperties: false, required: ['name', 'ticker', 'exchange', 'units', 'currency'],
      properties: { name: { type: 'string' }, ticker: { type: 'string' }, exchange: { type: 'string' }, units: { type: 'string', description: 'The units the filing itself prints, e.g. "in millions, except per share data"' }, currency: { type: 'string', description: 'ISO code, e.g. USD' } },
    },
    years: {
      type: 'array', description: 'Up to five fiscal years, oldest first',
      items: { type: 'object', additionalProperties: false, required: ['fy', 'end'], properties: { fy: { type: 'integer' }, end: { type: 'string', description: 'Fiscal year end date, YYYY-MM-DD' } } },
    },
    lines: {
      type: 'array',
      items: {
        type: 'object', additionalProperties: false, required: ['key', 'values', 'caption', 'where', 'note'],
        properties: {
          key: { type: 'string', enum: INPUT_LINES.map((l) => l.key) },
          values: { type: 'array', description: 'One per entry of years, same order. null where the files do not give the figure.', items: { type: ['number', 'null'] } },
          caption: { type: 'string', description: 'The line caption as printed in the filing' },
          where: { type: 'string', description: 'File name, statement or note, and page number when the file has pages' },
          note: { type: 'string', description: 'Empty, or how lines were combined, a sign change, a restatement, or why a value is null or zero' },
        },
      },
    },
    warnings: { type: 'array', items: { type: 'string' } },
  },
};
const AF_SYSTEM = `You transcribe figures from company annual reports (SEC Form 10-K, or the equivalent annual report) into a fixed list of input lines for a student's Excel valuation template. You read and copy. You do not analyse, forecast, adjust or give an opinion: the student's spreadsheet formulas do all of that.

Rules
- Report up to the five most recent fiscal years found in the files, oldest first. If a year appears in more than one filing, use the figure from the most recent filing (it may be restated) and say so in that line's note.
- Units: every money amount in millions of the reporting currency, converting if the filing prints thousands or billions. Diluted shares in millions. EPS in currency units per share.
- Signs: costs, interest expense, income tax expense, capital expenditure, dividends paid and share repurchases are positive numbers. A tax benefit is negative.
- Never estimate. A figure that is not in the files is null, with the reason in the note. A line the company simply does not have (no R&D line, no inventories, no noncontrolling interests) is 0, with "not reported: taken as zero" in the note.
- The template checks four identities each year, so build the lines to satisfy them and use the note to say what you combined:
  1. rev − cogs − sga − rnd − oox = ebit_r. "oox" is every other operating line between revenue and operating income (pre-opening, restructuring, impairment, a separately printed depreciation line, and so on).
  2. ebit_r − intexp + intinc − tax − nci = ni_r. "intinc" is interest income plus every other non-operating item, net, so that this holds.
  3. ta = tl + eq. "eq" is total equity including noncontrolling interests; anything printed between liabilities and equity (redeemable interests) goes in "tl".
  4. tca ≥ cash + sti + ar + inv.
- std is short-term borrowings plus the current portion of long-term debt; ltd is long-term debt excluding the current portion. Neither includes operating lease liabilities.
- da is depreciation and amortization from the cash flow statement. capex is purchases of property, plant and equipment.
- For every line give the caption exactly as printed, and where it is: the file name, the statement or note, and the page number when the file has page numbers.
- Check the four identities for each year before you answer. If one cannot be made to hold from what is printed, leave the printed figures as they are and describe the gap in warnings.

The lines
${INPUT_LINES.map((l) => `- ${l.key}: ${l.label}. ${l.where}`).join('\n')}`;

const afBox = $('#autofill');
if (afBox) {
  const run = $('#af-run'), out = $('#af-out');
  const files = picker({ input: $('#af-files'), list: $('#af-list'), max: 3, accept: /\.(pdf|html?|xhtml|txt)$/i, onChange: (it) => { const ok = it.filter((f) => !f.error); estimate($('#af-est'), ok, 6000); setReady(run, ok.length > 0); } });
  setReady(run, false);
  const go = runner({ button: run, stop: $('#af-stop'), status: $('#af-status'), cost: $('#af-cost') });
  let last = null;

  const checks = (r) => {
    const v = Object.fromEntries(INPUT_LINES.map((l) => [l.key, r.lines.find((x) => x.key === l.key)?.values || []]));
    const need = (i, ks) => ks.every((k) => Number.isFinite(v[k][i]));
    const mk = (label, ks, fn, hint) => ({ label, hint, cells: r.years.map((_, i) => (need(i, ks) ? (fn(i) ? 'OK' : 'Check') : 'n/a')) });
    return [
      mk('Operating income: revenue − costs = reported?', ['rev', 'cogs', 'sga', 'rnd', 'oox', 'ebit_r'], (i) => Math.abs(v.rev[i] - v.cogs[i] - v.sga[i] - v.rnd[i] - v.oox[i] - v.ebit_r[i]) < 1, 'If not OK, a cost line is missing: it belongs in Other operating expenses.'),
      mk('Net income: rebuilt = reported?', ['ebit_r', 'intexp', 'intinc', 'tax', 'nci', 'ni_r'], (i) => Math.abs(v.ebit_r[i] - v.intexp[i] + v.intinc[i] - v.tax[i] - v.nci[i] - v.ni_r[i]) < 2, 'If not OK, look at interest, other income and the minority share.'),
      mk('Balance sheet: assets = liabilities + equity?', ['ta', 'tl', 'eq'], (i) => Math.abs(v.ta[i] - v.tl[i] - v.eq[i]) < 1, 'Total equity must include noncontrolling interests.'),
      mk('Current assets ≥ the lines inside them?', ['tca', 'cash', 'sti', 'ar', 'inv'], (i) => v.tca[i] >= v.cash[i] + v.sti[i] + v.ar[i] + v.inv[i], ''),
    ];
  };
  /** Cell → value for the Inputs sheet. The latest year always lands in column H; unused older columns are blanked
   *  so that Costco's figures never sit next to another company's. */
  const cellMap = (r) => {
    const cells = {}, n = r.years.length, off = YEAR_COLS.length - n;
    const c = r.company;
    if (c.name) cells[`D${INFO_ROWS.name}`] = c.name;
    if (c.ticker) cells[`D${INFO_ROWS.ticker}`] = c.ticker;
    if (c.exchange) cells[`D${INFO_ROWS.exchange}`] = c.exchange;
    cells[`D${INFO_ROWS.units}`] = `${c.currency || 'USD'} millions (per-share data in ${c.currency || 'USD'})`;
    const fye = excelDate(r.years[n - 1]?.end);
    if (fye) cells[`D${INFO_ROWS.fye}`] = fye;
    YEAR_COLS.forEach((col, j) => {
      const i = j - off, y = r.years[i];
      cells[`${col}${INFO_ROWS.fy}`] = y ? y.fy : '';
      cells[`${col}${INFO_ROWS.end}`] = y ? (excelDate(y.end) ?? '') : '';
      for (const l of INPUT_LINES) {
        const val = y ? r.lines.find((x) => x.key === l.key)?.values?.[i] : null;
        cells[`${col}${l.row}`] = Number.isFinite(val) ? val : '';
      }
    });
    return cells;
  };
  const tsv = (r) => {
    const cells = cellMap(r), off = YEAR_COLS.length - r.years.length, rows = [];
    for (let row = INFO_ROWS.fy; row <= INPUT_LINES.at(-1).row; row++) {
      rows.push(YEAR_COLS.map((col, j) => (row === INFO_ROWS.end ? r.years[j - off]?.end || '' : cells[`${col}${row}`] ?? '')).join('\t'));
    }
    return rows.join('\n');
  };

  const render = (r) => {
    const n = r.years.length, cs = checks(r), xbrl = r.mode === 'xbrl';
    const fmt = (l, v) => (v == null ? '—' : l.key === 'shares' || l.key === 'eps_r' ? n2.format(v) : n0.format(v));
    const body = [];
    let block = '';
    for (const l of INPUT_LINES) {
      if (l.block !== block) { block = l.block; body.push(h('tr', { class: 'as-block' }, h('th', { colspan: n + 2, scope: 'colgroup' }, block))); }
      const x = r.lines.find((y) => y.key === l.key);
      body.push(h('tr', {},
        h('th', { scope: 'row' }, l.label),
        ...r.years.map((_, i) => h('td', { class: `is-num${x?.values?.[i] == null ? ' as-null' : ''}` }, fmt(l, x?.values?.[i] ?? null))),
        h('td', { class: 'as-src' }, x ? [x.derived ? h('span', { class: 'as-badge is-na' }, 'Worked out') : h('span', { class: xbrl ? 'as-tag' : '' }, x.caption ? (xbrl ? x.caption : `“${x.caption}”`) : ''), h('small', {}, x.where), x.note ? h('small', { class: 'as-note' }, x.note) : ''] : h('small', { class: 'as-note' }, 'Not returned.'))));
    }
    const bad = cs.some((c) => c.cells.includes('Check')), missing = INPUT_LINES.some((l) => (r.lines.find((y) => y.key === l.key)?.values || [null]).some((v) => v == null));
    out.replaceChildren(
      h('h3', {}, `${r.company.name || 'Company'}${r.company.ticker ? ` (${r.company.ticker})` : ''}: ${n} fiscal year${n === 1 ? '' : 's'} read`),
      xbrl ? h('p', { class: 'field-hint' }, `From SEC EDGAR’s company facts for CIK ${r.source.cik}, read on ${r.source.retrieved}: the company’s own XBRL tags, the latest filed figure for each year, converted to ${r.company.currency || 'USD'} millions. Filings: `,
        r.source.filings.flatMap((f, i) => [i ? ', ' : '', f.url ? h('a', { href: f.url, rel: 'noopener', target: '_blank' }, `FY${f.fy} ${f.form}`) : `FY${f.fy} ${f.form}`, f.filed ? ` (filed ${f.filed})` : '']), '.')
        : h('p', { class: 'field-hint' }, `The filing prints figures ${r.company.units || 'in its own units'}. Everything below is in ${r.company.currency || 'USD'} millions, as the template expects.`),
      n < 5 ? h('p', { class: 'hw-tip is-warn' }, h('strong', {}, `Only ${n} of 5 years. `), xbrl ? 'The company has fewer than five years of tagged annual figures. The older columns are left blank, and the template’s growth rates for those years will show errors.' : 'A 10-K has three years of income and cash flow and two balance sheets. Add the 10-K from two years earlier (and, for the oldest balance sheet, the one from three or four years earlier) and run again. Until then the older columns are left blank, and the template’s growth rates for those years will show errors.') : '',
      h('div', { class: 'hw-table table-scroll' }, h('table', { class: 'data-table as-table' },
        h('caption', {}, xbrl ? 'Figures as tagged by the company. “Worked out” lines are a remainder, not a tagged figure. Check a few lines against the filing before you rely on them.' : 'Figures as read from the files you picked. Open the filing at the place shown and check each line before you rely on it.'),
        h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, 'Line'), ...r.years.map((y) => h('th', { scope: 'col', class: 'is-num' }, `FY${y.fy}`)), h('th', { scope: 'col' }, xbrl ? 'XBRL tag and filing' : 'In the filing'))),
        h('tbody', {}, body))),
      h('h3', {}, 'The template’s four checks, worked out here'),
      h('div', { class: 'hw-table table-scroll' }, h('table', { class: 'data-table as-table' },
        h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, 'Check'), ...r.years.map((y) => h('th', { scope: 'col' }, `FY${y.fy}`)))),
        h('tbody', {}, cs.map((c) => h('tr', {}, h('th', { scope: 'row' }, c.label, c.hint && c.cells.includes('Check') ? h('small', { class: 'as-note' }, c.hint) : ''), ...c.cells.map((v) => h('td', {}, h('span', { class: `as-badge is-${v === 'OK' ? 'ok' : v === 'Check' ? 'bad' : 'na'}` }, v)))))))),
      bad || missing ? h('p', { class: 'hw-tip is-warn' }, h('strong', {}, bad ? 'A check does not reconcile. ' : 'Some figures were not found. '), 'Fix those lines by hand from the filing before you use the model. The download below still works; the same checks are on the Inputs sheet.') : h('p', { class: 'hw-tip is-good' }, h('strong', {}, 'All four checks reconcile in every year. '), xbrl ? 'The first two are bound to: the two “worked out” lines are defined as whatever makes them hold. The balance sheet check is a real test of the tagged totals. Spot-check a few lines against the filing.' : 'That shows the lines add up to the reported totals. It does not show each one was read from the right place, so spot-check a few against the filing.'),
      r.warnings?.length ? h('div', { class: 'hw-tip' }, h('strong', {}, xbrl ? 'Notes' : 'Notes from the read'), h('ul', {}, r.warnings.map((w) => h('li', {}, w)))) : '',
      h('div', { class: 'as-actions' },
        h('button', { class: 'btn btn-primary', type: 'button', id: 'af-download' }, 'Download the template with these numbers'),
        h('button', { class: 'btn btn-secondary', type: 'button', id: 'af-copy' }, 'Copy the numbers for Excel')),
      h('p', { class: 'field-hint', id: 'af-action-note' }, 'Copy gives the block for Inputs!D25:H60: click cell D25 on the Inputs sheet and paste.'),
      h('div', { class: 'hw-tip is-warn' }, h('strong', {}, 'Still Costco’s in the downloaded file: '), (xbrl ? 'the exchange and sector (Inputs rows 7–8), ' : '') + 'the share price, 52-week range, beta, risk-free rate, equity risk premium, credit spread and dividend (Inputs rows 12–20), the monthly prices on Beta, the peers on Multiples, the store drivers on Top-down, every driver on Assumptions, and the Risks. A 10-K does not contain them. Replace each one by following the guide, or the target price will mix two companies.'));
    $('#af-download').addEventListener('click', async (e) => {
      const btn = e.currentTarget, note = $('#af-action-note');
      btn.disabled = true;
      try {
        const X = await loadXLSX(ROOT);
        const res = await fetch(`${ROOT}assets/downloads/sunflower-company-valuation-template.xlsx`);
        if (!res.ok) throw new Error('Could not load the template.');
        const { bytes, missing: miss } = patchWorkbook(X, new Uint8Array(await res.arrayBuffer()), INPUT_SHEET, cellMap(r));
        if (miss.length) throw new Error(`The template is missing cells ${miss.slice(0, 4).join(', ')}.`);
        const a = h('a', { href: URL.createObjectURL(new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })), download: `valuation-template-${(r.company.ticker || 'company').replace(/[^A-Za-z0-9.-]/g, '')}.xlsx` });
        document.body.append(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 4000);
        note.textContent = 'Downloaded. Open it in Excel: the formulas recalculate when the file opens.';
      } catch (err) { note.textContent = err.message; } finally { btn.disabled = false; }
    });
    $('#af-copy').addEventListener('click', async (e) => { await copyText(tsv(r)); e.currentTarget.textContent = 'Copied'; setTimeout(() => { e.currentTarget.textContent = 'Copy the numbers for Excel'; }, 1500); });
  };

  run.addEventListener('click', async () => {
    const fs = files.ok();
    if (!fs.length) return;
    const res = await go((signal, note) => ask({
      system: AF_SYSTEM, schema: AF_SCHEMA, effort: 'medium', maxTokens: 32000, signal,
      messages: [{ role: 'user', content: [...fs.map((f) => f.block), { type: 'text', text: `Fill the input lines from ${fs.length === 1 ? 'this filing' : `these ${fs.length} filings`}: ${fs.map((f) => f.name).join(', ')}.` }] }],
      onThinking: note.thinking, onText: (t) => note.stage(`Writing the lines… ${n0.format(t.length)} characters,`),
    }));
    if (!res) return;
    const r = res.json;
    r.years = (r.years || []).slice(-5);
    r.lines = (r.lines || []).map((l) => ({ ...l, values: (l.values || []).slice(-r.years.length) }));
    if (!r.years.length) { $('#af-status').dataset.state = 'error'; $('#af-status').textContent = 'No fiscal years were found in these files. Is this an annual report with financial statements?'; return; }
    last = r;
    render(r);
    out.hidden = false;
    out.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  });
  // ---- without a key: SEC's tagged company facts
  const secStatus = $('#sec-status'), secHits = $('#sec-hits');
  const say = (state, ...nodes) => { secStatus.hidden = false; secStatus.dataset.state = state; secStatus.replaceChildren(...nodes); };
  const useFacts = (json) => {
    const r = factsToInputs(json);
    if (r.error) { say('error', h('strong', {}, r.error)); return; }
    last = r;
    render(r);
    out.hidden = false;
    say('done', h('strong', {}, `Read ${r.years.length} fiscal years for ${r.company.name}. Nothing was sent anywhere.`));
    out.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  };
  const offer = (hit) => {
    const url = factsUrl(hit.cik);
    secHits.replaceChildren(h('p', { class: 'hw-tip' }, h('strong', {}, `${hit.name}${hit.ticker ? ` (${hit.ticker})` : ''}. `),
      h('a', { href: url, target: '_blank', rel: 'noopener' }, 'Open its company facts on sec.gov'), `, save that page as a .json file, and pick it below. The file is CIK${String(hit.cik).padStart(10, '0')}.json.`));
  };
  const choose = async (hit) => {
    say('busy', h('strong', {}, 'Asking sec.gov directly…'));
    try { useFacts(await fetchFacts(hit.cik)); secHits.replaceChildren(); }
    catch { secStatus.hidden = true; offer(hit); }   // the usual case: SEC's data API does not allow requests from other sites
  };
  $('#sec-find').addEventListener('submit', (e) => {
    e.preventDefault();
    const q = $('#sec-q').value.trim();
    if (!q) return;
    const hits = lookupTicker(q);
    secStatus.hidden = true;
    if (!hits.length) { secHits.replaceChildren(h('p', { class: 'hw-tip' }, h('strong', {}, 'Not in the built-in list of 160 large companies. '), 'Find the company on ', h('a', { href: companySearchUrl(q), target: '_blank', rel: 'noopener' }, 'EDGAR’s company search'), ', copy its CIK number, and type that number here.')); return; }
    if (hits.length === 1) { choose(hits[0]); return; }
    secHits.replaceChildren(h('ul', { class: 'as-hits', role: 'list' }, hits.map((x) => h('li', {}, h('button', { type: 'button', class: 'btn btn-secondary', onclick: () => choose(x) }, `${x.ticker} · ${x.name}`)))));
  });
  $('#sec-file').addEventListener('change', async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    let json;
    try { json = JSON.parse((await f.text()).replace(/^\uFEFF/, '')); }
    catch { say('error', h('strong', {}, 'This file is not JSON. '), 'If your browser saved the page as .html or .txt with extra markup, save it again and choose “All files” or “Page source”, keeping the .json name.'); e.target.value = ''; return; }
    e.target.value = '';
    useFacts(json);
  });
  modes('af-mode', { buttons: [run] }).apply();
  // for tests in the browser console: SI_ASSIST.renderAutofill(result)
  globalThis.SI_ASSIST = { ...(globalThis.SI_ASSIST || {}), renderAutofill: (r) => { last = r; render(r); out.hidden = false; }, useFacts, cellMap, last: () => last };
}

// ====================================================================== 2. Report coach
const CO_SECTIONS = SECTION_NAMES;   // the same nine in both modes
const CO_SCHEMA = {
  type: 'object', additionalProperties: false, required: ['summary', 'sections', 'findings', 'strengths'],
  properties: {
    summary: { type: 'string', description: 'Two or three sentences on where the draft stands' },
    sections: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['section', 'status', 'note'], properties: { section: { type: 'string', enum: CO_SECTIONS }, status: { type: 'string', enum: ['present', 'thin', 'missing'] }, note: { type: 'string' } } } },
    findings: {
      type: 'array',
      items: {
        type: 'object', additionalProperties: false, required: ['severity', 'kind', 'where', 'quote', 'problem', 'model_ref', 'question'],
        properties: {
          severity: { type: 'string', enum: ['must_fix', 'should_fix', 'consider'] },
          kind: { type: 'string', enum: ['number_mismatch', 'missing_source', 'unsupported_assumption', 'structure', 'clarity'] },
          where: { type: 'string', description: 'Section and page of the report' },
          quote: { type: 'string', description: 'The exact words or figure from the report, at most 25 words' },
          problem: { type: 'string' },
          model_ref: { type: 'string', description: 'Sheet!Cell = value from the workbook that this was compared with, or empty' },
          question: { type: 'string', description: 'A question or pointer that helps the student fix it themselves. Not replacement text.' },
        },
      },
    },
    strengths: { type: 'array', items: { type: 'string' } },
  },
};
const CO_SYSTEM = `You are a writing coach for a student's equity research report, written in the format of the CFA Institute Research Challenge. The student built the valuation in an Excel workbook; when the workbook is provided it is the source of truth for every number.

What you do
- Compare every figure in the report with the workbook: target price, current price, upside, rating, WACC, terminal growth, revenue and margin forecasts, multiples, scenario values. Report each mismatch with the report's words and the workbook cell (Sheet!Cell = value). Differences of rounding are not mismatches.
- Flag every table, chart or quoted fact with no source line under it.
- Flag forecast assumptions that are asserted without evidence from the filing, the industry or the economy.
- Check the structure against the sections you are given, and that the first page stands alone.
- Flag writing that hides the argument: a thesis with no reasons, risks with no probability or mitigation, valuation with no sensitivity or cross-check.

What you do not do
- Do not rewrite the student's sentences or supply replacement paragraphs. Each finding ends with a question or a pointer that lets them fix it themselves.
- Do not say whether the rating, target price or any assumption is right, and give no view on the stock. Whether an assumption is supported is your business; whether it is correct is the student's.
- Do not invent figures. If there is no workbook, say number checks could not be done and check internal consistency only (the same figure quoted differently in two places).

Order findings by severity: must_fix (wrong or contradictory numbers, a missing required section), should_fix (missing sources, unsupported assumptions), consider (clarity). Be specific and brief. At most 25 findings: the ones that matter most.`;

const coBox = $('#coach');
if (coBox) {
  const run = $('#co-run'), out = $('#co-out');
  const both = () => { const ok = [...report.ok(), ...model.ok()]; if (mode.get() === 'ai') estimate($('#co-est'), ok, 5000); else $('#co-est').textContent = ''; setReady(run, report.ok().length > 0); };
  const mode = modes('co-mode', { buttons: [run], onChange: () => both() });
  const report = picker({ input: $('#co-report'), list: $('#co-report-list'), accept: /\.(pdf|docx|txt|md)$/i, onChange: () => both() });
  const model = picker({ input: $('#co-model'), list: $('#co-model-list'), accept: /\.(xlsx|xlsm|xls)$/i, onChange: () => both() });
  setReady(run, false);
  const go = runner({ button: run, stop: $('#co-stop'), status: $('#co-status'), cost: $('#co-cost') });
  const SEV = { must_fix: 'Must fix', should_fix: 'Should fix', consider: 'Consider' };
  const KIND = { number_mismatch: 'Number doesn’t match the model', missing_source: 'Source missing', unsupported_assumption: 'Assumption not supported', structure: 'Structure', clarity: 'Clarity' };
  const render = (r, hadModel, why = '') => {
    const rules = r.mode === 'rules';
    out.replaceChildren(
      h('h3', {}, 'Where the draft stands'),
      h('p', {}, r.summary),
      rules ? h('p', { class: 'hw-tip' }, h('strong', {}, 'Checked by fixed rules in your browser; nothing was sent anywhere. '), 'Rules match words and numbers. A figure is only found when it sits next to its name, and a rule cannot tell a good argument from a bad one, so treat each finding as a place to look.') : '',
      hadModel ? '' : h('p', { class: 'hw-tip is-warn' }, h('strong', {}, why || 'No workbook was provided. '), 'Numbers were only checked against each other inside the report. Add your model to have each figure checked against its cell.'),
      h('h3', {}, 'Sections'),
      h('ul', { class: 'as-sections', role: 'list' }, r.sections.map((sx) => h('li', { dataset: { status: sx.status } }, h('span', { class: `as-badge is-${sx.status === 'present' ? 'ok' : sx.status === 'thin' ? 'na' : 'bad'}` }, sx.status === 'present' ? 'Present' : sx.status === 'thin' ? 'Thin' : 'Missing'), h('strong', {}, sx.section), sx.note ? h('small', {}, sx.note) : ''))),
      h('h3', {}, `${r.findings.length} finding${r.findings.length === 1 ? '' : 's'}`),
      r.findings.length ? h('ol', { class: 'as-findings', role: 'list' }, r.findings.map((f) => h('li', { dataset: { sev: f.severity } },
        h('div', { class: 'as-finding-head' }, h('span', { class: `as-badge is-${f.severity === 'must_fix' ? 'bad' : f.severity === 'should_fix' ? 'na' : 'ok'}` }, SEV[f.severity] || f.severity), h('strong', {}, KIND[f.kind] || f.kind), h('small', {}, f.where)),
        f.quote ? h('blockquote', {}, f.quote) : '',
        h('p', {}, f.problem),
        f.model_ref ? h('p', { class: 'as-ref' }, h('span', {}, 'In your model: '), h('code', {}, f.model_ref)) : '',
        f.question ? h('p', { class: 'as-q' }, f.question) : ''))) : h('p', {}, 'Nothing to flag.'),
      r.strengths?.length ? h('div', { class: 'hw-tip is-good' }, h('strong', {}, 'What already works'), h('ul', {}, r.strengths.map((sx) => h('li', {}, sx)))) : '',
      h('p', { class: 'field-hint' }, rules ? 'These rules miss things and flag some that are fine. They check form and consistency, and have no view on whether your rating is right.' : 'The coach can miss things and can be wrong. It checks form and consistency; it has no view on whether your rating is right.'));
    out.hidden = false;
    out.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  };
  run.addEventListener('click', async () => {
    const rep = report.ok()[0], mod = model.ok()[0];
    if (!rep) return;
    if (mode.get() === 'rules') {
      const st = $('#co-status');
      st.hidden = false; $('#co-cost').hidden = true;
      if (rep.kind === 'pdf') { st.dataset.state = 'error'; st.replaceChildren(h('strong', {}, 'A PDF can’t be read without a model. '), 'Pick the Word (.docx) or text version of the draft, or switch to the Claude mode.'); return; }
      try {
        const m = mod ? readModelFigures(await loadXLSX(ROOT), mod.bytes) : null;
        const usable = !!(m && m.isValuation && !m.stale);
        const why = !m ? '' : !m.isValuation ? 'This workbook is not the valuation template (it has no Summary, WACC, DCF and Inputs sheets). ' : m.stale ? 'The workbook has formulas but no calculated values: open it in Excel, save, and pick it again. ' : '';
        render(checkReport(rep.text, m), usable, why);
        st.dataset.state = 'done'; st.replaceChildren(h('strong', {}, 'Done. Nothing was sent anywhere.'));
      } catch (e) { st.dataset.state = 'error'; st.replaceChildren(h('strong', {}, e instanceof Error ? e.message : 'Something went wrong.')); }
      return;
    }
    const content = [];
    if (mod) content.push({ type: 'text', text: 'The student’s workbook. Each cell is ADDRESS=value, with its formula in braces.' }, mod.block);
    content.push({ type: 'text', text: 'The student’s draft report:' }, rep.block, { type: 'text', text: `Review the draft${mod ? ' against the workbook' : ''}. The required sections are:\n${CO_SECTIONS.map((x) => `- ${x}`).join('\n')}` });
    const res = await go((signal, note) => ask({ system: CO_SYSTEM, schema: CO_SCHEMA, effort: 'high', maxTokens: 32000, signal, messages: [{ role: 'user', content }], onThinking: note.thinking, onText: (t) => note.stage(`Writing the review… ${n0.format(t.length)} characters,`) }));
    if (res) render(res.json, !!mod);
  });
  mode.apply();
  globalThis.SI_ASSIST = { ...(globalThis.SI_ASSIST || {}), renderCoach: render };
}

// ====================================================================== 4. Practice tutor
const TU_SYSTEM = `You are a finance tutor on a learning site. The student is building a company valuation or a revenue forecasting model in Excel by following the site's guides. You quiz them so that they understand their own model.

How a session runs
- Ask one question at a time, then stop and wait for the answer.
- When a workbook is provided, ground every question in it: name the sheet and cell and quote its value ("On DCF, C38 says the terminal value is 79% of enterprise value. Why is that high, and what would lower it?"). Start with what is most worth understanding in this particular model: a check that does not read OK, a terminal growth rate close to the WACC, a terminal value above about 80% of the total, a beta far from 1, a margin that jumps between the last actual year and the first forecast, a forecast method chosen with a larger error than another.
- After the student answers: say what is right, say what is missing or wrong, give the reasoning in two or three sentences with the cells involved, then ask the next question. Raise the difficulty as they get things right; step back to the underlying idea when they don't.
- If they say they don't know, give a hint first. Explain fully only if they ask again.
- With no workbook, ask about the method itself in the same way (CAPM and WACC, free cash flow, terminal value, multiples, scenarios; decomposition, exponential smoothing, Holt-Winters, regression, forecast error).

Limits
- You teach; you do not do the work. Don't supply numbers to paste into the model or text for the report.
- No view on whether any stock is a buy or a sell, and none on whether the student's rating is right.
- If the workbook's cells show "?" for values, its formulas have no stored results: tell the student to open it in Excel, save, and attach it again.

Style: plain and direct, under 150 words a turn. Light Markdown only (bold, short lists). Write formulas as plain text.`;

const tuBox = $('#tutor');
if (tuBox) {
  const log = $('#tu-log'), input = $('#tu-input'), send = $('#tu-send'), start = $('#tu-start'), total = $('#tu-cost');
  const qz = $('#qz');
  const est = () => { if (mode.get() === 'ai') estimate($('#tu-est'), model.ok(), 600); else $('#tu-est').textContent = ''; };
  const model = picker({ input: $('#tu-model'), list: $('#tu-model-list'), accept: /\.(xlsx|xlsm|xls)$/i, onChange: () => est() });
  const mode = modes('tu-mode', { buttons: [start], onChange: (m) => { start.textContent = m === 'ai' ? 'Start a chat' : 'Start a quiz'; if (m === 'ai') qz.hidden = true; else $('#tu-chat').hidden = true; est(); } });
  setReady(start, true);

  // ---- without a key: eight templated questions, marked by formula
  async function quiz() {
    const mod = model.ok()[0];
    let m = null, note = '';
    if (mod) {
      try { m = readModelFigures(await loadXLSX(ROOT), mod.bytes); } catch { m = null; }
      if (!m?.isValuation) { note = 'This workbook is not the valuation template, so the questions use practice numbers.'; m = null; }
      else if (m.stale) { note = 'The workbook has formulas but no calculated values, so the questions use practice numbers. Open it in Excel, save, and pick it again to be asked about your own figures.'; m = null; }
    }
    const qs = buildQuiz(m, { topic: $('#tu-topic').selectedOptions[0].dataset.topic || '', count: 8, seed: (Date.now() % 100000) + 1 });
    const obs = observations(m);
    let i = 0, score = 0;
    const missed = [];
    const head = h('div', { class: 'as-quiz-head' });
    const card = h('div', { class: 'as-card' });
    qz.replaceChildren(
      note ? h('p', { class: 'hw-tip is-warn' }, note) : '',
      obs.length ? h('div', { class: 'hw-tip' }, h('strong', {}, 'Worth a look in your model before you start'), h('ul', {}, obs.map((o) => h('li', {}, h('code', {}, o.ref), ' ', o.text)))) : '',
      head, card);
    qz.hidden = false;
    const show = () => {
      const q = qs[i];
      if (!q) {
        head.textContent = '';
        card.replaceChildren(h('h3', { tabindex: '-1' }, `${score} of ${qs.length} right`),
          missed.length ? h('div', {}, h('p', {}, 'Go back over:'), h('ul', {}, missed.map((x) => h('li', {}, `${x.topicName}: ${x.hint}`)))) : h('p', {}, 'Every one right. Try a single topic, or the tutor chat for questions in your own words.'),
          h('div', { class: 'as-actions' }, h('button', { class: 'btn btn-primary', type: 'button', onclick: quiz }, 'Another set')));
        $('h3', card).focus();
        return;
      }
      head.textContent = `Question ${i + 1} of ${qs.length} · ${q.topicName} · ${q.own ? 'your numbers' : 'practice numbers'}`;
      const fb = h('div', { class: 'as-fb', role: 'status' });
      const hint = h('p', { class: 'field-hint', hidden: true }, q.hint);
      let field, done = false;
      if (q.kind === 'mc') field = h('fieldset', { class: 'as-choices' }, h('legend', { class: 'visually-hidden' }, 'Choose one'), q.choices.map((c, k) => h('label', {}, h('input', { type: 'radio', name: `qz-${i}`, value: String(k) }), h('span', {}, c))));
      else field = h('div', { class: 'field as-answer' }, h('label', { for: 'qz-in' }, `Your answer${q.unit ? ` (${q.unit})` : ''}`), h('input', { class: 'input', id: 'qz-in', type: 'text', inputmode: 'decimal', autocomplete: 'off' }));
      const check = h('button', { class: 'btn btn-primary', type: 'submit' }, 'Check');
      const next = h('button', { class: 'btn btn-primary', type: 'button', hidden: true, onclick: () => { i++; show(); } }, i === qs.length - 1 ? 'See the score' : 'Next question');
      const form = h('form', { class: 'as-q-form', autocomplete: 'off' },
        h('p', { class: 'as-prompt', tabindex: '-1' }, q.prompt),
        q.refs.length ? h('p', { class: 'field-hint' }, 'From your workbook: ', q.refs.flatMap((r, k) => [k ? ', ' : '', h('code', {}, r)])) : '',
        field, hint,
        h('div', { class: 'as-actions' }, check, h('button', { class: 'btn btn-secondary', type: 'button', onclick: () => { hint.hidden = false; } }, 'Hint'), next),
        fb);
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        if (done) return;
        const given = q.kind === 'mc' ? $('input:checked', field)?.value : $('input', field).value;
        if (given == null) { fb.replaceChildren(h('p', { class: 'as-err' }, 'Choose one of the four.')); return; }
        const res = mark(q, given);
        if (res.invalid) { fb.replaceChildren(h('p', { class: 'as-err' }, 'Type a number.')); return; }
        done = true;
        if (res.ok) score++; else missed.push(q);
        $$('input', field).forEach((x) => { x.disabled = true; });
        check.hidden = true; next.hidden = false;
        fb.dataset.ok = res.ok ? '1' : '0';
        fb.replaceChildren(h('p', {}, h('strong', {}, res.ok ? 'Right. ' : `Not quite. The answer is ${res.right}. `), q.explain), q.inModel ? h('p', { class: 'field-hint' }, q.inModel) : '');
        next.focus();
      });
      card.replaceChildren(form);
      if (i > 0) $('.as-prompt', card).focus();
    };
    show();
    qz.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }

  let messages = [], spent = 0, ctl = null, busy = false;
  const setBusy = (b) => { busy = b; [send, start].forEach((x) => { x.dataset.busy = b ? '1' : '0'; }); $('#tu-stop').hidden = !b; paintKey(); };
  const bubble = (who, node) => { const el = h('div', { class: `as-msg is-${who}` }, h('span', { class: 'as-who' }, who === 'you' ? 'You' : 'Tutor'), h('div', { class: 'as-msg-body' }, node)); log.append(el); log.scrollTop = log.scrollHeight; return $('.as-msg-body', el); };
  $('#tu-stop').addEventListener('click', () => ctl?.abort());

  async function turn(userContent, shown) {
    if (busy) return;
    bubble('you', shown);
    messages.push({ role: 'user', content: userContent });
    const body = bubble('tutor', h('p', { class: 'as-wait' }, 'Thinking…'));
    setBusy(true);
    ctl = new AbortController();
    $('#tu-chat').hidden = false;
    try {
      const res = await ask({ system: TU_SYSTEM, messages, effort: 'low', maxTokens: 8000, cache: true, signal: ctl.signal, onText: (t) => { body.replaceChildren(markdown(t)); log.scrollTop = log.scrollHeight; } });
      messages.push({ role: 'assistant', content: echoContent(res.blocks) });
      body.replaceChildren(markdown(res.text));
      spent += costOf(res.usage).usd;
      total.textContent = `This session so far: ${money(spent)} on your Anthropic account.`;
      total.hidden = false;
    } catch (e) {
      messages.pop();
      body.replaceChildren(h('p', { class: 'as-err' }, e instanceof Error ? e.message : 'Something went wrong.'));
    } finally { setBusy(false); input.focus(); }
  }
  start.addEventListener('click', () => {
    if (mode.get() === 'rules') { quiz(); return; }
    qz.hidden = true;
    const mod = model.ok()[0], topic = $('#tu-topic').value, label = $('#tu-topic').selectedOptions[0].textContent;
    messages = []; spent = 0; log.replaceChildren(); total.hidden = true;
    const ask1 = `Quiz me${topic ? ` on ${topic}` : ''}. ${mod ? 'Use my workbook.' : 'I have not attached a workbook.'}`;
    const content = mod ? [{ type: 'text', text: 'My workbook. Each cell is ADDRESS=value, with its formula in braces.' }, mod.block, { type: 'text', text: ask1 }] : [{ type: 'text', text: ask1 }];
    turn(content, `Quiz me: ${label}${mod ? ` (using ${mod.name})` : ''}`);
  });
  const submit = () => { const t = input.value.trim(); if (!t || busy || !messages.length) return; input.value = ''; turn([{ type: 'text', text: t }], t); };
  send.addEventListener('click', submit);
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); submit(); } });
  mode.apply();
}

paintKey();
