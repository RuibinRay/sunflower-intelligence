"""Fixtures for tests/institutions.test.mjs: an independent Python implementation of the F13 engine's formulas.

This is NOT a translation of assets/js/core/institutions.js. It takes a different route wherever one exists: exact
fractions for the accounting ratios; linear programming (HiGHS) for fire sales and for the liquidity-ratio cap; root
finding (brentq) for breaking points, premiums, margin-call prices, implied rates and thresholds; a full covariance
matrix for a pool's risk; share-by-share filling of an order; scipy.stats.linregress for the market model; the
rank-dependent ("decumulative") form of prospect theory; a recurrence in equity alone for deleveraging; a search over
every subset of banks for contagion; and cash flows followed deposit by deposit for the currency relations. If the two
disagree, one of them misreads a formula.

Each fixture is { "in": the arguments, "out": what the engine should return (only the keys given are compared) }.
Run:  python3 tests/make_fixtures_institutions.py   (writes tests/fixtures-institutions.json; a few seconds)
"""
from fractions import Fraction as F
from itertools import combinations
from pathlib import Path
import json
import math
import numpy as np
from scipy import stats
from scipy.optimize import brentq, linprog

rng = np.random.default_rng(13)
out = {}
N = 24
U = lambda a, b, d=4: round(float(rng.uniform(a, b)), d)
I = lambda a, b: int(rng.integers(a, b + 1))
fr = lambda x: F(str(x))
root = lambda f, a, b: float(brentq(f, a, b, xtol=1e-14, rtol=1e-14, maxiter=500))


def fixtures(name, make, solve, extra=(), n=N):
    rows = []
    for args in [*extra, *(make() for _ in range(n))]:
        args = args if isinstance(args, list) else [args]
        rows.append({'in': args, 'out': solve(*args)})
    out[name] = rows


# ================================================================ banks
def bank_income(a):
    g = {k: fr(v) for k, v in a.items()}
    pretax = g['interestIncome'] + g['fees'] - g['interestExpense'] - g['provision'] - g['costs']
    keep = pretax - (g['taxRate'] * pretax if pretax > 0 else 0)
    margin = g['interestIncome'] - g['interestExpense']
    return {k: float(v) for k, v in dict(nii=margin, preTax=pretax, netIncome=keep, tax=pretax - keep, nim=margin / g['earningAssets'], roa=keep / g['assets'],
            roe=keep / g['equity'], multiplier=g['assets'] / g['equity'], efficiency=g['costs'] / (margin + g['fees'])).items()}


COASTLINE = dict(interestIncome=69.0, interestExpense=25.4, provision=2.6, fees=9.4, costs=34.8, taxRate=0.25, earningAssets=1315, assets=1380, equity=102)
fixtures('bankIncome', lambda: dict(interestIncome=U(40, 90, 1), interestExpense=U(10, 60, 1), provision=U(0, 25, 1), fees=U(1, 20, 1), costs=U(10, 60, 1), taxRate=U(.15, .3, 2),
         earningAssets=U(900, 1600, 0), assets=U(1700, 1900, 0), equity=U(60, 200, 0)), bank_income, [COASTLINE])

C_ITEMS = [dict(amount=240, weight=.2), dict(amount=204, weight=.5), dict(amount=716, weight=1), dict(amount=58, weight=1), dict(amount=90, weight=1, conversion=.4)]
def weighted(items):
    A = np.array([i['amount'] for i in items], float); W = np.diag([i['weight'] for i in items]); K = np.array([i.get('conversion', 1) for i in items], float)
    return {'total': float(A @ W @ K)}
fixtures('rwa', lambda: [[dict(amount=U(0, 500, 1), weight=float(rng.choice([0, .2, .5, 1, 1.5])), conversion=float(rng.choice([.1, .4, .5, 1]))) for _ in range(I(1, 7))]], weighted, [[C_ITEMS]])


def capital(a):
    g = {k: fr(v) for k, v in a.items()}
    w = g['rwa']
    # marked: start from book equity (which already carries the available-for-sale loss) and take the other loss after tax
    marked = g['equity'] - g['goodwill'] - g['htmLoss'] + g['htmLoss'] * g['taxRate']
    cet1 = marked + g['htmLoss'] * (1 - g['taxRate']) + g['unrealisedLoss']
    return {k: float(v) for k, v in dict(cet1=cet1, tier1=cet1 + g['at1'], total=cet1 + g['at1'] + g['tier2'], cet1Ratio=cet1 / w, tier1Ratio=(cet1 + g['at1']) / w,
            totalRatio=(cet1 + g['at1'] + g['tier2']) / w, leverage=(cet1 + g['at1']) / g['assets'], marked=marked, markedRatio=marked / w).items()}
