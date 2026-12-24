// finance-company-valuation.js — the Company Valuation Studio page: site chrome, then the studio.
import { initSite } from '../core/site.js?v=51';
import { $ } from '../core/dom.js?v=51';
import { initStudio } from '../valuation/studio.js?v=51';
initSite();
initStudio($('#cv-root'));
