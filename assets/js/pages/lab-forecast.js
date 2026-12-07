// lab-forecast.js — the S&P 500 Forecast Lab (learn/labs/forecast/). Eleven simple forecasting methods, each given
// only what was known at the end of a year, forecast the next year's return; the page scores them against what
// happened, lets the visitor tune them on one stretch of years, and keeps a second stretch shut until asked for.
// Every sentence that states a result is built from the numbers on the page. Nothing is sent anywhere.
import { initSite } from '../core/site.js?v=44';
import { $, h } from '../core/dom.js?v=44';
import * as F from '../core/format.js?v=44';
import * as S from '../core/stats.js?v=44';
import { lineChart, histogramChart, tableTwin } from '../core/charts.js?v=44';
import { verdict } from '../core/ui.js?v=44';
import * as L from '../core/forecast-lab.js?v=44';

initSite();

const FIRST = 1950; // first year scored: every method has at least 38 years behind it by then
const state = { data: null, rows: null, dividends: false, origin: 2024, revealed: false, method: 'cape', params: {}, split: 2000, open: false, looks: [] };
const sp = (v, d = 1) => (Number.isFinite(v) ? `${v > 0 ? '+' : ''}${F.pct(v, d)}` : '—');
const pts = (v, d = 1) => (Number.isFinite(v) ? `${F.num(v * 100, d)} pts` : '—');
const range = (lo, hi) => (lo == null ? '—' : `${sp(lo, 0)} to ${sp(hi, 0)}`);
const lastFull = () => state.rows.filter((r) => !r.partial).at(-1);
const part = () => (state.rows.at(-1).partial ? state.rows.at(-1) : null);
const tuneSpan = () => ({ from: FIRST, to: state.split - 1 });
const testSpan = () => ({ from: state.split, to: lastFull().year });
const defaults = () => Object.fromEntries(L.METHODS.map((m) => [m.id, L.defaultParams(m)]));
const signature = () => JSON.stringify([state.split, state.dividends, state.params]);
const what = () => (state.dividends ? 'total return (price change plus dividends)' : 'price return');
const monthName = (ym) => `${['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][+ym.slice(5) - 1]} ${ym.slice(0, 4)}`;

function table(caption, columns, rows, { cls = '' } = {}) {
  return h('div', { class: 'table-scroll', tabindex: '0', role: 'group', 'aria-label': caption },
    h('table', { class: `data-table ${cls}` },
      h('caption', { class: 'visually-hidden' }, caption),
      h('thead', {}, h('tr', {}, columns.map((c) => h('th', { scope: 'col', class: c.num ? 'is-num' : '' }, c.label)))),
      h('tbody', {}, rows.map((r) => h('tr', { class: r.cls || '' }, r.cells.map((v, k) => (k === 0 ? h('th', { scope: 'row' }, v) : h('td', { class: [columns[k].num ? 'is-num' : '', r.tone?.[k] || ''].join(' ').trim() }, v))))))));
}
const tone = (v) => (v > 0 ? 'is-pos' : v < 0 ? 'is-neg' : '');
// the benchmark is the long-run average with its default settings; a tuned copy of it is scored like any other method
const isBench = (r) => r.id === 'mean' && JSON.stringify({ ...L.defaultParams(L.methodById('mean')), ...r.params }) === JSON.stringify(L.defaultParams(L.methodById('mean')));