fixtures('capitalRatios', lambda: dict(equity=U(50, 800, 1), unrealisedLoss=U(0, 80, 1), goodwill=U(0, 50, 1), at1=U(0, 50, 1), tier2=U(0, 90, 1), rwa=U(700, 6000, 1), assets=U(1000, 9000, 1), htmLoss=U(0, 300, 1), taxRate=U(0, .3, 2)),
         capital, [dict(equity=105, unrealisedLoss=9, goodwill=6, at1=0, tier2=28, rwa=960, assets=1400, htmLoss=34, taxRate=.25), dict(equity=560, unrealisedLoss=75, goodwill=40, at1=0, tier2=165.625, rwa=5250, assets=8400, htmLoss=270, taxRate=.25)])


def headroom(a):
    ratio = lambda loss: (a['cet1'] - loss * (1 - a['taxRate'])) / a['rwa'] - a['floor']
    loss = root(ratio, -1e5, 1e5)
    return {'preTaxLoss': loss, 'capital': loss * (1 - a['taxRate'])}
fixtures('lossHeadroom', lambda: dict(cet1=U(50, 700, 1), rwa=U(700, 6000, 1), floor=U(.04, .1, 3), taxRate=U(0, .3, 2)), headroom, [dict(cet1=108, rwa=960, floor=.07, taxRate=.25)])


def coverage(a):
    l2 = a['level2a'] * (1 - a['haircut'])
    # maximise counted level 2 subject to level2 <= 0.4 (level1 + level2)
    r = linprog([-1], A_ub=[[0.6]], b_ub=[0.4 * a['level1']], bounds=[(0, l2)], method='highs')
    outflow = float(np.dot([o['amount'] for o in a['outflows']], [o['rate'] for o in a['outflows']]))
    net = max(outflow - a['inflows'], outflow / 4)
    return {'hqla': a['level1'] + float(r.x[0]), 'outflow': outflow, 'net': net, 'ratio': (a['level1'] + float(r.x[0])) / net}
C_OUT = [dict(amount=x, rate=y) for x, y in [(620, .03), (186, .1), (130, .25), (108, .1), (160, .4), (20, 1), (90, .1)]]
fixtures('lcr', lambda: dict(level1=U(20, 300, 1), level2a=U(0, 400, 1), haircut=.15, outflows=[dict(amount=U(10, 900, 1), rate=U(.03, 1, 2)) for _ in range(I(1, 6))], inflows=U(0, 400, 1)),
         coverage, [dict(level1=188, level2a=138, haircut=.15, outflows=C_OUT, inflows=12)])

def gap(a):
    after = 0
    for l in a['liabilities']: after += l['amount'] * l['beta'] * a['change']
    return {'change': a['assets'] * a['change'] - after, 'gap': a['assets'] - after / a['change']}
fixtures('incomeGap', lambda: dict(assets=U(100, 900, 1), liabilities=[dict(amount=U(10, 900, 1), beta=U(0, 1, 2)) for _ in range(3)], change=float(rng.choice([-.02, -.01, .005, .01]))), gap,
         [dict(assets=388, liabilities=[dict(amount=720, beta=.4), dict(amount=190, beta=1), dict(amount=60, beta=1)], change=.01)])

# ================================================================ runs and fire sales
def run(a):
    b = np.array([a['borrow'].get(str(i), 0) for i in range(len(a['flows']))], float)
    level = a['reserves'] + np.cumsum(b - np.array(a['flows'], float))
    under = np.flatnonzero(level < -1e-9)
    return {'net': float(np.sum(a['flows'])), 'short': int(under[0]) if len(under) else None, 'low': float(min(a['reserves'], level.min())), 'rows': [{'reserves': float(x)} for x in level]}
fixtures('runPath', lambda: dict(reserves=I(20, 120), flows=[I(-10, 40) for _ in range(6)], borrow={str(I(0, 5)): I(0, 80)}), run,
         [dict(reserves=78, flows=[21, 34, 18, 6, -5], borrow={'1': 60}), dict(reserves=78, flows=[21, 34, 18, 6, -5], borrow={})])


def fire(a):
    """Choose what to sell so that the cash is raised at the least loss. With loss rates rising along the layers, the
    cheapest plan is the one the engine follows, so the linear programme must agree with it."""
    L, d = a['layers'], a['discount']
    rate = [l['loss'] / l['cash'] for l in L] + [d / (1 - d) if d < 1 else 0]
    room = [l['cash'] for l in L] + [a['loans'] * (1 - d)]
    raised = min(a['withdrawals'], sum(room))
    r = linprog(rate, A_eq=[[1] * len(room)], b_eq=[raised], bounds=[(0, c) for c in room], method='highs')
    x = r.x
    loan_loss, layer_loss = float(x[-1] * rate[-1]), float(np.dot(x[:-1], rate[:-1]))
    unmet = a['withdrawals'] - raised
    marked = a['equity'] - a['unrealised'] - loan_loss
    return {'loanLoss': loan_loss, 'layerLoss': layer_loss, 'bookEquity': a['equity'] - layer_loss - loan_loss, 'markedEquity': marked, 'loansSold': float(x[-1]) + loan_loss,
            'unmet': unmet if unmet > 1e-9 else 0, 'solvent': bool(marked >= -1e-9 and unmet <= 1e-9)}
