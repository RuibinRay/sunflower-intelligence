// securitisation.ex.js — F09 · Securitisation: widgets, practice and the knowledge check (answer keys live here).
// Figures from case.js (POOL, SEQUENTIAL, CREDIT_TRANCHES); every num item's `check` recomputes its answer.
import { POOL, SEQUENTIAL, CREDIT_TRANCHES as CT } from './case.js?v=52';
import * as FI from '../../../core/fixedincome.js?v=52';

const usd = (x, d = 0) => x.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const mn = (x, d = 1) => (x / 1e6).toFixed(d);
const pt = (psa) => FI.passThrough({ balance: POOL.balance, wac: POOL.wac, netCoupon: POOL.netCoupon, months: POOL.months, psa, seasoning: POOL.seasoning });
const base = pt(100);
const yearEnds = Array.from({ length: 31 }, (_, y) => y);
const balAt = (rows, y) => (y === 0 ? POOL.balance : y * 12 > rows.length ? 0 : rows[y * 12 - 1].end);

export const widgets = {
  'se-pool': {
    type: 'formula', title: 'Prepayment speed and the life of the pool',
    intro: `Coastline Residential Mortgage Trust 2029-1 (fictional): $${mn(POOL.balance, 0)} million of 30-year fixed-rate loans at ${(POOL.wac * 100).toFixed(2)}%, ${POOL.seasoning} months old, paying investors ${(POOL.netCoupon * 100).toFixed(2)}%.`,
    inputs: [
      { id: 'psa', label: 'Prepayment speed (% PSA)', min: 0, max: 500, step: 25, value: 100, fmt: 'int', unit: '% PSA' },
    ],
    compute: (v) => {
      const p = pt(v.psa), seq = FI.sequentialTranches(p.rows, SEQUENTIAL.map((t) => ({ ...t, coupon: POOL.netCoupon })));
      const y1 = p.rows.slice(0, 12).reduce((s, r) => s + r.principal, 0);
      return {
        headline: { label: 'Weighted average life', value: `${p.wal.toFixed(2)} years` },
        rows: [
          ['CPR in the pool’s first month', `${(FI.psa({ speed: v.psa, month: 1, seasoning: POOL.seasoning }) * 100).toFixed(2)}%`],
          ['CPR from pool month 28 on', `${(FI.psa({ speed: v.psa, month: 28, seasoning: POOL.seasoning }) * 100).toFixed(2)}%`],
          ['Principal returned in year 1', `$${usd(y1)}`],
          ['Balance after 5 years', `$${usd(p.rows[59].end)}`],
          ['Sequential tranche WALs (A, B, C)', seq.map((t) => `${t.wal.toFixed(2)}`).join(', ') + ' years'],
        ],
        note: v.psa > 100 ? 'Faster than the benchmark: principal comes back early (contraction), as when mortgage rates have fallen and borrowers refinance.' : v.psa < 100 ? 'Slower than the benchmark: principal stays out longer (extension), as when mortgage rates have risen and few borrowers move or refinance.' : 'The benchmark speed: CPR rises from 0.6% to 6% by pool month 28.',
        chart: { kind: 'line', x: { label: 'Years from now', values: yearEnds },
          series: [{ name: `${v.psa}% PSA ($m)`, values: yearEnds.map((y) => Math.round(balAt(p.rows, y) / 1e5) / 10) }, { name: '100% PSA ($m)', values: yearEnds.map((y) => Math.round(balAt(base.rows, y) / 1e5) / 10) }],
          y: { label: 'Pool balance ($m)', format: 'num' } },
      };
    },
  },
  'se-waterfall': {
    type: 'formula', title: 'Pool losses down the waterfall',
    intro: `Credit tranches (fictional): Senior $${mn(CT[0].size, 0)}m, Mezzanine $${mn(CT[1].size, 0)}m, Equity $${mn(CT[2].size, 0)}m. Losses hit the equity tranche first.`,
    inputs: [
      { id: 'loss', label: 'Pool loss (% of the pool)', min: 0, max: 30, step: 0.5, value: 8, fmt: 'pct' },
    ],
    compute: (v) => {
      const w = FI.waterfall(v.loss / 100 * POOL.balance, CT);
      const hit = w.tranches.filter((t) => t.loss > 0).map((t) => t.name);
      return {
        headline: { label: 'Pool loss', value: `$${mn(v.loss / 100 * POOL.balance)} million` },
        rows: w.tranches.map((t) => [`${t.name} (${(t.attach * 100).toFixed(0)}–${(t.detach * 100).toFixed(0)}%)`, `−$${mn(t.loss, 2)}m, ${(t.lossShare * 100).toFixed(1)}% of the tranche`]),
        note: !hit.length ? 'No losses: every tranche is repaid in full.' : w.tranches[0].loss > 0 ? 'Losses have passed the senior tranche’s 15% attachment point: the subordination is used up.' : `Only ${hit.join(' and ')} ${hit.length > 1 ? 'are' : 'is'} hit; the senior tranche is protected by the $${mn(CT[1].size + CT[2].size, 0)}m beneath it.`,
        chart: { kind: 'bar', x: { label: 'Tranche', values: w.tranches.map((t) => t.name) },
          series: [{ name: 'Loss (% of tranche)', values: w.tranches.map((t) => Math.round(t.lossShare * 1000) / 10) }],
          y: { label: '% of tranche lost', format: 'num' } },
      };
    },
  },
};

