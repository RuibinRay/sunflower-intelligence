// ethics-and-professional-standards.ex.js — F13 · Ethics and professional standards: widgets, practice and the knowledge
// check (answer keys live here). Every ethics key follows from a duty stated in the prompt or taught in the lesson, with the
// facts that trigger it; the person's capacity is always given. Every num item's `check` recomputes its answer by hand.
import { CONDUCT as CO, DERIVED as D } from './case.js?v=51';
import * as N from '../../../core/institutions.js?v=51';

const f0 = (x) => Math.round(x).toLocaleString('en-US');
const BE = CO.beaumont;
const after = (years, load, fee, gross) => N.feeDrag({ amount: BE.amount * (1 - load), years, r: gross, fee }).net;

export const widgets = {
  'es-fees': {
    type: 'formula', title: 'What a sales charge and a yearly fee take',
    intro: `$${f0(BE.amount)} in a fund sold with a charge, against an index fund with no charge and a yearly fee of ${(BE.index.fee * 100).toFixed(2)}% (fictional). Both earn the same return before fees, an assumption that lets you see the cost alone.`,
    inputs: [
      { id: 'load', label: 'Sales charge on the first day', min: 0, max: 0.06, step: 0.0025, value: BE.sold.load, fmt: 'pct' },
      { id: 'fee', label: 'Yearly fee', min: 0, max: 0.02, step: 0.0005, value: BE.sold.fee, fmt: 'pct' },
      { id: 'years', label: 'Years', min: 1, max: 40, step: 1, value: BE.years, fmt: 'int' },
      { id: 'gross', label: 'Return before fees, per year', min: 0, max: 0.1, step: 0.005, value: BE.gross, fmt: 'pct' },
    ],
    compute: (v) => {
      const sold = after(v.years, v.load, v.fee, v.gross), index = after(v.years, 0, BE.index.fee, v.gross), gap = index - sold;
      const noLoad = after(v.years, 0, v.fee, v.gross), xs = [0, 5, 10, 15, 20, 25, 30, 35, 40];
      const signed = (x) => `${x < -0.5 ? '−' : ''}$${f0(Math.abs(x))}`;
      return {
        headline: { label: `Behind the index fund after ${v.years} year${v.years === 1 ? '' : 's'}`, value: signed(gap) },
        rows: [
          ['Charge on the first day', `$${f0(BE.amount * v.load)}`],
          ['Fund sold', `$${f0(sold)}`], ['Index fund', `$${f0(index)}`],
          ['Part of the gap due to the charge', signed(noLoad - sold)], ['Part due to the yearly fee', signed(index - noLoad)],
        ],
        note: gap < -0.5 ? 'With no charge and a fee below the index fund’s, the fund sold comes out ahead.' : 'A charge takes the same share of your money however long you hold. A yearly fee takes more the longer you hold.',
        chart: { kind: 'line', x: { label: 'Years', values: xs },
          series: [{ name: 'Fund sold', values: xs.map((n) => Math.round(after(n, v.load, v.fee, v.gross))) }, { name: 'Index fund', values: xs.map((n) => Math.round(after(n, 0, BE.index.fee, v.gross))) }],
          y: { label: 'Value ($)', format: 'num' } },
      };
    },
  },
};

const CARE = 'Regulation Best Interest’s care obligation (US, as in force in 2026) asks a broker-dealer’s representative for a reasonable basis to believe that a recommendation is in this retail customer’s best interest, given the customer’s profile, including time horizon and need for cash.';

