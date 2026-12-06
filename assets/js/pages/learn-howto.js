// learn-howto.js — Learn › Valuation model and Forecasting model: step-by-step guides that sit beside a downloadable
// Excel template. The page adds a progress tracker (kept in this browser), a screenshot viewer, copy buttons for the
// formulas, and two small live versions of the template's arithmetic: the DCF (valuation page) and Holt-Winters
// smoothing (forecasting page). The numbers match the workbook's; nothing is sent anywhere.
import { initSite } from '../core/site.js?v=39';
import { $, $$, h, s, store, copyText } from '../core/dom.js?v=39';

initSite();
const page = document.body.dataset.howto || 'howto';
const KEY = `si:howto:${page}`;
const n0 = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });
const usd = (x) => (x < 0 ? '−$' : '$') + new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(Math.abs(x));
const pct = (x, d = 1) => (x < 0 ? '−' : '') + (Math.abs(x) * 100).toFixed(d) + '%';

// ------------------------------------------------------------------ progress through the steps
const steps = $$('.page--howto section.tool[id]');
const done = new Set(store.get(KEY, []));
const bar = $('.hw-progress-bar span');
const label = $('.hw-progress strong');
function paint() {
  const k = steps.filter((st) => done.has(st.id)).length;
  if (bar) bar.style.width = `${(100 * k) / Math.max(1, steps.length)}%`;
  if (label) label.textContent = `${k} of ${steps.length} steps done`;
}
steps.forEach((st) => {
  const box = h('input', { type: 'checkbox' });
  box.checked = done.has(st.id);
  box.addEventListener('change', () => {
    box.checked ? done.add(st.id) : done.delete(st.id);
    store.set(KEY, [...done]);
    paint();
  });
  const head = $('.tool-head h2', st);
  st.querySelector('.hw-body')?.append(h('label', { class: 'hw-done' }, box, `I’ve done this step${head ? '' : ''}`));
});
paint();

// ------------------------------------------------------------------ screenshot viewer
const dlg = h('dialog', { class: 'hw-dialog', 'aria-label': 'Screenshot' });
const big = h('img', { alt: '' });
const cap = h('span');
const close = h('button', { class: 'btn btn-secondary', type: 'submit', value: 'close' }, 'Close');
dlg.append(big, h('form', { method: 'dialog' }, cap, close));
document.body.append(dlg);
$$('.hw-shot').forEach((fig) => {
  const img = $('img', fig);
  if (!img) return;
  const btn = h('button', { type: 'button', 'aria-label': `Enlarge: ${img.alt}` });
  const frame = img.closest('.hw-frame');
  frame.replaceWith(btn);
  btn.append(frame);
  btn.addEventListener('click', () => {
    big.src = img.currentSrc || img.src;
    big.alt = img.alt;
    cap.textContent = $('figcaption', fig)?.textContent?.trim().slice(0, 160) || img.alt;
    if (typeof dlg.showModal === 'function') dlg.showModal(); else window.open(big.src, '_blank', 'noopener');
  });
});
dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });

// ------------------------------------------------------------------ copy buttons on formulas
$$('.hw-fx').forEach((pre) => {
  const b = h('button', { class: 'hw-copy', type: 'button' }, 'Copy');
  b.addEventListener('click', async () => {
    const text = [...pre.childNodes].filter((n) => n !== b).map((n) => n.textContent).join('').trim();
    await copyText(text);
    b.textContent = 'Copied';
    setTimeout(() => { b.textContent = 'Copy'; }, 1400);
  });
  pre.append(b);
});

// ------------------------------------------------------------------ a small chart helper
function lineChart(svg, series, { w = 640, hgt = 260, labels = [], band = null, yFmt = (v) => n0.format(v) } = {}) {
  svg.replaceChildren();
  svg.setAttribute('viewBox', `0 0 ${w} ${hgt}`);
  const L = 56, R = 12, T = 12, B = 26;
  const all = series.flatMap((sr) => sr.data.filter(Number.isFinite)).concat(band ? band.flatMap((b) => b.filter(Number.isFinite)) : []);
  let lo = Math.min(...all), hi = Math.max(...all);
  const pad = (hi - lo) * 0.08 || 1; lo -= pad; hi += pad;
  const n = Math.max(...series.map((sr) => sr.data.length));
  const x = (i) => L + ((w - L - R) * i) / Math.max(1, n - 1);
  const y = (v) => T + (hgt - T - B) * (1 - (v - lo) / (hi - lo));
  for (let k = 0; k <= 4; k++) {
    const v = lo + ((hi - lo) * k) / 4;
    svg.append(s('line', { class: 'gl', x1: L, x2: w - R, y1: y(v), y2: y(v) }), s('text', { x: L - 6, y: y(v) + 4, 'text-anchor': 'end' }, yFmt(v)));
  }
  labels.forEach((t, i) => { if (t) svg.append(s('text', { x: x(i), y: hgt - 8, 'text-anchor': 'middle' }, t)); });
  if (band) {
    const [loB, hiB] = band;
    const idx = loB.map((v, i) => (Number.isFinite(v) ? i : -1)).filter((i) => i >= 0);
    if (idx.length) {
      const d = idx.map((i, k) => `${k ? 'L' : 'M'}${x(i)},${y(hiB[i])}`).join('') + idx.slice().reverse().map((i) => `L${x(i)},${y(loB[i])}`).join('') + 'Z';
      svg.append(s('path', { class: 'band', d }));
    }
  }
  series.forEach((sr) => {
    let d = '', pen = false;
    sr.data.forEach((v, i) => { if (Number.isFinite(v)) { d += `${pen ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`; pen = true; } else pen = false; });
    svg.append(s('path', { class: sr.cls, d }));
  });
}

