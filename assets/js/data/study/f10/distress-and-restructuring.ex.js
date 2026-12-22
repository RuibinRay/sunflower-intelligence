// distress-and-restructuring.ex.js — F10 · Distress and restructuring: widgets, practice and the knowledge check.
// Figures from case.js (KESTREL, KESTREL_CLAIMS, KESTREL_PLAN, EXCHANGE, DERIVED) and core/deals.js; every num item's
// `check` recomputes its answer.
import { KESTREL, KESTREL_CLAIMS, KESTREL_PLAN, EXCHANGE, DERIVED as D } from './case.js?v=50';
import { RECOVERY, BOND } from '../f09/case.js?v=50';
import * as DL from '../../../core/deals.js?v=50';

const f0 = (x) => x.toLocaleString('en-US', { maximumFractionDigits: 0 });
const f1 = (x) => x.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const f2 = (x) => x.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const pc = (x, d = 1) => (x * 100).toFixed(d);
const r1 = (x) => Math.round(x * 10) / 10;
const r2 = (x) => Math.round(x * 100) / 100;

const K = D.kestrel;
const notes = KESTREL_CLAIMS.find((c) => c.short === 'Senior notes');
const tlClaim = KESTREL_CLAIMS.find((c) => c.short === 'Term loan');
const shortName = { ABL: 'ABL', 'Term loan': 'Term loan', 'Senior notes': 'Senior notes', Trade: 'Trade', Subordinated: 'Subordinated' };
/** Kestrel's waterfall at a given EBITDA, multiple and term-loan collateral value. */
const waterfall = (ebitda, multiple, tlCollateral) => {
  const claims = KESTREL_CLAIMS.map((c) => (c.short === 'Term loan' ? { ...c, collateral: tlCollateral } : c));
  const value = ebitda * multiple;
  return { value, claims, apr: DL.absolutePriority(value, claims) };
};
const waterfallAt = (m) => waterfall(KESTREL_PLAN.ebitda, m, KESTREL_CLAIMS.find((c) => c.short === 'Term loan').collateral);
const ablClaim = KESTREL_CLAIMS.find((c) => c.short === 'ABL'), tradeClaim = KESTREL_CLAIMS.find((c) => c.short === 'Trade'), subClaim = KESTREL_CLAIMS.find((c) => c.short === 'Subordinated');
const defic = tlClaim.amount - tlClaim.collateral, rank1 = defic + notes.amount + tradeClaim.amount;
const at6 = waterfallAt(6), left6 = 6 * KESTREL_PLAN.ebitda - ablClaim.amount - tlClaim.collateral;
const leftFull = K.reorgValue - ablClaim.amount - tlClaim.amount, poolFull = notes.amount + tradeClaim.amount;
const p92 = 0.92, v92 = (notes.face / 100) * (p92 * EXCHANGE.tenderValue + (1 - p92) * EXCHANGE.holdoutValue);

