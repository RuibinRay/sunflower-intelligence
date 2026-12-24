// venture-capital.js — F11 · Venture capital. Content only; exercises are in venture-capital.ex.js.
// Figures from case.js: BREWBOX (F10's Brewbox, its founders' shares and its Seed, Seed II and Series A rounds),
// LARKSPUR (Larkspur Ventures III's 22 companies), BENCHMARKS (fictional quartiles) and DERIVED.brewbox / .larkspur
// (the cap table, the exit waterfall, the power law, Northfield's multiples). Variants (the Series A without its pool
// top-up, other exit values, the conversion thresholds) are run here with core/alts.js on the case's own inputs. The
// VC-method example uses a second fictional start-up, Tansy Health, defined here (not a case fact). Every printed number
// is restated in `checks`, most by an independent re-computation.
import { BREWBOX, LARKSPUR, BENCHMARKS, DERIVED as D } from './case.js?v=49';
import * as AL from '../../../core/alts.js?v=49';

const f0 = (x) => x.toLocaleString('en-US', { maximumFractionDigits: 0 });
const f1 = (x) => x.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const f2 = (x) => x.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const pc = (x, d = 1) => (x * 100).toFixed(d);
const sum = (a) => a.reduce((s, x) => s + x, 0);
const m2 = (x) => f2(Math.round(x * 100 + 1e-6) / 100); // half-up, so 9.275 prints as 9.28
const word = (n) => ['no', 'one', 'two', 'three', 'four'][n] ?? String(n);

// ---- Brewbox's rounds
const BB = BREWBOX, Bd = D.brewbox, R = Bd.cap.rounds, fin = Bd.cap.final;
const [rs, rs2, ra] = R, [ts, ts2, ta] = BB.rounds;
const sharesBefore = (i) => (i === 0 ? BB.founders : R[i - 1].shares);
const hold = (n, cls) => fin.holders.filter((h) => h.name === n && (!cls || h.class === cls));
const own = (n) => sum(hold(n).map((h) => h.ownership));
const lkSeed = hold('Larkspur Ventures IV', 'Seed')[0], lkS2 = hold('Larkspur Ventures IV', 'Seed II')[0], lkA = hold('Larkspur Ventures IV', 'Series A')[0];
const hartwell = hold('Hartwell Growth Partners')[0], fernhill = hold('Fernhill Ventures')[0], angels = hold('Angel investors')[0];
const pool = hold('Option pool')[0];
// the same Series A with no pool top-up
const noPool = AL.capTable({ holders: [{ name: 'Founders', shares: BB.founders }], rounds: BB.rounds.map((r, i) => (i === 2 ? { ...r, poolTopUp: 0 } : r)) });
const npA = noPool.rounds[2], npFounders = noPool.final.holders.find((h) => h.name === 'Founders').ownership;
const effPre = ta.preMoney - ta.poolTopUp * ra.price;
// preferences and the exit waterfall
const cls = Bd.classes, [cA, cS2, cS] = cls, common = Bd.common;
const ex = (v) => Bd.exits.find((e) => e.exitValue === v) || { exitValue: v, ...AL.exitWaterfall({ exitValue: v, classes: cls, common }) };
const pay = (e, n) => e.classes.find((c) => c.name === n).payout;
const lkPay = (v) => { const e = ex(v); return (lkSeed.shares / cS.shares) * pay(e, 'Seed') + (lkS2.shares / cS2.shares) * pay(e, 'Seed II') + (lkA.shares / cA.shares) * pay(e, 'Series A'); };
const e20 = ex(20), e40 = ex(40), e60 = ex(60);
// conversion thresholds: each class converts once common is worth more than its price per share
const thSeed = cA.invested + cS2.invested + (common + cS.shares) * (cS.invested / cS.shares);
const thS2 = cA.invested + (common + cS.shares + cS2.shares) * (cS2.invested / cS2.shares);
const thA = fin.shares * (cA.invested / cA.shares);
// against F10
const f10 = Bd.f10Value, prePremium = ta.preMoney / f10 - 1;
// the VC method on Tansy Health (fictional, this lesson only)
const TANSY = { revenue: 30, multiple: 4, years: 5, target: 0.5, investment: 6, retention: 0.75 };
const vm = AL.vcMethod({ exitYear: TANSY.years, exitMetric: TANSY.revenue, exitMultiple: TANSY.multiple, targetReturn: TANSY.target, investment: TANSY.investment, retention: TANSY.retention });
// Larkspur III and the power law
const LK = LARKSPUR, L = D.larkspur, PL = L.power, top = PL.rows.slice(0, 2), restV = PL.total - sum(top.map((r) => r.value)), restC = PL.cost - sum(top.map((r) => r.cost));
const nBelow = Math.round(PL.belowCost * LK.companies.length), nZero = Math.round(PL.zeroOrNear * LK.companies.length);
const over5 = LK.companies.filter((c) => c.value > 5 * c.cost).length;
const vb = BENCHMARKS.venture2018, bb = BENCHMARKS.buyout2019, LM = L.multiples;

