// project.js — F10 applied project: the bid for Brightcup. On 30 June 2029 Brightcup's independent committee receives
// Calder Ridge Partners' approach to take it private at $45.75 a share (case.js BID). The student values Brightcup on
// its own with an FCFF DCF and tests its terminal value, cross-checks it against the peers' multiples, works out what a
// strategic buyer could pay for the synergies in the case and what Calder Ridge can pay for its 20% target IRR once the
// notes' change-of-control put is honoured, and writes the committee a memo that also tells Hollis Avery what his 1,000
// shares would fetch. Every figure is computed below from case.js (BRIGHTCUP_2029, BID, BID_DERIVED, the peer table)
// and the engine, and checked by `verify`. The stage tools are built here on the engine, not taken from the lessons.
// Defined here (fictional, consistent with the case): Brightcup is incorporated in Delaware; the cash-flow-sweep and
// downside plans are the case's own forecast; "go-shop" is explained in the memo stage.
import { BRIGHTCUP_2029 as BC, BID, BID_DERIVED as BD, MARKET, TAX, PEERS, DERIVED as D } from './case.js?v=50';
import * as DL from '../../../core/deals.js?v=50';

const n = (x, d = 0) => x.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const usd = (x, d = 1) => `${x < 0 ? '−' : ''}$${n(Math.abs(x), d)}`;
const pc = (x, d = 1) => (x * 100).toFixed(d);
const f1 = (x) => x.toFixed(1), f2 = (x) => x.toFixed(2);

// ——— the facts the student is given
const F = BC.forecast, Y = BC.fy2028, BAL = BC.balance, L = BID.lbo, S = BID.strategic;
const claims = BAL.debt - BAL.cash;                                       // $590 million
const und = BC.undisturbed.price, offer = BID.offer;
const perShare = (equity) => DL.perShareValue({ equity, shares: BC.shares, options: BC.options }).perShare;
const evAtPrice = (p) => p * DL.dilutedShares({ price: p, shares: BC.shares, options: BC.options }) + claims;

// ——— stage 1: standalone DCF
const KE = BD.ke, DV = BC.targetDE / (1 + BC.targetDE), WACC = BD.wacc;
const waccPreTaxDebt = (1 - DV) * KE + DV * BC.kd, waccDeWeights = (1 - BC.targetDE) * KE + BC.targetDE * BC.kd * (1 - TAX);
const FC = BD.forecast, F29 = FC[0], F33 = FC.at(-1);
const fcff29NoTax = F29.ebit + F29.da - F29.capex - F29.dNwc;
const fcff29NwcLevel = F29.fcff + F29.dNwc - F.nwcShare * F29.revenue;
const TV = BD.tv, DCF = BD.dcf, EV = BD.ev, EQ = EV - claims, STANDALONE = BD.standalone;
const basicPer = EQ / BC.shares;
const fullYear = DL.dcf({ flows: FC.map((r) => r.fcff), rate: WACC, tv: TV });
const fullYearPer = perShare(fullYear.value - claims);
const RR33 = 1 - F33.fcff / F33.nopat, RONIC_IMPLIED = F.terminalGrowth / RR33;
const ROIC = PEERS.find((p) => p.id === 'brightcup').roic;
const dcfWithTv = (tv, rate = WACC) => DL.dcf({ flows: FC.map((r) => r.fcff), rate, tv, offset: 0.5 });
const tvDriver = (ronic, g = F.terminalGrowth, rate = WACC) => DL.valueDriverTV({ nopat1: F33.nopat * (1 + g), g, ronic, r: rate });
const VD = dcfWithTv(tvDriver(ROIC)), VD_PER = perShare(VD.value - claims);
const VD_WACC_PER = perShare(dcfWithTv(tvDriver(WACC)).value - claims);
const TV_EBITDA = TV / F33.ebitda;

// ——— stage 2: multiples (the peer table's adjusted FY2028 EV/EBITDA; Brightcup left out of its own peer set)
const ROWS = D.peers.rows, OTHERS = ROWS.filter((r) => r.id !== 'brightcup');
const median = (a) => { const s = [...a].sort((x, y) => x - y), k = s.length; return k % 2 ? s[(k - 1) / 2] : (s[k / 2 - 1] + s[k / 2]) / 2; };
const MED9 = median(OTHERS.map((r) => r.evEbitda)), MED10 = BD.peerMedianEvEbitda;
const FIT9 = DL.regressMultiple(OTHERS, 'growth', 'evEbitda');
const BC_ROW = ROWS.find((r) => r.id === 'brightcup'), BC_G = BC_ROW.growth;
const FITTED = FIT9.predict(BC_G);
const atMultiple = (m, e = Y.ebitda) => perShare(m * e - claims);
const PER_MED9 = atMultiple(MED9), PER_MED10 = atMultiple(MED10), PER_MED9_LTM = atMultiple(MED9, BC.ltm.ebitda), PER_FIT = atMultiple(FITTED);
const EV_OFFER = BD.evAtOffer, OFFER_FY = EV_OFFER / Y.ebitda, OFFER_LTM = BD.evEbitdaAtOffer;
const OFFER_FY_BASIC = (offer * BC.shares + claims) / Y.ebitda;
const EV_UND = evAtPrice(und), UND_FY = EV_UND / Y.ebitda;
const IRONBRIDGE_FY = D.lbo.entryMultipleFy2028, IRONBRIDGE_LTM = D.lbo.entryMultiple, HARBOUR_FY = D.deal.evEbitdaAtOffer;

// ——— stage 3: a strategic buyer
const synOf = ({ cost = S.cost, revenue = S.revenue, revenueRate = S.revenueRate, integration = S.integration[0] } = {}) =>
  DL.synergyNpv({ cost, revenue, margin: S.margin, phaseIn: S.phaseIn, integration: [integration], tax: TAX, rate: { cost: WACC, revenue: revenueRate }, g: S.g });
const SYN = synOf(), SYN_NPV = BD.synergyNpv;
const SYN_ALL_WACC = DL.synergyNpv({ cost: S.cost, revenue: S.revenue, margin: S.margin, phaseIn: S.phaseIn, integration: S.integration, tax: TAX, rate: WACC, g: S.g }).npv;
const STRAT_MAX = BD.strategicMax;
const STRAT_NO_OPTIONS = (EQ + SYN_NPV - S.fees) / BC.shares;
const STRAT_NO_FEES = perShare(EQ + SYN_NPV);
const STRAT_VD = perShare(VD.value - claims + SYN_NPV - S.fees);

// ——— stage 4: Calder Ridge's buyout
const PUT = BD.putPremium;
const planFrom = (P) => { let rev = BC.ltm.revenue; return P.growth.map((g, i) => { const r = rev * (1 + g), row = { revenue: r, ebitda: r * P.ebitdaMargin[i], da: P.daShare * r, capex: P.capexShare * r, dNwc: P.nwcShare * (r - rev) }; rev = r; return row; }); };
const CALDER_PLAN = planFrom(L.plan);
const STAND_PLAN = planFrom({ growth: F.growth, ebitdaMargin: F.ebitMargin.map((m) => m + F.daShare), daShare: F.daShare, capexShare: F.capexShare, nwcShare: F.nwcShare });
const SPEC = { ebitda0: BC.ltm.ebitda, fees: L.fees, otherUses: PUT, tranches: L.tranches, minCash: L.minCash, tax: TAX, exitYear: L.exitYear, exitMultiple: L.exitMultiple };
const LBO_OFFER = BD.lbo, IRR = BD.irrAtOffer, MOIC = BD.moicAtOffer;
const MAX = BD.maxLbo.perShare;
const maxPer = (spec) => { const m = DL.maxEntryForIrr({ ...SPEC, plan: CALDER_PLAN, targetIrr: L.targetIrr, ...spec }); return perShare(m.ev - claims); };
const MAX_NO_PUT = maxPer({ otherUses: 0 }), MAX_18 = maxPer({ targetIrr: 0.18 });
const IRR_STAND = DL.lbo({ ...SPEC, plan: STAND_PLAN, ev: EV_OFFER }).irr;
const MAX_STAND = maxPer({ plan: STAND_PLAN });
const IRR_EXIT10 = DL.lbo({ ...SPEC, plan: CALDER_PLAN, ev: EV_OFFER, exitMultiple: 10 }).irr;
const EQ_NO_FEES = EV_OFFER - LBO_OFFER.debt0, EQ_FEES_ONLY = EV_OFFER + LBO_OFFER.uses.transactionFees + LBO_OFFER.uses.financingFees - LBO_OFFER.debt0;
const NOTES_EXTRA_INTEREST = BAL.notes * (L.tranches[1].rate - 0.0625);
const HOLLIS = BD.hollis, HOLLIS_UND = BID.holding * und;