def fire_case():
    c = [I(20, 400) for _ in range(3)]
    return dict(withdrawals=I(0, 1500), layers=[dict(name='cash', cash=c[0], loss=0), dict(name='b1', cash=c[1], loss=round(c[1] * U(.01, .05), 3)), dict(name='b2', cash=c[2], loss=round(c[2] * U(.06, .15), 3))],
                discount=U(.2, .7, 2), loans=I(300, 2500), equity=I(40, 500), unrealised=I(0, 60))
C_LAYERS = [dict(name='reserves', cash=78, loss=0), dict(name='afs', cash=120, loss=0), dict(name='htm', cash=128, loss=22)]
S_LAYERS = [dict(name='cash', cash=420, loss=0), dict(name='afs', cash=900, loss=0), dict(name='htm', cash=841, loss=159)]
fixtures('fireSale', fire_case, fire, [*[dict(withdrawals=w, layers=C_LAYERS, discount=d, loans=920, equity=105, unrealised=34) for w in (74, 200, 326, 398) for d in (.25, .5)],
         *[dict(withdrawals=3300, layers=S_LAYERS, discount=d, loans=5200, equity=560, unrealised=270) for d in (.2, .3)]])
fixtures('breakingDiscount', lambda: dict(need=U(1, 900, 1), equity=U(1, 400, 1)), lambda a: root(lambda d: a['equity'] - a['need'] * d / (1 - d), 0, 1 - 1e-12), [dict(need=72, equity=71), dict(need=1139, equity=290), dict(need=989, equity=440)])
fixtures('breakingRun', lambda: dict(liquid=U(50, 900, 1), equity=U(1, 400, 1), discount=U(.05, .9, 2)), lambda a: root(lambda w: a['equity'] - (w - a['liquid']) * a['discount'] / (1 - a['discount']), 0, 1e6), [dict(liquid=326, equity=71, discount=.5), dict(liquid=326, equity=71, discount=.25)])
fixtures('borrowingCapacity', lambda: [[dict(value=U(1, 900, 1), advance=U(.3, 1, 2)) for _ in range(3)]], lambda xs: float(sum(fr(x['value']) * fr(x['advance']) for x in xs)), [[[dict(value=248, advance=.95), dict(value=920, advance=.7)]]])

# ================================================================ policy
fixtures('taylor', lambda: dict(inflation=U(-1, 9, 1), gap=U(-5, 4, 1), neutral=U(0, 2.5, 1), target=2, a=float(rng.choice([.5, 1])), b=float(rng.choice([.5, 1]))),
         lambda a: float(fr(a['neutral']) - fr(a['a']) * fr(a['target']) + (1 + fr(a['a'])) * fr(a['inflation']) + fr(a['b']) * fr(a['gap'])),
         [dict(inflation=2.9, gap=.5, neutral=x, target=2, a=.5, b=.5) for x in (1, 2, .5)] + [dict(inflation=3, gap=1, neutral=2, target=2, a=.5, b=.5)])
def real(a):
    baskets_now = 1000 / 50; baskets_later = 1000 * (1 + a['nominal']) / (50 * (1 + a['inflation']))
    return {'exact': baskets_later / baskets_now - 1, 'approx': a['nominal'] - a['inflation']}
fixtures('realRate', lambda: dict(nominal=U(-.01, .15), inflation=U(-.02, .12)), real, [dict(nominal=.04625, inflation=.029), dict(nominal=.04625, inflation=.024)])
fixtures('billPrice', lambda: dict(face=1000, rate=U(-.01, .12), T=U(.05, 1, 2)), lambda a: root(lambda p: p + p * a['rate'] * a['T'] - a['face'], 1, 5000), [dict(face=1000, rate=r, T=1) for r in (.045, .0475, .05)])

# ================================================================ insurance
def pool(a):
    second = a['p'] * (a['severity'] ** 2 + (a['severityCv'] * a['severity']) ** 2)
    mean_, var = a['p'] * a['severity'], second - (a['p'] * a['severity']) ** 2
    cov = np.full((a['n'], a['n']), a['rho'] * var); np.fill_diagonal(cov, var)
    w = np.full(a['n'], 1 / a['n'])
    s = math.sqrt(w @ cov @ w)
    return {'expected': mean_, 'sdOne': math.sqrt(var), 'sdMean': s, 'cv': s / mean_}
fixtures('poolStats', lambda: dict(p=U(.005, .3), severity=U(500, 50000, 0), n=I(1, 900), rho=float(rng.choice([0, .01, .05, .3, 1])), severityCv=float(rng.choice([0, .5, 1]))), pool,
         [dict(p=.03, severity=32500, n=n, rho=r, severityCv=0) for n in (1, 100, 400, 2500) for r in (0, .01)])
