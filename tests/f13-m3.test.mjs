// f13-m3.test.mjs — F13 module 3 (Currencies): every claim the two lessons make about the case holds when recomputed by
// hand, the base currency and the side of the quote are right, every exercise's answer agrees with its check, the widgets
// give finite output at their defaults and extremes, the figures' labels are clear of their lines, and the wording keeps
// the dossier's cautions. Run: node tests/f13-m3.test.mjs
import { readFileSync, readdirSync } from 'node:fs';
import * as C from '../assets/js/data/study/f13/case.js';
import FXL from '../assets/js/data/study/f13/foreign-exchange-markets.js';
import { VARESE_USD } from '../assets/js/data/study/f13/foreign-exchange-markets.js';
import XPL from '../assets/js/data/study/f13/exchange-rate-parity.js';
import * as FXX from '../assets/js/data/study/f13/foreign-exchange-markets.ex.js';
import * as XPX from '../assets/js/data/study/f13/exchange-rate-parity.ex.js';

let pass = 0, fail = 0;
const ok = (cond, what) => { if (cond) pass++; else { fail++; console.error(`✗ ${what}`); } };
const near = (a, b, tol = 1e-6) => Math.abs(a - b) <= tol;
const text = (L) => JSON.stringify(L);
const has = (L, re, what) => ok(re.test(text(L)), what);
const defaults = (w) => Object.fromEntries(w.inputs.map((i) => [i.id, i.value]));
const run = (w, over = {}) => w.compute({ ...defaults(w), ...over });
const row = (r, re) => r.rows.find((x) => re.test(x[0]))?.[1];
const COURSE = new URL('../assets/js/data/study/f13/', import.meta.url);
const src = (slug) => readFileSync(new URL(`${slug}.js`, COURSE), 'utf8') + readFileSync(new URL(`${slug}.ex.js`, COURSE), 'utf8');
const LESSONS = [['fx', FXL, FXX, 'foreign-exchange-markets'], ['xp', XPL, XPX, 'exchange-rate-parity']];
const X = C.DERIVED.fx, Y = C.DERIVED.parity;

