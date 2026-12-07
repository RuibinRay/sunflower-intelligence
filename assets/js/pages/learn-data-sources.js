// learn-data-sources.js — Learn › Data sources: filters the directory of sources by text, category, cost and sign-up.
// The cards are plain HTML, so the page works without this script; nothing is stored or sent anywhere.
import { initSite } from '../core/site.js?v=43';
import { $, $$ } from '../core/dom.js?v=43';

initSite();

const form = $('#ds-filters');
const q = $('#ds-q');
const status = $('#ds-status');
const noSignup = $('#ds-nosignup');
const sections = $$('section.tool[data-cat]');
const cards = $$('.ds-card');
const norm = (t) => t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’']/g, '');
cards.forEach((c) => { c.dataset.text = norm(c.textContent); });

// a category or search can come in the address: #finance, ?cat=marketing, ?q=instagram
const params = new URLSearchParams(location.search);
const startCat = params.get('cat');
if (startCat && $(`#ds-cat-${startCat}`)) $(`#ds-cat-${startCat}`).checked = true;
if (params.get('q')) q.value = params.get('q');

function apply() {
  const cat = $('input[name="ds-cat"]:checked', form)?.value || 'all';
  const costs = new Set($$('input[name="ds-cost"]:checked', form).map((i) => i.value));
  const words = norm(q.value).split(/\s+/).filter(Boolean);
  let shown = 0;
  for (const sec of sections) {
    const inCat = cat === 'all' || sec.dataset.cat === cat;
    let n = 0;
    for (const c of $$('.ds-card', sec)) {
      const ok = inCat && costs.has(c.dataset.cost)
        && (!noSignup.checked || !!c.querySelector('.ds-tags .is-open'))
        && words.every((w) => c.dataset.text.includes(w));
      c.hidden = !ok;
      if (ok) n++;
    }
    sec.hidden = !inCat || (n === 0 && cat === 'all');   // with every category shown, drop the empty ones
    const count = $('.ds-count', sec);
    const total = +count.dataset.total;
    count.textContent = n === total ? `${total} sources` : `${n} of ${total} sources`;
    $('.ds-empty', sec).hidden = n > 0 || !inCat;
    shown += n;
  }
  const filtered = cat !== 'all' || words.length || costs.size < 3 || noSignup.checked;
  status.textContent = !shown ? 'No sources match. Clear the search or a filter.'
    : filtered ? `Showing ${shown} of ${cards.length} sources.` : `${cards.length} sources.`;
}

form.addEventListener('input', apply);
form.addEventListener('change', apply);
// the "On this page" links: jumping to a category the filters hide clears the filters
window.addEventListener('hashchange', () => {
  const id = location.hash.slice(1);
  const radio = $(`#ds-cat-${id}`);
  if (!radio || !sections.some((s) => s.id === id && s.hidden)) return;
  form.reset();   // back to everything shown, then go to the section
  apply();
  $(`#${id}`).scrollIntoView();
});
apply();
