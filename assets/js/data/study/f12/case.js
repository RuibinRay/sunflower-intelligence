// case.js — the F12 Managerial Accounting and Control story: Lantern Coffee & Catering starts roasting its own coffee.
// In October 2029 Ana Lim decides to roast in-house when Kilnworth's fixed-price contract (F08) ends on 31 December
// 2029; the 2030 budget is set in November–December 2029; Roaster A is commissioned in December 2029 and roasting runs
// from 2 January 2030; the year is reviewed in January–February 2031. One source of truth for every figure F12's
// lessons, exercises, assessments and project use. Every person, business, price, volume and result here is FICTIONAL
// and invented for teaching (Lantern and its people from F00; Kwame Asante, Farah Delgado, Greenhaven Importers, Cove
// Hotels, Larder Lane Bakery and the wholesale accounts are new). The cafés' monthly figures in data.js are SIMULATED
// (tools/study/f12-data.py).
//
// Agrees with earlier courses (checked in IDENTITIES):
// - f02/f03 (chart, cafés): F12's CHART is F03's chart (F02's plus Contract Asset, leases, line of credit and Café
//   Sales Revenue) with the cost-accounting accounts added at free numbers; the cafés (Harbourside and Millbrook,
//   opened 1 March 2027) pay $2,000 a month each under F03's leases; café cost of goods ran at 31% of sales (F03).
// - b01/b03: free delivery on online orders over $35, otherwise $4.95; the courier costs $5.20 a parcel.
// - f05: Roaster A (15 kg batch), $48,000, 7 years, $8,000 residual; the 16% roast loss (1 ÷ 0.84 = 1.1905, which
//   Kwame rounds to 1.19 green kg per roasted kg); the kitchen corner worth $300 a month as a sublet ($3,600 a year, an
//   opportunity cost); the second kitchen's 42% variable-cost share; Hollis Avery's 30% stake; the 25% tax rate.
// - f07: the operations manager's $44,000 (now named: Farah Delgado); the 2030 café sales forecast ($317,030), against
//   which the 2030 café budget ($317,100) differs by $70 (rounded tickets); F07's five-year model is NOT edited.
// - f08: Coastline's $80,000 term loan at 7.5% (the financing Lantern accepted in F08) and the 1.0 (end-2029) and 1.2
//   (end-2030) current-ratio covenants; Kilnworth's $37.50 a kg fixed price for 2029, which stays its 2030 price for
//   250 g retail bags. The opening balance sheet at 31 December 2029 is F07's 2029 forecast run on F08's $80,000 loan
//   (f07 scenario({ termAmount: 80,000 }), the plan F08 itself uses), plus the roaster, its $40,000 Coastline
//   equipment loan and the opening roastery stocks Lantern paid for in December 2029.
//
// Lesson data and project data are kept apart: everything above the PROJECT ONLY line is for lessons, exercises and
// assessments. BRIGHTWATER and PROJECT_DERIVED (Brightwater Bike Repair's workshop, January 2031) are the project's;
// lessons must not use them.
import { CAFE_MONTH_COLUMNS, CAFE_MONTHS as CAFE_ROWS, PROJECT_WORKSHOP_COLUMNS, PROJECT_WORKSHOP_MONTHS } from './data.js?v=51';
import { CHART as F03_CHART, FACTS as F03F } from '../f03/case.js?v=51';
import { DELIVERY as B01_DELIVERY } from '../b01/case.js?v=51';
import { SHOP_MODEL as B03_SHOP } from '../b03/case.js?v=51';
import { ROASTER as F05_ROASTER, ROASTERS as F05_ROASTERS, KITCHEN as F05_KITCHEN, TAX as F05_TAX, HOLLIS as F05_HOLLIS } from '../f05/case.js?v=51';
import { FORECAST as F07_FORECAST, ASSUME as F07_ASSUME, FINANCE as F07_FINANCE, scenario as f07Scenario } from '../f07/case.js?v=51';
import { FINANCING as F08_FINANCING, COFFEE as F08_COFFEE } from '../f08/case.js?v=51';
import { LOAN_REQUEST as BW_LOAN } from '../f03/brightwater.js?v=51';
import * as M from '../../../core/managerial.js?v=51';
import * as A from '../../../core/accounting.js?v=51';

const near = (a, b, tol = 1e-9) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(b));
const sum = (a) => a.reduce((s, x) => s + x, 0);
const r2 = (x) => Math.round(x * 100) / 100;
const by = (rows, key) => rows.reduce((o, r) => ((o[r[key]] ||= []).push(r), o), {});

export const TIMELINE = {
  decision: 'October 2029', budget: 'November–December 2029', commissioning: 'December 2029', roastingStarts: '2030-01-02',
  year: 2030, review: 'January–February 2031', scorecard: 'February 2031',
};
export const TAX_RATE = F05_TAX;
/** People (refer to Kwame and Farah by name; if a pronoun is unavoidable, they/them). */
export const PEOPLE = {
  ana: { name: 'Ana Lim', role: 'founder and chief executive' },
  hollis: { name: F05_HOLLIS.name, role: 'director and 30% shareholder', stake: F05_HOLLIS.stake },
  kwame: { name: 'Kwame Asante', role: 'head roaster', hired: '2029-12-01', salary: 45_000 },
  farah: { name: 'Farah Delgado', role: 'operations manager (budget owner for the cafés)', hired: '2028-01', salary: F07_ASSUME.opsManager },
};
/** Businesses (fictional). */
export const ORGS = {
  kilnworth: 'Kilnworth Roasting', greenhaven: 'Greenhaven Importers', cove: 'Cove Hotels', larderLane: 'Larder Lane Bakery', bank: 'Coastline Bank',
};

// ================================================================ the chart: F03's, plus the accounts costing needs
/** F12's chart of accounts: F03's (F02's course chart plus Contract Asset, leasehold improvements, leases, the line of
 *  credit and Café Sales Revenue) with raw materials, work in process and finished goods, the overhead clearing
 *  accounts, standard-cost variance accounts, wholesale revenue and sales commissions. The clearing accounts (511, 512)
 *  are expense-type: actual overhead is debited, overhead applied to work in process is credited, and the balance left
 *  at the year end (under- or over-applied) is closed to Cost of Goods Sold (511) or Cost of Services (512). */
export const CHART = [
  ...F03_CHART,
  { no: 113, name: 'Raw Materials—Green Coffee', type: 'asset', group: 'current' },
  { no: 114, name: 'Raw Materials—Packaging', type: 'asset', group: 'current' },
  { no: 117, name: 'Work in Process—Roasting', type: 'asset', group: 'current' },
  { no: 119, name: 'Work in Process—Packing', type: 'asset', group: 'current' },
  { no: 121, name: 'Finished Goods—Roasted Coffee', type: 'asset', group: 'current' },
  { no: 122, name: 'Work in Process—Catering Jobs', type: 'asset', group: 'current' },
  { no: 407, name: 'Wholesale Coffee Revenue', type: 'revenue' },
  { no: 511, name: 'Manufacturing Overhead', type: 'expense', section: 'cost' },
  { no: 512, name: 'Kitchen Overhead', type: 'expense', section: 'cost' },
  { no: 513, name: 'Materials Price Variance', type: 'expense', section: 'cost' },
  { no: 514, name: 'Materials Usage Variance', type: 'expense', section: 'cost' },
  { no: 516, name: 'Labour Variances', type: 'expense', section: 'cost' },
  { no: 517, name: 'Overhead Variances', type: 'expense', section: 'cost' },
  { no: 577, name: 'Sales Commissions Expense', type: 'expense' },
].sort((a, b) => a.no - b.no);

// ================================================================ the roastery
const RA = F05_ROASTERS[0];
/** Roaster A, bought December 2029: price + installation and ventilation, straight-line book depreciation (F05's MACRS
 *  is a tax matter, not used here). It sits in the corner of the original kitchen F05 valued at $300 a month as a
 *  sublet: charged to the roastery as occupancy, and an opportunity cost. A full batch is 15 kg of green coffee
 *  (12.6 kg roasted); single origins roast in half batches (7.5 kg green, 6.3 kg roasted). */
export const ROASTERY = {
  machine: RA.name, price: RA.price, installation: 9_000, cost: RA.price + 9_000, life: RA.life, residual: RA.salvage,
  depreciation: (RA.price + 9_000 - RA.salvage) / RA.life,
  batch: { green: 15, roasted: 12.6, halfRoasted: 6.3 },
  practicalKg: 7_200,                                   // roasted kg a year on one shift (about 570 full batches)
  occupancy: { monthly: F05_ROASTER.space / 12, annual: F05_ROASTER.space },
  loan: { lender: ORGS.bank, amount: 40_000, rate: 0.078, years: 5, drawn: '2029-12-20', firstPayment: '2030-01-31' },
};
ROASTERY.cashPaid = ROASTERY.cost - ROASTERY.loan.amount;

/** Green coffee: Greenhaven's 2030 standard prices per green kg (the futures "standard grade" price plus a quality
 *  differential for each origin), and the yield standard. */
export const GREEN = {
  importer: ORGS.greenhaven,
  prices: { Brazil: 8.20, Colombia: 10.40, Ethiopia: 12.60, Sumatra: 11.80 },
  roastLoss: F05_ROASTER.weightLoss,
  standardYield: 1.19,                                  // green kg per roasted kg (1 ÷ 0.84 = 1.1905, rounded by Kwame)
};
const ORIGINS = Object.keys(GREEN.prices);
/** Lantern's five roasted coffees and their green recipes (shares of green input). */
export const PRODUCTS = {
  HB: { name: 'House Blend', recipe: { Brazil: 0.60, Colombia: 0.25, Ethiopia: 0.15 }, batch: 'full' },
  ER: { name: 'Espresso Roast', recipe: { Brazil: 0.70, Sumatra: 0.30 }, batch: 'full' },
  CO: { name: 'Colombia Huila', recipe: { Colombia: 1 }, batch: 'half' },
  ET: { name: 'Ethiopia Yirgacheffe', recipe: { Ethiopia: 1 }, batch: 'half' },
  SU: { name: 'Sumatra Mandheling', recipe: { Sumatra: 1 }, batch: 'half' },
};
const PRODUCT_KEYS = Object.keys(PRODUCTS);
/** Formats: bag size, packaging per bag and per kg, standard packing hours per kg. */
export const FORMATS = {
  '250g': { kg: 0.25, packagingPerBag: 0.35, packagingPerKg: 1.40, packingHours: 0.16 },
  '1kg': { kg: 1, packagingPerBag: 0.90, packagingPerKg: 0.90, packingHours: 0.05 },
  '5kg': { kg: 5, packagingPerBag: 2.00, packagingPerKg: 0.40, packingHours: 0.02 },
};
/** Standards for 2030: direct labour, variable overhead (on direct-labour hours: a simplification the ABC lesson
 *  criticises) and the fixed manufacturing overhead budget, applied per roasted kg at a 5,000 kg denominator. */
export const STANDARDS = {
  labourRate: 25.00, roastingHours: 0.04, vohRate: 6.00,
  foh: { headRoaster: PEOPLE.kwame.salary, depreciation: ROASTERY.depreciation, maintenance: 2_500, occupancy: ROASTERY.occupancy.annual, utilities: 1_400, insurance: 1_500, quality: 2_000 },
  denominatorKg: 5_000,
};
const FOH = sum(Object.values(STANDARDS.foh));
const FOH_RATE = M.predeterminedRate({ budgetOverhead: FOH, budgetBase: STANDARDS.denominatorKg });
const greenCostPerGreenKg = (recipe, prices = GREEN.prices) => sum(Object.entries(recipe).map(([o, s]) => s * prices[o]));
const hoursPerKg = (format) => STANDARDS.roastingHours + FORMATS[format].packingHours;
/** The standard cost card for one roasted kg of a product in a format (engine: standardCostCard). */
export const costCard = (product, format) => M.standardCostCard({
  inputs: [
    ...Object.entries(PRODUCTS[product].recipe).map(([o, s]) => ({ name: `Green ${o}`, quantity: s * GREEN.standardYield, price: GREEN.prices[o], unit: 'green kg' })),
    { name: `Packaging (${format})`, quantity: 1 / FORMATS[format].kg, price: FORMATS[format].packagingPerBag, unit: 'bags' },
    { name: 'Direct labour', quantity: hoursPerKg(format), price: STANDARDS.labourRate, unit: 'hours' },
    { name: 'Variable overhead', quantity: hoursPerKg(format), price: STANDARDS.vohRate, unit: 'direct-labour hours' },
    { name: 'Fixed overhead', quantity: 1, price: FOH_RATE, unit: 'kg', kind: 'fixed' },
  ],
});

