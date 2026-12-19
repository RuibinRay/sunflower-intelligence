// venture-capital.ex.js — F11 · Venture capital: widgets, practice and the knowledge check (answer keys live here).
// Figures from case.js (BREWBOX, LARKSPUR, DERIVED) and core/alts.js; every num item's `check` recomputes its answer.
// Other start-ups and funds in the prompts are fictional and defined there.
import { BREWBOX, LARKSPUR, DERIVED as D } from './case.js?v=49';
import * as AL from '../../../core/alts.js?v=49';

const f0 = (x) => x.toLocaleString('en-US', { maximumFractionDigits: 0 });
const f1 = (x) => x.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const f2 = (x) => x.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const pc = (x, d = 1) => (x * 100).toFixed(d);
const r2 = (x) => Math.round(x * 100) / 100;

const Bd = D.brewbox, cls = Bd.classes, common = Bd.common, fin = Bd.cap.final;
const lk = (cl) => fin.holders.find((h) => h.name === 'Larkspur Ventures IV' && h.class === cl).shares;
const share = (n) => cls.find((c) => c.name === n);
const lkPayAt = (r) => ['Seed', 'Seed II', 'Series A'].reduce((s, n) => s + (lk(n) / share(n).shares) * r.classes.find((c) => c.name === n).payout, 0);
const PL = D.larkspur.power;