// ——— stage tools
const TOOLS = {
  standalone: {
    type: 'formula', title: 'Brightcup on its own: the DCF and its terminal value',
    intro: 'FCFF for 2029–2033 from the forecast, discounted from 30 June 2029 (each year’s cash flow at its year end, so 0.5, 1.5 … 4.5 years away). The terminal value is either the Gordon formula on 2033’s FCFF, as the forecast has it, or the value-driver formula with the return on new investment you set.',
    inputs: [
      { id: 'bp', label: 'Change in the WACC (basis points)', min: -100, max: 100, step: 25, value: 0, fmt: 'int' },
      { id: 'g', label: 'Terminal growth (% a year)', min: 1.5, max: 4, step: 0.25, value: 3, fmt: 'pct' },
      { id: 'driver', label: 'Terminal value (0 = Gordon on 2033 FCFF, 1 = value driver)', min: 0, max: 1, step: 1, value: 0, fmt: 'int' },
      { id: 'ronic', label: 'Return on new investment after 2033, for the value driver (%)', min: 8, max: 30, step: 0.5, value: 11.5, fmt: 'pct' },
    ],
    compute: (v) => {
      const rate = WACC + v.bp / 1e4, g = v.g / 100;
      const tv = v.driver ? tvDriver(v.ronic / 100, g, rate) : DL.gordonTV({ cf1: F33.fcff * (1 + g), r: rate, g });
      const d = dcfWithTv(tv, rate), per = perShare(d.value - claims);
      const reinvest = v.driver ? g / (v.ronic / 100) : 1 - F33.fcff / F33.nopat;
      return {
        headline: { label: 'Standalone value per share', value: `$${f2(per)}` },
        rows: [['WACC', `${pc(rate, 2)}%`], ['Present value of FCFF 2029–2033', usd(d.sumPv)], ['Terminal value at the end of 2033', usd(tv)], ['Its present value', usd(d.pvTv)],
          ['Enterprise value', usd(d.value)], ['Terminal value’s share', `${pc(d.tvShare)}%`], ['Terminal value ÷ 2033 EBITDA', `${f2(tv / F33.ebitda)}×`],
          ['Share of NOPAT reinvested after 2033', `${pc(reinvest)}%`], ['Return on new investment this implies', `${pc(g / reinvest)}%`],
          ['Equity (less $590 million of net debt)', usd(d.value - claims)], ['Against the undisturbed $41.20 and the $45.75 offer', `${per >= und ? '+' : '−'}$${f2(Math.abs(per - und))} / ${per >= offer ? '+' : '−'}$${f2(Math.abs(per - offer))}`]],
        note: v.driver ? (v.ronic / 100 <= rate ? 'New investment earns no more than the WACC, so growth adds nothing: the value is what today’s business earns.' : 'Growth now costs the reinvestment it needs at the return you set.') : `The forecast reinvests only ${pc(1 - F33.fcff / F33.nopat)}% of NOPAT after 2033, which needs a high return on new investment to deliver ${pc(g, 2)}% growth.`,
        chart: { kind: 'bar', x: { label: 'Cash flow', values: [...FC.map((r) => `${r.year}`), 'Terminal'] },
          series: [{ name: 'Present value ($ million)', values: [...d.rows.map((r) => Math.round(r.pv * 10) / 10), Math.round(d.pvTv * 10) / 10] }], y: { label: '$ million', format: 'money' } },
      };
    },
  },
  multiples: {
    type: 'formula', title: 'Brightcup at the peers’ multiples',
    intro: 'Apply an EV/EBITDA multiple to Brightcup’s EBITDA, take off the $590 million of net debt and divide by the diluted shares. The rows show the yardsticks: the peers’ median and fitted line (FY2028, adjusted, from the case’s table, without Brightcup itself), Brightcup’s own undisturbed multiple, the offer, and the two bids for Morrow &amp; Pike.',
    inputs: [
      { id: 'm', label: 'EV/EBITDA applied (×)', min: 6, max: 13, step: 0.05, value: 9, fmt: 'num' },
      { id: 'ltm', label: 'EBITDA (0 = FY2028 $255 million, 1 = LTM to June 2029 $268 million)', min: 0, max: 1, step: 1, value: 0, fmt: 'int' },
    ],
    compute: (v) => {
      const e = v.ltm ? BC.ltm.ebitda : Y.ebitda, per = atMultiple(v.m, e);
      const yard = [['Nine peers’ median (FY2028)', MED9], ['Line fitted on growth, at Brightcup’s 8.7%', FITTED], ['Brightcup, undisturbed (FY2028)', UND_FY], ['Calder Ridge’s offer (FY2028)', OFFER_FY], ['Ironbridge for Morrow & Pike (FY2028)', IRONBRIDGE_FY], ['Harbour Street for Morrow & Pike (FY2028)', HARBOUR_FY]];
      return {
        headline: { label: 'Value per share', value: `$${f2(per)}` },
        rows: [['Enterprise value', usd(v.m * e)], ['Equity', usd(v.m * e - claims)], ...yard.map(([k, x]) => [k, `${f2(x)}×`]), ['Calder Ridge’s offer on LTM EBITDA', `${f2(OFFER_LTM)}×`]],
        note: v.ltm ? 'A trailing (LTM) multiple belongs with LTM EBITDA; the peers’ multiples in the table are on FY2028.' : 'The peers’ multiples are on FY2028 EBITDA, so apply them to Brightcup’s FY2028 EBITDA.',
        chart: { kind: 'bar', x: { label: 'Yardstick', values: yard.map(([k]) => k) }, series: [{ name: 'EV/EBITDA (×)', values: yard.map(([, x]) => Math.round(x * 100) / 100) }], y: { label: '×', format: 'num' } },
      };
    },
  },
  strategic: {
    type: 'formula', title: 'What a strategic buyer could pay',
    intro: 'The case’s strategic buyer: cost savings phased in half in year 1 and fully from year 2, extra sales at a 25% margin from year 2, both growing 2% a year, a one-off integration cost in year 1, all taxed at 25%. Savings and integration are discounted at Brightcup’s WACC, extra sales at the rate you set. The buyer’s fees are $30 million.',
    inputs: [
      { id: 'cost', label: 'Cost savings at full run rate ($ million a year, before tax)', min: 0, max: 40, step: 2, value: 22, fmt: 'money' },
      { id: 'rev', label: 'Extra sales at full run rate ($ million a year)', min: 0, max: 80, step: 5, value: 40, fmt: 'money' },
      { id: 'rate', label: 'Discount rate for the extra sales (%)', min: 8, max: 15, step: 0.5, value: 11, fmt: 'pct' },
      { id: 'integ', label: 'Integration cost in year 1 ($ million, before tax)', min: 0, max: 70, step: 5, value: 35, fmt: 'money' },
      { id: 'base', label: 'Standalone value (0 = the forecast DCF, 1 = value driver at the 11.5% ROIC)', min: 0, max: 1, step: 1, value: 0, fmt: 'int' },
    ],
    compute: (v) => {
      const s = synOf({ cost: v.cost, revenue: v.rev, revenueRate: v.rate / 100, integration: v.integ });
      const eq = (v.base ? VD.value : EV) - claims, per = perShare(eq + s.npv - S.fees);
      return {
        headline: { label: 'Most a strategic buyer could pay per share', value: `$${f2(per)}` },
        rows: [['Present value of the cost savings', usd(s.pvCost)], ['Present value of the extra sales', usd(s.pvRevenue)], ['Present value of the integration cost', usd(-s.pvIntegration)],
          ['Net present value of the synergies', usd(s.npv)], ['Standalone equity', usd(eq)], ['Buyer’s fees', usd(-S.fees)], ['Against Calder Ridge’s $45.75', `${per >= offer ? '+' : '−'}$${f2(Math.abs(per - offer))}`]],
        note: per > offer ? 'A buyer who believes these synergies and this standalone value could outbid Calder Ridge and still create value for its own shareholders.' : 'On these assumptions a strategic buyer could not beat Calder Ridge’s offer without destroying value for its own shareholders.',
      };
    },
  },
  calder: {
    type: 'formula', title: 'Calder Ridge’s buyout',
    intro: 'Debt of 5.5× LTM EBITDA ($268 million): a term loan of 3.75× at 8.25%, 1% of the original amount repaid a year and the rest swept with spare cash, and notes of 1.75× at 9.25%. Fees are 2% of the enterprise value and 2.5% of the debt; $25 million of cash stays in the business. Interest is charged on each year’s opening balances. Brightcup’s existing debt is repaid at completion, the 6.25% notes through their change-of-control put at 101 if you include it.',
    inputs: [
      { id: 'price', label: 'Price per share ($)', min: 40, max: 50, step: 0.25, value: 45.75, fmt: 'money' },
      { id: 'exit', label: 'Exit multiple of year-5 EBITDA (×)', min: 9, max: 12, step: 0.25, value: 10.5, fmt: 'num' },
      { id: 'plan', label: 'Plan (0 = Calder Ridge’s, 1 = the standalone forecast’s margins and growth)', min: 0, max: 1, step: 1, value: 0, fmt: 'int' },
      { id: 'put', label: 'Pay the notes’ 1% change-of-control premium (0 = no, 1 = yes)', min: 0, max: 1, step: 1, value: 1, fmt: 'int' },
    ],
    compute: (v) => {
      const spec = { ...SPEC, plan: v.plan ? STAND_PLAN : CALDER_PLAN, exitMultiple: v.exit, otherUses: v.put ? PUT : 0 };
      const r = DL.lbo({ ...spec, ev: evAtPrice(v.price) });
      const mx = DL.maxEntryForIrr({ ...spec, targetIrr: L.targetIrr });
      const mxPer = Number.isFinite(mx.ev) ? perShare(mx.ev - claims) : NaN;
      const prices = Array.from({ length: 11 }, (_, i) => 40 + i);
      return {
        headline: { label: 'Calder Ridge’s IRR', value: `${pc(r.irr, 2)}%` },
        rows: [['Enterprise value', usd(r.ev)], ['… ÷ LTM EBITDA', `${f2(r.entryMultiple)}×`], ['Uses: fees, notes premium and cash on top', usd(r.uses.total - r.ev)], ['Debt raised', usd(r.debt0)], ['Calder Ridge’s equity', usd(r.equityIn)],
          ['Year-5 EBITDA', usd(r.exitEbitda)], ['Exit enterprise value', usd(r.exitEv)], ['Debt left at exit', usd(r.exitDebt)], ['Equity at exit', usd(r.equityOut)], ['Multiple of money', `${f2(r.moic)}×`],
          ['Year-1 net debt ÷ EBITDA', `${f2(r.rows[0].leverage)}×`], ['Year-1 EBITDA ÷ interest', `${f2(r.rows[0].coverage)}×`],
          ['Highest price for a 20% IRR', Number.isFinite(mxPer) ? `$${f2(mxPer)}` : 'none in range']],
        note: r.irr >= L.targetIrr ? 'At this price the buyout meets Calder Ridge’s 20% target IRR.' : 'At this price the buyout falls short of Calder Ridge’s 20% target IRR.',
        chart: { kind: 'line', x: { label: 'Price per share ($)', values: prices },
          series: [{ name: 'IRR (%)', values: prices.map((p) => Math.round(DL.lbo({ ...spec, ev: evAtPrice(p) }).irr * 1e4) / 100) }, { name: 'Target IRR (%)', values: prices.map(() => L.targetIrr * 100) }], y: { label: 'IRR (%)', format: 'num' } },
      };
    },
  },
};

