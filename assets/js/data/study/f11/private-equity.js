// private-equity.js — F11 · Private equity. Content only; exercises are in private-equity.ex.js.
// Figures from case.js: IRONBRIDGE (Ironbridge Capital Partners IV: size, terms, the seven deals and the secondary bid),
// BENCHMARKS (the fictional vintage quartiles), NORTHFIELD and DERIVED.ironbridge (the value bridge, the deal statistics,
// Northfield's multiples, gross against net). The lesson adds no case facts: the years to realisation in the secondary
// example are an assumption the analyst varies, labelled as such. Every printed number is restated in `checks`, most by
// an independent re-computation from the deal table.
import { IRONBRIDGE, BENCHMARKS, NORTHFIELD, DERIVED as D } from './case.js?v=51';

const f0 = (x) => x.toLocaleString('en-US', { maximumFractionDigits: 0 });
const f1 = (x) => x.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const f2 = (x) => x.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const f3 = (x) => x.toLocaleString('en-US', { minimumFractionDigits: 3, maximumFractionDigits: 3 });
const pc = (x, d = 1) => (x * 100).toFixed(d);
const sum = (a) => a.reduce((s, x) => s + x, 0);
const neg = (x, f = f1) => (x < 0 ? `−${f(-x)}` : f(x));

// ---- the fund and its deals
const IB = IRONBRIDGE, T = IB.terms, I = D.ironbridge, B = I.bridge, S = I.dealStats, M = I.multiples, G = I.grossToNet;
const rows = B.rows, tot = B.total, sh = B.shares;
const deal = (n) => IB.deals.find((d) => d.name.startsWith(n)), row = (n) => rows.find((r) => r.name.startsWith(n));
const realised = IB.deals.filter((d) => d.exit), held = IB.deals.filter((d) => !d.exit);
const realCost = sum(realised.map((d) => d.equity0)), realValue = sum(realised.map((d) => d.equity1));
const heldCost = sum(held.map((d) => d.equity0)), heldValue = sum(held.map((d) => d.equity1));
const losers = rows.filter((r) => r.moic < 1), loserCost = sum(losers.map((r) => r.equity0)), loserValue = sum(losers.map((r) => r.equity1));
const simpleMean = sum(S.moics) / S.moics.length;
const uncalledFund = IB.size - I.contributedFund;
const H = row('Halden'), Hd = deal('Halden'), P = row('Pellow'), Pd = deal('Pellow'), F = row('Fenwick'), Fd = deal('Fenwick');
const C = row('Corvane');
const debtRise = Pd.netDebt1 - Pd.netDebt0;
// gross against net, and the benchmark
const bench = BENCHMARKS.buyout2019;
// Northfield's position and the secondary bid
const share = IB.northfield / IB.size, nav = M.nav, bid = IB.secondaryBid, price = I.secondaryPrice, discount = nav - price;
const uncalledN = IB.northfield - M.paidIn;
const buyerIrr = (n, real = 1) => ((real * nav) / price) ** (1 / n) - 1;
const navGross = I.unrealisedGross * share, carryN = I.accruedCarry * share;
const NB = D.northfield.byClass.buyouts, buyoutPolicy = NORTHFIELD.classes.find((c) => c.id === 'buyouts').policy;
const afterSaleW = (NB.value - nav) / (NORTHFIELD.total - discount);