// ---------------------------------------------------------------- 1. the data
function renderData() {
  const { rows, data } = state, lf = lastFull(), pt = part();
  const d = L.describeReturns(rows, { from: FIRST });
  $('#fl-stats').replaceChildren(
    ...[[`${lf.year}`, sp(lf.ret)], [`Average year, ${FIRST}–${lf.year}`, sp(d.mean)], ['Typical distance from that average', pts(d.sd)], ['Years that ended higher', F.pct(d.up, 0)],
      ...(pt ? [[`${pt.year} so far (${pt.months} months)`, sp(pt.ret)]] : [])]
      .map(([k, v]) => h('div', { class: 'stat' }, h('dt', {}, k), h('dd', {}, v))));
  const level = $('#fl-level'); level.replaceChildren();
  lineChart(level, { xs: rows.map((r) => r.year), series: [{ name: 'S&P 500', values: rows.map((r) => Math.log10(r.price)), cls: 'm-s1' }],
    xFormat: (v) => String(Math.round(v)), yFormat: (v) => F.int(10 ** v), yLabel: 'Index level (each step up is the same % rise)', label: `S&P 500 index level at each year end, ${rows[0].year} to ${rows.at(-1).year}, on a ratio scale`, endLabels: false, height: 280 });
  const scored = rows.filter((r) => !r.partial && r.year >= FIRST);
  const hist = $('#fl-hist'); hist.replaceChildren();
  const edges = []; for (let e = -0.45; e <= 0.4501; e += 0.05) edges.push(Math.round(e * 100) / 100);
  histogramChart(hist, { bins: S.histogram(scored.map((r) => r.ret), 30, { edges }).bins, format: (v) => F.pct(v, 0), xLabel: `Yearly ${state.dividends ? 'total' : 'price'} return`, height: 230,
    label: `How often each size of yearly return happened, ${FIRST} to ${lf.year}`, markers: [{ x: lf.ret, label: String(lf.year) }] });
  tableTwin(hist, { caption: 'Yearly returns', columns: [{ label: 'Year' }, { label: 'December average', num: true }, { label: 'Return', num: true }, { label: 'CAPE', num: true }, { label: 'Dividend yield', num: true }, { label: 'Bond yield', num: true }],
    rows: scored.slice().reverse().map((r) => [String(r.year), F.num(r.price, 2), sp(r.ret), F.num(r.x.cape, 1), F.pct(r.x.dy, 2), F.pct(r.x.rate, 2)]) });
  const c = data.closes, ci = (m) => c.close[c.months.indexOf(m)];
  const a = ci(`${lf.year}-12`), b = ci(`${lf.year - 1}-12`);
  const price = L.annualRows(data).find((r) => r.year === lf.year).ret;
  $('#fl-source').replaceChildren(
    h('p', {}, h('strong', {}, 'Source. '), `${data.source}, captured ${data.captured}. The file runs from ${monthName(data.months[0])} to ${monthName(data.months.at(-1))}.`),
    h('p', {}, h('strong', {}, 'What a “year” is here. '), 'Shiller’s monthly price is the average of the daily closes in that month, so a year’s return on this page is the change from one December average to the next. ',
      a && b ? `That is close to, but not the same as, the figure quoted in the news: by the last close of each December (${c.source.split(',')[0]}), ${lf.year} was ${sp(a / b - 1)}; by December averages it was ${sp(price)}.` : '',
      ' Averages were chosen on purpose: the same definition is available back to 1871.'),
    h('p', {}, h('strong', {}, 'Returns counted. '), `The page is showing ${what()}. `, state.dividends ? 'Dividends for the newest months are not published yet, so the last known rate is carried forward.' : 'Tick the box above to add dividends.'));
}

