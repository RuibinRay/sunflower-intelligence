// mergers-and-acquisitions.ex.js — F10 · Mergers and acquisitions: widgets, practice and the knowledge check (answer keys
// live here). Figures from case.js (DEAL, MORROW, DERIVED.deal, DERIVED.morrow); every num item's `check` recomputes its
// answer. Businesses outside the case (a hotel group, a bakery chain, a software firm) are fictional.
import { DEAL, MORROW, TAX, DERIVED as D } from './case.js?v=52';
import * as DL from '../../../core/deals.js?v=52';

const usd = (x, d = 2) => x.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const m1 = (x) => usd(x, 1);
const S = DEAL.synergies, X = D.deal, wacc = D.morrow.costOfCapital.wacc, eq = D.morrow.equity;
// rounded figures quoted in prompts (the checks recompute from the same rounded numbers)
const eqR = Math.round(eq * 10) / 10, synR = Math.round(X.synergyNpv * 10) / 10, purR = Math.round(X.purchase * 10) / 10;

export const widgets = {
  'ma-synergies': {
    type: 'formula', title: 'Harbour Street’s synergies and the most it can pay',
    intro: `Starts at the case: $${S.cost} million of cost synergies and $${S.revenue} million of extra sales at a ${S.margin * 100}% margin (both at run rate), revenue synergies discounted at ${S.revenueRate * 100}%, and a $${DEAL.offer.toFixed(2)} offer. Integration costs, phase-in, ${S.g * 100}% growth and the ${(wacc * 100).toFixed(2)}% WACC for cost synergies stay as in the case (fictional).`,
    inputs: [
      { id: 'offer', label: 'Offer per Morrow & Pike share', min: 29, max: 42, step: 0.25, value: DEAL.offer, fmt: 'money' },
      { id: 'cost', label: 'Cost synergies at run rate ($ millions a year, pre-tax)', min: 0, max: 40, step: 1, value: S.cost, fmt: 'num' },
      { id: 'revenue', label: 'Extra sales at run rate ($ millions a year)', min: 0, max: 100, step: 5, value: S.revenue, fmt: 'num' },
      { id: 'rr', label: 'Discount rate for revenue synergies', min: 9, max: 15, step: 0.5, value: S.revenueRate * 100, fmt: 'pct' },
    ],
    compute: (v) => {
      const syn = DL.synergyNpv({ cost: v.cost, revenue: v.revenue, margin: S.margin, phaseIn: S.phaseIn, integration: S.integration, tax: TAX, rate: { cost: wacc, revenue: v.rr / 100 }, g: S.g });
      const maxPer = DL.perShareValue({ equity: eq + syn.npv - DEAL.fees, shares: MORROW.shares, options: MORROW.options }).perShare;
      const paid = (p) => p * DL.dilutedShares({ price: p, shares: MORROW.shares, options: MORROW.options });
      const purchase = paid(v.offer), npvH = eq + syn.npv - DEAL.fees - purchase, gainM = purchase - eq;
      const xs = Array.from({ length: 14 }, (_, i) => 29 + i);
      return {
        headline: { label: 'Value of the deal to Harbour Street’s shareholders', value: `${npvH < 0 ? '−' : ''}$${m1(Math.abs(npvH))} million` },
        rows: [
          ['Synergy NPV (cost + revenue − integration)', `$${m1(syn.npv)} million (${m1(syn.pvCost)} + ${m1(syn.pvRevenue)} − ${m1(syn.pvIntegration)})`],
          ['Most Harbour Street can pay (walk-away price)', `$${maxPer.toFixed(2)} a share`],
          ['Price for Morrow & Pike’s equity at this offer', `$${m1(purchase)} million`],
          ['Gain to Morrow & Pike’s holders over standalone value', `${gainM < 0 ? '−' : ''}$${m1(Math.abs(gainM))} million`],
          ['Total created (synergies − fees)', `${syn.npv - DEAL.fees < 0 ? '−' : ''}$${m1(Math.abs(syn.npv - DEAL.fees))} million`],
        ],
        note: npvH >= 0 ? `At $${v.offer.toFixed(2)} Harbour Street keeps part of the synergies; the offer is below its $${maxPer.toFixed(2)} walk-away price.` : `At $${v.offer.toFixed(2)} Harbour Street pays more than its $${maxPer.toFixed(2)} walk-away price: its shareholders hand Morrow & Pike’s more than the synergies are worth.`,
        chart: { kind: 'line', x: { label: 'Offer per share ($)', values: xs },
          series: [
            { name: 'Harbour Street holders ($m)', values: xs.map((p) => Math.round(eq + syn.npv - DEAL.fees - paid(p))) },
            { name: 'Morrow & Pike holders ($m)', values: xs.map((p) => Math.round(paid(p) - eq)) },
          ],
          y: { label: '$ millions', format: 'num' } },
      };
    },
  },
};

