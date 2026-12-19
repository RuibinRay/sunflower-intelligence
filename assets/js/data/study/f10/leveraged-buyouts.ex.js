// leveraged-buyouts.ex.js — F10 · Leveraged buyouts: widgets, practice and the knowledge check (answer keys live here).
// Figures from case.js (LBO, MORROW, DEAL, DERIVED) and core/deals.js; every num item's `check` recomputes its answer.
import { LBO, MORROW, MORROW_FORECAST, DEAL, TAX, DERIVED as D } from './case.js?v=48';
import * as DL from '../../../core/deals.js?v=48';

const f0 = (x) => x.toLocaleString('en-US', { maximumFractionDigits: 0 });
const f1 = (x) => x.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const f2 = (x) => x.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const pc = (x, d = 1) => (x * 100).toFixed(d);
const r1 = (x) => Math.round(x * 10) / 10;
const r2 = (x) => Math.round(x * 100) / 100;

const claims = D.morrow.claims, e0 = MORROW.ltm.ebitda, rev0 = MORROW.ltm.revenue, ltmMargin = e0 / rev0;
const dilAt = (p) => DL.dilutedShares({ price: p, shares: MORROW.shares, options: MORROW.options });
const evAt = (p) => p * dilAt(p) + claims;
const perShareOf = (ev) => DL.perShareValue({ equity: ev - claims, shares: MORROW.shares, options: MORROW.options }).perShare;
/** Ironbridge's plan with only a share s (0–1) of its margin improvement over the LTM margin achieved. */
const planAt = (s) => { let rev = rev0; const P = LBO.plan; return P.growth.map((g, i) => { const r = rev * (1 + g), m = ltmMargin + s * (P.ebitdaMargin[i] - ltmMargin); const row = { revenue: r, ebitda: r * m, da: P.daShare * r, capex: P.capexShare * r, dNwc: P.nwcShare * (r - rev) }; rev = r; return row; }); };
const specOf = ({ tl = LBO.tranches[0].multiple, nt = LBO.tranches[1].multiple, exit = LBO.exitMultiple, s = 1 } = {}) => ({
  ebitda0: e0, plan: planAt(s), fees: LBO.fees, minCash: LBO.minCash, tax: TAX, exitYear: LBO.exitYear, exitMultiple: exit,
  tranches: [{ ...LBO.tranches[0], multiple: tl }, { ...LBO.tranches[1], multiple: nt }].filter((t) => t.multiple > 0),
});
const L = D.lbo, y1 = L.run.rows[0];
const at38 = DL.lbo({ ...specOf(), ev: evAt(DEAL.offer) });
const allEq = DL.lbo({ ...specOf({ tl: 0, nt: 0 }), ev: L.ev });
// the analysts' plan (case MORROW_FORECAST from the LTM revenue), bought with no debt
const consPlan = (() => { let rev = rev0; const F = MORROW_FORECAST; return F.growth.map((g) => { const r = rev * (1 + g); const row = { revenue: r, ebitda: r * (F.ebitMargin + F.daShare), da: F.daShare * r, capex: F.capexShare * r, dNwc: F.nwcShare * (r - rev) }; rev = r; return row; }); })();
const consAllEq = DL.lbo({ ...specOf({ tl: 0, nt: 0 }), plan: consPlan, ev: L.ev });
const gapLev = L.irr - L.consensus.irr, gapUnlev = allEq.irr - consAllEq.irr;
const tl5 = 5 * e0, nt2 = 2 * e0, int5 = LBO.tranches[0].rate * tl5 + LBO.tranches[1].rate * nt2;

