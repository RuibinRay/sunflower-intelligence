"""Build the revenue and financial-statement forecasting template (Excel, live formulas) for learn/forecasting-model/.

    python3 tools/templates/build_forecast.py      # writes assets/downloads/sunflower-forecasting-template.xlsx

Follows the method of the class Meta forecast workbook: five ways to forecast quarterly revenue
(seasonal decomposition with a centred moving average, simple exponential smoothing, Holt's linear trend,
Holt-Winters multiplicative, and a regression with quarter dummies), compare them on their errors (MSE,
MAE, MAPE), take the best, then forecast the income statement and balance sheet as a percent of sales with
PP&E from TREND() and commercial paper as the plug that balances the balance sheet.

Ships filled with Meta Platforms (META): 47 quarters of revenue from its 10-Q and 10-K filings (SEC EDGAR
XBRL), and the September 30, 2026 balance sheet. Smoothing constants are pre-fitted here by minimising the
sum of squared errors, the same thing Excel Solver does on the sheet's SSE cell.
"""
import itertools
import json
import math
import os
import sys
from datetime import date

from openpyxl import Workbook
from openpyxl.chart import BarChart, LineChart, Reference
from openpyxl.styles import Alignment, Font

sys.path.insert(0, os.path.dirname(__file__))
from xl import (Sheet, dropdown, F_IN, F_BOLD, F_SUB, F_SECTION, F_HEAD, HEAD_FILL, INPUT_FILL, KEY_FILL, CHECK_FILL,
                NUM, NUM1, NUM2, PCT, PCT2, MULT, USD, DATE, NAVY, GOLD)

HERE = os.path.dirname(__file__)
ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
OUT = os.path.join(ROOT, 'assets', 'downloads', 'sunflower-forecasting-template.xlsx')
MD = json.load(open(os.path.join(HERE, 'market-data.json')))['meta_quarterly_revenue']
REV = [(date.fromisoformat(d), float(v)) for d, v in MD['rows']]
N = len(REV)
Y = [v for _, v in REV]
H = 8            # quarters to forecast
EVAL = 12        # compare methods on the last 12 quarters
REGW = 20        # regression and trend use the last 20 quarters (five years)
FIT0 = 9         # smoothing constants are fitted on t = 9 … N (after Holt-Winters has two years to start)
LO, HI = 0.05, 0.95


# ------------------------------------------------------------------ fit the smoothing constants (pure Python)
def ses(a):
    L, F = Y[0], [None]
    for t in range(1, N):
        F.append(L)
        L = a * Y[t] + (1 - a) * L
    return F


def holt(a, b):
    L, T, F = Y[0], Y[1] - Y[0], [None]
    for t in range(1, N):
        F.append(L + T)
        Ln = a * Y[t] + (1 - a) * (L + T)
        T = b * (Ln - L) + (1 - b) * T
        L = Ln
    return F


def hw(a, b, g):
    L = sum(Y[:4]) / 4
    T = (sum(Y[4:8]) / 4 - L) / 4
    S = [y / L for y in Y[:4]]
    F = [None] * 4
    for t in range(4, N):
        F.append((L + T) * S[t - 4])
        Ln = a * Y[t] / S[t - 4] + (1 - a) * (L + T)
        T = b * (Ln - L) + (1 - b) * T
        S.append(g * Y[t] / Ln + (1 - g) * S[t - 4])
        L = Ln
    return F


def sse(F):
    return sum((Y[t] - F[t]) ** 2 for t in range(FIT0 - 1, N))


def fit(f, k):
    grid = [LO + i * (HI - LO) / 18 for i in range(19)]
    best = min(((sse(f(*p)), list(p)) for p in itertools.product(grid, repeat=k)), key=lambda x: x[0])
    s, p, h = best[0], best[1], 0.05
    while h > 1e-4:
        better = False
        for i in range(k):
            for d in (h, -h):
                q = p.copy()
                q[i] = min(HI, max(LO, q[i] + d))
                sq = sse(f(*q))
                if sq < s:
                    s, p, better = sq, q, True
        if not better:
            h /= 2
    return [round(x, 3) for x in p]


A_SES = fit(ses, 1)
A_HOLT = fit(holt, 2)
A_HW = fit(hw, 3)
print('fitted: SES', A_SES, 'Holt', A_HOLT, 'Holt-Winters', A_HW)

wb = Workbook()
wb.remove(wb.active)
QLAB = lambda d: f'Q{(d.month - 1) // 3 + 1} {d.year}'

# ================================================================== Data
da = Sheet(wb, 'Data', {'A': 2, 'B': 13, 'C': 10, 'D': 8, 'E': 8, 'F': 15, 'G': 3, 'H': 70}, tab='1F4FBF')
da.title_block('Data: quarterly revenue, oldest first', 'Type or paste one row per quarter. Revenue in $ millions from each 10-Q (Item 1, income statement) and, for the fourth quarter, the 10-K full year minus the first three quarters.')
da.header(['Quarter end', 'Fiscal year', 'Quarter', 't', 'Revenue'], first_col='B')
F0 = da.r
for i, (d, v) in enumerate(REV):
    r = da.r
    da.inp(f'B{r}', d, DATE)
    da.set(f'C{r}', f'=YEAR(B{r})', '0')
    da.set(f'D{r}', f'=ROUNDUP(MONTH(B{r})/3,0)', '0')
    da.set(f'E{r}', f'=ROW()-{F0 - 1}', '0')
    da.inp(f'F{r}', v, NUM)
    da.r += 1
L0 = da.r - 1            # last data row
RNG = lambda col: f'{col}{F0}:{col}{L0}'
W_E = (L0 - EVAL + 1, L0)    # evaluation rows
W_R = (L0 - REGW + 1, L0)    # regression rows
W_F = (F0 + FIT0 - 1, L0)    # fitting rows for Solver
notes = [
    'Where to find it',
    '• SEC EDGAR › company › Filings › 10-Q: Item 1 Financial Statements › Condensed Consolidated Statements of Income › Revenue (three months ended).',
    '• Fourth quarter: the 10-K reports the full year only. Q4 = full-year revenue − (Q1 + Q2 + Q3).',
    '• Shortcut: the company’s investor-relations site often has a quarterly “financial data” spreadsheet; check a few numbers against the filings.',
    f'• Source of the example: {MD["source"]}',
    '',
    'Using your own company',
    '• Paste your quarters over column B and F. If you have more or fewer than 47 quarters, insert or delete whole rows',
    '  inside the table (not at the edges) so every formula range stretches with it, then copy the formulas in the method sheets down.',
    '• Calendar quarters: the Quarter column comes from the month. A company whose fiscal year ends in June still has four',
    '  seasonal quarters; the labels just shift.',
]
for i, t in enumerate(notes):
    da.set(f'H{F0 + i}', t, font=F_BOLD if t in ('Where to find it', 'Using your own company') else F_SUB)
da.freeze(f'B{F0}')
DQ, DT, DY, DD = (lambda r: f"'Data'!D{r}"), (lambda r: f"'Data'!E{r}"), (lambda r: f"'Data'!F{r}"), (lambda r: f"'Data'!B{r}")


def method_sheet(title, subtitle, widths, tab):
    s = Sheet(wb, title, widths, tab=tab)
    s.title_block(title, subtitle)
    return s


# ================================================================== Decomposition
de = method_sheet('Decomposition', 'Split revenue into season × trend. CMA = centred moving average of four quarters; seasonal index = average of revenue ÷ CMA for each quarter.',
                  {'A': 2, 'B': 12, 'C': 8, 'D': 6, 'E': 12, 'F': 12, 'G': 12, 'H': 10, 'I': 10, 'J': 12, 'K': 10, 'L': 12, 'M': 12, 'N': 9, 'O': 3, 'P': 34, 'Q': 12, 'R': 12}, 'C99216')
de.header(['Quarter', 'Q', 't', 'Revenue', 'MA(4)', 'CMA(4)', 'Revenue ÷ CMA', 'Seasonal index', 'Deseasonalised', 'LN(deseas.)', 'Trend', 'Fitted', 'Abs % error'], first_col='B', row=5)
R0 = 6
off = R0 - F0
for r in range(F0, L0 + 1):
    rr = r + off
    i = r - F0
    de.set(f'B{rr}', f'={DD(r)}', 'mmm yyyy')
    de.set(f'C{rr}', f'={DQ(r)}', '0')
    de.set(f'D{rr}', f'={DT(r)}', '0')
    de.set(f'E{rr}', f'={DY(r)}', NUM)
    if i >= 3:
        de.set(f'F{rr}', f'=AVERAGE(E{rr - 3}:E{rr})', NUM)
    if 2 <= i <= N - 3:
        de.set(f'G{rr}', f'=(F{rr + 1}+F{rr + 2})/2', NUM)
        de.set(f'H{rr}', f'=E{rr}/G{rr}', '0.0000')
    de.set(f'I{rr}', f'=INDEX($R$7:$R$10,C{rr})', '0.0000')
    de.set(f'J{rr}', f'=E{rr}/I{rr}', NUM)
    de.set(f'K{rr}', f'=LN(J{rr})', '0.0000')
    de.set(f'L{rr}', f'=EXP($Q$14+$Q$13*D{rr})', NUM)
    de.set(f'M{rr}', f'=L{rr}*I{rr}', NUM)
    de.set(f'N{rr}', f'=ABS(E{rr}-M{rr})/E{rr}', PCT)
