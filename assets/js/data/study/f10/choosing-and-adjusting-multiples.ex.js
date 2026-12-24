// choosing-and-adjusting-multiples.ex.js — F10 · Choosing and adjusting multiples: widgets, practice and the knowledge
// check (answer keys live here). Figures from case.js (PEERS, DERIVED.peers, MORROW, DEAL) and core/deals.js; companies
// named only in an exercise are fictional and defined in it. Every num item's `check` recomputes.
import { MORROW as M, PEERS, DEAL, DERIVED as D } from './case.js?v=50';
import * as DL from '../../../core/deals.js?v=50';

const R = D.peers.rows, F = D.peers.fit, src = (id) => PEERS.find((p) => p.id === id), row = (id) => R.find((r) => r.id === id);
const MP = row('morrow'), claims = MP.ev - MP.marketCap;
const r2 = (x) => Math.round(x * 100) / 100;
const priceAt = (m) => DL.perShareValue({ equity: m * M.fy2028.ebitda - claims, shares: M.shares, options: M.options }).perShare;

export const widgets = {
  'mu-regression': {
    type: 'regression',
    title: 'Ten fictional coffee and food companies: adjusted EV/EBITDA on expected growth and ROIC (prices 14 May 2029)',
    y: { name: 'EV/EBITDA (×)', values: R.map((r) => r.evEbitda) },
    xs: [{ name: 'Growth 2029–31', values: R.map((r) => r.growth) }, { name: 'ROIC', values: R.map((r) => r.roic) }],
    picked: [0],
    note: 'Growth and ROIC are decimals (0.07 is 7%), so a coefficient of 38.86 on growth means 0.389 turns of EBITDA per percentage point. Ten companies on one day: the t statistics are a rough guide, not proof.',
  },
  'mu-implied': {
    type: 'formula',
    title: 'From a multiple to Morrow & Pike’s share price',
    intro: `Morrow &amp; Pike (fictional): FY2028 EBITDA $${M.fy2028.ebitda.toFixed(1)} million; net debt and other claims $${claims.toFixed(0)} million; ${M.shares} million shares plus options, counted by the treasury-stock method at the price that results.`,
    inputs: [{ id: 'm', label: 'EV/EBITDA multiple', min: 6, max: 15, step: 0.01, value: r2(MP.evEbitda), fmt: 'num', unit: '×' }],
    compute: (v) => {
      const ev = v.m * M.fy2028.ebitda, eq = ev - claims, ps = priceAt(v.m), g = (v.m - F.intercept) / F.slope;
      const ms = Array.from({ length: 19 }, (_, i) => 6 + i * 0.5);
      return {
        headline: { label: 'Value per diluted share', value: `$${ps.toFixed(2)}` },
        rows: [['Enterprise value', `$${ev.toFixed(1)}m`], ['Equity value', `$${eq.toFixed(1)}m`], ['Growth the peer line needs for this multiple', `${(g * 100).toFixed(1)}%`], ['Against the undisturbed $29.00', `${((ps / M.undisturbed.price - 1) * 100).toFixed(1)}%`], [`Against Harbour Street’s $${DEAL.offer.toFixed(2)}`, `${((ps / DEAL.offer - 1) * 100).toFixed(1)}%`]],
        note: `The peer median is ${D.peers.medianEvEbitda.toFixed(2)}×, the growth line predicts ${D.peers.morrowFitted.toFixed(2)}× at 7% growth, and Harbour Street’s offer is ${D.deal.evEbitdaAtOffer.toFixed(2)}×. Around this multiple, one turn of EBITDA is worth about $${(priceAt(v.m + 0.5) - priceAt(v.m - 0.5)).toFixed(2)} a share.`,
        chart: { kind: 'line', x: { label: 'EV/EBITDA (×)', values: ms },
          series: [{ name: 'Value per share ($)', values: ms.map((m) => r2(priceAt(m))) }, { name: 'Undisturbed price', values: ms.map(() => M.undisturbed.price) }, { name: 'Harbour Street’s offer', values: ms.map(() => DEAL.offer) }],
          y: { label: '$ per share', format: 'num' } },
      };
    },
  },
};

