// exchange-rate-parity.ex.js — F13 · Exchange-rate parity: widgets, practice and the knowledge check.
// Figures from case.js (FX, DERIVED.parity), recomputed with core/institutions.js. Every num item's `check` recomputes its
// answer by hand. The sterling, franc and sandwich figures and every business other than Lantern are fictional and live here.
import { FX, DERIVED as D } from './case.js?v=51';
import * as N from '../../../core/institutions.js?v=51';

const round = (x, d = 4) => Math.round(x * 10 ** d) / 10 ** d;
const pct = (x, d = 2) => `${x < -1e-9 ? '−' : x > 1e-9 ? '+' : ''}${Math.abs(x * 100).toFixed(d)}%`;
const S = FX.spot, R = FX.rates, P = FX.ppp;

/** Whole years: rates compound yearly, so year 1 is the case's one-year forward. */
const paths = (v) => {
  const years = Array.from({ length: v.years + 1 }, (_, i) => i);
  const forward = years.map((t) => S.eurUsd * ((1 + v.usd / 100) / (1 + v.eur / 100)) ** t);
  return { years, forward, forecast: forward.map((f) => S.eurUsd * (1 + v.slope * (f / S.eurUsd - 1))),
    ppp: years.map((t) => N.relativePpp({ spot0: S.eurUsd, homeInflation: v.usInf / 100, foreignInflation: v.euroInf / 100, years: t })) };
};

export const widgets = {
  'xp-paths': {
    type: 'formula', title: 'Three paths for the euro',
    intro: `Starts from EUR/USD ${S.eurUsd.toFixed(4)} and the case’s rates and inflation (fictional). Whole years are compounded. The forecast starts at a slope of 0.34, the middle of the 2021 range; a slope of 1 is uncovered parity. Using one slope for every horizon is a simplification.`,
    inputs: [
      { id: 'usd', label: 'Dollar interest rate', min: 0, max: 8, step: 0.25, value: round(R.usd * 100), fmt: 'pct' },
      { id: 'eur', label: 'Euro interest rate', min: 0, max: 8, step: 0.25, value: round(R.eur * 100), fmt: 'pct' },
      { id: 'usInf', label: 'US inflation', min: 0, max: 8, step: 0.1, value: round(P.usInflation * 100), fmt: 'pct' },
      { id: 'euroInf', label: 'Euro-area inflation', min: 0, max: 8, step: 0.1, value: round(P.euroInflation * 100), fmt: 'pct' },
      { id: 'slope', label: 'Slope of the forecast', min: -1, max: 1.5, step: 0.01, value: 0.34, fmt: 'num' },
      { id: 'years', label: 'Horizon', min: 1, max: 10, step: 1, value: 5, fmt: 'int', unit: 'years' },
    ],
    compute: (v) => {
      const p = paths(v), n = v.years, end = (a) => a[n].toFixed(4);
      return {
        headline: { label: `Forward rate for year ${n} (covered parity)`, value: end(p.forward) },
        rows: [
          ['One-year forward', p.forward[1].toFixed(4)],
          [`Spot forecast for year ${n} at this slope`, end(p.forecast)],
          [`Relative PPP for year ${n}`, end(p.ppp)],
        ],
        note: v.usd === v.eur ? 'With equal interest rates the forward equals today’s spot rate, and so does the forecast at any slope. Only a difference in inflation moves the third line.'
          : Math.abs(v.slope - 1) < 1e-9 ? 'With a slope of 1 the forecast lies exactly on the forward line: uncovered parity uses the same sum. Relative PPP depends on inflation, so it follows its own path.'
          : v.slope < 0 ? 'With a negative slope the forecast moves the opposite way from the forward: the higher-rate currency is expected to strengthen. The forward itself has not changed, because it is set by arbitrage.'
            : 'The forecast has left the forward line, but the forward has not moved: it is set by today’s interest rates, not by where the currency tends to go.',
        chart: { kind: 'line', endLabels: false, x: { label: 'Years from now', values: p.years },
          series: [{ name: 'Forward', values: p.forward.map((x) => round(x)) }, { name: 'Forecast', values: p.forecast.map((x) => round(x)) }, { name: 'Relative PPP', values: p.ppp.map((x) => round(x)) }],
          y: { label: 'Dollars per euro', format: 'num' } },
      };
    },
  },
  'xp-carry': {
    type: 'formula', title: 'The yen carry trade for one year',
    intro: `Borrow yen, hold dollars, from USD/JPY ${S.usdJpy.toFixed(2)} (fictional). Profit is per dollar invested.`,
    inputs: [
      { id: 'later', label: 'USD/JPY in a year', min: 110, max: 160, step: 0.5, value: FX.carryLater, fmt: 'num' },
      { id: 'usd', label: 'Dollar interest rate', min: 0, max: 8, step: 0.25, value: round(R.usd * 100), fmt: 'pct' },
      { id: 'jpy', label: 'Yen interest rate', min: 0, max: 8, step: 0.25, value: round(R.jpy * 100), fmt: 'pct' },
    ],
    compute: (v) => {
      const at = (later) => N.carryReturn({ spot: S.usdJpy, later, rBorrow: v.jpy / 100, rLend: v.usd / 100 });
      const x = at(v.later), even = N.uipSpot({ spot: S.usdJpy, rQuote: v.jpy / 100, rBase: v.usd / 100, T: 1 });
      const grid = Array.from({ length: 11 }, (_, i) => 110 + 5 * i);
      return {
        headline: { label: 'Profit per dollar invested', value: pct(x) },
        rows: [
          ['If the exchange rate does not move', pct(at(S.usdJpy))],
          ['Break-even USD/JPY (uncovered parity)', even.toFixed(2)],
          ['Change in the dollar that wipes out the interest', pct(even / S.usdJpy - 1)],
        ],
        note: v.usd <= v.jpy ? 'Dollar rates are not above yen rates, so there is no interest to earn: the trade is only a bet on the dollar.'
          : x > 1e-9 ? 'The trade pays at this rate, but nobody could know the rate on the day the trade began.' : 'The yen has strengthened enough to cost more than a year of interest.',
        chart: { kind: 'line', x: { label: 'USD/JPY in a year', values: grid },
          series: [{ name: 'Profit', values: grid.map((g) => round(at(g) * 100, 2)) }, { name: 'Break-even', values: grid.map(() => 0) }],
          y: { label: 'Profit per dollar invested (%)', format: 'pct' } },
      };
    },
  },
};

