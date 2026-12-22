// f13-m2.test.mjs — F13 module 2, first half (Exchanges, dealers and clearing; Market efficiency): every claim the two
// lessons make about the case holds when recomputed by hand, every exercise's answer agrees with its check, the widgets
// give finite output at their defaults and extremes, and simulated data always carries its disclosure.
// Run: node tests/f13-m2.test.mjs
import { readFileSync } from 'node:fs';
import * as C from '../assets/js/data/study/f13/case.js';
import { HARBOURLINE_DAYS, FUND_LUCK } from '../assets/js/data/study/f13/data.js';
import EC from '../assets/js/data/study/f13/exchanges-dealers-and-clearing.js';
import ME from '../assets/js/data/study/f13/market-efficiency.js';
import * as ECX from '../assets/js/data/study/f13/exchanges-dealers-and-clearing.ex.js';
import * as MEX from '../assets/js/data/study/f13/market-efficiency.ex.js';

let pass = 0, fail = 0;
const ok = (cond, what) => { if (cond) pass++; else { fail++; console.error(`✗ ${what}`); } };
const near = (a, b, tol = 1e-6) => Math.abs(a - b) <= tol;
const defaults = (w) => Object.fromEntries(w.inputs.map((i) => [i.id, i.value]));
const run = (w, over = {}) => w.compute({ ...defaults(w), ...over });
const text = (L) => JSON.stringify(L);
const says = (L, ...parts) => parts.every((p) => text(L).includes(p));
const sum = (a) => a.reduce((s, x) => s + x, 0);
const LESSONS = [['ec', EC, ECX, 'exchanges-dealers-and-clearing'], ['me', ME, MEX, 'market-efficiency']];
const src = (slug) => ['', '.ex'].map((x) => readFileSync(new URL(`../assets/js/data/study/f13/${slug}${x}.js`, import.meta.url), 'utf8')).join('\n');
const items = (X) => [...X.guided, ...X.independent, ...X.check].flatMap((x) => [x, ...(x.steps || [])]);