DL0 = L0 + off
de.set('P5', 'Seasonal index', font=F_HEAD, fill=HEAD_FILL); de.set('Q5', 'Raw', font=F_HEAD, fill=HEAD_FILL); de.set('R5', 'Normalised', font=F_HEAD, fill=HEAD_FILL)
de.set('P6', 'Quarter', font=F_BOLD); de.set('Q6', 'AVERAGEIF of col H', font=F_SUB); de.set('R6', 'sums to 4', font=F_SUB)
for q in range(1, 5):
    r = 6 + q
    de.set(f'P{r}', f'Q{q}')
    de.set(f'Q{r}', f'=AVERAGEIF($C${R0}:$C${DL0},{q},$H${R0}:$H${DL0})', '0.0000')
    de.set(f'R{r}', f'=Q{r}*4/SUM($Q$7:$Q$10)', '0.0000', bold=True)
de.set('P11', 'Check: sum of normalised', font=F_SUB); de.set('R11', '=SUM(R7:R10)', '0.0000')
de.set('P12', f'Trend on LN(deseasonalised), last {REGW} quarters', font=F_BOLD)
wr0, wr1 = W_R[0] + off, W_R[1] + off
de.set('P13', 'Slope per quarter'); de.set('Q13', f'=SLOPE(K{wr0}:K{wr1},D{wr0}:D{wr1})', '0.0000')
de.set('P14', 'Intercept'); de.set('Q14', f'=INTERCEPT(K{wr0}:K{wr1},D{wr0}:D{wr1})', '0.0000')
de.set('P15', 'Trend growth per year'); de.set('Q15', '=EXP(Q13*4)-1', PCT)
de.set('P17', 'Why logs?', font=F_BOLD)
de.set('P18', 'Revenue that grows by a percentage each year curves upward;', font=F_SUB)
de.set('P19', 'its logarithm is a straight line, so SLOPE and INTERCEPT fit it.', font=F_SUB)
de.set('P20', 'Trend = EXP(intercept + slope × t). For a business growing by a', font=F_SUB)
de.set('P21', 'fixed dollar amount, use a straight line on column J instead.', font=F_SUB)
de.freeze('B6')
DEC = dict(fit='M', off=off)

# ================================================================== SES
def param_block(s, params):
    s.set('B4', 'Smoothing constants (between 0 and 1; fitted by Solver: minimise SSE in F4 by changing these cells)', font=F_BOLD)
    cells = {}
    for i, (name, val) in enumerate(params):
        c = 'CDE'[i]
        s.set(f'{c}3', name, font=F_BOLD, align='center')
        s.inp(f'{c}4', val, '0.000')
        s.ws[f'{c}4'].fill = KEY_FILL
        cells[name] = f'${c}$4'
    s.set('F3', 'SSE (t ≥ %d)' % FIT0, font=F_BOLD, align='center')
    return cells


ss = Sheet(wb, 'SES', {'A': 2, 'B': 46, 'C': 10, 'D': 10, 'E': 10, 'F': 14, 'G': 12, 'H': 12}, tab='56632C')
ss.set('B1', 'Simple exponential smoothing', font=Font(name='Calibri', size=16, bold=True, color=NAVY))
ss.set('B2', 'Level = α × revenue + (1 − α) × last level. The forecast is the last level: flat, no trend, no season.', font=F_SUB)
P = param_block(ss, [('α', A_SES[0])])
ss.header(['Quarter', 't', 'Revenue', 'Level', 'Fitted', 'Abs % error'], first_col='B', row=6)
S0 = 7
soff = S0 - F0
for r in range(F0, L0 + 1):
    rr = r + soff
    ss.set(f'B{rr}', f'={DD(r)}', 'mmm yyyy')
    ss.set(f'C{rr}', f'={DT(r)}', '0')
    ss.set(f'D{rr}', f'={DY(r)}', NUM)
    if r == F0:
        ss.set(f'E{rr}', f'=D{rr}', NUM)
    else:
        ss.set(f'E{rr}', f'={P["α"]}*D{rr}+(1-{P["α"]})*E{rr - 1}', NUM)
        ss.set(f'F{rr}', f'=E{rr - 1}', NUM)
        ss.set(f'G{rr}', f'=ABS(D{rr}-F{rr})/D{rr}', PCT)
ss.set('F4', f'=SUMXMY2(D{W_F[0] + soff}:D{W_F[1] + soff},F{W_F[0] + soff}:F{W_F[1] + soff})', '#,##0', bold=True)
ss.freeze('B7')
SL0 = L0 + soff

# ================================================================== Holt
ho = Sheet(wb, 'Holt', {'A': 2, 'B': 46, 'C': 10, 'D': 10, 'E': 10, 'F': 14, 'G': 12, 'H': 12, 'I': 12}, tab='56632C')
ho.set('B1', 'Holt’s linear trend (double exponential smoothing)', font=Font(name='Calibri', size=16, bold=True, color=NAVY))
ho.set('B2', 'Level = α × revenue + (1 − α)(last level + last trend); Trend = β × (level change) + (1 − β) × last trend. Forecast h ahead = level + h × trend.', font=F_SUB)
P = param_block(ho, [('α', A_HOLT[0]), ('β', A_HOLT[1])])
ho.header(['Quarter', 't', 'Revenue', 'Level', 'Trend', 'Fitted', 'Abs % error'], first_col='B', row=6)
hoff = S0 - F0
for r in range(F0, L0 + 1):
    rr = r + hoff
    ho.set(f'B{rr}', f'={DD(r)}', 'mmm yyyy')
    ho.set(f'C{rr}', f'={DT(r)}', '0')
    ho.set(f'D{rr}', f'={DY(r)}', NUM)
    if r == F0:
        ho.set(f'E{rr}', f'=D{rr}', NUM)
        ho.set(f'F{rr}', f'=D{rr + 1}-D{rr}', NUM)
    else:
        ho.set(f'E{rr}', f'={P["α"]}*D{rr}+(1-{P["α"]})*(E{rr - 1}+F{rr - 1})', NUM)
        ho.set(f'F{rr}', f'={P["β"]}*(E{rr}-E{rr - 1})+(1-{P["β"]})*F{rr - 1}', NUM)
        ho.set(f'G{rr}', f'=E{rr - 1}+F{rr - 1}', NUM)
        ho.set(f'H{rr}', f'=ABS(D{rr}-G{rr})/D{rr}', PCT)
ho.set('F4', f'=SUMXMY2(D{W_F[0] + hoff}:D{W_F[1] + hoff},G{W_F[0] + hoff}:G{W_F[1] + hoff})', '#,##0', bold=True)
ho.freeze('B7')

# ================================================================== Holt-Winters
hwz = Sheet(wb, 'Holt-Winters', {'A': 2, 'B': 46, 'C': 10, 'D': 10, 'E': 10, 'F': 14, 'G': 12, 'H': 10, 'I': 12, 'J': 12}, tab='56632C')
hwz.set('B1', 'Holt-Winters multiplicative (triple exponential smoothing)', font=Font(name='Calibri', size=16, bold=True, color=NAVY))
hwz.set('B2', 'Adds a seasonal index updated by γ. Level uses revenue ÷ season; forecast h ahead = (level + h × trend) × the season of that quarter. Starts from the first two years.', font=F_SUB)
P = param_block(hwz, [('α', A_HW[0]), ('β', A_HW[1]), ('γ', A_HW[2])])
hwz.header(['Quarter', 't', 'Revenue', 'Level', 'Trend', 'Season', 'Fitted', 'Abs % error'], first_col='B', row=6)
woff = S0 - F0
first4 = (F0 + woff, F0 + 3 + woff)
for r in range(F0, L0 + 1):
    rr = r + woff
    i = r - F0
    hwz.set(f'B{rr}', f'={DD(r)}', 'mmm yyyy')
    hwz.set(f'C{rr}', f'={DT(r)}', '0')
    hwz.set(f'D{rr}', f'={DY(r)}', NUM)
    if i < 3:
        hwz.set(f'G{rr}', f'=D{rr}/$E${first4[1]}', '0.0000')
    elif i == 3:
        hwz.set(f'E{rr}', f'=AVERAGE(D{first4[0]}:D{first4[1]})', NUM)
        hwz.set(f'F{rr}', f'=(AVERAGE(D{first4[1] + 1}:D{first4[1] + 4})-AVERAGE(D{first4[0]}:D{first4[1]}))/4', NUM)
        hwz.set(f'G{rr}', f'=D{rr}/E{rr}', '0.0000')
    else:
        a, b, g = P['α'], P['β'], P['γ']
        hwz.set(f'E{rr}', f'={a}*D{rr}/G{rr - 4}+(1-{a})*(E{rr - 1}+F{rr - 1})', NUM)
        hwz.set(f'F{rr}', f'={b}*(E{rr}-E{rr - 1})+(1-{b})*F{rr - 1}', NUM)
        hwz.set(f'G{rr}', f'={g}*D{rr}/E{rr}+(1-{g})*G{rr - 4}', '0.0000')
        hwz.set(f'H{rr}', f'=(E{rr - 1}+F{rr - 1})*G{rr - 4}', NUM)
        hwz.set(f'I{rr}', f'=ABS(D{rr}-H{rr})/D{rr}', PCT)