// ---------------------------------------------------------------- 2. one forecast
function renderOne() {
  const { rows } = state, lf = lastFull(), pt = part();
  const sel = $('#fl-origin');
  if (!sel.options.length) {
    for (let y = lf.year; y >= FIRST - 1; y--) sel.append(h('option', { value: y }, `${y}, to forecast ${y + 1}`));
    sel.value = String(Math.min(state.origin, lf.year));
  }
  state.origin = +sel.value;
  const o = rows.findIndex((r) => r.year === state.origin), target = rows[o + 1];
  const isPart = !!target?.partial;
  const items = L.METHODS.map((m) => {
    const w = L.walk(m, {}, rows).find((d) => d.origin === state.origin);
    return { m, f: w?.f, lo: w?.lo, hi: w?.hi, miss: w && target ? w.f - target.ret : null };
  }).filter((x) => Number.isFinite(x.f));
  $('#fl-one-brief').textContent = `It is the end of ${state.origin}. The S&P 500’s December average is ${F.num(rows[o].price, 2)}, the year just ended was ${sp(rows[o].ret)}, CAPE is ${F.num(rows[o].x.cape, 1)}, the dividend yield ${F.pct(rows[o].x.dy, 1)} and the long bond yields ${F.pct(rows[o].x.rate, 1)}. Each method below sees nothing later than this.`;
  const cols = [{ label: 'Method' }, { label: 'Its idea' }, { label: `Forecast for ${state.origin + 1}`, num: true }, { label: 'Range it would give (4 years in 5)', num: true }];
  if (state.revealed) cols.push({ label: isPart ? `${target.year} so far` : `What ${target.year} did`, num: true }, { label: 'Miss', num: true });
  const best = state.revealed ? items.reduce((a, b) => (Math.abs(b.miss) < Math.abs(a.miss) ? b : a)) : null;
  $('#fl-one-table').replaceChildren(table(`Forecasts for ${state.origin + 1} made at the end of ${state.origin}`, cols, items.map((x) => ({
    cls: best === x ? 'is-strong' : '',
    cells: [x.m.name, x.m.idea, sp(x.f), range(x.lo, x.hi), ...(state.revealed ? [sp(target.ret), `${pts(Math.abs(x.miss))} ${x.miss > 0 ? 'too high' : 'too low'}`] : [])],
  })), { cls: 'fl-wrap' }));
  const btn = $('#fl-reveal');
  btn.hidden = state.revealed; btn.textContent = isPart ? `Show ${target.year} so far` : `Show what ${state.origin + 1} did`;
  const out = $('#fl-one-verdict'); out.replaceChildren();
  if (state.revealed) {
    const hist = L.leaderboard(rows, {}, { from: FIRST, to: state.origin });
    const rank = hist.table.find((r) => r.id === best.m.id)?.rank;
    const inside = items.filter((x) => x.lo != null && target.ret >= x.lo && target.ret <= x.hi).length;
    const ranged = items.filter((x) => x.lo != null).length;
    out.append(verdict(isPart ? 'warn' : 'good', isPart ? `${target.year} is not over.` : `${target.year}: ${sp(target.ret)}.`,
      `${isPart ? `After ${target.months} months it stands at ${sp(target.ret)}. Closest so far` : 'Closest'}: “${best.m.name}”, ${pts(Math.abs(best.miss))} away. ${inside} of ${ranged} ranges ${isPart ? 'contain it so far' : 'contained it'}.`));
    if (rank && hist.table.length > 1 && state.origin > FIRST + 9) {
      out.append(h('p', { class: 'note' }, `Being closest in one year says little. Scored on every year from ${FIRST} to ${state.origin}, “${best.m.name}” ranked ${rank} of ${hist.table.length}. Try another year in the list: the winner keeps changing. One year is a single draw from a wide distribution, so a method can be right by luck and wrong by luck. That is why the next section repeats this exercise for every year.`));
    }
    const fit = L.fitted('cape', {}, rows, o);
    if (fit) {
      out.append(h('details', { class: 'table-twin' }, h('summary', {}, 'Show the working for “Valuation (CAPE)”'),
        h('p', { class: 'note' }, `Fitted on ${fit.n} pairs (CAPE at the end of a year, the next year’s return), all dated ${state.origin} or earlier: next year’s return = ${F.pct(fit.beta[0], 1)} ${fit.beta[1] < 0 ? '−' : '+'} ${F.pct(Math.abs(fit.beta[1]), 1)} × ln(CAPE). With CAPE at ${F.num(rows[o].x.cape, 1)}, ln(CAPE) is ${F.num(Math.log(rows[o].x.cape), 2)}, which gives ${sp(L.predict('cape', {}, rows, o))}. The line explains ${F.pct(fit.r2, 1)} of the year-to-year variation in the years it was fitted on, which is the honest measure of how weak a one-year signal valuation is.`)));
    }
  }
}