export const widgets = {
  'vc-exit': {
    type: 'formula', title: 'Brewbox sold: who gets what',
    intro: `Brewbox after its Series A (fictional): Series A $${f0(share('Series A').invested)}m (senior), Seed II $${f0(share('Seed II').invested)}m and Seed $${f0(share('Seed').invested)}m (equal), all 1× non-participating, and ${f0(common)} million common shares held by the founders and the option pool. Each class takes its preference or converts, whichever pays it more.`,
    inputs: [{ id: 'v', label: 'Sale price ($ millions)', min: 0, max: 120, step: 1, value: 40, fmt: 'num' }],
    compute: (v) => {
      const r = AL.exitWaterfall({ exitValue: v.v, classes: cls, common });
      const row = (n) => { const c = r.classes.find((x) => x.name === n); return [`${n} (${c.converts ? 'converts' : 'takes its preference'})`, `$${f2(c.payout)}m`]; };
      const grid = Array.from({ length: 13 }, (_, i) => i * 10);
      const at = grid.map((x) => AL.exitWaterfall({ exitValue: x, classes: cls, common }));
      return {
        headline: { label: 'Larkspur Ventures IV receives', value: `$${f2(Math.round(lkPayAt(r) * 100 + 1e-6) / 100)}m on $${f2(Bd.larkspurInvested)}m invested` },
        rows: [row('Series A'), row('Seed II'), row('Seed'), ['Common (founders and pool)', `$${f2(r.common)}m ($${f2(r.commonPerShare)} a share)`], ['Founders’ 10 million shares', `$${f2(10 * r.commonPerShare)}m`]],
        note: v.v < Bd.prefStack ? `Below the $${f0(Bd.prefStack)} million of preferences the common shares get nothing: the founders and employees are paid only after the investors have their money back.`
          : v.v < Bd.postMoney ? `Between $${f0(Bd.prefStack)} million and the $${f0(Bd.postMoney)} million post-money valuation, the junior classes convert one by one while the Series A keeps its preference: its shares are worth more than the common shares.`
            : 'Above the post-money valuation every class converts and all shares are paid the same: only here is the post-money price a fair value of every share.',
        chart: { kind: 'line', x: { label: 'Sale price ($ millions)', values: grid },
          series: [{ name: 'Series A', values: at.map((x) => r2(x.classes[0].payout)) }, { name: 'Seed and Seed II', values: at.map((x) => r2(x.classes[1].payout + x.classes[2].payout)) }, { name: 'Common', values: at.map((x) => r2(x.common)) }],
          y: { label: '$ millions', format: 'num' } },
      };
    },
  },
  'vc-round': {
    type: 'formula', title: 'Pricing Brewbox’s Series A',
    intro: 'Brewbox has 27 million shares before its Series A (founders 10, option pool 1, Seed 6, Seed II 10; fictional). Hartwell and Larkspur IV split the new money 9 : 2, as in the term sheet.',
    inputs: [
      { id: 'pre', label: 'Pre-money valuation ($ millions)', min: 20, max: 50, step: 1, value: 33, fmt: 'num' },
      { id: 'money', label: 'New money ($ millions)', min: 5, max: 20, step: 0.5, value: 11, fmt: 'num' },
      { id: 'pool', label: 'Option-pool top-up (million shares)', min: 0, max: 6, step: 0.5, value: 3, fmt: 'num' },
    ],
    compute: (v) => {
      const rounds = BREWBOX.rounds.map((r, i) => (i === 2 ? { ...r, preMoney: v.pre, newMoney: v.money, poolTopUp: v.pool, investors: [{ name: 'Hartwell Growth Partners', amount: v.money * 9 / 11 }, { name: 'Larkspur Ventures IV', amount: v.money * 2 / 11 }] } : r));
      const ct = AL.capTable({ holders: [{ name: 'Founders', shares: BREWBOX.founders }], rounds }), a = ct.rounds[2];
      const own = (n) => ct.final.holders.filter((h) => h.name === n).reduce((s, h) => s + h.ownership, 0);
      const groups = [['Founders', own('Founders')], ['Option pool', own('Option pool')], ['Larkspur IV', own('Larkspur Ventures IV')], ['Fernhill', own('Fernhill Ventures')], ['Angels', own('Angel investors')], ['Hartwell', own('Hartwell Growth Partners')]];
      return {
        headline: { label: 'Price per share', value: `$${f2(a.price)}` },
        rows: [
          ['Post-money valuation', `$${f1(a.postMoney)}m`],
          ['New shares issued', `${f2(a.newShares)} million`],
          ['New investors’ share', `${pc(v.money / a.postMoney)}%`],
          ['Founders’ share', `${pc(own('Founders'))}%`],
          ['Effective pre-money for existing holders', `$${f1(v.pre - v.pool * a.price)}m`],
          ['Price against Seed II’s $1.00', a.price < 1 ? `down round (${pc(a.price - 1)}%)` : `up ${pc(a.price - 1)}%`],
        ],
        note: a.price < 1 ? 'Below the Seed II price: a down round. Earlier investors are diluted more, and any anti-dilution terms would hand them extra shares at the founders’ expense.'
          : 'The new investors’ share is the new money ÷ the post-money valuation, whatever the top-up. A bigger top-up lowers the price and takes the extra options out of the existing holders’ stakes.',
        chart: { kind: 'bar', x: { label: 'Holder', values: groups.map((g) => g[0]) }, series: [{ name: 'Ownership after the round (%)', values: groups.map((g) => Math.round(g[1] * 1000) / 10) }], y: { label: 'Ownership (%)', format: 'num' } },
      };
    },
  },
  'vc-power': {
    type: 'chart', kind: 'bar', title: 'Larkspur Ventures III: value and cost of each company',
    x: { label: 'Company', values: PL.rows.map((r) => r.name) },
    series: [{ name: 'Value now ($m)', values: PL.rows.map((r) => r.value) }, { name: 'Cost ($m)', values: PL.rows.map((r) => r.cost) }],
    y: { label: '$ millions', format: 'money' },
    note: `Fictional. Sold companies at their sale proceeds, held ones at Larkspur’s 30 June 2029 marks. The first two bars are ${pc(PL.topShare)}% of the $${f0(PL.total)} million total.`,
  },
};