export const widgets = {
  'dr-waterfall': {
    type: 'formula', title: 'Who gets Kestrel’s value?',
    intro: `Starts at the plan (fictional): expected EBITDA of $${f0(KESTREL_PLAN.ebitda)} million at ${f1(KESTREL_PLAN.multiple)} times, and the term loan’s collateral appraised at $${f0(tlClaim.collateral)} million. Claims total $${f1(K.claims)} million.`,
    inputs: [
      { id: 'ebitda', label: 'Expected EBITDA ($m)', min: 60, max: 130, step: 5, value: KESTREL_PLAN.ebitda, fmt: 'money', unit: 'm' },
      { id: 'mult', label: 'Multiple of EBITDA', min: 3, max: 8, step: 0.25, value: KESTREL_PLAN.multiple, fmt: 'num' },
      { id: 'coll', label: 'Term loan’s collateral value ($m)', min: 150, max: 300, step: 5, value: tlClaim.collateral, fmt: 'money', unit: 'm' },
    ],
    compute: (v) => {
      const w = waterfall(v.ebitda, v.mult, v.coll);
      const debtRows = w.apr.rows.filter((r) => !r.equity);
      const names = KESTREL_CLAIMS.filter((c) => !c.equity).map((c) => shortName[c.short]);
      const eq = w.apr.rows.find((r) => r.equity).recovery;
      const notesRow = w.apr.rows[KESTREL_CLAIMS.indexOf(notes)];
      return {
        headline: { label: 'Senior notes recover (per $100 of face)', value: `$${f2((notesRow.recovery / notes.face) * 100)}` },
        rows: [
          ['Reorganisation value', `$${f1(w.value)}m (claims $${f1(K.claims)}m)`],
          ...debtRows.map((r, i) => [`${names[i]}: claim $${f1(r.claim)}m`, `$${f1(r.recovery)}m (${pc(r.rate)}%)`]),
          ['Left for the old shareholders', `$${f1(eq)}m`],
        ],
        note: eq > 0 ? 'Every claim is paid in full and the shareholders keep something: Kestrel would not have needed to restructure at this value.'
          : w.apr.rows[KESTREL_CLAIMS.findIndex((c) => c.short === 'Subordinated')].recovery > 0 ? 'The senior unsecured claims are paid in full, so value reaches the subordinated notes; the shareholders still get nothing.'
            : 'The unsecured creditors share what the secured lenders leave; anything junior to them gets nothing. Raise the term loan’s collateral value and watch the noteholders lose.',
        chart: { kind: 'bar', x: { label: 'Class', values: names }, series: [{ name: 'Recovery (% of claim)', values: debtRows.map((r) => r1(r.rate * 100)) }], y: { label: '% of claim', format: 'num' } },
      };
    },
  },
  'dr-exchange': {
    type: 'formula', title: 'Kestrel’s exchange offer and the holdouts',
    intro: `Kestrel offers $${f0(EXCHANGE.newFace)} face of new notes (worth the tender value) for each $100 of its $${f0(notes.face)} million of ${pc(BOND.kestrel.couponRate, 2)}% notes, if enough tender. If the offer fails it files, and the notes recover $${f2(K.notesPer100)} per $100 in Chapter 11 (fictional).`,
    inputs: [
      { id: 'p', label: 'Share of notes tendered', min: 0, max: 100, step: 5, value: 95, fmt: 'pct' },
      { id: 'tv', label: 'Value of the new notes per $100 tendered', min: 30, max: 90, step: 1, value: EXCHANGE.tenderValue, fmt: 'money' },
      { id: 'min', label: 'Minimum participation', min: 50, max: 100, step: 5, value: EXCHANGE.minParticipation * 100, fmt: 'pct' },
    ],
    compute: (v) => {
      const at = (p) => DL.exchangeOffer({ face: notes.face, newFace: EXCHANGE.newFace, tenderValue: v.tv, holdoutValue: EXCHANGE.holdoutValue, minParticipation: v.min / 100, participation: p / 100, recovery: K.notesPer100 });
      const e = at(v.p), ps = [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100];
      return {
        headline: { label: 'Value to the noteholders as a group', value: `$${f1(e.valueToBondholders)}m` },
        rows: [
          ['Does the offer complete?', e.succeeds ? 'yes' : 'no: Kestrel files'],
          ['Payoff per $100 to a holder who tenders', `$${f2(e.tenderPayoff)}`],
          ['Payoff per $100 to a holder who holds out', `$${f2(e.holdoutPayoff)}`],
          ['What one holder gains by holding out', `$${f2(e.holdoutGain)} per $100`],
          ['Notes outstanding afterwards', e.succeeds ? `$${f1(e.debtAfter)}m (cut $${f1(e.debtCut)}m)` : 'replaced by the plan'],
          ['In Chapter 11, for comparison', `$${f1((notes.face * K.notesPer100) / 100)}m`],
        ],
        note: e.succeeds ? 'Each holder would still rather hold out and be paid in full: the holdout problem. The more who reason that way, the closer the offer comes to failing.'
          : 'Too few holders tendered: everyone gets the Chapter 11 recovery, less than the offer would have given them as a group.',
        chart: { kind: 'line', x: { label: 'Share tendered (%)', values: ps },
          series: [{ name: 'Value to noteholders ($m)', values: ps.map((p) => r1(at(p).valueToBondholders)) }, { name: 'Chapter 11 ($m)', values: ps.map(() => r1((notes.face * K.notesPer100) / 100)) }],
          y: { label: '$ millions', format: 'num' } },
      };
    },
  },
};