sim = np.random.default_rng(7)
claims = sim.binomial(400, .03, 200_000)
out['poolSimulation'] = [{'in': [dict(p=.03, severity=32500, n=400, rho=0, severityCv=.5)], 'sdMean': float((sim.gamma(4 * np.maximum(claims, 1e-12), 32500 / 4) / 400).std())}]
fixtures('poolCapital', lambda: dict(sdMean=U(10, 6000, 1), tail=U(.001, .2)), lambda a: float(stats.norm.isf(a['tail'], scale=a['sdMean'])), [dict(sdMean=277.2, tail=.005)])
fixtures('grossPremium', lambda: dict(expected=U(100, 5000, 0), expenseRatio=U(0, .4, 2), marginRatio=U(0, .1, 2)), lambda a: root(lambda P: P - a['expected'] - P * a['expenseRatio'] - P * a['marginRatio'], 0, 1e5), [dict(expected=975, expenseRatio=.31, marginRatio=.04)])
def combined(a):
    g = {k: fr(v) for k, v in a.items()}; keep = g['premiums'] - g['losses'] - g['expenses']
    return {k: float(v) for k, v in dict(claims=g['losses'] / g['premiums'], expense=g['expenses'] / g['premiums'], combined=1 - keep / g['premiums'], underwriting=keep, result=keep + g['investment']).items()}
fixtures('combinedRatio', lambda: dict(premiums=U(10, 90, 1), losses=U(5, 90, 1), expenses=U(2, 30, 1), investment=U(0, 9, 1)), combined, [dict(premiums=48, losses=31.2, expenses=14.88, investment=0), dict(premiums=48, losses=38.4, expenses=14.88, investment=3.6)])
def claim(a):
    """Breakwater's order: scale for underinsurance, take the deductible off, cap at the sum insured."""
    loss = pay = fr(a['loss'])
    if a['clause'] > 0:
        needed = fr(a['clause']) * fr(a['value'])
        if fr(a['insured']) < needed: pay = loss * fr(a['insured']) / needed
    pay = pay - fr(a['deductible'])
    if pay < 0: pay = F(0)
    pay -= pay * fr(a['share'])
    if pay > fr(a['insured']): pay = fr(a['insured'])
    return {'payment': float(pay), 'borne': float(loss - pay)}
fixtures('claimPayment', lambda: dict(loss=I(100, 90000), deductible=I(0, 5000), share=float(rng.choice([0, .1, .2])), value=I(40000, 100000), insured=I(20000, 90000), clause=float(rng.choice([0, .8, .9, 1]))), claim,
         [dict(loss=18400, deductible=2500, share=0, value=75000, insured=i, clause=.8) for i in (45000, 60000, 75000)] + [dict(loss=1200, deductible=2500, share=0, value=75000, insured=45000, clause=.8), dict(loss=75000, deductible=2500, share=0, value=75000, insured=60000, clause=.8)])
def spiral(a):
    """With willingness proportional to expected loss, low risks leave first: the survivors are the largest group of the
    highest risks in which the lowest is still willing to pay the group's average."""
    g = sorted(a['groups'], key=lambda x: x['expected'])
    for k in range(len(g)):
        price = np.average([x['expected'] for x in g[k:]], weights=[x['share'] for x in g[k:]])
        if g[k]['willing'] >= price - 1e-9: return {'price': float(price), '_members': sorted(x['name'] for x in g[k:])}
def spiral_case():
    k = float(rng.choice([1.05, 1.2, 1.5, 2])); e = sorted(I(100, 4000) for _ in range(I(2, 6)))
    return dict(groups=[dict(name=f'g{i}', share=U(.05, 1, 2), expected=x, willing=round(k * x, 6)) for i, x in enumerate(e)])
AS = lambda s: dict(groups=[dict(name='low', share=1 - s, expected=500, willing=750), dict(name='high', share=s, expected=2000, willing=3000)])
fixtures('poolSpiral', spiral_case, spiral, [AS(.25), AS(.1), AS(.16), AS(.17)])
def prevention(a):
    before, after = .5, .5 - a['dp']
    owner = lambda p: p * min(a['deductible'], a['severity'])
    return {'social': (before - after) * a['severity'] - a['cost'], 'owner': owner(before) - owner(after) - a['cost'], 'breakDeductible': root(lambda D: a['dp'] * D - a['cost'], 0, 1e9)}
fixtures('preventionGain', lambda: dict(dp=U(.001, .05, 3), severity=I(1000, 60000), deductible=I(0, 9000), cost=I(5, 900)), prevention, [dict(dp=.015, severity=32500, deductible=d, cost=60) for d in (2500, 5000)])

# ================================================================ markets
def book(a):
    s = 1 if a['side'] == 'buy' else -1
    each = np.repeat([l['price'] for l in a['levels']], [l['size'] for l in a['levels']])       # one entry per share
    if a['limit'] is not None: each = each[s * (each - a['limit']) <= 1e-9]
    got = each[:a['size']]
    o = {'filled': len(got), 'unfilled': a['size'] - len(got)}
    if len(got): o.update(average=float(got.mean()), worst=float(got[-1]), effectiveSpread=float(2 * abs(got.mean() - a['mid'])), cost=float(np.abs(got - a['mid']).sum()))
    return o
def book_case():
    side = str(rng.choice(['buy', 'sell'])); s = 1 if side == 'buy' else -1; mid = U(20, 90, 2)
    steps = np.cumsum([I(1, 6) for _ in range(4)]) / 100
    return dict(levels=[dict(price=round(mid + s * float(x), 2), size=I(1, 30) * 100) for x in steps], size=I(1, 90) * 100, mid=mid, side=side, limit=None if rng.random() < .6 else round(mid + s * float(steps[I(0, 3)]), 2))