export const guided = [
  {
    id: 'f11-vc-g1', type: 'num', kind: 'numerical',
    prompt: 'A start-up (fictional) has 8 million shares outstanding, options included. Its Series A term sheet sets a $12 million pre-money valuation and requires 2 million new options to be added to the pool before the round. What is the price per share ($)?',
    answer: 1.2, check: () => 12 / (8 + 2), unit: '$', places: 2, tol: 0.005,
    wrong: [{ value: 1.5, say: 'That ignores the pool top-up. The new options are counted in the pre-money share count: 12 ÷ (8 + 2).' }],
    hints: ['Price = pre-money ÷ shares before the round, including the top-up.'],
    solution: 'Price = $12m ÷ (8m + 2m) = $1.20 a share.',
  },
  {
    id: 'f11-vc-g2', type: 'steps', kind: 'numerical',
    prompt: 'Same start-up: $12 million pre-money, 8 million shares (6 million held by the founders), a 2 million-share pool top-up, and $4 million of new money at $1.20 a share.',
    steps: [
      { id: 'f11-vc-g2a', type: 'num', kind: 'numerical', prompt: 'How many new shares does the investor receive (millions, 2 decimals)?', answer: 3.33, check: () => 4 / 1.2, unit: 'million', places: 2, tol: 0.005, hints: ['New money ÷ price.'] },
      { id: 'f11-vc-g2b', type: 'num', kind: 'numerical', prompt: 'What is the post-money valuation ($ millions)?', answer: 16, check: () => 1.2 * (8 + 2 + 4 / 1.2), unit: '$m', places: 1, tol: 0.05, wrong: [{ value: 13.6, say: 'That leaves out the 2 million new options; the post-money prices every share after the round, pool included.' }], hints: ['Pre-money + new money, or price × all shares after the round.'] },
      { id: 'f11-vc-g2c', type: 'num', kind: 'numerical', prompt: 'What share of the company do the founders own after the round (%)?', answer: 45, check: () => 6 / (8 + 2 + 4 / 1.2) * 100, unit: '%', places: 1, tol: 0.05, wrong: [{ value: 52.9, say: 'That leaves out the pool top-up from the shares outstanding. Divide by all 13.33 million shares.' }, { value: 75, say: 'That is their share before the round.' }], hints: ['6 ÷ shares after the round.'] },
    ],
    solution: 'New shares 4 ÷ 1.20 = 3.33m; shares after 8 + 2 + 3.33 = 13.33m; post-money 13.33 × 1.20 = $16m (= 12 + 4). Founders 6 ÷ 13.33 = 45.0%. The investor owns 4 ÷ 16 = 25%.',
  },
  {
    id: 'f11-vc-g3', type: 'steps', kind: 'numerical',
    prompt: 'A Series A investor (fictional) put in $10 million for 25% of a company, with a 1× non-participating liquidation preference; it is the only preferred class.',
    steps: [
      { id: 'f11-vc-g3a', type: 'num', kind: 'numerical', prompt: 'The company is sold for $30 million. What does the investor receive ($ millions)?', answer: 10, check: () => Math.max(10, 0.25 * 30), unit: '$m', places: 1, tol: 0.05, wrong: [{ value: 7.5, say: 'Converting would give 25% × 30 = $7.5m, but the preference pays $10m: it takes the preference.' }], hints: ['Compare the preference with 25% of the sale price.'] },
      { id: 'f11-vc-g3b', type: 'num', kind: 'numerical', prompt: 'And if it is sold for $60 million?', answer: 15, check: () => Math.max(10, 0.25 * 60), unit: '$m', places: 1, tol: 0.05, wrong: [{ value: 10, say: 'At $60m converting pays 25% × 60 = $15m, more than the $10m preference.' }, { value: 22.5, say: 'That is a participating preference (10 + 25% × 50). Non-participating means one or the other.' }], hints: ['Same comparison.'] },
      { id: 'f11-vc-g3c', type: 'num', kind: 'numerical', prompt: 'Above what sale price does it convert ($ millions)?', answer: 40, check: () => 10 / 0.25, unit: '$m', places: 0, tol: 0.5, hints: ['25% × V = 10.'] },
    ],
    solution: 'At $30m: preference $10m beats 25% × 30 = $7.5m. At $60m: converting gives $15m. It converts when 25% × V > 10, i.e. above V = $40m, which is its post-money valuation.',
  },
  {
    id: 'f11-vc-g4', type: 'num', kind: 'numerical',
    prompt: 'A venture investor (fictional) expects a start-up to have $25 million of revenue in six years if it succeeds, and to sell then for 5 times revenue. Its target return is 60% a year and it will invest $2 million. What ownership must it hold at exit (%, 1 decimal)?',
    answer: 26.8, check: () => 2 / (25 * 5 / 1.6 ** 6) * 100, unit: '%', places: 1, tol: 0.05,
    wrong: [{ value: 1.6, say: 'That divides by the undiscounted exit value. The post-money is the exit value discounted at the target return: 125 ÷ 1.6⁶.' }, { value: 36.7, say: 'That divides by the pre-money valuation. Ownership = investment ÷ post-money.' }],
    hints: ['Exit value 25 × 5 = 125; post-money = 125 ÷ 1.6⁶.', 'Ownership = 2 ÷ post-money.'],
    solution: 'Exit value $125m. Post-money = 125 ÷ 1.6⁶ = 125 ÷ 16.78 = $7.45m (pre-money $5.45m). Ownership at exit = 2 ÷ 7.45 = 26.8%.',
  },
];

