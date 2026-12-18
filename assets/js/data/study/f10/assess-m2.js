// assess-m2.js — F10 module 2 test: Relative and sum-of-the-parts (choosing-and-adjusting-multiples, sum-of-the-parts).
// No hints; full solutions shown on review. Northmere Foods, Bransdale Roasters, Kirkby Brewing, Amberley Holdings,
// Ludlow Brands and every figure about them are fictional and introduced here; the peer table and its regression line
// are the case's (fictional).
import { PEERS, TAX, DERIVED as D } from './case.js?v=47';

const pc = (x, d = 1) => (x * 100).toFixed(d);
const f1 = (x) => x.toFixed(1), f2 = (x) => x.toFixed(2);
const usd = (x, d = 1) => x.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });

// Northmere Foods: P/E without a one-off gain
const NM = { cap: 900, ni: 60, gain: 16 };
const nmCore = NM.ni - NM.gain * (1 - TAX), nmPe = NM.cap / nmCore;
// Bransdale Roasters (private) priced on the case's peer line, coefficients as quoted to two decimals
const LINE = { a: Math.round(D.peers.fit.intercept * 100) / 100, b: Math.round(D.peers.fit.slope * 100) / 100 };
const BR = { g: 0.08, ebitda: 40, netDebt: 90 };
const brMult = LINE.a + LINE.b * BR.g, brEquity = brMult * BR.ebitda - BR.netDebt;
const MED = Math.round(D.peers.medianEvEbitda * 100) / 100;
// residuals of the case's line for three peers
const R = D.peers.rows, idx = (id) => R.findIndex((r) => r.id === id), name = (id) => PEERS.find((p) => p.id === id).name;
const res = (id) => D.peers.fit.residuals[idx(id)];
// Kirkby Brewing: a forward multiple applied to forward EBITDA
const KB = { mult: 9.0, ltm: 100, ntm: 112, netDebt: 300, shares: 50 };
const kbPer = (KB.mult * KB.ntm - KB.netDebt) / KB.shares;
// Amberley Holdings: a listed stake (after the tax a sale would trigger), a business at peers' multiple, head office
const AH = { stakeShare: 0.30, affiliateCap: 600, basis: 80, ebitda: 40, mult: 9.0, hq: 5, hqMult: 8.0, netDebt: 120, shares: 25 };
const ahStake = AH.stakeShare * AH.affiliateCap, ahStakeNet = ahStake - TAX * (ahStake - AH.basis);
const ahEquity = ahStakeNet + AH.ebitda * AH.mult - AH.hq * AH.hqMult - AH.netDebt, ahPer = ahEquity / AH.shares;

