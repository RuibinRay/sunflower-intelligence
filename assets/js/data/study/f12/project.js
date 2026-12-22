// project.js — F12 applied project: Brightwater's workshop. It is January 2031. Mateo Ruiz (F01–F03's project owner;
// fictional) wants to know what the workshop's hours cost, whether to accept a discounted service contract from Harbour
// Couriers (fictional), and what 2030 says about pricing and staffing. The student estimates overhead from 24 SIMULATED
// months, sets a predetermined rate and costs three jobs, closes 2030's under-applied overhead, finds break-even hours,
// prices the contract by season, tests outsourcing the summer wheel builds, reads 2030 through a flexible budget, judges
// the e-bike bay by ROI and residual income, and writes Mateo a memo.
// Data: case.js BRIGHTWATER and PROJECT_DERIVED (project only). Facts added here and stated to the student:
//   - parts on the contract are assumed to run at the budget's $14 a billable hour (the case gives only the 15% markup);
//   - in summer the workshop turns away more walk-in hours than the contract and the wheel builds need together;
//   - the supplier's $95 is for building one pair, with Brightwater still buying the rims, hubs and spokes; the summer
//     pairs are built to customers' orders, so they cannot be made ahead in the idle winter hours;
//   - the e-bike bay's report shares the parts margin, wages and common overhead by billable hours; the diagnostics
//     subscription is the bay's alone; the bay's stock was level through 2030;
//   - only about 150 of the bay's 1,050 hours were extra: without it, the other 900 would have gone to ordinary repairs
//     the workshop turned away. The bay is judged on what it added, the same test as the contract's;
//   - 2031 prices and costs are taken as the 2030 budget's; a second stand ($12,000 of assets, $2,400 a year) is supposed.
// Income tax and loan interest are left out throughout, and the student is told so. Checks are hand arithmetic.
import { BRIGHTWATER as BW, PROJECT_DERIVED as PD } from './case.js?v=52';
import * as M from '../../../core/managerial.js?v=52';

const sum = (a) => a.reduce((s, x) => s + x, 0);
const n = (x, d = 0) => x.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const usd = (x, d = 0) => { const t = n(Math.abs(x), d); return `${x < 0 && Number(t.replace(/,/g, '')) !== 0 ? '−' : ''}$${t}`; };
const pc = (x, d = 1) => `${x < 0 ? '−' : ''}${(Math.abs(x) * 100).toFixed(d)}`;
const vr = (x, d = 0) => `${usd(Math.abs(x), d)}${M.fu(x) ? ` ${M.fu(x)}` : ''}`;
const r2 = (x) => Math.round(x * 100) / 100;

const B = BW.budget2030, A = BW.actual2030, ME = BW.mechanics, HC = BW.harbourCouriers, WB = BW.wheelBuilds, EB = BW.eBay;
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

// ——— overhead, the rate and the jobs
const HL = PD.estimates.highLow, LS = PD.estimates.regression;
const CASH_FIXED = sum(Object.values(B.overheadFixed));                         // the overhead ledger's fixed part
const IDLE_BUDGET = ME.paidHoursBudget - B.billableHours, IDLE_ACTUAL = A.paidHours - A.billableHours;
const IDLE_COST = IDLE_BUDGET * ME.wage, IDLE_PAID = IDLE_ACTUAL * A.wage;
const RATE = PD.rate, JOB = Object.fromEntries(PD.jobs.map((j) => [j.id, j]));
const APPLIED = RATE * A.billableHours, UNDER = PD.underOver.amount;
const OH_VOLUME = (B.billableHours - A.billableHours) * PD.fixedOverhead / B.billableHours;
const OH_IDLE = IDLE_PAID - IDLE_COST, OH_OTHER = A.overhead - (CASH_FIXED + B.overheadPerHour * A.billableHours);
const lowestCost = BW.months.reduce((a, b) => (b.overhead < a.overhead ? b : a));

// ——— break-even: the mechanics' wages are committed
const PARTS_CM = B.partsPerHour * B.partsMarkup, CM = PD.cmPerHour, WAGES = ME.paidHoursBudget * ME.wage;
const BE = PD.breakEvenHours, INCOME_AT = (h) => M.profitAt(h, { cm: CM, fixed: PD.cvpFixed });
const MOS = M.marginOfSafety({ sales: A.billableHours, breakEven: BE }), DOL = M.operatingLeverage({ contribution: CM * A.billableHours, operatingIncome: INCOME_AT(A.billableHours) });

// ——— the contract and the wheel builds
const C_HOURS = HC.bikes * HC.servicesPerBike * HC.hoursPerService, W_HOURS = C_HOURS * HC.winterShare, S_HOURS = C_HOURS - W_HOURS;
const C_PARTS = B.partsPerHour * HC.partsMarkup, C_CM = HC.proposedRate + C_PARTS - B.overheadPerHour;
const WALKIN = HC.summerWalkInCmPerHour;
const winter = M.specialOrder({ units: W_HOURS, price: HC.proposedRate + C_PARTS, variable: B.overheadPerHour });
const summer = M.specialOrder({ units: S_HOURS, price: HC.proposedRate + C_PARTS, variable: B.overheadPerHour, displacedContribution: S_HOURS * WALKIN });
const MIN_W = winter.minimumPrice - C_PARTS, MIN_S = summer.minimumPrice - C_PARTS, MIN_FLAT = HC.winterShare * MIN_W + (1 - HC.winterShare) * MIN_S;
const FULL_HOUR = ME.wage + RATE;
const wheels = M.makeOrBuy({ make: { variable: WB.hoursEach * B.overheadPerHour }, buyPrice: WB.supplierPrice, units: WB.perSummer, opportunityCost: WB.perSummer * WB.hoursEach * WALKIN });
const WHEEL_COST = wheels.maxBuyPrice, WHEEL_GAIN = -wheels.advantage;

// ——— 2030 through a flexible budget
const STATIC = { activity: B.billableHours, lines: [
  { name: 'charges', kind: 'revenue', variable: B.chargeRate }, { name: 'partsRevenue', kind: 'revenue', variable: B.partsPerHour * (1 + B.partsMarkup) },
  { name: 'parts', variable: B.partsPerHour }, { name: 'wages', fixed: WAGES }, { name: 'overhead', fixed: CASH_FIXED, variable: B.overheadPerHour }] };
const flexAt = (h) => M.flexibleBudget({ static: STATIC, actualActivity: h });
const ACTUAL = { charges: A.chargeRevenue, partsRevenue: A.partsRevenue, parts: A.partsCost, wages: A.paidHours * A.wage, overhead: A.overhead };
const FLEX = flexAt(A.billableHours), REPORT = M.budgetVarianceReport({ actual: ACTUAL, flexible: FLEX, static: FLEX.static }), INC = REPORT.income;
const REALISED = A.chargeRevenue / A.billableHours, CHARGE_VAR = (B.chargeRate - REALISED) * A.billableHours;
const LAB = M.labourVariances({ sh: ME.paidHoursBudget, sr: ME.wage, ah: A.paidHours, ar: A.wage });
const PARTS_MARGIN = A.partsRevenue - A.partsCost, MARKUP = PARTS_MARGIN / A.partsCost;
const MARKUP_VAR = A.partsCost * B.partsMarkup - PARTS_MARGIN, PARTS_VOL_VAR = (B.partsPerHour * A.billableHours - A.partsCost) * B.partsMarkup;
const UTIL_B = B.billableHours / ME.paidHoursBudget, UTIL_A = A.billableHours / A.paidHours;