// ================================================================ prices
/** Kilnworth Roasting's 2030 price list to Lantern, per roasted kg by format (the market alternative for every
 *  transfer-price and make-or-buy question); decaf in 250 g bags. Lantern keeps buying decaf. */
export const KILNWORTH_2030 = { perKg: { '250g': F08_COFFEE.forwardPerKg, '1kg': 36.50, '5kg': 35.00 }, decafPerKg: 38.00 };
/** Shop (online) prices per bag; wholesale list per kg; wholesale delivery, commission and trade marketing. */
export const PRICES_2030 = {
  shop: { HB: { '250g': 15.00, '1kg': 49.00 }, ER: { '250g': 16.50, '1kg': 52.00 }, CO: { '250g': 18.00 }, ET: { '250g': 20.50 }, SU: { '250g': 19.00 } },
  decaf250: 17.50, giftBox: 64.00,
  wholesale: { HB: 30.00, ER: 29.00, CO: 36.00, ET: 40.00, SU: 38.00 },
};
export const WHOLESALE_TERMS = { deliveryPerKg: 1.20, commission: 0.05, tradeMarketing: 1_500, rep: 'a part-time wholesale rep on 5% commission', creditDays: 30 };
const priceFor = (line, prices = PRICES_2030) => (line.channel === 'wholesale' ? prices.wholesale[line.product]
  : line.channel === 'shop' ? prices.shop[line.product][line.format] / FORMATS[line.format].kg : KILNWORTH_2030.perKg[line.format]);

// ================================================================ the 2030 budget
const L = (product, format, channel, kg) => ({ product, format, channel, kg });
/** Budget volumes 2030, roasted kg by product, format and channel. Shop and events: internal (Lantern's own channels);
 *  cafés: internal; wholesale: external. Phased 22/24/24/30% by quarter (Q4 gift sales). Finished coffee: two weeks
 *  of the next quarter's sales at each quarter end (Kwame's commissioning roasts in December 2029 provide the first
 *  two weeks); green coffee: six weeks of the next quarter's needs. */
export const BUDGET_2030 = {
  lines: [
    L('HB', '250g', 'shop', 500), L('HB', '1kg', 'shop', 150), L('HB', '1kg', 'events', 150), L('HB', '5kg', 'cafes', 100), L('HB', '1kg', 'wholesale', 1_300),
    L('ER', '250g', 'shop', 200), L('ER', '1kg', 'shop', 100), L('ER', '5kg', 'cafes', 1_000), L('ER', '5kg', 'wholesale', 400),
    L('CO', '250g', 'shop', 200), L('CO', '1kg', 'wholesale', 250),
    L('ET', '250g', 'shop', 200), L('ET', '1kg', 'wholesale', 200),
    L('SU', '250g', 'shop', 150), L('SU', '1kg', 'wholesale', 100),
  ],
  phasing: [0.22, 0.24, 0.24, 0.30],
  finishedWeeks: 2, greenWeeks: 6,
};
/** 2030 actual (the January 2031 review). Output = sales = 5,300 kg (closing finished stock equals opening). */
export const ACTUAL_2030 = {
  lines: [
    L('HB', '250g', 'shop', 490), L('HB', '1kg', 'shop', 150), L('HB', '1kg', 'events', 150), L('HB', '5kg', 'cafes', 95), L('HB', '1kg', 'wholesale', 1_500),
    L('ER', '250g', 'shop', 200), L('ER', '1kg', 'shop', 100), L('ER', '5kg', 'cafes', 965), L('ER', '5kg', 'wholesale', 500),
    L('CO', '250g', 'shop', 200), L('CO', '1kg', 'wholesale', 300),
    L('ET', '250g', 'shop', 200), L('ET', '1kg', 'wholesale', 200),
    L('SU', '250g', 'shop', 150), L('SU', '1kg', 'wholesale', 100),
  ],
  quarters: [1_150, 1_280, 1_300, 1_570],
  greenPrices: { Brazil: 8.70, Colombia: 10.60, Ethiopia: 12.40, Sumatra: 12.10 },   // the futures rise of early 2030
  yield: 1.205,                                          // green kg per roasted kg, all output, the scorched lot included
  scorched: { month: '2030-03', product: 'HB', batches: 4, greenKg: 60, cause: 'a burner fault (repaired: maintenance)' },
  hbMix: { quarter: 'Q2', roastedKg: 300, recipe: { Brazil: 0.50, Colombia: 0.35, Ethiopia: 0.15 }, cause: 'a late Brazil shipment' },
  greenClosing: { Brazil: 330, Colombia: 110, Ethiopia: 80, Sumatra: 90 },             // green kg in stock at 31 December 2030
  labour: { hours: 590, rate: 25.60 },
  voh: 3_700,
  foh: { headRoaster: 45_000, depreciation: ROASTERY.depreciation, maintenance: 4_100, occupancy: ROASTERY.occupancy.annual, utilities: 1_800, insurance: 1_500, quality: 2_400 },
  cove: { product: 'HB', kg: 600, price: 28.50 },       // Cove Hotels' negotiated House Blend price; everyone else paid list
};
const lineKey = (l) => `${l.product}-${l.format}-${l.channel}`;
const kgOf = (lines, f = () => true) => sum(lines.filter(f).map((l) => l.kg));
const internal = (l) => l.channel !== 'wholesale';
const varCost = (l) => costCard(l.product, l.format).variable;

// ---- the wholesale accounts (2030 actual): kg by product, orders, deliveries and sales visits
export const WHOLESALE_ACCOUNTS = [
  { name: 'Cove Hotels', kg: { HB: 600, ER: 200 }, orders: 26, deliveries: 52, visits: 8 },
  { name: 'Brinewood Bistro', kg: { HB: 160, ER: 80, CO: 40 }, orders: 24, deliveries: 48, visits: 6 },
  { name: 'The Anchor Room', kg: { HB: 140, ER: 70, ET: 20 }, orders: 24, deliveries: 48, visits: 6 },
  { name: 'Pier Twelve Deli', kg: { HB: 120, CO: 60, ET: 50, SU: 30 }, orders: 26, deliveries: 52, visits: 6 },
  { name: 'Linden Row Offices', kg: { HB: 220 }, orders: 12, deliveries: 24, visits: 3 },
  { name: 'Hollow Oak Café', kg: { HB: 90, ER: 120 }, orders: 24, deliveries: 48, visits: 6 },
  { name: 'Thistle & Rye', kg: { HB: 80, ER: 30, CO: 40, ET: 30 }, orders: 24, deliveries: 48, visits: 6 },
  { name: 'Millbrook Grocer', kg: { HB: 50, CO: 110, ET: 90, SU: 50 }, orders: 26, deliveries: 52, visits: 8 },
  { name: 'Wharf Street Gym', kg: { HB: 30, CO: 20, SU: 20 }, orders: 36, deliveries: 52, visits: 12 },
  { name: 'Fernleaf Bakery', kg: { HB: 10, CO: 30, ET: 10 }, orders: 30, deliveries: 50, visits: 10 },
];
/** Cost to serve a wholesale account beyond the per-kg delivery cost: order processing, delivery drops (driver time)
 *  and the rep's sales visits. */
export const COST_TO_SERVE = { perOrder: 6, perDelivery: 8, perVisit: 40 };

// ================================================================ the cafés (Farah Delgado's budget)
const cafeRows = CAFE_ROWS.map((r) => Object.fromEntries(CAFE_MONTH_COLUMNS.map((c, i) => [c, r[i]])));
/** CAFE_MONTHS (SIMULATED, data.js): January 2028 – December 2029, each café: transactions, barista hours, utilities and
 *  operating cost excluding rent. Planted: Millbrook, December 2029, a burst pipe (+$1,500) in its busiest month. */
export const CAFE_MONTHS = { columns: CAFE_MONTH_COLUMNS, rows: cafeRows, outlier: { cafe: 'Millbrook', month: '2029-12', extra: 1_500, cause: 'a frozen pipe burst behind the counter' } };
const cafeCoffeeBudget = { Harbourside: { HB: 100, ER: 320 }, Millbrook: { ER: 680 } };     // the 1,100 kg of 5 kg bags
/** The 2030 café budget and actuals. Tickets: B05's 2027 daily log showed Harbourside about $5.47 and Millbrook about
 *  $3.32 a transaction (cited, not imported); 2030 budget tickets $5.60 and $3.50. Coffee is transferred at Kilnworth's
 *  5 kg price; pastries come from the second kitchen at its variable cost ($0.62). Barista labour is a step cost: 1,008
 *  hours a year open and close each café, plus a 504-hour block (a 10-hour-a-week shift) for every 7,200 transactions
 *  at Harbourside or 10,000 at Millbrook, or part (Farah's 2030 roster rule). Rent: F03's leases, $2,000 a month each. */
export const CAFES = {
  names: F03F.cafes.names,
  rentMonthly: F03F.cafes.lease.monthlyEach,
  baristaWage: 20.20,
  baristaBaseHours: 1_008, baristaBlockHours: 504, baristaBand: { Harbourside: 7_200, Millbrook: 10_000 },
  budget: {
    Harbourside: { transactions: 26_000, ticket: 5.60, coffeeKg: sum(Object.values(cafeCoffeeBudget.Harbourside)), pastries: 29_950,
      perTransaction: { milk: 0.30, cupsAndLids: 0.15, cardFees: 0.08 }, utilities: { fixed: 2_900, perTransaction: 0.04 }, otherFixed: 5_000 },
    Millbrook: { transactions: 49_000, ticket: 3.50, coffeeKg: sum(Object.values(cafeCoffeeBudget.Millbrook)), pastries: 22_050,
      perTransaction: { milk: 0.26, cupsAndLids: 0.17, cardFees: 0.05 }, utilities: { fixed: 3_600, perTransaction: 0.025 }, otherFixed: 5_800 },
  },
  actual: {
    Harbourside: { transactions: 27_800, revenue: 153_456, variable: 51_380, baristaHours: 3_060, baristaWage: 20.45, utilities: 4_050, otherFixed: 5_300 },
    Millbrook: { transactions: 45_600, revenue: 162_336, variable: 57_420, baristaHours: 3_540, baristaWage: 20.45, utilities: 4_800, otherFixed: 5_650 },
  },
  roadClosure: 'Millbrook Road was closed for resurfacing from July to September 2030 (fictional)',
};
const cafeVariablePerTx = (c) => {
  const b = CAFES.budget[c];
  return KILNWORTH_2030.perKg['5kg'] * b.coffeeKg / b.transactions + KITCHEN_VARIABLE * b.pastries / b.transactions + sum(Object.values(b.perTransaction));
};

// ================================================================ the second kitchen (pastries and catering jobs)
const KITCHEN_VARIABLE = 0.62;
/** Pastries for the cafés: make in the second kitchen or buy from Larder Lane Bakery. The kitchen's spare oven hours
 *  have no other use until Q4, when the wholesale bakery business (F05's second kitchen) has a holiday order that needs
 *  them: the contribution it would give up is the opportunity cost of baking pastries in Q4. Catering events are jobs:
 *  overhead applied at a predetermined rate per kitchen labour hour; the year-end balance closes to Cost of Services. */
export const KITCHEN_2030 = {
  pastries: { perYear: CAFES.budget.Harbourside.pastries + CAFES.budget.Millbrook.pastries, quarters: 4, variable: KITCHEN_VARIABLE, allocatedFixed: 0.55, larderLane: 1.05,
    q4HolidayOrder: { revenue: 11_000, variableShare: F05_KITCHEN.variableShare } },
  catering: {
    overheadBudget: 36_000, labourHoursBudget: 2_400, labourRate: 24.00,
    events: [
      { id: 'J-301', name: 'Millbrook Arts Society gala', date: '2030-05-17', guests: 120, materials: 1_480, labourHours: 34, price: 3_950 },
      { id: 'J-302', name: 'Harrowgate Rowing Club dinner', date: '2030-09-06', guests: 80, materials: 960, labourHours: 22, price: 2_580 },
      { id: 'J-303', name: 'Pell & Fairley staff breakfast', date: '2030-11-14', guests: 60, materials: 410, labourHours: 9, price: 1_150 },
    ],
    actual: { labourHours: 2_520, overhead: 36_900 },
  },
};

// ================================================================ online shop: activity-based costing
/** The online shop's coffee SKUs and Lantern's other shop products (decaf, gift boxes, Cold Brew packs, equipment), with
 *  the activity drivers for 2030's budget. Orders: about 9,000 a year, 1.6 lines an order (14,400 lines), subscription
 *  shipments included. Subscriptions:
 *  each subscriber gets one bag a month, shipped free. Free shipping on orders over $35 (B01), otherwise $4.95; the
 *  courier charges $5.20 a parcel (B03). Pools: the roastery's $63,000 of fixed overhead split into unit-, batch- and
 *  product-level activities (Kwame spends about 80% of the year on batches and 20% on sourcing and recipes), and the
 *  shop's fulfilment costs. */