export const widgets = {
  'lb-returns': {
    type: 'formula', title: 'Ironbridge’s returns on Morrow & Pike',
    intro: `Starts at Ironbridge Capital’s proposal (fictional): $${f2(LBO.proposal)} a share, a ${f1(LBO.tranches[0].multiple)}× term loan and ${f1(LBO.tranches[1].multiple)}× notes on LTM EBITDA of $${f1(e0)} million, its full margin plan and an exit at ${f1(LBO.exitMultiple)}× EBITDA after five years.`,
    inputs: [
      { id: 'price', label: 'Price per share', min: 28, max: 40, step: 0.25, value: LBO.proposal, fmt: 'money' },
      { id: 'tl', label: 'Term loan (× LTM EBITDA)', min: 0, max: 5, step: 0.25, value: LBO.tranches[0].multiple, fmt: 'num' },
      { id: 'nt', label: 'Senior notes (× LTM EBITDA)', min: 0, max: 3, step: 0.25, value: LBO.tranches[1].multiple, fmt: 'num' },
      { id: 'exit', label: 'Exit multiple (× EBITDA)', min: 8, max: 14, step: 0.5, value: LBO.exitMultiple, fmt: 'num' },
      { id: 's', label: 'Share of Ironbridge’s margin plan achieved', min: 0, max: 100, step: 10, value: 100, fmt: 'pct' },
    ],
    compute: (v) => {
      const spec = specOf({ tl: v.tl, nt: v.nt, exit: v.exit, s: v.s / 100 });
      const ev = evAt(v.price), r = DL.lbo({ ...spec, ev });
      const shortfall = r.rows.some((x) => x.shortfall);
      const exits = [8, 9, 10, 11, 12, 13, 14];
      const irrAt = (m) => DL.lbo({ ...spec, exitMultiple: m, ev }).irr * 100;
      return {
        headline: { label: 'Ironbridge’s IRR', value: r.equityOut > 0 ? `${pc(r.irr)}%` : 'equity wiped out' },
        rows: [
          ['Enterprise value and entry multiple', `$${f1(ev)}m, ${f2(r.entryMultiple)}× LTM EBITDA`],
          ['Debt raised', `$${f1(r.debt0)}m (${f2(r.debt0 / e0)}× EBITDA)`],
          ['Sponsor’s equity in (share of uses)', `$${f1(r.equityIn)}m (${pc(r.equityIn / r.uses.total)}%)`],
          ['Exit EBITDA and debt outstanding', `$${f1(r.exitEbitda)}m; $${f1(r.exitDebt)}m`],
          ['Equity out and MOIC', `$${f1(r.equityOut)}m; ${f2(r.moic)}×`],
          ['Year-1 interest cover (EBITDA ÷ interest)', r.rows[0].interestTotal > 0 ? `${f2(r.rows[0].coverage)}×` : 'no interest'],
          ['Gain from EBITDA growth / multiple / debt paydown / fees', `$${f1(r.attribution.ebitdaGrowth)}m / $${f1(r.attribution.multiple)}m / $${f1(r.attribution.deleveraging)}m / −$${f1(-r.attribution.fees)}m`],
        ],
        note: shortfall ? 'In at least one year the cash flow cannot pay the scheduled amortisation: the company would have to draw on a revolver or breach its loan terms. This much debt is too much for this plan.'
          : r.irr >= LBO.targetIrr ? `The deal clears Ironbridge’s ${pc(LBO.targetIrr, 0)}% hurdle. Check how much of the gain comes from the exit multiple and the margin plan, the two things Ironbridge controls least.`
            : `Below Ironbridge’s ${pc(LBO.targetIrr, 0)}% hurdle: at these settings it should not pay this price.`,
        chart: { kind: 'line', x: { label: 'Exit multiple (× EBITDA)', values: exits },
          series: [{ name: 'IRR (%)', values: exits.map((m) => r1(irrAt(m))) }, { name: `Hurdle ${pc(LBO.targetIrr, 0)}%`, values: exits.map(() => LBO.targetIrr * 100) }],
          y: { label: 'IRR (%)', format: 'num' } },
      };
    },
  },
  'lb-maxprice': {
    type: 'formula', title: 'The most Ironbridge can pay',
    intro: `Solve the model backwards for the price that gives exactly the target IRR, with Ironbridge’s financing (${f1(L.leverage0)}× LTM EBITDA). Harbour Street’s synergies let it pay up to $${f2(D.deal.strategicMax)} a share (the M&A lesson; fictional).`,
    inputs: [
      { id: 'irr', label: 'Target IRR', min: 10, max: 30, step: 0.5, value: LBO.targetIrr * 100, fmt: 'pct' },
      { id: 'exit', label: 'Exit multiple (× EBITDA)', min: 8, max: 14, step: 0.5, value: LBO.exitMultiple, fmt: 'num' },
      { id: 's', label: 'Share of Ironbridge’s margin plan achieved', min: 0, max: 100, step: 10, value: 100, fmt: 'pct' },
    ],
    compute: (v) => {
      const spec = specOf({ exit: v.exit, s: v.s / 100 });
      const maxAt = (t) => { const m = DL.maxEntryForIrr({ ...spec, targetIrr: t }); return Number.isFinite(m.ev) ? { ...m, perShare: perShareOf(m.ev) } : null; };
      const m = maxAt(v.irr / 100);
      if (!m) return { headline: { label: 'Maximum price per share', value: 'no solution' }, rows: [], note: 'No entry multiple up to 40× gives this IRR.', error: 'No entry price gives this IRR with these settings.' };
      const targets = [10, 12.5, 15, 17.5, 20, 22.5, 25, 27.5, 30];
      return {
        headline: { label: 'Maximum price per share', value: `$${f2(m.perShare)}` },
        rows: [
          ['Entry multiple (× LTM EBITDA)', `${f2(m.entryMultiple)}×`],
          ['Enterprise value', `$${f1(m.ev)}m`],
          [`Premium to the undisturbed $${f2(MORROW.undisturbed.price)}`, `${pc(m.perShare / MORROW.undisturbed.price - 1)}%`],
          [`Against Ironbridge’s $${f2(LBO.proposal)} proposal`, `${m.perShare >= LBO.proposal ? '+' : '−'}$${f2(Math.abs(m.perShare - LBO.proposal))}`],
          ['Against Harbour Street’s maximum', `${m.perShare >= D.deal.strategicMax ? '+' : '−'}$${f2(Math.abs(m.perShare - D.deal.strategicMax))}`],
          [`Against Harbour Street’s $${f2(DEAL.offer)} offer`, `${m.perShare >= DEAL.offer ? '+' : '−'}$${f2(Math.abs(m.perShare - DEAL.offer))}`],
        ],
        note: m.perShare > D.deal.strategicMax ? 'At this hurdle and plan the financial buyer could outbid the strategic buyer’s synergy-justified maximum: a lower required return, or a richer plan, does the work of synergies.'
          : 'Below Harbour Street’s maximum: without synergies, the financial buyer cannot match the strategic buyer at this hurdle.',
        chart: { kind: 'line', x: { label: 'Target IRR (%)', values: targets },
          series: [{ name: 'Ironbridge’s maximum ($ a share)', values: targets.map((t) => { const x = maxAt(t / 100); return x ? r2(x.perShare) : null; }) }, { name: 'Harbour Street’s maximum', values: targets.map(() => r2(D.deal.strategicMax)) }],
          y: { label: '$ a share', format: 'num' } },
      };
    },
  },
};

