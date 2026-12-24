// assess-m2.js — F13 module 2 test: Markets, behaviour and crises (exchanges-dealers-and-clearing, market-efficiency,
// behavioural-finance, bubbles-and-financial-crises). No hints; full solutions shown on review. Every share, fund, bank
// and person here is fictional and introduced here, and every count is invented. Answers come from core/institutions.js
// or the constants below; each `check` is separate hand arithmetic.
import * as N from '../../../core/institutions.js?v=51';

const n = (x, d = 0) => x.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const usd = (x, d = 0) => `${x < 0 ? '−' : ''}$${n(Math.abs(x), d)}`;
const pc = (x, d = 1) => (x * 100).toFixed(d);

// a thin book for a large order
const BK = { bid: 42.06, asks: [{ price: 42.10, size: 300 }, { price: 42.16, size: 400 }, { price: 42.25, size: 600 }], size: 900 };
const bkMid = (BK.bid + BK.asks[0].price) / 2, bk = N.walkBook({ levels: BK.asks, size: BK.size, mid: bkMid }), bkSlow = BK.size * (BK.asks[0].price - bkMid);
// a clearing member's day in one share
const CM = { bought: 60_000, sold: 52_000, price: 30, later: 28.5 };
const cmNet = CM.bought - CM.sold, cmLoss = cmNet * (CM.price - CM.later);
// a patent ruling
const RL = { value: 80, shares: 20, price: 30, rise: 2.60 };
const rlEach = RL.value / RL.shares, rlChance = 1 - RL.rise / rlEach, rl = N.newsMove({ value: RL.value, shares: RL.shares, probability: rlChance });
// the smallest total worth noticing
const TW = { sd: 1.3, days: 16, line: 2 };
const twNeed = TW.line * TW.sd * Math.sqrt(TW.days);
// a short seller
const SH = { shares: 800, price: 25, margin: 0.60, maintenance: 0.30, up: 32 };
const sh = N.shortSqueeze(SH), shEquity = sh.equityAt(SH.up), shOwed = SH.shares * SH.up, shAdd = SH.maintenance * shOwed - shEquity;
// five investors: gains realised and on paper, losses realised and on paper
const IV = [['A', 30, 70, 12, 48], ['B', 40, 160, 15, 35], ['C', 9, 81, 10, 30], ['D', 24, 56, 30, 90], ['E', 18, 72, 20, 80]];
const ivOf = ([, rg, pg, rl2, pl]) => N.disposition([{ realisedGains: rg, paperGains: pg, realisedLosses: rl2, paperLosses: pl }]);
const ivYes = IV.map((r, i) => { const d = ivOf(r); return d.pgr > d.plr + 1e-9 ? i : -1; }).filter((i) => i >= 0);
const ivSay = (i) => { const d = ivOf(IV[i]); return `PGR ${n(d.pgr, 2)}, PLR ${n(d.plr, 2)}`; };
// a leveraged fund and its own sales, $ millions
const DL = { equity: 30, leverage: 4, shock: 0.05, impact: 0.001 };
const dl = N.deleverage(DL), dlAssets = DL.equity * DL.leverage, dlOne = dl.rounds[0], dlKeep = dlOne.assets - dlOne.sold, dlTwo = dl.rounds[1];
// what a rising price says about a crash
const BB = { rise: 0.26, required: 0.08 };
const bbCrash = 1 - (1 + BB.required) / (1 + BB.rise);

