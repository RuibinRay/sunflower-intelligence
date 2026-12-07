# Sunflower Intelligence

Finance, business analytics and marketing tools set inside a living sunflower painting after Van Gogh. The homepage is the painting: six flowers open six rooms, keyed by a plaque in the corner like a gallery label. Each tool room is a hub with its own pages.

**Live:** https://ruibinray.github.io/sunflower-intelligence/

| Room | Flower | Pages and what they do |
|---|---|---|
| [Finance](finance/) | the golden bloom at the centre | **Company Intelligence:** upload a company’s workbook (.xls, .xlsx, CSV, TSV; every sheet and row, read in a Web Worker) and get statements, common-size and trend analysis, reconciliation checks, ratios, a valuation on the studio’s engine, scenarios, tornado, Monte Carlo, data lineage and PDF, Excel, CSV and JSON exports. **Valuation:** cost of capital (CAPM, WACC) feeding a DCF with a sensitivity table. **Company Valuation Studio:** a three-panel workstation that takes a company from its statements (typed in, uploaded as CSV/Excel, or mapped from SEC EDGAR company facts) to an explained valuation report: a model selection guide, DCF (FCFF at WACC and FCFE), comparables, Gordon and multi-stage dividend models, book, adjusted-NAV and liquidation values, sum of the parts, earnings-based and venture-capital methods; editable assumptions by year; bear/base/bull scenarios, sensitivity grids and an optional Monte Carlo; a risk register whose effects flow into the scenarios; a twelve-section report with labelled evidence and exports (PDF via print, Markdown, CSV tables, an Excel model with live formulas, JSON project); and a ten-step tutorial per model at three levels. **Investment decisions:** NPV, every IRR, MIRR, payback, discounted payback and PI for up to three projects, the NPV profile with crossover rates, and capital rationing solved exactly next to the PI shortcut. **Stock analysis:** return, volatility, Sharpe, Sortino, drawdown and moving averages; CAPM beta and alpha with a rolling beta; the long-only efficient frontier (exact, by subset enumeration) with a stability check. **Risk management:** VaR and Expected Shortfall three ways (historical, normal, Monte Carlo Student-t), rolling backtests with Kupiec, Christoffersen and the Basel traffic light, stress scenarios with duration and convexity, and the Altman Z-scores. **Bonds and options:** price, yield, duration, convexity; Black–Scholes–Merton, Greeks and implied volatility |
| [Business analytics](analytics/) | the dark-eyed bloom on the left | **Explore:** data-quality audit, descriptive statistics, correlations, OLS with diagnostics and HC3. **Supervised learning:** logistic regression, a CART decision tree, k-nearest neighbours and a random forest compared by stratified 5-fold cross-validation (AUC, accuracy, ROC), a readable tree, permutation importance. **Unsupervised learning:** k-means, Ward hierarchical clustering with a dendrogram, principal components with a scree chart and biplot. **Forecasting:** Holt-Winters with 95% intervals, checked on a held-back season |
| [Marketing](marketing/) | the head turned aside, on the right | **Market segmentation:** needs-based k-means on a survey, index-vs-average profiles, segment sizing and a targeting scorecard; RFM customer value. **Market map:** a world map of GDP, GDP per person, growth and population (World Bank), a weighted attractiveness score and ranking, and attractiveness against reach from a home country; add your own measures by CSV. **Pricing:** price elasticity and the profit-maximising price. **Growth and experiments:** unit economics and A/B tests with a sample-size planner |
| [How I build the models](models/) | the crown at the top | The six-stage model life cycle, and an overfitting lab (polynomial degree vs training and held-out error, plus five-fold cross-validation with the one-standard-error rule) |
| [Contact](contact/) | the seed head resting on the vase | A letter that opens in the visitor’s own email app, plus LinkedIn, GitHub and portfolio links |
| [Learn](learn/) | the open bloom right of the vase | **Model guide:** which valuation model fits a company, with DCF, WACC, diversification and least squares taken apart at three levels, and guided exercises. **Courses:** a free course platform in three schools (finance and accounting, business analytics, marketing), 38 courses in a suggested study order. The finance school was compared with the public outlines of finance courses at Harvard, MIT, Yale, NYU Stern and Wharton and with the CFA topic list, and five courses were added to close the gaps (`assets/js/data/study/FINANCE_PLAN.md`). Every finance lesson has a narrated, captioned lesson video built from the lesson itself. Three foundation courses are complete (written, independently reviewed, tested and live): F01 Introduction to Financial Accounting, B02 Data Cleaning and Preparation and M02 The 4Ps Marketing Mix. F00 Foundations of Finance (9 lessons) is complete too, and so is F04 Mathematics of Finance (9 lessons). B01 Introduction to Business Analytics (9 lessons) is complete too. Each built course has module tests, a diagnostic, a final and a project. Every lesson has objectives, theory, formula cards, three worked examples, interactives, guided practice with hints, practice on your own and a knowledge check. **Labs:** an Accounting Lab, a Data Cleaning Lab and a Marketing Mix Simulator. **Arcade:** ten pixel games that teach Python, pandas, SQL, spreadsheet formulas, HTML, CSS and JavaScript from scratch. Five have levels: Data Diner (12 levels of first Python: print, variables, lists, loops, dictionaries, functions), Py Quest (10 levels of loops, tests and functions), Query Quest (17 levels of SQL), Tag Builder (8 levels of HTML) and Style Shop (9 levels of CSS). Each opens with a plain “What is …?” card, runs the learner’s real code on a small interpreter, and ends every level with what was just learned, a quick check and an entry in the game’s notes. Bug Battle and Syntax Catcher are endless, with questions made fresh each run, a daily run, practice on the topics a player gets wrong, XP, ranks, a day streak and badges. **Toolkit:** search, glossary, formula library, spaced review with flashcards, notes and bookmarks. Completion (work the guided problems, score 80% on the check) is tracked separately from mastery (Bayesian knowledge tracing and half-life review). **Valuation model and Forecasting model:** two step-by-step guides with screenshots and free Excel templates (Costco and Meta). **Model assistant:** three helpers, each with a free mode that runs on fixed rules in the browser and an optional mode run by Claude Fable 5.2 with the visitor’s own Anthropic API key: 10-K autofill (fills the valuation template’s Inputs sheet from SEC’s tagged company facts or from the filing itself, with a source per line and the template’s four checks), report coach (checks a draft against the CFA Research Challenge format and the visitor’s own workbook, without rewriting it) and practice tutor (a quiz on the visitor’s own workbook marked by formula, or a chat). None of them produces a price or a rating. **Data sources:** where and how to get data, a filterable directory of 45 finance, business analytics and marketing sources (SEC EDGAR, Yahoo Finance, FRED, Kaggle, Census, Google Trends, Keyword Planner, Apify scrapers and more) with what each has, how to get it, what it costs and what it is good for, plus notes on using data responsibly. **Plates and skills check:** 19 short lessons on the ideas behind the site’s tools, and an adaptive placement check. Progress stays in the visitor’s browser. |

