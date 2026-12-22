// f13-m2b.test.mjs — F13 module 2, second half (Behavioural finance; Bubbles and financial crises): every claim the two
// lessons make about the case holds when recomputed by hand, every exercise's answer agrees with its check, the widgets give
// finite output over their whole range, simulated data is disclosed, references are dated and no project material is used.
// Run: node tests/f13-m2b.test.mjs
import { readFileSync, readdirSync } from 'node:fs';
import * as C from '../assets/js/data/study/f13/case.js';
import * as N from '../assets/js/core/institutions.js';
import BF from '../assets/js/data/study/f13/behavioural-finance.js';
import BC from '../assets/js/data/study/f13/bubbles-and-financial-crises.js';
import * as BFX from '../assets/js/data/study/f13/behavioural-finance.ex.js';
import * as BCX from '../assets/js/data/study/f13/bubbles-and-financial-crises.ex.js';

let pass = 0, fail = 0;
const ok = (cond, what) => { if (cond) pass++; else { fail++; console.error(`✗ ${what}`); } };
const near = (a, b, tol = 1e-6) => Math.abs(a - b) <= tol;
const defaults = (w) => Object.fromEntries(w.inputs.map((i) => [i.id, i.value]));
const run = (w, over = {}) => w.compute({ ...defaults(w), ...over });
const row = (o, re) => o.rows.find((r) => re.test(r[0]))?.[1];
const text = (L) => JSON.stringify(L);
const D = C.DERIVED;
const DIR = new URL('../assets/js/data/study/f13/', import.meta.url);
const LESSONS = [['bf', BF, BFX, 'behavioural-finance'], ['bc', BC, BCX, 'bubbles-and-financial-crises']];
const src = (slug) => readFileSync(new URL(`${slug}.js`, DIR), 'utf8') + readFileSync(new URL(`${slug}.ex.js`, DIR), 'utf8');
const says = (L, re, what) => ok(re.test(text(L)), `${L.slug} says: ${what}`);

