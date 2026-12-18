"""make_fixtures_fixedincome.py — independent reference values for assets/js/core/fixedincome.js.

Written separately in NumPy and SciPy from the textbook formulas (not translated from the JavaScript): day counts with
Python's datetime, prices between coupon dates by the street convention, yields solved with scipy.optimize.brentq,
spot rates bootstrapped by solving the triangular system of par-bond equations with numpy.linalg.solve, durations and
convexity as weighted sums, key-rate durations by bumping the curve, immunisation as a 2 x 2 linear system, cash-flow
matching as a linear system (one bond per liability date), floating-rate notes, inflation-linked bonds, credit
(marginal PDs, hazards, survival, risky bond prices, z-spreads, migration by matrix powers) and mortgage pass-throughs
with PSA prepayment, sequential tranches and a loss waterfall.
Run: python3 tests/make_fixtures_fixedincome.py  (needs numpy, scipy) -> tests/fixtures-fixedincome.json
"""
import json, math, calendar
from datetime import date
import numpy as np
from scipy.optimize import brentq

out = {}
D = lambda s: date(*map(int, s.split('-')))


# ---------------------------------------------------------------- day counts, accrued interest, prices between coupons
def d360(a, b):
    a, b = D(a), D(b)
    d1, d2 = min(a.day, 30), b.day
    if d2 == 31 and d1 >= 30:
        d2 = 30
    return (b.year - a.year) * 360 + (b.month - a.month) * 30 + (d2 - d1)


def add_months(s, m):
    d = D(s)
    k = d.year * 12 + d.month - 1 + m
    y, mo = divmod(k, 12)
    return date(y, mo + 1, min(d.day, calendar.monthrange(y, mo + 1)[1]))