export const guided = [
  {
    id: 'f10-ma-g1', type: 'num', kind: 'numerical',
    prompt: 'A hotel group offers $52.00 a share for a smaller rival whose shares closed at $40.00 before news of the approach, and at $49.50 the day after the offer was announced (all fictional). What is the takeover premium (%)?',
    answer: 30, check: () => (52 / 40 - 1) * 100, unit: '%', places: 1, tol: 0.05,
    wrong: [{ value: 5.05, say: 'That measures from the price after the announcement, which already includes most of the premium. Use the undisturbed price, $40.00.' }, { value: 23.08, say: 'That divides the $12 premium by the offer. Divide by the undisturbed price.' }],
    hints: ['Which price had not yet been moved by the bid?', '52 ÷ 40 − 1.'],
    solution: 'Premium = offer ÷ undisturbed price − 1 = 52 ÷ 40 − 1 = 30.0%. The $49.50 is the post-announcement price; the gap to $52 is the merger arbitrage spread, not the premium.',
  },
  {
    id: 'f10-ma-g2', type: 'steps', kind: 'numerical',
    prompt: 'A bakery chain (fictional) expects to save $12 million a year before tax by buying a rival, starting in year 1 and growing 2% a year for ever. Getting the savings costs $20 million before tax in year 1. Tax is 25% and the savings are discounted at 9%.',
    steps: [
      { id: 'f10-ma-g2a', type: 'num', kind: 'numerical', prompt: 'What are the savings after tax in year 1 ($ millions)?', answer: 9, check: () => 12 * (1 - 0.25), unit: '$m', places: 2, tol: 0.01, wrong: [{ value: 3, say: 'That is the tax, not what is left after it: 12 × (1 − 0.25).' }], hints: ['Multiply by 1 − tax.'] },
      { id: 'f10-ma-g2b', type: 'num', kind: 'numerical', prompt: 'What is the present value of the growing savings ($ millions)?', answer: 128.57, check: () => 9 / (0.09 - 0.02), unit: '$m', places: 2, tol: 0.05, wrong: [{ value: 100, say: 'That ignores the growth: divide by 9% − 2%, not 9%.' }, { value: 171.43, say: 'That capitalises the pre-tax $12 million. Use the after-tax $9 million.' }], hints: ['A growing perpetuity starting in year 1: C₁ ÷ (r − g).', '9 ÷ 0.07.'] },
      { id: 'f10-ma-g2c', type: 'num', kind: 'numerical', prompt: 'What is the net present value of the synergies after the integration cost ($ millions)?', answer: 114.81, check: () => 9 / 0.07 - 20 * 0.75 / 1.09, unit: '$m', places: 2, tol: 0.05, wrong: [{ value: 108.57, say: 'The integration cost is tax-deductible and paid in a year: subtract 20 × 0.75 ÷ 1.09 = 13.76, not 20.' }, { value: 113.57, say: 'Discount the after-tax $15 million cost by a year: 15 ÷ 1.09 = 13.76.' }], hints: ['The after-tax integration cost is 20 × 0.75 = 15, paid at the end of year 1.', '128.57 − 15 ÷ 1.09.'] },
    ],
    solution: 'After-tax savings $9 million; PV = 9 ÷ (0.09 − 0.02) = $128.57 million; integration after tax $15 million, PV 15 ÷ 1.09 = $13.76 million; synergy NPV = $114.81 million.',
  },
  {
    id: 'f10-ma-g3', type: 'num', kind: 'numerical',
    prompt: 'A software company (fictional) is worth $600 million on its own and has 50 million shares and no options. A buyer values the synergies at $150 million and will pay $10 million of fees. What is the most the buyer can pay per share ($)?',
    answer: 14.8, check: () => (600 + 150 - 10) / 50, unit: '$', places: 2, tol: 0.005,
    wrong: [{ value: 15, say: 'That leaves out the buyer’s $10 million of fees, which are part of the deal’s cost.' }, { value: 12, say: 'That is the standalone value per share. Up to the synergies’ value can be added before the buyer loses.' }],
    hints: ['Max price = standalone value + synergies − costs.', '(600 + 150 − 10) ÷ 50.'],
    solution: 'Max price = (600 + 150 − 10) ÷ 50 = $14.80 a share. At that price the buyer’s shareholders gain nothing; every synergy dollar goes to the target’s shareholders.',
  },
  {
    id: 'f10-ma-g4', type: 'mc', kind: 'conceptual',
    prompt: 'A chemicals company proposes to buy a regional insurer at a 30% premium because “insurance earnings will smooth our profits through the chemicals cycle.” Why is this a weak reason to pay a premium?',
    options: ['Industrial companies are generally barred by law from owning insurers, so the deal would be blocked', 'Shareholders can diversify on their own, without paying a premium', 'Smoother earnings always lower a share price', 'Insurers earn lower returns than chemical makers, so the combined return on capital must fall'],
    answer: 1,
    feedback: { 0: 'Ownership rules vary, but that is not the economic point: diversification is something shareholders can do for themselves.', 2: 'Smoother earnings do not by themselves lower value; they just add nothing that shareholders could not get alone.', 3: 'Returns differ with risk; a lower return on a less risky business is not a loss of value.' },
    hints: ['Who else could create the same diversification, and at what cost?'],
    solution: 'Diversification creates no value for shareholders who can diversify on their own by buying both shares at market prices. Paying a premium for it transfers value to the insurer’s shareholders.',
  },
];

