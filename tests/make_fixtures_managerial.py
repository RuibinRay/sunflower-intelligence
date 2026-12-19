"""Fixtures for tests/managerial.test.mjs: an independent NumPy implementation of the F12 managerial-accounting formulas.

This is NOT a translation of assets/js/core/managerial.js. It is written from the textbook formulas as the lessons
state them (Horngren/Datar/Rajan, Garrison/Noreen/Brewer, CIMA and ACCA conventions), using different routes where it
can: NumPy least squares (lstsq on a design matrix) for cost estimation, np.linalg.solve for indifference points, a
unit-by-unit FIFO walk for absorption against variable costing, the "physical flow then equivalent units" table method
for process costing, brute-force enumeration for the one-constraint product mix, period-by-period loops for budgets,
and the "three-column" (actual / actual input at standard / flexible) layout for every variance. Variances are signed
positive = unfavourable, as the engine's convention says. If the two disagree, one of them misreads a formula.

Run:  python3 tests/make_fixtures_managerial.py   (writes tests/fixtures-managerial.json)
"""
import json
import itertools
import numpy as np

out = {}

# ---------------------------------------------------------------- cost behaviour
pts = [(820, 14120), (910, 14980), (760, 13510), (1040, 16210), (980, 15390), (700, 13300),
       (1120, 16950), (860, 14400), (950, 15600), (1010, 15720)]
xs = np.array([p[0] for p in pts], float); ys = np.array([p[1] for p in pts], float)
lo, hi = int(np.argmin(xs)), int(np.argmax(xs))
b = (ys[hi] - ys[lo]) / (xs[hi] - xs[lo])
out['highLow'] = {'in': [{'x': x, 'y': y} for x, y in pts], 'out': {'variable': b, 'fixed': ys[hi] - b * xs[hi]}}
X = np.column_stack([np.ones_like(xs), xs])
beta, *_ = np.linalg.lstsq(X, ys, rcond=None)
resid = ys - X @ beta
n, k = X.shape
s2 = resid @ resid / (n - k)
cov = s2 * np.linalg.inv(X.T @ X)
r2 = 1 - (resid @ resid) / ((ys - ys.mean()) @ (ys - ys.mean()))
out['costRegression'] = {'in': out['highLow']['in'], 'out': {'fixed': beta[0], 'variable': beta[1], 'r2': r2,
                         'seFixed': float(np.sqrt(cov[0, 0])), 'seVariable': float(np.sqrt(cov[1, 1])), 'sigma': float(np.sqrt(s2))}}
# step cost: one barista shift per 180 transactions a day, $150 a shift
out['stepCost'] = {'in': {'step': 180, 'costPerStep': 150, 'xs': [0, 1, 179, 180, 181, 360, 361, 1000]},
                   'out': [150 * int(np.ceil(x / 180)) for x in [0, 1, 179, 180, 181, 360, 361, 1000]]}

# ---------------------------------------------------------------- CVP
cvp = {'price': 30.0, 'variable': 16.5, 'fixed': 27000.0}
cm = cvp['price'] - cvp['variable']
out['cvp'] = {'in': cvp, 'out': {
    'cm': cm, 'cmRatio': cm / cvp['price'], 'beUnits': cvp['fixed'] / cm, 'beRevenue': cvp['fixed'] / (cm / cvp['price']),
    # after-tax target 9,000 at 25%: (F + 9000/0.75) / cm
    'target': (cvp['fixed'] + 9000 / 0.75) / cm,
    'mosRatio': (2600 - cvp['fixed'] / cm) / 2600, 'dol': (2600 * cm) / (2600 * cm - cvp['fixed'])}}
prods = [('A', 15.0, 9.0, 5), ('B', 36.0, 20.0, 3), ('C', 60.0, 26.0, 2)]
mix = np.array([p[3] for p in prods], float); w = mix / mix.sum()
wcm = float(w @ np.array([p[1] - p[2] for p in prods]))
units = 12000 / wcm
out['multiProduct'] = {'in': {'fixed': 12000, 'products': [{'name': p[0], 'price': p[1], 'variable': p[2], 'mix': p[3]} for p in prods]},
                       'out': {'weightedCm': wcm, 'units': units, 'byUnits': list(units * w), 'revenue': float(units * (w @ np.array([p[1] for p in prods])))}}