def between(c, f, y, last, nxt, settle, mat, basis):
    coupon = 100 * c / f
    if basis == '30/360':
        frac = d360(last, settle) / (360 / f)
    else:
        frac = (D(settle) - D(last)).days / (D(nxt) - D(last)).days
    dates = []
    k = 0
    while add_months(mat, -k * 12 // f) >= D(nxt):          # coupon dates count back from maturity
        dates.append(add_months(mat, -k * 12 // f)); k += 1
    assert dates[-1] == D(nxt)
    n = len(dates)
    w = 1 - frac
    cf = np.full(n, coupon); cf[-1] += 100
    dirty = float(np.sum(cf / (1 + y / f) ** (np.arange(n) + w)))
    return {'accrued': coupon * frac, 'fraction': frac, 'n': n, 'dirty': dirty, 'clean': dirty - coupon * frac}


cases = [
    (0.05, 1, 0.059, '2028-02-15', '2029-02-15', '2029-01-02', '2034-02-15', 'act/act'),
    (0.05, 1, 0.059, '2028-02-15', '2029-02-15', '2029-01-02', '2034-02-15', '30/360'),
    (0.0625, 2, 0.061, '2028-11-30', '2029-05-31', '2029-01-02', '2031-05-31', 'act/act'),
    (0.0625, 2, 0.061, '2028-11-30', '2029-05-31', '2029-01-02', '2031-05-31', '30/360'),
    (0.045, 1, 0.05, '2029-01-02', '2030-01-02', '2029-01-02', '2034-01-02', 'act/act'),     # settlement on a coupon date
    (0.07, 2, 0.065, '2028-08-31', '2029-02-28', '2028-12-31', '2030-08-31', '30/360'),      # month-end dates
    (0.0, 2, 0.048, '2028-07-15', '2029-01-15', '2029-01-02', '2033-01-15', 'act/act'),      # a zero-coupon bond
]
out['between'] = []
for c, f, y, last, nxt, settle, mat, basis in cases:
    r = between(c, f, y, last, nxt, settle, mat, basis)
    r.update({'couponRate': c, 'freq': f, 'ytm': y, 'lastCoupon': last, 'nextCoupon': nxt, 'settle': settle, 'maturity': mat, 'basis': basis,
              'days360': d360(last, settle), 'actual': (D(settle) - D(last)).days})
    out['between'].append(r)


# ---------------------------------------------------------------- yield measures
def flows(c, f, years, red=100.0):
    n = int(round(years * f))
    t = np.arange(1, n + 1) / f
    cf = np.full(n, 100 * c / f); cf[-1] += red
    return t, cf


def pv_yield(t, cf, y, f):
    return float(np.sum(cf / (1 + y / f) ** (t * f)))


def solve_y(t, cf, price, f):
    return brentq(lambda y: pv_yield(t, cf, y, f) - price, -0.5, 3, xtol=1e-15, rtol=1e-15)


ytw = []
for c, f, years, price, calls in [(0.06375, 2, 10, 100.0, [(5, 103.1875), (6, 102.125), (7, 101.0625), (8, 100)]),
                                   (0.06375, 2, 10, 108.0, [(5, 103.1875), (6, 102.125), (7, 101.0625), (8, 100)]),
                                   (0.07, 1, 8, 104.5, [(3, 102), (5, 100)]), (0.04, 2, 6, 95.0, [(2, 101)])]:
    t, cf = flows(c, f, years)
    ytm = solve_y(t, cf, price, f)
    cl = []
    for cy, cp in calls:
        tc, cfc = flows(c, f, cy, cp)
        cl.append({'years': cy, 'price': cp, 'ytc': solve_y(tc, cfc, price, f)})
    ptw = {}
    for y in [0.03, 0.05, 0.06375, 0.08]:
        ptw[str(y)] = min([pv_yield(t, cf, y, f)] + [pv_yield(*flows(c, f, cy, cp), y, f) for cy, cp in calls])
    ytw.append({'couponRate': c, 'freq': f, 'years': years, 'price': price, 'ytm': ytm, 'calls': cl, 'ytw': min([ytm] + [x['ytc'] for x in cl]),
                'currentYield': 100 * c / price, 'priceToWorst': ptw})
out['ytw'] = ytw
out['ear'] = [{'y': y, 'f': f, 'ear': (1 + y / f) ** f - 1} for y, f in [(0.06375, 2), (0.05, 4), (0.048, 12), (0.04, 1)]]

hz = []
for c, f, years, price, H, rr, xy in [(0.05, 1, 10, 100, 5, 0.03, 0.05), (0.05, 1, 10, 100, 5, 0.07, 0.07), (0.06, 2, 4, 101.5, 4, 0.05, None),
                                       (0.04, 1, 6, 98.0, 3, 0.045, 0.043)]:
    n, h = int(years * f), int(H * f)
    cpn = 100 * c / f
    fvc = sum(cpn * (1 + rr / f) ** (h - k) for k in range(1, h + 1))
    sale = 100.0 if h == n else pv_yield(*flows(c, f, (n - h) / f), xy, f)
    fv = fvc + sale
    hz.append({'couponRate': c, 'freq': f, 'years': years, 'price': price, 'horizon': H, 'reinvest': rr, 'exitYield': xy, 'fv': fv, 'sale': sale,
               'interestOnInterest': fvc - cpn * h, 'realised': f * ((fv / price) ** (1 / h) - 1), 'annual': (fv / price) ** (f / h) - 1})
out['horizon'] = hz


# ---------------------------------------------------------------- the curve
def boot(couponRates, prices):
    n = len(couponRates)
    A = np.zeros((n, n))
    for i, c in enumerate(couponRates):
        A[i, :i + 1] = c * 100
        A[i, i] += 100
    df = np.linalg.solve(A, np.array(prices, dtype=float))
    return df, df ** (-1 / np.arange(1, n + 1)) - 1


def spot_at(sp, t):
    knots = np.arange(1, len(sp) + 1)
    return float(np.interp(t, knots, sp))


par = [0.0400, 0.0415, 0.0427, 0.0438, 0.0448, 0.0457, 0.0465, 0.0472, 0.0478, 0.0483]
df, sp = boot(par, [100] * 10)
fwd = [(1 + sp[0]) - 1] + [((1 + sp[i]) ** (i + 1) / (1 + sp[i - 1]) ** i) - 1 for i in range(1, 10)]
cb = [(1, 0.03, 99.1), (2, 0.05, 101.2), (3, 0.045, 100.3), (4, 0.02, 90.4)]
df2, sp2 = boot([c for _, c, _ in cb], [p for *_, p in cb])
pairs = [(0, 3), (2, 5), (1, 2), (5, 10), (1.5, 4), (2, 7.5)]
fw_pairs = [{'t1': a, 't2': b, 'f': ((1 + spot_at(sp, b)) ** b / ((1 + spot_at(sp, a)) ** a if a else 1)) ** (1 / (b - a)) - 1} for a, b in pairs]
semi_t, semi_cf = flows(0.06375, 2, 10)
out['curve'] = {
    'par': par, 'df': df.tolist(), 'spots': sp.tolist(), 'forwards': fwd, 'pairs': fw_pairs,
    'coupon': {'bonds': [{'years': y, 'couponRate': c, 'price': p} for y, c, p in cb], 'df': df2.tolist(), 'spots': sp2.tolist()},
    'parYields': [float((1 - df[i]) / df[:i + 1].sum()) for i in range(10)],
    'spotAt': [{'t': t, 'z': spot_at(sp, t)} for t in [0.5, 1, 2.5, 7.25, 10, 12]],
    'semiPrice': float(np.sum(semi_cf * (1 + np.interp(semi_t, np.arange(1, 11), sp)) ** -semi_t)),
    'semiPriceSpread': float(np.sum(semi_cf * (1 + np.interp(semi_t, np.arange(1, 11), sp) + 0.015) ** -semi_t)),
}


# ---------------------------------------------------------------- durations and convexity
def measures(t, cf, y, f):
    k = t * f
    pv = cf / (1 + y / f) ** k
    P = pv.sum()
    mac = float((t * pv).sum() / P)
    conv = float((cf * k * (k + 1) / (1 + y / f) ** (k + 2)).sum() / (P * f * f))
    return {'price': float(P), 'macaulay': mac, 'modified': mac / (1 + y / f), 'convexity': conv}


dur = []
for c, f, years, y in [(0.05, 2, 10, 0.06), (0.0, 1, 7, 0.046), (0.08, 1, 3, 0.04), (0.045, 2, 20, 0.0465), (0.04, 4, 5, 0.05)]:
    t, cf = flows(c, f, years)
    m = measures(t, cf, y, f)
    m.update({'couponRate': c, 'freq': f, 'years': years, 'ytm': y})
    dur.append(m)
out['duration'] = dur


def curve_measures(t, cf, sp, s=0.0):
    z = np.interp(t, np.arange(1, len(sp) + 1), sp) + s
    pv = cf * (1 + z) ** -t
    P = pv.sum()
    return {'price': float(P), 'macaulay': float((t * pv).sum() / P), 'duration': float((t * cf * (1 + z) ** (-t - 1)).sum() / P),
            'convexity': float((t * (t + 1) * cf * (1 + z) ** (-t - 2)).sum() / P)}


cm = []
for c, f, years in [(0.05, 1, 10), (0.0, 1, 6), (0.06375, 2, 10)]:
    t, cf = flows(c, f, years)
    r = curve_measures(t, cf, sp)
    r.update({'couponRate': c, 'freq': f, 'years': years})
    cm.append(r)
out['curveMeasures'] = cm

keys = [1, 2, 3, 5, 7, 10]
def bump_w(i, t):
    k = keys[i]
    lo = keys[i - 1] if i > 0 else None
    hi = keys[i + 1] if i < len(keys) - 1 else None
    if t == k: return 1.0
    if t < k: return 1.0 if lo is None else ((t - lo) / (k - lo) if t > lo else 0.0)
    return 1.0 if hi is None else ((hi - t) / (hi - k) if t < hi else 0.0)

def price_sp(t, cf, s):
    return float(np.sum(cf * (1 + np.interp(t, np.arange(1, len(s) + 1), s)) ** -t))

krd_out = []
for c, f, years in [(0.05, 1, 10), (0.0, 1, 6), (0.06375, 2, 10), (0.04, 1, 4)]:
    t, cf = flows(c, f, years)
    P0 = price_sp(t, cf, sp)
    dy = 1e-4
    ks = []
    for i in range(len(keys)):
        w = np.array([bump_w(i, k) for k in range(1, 11)])
        ks.append((price_sp(t, cf, sp - dy * w) - price_sp(t, cf, sp + dy * w)) / (2 * P0 * dy))
    eff = (price_sp(t, cf, sp - dy) - price_sp(t, cf, sp + dy)) / (2 * P0 * dy)
    krd_out.append({'couponRate': c, 'freq': f, 'years': years, 'krd': ks, 'effective': eff})
out['krd'] = krd_out


# ---------------------------------------------------------------- immunisation and dedication
imm = []
for liab, b1, b2, curve in [([(3, 40000)], (0.03, 1, 2), (0.05, 1, 10), 'spots'), ([(5, 100000)], (0.0, 1, 2), (0.0, 1, 8), 0.05),
                            ([(3, 40000), (4, 40000), (5, 40000), (6, 40000)], (0.04, 1, 2), (0.05, 1, 10), 'spots')]:
    s = sp if curve == 'spots' else np.full(10, curve)
    lt = np.array([a for a, _ in liab], dtype=float); lc = np.array([b for _, b in liab], dtype=float)
    L = curve_measures(lt, lc, s)
    A = curve_measures(*flows(*b1[:1], b1[1], b1[2]), s)
    B = curve_measures(*flows(*b2[:1], b2[1], b2[2]), s)
    M = np.array([[1.0, 1.0], [A['duration'], B['duration']]])
    v = np.linalg.solve(M, np.array([L['price'], L['price'] * L['duration']]))
    imm.append({'liabilities': [{'t': a, 'amount': b} for a, b in liab], 'bonds': [list(b1), list(b2)], 'curve': curve, 'pv': L['price'], 'duration': L['duration'],
                'convexity': L['convexity'], 'values': v.tolist(), 'units': [v[0] / A['price'], v[1] / B['price']],
                'pfConvexity': float((v[0] * A['convexity'] + v[1] * B['convexity']) / L['price'])})
out['immunise'] = imm

# cash-flow matching: one bond per liability date; solve the linear system so carried cash meets each liability
cfm = []
for liab, bonds, carry in [([(3, 40000), (4, 40000), (5, 40000), (6, 40000)],
                            [('A', 3, 0.0375, 98.6), ('B', 4, 0.045, 100.4), ('C', 5, 0.0425, 98.8), ('D', 6, 0.05, 102.1)], 0.0),
                           ([(3, 40000), (4, 40000), (5, 40000), (6, 40000)],
                            [('A', 3, 0.0375, 98.6), ('B', 4, 0.045, 100.4), ('C', 5, 0.0425, 98.8), ('D', 6, 0.05, 102.1)], 0.04),
                           ([(2, 10000), (5, 25000)], [('E', 2, 0.03, 99.0), ('F', 5, 0.06, 104.0)], 0.03)]:
    T = [a for a, _ in liab]
    A = np.zeros((len(T), len(T)))
    for j, (_, yrs, c, _) in enumerate(bonds):
        t, cf = flows(c, 1, yrs)
        for i, Ti in enumerate(T):
            prev = T[i - 1] if i else 0
            m = (t > prev) & (t <= Ti)
            A[i, j] = float(np.sum(cf[m] * (1 + carry) ** (Ti - t[m])))
    u = np.linalg.solve(A, np.array([b for _, b in liab], dtype=float))
    cfm.append({'liabilities': [{'t': a, 'amount': b} for a, b in liab], 'bonds': [{'name': n, 'years': y, 'couponRate': c, 'price': p} for n, y, c, p in bonds],
                'carry': carry, 'units': u.tolist(), 'cost': float(np.sum(u * np.array([p for *_, p in bonds])))})
out['cashFlowMatch'] = cfm


# ---------------------------------------------------------------- floating-rate notes
frn = []
for qm, dm, bench, years, f in [(0.012, 0.015, 0.039, 3, 4), (0.012, 0.012, 0.039, 3, 4), (0.008, 0.005, 0.045, 5, 2), (0.01, 0.02, [0.04, 0.042, 0.044, 0.046], 2, 2)]:
    n = int(years * f)
    b = np.array(bench if isinstance(bench, list) else [bench] * n)
    disc = np.cumprod(1 / (1 + (b + dm) / f))
    cf = 100 * (b + qm) / f; cf[-1] += 100
    price = float(np.sum(cf * disc))
    def pr(d, bb=b):
        # the coupon for the coming period is already fixed at today's benchmark; later ones follow bb
        dd = np.cumprod(1 / (1 + (bb + d) / f)); c2 = 100 * (bb + qm) / f; c2[0] = 100 * (b[0] + qm) / f; c2[-1] += 100
        return float(np.sum(c2 * dd))
    dmback = brentq(lambda d: pr(d) - price, -0.2, 0.5, xtol=1e-15)
    frn.append({'quotedMargin': qm, 'discountMargin': dm, 'benchmark': bench, 'years': years, 'freq': f, 'price': price, 'dmBack': dmback,
                'spreadDuration': (pr(dm - 1e-4) - pr(dm + 1e-4)) / (2 * price * 1e-4),
                'rateDuration': (pr(dm, b - 1e-4) - pr(dm, b + 1e-4)) / (2 * price * 1e-4)})
out['frn'] = frn


# ---------------------------------------------------------------- inflation-linked bonds
lk = []
for rc, start, infl, years, floor in [(0.0125, 1.098, 0.025, 3, True), (0.01, 1.0, -0.02, 4, True), (0.01, 1.0, -0.02, 4, False), (0.02, 1.05, [0.03, 0.025, 0.02], 3, True)]:
    k = np.arange(1, years + 1)
    if isinstance(infl, list):
        ratios = start * np.cumprod(1 + np.array(infl))
    else:
        ratios = start * (1 + infl) ** k
    coupons = 100 * rc * ratios
    principal = 100 * (max(1.0, ratios[-1]) if floor else ratios[-1])
    lk.append({'realCoupon': rc, 'start': start, 'inflation': infl, 'years': years, 'floor': floor, 'ratios': ratios.tolist(), 'coupons': coupons.tolist(), 'principal': principal})
out['linker'] = lk
out['linkerPrice'] = [{'realCoupon': rc, 'realYield': ry, 'years': n, 'ratio': ir, 'real': pv_yield(*flows(rc, 1, n), ry, 1), 'nominal': ir * pv_yield(*flows(rc, 1, n), ry, 1)}
                      for rc, ry, n, ir in [(0.0125, 0.016, 3, 1.098), (0.005, -0.002, 5, 1.2), (0.02, 0.02, 10, 1.0)]]
out['breakeven'] = [{'n': n, 'r': r, 'exact': (1 + n) / (1 + r) - 1, 'approx': n - r} for n, r in [(0.0428, 0.016), (0.05, 0.02), (0.03, -0.005)]]


# ---------------------------------------------------------------- credit
cum = [0.0028, 0.0071, 0.0126, 0.0190, 0.0262, 0.0339, 0.0419, 0.0500]
c = np.array(cum); cprev = np.concatenate([[0], c[:-1]])
out['credit'] = {
    'cumulative': cum, 'unconditional': (c - cprev).tolist(), 'conditional': ((c - cprev) / (1 - cprev)).tolist(),
    'piecewise': np.log((1 - cprev) / (1 - c)).tolist(), 'average': (-np.log(1 - c) / np.arange(1, len(c) + 1)).tolist(),
    'el': [{'ead': e, 'pd': p, 'lgd': l, 'el': e * p * l, 'ul': e * l * math.sqrt(p * (1 - p))} for e, p, l in [(69000, 0.02, 0.4), (1e6, 0.0028, 0.6), (250, 0.27, 0.8)]],
    'spread': [{'pd': p, 'lgd': l, 'r': r, 'approx': p * l, 'exact': (1 + r) / (1 - p * l) - 1 - r} for p, l, r in [(0.02, 0.6, 0.04), (0.0028, 0.6, 0.0), (0.27, 0.8, 0.05)]],
}
haz = np.log((1 - cprev) / (1 - c))
def surv_pw(t):
    s, i = 0.0, 0
    while i < math.ceil(t):
        s += haz[min(i, len(haz) - 1)] * min(1.0, t - i); i += 1
    return math.exp(-s)
out['credit']['survival'] = [{'t': t, 'const': math.exp(-0.02 * t), 'piecewise': surv_pw(t)} for t in [0.5, 1, 2.5, 5, 8, 9.5]]
rb = []
for c0, f, yrs, h, rec in [(0.06375, 2, 10, 0.02, 0.4), (0.05, 1, 5, 0.01, 0.4), (0.0, 1, 6, 0.05, 0.3)]:
    t, cf = flows(c0, f, yrs)
    z = np.interp(t, np.arange(1, 11), sp)
    dfv = (1 + z) ** -t
    S = np.exp(-h * t); Sprev = np.concatenate([[1.0], S[:-1]])
    price = float(np.sum(dfv * (S * cf + (Sprev - S) * rec * 100)))
    rf = float(np.sum(dfv * cf))
    zs = brentq(lambda s: float(np.sum(cf * (1 + z + s) ** -t)) - price, -0.05, 1, xtol=1e-15)
    rb.append({'couponRate': c0, 'freq': f, 'years': yrs, 'hazard': h, 'recovery': rec, 'price': price, 'riskFree': rf, 'zSpread': zs})
out['risky'] = rb
mat = np.array([
    [.9000, .0880, .0080, .0020, .0010, .0005, .0005, .0000],
    [.0070, .9050, .0800, .0050, .0010, .0010, .0005, .0005],
    [.0005, .0200, .9150, .0550, .0050, .0025, .0010, .0010],
    [.0002, .0030, .0400, .8950, .0450, .0100, .0040, .0028],
    [.0001, .0010, .0050, .0600, .8300, .0800, .0130, .0109],
    [.0000, .0010, .0030, .0050, .0600, .8300, .0600, .0410],
    [.0000, .0000, .0020, .0050, .0150, .1100, .6000, .2680],
    [0, 0, 0, 0, 0, 0, 0, 1]])
out['migration'] = {'matrix': mat.tolist(), 'm3': np.linalg.matrix_power(mat, 3).tolist(),
                    'cumulative': [[float(np.linalg.matrix_power(mat, y)[i, -1]) for y in range(1, 11)] for i in range(7)]}


# ---------------------------------------------------------------- securitisation
def psa_cpr(speed, month, seas):
    return speed / 100 * 0.06 * min(1.0, (month + seas) / 30)


out['psa'] = [{'speed': s, 'month': m, 'seasoning': se, 'cpr': psa_cpr(s, m, se), 'smm': 1 - (1 - psa_cpr(s, m, se)) ** (1 / 12)}
              for s, m, se in [(100, 1, 0), (100, 15, 0), (100, 30, 0), (100, 31, 0), (100, 200, 0), (300, 10, 0), (300, 30, 0), (50, 12, 0), (100, 10, 20), (100, 1, 29), (150, 5, 12)]]


def pass_through(bal, wac, net, months, speed=100, cpr=None, seas=0):
    r = wac / 12
    rows = []
    b = bal
    for m in range(1, months + 1):
        left = months - m + 1
        pay = b * r * (1 + r) ** left / ((1 + r) ** left - 1) if b > 0 else 0.0
        interest = b * r
        sched = pay - interest
        cp = cpr if cpr is not None else psa_cpr(speed, m, seas)
        sm = 1 - (1 - cp) ** (1 / 12)
        pre = sm * (b - sched)
        rows.append([b, pay, sched, pre, sched + pre, b * net / 12])
        b = b - sched - pre
    a = np.array(rows)
    prin = a[:, 4]
    mo = np.arange(1, months + 1)
    return a, float(np.sum(mo / 12 * prin) / np.sum(prin))


pt = []
for bal, wac, net, months, speed, cpr, seas in [(120e6, 0.065, 0.06, 358, 100, None, 2), (120e6, 0.065, 0.06, 358, 300, None, 2), (120e6, 0.065, 0.06, 358, 50, None, 2),
                                                (100e6, 0.07, 0.065, 360, 100, None, 0), (1e6, 0.06, 0.055, 120, 0, 0.08, 0), (1e6, 0.06, 0.055, 60, 0, None, 0)]:
    a, wal = pass_through(bal, wac, net, months, speed, cpr, seas)
    picks = [0, 1, 11, 29, 59, 119, months - 1]
    pt.append({'balance': bal, 'wac': wac, 'netCoupon': net, 'months': months, 'psa': speed, 'cpr': cpr, 'seasoning': seas, 'wal': wal,
               'rows': {str(i + 1): {'begin': a[i, 0], 'payment': a[i, 1], 'scheduled': a[i, 2], 'prepaid': a[i, 3], 'principal': a[i, 4], 'interest': a[i, 5]} for i in picks if i < months},
               'totalPrincipal': float(a[:, 4].sum()), 'totalInterest': float(a[:, 5].sum())})
    if speed in (100, 300) and bal == 120e6:
        sizes = [('A', 60e6), ('B', 36e6), ('C', 24e6)]
        left = np.array([s for _, s in sizes])
        paid = np.zeros((months, 3))
        for i in range(months):
            p = a[i, 4]
            for j in range(3):
                x = min(left[j], p); paid[i, j] = x; left[j] -= x; p -= x
        mo = np.arange(1, months + 1)
        pt[-1]['tranches'] = [{'name': n, 'size': s, 'wal': float(np.sum(mo / 12 * paid[:, j]) / paid[:, j].sum()),
                               'first': int(mo[paid[:, j] > 1e-9][0]), 'last': int(mo[paid[:, j] > 1e-9][-1])} for j, (n, s) in enumerate(sizes)]
out['passThrough'] = pt

wf = []
tr = [('Senior', 102e6), ('Mezzanine', 12e6), ('Equity', 6e6)]
for loss in [2.4e6, 6e6, 9.6e6, 24e6, 130e6, 0.0]:
    sizes = np.array([s for _, s in tr])
    losses = np.zeros(3); left = loss
    for j in [2, 1, 0]:
        losses[j] = min(sizes[j], max(0.0, left)); left -= losses[j]
    wf.append({'loss': loss, 'losses': losses.tolist(), 'unabsorbed': max(0.0, left)})
out['waterfall'] = {'tranches': [{'name': n, 'size': s} for n, s in tr], 'cases': wf}

json.dump(out, open('tests/fixtures-fixedincome.json', 'w'), indent=1)
print('wrote tests/fixtures-fixedincome.json:', ', '.join(f'{k} {len(v) if isinstance(v, list) else 1}' for k, v in out.items()))
