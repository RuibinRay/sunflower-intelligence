// f13-m4.test.mjs — F13 module 4 (Rules and ethics): every claim the two lessons make about the case holds when
// recomputed by hand, every exercise's answer agrees with its check, ethics items state the facts their keys need, and
// the widgets give finite output at their defaults and extremes.
// Run: node tests/f13-m4.test.mjs
import { readFileSync, readdirSync } from 'node:fs';
import * as C from '../assets/js/data/study/f13/case.js';
import { DERIVED as F04D } from '../assets/js/data/study/f04/case.js';
import FR from '../assets/js/data/study/f13/financial-regulation.js';
import ES from '../assets/js/data/study/f13/ethics-and-professional-standards.js';
import * as FRX from '../assets/js/data/study/f13/financial-regulation.ex.js';
import * as ESX from '../assets/js/data/study/f13/ethics-and-professional-standards.ex.js';

let pass = 0, fail = 0;
const ok = (cond, what) => { if (cond) pass++; else { fail++; console.error(`✗ ${what}`); } };
const near = (a, b, tol = 1e-6) => Math.abs(a - b) <= tol;
const defaults = (w) => Object.fromEntries(w.inputs.map((i) => [i.id, i.value]));
const run = (w, over = {}) => w.compute({ ...defaults(w), ...over });
const strip = (s) => s.replace(/<[^>]+>/g, '');
const text = (L) => strip(JSON.stringify(L));
const has = (L, s, what = s) => ok(text(L).includes(s), `the lesson says: ${what}`);
const dir = new URL('../assets/js/data/study/f13/', import.meta.url);
const src = (slug) => readFileSync(new URL(`${slug}.js`, dir), 'utf8') + readFileSync(new URL(`${slug}.ex.js`, dir), 'utf8');
const D = C.DERIVED, K = C.COASTLINE;
const LESSONS = [['fr', FR, FRX, 'financial-regulation'], ['es', ES, ESX, 'ethics-and-professional-standards']];
const flat = (X) => [...X.guided, ...X.independent, ...X.check].flatMap((x) => (x.type === 'steps' ? x.steps : [x]));
const find = (X, id) => [...X.guided, ...X.independent, ...X.check].find((x) => x.id === id);

