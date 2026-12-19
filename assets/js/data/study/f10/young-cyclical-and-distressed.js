// young-cyclical-and-distressed.js — F10 · Young, cyclical and distressed companies. Content only; exercises are in
// young-cyclical-and-distressed.ex.js. Figures from case.js: LANTERN (F07's DCF, in dollars, and a café group's
// indication), BREWBOX, CARRICK, KESTREL, KESTREL_MERTON, KESTREL_VALUES and the DERIVED figures for each. Every number is
// computed here and restated in `checks`.
import { LANTERN, BREWBOX, CARRICK, KESTREL, KESTREL_MERTON, KESTREL_VALUES, KESTREL_CLAIMS, KESTREL_PLAN, TAX, DERIVED as D } from './case.js?v=48';
import * as DL from '../../../core/deals.js?v=48';

const f = (x, d = 1) => x.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const pc = (x, d = 1) => (x * 100).toFixed(d);
const sg = (s) => String(s).replace('-', '−');
const usd0 = (x) => `$${Math.round(x).toLocaleString('en-US')}`;

// Lantern (dollars)
const L = LANTERN, buyerEv = D.lantern.buyerEv, buyerShare = buyerEv / L.dcf.ev;
// Brewbox
const BB = BREWBOX, bbValue = D.brewbox.value, runway = D.brewbox.runway;
// Carrick
const C = CARRICK, CN = D.carrick, n = C.years.length, rev28 = C.revenue[n - 1], m28 = C.ebitMargin[n - 1];
const avgRev = C.revenue.reduce((a, b) => a + b, 0) / n;
const epsBoth = ((CN.normalised.margin * avgRev) - C.interest) * (1 - TAX) / C.shares, peBoth = C.price / epsBoth;
const minM = Math.min(...C.ebitMargin), maxM = Math.max(...C.ebitMargin);
// Kestrel
const KM = KESTREL_MERTON, KV = KESTREL_VALUES, K = D.kestrel, MT = K.merton, mcap = KESTREL.mve[KESTREL.mve.length - 1];
const pw = K.probabilityWeighted, rCont = MT.r;
const pvFace = KM.D * Math.exp(-rCont * KM.T);
const lowVol = DL.equityAsCall({ V: KM.V, D: KM.D, T: KM.T, r: rCont, sigma: 0.20 }).equity;

