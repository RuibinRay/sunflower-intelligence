"""Fixtures for tests/alts.test.mjs: an independent NumPy/SciPy implementation of the F11 alternatives formulas.

This is NOT a translation of assets/js/core/alts.js. It is written from the formulas as stated in the lessons and in
the engine's header (dated IRR on actual/365; Kaplan–Schoar PME; direct alpha; Long–Nickels PME; the four-tier
waterfall; hedge-fund fees with a high-water mark; the Takahashi–Alexander model; Geltner unsmoothing; …), using
different methods where it can: SciPy's brentq for every root, NumPy least squares, scipy.stats for skew and
kurtosis, a closed-form catch-up per tier, and a brute-force search over conversion choices for the exit waterfall.
If the two disagree, one of them misreads a formula.

Run:  python3 tests/make_fixtures_alts.py   (writes tests/fixtures-alts.json)
"""
import json
import itertools
from datetime import date
import numpy as np
from scipy.optimize import brentq
from scipy import stats

out = {}
D = lambda s: date.fromisoformat(s)
yf = lambda a, b: (D(b) - D(a)).days / 365


# ---------------------------------------------------------------- dated IRR and fund metrics
def xnpv(r, flows):
    d0 = min(D(f['date']) for f in flows)
    return sum(f['cf'] / (1 + r) ** ((D(f['date']) - d0).days / 365) for f in flows)

def xirr(flows):
    return brentq(lambda r: xnpv(r, flows), -0.95, 5, xtol=1e-14, maxiter=500)

flowsA = [{'date': '2019-03-31', 'cf': -12.5}, {'date': '2019-09-30', 'cf': -10}, {'date': '2020-06-30', 'cf': -15},
          {'date': '2021-12-31', 'cf': -8}, {'date': '2022-06-30', 'cf': 6}, {'date': '2024-06-30', 'cf': 22},
          {'date': '2025-12-31', 'cf': 18.5}, {'date': '2027-03-31', 'cf': 9}]
navA = {'date': '2029-06-30', 'value': 21.4}
index = {'2019-03-31': 100, '2019-09-30': 104.2, '2020-06-30': 97.5, '2021-12-31': 131.0, '2022-06-30': 112.8,
         '2024-06-30': 138.6, '2025-12-31': 162.3, '2027-03-31': 171.9, '2029-06-30': 196.4}
withnav = flowsA + [{'date': navA['date'], 'cf': navA['value']}]
out['xirr'] = {'in': withnav, 'out': xirr(withnav)}

paid = -sum(f['cf'] for f in flowsA if f['cf'] < 0); dist = sum(f['cf'] for f in flowsA if f['cf'] > 0)
out['fundMultiples'] = {'in': {'flows': flowsA, 'nav': navA['value']},
                        'out': {'paidIn': paid, 'distributed': dist, 'tvpi': (dist + navA['value']) / paid, 'dpi': dist / paid, 'rvpi': navA['value'] / paid}}

IT = index[navA['date']]
fv = [f['cf'] * IT / index[f['date']] for f in flowsA]
ks = (sum(x for x in fv if x > 0) + navA['value']) / -sum(x for x in fv if x < 0)
da = xirr([{'date': f['date'], 'cf': x} for f, x in zip(flowsA, fv)] + [{'date': navA['date'], 'cf': navA['value']}])
ln_nav = -sum(fv)
ln_irr = xirr(flowsA + [{'date': navA['date'], 'cf': ln_nav}])
out['pme'] = {'in': {'flows': flowsA, 'nav': navA, 'index': index},
              'out': {'ks': ks, 'directAlpha': da, 'lnNav': ln_nav, 'lnIrr': ln_irr, 'fundIrr': out['xirr']['out']}}

