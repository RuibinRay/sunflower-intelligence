// leveraged-buyouts.js — F10 · Leveraged buyouts. Content only; exercises are in leveraged-buyouts.ex.js.
// Figures from case.js: LBO (Ironbridge Capital's $32.00 proposal: plan, tranches, fees, exit), MORROW (shares, options,
// balance sheet, LTM, undisturbed price), MORROW_FORECAST (the analysts' plan), DEAL (Harbour Street's $38.00 offer) and
// DERIVED.lbo / DERIVED.deal / DERIVED.morrow. Variants the lesson needs (the all-equity deal, the analysts' plan, other
// prices and hurdle rates) are run here with core/deals.js on the case's own inputs; none is a new fact. Every printed
// number is restated in `checks`, most of them by an independent re-computation of the schedule below.
import { LBO, MORROW, MORROW_FORECAST, DEAL, TAX, DERIVED as D } from './case.js?v=49';
import * as DL from '../../../core/deals.js?v=49';

const f0 = (x) => x.toLocaleString('en-US', { maximumFractionDigits: 0 });
const f1 = (x) => x.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const f2 = (x) => x.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const pc = (x, d = 1) => (x * 100).toFixed(d);
const usd = (x) => `$${f2(x)}`;

// ---- the case's buyout
const L = D.lbo, R = L.run, rows = R.rows, last = rows.at(-1);
const B = MORROW.balance;
const P = LBO.proposal, und = MORROW.undisturbed.price;
const claims = D.morrow.claims;
const dilAt = (p) => DL.dilutedShares({ price: p, shares: MORROW.shares, options: MORROW.options });
const evAt = (p) => p * dilAt(p) + claims;
const perShareOf = (ev) => DL.perShareValue({ equity: ev - claims, shares: MORROW.shares, options: MORROW.options }).perShare;
const dil = dilAt(P), equityPrice = P * dil;
const inMoney = MORROW.options.filter((o) => o.strike < P);
const e0 = MORROW.ltm.ebitda, rev0 = MORROW.ltm.revenue, ltmMargin = e0 / rev0;
const [TL, NT] = LBO.tranches;
const tl0 = L.sources.debt[0].amount, nt0 = L.sources.debt[1].amount;
const U = L.uses, A = L.attribution;
const y1 = rows[0];
// the same deal with no debt, the analysts' plan, other prices and hurdles (the case's inputs, run through the engine)
const spec = { ebitda0: e0, plan: L.plan, fees: LBO.fees, tranches: LBO.tranches, minCash: LBO.minCash, tax: TAX, exitYear: LBO.exitYear, exitMultiple: LBO.exitMultiple };
const allEquity = DL.lbo({ ...spec, tranches: [], ev: L.ev });
const consPlan = (() => { let rev = rev0; return MORROW_FORECAST.growth.map((g) => { const r = rev * (1 + g); const row = { revenue: r, ebitda: r * (MORROW_FORECAST.ebitMargin + MORROW_FORECAST.daShare), da: MORROW_FORECAST.daShare * r, capex: MORROW_FORECAST.capexShare * r, dNwc: MORROW_FORECAST.nwcShare * (r - rev) }; rev = r; return row; }); })();
const cons = DL.lbo({ ...spec, plan: consPlan, ev: L.ev });
const consAllEquity = DL.lbo({ ...spec, plan: consPlan, tranches: [], ev: L.ev });
const consMax = DL.maxEntryForIrr({ ...spec, plan: consPlan, targetIrr: LBO.targetIrr });
const max15 = DL.maxEntryForIrr({ ...spec, targetIrr: 0.15 }), max25 = DL.maxEntryForIrr({ ...spec, targetIrr: 0.25 });
const at38 = DL.lbo({ ...spec, ev: evAt(DEAL.offer) });
const atStrategic = DL.lbo({ ...spec, ev: evAt(D.deal.strategicMax) });
const exitAt = (m) => DL.lbo({ ...spec, exitMultiple: m, ev: L.ev });
const x10 = exitAt(10), x9 = exitAt(9), x12 = exitAt(12);
const sMax = D.deal.strategicMax;
const N = LBO.exitYear;
// the cost of the buyout's levered equity by F05's relevering (debt beta zero), against Ironbridge's hurdle
const debtToEquity = L.debt0 / L.equityIn;
const betaLbo = DL.releverBeta(DL.unleverBeta(MORROW.beta, MORROW.targetDE, TAX), debtToEquity, TAX);
const keLbo = DL.capm({ rf: D.morrow.costOfCapital.rf, beta: betaLbo, mrp: D.morrow.costOfCapital.mrp });

// ---- an independent re-computation of the schedule (for `checks` only): interest on opening balances, tax on EBIT less
// interest, 1% scheduled amortisation of the term loan, then every dollar above the minimum cash sweeps the term loan
const indep = (() => {
  let rev = 853.0, tl = 4.0 * 132.0, nt = 2.0 * 132.0;
  const g = [0.08, 0.075, 0.07, 0.06, 0.05], m = [0.160, 0.165, 0.170, 0.173, 0.175];
  const out = [];
  for (let i = 0; i < 5; i++) {
    const r = rev * (1 + g[i]), ebitda = r * m[i], da = 0.034 * r, capex = 0.038 * r, dNwc = 0.06 * (r - rev);
    const interest = 0.0825 * tl + 0.0925 * nt, tax = 0.25 * Math.max(0, ebitda - da - interest);
    const fcf = ebitda - interest - tax - capex - dNwc;
    const amort = 0.01 * 528, sweep = fcf - amort;
    tl = tl - amort - sweep;
    out.push({ revenue: r, ebitda, da, interest, tax, capex, dNwc, fcf, amort, sweep, tl, nt, lev: (tl + nt - 15) / ebitda, cover: ebitda / interest });
    rev = r;
  }
  return out;
})();
const evIndep = 32 * (40 + [[1.2, 18], [0.9, 26]].reduce((s, [n, k]) => s + n - (n * k) / 32, 0)) + (160 - 36 + 16 + 12 * 0.75 - 20);
const usesIndep = evIndep * 1.02 + 0.025 * 792 + 15;
const outIndep = 11 * indep[4].ebitda - (indep[4].tl + indep[4].nt) + 15;

