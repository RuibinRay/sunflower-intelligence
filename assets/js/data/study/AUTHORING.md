# Writing Learn courses: the authoring guide

This guide is the contract between the lesson content and the code that turns it into pages. Follow it exactly: `node tools/study-check.mjs <course>/<slug>` checks every rule it can, and a lesson is not done until that command passes with no errors.

The standard is a university course, not a study guide. A student with no background must be able to learn the skill from the lesson alone, practise it, and prove they can do it. Quality beats length, but the parts listed below are all required.

---

## 1. Where things live

```
assets/js/data/study/
  catalog.js                 schools, all 32 courses, modules and lesson order (slugs), learning paths, labs
  AUTHORING.md               this guide
  f00/  f01/  f02/  b02/  m02/ …  one folder per built course
    case.js / market.js      the course's fictional case: names, accounts, figures. Use them; never contradict them.
    <slug>.js                lesson content (prose, formulas, worked examples). Read at build time only.
    <slug>.ex.js             lesson exercises, answer keys and interactive widgets. Loaded by the page in the browser.
    assess-m1.js …           module tests (one file per module)
    assess-diagnostic.js     course diagnostic
    assess-final.js          cumulative final
    project.js               the applied project
assets/data/study/           datasets students can download (B02)
assets/js/core/accounting.js, cleaning.js, mixsim.js   the engines behind the labs and widgets (tested separately)
```

Lesson slugs and their order come from `catalog.js` (`modules[].lessons`). Do not add or rename lessons there without agreement.

Two files per lesson keeps the reading text apart from the answer keys: the page's HTML is generated from `<slug>.js`, and the browser loads `<slug>.ex.js` only to run the exercises. Answer keys are therefore never printed in the page, though a determined student can read them in the JavaScript, as on any static site.

---

## 2. The lesson file: `<slug>.js`

```js
// <slug>.js — F01 · <Title>. Content only; exercises are in <slug>.ex.js.
export default {
  slug: 'accounting-equation',
  title: 'The accounting equation',
  blurb: 'One or two sentences: what the student will be able to do and why it matters.',
  status: 'draft',                       // 'draft' until an independent reviewer sets 'reviewed'
  objectives: ['Explain …', 'Calculate …', 'Record …'],      // 3–6, each starts with a measurable verb
  prerequisites: [
    { lesson: 'f01/accounts-and-classifications', why: 'You need the five kinds of account.' },
    { text: 'Adding and subtracting signed numbers.' },
  ],
  case: 'lantern',                       // the catalog case this lesson uses, or null
  concept: [ /* blocks */ ],             // The idea
  theory: [ /* blocks */ ],              // In depth
  formulas: [ /* formula cards */ ],     // may be [] when the topic has none
  examples: [ /* worked examples */ ],   // at least one 'simple' and one 'challenging'; add 'applied' where it fits
  demo: [ { widget: 'eq-explorer', intro: 'What to try and what to notice.' } ],
  mistakes: [ { title: 'What students get wrong', html: 'Why it is wrong and how to avoid it.' } ],
  application: [ /* blocks */ ],         // In practice: how a professional uses this in a real decision
  summary: ['Key point', '…'],           // 4–8 points
  glossary: [{ term: 'Asset', def: 'A resource the business controls …' }],
  references: [{ text: 'Author (Year). <i>Title</i>. Publisher.', url: 'https://…', checked: '2026-10-22' }],
  checks: [{ what: 'Total assets after transaction 3', value: 20000 + 10000 + 12000 - 4000, shown: 38000 }],
};
```

### The page these become

The parts appear in this order; the student can't reorder them, so write each one for its place:

| Part | Field | What it must do |
|---|---|---|
| Before you start | `objectives`, `prerequisites` | What the student will be able to do; what to review first (links). |
| The idea | `concept` | Teach from first principles in plain language. Introduce every term before using it. Say why it matters and when it is used. Bring in the case. |
| In depth | `theory` | Definitions, assumptions, rules, methods, limitations, comparisons (US GAAP vs IFRS where relevant). Don't skip essential theory for brevity. |
| Formulas | `formulas` | Every formula with every symbol defined, units and assumptions. |
| Worked examples | `examples` | Step-by-step solutions: one simple, one more challenging, and an applied one where it fits. |
| Explore | `demo` | Interactive demonstrations (widgets from the `.ex.js` file). |
| Common mistakes | `mistakes` | 3–6 real misconceptions: what students believe, why it fails, the fix. |
| Guided practice | `.ex.js guided` | Problems with hints. |
| On your own | `.ex.js independent` | Problems without hints; answers only after the student submits or asks. |
| In practice | `application` | A professional using this in an actual business decision. |
| Knowledge check | `.ex.js check` | Graded: conceptual, numerical and applied questions. 80% completes the lesson. |
| Summary | `summary`, key formulas, `glossary`, `references` | Recap, terms, sources. |

Length: `concept` + `theory` + `application` together should be roughly **1,800–3,500 words**. The checker warns outside 1,500–4,500. Estimated minutes are calculated from the words, examples and exercises; don't set them.

### Blocks

`concept`, `theory` and `application` are arrays of blocks. Each block is an object with one of these shapes:

| Block | Shape | Renders as |
|---|---|---|
| Paragraph | `{ p: 'html' }` | A paragraph. Keep to 2–5 sentences. |
| Subheading | `{ h: 'Text' }` | An `h3` inside the part. |
| Lists | `{ list: ['html', …] }`, `{ ol: ['html', …] }` | Bulleted or numbered list. |
| Callout | `{ callout: 'key' \| 'note' \| 'warn' \| 'standards', title: 'Text', html: 'html' }` | Key idea, side note, caution, or a standards box (US GAAP vs IFRS, effective dates). |
| Display maths | `{ math: 'TeX' }` | A centred equation. |
| Table | `{ table: { caption, head: ['…'], rows: [['…']], align: ['l', 'r'], foot: [['…']], note } }` | A data table. Numbers right-aligned with `align`. `foot` rows are totals. |
| Journal | `{ journal: { caption, entries: [{ date: '2026-03-03', lines: [{ acct: 'Equipment', dr: 12000 }, { acct: 'Cash', cr: 4000 }], memo: 'Bought espresso equipment.' }] } }` | A general journal: debits first, credits indented. Must balance; accounts must exist in the course chart. |
| T-accounts | `{ taccounts: { caption, accounts: [{ name: 'Cash', dr: [['3 Mar', 20000]], cr: [['4 Mar', 1800]] }] } }` | T-accounts with the balance computed and shown on the normal side. |
| Statement | `{ statement: { title: 'Lantern Coffee Co.', subtitle: 'Income statement for March 2026', sections: [{ head: 'Revenue', rows: [['Catering revenue', 5600]], total: ['Total revenue', 7100] }], grand: ['Net income', 990] } }` | A financial statement layout. Amounts in dollars; negative amounts in parentheses automatically. Totals are checked against the rows. |
| Definitions | `{ define: [['Term', 'html definition'], …] }` | A definition list. |
| Case | `{ case: 'html' }` | A paragraph from the fictional case, tagged “Fictional case”. |
| Figure | `{ figure: { svg: '<svg viewBox="…">…</svg>', caption: 'html', alt: 'Full description of what the figure shows.' } }` | An inline SVG diagram. Use `currentColor` and the CSS variables `var(--ink)`, `var(--ink-3)`, `var(--rule-strong)`, `var(--series-1)`, `var(--series-2)`, `var(--series-3)` so it works with the site's colours. No raster images. |
| Quote | `{ quote: { text: 'html', cite: 'html' } }` | A short quotation (one sentence at most, attributed). |

### Inline HTML allowed in strings

`<b> <strong> <i> <em> <sub> <sup> <br> <code> <abbr title="…"> <a href="…">`, plus three special tags:

- `<m>TeX</m>`: inline maths, rendered by KaTeX when the page is built.
- `<M>TeX</M>`: display maths inside a paragraph (prefer the `{ math }` block).
- `<x>formula</x>`: an Excel formula, shown exactly as typed in code type (B03). Write it raw: `<x>=SUMIFS(F2:F13,B2:B13,"<>Online")</x>`; its `<`, `>`, `&` and straight quotes are text, not HTML, and the quote checks skip it. Allowed in exercises too.
- `<g>term</g>`: links the word to its glossary entry. The term must be in this lesson's or an earlier lesson's `glossary`, or in a course that comes earlier in the study order (the site glossary is shared). A term defined in two courses must be defined identically: the site shows the first.

No other tags, no attributes besides `href` and `title`, no Markdown, no inline styles. Formulas outside `<x>` (in plain prose or `<code>`) would break on `<` and `&`: always use `<x>`.

### Maths

- Write TeX inside JavaScript with `String.raw` so backslashes survive: ``{ math: String.raw`\text{Assets} = \text{Liabilities} + \text{Equity}` }``. In ordinary quotes every backslash must be doubled (`'\\frac{a}{b}'`).
- The trap: in ordinary quotes a single backslash is silently eaten. `'\times'` becomes a tab and `imes`, `'\frac'` a form feed and `rac`, `'\div'` just `div`. The result is still valid TeX, so it renders wrongly rather than failing. The checker now flags control characters, common commands that lost their backslash inside `<m>`, and the opposite mistake (doubled backslashes inside `String.raw`). A `%` inside `<m>` starts a TeX comment: write `\%`.
- Thousands separators inside TeX: `12{,}000`. Currency inside TeX: `\$12{,}000`. Words: `\text{…}`. Multiplication: `\times`.
- Keep currency and words outside TeX when you can: `the payment of $1,800 covers <m>12</m> months` is easier to read than putting the whole sentence in TeX.
- Exercises (`.ex.js`) cannot use TeX (the browser has no maths renderer). Use plain text with Unicode: × ÷ − ² ³ ≤ ≥ ≈ Σ √ and fractions like 1,800 ÷ 12.

### Formula cards

```js
{ id: 'straight-line', name: 'Straight-line depreciation (per year)',
  tex: String.raw`\text{Depreciation} = \dfrac{\text{Cost} - \text{Residual value}}{\text{Useful life}}`,
  where: [[String.raw`\text{Cost}`, 'What the asset cost to buy and get ready for use', '$'],
          [String.raw`\text{Residual value}`, 'What the business expects to sell it for at the end', '$'],
          [String.raw`\text{Useful life}`, 'How long the business expects to use it', 'years']],
  assumptions: 'The asset is used up evenly over its life.',
  note: 'Other methods (declining balance, units of production) exist; F02 covers them.' }
```

Every formula card needs `id`, `name`, `tex` and `where` (one row per symbol, with its unit; use `''` for pure numbers). Key formulas also appear in the site's formula library.

### Worked examples

```js
{ level: 'simple',                        // 'simple' | 'challenging' | 'applied'
  title: 'Short title',
  fictional: true,                        // true for any invented business, person or number
  setup: 'html: the situation and the question',
  steps: ['html: step 1 — show the substitution and the arithmetic', '…'],   // at least 3 steps
  answer: 'html: the final answer, with units',
  interpretation: 'html: what the answer means for the business',
  journal: { entries: [...] },            // optional: shown under the setup, in the journal block's format
  table: { head: [...], rows: [...] },     // optional: a table block, same format as in the lesson body
  statement: { title, sections, … } }      // optional: a statement block
```

When an example has a `journal`, `table` or `statement`, the page shows it under the setup, so don't repeat the whole entry in `answer`: refer to it.

Show the reasoning, not only the arithmetic: name the rule used in each step. A challenging example combines ideas or needs a judgement; an applied example puts the method to work on a realistic business decision.

### `checks`: every number is recomputed

Every number you print in prose, tables, examples, journal entries and statements must be reproduced by a calculation in `checks`:

```js
checks: [
  { what: 'Insurance expense per month', value: 1800 / 12, shown: 150 },
  { what: 'Net income for March', value: 7100 - 6110, shown: 990 },
  { what: 'Margin on price', value: (3.49 - 2.37) / 3.49, shown: 0.321, tol: 0.0005 },
]
```

`value` is the computation written out (not a copy of the number); `shown` is what the text prints; `tol` defaults to 0.005. The checker fails if they differ. Journal entries must balance and statement totals must add up; the checker does that itself.

---

## 3. The exercise file: `<slug>.ex.js`

```js
// <slug>.ex.js — F01 · <Title>: widgets, practice and the knowledge check (answer keys live here).
export const widgets = { 'eq-explorer': { type: 'equation', … } };
export const guided = [ /* 3–4 exercises, each with hints */ ];
export const independent = [ /* 4–6 exercises */ ];
export const check = [ /* 5–6 exercises: ≥1 conceptual, ≥1 numerical, ≥1 applied */ ];
```

### What counts

- **Guided practice** is scaffolded. Every item has at least one hint (better: a nudge, then a near-solution) and a full worked `solution`. Guided answers count toward completing the lesson, not toward mastery.
- **On your own** items have a `solution` but no hints needed. First attempts count toward mastery.
- **Knowledge check** items have no hints. A score of at least 80% (with every guided item attempted) completes the lesson. First attempts count toward mastery.
- Module tests, the diagnostic and the final use the same exercise shapes (see section 5).

### Fields every exercise has

```js
{ id: 'f01-eq-g1',              // unique in the course: <course>-<lesson short code>-<g|i|k><n>
  type: 'mc',                   // see the table below
  kind: 'conceptual',           // 'conceptual' | 'numerical' | 'applied'
  prompt: 'html (no TeX)',
  data: { table: { head: [...], rows: [[...]] } },   // optional: a small table shown under the prompt
  hints: ['A nudge.', 'Nearly the answer.'],         // required for guided items
  solution: 'html: the worked solution, shown after the student submits or asks',
  why: 'html: one or two sentences shown with a right answer (optional)' }
```

Write `solution` as a short worked method, not just the answer. Feedback on wrong answers must explain the misunderstanding and point to the right method.