hwz.set('F4', f'=SUMXMY2(D{W_F[0] + woff}:D{W_F[1] + woff},H{W_F[0] + woff}:H{W_F[1] + woff})', '#,##0', bold=True)
hwz.set('B5', 'Rows 1–4 start the model: level = average of year 1, trend = (average of year 2 − average of year 1) ÷ 4, season = revenue ÷ starting level.', font=F_SUB)
hwz.freeze('B7')

# ================================================================== Regression
rg = Sheet(wb, 'Regression', {'A': 2, 'B': 12, 'C': 6, 'D': 6, 'E': 6, 'F': 6, 'G': 12, 'H': 11, 'I': 12, 'J': 11, 'K': 3, 'L': 36, 'M': 12}, tab='56632C')
rg.title_block('Time-series regression with quarter dummies', f'LN(revenue) = b0 + b1 × t + d1 × Q1 + d2 × Q2 + d3 × Q3, fitted with LINEST on the last {REGW} quarters. Q4 is the base quarter (all dummies 0).')
rg.header(['Quarter', 't', 'Q1', 'Q2', 'Q3', 'Revenue', 'LN(revenue)', 'Fitted', 'Abs % error'], first_col='B', row=5)
goff = R0 - F0
for r in range(F0, L0 + 1):
    rr = r + goff
    rg.set(f'B{rr}', f'={DD(r)}', 'mmm yyyy')
    rg.set(f'C{rr}', f'={DT(r)}', '0')
    for j, c in enumerate('DEF'):
        rg.set(f'{c}{rr}', f'=IF({DQ(r)}={j + 1},1,0)', '0')
    rg.set(f'G{rr}', f'={DY(r)}', NUM)
    rg.set(f'H{rr}', f'=LN(G{rr})', '0.0000')
    rg.set(f'I{rr}', f'=EXP($M$6+$M$7*C{rr}+$M$8*D{rr}+$M$9*E{rr}+$M$10*F{rr})', NUM)
    rg.set(f'J{rr}', f'=ABS(G{rr}-I{rr})/G{rr}', PCT)
g0, g1 = W_R[0] + goff, W_R[1] + goff
LIN = f'LINEST(H{g0}:H{g1},C{g0}:F{g1},TRUE,FALSE)'
rg.set('L5', 'Coefficient', font=F_HEAD, fill=HEAD_FILL); rg.set('M5', 'Value', font=F_HEAD, fill=HEAD_FILL)
for i, (lab, k) in enumerate((('b0 intercept', 5), ('b1 per quarter (t)', 4), ('d1 Q1 dummy', 3), ('d2 Q2 dummy', 2), ('d3 Q3 dummy', 1))):
    rg.set(f'L{6 + i}', lab)
    rg.set(f'M{6 + i}', f'=INDEX({LIN},1,{k})', '0.0000', bold=True)
rg.set('L12', 'Trend growth per year'); rg.set('M12', '=EXP(M7*4)-1', PCT)
rg.set('L13', 'Q1 vs Q4, same trend'); rg.set('M13', '=EXP(M8)-1', PCT)
rg.set('L14', 'R² of the fit'); rg.set('M14', f'=INDEX(LINEST(H{g0}:H{g1},C{g0}:F{g1},TRUE,TRUE),3,1)', '0.000')
rg.set('L16', 'LINEST returns the coefficients right to left:', font=F_SUB)
rg.set('L17', 'last x column first, intercept last. INDEX picks each.', font=F_SUB)
rg.set('L18', f'Rows {g0}–{g1} are the fitting window (last {REGW} quarters).', font=F_SUB)
rg.freeze('B6')

# ================================================================== Compare
METHODS = [
    ('Decomposition (CMA × trend)', 'Decomposition', 'M', 'E', off),
    ('Simple exponential smoothing', 'SES', 'F', 'D', soff),
    ('Holt linear trend', 'Holt', 'G', 'D', hoff),
    ('Holt-Winters multiplicative', 'Holt-Winters', 'H', 'D', woff),
    ('Regression with quarter dummies', 'Regression', 'I', 'G', goff),
]
cp = Sheet(wb, 'Compare', {'A': 2, 'B': 34, 'C': 13, 'D': 13, 'E': 13, 'F': 13, 'G': 8, 'H': 3, 'I': 60}, tab=GOLD)
cp.title_block('Compare the methods and choose one', f'Errors are measured on the last {EVAL} quarters: actual minus fitted, where fitted uses only data up to the quarter before (smoothing) or the fitted line (decomposition, regression).')
cp.header(['Method', 'MSE', 'RMSE', 'MAE', 'MAPE', 'Rank'], first_col='B', row=5)
C0 = 6
for i, (name, sh, fc, yc, o) in enumerate(METHODS):
    r = C0 + i
    a = f"'{sh}'!{yc}{W_E[0] + o}:{yc}{W_E[1] + o}"
    f = f"'{sh}'!{fc}{W_E[0] + o}:{fc}{W_E[1] + o}"
    cp.set(f'B{r}', name)
    cp.set(f'C{r}', f'=SUMXMY2({a},{f})/COUNT({a})', '#,##0')
    cp.set(f'D{r}', f'=SQRT(C{r})', NUM)
    cp.set(f'E{r}', f'=SUMPRODUCT(ABS({a}-{f}))/COUNT({a})', NUM)
    cp.set(f'F{r}', f'=SUMPRODUCT(ABS({a}-{f})/{a})/COUNT({a})', PCT2)
    cp.set(f'G{r}', f'=RANK(F{r},$F${C0}:$F${C0 + 4},1)', '0')
C1 = C0 + 4
cp.set(f'B{C1 + 2}', 'Lowest MAPE', font=F_BOLD); cp.set(f'C{C1 + 2}', f'=INDEX(B{C0}:B{C1},MATCH(MIN(F{C0}:F{C1}),F{C0}:F{C1},0))', bold=True)
cp.set(f'B{C1 + 3}', 'Method to use (0 = lowest MAPE, or 1–5)', font=F_BOLD); cp.inp(f'C{C1 + 3}', 0, '0'); cp.ws[f'C{C1 + 3}'].fill = KEY_FILL
dropdown(cp.ws, f'C{C1 + 3}', [0, 1, 2, 3, 4, 5])
cp.set(f'B{C1 + 4}', 'Method in use (number)'); cp.set(f'C{C1 + 4}', f'=IF(C{C1 + 3}=0,MATCH(MIN(F{C0}:F{C1}),F{C0}:F{C1},0),C{C1 + 3})', '0', bold=True)
cp.set(f'B{C1 + 5}', 'Method in use'); cp.set(f'C{C1 + 5}', f'=INDEX(B{C0}:B{C1},C{C1 + 4})', bold=True)
cp.ws[f'C{C1 + 5}'].fill = KEY_FILL
cp.set(f'B{C1 + 6}', 'Its RMSE (for the forecast band)'); cp.set(f'C{C1 + 6}', f'=INDEX(D{C0}:D{C1},C{C1 + 4})', NUM)
cp.set(f'B{C1 + 7}', 'Its MAPE'); cp.set(f'C{C1 + 7}', f'=INDEX(F{C0}:F{C1},C{C1 + 4})', PCT2)
CHOSEN = f"'Compare'!$C${C1 + 4}"
CH_NAME = f"'Compare'!$C${C1 + 5}"
CH_RMSE = f"'Compare'!$C${C1 + 6}"
CH_MAPE = f"'Compare'!$C${C1 + 7}"
for i, t in enumerate([
    'How to read the errors',
    'MSE = average of squared errors: punishes big misses (class formula: SUMXMY2 ÷ COUNT).',
    'RMSE = √MSE, in $ millions, so it is comparable to revenue.',
    'MAE = average absolute miss in $ millions.',
    'MAPE = average absolute miss as % of revenue: easiest to explain, and comparable across companies.',
    '',
    'Lower is better on every measure. If two methods are close, prefer the simpler one,',
    'and look at the chart: a method that tracks the last two years matters more than one that fits 2016.',
]):
    cp.set(f'I{C0 + i}', t, font=F_BOLD if i == 0 else F_SUB)