// ---------------------------------------------------------------- lesson 1: exchanges, dealers and clearing
const H = C.HARBOURLINE31, asks = H.book.asks.map((l) => [l.price, l.size]), bids = H.book.bids.map((l) => [l.price, l.size]);
ok(text(asks) === text([[58.26, 400], [58.28, 600], [58.31, 900], [58.35, 1500]]) && text(bids) === text([[58.22, 500], [58.19, 700], [58.15, 800], [58.10, 2000]]), 'the book is the one the lesson prints');
const take = (levels, n) => { let left = n, paid = 0; for (const [p, q] of levels) { const x = Math.min(q, left); paid += p * x; left -= x; } return { paid, average: paid / (n - left), left }; };
const mid = (58.22 + 58.26) / 2, big = take(asks, 1500), small = take(asks, 200), sale = take(bids, 1500);
ok(near(big.paid, 87427, 1e-6) && near(big.average, 58.2847, 5e-5) && says(EC, '$87,427.00', '$58.2847'), 'the 1,500-share purchase averages $58.2847');
ok(near(200 * (big.average - mid), 8.93, 0.005) && near(big.paid - 1500 * mid, 67, 1e-6) && says(EC, '8.93', '$67.00'), 'effective spread 8.93 cents, cost $67.00');
ok(200 * (big.average - mid) > 2 * 4, 'more than twice the quoted 4 cents');
ok(near(200 * (small.average - mid), 4, 1e-6) && near(small.paid - 200 * mid, 4, 1e-6), 'the small order pays the quoted spread, $4.00');
ok(67 / 4 > 16.5 && 67 / 4 < 17 && says(EC, 'almost 17 times'), 'almost 17 times the cost for 7.5 times the size');
ok(near(sale.average, 58.192, 1e-6) && near(200 * (mid - sale.average), 9.6, 1e-6) && says(EC, '$58.1920', '9.6 cents'), 'the sale: $58.1920, 9.6 cents');
const impact = 200 * (H.midLater - mid), realised = 200 * (big.average - H.midLater);
ok(near(impact, 4, 1e-6) && near(realised, 4.93, 0.005) && near(impact + realised, 200 * (big.average - mid), 1e-9), 'impact 4.00 + realised 4.93 = 8.93');
ok(near(impact / 200 * 1500, 30, 1e-6) && near(realised / 200 * 1500, 37, 1e-6) && impact / (impact + realised) > 0.4 && impact / (impact + realised) < 0.5, 'in dollars $30 + $37; “almost half” is impact');
ok(near((400 * 58.26 + 600 * 58.28) / 1000, 58.272, 1e-9) && C.DERIVED.book.limit.unfilled === 500 && says(EC, '$58.2720', '$58.28/$58.31', '$58.295'), 'the limit order buys 1,000 at $58.2720 and becomes the best bid');
ok(near(200 * 0.005, 1) && near(200 * (58.255 - mid), 3, 1e-6) && says(EC, '$58.255', '$3.00', '$0.40'), 'the order-flow illustration');
const part = take(asks, 500), later = [0, 0.02, 0.04].map((d) => (part.average + d - mid) * 500);
ok(near(later[0], 12, 1e-6) && near(sum(later), 66, 1e-6) && says(EC, '$58.264', '$36.00', '$66.00'), 'three parts: $36 with no drift, $66 with it');
const owed = C.CLEARING.owed, out = owed.map(sum), inn = owed.map((_, i) => sum(owed.map((r) => r[i])));
let pairs = 0; for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) pairs += Math.abs(owed[i][j] - owed[j][i]);
const net = inn.map((x, i) => x - out[i]);
ok(sum(out) === 510 && pairs === 70 && text(net) === '[-25,10,15,0]' && sum(net) === 0, '510 gross, 70 by pairs, net −25, +10, +15, 0');
ok(sum(net.filter((x) => x > 0)) === 25 && near(1 - 25 / 510, 0.95, 0.005) && says(EC, 'A 115 − 140 = −25', 'D 85 − 85 = 0', '= 95%'), 'multilateral 25, a 95% cut');
let loss = C.CLEARING.default.loss; const used = C.CLEARING.default.layers.map((l) => { const x = Math.min(loss, l.amount ?? l[1]); loss -= x; return x; });
ok(text(used) === '[22,5,3,4]' && loss === 0, 'the default: 22, 5, 3 and 4 from the other members');
ok(/18 December 2026/.test(text(EC)) && /180 days/.test(text(EC)) && !/Rule 611[^.]*2031/.test(text(EC)), 'Rule 611 is dated and not a 2031 rule');
ok(/28 May 2024/.test(text(EC)) && /case for it/.test(text(EC)) && /case against it/.test(text(EC)), 'T+1 is dated and payment for order flow has both cases');
ok(/withdrew in June 2025/.test(text(EC)) && /agency’s own estimate/.test(text(EC)), 'the $1.5 billion is given as the SEC’s own estimate for a proposal later withdrawn');
ok(/still applies/.test(text(EC)) && /Clearing Fund/.test(text(EC)) && /only its net position has to be replaced/.test(text(EC)), 'Rule 611 still applies until its rescission takes effect; NSCC’s own fund is mentioned; netting reduces exposure');
// the figure stays inside its box
const svg = EC.concept.find((b) => b.figure).figure.svg, [, , W0, H0] = svg.match(/viewBox="([^"]+)"/)[1].split(' ').map(Number);
ok([...svg.matchAll(/<rect x="([\d.]+)" y="([\d.]+)" width="([\d.]+)" height="([\d.]+)"/g)].every(([, x, y, w, h]) => +x >= 0 && +x + +w <= W0 && +y + +h <= H0), 'every bar is inside the figure');
const wb = ECX.widgets['ec-book'], val = (o, label) => o.rows.find(([l]) => l.startsWith(label))?.[1];
ok(run(wb).headline.value === '8.93' && val(run(wb), 'Cost') === '$67.00' && val(run(wb), 'Price impact') === '4.00' && val(run(wb), 'Realised') === '4.93', 'the book widget opens on the lesson’s figures');
ok(run(wb, { size: 400 }).headline.value === '4.00' && run(wb, { side: 0 }).headline.value === '9.60', 'the widget: 400 shares pay the quote; the sale 9.60');
ok(/1,100 are left unfilled/.test(run(wb, { size: 4500 }).note) && !/unfilled/.test(run(wb, { size: 3400 }).note), 'past 3,400 shares the book runs out');
ok(/negative realised spread/.test(run(wb, { later: 58.4 }).note), 'a large later move makes the realised spread negative');