// ---------------------------------------------------------------- lesson 8: foreign-exchange markets
ok(near(42_000 * 1.12, X.varese.atSpot) && /\$47,040/.test(text(FXL)), 'the bill is $47,040 at spot');
ok(/\$47,048\.40/.test(text(FXL)) && near(42_000 * 1.1202, 47_048.4), 'Lantern buys the base at the ask: $47,048.40');
ok(/\$47,031\.60/.test(text(FXL)) && near(42_000 * 1.1198, 47_031.6), 'an exporter sells the base at the bid: $47,031.60');
ok(/\$15,003\.21/.test(text(FXL)) && near(2_100_000 / 139.97, 15_003.21, 0.005) && 2_100_000 / 139.97 > 2_100_000 / 140.03, 'buying yen sells the base of USD/JPY: the bid, and the dearer price for Lantern');
ok(near(1.1198 * 139.97, X.impliedCross.bid) && near(1.1202 * 140.03, X.impliedCross.ask) && /156\.74\/156\.86/.test(text(FXL)), 'implied EUR/JPY 156.74/156.86');
const trip = (bid) => 1e6 / 1.1202 * bid / 140.03 - 1e6, back = (ask) => 1e6 * 139.97 / ask * 1.1198 - 1e6;
ok(near(trip(157.55), 4_389, 0.5) && near(trip(156.80), -393, 0.5), 'the round trip earns $4,389 at 157.55 and loses $393 at 156.80');
ok(trip(156.87) > 0 && trip(156.86) < 0 && back(156.73) > 0 && back(156.74) < 0, 'a trip pays only outside the implied band');
ok([156.74, 156.78, 156.80, 156.84, 156.86].every((p) => trip(p) < 0 && back(p) < 0), 'inside the band neither direction pays');
ok(near((X.impliedCross.ask - X.impliedCross.bid) / 156.8, 0.0004 / 1.12 + 0.06 / 140, 1e-6), 'the implied spread is the sum of the two spreads, in proportion');
const F6 = 1.12 * 1.0225 / 1.01375;
ok(near(F6, 1.1297, 0.00005) && near((F6 - 1.12) * 1e4, 97, 0.5) && near(140 * 1.0075 / 1.0225, 137.95, 0.005) && near(156.8 * 1.0075 / 1.01375, 155.83, 0.005), 'forwards 1.1297 (+97), 137.95 and 155.83');
ok(near(+F6.toFixed(4) * 137.95, 155.83, 0.02) && near(X.forwards.eurJpy.forward, F6 * 140 * 1.0075 / 1.0225, 1e-9), 'forward cross rates agree');
ok(text(FXL).split(C.RATE_CONVENTION).length === 2 && !text(XPL).includes(C.RATE_CONVENTION), 'RATE_CONVENTION is printed exactly once, in the fx lesson');
ok(near(42_000 * 1.1312, 47_510.4) && near(+(F6.toFixed(4)) + 0.0015, 1.1312, 1e-9), 'Coastline’s 1.1312 is parity plus 15 points and costs $47,510.40');
const mm = 42_000 / 1.01375 * 1.12 * 1.0225;
ok(near(47_510.4 - mm, 64, 0.5) && near(mm, 47_446, 0.5) && near(mm, 42_000 * F6, 1e-6), 'the money-market route costs $47,446, the parity forward; Coastline’s margin is $64');
ok(mm < 47_510.4 && 47_510.4 < VARESE_USD && /\$390/.test(text(FXL)) && near(VARESE_USD - 47_510.4, 390, 0.5), 'the dollar bill costs $390 more than the forward');
ok(near(47_510.4 - 44_520, 2_990, 0.5) && near(49_560 - 47_510.4, 2_050, 0.5) && /\$2,990/.test(text(FXL)) && /\$2,050/.test(text(FXL)), 'with hindsight the forward costs $2,990 at 1.06 and saves $2,050 at 1.18');
has(FXL, /Judge a hedge on the day it was made/, 'a hedge is judged when it was made');
ok(near(2_100_000 / (140 * 1.0075 / 1.0225), 15_223, 0.5) && 2_100_000 / (140 * 1.0075 / 1.0225) > 15_000, 'Kanda: the yen is at a forward premium');
// the September 2025 turnover figure, dated, with the BIS's later one beside it
ok(/\$9\.6 trillion/.test(text(FXL)) && /December 2025 review<\/a> uses \$9\.5 trillion/.test(src('foreign-exchange-markets')) && /published on 30 September 2025/.test(text(FXL)) && /April 2025/.test(text(FXL)), 'turnover figures are dated: $9.6 trillion (September 2025), $9.5 trillion (December 2025)');
ok(42 > 31 && /42% of turnover in April 2025/.test(text(FXL)), 'swaps, not spot, are the largest instrument');
has(FXL, /should not be compared with the results of the 2019 and 2022 surveys/, 'settlement-risk caveat kept');
ok(!/(a|one) third of/i.test(text(FXL)), 'no comparison with the old settlement-risk share');
ok(/30 April 2026/.test(text(FXL)) && 27 + 92 + 11 + 65 === 195 && !/Bulgaria/.test(text(FXL)), 'IMF counts dated and adding to 195');
// widgets
const ew = FXX.widgets['fx-exposure'], tw = FXX.widgets['fx-triangle'];
ok(run(ew).headline.value === '$48,535', 'exposure widget default: half hedged at 1.18 costs $48,535');
ok(run(ew, { share: 100, later: 1 }).headline.value === '$47,510' && run(ew, { share: 100, later: 1.24 }).headline.value === '$47,510', 'fully hedged, the cost is $47,510 at any rate');
ok(run(ew, { share: 0, later: 1.06 }).headline.value === '$44,520', 'unhedged at 1.06: $44,520');
for (const share of [10, 50, 90]) { const c = run(ew, { share }).chart, [open, hedged] = c.series; const i = c.x.values.findIndex((s) => s > 1.1312); ok(hedged.values[i] < open.values[i] && hedged.values[i - 1] > open.values[i - 1], `the lines cross at the forward rate (${share}% hedged)`); }
ok(run(tw).headline.value === '+$4,389' && row(run(tw), /Dealer’s quote/) === '157.55/157.65', 'triangle widget default is the case: 157.55 bid, +$4,389');
ok(/−/.test(run(tw, { mid: 156.8 }).headline.value) && /overlap or touch/.test(run(tw, { mid: 156.8 }).note), 'at 156.80 there is no trade');
ok(/ask is below/.test(run(tw, { mid: 156 }).note), 'at 156.00 the other direction pays');