export const guided = [
  {
    id: 'f10-dr-g1', type: 'num', kind: 'numerical',
    prompt: 'A trucking company (fictional) has working capital of $40 million, retained earnings of $60 million, EBIT of $25 million, sales of $500 million, total assets of $400 million and total liabilities of $300 million. Its shares are worth $90 million in the market. What is its Altman Z-score (1.2, 1.4, 3.3, 0.6, 0.999)?',
    answer: 1.97, check: () => 1.2 * 40 / 400 + 1.4 * 60 / 400 + 3.3 * 25 / 400 + 0.6 * 90 / 300 + 0.999 * 500 / 400, unit: '', places: 2, tol: 0.01,
    wrong: [{ value: 1.92, say: 'X₄ divides the market value of equity by total liabilities ($300m), not total assets.' }, { value: 1.79, say: 'All five terms count: X₄ (market value of equity ÷ total liabilities) seems to be missing.' }],
    hints: ['Four ratios use total assets; X₄ uses total liabilities.', 'X₁ = 0.10, X₂ = 0.15, X₃ = 0.0625, X₄ = 0.30, X₅ = 1.25.'],
    solution: 'Z = 1.2 × 0.10 + 1.4 × 0.15 + 3.3 × 0.0625 + 0.6 × 0.30 + 0.999 × 1.25 = 0.12 + 0.21 + 0.206 + 0.18 + 1.249 = 1.97 (1.965 before rounding): just inside the grey zone.',
  },
  {
    id: 'f10-dr-g2', type: 'steps', kind: 'numerical',
    prompt: 'A furniture maker (fictional) is reorganised at a value of $300 million. It owes a bank loan of $180 million secured on assets worth $150 million, $160 million of senior unsecured bonds, $40 million of trade claims ranking with the bonds, and $50 million of subordinated notes.',
    steps: [
      { id: 'f10-dr-g2a', type: 'num', kind: 'numerical', prompt: 'How large is the bank’s deficiency claim ($ millions)?', answer: 30, check: () => 180 - 150, unit: '$m', places: 0, tol: 0.5, hints: ['Claim less collateral value.'] },
      { id: 'f10-dr-g2b', type: 'num', kind: 'numerical', prompt: 'What share of their claims do the rank-1 unsecured creditors (the deficiency, the bonds and trade) recover (%)?', answer: 65.22, check: () => (300 - 150) / (30 + 160 + 40) * 100, unit: '%', places: 2, tol: 0.05, wrong: [{ value: 75, say: 'The bank’s $30m deficiency claim shares in the pool too.' }, { value: 60, say: 'The bank is secured only up to its $150m of collateral, so $150m, not $120m, is left for the pool.' }], hints: ['After the bank’s $150m of secured claim, $150m is left.', 'Pool of claims: 30 + 160 + 40.'] },
      { id: 'f10-dr-g2c', type: 'num', kind: 'numerical', prompt: 'How much does the bank recover in total ($ millions)?', answer: 169.57, check: () => 150 + 30 * (150 / 230), unit: '$m', places: 2, tol: 0.05, wrong: [{ value: 180, say: 'Only the secured part is paid in full; the deficiency gets the pool’s rate.' }], hints: ['Secured $150m plus the pool rate on $30m.'] },
    ],
    solution: 'Bank: secured $150m, deficiency $30m. Left after secured: $150m for $230m of rank-1 claims, 150/230 = 65.22%. The bonds get $104.3m, trade $26.1m and the bank’s deficiency $19.6m, so the bank recovers $169.6m. The subordinated notes and the shareholders get nothing.',
  },
  {
    id: 'f10-dr-g3', type: 'num', kind: 'numerical',
    prompt: 'A company files for Chapter 11 on 1 May. Its $200 million of 9% bonds pay an annual coupon on 1 January (30/360). What is the bondholders’ claim ($ millions)?',
    answer: 206, check: () => 200 + 200 * 0.09 * 120 / 360, unit: '$m', places: 1, tol: 0.05,
    wrong: [{ value: 200, say: 'The claim includes the interest accrued up to the filing date.' }, { value: 218, say: 'Only interest accrued by the filing date counts, not the whole year’s coupon.' }],
    hints: ['1 January to 1 May on 30/360 is 120 days.', 'Accrued = 200 × 9% × 120/360.'],
    solution: 'Accrued interest = $200m × 9% × 120/360 = $6m. Claim = $206m. Interest after the filing date is not added.',
  },
  {
    id: 'f10-dr-g4', type: 'mc', kind: 'conceptual',
    prompt: 'A company offers its bondholders new bonds worth 60 per 100 if 90% accept. If the offer fails it will file, and bonds will recover 35. If the offer succeeds, the old bonds left outstanding will be paid in full. What should each bondholder prefer, taken alone?',
    options: ['To hold out, which pays at least as much whatever the others do', 'To tender, because 60 is more than the 35 recovery in bankruptcy', 'To tender only if it expects at least 90% of the others to tender', 'It does not matter, since all bondholders are paid the same'],
    answer: 0,
    feedback: { 1: 'That compares tendering with failure. Compare the two choices in each outcome: if it succeeds, holding out pays 100; if it fails, both get 35.', 2: 'If the others tender enough for success, holding out pays 100 against 60 — still better.', 3: 'Holdouts are paid in full if the offer succeeds; tendering holders get 60.' },
    hints: ['Fill in a two-by-two table: your choice against success or failure.'],
    solution: 'Holding out pays 100 if the offer succeeds and 35 if it fails; tendering pays 60 or 35. Holding out is never worse, so each holder prefers it, and if enough do the offer fails: the holdout problem.',
  },
];