# indifference: a.fixed + a.var x = b.fixed + b.var x  → solve [[a.var, -1],[b.var, -1]] [x, c] = [-a.fixed, -b.fixed]
A = np.array([[4.5, -1.0], [35.0, -1.0]]); rhs = np.array([-90000.0, -1000.0])
x, c = np.linalg.solve(A, rhs)
out['indifference'] = {'in': {'a': {'fixed': 90000, 'variable': 4.5}, 'b': {'fixed': 1000, 'variable': 35}}, 'out': {'volume': x, 'cost': c}}

# ---------------------------------------------------------------- job costing and absorption v variable
rate = 18000 / 1200
jobs = {'materials': 640, 'labourHours': 22, 'labourRate': 24, 'rate': rate}
out['job'] = {'in': jobs, 'out': {'total': 640 + 22 * 24 + rate * 22, 'overhead': rate * 22}}
# prorate 1,500 under-applied over WIP 2,000, FG 3,000, COGS 15,000
bal = np.array([2000, 3000, 15000.0])
out['prorate'] = {'in': {'amount': 1500, 'balances': {'wip': 2000, 'fg': 3000, 'cogs': 15000}}, 'out': list(1500 * bal / bal.sum())}

def absorption_unit_walk(opening, opening_rate, produced, sold, price, var, fixed_mfg, denominator, fixed_sell, var_sell):
    r = fixed_mfg / denominator
    # inventory as a FIFO queue of (units, fixed per unit)
    q = [[opening, opening_rate]] if opening else []
    q.append([produced, r])
    fixed_cogs, need = 0.0, sold
    while need > 1e-12:
        take = min(need, q[0][0]); fixed_cogs += take * q[0][1]; q[0][0] -= take; need -= take
        if q[0][0] <= 1e-12: q.pop(0)
    vol = fixed_mfg - r * produced
    abs_oi = sold * price - (sold * var + fixed_cogs + vol) - (sold * var_sell + fixed_sell)
    var_oi = sold * (price - var - var_sell) - fixed_mfg - fixed_sell
    closing_fixed = sum(u * f for u, f in q)
    return {'absorption': abs_oi, 'variable': var_oi, 'closingFixed': closing_fixed, 'diff': abs_oi - var_oi, 'volumeVariance': vol}
av_in = {'opening': 300, 'openingRate': 11.0, 'produced': 5300, 'sold': 5000, 'price': 30, 'variable': 16.0,
         'fixedManufacturing': 63000, 'denominator': 5000, 'fixedSelling': 8000, 'variableSelling': 1.5}
out['absorption'] = {'in': av_in, 'out': absorption_unit_walk(av_in['opening'], av_in['openingRate'], av_in['produced'], av_in['sold'], av_in['price'],
                                                             av_in['variable'], av_in['fixedManufacturing'], av_in['denominator'], av_in['fixedSelling'], av_in['variableSelling'])}