export const SHOP_ABC = {
  orders: 9_000, linesPerOrder: 1.6, freeOver: B01_DELIVERY.freeOver, charge: B01_DELIVERY.charge, courier: B03_SHOP.courier,
  subscription: { adminPerMonth: 0.60, pickPack: 2.80 },
  regularLineCost: 28_000,                                  // picking, packing and dispatch of non-subscription lines
  freeOrders: 3_500, freeLines: 8_400,                     // regular orders over $35 and their lines
  skus: {
    'HB-250g': { kg: 500, subscriptionShipments: 1_080, lines: 920, freeLines: 360 },
    'HB-1kg': { kg: 150, subscriptionShipments: 0, lines: 140, freeLines: 140 },
    'ER-250g': { kg: 200, subscriptionShipments: 240, lines: 560, freeLines: 260 },
    'ER-1kg': { kg: 100, subscriptionShipments: 0, lines: 95, freeLines: 95 },
    'CO-250g': { kg: 200, subscriptionShipments: 0, lines: 640, freeLines: 460 },
    'ET-250g': { kg: 200, subscriptionShipments: 0, lines: 600, freeLines: 450 },
    'SU-250g': { kg: 150, subscriptionShipments: 0, lines: 450, freeLines: 320 },
  },
  otherProducts: { revenue: F07_FORECAST.online[2] - 0, lines: 0, freeLines: 0 },   // filled below
  fohSplit: { batchShareOfHeadRoaster: 0.80, sourcingShareOfHeadRoaster: 0.20 },
  tdabc: {
    capacityCost: 24_000, practicalMinutes: 62_400,          // a part-time packer's bench: 1,300 hours a year at 80% practical
    activities: [{ name: 'Pick and pack an order', minutesPerEvent: 3 }, { name: 'Add a line', minutesPerEvent: 1 }, { name: 'Subscription shipment', minutesPerEvent: 2.5 }, { name: 'Gift wrap', minutesPerEvent: 4 }],
    // the 9,000 orders and 14,400 lines include 1,320 one-bag subscription shipments, timed on their own: 7,680 regular
    // orders with 13,080 lines, so 5,400 lines beyond each order's first
    events: { 'Pick and pack an order': 7_680, 'Add a line': 5_400, 'Subscription shipment': 1_320, 'Gift wrap': 600 },
  },
};
{
  const coffeeLines = sum(Object.values(SHOP_ABC.skus).map((s) => s.lines)), coffeeFree = sum(Object.values(SHOP_ABC.skus).map((s) => s.freeLines));
  const subs = sum(Object.values(SHOP_ABC.skus).map((s) => s.subscriptionShipments));
  const coffeeRevenue = sum(Object.entries(SHOP_ABC.skus).map(([k, s]) => { const [p, f] = k.split('-'); return s.kg * PRICES_2030.shop[p][f] / FORMATS[f].kg; }));
  SHOP_ABC.otherProducts = { revenue: F07_FORECAST.online[2] - coffeeRevenue, lines: SHOP_ABC.orders * SHOP_ABC.linesPerOrder - subs - coffeeLines, freeLines: SHOP_ABC.freeLines - coffeeFree };
}

// ================================================================ relevant-cost settings (2030)
/** Cove Hotels' private-label request (June 2030): 600 kg of House Blend in 1 kg bags with its own label, at $26 a kg;
 *  the bags cost $0.30 more a kg, the artwork and plates $600 once; delivery as usual. Spare capacity: the 2030 plan
 *  uses 5,000 of the roaster's 7,200 practical kg. */
export const SPECIAL_ORDER = { customer: ORGS.cove, product: 'HB', format: '1kg', kg: 600, price: 26.00, extraBagPerKg: 0.30, artwork: 600 };
/** Decaf: keep buying Kilnworth's or roast it (Swiss-water green at $13.20 a green kg; a separate cleaning and
 *  certification routine, $1,200 a year, avoidable). About 180 kg a year in 250 g bags. */
export const DECAF = { kg: 180, kilnworthPerKg: KILNWORTH_2030.decafPerKg, greenPerKg: 13.20, format: '250g', certification: 1_200 };
/** Keep or drop Sumatra: its product-line statement after Lantern's allocations. Avoidable if dropped: Sumatra's sourcing,
 *  label and listing costs ($1,100 a year); shop and office costs are allocated at 48% of product revenue (Lantern's
 *  budget convention) and would not fall. Sumatra green stays in Espresso Roast either way. */
export const DROP_LINE = { product: 'SU', avoidableFixed: 1_100, commonRate: 0.48, shopTrafficLoss: 0.10 };
/** Q4 2030 packing hours (the binding constraint in the gift season after wholesale commitments): demand and
 *  packing hours per unit. A gift box is three 250 g single-origin bags (CO, ET, SU) in a $4.50 box, 0.30 hours to
 *  assemble and pack. */
export const Q4_PACKING = {
  hours: 150,
  items: [
    { name: 'House Blend 250 g', product: 'HB', format: '250g', unit: 'bag', demand: 900 },
    { name: 'House Blend 1 kg', product: 'HB', format: '1kg', unit: 'bag', demand: 70 },
    { name: 'Espresso Roast 250 g', product: 'ER', format: '250g', unit: 'bag', demand: 360 },
    { name: 'Colombia 250 g', product: 'CO', format: '250g', unit: 'bag', demand: 300 },
    { name: 'Gift box', gift: true, box: 4.50, hours: 0.30, unit: 'box', demand: 500 },
  ],
};
/** A packing-bench upgrade considered in January 2031 (rt): $20,000, earning $3,600 a year before tax. */
export const PACKING_UPGRADE = { investment: 20_000, income: 3_600 };
/** Hollis's proposal (rt): judge the roastery as an investment centre, with internal transfers at Kilnworth's prices;
 *  the board's hurdle rate (12%) is the residual-income charge (F05's WACC was 11.2%). */
export const PERFORMANCE = { hurdle: 0.12, assetsNote: 'average 2030: roaster net book value, green and finished coffee, wholesale receivables',
  assets: { roaster: (ROASTERY.cost + (ROASTERY.cost - ROASTERY.depreciation)) / 2, green: 14_000, finished: 7_500, receivables: 4_000 } };

// ================================================================ the balanced scorecard (February 2031)
/** 2030 targets and actuals, and 2031 targets. lower: lower is better. Computed actuals are filled in below. */
export const SCORECARD_2031 = {
  measures: [
    { perspective: 'Financial', name: 'Roastery cost per kg (actual full cost)', target: 29.00, lower: true, weight: 2, target2031: 28.00 },
    { perspective: 'Financial', name: 'Roastery ROI (Kilnworth transfer prices)', target: 0.20, weight: 2, target2031: 0.22 },
    { perspective: 'Financial', name: 'Lantern EBITDA margin', target: 0.135, actual: 0.126, weight: 1, target2031: 0.14 },   // F07's 2030 forecast plus the roastery: see DERIVED.lanternEbitda
    { perspective: 'Customer', name: 'Loyalty members', target: 4_000, actual: 4_350, weight: 1, target2031: 4_600 },
    { perspective: 'Customer', name: 'Wholesale accounts retained', target: 9, actual: WHOLESALE_ACCOUNTS.length, weight: 1, target2031: 12 },
    { perspective: 'Customer', name: 'Repeat online orders (share)', target: 0.45, actual: 0.43, weight: 1, target2031: 0.47 },
    { perspective: 'Internal process', name: 'Yield (green kg per roasted kg)', target: GREEN.standardYield, actual: ACTUAL_2030.yield, lower: true, weight: 2, target2031: 1.195 },
    { perspective: 'Internal process', name: 'Average cupping score', target: 84, actual: 85.1, weight: 1, target2031: 85 },
    { perspective: 'Internal process', name: 'On-time wholesale deliveries', target: 0.95, actual: 0.92, weight: 1, target2031: 0.96 },
    { perspective: 'Learning and growth', name: 'Barista training hours', target: 400, actual: 452, weight: 1, target2031: 450 },
    { perspective: 'Learning and growth', name: 'Staff turnover', target: 0.25, actual: 0.31, lower: true, weight: 1, target2031: 0.25 },
    { perspective: 'Learning and growth', name: 'Roaster certifications held', target: 1, actual: 1, weight: 1, target2031: 2 },
  ],
};

// ================================================================ the opening balance sheet and the 2030 cash budget
const F07_80 = f07Scenario({ termAmount: F08_FINANCING.termLoan }).model;
const F07_2029 = F07_80.rows.find((r) => r.year === 2029), F07_2030 = F07_80.rows.find((r) => r.year === 2030);
function amortise(P, rMonth, n) { const pay = P * rMonth / (1 - (1 + rMonth) ** -n); const rows = []; let b = P; for (let k = 1; k <= n; k++) { const i = b * rMonth; b = b + i - pay; rows.push({ k, interest: i, principal: pay - i, end: Math.max(0, b) }); } return { pay, rows }; }
const EQUIP = amortise(ROASTERY.loan.amount, ROASTERY.loan.rate / 12, ROASTERY.loan.years * 12);
const quarterSum = (rows, key, q) => sum(rows.slice(3 * q, 3 * q + 3).map((r) => r[key]));
/** The equipment loan: monthly payment and the 2030 schedule by quarter. */
export const EQUIPMENT_LOAN = {
  ...ROASTERY.loan, payment: EQUIP.pay,
  quarters: [0, 1, 2, 3].map((q) => ({ interest: quarterSum(EQUIP.rows, 'interest', q), principal: quarterSum(EQUIP.rows, 'principal', q) })),
  end2030: EQUIP.rows[11].end, principal2031: sum(EQUIP.rows.slice(12, 24).map((r) => r.principal)), principal2030: sum(EQUIP.rows.slice(0, 12).map((r) => r.principal)),
};

/** Wholesale in one place: list prices per kg, terms (delivery, commission, trade marketing), the accounts and the
 *  cost-to-serve rates. */
export const WHOLESALE = { prices: PRICES_2030.wholesale, terms: WHOLESALE_TERMS, accounts: WHOLESALE_ACCOUNTS, costToServe: COST_TO_SERVE };
/** The 2030 cash budget's inputs. Opening position at 31 December 2029: F07's 2029 year-end forecast run on F08's
 *  $80,000 term loan (the financing Lantern took), less the $17,000 of cash Lantern put into the roaster, and less the
 *  opening roastery stocks it paid for in December 2029 (Kwame's commissioning roasts: two weeks of Q1 finished coffee at
 *  standard full cost; six weeks of Q1 green coffee). Lantern's other cash flows follow F07's 2030 forecast (operating
 *  cash flow phased like roastery sales, capex evenly, the rest of F07's 2030 debt principal evenly, the van note's last $5,000 and
 *  the dividend in Q2); the roastery's flows are added: internal coffee no longer bought from Kilnworth (a saving
 *  received as cash), wholesale collections (two-thirds in the quarter, one-third the next: 30-day terms), green,
 *  packaging, labour, overhead paid in cash, delivery, commission, trade marketing (Q2), the equipment loan and the tax on
 *  the roastery's extra profit. Line of credit as F07: $30,000 at 9%, minimum cash $15,000. */
export const CASH_2030 = {
  opening: { f07Scenario: { termAmount: F08_FINANCING.termLoan }, f07Cash2029: F07_2029.cash, f07CurrentAssets2029: F07_2029.currentAssets, f07CurrentLiabilities2029: F07_2029.currentLiabsCovenant },
  f07_2030: { cfo: F07_2030.cfo, capex: F07_2030.capex, debtPrincipal: F07_2030.debtPrincipal, vanNote: 5_000, dividends: F07_2030.dividends },
  wholesaleCollections: [2 / 3, 1 / 3], minimum: F07_FINANCE.minCash, locRate: F07_FINANCE.locRate, locLimit: F07_FINANCE.locLimit,
  covenant: { end2029: F08_FINANCING.covenant[1], end2030: F08_FINANCING.covenant[2], note: 'current ratio; operating lease liabilities excluded (F05/F08)' },
  equipmentLoan: EQUIPMENT_LOAN,
};