const tableHtml = (head, rows) => `<table><thead><tr>${head.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`;

export default {
  title: 'The bid for Brightcup',
  brief: [
    { p: `It is 30 June 2029. Brightcup Coffee’s board has received an approach from Calder Ridge Partners, a private-equity consortium, to buy all its shares for $${f2(offer)} each in cash and take it private. Brightcup’s shares closed at $${f2(und)} the day before, unchanged since mid-May. Because two directors would stay on with Calder Ridge, the board has formed an independent committee to decide what to do, and you are its adviser. Brightcup is incorporated in Delaware, so once the board decides to sell for cash its duty is to get the best price reasonably available. Hollis Avery, who owns ${n(BID.holding)} shares, has also written to ask what he should expect.` },
    { p: `Brightcup in FY2028: revenue $${n(Y.revenue, 1)} million, EBITDA $${n(Y.ebitda, 1)} million, depreciation $${n(Y.da, 1)} million, EBIT $${n(Y.ebit, 1)} million. In the first half of 2029 it earned EBITDA of $${n(BC.h1[2029].ebitda, 1)} million on revenue of $${n(BC.h1[2029].revenue, 1)} million, against $${n(BC.h1[2028].ebitda, 1)} million on $${n(BC.h1[2028].revenue, 1)} million a year earlier. It has debt of $${n(BAL.debt)} million, including F09’s $${BAL.notes} million of 6.25% notes (holders may sell them back at 101 on a change of control), and cash of $${n(BAL.cash)} million; ${BC.shares} million shares; and employee options over ${BC.options[0].n} million shares at $${f2(BC.options[0].strike)} and ${BC.options[1].n} million at $${f2(BC.options[1].strike)}.` },
    { p: `The forecast (F06’s, rolled on a year): revenue growth of ${F.growth.map((g) => pc(g, 0)).join('%, ')}% for 2029–2033; EBIT margins of ${F.ebitMargin.map((m) => pc(m)).join('%, ')}%; depreciation ${pc(F.daShare, 0)}% and capital spending ${pc(F.capexShare, 0)}% of revenue; working capital ${pc(F.nwcShare)}% of the change in revenue; growth of ${pc(F.terminalGrowth, 0)}% a year after 2033. Cost of capital: beta ${f2(BC.beta)} at a target debt-to-equity ratio of ${f2(BC.targetDE)} (market values), the risk-free rate ${pc(MARKET.rf, 2)}%, a market risk premium of ${pc(MARKET.mrp)}%, a pre-tax cost of debt of ${pc(BC.kd, 2)}% (the notes’ yield) and tax of ${pc(TAX, 0)}%.` },
    { p: 'Brightcup, Calder Ridge, the strategic buyer and every figure here are fictional; the methods are the ones a committee’s advisers would use.' },
  ],
  deliverables: [
    'A standalone DCF of Brightcup per share on 30 June 2029, with its terminal value tested against the return on new investment it implies.',
    'A cross-check against the peers’ trading multiples and the recent transaction multiples, on a stated basis (FY2028 or LTM).',
    'The most a strategic buyer could pay with the synergies in the case.',
    'Calder Ridge’s IRR at $45.75, the most it can pay for a 20% IRR, and the cost of honouring the notes’ change-of-control put.',
    'A memo to the independent committee recommending a response, with a paragraph for Hollis Avery.',
  ],
  stages: [
    {
      id: 'standalone', title: 'Value Brightcup on its own',
      html: 'Start with what Brightcup is worth to its shareholders if nobody buys it: the standalone value the committee must not sell below. Build the WACC, the free cash flows to the firm for 2029–2033 and a terminal value, discount from 30 June 2029, and bridge to a value per diluted share. Then test the terminal value: it supplies most of the value, so ask what it assumes about new investment.',
      tool: { kind: 'widget', widget: TOOLS.standalone },
      items: [
        { id: 'f10-pj-1', type: 'num', kind: 'numerical',
          prompt: 'What is Brightcup’s WACC at its target capital structure (%, 2 decimals)?',
          answer: Math.round(WACC * 1e4) / 100, check: () => ((1 / 1.3) * (0.0483 + 1.05 * 0.055) + (0.3 / 1.3) * 0.0635 * 0.75) * 100, unit: '%', places: 2, tol: 0.01,
          wrong: [
            { value: Math.round(waccPreTaxDebt * 1e4) / 100, say: 'That uses the pre-tax cost of debt. Interest is deductible: use 6.35% × (1 − 25%).' },
            { value: Math.round(waccDeWeights * 1e4) / 100, say: 'That weights by 0.70 and 0.30. A debt-to-equity ratio of 0.30 means debt is 0.30 ÷ 1.30 of value.' },
          ],
          solution: `Cost of equity = ${pc(MARKET.rf, 2)}% + ${f2(BC.beta)} × ${pc(MARKET.mrp)}% = ${pc(KE, 3)}%. Weights: D/V = 0.30 ÷ 1.30 = ${pc(DV, 2)}%, E/V = ${pc(1 - DV, 2)}%. WACC = ${pc(1 - DV, 2)}% × ${pc(KE, 3)}% + ${pc(DV, 2)}% × ${pc(BC.kd, 2)}% × 0.75 = ${pc(WACC, 2)}%.` },
        { id: 'f10-pj-2', type: 'steps', kind: 'numerical',
          prompt: 'Build the forecast of free cash flow to the firm: FCFF = EBIT × (1 − tax) + depreciation − capital spending − increase in working capital.',
          steps: [
            { id: 'f10-pj-2a', type: 'num', kind: 'numerical', prompt: 'What is Brightcup’s FCFF for 2029 ($ million, 1 decimal)?',
              answer: Math.round(F29.fcff * 10) / 10, check: () => { const r = 1595 * 1.1; return 0.125 * r * 0.75 + 0.04 * r - 0.05 * r - 0.055 * (r - 1595); }, unit: '$ million', places: 1, tol: 0.1,
              wrong: [{ value: Math.round(fcff29NoTax * 10) / 10, say: 'Tax EBIT at 25% first: FCFF is computed as if the firm had no debt.' }, { value: Math.round(fcff29NwcLevel * 10) / 10, say: 'Working capital is 5.5% of the change in revenue, not of revenue itself.' }] },
            { id: 'f10-pj-2b', type: 'num', kind: 'numerical', prompt: 'What is its FCFF for 2033 ($ million, 1 decimal)?',
              answer: Math.round(F33.fcff * 10) / 10, check: () => { let r0 = 1595, r = r0; [0.10, 0.09, 0.07, 0.05, 0.04].forEach((g) => { r0 = r; r *= 1 + g; }); return 0.13 * r * 0.75 + 0.04 * r - 0.05 * r - 0.055 * (r - r0); }, unit: '$ million', places: 1, tol: 0.1,
              wrong: [{ value: Math.round(F33.fcff * (1 + F.terminalGrowth) * 10) / 10, say: 'That is 2034’s cash flow, the one the Gordon formula uses. The question asks for 2033.' }] },
          ],
          solution: `Revenue runs ${FC.map((r) => n(r.revenue, 1)).join(', ')}; FCFF ${FC.map((r) => n(r.fcff, 1)).join(', ')} ($ million, 2029–2033). In 2029: EBIT ${n(F29.ebit, 2)} × 0.75 + ${n(F29.da, 2)} − ${n(F29.capex, 2)} − ${n(F29.dNwc, 2)} = ${n(F29.fcff, 2)}.` },
        { id: 'f10-pj-3', type: 'num', kind: 'numerical',
          prompt: 'Value the business with the Gordon formula on 2033’s FCFF for the terminal value. Discount from 30 June 2029, treating each year’s FCFF as arriving at its year end (2029’s half a year away) and the terminal value at the end of 2033. Subtract the $590 million of net debt, and count the options that are in the money at the value per share you find. What is the standalone value per diluted share ($, 2 decimals)?',
          answer: Math.round(STANDALONE * 100) / 100, check: () => {
            let r0 = 1595, r = r0; const fl = []; [0.10, 0.09, 0.07, 0.05, 0.04].forEach((g, i) => { r0 = r; r *= 1 + g; const m = i ? 0.13 : 0.125; fl.push(m * r * 0.75 + 0.04 * r - 0.05 * r - 0.055 * (r - r0)); });
            const w = (1 / 1.3) * (0.0483 + 1.05 * 0.055) + (0.3 / 1.3) * 0.0635 * 0.75;
            const ev = fl.reduce((s, c, i) => s + c / (1 + w) ** (i + 0.5), 0) + fl[4] * 1.03 / (w - 0.03) / (1 + w) ** 4.5;
            return (ev - 590 + 1.5 * 36) / 51.5;
          }, unit: '$', places: 2, tol: 0.01,
          wrong: [
            { value: Math.round(basicPer * 100) / 100, say: 'That ignores the options. At about $44 the 1.5 million options at $36 will be exercised: price = (equity + 1.5 × 36) ÷ 51.5.' },
            { value: Math.round(fullYearPer * 100) / 100, say: 'That discounts as if the valuation date were the start of 2029. On 30 June, 2029’s cash flow is half a year away, 2030’s one and a half years.' },
          ],
          solution: `Terminal value = ${n(F33.fcff, 2)} × 1.03 ÷ (${pc(WACC, 3)}% − 3%) = $${n(TV, 1)} million, worth $${n(DCF.pvTv, 1)} million today. The forecast years are worth $${n(DCF.sumPv, 1)} million, so EV = $${n(EV, 1)} million (${pc(BD.tvShare)}% from the terminal value). Equity = ${n(EV, 1)} − 590 = $${n(EQ, 1)} million. With the $36 options exercised (the $46 options are out of the money): (${n(EQ, 1)} + 54) ÷ 51.5 = $${f2(STANDALONE)} a share, ${pc(STANDALONE / und - 1)}% above the undisturbed $41.20.` },
        { id: 'f10-pj-4', type: 'num', kind: 'applied',
          prompt: 'In 2033 the forecast reinvests NOPAT − FCFF. If the business keeps reinvesting that share of NOPAT and grows 3% a year for ever, what return on its new investment does the Gordon terminal value assume (%, 1 decimal)?',
          answer: Math.round(RONIC_IMPLIED * 1000) / 10, check: () => { let r0 = 1595, r = r0; [0.10, 0.09, 0.07, 0.05, 0.04].forEach((g) => { r0 = r; r *= 1 + g; }); const nopat = 0.13 * r * 0.75, f = nopat + 0.04 * r - 0.05 * r - 0.055 * (r - r0); return 0.03 / (1 - f / nopat) * 100; }, unit: '%', places: 1, tol: 0.05,
          wrong: [{ value: Math.round(RR33 * 1000) / 10, say: 'That is the reinvestment rate. The return on new investment is growth ÷ reinvestment rate.' }, { value: ROIC * 100, say: 'That is Brightcup’s return on its existing capital, from the peer table: the question is what the terminal value assumes.' }],
          solution: `2033 NOPAT = ${n(F33.ebit, 2)} × 0.75 = $${n(F33.nopat, 2)} million; FCFF $${n(F33.fcff, 2)} million; reinvestment ${pc(RR33, 2)}% of NOPAT. Growth of 3% on that reinvestment needs a return of 3% ÷ ${pc(RR33, 2)}% = ${pc(RONIC_IMPLIED)}% on new capital, about twice the ${pc(ROIC)}% Brightcup earns on its capital today (peer table). As a multiple the terminal value looks modest, ${f2(TV_EBITDA)}× 2033 EBITDA, which is why both checks are needed.` },
        { id: 'f10-pj-5', type: 'num', kind: 'applied',
          prompt: `Replace the Gordon terminal value with the value-driver formula, assuming new investment after 2033 earns Brightcup’s current ${pc(ROIC)}% return on capital (growth still 3%). What is the standalone value per diluted share now ($, 2 decimals)?`,
          answer: Math.round(VD_PER * 100) / 100, check: () => {
            let r0 = 1595, r = r0; const fl = []; [0.10, 0.09, 0.07, 0.05, 0.04].forEach((g, i) => { r0 = r; r *= 1 + g; const m = i ? 0.13 : 0.125; fl.push(m * r * 0.75 + 0.04 * r - 0.05 * r - 0.055 * (r - r0)); });
            const w = (1 / 1.3) * (0.0483 + 1.05 * 0.055) + (0.3 / 1.3) * 0.0635 * 0.75, nopat34 = 0.13 * r * 0.75 * 1.03;
            const ev = fl.reduce((s, c, i) => s + c / (1 + w) ** (i + 0.5), 0) + nopat34 * (1 - 0.03 / 0.115) / (w - 0.03) / (1 + w) ** 4.5;
            return (ev - 590 + 1.5 * 36) / 51.5;
          }, unit: '$', places: 2, tol: 0.01,
          wrong: [
            { value: Math.round(STANDALONE * 100) / 100, say: 'That is the Gordon value, which assumes the 24% return. With RONIC = 11.5%, 3% growth needs 26% of NOPAT reinvested.' },
            { value: Math.round(VD_WACC_PER * 100) / 100, say: 'That sets the return on new investment equal to the WACC, where growth adds nothing. The question uses Brightcup’s 11.5% ROIC.' },
          ],
          solution: `Value-driver TV = NOPAT 2034 × (1 − g ÷ RONIC) ÷ (WACC − g) = ${n(F33.nopat * 1.03, 2)} × (1 − 0.03 ÷ 0.115) ÷ (${pc(WACC, 3)}% − 3%) = $${n(tvDriver(ROIC), 1)} million, against $${n(TV, 1)} million. EV falls to $${n(VD.value, 1)} million and the value per share to $${f2(VD_PER)}. If new investment earned only the WACC, it would be $${f2(VD_WACC_PER)}.` },
        { id: 'f10-pj-6', type: 'mc', kind: 'applied',
          prompt: 'How should you report Brightcup’s standalone value to the committee?',
          options: [`As $${f2(STANDALONE)} a share, so any offer above that should be accepted`, `As a range, $${f2(VD_PER)} to $${f2(STANDALONE)}, set by the return on new investment`, 'As unreliable, because three-quarters of it comes from the terminal value', `As the market’s $${f2(und)}, since the share price already includes the forecast`],
          answer: 1,
          feedback: { 0: `A single number hides the assumption that carries it: the Gordon value needs a ${pc(RONIC_IMPLIED, 0)}% return on new capital.`, 2: 'A high terminal share is normal for a growing company; the answer is to test the terminal value, not to throw the DCF away.', 3: 'The undisturbed price is a minority price and a useful check, but the committee needs its own view of value to judge any price.' },
          solution: `The forecast’s Gordon value is $${f2(STANDALONE)}; valuing growth after 2033 at Brightcup’s current ${pc(ROIC)}% return gives $${f2(VD_PER)}. The undisturbed $${f2(und)} sits between them. Calder Ridge’s $${f2(offer)} is above the whole range: ${pc(offer / STANDALONE - 1)}% above the higher end.` },
      ],
    },
    {
      id: 'multiples', title: 'Cross-check against the peers',
      html: `The case’s peer table gives each listed peer’s EV ÷ FY2028 EBITDA, adjusted for calendar years, one-off items and leases. Brightcup is in the table, but a company can’t be its own yardstick: leave it out. Compare the offer with the peers’ trading multiples and with the two recent bids for Morrow &amp; Pike, on the same basis. FY2028 multiples: ${OTHERS.map((r) => `${PEERS.find((p) => p.id === r.id).name} ${f2(r.evEbitda)}×`).join(', ')}.`,
      tool: { kind: 'widget', widget: TOOLS.multiples },
      items: [
        { id: 'f10-pj-7', type: 'num', kind: 'numerical',
          prompt: `What enterprise value does the $${f2(offer)} offer imply, as a multiple of Brightcup’s FY2028 EBITDA (×, 2 decimals)? Count the options by the treasury-stock method at the offer price.`,
          answer: Math.round(OFFER_FY * 100) / 100, check: () => ((50 + 1.5 - 1.5 * 36 / 45.75) * 45.75 + 590) / 255, unit: '×', places: 2, tol: 0.005,
          wrong: [
            { value: Math.round(OFFER_LTM * 100) / 100, say: 'That divides by LTM EBITDA ($268 million). The peers’ multiples are on FY2028, so use $255 million to compare.' },
            { value: Math.round(OFFER_FY_BASIC * 100) / 100, say: 'That ignores the options. At $45.75 the $36 options are in the money: they add 1.5 × (1 − 36 ÷ 45.75) shares.' },
          ],
          solution: `Diluted shares at $45.75 = 50 + 1.5 × (1 − 36 ÷ 45.75) = ${n(DL.dilutedShares({ price: offer, shares: BC.shares, options: BC.options }), 4)} million (the $46 options stay out of the money). Equity = $${n(EV_OFFER - claims, 1)} million; EV = $${n(EV_OFFER, 1)} million; ÷ 255 = ${f2(OFFER_FY)}× FY2028 EBITDA (${f2(OFFER_LTM)}× LTM). Undisturbed, Brightcup traded at ${f2(UND_FY)}×.` },
        { id: 'f10-pj-8', type: 'num', kind: 'numerical',
          prompt: 'What value per share does the median FY2028 EV/EBITDA of the nine other peers give Brightcup ($, 2 decimals)?',
          answer: Math.round(PER_MED9 * 100) / 100, check: () => { const s = [...OTHERS.map((r) => r.evEbitda)].sort((a, b) => a - b); const p = (s[4] * 255 - 590) / 50; return p > 36 ? (s[4] * 255 - 590 + 54) / 51.5 : p; }, unit: '$', places: 2, tol: 0.01,
          wrong: [
            { value: Math.round(PER_MED10 * 100) / 100, say: `That uses the median of all ten companies, ${f2(MED10)}×, which includes Brightcup itself. Leave it out of its own yardstick.` },
            { value: Math.round(PER_MED9_LTM * 100) / 100, say: 'That applies an FY2028 multiple to LTM EBITDA. Keep the basis the same.' },
          ],
          solution: `The nine peers’ median is ${f2(MED9)}× (Copperline Coffee). EV = ${f2(MED9)} × 255 = $${n(MED9 * Y.ebitda, 1)} million; equity $${n(MED9 * Y.ebitda - claims, 1)} million; ÷ 50 million shares = $${f2(PER_MED9)} (below $36, so no options are exercised). On the median alone Brightcup looked expensive at $${f2(und)}; but the median ignores its faster growth.` },
        { id: 'f10-pj-9', type: 'num', kind: 'applied',
          prompt: `Fit EV/EBITDA on expected growth across the nine other peers (least squares). What multiple does the line predict for Brightcup’s ${pc(BC_G)}% growth (×, 2 decimals)?`,
          answer: Math.round(FITTED * 100) / 100, check: () => { const x = OTHERS.map((r) => r.growth), y = OTHERS.map((r) => r.evEbitda), mx = x.reduce((a, b) => a + b) / 9, my = y.reduce((a, b) => a + b) / 9; const b = x.reduce((s, v, i) => s + (v - mx) * (y[i] - my), 0) / x.reduce((s, v) => s + (v - mx) ** 2, 0); return my + b * (0.087 - mx); }, unit: '×', places: 2, tol: 0.005,
          wrong: [{ value: Math.round(MED9 * 100) / 100, say: 'That is the median, which ignores growth. Fit the line and read it at 8.7%.' }],
          solution: `The line is EV/EBITDA = ${f2(FIT9.intercept)} + ${f2(FIT9.slope)} × growth (R² ${f2(FIT9.r2)}); at 8.7% it predicts ${f2(FITTED)}×, worth $${f2(PER_FIT)} a share. Brightcup’s undisturbed ${f2(UND_FY)}× sits on the line: the market was pricing its growth, not overlooking it. The offer’s ${f2(OFFER_FY)}× is about a turn above.` },
        { id: 'f10-pj-10', type: 'mc', kind: 'applied',
          prompt: `The offer is ${f2(OFFER_FY)}× FY2028 EBITDA. Ironbridge’s $32.00 proposal for Morrow &amp; Pike was ${f2(IRONBRIDGE_FY)}× FY2028 (${f2(IRONBRIDGE_LTM)}× LTM), and Harbour Street’s $38.00 offer ${f2(HARBOUR_FY)}× FY2028. How should the committee read the offer’s multiple?`,
          options: [`As too low, because Harbour Street offered ${f2(HARBOUR_FY)}× FY2028 EBITDA for Morrow & Pike`, 'As a control price above the trading range, close to the other buyout bid', `As too high, since the nine peers’ median is only ${f2(MED9)}×`, 'As meaningless, since Brightcup and Morrow & Pike differ'],
          answer: 1,
          feedback: { 0: 'Harbour Street’s price includes synergies only a strategic buyer can have; it shows what a trade buyer might pay, not what a sponsor will.', 2: 'The median is a price for a small stake in a typical peer; a buyer of the whole company pays for control, and Brightcup grows faster than the median peer.', 3: 'The two businesses differ, but transaction multiples are still the best evidence of what buyers of whole companies pay; adjust for the differences rather than ignore them.' },
          solution: `Compared on one basis (FY2028 EBITDA): peers’ median ${f2(MED9)}×, the growth line ${f2(FITTED)}×, Brightcup undisturbed ${f2(UND_FY)}×, Calder Ridge ${f2(OFFER_FY)}×, Ironbridge’s buyout bid for Morrow &amp; Pike ${f2(IRONBRIDGE_FY)}×, Harbour Street’s strategic bid ${f2(HARBOUR_FY)}×. The offer looks like a full price from a financial buyer; whether a strategic buyer would pay more is the next stage.` },
      ],
    },
    {
      id: 'strategic', title: 'What could a strategic buyer pay?',
      html: 'A coffee or food company that bought Brightcup could save costs and sell more through its own channels. The case gives one such buyer’s estimates (unnamed; no such buyer has approached Brightcup). The most it could pay without destroying value for its own shareholders is Brightcup’s standalone value plus the synergies’ net present value, less its fees.',
      tool: { kind: 'widget', widget: TOOLS.strategic },
      items: [
        { id: 'f10-pj-11', type: 'num', kind: 'numerical',
          prompt: `Cost savings of $${S.cost} million a year before tax, half achieved in year 1 and all from year 2; extra sales of $${S.revenue} million a year at a ${pc(S.margin, 0)}% margin from year 2; both growing ${pc(S.g, 0)}% a year from year 1 for ever; integration costing $${S.integration[0]} million before tax in year 1; tax ${pc(TAX, 0)}%. Discount the savings and the integration cost at Brightcup’s WACC and the extra sales at ${pc(S.revenueRate, 0)}%. What is the synergies’ net present value ($ million, 1 decimal)?`,
          answer: Math.round(SYN_NPV * 10) / 10, check: () => {
            const w = (1 / 1.3) * (0.0483 + 1.05 * 0.055) + (0.3 / 1.3) * 0.0635 * 0.75;
            const cost = 11 * 0.75 / (1 + w) + (22 * 1.02 * 0.75 + 22 * 1.02 ** 2 * 0.75 / (w - 0.02)) / (1 + w) ** 2;
            const rev = (40 * 0.25 * 1.02 * 0.75 + 40 * 0.25 * 1.02 ** 2 * 0.75 / (0.11 - 0.02)) / 1.11 ** 2;
            return cost + rev - 35 * 0.75 / (1 + w);
          }, unit: '$ million', places: 1, tol: 0.1,
          wrong: [
            { value: Math.round((SYN_NPV + SYN.pvIntegration) * 10) / 10, say: 'That leaves out the integration cost, $35 million × (1 − 25%) in year 1.' },
            { value: Math.round(SYN_ALL_WACC * 10) / 10, say: 'That discounts the extra sales at the WACC. They are less certain than the savings, so the case uses 11%.' },
          ],
          solution: `Savings: $${n(SYN.pvCost, 1)} million; extra sales: $${n(SYN.pvRevenue, 1)} million; integration: −$${n(SYN.pvIntegration, 1)} million. NPV = $${n(SYN_NPV, 1)} million, about $${f2(SYN_NPV / 51.5)} a share.` },
        { id: 'f10-pj-12', type: 'num', kind: 'applied',
          prompt: `Using the forecast DCF ($${f2(STANDALONE)}) for the standalone value and $${S.fees} million of the buyer’s fees, what is the most the strategic buyer could pay per diluted share ($, 2 decimals)?`,
          answer: Math.round(STRAT_MAX * 100) / 100, check: () => (EQ + SYN_NPV - 30 + 1.5 * 36 + 1.0 * 46) / 52.5, unit: '$', places: 2, tol: 0.01,
          wrong: [
            { value: Math.round(STRAT_NO_OPTIONS * 100) / 100, say: 'That divides by the 50 million basic shares. Above $46 both sets of options will be exercised, adding 2.5 million shares and $100 million of exercise money.' },
            { value: Math.round(STRAT_NO_FEES * 100) / 100, say: 'The buyer’s $30 million of fees come out of what it can afford to pay.' },
          ],
          solution: `Equity the buyer can justify = ${n(EQ, 1)} + ${n(SYN_NPV, 1)} − 30 = $${n(EQ + SYN_NPV - S.fees, 1)} million; at a price above $46 both sets of options are exercised, so per share (${n(EQ + SYN_NPV - S.fees, 1)} + 54 + 46) ÷ 52.5 = $${f2(STRAT_MAX)}, $${f2(STRAT_MAX - offer)} above Calder Ridge’s offer. On the value-driver standalone value ($${f2(VD_PER)}) the same synergies support only $${f2(STRAT_VD)}: a strategic bid above $45.75 needs a buyer that shares the forecast’s optimism or finds more synergies.` },
        { id: 'f10-pj-13', type: 'mc', kind: 'conceptual',
          prompt: 'Why can a strategic buyer often pay more than a private-equity buyer for the same company?',
          options: ['It adds synergies, and needs only its cost of capital, not a 20% IRR', 'It can borrow more, as trade buyers face no limits on leverage', 'It pays no fees, while a buyout firm pays several per cent of the deal', 'It can keep Brightcup’s cash, which a buyout must leave behind'],
          answer: 0,
          feedback: { 1: 'Trade buyers usually borrow far less than buyouts do; their advantage is in what the business is worth to them, not in leverage.', 2: 'Both pay advisers; the case’s strategic buyer expects $30 million of fees.', 3: 'Both buyers get the cash: the price is for the equity, and net debt is net of cash in either case.' },
          solution: 'A strategic buyer adds the synergies to the standalone value and discounts at a cost of capital; a sponsor has only its own plan and leverage, and must clear a target IRR on its equity that sits well above that equity’s cost. Here that gives a ceiling of about $48 for the strategic buyer against about $45.50 for Calder Ridge.' },
      ],
    },
    {
      id: 'calder', title: 'What can Calder Ridge pay?',
      html: `Calder Ridge’s model runs in years to 30 June from the last twelve months to June 2029 (LTM revenue $${n(BC.ltm.revenue)} million, EBITDA $${n(BC.ltm.ebitda)} million) on its own plan: revenue growth of ${L.plan.growth.map((g) => pc(g)).join('%, ')}% and EBITDA margins rising from ${pc(L.plan.ebitdaMargin[0])}% to ${pc(L.plan.ebitdaMargin.at(-1))}%, depreciation ${pc(L.plan.daShare, 0)}% and capital spending ${pc(L.plan.capexShare)}% of revenue, working capital ${pc(L.plan.nwcShare)}% of the change in revenue. It sells after five years at ${f1(L.exitMultiple)}× EBITDA and wants a ${pc(L.targetIrr, 0)}% IRR. Brightcup’s existing debt is repaid at completion: holders of the 6.25% notes, which can’t be called before 2034, will use their change-of-control put at 101 (F09), because the buyout would take the notes below investment grade and their market price below 101.`,
      tool: { kind: 'widget', widget: TOOLS.calder },
      items: [
        { id: 'f10-pj-14', type: 'num', kind: 'numerical',
          prompt: `At $${f2(offer)} a share, how much equity must Calder Ridge put in ($ million, 1 decimal)? Uses: the enterprise value at the offer, fees of 2% of it and 2.5% of the new debt, the 1% premium on the $${BAL.notes} million of notes, and $${L.minCash} million of cash for the business. Sources: debt of 5.5× LTM EBITDA and the equity.`,
          answer: Math.round(LBO_OFFER.equityIn * 10) / 10, check: () => { const ev = (50 + 1.5 - 1.5 * 36 / 45.75) * 45.75 + 590, debt = 5.5 * 268; return ev * 1.02 + 0.025 * debt + 2.5 + 25 - debt; }, unit: '$ million', places: 1, tol: 0.1,
          wrong: [
            { value: Math.round(EQ_NO_FEES * 10) / 10, say: 'That is the enterprise value less the debt. The sponsor also funds the fees, the notes’ premium and the cash left in the business.' },
            { value: Math.round(EQ_FEES_ONLY * 10) / 10, say: 'Add the $2.5 million premium on the notes and the $25 million of cash put into the business.' },
          ],
          solution: `EV = $${n(EV_OFFER, 1)} million; transaction fees $${n(LBO_OFFER.uses.transactionFees, 2)} million; debt 5.5 × 268 = $${n(LBO_OFFER.debt0)} million, so financing fees $${n(LBO_OFFER.uses.financingFees, 2)} million; notes premium $${n(PUT, 1)} million; cash $25 million. Uses = $${n(LBO_OFFER.uses.total, 1)} million; equity = uses − debt = $${n(LBO_OFFER.equityIn, 1)} million, ${pc(LBO_OFFER.equityIn / LBO_OFFER.uses.total)}% of the total.` },
        { id: 'f10-pj-15', type: 'num', kind: 'numerical',
          prompt: 'Run the five years: interest on each year’s opening balances, tax at 25% on EBIT less interest, scheduled repayment of 1% of the original term loan, then every dollar above the $25 million of cash swept into the term loan. At exit, equity = 10.5 × year-5 EBITDA − debt + cash. What IRR does Calder Ridge earn at $45.75 (%, 2 decimals)?',
          answer: Math.round(IRR * 1e4) / 100, check: () => lboByHand(EV_OFFER).irr * 100, unit: '%', places: 2, tol: 0.02,
          wrong: [{ value: Math.round((MOIC - 1) / 5 * 1e4) / 100, say: 'That divides the total gain by five years without compounding. IRR = (equity out ÷ equity in)^(1/5) − 1.' }],
          solution: `Year-5 EBITDA = $${n(LBO_OFFER.exitEbitda, 1)} million; exit EV = $${n(LBO_OFFER.exitEv, 1)} million; debt left $${n(LBO_OFFER.exitDebt, 1)} million (the term loan has fallen from $${n(L.tranches[0].multiple * BC.ltm.ebitda)} million to $${n(LBO_OFFER.rows.at(-1).close[0], 1)} million); cash $25 million. Equity out = $${n(LBO_OFFER.equityOut, 1)} million, ${f2(MOIC)}× the $${n(LBO_OFFER.equityIn, 1)} million in: IRR = ${f2(MOIC)}^(1/5) − 1 = ${pc(IRR, 2)}%, just short of the 20% target. Of the $${n(LBO_OFFER.gain, 0)} million gain, EBITDA growth supplies $${n(LBO_OFFER.attribution.ebitdaGrowth, 0)} million, paying down debt $${n(LBO_OFFER.attribution.deleveraging, 0)} million; exiting at 10.5× against ${f2(LBO_OFFER.entryMultiple)}× on entry costs $${n(-LBO_OFFER.attribution.multiple, 0)} million, and the fees and the notes’ premium $${n(-LBO_OFFER.attribution.fees, 0)} million.` },
        { id: 'f10-pj-16', type: 'num', kind: 'applied',
          prompt: 'Holding the debt at 5.5× LTM EBITDA, what is the highest price per share at which Calder Ridge still earns a 20% IRR on its plan ($, 2 decimals)?',
          answer: Math.round(MAX * 100) / 100, check: () => { let lo = 40, hi = 50; for (let i = 0; i < 80; i++) { const mid = (lo + hi) / 2; if (lboByHand(evAtPrice(mid)).irr > 0.2) lo = mid; else hi = mid; } return (lo + hi) / 2; }, unit: '$', places: 2, tol: 0.01,
          wrong: [{ value: Math.round(MAX_18 * 100) / 100, say: 'That is the price for an 18% IRR. At 20% the price must be lower.' }],
          solution: `Search the price until the IRR is 20%: EV $${n(BD.maxLbo.ev, 1)} million (${f2(BD.maxLbo.entryMultiple)}× LTM EBITDA), or $${f2(MAX)} a share. Calder Ridge’s $${f2(offer)} is already ${Math.round((offer - MAX) * 100)} cents above its walk-away price on its own numbers: it has accepted ${pc(IRR, 1)}% to win. If it would take 18%, it could pay $${f2(MAX_18)}.` },
        { id: 'f10-pj-17', type: 'steps', kind: 'applied',
          prompt: `Brightcup’s $${BAL.notes} million of 6.25% notes (F09) let holders sell them back at 101 on a change of control. Calder Ridge refinances them with its own 9.25% notes.`,
          steps: [
            { id: 'f10-pj-17a', type: 'num', kind: 'applied', prompt: 'What does honouring the put cost on top of repaying the notes at par ($ million)?',
              answer: PUT, check: () => 250 * 0.01, unit: '$ million', places: 1, tol: 0.05,
              wrong: [{ value: BAL.notes * 1.01, say: 'That is the whole amount paid to the holders. Repaying the notes at par is already in the enterprise value; only the 1% premium is extra.' }] },
            { id: 'f10-pj-17b', type: 'num', kind: 'applied', prompt: 'How much more interest a year does refinancing the $250 million at 9.25% instead of 6.25% cost ($ million)?',
              answer: Math.round(NOTES_EXTRA_INTEREST * 100) / 100, check: () => 250 * (0.0925 - 0.0625), unit: '$ million', places: 1, tol: 0.05,
              wrong: [{ value: Math.round(BAL.notes * L.tranches[1].rate * 100) / 100, say: 'That is all the interest on $250 million at 9.25%. The notes already cost 6.25%; the extra is the difference.' }] },
          ],
          solution: `The premium is 1% × $250 million = $${n(PUT, 1)} million, about ${Math.round((MAX_NO_PUT - MAX) * 100)} cents a share on the walk-away price: without it Calder Ridge could pay $${f2(MAX_NO_PUT)} instead of $${f2(MAX)}. The bigger cost is the coupon: the buyout’s notes cost 3 points more than Brightcup’s, $${n(NOTES_EXTRA_INTEREST, 1)} million a year on that $250 million, a cost already inside Calder Ridge’s ${pc(IRR, 1)}%. The put protects the noteholders, not the shareholders.` },
        { id: 'f10-pj-18', type: 'mc', kind: 'applied',
          prompt: `Run the buyout on the standalone forecast’s growth, margins and capital spending instead of Calder Ridge’s plan (EBITDA margins near 17% rather than rising to 19%, capital spending ${pc(F.capexShare, 0)}% of revenue rather than ${pc(L.plan.capexShare)}%). At $${f2(offer)} the IRR falls to ${pc(IRR_STAND, 1)}%, and a 20% IRR would allow only $${f2(MAX_STAND)}. What should the committee take from this?`,
          options: ['Calder Ridge will raise its bid, since its own plan earns over 20%', `Its price rests on its margin plan, and it is already above $${f2(MAX)}`, 'The forecast is too cautious and should be replaced by Calder Ridge’s plan', 'The change-of-control put is what makes the buyout so costly'],
          answer: 1,
          feedback: { 0: `On its own plan it earns ${pc(IRR, 1)}% at $${f2(offer)}, a little below its 20% target: the plan already supports the offer, not a higher one.`, 2: 'A buyer’s plan is a reason for the buyer to pay, not evidence about the business; the committee values Brightcup on its own forecast.', 3: `The put costs $${n(PUT, 1)} million, about 5 cents a share; the plan moves the walk-away price by about $${f2(MAX - MAX_STAND)}.` },
          solution: `Calder Ridge can pay $${f2(offer)} only because it expects margins to rise by about two points (and spends a little less on capital). On the forecast it could justify $${f2(MAX_STAND)}, and at 10.0× on exit rather than 10.5× its IRR at $45.75 would be ${pc(IRR_EXIT10, 1)}%. With its walk-away at about $${f2(MAX)} on its own plan, a better price is more likely to come from a strategic buyer than from Calder Ridge.` },
      ],
    },
    {
      id: 'memo', title: 'Advise the committee',
      html: 'Write the memo the committee will take to the board. Lead with the recommendation, give the numbers behind it, and say what the committee should ask Calder Ridge for. Under Delaware law a board that has decided to sell for cash must seek the best price reasonably available (Revlon). Two terms are worth knowing: a <b>no-shop</b> clause stops the target soliciting other offers after it signs (its board can usually still answer an unsolicited better offer, a “fiduciary out”), while a <b>go-shop</b> clause gives it a set period after signing to look for a better offer, usually with a smaller break fee if one is found. Add a short paragraph for Hollis Avery.',
      items: [
        { id: 'f10-pj-19', type: 'short', kind: 'applied',
          prompt: 'Write the memo to Brightcup’s independent committee, with a closing paragraph for Hollis Avery (250–350 words).',
          rubric: [
            'Leads with a clear recommendation: do not reject the approach, negotiate, and protect the shareholders’ chance of a better offer (a go-shop, or a market check before signing).',
            'States the standalone range ($37–44 a share), explains what the top of it assumes about new investment, and sets the offer against it and against the undisturbed $41.20 (an 11% premium).',
            'Uses the multiples on one stated basis: the offer at 11.3× FY2028 EBITDA against the peers’ 8.9× median, the 10.4× growth line and Brightcup’s own 10.4×, and the two Morrow & Pike bids.',
            'Shows that Calder Ridge is near its limit (19.8% IRR at $45.75, about $45.50 at 20%, relying on its margin plan) and that a strategic buyer could pay up to about $48.20 if it shares the forecast, so the best route to more money is competition.',
            'Treats the notes correctly: the 101 put costs only about 5 cents a share and protects noteholders; the extra coupon is Calder Ridge’s cost, already in its IRR.',
            'Tells Hollis what he would receive ($45,750 in cash against $41,200 at the undisturbed price), what he gives up, and that the committee is seeking more.',
          ],
          model: `<b>Recommendation.</b> Don’t reject Calder Ridge’s $${f2(offer)}, but don’t sign at that price without testing the market. Ask Calder Ridge for a higher price and, whatever it says, for a go-shop period and a low break fee so that a strategic buyer can bid. <b>Standalone value.</b> Our DCF gives $${f2(STANDALONE)} a share on the forecast, but its terminal value assumes new investment earns about ${pc(RONIC_IMPLIED, 0)}%; at Brightcup’s current ${pc(ROIC)}% return the value is $${f2(VD_PER)}. The offer is ${pc(BD.premium)}% above the undisturbed $${f2(und)} and above our whole range. <b>Multiples.</b> On FY2028 EBITDA the offer is ${f2(OFFER_FY)}×, against a median of ${f2(MED9)}× for the nine peers, ${f2(FITTED)}× on the growth line and Brightcup’s own ${f2(UND_FY)}×; Ironbridge offered ${f2(IRONBRIDGE_FY)}× for Morrow &amp; Pike and Harbour Street, a trade buyer, ${f2(HARBOUR_FY)}×. It is a full price for a financial buyer. <b>Calder Ridge.</b> At $${f2(offer)} it earns ${pc(IRR, 1)}% on its own plan, and a 20% return allows $${f2(MAX)}: it is close to its limit, and its price depends on margins rising from about 17% to 19%. On our forecast it could justify only $${f2(MAX_STAND)}. Honouring the notes’ put at 101 costs $${n(PUT, 1)} million, about 5 cents a share. <b>A strategic buyer.</b> With the synergies we estimate ($${n(SYN_NPV, 0)} million) a trade buyer could pay up to $${f2(STRAT_MAX)} if it shares our forecast, less on a cautious terminal value. That is where any higher price will come from, and it is why the committee should insist on a go-shop: the board’s duty is the best price reasonably available. <b>For Hollis Avery.</b> At $${f2(offer)} your ${n(BID.holding)} shares would fetch $${n(HOLLIS)} in cash, against $${n(HOLLIS_UND)} at the undisturbed price; you would give up any share in Brightcup’s future. The committee is seeking a better price; a strategic bid at the $${f2(STRAT_MAX)} ceiling would pay about $${n(Math.round(STRAT_MAX * BID.holding / 100) * 100)}.` },
      ],
    },
  ],
  rubric: [
    'The standalone DCF uses Brightcup’s own WACC, discounts from 30 June 2029 and counts the options, and its terminal value is tested against the return on new investment it implies.',
    'The multiples leave Brightcup out of its own peer set and keep the basis (FY2028 or LTM) the same for the offer, the peers and the transactions.',
    'The strategic buyer’s ceiling adds the synergies’ NPV, with revenue synergies at a higher rate, to the standalone value and takes off its fees.',
    'The buyout is built from sources and uses, run year by year, and its walk-away price, its reliance on its plan and the cost of the notes’ put are stated.',
    'The memo recommends a course the numbers support, says what to ask for and why, and tells Hollis what he would receive.',
  ],
  verify() {
    return [
      ['standalone: cost of equity', KE, 0.10605, 5e-7],
      ['standalone: WACC', WACC, 0.092567, 5e-7],
      ['standalone: FCFF 2029', F29.fcff, 138.17, 0.005],
      ['standalone: FCFF 2033', F33.fcff, 190.79, 0.005],
      ['standalone: terminal value', TV, 3140.91, 0.005],
      ['standalone: PV of terminal value', DCF.pvTv, 2108.82, 0.005],
      ['standalone: enterprise value', EV, 2779.40, 0.005],
      ['standalone: terminal share', BD.tvShare, 0.7587, 5e-5],
      ['standalone: per share', STANDALONE, 43.56, 0.005],
      ['standalone: per share, options ignored', basicPer, 43.79, 0.005],
      ['standalone: per share, discounted from 1 January', fullYearPer, 41.22, 0.005],
      ['standalone: reinvestment rate 2033', RR33, 0.1243, 5e-5],
      ['standalone: implied return on new investment', RONIC_IMPLIED, 0.2414, 5e-5],
      ['standalone: terminal value ÷ 2033 EBITDA', TV_EBITDA, 8.27, 0.005],
      ['standalone: value driver at 11.5%, per share', VD_PER, 37.17, 0.005],
      ['standalone: value driver at the WACC, per share', VD_WACC_PER, 34.16, 0.005],
      ['multiples: offer EV', EV_OFFER, 2892.13, 0.01],
      ['multiples: offer ÷ FY2028 EBITDA', OFFER_FY, 11.34, 0.005],
      ['multiples: offer ÷ LTM EBITDA', OFFER_LTM, 10.79, 0.005],
      ['multiples: undisturbed ÷ FY2028 EBITDA', UND_FY, 10.42, 0.005],
      ['multiples: nine peers’ median', MED9, 8.94, 0.005],
      ['multiples: ten-company median (with Brightcup)', MED10, 9.34, 0.005],
      ['multiples: value at the nine-peer median', PER_MED9, 33.82, 0.005],
      ['multiples: fitted multiple at 8.7%', FITTED, 10.38, 0.005],
      ['multiples: value at the fitted multiple', PER_FIT, 40.97, 0.005],
      ['strategic: synergy NPV', SYN_NPV, 272.37, 0.005],
      ['strategic: PV of cost savings', SYN.pvCost, 219.82, 0.005],
      ['strategic: PV of extra sales', SYN.pvRevenue, 76.58, 0.005],
      ['strategic: PV of integration', SYN.pvIntegration, 24.03, 0.005],
      ['strategic: most per share', STRAT_MAX, 48.22, 0.005],
      ['strategic: most per share on the value-driver standalone', STRAT_VD, 41.88, 0.005],
      ['Calder: equity in', LBO_OFFER.equityIn, 1540.32, 0.005],
      ['Calder: uses', LBO_OFFER.uses.total, 3014.32, 0.005],
      ['Calder: equity out', LBO_OFFER.equityOut, 3798.56, 0.005],
      ['Calder: IRR at the offer', IRR, 0.19785, 5e-6],
      ['Calder: multiple of money', MOIC, 2.466, 0.0005],
      ['Calder: highest price for 20%', MAX, 45.49, 0.005],
      ['Calder: highest price for 20% without the put', MAX_NO_PUT, 45.54, 0.005],
      ['Calder: highest price for 18%', MAX_18, 48.00, 0.005],
      ['Calder: IRR on the standalone forecast', IRR_STAND, 0.1566, 5e-5],
      ['Calder: highest price for 20% on the standalone forecast', MAX_STAND, 40.82, 0.005],
      ['Calder: IRR exiting at 10.0×', IRR_EXIT10, 0.1835, 5e-5],
      ['notes: put premium', PUT, 2.5, 1e-9],
      ['notes: extra interest a year', NOTES_EXTRA_INTEREST, 7.5, 1e-9],
      ['Hollis: proceeds at the offer', HOLLIS, 45750, 1e-9],
      ['Hollis: value at the undisturbed price', HOLLIS_UND, 41200, 1e-9],
    ];
  },
};