# ---------------------------------------------------------------- process costing (physical flow table, then EU)
def process(opening_units, opening_pct, opening_costs, started, closing_units, closing_pct, normal, abnormal, loss_pct, costs, method):
    els = list(costs.keys())
    completed = opening_units + started - closing_units - normal - abnormal
    res = {'completed': completed, 'eu': {}, 'perEu': {}}
    for e in els:
        op = 1.0 if e == 'transferredIn' else opening_pct[e]
        cp = 1.0 if e == 'transferredIn' else closing_pct[e]
        lp = 1.0 if e == 'transferredIn' else loss_pct
        rows = []  # (units, fraction of this element added THIS period)
        if method == 'fifo':
            rows.append((opening_units, 1 - op))
            rows.append((completed - opening_units, 1.0))
        else:
            rows.append((completed, 1.0))
        rows.append((closing_units, cp)); rows.append((abnormal, lp))
        eu = sum(u * f for u, f in rows)
        pool = costs[e] + (0 if method == 'fifo' else opening_costs.get(e, 0))
        res['eu'][e] = eu; res['perEu'][e] = pool / eu
    pu = sum(res['perEu'].values())
    closing = sum(closing_units * (1.0 if e == 'transferredIn' else closing_pct[e]) * res['perEu'][e] for e in els)
    abn = sum(abnormal * (1.0 if e == 'transferredIn' else loss_pct) * res['perEu'][e] for e in els)
    if method == 'fifo':
        tout = sum(opening_costs.values()) + sum(opening_units * (0 if e == 'transferredIn' else 1 - opening_pct[e]) * res['perEu'][e] for e in els) \
            + (completed - opening_units) * pu
    else:
        tout = completed * pu
    res.update({'perUnit': pu, 'transferredOut': tout, 'closingWip': closing, 'abnormal': abn,
                'toAccountFor': sum(opening_costs.values()) + sum(costs.values())})
    return res
proc_in = {'opening': {'units': 400, 'completion': {'materials': 1.0, 'conversion': 0.5}, 'costs': {'materials': 3800, 'conversion': 520}},
           'started': 6300, 'closing': {'units': 500, 'completion': {'materials': 1.0, 'conversion': 0.4}},
           'normalLoss': 180, 'abnormalLoss': 60, 'lossCompletion': 1.0, 'costs': {'materials': 61500, 'conversion': 7300}}
out['process'] = {}
for m in ('weighted', 'fifo'):
    out['process'][m] = process(400, {'materials': 1.0, 'conversion': 0.5}, {'materials': 3800, 'conversion': 520}, 6300, 500,
                                {'materials': 1.0, 'conversion': 0.4}, 180, 60, 1.0, {'materials': 61500, 'conversion': 7300}, m)
out['process']['in'] = proc_in

# ---------------------------------------------------------------- ABC and TDABC
pools = [('Roasting', 30000, 'hours'), ('Setups', 9680, 'batches'), ('Sourcing', 6000, 'origins'), ('Orders', 7200, 'orders')]
use = {'HB': {'hours': 300, 'batches': 175, 'origins': 3, 'orders': 600}, 'ER': {'hours': 220, 'batches': 135, 'origins': 2, 'orders': 300},
       'SO': {'hours': 80, 'batches': 174, 'origins': 3, 'orders': 300}}
abc_out = {p: 0.0 for p in use}
for name, cost, drv in pools:
    tot = sum(u[drv] for u in use.values())
    for p, u in use.items(): abc_out[p] += cost * u[drv] / tot
kg = {'HB': 2200, 'ER': 1700, 'SO': 1100}
trad = {p: 52880 * kg[p] / sum(kg.values()) for p in kg}
out['abc'] = {'in': {'pools': [{'name': a, 'cost': b, 'driver': c} for a, b, c in pools], 'usage': use, 'kg': kg}, 'out': {'abc': abc_out, 'traditional': trad}}
acts = [('Pick and pack', 6), ('Label', 1.5), ('Customer query', 9)]
ev = {'Pick and pack': 9000, 'Label': 9000, 'Customer query': 1100}
cap_min, cap_cost = 120000, 36000
cpm = cap_cost / cap_min
used = sum(m * ev[a] for a, m in acts)
out['tdabc'] = {'in': {'capacityCost': cap_cost, 'practicalMinutes': cap_min, 'activities': [{'name': a, 'minutesPerEvent': m} for a, m in acts], 'events': ev},
                'out': {'costPerMinute': cpm, 'assigned': used * cpm, 'unused': cap_cost - used * cpm, 'rates': {a: m * cpm for a, m in acts}}}

# ---------------------------------------------------------------- relevant costs
out['makeOrBuy'] = {'in': {'units': 52000, 'variable': 0.62, 'avoidableFixed': 4000, 'buyPrice': 1.05, 'opportunityCost': 6000},
                    'out': {'make': 52000 * 0.62 + 4000 + 6000, 'buy': 52000 * 1.05}}