// ================================================================ DERIVED: every figure the lessons quote
const B = BUDGET_2030, AC = ACTUAL_2030;
const bInternal = kgOf(B.lines, internal), bWholesale = kgOf(B.lines, (l) => !internal(l)), bKg = kgOf(B.lines);
const bVar = sum(B.lines.map((l) => l.kg * varCost(l)));
const bHours = sum(B.lines.map((l) => l.kg * hoursPerKg(l.format)));
const wsLines = B.lines.filter((l) => !internal(l));
const bWsRevenue = sum(wsLines.map((l) => l.kg * priceFor(l)));
const bWsVar = sum(wsLines.map((l) => l.kg * varCost(l)));
const bDelivery = bWholesale * WHOLESALE_TERMS.deliveryPerKg;
const bCommission = WHOLESALE_TERMS.commission * bWsRevenue;
const bSelling = bCommission + WHOLESALE_TERMS.tradeMarketing;
const bInternalKilnworth = sum(B.lines.filter(internal).map((l) => l.kg * KILNWORTH_2030.perKg[l.format]));
const bInternalFull = sum(B.lines.filter(internal).map((l) => l.kg * costCard(l.product, l.format).total));
const bIncome = bInternalKilnworth + bWsRevenue - bVar - bDelivery - FOH - bSelling;
const bIncomeFull = bInternalFull + bWsRevenue - bVar - bDelivery - FOH - bSelling;
const avgVar = bVar / bKg;
const indiff = M.indifferencePoint({ a: { fixed: FOH, variable: avgVar }, b: { fixed: 0, variable: KILNWORTH_2030.perKg['250g'] } });

// ---- CVP for the roastery as a whole (internal transfers at Kilnworth's prices), 2030 budget mix
const cvpPrice = (bInternalKilnworth + bWsRevenue) / bKg;
const cvpVar = (bVar + bDelivery + bCommission) / bKg;
const cvpFixed = FOH + WHOLESALE_TERMS.tradeMarketing;
const cvp = { price: cvpPrice, variable: cvpVar, fixed: cvpFixed };
const cvpBe = M.breakEvenUnits(cvp);
const cvpTarget = M.targetVolume({ ...cvp, targetProfit: 30_000, taxRate: TAX_RATE });
const cvpMos = M.marginOfSafety({ sales: bKg, breakEven: cvpBe, price: cvpPrice });
const cvpDol = M.operatingLeverage({ contribution: bKg * (cvpPrice - cvpVar), operatingIncome: M.profitAt(bKg, cvp) });
// wholesale on its own: multi-product break-even against its own traceable fixed costs (trade marketing) and the share
// of fixed overhead it must cover once internal volume (2,750 kg) leaves the roastery short of indifference
const wsMix = PRODUCT_KEYS.map((p) => { const ls = wsLines.filter((l) => l.product === p); const kg = kgOf(ls); return { name: p, mix: kg, price: sum(ls.map((l) => l.kg * priceFor(l))) / kg, variable: sum(ls.map((l) => l.kg * (varCost(l) + WHOLESALE_TERMS.deliveryPerKg + WHOLESALE_TERMS.commission * priceFor(l)))) / kg }; });
const internalShortfall = FOH - (bInternalKilnworth - (bVar - bWsVar));   // fixed overhead internal savings leave uncovered
const wsBe = M.multiProductBreakEven({ products: wsMix, fixed: Math.max(0, internalShortfall) + WHOLESALE_TERMS.tradeMarketing });

// ---- standard cost cards for every product and format used
const cardKeys = [...new Set([...B.lines, ...AC.lines].map((l) => `${l.product}-${l.format}`))];
const CARDS = Object.fromEntries(cardKeys.map((k) => { const [p, f] = k.split('-'); const c = costCard(p, f); return [k, { variable: c.variable, fixed: c.fixed, full: c.total, card: c }]; }));

// ---- the 2030 budget by quarter: sales, production, green purchases, labour, overhead
const quarterly = (kg) => B.phasing.map((s) => kg * s);
const prodBudget = Object.fromEntries(B.lines.map((l) => {
  const sales = quarterly(l.kg);
  const ratio = B.finishedWeeks / 13;
  return [lineKey(l), M.productionBudget({ sales, closingFinished: { ratio, next: sales[0] }, openingFinished: ratio * sales[0] })];
}));
const prodQ = [0, 1, 2, 3].map((q) => sum(Object.values(prodBudget).map((p) => p.production[q])));
const greenNeedQ = Object.fromEntries(ORIGINS.map((o) => [o, [0, 1, 2, 3].map((q) => sum(B.lines.map((l) => (PRODUCTS[l.product].recipe[o] ?? 0) * prodBudget[lineKey(l)].production[q])))]));
const purchases = Object.fromEntries(ORIGINS.map((o) => {
  const ratio = B.greenWeeks / 13, prod = greenNeedQ[o];   // production in roasted-kg terms of this origin's share
  return [o, M.materialsPurchases({ production: prod, usagePerUnit: GREEN.standardYield, closingRaw: { ratio, next: prod[0] * GREEN.standardYield }, openingRaw: ratio * prod[0] * GREEN.standardYield, price: GREEN.prices[o] })];
}));
const purchasesCostQ = [0, 1, 2, 3].map((q) => sum(ORIGINS.map((o) => purchases[o].cost[q])));
const hoursQ = [0, 1, 2, 3].map((q) => sum(B.lines.map((l) => prodBudget[lineKey(l)].production[q] * hoursPerKg(l.format))));
const labourQ = M.labourBudget({ production: hoursQ, hoursPerUnit: 1, rate: STANDARDS.labourRate });
const fohCash = FOH - STANDARDS.foh.depreciation - STANDARDS.foh.occupancy;    // occupancy is an internal charge (the corner's opportunity cost), not a payment
const ohQ = M.overheadBudget({ base: hoursQ, variableRate: STANDARDS.vohRate, fixed: FOH / 4, nonCash: (STANDARDS.foh.depreciation + STANDARDS.foh.occupancy) / 4 });
const packagingQ = [0, 1, 2, 3].map((q) => sum(B.lines.map((l) => prodBudget[lineKey(l)].production[q] * FORMATS[l.format].packagingPerKg)));
const wsRevQ = quarterly(bWsRevenue), wsKgQ = quarterly(bWholesale), internalKilnQ = quarterly(bInternalKilnworth);
const salesB = M.salesBudget({ products: B.lines.map((l) => ({ name: lineKey(l), units: quarterly(l.kg), price: priceFor(l) })) });
// opening roastery stocks (paid for in December 2029): two weeks of finished coffee at standard full cost, six weeks of green
const openingFinished = sum(B.lines.map((l) => prodBudget[lineKey(l)].opening[0] * CARDS[`${l.product}-${l.format}`].full));
const openingGreen = sum(ORIGINS.map((o) => purchases[o].opening[0] * GREEN.prices[o]));
const closingFinished = sum(B.lines.map((l) => prodBudget[lineKey(l)].closing[3] * CARDS[`${l.product}-${l.format}`].full));
const closingGreen = sum(ORIGINS.map((o) => purchases[o].closing[3] * GREEN.prices[o]));
// incremental profit against F07's plan (which bought all coffee from Kilnworth: taken as the 2,750 kg at Kilnworth's 2030 prices)
const incEbit = bInternalKilnworth + bWsRevenue - bVar - bDelivery - bSelling - (FOH - STANDARDS.foh.occupancy);
const incInterest = EQUIPMENT_LOAN.quarters.reduce((s, q) => s + q.interest, 0);
const incTax = TAX_RATE * (incEbit - incInterest);
const wsCollect = M.collections({ sales: wsRevQ, pattern: CASH_2030.wholesaleCollections });
const roasteryPayQ = [0, 1, 2, 3].map((q) => purchasesCostQ[q] + packagingQ[q] + labourQ.cost[q] + ohQ.cash[q] - 0 + wsKgQ[q] * WHOLESALE_TERMS.deliveryPerKg + WHOLESALE_TERMS.commission * wsRevQ[q] + (q === 1 ? WHOLESALE_TERMS.tradeMarketing : 0));
const f07OpQ = B.phasing.map((s) => F07_2030.cfo * s);
const otherPrincipal2030 = F07_2030.debtPrincipal - CASH_2030.f07_2030.vanNote;   // F07: the van note's last $5,000 is paid on 1 June 2030 (Q2); the rest evenly
const cashReceiptsQ = [0, 1, 2, 3].map((q) => f07OpQ[q] + internalKilnQ[q] + wsCollect.receipts[q]);
const cashPaymentsQ = [0, 1, 2, 3].map((q) => roasteryPayQ[q] + F07_2030.capex / 4 + otherPrincipal2030 / 4 + (q === 1 ? 5_000 + F07_2030.dividends : 0)
  + EQUIPMENT_LOAN.quarters[q].interest + EQUIPMENT_LOAN.quarters[q].principal + incTax / 4);
const openingCash = F07_2029.cash - ROASTERY.cashPaid - openingFinished - openingGreen;
const cashB = M.cashBudget({ opening: openingCash, receipts: cashReceiptsQ, payments: cashPaymentsQ, minimum: F07_FINANCE.minCash, rate: F07_FINANCE.locRate / 4, limit: F07_FINANCE.locLimit });
const ca2030 = F07_2030.currentAssets - F07_2030.cash + cashB.endCash + closingFinished + closingGreen + wsCollect.closingReceivables;
const cl2030 = F07_2030.currentLiabsCovenant + EQUIPMENT_LOAN.principal2031 + cashB.endDebt;
const ca2029 = F07_2029.currentAssets - ROASTERY.cashPaid;                 // the stocks were bought with cash: current assets unchanged by them
const cl2029 = F07_2029.currentLiabsCovenant + EQUIPMENT_LOAN.principal2030;

// ---- 2030 actual: roastery results and variances
const aKg = kgOf(AC.lines);
const aHB = kgOf(AC.lines, (l) => l.product === 'HB');
const actualRecipe = (p) => PRODUCTS[p].recipe;
const aqByOrigin = Object.fromEntries(ORIGINS.map((o) => [o, AC.yield * sum(AC.lines.map((l) => l.kg * (actualRecipe(l.product)[o] ?? 0)))
  + AC.yield * AC.hbMix.roastedKg * ((AC.hbMix.recipe[o] ?? 0) - (PRODUCTS.HB.recipe[o] ?? 0))]));
const sqByOrigin = Object.fromEntries(ORIGINS.map((o) => [o, GREEN.standardYield * sum(AC.lines.map((l) => l.kg * (PRODUCTS[l.product].recipe[o] ?? 0)))]));
const purchasedByOrigin = Object.fromEntries(ORIGINS.map((o) => [o, aqByOrigin[o] + AC.greenClosing[o] - purchases[o].opening[0]]));
const matV = Object.fromEntries(ORIGINS.map((o) => [o, M.materialVariances({ sq: sqByOrigin[o], sp: GREEN.prices[o], aq: aqByOrigin[o], ap: AC.greenPrices[o] })]));
const matVp = Object.fromEntries(ORIGINS.map((o) => [o, M.materialVariances({ sq: sqByOrigin[o], sp: GREEN.prices[o], aq: aqByOrigin[o], ap: AC.greenPrices[o], purchased: purchasedByOrigin[o] })]));
const tot = (o, k) => sum(Object.values(o).map((v) => v[k]));
const hbInputs = Object.entries(PRODUCTS.HB.recipe).map(([o, s]) => ({ name: o, sp: GREEN.prices[o], stdShare: s,
  actualQty: AC.yield * ((aHB - AC.hbMix.roastedKg) * s + AC.hbMix.roastedKg * AC.hbMix.recipe[o]) }));