### Exercise types

| `type` | Extra fields | Notes |
|---|---|---|
| `mc` | `options: ['…']`, `answer: 0`, `feedback: { 1: '…', 2: '…' }` | One right option. Give feedback for each wrong option that a student could plausibly choose: say why it is tempting and why it is wrong. Options are shuffled; don't write “all of the above”. |
| `multi` | `options`, `answer: [0, 2]`, `feedback` | Select all that apply. Say so in the prompt. |
| `num` | `answer: 150`, `check: () => 1800 / 12`, `tol: 0.5`, `unit: '$' \| '%' \| 'units' \| …`, `places: 0`, `wrong: [{ value: 1800, say: 'That is the whole policy…' }]` | `check` must recompute the answer independently; the checker fails if it differs. `tol` is absolute (default: 0.5% of the answer, at least 0.005). Percentages are entered as percentages (6 means 6%). `wrong` lists common wrong answers with targeted feedback. |
| `fill` | `text: 'Assets = [[0]] + [[1]]'`, `blanks: [{ options: ['Liabilities', 'Revenue', 'Expenses'], answer: 0 }, { accept: ['equity', 'owners equity', 'shareholders equity'] }]` | Each `[[n]]` is a blank: a drop-down (`options` + `answer`) or a short text box (`accept`, compared ignoring case, spaces and punctuation). Prefer drop-downs. When every blank offers the same list of words (a word bank), the page shows that list in a shuffled order; other lists keep your order. `fixed: true` keeps your order. |
| `classify` | `items: ['Cash', 'Unearned Revenue']`, `categories: ['Asset', 'Liability', 'Equity', 'Revenue', 'Expense']`, `answer: [0, 1]`, `feedback: { 1: '…' }` | Each item gets a drop-down of the categories. `feedback` keyed by item index explains that item. The page shows the items in a shuffled order (fixed for each item id), so write each item to stand on its own; `fixed: true` keeps your order. |
| `order` | `items: ['first', 'second', …]` (in the correct order) | Shown shuffled; the student numbers them. |
| `journal` | `chart: 'f01'`, `accounts: ['Cash', …]` (optional: the drop-down list; default the whole chart), `lines: [{ acct: 'Equipment', dr: 3000 }, { acct: 'Accounts Payable', cr: 3000 }]`, `date: '2026-03-03'` | The student builds the entry line by line. Checked by account and side, ignoring line order; amounts to the cent. Lines must balance. |
| `equation` | `answer: { assets: 3000, liabilities: 3000, equity: 0 }` | The student enters the signed change in each side of the accounting equation. |
| `rows` | `data.table` (required), `answer: [2, 5]` | The student selects table rows that meet a condition (for example, the duplicates). `answer` indexes start at 0. Rows have no visible numbers unless the table sets `index: 0` (or `1`), which adds a “row” column numbered from that base; feedback and the answer line then use the same numbers. Set it whenever a prompt, hint or solution refers to rows by number. When the table already has its own row-number or id column, use `index: { col: 0 }` instead: rows are then named by that column’s value, and no extra column is added. |
| `short` | `rubric: ['criterion', …]`, `model: 'html model answer'` | A written answer (a recommendation, an explanation). Marked by the student against the rubric and model answer; counts as done, never toward mastery. Use only where writing is the skill. |
| `formula` | `sheet: { cells, tables?, names?, fixed? }`, `cell: 'F2'`, `fill: 'F2:F13'` (optional), `answer: '=D2*E2'`, `view: 'A1:F13'`, `formats`, `widths`, `require: ['SUMIFS']`, `wrong: [{ formula, say }]`, `alt: ['=E2*D2']` | B03. The student types a formula into a cell of a worksheet; with `fill`, it is filled across the range as Excel's fill handle does (relative references move, `$` ones stay). Marked by its results, on the sheet and on two copies with the numbers changed, so a typed-in result or a reference that works by luck fails; `require` names functions the answer must use. See §4 “B03 spreadsheet widgets” for the sheet format. |
| `steps` | `steps: [exercise, …]` | A multi-step problem: each step is a full exercise (any type except `steps`) with its own hints. Use for guided practice that walks through a method. The parent has `id`, `type`, `kind`, `prompt`, `solution`; each step has its own `id` and may carry its own `data.table`, shown under its prompt. |

Numbers in exercises follow the same rule as content: a `num` item's `check` recomputes it, a `journal` key balances, and anything a prompt states must agree with the case files.

---

## 4. Widgets (interactive demonstrations)

Widgets go in `widgets` in the `.ex.js` file, keyed by an id that `demo[].widget` refers to. Every control must do something meaningful; if a widget would only decorate, leave it out.

### Shared widgets (all courses)

**`formula`**: a Formula Explorer. Sliders change the inputs; the answer, the working and an optional chart update.

```js
'sl-dep': { type: 'formula', title: 'Straight-line depreciation',
  intro: 'Change the cost, residual value and life.',
  inputs: [
    { id: 'cost', label: 'Cost', min: 1000, max: 50000, step: 500, value: 12000, fmt: 'money' },
    { id: 'life', label: 'Useful life', min: 1, max: 20, step: 1, value: 5, fmt: 'int', unit: 'years' },
  ],
  compute: (v) => ({
    headline: { label: 'Depreciation per year', value: `$${(v.cost / v.life).toFixed(2)}` },
    rows: [['Per month', `$${(v.cost / v.life / 12).toFixed(2)}`]],
    note: 'Plain-language interpretation of the result for these inputs.',
    chart: { kind: 'line', x: { label: 'Year', values: [0, 1, 2] }, series: [{ name: 'Book value', values: [12000, 9600, 7200] }], y: { label: 'Book value ($)' } },   // optional
  }) }
```

`fmt` is `'money' | 'pct' | 'int' | 'num'` (`pct` shows the value with a % sign: 6 means 6%). `compute` must work at every input's min, max and default (the checker runs all of them) and return `{ headline, rows, note }`, optionally `chart` (`kind: 'line' | 'bar'`, up to three series) or `error` (a message when the inputs make no sense). Use this for any calculation a student should explore: depreciation, interest, break-even, markup and margin, elasticity, z-scores, scaling.

**`chart`**: a fixed chart of data you supply, with its data table for screen readers. `x.format: 'year'` prints years without separators; `endLabels: false` drops the line-end labels (the legend remains).

```js
'plc-curve': { type: 'chart', kind: 'line', title: '…', x: { label: 'Year', values: [1, 2, 3] },
  series: [{ name: 'Sales', values: [10, 40, 90] }], y: { label: 'Units (thousands)' }, note: 'html' }
```

### F01 accounting widgets (engine: `assets/js/core/accounting.js`; chart and case: `f01/case.js`)

Transactions in widgets use the same shape as `case.js`: `{ id, date, text, lines: [{ acct, dr } | { acct, cr }], cash? }`. To reuse the March transactions, list their ids: `transactions: ['m1', 'm2', 'm3']` (and `'a1'`… for the adjustments).

- **`equation`**: the accounting equation explorer. Steps through transactions, showing each account's balance in equation columns (assets = liabilities + equity) and bars for the three totals, always in balance.
  `{ type: 'equation', transactions: ['m1', …], mode: 'watch' | 'predict' }`. In `predict` mode the student enters the change in assets, liabilities and equity before each transaction is revealed.
- **`journal`**: the transaction analysis drill (the core of the Accounting Lab). For each transaction the student picks the accounts affected, whether each increases or decreases, debit or credit, the amounts, the effect on the equation and the statements affected; then sees feedback and the correct entry.
  `{ type: 'journal', transactions: [...], ask: ['accounts', 'direction', 'side', 'amount', 'equation', 'statements'] }` (`ask` lists which questions to include; default all).
- **`ledger`**: posting. Shows the journal and the T-accounts side by side; “Post next entry” posts one entry and highlights where each line lands; the trial balance updates.
  `{ type: 'ledger', transactions: [...], show: ['taccounts', 'trial'], mode: 'watch' | 'balance' }`. In `balance` mode the student calculates each account's balance before it is shown.
- **`statements`**: from an adjusted trial balance to statements. The student places each account on the right statement and works out net income, ending retained earnings and total assets.
  `{ type: 'statements', transactions: ['m1', …, 'a7'], build: ['income', 'equity', 'balance'] }`.

### F02 additions to the accounting engine (`assets/js/core/accounting.js`; chart and case: `f02/case.js`)

- **Account type `contra-revenue`** (normal debit; Sales Returns and Allowances, Sales Discounts). It appears among the revenues as a negative amount, reduces net income and is closed with the revenues.
- **Account fields** used by the F02 statements: `section: 'cost' | 'operating' | 'other' | 'tax'` on expenses (and `'other'` on non-operating revenue) places the account on the multi-step income statement; `da: true` marks depreciation and amortisation (EBITDA); `interest: true` marks interest (EBIT); `noncash: true`, `gain: true` and `loss: true` tell the indirect method what to add back or subtract; `cashClass: 'operating' | 'investing' | 'financing'` overrides the activity of an account (e.g. Current Portion of Long-Term Debt, Dividends Payable).
- **Entry field `cashLabel`** names the line on a direct-method statement of cash flows (`'Cash paid to employees'`).
- **`multiStepIncome(ledger, chart)`**: net revenue, cost of sales, gross profit, operating expenses, operating income, other items, income before tax, income tax, net income, EBIT and EBITDA. **`indirectOperating(ledger, chart, opening)`**: net income, noncash adjustments and working-capital changes, and cash from operations; it must equal the direct method's operating total (the F02 case checks this).
- **`f02/case.js`** exports `CHART`, `FACTS`, `YEAR` (the year in summary entries), `ADJUSTMENTS`, `LEDGER`, `DERIVED` (every quoted figure), `STATEMENTS` (the four statements as `statement` blocks, ready for a lesson), `COSTING` (FIFO, LIFO and average for `HOUSE_BLEND_Q4`), `AGING` and `IDENTITIES`. Use them; don't retype the numbers.
- The F01 widgets take `chart: CHART` and inline transactions, so they work with F02's accounts. The `statements` widget also takes `period: { start, end, phrase: 'For the ten months ended' }`.

### B02 data widgets (engine: `assets/js/core/cleaning.js`; datasets in `assets/data/study/`)

Datasets (all fictional, generated with known defects; see `assets/data/study/README.md` once built):

- `lantern-orders`: Lantern Coffee's online-shop order export. Columns: `order_id, order_date, customer_id, email, region, product, size_g, quantity, unit_price, discount, order_total, channel, subscription, rating`. Defects: exact duplicate rows; repeated order ids with changed values; dates in several formats (ISO, day/month/year, month/day/year, written out, spreadsheet serial numbers); prices stored as text with `$`, thousands separators and one decimal comma; negative, zero and impossible quantities; region spelled several ways; product names with stray spaces and case; missing emails and ratings; order totals that don't equal quantity × price − discount; one genuine bulk order and one typing-error outlier.
- `harborview-bookings`: hotel bookings. Columns: `booking_id, booked_on, check_in, check_out, nights, room_type, adults, children, rate, channel, country, status, total`. Defects: check-out before check-in; nights that don't match the dates; placeholder rates (0 and 9999); country written as codes and names; blank `children` meaning 0; duplicate bookings from a channel-manager sync; a right-skewed total.
- `northfield-students`: student records. Columns: `student_id, programme, year, gpa, credits, attendance_pct, study_hours, scholarship, entry_score, residence`. Defects: GPA on two scales (0–4 and 0–100); attendance above 100%; study hours missing more often in some years; programme names spelled several ways; skewed study hours; extreme entry scores.

- **`cleaning`**: a mini Data Cleaning Lab on a dataset (or an inline table), limited to the operations the lesson teaches. The student inspects the issues, applies steps, sees the table and the summary statistics change, and reads what each step did.
  `{ type: 'cleaning', dataset: 'lantern-orders' | { columns: ['…'], rows: [['…']] }, ops: ['dedupe', 'dedupe-key', 'trim', 'case', 'map', 'to-number', 'to-date', 'fill', 'drop-missing', 'flag-missing', 'validate', 'outliers', 'transform', 'scale', 'encode', 'derive', 'rename', 'drop-column'], watch: ['quantity', 'region'], task: 'html: what to achieve' }`
- **`cleaning` options beyond the basics** (supported by `assets/js/study/widgets/cleaning.js`):
  - `ops: []`, or leaving `ops` out, gives an inspect-only view: the profile and the issue list, with no steps. Add `advice: false` to hide each issue's detail line and “Why it matters” panel, which hint at the fixes (useful when a lesson teaches diagnosis and leaves repair to B02).
  - `split: 'column'` names a column whose values are `train` or `test`. With `fit: ['train', 'all']` the student chooses whether scaling and encoding parameters are fitted on the training rows only or on all rows, which shows leakage.
  - `target: 'column'` names the outcome column for `encode` with `method: 'target'`.
  - `goals: [{ rule, column, … }]` sets what to achieve. Goals use the same shape as validation rules, and the widget reports progress as goals are met. The rule types are `unique`, `no-missing`, `type`, `in-set`, `range` (`min`, `max`, `integer`), `pattern`, `rows-between`, `missing-between` (a column keeps between `min` and `max` missing values, e.g. to require that unknown values stay unknown), `equals` and `compare` (one column against another, e.g. check-out after check-in).
  - `transform` also has `fn: 'rescale'` (multiply values above a threshold, e.g. GPAs on a 0–100 scale).
  - The data table's column headers sort the view (not the data).
- **`distribution`**: a histogram explorer for one numeric column: choose a transformation (none, log, log(1 + x), square root) and an outlier rule (1.5 × IQR, |z| > 3, modified z > 3.5) and see the shape, skewness and flagged values change.
  `{ type: 'distribution', dataset: 'harborview-bookings', column: 'total', transforms: ['none', 'log', 'log1p', 'sqrt'], rules: ['iqr', 'z', 'mad'] }` or `{ values: [12, 15, …], label: 'Order value ($)' }`.