// ---------------------------------------------------------------- 3. every year
function boardRows(lb, { showSettings = false, compare = null } = {}) {
  return lb.table.map((r) => {
    const m = L.methodById(r.id), sc = r.score, c = compare?.table.find((x) => x.id === r.id);
    const delta = c ? sc.rmse - c.score.rmse : null;
    return { cls: r.id === 'mean' ? 'is-picked' : '', tone: { [showSettings ? 4 : 3]: isBench(r) ? '' : tone(sc.skill) },
      cells: [String(r.rank), m.name, ...(showSettings ? [L.paramText(m, r.params) || 'nothing to set'] : []), pts(sc.rmse),
        isBench(r) ? 'benchmark' : sp(sc.skill, 0), pts(sc.mae), `${pts(Math.abs(sc.bias))} ${sc.bias > 0.0005 ? 'high' : sc.bias < -0.0005 ? 'low' : ''}`,
        sc.hit == null ? 'no call' : F.pct(sc.hit, 0), sc.cover == null ? '—' : F.pct(sc.cover, 0),
        ...(compare ? [Math.abs(delta) < 5e-5 ? 'same' : `${delta < 0 ? '−' : '+'}${pts(Math.abs(delta), 2)}`] : [])] };
  });
}
const boardCols = ({ showSettings = false, compare = false } = {}) => [{ label: '#' }, { label: 'Method' }, ...(showSettings ? [{ label: 'Settings' }] : []), { label: 'Typical miss (RMSE)', num: true }, { label: 'Skill vs average', num: true }, { label: 'Average miss', num: true }, { label: 'Leans', num: true }, { label: 'Direction right', num: true }, { label: 'Range held', num: true }, ...(compare ? [{ label: 'Miss vs default settings', num: true }] : [])];

function renderBacktest() {
  const { rows } = state, span = tuneSpan(), lf = lastFull();
  const sel = $('#fl-method');
  if (!sel.options.length) { L.METHODS.forEach((m) => sel.append(h('option', { value: m.id }, m.name))); sel.value = state.method; }
  state.method = sel.value;
  const m = L.methodById(state.method);
  const to = state.open ? lf.year : span.to;
  const w = L.walk(m, state.params[m.id], rows).filter((d) => d.year >= FIRST && d.year <= to && !d.partial && !d.future);
  const chart = $('#fl-walk'); chart.replaceChildren();
  lineChart(chart, { xs: w.map((d) => d.year), series: [{ name: 'What happened', values: w.map((d) => d.a), cls: 'm-s1' }, { name: 'Forecast a year earlier', values: w.map((d) => d.f), cls: 'm-s2' }],
    band: { lo: w.map((d) => d.lo), hi: w.map((d) => d.hi), cls: 'm-s2', label: 'range' }, xFormat: (v) => String(Math.round(v)), yFormat: (v) => F.pct(v, 0), endLabels: false, height: 300,
    highlightX: state.open ? state.split - 0.5 : undefined,
    label: `${m.name}: the forecast made a year ahead, its range, and the return that followed, ${FIRST} to ${to}` });
  tableTwin(chart, { caption: `${m.name}, year by year`, columns: [{ label: 'Year' }, { label: 'Forecast', num: true }, { label: 'Range', num: true }, { label: 'Actual', num: true }, { label: 'Miss', num: true }],
    rows: w.slice().reverse().map((d) => [String(d.year), sp(d.f), range(d.lo, d.hi), sp(d.a), sp(d.f - d.a)]) });
  $('#fl-walk-note').textContent = `${m.how} ${L.paramText(m, state.params[m.id]) ? `Settings now: ${L.paramText(m, state.params[m.id])}.` : ''} ${state.open ? `The line marks ${state.split}, where the test years begin.` : `Only the tuning years (${span.from}–${span.to}) are drawn. The later years stay shut until you open them in “The final exam”.`}`;
  const lb = L.leaderboard(rows, defaults(), span);
  $('#fl-board').replaceChildren(table(`Every method with its default settings, scored on ${span.from} to ${span.to}`, boardCols(), boardRows(lb)));
  const d = L.describeReturns(rows, span);
  const beat = lb.table.filter((r) => r.id !== 'mean' && r.score.skill > 0);
  const top = lb.table[0], bottom = lb.table.at(-1), avg = lb.table.find((r) => r.id === 'mean');
  $('#fl-board-verdict').replaceChildren(
    verdict(beat.length ? 'warn' : 'good', `${beat.length} of ${lb.table.length - 1} beat the plain average on these ${avg.score.n} years.`,
      `The yearly return itself sat ${pts(d.sd)} from its average in a typical year. The best method here (“${top.name}”) missed by ${pts(top.score.rmse)}, the worst (“${bottom.name}”) by ${pts(bottom.score.rmse)}, and the average by ${pts(avg.score.rmse)}. No method removes more than a sliver of the uncertainty: a one-year forecast of the index is mostly a statement about its range.`),
    h('p', { class: 'note' }, `“Direction right” looks impressive until you compare it with doing nothing clever: the index rose in ${F.pct(d.up, 0)} of these years, so a method that says “up” every year scores exactly that.`));
}

