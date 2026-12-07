// report-check.js — the report coach without a language model: fixed rules that read a draft equity research report
// (as plain text) next to the figures in the student's valuation workbook. It can do what a rule can do: find a
// number in the text that differs from its cell, find a required heading that is missing, find a table or figure
// with no source line under it, and point at forecast sentences that carry no reason word. It cannot judge whether
// an argument is good; every finding says what was matched so the student can see why it was raised.
// Pure functions. The result has the same shape as the language-model coach's, so the page draws both the same way.
import { MODEL_CELLS } from '../data/valuation-inputs.js?v=42';

export const SECTIONS = [
  { id: 'first', name: 'First page: rating, target price, current price, upside and a short thesis' },
  { id: 'biz', name: 'Business description', re: /\b(business|company) (description|overview|profile)\b/i },
  { id: 'ind', name: 'Industry overview and competitive positioning', re: /\bindustry\b|\bcompetitive (position|landscape|analysis)/i },
  { id: 'thesis', name: 'Investment summary (thesis)', re: /\binvestment (summary|thesis|case|highlights)\b/i },
  { id: 'val', name: 'Valuation', re: /^\W*(\d+[.)]?\s*)?valuation\b/i, any: /\bvaluation\b/i },
  { id: 'fin', name: 'Financial analysis', re: /\bfinancial (analysis|performance|review)\b/i },
  { id: 'risk', name: 'Investment risks', re: /\brisks?\b/i },
  { id: 'esg', name: 'Environmental, social and governance', re: /\bESG\b|environmental, social|\bgovernance\b|\bsustainability\b/i },
  { id: 'src', name: 'Sources under every table and chart' },
];
export const SECTION_NAMES = SECTIONS.map((s) => s.name);

/** The model's results, read from the cells listed in MODEL_CELLS. `stale` is true when the workbook has formulas
 *  but no stored results (never opened and saved in Excel). */
export function readModelFigures(XLSX, u8) {
  const wb = XLSX.read(u8, { type: 'array', cellFormula: true });
  const isValuation = ['Summary', 'WACC', 'DCF', 'Inputs'].every((n) => wb.SheetNames.includes(n));
  const figs = {};
  let found = 0;
  if (isValuation) {
    for (const [key, [sheet, addr, label, kind]] of Object.entries(MODEL_CELLS)) {
      const c = wb.Sheets[sheet]?.[addr];
      const v = c && c.v !== undefined && c.v !== '' ? c.v : null;
      if (v == null) continue;
      if (kind === 'text' ? typeof v !== 'string' && typeof v !== 'number' : typeof v !== 'number' || !Number.isFinite(v)) continue;
      figs[key] = { v, ref: `${sheet}!${addr}`, label, kind };
      found++;
    }
  }
  return { isValuation, figs, stale: isValuation && !figs.target && !figs.wacc, found, sheets: wb.SheetNames };
}