export const guided = [
  {
    id: 'f09-se-g1', type: 'steps', kind: 'numerical',
    prompt: 'A pool of mortgages is 10 months old and prepays at 150% PSA.',
    steps: [
      { id: 'f09-se-g1a', type: 'num', kind: 'numerical', prompt: 'What is its CPR this month (%)?', answer: 3, check: () => 1.5 * 0.06 * 10 / 30 * 100, unit: '%', places: 2, tol: 0.001, wrong: [{ value: 2, say: 'That is 100% PSA. At 150% PSA, multiply by 1.5.' }], hints: ['100% PSA at age 10 is 10 × 0.2% = 2% CPR.', 'Multiply by 1.5.'] },
      { id: 'f09-se-g1b', type: 'num', kind: 'numerical', prompt: 'What is its SMM (%, 4 decimals)?', answer: 0.2535, check: () => (1 - (1 - 0.03) ** (1 / 12)) * 100, unit: '%', places: 4, tol: 0.0001, wrong: [{ value: 0.25, say: 'CPR ÷ 12 ignores compounding. Use 1 − (1 − CPR)^(1/12).' }], hints: ['SMM = 1 − (1 − CPR)^(1/12).', '1 − 0.97^(1/12).'] },
      { id: 'f09-se-g1c', type: 'num', kind: 'numerical', prompt: 'The pool’s balance is $50,000,000 and scheduled principal this month is $45,000. How much is prepaid ($)?', answer: Math.round((1 - 0.97 ** (1 / 12)) * (50e6 - 45000)), check: () => (1 - 0.97 ** (1 / 12)) * (50e6 - 45000), unit: '$', places: 0, tol: 1, wrong: [{ value: Math.round((1 - 0.97 ** (1 / 12)) * 50e6), say: 'Take out the scheduled principal first: SMM applies to the balance left after it.' }], hints: ['Prepaid = SMM × (balance − scheduled principal).'] },
    ],
    solution: `CPR = 1.5 × 2% = 3%. SMM = 1 − 0.97<sup>1/12</sup> = 0.2535%. Prepaid = 0.2535% × ($50,000,000 − $45,000) = $${usd((1 - 0.97 ** (1 / 12)) * (50e6 - 45000))}.`,
  },
  {
    id: 'f09-se-g2', type: 'num', kind: 'numerical',
    prompt: 'A pass-through pool has $80,000,000 outstanding at the start of a month. Its loans pay 6.75% and investors receive 6.25%. How much interest do investors receive this month ($)?',
    answer: 416666.67, check: () => 80e6 * 0.0625 / 12, unit: '$', places: 2, tol: 0.01,
    wrong: [{ value: 450000, say: 'That is the borrowers’ interest at 6.75%. Investors receive the net coupon, after the servicing fee.' }, { value: 33333.33, say: 'That is the servicing fee (0.50% ÷ 12), which the servicer keeps.' }],
    hints: ['Investors get the net coupon ÷ 12 on the starting balance.', '80,000,000 × 6.25% ÷ 12.'],
    solution: '$80,000,000 × 6.25% ÷ 12 = $416,666.67. The servicer keeps $80,000,000 × 0.50% ÷ 12 = $33,333.33.',
  },
  {
    id: 'f09-se-g3', type: 'num', kind: 'numerical',
    prompt: 'A small security repays $40 of principal at the end of year 1, $35 at the end of year 2 and $25 at the end of year 3. What is its weighted average life (years)?',
    answer: 1.85, check: () => (1 * 40 + 2 * 35 + 3 * 25) / 100, unit: 'years', places: 2, tol: 0.001,
    wrong: [{ value: 2, say: 'That is a simple average of the dates. Weight each date by the principal repaid then.' }, { value: 3, say: 'That is the final maturity. WAL averages the repayment dates.' }],
    hints: ['WAL = Σ (time × principal) ÷ Σ principal.', '(1 × 40 + 2 × 35 + 3 × 25) ÷ 100.'],
    solution: '(40 + 70 + 75) ÷ 100 = 1.85 years.',
  },
  {
    id: 'f09-se-g4', type: 'mc', kind: 'conceptual',
    prompt: 'Mortgage rates fall by two percentage points. What happens to a fixed-rate pass-through’s investors?',
    options: ['Prepayments speed up, returning principal just when it can only be reinvested at lower rates', 'Prepayments slow down, so the investors’ above-market coupon lasts longer than they had expected', 'Nothing changes, because the borrowers’ mortgage rates are fixed for 30 years', 'Defaults rise sharply, because borrowers can no longer afford their payments'],
    answer: 0,
    feedback: { 1: 'That happens when rates rise (extension risk).', 2: 'The rate is fixed, but borrowers can repay and refinance at the lower rate at any time.', 3: 'Lower rates make payments easier, not harder; the main effect is refinancing.' },
    hints: ['What can a borrower with a 6.5% loan do when new loans cost 4.5%?'],
    solution: 'Borrowers refinance, so prepayments rise: contraction risk. Investors get par back and must reinvest at the new, lower rates, which is why the security’s price rises less than an option-free bond’s.',
  },
];

