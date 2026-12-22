// market-efficiency.js — F13 · Market efficiency. Content only; exercises are in market-efficiency.ex.js.
// Figures from case.js: HARBOURLINE31.news and .study, HARBOURLINE_SERIES (SIMULATED, from a seed that was searched for:
// DATA_NOTES.harbourline is printed wherever it is shown), LUCK, DERIVED.news and .luck, and FUND_LUCK in data.js
// (SIMULATED), computed with core/institutions.js. No new case facts. Two things live only here: RESEARCH, an invented
// research budget, and BUILT, the process that generated the series, copied from tools/study/f13-data.py.
// Real-world facts: source dossier ME-1 to ME-6, opened 22 December 2026, each dated in the sentence that uses it.
import { HARBOURLINE31 as H, HARBOURLINE_SERIES as S, DATA_NOTES, LUCK, DERIVED as D } from './case.js?v=51';
import { FUND_LUCK as FL } from './data.js?v=51';

const f0 = (x) => Math.round(x).toLocaleString('en-US');
const f2 = (x) => x.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const pc = (x, d = 2) => `${x < 0 ? '−' : ''}${Math.abs(x * 100).toFixed(d)}`;
const sp = (x, d = 2) => `${x < 0 ? '−' : '+'}${Math.abs(x * 100).toFixed(d)}`;           // signed percentage
const sd = (x) => `${x < 0 ? '−' : '+'}$${f2(Math.abs(x))}`;                              // signed dollars

const NW = D.news, MID = D.book.mid, P = H.news.probability, D0 = NW.day0;
const A = NW.studies.adjusted, M = NW.studies.market, SD = A.sd;
const win = (st, a, b) => st.windows.find((w) => w.from === a && w.to === b);
const a0 = win(A, 0, 0), a1 = win(A, 0, 1), before = win(A, -10, -1), after = win(A, 1, 10), a21 = win(A, -10, 10);
const m0 = win(M, 0, 0), m21 = win(M, -10, 10);
const row = (d) => S.find((r) => r.day === d), near = [-1, 0, 1, 2].map(row);
const LF = D.luck.funds, LR = D.luck.rules;
const mkt21 = S.filter((r) => r.day >= -10).reduce((s, r) => s + r.market, 0);
const gapAlpha = -M.alpha * a21.days, gapBeta = (1 - M.beta) * mkt21;

const RESEARCH = { cost: 40_000, shares: 100_000 };                                       // invented: a fund's yearly cost of following Harbourline
const BUILT = { alpha: 0, beta: 0.9, noise: 0.012, lean: 0.0021, jump: 0.0309 };          // how the series was generated
const stock21 = S.filter((r) => r.day >= -10).reduce((s, r) => s + r.stock, 0);
const built21 = BUILT.jump + 10 * BUILT.lean;
// the market model's 21-day t once the uncertainty in α and β is counted (the usual forecast-error formula)
const est = S.filter((r) => r.day >= -130 && r.day <= -11), estMean = est.reduce((s, r) => s + r.market, 0) / est.length, estSq = est.reduce((s, r) => s + (r.market - estMean) ** 2, 0);
const t21Full = m21.car / (M.sd * Math.sqrt(a21.days + a21.days ** 2 / est.length + (mkt21 - a21.days * estMean) ** 2 / estSq));
const truth21 = stock21 - BUILT.beta * mkt21, truthT = truth21 / (BUILT.noise * Math.sqrt(a21.days));

