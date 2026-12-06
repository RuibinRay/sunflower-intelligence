"""Recalculate the valuation template outside Excel and check it.

    python tools/templates/check_valuation.py           # needs: pip install formulas

Prints the key outputs, fails if the balance sheet does not balance or any formula errors, and records the
bear/base/bull DCF values in valuation-scenarios.json (the builder writes them into the Scenarios sheet).
"""
import json
import os
import sys

import formulas

HERE = os.path.dirname(__file__)
ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
XL = os.path.join(ROOT, 'assets', 'downloads', 'sunflower-company-valuation-template.xlsx')
MAP = json.load(open(os.path.join(HERE, 'valuation-map.json')))
NAME = os.path.basename(XL)


def key(sheet, cell):
    return f"'[{NAME}]{sheet.upper()}'!{cell}"


model = formulas.ExcelModel().loads(XL).finish()


def run(scenario):
    sol = model.calculate(inputs={key('Assumptions', 'D5'): scenario})

    def v(sheet, cell):
        x = sol[key(sheet, cell)].value[0, 0]
        return x

    return sol, v


sol, v = run(1)
errors = []
for k, r in sol.items():
    try:
        arr = r.value
    except AttributeError:
        continue
    for x in getattr(arr, 'flat', [arr]):
        if isinstance(x, formulas.functions.XlError) or (isinstance(x, str) and x.startswith('#')):
            errors.append((k, x))
            break
mo, dc, su, wa = MAP['model'], MAP['dcf'], MAP['summary'], MAP['wacc']
print('Formula errors:', len(errors))
for e in errors[:25]:
    print('  ', e)
print('Balance check FY22-31:', [round(float(v('Model', f'{c}{mo["check"]}')), 3) for c in 'DEFGHIJKLM'])
print('Revenue:', [round(float(v('Model', f'{c}{mo["rev"]}'))) for c in 'DEFGHIJKLM'])
print('EBIT margin:', [round(float(v('Model', f'{c}{mo["ebitm"]}')), 4) for c in 'DEFGHIJKLM'])
print('Cash:', [round(float(v('Model', f'{c}{mo["cash"]}'))) for c in 'DEFGHIJKLM'])
print('Revolver:', [round(float(v('Model', f'{c}{mo["rvl"]}'))) for c in 'DEFGHIJKLM'])
print('FCFF:', [round(float(v('Model', f'{c}{mo["fcff_h"]}'))) for c in 'EFGHIJKLM'])
print('EPS:', [round(float(v('Model', f'{c}{mo["eps"]}')), 2) for c in 'DEFGHIJKLM'])
for k in ('b_raw', 'b_adj', 'beta', 'ke', 'kd', 'we', 'wacc'):
    print(f'WACC {k}:', round(float(v('WACC', f'D{wa[k]}')), 4))
for k in ('sum_pv', 'tv', 'pv_tv', 'ev', 'eqv', 'price', 'up', 'tvshare', 'impl_mult', 'xm', 'price_x', 'g_impl'):
    print(f'DCF {k}:', round(float(v('DCF', f'C{dc[k]}')), 4))
mu = MAP['mult']
print('Multiples weighted price:', round(float(v('Multiples', f'H{mu["wprice"]}')), 2))
for k in ('pe', 'eve', 'evr', 'pb'):
    print('  ', k, round(float(v('Multiples', f'H{mu[k]}')), 2))
for k in ('dcf', 'mult', 'target', 'upside', 'tr', 'ke', 'rating', 'classrule'):
    x = v('Summary', f'C{su[k]}')
    print(f'Summary {k}:', x if isinstance(x, str) else round(float(x), 4))
s0, s1 = MAP['sens']
print('Sensitivity grid:')
for r in range(s0, s1 + 1):
    print('  ', [round(float(v('DCF', f'{c}{r}')), 0) for c in 'IJKLM'])
print('Start status:', v('Start', 'C24'), '|', v('Start', 'C25'))

scen = {}
for name, n in (('base', 1), ('bull', 2), ('bear', 3)):
    _, vv = run(n)
    scen[name] = round(float(vv('DCF', f'C{dc["price"]}')), 2)
print('Scenario DCF values:', scen)
json.dump(scen, open(os.path.join(HERE, 'valuation-scenarios.json'), 'w'), indent=1)
bad = errors or any(abs(float(v('Model', f'{c}{mo["check"]}'))) > 0.01 for c in 'DEFGHIJKLM')
sys.exit(1 if bad else 0)
