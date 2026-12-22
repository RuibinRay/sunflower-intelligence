// sum-of-the-parts.js — F10 · Sum of the parts. Content only; exercises are in sum-of-the-parts.ex.js.
// Every figure comes from case.js (HARBOUR, SEGMENTS, CORPORATE, ACTIVIST and DERIVED.harbour: the sum of the parts and
// the break-up, both computed there with core/deals.js) or is computed here from them, and is restated in `checks`.
// Halden Group (the applied example) and the net-debt split illustration are fictional figures defined in this file.
import { HARBOUR as H, SEGMENTS, CORPORATE, ACTIVIST as A, DEAL, TAX, DERIVED as D } from './case.js?v=51';
import * as DL from '../../../core/deals.js?v=51';

const f1 = (x) => x.toFixed(1), f2 = (x) => x.toFixed(2);
const pc = (x, d = 1) => (x * 100).toFixed(d);
const usd = (x, d = 1) => x.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });

// ---- Harbour Street's sum of the parts (case)
const S = D.harbour.sotp, B = D.harbour.breakUp;
const seg = (id) => SEGMENTS.find((s) => s.id === id);
const CO = seg('coffee'), SN = seg('snacks'), FR = seg('frozen');
const netDebt = H.balance.debt - H.balance.cash, claims = netDebt + H.balance.pensionAfterTax;
const marketEv = D.harbour.evUndisturbed, marketCap = H.undisturbed.price * H.shares;
const groupMultiple = marketEv / H.fy2028.ebitda, sotpMultiple = S.ev / H.fy2028.ebitda;
const equityDiscount = 1 - marketCap / S.equity;
const segEbitda = SEGMENTS.reduce((s, x) => s + x.ebitda, 0);
const closeGap = (S.ev - marketEv) / segEbitda;              // uniform cut in segment multiples that closes the gap
const corpPerShare = -S.corporateValue / H.shares;
const share = (s) => (s.ebitda * s.multiple) / S.segmentsEv;
// ---- the break-up
const frozenValue = FR.ebitda * FR.multiple, frozenGain = frozenValue - A.frozenTaxBasis;
const gainPerShare = B.perShare - H.undisturbed.price, gainPct = B.perShare / H.undisturbed.price - 1;
const june30Ev = D.harbour.evJune30, vsJune30 = B.perShare / H.june30.price - 1;
const stakeShares = A.stake * H.shares;
const costPerShare = B.costs / H.shares;
// ---- an illustrative split of the net debt (fictional): Snacks spun off carrying 3.0 times its EBITDA
const snacksLev = 3.0, snacksDebt = snacksLev * SN.ebitda, restDebt = netDebt - snacksDebt;
const snacksEquity = SN.ebitda * SN.multiple - snacksDebt;
const restEquity = S.ev - SN.ebitda * SN.multiple - restDebt - H.balance.pensionAfterTax;
// ---- Halden Group (fictional): hotels on a multiple, cruises by DCF, an insurer on P/E, head office
const HAL = { hotels: { ebitda: 240, multiple: 12.0 }, cruisesDcf: 1150, insurer: { netIncome: 40, pe: 11.0 }, corporate: { cost: 30, multiple: 9.0 }, netDebt: 1900, shares: 200, price: 9.50 };
const halHotels = HAL.hotels.ebitda * HAL.hotels.multiple, halCorp = HAL.corporate.cost * HAL.corporate.multiple;
const halOpEv = halHotels + HAL.cruisesDcf - halCorp, halIns = HAL.insurer.netIncome * HAL.insurer.pe;
const halEquity = halOpEv - HAL.netDebt + halIns, halPerShare = halEquity / HAL.shares, halCap = HAL.price * HAL.shares;
const halDiscount = 1 - halCap / halEquity;

