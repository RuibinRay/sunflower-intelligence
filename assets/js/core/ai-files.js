// ai-files.js — turns the files a learner picks into what a Messages request can carry. PDFs go as they are (the
// model reads the pages, tables included); everything else is reduced to plain text in the browser first: EDGAR's
// HTML filings, Word reports and Excel models. Pure functions except loadXLSX(), which adds the vendored SheetJS.

const td = (u8) => new TextDecoder().decode(u8);
export const ext = (name) => (/\.([a-z0-9]+)$/i.exec(name || '')?.[1] || '').toLowerCase();
export const MAX_PDF_BYTES = 22 * 1024 * 1024;   // base64 adds a third, and a request may be 32 MB

let xlsxLoading = null;
/** The vendored SheetJS as a global, loaded once on first use. */
export function loadXLSX(root = document.body.dataset.root || './') {
  if (globalThis.XLSX) return Promise.resolve(globalThis.XLSX);
  xlsxLoading ||= new Promise((resolve, reject) => {
    const sc = document.createElement('script');
    sc.src = `${root}assets/vendor/xlsx.full.min.js`;
    sc.onload = () => resolve(globalThis.XLSX);
    sc.onerror = () => reject(new Error('Could not load the spreadsheet reader.'));
    document.head.append(sc);
  });
  return xlsxLoading;
}

export function toBase64(u8) {
  let s = '';
  for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
  return btoa(s);
}

/** An HTML filing as text: one line per table row with cells separated by " | ", one line per paragraph. */
export function htmlToText(html) {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  doc.querySelectorAll('script, style, noscript, head, [style*="display:none"], [style*="display: none"]').forEach((n) => n.remove());
  doc.querySelectorAll('td, th').forEach((c) => c.append(' | '));
  doc.querySelectorAll('tr, p, div, br, li, h1, h2, h3, h4, h5, h6, table').forEach((b) => b.append('\n'));
  return (doc.body?.textContent || '')
    .replace(/ /g, ' ')
    .split('\n')
    .map((l) => l.replace(/[ \t]+/g, ' ').replace(/(\| )+\|/g, '|').replace(/^\s*\|\s*|\s*\|\s*$/g, '').trim())
    .filter((l) => l && l !== '|')
    .join('\n');
}

/** A .docx as text: its paragraphs in order (tables read row by row). */
export function docxToText(XLSX, u8) {
  const zip = XLSX.CFB.read(u8, { type: 'array' });
  const i = zip.FullPaths.findIndex((p) => /(^|\/)word\/document\.xml$/.test(p));
  if (i < 0) throw new Error('This does not look like a Word .docx file.');
  const xml = td(zip.FileIndex[i].content);
  const unesc = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
  return (xml.match(/<w:p[ >][\s\S]*?<\/w:p>/g) || [])
    .map((p) => unesc((p.match(/<w:t(?: [^>]*)?>[\s\S]*?<\/w:t>|<w:tab\/>|<w:br\/>/g) || []).map((t) => (t.startsWith('<w:t') && !t.startsWith('<w:tab') ? t.replace(/<[^>]+>/g, '') : ' ')).join('')))
    .filter((l) => l.trim())
    .join('\n');
}

const fmtNum = (v) => (Number.isInteger(v) ? String(v) : String(+v.toPrecision(8)));
/** A workbook as text: for every sheet, one line per row, each filled cell as ADDRESS=value, with the cell's
 *  formula in braces after it. Also reports how many formula cells have no stored result (a file that has never
 *  been opened and saved in Excel has formulas but no numbers). */
export function workbookToText(XLSX, u8, { maxCells = 14000 } = {}) {
  const wb = XLSX.read(u8, { type: 'array', cellFormula: true, cellDates: false });
  let formulas = 0, empty = 0, cells = 0, truncated = false;
  const parts = [];
  for (const name of wb.SheetNames) {
    const ws = wb.Sheets[name];
    if (!ws || !ws['!ref']) continue;
    const range = XLSX.utils.decode_range(ws['!ref']);
    const lines = [];
    for (let r = range.s.r; r <= range.e.r && !truncated; r++) {
      const row = [];
      for (let c = range.s.c; c <= range.e.c; c++) {
        const addr = XLSX.utils.encode_cell({ r, c }), cell = ws[addr];
        if (!cell) continue;
        const has = cell.v !== undefined && cell.v !== '';
        if (cell.f) { formulas++; if (!has) empty++; }
        if (!has && !cell.f) continue;
        const v = !has ? '?' : typeof cell.v === 'number' ? (cell.w && /[%$]|\d{4}-\d\d/.test(cell.w) ? cell.w.trim() : fmtNum(cell.v)) : String(cell.v).replace(/\s+/g, ' ').slice(0, 400);
        row.push(`${addr}=${v}${cell.f ? ` {=${cell.f.length > 140 ? `${cell.f.slice(0, 140)}…` : cell.f}}` : ''}`);
        if (++cells >= maxCells) { truncated = true; break; }
      }
      if (row.length) lines.push(row.join(' ; '));
    }
    parts.push(`### Sheet: ${name}\n${lines.join('\n')}`);
    if (truncated) break;
  }
  return { text: parts.join('\n\n'), sheets: wb.SheetNames, formulas, empty, cells, truncated };
}

/** Reads one picked file into { name, kind, block, chars, pdfBytes, info, text, bytes }. `block` is a Messages content
 *  block; `text` is the same text unwrapped and `bytes` the workbook itself, for the modes that use no model. */
export async function readForModel(file, { root } = {}) {
  const e = ext(file.name);
  const u8 = new Uint8Array(await file.arrayBuffer());
  if (e === 'pdf') {
    if (u8.length > MAX_PDF_BYTES) throw new Error(`${file.name} is ${(u8.length / 1048576).toFixed(0)} MB. A PDF can be at most 22 MB; download the 10-K as HTML from EDGAR instead, which is much smaller.`);
    return { name: file.name, kind: 'pdf', pdfBytes: u8.length, chars: 0, block: { type: 'document', source: { type: 'base64', media_type: 'application/pdf', data: toBase64(u8) }, title: file.name } };
  }
  let text, info = {};
  if (e === 'htm' || e === 'html' || e === 'xhtml') text = htmlToText(td(u8));
  else if (e === 'txt' || e === 'md' || e === 'csv') text = td(u8);
  else if (e === 'docx') text = docxToText(await loadXLSX(root), u8);
  else if (e === 'xlsx' || e === 'xlsm' || e === 'xls') { const w = workbookToText(await loadXLSX(root), u8); text = w.text; info = w; }
  else throw new Error(`${file.name}: this file type isn’t supported here.`);
  if (!text.trim()) throw new Error(`${file.name} has no readable text.`);
  return { name: file.name, kind: e, chars: text.length, pdfBytes: 0, info, text, bytes: /^xls/.test(e) ? u8 : null, block: { type: 'text', text: `<file name="${file.name.replace(/"/g, '')}">\n${text}\n</file>` } };
}