export default {
  slug: 'venture-capital',
  title: 'Venture capital',
  blurb: 'How start-ups are financed round by round, what a pre-money valuation and an option pool do to ownership, who gets what when a company is sold, and why venture returns depend on a few outliers.',
  status: 'reviewed',
  objectives: [
    'Describe the stages of venture financing and explain why investors stage their money.',
    'Calculate the price per share, post-money valuation and ownership after a round, including an option-pool top-up in the pre-money.',
    'Calculate each class’s payout from a sale with 1× non-participating liquidation preferences, and find the exit values at which each class converts.',
    'Estimate a start-up’s value with the venture-capital method, and explain why a post-money valuation overstates what every share is worth.',
    'Analyse the power law in a venture portfolio and explain, with published evidence, why venture returns are so dispersed.',
  ],
  prerequisites: [
    { lesson: 'f10/young-cyclical-and-distressed', why: 'Brewbox’s survival-weighted value and the high target rates venture investors use come from there.' },
    { lesson: 'f11/fund-structures-fees-and-carry', why: 'Larkspur’s funds are limited partnerships with the fees and carry met there.' },
    { lesson: 'f11/measuring-private-returns', why: 'Larkspur Ventures III’s TVPI, DPI and IRR and the vintage quartiles are measured as there.' },
  ],
  case: 'lantern',
  concept: [
    { case: `Brewbox, the coffee-subscription start-up valued in F10, has a term sheet for its Series A: $${f0(ta.newMoney)} million at a $${f0(ta.preMoney)} million pre-money valuation, led by Hartwell Growth Partners with $${f0(hartwell.invested)} million, alongside $${f0(lkA.invested)} million from Larkspur Ventures IV, which led Brewbox’s seed round in ${ts.date}. Northfield committed to Larkspur Ventures IV in 2024 and to its predecessor, Larkspur Ventures III, in ${LK.vintage}. The investment committee wants to know what the term sheet means for Larkspur’s stake, and whether Larkspur III’s results are luck or skill. (Brewbox, its investors and Larkspur’s funds are fictional.)` },
    { h: 'Stages and staged financing' },
    { p: 'Venture capital funds young companies whose cash flows are years away, in rounds named roughly by stage: a <i>seed</i> round to build a product and find the first customers, a <i>Series A</i> to show the business can grow, Series B and later rounds to scale it, and growth rounds before a sale or a listing. Each round buys preferred shares at a new price, and each is meant to last until the next milestone, typically 18 months to two years of cash.' },
    { p: `The money is staged on purpose. <g>Staged financing</g> gives investors an option to abandon: if the company misses its milestones, they need not invest again, and their loss is limited to what they have put in so far. It also disciplines the founders, who must keep proving the business to raise more, and it lets the price rise as risk falls. Brewbox raised $${f0(ts.newMoney)} million in its seed round at $${f2(rs.price)} a share, $${f0(ts2.newMoney)} million in May 2028 at $${f2(rs2.price)}, and now $${f0(ta.newMoney)} million at $${f2(ra.price)}. Each price has been higher than the last; a round priced below the previous one is a <g>down round</g>, which dilutes earlier holders heavily and often triggers protective terms.` },
    { h: 'Pre-money, post-money and the option pool' },
    { p: `A round is quoted by its <g>pre-money valuation</g>, the agreed value of the company before the new money, and the new money itself. Their sum is the <g>post-money valuation</g>. The price per share is the pre-money value divided by the shares outstanding before the round, counting every option the company has promised to employees. Investors usually insist that the employee <g>option pool</g> be topped up <i>before</i> the round, so the new options count in the pre-money share count and the cost of the top-up falls on the existing holders, not on the new investor.` },
    { p: `Brewbox’s Series A shows how. Before it, ${f0(sharesBefore(2))} million shares are outstanding. The term sheet adds ${f0(ta.poolTopUp)} million new options to the pool first, so the price is $${f0(ta.preMoney)} million ÷ (${f0(sharesBefore(2))} + ${f0(ta.poolTopUp)}) million = $${f2(ra.price)} a share. The $${f0(ta.newMoney)} million buys ${f1(ra.newShares)} million new shares, ${f0(ra.shares)} million in all, and the post-money valuation is $${f0(ra.postMoney)} million (${f0(ra.shares)} million × $${f2(ra.price)}). Without the top-up the price would be $${f2(npA.price)} and the founders would keep ${pc(npFounders)}% of the company rather than ${pc(Bd.foundersOwn)}%; the new investors get ${pc(ta.newMoney / ra.postMoney, 0)}% either way. In effect the existing holders sell at a pre-money value of $${f1(effPre)} million ($${f0(ta.preMoney)} million less the $${f1(ta.poolTopUp * ra.price)} million value of the new options).` },
    { table: {
      caption: 'Brewbox’s rounds (fictional; $ millions, shares in millions)',
      head: ['Round', 'Pre-money', 'Pool top-up', 'Price a share', 'New money', 'New shares', 'Shares after', 'Post-money'],
      rows: R.map((r, i) => [`${r.name}, ${BB.rounds[i].date}`, f1(r.preMoney), f1(r.poolTopUp), `$${f2(r.price)}`, f1(BB.rounds[i].newMoney), f2(r.newShares), f1(r.shares), f1(r.postMoney)]),
      align: ['l', 'r', 'r', 'r', 'r', 'r', 'r', 'r'],
    } },
    { table: {
      caption: 'Brewbox’s cap table after the Series A (fictional; shares in millions)',
      head: ['Holder', 'Class', 'Shares', 'Invested ($m)', 'Ownership'],
      rows: fin.holders.map((h) => [h.name, h.class === 'common' ? 'Common' : h.class, f2(h.shares), h.invested ? f2(h.invested) : '–', `${pc(h.ownership)}%`]),
      foot: [['<b>Total</b>', '', `<b>${f2(fin.shares)}</b>`, `<b>${f2(sum(fin.holders.map((h) => h.invested || 0)))}</b>`, '<b>100.0%</b>']],
      align: ['l', 'l', 'r', 'r', 'r'],
    } },
    { p: `Across its three cheques Larkspur Ventures IV has invested $${f2(Bd.larkspurInvested)} million for ${f2(Bd.larkspurShares)} million shares, ${pc(Bd.larkspurOwn)}% of Brewbox. At the Series A price those shares are “worth” $${f2(Bd.larkspurShares * ra.price)} million, the mark Larkspur would report if it valued them at the latest round’s price, as venture funds often do. Whether they are really worth that depends on what happens when Brewbox is sold.` },
  ],
  theory: [
    { h: 'Liquidation preferences' },
    { p: `Venture investors buy convertible preferred shares. Each class has a <g>liquidation preference</g>: in a sale or a wind-up it is paid its preference (here 1× the amount it invested) before the classes below it and before common shareholders, or it can convert to common and take its share of what is left. A non-participating preference means the class chooses one or the other; a <g>participating preferred</g> class takes its preference and then shares in the rest as well. Brewbox’s three classes are all 1× non-participating. The Series A ($${f0(cA.invested)} million for ${f0(cA.shares)} million shares) ranks first; Seed II ($${f0(cS2.invested)} million, ${f0(cS2.shares)} million shares) and Seed ($${f0(cS.invested)} million, ${f0(cS.shares)} million shares) rank equally after it, so the preference stack is $${f0(Bd.prefStack)} million. Founders and the option pool hold ${f0(common)} million common shares.` },
    { p: `Each class converts only when its share of the company as common is worth more than its preference, that is when the common price per share exceeds the price it paid. With the other two classes taking their preferences, Seed converts above an exit of $${f0(cA.invested)} + $${f0(cS2.invested)} + ${f0(common + cS.shares)} million shares × $${f2(cS.invested / cS.shares)} = $${f0(thSeed)} million; Seed II, with Seed converted, above $${f0(cA.invested)} + ${f0(common + cS.shares + cS2.shares)} million × $${f2(cS2.invested / cS2.shares)} = $${f0(thS2)} million; and the Series A above ${f0(fin.shares)} million × $${f2(cA.invested / cA.shares)} = $${f0(thA)} million, its own post-money valuation. Below $${f0(Bd.prefStack)} million the common shareholders, the founders and employees, receive nothing.` },
    { table: {
      caption: 'Who gets what when Brewbox is sold (fictional; $ millions)',
      head: ['Exit value', 'Series A', 'Seed II', 'Seed', 'Common (founders, pool)', 'Common a share', 'Larkspur IV'],
      rows: BB.exitValues.map((v) => { const e = ex(v); return [`$${f0(v)}m`, f2(pay(e, 'Series A')) + (e.classes[0].converts ? ' (c)' : ''), f2(pay(e, 'Seed II')) + (e.classes[1].converts ? ' (c)' : ''), f2(pay(e, 'Seed')) + (e.classes[2].converts ? ' (c)' : ''), f2(e.common), `$${f2(e.commonPerShare)}`, m2(lkPay(v))]; }),
      note: '(c): the class converts to common. Options are treated as exercised and their strike ignored, a simplification.',
      align: ['l', 'r', 'r', 'r', 'r', 'r', 'r'],
    } },
    { p: `The table is the real valuation of a venture-backed company: a schedule of payouts, not one number. At a $${f0(40)} million sale, below the $${f0(ra.postMoney)} million post-money valuation, the Series A and Seed II take their money back, the Seed converts, and common shares get $${f2(e40.commonPerShare)} each, while the Series A’s shares get $${f2(pay(e40, 'Series A') / cA.shares)}. Larkspur IV holds all three preferred classes and receives $${m2(lkPay(40))} million, more than the $${f2(Bd.larkspurInvested)} million it put in, though the company sold for less than its last valuation; the founders’ ${f0(BB.founders)} million shares fetch $${f2(BB.founders * e40.commonPerShare)} million.` },
    { h: 'What a post-money valuation means' },
    { p: `A post-money valuation multiplies the latest round’s price by every share, as if all of them had the latest round’s rights. They do not: the common shares rank last. Gornall and Strebulaev applied a valuation model to 135 US “unicorns” (venture-backed companies valued at $1 billion or more) and found their post-money valuations were on average 48% above the fair value of their shares, chiefly for this reason. Brewbox shows the same thing at small scale. Its $${f0(ta.preMoney)} million pre-money is ${pc(prePremium, 0)}% above F10’s survival-weighted value of $${f2(f10)} million (a ${pc(BB.survival, 0)}% chance of being worth $${f0(BB.ifSurvives)} million), even before the new cash. Part of what lets the Series A investors pay that price is their preference, paid before any other class: it returns their $${f0(ta.newMoney)} million in any sale for between $${f0(ta.newMoney)} million and $${f0(ta.preMoney + ta.newMoney)} million. It cannot help in F10’s failure case, a sale for about $${f0(BB.ifFails)} million, which F10 thought the more likely outcome (${pc(1 - BB.survival, 0)}%): there the Series A recovers at most that $${f0(BB.ifFails)} million.` },
    { h: 'The venture-capital method' },
    { p: 'Venture investors price a round by working back from an exit. They estimate what the company could be sold for if it succeeds, typically a multiple of revenue several years out, and discount it at a target return high enough to allow for the chance that it fails, which F10’s <i>Young, cyclical and distressed companies</i> put at 50–70% a year for start-ups, following Damodaran. The result is the post-money valuation the investor can accept; subtracting the new money gives the pre-money, and the investment divided by the post-money gives the ownership it must buy. Because later rounds will dilute it, the investor asks for more today: its required ownership divided by the share of it expected to survive later rounds.' },
    { p: `Take Tansy Health, a fictional start-up raising $${f0(TANSY.investment)} million. If it succeeds, its revenue in ${TANSY.years} years could be $${f0(TANSY.revenue)} million, and similar companies sell for ${f0(TANSY.multiple)} times revenue: $${f0(vm.exitValue)} million. At a ${pc(TANSY.target, 0)}% target return the post-money value is $${f0(vm.exitValue)} million ÷ ${f1(1 + TANSY.target)}<sup>${TANSY.years}</sup> = $${f2(vm.postMoney)} million, the pre-money $${f2(vm.preMoney)} million, and the investor needs ${pc(vm.ownership)}% at exit. If it expects later rounds to leave it with ${pc(TANSY.retention, 0)}% of whatever it holds now, it must buy ${pc(vm.ownershipToday)}% today.` },
    { h: 'The power law' },
    { p: `Venture portfolios are dominated by a few companies. Larkspur Ventures III invested $${f0(PL.cost)} million in ${LK.companies.length} companies, which have returned or are marked at $${f0(PL.total)} million, a gross multiple of ${f2(PL.multiple)}. Two of them, ${top[0].name} ($${f0(top[0].value)} million on $${f0(top[0].cost)} million) and ${top[1].name} ($${f0(top[1].value)} million on $${f0(top[1].cost)} million), account for ${pc(PL.topShare)}% of that value; the other ${LK.companies.length - 2} companies together are worth $${f0(restV)} million on $${f0(restC)} million of cost, ${f2(restV / restC)}×. ${nBelow} of the ${LK.companies.length} companies (${pc(PL.belowCost)}%) are worth less than they cost, ${L.failed} have failed, and ${nZero} returned less than a tenth of their cost.` },
    { p: `That is not peculiar to Larkspur. Kerr, Nanda and Rhodes-Kropf, using Venture Economics data on all US start-ups that received their first early-stage venture round between 1985 and 2009, found that about 55% were ended at a loss, while the 6% that returned more than five times their investment produced about half of all the gross return. In Census data on new firms that received venture capital from 1986 to 1997, 75% had shut down by 2007, more than the 66% of firms without venture backing matched on industry, year and starting size. Larkspur III’s ${word(over5)} companies above five times cost (${pc(over5 / LK.companies.length)}%) made ${pc(PL.topShare, 0)}% of its value. Those authors read the skew as evidence that even expert investors cannot tell the next great company in advance: venture investing is a portfolio of experiments, most of which fail.` },
    { h: 'Why venture returns are so dispersed' },
    { p: `If a fund’s result depends on one or two companies, two equally skilled managers can end far apart simply because one of them held the outlier. In the (fictional) benchmark, the first-quartile threshold for the ${vb.funds} venture funds of the 2018 vintage is a net IRR of ${pc(vb.irr.q1)}% and the third-quartile threshold ${pc(vb.irr.q3)}%, an interquartile spread of ${pc(vb.irr.q1 - vb.irr.q3)} points, against ${pc(bb.irr.q1 - bb.irr.q3)} points for 2019 buyout funds. Larkspur III’s net TVPI of ${f2(LM.tvpi)} is in the top quartile (above ${f2(vb.tvpi.q1)}) while its net IRR of ${pc(L.irr, 2)}% is in the second, because its big gains took years to arrive. Harris, Jenkinson and Kaplan found that US venture funds as a whole beat public equities in the 1990s but did worse in the 2000s: the asset class’s average depends on its decade as much as a fund’s does on its outliers.` },
  ],
  formulas: [
    { id: 'vc-round', name: 'Pricing a venture round',
      tex: String.raw`p = \frac{\text{Pre}}{S_0 + T}, \qquad n = \frac{I}{p}, \qquad \text{Post} = \text{Pre} + I = p\,(S_0 + T + n)`,
      where: [[String.raw`p`, 'Price per share of the round', '$'], [String.raw`\text{Pre}`, 'Pre-money valuation', '$'], [String.raw`S_0`, 'Shares outstanding before the round, counting the existing option pool', 'shares'], [String.raw`T`, 'New options added to the pool before the round (the top-up)', 'shares'], [String.raw`I`, 'New money invested', '$'], [String.raw`n`, 'New shares issued', 'shares'], [String.raw`\text{Post}`, 'Post-money valuation', '$']],
      note: 'The new investor owns I ÷ Post whatever the top-up; the top-up dilutes only the holders before the round.' },
    { id: 'vc-convert', name: 'When a 1× non-participating preferred class converts',
      tex: String.raw`\text{convert if } \frac{V - P_{\text{others}}}{S_{\text{common}}} > \frac{I_k}{s_k}`,
      where: [[String.raw`V`, 'Exit value', '$'], [String.raw`P_{\text{others}}`, 'Preferences still taken by the classes that do not convert', '$'], [String.raw`S_{\text{common}}`, 'Shares sharing as common, including this class if it converts', 'shares'], [String.raw`I_k, s_k`, 'Amount class k invested and its shares: I_k ÷ s_k is its price', '$, shares']],
      assumptions: 'Each class chooses the better of its preference and conversion, given the others’ choices; options are counted as exercised.' },
    { id: 'vc-method', name: 'The venture-capital method',
      tex: String.raw`\text{Post} = \frac{M \times X_N}{(1 + r)^N}, \qquad \text{Pre} = \text{Post} - I, \qquad \omega_0 = \frac{I / \text{Post}}{\rho}`,
      where: [[String.raw`X_N`, 'Revenue (or earnings) in the exit year if the company succeeds', '$'], [String.raw`M`, 'Exit multiple of that revenue', '×'], [String.raw`r`, 'Target return, which allows for failure', ''], [String.raw`N`, 'Years to exit', 'years'], [String.raw`I`, 'Investment now', '$'], [String.raw`\rho`, 'Share of today’s stake expected to survive later dilution', ''], [String.raw`\omega_0`, 'Ownership to buy today', '']],
      note: 'The target return does two jobs, time value and failure; F10 shows the alternative of an explicit survival probability with a normal discount rate.' },
  ],
  examples: [
    { level: 'simple', title: 'Pricing Brewbox’s Series A', fictional: true,
      setup: `Brewbox has ${f0(sharesBefore(2))} million shares before its Series A. The term sheet: $${f0(ta.preMoney)} million pre-money, $${f0(ta.newMoney)} million new money, and ${f0(ta.poolTopUp)} million new options added to the pool before the round. Find the price, the new shares, the post-money valuation and the founders’ ownership.`,
      steps: [
        `Price: $${f0(ta.preMoney)} million ÷ (${f0(sharesBefore(2))} + ${f0(ta.poolTopUp)}) million shares = $${f2(ra.price)}.`,
        `New shares: $${f0(ta.newMoney)} million ÷ $${f2(ra.price)} = ${f1(ra.newShares)} million; shares after the round: ${f0(sharesBefore(2))} + ${f0(ta.poolTopUp)} + ${f0(ra.newShares)} = ${f0(ra.shares)} million.`,
        `Post-money: $${f0(ta.preMoney)} + $${f0(ta.newMoney)} = $${f0(ra.postMoney)} million, which is also ${f0(ra.shares)} million × $${f2(ra.price)}.`,
        `Founders: ${f0(BB.founders)} ÷ ${f0(ra.shares)} = ${pc(Bd.foundersOwn)}%. Without the top-up: price $${f0(ta.preMoney)} ÷ ${f0(sharesBefore(2))} = $${f2(npA.price)}, ${f0(npA.newShares)} million new shares, founders ${f0(BB.founders)} ÷ ${f0(npA.shares)} = ${pc(npFounders)}%.`,
      ],
      answer: `$${f2(ra.price)} a share, ${f0(ra.newShares)} million new shares, post-money $${f0(ra.postMoney)} million; the founders own ${pc(Bd.foundersOwn)}%.`,
      interpretation: `The new investors own ${pc(ta.newMoney / ra.postMoney, 0)}% with or without the top-up; the ${f0(ta.poolTopUp)} million new options cost the founders ${pc(npFounders - Bd.foundersOwn)} points of ownership. A founder comparing term sheets should compare effective pre-money values: $${f1(effPre)} million here.` },
    { level: 'challenging', title: 'Who gets what in a $40 million sale', fictional: true,
      setup: `Suppose Brewbox is sold for $40 million after the Series A. The Series A ($${f0(cA.invested)} million, ${f0(cA.shares)} million shares) ranks first; Seed II ($${f0(cS2.invested)} million, ${f0(cS2.shares)} million shares) and Seed ($${f0(cS.invested)} million, ${f0(cS.shares)} million shares) rank equally next; all are 1× non-participating. Common: ${f0(common)} million shares. What does each class get, and what does Larkspur IV receive?`,
      steps: [
        `Try everyone converting: $40 million ÷ ${f0(fin.shares)} million shares = $${f2(40 / fin.shares)} a share. That is below the Series A’s $${f2(ra.price)} and Seed II’s $${f2(rs2.price)}, so both take their preferences instead: $${f0(cA.invested)} million and $${f0(cS2.invested)} million.`,
        `What is left, $40 − $${f0(cA.invested)} − $${f0(cS2.invested)} = $${f0(40 - cA.invested - cS2.invested)} million, would be shared by the common and the Seed shares if Seed converts: $${f0(40 - cA.invested - cS2.invested)} million ÷ ${f0(common + cS.shares)} million = $${f2(e40.commonPerShare)} a share, above Seed’s $${f2(rs.price)}. So Seed converts and receives ${f0(cS.shares)} × $${f2(e40.commonPerShare)} = $${f2(pay(e40, 'Seed'))} million; the common gets $${f2(e40.common)} million.`,
        `Check the choices are stable: the Series A would get only ${f0(cA.shares)} × ($${f0(40 - cS2.invested)} ÷ ${f0(common + cS.shares + cA.shares)}) = $${f2(cA.shares * (40 - cS2.invested) / (common + cS.shares + cA.shares))} million by converting, less than $${f0(cA.invested)} million; Seed II would get ${f0(cS2.shares)} × ($${f0(40 - cA.invested)} ÷ ${f0(common + cS.shares + cS2.shares)}) = $${f2(cS2.shares * (40 - cA.invested) / (common + cS.shares + cS2.shares))} million, less than $${f0(cS2.invested)} million.`,
        `Larkspur IV: ${f1(lkSeed.shares)} Seed shares × $${f2(e40.commonPerShare)} = $${(lkSeed.shares * e40.commonPerShare).toFixed(3)} million; ${f0(lkS2.shares)} of Seed II’s ${f0(cS2.shares)} million shares, so ${pc(lkS2.shares / cS2.shares, 0)}% of $${f0(cS2.invested)} million = $${f2(lkS2.invested)} million; and its $${f0(lkA.invested)} million Series A preference. Total $${m2(lkPay(40))} million.`,
      ],
      answer: `Series A $${f2(pay(e40, 'Series A'))} million, Seed II $${f2(pay(e40, 'Seed II'))} million, Seed $${f2(pay(e40, 'Seed'))} million, common $${f2(e40.common)} million; Larkspur IV $${m2(lkPay(40))} million on $${f2(Bd.larkspurInvested)} million invested.`,
      interpretation: `A sale below the post-money valuation still returns the Series A’s money, and Larkspur IV’s mix of classes earns ${f2(lkPay(40) / Bd.larkspurInvested)}×. The founders’ shares, “worth” $${f2(BB.founders * ra.price)} million at the Series A price, fetch $${f2(BB.founders * e40.commonPerShare)} million.` },
    { level: 'applied', title: 'Is Larkspur III’s record luck or skill?', fictional: true,
      setup: `Larkspur is raising its fifth fund, and Northfield must decide whether to commit. Larkspur III invested $${f0(PL.cost)} million in ${LK.companies.length} companies; they are worth $${f0(PL.total)} million. Its net TVPI to Northfield is ${f2(LM.tvpi)} and its net IRR ${pc(L.irr, 2)}%. Use the power law to judge the record.`,
      steps: [
        `Gross multiple: $${f0(PL.total)} ÷ $${f0(PL.cost)} = ${f2(PL.multiple)}×.`,
        `Top two: $${f0(top[0].value)} + $${f0(top[1].value)} = $${f0(top[0].value + top[1].value)} million, ${pc(PL.topShare)}% of the value. The other ${LK.companies.length - 2}: $${f0(restV)} million on $${f0(restC)} million, ${f2(restV / restC)}×.`,
        `Below cost: ${nBelow} of ${LK.companies.length} (${pc(PL.belowCost)}%), close to Kerr, Nanda and Rhodes-Kropf’s 55% for US start-ups. ${L.failed} failed.`,
        `Against the benchmark: TVPI ${f2(LM.tvpi)} against a top-quartile threshold of ${f2(vb.tvpi.q1)}; IRR ${pc(L.irr, 2)}% between the median (${pc(vb.irr.median)}%) and the top quartile (${pc(vb.irr.q1)}%).`,
        `${top[1].name} is still held and marked at $${f0(top[1].value)} million: ${pc(top[1].value / (PL.total - sum(LK.companies.filter((c) => c.status === 'sold' || c.status === 'failed').map((c) => c.value))))}% of the unrealised value rests on one mark.`,
      ],
      answer: `A top-quartile multiple built on two companies; without them the fund lost money (${f2(restV / restC)}×). One of the two is unrealised.`,
      interpretation: 'That is what a good venture fund usually looks like, so the record neither proves nor disproves skill. Northfield should ask how Larkspur found and backed its two winners (did it lead their rounds and add to them as they grew?), whether its earlier funds also produced outliers, and how Sablewood’s mark was set. Persistent access to the best companies, not a low failure rate, is what to look for.' },
  ],
  demo: [
    { widget: 'vc-exit', intro: 'Choose a sale price for Brewbox and see who is paid what. The chart shows each group’s payout across exit values: watch the classes convert in turn at about $31 million, $41 million and $44 million, and the common shares get nothing below $24 million.' },
    { widget: 'vc-round', intro: 'Change the Series A’s pre-money valuation, the new money and the option-pool top-up. The new investors’ share depends only on the money and the post-money valuation; the top-up comes out of everyone else’s.' },
    { widget: 'vc-power', intro: 'Larkspur Ventures III’s 22 companies, from the largest value to the smallest, against what each cost.' },
  ],
  mistakes: [
    { title: 'Treating the post-money valuation as the value of every share', html: `$${f0(ra.postMoney)} million is ${f0(ra.shares)} million shares × the Series A price, but only the Series A shares carry the Series A’s senior preference. In a $40 million sale the common shares get $${f2(e40.commonPerShare)}, not $${f2(ra.price)}. Value each class from the payout table.` },
    { title: 'Forgetting the option-pool top-up', html: `Dividing the pre-money by the ${f0(sharesBefore(2))} million shares outstanding gives $${f2(npA.price)} a share, not $${f2(ra.price)}. The pool top-up sits in the pre-money share count; the effective pre-money for existing holders is $${f1(effPre)} million.` },
    { title: 'Assuming a sale above the money invested pays the founders', html: `Brewbox’s investors have put in $${f0(Bd.prefStack)} million. Below that, the common shares get nothing; at $${f0(BB.exitValues[2])} million the founders still receive nothing, though the company sold for more than twice the seed round’s $${f1(rs.postMoney)} million post-money valuation.` },
    { title: 'Judging a venture fund by its failure rate', html: `${pc(PL.belowCost, 0)}% of Larkspur III’s companies are below cost, and its TVPI is still top-quartile. In venture investing a high failure rate is normal; what matters is whether the winners are large enough. A fund that avoids failures by backing safe companies may never find an outlier.` },
    { title: 'Using the VC target return and a survival probability together', html: 'The 50–70% target rates already allow for failure. Weighting a VC-method value by a survival probability as well counts the risk twice, as F10 warned.' },
  ],
  application: [
    { p: '<b>The founders’ choice of term sheet.</b> Founders comparing offers look past the headline pre-money: at the pool top-up (which lowers the effective pre-money), the preference (1× non-participating is the founder-friendly norm; participating or 2× preferences take more in modest exits), and the investor’s rights to protection in a down round. A higher valuation with harsher terms can leave founders worse off in every exit below a very good one.' },
    { p: '<b>The venture fund’s portfolio construction.</b> Because a fund’s return depends on a few companies, venture managers make many small first investments and reserve much of the fund for follow-on rounds in the companies that are working, as Larkspur IV did in Brewbox’s Seed II and Series A. Owning enough of an outlier matters more than avoiding failures.' },
    { p: '<b>The limited partner’s due diligence.</b> An endowment cannot diversify away the dispersion between venture managers by owning more companies; it must pick managers. It looks for persistent access to the best companies, the size of the winners rather than the number of losers, and how the unrealised marks were set: a fund marked at its latest round’s post-money valuation inherits the overstatement Gornall and Strebulaev measured.' },
    { case: `The committee supports Brewbox’s Series A: Larkspur IV’s $${f0(lkA.invested)} million keeps its stake near a quarter and is protected by the Series A preference if Brewbox is sold below its post-money value. On Larkspur V it asks the analyst for Larkspur’s earlier funds and how each found its winners. The next lesson turns from equity to the loans that buyout sponsors use to finance their companies: Tern Direct Lending Fund II.` },
  ],
  summary: [
    'Venture capital funds start-ups in stages; each round lasts to the next milestone, and investors keep an option not to invest again. A round priced below the last is a down round.',
    `Price = pre-money ÷ (shares before + pool top-up); post-money = pre-money + new money. Brewbox’s Series A: $${f2(ra.price)} a share, $${f0(ra.postMoney)} million post-money; the ${f0(ta.poolTopUp)} million-option top-up costs the existing holders, not the new investor.`,
    `1× non-participating preferred classes take their money back or convert, whichever pays more; each converts once the common price exceeds the price it paid. Brewbox’s classes convert at about $${f0(thSeed)}, $${f0(thS2)} and $${f0(thA)} million; common gets nothing below $${f0(Bd.prefStack)} million.`,
    'A post-money valuation prices every share as if it had the latest round’s rights, so it overstates the value of common and earlier shares (by 48% on average for the unicorns Gornall and Strebulaev studied).',
    'The VC method discounts a success-case exit value at a high target return to get the post-money valuation and the ownership an investor must buy, grossed up for later dilution.',
    `Venture returns follow a power law: Larkspur III’s two best companies are ${pc(PL.topShare, 0)}% of its value and ${pc(PL.belowCost, 0)}% of its companies are below cost; across US start-ups about 55% lose money and 6% produce about half the gross return.`,
    'Because outcomes hinge on a few outliers, venture funds differ far more from one another than buyout funds; picking managers matters more than owning the asset class.',
  ],
  glossary: [
    { term: 'Staged financing', def: 'Investing in a start-up in a series of rounds, each meant to last until the next milestone, so that investors can decline to invest again if the company falls short.' },
    { term: 'Pre-money valuation', def: 'The value of a company agreed for a financing round before the new money is added; divided by the shares outstanding before the round (including any option-pool top-up), it gives the price per share.' },
    { term: 'Post-money valuation', def: 'The pre-money valuation plus the new money raised in a round: the round’s price per share times all the shares outstanding after it.' },
    { term: 'Option pool', def: 'Shares a company sets aside for stock options for its employees. Investors often require it to be enlarged before a round, so that the dilution falls on the existing holders.' },
    { term: 'Down round', def: 'A financing round priced below the previous round’s price per share.' },
    { term: 'Liquidation preference', def: 'The right of a class of preferred shares to be paid a set amount, usually a multiple of what it invested, before lower-ranking classes and common shares when a company is sold or wound up.' },
    { term: 'Participating preferred', def: 'Preferred shares that receive their liquidation preference and then also share, as if converted, in what remains; non-participating preferred must choose one or the other.' },
    { term: 'Power law', def: 'In venture capital, the pattern in which a small number of investments produce most of a portfolio’s returns while most return little or nothing.' },
  ],
  references: [
    { text: 'Gornall, W. &amp; Strebulaev, I. A. (2020). “Squaring venture capital valuations with reality”. <i>Journal of Financial Economics</i>, 135(1), 120–143 (abstract, RePEc/EconPapers).', url: 'https://econpapers.repec.org/RePEc:eee:jfinec:v:135:y:2020:i:1:p:120-143', checked: '2026-12-19' },
    { text: 'Kerr, W. R., Nanda, R. &amp; Rhodes-Kropf, M. (2014). “Entrepreneurship as Experimentation”. <i>Journal of Economic Perspectives</i>, 28(3), 25–48 (article page, American Economic Association).', url: 'https://www.aeaweb.org/articles?id=10.1257/jep.28.3.25', checked: '2026-12-19' },
    { text: 'Kerr, W. R., Nanda, R. &amp; Rhodes-Kropf, M. (2014). “Entrepreneurship as Experimentation”, full text (Harvard DASH repository; pp. 30 and 34 for the venture outcomes).', url: 'https://dash.harvard.edu/server/api/core/bitstreams/7312037d-c110-6bd4-e053-0100007fdf3b/content', checked: '2026-12-19' },
    { text: 'Harris, R. S., Jenkinson, T. &amp; Kaplan, S. N. (2014). “Private Equity Performance: What Do We Know?” <i>Journal of Finance</i>, 69(5), 1851–1882 (abstract, RePEc/IDEAS).', url: 'https://ideas.repec.org/a/bla/jfinan/v69y2014i5p1851-1882.html', checked: '2026-12-19' },
  ],
  checks: [
    // rounds
    { what: 'Seed price', value: 5.5 / (10 + 1), shown: 0.50 }, { what: 'Seed II price', value: 17 / 17, shown: 1.00 }, { what: 'Series A price', value: 33 / (27 + 3), shown: 1.10 },
    { what: 'Seed new money / II / A', value: 3 + 10 + 11, shown: 3 + 10 + 11 },
    { what: 'Pre-money A', value: 33, shown: 33 }, { what: 'Hartwell', value: 9, shown: 9 }, { what: 'Larkspur A', value: 2, shown: 2 },
    { what: 'Shares before A', value: 10 + 1 + 6 + 10, shown: 27 }, { what: 'Top-up', value: 3, shown: 3 },
    { what: 'New A shares', value: 11 / 1.1, shown: 10.0 }, { what: 'Shares after', value: 27 + 3 + 10, shown: 40 }, { what: 'Post-money', value: 33 + 11, shown: 44 },
    { what: 'Engine post-money', value: ra.postMoney, shown: 44 }, { what: 'Engine price', value: ra.price, shown: 1.10 },
    { what: 'No-pool price', value: 33 / 27, shown: 1.22 }, { what: 'No-pool new shares', value: 11 / (33 / 27), shown: 9 },
    { what: 'No-pool shares', value: 27 + 9, shown: 36 },
    { what: 'No-pool founders', value: 10 / 36 * 100, shown: 27.8, tol: 0.05 }, { what: 'Founders', value: 10 / 40 * 100, shown: 25.0 },
    { what: 'New investors', value: 11 / 44 * 100, shown: 25 }, { what: 'Founders lose', value: (10 / 36 - 10 / 40) * 100, shown: 2.8, tol: 0.05 },
    { what: 'Effective pre', value: 33 - 3 * 1.1, shown: 29.7, tol: 0.05 }, { what: 'Top-up value', value: 3 * 1.1, shown: 3.3, tol: 0.05 },
    { what: 'Seed table: pre/topup/new/shares/post', value: 5.5 + 1 + 3 + 6 + 17 + 8.5, shown: 5.5 + 1.0 + 3.0 + 6.00 + 17.0 + 8.5 },
    { what: 'Seed II table', value: 17 + 0 + 10 + 10 + 27 + 27, shown: 17.0 + 0 + 10.0 + 10.00 + 27.0 + 27.0 },
    { what: 'Series A table', value: 33 + 3 + 11 + 10 + 40 + 44, shown: 33.0 + 3.0 + 11.0 + 10.00 + 40.0 + 44.0 },
    // cap table
    { what: 'Pool shares/own', value: 1 + 3 + (1 + 3) / 40 * 100, shown: 4.00 + 10.0 },
    { what: 'Larkspur seed shares', value: 2.25 / 0.5, shown: 4.50 }, { what: 'Angels', value: 0.75 / 0.5, shown: 1.50 },
    { what: 'Fernhill / Larkspur S2', value: 7 / 1 + 3 / 1, shown: 7.00 + 3.00 },
    { what: 'Hartwell shares', value: 9 / 1.1, shown: 8.18 }, { what: 'Larkspur A shares', value: 2 / 1.1, shown: 1.82 },
    { what: 'Ownerships (seed/angels/fernhill/S2/hartwell/LA)', value: (4.5 + 1.5 + 7 + 3 + 9 / 1.1 + 2 / 1.1) / 40 * 100, shown: 11.3 + 3.8 + 17.5 + 7.5 + 20.5 + 4.5, tol: 0.15 },
    { what: 'Total invested', value: 3 + 10 + 11, shown: 24.00 },
    { what: 'Larkspur invested', value: 2.25 + 3 + 2, shown: 7.25 }, { what: 'Larkspur shares', value: 4.5 + 3 + 2 / 1.1, shown: 9.32 },
    { what: 'Larkspur own', value: (4.5 + 3 + 2 / 1.1) / 40 * 100, shown: 23.3, tol: 0.05 }, { what: 'Larkspur mark', value: (4.5 + 3 + 2 / 1.1) * 1.1, shown: 10.25 },
    // preferences
    { what: 'Pref stack', value: 11 + 10 + 3, shown: 24 }, { what: 'Common', value: 10 + 4, shown: 14 },
    { what: 'Seed threshold', value: 11 + 10 + 20 * 0.5, shown: 31 }, { what: 'Seed II threshold', value: 11 + 30 * 1, shown: 41 }, { what: 'A threshold', value: 40 * 1.1, shown: 44 },
    { what: 'Engine thresholds', value: thSeed + thS2 + thA, shown: 31 + 41 + 44 },
    { what: 'Exit 1', value: pay(ex(1), 'Series A') + lkPay(1), shown: 1.00 + 0.18, tol: 0.006 },
    { what: 'Exit 10', value: pay(ex(10), 'Series A') + lkPay(10), shown: 10.00 + 1.82, tol: 0.006 },
    { what: 'Exit 20 S2 / Seed', value: 9 * 10 / 13 + 9 * 3 / 13, shown: 6.92 + 2.08, tol: 0.006 },
    { what: 'Exit 20 Larkspur', value: 2 + 9 * 10 / 13 * 0.3 + 9 * 3 / 13 * 0.75, shown: 5.63 },
    { what: 'Exit 40 common per share', value: (40 - 21) / 20, shown: 0.95 }, { what: 'Exit 40 seed', value: 6 * 0.95, shown: 5.70 }, { what: 'Exit 40 common', value: 14 * 0.95, shown: 13.30 },
    { what: 'Exit 40 A per share', value: 11 / 10, shown: 1.10 },
    { what: 'Exit 40 Larkspur', value: 4.5 * 0.95 + 3 + 2, shown: 9.28, tol: 0.0051 }, { what: 'Engine Larkspur 40', value: lkPay(40), shown: 9.28, tol: 0.0051 }, { what: 'Larkspur seed at 40', value: 4.5 * 0.95, shown: 4.275, tol: 0.0006 },
    { what: 'Exit 40 all convert', value: 40 / 40, shown: 1.00 },
    { what: 'A if converts at 40', value: 10 * (40 - 10) / 30, shown: 10.00 }, { what: 'S2 if converts at 40', value: 10 * (40 - 11) / 30, shown: 9.67 },
    { what: 'Founders at 40', value: 10 * 0.95, shown: 9.50 }, { what: 'Founders at A price', value: 10 * 1.1, shown: 11.00 },
    { what: 'Larkspur multiple at 40', value: (4.5 * 0.95 + 5) / 7.25, shown: 1.28 },
    { what: 'Exit 60', value: 60 / 40 * (10 + 10 + 6 + 14), shown: 15 + 15 + 9 + 21 },
    { what: 'Exit 60 Larkspur', value: 1.5 * (4.5 + 3 + 2 / 1.1), shown: 13.98 },
    { what: 'Exit 100', value: 2.5 * 40, shown: 25 + 25 + 15 + 35 }, { what: 'Exit 100 Larkspur', value: 2.5 * (4.5 + 3 + 2 / 1.1), shown: 23.30 },
    { what: 'Common per share 60/100', value: 1.5 + 2.5, shown: 4.00 },
    // F10 and Gornall–Strebulaev
    { what: 'F10 value', value: 0.45 * 60 + 0.55 * 1, shown: 27.55 }, { what: 'Pre vs F10', value: (33 / 27.55 - 1) * 100, shown: 20, tol: 0.5 },
    { what: 'Survival/success', value: 45 + 60, shown: 45 + 60 },
    { what: 'GS', value: 135 + 48, shown: 183 },
    { what: 'Series A preference band', value: 11 + 44, shown: ta.newMoney + ta.preMoney + ta.newMoney }, { what: 'F10 failure', value: 1 + 55, shown: BB.ifFails + (1 - BB.survival) * 100 },
    // VC method
    { what: 'Tansy exit', value: 30 * 4, shown: 120 }, { what: 'Tansy post', value: 120 / 1.5 ** 5, shown: 15.80 }, { what: 'Tansy pre', value: 120 / 1.5 ** 5 - 6, shown: 9.80 },
    { what: 'Tansy own', value: 6 / (120 / 1.5 ** 5) * 100, shown: 38.0, tol: 0.05 }, { what: 'Tansy own today', value: 6 / (120 / 1.5 ** 5) / 0.75 * 100, shown: 50.6, tol: 0.05 },
    { what: 'Tansy inputs', value: 6 + 5 + 30 + 4 + 50 + 75 + 1.5, shown: 171.5 },
    { what: 'Damodaran range', value: 50 + 70, shown: 120 },
    // power law
    { what: 'Larkspur cost', value: [18, 22, 15, 12, 16, 14, 14, 12, 18, 10, 15, 13, 12, 14, 10, 16, 9, 15, 13, 11, 17, 18].reduce((s, x) => s + x, 0), shown: 314 },
    { what: 'Larkspur value', value: [420, 260, 45, 38, 40, 30, 14, 10, 20, 9, 16, 12, 0, 2, 0, 3, 0, 1, 0, 0, 2, 0].reduce((s, x) => s + x, 0), shown: 922 },
    { what: 'Gross multiple', value: 922 / 314, shown: 2.94 }, { what: 'Top two', value: (420 + 260) / 922 * 100, shown: 73.8, tol: 0.05 },
    { what: 'Top two value', value: 420 + 260, shown: 680 }, { what: 'Top two costs', value: 18 + 22, shown: 40 },
    { what: 'Rest', value: (922 - 680) / (314 - 40), shown: 0.88 }, { what: 'Rest value / cost', value: (922 - 680) + (314 - 40), shown: 242 + 274 },
    { what: 'Below cost', value: 13 / 22 * 100, shown: 59.1, tol: 0.05 }, { what: 'Below cost n', value: 13, shown: 13 }, { what: 'Failed', value: 10, shown: 10 }, { what: 'Near zero', value: 7, shown: 7 },
    { what: 'Engine below-cost', value: PL.belowCost * 22, shown: 13 }, { what: 'Engine near-zero', value: PL.zeroOrNear * 22, shown: 7 },
    { what: 'Over 5x', value: 2 / 22 * 100, shown: 9.1, tol: 0.05 }, { what: 'Seed post-money', value: 5.5 + 3, shown: 8.5 }, { what: 'Twice seed post', value: Number(20 > 2 * 8.5), shown: 1 },
    { what: 'Top share rounded', value: 680 / 922 * 100, shown: 74, tol: 0.5 }, { what: 'Below rounded', value: 13 / 22 * 100, shown: 59, tol: 0.5 },
    { what: 'KNR (sourced figures)', value: 55 + 6 + 50 + 75 + 66, shown: 252 }, { what: 'KNR years', value: 1985 + 2009 + 1986 + 1997 + 2007, shown: 9984 },
    { what: 'Sablewood share of unrealised', value: 260 / (260 + 40 + 30 + 10 + 20 + 9 + 16 + 12) * 100, shown: 65.5, tol: 0.05 },
    // benchmark
    { what: 'Venture quartiles', value: 2.5 + 16 + 9.5 + 2.05 + 88, shown: vb.irr.q3 * 100 + vb.irr.q1 * 100 + vb.irr.median * 100 + vb.tvpi.q1 + vb.funds },
    { what: 'Venture spread', value: 16 - 2.5, shown: 13.5 }, { what: 'Buyout spread', value: 13.5 - 5.5, shown: 8.0 },
    { what: 'Larkspur TVPI', value: LM.tvpi, shown: 2.14 }, { what: 'Larkspur IRR', value: L.irr * 100, shown: 12.07 },
    { what: 'Top-quartile TVPI', value: Number(LM.tvpi > vb.tvpi.q1), shown: 1 }, { what: 'Second-quartile IRR', value: Number(L.irr > vb.irr.median && L.irr < vb.irr.q1), shown: 1 },
    { what: 'Vintage', value: 2018, shown: 2018 },
  ],
};
