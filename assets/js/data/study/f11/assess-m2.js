// assess-m2.js — F11 module 2 test: Private markets (private-equity, venture-capital, private-credit). No hints; full
// solutions shown on review. Thornbury Growth Partners, Harrowgate Cables, Ravensworth Robotics, Kestrel Health, Fenby
// Lending and every figure about them are fictional and introduced here.
import * as AL from '../../../core/alts.js?v=52';

const pc = (x, d = 1) => (x * 100).toFixed(d);
const f2 = (x) => x.toFixed(2);

// Thornbury Growth Partners II: how much rests on the best deal
const TG = [{ name: 'Aster', cost: 60, value: 300 }, { name: 'Birch', cost: 80, value: 120 }, { name: 'Cedar', cost: 50, value: 0 }, { name: 'Damson', cost: 90, value: 135 }, { name: 'Elder', cost: 70, value: 98 }];
const pooled = (ds) => ds.reduce((s, d) => s + d.value, 0) / ds.reduce((s, d) => s + d.cost, 0);
const best = TG.reduce((b, d) => (d.value / d.cost > b.value / b.cost ? d : b));
const rest = TG.filter((d) => d !== best);
const tgAll = pooled(TG), tgRest = pooled(rest), tgRestAvg = rest.reduce((s, d) => s + d.value / d.cost, 0) / rest.length;
// Harrowgate Cables: a buyout’s equity return and where it came from
const HC = { m0: 9, e0: 50, nd0: 270, m1: 9, e1: 70, nd1: 150, years: 5 };
const hcEq0 = HC.m0 * HC.e0 - HC.nd0, hcEq1 = HC.m1 * HC.e1 - HC.nd1;
const hcMoic = hcEq1 / hcEq0, hcIrr = hcMoic ** (1 / HC.years) - 1;
const hcBridge = AL.valueBridge([{ name: 'Harrowgate Cables', ebitda0: HC.e0, ebitda1: HC.e1, multiple0: HC.m0, multiple1: HC.m1, netDebt0: HC.nd0, netDebt1: HC.nd1 }]);
const hcDebtShare = (HC.nd0 - HC.nd1) / (hcEq1 - hcEq0);
// Ravensworth Robotics: the pre-money the existing holders really get
const RR = { shares: 10, pre: 20, money: 5, pool: 2 };
const rrPrice = RR.pre / (RR.shares + RR.pool), rrEffective = RR.shares * rrPrice;
// Kestrel Health: a participating preference in a sale
const KH = { sale: 50, pref: 8, stake: 0.2, founders: 0.6 };
const khInvestor = KH.pref + KH.stake * (KH.sale - KH.pref), khFounders = KH.founders * (KH.sale - KH.pref);
const khNonPart = Math.max(KH.pref, KH.stake * KH.sale);
const khFoundersNonPart = KH.stake * KH.sale >= KH.pref ? KH.founders * KH.sale : KH.founders / (1 - KH.stake) * (KH.sale - KH.pref);
// Fenby Lending: a loan whose floor binds, bought at a discount
const FL = { base: 0.0225, spread: 0.065, floor: 0.03, oid: 2.5, life: 3.5 };
const flN = Math.round(FL.life * 4), flLife = FL.life.toFixed(1);
const flY = AL.loanYield({ ...FL, freq: 4 });
const flNoFloor = AL.loanYield({ ...FL, floor: 0, freq: 4 });
// a break-even default rate
const BE = { yield: 0.10, recovery: 0.55, bills: 0.04 };
const bePd = (BE.yield - BE.bills) / (1 - BE.recovery);