# time-weighted return from quarterly NAVs
nav = [0, 10.2, 21.0, 22.4, 30.1, 29.0, 33.5, 31.2, 36.0]
con = [0, 10, 10, 0, 6, 0, 0, 0, 0]
dis = [0, 0, 0, 1.5, 0, 2.0, 0, 4.0, 1.0]
rets = [(nav[t] - con[t] + dis[t]) / nav[t - 1] - 1 for t in range(1, len(nav)) if nav[t - 1] > 0]
cum = np.prod([1 + r for r in rets]) - 1
cf = [dis[t] - con[t] for t in range(len(nav))]; cf[-1] += nav[-1]
mwr_q = brentq(lambda r: sum(c / (1 + r) ** t for t, c in enumerate(cf)), -0.5, 1, xtol=1e-15)
out['twr'] = {'in': {'nav': nav, 'contributions': con, 'distributions': dis, 'perYear': 4},
              'out': {'returns': rets, 'cumulative': cum, 'twr': (1 + cum) ** (4 / len(rets)) - 1, 'mwr': (1 + mwr_q) ** 4 - 1}}

# ---------------------------------------------------------------- management fees
inv = [0] * 20 + [80, 80, 75, 75, 70, 70, 60, 60, 50, 50, 40, 40]
offs = [0, 0.1, 0, 0.3, 0, 0, 0.2, 0] + [0] * 24
rows = []
for k in range(32):
    if k < 20: base, r = 100, 0.02
    else: base, r = inv[k], 0.015
    g = r * base / 4
    rows.append(g - min(g, offs[k]))
out['managementFees'] = {'in': {'commitment': 100, 'rate': 0.02, 'investmentPeriod': 5, 'stepDown': {'rate': 0.015, 'basis': 'invested'}, 'invested': inv, 'offsets': offs, 'periods': 32, 'freq': 4},
                         'out': {'fees': rows, 'total': sum(rows)}}

# ---------------------------------------------------------------- the waterfall (closed form, tier by tier)
def wf_euro(C, Dd, pref, cu, carry):
    """C, Dd: lists of (t, amount). Each distribution split tier by tier on cumulative amounts."""
    lp_hist = []; LP = GP = 0.0; tiers = dict(roc=0.0, pref=0.0, cu_gp=0.0, cu_lp=0.0, sp_lp=0.0, sp_gp=0.0)
    for t, amt in sorted(Dd):
        paidC = [(tc, a) for tc, a in C if tc <= t + 1e-12]
        capital = sum(a for _, a in paidC)
        owe_cap = max(0.0, capital - LP)
        accrued = sum(a * (1 + pref) ** (t - tc) for tc, a in paidC) - sum(a * (1 + pref) ** (t - td) for td, a in lp_hist)
        owe_pref = max(0.0, accrued - owe_cap)
        x = min(amt, owe_cap); rem = amt - x; lp_now = x; tiers['roc'] += x
        y = min(rem, owe_pref); rem -= y; lp_now += y; tiers['pref'] += y
        gp_now = 0.0
        if cu > carry and rem > 0:
            # find z so that GP (gp_prev + cu z) = carry × (all profit distributed so far after z)
            # profit so far = LP_prev + lp_now + (1−cu) z + GP_prev + cu z − capital
            Lp = LP + lp_now - capital
            z = (carry * (Lp + GP) - GP) / (cu - carry)
            z = min(rem, max(0.0, z)); rem -= z
            gp_now += cu * z; lp_now += (1 - cu) * z; tiers['cu_gp'] += cu * z; tiers['cu_lp'] += (1 - cu) * z
        gp_now += carry * rem; lp_now += (1 - carry) * rem; tiers['sp_gp'] += carry * rem; tiers['sp_lp'] += (1 - carry) * rem
        LP += lp_now; GP += gp_now; lp_hist.append((t, lp_now))
    return LP, GP, tiers

C1 = [(0, 40), (0.75, 35), (1.5, 25)]
D1 = [(3, 30), (4.25, 70), (5.5, 55), (7, 45)]
lp, gp, tr = wf_euro(C1, D1, 0.08, 1.0, 0.2)
out['waterfall_european'] = {'in': {'contributions': [{'t': t, 'amount': a} for t, a in C1], 'distributions': [{'t': t, 'amount': a} for t, a in D1], 'pref': 0.08, 'catchUp': 1, 'carry': 0.2},
                             'out': {'lp': lp, 'gp': gp, 'tiers': tr}}