Old links such as `finance/#dcf` still work: each room hub forwards its old section anchors to the new page.

Each room takes one of the meanings of Van Gogh’s sunflowers as its chapter: gratitude and friendship, the cycle of life, an obsession with yellow, personal identity, (from the flower itself) the golden spiral, and (from how he taught himself to paint) learning by doing. Quotes are from the Van Gogh Letters edition and cited on each page.

## How it works

- **Static site, no build step.** Plain HTML, CSS and JavaScript modules. GitHub Pages serves the files as they are, so any page can be edited on github.com.
- **Everything runs in the browser.** Uploaded or pasted data never leaves the visitor’s device. The one exception is the optional “with Claude” mode of Learn › Model assistant, which says so on the page: the files a visitor picks in that mode are sent to Anthropic’s API with the visitor’s own API key (`assets/js/core/ai.js`). The default mode of each helper there uses no model and sends nothing: fixed rules over SEC’s tagged company facts, the report’s text and the workbook’s cells (`facts-inputs.js`, `report-check.js`, `model-quiz.js`). The site still has no server and holds no key.
- **The living painting** (`assets/js/home/painting.js`) is one WebGL fragment shader:
  - paint drifts along its own brushstrokes (a flow map computed from the painting with a colour structure tensor),
  - a raking light crosses the impasto slowly on its own, once every 46 seconds (a relief map from band-passed luminance),
  - flower heads sway; a chosen doorway flower glows and swells slightly. Nothing follows the pointer.
  - clicking dives into the flower while a ring of 34 petals opens into the room’s colour; the room page continues the motion by closing that colour into its own flower.
- **Fallback ladder:** full shader → lighter shader at lower resolution (slow GPU) → still painting with CSS halos (no WebGL, software rendering, or too slow) → plain links (no JavaScript). Reduced-motion users get a calm painting (slow drift, no sway, no dive) and a crossfade instead of the portal. The pause button stops all ambient motion and is remembered.
- **The homepage below the painting** (`assets/js/home/scenes.js`, `assets/css/scenes.css`) is a scroll story: the camera pushes into the central flower, then scenes preview each room with live numbers from the site’s engines, and a drop zone sends a workbook to Company Intelligence. GSAP and ScrollTrigger (vendored) load only when motion is allowed; with reduced motion the scenes are static. `?motion=force` overrides reduced motion for testing.
- **Diagnostics:** add `?why` to the homepage address for a status line (tier, renderer, resolution, fps). `?gl=force` keeps WebGL on software renderers (testing only).