// ——— the e-bike bay as an investment
const LENDER_RATE = BW.loans.eBay.rate, DEP = B.overheadFixed.eBayDepreciation;
const NBV0 = EB.equipmentCost - 2 * DEP, NBV1 = EB.equipmentCost - 3 * DEP, BAY_ASSETS = (NBV0 + NBV1) / 2 + EB.stock;
const BAY_EXTRA_HOURS = 150, BAY_SHARE = EB.billableHours2030 / A.billableHours, BAY_OWN = DEP + B.overheadFixed.diagnostics;
const BAY = [                                                                     // the usual report: everything shared by billable hours
  [`Charges: ${n(EB.billableHours2030)} hours at the realised rate`, EB.billableHours2030 * REALISED],
  ['Margin on parts (share by hours)', BAY_SHARE * PARTS_MARGIN],
  [`Variable overhead at ${usd(B.overheadPerHour, 2)} an hour`, -EB.billableHours2030 * B.overheadPerHour],
  ['Mechanics’ wages, unbilled time included (share by hours)', -BAY_SHARE * A.paidHours * A.wage],
  ['Rent, insurance, tools and utilities (share by hours)', -BAY_SHARE * (CASH_FIXED - BAY_OWN)],
  ['Depreciation of the bay’s equipment', -DEP],
  ['Diagnostics subscription', -B.overheadFixed.diagnostics],
].map(([k, v]) => [k, Math.round(v)]);
const BAY_REPORTED = sum(BAY.map(([, v]) => v));
const BAY_CM = (BAY[0][1] + BAY[1][1] + BAY[2][1]) / EB.billableHours2030;            // contribution of a billed hour in 2030
const BAY_INCOME = Math.round(BAY_EXTRA_HOURS * BAY_CM - BAY_OWN);                    // what the bay added
const BAY_ROI = M.roi({ income: BAY_INCOME, assets: BAY_ASSETS }).roi, BAY_RI = M.residualIncome({ income: BAY_INCOME, assets: BAY_ASSETS, rate: LENDER_RATE });
const BAY_HOURS_NEEDED = (BAY_OWN + LENDER_RATE * BAY_ASSETS) / BAY_CM;
const STAND = { assets: 12_000, income: 2_400 };
const stand = M.projectAcceptance({ roiNow: BAY_ROI, projectRoi: STAND.income / STAND.assets, rate: LENDER_RATE, income: BAY_INCOME, assets: BAY_ASSETS, projectIncome: STAND.income, projectAssets: STAND.assets });
const PLAN_GAIN = winter.gain + WHEEL_GAIN, FALLBACK = winter.gain + summer.gain + WHEEL_GAIN;

// ——— the tools
const HOURS_AXIS = Array.from({ length: 26 }, (_, i) => 150 + 10 * i), YEAR_AXIS = Array.from({ length: 26 }, (_, i) => 1_500 + 100 * i);
const budgetMonth = (h) => CASH_FIXED / 12 + B.overheadPerHour * h;
const TOOLS = {
  overhead: {
    type: 'formula', title: 'What should a month’s overhead be?',
    intro: 'Three estimates of the workshop’s monthly overhead at the billable hours you set: high-low and least squares on the 24 months, and the formula behind the 2030 budget.',
    inputs: [{ id: 'hours', label: 'Billable hours in the month', min: 150, max: 400, step: 10, value: 300, fmt: 'int' }],
    compute: (v) => {
      const hl = HL.fixed + HL.variable * v.hours, ls = LS.fixed + LS.variable * v.hours, bu = budgetMonth(v.hours);
      const inRange = v.hours >= HL.low.x && v.hours <= HL.high.x;
      return {
        headline: { label: 'Least-squares estimate', value: usd(ls) },
        rows: [['High-low estimate', usd(hl)], ['2030 budget formula', usd(bu)], ['Largest gap between the three', usd(Math.max(hl, ls, bu) - Math.min(hl, ls, bu))], ['Least squares, per billable hour', usd(ls / v.hours, 2)]],
        note: inRange ? `Inside the range of the 24 months (${HL.low.x} to ${HL.high.x} hours).` : `Outside the range of the 24 months (${HL.low.x} to ${HL.high.x} hours): treat the estimate with care.`,
        chart: { kind: 'line', x: { label: 'Billable hours in the month', values: HOURS_AXIS }, series: [
          { name: 'High-low', values: HOURS_AXIS.map((h) => HL.fixed + HL.variable * h) }, { name: 'Least squares', values: HOURS_AXIS.map((h) => LS.fixed + LS.variable * h) }, { name: 'Budget formula', values: HOURS_AXIS.map(budgetMonth) }], y: { label: 'Overhead ($)', format: 'num' } },
      };
    },
  },
  breakeven: {
    type: 'formula', title: 'Break-even hours in 2031',
    intro: `The workshop’s year on the 2030 budget’s prices and costs, with the mechanics’ ${n(ME.paidHoursBudget)} paid hours committed. Change the charge, the wage, the markup or the hours billed.`,
    inputs: [
      { id: 'rate', label: 'Charge for a billable hour ($)', min: 75, max: 105, step: 0.5, value: B.chargeRate, fmt: 'num' },
      { id: 'hours', label: 'Billable hours in the year', min: 1_500, max: 4_000, step: 10, value: B.billableHours, fmt: 'int' },
      { id: 'wage', label: 'Mechanics’ wage ($ an hour)', min: 25, max: 35, step: 0.1, value: ME.wage, fmt: 'num' },
      { id: 'markup', label: 'Markup on parts (%)', min: 0, max: 60, step: 5, value: 35, fmt: 'pct' },
    ],
    compute: (v) => {
      const cm = v.rate + B.partsPerHour * v.markup / 100 - B.overheadPerHour, fixed = CASH_FIXED + ME.paidHoursBudget * v.wage;
      const be = fixed / cm, inc = cm * v.hours - fixed;
      return {
        headline: { label: 'Break-even billable hours', value: n(be) },
        rows: [['Contribution a billable hour', usd(cm, 2)], ['Fixed costs for the year', usd(fixed)], ['Operating income at the hours you set', usd(inc)],
          ['Margin of safety', `${pc((v.hours - be) / v.hours)}%`], ['Degree of operating leverage', inc > 0 ? n(cm * v.hours / inc, 2) : 'not meaningful at a loss']],
        note: inc < 0 ? 'At these hours the workshop does not cover its fixed costs.' : 'Before pay for Mateo, loan interest and income tax.',
        chart: { kind: 'line', x: { label: 'Billable hours in the year', values: YEAR_AXIS }, series: [{ name: 'Contribution', values: YEAR_AXIS.map((h) => cm * h) }, { name: 'Fixed costs', values: YEAR_AXIS.map(() => fixed) }], y: { label: '$ a year', format: 'num' } },
      };
    },
  },
  contract: {
    type: 'formula', title: 'The Harbour Couriers contract',
    intro: `${C_HOURS} hours a year. Set the hourly rate, the share of the hours that falls in winter, and the share of the summer hours that would push out a walk-in job.`,
    inputs: [
      { id: 'rate', label: 'Contract rate ($ an hour)', min: 0, max: 110, step: 0.5, value: HC.proposedRate, fmt: 'num' },
      { id: 'winter', label: 'Share of the hours in winter (%)', min: 0, max: 100, step: 10, value: 50, fmt: 'pct' },
      { id: 'displaced', label: 'Summer hours that displace walk-in work (%)', min: 0, max: 100, step: 10, value: 100, fmt: 'pct' },
    ],
    compute: (v) => {
      const cm = v.rate + C_PARTS - B.overheadPerHour, w = C_HOURS * v.winter / 100, s = C_HOURS - w, lost = WALKIN * v.displaced / 100;
      const gw = w * cm, gs = s * (cm - lost), minS = B.overheadPerHour - C_PARTS + lost;
      return {
        headline: { label: 'Change in the workshop’s income for the year', value: usd(gw + gs) },
        rows: [['From the winter hours', usd(gw)], ['From the summer hours', usd(gs)], ['Lowest worthwhile rate in winter', usd(B.overheadPerHour - C_PARTS, 2)], ['Lowest worthwhile rate in summer', usd(minS, 2)], ['Lowest single rate for the whole contract', usd((w * (B.overheadPerHour - C_PARTS) + s * minS) / C_HOURS, 2)]],
        note: gs < 0 ? 'The summer hours lose more walk-in contribution than they bring in.' : 'Every hour of the contract adds to income at these settings.',
      };
    },
  },
  flex: {
    type: 'formula', title: 'The 2030 budget at any number of hours',
    intro: `What the budget allows at the billable hours you set, beside what the workshop earned in 2030 at ${n(A.billableHours)} hours.`,
    inputs: [{ id: 'hours', label: 'Billable hours', min: 2_800, max: 4_000, step: 8, value: A.billableHours, fmt: 'int' }],
    compute: (v) => {
      const f = flexAt(v.hours), L = Object.fromEntries(f.lines.map((l) => [l.name, l.amount]));
      return {
        headline: { label: 'Flexible-budget operating income', value: usd(f.operatingIncome) },
        rows: [['Charges for hours', usd(L.charges)], ['Parts revenue', usd(L.partsRevenue)], ['Parts cost', usd(L.parts)], ['Mechanics’ wages (committed)', usd(L.wages)], ['Other overhead', usd(L.overhead)], [`Static budget at ${n(B.billableHours)} hours`, usd(f.static.operatingIncome)], ['Actual 2030 operating income', usd(INC.actual)]],
        note: v.hours === A.billableHours ? 'These are the hours billed in 2030: the gap to actual income is the flexible-budget variance.' : `The workshop billed ${n(A.billableHours)} hours in 2030.`,
      };
    },
  },
};

const monthTable = { head: ['Month', '2029 hours', '2029 overhead ($)', '2030 hours', '2030 overhead ($)'],
  rows: MONTHS.map((m, i) => [m, n(BW.months[i].billableHours), n(BW.months[i].overhead), n(BW.months[i + 12].billableHours), n(BW.months[i + 12].overhead)]) };