export const guided = [
  {
    id: 'f10-lb-g1', type: 'num', kind: 'numerical',
    prompt: 'A private-equity firm agrees to buy a regional hotel group (fictional) for an enterprise value of $600 million, 10 times its EBITDA of $60 million. Lenders provide 5.5 times EBITDA of debt. Fees are 2% of the enterprise value and 3% of the debt, and $10 million of cash must be left in the business. How much equity must the sponsor invest ($ millions)?',
    answer: 301.9, check: () => 600 + 0.02 * 600 + 0.03 * 5.5 * 60 + 10 - 5.5 * 60, unit: '$m', places: 1, tol: 0.05,
    wrong: [{ value: 270, say: 'That is the price less the debt. The fees and the minimum cash are uses too, and the sponsor funds them.' }, { value: 291.9, say: 'Close: the $10 million of minimum cash is also a use that must be funded.' }],
    hints: ['List the uses: price, both fees, cash. The sources are the debt and the equity.', 'Debt = 5.5 × 60 = 330. Uses = 600 + 12 + 9.9 + 10.'],
    solution: 'Debt = 5.5 × $60m = $330m. Uses = $600m + 2% × $600m ($12m) + 3% × $330m ($9.9m) + $10m = $631.9m. Equity = $631.9m − $330m = $301.9m.',
  },
  {
    id: 'f10-lb-g2', type: 'steps', kind: 'numerical',
    prompt: 'A buyout of a packaging company (fictional) has a $300 million term loan at 8% (1% scheduled amortisation, with a 100% cash sweep) and $100 million of notes at 10%. In year 1, EBITDA is $80 million, depreciation $20 million, capital spending $22 million and the increase in working capital $3 million. Tax is 25% of EBIT less interest; interest is on opening balances, and the minimum cash is already in place.',
    steps: [
      { id: 'f10-lb-g2a', type: 'num', kind: 'numerical', prompt: 'What is the year-1 interest ($ millions)?', answer: 34, check: () => 0.08 * 300 + 0.10 * 100, unit: '$m', places: 1, tol: 0.05, hints: ['Each rate times the opening balance.'] },
      { id: 'f10-lb-g2b', type: 'num', kind: 'numerical', prompt: 'What tax is paid ($ millions)?', answer: 6.5, check: () => 0.25 * (80 - 20 - 34), unit: '$m', places: 1, tol: 0.05, wrong: [{ value: 11.5, say: 'Interest is deductible: tax is on EBIT less interest, 60 − 34 = 26.' }, { value: 15, say: 'That taxes EBIT before interest and depreciation is ignored too. Taxable income is 80 − 20 − 34.' }], hints: ['EBIT = EBITDA − depreciation; taxable = EBIT − interest.'] },
      { id: 'f10-lb-g2c', type: 'num', kind: 'numerical', prompt: 'What free cash flow is available to repay debt ($ millions)?', answer: 14.5, check: () => 80 - 34 - 6.5 - 22 - 3, unit: '$m', places: 1, tol: 0.05, wrong: [{ value: 34.5, say: 'That adds depreciation back to EBITDA, which already excludes it. Start from EBITDA and subtract interest, tax, capital spending and the increase in working capital.' }, { value: -5.5, say: 'Depreciation is not a cash cost: it reduces tax, but it is not subtracted again from EBITDA.' }], hints: ['EBITDA − interest − tax − capex − ΔNWC.'] },
      { id: 'f10-lb-g2d', type: 'num', kind: 'numerical', prompt: 'What is the term loan’s balance at the end of year 1 ($ millions)?', answer: 285.5, check: () => 300 - (80 - 34 - 6.5 - 22 - 3), unit: '$m', places: 1, tol: 0.05, wrong: [{ value: 297, say: 'That repays only the scheduled 1%. The sweep sends the remaining $11.5m to the term loan too.' }], hints: ['Scheduled $3m, then the sweep takes the rest of the free cash flow.'] },
    ],
    solution: 'Interest 0.08 × 300 + 0.10 × 100 = $34m. Tax 25% × (80 − 20 − 34) = $6.5m. FCF 80 − 34 − 6.5 − 22 − 3 = $14.5m: $3m scheduled amortisation and an $11.5m sweep. Term loan 300 − 14.5 = $285.5m; the notes stay at $100m.',
  },
  {
    id: 'f10-lb-g3', type: 'num', kind: 'numerical',
    prompt: 'A sponsor invests $250 million of equity and, five years later, sells its stake for $600 million. There are no other flows. What is its IRR (% a year)?',
    answer: 19.14, check: () => ((600 / 250) ** (1 / 5) - 1) * 100, unit: '%', places: 2, tol: 0.01,
    wrong: [{ value: 28, say: 'That divides the 140% gain by five years, ignoring compounding. IRR = MOIC^(1/5) − 1.' }, { value: 140, say: 'That is the total gain, not a yearly rate.' }],
    hints: ['First the multiple: 600 ÷ 250.', 'IRR = 2.4^(1/5) − 1.'],
    solution: 'MOIC = 600 ÷ 250 = 2.4. IRR = 2.4^(0.2) − 1 = 1.1914 − 1 = 19.14% a year.',
  },
  {
    id: 'f10-lb-g4', type: 'num', kind: 'numerical',
    prompt: 'A sponsor bought a company at 8 times EBITDA of $50 million and sells it four years later at 9 times EBITDA of $70 million. Net debt fell from $250 million to $150 million, and fees at entry were $10 million. In the standard attribution, how much of the gain comes from the change in multiple ($ millions)?',
    answer: 70, check: () => (9 - 8) * 70, unit: '$m', places: 0, tol: 0.5,
    wrong: [{ value: 50, say: 'The multiple change is applied to the exit EBITDA, $70m, not the entry EBITDA.' }, { value: 160, say: 'That is the EBITDA growth: (70 − 50) × 8.' }],
    hints: ['Multiple change × exit EBITDA.', '(9 − 8) × 70.'],
    solution: 'Multiple change: (9 − 8) × $70m = $70m. The rest: EBITDA growth (70 − 50) × 8 = $160m; debt paydown $100m; fees −$10m. Total $320m, which equals equity out (630 − 150 = $480m) less equity in (400 + 10 − 250 = $160m).',
  },
];

