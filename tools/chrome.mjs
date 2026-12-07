#!/usr/bin/env node
// chrome.mjs — keeps the shared parts of every room page identical, generated from one room list
// and assets/js/data/subpages.json. Edit those, then run:  node tools/chrome.mjs
// It rewrites only the text between marker comments:
//   <!-- chrome:header --> … <!-- /chrome:header -->   site header with the room menu
//   <!-- chrome:footer --> … <!-- /chrome:footer -->   the other rooms
//   <!-- chrome:subnav --> … <!-- /chrome:subnav -->   a room's pages (hub and sub-pages)
//   <!-- chrome:hub -->    … <!-- /chrome:hub -->      the cards on a room's hub page
//   <!-- chrome:toc -->    … <!-- /chrome:toc -->      a sub-page's own tools, read from its <section class="tool"> headings
// It also writes assets/js/data/site-index.json, the list of pages and tools behind the header's search.
import { readFileSync, writeFileSync, existsSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
// The site's path on GitHub Pages (the repository name). Only 404.html uses it: GitHub Pages serves that page
// at any missing address, so its links can't be relative. See "Renaming the repository" in README.md.
const SITE_PATH = '/sunflower-intelligence/';
const ROOMS = [
  { id: 'finance', name: 'Finance', chapter: 'An obsession with yellow', color: '#E8B923' },
  { id: 'analytics', name: 'Business analytics', chapter: 'The golden spiral', color: '#192B49' },
  { id: 'marketing', name: 'Marketing', chapter: 'Personal identity', color: '#56632C' },
  { id: 'models', name: 'How I build the models', short: 'Models', chapter: 'The cycle of life', color: '#252A31' },
  { id: 'contact', name: 'Contact', chapter: 'Gratitude and friendship', color: '#F6E7C1' },
  { id: 'learn', name: 'Learn', chapter: 'Learning by doing', color: '#C96F36' },
];
const SUB = JSON.parse(readFileSync(join(ROOT, 'assets/js/data/subpages.json'), 'utf8'));
const OVERVIEW = { learn: 'Study home' };   // the first item of a room's page menu, if not "Overview"
// The header lists the rooms in the order people use them: the three tool rooms, then Learn, then the two about the site.
const NAV = ['finance', 'analytics', 'marketing', 'learn', 'models', 'contact'].map((id) => ROOMS.find((r) => r.id === id));

const glyph = `<svg viewBox="-16 -16 32 32" aria-hidden="true"><defs><path id="wm-p" d="M0,-6.3C3,-8.6 2.8,-12.8 0,-15.4C-2.8,-12.8 -3,-8.6 0,-6.3Z" fill="#E8B923" stroke="#A97A0C" stroke-width=".6"/></defs>${Array.from({ length: 13 }, (_, i) => `<use href="#wm-p"${i ? ` transform="rotate(${(i * 360 / 13).toFixed(1)})"` : ''}/>`).join('')}<circle r="6.6" fill="#5B3A12"/><circle r="6.6" fill="none" stroke="#C99216" stroke-width="1.3"/><circle r="2.6" fill="#3B240B"/></svg>`;
const arrow = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h9M8.5 4.5 12 8l-3.5 3.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';

const header = (current, root) => `
  <header class="site-header">
    <a class="wordmark" href="${root}">${glyph}<span>Sunflower Intelligence</span></a>
    <nav class="site-nav" id="site-nav" aria-label="Rooms">
      <ul role="list">
${NAV.map((r) => `        <li><a href="${root}${r.id}/"${r.id === current ? ' aria-current="page"' : ''}${r.short ? ` title="${r.name}"` : ''}>${r.short || r.name}</a></li>`).join('\n')}
      </ul>
    </nav>
    <div class="header-tools">
      <button class="icon-btn search-btn" type="button" hidden aria-haspopup="dialog" aria-label="Search the site" title="Search the site">
        <svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="8.6" cy="8.6" r="5.4" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="m12.8 12.8 4 4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>
      </button>
      <button class="icon-btn motion-btn" type="button" aria-pressed="false" aria-label="Pause motion" title="Pause motion">
        <svg class="i-pause" viewBox="0 0 20 20" aria-hidden="true"><rect x="5" y="4" width="3.2" height="12" rx="1" fill="currentColor"/><rect x="11.8" y="4" width="3.2" height="12" rx="1" fill="currentColor"/></svg>
        <svg class="i-play" viewBox="0 0 20 20" aria-hidden="true" hidden><path d="M6 4.2v11.6c0 .7.8 1.1 1.4.7l8.6-5.8c.5-.3.5-1.1 0-1.4L7.4 3.5C6.8 3.1 6 3.5 6 4.2z" fill="currentColor"/></svg>
      </button>
      <button class="icon-btn menu-btn" type="button" aria-expanded="false" aria-controls="site-nav" aria-label="Rooms menu">
        <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 6h14M3 10h14M3 14h14" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>
      </button>
    </div>
  </header>
  `;

const footer = (current, root) => `
  <footer class="site-footer">
    <h2>The other rooms</h2>
    <ul class="rooms" role="list">
${ROOMS.filter((r) => r.id !== current).map((r) => `      <li><a class="room-link" href="${root}${r.id}/" data-portal="${r.color}"><img src="${root}assets/img/flower-${r.id}-160.webp" alt="" width="64" height="64" loading="lazy" decoding="async"><span><strong>${r.name}</strong><span>${r.chapter}</span></span></a></li>`).join('\n')}
    </ul>
    <nav class="sitemap" aria-label="Site map">
${NAV.filter((r) => SUB[r.id]).map((r) => `      <div class="sitemap-col${SUB[r.id].length > 8 ? ' sitemap-col--wide' : ''}">
        <h3><a href="${root}${r.id}/"${r.id === current ? ' aria-current="true"' : ''}>${r.name}</a></h3>
        <ul role="list">
${SUB[r.id].map((p) => `          <li><a href="${root}${r.id}/${p.slug}/">${p.name}</a></li>`).join('\n')}
        </ul>
      </div>`).join('\n')}
      <div class="sitemap-col">
        <h3>About</h3>
        <ul role="list">
${NAV.filter((r) => !SUB[r.id]).map((r) => `          <li><a href="${root}${r.id}/"${r.id === current ? ' aria-current="true"' : ''}>${r.name}</a></li>`).join('\n')}
          <li><a href="${root}">The painting</a></li>
        </ul>
      </div>
    </nav>
    <div class="footer-meta">
      <p><a href="${root}">Back to the painting</a></p>
      <p>Painting after Vincent van Gogh’s <i>Sunflowers</i> (1888–89), retouched for this site. Letters quoted from <a href="https://vangoghletters.org">vangoghletters.org</a>.</p>
      <p>© <span data-year>2026</span> Ruibin Jin Yao</p>
    </div>
  </footer>
  `;

/** The room's pages; `here` is '' on the hub or a sub-page slug. `up` reaches the hub from this page.
 *  `deep` marks a page below a sub-page (a lesson): its parent is the current section, not the current page. */
const subnav = (room, here, up, deep = false) => {
  const r = ROOMS.find((x) => x.id === room);
  return `
      <nav class="subnav${SUB[room].some((p) => p.group) ? ' subnav--grouped' : ''}" aria-label="${r.name} pages">
        <ul role="list">
          <li><a href="${up}"${here === '' ? ' aria-current="page"' : ''}>${OVERVIEW[room] || 'Overview'}</a></li>
${SUB[room].map((p, i, all) => `${p.group && p.group !== all[i - 1]?.group ? `          <li class="subnav-label"><span>${p.group}</span></li>\n` : ''}          <li><a href="${up}${p.slug}/"${p.slug === here ? ` aria-current="${deep ? 'true' : 'page'}"` : ''}>${p.name}</a></li>`).join('\n')}
        </ul>
      </nav>
      `;
};

const hub = (room) => `
      <ul class="hub-grid" role="list">
${SUB[room].map((p) => `        <li><a class="hub-card" href="${p.slug}/"><h2>${p.name}</h2><p>${p.blurb}</p><ul class="hub-tools" role="list">${p.tools.map((t) => `<li>${t}</li>`).join('')}</ul><span class="hub-go">Open ${arrow}</span></a></li>`).join('\n')}
      </ul>
      `;

const pages = [];
ROOMS.forEach((r) => {
  pages.push({ file: `${r.id}/index.html`, current: r.id, root: '../', room: SUB[r.id] ? r.id : null, here: '', up: './' });
  (SUB[r.id] || []).forEach((p) => pages.push({ file: `${r.id}/${p.slug}/index.html`, current: r.id, root: '../../', room: r.id, here: p.slug, up: '../' }));
});
// everything deeper inside Learn (plates, schools, courses, lessons, labs, toolkit pages): the page menu marks the
// section the page belongs to, e.g. learn/finance/f01/journal-entries/ belongs to "finance".
(function walk(rel, depth) {
  const dir = join(ROOT, rel);
  if (!existsSync(dir)) return;
  for (const d of readdirSync(dir, { withFileTypes: true })) {
    if (!d.isDirectory()) continue;
    const sub = `${rel}/${d.name}`;
    const parts = sub.split('/');               // ['learn', 'finance', 'f01', ...]
    if (depth >= 2 && existsSync(join(ROOT, sub, 'index.html'))) {
      pages.push({ file: `${sub}/index.html`, current: 'learn', root: '../'.repeat(depth + 1), room: 'learn', here: parts[1], up: '../'.repeat(depth), deep: true });
    }
    walk(sub, depth + 1);
  }
})('learn', 1);
pages.forEach((p) => { if (/^learn\/[^/]+\/index\.html$/.test(p.file)) p.deep = false; });
pages.push({ file: '404.html', current: '', root: SITE_PATH });

// ---------- the search index: every room, page and tool, and every page inside Learn ----------
const index = [];
const text = (t) => t.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&nbsp;/g, ' ').replace(/&#39;|&rsquo;/g, '’').replace(/\s+/g, ' ').trim();
ROOMS.forEach((r) => {
  index.push({ t: r.name, u: `${r.id}/`, k: 'Room', d: r.chapter });
  (SUB[r.id] || []).forEach((p) => {
    index.push({ t: p.name, u: `${r.id}/${p.slug}/`, k: r.short || r.name, d: p.blurb, ...(p.tools?.length ? { x: p.tools.join(', ') } : {}) });   // x: extra words to match, not shown
    const path = join(ROOT, r.id, p.slug, 'index.html');
    if (r.id === 'learn' || !existsSync(path)) return;
    for (const m of readFileSync(path, 'utf8').matchAll(/<section class="tool" id="([^"]+)"[^>]*>\s*<div class="tool-head">\s*<h2 id="[^"]*">([^<]+)<\/h2>/g)) {
      index.push({ t: text(m[2]), u: `${r.id}/${p.slug}/#${m[1]}`, k: `Tool · ${p.name}` });
    }
  });
});
const known = new Set(index.map((e) => e.u));
for (const p of pages) {
  if (!p.deep && !/^learn\/[^/]+\/[^/]+\//.test(p.file)) continue;
  const u = p.file.replace(/index\.html$/, '');
  const path = join(ROOT, p.file);
  if (known.has(u) || !existsSync(path)) continue;
  const title = readFileSync(path, 'utf8').match(/<title>([^<]*)<\/title>/);
  if (!title) continue;
  const parts = text(title[1]).split(' · ').filter((x) => x !== 'Sunflower Intelligence');
  if (!parts.length) continue;
  index.push({ t: parts[0], u, k: ['Learn', ...parts.slice(1).filter((x) => x !== 'Learn')].join(' · ') });
}
writeFileSync(join(ROOT, 'assets/js/data/site-index.json'), JSON.stringify(index) + '\n');
console.log('wrote assets/js/data/site-index.json', index.length, 'entries');

const block = (html, name, body) => html.replace(new RegExp(`<!-- chrome:${name} -->[\\s\\S]*?<!-- /chrome:${name} -->`), `<!-- chrome:${name} -->${body}<!-- /chrome:${name} -->`);
for (const p of pages) {
  const path = join(ROOT, p.file);
  if (!existsSync(path)) continue;
  let html = readFileSync(path, 'utf8');
  html = block(html, 'header', header(p.current, p.root));
  html = block(html, 'footer', footer(p.current, p.root));
  if (p.room) html = block(html, 'subnav', subnav(p.room, p.here, p.up, p.deep));
  if (p.room && p.here === '') html = block(html, 'hub', hub(p.room));
  if (p.room && p.here !== '' && !p.deep) {
    const items = [...html.matchAll(/<section class="tool" id="([^"]+)"[^>]*>\s*<div class="tool-head">\s*<h2 id="[^"]*">([^<]+)<\/h2>/g)];
    html = block(html, 'toc', `\n      <nav aria-label="On this page"><ul class="toc" role="list">${items.map((m) => `<li><a href="#${m[1]}">${m[2]}</a></li>`).join('')}</ul></nav>\n      `);
  }
  writeFileSync(path, html);
  console.log('updated', p.file);
}