// ---------------------------------------------------------------- 4. improve
function renderKnobs() {
  const body = L.METHODS.map((m) => h('tr', {},
    h('th', { scope: 'row' }, m.name),
    h('td', {}, m.params.length ? h('div', { class: 'fl-knobs' }, m.params.map((p) => {
      const id = `fl-k-${m.id}-${p.id}`;
      const sel = h('select', { class: 'select', id, onchange: (e) => { state.params[m.id][p.id] = p.values[+e.target.value]; changed(); } },
        p.values.map((v, i) => h('option', { value: i }, p.show(v))));
      sel.value = String(p.values.indexOf(state.params[m.id][p.id]));
      return h('div', { class: 'field' }, h('label', { for: id }, p.label), sel);
    })) : h('span', { class: 'muted' }, 'Nothing to set'))));
  $('#fl-knobs').replaceChildren(h('div', { class: 'table-scroll' }, h('table', { class: 'data-table fl-knob-table' }, h('caption', { class: 'visually-hidden' }, 'Settings for each method'),
    h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, 'Method'), h('th', { scope: 'col' }, 'Settings'))), h('tbody', {}, body))));
}
function renderImprove() {
  const { rows } = state, span = tuneSpan();
  $('#fl-split-note').textContent = `Tuning years: ${span.from}–${span.to} (${span.to - span.from + 1} forecasts). Test years: ${testSpan().from}–${testSpan().to} (${testSpan().to - testSpan().from + 1} forecasts), kept shut.`;
  const lb = L.leaderboard(rows, state.params, span), base = L.leaderboard(rows, defaults(), span);
  $('#fl-tuned').replaceChildren(table(`Every method with your settings, scored on the tuning years ${span.from} to ${span.to}`, boardCols({ showSettings: true, compare: true }), boardRows(lb, { showSettings: true, compare: base })));
  const better = lb.table.filter((r) => r.score.rmse < base.table.find((x) => x.id === r.id).score.rmse - 5e-5).length;
  const isDefault = JSON.stringify(state.params) === JSON.stringify(defaults());
  $('#fl-tuned-note').textContent = isDefault ? 'These are the default settings. Change one, or let the page try every combination.'
    : `Your settings lower the tuning-years miss for ${better} of ${lb.table.length} methods. That was guaranteed for any method you tuned: you picked the settings because they scored best on exactly these years. Whether the gain is real is a question only years the settings have never seen can answer.`;
}