export const independent = [
  {
    id: 'f10-lb-i1', type: 'num', kind: 'numerical',
    prompt: 'A sponsor expects its equity in a dental-clinic group (fictional) to be worth $900 million in five years and wants a 20% IRR. It can borrow $400 million, and fees will be $20 million (no minimum cash). What is the highest enterprise value it can pay ($ millions)?',
    answer: 741.69, check: () => 900 / 1.2 ** 5 + 400 - 20, unit: '$m', places: 2, tol: 0.05,
    wrong: [{ value: 761.69, say: 'Fees are a use: they come out of what is left for the price, so subtract them.' }, { value: 830, say: 'That discounts at simple interest (900 ÷ 2). Compound: 900 ÷ 1.2⁵ = 361.69.' }],
    solution: 'Most equity in = 900 ÷ 1.2⁵ = $361.69m. Uses = EV + fees = equity + debt, so EV = 361.69 + 400 − 20 = $741.69m.',
  },
  {
    id: 'f10-lb-i2', type: 'num', kind: 'numerical',
    prompt: 'A sponsor put $200 million into a buyout and sells after four years at an enterprise value of $700 million, when the company has $260 million of debt and $10 million of cash. What is the IRR (% a year)?',
    answer: 22.47, check: () => (((700 - 260 + 10) / 200) ** (1 / 4) - 1) * 100, unit: '%', places: 2, tol: 0.01,
    wrong: [{ value: 31.25, say: 'That spreads the 125% gain evenly over four years. IRR = 2.25^(1/4) − 1.' }, { value: 21.79, say: 'Cash at the exit belongs to the equity: equity out is 700 − 260 + 10 = $450m, not $440m.' }],
    solution: 'Equity out = 700 − 260 + 10 = $450m. MOIC = 2.25. IRR = 2.25^(0.25) − 1 = 22.47%.',
  },
  {
    id: 'f10-lb-i3', type: 'classify', kind: 'conceptual',
    prompt: 'In the standard attribution of a buyout’s gain, where does each item show up?',
    items: ['Cost savings raise the EBITDA margin from 15% to 17%', 'The company is sold at 11 times EBITDA after being bought at 9 times', 'Each year’s spare cash repays part of the term loan', 'New stores add 20% to revenue at the same margin', 'Advisers are paid 2% of the price at closing'],
    categories: ['EBITDA growth', 'Multiple change', 'Debt paydown', 'Reduces the gain'],
    answer: [0, 1, 2, 0, 3],
    feedback: { 0: 'Higher margins raise EBITDA, valued at the entry multiple.', 2: 'Repaying debt from cash flow lowers net debt, which goes to the equity.', 3: 'Revenue growth at the same margin raises EBITDA too.', 4: 'Fees are paid by the equity and never come back.' },
    solution: 'Margin and revenue gains are EBITDA growth; selling at a higher multiple is the multiple change; repaying debt is the paydown; fees reduce the gain.',
  },
  {
    id: 'f10-lb-i4', type: 'mc', kind: 'applied',
    prompt: `At $${f2(LBO.proposal)} a share Ironbridge’s IRR is ${pc(L.irr)}% on its own plan and ${pc(L.consensus.irr)}% on the analysts’ plan. With no debt the same two plans would return ${pc(allEq.irr)}% and ${pc(consAllEq.irr)}%. What do the four numbers show?`,
    options: ['Leverage widens the gap between a good and a poor outcome', 'Leverage makes the outcome less dependent on the operating plan', 'Debt adds the same value whatever the plan turns out to be', 'The analysts’ plan is wrong, because it gives a lower IRR'],
    answer: 0,
    feedback: { 1: `The opposite: with debt the gap between the plans is ${pc(gapLev)} points, without it ${pc(gapUnlev)}.`, 2: 'The levered IRR rises more on the good plan and falls more on the poor one; risk, not a fixed gain.', 3: 'A lower IRR says nothing about which plan is right; the analysts’ plan is a cautious test of Ironbridge’s.' },
    solution: `Levered: ${pc(L.irr)}% against ${pc(L.consensus.irr)}%, a gap of ${pc(L.irr - L.consensus.irr)} points. Unlevered: ${pc(allEq.irr)}% against ${pc(consAllEq.irr)}%, a gap of ${pc(gapUnlev)} points. Debt magnifies the equity’s exposure to the plan in both directions.`,
  },
  {
    id: 'f10-lb-i5', type: 'num', kind: 'numerical',
    prompt: `Suppose Ironbridge raised its term loan to 5.0 times LTM EBITDA of $${f1(e0)} million (at ${pc(LBO.tranches[0].rate, 2)}%) and kept the notes at 2.0 times (${pc(LBO.tranches[1].rate, 2)}%). With year-1 EBITDA of $${f2(y1.ebitda)} million, what would year-1 interest cover (EBITDA ÷ interest) be (times, 2 decimals)?`,
    answer: r2(y1.ebitda / int5), check: () => y1.ebitda / (0.0825 * 5 * 132 + 0.0925 * 2 * 132), unit: '×', places: 2, tol: 0.01,
    wrong: [{ value: r2(y1.coverage), say: 'That is the cover with the proposed 4.0× term loan. Recompute the interest on a $660m term loan.' }],
    solution: `Term loan 5.0 × $${f1(e0)}m = $${f1(tl5)}m, interest ${pc(LBO.tranches[0].rate, 2)}% × ${f1(tl5)} = $${f2(LBO.tranches[0].rate * tl5)}m; notes $${f1(nt2)}m × ${pc(LBO.tranches[1].rate, 2)}% = $${f2(LBO.tranches[1].rate * nt2)}m. Interest $${f2(int5)}m. Cover = $${f2(y1.ebitda)}m ÷ $${f2(int5)}m = ${f2(y1.ebitda / int5)} times, against ${f2(y1.coverage)} with the proposed financing.`,
  },
];