// ---------------------------------------------------------------- lesson 2: market efficiency
const est = HARBOURLINE_DAYS.filter((r) => r[1] <= -11), ev = (a, b) => HARBOURLINE_DAYS.filter((r) => r[1] >= a && r[1] <= b), n = est.length;
ok(n === 120 && est[0][1] === -130, '120 estimation days, ending before the event window');
const mean = (a) => sum(a) / a.length, gap = est.map((r) => r[3] - r[2]), s1 = Math.sqrt(sum(gap.map((x) => (x - mean(gap)) ** 2)) / (n - 1));
const mx = mean(est.map((r) => r[2])), my = mean(est.map((r) => r[3])), beta = sum(est.map((r) => (r[2] - mx) * (r[3] - my))) / sum(est.map((r) => (r[2] - mx) ** 2)), alpha = my - beta * mx;
const s2 = Math.sqrt(sum(est.map((r) => (r[3] - alpha - beta * r[2]) ** 2)) / (n - 2));
const adj = (a, b) => { const w = ev(a, b), car = sum(w.map((r) => r[3] - r[2])); return [car, car / (s1 * Math.sqrt(w.length))]; };
const mod = (a, b) => { const w = ev(a, b), car = sum(w.map((r) => r[3] - alpha - beta * r[2])); return [car, car / (s2 * Math.sqrt(w.length))]; };
ok(near(54 / 18 * 0.6, 1.8, 1e-9) && near(1.8 / mid, 0.0309, 5e-5) && says(ME, '$1.80', '3.09%', '$1.20'), 'the news should add $1.80, or 3.09%');
ok(near(0.4 * 1.8, 0.6 * 1.2, 1e-9), 'weighted by their chances, the two moves cancel');
ok(near(adj(0, 0)[0], 0.0315, 1e-9) && near(adj(0, 0)[1], 2.86, 0.005) && near(mod(0, 0)[1], 2.89, 0.005) && says(ME, '2.86', '2.89'), 'day 0: 3.15%, t 2.86 or 2.89');
for (const [a, b, car, t] of [[0, 1, 2.47, 1.59], [-10, -1, 2.54, 0.73], [1, 10, 1.92, 0.55], [-10, 10, 7.61, 1.51]]) ok(near(adj(a, b)[0] * 100, car, 0.005) && near(adj(a, b)[1], t, 0.005) && says(ME, `+${car.toFixed(2)}%`), `window ${a} to ${b}: ${car}%, t ${t}`);
ok(near(mod(-10, 10)[0] * 100, 10.45, 0.005) && near(mod(-10, 10)[1], 2.07, 0.005) && adj(-10, 10)[1] < 2 && mod(-10, 10)[1] > 2, 'the 21-day verdict changes with the benchmark');
ok(Math.max(...[[0, 0], [0, 1], [-10, -1], [1, 10]].map(([a, b]) => adj(a, b)[0])) < adj(-10, 10)[0], 'the whole period has the largest total in the table');
const m21 = sum(ev(-10, 10).map((r) => r[2]));
ok(near(-alpha * 2100, 2.32, 0.005) && near((1 - beta) * m21 * 100, 0.52, 0.005) && near((mod(-10, 10)[0] - adj(-10, 10)[0]) * 100, 2.84, 0.005), 'the gap of 2.84 points: 2.32 from alpha and 0.52 from beta');
// the figures as printed reproduce the results as printed
ok(near(3.15 / 1.102, 2.86, 0.005) && near(2.47 / 1.558, 1.59, 0.005) && near(7.61 / 5.048, 1.51, 0.005) && near(10.45 / (1.101 * Math.sqrt(21)), 2.07, 0.005) && says(ME, '1.102', '1.558', '5.048', '1.101'), 'printed inputs give the printed t-statistics');
// how the series was built: the lesson’s “behind the curtain” agrees with the generator
const gen = readFileSync(new URL('../tools/study/f13-data.py', import.meta.url), 'utf8');
ok(/price_series\(SEEDS\['harbourline'\], dt\.date\(2031, 5, 6\), -130, 0\.9, 0\.009, 0\.012,/.test(gen) && /k: \(0\.0021, True\) for k in range\(-10, 0\)/.test(gen) && /0: \(0\.0309, False\)/.test(gen), 'the generator uses beta 0.9, noise 1.2%, a lean of 0.21% a day and a day-0 jump of 3.09% without noise');
ok(says(ME, '3.09% on the day of the news', '5.19%', '3.48%', 'one we searched for') && near(3.09 + 2.1, 5.19, 1e-9) && near(s1 * Math.sqrt(10) * 100, 3.48, 0.005), 'and the lesson says that the jump was put there and the accident searched for');
// the simple formula ignores the uncertainty in α and β; with it the 21-day market-model t falls below 2
const sxx = sum(est.map((r) => (r[2] - mx) ** 2)), full = mod(-10, 10)[0] / (s2 * Math.sqrt(21 + 441 / n + (m21 - 21 * mx) ** 2 / sxx));
ok(near(full, 1.91, 0.005) && says(ME, '2.07 becomes 1.91'), 'allowing for estimation error, 2.07 becomes 1.91');
const truth = sum(ev(-10, 10).map((r) => r[3])) - 0.9 * m21;
ok(near(truth * 100, 8.02, 0.005) && near(truth / (0.012 * Math.sqrt(21)), 1.46, 0.005) && says(ME, '8.02%', '1.46'), 'with the true benchmark: 8.02%, t 1.46');
ok(near(1000 / 1024, 0.98, 0.005) && near(1 - (1 - 1 / 1024) ** 1000, 0.62, 0.005) && near(1 - 0.95 ** 20, 0.64, 0.005) && says(ME, '0.98', '62%', '64%'), 'luck: 0.98 expected, 62% and 64%');
ok(FUND_LUCK.yearsBeaten[10] === 0 && FUND_LUCK.yearsBeaten[9] === 5 && FUND_LUCK.yearsBeaten[8] === 13 && FUND_LUCK.transition[0][0] === 44 && sum(FUND_LUCK.transition[0]) === 200, 'skill-free funds: none in ten years, 5 in nine, 13 in eight; 44 of 200 stay on top');
// disclosure: wherever the simulated series is shown
const note = C.DATA_NOTES.harbourline, holds = (o) => text(o).includes(note);
ok(ME.theory.filter((b) => b.table).length === 2 && ME.theory.filter((b) => b.table).every(holds), 'both tables of the series carry the disclosure');
ok(ME.theory.filter((b) => b.callout === 'warn').every(holds) && ME.examples.slice(1).every(holds) && ME.application.some(holds), 'so do the callout, both examples that use the series, and the application');
ok(MEX.widgets['me-study'].intro.includes(note) && run(MEX.widgets['me-study']).note.includes(note), 'and the widget');
ok(text(ME.application).includes(C.DATA_NOTES.funds), 'the simulated funds are called simulated');
ok(/not evidence about real markets/.test(text(ME)) && /disputed/.test(text(ME.theory)) && /case for efficiency/.test(text(ME)) && /case against/.test(text(ME)), 'the verdict is an illustration, drift is disputed and both cases are made');
const ws = MEX.widgets['me-study'];
ok(run(ws).headline.value === '1.51' && run(ws, { model: 1 }).headline.value === '2.07' && /opposite verdict/.test(run(ws).note), 'the study widget opens on 1.51 and switches to 2.07');
ok(run(ws, { before: 0, after: 0 }).headline.value === '2.86' && run(ws, { model: 1, before: 0, after: 0 }).headline.value === '2.89', 'on day 0 the benchmarks agree');
ok(near(run(ws).chart.series[0].values.at(-1), 7.61, 0.005) && near(run(ws).chart.series[1].values.at(-1), 10.45, 0.005), 'the chart ends on the two totals');
ok(run(MEX.widgets['me-luck']).headline.value === '0.98' && run(MEX.widgets['me-luck']).rows[1][1] === '62.4%', 'the luck widget opens on the lesson’s figures');

// ---------------------------------------------------------------- every exercise and widget
for (const [code, L, X, slug] of LESSONS) {
  for (const x of items(X)) {
    ok(x.id.startsWith(`f13-${code}-`), `${x.id}: id`);
    if (x.type === 'num') {
      ok(near(x.check(), x.answer, x.tol), `${x.id}: check ${x.check()} against ${x.answer}`);
      ok((x.wrong || []).length > 0 && x.wrong.every((w) => !near(w.value, x.answer, x.tol)), `${x.id}: feedback for slips, none within tolerance`);
    }
    if (x.type === 'mc') ok(x.options.every((_, i) => i === x.answer || x.feedback?.[i]), `${x.id}: feedback for every wrong option`);
  }
  const mcs = items(X).filter((x) => x.type === 'mc'), longest = mcs.filter((x) => x.options.every((o, i) => i === x.answer || o.length < x.options[x.answer].length));
  ok(longest.length <= mcs.length / 2, `${code}: the key is the longest option in ${longest.length} of ${mcs.length}`);
  for (const [id, w] of Object.entries(X.widgets)) {
    const combos = w.inputs.reduce((acc, i) => acc.flatMap((o) => [i.min, i.value, i.max].map((v) => ({ ...o, [i.id]: v }))), [{}]);
    ok(combos.every((v) => { const o = w.compute(v); return !o.error && !/NaN|Infinity|undefined|null|\d\.\d{6,}/.test(text(o)); }), `${id}: clean output at every combination of extremes`);
  }
  for (const c of L.checks) ok(near(c.value, c.shown, (c.tol ?? 0.005) + 1e-9), `${slug} check: ${c.what}`);
  ok(['draft', 'reviewed'].includes(L.status), `${slug}: status`);
  ok(L.references.length >= 2 && L.references.length <= 8 && L.references.every((r) => r.checked === null || /^2026-\d\d-\d\d$/.test(r.checked)), `${slug}: references dated or marked unchecked`);
  ok(!/sanderling|petrov|okonkwo|gull rock/i.test(src(slug)), `${slug}: no project material`);
  ok(!/\b(he|she|his|her|hers|him)\b/i.test(text(L) + text(X)), `${slug}: no gendered pronouns`);
  ok(!/\$\{/.test(text(L) + text(X)), `${slug}: no unfilled template`);
}
// the rubric's quoted figures: exercises whose solutions print numbers worked out by hand
const g = (X, id) => items(X).find((x) => x.id === id);
ok(near(take([[24.90, 300], [24.86, 500]], 600).average, 24.88, 1e-9) && near(take([[24.96, 200], [25, 600]], 500).average, 24.984, 1e-9), 'Pennant Tools: $24.88 and $24.984');
ok(near(300 * 0.05 - (300 * 0.02 + 3), 6, 1e-9) && 50 * 0.05 < 50 * 0.02 + 3, 'broker B is $6 cheaper for 300 shares and dearer for 50');
ok(text(g(ECX, 'f13-ec-i3').answer) === text(g(ECX, 'f13-ec-i3').data.table.rows.flatMap((r, i) => (+r[1] > +r[2] ? [i] : []))) && sum(g(ECX, 'f13-ec-i3').data.table.rows.map((r) => r[1] - r[2])) === 0, 'members that pay in: rows agree, positions sum to zero');
ok([g(ECX, 'f13-ec-i3'), g(MEX, 'f13-me-i5')].every((x) => x.data.table.index?.col === 0), 'the tables with named rows label them by name');
const i5 = g(MEX, 'f13-me-i5'), pct = (s) => Number(s.replace('−', '-').replace('+', '').replace('%', ''));
ok(text(i5.answer) === text(i5.data.table.rows.flatMap((r, i) => (Math.abs(pct(r[1])) / (pct(r[2]) * Math.SQRT2) > 2 ? [i] : []))), 'five announcements: the rows beyond 2');

console.log(`f13-m2: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