// ---------------------------------------------------------------- lesson 9: exchange-rate parity
ok(near(1.08 * (1.029 / 1.02) ** 3, 1.1088, 0.00005) && near(4.6 / 3.4, 1.3529, 0.00005) && ['1.1088', '1.1297', '1.3529'].every((s) => text(XPL.concept).includes(s)), 'the three parity rates open the lesson');
ok(near((1.045 / 1.0275 - 1) * 100, 1.70, 0.005) && near((1.029 / 1.02 - 1) * 100, 0.88, 0.005), 'interest gap 1.70%, inflation gap 0.88%');
const got = 1e7 / 1.12 * 1.01375 * 1.131;
ok(near(got - 1.0225e7, 12_065, 0.5) && /\$12,065/.test(text(XPL)), 'the arbitrage at 1.1310 earns $12,065 on $10 million');
ok(near((1.01375 * 1.131 / 1.12 - 1) * 2, Y.impliedDollarRate) && near(Y.basis * 1e4, 24, 0.5), 'dollars through euros cost 4.74%, 24 basis points more');
const carry = (s) => 1.045 - 142.1 / s;
ok(near(carry(140), 0.03, 1e-9) && near(carry(130) * 100, -4.81, 0.005) && near(carry(Y.uipYen), 0, 1e-12), 'carry per dollar invested: +3.00%, −4.81%, and zero at the uncovered-parity rate');
has(XPL, /per dollar invested/, 'the carry returns are labelled per dollar invested');
ok(!/2\.96%|4\.40%/.test(src('exchange-rate-parity')), 'the superseded carry figures are gone');
ok(-carry(130) / 0.03 > 1.5 && -carry(130) / 0.03 < 2, 'the loss at 130 is more than a year and a half of carry');
ok(near((1.12 / (4.6 / 3.4) - 1) * 100, -17, 0.5) && near((1.12 / 1.108841226 - 1) * 100, 1.0, 0.05), 'coffee: 17% under; relative PPP: 1.0% over');
ok(near(Y.real, 1.12 / 1.08 * (1.02 / 1.029) ** 3, 1e-12) && near(Y.real, 1.01, 0.005), 'the real rate is 1.01');
ok(near((1 - 0.5 ** 0.25) * 100, 16, 0.5) && near(17.217 / 4, 4.3, 0.05), 'half-life of four years: 16% a year, 4.3% left after eight');
// the dossier's cautions
const xp = src('exchange-rate-parity');
has(XPL, /only approximately since 2008/, 'covered parity: only approximately since 2008');
has(XPL, /gives no current one because we could not verify it/, 'no current basis size is given');
ok(/−0\.88/.test(text(XPL)) && /0\.23 to 0\.45/.test(text(XPL)) && /0\.95 to 1\.16/.test(text(XPL)), 'both the older average and the re-estimate are given');
ok(!XPL.references.some((r) => /^(Rogoff|Froot)/.test(r.text)) && /three to five years/.test(text(XPL)) && !/15% a year/.test(xp), 'Rogoff and Froot–Thaler only through the papers that were opened');
ok(/July 2026/.test(text(XPL)) && /not a forecast/.test(text(XPL)) && XPL.references.some((r) => /DataHub/.test(r.text)), 'the Big Mac index is dated, a light guide, and cited as a copy');
ok(/<g>covered interest-rate parity<\/g>/i.test(text(XPL)) && ![...FXL.glossary, ...XPL.glossary].some((g) => /^Covered/i.test(g.term)), 'covered parity links to F08 and is not redefined');
ok(!/always holds\./.test(text(XPL.summary)), 'no claim that covered parity always holds');
// widgets
const pw = XPX.widgets['xp-paths'], cw = XPX.widgets['xp-carry'];
const p0 = run(pw, { slope: 1 }), pd = run(pw);
ok(pd.chart.series[0].values.slice(1).every((v, i) => v > pd.chart.series[1].values[i + 1] && v > pd.chart.series[2].values[i + 1]) && pd.chart.series[1].values.at(-1) !== pd.chart.series[2].values.at(-1), 'paths widget default: three separate lines');
ok(/equal interest rates/.test(run(pw, { usd: 3, eur: 3, slope: -0.5 }).note), 'equal rates: the note does not name a higher-rate currency');
ok(row(p0, /One-year forward/) === '1.1391', 'paths widget: the one-year forward is the case’s 1.1391');
ok(p0.chart.series[0].values.every((v, i) => v === p0.chart.series[1].values[i]), 'slope 1: the forecast lies on the forward line');
const pn = run(pw, { slope: -0.88 });
ok(pn.chart.series[1].values.at(-1) < 1.12 && pn.chart.series[0].values.at(-1) === p0.chart.series[0].values.at(-1), 'a negative slope turns the forecast and leaves the forward alone');
ok(run(pw, { usInf: 2, euroInf: 2 }).chart.series[2].values.every((v) => v === 1.12), 'equal inflation: relative PPP is flat');
ok(run(cw).headline.value === '−4.81%' && run(cw, { later: 140 }).headline.value === '+3.00%' && row(run(cw), /Break-even/) === '135.98', 'carry widget: −4.81% at 130, +3.00% at 140, break-even 135.98');
ok(/−2\.87%/.test(row(run(cw), /wipes out/)), 'a 2.87% fall in the dollar wipes out the interest');