export const check = [
  {
    id: 'f10-lb-k1', type: 'mc', kind: 'conceptual',
    prompt: `Harbour Street can justify paying up to $${f2(D.deal.strategicMax)} a share for Morrow & Pike; at its ${pc(LBO.targetIrr, 0)}% hurdle Ironbridge can pay about $${f2(L.max.perShare)}. What best explains the gap?`,
    options: ['Harbour Street’s synergies, which a financial buyer lacks', 'Harbour Street pays lower tax on Morrow & Pike’s profits', 'Private-equity firms cannot borrow against a target’s EBITDA', 'Strategic buyers never pay fees to advisers or lenders'],
    answer: 0,
    feedback: { 1: `Both pay the same ${pc(TAX, 0)}% tax in the case; the buyout even saves more tax through its interest.`, 2: `Borrowing against EBITDA is exactly how a buyout is financed: ${f1(L.leverage0)}× here.`, 3: `Harbour Street’s maximum allows for its $${f0(DEAL.fees)}m of fees.` },
    solution: 'A strategic buyer can add the present value of synergies to the standalone value. A financial buyer has none and must earn its hurdle from the plan, leverage and the exit. The yardsticks differ too: Ironbridge’s 20% is a target IRR on levered equity, well above Morrow & Pike’s cost of capital, which is what Harbour Street discounts at.',
  },
  {
    id: 'f10-lb-k2', type: 'num', kind: 'numerical',
    prompt: `Ironbridge invests $${f1(L.equityIn)} million. After five years, exit EBITDA is $${f1(L.run.exitEbitda)} million, debt outstanding $${f1(L.run.exitDebt)} million and cash $${f1(L.run.exitCash)} million. If it sells at 10 times EBITDA instead of 11, what is its IRR (% a year)?`,
    answer: r2((((10 * L.run.exitEbitda - L.run.exitDebt + L.run.exitCash) / L.equityIn) ** 0.2 - 1) * 100),
    check: () => (((10 * L.run.exitEbitda - L.run.exitDebt + L.run.exitCash) / L.equityIn) ** (1 / 5) - 1) * 100, unit: '%', places: 2, tol: 0.05,
    wrong: [{ value: r2(L.irr * 100), say: 'That is the IRR at 11 times. Recompute the equity out at 10 times EBITDA.' }, { value: r2((((10 * L.run.exitEbitda - L.run.exitDebt) / L.equityIn) ** 0.2 - 1) * 100), say: 'The cash at the exit belongs to the equity: add it back.' }],
    solution: `Equity out = 10 × ${f1(L.run.exitEbitda)} − ${f1(L.run.exitDebt)} + ${f1(L.run.exitCash)} = $${f1(10 * L.run.exitEbitda - L.run.exitDebt + L.run.exitCash)}m. MOIC = ${f2((10 * L.run.exitEbitda - L.run.exitDebt + L.run.exitCash) / L.equityIn)}; IRR = MOIC^(1/5) − 1 = ${f2((((10 * L.run.exitEbitda - L.run.exitDebt + L.run.exitCash) / L.equityIn) ** 0.2 - 1) * 100)}%. One turn of exit multiple costs about three points of IRR.`,
  },
  {
    id: 'f10-lb-k3', type: 'num', kind: 'numerical',
    prompt: 'A sponsor buys a software reseller (fictional) at 9 times EBITDA of $50 million, financed with 5 times EBITDA of debt. Fees are 2.5% of the enterprise value and 2% of the debt, and $5 million of cash stays in the business. How much equity does the sponsor invest ($ millions)?',
    answer: 221.25, check: () => 9 * 50 * 1.025 + 0.02 * 250 + 5 - 250, unit: '$m', places: 2, tol: 0.05,
    wrong: [{ value: 200, say: 'Price less debt leaves out the fees and the cash, which the equity also funds.' }, { value: 216.25, say: 'Include the $5m of minimum cash among the uses.' }],
    solution: 'EV = 9 × 50 = $450m; debt = $250m. Uses = 450 + 11.25 + 5 + 5 = $471.25m. Equity = 471.25 − 250 = $221.25m.',
  },
  {
    id: 'f10-lb-k4', type: 'mc', kind: 'applied',
    prompt: `If Ironbridge matched Harbour Street’s $${f2(DEAL.offer)}, its model gives an IRR of ${pc(at38.irr)}% (MOIC ${f2(at38.moic)}) against its ${pc(LBO.targetIrr, 0)}% hurdle. What should its investment committee do?`,
    options: ['Decline to raise the bid above its walk-away price', 'Match the offer and assume an exit multiple of 13 times', `Match the offer, since a ${pc(at38.irr)}% return beats the cost of debt`, 'Raise the bid to $40 to be sure of winning the auction'],
    answer: 0,
    feedback: { 1: 'Assuming a higher exit multiple to justify the price is the classic way to fool a model; it adds risk, not value.', 2: `The equity of a highly levered company must earn more than the debt; ${pc(LBO.targetIrr, 0)}% is the return Ironbridge’s investors require for that risk.`, 3: 'Winning by overpaying transfers value to the selling shareholders.' },
    solution: `At $${f2(DEAL.offer)} the IRR is ${pc(at38.irr)}%, well below ${pc(LBO.targetIrr, 0)}%. Its maximum at ${pc(LBO.targetIrr, 0)}% is about $${f2(L.max.perShare)}. A sponsor that pays a strategic buyer’s price without the synergies gives its investors a poor return.`,
  },
  {
    id: 'f10-lb-k5', type: 'num', kind: 'numerical',
    prompt: 'Just after a buyout closes, a company has $310 million of debt and $10 million of cash. At the exit it has $180 million of debt and $25 million of cash. How much does debt paydown contribute to the sponsor’s gain ($ millions)?',
    answer: 145, check: () => (310 - 10) - (180 - 25), unit: '$m', places: 0, tol: 0.5,
    wrong: [{ value: 130, say: 'That compares debt only. The contribution is the fall in net debt: cash built up also belongs to the equity.' }, { value: 115, say: 'Cash is subtracted from debt, not added: net debt is 310 − 10 = $300m at entry and 180 − 25 = $155m at the exit.' }],
    solution: 'Net debt fell from 310 − 10 = $300m to 180 − 25 = $155m: a $145m contribution.',
  },
  {
    id: 'f10-lb-k6', type: 'mc', kind: 'conceptual',
    prompt: 'Why does a buyout model sweep spare cash into the senior term loan rather than the notes?',
    options: ['The loan can be prepaid at par, while the notes are usually protected from early call', 'The notes are secured, so repaying them first releases the collateral', 'Repaying the notes would raise the tax the company pays on its profits', 'Notes holders are paid only after the shareholders, so they can wait'],
    answer: 0,
    feedback: { 1: 'In Ironbridge’s structure the term loan is the secured layer; the notes are unsecured.', 2: 'Any repayment lowers interest and so raises tax slightly; that is not why the order is chosen.', 3: 'Noteholders rank ahead of shareholders.' },
    solution: 'Loan agreements allow (and usually require) prepayment of the term loan; bonds normally carry call protection or a call premium (F09). The order follows the contracts, even though here the loan is the cheaper debt.',
  },
];
