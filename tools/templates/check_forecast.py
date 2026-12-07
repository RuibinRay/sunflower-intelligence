"""Recalculate the forecasting template outside Excel and check it (pip install formulas)."""
import json
import os
import sys

import formulas

HERE = os.path.dirname(__file__)
XL = os.path.join(HERE, '..', '..', 'assets', 'downloads', 'sunflower-forecasting-template.xlsx')
NAME = 'sunflower-forecasting-template.xlsx'
M = json.load(open(os.path.join(HERE, 'forecast-map.json')))
sol = formulas.ExcelModel().loads(XL).finish().calculate()


def v(sheet, cell):
    return sol[f"'[{NAME}]{sheet.upper()}'!{cell}"].value[0, 0]


errs = []
for k, r in sol.items():
    try:
        vals = list(r.value.flat)
    except AttributeError:
        continue
    if any(isinstance(x, formulas.functions.XlError) for x in vals):
        errs.append(k)
print('Formula errors:', len(errs), errs[:20])
c0, c1, fr0, R = M['c0'], M['c1'], M['fr0'], M['stmt']
for r in range(c0, c1 + 1):
    print(f"  {v('Compare', f'B{r}'):34} MAPE {float(v('Compare', f'F{r}')):.4f}  RMSE {float(v('Compare', f'D{r}')):,.0f}")
print('Chosen:', v('Compare', f'C{c1 + 5}'))
for h in range(8):
    r = fr0 + h
    print('  ', [round(float(v('Forecast', f'{c}{r}'))) for c in 'EFGHIJKL'], round(float(v('Forecast', f'M{r}')), 3))
cols = 'GHIJKLMNO'
for k in ('rev', 'opinc', 'ni', 'cash', 'ppe', 'capex', 'cp', 'eq', 'check', 'cfcheck', 'fcf'):
    out = []
    for c in cols:
        try:
            out.append(round(float(v('Statements', f'{c}{R[k]}'))))
        except Exception:
            out.append(None)
    print(f'{k:8}', out)
for c in 'QR':
    print('annual', c, {k: round(float(v('Statements', f'{c}{R[k]}')), 3) for k in ('rev', 'g', 'opm', 'ni', 'capex')})
for r in range(4, 10):
    print('Summary:', v('Summary', f'B{r}'))
bad = errs or any(abs(float(v('Statements', f'{c}{R["check"]}'))) > 0.01 for c in cols) or any(abs(float(v('Statements', f'{c}{R["cfcheck"]}'))) > 0.01 for c in cols[1:])
sys.exit(1 if bad else 0)