export const independent = [
  {
    id: 'f09-se-i1', type: 'num', kind: 'numerical',
    prompt: 'A pool’s loans are 40 months old. What CPR does 250% PSA imply (%)?',
    answer: 15, check: () => 2.5 * 0.06 * Math.min(1, 40 / 30) * 100, unit: '%', places: 2, tol: 0.001,
    wrong: [{ value: 20, say: 'The ramp stops at month 30: from then on 100% PSA is 6% CPR, not 40 × 0.2%.' }, { value: 6, say: 'That is 100% PSA. Multiply by 2.5.' }],
    solution: 'At 40 months the loans are past the ramp, so 100% PSA = 6% CPR; 250% PSA = 2.5 × 6% = 15% CPR.',
  },
  {
    id: 'f09-se-i2', type: 'num', kind: 'numerical',
    prompt: 'A pool prepays 1% of its balance (after scheduled principal) every month. What CPR is that (%)?',
    answer: 11.36, check: () => (1 - 0.99 ** 12) * 100, unit: '%', places: 2, tol: 0.01,
    wrong: [{ value: 12, say: '12 × 1% ignores that each month’s 1% is taken from a smaller balance. CPR = 1 − (1 − SMM)^12.' }],
    solution: 'CPR = 1 − (1 − 0.01)<sup>12</sup> = 1 − 0.8864 = 11.36%.',
  },
  {
    id: 'f09-se-i3', type: 'num', kind: 'numerical',
    prompt: 'A $500 million pool of car loans has three credit tranches: senior $400m, mezzanine $75m and equity $25m. If the pool loses 9%, what share of the mezzanine tranche is lost (%)?',
    answer: 26.67, check: () => (0.09 * 500 - 25) / 75 * 100, unit: '%', places: 2, tol: 0.01,
    wrong: [{ value: 60, say: 'That charges the whole $45m pool loss to the mezzanine. The equity tranche absorbs the first $25m, leaving $20m for the mezzanine.' }, { value: 9, say: 'Losses are not shared pro rata: equity absorbs the first $25m.' }],
    solution: 'Pool loss: 9% × $500m = $45m. Equity absorbs $25m; the mezzanine loses $20m, or $20m ÷ $75m = 26.67%. The senior tranche (attachment 20%) loses nothing.',
  },
  {
    id: 'f09-se-i4', type: 'classify', kind: 'conceptual',
    prompt: 'Is each event an example of contraction risk, extension risk, or credit risk for a mortgage security’s investor?',
    items: ['Mortgage rates fall and borrowers refinance in large numbers', 'Mortgage rates rise and borrowers stop moving house', 'House prices fall and many borrowers default in a private-label pool', 'A tranche bought for a five-year horizon is still outstanding after nine years'],
    categories: ['Contraction risk', 'Extension risk', 'Credit risk'],
    answer: [0, 1, 2, 1],
    solution: 'Refinancing returns principal early (contraction); fewer moves keep principal out longer (extension), as does a tranche lasting beyond its expected life; defaults without a guarantee are credit risk.',
  },
  {
    id: 'f09-se-i5', type: 'mc', kind: 'applied',
    prompt: `Coastline’s sequential tranche C has a WAL of about 24 years at 100% PSA but about 13 at 300% PSA (fictional). Which buyer is most exposed to that change?`,
    options: ['A life insurer holding C to match pension payments due in 20 to 25 years', 'A money-market fund that holds only securities maturing within a year', 'A regional bank that bought tranche A to match its five-year deposits', 'Coastline’s servicing department, which is paid a fee on the pool’s balance'],
    answer: 0,
    feedback: { 1: 'A money-market fund would not hold a long mortgage tranche at all.', 2: 'The bank holds A, whose risk is extension, not C’s contraction.', 3: 'Faster prepayment does shrink the servicer’s fee, but the question is about C’s holders.' },
    solution: 'At 300% PSA the insurer gets C’s principal back a decade early, when rates have fallen, and must reinvest it at lower yields to meet the same pension payments: contraction risk.',
  },
];