export const guided = [
  {
    id: 'f13-es-g1', type: 'classify', kind: 'conceptual',
    prompt: 'An analyst receives each item below about a listed company (fictional). Classify it, using the lesson’s tests for “material” and “nonpublic”.',
    items: ['The finance chief says privately that tomorrow’s results will show profit at half the company’s forecast', 'Yesterday’s press release, carried by the news wires, says profit will be half the forecast', 'A receptionist mentions that the lobby will be repainted next month', 'At a closed meeting, the company tells 40 analysts that its largest customer has left', 'The annual report on the company’s website lists its ten largest shareholders'],
    categories: ['Material and nonpublic', 'Public', 'Nonpublic but not material'],
    answer: [0, 1, 2, 0, 1],
    feedback: { 0: 'Specific, reliable and sure to matter to investors, and not yet announced.', 1: 'It has reached the market generally.', 2: 'Nobody would trade on it.', 3: 'Forty analysts are not the market. A closed meeting does not make news public.', 4: 'Anyone can read it.' },
    hints: ['Ask two questions in turn: has it reached the market generally? Would a reasonable investor want it before deciding?', 'The number of people told is not the test. Access by the market is.'],
    solution: 'The profit warning and the lost customer are material and nonpublic; the second stays nonpublic even though 40 people heard it. The press release and the annual report are public. The lobby is nonpublic but not material.',
  },
  {
    id: 'f13-es-g2', type: 'steps', kind: 'numerical',
    prompt: 'A customer (fictional) puts $20,000 into a fund with a 5% sales charge and a yearly fee of 1%. An index fund has no charge and a yearly fee of 0.1%. Assume both earn 7% a year before fees for 15 years, with the fee taken at the end of each year.',
    steps: [
      { id: 'f13-es-g2a', type: 'num', kind: 'numerical', prompt: 'How much is invested after the sales charge ($)?', answer: 19_000, check: () => 20_000 * 0.95, unit: '$', places: 0, tol: 1, wrong: [{ value: 1_000, say: 'That is the charge. Take it off the $20,000.' }], hints: ['The charge is 5% of what the customer pays in.'] },
      { id: 'f13-es-g2b', type: 'num', kind: 'numerical', prompt: 'What is the fund worth after 15 years ($, to the nearest dollar)?', answer: Math.round(19_000 * (1.07 * 0.99) ** 15), check: () => { let v = 19_000; for (let i = 0; i < 15; i++) { v *= 1.07; v -= v * 0.01; } return v; }, unit: '$', places: 0, tol: 25, wrong: [{ value: Math.round(20_000 * (1.07 * 0.99) ** 15), say: 'You left out the sales charge: only $19,000 is invested.' }, { value: Math.round(19_000 * 1.07 ** 15), say: 'You left out the yearly fee: each year’s growth is 1.07 × 0.99.' }], hints: ['Each year the money is multiplied by 1.07 × 0.99.', '19,000 × (1.0593)^15.'] },
      { id: 'f13-es-g2c', type: 'num', kind: 'numerical', prompt: 'How much more would the index fund be worth ($, to the nearest dollar)?', answer: Math.round(20_000 * (1.07 * 0.999) ** 15 - 19_000 * (1.07 * 0.99) ** 15), check: () => { let a = 20_000, b = 19_000; for (let i = 0; i < 15; i++) { a = a * 1.07 * 0.999; b = b * 1.07 * 0.99; } return a - b; }, unit: '$', places: 0, tol: 40, wrong: [{ value: 1_000, say: 'That is only the charge on the first day. Add 15 years of the higher fee, and the growth lost on both.' }], hints: ['Work out 20,000 × (1.07 × 0.999)^15 and subtract the previous answer.'] },
    ],
    solution: `Invested: $19,000. Fund: 19,000 × (1.07 × 0.99)^15 = $${f0(19_000 * (1.07 * 0.99) ** 15)}. Index fund: 20,000 × (1.07 × 0.999)^15 = $${f0(20_000 * (1.07 * 0.999) ** 15)}. The gap is $${f0(20_000 * (1.07 * 0.999) ** 15 - 19_000 * (1.07 * 0.99) ** 15)}, many times the $1,000 charge that the customer notices.`,
  },
  {
    id: 'f13-es-g3', type: 'mc', kind: 'applied',
    prompt: 'A US investment adviser (fictional) recommends a fund run by its own parent company. It gives the client, a retail client, a clear written disclosure of the conflict. In the meeting it becomes obvious to the adviser that the client thinks the parent is an unrelated firm. The client signs. Under the SEC’s 2019 interpretation, an adviser must obtain informed consent to a conflict. What follows?',
    options: ['The duty is met, because the disclosure was clear and in writing, and the client then signed it', 'The adviser may not rely on this consent, and should explain again or remove the conflict', 'Nothing, because only broker-dealers must disclose conflicts', 'The recommendation is forbidden, because an adviser may never recommend a related firm’s fund'],
    answer: 1,
    feedback: { 0: 'Consent must be informed. The adviser knows that the client has misunderstood the central fact.', 2: 'An adviser’s duty of loyalty requires full and fair disclosure.', 3: 'A related fund can be recommended with informed consent, if it is in the client’s best interest.' },
    hints: ['Look for the word before “consent”.', 'What does the adviser know about the client’s understanding?'],
    solution: 'Duty: loyalty, which needs informed consent. Trigger: the adviser knows that the client has not understood who owns the fund. A signature does not repair that.',
  },
  {
    id: 'f13-es-g4', type: 'order', kind: 'conceptual',
    prompt: 'Put the lesson’s decision routine in order.',
    items: ['Establish the facts, and what you still need to ask', 'Identify your capacity and the duty that applies', 'List who is affected', 'Set out at least three options', 'Act, or refer the question to compliance or a lawyer', 'Record what you knew, what you did and why'],
    hints: ['You cannot name the duty until you know the facts.', 'The record comes last because it includes what you did.'],
    solution: 'Facts, duty, people, options, act or refer, record. The order matters: choosing an option first makes it tempting to pick the facts that support it.',
  },
];