// ---------------------------------------------------------------- behavioural finance
const v = (x) => (x >= 0 ? x ** 0.88 : -2.25 * (-x) ** 0.88);
const w = (p, g) => p ** g / (p ** g + (1 - p) ** g) ** (1 / g);
ok(near(D.prospect.gain, v(100)) && near(D.prospect.loss, v(-100)), 'values of ±$100');
says(BF, /worth 57\.5 and a loss of \$100 is worth −129\.5/, 'a gain of 100 is 57.5 and a loss −129.5');
ok(Math.round(100 * 2.25 ** (1 / 0.88)) === 251 && /\$251/.test(text(BF)), 'a prize of $251 balances a $100 loss at 2.25');
ok(Math.round(100 * 1.955 ** (1 / 0.88)) === 214 && /\$214/.test(text(BF)), 'and $214 at the 2024 mean');
ok(near((100 ** 0.88 * 2.25 * w(0.5, 0.69) / w(0.5, 0.61)) ** (1 / 0.88), 274.07, 0.01) && /\$274/.test(text(BF)), 'with weights, $274');
ok(near(w(0.01, 0.61), 0.0553, 5e-5) && near(w(0.03, 0.69), 0.0809, 5e-5), 'weights 5.5% and 8.1%');
const worth = (p) => 32500 * p ** (1 / 0.88);
ok(near(worth(w(0.03, 0.69)), 1864.84, 0.01) && near(worth(0.03), 604.2, 0.5), 'the policy is worth $1,865 weighted and $604 unweighted');
ok(worth(w(0.03, 0.69)) > C.PROSPECT.premium && worth(0.03) < C.PROSPECT.premium, 'so the weighting, not the curve, makes the $1,500 premium look cheap');
says(BF, /\$604, and Ana would refuse/, 'the unweighted policy is refused');
ok(v(600) > 0.5 * v(1200) && v(-600) < 0.5 * v(-1200), 'sell the $600 winner, hold the $600 loser');
ok(v(300) + v(200) > v(500) && v(-300) + v(-200) < v(-500), 'gains apart, losses together');
// the simulated accounts, counted here from the rows
const total = (k) => C.ACCOUNT_ROWS.reduce((s, r) => s + r[k], 0);
const pgr = total('realisedGains') / (total('realisedGains') + total('paperGains')), plr = total('realisedLosses') / (total('realisedLosses') + total('paperLosses'));
ok(near(pgr, D.accounts.pgr) && near(plr, D.accounts.plr) && pgr.toFixed(3) === '0.151' && plr.toFixed(3) === '0.098', 'simulated PGR 0.151 and PLR 0.098');
ok(C.ACCOUNT_ROWS.length === 240 && D.accounts.fifths.every((q) => near(q.gross - q.net, 0.012 * q.turnover, 1e-4)), '240 accounts, costs 1.2% of turnover');
ok(D.accounts.fifths.every((q, i, a) => !i || (q.net < a[i - 1].net && q.turnover > a[i - 1].turnover)), 'net return falls as turnover rises');
const strings = (o, out = []) => { if (typeof o === 'string') out.push(o); else if (o && typeof o === 'object') Object.values(o).forEach((x) => strings(x, out)); return out; };
ok(text(BF).split(C.DATA_NOTES.accounts).length - 1 === 2, 'the disclosure is printed with the table and with the example');
ok([...BFX.guided, ...BFX.independent, ...BFX.check].filter((x) => /simulated accounts/.test(x.prompt)).every((x) => x.prompt.includes(C.DATA_NOTES.accounts)), 'and in each exercise that uses the accounts');
ok(near(13883 / 93541, 0.148, 5e-4) && near(11930 / 122278, 0.098, 5e-4), 'Odean’s counts give his ratios');
says(BF, /25 graduate students/, 'the 1992 sample was 25 students');
says(BF, /607 estimates from 150 articles/, 'and gives the later review');
// Curlew by hand
ok(near(D.curlew.callPrice, 50 * 1.5 / 1.3) && /\$57\.69/.test(text(BF)), 'Curlew’s margin-call price is $57.69');
ok((75000 - 58000) / 58000 < 0.3 && (75000 - 55000) / 55000 > 0.3, 'no call at $55, a call at $58');
ok(75000 - 58 * 1000 >= 0.3 * 58 * 977 && 75000 - 58 * 1000 < 0.3 * 58 * 978 && /buy back only 23 shares/.test(text(BF)), 'buying back 23 shares, not 22, would meet the call at $58');
says(BF, /broker closes the whole position if a margin call is not met/, 'the forced exit is a stated term');
ok(D.curlew.fee > D.curlew.prize, 'two years of borrowing fees exceed the prize');
ok(near(81.81 - 1.525 * 95.06, -63.16, 0.01) && /−\$63 a share/.test(text(BF)), '3Com’s implied stub is −$63');
for (const [term, def] of [['Loss aversion', /both measured from a reference point \(Kahneman and Tversky, 1979\)\. It is different from risk aversion\.$/], ['Anchoring', /even an irrelevant one \(Tversky and Kahneman, 1974\)\.$/]]) {
  const m01 = (await import('../assets/js/data/study/m01/influences-on-buying.js')).default.glossary.find((g) => g.term === term);
  ok(m01 && BF.glossary.find((g) => g.term === term)?.def === m01.def && def.test(m01.def), `${term} has m01’s wording`);
}
const val = BFX.widgets['bf-value'], sq = BFX.widgets['bf-squeeze'];
ok(run(val).headline.value === '$251' && run(val, { lambda: 1 }).headline.value === '$100', 'bf-value: $251 at the default, $100 with no loss aversion');
ok(run(sq).headline.value === '−$8,000' && row(run(sq), /Margin-call/) === '$57.69', 'bf-squeeze default: loses $8,000, call at $57.69');
ok(run(sq, { margin: 100, years: 2, fee: 12 }).headline.value === '−$2,000', 'bf-squeeze: enough cash, but two years at 12% loses $2,000');
ok(run(sq, { peak: 57 }).headline.value === '$10,000', 'bf-squeeze: a $57 peak is survived, for $10,000');

