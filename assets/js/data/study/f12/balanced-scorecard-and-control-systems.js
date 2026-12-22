// balanced-scorecard-and-control-systems.js — F12 · Balanced scorecard and control systems. Content only; exercises are
// in balanced-scorecard-and-control-systems.ex.js.
// Figures from case.js: SCORECARD_2031 and DERIVED.scorecard (the 2030 targets and actuals, weights and 2031 targets;
// the roastery's cost per kg and ROI actuals come from DERIVED.actual), PERFORMANCE and DERIVED.performance (ROI at
// Kilnworth transfer prices), DERIVED.lanternEbitda (where the EBITDA target and actual come from) and F07's FORECAST
// (its 2030 and 2031 margins). Every attainment and score is recomputed by hand in `checks`. The hotel housekeeping
// scorecard in the applied example is fictional and defined there. Narrative added here (fictional): Lantern's mission
// line, its boundary rules (no coffee below 80 on the cupping table leaves the roastery; wholesale credit no longer than
// 30 days), Kwame's and Farah's monthly reviews and the board's February 2031 choices about the scorecard and bonuses.
import { PERFORMANCE, PACKING_UPGRADE, DERIVED as D } from './case.js?v=51';
import { FORECAST as F07 } from '../f07/case.js?v=51';
import * as M from '../../../core/managerial.js?v=51';

const f0 = (x) => Math.round(x).toLocaleString('en-US');
const f1 = (x) => x.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const f2 = (x) => x.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const pc = (x, d = 1) => (x * 100).toFixed(d);

const S = D.scorecard, P = S.perspectives;
const by = (start) => S.measures.find((m) => m.name.startsWith(start));
/** How each measure is printed (targets, actuals, 2031 targets). */
const show = (m, x) => {
  if (m.name.startsWith('Roastery cost')) return `$${f2(x)}`;
  if (m.name.startsWith('Roastery ROI')) return `${pc(x, 2)}%`;
  if (m.name.startsWith('Lantern EBITDA')) return `${pc(x, 1)}%`;
  if (/share|deliveries|turnover/i.test(m.name)) return `${pc(x, 0)}%`;
  if (m.name.startsWith('Yield')) return x.toFixed(3);
  if (m.name.startsWith('Average cupping')) return x.toFixed(1);
  return f0(x);
};
const ORDER = ['Financial', 'Customer', 'Internal process', 'Learning and growth'];
const W = S.measures.reduce((s, m) => s + m.weight, 0);
const turnover = by('Staff turnover'), training = by('Barista training'), accounts = by('Wholesale accounts'), yieldM = by('Yield'), cupping = by('Average cupping'), onTime = by('On-time');
const roiM = by('Roastery ROI'), costM = by('Roastery cost'), ebitdaM = by('Lantern EBITDA');
const EB = D.lanternEbitda;   // Lantern's 2030 EBITDA, revenue and margin: F07's forecast, the budget and the result with the roastery
const cafeShort = Object.values(D.cafes.reports).reduce((s, r) => s + r.report.income.total, 0);   // cafés' income below budget
const ifMet = (m) => (S.score * W - m.weight * m.attainment + m.weight * 1) / W;   // score if one measure had exactly met target

// ---- the fictional hotel's housekeeping scorecard (applied example)
const HOTEL = {
  cut: [
    { perspective: 'Financial', name: 'Cost per room cleaned', target: 14.00, actual: 12.60, weight: 2, higherIsBetter: false },
    { perspective: 'Internal process', name: 'Rooms passing inspection', target: 0.95, actual: 0.93, weight: 1 },
    { perspective: 'Customer', name: 'Cleanliness complaints per 1,000 stays', target: 4, actual: 5, weight: 1, higherIsBetter: false },
    { perspective: 'Learning and growth', name: 'Training hours per housekeeper', target: 20, actual: 8, weight: 1 },
  ],
  keep: [
    { perspective: 'Financial', name: 'Cost per room cleaned', target: 14.00, actual: 13.30, weight: 2, higherIsBetter: false },
    { perspective: 'Internal process', name: 'Rooms passing inspection', target: 0.95, actual: 0.96, weight: 1 },
    { perspective: 'Customer', name: 'Cleanliness complaints per 1,000 stays', target: 4, actual: 3.5, weight: 1, higherIsBetter: false },
    { perspective: 'Learning and growth', name: 'Training hours per housekeeper', target: 20, actual: 20, weight: 1 },
  ],
};
const HC = M.scorecard({ measures: HOTEL.cut }), HK = M.scorecard({ measures: HOTEL.keep });

// ---- independent recomputations
const att = (t, a, lower) => Math.min(1.2, lower ? t / a : a / t);
const chk = {
  financial: (2 * 29 / 28.967384764150946 + 2 * 0.21763114873417713 / 0.2 + 0.126 / 0.135) / 5,
  customer: (4350 / 4000 + 10 / 9 + 0.43 / 0.45) / 3,
  process: (2 * att(1.19, 1.205, true) + att(84, 85.1) + att(0.95, 0.92)) / 4,
  learning: (att(400, 452) + att(0.25, 0.31, true) + att(1, 1)) / 3,
  hotelCut: (2 * (14 / 12.6) + 0.93 / 0.95 + 4 / 5 + 8 / 20) / 5,
  hotelKeep: (2 * (14 / 13.3) + 0.96 / 0.95 + 4 / 3.5 + 1) / 5,
};

