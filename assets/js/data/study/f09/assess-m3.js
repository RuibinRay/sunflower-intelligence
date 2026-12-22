// assess-m3.js — F09 module 3 test: Credit and securitisation (credit-risk, ratings-and-spreads, securitisation). No
// hints; full solutions shown on review. Fenwick Logistics, Ashgrove Credit Fund, the Ridgeway auto-loan pool and every
// figure about them are fictional and introduced here; the rating tables, the bonds and Coastline's mortgage pool are
// the F09 case's (fictional).
import { MIGRATION, DEFAULT_TABLE, RATINGS, SPREADS, RECOVERY, BOND, POOL, CREDIT_TRANCHES } from './case.js?v=52';
import * as FI from '../../../core/fixedincome.js?v=52';

const pct = (x, d = 2) => (x * 100).toFixed(d);
const usd = (x, d = 0) => `${x < 0 ? '−' : ''}$${Math.abs(x).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d })}`;

// Fenwick Logistics' credit line: drawn, undrawn and the share expected to be drawn before a default
const FW = { drawn: 2_000_000, undrawn: 1_000_000, ccf: 0.6, pd: 0.025, lgd: 0.45 };
const fwEad = FW.drawn + FW.ccf * FW.undrawn, fwEl = FI.expectedLoss({ ead: fwEad, pd: FW.pd, lgd: FW.lgd });
// BB: probability of defaulting in year 3, given survival to the end of year 2 (case table)
const BB = DEFAULT_TABLE.BB, bbCond3 = FI.marginalPD(BB).conditional[2];
// Coastline's loan pricing rule (fictional)
const CP = { funding: 0.045, pd: 0.03, lgd: 0.40, margin: 0.015 };
const cpRate = CP.funding + CP.pd * CP.lgd + CP.margin;
// two loans with the same expected loss
const LA = { pd: 0.01, lgd: 0.8 }, LB = { pd: 0.08, lgd: 0.1 };
const ulA = FI.unexpectedLoss({ ead: 1, ...LA }), ulB = FI.unexpectedLoss({ ead: 1, ...LB });
// BBB still investment grade after two years (case matrix)
const iBBB = RATINGS.indexOf('BBB'), M2 = FI.migration(MIGRATION, 2), bbbIG = M2[iBBB].slice(0, iBBB + 1).reduce((a, b) => a + b, 0);
// Westmere Water (A, 8 years): the share of its spread that expected loss explains
const W = BOND.westmere, cumA8 = DEFAULT_TABLE.A[W.years - 1], hA8 = -Math.log(1 - cumA8) / W.years;
const wLoss = hA8 * (1 - RECOVERY[W.seniority].rate), wShare = wLoss / W.spread;
// Ashgrove Credit Fund in a recession: spreads widen, government yields fall
const AF = { value: 40_000_000, sdur: 5.5, rdur: 5.3, dSpread: 0.012, dGov: -0.008 };
const afChange = -AF.value * (AF.sdur * AF.dSpread + AF.rdur * AF.dGov);
// the Ridgeway auto-loan pool: sequential tranches and principal by year ($ millions)
const RW = { principal: [12, 15, 17, 14, 12], tranches: [['A', 30], ['B', 30], ['C', 40]] };
const rwB3 = (() => { let paid = 0; const got = []; for (const p of RW.principal) { const a = Math.min(Math.max(30 - paid, 0), p), b = Math.min(Math.max(60 - paid - a, 0), p - a); got.push(b); paid += p; } return got[2]; })();
// Coastline's credit tranches: the senior tranche's attachment point
const seniorAttach = FI.waterfall(0, CREDIT_TRANCHES).tranches[0].attach;
const sub = CREDIT_TRANCHES.slice(1).reduce((s, t) => s + t.size, 0);