## Project layout

```
index.html                 the painting (homepage)
finance/ analytics/ marketing/ models/ contact/ learn/   one folder per room (index.html); the first three are hubs
finance/valuation/ …       a room's pages, one folder each (listed in assets/js/data/subpages.json)
assets/js/data/site-index.json   the header search's index of rooms, tools and Learn pages, written by tools/chrome.mjs (don't edit by hand)
learn/lessons/<id>/        one page per plate (short lesson), generated by tools/lessons.mjs
learn/<school>/<course>/   course, lesson, test and project pages, generated by tools/study.mjs (don't edit by hand)
learn/labs/ glossary/ formulas/ review/ notebook/ curriculum/   the course platform's other pages (generated)
learn/labs/forecast/       S&P 500 Forecast Lab (hand-built): eleven methods forecast the index a year ahead, scored walk-forward on Shiller's data since 1871, with tuning years and a held-back test
assets/js/data/study/      course content: catalog.js, one folder per course, AUTHORING.md (the content contract), FINANCE_PLAN.md
assets/js/study/           the platform's browser code: progress, exercise engine, widgets, labs
assets/js/arcade/          the Pixel Arcade: minipy.js, minipandas.js, minisql.js and minicss.js (the interpreters), levels.js and levels2.js, recaps.js and recaps2.js (intros, what each level
                           teaches, quick checks), questions.js and questions2.js (random question makers),
                           pixel.js (bitmap font, sprites, sound), store.js (XP, streak, badges; localStorage "si:arcade"), one file per game
assets/data/study/         the labs' fictional datasets (generated by tools/study-datasets.mjs) and the search index
404.html
assets/css/base.css        fonts, colour and type tokens, controls, header, footer, portal
assets/css/home.css        homepage
assets/css/rooms.css       room layout, tools, charts, tables
assets/js/core/            stats.js (numerics), fin.js (WACC, bonds, options), invest.js (capital budgeting), portfolio.js (returns, CAPM, frontier),
                           valuation.js (the company valuation engine: statements, forecasts, DCF/FCFE, comparables, dividend, asset, SOTP, earnings, VC,
                           scenarios, Monte Carlo, risk register), valuation-io.js (statement mapping, JSON/CSV/XLSX in and out), valuation-edgar.js
                           (SEC company facts → statements), valuation-report.js (the rule-based report narrative),
                           risk.js (VaR, ES, backtests, stress), finsim.js (simulated prices), classify.js (logistic regression, k-means),
                           ml.js + ml-worker.js + ml-charts.js (trees, forests, k-NN, cross-validation, Ward, PCA), market.js (segmentation,
                           attractiveness scores), abtest.js, forecast.js (Holt-Winters), saas.js (unit economics), learn.js (IRT, BKT, HLR),
                           csv.js (parsing + quality audit), datasource.js (shared dataset picker), ui.js, charts.js (SVG charts),
                           portal.js, site.js, dom.js, format.js, rng.js (seeded example data)
assets/js/core/            (new in 2.0) workbook-read.js + workbook-worker.js (SheetJS reader in a Web Worker), workbook.js (sheet detection,
                           mapping, units, fiscal years, quality checks, statements), metrics.js (ratio definitions and health summary),
                           intel-export.js (Excel with formulas, CSV)
assets/js/intel/           the Company Intelligence interface: app.js (import, preview, mapping), dashboard.js, store.js (IndexedDB)
assets/data/samples/       the fictional Helio Foods Group workbooks (.xls 11,575 rows, .xlsx 26,581 rows), written by tests/make_workbooks.py
assets/vendor/             SheetJS CE 0.20.3 and GSAP 3.13.0 with ScrollTrigger (see its README for licences)
AUDIT.md                   the calculation audit: what was checked against which library, errors found and fixed, what is unverified
assets/js/home/            home.js (framing, doorways, render loop), painting.js (WebGL), scenes.js (the scroll story)
assets/js/valuation/       the Company Valuation Studio's interface (panels, charts, tutorial drawer, report view)
assets/js/data/valuation-example.js   the fictional example company (statements that reconcile), valuation-tutorials.js (the tutorials)
assets/js/pages/           one module per page (finance-risk.js, analytics-supervised.js, …)
assets/js/data/rooms.js    the six rooms: names, chapters, colours, one-line descriptions
assets/js/data/subpages.json  each room's pages: the hub cards and the page menus are generated from it
assets/data/               world-markets.json (map outlines + World Bank data), sp500-monthly.json (Shiller), sp500-lab.json (Shiller, monthly since 1871, for the forecast lab)
assets/js/data/learn-items.js  the Learn room's skills and questions (with author-set item parameters)
assets/js/data/lessons/    one file per lesson (text, worked example, calculator, number checks); meta.js is generated
assets/painting/           the painting at four widths, flow map, relief map, meta.js (flower positions)
assets/img/                room flowers, social image, icons, canvas texture
assets/fonts/              Bodoni Moda and Atkinson Hyperlegible Next (self-hosted, SIL OFL)
tools/                     asset pipeline and maintenance scripts (not served to visitors’ pages)
tests/                     statistics tests against SciPy and statsmodels
```