export const independent = [
  {
    id: 'f13-es-i1', type: 'multi', kind: 'applied',
    prompt: `${CARE} A representative (fictional) recommended a property fund to a retail customer on 1 March. Which facts bear on whether the care obligation was met on that day? Select all that apply.`,
    options: ['The customer had said that the money would be needed for university fees in eight months', 'The fund allowed withdrawals only once a year', 'The fund lost 20% in the following six months', 'The fund charged 4% on entry', 'The customer’s neighbour later made money in the same fund'],
    answer: [0, 1, 3],
    feedback: { 2: 'This came afterwards. The recommendation is judged on what was known, or should have been asked, on 1 March.', 4: 'Another person’s later result says nothing about this customer’s profile.' },
    solution: 'The horizon, the limit on withdrawals and the cost were all facts on 1 March, and all bear on this customer’s best interest. The later loss and the neighbour’s gain are outcomes.',
  },
  {
    id: 'f13-es-i2', type: 'steps', kind: 'numerical',
    prompt: 'In a retail customer’s brokerage account (fictional), the representative recommended every trade. Over the year purchases were $630,000, the average value was $90,000 and trading costs were $7,650.',
    steps: [
      { id: 'f13-es-i2a', type: 'num', kind: 'numerical', prompt: 'What was the turnover (times a year)?', answer: 7, check: () => 630_000 / 90_000, unit: 'times', places: 1, tol: 0.05, wrong: [{ value: 0.14, say: 'You divided the average value by purchases. Turn it round.' }] },
      { id: 'f13-es-i2b', type: 'num', kind: 'numerical', prompt: 'What return did the account need just to cover its trading costs (%, to one decimal)?', answer: 8.5, check: () => 7_650 / 90_000 * 100, unit: '%', places: 1, tol: 0.05, wrong: [{ value: 1.2, say: 'That divides costs by purchases. The return is earned on the average value of the account.' }] },
      { id: 'f13-es-i2c', type: 'mc', kind: 'applied', prompt: 'Each trade, taken alone, could be defended. Which part of Reg BI’s care obligation is most directly in question?', options: ['The part about the whole series: it must not be excessive when taken together', 'The part about whether each product could be in the interest of at least some customers', 'None: a trade that is defensible alone cannot breach the rule as part of a series', 'The written disclosure of the commission'], answer: 0, feedback: { 1: 'That part looks at each product. The prompt says that each trade could be defended.', 2: 'The rule has a part for exactly this case.', 3: 'Disclosure is a separate obligation, not a part of the care obligation.' } },
    ],
    solution: 'Turnover: 630,000 ÷ 90,000 = 7. Break-even return: 7,650 ÷ 90,000 = 8.5%. The third part of the care obligation looks at the series as a whole. The figures do not prove excess by themselves; they show that the representative has something to explain.',
  },
  {
    id: 'f13-es-i3', type: 'classify', kind: 'conceptual',
    prompt: 'What is the ground for each statement: law, a professional code, or conscience? All are set in the United States in 2026, and the people are fictional.',
    items: ['A CFA Institute member lets clients trade before buying the same share personally, citing Standard VI(B)', 'A broker-dealer gives a retail customer written notice of its fees, because Regulation Best Interest requires it', 'An analyst who belongs to no professional body asks not to cover casinos, though no rule forbids it', 'A CFA exam candidate takes their name off a misleading report under Standard I(A), though no law requires it', 'A company’s director does not sell while aware of an unannounced loss, because the director owes a duty to shareholders'],
    categories: ['Law', 'Professional code', 'Conscience'],
    answer: [1, 0, 2, 1, 0],
    feedback: { 0: 'Standard VI(B) belongs to the CFA Institute code, which binds members.', 1: 'Regulation Best Interest is a federal rule.', 2: 'No law or code is involved.', 3: 'The code asks for more than the law here, and it binds exam candidates.', 4: 'Trading while aware, in breach of a duty, is what US insider-trading law forbids.' },
    solution: 'Law: the fee notice and the director. Code: the member and the exam candidate. Conscience: the analyst who will not cover casinos.',
  },
  {
    id: 'f13-es-i4', type: 'num', kind: 'numerical',
    prompt: 'A trader at a broker-dealer (fictional) holds a customer’s order to buy 50,000 shares. The trader first buys 2,000 shares personally and sells them $0.25 higher. The customer pays $0.04 a share more as a result. By how many dollars does the customer’s loss exceed the trader’s gain?',
    answer: 1_500, check: () => 50_000 * 0.04 - 2_000 * 0.25, unit: '$', places: 0, tol: 1,
    wrong: [{ value: 2_000, say: 'That is the customer’s loss. Subtract the trader’s gain.' }, { value: 500, say: 'That is the trader’s gain. The question asks how much larger the customer’s loss is.' }],
    solution: 'Customer: 50,000 × 0.04 = $2,000. Trader: 2,000 × 0.25 = $500. The difference is $1,500. The breach is using nonpublic knowledge of the order; it would be one even if the customer had lost nothing.',
  },
  {
    id: 'f13-es-i5', type: 'mc', kind: 'applied',
    prompt: 'A US company’s director (fictional) signed a written plan in January to sell 1,000 shares at the market price on the first trading day of each month from July. The plan certified, truthfully, that the director knew nothing material that was unannounced and was acting in good faith. The director has followed it and never changed it, and has no other plan. The required waiting period ended in May. In August the director learns of an unannounced loss. On 1 September the plan sells 1,000 shares. How does US law, as in force in 2026, treat the September sale?',
    options: ['It is unlawful, because the director was aware of the loss on 1 September', 'It is lawful only if the shares later rise', 'It is unlawful unless the director tells the broker about the loss first', 'The plan, fixed before the director knew, gives a defence'],
    answer: 3,
    feedback: { 0: 'Awareness is the usual test, but a plan made earlier, in good faith, is a defence to it.', 1: 'The result of a trade does not decide whether it was lawful.', 2: 'Telling the broker would pass on inside information and make things worse.' },
    solution: 'The rule offers a defence when a written plan fixed the trades before the person was aware, was made and followed in good faith, and the waiting period has passed. Every one of those facts is stated. Had the director signed or changed the plan in August, the defence would fail.',
  },
  {
    id: 'f13-es-i6', type: 'short', kind: 'applied',
    prompt: 'On 29 April 2031 Wren Alcott (fictional), an analyst at an SEC-registered investment adviser and a CFA Institute member, is told by a supplier’s sales director that Northline Grocers has agreed a supply contract with Harbourline, to be announced next week. The director says it was told in confidence. The contract is worth about $3.00 a share. Alcott does not know whether the director gains by telling. In about 120 words, advise Alcott: act, wait or report? Name the duty and the facts that trigger it.',
    rubric: ['Shows that the information is material (about $3.00 a share, specific, from a source in a position to know)', 'Shows that it is nonpublic (not yet announced)', 'Names CFA Standard II(A) and why it applies: Alcott is a member', 'Says what to do: no trade, no recommendation, tell compliance and nobody else, keep a dated record', 'Notes that US law also turns on a breach of duty for personal benefit, which Alcott cannot judge, so the matter is referred', 'Does not call anyone guilty'],
    model: 'Report it, and do not trade. The news is material: a specific contract worth about $3.00 a share, from someone in a position to know. It is nonpublic until it is announced. Alcott is a CFA Institute member, so Standard II(A) applies: do not act on it, and do not cause others to. That rules out a personal trade, a trade for clients, a new recommendation and a word to a colleague. US insider-trading law also asks whether the director broke a duty for a personal benefit. Alcott cannot tell, and does not need to decide; compliance can. Alcott should tell compliance today, write a dated note of what was said and by whom, and stop work on both companies’ shares until the contract is public or compliance clears it.',
  },
];

