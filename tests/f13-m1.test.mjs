// f13-m1.test.mjs — F13 Module 1: banks, central banks and insurance. Run: node tests/f13-m1.test.mjs
// Recomputes by hand what the lessons say, checks every numeric answer against its own check (steps included), runs the widgets
// at their defaults and extremes, and guards the module's rules: no risk-weighted capital in the bank lesson, real rates only
// with dates, the claim order stated as a policy term, simulated data labelled, and nothing of the project's.
import { BREAKWATER, CLAIM, COASTLINE, DATA_NOTES, DERIVED as D, EPISODE, POLICY, RUN, runOutcome } from '../assets/js/data/study/f13/case.js';
import { CLAIM_POOLS } from '../assets/js/data/study/f13/data.js';
import * as N from '../assets/js/core/institutions.js';
import bk from '../assets/js/data/study/f13/banks-and-bank-runs.js';
import * as bkx from '../assets/js/data/study/f13/banks-and-bank-runs.ex.js';
import cm from '../assets/js/data/study/f13/central-banks-and-monetary-policy.js';
import * as cmx from '../assets/js/data/study/f13/central-banks-and-monetary-policy.ex.js';
import ip from '../assets/js/data/study/f13/insurance-and-pooling-risk.js';
import * as ipx from '../assets/js/data/study/f13/insurance-and-pooling-risk.ex.js';

let pass = 0, fail = 0;
const ok = (cond, what) => { if (cond) pass++; else { fail++; console.error(`  ✗ ${what}`); } };
const near = (a, b, tol, what) => ok(Math.abs(a - b) <= tol, `${what}: ${a} is not ${b}`);
const text = (L) => JSON.stringify(L);
const has = (L, s, what = s) => ok(text(L).includes(s), `${L.slug} should say “${what}”`);
const defaults = (w) => Object.fromEntries(w.inputs.map((i) => [i.id, i.value]));
const run = (w, over = {}) => w.compute({ ...defaults(w), ...over });

const LESSONS = [[bk, bkx, 'bk'], [cm, cmx, 'cm'], [ip, ipx, 'ip']];