lp8, gp8, tr8 = wf_euro(C1, D1, 0.08, 0.8, 0.2)
out['waterfall_european_80'] = {'in': {**out['waterfall_european']['in'], 'catchUp': 0.8}, 'out': {'lp': lp8, 'gp': gp8, 'tiers': tr8}}
lp0, gp0, tr0 = wf_euro(C1, D1, 0.08, 0.0, 0.2)
out['waterfall_european_nocu'] = {'in': {**out['waterfall_european']['in'], 'catchUp': 0}, 'out': {'lp': lp0, 'gp': gp0, 'tiers': tr0}}

deals = [('Alpha', [(0, 30)], [(3, 75)]), ('Beta', [(0.5, 40)], [(4, 18)]), ('Gamma', [(1, 30)], [(5, 66)])]
per = [wf_euro(c, d, 0.08, 1.0, 0.2) for _, c, d in deals]
A_lp, A_gp = sum(p[0] for p in per), sum(p[1] for p in per)
profit = sum(a for _, _, d in deals for _, a in d) - sum(a for _, c, _ in deals for _, a in c)
out['waterfall_american'] = {'in': {'deals': [{'name': n, 'contributions': [{'t': t, 'amount': a} for t, a in c], 'distributions': [{'t': t, 'amount': a} for t, a in d]} for n, c, d in deals], 'pref': 0.08, 'catchUp': 1, 'carry': 0.2, 'style': 'american'},
                             'out': {'lp': A_lp, 'gp': A_gp, 'clawback': max(0.0, A_gp - 0.2 * max(0, profit))}}

# ---------------------------------------------------------------- hedge-fund fees
rng = np.random.default_rng(7)
hr = list(np.round(rng.normal(0.008, 0.03, 36), 5))
def hf(returns, mgmt, perf, hurdle_m, cry, hwm=True):
    V, mark, base, hurdle_acc, prev = 1.0, 1.0, 1.0, 1.0, 1.0
    net = []; mg = 0.0; pf = 0.0
    for k, r in enumerate(returns):
        fee_m = V * mgmt / 12; V = V * (1 + r) - fee_m; mg += fee_m
        hurdle_acc *= (1 + hurdle_m)
        level = max(mark if hwm else base, base * hurdle_acc)
        acc = perf * max(0.0, V - level)
        nv = V - acc; net.append(nv / prev - 1); prev = nv
        if (k + 1) % cry == 0:
            V -= acc; pf += acc; mark = max(mark, V) if hwm else V; base = V; hurdle_acc = 1.0
    return net, prev, mg, pf
n1, end1, mg1, pf1 = hf(hr, 0.02, 0.2, 0.0, 12)
n2, end2, mg2, pf2 = hf(hr, 0.015, 0.15, 0.0032, 12)
out['hedgeFundFees'] = {'in': {'returns': hr, 'mgmt': 0.02, 'perf': 0.2, 'crystallise': 12},
                        'out': {'net': n1, 'netGrowth': end1, 'mgmtFees': mg1}}
out['hedgeFundFeesHurdle'] = {'in': {'returns': hr, 'mgmt': 0.015, 'perf': 0.15, 'hurdle': [0.0032] * 36, 'crystallise': 12},
                              'out': {'net': n2, 'netGrowth': end2, 'mgmtFees': mg2}}
# fund of funds on three equal funds
three = [list(np.round(rng.normal(m, s, 24), 5)) for m, s in ((0.006, 0.02), (0.004, 0.01), (0.007, 0.035))]
port = list(np.mean(np.array(three), axis=0))
nf, endf, _, _ = hf(port, 0.01, 0.1, 0.0, 12)
out['fundOfFundsNet'] = {'in': {'returns': three, 'mgmt': 0.01, 'perf': 0.1}, 'out': {'portfolio': port, 'netGrowth': endf}}