// ---------------------------------------------------------------- financial regulation: capital
const rwa = 78 * 0 + 122 * 0 + 240 * 0.2 + 204 * 0.5 + 716 + 58 + 90 * 0.4;
ok(near(rwa, 960) && near(D.capital.rwa.total, rwa), 'risk-weighted assets are $960 million');
const cet1 = 105 + 9 - 6, marked = 105 - 6 - 34 * 0.75;
ok(near(cet1 / rwa, 0.1125) && near(D.capital.cet1Ratio, cet1 / rwa), 'CET1 is 11.25%');
ok(near(marked, 73.5) && near(D.capital.marked, marked) && near(marked / rwa * 100, 7.65625, 1e-9), 'marked CET1 is $73.5 million, 7.66%');
ok(near((cet1 - 9) / rwa * 100, 10.3125, 1e-9), 'with the add-back removed the ratio is 10.31%');
['11.25%', '7.66%', '10.31%', '14.17%', '7.71%', '$40.8 million', '$54.4 million', '$6.3 million', '$583 million', '$90 million', '$1.05 million', '$0.525 million'].forEach((s) => has(FR, s));
ok(near((cet1 - marked) / cet1, 1 / 3, 0.02), '“about a third” of the reported capital is gone');
ok(near(cet1 / 0.07 - rwa, 582.857, 0.001) && near(marked / 0.07 - rwa, 90, 1e-9), 'room for new business loans: $583 million reported, $90 million marked');
ok(near((cet1 - 0.07 * rwa) / 0.75 / 920, 0.05913, 1e-5), 'the pre-tax room is 5.9% of all loans');
ok(marked / rwa > 0.07 && cet1 / 1400 > 0.03, 'Coastline is above the 7% line marked, and above 3% leverage');
ok(C.RULEBOOK.minimumCet1 === 0.045 && C.RULEBOOK.buffer === 0.025 && C.RULEBOOK.line === 0.07, 'the rulebook: 4.5% + 2.5% = 7%');
ok(6 > 4.5 && 6 < 7, 'the mistake’s 6% bank is inside its buffer');
// liquidity
const out = 620 * 0.03 + 186 * 0.1 + 130 * 0.25 + 108 * 0.1 + 160 * 0.4 + 20 + 90 * 0.1, hqla = 188 + 138 * 0.85;
ok(near(out, 173.5) && near(D.liquidity.outflow, out) && near(hqla, 305.3) && near(D.liquidity.hqla, hqla), 'LCR parts: outflow 173.5, liquid assets 305.3');
ok(near(D.liquidity.ratio, hqla / (out - 12), 1e-9) && near(hqla / (out - 12), 1.8904, 1e-4), 'the LCR is 189%');
ok(138 * 0.85 / hqla < 0.4 && 12 < 0.75 * out, 'agency bonds are under the 40% cap and inflows under the 75% cap');
ok(near((32.5 + 10.8 + 64) / 398, 0.2696, 1e-4) && hqla < 398, '27% of uninsured deposits assumed to leave; liquid assets would not cover them all');
ok(/self-test/.test(text(FR)) && /applies to large banks/.test(text(FR)), 'the LCR is labelled a self-test under a large-bank rule');
// risk shifting, resolution, the cost of capital
const shift = (e) => { const owed = (100 - e) * 1.02; return { safe: 102 - owed, risky: 0.5 * Math.max(0, 112 - owed) + 0.5 * Math.max(0, 88 - owed), fund: 0.5 * Math.max(0, owed - 88) }; };
[[5, 5.1, 7.55, 4.45], [20, 20.4, 18.4, 0]].forEach(([e, s, r, f], i) => {
  const h = shift(e), d = D.regulation.shifting[i];
  ok(near(h.safe, s, 1e-9) && near(h.risky, r, 1e-9) && near(h.fund, f, 1e-9) && near(d.ownersSafe, s, 1e-9) && near(d.ownersRisky, r, 1e-9) && near(d.fundLoss, f, 1e-9), `risk shifting at $${e} of equity`);
});
const sw = 100 - 92 / 1.02;
ok(near(shift(sw).safe, shift(sw).risky, 1e-9) && near(sw, 9.8039, 1e-4), 'owners switch at $9.80');
ok(near(500 / 560, D.regulation.gullRock.dividend) && near(180 * 60 / 560, D.regulation.gullRock.uninsuredLoss, 1e-9) && near(380 * 60 / 560, D.regulation.gullRock.fundLoss, 1e-9), 'Gull Rock: 89.3 cents; losses 19.3 and 40.7');
ok(near(180 * 60 / 560 + 380 * 60 / 560, 60, 1e-9), 'Gull Rock’s losses add to the $60 million shortfall');
ok(near(D.regulation.capitalCost, 0.01 * (0.11 - 0.05 * 0.75), 1e-12) && near(D.regulation.benefit, 0.004 * 0.6, 1e-12), 'one point of capital: 7 basis points against 0.24% of output');
has(FR, 'All of these inputs are assumptions', 'the cost and benefit inputs are assumptions');
// dated facts, and what must not be said
has(FR, 'The real rules on 22 December 2026'); has(FR, 'take effect on 1 January 2028'); has(FR, 'certain securities');
ok(!/2031 (US )?rules/.test(text(FR.theory)) && !/19%|16%/.test(text(FR.theory)), 'fr states no 2031 real rule, and no claim that the final rule raises requirements');
ok(/strongest case for more/.test(text(FR)) && /strongest case for less/.test(text(FR)), 'fr gives the strongest case on each side');
ok(/before any fall in the return owners ask/.test(text(FR)), 'fr says the 7 basis points ignore a lower required return');

ok(/step from 11\.25% to 10\.31%, not the step to 7\.66%/.test(text(FR)) && !/7\.66% question/.test(text(FR)), 'the December 2026 rule is tied to available-for-sale losses, not to the marked ratio');
ok(/beyond that allowance/.test(text(FR.examples)) && /beyond any allowance/.test(find(FRX, 'f13-fr-g3').prompt), 'loan-loss room is measured beyond the allowance');
ok(/deposits with new equity/.test(find(FRX, 'f13-fr-i2').prompt), 'fr-i2 says which funding the equity replaces');

