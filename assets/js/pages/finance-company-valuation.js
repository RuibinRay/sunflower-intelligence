// finance-company-valuation.js — the Company Valuation Studio page: site chrome, then the studio.
import { initSite } from '../core/site.js?v=50';
import { $ } from '../core/dom.js?v=50';
import { initStudio } from '../valuation/studio.js?v=50';
initSite();
initStudio($('#cv-root'));