ASKS = [dict(price=p, size=q) for p, q in [(58.26, 400), (58.28, 600), (58.31, 900), (58.35, 1500)]]
BIDS = [dict(price=p, size=q) for p, q in [(58.22, 500), (58.19, 700), (58.15, 800), (58.10, 2000)]]
fixtures('walkBook', book_case, book, [dict(levels=ASKS, size=q, mid=58.24, side='buy', limit=l) for q, l in [(200, None), (1500, None), (1500, 58.28), (9000, None)]] + [dict(levels=BIDS, size=1500, mid=58.24, side='sell', limit=None)])
def parts(a):
    # a dealer takes the other side, then unwinds at the later mid: what the dealer keeps is the realised spread
    q = 1 if a['side'] == 'buy' else -1
    keeps, total = q * (a['price'] - a['midLater']), q * (a['price'] - a['mid'])
    return {'realised': 2 * keeps, 'effective': 2 * total, 'impact': 2 * (total - keeps)}
fixtures('spreadParts', lambda: dict(side=str(rng.choice(['buy', 'sell'])), price=U(20, 90, 3), mid=U(20, 90, 3), midLater=U(20, 90, 3)), parts)
def net(owed):
    O = np.array(owed, float); np.fill_diagonal(O, 0); D = O.T - O; position = D.sum(axis=1)
    return {'gross': float(O.sum()), 'bilateral': float(np.abs(D).sum() / 2), 'net': position.tolist(), 'multilateral': float(np.abs(position).sum() / 2)}
fixtures('netting', lambda: [[[0 if i == j else I(0, 99) for j in range(5)] for i in range(5)]], net, [[[[0, 90, 40, 10], [70, 0, 55, 30], [25, 60, 0, 45], [20, 15, 50, 0]]]])
def fall(a):
    top = np.cumsum([0] + [l['amount'] for l in a['layers']])
    return {'rows': [{'used': float(np.clip(a['loss'] - lo, 0, hi - lo))} for lo, hi in zip(top, top[1:])], 'uncovered': float(max(0, a['loss'] - top[-1]))}
fixtures('waterfall', lambda: dict(loss=I(0, 120), layers=[dict(name=str(i), amount=I(0, 40)) for i in range(4)]), fall, [dict(loss=34, layers=[dict(name=k, amount=v) for k, v in [('margin', 22), ('own share', 5), ('CCP', 3), ('members', 40)]])])

# ================================================================ event studies, news, luck
def study(a):
    d = {k: (m, s) for k, m, s in zip(a['days'], a['market'], a['stock'])}
    est = np.array([d[k] for k in range(a['estimation'][0], a['estimation'][1] + 1)])
    if a['model'] == 'market':
        f = stats.linregress(est[:, 0], est[:, 1]); alpha, beta = float(f.intercept), float(f.slope)
        # the slope's standard error gives back the residual sd
        spread = float(f.stderr) * math.sqrt(((est[:, 0] - est[:, 0].mean()) ** 2).sum())
    else:
        alpha, beta = 0.0, 1.0; spread = float(stats.tstd(est[:, 1] - est[:, 0]))
    res = []
    for lo, hi in a['windows']:
        car = math.fsum(d[k][1] - (alpha + beta * d[k][0]) for k in range(lo, hi + 1))
        res.append({'car': car, 't': car / math.sqrt((hi - lo + 1) * spread ** 2), 'days': hi - lo + 1})
    return {'alpha': alpha, 'beta': beta, 'sd': spread, 'windows': res}
def study_case():
    days = list(range(-60, 11)); m = np.round(rng.normal(.0003, .01, 71), 4); s = np.round(rng.uniform(.5, 1.5) * m + rng.normal(0, .015, 71), 4)
    return dict(market=m.tolist(), stock=s.tolist(), days=days, estimation=[-60, -11], windows=[[0, 0], [-1, 1], [-10, 10], [1, 10]], model=str(rng.choice(['adjusted', 'market'])))
fixtures('eventStudy', study_case, study, n=12)
# the published datasets, read back from the generated file
text = (Path(__file__).resolve().parents[1] / 'assets/js/data/study/f13/data.js').read_text()
grab = lambda name: json.loads(text.split(f'export const {name} = ')[1].split(';\n')[0])
datasets = {}
for name, est, wins in [('HARBOURLINE_DAYS', [-130, -11], [[0, 0], [0, 1], [-1, 1], [-10, -1], [1, 10], [-10, 10]]), ('SANDERLING_DAYS', [-140, -21], [[0, 0], [-1, 1], [-10, -1], [2, 10]])]:
    rows = grab(name)
    datasets[name] = {m: study(dict(days=[r[1] for r in rows], market=[r[2] for r in rows], stock=[r[3] for r in rows], estimation=est, windows=wins, model=m)) | {'estimation': est, 'win': wins} for m in ('adjusted', 'market')}
out['datasets'] = datasets