// the capital figure: bars and lines sit where the numbers say
{
  const fig = FR.theory.find((b) => b.figure).figure;
  const bars = [...fig.svg.matchAll(/<rect x="(\d+)" y="([\d.]+)" width="90" height="([\d.]+)"/g)].map((m) => m.slice(1).map(Number));
  ok(bars.length === 3 && bars.every(([, y, h]) => near(y + h, 220, 0.11)), 'three bars stand on the axis');
  [cet1 / rwa, (cet1 - 9) / rwa, marked / rwa].forEach((r, i) => ok(near(bars[i][2] / 15, r * 100, 0.01), `bar ${i + 1} is ${(r * 100).toFixed(2)} points high`));
  const lines = [...fig.svg.matchAll(/<line x1="60" y1="([\d.]+)" x2="490" y2="([\d.]+)"/g)].map((m) => Number(m[1]));
  ok([7, 4.5].every((p) => lines.some((y) => near((220 - y) / 15, p, 0.01))), 'the dashed lines sit at 7% and 4.5%');
  ok(fig.alt.length > 80 && !/#[0-9a-f]{3,6}\b/i.test(fig.svg), 'the figure has alt text and theme colours only');
}

// fr widgets
const cap = FRX.widgets['fr-capital'], gam = FRX.widgets['fr-gamble'];
ok(run(cap).headline.value === '11.25% and 7.66%', 'capital explorer starts at the case’s two ratios');
ok(run(cap, { rise: 2 }).headline.value.startsWith('11.25% and '), 'a rise in yields leaves the reported ratio alone');
{
  const m = (73.5 - (120 + 196) * 0.05 * 0.75) / 960 * 100;
  ok(run(cap, { rise: 1 }).headline.value === `11.25% and ${m.toFixed(2)}%`, 'one point of yield costs 5% of bond value, after tax, on the marked ratio');
  const both = run(cap, { loss: 40 }).chart.series;
  ok(near(both[0].values[0], (108 - 30) / 960 * 100, 0.006) && near(both[1].values[0], (73.5 - 30) / 960 * 100, 0.006), 'a $40 million loan loss takes $30 million off both');
}
ok(run(gam).headline.value === 'the risky project' && run(gam, { equity: 20 }).headline.value === 'the safe project', 'gamble widget agrees with the example at $5 and $20');
ok(run(gam, { equity: 9 }).headline.value === 'the risky project' && run(gam, { equity: 10 }).headline.value === 'the safe project', 'the switch falls between $9 and $10');
{
  const swOf = (g) => Number(run(gam, { good: g }).rows.at(-1)[1].replace('$', ''));
  ok(swOf(115) > swOf(112), 'a better good outcome needs more equity before owners stop (the demo’s claim)');
}

// ---------------------------------------------------------------- ethics: the case
const saves = F04D.monthlySavingForDeposit, saved = saves * (1.003 ** 50 - 1) / 0.003;
ok(near(saves, 914.19, 0.005) && near(saved, D.conduct.anaSaved, 1e-6) && near(saved, 49_236.46, 0.005), 'Ana has $49,236.46 after 50 deposits of $914.19');
const invested = saved * 0.9425, worst = invested * 0.75;
ok(near(saved * 0.0575, 2_831.10, 0.005) && near(invested, 46_405.36, 0.005) && near(worst, 34_804.02, 0.01), 'the charge is $2,831.10; after a bad year $34,804 is left');
ok(near((saved - worst) / saves, 15.79, 0.01), 'the loss is almost 16 months of saving');
ok(near(1 / 0.9425 - 1, 0.0610, 1e-4), 'the fund must rise 6.1% to recover the charge');
['$2,831.10', '$46,405.36', '$34,804', '$14,432', 'almost 16 months', '6.1%', '$61,991', '$71,348', '$9,357', '$4,800', '$900'].forEach((s) => has(ES, s));
const grow = (a, f, n = 10, r = 0.06) => { let v = a; for (let i = 0; i < n; i++) { v *= 1 + r; v -= v * f; } return v; };
ok(near(grow(37_700, 0.0085), D.conduct.beaumont.sold, 0.01) && near(grow(40_000, 0.0004), D.conduct.beaumont.index, 0.01), 'Beaumont’s two funds');
ok(D.conduct.churning.turnover === 6 && near(D.conduct.churning.breakEven, 0.08), 'turnover 6, break-even 8%');
ok(near(D.conduct.frontRun.gain, 900) && near(D.conduct.frontRun.clientLoses, 4_800), 'front-run: $900 against $4,800');
ok(C.CONDUCT.frontRun.client >= 10_000, 'the customer’s order is a block under the 10,000-share guide');
{
  const months = (Date.UTC(2032, 3, 1) - Date.UTC(2031, 5, 3)) / 864e5 / 30.44;
  ok(Math.round(months) === 10, 'April 2032 is ten months after 3 June 2031');
  ok(new Date(`${C.CONDUCT.recommendation.date}T12:00:00Z`).getUTCDay() === 2, '3 June 2031 is a Tuesday');
}
// capacity, membership and the limits of each ground
ok(C.PEOPLE.castellan.cfaMember === false && C.PEOPLE.alcott.cfaMember === true, 'Castellan is not a member; Alcott is');
has(ES, 'Robin Castellan is not a CFA Institute member'); has(ES, 'Alcott is a CFA Institute member, so Standard II(A) applies');
has(ES, 'fails Reg BI’s care obligation, on the time horizon and need that Ana stated'); has(ES, 'It is not law');
ok([FR, ES].every((L) => text(L).includes(C.CONDUCT.notice)), 'both lessons print the notice');
ok(!/\bguilty\b/i.test(text(ES)) && !/Hayes|Palombo/.test(src('ethics-and-professional-standards')), 'no one is called guilty, and no quashed conviction is attached to a name');
ok(!/Madoff[^.]*\$\d/.test(text(ES)) && !/\$\d+(\.\d+)? ?(bn|billion)[^.]*Madoff/.test(text(ES)), 'no Madoff loss total');
ok(/<i>may<\/i> have been unauthorised/.test(JSON.stringify(ES)) && /attempted manipulation/.test(text(ES)), 'Wells Fargo and LIBOR findings are stated as found');
ok(/disclosure alone cannot satisfy Reg BI/.test(text(ES)) && /written consent from everyone/.test(text(ES)) && !/printer/.test(text(ES)), 'FINRA, Standard IV(B) and the reach of insider-trading law are stated as their sources state them');
ok(near(100 + 35 + 50, 185), 'Wells Fargo’s 2016 penalties add to $185 million');
// every ethics choice item gives a capacity or a rule in its prompt
flat(ESX).filter((x) => ['mc', 'multi'].includes(x.type) && x.kind === 'applied' && !/^f13-es-i2/.test(x.id)).forEach((x) => ok(/(representative|adviser|member|director|broker-dealer)/.test(x.prompt) && /(Regulation Best Interest|Standard|interpretation|US law|US rules)/.test(x.prompt), `${x.id} states a capacity and a rule`));
{
  const alcott = find(ESX, 'f13-es-i6').prompt;
  ok([/CFA Institute member/, /in confidence/, /to be announced next week/, /\$3\.00 a share/, /does not know whether the director gains/].every((r) => r.test(alcott)), 'the Alcott item states every element');
  const plan = find(ESX, 'f13-es-i5').prompt;
  ok([/written plan/, /at the market price/, /knew nothing material/, /good faith/, /never changed it/, /waiting period ended/].every((r) => r.test(plan)), 'the trading-plan item states every condition the lesson teaches');
}

// es widget
const fees = ESX.widgets['es-fees'];
ok(run(fees).headline.value === '$9,357', 'fee explorer starts at Beaumont’s $9,357');
{
  const num = (s) => Number(s.replace(/[^\d−.]/g, '').replace('−', '-'));
  const r = run(fees).rows.map(([, v]) => num(v));
  ok(near(r[3] + r[4], 9_357, 1.01), 'the two parts of the gap add up');
  ok(num(run(fees, { load: 0 }).headline.value) < 9_357 && num(run(fees, { load: 0 }).headline.value) > 0, 'with no charge, part of the gap remains (the demo’s claim)');
  const idx = grow(40_000, 0.0004, 30), sold = grow(37_700, 0.0085, 30);
  ok(near(num(run(fees, { years: 30 }).headline.value), idx - sold, 1), '30 years by hand');
  ok(run(fees, { load: 0, fee: 0 }).headline.value.startsWith('−'), 'a cheaper fund with no charge comes out ahead, with a minus sign');
}

// ---------------------------------------------------------------- widgets: finite at defaults and extremes
const finiteDeep = (o) => (typeof o === 'number' ? Number.isFinite(o) : typeof o === 'string' ? !/NaN|Infinity|undefined|null/.test(o) : o && typeof o === 'object' ? Object.values(o).every(finiteDeep) : true);
for (const [code, , X] of LESSONS) for (const [id, w] of Object.entries(X.widgets)) {
  ok(id.startsWith(`${code}-`), `${id} carries its lesson’s code`);
  w.inputs.forEach((i) => ok(near((i.value - i.min) / i.step, Math.round((i.value - i.min) / i.step), 1e-6) && i.value >= i.min && i.value <= i.max, `${id}.${i.id}: the default is on the step grid`));
  const combos = w.inputs.reduce((acc, i) => acc.flatMap((c) => [i.min, i.value, i.max].map((v) => ({ ...c, [i.id]: v }))), [{}]);
  combos.forEach((c) => { const o = w.compute(c); ok(finiteDeep(o) && o.chart.series.length <= 3 && o.chart.series.every((s) => s.values.length === o.chart.x.values.length), `${id} at ${JSON.stringify(c)}`); });
}

// ---------------------------------------------------------------- exercises
for (const [code, , X] of LESSONS) {
  for (const [set, letter, lo, hi] of [['guided', 'g', 3, 4], ['independent', 'i', 4, 6], ['check', 'k', 5, 6]]) {
    ok(X[set].length >= lo && X[set].length <= hi, `${code}: ${X[set].length} ${set} items`);
    X[set].forEach((x, i) => ok(x.id === `f13-${code}-${letter}${i + 1}`, `${x.id} is numbered in order`));
  }
  ok(new Set(X.check.map((x) => x.kind)).size === 3, `${code}: the check mixes conceptual, numerical and applied`);
  for (const x of flat(X)) {
    if (x.type === 'num') {
      ok(typeof x.tol === 'number' && near(x.check(), x.answer, x.tol), `${x.id}: ${x.answer} against ${x.check()}`);
      (x.wrong || []).forEach((w) => ok(!near(w.value, x.answer, x.tol) && w.say.length > 10, `${x.id}: wrong value ${w.value} is wrong and explained`));
    }
    if (x.type === 'mc') {
      ok(x.options.every((_, i) => i === x.answer || x.feedback?.[i]), `${x.id}: feedback for every wrong option`);
      const len = x.options.map((o) => o.length), rest = len.filter((_, i) => i !== x.answer);
      ok(len[x.answer] <= Math.max(...rest), `${x.id}: the key is not the longest option (${len})`);
    }
    if (x.type === 'multi') ok(x.options.every((_, i) => x.answer.includes(i) || x.feedback?.[i]), `${x.id}: feedback for every wrong option`);
    if (x.type === 'classify') ok(new Set(x.answer).size === x.categories.length, `${x.id}: every category is used`);
  }
  const keys = flat(X).filter((x) => x.type === 'mc').map((x) => x.answer);
  ok(new Set(keys).size >= 3, `${code}: keys sit in different positions (${keys})`);
}
ok(find(FRX, 'f13-fr-i4').answer === 1 && 25 / 150 > 0.07 && 25 / 1000 < 0.03, 'fr-i4: CET1 met, leverage failed');
ok(6.2 > 4.5 && 6.2 < 7, 'fr-k4: 6.2% is inside the buffer');
ok(near(8.06 - 5.12, 2.94, 1e-9) && near(6.94 - 2.94, 4, 1e-9), 'fr-i5: owners gain $2.94, the fund loses $6.94, $4 is destroyed');
ok(near(22 + 48, 370 - 300, 1e-9), 'fr-g4: the losses add to the shortfall');

// ---------------------------------------------------------------- lesson-wide rules
const project = /Sanderling|Petrov|Okonkwo/;
for (const [code, L, X, slug] of LESSONS) {
  ok(['draft', 'reviewed'].includes(L.status) && L.slug === slug, `${code}: status and slug`);
  L.checks.forEach((c) => ok(near(c.value, c.shown, c.tol ?? 0.005), `${code} check: ${c.what} ${c.value} against ${c.shown}`));
  ok(L.references.length >= 2 && L.references.length <= 6 && L.references.every((r) => /^https:\/\//.test(r.url) && (r.checked === null || /^\d{4}-\d\d-\d\d$/.test(r.checked))), `${code}: references are linked and dated`);
  ok(L.examples.length === 3 && ['simple', 'challenging', 'applied'].every((v, i) => L.examples[i].level === v) && L.examples.every((e) => e.fictional && e.steps.length >= 3), `${code}: three examples, simple to applied, labelled fictional`);
  ok(L.mistakes.length >= 3 && L.mistakes.length <= 6 && L.summary.length >= 4 && L.summary.length <= 8, `${code}: mistakes and summary`);
  ok(!project.test(src(slug)), `${code}: no project material`);
  ok(!/'[^'\n`]*\$\{[^'\n`]*'/.test(src(slug).replace(/`(?:[^`\\]|\\.)*`/gs, '``')), `${code}: no \${…} inside a single-quoted string`);
  ok(!/\b(he|him|his|she|her|hers)\b/i.test(text(L) + text({ ...X, widgets: null })), `${code}: no gendered pronouns`);
  L.demo.forEach((d) => ok(!!X.widgets[d.widget], `${code}: demo widget ${d.widget} exists`));
}
// glossary: no term defined twice inside the course
{
  const seen = new Map();
  const slugs = readdirSync(dir).filter((f) => f.endsWith('.js') && !f.endsWith('.ex.js') && !/^(case|data|assess-|project)/.test(f));
  for (const f of slugs) {
    const L = (await import(new URL(f, dir))).default;
    (L?.glossary || []).forEach(({ term }) => { const k = term.toLowerCase(); ok(!seen.has(k), `“${term}” is defined in ${f} and ${seen.get(k)}`); seen.set(k, f); });
  }
}

console.log(`f13-m4: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
