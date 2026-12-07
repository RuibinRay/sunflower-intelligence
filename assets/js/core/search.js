// search.js — the header's site search: one box over every room, tool and Learn page.
// Loaded on first use by site.js. The index is assets/js/data/site-index.json, written by tools/chrome.mjs.
import { h } from './dom.js?v=44';

const ROOT = new URL('../../../', import.meta.url);
const VERSION = new URL(import.meta.url).search;
const LIMIT = 12;
let dialog, input, list, status, entries = null, shown = [], active = -1, opener = null;

const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

/** Every word of the query must appear; titles beat descriptions, and rooms and tools beat single lessons. */
export function rank(all, query, limit = LIMIT) {
  const words = norm(query).split(/\s+/).filter(Boolean);
  if (!words.length) return all.filter((e) => e.k === 'Room' || !/^(Learn|Tool) ·/.test(e.k)).slice(0, limit);
  const out = [];
  for (const e of all) {
    const title = e._t, hay = e._h;
    if (!words.every((w) => hay.includes(w))) continue;
    let score = 0;
    for (const w of words) {
      if (title.startsWith(w)) score += 0;
      else if (title.includes(` ${w}`)) score += 1;
      else if (title.includes(w)) score += 2;
      else score += 4;
    }
    if (e.k.startsWith('Learn ·')) score += 0.5;
    out.push([score + title.length / 1000, e]);
  }
  return out.sort((a, b) => a[0] - b[0]).slice(0, limit).map((x) => x[1]);
}

async function load() {
  if (entries) return entries;
  const res = await fetch(new URL(`assets/js/data/site-index.json${VERSION}`, ROOT));
  if (!res.ok) throw new Error(`search index: ${res.status}`);
  entries = (await res.json()).map((e) => ({ ...e, _t: norm(e.t), _h: norm(`${e.t} ${e.k} ${e.d || ''} ${e.x || ''}`) }));
  return entries;
}

function setActive(i) {
  active = i < 0 || !shown.length ? -1 : i % shown.length;
  [...list.children].forEach((li, n) => li.setAttribute('aria-selected', String(n === active)));
  const cur = list.children[active];
  if (cur) { input.setAttribute('aria-activedescendant', cur.id); cur.scrollIntoView({ block: 'nearest' }); } else input.removeAttribute('aria-activedescendant');
}

function render() {
  const q = input.value.trim();
  shown = entries ? rank(entries, q) : [];
  list.replaceChildren(...shown.map((e, i) => h('li', { id: `ss-opt-${i}`, role: 'option', 'aria-selected': 'false' },
    h('a', { href: new URL(e.u, ROOT).href, tabindex: '-1' },
      h('span', { class: 'ss-title' }, e.t),
      h('span', { class: 'ss-kind' }, e.k),
      e.d ? h('span', { class: 'ss-desc' }, e.d) : ''))));
  input.setAttribute('aria-expanded', String(shown.length > 0));
  status.textContent = !entries ? 'Loading the index…' : q === '' ? 'Type to search every room, tool and lesson.' : shown.length ? `${shown.length === LIMIT ? `Top ${LIMIT}` : shown.length} result${shown.length === 1 ? '' : 's'}. Use the arrow keys, then Enter.` : `Nothing matches “${q}”. Try a shorter word.`;
  setActive(shown.length && q !== '' ? 0 : -1);
}

function build() {
  input = h('input', { id: 'ss-q', class: 'ss-input', type: 'search', role: 'combobox', autocomplete: 'off', spellcheck: 'false', enterkeyhint: 'go', placeholder: 'Search rooms, tools and lessons', 'aria-controls': 'ss-list', 'aria-expanded': 'false', 'aria-autocomplete': 'list' });
  list = h('ul', { id: 'ss-list', class: 'ss-list', role: 'listbox', 'aria-label': 'Results' });
  status = h('p', { class: 'ss-status', role: 'status' });
  const close = h('button', { class: 'ss-close', type: 'button', 'aria-label': 'Close search' }, 'Esc');
  dialog = h('dialog', { class: 'site-search', 'aria-label': 'Search the site' },
    h('div', { class: 'ss-box' }, h('label', { class: 'visually-hidden', for: 'ss-q' }, 'Search rooms, tools and lessons'), input, close),
    list, status);
  document.body.append(dialog);
  close.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });
  dialog.addEventListener('close', () => { opener?.focus?.(); opener = null; });
  input.addEventListener('input', render);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive(active + 1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(active <= 0 ? shown.length - 1 : active - 1); }
    else if (e.key === 'Enter') { e.preventDefault(); list.children[active < 0 ? 0 : active]?.querySelector('a')?.click(); }
  });
  // a result on the page you are already on only changes the hash: close so the section shows
  list.addEventListener('click', (e) => { if (e.target.closest('a')) setTimeout(() => dialog.open && dialog.close(), 0); });
}

export function openSearch(from = document.activeElement) {
  if (!dialog) build();
  if (dialog.open) return;
  opener = from;
  input.value = '';
  dialog.showModal();
  render();
  input.focus();
  load().then(render, () => { status.textContent = 'The search index could not be loaded. Check your connection and try again.'; });
}