export const independent = [
  {
    id: 'f10-dr-i1', type: 'num', kind: 'numerical',
    prompt: `Suppose Kestrel’s reorganisation value were ${f1(6)} times its expected EBITDA of $${f0(KESTREL_PLAN.ebitda)} million instead of ${f1(KESTREL_PLAN.multiple)} times, with the same claims (ABL $${f0(ablClaim.amount)}m secured on $${f0(ablClaim.collateral)}m; term loan $${f0(tlClaim.amount)}m secured on $${f0(tlClaim.collateral)}m; notes $${f2(notes.amount)}m and trade $${f0(tradeClaim.amount)}m at rank 1; subordinated notes $${f0(subClaim.amount)}m). What would the senior notes recover ($ millions)?`,
    answer: r2(at6.apr.rows[2].recovery),
    check: () => (6 * 95 - 150 - 225) / (25 + notes.amount + 85) * notes.amount, unit: '$m', places: 2, tol: 0.05,
    wrong: [{ value: r2(left6 / (notes.amount + tradeClaim.amount) * notes.amount), say: 'Remember the term loan’s $25m deficiency claim shares in the rank-1 pool.' }, { value: r2(K.recoveries['Senior notes'].recovery), say: 'That is the recovery at 5.5 times. Recompute the value at 6 times.' }],
    solution: `Value 6 × $${f0(KESTREL_PLAN.ebitda)}m = $${f1(6 * KESTREL_PLAN.ebitda)}m. After $${f0(ablClaim.amount)}m + $${f0(tlClaim.collateral)}m secured: $${f1(left6)}m for $${f2(rank1)}m of rank-1 claims, ${pc(left6 / rank1, 2)}%. Notes: $${f2(at6.apr.rows[2].recovery)}m. Half a turn of multiple adds $${f1(at6.apr.rows[2].recovery - K.recoveries['Senior notes'].recovery)}m to the noteholders, ${pc((at6.apr.rows[2].recovery - K.recoveries['Senior notes'].recovery) / (at6.value - K.reorgValue), 0)}% of the $${f1(at6.value - K.reorgValue)}m change in value.`,
  },
  {
    id: 'f10-dr-i2', type: 'order', kind: 'conceptual',
    prompt: 'Put these claims on a company in the order they are paid under absolute priority, from first to last.',
    items: ['Secured lender, up to the value of its collateral', 'Senior unsecured bonds and the secured lender’s deficiency claim', 'Subordinated notes', 'Preferred shareholders', 'Common shareholders'],
    answer: [0, 1, 2, 3, 4],
    solution: 'Secured claims from their collateral; then general unsecured claims, including deficiency claims, pro rata; then subordinated debt; then preferred and finally common equity.',
  },
  {
    id: 'f10-dr-i3', type: 'classify', kind: 'conceptual',
    prompt: 'Which procedure does each statement describe?',
    items: ['A trustee sells the company’s assets and pays creditors class by class', 'The company usually keeps running its business while it negotiates a plan', 'Each bondholder decides alone whether to accept new bonds', 'Creditors vote by class, and a class can bind its dissenting members', 'The company ends; a corporation receives no discharge'],
    categories: ['Chapter 7', 'Chapter 11', 'Out-of-court exchange'],
    answer: [0, 1, 2, 1, 0],
    feedback: { 1: 'The debtor in possession runs the business in Chapter 11.', 2: 'Bondholders cannot be forced to accept less outside court; each chooses.', 3: 'Class voting by two-thirds in amount and more than half in number is Chapter 11’s.' },
    solution: 'Liquidation by a trustee and no discharge for a corporation: Chapter 7. Debtor in possession and class voting: Chapter 11. Individual choice: an out-of-court exchange.',
  },
  {
    id: 'f10-dr-i4', type: 'num', kind: 'numerical',
    prompt: `In Kestrel’s plan the new equity is worth $${f1(K.plan.equity)} million, split into ${f0(KESTREL_PLAN.newShares)} million shares. A hedge fund holds $40 million face of the senior notes (whose recovery of $${f2(K.recoveries['Senior notes'].recovery)} million is paid entirely in new shares). How many new shares does it receive (millions)?`,
    answer: r2((40 / notes.face) * (K.recoveries['Senior notes'].recovery / K.plan.equity) * KESTREL_PLAN.newShares),
    check: () => (40 / 400) * K.recoveries['Senior notes'].recovery / (K.plan.equity / 100), unit: 'm', places: 2, tol: 0.01,
    wrong: [{ value: r2(40 / 400 * 100), say: 'The notes get 59% of the shares, not all of them: the fund’s 10% of the notes is about 5.9% of the company.' }],
    solution: `Its share of the notes’ recovery: 40/400 × $${f2(K.recoveries['Senior notes'].recovery)}m = $${f2(0.1 * K.recoveries['Senior notes'].recovery)}m. At $${K.plan.pricePerShare.toFixed(3)} a share that is ${f2(0.1 * K.recoveries['Senior notes'].recovery / K.plan.pricePerShare)} million shares, ${pc(0.1 * K.recoveries['Senior notes'].recovery / K.plan.equity)}% of the company.`,
  },
  {
    id: 'f10-dr-i5', type: 'mc', kind: 'applied',
    prompt: `F09 used a ${pc(RECOVERY.seniorUnsecured.rate, 0)}% recovery for Kestrel’s senior unsecured notes. They recovered ${pc(K.recoveries['Senior notes'].rate)}% of their claim. What mainly explains the gap?`,
    options: ['Secured lenders took most of the value ahead of the notes', 'The notes were subordinated to the trade creditors', 'Chapter 11 always pays unsecured creditors less than 40% of their claims', 'The court disallowed the notes’ accrued interest'],
    answer: 0,
    feedback: { 1: 'The notes and trade claims ranked equally and recovered the same rate.', 2: 'Recovery depends on the value and the claims ahead; there is no fixed rate.', 3: 'Interest accrued to the filing date was allowed; only later interest is not.' },
    solution: `Of the $${f1(K.reorgValue)} million, $${f0(ablClaim.amount + tlClaim.collateral)} million went to secured claims before any unsecured creditor was paid. An average recovery cannot see a particular company’s structure.`,
  },
];