export default {
  slug: 'leveraged-buyouts',
  title: 'Leveraged buyouts',
  blurb: 'A private-equity firm buys a company with a little equity and a lot of borrowed money, repays the debt from the company’s cash, and sells it a few years later. Model Ironbridge Capital’s proposed buyout of Morrow & Pike: sources and uses, the debt schedule with a cash sweep, the equity’s IRR and multiple, where the gain comes from, the most Ironbridge can pay, and why Harbour Street could pay more.',
  status: 'reviewed',
  objectives: [
    'Explain how a leveraged buyout is financed and build its sources and uses of funds.',
    'Build a buyout’s debt schedule with scheduled amortisation and a cash sweep, and calculate leverage and interest cover each year.',
    'Calculate the sponsor’s IRR and multiple of invested capital and attribute the gain to EBITDA growth, the change in multiple and debt paydown.',
    'Find the highest price a sponsor can pay for a target IRR, and explain why a strategic buyer can often pay more.',
    'Evaluate a buyout’s risks (leverage, the operating plan, the exit multiple, covenants) and summarise the evidence on buyouts’ returns and defaults.',
  ],
  prerequisites: [
    { lesson: 'f07/debt-schedules', why: 'A buyout model is a debt schedule with several layers of debt and a cash sweep, built on the same rules.' },
    { lesson: 'f05/capital-structure', why: 'Leverage, the interest tax shield and the costs of financial distress explain both the appeal and the danger of a buyout.' },
    { lesson: 'f05/investment-criteria', why: 'The sponsor judges the deal by its internal rate of return.' },
    { lesson: 'f10/mergers-and-acquisitions', why: 'Harbour Street’s bid and the most it can pay, given its synergies, are the strategic buyer this lesson compares with.' },
    { lesson: 'f09/bond-features-and-covenants', why: 'Buyout loans and notes carry the covenants, call protection and change-of-control terms met there.' },
  ],
  case: 'lantern',
  concept: [
    { case: `On 14 May 2029 Morrow & Pike’s shares closed at $${f2(und)}. The next day Ironbridge Capital, a private-equity firm, proposed to buy the whole company for $${f2(P)} a share in cash, a premium of ${pc(L.premium)}%. On 4 June Harbour Street Foods made a rival offer of $${f2(DEAL.offer)}. Morrow & Pike’s board must now judge both, and the question for this lesson is Ironbridge’s: how does a private-equity firm decide what a company is worth to it, and why could it not simply bid more? (Ironbridge, its plan and its financing are fictional, like everything about Morrow & Pike and Harbour Street.)` },
    { h: 'What a leveraged buyout is' },
    { p: `In a <g>leveraged buyout</g> (LBO), a specialised investment firm buys a company with a relatively small amount of equity and a large amount of borrowed money. Kaplan and Strömberg’s survey of the evidence describes the typical deal this way: a buyout of a public company pays a premium of 15 to 50 percent over the share price, and is financed with 60 to 90 percent debt, including a senior secured loan arranged by banks and often a junior, unsecured layer of high-yield bonds or mezzanine debt; the firm’s funds put up the remaining 10 to 40 percent as equity. The buyer is called the <g>private-equity sponsor</g>. It raises its funds from pension funds, endowments and other investors, buys control of a mature company, runs it for a few years and then sells it, to another company, to another sponsor or to the stock market.` },
    { p: `Three things make the structure work. The company’s own cash flow pays the interest and repays the debt, so every dollar of debt repaid becomes a dollar of the sponsor’s equity. Interest is deductible, so the government shares in the cost of the debt (F05’s <g>interest tax shield</g>). And because the sponsor puts in only part of the price, a given rise in the company’s value is a much larger percentage gain on its equity: leverage, in exactly F05’s sense.` },
    { h: 'Sources and uses' },
    { p: `Every buyout starts with a table of <g>sources and uses</g>: what the money is spent on, and where it comes from. The two columns must be equal. At $${f2(P)} a share, Ironbridge buys ${f2(dil)} million diluted shares (the ${f0(MORROW.shares)} million shares plus the options in the money at $${f2(P)}, by the treasury-stock method of this course’s first lesson), so the equity costs $${f1(equityPrice)} million. It must also repay or take over Morrow & Pike’s other claims: $${f0(B.debt)} million of debt less $${f0(B.cash)} million of cash, the $${f0(B.minorities)} million minority interest and the $${f0(B.pensionAfterTax)} million after-tax pension deficit, less the $${f0(B.associates)} million stake in an associate that comes with the company. That is $${f0(claims)} million, and the enterprise value at the proposed price is $${f1(L.ev)} million, ${f2(L.entryMultiple)} times Morrow & Pike’s EBITDA for the twelve months to June 2029 ($${f1(e0)} million).` },
    { table: {
      caption: `Ironbridge Capital’s buyout of Morrow & Pike at $${f2(P)} a share: sources and uses ($ millions; fictional)`,
      head: ['Uses', '$m', 'Sources', '$m'],
      rows: [
        ['Enterprise value (equity $' + f1(equityPrice) + 'm + other claims $' + f0(claims) + 'm)', f1(U.ev), `${TL.name}, ${f1(TL.multiple)}× LTM EBITDA, ${pc(TL.rate, 2)}%`, f1(tl0)],
        [`Transaction fees (${pc(LBO.fees.transaction, 0)}% of EV)`, f1(U.transactionFees), `${NT.name}, ${f1(NT.multiple)}× LTM EBITDA, ${pc(NT.rate, 2)}%`, f1(nt0)],
        [`Financing fees (${pc(LBO.fees.financing, 1)}% of the debt)`, f1(U.financingFees), 'Sponsor’s equity', f1(L.equityIn)],
        ['Minimum cash left in the business', f1(U.cash), '', ''],
      ],
      foot: [['<b>Total uses</b>', `<b>${f1(U.total)}</b>`, '<b>Total sources</b>', `<b>${f1(L.sources.total)}</b>`]],
      align: ['l', 'r', 'l', 'r'],
    } },
    { p: `The lenders set the debt as multiples of EBITDA: $${f0(tl0)} million of senior term loan (${f1(TL.multiple)} times) and $${f0(nt0)} million of senior notes (${f1(NT.multiple)} times), ${f1(L.leverage0)} times in all. The sponsor’s equity is whatever is left: $${f1(L.equityIn)} million, ${pc(L.equityIn / U.total)}% of the total, so debt funds only ${pc(1 - L.equityIn / U.total, 0)}%. That is more equity than in Kaplan and Strömberg’s typical deal. The fairer comparison is with recent buyouts, and Ironbridge’s share is still high: they find that equity funded 10 to 15 percent of US public-to-private buyouts in the 1980s wave but roughly 30 percent in the wave that ended in 2007, when prices relative to EBITDA were higher and debt levels lower. The reason is the same here, pushed further. Lenders size the debt as a multiple of EBITDA, not as a share of the price, and Morrow & Pike costs ${f2(L.entryMultiple)} times its EBITDA: every turn of EBITDA paid above the ${f1(L.leverage0)} turns the lenders provide must come from the sponsor.` },
    { h: 'From entry to exit' },
    { p: `Ironbridge’s model assumes the buyout closes on 30 June 2029 and runs five years to June 2034 on its own operating plan, which is more ambitious than the analysts’: revenue growth of ${LBO.plan.growth.map((g) => `${pc(g)}%`).join(', ')}, and the EBITDA margin raised from ${pc(ltmMargin)}% to ${pc(LBO.plan.ebitdaMargin.at(-1))}% by buying, roasting and distributing more cheaply, with capital spending held at ${pc(LBO.plan.capexShare)}% of revenue. Each year the cash left after interest, tax, capital spending and working capital first pays the term loan’s scheduled ${pc(TL.amort, 0)}% amortisation and then is swept into repaying more of it, keeping $${f0(LBO.minCash)} million of cash. At the end, Ironbridge assumes it sells the company at ${f1(LBO.exitMultiple)} times EBITDA.` },
    { p: `If all that happens, EBITDA reaches $${f1(R.exitEbitda)} million, the company sells for $${f1(R.exitEv)} million, and after repaying the $${f1(R.exitDebt)} million of debt still outstanding and keeping the $${f0(R.exitCash)} million of cash, Ironbridge’s equity is worth $${f1(L.equityOut)} million: ${f2(L.moic)} times the $${f1(L.equityIn)} million it put in. Over five years that is an internal rate of return of ${pc(L.irr)}% a year, just above the ${pc(LBO.targetIrr, 0)}% Ironbridge requires. The proposal is not a guess at what the shares are worth; it is close to the most Ironbridge can pay and still earn its required return.` },
  ],
  theory: [
    { h: 'The debt schedule and the cash sweep' },
    { p: `The model is F07’s <g>debt schedule</g> with two layers of debt. Interest is charged on each layer’s opening balance (which avoids the circularity of interest depending on repayments made during the year), tax is ${pc(TAX, 0)}% of EBIT less interest, and the year’s free cash flow after interest and tax repays debt in a set order. The term loan’s ${pc(TL.amort, 0)}% scheduled amortisation ($${f2(y1.mandatory[0])} million a year) comes first. Then a <g>cash sweep</g> applies the rest of the cash above the minimum to prepay the term loan. The notes are not swept: like most bonds they are repaid at maturity and are protected from early call (F09). Term-loan agreements commonly require part of each year’s excess cash to be used this way; Ironbridge’s model sweeps all of it. That suits the lenders, who are repaid sooner, and the sponsor, whose interest bill falls.` },
    { table: {
      caption: 'Ironbridge’s plan and debt schedule, years to 30 June ($ millions; fictional)',
      head: ['Year', 'EBITDA', 'Interest', 'Tax', 'Free cash flow', 'Term loan at year end', 'Net debt ÷ EBITDA'],
      rows: rows.map((r, i) => [LBO.plan.years[i], f1(r.ebitda), f1(r.interestTotal), f1(r.tax), f1(r.fcf), f1(r.close[0]), `${f2(r.leverage)}×`]),
      note: `Free cash flow = EBITDA − interest − tax − capital spending − increase in working capital. The notes stay at $${f0(nt0)} million throughout; the term loan falls from $${f0(tl0)} million.`,
      align: ['l', 'r', 'r', 'r', 'r', 'r', 'r'],
    } },
    { p: `Two numbers in the first year show how tight a buyout is. Interest of $${f1(y1.interestTotal)} million takes almost half of EBITDA: interest cover, measured as lenders to buyouts usually measure it (EBITDA ÷ interest, where F03’s <g>interest coverage ratio</g> uses EBIT), is only ${f2(y1.coverage)} times. And net debt is still ${f2(y1.leverage)} times EBITDA after a year. As the debt is repaid and EBITDA grows, coverage rises to ${f2(last.coverage)} times and leverage falls to ${f2(last.leverage)} times by the exit. The interest also saves tax: in the first year the deduction is worth ${pc(TAX, 0)}% × $${f1(y1.interestTotal)} million = $${f1(TAX * y1.interestTotal)} million.` },
    { h: 'Returns: IRR and the multiple of invested capital' },
    { p: `A sponsor judges a deal by two measures of its equity’s return. The <g>multiple of invested capital</g> (MOIC, also called the money multiple) is the equity it takes out divided by the equity it put in. The IRR is the rate that makes the present value of the equity flows zero (F05). When, as here, the only flows are one investment and one exit <i>N</i> years later, the IRR follows directly from the multiple: IRR = MOIC<sup>1/<i>N</i></sup> − 1, so ${f2(L.moic)}<sup>1/${N}</sup> − 1 = ${pc(L.irr)}%. The two measures can disagree: a multiple of ${f2(L.moic)} earned over three years would be an IRR of ${pc(L.moic ** (1 / 3) - 1)}%, and over seven years ${pc(L.moic ** (1 / 7) - 1)}%. Sponsors watch both, because their investors are paid in dollars (the multiple) but compare funds by the rate (the IRR).` },
    { h: 'Where the gain comes from' },
    { p: `Ironbridge’s equity grows from $${f1(L.equityIn)} million to $${f1(L.equityOut)} million, a gain of $${f1(R.gain)} million. A standard way to explain it splits the change in equity value into three sources, less the fees paid at the start:` },
    { list: [
      `<b>EBITDA growth</b>, valued at the entry multiple: ($${f1(R.exitEbitda)} − $${f1(e0)} million) × ${f2(L.entryMultiple)} = $${f1(A.ebitdaGrowth)} million.`,
      `<b>Change in the multiple</b>, on the exit EBITDA: (${f2(LBO.exitMultiple)} − ${f2(L.entryMultiple)}) × $${f1(R.exitEbitda)} million = $${f1(A.multiple)} million.`,
      `<b>Debt paydown</b>, the fall in net debt: from $${f1(L.debt0 - LBO.minCash)} million to $${f1(R.exitDebt - R.exitCash)} million, $${f1(A.deleveraging)} million.`,
      `<b>Fees</b> paid at entry: −$${f1(-A.fees)} million.`,
    ] },
    { p: `They add up to $${f1(A.total)} million, the whole gain. Here ${pc(A.ebitdaGrowth / A.total, 0)}% comes from EBITDA growth, almost all of it from Ironbridge’s plan to raise margins and keep growing; the exit multiple is barely above the entry multiple, a deliberately cautious assumption, so multiple expansion adds only ${pc(A.multiple / A.total, 0)}%. Debt paydown adds ${pc(A.deleveraging / A.total, 0)}%. The split is a convention (valuing EBITDA growth at the exit multiple instead would move a little from one bucket to the other), but it answers the investment committee’s real question: how much of the return depends on things the sponsor controls, and how much on the market paying a higher multiple later.` },
    { h: 'What leverage does to the return' },
    { p: `Leverage magnifies returns in both directions. Bought with no debt at all, the same company on the same plan would need $${f1(allEquity.equityIn)} million of equity and return ${f2(allEquity.moic)} times, an IRR of ${pc(allEquity.irr)}%: leverage adds ${pc(L.irr - allEquity.irr)} points. On the analysts’ plan (F06’s path, with margins flat at ${pc(MORROW_FORECAST.ebitMargin + MORROW_FORECAST.daShare)}%), the levered IRR falls to ${pc(cons.irr)}% and the unlevered one to ${pc(consAllEquity.irr)}%, and with exit EBITDA of $${f1(cons.exitEbitda)} million the debt still outstanding at the exit is $${f1(cons.exitDebt)} million. The plan is where the risk is: Ironbridge earns its ${pc(LBO.targetIrr, 0)}% only if it raises Morrow & Pike’s EBITDA margin by ${f1((LBO.plan.ebitdaMargin.at(-1) - (MORROW_FORECAST.ebitMargin + MORROW_FORECAST.daShare)) * 100)} points.` },
    { table: {
      caption: `IRR on Ironbridge’s equity at $${f2(P)} a share: plan and leverage (fictional)`,
      head: ['Operating plan', `With ${f1(L.leverage0)}× debt`, 'With no debt'],
      rows: [['Ironbridge’s plan', `${pc(L.irr)}%`, `${pc(allEquity.irr)}%`], ['Analysts’ plan', `${pc(cons.irr)}%`, `${pc(consAllEquity.irr)}%`]],
      align: ['l', 'r', 'r'],
    } },
    { p: `Leverage raises the expected return because it raises the equity’s risk, as Modigliani and Miller’s second proposition says (F05): the extra return is mostly payment for bearing more risk, not value created. What leverage can create is the tax shield, and discipline: Kaplan and Strömberg, following Jensen (1986), argue that having to make interest and principal payments puts pressure on managers of mature companies not to waste free cash flow. What it destroys, if it is too high, is value lost to costly <g>financial distress</g>.` },
    { h: 'The most the sponsor can pay' },
    { p: `Turn the model round: instead of the IRR at a given price, find the highest price that still gives the target IRR. A higher price means a higher entry multiple, more fees and, with the debt fixed at ${f1(L.leverage0)} times EBITDA, more equity for the same exit proceeds, so the IRR falls as the price rises, and the price that gives exactly ${pc(LBO.targetIrr, 0)}% can be found by bisection. For Ironbridge it is an entry multiple of ${f2(L.max.entryMultiple)} times LTM EBITDA, an enterprise value of $${f1(L.max.ev)} million and $${f2(L.max.perShare)} a share. Ironbridge’s $${f2(P)} proposal leaves it almost nothing in hand.` },
    { table: {
      caption: 'Ironbridge’s maximum price and the IRR at other prices (fictional)',
      head: ['Case', 'Price a share', 'IRR'],
      rows: [
        [`Target IRR ${pc(0.25, 0)}%`, usd(perShareOf(max25.ev)), `${pc(0.25, 0)}%`],
        [`Target IRR ${pc(LBO.targetIrr, 0)}% (Ironbridge’s hurdle)`, usd(L.max.perShare), `${pc(LBO.targetIrr, 0)}%`],
        [`Target IRR ${pc(0.15, 0)}%`, usd(perShareOf(max15.ev)), `${pc(0.15, 0)}%`],
        ['Harbour Street’s maximum, with its synergies', usd(sMax), `${pc(atStrategic.irr)}%`],
        ['Harbour Street’s offer', usd(DEAL.offer), `${pc(at38.irr)}%`],
        [`Target IRR ${pc(LBO.targetIrr, 0)}% on the analysts’ plan`, usd(perShareOf(consMax.ev)), `${pc(LBO.targetIrr, 0)}%`],
      ],
      align: ['l', 'r', 'r'],
    } },
    { h: 'Strategic and financial buyers' },
    { p: `The M&A lesson found that Harbour Street, as a strategic buyer, could pay up to $${f2(sMax)} a share: Morrow & Pike’s standalone value plus the present value of the cost and revenue synergies, less fees. At ${pc(LBO.targetIrr, 0)}% Ironbridge can pay only $${f2(L.max.perShare)}. A financial buyer has no coffee brand to feed with Morrow & Pike’s beans and no head office to merge, so it has no synergies (worth $${f2(D.deal.synergyPerShare)} a share to Harbour Street before fees); what it brings instead is cheaper operations (if its plan is right), leverage and a tax shield.` },
    { p: `The two buyers also measure value with different yardsticks. Harbour Street discounts Morrow & Pike’s free cash flows on the analysts’ plan at Morrow & Pike’s cost of capital (a WACC of ${pc(D.morrow.costOfCapital.wacc, 2)}%), which gives a standalone value of $${f2(D.morrow.perShare)} a share, and adds the synergies. Ironbridge asks whether its equity earns a <g>hurdle rate</g> of ${pc(LBO.targetIrr, 0)}%. That hurdle is not a cost of capital in F05’s sense. It is a target IRR on highly levered equity, and it sits well above even that equity’s cost: relevering Morrow & Pike’s beta (F05) from ${f2(MORROW.beta)} at a debt-to-equity ratio of ${f2(MORROW.targetDE)} to the buyout’s ${f2(debtToEquity)} ($${f0(L.debt0)} million ÷ $${f1(L.equityIn)} million) gives a beta of about ${f2(betaLbo)} and a cost of equity of about ${pc(keLbo, 0)}%. The gap pays for things a cost of capital leaves out: the fund’s fees (Kaplan and Strömberg cite an estimate that they are worth about $19 in present value per $100 of capital under management for the median fund), the stake’s illiquidity, and the risk that the sponsor’s own plan is too optimistic. So Ironbridge reaches $${f2(L.max.perShare)}, above the standalone value, only because its plan is richer than the analysts’; Harbour Street reaches $${f2(sMax)} because of its synergies and its lower discount rate.` },
    { p: `That is also why financial buyers outbid strategic ones at some times and not others. If Ironbridge would accept ${pc(0.15, 0)}%, it could pay $${f2(perShareOf(max15.ev))}, more than Harbour Street’s maximum. Cheap and plentiful debt has the same effect: Kaplan and Strömberg note that spreads on buyout loans rose from roughly 250 to 500 basis points over the benchmark between 2006 and 2008, and estimate that, if debt funds 70 percent of the price for eight years, mispricing of 250 basis points would let a buyer pay roughly 10 percent more. When credit is cheap, sponsors can pay strategic prices; when it tightens, buyouts fall away, as they did after June 2007.` },
    { h: 'Risks' },
    { list: [
      `<b>The plan.</b> Most of the return depends on raising margins. On the analysts’ plan the IRR is ${pc(cons.irr)}%, and the price that gives ${pc(LBO.targetIrr, 0)}% falls to $${f2(perShareOf(consMax.ev))}.`,
      `<b>The exit multiple.</b> Selling at ${f0(10)} times EBITDA instead of ${f0(LBO.exitMultiple)} would cut the IRR to ${pc(x10.irr)}%; at ${f0(9)} times, to ${pc(x9.irr)}%. Buying at a high multiple and assuming a higher one at the exit is the classic way to make a model show a good return.`,
      `<b>Leverage and covenants.</b> With coverage of ${f2(y1.coverage)} times, a fall in EBITDA quickly threatens the term loan’s maintenance covenants (F09); a breach hands control of the next steps to the lenders. The next lesson follows a company down that road.`,
      '<b>Interest rates and refinancing.</b> Ironbridge’s term loan is priced at a margin over a floating benchmark rate, which this case treats as fixed: in practice higher rates would raise interest just when coverage is thinnest. Debt that cannot be refinanced on maturity must be repaid from a sale, whatever the market is paying then.',
      '<b>Change of control.</b> A buyout is a change of control, which can trigger puts on the target’s existing bonds (F09’s change-of-control put at 101) and so add to the cash needed at closing.',
    ] },
    { h: 'The evidence' },
    { p: 'Kaplan and Strömberg group what sponsors do to their companies as financial, governance and operational engineering: leverage and large equity stakes for managers; small, active boards that replace managers who disappoint; and industry and operating expertise applied to the business. They find the evidence consistent overall with significant operating improvements after buyouts, but warn that it should be read with caution, partly because performance data on private companies are often missing. They also cite evidence that private-equity firms pay lower premiums than public-company buyers in cash acquisitions. Of the buyouts in their sample that had been exited, 38 percent were sold to a strategic buyer, 24 percent to another private-equity fund and 14 percent through a stock-market listing.' },
    { p: 'Defaults are fewer than the leverage suggests. In their sample, 6 percent of buyouts had ended in bankruptcy or reorganisation, and 7 percent of those made before 2003 (later deals may not yet have had time to fail); with an average holding period of six years, they put the annual default rate at 1.2 percent, below the 1.6 percent Moody’s reported for all US corporate bond issuers from 1980 to 2002, while warning that some distress may go unrecorded. And investors in buyout funds do not obviously beat the stock market after fees: the study they cite (Kaplan and Schoar, 2005) found that investors earned slightly less than the S&amp;P 500 net of fees, on average, though more before fees, and with no adjustment for risk.' },
  ],
  formulas: [
    { id: 'lb-sources-uses', name: 'Sources and uses of a buyout',
      tex: String.raw`EV + F_T + F_D + C_{\min} = D + E_0`,
      where: [[String.raw`EV`, 'Enterprise value paid: equity price × diluted shares plus the other claims repaid or assumed', '$'], [String.raw`F_T`, 'Transaction fees (a share of EV)', '$'], [String.raw`F_D`, 'Financing fees (a share of the debt raised)', '$'], [String.raw`C_{\min}`, 'Minimum cash left in the company', '$'], [String.raw`D`, 'Debt raised, usually set as multiples of EBITDA', '$'], [String.raw`E_0`, 'Sponsor’s equity: what is left to fund', '$']],
      assumptions: 'Uses equal sources; any other use (a premium to repay bonds early, say) is added on the left.' },
    { id: 'lb-fcf', name: 'Cash available to repay debt in a year',
      tex: String.raw`FCF_t = EBITDA_t - I_t - T\,\max(0,\ EBITDA_t - DA_t - I_t) - CapEx_t - \Delta NWC_t`,
      where: [[String.raw`FCF_t`, 'Free cash flow after interest and tax in year t', '$'], [String.raw`I_t`, 'Interest on the opening balances of all the debt', '$'], [String.raw`T`, 'Tax rate', ''], [String.raw`DA_t`, 'Depreciation and amortisation', '$'], [String.raw`CapEx_t`, 'Capital spending', '$'], [String.raw`\Delta NWC_t`, 'Increase in net working capital', '$']],
      assumptions: 'Interest on opening balances (no circularity); no tax loss carried forward. FCF first pays scheduled amortisation; the rest above the minimum cash is swept into the senior loan.' },
    { id: 'lb-returns', name: 'Sponsor’s returns',
      tex: String.raw`MOIC = \frac{E_N}{E_0}, \qquad IRR = MOIC^{1/N} - 1, \qquad E_N = m_N \times EBITDA_N - D_N + C_N`,
      where: [[String.raw`E_N`, 'Equity value at the exit', '$'], [String.raw`m_N`, 'Exit multiple of EBITDA', ''], [String.raw`D_N, C_N`, 'Debt outstanding and cash at the exit', '$'], [String.raw`N`, 'Years from entry to exit', 'years']],
      assumptions: 'The sponsor puts in equity once and takes it out once; with dividends or extra equity along the way, solve for the IRR of all the flows.' },
    { id: 'lb-attribution', name: 'Value-creation attribution',
      tex: String.raw`E_N - E_0 = (EBITDA_N - EBITDA_0)\,m_0 + (m_N - m_0)\,EBITDA_N + (ND_0 - ND_N) - \text{fees}`,
      where: [[String.raw`E_0, E_N`, 'Sponsor’s equity put in at entry and taken out at the exit', '$'], [String.raw`EBITDA_0, EBITDA_N`, 'EBITDA at entry (LTM) and in the exit year', '$'], [String.raw`m_0`, 'Entry multiple: EV ÷ EBITDA at entry', ''], [String.raw`m_N`, 'Exit multiple', ''], [String.raw`ND_0, ND_N`, 'Net debt (debt − cash) just after entry and at the exit', '$'], [String.raw`\text{fees}`, 'Transaction and financing fees (and any other uses beyond EV and cash)', '$']],
      note: 'An identity: the three parts less fees always add up to the gain. Valuing EBITDA growth at the exit multiple instead is an equally valid convention.' },
  ],
  examples: [
    { level: 'simple', title: `Sources and uses at $${f2(P)} a share`, fictional: true,
      setup: `Ironbridge offers $${f2(P)} a share. Morrow & Pike has ${f0(MORROW.shares)} million shares and options on ${MORROW.options.map((o) => `${f1(o.n)} million at $${f2(o.strike)}`).join(', ')}. Its other claims, net, are $${f0(claims)} million. LTM EBITDA is $${f1(e0)} million. Fees are ${pc(LBO.fees.transaction, 0)}% of EV and ${pc(LBO.fees.financing, 1)}% of the debt; the debt is ${f1(L.leverage0)} times LTM EBITDA; $${f0(LBO.minCash)} million of cash stays in the business. How much equity must Ironbridge put in?`,
      steps: [
        `Diluted shares by the treasury-stock method: only the options with strikes below $${f2(P)} are in the money. They add ${inMoney.map((o) => `${f1(o.n)} × (1 − ${f0(o.strike)}/${f0(P)})`).join(' + ')} = ${f2(dil - MORROW.shares)} million shares, so ${f2(dil)} million in all, and the equity costs $${f2(P)} × ${f2(dil)} = $${f1(equityPrice)} million.`,
        `Enterprise value: $${f1(equityPrice)} + $${f0(claims)} = $${f1(L.ev)} million, ${f2(L.entryMultiple)} times LTM EBITDA.`,
        `Debt: ${f1(L.leverage0)} × $${f1(e0)} = $${f1(L.debt0)} million. Fees: ${pc(LBO.fees.transaction, 0)}% × $${f1(L.ev)} = $${f1(U.transactionFees)} million and ${pc(LBO.fees.financing, 1)}% × $${f1(L.debt0)} = $${f1(U.financingFees)} million.`,
        `Uses: $${f1(L.ev)} + $${f1(U.transactionFees)} + $${f1(U.financingFees)} + $${f0(U.cash)} = $${f1(U.total)} million. Equity = uses − debt = $${f1(U.total)} − $${f1(L.debt0)} = $${f1(L.equityIn)} million.`,
      ],
      answer: `$${f1(L.equityIn)} million of equity, ${pc(L.equityIn / U.total)}% of the $${f1(U.total)} million needed.`,
      interpretation: `Every extra dollar of price is paid entirely by the sponsor (plus ${pc(LBO.fees.transaction, 0)} cents of fees), because the lenders lend against EBITDA, not against the price.` },
    { level: 'challenging', title: 'The first year, the exit and the attribution', fictional: true,
      setup: `In Ironbridge’s first year EBITDA is $${f2(y1.ebitda)} million, depreciation $${f2(y1.da)} million, capital spending $${f2(y1.capex)} million and the increase in working capital $${f2(y1.dNwc)} million. The term loan ($${f0(tl0)} million at ${pc(TL.rate, 2)}%) amortises ${pc(TL.amort, 0)}% a year and takes the sweep; the notes ($${f0(nt0)} million at ${pc(NT.rate, 2)}%) do not. Work through year 1, then find the IRR and explain the gain if exit EBITDA is $${f1(R.exitEbitda)} million, the exit multiple ${f1(LBO.exitMultiple)} and the debt at the exit $${f1(R.exitDebt)} million with $${f0(R.exitCash)} million of cash.`,
      steps: [
        `Interest on opening balances: ${pc(TL.rate, 2)}% × $${f0(tl0)} = $${f2(y1.interest[0])} million and ${pc(NT.rate, 2)}% × $${f0(nt0)} = $${f2(y1.interest[1])} million, $${f2(y1.interestTotal)} million in all.`,
        `Tax: ${pc(TAX, 0)}% × ($${f2(y1.ebitda)} − $${f2(y1.da)} − $${f2(y1.interestTotal)}) = ${pc(TAX, 0)}% × $${f2(y1.taxable)} = $${f2(y1.tax)} million.`,
        `Free cash flow: $${f2(y1.ebitda)} − $${f2(y1.interestTotal)} − $${f2(y1.tax)} − $${f2(y1.capex)} − $${f2(y1.dNwc)} = $${f2(y1.fcf)} million. Scheduled amortisation takes $${f2(y1.mandatory[0])} million and the sweep the other $${f2(y1.swept[0])} million, so the term loan ends the year at $${f2(y1.close[0])} million.`,
        `Exit: ${f1(LBO.exitMultiple)} × $${f1(R.exitEbitda)} = $${f1(R.exitEv)} million; less debt $${f1(R.exitDebt)} million, plus cash $${f0(R.exitCash)} million, leaves equity of $${f1(L.equityOut)} million. MOIC = $${f1(L.equityOut)} ÷ $${f1(L.equityIn)} = ${f2(L.moic)}; IRR = ${f2(L.moic)}<sup>1/${N}</sup> − 1 = ${pc(L.irr)}%.`,
        `Attribution: EBITDA growth $${f1(A.ebitdaGrowth)} million + multiple $${f1(A.multiple)} million + debt paydown $${f1(A.deleveraging)} million − fees $${f1(-A.fees)} million = $${f1(A.total)} million = $${f1(L.equityOut)} − $${f1(L.equityIn)}.`,
      ],
      answer: `IRR ${pc(L.irr)}%, MOIC ${f2(L.moic)}; ${pc(A.ebitdaGrowth / A.total, 0)}% of the $${f1(R.gain)} million gain comes from EBITDA growth.`,
      interpretation: `The return rests on the operating plan. The sweep matters too: each dollar used to repay the ${pc(TL.rate, 2)}% term loan early earns the equity that rate (${pc(TL.rate * (1 - TAX), 2)}% after the tax deduction it gives up), with the low risk of a senior loan, and cuts the next year’s interest.` },
    { level: 'applied', title: 'Should Ironbridge raise its bid to match Harbour Street?', fictional: true,
      setup: `Harbour Street has offered $${f2(DEAL.offer)}. Ironbridge’s partners ask whether to raise their $${f2(P)} proposal. Use the model on Ironbridge’s plan and on the analysts’, and compare with what Harbour Street can afford.`,
      steps: [
        `At $${f2(DEAL.offer)} the enterprise value is $${f2(DEAL.offer)} × ${f2(dilAt(DEAL.offer))} million diluted shares + $${f0(claims)} million = $${f1(at38.ev)} million, ${f2(at38.entryMultiple)} times LTM EBITDA. With the same debt the equity needed rises to $${f1(at38.equityIn)} million and the IRR falls to ${pc(at38.irr)}% (MOIC ${f2(at38.moic)}).`,
        `The most Ironbridge can pay for ${pc(LBO.targetIrr, 0)}% is $${f2(L.max.perShare)}; on the analysts’ plan, only $${f2(perShareOf(consMax.ev))}.`,
        `Harbour Street’s synergies justify up to $${f2(sMax)} (the M&A lesson); at that price Ironbridge would earn ${pc(atStrategic.irr)}%.`,
        `To reach $${f2(DEAL.offer)} at ${pc(LBO.targetIrr, 0)}% Ironbridge would need a higher exit multiple, more debt or a better plan, each of which adds risk rather than value.`,
      ],
      answer: `Do not match. At $${f2(DEAL.offer)} the IRR is ${pc(at38.irr)}%, far below the ${pc(LBO.targetIrr, 0)}% hurdle; Ironbridge’s walk-away price is about $${f2(L.max.perShare)}.`,
      interpretation: `Harbour Street’s offer is above even the $${f2(sMax)} its synergies justify, so Morrow & Pike’s shareholders should take it if it is firm. Ironbridge’s discipline is the point of a hurdle rate: a sponsor that bid up to the strategic buyer’s price would be paying for synergies it cannot get.` },
  ],
  demo: [
    { widget: 'lb-returns', intro: 'Change the price, the debt and the exit multiple, and how much of Ironbridge’s margin plan is achieved. Watch how much of the IRR depends on the plan and the exit, and how leverage raises the IRR when things go well and cuts it faster when they do not.' },
    { widget: 'lb-maxprice', intro: 'Set Ironbridge’s target IRR and exit multiple and find the highest price it can pay. Compare it with Harbour Street’s maximum: where does the financial buyer overtake the strategic one?' },
  ],
  mistakes: [
    { title: 'Treating the IRR as the value created', html: `A levered IRR of ${pc(L.irr)}% against an unlevered ${pc(allEquity.irr)}% on the same plan does not mean debt created ${pc(L.irr - allEquity.irr)} points of value. Most of the difference is payment for the extra risk the equity bears (F05’s Modigliani–Miller). The value debt adds is the tax shield, net of the expected costs of distress.` },
    { title: 'Assuming the exit multiple will rise', html: `An exit multiple above the entry multiple makes almost any deal look good, and it is the one input the sponsor controls least. Ironbridge assumes ${f1(LBO.exitMultiple)} times against ${f2(L.entryMultiple)} at entry; at ${f0(10)} times its IRR falls to ${pc(x10.irr)}%. Test the return at an exit multiple no higher than the entry one.` },
    { title: 'Forgetting fees and the minimum cash', html: `Uses are not just the price: Ironbridge’s fees and minimum cash add $${f1(U.total - U.ev)} million, all of it funded with equity. Leaving them out overstates the IRR.` },
    { title: 'Reading the IRR without the multiple, or the multiple without the time', html: `A ${f2(L.moic)} multiple is ${pc(L.irr)}% a year over five years but ${pc(L.moic ** (1 / 7) - 1)}% over seven. An IRR alone can hide a small dollar gain made quickly. Quote both.` },
    { title: 'Sweeping cash into the notes', html: 'Bonds usually cannot be prepaid without a call premium, and are often protected from calls for years (F09). The cash sweep goes to the prepayable senior loan, even though here it is the cheaper debt. A model that repays the 9.25% notes first shows interest savings the company could not in fact make, and ignores the call premium it would have to pay.' },
  ],
  application: [
    { p: `<b>The sponsor’s investment committee.</b> Ironbridge’s deal team presents the model as a range, not a number: the IRR on its plan and on the analysts’, at exit multiples from ${f0(9)} to ${f0(12)} times (${pc(x9.irr)}% to ${pc(x12.irr)}% on its plan), and the price at which each case still clears the hurdle. The committee approves a maximum price, here about $${f2(L.max.perShare)}, and the team does not go above it, however strongly it wants to win.` },
    { p: `<b>The lenders’ credit committee.</b> The banks arranging the term loan look at the same model from the other side: debt of ${f1(L.leverage0)} times EBITDA, interest cover of ${f2(y1.coverage)} times in the first year, and how quickly the sweep brings leverage down (to ${f2(rows[2].leverage)} times after three years on Ironbridge’s plan). They set covenants with headroom against the plan and ask how much EBITDA could fall before the company could not pay its interest.` },
    { p: '<b>The target’s board.</b> Morrow & Pike’s directors compare each offer with the value of the shares on their own (the standalone DCF earlier in this course) and with what other buyers could pay. A buyout’s IRR math tells them roughly where a sponsor will stop, which helps them judge whether to run an auction and how hard to push. Managers who might join the sponsor and receive equity have a conflict of interest, which is why such boards usually form a committee of independent directors to negotiate.' },
    { case: `Ironbridge’s committee keeps its limit near $${f2(L.max.perShare)} and does not raise its proposal; Harbour Street’s $${f2(DEAL.offer)} offer stands. The other company in this module is not so lucky. Kestrel Retail, the B-rated issuer of F09’s 8.50% notes, borrowed heavily and then lost sales; the next lesson follows what happens to its lenders and shareholders when a leveraged company cannot pay.` },
  ],
  summary: [
    'In a leveraged buyout a private-equity sponsor buys a company with a little equity and a lot of debt (typically 60–90% of the price), repays the debt from the company’s cash and sells it a few years later.',
    `Sources equal uses: the price (EV), fees and minimum cash are funded by debt set as multiples of EBITDA, and the sponsor’s equity is the balance: $${f1(L.equityIn)} million of $${f1(U.total)} million for Morrow & Pike.`,
    'The debt schedule charges interest on opening balances, pays scheduled amortisation, then sweeps spare cash into the senior loan.',
    `MOIC = equity out ÷ equity in; with one entry and one exit, IRR = MOIC<sup>1/<i>N</i></sup> − 1: ${f2(L.moic)} and ${pc(L.irr)}% for Ironbridge.`,
    'The gain splits into EBITDA growth at the entry multiple, the change in multiple on exit EBITDA and debt paydown, less fees.',
    `The maximum price for a target IRR comes from solving the model backwards: $${f2(L.max.perShare)} a share at ${pc(LBO.targetIrr, 0)}%. A strategic buyer with synergies (Harbour Street, $${f2(sMax)}) can usually pay more, unless the sponsor accepts a lower return or credit is cheap.`,
    'Leverage magnifies returns both ways; the operating plan and the exit multiple carry most of the risk.',
  ],
  glossary: [
    { term: 'Leveraged buyout', def: 'The purchase of a company by a specialised investment firm using a relatively small amount of equity and a large amount of debt, which the company’s own cash flows are expected to service and repay. Abbreviated LBO.' },
    { term: 'Private-equity sponsor', def: 'The investment firm that buys and controls a company in a leveraged buyout, investing equity from the funds it raises from pension funds, endowments and other investors.' },
    { term: 'Sources and uses', def: 'A table showing what the money in a transaction is spent on (price, fees, cash) and where it comes from (each layer of debt and the equity); the two totals must be equal.' },
    { term: 'Cash sweep', def: 'A requirement, usually in a loan agreement, that cash left after scheduled payments (above a minimum balance) be used to repay debt early, normally the senior loan.' },
    { term: 'Hurdle rate', def: 'The minimum return an investor requires before it will make an investment. A private-equity sponsor’s hurdle is a target IRR on its levered equity, usually set above that equity’s cost of capital.' },
    { term: 'Multiple of invested capital', def: 'The cash an equity investor receives from an investment divided by the cash it put in. Abbreviated MOIC; also called the money multiple.' },
  ],
  references: [
    { text: 'Kaplan, S. N. &amp; Strömberg, P. (2009). “Leveraged Buyouts and Private Equity”. <i>Journal of Economic Perspectives</i>, 23(1), 121–146 (article page, American Economic Association).', url: 'https://www.aeaweb.org/articles?id=10.1257/jep.23.1.121', checked: '2026-12-18' },
    { text: 'Kaplan, S. N. &amp; Strömberg, P. (2009). “Leveraged Buyouts and Private Equity”, full text (the journal’s typeset proof, EconStor copy).', url: 'https://www.econstor.eu/bitstream/10419/262630/1/wp228.pdf', checked: '2026-12-18' },
  ],
  checks: [
    // the offer
    { what: 'Undisturbed price', value: 29.00, shown: 29.00 },
    { what: 'Proposal', value: 32.00, shown: 32.00 },
    { what: 'Harbour offer', value: 38.00, shown: 38.00 },
    { what: 'Premium', value: (32 / 29 - 1) * 100, shown: 10.3, tol: 0.05 },
    { what: 'Diluted shares at $32', value: 40 + 1.2 * (1 - 18 / 32) + 0.9 * (1 - 26 / 32), shown: 40.69 },
    { what: 'Option shares added', value: 1.2 * (1 - 18 / 32) + 0.9 * (1 - 26 / 32), shown: 0.69 },
    { what: 'Equity price', value: evIndep - 129, shown: 1302.2, tol: 0.05 },
    { what: 'Debt', value: 160, shown: 160 }, { what: 'Cash', value: 36, shown: 36 }, { what: 'Minorities', value: 16, shown: 16 },
    { what: 'Pension after tax', value: 12 * 0.75, shown: 9 }, { what: 'Associates', value: 20, shown: 20 },
    { what: 'Other claims', value: 160 - 36 + 16 + 12 * 0.75 - 20, shown: 129 },
    { what: 'EV', value: evIndep, shown: 1431.2, tol: 0.05 },
    { what: 'LTM EBITDA', value: 127.2 + 65.8 - 61.0, shown: 132.0, tol: 0.05 },
    { what: 'Entry multiple', value: evIndep / 132, shown: 10.84 },
    { what: 'Transaction fees', value: 0.02 * evIndep, shown: 28.6, tol: 0.05 },
    { what: 'Financing fees', value: 0.025 * 792, shown: 19.8, tol: 0.05 },
    { what: 'Fee rates', value: 0.02 * 100 + 0.025 * 100, shown: 4.5 },
    { what: 'Minimum cash', value: 15, shown: 15 },
    { what: 'Total uses', value: usesIndep, shown: 1494.6, tol: 0.05 },
    { what: 'Term loan', value: 4 * 132, shown: 528 }, { what: 'Notes', value: 2 * 132, shown: 264 },
    { what: 'Term loan multiple', value: 4, shown: 4.0 }, { what: 'Notes multiple', value: 2, shown: 2.0 },
    { what: 'Total debt', value: 6 * 132, shown: 792.0, tol: 0.05 }, { what: 'Leverage', value: 792 / 132, shown: 6.0 },
    { what: 'Rates', value: 8.25 + 9.25, shown: 17.5 },
    { what: 'Equity in', value: usesIndep - 792, shown: 702.6, tol: 0.05 },
    { what: 'Equity share', value: (usesIndep - 792) / usesIndep * 100, shown: 47.0, tol: 0.05 },
    { what: 'Engine equity agrees', value: L.equityIn, shown: 702.6, tol: 0.05 },
    { what: 'Extra uses beyond EV', value: usesIndep - evIndep, shown: 63.4, tol: 0.05 },
    // the plan
    { what: 'LTM margin', value: 132 / 853 * 100, shown: 15.5, tol: 0.05 },
    { what: 'Final margin', value: 17.5, shown: 17.5 },
    { what: 'Plan growth sum', value: 8 + 7.5 + 7 + 6 + 5, shown: 33.5 },
    { what: 'Capex share', value: 3.8, shown: 3.8 },
    { what: 'Amortisation', value: 1, shown: 1 },
    { what: 'Exit multiple', value: 11, shown: 11.0 },
    { what: 'Hurdle', value: 20, shown: 20 },
    ...indep.map((r, i) => ({ what: `Year ${i + 1} EBITDA`, value: r.ebitda, shown: +rows[i].ebitda.toFixed(1), tol: 0.05 })),
    ...indep.map((r, i) => ({ what: `Year ${i + 1} interest`, value: r.interest, shown: +rows[i].interestTotal.toFixed(1), tol: 0.05 })),
    ...indep.map((r, i) => ({ what: `Year ${i + 1} tax`, value: r.tax, shown: +rows[i].tax.toFixed(1), tol: 0.05 })),
    ...indep.map((r, i) => ({ what: `Year ${i + 1} FCF`, value: r.fcf, shown: +rows[i].fcf.toFixed(1), tol: 0.05 })),
    ...indep.map((r, i) => ({ what: `Year ${i + 1} term loan`, value: r.tl, shown: +rows[i].close[0].toFixed(1), tol: 0.05 })),
    ...indep.map((r, i) => ({ what: `Year ${i + 1} leverage`, value: r.lev, shown: +rows[i].leverage.toFixed(2) })),
    { what: 'Year 1 EBITDA 2dp', value: indep[0].ebitda, shown: 147.40 },
    { what: 'Year 1 D&A', value: indep[0].da, shown: 31.32 },
    { what: 'Year 1 capex', value: indep[0].capex, shown: 35.01 },
    { what: 'Year 1 ΔNWC', value: indep[0].dNwc, shown: 4.09 },
    { what: 'Year 1 TL interest', value: 0.0825 * 528, shown: 43.56 },
    { what: 'Year 1 notes interest', value: 0.0925 * 264, shown: 24.42 },
    { what: 'Year 1 interest 2dp', value: indep[0].interest, shown: 67.98 },
    { what: 'Year 1 taxable', value: indep[0].ebitda - indep[0].da - indep[0].interest, shown: 48.10 },
    { what: 'Year 1 tax 2dp', value: indep[0].tax, shown: 12.02 },
    { what: 'Year 1 FCF 2dp', value: indep[0].fcf, shown: 28.29 },
    { what: 'Amortisation $', value: 0.01 * 528, shown: 5.28 },
    { what: 'Year 1 sweep', value: indep[0].sweep, shown: 23.01 },
    { what: 'Year 1 TL 2dp', value: indep[0].tl, shown: 499.71 },
    { what: 'Year 1 cover', value: indep[0].cover, shown: 2.17 },
    { what: 'Year 5 cover', value: indep[4].cover, shown: 3.92 },
    { what: 'Year 1 tax shield', value: 0.25 * indep[0].interest, shown: 17.0, tol: 0.05 },
    { what: 'Year 1 tax rate', value: 25, shown: 25 },
    // exit and returns
    { what: 'Exit EBITDA', value: indep[4].ebitda, shown: 206.4, tol: 0.05 },
    { what: 'Exit EV', value: 11 * indep[4].ebitda, shown: 2270.3, tol: 0.05 },
    { what: 'Exit debt', value: indep[4].tl + indep[4].nt, shown: 528.3, tol: 0.05 },
    { what: 'Equity out', value: outIndep, shown: 1757.0, tol: 0.05 },
    { what: 'MOIC', value: outIndep / (usesIndep - 792), shown: 2.50 },
    { what: 'IRR', value: ((outIndep / (usesIndep - 792)) ** 0.2 - 1) * 100, shown: 20.1, tol: 0.05 },
    { what: 'IRR via invest.js irr()', value: DL.irr(R.flows) * 100, shown: 20.1, tol: 0.05 },
    { what: 'Years', value: 5, shown: 5 },
    { what: 'MOIC over 3 years', value: ((outIndep / (usesIndep - 792)) ** (1 / 3) - 1) * 100, shown: 35.7, tol: 0.05 },
    { what: 'MOIC over 7 years', value: ((outIndep / (usesIndep - 792)) ** (1 / 7) - 1) * 100, shown: 14.0, tol: 0.05 },
    { what: 'Gain', value: outIndep - (usesIndep - 792), shown: 1054.4, tol: 0.05 },
    { what: 'Attribution EBITDA growth', value: (indep[4].ebitda - 132) * evIndep / 132, shown: 806.6, tol: 0.05 },
    { what: 'Attribution multiple', value: (11 - evIndep / 132) * indep[4].ebitda, shown: 32.5, tol: 0.05 },
    { what: 'Net debt at entry', value: 792 - 15, shown: 777.0, tol: 0.05 },
    { what: 'Net debt at exit', value: indep[4].tl + indep[4].nt - 15, shown: 513.3, tol: 0.05 },
    { what: 'Attribution paydown', value: 777 - (indep[4].tl + indep[4].nt - 15), shown: 263.7, tol: 0.05 },
    { what: 'Fees', value: usesIndep - evIndep - 15, shown: 48.4, tol: 0.05 },
    { what: 'Attribution total', value: A.ebitdaGrowth + A.multiple + A.deleveraging + A.fees, shown: 1054.4, tol: 0.05 },
    { what: 'EBITDA growth share', value: A.ebitdaGrowth / (outIndep - (usesIndep - 792)) * 100, shown: 77, tol: 0.5 },
    { what: 'Multiple share', value: A.multiple / R.gain * 100, shown: 3, tol: 0.5 },
    { what: 'Paydown share', value: A.deleveraging / R.gain * 100, shown: 25, tol: 0.5 },
    { what: 'Exit multiple 2dp', value: 11, shown: 11.00 },
    { what: 'Entry multiple again', value: L.ev / 132, shown: 10.84 },
    // leverage and plans
    { what: 'All-equity equity in', value: evIndep * 1.02 + 15, shown: 1474.8, tol: 0.05 },
    { what: 'All-equity MOIC', value: allEquity.equityOut / (evIndep * 1.02 + 15), shown: 1.88 },
    { what: 'All-equity IRR', value: allEquity.irr * 100, shown: 13.5, tol: 0.05 },
    { what: 'Leverage adds', value: (L.irr - allEquity.irr) * 100, shown: 6.6, tol: 0.05 },
    { what: 'Analysts margin', value: (0.121 + 0.034) * 100, shown: 15.5, tol: 0.05 },
    { what: 'Analysts IRR', value: D.lbo.consensus.irr * 100, shown: 13.8, tol: 0.05 },
    { what: 'Analysts IRR (rerun agrees)', value: cons.irr * 100, shown: 13.8, tol: 0.05 },
    { what: 'Analysts unlevered IRR', value: consAllEquity.irr * 100, shown: 10.0, tol: 0.05 },
    { what: 'Analysts exit EBITDA', value: cons.exitEbitda, shown: 176.9, tol: 0.05 },
    { what: 'Analysts exit debt', value: cons.exitDebt, shown: 617.4, tol: 0.05 },
    // maximum prices
    { what: 'Max multiple at 20%', value: L.max.entryMultiple, shown: 10.87 },
    { what: 'Max EV at 20%', value: L.max.ev, shown: 1434.6, tol: 0.05 },
    { what: 'Max per share at 20%', value: L.max.perShare, shown: 32.08 },
    { what: 'IRR at max is 20%', value: DL.lbo({ ...spec, ev: L.max.ev }).irr * 100, shown: 20, tol: 1e-6 },
    { what: 'Max per share at 25%', value: perShareOf(max25.ev), shown: 29.05 },
    { what: 'Max per share at 15%', value: perShareOf(max15.ev), shown: 35.95 },
    { what: 'Hurdles shown', value: 15 + 25, shown: 40 },
    { what: 'Harbour maximum', value: sMax, shown: 34.57 },
    { what: 'IRR at Harbour maximum', value: atStrategic.irr * 100, shown: 16.7, tol: 0.05 },
    { what: 'Diluted shares at $38', value: 40 + 1.2 * (1 - 18 / 38) + 0.9 * (1 - 26 / 38) + 0.7 * (1 - 34 / 38), shown: 40.99 },
    { what: 'EV at $38', value: 38 * (40 + 1.2 * (1 - 18 / 38) + 0.9 * (1 - 26 / 38) + 0.7 * (1 - 34 / 38)) + 129, shown: 1686.6, tol: 0.05 },
    { what: 'Multiple at $38', value: at38.ev / 132, shown: 12.78 },
    { what: 'Equity at $38', value: at38.ev * 1.02 + 19.8 + 15 - 792, shown: 963.1, tol: 0.05 },
    { what: 'IRR at $38', value: at38.irr * 100, shown: 12.8, tol: 0.05 },
    { what: 'MOIC at $38', value: at38.moic, shown: 1.82 },
    { what: 'Analysts max per share', value: perShareOf(consMax.ev), shown: 28.21 },
    { what: 'Exit 10× IRR', value: ((10 * indep[4].ebitda - indep[4].tl - indep[4].nt + 15) / (usesIndep - 792)) ** 0.2 * 100 - 100, shown: 17.2, tol: 0.05 },
    { what: 'Exit 9× IRR', value: x9.irr * 100, shown: 13.9, tol: 0.05 },
    { what: 'Exit 12× IRR', value: x12.irr * 100, shown: 22.8, tol: 0.05 },
    { what: 'Exit multiples named', value: 9 + 10 + 12, shown: 31 },
    { what: 'Leverage after 3 years', value: indep[2].lev, shown: 3.64 },
    { what: 'Year 5 leverage', value: indep[4].lev, shown: 2.49 },
    { what: 'Year 1 leverage', value: indep[0].lev, shown: 5.08 },
    // evidence
    { what: 'K&S premium range', value: 15 + 50, shown: 65 },
    { what: 'K&S debt range', value: 60 + 90, shown: 150 },
    { what: 'K&S equity range', value: 10 + 40, shown: 50 },
    { what: 'K&S spreads', value: 250 + 500, shown: 750 },
    { what: 'K&S mispricing', value: 10, shown: 10 },
    { what: 'K&S debt share and maturity', value: 70 + 8, shown: 78 },
    { what: 'Margin gap', value: 17.5 - (12.1 + 3.4), shown: 2.0, tol: 0.05 },
    { what: 'Options', value: 1.2 + 0.9 + 0.7, shown: 2.8, tol: 0.05 },
    { what: 'Strikes', value: 18 + 26 + 34, shown: 78 },
    { what: 'Basic shares', value: 40, shown: 40 },
    { what: 'K&S bankruptcy share', value: 6, shown: 6 },
    { what: 'K&S annual default', value: 1.2, shown: 1.2 },
    { what: 'Moody’s default', value: 1.6, shown: 1.6 },
    { what: 'K&S exits', value: 38 + 24 + 14, shown: 76 },
    { what: 'K&S holding period', value: 6, shown: 6 },
    { what: 'Debt share of sources', value: 792 / usesIndep * 100, shown: 53, tol: 0.5 },
    { what: 'K&S equity share 1980s', value: 10 + 15, shown: 25 },
    { what: 'K&S equity share recent wave', value: 30, shown: 30 },
    { what: 'K&S wave end', value: 2007, shown: 2007 },
    { what: 'K&S defaults before 2003', value: 7, shown: 7 },
    { what: 'K&S cut-off year', value: 2003, shown: 2003 },
    { what: 'K&S fees per $100', value: 19 + 100, shown: 119 },
    { what: 'Morrow WACC', value: D.morrow.costOfCapital.wacc * 100, shown: 9.11, tol: 0.005 },
    { what: 'Standalone per share', value: D.morrow.perShare, shown: 29.43 },
    { what: 'Synergies per share', value: D.deal.synergyPerShare, shown: 5.90 },
    { what: 'Morrow beta and D/E', value: 0.90 + 0.15, shown: 1.05 },
    { what: 'Buyout debt to equity', value: 792 / (usesIndep - 792), shown: 1.13 },
    { what: 'Relevered beta', value: 0.9 / (1 + 0.75 * 0.15) * (1 + 0.75 * 792 / (usesIndep - 792)), shown: 1.49 },
    { what: 'Levered cost of equity', value: (0.0483 + 0.055 * 0.9 / (1 + 0.75 * 0.15) * (1 + 0.75 * 792 / (usesIndep - 792))) * 100, shown: 13, tol: 0.5 },
    { what: 'Engine relevered beta agrees', value: betaLbo, shown: 1.49 },
    { what: 'Term loan after tax', value: 8.25 * 0.75, shown: 6.19 },
    { what: 'Notes rate', value: 9.25, shown: 9.25 },
  ],
};