// ---------------------------------------------------------------- 5. the final exam
function renderTest() {
  const { rows } = state, tu = tuneSpan(), te = testSpan();
  const box = $('#fl-test'), btn = $('#fl-open');
  btn.textContent = state.looks.length ? `Open the test years again with this setup (${te.from}–${te.to})` : `Open the test years (${te.from}–${te.to})`;
  btn.hidden = state.open;
  $('#fl-looks').textContent = state.looks.length ? `Looks at the test years so far: ${state.looks.length}.` : 'You have not looked at the test years yet.';
  box.replaceChildren();
  if (!state.open) {
    if (state.looks.length) box.append(h('p', { class: 'note' }, 'You changed the setup, so the results are hidden again. Opening them now is another look.'));
    return;
  }
  const a = L.leaderboard(rows, state.params, tu), b = L.leaderboard(rows, state.params, te), d = L.leaderboard(rows, defaults(), te);
  const get = (lb, id) => lb.table.find((r) => r.id === id);
  const cols = [{ label: 'Method' }, { label: 'Settings' }, { label: 'Tuning rank', num: true }, { label: 'Tuning miss', num: true }, { label: 'Test rank', num: true }, { label: 'Test miss', num: true }, { label: 'Test skill vs average', num: true }, { label: 'Test miss with default settings', num: true }, { label: 'Range held in test', num: true }];
  box.append(table(`Tuning years ${tu.from} to ${tu.to} against test years ${te.from} to ${te.to}`, cols, b.table.map((r) => {
    const m = L.methodById(r.id), x = get(a, r.id), dv = get(d, r.id);
    return { cls: r.id === 'mean' ? 'is-picked' : '', tone: { 6: isBench(r) ? '' : tone(r.score.skill) },
      cells: [m.name, L.paramText(m, r.params) || 'nothing to set', String(x.rank), pts(x.score.rmse), String(r.rank), pts(r.score.rmse), isBench(r) ? 'benchmark' : sp(r.score.skill, 0), pts(dv.score.rmse), r.score.cover == null ? '—' : F.pct(r.score.cover, 0)] };
  })));
  const champ = a.table[0], champTest = get(b, champ.id);
  const rivals = b.table.filter((r) => !isBench(r)), beat = rivals.filter((r) => r.score.skill > 0);
  const tunedIds = L.METHODS.filter((m) => JSON.stringify(state.params[m.id]) !== JSON.stringify(L.defaultParams(m))).map((m) => m.id);
  const helped = tunedIds.filter((id) => get(b, id).score.rmse < get(d, id).score.rmse - 5e-5);
  const covers = b.table.filter((r) => r.score.cover != null).map((r) => r.score.cover);
  box.append(
    verdict(champTest.rank === 1 ? 'good' : 'warn', `The tuning-years winner, “${champ.name}”, came ${champTest.rank} of ${b.table.length} on the test years.`,
      `Its typical miss went from ${pts(champ.score.rmse)} to ${pts(champTest.score.rmse)}. ${beat.length ? `${beat.length} of ${rivals.length} methods beat the plain average (all history, no tuning) on the test years${beat.length <= 3 ? ` (${beat.map((r) => `“${r.name}” by ${sp(r.score.skill, 0)} of squared error`).join(', ')})` : ''}.` : 'No method beat the plain average (all history, no tuning) on the test years.'}`),
    tunedIds.length ? verdict(helped.length > tunedIds.length / 2 ? 'good' : 'warn', `Your changed settings helped ${helped.length} of ${tunedIds.length} methods on years they had never seen.`,
      'Compare “Test miss” with “Test miss with default settings”. Where tuning made the test worse, the settings had fitted the noise of the tuning years.')
      : h('p', { class: 'note' }, 'You opened the test with default settings, so there is no tuning to judge. Go back, tune, and open it again to see how much of a tuning gain survives.'),
    h('p', { class: 'note' }, `What did hold up is the range. The ranges were meant to contain the outcome in 4 years of 5 (80%); on the test years they held between ${F.pct(Math.min(...covers), 0)} and ${F.pct(Math.max(...covers), 0)} of the time, depending on the method. With only ${te.to - te.from + 1} test years, one year is worth about ${F.pct(1 / (te.to - te.from + 1), 0)}, so read those shares loosely.`));
  if (state.looks.length > 1) {
    box.append(verdict('bad', `This is look number ${state.looks.length}.`,
      `You have now scored ${state.looks.length} different setups on the test years. If you keep the best of them, the test years have become tuning years and the score is flattering in the same way the tuning score was. Nothing on this page can undo that. The only clean test left is the future, which is the next section.`));
  }
}