export default {
  slug: 'market-efficiency',
  title: 'Market efficiency',
  blurb: 'When news breaks, how fast and how fully does a price move, and how would you know? Predict a price move from the surprise in the news, run an event study by hand, ask whether the result is bigger than ordinary noise, and see why the verdict depends on what you call normal.',
  status: 'reviewed',
  objectives: [
    'Explain what the efficient markets hypothesis claims in each of its three forms, and what it does not claim.',
    'Calculate the price move that news should cause when part of it was already expected.',
    'Calculate abnormal and cumulative abnormal returns and their t-statistics, using a market-adjusted benchmark and a market model.',
    'Explain the joint-hypothesis problem, and show how the choice of benchmark can change a verdict.',
    'Estimate how many skilled-looking records luck alone would produce.',
    'Evaluate evidence for and against efficiency, including the disputed drift after earnings announcements.',
  ],
  prerequisites: [
    { lesson: 'f00/financial-markets', why: 'Price discovery and the difference between primary and secondary markets.' },
    { lesson: 'f13/exchanges-dealers-and-clearing', why: 'The midpoint, and Harbourline’s quote on the evening before its news.' },
  ],
  case: 'lantern',

  concept: [
    { case: `On Monday 5 May 2031 Harbourline Roasters’ shares close at $${f2(MID)}. Before trading opens on Tuesday the company announces ${H.news.what.replace(', announced before the open', '')}, worth $${H.news.value} million to its shareholders. With ${H.shares} million shares, that is $${f2(NW.full)} a share. On Tuesday the shares close at $${f2(D0.price)}, up $${f2(D0.price - MID)}. Did the market get it wrong? (All of this is fictional.)` },
    { p: `Not necessarily. Investors had been expecting the contract, with a probability of about ${pc(P, 0)}%. If so, ${pc(P, 0)}% of its value was already in Monday’s price, and only the rest was news. A careful answer has to separate three things: how much of the announcement was a surprise, how much of Tuesday’s move came from the market as a whole, and how much shares like this move on a day when nothing happens.` },
    { h: 'What efficiency claims' },
    { p: 'The <g>efficient markets hypothesis</g> says that prices already reflect the information investors have. Eugene Fama’s 1970 survey set out three forms, by what “information” includes. In the <b>weak</b> form it is past prices, so charts of old prices are no help. In the <b>semi-strong</b> form it is everything public, so trading on a published report is no help either. In the <b>strong</b> form it is everything anyone knows, private information included; few people believe that literally, since inside information can plainly be valuable, which is one reason the law restricts trading on it. Each form includes the one before it, so evidence against the weak form is evidence against all three.' },
    { p: 'The claim is narrower than it sounds. It does not say that prices are correct. It says that errors, when they exist, are hard to spot in advance, so nobody should expect to earn more than a fair return for the risk, after costs, by using information that others already have. It does not say that prices are calm: a stream of real news makes them jump. And it does not say that no one ever beats the market. Many will, by luck.' },
    { h: 'Only the surprise moves the price' },
    { p: `Before the announcement a share is worth its value without the contract, plus ${pc(P, 0)}% of the $${f2(NW.full)}, or $${f2(NW.priced)}. When the contract is confirmed the remaining ${pc(1 - P, 0)}% is added: $${f2(NW.full)} × ${pc(1 - P, 0)}% = $${f2(NW.move)}, or ${pc(NW.predicted)}% of $${f2(MID)}. If instead Harbourline had announced that the talks had failed, the $${f2(NW.priced)} already in the price would have come out.` },
    { callout: 'key', title: 'Good news can lower a price', html: 'A price moves on the difference between the news and what was expected. Profits that rise by less than investors expected are good news about the company and bad news for the share.' },
  ],

  theory: [
    { h: 'An event study by hand' },
    { p: `Tuesday’s closing price rose ${pc(D0.stock)}%, less than the predicted ${pc(NW.predicted)}%. But the whole market fell ${pc(-D0.market)}% that day, and Harbourline would probably have fallen with it. An <g>event study</g> measures what the news did by comparing the share’s return with an estimate of what it would have been without the news. The difference is the <g>abnormal return</g>. The simplest estimate of normal is the market’s own return, called a market-adjusted benchmark:` },
    { math: String.raw`\text{Abnormal return} = ${pc(D0.stock)}\% - (-${pc(-D0.market)}\%) = ${sp(D0.abnormal)}\%` },
    { p: `On $${f2(MID)} that is $${f2(D0.dollars)}, against the $${f2(NW.move)} the arithmetic predicted. Add the abnormal returns over several days and you have the <g>cumulative abnormal return</g>.` },
    { table: {
      caption: 'Harbourline around its announcement (day 0 = 6 May 2031)',
      head: ['Day', 'Market', 'Harbourline', 'Abnormal return', 'Close'],
      align: ['l', 'r', 'r', 'r', 'r'],
      rows: near.map((r) => [r.day === 0 ? '0' : r.day > 0 ? `+${r.day}` : `−${-r.day}`, `${sp(r.market)}%`, `${sp(r.stock)}%`, `${sp(r.stock - r.market)}%`, `$${f2(r.price)}`]),
      note: DATA_NOTES.harbourline,
    } },
    { h: 'How big is big?' },
    { p: `Is ${pc(D0.abnormal)}% a lot? That depends on how much Harbourline moves relative to the market on days when nothing in particular happens. Look back at ${A.n} earlier trading days, chosen to end before the news could have leaked. On each, take the share’s return minus the market’s. Those gaps have a typical size, measured by their <g>standard deviation</g>: roughly, how far a day’s figure usually lies from the average. For Harbourline it is ${pc(SD, 3)}%.` },
    { p: `Now ask: how many typical days’ movement is this? ${pc(a0.car)} ÷ ${pc(SD, 3)} = ${a0.t.toFixed(2)}. That ratio is a <b>t-statistic</b>. When there is no real effect, chance alone pushes it beyond 2 in either direction only about one time in twenty, if daily returns follow the familiar bell shape. So people treat 2 as a rough line between “noise could easily do this” and “noise would rarely do this”. It is a convention, not a law of nature: 1.9 and 2.1 say nearly the same thing.` },
    { p: 'The number has limits. A t beyond 2 does not mean a 95% chance that the effect is real: it says how unusual the result would be if there were none, which is a different question. Nor does it say that the effect is large enough to matter, or that the news, and not something else that day, caused it.' },
    { p: `For several days added together the yardstick must grow, but not in proportion. If one day’s gap says nothing about the next, random gaps partly cancel, so the typical size of a total over 4 days is twice that of one day, not four times: it grows with the square root of the number of days. Over ${a21.days} days it is ${pc(SD, 3)}% × √${a21.days} = ${pc(SD * Math.sqrt(a21.days), 3)}%.` },
    { table: {
      caption: 'The same event, five windows (abnormal return = share − market)',
      head: ['Days', 'What it tests', 'Cumulative abnormal return', 't'],
      align: ['l', 'l', 'r', 'r'],
      rows: [['0', 'The announcement', a0], ['0 to +1', 'The announcement and the next day', a1], ['−10 to −1', 'Movement before the news', before], ['+1 to +10', 'Movement after the news', after], ['−10 to +10', 'The whole period', a21]].map(([a, b, w]) => [a, b, `${sp(w.car)}%`, w.t.toFixed(2)]),
      note: DATA_NOTES.harbourline,
    } },
    { p: `Day 0 stands out. The ten days afterwards do not, so on this evidence there is no sign that the price was slow to finish its move. But look at the last row. The total over ${a21.days} days is the largest in the table, and its t is only ${a21.t.toFixed(2)}. A long window brings in twenty days of noise with one day of news. Short windows are better at detecting a prompt reaction; long ones are needed to look for a slow one, and are bad at finding it.` },
    { h: 'What is normal? The joint-hypothesis problem' },
    { p: `Subtracting the market’s return assumes that Harbourline normally earns exactly what the market does. It may not. A <g>market model</g> estimates the share’s own habits by fitting a straight line through the same ${M.n} earlier days: normal return = α + β × market return. β says how strongly the share moves with the market, and α is what it earned on an average day when the market stood still. Here β = ${M.beta.toFixed(2)} and α = ${pc(M.alpha)}% a day.` },
    { p: `On day 0 the change hardly matters: an abnormal return of ${pc(m0.car)}% and a t of ${m0.t.toFixed(2)}, against ${pc(a0.car)}% and ${a0.t.toFixed(2)}. Over ${a21.days} days it does. The cumulative abnormal return becomes ${pc(m21.car)}% and the t becomes ${m21.t.toFixed(2)}. One benchmark says that noise could easily do this; the other says that it rarely would. The prices are the same.` },
    { p: `Look closely at the ${m21.t.toFixed(2)}, though. The simple formula treats α and β as known, when both were estimated from ${M.n} noisy days. Allow for that, with the fuller formula used for forecasts, and ${m21.t.toFixed(2)} becomes ${t21Full.toFixed(2)}, back under the line. A result that crosses 2 on one choice of method and not on another is a fragile result.` },
    { callout: 'warn', title: 'What the changed verdict does and does not show', html: `Every test of efficiency tests two ideas at once: that the market is efficient, <em>and</em> that your model of normal returns is right. If the result looks odd, either may be to blame. This is the <g>joint-hypothesis problem</g>, which Fama stressed in 1970. Harbourline’s ${a21.t.toFixed(2)} and ${m21.t.toFixed(2)} illustrate one half of it: the answer depends on the model of normal. They do not test efficiency themselves, because a jump on the day of real news is what an efficient market should produce. A test here would ask whether the days <em>after</em> the news could be predicted. The two figures are an illustration, not evidence about real markets. ${DATA_NOTES.harbourline}` },
    { h: 'Luck, and looking too often' },
    { p: `Suppose ${f0(LUCK.funds.n)} fund managers have no skill, and each has a ${pc(LUCK.funds.p, 0)}% chance of beating the market in any year. The chance that one of them does it ${LUCK.funds.years} years running is ${LUCK.funds.p} multiplied by itself ${LUCK.funds.years} times, about 1 in ${f0(1 / LF.each)}. Among ${f0(LUCK.funds.n)} managers you should expect ${LF.expected.toFixed(2)} such records, and the chance of at least one is ${pc(LF.atLeastOne, 0)}%. The winner will be interviewed. The others will not.` },
    { p: `The same trap catches researchers. Test ${LUCK.rules.n} useless and unrelated trading rules, each with a one-in-twenty chance of looking good by accident, and the chance that at least one looks good is ${pc(LR.atLeastOne, 0)}%. The defence is to decide the rule, the window and the benchmark before looking, to say how many were tried, and to test the winner on new data. For managers, the question is persistence: do this period’s winners win again?` },
    { h: 'Why markets can’t be perfectly efficient' },
    { p: `Prices reflect information because people are paid to find it. Suppose that following Harbourline closely costs a fund $${f0(RESEARCH.cost)} a year, and that it trades ${f0(RESEARCH.shares)} of the shares. It breaks even only if research gains it ${(RESEARCH.cost / RESEARCH.shares * 100).toFixed(0)} cents a share, about ${pc(RESEARCH.cost / RESEARCH.shares / MID, 1)}% of the price (figures invented). If prices reflected everything at every moment, the gain would be zero, nobody would do the research, and prices would stop reflecting it. So there must be enough mispricing left to pay for the work of removing it. The argument is associated with Sanford Grossman and Joseph Stiglitz’s paper of 1980. It turns “are markets efficient?” into a better question: how efficient, for which securities, and after what costs?` },
    { h: 'The evidence, and the argument' },
    { p: 'Large studies average over many events, which makes the noise cancel. A. Craig MacKinlay’s 1997 survey of the method used 600 quarterly earnings announcements by 30 companies. On the announcement day the average abnormal return was about +0.97% for good news, −0.68% for bad and −0.09% when there was little news either way: prices moved on the day, and in the right direction.' },
    { p: 'What happens next is disputed. Older studies, starting with Ball and Brown in 1968 and including Bernard and Thomas in 1989, found that prices went on drifting in the direction of an earnings surprise after the announcement, which a semi-strong efficient market should not allow. Charles Martineau’s 2022 paper found that this drift had disappeared for all but the smallest US companies by 2006, and for those by 2016. Newer work is divided. Two papers from 2025 still find drift, without setting the smallest companies aside. A 2025 working paper replies that they are the reason: for 2001 to 2024 it finds a t of 2.18 for all shares and 1.43 once the smallest are left out. The fair summary is that drift was strong in older data, and that whether it survives, and where, is unsettled.' },
    { list: [
      '<b>The case for efficiency.</b> News is absorbed quickly. Some patterns that were once strong, drift among them, look weaker in recent data. Many professionals fail to beat a simple index: 79% of active US large-company funds trailed the S&amp;P 500 in 2025, and 65% in 2024, according to S&amp;P’s scorecard as reported in March 2026.',
      '<b>The case against.</b> Prices swing more than later dividends seem to justify, as Robert Shiller argued. Trading against an error is costly and risky, so errors can last. And failing to beat the market is not proof that it is right: it may be wrong in ways that are hard to profit from. The same scorecard had only 41% of small-company funds trailing in 2025.',
    ] },
    { p: 'In 2013 Fama and Shiller shared the economics prize in memory of Alfred Nobel, with Lars Peter Hansen, for their work on asset prices. It was not a prize for efficient markets. The next lesson, “Behavioural finance”, takes up the other side in detail.' },
  ],

  formulas: [
    { id: 'me-surprise', name: 'The price move that news should cause',
      tex: String.raw`\text{Move if it happens} = (1 - p)\,\frac{V}{N}, \qquad \text{Move if it does not} = -\,p\,\frac{V}{N}`,
      where: [[String.raw`p`, 'Probability investors gave the news beforehand', ''], [String.raw`V`, 'Value of the news to shareholders', '$'], [String.raw`N`, 'Shares outstanding', 'shares']],
      assumptions: 'Investors agree about the value, and the announcement holds no other surprise.' },
    { id: 'me-ar', name: 'Abnormal return',
      tex: String.raw`AR = R - R_{\text{market}} \qquad \text{or, with a market model,} \qquad AR = R - (\alpha + \beta\,R_{\text{market}})`,
      where: [[String.raw`AR`, 'Abnormal return on the day', '%'], [String.raw`R`, 'The share’s return on the day', '%'], [String.raw`R_{\text{market}}`, 'The market’s return on the day', '%'], [String.raw`\alpha,\ \beta`, 'Intercept and slope fitted on days before the event', '% a day; number']] },
    { id: 'me-t', name: 'Cumulative abnormal return and its t-statistic',
      tex: String.raw`CAR = \sum AR, \qquad t = \frac{CAR}{s\,\sqrt{d}}`,
      where: [[String.raw`CAR`, 'Sum of the abnormal returns in the window', '%'], [String.raw`s`, 'Standard deviation of daily abnormal returns in the earlier (estimation) days', '%'], [String.raw`d`, 'Days in the window', 'days'], [String.raw`t`, 'How many typical moves the result is', '']],
      assumptions: 'Abnormal returns on different days are unrelated and equally variable, and α and β are known exactly.',
      note: 'Because α and β are really estimates, a market model’s t is slightly too large, more so for long windows. Announcement days are also often more volatile than ordinary ones, which has the same effect.' },
    { id: 'me-luck', name: 'Records that luck alone produces',
      tex: String.raw`\text{Expected} = n\,p^{k}, \qquad \Pr(\text{at least one}) = 1 - (1 - p^{k})^{n}`,
      where: [[String.raw`n`, 'Managers or rules tried', ''], [String.raw`p`, 'Chance that one succeeds in one year', ''], [String.raw`k`, 'Years in a row', 'years']],
      assumptions: 'Independent tries. Real funds hold similar shares, so their records are linked.' },
  ],

  examples: [
    { level: 'simple', title: 'How far should the price move?', fictional: true,
      setup: `Harbourline’s contract is worth $${H.news.value} million to its shareholders, who own ${H.shares} million shares. Investors gave it a ${pc(P, 0)}% chance. The share stands at $${f2(MID)}. What should happen to the price if the contract is announced, and if it is lost?`,
      steps: [
        `Value a share: $${H.news.value} million ÷ ${H.shares} million = $${f2(NW.full)}.`,
        `Already in the price: ${pc(P, 0)}% × $${f2(NW.full)} = $${f2(NW.priced)}.`,
        `If it is won, the rest is added: $${f2(NW.full)} − $${f2(NW.priced)} = $${f2(NW.move)}, which is ${pc(NW.predicted)}% of $${f2(MID)}.`,
        `If it is lost, what was in the price comes out: −$${f2(-NW.ifNot)}, or ${pc(NW.ifNot / MID)}%.`,
      ],
      answer: `Up $${f2(NW.move)} (${pc(NW.predicted)}%) if it is won; down $${f2(-NW.ifNot)} (${pc(-NW.ifNot / MID)}%) if it is lost.`,
      interpretation: `Weight the two moves by their chances and they cancel: ${pc(P, 0)}% × $${f2(NW.move)} − ${pc(1 - P, 0)}% × $${f2(-NW.ifNot)} = 0. That is efficiency in miniature. Before the news, nobody could expect to gain by guessing.` },
    { level: 'challenging', title: 'An event study with a pencil', fictional: true,
      setup: `Use the simulated returns below and a normal daily gap between Harbourline and the market of ${pc(SD, 3)}% (the standard deviation over ${A.n} earlier days). Test the announcement day alone, then the announcement day and the next day together.`,
      table: { caption: 'Simulated daily returns', head: ['Day', 'Market', 'Harbourline'], align: ['l', 'r', 'r'], rows: [0, 1].map((d) => [d ? '+1' : '0', `${sp(row(d).market)}%`, `${sp(row(d).stock)}%`]), note: DATA_NOTES.harbourline },
      steps: [
        `Abnormal returns: day 0, ${pc(row(0).stock)} − (${pc(row(0).market)}) = ${sp(row(0).stock - row(0).market)}%; day +1, ${pc(row(1).stock)} − ${pc(row(1).market)} = ${sp(row(1).stock - row(1).market)}%.`,
        `Day 0 alone: t = ${pc(a0.car)} ÷ ${pc(SD, 3)} = ${a0.t.toFixed(2)}.`,
        `Two days: the cumulative abnormal return is ${pc(row(0).stock - row(0).market)} − ${pc(row(1).market - row(1).stock)} = ${pc(a1.car)}%.`,
        `Its yardstick is ${pc(SD, 3)}% × √2 = ${pc(SD * Math.sqrt(2), 3)}%, so t = ${pc(a1.car)} ÷ ${pc(SD * Math.sqrt(2), 3)} = ${a1.t.toFixed(2)}.`,
      ],
      answer: `Day 0: ${sp(a0.car)}%, t = ${a0.t.toFixed(2)}. Days 0 and +1: ${sp(a1.car)}%, t = ${a1.t.toFixed(2)}.`,
      interpretation: `The announcement day’s move is hard to put down to noise; the two-day total is not. Adding a day added noise and a small fall. An analyst who reports only the window that gave the answer they wanted has reported nothing, so the window must be chosen first.` },
    { level: 'applied', title: 'Two analysts, two verdicts, and a star fund', fictional: true,
      setup: `Two analysts study the same ${a21.days} simulated days around Harbourline’s news. One subtracts the market’s return; the other uses a market model fitted on the ${M.n} earlier days (α = ${pc(M.alpha, 4)}% a day, β = ${M.beta.toFixed(3)}, standard deviation ${pc(M.sd, 3)}%). (a) Why do they disagree? (b) A fund advertises that it held Harbourline and has beaten the market ten years in a row. What should you ask? ${DATA_NOTES.harbourline}`,
      steps: [
        `First analyst: ${pc(a21.car)} ÷ (${pc(SD, 3)} × √${a21.days}) gives t = ${a21.t.toFixed(2)}: noise could easily do this. Second: ${pc(m21.car)} ÷ (${pc(M.sd, 3)} × √${a21.days}) gives t = ${m21.t.toFixed(2)}: noise would rarely do this, on the simple formula. (Allowing for the uncertainty in α and β, it is ${t21Full.toFixed(2)}.)`,
        `The gap between the two totals is ${pc(m21.car)} − ${pc(a21.car)} = ${pc(m21.car - a21.car)} points. Most of it, ${pc(gapAlpha)} points, comes from α: the market model expects Harbourline to lose ${pc(-M.alpha, 4)}% every day, and counts not doing so as good news, ${a21.days} times over.`,
        `The other ${pc(gapBeta)} points come from β: the market rose ${pc(mkt21)}% over the period, and the model expects Harbourline to share only ${M.beta.toFixed(3)} of that.`,
        `So the second verdict rests on believing that a weak spell of ${M.n} days is Harbourline’s normal state. That is a thin basis: a daily average over ${M.n} days is itself uncertain by about ${pc(M.sd, 1)}% ÷ √${M.n} = ${pc(M.sd / Math.sqrt(M.n))}%, nearly as much as α. The first rests on believing that Harbourline normally matches the market. Neither can be checked from the ${a21.days} days themselves.`,
        `The fund: ask how many funds there were. Among ${f0(LUCK.funds.n)} with no skill and even chances, ${LF.expected.toFixed(2)} would be expected to show ten straight wins, and there is a ${pc(LF.atLeastOne, 0)}% chance of at least one.`,
      ],
      answer: `(a) They disagree about what is normal, not about what happened; α alone explains ${pc(gapAlpha)} of the ${pc(m21.car - a21.car)} points. (b) Ask how many funds started, whether the ones that closed are counted, what risk was taken, and what happened after the record was first advertised.`,
      interpretation: 'Report both results, say which benchmark you chose in advance and why, and put more weight on the announcement day, where the two agree.' },
  ],

  demo: [
    { widget: 'me-study', intro: `Start with the whole period and the simple benchmark: t = ${a21.t.toFixed(2)}. Switch the benchmark to 1 and the verdict changes. Then shrink the window to day 0 and watch the two benchmarks agree. If you try several windows, count them: that is how accidental findings are made.` },
    { widget: 'me-luck', intro: 'How impressive is a long winning streak? Change the number of managers, their chance of winning a year and the length of the streak.' },
  ],

  mistakes: [
    { title: 'Reading “efficient” as “correct”', html: 'An efficient price can turn out to be far from the mark. The claim is that you could not have known, from information others had, which way it was wrong.' },
    { title: 'Calling a jump on good news a failure of efficiency', html: `A sharp, prompt move is what efficiency predicts. The evidence against it would be a move that others could see coming, or one that carries on afterwards. And a move smaller than the headline value may only mean that part was expected, as with Harbourline’s $${f2(NW.move)} on a $${f2(NW.full)} contract.` },
    { title: 'Using the raw return as the effect of the news', html: `Harbourline’s ${pc(D0.stock)}% on the day hides a market that fell ${pc(-D0.market)}%. Subtract what would have happened anyway.` },
    { title: 'Changing the window or benchmark after seeing the answer', html: 'Try enough versions and one will pass. Fix the design first, or report every version you tried.' },
    { title: 'Reading “not significant” as “no effect”', html: 'A small t says that noise could explain the result. It does not say that nothing happened, least of all over long windows, where only a large effect could show.' },
    { title: 'Treating one winner as proof of skill', html: 'Ask how many started. A record picked out because it is good has to be judged against the best that luck would produce, not against the average.' },
  ],

  application: [
    { p: `<b>Looking behind the curtain.</b> With real data nobody ever learns the true benchmark. Here we can, because we made the series. It was built with β = ${BUILT.beta} and no α at all, so the ${pc(M.alpha)}% a day that the market model found in ${M.n} days was an accident of the sample, and one we searched for. We also put in two effects: a jump of ${pc(BUILT.jump)}% on the day of the news, set equal to the ${sd(NW.move).slice(1)} surprise, and a lean of ${pc(BUILT.lean)}% a day over the ten days to 5 May, as if word had been getting out. Together they come to ${pc(built21)}%. Every ${a21.days}-day total in this lesson is larger, because luck added to it: even with the true benchmark it is ${pc(truth21)}%, with a t of ${truthT.toFixed(2)}.` },
    { p: `Two lessons follow. An analyst can cross the line of 2 partly for a wrong reason, here a false α. And an analyst who finds nothing before the news (t = ${before.t.toFixed(2)}) can miss an effect that is there: ${pc(BUILT.lean * 10, 1)}% over ten days is too small to see when ordinary noise over ten days is ${pc(SD * Math.sqrt(10), 2)}%. The close match between day 0 and the predicted move shows nothing about markets, since we put it there. ${DATA_NOTES.harbourline}` },
    { p: `<b>What skill-free funds look like.</b> We also simulated ${f0(LUCK.funds.n)} funds for ten years, each earning on average ${pc(-FL.meanExcess, 1)}% a year less than the market, as costs would cause. ${DATA_NOTES.funds} None beat the market in all ten years, but ${FL.yearsBeaten[9]} did so in nine of them and ${FL.yearsBeaten[8]} in eight. Take the best fifth of the funds over the first five years: ${FL.transition[0][0]} of the ${FL.transition[0].reduce((a, b) => a + b, 0)}, or ${pc(D.luck.stayedTop, 0)}%, were in the best fifth over the next five. Chance alone would give about 20%. That is what no persistence looks like, and it is the comparison to demand when you are shown a five-year record.` },
    { p: '<b>Four questions for any claim about a market.</b>' },
    { ol: [
      '<b>Compared with what?</b> Which benchmark, and would a reasonable alternative change the answer?',
      '<b>How big against ordinary noise?</b> Ask for the t-statistic, or for the typical size of a day’s move.',
      '<b>How many were tried?</b> Windows, rules, funds: the ones you are not shown matter.',
      '<b>After what costs?</b> A pattern smaller than the spread and the research needed to exploit it is no opportunity.',
    ] },
    { p: 'For a company, the same logic explains why a treasurer watches expectations as closely as results: the market will react to the gap between the two. For most individual investors, the practical message does not depend on who is right about efficiency. If prices are right, paying to pick shares that will beat the market is a waste of money. If they are wrong, someone still has to be better than the professionals at seeing how. Either way, costs are certain and extra returns are not.' },
    { case: 'In this story Harbourline’s price moved as far as the arithmetic said, on the day it said, because it was written that way. Real prices are set by people: they hate losses, follow crowds and hold on to losers. “Behavioural finance” asks how much that matters.' },
  ],

  summary: [
    'Market efficiency says that prices already reflect available information (past prices, public information or all information, by form), so beating the market after costs is hard. It does not say that prices are right.',
    `Only the surprise moves a price: a $${f2(NW.full)} contract that was ${pc(P, 0)}% expected should add $${f2(NW.move)}.`,
    `An event study compares the actual return with a normal one. Harbourline’s announcement day: ${pc(D0.stock)}% − (${pc(D0.market)}%) = ${pc(D0.abnormal)}%.`,
    'A t-statistic asks how many typical moves a result is. Beyond about 2 is unusual for pure noise. For longer windows the yardstick grows with the square root of the days.',
    `Every test of efficiency is also a test of the benchmark. In our chosen, simulated series the same ${a21.days} days give t = ${a21.t.toFixed(2)} or ${m21.t.toFixed(2)}: an illustration of the joint-hypothesis problem, not evidence about real markets.`,
    'Luck produces impressive records when many people try. Ask how many were tried, and whether winners go on winning.',
    'Markets cannot be perfectly efficient, because someone must be paid to gather information. Whether prices still drift after earnings news is disputed.',
  ],

  glossary: [
    { term: 'Event study', def: 'A method that measures the effect of an event on a security’s price by comparing its returns around the event with an estimate of what they would have been without it.' },
    { term: 'Abnormal return', def: 'A security’s actual return minus its normal, or expected, return for the same period, where normal is defined by a chosen benchmark.' },
    { term: 'Cumulative abnormal return', def: 'The sum of a security’s abnormal returns over the days of an event window. Abbreviated CAR.' },
    { term: 'Market model', def: 'An estimate of a security’s normal return as a constant plus a multiple of the market’s return, fitted on earlier data.' },
    { term: 'Joint-hypothesis problem', def: 'The difficulty that any test of market efficiency also tests the model of normal returns used, so an odd result may mean an inefficient market or a wrong model.' },
    { term: 'Post-earnings-announcement drift', def: 'The tendency, strong in older studies and disputed in recent ones, for a share’s price to keep moving in the direction of an earnings surprise for days or months after the announcement.' },
  ],

  references: [
    { text: 'Fama, E. F. (1970). “Efficient Capital Markets: A Review of Theory and Empirical Work”. <i>Journal of Finance</i>, 25(2), 383–417.', url: 'https://doi.org/10.2307/2325486', checked: '2026-12-22' },
    { text: 'MacKinlay, A. C. (1997). “Event Studies in Economics and Finance”. <i>Journal of Economic Literature</i>, 35(1), 13–39.', url: 'https://www.bu.edu/econ/files/2011/01/MacKinlay-1996-Event-Studies-in-Economics-and-Finance.pdf', checked: '2026-12-22' },
    { text: 'Grossman, S. J. &amp; Stiglitz, J. E. (1980). “On the Impossibility of Informationally Efficient Markets”. <i>American Economic Review</i>, 70(3), 393–408. (Catalogue record opened, not the paper.)', url: 'https://ideas.repec.org/p/cla/levarc/1908.html', checked: '2026-12-22' },
    { text: 'Martineau, C. (2022). “Rest in Peace Post-Earnings Announcement Drift”. <i>Critical Finance Review</i>, 11(3–4).', url: 'https://cfr.ivo-welch.org/published/papers/martineau2021rest.pdf', checked: '2026-12-22' },
    { text: 'UCLA Anderson Review. “Is Post-Earnings Announcement Drift a Thing? Again?” (the 2025 papers on each side).', url: 'https://anderson-review.ucla.edu/is-post-earnings-announcement-drift-a-thing-again', checked: '2026-12-22' },
    { text: 'Royal Swedish Academy of Sciences (2013). Announcement of the Sveriges Riksbank Prize in Economic Sciences in Memory of Alfred Nobel (the work of Fama, Hansen and Shiller).', url: 'https://www.kva.se/en/news/ekonomipriset-2013-2/', checked: '2026-12-22' },
    { text: 'InvestmentNews (4 March 2026), on S&amp;P’s SPIVA scorecard for 2025. A news report; S&amp;P also sells the benchmarks.', url: 'https://investmentnews.com/equities/active-managers-stumble-again-in-2025-as-large-caps-dominate/265541', checked: '2026-12-22' },
  ],

  checks: (() => {
    // recomputed from the raw series, without the engine
    const est = S.filter((r) => r.day >= -130 && r.day <= -11), n = est.length;
    const mean = (a) => a.reduce((s, x) => s + x, 0) / a.length;
    const gaps = est.map((r) => r.stock - r.market), g = mean(gaps), s1 = Math.sqrt(gaps.reduce((s, x) => s + (x - g) ** 2, 0) / (n - 1));
    const mx = mean(est.map((r) => r.market)), my = mean(est.map((r) => r.stock));
    const beta = est.reduce((s, r) => s + (r.market - mx) * (r.stock - my), 0) / est.reduce((s, r) => s + (r.market - mx) ** 2, 0), alpha = my - beta * mx;
    const s2 = Math.sqrt(est.reduce((s, r) => s + (r.stock - alpha - beta * r.market) ** 2, 0) / (n - 2));
    const ev = (a, b) => S.filter((r) => r.day >= a && r.day <= b);
    const car1 = (a, b) => ev(a, b).reduce((s, r) => s + r.stock - r.market, 0) * 100, t1 = (a, b) => car1(a, b) / (s1 * 100 * Math.sqrt(ev(a, b).length));
    const car2 = (a, b) => ev(a, b).reduce((s, r) => s + r.stock - alpha - beta * r.market, 0) * 100, t2 = (a, b) => car2(a, b) / (s2 * 100 * Math.sqrt(ev(a, b).length));
    const m21sum = ev(-10, 10).reduce((s, r) => s + r.market, 0) * 100, s21sum = ev(-10, 10).reduce((s, r) => s + r.stock, 0) * 100;
    return [
      { what: 'Contract a share', value: 54 / 18, shown: 3.00 }, { what: 'Already priced', value: 3 * 0.4, shown: 1.20 }, { what: 'The move', value: 3 * 0.6, shown: 1.80 }, { what: 'The move %', value: 1.8 / 58.24 * 100, shown: 3.09 }, { what: 'If lost %', value: -1.2 / 58.24 * 100, shown: -2.06 }, { what: 'Moves cancel', value: 0.4 * 1.8 - 0.6 * 1.2, shown: 0 },
      { what: 'Day 0 close', value: 58.24 * 1.0255, shown: 59.73 }, { what: 'Day 0 rise', value: 58.24 * 0.0255, shown: 1.49 }, { what: 'Day 0 abnormal', value: 2.55 + 0.60, shown: 3.15 }, { what: 'Day 0 abnormal in dollars', value: 0.0315 * 58.24, shown: 1.83 },
      { what: 'Day −1 abnormal', value: 0.33 - 0.91, shown: -0.58 }, { what: 'Day +1 abnormal', value: -0.51 - 0.17, shown: -0.68 }, { what: 'Day +2 abnormal', value: -2.77 + 2.47, shown: -0.30 },
      { what: 'Estimation days', value: n, shown: 120 }, { what: 'Daily sd', value: s1 * 100, shown: 1.102, tol: 0.0005 }, { what: 'Two-day yardstick', value: s1 * 100 * Math.SQRT2, shown: 1.558, tol: 0.0005 }, { what: '21-day yardstick', value: s1 * 100 * Math.sqrt(21), shown: 5.048, tol: 0.0005 },
      { what: 't, day 0', value: t1(0, 0), shown: 2.86 }, { what: 'CAR 0 to 1', value: car1(0, 1), shown: 2.47 }, { what: 't 0 to 1', value: t1(0, 1), shown: 1.59 }, { what: 'CAR before', value: car1(-10, -1), shown: 2.54 }, { what: 't before', value: t1(-10, -1), shown: 0.73 }, { what: 'CAR after', value: car1(1, 10), shown: 1.92 }, { what: 't after', value: t1(1, 10), shown: 0.55 }, { what: 'CAR 21 days', value: car1(-10, 10), shown: 7.61 }, { what: 't 21 days', value: t1(-10, 10), shown: 1.51 },
      { what: 'α % a day', value: alpha * 100, shown: -0.1104, tol: 0.00005 }, { what: 'β', value: beta, shown: 0.874, tol: 0.0005 }, { what: 'Market-model sd', value: s2 * 100, shown: 1.101, tol: 0.0005 }, { what: 'Market model, day 0', value: car2(0, 0), shown: 3.18 }, { what: 'Its t', value: t2(0, 0), shown: 2.89 }, { what: 'Market model, 21 days', value: car2(-10, 10), shown: 10.45 }, { what: 'Its t, 21 days', value: t2(-10, 10), shown: 2.07 },
      { what: 'The gap', value: car2(-10, 10) - car1(-10, 10), shown: 2.84 }, { what: 'The gap from α', value: -alpha * 100 * 21, shown: 2.32 }, { what: 'Market over 21 days', value: m21sum, shown: 4.12 }, { what: 'The gap from β', value: (1 - beta) * m21sum, shown: 0.52 },
      { what: 'Market model t, 21 days, with estimation error', value: car2(-10, 10) / (s2 * 100 * Math.sqrt(21 + 21 ** 2 / n + (m21sum / 100 - 21 * mx) ** 2 / est.reduce((s, r) => s + (r.market - mx) ** 2, 0))), shown: 1.91 }, { what: 'Uncertainty of a 120-day average', value: s2 * 100 / Math.sqrt(120), shown: 0.10 }, { what: 'Planted effects together', value: 3.09 + 10 * 0.21, shown: 5.19 }, { what: 'Ten-day yardstick', value: s1 * 100 * Math.sqrt(10), shown: 3.48 },
      { what: 'True-benchmark CAR', value: s21sum - 0.9 * m21sum, shown: 8.02 }, { what: 'True-benchmark t', value: (s21sum - 0.9 * m21sum) / (1.2 * Math.sqrt(21)), shown: 1.46 }, { what: 'Planted lean, ten days', value: 0.21 * 10, shown: 2.1 },
      { what: 'One in …', value: 2 ** 10, shown: 1024 }, { what: 'Expected streaks', value: 1000 / 1024, shown: 0.98 }, { what: 'At least one %', value: (1 - (1 - 1 / 1024) ** 1000) * 100, shown: 62, tol: 0.5 }, { what: 'Rules, at least one %', value: (1 - 0.95 ** 20) * 100, shown: 64, tol: 0.5 },
      { what: 'Research, cents a share', value: 40000 / 100000 * 100, shown: 40 }, { what: 'As % of the price', value: 0.4 / 58.24 * 100, shown: 0.7, tol: 0.05 },
      { what: 'Funds: nine years', value: FL.yearsBeaten[9], shown: 5 }, { what: 'Funds: eight years', value: FL.yearsBeaten[8], shown: 13 }, { what: 'Funds: ten years', value: FL.yearsBeaten[10], shown: 0 }, { what: 'Stayed in the top fifth %', value: 44 / 200 * 100, shown: 22 }, { what: 'Funds’ average shortfall', value: 0.8, shown: 0.8 },
    ];
  })(),
};