// ---------------------------------------------------------------- bubbles and crises
const X = D.crisis;
ok(near(1.08 / 0.9 - 1, X.bubble) && near(0.9 ** 10, X.bubbleSurvives) && /multiplied 6\.2 times/.test(text(BC)), 'bubble: 20% a year, 35% for ten years, 6.2 times');
ok(X.house[0].after === -9000 && X.house[1].after === 36000, 'house: −$9,000 and $36,000');
// the fund, replayed by hand: sell to the limit, then the price falls by impact × sale
const replay = (impact) => { let a = 95, debt = 80, price = 0.95, sold = 0; const sales = []; for (let i = 0; i < 60; i++) { const s = Math.max(0, a - 5 * (a - debt)); sales.push(s); sold += s; a -= s; debt -= s; a *= 1 - impact * s; price *= 1 - impact * s; } return { fall: 1 - price, equity: a - debt, sold, sales }; };
[0.0005, 0.001, 0.002].forEach((i, k) => { const h = replay(i); ok(near(h.fall, X.fund[k].totalFall, 1e-6) && near(h.equity, X.fund[k].equity, 1e-6) && near(h.sold, X.fund[k].sold, 1e-6), `fund at impact ${i}: hand replay agrees`); });
const h = replay(0.001);
ok(near(h.sales[0], 20) && near(h.sales[1], 6) && near(h.sales[2], 1.62) && near(h.sales[3], 0.42, 0.005), 'sales of 20, 6, 1.62 and 0.42');
ok([1, 2, 3].every((i) => h.sales[i] < h.sales[i - 1] / 3), 'each round is under a third of the last');
says(BC, /The price falls 7\.7% in total, and the fund loses 35% of its equity instead of 25%/, '5% becomes 7.7%');
// the bank chain, by hand
ok(near(0.6 * 12, 7.2) && 7.2 >= 6 && 4.8 < 7 && near(0.6 * (8 + 5), 7.8) && 7.8 >= 7 && near(0.6 * (5 + 9 + 7), 12.6) && 12.6 < 14, 'A brings down B, then C; D survives');
ok(X.cascade.failed.join('') === 'ABC' && X.cascadeProtected.failed.join('') === 'A', 'engine: three failures, or one with $2 million more at B');
says(BC, /B 60% × 12 = \$7\.2m; C 60% × 8 = \$4\.8m; D 60% × 5 = \$3\.0m/, 'first-round losses, not the engine’s final ones');
ok(!/B’s loss of \$9/.test(text(BC)), 'B’s final loss of 9 is never called its first loss');
ok(near(0.6 * (12 + 3), X.cascade.losses.B) && /B’s is \$9\.0 million at the start, not the \$7\.2 million/.test(text(BC)), 'the widget’s final loss for B is explained');
const threeBanks = (Q) => N.cascade({ capital: { P: 11, Q, R: 6 }, claims: [{ lender: 'Q', borrower: 'P', amount: 11 }, { lender: 'R', borrower: 'P', amount: 8 }, { lender: 'R', borrower: 'Q', amount: 6 }], lgd: 0.5, first: 'P' }).failed.join('');
ok(threeBanks(5) === 'PQR' && threeBanks(6) === 'P' && /P loses \$14m on its own loans/.test(BCX.independent[0].prompt), 'bc-i1: P fails even with $1m more, so only Q’s extra capital helps');
ok(Math.round((1 - 41.22 / 381.17) * 100) === 89 && Math.round((1 - 1114.11 / 5048.62) * 100) === 78, 'Dow −89%, Nasdaq −78%');
says(BC, /The strongest case each way/, 'both sides of the bailout argument');
says(BC, /By one measure/, '40 to 1 is one measure');
says(BC, /cost a net \$31\.1 billion/, 'TARP’s net cost');
ok(!/Suchanek|Vernon Smith/.test(src('bubbles-and-financial-crises')), 'the dropped 1988 experiment does not appear');
const spiral = BCX.widgets['bc-spiral'], chain = BCX.widgets['bc-chain'];
ok(run(spiral).headline.value === '7.7%' && row(run(spiral), /Equity left/) === '$12.95 million of 20', 'bc-spiral default: 7.7%, $12.95 million');
ok(run(spiral, { impact: 0 }).headline.value === '5.0%' && /wiped out/.test(run(spiral, { leverage: 20 }).headline.label), 'bc-spiral: no impact stays 5%; 20 times leverage is wiped out');
ok(run(chain).headline.value === '3 of 4' && run(chain, { extra: 2 }).headline.value === '1 of 4', 'bc-chain: 3 of 4 fail, or 1 of 4 with $2 million more');