export const items = [
  {
    id: 'f13-m2-1', lesson: 'exchanges-dealers-and-clearing', type: 'steps', kind: 'applied',
    prompt: `A trust (fictional) wants to buy ${n(BK.size)} shares of a company whose best bid is ${usd(BK.bid, 2)}. The shares offered for sale are in the table. It sends one market order for all ${n(BK.size)}.`,
    data: { table: { head: ['Ask price', 'Shares'], align: ['r', 'r'], caption: 'Shares offered (fictional)', rows: BK.asks.map((a) => [usd(a.price, 2), n(a.size)]) } },
    steps: [
      { id: 'f13-m2-1a', type: 'num', kind: 'applied', prompt: 'How much more does the order cost, in dollars in all, than buying at the midpoint would?',
        answer: bk.cost, check: () => 300 * 0.02 + 400 * 0.08 + 200 * 0.17, unit: '$', places: 2, tol: 0.5,
        wrong: [
          { value: bkSlow, say: `Only the first ${n(BK.asks[0].size)} shares are offered at the best ask. The rest cost more.` },
          { value: BK.size * (BK.asks[0].price - BK.bid), say: 'That multiplies the order by the quoted spread. The spread is the cost of a round trip, and this order also goes past the best ask.' },
        ] },
      { id: 'f13-m2-1b', type: 'num', kind: 'applied', prompt: 'Turn that cost into the effective spread the trust paid, in cents a share.',
        answer: bk.effectiveSpread * 100, check: () => 2 * 100 * 72 / 900, unit: 'cents', places: 1, tol: 0.15,
        wrong: [
          { value: bk.effectiveSpread * 50, say: 'That is the one-way cost, the average price less the midpoint. The effective spread doubles it.' },
          { value: (BK.asks[0].price - BK.bid) * 100, say: 'That is the quoted spread, which holds only for orders that fit at the best price.' },
        ] },
      { id: 'f13-m2-1c', type: 'num', kind: 'applied', prompt: `Suppose instead that it buys ${n(BK.asks[0].size)} shares three times in the day, that the best ask refills each time, and that the bid and the midpoint never move. How much would that save, in dollars?`,
        answer: bk.cost - bkSlow, check: () => 72 - 900 * 0.02, unit: '$', places: 2, tol: 0.5,
        wrong: [
          { value: bk.cost, say: 'Small orders still cross half the spread. Take off what the three of them cost against the midpoint.' },
        ] },
    ],
    solution: `The midpoint is ${usd(bkMid, 2)}. The order takes 300 shares at 2 cents above it, 400 at 8 cents and 200 at 17 cents: ${usd(bk.cost, 2)}, or ${n(bk.cost / BK.size * 100, 1)} cents a share, which doubles to an effective spread of ${n(bk.effectiveSpread * 100, 1)} cents against a quoted 4. Three small orders would cost ${n(BK.size)} × 2 cents = ${usd(bkSlow, 2)}, a saving of ${usd(bk.cost - bkSlow, 2)}. The saving rests on the assumptions: over a day the price may move, in either direction, before the last shares are bought.`,
  },
  {
    id: 'f13-m2-2', lesson: 'exchanges-dealers-and-clearing', type: 'num', kind: 'numerical',
    prompt: `In one day a member of a clearing house (fictional) buys ${n(CM.bought)} shares of a company and sells ${n(CM.sold)}, all at ${usd(CM.price, 2)}. That night it fails, before anything has settled. The clearing house nets the member’s trades and, once the price has dropped to ${usd(CM.later, 2)}, sells the shares it has been left with. What does it lose on them, in dollars, before using any margin?`,
    answer: cmLoss, check: () => 8_000 * 1.5, unit: '$', places: 0, tol: 1,
    wrong: [
      { value: CM.bought * (CM.price - CM.later), say: 'That ignores the shares the member sold. The clearing house can hand most of the purchases on to the member’s buyers.' },
      { value: (CM.bought + CM.sold) * (CM.price - CM.later), say: 'Purchases and sales offset. They do not add up to a larger exposure.' },
      { value: cmNet * CM.price, say: 'That is what the net shares were bought for. The clearing house still has the shares, so it loses only the drop in their price.' },
    ],
    solution: `Net position: ${n(CM.bought)} − ${n(CM.sold)} = ${n(cmNet)} shares to be taken and paid for at ${usd(CM.price, 2)}. Selling them at ${usd(CM.later, 2)} loses ${n(cmNet)} × ${usd(CM.price - CM.later, 2)} = ${usd(cmLoss)}. Netting has made the exposure far smaller than the day’s trading, but not zero: until settlement, the price of what remains can move. That is what the member’s margin is for.`,
  },
  {
    id: 'f13-m2-3', lesson: 'exchanges-dealers-and-clearing', type: 'multi', kind: 'conceptual',
    prompt: 'A US broker (fictional) charges individual investors no commission. It sends their orders to a wholesaler, which pays the broker for them. Which statements are right? Select all that apply.',
    options: [
      'A purchase filled between the midpoint and the best ask still costs the customer something',
      'The broker must get the best price in the market on every single trade',
      'The payment gives the broker a reason to choose a wholesaler for something other than its prices',
      'With no commission to pay, the customer trades free of charge',
      'The wholesaler can fill an order at a better price than the quote and still earn a profit',
    ],
    answer: [0, 2, 4],
    feedback: {
      1: 'FINRA Rule 5310 asks for reasonable diligence in finding the best market. It is a duty of effort, not a promise about each trade.',
      3: 'Half of the effective spread is a cost too, even though it appears on no statement.',
    },
    solution: 'The cost is measured from the midpoint, so any purchase above it costs something. The payment goes to the broker, which is the conflict its critics point to; its defenders point out that small orders are cheap to serve, so a wholesaler can improve on the quote and still profit. Both sides can use the same test: what the customer ends up paying.',
  },
  {
    id: 'f13-m2-4', lesson: 'market-efficiency', type: 'steps', kind: 'applied',
    prompt: `A company (fictional) has ${RL.shares} million shares trading at ${usd(RL.price, 2)}. Winning a patent case would be worth ${usd(RL.value)} million to its shareholders. It wins, and the price rises at once by ${usd(RL.rise, 2)} on a day when the market is flat and there is no other news. Assume that the market is efficient and values the case correctly.`,
    steps: [
      { id: 'f13-m2-4a', type: 'num', kind: 'applied', prompt: 'What chance of winning had investors given it, in percent?',
        answer: rlChance * 100, check: () => (4 - 2.6) / 4 * 100, unit: '%', places: 0, tol: 0.6,
        wrong: [
          { value: (1 - rlChance) * 100, say: 'That is the share of the value that came as a surprise. The chance investors had given is the share already in the price.' },
          { value: RL.rise / RL.price * 100, say: 'That is the percentage rise in the price. Compare the rise with the full value of the case a share.' },
        ] },
      { id: 'f13-m2-4b', type: 'num', kind: 'applied', prompt: 'By how much would the price have fallen if it had lost, in dollars a share?',
        answer: -rl.ifNot, check: () => 4 - 2.6, unit: '$', places: 2, tol: 0.03,
        wrong: [
          { value: RL.rise, say: 'The two moves are equal only when the chance is 50%. A loss takes out what had been put in the price beforehand.' },
          { value: rlEach, say: 'The full value was never in the price. Only the part that investors expected can come out.' },
        ] },
    ],
    solution: `The case is worth ${usd(RL.value)} million ÷ ${RL.shares} million = ${usd(rlEach, 2)} a share. A rise of ${usd(RL.rise, 2)} means that ${usd(rlEach - RL.rise, 2)} was already in the price: ${n(rlEach - RL.rise, 2)} ÷ ${n(rlEach, 2)} = ${pc(rlChance, 0)}%. Had it lost, that ${usd(rlEach - RL.rise, 2)} would have come out. Weighted by their chances the two moves cancel, so nobody could expect to gain by guessing.`,
  },
  {
    id: 'f13-m2-5', lesson: 'market-efficiency', type: 'num', kind: 'numerical',
    prompt: `An analyst will add up a share’s abnormal returns over ${TW.days} days, fixed in advance. On ordinary days its abnormal return has a standard deviation of ${n(TW.sd, 1)}%, and one day says nothing about the next. Using the simple formula, which treats the benchmark as known, how large a total, in percent, would give a t-statistic of exactly ${TW.line}?`,
    answer: twNeed, check: () => 2 * 1.3 * 4, unit: '%', places: 1, tol: 0.06,
    wrong: [
      { value: TW.line * TW.sd, say: `That is the line for a single day. The usual scatter of a total grows with the square root of the number of days.` },
      { value: TW.line * TW.sd * TW.days, say: 'That lets the scatter grow in proportion to the days. Random gaps partly cancel, so it grows only with the square root.' },
      { value: TW.sd * Math.sqrt(TW.days), say: 'That is one standard deviation of the total. The line here is two of them.' },
    ],
    solution: `The total’s standard deviation is ${n(TW.sd, 1)}% × √${TW.days} = ${n(TW.sd * Math.sqrt(TW.days), 1)}%, and twice that is ${n(twNeed, 1)}%. A smaller total could still reflect a real effect: a longer window needs a larger one before it stands out. And a total beyond ${n(twNeed, 1)}% would be unusual if nothing had happened, which is not the same as showing what caused it.`,
  },
  {
    id: 'f13-m2-6', lesson: 'market-efficiency', type: 'mc', kind: 'conceptual',
    prompt: 'A bid for a company (fictional) is announced at a price well above the market’s. The bidder’s and the target’s directors had known for a month; nobody else had, and the price had not moved. The shares jump 24% within a minute and show no pattern afterwards. Taken alone, which form of market efficiency does the jump count against?',
    options: ['The strong form only', 'The semi-strong and strong forms', 'All three forms, since the old price was wrong', 'None, since the price moved as soon as the news was out'],
    answer: 0,
    feedback: {
      1: 'Semi-strong efficiency concerns public information. The bid was not public until the announcement, and the price then took it in at once.',
      2: 'The weak form is about past prices, and nothing here could have been predicted from them.',
      3: 'That defends the semi-strong form. The strong form claims more: that the price already holds what insiders know.',
    },
    solution: 'The strong form says that prices reflect all information, private information included. The directors knew of the bid and the price did not show it, so the jump counts against that form. A prompt move on public news with nothing predictable after it is what the semi-strong form expects. A jump on news that nobody at all had known would count against no form.',
  },
  {
    id: 'f13-m2-7', lesson: 'behavioural-finance', type: 'steps', kind: 'applied',
    prompt: `A fund (fictional) thinks a share is overpriced. It sells short ${n(SH.shares)} borrowed shares at ${usd(SH.price)} and posts cash equal to ${pc(SH.margin, 0)}% of the sale; the broker holds that cash and the proceeds. The broker requires equity of at least ${pc(SH.maintenance, 0)}% of the shares’ current value. Ignore interest and the fee for borrowing the shares.`,
    steps: [
      { id: 'f13-m2-7a', type: 'num', kind: 'applied', prompt: 'Above what share price does the fund face a margin call, in dollars to the cent?',
        answer: sh.callPrice, check: () => 32_000 / 1_040, unit: '$', places: 2, tol: 0.012,
        wrong: [
          { value: SH.price * (1 + SH.margin), say: 'That is where the fund’s equity would be gone. The call comes earlier, when equity falls to the maintenance requirement.' },
          { value: SH.price * (1 + SH.maintenance), say: 'That leaves out the cash the fund posted, which lets the price rise further before a call.' },
        ] },
      { id: 'f13-m2-7b', type: 'num', kind: 'applied', prompt: `The price jumps to ${usd(SH.up)}. How much cash must the fund add, without buying back any shares, to meet the requirement again, in dollars?`,
        answer: shAdd, check: () => 0.3 * 25_600 - (32_000 - 25_600), unit: '$', places: 0, tol: 2,
        wrong: [
          { value: SH.maintenance * shOwed, say: 'That is the equity required in all. The fund still has some, so it must add only the difference.' },
          { value: SH.shares * (SH.up - SH.price), say: 'That is the loss so far. The posted cash was there to absorb losses, and it covers most of this one.' },
        ] },
    ],
    solution: `The broker holds ${n(SH.shares)} × ${usd(SH.price)} × ${n(1 + SH.margin, 1)} = ${usd(sh.cash)}. The call comes at ${n(sh.cash)} ÷ (${n(SH.shares)} × ${n(1 + SH.maintenance, 1)}) = ${usd(sh.callPrice, 2)}. At ${usd(SH.up)} the shares are worth ${usd(shOwed)}, so equity is ${usd(shEquity)}, or ${pc(shEquity / shOwed, 0)}%. The requirement is ${usd(SH.maintenance * shOwed)}, so the fund must add ${usd(shAdd)}. It may be right about the value and still have to find cash first, which is one reason why an overpriced share can stay overpriced.`,
  },
  {
    id: 'f13-m2-8', lesson: 'behavioural-finance', type: 'rows', kind: 'numerical',
    prompt: 'The table counts holdings on days when each investor (all invented) sold something. For which investors was a holding with a gain more likely to be sold than a holding with a loss? Select every such row.',
    data: { table: { head: ['Investor', 'Gains realised', 'Gains on paper', 'Losses realised', 'Losses on paper'], align: ['l', 'r', 'r', 'r', 'r'], index: 0, caption: 'Holdings counted on selling days (fictional)', rows: IV.map(([k, ...v]) => [k, ...v.map((x) => n(x))]) } },
    answer: ivYes,
    feedback: {
      1: `B sold more gains than losses, but had many more gains to sell: ${ivSay(1)}.`,
      2: `C was readier to sell losses: ${ivSay(2)}.`,
      4: `For E the two proportions are the same: ${ivSay(4)}.`,
    },
    solution: `Compare the proportion of gains realised with the proportion of losses realised. A: ${ivSay(0)}. B: ${ivSay(1)}. C: ${ivSay(2)}. D: ${ivSay(3)}. E: ${ivSay(4)}. A and D were readier to sell gains. D sold more losses than gains in number, and B the reverse, which is why counts of sales alone mislead. The proportions do not say why anyone sold.`,
  },
  {
    id: 'f13-m2-9', lesson: 'behavioural-finance', type: 'mc', kind: 'conceptual',
    prompt: 'A share (fictional) falls 45%. An article says that the people who bought it at the top “were overconfident”. What would do most to turn that remark into a claim that could be shown to be wrong?',
    options: [
      'Interviews in which those buyers now say how sure they had felt',
      'A list of other shares that fell as far after a sharp rise',
      'Confidence measured beforehand, for buyers who lost and buyers who gained',
      'The buyers’ total losses, set against what an index fund earned over the same months',
    ],
    answer: 2,
    feedback: {
      0: 'Memories gathered after a loss are coloured by the loss. The same hindsight that produced the remark would produce the evidence.',
      1: 'More falls would supply more occasions for the same remark. They say nothing about how the buyers judged their own knowledge.',
      3: 'A loss shows that the purchase turned out badly, not that the buyer trusted their own judgement too much.',
    },
    solution: 'The remark picks its people by the outcome. A test must define overconfidence before the outcome is known and must include people whose bets paid off. If the two groups were equally confident, the label explains nothing about the fall. The need for a comparison group is why studies of investors use the records of thousands of accounts and not a few stories.',
  },
  {
    id: 'f13-m2-10', lesson: 'bubbles-and-financial-crises', type: 'steps', kind: 'applied',
    prompt: `A fund (fictional) has ${usd(DL.equity)} million of equity and ${usd(dlAssets)} million of assets, and its lenders allow assets of at most ${DL.leverage} times equity. Its assets fall ${pc(DL.shock, 0)}% in value. It sells just enough, at the new price, to return to the limit, and repays debt with the money.`,
    steps: [
      { id: 'f13-m2-10a', type: 'num', kind: 'applied', prompt: 'How much does it sell, in $ millions?',
        answer: dlOne.sold, check: () => 114 - 4 * 24, unit: '$ million', places: 1, tol: 0.06,
        wrong: [
          { value: dlAssets * DL.shock, say: 'That is the fall in value. The sale must bring assets down to the limit times the smaller equity.' },
          { value: dlAssets - DL.leverage * (DL.equity - dlAssets * DL.shock), say: 'That starts from the assets before the fall. They have already lost value, so there is less left to sell.' },
        ] },
      { id: 'f13-m2-10b', type: 'num', kind: 'applied', prompt: `Once that sale is done, the price of the assets the fund still holds drops by a further ${pc(DL.impact, 1)}% for each $1 million it sold. What is its equity then, before any more selling, in $ millions to two decimal places?`,
        answer: dlTwo.equity, check: () => 24 - 96 * 0.018, unit: '$ million', places: 2, tol: 0.03,
        wrong: [
          { value: dlOne.equity, say: 'That is the equity before the second drop. The fund’s own sale has cut the value of what it kept.' },
          { value: dlOne.equity - dlOne.assets * DL.impact * dlOne.sold, say: 'That applies the second drop to all the assets, including those already sold. It hits only what the fund still holds.' },
        ] },
    ],
    solution: `After the fall, assets are ${usd(dlOne.assets)} million and equity ${usd(dlOne.equity)} million. The limit allows ${DL.leverage} × ${n(dlOne.equity)} = ${usd(dlKeep)} million, so the fund sells ${usd(dlOne.sold)} million. That pushes the price down by ${n(dlOne.sold)} × ${pc(DL.impact, 1)}% = ${pc(DL.impact * dlOne.sold, 1)}%, which costs ${n(dlKeep)} × ${pc(DL.impact * dlOne.sold, 1)}% = ${usd(dlKeep * DL.impact * dlOne.sold, 2)} million. Equity is ${usd(dlTwo.equity, 2)} million, leverage is over the limit again, and a smaller round of selling follows.`,
  },
  {
    id: 'f13-m2-11', lesson: 'bubbles-and-financial-crises', type: 'classify', kind: 'conceptual',
    prompt: 'Trouble at one firm reaches another in each case below (all fictional). By which route does it mainly travel?',
    categories: ['Claims', 'Common assets', 'Fear'],
    items: [
      'A lender writes off most of what a failed broker owed it',
      'Savers empty accounts at a healthy bank because its name resembles that of one that has just closed',
      'A fund’s forced sale of property bonds cuts the value of the same bonds held by an insurer',
      'Money funds stop lending to every small bank until they know which ones are hurt',
      'A bank fails when a firm that had insured its loans cannot pay the claims it owes',
    ],
    answer: [0, 2, 1, 2, 0],
    solution: 'Claims: the loss arrives because the failed firm owed money to the next one, whether as a borrower or as an insurer. Common assets: the two firms need never have dealt with each other; the sale moves the price of something both hold. Fear: nobody knows who is hurt, so sound firms lose their funding along with the rest.',
  },
  {
    id: 'f13-m2-12', lesson: 'bubbles-and-financial-crises', type: 'num', kind: 'numerical',
    prompt: `The price of an asset that pays no income has been rising ${pc(BB.rise, 0)}% a year. Suppose this is a bubble of the kind that careful buyers might ride: each year it either goes on rising at that rate or collapses to nothing, and buyers get the ${pc(BB.required, 0)}% a year they require, on average. What yearly chance of collapse does that imply, in percent to one decimal place?`,
    answer: bbCrash * 100, check: () => (1 - 1.08 / 1.26) * 100, unit: '%', places: 1, tol: 0.15,
    wrong: [
      { value: (BB.rise - BB.required) * 100, say: 'That subtracts the two rates. The collapse wipes out the whole price, growth included, so the relation is a ratio: (1 − q) × (1 + g) = 1 + r.' },
      { value: (1 - 1 / (1 + BB.rise)) * 100, say: 'That finds the chance at which buyers would only break even. They require more than that.' },
    ],
    solution: `(1 − q) × ${n(1 + BB.rise, 2)} = ${n(1 + BB.required, 2)}, so q = 1 − ${n(1 + BB.required, 2)} ÷ ${n(1 + BB.rise, 2)} = ${pc(bbCrash, 1)}%. This reads the chance out of a model. A fast rise fits it, and so would good news about the asset, so the figure is not proof that there is a bubble.`,
  },
];