export default {
  slug: 'sum-of-the-parts',
  title: 'Sum of the parts',
  blurb: 'A group with unrelated businesses is worth what each would be worth on its own, less the head office, the debt and the cost of taking it apart. Value Harbour Street’s coffee, snacks and frozen-meals businesses separately, measure its conglomerate discount, and test an activist’s case for breaking it up.',
  status: 'reviewed',
  objectives: [
    'Calculate the value of a multi-business company as the sum of its parts, choosing a method for each segment and capitalising unallocated head-office costs.',
    'Convert a sum-of-the-parts enterprise value to equity per share, and explain how splitting the net debt between the parts affects each part but not the total.',
    'Measure a conglomerate discount on an enterprise and an equity basis.',
    'Calculate break-up value after dis-synergies, stranded costs, separation costs and taxes, and judge whether a break-up creates value.',
    'Summarise what the academic evidence says about the diversification discount and why it is contested.',
  ],
  prerequisites: [
    { lesson: 'f10/choosing-and-adjusting-multiples', why: 'Each segment is valued on adjusted multiples of its own peers.' },
    { lesson: 'f10/choosing-a-valuation-approach', why: 'The bridge from enterprise value to equity per share, including pensions.' },
    { lesson: 'f05/weighted-average-cost-of-capital', why: 'The pure-play idea: a division’s risk is its own business’s, not the group’s.' },
  ],
  case: 'lantern',

  concept: [
    { case: `Harbour Street Foods (fictional) has offered $${f2(DEAL.offer)} a share for Morrow &amp; Pike. On ${A.date} ${A.name} (a fictional fund) disclosed a ${pc(A.stake)}% stake in Harbour Street and published a letter: instead of buying a coffee company, Harbour Street should ${A.plan}. Harbour Street’s shares closed at $${f2(H.undisturbed.price)} on ${H.undisturbed.date} and at $${f2(H.june30.price)} on 30 June, after the offer. Pell Street says the pieces are worth more apart. Every company, fund and figure here is fictional.` },
    { p: `Harbour Street has three businesses that have little in common beyond a head office: <b>Coffee</b> (the Harbour Street Coffee brand, $${usd(CO.revenue, 0)} million of revenue), <b>Snacks</b> ($${usd(SN.revenue, 0)} million) and <b>Frozen meals</b> ($${usd(FR.revenue, 0)} million). Investors value roasters, snack makers and frozen-food makers on very different multiples. A single group multiple (Harbour Street trades at ${f2(groupMultiple)} times EBITDA) averages them in proportions that need not match Harbour Street’s mix. A <g>sum of the parts</g> values each business against its own peers, subtracts what the head office costs, and then bridges to equity as usual.` },
    { p: 'If the parts add up to more than the market pays for the whole, the gap is a <g>conglomerate discount</g>. It is the reason activist investors buy stakes in groups like Harbour Street. But a discount on paper is not a profit: separating a group costs money, loses some economies of scale and can trigger taxes, and the market may be right that the group is worth less than its parts would be on their own.' },
    { callout: 'key', title: 'Value each part as if it stood alone, then pay for the separation', html: 'Use each segment’s own peers (or its own DCF), subtract the capitalised cost of the head office, and bridge to equity once. Compare with the market on the same basis. Before believing a break-up creates value, subtract what it costs: lost scale, extra head offices, advisers and systems, and taxes.' },
  ],

  theory: [
    { h: 'Valuing the segments' },
    { p: 'Each segment is valued with the method that suits its business and the information available. Listed companies report segment revenue and operating profit (and often depreciation, so segment EBITDA can be built), which supports a multiple of each segment’s peers, adjusted as in the previous lesson. Where a segment’s prospects differ from its peers’ (a turnaround, a business in run-off), a segment DCF is better; where a part is a financial business, such as an insurance arm, it is valued on equity (P/E or price-to-book), because its debts are its raw material and EBITDA means little. Each part is valued as a going concern run as it is, not at a takeover price, unless it really is about to be sold.' },
    { p: 'The raw material is the company’s segment note. Listed companies must report information about their segments (under IFRS the standard is IFRS 8, whose core principle is to let users evaluate the nature and financial effects of the business activities a company engages in). Read it critically. Segments are defined by how management runs the business: under IFRS 8 an operating segment is a part whose results the <i>chief operating decision maker</i> reviews regularly, and the amounts reported are the measures reported to that person, so two companies in the same industries can draw the lines differently. Segment profit depends on how shared costs are allocated and on the prices one segment charges another for goods it supplies: a division that buys coffee beans from a sister company at a generous transfer price looks less profitable than it would be on its own. And some costs, the head office in particular, are often not allocated at all. Before applying a multiple, rebuild each segment’s EBITDA as a stand-alone company would report it.' },
    { table: {
      caption: `Harbour Street Foods: sum of the parts at FY2028 (fictional; $ millions)`,
      head: ['Segment', 'Revenue', 'EBITDA', 'Margin', 'Peers', 'EV/EBITDA', 'Value', 'Share of segments'],
      rows: [
        ...SEGMENTS.map((s) => [s.name, usd(s.revenue, 0), usd(s.ebitda), `${pc(s.ebitda / s.revenue)}%`, s.peers, `${f1(s.multiple)}×`, usd(s.ebitda * s.multiple, 0), `${pc(share(s), 0)}%`]),
        ['Head office (unallocated)', '', `−${usd(CORPORATE.cost)}`, '', 'the group', `${f1(CORPORATE.multiple)}×`, `−${usd(-S.corporateValue, 0)}`, ''],
      ],
      foot: [['<b>Enterprise value</b>', usd(SEGMENTS.reduce((s, x) => s + x.revenue, 0), 0), usd(segEbitda - CORPORATE.cost), '', '', `${f2(sotpMultiple)}×`, `<b>${usd(S.ev, 0)}</b>`, '']],
      align: ['l', 'r', 'r', 'r', 'l', 'r', 'r', 'r'],
      note: 'Segment revenue and EBITDA add up to the group’s FY2028 figures once the head-office cost is taken off. Multiples are the analyst’s judgement of each segment’s peers’ adjusted trading multiples.',
    } },
    { p: `Coffee earns the highest margin (${pc(CO.ebitda / CO.revenue)}%) and its peers trade at ${f1(CO.multiple)} times; Frozen meals has a ${pc(FR.ebitda / FR.revenue)}% margin, slower growth and heavier capital needs, and its peers trade at ${f1(FR.multiple)} times. Together the segments are worth $${usd(S.segmentsEv, 0)} million.` },
    { p: `Choosing each multiple is where most of the judgement, and most of the room for advocacy, lies. The peers for each segment should resemble it in growth, margins and capital needs, and their multiples should be adjusted as in the previous lesson. A segment that is smaller, slower or less profitable than its listed peers deserves less than their median, not the same. Moving every multiple by one turn moves Harbour Street’s value by $${usd(segEbitda, 1)} million, about $${f2(segEbitda / H.shares)} a share, so a sum of the parts should always be shown with a range.` },

    { h: 'The head office' },
    { p: `Segment EBITDA is usually before some central costs: the board, group finance, legal, investor relations, the listing itself. Harbour Street’s unallocated head-office costs are $${usd(CORPORATE.cost)} million a year. They are a real, recurring claim on the segments’ cash flow, so they are capitalised like a negative segment, here at ${f1(CORPORATE.multiple)} times, about the group’s own multiple: −$${usd(-S.corporateValue, 0)} million, or $${f2(corpPerShare)} a share. Leaving them out is the commonest way to flatter a sum of the parts. If the segments would need their own head offices when separated, that extra cost belongs in the break-up below, not here.` },

    { h: 'From enterprise value to equity per share' },
    { p: `Enterprise value is $${usd(S.segmentsEv, 0)} − $${usd(-S.corporateValue, 0)} = $${usd(S.ev, 0)} million. Subtract net debt ($${usd(H.balance.debt, 0)} million of debt less $${usd(H.balance.cash, 0)} million of cash = $${usd(netDebt, 0)} million) and the <g>pension deficit</g> after tax ($${usd(H.balance.pensionAfterTax, 0)} million), and the equity is worth $${usd(S.equity, 0)} million: $${f2(S.perShare)} for each of Harbour Street’s ${H.shares} million shares. A financial subsidiary valued on equity would be added here, after the debt, not to the enterprise value.` },
    { p: `How the debt would be split between the parts does not change this total. Suppose (an illustration, not Pell Street’s plan) that Snacks were spun off carrying debt of ${f1(snacksLev)} times its EBITDA, $${usd(snacksDebt, 1)} million, leaving $${usd(restDebt, 1)} million with the rest. Snacks’ equity would be worth $${usd(snacksEquity, 1)} million and the rest of Harbour Street’s $${usd(restEquity, 1)} million; together $${usd(snacksEquity + restEquity, 0)} million, the same as before. The split matters to each company’s credit rating, its cost of debt and its freedom to invest, which is why lenders’ consent and covenants often shape a break-up, but it moves value between the pieces, not into existence.` },

    { h: 'The conglomerate discount' },
    { p: `At $${f2(H.undisturbed.price)} the market valued Harbour Street’s enterprise at $${usd(marketEv, 0)} million, against $${usd(S.ev, 0)} million for the parts. The conglomerate discount on enterprise value is 1 − ${usd(marketEv, 0)} ÷ ${usd(S.ev, 0)} = ${pc(S.discount)}%. Measured on equity it is larger, 1 − ${usd(marketCap, 0)} ÷ ${usd(S.equity, 0)} = ${pc(equityDiscount)}%, because the debt magnifies the gap for shareholders. Always say which basis you mean. And treat the discount as an estimate: if each segment multiple were ${f2(closeGap)} turns lower, there would be no discount at all.` },
    { p: 'Why might a group be worth less than its parts? Head-office costs (already deducted here) are one reason. Others that have been proposed are that strong divisions subsidise weak ones, that managers of a group invest where they should return cash, that investors who want only one of the businesses must buy all three, and that analysts who follow one industry cover the group poorly. Reasons for a group to be worth <i>more</i> exist too: shared purchasing and distribution, an internal capital market and tax losses that one part can use against another’s profits.' },
    { p: 'The academic evidence started with large measured discounts and became more doubtful. Berger and Ofek, using US segment data, estimated that between 1986 and 1991 the average diversified firm destroyed about 15% of the value its business lines would have had as stand-alone firms. Later work questioned whether diversification <i>causes</i> the discount. Graham, Lemmon and Wolf found that firms which bought other businesses saw their excess values fall largely because the units they acquired were already trading at a discount before the purchase, not because combining destroyed value. Other studies, which Villalonga reviews, found that firms which diversify were already trading at a discount before they diversified. Villalonga herself, using a US Census database of establishments instead of companies’ own segment reports, found a diversification <i>premium</i> on a sample that showed a discount on segment data. The lesson for practice: a discount computed from segment multiples may partly reflect the kind of company that diversifies, or the way segments are reported, not value waiting to be released.' },

    { h: 'Break-up value' },
    { p: `A break-up turns the paper value into cash only after its costs. Pell Street’s plan has four, all estimated (fictionally) by the analyst:` },
    { list: [
      `<b><g>Dis-synergies</g></b>: lost purchasing scale and shared distribution, $${usd(A.dissynergies)} million a year of EBITDA, capitalised at ${f1(A.dissynergyMultiple)} times: $${usd(B.dissynergies, 0)} million.`,
      `<b><g>Stranded costs</g></b>: three listed companies need three boards, finance teams and audits; the extra $${usd(A.strandedCosts)} million a year, at ${f1(CORPORATE.multiple)} times: $${usd(B.stranded, 0)} million.`,
      `<b>Separation costs</b>: advisers, new systems and rebranding, $${usd(A.separationCosts)} million once, tax-deductible at ${pc(TAX, 0)}%: $${usd(B.separation, 2)} million after tax.`,
      `<b>Tax on the sale of Frozen meals</b>: sold for $${usd(frozenValue, 0)} million against a tax basis of $${usd(A.frozenTaxBasis, 0)} million, a $${usd(frozenGain, 0)} million gain taxed at ${pc(TAX, 0)}%: $${usd(B.saleTax, 2)} million. The <g>spin-off</g> of Snacks is assumed tax-free: under section 355 of the US Internal Revenue Code, when a company distributes the shares of a subsidiary it controls, neither the shareholders nor (as a rule) the company recognises a gain, provided the conditions are met. Among them: it must distribute at least a controlling stake, both companies must be engaged in a business actively conducted throughout the five years before the distribution, and the distribution must not be used principally as a device for distributing earnings and profits.`,
    ] },
    { p: `The costs total $${usd(B.costs, 1)} million, $${f2(costPerShare)} a share. Break-up enterprise value is $${usd(S.ev, 0)} − $${usd(B.costs, 1)} = $${usd(B.ev, 1)} million, equity $${usd(B.equity, 1)} million, or $${f2(B.perShare)} a share. Against the market’s $${usd(marketEv, 0)} million that is a gain of $${usd(B.ev - marketEv, 1)} million, ${pc(B.gainOverMarket)}% in enterprise value; per share, $${f2(B.perShare)} against $${f2(H.undisturbed.price)} is ${pc(gainPct)}% ($${f2(gainPerShare)}). The two percentages describe the same $${usd(B.ev - marketEv, 1)} million: measured against the shareholders’ $${usd(marketCap, 0)} million rather than the whole $${usd(marketEv, 0)} million enterprise, it is a larger share, for the same reason the equity discount exceeds the enterprise discount. The costs absorb more than three-quarters of the paper discount.` },

    { h: 'Three ways to separate a business' },
    { p: 'A group that wants to release a segment’s value has three main routes, with different cash, tax and control consequences. A <g>spin-off</g> hands the segment’s shares to the existing shareholders: no cash is raised and, if the conditions are met, no tax is due, but the parent gives up the business entirely. A <b>sale</b> to another company or a private-equity firm raises cash and may fetch a transaction multiple that includes a premium for control, but the gain is taxed and the buyer’s price reflects its own plans. A <b>carve-out</b> sells a minority stake in the segment to the public in a share offering: it raises some cash, gives the segment a market price of its own and keeps control, often as a first step to a full separation. Pell Street’s plan mixes the first two: Snacks, large and healthy, is spun off; Frozen meals, which a buyer might want, is sold.' },
    { h: 'Reading the activist’s case' },
    { p: `An <g>activist investor</g> buys a stake and campaigns for change. Pell Street’s ${pc(A.stake)}% is ${usd(stakeShares, 2)} million shares. (In the United States an investor that comes to own more than 5% of a listed company’s voting shares must disclose it on Schedule 13D within five business days under the SEC’s 2023 amendments (ten days before them); a stake just below 5% avoids that filing.) Pell Street times its letter well: since the offer, Harbour Street’s shares have fallen to $${f2(H.june30.price)}, so its break-up value of $${f2(B.perShare)} is ${pc(vsJune30)}% above the current price, against ${pc(gainPct)}% above the undisturbed one. Part of its argument is really about the Morrow &amp; Pike offer: shareholders fear Harbour Street is overpaying, and a break-up would at least stop that.` },
    { p: 'A board answering Pell Street should test each number: are the segment multiples those of comparable companies, or of the sector’s best? Would a buyer for Frozen meals pay 7 times, or less for a business with slow growth? Are the dis-synergies and stranded costs complete? Is the spin-off really tax-free? And it should ask what the market’s discount is telling it: if the discount reflects how the group invests (subsidising Frozen meals, say), better capital allocation might capture some of the value without the cost of a break-up.' },
  ],

  formulas: [
    { id: 'sp-sotp', name: 'Sum-of-the-parts enterprise value and equity per share',
      tex: String.raw`EV_{\text{SOTP}} = \sum_i m_i\,\text{EBITDA}_i - m_c\,C, \qquad \text{Value per share} = \frac{EV_{\text{SOTP}} - \text{Net debt} - \text{Other claims} + E_{\text{fin}}}{N}`,
      where: [[String.raw`m_i`, 'Segment i’s peer EV/EBITDA multiple (or replace the term with a segment DCF value)', '×'], [String.raw`C`, 'Unallocated head-office cost a year', '$'], [String.raw`m_c`, 'Multiple at which the head-office cost is capitalised', '×'], [String.raw`E_{\text{fin}}`, 'Equity value of any financial subsidiary valued on equity (P/E, price-to-book)', '$'], [String.raw`N`, 'Shares outstanding (diluted)', 'shares']],
      assumptions: 'Each segment valued as a going concern on its own; the segments and the head office together are the whole group.' },
    { id: 'sp-discount', name: 'Conglomerate discount',
      tex: String.raw`\text{Discount}_{EV} = 1 - \frac{EV_{\text{market}}}{EV_{\text{SOTP}}}, \qquad \text{Discount}_{E} = 1 - \frac{\text{Market capitalisation}}{E_{\text{SOTP}}}`,
      where: [[String.raw`EV_{\text{market}}`, 'Enterprise value at the market share price', '$'], [String.raw`E_{\text{SOTP}}`, 'Equity value from the sum of the parts', '$']],
      assumptions: 'Both values on the same date and the same claims.',
      note: 'With debt, the equity discount is larger than the enterprise discount.' },
    { id: 'sp-breakup', name: 'Break-up value',
      tex: String.raw`EV_{\text{break-up}} = EV_{\text{SOTP}} - m\,(D + S) - (1 - t)\,K - t\,(P - B)`,
      where: [[String.raw`D`, 'Dis-synergies: EBITDA lost a year by separating', '$'], [String.raw`S`, 'Stranded costs: extra head-office cost a year of the separate companies', '$'], [String.raw`m`, 'Multiple at which the yearly costs are capitalised', '×'], [String.raw`K`, 'One-off separation costs before tax', '$'], [String.raw`t`, 'Tax rate', ''], [String.raw`P, B`, 'Sale price and tax basis of any part sold (taxable sale)', '$']],
      assumptions: 'Spun-off parts are distributed tax-free; parts sold are taxed on the gain over their basis.' },
  ],

  examples: [
    { level: 'simple', title: 'Harbour Street’s sum of the parts', fictional: true,
      setup: `Value Harbour Street Foods from its segments (table above): Coffee $${usd(CO.ebitda)} million EBITDA × ${f1(CO.multiple)}, Snacks $${usd(SN.ebitda)} million × ${f1(SN.multiple)}, Frozen meals $${usd(FR.ebitda)} million × ${f1(FR.multiple)}; head-office costs $${usd(CORPORATE.cost)} million a year at ${f1(CORPORATE.multiple)}×. Net debt is $${usd(netDebt, 0)} million, the pension deficit after tax $${usd(H.balance.pensionAfterTax, 0)} million and there are ${H.shares} million shares. The shares traded at $${f2(H.undisturbed.price)} on 14 May.`,
      steps: [
        `Segments: ${usd(CO.ebitda)} × ${f1(CO.multiple)} = ${usd(S.rows[0].ev, 0)}; ${usd(SN.ebitda)} × ${f1(SN.multiple)} = ${usd(S.rows[1].ev, 0)}; ${usd(FR.ebitda)} × ${f1(FR.multiple)} = ${usd(S.rows[2].ev, 0)}; total $${usd(S.segmentsEv, 0)} million.`,
        `Head office: −${usd(CORPORATE.cost)} × ${f1(CORPORATE.multiple)} = −$${usd(-S.corporateValue, 0)} million. Enterprise value $${usd(S.ev, 0)} million (${f2(sotpMultiple)}× group EBITDA of $${usd(H.fy2028.ebitda)} million).`,
        `Equity: ${usd(S.ev, 0)} − ${usd(netDebt, 0)} − ${usd(H.balance.pensionAfterTax, 0)} = $${usd(S.equity, 0)} million; ÷ ${H.shares} = $${f2(S.perShare)} a share.`,
        `Market enterprise value: ${f2(H.undisturbed.price)} × ${H.shares} + ${usd(claims, 0)} = $${usd(marketEv, 0)} million. Discount: 1 − ${usd(marketEv, 0)} ÷ ${usd(S.ev, 0)} = ${pc(S.discount)}% on enterprise value; 1 − ${usd(marketCap, 0)} ÷ ${usd(S.equity, 0)} = ${pc(equityDiscount)}% on equity.`,
      ],
      answer: `$${f2(S.perShare)} a share; a conglomerate discount of ${pc(S.discount)}% on enterprise value (${pc(equityDiscount)}% on equity).`,
      interpretation: `The parts are worth ${f2(sotpMultiple)} times EBITDA together against the ${f2(groupMultiple)} times the market pays. Before calling that value left on the table, check the multiples: the whole discount disappears if each segment is worth ${f2(closeGap)} turns less.` },
    { level: 'challenging', title: 'Pell Street’s break-up, after its costs', fictional: true,
      setup: `Pell Street proposes to spin off Snacks (tax-free), sell Frozen meals for its sum-of-the-parts value and keep Coffee. Estimates: dis-synergies $${usd(A.dissynergies)} million a year and stranded costs $${usd(A.strandedCosts)} million a year, both capitalised at ${f1(CORPORATE.multiple)}×; separation costs $${usd(A.separationCosts)} million before tax; Frozen meals’ tax basis $${usd(A.frozenTaxBasis, 0)} million; tax ${pc(TAX, 0)}%.`,
      steps: [
        `Dis-synergies ${usd(A.dissynergies)} × ${f1(A.dissynergyMultiple)} = $${usd(B.dissynergies, 0)} million; stranded costs ${usd(A.strandedCosts)} × ${f1(CORPORATE.multiple)} = $${usd(B.stranded, 0)} million.`,
        `Separation after tax: ${usd(A.separationCosts)} × (1 − ${f2(TAX)}) = $${usd(B.separation, 2)} million.`,
        `Tax on the sale: ${f2(TAX)} × (${usd(frozenValue, 0)} − ${usd(A.frozenTaxBasis, 0)}) = $${usd(B.saleTax, 2)} million.`,
        `Total costs $${usd(B.costs, 1)} million. Break-up enterprise value ${usd(S.ev, 0)} − ${usd(B.costs, 1)} = $${usd(B.ev, 1)} million; equity ${usd(B.ev, 1)} − ${usd(claims, 0)} = $${usd(B.equity, 1)} million; $${f2(B.perShare)} a share.`,
        `Against the undisturbed $${f2(H.undisturbed.price)}: +$${f2(gainPerShare)} (${pc(gainPct)}%); enterprise value ${pc(B.gainOverMarket)}% above the market’s $${usd(marketEv, 0)} million. Against 30 June’s $${f2(H.june30.price)}: ${pc(vsJune30)}%.`,
      ],
      answer: `$${f2(B.perShare)} a share after $${usd(B.costs, 1)} million of costs: ${pc(gainPct)}% above the undisturbed price and ${pc(vsJune30)}% above the price after the offer.`,
      interpretation: `The paper discount of $${usd(S.ev - marketEv, 0)} million shrinks to $${usd(B.ev - marketEv, 1)} million once the break-up is paid for, a margin smaller than the uncertainty in any one segment multiple. Most of Pell Street’s case against the undisturbed price is the discount; most of its case against today’s price is the market’s reaction to the Morrow &amp; Pike offer.` },
    { level: 'applied', title: 'A leisure group with an insurer inside', fictional: true,
      setup: `Halden Group (fictional) owns hotels (EBITDA $${HAL.hotels.ebitda} million; hotel peers trade at ${f1(HAL.hotels.multiple)}×), a cruise line that an analyst values at $${usd(HAL.cruisesDcf, 0)} million by DCF because its new ships make trailing EBITDA unrepresentative, and a travel insurer earning net income of $${HAL.insurer.netIncome} million (insurers trade at ${f1(HAL.insurer.pe)} times earnings). Head office costs $${HAL.corporate.cost} million a year (capitalise at ${f1(HAL.corporate.multiple)}×). Net debt outside the insurer is $${usd(HAL.netDebt, 0)} million; ${HAL.shares} million shares trade at $${f2(HAL.price)}.`,
      steps: [
        `Operating businesses: hotels ${HAL.hotels.ebitda} × ${f1(HAL.hotels.multiple)} = $${usd(halHotels, 0)} million; cruises $${usd(HAL.cruisesDcf, 0)} million (DCF); head office −${HAL.corporate.cost} × ${f1(HAL.corporate.multiple)} = −$${usd(halCorp, 0)} million. Enterprise value $${usd(halOpEv, 0)} million.`,
        `Less the net debt: ${usd(halOpEv, 0)} − ${usd(HAL.netDebt, 0)} = $${usd(halOpEv - HAL.netDebt, 0)} million.`,
        `The insurer is valued on equity: ${HAL.insurer.netIncome} × ${f1(HAL.insurer.pe)} = $${usd(halIns, 0)} million, added after the debt. Equity $${usd(halEquity, 0)} million; ÷ ${HAL.shares} = $${f2(halPerShare)} a share.`,
        `Market capitalisation ${f2(HAL.price)} × ${HAL.shares} = $${usd(halCap, 0)} million: an equity discount of 1 − ${usd(halCap, 0)} ÷ ${usd(halEquity, 0)} = ${pc(halDiscount)}%.`,
      ],
      answer: `$${f2(halPerShare)} a share against $${f2(HAL.price)}: a ${pc(halDiscount)}% discount on equity.`,
      interpretation: 'Three methods sit in one valuation, each suited to its business, and they are joined at the right level: operating parts at enterprise value, the insurer at equity value after the operating debt. An insurer’s policyholder liabilities are part of its business, not financing, so neither its EBITDA nor an enterprise multiple would mean much. The discount is measured on equity because the insurer has no meaningful enterprise value to compare.' },
  ],

  demo: [
    { widget: 'sp-sotp', intro: 'Change the segment multiples, the head-office multiple and the yearly cost of separation, and watch the sum of the parts, the conglomerate discount and the break-up value move. Find how little the multiples need to fall for the discount to vanish.' },
  ],

  mistakes: [
    { title: 'Leaving out the head office', html: `Segment EBITDA is before unallocated central costs. Harbour Street’s $${usd(CORPORATE.cost)} million a year is worth $${f2(corpPerShare)} a share at ${f1(CORPORATE.multiple)}×; leaving it out would raise the sum of the parts to $${f2((S.segmentsEv - claims) / H.shares)}.` },
    { title: 'Using flattering segment peers', html: 'A segment is valued against companies like it, not against the sector’s fastest growers or recent takeover prices. Adjust the multiples as in the previous lesson, and use transaction multiples only for a part that is actually being sold.' },
    { title: 'Mixing enterprise and equity values', html: 'A part valued on P/E or price-to-book (an insurer, a bank, a listed stake) is an equity value: add it after the debt, never to the enterprise value of the operating businesses, and do not apply an EBITDA multiple to a financial business.' },
    { title: 'Treating the discount as free money', html: `Dis-synergies, stranded costs, separation costs and taxes are real. At Harbour Street they absorb $${usd(B.costs, 1)} million of a $${usd(S.ev - marketEv, 0)} million gap.` },
    { title: 'Assuming diversification caused the discount', html: 'The evidence that diversification itself destroys value is contested: firms that diversify traded at a discount beforehand, and acquired units were often already discounted. A discount may reflect the business, not the structure.' },
    { title: 'Mixing bases when quoting the discount', html: `Harbour Street’s discount is ${pc(S.discount)}% on enterprise value and ${pc(equityDiscount)}% on equity. Say which you mean and compare like with like.` },
  ],

  application: [
    { p: '<b>Sell-side research on a group.</b> Analysts covering diversified companies publish sum-of-the-parts price targets, often as a stacked bar from each segment to the equity value. Reading one, check the head-office line, the multiple each segment gets, and whether any part is valued at a takeover price.' },
    { p: '<b>A board deciding on a spin-off.</b> Directors weighing a separation compare the sum of the parts after costs with the share price, and ask whether the separated companies would be managed or financed better. The tax test for a spin-off (in the US, section 355) and the split of the debt are worked out with lawyers and lenders long before an announcement.' },
    { p: '<b>Holding companies and listed stakes.</b> A company that owns listed shares in others can be valued with the market values of those stakes. A persistent gap between that and its own market value is the same discount question: costs of the holding company, taxes on selling the stakes, and how its managers allocate capital.' },
    { case: `Harbour Street’s board replies to Pell Street that the parts are worth $${f2(S.perShare)} a share on paper but $${f2(B.perShare)} after the break-up’s costs, ${pc(gainPct)}% above the undisturbed price, and that the Morrow &amp; Pike deal will be judged on its own merits. Whether that offer creates value for Harbour Street’s shareholders is the next lesson’s question.` },
  ],

  summary: [
    'A sum of the parts values each segment with the method that suits it (peer multiples, a segment DCF, or equity multiples for a financial business), then subtracts the capitalised head-office costs.',
    `Harbour Street’s segments are worth $${usd(S.segmentsEv, 0)} million less $${usd(-S.corporateValue, 0)} million for the head office: $${usd(S.ev, 0)} million, $${f2(S.perShare)} a share after net debt and the pension deficit.`,
    'Splitting the net debt between the parts changes each part’s credit and equity, not the total.',
    `The conglomerate discount compares the market with the parts on one basis: ${pc(S.discount)}% on enterprise value, ${pc(equityDiscount)}% on equity for Harbour Street.`,
    `Break-up value subtracts dis-synergies, stranded costs, separation costs and taxes: $${f2(B.perShare)} a share, ${pc(B.gainOverMarket)}% above the market’s enterprise value.`,
    'Studies found large average diversification discounts, but later work suggests much of it reflects which firms diversify and how segments are measured, so a discount is not proof that value is waiting to be released.',
  ],
  glossary: [
    { term: 'Sum of the parts', def: 'A valuation of a multi-business company as the total of its businesses’ values, each found as if it stood alone, less the capitalised cost of the head office; also called break-up analysis or SOTP.' },
    { term: 'Conglomerate discount', def: 'The amount by which the market values a diversified company below the sum of its parts, as a percentage of the sum of the parts; also called the diversification discount.' },
    { term: 'Spin-off', def: 'A separation in which a company distributes the shares of a subsidiary to its own shareholders, so the subsidiary becomes a separately listed company owned by the same people.' },
    { term: 'Dis-synergies', def: 'The cash flow a group loses when its businesses are separated, such as lost purchasing scale or shared distribution; the reverse of synergies.' },
    { term: 'Stranded costs', def: 'Costs that remain, or must be duplicated, after a business is separated from a group, such as central functions no longer shared.' },
    { term: 'Activist investor', def: 'An investor who buys a stake in a listed company in order to press its board for changes, such as a sale, a break-up, new directors or a different use of capital.' },
  ],
  references: [
    { text: 'IFRS Foundation. <i>IFRS 8 Operating Segments</i> (standard page).', url: 'https://www.ifrs.org/issued-standards/list-of-standards/ifrs-8-operating-segments/', checked: '2026-12-18' },
    { text: 'IFRS Foundation. <i>IFRS 8 Operating Segments</i>, the standard’s text: paragraph 1 (core principle), paragraph 5 (operating segments reviewed by the chief operating decision maker) and paragraph 25 (amounts reported as measured for the chief operating decision maker).', url: 'https://www.ifrs.org/content/dam/ifrs/publications/html-standards/english/2026/issued/ifrs8.html', checked: '2026-12-18' },
    { text: 'Berger, P. G. and Ofek, E. (1994). Bustup takeover of value-destroying diversified firms. NYU Stern working paper FIN-94-015, October 1994 (abstract: about 15% of value destroyed, 1986–1991).', url: 'https://archive.nyu.edu/handle/2451/27177', checked: '2026-12-18' },
    { text: 'Graham, J. R., Lemmon, M. L. and Wolf, J. G. (2002). Does corporate diversification destroy value? <i>Journal of Finance</i>, 57(2), 695–720.', url: 'https://people.duke.edu/~jgraham/website/DiversificationJF.pdf', checked: '2026-12-18' },
    { text: 'Villalonga, B. (2004). Diversification discount or premium? New evidence from the Business Information Tracking Series. <i>Journal of Finance</i>, 59(2), 479–506.', url: 'https://pages.stern.nyu.edu/~bvillalo/Villalonga_DivPremium_JF2004.pdf', checked: '2026-12-18' },
    { text: 'United States Code, Title 26, §355: Distribution of stock and securities of a controlled corporation. Legal Information Institute, Cornell Law School.', url: 'https://www.law.cornell.edu/uscode/text/26/355', checked: '2026-12-18' },
    { text: 'U.S. Securities and Exchange Commission (2023). SEC adopts amendments to modernize beneficial ownership reporting. Press release 2023-219, 10 October 2023.', url: 'https://www.sec.gov/news/press-release/2023-219', checked: '2026-12-18' },
  ],
  checks: [
    // case
    { what: 'Offer', value: DEAL.offer, shown: 38.00 },
    { what: 'Undisturbed', value: H.undisturbed.price, shown: 20.40 },
    { what: 'June 30', value: H.june30.price, shown: 19.50 },
    { what: 'Stake %', value: A.stake * 100, shown: 4.8 },
    { what: 'Coffee revenue', value: CO.revenue, shown: 780 },
    { what: 'Snacks revenue', value: SN.revenue, shown: 1690 },
    { what: 'Frozen revenue', value: FR.revenue, shown: 1625 },
    { what: 'Group multiple', value: (20.4 * 120 + 1150 - 70 + 40 * 0.75) / 430.5, shown: 8.26, tol: 0.006 },
    // table
    { what: 'Coffee EBITDA', value: CO.ebitda, shown: 112.0 },
    { what: 'Snacks EBITDA', value: SN.ebitda, shown: 205.5 },
    { what: 'Frozen EBITDA', value: FR.ebitda, shown: 153.0 },
    { what: 'Coffee margin', value: 112 / 780 * 100, shown: 14.4, tol: 0.05 },
    { what: 'Snacks margin', value: 205.5 / 1690 * 100, shown: 12.2, tol: 0.05 },
    { what: 'Frozen margin', value: 153 / 1625 * 100, shown: 9.4, tol: 0.05 },
    { what: 'Coffee value', value: 112 * 11, shown: 1232 },
    { what: 'Snacks value', value: 205.5 * 10, shown: 2055 },
    { what: 'Frozen value', value: 153 * 7, shown: 1071 },
    { what: 'Coffee share', value: 1232 / 4358 * 100, shown: 28, tol: 0.5 },
    { what: 'Snacks share', value: 2055 / 4358 * 100, shown: 47, tol: 0.5 },
    { what: 'Frozen share', value: 1071 / 4358 * 100, shown: 25, tol: 0.5 },
    { what: 'Corporate cost', value: CORPORATE.cost, shown: 40.0 },
    { what: 'Corporate multiple', value: CORPORATE.multiple, shown: 8.5 },
    { what: 'Corporate value', value: 40 * 8.5, shown: 340 },
    { what: 'Total revenue', value: 780 + 1690 + 1625, shown: 4095 },
    { what: 'Group EBITDA', value: 112 + 205.5 + 153 - 40, shown: 430.5 },
    { what: 'Segments EV', value: 1232 + 2055 + 1071, shown: 4358 },
    { what: 'SOTP EV', value: 4358 - 340, shown: 4018 },
    { what: 'SOTP multiple', value: 4018 / 430.5, shown: 9.33, tol: 0.006 },
    { what: 'Corporate per share', value: 340 / 120, shown: 2.83 },
    { what: 'One turn on every segment', value: 112 + 205.5 + 153, shown: 470.5 },
    { what: 'One turn per share', value: 470.5 / 120, shown: 3.92 },
    // bridge
    { what: 'Debt', value: H.balance.debt, shown: 1150 },
    { what: 'Cash', value: H.balance.cash, shown: 70 },
    { what: 'Net debt', value: 1150 - 70, shown: 1080 },
    { what: 'Pension after tax', value: 40 * (1 - TAX), shown: 30 },
    { what: 'Claims', value: 1080 + 30, shown: 1110 },
    { what: 'Equity', value: 4018 - 1110, shown: 2908 },
    { what: 'Per share', value: 2908 / 120, shown: 24.23 },
    { what: 'Engine per share', value: DL.sumOfParts({ segments: SEGMENTS.map((s) => ({ name: s.id, metric: s.ebitda, multiple: s.multiple })), corporate: CORPORATE, netDebt: 1080, claims: 30, shares: 120, marketEv: 3558 }).perShare, shown: 24.23 },
    // net debt split
    { what: 'Snacks leverage', value: snacksLev, shown: 3.0 },
    { what: 'Snacks debt', value: 3 * 205.5, shown: 616.5 },
    { what: 'Rest debt', value: 1080 - 616.5, shown: 463.5 },
    { what: 'Snacks equity', value: 2055 - 616.5, shown: 1438.5 },
    { what: 'Rest equity', value: 1232 + 1071 - 340 - 463.5 - 30, shown: 1469.5 },
    { what: 'Total equity unchanged', value: 1438.5 + 1469.5, shown: 2908 },
    // discount
    { what: 'Market EV', value: 20.4 * 120 + 1110, shown: 3558 },
    { what: 'Market cap', value: 20.4 * 120, shown: 2448 },
    { what: 'EV discount', value: (1 - 3558 / 4018) * 100, shown: 11.4, tol: 0.05 },
    { what: 'Equity discount', value: (1 - 2448 / 2908) * 100, shown: 15.8, tol: 0.05 },
    { what: 'Uniform cut that closes the gap', value: (4018 - 3558) / (112 + 205.5 + 153), shown: 0.98, tol: 0.005 },
    // break-up
    { what: 'Dis-synergies a year', value: A.dissynergies, shown: 12.0 },
    { what: 'Dis-synergy multiple', value: A.dissynergyMultiple, shown: 8.5 },
    { what: 'Dis-synergies capitalised', value: 12 * 8.5, shown: 102 },
    { what: 'Stranded a year', value: A.strandedCosts, shown: 12.0 },
    { what: 'Stranded capitalised', value: 12 * 8.5, shown: 102 },
    { what: 'Separation', value: A.separationCosts, shown: 45.0 },
    { what: 'Separation after tax', value: 45 * 0.75, shown: 33.75 },
    { what: 'Tax rate', value: TAX * 100, shown: 25 },
    { what: 'Tax rate decimal', value: TAX, shown: 0.25 },
    { what: 'Frozen basis', value: A.frozenTaxBasis, shown: 600 },
    { what: 'Frozen gain', value: 1071 - 600, shown: 471 },
    { what: 'Sale tax', value: 0.25 * 471, shown: 117.75 },
    { what: 'Total costs', value: 102 + 102 + 33.75 + 117.75, shown: 355.5 },
    { what: 'Costs per share', value: 355.5 / 120, shown: 2.96 },
    { what: 'Break-up EV', value: 4018 - 355.5, shown: 3662.5 },
    { what: 'Break-up equity', value: 3662.5 - 1110, shown: 2552.5 },
    { what: 'Break-up per share', value: 2552.5 / 120, shown: 21.27 },
    { what: 'Engine break-up per share', value: B.perShare, shown: 21.27 },
    { what: 'Gain over market EV', value: (3662.5 / 3558 - 1) * 100, shown: 2.9, tol: 0.05 },
    { what: 'Gain per share %', value: (2552.5 / 120 / 20.4 - 1) * 100, shown: 4.3, tol: 0.05 },
    { what: 'Gain per share $', value: 2552.5 / 120 - 20.4, shown: 0.87 },
    { what: 'Vs June 30', value: (2552.5 / 120 / 19.5 - 1) * 100, shown: 9.1, tol: 0.05 },
    { what: 'Paper gap', value: 4018 - 3558, shown: 460 },
    { what: 'Gain after costs, 1dp', value: 3662.5 - 3558, shown: 104.5 },
    { what: 'Market cap in break-up text', value: 20.4 * 120, shown: 2448 },
    { what: 'Gain as share of market cap equals the per-share gain', value: (3662.5 - 3558) / 2448 * 100, shown: 4.3, tol: 0.05 },
    { what: 'Gap after costs', value: 3662.5 - 3558, shown: 104.5, tol: 0.05 },
    { what: 'Costs absorb more than three-quarters', value: 355.5 / 460, shown: 0.77, tol: 0.01 },
    { what: 'Stake shares', value: 0.048 * 120, shown: 5.76 },
    { what: 'Stake below 5%', value: A.stake < 0.05 ? 1 : 0, shown: 1 },
    { what: 'SOTP without head office per share', value: (4358 - 1110) / 120, shown: 27.07 },
    { what: 'June 30 EV (not shown)', value: june30Ev, shown: 19.5 * 120 + 1110 },
    // Halden (fictional)
    { what: 'Halden hotels EBITDA', value: HAL.hotels.ebitda, shown: 240 },
    { what: 'Halden hotel multiple', value: HAL.hotels.multiple, shown: 12.0 },
    { what: 'Halden hotels value', value: 240 * 12, shown: 2880 },
    { what: 'Halden cruises', value: HAL.cruisesDcf, shown: 1150 },
    { what: 'Halden insurer NI', value: HAL.insurer.netIncome, shown: 40 },
    { what: 'Halden insurer PE', value: HAL.insurer.pe, shown: 11.0 },
    { what: 'Halden corporate', value: 30 * 9, shown: 270 },
    { what: 'Halden op EV', value: 2880 + 1150 - 270, shown: 3760 },
    { what: 'Halden after debt', value: 3760 - 1900, shown: 1860 },
    { what: 'Halden insurer value', value: 40 * 11, shown: 440 },
    { what: 'Halden equity', value: 1860 + 440, shown: 2300 },
    { what: 'Halden per share', value: 2300 / 200, shown: 11.50 },
    { what: 'Halden cap', value: 9.5 * 200, shown: 1900 },
    { what: 'Halden discount', value: (1 - 1900 / 2300) * 100, shown: 17.4, tol: 0.05 },
    // evidence
    { what: 'Berger–Ofek about 15%', value: 15, shown: 15 },
    { what: 'Berger–Ofek period start', value: 1986, shown: 1986 },
    { what: 'Berger–Ofek period end', value: 1991, shown: 1991 },
    { what: '§355 five years', value: 5, shown: 5 },
    { what: '13D threshold', value: 5, shown: 5 },
    { what: '13D days', value: 5, shown: 5 },
    { what: '13D days before 2023', value: 10, shown: 10 },
    { what: 'SEC amendments year', value: 2023, shown: 2023 },
  ],
};