export const independent = [
  {
    id: 'f10-ma-i1', type: 'num', kind: 'numerical',
    prompt: 'A buyer pays $950 million in cash for a target worth $800 million on its own. The synergies are worth $200 million and the buyer’s fees are $15 million (fictional). What is the deal’s net present value to the buyer’s shareholders ($ millions)?',
    answer: 35, check: () => 800 + 200 - 950 - 15, unit: '$m', places: 0, tol: 0.5,
    wrong: [{ value: 50, say: 'Subtract the $15 million of fees too.' }, { value: 185, say: 'That is the synergies less fees, the total created. The $150 million premium over standalone value goes to the target’s holders.' }],
    solution: 'NPV = 800 + 200 − 950 − 15 = $35 million. Of the $185 million created (synergies less fees), $150 million goes to the target’s shareholders as the premium over standalone value.',
  },
  {
    id: 'f10-ma-i2', type: 'num', kind: 'numerical',
    prompt: 'A target’s undisturbed price was $25.00 and it has 20 million shares (no options). The buyer offers $33.00 and values the synergies at $120 million (fictional). What share of the premium do the synergies cover (%)?',
    answer: 75, check: () => 120 / ((33 - 25) * 20) * 100, unit: '%', places: 1, tol: 0.05,
    wrong: [{ value: 133.33, say: 'That is premium ÷ synergies. The question asks for synergies ÷ premium.' }, { value: 18.18, say: 'That divides the synergies by the whole $660 million price. Use the $160 million premium.' }],
    solution: 'Premium = (33 − 25) × 20 = $160 million. Synergies cover 120 ÷ 160 = 75%: the buyer pays away more than the synergies are worth, unless the undisturbed price understated the target’s standalone value.',
  },
  {
    id: 'f10-ma-i3', type: 'classify', kind: 'conceptual',
    prompt: 'Harbour Street lists reasons to buy Morrow & Pike. Classify each as a cost synergy, a revenue synergy or not a synergy.',
    items: ['Buying green coffee for both companies in larger lots at a lower price', 'Selling Morrow & Pike’s coffee through Harbour Street’s grocery customers', 'Morrow & Pike’s existing profits as a standalone company', 'Closing one of the two head offices', 'A higher EPS for Harbour Street because Morrow & Pike’s earnings are added'],
    categories: ['Cost synergy', 'Revenue synergy', 'Not a synergy'],
    answer: [0, 1, 2, 0, 2],
    feedback: { 2: 'The buyer pays for these in the price; they are not new value.', 4: 'Adding earnings changes EPS by arithmetic; it creates no new cash flow (the next lesson).' },
    solution: 'Procurement and head-office savings are cost synergies; selling through the buyer’s channel is a revenue synergy. The target’s own profits are what the standalone price pays for, and EPS arithmetic is not a cash flow.',
  },
  {
    id: 'f10-ma-i4', type: 'mc', kind: 'applied',
    prompt: 'Eight bidders compete in an auction for a fictional logistics firm. Each has studied the firm carefully, and their value estimates are right on average. The firm goes to the highest bidder. What should a bidder expect?',
    options: ['The winner pays the average of the eight estimates, which is right on average, so there is no bias', 'With eight bidders, competition reveals the true value, so the winner pays a fair price or gets a bargain', 'Winning suggests an overestimate, so bid below your estimate', 'Bid above your estimate to be sure of winning'],
    answer: 2,
    feedback: { 0: 'The highest bid wins, not the average; the winning estimate is the most optimistic of eight.', 1: 'More bidders makes the curse worse: the highest of eight noisy estimates is further above the truth than the highest of two.', 3: 'Losing an auction costs nothing beyond the time spent; overpaying loses real value.' },
    solution: 'Winning selects the most optimistic estimate, so the winner probably overestimated (the winner’s curse). Rational bidders shade their bids below their estimates, more so with more bidders and more uncertainty.',
  },
  {
    id: 'f10-ma-i5', type: 'mc', kind: 'applied',
    prompt: 'The board of a fictional Delaware company has agreed to sell it for cash to a buyout firm. A second bidder then offers more. The board would like to give the first buyer an option on the company’s best division, which would end the bidding. What does the Revlon decision suggest?',
    options: ['The board may favour the first bidder, because it signed first and the agreement already binds the shareholders', 'Accept the second offer at once', 'Revlon applies only to hostile tender offers, so here the board’s ordinary business judgement decides', 'Seek the best price; a lock-up ending the auction is likely invalid'],
    answer: 3,
    feedback: { 0: 'In Revlon itself the court struck down a lock-up and no-shop given to the first bidder because they ended the bidding.', 1: 'Revlon asks for the best price, which usually means letting the bidders compete, not accepting the first higher number.', 2: 'Revlon arose when the board itself agreed a sale to a buyout firm; the duty applies once a sale is inevitable.' },
    solution: 'Once a sale or break-up is inevitable, the directors act as auctioneers seeking the best price for shareholders. A lock-up that ends an active auction breaches that duty, as in Revlon.',
  },
];

