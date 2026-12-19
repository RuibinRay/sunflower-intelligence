"""Generate assets/js/data/study/f11/data.js: the simulated market and fund history F11 Alternative Investments uses.

EVERYTHING HERE IS SIMULATED. It is not real market history. The indexes, the funds and the hedge-fund database are
fictional. The sizes are chosen to look broadly like long-run figures (listed REITs a little riskier than the stock
market and correlated with it; a broad commodity index with low correlation to shares, a link to inflation and a
long-run return not far above bills; appraisal-based property returns with about half the volatility of the true
returns they lag), so that what students compute looks like what they will meet, but every number is invented.

It EXTENDS F06's simulated history (tools/study/f06-data.py → f06/data.js): the first 180 months (January 2013 –
December 2027) of `bills`, `market` and `bonds` are read from f06/data.js and copied exactly; January 2028 – June 2029
(18 months) are simulated the same way (bills easing from 4.0% to 3.85% a year, F09's 3-month benchmark on 30 June
2029; the market's excess return Student t, sd 4.3% a month, with one planted crisis month, October 2028: −11%).

Monthly series, January 2013 – June 2029 (198 months), decimals:
  bills, market, bonds   F06's columns, extended.
  inflation  monthly change in the consumer price index: about 1.8% a year to 2020, a surge in 2021–22, easing after;
             each calendar year 2025–2028 compounds exactly to F09's CPI (300.0, 307.8, 315.1, 322.0, 329.4 on
             2 January 2025…2029).
  reit       the Harbourline Listed REIT Index (total return): bills + 0.10% + 0.75 × market excess + 1.2 × the bond
             index's rate shock + own noise (sd 3.2%).
  commodity  the Harbourline Broad Commodity Index (fully collateralised futures, total return): bills + 0.15% + 0.25 ×
             market excess + 6 × (inflation − 0.22%) + own noise (sd 3.6%).
  saltire, kittiwake, meridian   three hedge funds' GROSS monthly returns (before fees), January 2023 – June 2029,
             null before. Saltire (equity long/short): bills + 0.45% + 0.42 × market excess − 0.05 × bond excess + 0.03
             × commodity excess + noise (sd 1.6%) made mean zero and uncorrelated with the three factors over its 78
             months, so a regression on them gives back exactly those numbers. Kittiwake (merger arbitrage): bills +
             0.45% + 0.12 × market excess + noise (sd 0.7%) + three planted losses (deal breaks in May 2024 and February
             2026, and −5.5% in the October 2028 crisis): negative skew. Meridian (managed futures): bills + 0.60% − 0.05 ×
             market excess + positively skewed noise (sd 3.2%) + gains in the crisis (+6.5% in October, +3.0% in November
             2028).
Quarterly series, 2013 Q1 – 2029 Q2 (66 quarters), compounded from the monthly ones where they use them:
  reTrue     the true (unobserved) return of the Ashgrove Core Property Fund's properties: bills + 0.45% + 0.45 × the
             REIT index's quarterly excess return + noise (sd 3.0%).
  reReported the fund's appraisal-based reported return: reported_t = (1 − 0.6) × true_t + 0.6 × reported_{t−1}
             (smoothing parameter ρ = 0.6, started at the true mean), so Geltner's unsmoothing with ρ = 0.6 gives the
             true series back exactly.
  peTrue, peReported   Northfield's buyout portfolio: true = bills + 0.80% + 1.25 × market excess + noise (sd 4.0%);
             reported (NAV-based) smoothed with ρ = 0.5.
Hedge-fund database (HF_DB): a simulated commercial database as it stands at the end of 2028: 200 funds that chose to
  report to it, live and dead, with yearly net returns 2019–2028. Each fund's yearly return is bills + β × market
  excess + its own alpha (normal, sd 3.5%) + noise (sd 8%); after one to three years of incubation a fund joins only if
  its record beats bills (self-selection), and then backfills its incubation years (flagged by `joined`); after joining
  a fund dies with probability 35% in a year it loses more than 5% and 4% otherwise, and stops reporting. Funds that
  never joined are not in the database.
PROJECT_CALDER_II (project only): Calder Ridge Fund II's reported quarterly returns, 2020 Q3 – 2029 Q2, smoothed from a
  true series (bills + 1.2% + 1.3 × market excess + noise sd 4.5%) with ρ = 0.55.
NumPy PCG64, fixed seed: the file rebuilds exactly.

Run:  python3 tools/study/f11-data.py
"""
from pathlib import Path
import json
import re
import numpy as np