### M02 marketing widgets (engine: `assets/js/core/mixsim.js`; market: `m02/market.js`)

- **`mixsim`**: the Marketing Mix Simulator, cut down to the decisions a lesson is about. `lock` fixes decisions at the given values (or at `DEFAULT_PLAN` with `true`); the rest are open.
  `{ type: 'mixsim', lock: { tier: 'single', range: 'one', channels: true, promotion: true }, show: ['units', 'share', 'revenue', 'margin', 'contribution', 'satisfaction', 'awareness', 'elasticity'], note: 'html' }`
- **`plc`**: the product life cycle explorer: sales and profit curves over the stages, with the stage boundaries draggable by keyboard and pointer, and the typical objectives and 4P decisions for the selected stage.
  `{ type: 'plc', stages: ['introduction', 'growth', 'maturity', 'decline'] }`

For any other calculation (break-even, markup, price build-up, GRPs, ROAS), use the `formula` widget.

---

### B03 spreadsheet widgets (engine: `assets/js/core/sheet.js`; case: `b03/case.js`)

The engine is a small spreadsheet: A1 references with `$`, ranges, whole columns (`F:F`), tables with structured references (`Orders[order_total]`, `[@quantity]`), defined names, Excel's operator precedence (unary minus before `^`, so `=-2^2` is 4), error values (`#DIV/0!`, `#N/A`, `#VALUE!`, `#REF!`, `#NAME?`, `#NUM!`, `#SPILL!`, `#CALC!`), dynamic arrays that spill (and the spilled range operator, `A2#`), 1900-system dates, and about 110 functions with Excel's rules, tested against LibreOffice and Microsoft's documentation (`tests/sheet.test.mjs`). The list is `FUNCTIONS` in sheet.js; it has no `OFFSET`, `INDIRECT`, `LET`, `LAMBDA`, sheet references (`Sheet2!A1`) or charts.

A **sheet** is `{ cells: { A1: 'Product', B2: 14, C2: '=B2*2', … }, tables: { Orders: 'A1:M232' }, names: { Rate: 'H1' }, fixed: ['J2:K5'] }`. Cell values are numbers, `true`/`false`, text, or formulas starting with `=`; dates are serial numbers (`isoToSerial('2026-03-14')`, or let `tableCells` convert ISO dates). The marker checks a formula on the sheet and on three test copies: numbers are scaled by random factors, and whole numbers that read as dates (2000–2050) all move by the same whole number of months, so month windows keep their meaning but a typed-in date stops matching. A count or amount in that range (48,200 cans, say) would move by months too, so the checker warns about whole numbers from 36,526 to 55,153 that aren't fixed, varied, date-formatted or under a date-like header. Each number is scaled independently, so a total that should equal the sum of other cells must be a formula (`=SUM(B2:B4)`), not a typed number, or the copies contradict themselves. A formula that spills (FREQUENCY, UNIQUE, SORT …) is marked on its whole result. `fixed` lists cells that must keep their values on the copies (a sorted rate table that an approximate match relies on; prices whose rounding two correct answers handle differently); a fixed cell can't catch a typed-in copy of its value, so fill such items across cells that differ. `vary: { F1: [v1, v2] }` gives an input cell other values on the copies instead (the month a dashboard shows, say): with the data dates `fixed`, a formula that works only for the shown month (a typed date, a typed count) then fails. Scaling can also make a copy meaningless: a normal mean scaled by 1.3 sits hundreds of SDs from the cut-off, so every probability is 0 or 1 and a typed-in SD would pass. The checker warns when the answer is the same on every copy, or 0 or 1 on all of them; give such inputs `vary` values that keep the question sensible (a mean and SD close to the cut-offs, a confidence level between 0.9 and 0.99). Set `variants` (default 3) higher if an item's `wrong` slips pass by chance (the checker says so). When a student's formula gives the same results as several `wrong` slips, the page shows the one typed exactly (ignoring spaces and case), else the one using the same functions, else the first; the checker warns about two slips with the same results and the same functions, whose first message must then fit both. A prompt or solution that tells the student to “change D10” must point at a cell the page's worksheet lets them edit (`editable`); the checker flags it otherwise. `formats` maps a column letter or a cell to a number format: `'general'`, `'0.00'`, `'#,##0'`, `'$#,##0.00'`, `'0.0%'`, `'date'` (14 Mar 2026), or a date pattern such as `'mmm yyyy'`. `b03/case.js` builds sheets for you: `ordersCells({ cols: ['order_date', 'product', 'quantity'], n: 12 })`, `eventsCells()`, `productCells({ at: 'P1' })`, `tableCells(columns, rows, { at, raw })` (`raw: true` keeps every value as given, e.g. B02's raw export with its text dates and prices); each returns `{ cells, range, last, colOf }`.