out['specialOrder'] = {'in': {'units': 600, 'price': 26, 'variable': 15.8, 'incrementalFixed': 900, 'displacedContribution': 0},
                       'out': {'gain': 600 * (26 - 15.8) - 900, 'minimumPrice': 15.8 + 900 / 600}}
# one scarce resource, brute force over a fine grid of integer plans
cprods = [('P', 12.0, 2.0, 300), ('Q', 20.0, 5.0, 200), ('R', 9.0, 1.0, 400)]
capacity = 1500
best = (-1, None)
for p in range(0, 301, 5):
    for q in range(0, 201, 5):
        left = capacity - 2 * p - 5 * q
        if left < 0: continue
        r = min(400, left)
        val = 12 * p + 20 * q + 9 * r
        if val > best[0]: best = (val, (p, q, r))
out['constrainedMix'] = {'in': {'capacity': capacity, 'products': [{'name': a, 'cm': b, 'use': c, 'maxDemand': d} for a, b, c, d in cprods]},
                         'out': {'contribution': best[0], 'units': dict(zip('PQR', best[1]))}}

# ---------------------------------------------------------------- budgets (period loops)
sales = [1100, 1200, 1200, 1500]
closing = [0.1 * s for s in sales[1:]] + [0.1 * 1150]
prod, open_ = [], 80
for t, s in enumerate(sales):
    prod.append(s + closing[t] - open_); open_ = closing[t]
need = [p * 1.19 for p in prod]
cl_raw = [0.25 * n for n in need[1:]] + [0.25 * 1150 * 1.19]
pur, o = [], 300
for t, n in enumerate(need):
    pur.append(n + cl_raw[t] - o); o = cl_raw[t]
credit = [30000, 34000, 33000, 41000]
pattern = [0.6, 0.38]
rec = [12000 + 0, 0, 0, 0]
rec = [(12000 if t == 0 else 0) + sum(pattern[k] * credit[t - k] for k in range(len(pattern)) if t - k >= 0) for t in range(4)]
out['budgets'] = {'in': {'sales': sales, 'ratio': 0.1, 'next': 1150, 'openingFinished': 80, 'yield': 1.19, 'rawRatio': 0.25, 'nextNeed': 1150 * 1.19,
                         'openingRaw': 300, 'credit': credit, 'pattern': pattern, 'openingAR': [12000]},
                  'out': {'production': prod, 'purchases': pur, 'receipts': rec, 'closingAR': 0.38 * 41000, 'badDebts': 0.02 * sum(credit)}}

# ---------------------------------------------------------------- variances (three-column layout)
# materials, price at purchase
AQp, AQu, AP, SP, SQ = 6500.0, 6386.0, 9.62, 9.40, 6300.0
out['materials'] = {'in': {'sq': SQ, 'sp': SP, 'aq': AQu, 'ap': AP, 'purchased': AQp},
                    'out': {'price': AQp * AP - AQp * SP, 'usage': AQu * SP - SQ * SP, 'priceAtUsage': AQu * AP - AQu * SP}}
# mix and yield: two inputs
inputs = [('Brazil', 8.2, 0.6, 400.0), ('Colombia', 10.4, 0.25, 260.0), ('Ethiopia', 12.6, 0.15, 95.0)]
AT = sum(i[3] for i in inputs); output = 630.0; ST = output * 1.19
mixv = sum((q - AT * s) * p for _, p, s, q in inputs)
yldv = sum((AT - ST) * s * p for _, p, s, q in inputs)
usage = sum(q * p for _, p, s, q in inputs) - sum(ST * s * p for _, p, s, q in inputs)
out['mixYield'] = {'in': {'inputs': [{'name': n, 'sp': p, 'stdShare': s, 'actualQty': q} for n, p, s, q in inputs], 'standardYield': 1 / 1.19, 'actualOutput': output},
                   'out': {'mix': mixv, 'yield': yldv, 'usage': usage}}