const hbMixYield = M.mixYieldVariances({ inputs: hbInputs, standardYield: 1 / GREEN.standardYield, actualOutput: aHB });
const aSh = sum(AC.lines.map((l) => l.kg * hoursPerKg(l.format)));
const labV = M.labourVariances({ sh: aSh, sr: STANDARDS.labourRate, ah: AC.labour.hours, ar: AC.labour.rate });
const vohV = M.variableOverheadVariances({ sh: aSh, ah: AC.labour.hours, rate: STANDARDS.vohRate, actual: AC.voh });
const fohActual = sum(Object.values(AC.foh));
const fohV = M.fixedOverheadVariances({ budget: FOH, actual: fohActual, rate: FOH_RATE, standardBaseForActualOutput: aKg });
const aPackaging = sum(AC.lines.map((l) => l.kg * FORMATS[l.format].packagingPerKg));
const aGreenCost = sum(ORIGINS.map((o) => aqByOrigin[o] * AC.greenPrices[o]));
const aVar = aGreenCost + aPackaging + AC.labour.hours * AC.labour.rate + AC.voh;
const flexVar = sum(AC.lines.map((l) => l.kg * varCost(l)));
const aWsLines = AC.lines.filter((l) => !internal(l));
const aWsKg = kgOf(aWsLines);
const aWsRevenue = sum(aWsLines.map((l) => l.kg * priceFor(l))) - AC.cove.kg * (PRICES_2030.wholesale.HB - AC.cove.price);
const aInternalKilnworth = sum(AC.lines.filter(internal).map((l) => l.kg * KILNWORTH_2030.perKg[l.format]));
const aDelivery = aWsKg * WHOLESALE_TERMS.deliveryPerKg;
const aSelling = WHOLESALE_TERMS.commission * aWsRevenue + WHOLESALE_TERMS.tradeMarketing;
const aIncome = aInternalKilnworth + aWsRevenue - aVar - aDelivery - fohActual - aSelling;
const aFullCostPerKg = (aVar + fohActual) / aKg;
// wholesale sales variances (contribution after delivery, before commission)
const wsBudgetRows = PRODUCT_KEYS.map((p) => { const ls = wsLines.filter((l) => l.product === p); const kg = kgOf(ls); return { name: p, units: kg, price: PRICES_2030.wholesale[p], cm: PRICES_2030.wholesale[p] - sum(ls.map((l) => l.kg * varCost(l))) / kg - WHOLESALE_TERMS.deliveryPerKg }; });
const wsActualRows = PRODUCT_KEYS.map((p) => { const ls = aWsLines.filter((l) => l.product === p); const kg = kgOf(ls); const rev = sum(ls.map((l) => l.kg * priceFor(l))) - (p === AC.cove.product ? AC.cove.kg * (PRICES_2030.wholesale[p] - AC.cove.price) : 0); return { name: p, units: kg, price: rev / kg }; });
const wsSales = M.salesVariances({ budget: wsBudgetRows, actual: wsActualRows });
// the roastery's flexible budget at actual output (5,300 kg, actual mix) against the static budget
const roastStatic = { lines: [
  { name: 'Internal transfers (Kilnworth prices)', kind: 'revenue', amount: bInternalKilnworth }, { name: 'Wholesale revenue', kind: 'revenue', amount: bWsRevenue },
  { name: 'Variable production costs', amount: bVar }, { name: 'Wholesale delivery', amount: bDelivery }, { name: 'Commission and trade marketing', amount: bSelling }, { name: 'Fixed overhead', amount: FOH }] };
const roastFlex = { lines: [
  { name: 'Internal transfers (Kilnworth prices)', kind: 'revenue', amount: aInternalKilnworth }, { name: 'Wholesale revenue', kind: 'revenue', amount: sum(aWsLines.map((l) => l.kg * priceFor(l))) },
  { name: 'Variable production costs', amount: flexVar }, { name: 'Wholesale delivery', amount: aDelivery }, { name: 'Commission and trade marketing', amount: WHOLESALE_TERMS.commission * sum(aWsLines.map((l) => l.kg * priceFor(l))) + WHOLESALE_TERMS.tradeMarketing }, { name: 'Fixed overhead', amount: FOH }] };
const roastActual = { 'Internal transfers (Kilnworth prices)': aInternalKilnworth, 'Wholesale revenue': aWsRevenue, 'Variable production costs': aVar, 'Wholesale delivery': aDelivery, 'Commission and trade marketing': aSelling, 'Fixed overhead': fohActual };
const roastReport = M.budgetVarianceReport({ actual: roastActual, flexible: roastFlex, static: roastStatic });

// ---- the cafés: budget, flexible budgets, variances, cost estimation
const cafeStatic = (c, tx = CAFES.budget[c].transactions) => {
  const b = CAFES.budget[c];
  return M.flexibleBudget({ static: { activity: b.transactions, lines: [
    { name: 'Sales', kind: 'revenue', variable: b.ticket },
    { name: 'Coffee, milk, cups, pastries and card fees', variable: cafeVariablePerTx(c) },
    { name: 'Barista wages', fixed: CAFES.baristaBaseHours * CAFES.baristaWage, step: CAFES.baristaBand[c], costPerStep: CAFES.baristaBlockHours * CAFES.baristaWage },
    { name: 'Utilities', fixed: b.utilities.fixed, variable: b.utilities.perTransaction },
    { name: 'Other fixed costs', fixed: b.otherFixed },
    { name: 'Rent', fixed: 12 * CAFES.rentMonthly },
  ] }, actualActivity: tx });
};
const cafeActualLines = (c) => { const a = CAFES.actual[c]; return { Sales: a.revenue, 'Coffee, milk, cups, pastries and card fees': a.variable, 'Barista wages': a.baristaHours * a.baristaWage, Utilities: a.utilities, 'Other fixed costs': a.otherFixed, Rent: 12 * CAFES.rentMonthly }; };
const cafeReports = Object.fromEntries(CAFES.names.map((c) => { const fb = cafeStatic(c, CAFES.actual[c].transactions); return [c, { static: fb.static, flexible: fb, report: M.budgetVarianceReport({ actual: cafeActualLines(c), flexible: fb, static: fb.static }) }]; }));
const cafeBudgetSales = sum(CAFES.names.map((c) => CAFES.budget[c].transactions * CAFES.budget[c].ticket));
const cafeSales = M.salesVariances({
  budget: CAFES.names.map((c) => ({ name: c, price: CAFES.budget[c].ticket, units: CAFES.budget[c].transactions, cm: CAFES.budget[c].ticket - cafeVariablePerTx(c) - CAFES.budget[c].utilities.perTransaction })),
  actual: CAFES.names.map((c) => ({ name: c, price: CAFES.actual[c].revenue / CAFES.actual[c].transactions, units: CAFES.actual[c].transactions })),
});
const cafeEst = Object.fromEntries(CAFES.names.map((c) => {
  const pts = cafeRows.filter((r) => r.cafe === c).map((r) => ({ x: r.transactions, y: r.operatingCost, month: r.month }));
  const clean = pts.filter((p) => !(c === CAFE_MONTHS.outlier.cafe && p.month === CAFE_MONTHS.outlier.month));
  const reg = M.costRegression(pts), hl = M.highLow(pts), regClean = M.costRegression(clean), hlClean = M.highLow(clean);
  const strip = (r) => ({ variable: r.variable, fixed: r.fixed, r2: r.r2, se: r.se, t: r.t, sigma: r.sigma, n: r.n });
  return [c, { highLow: { variable: hl.variable, fixed: hl.fixed, low: hl.low, high: hl.high }, regression: strip(reg),
    withoutOutlier: { highLow: { variable: hlClean.variable, fixed: hlClean.fixed }, regression: strip(regClean) },
    transactions: { min: Math.min(...pts.map((p) => p.x)), max: Math.max(...pts.map((p) => p.x)) } }];
}));

// ---- the kitchen: pastries make or buy by quarter; catering jobs
const K = KITCHEN_2030, perQ = K.pastries.perYear / K.pastries.quarters;
const q4Opp = K.pastries.q4HolidayOrder.revenue * (1 - K.pastries.q4HolidayOrder.variableShare);
const pastryQ13 = M.makeOrBuy({ make: { variable: K.pastries.variable }, buyPrice: K.pastries.larderLane, units: perQ });
const pastryQ4 = M.makeOrBuy({ make: { variable: K.pastries.variable }, buyPrice: K.pastries.larderLane, units: perQ, opportunityCost: q4Opp });
const kRate = M.predeterminedRate({ budgetOverhead: K.catering.overheadBudget, budgetBase: K.catering.labourHoursBudget });
const jobs = K.catering.events.map((e) => { const j = M.jobCost({ materials: e.materials, labourHours: e.labourHours, labourRate: K.catering.labourRate, rate: kRate }); return { ...e, cost: j, margin: e.price - j.total }; });
const kApplied = kRate * K.catering.actual.labourHours;
const kUnder = M.underOverApplied({ actual: K.catering.actual.overhead, applied: kApplied });

// ---- special order, decaf, drop Sumatra, Q4 packing
const so = M.specialOrder({ units: SPECIAL_ORDER.kg, price: SPECIAL_ORDER.price, variable: CARDS['HB-1kg'].variable + SPECIAL_ORDER.extraBagPerKg + WHOLESALE_TERMS.deliveryPerKg, incrementalFixed: SPECIAL_ORDER.artwork });
const decafVar = M.standardCostCard({ inputs: [
  { name: 'Green decaf', quantity: GREEN.standardYield, price: DECAF.greenPerKg }, { name: 'Packaging (250g)', quantity: 4, price: FORMATS['250g'].packagingPerBag },
  { name: 'Direct labour', quantity: hoursPerKg('250g'), price: STANDARDS.labourRate }, { name: 'Variable overhead', quantity: hoursPerKg('250g'), price: STANDARDS.vohRate }] }).variable;
const decaf = M.makeOrBuy({ make: { variable: decafVar, avoidableFixed: DECAF.certification }, buyPrice: DECAF.kilnworthPerKg, units: DECAF.kg });
const suLines = B.lines.filter((l) => l.product === 'SU');
const suRevenue = sum(suLines.map((l) => l.kg * priceFor(l)));
const suInternalRevenueShop = sum(suLines.filter((l) => l.channel === 'shop').map((l) => l.kg * priceFor(l)));
const suVariable = sum(suLines.map((l) => l.kg * (varCost(l) + (l.channel === 'wholesale' ? WHOLESALE_TERMS.deliveryPerKg + WHOLESALE_TERMS.commission * priceFor(l) : 0))));
const suFoh = kgOf(suLines) * FOH_RATE;
const suCommon = DROP_LINE.commonRate * suRevenue;
const suFull = suRevenue - suVariable - DROP_LINE.avoidableFixed - suFoh - suCommon;
const suTraffic = DROP_LINE.shopTrafficLoss * suInternalRevenueShop;   // shop customers who buy Sumatra with other coffees and would go elsewhere: lost contribution elsewhere, approximated as 10% of Sumatra's shop sales at a 70% margin
const suDrop = M.dropLine({ contribution: suRevenue - suVariable, avoidableFixed: DROP_LINE.avoidableFixed, effectOnOthers: suTraffic * 0.70 });
const q4Items = Q4_PACKING.items.map((it) => {
  if (it.gift) {
    const contents = ['CO', 'ET', 'SU'].map((p) => CARDS[`${p}-250g`].variable * FORMATS['250g'].kg);
    // the bags' cost cards carry their own packing labour; assembling the box takes the rest of its hours
    const assembly = (it.hours - 3 * FORMATS['250g'].packingHours * FORMATS['250g'].kg) * (STANDARDS.labourRate + STANDARDS.vohRate);
    return { name: it.name, assembly, cm: PRICES_2030.giftBox - sum(contents) - it.box - assembly, use: it.hours, maxDemand: it.demand };
  }
  const bagKg = FORMATS[it.format].kg;
  return { name: it.name, cm: PRICES_2030.shop[it.product][it.format] - CARDS[`${it.product}-${it.format}`].variable * bagKg, use: FORMATS[it.format].packingHours * bagKg, maxDemand: it.demand };
});
const q4Mix = M.constrainedMix({ products: q4Items, capacity: Q4_PACKING.hours });