ch = BarChart(); ch.type = 'bar'; ch.title = f'MAPE, last {EVAL} quarters'
ch.add_data(Reference(cp.ws, min_col=6, min_row=C0, max_row=C1), titles_from_data=False)
ch.set_categories(Reference(cp.ws, min_col=2, min_row=C0, max_row=C1))
ch.legend = None; ch.height = 6.5; ch.width = 16; ch.series[0].graphicalProperties.solidFill = 'C99216'
cp.ws.add_chart(ch, f'B{C1 + 10}')

# ================================================================== Forecast (revenue)
fo = Sheet(wb, 'Forecast', {'A': 2, 'B': 12, 'C': 6, 'D': 6, 'E': 13, 'F': 13, 'G': 13, 'H': 13, 'I': 13, 'J': 14, 'K': 13, 'L': 13, 'M': 11}, tab=NAVY)
fo.title_block('Revenue forecast: the next eight quarters by every method', 'Column J is the method chosen on Compare. The band is ± 1.96 × RMSE × √h: a rough 95% range that widens with the horizon.')
fo.header(['Quarter', 'h', 't', 'Decomposition', 'SES', 'Holt', 'Holt-Winters', 'Regression', 'Chosen', 'Low (95%)', 'High (95%)', 'YoY growth'], first_col='B', row=5)
FR0 = 6
seas = f"'Decomposition'!$R$7:$R$10"
HWL, HWT = f"'Holt-Winters'!$E${L0 + woff}", f"'Holt-Winters'!$F${L0 + woff}"
HWS = f"'Holt-Winters'!$G${L0 + woff - 3}:$G${L0 + woff}"
for h in range(1, H + 1):
    r = FR0 + h - 1
    prev = f"'Data'!B{L0}" if h == 1 else f'B{r - 1}'
    fo.set(f'B{r}', f'=EOMONTH({prev},3)', 'mmm yyyy')
    fo.set(f'C{r}', h, '0')
    fo.set(f'D{r}', f"='Data'!$E${L0}+C{r}", '0')
    q = f'ROUNDUP(MONTH(B{r})/3,0)'
    fo.set(f'E{r}', f"=EXP('Decomposition'!$Q$14+'Decomposition'!$Q$13*D{r})*INDEX({seas},{q})", NUM)
    fo.set(f'F{r}', f"='SES'!$E${SL0}", NUM)
    fo.set(f'G{r}', f"='Holt'!$E${L0 + hoff}+C{r}*'Holt'!$F${L0 + hoff}", NUM)
    fo.set(f'H{r}', f'=({HWL}+C{r}*{HWT})*INDEX({HWS},MOD(C{r}-1,4)+1)', NUM)
    fo.set(f'I{r}', f"=EXP('Regression'!$M$6+'Regression'!$M$7*D{r}+'Regression'!$M$8*IF({q}=1,1,0)+'Regression'!$M$9*IF({q}=2,1,0)+'Regression'!$M$10*IF({q}=3,1,0))", NUM)
    c = fo.set(f'J{r}', f'=CHOOSE({CHOSEN},E{r},F{r},G{r},H{r},I{r})', NUM, bold=True)
    c.fill = KEY_FILL
    fo.set(f'K{r}', f'=J{r}-1.96*{CH_RMSE}*SQRT(C{r})', NUM)
    fo.set(f'L{r}', f'=J{r}+1.96*{CH_RMSE}*SQRT(C{r})', NUM)
    ly = f"'Data'!F{L0 - 4 + h}" if h <= 4 else f'J{r - 4}'
    fo.set(f'M{r}', f'=J{r}/{ly}-1', PCT)
FR1 = FR0 + H - 1
fo.set(f'B{FR1 + 2}', 'Why the methods disagree', font=F_SECTION)
for i, t in enumerate([
    'SES has no trend, so its forecast is flat: fine for a mature product, poor for a company still growing.',
    'Holt adds a trend but no season, so it misses the fourth-quarter peak in advertising.',
    'Holt-Winters and the decomposition both multiply a trend by a seasonal index; regression does the same with dummies.',
    'The chosen method is a starting point. Before you use it, compare it with company guidance (10-Q Item 2 MD&A, earnings call) and analysts’ estimates (Yahoo Finance › Analysis).',
]):
    fo.set(f'B{FR1 + 3 + i}', t, font=F_SUB)
# history + forecast chart data: last 12 actual quarters then 8 forecast quarters
fo.set('O5', 'Chart data', font=F_HEAD, fill=HEAD_FILL); fo.set('P5', 'Actual', font=F_HEAD, fill=HEAD_FILL); fo.set('Q5', 'Forecast', font=F_HEAD, fill=HEAD_FILL)
fo.ws.column_dimensions['O'].width = 12; fo.ws.column_dimensions['P'].width = 12; fo.ws.column_dimensions['Q'].width = 12
rr = 6
for r in range(L0 - 11, L0 + 1):
    fo.set(f'O{rr}', f"='Data'!B{r}", 'mmm yy'); fo.set(f'P{rr}', f"='Data'!F{r}", NUM)
    if r == L0:
        fo.set(f'Q{rr}', f"='Data'!F{r}", NUM)
    rr += 1
for h in range(H):
    fo.set(f'O{rr}', f'=B{FR0 + h}', 'mmm yy'); fo.set(f'Q{rr}', f'=J{FR0 + h}', NUM)
    rr += 1
lc = LineChart(); lc.title = 'Quarterly revenue ($m): actual and forecast'
lc.add_data(Reference(fo.ws, min_col=16, max_col=17, min_row=5, max_row=rr - 1), titles_from_data=True)
lc.set_categories(Reference(fo.ws, min_col=15, min_row=6, max_row=rr - 1))
lc.height = 8; lc.width = 18
lc.series[0].graphicalProperties.line.solidFill = NAVY
lc.series[1].graphicalProperties.line.solidFill = 'C99216'
lc.series[1].graphicalProperties.line.dashStyle = 'dash'
fo.ws.add_chart(lc, f'B{FR1 + 9}')
fo.freeze('C6')

# ================================================================== Statements: inputs + forecast
FQ = ['D', 'E', 'F', 'G']                # last four reported quarters
FF = ['H', 'I', 'J', 'K', 'L', 'M', 'N', 'O']  # eight forecast quarters
PRV = {c: chr(ord(c) - 1) for c in FQ + FF}
QH = [date(2025, 12, 31), date(2026, 3, 31), date(2026, 6, 30), date(2026, 9, 30)]
IS_H = {  # Meta 10-Q / 10-K, three months ended, $ millions
    'rev': [59894, 56311, 60801, 64601], 'cogs': [10906, 10218, 11330, 13369], 'rnd': [17136, 17699, 21656, 20054],
    'sm': [3410, 2908, 3431, 3333], 'ga': [3697, 2614, 5609, 14857], 'oth': [608, -1120, -19, 13], 'tax': [2585, -5021, 2908, 3141],
    'da': [5411, 5999, 6356, 7154], 'capex': [21383, 18997, 30116, 33942], 'div': [1338, 1346, 1353, 1361], 'bb': [0, 0, 0, 0],
}
BS_H = dict(cash=11222, sec=71227, ar=22716, tca=119900, ppe=253222, ta=478836, ap=19097, cp=0, tcl=63011, ltd=80922, tl=206450, eq=272386)
PPE_HIST = [(date(2024, 12, 31), 121346), (date(2025, 3, 31), 133567), (date(2025, 6, 30), 147039), (date(2025, 9, 30), 160270),
            (date(2025, 12, 31), 176400), (date(2026, 3, 31), 194776), (date(2026, 6, 30), 225724), (date(2026, 9, 30), 253222)]

fa = Sheet(wb, 'FS Assumptions', {'A': 2, 'B': 50, 'C': 13, 'D': 3, 'E': 3, 'F': 3, 'G': 3}, tab='C99216')
for c in FF:
    fa.ws.column_dimensions[c].width = 12
fa.ws.column_dimensions['P'].width = 3; fa.ws.column_dimensions['Q'].width = 60
for c in 'DEFG':
    fa.ws.column_dimensions[c].hidden = True