export const independent = [
  {
    id: 'f11-vc-i1', type: 'num', kind: 'numerical',
    prompt: 'Brewbox has 27 million shares before its Series A, at a $33 million pre-money valuation. If the term sheet had no option-pool top-up, what would the price per share be ($, 2 decimals)?',
    answer: 1.22, check: () => 33 / 27, unit: '$', places: 2, tol: 0.005,
    wrong: [{ value: 1.1, say: 'That is the price with the 3 million-share top-up. Without it, divide by 27 million.' }],
    solution: '$33m ÷ 27m = $1.22 a share, against $1.10 with the top-up. The new investors buy 25% either way; the top-up is paid for by the existing holders.',
  },
  {
    id: 'f11-vc-i2', type: 'num', kind: 'numerical',
    prompt: 'Brewbox is sold for $40 million after its Series A. The Series A ($11 million, 10 million shares) and Seed II ($10 million, 10 million shares) take their 1× preferences; the Seed class (6 million shares) converts and shares what is left with the 14 million common shares. Larkspur Ventures IV owns 4.5 million Seed shares, 3 million Seed II shares and $2 million of the Series A. What does it receive ($ millions, 2 decimals)?',
    answer: 9.275, check: () => 4.5 * (40 - 11 - 10) / (6 + 14) + 10 * 3 / 10 + 2, unit: '$m', places: 2, tol: 0.006,
    wrong: [{ value: 7.25, say: 'That is what Larkspur invested. Work out each class’s payout: the converted Seed shares get (40 − 21) ÷ 20 = $0.95 each.' }, { value: 10.25, say: 'That values every share at the $1.10 Series A price. In a $40m sale the common and Seed shares get $0.95.' }],
    solution: 'Left after the preferences: 40 − 11 − 10 = $19m over 6 + 14 = 20m shares, $0.95 a share. Larkspur: 4.5 × 0.95 = $4.275m (Seed) + 3/10 × $10m = $3m (Seed II) + $2m (Series A) = $9.28m.',
  },
  {
    id: 'f11-vc-i3', type: 'mc', kind: 'conceptual',
    prompt: 'Gornall and Strebulaev found that US unicorns’ post-money valuations were on average about half again their fair value. What is the main reason?',
    options: ['They price every share as if it had the newest shares’ rights', 'Venture investors inflate valuations so that they can charge higher fees', 'Unicorns overstate their revenue in the decks they show investors', 'Post-money valuations leave out the new money raised in the round'],
    answer: 0,
    feedback: { 1: 'The overstatement comes from the arithmetic of the headline valuation, not from misconduct.', 2: 'The valuation model they used takes the round terms as given; nothing turns on reported revenue.', 3: 'The post-money includes the new money by definition.' },
    solution: 'A post-money valuation multiplies the newest preferred share’s price by every share. The newest shares usually carry senior preferences and other protections that common and earlier shares lack, so those shares are worth less: fair value is below the headline.',
  },
  {
    id: 'f11-vc-i4', type: 'num', kind: 'numerical',
    prompt: 'Larkspur Ventures III invested $314 million in 22 companies, now worth $922 million. Its two best, Quillfeather ($18 million cost, $420 million value) and Sablewood ($22 million, $260 million), are excluded. What is the gross multiple of the other twenty (×, 2 decimals)?',
    answer: 0.88, check: () => (922 - 420 - 260) / (314 - 18 - 22), unit: '×', places: 2, tol: 0.005,
    wrong: [{ value: 0.77, say: 'Take the two companies’ costs out of the denominator too: 242 ÷ 274.' }, { value: 2.94, say: 'That is the whole fund. Remove the two outliers from both value and cost.' }],
    solution: 'Value 922 − 680 = $242m; cost 314 − 40 = $274m; 242 ÷ 274 = 0.88×. Without its two outliers the fund lost money.',
  },
  {
    id: 'f11-vc-i5', type: 'order', kind: 'conceptual',
    prompt: 'Put a typical venture-backed company’s financing in order, earliest first.',
    items: ['Seed round from angels or a seed fund', 'Series A to show the business can grow', 'Series B and later rounds to scale', 'Growth round from late-stage investors', 'Sale to another company or a stock-market listing'],
    solution: 'Seed, Series A, Series B and later, growth, then the exit (sale or listing). Each round is meant to fund the company to the next milestone.',
  },
  {
    id: 'f11-vc-i6', type: 'mc', kind: 'applied',
    prompt: 'Brewbox’s founders receive a rival term sheet (fictional): $36 million pre-money, but with a 1× participating preference on the $11 million. For a sale around $40 million, how do the two offers compare for the founders?',
    options: ['The rival is better: its pre-money is $3 million higher', 'They are the same, because both raise $11 million', 'The rival is likely worse: participation takes more in modest sales', 'The rival is better: participating shares rank below non-participating ones'],
    answer: 2,
    feedback: { 0: 'The headline pre-money ignores the terms: a participating investor gets its $11m back and a share of the rest.', 1: 'The amount raised is the same, but what each investor takes in a sale is not.', 3: 'Participation is about sharing in the remainder, not ranking; participating shares are not junior.' },
    solution: 'With participation the new investor takes its $11m first and then its percentage of what is left, so in a $40m sale far less reaches the common shares. A higher pre-money with harsher terms can leave founders worse off in every exit below a very good one.',
  },
];