const strategyMap = `<svg viewBox="0 0 720 450" xmlns="http://www.w3.org/2000/svg" font-family="inherit" font-size="12">
<defs><marker id="bc-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="var(--ink-3)"/></marker></defs>
<g fill="var(--ink)" font-weight="600">
<text x="10" y="52">Financial</text><text x="10" y="162">Customer</text><text x="10" y="272">Internal process</text><text x="10" y="382">Learning and</text><text x="10" y="397">growth</text>
</g>
<g fill="none" stroke="var(--rule-strong)" stroke-width="1.2">
<rect x="140" y="25" width="180" height="50" rx="6"/><rect x="335" y="25" width="180" height="50" rx="6"/><rect x="530" y="25" width="180" height="50" rx="6"/>
<rect x="140" y="135" width="180" height="50" rx="6"/><rect x="335" y="135" width="180" height="50" rx="6"/><rect x="530" y="135" width="180" height="50" rx="6"/>
<rect x="140" y="245" width="180" height="50" rx="6"/><rect x="335" y="245" width="180" height="50" rx="6"/><rect x="530" y="245" width="180" height="50" rx="6"/>
<rect x="140" y="355" width="180" height="50" rx="6"/><rect x="335" y="355" width="180" height="50" rx="6"/><rect x="530" y="355" width="180" height="50" rx="6"/>
</g>
<g fill="var(--ink)" text-anchor="middle">
<text x="230" y="46">Roast for less than</text><text x="230" y="62">Kilnworth charges</text>
<text x="425" y="46">Earn above the 12% hurdle</text><text x="425" y="62">(ROI, residual income)</text>
<text x="620" y="46">Grow EBITDA, keep</text><text x="620" y="62">covenant headroom</text>
<text x="230" y="156">Loyal café customers</text><text x="230" y="172">(loyalty members)</text>
<text x="425" y="156">Repeat online buyers</text><text x="425" y="172">(repeat orders)</text>
<text x="620" y="156">Wholesale accounts</text><text x="620" y="172">kept and won</text>
<text x="230" y="266">Consistent quality</text><text x="230" y="282">(cupping, no scorched batches)</text>
<text x="425" y="266">Efficient roasting</text><text x="425" y="282">(yield)</text>
<text x="620" y="266">Reliable delivery</text><text x="620" y="282">(on time)</text>
<text x="230" y="376">Certified roasters</text><text x="230" y="392">(certifications)</text>
<text x="425" y="376">Skilled baristas</text><text x="425" y="392">(training hours)</text>
<text x="620" y="376">A stable team</text><text x="620" y="392">(staff turnover)</text>
</g>
<g stroke="var(--ink-3)" stroke-width="1.4" fill="none" marker-end="url(#bc-arrow)">
<line x1="230" y1="355" x2="230" y2="297"/><line x1="230" y1="355" x2="415" y2="297"/>
<polyline points="350,355 325,300 325,240 295,187"/>
<line x1="620" y1="355" x2="620" y2="297"/><line x1="620" y1="355" x2="440" y2="297"/>
<line x1="230" y1="245" x2="230" y2="187"/><line x1="230" y1="245" x2="415" y2="187"/><line x1="245" y1="245" x2="610" y2="187"/>
<line x1="620" y1="245" x2="620" y2="187"/>
<polyline points="350,245 330,190 330,130 300,77"/>
<line x1="230" y1="135" x2="610" y2="77"/><line x1="425" y1="135" x2="615" y2="77"/><line x1="620" y1="135" x2="440" y2="77"/>
</g>
</svg>`;