- **`sheet`**: a working worksheet. Students type values and formulas into the editable cells and everything recalculates; the tools are the ones the lesson teaches.
  `{ type: 'sheet', title, sheet, view: 'A1:H14', formats, widths: { C: 18 }, editable: true | 'H2:H14', mark: ['H2:H14'], rules: [conditional-format rules], tools: ['formulas', 'fill', 'goalseek', 'datatable', 'solver', 'cf', 'reset'], goalseek: { target: 'B15', goal: 0, changing: 'B3' }, datatable: { target, input, values: [..], input2?, values2?: [..], format }, solver: { objective, sense: 'max' | 'min' | 'value', target?, changing: ['B4:B7'], constraints: [{ cell, op: '<=' | '>=' | '=', rhs: 55 | 'D9', label }], integer: ['B4:B7'], nonNegative: true }, note }`.
  `controls: [{ cell, label, options: [[3, 'March'], [4, 'April']] }]` puts drop-down lists above the grid that set an input cell, as a data-validation list does. `formulas` toggles Show Formulas; `fill` adds Fill down (to the end of the neighbouring data, like a double-click on the fill handle) and Fill right; the Solver uses Simplex LP (the model must be linear) and lets the student switch constraints, integrality and non-negativity off to see what changes. Conditional-format rules: `{ range, type: 'greater' | 'less' | 'between' | 'equal' | 'text' | 'top' | 'bottom' | 'above' | 'below' | 'duplicate' | 'bar' | 'scale' | 'icons' | 'formula', value, value2, percent, formula, style: 'good' | 'bad' | 'warn', stop: true }`, listed in precedence order (the first is the top of Excel's Rules Manager): where two rules set the same thing the higher one wins, and `stop` is Stop If True. With `tools: ['cf']` the student adds rules (a new rule goes to the top, as in Excel), reorders them, ticks Stop If True and deletes them. The Solver panel shows an Answer Report of each constraint's value, limit, slack and status; the Data table panel uses Excel's names (column input cell for values down the side, row input cell for values across the top).
- **`pivot`**: a PivotTable over records. `{ type: 'pivot', records: orderRecords(), fields: ['Month', 'Region', 'Product', 'Line', 'Channel', 'Subscription'], values: ['Order value', 'Quantity', 'Orders', 'Gross margin'], defaults: { rows: 'Region', cols: 'Month', value: 'Order value', agg: 'sum' | 'count' | 'average' | 'max' | 'min', show: 'value' | 'pct-total' | 'pct-row' | 'pct-col', filter: ['Channel', 'web'] }, order: { Month: ['Mar', 'Apr', 'May', 'Jun'] }, formats: { 'Order value': '$#,##0.00' }, note }`.
- **`regression`**: the Summary Output of Excel's Analysis ToolPak Regression tool (regression statistics, ANOVA, coefficients with standard errors, t, p and 95% limits), with a choice of X variables and, for one X, a scatter chart with the fitted line and its equation. `{ type: 'regression', y: { name, values }, xs: [{ name, values }], picked: [0], format: { x, y: 'money' }, note }`.
- The shared **`chart`** and B02's **`distribution`** widgets serve for charts and histograms.

### B04 statistics widgets (engine: `assets/js/core/inference.js`, tested against SciPy; case: `b04/case.js`)

`core/inference.js` has the distributions (normal, t, chi-square, F, binomial, Poisson, exponential: density, both tails, inverse), intervals (`ciMean`, `ciMeanZ`, `ciProp` Wald or Wilson, `sampleSizeMean`, `sampleSizeProp`), tests (`tTest1`, `zTest1`, `tTest2` Welch or pooled, `tTestPaired`, `fTestVar`, `propTest1`, `propTest2`, `chisqGof`, `chisqIndependence`, `anova1`) and power (`powerMean`, `sampleSizeForPower`, the normal approximation; with `alternative: 'less'` the true difference `delta` is negative), plus `anovaWelch` (Welch's ANOVA) and `kruskal` (Kruskal–Wallis). Every function takes `alternative: 'two-sided' | 'less' | 'greater'` where it applies. Use them in `checks`. The spreadsheet engine has Excel's matching functions (NORM.DIST, NORM.S.DIST, NORM.INV, NORM.S.INV, STANDARDIZE, BINOM.DIST, BINOM.DIST.RANGE, BINOM.INV, POISSON.DIST, EXPON.DIST, T.DIST, T.DIST.RT, T.DIST.2T, T.INV, T.INV.2T, T.TEST, Z.TEST, CONFIDENCE.NORM, CONFIDENCE.T, CHISQ.DIST, CHISQ.DIST.RT, CHISQ.INV, CHISQ.INV.RT, CHISQ.TEST, F.DIST, F.DIST.RT, F.INV, F.INV.RT, F.TEST, COMBIN, PERMUT, FACT, DEVSQ, SUMSQ, AVEDEV, GEOMEAN, HARMEAN, TRIMMEAN, MODE.MULT, PERCENTRANK.INC, PERCENTRANK.EXC), so `formula` items and `sheet` widgets work as in B03. As in Excel, these functions (and LARGE and SMALL's k) evaluate once per element when given an array or a range where they expect one value, and the results spill: `=SUM(POISSON.DIST({0,1,2},B1,FALSE))` works.

- **`curve`**: a distribution drawn as a curve (normal, t, chi-square, F) or as bars (binomial, Poisson), with the area for a question shaded, the probability, and the Excel formula that gives it. `{ type: 'curve', title, dist: 'normal' | 't' | 'chisq' | 'f' | 'binomial' | 'poisson', params: { mean, sd } | { df } | { df1, df2 } | { n, p } | { lambda }, vary: ['mean', 'sd'], limits: { sd: [min, max, step] }, asks: ['below', 'above', 'between', 'outside', 'exact', 'inverse'], a, b, prob, xLabel, places, overlay: 'normal' (t only), critical: { alpha, tails: 'two' | 'upper' | 'lower' }, stat: { value, label }, note }`. The first entry of `asks` is shown first. For discrete distributions “below” is P(X ≤ a) and “above” P(X ≥ a); for continuous ones P(X < a) and P(X > a). `outside` on a symmetric distribution takes a distance from the centre (both tails, the two-tailed p-value of a z or t statistic); `inverse` finds the value with probability `prob` below it. `critical` shades a test's rejection region; `stat` marks a test statistic on it.
- **`power`**: the sampling distribution of a mean (or of a difference in two means with `twoSample`) under the null and under a stated true difference, with α, β and the power shaded, and the n that gives 80% power. A z test with σ treated as known. `{ type: 'power', title, sigma, delta (negative for 'less'), n, alpha: 0.05, alternative: 'two-sided' | 'greater' | 'less', twoSample, vary: ['n', 'delta', 'sigma', 'alpha', 'alternative'], null: 1004 (the null value, so the axis reads in real units), units, xLabel, note }`.
- **`sampling`**: draws random samples (seeded, so the page is the same each visit) from a population you give and builds the sampling distribution of the mean or of a proportion, against the population and the normal curve the central limit theorem predicts; `mode: 'intervals'` draws each sample's confidence interval instead and counts how many contain the population value. `{ type: 'sampling', title, population: [numbers] (0s and 1s for a proportion), label, units, stat: 'mean' | 'proportion', sizes: [5, 10, 30, 60], n, mode: 'means' | 'intervals', conf: 0.95, replace: true (false: without replacement, and the standard error uses the finite population correction), seed, places, note }`. B03's 231 order values (`ORDER_VALUES`) are a strongly right-skewed population; `SUBSCRIPTION_FLAGS` is a 0/1 population.
- **`toolpak`**: the output tables of Excel's Analysis ToolPak tests for data you give: `{ type: 'toolpak', title, tool: 'ttest-paired' | 'ttest-equal' | 'ttest-unequal' | 'anova', tools: [...] (offer a choice), groups: [{ name, values }], alpha: 0.05, hypothesized: 0, note }`. Row labels are Excel's (“P(T<=t) one-tail”, “Pooled Variance”, “Between Groups” …). The unequal-variances tool shows its df rounded to a whole number and works its p-values from that, as the ToolPak does; T.TEST type 3 keeps the unrounded df.

### M04 survey widget and engine (engine: `assets/js/core/survey.js`, tested in `tests/survey.test.mjs`; case: `m04/case.js`)

`core/survey.js` has `proportionalAllocation(Ns, n)` and `neymanAllocation(Ns, Ss, n)` (largest-remainder rounding, so the parts add to n), `stratifiedProportion([{ N, n, x }], conf)` and `stratifiedMean([{ N, n, mean, sd }], conf)` (Σ W_h estimate; SE = (1/N)√(Σ N_h²(1 − n_h/N_h) s_h²/n_h), checked against Stat Trek's worked example and Monte Carlo draws), `designEffect(est)`, `postStratWeights(popCounts, sampleCounts)` (N_h ÷ n_h), `weightedMean(values, weights)`, `kish(weights)` (effective sample size (Σw)² ÷ Σw²), `nps(scores | { promoters, passives, detractors }, conf)` (score, SE = 100√((p_P + p_D − (p_P − p_D)²)/n), the Wald interval, and `adjusted`: Rocks's (2016) adjusted Wald interval, which adds 3/4 to promoters and detractors and 3/2 to passives), `responseRates({ I, P, R, NC, O, U, e })` (AAPOR RR1–RR4), `marginOfError(p, n, conf, N)`, `crosstab(rows, cols, rowLevels, colLevels)` (counts, totals, row and column percentages) and `topBox(answers, k)` (1 = best on a 1–5 scale).

- **`sampler`**: draws repeated samples from a known list of people by simple random, proportional stratified, cluster or opt-in (self-selected) designs, optionally with non-response (only some of those invited complete, by each person's response propensity) and weighting to the list's strata, and shows the estimates' histogram against the truth, their average (bias) and spread, and a table comparing every design tried. `{ type: 'sampler', title, strata: [codes], strataNames: [...], value: [0/1 per person], valueLabel: 'promoters', propensity: [0–1 per person], cluster: [codes], methods: ['srs', 'stratified', 'cluster', 'optin'], method, sizes: [100, 300, 600], n: 300, nonresponse: false, weight: false, seed, note }`. With M04's list: `strata: PEOPLE.stratum, strataNames: STRATA, value: PEOPLE.group.map((g) => (g === 2 ? 1 : 0)), propensity: PEOPLE.propensity, cluster: PEOPLE.batch`.

### M05 segmentation and positioning widgets (engines: `core/classify.js`, `core/ml.js`, `core/market.js`, `core/percmap.js`; case: `m05/case.js`)

Segmentation uses engines tested earlier: `classify.js` `standardise(cols)` (z-scores with the sample SD), `kmeans(rows, k, { restarts, seed })` (k-means++ starts, the best of several restarts, segments lettered by size) and `silhouette(rows, labels)`; `ml.js` `ward(rows)` and `cutTree(link, k)` (Ward's hierarchical clustering), `adjustedRand(a, b)` and `pca(cols)`; `market.js` `indexVsAverage(cols, labels, k)` (segment mean ÷ overall mean × 100), `segmentSizes(labels, k, spend)`, `needsFit(centres, strengths)`, `targetScores(...)` and `attractiveness(...)`; `inference.js` `chisqIndependence(table)` (with Cramér's V) and `anova1(groups)`. New in `core/percmap.js` (tested against NumPy in `tests/percmap.test.mjs`): `brandMeans(records, B, A)`, `perceptualMap(means)` (principal components of the attributes across brands: `mu`, `sd`, `values`, `ratio`, `cumulative`, `loadings` = each attribute's correlation with each dimension, `scores` = the brands' coordinates, and `project(profile)`, which places any profile, such as an ideal point or a planned position, on the same axes), `idealDistances(map, ideals)`, `distance(a, b)`, `nearestCentroid(centres, rows)` (the typing tool), `agreement(a, b)`, `elbow(rows, ks)` and `weightedScore(factorScores, weights)`.

- **`cluster`**: k-means on survey respondents' ratings. `{ type: 'cluster', title, rows: [[...] per respondent], vars: ['Taste', …], k: 5, ks: [2, …, 8], choose: true (pick which variables to use), raw: true (offer clustering without standardising), spend: [per respondent], noun: ['variable', 'variables'] (what the columns are called when they aren't all needs; default need/needs), note }`. Shows the elbow (within-cluster sum of squares) and the mean silhouette for every k, the chosen k's segments as indexes against the average respondent (with sizes and spend), and the respondents on the first two principal components with one segment picked out.
- **`percmap`**: a perceptual map from brands' mean ratings. `{ type: 'percmap', title, brands, means: [[...] per brand], attributes, ideals: [{ name, profile }], highlight: 'Lantern', move: true (sliders that plan a new position for the highlighted brand; the axes stay fixed), vectors: true, noun: ['option', 'options'] (what the points are called when they aren't brands; default brand/brands), note }`. Shows brands, attribute arrows (loadings), ideal points, and a table of distances from every ideal point to every brand. The checker warns when the two dimensions carry under 60% of the variance.

### B05 correlation widgets and engine (engine: `assets/js/core/correlation.js`, tested against SciPy and statsmodels in `tests/correlation.test.mjs`; case: `b05/case.js`)

`core/correlation.js` has `covariance` (sample or population), `pearson` (r, r², t test, one- or two-sided p, Fisher-z interval), `spearman`, `kendall` (tau-b with ties, asymptotic p), `fisherCI`, `fisherTest` (H0: ρ = ρ0), `compareIndependent`, `partial` (holding one or more variables fixed, by residuals) and `partialFromR`, `adjust` (Bonferroni, Holm, Benjamini–Hochberg), `matrix`, `power`, `sampleSize`, `criticalR`, `influence` (leave-one-out) and `rFromZ`. All use pairwise deletion. Use them in `checks`. The sheet engine adds FISHER, FISHERINV, RANK.AVG, TANH and ATANH for formula items (alongside CORREL, PEARSON, RSQ, COVARIANCE.S and COVARIANCE.P).

- **`scatter`**: `{ type: 'scatter', title, x: { name, values, unit? }, y: { name, values, unit? }, group?: { name, values }, labels?: [...], show: ['pearson', 'spearman', 'kendall', 'ci', 'r2', 'p'], toggles: ['ranks', 'logX', 'logY', 'group', 'line'], defaults, exclude: 3, jitter: { x, y }, note }`. `jitter` draws points nudged (seeded) so whole numbers don't hide each other; statistics use the true values. A scatterplot with its correlations; ranks instead of values; logs; each group's own r; the least-squares line; and buttons that leave out the points that move r most, one at a time.
- **`corrmatrix`**: `{ type: 'corrmatrix', title, columns: { name: values, … }, method: 'pearson' | 'spearman', adjust: 'none' | 'bonferroni' | 'holm' | 'fdr_bh', alpha, choose, note }`. A heatmap with a method and adjustment choice, the count of significant pairs, and the scatterplot of any chosen cell.

### B06 regression widgets and engine (engine: `assets/js/core/regression.js`, tested against statsmodels in `tests/regression.test.mjs`; case: `b06/case.js`)

`core/regression.js` has `fit(y, { name: column, … })` (least squares via `stats.js` `ols`: coefficients with SE, t, p and limits, R², adjusted R², F, the residual standard error `sigma`, `fitted`, `resid`, `sse`, `sst`, `logLik`, `aic`, `bic`, `robust()` for HC3 standard errors and `predict(xs)` for the fitted value with its confidence interval for the mean and prediction interval for one new case), `influence(Xcols, y)` (leverage, internally and externally studentized residuals, Cook's distance, DFFITS), `nestedF(full, reduced)`, `durbinWatson`, `lag1`, `normalScores` (Blom), `standardized`, `dummies(values, { reference, name })`, `interaction(a, b)`, `breuschPagan` (Koenker), `vif`, `logistic(y, { name: column })` (coefficients, Wald z and p, odds ratios with limits, `lr`/`lrP` against the null model, `mcfadden`, `aic`, `bic`, `predict(values)`, `predictCI(values)`) and `lrTest(full, reduced)`. `core/classify.js` `confusion(y, prob, threshold)` and `roc` give classification tables. Use them in `checks`. For formula items the sheet engine has SLOPE, INTERCEPT, RSQ, STEYX, FORECAST.LINEAR, TREND, LINEST (with `const` and `stats`), CORREL, T.DIST.2T and T.INV.2T, LN and EXP.

`b06/case.js` re-exports B05's café log with `column(name, { cafe, raw })` (B05's columns plus `weekend`, `millbrook`, `festival01`, `month`, `log_footfall`, `log_sales`), adds `member(name, { cafe })` for the 225 loyalty-app members who joined in October 2027 (`near`, `notifications`, `first_ticket`, `returned`, `millbrook`, `weekend`), and holds the project's catering quotes (`quote(name)`, `QUOTES`), which lessons must not use.

- **`regression`** (B03's ToolPak output) also takes `options: ['robust', 'predict']`: a switch to HC3 standard errors, and boxes for X values that show the predicted Y with a 95% confidence interval for the mean and a 95% prediction interval for one new case (`predictAt` sets the starting values).
- **`fitline`**: `{ type: 'fitline', title, x: { name, values, unit? }, y: { name, values, unit? }, labels?, start: { intercept, slope }, ranges: { intercept: [lo, hi, step], slope: [lo, hi, step] }, show: ['residuals', 'squares', 'sse', 'mean'], note }`. Sliders for a line's intercept and slope with the residuals drawn, the sum of squared residuals against the least-squares minimum, a button that shows the least-squares line, and (with `mean`) the flat line at ȳ and its SST.
- **`diagnostics`**: `{ type: 'diagnostics', title, y: { name, values }, xs: { name: column, … }, picked?, choose?, toggles?: ['logY'], plots: ['fitted', 'qq', 'scale', 'leverage', 'order'], labels?, note }`. Residual plots for a least-squares model (residuals against fitted, a normal Q–Q plot of studentized residuals, scale–location, residuals against leverage with Cook's distance curves at 0.5 and 1, residuals in row order), with R², the residual standard error, the Breusch–Pagan test, the Durbin–Watson statistic and the largest Cook's distance; predictors as checkboxes with `choose`, and a log of y with `logY`.
- **`logistic`**: `{ type: 'logistic', title, y: { name, values (0/1), yes, no }, xs: { name: column, … }, axis, binary?, threshold?, show: ['coefs', 'odds', 'lr', 'table'], note }`. The fitted probability curve against one predictor (the others held at values the student sets: 0/1 switches for binary columns, number boxes for the rest), the outcomes drawn at 0 and 1, the coefficient table with odds ratios and limits, the likelihood-ratio test and McFadden's pseudo-R², and a threshold slider with the classification table, accuracy, sensitivity and specificity against always guessing the commoner outcome.

### M06 customer-analytics widgets and engine (engine: `assets/js/core/customer.js`, tested against pandas, statsmodels and SciPy, and against Fader & Hardie's published sBG estimates, in `tests/customer.test.mjs`; case: `m06/case.js`)

`core/customer.js` has `dayNum`/`isoDay`/`monthOf` (exact day arithmetic), `summarise(tx, { asOf })` (one row per customer: first, last, frequency, monetary, aov, recency = asOf − last, tenure, repeat), `baseMetrics` (repeat rate, purchases per customer, average order value = spend ÷ purchases), `score(values, { k, method: 'quantile' | 'ntile' | 'rank' | 'cuts', higherIsBetter })` and `cutPoints` (quantile cut points: ties share a score and groups can be unequal; NTILE: equal groups, ties split), `rfm(customers, { k, method })` (R, F, M, FM = round((F + M) ÷ 2), cell, total, and with k = 5 a segment from `segmentOf(R, FM)`: one practitioner naming, not a standard), `groupBy`, `cohortTable(joins, tx)` (active, retention, revenue by joining month and months since joining, and the pooled curve), `periodRetention({ start, end, acquired })`, `compoundChurn`, `expectedLifetime`, `lapseTimes(lapse, L)` (noncontractual lifetimes: lapsed at a visit followed by more than L days without one; censored at the last visit otherwise), `kaplanMeier(times, events)` (Greenwood SEs, log–log 95% limits, median, `at(t)`), `logRank`, the sBG model (`sbgP`, `sbgS`, `sbgRetention`, `sbgFit(cohorts)` by maximum likelihood with SEs, `sbgDERL(α, β, d, n)` and `sbgDEL`), `clvConstant({ m, r, d, timing: 'start' | 'end', horizon })` (margin at the start of each period, the first now: m(1 + d)/(1 + d − r); or at the end, first after one retention: m·r/(1 + d − r)), `payback` and `simplePayback`, and `liftTable(y, scores, k)`. Use them in `checks`.

`m06/case.js` has the lessons' data, the cafés' loyalty-app members (noncontractual): `MEMBER_LIST`, `VISIT_LIST`, `visits({ asOf, cafe, joinedBy })`, `members({ asOf, cafe, joinedBy })` (customer summaries with near, notifications and café), `joinMap({ cafe })`, `lapseData({ asOf, cafe })`, `churnTable()` (members who joined by 31 August, described on 31 October, with `back`/`lapsed` in November–December), `AS_OF` (31 December 2027), `CALIBRATION_END`, `HOLDOUT`. The project's subscriptions (`SUBS`, `subCohorts`, `SAVE_REQUESTS`, `marginOf`, `activeOn`) are for the project only.

- **`rfm`**: `{ type: 'rfm', title, customers: [{ recency, frequency, monetary }], k: 5, method: 'quantile' | 'ntile', choose: true (offer method and k), show: ['cuts', 'grid', 'segments'], unit: 'visits', note }`. Cut points, customers per score, the R × FM grid shaded by customers or spend, and the named segments (k = 5).
- **`cohort`**: `{ type: 'cohort', title, tables: { label: cohortTable(...), … }, view: 'retention' | 'active' | 'revenue', curves: ['2027-03', '2027-07'] (two at most), note }`. The cohort triangle and the chosen cohorts' retention curves against the pooled curve.
- **`survival`**: `{ type: 'survival', title, groups: [{ name, times, events }] (three at most) | lapse: { ...lapseData(), group?: { id: name }, days: [30, 60, 90], value: 60 }, unit, show: ['ci', 'median', 'logrank', 'table'], at: [30, 90], note }`. Kaplan–Meier curves with bands, medians, survival at chosen times, the log-rank test, and (with `lapse`) a choice of how many days without a visit count as lapsed.
- **`sbg`**: `{ type: 'sbg', title, cohorts: [{ alive: [n0, n1, …] }], fit: 7, fitRange: [3, 10], horizon, unit: 'year', note }`. Actual survival against constant retention and the sBG model, both fitted to the first `fit` periods (a slider), and the retention rate period by period.
- **`clv`**: `{ type: 'clv', title, m, r, d, cac, ranges: { m: [lo, hi, step], … }, timing: 'start' | 'end', horizon, unit, sbg?: { alpha, beta }, note }`. Cumulative discounted margin per customer against the acquisition cost, lifetime value, payback with and without retention, value ÷ cost, and the sBG value alongside.
- **`lift`**: `{ type: 'lift', title, y: { name, values (0/1), yes: 'lapsed' }, scores: { name: [...] } (two at most), k: 10, cost?: { contact, value }, note }`. Gains curves against random, the lift table, AUC, and the most profitable depth of contact under the stated (optimistic) assumption.

### F05 corporate-finance widgets and engine (engine: `assets/js/core/corpfin.js` with `core/invest.js`, tested against numpy-financial, pandas and hand-worked cases in `tests/corpfin.test.mjs` and `tests/stats.test.mjs`; case: `f05/case.js`)

`core/invest.js` has `npv(rate, flows)` (flows[0] is today, undiscounted), `irrAll` (every rate where NPV = 0) and `irr` (NaN unless exactly one), `mirr(flows, financeRate, reinvestRate)` (Excel's MIRR), `payback(flows, rate?)` (interpolated within the year; discounted with a rate), `profitabilityIndex`, `appraise`, `crossover(a, b)` (Fisher's rate) and `ration(projects, budget)` (the best whole set, the PI shortcut and the divisible answer). `core/corpfin.js` has `MACRS` (IRS Pub 946 Table A-1, half-year convention) and `depreciation(cost, { method: 'sl' | 3 | 5 | 7, life, salvage })`, `projectCashFlows({ capex, years, revenue, variable | variableShare, fixed, dep, tax, nwc | nwcShare, salvage, sunk, opportunity, upfront, side, extraCapex })` (rows year 0…n: EBIT, tax, OCF = EBIT − tax + depreciation, ΔNWC, after-tax salvage = salvage − T(salvage − book), FCF; a negative EBIT earns a tax credit, as for a profitable firm), `taxShield`, `eaa(pv, rate, n)`, `eac`, `sensitivity(model, base, ranges)` (tornado order), `breakEven`, `breakEvenVolumes` (accounting, cash and financial), `capm`, `unleverBeta`/`releverBeta` (Hamada, debt beta 0), `wacc({ E, D, P, rE, rD, rP, tax })`, `ytm({ price, face, coupon, years, freq })`, `dividendGrowthCost`, `mm({ Vu, D, rU, rD, tax })` (V_L = V_U + TD, perpetual debt), `payout` (dividend against buyback at a fair price), `afn` (percent of sales), `internalGrowth`, `sustainableGrowth` and `cashBudget` (borrowing to a minimum balance on a line of credit, interest on last month's balance). `core/sheet.js` has IRR, MIRR, NPV, XNPV, XIRR, RATE, NPER, PMT, IPMT, PPMT, SLN and DDB for formula items (Excel's NPV discounts its first value: say so wherever it is used).

`f05/case.js` has Lantern in February 2028 (all figures fictional): `COLD_BREW`, `ROASTER`, `ROASTERS`, `PROPOSALS` and `BUDGET_2028` for the lessons, `MARKET` and `PEERS` (fictional listed firms) for the cost of capital, `DEBT`; `coldBrewFlows(over)` and `roasterFlows()`; `KITCHEN`, `HOLLIS`, `SHARES` and `kitchenFlows` are the project's. `DERIVED` and `IDENTITIES` tie the case to F03's 2027 accounts, F04's loans and M02's Cold Brew figures.

- **`capbudget`**: `{ type: 'capbudget', title, inputs: [formula-widget inputs, each with an optional `short` label for the tornado], model: (v) => projectCashFlows inputs, rate: 'rate' (an input in %) | 0.11, show: ['metrics', 'table', 'profile', 'tornado'], tornado?: { inputId: [low, high] }, profileMax?, note }`. The free-cash-flow table, NPV, IRR (every one, when the flows change sign more than once), MIRR, payback, discounted payback and PI, the NPV profile and a one-at-a-time tornado (bars are the change in NPV from the current setting). The checker runs `model` at every input's min, default and max, and rejects defaults off the step grid.
- **`capstructure`**: `{ type: 'capstructure', title, peers: [{ name, beta, de, tax }], rf, mrp, premium?, tax, rD | rates: [[upToDV, rD], …], dv, dvMax, taxToggle?, Vu?, note }`. Peers' betas unlevered and averaged, relevered at the chosen D/V; the cost of equity, the cost of debt, the WACC and (with `Vu`) V_L = V_U + T·D, and all three rates across debt shares. With `taxToggle` and `rD` equal to `rf` it shows Modigliani–Miller's two cases.

### F06 investment widgets and engine (engine: `assets/js/core/investments.js`, tested against NumPy, statsmodels and numpy-financial in `tests/investments.test.mjs`, with `core/portfolio.js` for the frontier, `core/fin.js` for bond prices and `core/valuation.js` for dividend discount models; case: `f06/case.js`, data: `f06/data.js` from `tools/study/f06-data.py`)

`core/investments.js` has `hpr`, `arithmetic`, `geometric`, `wealth`, `annualise` (mean ×12, SD ×√12, geometric compounded), `realReturn`, `yearly` (calendar-year compound returns from monthly ones), `maxDrawdown`, `scenarios` (expected return and SD from probabilities), `scenarioCov`, `sampleCov`, `twoAsset`, `twoAssetMinVarWeight`, `equalWeightSd`, `cal`, `optimalRiskyShare` (U = E(r) − ½Aσ²), `sharpe`, `treynor`, `jensenAlpha`, `capm`, `regressBeta` (excess returns on the market's, with SEs and R²), `betaCov`, `trackingError`, `duration` (Macaulay, modified, convexity), `priceChangeApprox`, `feeDrag`, `dcf` (explicit years plus a Gordon or exit-multiple terminal value), `evToEquity`, `enterpriseValue`, `multiples`, `impliedValue`, `earningsGrowth` and `pvgo`; it re-exports `frontier`, `maxSharpe`, `minVariance`, `portRet`, `portVar`, `bondAtYield`, `bondYield`, `gordon` and `multiStageDdm`.

`f06/case.js`: `MONTHS` and `SERIES` (SIMULATED monthly total returns, January 2013 – December 2027: bills, the Harbourline total market, international and bond index funds, the Northgate active fund, and F05's three listed peers; say every time they are simulated), `ASSETS` (names, expense ratios), `ANA` (her retirement account from July 2028 and her deposit savings from F04), `RISK_PROFILE`, `COMPANIES` (2027 statements, prices, multiples, free cash flow), `MORROW_FORECAST`, `BONDS`, `MARKET` (F05's assumptions) and `DERIVED`. `BRIGHTCUP_FORECAST`, `ANA_PORTFOLIO`, `BRIGHTCUP_BOND` and `BRIGHTCUP_IDEA` are the project's.

- **`portfolio`**: `{ type: 'portfolio', mode: 'two', a: { name, er, sd }, b: { … }, corr, w, corrSlider }` draws every mix of two assets (sliders for the weight and the correlation) with the least risky mix and the saving from diversification; `{ mode: 'many', series: { name: monthly returns } | assets + cov, rf, y, maxY, show: ['frontier', 'cal', 'assets', 'weights'] }` draws the long-only efficient frontier, the minimum-variance and maximum-Sharpe portfolios and the capital allocation line, with a slider for the share held in the risky portfolio. The checker rejects defaults off the sliders' steps.
- Beta by regression: the shared `regression` widget on excess returns; growth of $1 and yearly returns: the `chart` widget; bond prices against yields, DCF and multiples: `formula` widgets.

### F08 derivatives engine (engine: `assets/js/core/derivatives.js`, tested against an independent NumPy/SciPy implementation in `tests/derivatives.test.mjs`, fixtures from `tests/make_fixtures_derivatives.py`; Black–Scholes and implied volatility stay in `core/fin.js`, Value at Risk in `core/risk.js`; case: `f08/case.js`)

`core/derivatives.js` has `forwardPayoff`, `optionPayoff`, `optionProfit` (payoff less the premium, grown to expiry if `r` and `T` are given), `forwardPrice({ S, r, T, income, storage, continuous })` (cost of carry; `income` and `storage` are present values), `fxForward` (covered interest-rate parity, domestic per foreign), `forwardValue` ((F − K) discounted), `marginAccount({ prices, contracts, size, initial, maintenance, long })` (rows of gain, balance before the call, call and balance; a call restores the initial margin), `discountFactors(zeros)`, `swapRate(df)` ((1 − DF<sub>n</sub>) ÷ ΣDF), `swapValue({ notional, fixed, df, payFixed })` (on a reset date: par less the fixed bond), `hedgeRatio({ rho, sdSpot, sdFutures })` (ρσ<sub>S</sub>/σ<sub>F</sub> and ρ²), `contractsNeeded`, `parityGap` and the binomial trees `binomial({ S, K, T, r, sigma, steps, type, american, q })` (Cox–Ross–Rubinstein, continuous r) and `oneStep` (replication with annual r). Rates are annual and compounded annually unless `continuous: true`.

`f08/case.js` has Lantern in September 2028 (all figures fictional): `COFFEE` (Kilnworth's $36.00 list price and $37.50 fixed-price offer, Ana's $37.00 forecast, a fictional exchange contract on standard-grade green coffee and a week of settlement prices), `EURO` (€38,000 of espresso machines due 31 March 2029, spot and the two interest rates), `SWAP` (Brightcup's $200 million floating-rate loan and the zero curves now and a year later), `ebitda2029(price, hedged)` and `DEBT_SERVICE_2029` from F07's model, `OPT` (fictional European Brightcup options expiring 31 March 2029: S $42.00, σ 30%, T 0.5, and the continuous rate ln 1.045 so that e<sup>−rT</sup> = 1.045<sup>−T</sup>; Hollis Avery's 1,000 shares), `bs(K, type, over)` (core/fin.js Black–Scholes with the case's inputs), `QUOTES` (those values rounded to the cent), `CAP` and `capPerKg` (Kilnworth's $40 price cap, a call), and for module 3 `BRIGHTCUP_COFFEE` (a $6.0 million quarterly exposure for the cross hedge), `BASIS`, `BOOK`, `BOOK_VALUE`, `BOOK_BETAS`, `BOOK_BETA` and `INDEX_FUTURES` (Hollis's $500,000 of investments and a fictional index contract), `BOOK_RETURNS` (F06's SIMULATED monthly returns applied to the book; say so wherever they are used), `VAR` (core/risk.js measures, a 60-month rolling backtest and Kupiec's test) and `MARGIN_RULES` (Regulation T's 50% and FINRA's 25%/30% minimums), `DERIVED` and `IDENTITIES`. F08's lessons use `formula` widgets (with charts) for payoffs, margin accounts, interest-rate parity, cost of carry and swaps.

### F09 fixed-income engine (engine: `assets/js/core/fixedincome.js`, tested against an independent NumPy/SciPy implementation in `tests/fixedincome.test.mjs`, fixtures from `tests/make_fixtures_fixedincome.py`; bond prices at a yield stay in `core/fin.js` (`bondFlows`, `bondAtYield`, `bondYield`), bullet-bond duration in `core/investments.js` (`duration`, `priceChangeApprox`), discount factors in `core/derivatives.js`; case: `f09/case.js`, checked in `tests/f09.test.mjs`)

Conventions: rates are decimals a year; yields are quoted at the coupon frequency (bond-equivalent: 2 × the half-year rate); prices are per 100 of face; spot rates compound annually, are given for whole years 1…n, are interpolated linearly in between and held flat beyond the ends; day counts are actual/actual (ICMA) or 30/360 (bond basis); between coupon dates prices use the street convention (the first coupon is w = 1 − the accrued fraction of a period away); PSA 100 is 0.2% CPR a month of loan age, up to 6% at month 30 and flat after (age = pool month + seasoning).

`core/fixedincome.js` has dates and prices between coupons: `actualDays`, `days360`, `addMonths` (keeps month ends), `accrued`, `couponsRemaining`, `priceBetween` (dirty, clean, accrued, w, n), `dirtyPrice`, `cleanPrice`, `yieldFromClean`; yields: `currentYield`, `flowsTo` (a bond's flows `[{ t, cf }]` with any redemption price), `priceAtYield`, `yieldOfFlows`, `yieldToCall`, `yieldToWorst(spec, calls)` (YTM, each call's yield, the worst and which), `priceToWorst` (the lowest price over maturity and the calls: the approximation the course uses for a callable bond's effective duration and negative convexity; it is not an option model), `effectiveAnnual`, `bondEquivalent`, `horizonReturn` (coupons, interest on interest, sale value at an exit yield, realised return); the curve: `bootstrap` (from par yields or from priced annual coupon bonds; refuses gaps), `spotAt`, `dfAt`, `priceFromSpots(flows, spots, spread)`, `forwardRate(spots, t1, t2)`, `forwardCurve` (one-year forwards), `spotsFromForwards`, `parYields`, `shiftCurve` (a number or a function of t); interest-rate risk: `flowMeasures` (price, Macaulay, modified, convexity, dollar duration, DV01 at a yield), `macaulay`, `modified`, `curveMeasures` (Fisher–Weil duration and convexity for a parallel shift of the spot curve), `effectiveDuration` and `effectiveConvexity` (from any pricing function of a shift), `dv01`, `priceChange` (duration plus convexity), `keyRateDurations` (triangular bumps at 1, 2, 3, 5, 7 and 10 years; they add up to the effective duration), `portfolioDuration`, `immunise` (two bonds matching the liabilities' PV and curve duration, with Redington's convexity check), `surplus` (assets less liabilities after a shift), `cashFlowMatch` (greedy, last liability first, the highest-yielding bond maturing on each date, fractional units, surplus cash carried at `carry`); floaters and linkers: `frnPrice` (on a reset date; the coming coupon is already set), `discountMargin`, `frnDurations` (rate and spread), `indexRatio`, `projectIndexRatios`, `linkerFlows` (with the deflation floor on principal), `linkerPrice` (real and nominal/invoice price), `breakevenInflation` (exact (1 + n)/(1 + r) − 1 and n − r); credit: `expectedLoss`, `unexpectedLoss`, `lossBook`, `marginalPD` (unconditional and conditional), `hazardFromCumulative`, `survival`, `creditSpreadApprox` (PD × LGD and the exact one-period spread), `riskyBondPrice` (expected cash flows with a hazard rate and recovery of face), `zSpread` (= `staticSpread`), `migration` (matrix powers) and `cumulativeDefaults`; securitisation: `psa`, `smm`, `cprFromSmm`, `passThrough` (monthly rows of scheduled and prepaid principal, investors' interest and servicing; WAL), `sequentialTranches` and `waterfall` (losses up from the equity tranche, with attachment and detachment points). It re-exports `bondFlows`, `bondAtYield`, `bondYield`, `bulletDuration`, `priceChangeApprox` and `discountFactors`.

`f09/case.js` has the market on 2 January 2029 (everything fictional, the government and its inflation index included): `CURVE` (typed par yields 4.00% … 4.83%; `SPOTS`, `DF` and `FORWARDS` are bootstrapped from them, never typed), `LATER` (the par curve a year on, a bear flattener), `SCENARIOS` (parallel ±1 point, a steepener and a flattener, as functions of t), `RATINGS`, `MIGRATION` (a fictional agency's one-year matrix), `DEFAULT_TABLE` (cumulative defaults derived from it, rounded to 0.01%), `SPREADS` by rating, `RECOVERY` by seniority, `BONDS`/`BOND` (four government bonds and a 7-year strip priced on the curve; Westmere Water (A), Skyharbor Airlines secured (BB) and Kestrel Retail (B) priced at par yield + spread), `MISPRICED` (a cheap government bond for the strip arbitrage), `BRIGHTCUP` (F06's debt and cash, 2028 EBITDA, the $630 million split), `BRIGHTCUP_OLD` (F05's 5% 2034 bond between coupon dates), `NOTES` (the new 6.25% senior notes' term sheet: call schedule, change-of-control put, covenants, use of proceeds), `NOTES_SCENARIO`, `FRN`, `CPI`, `LINKER` and `NOMINAL_MATCH`, `ANA_DEPOSIT` (F04's savings, 21 deposits made), `LANTERN_LOAN` (F07's $80,000 loan after nine payments), `COASTLINE_BOOK`, `POOL`, `SEQUENTIAL`, `CREDIT_TRANCHES`, `LOSS_SCENARIOS`, `DERIVED` (every figure a lesson quotes) and `IDENTITIES`. `TRUST`, `TRUST_BONDS` and `TRUST_DERIVED` are the project's (the Avery Trust's four $40,000 payments and the bonds offered to it); lessons must not use them. Lessons draw prices, curves and cash flows with `formula` widgets (with charts) on these functions.

### F10 deals engine (engine: `assets/js/core/deals.js`, tested against an independent NumPy/SciPy implementation in `tests/deals.test.mjs`, fixtures from `tests/make_fixtures_deals.py`; NPV and IRR stay in `core/invest.js`, the CAPM, beta and WACC in `core/corpfin.js`, the Gordon formula in `core/valuation.js`, Black–Scholes in `core/fin.js`, least squares in `core/stats.js`, bisection (`solve`) in `core/fixedincome.js`; case: `f10/case.js`, checked in `tests/f10.test.mjs`)

Conventions: rates are decimals a year, compounded annually; cash flows fall at the end of each year unless `mid: true` (each year's flow half a year earlier); `offset` moves the valuation date into the first year (the case values on 30 June 2029 with offset ½, its claims from the 31 December 2028 balance sheet, the latest published); a terminal value sits at the end of the last forecast year (half a year earlier with `mid`; `tvTime` places an exit-multiple price elsewhere); a rate path (an array) discounts each year at its own rate, part-years at the rate of the year they fall in. FCFF taxes EBIT (a negative EBIT earns a credit). The value per share with options is circular (the options' dilution depends on the price): `perShareValue` solves it in closed form, p = (equity + Σ n K) ÷ (shares + Σ n) over the options in the money at p, keeping the set consistent with the p it gives; the treasury-stock method at that p gives back the equity. LBO: interest on opening balances (no circularity); tax never negative and no loss carry-forward; scheduled amortisation first (a year that cannot pay it shows `shortfall` and cash goes below the minimum, as if a revolver had been drawn), then the cash sweep repays the sweep tranches senior first; balances never below zero; uses = EV + fees (transaction on EV, financing on debt) + other uses + minimum cash; IRR = MOIC^(1/N) − 1 (the sponsor's only flows are in and out); equity out never below zero; attribution: EBITDA growth × entry multiple + multiple change × exit EBITDA + fall in net debt − fees = the gain. Absolute priority: a secured claim is paid first up to its collateral, in the order listed; its deficiency joins the general unsecured claims at rank 1 (pari passu, pro rata) unless `deficiencyRank` says otherwise; lower ranks are paid only when higher ones are paid in full; equity takes the residual. Synergies grow at g from year 1 and run on as a Gordon perpetuity after the last phase-in or integration year; revenue synergies can be discounted at a higher rate. Accretion/dilution leaves the target's own debt in place and ignores the amortisation of acquired intangibles (stated simplifications). Altman's coefficients are the 1968 paper's (0.999 on sales ÷ assets), zones 1.81 and 2.99. `equityAsCall` takes a continuously compounded rate, as in F08.

`core/deals.js` has free cash flow and discounting: `fcff`, `fcfe`, `dcf` (rows, PV of the terminal value, its share), `apv` (unlevered value at ku plus the tax shields of a debt path, at rd or ku, with an optional growing tail); terminal values: `gordonTV`, `valueDriverTV` (NOPAT × (1 − g ÷ RONIC) ÷ (r − g)), `reinvestmentRate`, `exitMultipleTV`, `impliedGrowth` (from next year's flow or the last year's), `impliedMultiple`, `tvShare`; the bridge: `equityBridge` (debt, cash, leases, minorities, pensions, associates, preferred, other), `treasuryStock`, `dilutedShares`, `perShareValue`; young, cyclical and distressed: `normalisedEarnings` (average margin × revenue, or average earnings), `probabilityWeighted` (survival or scenarios), `equityAsCall` (Merton: equity, debt, yield, spread, risk-neutral default probability); multiples: `harmonise` (calendarise a non-December year), `ltm`, `adjustedEbitda` (one-offs, rent, stock pay only if asked), `regressMultiple` (a multiple on a driver: slope, intercept, R², residuals, `predict`), `impliedValue`, `sumOfParts` (segments, capitalised corporate costs, the conglomerate discount); mergers: `synergyNpv` (cost and revenue synergies, phase-in, integration costs), `premium`, `maxPrice`, `exchangeRatio`, `accretionDilution` (cash, shares or a mix; own cash first; EPS, accretion, ownership, the P/E paid), `breakevenSynergies`; buyouts: `lbo` (sources and uses, the debt schedule with a sweep, IRR, MOIC, attribution) and `maxEntryForIrr` (the highest entry multiple for a target IRR, by bisection); distress: `ALTMAN`, `altmanZ`, `absolutePriority` (secured parts, deficiency claims, ranks, recovery rates), `debtForEquity` (cash, new debt and new equity by class; ownership shares), `exchangeOffer` (the holdout problem). It re-exports `npv`, `irr`, `capm`, `unleverBeta`, `releverBeta`, `wacc` and `solve`.

`f10/case.js` has the market on 30 June 2029 (`MARKET`: F09's 4.83% ten-year par yield, F05's 5.5% premium, F09's spreads), `MORROW` (Morrow & Pike's FY2028, balance sheet at 31 December 2028 with leases, minorities, an associate and a pension deficit, options, the undisturbed price on 14 May and the 30 June price, H1 figures for the LTM), `MORROW_FORECAST` (F06's path moved on a year) and `forecastRows`, `RECAP` (a moderate recapitalisation for APV), `HARBOUR` and its `SEGMENTS` and `CORPORATE` costs (adding up exactly to the group), `ACTIVIST` (Pell Street Capital's break-up plan and its costs), `DEAL` (Harbour Street's $38.00 offer and synergy case), `LBO` (Ironbridge Capital's $32.00 proposal: plan, tranches, fees, exit), `PEERS` (ten fictional peers, two with non-December year ends, one IFRS 16 reporter, one-offs), `LANTERN` (F07's DCF and EBITDA), `BREWBOX` (a young app), `CARRICK` (a cyclical steelmaker), `KESTREL` (F09's issuer: Altman inputs, covenant breach, Chapter 11 on 4 June 2029), `KESTREL_CLAIMS` (the F09 notes with interest accrued to the filing date), `KESTREL_PLAN`, `EXCHANGE`, `KESTREL_MERTON`, `KESTREL_VALUES`, `DERIVED` (every figure a lesson quotes, computed with the engine) and `IDENTITIES`. `BRIGHTCUP_2029`, `BID` and `BID_DERIVED` (Calder Ridge Partners' approach and Brightcup's 2029 numbers) are the project's, below the PROJECT ONLY line; lessons must not use them or value Brightcup (the peer table's market data for Brightcup is fine). Lessons add figures below the LESSON SECTIONS marker, above the project.

### F11 alternatives engine (engine: `assets/js/core/alts.js`, tested against an independent NumPy/SciPy implementation in `tests/alts.test.mjs`, fixtures from `tests/make_fixtures_alts.py`; NPV and IRR stay in `core/invest.js`, the Sharpe ratio, drawdown, beta, geometric mean and annualising in `core/investments.js`, least squares, SD, skewness and kurtosis in `core/stats.js`, bisection (`solve`) in `core/fixedincome.js`, the VC method in `core/valuation.js`, `dcf` in `core/deals.js`, the long-only frontier in `core/portfolio.js`; case: `f11/case.js`, checked in `tests/f11.test.mjs`; data: `f11/data.js` from `tools/study/f11-data.py`)

Conventions: cash flows are the limited partner's: contributions (capital calls) negative, distributions positive, and the NAV on the reporting date (30 June 2029) counts as a final positive flow whenever a return is measured. Dated flows carry ISO dates; time between dates is actual/365, as Excel's XIRR (`xirr` is NaN unless exactly one rate exists, like `irr`). Public market equivalents grow each flow by the index (`MARKET_INDEX`, by month-end date) from its date to the reporting date: Kaplan–Schoar = (Σ grown distributions + NAV) ÷ Σ grown contributions; direct alpha = the IRR of the grown flows (annual; `continuous` gives ln(1 + a)); Long–Nickels = the IRR with the index position's value in place of the NAV, flagged `negativeNav` (and NaN) when the fund paid out more than an index investment could have, which happens to both case funds because they distributed near the market's 2024 low. The waterfall works on cumulative amounts at each distribution: return of capital, then the preferred return (contributions compounded at `pref` a year less LP distributions compounded the same way), then the catch-up (`catchUp` of each dollar to the GP until it has `carry` of the profit so far: 1 = full, 0 = none), then the split; `style: 'american'` runs it deal by deal and reports the clawback against `carry` × the whole fund's profit; LP + GP = distributions always. A fund's NAV net of carry is a hypothetical sale of the unrealised deals at their marks on the reporting date, run through the waterfall. Management fees are per quarter on commitments in the investment period, then at the step-down rate on the cost of unrealised deals, less offsets (never below zero). Hedge-fund fees: management fee each period on the value before the incentive fee; the incentive fee accrues on the gain above the greater of the high-water mark and the start value grown at the hurdle (a rate, or per-period bill returns), and is paid each `crystallise` periods; net returns are after the accrued fee. Takahashi–Alexander in whole years: C_t = RC_t × unfunded, D_t = max(Y, (t/L)^B) × NAV_{t−1}(1 + G) (all of it from year L), NAV_t = NAV_{t−1}(1 + G) + C_t − D_t; `start` continues an existing fund; `pacing` grows total assets at a fixed rate whatever the private funds do (a stated simplification). Cap tables: price = pre-money ÷ (shares before + the pool top-up, which sits in the pre-money); `poolTarget` solves the top-up. Exit waterfalls: preferred classes take their preference by seniority (equal seniority shares pro rata) or convert; each class's choice is solved as a best response to the others'; options count as exercised with the strike ignored (a stated simplification); the payouts sum to the exit value. Futures: excess return = spot1 ÷ fut0 − 1 = (1 + spot)(1 + roll) − 1 with roll yield = spot0 ÷ fut0 − 1; total = excess + collateral; `rolledFutures` compounds the periods and reports the interaction left over. Geltner: r_t = (r*_t − ρ r*_{t−1}) ÷ (1 − ρ), one value fewer than the input; `smooth` is its inverse. Property: annual flows at year ends, sale price = the next year's NOI ÷ exit cap, buying and selling costs as shares of the price, mortgage payments annual. Credit fund: management fee on assets (× (1 + leverage) per unit of equity) unless `basis: 'equity'`; the incentive fee with a full catch-up is nothing up to the hurdle, everything up to hurdle ÷ (1 − rate), then the rate on the whole return.

`core/alts.js` has dated returns and fund metrics: `yearFrac`, `quarterEnd`, `xnpv`, `xirrAll`, `xirr`, `fundMultiples` (paid-in, distributed, TVPI, DPI, RVPI, unrealised share), `ksPme`, `directAlpha`, `lnPme`, `twr` (time- against money-weighted from period NAVs and flows), `grossToNet`; fees and carry: `managementFees`, `waterfall` (tiers, rows per distribution, clawback), `hedgeFundFees` (net returns, NAV and high-water-mark paths, fees), `fundOfFundsNet`; the J-curve and pacing: `takahashiAlexander`, `pacing`, `pacingSolve` (a constant yearly commitment that hits the target in a year, or never exceeds it), `denominatorEffect`; buyouts: `valueBridge` (EBITDA growth × entry multiple + multiple change × exit EBITDA + fall in net debt, per deal and summed, and each part's share), `dealStats` (pooled multiple, loss ratio, dispersion); venture: `capTable`, `exitWaterfall`, `powerLaw` (top-k share, cumulative shares, share below cost), `survivalAdjusted`; private credit: `loanYield` (yield to expected life with a floor, OID and fees), `expectedLoss`, `creditFundReturn`; hedge funds: `factorRegression`, `mergerArb` (spread, return if it completes and annualised, return if it breaks, implied probability), `sortino`, `skew`, `kurtosis`, `calmar`; real estate: `noi`, `capRateValue`, `mortgagePayment`, `propertyIrr` (unlevered and levered IRR, equity multiple, cash-on-cash, DSCR, debt yield, the loan schedule), `dscr`, `debtYield`, `ltv`, `ffo`, `affo`, `navPremium`; commodities and infrastructure: `futuresReturnDecomposition`, `rolledFutures`, `rollYield`, `concessionValue`; smoothing and bias: `autocorr`, `geltnerUnsmooth`, `smooth`, `smoothedVolRatio` (sample and √((1 − ρ) ÷ (1 + ρ))), `survivorshipBias` (pooled or fund averages), `backfillBias`; allocation: `liquidityCoverage`. It re-exports `npv`, `irr`, `irrAll`, `sharpe`, `maxDrawdown`, `regressBeta`, `geometric`, `annualise`, `jensenAlpha`, `trackingError`, `feeDrag`, `wealth`, `solve`, `vcMethod`, `dcf`, `minVariance`, `maxSharpe`, `frontier`, `portRet`, `portVar`, `mean` and `sd`.

`f11/data.js` (SIMULATED, from `tools/study/f11-data.py`) has monthly returns January 2013 – June 2029 (`MONTHLY`: bills, market and bonds, whose first 180 months are F06's exactly; inflation that compounds to F09's CPI; a listed REIT index; a broad commodity index; three hedge funds gross of fees from 2023 with a planted crisis in October 2028), quarterly true and reported returns for the property fund (ρ = 0.6) and the buyout portfolio (ρ = 0.5) (`QUARTERLY`, `SMOOTHING`), a 200-fund hedge-fund database with dead funds and backfilled years (`HF_DB`), and the project's `PROJECT_CALDER_II`. Lessons show these as SIMULATED.

`f11/case.js` (September 2029; every figure at 30 June 2029) has `MARKET` (F10's), `SHORT_RATE` (F09's 3.85% benchmark), `MONTHS`, `SERIES`, `QUARTERS`, `QSERIES`, `SERIES_INFO` and `MARKET_INDEX`; `NORTHFIELD` (the endowment: $2.4 billion, the 4.5% spending rule, policy and actual weights and unfunded commitments by class), `ANA` (F06), `BENCHMARKS` (fictional vintage quartiles); `IRONBRIDGE` (Ironbridge Capital Partners IV: terms and seven deals; Northfield's LP flows, NAV and the waterfall are in `DERIVED.ironbridge`); `LARKSPUR` (Larkspur Ventures III: 22 companies); `BREWBOX` (F10's Brewbox plus its Seed, Seed II and Series A; Larkspur Ventures IV led the seed); `TERN` (Tern Direct Lending Fund II); `HEDGE_FUNDS`, `HF_NET` (net monthly returns after the engine's fees) and `KITTIWAKE_POSITION` (the Harbour Street–Morrow & Pike spread); `RIVERSIDE`, `ASHGROVE`, `CALLOWAY`, `REAL_ESTATE_HOLDINGS`; `COFFEE` (F08's contract: a year of quarterly rolls and the 30 June 2029 curve), `SEDGE_VALLEY`, `REAL_ASSETS_HOLDINGS`; `CREDIT_PACING` (the lessons' pacing example); `DERIVED` (every figure a lesson quotes, computed with the engine) and `IDENTITIES`. `CALDER`, `FUND_III`, `NORTHFIELD_PACING` and `PROJECT_DERIVED` (Calder Ridge's Funds I–III and Northfield's buyout pacing) are the project's, below the PROJECT ONLY line; lessons must not use them. Lessons add figures below the LESSON SECTIONS marker, above the project.

### F12 managerial engine (engine: `assets/js/core/managerial.js`, tested against an independent NumPy implementation in `tests/managerial.test.mjs`, fixtures from `tests/make_fixtures_managerial.py`; least squares and the mean stay in `core/stats.js` (`ols`, `mean`), the cash budget in `core/corpfin.js` (`cashBudget`), journals and trial balances in `core/accounting.js`; case: `f12/case.js`, checked in `tests/f12.test.mjs`; data: `f12/data.js` from `tools/study/f12-data.py`)

Conventions: money in dollars as plain numbers; quantities in the unit the caller names (kg, hours, transactions, units); costs positive. **Variances are signed so that positive = unfavourable (adverse)**: a cost variance is actual − standard (or flexible), a revenue or profit variance is budget − actual, and every variance function also returns `labels` with 'U', 'F' or '' (zero) — `fu(x)` gives the label. Under- or over-applied overhead follows the same sign: actual − applied, positive = under-applied. Periods (months or quarters) are arrays indexed from 0 and an `opening` balance belongs to period 0. Process costing: physical units in the department's output measure; the normal loss is absorbed by the good output (no equivalent units); an abnormal loss is costed like good units at `lossCompletion` (default 1, the end of the process) and written off; transferred-in cost is 100% complete; FIFO finishes the opening work in process first and it keeps its own cost. `constrainedMix` ranks by contribution per unit of one scarce resource (greedy; two constraints need linear programming — say so). Materials price variance at purchase when `purchased` is given, else at usage. Sales mix and quantity variances use the budgeted contribution per unit (the budgeted average for quantity). `transferProfits`: the company's profit does not depend on the transfer price. A fixed overhead volume variance is not a cost saving: say so wherever it is favourable.

`core/managerial.js` has cost behaviour: `highLow`, `costRegression` (slope, intercept, R², adjusted R², standard errors, t and p values, `predict`), `mixedCost`, `stepCost`; CVP: `contribution`, `breakEvenUnits`, `breakEvenRevenue`, `targetVolume` (after-tax target ÷ (1 − t)), `marginOfSafety`, `operatingLeverage`, `multiProductBreakEven`, `indifferencePoint`, `profitAt`; product costing: `predeterminedRate`, `jobCost`, `underOverApplied`, `disposeUnderOver` (to cost of goods sold or prorated over WIP, finished goods and COGS), `absorptionVsVariable` (both income statements and the reconciliation Δ inventory × fixed rate); process costing: `equivalentUnits` (weighted average or FIFO, normal and abnormal loss, with a cost reconciliation `check`), `processCostReport` (departments chained by transferred-in cost); ABC: `COST_HIERARCHY` / `costHierarchy` (unit, batch, product-sustaining, customer, facility — labels, not logic), `abc`, `traditionalAllocation`, `timeDrivenAbc` (cost per minute, assigned and unused capacity), `customerProfitability` (sorted, cumulative: the whale curve, its peak and the loss-making customers); relevant costs: `makeOrBuy`, `specialOrder` (with the minimum price), `dropLine`, `constrainedMix`, `sellOrProcess`; budgets: `salesBudget`, `productionBudget` (closing finished stock as an array or a ratio of next period's sales), `materialsPurchases` (usage per unit or a yield; closing raw stock likewise), `labourBudget`, `overheadBudget` (cash excludes non-cash fixed costs), `collections`, `disbursements`; variances: `flexibleBudget` (fixed, variable and step lines), `budgetVarianceReport` (flexible-budget and sales-volume variances by line and for income), `salesVariances` (price, mix, quantity), `marketVariances` (size, share), `materialVariances`, `mixYieldVariances`, `labourVariances`, `variableOverheadVariances`, `fixedOverheadVariances`, `standardCostCard`; performance: `segmentMargin`, `segmentedStatement` (common fixed costs never allocated), `roi` (margin × turnover), `residualIncome`, `eva` (EVA® is Stern Stewart's trademark if named), `transferPriceRange`, `transferProfits`, `projectAcceptance` (ROI against RI goal congruence); `scorecard` (attainment by measure and perspective, capped, weighted). It re-exports `cashBudget`, `ols` and `mean`.

`f12/data.js` (SIMULATED, from `tools/study/f12-data.py`) has `CAFE_MONTHS` (January 2028 – December 2029, each café: transactions, barista hours, utilities, operating cost excluding rent; mixed costs with a step in barista hours; a planted burst pipe at Millbrook in December 2029, its busiest month, so high-low moves far more than regression) and the project's `PROJECT_WORKSHOP_MONTHS`. Lessons show these as SIMULATED.

`f12/case.js` (October 2029 – February 2031: the roastery decision, the 2030 budget, the January 2031 review, the 2031 scorecard) has `CHART` (F03's chart plus 113 Raw Materials—Green Coffee, 114 Raw Materials—Packaging, 117 Work in Process—Roasting, 119 Work in Process—Packing, 121 Finished Goods—Roasted Coffee, 122 Work in Process—Catering Jobs, 407 Wholesale Coffee Revenue, the clearing accounts 511 Manufacturing Overhead and 512 Kitchen Overhead (expense-type: actual debited, applied credited, the balance closed to cost of goods sold or cost of services), variance accounts 513, 514, 516, 517, and 577 Sales Commissions Expense — journal blocks use only these); `TIMELINE`, `PEOPLE` (Ana Lim, Hollis Avery, Kwame Asante the head roaster, Farah Delgado the operations manager: name Kwame and Farah, or they/them), `ORGS`; `ROASTERY` (F05's Roaster A, $57,000 installed, $7,000 a year, batches, 7,200 kg practical capacity, the kitchen corner's $300 a month, the $40,000 Coastline equipment loan), `GREEN`, `PRODUCTS` (recipes), `FORMATS`, `STANDARDS` (FOH $63,000, $12.60 a kg at 5,000 kg), `costCard(product, format)`; `KILNWORTH_2030`, `PRICES_2030`, `WHOLESALE_TERMS`, `WHOLESALE_ACCOUNTS`, `COST_TO_SERVE`, `WHOLESALE`; `BUDGET_2030` and `ACTUAL_2030` (volumes by product × format × channel; actual green prices, yield, the scorched batch, House Blend's Q2 recipe, labour and overhead); `CAFES` (Farah's 2030 budget and actuals; barista labour a step cost) and `CAFE_MONTHS`; `KITCHEN_2030` (pastries make or buy, catering jobs); `SHOP_ABC` (drivers and the packing bench for time-driven ABC); `SPECIAL_ORDER`, `DECAF`, `DROP_LINE`, `Q4_PACKING`, `PACKING_UPGRADE`, `PERFORMANCE` (12% hurdle, average assets); `EQUIPMENT_LOAN`, `CASH_2030` (opening position: F07's 2029 forecast on F08's $80,000 loan, less the roaster's cash and the opening stocks); `SCORECARD_2031`; `DERIVED` (every figure a lesson quotes, computed with the engine: cards, budget, indifference, CVP, actual variances, cafés, kitchen, decisions, ABC, wholesale accounts, performance, cash and covenant, scorecard) and `IDENTITIES`. `BRIGHTWATER` and `PROJECT_DERIVED` (Brightwater Bike Repair's workshop, January 2031) are the project's, below the PROJECT ONLY line; lessons must not use them. Lessons add figures below the LESSON SECTIONS marker, above the project.

### F13 institutions engine (engine: `assets/js/core/institutions.js`, tested against an independent NumPy/SciPy implementation in `tests/institutions.test.mjs`, fixtures from `tests/make_fixtures_institutions.py`; least squares, means, standard deviations and the normal quantile stay in `core/stats.js` (`ols`, `mean`, `sd`, `normQuantile`) and the cost of a yearly fund fee in `core/investments.js` (`feeDrag`); case: `f13/case.js`, checked in `tests/f13.test.mjs`; data: `f13/data.js` from `tools/study/f13-data.py`)

Conventions: money in the unit the caller uses (the case: $ millions for banks and insurers, dollars for Lantern and people); rates, returns, weights and probabilities as decimals, **except `taylor`, which takes and returns percents** (2.9 = 2.9%); losses, outflows and discounts positive. An exchange rate is units of the second currency per one of the first (EUR/USD 1.12 = $1.12 per euro); in `forwardFx`, `impliedRate`, `basis` and `uipSpot`, `rQuote` is the second currency's rate and `rBase` the first's. **Part-years use simple interest (1 + rate × T); F08's `fxForward` compounds**, so the case's six-month forward is 1.1297 here and 1.1295 there: print `RATE_CONVENTION` once where forwards are introduced. Capital: `unrealisedLoss` (available for sale) is after tax and added back in reported CET1; `htmLoss` is before tax; `marked` takes both, with risk-weighted assets unchanged. Runs and fire sales ignore tax: `bookEquity` takes realised losses only, `markedEquity` values every bond at market, so selling a bond does not change it. **Insurance claims under a coinsurance clause: loss × carried ÷ required (at most 1), then subtract the deductible, then cap at the sum insured. That order is a term of Breakwater's policy, not a universal rule**: state it (`CLAIM.orderText`) on the page and in every exercise that uses it. Event studies: t = CAR ÷ (daily sd × √days), sd with n − 1 for `model: 'adjusted'` (stock − market) and n − 2 for `'market'`; windows may not overlap the estimation days. The prospect-theory parameters (`PT_1992`) are one small sample's estimates. The basis is the synthetic rate less the direct rate; dealers usually quote the opposite sign. Bad inputs give `NaN` or `{ error }`, never a throw.

`core/institutions.js` has banks: `bankIncome` (net interest income and margin, ROA, ROE, efficiency), `rwa`, `capitalRatios` (reported and marked), `lossHeadroom`, `lcr`, `incomeGap`; runs: `runPath`, `fireSale`, `breakingDiscount`, `breakingRun`, `borrowingCapacity`; policy: `taylor`, `realRate`, `billPrice`; insurance: `poolStats` (correlation `rho`, random loss size `severityCv`), `poolCapital`, `grossPremium`, `combinedRatio`, `claimPayment`, `poolSpiral` (adverse selection), `preventionGain` (moral hazard); markets: `walkBook`, `spreadParts` (effective = impact + realised), `netting`, `waterfall`, `eventStudy`, `newsMove`, `luck`; behaviour: `PT_1992`, `ptValue`, `ptWeight`, `ptProspect`, `certaintyEquivalent`, `disposition`, `shortSqueeze`; crises: `deleverage`, `bubbleGrowth`, `cascade`; currencies: `crossRate`, `impliedCross`, `triangular` (legs `{ rate, op: '×' | '÷' }`), `forwardFx`, `impliedRate`, `basis`, `uipSpot`, `carryReturn` (profit per unit of the currency held), `absolutePpp`, `relativePpp`, `realFx`, `halfLife`; regulation: `riskShift`, `resolution`, `capitalCost`.

`f13/data.js` (SIMULATED, from `tools/study/f13-data.py`) has `HARBOURLINE_DAYS` (141 trading days around 6 May 2031), `CLAIM_POOLS` (40 years of average losses by pool size, independent and with a shared bad year), `ACCOUNTS` (240 brokerage accounts), `FUND_LUCK` (1,000 funds without skill, as summaries) and the project's `SANDERLING_DAYS`. **All but `FUND_LUCK` use seeds that were searched for** so that the sample shows its point. Any page that shows one prints its sentence from `DATA_NOTES` and never cites it as evidence: cite the real studies for that.

`f13/case.js` (March – June 2031) has `TIMELINE`, `PEOPLE` (with `capacity` and `cfaMember` where a duty depends on them), `ORGS`, `DATA_NOTES`; `COASTLINE` (balance sheet at 31 December 2030, income, loans, deposits, bonds at cost and fair value), `DEPOSIT_INSURANCE`, `RULEBOOK` (call it by its `name`, never "the 2031 US rules"; `RULEBOOK.dated` is the box on the real 2026 release), `LIQUIDITY` (a labelled self-test), `EPISODE` (what happened, 17–21 March), `RUN` (a what-if), `LIQUID_LAYERS` and `runOutcome(withdrawals, discount)`; `POLICY`; `BREAKWATER`, `CLAIM`; `HARBOURLINE31` (order book, news, event windows), `HARBOURLINE_SERIES` (with prices) and `harbourlineStudy(model, windows)`; `CLEARING`, `LUCK`, `PROSPECT`, `CURLEW`, `CRISIS`, `ACCOUNT_ROWS` (with turnover fifths), `POOL_SD_ONE`; `FX`, `RATE_CONVENTION`; `RULES` (risk shifting, Gull Rock, the cost of capital); `CONDUCT` (Regulation Best Interest as in force in 2026, Castellan's recommendation, Jules Beaumont, churning, front-running, Wren Alcott's remark, and the `notice` that fr and es pages print); `DERIVED` (every figure a lesson quotes, computed with the engine: bank, capital, liquidity, episode, run, policy, insurance, book, news, luck, prospect, accounts, curlew, crisis, fx, parity, regulation, conduct, pools) and `IDENTITIES`. An ethics item states the capacity in which the person acts, and CFA Institute membership when a Standard is the ground; an inside-information item states every element (material, nonpublic, the duty, awareness at the time, no pre-arranged plan) and says "refer", never "guilty". `SANDERLING`, `SANDERLING_SERIES`, `sanderlingRun`, `sanderlingStudy` and `PROJECT_DERIVED` (Sanderling Bancorp, April 2031) are the project's, below the PROJECT ONLY line; lessons must not use them. Lessons add figures below the LESSON SECTIONS marker, above the project.

### Lesson videos (finance school; `tools/study/video.mjs`, player `assets/js/study/video.js`)

Every finance lesson gets a video with no extra writing: `node tools/study.mjs` builds its storyboard from the lesson
file, in page order, and the page shows a "Lesson video" panel. The narration is the lesson's own text (maths read
from the TeX), and what appears on the stage is the lesson's own element on the page, so the video can't disagree
with the lesson. `tests/video.test.mjs` fails if any paragraph, list item, definition, callout, formula, example
step, mistake, objective or summary point is missing from the narration, or if a stored storyboard is out of date.

To give a lesson an authored chapter, add `<slug>.video.js` next to the lesson:

```js
export default {
  chapters: [{
    id: 'two-repayments', title: 'Two payments of $10,000',
    replace: 'idea',             // or before: '<chapter id>', or after: '<chapter id>' (default: after 'opening')
    covers: ['concept[0]'],      // with replace: the blocks it retells; every number in them must be said
    scenes: [{
      kind: 'visual', kicker: 'Draw the timeline first', head: 'Move the repayment back one quarter at a time',
      visual: { kind: 'timeline', … },            // optional: one custom stage visual for the scene
      segs: [{ step: 0, say: 'Written for the ear …' }, { step: 1, say: '…' }],   // `show: '<css selector>'` clones a page element
    }],
  }],
  checks: [{ what: 'Present value on 1 March 2027', value: 10000 / 1.02 ** 4, shown: 9238.45 }],
};
```

Chapter ids are `opening`, `idea`, `idea/<heading slug>`, `depth/<heading slug>`, `formulas`, `example-<n>`,
`explore`, `mistakes`, `practice/…` and `summary` (the built storyboard in `assets/data/study/video/` lists them).
Write narration for the ear: short sentences, one number at a time, the term named right after the idea it names.
Every number said or shown is recomputed in `checks`. Visuals available: `timeline` (an amount moved along dated
periods; `values[k]` is where it stands at step k) and `growth` (bars compounding period by period; `upto[k]` is the
last period shown at step k). The plan for each lesson's chapter, and the visuals still to build, are in
`video-plan.js` and `FINANCE_VIDEO_PLAN.md` (`node tools/study-video-plan.mjs` rewrites it).

## 5. Assessments and projects

```js
// assess-m2.js — F01 module 2 test
export const items = [ { ...exercise, lesson: 'journal-entries' }, … ];   // 8–12 items, every lesson in the module covered
```

- Every assessment item has a `lesson` (the slug it tests) so the answer updates the right mastery.
- Items are new questions, not copies of lesson exercises (a new scenario and a new angle on the method, not only new numbers: the checker warns when an assessment or project item shares half its word trigrams, numbers aside, with a lesson exercise, or a final or diagnostic item with a module-test item), and cover conceptual, numerical and applied knowledge in roughly equal measure, with at least two of the course's characteristic formats (journal entries for F01, `rows` and dataset questions for B02, decisions and calculations for M02).
- No hints. `solution` is shown when the student reviews the test after submitting.
- **No length cue.** In each file the keyed option may be strictly the longest in at most a third of the multiple-choice items (the checker counts, steps included). Make wrong options as specific as the key rather than padding or trimming. Across the course, the key must not settle at any one length position either: the checker warns when, among MC items with four or more options, the key is the longest, the second-longest or the shortest in more than 40% of them (chance is about 25%). Lengthening one distractor just past the key only moves the cue to “second-longest”; vary where the key falls. Likewise vary how many options are right in select-all (`multi`) items: the checker warns when six or more in a module (or the course) all have the same number of right options out of the same number. And in `fill` items with per-blank drop-downs (anything but a shared word bank, which is shuffled), the lists keep their authored order on the page, so don't key the same position in every blank: the checker warns when two or more drop-downs all have the answer in one position.
- **Steps show together in tests.** A test shows every step of a `steps` item at once, so no step's prompt may state another step's answer.
- `assess-diagnostic.js` exports `items` (8–12, spread across modules) and `route`: `[{ module: 2, ifAtLeast: 0.8 }, …]` meaning “if the student scores at least 80% on the items for modules before this one, suggest starting here”.
- `assess-final.js` exports `items` (20–25, all modules). 70% passes.
- `project.js` exports (as `default` or `project`):

```js
export default {
  title: 'One month at Brightwater Bike Repair',
  brief: [{ p: 'html' }, …],                     // blocks, as in a lesson body (or one html string)
  deliverables: ['html', …],
  stages: [
    { id: 'record', title: 'Record the month', html: 'what to do and why',
      tool: { kind: 'recorder', scenario: { name, chart: [...], transactions: [...] } },   // optional; see below
      items: [ /* exercises, any type; `short` for writing */ ] },
    …
  ],
  rubric: ['html: a criterion the student checks their own work against', …],
};
```

  A stage's `tool` mounts the course's lab inside the stage: `{ kind: 'recorder', scenario }` (Accounting Lab recorder, done when every entry is posted), `{ kind: 'cleaning', dataset, ops, watch, task, goals }` (Data Cleaning Lab, done when every goal is met) or `{ kind: 'mix', lock, show, plan }` (Marketing Mix Simulator; the plan is kept for the write-up), or `{ kind: 'widget', widget: { type: 'sheet' | 'pivot' | 'regression', … } }` (a lesson widget with the same configuration as in §4; it doesn't hold the stage up). A cleaning `tool` may also carry `goals` (the same rule shape as the widget's, see §4) and `prepare` (a recipe of steps applied before the student starts, so a later stage can begin from an earlier stage's standard result). A stage is done when its tool's goals are met (a lab with no goals doesn't hold the stage up) and every item has been answered. Lab work in a stage is saved in the browser unless the stage uses `prepare`. Projects never change mastery; the student finishes by checking their work against the `rubric`.

---

## 6. Style

- **Spelling and register.** British spelling (analyse, organisation, colour, modelling, labelled, practise as the verb and practice as the noun). Keep US GAAP account names as they are (Accounts Receivable, Common Stock) and mention the IFRS or UK name where it differs (trade receivables, share capital).
- **Voice.** Direct, precise and warm, addressed to “you”. Short paragraphs. Introduce a term before using it. No filler openings (“In this lesson we will explore…”), no exclamation marks, no emojis, no “simply” or “obviously”.
- **Numbers.** `$3,000`; `6%`; `1–15 March`; dates as `1 March 2026`; × and ÷ in prose; a real minus sign (−) for negative numbers in prose; parentheses for negatives in financial statements (the statement block does this). Round only at the end and say when you round.
- **Typography.** Curly quotes and apostrophes (’ “ ”) in prose. Inside JavaScript, use template literals or the ’ character so quotes don't break strings.
- **Fictional material.** Every invented business, person, dataset and number is labelled: `fictional: true` on examples and the `case` block for narrative. Never attach invented facts to real companies or people. Real organisations (FASB, IASB, SEC, AMA) appear only with true statements about them.
- **Variety.** Use the course case for continuity, and other industries for breadth (a hotel, an airline, a university, an online retailer, a battery-storage installer, a clothing brand).
- **Accessibility.** Don't rely on colour in descriptions (“the red bar”); describe figures fully in `alt`; keep tables small enough to read on a phone (≤ 6 columns where possible).

---

## 7. Accuracy

Treat every lesson as a textbook chapter that will be checked.

1. **Recompute everything.** Every number goes in `checks`; every `num` exercise has a `check`; every entry balances. Work examples twice, by two routes where possible.
2. **Use the case files.** F00 uses `f00/case.js` (Ana Lim before Lantern opens: her savings, salary and loan, the two savings choices, and the fictional listed company Harbourline Roasters). F01 uses `f01/case.js` (accounts, March transactions, adjustments, totals). M02 uses `m02/market.js`. Don't introduce facts that contradict them; if you need a new fact, put it in your lesson and keep it consistent.
3. **Standards and rules.** Distinguish US GAAP from IFRS where they differ, name the standard (for example ASC 606 or IFRS 15) only after confirming it, and give effective dates where they matter. Say when something is a convention that varies (chart-of-accounts numbering, the 1.5 × IQR fence, “markup” versus “margin”) rather than a rule.
4. **Several valid views.** Where a framework has more than one accepted interpretation, present them.
5. **Misconceptions the brief requires.** Where your topic touches them, state clearly: a debit is not an expense; cash flow and profit differ; correlation is not causation; R² is not predictive accuracy; preprocessing must avoid leakage; ROI and ROAS are different; RFM thresholds depend on context; valuations depend on assumptions.
6. **Sources.** 2–6 references per lesson (more when a lesson makes checkable claims about many real institutions, one source per institution, as in F00 market-participants), real and verifiable, preferably free to read: OpenStax (Principles of Accounting, Introductory Statistics, Principles of Marketing), FASB and IFRS Foundation pages, the SEC, NIST/SEMATECH e-Handbook of Statistical Methods, scikit-learn documentation, the American Marketing Association, and peer-reviewed papers. Open each one (WebFetch or WebSearch) before citing it and set `checked` to the date. If you could not open it, set `checked: null`; the page then marks it “not yet verified”. Never invent a citation, page number, quotation or statistic. Write in your own words; quote at most one sentence.
7. **No uncited real-world statistics.** Market sizes, growth rates and survey results about the real world need a verified source, or must be left out. Fictional figures are fine when labelled.

---

## 8. Checking your work

```
node tools/study-check.mjs f01/accounting-equation      # one lesson
node tools/study-check.mjs f01                          # every lesson and assessment in the course
```

It reports errors (must fix) and warnings (fix unless you have a reason). It checks the shapes above, renders every piece of TeX, reruns `checks` and every `num` exercise's `check`, balances journal entries against the chart, adds up statements, runs each `formula` widget at its defaults and extremes, counts words, and confirms ids are unique.