export default {
  slug: 'young-cyclical-and-distressed',
  title: 'Young, cyclical and distressed companies',
  blurb: 'A standard DCF assumes a business with a history, normal earnings and a future as a going concern. Adapt it for a start-up that may not survive, a steelmaker at the top of its cycle, and a retailer whose debts exceed the value of its assets, whose shares are worth something only as an option.',
  status: 'reviewed',
  objectives: [
    'Calculate a probability-weighted value for a young company from its going-concern value, its value if it fails and its chance of survival.',
    'Calculate normalised earnings for a cyclical company from its average margin across a cycle, and compare trailing and normalised P/E ratios.',
    'Explain why a going-concern DCF overstates the value of a distressed firm, and adjust it for the probability of distress.',
    'Calculate the value of a highly indebted firm’s equity as a call option on its assets, and interpret the result.',
    'Choose the adaptation a valuation needs from the features of the business.',
  ],
  prerequisites: [
    { lesson: 'f10/terminal-value', why: 'Terminal values and normal final years, which young and cyclical firms make hard.' },
    { lesson: 'f08/black-scholes-and-greeks', why: 'The Black–Scholes–Merton formula used to value equity as a call option.' },
    { lesson: 'f09/credit-risk', why: 'Default probabilities and Kestrel Retail’s bonds.' },
  ],
  case: 'lantern',
  concept: [
    { case: `Three businesses sit on the committee’s desk alongside Morrow &amp; Pike, each as a comparison its adviser wants to understand. <b>Brewbox</b>, a coffee-subscription app founded in ${BB.founded}, loses money and may not survive. <b>Carrick Steel</b>, a steelmaker, earns its best margins in years and trades at ${f(CN.peTrailing)} times earnings. <b>Kestrel Retail</b>, the discount chain whose bonds F09 priced, filed for Chapter 11 on ${KESTREL.filedText}. And Lantern, the café business modelled in F07, has had an offer far below its DCF. (All four are fictional.)` },
    { p: 'A standard DCF rests on three assumptions: the past is a guide to the future, the last forecast year is a normal year, and the business will carry on for ever. Young firms break the first: they have little history and often negative earnings. Cyclical firms break the second: any one year’s earnings may be near a peak or a trough. Distressed firms break the third: they may not survive to collect the cash flows the DCF counts. Each needs its own adaptation, but the remedy is always to make the missing assumption explicit rather than hide it in the discount rate.' },
  ],
  theory: [
    { h: 'Young companies: value the success, then weight it by survival' },
    { p: `Most young companies fail. Damodaran’s 2009 paper on young firms reports US government data (Knaup and Piazza’s analysis of Bureau of Labor Statistics records) showing that only 44% of businesses founded in 1998 survived four years and 31% seven. A DCF of a start-up’s business plan values the version that succeeds. Damodaran’s approach is to do that DCF honestly, as a going concern, and then weight it explicitly: expected value = going-concern value × (1 − probability of failure) + distress-sale value × probability of failure.` },
    { p: `Brewbox had revenue of $${f(BB.revenue2028)} million in 2028 and an EBITDA loss of $${f(-BB.ebitda2028)} million. It has $${f(BB.cash)} million of cash and burns about $${f(BB.burn)} million a year: a <g>cash runway</g> of ${f(BB.cash)} ÷ ${f(BB.burn)} = ${f(runway)} years before it must raise more money or cut back. A P/E or EV/EBITDA multiple means nothing for a company with losses. If it reaches scale, a going-concern DCF of its plan, at an ordinary cost of capital, values its equity at $${f(BB.ifSurvives)} million; if it fails, its customer list and code fetch $${f(BB.ifFails)} million. Its founders and investors put its chance of survival at ${pc(BB.survival, 0)}%. Value: ${pc(BB.survival, 0)}% × $${f(BB.ifSurvives)} + ${pc(1 - BB.survival, 0)}% × $${f(BB.ifFails)} = $${f(bbValue, 2)} million.` },
    { p: 'Venture capitalists usually do something different: they discount a success-case value at a very high target rate of return, which Damodaran’s paper puts at 50–70% for start-ups, falling at each later stage as the chance of failure falls. He argues that this builds the chance of failure into the discount rate, where it stays fixed although the chance of failure falls as the firm moves through its life cycle. Separating the two shows what each assumption is worth, and lets the value rise as the firm survives each year.' },
    { p: 'Where does a survival probability come from? Damodaran suggests three sources: survival rates for young firms in the same sector, from data such as the government statistics above; a statistical model that relates failure to a firm’s characteristics (its cash, its founders’ age and record, its business and its debt); or a simulation of the business that sets out the conditions under which it fails, such as costs far above revenue with debt payments due. The going-concern DCF itself is built like any other, from revenue growth, a target margin the firm can plausibly reach and the investment needed to get there, but most of its value sits in a terminal value many years away, so the survival weighting moves the answer more than any one forecast line.' },
    { callout: 'note', title: 'Lantern: a young business and a cautious buyer', html: `F07 valued Lantern’s cafés at an enterprise value of ${usd0(L.dcf.ev)} on ${L.dcf.date}, with ${pc(L.dcf.tvShare, 0)}% of it in the terminal value; EBITDA was forecast to rise from ${usd0(L.ebitda[2028])} in 2028 to ${usd0(L.ebitda[2029])} in 2029. ${L.buyer.name[0].toUpperCase() + L.buyer.name.slice(1)} has indicated ${f(L.buyer.multiple)} times ${L.buyer.basis}: ${usd0(buyerEv)}, ${pc(buyerShare, 0)}% of the DCF. Read as a probability, the buyer is paying as if there were about a ${pc(buyerShare, 0)}% chance that the forecast comes true and nothing otherwise. If the cafés would still fetch something in failure, the chance it implies is lower still. That is not unreasonable for a business whose value lies mostly in a future that has not happened.` },
    { h: 'Cyclical companies: normalise across the cycle' },
    { p: `A steelmaker’s profits rise and fall with demand for cars, buildings and machinery. Carrick Steel’s EBIT margin has ranged from ${pc(minM, 0)}% to ${pc(maxM, 0)}% over ${C.years[0]}–${C.years[n - 1]}; in ${C.years[n - 1]} it was ${pc(m28, 0)}%, near the top. Multiply that year’s earnings by any multiple, or project them in a DCF, and you value the peak as if it lasted for ever.` },
    { p: `Damodaran’s guidance on <g>normalised earnings</g> is to average margins, not dollar profits, over a full cycle (often five to ten years) and apply the average to current revenue, since averaging dollar profits misleads when the firm has grown or shrunk. Carrick’s average margin over the ten years is ${pc(CN.normalised.margin, 1)}%; on ${C.years[n - 1]} revenue of $${f(rev28, 0)} million that is normalised EBIT of $${f(CN.normalised.earnings)} million, against $${f(CN.ebit2028, 0)} million reported. After $${C.interest} million of interest and ${pc(TAX, 0)}% tax, earnings per share fall from $${CN.eps2028.toFixed(2)} to $${CN.epsNormalised.toFixed(4)}.` },
    { table: {
      caption: 'Carrick Steel at $' + C.price.toFixed(2) + ' a share (fictional)',
      head: ['Basis', 'EBIT margin', 'EBIT ($m)', 'EPS', 'P/E'],
      rows: [
        [`Reported ${C.years[n - 1]}`, `${pc(m28, 1)}%`, f(CN.ebit2028), `$${CN.eps2028.toFixed(2)}`, f(CN.peTrailing)],
        ['Normalised margin × current revenue', `${pc(CN.normalised.margin, 1)}%`, f(CN.normalised.earnings), `$${CN.epsNormalised.toFixed(2)}`, f(CN.peNormalised)],
        ['Normalised margin × average revenue', `${pc(CN.normalised.margin, 1)}%`, f(CN.normalised.margin * avgRev), `$${epsBoth.toFixed(2)}`, f(peBoth)],
      ],
      align: ['l', 'r', 'r', 'r', 'r'],
    } },
    { p: `At ${f(CN.peTrailing)} times trailing earnings Carrick looks cheap; at ${f(CN.peNormalised)} times normalised earnings it is priced like an ordinary industrial company. Two cautions. Revenue is cyclical too: ${C.years[n - 1]} revenue was the highest of the decade, and normalising it as well raises the P/E to ${f(peBoth)}. And replacing current earnings with normalised earnings assumes the cycle turns at once; if a good year or two remains, the normalised value is slightly too low, and if the downturn is already under way, the opposite.` },
    { callout: 'key', title: 'Low P/E at the peak, high P/E at the trough', html: 'For cyclical companies the market usually prices through the cycle. At the top of the cycle earnings are high and the P/E looks low; at the bottom earnings collapse and the P/E looks high or meaningless. A low trailing P/E on a cyclical company is often a warning, not a bargain.' },
    { h: 'Distressed companies: going concern or not' },
    { p: `Most DCFs are going-concern valuations: they assume the firm survives to collect its cash flows. For a firm with a high chance of default, Damodaran’s 2009 paper on distressed firms recommends weighting the going-concern value against what the assets would fetch in a forced sale: firm value = going-concern value × (1 − probability of distress) + distress-sale value × probability of distress. At the end of 2028 a turnaround plan values Kestrel’s business at $${f(KV.goingConcern, 0)} million as a going concern; a forced sale would raise $${f(KV.distressSale, 0)} million. With the ${pc(KV.pDistress, 2)}% three-year default rate for CCC issuers from F09’s table, the expected value is $${f(pw)} million. Kestrel owes $${f(KM.D, 0)} million.` },
    { p: `Subtract the debt and the equity looks worthless: $${f(pw)} − $${f(KM.D, 0)} is negative. Yet at the end of 2028 Kestrel’s ${KESTREL.shares} million shares traded at $${KESTREL.sharePrice[KESTREL.sharePrice.length - 1].toFixed(2)}, a market value of $${f(mcap)} million. The explanation is limited liability.` },
    { p: 'The probability of distress can be estimated in the same three ways the credit lessons used: from the default rates of issuers with the same bond rating (as here), from the yields on the firm’s own bonds, or from a statistical model of accounting ratios such as Altman’s Z-score. Each has weaknesses, and a careful valuer compares them. The distress-sale value deserves as much care: it is what a hurried buyer would pay, not the book value of the assets.' },
    { h: 'Equity as a call option' },
    { p: `Shareholders cannot lose more than they put in, and they keep whatever is left once the debt is paid. If the firm’s assets are worth V when its debt of face value D falls due, the shareholders get V − D if that is positive and nothing otherwise: the payoff of a <g>call option</g> on the assets with an exercise price of D. Robert Merton’s 1974 paper on corporate debt prices it with the <g>Black–Scholes–Merton model</g>. The model needs the value of the assets, their volatility, the face value of the debt treated as one zero-coupon claim, its maturity and the risk-free rate.` },
    { p: `The case values Kestrel’s assets at $${f(KM.V, 0)} million, close to what the reorganisation in module 3 values the business at and below the $${f(pw)} million probability-weighted value above: Damodaran notes that the asset value in this model should be what the existing assets are worth, not a value that includes future investment, and estimates for a distressed firm differ widely. It gives the assets a volatility of ${pc(KM.sigma, 0)}% a year and treats its $${f(KM.D, 0)} million of borrowings (the bank loans and both issues of notes, at face value) as one claim due in ${KM.T} years, and F09’s five-year spot rate of ${pc(KM.rAnnual, 2)}% (${pc(rCont, 2)}% continuously compounded). The call is worth $${f(MT.equity)} million, within ${pc(Math.abs(MT.equity / mcap - 1), 0)}% of the $${f(mcap)} million market value. The debt is worth the rest of the assets, $${f(KM.V, 0)} − $${f(MT.equity)} = $${f(MT.debt)} million, for a promised $${f(KM.D, 0)} million: a yield of ${pc(MT.yield, 2)}%, ${pc(MT.spread, 2)} points over the risk-free rate. The model’s risk-neutral probability that the assets end below the debt is ${pc(MT.pDefault, 0)}%.` },
    { p: 'The model simplifies a great deal. Real debt pays coupons, has several maturities and carries covenants that let lenders force a default long before the final maturity, as Kestrel’s lenders could when it breached its covenant. Damodaran suggests turning several issues into one equivalent zero-coupon bond, with a maturity equal to the face-value-weighted duration of the debt, and either adding the interest due to the face value or treating the interest like a dividend yield; counting the principal alone, as here, understates what Kestrel must pay and so flatters the equity. The value and volatility of the assets cannot be observed directly and must be inferred, often from the volatility of other firms in the sector. Damodaran notes that the approach is most useful where the debt does not trade, or where its price may be wrong; it is a way of thinking about what distressed equity is, more than a precise pricing tool.' },
    { p: `Two lessons follow. First, the equity of a firm in distress is worth something even when the debt exceeds the assets, because there is time for the assets to recover; that value is all time value, since the assets ($${f(KM.V, 0)} million) are worth far less than the present value of the debt ($${f(pvFace)} million). Second, the option is worth more when the assets are more volatile: at ${pc(0.20, 0)}% volatility Kestrel’s equity would be worth only $${f(lowVol)} million. Shareholders of a distressed firm therefore gain from risky bets that lenders would never approve, which is why lenders write covenants. The full Chapter 11 process, and who gets what, is the subject of the distress-and-restructuring lesson in module 3.` },
  ],
  formulas: [
    { id: 'yc-weighted', name: 'Probability-weighted value',
      tex: String.raw`V = V_{GC}\,(1 - p) + V_{DS}\,p`,
      where: [[String.raw`V_{GC}`, 'Going-concern value: a DCF assuming the business survives', '$'], [String.raw`V_{DS}`, 'Distress-sale value: what the assets fetch if it fails', '$'], [String.raw`p`, 'Probability of failure or distress over the horizon', '']],
      assumptions: 'The going-concern value is estimated without a premium for failure in its discount rate, so the risk is not counted twice.' },
    { id: 'yc-normal', name: 'Normalised earnings from an average margin',
      tex: String.raw`\text{EBIT}_{norm} = \bar{m} \times \text{Revenue}_{now}, \quad \bar{m} = \frac{1}{n}\sum_{t=1}^{n} m_t`,
      where: [[String.raw`\bar{m}`, 'Average EBIT margin over a full cycle', '%'], [String.raw`m_t`, 'EBIT margin in year t', '%'], [String.raw`n`, 'Years in the cycle (often 5–10)', 'years']],
      assumptions: 'The cycle will repeat around the same average; revenue now is representative (normalise it too if it is not).' },
    { id: 'yc-call', name: 'Equity as a call on the firm’s assets',
      tex: String.raw`E = V\,N(d_1) - D\,e^{-rT} N(d_2), \quad d_1 = \frac{\ln(V/D) + (r + \tfrac{1}{2}\sigma^2)T}{\sigma\sqrt{T}}, \quad d_2 = d_1 - \sigma\sqrt{T}`,
      where: [[String.raw`E`, 'Value of the equity', '$'], [String.raw`V`, 'Value of the firm’s assets', '$'], [String.raw`D`, 'Face value of the debt, treated as one zero-coupon claim', '$'], [String.raw`T`, 'Years until the debt falls due', 'years'], [String.raw`r`, 'Risk-free rate, continuously compounded', '%'], [String.raw`\sigma`, 'Volatility of the asset value', '%'], [String.raw`d_1`, 'Standardised distance of the assets above the debt, allowing for drift and volatility', ''], [String.raw`d_2`, 'd_1 − σ√T; N(d_2) is the risk-neutral probability that the assets exceed D at T', ''], [String.raw`N(\cdot)`, 'Cumulative standard normal distribution', '']],
      assumptions: 'One class of zero-coupon debt; asset value follows a lognormal process; default only at maturity. The debt is worth V − E.' },
  ],
  examples: [
    { level: 'simple', title: 'Brewbox: survival-weighted value', fictional: true,
      setup: `Brewbox’s equity would be worth $${f(BB.ifSurvives)} million if it reaches scale and $${f(BB.ifFails)} million if it fails. Its chance of survival is put at ${pc(BB.survival, 0)}%. It has $${f(BB.cash)} million of cash and burns $${f(BB.burn)} million a year. What is it worth, and how long can it last without new money?`,
      steps: [
        `Success-weighted: ${pc(BB.survival, 0)}% × $${f(BB.ifSurvives)} = $${f(BB.survival * BB.ifSurvives, 2)} million.`,
        `Failure-weighted: ${pc(1 - BB.survival, 0)}% × $${f(BB.ifFails)} = $${f((1 - BB.survival) * BB.ifFails, 2)} million.`,
        `Expected value: $${f(bbValue, 2)} million.`,
        `Runway: $${f(BB.cash)} ÷ $${f(BB.burn)} a year = ${f(runway)} years.`,
      ],
      answer: `About $${f(bbValue, 2)} million, with ${f(runway)} years of cash.`,
      interpretation: `Less than half of the $${f(BB.ifSurvives)} million plan value, because the plan is one outcome, not the expected one. The short runway matters too: Brewbox must raise money within two years, and the price of that round will depend on whether its progress lifts the survival estimate.` },
    { level: 'challenging', title: 'Kestrel’s equity as an option', fictional: true,
      setup: `At the end of 2028 Kestrel Retail’s assets are worth $${f(KM.V, 0)} million with ${pc(KM.sigma, 0)}% volatility. Treat its $${f(KM.D, 0)} million of debt as one zero-coupon claim due in ${KM.T} years; the risk-free rate is ${pc(KM.rAnnual, 2)}% a year (${pc(rCont, 3)}% continuously compounded). Value the equity and the debt.`,
      steps: [
        `σ√T = ${pc(KM.sigma, 0)}% × √${KM.T} = ${(KM.sigma * Math.sqrt(KM.T)).toFixed(4)}. d<sub>1</sub> = [ln(${KM.V}/${KM.D}) + (${pc(rCont, 3)}% + ½ × ${pc(KM.sigma, 0)}%²) × ${KM.T}] ÷ ${(KM.sigma * Math.sqrt(KM.T)).toFixed(4)} = ${sg(MT.d1.toFixed(4))}; d<sub>2</sub> = ${sg(MT.d2.toFixed(4))}.`,
        `N(d<sub>1</sub>) = ${MT.delta.toFixed(4)}; N(d<sub>2</sub>) = ${(1 - MT.pDefault).toFixed(4)}. Present value of the face value: ${KM.D} × e<sup>−${pc(rCont, 3)}% × ${KM.T}</sup> = $${f(pvFace)} million.`,
        `Equity = ${KM.V} × ${MT.delta.toFixed(4)} − ${f(pvFace)} × ${(1 - MT.pDefault).toFixed(4)} = $${f(MT.equity)} million.`,
        `Debt = ${KM.V} − ${f(MT.equity)} = $${f(MT.debt)} million; yield ln(${KM.D} ÷ ${f(MT.debt)}) ÷ ${KM.T} = ${pc(MT.yield, 2)}%, a spread of ${pc(MT.spread, 2)} points.`,
      ],
      answer: `Equity $${f(MT.equity)} million (market value $${f(mcap)} million); debt $${f(MT.debt)} million for a face value of $${f(KM.D, 0)} million.`,
      interpretation: `The shares are a long-dated, deep out-of-the-money option: the assets would have to grow from $${f(KM.V, 0)} million to more than the $${f(KM.D, 0)} million face value by the time the debt is due for the shareholders to keep anything, and the model gives that only about a ${pc(1 - MT.pDefault, 0)}% risk-neutral chance. Their $${f(MT.equity)} million is the price of that chance.` },
    { level: 'applied', title: 'Is Carrick Steel cheap?', fictional: true,
      setup: `An investor notes that Carrick Steel trades at $${C.price.toFixed(2)}, ${f(CN.peTrailing)} times ${C.years[n - 1]} earnings, while steel peers average about 12 times normalised earnings (fictional). Its ${C.years[n - 1]} EBIT margin was ${pc(m28, 0)}%; its ten-year average is ${pc(CN.normalised.margin, 1)}%. Should the investor buy?`,
      steps: [
        `Normalised EBIT: ${pc(CN.normalised.margin, 1)}% × $${f(rev28, 0)} million = $${f(CN.normalised.earnings)} million.`,
        `Normalised EPS: ($${f(CN.normalised.earnings)} − $${C.interest}) × ${pc(1 - TAX, 0)}% ÷ ${C.shares} = $${CN.epsNormalised.toFixed(2)}.`,
        `Normalised P/E: $${C.price.toFixed(2)} ÷ $${CN.epsNormalised.toFixed(2)} = ${f(CN.peNormalised)}, in line with peers.`,
        `With average revenue as well: P/E ${f(peBoth)}, above peers.`,
      ],
      answer: `No obvious bargain: on normalised earnings Carrick trades at ${f(CN.peNormalised)}–${f(peBoth)} times, roughly what the peers do.`,
      interpretation: 'The market is pricing Carrick through the cycle. The investor would need a reason to think the next downturn will be milder than the last ten years suggest.' },
  ],
  demo: [
    { widget: 'yc-merton', intro: 'Change Kestrel’s asset value, its volatility and the time until its debt falls due. Watch the equity keep a value even when the assets are well below the debt, and rise with volatility.' },
  ],
  mistakes: [
    { title: 'Counting failure twice', html: 'If a start-up’s DCF already uses a venture-capital rate that allows for failure, weighting it by survival as well counts the risk twice. Choose one: a going-concern rate with an explicit survival probability is easier to check.' },
    { title: 'Valuing a cyclical at its peak', html: `A P/E or EV/EBITDA on a peak year makes a cyclical look cheap. Carrick’s ${f(CN.peTrailing)} times trailing earnings is ${f(CN.peNormalised)} times normalised.` },
    { title: 'Averaging dollar profits for a firm that has changed size', html: 'If revenue has doubled over the cycle, average dollar profits understate what the firm earns in a normal year now. Average margins (or returns) and apply them to current revenue.' },
    { title: 'Treating a distressed firm as a going concern', html: 'A DCF that assumes the turnaround works values the success case. Weight it against the distress-sale value with a realistic probability of distress.' },
    { title: 'Concluding the equity is worthless because the debt exceeds the assets', html: `Limited liability makes equity an option: Kestrel’s shares are worth about $${f(MT.equity)} million in the model although its assets are worth $${f(KM.D - KM.V, 0)} million less than its debt.` },
  ],
  application: [
    { p: '<b>Venture capital and angel investing.</b> Early-stage investors price rounds from a success-case value and a target return. Breaking the target return into a normal rate and an explicit survival probability makes the price easier to argue about, and shows how much each milestone should raise the next round’s price.' },
    { p: '<b>Equity research on cyclicals.</b> Analysts covering steel, chemicals, airlines or memory chips value on mid-cycle (normalised) earnings, and expect the P/E to look highest at the trough.' },
    { p: '<b>Credit analysis.</b> Structural credit models built on Merton’s idea turn a firm’s equity value and volatility into an implied asset value and a distance to default. Distressed-debt investors use the same logic in reverse: when the equity of a troubled firm still has value, they ask how much of it is option value at the creditors’ expense.' },
    { case: `For Morrow &amp; Pike itself, none of these adaptations is needed: it has a long history, stable margins and modest debt. The committee’s adviser includes the comparisons to show why the standard DCF fits Morrow &amp; Pike and would not fit Brewbox, Carrick or Kestrel.` },
  ],
  summary: [
    `Young firms: value the business as a going concern, then weight by survival. Brewbox: ${pc(BB.survival, 0)}% × $${f(BB.ifSurvives)}m + ${pc(1 - BB.survival, 0)}% × $${f(BB.ifFails)}m = $${f(bbValue, 2)}m.`,
    'Keep the risk of failure out of the discount rate if you model it as a probability; otherwise it is counted twice.',
    `Cyclical firms: average margins over a full cycle and apply them to current (or normal) revenue. Carrick’s P/E is ${f(CN.peTrailing)} on peak earnings, ${f(CN.peNormalised)} normalised.`,
    `Distressed firms: weight the going-concern value against the distress-sale value. Kestrel: $${f(pw)} million against $${f(KM.D, 0)} million of debt.`,
    `Equity is a call option on the firm’s assets with the debt as the exercise price; Kestrel’s is worth $${f(MT.equity)} million against a market value of $${f(mcap)} million.`,
    'Option value grows with volatility, which gives shareholders of distressed firms a reason to take risks that lenders bear.',
  ],
  glossary: [
    { term: 'Going-concern value', def: 'The value of a business on the assumption that it carries on operating and generating cash flows indefinitely, as most DCFs assume.' },
    { term: 'Distress-sale value', def: 'What a firm’s assets would fetch if sold quickly because the firm has failed or cannot pay its debts, usually well below their going-concern value.' },
    { term: 'Probability-weighted value', def: 'The value of a business as the average of its values in each scenario (such as survival and failure), weighted by the probability of each.' },
    { term: 'Normalised earnings', def: 'The earnings a business would make in a normal year, estimated for a cyclical firm by applying its average margin across a full cycle to its current revenue.' },
    { term: 'Cash runway', def: 'How long a loss-making company can keep operating on its cash: cash ÷ yearly cash burn.' },
  ],
  references: [
    { text: 'Damodaran, A. (2009). <i>Valuing Young, Start-up and Growth Companies: Estimation Issues and Valuation Challenges</i>. Stern School of Business, New York University (survival-weighted value; venture-capital target rates).', url: 'https://pages.stern.nyu.edu/~adamodar/pdfiles/papers/younggrowth.pdf', checked: '2026-12-18' },
    { text: 'Damodaran, A. (2009). <i>Valuing Distressed and Declining Companies</i>. Stern School of Business, New York University (going-concern and distress-sale values; equity as a call option).', url: 'https://pages.stern.nyu.edu/~adamodar/pdfiles/papers/NewDistress.pdf', checked: '2026-12-18' },
    { text: 'Damodaran, A. “More on normalizing earnings”. Damodaran Online, Stern School of Business, New York University (average margins over a full cycle applied to current revenue).', url: 'https://pages.stern.nyu.edu/~adamodar/New_Home_Page/valquestions/normearn.htm', checked: '2026-12-18' },
    { text: 'Merton, R. C. (1974). “On the Pricing of Corporate Debt: The Risk Structure of Interest Rates”. <i>Journal of Finance</i>, 29(2), 449–470.', url: 'https://econpapers.repec.org/RePEc:bla:jfinan:v:29:y:1974:i:2:p:449-70', checked: '2026-12-18' },
  ],
  checks: [
    { what: 'Carrick trailing P/E', value: C.price / ((rev28 * m28 - C.interest) * 0.75 / C.shares), shown: 6.9, tol: 0.05 },
    { what: 'Brewbox runway, years', value: BB.cash / BB.burn, shown: 1.6, tol: 1e-9 },
    { what: 'Brewbox value, $m', value: 0.45 * 60 + 0.55 * 1, shown: 27.55, tol: 1e-9 },
    { what: 'Brewbox value (engine)', value: bbValue, shown: 27.55, tol: 1e-9 },
    { what: 'Brewbox success-weighted, $m', value: BB.survival * BB.ifSurvives, shown: 27.00, tol: 1e-9 },
    { what: 'Brewbox failure-weighted, $m', value: (1 - BB.survival) * BB.ifFails, shown: 0.55, tol: 1e-9 },
    { what: 'Lantern DCF EV, $', value: L.dcf.ev, shown: 692454, tol: 0.5 },
    { what: 'Lantern TV share, %', value: L.dcf.tvShare * 100, shown: 82, tol: 0.5 },
    { what: 'Lantern EBITDA 2028, $', value: L.ebitda[2028], shown: 22940, tol: 0.5 },
    { what: 'Lantern EBITDA 2029, $', value: L.ebitda[2029], shown: 85176, tol: 0.5 },
    { what: 'Lantern buyer EV, $', value: L.buyer.multiple * L.ebitda[2029], shown: 383291, tol: 0.5 },
    { what: 'Lantern buyer EV as share of DCF, %', value: L.buyer.multiple * L.ebitda[2029] / L.dcf.ev * 100, shown: 55, tol: 0.5 },
    { what: 'Carrick lowest margin, %', value: minM * 100, shown: 2, tol: 1e-9 },
    { what: 'Carrick highest margin, %', value: maxM * 100, shown: 15, tol: 1e-9 },
    { what: 'Carrick 2028 margin, %', value: m28 * 100, shown: 14, tol: 1e-9 },
    { what: 'Carrick average margin, %', value: C.ebitMargin.reduce((a, b) => a + b, 0) / C.ebitMargin.length * 100, shown: 8.2, tol: 0.005 },
    { what: 'Carrick 2028 revenue, $m', value: rev28, shown: 2700, tol: 1e-9 },
    { what: 'Carrick normalised EBIT, $m', value: 0.082 * 2700, shown: 221.4, tol: 0.05 },
    { what: 'Carrick normalised EBIT (engine), $m', value: CN.normalised.earnings, shown: 221.4, tol: 0.05 },
    { what: 'Carrick 2028 EBIT, $m', value: rev28 * m28, shown: 378, tol: 0.05 },
    { what: 'Carrick 2028 EPS', value: (378 - 30) * 0.75 / 100, shown: 2.61, tol: 0.005 },
    { what: 'Carrick normalised EPS', value: (221.4 - 30) * 0.75 / 100, shown: 1.4355, tol: 0.00005 },
    { what: 'Carrick normalised P/E', value: 18 / 1.4355, shown: 12.5, tol: 0.05 },
    { what: 'Carrick average revenue, $m', value: avgRev, shown: 2185, tol: 0.5 },
    { what: 'Carrick normalised EBIT on average revenue, $m', value: CN.normalised.margin * avgRev, shown: 179.2, tol: 0.05 },
    { what: 'Carrick EPS on average revenue', value: epsBoth, shown: 1.12, tol: 0.005 },
    { what: 'Carrick P/E on average revenue', value: peBoth, shown: 16.1, tol: 0.05 },
    { what: 'Kestrel probability-weighted value, $m', value: 780 * (1 - 0.5057) + 420 * 0.5057, shown: 597.9, tol: 0.05 },
    { what: 'Kestrel probability-weighted (engine), $m', value: pw, shown: 597.9, tol: 0.05 },
    { what: 'CCC three-year default rate, %', value: KV.pDistress * 100, shown: 50.57, tol: 0.005 },
    { what: 'Kestrel market value end-2028, $m', value: 60 * 1.58, shown: 94.8, tol: 0.05 },
    { what: 'Kestrel continuous rate, %', value: Math.log(1 + KM.rAnnual) * 100, shown: 4.402, tol: 0.0005 },
    { what: 'Kestrel equity as call, $m', value: MT.equity, shown: 100.1, tol: 0.05 },
    { what: 'equity within 6% of market value', value: Math.abs(MT.equity / mcap - 1) * 100, shown: 6, tol: 0.5 },
    { what: 'Kestrel debt value, $m', value: KM.V - MT.equity, shown: 419.9, tol: 0.05 },
    { what: 'Kestrel debt yield, %', value: Math.log(KM.D / MT.debt) / KM.T * 100, shown: 15.69, tol: 0.005 },
    { what: 'Kestrel spread, points', value: (Math.log(KM.D / MT.debt) / KM.T - rCont) * 100, shown: 11.29, tol: 0.005 },
    { what: 'risk-neutral default probability, %', value: MT.pDefault * 100, shown: 80, tol: 0.5 },
    { what: 'PV of face, $m', value: 920 * Math.exp(-rCont * 5), shown: 738.2, tol: 0.05 },
    { what: 'equity at 20% volatility, $m', value: lowVol, shown: 33.8, tol: 0.05 },
    { what: 'σ√T', value: 0.35 * Math.sqrt(5), shown: 0.7826, tol: 0.00005 },
    { what: 'd1', value: (Math.log(520 / 920) + (rCont + 0.5 * 0.35 ** 2) * 5) / (0.35 * Math.sqrt(5)), shown: -0.0565, tol: 0.00005 },
    { what: 'd2', value: MT.d1 - 0.35 * Math.sqrt(5), shown: -0.8391, tol: 0.00005 },
    { what: 'N(d1)', value: MT.delta, shown: 0.4775, tol: 0.00005 },
    { what: 'N(d2)', value: 1 - MT.pDefault, shown: 0.2007, tol: 0.00005 },
    { what: 'equity by formula', value: 520 * MT.delta - 920 * Math.exp(-rCont * 5) * (1 - MT.pDefault), shown: 100.1, tol: 0.05 },
    { what: 'debt shortfall vs assets, $m', value: KM.D - KM.V, shown: 400, tol: 1e-9 },
    { what: 'chance assets end above debt, %', value: (1 - MT.pDefault) * 100, shown: 20, tol: 0.5 },
    { what: 'Kestrel debt in the model = ABL + term loan + senior notes + subordinated notes, $m', value: KESTREL_CLAIMS.filter((c) => !c.equity && c.short !== 'Trade').reduce((a, c) => a + (c.face ?? c.amount), 0), shown: 920, tol: 1e-9 },
    { what: 'Kestrel asset value close to the reorganisation value (95 × 5.5), $m', value: KESTREL_PLAN.ebitda * KESTREL_PLAN.multiple, shown: 522.5, tol: 1e-9 },
    { what: 'model asset value within 1% of the reorganisation value', value: Math.abs(KM.V / (KESTREL_PLAN.ebitda * KESTREL_PLAN.multiple) - 1) * 100, shown: 0.5, tol: 0.5 },
    { what: 'model asset value below the probability-weighted value', value: KM.V < pw ? 1 : 0, shown: 1, tol: 0 },
    { what: 'assets below PV of face, so all time value', value: KM.V < pvFace ? 1 : 0, shown: 1, tol: 0 },
  ],
};