// ---------------------------------------------------------------- figures: labels clear of the lines
const box = (t) => { const n = t[4].replace(/&[a-z]+;/g, '-').length * 7.2, x = +t[1], a = t[3] || 'start'; const x0 = a === 'end' ? x - n : a === 'middle' ? x - n / 2 : x; return { s: t[4], x0, x1: x0 + n, y0: +t[2] - 11, y1: +t[2] + 3 }; };
const cuts = ([x1, y1, x2, y2], b) => { for (let i = 0; i <= 400; i++) { const x = x1 + (x2 - x1) * i / 400, y = y1 + (y2 - y1) * i / 400; if (x > b.x0 && x < b.x1 && y > b.y0 && y < b.y1) return true; } return false; };
for (const [code, L] of LESSONS) {
  const svg = L.theory.find((b) => b.figure).figure.svg;
  const middle = (s) => /text-anchor="middle"/.test(s);
  const labels = [...svg.matchAll(/<g fill="currentColor"([^>]*)>([\s\S]*?)<\/g>/g)].flatMap(([, g, body]) => [...body.matchAll(/<text x="([\d.]+)" y="([\d.]+)"(?: text-anchor="(\w+)")?>([^<]*)<\/text>/g)].map((m) => { if (!m[3] && middle(g)) m[3] = 'middle'; return box(m); }));
  const lines = [...svg.matchAll(/<path d="M([\d.]+) ([\d.]+) (?:L([\d.]+) ([\d.]+)|V([\d.]+)|H([\d.]+))"/g)].map((m) => [+m[1], +m[2], +(m[3] ?? m[6] ?? m[1]), +(m[4] ?? m[5] ?? m[2])]);
  const [, , W, H] = svg.match(/viewBox="([^"]+)"/)[1].split(' ').map(Number);
  ok(labels.length >= 9 && lines.length >= 3, `${code}: the figure’s labels and lines were found`);
  for (const b of labels) {
    ok(!lines.some((l) => cuts(l, b)), `${code}: “${b.s}” is clear of every line`);
    ok(b.x0 >= 0 && b.x1 <= W && b.y0 >= 0 && b.y1 <= H, `${code}: “${b.s}” is inside the figure`);
  }
  ok(labels.every((a, i) => labels.every((b, j) => i >= j || a.x1 <= b.x0 || b.x1 <= a.x0 || a.y1 <= b.y0 || b.y1 <= a.y0)), `${code}: no two labels overlap`);
}