export const check = [
  {
    id: 'f10-dr-k1', type: 'mc', kind: 'conceptual',
    prompt: 'Why can a court confirm a Chapter 11 plan over the objection of a class of unsecured creditors only if no junior class receives anything (or that class is paid in full)?',
    options: ['The absolute priority rule makes that a condition of cramdown', 'Any class of unsecured creditors may veto a plan of reorganisation outright', 'Junior classes are never allowed to vote on a plan', 'The automatic stay forbids payments to junior classes'],
    answer: 0,
    feedback: { 1: 'A class can be crammed down; there is no single-class veto, though one impaired class must accept.', 2: 'Impaired junior classes vote too; they may receive nothing, in which case they are deemed to reject.', 3: 'The stay stops collection actions; it does not set the plan’s terms.' },
    solution: 'For a dissenting unsecured class, “fair and equitable” requires either full payment or that juniors receive or retain nothing on account of their junior claims: the absolute priority rule.',
  },
  {
    id: 'f10-dr-k2', type: 'num', kind: 'numerical',
    prompt: `If Kestrel’s term loan collateral were worth $${f0(tlClaim.amount)} million (enough to cover its whole claim), with the reorganisation value still $${f1(K.reorgValue)} million, what would the senior notes recover per $100 of face?`,
    answer: r2((waterfall(KESTREL_PLAN.ebitda, KESTREL_PLAN.multiple, tlClaim.amount).apr.rows[2].recovery / notes.face) * 100),
    check: () => ((522.5 - 150 - 250) / (notes.amount + 85)) * notes.amount / 400 * 100, unit: '$', places: 2, tol: 0.05,
    wrong: [{ value: r2(K.notesPer100), say: 'That is the recovery with the collateral at $225m. With no deficiency, the secured loan takes $25m more and the pool is smaller.' }, { value: r2((leftFull / poolFull) * 100), say: 'That is the recovery rate on the claim. Per $100 of face, multiply by the claim (with accrued interest) and divide by the $400m face.' }],
    solution: `Secured: $${f0(ablClaim.amount)}m + $${f0(tlClaim.amount)}m = $${f0(ablClaim.amount + tlClaim.amount)}m; left $${f1(leftFull)}m for $${f2(poolFull)}m of rank-1 claims (${pc(leftFull / poolFull, 2)}%). Notes: $${f2(leftFull / poolFull * notes.amount)}m, $${f2(leftFull / poolFull * notes.amount / notes.face * 100)} per $100 of face.`,
  },
  {
    id: 'f10-dr-k3', type: 'num', kind: 'numerical',
    prompt: `Kestrel’s exchange offer gives $${f0(EXCHANGE.tenderValue)} of value per $100 tendered; holdouts are paid $${f0(EXCHANGE.holdoutValue)} if it succeeds, and it needs ${pc(EXCHANGE.minParticipation, 0)}%. If ${pc(p92, 0)}% of the $${f0(notes.face)} million of notes tender, what do the noteholders receive as a group ($ millions)?`,
    answer: r1(v92), check: () => 4 * (0.92 * 55 + 0.08 * 100), unit: '$m', places: 1, tol: 0.05,
    wrong: [{ value: r1((notes.face / 100) * p92 * EXCHANGE.tenderValue), say: `Holdouts are paid in full when the offer succeeds: add the ${pc(1 - p92, 0)}% at $${f0(EXCHANGE.holdoutValue)}.` }, { value: r1(K.exchange.atEighty.valueToBondholders), say: 'At 92% the offer succeeds; that is the Chapter 11 value.' }],
    solution: `The offer succeeds (${pc(p92, 0)}% ≥ ${pc(EXCHANGE.minParticipation, 0)}%). Value = $${f0(notes.face)}m/100 × (${p92} × ${f0(EXCHANGE.tenderValue)} + ${f2(1 - p92)} × ${f0(EXCHANGE.holdoutValue)}) = $${f1(v92)}m, against $${f1(K.exchange.atEighty.valueToBondholders)}m in Chapter 11.`,
  },
  {
    id: 'f10-dr-k4', type: 'num', kind: 'numerical',
    prompt: 'A retailer (fictional) has working capital of $50 million, retained earnings of $30 million, EBIT of $10 million, sales of $900 million, total assets of $600 million, total liabilities of $500 million and a market value of equity of $40 million. Calculate its Altman Z-score.',
    answer: 1.77, check: () => 1.2 * 50 / 600 + 1.4 * 30 / 600 + 3.3 * 10 / 600 + 0.6 * 40 / 500 + 0.999 * 900 / 600, unit: '', places: 2, tol: 0.005,
    wrong: [{ value: 1.76, say: 'X₄ uses total liabilities ($500m), not total assets.' }, { value: 1.72, say: 'All five terms count: X₄ (market value of equity ÷ total liabilities) seems to be missing.' }],
    solution: 'Z = 0.100 + 0.070 + 0.055 + 0.048 + 1.4985 = 1.77 (1.7715): just inside the distress zone, with the sales term supplying most of the score.',
  },
  {
    id: 'f10-dr-k5', type: 'mc', kind: 'applied',
    prompt: 'A company’s bonds trade at 30. Its board is considering an exchange offer that would cut its debt by a fifth, while its EBITDA has fallen by half and is not expected to recover. What is the strongest argument for preparing a Chapter 11 plan instead?',
    options: ['The cut is too small to fix the balance sheet, and Chapter 11 can bind holdouts', 'Chapter 11 lets the shareholders keep their shares in full', 'In Chapter 11 the bondholders must accept whatever the company offers', 'Exchange offers are not allowed once bonds trade below 50'],
    answer: 0,
    feedback: { 1: 'Under absolute priority shareholders usually lose most or all of their stake when creditors are not paid in full.', 2: 'Classes vote; a plan can be crammed down only if it is fair and equitable and meets the other tests.', 3: 'There is no such rule; the problem is that the offer would not solve the company’s problem.' },
    solution: `If the business has shrunk for good, a small debt cut only delays the reckoning (as at Kestrel, where even a successful offer would have left debt at ${f2((K.debt - K.exchange.atNinetyFive.debtCut) / KESTREL.ltmEbitdaMar2029)} times EBITDA). Chapter 11’s class voting overcomes the holdout problem and allows a deeper restructuring.`,
  },
  {
    id: 'f10-dr-k6', type: 'num', kind: 'numerical',
    prompt: `In Kestrel’s plan the term loan’s recovery of $${f2(K.recoveries['Term loan'].recovery)} million is paid as a new $${f0(KESTREL_PLAN.newTermLoan)} million term loan and the rest in new equity. The new equity is worth $${f1(K.plan.equity)} million in all. What percentage of the reorganised Kestrel do the term-loan lenders own?`,
    answer: r2(((K.recoveries['Term loan'].recovery - KESTREL_PLAN.newTermLoan) / K.plan.equity) * 100),
    check: () => ((K.recoveries['Term loan'].recovery - 175) / (95 * 5.5 - 150 - 175)) * 100, unit: '%', places: 2, tol: 0.05,
    wrong: [{ value: r2((K.recoveries['Term loan'].recovery / K.reorgValue) * 100), say: 'That divides the whole recovery by the business’s value. Ownership is the equity part of the recovery divided by the equity’s value.' }],
    solution: `Equity part: $${f2(K.recoveries['Term loan'].recovery)}m − $${f0(KESTREL_PLAN.newTermLoan)}m = $${f2(K.recoveries['Term loan'].recovery - KESTREL_PLAN.newTermLoan)}m. Share: ÷ $${f1(K.plan.equity)}m = ${pc((K.recoveries['Term loan'].recovery - KESTREL_PLAN.newTermLoan) / K.plan.equity, 2)}%.`,
  },
];