// ---- ABC: the roastery's overhead and the shop's fulfilment, by SKU, against the per-kg rate
const batchesOf = (p) => kgOf(B.lines, (l) => l.product === p) / (PRODUCTS[p].batch === 'full' ? ROASTERY.batch.roasted : ROASTERY.batch.halfRoasted);
const BATCHES = Object.fromEntries(PRODUCT_KEYS.map((p) => [p, batchesOf(p)]));
const usage = {};
for (const l of B.lines) {
  const pkg = kgOf(B.lines, (x) => x.product === l.product);
  const sku = l.channel === 'shop' ? SHOP_ABC.skus[`${l.product}-${l.format}`] : null;
  usage[lineKey(l)] = { kg: l.kg, batches: BATCHES[l.product] * l.kg / pkg, products: l.kg / pkg,
    subscriptionShipments: sku?.subscriptionShipments ?? 0, lines: sku?.lines ?? 0, freeLines: sku?.freeLines ?? 0 };
}
usage['Other shop products'] = { kg: 0, batches: 0, products: 0, subscriptionShipments: 0, lines: SHOP_ABC.otherProducts.lines, freeLines: SHOP_ABC.otherProducts.freeLines };
const subsTotal = sum(Object.values(SHOP_ABC.skus).map((s) => s.subscriptionShipments));
const POOLS = [
  { name: 'Roasting machine time', level: 'unit', driver: 'kg', cost: STANDARDS.foh.depreciation + STANDARDS.foh.maintenance + STANDARDS.foh.occupancy + STANDARDS.foh.utilities + STANDARDS.foh.insurance },
  { name: 'Batch set-up, profiling and cupping', level: 'batch', driver: 'batches', cost: SHOP_ABC.fohSplit.batchShareOfHeadRoaster * STANDARDS.foh.headRoaster + STANDARDS.foh.quality },
  { name: 'Green sourcing and recipes', level: 'product', driver: 'products', cost: SHOP_ABC.fohSplit.sourcingShareOfHeadRoaster * STANDARDS.foh.headRoaster },
  { name: 'Subscription shipments', level: 'customer', driver: 'subscriptionShipments', cost: subsTotal * (SHOP_ABC.subscription.adminPerMonth + SHOP_ABC.subscription.pickPack + SHOP_ABC.courier) },
  { name: 'Order lines picked and packed', level: 'customer', driver: 'lines', cost: SHOP_ABC.regularLineCost },
  { name: 'Free-shipping subsidy', level: 'customer', driver: 'freeLines', cost: SHOP_ABC.freeOrders * SHOP_ABC.courier },
];
const abcRes = M.abc({ pools: POOLS, usage });
const fulfilmentPool = sum(POOLS.slice(3).map((p) => p.cost));
const shopRevenueAll = F07_FORECAST.online[2];
const shopSkus = Object.keys(SHOP_ABC.skus);
const skuView = Object.fromEntries(shopSkus.map((k) => {
  const [p, f] = k.split('-');
  const s = SHOP_ABC.skus[k], key = `${p}-${f}-shop`;
  const revenue = s.kg * PRICES_2030.shop[p][f] / FORMATS[f].kg, cm = revenue - s.kg * CARDS[`${p}-${f}`].variable;
  const traditional = s.kg * FOH_RATE + fulfilmentPool * revenue / shopRevenueAll;
  const activity = abcRes.byProduct[key].total;
  return [k, { kg: s.kg, revenue, contribution: cm, traditional, abc: activity, marginTraditional: cm - traditional, marginAbc: cm - activity,
    ratioTraditional: (cm - traditional) / revenue, ratioAbc: (cm - activity) / revenue, perKgTraditional: (cm - traditional) / s.kg, perKgAbc: (cm - activity) / s.kg }];
}));
const tdabc = M.timeDrivenAbc(SHOP_ABC.tdabc);

// ---- wholesale customer profitability (2030 actual) and the whale curve
const wsPrice = (acct, p) => (acct === ORGS.cove && p === AC.cove.product ? AC.cove.price : PRICES_2030.wholesale[p]);
const wsFormat = (p) => (p === 'ER' ? '5kg' : '1kg');
const accounts = WHOLESALE_ACCOUNTS.map((a) => {
  const revenue = sum(Object.entries(a.kg).map(([p, kg]) => kg * wsPrice(a.name, p)));
  const cm = sum(Object.entries(a.kg).map(([p, kg]) => kg * (wsPrice(a.name, p) - CARDS[`${p}-${wsFormat(p)}`].variable - WHOLESALE_TERMS.deliveryPerKg))) - WHOLESALE_TERMS.commission * revenue;
  const serve = a.orders * COST_TO_SERVE.perOrder + a.deliveries * COST_TO_SERVE.perDelivery + a.visits * COST_TO_SERVE.perVisit;
  return { name: a.name, kg: sum(Object.values(a.kg)), revenue, contribution: cm, costToServe: serve, profit: cm - serve };
});
const whale = M.customerProfitability(accounts);

// ---- performance: segments, ROI, RI, EVA, transfer prices
const assetsAvg = sum(Object.values(PERFORMANCE.assets));
const roasteryRevenue = bInternalKilnworth + bWsRevenue;
const roi = M.roi({ income: bIncome, assets: assetsAvg, revenue: roasteryRevenue });
const ri = M.residualIncome({ income: bIncome, assets: assetsAvg, rate: PERFORMANCE.hurdle });
const aRoi = M.roi({ income: aIncome, assets: assetsAvg, revenue: aInternalKilnworth + aWsRevenue });
const upgrade = M.projectAcceptance({ roiNow: roi.roi, projectRoi: PACKING_UPGRADE.income / PACKING_UPGRADE.investment, rate: PERFORMANCE.hurdle, income: bIncome, assets: assetsAvg, projectIncome: PACKING_UPGRADE.income, projectAssets: PACKING_UPGRADE.investment });
// per kg of the internal mix (2,750 kg), all from the cost cards, so prices, costs and the market limit compare like with like
const internalVarPerKg = bInternalFull / bInternal - FOH_RATE;
const tpPrices = { variable: internalVarPerKg, fullCost: bInternalFull / bInternal, kilnworth: bInternalKilnworth / bInternal };
const tp = Object.fromEntries(Object.entries(tpPrices).map(([k, price]) => [k, M.transferProfits({ units: bInternal, transferPrice: price,
  sellerCosts: bInternalKilnworth - bIncome, buyerRevenue: bInternalKilnworth, buyerOtherCosts: 0 })]));   // seller: the roastery's costs net of wholesale revenue; buyer: the channels' saving against Kilnworth's prices
const tpRangeSpare = M.transferPriceRange({ variable: tpPrices.variable, opportunityCost: 0, market: tpPrices.kilnworth });
const wsCmPerKg = (bWsRevenue - bWsVar - bDelivery - bCommission) / bWholesale;
const tpRangeFull = M.transferPriceRange({ variable: tpPrices.variable, opportunityCost: wsCmPerKg, market: tpPrices.kilnworth });

// ---- scorecard actuals that come from the figures above
const SC = SCORECARD_2031.measures;
SC.find((m) => m.name.startsWith('Roastery cost per kg')).actual = aFullCostPerKg;
SC.find((m) => m.name.startsWith('Roastery ROI')).actual = aRoi.roi;
// Lantern's EBITDA margin with the roastery: F07's 2030 forecast plus the roastery (occupancy is an internal charge, so
// it is added back), and for 2030 as it happened the cafés' shortfall against budget; the rest of Lantern as in F07
const ebitdaAddBack = ROASTERY.occupancy.annual + ROASTERY.depreciation;
const cafeShortfall = sum(CAFES.names.map((c) => cafeReports[c].report.income.total));
const cafeActualSales = sum(CAFES.names.map((c) => CAFES.actual[c].revenue));
const ebitdaView = (ebitda, revenue) => ({ ebitda, revenue, margin: ebitda / revenue });
const lanternEbitda = {
  f07: ebitdaView(F07_FORECAST.ebitda[2], F07_FORECAST.revenue[2]),
  budget: ebitdaView(F07_FORECAST.ebitda[2] + bIncome + ebitdaAddBack, F07_FORECAST.revenue[2] + bWsRevenue),
  actual: ebitdaView(F07_FORECAST.ebitda[2] + aIncome + ebitdaAddBack - cafeShortfall, F07_FORECAST.revenue[2] + aWsRevenue + cafeActualSales - cafeBudgetSales),
};
const scorecard = M.scorecard({ measures: SC.map((m) => ({ ...m, higherIsBetter: !m.lower })) });

export const DERIVED = {
  foh: { total: FOH, rate: FOH_RATE, cash: fohCash },
  cards: CARDS,
  budget: {
    kg: bKg, internal: bInternal, wholesale: bWholesale, labourHours: bHours, variable: bVar, avgVariable: avgVar,
    wholesaleRevenue: bWsRevenue, wholesaleVariable: bWsVar, delivery: bDelivery, wholesaleContribution: bWsRevenue - bWsVar - bDelivery,
    wholesaleContributionPerKg: (bWsRevenue - bWsVar - bDelivery) / bWholesale, commission: bCommission, selling: bSelling,
    internalAtKilnworth: bInternalKilnworth, internalAtFullCost: bInternalFull, roasteryIncome: bIncome, roasteryIncomeAtFullCost: bIncomeFull,
    salesByQuarter: salesB.revenue, production: prodQ, productionTotal: sum(prodQ), labourHoursByQuarter: hoursQ, labourCost: labourQ.cost,
    greenPurchasesKg: Object.fromEntries(ORIGINS.map((o) => [o, purchases[o].purchases])), greenPurchasesCost: purchasesCostQ,
    packaging: packagingQ, overhead: ohQ, openingFinished, openingGreen, closingFinished, closingGreen,
  },
  indifference: { volume: indiff.volume, cost: indiff.cost, kilnworth: KILNWORTH_2030.perKg['250g'], internalShort: indiff.volume - bInternal },
  cvp: { price: cvpPrice, variable: cvpVar, fixed: cvpFixed, cm: cvpPrice - cvpVar, cmRatio: (cvpPrice - cvpVar) / cvpPrice, breakEvenKg: cvpBe, breakEvenRevenue: cvpBe * cvpPrice,
    marginOfSafety: cvpMos, operatingLeverage: cvpDol, targetAfterTax: { profit: 30_000, ...cvpTarget }, wholesaleMix: wsMix, internalShortfall, wholesaleBreakEven: wsBe },
  performance: { assets: assetsAvg, revenue: roasteryRevenue, roi: roi.roi, margin: roi.margin, turnover: roi.turnover, residualIncome: ri,
    actualIncome: aIncome, actualRoi: aRoi.roi, actualRi: M.residualIncome({ income: aIncome, assets: assetsAvg, rate: PERFORMANCE.hurdle }),
    upgrade, transferPrices: tpPrices, transferProfits: tp, rangeSpare: tpRangeSpare, rangeFull: tpRangeFull, wholesaleCmPerKg: wsCmPerKg },
  actual: {
    kg: aKg, wholesaleKg: aWsKg, internalKg: aKg - aWsKg, hbKg: aHB, greenUsed: aqByOrigin, greenStandard: sqByOrigin, greenPurchased: purchasedByOrigin,
    greenUsedTotal: sum(Object.values(aqByOrigin)), standardHours: aSh,
    materials: { byOrigin: matV, price: tot(matV, 'price'), usage: tot(matV, 'usage'), total: tot(matV, 'total'), priceAtPurchase: tot(matVp, 'price') },
    hbMixYield, labour: labV, voh: vohV, foh: { actual: fohActual, ...fohV },
    variableCost: aVar, flexibleVariable: flexVar, packaging: aPackaging, greenCost: aGreenCost,
    wholesaleRevenue: aWsRevenue, internalAtKilnworth: aInternalKilnworth, delivery: aDelivery, selling: aSelling, roasteryIncome: aIncome, fullCostPerKg: aFullCostPerKg,
    wholesaleSales: wsSales, report: roastReport,
  },
  cafes: {
    budgetSales: cafeBudgetSales, f07: F07_FORECAST.cafes[2], f07Difference: cafeBudgetSales - F07_FORECAST.cafes[2],
    variablePerTransaction: Object.fromEntries(CAFES.names.map((c) => [c, cafeVariablePerTx(c)])),
    reports: cafeReports, sales: cafeSales, estimates: cafeEst,
    actualSales: sum(CAFES.names.map((c) => CAFES.actual[c].revenue)),
  },
  kitchen: { quarterPastries: perQ, q1to3: pastryQ13, q4: pastryQ4, q4Opportunity: q4Opp, rate: kRate, jobs, applied: kApplied, underOver: kUnder,
    fullCostPerPastry: K.pastries.variable + K.pastries.allocatedFixed },
  specialOrder: so, decaf: { variablePerKg: decafVar, ...decaf },
  dropSumatra: { revenue: suRevenue, variable: suVariable, contribution: suRevenue - suVariable, avoidableFixed: DROP_LINE.avoidableFixed, foh: suFoh, common: suCommon, fullyAllocated: suFull, decision: suDrop },
  q4Packing: { items: q4Items, plan: q4Mix },
  abc: { pools: POOLS, batches: BATCHES, result: abcRes, skus: skuView, fulfilmentPool, shopRevenue: shopRevenueAll, tdabc },
  wholesaleAccounts: whale,
  cash: {
    opening: { cash: openingCash, f07Cash: F07_2029.cash, roasterCash: ROASTERY.cashPaid, finished: openingFinished, green: openingGreen },
    receipts: cashReceiptsQ, payments: cashPaymentsQ, budget: cashB,
    f07Operating: f07OpQ, roasteryPayments: roasteryPayQ, wholesaleCollections: wsCollect, incrementalEbit: incEbit, incrementalTax: incTax,
    covenant2029: { currentAssets: ca2029, currentLiabilities: cl2029, ratio: ca2029 / cl2029, required: F08_FINANCING.covenant[1] },
    covenant2030: { currentAssets: ca2030, currentLiabilities: cl2030, ratio: ca2030 / cl2030, required: F08_FINANCING.covenant[2] },
    equipmentLoan: EQUIPMENT_LOAN,
  },
  scorecard, lanternEbitda,
};