def news(a):
    base = 100.0; with_news = base + a['value'] / a['shares']; before = (1 - a['probability']) * base + a['probability'] * with_news     # price = expected value
    return {'full': with_news - base, 'priced': before - base, 'move': with_news - before, 'ifNot': base - before}
fixtures('newsMove', lambda: dict(value=U(-90, 90, 1), shares=U(5, 90, 0), probability=U(0, 1, 2)), news, [dict(value=54, shares=18, probability=.4)])
fixtures('luck', lambda: dict(n=I(1, 3000), p=U(.01, .7, 2), years=I(1, 12)),
         lambda a: {'expected': float(stats.binom.mean(a['n'], a['p'] ** a['years'])), 'atLeastOne': float(stats.binom.sf(0, a['n'], a['p'] ** a['years'])), 'each': float(stats.binom.pmf(a['years'], a['years'], a['p']))},
         [dict(n=1000, p=.5, years=10), dict(n=20, p=.05, years=1)])

# ================================================================ prospect theory
GAIN, LOSS = .61, .69
v = lambda x: math.copysign(abs(x) ** .88, x) * (2.25 if x < 0 else 1)
w = lambda p, g: 0.0 if p <= 0 else 1.0 if p >= 1 else math.exp(g * math.log(p) - math.log(p ** g + (1 - p) ** g) / g)
def prospect(outcomes):
    """Rank-dependent form: V = sum over steps of [v(x_k) - v(x_{k-1})] x w(P(X >= x_k)) for gains, mirrored for losses."""
    total = 0.0
    for sign, g in ((1, GAIN), (-1, LOSS)):
        levels = sorted({abs(o['x']) for o in outcomes if o['x'] * sign > 0})
        last = 0.0
        for x in levels:
            tail = math.fsum(o['p'] for o in outcomes if o['x'] * sign >= x - 1e-12)
            total += (v(sign * x) - last) * w(tail, g); last = v(sign * x)
    return total
def outcomes_case():
    k = I(1, 5); p = rng.dirichlet(np.ones(k + 1))[:k]
    return [[dict(x=I(-3000, 3000), p=round(float(q), 4)) for q in p]]
fixtures('ptProspect', outcomes_case, prospect, [[[dict(x=1000, p=.5)]], [[dict(x=-1000, p=.5)]], [[dict(x=-32500, p=.03)]], [[dict(x=5000, p=.01)]], [[dict(x=600, p=.5), dict(x=-600, p=.5)]]])
fixtures('ptValue', lambda: [I(-5000, 5000)], v, [[100], [-100], [0]])
fixtures('ptWeight', lambda: [U(0, 1), float(rng.choice([.61, .69, 1]))], w, [[0, .61], [1, .69], [.03, .69], [.01, .61]])
fixtures('certaintyEquivalent', lambda: [U(-900, 900, 2)], lambda t: root(lambda x: v(x) - t, -1e6, 1e6))
def realised(rows):
    M = np.array([[r['realisedGains'], r['paperGains'], r['realisedLosses'], r['paperLosses']] for r in rows]).sum(axis=0)
    return {'pgr': float(M[0] / M[:2].sum()), 'plr': float(M[2] / M[2:].sum()), 'ratio': float(M[0] * M[2:].sum() / (M[2] * M[:2].sum()))}
fixtures('disposition', lambda: [[dict(realisedGains=I(1, 9), paperGains=I(5, 40), realisedLosses=I(1, 9), paperLosses=I(5, 40)) for _ in range(5)]], realised,
         [[[dict(realisedGains=13883, paperGains=79658, realisedLosses=11930, paperLosses=110348)]]])      # Odean (1998)
fixtures('shortSqueeze', lambda: dict(shares=I(1, 90) * 100, price=U(5, 200, 2), margin=U(.3, 1, 2), maintenance=U(.2, .4, 2)),
         lambda a: {'cash': a['shares'] * a['price'] + a['margin'] * a['shares'] * a['price'], 'callPrice': root(lambda p: a['shares'] * a['price'] * (1 + a['margin']) - a['shares'] * p - a['maintenance'] * a['shares'] * p, 0, 1e4)}, [dict(shares=1000, price=50, margin=.5, maintenance=.3)])

# ================================================================ crises
def unwind(a):
    """Equity alone is enough: a fall of x leaves equity E(1 - Lx), forces sales of L(L - 1)Ex, and those cause the next fall."""
    E, L, x, price, sold = a['equity'], a['leverage'], a['shock'], 1.0, 0.0
    for _ in range(500):
        price *= 1 - x
        if price <= 0 or 1 - L * x <= 0: return {'bust': True}
        s = L * (L - 1) * E * x; E *= 1 - L * x
        if s < 1e-9: break
        sold += s; x = a['impact'] * s
    return {'bust': False, 'totalFall': 1 - price, 'equity': E, 'sold': sold}