# ---------------------------------------------------------------- Takahashi–Alexander, pacing, denominator
def ta(commit, years, rc, B, G, Y, L, nav0=0.0, paid0=0.0, age=0):
    navs, cs, ds = [], [], []; nav = nav0; paid = paid0
    for s in range(1, years + 1):
        t = age + s
        rate = rc[min(t, len(rc)) - 1]
        c = rate * (commit - paid)
        rd = 1.0 if t >= L else max(Y, (t / L) ** B)
        d = rd * nav * (1 + G)
        nav = nav * (1 + G) + c - d; paid += c
        navs.append(nav); cs.append(c); ds.append(d)
    return navs, cs, ds
tn, tc, td = ta(100, 12, [0.25, 0.333, 0.5], 2.5, 0.13, 0.0, 12)
out['takahashiAlexander'] = {'in': {'commitment': 100, 'years': 12, 'contributionRates': [0.25, 0.333, 0.5], 'bow': 2.5, 'growth': 0.13, 'yield': 0, 'life': 12},
                             'out': {'navs': tn, 'contributions': tc, 'distributions': td}}
tn2, tc2, td2 = ta(50, 6, [0.25, 0.333, 0.5], 2.5, 0.10, 0.05, 10, nav0=30, paid0=40, age=5)
out['takahashiAlexanderStart'] = {'in': {'commitment': 50, 'years': 6, 'contributionRates': [0.25, 0.333, 0.5], 'bow': 2.5, 'growth': 0.10, 'yield': 0.05, 'life': 10, 'start': {'age': 5, 'nav': 30, 'paidIn': 40}},
                                  'out': {'navs': tn2, 'contributions': tc2, 'distributions': td2}}
# pacing: total 1000 growing 5%, existing one fund, new funds 40 a year
ex = dict(commitment=200, rc=[0.25, 0.333, 0.5], B=2.5, G=0.12, Y=0.0, L=12, nav0=120, paid0=150, age=4)
YRS = 8
en, _, _ = ta(ex['commitment'], YRS, ex['rc'], ex['B'], ex['G'], ex['Y'], ex['L'], ex['nav0'], ex['paid0'], ex['age'])
weights = []
for y in range(1, YRS + 1):
    navy = en[y - 1]
    for j in range(1, y + 1):
        nn, _, _ = ta(40, YRS - j + 1, [0.25, 0.333, 0.5], 2.5, 0.12, 0.0, 12)
        navy += nn[y - j]
    weights.append(navy / (1000 * 1.05 ** y))
out['pacing'] = {'in': {'totalAssets': 1000, 'growth': 0.05, 'target': 0.15, 'years': YRS,
                        'existing': [{'commitment': 200, 'contributionRates': [0.25, 0.333, 0.5], 'bow': 2.5, 'growth': 0.12, 'yield': 0, 'life': 12, 'start': {'age': 4, 'nav': 120, 'paidIn': 150}}],
                        'fund': {'contributionRates': [0.25, 0.333, 0.5], 'bow': 2.5, 'growth': 0.12, 'yield': 0, 'life': 12}, 'commitments': 40},
                 'out': {'weights': weights}}
out['denominatorEffect'] = {'in': {'privateValue': 300, 'publicValue': 700, 'publicShock': -0.3, 'privateShock': -0.1},
                            'out': {'before': 0.3, 'after': 270 / (270 + 490)}}

# ---------------------------------------------------------------- buyouts and venture
bd = [dict(name='P', ebitda0=50, ebitda1=70, multiple0=10, multiple1=11, netDebt0=250, netDebt1=180),
      dict(name='Q', ebitda0=30, ebitda1=27, multiple0=12, multiple1=9, netDebt0=180, netDebt1=200)]