// fictional figures for exercises
const LARK = { ev: 600, fyEnd: 6, e2028: 50, e2029: 55 };
const larkCal = DL.harmonise({ fyEnd: LARK.fyEnd, values: { 2028: LARK.e2028, 2029: LARK.e2029 }, year: 2028 });
const OAK = { fy: 80, ytd: 66, prior: 60, ev: 900 };
const oakLtm = DL.ltm({ fy: OAK.fy, ytd: OAK.ytd, ytdPrior: OAK.prior });
const PINE = { ebitda: 200, rent: 30, leases: 180, evWithLeases: 2100 };
const HB = row('harbour'), hbFit = F.predict(src('harbour').growth);
const TI = row('tidewater'), BE = row('bellwether'), FE = row('fernhill');
const TGT = { shares: 50, offer: 24, undisturbed: 19.2, netDebt: 300, ebitda: 140 };
const tgtEv = TGT.offer * TGT.shares + TGT.netDebt;

export const guided = [
  {
    id: 'f10-mu-g1', type: 'steps', kind: 'numerical',
    prompt: `Larkspur Juices (fictional) has a financial year ending in June. Its EBITDA was $${LARK.e2028} million in the year to June 2028 and $${LARK.e2029} million in the year to June 2029, and its enterprise value is $${LARK.ev} million.`,
    steps: [
      { id: 'f10-mu-g1a', type: 'num', kind: 'numerical', prompt: 'What is its calendar 2028 EBITDA ($ millions)?', answer: 52.5, check: () => larkCal, unit: '$m', places: 1, tol: 0.05,
        wrong: [{ value: 50, say: 'That is the year to June 2028 alone. July–December 2028 belong to the year to June 2029.' }, { value: 55, say: 'That is the year to June 2029 alone. January–June 2028 belong to the year to June 2028.' }],
        hints: ['Calendar 2028 has six months in each financial year.', '6/12 × 50 + 6/12 × 55.'] },
      { id: 'f10-mu-g1b', type: 'num', kind: 'numerical', prompt: 'What is its EV/EBITDA on calendar 2028 (×, 2 decimals)?', answer: 11.43, check: () => LARK.ev / larkCal, unit: '×', places: 2, tol: 0.005,
        wrong: [{ value: 10.91, say: 'That divides by the year to June 2029, which ends six months after the peers’ year.' }],
        hints: ['Divide the enterprise value by the calendarised EBITDA.'] },
    ],
    solution: `Calendar 2028 = 0.5 × ${LARK.e2028} + 0.5 × ${LARK.e2029} = $${larkCal.toFixed(1)} million. EV/EBITDA = ${LARK.ev} ÷ ${larkCal.toFixed(1)} = ${(LARK.ev / larkCal).toFixed(2)}×.`,
  },
  {
    id: 'f10-mu-g2', type: 'num', kind: 'numerical',
    prompt: `Oakmere Bakeries (fictional) reported EBITDA of $${OAK.fy} million for 2028. For the nine months to September it reported $${OAK.ytd} million in 2029 and $${OAK.prior} million in 2028. What is its LTM EBITDA to September 2029 ($ millions)?`,
    answer: 86, check: () => oakLtm, unit: '$m', places: 1, tol: 0.05,
    wrong: [{ value: 146, say: 'That adds the nine months to the full year without taking out the same nine months of 2028, which would count them twice.' }, { value: 74, say: 'The signs are reversed: add this year’s nine months and subtract last year’s.' }],
    hints: ['LTM = latest full year + year to date − same period last year.', `${OAK.fy} + ${OAK.ytd} − ${OAK.prior}.`],
    solution: `LTM = ${OAK.fy} + ${OAK.ytd} − ${OAK.prior} = $${oakLtm} million. On an enterprise value of $${OAK.ev} million that is ${(OAK.ev / oakLtm).toFixed(2)}× LTM against ${(OAK.ev / OAK.fy).toFixed(2)}× 2028: the LTM multiple is lower because EBITDA has grown.`,
  },
  {
    id: 'f10-mu-g3', type: 'steps', kind: 'numerical',
    prompt: `Pinecrest Foods (fictional) reports under IFRS 16: EBITDA $${PINE.ebitda} million before $${PINE.rent} million of lease costs, lease liabilities $${PINE.leases} million, and an enterprise value of $${PINE.evWithLeases.toLocaleString('en-US')} million that counts the lease liabilities as debt. Its peers report under US GAAP.`,
    steps: [
      { id: 'f10-mu-g3a', type: 'num', kind: 'numerical', prompt: 'What is its EV/EBITDA as reported (×, 2 decimals)?', answer: 10.5, check: () => PINE.evWithLeases / PINE.ebitda, unit: '×', places: 2, tol: 0.005, hints: ['Enterprise value ÷ EBITDA, both as given.'] },
      { id: 'f10-mu-g3b', type: 'num', kind: 'numerical', prompt: 'What is its EV/EBITDA on the US GAAP basis (×, 2 decimals)?', answer: 11.29, check: () => (PINE.evWithLeases - PINE.leases) / (PINE.ebitda - PINE.rent), unit: '×', places: 2, tol: 0.005,
        wrong: [{ value: 12.35, say: 'You took the lease cost out of EBITDA but left the lease liabilities in enterprise value. Adjust both sides.' }, { value: 9.6, say: 'You took the leases out of enterprise value but left EBITDA before lease costs. Adjust both sides.' }],
        hints: ['Subtract the lease cost from EBITDA and the lease liabilities from enterprise value.', `(${PINE.evWithLeases} − ${PINE.leases}) ÷ (${PINE.ebitda} − ${PINE.rent}).`] },
    ],
    solution: `As reported: ${PINE.evWithLeases} ÷ ${PINE.ebitda} = ${(PINE.evWithLeases / PINE.ebitda).toFixed(2)}×. US GAAP basis: ${PINE.evWithLeases - PINE.leases} ÷ ${PINE.ebitda - PINE.rent} = ${((PINE.evWithLeases - PINE.leases) / (PINE.ebitda - PINE.rent)).toFixed(2)}×. The lease-heavy IFRS reporter looks cheaper than it is until both sides are put on its peers’ basis.`,
  },
  {
    id: 'f10-mu-g4', type: 'steps', kind: 'numerical',
    prompt: `The peer regression is EV/EBITDA = ${F.intercept.toFixed(2)} + ${F.slope.toFixed(2)} × growth. Harbour Street Foods (fictional) has expected growth of ${(src('harbour').growth * 100).toFixed(1)}% and trades at ${HB.evEbitda.toFixed(2)}× adjusted EBITDA.`,
    steps: [
      { id: 'f10-mu-g4a', type: 'num', kind: 'numerical', prompt: 'What multiple does the line predict for Harbour Street (×, 2 decimals)?', answer: 8.94, check: () => F.intercept + F.slope * src('harbour').growth, unit: '×', places: 2, tol: 0.005,
        wrong: [{ value: 201.29, say: 'Growth goes in as a decimal (0.05), not as 5.' }], hints: ['Put g = 0.05 into the line.', `${F.intercept.toFixed(2)} + ${F.slope.toFixed(2)} × 0.05.`] },
      { id: 'f10-mu-g4b', type: 'num', kind: 'numerical', prompt: 'What is its residual, actual minus predicted (turns, 2 decimals; negative if below the line)?', answer: -0.68, check: () => HB.evEbitda - hbFit, unit: '×', places: 2, tol: 0.005,
        wrong: [{ value: 0.68, say: 'That is predicted minus actual. A residual is the actual multiple less the prediction, so a company below the line has a negative residual.' }], hints: ['Residual = actual − predicted.'] },
    ],
    solution: `Predicted: ${F.intercept.toFixed(2)} + ${F.slope.toFixed(2)} × 0.05 = ${hbFit.toFixed(2)}×. Residual: ${HB.evEbitda.toFixed(2)} − ${hbFit.toFixed(2)} = ${(HB.evEbitda - hbFit).toFixed(2)} turns. Harbour Street trades about one standard error (${F.se.toFixed(2)}) below companies growing as fast; its return on capital (${(src('harbour').roic * 100).toFixed(1)}%) is below most peers’, and the next lesson asks whether its mix of businesses is a second reason.`,
  },
];