fixtures('deleverage', lambda: dict(equity=U(5, 50, 1), leverage=U(1, 12, 1), shock=U(.01, .12, 3), impact=U(0, .0012, 5)), unwind, [dict(equity=20, leverage=5, shock=.05, impact=i) for i in (0, .0005, .001, .002)] + [dict(equity=5, leverage=20, shock=.06, impact=.001)])
fixtures('bubbleGrowth', lambda: dict(required=U(0, .2, 3), crash=U(0, .6, 2)), lambda a: root(lambda g: (1 - a['crash']) * (1 + g) - 1 - a['required'], -1, 50), [dict(required=.08, crash=.1)])
def contagion(a):
    """The failures are the smallest set of banks that contains the first and leaves every bank outside it standing."""
    banks = list(a['capital'])
    loss = lambda b, S: a['lgd'] * math.fsum(c['amount'] for c in a['claims'] if c['lender'] == b and c['borrower'] in S)
    others = [b for b in banks if b != a['first']]
    for k in range(len(banks)):
        for extra in combinations(others, k):
            S = {a['first'], *extra}
            if all(loss(b, S) < a['capital'][b] - 1e-9 for b in banks if b not in S): return {'_failed': sorted(S), 'losses': {b: loss(b, S) for b in banks}}
def contagion_case():
    b = list('ABCDEF')
    return dict(capital={x: I(3, 14) for x in b}, claims=[dict(lender=x, borrower=y, amount=I(1, 12)) for x in b for y in b if x != y and rng.random() < .5], lgd=.6, first='A')
CL = [dict(lender=x[0], borrower=x[1], amount=y) for x, y in [('BA', 12), ('CA', 8), ('DA', 5), ('CB', 5), ('DB', 9), ('DC', 7), ('BC', 3)]]
fixtures('cascade', contagion_case, contagion, [dict(capital=dict(A=9, B=b, C=7, D=14), claims=CL, lgd=.6, first='A') for b in (6, 8)])

# ================================================================ currencies
def forward(a):
    """Borrow one unit of the first currency, convert, deposit; the forward is what makes repaying it cost nothing."""
    owe = 1 + a['rBase'] * a['T']; have = a['spot'] * (1 + a['rQuote'] * a['T'])
    f = root(lambda x: have - owe * x, 0, 1e5)
    return {'forward': f, 'points': (f - a['spot']) / a['pip'], 'premium': (f - a['spot']) / a['spot'] / a['T']}
fixtures('forwardFx', lambda: dict(spot=U(.5, 200, 4), rQuote=U(-.01, .12), rBase=U(-.01, .12), T=U(.05, 2, 2), pip=float(rng.choice([.01, .0001]))), forward,
         [dict(spot=1.12, rQuote=.045, rBase=.0275, T=.5, pip=.0001), dict(spot=140, rQuote=.015, rBase=.045, T=.5, pip=.01), dict(spot=156.8, rQuote=.015, rBase=.0275, T=.5, pip=.01), dict(spot=1.12, rQuote=.045, rBase=.0275, T=1, pip=.0001)])
fixtures('uipSpot', lambda: dict(spot=U(.5, 200, 4), rQuote=U(-.01, .12), rBase=U(-.01, .12), T=1), lambda a: root(lambda s: (1 + a['rBase']) * s / a['spot'] - (1 + a['rQuote']), 0, 1e5), [dict(spot=140, rQuote=.015, rBase=.045, T=1)])
implied = lambda a: root(lambda r: a['spot'] * (1 + r * a['T']) - (1 + a['rBase'] * a['T']) * a['forward'], -5, 5)
fixtures('impliedRate', lambda: dict(spot=1.12, forward=U(1.05, 1.2, 4), rBase=U(0, .08), T=U(.25, 1, 2)), implied, [dict(spot=1.12, forward=1.1310, rBase=.0275, T=.5)])
fixtures('basis', lambda: dict(spot=1.12, forward=U(1.05, 1.2, 4), rBase=U(0, .08), rQuote=U(0, .08), T=U(.25, 1, 2)), lambda a: implied(a) - a['rQuote'], [dict(spot=1.12, forward=1.1310, rBase=.0275, rQuote=.045, T=.5)])
def carry(a):
    borrowed = 1000 * a['spot']; have = 1000 * (1 + a['rLend'] * a['T']); repay = borrowed * (1 + a['rBorrow'] * a['T']) / a['later']
    return (have - repay) / 1000
fixtures('carryReturn', lambda: dict(spot=U(80, 160, 2), later=U(80, 160, 2), rBorrow=U(0, .03), rLend=U(.02, .1), T=U(.25, 1, 2)), carry, [dict(spot=140, later=x, rBorrow=.015, rLend=.045, T=1) for x in (140, 130)])
def two_way(a):
    # sell one unit of A through B for C; then find what buying one unit of A costs in C
    return {'bid': 1 * a['ab']['bid'] * a['bc']['bid'], 'ask': root(lambda c: c / a['bc']['ask'] / a['ab']['ask'] - 1, 0, 1e6)}