tot = dict(eg=0, mu=0, de=0, g=0)
for d in bd:
    e0 = d['ebitda0'] * d['multiple0'] - d['netDebt0']; e1 = d['ebitda1'] * d['multiple1'] - d['netDebt1']
    # a different but equivalent decomposition: (E1 m1 − E0 m0) = (E1 − E0) m0 + (m1 − m0) E1
    tot['g'] += e1 - e0; tot['eg'] += (d['ebitda1'] - d['ebitda0']) * d['multiple0']
    tot['mu'] += d['ebitda1'] * d['multiple1'] - d['ebitda1'] * d['multiple0']; tot['de'] += d['netDebt0'] - d['netDebt1']
out['valueBridge'] = {'in': bd, 'out': {'gain': tot['g'], 'ebitdaGrowth': tot['eg'], 'multiple': tot['mu'], 'deleveraging': tot['de']}}

ds_in = [dict(name=n, invested=i, value=v) for n, i, v in (('a', 10, 35), ('b', 20, 5), ('c', 15, 15), ('d', 25, 60), ('e', 10, 0))]
mo = np.array([d['value'] / d['invested'] for d in ds_in])
out['dealStats'] = {'in': ds_in, 'out': {'pooled': sum(d['value'] for d in ds_in) / 80, 'lossRatio': 30 / 80, 'sd': float(np.std(mo, ddof=1)), 'median': float(np.median(mo))}}

# cap table: founders, pool target at seed, explicit top-up at A
S0 = 6.5e6; pre, new, p_t = 6e6, 2e6, 0.10
k = (pre + new) / pre
T = (p_t * k * S0 - 0) / (1 - p_t * k)                 # pool shares so the pool is 10% after the round
price = pre / (S0 + T); seed_sh = new / price
S1 = S0 + T + seed_sh
T2 = 1.25e6; preA, newA = 22.5e6, 8e6
pA = preA / (S1 + T2); a_sh = newA / pA; S2 = S1 + T2 + a_sh
out['capTable'] = {'in': {'holders': [{'name': 'Founders', 'shares': S0}],
                          'rounds': [{'name': 'Seed', 'preMoney': pre, 'newMoney': new, 'poolTarget': p_t}, {'name': 'Series A', 'preMoney': preA, 'newMoney': newA, 'poolTopUp': T2}]},
                   'out': {'seedPrice': price, 'seedPool': T, 'aPrice': pA, 'shares': S2, 'post': pA * S2, 'founders': S0 / S2, 'pool': (T + T2) / S2}}

def exit_brute(V, cls, common):
    """Try every combination of conversion choices; keep the one where no class gains by switching alone."""
    def pay(conv):
        left = V; p = [0.0] * len(cls)
        for lv in sorted({c['seniority'] for c in cls}):
            ids = [i for i, c in enumerate(cls) if c['seniority'] == lv and not conv[i]]
            claim = [cls[i]['invested'] * cls[i].get('pref', 1) for i in ids]; tc = sum(claim)
            g = min(left, tc)
            for i, cl in zip(ids, claim): p[i] += g * cl / tc if tc else 0
            left -= g
        part = [i for i, c in enumerate(cls) if conv[i] or c.get('participating')]
        sh = common + sum(cls[i]['shares'] for i in part)
        for i in part: p[i] += left * cls[i]['shares'] / sh
        return p, left * common / sh
    for conv in itertools.product([False, True], repeat=len(cls)):
        p, cmn = pay(conv)
        stable = all(pay(tuple(not c if j == i else c for j, c in enumerate(conv)))[0][i] <= p[i] + 1e-9 for i in range(len(cls)))
        if stable: return conv, p, cmn
cls = [dict(name='A', invested=8e6, shares=4e6, seniority=1), dict(name='Seed', invested=2e6, shares=2.5e6, seniority=2)]
common = 6.5e6 + 1e6 + 1.25e6
ex_out = {}
for V in (5e6, 10e6, 20e6, 40e6, 100e6):
    conv, p, cmn = exit_brute(V, cls, common)
    ex_out[str(int(V))] = {'converts': list(conv), 'payout': p, 'common': cmn}