const NUM = String.raw`(-?\(?\d(?:[\d,]*\d)?(?:\.\d+)?\)?)`;
const PCT = String.raw`(-?\d+(?:\.\d+)?)\s?(?:%|percent|per cent)`;
const GAP = (n) => String.raw`[^.\n;]{0,${n}}?`;
/** What to look for in the prose for each model figure. Group 1 is always the number. */
const FIGURES = [
  { key: 'target', name: 'target price', money: true, res: [new RegExp(String.raw`(?:price target|target price|\bPT\b|\bTP\b)${GAP(50)}\$\s?${NUM}`, 'gi'), new RegExp(String.raw`\$\s?${NUM}\s+(?:price target|target price|target)\b`, 'gi')] },
  { key: 'price', name: 'current share price', money: true, res: [new RegExp(String.raw`(?:current|closing|last|share|stock|market) price${GAP(40)}\$\s?${NUM}`, 'gi')] },
  { key: 'upside', name: 'upside', pct: true, res: [new RegExp(String.raw`(?:upside|downside)${GAP(40)}${PCT}`, 'gi'), new RegExp(String.raw`${PCT}\s+(?:upside|downside)`, 'gi')] },
  { key: 'wacc', name: 'WACC', pct: true, res: [new RegExp(String.raw`(?:\bWACC\b|weighted average cost of capital)${GAP(40)}${PCT}`, 'gi'), new RegExp(String.raw`${PCT}\s+WACC\b`, 'gi')] },
  { key: 'g', name: 'terminal growth rate', pct: true, res: [new RegExp(String.raw`(?:terminal|perpetual|perpetuity|long[- ]term) growth(?: rate)?${GAP(40)}${PCT}`, 'gi'), new RegExp(String.raw`${PCT}\s+(?:terminal|perpetual|perpetuity) growth`, 'gi')] },
  { key: 'ke', name: 'cost of equity', pct: true, res: [new RegExp(String.raw`cost of equity${GAP(40)}${PCT}`, 'gi')] },
  { key: 'rf', name: 'risk-free rate', pct: true, res: [new RegExp(String.raw`risk[- ]free(?: rate)?${GAP(40)}${PCT}`, 'gi')] },
  { key: 'erp', name: 'equity risk premium', pct: true, res: [new RegExp(String.raw`(?:equity|market) risk premium${GAP(40)}${PCT}`, 'gi')] },
  { key: 'beta', name: 'beta', res: [new RegExp(String.raw`\bbeta\b${GAP(25)}\b(\d\.\d{1,3})\b(?!\s?%)`, 'gi')] },
];
const RATING = /(?:rating|recommend\w*|we (?:rate|initiate)|initiat\w+(?: coverage)?)[^.\n]{0,40}?\b(buy|hold|sell)\b|\b(BUY|HOLD|SELL)\b/g;