ROOT = Path(__file__).resolve().parents[2]
F06 = ROOT / 'assets/js/data/study/f06/data.js'
OUT = ROOT / 'assets/js/data/study/f11/data.js'
rng = np.random.Generator(np.random.PCG64(20290630))

# ---- F06's 180 months, read exactly as printed
src = F06.read_text()
cols06 = json.loads(re.search(r'RETURN_COLUMNS = (\[.*?\]);', src).group(1))
rows06 = json.loads(re.search(r'RETURNS = (\[.*\]);', src).group(1))
assert len(rows06) == 180
f06 = {c: [r[cols06.index(c)] for r in rows06] for c in ('month', 'bills', 'market', 'bonds')}

N0, NX = 180, 18
N = N0 + NX
months = [f"{2013 + i // 12}-{i % 12 + 1:02d}" for i in range(N)]
assert months[:N0] == f06['month']
mi = {m: i for i, m in enumerate(months)}

# ---- the extension, January 2028 – June 2029
bills_x = np.linspace(0.0400, 0.0385, NX) / 12
def tnoise(sd, n, df=5):
    x = rng.standard_t(df, n)
    return x / np.sqrt(df / (df - 2)) * sd
mex_x = 0.0055 + tnoise(0.043, NX)
i_crisis = mi['2028-10'] - N0
mex_x[i_crisis] = -0.11
mex_x[i_crisis + 1] = 0.04
free = [i for i in range(NX) if i not in (i_crisis, i_crisis + 1)]
mex_x[free] -= (mex_x.mean() - 0.0050) * NX / len(free)          # extension mean excess 0.50% a month
bonds_x = bills_x + 0.0012 + 0.08 * mex_x + rng.normal(0, 0.012, NX)
bonds_x[i_crisis] = bills_x[i_crisis] + 0.015                    # a flight to quality in the crisis month

bills = np.array(f06['bills'] + [round(float(v), 6) for v in bills_x])
market = np.array(f06['market'] + [round(float(v), 6) for v in bills_x + mex_x])
bonds = np.array(f06['bonds'] + [round(float(v), 6) for v in bonds_x])
mkt_ex = market - bills
bond_shock = bonds - bills - 0.0012 - 0.08 * mkt_ex

# ---- inflation
yr = np.array([2013 + i / 12 for i in range(N)])
knots_t = [2013, 2020.0, 2020.5, 2021.0, 2021.8, 2022.5, 2023.3, 2024.5, 2025.0, 2029.5]
knots_a = [1.8, 1.7, 0.6, 2.0, 6.0, 8.5, 4.0, 2.8, 2.6, 2.3]                 # annual %, smooth path
infl = np.interp(yr, knots_t, knots_a) / 100 / 12 + rng.normal(0, 0.0012, N)
CPI = {2025: 300.0, 2026: 307.8, 2027: 315.1, 2028: 322.0, 2029: 329.4}      # F09's index on 2 January
for y in (2025, 2026, 2027, 2028):
    idx = [mi[f'{y}-{k:02d}'] for k in range(1, 13)]
    target = np.log(CPI[y + 1] / CPI[y])
    cur = np.log1p(infl[idx]).sum()
    infl[idx] = np.expm1(np.log1p(infl[idx]) + (target - cur) / 12)
infl = np.round(infl, 6)
for y in (2025, 2026, 2027, 2028):
    idx = [mi[f'{y}-{k:02d}'] for k in range(1, 13)]
    assert abs(np.prod(1 + infl[idx]) - CPI[y + 1] / CPI[y]) < 1e-5

# ---- REITs and commodities
reit = bills + 0.0010 + 0.75 * mkt_ex + 1.2 * bond_shock + tnoise(0.032, N)
commodity = bills + 0.0015 + 0.25 * mkt_ex + 6.0 * (infl - 0.0022) + tnoise(0.036, N)