out['exitWaterfall'] = {'in': {'classes': cls, 'common': common}, 'out': ex_out}
clsP = [dict(name='A', invested=8e6, shares=4e6, seniority=1, participating=True)]
convP, pP, cP = exit_brute(30e6, clsP, 10e6)
out['exitWaterfallParticipating'] = {'in': {'exitValue': 30e6, 'classes': clsP, 'common': 10e6}, 'out': {'payout': pP[0], 'common': cP}}

pl = [dict(name=f'c{i}', cost=c, value=v) for i, (c, v) in enumerate([(10, 200), (12, 60), (8, 20), (15, 15), (10, 3), (9, 0), (11, 0)])]
vals = sorted([p['value'] for p in pl], reverse=True)
out['powerLaw'] = {'in': pl, 'out': {'multiple': sum(vals) / 75, 'topShare': (vals[0] + vals[1]) / sum(vals), 'belowCost': 3 / 7}}
out['survivalAdjusted'] = {'in': {'exitValue': 60, 'survival': [0.75, 0.6], 'failValue': 1, 'invested': 10, 'targetMultiple': 3},
                           'out': {'expected': 0.45 * 60 + 0.55, 'neededOnSuccess': (30 - 0.55) / 0.45 / 10}}

# ---------------------------------------------------------------- credit
def loan_yield(base, spread, floor, oid, fee, life, freq):
    c = max(base, floor) + spread; n = round(life * freq); price = 100 - oid - fee
    f = lambda y: sum(100 * c / freq / (1 + y / freq) ** k for k in range(1, n + 1)) + 100 / (1 + y / freq) ** n - price
    return c, brentq(f, -0.2, 1, xtol=1e-15)
c_, y_ = loan_yield(0.0385, 0.0575, 0.01, 2, 0, 3, 4)
c2, y2 = loan_yield(0.006, 0.05, 0.01, 1, 1, 4, 4)
out['loanYield'] = {'in': [{'base': 0.0385, 'spread': 0.0575, 'floor': 0.01, 'oid': 2, 'life': 3, 'freq': 4}, {'base': 0.006, 'spread': 0.05, 'floor': 0.01, 'oid': 1, 'upfrontFee': 1, 'life': 4, 'freq': 4}],
                    'out': [{'coupon': c_, 'yield': y_}, {'coupon': c2, 'yield': y2}]}
asset = 0.104 - 0.035 * 0.35
lev = asset + 1.0 * (asset - 0.061)
mg = 0.0125 * 2
pre_ = lev - mg - 0.003
inc = min(pre_ - 0.06, 0.10 * pre_) if pre_ > 0.06 else 0.0
out['creditFundReturn'] = {'in': {'assetYield': 0.104, 'loss': 0.035 * 0.35, 'leverage': 1.0, 'costOfLeverage': 0.061, 'fees': {'mgmt': 0.0125, 'basis': 'assets', 'incentive': 0.10, 'hurdle': 0.06}, 'expenses': 0.003},
                           'out': {'asset': asset, 'levered': lev, 'net': pre_ - inc}}

# ---------------------------------------------------------------- hedge-fund statistics
rng2 = np.random.default_rng(11)
m = rng2.normal(0.007, 0.045, 60); b = rng2.normal(0.004, 0.012, 60)
y = 0.002 + 0.4 * m - 0.1 * b + rng2.normal(0, 0.01, 60)
X = np.column_stack([np.ones(60), m, b])
coef, *_ = np.linalg.lstsq(X, y, rcond=None)
res = y - X @ coef; s2 = res @ res / (60 - 3)
se = np.sqrt(np.diag(s2 * np.linalg.inv(X.T @ X)))
r2 = 1 - res @ res / np.sum((y - y.mean()) ** 2)
out['factorRegression'] = {'in': {'y': list(y), 'X': [list(m), list(b)]},
                           'out': {'alpha': coef[0], 'alphaT': coef[0] / se[0], 'betas': list(coef[1:]), 'r2': r2, 'residualSd': float(np.sqrt(s2))}}