export const items = [
  {
    id: 'f09-m3-1', lesson: 'credit-risk', type: 'num', kind: 'applied',
    prompt: `A bank has given Fenwick Logistics a $3 million credit line, of which $2 million is drawn. From past defaults it expects borrowers to draw 60% of any unused line before they default. Fenwick’s one-year probability of default is ${pct(FW.pd, 1)}% and the loss given default ${pct(FW.lgd, 0)}%. What is the expected loss over the year ($)?`,
    answer: Math.round(fwEl), check: () => (2e6 + 0.6 * 1e6) * 0.025 * 0.45, unit: '$', places: 0, tol: 1,
    wrong: [
      { value: 22500, say: 'That uses only the drawn $2 million. Borrowers in trouble draw on their lines, so exposure at default includes 60% of the unused $1 million.' },
      { value: 33750, say: 'That assumes the whole line is drawn. The bank expects 60% of the unused part, not all of it.' },
    ],
    solution: `EAD = 2,000,000 + 0.60 × 1,000,000 = ${usd(fwEad)}. EL = ${usd(fwEad)} × 0.025 × 0.45 = ${usd(fwEl)}.`,
  },
  {
    id: 'f09-m3-2', lesson: 'credit-risk', type: 'num', kind: 'numerical',
    prompt: `The case’s fictional default table gives BB issuers cumulative default probabilities of ${pct(BB[1])}% within two years and ${pct(BB[2])}% within three. What is the probability that a BB issuer still solvent after two years defaults in the third (%, 3 decimals)?`,
    answer: Math.round(bbCond3 * 1e5) / 1e3, check: () => (0.0302 - 0.0173) / (1 - 0.0173) * 100, unit: '%', places: 3, tol: 0.002,
    wrong: [{ value: 1.29, say: 'That is the unconditional probability of defaulting in year 3, seen from today. For an issuer known to have survived, divide by the 98.27% that survive two years.' }],
    solution: `Unconditional: ${pct(BB[2])}% − ${pct(BB[1])}% = ${pct(BB[2] - BB[1])}%. Conditional on surviving two years: ${pct(BB[2] - BB[1])}% ÷ (1 − ${pct(BB[1])}%) = ${pct(bbCond3, 3)}%.`,
  },
  {
    id: 'f09-m3-3', lesson: 'credit-risk', type: 'num', kind: 'applied',
    prompt: 'A bank prices small-business loans at its funding cost of 4.5%, plus the expected loss rate (PD × LGD), plus 1.5% for capital and running costs. A new restaurant client has a one-year PD of 3.0%, and its equipment and a personal guarantee cut the bank’s LGD to 40%. What rate should it be offered (%, 2 decimals)?',
    answer: Math.round(cpRate * 1e4) / 100, check: () => (0.045 + 0.03 * 0.4 + 0.015) * 100, unit: '%', places: 2, tol: 0.005,
    wrong: [{ value: 9.0, say: 'That adds the PD in full. The bank loses only the LGD share of the loan in a default: 3.0% × 40% = 1.2%.' }, { value: 7.8, say: 'That adds PD × recovery (3.0% × 60%). The loss rate is PD × LGD, and LGD is 40%.' }, { value: 6.0, say: 'That leaves out the expected loss. Add PD × LGD = 1.2%.' }],
    solution: `Expected loss rate = 3.0% × 40% = 1.20%. Rate = 4.50% + 1.20% + 1.50% = ${pct(cpRate)}%.`,
  },
  {
    id: 'f09-m3-4', lesson: 'credit-risk', type: 'mc', kind: 'conceptual',
    prompt: 'Loan A has a PD of 1% and an LGD of 80%; loan B a PD of 8% and an LGD of 10%. Both are for the same amount, so they have the same expected loss. Which needs more capital against unexpected loss, and why?',
    options: ['Loan B, since it is eight times as likely to default', 'Loan A: its rare default costs most of the loan', 'Neither, since equal expected losses mean equal risk', 'Loan B, because a low LGD makes its losses less certain'],
    answer: 1,
    feedback: { 0: `Its defaults are likelier but cheap: its loss has a standard deviation of ${pct(ulB)}% of the loan against ${pct(ulA)}% for A.`, 2: 'Expected loss is the average; capital is for the spread of outcomes around it, which differs.', 3: 'A low LGD narrows the range of losses, it does not widen it.' },
    solution: `Unexpected loss = LGD × √(PD(1 − PD)): A, 0.80 × √(0.01 × 0.99) = ${pct(ulA)}% of the loan; B, 0.10 × √(0.08 × 0.92) = ${pct(ulB)}%. A’s losses are rare but severe, so the spread of its outcomes is wider and it needs more capital.`,
  },
  {
    id: 'f09-m3-5', lesson: 'ratings-and-spreads', type: 'num', kind: 'numerical',
    prompt: 'Using the case’s fictional one-year migration matrix twice (that is, its square), what is the probability that a BBB issuer is still investment grade (BBB or better) after two years (%, 2 decimals)?',
    answer: Math.round(bbbIG * 1e4) / 100, check: () => [0, 1, 2, 3].reduce((s, j) => s + MIGRATION[3].reduce((a, m, k) => a + m * MIGRATION[k][j], 0), 0) * 100, unit: '%', places: 2, tol: 0.01,
    wrong: [{ value: Math.round(MIGRATION[iBBB].slice(0, iBBB + 1).reduce((a, b) => a + b, 0) ** 2 * 1e4) / 100, say: 'Squaring the one-year chance ignores the paths through other ratings: an issuer can fall to BB in year 1 and return to BBB in year 2. Multiply the matrix by itself.' }],
    solution: `Two-year probabilities are the BBB row of M × M. Summing its AAA to BBB entries: ${pct(bbbIG)}%. Most of the rest is a fall to BB or below; ${pct(M2[iBBB][RATINGS.length])}% is default.`,
  },
  {
    id: 'f09-m3-6', lesson: 'ratings-and-spreads', type: 'num', kind: 'numerical',
    prompt: `Westmere Water’s 8-year bonds (case, rated A, senior unsecured) yield ${pct(W.spread)} points over the government curve. The fictional table gives A issuers an 8-year cumulative default probability of ${pct(cumA8)}%, and senior unsecured bonds recover 40% on average. What share of the spread does expected loss explain (%, 1 decimal)? Use the average hazard rate.`,
    answer: Math.round(wShare * 1000) / 10, check: () => -Math.log(1 - 0.012) / 8 * 0.6 / 0.009 * 100, unit: '%', places: 1, tol: 0.1,
    wrong: [{ value: Math.round(cumA8 * 0.6 / W.spread * 1000) / 10, say: 'That compares eight years of default loss with one year of spread. Turn the cumulative PD into a loss a year first.' }, { value: Math.round(hA8 / W.spread * 1000) / 10, say: 'That leaves out recovery: the loss is the hazard rate × LGD (60%).' }],
    solution: `Average hazard = −ln(1 − ${cumA8}) ÷ 8 = ${pct(hA8, 4)}% a year; × LGD 60% = ${pct(wLoss, 4)}% a year of expected loss. That is ${(wShare * 100).toFixed(1)}% of the ${pct(W.spread)}-point spread: the rest pays for systematic risk, downgrades and liquidity, the credit-spread puzzle at its sharpest for highly rated bonds.`,
  },
  {
    id: 'f09-m3-7', lesson: 'ratings-and-spreads', type: 'num', kind: 'applied',
    prompt: 'Ashgrove Credit Fund holds $40 million of corporate bonds with a spread duration of 5.5 and a rate duration of 5.3. In a recession scare corporate spreads widen 1.2 points while government yields fall 0.8 points. Estimate the change in the fund’s value ($, negative for a fall).',
    answer: Math.round(afChange), check: () => -40e6 * (5.5 * 0.012 - 5.3 * 0.008), unit: '$', places: 0, tol: 100,
    wrong: [
      { value: -2640000, say: 'That counts only the wider spreads. Falling government yields lift the bonds too: 5.3 × 0.8%.' },
      { value: -4336000, say: 'Government yields fell, which raises prices: the rate effect offsets part of the spread loss.' },
    ],
    solution: `Spread effect: −5.5 × 1.2% = −6.60%. Rate effect: −5.3 × (−0.8%) = +4.24%. Total ≈ −2.36% × $40 million = ${usd(afChange)}. A corporate bond’s yield is the government yield plus the spread, and in a recession the two often move in opposite directions.`,
  },
  {
    id: 'f09-m3-8', lesson: 'ratings-and-spreads', type: 'mc', kind: 'conceptual',
    prompt: 'An analyst compares the credit compensation on a 3-year and a 9-year bond from different issuers, on a steeply rising government curve. Why is the z-spread a better measure than each bond’s yield less a government yield?',
    options: ['It is measured against the spot rate for every payment date', 'It removes expected default losses, leaving only the risk premium', 'It is always the larger figure, so it is the more conservative one', 'It uses the issuer’s own spot curve rather than the government’s'],
    answer: 0,
    feedback: { 1: 'A z-spread is the whole spread over the curve, expected loss included.', 2: 'It can be larger or smaller than the nominal spread; that is not its advantage.', 3: 'It is a spread over the government spot curve.' },
    solution: 'A nominal spread depends on which government yield is subtracted, and on a steep curve a yield is a coupon-weighted blend of spot rates. The z-spread is the one constant spread over the whole spot curve that prices the bond, so it measures compensation the same way for both.',
  },
  {
    id: 'f09-m3-9', lesson: 'securitisation', type: 'num', kind: 'numerical',
    prompt: `The Ridgeway auto-loan trust, a $100 million pool, repays principal of $${RW.principal.join(' million, $')} million in its first five years. It has sequential-pay tranches: A $30 million, then B $30 million, then C $40 million. How much principal does tranche B receive in year 3 ($ million)?`,
    answer: rwB3, check: () => Math.min(12 + 15 + 17 - 30, 30), unit: '$ million', places: 0, tol: 0.05,
    wrong: [{ value: 17, say: 'Tranche A is still owed $3 million at the start of year 3 (it has received 12 + 15 = 27), so it takes the first $3 million of that year’s $17 million.' }, { value: 0, say: 'A is repaid during year 3, not after it: the rest of that year’s principal goes straight to B.' }],
    solution: `After two years A has received 12 + 15 = $27 million. In year 3, $3 million completes A and the remaining 17 − 3 = $${rwB3} million goes to B. B then takes all $14 million of year 4 and its last $2 million in year 5, when C at last starts to be repaid.`,
  },
  {
    id: 'f09-m3-10', lesson: 'securitisation', type: 'num', kind: 'applied',
    prompt: `Coastline’s mortgage trust (case) has credit tranches of $${CREDIT_TRANCHES.map((t) => t.size / 1e6).join(' million, $')} million (senior, mezzanine, equity) on its $${POOL.balance / 1e6} million pool. How large a pool loss, as a percentage of the pool, can the trust absorb before the senior tranche loses anything (%)?`,
    answer: Math.round(seniorAttach * 1000) / 10, check: () => (12 + 6) / 120 * 100, unit: '%', places: 1, tol: 0.05,
    wrong: [{ value: 5, say: 'That is the equity tranche alone. The mezzanine tranche also stands ahead of the senior in absorbing losses.' }, { value: 85, say: 'That is the senior tranche’s share of the pool. Its protection is the subordination below it: 18 ÷ 120.' }],
    solution: `Losses run up from the bottom: equity $6 million, then mezzanine $12 million. The senior tranche attaches at (6 + 12) ÷ 120 = ${(seniorAttach * 100).toFixed(1)}% of the pool, so it loses only if pool losses exceed $${sub / 1e6} million.`,
  },
  {
    id: 'f09-m3-11', lesson: 'securitisation', type: 'mc', kind: 'conceptual',
    prompt: 'Mortgage rates rise two points soon after a fixed-rate pass-through is issued. Compared with a non-callable bond that had the same duration at issue, what happens to the pass-through?',
    options: ['Its WAL shortens and it falls less than the bond', 'Its WAL lengthens and it falls more than the bond', 'Its WAL is unchanged and it falls just as far', 'Its coupon resets upward, so its price holds up'],
    answer: 1,
    feedback: { 0: 'Higher rates slow prepayments: borrowers keep their cheap mortgages, so the principal comes back later.', 2: 'Prepayments depend on rates, so the cash flows change with them.', 3: 'A fixed-rate pass-through’s coupon does not reset.' },
    solution: 'Fewer borrowers refinance when rates rise, so the weighted average life lengthens just as the discount rate rises: extension risk. Its duration grows as rates rise, so it loses more than the non-callable bond. That is negative convexity.',
  },
];