# ---- hedge funds (gross), January 2023 – June 2029
H0 = mi['2023-01']
H = slice(H0, N)
nH = N - H0
bex, cex = bonds - bills, commodity - bills
X = np.column_stack([np.ones(nH), mkt_ex[H], bex[H], cex[H]])
e = rng.normal(0, 0.016, nH)
e -= X @ np.linalg.lstsq(X, e, rcond=None)[0]                        # mean zero, uncorrelated with the factors
saltire = np.full(N, np.nan)
saltire[H] = bills[H] + 0.0045 + 0.42 * mkt_ex[H] - 0.05 * bex[H] + 0.03 * cex[H] + e
kittiwake = np.full(N, np.nan)
kittiwake[H] = bills[H] + 0.0045 + 0.12 * mkt_ex[H] + rng.normal(0, 0.007, nH)
for m, v in {'2024-05': -0.035, '2026-02': -0.028, '2028-10': -0.055}.items():
    kittiwake[mi[m]] = v
meridian = np.full(N, np.nan)
g = rng.gamma(4.0, 1.0, nH); g = (g - 4.0) / 2.0                     # mean 0, sd 1, skew +1
meridian[H] = bills[H] + 0.0060 - 0.05 * mkt_ex[H] + 0.032 * g
meridian[mi['2028-10']] = 0.065
meridian[mi['2028-11']] = 0.030
saltire, kittiwake, meridian = (np.round(s, 6) for s in (saltire, kittiwake, meridian))
reit, commodity = np.round(reit, 6), np.round(commodity, 6)

# ---- quarterly
NQ = N // 3
quarters = [f"{2013 + q // 4}-Q{q % 4 + 1}" for q in range(NQ)]
qc = lambda r: np.array([np.prod(1 + r[3 * q:3 * q + 3]) - 1 for q in range(NQ)])
bills_q, market_q, reit_q = qc(bills), qc(market), qc(reit)
def smooth(true, rho):
    rep = np.empty_like(true); prev = true.mean()
    for t, v in enumerate(true):
        prev = (1 - rho) * v + rho * prev; rep[t] = prev
    return rep
re_true = np.round(bills_q + 0.0045 + 0.45 * (reit_q - bills_q) + rng.normal(0, 0.030, NQ), 6)
pe_true = np.round(bills_q + 0.0080 + 1.25 * (market_q - bills_q) + rng.normal(0, 0.040, NQ), 6)
RHO_RE, RHO_PE = 0.6, 0.5
re_rep = np.round(smooth(re_true, RHO_RE), 6)
pe_rep = np.round(smooth(pe_true, RHO_PE), 6)
# rounding to 6 places: unsmoothing the printed reported series gives the true one to within ~1e-5
unsm = lambda rep, rho: (rep[1:] - rho * rep[:-1]) / (1 - rho)
assert np.max(np.abs(unsm(re_rep, RHO_RE) - re_true[1:])) < 5e-6 / (1 - RHO_RE) * 2

# project: Calder Ridge Fund II, 2020 Q3 – 2029 Q2
q0 = quarters.index('2020-Q3')
cal_true = bills_q[q0:] + 0.012 + 1.3 * (market_q[q0:] - bills_q[q0:]) + rng.normal(0, 0.045, NQ - q0)
cal_rep = np.round(smooth(cal_true, 0.55), 6)

# ---- hedge-fund database
YEARS = list(range(2015, 2029))
mon_y = lambda r, y: np.prod(1 + r[mi[f'{y}-01']:mi[f'{y}-12'] + 1]) - 1
bills_y = {y: mon_y(bills, y) for y in YEARS}
mex_y = {y: mon_y(market, y) - bills_y[y] for y in YEARS}
STRATS = [('Equity long/short', 0.45), ('Event driven', 0.25), ('Global macro', 0.10), ('Managed futures', 0.0), ('Relative value', 0.10)]
db = []
cand = 0
while len(db) < 200:
    cand += 1
    s, beta = STRATS[rng.integers(len(STRATS))]
    inc = int(rng.integers(2015, 2027))
    alpha = rng.normal(0, 0.035)
    rets = {}
    for y in range(inc, 2029):
        rets[y] = bills_y[y] + beta * mex_y[y] + alpha + rng.normal(0, 0.08)
    k = int(rng.integers(1, 4))
    join = inc + k
    if join > 2028:
        continue
    incub = [rets[y] for y in range(inc, join)]
    if np.prod([1 + r for r in incub]) < np.prod([1 + bills_y[y] for y in range(inc, join)]):
        continue                                                     # a poor incubation record: never reports
    last = None
    for y in range(join, 2029):
        p = 0.35 if rets[y] < -0.05 else 0.04
        if rng.random() < p:
            last = y; break
    end = last if last else 2028
    row = [None if (y < inc or y > end) else round(float(rets[y]), 4) for y in range(2019, 2029)]
    if all(v is None for v in row):
        continue
    db.append([f'HF{len(db) + 1:03d}', s, inc, join, last, row])