// ---------------------------------------------------------------- structure and the module's rules
for (const [L, X, code] of LESSONS) {
  ok(['draft', 'reviewed'].includes(L.status), `${L.slug}: status`);
  ok(L.examples.length === 3 && ['simple', 'challenging', 'applied'].every((v, i) => L.examples[i].level === v), `${L.slug}: three examples in order`);
  ok(L.references.length >= 2 && L.references.length <= 6, `${L.slug}: 2 to 6 references`);
  ok(L.references.every((r) => r.checked === null || /^2026-\d\d-\d\d$/.test(r.checked)), `${L.slug}: references dated or null`);
  const both = text(L) + text(X);
  ok(!/Sanderling|Petrov|Okonkwo/i.test(both), `${L.slug}: no project material`);
  ok(!/\$\{|undefined|NaN|Infinity/.test(both), `${L.slug}: no raw template or bad number`);
  ok(!/\d\.\d{7,}/.test(text({ ...L, checks: [] }) + text(X)), `${L.slug}: no floating noise`);   // `checks` is never printed
  const items = [...X.guided, ...X.independent, ...X.check];
  ok(items.every((e) => e.id.startsWith(`f13-${code}-`)), `${L.slug}: ids`);
  ok(new Set(items.map((e) => e.id)).size === items.length, `${L.slug}: ids are unique`);
  ok(!X.check.some((e) => e.type === 'short'), `${L.slug}: no short answer in the check`);
  for (const k of ['conceptual', 'numerical', 'applied']) ok(X.check.some((e) => e.kind === k), `${L.slug}: a ${k} check item`);
  for (const e of items.flatMap((x) => (x.type === 'steps' ? x.steps : [x]))) {
    if (e.type !== 'num') continue;
    near(e.check(), e.answer, e.tol, `${e.id}: answer`);
    for (const w of e.wrong || []) ok(Math.abs(w.value - e.answer) > e.tol, `${e.id}: wrong value ${w.value} would be marked right`);
  }
  for (const [name, w] of Object.entries(X.widgets)) {
    if (w.type !== 'formula') continue;
    for (const pick of ['value', 'min', 'max']) {
      const r = w.compute(Object.fromEntries(w.inputs.map((i) => [i.id, i[pick]])));
      ok(!/NaN|Infinity|undefined|null/.test(JSON.stringify(r)), `${name} at ${pick}`);
    }
    for (const i of w.inputs) for (const pick of ['min', 'max']) ok(!/NaN|Infinity|undefined|null/.test(JSON.stringify(run(w, { [i.id]: i[pick] }))), `${name}: ${i.id} at ${pick}`);
  }
}

// ---------------------------------------------------------------- banks and bank runs
near((69.0 - 25.4) / 1315, D.bank.income.nim, 1e-9, 'net interest margin');
has(bk, '3.32%'); has(bk, '11.5%'); has(bk, '11.25%');
ok(!/risk-weighted assets|7\.66/i.test(text(bk) + text(bkx)), 'bk leaves risk weights and the marked ratio to “Financial regulation”');
ok(!/per account/.test(text(bk)) || /<b>not<\/b> per account/.test(text(bk)), 'bk: the limit is not per account');
near(78 - 21 - 34 - 18 - 6, D.episode.without.rows[3].reserves, 1e-9, 'Thursday without the loan');
near(71 - (72 / 0.75 - 72), runOutcome(398, 0.25).markedEquity, 1e-9, 'run at 25% off');
near(71 - 72, runOutcome(398, 0.5).markedEquity, 1e-9, 'run at 50% off');
near(runOutcome(397, 0.5).markedEquity, 0, 1e-9, 'a $397 million run at 50% off leaves nothing');
ok(runOutcome(398, 0.49).markedEquity > 0 && runOutcome(398, 0.5).markedEquity < 0, 'the demo’s 49% and 50% straddle zero');
has(bk, '49.7%'); has(bk, '$237,500'); has(bk, 'On 12 March 2023'); has(bk, 'third quarter of 2026');
near(0.2375 / 11.7, 0.02, 0.0005, 'the loan cost about 2% of a year’s profit');
ok(run(bkx.widgets['bk-run']).headline.value === '−$1.0 million', 'run explorer default');
ok(run(bkx.widgets['bk-week']).headline.value === '$57.0 million', 'week default');
ok(run(bkx.widgets['bk-week'], { loan: 0 }).headline.value === '−$1.0 million', 'week without a loan');
near(105 - 22 - 72, runOutcome(398, 0.5).bookEquity, 1e-9, 'published equity after the run at 50% off'); has(bk, '= $11 million');
near((21 + 34 + 18 + 6) / 1204, 0.066, 0.0005, 'withdrawals to Thursday as a share of deposits'); has(bk, 'only 6.6% of its deposits');
{ // the picture: the four bars meet and end where withdrawals do
  const svg = bk.theory.find((b) => b.figure).figure.svg;
  const r = [...svg.matchAll(/<rect x="([\d.]+)" y="50" width="([\d.]+)"/g)].map((m) => [+m[1], +m[2]]);
  ok(r.length === 4 && r.every(([x, w], i) => i === 0 || Math.abs(x - (r[i - 1][0] + r[i - 1][1])) < 1e-6), 'bars meet');
  near(r[3][0] + r[3][1], 30 + 1.5 * RUN.withdrawals.all, 1e-6, 'bars end at 398');
}
ok(COASTLINE.assets.cash === 78 && EPISODE.loan.amount === 60, 'the figures the prose is built on');

// ---------------------------------------------------------------- central banks and monetary policy
near(N.taylor({ inflation: 2.9, gap: 0.5, neutral: 1 }), 4.6, 1e-9, 'Taylor rule in percent, neutral rate 1');
near(N.taylor({ inflation: 2.9, gap: 0.5, neutral: 2 }), 5.6, 1e-9, 'Taylor rule in percent, neutral rate 2');
ok(4.6 > POLICY.range[0] * 100 && 4.6 < POLICY.range[1] * 100, '4.60% is inside the story’s range, as the table says');
has(cm, 'Work in percents throughout'); has(cm, '$97.22'); has(cm, '7.24%'); ok(!/7\.45%|7\.71%/.test(text(cm)), 'cm shows one equity ratio; the official one belongs to “Financial regulation”'); has(cm, '$954.65');
has(cm, 'On 9 December 2026 the FOMC'); has(cm, '4.00–4.25%'); has(cm, 'on 22 December 2026'); has(cm, '26 March 2020');
for (const real of ['4.00–4.25%', '4.15%']) for (const b of cm.theory.filter((x) => text(x).includes(real))) ok(/2026/.test(text(b)), `cm prints ${real} only beside its date`);
ok(cm.concept[0].case.includes('not a forecast'), 'cm labels the 2031 rates as invented');
near((388 - (720 * 0.4 + 190 + 60)) * 0.01, D.policy.rateRise.change, 1e-9, 'a one-point rise for Coastline');
near(50e6 * 0.0007 / 360, D.policy.floorTrade, 1e-6, 'one night’s arithmetic');
{
  const w = cmx.widgets['cm-taylor'], a = run(w), b = run(w, { pi: 3.9 });
  ok(a.headline.value === '4.60%' && b.headline.value === '6.10%', 'one point of inflation adds 1.5 points');
  ok(a.rows[4][1] === 'Inside it', 'the default is inside the range');
  const bank = cmx.widgets['cm-bank'];
  ok(run(bank).headline.value === '−$1.50 million', 'bank widget default');
  ok(/^\$/.test(run(bank, { pass: 19 }).headline.value) && /^−/.test(run(bank, { pass: 20 }).headline.value), 'break-even pass-through is between 19% and 20%');
}

// ---------------------------------------------------------------- insurance and pooling risk
near(0.03 * 32500 / 0.65, D.insurance.premium, 1e-9, 'premium');
near(18400 * 45000 / 60000 - 2500, D.insurance.claim.payment, 1e-9, 'Lantern’s claim');
has(ip, CLAIM.orderText, 'the order of the claim calculation is a term of Breakwater’s policy');
for (const e of [...ipx.guided, ...ipx.independent, ...ipx.check].filter((x) => /80% clause with/.test(x.prompt))) ok(/then(<\/b>)? subtract/.test(e.prompt), `${e.id} states the order`);
has(ip, 'has two meanings'); has(ip, 'In health insurance'); has(ip, 'In property insurance');
ok(ip.glossary.find((g) => g.term === 'Law of large numbers')?.def === 'As an experiment is repeated more and more times, the relative frequency of an event tends to get closer to its probability, and the average of the results to the expected value.', 'law of large numbers, b04 wording');
near(32500 * Math.sqrt(0.03 * 0.97) * Math.sqrt(1 / 10000 + (1 - 1 / 10000) * 0.01), D.insurance.correlated[3].sd, 1e-6, 'linked pool of 10,000');
near(0.03 * (32500 - 2500), 900, 1e-9, 'average claim after the deductible'); has(ip, '3% × $30,000 = $900');
ok(!/careful|careless/i.test(text(ip.theory.filter((b) => /adverse selection/.test(b.p || ''))) + text(ip.examples[2]).replace(/[^.]*flue[^.]*/g, '')), 'adverse selection is told as hidden risk, not as carelessness (that is moral hazard)');
near((38.4 + 14.88) / 48, D.insurance.years[2030].combined, 1e-9, '2030 combined ratio');
near(BREAKWATER.years[2030].premiums - 38.4 - 14.88 + 3.6, -1.68, 1e-9, '2030 result');
ok(ipx.widgets['ip-years'].note.startsWith(DATA_NOTES.pools) && /simulated/i.test(ipx.widgets['ip-years'].title), 'the simulated pools are labelled');
{ // the chart's model is not the table's: the note gives both and says why, with long-run values worked out here by hand
  const one = 0.03 * 32500 ** 2 * 1.25 - 975 ** 2, year = (p) => (p * 32500 ** 2 * 1.25 - (p * 32500) ** 2) / 2500, q = 0.07 / 3;
  near(Math.sqrt(one / 2500), 124, 0.5, 'long-run sd, unrelated');
  near(Math.sqrt(0.1 * year(0.09) + 0.9 * year(q) + 0.09 * ((0.09 - q) * 32500) ** 2), 662, 0.5, 'long-run sd, storm years');
  for (const x of ['$111', '$565', '$124', '$662', '$117', '$730', '9%', '2.3%']) ok(ipx.widgets['ip-years'].note.includes(x), `the chart’s note gives ${x}`);
}
ok(CLAIM_POOLS.shared[2500].filter((x) => x > 2000).length >= 3, 'storm years are visible in the chart');
near(CLAIM_POOLS.shared[2500].filter((x) => x > 2000).length / CLAIM_POOLS.years, 0.1, 0.05, '“about one year in ten” in the chart');
{ // widening a linked pool stops helping; widening an unlinked one does not
  const w = ipx.widgets['ip-pool'], sd = (n, rho) => +run(w, { n, rho }).headline.value.replace(/\D/g, '');
  ok(sd(400, 0) === 277 && sd(100, 0) === 554, 'four times the policies halves the uncertainty');
  ok(sd(10_000, 0.01) === 557 && sd(10_000, 0) === 55, 'the floor under a linked pool');
}

console.log(`${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