export const items = [
  {
    id: 'f11-m2-1', lesson: 'private-equity', type: 'num', kind: 'numerical',
    prompt: `Thornbury Growth Partners II (fictional) made five investments ($ millions, cost → value today): ${TG.map((d) => `${d.name} ${d.cost} → ${d.value}`).join('; ')}. To see how much the fund depends on its best investment, what is its pooled gross multiple without it (×, 2 decimals)?`,
    answer: Math.round(tgRest * 100) / 100, check: () => (120 + 0 + 135 + 98) / (80 + 50 + 90 + 70), unit: '×', places: 2, tol: 0.005,
    wrong: [
      { value: Math.round(tgAll * 100) / 100, say: 'That is the pooled multiple of all five. Leave out the best deal, Aster, and pool the other four.' },
      { value: Math.round(tgRestAvg * 100) / 100, say: 'That averages the four deals’ multiples. Pooling divides their total value by their total cost, so big deals count for more.' },
    ],
    solution: `The best deal is ${best.name} (${f2(best.value / best.cost)}×). The other four: (${rest.map((d) => d.value).join(' + ')}) ÷ (${rest.map((d) => d.cost).join(' + ')}) = ${rest.reduce((s, d) => s + d.value, 0)} ÷ ${rest.reduce((s, d) => s + d.cost, 0)} = ${f2(tgRest)}×, against ${f2(tgAll)}× for the whole fund. One deal turns a modest fund into a good one: when judging a manager, ask whether such winners are repeatable.`,
  },
  {
    id: 'f11-m2-2', lesson: 'private-equity', type: 'steps', kind: 'applied',
    prompt: `A sponsor bought Harrowgate Cables (fictional) at ${HC.m0}.0 times EBITDA of $${HC.e0} million, with net debt of $${HC.nd0} million. ${HC.years} years later EBITDA is $${HC.e1} million, the company is sold at ${HC.m1}.0 times EBITDA, and net debt has fallen to $${HC.nd1} million. Ignore fees.`,
    steps: [
      { id: 'f11-m2-2a', type: 'num', kind: 'applied', prompt: 'What multiple of its equity does the sponsor receive (×, 2 decimals)?',
        answer: Math.round(hcMoic * 100) / 100, check: () => (9 * 70 - 150) / (9 * 50 - 270), unit: '×', places: 2, tol: 0.005,
        wrong: [{ value: Math.round((HC.m1 * HC.e1) / (HC.m0 * HC.e0) * 100) / 100, say: 'That is the growth in enterprise value. The sponsor owns the equity: enterprise value less net debt.' }] },
      { id: 'f11-m2-2b', type: 'num', kind: 'applied', prompt: 'What gross IRR does that give (% a year, 1 decimal)?',
        answer: Math.round(hcIrr * 1000) / 10, check: () => ((9 * 70 - 150) / (9 * 50 - 270)) ** 0.2 * 100 - 100, unit: '%', places: 1, tol: 0.05,
        wrong: [{ value: Math.round((hcMoic - 1) / HC.years * 1000) / 10, say: 'That divides the gain by five years without compounding. The IRR is the multiple to the power 1/5, less 1.' }] },
      { id: 'f11-m2-2c', type: 'num', kind: 'applied', prompt: 'What share of the equity gain comes from paying down debt (%)?',
        answer: Math.round(hcDebtShare * 1000) / 10, check: () => (270 - 150) / ((9 * 70 - 150) - (9 * 50 - 270)) * 100, unit: '%', places: 1, tol: 0.05,
        wrong: [{ value: Math.round((HC.nd0 - HC.nd1) / hcEq1 * 1000) / 10, say: 'That divides by the exit equity. The bridge splits the gain, exit equity less entry equity.' }] },
    ],
    solution: `Equity in = ${HC.m0} × ${HC.e0} − ${HC.nd0} = $${hcEq0} million; equity out = ${HC.m1} × ${HC.e1} − ${HC.nd1} = $${hcEq1} million: ${f2(hcMoic)}× and an IRR of ${pc(hcIrr)}% a year. The $${hcEq1 - hcEq0} million gain splits into EBITDA growth (${HC.e1 - HC.e0} × ${HC.m0} = $${hcBridge.total.ebitdaGrowth} million), no change in the multiple, and debt paydown ($${hcBridge.total.deleveraging} million, ${pc(hcDebtShare, 0)}%). Debt paydown is paid for by the company’s own cash flow: a real gain to the equity, but one that leverage, not operating skill, delivers.`,
  },
  {
    id: 'f11-m2-3', lesson: 'private-equity', type: 'mc', kind: 'conceptual',
    prompt: 'Buyout funds hold a record amount of dry powder. Why might that worry an LP committing to this year’s funds?',
    options: [
      'Dry powder sits in the funds as idle cash, and that idle cash drags their reported IRRs down for years',
      'It means managers will soon be forced to cut the fees they charge on their investors’ commitments',
      'Funds rushing to invest can bid up entry multiples, lowering later returns',
      'It shows that recent buyout returns have been poor',
    ],
    answer: 2,
    feedback: {
      0: 'Dry powder is commitments not yet called: it stays with the LPs until a deal needs it, so it is not in the funds’ returns.',
      1: 'Fees are set in each fund’s partnership agreement; how much is uncalled across the industry does not change them.',
      3: 'Dry powder is high when fundraising has been strong, usually after good returns, not poor ones.',
    },
    solution: 'Dry powder is committed capital not yet invested. Each fund must invest it within its investment period or give up fees on it, so a large stock across the industry means many buyers for the same companies. Competition pushes up entry multiples, and a buyout bought at a high multiple needs more growth, or a higher exit multiple, to earn the same return.',
  },
  {
    id: 'f11-m2-4', lesson: 'venture-capital', type: 'num', kind: 'numerical',
    prompt: `The founders and early staff of Ravensworth Robotics (fictional) hold ${RR.shares} million shares and options. An investor offers $${RR.money} million at a “$${RR.pre} million pre-money” valuation, on condition that ${RR.pool} million new options for future hires are created and counted in that pre-money. Judged by what the existing ${RR.shares} million shares are worth at the round’s price, what is the effective pre-money valuation ($ millions, 2 decimals)?`,
    answer: Math.round(rrEffective * 100) / 100, check: () => 10 * 20 / 12, unit: '$ million', places: 2, tol: 0.005,
    wrong: [
      { value: RR.pre, say: 'That is the headline pre-money. The new options are inside it, so the existing holders’ shares are worth less than $20 million.' },
      { value: RR.pre + RR.money, say: 'That is the post-money valuation, which includes the new money.' },
    ],
    solution: `The pre-money of $${RR.pre} million is spread over ${RR.shares} + ${RR.pool} = ${RR.shares + RR.pool} million shares, so the price is $${f2(rrPrice)}. The existing ${RR.shares} million are worth ${RR.shares} × ${f2(rrPrice)} = $${f2(rrEffective)} million: the pool top-up moves $${f2(RR.pre - rrEffective)} million of value from the existing holders to future hires before the investor pays anything.`,
  },
  {
    id: 'f11-m2-5', lesson: 'venture-capital', type: 'steps', kind: 'applied',
    prompt: `Kestrel Health (fictional) is sold for $${KH.sale} million. Its only preferred investor paid $${KH.pref} million for ${pc(KH.stake, 0)}% of the shares, with a 1× participating liquidation preference. The founders own ${pc(KH.founders, 0)}% and staff the rest.`,
    steps: [
      { id: 'f11-m2-5a', type: 'num', kind: 'applied', prompt: 'What does the preferred investor receive ($ millions)?',
        answer: Math.round(khInvestor * 100) / 100, check: () => 8 + 0.2 * (50 - 8), unit: '$ million', places: 1, tol: 0.05,
        wrong: [
          { value: KH.stake * KH.sale, say: 'That is what it would get by converting. A participating preference takes its $8 million first and then shares in the rest.' },
          { value: KH.pref + KH.stake * KH.sale, say: 'After the $8 million preference only $42 million is left to share.' },
        ] },
      { id: 'f11-m2-5b', type: 'num', kind: 'applied', prompt: 'What do the founders receive ($ millions)?',
        answer: Math.round(khFounders * 100) / 100, check: () => 0.6 * (50 - 8), unit: '$ million', places: 1, tol: 0.05,
        wrong: [{ value: KH.founders * KH.sale, say: 'The founders share only what is left after the $8 million preference.' }] },
      { id: 'f11-m2-5c', type: 'num', kind: 'applied', prompt: 'How much more would the founders receive if the preference were non-participating ($ millions)?',
        answer: Math.round((khFoundersNonPart - khFounders) * 100) / 100, check: () => 0.6 * 50 - 0.6 * 42, unit: '$ million', places: 1, tol: 0.05,
        wrong: [{ value: KH.pref, say: 'The investor gives up the $8 million it took off the top, but the founders get only their 60% share of it.' }] },
    ],
    solution: `Participating: the investor takes $${KH.pref} million, then ${pc(KH.stake, 0)}% of the remaining $${KH.sale - KH.pref} million, $${f2(khInvestor)} million in all; the founders get ${pc(KH.founders, 0)}% × ${KH.sale - KH.pref} = $${f2(khFounders)} million. Non-participating, the investor would choose the larger of $${KH.pref} million and ${pc(KH.stake, 0)}% × ${KH.sale} = $${f2(KH.stake * KH.sale)} million, so it converts and takes $${f2(khNonPart)} million; the founders would get $${f2(khFoundersNonPart)} million, $${f2(khFoundersNonPart - khFounders)} million more. Participation is a double dip: the preference and the share.`,
  },
  {
    id: 'f11-m2-6', lesson: 'venture-capital', type: 'mc', kind: 'applied',
    prompt: 'A seed fund (fictional) can make 15 investments of $4 million or 40 of $1.5 million, with the same skill at picking companies either way. What does the power law in venture returns suggest?',
    options: [
      'Fifteen larger stakes, since most start-ups at least return their cost',
      'Forty stakes, for a better chance of owning a rare winner',
      'It makes no difference: the expected multiple per company is the same',
      'Fifteen stakes, since a fund’s returns are spread fairly evenly across its companies',
    ],
    answer: 1,
    feedback: {
      0: 'Most start-ups fail or return less than their cost; a fund’s profit comes from a few.',
      2: 'The expected multiple may match, but with a few extreme winners a small portfolio is likely to miss them all and lose money.',
      3: 'Venture returns are highly concentrated: one or two companies often produce most of a fund’s value.',
    },
    solution: 'When a few companies produce most of the value, the median outcome of a small portfolio is poor even if its mean is fine. More, smaller stakes raise the chance of holding an outlier; the cost is less money to follow on in the winners, which is why seed funds keep reserves.',
  },
  {
    id: 'f11-m2-7', lesson: 'private-credit', type: 'num', kind: 'numerical',
    prompt: `Fenby Lending (fictional) buys a loan that pays the base rate plus ${pc(FL.spread, 2)}% quarterly, with a ${pc(FL.floor, 2)}% floor on the base rate. The base rate is ${pc(FL.base, 2)}%. Fenby pays ${100 - FL.oid} for each 100 of face value and expects to be repaid at par in ${flLife} years. What is the loan’s yield to that date (% a year, compounded quarterly, 2 decimals)?`,
    answer: Math.round(flY.yield * 1e4) / 100,
    check: () => { const pv = (y) => { let v = 0; for (let k = 1; k <= 14; k++) v += 9.5 / 4 / (1 + y / 4) ** k; return v + 100 / (1 + y / 4) ** 14; }; let lo = 0, hi = 0.5; for (let i = 0; i < 100; i++) { const m = (lo + hi) / 2; if (pv(m) > 97.5) lo = m; else hi = m; } return lo * 100; },
    unit: '%', places: 2, tol: 0.01,
    wrong: [
      { value: Math.round(flNoFloor.yield * 1e4) / 100, say: `That uses the ${pc(FL.base, 2)}% base rate. The floor lifts the base to ${pc(FL.floor, 2)}%, so the coupon is ${pc(flY.coupon, 2)}%.` },
      { value: Math.round(flY.approx * 1e4) / 100, say: 'That is the shortcut, coupon + discount ÷ life. The exact yield discounts each quarterly coupon and the repayment at par.' },
      { value: Math.round(flY.coupon * 1e4) / 100, say: `That is the coupon. Buying at ${100 - FL.oid} adds the ${FL.oid}-point discount, earned over the ${flLife} years.` },
    ],
    solution: `The floor binds: coupon = max(${pc(FL.base, 2)}%, ${pc(FL.floor, 2)}%) + ${pc(FL.spread, 2)}% = ${pc(flY.coupon, 2)}%, or ${(flY.coupon * 100 / 4).toFixed(3)} a quarter per 100. Over ${flLife} years there are ${flN} quarters, and the yield y solves ${100 - FL.oid} = Σ ${(flY.coupon * 100 / 4).toFixed(3)} ÷ (1 + y/4)<sup>k</sup> + 100 ÷ (1 + y/4)<sup>${flN}</sup>, k = 1…${flN}, giving ${pc(flY.yield, 2)}% (${pc(flY.effective, 2)}% compounded once a year). The shortcut gives ${pc(flY.approx, 2)}%: it ignores that the discount is earned only at the end.`,
  },
  {
    id: 'f11-m2-8', lesson: 'private-credit', type: 'num', kind: 'applied',
    prompt: `A portfolio of direct loans (fictional) yields ${pc(BE.yield)}% a year, and defaulted loans are expected to recover ${pc(BE.recovery, 0)}% of face value. Treasury bills pay ${pc(BE.bills)}%. At what default rate a year would the loans earn no more than bills (%, 2 decimals)?`,
    answer: Math.round(bePd * 1e4) / 100, check: () => (10 - 4) / (1 - 0.55), unit: '%', places: 2, tol: 0.01,
    wrong: [
      { value: Math.round((BE.yield - BE.bills) / BE.recovery * 1e4) / 100, say: 'That divides by the recovery rate. Each default costs the loss given default, 1 − 55% = 45% of face value.' },
      { value: Math.round((BE.yield - BE.bills) * 1e4) / 100, say: 'That assumes defaulted loans recover nothing. They recover 55%, so it takes more defaults to wipe out the spread.' },
    ],
    solution: `Expected loss = default rate × (1 − recovery) = PD × ${f2(1 - BE.recovery)}. The loans match bills when ${pc(BE.yield)}% − 0.45 × PD = ${pc(BE.bills)}%, so PD = ${pc(BE.yield - BE.bills)}% ÷ 0.45 = ${pc(bePd, 2)}% a year, several times a typical cycle’s default rate. The margin of safety depends heavily on the recovery assumption: at 33% recovery the break-even falls to ${pc((BE.yield - BE.bills) / 0.67, 2)}%.`,
  },
  {
    id: 'f11-m2-9', lesson: 'private-credit', type: 'mc', kind: 'conceptual',
    prompt: 'What is a unitranche loan?',
    options: [
      'A loan arranged by banks and sold in pieces to many investors who trade it',
      'A loan whose interest is paid by adding to the amount owed rather than in cash',
      'A single loan combining senior and junior debt at one blended rate, usually from one direct lender',
      'A loan secured only on the borrower’s receivables',
    ],
    answer: 2,
    feedback: {
      0: 'That describes a broadly syndicated loan.',
      1: 'That is payment in kind (PIK) interest.',
      3: 'That is asset-based lending, secured on a pool of receivables.',
    },
    solution: 'A unitranche replaces a senior loan and a junior (second-lien or mezzanine) loan with one facility at a blended rate. The borrower deals with one lender and one set of documents, which speeds up the deal; direct lenders made it a standard way to finance mid-sized buyouts.',
  },
  {
    id: 'f11-m2-10', lesson: 'private-credit', type: 'multi', kind: 'conceptual',
    prompt: 'Which of these make a direct-lending fund riskier for its investors? Select all that apply.',
    options: [
      'Borrowing at the fund level against its loans',
      'Loans with only incurrence covenants, none tested every quarter',
      'A senior secured position, first in line for the borrower’s assets',
      'Lending at 7 times the borrowers’ EBITDA rather than 4 times',
      'Sixty loans, none above 3% of the fund, rather than fifteen',
      'A floor on the base rate in each loan',
    ],
    answer: [0, 1, 3],
    feedback: {
      2: 'Seniority and security raise what the lender recovers if a borrower defaults: they lower the risk.',
      4: 'More, smaller loans diversify the defaults; concentration is the risk.',
      5: 'A floor protects the lender’s income when base rates fall.',
    },
    solution: 'Fund leverage magnifies losses as well as returns; covenant-lite loans give the lender no quarterly test, so it learns of trouble only when the borrower is close to default; and higher leverage at the borrower leaves less cushion before the loan is impaired. Seniority, diversification and floors protect the lender.',
  },
  {
    id: 'f11-m2-11', lesson: 'venture-capital', type: 'classify', kind: 'conceptual',
    prompt: 'Does each term-sheet clause shift value toward the new investor, or toward the founders and earlier shareholders (compared with the usual alternative)?',
    items: [
      'A 1× participating liquidation preference',
      'A preference capped at 1× non-participating, rather than 2×',
      'The new class ranks equally with the earlier preferred classes, rather than ahead of them',
      'The new class ranks ahead of the earlier preferred classes in a sale',
      'An option-pool top-up counted in the pre-money valuation',
      'An option-pool top-up counted after the new money, so the investor shares the dilution',
    ],
    categories: ['Toward the new investor', 'Toward the founders and earlier shareholders'],
    answer: [0, 1, 1, 0, 0, 1],
    feedback: {
      0: 'Participation pays the investor its money back and a share of the rest: value moves to the investor.',
      3: 'Seniority pays the new investor’s preference first in a sale below the post-money value, at the expense of the earlier classes.',
      4: 'Options counted in the pre-money dilute only the existing holders.',
    },
    solution: 'Participating and multiple preferences, seniority over earlier classes and pre-money pool top-ups each move value from the founders and earlier shareholders to the new investor; the milder alternatives (a 1× non-participating preference, ranking equally, a pool the investor shares) leave more with them. A headline valuation means little without these terms.',
  },
];
