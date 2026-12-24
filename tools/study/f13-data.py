"""Generate assets/js/data/study/f13/data.js: the simulated market, insurance and account data F13 Financial Markets,
Institutions and Ethics uses.

EVERYTHING HERE IS SIMULATED, AND MOST SEEDS WERE SEARCHED FOR. Each dataset has its own generator and seed. Only
FUND_LUCK uses the first seed tried. The other seeds were picked, by trying many, so that the sample shows its point
clearly. The data therefore illustrates a method; it is never evidence that an effect exists or of how often it occurs.
Every lesson page that shows a searched dataset says so.

HARBOURLINE_DAYS — Harbourline Roasters (F00's fictional listed roaster), trading days -130 to +10 around 6 May 2031
  (day 0): [date, day, market return, stock return].
  market ~ N(0.03%, 0.9%); stock = 0.9 x market + N(0, 1.2%). Planted: day 0 has a market return of -0.60% and an
  abnormal return of 3.09% (the $1.80 the case predicts on $58.24) with no noise; days -10 to -1 drift by +0.21% a day.
  Seed searched so that the 21-day abnormal return is significant with a fitted market model and not with the simple
  stock-minus-market benchmark (the joint-hypothesis problem), with little drift after day 0.
CLAIM_POOLS — average loss per policy in 40 simulated years for pools of 25, 100, 400 and 2,500 policies.
  independent: each policy has a 3% chance of a loss; shared: one year in ten is bad for everyone (9%), the others 7%/3,
  so the average chance is still 3%. Loss sizes are gamma with mean $32,500 and shape 4 (sd half the mean).
  Seed searched so that every pool's standard deviation is within about 10% of its theoretical value.
ACCOUNTS — 240 brokerage accounts over a year: [turnover, gross return, net return, realised gains, paper gains,
  realised losses, paper losses]. Turnover is lognormal (median 0.6, capped at 4); gross return is N(6.5%, 5%) and does
  not depend on turnover; net = gross - 1.2% x turnover. A gain is realised with probability 15%, a loss with 10%.
  Seed searched so that gross returns differ by under 0.8 points across turnover fifths, net returns fall fifth by
  fifth, and the ratio of gains to losses realised is between 1.4 and 1.6.
FUND_LUCK — 1,000 funds with no skill over ten years: yearly excess return N(-0.8%, 5%). Stored as summaries only.
SANDERLING_DAYS (PROJECT ONLY; lessons must not use it) — Sanderling Bancorp and a bank index, trading days -140 to +10
  around 8 April 2031. index ~ N(0.03%, 1.1%); stock = 1.1 x index + N(0, 1.6%). Planted: 17 March 2031 (day -16, the
  Monday after Gull Rock failed) index -3.10%, abnormal -3.1%; day 0 index -1.20%, abnormal -22.5%; day +1 -2.0%.
  Seed searched for a fitted beta near 1.1 and little drift before day 0 or after day +1.

Returns are rounded to 0.01%. Weekends and the US market holidays in HOLIDAYS are skipped.
NumPy PCG64, fixed seeds: the file rebuilds exactly.
Run:  python3 tools/study/f13-data.py
"""
from pathlib import Path
import datetime as dt
import json
import math
import numpy as np

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'assets/js/data/study/f13/data.js'
SEEDS = {'harbourline': 20312253, 'pools': 20310423, 'accounts': 20300187, 'funds': 20211231, 'sanderling': 20310447}
HOLIDAYS = {'2030-11-28', '2030-12-25', '2031-01-01', '2031-01-20', '2031-02-17', '2031-04-11', '2031-05-26'}
J = lambda x: json.dumps(x, separators=(',', ':'))


def trading_days(event, back, ahead):
    """`back` trading days before the event, the event, and `ahead` after it."""
    def walk(step, count):
        d, days = event, []
        while len(days) < count:
            d += dt.timedelta(step)
            if d.weekday() < 5 and d.isoformat() not in HOLIDAYS:
                days.append(d)
        return days
    return walk(-1, back)[::-1] + [event] + walk(1, ahead)


def price_series(seed, event, first, beta, market_sd, noise_sd, planted, market_fixed):
    """Rows [date, day, market, stock]. planted: {day: (abnormal return, keep the noise?)}."""
    rng = np.random.default_rng(seed)
    n = -first + 11
    market = rng.normal(0.0003, market_sd, n)
    noise = rng.normal(0, noise_sd, n)
    for day, value in market_fixed.items():
        market[day - first] = value
    for day, (value, keep) in planted.items():
        noise[day - first] = value + (noise[day - first] if keep else 0)
    market = np.round(market, 4)
    stock = np.round(beta * market + noise, 4)
    return [[d.isoformat(), k + first, float(m), float(s)]
            for k, (d, m, s) in enumerate(zip(trading_days(event, -first, 10), market, stock))]


harbourline = price_series(SEEDS['harbourline'], dt.date(2031, 5, 6), -130, 0.9, 0.009, 0.012,
                           {**{k: (0.0021, True) for k in range(-10, 0)}, 0: (0.0309, False)}, {0: -0.006})
sanderling = price_series(SEEDS['sanderling'], dt.date(2031, 4, 8), -140, 1.1, 0.011, 0.016,
                          {0: (-0.225, False), -16: (-0.031, False), 1: (-0.02, True)}, {0: -0.012, -16: -0.031})