export const guided = [
  {
    id: 'f13-xp-g1', type: 'steps', kind: 'numerical',
    prompt: 'GBP/USD is 1.3000. One-year interest rates are 4.50% on dollars and 4.00% on pounds. Inflation is expected to be 2.9% in the US and 3.4% in Britain over the year. (All fictional.)',
    steps: [
      { id: 'f13-xp-g1a', type: 'num', kind: 'numerical', prompt: 'What is the one-year forward rate under covered parity (4 decimals)?', answer: 1.3063, check: () => 1.3 * 1.045 / 1.04, unit: '', places: 4, tol: 0.0001,
        wrong: [{ value: 1.2938, tol: 0.0001, say: 'The ratio is upside down. Dollars are the quote currency, so the dollar rate goes on top.' }],
        hints: ['Quote currency’s growth on top, base currency’s below.', '1.3000 × 1.045 ÷ 1.040.'] },
      { id: 'f13-xp-g1b', type: 'mc', kind: 'conceptual', prompt: 'What does uncovered parity expect the spot rate to be in a year?', options: ['1.3000: today’s rate', '1.3063: the same as the forward', 'Below 1.3000, because dollars pay more', 'It cannot say anything without inflation'], answer: 1,
        feedback: { 0: 'That is what a slope of 0 would mean: no change expected.', 2: 'The higher-rate currency, the dollar, is expected to weaken, so the pound should cost more dollars.', 3: 'Uncovered parity needs only the two interest rates and the spot rate.' },
        hints: ['Uncovered parity uses the same expression as covered parity.'] },
      { id: 'f13-xp-g1c', type: 'num', kind: 'numerical', prompt: 'What rate would relative purchasing power parity give after the year (4 decimals)?', answer: 1.2937, check: () => 1.3 * 1.029 / 1.034, unit: '', places: 4, tol: 0.0001,
        wrong: [{ value: 1.3063, tol: 0.0001, say: 'Prices rise faster in Britain here, so the pound should weaken. Put home (US) inflation on top.' }],
        hints: ['Home is the quote currency’s country: the US.', '1.3000 × 1.029 ÷ 1.034.'] },
    ],
    solution: 'Forward and uncovered-parity forecast: 1.3000 × 1.045 ÷ 1.040 = 1.3063. Relative PPP: 1.3000 × 1.029 ÷ 1.034 = 1.2937. Interest rates point one way and inflation the other, because real interest rates differ between the two countries.',
  },
  {
    id: 'f13-xp-g2', type: 'steps', kind: 'numerical',
    prompt: 'The one-year EUR/USD forward trades at 1.1420 when spot is 1.1200. One-year rates are 2.75% on euros and 4.50% on dollars (fictional).',
    steps: [
      { id: 'f13-xp-g2a', type: 'num', kind: 'numerical', prompt: 'A bank borrows euros, sells them for dollars and buys the euros back forward. What yearly rate does it pay for the dollars (%, 2 decimals)?', answer: 4.77, check: () => (1.0275 * 1.142 / 1.12 - 1) * 100, unit: '%', places: 2, tol: 0.006,
        wrong: [{ value: 0.77, tol: 0.01, say: 'The forward ratio is upside down. Repaying each euro costs the forward rate, 1.1420, against the 1.1200 received.' }, { value: 1.96, tol: 0.01, say: 'That is only the exchange-rate part. The bank also pays the euro interest rate.' }],
        hints: ['For each euro: dollars received now, dollars needed later.', '1.0275 × 1.1420 ÷ 1.1200 − 1.'] },
      { id: 'f13-xp-g2b', type: 'num', kind: 'numerical', prompt: 'How large is the basis over the direct dollar rate (basis points, to the nearest one)?', answer: 27, check: () => ((1.0275 * 1.142 / 1.12 - 1) - 0.045) * 1e4, unit: 'basis points', places: 0, tol: 1,
        wrong: [{ value: 0.27, tol: 0.01, say: 'That is in percentage points. Multiply by 100 for basis points.' }], hints: ['Implied rate − 4.50%, times 100.'] },
    ],
    solution: 'Each euro brings in $1.1200 and costs 1.0275 × 1.1420 = $1.17341 to repay: 4.77% a year. Against 4.50% directly, dollars cost 27 basis points more through the swap.',
  },
  {
    id: 'f13-xp-g3', type: 'classify', kind: 'conceptual',
    prompt: 'Which parity condition is each statement using?',
    items: ['“The forward is out of line with the two deposit rates, so a trader could fix a profit today.”', '“Rates there are 3 points higher, so I expect that currency to lose about 3% this year.”', '“A basket of groceries costs a third less there at today’s exchange rate.”', '“Their prices rose 10% more than ours over five years, so their currency should have fallen by roughly that much.”'],
    categories: ['Covered interest-rate parity', 'Uncovered interest-rate parity', 'Absolute PPP', 'Relative PPP'],
    answer: [0, 1, 2, 3],
    feedback: { 0: 'Every price is fixed today, by a forward: covered.', 1: 'An expected change in the spot rate from interest rates: uncovered.', 2: 'It compares price levels at one moment: absolute.', 3: 'It compares changes in prices over time: relative.' },
    hints: ['First ask whether the statement is about interest rates or prices. Then: fixed today or expected? A level or a change?'],
    solution: 'Interest rates with a contract: covered. Interest rates with an expectation: uncovered. Price levels: absolute PPP. Price changes: relative PPP.',
  },
  {
    id: 'f13-xp-g4', type: 'num', kind: 'numerical',
    prompt: 'A trader borrows Swiss francs at 1.00% and holds pounds at 5.00% for a year. GBP/CHF is 1.1000 at the start (fictional). At what GBP/CHF rate in a year does the trade break even (4 decimals)?',
    answer: 1.0581, check: () => 1.1 * 1.01 / 1.05, unit: '', places: 4, tol: 0.0001,
    wrong: [{ value: 1.1436, tol: 0.0001, say: 'That has the pound strengthening, which would add to the profit. The trade breaks even when the high-rate currency falls.' }, { value: 1.056, tol: 0.0003, say: 'That takes 4% off the spot rate. Use the ratio of the two growth factors.' }],
    hints: ['For each pound held, 1.1000 francs are borrowed. What is owed, and what is held, in a year?', 'Francs owed ÷ pounds held: 1.1000 × 1.01 ÷ 1.05.'],
    solution: 'Owed: 1.1000 × 1.01 = 1.1110 francs. Held: £1.05. Break-even: 1.1110 ÷ 1.05 = 1.0581, which is also the rate uncovered parity expects. A fall of 3.8% in the pound wipes out the interest.',
  },
];

