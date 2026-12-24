// choosing-a-valuation-approach.js — F10 · Choosing a valuation approach. Content only; exercises are in
// choosing-a-valuation-approach.ex.js. Figures from case.js: MORROW (the 31 December 2028 balance sheet, options, the
// undisturbed and 30 June prices), DEAL and LBO (the two offers) and DERIVED.morrow (the DCF on 30 June 2029, the bridge,
// the value per share solved with the treasury-stock method, the market's figures). Every number is computed here and
// restated in `checks`.
import { MORROW, DEAL, LBO, DERIVED as D } from './case.js?v=49';
import * as DL from '../../../core/deals.js?v=49';

const f = (x, d = 1) => x.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const pc = (x, d = 1) => (x * 100).toFixed(d);

// Morrow & Pike's DCF and bridge (case)
const M = D.morrow, B = MORROW.balance, O = MORROW.options;
const ev = M.ev, eq = M.equity, claims = M.claims, per = M.perShare, basic = M.basicPerShare, dil = M.diluted;
const pensionPre = B.pensionDeficit, pensionAT = B.pensionAfterTax;
// the treasury-stock method at the solved value: which options are in the money and what they add
const itm = O.filter((o) => o.strike < per);
const nItm = itm.reduce((s, o) => s + o.n, 0), cashItm = itm.reduce((s, o) => s + o.n * o.strike, 0);
const bought = cashItm / per, netNew = nItm - bought;
// the wrong turns: leases deducted although rent is already in the cash flows; options ignored
const perIfLeases = DL.perShareValue({ equity: eq - B.leases, shares: MORROW.shares, options: O }).perShare;
// the market and the offers
const U = M.market.undisturbed, J = M.market.june30, und = MORROW.undisturbed.price;
const ibPrem = LBO.proposal / und - 1, hsPrem = DEAL.offer / und - 1, perVsUnd = per / und - 1;
const evEbitdaDcf = ev / MORROW.fy2028.ebitda;
// how generous the base terminal value is: 2033's reinvestment rate, the RONIC it implies at 3% growth, and the value
// per share if new capital earns only the current ROIC (the value-driver terminal value)
const TVv = M.terminal, gTv = 0.03, rr33 = M.reinvestment2033, ronicBase = gTv / rr33, perDriver = TVv.perShareDriver;
// a fictional hotel group for the simple example (IFRS 16 reporter: its cash flows are before lease payments)
const H = { ev: 2400, debt: 900, cash: 120, leases: 300, minorities: 60, associates: 45, pension: 40, tax: 0.25, preferred: 100, shares: 150 };
const hBridge = DL.equityBridge({ ev: H.ev, debt: H.debt, cash: H.cash, leases: H.leases, minorities: H.minorities, pensions: H.pension * (1 - H.tax), associates: H.associates, preferred: H.preferred });
const hEq = hBridge.equity, hPer = hEq / H.shares;