export default {
  slug: 'private-equity',
  title: 'Private equity',
  blurb: 'A buyout fund as a portfolio of deals: where its gains come from, how many deals lose money, how investors leave early through secondaries and continuation funds, and what the evidence says about buyout returns.',
  status: 'reviewed',
  objectives: [
    'Explain how a buyout fund turns commitments into deals, and what dry powder and the investment period mean for its investors.',
    'Calculate a fund’s pooled multiple, loss ratio and the dispersion of its deal multiples, and explain why the pooled and average multiples differ.',
    'Analyse a buyout fund’s gain by summing each deal’s EBITDA growth, multiple change and debt paydown, and judge what the attribution hides.',
    'Price a secondary sale of a fund interest and evaluate it against holding, and describe continuation funds and co-investment.',
    'Summarise the published evidence on buyout funds’ returns against public markets and on how buyout firms say they create value.',
  ],
  prerequisites: [
    { lesson: 'f10/leveraged-buyouts', why: 'One buyout from entry to exit: sources and uses, the debt schedule, MOIC, IRR and the value-creation attribution this lesson sums across a fund.' },
    { lesson: 'f11/fund-structures-fees-and-carry', why: 'Ironbridge IV’s fees, preferred return, catch-up and carry turn the deals’ gross gains into Northfield’s net return.' },
    { lesson: 'f11/measuring-private-returns', why: 'TVPI, DPI, RVPI, net IRR and the vintage quartiles used here to judge Ironbridge IV.' },
  ],
  case: 'lantern',
  concept: [
    { case: `Northfield University Endowment committed $${f0(IB.northfield)} million to <b>${IB.name}</b>, a $${f0(IB.size)} million buyout fund of the ${IB.vintage} vintage managed by Ironbridge Capital, the sponsor met in F10’s <i>Leveraged buyouts</i>. Ten years on, the fund has bought seven companies, sold four and still holds three. A secondary buyer has offered Northfield ${pc(bid, 0)}% of its stake’s value to take the stake off its hands. Before the investment committee answers, the analyst (you) must explain where the fund’s gains came from, how many deals lost money, and what the bid is worth. (Ironbridge IV, its deals, the bid and the benchmark are fictional.)` },
    { h: 'From one deal to a fund' },
    { p: `F10 followed one <g>leveraged buyout</g> from entry to exit. A buyout fund does the same thing six to ten times. Its <g>private-equity sponsor</g> raises commitments from investors, the limited partners, then calls the money as it finds companies to buy, during an investment period (five years for Ironbridge IV). Each company is bought with a slice of the fund’s equity and a large loan raised by the company itself, improved for a few years and sold. The fund’s result is the sum of its deals, less its fees and the sponsor’s carried interest (<i>Fund structures, fees and carry</i>).` },
    { p: `Commitments that have not yet been called are the fund’s <g>dry powder</g>. Across the industry, dry powder is money waiting for deals: when there is a lot of it, sponsors compete for the same companies and entry prices rise. Inside one fund it is a clock: a manager who has called little by the end of the investment period has either been disciplined or failed to find deals. Ironbridge IV called $${f1(I.contributedFund)} million of its $${f0(IB.size)} million (deal equity plus fees net of offsets); the $${f1(uncalledFund)} million left can now be used only for fees, expenses and follow-on investments in the companies it already owns.` },
    { p: 'Finding the deals is the sponsor’s first job. Many companies are sold through auctions run by investment banks, in which several sponsors and trade buyers bid and the highest price usually wins; a sponsor that wins too many auctions may simply be paying the most. Others are found through the sponsor’s own industry contacts, sold by founders or families who value a quick, certain deal, or carved out of larger groups. A limited partner judging a manager asks how its deals were sourced and at what multiples, because the entry price fixes much of the return before any work on the company begins.' },
    { h: 'Seven deals, one result' },
    { p: `Each deal’s equity value is EBITDA × the EV/EBITDA multiple − net debt, at entry and on 30 June 2029 (at the sale for the four exited deals, at Ironbridge’s marks for the three it still holds). The table sets them side by side, in $ millions.` },
    { table: {
      caption: `${IB.name}: the seven deals at entry and now ($ millions; fictional)`,
      head: ['Deal', 'Entry', 'EBITDA', 'Multiple', 'Net debt', 'Equity in', 'Equity now', 'MOIC'],
      rows: IB.deals.map((d, i) => [d.name + (d.exit ? ` (sold ${d.exit.slice(0, 4)})` : ' (held)'), d.entry.slice(0, 4), `${f0(d.ebitda0)} → ${f0(d.ebitda1)}`, `${f1(d.multiple0)} → ${f1(d.multiple1)}`, `${f0(d.netDebt0)} → ${f0(d.netDebt1)}`, f1(d.equity0), f1(d.equity1), f2(rows[i].moic)]),
      foot: [['<b>All seven</b>', '', '', '', '', `<b>${f1(tot.equity0)}</b>`, `<b>${f1(tot.equity1)}</b>`, `<b>${f2(tot.moic)}</b>`]],
      align: ['l', 'l', 'r', 'r', 'r', 'r', 'r', 'r'],
    } },
    { p: `The fund’s <i>pooled</i> gross multiple is total value ÷ total cost: $${f1(tot.equity1)} ÷ $${f1(tot.equity0)} = ${f2(S.pooled)}. The four sold deals returned $${f1(realValue)} million on $${f1(realCost)} million (${f2(realValue / realCost)}×); the three held deals are marked at $${f1(heldValue)} million on $${f1(heldCost)} million (${f2(heldValue / heldCost)}×). That split matters: about a quarter of the value rests on Ironbridge’s own marks, which no sale has yet tested.` },
    { p: `Two deals lost money. Fenwick Retail was sold for $${f1(F.equity1)} million after $${f1(F.equity0)} million went in, and Brackwater Foods is marked at $${f1(row('Brackwater').equity1)} million against $${f1(row('Brackwater').equity0)} million. The <g>loss ratio</g>, the share of invested capital in deals worth less than cost, is ($${f0(F.equity0)} + $${f0(row('Brackwater').equity0)}) ÷ $${f1(tot.equity0)} = ${pc(S.lossRatio)}%. It counts capital, not deals: ${losers.length} of ${rows.length} deals (${pc(S.lossCount)}%) lost money. Together they returned $${f1(loserValue)} million of $${f1(loserCost)} million.` },
  ],
  theory: [
    { h: 'Pooled, average and median multiples' },
    { p: `A fund’s deal multiples are spread widely: from ${f3(S.worst)}× (Fenwick) to ${f2(S.best)}× (Corvane), with a median of ${f2(S.median)}×, quartiles of ${f2(S.q1)}× and ${f2(S.q3)}× and a standard deviation of ${f2(S.sd)}. The simple average of the seven multiples is ${f2(simpleMean)}×, below the pooled ${f2(S.pooled)}×, because the two best deals were also among the largest. The pooled figure is what the investors earned before fees; the average treats a $${f0(F.equity0)} million deal and a $${f0(H.equity0)} million deal as equal, and so describes the manager’s typical deal rather than the fund. Report both, with the loss ratio, because a pooled multiple can hide a fund that depends on one or two big wins.` },
    { h: 'The value bridge, summed' },
    { p: `F10’s attribution splits one deal’s gain into three parts; for a fund, apply it deal by deal and add up. For each deal, EBITDA growth is valued at the entry multiple, the change in multiple is applied to today’s EBITDA, and debt paydown is the fall in net debt. Halden Packaging, for example: ($${f0(Hd.ebitda1)} − $${f0(Hd.ebitda0)}) × ${f1(Hd.multiple0)} = $${f1(H.ebitdaGrowth)} million from EBITDA growth, (${f1(Hd.multiple1)} − ${f1(Hd.multiple0)}) × $${f0(Hd.ebitda1)} = $${f1(H.multiple)} million from the higher multiple, and $${f0(Hd.netDebt0)} − $${f0(Hd.netDebt1)} = $${f1(H.deleveraging)} million from paying down debt: $${f1(H.gain)} million in all. Unlike F10’s single deal, the bridge here has no fee term: the case values each deal’s equity directly, and Ironbridge’s ${pc(T.transactionFee, 0)}% transaction fees are fully offset against its management fee.` },
    { table: {
      caption: 'Where Ironbridge IV’s gross gain came from ($ millions; fictional)',
      head: ['Deal', 'EBITDA growth', 'Multiple change', 'Debt paydown', 'Gain'],
      rows: rows.map((r) => [r.name, neg(r.ebitdaGrowth), neg(r.multiple), neg(r.deleveraging), neg(r.gain)]),
      foot: [['<b>Fund</b>', `<b>${f1(tot.ebitdaGrowth)}</b>`, `<b>${f1(tot.multiple)}</b>`, `<b>${f1(tot.deleveraging)}</b>`, `<b>${f1(tot.gain)}</b>`], ['Share of the gain', `${pc(sh.ebitdaGrowth)}%`, `${pc(sh.multiple)}%`, `${pc(sh.deleveraging)}%`, '100%']],
      align: ['l', 'r', 'r', 'r', 'r'],
    } },
    { p: `Read at fund level, Ironbridge IV made ${pc(sh.ebitdaGrowth, 0)}% of its $${f1(tot.gain)} million gain by growing EBITDA, ${pc(sh.multiple, 0)}% from higher multiples and ${pc(sh.deleveraging, 0)}% by paying down debt. That is the profile a limited partner hopes to see: most of the gain came from the businesses, and the part that depended on the market’s mood, the multiple, was small. It is the same emphasis buyout managers give in Gompers, Kaplan and Mukharlyamov’s survey: of the levers they named, increasing revenue mattered most.` },
    { p: `The bridge has a blind spot. Pellow Dental Group’s EBITDA doubled, from $${f0(Pd.ebitda0)} million to $${f0(Pd.ebitda1)} million, but it ${Pd.note}: its net debt rose by $${f0(debtRise)} million, so its debt “paydown” is −$${f0(-P.deleveraging)} million. The bridge credits $${f0(P.ebitdaGrowth)} million to EBITDA growth that was largely bought with borrowed money. A <g>buy-and-build</g> strategy can create value, by buying small firms at lower multiples than the larger group commands, but organic growth and acquired growth are different skills. Ask the manager to split them, and look at the net effect: Pellow’s gain is $${f1(P.gain)} million, not $${f1(P.ebitdaGrowth)} million.` },
    { h: 'Gross deals, net fund' },
    { p: `The ${f2(S.pooled)}× above is gross: it is what the companies returned before Ironbridge took its management fees and carried interest. Northfield’s own figures, measured as in <i>Measuring private returns</i>, are lower: a net TVPI of ${f2(M.tvpi)}, a DPI of ${f2(M.dpi)} and a net IRR of ${pc(I.irr, 2)}%, against a gross IRR of ${pc(G.grossIrr, 2)}% on the same deals. The gap of ${pc(G.irrGap, 2)} points a year is what the manager costs. Against the (fictional) benchmark for ${bench.funds} buyout funds of the ${IB.vintage} vintage, Ironbridge IV’s net IRR is between the median (${pc(bench.irr.median)}%) and the top quartile (${pc(bench.irr.q1)}%), and so is its TVPI (median ${f2(bench.tvpi.median)}, top quartile ${f2(bench.tvpi.q1)}): a second-quartile fund.` },
    { h: 'Leaving early: secondaries and continuation funds' },
    { p: `A limited partnership interest cannot be redeemed, but it can be sold. In a <g>secondary sale</g>, an investor sells its interest in a fund to another investor, who takes over both the unrealised companies and any commitment not yet called. Prices are quoted as a percentage of the fund’s latest reported NAV. Northfield’s stake has a NAV of $${f2(nav)} million (its ${pc(share, 0)}% of the $${f0(I.unrealisedGross)} million at which Ironbridge marks the three held companies, $${f2(navGross)} million, less $${f2(carryN)} million of carried interest that would be due if they were sold at those marks), and $${f2(uncalledN)} million of its commitment is still uncalled. At ${pc(bid, 0)}% of NAV the buyer would pay $${f2(price)} million, a discount of $${f2(discount)} million.` },
    { p: 'The discount is not simply a loss. The buyer pays now for cash that will arrive only when the remaining companies are sold, and it bears the risk that the marks are too high. If the NAV is realised in full in two years, the price gives the buyer ' + `${pc(buyerIrr(2))}% a year; in three years, ${pc(buyerIrr(3))}%. A seller accepts a discount for liquidity, to rebalance, or to stop paying fees and administering a small, old position; it should refuse one that merely transfers a good return to the buyer.` },
    { p: `Sometimes the sponsor itself arranges the sale. In a GP-led secondary, the commonest form of which is a <g>continuation fund</g>, the manager moves one or more companies it still wants to own from an old fund into a new vehicle it also manages, financed by new secondary investors. Existing limited partners choose to sell at the new price or to roll their interest into the new vehicle. The manager sits on both sides: it sets, or at least runs, the price at which its old investors sell to its new ones, and it usually earns fresh fees and carry. The Institutional Limited Partners Association’s 2023 guidance asks that such a deal maximise value for existing investors, that limited partners who roll over be no worse off than if there were no transaction, that a true status-quo option (no change to fees, carry or terms) always be offered, and that the manager take its conflicts to the fund’s limited partner advisory committee.` },
    { h: 'Co-investment' },
    { p: `A <g>co-investment</g> is a direct stake in one of the fund’s deals, offered by the sponsor to some limited partners alongside the fund, usually with no management fee and no carried interest, or reduced ones. The sponsor gets a larger cheque without a larger fund; the limited partner gets the deal’s gross return on that slice and can raise its exposure to a manager it trusts more cheaply. The costs are concentration (one company, not seven), the need to decide within days, and selection: a sponsor may offer co-investment mainly on the deals too large, or too risky, to keep in the fund.` },
    { h: 'The evidence' },
    { p: `Harris, Jenkinson and Kaplan studied the cash flows of nearly 1,400 US buyout and venture funds from Burgiss, a data provider whose data come from more than 200 institutional investors. They found that average US buyout funds have outperformed the S&amp;P 500 by 20% to 27% over the life of a fund, or more than 3% a year, measured with the Kaplan–Schoar public market equivalent, and that two other commercial databases gave similar results while a third gave lower ones. Those are averages across funds. In the (fictional) benchmark used here, the first-quartile threshold for 2019 buyout funds is a net IRR of ${pc(bench.irr.q1)}% and the third-quartile threshold ${pc(bench.irr.q3)}%, a spread of ${pc(bench.irr.q1 - bench.irr.q3)} points, more than twice the average outperformance: for an investor who will hold a handful of funds, which managers it picks matters at least as much as whether it owns buyouts at all.` },
    { p: 'Gompers, Kaplan and Mukharlyamov surveyed 79 private-equity investors with more than $750 billion under management. Few use discounted cash flows or net present value to choose deals; they rely on IRRs and multiples of invested capital, as F10’s sponsor did. Asked how they create value, they put increasing revenue and improving incentives and governance first, then preparing the company for a high-value exit, then add-on acquisitions, replacing management and cutting costs. Different firms combine the financial, governance and operational engineering of F10 in different proportions.' },
  ],
  formulas: [
    { id: 'pe-pooled', name: 'Pooled multiple and loss ratio of a fund’s deals',
      tex: String.raw`MOIC_{\text{pooled}} = \frac{\sum_i V_i}{\sum_i E_i}, \qquad \text{Loss ratio} = \frac{\sum_{i:\,V_i < E_i} E_i}{\sum_i E_i}`,
      where: [[String.raw`V_i`, 'Deal i’s equity value: sale proceeds, or the manager’s current mark', '$'], [String.raw`E_i`, 'Equity invested in deal i', '$'], [String.raw`MOIC_{\text{pooled}}`, 'The fund’s gross multiple, every deal weighted by its cost', '×']],
      assumptions: 'Gross: before management fees and carried interest. Unrealised deals at the manager’s marks.' },
    { id: 'pe-bridge', name: 'The value bridge summed over a fund',
      tex: String.raw`\sum_i (V_i - E_i) = \sum_i (EBITDA_{1,i} - EBITDA_{0,i})\,m_{0,i} + \sum_i (m_{1,i} - m_{0,i})\,EBITDA_{1,i} + \sum_i (ND_{0,i} - ND_{1,i})`,
      where: [[String.raw`EBITDA_{0,i}, EBITDA_{1,i}`, 'Deal i’s EBITDA at entry and now (or at the sale)', '$'], [String.raw`m_{0,i}, m_{1,i}`, 'Its EV/EBITDA multiple at entry and now', '×'], [String.raw`ND_{0,i}, ND_{1,i}`, 'Its net debt at entry and now', '$'], [String.raw`V_i, E_i`, 'Equity value now and equity invested: EBITDA × multiple − net debt', '$']],
      note: 'F10’s identity without fees, applied deal by deal and added up. Acquisitions funded with debt appear as EBITDA growth and negative debt paydown.' },
    { id: 'pe-secondary', name: 'A secondary buyer’s return',
      tex: String.raw`P = b \times NAV, \qquad r_{\text{buyer}} = \left(\frac{q \times NAV}{P}\right)^{1/n} - 1`,
      where: [[String.raw`P`, 'Price paid for the fund interest', '$'], [String.raw`b`, 'Bid as a share of NAV', ''], [String.raw`NAV`, 'The interest’s reported net asset value, after accrued carry', '$'], [String.raw`q`, 'What the remaining companies realise, as a share of NAV', ''], [String.raw`n`, 'Years until they are realised', 'years'], [String.raw`r_{\text{buyer}}`, 'The buyer’s annual return', '']],
      assumptions: 'One payout at the end; any uncalled commitment the buyer takes over, and further fees, are ignored.' },
  ],
  examples: [
    { level: 'simple', title: 'Ironbridge IV’s pooled multiple and loss ratio', fictional: true,
      setup: `Use the seven deals in the table: equity in and equity now. What are the fund’s pooled gross multiple, its loss ratio and the simple average of the deal multiples?`,
      steps: [
        `Total equity in: ${rows.map((r) => f0(r.equity0)).join(' + ')} = $${f1(tot.equity0)} million. Total value now: ${rows.map((r) => f1(r.equity1)).join(' + ')} = $${f1(tot.equity1)} million.`,
        `Pooled multiple: $${f1(tot.equity1)} ÷ $${f1(tot.equity0)} = ${f2(S.pooled)}×.`,
        `Deals below cost: Fenwick ($${f0(F.equity0)} million in) and Brackwater ($${f0(row('Brackwater').equity0)} million in). Loss ratio: $${f0(loserCost)} ÷ $${f1(tot.equity0)} = ${pc(S.lossRatio)}%.`,
        `Average of the seven multiples: (${S.moics.map((m) => f2(m)).join(' + ')}) ÷ 7 = ${f2(simpleMean)}×.`,
      ],
      answer: `Pooled ${f2(S.pooled)}×; loss ratio ${pc(S.lossRatio)}%; simple average ${f2(simpleMean)}×.`,
      interpretation: `The pooled multiple is above the average because the winners (Halden and Corvane, $${f0(H.equity0 + C.equity0)} million of cost) were large. Nearly a quarter of the capital sits in deals that lost money; the fund still more than doubled its money gross.` },
    { level: 'challenging', title: 'The fund’s value bridge, and what Pellow does to it', fictional: true,
      setup: `Attribute Ironbridge IV’s gross gain to EBITDA growth, multiple change and debt paydown, deal by deal. Then ask how the picture changes if Pellow Dental’s growth, which was bought with debt, is treated as one item.`,
      steps: [
        `Halden: ($${f0(Hd.ebitda1)} − $${f0(Hd.ebitda0)}) × ${f1(Hd.multiple0)} = $${f1(H.ebitdaGrowth)} million; (${f1(Hd.multiple1)} − ${f1(Hd.multiple0)}) × $${f0(Hd.ebitda1)} = $${f1(H.multiple)} million; $${f0(Hd.netDebt0)} − $${f0(Hd.netDebt1)} = $${f1(H.deleveraging)} million. Total $${f1(H.gain)} million = $${f1(H.equity1)} − $${f1(H.equity0)}.`,
        `Repeat for every deal and add the columns: EBITDA growth $${f1(tot.ebitdaGrowth)} million, multiple change $${f1(tot.multiple)} million, debt paydown $${f1(tot.deleveraging)} million; total $${f1(tot.gain)} million = $${f1(tot.equity1)} − $${f1(tot.equity0)}.`,
        `Shares: ${pc(sh.ebitdaGrowth)}%, ${pc(sh.multiple)}% and ${pc(sh.deleveraging)}%.`,
        `Pellow: EBITDA growth ($${f0(Pd.ebitda1)} − $${f0(Pd.ebitda0)}) × ${f1(Pd.multiple0)} = $${f1(P.ebitdaGrowth)} million, debt paydown $${f0(Pd.netDebt0)} − $${f0(Pd.netDebt1)} = −$${f1(-P.deleveraging)} million. Netting the debt against the growth it paid for leaves $${f1(P.ebitdaGrowth + P.deleveraging)} million; the multiple adds $${f1(P.multiple)} million.`,
        `Without Pellow’s gross figures, the other six deals’ EBITDA growth is $${f1(tot.ebitdaGrowth - P.ebitdaGrowth)} million and their debt paydown $${f1(tot.deleveraging - P.deleveraging)} million.`,
      ],
      answer: `$${f1(tot.gain)} million: ${pc(sh.ebitdaGrowth)}% EBITDA growth, ${pc(sh.multiple)}% multiple change, ${pc(sh.deleveraging)}% debt paydown. Pellow alone contributes $${f1(P.ebitdaGrowth)} million of “growth” and −$${f1(-P.deleveraging)} million of “paydown”.`,
      interpretation: 'The fund-level headline flatters operational skill a little: part of the EBITDA growth was purchased. An investor should ask how much of each deal’s EBITDA growth was organic, and at what multiples the add-ons were bought.' },
    { level: 'applied', title: 'Should Northfield sell its Ironbridge IV stake at 90% of NAV?', fictional: true,
      setup: `Northfield’s stake has a NAV of $${f2(nav)} million and $${f2(uncalledN)} million of uncalled commitment. A secondary buyer bids ${pc(bid, 0)}% of NAV. Buyouts are ${pc(NB.value / NORTHFIELD.total)}% of Northfield’s $${f0(NORTHFIELD.total)} million against a ${pc(buyoutPolicy, 0)}% policy weight. Advise the committee.`,
      steps: [
        `Price: ${pc(bid, 0)}% × $${f2(nav)} = $${f2(price)} million; the discount to NAV is $${f2(discount)} million.`,
        `What the buyer expects: if the three companies are sold at their marks in two years, it earns ($${f2(nav)} ÷ $${f2(price)})<sup>1/2</sup> − 1 = ${pc(buyerIrr(2))}% a year; in three years, ${pc(buyerIrr(3))}%. A buyer will only pay this if it thinks the marks are prudent or the exits are near.`,
        `What Northfield gives up: the $${f2(nav)} million NAV already allows for $${f2(carryN)} million of carry. The three held deals are ${pc(heldValue / tot.equity1)}% of the fund’s value, and include Brackwater (${f2(row('Brackwater').moic)}×) and the debt-financed Pellow: the marks are not obviously cautious.`,
        `Rebalancing: selling moves $${f2(nav)} million out of buyouts at a cost of $${f2(discount)} million. Buyouts would fall from ${pc(NB.value / NORTHFIELD.total)}% to ${pc(afterSaleW)}% of the endowment, still above the ${pc(buyoutPolicy, 0)}% target.`,
      ],
      answer: `The bid prices the stake at $${f2(price)} million, $${f2(discount)} million below NAV, and implies only ${pc(buyerIrr(2))}% a year to the buyer if the marks hold for two years. It barely helps the overweight.`,
      interpretation: 'Hold, unless the committee doubts the marks. The overweight will shrink anyway as Ironbridge sells its last three companies over the next year or two (the fund’s ten-year life ends in 2029, and its terms allow two one-year extensions). A secondary sale is the better tool when the position is large, its marks look high, or cash is needed now.' },
  ],
  demo: [
    { widget: 'pe-marks', intro: 'The three companies Ironbridge still holds are at its own marks. Change their EBITDA and exit multiples and watch the fund’s pooled multiple, its loss ratio and the bridge move: how much of the result depends on marks no sale has tested?' },
    { widget: 'pe-secondary', intro: 'Set the bid, how long the remaining companies take to sell and what they fetch against today’s NAV. The chart shows the buyer’s annual return at each holding period: the return Northfield gives up if it sells.' },
  ],
  mistakes: [
    { title: 'Averaging deal multiples instead of pooling them', html: `The average of Ironbridge IV’s seven multiples is ${f2(simpleMean)}×; the fund made ${f2(S.pooled)}× on its money. The average weights a $${f0(F.equity0)} million deal like a $${f0(H.equity0)} million one. Pool (total value ÷ total cost) for what investors earned; use the median and the loss ratio for how consistent the manager is.` },
    { title: 'Counting acquired EBITDA as operating skill', html: `Pellow Dental’s EBITDA rose by $${f0(Pd.ebitda1 - Pd.ebitda0)} million, but it borrowed $${f0(debtRise)} million more to buy practices. The bridge shows $${f0(P.ebitdaGrowth)} million of EBITDA growth and −$${f0(-P.deleveraging)} million of debt paydown; only the net, with the multiple paid for the add-ons, says whether the strategy created value.` },
    { title: 'Comparing gross deal returns with net fund returns', html: `Deal multiples and the ${pc(G.grossIrr, 2)}% gross IRR are before fees and carry; Northfield earned ${pc(I.irr, 2)}% net. A manager’s marketing usually leads with gross figures. Compare like with like: gross with gross, and net with the benchmark’s net quartiles.` },
    { title: 'Treating NAV as cash', html: `NAV is the manager’s estimate of what unsold companies would fetch, after the carry that would then be due. It is not a price anyone has paid: the secondary bid of $${f2(price)} million is one market’s view of $${f2(nav)} million of NAV. Treat the unrealised part of TVPI (RVPI ${f2(M.rvpi)}) with more caution than the realised part (DPI ${f2(M.dpi)}).` },
    { title: 'Assuming a secondary discount is the seller’s loss', html: 'The discount compensates the buyer for waiting and for the risk that the marks are wrong. Whether selling is costly depends on what the remaining companies will fetch and when, not on the gap to NAV alone.' },
  ],
  application: [
    { p: `<b>The limited partner’s due diligence.</b> Before committing to Ironbridge’s next fund, Northfield’s analyst rebuilds this table for every earlier fund: pooled multiple, loss ratio, the realised and unrealised split, and the bridge with organic and acquired growth separated. A manager whose returns come mostly from multiple expansion in a period of rising markets has shown less than one whose companies’ profits grew. <i>Due diligence and allocation</i> returns to these questions.` },
    { p: '<b>The secondary market.</b> Secondary funds buy limited partners’ stakes and, increasingly, invest in continuation funds. They price each fund company by company, from the latest marks, their own view of each business and the expected timing of exits. Sellers include institutions that are over their target weight, need cash, or want to tidy up a long tail of small, old positions.' },
    { p: '<b>The advisory committee.</b> When Ironbridge proposes a continuation fund, the limited partner advisory committee, on which Northfield may sit, must judge whether the price was set by a genuine competitive process, whether rolling investors are offered the status quo, and whether the manager’s new fees and carry are justified. ILPA’s guidance is the checklist most committees start from.' },
    { case: `The committee decides to hold the Ironbridge IV stake. The ${pc(bid, 0)}% bid would cut the buyout overweight by less than a point at a cost of $${f2(discount)} million, and the three remaining companies are due to be sold soon. It asks the analyst to watch Brackwater and Pellow at each quarterly report. The next lesson moves from mature buyouts to the other end of private equity: Larkspur’s venture funds and Brewbox, the start-up from F10.` },
  ],
  summary: [
    'A buyout fund calls its investors’ commitments during an investment period, buys six to ten companies with equity and borrowed money, and returns the sum of its deals less fees and carry. Uncalled commitments are dry powder.',
    `Pool deals for the fund’s gross multiple (total value ÷ total cost: ${f2(S.pooled)}× for Ironbridge IV); report the loss ratio (capital in deals below cost: ${pc(S.lossRatio)}%) and the spread of deal multiples alongside it.`,
    `Summed over deals, the value bridge splits the gain into EBITDA growth, multiple change and debt paydown (${pc(sh.ebitdaGrowth, 0)}%, ${pc(sh.multiple, 0)}% and ${pc(sh.deleveraging, 0)}% here). Debt-funded acquisitions inflate the first and shrink the third.`,
    `Gross deal returns are not investors’ returns: Ironbridge IV’s ${pc(G.grossIrr, 1)}% gross IRR is ${pc(I.irr, 1)}% net.`,
    'A secondary sale trades a fund interest at a percentage of NAV; the discount pays the buyer for time and for the risk in the marks. Continuation funds are secondaries the manager runs itself, with conflicts that ILPA asks it to manage openly.',
    'Co-investments give a limited partner a deal’s gross return with little or no fee and carry, at the cost of concentration and possible adverse selection.',
    'On average, US buyout funds have beaten the S&amp;P 500 by more than 3% a year (Harris, Jenkinson and Kaplan), but the spread between managers is wider than the average outperformance.',
  ],
  glossary: [
    { term: 'Dry powder', def: 'Capital committed to private funds that has not yet been called and invested; for one fund, its uncalled commitments.' },
    { term: 'Loss ratio', def: 'The share of a fund’s invested capital that went into deals now worth less than their cost.' },
    { term: 'Buy-and-build', def: 'A buyout strategy in which the sponsor buys a platform company and grows it by acquiring smaller firms in the same industry, usually financed partly with more debt.' },
    { term: 'Secondary sale', def: 'The sale by a limited partner of its interest in a private fund to another investor, who takes over the fund’s unrealised investments and any uncalled commitment; priced as a percentage of the fund’s net asset value.' },
    { term: 'Continuation fund', def: 'A new vehicle, managed by the same sponsor, that buys one or more companies from one of its older funds; the old fund’s investors can sell at the agreed price or roll their interest into the new vehicle. A form of GP-led secondary.' },
    { term: 'Co-investment', def: 'A direct investment by a fund’s limited partner in one of the fund’s deals, alongside the fund, usually with reduced or no management fee and carried interest.' },
  ],
  references: [
    { text: 'Harris, R. S., Jenkinson, T. &amp; Kaplan, S. N. (2014). “Private Equity Performance: What Do We Know?” <i>Journal of Finance</i>, 69(5), 1851–1882 (abstract, RePEc/IDEAS).', url: 'https://ideas.repec.org/a/bla/jfinan/v69y2014i5p1851-1882.html', checked: '2026-12-19' },
    { text: 'Kaplan, S. N. (2012). “Private Equity Performance: What Do We Know?” Harvard Law School Forum on Corporate Governance (the authors’ summary of the findings).', url: 'https://corpgov.law.harvard.edu/2012/08/13/private-equity-performance/', checked: '2026-12-19' },
    { text: 'Gompers, P., Kaplan, S. N. &amp; Mukharlyamov, V. (2016). “What do private equity firms say they do?” <i>Journal of Financial Economics</i>, 121(3), 449–476; summarised on the Harvard Law School Forum on Corporate Governance.', url: 'https://corpgov.law.harvard.edu/2016/09/21/what-do-private-equity-firms-say-they-do/', checked: '2026-12-19' },
    { text: 'Institutional Limited Partners Association (2023). <i>Continuation Funds: Considerations for Limited Partners and General Partners</i>.', url: 'https://ilpa.org/resource/continuation-funds-considerations-for-limited-partners-and-general-partners/', checked: '2026-12-19' },
  ],
  checks: [
    // fund and deals
    { what: 'Fund size', value: 2250, shown: 2250 }, { what: 'Northfield commitment', value: 45, shown: 45 }, { what: 'Vintage', value: 2019, shown: 2019 },
    { what: 'Called (deals + fees − offsets)', value: 1865 + I.feesTotal, shown: 2137.1, tol: 0.05 },
    { what: 'Uncalled', value: 2250 - (1865 + I.feesTotal), shown: 112.9, tol: 0.05 },
    { what: 'Halden equity in', value: 80 * 10 - 420, shown: 380 }, { what: 'Halden equity now', value: 125 * 11.5 - 250, shown: 1187.5 },
    { what: 'Fenwick in/now', value: (45 * 8 - 200) + (30 * 6.5 - 175), shown: 160 + 20 },
    { what: 'Corvane in/now', value: (40 * 15 - 260) + (78 * 17 - 180), shown: 340 + 1146 },
    { what: 'Tollgate in/now', value: (60 * 9 - 300) + (72 * 9.5 - 220), shown: 240 + 464 },
    { what: 'Brackwater in/now', value: (55 * 11 - 330) + (48 * 9 - 310), shown: 275 + 122 },
    { what: 'Pellow in/now', value: (35 * 13 - 225) + (70 * 13.5 - 400), shown: 230 + 545 },
    { what: 'Ostler in/now', value: (50 * 10 - 260) + (62 * 10.5 - 230), shown: 240 + 421 },
    { what: 'MOIC Halden', value: 1187.5 / 380, shown: 3.13, tol: 0.0051 }, { what: 'MOIC Fenwick', value: 20 / 160, shown: 0.13, tol: 0.0051 },
    { what: 'MOIC Corvane', value: 1146 / 340, shown: 3.37 }, { what: 'MOIC Tollgate', value: 464 / 240, shown: 1.93 }, { what: 'MOIC Brackwater', value: 122 / 275, shown: 0.44 },
    { what: 'MOIC Pellow', value: 545 / 230, shown: 2.37 }, { what: 'MOIC Ostler', value: 421 / 240, shown: 1.75 },
    { what: 'Total in', value: 380 + 160 + 340 + 240 + 275 + 230 + 240, shown: 1865.0 }, { what: 'Total now', value: 1187.5 + 20 + 1146 + 464 + 122 + 545 + 421, shown: 3905.5 },
    { what: 'Pooled', value: 3905.5 / 1865, shown: 2.09 }, { what: 'Engine pooled', value: S.pooled, shown: 2.09 },
    { what: 'Realised value / cost', value: (1187.5 + 20 + 1146 + 464) + (380 + 160 + 340 + 240), shown: 2817.5 + 1120.0 },
    { what: 'Realised multiple', value: 2817.5 / 1120, shown: 2.52 },
    { what: 'Held value / cost', value: (122 + 545 + 421) + (275 + 230 + 240), shown: 1088.0 + 745.0 }, { what: 'Held multiple', value: 1088 / 745, shown: 1.46 },
    { what: 'Loss ratio', value: (160 + 275) / 1865 * 100, shown: 23.3, tol: 0.05 }, { what: 'Engine loss ratio', value: S.lossRatio * 100, shown: 23.3, tol: 0.05 },
    { what: 'Loser cost / value', value: 435 + 142, shown: 435 + 142.0 },
    { what: 'Share of deals losing', value: 2 / 7 * 100, shown: 28.6, tol: 0.05 },
    { what: 'Worst / best', value: 20 / 160 + 1146 / 340, shown: 0.125 + 3.37, tol: 0.006 },
    { what: 'Median', value: 464 / 240, shown: 1.93 },
    { what: 'Quartiles (engine)', value: S.q1 + S.q3, shown: 1.10 + 2.75, tol: 0.01 },
    { what: 'SD of multiples', value: (() => { const m = [1187.5 / 380, 20 / 160, 1146 / 340, 464 / 240, 122 / 275, 545 / 230, 421 / 240]; const a = m.reduce((s, x) => s + x, 0) / 7; return Math.sqrt(m.reduce((s, x) => s + (x - a) ** 2, 0) / 6); })(), shown: 1.24 },
    { what: 'Simple average', value: (1187.5 / 380 + 20 / 160 + 1146 / 340 + 464 / 240 + 122 / 275 + 545 / 230 + 421 / 240) / 7, shown: 1.87 },
    { what: 'Halden + Corvane cost', value: 380 + 340, shown: 720 },
    // bridge
    { what: 'Halden EBITDA growth', value: (125 - 80) * 10, shown: 450.0 }, { what: 'Halden multiple', value: 1.5 * 125, shown: 187.5 }, { what: 'Halden paydown', value: 420 - 250, shown: 170.0 },
    { what: 'Halden gain', value: 1187.5 - 380, shown: 807.5 },
    { what: 'Fund EBITDA growth', value: 45 * 10 - 15 * 8 + 38 * 15 + 12 * 9 - 7 * 11 + 35 * 13 + 12 * 10, shown: 1506.0 },
    { what: 'Fund multiple change', value: 1.5 * 125 - 1.5 * 30 + 2 * 78 + 0.5 * 72 - 2 * 48 + 0.5 * 70 + 0.5 * 62, shown: 304.5 },
    { what: 'Fund paydown', value: 170 + 25 + 80 + 80 + 20 - 175 + 30, shown: 230.0 },
    { what: 'Fund gain', value: 3905.5 - 1865, shown: 2040.5 },
    { what: 'Shares', value: 1506 / 2040.5 * 100 + 304.5 / 2040.5 * 100 + 230 / 2040.5 * 100, shown: 73.8 + 14.9 + 11.3, tol: 0.1 },
    { what: 'Shares (rounded, 0 dp)', value: Math.round(1506 / 2040.5 * 100) + Math.round(304.5 / 2040.5 * 100) + Math.round(230 / 2040.5 * 100), shown: 74 + 15 + 11 },
    { what: 'Pellow EBITDA', value: 35 + 70, shown: 35 + 70 }, { what: 'Pellow debt rise', value: 400 - 225, shown: 175 },
    { what: 'Pellow EBITDA growth', value: 35 * 13, shown: 455 }, { what: 'Pellow multiple', value: 0.5 * 70, shown: 35.0 },
    { what: 'Pellow gain', value: 545 - 230, shown: 315.0 }, { what: 'Pellow growth net of debt', value: 455 - 175, shown: 280.0 },
    { what: 'Other six EBITDA growth', value: 1506 - 455, shown: 1051.0 }, { what: 'Other six paydown', value: 230 + 175, shown: 405.0 },
    { what: 'Transaction fee', value: 1, shown: 1 },
    // gross and net
    { what: 'Net TVPI', value: M.tvpi, shown: 1.66 }, { what: 'DPI', value: M.distributed / M.paidIn, shown: 1.32 }, { what: 'RVPI', value: M.nav / M.paidIn, shown: 0.34 },
    { what: 'Net IRR', value: I.irr * 100, shown: 11.40 }, { what: 'Gross IRR', value: G.grossIrr * 100, shown: 15.36 }, { what: 'Gap', value: (G.grossIrr - I.irr) * 100, shown: 3.97 },
    { what: 'Rounded IRRs', value: G.grossIrr * 100 + I.irr * 100, shown: 15.4 + 11.4, tol: 0.1 },
    { what: 'Benchmark', value: 64 + 9.5 + 13.5 + 1.45 + 1.75, shown: bench.funds + bench.irr.median * 100 + bench.irr.q1 * 100 + bench.tvpi.median + bench.tvpi.q1 },
    { what: 'Second quartile IRR', value: Number(I.irr > bench.irr.median && I.irr < bench.irr.q1), shown: 1 },
    { what: 'Second quartile TVPI', value: Number(M.tvpi > bench.tvpi.median && M.tvpi < bench.tvpi.q1), shown: 1 },
    // secondary
    { what: 'NAV', value: 0.02 * 1088 - 0.02 * I.accruedCarry, shown: 14.69 }, { what: 'Gross NAV share', value: 0.02 * 1088, shown: 21.76 }, { what: 'Carry share', value: 0.02 * I.accruedCarry, shown: 7.07 },
    { what: 'Share %', value: 45 / 2250 * 100, shown: 2 },
    { what: 'Uncalled Northfield', value: 45 - M.paidIn, shown: 2.26 },
    { what: 'Bid', value: 90, shown: 90 }, { what: 'Price', value: 0.9 * nav, shown: 13.22 }, { what: 'Discount', value: 0.1 * nav, shown: 1.47 },
    { what: 'Buyer IRR 2y', value: ((1 / 0.9) ** 0.5 - 1) * 100, shown: 5.4, tol: 0.05 }, { what: 'Buyer IRR 3y', value: ((1 / 0.9) ** (1 / 3) - 1) * 100, shown: 3.6, tol: 0.05 },
    { what: 'Buyout weight', value: 0.175 * 100, shown: 17.5 }, { what: 'Endowment', value: 2400, shown: 2400 }, { what: 'Buyout policy', value: 15, shown: 15 },
    { what: 'Weight after sale', value: (0.175 * 2400 - nav) / (2400 - 0.1 * nav) * 100, shown: 16.9, tol: 0.05 },
    { what: 'Held share of value', value: 1088 / 3905.5 * 100, shown: 27.9, tol: 0.05 },
    { what: 'Brackwater MOIC', value: 122 / 275, shown: 0.44 },
    { what: 'Survey', value: 79 + 750 + 1400 + 200, shown: 79 + 750 + 1400 + 200 },
    { what: 'HJK range', value: 20 + 27 + 3, shown: 50 },
    { what: 'Buyout quartile spread', value: 13.5 - 5.5, shown: (bench.irr.q1 - bench.irr.q3) * 100 }, { what: 'Buyout Q3 IRR', value: 5.5, shown: bench.irr.q3 * 100 },
    { what: 'Pellow EBITDA rise', value: 70 - 35, shown: 35 },
  ],
};