// ================================================================ IDENTITIES
const D = DERIVED;
// a small cost-flow journal in the extended chart (green bought, issued, labour, overhead applied, transfers, sale,
// under-applied overhead closed): it posts and the trial balance balances
const flow = [
  { id: 'c1', date: '2030-01-03', text: 'Green coffee bought on account', lines: [{ acct: 'Raw Materials—Green Coffee', dr: 1_000 }, { acct: 'Accounts Payable', cr: 1_000 }] },
  { id: 'c2', date: '2030-01-31', text: 'Green issued to Roasting', lines: [{ acct: 'Work in Process—Roasting', dr: 900 }, { acct: 'Raw Materials—Green Coffee', cr: 900 }] },
  { id: 'c3', date: '2030-01-31', text: 'Direct labour', lines: [{ acct: 'Work in Process—Roasting', dr: 100 }, { acct: 'Wages Payable', cr: 100 }] },
  { id: 'c4', date: '2030-01-31', text: 'Actual overhead', lines: [{ acct: 'Manufacturing Overhead', dr: 520 }, { acct: 'Cash', cr: 520 }] },
  { id: 'c5', date: '2030-01-31', text: 'Overhead applied', lines: [{ acct: 'Work in Process—Roasting', dr: 500 }, { acct: 'Manufacturing Overhead', cr: 500 }] },
  { id: 'c6', date: '2030-01-31', text: 'Roasted coffee to Packing', lines: [{ acct: 'Work in Process—Packing', dr: 1_500 }, { acct: 'Work in Process—Roasting', cr: 1_500 }] },
  { id: 'c7', date: '2030-01-31', text: 'Packed coffee to finished goods', lines: [{ acct: 'Finished Goods—Roasted Coffee', dr: 1_500 }, { acct: 'Work in Process—Packing', cr: 1_500 }] },
  { id: 'c8', date: '2030-01-31', text: 'Wholesale sale', lines: [{ acct: 'Accounts Receivable', dr: 2_400 }, { acct: 'Wholesale Coffee Revenue', cr: 2_400 }] },
  { id: 'c9', date: '2030-01-31', text: 'Cost of the sale', lines: [{ acct: 'Cost of Goods Sold', dr: 1_500 }, { acct: 'Finished Goods—Roasted Coffee', cr: 1_500 }] },
  { id: 'c10', date: '2030-01-31', text: 'Under-applied overhead closed to cost of goods sold', lines: [{ acct: 'Cost of Goods Sold', dr: 20 }, { acct: 'Manufacturing Overhead', cr: 20 }] },
];
const flowTb = A.trialBalance(A.post(flow, CHART), CHART);
const sumLines = (rep) => sum(rep.rows.map((r) => r.total));
const tpCompany = Object.values(D.performance.transferProfits);

export const IDENTITIES = [
  // ---- continuity
  ['F05: Roaster A is the 15 kg-batch machine at $48,000, 7 years, $8,000 residual', RA.name.includes('15 kg') && ROASTERY.price === 48_000 && ROASTERY.life === 7 && ROASTERY.residual === 8_000],
  ['F05: the 16% roast loss gives 1.1905 green kg per roasted kg, which Kwame rounds to 1.19', near(1 / (1 - F05_ROASTER.weightLoss), 1.1905, 1e-4) && GREEN.standardYield === 1.19],
  ['F05: the kitchen corner is worth $300 a month ($3,600 a year) as a sublet', ROASTERY.occupancy.monthly === 300 && STANDARDS.foh.occupancy === 3_600],
  ['a full batch: 15 green kg ÷ 1.19 ≈ 12.6 roasted kg', Math.abs(ROASTERY.batch.green / GREEN.standardYield - ROASTERY.batch.roasted) < 0.01],
  ['F08: Kilnworth’s 2029 fixed price, $37.50 a kg, is its 2030 price for 250 g bags', KILNWORTH_2030.perKg['250g'] === 37.5 && F08_COFFEE.forwardPerKg === 37.5],
  ['F08: Coastline lent $80,000; covenant 1.0 at end-2029 and 1.2 at end-2030', F08_FINANCING.termLoan === 80_000 && F08_FINANCING.covenant[1] === 1.0 && F08_FINANCING.covenant[2] === 1.2],
  ['F07: the operations manager (Farah Delgado) earns $44,000', PEOPLE.farah.salary === 44_000],
  ['F07: 2030 café forecast $317,030; the budget ($317,100) is $70 more', Math.round(D.cafes.f07) === 317_030 && D.cafes.budgetSales === 317_100 && Math.round(D.cafes.f07Difference) === 70],
  ['F03: two cafés, Harbourside and Millbrook, $2,000 a month each', CAFES.names.join() === 'Harbourside,Millbrook' && CAFES.rentMonthly === 2_000],
  ['B01/B03: free delivery over $35, otherwise $4.95; the courier $5.20 a parcel', SHOP_ABC.freeOver === 35 && SHOP_ABC.charge === 4.95 && SHOP_ABC.courier === 5.2],
  ['F05: Hollis Avery holds 30%', PEOPLE.hollis.stake === 0.30],
  ['opening balance sheet: F07’s 2029 cash on F08’s $80,000 loan, less $17,000 for the roaster and the opening stocks', near(D.cash.opening.cash, F07_2029.cash - 17_000 - D.cash.opening.finished - D.cash.opening.green, 1e-12)],
  // ---- the chart
  ['chart: every account number and name is used once', new Set(CHART.map((a) => a.no)).size === CHART.length && new Set(CHART.map((a) => a.name)).size === CHART.length],
  ['chart: F03’s accounts are all kept', F03_CHART.every((a) => CHART.some((b) => b.no === a.no && b.name === a.name))],
  ['chart: a cost-flow journal posts and the trial balance balances', flowTb.balanced && flowTb.dr === 4_020],
  // ---- standards and budget
  ['fixed overhead budget $63,000, $12.60 a kg at 5,000 kg', FOH === 63_000 && near(FOH_RATE, 12.6)],
  ['House Blend 250 g: variable $18.80, full $31.40 a kg', r2(D.cards['HB-250g'].variable) === 18.8 && r2(D.cards['HB-250g'].full) === 31.4],
  ['budget: 5,000 kg, 2,750 internal, 2,250 wholesale, 542.5 labour hours', D.budget.kg === 5_000 && D.budget.internal === 2_750 && D.budget.wholesale === 2_250 && near(D.budget.labourHours, 542.5)],
  ['budget: production equals sales (opening and closing finished stock both two weeks of Q1)', near(D.budget.productionTotal, 5_000, 1e-12)],
  ['budget: opening + production − sales = closing in every quarter and line', Object.values(prodBudget).every((p) => p.production.every((x, q) => near(p.opening[q] + x - p.sales[q], p.closing[q], 1e-12)))],
  ['budget: wholesale revenue $71,400; internal at Kilnworth prices $99,975; roastery income $20,926', Math.round(D.budget.wholesaleRevenue) === 71_400 && Math.round(D.budget.internalAtKilnworth) === 99_975 && Math.round(D.budget.roasteryIncome) === 20_926],
  ['indifference with Kilnworth ≈ 2,921 kg: internal 2,750 kg alone falls short', Math.round(D.indifference.volume) === 2_921 && D.indifference.internalShort > 0],
  ['indifference: the two cost lines meet there', near(FOH + avgVar * indiff.volume, KILNWORTH_2030.perKg['250g'] * indiff.volume, 1e-9)],
  ['CVP: profit at break-even is zero; the target volume earns $30,000 after tax', near(M.profitAt(cvpBe, cvp), 0, 1e-6) && near(M.profitAt(cvpTarget.units, cvp) * (1 - TAX_RATE), 30_000, 1e-9)],
  ['CVP: DOL = 1 ÷ margin-of-safety ratio', near(cvpDol, 1 / cvpMos.ratio, 1e-9)],
  ['ROI = margin × turnover; ROI ≈ 26.5% and RI ≈ $11,446 at 12%', near(roi.margin * roi.turnover, roi.roi, 1e-12) && Math.abs(roi.roi - 0.2649) < 0.0005 && Math.round(ri) === 11_446],
  ['the packing upgrade raises RI but lowers the roastery’s ROI', upgrade.riChange > 0 && upgrade.roiAfter < upgrade.roiBefore],
  ['transfer prices move the roastery’s profit, not Lantern’s', tpCompany.every((t) => near(t.company, tpCompany[0].company, 1e-9)) && !near(tpCompany[0].seller, tpCompany[2].seller)],
  ['transfer range per kg of the internal mix: minimum = variable cost with spare capacity, + wholesale CM at full capacity; maximum = Kilnworth’s price for the same mix', near(D.performance.rangeSpare.minimum, D.performance.transferPrices.variable) && near(D.performance.rangeFull.minimum, D.performance.transferPrices.variable + D.performance.wholesaleCmPerKg) && near(D.performance.rangeFull.maximum, D.budget.internalAtKilnworth / D.budget.internal)],
  ['transfer profits match the budget’s roastery income at Kilnworth’s prices and at full cost', near(D.performance.transferProfits.kilnworth.seller, D.budget.roasteryIncome, 1e-6) && near(D.performance.transferProfits.fullCost.seller, D.budget.roasteryIncomeAtFullCost, 1e-6)],
  // ---- 2030 actual
  ['actual: 5,300 kg, 2,600 wholesale, 2,700 internal; standard hours 566.6', D.actual.kg === 5_300 && D.actual.wholesaleKg === 2_600 && near(D.actual.standardHours, 566.6)],
  ['actual green used = 5,300 × 1.205 green kg', near(D.actual.greenUsedTotal, 5_300 * 1.205, 1e-9)],
  ['materials: price + usage = total (each origin)', Object.values(matV).every((v) => near(v.price + v.usage, v.total, 1e-9))],
  ['materials: price at purchase covers the green bought, including the closing stock', near(D.actual.materials.priceAtPurchase, sum(ORIGINS.map((o) => (AC.greenPrices[o] - GREEN.prices[o]) * purchasedByOrigin[o])), 1e-9)],
  ['House Blend: mix + yield = usage, and the Q2 recipe change gives an adverse mix variance', near(hbMixYield.mix + hbMixYield.yield, hbMixYield.usage, 1e-9) && hbMixYield.mix > 0],
  ['labour: rate + efficiency = total', near(labV.rate + labV.efficiency, AC.labour.hours * AC.labour.rate - aSh * STANDARDS.labourRate, 1e-9)],
  ['fixed overhead: spending $2,400 U; volume $3,780 F (not a saving)', Math.round(fohV.spending) === 2_400 && Math.round(fohV.volume) === -3_780 && fohV.labels.volume === 'F'],
  ['variable cost variance = materials + labour + variable overhead variances', near(aVar - flexVar, D.actual.materials.total + labV.total + vohV.total, 1e-9)],
  ['roastery report: static − actual income = flexible-budget + sales-volume variances', near(roastReport.income.static - roastReport.income.actual, roastReport.income.flexibleVariance + roastReport.income.volumeVariance, 1e-9) && near(sumLines(roastReport), roastReport.income.total, 1e-9)],
  ['wholesale sales: mix + quantity = sales-volume variance; Cove’s discount is an adverse price variance', near(wsSales.mix + wsSales.quantity, wsSales.volume, 1e-9) && wsSales.byProduct.find((p) => p.name === 'HB').price > 0],
  // ---- cafés
  ['cafés: Harbourside above budget in transactions, Millbrook below', CAFES.actual.Harbourside.transactions > CAFES.budget.Harbourside.transactions && CAFES.actual.Millbrook.transactions < CAFES.budget.Millbrook.transactions],
  ['cafés: opposite sales-volume variances (Harbourside F, Millbrook U)', cafeReports.Harbourside.report.income.volumeVariance < 0 && cafeReports.Millbrook.report.income.volumeVariance > 0],
  ['cafés: Millbrook’s barista step cost does not fall with its 7% drop in transactions (still five blocks)', cafeReports.Millbrook.flexible.lines.find((l) => l.name === 'Barista wages').amount === cafeReports.Millbrook.static.lines.find((l) => l.name === 'Barista wages').amount],
  ['cafés: each sales-volume variance equals the one in that café’s flexible-budget report', CAFES.names.every((c) => near(cafeSales.byProduct.find((p) => p.name === c).volume, cafeReports[c].report.income.volumeVariance, 1e-6))],
  ['at the wholesale break-even volume the roastery’s operating income is zero (internal transfers at Kilnworth’s prices)', near(D.cvp.wholesaleBreakEven.units * D.performance.wholesaleCmPerKg, D.cvp.internalShortfall + WHOLESALE_TERMS.tradeMarketing, 1e-6)],
  ['cafés: mix + quantity = sales-volume variance', near(cafeSales.mix + cafeSales.quantity, cafeSales.volume, 1e-9)],
  ['café data: the burst pipe is Millbrook’s busiest month, so high-low uses it', cafeEst.Millbrook.highLow.high.month === CAFE_MONTHS.outlier.month],
  ['café data: the outlier moves high-low’s slope more than regression’s', Math.abs(cafeEst.Millbrook.highLow.variable - cafeEst.Millbrook.withoutOutlier.highLow.variable) > 2 * Math.abs(cafeEst.Millbrook.regression.variable - cafeEst.Millbrook.withoutOutlier.regression.variable)],
  ['café data: 24 months for each café', CAFE_MONTHS.rows.filter((r) => r.cafe === 'Harbourside').length === 24 && CAFE_MONTHS.rows.filter((r) => r.cafe === 'Millbrook').length === 24],
  // ---- kitchen and decisions
  ['pastries: make in Q1–Q3, buy from Larder Lane in Q4 (opportunity cost); full cost $1.17 > $1.05 misleads', D.kitchen.q1to3.decision === 'make' && D.kitchen.q4.decision === 'buy' && near(D.kitchen.fullCostPerPastry, 1.17)],
  ['catering: three jobs costed; year-end overhead over-applied, closed to Cost of Services', jobs.length === 3 && kUnder.amount < 0],
  ['Cove’s private label at $26 adds profit with spare capacity', so.accept && D.budget.kg + SPECIAL_ORDER.kg <= ROASTERY.practicalKg],
  ['Sumatra: a loss after allocations, but dropping it lowers profit', suFull < 0 && !suDrop.drop],
  ['Q4 packing: gift boxes have the highest CM a unit but the lowest per packing hour, so they are cut', q4Mix.ranking.at(-1) === 'Gift box' && q4Items.find((i) => i.name === 'Gift box').cm === Math.max(...q4Items.map((i) => i.cm)) && q4Mix.plan.find((p) => p.name === 'Gift box').units < 500],
  // ---- ABC
  ['ABC assigns exactly the pooled overhead', near(abcRes.assigned, abcRes.total, 1e-9) && near(abcRes.total, FOH + fulfilmentPool, 1e-9)],
  ['batches: about 175 HB, 135 ER, 71 CO, 63 ET, 40 SU (484)', Math.round(BATCHES.HB) === 175 && Math.round(BATCHES.ER) === 135 && Math.round(BATCHES.CO) === 71 && Math.round(BATCHES.ET) === 63 && Math.round(BATCHES.SU) === 40 && Math.round(sum(Object.values(BATCHES))) === 484],
  ['per-kg costing: the three single origins have the highest margins', (() => { const s = Object.entries(skuView).sort((a, b) => b[1].ratioTraditional - a[1].ratioTraditional).slice(0, 3).map(([k]) => k.split('-')[0]); return s.every((p) => ['CO', 'ET', 'SU'].includes(p)); })()],
  ['ABC: House Blend 250 g has the lowest margin (F02’s finding, explained)', Object.entries(skuView).sort((a, b) => a[1].ratioAbc - b[1].ratioAbc)[0][0] === 'HB-250g'],
  ['packing bench: regular orders + subscription shipments = the shop’s orders, and the lines agree with the ABC pools', (() => { const e = SHOP_ABC.tdabc.events, all = e['Pick and pack an order'] + e['Subscription shipment']; return all === SHOP_ABC.orders && near(all + e['Add a line'], SHOP_ABC.orders * SHOP_ABC.linesPerOrder); })()],
  ['time-driven ABC: assigned + unused capacity = capacity cost', near(tdabc.assigned + tdabc.unusedCost, SHOP_ABC.tdabc.capacityCost, 1e-9) && tdabc.unusedCost > 0],
  ['wholesale accounts add up to 2030’s actual kg by product', PRODUCT_KEYS.every((p) => sum(WHOLESALE_ACCOUNTS.map((a) => a.kg[p] ?? 0)) === kgOf(aWsLines, (l) => l.product === p))],
  ['whale curve: some small accounts lose money; the curve peaks above 100%', whale.losers.length >= 2 && whale.peakShare > 1],
  // ---- cash and covenant
  ['cash budget: never below the $15,000 minimum', D.cash.budget.rows.every((r) => r.end >= F07_FINANCE.minCash - 1e-6)],
  ['covenant: 31 December 2029 current ratio ≥ 1.0 and 31 December 2030 ≥ 1.2', D.cash.covenant2029.ratio >= 1.0 && D.cash.covenant2030.ratio >= 1.2],
  ['equipment loan: 60 payments repay $40,000', near(EQUIP.rows.at(-1).end, 0, 1e-6) && near(sum(EQUIP.rows.map((r) => r.principal)), 40_000, 1e-9)],
  ['scorecard: the EBITDA target and actual are Lantern’s 2030 budget and result with the roastery, to 0.1 of a point; the 2031 target is higher', (() => { const m = SC.find((x) => x.name === 'Lantern EBITDA margin'); return m.target.toFixed(3) === D.lanternEbitda.budget.margin.toFixed(3) && m.actual.toFixed(3) === D.lanternEbitda.actual.margin.toFixed(3) && m.target2031 > m.target; })()],
  ['scorecard: weighted attainment between 0 and the cap', scorecard.score > 0 && scorecard.score <= scorecard.cap],
];

