// Line-end labels: drawn only when every name fits beside the chart and none touch. node tests/charts.test.mjs
import { endLabelsFit } from '../assets/js/core/charts.js';

let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.error('FAIL', m); } };
const at = (y, width, x = 200) => ({ x, y, width });

ok(endLabelsFit([at(40, 60), at(90, 80)], 288), 'short names, well apart');
ok(endLabelsFit([at(40, 88)], 288), 'a name that ends exactly at the edge');
ok(!endLabelsFit([at(40, 60), at(90, 150)], 288), 'one name runs past the edge');
ok(!endLabelsFit([at(40, 60), at(48, 60)], 288), 'two names on top of each other');
ok(!endLabelsFit([at(48, 60), at(200, 60), at(40, 60)], 288), 'touching names need not be neighbours in the list, nor in order');
ok(endLabelsFit([at(40, 60), at(53, 60)], 288), 'one line of text apart is enough');
console.log(`charts: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
