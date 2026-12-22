// Chart text: names, axis titles and numbers are wrapped, thinned or left off so that they fit. node tests/charts.test.mjs
import { endLabelsFit, wrapLabel, keepLabels, barLabelPlan } from '../assets/js/core/charts.js';

let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.error('FAIL', m); } };
const at = (y, width, x = 200) => ({ x, y, width });

ok(endLabelsFit([at(40, 60), at(90, 80)], 288), 'short names, well apart');
ok(endLabelsFit([at(40, 88)], 288), 'a name that ends exactly at the edge');
ok(!endLabelsFit([at(40, 60), at(90, 150)], 288), 'one name runs past the edge');
ok(!endLabelsFit([at(40, 60), at(48, 60)], 288), 'two names on top of each other');
ok(!endLabelsFit([at(48, 60), at(200, 60), at(40, 60)], 288), 'touching names need not be neighbours in the list, nor in order');
ok(endLabelsFit([at(40, 60), at(53, 60)], 288), 'one line of text apart is enough');

// wrapping: 7 px a character
const px = (t) => t.length * 7, eq = (a, b, m) => ok(JSON.stringify(a) === JSON.stringify(b), `${m}: ${JSON.stringify(a)}`);
eq(wrapLabel('Net income', 100, px), ['Net income'], 'a name that fits stays whole');
eq(wrapLabel('Operating cash flow', 100, px), ['Operating cash', 'flow'], 'a long name breaks between words');
eq(wrapLabel('Depreciation cost', 50, px), ['Depreciation', 'cost'], 'a word is never split');
eq(wrapLabel('', 50, px), [''], 'an empty name');

// thinning numbers on an axis
eq(keepLabels([0, 50, 100], [30, 30, 30]), [true, true, true], 'all fit');
eq(keepLabels([0, 20, 40, 60], [30, 30, 30, 30]), [true, false, true, false], 'every second one');
eq(keepLabels([0, 20, 40, 60, 80], [30, 30, 30, 30, 30], 1), [false, true, false, true, false], 'the anchor (zero) is kept');

// names under bars
const plan = (names, band) => barLabelPlan(names, band, px);
eq(plan(['2030', '2031'], 60).mode, 'columns', 'short names');
eq(plan(['Net income', 'Operating cash flow'], 80), { mode: 'columns', lines: [['Net income'], ['Operating', 'cash flow']] }, 'names wrapped under their bars');
eq(plan(['Depreciation', 'Receivables'], 40).mode, 'rows', 'a word wider than its bar: turn the bars sideways');
eq(plan(['One two three four five', 'b'], 40).mode, 'rows', 'more than three lines: turn the bars sideways');
eq(plan(['2030', '2031', '2032'], 20), { mode: 'columns', lines: [['2030'], [], ['2032']] }, 'years are thinned, not turned');
eq(plan(Array.from({ length: 24 }, (_, i) => `Month ${i + 1}`), 20).mode, 'columns', 'a long run of names is thinned too');

console.log(`charts: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