// ================================================================ LESSON SECTIONS — append below this line
// Each lesson's agent may add figures its lesson needs (and only those), in a section headed
// '// ---- module N, lesson M: <slug>', above the PROJECT ONLY section. Never retype a figure defined above.

// ================================================================ PROJECT ONLY: Brightwater's workshop (lessons must not use this)
// Brightwater Bike Repair (F01–F03's project business; fictional). Bridge from F03 (everything there stays true): the
// $25,000 loan at 8% drawn 1 January 2028 ($5,000 of principal each 31 December, so $10,000 is owed at the end of 2030)
// paid for e-bike stock ($15,000) and the e-bike service bay's equipment ($10,000, five years straight line, $2,000 a
// year). The workshop's rent rose to $2,100 a month in 2030 (a larger unit; 60% of it is the workshop's); the older $12,000 loan at 7% repays $3,000 each 1 March from 2028 ($3,000 owed at the end of 2030). The
// workshop is still rented on leases of a year or less; Mateo still serves in the shop and pays out profit as
// dividends; the mechanics' wages and parts sit in cost of sales (F02). By 2030: two full-time mechanics and one
// part-time, a conventional bay and the e-bike bay. The monthly workshop data (data.js, PROJECT_WORKSHOP_MONTHS) is
// SIMULATED. Harbour Couriers (fictional) runs 40 e-cargo bikes.
const ws = PROJECT_WORKSHOP_MONTHS.map((r) => Object.fromEntries(PROJECT_WORKSHOP_COLUMNS.map((c, i) => [c, r[i]])));
export const BRIGHTWATER = {
  owner: 'Mateo Ruiz', lender: 'Harbour Credit Union', today: 'January 2031', rentMonthly2030: 2_100, workshopShare: 0.6,
  loans: { eBay: { ...BW_LOAN, owedEnd2030: BW_LOAN.amount - 3 * BW_LOAN.instalment }, older: { ...BW_LOAN.existing, owedEnd2030: BW_LOAN.existing.principal - 3 * BW_LOAN.existing.instalment } },
  months: ws,
  mechanics: { fullTime: 2, partTime: 1, paidHoursBudget: 4_700, wage: 28.00 },
  budget2030: {
    billableHours: 3_600, chargeRate: 90.00, partsPerHour: 14.00, partsMarkup: 0.35,
    overheadFixed: { rentShare: 0.6 * 2_100 * 12, eBayDepreciation: BW_LOAN.uses.equipment / 5, diagnostics: 2_400, insurance: 1_800, tools: 2_000, utilities: 2_480 },
    overheadPerHour: 4.60,
  },
  actual2030: {
    billableHours: sum(ws.filter((r) => r.month.startsWith('2030')).map((r) => r.billableHours)),
    overhead: sum(ws.filter((r) => r.month.startsWith('2030')).map((r) => r.overhead)),
    paidHours: 4_760, wage: 28.60, chargeRevenue: 0, partsCost: 47_300, partsRevenue: 63_400,
  },
  jobs: [
    { id: 'W-2207', what: 'fleet service: six delivery bikes (chains, brakes, tune-up)', hours: 9.5, parts: 186 },
    { id: 'W-2231', what: 'e-bike hub-motor replacement', hours: 3.2, parts: 640 },
    { id: 'W-2254', what: 'hand-built wheel pair', hours: 2.5, parts: 145 },
  ],
  harbourCouriers: { bikes: 40, servicesPerBike: 4, hoursPerService: 1.5, proposedRate: 58.00, partsMarkup: 0.15, winterShare: 0.5, months: '2031',
    winterSpareHours: 420, summerWalkInCmPerHour: null },
  wheelBuilds: { perSummer: 60, hoursEach: 2.5, supplierPrice: 95.00 },
  eBay: { equipmentCost: BW_LOAN.uses.equipment, stock: 6_000, billableHours2030: 1_050 },   // stock: the bay's own parts, not the e-bikes for sale
};
{
  const b = BRIGHTWATER.budget2030, a = BRIGHTWATER.actual2030;
  a.chargeRevenue = a.billableHours * 88.50;          // realised: discounts and warranty work
  BRIGHTWATER.harbourCouriers.summerWalkInCmPerHour = b.chargeRate + b.partsPerHour * b.partsMarkup - b.overheadPerHour;   // wages are committed
}
const BW = BRIGHTWATER;
const bwPts = (y) => BW.months.filter((r) => r.month.startsWith(y)).map((r) => ({ x: r.billableHours, y: r.overhead, month: r.month }));
const bwAll = [...bwPts('2029'), ...bwPts('2030')];
const bwFixed = sum(Object.values(BW.budget2030.overheadFixed)) + (BW.mechanics.paidHoursBudget - BW.budget2030.billableHours) * BW.mechanics.wage;
const bwOverheadBudget = bwFixed + BW.budget2030.overheadPerHour * BW.budget2030.billableHours;
const bwRate = M.predeterminedRate({ budgetOverhead: bwOverheadBudget, budgetBase: BW.budget2030.billableHours });
const bwJobs = BW.jobs.map((j) => ({ ...j, cost: M.jobCost({ materials: j.parts, labourHours: j.hours, labourRate: BW.mechanics.wage, rate: bwRate }), price: j.hours * BW.budget2030.chargeRate + j.parts * (1 + BW.budget2030.partsMarkup) }));
const bwActualOverhead = BW.actual2030.overhead + (BW.actual2030.paidHours - BW.actual2030.billableHours) * BW.actual2030.wage;
const bwUnder = M.underOverApplied({ actual: bwActualOverhead, applied: bwRate * BW.actual2030.billableHours });
// for CVP the mechanics' wages are committed (paid for 4,700 hours whether billed or not): fixed, not per billable hour
const bwCmPerHour = BW.budget2030.chargeRate + BW.budget2030.partsPerHour * BW.budget2030.partsMarkup - BW.budget2030.overheadPerHour;
const bwCvpFixed = sum(Object.values(BW.budget2030.overheadFixed)) + BW.mechanics.paidHoursBudget * BW.mechanics.wage;
export const PROJECT_DERIVED = {
  estimates: { highLow: M.highLow(bwAll), regression: (() => { const r = M.costRegression(bwAll); return { variable: r.variable, fixed: r.fixed, r2: r.r2 }; })() },
  overheadBudget: bwOverheadBudget, fixedOverhead: bwFixed, rate: bwRate, jobs: bwJobs, actualOverhead: bwActualOverhead, underOver: bwUnder,
  cmPerHour: bwCmPerHour, cvpFixed: bwCvpFixed, breakEvenHours: M.breakEvenUnits({ fixed: bwCvpFixed, price: bwCmPerHour + BW.budget2030.overheadPerHour, variable: BW.budget2030.overheadPerHour }),
};
IDENTITIES.push(
  ['project: F03’s loans — $10,000 of the e-bike loan and $3,000 of the older loan owed at the end of 2030', BW.loans.eBay.owedEnd2030 === 10_000 && BW.loans.older.owedEnd2030 === 3_000],
  ['project: 24 months of workshop data, 2029–2030; 2030 billable hours below the 3,600 budget', BW.months.length === 24 && BW.actual2030.billableHours < BW.budget2030.billableHours],
  ['project: the three jobs are priced above cost', bwJobs.every((j) => j.price > j.cost.total)],
  ['project: break-even billable hours below the budget', PROJECT_DERIVED.breakEvenHours < BW.budget2030.billableHours],
  ['project: DERIVED (lesson data) holds nothing of Brightwater', !JSON.stringify(Object.keys(D)).toLowerCase().includes('brightwater')],
);