// ---------------------------------------------------------------- both lessons
const later = new Set();
for (const f of readdirSync(DIR).filter((x) => x.endsWith('.js') && !x.endsWith('.ex.js') && !/^(case|data|project|assess-)/.test(x))) {
  if (LESSONS.some((l) => `${l[3]}.js` === f)) continue;
  for (const g of (await import(new URL(f, DIR))).default.glossary ?? []) later.add(g.term.toLowerCase());
}
for (const [code, L, E, slug] of LESSONS) {
  ok(L.slug === slug && ['draft', 'reviewed'].includes(L.status), `${code}: slug and status`);
  ok(L.examples.length === 3 && L.examples.every((x) => x.fictional && x.steps.length >= 3), `${code}: three fictional examples`);
  ok(L.references.length >= 2 && L.references.length <= 6 && L.references.every((x) => x.checked === null || /^\d{4}-\d{2}-\d{2}$/.test(x.checked)), `${code}: references dated`);
  L.checks.forEach((c) => ok(near(c.value, c.shown, (c.tol ?? 0.005) + 1e-9), `${code} check: ${c.what} (${c.value} v ${c.shown})`));
  ok(!/Sanderling|Petrov|Okonkwo|SANDERLING|PROJECT_DERIVED/.test(src(slug)), `${code}: no project material`);
  ok(L.glossary.every((g) => !later.has(g.term.toLowerCase())), `${code}: no term defined twice in F13 (${L.glossary.filter((g) => later.has(g.term.toLowerCase())).map((g) => g.term).join(', ')})`);
  const all = [...strings(L), ...strings([E.guided, E.independent, E.check])];
  ok(!all.some((s) => /\$\{|NaN|undefined|Infinity/.test(s)), `${code}: nothing prints raw`);
  ok(!/\b(he|she|his|her|hers|him)\b/i.test(all.join(' ').replace(/<[^>]+>/g, ' ')), `${code}: no gendered pronoun`);
  ok(E.guided.length >= 3 && E.guided.length <= 4 && E.independent.length >= 4 && E.independent.length <= 6 && E.check.length >= 5 && E.check.length <= 6, `${code}: exercise counts`);
  ok(['conceptual', 'numerical', 'applied'].every((k) => E.check.some((x) => x.kind === k)), `${code}: the check covers all three kinds`);
  const items = [...E.guided, ...E.independent, ...E.check].flatMap((x) => [x, ...(x.steps ?? [])]);
  ok(new Set(items.map((x) => x.id)).size === items.length && items.every((x) => x.id.startsWith(`f13-${code}-`)), `${code}: ids`);
  for (const x of items.filter((y) => y.type === 'num')) {
    ok(near(x.answer, x.check(), x.tol + 1e-9), `${x.id}: answer ${x.answer} v check ${x.check()}`);
    ok((x.wrong ?? []).every((y) => Math.abs(y.value - x.answer) > x.tol), `${x.id}: no wrong value is accepted as right`);
  }
  for (const [id, wd] of Object.entries(E.widgets)) {
    ok(L.demo.some((d) => d.widget === id), `${id} is shown in the lesson`);
    const grid = wd.inputs.reduce((acc, i) => acc.flatMap((o) => [i.min, i.value, i.max].map((x) => ({ ...o, [i.id]: x }))), [{}]);
    ok(grid.every((o) => { const r = wd.compute(o); return !/NaN|Infinity|undefined/.test(JSON.stringify([r.headline, r.rows, r.note])) && r.chart.series.every((s) => s.values.length === r.chart.x.values.length && s.values.every(Number.isFinite)); }), `${id}: finite at every combination of minimum, default and maximum`);
    ok(wd.inputs.every((i) => near(((i.value - i.min) / i.step) % 1, 0, 1e-6) || near(((i.value - i.min) / i.step) % 1, 1, 1e-6)), `${id}: defaults on the step grid`);
    ok(wd.inputs.every((i) => String(i.value).length < 7), `${id}: no floating-point noise in the defaults (${wd.inputs.map((i) => i.value)})`);
  }
}
ok(near(N.ptValue(250, N.PT_1992), 250 ** 0.88), 'the engine’s value function is the one printed in the exercises');

console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
