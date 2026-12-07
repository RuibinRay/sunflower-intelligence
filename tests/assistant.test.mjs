// assistant.test.mjs — the parts of Learn › Model assistant that don't need a language model: writing numbers into
// the valuation template without disturbing it, reading Word and Excel files as text, and the bookkeeping around a
// request (what goes back as the assistant turn, what a request cost). Run: node tests/assistant.test.mjs
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { patchWorkbook, patchSheetXml, excelDate } from '../assets/js/core/xlsx-patch.js';
import { workbookToText, docxToText, toBase64, ext } from '../assets/js/core/ai-files.js';
import { echoContent, costOf, estimateTokens, key } from '../assets/js/core/ai.js';
import { INPUT_LINES, INFO_ROWS, YEAR_COLS, INPUT_SHEET } from '../assets/js/data/valuation-inputs.js';

const require = createRequire(import.meta.url);
const XLSX = require('../assets/vendor/xlsx.full.min.js');
let pass = 0, fail = 0;
const eq = (what, got, want) => { if (JSON.stringify(got) === JSON.stringify(want)) pass++; else { fail++; console.log(`✗ ${what}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`); } };
const ok = (what, cond) => eq(what, !!cond, true);

// ---- sheet XML
const xml = '<row r="28"><c r="B28" t="inlineStr"><is><t>Revenue</t></is></c><c r="D28" s="7"><v>226954</v></c><c r="E28" s="7"><f>D28*2</f><v></v></c><c r="F28" s="9"/></row>';
let r = patchSheetXml(xml, { D28: 100.5, E28: 'A & B <x>', F28: 3, G28: 1, B28: null });
ok('number replaces a number and keeps the style', r.xml.includes('<c r="D28" s="7"><v>100.5</v></c>'));
ok('text is escaped and replaces a formula', r.xml.includes('<c r="E28" s="7" t="inlineStr"><is><t xml:space="preserve">A &amp; B &lt;x&gt;</t></is></c>') && !r.xml.includes('<f>'));
ok('a self-closed cell is filled', r.xml.includes('<c r="F28" s="9"><v>3</v></c>'));
eq('a cell the sheet lacks is reported, not invented', r.missing, ['G28']);
ok('null leaves a cell alone', r.xml.includes('<t>Revenue</t>'));
ok("'' empties a cell and keeps the style", patchSheetXml(xml, { D28: '' }).xml.includes('<c r="D28" s="7"/>'));
ok('D2 does not match D28', patchSheetXml(xml, { D2: 1 }).missing.length === 1);
eq('Excel day number', [excelDate('2026-08-30'), excelDate('1900-03-01'), excelDate('nope')], [46264, 61, null]);

// ---- the real template: every input cell exists, and patching changes only what was asked
const tpl = new Uint8Array(readFileSync(new URL('../assets/downloads/sunflower-company-valuation-template.xlsx', import.meta.url)));
const cells = { [`D${INFO_ROWS.name}`]: 'Test & Co', [`D${INFO_ROWS.fye}`]: excelDate('2025-12-31') };
for (const col of YEAR_COLS) { cells[`${col}${INFO_ROWS.fy}`] = 2021 + YEAR_COLS.indexOf(col); cells[`${col}${INFO_ROWS.end}`] = ''; for (const l of INPUT_LINES) cells[`${col}${l.row}`] = l.row * 10 + YEAR_COLS.indexOf(col); }
const patched = patchWorkbook(XLSX, tpl, INPUT_SHEET, cells);
eq('every input cell is in the template', patched.missing, []);
eq('31 input lines', INPUT_LINES.length, 31);
const a = XLSX.read(tpl, { type: 'array', cellFormula: true }), b = XLSX.read(patched.bytes, { type: 'array', cellFormula: true });
eq('same sheets', b.SheetNames, a.SheetNames);
eq('values written', [b.Sheets.Inputs.D5.v, b.Sheets.Inputs.H28.v, b.Sheets.Inputs.D60.v, b.Sheets.Inputs.E25.v], ['Test & Co', 284, 600, 2022]);
ok('emptied cells are empty', !b.Sheets.Inputs.D26 || b.Sheets.Inputs.D26.v === undefined);
let other = 0;
for (const name of a.SheetNames) for (const addr of Object.keys(a.Sheets[name])) { if (addr[0] === '!' || (name === INPUT_SHEET && addr in cells)) continue; if (JSON.stringify([a.Sheets[name][addr].v, a.Sheets[name][addr].f]) !== JSON.stringify([b.Sheets[name][addr]?.v, b.Sheets[name][addr]?.f])) other++; }
eq('no other cell changed', other, 0);
const zipA = XLSX.CFB.read(tpl, { type: 'array' }), zipB = XLSX.CFB.read(patched.bytes, { type: 'array' });
eq('same parts in the file (styles, charts, drawings)', zipB.FullPaths.slice().sort(), zipA.FullPaths.slice().sort());
ok('market inputs are not touched', b.Sheets.Inputs[`D${INFO_ROWS.price}`].v === a.Sheets.Inputs[`D${INFO_ROWS.price}`].v);

// ---- files as text
const wbText = workbookToText(XLSX, new Uint8Array(readFileSync(new URL('../assets/data/study/lantern-shop-workbook.xlsx', import.meta.url))));
ok('workbook text names sheets and cells', wbText.text.startsWith('### Sheet: About\nA1=') && wbText.formulas > 0 && !wbText.truncated);
ok('formulas are shown in braces', /=\S.* \{=/.test(wbText.text));
ok('the cap on cells is honoured', workbookToText(XLSX, tpl, { maxCells: 50 }).truncated);
eq('an unopened template reports no formulas with results', workbookToText(XLSX, tpl).formulas, 0);
const z = XLSX.CFB.utils.cfb_new();
XLSX.CFB.utils.cfb_add(z, 'word/document.xml', Buffer.from('<w:document><w:body><w:p><w:r><w:t>Target $370.86 &amp; SELL</w:t></w:r></w:p><w:p w:x="1"><w:r><w:t xml:space="preserve">WACC is </w:t></w:r><w:r><w:t>8.4%</w:t></w:r></w:p><w:p></w:p></w:body></w:document>'));
eq('docx paragraphs', docxToText(XLSX, new Uint8Array(XLSX.CFB.write(z, { fileType: 'zip', type: 'buffer' }))), 'Target $370.86 & SELL\nWACC is 8.4%');
eq('base64', toBase64(new Uint8Array([72, 105, 33])), 'SGkh');
eq('extensions', [ext('a.PDF'), ext('10-k.htm'), ext('none')], ['pdf', 'htm', '']);

// ---- request bookkeeping
const T = { type: 'thinking', thinking: '', signature: 's' }, X = { type: 'text', text: 'hi' }, F = { type: 'fallback' };
eq('a normal turn goes back unchanged', echoContent([T, X]), [T, X]);
eq('thinking before a fallback is dropped, after it kept', echoContent([T, X, F, T, X]), [X, F, T, X]);
eq('cost of a request', +costOf({ input_tokens: 100000, output_tokens: 2000, cache_read_input_tokens: 40000, cache_creation_input_tokens: 10000 }).usd.toFixed(4), 0.988);
eq('token estimate', estimateTokens({ chars: 350000, pdfBytes: 0 }), 100000);
eq('key shape', [key.looksValid('sk-ant-api03-abcdefghijklmnopqrstuvwx'), key.looksValid('hello'), key.looksValid('')], [true, false, false]);

console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