export const items = [
  {
    id: 'f10-m2-1', lesson: 'choosing-and-adjusting-multiples', type: 'num', kind: 'numerical',
    prompt: `Northmere Foods’ shares are worth $${NM.cap} million in all. Its net income for 2028 was $${NM.ni} million, which includes a $${NM.gain} million pre-tax gain on selling a warehouse, taxed at ${pc(TAX, 0)}%. What is its P/E on earnings without the gain (×, 2 decimals)?`,
    answer: Math.round(nmPe * 100) / 100, check: () => 900 / (60 - 16 * 0.75), unit: '×', places: 2, tol: 0.01,
    wrong: [
      { value: Math.round(NM.cap / NM.ni * 100) / 100, say: 'That is the P/E as reported. A one-off gain flatters earnings that won’t recur, so take it out.' },
      { value: Math.round(NM.cap / (NM.ni - NM.gain) * 100) / 100, say: 'Net income is after tax, so take out the gain after tax: $16 million × (1 − 25%) = $12 million.' },
    ],
    solution: `Earnings without the gain = 60 − 16 × (1 − 0.25) = $${f1(nmCore)} million. P/E = 900 ÷ ${f1(nmCore)} = ${f2(nmPe)}×, against 15.00× as reported. Peers’ multiples must be cleaned the same way, or a company with a one-off looks cheap.`,
  },
  {
    id: 'f10-m2-2', lesson: 'choosing-and-adjusting-multiples', type: 'classify', kind: 'conceptual',
    prompt: 'Is each multiple consistent (the numerator and the denominator belong to the same claimholders and the same accounting) or inconsistent?',
    items: ['Enterprise value ÷ EBITDA', 'Market value of equity ÷ EBITDA', 'Market value of equity ÷ net income', 'Enterprise value ÷ net income',
      'Enterprise value including lease liabilities ÷ EBITDA before lease costs, for a company under IFRS 16', 'Enterprise value without lease liabilities ÷ EBITDA before lease costs, for a company under IFRS 16'],
    categories: ['Consistent', 'Inconsistent'],
    answer: [0, 1, 0, 1, 0, 1],
    feedback: { 1: 'EBITDA is earned for lenders and shareholders together; the equity is only the shareholders’ part, so the multiple rises with leverage.', 3: 'Net income is what is left after the lenders are paid, but enterprise value includes their claim.', 4: 'Under IFRS 16 the lease cost sits below EBITDA (as depreciation and interest), so the leases belong in enterprise value, as debt does.', 5: 'EBITDA before lease costs is earned partly for the lessors; leave their claim out of enterprise value and the multiple looks too low.' },
    solution: 'A multiple is consistent when the value on top is the claim of the same people the earnings below are for: enterprise value (all capital) with EBITDA, EBIT or revenue; equity value with net income or earnings per share. Under IFRS 16, EBITDA before lease costs goes with an enterprise value that counts the lease liabilities as debt.',
  },
  {
    id: 'f10-m2-3', lesson: 'choosing-and-adjusting-multiples', type: 'num', kind: 'applied',
    prompt: `Bransdale Roasters is private. Its owners expect revenue growth of ${pc(BR.g, 0)}% a year, close to the peers’ range; its EBITDA is $${BR.ebitda} million and its net debt $${BR.netDebt} million. The case’s peers give the line EV/EBITDA = ${f2(LINE.a)} + ${f2(LINE.b)} × growth (growth as a decimal). What equity value does the line give Bransdale before any adjustment for its being private ($ million)?`,
    answer: Math.round(brEquity * 10) / 10, check: () => (7.00 + 38.86 * 0.08) * 40 - 90, unit: '$ million', places: 1, tol: 0.5,
    wrong: [
      { value: Math.round((MED * BR.ebitda - BR.netDebt) * 10) / 10, say: `That uses the peers’ median of ${f2(MED)}×. The line adjusts for Bransdale’s faster growth.` },
      { value: Math.round(brMult * BR.ebitda * 10) / 10, say: 'That is the enterprise value. Take off the net debt to reach the equity.' },
      { value: Math.round(((LINE.a + LINE.b * 8) * BR.ebitda - BR.netDebt) * 10) / 10, say: 'Enter growth as a decimal, 0.08, as the line was fitted.' },
    ],
    solution: `Predicted multiple = ${f2(LINE.a)} + ${f2(LINE.b)} × 0.08 = ${brMult.toFixed(3)}×. EV = ${brMult.toFixed(3)} × 40 = $${usd(brMult * BR.ebitda)} million; equity = EV − 90 = $${usd(brEquity)} million. The peers are listed, so this is a price for a small, liquid stake: a buyer of the whole company might pay a control premium, and a holder who can’t sell easily would want a discount.`,
  },
  {
    id: 'f10-m2-4', lesson: 'choosing-and-adjusting-multiples', type: 'mc', kind: 'applied',
    prompt: `On the case’s line of EV/EBITDA against growth, ${name('saltmarsh')} (ROIC ${pc(src('saltmarsh').roic, 0)}%) sits ${f2(res('saltmarsh'))} turns above the line and ${name('fernhill')} (ROIC ${pc(src('fernhill').roic, 0)}%) ${f2(res('fernhill'))} turns above it, while ${name('graniteview')} (ROIC ${pc(src('graniteview').roic, 0)}%) is ${f2(-res('graniteview'))} below. What should an analyst conclude?`,
    options: ['The line leaves out returns on capital, which explain what growth can’t', 'Saltmarsh and Fernhill are overpriced and Graniteview is a bargain to buy', 'The line has failed, so the peers’ median is the better yardstick', 'Graniteview’s low multiple is the one to apply to the target'],
    answer: 0,
    feedback: { 1: 'Residuals that line up with ROIC are a sign of a missing variable, not of mispricing: high-return firms are worth more per dollar of EBITDA at any growth rate.', 2: 'The median ignores growth as well as ROIC; a better line, with ROIC added, is the cure.', 3: 'A single peer’s multiple carries its own quirks; the point is to explain why the multiples differ.' },
    solution: 'Value per dollar of earnings depends on growth and on the return earned on the capital that growth needs. If the residuals from a growth-only line rise with ROIC, add ROIC to the regression (the lesson’s two-variable fit explains much more of the spread) before calling any peer cheap or dear.',
  },
  {
    id: 'f10-m2-5', lesson: 'choosing-and-adjusting-multiples', type: 'mc', kind: 'conceptual',
    prompt: 'Five peers trade at P/E ratios of 12, 13, 14, 15 and 48. The last one’s earnings collapsed this year after a product recall and are expected to recover. Which figure is the better summary of the peers’ P/E?',
    options: ['The median, 14×, which one odd peer can’t move', 'The mean, 20.4×, because it uses every peer’s number', 'The highest, 48×, as the target’s earnings may recover too', 'A mean weighted by market value, so the largest peers count for most'],
    answer: 0,
    feedback: { 1: 'One extreme value drags the mean up by more than six turns; a summary should describe the typical peer.', 2: 'The 48× reflects one company’s temporary collapse in earnings, not what investors pay for normal earnings.', 3: 'Size is not a reason to weight a multiple: a large peer with odd earnings would dominate the summary.' },
    solution: 'Multiples are ratios with small or negative denominators now and then, so their distribution has long tails. The median is robust to one or two odd values; better still, fix the cause by using normalised earnings for the recall peer, or leave it out and say why.',
  },
  {
    id: 'f10-m2-6', lesson: 'choosing-and-adjusting-multiples', type: 'num', kind: 'numerical',
    prompt: `Kirkby Brewing’s peers trade at a median ${f1(KB.mult)}× EBITDA forecast for the next twelve months. Kirkby’s EBITDA for the last twelve months was $${KB.ltm} million and is forecast at $${KB.ntm} million for the next twelve. Its net debt is $${KB.netDebt} million and it has ${KB.shares} million shares. What value per share do the peers imply ($, 2 decimals)?`,
    answer: Math.round(kbPer * 100) / 100, check: () => (9 * 112 - 300) / 50, unit: '$', places: 2, tol: 0.005,
    wrong: [
      { value: Math.round((KB.mult * KB.ltm - KB.netDebt) / KB.shares * 100) / 100, say: 'That applies a forward multiple to last year’s EBITDA. Match the periods: a forward multiple goes with the forecast.' },
      { value: Math.round(KB.mult * KB.ntm / KB.shares * 100) / 100, say: 'That is enterprise value per share. Take off the net debt first.' },
    ],
    solution: `EV = 9.0 × 112 = $${KB.mult * KB.ntm} million; equity = ${KB.mult * KB.ntm} − 300 = $${KB.mult * KB.ntm - KB.netDebt} million; per share = ÷ 50 = $${f2(kbPer)}. The multiple and the metric must cover the same period: forward with forward, trailing with trailing.`,
  },
  {
    id: 'f10-m2-7', lesson: 'sum-of-the-parts', type: 'num', kind: 'numerical',
    prompt: `Amberley Holdings owns ${pc(AH.stakeShare, 0)}% of a listed affiliate whose shares are worth $${AH.affiliateCap} million in all; the stake’s tax basis is $${AH.basis} million and a sale would be taxed at ${pc(TAX, 0)}% on the gain. It also owns all of a packaging business with EBITDA of $${AH.ebitda} million, whose peers trade at ${f1(AH.mult)}×. Its head office costs $${AH.hq} million a year, which the analyst capitalises at ${f1(AH.hqMult)}×; its net debt is $${AH.netDebt} million and it has ${AH.shares} million shares. Valuing the stake at what a sale would leave after tax, what is the sum of the parts per share ($, 2 decimals)?`,
    answer: Math.round(ahPer * 100) / 100, check: () => (180 - 0.25 * (180 - 80) + 40 * 9 - 5 * 8 - 120) / 25, unit: '$', places: 2, tol: 0.005,
    wrong: [
      { value: Math.round((ahEquity + (ahStake - ahStakeNet)) / AH.shares * 100) / 100, say: 'That values the stake at its market value before tax. Turning it into cash would cost tax on the gain over its $80 million basis.' },
      { value: Math.round((ahEquity + AH.hq * AH.hqMult) / AH.shares * 100) / 100, say: 'The head office is a real cost the parts don’t bear: subtract its capitalised value.' },
      { value: Math.round((ahEquity - TAX * AH.basis) / AH.shares * 100) / 100, say: 'Tax falls on the gain over the basis, not on the whole value of the stake.' },
    ],
    solution: `Stake: 30% × 600 = $${ahStake} million, less tax of 25% × (${ahStake} − 80) = $${ahStake - ahStakeNet} million, leaves $${ahStakeNet} million. Packaging: 40 × 9.0 = $360 million. Head office: −5 × 8.0 = −$40 million. Net debt −$120 million. Equity = $${ahEquity} million; ÷ 25 = $${f2(ahPer)} a share.`,
  },
  {
    id: 'f10-m2-8', lesson: 'sum-of-the-parts', type: 'mc', kind: 'conceptual',
    prompt: 'An analyst values each of a group’s three divisions at the group’s own EV/EBITDA, adds them up, and reports that the group trades at no conglomerate discount. What is wrong with the method?',
    options: ['Nothing: one multiple keeps the three divisions consistent with each other', 'It assumes its answer: each division needs the multiple of its own peers', 'It should apply the highest of the divisions’ peer multiples to all three', 'It leaves out the group’s cash, which is where a discount comes from'],
    answer: 1,
    feedback: { 0: 'Consistency with the group is the problem: if the group is mispriced, so is every part valued at its multiple, and the sum must equal the market value.', 2: 'Each part is worth what its own peers are worth; the highest multiple would overstate the others.', 3: 'Cash is added in the bridge either way; the discount, if any, is between the market value and the parts valued on their own.' },
    solution: 'A sum of the parts asks what each division would be worth on its own, so each needs its own peers’ multiple (or its own DCF). Using the group’s multiple for every division reproduces the group’s market value by construction, and can’t reveal a discount or a premium.',
  },
  {
    id: 'f10-m2-9', lesson: 'sum-of-the-parts', type: 'mc', kind: 'applied',
    prompt: 'Ludlow Brands, a US company, wants to separate its pet-food division, which it built itself, so its tax basis is far below its value. No buyer has offered more than the division would be worth as a separate listed company. Which route is likely to leave Ludlow’s shareholders with more?',
    options: ['A sale for cash, because cash is certain and new shares are not', 'A spin-off, which can be tax-free if it meets the conditions of §355', 'A sale, because a buyer of the whole division always pays a premium', 'Neither, as separation creates no value the share price lacks'],
    answer: 1,
    feedback: { 0: 'The shareholders can sell the spun-off shares if they want cash; the question is what tax leaves the company first.', 2: 'The premise is that no buyer will pay more than the division is worth on its own; a premium is paid only for synergies or control a buyer values.', 3: 'Separation can release value if the division is worth more on its own (a conglomerate discount), but costs and taxes can eat it.' },
    solution: 'A sale is taxed on the gain over the division’s low tax basis, so the shareholders get the price less that tax. A spin-off hands the division’s shares to Ludlow’s shareholders and, under US §355, can be free of tax for both the company and its holders if the conditions are met. With no buyer paying more than the separate value, the spin-off keeps the tax in the shareholders’ hands.',
  },
];

function src(id) { return PEERS.find((p) => p.id === id); }