// ------------------------------------------------------------------ valuation page: the DCF in a few lines
const dcfBox = $('#hw-dcf-try');
if (dcfBox) {
  // From the template (Costco, base case): FCFF FY2027–31, balance sheet at FY2026 end, stub to the price date.
  const FCFF = [6197.95, 6636.28, 7192.28, 7751.86, 8101.50];
  const DEBT = 6162, CASH = 21301, SHARES = 444.427, STUB = 96 / 365, PRICE = 1105.04, EBITDA31 = 20081;
  const w = $('#try-wacc'), g = $('#try-g');
  const out = { price: $('#try-price'), up: $('#try-up'), tv: $('#try-tv'), mult: $('#try-mult'), impl: $('#try-impl') };
  const chart = $('#try-chart');
  const value = (wacc, gr) => {
    const pv = FCFF.map((f, i) => f / (1 + wacc) ** (i + 1));
    const tv = (FCFF[4] * (1 + gr)) / (wacc - gr);
    const pvTv = tv / (1 + wacc) ** 5;
    const evFye = pv.reduce((a, b) => a + b, 0) + pvTv;
    const ev = evFye * (1 + wacc) ** STUB;
    return { pv, tv, pvTv, evFye, ev, price: (ev - DEBT + CASH) / SHARES };
  };
  const implied = (wacc) => { // growth that makes value = price, by bisection
    let a = -0.05, b = wacc - 0.0005;
    for (let k = 0; k < 80; k++) { const m = (a + b) / 2; (value(wacc, m).price < PRICE ? (a = m) : (b = m)); }
    return (a + b) / 2;
  };
  const run = () => {
    const wacc = +w.value / 1000, gr = +g.value / 1000;
    $('#try-wacc-o').textContent = pct(wacc, 2);
    $('#try-g-o').textContent = pct(gr, 1);
    if (gr >= wacc - 0.002) {
      out.price.textContent = 'n/a';
      out.up.textContent = 'Growth must stay below WACC, or the terminal value is infinite.';
      return;
    }
    const v = value(wacc, gr);
    out.price.textContent = usd(v.price);
    out.up.textContent = `${pct(v.price / PRICE - 1)} against the $1,105.04 share price`;
    out.tv.textContent = pct(v.pvTv / v.evFye, 0);
    out.mult.textContent = `${(v.tv / EBITDA31).toFixed(1)}×`;
    out.impl.textContent = pct(implied(wacc), 1);
    // bars: PV of each year and of the terminal value
    chart.replaceChildren();
    const W = 640, H = 220, L = 56, B = 26, T = 10;
    chart.setAttribute('viewBox', `0 0 ${W} ${H}`);
    const vals = [...v.pv, v.pvTv], max = Math.max(...vals) * 1.08;
    const bw = (W - L - 20) / vals.length;
    vals.forEach((val, i) => {
      const hh = ((H - T - B) * val) / max;
      chart.append(
        s('rect', { x: L + i * bw + 8, y: H - B - hh, width: bw - 16, height: hh, rx: 4, fill: i === 5 ? 'var(--series-1)' : 'var(--series-2)' }),
        s('text', { x: L + i * bw + bw / 2, y: H - B - hh - 5, 'text-anchor': 'middle' }, n0.format(val)),
        s('text', { x: L + i * bw + bw / 2, y: H - 8, 'text-anchor': 'middle' }, i === 5 ? 'Terminal' : `FY${2027 + i}`),
      );
    });
    chart.append(s('text', { x: 4, y: 14 }, 'PV, $m'));
  };
  [w, g].forEach((el) => el.addEventListener('input', run));
  $('#try-reset')?.addEventListener('click', () => { w.value = 84.268; g.value = 30; run(); });
  run();
}