export const check = [
  {
    id: 'f11-vc-k1', type: 'mc', kind: 'conceptual',
    prompt: 'A term sheet requires the option pool to be topped up before the round, so the new options sit in the pre-money share count. Who bears the dilution from the new options?',
    options: ['The new investor alone', 'The holders before the round', 'All holders after the round, pro rata', 'The employees who receive the options'],
    answer: 1,
    feedback: { 0: 'The new investor still buys new money ÷ post-money of the company, whatever the top-up.', 2: 'That would be true of a top-up after the round; before it, the top-up lowers the price per share instead.', 3: 'Employees receive the options; they do not bear dilution from them.' },
    solution: 'The top-up lowers the price per share (the pre-money is divided by more shares), so the new investor gets more shares for its money and still owns new money ÷ post-money. The extra options come out of the stakes of the founders and earlier investors.',
  },
  {
    id: 'f11-vc-k2', type: 'num', kind: 'numerical',
    prompt: 'A start-up’s last round was priced at $2.00 a share. Its new round values it at $30 million pre-money on 20 million shares. By what percentage has the price per share changed (%)? (Enter a fall as a negative number.)',
    answer: -25, check: () => (30 / 20 / 2 - 1) * 100, unit: '%', places: 1, tol: 0.05,
    wrong: [{ value: 25, say: 'The price fell from $2.00 to $1.50: a down round. Enter it as −25.' }, { value: -33.3, say: 'Measure the change against the old price: (1.50 − 2.00) ÷ 2.00.' }],
    solution: 'New price $30m ÷ 20m = $1.50; (1.50 − 2.00) ÷ 2.00 = −25%: a down round.',
  },
  {
    id: 'f11-vc-k3', type: 'num', kind: 'numerical',
    prompt: 'Brewbox is sold for $20 million. The Series A ($11 million) is paid first. Seed II ($10 million invested) and Seed ($3 million invested) rank equally and share what is left in proportion to the amounts they invested; neither converts. What does the Seed class receive ($ millions, 2 decimals)?',
    answer: 2.08, check: () => (20 - 11) * 3 / (10 + 3), unit: '$m', places: 2, tol: 0.01,
    wrong: [{ value: 3, say: 'There is not enough left for both preferences in full: $9m against $13m, so they share pro rata.' }, { value: 3.38, say: 'They share in proportion to their preferences ($10m and $3m), not their shares (10m and 6m).' }],
    solution: 'Left after the Series A: 20 − 11 = $9m, against $13m of Seed II and Seed preferences. Seed gets 3/13 × 9 = $2.08m; Seed II $6.92m; common nothing.',
  },
  {
    id: 'f11-vc-k4', type: 'mc', kind: 'applied',
    prompt: 'Two of Larkspur III’s 22 companies produced about three-quarters of its value. What should Northfield take from this when choosing venture managers?',
    options: ['Prefer managers with the fewest failed companies', 'Spread its venture money across many managers to own the outliers', 'Treat the result as luck and choose managers by fees alone', 'Look for managers with persistent access to the best companies'],
    answer: 3,
    feedback: { 0: 'A low failure rate is not the goal in venture; a fund that avoids failures may never hold an outlier.', 1: 'Owning many managers pushes the result towards the average fund, which may not beat public markets after fees; it does not secure the outliers.', 2: 'Fees matter, but if outcomes hinge on outliers, the manager’s access to them matters more.' },
    solution: 'Because a few companies decide a fund’s return, what matters is whether a manager repeatedly gets into, and keeps investing in, the companies that become outliers. Failure rates say little; dispersion between managers is wide, so selection is the decision.',
  },
  {
    id: 'f11-vc-k5', type: 'num', kind: 'numerical',
    prompt: 'A seed fund (fictional) puts $2 million into each of 10 companies. Six fail and return nothing; three return their cost. What must the tenth return, as a multiple of its cost, for the fund to make 3 times its money gross (×)?',
    answer: 27, check: () => (3 * 20 - 3 * 2) / 2, unit: '×', places: 0, tol: 0.5,
    wrong: [{ value: 30, say: 'The three that return their cost bring back $6m; the tenth needs $54m, 27 times its $2m.' }, { value: 3, say: 'Three times is the target for the whole fund; one company must make up for the nine that did not grow.' }],
    solution: 'The fund needs 3 × $20m = $60m. Three companies return $6m, so the tenth must return $54m: 27 times its $2m.',
  },
  {
    id: 'f11-vc-k6', type: 'mc', kind: 'conceptual',
    prompt: 'When does a 1× non-participating preferred class convert to common in a sale?',
    options: ['Whenever the sale price is greater than its liquidation preference', 'When the price per common share exceeds the price it paid', 'Only if all the other preferred classes convert first', 'Never: converting gives up its seniority'],
    answer: 1,
    feedback: { 0: 'Brewbox’s Series A ($11m preference) still takes its preference in a $40m sale; it converts only above $44m.', 2: 'Brewbox’s Seed class converts at $40m while the Series A and Seed II do not.', 3: 'Above its conversion point converting pays more, and seniority no longer matters.' },
    solution: 'A class compares its preference with its share of what it would receive as common. For a 1× preference that is the same as asking whether the common price per share exceeds the price the class paid.',
  },
];