export const check = [
  {
    id: 'f13-es-k1', type: 'mc', kind: 'conceptual',
    prompt: `${CARE} A representative (fictional) recommends a ten-year note that cannot be sold early to a retail customer who has said the money is needed next year. Every cost, risk and conflict is disclosed in writing beforehand. Is the care obligation met?`,
    options: ['Yes, because full written disclosure was given before the sale', 'Yes, provided that the note pays a higher return than a savings account', 'No: the note conflicts with the time horizon the customer stated', 'It cannot be judged until the note matures and the final return is known'],
    answer: 2,
    feedback: { 0: 'Disclosure is a separate obligation. It does not make the product fit the customer.', 1: 'A higher return does not help someone who cannot get the money out when it is needed.', 3: 'The recommendation is judged on the facts known when it was made.' },
    solution: 'Duty: care. Trigger: the customer needs the money in one year and the note locks it up for ten. Disclosure and later results do not change that.',
  },
  {
    id: 'f13-es-k2', type: 'num', kind: 'numerical',
    prompt: 'A customer (fictional) pays $30,000 into a fund with a 4% sales charge. What percentage must the fund rise before the customer is back to $30,000 (%, to two decimals)? Ignore yearly fees.',
    answer: 4.17, check: () => (30_000 / (30_000 - 1_200) - 1) * 100, unit: '%', places: 2, tol: 0.01,
    wrong: [{ value: 4, say: 'The rise is earned on the smaller amount left after the charge, so it must be a little more than 4%.' }, { value: 3.85, say: 'You divided by 1.04. Divide by 1 − 0.04.' }],
    solution: '$28,800 is invested. 30,000 ÷ 28,800 − 1 = 4.17%.',
  },
  {
    id: 'f13-es-k3', type: 'mc', kind: 'applied',
    prompt: 'On a train, a CFA Institute member (fictional) overhears two strangers discuss a company’s unannounced results, which are far worse than forecast. The strangers do not notice, gain nothing, and have no link to the member. No takeover is involved. Under the US rules and the CFA Standards in force in 2026, what do these facts show?',
    options: ['US law’s breach of duty is not shown, but Standard II(A) bars the trade', 'Both allow the trade, because the member did nothing to obtain the information', 'Both forbid the trade for the same reason: any trade on inside information is illegal', 'The Standards allow the trade, because results overheard in public count as public'],
    answer: 0,
    feedback: { 1: 'Standard II(A) turns on what the information is, not on how it was obtained.', 2: 'US law generally needs a breach of duty. Nobody here broke one for a benefit.', 3: 'The market generally has not heard it. A railway carriage is not a public announcement.' },
    solution: 'The information is material and nonpublic. US law generally also needs a breach of duty, with a personal benefit where someone is tipped, and none is shown. Standard II(A) has no such test and binds members, so the member may not trade. The member should tell compliance.',
  },
  {
    id: 'f13-es-k4', type: 'mc', kind: 'applied',
    prompt: 'A broker-dealer (fictional) offers its representatives a holiday for selling the most units of one named fund to retail customers by 30 June. Regulation Best Interest (US, 2026) requires firms to eliminate sales contests based on sales of specific securities within a limited period. What must the firm do?',
    options: ['Tell customers about the contest in writing before each recommendation', 'Extend the contest to the end of the year', 'Cap the value of the holiday and have a manager approve it', 'Stop the contest'],
    answer: 3,
    feedback: { 0: 'Disclosure is enough for some conflicts. For this one the rule says eliminate.', 1: 'It would still be a contest for a specific security within a limited period.', 2: 'That manages the conflict. The rule asks for this kind to be removed.' },
    solution: 'Duty: the conflict of interest obligation. Trigger: a contest, for one named fund, with a deadline. The rule requires it to be eliminated, not only disclosed.',
  },
  {
    id: 'f13-es-k5', type: 'num', kind: 'numerical',
    prompt: 'A brokerage account (fictional) had an average value of $125,000 over the year. The representative recommended every trade; trading costs were $11,250. What return did the account need just to cover those costs (%, to one decimal)?',
    answer: 9, check: () => 100 * 11_250 / 125_000, unit: '%', places: 1, tol: 0.05,
    wrong: [{ value: 11.1, say: 'You divided the average value by the costs. Divide the costs by the average value.' }, { value: 9.9, say: 'You took the costs off the average value first. Divide by the average value itself.' }],
    solution: '11,250 ÷ 125,000 = 9.0%. The customer is behind until the account earns more than that.',
  },
  {
    id: 'f13-es-k6', type: 'mc', kind: 'applied',
    prompt: 'A CFA Institute member (fictional) finds that a team report overstates a fund’s past returns. No law requires the member to report it to a regulator. Standard I(A) says that members must not take part in violations and must dissociate from them. The member’s supervisor has been told and refuses to correct the report. What does the Standard ask of the member next?',
    options: ['Nothing more: telling the supervisor ended the member’s responsibility', 'Step away from the report, for example by having their name removed', 'Publish the correct figures personally on social media', 'Report the supervisor to the SEC, which the Standard makes compulsory'],
    answer: 1,
    feedback: { 0: 'Staying involved with a report known to be misleading can amount to taking part.', 2: 'That could breach duties to the employer and to clients, and the Standard does not ask for it.', 3: 'The Standards do not require a report to the authorities unless the law does. The member may still choose to make one, with advice.' },
    solution: 'Duty: Standard I(A), dissociation. Trigger: the member knows that the report misleads and the supervisor will not correct it. The member should also raise it with compliance and keep a record.',
  },
];