export const check = [
  {
    id: 'f09-se-k1', type: 'mc', kind: 'conceptual',
    prompt: 'Why are securitised loans sold to a separate special purpose vehicle rather than kept by the lender with securities issued against them?',
    options: ['So the loans’ payments go to investors even if the lender itself fails', 'So the lender can keep the loans, and the capital held against them, on its own balance sheet', 'So borrowers’ interest rates can be lowered to the investors’ coupon once the deal closes', 'So the loans no longer need to be collected or serviced'],
    answer: 0,
    feedback: { 1: 'The point is the opposite: the loans leave the lender’s balance sheet.', 2: 'Borrowers keep their rates; investors receive a net coupon below them.', 3: 'A servicer still collects the payments, for a fee.' },
    solution: 'The SPV owns the loans, so investors depend on the loans’ payments, not on the lender’s solvency, and the lender’s creditors have no claim on them.',
  },
  {
    id: 'f09-se-k2', type: 'num', kind: 'numerical',
    prompt: 'A pool’s loans are 12 months old. At 200% PSA, what is the SMM (%, 4 decimals)?',
    answer: 0.4091, check: () => (1 - (1 - 2 * 0.06 * 12 / 30) ** (1 / 12)) * 100, unit: '%', places: 4, tol: 0.0001,
    wrong: [{ value: 0.4, say: 'CPR ÷ 12 (4.8% ÷ 12) ignores compounding. Use 1 − (1 − CPR)^(1/12).' }, { value: 0.2022, say: 'That is 100% PSA. At 200% PSA the CPR is 4.8%.' }],
    solution: 'CPR = 2 × 12 × 0.2% = 4.8%. SMM = 1 − 0.952<sup>1/12</sup> = 0.4091%.',
  },
  {
    id: 'f09-se-k3', type: 'num', kind: 'numerical',
    prompt: 'A pool of $200 million has an equity tranche of $10m, a mezzanine of $20m and a senior tranche of $170m. What is the senior tranche’s attachment point (%)?',
    answer: 15, check: () => (10 + 20) / 200 * 100, unit: '%', places: 2, tol: 0.001,
    wrong: [{ value: 5, say: 'That is the mezzanine’s attachment point (the equity tranche alone).' }, { value: 85, say: 'That is the senior tranche’s share of the pool. It attaches when losses exceed everything beneath it.' }],
    solution: 'The senior tranche starts losing once losses exceed the $30m beneath it: $30m ÷ $200m = 15%.',
  },
  {
    id: 'f09-se-k4', type: 'num', kind: 'numerical',
    prompt: 'In the same $200 million pool (equity $10m, mezzanine $20m, senior $170m), the pool loses 18%. How much does the senior tranche lose ($ millions)?',
    answer: 6, check: () => 0.18 * 200 - 30, unit: '$m', places: 2, tol: 0.001,
    wrong: [{ value: 36, say: 'That is the whole pool loss; the junior tranches absorb the first $30m.' }, { value: 30.6, say: 'Losses are not shared pro rata. The senior tranche loses only what is left after the $30m beneath it.' }],
    solution: 'Pool loss $36m; equity and mezzanine absorb $30m; the senior tranche loses $6m (3.5% of $170m).',
  },
  {
    id: 'f09-se-k5', type: 'mc', kind: 'applied',
    prompt: 'A bond fund is offered a highly rated senior tranche of a private-label mortgage pool, protected by 15% subordination. What should worry it most?',
    options: ['That defaults could be strongly correlated, making losses above 15% likelier than assumed', 'That the pool’s borrowers will make their scheduled payments on time every month', 'That the servicer will collect a fee on the outstanding balance of the loans each month', 'That the tranche’s rating was assigned by a credit rating agency registered with the SEC'],
    answer: 0,
    feedback: { 1: 'On-time payment is what the fund wants.', 2: 'The fee is part of every pass-through and is in the net coupon.', 3: 'Registration is normal; the question is whether the rating’s assumptions are right.' },
    solution: 'Subordination protects the senior tranche only against losses below 15%. Correlated defaults, as when house prices fell everywhere in 2007–09, make large losses far likelier than independent ones would.',
  },
  {
    id: 'f09-se-k6', type: 'mc', kind: 'conceptual',
    prompt: 'Why does a fixed-rate mortgage pass-through have negative convexity at today’s rates?',
    options: ['Borrowers’ option to prepay caps its price gains when rates fall and lengthens it when rates rise', 'Its coupon resets every month to the current mortgage rate, so its price barely moves', 'Its cash flows are fixed in advance, so its convexity is the same as a government bond’s of equal maturity', 'The servicing fee falls as the pool’s balance falls, so investors receive more'],
    answer: 0,
    feedback: { 1: 'A fixed-rate pass-through’s coupon does not reset.', 2: 'Its cash flows are not fixed: prepayments change with rates.', 3: 'The fee is paid before investors’ cash; it does not shape the price–yield curve.' },
    solution: 'When rates fall, borrowers refinance and repay at par, limiting the price rise; when they rise, prepayments slow and the security lengthens, deepening the fall. The price–yield curve bends the wrong way.',
  },
];