def quotes(m, d): return dict(bid=round(m - d, 4), ask=round(m + d, 4))
fixtures('impliedCross', lambda: dict(ab=quotes(U(.8, 2), U(0, .001)), bc=quotes(U(50, 200, 2), U(0, .1))), two_way, [dict(ab=dict(bid=1.1198, ask=1.1202), bc=dict(bid=139.97, ask=140.03))])
def loop(a):
    return {'end': a['start'] * math.exp(math.fsum((1 if l['op'] == '×' else -1) * math.log(l['rate']) for l in a['legs']))}
fixtures('triangular', lambda: dict(start=1000, legs=[dict(rate=U(.5, 200), op=str(rng.choice(['×', '÷']))) for _ in range(3)]), loop, [dict(start=1e6, legs=[dict(rate=1.1202, op='÷'), dict(rate=x, op='×'), dict(rate=140.03, op='÷')]) for x in (157.55, 156.80)])
def drift(a):
    s = a['spot0']
    for _ in range(a['years']): s = s * (1 + a['homeInflation']) / (1 + a['foreignInflation'])
    return s
fixtures('relativePpp', lambda: dict(spot0=U(.5, 150), homeInflation=U(-.01, .2), foreignInflation=U(-.01, .2), years=I(1, 10)), drift, [dict(spot0=1.08, homeInflation=.029, foreignInflation=.02, years=3)])
fixtures('absolutePpp', lambda: dict(homePrice=U(1, 9, 2), foreignPrice=U(1, 9, 2), spot=U(.5, 2)), lambda a: {'implied': root(lambda s: s * a['foreignPrice'] - a['homePrice'], 0, 1e3), 'valuation': a['spot'] * a['foreignPrice'] / a['homePrice'] - 1}, [dict(homePrice=4.60, foreignPrice=3.40, spot=1.12)])
fixtures('realFx', lambda: dict(nominal=U(.5, 2), homePrice=U(1, 9, 2), foreignPrice=U(1, 9, 2)), lambda a: float(fr(a['nominal']) * fr(a['foreignPrice']) / fr(a['homePrice'])))
fixtures('halfLife', lambda: [U(.5, 10, 1)], lambda h: -math.expm1(-math.log(2) / h), [[4]])

# ================================================================ regulation
def shift(a):
    owners = lambda E, outs: math.fsum(o['p'] * max(0.0, o['value'] - (a['assets'] - E) * (1 + a['rate'])) for o in outs)
    sure = [dict(p=1, value=a['safe'])]
    gain = lambda E: owners(E, a['risky']) - owners(E, sure)
    # depositors are owed the same either way; what owners don't lose, the fund does
    owed = (a['assets'] - a['equity']) * (1 + a['rate']); mean_ = math.fsum(o['p'] * o['value'] for o in a['risky'])
    fund = owners(a['equity'], a['risky']) - (mean_ - owed)
    t = None
    if gain(0) > 1e-9 and gain(a['assets']) < -1e-9:
        grid = np.linspace(0, a['assets'], 20001); g = np.array([gain(E) for E in grid]); k = int(np.flatnonzero(g > 0)[-1]); t = root(gain, grid[k], grid[k + 1])
    return {'ownersSafe': owners(a['equity'], sure), 'ownersRisky': owners(a['equity'], a['risky']), 'fundLoss': fund, 'threshold': t}
def shift_case():
    p = U(.2, .8, 2)
    return dict(equity=U(1, 40, 1), assets=100, rate=.02, safe=102, risky=[dict(p=p, value=U(103, 130, 1)), dict(p=round(1 - p, 2), value=U(60, 95, 1))])
RISKY = [dict(p=.5, value=112), dict(p=.5, value=88)]
fixtures('riskShift', shift_case, shift, [dict(equity=e, assets=100, rate=.02, safe=102, risky=RISKY) for e in (5, 20)], n=10)
def wind_up(a):
    left = max(0.0, a['recovery'] - a['secured']); claims = np.array([a['insured'], a['uninsured']], float)
    paid = np.minimum(claims, left * claims / claims.sum())
    return {'dividend': float(paid.sum() / claims.sum()), 'uninsuredGet': float(paid[1]), 'uninsuredLoss': float(claims[1] - paid[1]), 'fundLoss': float(claims[0] - paid[0])}
fixtures('resolution', lambda: dict(recovery=I(0, 900), secured=I(0, 90), insured=I(50, 500), uninsured=I(50, 500)), wind_up, [dict(recovery=540, secured=40, insured=380, uninsured=180)])
def funding(a):
    cost = lambda e: e * a['costEquity'] + (1 - e) * a['costDebt'] * (1 - a['taxRate'])
    return (cost(.1 + a['points']) - cost(.1)) * (1 - a['offset'])
fixtures('capitalCost', lambda: dict(points=U(.005, .05, 3), costEquity=U(.08, .15, 3), costDebt=U(.02, .07, 3), taxRate=U(0, .3, 2), offset=U(0, .9, 1)), funding, [dict(points=.01, costEquity=.11, costDebt=.05, taxRate=.25, offset=0)])

path = Path(__file__).with_name('fixtures-institutions.json')
path.write_text(json.dumps(out, separators=(',', ':')))
print(f'wrote {path.name}: {sum(len(v) for v in out.values() if isinstance(v, list))} cases, {path.stat().st_size} bytes')