p_ = 36.90; T_ = 0.5
pimp = (p_ * 1.0385 ** T_ - 0.375 - 30.5) / (38 - 30.5)
out['mergerArb'] = {'in': {'price': p_, 'offer': 38, 'dividends': 0.375, 'T': T_, 'fallback': 30.5, 'rate': 0.0385},
                    'out': {'ret': (38.375 / 36.9) - 1, 'annualised': (38.375 / 36.9) ** 2 - 1, 'impliedProbability': pimp, 'breakReturn': 30.875 / 36.9 - 1}}
rr = rng2.normal(0.006, 0.03, 48); rr[10] = -0.12; rr[30] = -0.08
dd = np.sqrt(np.mean(np.minimum(0, rr) ** 2))
w = np.cumprod(np.r_[1, 1 + rr]); mdd = np.min(w / np.maximum.accumulate(w) - 1)
cagr = np.prod(1 + rr) ** (12 / 48) - 1
out['hfStats'] = {'in': list(rr), 'out': {'sortino': rr.mean() / dd * np.sqrt(12), 'skew': float(stats.skew(rr, bias=False)), 'kurtosis': float(stats.kurtosis(rr, bias=False)),
                                          'calmar': cagr / abs(mdd), 'maxDrawdown': mdd, 'autocorr1': float(np.sum((rr[1:] - rr.mean()) * (rr[:-1] - rr.mean())) / np.sum((rr - rr.mean()) ** 2))}}

# ---------------------------------------------------------------- real estate
price = 64.0; noi = [3.52 * 1.03 ** i for i in range(8)]
outlay = price * 1.015; sale = noi[7] / 0.06 * 0.98
uf = [-outlay] + noi[:7]; uf[7] += sale
loan = 0.55 * price; pay = loan * 0.0595 / (1 - 1.0595 ** -30)
bal = loan
for t in range(7): bal = bal * 1.0595 - pay
lf = [-(outlay - loan)] + [n - pay for n in noi[:7]]; lf[7] += sale - bal
irr = lambda cf: brentq(lambda r: sum(c / (1 + r) ** t for t, c in enumerate(cf)), -0.5, 1, xtol=1e-15)
out['propertyIrr'] = {'in': {'price': price, 'noiPath': noi, 'exitCap': 0.06, 'years': 7, 'costs': {'buy': 0.015, 'sell': 0.02}, 'loan': {'ltv': 0.55, 'rate': 0.0595, 'amort': 30}},
                      'out': {'unleveredIrr': irr(uf), 'leveredIrr': irr(lf), 'payment': pay, 'balanceAtExit': bal, 'dscr': noi[0] / pay, 'equityMultiple': sum(lf[1:]) / -lf[0]}}
outIO = dict(out['propertyIrr']['in']); outIO['loan'] = {'ltv': 0.6, 'rate': 0.0725, 'amort': 0}
lf2 = [-(outlay - 0.6 * price)] + [n - 0.6 * price * 0.0725 for n in noi[:7]]; lf2[7] += sale - 0.6 * price
out['propertyIrrIO'] = {'in': outIO, 'out': {'leveredIrr': irr(lf2), 'unleveredIrr': irr(uf)}}
out['reit'] = {'in': {'netIncome': 210, 'depreciation': 160, 'gains': 25, 'recurringCapex': 40, 'straightLineRent': 15, 'price': 36.8, 'noi': 520, 'cap': 0.0575, 'otherAssets': 150, 'debt': 3400, 'shares': 150},
               'out': {'ffo': 345, 'affo': 290, 'nav': (520 / 0.0575 + 150 - 3400) / 150}}

# ---------------------------------------------------------------- commodities, infrastructure
P = [(6.55, 6.64), (6.40, 6.49), (6.22, 6.31), (6.15, 6.23)]; end = 6.10
spots = [p[0] for p in P] + [end]
tot_ = np.prod([1 + (spots[k + 1] / P[k][1] - 1) + (1.039 ** 0.25 - 1) for k in range(4)]) - 1
roll_ = np.prod([P[k][0] / P[k][1] for k in range(4)]) - 1
out['rolledFutures'] = {'in': {'periods': [{'spot': s, 'next': n} for s, n in P], 'spotEnd': end, 'rate': 0.039, 'T': 0.25},
                        'out': {'total': tot_, 'roll': roll_, 'spot': end / 6.55 - 1}}