fa.title_block('Assumptions for the statements: percent of sales and a few balances', 'Column C shows the last four quarters for reference. Type your forecast in the yellow cells; copy a value across to keep it flat.')
fa.header(['Driver', 'Last 4 qtrs', '', '', '', ''] + [f'=TEXT(\'Forecast\'!B{FR0 + i},"mmm yyyy")' for i in range(H)] + ['', 'Why / where'], first_col='B', row=5)
for i in range(H):
    fa.ws.cell(row=5, column=8 + i).number_format = '@'
fa.r = 6
ST = 'Statements'
S_ = lambda k, c: f"'{ST}'!{c}{{{k}}}"   # resolved later
DRV = [  # key, label, ttm formula template (uses statements rows), default values, fmt, why
    ('cogs', 'Cost of revenue, % of revenue', 'sum:cogs/rev', [0.195] * 8, PCT, 'Rising as AI data centres depreciate; Q3 2026 was 20.7%'),
    ('rnd', 'Research & development, % of revenue', 'sum:rnd/rev', [0.32] * 8, PCT, 'Last four quarters 31.7%; AI talent and compute keep it high'),
    ('sm', 'Marketing & sales, % of revenue', 'sum:sm/rev', [0.054] * 8, PCT, 'Stable around 5–6%'),
    ('ga', 'General & administrative, % of revenue', 'sum:ga/rev', [0.065] * 8, PCT, 'Q3 2026 included a large legal charge; use a normal quarter (≈ 6%), not the average'),
    ('tax', 'Tax rate, % of pre-tax income', 'sum:tax/ebt', [0.15] * 8, PCT, 'Q1 2026 had a one-off tax benefit; the normal rate is mid-teens'),
    ('dap', 'Depreciation, % of last quarter’s PP&E', 'da_rate', [0.031] * 8, PCT2, 'Q3 2026: 7,154 ÷ 225,724 = 3.2% a quarter'),
    ('ard', 'Receivable days (receivables ÷ quarterly revenue × 91)', 'ar_days', [32] * 8, NUM1, 'Advertisers pay in about a month'),
    ('oca', 'Prepaid & other current assets, % of quarterly revenue', 'oca_pct', [0.228] * 8, PCT, 'Balance-sheet line ÷ the quarter’s revenue'),
    ('app', 'Accounts payable, % of quarterly revenue', 'ap_pct', [0.296] * 8, PCT, 'Payables grow with capex as well as revenue'),
    ('ocl', 'Accrued & other current liabilities, % of quarterly revenue', 'ocl_pct', [0.68] * 8, PCT, 'Accrued expenses, lease liabilities, other'),
    ('yld', 'Yield on cash and marketable securities (annual)', None, [0.04] * 8, PCT2, 'Treasury bills and notes'),
    ('kd', 'Interest rate on debt (annual)', None, [0.048] * 8, PCT2, 'Average coupon on Meta’s notes'),
    ('div', 'Dividends paid, $m per quarter', 'sum:div/4', [1370, 1370, 1375, 1380, 1385, 1390, 1395, 1400], NUM, '10-Q cash flow statement; $0.525 a share × shares'),
    ('bb', 'Share repurchases, $m per quarter', 'sum:bb/4', [0] * 8, NUM, 'Buybacks paused while capex is this high'),
    ('newdebt', 'New long-term debt (+) or repayment (−), $m', None, [0] * 8, NUM, 'Debt issues are lumpy: add a bond here if one is announced'),
    ('mincash', 'Minimum cash balance, $m', None, [10000] * 8, NUM, 'Below this the model issues commercial paper (the plug)'),
    ('ppem', 'PP&E method: 1 = TREND of last 8 quarters, 2 = capex % of revenue', None, [2] * 8, '0', 'TREND() (class method) draws a straight line; Meta’s PP&E is accelerating, so the straight line undershoots. Method 2 follows the capex plan'),
    ('capexp', 'Capex, % of revenue (used only if method 2)', 'sum:capex/rev', [0.45] * 8, PCT, 'Last four quarters 43%; management guides capex in the earnings release'),
]
FA = {}
for key, label, ttm, vals, fmt, why in DRV:
    r = fa.r
    FA[key] = r
    fa.set(f'B{r}', label)
    for c, v in zip(FF, vals):
        fa.inp(f'{c}{r}', v, fmt)
    fa.set(f'Q{r}', why, font=F_SUB)
    fa.r += 1
dropdown(fa.ws, f'H{FA["ppem"]}', [1, 2])
fa.r += 1
fa.section('PP&E history for TREND() (balance sheet, $m)')
fa.header(['Quarter', 't'] + [''] * 4 + ['PP&E, net'], first_col='B')
PH0 = fa.r
for i, (d, v) in enumerate(PPE_HIST):
    r = fa.r
    fa.inp(f'B{r}', d, 'mmm yyyy')
    fa.set(f'C{r}', f"='Data'!$E${L0}-{len(PPE_HIST) - 1 - i}", '0')
    fa.inp(f'H{r}', v, NUM)
    fa.r += 1
PH1 = fa.r - 1
fa.note('Source: 10-Q / 10-K balance sheets, “Property and equipment, net” (Meta includes finance-lease right-of-use assets).', col='B')
fa.freeze('C6')
FAc = lambda k, c: f"'FS Assumptions'!{c}{FA[k]}"

st = Sheet(wb, ST, {'A': 2, 'B': 50, 'C': 3}, tab=NAVY)
for c in FQ + FF + ['P', 'Q', 'R']:
    st.ws.column_dimensions[c].width = 12
st.ws.column_dimensions['P'].width = 3
st.title_block('Statements: quarterly income statement, balance sheet and cash flow', 'Grey columns are reported quarters, the rest are forecasts. Commercial paper is the plug: it borrows what the forecast needs and is zero when there is surplus cash.')
st.set('B5', '$ millions', font=F_HEAD, fill=HEAD_FILL)
st.set('C5', '', fill=HEAD_FILL)
for c, d in zip(FQ, QH):
    st.set(f'{c}5', f'{QLAB(d)}A', font=F_HEAD, fill=HEAD_FILL, align='center')
for i, c in enumerate(FF):
    st.set(f'{c}5', f'=TEXT(\'Forecast\'!B{FR0 + i},"\\Qq yyyy")', font=F_HEAD, fill=HEAD_FILL, align='center')
for i, c in enumerate(FF):
    st.ws[f'{c}5'] = f'="Q"&ROUNDUP(MONTH(\'Forecast\'!B{FR0 + i})/3,0)&" "&YEAR(\'Forecast\'!B{FR0 + i})&"E"'
st.set('Q5', 'FY2026E', font=F_HEAD, fill=HEAD_FILL, align='center')
st.set('R5', 'FY2027E', font=F_HEAD, fill=HEAD_FILL, align='center')
LAY = ['IS', 'rev', 'g', 'cogs', 'rnd', 'sm', 'ga', 'opinc', 'opm', 'oth', 'ebt', 'tax', 'ni', 'nim', 'da', 'capex',
       '_', 'BS', 'cash', 'sec', 'ar', 'oca', 'tca', 'ppe', 'onca', 'ta', 'ap', 'ocl', 'cp', 'tcl', 'ltd', 'oncl', 'tl', 'eq', 'tle', 'check',
       '_', 'PLUG', 'ta_ex', 'tl_ex', 'need',
       '_', 'CF', 'c_ni', 'c_da', 'c_ar', 'c_oca', 'c_ap', 'c_ocl', 'cfo', 'c_capex', 'cff_cp', 'cff_ltd', 'c_div', 'c_bb', 'netcf', 'cfcheck', 'fcf']
R = {}
r = 6
for k in LAY:
    if k != '_':
        R[k] = r
    r += 1