export const independent = [
  {
    id: 'f13-xp-i1', type: 'num', kind: 'numerical',
    prompt: 'A fund borrows yen at 1.50% and holds dollars at 4.50% for a year. USD/JPY starts at 140 and ends at 133 (fictional). What is the profit per dollar invested (%, 2 decimals; enter a loss as a negative number)?',
    answer: -2.34, check: () => (1.045 - 140 * 1.015 / 133) * 100, unit: '%', places: 2, tol: 0.01,
    wrong: [{ value: 3, say: 'That is the interest difference alone. The yen debt now costs more dollars to repay.' }, { value: -2, tol: 0.01, say: 'That subtracts a 5% fall from 3%. Convert the whole yen debt, with interest, at 133.' }, { value: 8.07, tol: 0.02, say: 'The exchange-rate ratio is upside down. A lower USD/JPY makes yen dearer, so the borrower loses.' }],
    solution: 'Each dollar needs ¥140, and ¥142.10 is owed. At 133 that costs $1.0684. Held: $1.0450. The result is −2.34%.',
  },
  {
    id: 'f13-xp-i2', type: 'num', kind: 'numerical',
    prompt: 'A sandwich costs $9.00 in Chicago and £6.00 in Leeds, and GBP/USD is 1.3000 (fictional). Judged by the sandwich, by what percentage is the pound over- or undervalued against the dollar (1 decimal; undervalued is negative)?',
    answer: -13.3, check: () => (1.3 / (9 / 6) - 1) * 100, unit: '%', places: 1, tol: 0.06,
    wrong: [{ value: 13.3, tol: 0.06, say: 'Check the sign: the sandwich says a pound is worth $1.50 but it trades at $1.30, so it is undervalued.' }, { value: 15.4, tol: 0.06, say: 'That is how far the pound would have to rise. Divide the gap by the parity rate, 1.50.' }],
    solution: 'The implied rate is 9.00 ÷ 6.00 = 1.5000. 1.3000 ÷ 1.5000 − 1 = −13.3%: undervalued on this one product, most of whose price is local rent and wages.',
  },
  {
    id: 'f13-xp-i3', type: 'num', kind: 'numerical',
    prompt: 'Five years ago GBP/USD was 1.2500. Since then prices have risen 3% a year in the US and 4% a year in Britain (fictional). What rate would relative PPP give today (4 decimals)?',
    answer: 1.191, check: () => 1.25 * (1.03 / 1.04) ** 5, unit: '', places: 4, tol: 0.0002,
    wrong: [{ value: 1.3119, tol: 0.0002, say: 'The ratio is upside down. British prices rose faster, so the pound should buy fewer dollars.' }, { value: 1.238, tol: 0.0002, say: 'That allows for one year of inflation. Compound over five.' }],
    solution: '1.2500 × (1.03 ÷ 1.04)⁵ = 1.1910. Higher British inflation should have weakened the pound.',
  },
  {
    id: 'f13-xp-i4', type: 'num', kind: 'numerical',
    prompt: 'Over a year EUR/USD rises by 5%, euro-area prices rise 2% and US prices rise 4% (fictional). By what percentage does the real exchange rate, seen from the US, change (2 decimals)?',
    answer: 2.98, check: () => (1.05 * 1.02 / 1.04 - 1) * 100, unit: '%', places: 2, tol: 0.03,
    wrong: [{ value: 7.06, tol: 0.03, say: 'The price ratio is upside down: foreign prices go on top and home prices below.' }, { value: 5, say: 'That is the nominal change. Adjust for the two inflation rates.' }],
    solution: '1.05 × 1.02 ÷ 1.04 = 1.0298: a real rise of 2.98%. Relative PPP would have needed the euro to rise about 2%; it rose 5%, so European goods became dearer for Americans.',
  },
  {
    id: 'f13-xp-i5', type: 'mc', kind: 'conceptual',
    prompt: 'From 2010 to 2015 the average gap from covered parity stayed at about 24 basis points for major currencies. What does a lasting gap of this size show?',
    options: [
      'That traders had failed to notice it, so that anyone with a calculator could have collected it without any risk',
      'That forward rates had become forecasts of the later spot rate',
      'That doing the arbitrage had a cost, such as the use of a bank’s balance sheet',
      'That uncovered parity had failed as well',
    ],
    answer: 2,
    feedback: { 0: 'These are among the most closely watched prices in the world. A gap that lasts for years is a sign of a cost, not of inattention.', 1: 'The forward still came from interest rates and spot, with a small gap. Nothing made it a forecast.', 3: 'Uncovered parity is a separate claim about expected spot rates. The basis says nothing about it.' },
    solution: 'The trade is nearly free of currency risk, but it needs borrowed money and space on a balance sheet. The gap widened at quarter ends, when banks report, which points to that cost.',
  },
  {
    id: 'f13-xp-i6', type: 'short', kind: 'applied',
    prompt: 'A salesperson at a currency firm (fictional) writes to Ana Lim: “Borrow yen at 1.5%, hold dollars at 4.5% and earn a free 3% a year. Your interest is guaranteed.” USD/JPY is 140. Write a reply of about 100 words that explains what is wrong with “free”, using at least two figures.',
    rubric: [
      'Says that the interest difference is known but the exchange rate is not, so the return is not free or guaranteed.',
      'Gives the break-even rate, about 135.98, or the fall in the dollar that wipes out the interest, about 2.9%.',
      'Gives a loss at a stated rate, such as −4.81% per dollar invested at 130.',
      'Points out that Lantern has no yen income, so that the loan would add a risk the business does not have now.',
      'Does not claim that the yen is certain to rise, or that the trade is certain to lose.',
    ],
    model: '“Thank you, but this is not free. The 3% is what we would earn if the exchange rate stood still, and nobody can promise that. We would owe yen, and we have no yen income. If the dollar falls from 140 to about 135.98 yen, a drop of 2.9%, the interest is gone. At 130 we would lose about 4.8 cents on every dollar invested, more than a year and a half of the interest. The trade might well make money: high-rate currencies have often fallen by less than theory predicts. But the 3% would be our pay for carrying a risk that has nothing to do with selling coffee.”',
    solution: 'The interest is certain and the exchange rate is not. A good reply names the break-even, shows one loss and says why the risk does not belong in a coffee business, without forecasting the yen.',
  },
];