# ---------------------------------------------------------------- insurance pools
SIZES = [25, 100, 400, 2500]
rng = np.random.default_rng(SEEDS['pools'])
pools = {}
for kind in ('independent', 'shared'):
    pools[kind] = {}
    for n in SIZES:
        years = []
        for _ in range(40):
            p = 0.03 if kind == 'independent' else (0.09 if rng.random() < 0.1 else 0.07 / 3)
            claims = rng.binomial(n, p)
            years.append(int(round(rng.gamma(4, 32500 / 4, claims).sum() / n)) if claims else 0)
        pools[kind][str(n)] = years

# ---------------------------------------------------------------- brokerage accounts
rng = np.random.default_rng(SEEDS['accounts'])
A = 240
turnover = np.minimum(np.exp(rng.normal(math.log(0.6), 0.9, A)), 4).round(2)
gross = 0.065 + rng.normal(0, 0.05, A)
net = gross - 0.012 * turnover
gains, losses = rng.integers(8, 32, A), rng.integers(8, 32, A)
sold_gains, sold_losses = rng.binomial(gains, 0.15), rng.binomial(losses, 0.10)
accounts = [[float(t), round(float(g), 4), round(float(x), 4), int(sg), int(g_ - sg), int(sl), int(l_ - sl)]
            for t, g, x, sg, g_, sl, l_ in zip(turnover, gross, net, sold_gains, gains, sold_losses, losses)]

# ---------------------------------------------------------------- funds without skill
rng = np.random.default_rng(SEEDS['funds'])
excess = rng.normal(-0.008, 0.05, (1000, 10)).round(4)
years_beaten = np.bincount((excess > 0).sum(axis=1), minlength=11).tolist()
first, second = excess[:, :5].mean(axis=1), excess[:, 5:].mean(axis=1)
fifth = lambda v: np.argsort(np.argsort(-v, kind='stable'), kind='stable') // 200      # 0 = top fifth
f1, f2 = fifth(first), fifth(second)
funds = {'funds': 1000, 'years': 10, 'meanExcess': -0.008, 'sdExcess': 0.05, 'yearsBeaten': years_beaten,
         'transition': [[int(((f1 == i) & (f2 == j)).sum()) for j in range(5)] for i in range(5)],
         'meanFirst': [round(float(first[f1 == i].mean()), 5) for i in range(5)],
         'meanSecond': [round(float(second[f1 == i].mean()), 5) for i in range(5)]}

# the planted facts must survive (tests/f13.test.mjs checks the published results)
assert harbourline[130][:3] == ['2031-05-06', 0, -0.006] and harbourline[130][3] == 0.0255
assert sanderling[124][0] == '2031-03-17' and sanderling[140][0] == '2031-04-08'
assert years_beaten == [4, 22, 85, 195, 250, 222, 145, 59, 13, 5, 0]

OUT.parent.mkdir(parents=True, exist_ok=True)
OUT.write_text(f"""// data.js — generated by tools/study/f13-data.py (do not edit by hand). EVERYTHING HERE IS SIMULATED, for F13 Financial
// Markets, Institutions and Ethics. SEEDS WERE SEARCHED: every dataset except FUND_LUCK uses a seed picked from many
// because its sample shows the point clearly. The data illustrates a method and is never evidence that an effect
// exists or how often it occurs; every page that shows a searched dataset must say so. The generator's docstring gives
// the process and the search rule for each; f13/case.js describes them and tests/f13.test.mjs checks the results.

/** The seeds, and which of them were searched for. */
export const SEEDS = {J(SEEDS)};
export const SEARCHED = {J([k for k in SEEDS if k != 'funds'])};

/** Harbourline Roasters around its news of 6 May 2031 (day 0): one row per trading day. Returns as decimals. */
export const HARBOURLINE_DAY_COLUMNS = {J(['date', 'day', 'market', 'stock'])};
export const HARBOURLINE_DAYS = {J(harbourline)};

/** Average loss per policy ($) in 40 simulated years, by pool size: independent losses, and with a shared bad year. */
export const CLAIM_POOLS = {J({'years': 40, 'sizes': SIZES, **pools})};

/** 240 brokerage accounts over one year. Counts are positions: sold at a gain, held at a gain, sold at a loss, held at a loss. */
export const ACCOUNT_COLUMNS = {J(['turnover', 'gross', 'net', 'realisedGains', 'paperGains', 'realisedLosses', 'paperLosses'])};
export const ACCOUNTS = {J(accounts)};

/** 1,000 funds without skill over ten years: how many beat the market in 0…10 years; `transition[i][j]` counts funds in
 *  fifth i (0 = best) in years 1–5 and fifth j in years 6–10; mean yearly excess return of each first-period fifth. */
export const FUND_LUCK = {J(funds)};

// ---- PROJECT ONLY (Sanderling Bancorp): lessons must not use this.
/** Sanderling Bancorp and a bank index around 8 April 2031 (day 0). `market` is the bank index. */
export const SANDERLING_DAY_COLUMNS = {J(['date', 'day', 'market', 'stock'])};
export const SANDERLING_DAYS = {J(sanderling)};
""")
print('wrote', OUT.relative_to(ROOT), OUT.stat().st_size, 'bytes')