// ------------------------------------------------------------------ forecasting page: Holt-Winters on Meta's revenue
const hwBox = $('#hw-hw-try');
if (hwBox) {
  // Meta Platforms quarterly revenue, $ millions, Q1 2015 – Q3 2026 (10-Q and 10-K filings, SEC EDGAR XBRL).
  const Y = [3543, 4042, 4501, 5842, 5382, 6436, 7011, 8809, 8032, 9321, 10328, 12972, 11966, 13231, 13727, 16914, 15077, 16886, 17652, 21082,
    17737, 18687, 21470, 28071, 26171, 29077, 29010, 33671, 27908, 28822, 27714, 32165, 28645, 31999, 34146, 40112, 36455, 39071, 40589, 48386,
    42314, 47516, 51242, 59894, 56311, 60801, 64601];
  const N = Y.length, FIT0 = 9, EVAL = 12, HZ = 8, FITTED = [0.662, 0.488, 0.95];
  const qLabel = (i) => { const q = (i % 4) + 1, yr = 2015 + Math.floor(i / 4); return `Q${q} ${String(yr).slice(2)}`; };
  const hw = (a, b, gm) => {
    let L = (Y[0] + Y[1] + Y[2] + Y[3]) / 4;
    let T = ((Y[4] + Y[5] + Y[6] + Y[7]) / 4 - L) / 4;
    const S = Y.slice(0, 4).map((v) => v / L), F = [NaN, NaN, NaN, NaN];
    for (let t = 4; t < N; t++) {
      F.push((L + T) * S[t - 4]);
      const Ln = (a * Y[t]) / S[t - 4] + (1 - a) * (L + T);
      T = b * (Ln - L) + (1 - b) * T;
      S.push((gm * Y[t]) / Ln + (1 - gm) * S[t - 4]);
      L = Ln;
    }
    const fc = Array.from({ length: HZ }, (_, k) => (L + (k + 1) * T) * S[N - 4 + (k % 4)]);
    let sse = 0, ape = 0, se = 0;
    for (let t = FIT0 - 1; t < N; t++) sse += (Y[t] - F[t]) ** 2;
    for (let t = N - EVAL; t < N; t++) { ape += Math.abs(Y[t] - F[t]) / Y[t]; se += (Y[t] - F[t]) ** 2; }
    return { F, fc, sse, mape: ape / EVAL, rmse: Math.sqrt(se / EVAL) };
  };
  const sl = { a: $('#hw-a'), b: $('#hw-b'), g: $('#hw-g') };
  const svg = $('#hw-chart');
  const run = () => {
    const a = +sl.a.value / 1000, b = +sl.b.value / 1000, gm = +sl.g.value / 1000;
    $('#hw-a-o').textContent = a.toFixed(3); $('#hw-b-o').textContent = b.toFixed(3); $('#hw-g-o').textContent = gm.toFixed(3);
    const r = hw(a, b, gm);
    $('#hw-mape').textContent = pct(r.mape, 2);
    $('#hw-sse').textContent = n0.format(r.sse / 1e6) + ' million';
    $('#hw-next').textContent = `$${n0.format(r.fc[0])}m`;
    $('#hw-fy').textContent = `$${n0.format(r.fc.slice(1, 5).reduce((x, y) => x + y, 0))}m`;
    const back = 16, start = N - back;
    const act = Y.slice(start).concat(Array(HZ).fill(NaN));
    const fit = r.F.slice(start).concat(Array(HZ).fill(NaN));
    const fc = Array(back - 1).fill(NaN).concat([Y[N - 1]], r.fc);
    const lo = Array(back).fill(NaN).concat(r.fc.map((v, k) => v - 1.96 * r.rmse * Math.sqrt(k + 1)));
    const hi = Array(back).fill(NaN).concat(r.fc.map((v, k) => v + 1.96 * r.rmse * Math.sqrt(k + 1)));
    const labels = Array.from({ length: back + HZ }, (_, i) => ((start + i) % 4 === 0 ? qLabel(start + i) : ''));
    lineChart(svg, [{ data: act, cls: 'act' }, { data: fit, cls: 'fit' }, { data: fc, cls: 'fc' }], { labels, band: [lo, hi], yFmt: (v) => `${n0.format(v / 1000)}bn` });
  };
  Object.values(sl).forEach((el) => el.addEventListener('input', run));
  $('#hw-reset')?.addEventListener('click', () => { sl.a.value = FITTED[0] * 1000; sl.b.value = FITTED[1] * 1000; sl.g.value = FITTED[2] * 1000; run(); });
  run();
}