# ---- summary printed for the record
ann = lambda r: (np.nanmean(r) * 12, np.nanstd(r, ddof=1) * np.sqrt(12))
for name, r in [('market', market), ('bonds', bonds), ('reit', reit), ('commodity', commodity), ('saltire', saltire[H]), ('kittiwake', kittiwake[H]), ('meridian', meridian[H])]:
    m, s = ann(r); print(f'{name:10s} mean {m:6.2%} vol {s:6.2%}')
print('corr market–reit', np.corrcoef(market, reit)[0, 1].round(2), 'market–commodity', np.corrcoef(market, commodity)[0, 1].round(2), 'commodity–inflation', np.corrcoef(commodity, infl)[0, 1].round(2))
sdq = lambda r: np.std(r, ddof=1) * 2
print('RE true vol', sdq(re_true).round(4), 'reported', sdq(re_rep).round(4), ' PE true', sdq(pe_true).round(4), 'reported', sdq(pe_rep).round(4))
live = [f for f in db if f[4] is None]
print('database', len(db), 'live', len(live), 'dead', len(db) - len(live), 'candidates', cand)

# ---- write
J = lambda x: json.dumps(x, separators=(',', ':'))
nn = lambda a: [None if np.isnan(v) else float(v) for v in a]
cols = ['month', 'bills', 'market', 'bonds', 'inflation', 'reit', 'commodity', 'saltire', 'kittiwake', 'meridian']
mrows = [[months[i], float(bills[i]), float(market[i]), float(bonds[i]), float(infl[i]), float(reit[i]), float(commodity[i]),
          *[None if np.isnan(s[i]) else float(s[i]) for s in (saltire, kittiwake, meridian)]] for i in range(N)]
qcols = ['quarter', 'reTrue', 'reReported', 'peTrue', 'peReported']
qrows = [[quarters[q], float(re_true[q]), float(re_rep[q]), float(pe_true[q]), float(pe_rep[q])] for q in range(NQ)]
OUT.parent.mkdir(parents=True, exist_ok=True)
OUT.write_text(f"""// data.js — generated by tools/study/f11-data.py (do not edit by hand). SIMULATED returns for F11 Alternative
// Investments: monthly, January 2013 – June 2029 (the first 180 months of bills, market and bonds are F06's data.js
// exactly); quarterly property and buyout returns, true and reported (smoothed with ρ = 0.6 and 0.5); a simulated
// hedge-fund database. Not real market history: every index, fund and database is fictional. See the generator's
// docstring for how each column is made; f11/case.js describes them and checks the planted facts.

/** Monthly total returns as decimals (0.012 = 1.2%); bills is the one-month risk-free return; inflation is the
 *  monthly change in the consumer price index; the three hedge funds are GROSS of fees and null before 2023. */
export const MONTHLY_COLUMNS = {J(cols)};
export const MONTHLY = {J(mrows)};
/** Quarterly returns: the Ashgrove Core Property Fund's true and appraisal-based reported returns, and Northfield's
 *  buyout portfolio's true and NAV-based reported returns. */
export const QUARTERLY_COLUMNS = {J(qcols)};
export const QUARTERLY = {J(qrows)};
export const SMOOTHING = {J({'re': RHO_RE, 'pe': RHO_PE})};
/** The simulated hedge-fund database at the end of 2028: [id, strategy, inception year, year it joined the database
 *  (earlier years are backfilled), last year reported (null: still reporting), net returns 2019–2028 (null: none)]. */
export const HF_DB_YEARS = {J(list(range(2019, 2029)))};
export const HF_DB = {J(db)};

// ---- PROJECT ONLY (Calder Ridge Fund III): lessons must not use this.
/** Calder Ridge Fund II's reported quarterly net returns, 2020 Q3 – 2029 Q2 (NAV-based, smoothed). */
export const PROJECT_CALDER_II = {J({'quarters': quarters[q0:], 'reported': [float(v) for v in cal_rep]})};
""")
print('wrote', OUT.relative_to(ROOT), OUT.stat().st_size, 'bytes')
