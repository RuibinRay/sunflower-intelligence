"""Generate assets/js/data/study/f12/data.js: the simulated monthly cost data F12 Managerial Accounting uses.

EVERYTHING HERE IS SIMULATED. The cafés' monthly figures are invented to look like a small café's books, with a known
cost structure plus noise, so that the cost-behaviour lesson's estimates land near (not on) the truth:

CAFE_MONTHS — January 2028 – December 2029 (24 months) for each of Lantern's two cafés (F03: Harbourside on the
waterfront, Millbrook in the town centre):
  transactions   till transactions in the month: an annual total (Harbourside 24,500 in 2028 and 25,250 in 2029;
                 Millbrook 46,400 and 47,700) spread with a seasonal pattern (Harbourside peaks in summer, Millbrook in
                 December) and 2% noise. B05's 2027 tickets (Harbourside about $5.47, Millbrook about $3.32) are why
                 Millbrook needs almost twice the transactions for similar sales.
  baristaHours   rostered barista hours: 84 hours a month that open and close the café whatever the trade, plus a step
                 cost of 42 hours (a 10-hour-a-week shift) for each 600 transactions at Harbourside or 1,000 at
                 Millbrook, or part, plus up to ±5 hours of swaps and sick cover.
  utilities      electricity, water and gas: Harbourside $240 + $0.04 a transaction, Millbrook $300 + $0.025, ± $20.
  operatingCost  the café's operating costs excluding rent (F03's leases, $2,000 a month, are fixed and kept out):
                 ingredients, cups and pastries (Harbourside $1.48 a transaction in 2028 and $1.52 in 2029, Millbrook
                 $0.98 and $1.01) + barista hours × the wage ($19.00 an hour in 2028, $19.60 in 2029) + utilities +
                 other fixed costs (Harbourside $420, Millbrook $480 a month: cleaning, card terminal, repairs) + noise
                 (sd $120). One planted outlier: Millbrook, December 2029, a frozen pipe burst behind the counter
                 (+$1,500 of repairs and spoiled stock) in what is also Millbrook's busiest month, so the high-low
                 method (which uses the busiest and quietest months) is pulled by it and least squares much less.

PROJECT_WORKSHOP_MONTHS (PROJECT ONLY; lessons must not use it) — January 2029 – December 2030 for Brightwater Bike
Repair's workshop (the F12 project): billable mechanic hours (2,950 in 2029 and 3,480 in 2030, a strong summer season
and 3% noise) and workshop overhead (2029: $2,050 a month + $4.60 a billable hour; 2030: $2,150 + $4.60; noise sd $90).

NumPy PCG64, fixed seed: the file rebuilds exactly.
Run:  python3 tools/study/f12-data.py
"""
from pathlib import Path
import json
import numpy as np

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'assets/js/data/study/f12/data.js'
rng = np.random.default_rng(20291012)
J = lambda x: json.dumps(x, separators=(',', ':'))

months = [f'{y}-{m:02d}' for y in (2028, 2029) for m in range(1, 13)]
SEASON = {
    'Harbourside': [0.82, 0.80, 0.90, 0.98, 1.06, 1.16, 1.24, 1.22, 1.08, 0.96, 0.88, 0.90],
    'Millbrook': [0.92, 0.91, 1.00, 0.99, 1.02, 0.98, 0.89, 0.88, 1.03, 1.05, 1.10, 1.23],
}
ANNUAL = {'Harbourside': {2028: 24_500, 2029: 25_250}, 'Millbrook': {2028: 46_400, 2029: 47_700}}
VAR = {'Harbourside': {2028: 1.48, 2029: 1.52}, 'Millbrook': {2028: 0.98, 2029: 1.01}}
BAND = {'Harbourside': 600, 'Millbrook': 1_000}
BASE_HOURS = 84
UTIL = {'Harbourside': (240, 0.04), 'Millbrook': (300, 0.025)}
OTHER = {'Harbourside': 420, 'Millbrook': 480}
WAGE = {2028: 19.00, 2029: 19.60}
PIPE = ('Millbrook', '2029-12', 1_500)

rows = []
for cafe in ('Harbourside', 'Millbrook'):
    for i, m in enumerate(months):
        y = int(m[:4]); s = SEASON[cafe][i % 12]
        tx = int(round(ANNUAL[cafe][y] / 12 * s * (1 + rng.normal(0, 0.02))))
        hours = int(round(BASE_HOURS + 42 * int(np.ceil(tx / BAND[cafe])) + rng.uniform(-5, 5)))
        a, b = UTIL[cafe]
        util = int(round(a + b * tx + rng.normal(0, 20)))
        cost = VAR[cafe][y] * tx + hours * WAGE[y] + util + OTHER[cafe] + rng.normal(0, 120)
        if (cafe, m) == PIPE[:2]: cost += PIPE[2]
        rows.append([m, cafe, tx, hours, util, int(round(cost))])

# the planted outlier must be Millbrook's busiest month (so high-low uses it)
mb = [r for r in rows if r[1] == 'Millbrook']
assert max(mb, key=lambda r: r[2])[0] == PIPE[1], 'the burst-pipe month is not Millbrook’s busiest'

# ---------------------------------------------------------------- PROJECT ONLY: Brightwater's workshop
WS_SEASON = np.array([0.62, 0.66, 0.86, 1.06, 1.20, 1.24, 1.26, 1.20, 1.04, 0.90, 0.70, 0.66]); WS_SEASON = WS_SEASON / WS_SEASON.sum()
ws_months = [f'{y}-{m:02d}' for y in (2029, 2030) for m in range(1, 13)]
WS_HOURS = {2029: 2_950, 2030: 3_480}
WS_FIXED = {2029: 2_050, 2030: 2_150}
ws = []
for i, m in enumerate(ws_months):
    y = int(m[:4])
    h = int(round(WS_HOURS[y] * WS_SEASON[i % 12] * (1 + rng.normal(0, 0.03))))
    ws.append([m, h, int(round(WS_FIXED[y] + 4.60 * h + rng.normal(0, 90)))])

OUT.parent.mkdir(parents=True, exist_ok=True)
OUT.write_text(f"""// data.js — generated by tools/study/f12-data.py (do not edit by hand). SIMULATED monthly figures for F12 Managerial
// Accounting and Control: Lantern's two cafés, January 2028 – December 2029 (transactions, barista hours, utilities and
// operating costs excluding rent), with one planted outlier (Millbrook, December 2029: a burst pipe). Invented to look
// like a small café's books; not real data. See the generator's docstring for the cost structure behind them;
// f12/case.js describes them and checks the planted facts.

/** One row per café and month: [month, café, transactions, barista hours, utilities $, operating cost excluding rent $]. */
export const CAFE_MONTH_COLUMNS = {J(['month', 'cafe', 'transactions', 'baristaHours', 'utilities', 'operatingCost'])};
export const CAFE_MONTHS = {J(rows)};

// ---- PROJECT ONLY (Brightwater's workshop): lessons must not use this.
/** Brightwater Bike Repair's workshop, January 2029 – December 2030: [month, billable mechanic hours, workshop overhead $]. */
export const PROJECT_WORKSHOP_COLUMNS = {J(['month', 'billableHours', 'overhead'])};
export const PROJECT_WORKSHOP_MONTHS = {J(ws)};
""")
print('wrote', OUT.relative_to(ROOT), OUT.stat().st_size, 'bytes')