export const independent = [
  {
    id: 'f10-mu-i1', type: 'num', kind: 'numerical',
    prompt: `Tidewater Beverages (fictional) has an enterprise value of $${TI.ev.toFixed(1)} million. Its reported 2028 EBITDA of $${src('tidewater').ebitda.toFixed(1)} million is after a one-off $${src('tidewater').oneOffs[0].amount.toFixed(1)} million restructuring charge. What is its EV/EBITDA on adjusted EBITDA (×, 2 decimals)?`,
    answer: 10.66, check: () => TI.ev / (src('tidewater').ebitda + src('tidewater').oneOffs[0].amount), unit: '×', places: 2, tol: 0.005,
    wrong: [{ value: 11.51, say: 'That is on reported EBITDA. A one-off charge is added back, which raises EBITDA and lowers the multiple.' }, { value: 12.51, say: 'You subtracted the charge. It reduced EBITDA, so adding it back raises EBITDA.' }],
    solution: `Adjusted EBITDA = ${src('tidewater').ebitda} + ${src('tidewater').oneOffs[0].amount} = $${TI.ebitda} million. ${TI.ev.toFixed(1)} ÷ ${TI.ebitda} = ${TI.evEbitda.toFixed(2)}×.`,
  },
  {
    id: 'f10-mu-i2', type: 'mc', kind: 'conceptual',
    prompt: `Quayside Tea Co. (fictional) expensed $${src('quayside').stockPay.toFixed(1)} million of stock-based pay, and its own “adjusted EBITDA” adds it back. You are building a peer table. What should you do?`,
    options: [
      'Add it back for Quayside alone, because each company’s own definition of adjusted EBITDA is the one its investors follow',
      'Treat it the same way for every peer and for the company valued',
      'Leave Quayside out of the table, because stock-based pay makes it incomparable',
      'Add it back and also deduct the options from enterprise value',
    ],
    answer: 1,
    feedback: { 0: 'Using each company’s own definition mixes bases: the heaviest payers in shares would look cheapest.', 2: 'One cost line is easily put on a common basis; dropping the peer throws away information.', 3: 'Options outstanding are already in the diluted share count; deducting them again double counts.' },
    solution: 'The table must use one definition. This lesson keeps stock-based pay as a cost (it dilutes the owners like any other pay); adding it back everywhere is a defensible alternative, provided it is done for every company and the one being valued.',
  },
  {
    id: 'f10-mu-i3', type: 'classify', kind: 'conceptual',
    prompt: 'Is each figure a trading multiple or a transaction multiple?',
    items: ['A peer’s enterprise value at its closing share price on 14 May, divided by its EBITDA', 'The price a buyer paid for all of a rival bakery last year, divided by the bakery’s EBITDA', `Harbour Street’s $${DEAL.offer.toFixed(2)} offer, converted to an enterprise value and divided by Morrow &amp; Pike’s EBITDA`, 'The median EV/EBITDA of ten listed food companies'],
    categories: ['Trading multiple', 'Transaction multiple'],
    answer: [0, 1, 1, 0],
    feedback: { 0: 'An exchange price for a few shares: a trading multiple.', 1: 'A price for control of a whole company: a transaction multiple.', 2: 'An offer for the whole company includes a control premium.', 3: 'A median of exchange prices is still a trading multiple.' },
    solution: 'Prices for small holdings on an exchange give trading multiples; prices paid or offered for whole companies give transaction multiples, which include a premium for control.',
  },
  {
    id: 'f10-mu-i4', type: 'steps', kind: 'numerical',
    prompt: `A fictional buyer offers $${TGT.offer} a share for Elmstead Dairies, which has ${TGT.shares} million shares (no options), net debt of $${TGT.netDebt} million and EBITDA of $${TGT.ebitda} million. Its shares traded at $${TGT.undisturbed.toFixed(2)} before news of the bid.`,
    steps: [
      { id: 'f10-mu-i4a', type: 'num', kind: 'numerical', prompt: 'What transaction multiple does the offer imply (EV/EBITDA, ×, 2 decimals)?', answer: 10.71, check: () => tgtEv / TGT.ebitda, unit: '×', places: 2, tol: 0.005,
        wrong: [{ value: 8.57, say: 'That is equity value ÷ EBITDA. Add the net debt to get enterprise value.' }] },
      { id: 'f10-mu-i4b', type: 'num', kind: 'numerical', prompt: 'What premium does the offer pay over the undisturbed price (%)?', answer: 25, check: () => (TGT.offer / TGT.undisturbed - 1) * 100, unit: '%', places: 1, tol: 0.05,
        wrong: [{ value: 20, say: 'That divides the $4.80 gain by the offer price. The premium is measured against the undisturbed price.' }] },
    ],
    solution: `Enterprise value at the offer = ${TGT.offer} × ${TGT.shares} + ${TGT.netDebt} = $${tgtEv.toLocaleString('en-US')} million; ÷ ${TGT.ebitda} = ${(tgtEv / TGT.ebitda).toFixed(2)}×. Premium = ${TGT.offer} ÷ ${TGT.undisturbed.toFixed(2)} − 1 = ${((TGT.offer / TGT.undisturbed - 1) * 100).toFixed(1)}%.`,
  },
  {
    id: 'f10-mu-i5', type: 'num', kind: 'numerical',
    prompt: 'A fictional snack maker will grow at 3% a year for ever and earn 12% on new capital. Its WACC is 8.5%, its tax rate 25% and EBIT is 80% of EBITDA. What EV/EBITDA (on this year’s EBITDA) does the value-driver formula justify (×, 2 decimals)?',
    answer: 8.43, check: () => (1 - 0.25) * 0.8 * 1.03 * (1 - 0.03 / 0.12) / (0.085 - 0.03), unit: '×', places: 2, tol: 0.005,
    wrong: [{ value: 11.24, say: 'That leaves out the reinvestment: multiply by (1 − g ÷ RONIC) = 0.75.' }, { value: 8.18, say: 'That leaves out (1 + g): the multiple is on this year’s EBITDA, and next year’s cash flow is 3% larger.' }],
    solution: '0.75 × 0.80 × 1.03 × (1 − 0.03 ÷ 0.12) ÷ (0.085 − 0.03) = 0.618 × 0.75 ÷ 0.055 = 8.43×. Growth is worth paying for here only because 12% on new capital beats the 8.5% WACC; at RONIC = 8.5% the multiple would be 0.618 × (1 − 0.03 ÷ 0.085) ÷ 0.055 = 7.27×.',
  },
];