curve = [(0, 6.10), (0.25, 6.18), (0.5, 6.29), (0.75, 6.38)]
out['rollYield'] = {'in': [{'T': t, 'price': p} for t, p in curve], 'out': {'whole': (6.10 / 6.38) ** (1 / 0.75) - 1, 'first': (6.10 / 6.18) ** 4 - 1}}
cfl = [24 * 1.025 ** i - 4 * 1.025 ** i for i in range(22)]
out['concessionValue'] = {'in': {'payment': 24, 'indexation': 0.025, 'years': 22, 'rate': 0.07, 'costs': 4, 'debt': 120},
                          'out': {'value': sum(c / 1.07 ** (i + 1) for i, c in enumerate(cfl))}}

# ---------------------------------------------------------------- smoothing and bias
tr_ = rng2.normal(0.015, 0.05, 40)
sm = []; prev = tr_.mean()
for x in tr_: prev = 0.4 * x + 0.6 * prev; sm.append(prev)
sm = np.array(sm)
out['geltner'] = {'in': {'reported': list(sm), 'rho': 0.6}, 'out': {'unsmoothed': list((sm[1:] - 0.6 * sm[:-1]) / 0.4), 'theoryRatio': np.sqrt(0.4 / 1.6)}}
funds = [dict(live=True, joined=2020, years=list(range(2018, 2024)), returns=[0.12, 0.15, 0.06, 0.08, -0.02, 0.07]),
         dict(live=False, joined=2019, years=list(range(2018, 2024)), returns=[0.09, 0.03, -0.12, None, None, None]),
         dict(live=True, joined=2021, years=list(range(2018, 2024)), returns=[None, 0.20, 0.11, 0.04, 0.01, 0.05]),
         dict(live=False, joined=2018, years=list(range(2018, 2024)), returns=[0.02, -0.08, None, None, None, None])]
v = lambda f: [x for x in f['returns'] if x is not None]
live = np.mean([x for f in funds if f['live'] for x in v(f)]); allm = np.mean([x for f in funds for x in v(f)])
back = [x for f in funds for y_, x in zip(f['years'], f['returns']) if x is not None and y_ < f['joined']]
rep = [x for f in funds for y_, x in zip(f['years'], f['returns']) if x is not None and y_ >= f['joined']]
out['bias'] = {'in': funds, 'out': {'live': live, 'all': allm, 'survivorship': live - allm, 'backfilled': np.mean(back), 'reported': np.mean(rep), 'backfill': allm - np.mean(rep),
                                    'fundsMethod': np.mean([np.mean(v(f)) for f in funds if f['live']]) - np.mean([np.mean(v(f)) for f in funds])}}
liq = [dict(name='Public equity', value=700, shock=-0.35), dict(name='Bonds', value=250, shock=0.02), dict(name='Cash', value=72, shock=0)]
avail = 700 * 0.65 + 255 + 72
out['liquidityCoverage'] = {'in': {'liquid': liq, 'spending': 108, 'capitalCalls': 160, 'distributions': 60}, 'out': {'available': avail, 'need': 208, 'coverage': avail / 208}}

def clean(o):
    if isinstance(o, dict): return {k: clean(v) for k, v in o.items()}
    if isinstance(o, (list, tuple)): return [clean(v) for v in o]
    if isinstance(o, (np.floating,)): return float(o)
    if isinstance(o, (np.integer,)): return int(o)
    if isinstance(o, np.bool_): return bool(o)
    return o
json.dump(clean(out), open('tests/fixtures-alts.json', 'w'), indent=1)
print('wrote tests/fixtures-alts.json with', len(out), 'cases')