// An LBO run by hand (the stage-4 check): the case's terms, written out without the engine.
function lboByHand(ev) {
  const e0 = BC.ltm.ebitda, tl0 = 3.75 * e0, nt0 = 1.75 * e0, debt0 = tl0 + nt0;
  const equityIn = ev * 1.02 + 0.025 * debt0 + 2.5 + 25 - debt0;
  let tl = tl0, cash = 25, rev = BC.ltm.revenue, ebitda = 0;
  const g = [0.095, 0.085, 0.07, 0.055, 0.045], m = [0.168, 0.175, 0.181, 0.186, 0.190];
  for (let y = 0; y < 5; y++) {
    const r = rev * (1 + g[y]); ebitda = r * m[y];
    const interest = 0.0825 * tl + 0.0925 * nt0, tax = 0.25 * Math.max(0, ebitda - 0.04 * r - interest);
    let c = cash + ebitda - interest - tax - 0.048 * r - 0.055 * (r - rev);
    const sched = Math.min(tl, 0.01 * tl0); tl -= sched; c -= sched;
    const sweep = Math.min(tl, Math.max(0, c - 25)); tl -= sweep; c -= sweep;
    cash = c; rev = r;
  }
  const out = 10.5 * ebitda - tl - nt0 + cash;
  return { equityIn, out, irr: (out / equityIn) ** 0.2 - 1 };
}