const jobTable = { head: ['Job', 'What was done', 'Mechanic hours', 'Parts at cost ($)'], rows: BW.jobs.map((j) => [j.id, j.what[0].toUpperCase() + j.what.slice(1), String(j.hours), n(j.parts)]) };
const yearTable = { head: ['', '2030 budget', '2030 actual'], rows: [
  ['Billable hours', n(B.billableHours), n(A.billableHours)], ['Charges for hours ($)', n(B.billableHours * B.chargeRate), n(A.chargeRevenue)],
  ['Parts revenue ($)', n(B.billableHours * B.partsPerHour * (1 + B.partsMarkup)), n(A.partsRevenue)], ['Parts cost ($)', n(B.billableHours * B.partsPerHour), n(A.partsCost)],
  ['Mechanics’ paid hours', n(ME.paidHoursBudget), n(A.paidHours)], ['Mechanics’ wages ($)', n(WAGES), n(A.paidHours * A.wage)], ['Other overhead ($)', n(CASH_FIXED + B.overheadPerHour * B.billableHours), n(A.overhead)]] };
const J1 = JOB['W-2207'], J2 = JOB['W-2231'], J3 = JOB['W-2254'];

export default {
  title: 'Brightwater’s workshop: costing, pricing and control',
  brief: [
    { p: `It is January 2031. Mateo Ruiz owns Brightwater Bike Repair, the shop you followed through F01 to F03. The ${usd(BW.loans.eBay.amount)} loan from ${BW.lender} at ${pc(LENDER_RATE, 0)}% paid for an e-bike service bay and e-bike stock in 2028, and the workshop now employs two full-time mechanics and one part-time. Mateo has never known what an hour in the workshop costs, and a decision is waiting: Harbour Couriers, which runs ${HC.bikes} e-cargo bikes, offers a yearly service contract at ${usd(HC.proposedRate)} an hour, against the workshop’s usual ${usd(B.chargeRate)}.` },
    { p: `The facts for 2031: the contract is ${HC.bikes} bikes × ${HC.servicesPerBike} services × ${HC.hoursPerService} hours, half of them in winter, with parts at cost plus ${pc(HC.partsMarkup, 0)}%. In winter the mechanics have ${HC.winterSpareHours} paid hours with nothing to do. In summer the workshop is full and turns away more walk-in work than the contract and the wheel builds would need together. The mechanics are paid for ${n(ME.paidHoursBudget)} hours a year whether or not the hours are billed. Take the 2030 budget’s prices and costs as the plan for 2031.` },
    { p: 'Leave income tax and loan interest out of every figure; operating income here is before both, and before any pay for Mateo. Brightwater, Harbour Couriers, Harbour Credit Union (the two are not connected) and all their figures are fictional, and the 24 months of workshop records are SIMULATED.' },
  ],
  deliverables: [
    'A monthly overhead formula from two years of records, the 2030 predetermined rate, the cost of three jobs and the overhead left under-applied at the end of the year.',
    'Break-even billable hours, the margin of safety and the operating leverage of a workshop whose wages are committed.',
    'The contract priced by season from its relevant costs, and a decision on outsourcing the summer wheel builds.',
    'A flexible budget for 2030 with its variances, and the ROI and residual income of the e-bike bay on what it added.',
    'A memo to Mateo with a recommendation and two measures to watch in 2031.',
  ],
  stages: [
    {
      id: 'overhead', title: 'Find out what an hour costs',
      html: 'Start with the workshop’s overhead: rent share, equipment, tools, insurance, power and supplies. Two years of monthly records show how it moves with billable hours. Then turn the year’s budget into a rate, cost three jobs with it, and see how much overhead the rate left behind by the end of 2030.',
      tool: { kind: 'widget', widget: TOOLS.overhead },
      items: [
        { id: 'f12-pj-1', type: 'num', kind: 'numerical',
          prompt: 'The table shows the workshop’s billable hours and overhead for 24 months (SIMULATED). Using the high-low method on all 24 months, what is the variable overhead a billable hour ($, 2 decimals)?',
          data: { table: monthTable },
          answer: r2(HL.variable), check: () => (4_034 - 2_962) / (384 - 161), unit: '$', places: 2, tol: 0.005,
          wrong: [
            { value: r2((HL.high.y - lowestCost.overhead) / (HL.high.x - lowestCost.billableHours)), say: 'That takes the month with the lowest cost. High-low picks the months with the most and the fewest hours, and uses their costs.' },
            { value: r2(HL.high.y / HL.high.x), say: 'That is the average cost an hour in the busiest month. Divide the change in cost by the change in hours.' },
          ],
          solution: `The busiest month is May 2030 (${HL.high.x} hours, ${usd(HL.high.y)}) and the quietest January 2029 (${HL.low.x} hours, ${usd(HL.low.y)}). (${n(HL.high.y)} − ${n(HL.low.y)}) ÷ (${HL.high.x} − ${HL.low.x}) = ${usd(HL.variable, 2)} an hour, which leaves ${n(HL.high.y)} − ${HL.high.x} × ${HL.variable.toFixed(4)} = ${usd(HL.fixed)} a month fixed.` },
        { id: 'f12-pj-2', type: 'mc', kind: 'applied',
          prompt: `Least squares on the same 24 months gives ${usd(LS.fixed)} a month plus ${usd(LS.variable, 2)} an hour, with R² of ${pc(LS.r2, 0)}%. The 2030 budget had assumed ${usd(CASH_FIXED / 12)} a month plus ${usd(B.overheadPerHour, 2)}. What should Mateo conclude?`,
          options: [
            'The budget is wrong, as it matches neither estimate exactly',
            `About ${pc(1 - LS.r2, 0)}% of the overhead was never recorded in the books`,
            'The budget’s formula fits two years of records well enough to use',
            'High-low is the safer guide, because it rests on the most extreme months',
          ],
          answer: 2,
          feedback: {
            0: `Estimates from real months never match a budget exactly. The question is whether the gap matters: at 300 hours the budget is ${usd(Math.abs(budgetMonth(300) - LS.fixed - 300 * LS.variable))} away from least squares.`,
            1: `R² is about variation: the line explains ${pc(LS.r2, 0)}% of the month-to-month movement in cost. The rest is noise around the line.`,
            3: 'Resting on two extreme months is its weakness. Least squares uses all 24.',
          },
          solution: `At 300 hours the three formulas give ${usd(HL.fixed + 300 * HL.variable)} (high-low), ${usd(LS.fixed + 300 * LS.variable)} (least squares) and ${usd(budgetMonth(300))} (budget). Least squares uses every month and sits close to the budget, so ${usd(B.overheadPerHour, 2)} an hour and ${usd(CASH_FIXED)} a year are sound figures to plan with, between ${HL.low.x} and ${HL.high.x} hours a month.` },
        { id: 'f12-pj-3', type: 'num', kind: 'applied',
          prompt: `Mateo wants every job to carry its share of the time mechanics are paid but have no job to bill. So the 2030 overhead budget has three parts: ${usd(CASH_FIXED)} of fixed overhead, ${usd(B.overheadPerHour, 2)} a billable hour of variable overhead, and the unbilled paid hours (${n(ME.paidHoursBudget)} paid, ${n(B.billableHours)} billable) at ${usd(ME.wage)} an hour. What is the predetermined rate a billable hour ($, 2 decimals)?`,
          answer: r2(RATE), check: () => (25_800 + 4.6 * 3_600 + 1_100 * 28) / 3_600, unit: '$', places: 2, tol: 0.005,
          wrong: [
            { value: r2((CASH_FIXED + B.overheadPerHour * B.billableHours) / B.billableHours), say: `That leaves out the ${n(IDLE_BUDGET)} paid hours nobody is billed for.` },
            { value: r2(PD.overheadBudget / ME.paidHoursBudget), say: `That divides by paid hours. Jobs carry billable hours, so the base is the ${n(B.billableHours)} billable hours.` },
          ],
          solution: `${usd(CASH_FIXED)} + ${n(B.billableHours)} × ${B.overheadPerHour.toFixed(2)} + ${n(IDLE_BUDGET)} × ${ME.wage} = ${n(CASH_FIXED)} + ${n(B.overheadPerHour * B.billableHours)} + ${n(IDLE_COST)} = ${usd(PD.overheadBudget)}. Divided by ${n(B.billableHours)} billable hours: ${usd(RATE, 2)} an hour. Unbilled time is ${pc(IDLE_COST / PD.overheadBudget, 0)}% of it, the largest single item.` },
        { id: 'f12-pj-4', type: 'steps', kind: 'applied',
          prompt: `Cost three jobs from December 2030. Mechanics are costed at ${usd(ME.wage)} an hour and overhead at the predetermined rate (keep it unrounded). Customers pay ${usd(B.chargeRate)} an hour, and cost plus ${pc(B.partsMarkup, 0)}% for parts.`,
          data: { table: jobTable },
          steps: [
            { id: 'f12-pj-4a', type: 'num', kind: 'numerical', prompt: 'What did job W-2207 cost ($, 2 decimals)?',
              answer: r2(J1.cost.total), check: () => 186 + 9.5 * (28 + 73_160 / 3_600), unit: '$', places: 2, tol: 0.05,
              wrong: [{ value: r2(J1.cost.prime), say: 'That is parts and mechanics’ time only. Add the overhead for 9.5 hours.' }] },
            { id: 'f12-pj-4b', type: 'num', kind: 'numerical', prompt: 'What did job W-2231 cost ($, 2 decimals)?',
              answer: r2(J2.cost.total), check: () => 640 + 3.2 * (28 + 73_160 / 3_600), unit: '$', places: 2, tol: 0.05,
              wrong: [{ value: r2(J2.parts + J2.hours * RATE), say: 'That leaves out the mechanic’s 3.2 hours.' }] },
            { id: 'f12-pj-4c', type: 'num', kind: 'numerical', prompt: 'How much did job W-2254 earn over its full cost ($, 2 decimals)?',
              answer: r2(J3.price - J3.cost.total), check: () => 2.5 * 90 + 145 * 1.35 - (145 + 2.5 * (28 + 73_160 / 3_600)), unit: '$', places: 2, tol: 0.05,
              wrong: [{ value: r2(J3.price), say: 'That is what the customer paid. Take the job’s cost off.' }] },
          ],
          solution: `W-2207: ${n(J1.parts)} + ${n(J1.cost.labour, 2)} + ${n(J1.cost.overhead, 2)} = ${usd(J1.cost.total, 2)}. W-2231: ${n(J2.parts)} + ${n(J2.cost.labour, 2)} + ${n(J2.cost.overhead, 2)} = ${usd(J2.cost.total, 2)}. W-2254 was priced at ${usd(J3.price, 2)} and cost ${usd(J3.cost.total, 2)}, so it earned ${usd(J3.price - J3.cost.total, 2)}. Per mechanic hour, the hub motor earned ${usd((J2.price - J2.cost.total) / J2.hours, 2)}, the wheels ${usd((J3.price - J3.cost.total) / J3.hours, 2)} and the fleet service ${usd((J1.price - J1.cost.total) / J1.hours, 2)}: the whole difference is the markup on parts, since every hour is charged and costed alike.` },
        { id: 'f12-pj-5', type: 'steps', kind: 'applied',
          prompt: `In 2030 the workshop billed ${n(A.billableHours)} hours. Other overhead came to ${usd(A.overhead)}, and the mechanics were paid for ${n(A.paidHours)} hours at ${usd(A.wage, 2)}. Actual overhead, like the budget, includes the pay for unbilled hours.`,
          steps: [
            { id: 'f12-pj-5a', type: 'num', kind: 'numerical', prompt: 'By how much was overhead under-applied ($, nearest dollar)?',
              answer: Math.round(UNDER), check: () => 41_721 + 1_296 * 28.6 - 3_464 * 73_160 / 3_600, unit: '$', places: 0, tol: 1,
              wrong: [
                { value: Math.round(PD.actualOverhead - PD.overheadBudget), say: 'That compares actual overhead with the budget. Compare it with what the rate applied to the hours actually billed.' },
                { value: Math.round(APPLIED - A.overhead), say: 'That leaves the unbilled hours out of actual overhead, although the rate includes them.' },
              ] },
            { id: 'f12-pj-5b', type: 'mc', kind: 'applied', prompt: 'What explains most of it?',
              options: ['Rent, power and supplies that cost more than planned', 'Mechanics paid for more hours that nobody was billed for', 'Parts that were bought for jobs at higher prices than the budget'],
              answer: 1,
              feedback: { 0: `Other overhead was within ${usd(Math.abs(OH_OTHER), 0)} of what the budget allows for the hours billed.`, 2: 'Parts are charged to jobs directly and never pass through overhead.' } },
          ],
          solution: `Actual overhead = ${n(A.overhead)} + ${n(IDLE_ACTUAL)} × ${A.wage.toFixed(2)} = ${usd(PD.actualOverhead, 2)}; applied = ${n(A.billableHours)} × ${RATE.toFixed(4)} = ${usd(APPLIED, 2)}; under-applied ${usd(UNDER, 2)}, which is closed to cost of sales, where Brightwater’s wages and parts already sit. Of it, ${usd(OH_IDLE)} is unbilled time beyond the budget (${n(IDLE_ACTUAL)} hours against ${n(IDLE_BUDGET)}, at a higher wage), ${usd(OH_VOLUME)} is fixed overhead spread over ${n(B.billableHours - A.billableHours)} fewer hours, and other overhead was ${usd(-OH_OTHER, 0)} below what the budget allows. In 2030 the three jobs, and all the others, looked a little cheaper than they were.` },
      ],
    },
    {
      id: 'breakeven', title: 'Find the break-even for 2031',
      html: 'For planning, look at costs by how they behave. The mechanics are paid for their hours whether or not a customer is, so their wages are a committed fixed cost of the year, not a cost of each billable hour. The unbilled time that the rate spread over jobs is inside those wages, so do not add it again.',
      tool: { kind: 'widget', widget: TOOLS.breakeven },
      items: [
        { id: 'f12-pj-6', type: 'steps', kind: 'applied',
          prompt: `Use the 2030 budget’s figures for 2031: ${usd(B.chargeRate)} a billable hour, parts of ${usd(B.partsPerHour)} an hour at cost sold at cost plus ${pc(B.partsMarkup, 0)}%, variable overhead of ${usd(B.overheadPerHour, 2)} an hour, ${usd(CASH_FIXED)} of fixed overhead and ${n(ME.paidHoursBudget)} paid hours at ${usd(ME.wage)}.`,
          steps: [
            { id: 'f12-pj-6a', type: 'num', kind: 'numerical', prompt: 'What does a billable hour contribute ($, 2 decimals)?',
              answer: r2(CM), check: () => 90 + 14 * 0.35 - 4.6, unit: '$', places: 2, tol: 0.005,
              wrong: [
                { value: r2(CM - ME.wage), say: 'That charges the mechanic’s hour to the job. The wage is paid whether or not the hour is billed.' },
                { value: r2(B.chargeRate - B.overheadPerHour), say: 'That leaves out the margin on the parts fitted in the hour.' },
              ] },
            { id: 'f12-pj-6b', type: 'num', kind: 'numerical', prompt: 'How many billable hours a year does the workshop need to break even (nearest hour)?',
              answer: Math.round(BE), check: () => (25_800 + 4_700 * 28) / 90.3, unit: 'hours', places: 0, tol: 1,
              wrong: [{ value: Math.round(CASH_FIXED / CM), say: 'That covers the fixed overhead only. The mechanics’ wages are fixed for the year too.' }] },
          ],
          solution: `An hour brings ${usd(B.chargeRate)} plus ${pc(B.partsMarkup, 0)}% × ${usd(B.partsPerHour)} = ${usd(PARTS_CM, 2)} on parts, less ${usd(B.overheadPerHour, 2)}: ${usd(CM, 2)}. Fixed costs = ${n(CASH_FIXED)} + ${n(ME.paidHoursBudget)} × ${ME.wage} = ${usd(PD.cvpFixed)}. Break-even = ${n(PD.cvpFixed)} ÷ ${CM.toFixed(2)} = ${n(BE)} hours, about ${pc(BE / ME.paidHoursBudget, 0)}% of the hours paid. The two views share one set of costs: ${n(B.billableHours)} hours at the full cost of ${usd(FULL_HOUR, 2)} come to ${usd(FULL_HOUR * B.billableHours)}, which is the ${usd(PD.cvpFixed)} plus ${usd(B.overheadPerHour * B.billableHours)} of variable overhead. Unbilled time is in each of them once.` },
        { id: 'f12-pj-7', type: 'steps', kind: 'applied',
          prompt: `Suppose 2031 repeats 2030’s ${n(A.billableHours)} billable hours at those prices and costs.`,
          steps: [
            { id: 'f12-pj-7a', type: 'num', kind: 'numerical', prompt: 'What is the margin of safety, as a percentage of those hours (1 decimal)?',
              answer: Math.round(MOS.ratio * 1000) / 10, check: () => (1 - 157_400 / 90.3 / 3_464) * 100, unit: '%', places: 1, tol: 0.06,
              wrong: [{ value: Math.round(MOS.units / BE * 1000) / 10, say: 'That divides by the break-even hours. Measure the margin against the hours expected.' }] },
            { id: 'f12-pj-7b', type: 'num', kind: 'numerical', prompt: 'If billable hours then fell by 10%, by what percentage would operating income fall (1 decimal)?',
              answer: Math.round(DOL * 100) / 10, check: () => 346.4 * 90.3 / (3_464 * 90.3 - 157_400) * 100, unit: '%', places: 1, tol: 0.06,
              wrong: [{ value: 10, say: 'Income falls faster than hours, because the wages and the rent stay.' }] },
          ],
          solution: `Margin of safety = (${n(A.billableHours)} − ${n(BE)}) ÷ ${n(A.billableHours)} = ${pc(MOS.ratio)}%. Operating income would be ${n(A.billableHours)} × ${CM.toFixed(2)} − ${n(PD.cvpFixed)} = ${usd(INCOME_AT(A.billableHours))}, and the degree of operating leverage ${n(DOL, 2)} (1 ÷ the margin of safety), so a 10% fall in hours takes ${pc(DOL / 10)}% off income. The workshop is well clear of a loss, before any pay for Mateo, but its income moves about twice as fast as its hours.` },
        { id: 'f12-pj-8', type: 'mc', kind: 'conceptual',
          prompt: 'Mateo says: “So anything above break-even is mine to take home.” What has this break-even left out?',
          options: ['Pay for Mateo, and loan interest', 'The hours the mechanics are not billed for', 'The workshop’s share of the rent', 'Depreciation on the e-bike bay’s equipment'],
          answer: 0,
          feedback: {
            1: `Those are in the fixed costs: all ${n(ME.paidHoursBudget)} paid hours are.`,
            2: `The workshop’s ${pc(BW.workshopShare, 0)}% of the rent, ${usd(B.overheadFixed.rentShare)} a year, is in the fixed overhead.`,
            3: `The ${usd(DEP)} a year is in the fixed overhead.`,
          },
          solution: `The figure is before interest, income tax and any pay for Mateo, who works in the shop and takes profit out as dividends. Repaying the loan is left out as well: the ${usd(BW.loans.eBay.instalment)} of principal due each December until 2032 is not a cost, but the cash has to be found. Break-even says when the workshop stops losing money, not when its owner has been paid.` },
      ],
    },
    {
      id: 'contract', title: 'Price the Harbour Couriers contract',
      html: 'Now the decision. Full cost says an hour costs the mechanic’s wage plus the overhead rate, but most of that is paid whatever Mateo decides. Ask what changes in each season, and what each hour is worth in its best other use. The parts on the contract are assumed to run at the budget’s rate for each billable hour.',
      tool: { kind: 'widget', widget: TOOLS.contract },
      items: [
        { id: 'f12-pj-9', type: 'steps', kind: 'applied',
          prompt: `Take the offer as it stands: ${n(C_HOURS)} hours a year at ${usd(HC.proposedRate)}, half in each season, parts of ${usd(B.partsPerHour)} an hour at cost plus ${pc(HC.partsMarkup, 0)}%. The contract adds variable overhead of ${usd(B.overheadPerHour, 2)} an hour and no fixed cost.`,
          steps: [
            { id: 'f12-pj-9a', type: 'num', kind: 'applied', prompt: 'By how much would the winter half raise the workshop’s income ($)?',
              answer: Math.round(winter.gain), check: () => 120 * (58 + 2.1 - 4.6), unit: '$', places: 0, tol: 0.5,
              wrong: [
                { value: Math.round(W_HOURS * (C_CM - ME.wage)), say: 'That charges the mechanics’ wages to the contract. In winter they are paid for those hours anyway.' },
                { value: Math.round(W_HOURS * (C_CM - WALKIN)), say: `That charges for lost walk-in work. In winter there are ${HC.winterSpareHours} idle hours, so nothing is displaced.` },
              ] },
            { id: 'f12-pj-9b', type: 'num', kind: 'applied', prompt: 'By how much would the summer half change it ($)? (Enter a fall as a negative number.)',
              answer: Math.round(summer.gain), check: () => 120 * (58 + 2.1 - 4.6 - 90.3), unit: '$', places: 0, tol: 0.5,
              wrong: [
                { value: Math.round(winter.gain), say: 'That treats summer like winter. In summer every contract hour pushes out a walk-in hour.' },
                { value: Math.round(-summer.gain), say: 'Check the sign: the contract hour brings in less than the walk-in hour it replaces.' },
              ] },
          ],
          solution: `A contract hour contributes ${n(HC.proposedRate)} + ${pc(HC.partsMarkup, 0)}% × ${n(B.partsPerHour)} − ${B.overheadPerHour.toFixed(2)} = ${usd(C_CM, 2)}. In winter that is all gain: ${n(W_HOURS)} × ${C_CM.toFixed(2)} = ${usd(winter.gain)}. In summer each hour gives up ${usd(WALKIN, 2)} of walk-in contribution: ${n(S_HOURS)} × (${C_CM.toFixed(2)} − ${WALKIN.toFixed(2)}) = ${usd(summer.gain)}. Over the year the offer adds ${usd(winter.gain + summer.gain)}, less than its winter half alone.` },
        { id: 'f12-pj-10', type: 'steps', kind: 'applied',
          prompt: 'Work out the hourly rate at which the contract neither adds to nor takes from the workshop’s income, season by season (parts terms unchanged).',
          steps: [
            { id: 'f12-pj-10a', type: 'num', kind: 'numerical', prompt: 'What is that rate in winter ($, 2 decimals)?',
              answer: r2(MIN_W), check: () => 4.6 - 2.1, unit: '$', places: 2, tol: 0.005,
              wrong: [{ value: r2(FULL_HOUR), say: 'That is the full cost of an hour. Wages and fixed overhead are paid in winter with or without the contract.' }, { value: r2(B.overheadPerHour), say: 'Allow for the margin on parts, which covers some of the variable overhead.' }] },
            { id: 'f12-pj-10b', type: 'num', kind: 'numerical', prompt: 'What is that rate in summer ($, 2 decimals)?',
              answer: r2(MIN_S), check: () => 4.6 - 2.1 + 90.3, unit: '$', places: 2, tol: 0.005,
              wrong: [{ value: B.chargeRate, say: 'That is the walk-in charge. The contract’s thinner parts markup has to be made up in the rate.' }] },
          ],
          solution: `Winter: variable overhead ${usd(B.overheadPerHour, 2)} less the ${usd(C_PARTS, 2)} earned on parts = ${usd(MIN_W, 2)}. Summer: add the ${usd(WALKIN, 2)} of walk-in contribution given up = ${usd(MIN_S, 2)}. A single rate for the whole year would have to be at least ${usd(MIN_FLAT, 2)}. These are floors, not prices to quote. At ${usd(MIN_W, 2)} the workshop would do ${n(W_HOURS)} hours of work and be no better off. The winter floor is also a short-run one: it holds only while the hours are idle and the wages are committed. If Mateo could cut winter hours instead, the wage would count too and the floor would be ${usd(MIN_W + ME.wage, 2)}. And work that is renewed year after year has to help pay for the mechanics and the rent, so over the long run hourly charges and parts margins together must average more than the full cost of ${usd(FULL_HOUR, 2)}.` },
        { id: 'f12-pj-11', type: 'mc', kind: 'applied',
          prompt: `Harbour Couriers says it can move services between seasons and would accept different rates. On these figures, what should Mateo propose?`,
          options: [
            `The whole year at ${usd(HC.proposedRate)}: that is above the full cost of ${usd(FULL_HOUR, 2)} an hour, so every hour makes a profit`,
            `Winter services at ${usd(HC.proposedRate)}, and summer ones only at ${usd(MIN_S, 2)} or more`,
            `Nothing below ${usd(B.chargeRate)} in either season, since a discount for one customer teaches every other customer to ask for one`,
            `Summer services at ${usd(HC.proposedRate)}, and winter ones only at the usual ${usd(B.chargeRate)}, because winter is when the workshop needs money`,
          ],
          answer: 1,
          feedback: {
            0: `Full cost says nothing about the season. In summer the hour could earn ${usd(WALKIN, 2)} from walk-in work, so ${usd(C_CM, 2)} is a step down.`,
            2: `The worry is fair, and worth a word in the contract. But it gives up ${usd(winter.gain)} for hours that would otherwise be idle.`,
            3: 'That is the wrong way round: winter hours are idle, and summer hours are the scarce ones.',
          },
          solution: `Winter at ${usd(HC.proposedRate)} adds ${usd(winter.gain)}; a summer hour is worth taking only from ${usd(MIN_S, 2)}. The ${n(W_HOURS)} winter hours fit easily in the ${HC.winterSpareHours} idle ones, and if all ${n(C_HOURS)} moved to winter the gain would double. The full cost of ${usd(FULL_HOUR, 2)} is the wrong test in both seasons: too high a bar in winter, too low in summer. If Harbour Couriers insisted on ${usd(HC.proposedRate)} all year, the deal would still add ${usd(winter.gain + summer.gain)}, so it beats no deal at all.` },
        { id: 'f12-pj-12', type: 'steps', kind: 'applied',
          prompt: `Each summer the mechanics build ${WB.perSummer} pairs of wheels, ${WB.hoursEach} hours a pair. A wheel builder offers to do the work for ${usd(WB.supplierPrice)} a pair; Brightwater would still buy the rims, hubs and spokes and sell the wheels at the same price. The pairs are built to customers’ orders, so they cannot be made ahead in winter. The hours freed would go to walk-in work.`,
          steps: [
            { id: 'f12-pj-12a', type: 'num', kind: 'applied', prompt: 'What does it cost Brightwater, in relevant terms, to build a pair itself in summer ($, 2 decimals)?',
              answer: r2(WHEEL_COST), check: () => 2.5 * (4.6 + 90.3), unit: '$', places: 2, tol: 0.005,
              wrong: [
                { value: r2(WB.hoursEach * FULL_HOUR), say: 'That is the full cost of 2.5 hours. The wages are paid either way; the walk-in work given up is what matters.' },
                { value: r2(WB.hoursEach * B.overheadPerHour), say: 'That would do in winter. In summer the hours have another use.' },
              ] },
            { id: 'f12-pj-12b', type: 'num', kind: 'applied', prompt: 'By how much would outsourcing all the summer pairs raise the year’s income ($)?',
              answer: Math.round(WHEEL_GAIN), check: () => 60 * (237.25 - 95), unit: '$', places: 0, tol: 0.5,
              wrong: [{ value: Math.round(WB.perSummer * (WB.hoursEach * FULL_HOUR - WB.supplierPrice)), say: 'That compares the supplier’s price with full cost, which leaves out the walk-in contribution and counts wages that do not change.' }] },
          ],
          solution: `A pair uses ${WB.hoursEach} hours: ${WB.hoursEach} × ${B.overheadPerHour.toFixed(2)} of variable overhead and ${WB.hoursEach} × ${WALKIN.toFixed(2)} of walk-in contribution given up = ${usd(WHEEL_COST, 2)}, against ${usd(WB.supplierPrice)}. Outsourcing gains ${usd(WHEEL_COST - WB.supplierPrice, 2)} a pair, ${usd(WHEEL_GAIN)} for ${WB.perSummer}, and frees ${n(WB.perSummer * WB.hoursEach)} hours. In winter the same pair would cost only ${usd(WB.hoursEach * B.overheadPerHour, 2)} to build, so ask whether any standard pairs could be made ahead after all: that would beat the supplier. Check the builder’s quality first: a wheel that fails has Brightwater’s name on it.` },
      ],
    },
    {
      id: 'review', title: 'Read 2030 and judge the e-bike bay',
      html: 'Before the memo, look back. The workshop earned less than its 2030 budget. Flex the budget to the hours billed, separate volume from prices, costs and paid hours, and ask what each variance says about pricing and staffing. Then judge the bay the loan paid for by what it added.',
      tool: { kind: 'widget', widget: TOOLS.flex },
      items: [
        { id: 'f12-pj-13', type: 'steps', kind: 'applied',
          prompt: `The table gives the workshop’s 2030 budget and actual figures. Charges, parts and ${usd(B.overheadPerHour, 2)} an hour of other overhead vary with billable hours; the wages budget and the rest of the overhead do not.`,
          data: { table: yearTable },
          steps: [
            { id: 'f12-pj-13a', type: 'num', kind: 'numerical', prompt: 'What should operating income have been for the hours the workshop billed ($, nearest dollar)?',
              answer: Math.round(INC.flexible), check: () => 3_464 * 90.3 - 157_400, unit: '$', places: 0, tol: 1,
              wrong: [{ value: Math.round(INC.static * A.billableHours / B.billableHours), say: 'That scales the whole income, wages and rent included. Flex only what varies with hours.' }, { value: Math.round(INC.static), say: `That is the static budget, at ${n(B.billableHours)} hours.` }] },
            { id: 'f12-pj-13b', type: 'num', kind: 'numerical', prompt: 'How much of the shortfall against budget came from billing fewer hours ($, nearest dollar)?',
              answer: Math.round(Math.abs(INC.volumeVariance)), check: () => 136 * 90.3, unit: '$', places: 0, tol: 1,
              wrong: [{ value: Math.round((B.billableHours - A.billableHours) * B.chargeRate), say: 'That is the lost charges. Lost hours also lose their parts margin and save their variable overhead.' }] },
            { id: 'f12-pj-13c', type: 'num', kind: 'numerical', prompt: 'How much came from everything else (prices, costs and hours paid), at the hours billed ($, nearest dollar)?',
              answer: Math.round(Math.abs(INC.flexibleVariance)), check: () => 155_399.2 - (306_564 + 63_400 - 47_300 - 136_136 - 41_721), unit: '$', places: 0, tol: 1,
              wrong: [{ value: Math.round(Math.abs(INC.total)), say: 'That is actual against the static budget, volume included.' }] },
          ],
          solution: `Budgeted income was ${n(B.billableHours)} × ${CM.toFixed(2)} − ${n(PD.cvpFixed)} = ${usd(INC.static)}. At ${n(A.billableHours)} hours it should have been ${usd(INC.flexible)}: a sales-volume variance of ${vr(INC.volumeVariance)}. Actual income was ${usd(INC.actual)}: a flexible-budget variance of ${vr(INC.flexibleVariance)}. Of the ${usd(INC.total)} shortfall, a little over half came from billing fewer hours.` },
        { id: 'f12-pj-14', type: 'steps', kind: 'applied',
          prompt: `Look inside the flexible-budget variance. The workshop charged ${usd(REALISED, 2)} an hour on average after discounts and warranty work, against ${usd(B.chargeRate)}. The wages budget was ${n(ME.paidHoursBudget)} hours at ${usd(ME.wage, 2)}; it paid ${n(A.paidHours)} hours at ${usd(A.wage, 2)}.`,
          steps: [
            { id: 'f12-pj-14a', type: 'num', kind: 'numerical', prompt: 'What did discounts and warranty work cost, as a price variance on the hours billed ($)?',
              answer: Math.round(CHARGE_VAR), check: () => 1.5 * 3_464, unit: '$', places: 0, tol: 0.5,
              wrong: [{ value: Math.round((B.chargeRate - REALISED) * B.billableHours), say: 'A price variance is measured on the hours actually billed.' }] },
            { id: 'f12-pj-14b', type: 'num', kind: 'numerical', prompt: 'What is the size of the wage-rate variance ($)?',
              answer: Math.round(LAB.rate), check: () => 0.6 * 4_760, unit: '$', places: 0, tol: 0.5,
              wrong: [{ value: Math.round(LAB.total), say: 'That is the whole wages variance. Take out the extra hours paid.' }] },
            { id: 'f12-pj-14c', type: 'num', kind: 'numerical', prompt: `What did the paid hours beyond ${n(ME.paidHoursBudget)} cost, at the budgeted wage ($)?`,
              answer: Math.round(LAB.efficiency), check: () => 60 * 28, unit: '$', places: 0, tol: 0.5,
              wrong: [{ value: Math.round((A.paidHours - ME.paidHoursBudget) * A.wage), say: 'Use the budgeted wage. The higher wage is already in the rate variance.' }] },
          ],
          solution: `Price: (${B.chargeRate} − ${REALISED.toFixed(2)}) × ${n(A.billableHours)} = ${vr(CHARGE_VAR)}, the largest part. Wage rate: (${A.wage.toFixed(2)} − ${ME.wage.toFixed(2)}) × ${n(A.paidHours)} = ${vr(LAB.rate)}. Paid hours: ${n(A.paidHours - ME.paidHoursBudget)} × ${ME.wage} = ${vr(LAB.efficiency)}. The workshop paid for more hours in a year when it billed fewer: ${pc(UTIL_A)}% of paid hours were billed, against ${pc(UTIL_B)}% budgeted. The hours variance is not a sign of slow work: nobody measured how long a job should take, only how much paid time was billed.` },
        { id: 'f12-pj-15', type: 'steps', kind: 'applied',
          prompt: `Parts should earn ${pc(B.partsMarkup, 0)}% on cost, and jobs should use ${usd(B.partsPerHour)} of them an hour. In 2030 parts that cost ${usd(A.partsCost)} were sold for ${usd(A.partsRevenue)} on ${n(A.billableHours)} billable hours. Split the shortfall in parts margin in two.`,
          steps: [
            { id: 'f12-pj-15a', type: 'num', kind: 'numerical', prompt: 'How much margin was lost because the markup achieved was too low ($)?',
              answer: Math.round(MARKUP_VAR), check: () => 47_300 * 0.35 - 16_100, unit: '$', places: 0, tol: 0.5,
              wrong: [{ value: Math.round(MARKUP_VAR + PARTS_VOL_VAR), say: 'That is the whole shortfall against the flexible budget. Part of it comes from using a lower value of parts.' }] },
            { id: 'f12-pj-15b', type: 'num', kind: 'numerical', prompt: 'How much was lost because the parts used cost less than the hours allow, at the budgeted markup ($, nearest dollar)?',
              answer: Math.round(PARTS_VOL_VAR), check: () => (3_464 * 14 - 47_300) * 0.35, unit: '$', places: 0, tol: 1,
              wrong: [{ value: Math.round(B.partsPerHour * A.billableHours - A.partsCost), say: 'That is the difference in the cost of parts. The workshop lost only the markup on it.' }] },
          ],
          solution: `Margin achieved: ${n(A.partsRevenue)} − ${n(A.partsCost)} = ${usd(PARTS_MARGIN)}, a markup of ${pc(MARKUP)}%. At ${pc(B.partsMarkup, 0)}% the same parts would have earned ${usd(A.partsCost * B.partsMarkup)}: ${vr(MARKUP_VAR)}. The hours allowed ${usd(B.partsPerHour * A.billableHours)} of parts; using ${usd(B.partsPerHour * A.billableHours - A.partsCost)} less gave up ${pc(B.partsMarkup, 0)}% of that: ${vr(PARTS_VOL_VAR)}. Both are small beside the charge-rate variance. The records do not show whether suppliers’ prices moved, so this says nothing about how well parts were bought.` },
        { id: 'f12-pj-16', type: 'steps', kind: 'applied',
          prompt: `The table is the usual report on the e-bike bay: it credits the bay with every hour billed on e-bikes and shares the workshop’s common costs by billable hours. Mateo’s job diary tells a different story. Without the bay, about ${n(EB.billableHours2030 - BAY_EXTRA_HOURS)} of those ${n(EB.billableHours2030)} hours would have gone to ordinary repairs that the workshop turned away; only about ${BAY_EXTRA_HOURS}, mostly in the quiet months, would have gone unbilled. Take every billed hour to earn the same contribution. Wages, rent, insurance, tools and utilities would have been the same without the bay; its depreciation and the diagnostics subscription would not have been paid at all. The equipment cost ${usd(EB.equipmentCost)} on 1 January 2028 and is written off over five years straight line; the bay’s stock stayed at ${usd(EB.stock)}. Use average net book value, and ${BW.lender}’s ${pc(LENDER_RATE, 0)}% as the required return.`,
          data: { table: { head: ['E-bike bay, 2030, shared by hours', '$'], rows: [...BAY, ['Income reported', BAY_REPORTED]].map(([k, v]) => [k, `${v < 0 ? '−' : ''}${n(Math.abs(v))}`]) } },
          steps: [
            { id: 'f12-pj-16a', type: 'num', kind: 'applied', prompt: 'What are the bay’s average operating assets for 2030 ($)?',
              answer: BAY_ASSETS, check: () => (6_000 + 4_000) / 2 + 6_000, unit: '$', places: 0, tol: 0.5,
              wrong: [{ value: NBV1 + EB.stock, say: 'That uses the year-end book value. Average the opening and closing figures.' }, { value: EB.equipmentCost + EB.stock, say: 'That uses the equipment’s original cost. The question asks for net book value.' }] },
            { id: 'f12-pj-16b', type: 'num', kind: 'applied', prompt: 'How much did the bay add to the workshop’s income in 2030 ($, nearest dollar)?',
              answer: BAY_INCOME, check: () => 150 * (92_925 + 4_880 - 4_830) / 1_050 - 2_000 - 2_400, unit: '$', places: 0, tol: 8,
              wrong: [
                { value: BAY_REPORTED, say: `That is the shared report. It credits the bay with ${n(EB.billableHours2030 - BAY_EXTRA_HOURS)} hours the mechanics would have billed anyway, and charges it with costs that would not have changed.` },
                { value: Math.round(BAY_EXTRA_HOURS * BAY_CM), say: 'That is the contribution of the extra hours. Take off the costs that exist only because of the bay.' },
                { value: Math.round(EB.billableHours2030 * BAY_CM - BAY_OWN), say: `That leaves out the shared costs, rightly, but still counts all ${n(EB.billableHours2030)} hours. Only the extra ones are the bay’s doing.` },
              ] },
            { id: 'f12-pj-16c', type: 'num', kind: 'applied', prompt: 'What is its ROI on the income it added (%, nearest whole percent)?',
              answer: Math.round(BAY_ROI * 100), check: () => (150 * 92_975 / 1_050 - 4_400) / 11_000 * 100, unit: '%', places: 0, tol: 1,
              wrong: [
                { value: Math.round(BAY_REPORTED / BAY_ASSETS * 100), say: 'That uses the income in the shared report. Use what the bay added.' },
                { value: Math.round(BAY_INCOME / (EB.equipmentCost + EB.stock) * 100), say: 'That divides by assets at original cost. Use average net book value.' },
              ] },
            { id: 'f12-pj-16d', type: 'num', kind: 'applied', prompt: 'What is its residual income on the income it added ($, nearest dollar)?',
              answer: Math.round(BAY_RI), check: () => 150 * 92_975 / 1_050 - 4_400 - 0.08 * 11_000, unit: '$', places: 0, tol: 8,
              wrong: [{ value: BAY_INCOME, say: 'That is the income the bay added. Take off 8% of its average assets.' }, { value: Math.round(BAY_REPORTED - LENDER_RATE * BAY_ASSETS), say: 'That starts from the shared report. Start from what the bay added.' }] },
          ],
          solution: `Average assets: (${n(NBV0)} + ${n(NBV1)}) ÷ 2 + ${n(EB.stock)} = ${usd(BAY_ASSETS)}. A billed hour contributed (${n(BAY[0][1])} + ${n(BAY[1][1])} − ${n(-BAY[2][1])}) ÷ ${n(EB.billableHours2030)} = ${usd(BAY_CM, 2)}, so the bay added ${BAY_EXTRA_HOURS} × ${BAY_CM.toFixed(2)} − ${n(DEP)} − ${n(B.overheadFixed.diagnostics)} = ${usd(BAY_INCOME)}. ROI = ${pc(BAY_ROI, 0)}%; residual income = ${n(BAY_INCOME)} − ${pc(LENDER_RATE, 0)}% × ${n(BAY_ASSETS)} = ${usd(BAY_RI)}. The shared report would give an ROI of ${pc(BAY_REPORTED / BAY_ASSETS, 0)}%, which measures the mechanics’ year, not the bay: most of that income would have been earned on ordinary repairs. This is the test you used for the contract, counting only what changes. The bay still pays, and the answer does not hang on the diary being exact: about ${n(BAY_HOURS_NEEDED)} extra hours a year would cover its own costs and the ${pc(LENDER_RATE, 0)}%. Two limits remain. The income is before any pay for Mateo, so if the bay takes up Mateo’s time, the worth of that time comes off. And ROI flatters old equipment: the book value falls by ${usd(DEP)} a year, so the ratio climbs even when nothing improves.` },
        { id: 'f12-pj-17', type: 'mc', kind: 'applied',
          prompt: `Suppose a second e-bike stand would need ${usd(STAND.assets)} of equipment and stock and add ${usd(STAND.income)} a year to the workshop’s income, counting only extra hours and after its own depreciation. Mateo objects: “It would drag the bay’s return down.” Which answer is right?`,
          options: [
            'Mateo is right: a stand that lowers the bay’s ROI makes the workshop poorer',
            'Mateo is mistaken: the bay’s ROI would go up, because income goes up',
            'ROI would fall, but residual income would rise, so the stand pays',
            'Neither measure can judge it until the first stand’s equipment is fully written off',
          ],
          answer: 2,
          feedback: {
            0: 'A lower average return is not a lower profit. The stand adds more than the 8% its assets must earn.',
            1: `ROI would fall from ${pc(BAY_ROI, 0)}% to ${pc(stand.roiAfter, 0)}%, because assets would more than double.`,
            3: 'The decision depends on what the new stand earns on its own assets, not on the age of the old ones.',
          },
          solution: `The stand earns ${pc(STAND.income / STAND.assets, 0)}% on money that costs ${pc(LENDER_RATE, 0)}%. With it, ROI = ${n(BAY_INCOME + STAND.income)} ÷ ${n(BAY_ASSETS + STAND.assets)} = ${pc(stand.roiAfter, 0)}%, and residual income rises by ${n(STAND.income)} − ${pc(LENDER_RATE, 0)}% × ${n(STAND.assets)} = ${usd(stand.riChange)}. ROI discourages any project below its present level, however good. Two cautions: ${pc(LENDER_RATE, 0)}% is what the lender charges, and an owner carrying the risk should want more; and a stand needs a mechanic with hours to fill it, which in summer Brightwater does not have.` },
      ],
    },
    {
      id: 'memo', title: 'Advise Mateo',
      html: 'Write to Mateo in plain words. Lead with the decision on the contract: whether, at what rate and in which season. Then the wheel builds, what 2030’s variances say about pricing and staffing, and two measures worth watching in 2031.',
      items: [
        { id: 'f12-pj-18', type: 'short', kind: 'applied',
          prompt: 'Write the memo to Mateo on the Harbour Couriers contract and the workshop’s plan for 2031 (250–350 words).',
          rubric: [
            `Recommends the winter services at ${usd(HC.proposedRate)} (about ${usd(winter.gain)} a year) and summer services only at about ${usd(MIN_S)} an hour or more, and says why: idle hours in winter, walk-in work given up in summer.`,
            `Explains why the full cost of about ${usd(FULL_HOUR)} an hour is the wrong test for this decision, without dropping it for long-run pricing.`,
            `Recommends outsourcing the summer wheel builds (about ${usd(WHEEL_GAIN)} a year), with the condition that the freed hours are filled and the quality is checked.`,
            `Uses the flexible budget: about ${usd(INC.volumeVariance)} of the shortfall came from fewer hours and ${usd(INC.flexibleVariance)} from prices, costs and hours paid, led by discounts and warranty work, then wages.`,
            'Links the variances to staffing: more hours paid and fewer billed, so fill winter before hiring.',
            'Proposes two scorecard measures for 2031 with targets, and says how each could mislead.',
            'States a limit: a walk-in customer may hear of the discount, the summer demand is Mateo’s own estimate, or the monthly records are SIMULATED.',
          ],
          model: `<b>Recommendation.</b> Offer Harbour Couriers its winter services at ${usd(HC.proposedRate)} an hour, and summer services only at ${usd(Math.ceil(MIN_S))} or more. <b>Why.</b> In winter the mechanics have ${HC.winterSpareHours} idle paid hours, so each contract hour adds ${usd(C_CM, 2)}: ${usd(winter.gain)} for ${n(W_HOURS)} hours. In summer each one would push out a walk-in hour worth ${usd(WALKIN, 2)}, and the same ${usd(HC.proposedRate)} would lose ${usd(-summer.gain)}. The full cost of an hour, ${usd(FULL_HOUR, 2)}, matters for your normal prices; here it hides the difference between the seasons. If they insist on one rate all year, ${usd(HC.proposedRate)} still adds ${usd(winter.gain + summer.gain)}. <b>Wheels.</b> Send the summer wheel builds out at ${usd(WB.supplierPrice)} a pair: building one yourselves gives up ${usd(WHEEL_COST, 2)}. Outsourcing is worth ${usd(WHEEL_GAIN)} a year if the freed hours are filled; try ten pairs first to check the quality. Together the two steps add about ${usd(PLAN_GAIN)}. <b>What 2030 says.</b> The workshop earned ${usd(INC.actual)}, ${usd(INC.total)} below budget: ${usd(INC.volumeVariance)} from billing ${n(B.billableHours - A.billableHours)} fewer hours, and ${usd(INC.flexibleVariance)} from prices, costs and hours paid. Discounts and warranty work took ${usd(CHARGE_VAR)} of that and wages ${usd(LAB.total)}. The mechanics were paid for ${n(A.paidHours - ME.paidHoursBudget)} more hours than planned and billed fewer, so fill the winter before hiring anyone. The e-bike bay added about ${usd(BAY_INCOME)}, well above the ${usd(LENDER_RATE * BAY_ASSETS)} that ${pc(LENDER_RATE, 0)}% on its assets requires. <b>Watch in 2031.</b> First, billed hours as a share of paid hours: ${pc(UTIL_A, 0)}% in 2030, target ${pc(UTIL_B, 0)}%. It could be raised by padding jobs, so read it beside the second: the average charge an hour after discounts and warranty work, ${usd(REALISED, 2)} against ${usd(B.chargeRate)}. <b>Limits.</b> The plan rests on your estimate that summer work is turned away; keep a count this year. Walk-in customers may hear of the fleet rate, so tie it to winter and to volume.` },
      ],
    },
  ],
  rubric: [
    'Overhead is estimated from all the records, the rate rests on billable hours and includes unbilled time, and the under-applied balance is explained as well as computed.',
    'The break-even treats the mechanics’ wages as committed, and says what operating income leaves out.',
    'The contract and the wheel builds are judged on costs and contributions that change, season by season, with the opportunity cost of summer hours counted once.',
    'The 2030 shortfall is split with a flexible budget, variances carry F or U, and their causes are suggested rather than asserted.',
    'The e-bike bay is judged on the income it added, not on a share of the workshop’s, and by residual income as well as ROI, with the assets and the required return stated.',
    'The memo gives Mateo a decision, a rate and a season, two measures for 2031 and the limits of the analysis.',
  ],
  verify() {
    return [
      ['overhead: high-low variable', HL.variable, 4.8072, 5e-5],
      ['overhead: high-low fixed a month', HL.fixed, 2188.04, 0.005],
      ['overhead: least-squares variable', LS.variable, 4.5054, 5e-5],
      ['overhead: least-squares fixed a month', LS.fixed, 2114.21, 0.005],
      ['overhead: 2030 budget', PD.overheadBudget, 73_160, 1e-6],
      ['overhead: predetermined rate', RATE, 20.3222, 5e-5],
      ['jobs: W-2207 cost', J1.cost.total, 645.06, 0.005],
      ['jobs: W-2231 cost', J2.cost.total, 794.63, 0.005],
      ['jobs: W-2254 cost', J3.cost.total, 265.81, 0.005],
      ['overhead: under-applied', UNDER, 8390.42, 0.005],
      ['overhead: the under-applied balance splits exactly', OH_IDLE + OH_VOLUME + OH_OTHER - UNDER, 0, 1e-6],
      ['break-even: contribution an hour', CM, 90.30, 1e-9],
      ['break-even: full cost of the budgeted hours = fixed costs + variable overhead', FULL_HOUR * B.billableHours - PD.cvpFixed - B.overheadPerHour * B.billableHours, 0, 1e-6],
      ['break-even: hours', BE, 1743.08, 0.005],
      ['break-even: margin of safety at 3,464 hours', MOS.ratio, 0.4968, 5e-5],
      ['break-even: degree of operating leverage', DOL, 2.013, 5e-4],
      ['contract: winter gain', winter.gain, 6_660, 1e-6],
      ['contract: summer change', summer.gain, -4_176, 1e-6],
      ['contract: winter floor', MIN_W, 2.50, 1e-9],
      ['contract: summer floor', MIN_S, 92.80, 1e-9],
      ['contract: winter hours fit in the idle hours', W_HOURS <= HC.winterSpareHours ? 1 : 0, 1, 0],
      ['wheels: relevant cost a pair', WHEEL_COST, 237.25, 1e-9],
      ['wheels: gain from outsourcing', WHEEL_GAIN, 8_535, 1e-6],
      ['review: static budget income equals the CVP income at budget', INC.static, INCOME_AT(B.billableHours), 1e-6],
      ['review: flexible-budget income', INC.flexible, 155_399.2, 1e-6],
      ['review: sales-volume variance', INC.volumeVariance, 12_280.8, 1e-6],
      ['review: actual income', INC.actual, 144_807, 1e-6],
      ['review: flexible-budget variance', INC.flexibleVariance, 10_592.2, 1e-6],
      ['review: the parts of the flexible-budget variance add up', CHARGE_VAR + LAB.total + MARKUP_VAR + PARTS_VOL_VAR + OH_OTHER - INC.flexibleVariance, 0, 1e-6],
      ['bay: average assets', BAY_ASSETS, 11_000, 0],
      ['bay: the report shared by hours', BAY_REPORTED, 40_823, 1e-6],
      ['bay: contribution of a billed hour in 2030', BAY_CM, 88.5476, 5e-5],
      ['bay: income it added', BAY_INCOME, 8_882, 1e-6],
      ['bay: ROI on the income it added', BAY_ROI, 0.8075, 5e-5],
      ['bay: residual income', BAY_RI, 8_002, 1e-6],
      ['bay: extra hours at which residual income is zero', BAY_HOURS_NEEDED, 59.63, 0.005],
      ['bay: the second stand lowers ROI and raises residual income', stand.roiAfter < BAY_ROI && stand.riChange > 0 ? 1 : 0, 1, 0],
    ];
  },
};