export default {
  slug: 'choosing-a-valuation-approach',
  title: 'Choosing a valuation approach',
  blurb: 'A business has no single value: it depends on who is asking, why and with what rights. Choose the standard of value and the method that fit the question, then carry an enterprise value all the way to a value per share, with leases, minority interests, associates, pensions and options, for Morrow & Pike on 30 June 2029.',
  status: 'reviewed',
  objectives: [
    'Distinguish intrinsic value, market price, fair market value, fair value and investment value, and explain how control and the buyer’s plans change what a business is worth to them.',
    'Choose between discounted cash flow, relative, asset-based and contingent-claim valuation for a given business and purpose, and justify the choice.',
    'Build the bridge from enterprise value to equity value, deciding for each claim and asset (debt, cash, leases, minority interests, associates, pensions, preferred shares) whether it belongs.',
    'Calculate a value per share with employee options by the treasury-stock method, solving the circularity between the value and the dilution.',
    'Compare a standalone value with market prices and offers stated on different standards of value.',
  ],
  prerequisites: [
    { lesson: 'f06/discounted-cash-flow-valuation', why: 'Morrow & Pike’s five-year DCF with a Gordon terminal value is the starting point; this lesson takes it to a value per share.' },
    { lesson: 'f06/relative-valuation', why: 'Equity and enterprise multiples, and why an enterprise value comes before an equity value.' },
    { lesson: 'f07/dcf-model', why: 'Lantern’s enterprise value to equity value, and the first warning about leases.' },
  ],
  case: 'lantern',
  concept: [
    { case: `It is June 2029. Morrow &amp; Pike Roasters, the listed coffee roaster you valued in F06, is in play. On ${LBO.date} ${LBO.sponsor}, a private-equity firm, proposed $${LBO.proposal.toFixed(2)} a share for a leveraged buyout. On ${DEAL.announced} ${DEAL.acquirer}, the larger food group for whose Harbour Street Coffee brand Morrow &amp; Pike already roasts, offered $${DEAL.offer.toFixed(2)}. Before any of this, on ${MORROW.undisturbed.date}, the shares closed at $${und.toFixed(2)}; on 30 June they stand at $${MORROW.june30.price.toFixed(2)}. Morrow &amp; Pike’s board has formed a committee of independent directors, and its adviser has to answer the question every bid raises: what is the company worth? (Every company, price and offer in this course is fictional.)` },
    { p: 'The question is incomplete. Worth to whom, for what purpose, and with what rights? A pension fund buying a few thousand shares on the exchange, a private-equity firm that would borrow heavily against the business, and a food group that would cut overlapping costs are pricing three different things. Before choosing a method, a valuer chooses a <g>standard of value</g>: the definition of value the answer will be measured against.' },
    { h: 'Standards of value' },
    { list: [
      `<b><g>Intrinsic value</g>.</b> The present value of the cash the business will produce as it is run now, at a rate that rewards its risk. This is the standalone value: the company with its current owners, plans and financing. F06 estimated it for Morrow &amp; Pike; this lesson updates it to 30 June 2029.`,
      `<b><g>Market value</g>.</b> What buyers and sellers pay on the exchange. The price of one share is a price for a small, easily sold stake with no say in how the company is run. The <g>undisturbed price</g>, $${und.toFixed(2)} on ${MORROW.undisturbed.date}, is the last price before bid rumours moved it.`,
      '<b><g>Fair market value</g>.</b> A legal standard, used above all for tax. United States tax regulations define it as the price at which property would change hands between a willing buyer and a willing seller, neither under any compulsion to buy or sell and both reasonably informed of the relevant facts. It is a hypothetical buyer, not any particular one.',
      '<b><g>Fair value</g> (accounting).</b> Accounting standards use their own definition. IFRS 13 defines fair value as the price that would be received to sell an asset, or paid to transfer a liability, in an orderly transaction between market participants at the measurement date: an exit price, based on what market participants in general would assume, not on one owner’s plans.',
      '<b><g>Investment value</g>.</b> The value to one particular buyer, including what that buyer alone can do with the business: its synergies, its tax position, the debt it can raise. Harbour Street’s and Ironbridge’s offers are bounded by their investment values, not by Morrow &amp; Pike’s standalone value.',
    ] },
    { p: 'Two features separate these standards. The first is <b>control</b>. A buyer of the whole company decides its strategy, its costs, its dividends and its debt; a buyer of one share decides nothing. A controlling buyer will pay for changes it can make, so a price for control is usually above the market price of a minority stake, and the gap is the premium the module on deals studies. The second is <b>whose plans count</b>. Intrinsic value and fair market value assume the business as it is, in the hands of a typical owner; investment value includes the buyer’s own plans. A strategic buyer such as Harbour Street brings synergies with its existing business; a financial buyer such as Ironbridge brings leverage and its own operating plan, and must earn its target return.' },
    { callout: 'key', title: 'State the standard before the number', html: `“Morrow &amp; Pike is worth $${per.toFixed(2)} a share” means nothing until you add “to a minority shareholder, standalone, on 30 June 2029, on these forecasts”. An offer of $${DEAL.offer.toFixed(2)} and a DCF of $${per.toFixed(2)} are not in conflict: they measure different things. The committee’s job is to know which is which.` },
    { h: 'Four ways to value a business' },
    { p: 'Whatever the standard, the methods fall into four families, the classification used in Aswath Damodaran’s survey of valuation approaches:' },
    { table: {
      caption: 'Four approaches and when each fits',
      head: ['Approach', 'What it does', 'Fits best', 'Weak when'],
      rows: [
        ['Discounted cash flow (intrinsic)', 'Present value of expected cash flows at a risk-adjusted rate', 'Businesses with forecastable cash flows: Morrow &amp; Pike, a utility, a toll road', 'Cash flows are negative or unforecastable; the value rests on a terminal value'],
        ['Relative (multiples)', 'Prices the business off what comparable firms or deals trade at', 'Many close peers or recent deals; a cross-check on a DCF', 'Peers differ in growth, risk or accounting; the whole sector is mispriced'],
        ['Asset-based (liquidation or accounting)', 'Values the assets one by one, at book, replacement or liquidation value', 'Holding companies, property firms, failing firms whose assets are worth more sold', 'The business earns well above or below the value of its assets'],
        ['Contingent-claim (options)', 'Values a claim whose payoff depends on another value, with option pricing', 'Equity of a firm near default; undeveloped reserves; patents', 'Inputs such as the volatility of the assets are hard to observe'],
      ],
      align: ['l', 'l', 'l', 'l'],
    } },
    { p: 'The approaches are complements, not rivals. A careful adviser to Morrow &amp; Pike’s committee would build a DCF (the next three lessons sharpen it), check it against the multiples of its peers and of past deals (module 2), and ask what each bidder could afford (module 3). An asset-based value matters for a firm worth more broken up or sold off; option pricing matters for Kestrel Retail’s shares in the last lesson of this module, because shareholders of a firm whose debts exceed its value own little more than an option.' },
  ],
  theory: [
    { h: 'From enterprise value to equity value' },
    { p: `A DCF of <g>free cash flow to the firm</g> at the <g>weighted average cost of capital</g> gives the <g>enterprise value</g>: the value of the operations, which belongs to every provider of capital together. Shareholders own what is left after the other claims, plus any assets whose value the cash flows left out. The <g>enterprise-to-equity bridge</g> lists them. The test for every line is one question: <b>are its cash flows already in the free cash flow I discounted?</b> If a claim’s payments are outside FCFF, subtract its value; if an asset’s income is outside FCFF, add its value; if they are inside, leave the line out, or you count it twice.` },
    { define: [
      ['Debt', 'Bonds, loans and drawn credit lines. Their interest is not in FCFF, so subtract their value: market value when it differs much from book, book value when the debt trades near par.'],
      ['Cash', 'Add cash and short-term investments not needed to run the business; their interest income is not in FCFF either. Some analysts keep a small operating cash balance inside the business.'],
      ['Lease liabilities', 'It depends on where the rent is. If the cash flows are after rent, do not subtract the leases; if they are before rent, subtract the lease liabilities as debt.'],
      ['Minority interests', 'A consolidated subsidiary that is not wholly owned is in the group’s accounts, and so in FCFF, at 100%. Subtract the value of the share the group does not own, its <g>non-controlling interest</g>: its market value if the subsidiary is listed, otherwise an estimate of it. The book value in the accounts is a common stand-in, as Morrow &amp; Pike’s is here, but it can be far from the value.'],
      ['Associates', 'A stake of roughly 20–50% in another company is usually accounted for with the equity method: one line of income, below EBIT and outside FCFF. Add the value of the stake, an <g>associate</g>: at market price if the associate is listed; its carrying amount in the accounts, which the case uses for Morrow &amp; Pike, is only a stand-in.'],
      ['Pension deficits', 'An unfunded defined-benefit pension promise is a debt to former and current staff, paid from future cash. Subtract the <g>pension deficit</g>, after tax if paying it in will be tax-deductible.'],
      ['Preferred shares', 'They rank ahead of common shares. Subtract their value.'],
      ['Employee options', 'Not subtracted as a dollar claim in the bridge; they dilute the value per share, treated next.'],
    ] },
    { h: 'Leases: follow the rent' },
    { p: `Accounting rules decide where the rent sits. Both US GAAP (ASC 842) and IFRS 16 put leases longer than a year on the balance sheet, as a right-of-use asset and a <g>lease liability</g>; they differ in the income statement. Under ASC 842 an operating lease’s cost is a single lease cost, generally spread evenly over the lease, among operating costs, so EBITDA and FCFF are after rent. Under IFRS 16 nearly every lease is accounted for like a US finance lease, with depreciation and interest in place of rent, so EBITDA is before lease costs. A practitioners’ guide to IFRS 16 puts the consequence plainly: count lease liabilities in net debt when calculating enterprise value, and keep cash flows and the discount rate on the same basis. Morrow &amp; Pike reports under US GAAP: its $${f(B.rent)} million of yearly rent is inside its EBITDA and its forecast FCFF. Its $${f(B.leases, 0)} million of operating lease liabilities, on its balance sheet under ASC 842, therefore stay out of the bridge. Deducting them as well would charge the rent twice, once in the cash flows and once as debt, and cut the value per share from $${per.toFixed(2)} to $${perIfLeases.toFixed(2)}. That is a convention of consistency, not a judgement that leases are not debt: an analyst can treat leases as debt, provided the rent is added back to the cash flows and the cost of capital includes the leases. F07 made the same point for Lantern’s cafés.` },
    { h: 'Dates and values' },
    { p: `A bridge mixes a value on one date with claims from a balance sheet. The case values Morrow &amp; Pike on 30 June 2029 with claims from its latest published balance sheet, ${B.date}, because the half-year report comes out in August. That is consistent, because the forecast discounts all of 2029’s free cash flow, the first half included: the cash Morrow &amp; Pike earns from January to June is in the enterprise value, not yet in the claims. Using 30 June claims instead would require dropping the first half’s cash flow from the forecast, or it would be counted twice. The simplification an analyst should state is smaller: the whole of 2029’s cash flow is discounted as if it arrived on 31 December, although half of it has already been earned, and anything paid out to shareholders since December, such as a dividend, must be deducted. Claims should be at their values, not their face amounts, wherever the two differ; for a firm in distress the difference is large, and the last lesson of this module returns to it.` },
    { h: 'Options and the value per share' },
    { p: 'Employees hold <g>stock options</g> to buy shares at fixed exercise prices. An option whose exercise price is below the value per share will be exercised, and the new shares dilute the old. The <g>treasury-stock method</g> counts the dilution: assume each in-the-money option is exercised and that the company uses the exercise money to buy back shares at the share’s value. Net new shares = options exercised − exercise money ÷ value per share. Accountants count options the same way, at the period’s average market price, for the <g>diluted earnings per share</g> F02 introduced. The method has a known weakness: it ignores the options’ time value. An option out of the money today is still worth something, and one in the money is worth more than its exercise value. A more careful alternative values the options with an option-pricing model, as in F08, and subtracts that value from the equity before dividing by the basic shares; the case keeps the treasury-stock method, which is common practice.' },
    { p: `There is a circle here. The dilution depends on the value per share, and the value per share depends on the dilution. It closes neatly. If the options with strikes K<sub>i</sub> are in the money, the shareholders after exercise own the equity value plus the exercise money, shared among all the shares: value per share = (equity + Σ n<sub>i</sub>K<sub>i</sub>) ÷ (shares + Σ n<sub>i</sub>). Start with the options in the money at the basic value per share, solve, and check that the same options are in the money at the answer. For Morrow &amp; Pike the result is $${per.toFixed(2)} on ${f(dil, 3)} million diluted shares, against $${basic.toFixed(2)} if the options were ignored.` },
    { callout: 'note', title: 'Why not use the market price?', html: `The diluted share count at the market price is right for working out what the market values the equity at ($${und.toFixed(2)} × ${f(U.diluted, 3)} million = $${f(U.equity)} million on ${MORROW.undisturbed.date}). It is wrong for a DCF value per share, because the options are exercised at whatever the share is worth; with a value above the price, more options are in the money and each buys back fewer shares.` },
  ],
  formulas: [
    { id: 'va-bridge', name: 'Enterprise value to equity value',
      tex: String.raw`E = EV - D + C - L - MI - P\,(1 - t) + A - PS`,
      where: [[String.raw`E`, 'Equity value', '$'], [String.raw`EV`, 'Enterprise value: the value of the operations (from FCFF at the WACC)', '$'], [String.raw`D`, 'Debt (market value where it differs from book)', '$'], [String.raw`C`, 'Cash and investments not needed for operations', '$'], [String.raw`L`, 'Lease liabilities, only if the cash flows are before lease payments', '$'], [String.raw`MI`, 'Value of minority (non-controlling) interests in consolidated subsidiaries', '$'], [String.raw`P`, 'Pension deficit before tax', '$'], [String.raw`t`, 'Tax rate at which paying the deficit is deductible', ''], [String.raw`A`, 'Value of associates and other investments whose income is not in FCFF', '$'], [String.raw`PS`, 'Preferred shares', '$']],
      assumptions: 'Each line is in the bridge only if its cash flows are not already in the free cash flow discounted; claims at their values on the valuation date.' },
    { id: 'va-tsm', name: 'Diluted shares by the treasury-stock method',
      tex: String.raw`N_{dil} = N + \sum_{K_i < p} \left( n_i - \frac{n_i K_i}{p} \right)`,
      where: [[String.raw`N_{dil}`, 'Diluted number of shares', 'shares'], [String.raw`N`, 'Basic shares outstanding', 'shares'], [String.raw`n_i`, 'Number of options in tranche i', 'options'], [String.raw`K_i`, 'Exercise price of tranche i', '$'], [String.raw`p`, 'Value (or price) per share at which dilution is measured', '$']],
      assumptions: 'Options in the money are exercised and the exercise money buys back shares at p; options out of the money are ignored.' },
    { id: 'va-pershare', name: 'Value per share with options (closed form)',
      tex: String.raw`p = \frac{E + \sum_{K_i < p} n_i K_i}{N + \sum_{K_i < p} n_i}`,
      where: [[String.raw`p`, 'Value per share', '$'], [String.raw`E`, 'Equity value from the bridge', '$'], [String.raw`n_i`, 'Options in tranche i', 'options'], [String.raw`K_i`, 'Exercise price of tranche i', '$'], [String.raw`N`, 'Basic shares outstanding', 'shares']],
      assumptions: 'The set of options in the money must be the same at the p the formula gives; p × N_dil at that p returns E.' },
  ],
  examples: [
    { level: 'simple', title: 'A hotel group’s bridge', fictional: true,
      setup: `Larkspur Hotels reports under IFRS 16, and an analyst has valued its operations at $${f(H.ev, 0)} million from free cash flows before lease payments. On the valuation date it has $${H.debt} million of debt (trading near par), $${H.cash} million of cash, $${H.leases} million of lease liabilities, a $${H.minorities} million minority interest in a resort it controls, a 30% stake in a hotel-booking company worth $${H.associates} million, a $${H.pension} million pension deficit (contributions deductible at ${pc(H.tax, 0)}%) and $${H.preferred} million of preferred shares. It has ${H.shares} million shares and no options. What is the equity worth per share?`,
      steps: [
        'Decide each line with the one question: are its cash flows already in the free cash flow? The lease payments are not (the cash flows are before them), so the lease liabilities are subtracted as debt.',
        `Debt and cash: $${f(H.ev, 0)} − $${H.debt} + $${H.cash} = $${f(H.ev - H.debt + H.cash, 0)} million. Leases: − $${H.leases} = $${f(H.ev - H.debt + H.cash - H.leases, 0)} million.`,
        `The resort is consolidated at 100%, so subtract the $${H.minorities} million that belongs to its other owners; the booking company’s income is not in the cash flows, so add its $${H.associates} million.`,
        `Pension after tax: $${H.pension} × (1 − ${pc(H.tax, 0)}%) = $${f(H.pension * (1 - H.tax), 0)} million. Preferred: − $${H.preferred} million.`,
        `Equity: $${f(H.ev, 0)} − ${H.debt} + ${H.cash} − ${H.leases} − ${H.minorities} − ${f(H.pension * (1 - H.tax), 0)} + ${H.associates} − ${H.preferred} = $${f(hEq, 0)} million; per share $${f(hEq, 0)} ÷ ${H.shares} = $${hPer.toFixed(2)}.`,
      ],
      answer: `Equity $${f(hEq, 0)} million, or $${hPer.toFixed(2)} a share.`,
      interpretation: `Fewer than half of the $${f(H.ev, 0)} million of enterprise value reaches the common shareholders. A hotel group with heavy leases and a pension promise has many claims ahead of them, and each mistake in the bridge moves the value per share by far more than it moves the enterprise value.` },
    { level: 'challenging', title: 'Morrow & Pike’s value per share with options', fictional: true,
      setup: `The bridge gives Morrow &amp; Pike an equity value of $${f(eq)} million on 30 June 2029. It has ${MORROW.shares} million shares and three tranches of employee options: ${O.map((o) => `${f(o.n)} million at $${o.strike.toFixed(2)}`).join(', ')}. What is the value per share?`,
      steps: [
        `Without the options: $${f(eq)} ÷ ${MORROW.shares} = $${basic.toFixed(2)}. At that value the options at $${O[0].strike.toFixed(2)} and $${O[1].strike.toFixed(2)} are in the money; those at $${O[2].strike.toFixed(2)} are not.`,
        `If the ${f(nItm)} million in-the-money options are exercised, the company receives ${f(O[0].n)} × $${O[0].strike.toFixed(2)} + ${f(O[1].n)} × $${O[1].strike.toFixed(2)} = $${f(cashItm)} million. The shareholders then own $${f(eq)} + $${f(cashItm)} = $${f(eq + cashItm)} million shared among ${MORROW.shares} + ${f(nItm)} = ${f(MORROW.shares + nItm)} million shares: $${per.toFixed(2)} each.`,
        `Check the set: at $${per.toFixed(2)} the $${O[1].strike.toFixed(2)} options are still in the money and the $${O[2].strike.toFixed(2)} options still out, so the answer is consistent.`,
        `Check with the treasury-stock method at $${per.toFixed(2)}: the $${f(cashItm)} million buys back ${f(bought, 3)} million shares, so the options add ${f(nItm)} − ${f(bought, 3)} = ${f(netNew, 3)} million net shares; diluted shares ${f(dil, 3)} million; ${f(dil, 3)} × $${per.toFixed(2)} = $${f(dil * per)} million, the equity value.`,
      ],
      answer: `$${per.toFixed(2)} a share on ${f(dil, 3)} million diluted shares.`,
      interpretation: `The options take $${(basic - per).toFixed(2)} a share from the basic value. Ignoring them would overstate the value by ${pc(basic / per - 1, 1)}%, more than the whole gap between the DCF and the undisturbed price.` },
    { level: 'applied', title: 'Reading five numbers for one company', fictional: true,
      setup: `Morrow &amp; Pike’s independent committee sees five numbers on 30 June 2029: the standalone DCF value of $${per.toFixed(2)}, the undisturbed price of $${und.toFixed(2)}, ${LBO.sponsor}’s $${LBO.proposal.toFixed(2)}, ${DEAL.acquirer}’s $${DEAL.offer.toFixed(2)}, and today’s price of $${MORROW.june30.price.toFixed(2)}. What standard of value does each represent, and what should the committee conclude?`,
      table: { head: ['Number', 'Per share', 'vs undisturbed', 'Standard of value'],
        rows: [
          ['Undisturbed price, 14 May', `$${und.toFixed(2)}`, '—', 'Market: a minority stake, before the bids'],
          ['DCF value, 30 June', `$${per.toFixed(2)}`, `+${pc(perVsUnd)}%`, 'Intrinsic, standalone'],
          [`${LBO.sponsor}’s proposal`, `$${LBO.proposal.toFixed(2)}`, `+${pc(ibPrem)}%`, 'Control, financial buyer'],
          [`${DEAL.acquirer}’s offer`, `$${DEAL.offer.toFixed(2)}`, `+${pc(hsPrem)}%`, 'Control, strategic buyer'],
          ['Price on 30 June', `$${MORROW.june30.price.toFixed(2)}`, `+${pc(MORROW.june30.price / und - 1)}%`, 'Market, reflecting the offer'],
        ], align: ['l', 'r', 'r', 'l'] },
      steps: [
        `The DCF and the undisturbed price agree within ${pc(perVsUnd)}%: on these forecasts the market was pricing Morrow &amp; Pike’s standalone business about right. The DCF’s enterprise value is ${evEbitdaDcf.toFixed(1)} times FY2028 EBITDA, against ${U.evEbitda.toFixed(1)} times at the undisturbed price. The agreement rests on a generous terminal value: 2033 reinvests only ${pc(rr33, 1)}% of NOPAT, which at ${pc(gTv, 0)}% growth for ever means earning about ${pc(ronicBase, 0)}% on new capital, against a current return on capital of ${pc(M.roic, 2)}%. If new investment earns only that, the value is $${perDriver.toFixed(2)}, below the undisturbed price: the market price then needs faster growth and high returns on new capital (or a lower WACC). The terminal-value lesson tests this.`,
        `Both offers are for control and exceed the standalone value: Ironbridge by $${(LBO.proposal - per).toFixed(2)} a share, Harbour Street by $${(DEAL.offer - per).toFixed(2)}. Each buyer must believe it can earn more from the business than its current owners do: Ironbridge through leverage and its own plan, Harbour Street through synergies.`,
        `The 30 June price is ${pc(1 - MORROW.june30.price / DEAL.offer)}% below Harbour Street’s offer: investors expect the deal to go through, discounted a little for time and the risk that it fails. That price is no longer a standalone value.`,
        'The committee should compare each offer with the standalone value (what shareholders keep if they refuse) and ask which bidder could pay more: the deals module values Harbour Street’s synergies and Ironbridge’s maximum price.',
      ],
      answer: `Standalone, on the base case, Morrow &amp; Pike is worth about $${per.toFixed(2)} a share, a value that holds only if it keeps earning high returns on new investment ($${perDriver.toFixed(2)} if new capital earns its current ${pc(M.roic, 1)}%); both offers are above it, Harbour Street’s by ${pc(DEAL.offer / per - 1)}%.`,
      interpretation: 'No number is wrong; each answers a different question. The DCF tells shareholders what they give up by selling; the offers tell them what control is worth to two particular buyers.' },
  ],
  demo: [
    { widget: 'va-bridge', intro: `Start from Morrow &amp; Pike’s DCF enterprise value. Move the enterprise value and watch the value per share move faster in percentage terms, because the claims stay fixed. Then switch the leases in and the options off to see what each mistake costs.` },
  ],
  mistakes: [
    { title: 'Deducting leases that are already in the cash flows', html: `Under US GAAP an operating lease’s rent is an operating cost, so FCFF is already after it. Subtracting the lease liabilities as well charges the rent twice: for Morrow &amp; Pike it lowers the value from $${per.toFixed(2)} to $${perIfLeases.toFixed(2)} a share. Subtract leases only from a value built on cash flows before rent, as for an IFRS 16 reporter.` },
    { title: 'Forgetting what consolidation put in or left out', html: 'A subsidiary that is 80% owned is in the consolidated cash flows at 100%, so its minority owners’ 20% must come out. An associate is not in them at all, so its value must go in. Both mistakes are invisible in the DCF and only show in the bridge.' },
    { title: 'Ignoring options, or counting them at the market price', html: `Dividing equity by basic shares overstates the value per share ($${basic.toFixed(2)} against $${per.toFixed(2)} for Morrow &amp; Pike). Diluting at the market price instead of the value counts the wrong options as in the money. Solve for the value per share with the options it makes valuable.` },
    { title: 'Comparing numbers on different standards', html: 'A DCF standalone value, a market price for one share and an offer for control are different quantities. Calling an offer “overvalued” because it exceeds the DCF ignores the synergies or leverage the buyer is paying for; calling the market “wrong” because a bidder pays more ignores the value of control.' },
    { title: 'Mixing the valuation date and the balance-sheet date without saying so', html: 'Claims from 31 December fit a 30 June value only if the forecast still includes the whole year’s cash flow, as Morrow &amp; Pike’s does. Switch to 30 June claims without dropping the first half’s cash flow and you count it twice; keep December claims and forget a dividend paid since, and you count cash the shareholders already have. State the date of each figure.' },
  ],
  application: [
    { p: '<b>An adviser to a board’s independent committee.</b> When a company receives an offer, its board’s financial adviser typically presents a range of standalone values from a DCF and from trading and transaction multiples, and sets the offer against them. The bridge and the share count are where these presentations most often go wrong, and where the other side’s advisers look first.' },
    { p: '<b>A tax valuer.</b> When shares in a private company pass on a death or as a gift, US tax rules value them at fair market value: a hypothetical willing buyer and seller, not the family’s own plans. The valuer often takes a DCF and multiples of listed peers and then asks whether a minority stake that cannot easily be sold is worth less than its share of the whole.' },
    { p: '<b>An accountant measuring fair value.</b> Where accounting standards require an asset or a business to be measured at fair value, the measure is IFRS 13’s exit price to market participants, on the assumptions market participants in general would use: value that only one particular buyer could create, such as its own synergies, is left out, unlike in investment value.' },
    { p: `<b>A private-equity fund.</b> Ironbridge does not ask what Morrow &amp; Pike is worth in general. It asks what it can pay and still earn its ${pc(LBO.targetIrr, 0)}% target return with the debt lenders will provide: its investment value. The leveraged-buyout lesson works that out.` },
    { case: `Morrow &amp; Pike’s committee records its working view: on F06’s forecasts moved on a year and June 2029 rates, the company is worth $${per.toFixed(2)} a share standalone (equity $${f(eq)} million on ${f(dil, 3)} million diluted shares), close to the undisturbed $${und.toFixed(2)}. Both offers are above it. It notes that the base case’s terminal value is generous: $${per.toFixed(2)} holds only if Morrow &amp; Pike earns about ${pc(ronicBase, 0)}% on new investment for ever, and at its current ${pc(M.roic, 2)}% return the value is nearer $${perDriver.toFixed(2)}. Before it negotiates, it wants that DCF tested: by valuing the equity directly, by stress-testing the terminal value that carries ${pc(M.tvShare, 0)}% of the enterprise value, and against the peers. The next two lessons do the first two.` },
  ],
  summary: [
    'A value needs a standard: intrinsic (standalone), market (a minority share), fair market value (a hypothetical willing buyer and seller), fair value (IFRS 13’s exit price to market participants) or investment value (one buyer, with its plans).',
    'Control and the buyer’s plans raise what a business is worth to a buyer; that is why offers exceed market prices.',
    'Four approaches: discounted cash flow, relative, asset-based and contingent-claim. Use more than one and know which fits the business.',
    `The bridge subtracts every claim whose cash flows are outside FCFF and adds every asset whose income is outside it: for Morrow &amp; Pike, $${f(ev)} million of enterprise value becomes $${f(eq)} million of equity.`,
    'Leases follow the rent: deduct lease liabilities only from a value built on cash flows before rent.',
    `Options dilute the value per share; solve p = (equity + Σ nK) ÷ (shares + Σ n) over the options in the money at p: $${per.toFixed(2)} for Morrow &amp; Pike against $${basic.toFixed(2)} basic.`,
  ],
  glossary: [
    { term: 'Standard of value', def: 'The definition of value a valuation measures, such as intrinsic value, market value, fair market value, fair value or investment value; it fixes whose viewpoint, which rights and which plans count.' },
    { term: 'Undisturbed price', def: 'A target’s share price before rumours or news of a bid moved it; the base from which a takeover premium is measured.' },
    { term: 'Fair market value', def: 'A legal standard of value, used especially in US tax: the price at which property would change hands between a hypothetical willing buyer and willing seller, neither compelled to deal and both reasonably informed.' },
    { term: 'Fair value', def: 'In accounting (IFRS 13), the price that would be received to sell an asset or paid to transfer a liability in an orderly transaction between market participants at the measurement date: an exit price based on market participants’ assumptions.' },
    { term: 'Investment value', def: 'The value of a business to one particular buyer, including what only that buyer can do with it, such as synergies with its own operations or the debt it can raise.' },
    { term: 'Enterprise-to-equity bridge', def: 'The steps from enterprise value to equity value: subtract claims whose cash flows are outside the free cash flow valued (debt, leases if the cash flows are before rent, minority interests, pension deficits, preferred shares) and add assets whose income is outside it (cash, associates).' },
    { term: 'Non-controlling interest', def: 'The share of a consolidated subsidiary owned by others than the parent; the parent’s accounts include all of the subsidiary, so its value is subtracted when valuing the parent’s equity. Also called a minority interest.' },
    { term: 'Associate', def: 'A company in which an investor holds significant influence but not control, usually a 20–50% stake, accounted for with the equity method as one line of income; its value is added in the bridge because its cash flows are not in the investor’s free cash flow.' },
    { term: 'Pension deficit', def: 'The amount by which a defined-benefit pension plan’s promised benefits, measured at present value, exceed the plan’s assets; a debt-like claim on the sponsor’s future cash.' },
    { term: 'Treasury-stock method', def: 'A way of counting dilution from options: assume every in-the-money option is exercised and the exercise money buys back shares at the share’s price or value, so only the net new shares are added.' },
  ],
  references: [
    { text: 'Damodaran, A. (2006). <i>Valuation Approaches and Metrics: A Survey of the Theory and Evidence</i>. Stern School of Business, New York University (the four approaches: discounted cash flow, liquidation and accounting, relative and contingent-claim valuation).', url: 'https://pages.stern.nyu.edu/~adamodar/pdfiles/papers/valuesurvey.pdf', checked: '2026-12-18' },
    { text: '26 CFR § 20.2031-1, “Definition of gross estate; valuation of property”, paragraph (b) (definition of fair market value). Legal Information Institute, Cornell Law School.', url: 'https://www.law.cornell.edu/cfr/text/26/20.2031-1', checked: '2026-12-18' },
    { text: 'IFRS Foundation. <i>IFRS 13 Fair Value Measurement</i> (standard summary page).', url: 'https://www.ifrs.org/issued-standards/list-of-standards/ifrs-13-fair-value-measurement/', checked: '2026-12-18' },
    { text: 'Singer, R., Bosnick, J., Hays, B. &amp; Loughlin, J. (2023). “Initial direct cost and deferred rent under FASB ASC 842”. <i>Journal of Accountancy</i>, 1 January 2023 (a single, straight-line lease cost for operating leases).', url: 'https://www.journalofaccountancy.com/issues/2023/jan/initial-direct-cost-and-deferred-rent-under-fasb-asc-842.html', checked: '2026-12-18' },
    { text: 'FTI Consulting (2025). “Valuation Implications of IFRS 16”, 19 September 2025 (lease liabilities in net debt; cash flows and discount rate on a like-for-like basis).', url: 'https://www.fticonsulting.com/en/japan/insights/articles/valuation-implications-ifrs-16', checked: '2026-12-18' },
  ],
  checks: [
    { what: 'DCF enterprise value on 30 June 2029, $m', value: ev, shown: 1322.9, tol: 0.05 },
    { what: 'bridge: claims net of cash and associate, $m', value: claims, shown: 129, tol: 0.5 },
    { what: 'bridge: EV − debt + cash − minorities − pension after tax + associate = equity', value: ev - B.debt + B.cash - B.minorities - pensionAT + B.associates, shown: 1193.9, tol: 0.05 },
    { what: 'pension deficit after tax = deficit × (1 − 25%)', value: pensionPre * (1 - 0.25), shown: 9, tol: 1e-9 },
    { what: 'value per share (closed form)', value: (eq + cashItm) / (MORROW.shares + nItm), shown: 29.43, tol: 0.005 },
    { what: 'value per share from the engine', value: per, shown: 29.43, tol: 0.005 },
    { what: 'basic value per share', value: eq / MORROW.shares, shown: 29.85, tol: 0.005 },
    { what: 'diluted shares at the value, m', value: dil, shown: 40.571, tol: 0.0005 },
    { what: 'in-the-money options, m', value: nItm, shown: 2.1, tol: 1e-9 },
    { what: 'exercise money, $m', value: O[0].n * O[0].strike + O[1].n * O[1].strike, shown: 45, tol: 1e-9 },
    { what: 'shares bought back at the value, m', value: bought, shown: 1.529, tol: 0.0005 },
    { what: 'net new shares, m', value: netNew, shown: 0.571, tol: 0.0005 },
    { what: 'diluted shares × value per share = equity', value: dil * per, shown: 1193.9, tol: 0.05 },
    { what: 'value per share if leases were also deducted', value: perIfLeases, shown: 28.36, tol: 0.005 },
    { what: 'DCF vs undisturbed price', value: perVsUnd * 100, shown: 1.5, tol: 0.05 },
    { what: 'Ironbridge premium to undisturbed, %', value: ibPrem * 100, shown: 10.3, tol: 0.05 },
    { what: 'Harbour Street premium to undisturbed, %', value: hsPrem * 100, shown: 31.0, tol: 0.05 },
    { what: '30 June price vs undisturbed, %', value: (MORROW.june30.price / und - 1) * 100, shown: 27.2, tol: 0.05 },
    { what: '30 June price below the offer, %', value: (1 - MORROW.june30.price / DEAL.offer) * 100, shown: 2.9, tol: 0.05 },
    { what: 'Harbour Street’s offer above the DCF value, %', value: (DEAL.offer / per - 1) * 100, shown: 29.1, tol: 0.05 },
    { what: 'Ironbridge minus DCF, $', value: LBO.proposal - per, shown: 2.57, tol: 0.005 },
    { what: 'Harbour Street minus DCF, $', value: DEAL.offer - per, shown: 8.57, tol: 0.005 },
    { what: 'DCF EV / FY2028 EBITDA', value: M.dcf.value / MORROW.fy2028.ebitda, shown: 10.4, tol: 0.05 },
    { what: 'undisturbed EV / EBITDA', value: (und * U.diluted + B.debt - B.cash + B.minorities + pensionAT - B.associates) / MORROW.fy2028.ebitda, shown: 10.3, tol: 0.05 },
    { what: 'market equity at the undisturbed price, $m', value: und * U.diluted, shown: 1175.9, tol: 0.05 },
    { what: 'options overstate by, %', value: (basic / per - 1) * 100, shown: 1.4, tol: 0.05 },
    { what: 'options take from the basic value, $', value: basic - per, shown: 0.42, tol: 0.005 },
    { what: 'terminal value share of EV, %', value: M.tvShare * 100, shown: 76, tol: 0.5 },
    { what: '2033 reinvestment rate, % of NOPAT', value: (M.forecast[4].capex - M.forecast[4].da + M.forecast[4].dNwc) / M.forecast[4].nopat * 100, shown: 11.4, tol: 0.05 },
    { what: 'RONIC implied by the Gordon terminal value, %', value: 0.03 / (1 - M.forecast[4].fcff / M.forecast[4].nopat) * 100, shown: 26, tol: 0.5 },
    { what: 'current ROIC, %', value: M.roic * 100, shown: 10.92, tol: 0.005 },
    { what: 'value per share with the value-driver TV at ROIC (only the $18 options in the money)', value: (M.dcf.sumPv + M.forecast[4].nopat * 1.03 * (1 - 0.03 / M.roic) / (M.costOfCapital.wacc - 0.03) / (1 + M.costOfCapital.wacc) ** 4.5 - claims + O[0].n * O[0].strike) / (MORROW.shares + O[0].n), shown: 25.07, tol: 0.005 },
    { what: 'value-driver value below the undisturbed price', value: perDriver < und ? 1 : 0, shown: 1, tol: 0 },
    { what: 'Larkspur equity, $m', value: H.ev - H.debt + H.cash - H.leases - H.minorities - H.pension * (1 - H.tax) + H.associates - H.preferred, shown: 1175, tol: 1e-9 },
    { what: 'Larkspur equity from the engine, $m', value: hEq, shown: 1175, tol: 1e-9 },
    { what: 'Larkspur per share', value: hPer, shown: 7.83, tol: 0.005 },
    { what: 'Larkspur after debt and cash, $m', value: H.ev - H.debt + H.cash, shown: 1620, tol: 1e-9 },
    { what: 'Larkspur after leases, $m', value: H.ev - H.debt + H.cash - H.leases, shown: 1320, tol: 1e-9 },
  ],
};