// ---------------------------------------------------------------- both lessons
const walk = (list) => list.flatMap((x) => [x, ...(x.steps || [])]);
const ids = new Set();
for (const [code, L, E, slug] of LESSONS) {
  ok(L.slug === slug && ['draft', 'reviewed'].includes(L.status) && L.case === 'lantern', `${code}: slug, status and case`);
  ok(L.examples.map((e) => e.level).join() === 'simple,challenging,applied' && L.examples.every((e) => e.fictional), `${code}: three worked examples, labelled fictional`);
  ok(L.references.length >= 2 && L.references.length <= 6 && L.references.every((r) => /^2026-12-\d\d$/.test(r.checked) && /^https:/.test(r.url)), `${code}: 2–6 references, each opened and dated`);
  ok(L.checks.every((c) => near(c.value, c.shown, c.tol ?? 0.005)), `${code}: every check holds`);
  ok(E.guided.length >= 3 && E.guided.length <= 4 && E.independent.length >= 4 && E.independent.length <= 6 && E.check.length >= 5 && E.check.length <= 6, `${code}: exercise counts`);
  ok(['conceptual', 'numerical', 'applied'].every((k) => E.check.some((x) => x.kind === k)), `${code}: the knowledge check has all three kinds`);
  for (const [part, letter] of [['guided', 'g'], ['independent', 'i'], ['check', 'k']]) {
    ok(E[part].every((x, i) => x.id === `f13-${code}-${letter}${i + 1}`), `${code}: ${part} ids run in order`);
    for (const x of walk(E[part])) {
      ok(!ids.has(x.id), `${x.id} is unique`); ids.add(x.id);
      if (x.type === 'num') {
        const tol = x.tol ?? Math.max(0.005, Math.abs(x.answer) * 0.005);
        ok(Number.isFinite(x.check()) && near(x.check(), x.answer, tol), `${x.id}: answer ${x.answer} against check ${x.check()}`);
        ok((x.wrong || []).every((w) => !near(w.value, x.answer, tol + (w.tol ?? 0))), `${x.id}: no listed slip overlaps the answer`);
      }
      if (x.type === 'mc') {
        ok(Object.keys(x.feedback).length === x.options.length - 1, `${x.id}: feedback for every wrong option`);
        ok(x.options.some((o, i) => i !== x.answer && o.length >= x.options[x.answer].length), `${x.id}: the key is not the longest option`);
      }
    }
  }
  ok(E.guided.every((x) => x.hints?.length || x.steps?.every((s) => s.hints?.length)), `${code}: every guided item has hints`);
  // widgets at defaults, extremes and corners
  for (const [id, w] of Object.entries(E.widgets)) {
    ok(L.demo.some((d) => d.widget === id), `${id} is used in the lesson`);
    const cases = [defaults(w), ...w.inputs.flatMap((i) => [i.min, i.max].map((v) => ({ ...defaults(w), [i.id]: v }))), Object.fromEntries(w.inputs.map((i) => [i.id, i.min])), Object.fromEntries(w.inputs.map((i) => [i.id, i.max]))];
    ok(cases.every((v) => { const r = w.compute(v); return !/NaN|Infinity|undefined|−−|\d\.\d{7,}/.test(JSON.stringify(r)) && r.chart.series.every((s) => s.values.length === r.chart.x.values.length && s.values.every(Number.isFinite)); }), `${id}: finite, clean output at defaults and extremes`);
    ok(w.inputs.every((i) => String(i.value).length <= 7 && i.value >= i.min && i.value <= i.max), `${id}: clean default inputs`);
  }
  const s = src(slug), prose = text(L) + text([E.guided, E.independent, E.check]);
  ok(!/SANDERLING|Sanderling|Lior Petrov|Okonkwo|PROJECT_DERIVED/.test(s), `${code}: no project material`);
  ok(!/\$\{/.test(prose) && !/NaN|undefined|Infinity/.test(prose), `${code}: no raw template text and no NaN`);
  ok(!/'[^'\n`]*\$\{[^'\n`]*'(?=[,\s\]}])/.test(s.split('\n').filter((l) => !l.includes('`')).join('\n')), `${code}: no \${} inside a quoted string`);
  ok(!/\b(she|he|her|his|him|hers)\b/i.test(prose.replace(/https?:[^"]+/g, '')), `${code}: no gendered pronoun`);
  ok(!/\$−/.test(prose), `${code}: negative dollars are written −$`);
}
// terms defined once in the course
const others = readdirSync(COURSE).filter((f) => f.endsWith('.js') && !f.endsWith('.ex.js') && !/^(case|data|project|assess-.*)\.js$/.test(f) && !LESSONS.some((l) => `${l[3]}.js` === f));
const mine = [...FXL.glossary, ...XPL.glossary].map((g) => g.term);
ok(new Set(mine).size === mine.length && mine.length === 12, 'twelve terms, each defined once in the module');
for (const f of others) { const s = readFileSync(new URL(f, COURSE), 'utf8'); ok(!mine.some((t) => s.includes(`term: '${t}'`)), `${f} does not define a term of this module`); }

console.log(`${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