export const check = [
  {
    id: 'f13-xp-k1', type: 'mc', kind: 'conceptual',
    prompt: 'Country A’s one-year interest rate is 6% and country B’s is 2%. Under covered parity, which is true of A’s currency?',
    options: ['It trades at a forward premium, because high rates attract investors', 'It trades at a forward discount to B’s currency', 'Its forward rate equals its spot rate', 'Its forward rate depends on which way traders expect it to move'],
    answer: 1,
    feedback: { 0: 'If it paid more interest and cost more forward as well, everyone could profit without risk.', 2: 'That would be so only if the two interest rates were equal.', 3: 'The forward follows from spot and the two interest rates, whatever people expect.' },
    solution: 'The extra interest on A’s currency must be offset by a lower forward price. Otherwise traders could lock in a profit.',
  },
  {
    id: 'f13-xp-k2', type: 'num', kind: 'numerical',
    prompt: 'EUR/USD is 1.1000. Yearly rates are 5.00% on dollars and 3.00% on euros (fictional). Using simple interest, what is the six-month forward rate under covered parity (4 decimals)?',
    answer: 1.1108, check: () => 1.1 * (1 + 0.05 / 2) / (1 + 0.03 / 2), unit: '', places: 4, tol: 0.0001,
    wrong: [{ value: 1.0893, tol: 0.0001, say: 'The ratio is upside down: the dollar’s growth goes on top.' }, { value: 1.1214, tol: 0.0001, say: 'That uses a full year of interest. Six months is T = 0.5.' }],
    solution: '1.1000 × 1.025 ÷ 1.015 = 1.1108.',
  },
  {
    id: 'f13-xp-k3', type: 'mc', kind: 'conceptual',
    prompt: 'Covered and uncovered parity use the same formula. What is the main difference between them?',
    options: [
      'Covered parity applies to short periods and uncovered parity to periods longer than a year',
      'Covered parity uses interest rates, while uncovered parity uses the two countries’ inflation rates',
      'Covered parity has held exactly in every market since 2008, while uncovered parity has not',
      'One prices a contract that can be traded today; the other forecasts a rate',
    ],
    answer: 3,
    feedback: { 0: 'Length is not the point: both can be written for any period.', 1: 'Both use interest rates. Inflation belongs to purchasing power parity.', 2: 'Covered parity has held only approximately since 2008.' },
    solution: 'With a forward contract every price is fixed at the start, so a gap can be traded. Without one, the result depends on a future spot rate that nobody knows.',
  },
  {
    id: 'f13-xp-k4', type: 'num', kind: 'applied',
    prompt: 'A fund borrows yen at 1.00%, holds dollars at 4.00% for a year, and sees USD/JPY go from 150 to 140 (fictional). What is its profit per dollar invested (%, 2 decimals; enter a loss as a negative number)?',
    answer: -4.21, check: () => (1.04 - 1.01 * 150 / 140) * 100, unit: '%', places: 2, tol: 0.01,
    wrong: [{ value: 3, say: 'That holds only if the exchange rate does not move.' }, { value: 9.73, tol: 0.02, say: 'The ratio is upside down. A stronger yen makes the debt cost more dollars.' }, { value: -3.67, tol: 0.02, say: 'That subtracts the 6.67% fall from 3%. Convert the whole yen debt at the new rate.' }],
    solution: 'Owed: ¥150 × 1.01 = ¥151.50, which costs 151.50 ÷ 140 = $1.0821. Held: $1.0400. The result is −4.21%.',
  },
  {
    id: 'f13-xp-k5', type: 'mc', kind: 'conceptual',
    prompt: 'Uncovered parity predicts a slope of 1 when later changes in the spot rate are regressed on the forward premium. Which summary of the evidence is fair?',
    options: [
      'Older studies averaged about −0.88; a 2021 re-estimate found about 0.23 to 0.45 for developed currencies',
      'Slopes near −0.88 in the older studies prove that forward contracts were mispriced',
      'The 2021 re-estimate found slopes of about 1 for all currencies, so the theory now forecasts well and the older puzzle has been solved',
      'Slopes near 0 would show that covered parity had failed',
    ],
    answer: 0,
    feedback: { 1: 'A poor forecast is not a mispriced contract: covered parity can hold while the forecast fails.', 2: 'Slopes near 1 were found for emerging currencies only. Developed ones stayed well short.', 3: 'A slope of 0 would mean that the premium carries no information about later spot rates. Covered parity is a separate matter.' },
    solution: 'Both figures belong in a fair summary: the older average was negative, and the corrected estimates are positive but still well below 1 for developed currencies.',
  },
  {
    id: 'f13-xp-k6', type: 'mc', kind: 'applied',
    prompt: 'A clothing brand (fictional) must budget dollars for a €200,000 payment due in six months. Which rate suits its budget best?',
    options: ['The absolute PPP rate, because the market rate must return to it', 'The relative PPP rate since the last contract', 'The six-month forward rate', 'Whatever rate its bank’s analysts forecast'],
    answer: 2,
    feedback: { 0: 'Price levels can stay apart for decades. Six months is far too short for PPP to help.', 1: 'Relative PPP is a rough guide over many years, not over six months.', 3: 'Nobody can buy at a forecast, and short-run forecasts of exchange rates have a poor record.' },
    solution: 'The brand can fix the forward rate today, so the budget can be kept. If it chooses not to hedge, it should also plan for a range.',
  },
];