// ---------------------------------------------------------------- 6. the open forecasts
function renderNext() {
  const { rows } = state, lf = lastFull(), pt = part();
  const cols = [{ label: 'Method' }, { label: `Forecast for ${lf.year + 1}, made at the end of ${lf.year}`, num: true }, { label: 'Range', num: true }];
  if (pt) cols.push({ label: `${pt.year} so far`, num: true }, { label: `Forecast for ${pt.year + 1}, provisional`, num: true }, { label: 'Range', num: true });
  const items = L.METHODS.map((m) => {
    const w = L.walk(m, state.params[m.id], rows);
    return { m, cur: w.find((d) => d.origin === lf.year), next: pt ? w.at(-1) : null };
  });
  $('#fl-next').replaceChildren(table('Forecasts that cannot be scored yet', cols, items.map(({ m, cur, next }) => ({
    cls: m.id === 'mean' ? 'is-picked' : '',
    cells: [m.name, sp(cur.f), range(cur.lo, cur.hi), ...(pt ? [sp(pt.ret), sp(next.f), range(next.lo, next.hi)] : [])],
  }))));
  const out = $('#fl-next-verdict'); out.replaceChildren();
  const avg = items.find((x) => x.m.id === 'mean'), fut = pt ? avg.next : avg.cur, basePrice = (pt || lf).price;
  const fs = items.map((x) => (pt ? x.next.f : x.cur.f));
  out.append(
    verdict('warn', `For ${fut.year}, the methods say anything from ${sp(Math.min(...fs))} to ${sp(Math.max(...fs))}.`,
      `The plain average says ${sp(fut.f)}, with a 4-in-5 range of ${range(fut.lo, fut.hi)}. From the latest monthly average of ${F.num(basePrice, 0)} that is an index anywhere between about ${F.int(Math.round(basePrice * (1 + fut.lo) / 50) * 50)} and ${F.int(Math.round(basePrice * (1 + fut.hi) / 50) * 50)} a year on, and one year in five should land outside even that.`),
    h('p', { class: 'note' }, pt ? `“Provisional” because ${pt.year} is not finished: the forecast for ${pt.year + 1} uses data to ${monthName(pt.month)} and will move when December is in. Rebuild the data file to roll the lab forward (see “How it is built”).` : `Rebuild the data file after December to roll the lab forward (see “How it is built”).`),
    h('p', { class: 'note' }, h('strong', {}, 'This is a lesson, not advice. '), 'Nothing here is a recommendation to buy or sell anything. The lab exists to show how wide honest uncertainty is and how easily a backtest flatters a method.'));
}

// ---------------------------------------------------------------- wiring
function changed() { state.open = false; renderBacktest(); renderImprove(); renderTest(); renderNext(); }
function renderAll() {
  state.rows = L.annualRows(state.data, { dividends: state.dividends });
  renderData(); renderOne(); renderKnobs(); changed();
}

async function start() {
  const status = $('#fl-status');
  try {
    state.data = await (await fetch('../../../assets/data/sp500-lab.json')).json();
  } catch (e) {
    status.replaceChildren(verdict('bad', 'The data file did not load.', 'Check your connection and reload the page.'));
    return;
  }
  status.replaceChildren();
  state.params = defaults();
  $('#fl-div').addEventListener('change', (e) => { state.dividends = e.target.checked; state.revealed = false; renderAll(); });
  $('#fl-origin').addEventListener('change', () => { state.revealed = false; renderOne(); });
  $('#fl-reveal').addEventListener('click', () => { state.revealed = true; renderOne(); $('#fl-one-verdict').focus(); });
  $('#fl-method').addEventListener('change', renderBacktest);
  $('#fl-split').addEventListener('change', (e) => { state.split = +e.target.value; changed(); });
  $('#fl-tune').addEventListener('click', () => {
    const span = tuneSpan();
    L.METHODS.forEach((m) => { state.params[m.id] = { ...L.defaultParams(m), ...L.tune(m, state.rows, span).params }; });
    renderKnobs(); changed();
    $('#fl-tune-status').textContent = `Tried ${L.METHODS.reduce((n, m) => n + L.paramGrid(m).length, 0)} combinations and kept, for each method, the one with the smallest miss on ${span.from}–${span.to}.`;
  });
  $('#fl-reset').addEventListener('click', () => { state.params = defaults(); renderKnobs(); changed(); $('#fl-tune-status').textContent = 'Back to the default settings.'; });
  $('#fl-open').addEventListener('click', () => {
    const sig = signature();
    if (!state.looks.includes(sig)) state.looks.push(sig);
    state.open = true; renderBacktest(); renderTest(); $('#fl-test').focus();
  });
  document.body.dataset.ready = 'true';
  renderAll();
}
start();