c_ = lambda k, c: f'{c}{R[k]}'
p_ = lambda k, c: f'{PRV[c]}{R[k]}'
fqi = {c: i for i, c in enumerate(FF)}
ISH = {k: (lambda k: (lambda c: IS_H[k][FQ.index(c)]))(k) for k in IS_H}
ppe_trend = lambda c: f"TREND('FS Assumptions'!$H${PH0}:$H${PH1},'FS Assumptions'!$C${PH0}:$C${PH1},'Forecast'!D{FR0 + fqi[c]})"
SPEC = {
    'IS': ('Income statement', None, None, NUM),
    'rev': ('Revenue', lambda c: ISH['rev'](c), lambda c: f"='Forecast'!J{FR0 + fqi[c]}", NUM),
    'g': ('   growth on the same quarter last year', None, lambda c: f"=H{R['rev']}/'Data'!F{L0 - 3}-1" if c == 'H' else (f"={c}{R['rev']}/{chr(ord(c) - 4)}{R['rev']}-1"), PCT),
    'cogs': ('Cost of revenue', lambda c: ISH['cogs'](c), lambda c: f'={c_("rev", c)}*{FAc("cogs", c)}', NUM),
    'rnd': ('Research & development', lambda c: ISH['rnd'](c), lambda c: f'={c_("rev", c)}*{FAc("rnd", c)}', NUM),
    'sm': ('Marketing & sales', lambda c: ISH['sm'](c), lambda c: f'={c_("rev", c)}*{FAc("sm", c)}', NUM),
    'ga': ('General & administrative', lambda c: ISH['ga'](c), lambda c: f'={c_("rev", c)}*{FAc("ga", c)}', NUM),
    'opinc': ('Operating income', lambda c: f'={c_("rev", c)}-{c_("cogs", c)}-{c_("rnd", c)}-{c_("sm", c)}-{c_("ga", c)}', lambda c: f'={c_("rev", c)}-{c_("cogs", c)}-{c_("rnd", c)}-{c_("sm", c)}-{c_("ga", c)}', NUM),
    'opm': ('   operating margin', lambda c: f'={c_("opinc", c)}/{c_("rev", c)}', lambda c: f'={c_("opinc", c)}/{c_("rev", c)}', PCT),
    'oth': ('Interest and other income, net', lambda c: ISH['oth'](c), lambda c: f'={FAc("yld", c)}/4*({p_("cash", c)}+{p_("sec", c)})-{FAc("kd", c)}/4*({p_("cp", c)}+{p_("ltd", c)})', NUM),
    'ebt': ('Pre-tax income', lambda c: f'={c_("opinc", c)}+{c_("oth", c)}', lambda c: f'={c_("opinc", c)}+{c_("oth", c)}', NUM),
    'tax': ('Income tax', lambda c: ISH['tax'](c), lambda c: f'={c_("ebt", c)}*{FAc("tax", c)}', NUM),
    'ni': ('Net income', lambda c: f'={c_("ebt", c)}-{c_("tax", c)}', lambda c: f'={c_("ebt", c)}-{c_("tax", c)}', NUM),
    'nim': ('   net margin', lambda c: f'={c_("ni", c)}/{c_("rev", c)}', lambda c: f'={c_("ni", c)}/{c_("rev", c)}', PCT),
    'da': ('Memo: depreciation & amortisation', lambda c: ISH['da'](c), lambda c: f'={FAc("dap", c)}*{p_("ppe", c)}', NUM),
    'capex': ('Memo: capital expenditure', lambda c: ISH['capex'](c), lambda c: f'={c_("ppe", c)}-{p_("ppe", c)}+{c_("da", c)}', NUM),
    'BS': ('Balance sheet (end of quarter)', None, None, NUM),
    'cash': ('Cash & cash equivalents', lambda c: BS_H['cash'] if c == 'G' else None, lambda c: f'={FAc("mincash", c)}+MAX(0,-{c_("need", c)})', NUM),
    'sec': ('Marketable securities', lambda c: BS_H['sec'] if c == 'G' else None, lambda c: f'={p_("sec", c)}', NUM),
    'ar': ('Accounts receivable', lambda c: BS_H['ar'] if c == 'G' else None, lambda c: f'={c_("rev", c)}*{FAc("ard", c)}/91', NUM),
    'oca': ('Prepaid & other current assets', lambda c: BS_H['tca'] - BS_H['cash'] - BS_H['sec'] - BS_H['ar'] if c == 'G' else None, lambda c: f'={c_("rev", c)}*{FAc("oca", c)}', NUM),
    'tca': ('Total current assets', lambda c: f'=SUM(G{R["cash"]}:G{R["oca"]})' if c == 'G' else None, lambda c: f'=SUM({c}{R["cash"]}:{c}{R["oca"]})', NUM),
    'ppe': ('Property & equipment, net', lambda c: BS_H['ppe'] if c == 'G' else None,
            lambda c: f'=IF({FAc("ppem", "$H")}=1,{ppe_trend(c)},{p_("ppe", c)}+{FAc("capexp", c)}*{c_("rev", c)}-{c_("da", c)})', NUM),
    'onca': ('Other non-current assets', lambda c: BS_H['ta'] - BS_H['tca'] - BS_H['ppe'] if c == 'G' else None, lambda c: f'={p_("onca", c)}', NUM),
    'ta': ('Total assets', lambda c: f'=G{R["tca"]}+G{R["ppe"]}+G{R["onca"]}' if c == 'G' else None, lambda c: f'={c_("tca", c)}+{c_("ppe", c)}+{c_("onca", c)}', NUM),
    'ap': ('Accounts payable', lambda c: BS_H['ap'] if c == 'G' else None, lambda c: f'={c_("rev", c)}*{FAc("app", c)}', NUM),
    'ocl': ('Accrued & other current liabilities', lambda c: BS_H['tcl'] - BS_H['ap'] - BS_H['cp'] if c == 'G' else None, lambda c: f'={c_("rev", c)}*{FAc("ocl", c)}', NUM),
    'cp': ('Commercial paper (plug: additional funds needed)', lambda c: BS_H['cp'] if c == 'G' else None, lambda c: f'=MAX(0,{c_("need", c)})', NUM),
    'tcl': ('Total current liabilities', lambda c: f'=SUM(G{R["ap"]}:G{R["cp"]})' if c == 'G' else None, lambda c: f'=SUM({c}{R["ap"]}:{c}{R["cp"]})', NUM),
    'ltd': ('Long-term debt', lambda c: BS_H['ltd'] if c == 'G' else None, lambda c: f'={p_("ltd", c)}+{FAc("newdebt", c)}', NUM),
    'oncl': ('Other non-current liabilities', lambda c: BS_H['tl'] - BS_H['tcl'] - BS_H['ltd'] if c == 'G' else None, lambda c: f'={p_("oncl", c)}', NUM),
    'tl': ('Total liabilities', lambda c: f'=G{R["tcl"]}+G{R["ltd"]}+G{R["oncl"]}' if c == 'G' else None, lambda c: f'={c_("tcl", c)}+{c_("ltd", c)}+{c_("oncl", c)}', NUM),
    'eq': ('Stockholders’ equity', lambda c: BS_H['eq'] if c == 'G' else None, lambda c: f'={p_("eq", c)}+{c_("ni", c)}-{FAc("div", c)}-{FAc("bb", c)}', NUM),
    'tle': ('Total liabilities & equity', lambda c: f'=G{R["tl"]}+G{R["eq"]}' if c == 'G' else None, lambda c: f'={c_("tl", c)}+{c_("eq", c)}', NUM),
    'check': ('Check: assets − liabilities − equity = 0', lambda c: f'=ROUND(G{R["ta"]}-G{R["tle"]},3)' if c == 'G' else None, lambda c: f'=ROUND({c_("ta", c)}-{c_("tle", c)},3)', NUM),
    'PLUG': ('How the plug works', None, None, NUM),
    'ta_ex': ('Assets before cash, plus the minimum cash', None, lambda c: f'={c_("sec", c)}+{c_("ar", c)}+{c_("oca", c)}+{c_("ppe", c)}+{c_("onca", c)}+{FAc("mincash", c)}', NUM),
    'tl_ex': ('Liabilities before commercial paper, plus equity', None, lambda c: f'={c_("ap", c)}+{c_("ocl", c)}+{c_("ltd", c)}+{c_("oncl", c)}+{c_("eq", c)}', NUM),
    'need': ('Funds needed (+ borrow as commercial paper, − surplus cash)', None, lambda c: f'={c_("ta_ex", c)}-{c_("tl_ex", c)}', NUM),
    'CF': ('Cash flow statement (forecast)', None, None, NUM),
    'c_ni': ('Net income', None, lambda c: f'={c_("ni", c)}', NUM),
    'c_da': ('+ Depreciation & amortisation', None, lambda c: f'={c_("da", c)}', NUM),
    'c_ar': ('− Increase in receivables', None, lambda c: f'=-({c_("ar", c)}-{p_("ar", c)})', NUM),
    'c_oca': ('− Increase in prepaid & other', None, lambda c: f'=-({c_("oca", c)}-{p_("oca", c)})', NUM),
    'c_ap': ('+ Increase in payables', None, lambda c: f'={c_("ap", c)}-{p_("ap", c)}', NUM),
    'c_ocl': ('+ Increase in accrued & other', None, lambda c: f'={c_("ocl", c)}-{p_("ocl", c)}', NUM),
    'cfo': ('Cash from operations', None, lambda c: f'=SUM({c}{R["c_ni"]}:{c}{R["c_ocl"]})', NUM),
    'c_capex': ('− Capital expenditure', None, lambda c: f'=-{c_("capex", c)}', NUM),
    'cff_cp': ('+ Commercial paper issued (− repaid)', None, lambda c: f'={c_("cp", c)}-{p_("cp", c)}', NUM),
    'cff_ltd': ('+ Long-term debt issued (− repaid)', None, lambda c: f'={c_("ltd", c)}-{p_("ltd", c)}', NUM),
    'c_div': ('− Dividends', None, lambda c: f'=-{FAc("div", c)}', NUM),
    'c_bb': ('− Share repurchases', None, lambda c: f'=-{FAc("bb", c)}', NUM),
    'netcf': ('Net change in cash', None, lambda c: f'={c_("cfo", c)}+{c_("c_capex", c)}+SUM({c}{R["cff_cp"]}:{c}{R["c_bb"]})', NUM),
    'cfcheck': ('Check: equals the change in cash on the balance sheet', None, lambda c: f'=ROUND({c_("netcf", c)}-({c_("cash", c)}-{p_("cash", c)}),3)', NUM),
    'fcf': ('Free cash flow (cash from operations − capex)', None, lambda c: f'={c_("cfo", c)}+{c_("c_capex", c)}', NUM),
}
BOLD = {'rev', 'opinc', 'ni', 'tca', 'ta', 'tcl', 'tl', 'eq', 'tle', 'check', 'need', 'cfo', 'netcf', 'cfcheck', 'fcf', 'cp'}
for k in LAY:
    if k == '_':
        continue
    lab, hf, ff, fmt = SPEC[k]
    r = R[k]
    if hf is None and ff is None:
        st.set(f'B{r}', lab, font=F_SECTION)
        continue
    st.set(f'B{r}', lab, font=F_BOLD if k in BOLD else Font(name='Calibri', size=11))
    for c in FQ:
        v = hf(c) if hf else None
        if v is None:
            continue
        if isinstance(v, str):
            st.set(f'{c}{r}', v, fmt, bold=k in BOLD)
        else:
            st.inp(f'{c}{r}', v, fmt)
    for c in FF:
        st.set(f'{c}{r}', ff(c), fmt, bold=k in BOLD)
    if k in ('check', 'cfcheck'):
        for c in (['G'] if k == 'check' else []) + FF:
            st.ws[f'{c}{r}'].fill = CHECK_FILL
    if k == 'cp':
        for c in FF:
            st.ws[f'{c}{r}'].fill = KEY_FILL