const toNum = (s) => { const neg = /^\(.*\)$/.test(s) || s.startsWith('-'); const v = parseFloat(s.replace(/[(),-]/g, '')); return neg ? -v : v; };
const decimals = (s) => (/\.(\d+)/.exec(s)?.[1].length ?? 0);
const words = (s) => (s.match(/\S+/g) || []).length;
const fmtModel = (f) => (f.kind === 'pct' ? `${(f.v * 100).toFixed(2)}%` : f.kind === 'usd' ? `$${f.v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : typeof f.v === 'number' ? String(+f.v.toFixed(3)) : String(f.v));

/** A quote of at most 25 words around a position: the sentence it sits in. */
function quoteAt(text, i, len) {
  let a = Math.max(text.lastIndexOf('\n', i), text.lastIndexOf('. ', i) + 1, 0);
  let b = text.indexOf('\n', i + len); if (b < 0) b = text.length;
  const stop = text.slice(i + len).search(/[.!?](\s|$)/); if (stop >= 0) b = Math.min(b, i + len + stop + 1);
  const w = text.slice(a, b).trim().split(/\s+/);
  return w.length > 25 ? `${w.slice(0, 25).join(' ')}…` : w.join(' ');
}

/**
 * @param {string} text   the report as plain text, one paragraph or table row per line
 * @param {object} [model] the result of readModelFigures(), or nothing
 * @returns {{mode: 'rules', summary: string, sections: Array, findings: Array, strengths: string[], stats: object}}
 */
export function checkReport(text, model) {
  const src = String(text || '').replace(/\r/g, '').replace(/[   ]/g, ' ');
  const lines = src.split('\n');
  const starts = []; { let o = 0; for (const l of lines) { starts.push(o); o += l.length + 1; } }
  const figs = model?.isValuation && !model.stale ? model.figs : null;
  const findings = [], strengths = [];
  const add = (severity, kind, where, quote, problem, model_ref, question) => findings.push({ severity, kind, where, quote, problem, model_ref: model_ref || '', question });

  // ---- headings and the text under each
  const heads = [];
  lines.forEach((l, i) => {
    const t = l.trim();
    if (!t || t.length > 70 || words(t) > 9 || /[.;,:]$/.test(t) || /^(table|figure|exhibit|chart|graph|source)\b/i.test(t)) return;
    const s = SECTIONS.find((x) => x.re && x.re.test(t));
    if (s && !heads.some((h) => h.id === s.id)) heads.push({ id: s.id, line: i, title: t });
  });
  heads.sort((a, b) => a.line - b.line);
  const body = {};
  heads.forEach((h, k) => { body[h.id] = lines.slice(h.line + 1, heads[k + 1]?.line ?? lines.length).join('\n'); });
  const sectionAt = (offset) => { let name = 'Before the first heading'; for (const h of heads) { if (starts[h.line] <= offset) name = h.title; else break; } return name; };

  const sections = [];
  // first page: the first 300 words
  const first = src.split(/\s+/).slice(0, 300).join(' ');
  const has = { rating: /\b(buy|hold|sell|outperform|underperform|overweight|underweight|neutral)\b/i.test(first), target: /target/i.test(first) && /\$\s?\d/.test(first), price: /\bprice\b/i.test(first) && /\$\s?\d/.test(first), upside: /\b(upside|downside)\b/i.test(first) };
  const lack = Object.entries({ rating: 'a rating', target: 'a target price', price: 'the current price', upside: 'the upside' }).filter(([k]) => !has[k]).map(([, v]) => v);
  sections.push({ section: SECTIONS[0].name, status: lack.length === 0 ? 'present' : lack.length < 4 ? 'thin' : 'missing', note: lack.length ? `Not found in the first 300 words: ${lack.join(', ')}.` : 'Rating, target price, current price and upside are all in the first 300 words.' });
  if (lack.length) add(lack.length === 4 ? 'must_fix' : 'should_fix', 'structure', 'First page', '', `The first 300 words do not give ${lack.join(', ')}.`, '', 'Could someone who reads only your first page say what you recommend, at what price, and why?');
  for (const s of SECTIONS.slice(1, -1)) {
    const h = heads.find((x) => x.id === s.id);
    if (h) { const n = words(body[s.id]); sections.push({ section: s.name, status: n < 80 ? 'thin' : 'present', note: n < 80 ? `Heading “${h.title}” found, with only ${n} words under it.` : `Heading “${h.title}”, ${n} words.` }); }
    else {
      const inText = (s.any || s.re).test(src);
      sections.push({ section: s.name, status: inText ? 'thin' : 'missing', note: inText ? 'The words appear in the text, but no heading for this section was found.' : 'No heading for this section was found.' });
      add('must_fix', 'structure', 'Whole report', '', `No “${s.name}” heading was found.`, '', inText ? 'Is this section there under a different title? A reader looks for the standard headings.' : 'Which part of your argument belongs here?');
    }
  }

  // ---- tables and figures with no source line
  const caps = [];
  lines.forEach((l, i) => { if (/^\s*(table|figure|exhibit|chart|graph)\s+\d+\b/i.test(l)) caps.push(i); });
  const unsourced = [];
  caps.forEach((i, k) => {
    const end = Math.min(caps[k + 1] ?? lines.length, i + 45);
    const ok = /\bsources?\s*[:：]/i.test(lines[i]) || lines.slice(i + 1, end).some((l) => /^\s*\(?sources?\b\s*[:：]/i.test(l) || /\bsource\s*[:：]/i.test(l));
    if (!ok) unsourced.push(i);
  });
  const srcLines = lines.filter((l) => /\bsources?\s*[:：]/i.test(l)).length;
  sections.push({ section: SECTIONS.at(-1).name, status: !caps.length ? 'thin' : unsourced.length === 0 ? 'present' : unsourced.length === caps.length ? 'missing' : 'thin',
    note: !caps.length ? `No numbered tables or figures were found (captions such as “Figure 1”), and ${srcLines} “Source:” line${srcLines === 1 ? '' : 's'}. Charts inside a Word file are not read.` : `${caps.length - unsourced.length} of ${caps.length} numbered tables and figures have a “Source:” line before the next one.` });
  for (const i of unsourced.slice(0, 8)) add('should_fix', 'missing_source', sectionAt(starts[i]), lines[i].trim().split(/\s+/).slice(0, 25).join(' '), 'No line starting “Source:” was found between this caption and the next table or figure.', '', 'Where did these numbers come from: the 10-K, your model, or a data provider? Say so under it, with the date.');
  if (unsourced.length > 8) add('should_fix', 'missing_source', 'Whole report', '', `${unsourced.length - 8} more tables or figures have no source line.`, '', 'Go through every exhibit and add one.');
  if (caps.length && !unsourced.length) strengths.push(`All ${caps.length} numbered tables and figures have a source line.`);

  // ---- numbers in the text against the model, or against each other
  const checked = [], matched = [];
  for (const F of FIGURES) {
    const hits = [];
    for (const re of F.res) { re.lastIndex = 0; let m; while ((m = re.exec(src))) { const v = toNum(m[1]); if (Number.isFinite(v)) hits.push({ v, raw: m[1], i: m.index, len: m[0].length }); } }
    const f = figs?.[F.key];
    if (f) {
      const mv = F.pct ? f.v * 100 : f.v;
      if (!hits.length) { if (['target', 'price', 'upside', 'wacc', 'g'].includes(F.key)) add('should_fix', 'structure', 'Whole report', '', `The ${F.name} was not found stated next to its name anywhere in the text.`, `${f.ref} = ${fmtModel(f)}`, `Does the report say what your ${F.name} is, in a sentence?`); continue; }
      checked.push(F.name);
      let bad = 0;
      for (const h of hits) {
        const tol = 0.5 * 10 ** -decimals(h.raw) + 1e-9;
        const cmp = F.key === 'upside' ? Math.abs(mv) : mv, got = F.key === 'upside' ? Math.abs(h.v) : h.v;
        if (Math.abs(got - cmp) <= tol) continue;
        bad++;
        const close = Math.abs(got - cmp) / Math.max(Math.abs(cmp), 1e-9) < 0.01;
        add(close ? 'should_fix' : 'must_fix', 'number_mismatch', sectionAt(h.i), quoteAt(src, h.i, h.len), `The text gives the ${F.name} as ${F.money ? '$' : ''}${h.raw}${F.pct ? '%' : ''}; the model has ${fmtModel(f)}.${close ? ' That is within 1%, so it may be an older run of the model.' : ''}`, `${f.ref} = ${fmtModel(f)}`, 'Which one is current? Change the other, and check every place the figure is repeated.');
      }
      if (!bad) matched.push(F.name);
    } else if (hits.length > 1) {
      const d = Math.max(...hits.map((h) => decimals(h.raw)));
      const distinct = [...new Map(hits.map((h) => [h.v.toFixed(d), h])).values()].filter((h, _, a) => a.every((o) => o === h || Math.abs(o.v - h.v) > 0.5 * 10 ** -Math.min(decimals(o.raw), decimals(h.raw))));
      if (distinct.length > 1) add('must_fix', 'number_mismatch', sectionAt(distinct[1].i), quoteAt(src, distinct[1].i, distinct[1].len), `The ${F.name} is given as ${distinct.map((h) => `${F.money ? '$' : ''}${h.raw}${F.pct ? '%' : ''}`).join(' and ')} in different places.`, '', 'Which is the figure in your model? Make every mention agree with it.');
    }
  }
  // the rating word
  const ratings = []; { RATING.lastIndex = 0; let m; while ((m = RATING.exec(src))) ratings.push({ r: (m[1] || m[2]).toUpperCase(), i: m.index, len: m[0].length }); }
  const rf = figs?.rating && typeof figs.rating.v === 'string' ? /\b(buy|hold|sell)\b/i.exec(figs.rating.v)?.[1].toUpperCase() : null;
  if (rf && ratings.length) {
    checked.push('rating');
    const off = ratings.find((x) => x.r !== rf);
    if (off) add('must_fix', 'number_mismatch', sectionAt(off.i), quoteAt(src, off.i, off.len), `The text says ${off.r}; the model’s rating is ${rf}.`, `${figs.rating.ref} = ${figs.rating.v}`, 'The rating comes from the rule on the Summary sheet. Has the model changed since you wrote this?');
    else matched.push('rating');
  } else if (!rf && new Set(ratings.map((x) => x.r)).size > 1) {
    add('must_fix', 'number_mismatch', sectionAt(ratings[0].i), quoteAt(src, ratings[0].i, ratings[0].len), `The report uses more than one rating: ${[...new Set(ratings.map((x) => x.r))].join(', ')}.`, '', 'What is the one recommendation? Other ratings should only appear when you explain what would change your mind.');
  }
  if (matched.length) strengths.push(`These agree with the model everywhere they appear: ${matched.join(', ')}.`);

  // ---- forecast sentences with a figure and no reason word nearby
  const sents = src.replace(/\n+/g, ' \n ').split(/(?<=[.!?])\s+(?=[A-Z(“"])/);
  const FORECAST = /\b(we (assume|expect|forecast|project|estimate|model)|(is|are) (expected|forecast|projected|assumed|estimated) to|will (grow|increase|rise|decline|fall|expand|reach|improve|remain)|assum(e|es|ed|ing|ption))\b/i;
  const REASON = /\b(because|due to|driven by|based on|given|since|as a result|reflect\w*|supported by|in line with|consistent with|histor\w+|10-K|guidance|management|according to|source|owing to|thanks to)\b/i;
  let unsup = 0, offset = 0;
  sents.forEach((s, k) => {
    const at = src.indexOf(s.trim().slice(0, 40), offset); if (at >= 0) offset = at;
    if (!FORECAST.test(s) || !/\d(\.\d+)?\s?(%|percent|bps|basis points)/i.test(s)) return;
    if (REASON.test(s) || REASON.test(sents[k + 1] || '') || unsup >= 6) return;
    unsup++;
    add('should_fix', 'unsupported_assumption', sectionAt(Math.max(at, 0)), s.trim().split(/\s+/).slice(0, 25).join(' ') + (words(s) > 25 ? '…' : ''), 'A forecast figure with no reason word (because, driven by, based on, in line with…) in this sentence or the next. A rule cannot tell whether the reason is given some other way, so read it yourself.', '', 'What in the 10-K, the industry or the economy makes this number the right one? Say it next to the number.');
  });

  // ---- what the valuation and risk sections mention
  const need = (id, label, tests) => { if (body[id] == null) return; for (const [re, what, q] of tests) if (!re.test(body[id])) add('consider', 'clarity', label, '', `The ${label.toLowerCase()} section never mentions ${what}.`, '', q); };
  need('val', 'Valuation', [[/sensitiv/i, 'a sensitivity analysis', 'How far does your target price move when WACC or terminal growth moves by a point? The DCF sheet has the table.'], [/\b(multiple|peer|comparable|P\/E|EV\/EBITDA)/i, 'peer multiples', 'What does a second method say? A DCF on its own has nothing to be checked against.'], [/\b(scenario|bear|bull)\b/i, 'scenarios', 'What is the stock worth if your main assumption is wrong?']]);
  need('risk', 'Investment risks', [[/\b(probab|likel)/i, 'how likely each risk is', 'Which risks are likely and which are remote? A list with no ranking reads as a formality.'], [/\b(mitigat|hedg|offset|impact)/i, 'impact or mitigation', 'For each risk, what would it do to your target price, and what limits the damage?']]);
  const long = sents.filter((s) => words(s) > 45);
  if (long.length >= 3) add('consider', 'clarity', 'Whole report', `${long.sort((a, b) => words(b) - words(a))[0].trim().split(/\s+/).slice(0, 25).join(' ')}…`, `${long.length} sentences are longer than 45 words.`, '', 'Can each be split into two sentences with one idea each?');

  const order = { must_fix: 0, should_fix: 1, consider: 2 };
  findings.sort((a, b) => order[a.severity] - order[b.severity]);
  const n = (sev) => findings.filter((f) => f.severity === sev).length;
  const missing = sections.filter((s) => s.status === 'missing').length;
  const summary = `${words(src).toLocaleString('en-US')} words read. ${missing ? `${missing} required section${missing === 1 ? ' is' : 's are'} missing.` : 'Every required heading was found.'} ${figs ? (checked.length ? `${checked.length} figure${checked.length === 1 ? ' was' : 's were'} checked against the model (${checked.join(', ')}).` : 'No figure could be matched to the model: the checker looks for the number next to its name, such as “target price of $1,050”.') : 'No model was read, so numbers were only checked against each other.'} ${n('must_fix')} to fix, ${n('should_fix')} to look at, ${n('consider')} to consider.`;
  return { mode: 'rules', summary, sections, findings: findings.slice(0, 40), strengths, stats: { words: words(src), captions: caps.length, unsourced: unsourced.length, checked, matched } };
}
