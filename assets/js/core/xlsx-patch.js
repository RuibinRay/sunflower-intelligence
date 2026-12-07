// xlsx-patch.js — change the values of a few cells in an existing .xlsx without touching anything else: styles,
// formulas, charts and column widths stay exactly as they were. An .xlsx is a zip of XML files; this opens the zip
// (with the CFB reader inside the vendored SheetJS), rewrites the <c> elements of one worksheet, and zips it again.
// SheetJS Community Edition can't do this through its normal API because it drops styling when it writes.
// Pure functions: the caller passes the XLSX global, so the same code runs in the browser and under Node tests.

const dec = (u8) => new TextDecoder().decode(u8);
const enc = (s) => new TextEncoder().encode(s);
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const reEsc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function entry(XLSX, zip, path) {
  const want = path.replace(/^\//, '');
  const i = zip.FullPaths.findIndex((p) => p.replace(/^Root Entry\//, '') === want);
  if (i < 0) throw new Error(`The workbook has no part “${want}”.`);
  return zip.FileIndex[i];
}

/** The zip path of the worksheet called `name`, read from xl/workbook.xml and its relationships. */
export function sheetPath(XLSX, zip, name) {
  const wb = dec(entry(XLSX, zip, 'xl/workbook.xml').content);
  const tag = [...wb.matchAll(/<sheet\b[^>]*>/g)].map((m) => m[0]).find((t) => new RegExp(`\\bname="${reEsc(esc(name))}"`).test(t));
  if (!tag) throw new Error(`The workbook has no sheet called “${name}”.`);
  const rid = /\br:id="([^"]+)"/.exec(tag)?.[1];
  const rels = dec(entry(XLSX, zip, 'xl/_rels/workbook.xml.rels').content);
  const rel = [...rels.matchAll(/<Relationship\b[^>]*>/g)].map((m) => m[0]).find((t) => new RegExp(`\\bId="${reEsc(rid)}"`).test(t));
  const target = /\bTarget="([^"]+)"/.exec(rel || '')?.[1];
  if (!target) throw new Error(`Could not find the file for sheet “${name}”.`);
  return target.startsWith('/') ? target.slice(1) : `xl/${target}`;
}

/** Excel's day number for a calendar date given as "YYYY-MM-DD" (1900 date system). */
export function excelDate(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso));
  if (!m) return null;
  return Math.round(Date.UTC(+m[1], +m[2] - 1, +m[3]) / 86400000) + 25569;
}

/** Sets cells in worksheet XML. `cells` maps an address ("D28") to a number, a string, or '' to empty the cell. The cell must already
 *  exist in the sheet (the template's input cells all do); its style is kept and any formula in it is removed. */
export function patchSheetXml(xml, cells) {
  let out = xml;
  const missing = [];
  for (const [addr, value] of Object.entries(cells)) {
    if (value == null || (typeof value === 'number' && !Number.isFinite(value))) continue;
    const re = new RegExp(`<c r="${addr}"((?:\\s[^>]*?)?)(?:/>|>[\\s\\S]*?</c>)`);
    const m = re.exec(out);
    if (!m) { missing.push(addr); continue; }
    const style = /\bs="(\d+)"/.exec(m[1])?.[1];
    const s = style ? ` s="${style}"` : '';
    const cell = value === '' ? `<c r="${addr}"${s}/>` : typeof value === 'number'
      ? `<c r="${addr}"${s}><v>${value}</v></c>`
      : `<c r="${addr}"${s} t="inlineStr"><is><t xml:space="preserve">${esc(value)}</t></is></c>`;
    out = out.slice(0, m.index) + cell + out.slice(m.index + m[0].length);
  }
  return { xml: out, missing };
}

/** Returns a new .xlsx (Uint8Array) with the given cells of one sheet replaced. */
export function patchWorkbook(XLSX, bytes, sheetName, cells) {
  const zip = XLSX.CFB.read(bytes, { type: 'array' });
  const path = sheetPath(XLSX, zip, sheetName);
  const file = entry(XLSX, zip, path);
  const { xml, missing } = patchSheetXml(dec(file.content), cells);
  file.content = enc(xml);
  file.size = file.content.length;
  const out = XLSX.CFB.write(zip, { fileType: 'zip', type: 'array', compression: true });
  return { bytes: out instanceof Uint8Array ? out : new Uint8Array(out), missing };
}