# reference column on FS Assumptions: what the last four reported quarters imply
SR = lambda k, c: f"'{ST}'!{c}{R[k]}"
for key, label, ttm, vals, fmt, why in DRV:
    if not ttm:
        continue
    r = FA[key]
    if ttm.startswith('sum:'):
        a, b = ttm[4:].split('/')
        den = '4' if b == '4' else f"SUM('{ST}'!D{R[b]}:G{R[b]})"
        f = f"=SUM('{ST}'!D{R[a]}:G{R[a]})/{den}" if a in R else '=(' + '+'.join(str(x) for x in IS_H[a]) + ')/4'
        if a not in R:
            vals_note = True
    elif ttm == 'da_rate':
        f = f"={SR('da', 'G')}/'FS Assumptions'!H{PH1 - 1}"
    elif ttm == 'ar_days':
        f = f"={SR('ar', 'G')}/{SR('rev', 'G')}*91"
    else:
        num = {'oca_pct': 'oca', 'ap_pct': 'ap', 'ocl_pct': 'ocl'}[ttm]
        f = f"={SR(num, 'G')}/{SR('rev', 'G')}"
    fa.set(f'C{r}', f, fmt)
    fa.ws[f'C{r}'].font = Font(name='Calibri', size=11, italic=True, color='1E7B34')
# annual roll-up: FY2026 = Q1–Q3 2026 actual + Q4 2026 forecast; FY2027 = next four quarters
for k in ('rev', 'cogs', 'rnd', 'sm', 'ga', 'opinc', 'oth', 'ebt', 'tax', 'ni', 'da', 'capex'):
    st.set(f'Q{R[k]}', f'=SUM(E{R[k]}:H{R[k]})', NUM, bold=k in BOLD)
    st.set(f'R{R[k]}', f'=SUM(I{R[k]}:L{R[k]})', NUM, bold=k in BOLD)
st.set(f'Q{R["g"]}', f"=Q{R['rev']}/SUMPRODUCT(('Data'!C{F0}:C{L0}=2025)*'Data'!F{F0}:F{L0})-1", PCT)
st.set(f'R{R["g"]}', f'=R{R["rev"]}/Q{R["rev"]}-1', PCT)
for k, a, b in (('opm', 'opinc', 'rev'), ('nim', 'ni', 'rev')):
    st.set(f'Q{R[k]}', f'=Q{R[a]}/Q{R[b]}', PCT); st.set(f'R{R[k]}', f'=R{R[a]}/R{R[b]}', PCT)
for k in ('cfo', 'fcf'):
    st.set(f'R{R[k]}', f'=SUM(I{R[k]}:L{R[k]})', NUM, bold=True)
st.set(f'Q{R["BS"]}', 'year-end', font=F_SUB, align='center'); st.set(f'R{R["BS"]}', 'year-end', font=F_SUB, align='center')
for k in ('cash', 'sec', 'ar', 'oca', 'tca', 'ppe', 'onca', 'ta', 'ap', 'ocl', 'cp', 'tcl', 'ltd', 'oncl', 'tl', 'eq', 'tle'):
    st.set(f'Q{R[k]}', f'=H{R[k]}', NUM); st.set(f'R{R[k]}', f'=L{R[k]}', NUM)
st.freeze('D6')

# ================================================================== Ratios
ra = Sheet(wb, 'Ratios', {'A': 2, 'B': 40, 'C': 36}, tab='7A4A9C')
for c in ['G'] + FF:
    ra.ws.column_dimensions[c].width = 12
for c in 'DEF':
    ra.ws.column_dimensions[c].hidden = True
ra.title_block('Ratios: last reported quarter and the forecast', 'Return and turnover ratios are annualised (quarter × 4) so they compare with annual figures.')
ra.header(['Ratio', 'Formula', '', '', '', 'Q3 2026A'] + [f"={ST}!{c}5".replace(ST, f"'{ST}'") for c in FF], first_col='B', row=5)
Sv = lambda k, c: f"'{ST}'!{c}{R[k]}"
RAT = [
    ('Liquidity', None),
    ('Current ratio', 'Current assets ÷ current liabilities', lambda c: f'={Sv("tca", c)}/{Sv("tcl", c)}', MULT),
    ('Quick ratio', '(Cash + securities + receivables) ÷ current liabilities', lambda c: f'=({Sv("cash", c)}+{Sv("sec", c)}+{Sv("ar", c)})/{Sv("tcl", c)}', MULT),
    ('Efficiency', None),
    ('Asset turnover (annualised)', 'Revenue × 4 ÷ total assets', lambda c: f'={Sv("rev", c)}*4/{Sv("ta", c)}', MULT),
    ('Receivable days', 'Receivables ÷ revenue × 91', lambda c: f'={Sv("ar", c)}/{Sv("rev", c)}*91', NUM1),
    ('Capex ÷ revenue', 'Capital expenditure ÷ revenue', lambda c: f'={Sv("capex", c)}/{Sv("rev", c)}', PCT),
    ('Profitability', None),
    ('Gross margin', '(Revenue − cost of revenue) ÷ revenue', lambda c: f'=1-{Sv("cogs", c)}/{Sv("rev", c)}', PCT),
    ('Operating margin', 'Operating income ÷ revenue', lambda c: f'={Sv("opm", c)}', PCT),
    ('Net margin', 'Net income ÷ revenue', lambda c: f'={Sv("nim", c)}', PCT),
    ('Return on assets (annualised)', 'Net income × 4 ÷ total assets', lambda c: f'={Sv("ni", c)}*4/{Sv("ta", c)}', PCT),
    ('Return on equity (annualised)', 'Net income × 4 ÷ equity', lambda c: f'={Sv("ni", c)}*4/{Sv("eq", c)}', PCT),
    ('Leverage', None),
    ('Debt to equity', '(Commercial paper + long-term debt) ÷ equity', lambda c: f'=({Sv("cp", c)}+{Sv("ltd", c)})/{Sv("eq", c)}', MULT),
    ('Debt ratio', 'Total liabilities ÷ total assets', lambda c: f'={Sv("tl", c)}/{Sv("ta", c)}', PCT),
    ('Equity multiplier', 'Total assets ÷ equity', lambda c: f'={Sv("ta", c)}/{Sv("eq", c)}', MULT),
    ('DuPont', None),
    ('ROE = net margin × asset turnover × equity multiplier', 'Product of the three (annualised)', lambda c: f'={Sv("nim", c)}*{Sv("rev", c)}*4/{Sv("ta", c)}*{Sv("ta", c)}/{Sv("eq", c)}', PCT),
]
ra.r = 6
for it in RAT:
    if it[1] is None:
        ra.section(it[0])
        continue
    lab, form, f, fmt = it
    r = ra.r
    ra.set(f'B{r}', lab); ra.set(f'C{r}', form, font=F_SUB)
    for c in ['G'] + FF:
        ra.set(f'{c}{r}', f(c), fmt)
    ra.r += 1