export const check = [
  {
    id: 'f10-mu-k1', type: 'mc', kind: 'conceptual',
    prompt: 'Why is a regression of EV/EBITDA on growth often a better yardstick than the peer median?',
    options: [
      'It removes every difference between the companies, including returns, risk and accounting',
      'It always has a higher R² than the median',
      'It uses the differences in growth that a median ignores',
      'Medians cannot be calculated for an even number of peers',
    ],
    answer: 2,
    feedback: { 0: 'It controls for growth only; returns, risk and accounting still differ.', 1: 'A median has no R²; the point is what the yardstick takes into account.', 3: 'With an even number, the median is the average of the middle two.' },
    solution: 'The median treats a slow grower and a fast grower as equally good guides. The regression uses how the market prices growth across the peers, so it gives each company a yardstick that suits its own growth.',
  },
  {
    id: 'f10-mu-k2', type: 'num', kind: 'numerical',
    prompt: `Bellwether Bakeries (fictional) has an enterprise value of $${BE.ev.toFixed(1)} million. Its reported EBITDA of $${src('bellwether').ebitda.toFixed(1)} million includes a $${(-src('bellwether').oneOffs[0].amount).toFixed(1)} million gain on selling a bakery site. What is its EV/EBITDA on adjusted EBITDA (×, 2 decimals)?`,
    answer: 8.38, check: () => BE.ev / (src('bellwether').ebitda + src('bellwether').oneOffs[0].amount), unit: '×', places: 2, tol: 0.005,
    wrong: [{ value: 7.86, say: 'That is on reported EBITDA, which is flattered by the one-off gain. Take the gain out.' }, { value: 7.4, say: 'You added the gain. A one-off gain is removed, which lowers EBITDA.' }],
    solution: `Adjusted EBITDA = ${src('bellwether').ebitda} − ${-src('bellwether').oneOffs[0].amount} = $${BE.ebitda} million. ${BE.ev.toFixed(1)} ÷ ${BE.ebitda} = ${BE.evEbitda.toFixed(2)}×.`,
  },
  {
    id: 'f10-mu-k3', type: 'mc', kind: 'applied',
    prompt: 'A valuer prices a whole private roaster for sale using the average multiple of five recent takeovers of similar roasters, then adds a 30% control premium. What is wrong?',
    options: [
      'Takeover multiples already include a control premium',
      'Takeover multiples should be applied to revenue, not EBITDA',
      'A control premium should be deducted, not added, for a private company',
      'Nothing: the premium is needed because the company is private',
    ],
    answer: 0,
    feedback: { 1: 'EBITDA is a sensible base for roasters; the problem is the premium.', 2: 'Lack of a listing may justify a discount for marketability, which is a different question; control is already priced into takeover multiples.', 3: 'Being private does not make the takeover prices exclude control.' },
    solution: 'Transaction multiples are prices paid for control, so they already contain what buyers paid over the trading price. Add a premium to trading multiples, or use transaction multiples alone.',
  },
  {
    id: 'f10-mu-k4', type: 'num', kind: 'numerical',
    prompt: `On the peer line EV/EBITDA = ${F.intercept.toFixed(2)} + ${F.slope.toFixed(2)} × growth, what growth does Fernhill Foods’ adjusted multiple of ${FE.evEbitda.toFixed(2)}× imply (%, 1 decimal)?`,
    answer: 4.7, check: () => (FE.evEbitda - F.intercept) / F.slope * 100, unit: '%', places: 1, tol: 0.05,
    wrong: [{ value: 22.7, say: 'Subtract the intercept before dividing by the slope: (8.83 − 7.00) ÷ 38.86.' }],
    solution: `(${FE.evEbitda.toFixed(2)} − ${F.intercept.toFixed(2)}) ÷ ${F.slope.toFixed(2)} = ${((FE.evEbitda - F.intercept) / F.slope * 100).toFixed(1)}%, against the analysts’ ${(src('fernhill').growth * 100).toFixed(1)}%. Fernhill’s ${(src('fernhill').roic * 100).toFixed(0)}% return on capital, not hidden growth, is the likelier reason for its multiple.`,
  },
  {
    id: 'f10-mu-k5', type: 'multi', kind: 'applied',
    prompt: 'You add a new peer to the table: a coffee chain with a March year end that reports under IFRS 16 and booked a large gain on selling its head office last year. Which adjustments does it need? (Choose all that apply.)',
    options: ['Calendarise its EBITDA to the peers’ December year', 'Put its leases on the US GAAP basis on both EBITDA and enterprise value', 'Remove the gain from its EBITDA', 'Add a control premium to its share price'],
    answer: [0, 1, 2],
    feedback: { 3: 'It is a trading peer: its share price is a trading price, and so are the others’.' },
    solution: 'All three accounting differences need fixing: the period, the lease basis (on both sides) and the one-off gain. A control premium has no place in a trading peer’s multiple.',
  },
  {
    id: 'f10-mu-k6', type: 'mc', kind: 'conceptual',
    prompt: `Morrow &amp; Pike trades at ${MP.evEbitda.toFixed(2)}× FY2028 EBITDA but ${(MP.ev / M.ltm.ebitda).toFixed(2)}× LTM EBITDA. Why is the LTM multiple lower?`,
    options: ['Its enterprise value fell between the end of 2028 and the June 2029 results', 'Its EBITDA for the twelve months to June 2029 is higher than for 2028', 'LTM multiples always exclude net debt', 'The LTM figure is calendarised and the FY2028 figure is not'],
    answer: 1,
    feedback: { 0: 'Both use the same enterprise value, at the 14 May price.', 2: 'The numerator is the same enterprise value in both.', 3: 'Morrow &amp; Pike’s year ends in December, so FY2028 is already calendar 2028.' },
    solution: `The same $${MP.ev.toFixed(1)} million is divided by a larger EBITDA: $${M.ltm.ebitda.toFixed(1)} million in the twelve months to June 2029 against $${M.fy2028.ebitda.toFixed(1)} million in 2028. For a growing company the later the period, the lower the multiple; compare like with like.`,
  },
];