## Common edits

- **Room text:** edit the room’s `index.html` directly.
- **Header, footer, page menus, hub cards, contents lists:** edit `tools/chrome.mjs` or `assets/js/data/subpages.json`, then run `node tools/chrome.mjs`. It rewrites only the marked blocks in each page.
- **Room names or one-liners on the homepage:** `assets/js/data/rooms.js`, plus the doorway names, plaque list and “Why sunflowers?” notes in `index.html`.
- **Data files:** `python3 tools/build_sp500.py`, `python3 tools/build_sp500_lab.py` (rerun after each December to roll the forecast lab forward, then `node tests/forecast-lab.test.mjs`) and `node tools/build_map.mjs` (instructions at the top of each) rebuild `assets/data/`.
- **Lessons:** edit `assets/js/data/lessons/<id>.js`, run `node tests/lessons.test.mjs` (every number printed in a worked example must match its `checks`), then `node tools/lessons.mjs && node tools/chrome.mjs`.
- **Courses:** follow `assets/js/data/study/AUTHORING.md`. Run `node tools/study-check.mjs <course>` (it recomputes every number, balances entries, checks TeX, answer keys and the catalogue's study order), then `node tools/study.mjs && node tools/chrome.mjs`. With the site served locally, `node tests/study-playthrough.mjs http://localhost:8000/` answers every exercise through the real pages using its answer key.
- **Contact address:** `assets/js/pages/contact.js` (`ADDRESS`) and the links in `contact/index.html`.
- **After changing any CSS or JS:** run `node tools/bump.mjs` so browsers fetch the new files (GitHub Pages caches for 10 minutes).

## Run locally

```
python3 -m http.server 8000
# open http://localhost:8000/
```

(Opening the HTML files directly from disk won’t work: browsers block JavaScript modules on `file://`.) Every link is relative except in `404.html`, which only GitHub Pages serves.

## Publishing and renaming

GitHub Pages publishes the `main` branch as it is: Settings → Pages → Build and deployment → Source: *Deploy from a branch*, Branch: `main`, folder `/ (root)`. Each push to `main` usually goes live within a couple of minutes.

The repository name appears in the address, so it is written into the canonical and social-preview URLs, `sitemap.xml`, `robots.txt`, `404.html` and `SITE_PATH` in `tools/chrome.mjs`. After renaming the repository, update them all at once (replace `NEW-NAME`; works on macOS and Linux):

```
grep -rl '/sunflower-intelligence/' --exclude-dir=.git . | xargs perl -pi -e 's#/sunflower-intelligence/#/NEW-NAME/#g'
```

## Tests

```
pip install numpy pandas scipy statsmodels scikit-learn numpy-financial   # only needed to regenerate fixtures
python3 tests/make_fixtures.py       # reference values from SciPy, statsmodels, numpy-financial
python3 tests/make_fixtures_ml.py    # from scikit-learn and SciPy
python3 tests/make_fixtures_mkt.py   # from pandas, NumPy and scikit-learn
node tests/arcade.test.mjs  # 10,738 checks: the arcade's Python, pandas, SQL and CSS interpreters, every level's solution and recap, and the generated questions
                            # (Python answers are compared with real python3, and every pandas level and generated pandas question with real pandas when it is installed)
node tests/stats.test.mjs   # 362 checks: distributions, descriptives, correlation, OLS, BP, VIF, HC3, Holt-Winters, unit economics, options, bonds,
                            # WACC, logistic regression, ROC, k-means, A/B test, IRT, BKT, HLR, NPV/IRR/MIRR/payback, rationing (MILP),
                            # portfolio moments, frontier and max Sharpe (SLSQP), CAPM, drawdown, VaR/ES, Monte Carlo, backtests, Kupiec, Christoffersen
node tests/ml.test.mjs      # 75 checks: CART vs scikit-learn, k-NN, AUC, cross-validation, random forest, Ward vs SciPy, adjusted Rand, PCA
node tests/mkt.test.mjs     # 828 checks: attractiveness scores, rescaling, CAGR, haversine, index vs average, segment sizing, targeting
node tests/lessons.test.mjs # 755 checks: every lesson's shape, worked-example numbers, tool links, and calculator at defaults and extremes
node tests/accounting.test.mjs  # 489 checks: the accounting engine (entries, ledger, trial balance, statements, cash flows, closing) on the Lantern case
node tests/cleaning.test.mjs    # 721 checks: the cleaning engine and the datasets (planted defects against the clean truth)
node tests/mixsim.test.mjs      # 738 checks: the marketing mix simulator (shares, elasticity, awareness, profit)
node tests/csv.test.mjs         # the table reader's date handling
node tests/video.test.mjs       # every finance lesson video: storyboard up to date, narration covers the whole lesson,
                                # no raw TeX reaches the narrator, authored scripts' numbers recomputed
node tools/study-video-plan.mjs # rewrites assets/js/data/study/FINANCE_VIDEO_PLAN.md (each lesson's video and plan)
python3 tests/make_fixtures_valuation.py && node tests/valuation.test.mjs   # the valuation engine against figures worked independently in NumPy,
                                # edge cases, the example company, the statement importer, the EDGAR mapper and the report
python3 tests/make_fixtures_audit.py && node tests/audit.test.mjs   # 7,201 checks: every finance and statistics engine against NumPy, SciPy,
                                # statsmodels, scikit-learn and numpy-financial (see AUDIT.md)
python3 tests/make_workbooks.py && node tests/workbook.test.mjs    # 1,078 checks: the .xls and .xlsx samples (needs xlwt, xlrd, openpyxl):
                                # row counts, mapping, units, fiscal years, reconciliation, ratios, the Excel export's formulas
node tools/study-check.mjs      # every course: content contract, numbers, answer keys, TeX, catalogue order
node tests/study-playthrough.mjs <local site URL>   # every lesson, test and project answer (1,743) through the real pages (needs Playwright)
```

## Rebuilding the painting assets

```
pip install numpy opencv-contrib-python-headless pillow
python3 tools/retouch.py tools/source/painting-original.jpg tools/source/painting-master.png
python3 tools/build_assets.py tools/source/painting-master.png
```

`retouch.py` removes the duplicated “Vincent” on the vase and recolours a grey-blue artefact around one flower’s centre. `build_assets.py` writes the sized images, flow and relief maps, the room flowers, the social image and `meta.js`, and keeps the first-paint framing script in `index.html` in step. If the painting changes, re-measure the flower positions at the top of `build_assets.py`.

## Accessibility and performance

- Keyboard: every flower is a link with a visible focus ring; charts take one tab stop and arrow keys walk the data; the life-cycle flower is a tab list.
- Every chart has a table twin; chart colours were checked for colour-blind separation and contrast.
- Heavy sections lower on a page (backtests, clustering, the RFM seed head) render as they scroll near, and long calculations yield between steps; the model comparison runs in a Web Worker.
- Lighthouse lab runs (local server without compression, so real numbers on GitHub Pages should be a little better): accessibility 100 on every page tested; homepage desktop performance 99 (LCP 0.9 s, CLS 0); room pages on simulated mobile 79–93.

## Credits

- Painting: after Vincent van Gogh’s *Sunflowers* (1888–89); source image supplied by the site owner and retouched for this site.
- Letters: [vangoghletters.org](https://vangoghletters.org) (letters 666, 741, 752, 853).
- Data: World Bank World Development Indicators (GDP, population; CC BY 4.0) via github.com/datasets; Natural Earth outlines and capitals (public domain) via world-atlas; S&P 500 prices and dividends from Robert Shiller’s data via github.com/datasets/s-and-p-500. Simulated datasets (shares of invented companies, the shopper survey, the seed club) say so where they appear.
- Libraries: SheetJS Community Edition 0.20.3 (Apache-2.0) reads workbooks; GSAP 3.13.0 with ScrollTrigger drives the homepage scroll. Both are vendored in `assets/vendor/`.
- Fonts: Bodoni Moda (The Bodoni Moda Project Authors, indestructible type*) and Atkinson Hyperlegible Next (The Atkinson Hyperlegible Next Project Authors, for the Braille Institute), both SIL Open Font License; licences in `assets/fonts/`.

## Roadmap

From the original brief, not yet built: a machine-learning lab running scikit-learn in the browser via Pyodide, and saved datasets.