ra.freeze('D6')

# ================================================================== Summary (formula-written)
su = Sheet(wb, 'Summary', {'A': 2, 'B': 120}, tab=GOLD)
su.title_block('Forecast summary, written by formulas', 'Every sentence below is built from the model with text formulas, so it rewrites itself when the data or assumptions change.')
fy27 = f"'{ST}'!R{R['rev']}"
lines = [
    f'="Method: "&{CH_NAME}&", chosen "&IF(\'Compare\'!$C${C1 + 3}=0,"because it has the lowest average error (MAPE "&TEXT({CH_MAPE},"0.0%")&") over the last {EVAL} quarters.","by the analyst (MAPE "&TEXT({CH_MAPE},"0.0%")&" over the last {EVAL} quarters; the lowest is "&\'Compare\'!$C${C1 + 2}&").")',
    f'="Next quarter ("&TEXT(\'Forecast\'!B{FR0},"mmm yyyy")&"): revenue of $"&TEXT(\'Forecast\'!J{FR0},"#,##0")&" million, "&IF(\'Forecast\'!M{FR0}<0,"down ","up ")&TEXT(ABS(\'Forecast\'!M{FR0}),"0.0%")&" on the same quarter last year, with a rough 95% range of $"&TEXT(\'Forecast\'!K{FR0},"#,##0")&"–"&TEXT(\'Forecast\'!L{FR0},"#,##0")&" million."',
    f'="Full year: FY2026 revenue of $"&TEXT(\'{ST}\'!Q{R["rev"]},"#,##0")&" million ("&IF(\'{ST}\'!Q{R["g"]}<0,"-","+")&TEXT(ABS(\'{ST}\'!Q{R["g"]}),"0.0%")&") and FY2027 of $"&TEXT({fy27},"#,##0")&" million ("&IF(\'{ST}\'!R{R["g"]}<0,"-","+")&TEXT(ABS(\'{ST}\'!R{R["g"]}),"0.0%")&")."',
    f'="Profit: FY2027 operating margin "&TEXT(\'{ST}\'!R{R["opm"]},"0.0%")&" and net income of $"&TEXT(\'{ST}\'!R{R["ni"]},"#,##0")&" million, after capital expenditure of $"&TEXT(\'{ST}\'!R{R["capex"]},"#,##0")&" million ("&TEXT(\'{ST}\'!R{R["capex"]}/{fy27},"0%")&" of revenue)."',
    f'="Funding: free cash flow in FY2027 is $"&IF(\'{ST}\'!R{R["fcf"]}<0,"-","")&TEXT(ABS(\'{ST}\'!R{R["fcf"]}),"#,##0")&" million. "&IF(MAX(\'{ST}\'!H{R["cp"]}:O{R["cp"]})>0,"The plan needs up to $"&TEXT(MAX(\'{ST}\'!H{R["cp"]}:O{R["cp"]}),"#,##0")&" million of commercial paper (additional funds needed), peaking in "&INDEX(\'{ST}\'!H5:O5,MATCH(MAX(\'{ST}\'!H{R["cp"]}:O{R["cp"]}),\'{ST}\'!H{R["cp"]}:O{R["cp"]},0))&".","No new borrowing is needed: cash stays above the minimum in every quarter.")',
    f'="Balance sheet check: "&IF(SUMPRODUCT(ABS(\'{ST}\'!G{R["check"]}:O{R["check"]}))<0.01,"balances in every quarter.","does NOT balance: see the check row on Statements.")',
]
su.r = 4
for f in lines:
    su.set(f'B{su.r}', f, wrap=True)
    su.ws.row_dimensions[su.r].height = 32
    su.r += 1
su.r += 1
su.set(f'B{su.r}', 'What to add yourself: why the trend should continue or change (product launches, ad pricing, regulation), what management guided in the last earnings release, and how your numbers compare with analysts’ consensus.', font=F_SUB, wrap=True)

# ================================================================== Start
sa = Sheet(wb, 'Start', {'A': 2, 'B': 30, 'C': 96}, tab=GOLD)
sa.title_block('Forecasting template · Sunflower Intelligence', 'Revenue forecast by five methods, then the three statements as a percent of sales. Change the yellow cells; everything else recalculates.')
steps = [
    ('1. Data', 'Quarterly revenue, oldest first, from the 10-Q and 10-K filings.'),
    ('2. Decomposition', 'Centred moving average → seasonal index → deseasonalised trend → fitted.'),
    ('3. SES, Holt, Holt-Winters', 'Exponential smoothing with 1, 2 and 3 constants. Use Data › Solver to minimise the SSE cell by changing the constants (0 to 1).'),
    ('4. Regression', 'LINEST on t and three quarter dummies (log of revenue).'),
    ('5. Compare', 'MSE, RMSE, MAE and MAPE on the last 12 quarters; the lowest MAPE is picked unless you choose another.'),
    ('6. Forecast', 'Eight quarters by every method, the chosen one, and a rough 95% band.'),
    ('7. FS Assumptions', 'Costs as % of revenue, working-capital days, tax, depreciation, dividends, minimum cash, PP&E method.'),
    ('8. Statements', 'Quarterly income statement, balance sheet (commercial paper is the plug) and cash flow; FY2026 and FY2027 totals.'),
    ('9. Ratios and Summary', 'Liquidity, efficiency, profitability, leverage, DuPont; a formula-written summary.'),
]
sa.r = 4
for a, b in steps:
    sa.set(f'B{sa.r}', a, font=F_BOLD); sa.set(f'C{sa.r}', b, wrap=True); sa.r += 1
sa.r += 1
sa.set(f'B{sa.r}', 'Status', font=F_SECTION); sa.r += 1
sa.set(f'B{sa.r}', 'Method in use'); sa.set(f'C{sa.r}', f'={CH_NAME}&" (MAPE "&TEXT({CH_MAPE},"0.0%")&")"', font=F_BOLD); sa.r += 1
sa.set(f'B{sa.r}', 'Balance sheet'); sa.set(f'C{sa.r}', f"=IF(SUMPRODUCT(ABS('{ST}'!G{R['check']}:O{R['check']}))<0.01,\"Balances every quarter\",\"Does not balance\")", font=F_BOLD); sa.r += 1
sa.set(f'B{sa.r}', 'Cash flow ties to cash'); sa.set(f'C{sa.r}', f"=IF(SUMPRODUCT(ABS('{ST}'!H{R['cfcheck']}:O{R['cfcheck']}))<0.01,\"Yes\",\"No\")", font=F_BOLD); sa.r += 2
sa.set(f'B{sa.r}', 'Colour code', font=F_SECTION); sa.r += 1
sa.inp(f'B{sa.r}', 'Blue on yellow'); sa.set(f'C{sa.r}', 'An input: type here.'); sa.r += 1
sa.set(f'B{sa.r}', 'Black'); sa.set(f'C{sa.r}', 'A formula.'); sa.r += 1
sa.set(f'B{sa.r}', 'Gold fill', fill=KEY_FILL); sa.set(f'C{sa.r}', 'A switch or key output.'); sa.r += 2
sa.set(f'C{sa.r}', 'Example: Meta Platforms (META), quarters to September 30, 2026. A teaching example, not investment advice.', font=F_SUB); sa.r += 1
sa.set(f'C{sa.r}', 'Step-by-step guide: https://ruibinray.github.io/sunflower-intelligence/learn/forecasting-model/', font=F_SUB)

order = ['Start', 'Summary', 'Data', 'Decomposition', 'SES', 'Holt', 'Holt-Winters', 'Regression', 'Compare', 'Forecast', 'FS Assumptions', 'Statements', 'Ratios']
wb._sheets = [wb[n] for n in order]
wb.active = 0
for ws in wb.worksheets:
    ws.sheet_view.tabSelected = ws.title == 'Start'
wb.calculation.fullCalcOnLoad = True
os.makedirs(os.path.dirname(OUT), exist_ok=True)
wb.save(OUT)
json.dump({'stmt': R, 'fr0': FR0, 'c0': C0, 'c1': C1, 'fa': FA, 'start_status': [len(steps) + 6, len(steps) + 7, len(steps) + 8]},
          open(os.path.join(HERE, 'forecast-map.json'), 'w'), indent=1)
print('wrote', OUT)