AH, AR, SH, SR = 590.0, 25.6, 566.6, 25.0
out['labour'] = {'in': {'sh': SH, 'sr': SR, 'ah': AH, 'ar': AR}, 'out': {'rate': AH * AR - AH * SR, 'efficiency': AH * SR - SH * SR}}
out['voh'] = {'in': {'sh': SH, 'ah': AH, 'rate': 6, 'actual': 3700}, 'out': {'spending': 3700 - AH * 6, 'efficiency': (AH - SH) * 6}}
out['foh'] = {'in': {'budget': 63000, 'actual': 65400, 'rate': 12.6, 'standardBaseForActualOutput': 5300},
              'out': {'spending': 65400 - 63000, 'volume': 63000 - 12.6 * 5300}}
# sales variances, three products, CM basis
bud = [('HB', 30.0, 1300, 14.0), ('ER', 29.0, 400, 13.5), ('SO', 38.0, 550, 18.0)]
act = [('HB', 29.5, 1500), ('ER', 29.0, 500), ('SO', 38.4, 600)]
BQ = sum(b[2] for b in bud); AQ = sum(a[2] for a in act)
sv = {'price': 0, 'volume': 0, 'mix': 0, 'quantity': 0}
for (n, bp, bu, bcm), (_, ap, au) in zip(bud, act):
    sv['price'] += (bp - ap) * au
    sv['volume'] += (bu - au) * bcm
    # mix: actual units at actual mix − actual units at budget mix, at budget CM (sign flipped to adverse-positive)
    sv['mix'] += -((au - AQ * bu / BQ) * bcm)
    sv['quantity'] += -((AQ * bu / BQ - bu) * bcm)
out['sales'] = {'in': {'budget': [{'name': n, 'price': p, 'units': u, 'cm': c} for n, p, u, c in bud], 'actual': [{'name': n, 'price': p, 'units': u} for n, p, u in act]},
                'out': sv}
wcm_b = sum(b[2] * b[3] for b in bud) / BQ
out['market'] = {'in': {'budgetSize': 90000, 'budgetShare': BQ / 90000, 'actualSize': 100000, 'actualShare': AQ / 100000, 'budgetCmPerUnit': wcm_b},
                 'out': {'size': -(100000 - 90000) * (BQ / 90000) * wcm_b, 'share': -(AQ / 100000 - BQ / 90000) * 100000 * wcm_b}}

# ---------------------------------------------------------------- performance
out['transfer'] = {'in': {'units': 2700, 'prices': [25.5, 30, 36.5], 'sellerVar': 15.9, 'sellerFixed': 30000, 'buyerRevenue': 160000, 'buyerOther': 50000},
                   'out': [{'seller': 2700 * tp - (2700 * 15.9 + 30000), 'buyer': 160000 - 2700 * tp - 50000} for tp in [25.5, 30, 36.5]]}
out['roiRi'] = {'in': {'income': 21000, 'assets': 80000, 'revenue': 170000, 'rate': 0.12}, 'out': {'roi': 21000 / 80000, 'margin': 21000 / 170000, 'turnover': 170000 / 80000, 'ri': 21000 - 0.12 * 80000}}
meas = [('Financial', 'ROI', 0.20, 0.24, 2, True), ('Customer', 'On-time', 0.95, 0.91, 1, True), ('Process', 'Yield loss', 0.16, 0.17, 1, False),
        ('Learning', 'Training hours', 40, 52, 1, True)]
att = [min(1.2, (a / t) if h else (t / a)) for _, _, t, a, _, h in meas]
wts = [m[4] for m in meas]
out['scorecard'] = {'in': [{'perspective': p, 'name': n, 'target': t, 'actual': a, 'weight': w_, 'higherIsBetter': h} for p, n, t, a, w_, h in meas],
                    'out': {'attainment': att, 'score': float(np.dot(att, wts) / sum(wts))}}


def clean(o):
    if isinstance(o, dict): return {k: clean(v) for k, v in o.items()}
    if isinstance(o, (list, tuple)): return [clean(v) for v in o]
    if isinstance(o, (np.floating, np.integer)): return o.item()
    return o

with open('tests/fixtures-managerial.json', 'w') as f:
    json.dump(clean(out), f, indent=1)
print('wrote tests/fixtures-managerial.json', len(out), 'groups')