export const check = [
  {
    id: 'f10-ma-k1', type: 'mc', kind: 'conceptual',
    prompt: 'Why is the most a buyer can pay equal to the target’s standalone value plus the synergies, less the deal’s costs?',
    options: ['Above it, the buyer gives away more than the deal creates', 'Above it, the target’s shareholders become legally entitled to reject the offer and keep their shares', 'Below it, competition law prevents the deal from completing, because the price is presumed unfair', 'It is the price at which the target’s P/E ratio exactly matches the buyer’s own P/E ratio'],
    answer: 0,
    feedback: { 1: 'Shareholders can reject any offer; the limit is economic, about what the buyer gets for what it pays.', 2: 'Competition law is about market power, not the price paid.', 3: 'P/E ratios decide EPS arithmetic, not value (the next lesson).' },
    solution: 'The buyer gets the standalone business plus the synergies and pays the price plus costs. At the maximum price these are equal; above it, the buyer’s NPV is negative.',
  },
  {
    id: 'f10-ma-k2', type: 'num', kind: 'numerical',
    prompt: `Morrow & Pike’s standalone equity is worth $${m1(eqR)} million (module 1), Harbour Street’s synergies $${m1(synR)} million, its fees $${DEAL.fees} million, and the $${DEAL.offer.toFixed(2)} offer costs $${m1(purR)} million for the equity (all fictional). What is the deal worth to Harbour Street’s shareholders ($ millions; negative if they lose)?`,
    answer: Math.round((eqR + synR - DEAL.fees - purR) * 10) / 10, check: () => eqR + synR - DEAL.fees - purR, unit: '$m', places: 1, tol: 0.1,
    wrong: [{ value: Math.round((synR - DEAL.fees) * 10) / 10, say: 'That is the total value created, synergies less fees. Morrow & Pike’s holders take the premium over standalone value out of it.' }, { value: Math.round((eqR + synR - purR) * 10) / 10, say: 'Subtract the $25 million of fees too.' }],
    solution: `${m1(eqR)} + ${m1(synR)} − ${DEAL.fees} − ${m1(purR)} = ${m1(eqR + synR - DEAL.fees - purR)}: Harbour Street’s shareholders lose about $${m1(-(eqR + synR - DEAL.fees - purR))} million, while Morrow & Pike’s gain $${m1(purR - eqR)} million over standalone value.`,
  },
  {
    id: 'f10-ma-k3', type: 'num', kind: 'numerical',
    prompt: `On 30 June 2029 Morrow & Pike’s shares trade at $${MORROW.june30.price.toFixed(2)} against Harbour Street’s $${DEAL.offer.toFixed(2)} offer (treat it as paid in cash). What return does a buyer of the shares earn if the deal completes at that price (%, 2 decimals)?`,
    answer: Math.round((DEAL.offer / MORROW.june30.price - 1) * 10000) / 100, check: () => (38 / 36.9 - 1) * 100, unit: '%', places: 2, tol: 0.01,
    wrong: [{ value: 31.03, say: 'That is the takeover premium over the undisturbed $29.00. The question is the return from today’s price.' }, { value: 2.89, say: 'That divides the $1.10 gap by the offer. Divide by the price paid today, $36.90.' }],
    solution: '38.00 ÷ 36.90 − 1 = 2.98%: the merger arbitrage spread, earned for waiting until completion and bearing the risk that the deal fails.',
  },
  {
    id: 'f10-ma-k4', type: 'mc', kind: 'conceptual',
    prompt: 'Under the SEC’s tender offer rules, what is true of a cash tender offer for a US company’s shares?',
    options: ['It may pay early tenderers more', 'It may be made to the largest holders first, at a higher price than is later offered to smaller holders', 'It must stay open 20 business days, and 10 more after a price change', 'It closes after 5 business days unless the target’s board agrees in writing to extend the offer period'],
    answer: 2,
    feedback: { 0: 'The best-price rule requires every tendering holder to receive the highest price paid to any other.', 1: 'The all-holders and best-price rules require the offer to be open to every holder of the class at the same, highest price.', 3: 'The minimum is 20 business days, and the bidder, not the target’s board, sets the timetable within the rules.' },
    solution: 'Rule 14e-1: open at least 20 business days, and at least 10 business days after a change in the consideration or the percentage sought. Rule 14d-10: open to all holders at the best price paid to any.',
  },
  {
    id: 'f10-ma-k5', type: 'mc', kind: 'applied',
    prompt: `Ironbridge Capital, a buyout firm, can pay at most $${D.lbo.max.perShare.toFixed(2)} a share for Morrow & Pike at its target return; Harbour Street can pay up to $${X.strategicMax.toFixed(2)}. What best explains the gap?`,
    options: ['Harbour Street can borrow more cheaply than a buyout fund, so it can afford to pay any price it chooses', 'Synergies that only a combined company can capture', 'Ironbridge must by law pay no more than the undisturbed price because it is a financial buyer', 'Harbour Street must discount Morrow & Pike’s cash flows at its own cost of capital, which raises Morrow & Pike’s standalone value'],
    answer: 1,
    feedback: { 0: 'Cheaper finance helps, but no buyer can pay any price; the synergies are what raise Harbour Street’s limit.', 2: 'No such rule exists; Ironbridge proposed $32.00, above the undisturbed price.', 3: 'Standalone value depends on the risk of Morrow & Pike’s cash flows, not on who buys them, so it is the same for every buyer; what differs is what each can add to it.' },
    solution: 'A strategic buyer adds synergies to the same standalone value; a financial buyer has no business to combine and must earn its return from the target alone with debt, discipline and an exit. That is why strategic buyers can usually outbid financial ones.',
  },
  {
    id: 'f10-ma-k6', type: 'mc', kind: 'conceptual',
    prompt: 'What does the research on announcement returns say about who gains from acquisitions?',
    options: ['Buyers’ shareholders gain most, because they control the combined company and so capture the synergies', 'Neither side gains on average, because competition sets every premium exactly equal to the synergies', 'Both sides lose on average', 'Targets gain; buyers lost, heavily so in 1998–2001'],
    answer: 3,
    feedback: { 0: 'Buyers pay the premium; Moeller, Schlingemann and Stulz found their shareholders lost 1.6 cents per dollar spent in the 1980s and 12 cents in 1998–2001.', 1: 'Combined returns were positive on average in Andrade, Mitchell and Stafford’s 1973–1998 sample; premiums are not set equal to synergies.', 2: 'Combined returns were positive on average for 1973–1998; the large losses of 1998–2001 came from a few big deals.' },
    solution: 'Targets’ holders gain through the premium. Combined value rose on average in 1973–1998 (Andrade, Mitchell and Stafford). Buyers’ holders lost 12 cents per dollar spent in 1998–2001, $240 billion (Moeller, Schlingemann and Stulz).',
  },
];