export default {
  slug: 'balanced-scorecard-and-control-systems',
  title: 'Balanced scorecard and control systems',
  blurb: 'Build Lantern’s 2031 balanced scorecard and strategy map, score 2030 against it, and design controls that steer people towards the strategy without inviting them to game the numbers.',
  status: 'reviewed',
  objectives: [
    'Explain why financial measures alone can mislead managers, using leading and lagging indicators.',
    'Build a balanced scorecard and strategy map for a strategy, with measures, targets and weights in four perspectives.',
    'Calculate attainment for measures where higher and lower are better, and a weighted, capped scorecard score.',
    'Distinguish results, action, personnel and cultural controls, and Simons’s four levers of control.',
    'Recognise budget games, slack and measure gaming, and explain the Beyond Budgeting critique.',
  ],
  prerequisites: [
    { lesson: 'f12/responsibility-centres-and-transfer-pricing', why: 'The scorecard’s financial measures include the roastery’s ROI at Kilnworth transfer prices.' },
    { lesson: 'f12/master-budget', why: 'Budget games build on participative budgeting and budgetary slack.' },
  ],
  case: 'lantern',

  concept: [
    { case: `February 2031. On the numbers Hollis Avery likes best, the roastery’s first year went well: its return on investment at Kilnworth transfer prices was ${show(roiM, roiM.actual)} against a ${show(roiM, roiM.target)} target, and its full cost per kilogram, ${show(costM, costM.actual)}, came in just under the ${show(costM, costM.target)} target. Kwame Asante is less pleased. Kwame’s roasts used ${show(yieldM, yieldM.actual)} kg of green coffee per roasted kilogram against a standard of ${show(yieldM, yieldM.target)}, ${show(onTime, onTime.actual)} of wholesale deliveries arrived on time against ${show(onTime, onTime.target)}, and ${show(turnover, turnover.actual)} of Lantern’s staff left during the year. An ROI buries the extra green coffee inside one figure and says nothing about the late deliveries or the departures, though both are likely to cost money later.` },
    { p: 'Financial measures report what has already happened. Profit and ROI are <g>Lagging indicator</g>s: they record the results of last year’s decisions. They also reward short-term moves that hurt later: cut barista training, skip the roaster’s maintenance or push a wholesale delivery out half-packed, and this year’s profit rises while next year’s customers, quality and staff suffer. A manager judged on financial results alone has every reason to make those moves.' },
    { p: 'A <g>Leading indicator</g> moves before the outcome and, if the link holds, tells you where the outcome is heading. Barista training should lead café loyalty; yield leads cost per kilogram; on-time delivery leads whether wholesale accounts stay. The <g>Balanced scorecard</g> puts leading and lagging measures side by side, so that a manager cannot improve one by quietly damaging the other.' },
    { quote: { text: 'What you measure is what you get.', cite: 'Kaplan and Norton (1992), <i>Harvard Business Review</i>' } },
    { p: 'Measures shape behaviour, so choosing them is part of a wider task: designing a <g>Management control system</g>, the whole set of measures, rules, people practices and shared values that leads people to act in the organisation’s interest. The scorecard is one part of that system. This lesson builds Lantern’s, then looks at the rest.' },
  ],

  theory: [
    { h: 'Four perspectives, linked by cause and effect' },
    { p: 'Robert Kaplan and David Norton proposed the balanced scorecard in a 1992 <i>Harvard Business Review</i> article and developed it in a 1996 book. It looks at the business from four perspectives. The <b>financial</b> perspective asks how the business looks to its owners. The <b>customer</b> perspective asks how customers see it. The <b>internal process</b> perspective asks what the business must do well. The <b>learning and growth</b> perspective (the 1992 article called it innovation and learning) asks whether its people and systems can keep improving. Financial and customer objectives describe the outcomes wanted; internal process and learning objectives describe how the business will achieve them.' },
    { p: 'The perspectives are not four separate lists. They are a chain of hypotheses about cause and effect: if Lantern trains and keeps good people, its roasting and service improve; if those improve, customers come back and wholesale accounts stay; if customers stay, profit and return follow. Kaplan and Norton’s later book, <i>Strategy Maps</i> (2004), draws that chain as a <g>Strategy map</g>, so that managers can see, and test, the logic of their strategy.' },
    { figure: { svg: strategyMap,
      caption: 'Lantern’s strategy map for 2031 (fictional case): roast quality coffee in-house, keep café and online customers loyal and grow wholesale. Most objectives have a measure on the scorecard; residual income, covenant headroom and scorched batches are reported outside it.',
      alt: 'A strategy map in four rows, read from bottom to top. Learning and growth: certified roasters (certifications), skilled baristas (training hours) and a stable team (staff turnover). Certified roasters and a stable team lead up to internal process: consistent quality (cupping, no scorched batches), efficient roasting (yield) and reliable delivery (on time). Skilled baristas lead directly to loyal café customers. Arrows from quality and delivery lead up to customer: loyal café customers (loyalty members), repeat online buyers (repeat orders) and wholesale accounts kept and won. Arrows lead up to financial: roast for less than Kilnworth charges, earn above the 12% hurdle (ROI and residual income), and grow EBITDA while keeping covenant headroom. Efficient roasting also leads directly to roasting for less than Kilnworth charges.' } },
    { p: `Read the map from the bottom. Certified roasters lead to consistent quality, and a stable team to efficient roasting and reliable delivery; skilled baristas win café customers directly; quality and reliable delivery keep wholesale accounts; efficient roasting leads straight to a lower cost per kilogram. Ana also watches <g>Covenant headroom</g> on Coastline Bank’s current-ratio covenant, because a profitable year that drains cash can still breach it.` },

    { h: 'Lantern’s scorecard: measures, targets and weights' },
    { p: `Each objective needs a measure with an exact definition, a target, a direction (is higher or lower better?) and an owner: a <g>Key performance indicator</g>. Lantern’s board chose twelve, three per perspective, and weighted them: ${P.Financial.weight} of the ${W} weight points go to the financial perspective, ${P['Internal process'].weight} to internal process and ${P.Customer.weight} each to customers and to learning and growth. The table scores 2030 against its targets.` },
    { table: {
      caption: 'Lantern’s balanced scorecard: 2030 targets and actuals, and 2031 targets',
      head: ['Perspective', 'Measure (weight)', '2030 target', '2030 actual', 'Attainment', '2031 target'],
      rows: ORDER.flatMap((p) => S.measures.filter((m) => m.perspective === p).map((m) => [p, `${m.name}${m.higherIsBetter ? '' : ', lower is better'} (${m.weight})`, show(m, m.target), show(m, m.actual), `${pc(m.attainment)}%`, show(m, m.target2031)])),
      align: ['l', 'l', 'r', 'r', 'r', 'r'],
      note: 'Fictional case. Attainment is actual ÷ target when higher is better and target ÷ actual when lower is better, capped at 120%. Roastery cost per kg is actual full cost; ROI uses Kilnworth transfer prices on average assets of $' + f0(D.performance.assets) + '.' } },

    { h: 'Scoring: attainment, weights and the cap' },
    { p: 'To turn twelve measures into a judgement, each is converted to an <b>attainment</b>, the share of the target achieved, so that measures in dollars, percentages and hours can be compared. When higher is better, attainment is actual ÷ target; when lower is better, it is target ÷ actual, so that beating a cost target scores above 100%. Lantern caps each attainment at 120%, so that one spectacular measure cannot carry the rest.' },
    { p: `Attainment depends on how a measure is framed, so do not read too much into small differences between measures. Staff turnover of ${show(turnover, turnover.actual)} against ${show(turnover, turnover.target)} scores ${pc(turnover.attainment)}%; the same facts stated as retention, ${pc(1 - turnover.actual, 0)}% against ${pc(1 - turnover.target, 0)}%, would score ${pc((1 - turnover.actual) / (1 - turnover.target))}%.` },
    { math: String.raw`\text{Score} = \frac{\sum_i w_i \, \min\!\left(a_i,\ 1.2\right)}{\sum_i w_i}, \qquad a_i = \frac{\text{actual}_i}{\text{target}_i}\ \text{or}\ \frac{\text{target}_i}{\text{actual}_i}` },
    { table: {
      caption: 'Lantern’s 2030 results by perspective',
      head: ['Perspective', 'Weight', 'Measures met', 'Weighted attainment'],
      rows: ORDER.map((p) => [p, f0(P[p].weight), `${P[p].met} of ${P[p].measures}`, `${pc(P[p].attainment)}%`]),
      foot: [['Whole scorecard', f0(W), `${S.met} of ${S.of}`, `${pc(S.score)}%`]],
      align: ['l', 'r', 'r', 'r'],
      note: 'Fictional case. Weighted attainment = Σ weight × attainment ÷ Σ weight, within the perspective or across all twelve measures.' } },
    { p: `The overall score, ${pc(S.score)}%, says Lantern beat its targets on average. It also hides most of what Kwame worried about. Five of the twelve measures were missed, at least one in every perspective, and staff turnover scored only ${pc(turnover.attainment)}%. The customer and financial perspectives, both above 100% overall, more than made up for the shortfalls in process and people. Had turnover met its target exactly, the score would have been ${pc(ifMet(turnover))}%. A single score lets strong measures compensate for weak ones; that is convenient for a bonus formula and dangerous for management. Read the perspectives and the misses, not just the total.` },

    { h: 'Setting targets and weights' },
    { p: `Targets should stretch but stay believable, and they should rest on evidence: last year’s actual, an engineering standard (the yield standard of ${yieldM.target.toFixed(2)} green kg per roasted kg is the 16% roast loss, 1 ÷ 0.84, rounded), an outside benchmark (Kilnworth’s price is the ceiling for the roastery’s cost per kilogram) or what the strategy needs (${show(accounts, accounts.target2031)} wholesale accounts by the end of 2031). Weights say what the board cares about most, and they steer behaviour as strongly as the measures do. Lantern’s board gave the financial perspective ${pc(P.Financial.weight / W, 0)}% of the weight because Hollis’s investment is judged on it, and doubled yield’s weight because every extra gram of green coffee per roasted kilogram is paid for on the whole year’s output. Overlap adds hidden weight: yield also moves the cost per kilogram and ROI, so green coffee counts for more than its own two points. A target its owner cannot influence, or a weight nobody can explain, is likely to be ignored or resented.` },
    { p: `Evidence also goes out of date. F07’s forecast, made before the roastery, put Lantern’s 2030 EBITDA margin at ${pc(EB.f07.margin)}%. The roastery’s budget adds $${f0(EB.budget.ebitda - EB.f07.ebitda)} of EBITDA (Kilnworth’s coffee no longer bought plus wholesale sales, less the roastery’s costs before depreciation and its internal occupancy charge) and $${f0(EB.budget.revenue - EB.f07.revenue)} of wholesale revenue, so the budget was $${f0(EB.budget.ebitda)} on revenue of $${f0(EB.budget.revenue)}: the ${show(ebitdaM, ebitdaM.target)} target. The year came in at ${show(ebitdaM, ebitdaM.actual)}, because the roastery earned less than budgeted and the cafés fell $${f0(cafeShort)} short of theirs (the rest of Lantern is taken as forecast). Against F07’s old figure, that miss would have looked like a success.` },
    { h: 'Leading or lagging, and testing the links' },
    { p: 'Whether a measure leads or lags depends on what it is meant to predict. Yield lags Kwame’s roasting practice but leads the roastery’s cost per kilogram; loyalty membership lags café service but leads café sales. The links on the strategy map are hypotheses, so test them: if training hours rise year after year while loyalty does not, either the training or the link is wrong. A correlation between two measures over a few months is not proof that one causes the other; other changes (a road closure, a new competitor) may drive both.' },

    { h: 'Control systems beyond the scorecard' },
    { p: 'A scorecard is a <b>results control</b>: it defines the outcomes wanted and rewards people for achieving them. Kenneth Merchant and Wim Van der Stede group the other tools a management control system can use into three more kinds. Results controls work when the outcome is measurable and the person can influence it; when they cannot, the other kinds carry the load.' },
    { define: [
      ['<g>Results control</g>', 'Reward or hold people to account for outcomes: the scorecard, the roastery’s ROI, Farah’s café budgets.'],
      ['<g>Action control</g>', 'Prescribe, review or restrict the actions themselves: every batch is cupped before it is packed; Ana signs off any spending over the budget.'],
      ['<g>Personnel control</g>', 'Hire, train and equip people who will do the right thing unprompted: hiring a certified head roaster, barista training.'],
      ['<g>Cultural control</g>', 'Shared values and peer expectations: the weekly cupping where the whole team tastes the week’s roasts and says what they think.'],
    ] },
    { p: 'Robert Simons’s <i>Levers of Control</i> (1995) asks a different question: how do senior managers balance freedom to innovate with the need for control? Simons describes four levers, used together.' },
    { list: [
      '<b><g>Belief system</g>s</b> communicate core values and purpose: mission statements and credos. Lantern’s is a single line on the roastery wall: coffee roasted here and served fresh.',
      '<b><g>Boundary system</g>s</b> mark what is off limits: codes of conduct and hard rules. No coffee scoring below 80 on the cupping table leaves the roastery; no wholesale customer gets more than 30 days’ credit.',
      '<b><g>Diagnostic control system</g>s</b> monitor performance against targets and correct deviations: budgets, variance reports, the scorecard. Kwame and Farah review them monthly and raise only exceptions.',
      '<b><g>Interactive control system</g>s</b> are the few measures senior managers discuss personally and often, because they bear on strategic uncertainty. For Ana and Hollis that is wholesale growth and Kilnworth’s prices: whether in-house roasting stays worth it.',
    ] },

    { h: 'Budget games and slack' },
    { p: `When pay depends on hitting a budget, people game the budget. The master-budget lesson described <g>Budgetary slack</g>: under <g>Participative budgeting</g>, a manager who will be judged against the budget has reason to set it low. Michael Jensen (2003) argued that the cause is not budgeting but paying people for hitting budget targets: it rewards lying when targets are set and gaming once they are set, such as pulling sales into this year when the target is in reach, or pushing them into next year when it is not. Jensen’s remedy was to take the target out of the pay formula: pay rises in a straight line with performance, with no jump, floor or cap, whatever the budget says, so there is nothing to gain from moving the target or the timing of results.` },
    { p: `Measures invite the same gaming. Once a measure becomes a target, people can improve the number without improving the thing it was meant to track. Kwame could hit on-time delivery by shipping half an order on time and the rest later; cafés could log training hours that teach nothing; staff turnover can be held down by never letting anyone go. Defences include pairing measures that pull against each other (on-time and complete deliveries; cost per kilogram and cupping score), auditing how measures are produced, and changing measures that have stopped meaning anything.` },

    { h: 'The critique: Beyond Budgeting' },
    { p: `Jeremy Hope and Robin Fraser’s <i>Beyond Budgeting</i> (2003) goes further. They argued that the annual budget acts as a fixed performance contract that invites exactly these games and that it undermines decentralised management, so it should be abandoned. In its place they proposed targets set relative to peers and external benchmarks over two to three years, performance judged with hindsight against what turned out to be possible, <g>Rolling budget</g>-style forecasts that always look five quarters ahead, and resources made available as they are needed rather than allocated a year ahead. Their example is the Swedish bank Svenska Handelsbanken, which gave up budgeting in the early 1970s and whose branches competed with each other on relative measures. Most businesses keep budgets for planning while borrowing these ideas for performance evaluation.` },

    { h: 'Non-financial and sustainability measures' },
    { p: 'Many businesses now add environmental and social measures to their scorecards. The same rules apply to them as to any measure: each needs an exact definition, an owner, a target and a believable link to the strategy, and each can be gamed. A roastery might track the energy used per roasted kilogram, the share of green coffee bought under a certification scheme, or the share of packaging that can be recycled. Lantern has none of these on its 2031 scorecard; if it adds one, it should be because the measure leads somewhere on the strategy map, not because it is easy to count.' },
  ],

  formulas: [
    { id: 'bc-attain', name: 'Attainment of a scorecard measure',
      tex: String.raw`a = \min\!\left(\frac{\text{Actual}}{\text{Target}},\ c\right)\ \text{(higher is better)};\quad a = \min\!\left(\frac{\text{Target}}{\text{Actual}},\ c\right)\ \text{(lower is better)}`,
      where: [[String.raw`a`, 'Attainment: the share of the target achieved', '%'], [String.raw`c`, 'The cap on attainment (Lantern: 120%)', '%']],
      assumptions: 'Targets are positive; the cap stops one measure from carrying the score.',
      note: 'An attainment of 100% or more means the target was met.' },
    { id: 'bc-score', name: 'Weighted scorecard score',
      tex: String.raw`\text{Score} = \frac{\sum_i w_i a_i}{\sum_i w_i}`,
      where: [[String.raw`w_i`, 'Weight of measure i', ''], [String.raw`a_i`, 'Capped attainment of measure i', '%']],
      assumptions: 'Weights reflect the board’s priorities; the same formula gives each perspective’s score.',
      note: 'A high score can hide a failing perspective: always read the measures missed.' },
  ],

  examples: [
    { level: 'simple', title: 'Attainment when higher is better, when lower is better, and the cap', fictional: true,
      setup: `Score three of Lantern’s 2030 measures: barista training hours (target ${show(training, training.target)}, actual ${show(training, training.actual)}), staff turnover (lower is better; target ${show(turnover, turnover.target)}, actual ${show(turnover, turnover.actual)}) and wholesale accounts retained (target ${show(accounts, accounts.target)}, actual ${show(accounts, accounts.actual)}). Then say what attainment training would have scored at 520 hours.`,
      steps: [
        `Training, higher is better: ${show(training, training.actual)} ÷ ${show(training, training.target)} = ${pc(training.attainment)}%. Met.`,
        `Turnover, lower is better: target ÷ actual = ${show(turnover, turnover.target)} ÷ ${show(turnover, turnover.actual)} = ${pc(turnover.attainment)}%. Missed: more people left than planned, so attainment is below 100%.`,
        `Accounts: ${show(accounts, accounts.actual)} ÷ ${show(accounts, accounts.target)} = ${pc(accounts.attainment)}%. Met.`,
        `At 520 hours, 520 ÷ 400 = ${pc(520 / 400)}%, but the cap holds it at 120%: extra training beyond that cannot make up for other misses.`,
      ],
      answer: `${pc(training.attainment)}%, ${pc(turnover.attainment)}% and ${pc(accounts.attainment)}%; 520 hours would score the 120% cap.`,
      interpretation: 'Inverting the ratio for lower-is-better measures puts every measure on the same scale, where 100% means the target was hit exactly.' },
    { level: 'challenging', title: 'Lantern’s internal-process score and the whole scorecard', fictional: true,
      setup: `The internal-process perspective has three measures: yield (lower is better, weight ${yieldM.weight}; target ${show(yieldM, yieldM.target)}, actual ${show(yieldM, yieldM.actual)}), average cupping score (weight ${cupping.weight}; target ${show(cupping, cupping.target)}, actual ${show(cupping, cupping.actual)}) and on-time wholesale deliveries (weight ${onTime.weight}; target ${show(onTime, onTime.target)}, actual ${show(onTime, onTime.actual)}). Find the perspective’s score, then explain how the whole scorecard can exceed 100% with five measures missed.`,
      steps: [
        `Attainments: yield ${show(yieldM, yieldM.target)} ÷ ${show(yieldM, yieldM.actual)} = ${pc(yieldM.attainment, 2)}%; cupping ${show(cupping, cupping.actual)} ÷ ${show(cupping, cupping.target)} = ${pc(cupping.attainment, 2)}%; on time ${show(onTime, onTime.actual)} ÷ ${show(onTime, onTime.target)} = ${pc(onTime.attainment, 2)}%.`,
        `Weighted: (${yieldM.weight} × ${pc(yieldM.attainment, 2)}% + ${pc(cupping.attainment, 2)}% + ${pc(onTime.attainment, 2)}%) ÷ ${P['Internal process'].weight} = ${pc(P['Internal process'].attainment, 2)}%. Yield counts twice because it drives the roastery’s cost.`,
        `Across all four perspectives: (${ORDER.map((p) => `${P[p].weight} × ${pc(P[p].attainment, 2)}%`).join(' + ')}) ÷ ${W} = ${pc(S.score, 2)}%.`,
        `Five measures missed (${S.measures.filter((m) => !m.met).map((m) => m.name.split(' (')[0].toLowerCase().replace('lantern ebitda', 'Lantern’s EBITDA')).join(', ')}), but the customer perspective’s ${pc(P.Customer.attainment, 2)}% (weight ${P.Customer.weight}) and the financial perspective’s ${pc(P.Financial.attainment, 2)}% (weight ${P.Financial.weight}) more than offset the two perspectives below 100%.`,
      ],
      answer: `Internal process ${pc(P['Internal process'].attainment, 2)}% (one of three met); whole scorecard ${pc(S.score, 2)}% with ${S.met} of ${S.of} measures met.`,
      interpretation: 'The process measures are where next year’s cost and customer results come from. A board that read only the overall score would miss the one perspective that is below target on two of its three measures.' },
    { level: 'applied', title: 'Why a hotel added a scorecard to its cost target', fictional: true,
      setup: 'A hotel’s housekeeping manager (fictional) is judged on cost per room cleaned, target $14.00. Faced with a tight year, the manager considers cutting training to 8 hours per housekeeper. The hotel’s scorecard weights cost 2 and inspection pass rate, cleanliness complaints per 1,000 stays and training hours 1 each.',
      table: { head: ['Measure (weight)', 'Target', 'Cut training', 'Keep training'], rows: [
        ['Cost per room cleaned, lower is better (2)', '$14.00', '$12.60', '$13.30'],
        ['Rooms passing inspection (1)', '95%', '93%', '96%'],
        ['Complaints per 1,000 stays, lower is better (1)', '4', '5', '3.5'],
        ['Training hours per housekeeper (1)', '20', '8', '20'],
      ], align: ['l', 'r', 'r', 'r'] },
      steps: [
        `On cost alone, cutting wins: $14.00 ÷ $12.60 = ${pc(14 / 12.6)}% against $14.00 ÷ $13.30 = ${pc(14 / 13.3)}%.`,
        `Cut training: (2 × ${pc(14 / 12.6)}% + ${pc(0.93 / 0.95)}% + ${pc(4 / 5)}% + ${pc(8 / 20)}%) ÷ 5 = ${pc(HC.score)}%.`,
        `Keep training: (2 × ${pc(14 / 13.3)}% + ${pc(0.96 / 0.95)}% + ${pc(4 / 3.5)}% + ${pc(20 / 20)}%) ÷ 5 = ${pc(HK.score)}%.`,
        'The non-financial measures carry the cost of cutting training that the cost target alone could not see: more rooms fail inspection and more guests complain.',
      ],
      answer: `Keeping training scores ${pc(HK.score)}% against ${pc(HC.score)}% for cutting it, although cutting looks better on cost.`,
      interpretation: 'This is the scorecard doing its job: a manager judged only on cost would have cut training. The weights still matter. With cost weighted heavily enough (about 17 times each other measure), cutting would win again, so the board must choose weights that reflect the strategy.' },
  ],

  demo: [
    { widget: 'bc-score', intro: `Lantern’s 2030 results against its scorecard. Change how much each perspective counts, the cap, and staff turnover. Notice how the overall score can stay above 100% while a perspective falls well short, and how little the cap matters for Lantern (no measure exceeds ${pc(Math.max(...S.measures.map((m) => m.attainment)), 0)}%).` },
  ],

  mistakes: [
    { title: 'A list of measures instead of a strategy', html: 'A scorecard with forty unrelated measures tells managers to do everything. Start from the strategy map: every measure should sit on a cause-and-effect chain that ends in the financial results, and a few well-chosen measures per perspective are enough.' },
    { title: 'Trusting the overall score', html: `Lantern’s ${pc(S.score)}% hides a turnover attainment of ${pc(turnover.attainment)}% and a process perspective below target. Weighting lets strong measures compensate for weak ones. Read the misses and the perspectives, not just the total.` },
    { title: 'Forgetting to invert lower-is-better measures', html: `For staff turnover, yield and cost per kg, a lower actual is better. Dividing actual by target would score turnover at ${pc(turnover.actual / turnover.target)}%, rewarding a miss. Use target ÷ actual.` },
    { title: 'Treating a link as proven', html: 'The arrows on a strategy map are hypotheses. If training rises and loyalty does not, revisit the link; a correlation between two measures over a few months does not show that one causes the other.' },
    { title: 'Paying for hitting the budget', html: 'A bonus that jumps at the budget target invites slack when the budget is set and gaming when the year is nearly over. Pay that rises steadily with performance, whatever the target says, removes the incentive.' },
    { title: 'Using results controls where results cannot be measured or influenced', html: 'Kwame cannot control the green market, and quality cannot be read from profit. Where outcomes are noisy or uncontrollable, lean on action, personnel and cultural controls: cupping every batch, hiring certified roasters, a culture of tasting.' },
  ],

  application: [
    { case: `February 2031. Ana, Hollis, Kwame and Farah set the 2031 scorecard. They keep the twelve measures and the weights, and tighten most targets: ROI to ${show(roiM, roiM.target2031)}, cost per kilogram to ${show(costM, costM.target2031)}, wholesale accounts to ${show(accounts, accounts.target2031)} and roaster certifications to ${show(by('Roaster certifications'), by('Roaster certifications').target2031)}. The EBITDA margin target rises to ${show(ebitdaM, ebitdaM.target2031)} although 2030’s was missed, because F07’s forecast, even without the roastery, has the margin growing from ${pc(F07.ebitdaMargin[2])}% in 2030 to ${pc(F07.ebitdaMargin[3])}% in 2031. The turnover target stays at ${show(turnover, turnover.target2031)}: it was missed by ${f0((turnover.actual - turnover.target) * 100)} points, and the board would rather see it met than moved. Yield is the one target eased: ${show(yieldM, yieldM.target2031)} green kg per roasted kg, between the ${show(yieldM, yieldM.target)} standard and 2030’s ${show(yieldM, yieldM.actual)}, as a step back towards the standard.` },
    { p: `Two changes follow from the year’s lessons. First, the scorecard’s ROI measure could make Kwame resist the packing upgrade, whose ${pc(PACKING_UPGRADE.income / PACKING_UPGRADE.investment, 0)}% return is below the roastery’s ROI; the board approves investments centrally against the ${pc(PERFORMANCE.hurdle, 0)}% hurdle and reports residual income beside ROI, as the previous lesson recommended. Second, a delivery now counts as on time only if the order is complete, so that shipping half an order on time earns nothing.` },
    { p: 'Bonuses follow Jensen’s advice. Kwame’s rests on the controllable cost report, as the previous lesson settled, and Farah’s on the café results Farah controls. Each pays a fixed amount for every unit of improvement (for Kwame, every kilogram of green coffee saved per 100 kg roasted), with no reference to the scorecard’s targets, no jump and no cap. Nothing is gained by arguing for a low target or by moving results between years. The board uses the scorecard diagnostically, reviewing exceptions each month, and keeps one interactive conversation for itself: whether wholesale growth and Kilnworth’s prices still justify the roastery.' },
    { callout: 'note', title: 'What a professional checks', html: 'Before adopting a scorecard measure, ask four questions. What exactly is counted, and by whom? Does the person judged on it control it? Which measure would expose gaming of it? Where does it sit on the strategy map? A measure that fails any of these is likely to be managed rather than improved.' },
  ],

  summary: [
    'Financial measures lag and reward short-term moves; leading non-financial measures show where results are heading.',
    'The balanced scorecard adds customer, internal process and learning and growth perspectives to the financial; a strategy map links them by cause and effect.',
    'Attainment is actual ÷ target (higher is better) or target ÷ actual (lower is better), capped; the score is the weighted average.',
    `Lantern’s 2030 scored ${pc(S.score)}% with ${S.met} of ${S.of} measures met: the customer and financial perspectives offset shortfalls in process and people.`,
    'Management control systems combine results, action, personnel and cultural controls; Simons adds belief, boundary, diagnostic and interactive levers.',
    'Paying for hitting budgets invites slack and gaming (Jensen); pairing measures and paying in a straight line, whatever the target, reduce it, and Beyond Budgeting replaces fixed targets with relative ones.',
  ],

  glossary: [
    { term: 'Balanced scorecard', def: 'A set of measures proposed by Kaplan and Norton (1992) that adds customer, internal-process and innovation-and-learning perspectives to financial measures.' },
    { term: 'Leading indicator', def: 'A measure that moves before an outcome and, if the link holds, signals where that outcome is heading, such as visits or checkouts started before orders and revenue.' },
    { term: 'Lagging indicator', def: 'A measure of an outcome after it has happened, such as revenue for a month or profit for a year.' },
    { term: 'Key performance indicator', def: 'A metric chosen to track progress towards a business objective, with an exact formula, a target, a direction (higher or lower is better) and an owner. Abbreviated KPI.' },
    { term: 'Strategy map', def: 'A diagram that links a business’s objectives in the learning and growth, internal process, customer and financial perspectives by the cause and effect its strategy assumes.' },
    { term: 'Management control system', def: 'The measures, rules, people practices and shared values an organisation uses to lead its people to act in its interest.' },
    { term: 'Results control', def: 'A control that rewards or holds people to account for measured outcomes, such as profit, ROI or a scorecard score.' },
    { term: 'Action control', def: 'A control that prescribes, reviews or restricts the actions people take, such as approvals, checklists or a quality check before goods ship.' },
    { term: 'Personnel control', def: 'A control that relies on hiring, training and equipping people who will do the right thing without being told.' },
    { term: 'Cultural control', def: 'A control that works through shared values, norms and peer expectations within a group.' },
    { term: 'Belief system', def: 'In Simons’s levers of control, the values, purpose and direction senior managers communicate, as in a mission statement or credo.' },
    { term: 'Boundary system', def: 'In Simons’s levers of control, the rules and limits that mark what people must not do, such as a code of conduct.' },
    { term: 'Diagnostic control system', def: 'In Simons’s levers of control, the formal systems that monitor results against targets and correct deviations, such as budgets and scorecards.' },
    { term: 'Interactive control system', def: 'In Simons’s levers of control, the few measures senior managers discuss personally and regularly because they bear on strategic uncertainties.' },
  ],

  references: [
    { text: 'Kaplan, R. S. &amp; Norton, D. P. (1992). The Balanced Scorecard: Measures that Drive Performance. <i>Harvard Business Review</i>, January–February 1992.', url: 'https://hbr.org/1992/01/the-balanced-scorecard-measures-that-drive-performance-2', checked: '2026-12-22' },
    { text: 'Lagace, M. (2004). “Mapping Your Corporate Strategy” (interview with Robert S. Kaplan and David P. Norton on <i>Strategy Maps</i>, Harvard Business School Press, 2004). HBS Working Knowledge.', url: 'https://www.library.hbs.edu/working-knowledge/mapping-your-corporate-strategy', checked: '2026-12-22' },
    { text: 'Merchant, K. A. &amp; Van der Stede, W. A. <i>Management Control Systems</i>, 5th edition (chapter 2, “Result Controls”; chapter 3, “Action, Personnel and Cultural Controls”). Pearson.', url: 'https://www.pearson.com/en-gb/subject-catalog/p/management-control-systems/P200000010061/9781292444109', checked: '2026-12-22' },
    { text: 'D’Acierno, L. (1996). Review of Robert Simons, <i>Levers of Control</i> (Harvard Business School Press, 1995). <i>strategy+business</i>.', url: 'https://www.strategy-business.com/article/8553', checked: '2026-12-22' },
    { text: 'Jensen, M. C. (2003). Paying People to Lie: the Truth about the Budgeting Process. <i>European Financial Management</i>, 9(3), 379–406.', url: 'https://econpapers.repec.org/RePEc:bla:eufman:v:9:y:2003:i:3:p:379-406', checked: '2026-12-22' },
    { text: 'HBS Working Knowledge (2003). “Why Budgeting Kills Your Company” (on Hope, J. &amp; Fraser, R., <i>Beyond Budgeting</i>, Harvard Business School Press, 2003).', url: 'https://www.library.hbs.edu/working-knowledge/why-budgeting-kills-your-company', checked: '2026-12-22' },
  ],

  checks: [
    { what: 'ROI actual %', value: D.actual.roasteryIncome / 79000 * 100, shown: 21.76 },
    { what: 'ROI target %', value: 20, shown: 20.00 },
    { what: 'Cost per kg actual', value: (D.actual.variableCost + D.actual.foh.actual) / D.actual.kg, shown: 28.97 },
    { what: 'Yield actual and standard', value: 1.205 + 1.19, shown: 2.395, tol: 0.0005 },
    { what: 'Total weight', value: 2 + 2 + 1 + 1 + 1 + 1 + 2 + 1 + 1 + 1 + 1 + 1, shown: 15 },
    { what: 'Financial weight', value: 2 + 2 + 1, shown: 5 },
    { what: 'Process weight', value: 2 + 1 + 1, shown: 4 },
    { what: 'Cost per kg attainment %', value: 29 / ((D.actual.variableCost + D.actual.foh.actual) / D.actual.kg) * 100, shown: 100.1, tol: 0.05 },
    { what: 'ROI attainment %', value: D.actual.roasteryIncome / 79000 / 0.20 * 100, shown: 108.8, tol: 0.05 },
    { what: 'ROI attainment % from shown', value: 21.76 / 20 * 100, shown: 108.8, tol: 0.05 },
    { what: 'EBITDA attainment %', value: 0.126 / 0.135 * 100, shown: 93.3, tol: 0.05 },
    // Lantern's EBITDA margin: F07's 2030 figures by hand, plus the roastery's budget or result, less the cafés' shortfall
    { what: 'EBITDA margin, F07 2030 %', value: 123_654.03 / 1_079_655.43 * 100, shown: 11.5, tol: 0.05 },
    { what: 'Roastery EBITDA, budget', value: 99_975 + 71_400 - 79_678.62 - 2_700 - 5_070 - (63_000 - 3_600 - 7_000), shown: Math.round(EB.budget.ebitda - EB.f07.ebitda), tol: 0.5 },
    { what: 'Roastery wholesale revenue, budget', value: 71_400, shown: Math.round(EB.budget.revenue - EB.f07.revenue) },
    { what: 'Lantern EBITDA, budget', value: 123_654.03 + 31_526.38, shown: Math.round(EB.budget.ebitda), tol: 0.5 },
    { what: 'Lantern revenue, budget', value: 1_079_655.43 + 71_400, shown: Math.round(EB.budget.revenue), tol: 0.5 },
    { what: 'EBITDA margin target %', value: (123_654.03 + 31_526.38) / (1_079_655.43 + 71_400) * 100, shown: 13.5, tol: 0.05 },
    { what: 'Cafés below budget', value: 6_545.4 - 1_622.8, shown: Math.round(cafeShort), tol: 0.5 },
    { what: 'EBITDA margin actual %', value: (123_654.03 + 17_192.86 + 3_600 + 7_000 - 4_922.6) / (1_079_655.43 + 81_200 + 153_456 + 162_336 - 317_100) * 100, shown: 12.6, tol: 0.05 },
    { what: 'EBITDA margin target 2031 %', value: 14, shown: 14.0 },
    { what: 'EBITDA margin, F07 2031 %', value: F07.ebitda[3] / F07.revenue[3] * 100, shown: 12.8, tol: 0.05 },
    { what: 'Customer and financial surplus exceeds the process and people shortfall', value: (5 * (chk.financial - 1) + 3 * (chk.customer - 1) > 4 * (1 - chk.process) + 3 * (1 - chk.learning)) ? 1 : 0, shown: 1 },
    { what: 'Loyalty attainment %', value: 4350 / 4000 * 100, shown: 108.8, tol: 0.05 },
    { what: 'Accounts attainment %', value: 10 / 9 * 100, shown: 111.1, tol: 0.05 },
    { what: 'Repeat orders attainment %', value: 43 / 45 * 100, shown: 95.6, tol: 0.05 },
    { what: 'Yield attainment %', value: 1.19 / 1.205 * 100, shown: 98.76, tol: 0.005 },
    { what: 'Cupping attainment %', value: 85.1 / 84 * 100, shown: 101.31, tol: 0.005 },
    { what: 'On-time attainment %', value: 92 / 95 * 100, shown: 96.84, tol: 0.005 },
    { what: 'Training attainment %', value: 452 / 400 * 100, shown: 113.0, tol: 0.05 },
    { what: 'Turnover attainment %', value: 25 / 31 * 100, shown: 80.6, tol: 0.05 },
    { what: 'Turnover inverted wrongly %', value: 31 / 25 * 100, shown: 124.0, tol: 0.05 },
    { what: 'Retention framing: actual, target and attainment %', value: (1 - 0.31) / (1 - 0.25) * 100, shown: 92.0, tol: 0.05 },
    { what: 'Retention actual %', value: 100 - 31, shown: 69 },
    { what: 'Retention target %', value: 100 - 25, shown: 75 },
    { what: 'Hotel: cost weight at which cutting ties', value: ((0.96 / 0.95 + 4 / 3.5 + 1) - (0.93 / 0.95 + 4 / 5 + 8 / 20)) / (14 / 12.6 - 14 / 13.3), shown: 17, tol: 0.5 },
    { what: 'Certification attainment %', value: 1 / 1 * 100, shown: 100.0 },
    { what: 'Training at 520 h %', value: 520 / 400 * 100, shown: 130.0 },
    { what: 'Financial perspective %', value: chk.financial * 100, shown: 102.24, tol: 0.005 },
    { what: 'Customer perspective %', value: chk.customer * 100, shown: 105.14, tol: 0.005 },
    { what: 'Process perspective %', value: chk.process * 100, shown: 98.92, tol: 0.005 },
    { what: 'Learning perspective %', value: chk.learning * 100, shown: 97.88, tol: 0.005 },
    { what: 'Overall score %', value: (5 * chk.financial + 3 * chk.customer + 4 * chk.process + 3 * chk.learning) / 15 * 100, shown: 101.06, tol: 0.005 },
    { what: 'Overall score, 1 dp', value: S.score * 100, shown: 101.1, tol: 0.05 },
    { what: 'Measures met', value: [1, 1, 0, 1, 1, 0, 0, 1, 0, 1, 0, 1].reduce((s, x) => s + x, 0), shown: 7 },
    { what: 'Score if turnover met %', value: ((5 * chk.financial + 3 * chk.customer + 4 * chk.process + 3 * chk.learning) - 25 / 31 + 1) / 15 * 100, shown: 102.4, tol: 0.05 },
    { what: 'Max attainment (training)', value: 113, shown: 113 },
    { what: 'Hotel cost-only attainment, cut %', value: 14 / 12.6 * 100, shown: 111.1, tol: 0.05 },
    { what: 'Hotel cost-only attainment, keep %', value: 14 / 13.3 * 100, shown: 105.3, tol: 0.05 },
    { what: 'Hotel inspection cut %', value: 93 / 95 * 100, shown: 97.9, tol: 0.05 },
    { what: 'Hotel complaints cut %', value: 4 / 5 * 100, shown: 80.0 },
    { what: 'Hotel training cut %', value: 8 / 20 * 100, shown: 40.0 },
    { what: 'Hotel inspection keep %', value: 96 / 95 * 100, shown: 101.1, tol: 0.05 },
    { what: 'Hotel complaints keep %', value: 4 / 3.5 * 100, shown: 114.3, tol: 0.05 },
    { what: 'Hotel score cut %', value: chk.hotelCut * 100, shown: 88.0, tol: 0.05 },
    { what: 'Hotel score keep %', value: chk.hotelKeep * 100, shown: 105.2, tol: 0.05 },
    { what: 'Turnover missed by six points', value: (0.31 - 0.25) * 100, shown: 6 },
    { what: 'Yield standard from the 16% roast loss', value: 1 / (1 - 0.16), shown: 1.19, tol: 0.001 },
    { what: 'Financial share of weight %', value: 5 / 15 * 100, shown: 33, tol: 0.5 },
    { what: 'Yield 2031 target between standard and actual', value: (1.19 < 1.195 && 1.195 < 1.205) ? 1 : 0, shown: 1 },
    { what: 'Wholesale accounts 2031 target', value: 12, shown: 12 },
    { what: 'ROI 2031 target %', value: 22, shown: 22.00 },
    { what: 'Cost per kg 2031 target', value: 28, shown: 28.00 },
    { what: 'Average assets', value: 53500 + 14000 + 7500 + 4000, shown: 79000 },
    { what: 'Packing upgrade return %', value: 3600 / 20000 * 100, shown: 18 },
    { what: 'Engine agrees with hand score', value: S.score - (5 * P.Financial.attainment + 3 * P.Customer.attainment + 4 * chk.process + 3 * chk.learning) / 15, shown: 0, tol: 1e-9 },
  ],
};
