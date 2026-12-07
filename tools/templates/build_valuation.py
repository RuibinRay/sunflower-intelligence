"""Build the company valuation template (Excel, live formulas) used by learn/valuation-model/.

    python3 tools/templates/build_valuation.py            # writes assets/downloads/sunflower-company-valuation-template.xlsx

The workbook ships filled with Costco Wholesale (COST): five fiscal years (FY2022-FY2026) typed from the
10-K filings on SEC EDGAR, market data from Yahoo Finance captured on 2026-12-05, the 10-year Treasury
yield from the U.S. Treasury, and the implied equity risk premium from Damodaran. Every other number is a
formula, so replacing the yellow input cells with another company's figures re-runs the whole model:
statements -> ratios -> cost of capital -> DCF -> multiples -> rating -> the written report.

Nothing here is an opinion generator: the report sheet joins numbers into sentences with Excel text
formulas, and the rating is a rule (upside against two thresholds the user can change).
"""
import json
import os
import sys
from datetime import date

from openpyxl import Workbook
from openpyxl.chart import BarChart, LineChart, Reference
from openpyxl.chart.label import DataLabelList
from openpyxl.styles import Alignment, Font
from openpyxl.workbook.defined_name import DefinedName

sys.path.insert(0, os.path.dirname(__file__))
from xl import (Sheet, dropdown, F_IN, F_BOLD, F_SUB, F_SECTION, F_HEAD, HEAD_FILL, INPUT_FILL, KEY_FILL, CHECK_FILL,
                BAND_FILL, NUM, NUM1, NUM2, PCT, PCT2, MULT, USD, DATE, NAVY, GOLD)

HERE = os.path.dirname(__file__)
ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
OUT = os.path.join(ROOT, 'assets', 'downloads', 'sunflower-company-valuation-template.xlsx')
MARKET = json.load(open(os.path.join(HERE, 'market-data.json')))

HC = ['D', 'E', 'F', 'G', 'H']          # historical fiscal years
FC = ['I', 'J', 'K', 'L', 'M']          # forecast fiscal years
AC = HC + FC
PREV = {c: chr(ord(c) - 1) for c in AC}
LASTH, FIRSTF, LASTF = 'H', 'I', 'M'

# ------------------------------------------------------------------ the example company (Costco, $ millions)
CO = dict(
    name='Costco Wholesale Corporation', ticker='COST', exchange='NASDAQ Global Select',
    sector='Consumer Staples (GICS) · Consumer Staples Merchandise Retail', units='USD millions, except per-share data',
    fye=date(2026, 8, 30), valdate=date(2026, 12, 4), price=1105.04, hi52=1123.67, lo52=844.06,
    beta=0.82, rf=0.0501, erp=0.0423, spread=0.0070, dps=5.88, analyst='Your name',
)
YEARS = [2022, 2023, 2024, 2025, 2026]
ENDS = [date(2022, 8, 28), date(2023, 9, 3), date(2024, 9, 1), date(2025, 8, 31), date(2026, 8, 30)]
HIST = {
    'rev':   [226954, 242290, 254453, 275235, 303154],
    'cogs':  [199382, 212586, 222358, 239886, 264279],
    'sga':   [19779, 21590, 22810, 24966, 27190],
    'rnd':   [0, 0, 0, 0, 0],
    'oox':   [0, 0, 0, 0, 0],
    'ebit_r': [7793, 8114, 9285, 10383, 11685],
    'intexp': [158, 160, 169, 154, 145],
    'intinc': [205, 533, 624, 589, 711],
    'tax':   [1925, 2195, 2373, 2719, 3025],
    'nci':   [71, 0, 0, 0, 0],
    'ni_r':  [5844, 6292, 7367, 8099, 9226],
    'shares': [444.757, 444.452, 444.759, 444.803, 444.427],
    'eps_r': [13.14, 14.16, 16.56, 18.21, 20.76],
    'cash':  [10203, 13700, 9906, 14161, 20207],
    'sti':   [846, 1534, 1238, 1123, 1094],
    'ar':    [2241, 2285, 2721, 3203, 3959],
    'inv':   [17907, 16651, 18647, 18116, 19324],
    'tca':   [32696, 35879, 34246, 38380, 46582],
    'ppe':   [24646, 26684, 29032, 31909, 35633],
    'ta':    [64166, 68994, 69831, 77099, 89045],
    'ap':    [17848, 17483, 19421, 19783, 22591],
    'std':   [73, 1081, 103, 75, 2248],
    'tcl':   [31998, 33583, 35464, 37108, 43952],
    'ltd':   [6484, 5377, 5794, 5713, 3914],
    'tl':    [43519, 43936, 46209, 47935, 53242],
    'eq':    [20647, 25058, 23622, 29164, 35803],
    'cfo':   [7392, 11068, 11339, 13335, 15817],
    'da':    [1900, 2077, 2237, 2426, 2674],
    'capex': [3891, 4323, 4710, 5498, 6435],
    'div':   [1498, 1251, 9041, 2183, 2458],
    'bb':    [439, 676, 700, 903, 848],
}
WHERE = {  # where each line sits in a U.S. 10-K (Item 8 unless noted)
    'rev': 'Item 8 · Income statement · Total revenue (net sales + membership fees)',
    'cogs': 'Income statement · Cost of revenue / Merchandise costs',
    'sga': 'Income statement · Selling, general and administrative',
    'rnd': 'Income statement · Research and development (0 if none)',
    'oox': 'Income statement · Any other operating line (pre-opening, restructuring…)',
    'ebit_r': 'Income statement · Operating income (used only as a check)',
    'intexp': 'Income statement · Interest expense (type as a positive number)',
    'intinc': 'Income statement · Interest income and other, net',
    'tax': 'Income statement · Provision for income taxes',
    'nci': 'Income statement · Net income attributable to noncontrolling interests',
    'ni_r': 'Income statement · Net income attributable to the company (check)',
    'shares': 'Income statement · Diluted shares used in EPS (millions)',
    'eps_r': 'Income statement · Diluted EPS (check)',
    'cash': 'Balance sheet · Cash and cash equivalents',
    'sti': 'Balance sheet · Short-term investments / marketable securities',
    'ar': 'Balance sheet · Receivables, net',
    'inv': 'Balance sheet · Inventories',
    'tca': 'Balance sheet · Total current assets',
    'ppe': 'Balance sheet · Property, plant and equipment, net',
    'ta': 'Balance sheet · Total assets',
    'ap': 'Balance sheet · Accounts payable',
    'std': 'Balance sheet · Short-term debt + current portion of long-term debt',
    'tcl': 'Balance sheet · Total current liabilities',
    'ltd': 'Balance sheet · Long-term debt, excluding current portion',
    'tl': 'Balance sheet · Total liabilities',
    'eq': 'Balance sheet · Total equity (including noncontrolling interests)',
    'cfo': 'Cash flow statement · Net cash provided by operating activities',
    'da': 'Cash flow statement · Depreciation and amortization',
    'capex': 'Cash flow statement · Additions to property and equipment (positive)',
    'div': 'Cash flow statement · Cash dividends paid (positive)',
    'bb': 'Cash flow statement · Repurchases of common stock (positive)',
}
PEERS = [  # Yahoo Finance › Statistics, captured 2026-12-05 (Market cap and EV in $ billions)
    ('WMT', 'Walmart', 998.04, 1080.0, 48.11, 23.68, 1.45, 9.96),
    ('TGT', 'Target', 79.66, 94.26, 16.35, 9.39, 0.86, 4.34),
    ('BJ', "BJ's Wholesale Club", 12.93, 15.56, 19.63, 12.33, 0.66, 5.30),
    ('DG', 'Dollar General', 30.17, 44.37, 16.94, 12.11, 0.99, 3.18),
    ('KR', 'Kroger', 39.50, 63.41, 13.74, 10.48, 0.41, 7.25),
]
# Recorded scenario prices: written by tools/templates/check_valuation.py after it recalculates each case.
SCEN_PATH = os.path.join(HERE, 'valuation-scenarios.json')
SCEN = json.load(open(SCEN_PATH)) if os.path.exists(SCEN_PATH) else {'base': None, 'bull': None, 'bear': None}

wb = Workbook()
wb.remove(wb.active)

def W(sheet):  # quoted sheet name for formulas
    return f"'{sheet}'!"

# ================================================================== Start
st = Sheet(wb, 'Start', {'A': 2, 'B': 30, 'C': 70, 'D': 18, 'E': 18}, tab=GOLD)

# ================================================================== Inputs
inp = Sheet(wb, 'Inputs', {'A': 2, 'B': 46, 'C': 58, 'D': 13, 'E': 13, 'F': 13, 'G': 13, 'H': 13, 'I': 3}, tab='1F4FBF')
inp.title_block('Inputs: the only sheet you type on', 'Yellow cells with blue text are inputs. Replace them with your company. Everything else in the workbook is a formula.')
inp.section('1. Company and market data')
info = [
    ('name', 'Company name', CO['name'], None, 'Cover page of the 10-K'),
    ('ticker', 'Ticker', CO['ticker'], None, 'Cover page · Trading symbol'),
    ('exchange', 'Exchange', CO['exchange'], None, 'Cover page · Name of each exchange'),
    ('sector', 'Sector / industry', CO['sector'], None, 'Yahoo Finance › Profile, or MSCI GICS'),
    ('units', 'Units', CO['units'], None, 'Top of each statement: “in millions”'),
    ('analyst', 'Analyst', CO['analyst'], None, 'You'),
    ('fye', 'Latest fiscal year end (balance-sheet date)', CO['fye'], DATE, 'Balance sheet column heading'),
    ('valdate', 'Valuation date (price date)', CO['valdate'], DATE, 'The day you took the share price'),
    ('price', 'Share price ($)', CO['price'], USD, 'Yahoo Finance › Summary › At close'),
    ('hi52', '52-week high ($)', CO['hi52'], USD, 'Yahoo Finance › Summary › 52 Week Range'),
    ('lo52', '52-week low ($)', CO['lo52'], USD, 'Yahoo Finance › Summary › 52 Week Range'),
    ('beta', 'Beta, 5Y monthly (published)', CO['beta'], NUM2, 'Yahoo Finance › Statistics › Beta (5Y Monthly)'),
    ('rf', 'Risk-free rate (10-year Treasury yield)', CO['rf'], PCT2, 'home.treasury.gov › Daily Treasury Par Yield Curve › 10 Yr'),
    ('erp', 'Equity risk premium', CO['erp'], PCT2, 'Damodaran, implied ERP (start of 2026): pages.stern.nyu.edu/~adamodar'),
    ('spread', 'Credit spread over Treasuries (for cost of debt)', CO['spread'], PCT2, 'Rating agency rating → typical spread (Damodaran ratings table); or the YTM of the company’s bonds'),
    ('dps', 'Annual dividend per share, regular ($)', CO['dps'], USD, 'Yahoo Finance › Summary › Forward Dividend'),
]
for key, label, val, fmt, src in info:
    r = inp.r
    inp.rows[key] = r
    inp.set(f'B{r}', label)
    inp.inp(f'D{r}', val, fmt)
    inp.ws.merge_cells(f'D{r}:F{r}') if isinstance(val, str) else None
    inp.set(f'G{r}', src, font=F_SUB)
    inp.r += 1
inp.skip()
inp.section('2. Five years of financial statements (from the 10-K, Item 8)')
inp.note('Type costs, interest, tax, capex, dividends and buybacks as positive numbers. Grey notes say where each line is in the 10-K.')
hr = inp.header(['Line item', 'Where in the 10-K'] + [f'FY{y}' for y in YEARS])
inp.rows['fy'] = inp.r
inp.line('fy', 'Fiscal year', {c: y for c, y in zip(HC, YEARS)}, fmt='0', kind='input', src='The year the fiscal year ends')
inp.line('end', 'Fiscal year end date', {c: d for c, d in zip(HC, ENDS)}, fmt=DATE, kind='input', src='Column headings of the statements')
blocks = [
    ('Income statement', ['rev', 'cogs', 'sga', 'rnd', 'oox', 'ebit_r', 'intexp', 'intinc', 'tax', 'nci', 'ni_r', 'shares', 'eps_r']),
    ('Balance sheet', ['cash', 'sti', 'ar', 'inv', 'tca', 'ppe', 'ta', 'ap', 'std', 'tcl', 'ltd', 'tl', 'eq']),
    ('Cash flow statement', ['cfo', 'da', 'capex', 'div', 'bb']),
]
LABELS = {
    'rev': 'Revenue', 'cogs': 'Cost of revenue', 'sga': 'Selling, general & administrative', 'rnd': 'Research & development',
    'oox': 'Other operating expenses', 'ebit_r': 'Operating income (reported)', 'intexp': 'Interest expense', 'intinc': 'Interest income & other, net',
    'tax': 'Income tax expense', 'nci': 'Net income to noncontrolling interests', 'ni_r': 'Net income to the company (reported)',
    'shares': 'Diluted shares (millions)', 'eps_r': 'Diluted EPS (reported, $)', 'cash': 'Cash & cash equivalents', 'sti': 'Short-term investments',
    'ar': 'Receivables', 'inv': 'Inventories', 'tca': 'Total current assets', 'ppe': 'PP&E, net', 'ta': 'Total assets', 'ap': 'Accounts payable',
    'std': 'Short-term debt & current portion of LTD', 'tcl': 'Total current liabilities', 'ltd': 'Long-term debt', 'tl': 'Total liabilities',
    'eq': 'Total equity', 'cfo': 'Cash from operations', 'da': 'Depreciation & amortization', 'capex': 'Capital expenditure', 'div': 'Dividends paid',
    'bb': 'Share repurchases',
}
for name, keys in blocks:
    r = inp.r
    inp.set(f'B{r}', name, font=F_SECTION)
    inp.r += 1
    for k in keys:
        fmt = NUM2 if k in ('shares', 'eps_r') else NUM
        inp.line(k, LABELS[k], {c: v for c, v in zip(HC, HIST[k])}, fmt=fmt, kind='input', src=WHERE[k])
inp.skip()
inp.section('3. Checks: every one should say OK before you trust the model')
I = lambda k, c: f'{c}{inp.rows[k]}'
inp.line('chk_ebit', 'Operating income: revenue − costs = reported?', {c: f'=IF(ABS({I("rev",c)}-{I("cogs",c)}-{I("sga",c)}-{I("rnd",c)}-{I("oox",c)}-{I("ebit_r",c)})<1,"OK","Check")' for c in HC}, src='If not OK, a cost line is missing: put it in Other operating expenses')
inp.line('chk_ni', 'Net income: rebuilt = reported?', {c: f'=IF(ABS({I("ebit_r",c)}-{I("intexp",c)}+{I("intinc",c)}-{I("tax",c)}-{I("nci",c)}-{I("ni_r",c)})<2,"OK","Check")' for c in HC}, src='If not OK, check interest, other income and the minority share')
inp.line('chk_bs', 'Balance sheet: assets = liabilities + equity?', {c: f'=IF(ABS({I("ta",c)}-{I("tl",c)}-{I("eq",c)})<1,"OK","Check")' for c in HC}, src='Total equity must include noncontrolling interests')
inp.line('chk_ca', 'Current assets ≥ the lines inside them?', {c: f'=IF({I("tca",c)}>={I("cash",c)}+{I("sti",c)}+{I("ar",c)}+{I("inv",c)},"OK","Check")' for c in HC})
inp.freeze('D5')

# ================================================================== Top-down
td = Sheet(wb, 'Top-down', {'A': 2, 'B': 50, 'C': 16, 'D': 12, 'E': 12, 'F': 12, 'G': 12, 'H': 12, 'I': 12, 'J': 12, 'K': 12, 'L': 12, 'M': 12, 'N': 3, 'O': 60}, tab='56632C')
td.title_block('Top-down analysis: economy → industry → company revenue', 'Start from the economy, then the industry, then what the company itself controls (stores, prices, share). The result feeds the revenue growth on the Assumptions sheet.')
td.header(['', 'Source / note'] + [f'FY{y}A' for y in YEARS] + [f'FY{y}E' for y in range(2027, 2032)])
td.line('fy', 'Fiscal year', {**{c: f"={W('Inputs')}{c}{inp.rows['fy']}" for c in HC}, **{c: f'={PREV[c]}{td.r}+1' for c in FC}}, fmt='0', kind='link')
td.section('1. Economy (assumptions: update from CBO, the Fed’s projections or the IMF World Economic Outlook)')
td.line('gdp', 'Real GDP growth, United States', {c: 0.018 for c in FC}, fmt=PCT, kind='input', src='Assumption · CBO / Fed SEP / IMF WEO')
td.line('cpi', 'Inflation (CPI)', {c: 0.025 for c in FC}, fmt=PCT, kind='input', src='Assumption · CBO / Fed SEP / IMF WEO')
td.line('ngdp', 'Nominal GDP growth = (1 + real)(1 + inflation) − 1', {c: f'=(1+{c}{td.rows["gdp"]})*(1+{c}{td.rows["cpi"]})-1' for c in FC}, fmt=PCT)
td.section('2. Company drivers (from the 10-K: Item 1 Business and Item 7 MD&A)')
td.line('wh_end', 'Warehouses (stores) at year end', {'F': 890, 'G': 914, 'H': 939}, fmt=NUM, kind='input', src='10-K Item 1: “operated 939, 914 and 890 warehouses”')
wr = td.rows['wh_end']
for c in FC:
    td.ws[f'{c}{wr}'] = f'={PREV[c]}{wr}+{c}{wr + 1}'
    td.ws[f'{c}{wr}'].number_format = NUM
td.line('wh_new', 'Net new warehouses opened', {'G': '=G%d-F%d' % (wr, wr), 'H': '=H%d-G%d' % (wr, wr), **{c: 28 for c in FC}}, fmt=NUM, kind='input', src='10-K Item 7: plans to open up to 33 in FY2027, incl. 5 relocations (28 net)')
for c in ('G', 'H'):
    td.ws[f'{c}{td.rows["wh_new"]}'].font = Font(name='Calibri', size=11)
    td.ws[f'{c}{td.rows["wh_new"]}'].fill = INPUT_FILL.__class__()
td.line('wh_g', 'Growth in warehouses', {c: f'={c}{td.rows["wh_new"]}/{PREV[c]}{wr}' for c in ['G', 'H'] + FC}, fmt=PCT)
td.line('prod', 'New-warehouse productivity (first-year sales ÷ a mature warehouse)', {c: 0.5 for c in FC}, fmt=PCT, kind='input', src='Assumption: new stores ramp up over several years')
td.line('comp_h', 'Comparable sales growth (reported)', {'F': 0.05, 'G': 0.06, 'H': 0.08}, fmt=PCT, kind='input', src='10-K Item 7 table: “Increases in comparable sales, Total Company”')
td.section('3. Comparable sales by scenario (the main lever: price, traffic, ticket)')
td.line('comp_base', 'Base case', {c: v for c, v in zip(FC, [0.060, 0.055, 0.050, 0.045, 0.040])}, fmt=PCT, kind='input', src='Fades from the recent 6–8% toward nominal GDP')
td.line('comp_bull', 'Bull case (base + uplift)', {c: f'={c}{td.rows["comp_base"]}+$C${td.r}' for c in FC}, fmt=PCT, src=0.015)
td.ws[f'C{td.rows["comp_bull"]}'].font = F_IN; td.ws[f'C{td.rows["comp_bull"]}'].fill = INPUT_FILL; td.ws[f'C{td.rows["comp_bull"]}'].number_format = PCT
td.line('comp_bear', 'Bear case (base − cut)', {c: f'={c}{td.rows["comp_base"]}-$C${td.r}' for c in FC}, fmt=PCT, src=0.025)
td.ws[f'C{td.rows["comp_bear"]}'].font = F_IN; td.ws[f'C{td.rows["comp_bear"]}'].fill = INPUT_FILL; td.ws[f'C{td.rows["comp_bear"]}'].number_format = PCT
td.section('4. Revenue growth = (1 + comparable sales) × (1 + warehouse growth × productivity) − 1')
for key, comp, label in (('g_base', 'comp_base', 'Revenue growth, base'), ('g_bull', 'comp_bull', 'Revenue growth, bull'), ('g_bear', 'comp_bear', 'Revenue growth, bear')):
    td.line(key, label, {c: f'=(1+{c}{td.rows[comp]})*(1+{c}{td.rows["wh_g"]}*{c}{td.rows["prod"]})-1' for c in FC}, fmt=PCT, bold=key == 'g_base')
td.line('g_hist', 'Revenue growth, actual', {c: f"={W('Inputs')}{c}{inp.rows['rev']}/{W('Inputs')}{PREV[c]}{inp.rows['rev']}-1" for c in HC[1:]}, fmt=PCT, kind='link')
td.line('share', 'Growth above the economy (base − nominal GDP): market-share gain', {c: f'={c}{td.rows["g_base"]}-{c}{td.rows["ngdp"]}' for c in FC}, fmt=PCT)
td.note('Read it like this: if base growth is far above nominal GDP for five years, you are assuming the company keeps taking share. Say why in the report (Industry section).', col='B')
td.freeze('D5')

# ================================================================== Assumptions
asm = Sheet(wb, 'Assumptions', {'A': 2, 'B': 44, 'C': 12, 'D': 11, 'E': 11, 'F': 11, 'G': 11, 'H': 11, 'I': 11, 'J': 11, 'K': 11, 'L': 11, 'M': 11, 'N': 3, 'O': 58}, tab='C99216')
asm.title_block('Assumptions: one row per driver, three cases for the big four', 'Pick the case in D5. The live row (bold) is what the model uses; it picks Base, Bull or Bear with CHOOSE().')
asm.set('B5', 'Scenario in use (1 = Base, 2 = Bull, 3 = Bear)', font=F_BOLD)
asm.inp('D5', 1, '0'); asm.ws['D5'].fill = KEY_FILL
dropdown(asm.ws, 'D5', [1, 2, 3])
asm.set('E5', '=CHOOSE($D$5,"Base case","Bull case","Bear case")', font=F_BOLD)
SEL = "'Assumptions'!$D$5"
asm.r = 7
asm.header(['Driver', '5-yr avg'] + [f'FY{y}A' for y in YEARS] + [f'FY{y}E' for y in range(2027, 2032)] + ['', 'Why this number'])
asm.line('fy', 'Fiscal year', {**{c: f"={W('Inputs')}{c}{inp.rows['fy']}" for c in HC}, **{c: f'={PREV[c]}{asm.r}+1' for c in FC}}, fmt='0', kind='link')

M_ = 'Model'  # sheet name used before it exists


def mref(key, c):
    return f"'{M_}'!{c}{{{key}}}"  # placeholder, resolved after Model rows are known


DRIVERS = []  # (key, label, hist_formula_template, fmt, scen, base, bull, bear, why)


def driver(key, label, hist, fmt, why, base, bull=None, bear=None):
    DRIVERS.append((key, label, hist, fmt, why, base, bull, bear))


driver('g', 'Revenue growth', 'g', PCT, 'From Top-down: comparable sales and new warehouses',
       [f"='Top-down'!{c}{td.rows['g_base']}" for c in FC], [f"='Top-down'!{c}{td.rows['g_bull']}" for c in FC], [f"='Top-down'!{c}{td.rows['g_bear']}" for c in FC])
driver('cogs', 'Cost of revenue, % of revenue', 'cogs_pct', PCT2, 'FY2026 was 87.18%; base holds it; bull assumes a little more membership mix',
       [0.8715] * 5, [0.8695] * 5, [0.8740] * 5)
driver('sga', 'SG&A, % of revenue', 'sga_pct', PCT2, 'FY2026 was 8.97%; scale keeps it flat in the base case', [0.0895] * 5, [0.0885] * 5, [0.0910] * 5)
driver('capex', 'Capital expenditure, % of revenue', 'capex_pct', PCT2, '10-K Item 7: about $7.5bn planned for FY2027 (≈2.3% of revenue)',
       [0.023, 0.023, 0.0225, 0.022, 0.022], [0.022] * 5, [0.025] * 5)
driver('rnd', 'R&D, % of revenue', 'rnd_pct', PCT2, 'Costco reports none', [0.0] * 5)
driver('oox', 'Other operating expenses, % of revenue', 'oox_pct', PCT2, 'None in FY2022–26', [0.0] * 5)
driver('da', 'Depreciation & amortization, % of revenue', 'da_pct', PCT2, 'Rises slowly as the capex step-up depreciates', [0.0090, 0.0091, 0.0092, 0.0093, 0.0094])
driver('tax', 'Effective tax rate, % of pre-tax income', 'tax_pct', PCT2, 'FY2026 effective rate 24.7%', [0.247] * 5)
driver('kd_book', 'Interest rate on debt (interest ÷ last year’s debt)', 'int_rate', PCT2, 'Coupon on existing notes; new borrowing would cost more', [0.026] * 5)
driver('yld', 'Yield on cash and short-term investments', 'yld', PCT2, 'FY2026 earned 4.7%; assume lower rates ahead', [0.040] * 5)
driver('ard', 'Receivable days (receivables ÷ revenue × 365)', 'ar_days', NUM1, 'Warehouse clubs are paid at the till', [4.8] * 5)
driver('invd', 'Inventory days (inventory ÷ cost of revenue × 365)', 'inv_days', NUM1, 'Fast-turning inventory, ~27 days', [26.7] * 5)
driver('apd', 'Payable days (payables ÷ cost of revenue × 365)', 'ap_days', NUM1, 'Suppliers are paid after the goods sell', [31.2] * 5)
driver('oca', 'Other current assets, % of revenue', 'oca_pct', PCT2, 'Plug from total current assets', [0.0066] * 5)
driver('ocl', 'Other current liabilities, % of revenue', 'ocl_pct', PCT2, 'Accruals, member rewards, deferred fees', [0.0630] * 5)
driver('payout', 'Regular dividends, % of net income', 'payout', PCT, 'Regular payout ≈ 27%; special dividends are not forecast', [0.30] * 5)
driver('bbp', 'Buybacks, % of net income', 'bb_pct', PCT, 'FY2026 ≈ 9%', [0.10] * 5)
driver('newdebt', 'New borrowing (+) or repayment (−), $m', None, NUM, 'Debt held flat; change if the 10-K lists maturities', [0] * 5)
driver('shchg', 'Change in diluted shares per year', 'sh_chg', PCT2, 'Buybacks roughly offset stock awards', [-0.001] * 5)
driver('mincash', 'Minimum cash balance, $m (below it the model borrows: AFN)', None, NUM, 'About one month of costs', [10000] * 5)
ASM_ROWS = {}
for key, label, hist, fmt, why, base, bull, bear in DRIVERS:
    if bull is not None:
        r = asm.r
        ASM_ROWS[key] = r
        asm.line(None, label + ' (live)', {c: f'=CHOOSE({SEL},{c}{r + 1},{c}{r + 2},{c}{r + 3})' for c in FC}, fmt=fmt, bold=True)
        asm.ws[f'O{r}'] = why; asm.ws[f'O{r}'].font = F_SUB
        asm.line(None, '   Base', {c: v for c, v in zip(FC, base)}, fmt=fmt, kind='input')
        asm.line(None, '   Bull', {c: v for c, v in zip(FC, bull)}, fmt=fmt, kind='input')
        asm.line(None, '   Bear', {c: v for c, v in zip(FC, bear)}, fmt=fmt, kind='input')
    else:
        r = asm.r
        ASM_ROWS[key] = r
        asm.line(None, label, {c: v for c, v in zip(FC, base)}, fmt=fmt, kind='input')
        asm.ws[f'O{r}'] = why; asm.ws[f'O{r}'].font = F_SUB
    asm.rows[key] = r
asm.freeze('D9')


def A(key, c):
    return f"'Assumptions'!{c}{ASM_ROWS[key]}"


# ================================================================== Model (three statements)
mo = Sheet(wb, 'Model', {'A': 2, 'B': 46, 'C': 4, 'D': 12, 'E': 12, 'F': 12, 'G': 12, 'H': 12, 'I': 12, 'J': 12, 'K': 12, 'L': 12, 'M': 12}, tab=NAVY)
mo.title_block('Model: income statement, balance sheet and cash flow, five years back and five ahead',
               'Actual columns read the Inputs sheet; forecast columns use the Assumptions. The balance sheet balances by construction: cash comes from the cash flow statement.')
mo.header(['$ millions', ''] + [f'FY{y}A' for y in YEARS] + [f'FY{y}E' for y in range(2027, 2032)])
IN = lambda k, c: f"={W('Inputs')}{c}{inp.rows[k]}"
INv = lambda k, c: f"{W('Inputs')}{c}{inp.rows[k]}"
mo.line('fy', 'Fiscal year', {**{c: IN('fy', c) for c in HC}, **{c: f'={PREV[c]}{mo.r}+1' for c in FC}}, fmt='0', kind='link')
mo.line('af', 'Actual / forecast', {**{c: 'A' for c in HC}, **{c: 'F' for c in FC}}, fmt='@')
R = lambda k, c: f'{c}{mo.rows[k]}'  # cell in Model


def mline(key, label, hist, fc, fmt=NUM, bold=False, top=False, kind_h='link'):
    cells = {}
    for c in HC:
        cells[c] = hist(c) if callable(hist) else hist
    for c in FC:
        cells[c] = fc(c) if callable(fc) else fc
    r = mo.r
    mo.rows[key] = r
    mo.set(f'B{r}', label, font=F_BOLD if bold else Font(name='Calibri', size=11))
    for c, v in cells.items():
        if v is None:
            continue
        cell = mo.ws[f'{c}{r}']
        cell.value = v
        cell.number_format = fmt
        is_link = c in HC and isinstance(v, str) and v.startswith(f"='Inputs'")
        cell.font = Font(name='Calibri', size=11, bold=bold, color='1E7B34' if is_link else '000000')
        if top:
            from xl import TOP
            cell.border = TOP
    mo.r += 1
    return r


# Row numbers are needed before formulas that refer forward (cash, revolver), so lay out rows first.
LAYOUT = ['IS', 'rev', 'g', 'cogs', 'gp', 'gm', 'sga', 'rnd', 'oox', 'ebit', 'ebitm', 'da', 'ebitda', 'ebitdam', 'intexp', 'intinc', 'ebt', 'tax', 'taxr', 'nci', 'ni', 'nim', 'shares', 'eps', 'dps',
          '_', 'BS', 'cash', 'sti', 'ar', 'inv', 'oca', 'tca', 'ppe', 'onca', 'ta', 'ap', 'std', 'ocl', 'tcl', 'ltd', 'rvl', 'oncl', 'tl', 'eq', 'tle', 'check',
          '_', 'CF', 'cf_ni', 'cf_da', 'cf_ar', 'cf_inv', 'cf_oca', 'cf_ap', 'cf_ocl', 'cfo', 'cf_capex', 'cfi', 'cf_debt', 'cf_div', 'cf_bb', 'cf_pre', 'cash_pre', 'cf_draw', 'cff', 'netcf', 'endcash',
          '_', 'NWC', 'nwc', 'dnwc', 'fcff_h']
start = mo.r
for i, k in enumerate(LAYOUT):
    if k not in ('_',):
        mo.rows[k] = start + i
P = lambda k, c: f'{PREV[c]}{mo.rows[k]}'
rowof = lambda k: mo.rows[k]
spec = {
    'IS': ('Income statement', None, None, NUM, True),
    'rev': ('Revenue', lambda c: IN('rev', c), lambda c: f'={P("rev", c)}*(1+{A("g", c)})', NUM, True),
    'g': ('   growth', lambda c: None if c == 'D' else f'={R("rev", c)}/{P("rev", c)}-1', lambda c: f'={R("rev", c)}/{P("rev", c)}-1', PCT, False),
    'cogs': ('Cost of revenue', lambda c: IN('cogs', c), lambda c: f'={R("rev", c)}*{A("cogs", c)}', NUM, False),
    'gp': ('Gross profit', lambda c: f'={R("rev", c)}-{R("cogs", c)}', lambda c: f'={R("rev", c)}-{R("cogs", c)}', NUM, True),
    'gm': ('   gross margin', lambda c: f'={R("gp", c)}/{R("rev", c)}', lambda c: f'={R("gp", c)}/{R("rev", c)}', PCT, False),
    'sga': ('Selling, general & administrative', lambda c: IN('sga', c), lambda c: f'={R("rev", c)}*{A("sga", c)}', NUM, False),
    'rnd': ('Research & development', lambda c: IN('rnd', c), lambda c: f'={R("rev", c)}*{A("rnd", c)}', NUM, False),
    'oox': ('Other operating expenses', lambda c: IN('oox', c), lambda c: f'={R("rev", c)}*{A("oox", c)}', NUM, False),
    'ebit': ('Operating income (EBIT)', lambda c: f'={R("gp", c)}-{R("sga", c)}-{R("rnd", c)}-{R("oox", c)}', lambda c: f'={R("gp", c)}-{R("sga", c)}-{R("rnd", c)}-{R("oox", c)}', NUM, True),
    'ebitm': ('   operating margin', lambda c: f'={R("ebit", c)}/{R("rev", c)}', lambda c: f'={R("ebit", c)}/{R("rev", c)}', PCT, False),
    'da': ('Depreciation & amortization (inside the costs above)', lambda c: IN('da', c), lambda c: f'={R("rev", c)}*{A("da", c)}', NUM, False),
    'ebitda': ('EBITDA', lambda c: f'={R("ebit", c)}+{R("da", c)}', lambda c: f'={R("ebit", c)}+{R("da", c)}', NUM, True),
    'ebitdam': ('   EBITDA margin', lambda c: f'={R("ebitda", c)}/{R("rev", c)}', lambda c: f'={R("ebitda", c)}/{R("rev", c)}', PCT, False),
    'intexp': ('Interest expense', lambda c: IN('intexp', c), lambda c: f'={A("kd_book", c)}*({P("std", c)}+{P("ltd", c)}+{P("rvl", c)})', NUM, False),
    'intinc': ('Interest income & other', lambda c: IN('intinc', c), lambda c: f'={A("yld", c)}*({P("cash", c)}+{P("sti", c)})', NUM, False),
    'ebt': ('Pre-tax income', lambda c: f'={R("ebit", c)}-{R("intexp", c)}+{R("intinc", c)}', lambda c: f'={R("ebit", c)}-{R("intexp", c)}+{R("intinc", c)}', NUM, True),
    'tax': ('Income tax', lambda c: IN('tax', c), lambda c: f'={R("ebt", c)}*{A("tax", c)}', NUM, False),
    'taxr': ('   effective tax rate', lambda c: f'={R("tax", c)}/{R("ebt", c)}', lambda c: f'={R("tax", c)}/{R("ebt", c)}', PCT, False),
    'nci': ('Noncontrolling interests', lambda c: IN('nci', c), lambda c: 0, NUM, False),
    'ni': ('Net income to shareholders', lambda c: f'={R("ebt", c)}-{R("tax", c)}-{R("nci", c)}', lambda c: f'={R("ebt", c)}-{R("tax", c)}-{R("nci", c)}', NUM, True),
    'nim': ('   net margin', lambda c: f'={R("ni", c)}/{R("rev", c)}', lambda c: f'={R("ni", c)}/{R("rev", c)}', PCT, False),
    'shares': ('Diluted shares (millions)', lambda c: IN('shares', c), lambda c: f'={P("shares", c)}*(1+{A("shchg", c)})', NUM1, False),
    'eps': ('Diluted EPS ($)', lambda c: f'={R("ni", c)}/{R("shares", c)}', lambda c: f'={R("ni", c)}/{R("shares", c)}', NUM2, True),
    'dps': ('Dividends per share paid ($)', lambda c: f'={INv("div", c)}/{R("shares", c)}', lambda c: f'=-{R("cf_div", c)}/{R("shares", c)}', NUM2, False),
    'BS': ('Balance sheet (year end)', None, None, NUM, True),
    'cash': ('Cash & equivalents', lambda c: IN('cash', c), lambda c: f'={R("endcash", c)}', NUM, False),
    'sti': ('Short-term investments', lambda c: IN('sti', c), lambda c: f'={P("sti", c)}', NUM, False),
    'ar': ('Receivables', lambda c: IN('ar', c), lambda c: f'={R("rev", c)}*{A("ard", c)}/365', NUM, False),
    'inv': ('Inventories', lambda c: IN('inv', c), lambda c: f'={R("cogs", c)}*{A("invd", c)}/365', NUM, False),
    'oca': ('Other current assets', lambda c: f'={INv("tca", c)}-{INv("cash", c)}-{INv("sti", c)}-{INv("ar", c)}-{INv("inv", c)}', lambda c: f'={R("rev", c)}*{A("oca", c)}', NUM, False),
    'tca': ('Total current assets', lambda c: f'=SUM({c}{rowof("cash")}:{c}{rowof("oca")})', lambda c: f'=SUM({c}{rowof("cash")}:{c}{rowof("oca")})', NUM, True),
    'ppe': ('PP&E, net', lambda c: IN('ppe', c), lambda c: f'={P("ppe", c)}+{A("capex", c)}*{R("rev", c)}-{R("da", c)}', NUM, False),
    'onca': ('Other non-current assets', lambda c: f'={INv("ta", c)}-{INv("tca", c)}-{INv("ppe", c)}', lambda c: f'={P("onca", c)}', NUM, False),
    'ta': ('Total assets', lambda c: f'={R("tca", c)}+{R("ppe", c)}+{R("onca", c)}', lambda c: f'={R("tca", c)}+{R("ppe", c)}+{R("onca", c)}', NUM, True),
    'ap': ('Accounts payable', lambda c: IN('ap', c), lambda c: f'={R("cogs", c)}*{A("apd", c)}/365', NUM, False),
    'std': ('Short-term debt', lambda c: IN('std', c), lambda c: f'={P("std", c)}', NUM, False),
    'ocl': ('Other current liabilities', lambda c: f'={INv("tcl", c)}-{INv("ap", c)}-{INv("std", c)}', lambda c: f'={R("rev", c)}*{A("ocl", c)}', NUM, False),
    'tcl': ('Total current liabilities', lambda c: f'=SUM({c}{rowof("ap")}:{c}{rowof("ocl")})', lambda c: f'=SUM({c}{rowof("ap")}:{c}{rowof("ocl")})', NUM, True),
    'ltd': ('Long-term debt', lambda c: IN('ltd', c), lambda c: f'={P("ltd", c)}+{A("newdebt", c)}', NUM, False),
    'rvl': ('Revolver: additional funds needed (AFN)', lambda c: 0, lambda c: f'=MAX(0,{P("rvl", c)}+{A("mincash", c)}-{R("cash_pre", c)})', NUM, False),
    'oncl': ('Other non-current liabilities', lambda c: f'={INv("tl", c)}-{INv("tcl", c)}-{INv("ltd", c)}', lambda c: f'={P("oncl", c)}', NUM, False),
    'tl': ('Total liabilities', lambda c: f'={R("tcl", c)}+{R("ltd", c)}+{R("rvl", c)}+{R("oncl", c)}', lambda c: f'={R("tcl", c)}+{R("ltd", c)}+{R("rvl", c)}+{R("oncl", c)}', NUM, True),
    'eq': ('Total equity', lambda c: IN('eq', c), lambda c: f'={P("eq", c)}+{R("ni", c)}+{R("cf_div", c)}+{R("cf_bb", c)}', NUM, False),
    'tle': ('Total liabilities & equity', lambda c: f'={R("tl", c)}+{R("eq", c)}', lambda c: f'={R("tl", c)}+{R("eq", c)}', NUM, True),
    'check': ('Check: assets − (liabilities + equity) = 0', lambda c: f'=ROUND({R("ta", c)}-{R("tle", c)},3)', lambda c: f'=ROUND({R("ta", c)}-{R("tle", c)},3)', NUM, True),
    'CF': ('Cash flow statement (forecast)', None, None, NUM, True),
    'cf_ni': ('Net income', None, lambda c: f'={R("ni", c)}', NUM, False),
    'cf_da': ('+ Depreciation & amortization', None, lambda c: f'={R("da", c)}', NUM, False),
    'cf_ar': ('− Increase in receivables', None, lambda c: f'=-({R("ar", c)}-{P("ar", c)})', NUM, False),
    'cf_inv': ('− Increase in inventories', None, lambda c: f'=-({R("inv", c)}-{P("inv", c)})', NUM, False),
    'cf_oca': ('− Increase in other current assets', None, lambda c: f'=-({R("oca", c)}-{P("oca", c)})', NUM, False),
    'cf_ap': ('+ Increase in payables', None, lambda c: f'={R("ap", c)}-{P("ap", c)}', NUM, False),
    'cf_ocl': ('+ Increase in other current liabilities', None, lambda c: f'={R("ocl", c)}-{P("ocl", c)}', NUM, False),
    'cfo': ('Cash from operations', lambda c: IN('cfo', c), lambda c: f'=SUM({c}{rowof("cf_ni")}:{c}{rowof("cf_ocl")})', NUM, True),
    'cf_capex': ('− Capital expenditure', lambda c: f'=-{INv("capex", c)}', lambda c: f'=-{A("capex", c)}*{R("rev", c)}', NUM, False),
    'cfi': ('Cash from investing', lambda c: None, lambda c: f'={R("cf_capex", c)}', NUM, True),
    'cf_debt': ('+ New debt (− repayment)', None, lambda c: f'=({R("std", c)}+{R("ltd", c)})-({P("std", c)}+{P("ltd", c)})', NUM, False),
    'cf_div': ('− Dividends', lambda c: f'=-{INv("div", c)}', lambda c: f'=-{A("payout", c)}*{R("ni", c)}', NUM, False),
    'cf_bb': ('− Share repurchases', lambda c: f'=-{INv("bb", c)}', lambda c: f'=-{A("bbp", c)}*{R("ni", c)}', NUM, False),
    'cf_pre': ('Financing before the revolver', None, lambda c: f'={R("cf_debt", c)}+{R("cf_div", c)}+{R("cf_bb", c)}', NUM, False),
    'cash_pre': ('Cash before the revolver', None, lambda c: f'={P("cash", c)}+{R("cfo", c)}+{R("cfi", c)}+{R("cf_pre", c)}', NUM, False),
    'cf_draw': ('+ Revolver drawn (− repaid)', None, lambda c: f'={R("rvl", c)}-{P("rvl", c)}', NUM, False),
    'cff': ('Cash from financing', None, lambda c: f'={R("cf_pre", c)}+{R("cf_draw", c)}', NUM, True),
    'netcf': ('Net change in cash', None, lambda c: f'={R("cfo", c)}+{R("cfi", c)}+{R("cff", c)}', NUM, False),
    'endcash': ('Ending cash', None, lambda c: f'={P("cash", c)}+{R("netcf", c)}', NUM, True),
    'NWC': ('Working capital and free cash flow', None, None, NUM, True),
    'nwc': ('Operating working capital (AR + inventory + other CA − AP − other CL)', lambda c: f'={R("ar", c)}+{R("inv", c)}+{R("oca", c)}-{R("ap", c)}-{R("ocl", c)}', lambda c: f'={R("ar", c)}+{R("inv", c)}+{R("oca", c)}-{R("ap", c)}-{R("ocl", c)}', NUM, False),
    'dnwc': ('Increase in working capital', lambda c: None if c == 'D' else f'={R("nwc", c)}-{P("nwc", c)}', lambda c: f'={R("nwc", c)}-{P("nwc", c)}', NUM, False),
    'fcff_h': ('Free cash flow to the firm (EBIT×(1−t) + D&A − capex − ΔNWC)', lambda c: None if c == 'D' else f'={R("ebit", c)}*(1-{R("taxr", c)})+{R("da", c)}+{R("cf_capex", c)}-{R("dnwc", c)}',
               lambda c: f'={R("ebit", c)}*(1-{R("taxr", c)})+{R("da", c)}+{R("cf_capex", c)}-{R("dnwc", c)}', NUM, True),
}
for k in LAYOUT:
    if k == '_':
        mo.r += 1
        continue
    label, hf, ff, fmt, bold = spec[k]
    if hf is None and ff is None:
        mo.set(f'B{mo.rows[k]}', label, font=F_SECTION)
        mo.r += 1
        continue
    assert mo.r == mo.rows[k], (k, mo.r, mo.rows[k])
    mline(k, label, (lambda c, hf=hf: hf(c) if hf else None), (lambda c, ff=ff: ff(c)), fmt=fmt, bold=bold,
          top=k in ('gp', 'ebit', 'ebt', 'ni', 'tca', 'ta', 'tcl', 'tl', 'tle', 'cfo', 'endcash'))
for c in AC:
    mo.ws[f'{c}{mo.rows["check"]}'].fill = CHECK_FILL
mo.freeze('D5')

# fill the historical driver rows on Assumptions now that Model rows exist
HISTF = {
    'g': lambda c: None if c == 'D' else f"='Model'!{R('g', c)}",
    'cogs_pct': lambda c: f"='Model'!{R('cogs', c)}/'Model'!{R('rev', c)}",
    'sga_pct': lambda c: f"='Model'!{R('sga', c)}/'Model'!{R('rev', c)}",
    'capex_pct': lambda c: f"=-'Model'!{R('cf_capex', c)}/'Model'!{R('rev', c)}",
    'rnd_pct': lambda c: f"='Model'!{R('rnd', c)}/'Model'!{R('rev', c)}",
    'oox_pct': lambda c: f"='Model'!{R('oox', c)}/'Model'!{R('rev', c)}",
    'da_pct': lambda c: f"='Model'!{R('da', c)}/'Model'!{R('rev', c)}",
    'tax_pct': lambda c: f"='Model'!{R('taxr', c)}",
    'int_rate': lambda c: None if c == 'D' else f"='Model'!{R('intexp', c)}/('Model'!{P('std', c)}+'Model'!{P('ltd', c)})",
    'yld': lambda c: None if c == 'D' else f"='Model'!{R('intinc', c)}/('Model'!{P('cash', c)}+'Model'!{P('sti', c)})",
    'ar_days': lambda c: f"='Model'!{R('ar', c)}/'Model'!{R('rev', c)}*365",
    'inv_days': lambda c: f"='Model'!{R('inv', c)}/'Model'!{R('cogs', c)}*365",
    'ap_days': lambda c: f"='Model'!{R('ap', c)}/'Model'!{R('cogs', c)}*365",
    'oca_pct': lambda c: f"='Model'!{R('oca', c)}/'Model'!{R('rev', c)}",
    'ocl_pct': lambda c: f"='Model'!{R('ocl', c)}/'Model'!{R('rev', c)}",
    'payout': lambda c: f"=-'Model'!{R('cf_div', c)}/'Model'!{R('ni', c)}",
    'bb_pct': lambda c: f"=-'Model'!{R('cf_bb', c)}/'Model'!{R('ni', c)}",
    'sh_chg': lambda c: None if c == 'D' else f"='Model'!{R('shares', c)}/'Model'!{P('shares', c)}-1",
}
for key, label, hist, fmt, why, base, bull, bear in DRIVERS:
    r = ASM_ROWS[key]
    if not hist:
        continue
    for c in HC:
        f = HISTF[hist](c)
        if f:
            cell = asm.ws[f'{c}{r}']
            cell.value = f
            cell.number_format = fmt
            cell.font = Font(name='Calibri', size=11, color='1E7B34')
    asm.ws[f'C{r}'] = f'=AVERAGE(D{r}:H{r})'
    asm.ws[f'C{r}'].number_format = fmt
    asm.ws[f'C{r}'].font = Font(name='Calibri', size=11, italic=True)

# ================================================================== Ratios
ra = Sheet(wb, 'Ratios', {'A': 2, 'B': 46, 'C': 30, 'D': 11, 'E': 11, 'F': 11, 'G': 11, 'H': 11, 'I': 11, 'J': 11, 'K': 11, 'L': 11, 'M': 11}, tab='7A4A9C')
ra.title_block('Financial ratios: actual and forecast', 'Same five families as the class workbooks: liquidity, efficiency, profitability, leverage, DuPont, plus per-share and cash-flow ratios.')
ra.header(['Ratio', 'Formula'] + [f'FY{y}A' for y in YEARS] + [f'FY{y}E' for y in range(2027, 2032)])
M = lambda k, c: f"'Model'!{R(k, c)}"
MP = lambda k, c: f"'Model'!{P(k, c)}"
RAT = [
    ('Liquidity', None),
    ('cur', 'Current ratio', 'Current assets ÷ current liabilities', lambda c: f'={M("tca", c)}/{M("tcl", c)}', MULT),
    ('quick', 'Quick ratio', '(Cash + ST investments + receivables) ÷ current liabilities', lambda c: f'=({M("cash", c)}+{M("sti", c)}+{M("ar", c)})/{M("tcl", c)}', MULT),
    ('cashr', 'Cash ratio', '(Cash + ST investments) ÷ current liabilities', lambda c: f'=({M("cash", c)}+{M("sti", c)})/{M("tcl", c)}', MULT),
    ('Efficiency', None),
    ('at', 'Asset turnover', 'Revenue ÷ total assets', lambda c: f'={M("rev", c)}/{M("ta", c)}', MULT),
    ('fat', 'Fixed-asset turnover', 'Revenue ÷ PP&E', lambda c: f'={M("rev", c)}/{M("ppe", c)}', MULT),
    ('invt', 'Inventory turnover', 'Cost of revenue ÷ inventory', lambda c: f'={M("cogs", c)}/{M("inv", c)}', MULT),
    ('dso', 'Days sales outstanding', 'Receivables ÷ revenue × 365', lambda c: f'={M("ar", c)}/{M("rev", c)}*365', NUM1),
    ('dio', 'Days inventory', 'Inventory ÷ cost of revenue × 365', lambda c: f'={M("inv", c)}/{M("cogs", c)}*365', NUM1),
    ('dpo', 'Days payables', 'Payables ÷ cost of revenue × 365', lambda c: f'={M("ap", c)}/{M("cogs", c)}*365', NUM1),
    ('ccc', 'Cash conversion cycle (days)', 'DSO + DIO − DPO', lambda c: f'={c}{{dso}}+{c}{{dio}}-{c}{{dpo}}', NUM1),
    ('Profitability', None),
    ('gm', 'Gross margin', 'Gross profit ÷ revenue', lambda c: f'={M("gm", c)}', PCT),
    ('om', 'Operating margin', 'EBIT ÷ revenue', lambda c: f'={M("ebitm", c)}', PCT),
    ('em', 'EBITDA margin', 'EBITDA ÷ revenue', lambda c: f'={M("ebitdam", c)}', PCT),
    ('nm', 'Net margin', 'Net income ÷ revenue', lambda c: f'={M("nim", c)}', PCT),
    ('roa', 'Return on assets', 'Net income ÷ total assets', lambda c: f'={M("ni", c)}/{M("ta", c)}', PCT),
    ('roe', 'Return on equity', 'Net income ÷ total equity', lambda c: f'={M("ni", c)}/{M("eq", c)}', PCT),
    ('roic', 'Return on invested capital', 'EBIT×(1−t) ÷ (debt + equity − cash − ST investments)', lambda c: f'={M("ebit", c)}*(1-{M("taxr", c)})/({M("std", c)}+{M("ltd", c)}+{M("rvl", c)}+{M("eq", c)}-{M("cash", c)}-{M("sti", c)})', PCT),
    ('Leverage and solvency', None),
    ('de', 'Debt to equity', 'Total debt ÷ equity', lambda c: f'=({M("std", c)}+{M("ltd", c)}+{M("rvl", c)})/{M("eq", c)}', MULT),
    ('dr', 'Debt ratio', 'Total liabilities ÷ total assets', lambda c: f'={M("tl", c)}/{M("ta", c)}', PCT),
    ('ndebitda', 'Net debt ÷ EBITDA', '(Debt − cash − ST investments) ÷ EBITDA', lambda c: f'=({M("std", c)}+{M("ltd", c)}+{M("rvl", c)}-{M("cash", c)}-{M("sti", c)})/{M("ebitda", c)}', MULT),
    ('icov', 'Interest coverage', 'EBIT ÷ interest expense', lambda c: f'=IFERROR({M("ebit", c)}/{M("intexp", c)},0)', MULT),
    ('DuPont: ROE = margin × turnover × leverage', None),
    ('dp_m', 'Net margin', 'Net income ÷ revenue', lambda c: f'={M("nim", c)}', PCT),
    ('dp_t', '× Asset turnover', 'Revenue ÷ assets', lambda c: f'={M("rev", c)}/{M("ta", c)}', MULT),
    ('dp_l', '× Equity multiplier', 'Assets ÷ equity', lambda c: f'={M("ta", c)}/{M("eq", c)}', MULT),
    ('dp_roe', 'Return on equity (product)', 'Product of the three', lambda c: f'={c}{{dp_m}}*{c}{{dp_t}}*{c}{{dp_l}}', PCT),
    ('Cash flow and per share', None),
    ('fcf', 'Free cash flow to the firm ($m)', 'From the Model sheet', lambda c: None if c == 'D' else f'={M("fcff_h", c)}', NUM),
    ('capint', 'Capex ÷ D&A', 'Above 1× means the asset base is growing', lambda c: f'=-{M("cf_capex", c)}/{M("da", c)}', MULT),
    ('payr', 'Dividend payout', 'Dividends ÷ net income', lambda c: f'=-{M("cf_div", c)}/{M("ni", c)}', PCT),
    ('eps', 'Diluted EPS ($)', 'Net income ÷ diluted shares', lambda c: f'={M("eps", c)}', NUM2),
    ('bvps', 'Book value per share ($)', 'Equity ÷ diluted shares', lambda c: f'={M("eq", c)}/{M("shares", c)}', NUM2),
    ('sgr', 'Sustainable growth rate', 'ROE × (1 − payout), the class formula', lambda c: f'={c}{{roe}}*(1-{c}{{payr}})', PCT),
]
for item in RAT:
    if item[1] is None:
        ra.section(item[0])
        continue
    key, label, form, f, fmt = item
    ra.rows[key] = ra.r
    ra.r += 1
ra.r = 6
for item in RAT:
    if item[1] is None:
        ra.r += 1
        continue
    key, label, form, f, fmt = item
    r = ra.rows[key]
    ra.set(f'B{r}', label)
    ra.set(f'C{r}', form, font=F_SUB)
    for c in AC:
        v = f(c)
        if v is None:
            continue
        for k2, r2 in ra.rows.items():
            v = v.replace('{' + k2 + '}', str(r2))
        ra.set(f'{c}{r}', v, fmt)
ra.freeze('D5')

# ================================================================== Beta
be = Sheet(wb, 'Beta', {'A': 2, 'B': 12, 'C': 13, 'D': 13, 'E': 12, 'F': 12, 'G': 3, 'H': 40, 'I': 14}, tab='5A6372')
be.title_block('Beta by regression: the stock’s monthly returns against the S&P 500', 'Paste 61 monthly Adj Close prices for the stock and ^GSPC from Yahoo Finance › Historical Data › Frequency: Monthly. Oldest at the top.')
be.header(['Month', 'Stock Adj Close', 'S&P 500 Adj Close', 'Stock return', 'Market return'], first_col='B')
rows = MARKET['monthly_adj_close']['rows']
first = be.r
for i, (d, sp, mk) in enumerate(rows):
    r = be.r
    be.inp(f'B{r}', date.fromisoformat(d), 'mmm yyyy')
    be.inp(f'C{r}', sp, NUM2)
    be.inp(f'D{r}', mk, NUM2)
    if i:
        be.set(f'E{r}', f'=C{r}/C{r - 1}-1', PCT2)
        be.set(f'F{r}', f'=D{r}/D{r - 1}-1', PCT2)
    be.r += 1
last = be.r - 1
rng_y, rng_x = f'E{first + 1}:E{last}', f'F{first + 1}:F{last}'
stats = [
    ('n', 'Monthly returns used', f'=COUNT({rng_y})', '0'),
    ('raw', 'Raw beta = SLOPE(stock, market)', f'=SLOPE({rng_y},{rng_x})', NUM2),
    ('alpha', 'Alpha per month = INTERCEPT', f'=INTERCEPT({rng_y},{rng_x})', PCT2),
    ('corr', 'Correlation', f'=CORREL({rng_y},{rng_x})', NUM2),
    ('r2', 'R² (share of risk that is market risk)', f'=RSQ({rng_y},{rng_x})', PCT),
    ('adj', 'Adjusted beta = 0.67 × raw + 0.33 (Blume)', '=0.67*I{raw}+0.33', NUM2),
    ('vol_s', 'Stock volatility, annualised', f'=STDEV({rng_y})*SQRT(12)', PCT),
    ('vol_m', 'Market volatility, annualised', f'=STDEV({rng_x})*SQRT(12)', PCT),
    ('check', 'Check: correlation × vol ratio = raw beta', '=I{corr}*I{vol_s}/I{vol_m}', NUM2),
]
r0 = first
for k, lab, f, fmt in stats:
    be.rows[k] = r0
    r0 += 1
for k, lab, f, fmt in stats:
    r = be.rows[k]
    be.set(f'H{r}', lab)
    for k2, r2 in be.rows.items():
        f = f.replace('{' + k2 + '}', str(r2))
    be.set(f'I{r}', f, fmt, bold=k in ('raw', 'adj'))
be.note(MARKET['monthly_adj_close']['source'] + '. The last row is the month to date.', row=r0 + 1, col='H')
be.freeze('B6')

# ================================================================== WACC
wa = Sheet(wb, 'WACC', {'A': 2, 'B': 46, 'C': 3, 'D': 14, 'E': 3, 'F': 60}, tab='C0392B')
wa.title_block('Cost of capital: CAPM for equity, yield for debt, weighted by market values', 'WACC = E/V × Re + D/V × Rd × (1 − t). Re = Rf + β × ERP.')
wa.set('B4', 'Which beta (1 = published, 2 = regression raw, 3 = regression adjusted)', font=F_BOLD)
wa.inp('D4', 1, '0'); wa.ws['D4'].fill = KEY_FILL
dropdown(wa.ws, 'D4', [1, 2, 3])
wa.r = 6
IN_ = lambda k: f"'Inputs'!$D${inp.rows[k]}"
items = [
    ('Cost of equity', None, None, None),
    ('rf', 'Risk-free rate (10-year Treasury)', f'={IN_("rf")}', PCT2, 'Inputs'),
    ('b_pub', 'Beta, published (Yahoo, 5Y monthly)', f'={IN_("beta")}', NUM2, 'Inputs'),
    ('b_raw', 'Beta, regression raw', f"='Beta'!I{be.rows['raw']}", NUM2, 'Beta sheet: SLOPE of 60 monthly returns'),
    ('b_adj', 'Beta, regression adjusted', f"='Beta'!I{be.rows['adj']}", NUM2, 'Beta sheet: Blume adjustment toward 1'),
    ('beta', 'Beta used', '=CHOOSE($D$4,D{b_pub},D{b_raw},D{b_adj})', NUM2, 'Picked in D4'),
    ('erp', 'Equity risk premium', f'={IN_("erp")}', PCT2, 'Inputs (Damodaran implied ERP)'),
    ('ke', 'Cost of equity = Rf + β × ERP', '=D{rf}+D{beta}*D{erp}', PCT2, 'CAPM'),
    ('Cost of debt', None, None, None),
    ('spread', 'Credit spread', f'={IN_("spread")}', PCT2, 'Inputs'),
    ('kd', 'Pre-tax cost of debt = Rf + spread', '=D{rf}+D{spread}', PCT2, 'What the company would pay to borrow today'),
    ('t', 'Tax rate (forecast effective rate, first year)', f"='Assumptions'!I{ASM_ROWS['tax']}", PCT2, 'Assumptions'),
    ('kd_at', 'After-tax cost of debt', '=D{kd}*(1-D{t})', PCT2, 'Interest is tax-deductible'),
    ('Weights at market value', None, None, None),
    ('mcap', 'Market value of equity = price × diluted shares ($m)', f"={IN_('price')}*'Inputs'!H{inp.rows['shares']}", NUM, 'Inputs'),
    ('debt', 'Debt (book value as a proxy for market value, $m)', f"='Model'!H{mo.rows['std']}+'Model'!H{mo.rows['ltd']}", NUM, 'Latest balance sheet; leases left out on both sides'),
    ('v', 'Total capital', '=D{mcap}+D{debt}', NUM, ''),
    ('we', 'Equity weight E/V', '=D{mcap}/D{v}', PCT, ''),
    ('wd', 'Debt weight D/V', '=D{debt}/D{v}', PCT, ''),
    ('wacc', 'WACC', '=D{we}*D{ke}+D{wd}*D{kd_at}', PCT2, 'The discount rate for free cash flow to the firm'),
]
for it in items:
    if it[1] is None:
        wa.section(it[0])
        continue
    wa.rows[it[0]] = wa.r
    wa.r += 1
wa.r = 6
for it in items:
    if it[1] is None:
        wa.r += 1
        continue
    k, lab, f, fmt, note = it
    r = wa.rows[k]
    for k2, r2 in wa.rows.items():
        f = f.replace('{' + k2 + '}', str(r2))
    wa.set(f'B{r}', lab, font=F_BOLD if k in ('ke', 'wacc') else None)
    c = wa.set(f'D{r}', f, fmt, bold=k in ('ke', 'wacc'))
    if k == 'wacc':
        c.fill = KEY_FILL
    wa.set(f'F{r}', note, font=F_SUB)
WACC = f"'WACC'!$D${wa.rows['wacc']}"
KE = f"'WACC'!$D${wa.rows['ke']}"
# WACC sensitivity: beta (rows) x ERP (cols)
r = wa.rows["wacc"] + 2
wa.section('Sensitivity: WACC for other betas (down) and equity risk premiums (across)', row=r)
hdr = wa.r
wa.set(f'B{hdr}', 'β \\ ERP', font=F_BOLD)
cols = ['D', 'E', 'F', 'G', 'H']
for i, c in enumerate(cols):
    wa.ws.column_dimensions[c].width = max(wa.ws.column_dimensions[c].width or 0, 12)
for i, c in enumerate(['D', 'E', 'F', 'G', 'H']):
    wa.set(f'{c}{hdr}', f'=$D${wa.rows["erp"]}+{(i - 2) * 0.005}', PCT2, bold=True)
for j in range(5):
    rr = hdr + 1 + j
    wa.set(f'B{rr}', f'=$D${wa.rows["beta"]}+{(j - 2) * 0.1}', NUM2, bold=True)
    for c in ['D', 'E', 'F', 'G', 'H']:
        wa.set(f'{c}{rr}', f'=$D${wa.rows["we"]}*($D${wa.rows["rf"]}+$B{rr}*{c}${hdr})+$D${wa.rows["wd"]}*$D${wa.rows["kd_at"]}', PCT2)
wa.ws.column_dimensions['F'].width = 12
wa.set(f'J{wa.rows["rf"]}', 'Notes', font=F_BOLD)
for k, it in zip(range(len(items)), items):
    pass
# move notes from column F (now used by the grid) to column J
for it in items:
    if it[1] is None:
        continue
    r = wa.rows[it[0]]
    note = wa.ws[f'F{r}'].value
    wa.ws[f'F{r}'] = None
    wa.set(f'J{r}', note, font=F_SUB)
wa.ws.column_dimensions['J'].width = 58

# ================================================================== DCF
dc = Sheet(wb, 'DCF', {'A': 2, 'B': 48, 'C': 14, 'D': 3, 'E': 3, 'F': 3, 'G': 3, 'H': 12, 'I': 12, 'J': 12, 'K': 12, 'L': 12, 'M': 12, 'N': 3, 'O': 44, 'P': 14}, tab='1E7B34')
for c in 'DEFG':
    dc.ws.column_dimensions[c].hidden = True
dc.title_block('Discounted cash flow: free cash flow to the firm, discounted at WACC', 'Enterprise value = PV of five years of FCFF + PV of the terminal value. Equity = EV − debt + cash. Price = equity ÷ diluted shares.')
dc.set('B4', 'Terminal growth rate (perpetual, after FY2031)', font=F_BOLD)
dc.inp('C4', 0.030, PCT2); dc.ws['C4'].fill = KEY_FILL
dc.set('O4', 'Keep it at or below long-run nominal GDP growth and below WACC.', font=F_SUB)
dc.r = 6
dc.header(['$ millions', '', '', '', '', '', 'FY2026A'] + [f'FY{y}E' for y in range(2027, 2032)])
Mv = lambda k, c: f"'Model'!{c}{mo.rows[k]}"
DL = [
    ('t', 'Period (years from fiscal year end)', {c: i + 1 for i, c in enumerate(FC)}, '0'),
    ('ebit', 'EBIT', {c: f'={Mv("ebit", c)}' for c in ['H'] + FC}, NUM),
    ('taxr', 'Tax rate', {c: f'={Mv("taxr", c)}' for c in ['H'] + FC}, PCT),
    ('nopat', 'NOPAT = EBIT × (1 − t)', {c: f'={c}{{ebit}}*(1-{c}{{taxr}})' for c in ['H'] + FC}, NUM),
    ('da', '+ Depreciation & amortization', {c: f'={Mv("da", c)}' for c in ['H'] + FC}, NUM),
    ('capex', '− Capital expenditure', {c: f'={Mv("cf_capex", c)}' for c in ['H'] + FC}, NUM),
    ('dnwc', '− Increase in working capital', {c: f'=-{Mv("dnwc", c)}' for c in ['H'] + FC}, NUM),
    ('fcff', 'Free cash flow to the firm (FCFF)', {c: f'=SUM({c}{{nopat}}:{c}{{dnwc}})' for c in ['H'] + FC}, NUM),
    ('fcfg', '   growth', {c: f'={c}{{fcff}}/{PREV[c]}{{fcff}}-1' for c in FC}, PCT),
    ('df', 'Discount factor = 1 ÷ (1 + WACC)^t', {c: f'=1/(1+{WACC})^{c}{{t}}' for c in FC}, '0.0000'),
    ('pv', 'Present value of FCFF', {c: f'={c}{{fcff}}*{c}{{df}}' for c in FC}, NUM),
]
for k, *_ in DL:
    dc.rows[k] = dc.r
    dc.r += 1
for k, lab, cells, fmt in DL:
    r = dc.rows[k]
    dc.set(f'B{r}', lab, font=F_BOLD if k in ('fcff', 'pv') else None)
    for c, v in cells.items():
        if isinstance(v, str):
            for k2, r2 in dc.rows.items():
                v = v.replace('{' + k2 + '}', str(r2))
        dc.set(f'{c}{r}', v, fmt, bold=k == 'fcff')
dc.r += 1
VAL = [
    ('Valuation', None, None),
    ('wacc', 'WACC', f'={WACC}', PCT2),
    ('g', 'Terminal growth', '=$C$4', PCT2),
    ('sum_pv', 'Sum of PV of FCFF, FY2027–31', '=SUM(I{pv}:M{pv})', NUM),
    ('tv', 'Terminal value at FY2031 = FCFF₂₀₃₁ × (1 + g) ÷ (WACC − g)', '=M{fcff}*(1+C{g})/(C{wacc}-C{g})', NUM),
    ('pv_tv', 'PV of terminal value', '=C{tv}*M{df}', NUM),
    ('ev_fye', 'Enterprise value at the fiscal year end', '=C{sum_pv}+C{pv_tv}', NUM),
    ('stub', 'Years from fiscal year end to valuation date', f"=({IN_('valdate')}-{IN_('fye')})/365", '0.00'),
    ('ev', 'Enterprise value today = EV × (1 + WACC)^years', '=C{ev_fye}*(1+C{wacc})^C{stub}', NUM),
    ('debt', '− Debt', f"=-('Model'!H{mo.rows['std']}+'Model'!H{mo.rows['ltd']})", NUM),
    ('cash', '+ Cash and short-term investments', f"='Model'!H{mo.rows['cash']}+'Model'!H{mo.rows['sti']}", NUM),
    ('nci', '− Noncontrolling interests (book)', 0, NUM),
    ('eqv', 'Equity value', '=C{ev}+C{debt}+C{cash}-C{nci}', NUM),
    ('sh', 'Diluted shares (millions)', f"='Inputs'!H{inp.rows['shares']}", NUM1),
    ('price', 'Intrinsic value per share (DCF)', '=C{eqv}/C{sh}', USD),
    ('mkt', 'Current share price', f'={IN_("price")}', USD),
    ('up', 'Upside (+) / downside (−)', '=C{price}/C{mkt}-1', PCT),
    ('Sanity checks', None, None),
    ('tvshare', 'Terminal value as % of enterprise value', '=C{pv_tv}/C{ev_fye}', PCT),
    ('impl_mult', 'Implied exit EV/EBITDA = TV ÷ EBITDA₂₀₃₁', f"=C{{tv}}/'Model'!M{mo.rows['ebitda']}", MULT),
    ('Exit-multiple cross-check', None, None),
    ('xm', 'Exit EV/EBITDA multiple (peer median, Multiples sheet)', '=0', MULT),
    ('tv_x', 'Terminal value = EBITDA₂₀₃₁ × multiple', f"='Model'!M{mo.rows['ebitda']}*C{{xm}}", NUM),
    ('price_x', 'Value per share with an exit multiple', '=((C{sum_pv}+C{tv_x}*M{df})*(1+C{wacc})^C{stub}+C{debt}+C{cash}-C{nci})/C{sh}', USD),
    ('Reverse DCF: what is the market assuming?', None, None),
    ('ev_mkt', 'Market enterprise value today', '=C{mkt}*C{sh}-C{debt}-C{cash}+C{nci}', NUM),
    ('tv_req', 'Terminal value the market price needs (at FY2031)', '=(C{ev_mkt}/(1+C{wacc})^C{stub}-C{sum_pv})/M{df}', NUM),
    ('g_impl', 'Perpetual growth the price implies', '=(C{tv_req}*C{wacc}-M{fcff})/(C{tv_req}+M{fcff})', PCT2),
]
for it in VAL:
    if it[1] is None:
        dc.r += 1
        continue
    dc.rows[it[0]] = dc.r
    dc.r += 1
dc.r = dc.rows['pv'] + 2
for it in VAL:
    if it[1] is None:
        dc.section(it[0])
        continue
    k, lab, f, fmt = it
    r = dc.rows[k]
    if isinstance(f, str):
        for k2, r2 in sorted(dc.rows.items(), key=lambda kv: -len(kv[0])):
            f = f.replace('{' + k2 + '}', str(r2))
    dc.set(f'B{r}', lab, font=F_BOLD if k in ('ev', 'eqv', 'price', 'up', 'g_impl') else None)
    c = dc.set(f'C{r}', f, fmt, bold=k in ('price', 'up'))
    if k == 'nci':
        dc.inp(f'C{r}', 0, NUM)
    if k in ('price',):
        c.fill = KEY_FILL
    dc.r = r + 1
DCF_PRICE = f"'DCF'!$C${dc.rows['price']}"
# sensitivity grid: price vs WACC (across) and g (down)
gr = dc.rows['g_impl'] + 3
dc.section('Sensitivity: value per share for other WACCs (across) and terminal growth rates (down)', row=gr)
h = dc.r
dc.set(f'O{h}', '', font=F_BOLD)
SC = ['I', 'J', 'K', 'L', 'M']
dc.set(f'H{h}', 'g \\ WACC', font=F_BOLD)
for i, c in enumerate(SC):
    dc.set(f'{c}{h}', f'=$C${dc.rows["wacc"]}+{(i - 2) * 0.005}', PCT2, bold=True)
for j in range(5):
    rr = h + 1 + j
    dc.set(f'H{rr}', f'=$C${dc.rows["g"]}+{(j - 2) * 0.005}', PCT2, bold=True)
    for c in SC:
        f = (f'=((NPV({c}${h},$I${dc.rows["fcff"]}:$M${dc.rows["fcff"]})+$M${dc.rows["fcff"]}*(1+$H{rr})/({c}${h}-$H{rr})/(1+{c}${h})^5)'
             f'*(1+{c}${h})^$C${dc.rows["stub"]}+$C${dc.rows["debt"]}+$C${dc.rows["cash"]}-$C${dc.rows["nci"]})/$C${dc.rows["sh"]}')
        cell = dc.set(f'{c}{rr}', f, USD)
        if c == 'K' and j == 2:
            cell.fill = KEY_FILL
SENS = (h + 1, h + 5)
dc.note('The centre cell equals the DCF value above. Each cell is a full re-valuation with NPV(), not a data table, so it works in Excel, Google Sheets and Numbers.', row=h + 7, col='H')
# exit multiple x WACC grid
h2 = h + 9
dc.section('Sensitivity: value per share with an exit multiple (down) and WACC (across)', row=h2)
h2 = dc.r
dc.set(f'H{h2}', 'EV/EBITDA \\ WACC', font=F_BOLD)
for i, c in enumerate(SC):
    dc.set(f'{c}{h2}', f'=$C${dc.rows["wacc"]}+{(i - 2) * 0.005}', PCT2, bold=True)
for j in range(5):
    rr = h2 + 1 + j
    dc.set(f'H{rr}', f'=$C${dc.rows["xm"]}+{(j - 2) * 2}', MULT, bold=True)
    for c in SC:
        f = (f"=((NPV({c}${h2},$I${dc.rows['fcff']}:$M${dc.rows['fcff']})+'Model'!$M${mo.rows['ebitda']}*$H{rr}/(1+{c}${h2})^5)"
             f'*(1+{c}${h2})^$C${dc.rows["stub"]}+$C${dc.rows["debt"]}+$C${dc.rows["cash"]}-$C${dc.rows["nci"]})/$C${dc.rows["sh"]}')
        dc.set(f'{c}{rr}', f, USD)
dc.freeze('C6')

# ================================================================== Multiples
mu = Sheet(wb, 'Multiples', {'A': 2, 'B': 10, 'C': 24, 'D': 13, 'E': 13, 'F': 11, 'G': 12, 'H': 12, 'I': 11, 'J': 3, 'K': 44, 'L': 14}, tab='8E6C1F')
mu.title_block('Relative valuation: what similar companies trade at', 'Peers from Yahoo Finance › Statistics (trailing twelve months). Pick companies that sell to the same customers with a similar model.')
mu.header(['Ticker', 'Company', 'Market cap ($bn)', 'EV ($bn)', 'P/E', 'EV/EBITDA', 'EV/Revenue', 'P/B'], first_col='B')
p0 = mu.r
for t, n, mc, ev, pe, eve, evr, pb in PEERS:
    r = mu.r
    mu.inp(f'B{r}', t); mu.inp(f'C{r}', n)
    for c, v, f in (('D', mc, NUM2), ('E', ev, NUM2), ('F', pe, MULT), ('G', eve, MULT), ('H', evr, NUM2 + '"x"'), ('I', pb, MULT)):
        mu.inp(f'{c}{r}', v, f)
    mu.r += 1
p1 = mu.r - 1
for lab, fn in (('Median', 'MEDIAN'), ('Mean', 'AVERAGE'), ('Low', 'MIN'), ('High', 'MAX')):
    r = mu.r
    mu.rows[lab] = r
    mu.set(f'C{r}', lab, font=F_BOLD)
    for c, f in (('F', MULT), ('G', MULT), ('H', NUM2 + '"x"'), ('I', MULT)):
        mu.set(f'{c}{r}', f'={fn}({c}{p0}:{c}{p1})', f, bold=lab == 'Median')
    mu.r += 1
r = mu.r
mu.rows['own'] = r
mu.set(f'B{r}', "='Inputs'!D%d" % inp.rows['ticker'], font=F_BOLD)
mu.set(f'C{r}', 'Our company today', font=F_BOLD)
mcap = f"'WACC'!$D${wa.rows['mcap']}"
evm = f"('WACC'!$D${wa.rows['mcap']}-'DCF'!$C${dc.rows['debt']}-'DCF'!$C${dc.rows['cash']})"
mu.set(f'D{r}', f'={mcap}/1000', NUM2)
mu.set(f'E{r}', f'={evm}/1000', NUM2)
mu.set(f'F{r}', f"='Inputs'!$D${inp.rows['price']}/'Model'!H{mo.rows['eps']}", MULT)
mu.set(f'G{r}', f"={evm}/'Model'!H{mo.rows['ebitda']}", MULT)
mu.set(f'H{r}', f"={evm}/'Model'!H{mo.rows['rev']}", NUM2 + '"x"')
mu.set(f'I{r}', f"={mcap}/'Model'!H{mo.rows['eq']}", MULT)
mu.r += 2
mu.section('Implied value per share: peer median multiple × our latest-year metric')
mu.header(['', 'Method', 'Our metric', 'Median multiple', 'Implied EV ($m)', 'Equity ($m)', 'Per share', 'Weight'], first_col='B')
netcash = f"('DCF'!$C${dc.rows['debt']}+'DCF'!$C${dc.rows['cash']})"
sh = f"'DCF'!$C${dc.rows['sh']}"
med = mu.rows['Median']
meth = [
    ('pe', 'P/E × EPS', f"='Model'!H{mo.rows['eps']}", f'=F{med}', None, '=D{r}*E{r}*' + sh, NUM2),
    ('eve', 'EV/EBITDA × EBITDA', f"='Model'!H{mo.rows['ebitda']}", f'=G{med}', '=D{r}*E{r}', '=F{r}+' + netcash, NUM),
    ('evr', 'EV/Revenue × revenue', f"='Model'!H{mo.rows['rev']}", f'=H{med}', '=D{r}*E{r}', '=F{r}+' + netcash, NUM),
    ('pb', 'P/B × book equity', f"='Model'!H{mo.rows['eq']}", f'=I{med}', None, '=D{r}*E{r}', NUM),
]
mrow0 = mu.r
for k, lab, metric, mult, evf, eqf, fmt in meth:
    r = mu.r
    mu.rows[k] = r
    mu.set(f'C{r}', lab)
    mu.set(f'D{r}', metric, fmt)
    mu.set(f'E{r}', mult, MULT)
    if evf:
        mu.set(f'F{r}', evf.format(r=r), NUM)
    mu.set(f'G{r}', eqf.format(r=r), NUM)
    mu.set(f'H{r}', f'=G{r}/{sh}', USD)
    mu.inp(f'I{r}', 0.25, PCT)
    mu.r += 1
mrow1 = mu.r - 1
r = mu.r
mu.rows['wprice'] = r
mu.set(f'C{r}', 'Weighted value per share (multiples)', font=F_BOLD)
c = mu.set(f'H{r}', f'=SUMPRODUCT(H{mrow0}:H{mrow1},I{mrow0}:I{mrow1})/SUM(I{mrow0}:I{mrow1})', USD, bold=True)
c.fill = KEY_FILL
mu.set(f'I{r}', f'=SUM(I{mrow0}:I{mrow1})', PCT)
mu.r += 1
mu.rows['lowp'] = mu.r; mu.set(f'C{mu.r}', 'Lowest of the four'); mu.set(f'H{mu.r}', f'=MIN(H{mrow0}:H{mrow1})', USD); mu.r += 1
mu.rows['highp'] = mu.r; mu.set(f'C{mu.r}', 'Highest of the four'); mu.set(f'H{mu.r}', f'=MAX(H{mrow0}:H{mrow1})', USD); mu.r += 1
mu.note('Why the gap? A company that grows faster, earns more on capital or carries less risk deserves a premium. Explain it in the report rather than forcing the numbers to agree.', row=mu.r + 1)
MULT_PRICE = f"'Multiples'!$H${mu.rows['wprice']}"
# connect DCF exit multiple to the peer median EV/EBITDA
dc.ws[f'C{dc.rows["xm"]}'] = f"='Multiples'!G{med}"

# ================================================================== Scenarios
sc = Sheet(wb, 'Scenarios', {'A': 2, 'B': 34, 'C': 14, 'D': 14, 'E': 14, 'F': 14, 'G': 3, 'H': 60}, tab='C99216')
sc.title_block('Scenario analysis: bear, base and bull', 'Switch the case on Assumptions!D5, read the DCF value, and type it in column D. The probability-weighted value updates.')
sc.header(['Scenario', 'Live: value now', 'Recorded value', 'Probability', 'Upside'], first_col='B')
s0 = sc.r
for i, (name, key, prob) in enumerate((('Bear case', 'bear', 0.25), ('Base case', 'base', 0.50), ('Bull case', 'bull', 0.25))):
    r = sc.r
    n = {'bear': 3, 'base': 1, 'bull': 2}[key]
    sc.set(f'B{r}', name, font=F_BOLD)
    sc.set(f'C{r}', f'=IF({SEL}={n},{DCF_PRICE},"switch to see")', USD)
    sc.inp(f'D{r}', SCEN.get(key) or 0, USD)
    sc.inp(f'E{r}', prob, PCT)
    sc.set(f'F{r}', f"=D{r}/'Inputs'!$D${inp.rows['price']}-1", PCT)
    sc.rows[key] = r
    sc.r += 1
r = sc.r
sc.rows['exp'] = r
sc.set(f'B{r}', 'Probability-weighted value', font=F_BOLD)
c = sc.set(f'D{r}', f'=SUMPRODUCT(D{s0}:D{r - 1},E{s0}:E{r - 1})/SUM(E{s0}:E{r - 1})', USD, bold=True)
c.fill = KEY_FILL
sc.set(f'E{r}', f'=SUM(E{s0}:E{r - 1})', PCT)
sc.set(f'F{r}', f"=D{r}/'Inputs'!$D${inp.rows['price']}-1", PCT)
sc.r += 2
sc.section('What changes between the cases (five-year averages from the Assumptions sheet)')
sc.header(['Driver', 'Bear', 'Base', 'Bull'], first_col='B')
for key, lab, fmt in (('g', 'Revenue growth', PCT2), ('cogs', 'Cost of revenue, % of revenue', PCT2), ('sga', 'SG&A, % of revenue', PCT2), ('capex', 'Capex, % of revenue', PCT2)):
    r = sc.r
    base_r = ASM_ROWS[key] + 1
    sc.set(f'B{r}', lab)
    sc.set(f'C{r}', f"=AVERAGE('Assumptions'!I{base_r + 2}:M{base_r + 2})", fmt)
    sc.set(f'D{r}', f"=AVERAGE('Assumptions'!I{base_r}:M{base_r})", fmt)
    sc.set(f'E{r}', f"=AVERAGE('Assumptions'!I{base_r + 1}:M{base_r + 1})", fmt)
    sc.r += 1
sc.set(f'H{s0}', 'How to record: set Assumptions!D5 to 3, copy the live value into D (bear); then 1 (base) and 2 (bull). Return D5 to 1.', font=F_SUB)

# ================================================================== Risks
rk = Sheet(wb, 'Risks', {'A': 2, 'B': 30, 'C': 14, 'D': 12, 'E': 12, 'F': 9, 'G': 70}, tab='C0392B')
rk.title_block('Investment risks: probability × impact', 'Write each risk in your own words from the 10-K Item 1A. Probability and impact are your judgement; the score and the matrix are formulas.')
rk.header(['Risk', 'Category', 'Probability', 'Impact', 'Score', 'What could happen, and the mitigant'], first_col='B')
RISKS = [
    ('Slower comparable sales', 'Market', 'Medium', 'High', 'A consumer slowdown or lower gasoline prices cut comparable sales; every 1 pt of growth is worth roughly $3bn of revenue. Mitigant: membership fees (~$5.9bn) are recurring.'),
    ('Valuation multiple compression', 'Market', 'High', 'High', 'At ~53× trailing earnings the price assumes years of growth; a de-rating to the peer median would cut the price by more than half.'),
    ('Margin pressure from wages and tariffs', 'Operational', 'Medium', 'Medium', 'Labour, freight and tariff costs rise faster than prices. Mitigant: the low-price model lets Costco pass costs through.'),
    ('International expansion', 'Operational', 'Low', 'Medium', '31% of warehouses are outside the U.S.; currency and regulation can hurt results (10-K Item 1A).'),
    ('Cyber-security and data', 'ESG / governance', 'Low', 'High', 'A breach of member data would damage trust and bring fines.'),
]
LV = {'Low': 1, 'Medium': 2, 'High': 3}
r0 = rk.r
for name, cat, p, im, desc in RISKS:
    r = rk.r
    rk.inp(f'B{r}', name); rk.inp(f'C{r}', cat); rk.inp(f'D{r}', p); rk.inp(f'E{r}', im)
    dropdown(rk.ws, f'D{r}', ['Low', 'Medium', 'High']); dropdown(rk.ws, f'E{r}', ['Low', 'Medium', 'High'])
    rk.set(f'F{r}', f'=MATCH(D{r},{{"Low","Medium","High"}},0)*MATCH(E{r},{{"Low","Medium","High"}},0)', '0')
    rk.inp(f'G{r}', desc); rk.ws[f'G{r}'].alignment = Alignment(wrap_text=True, vertical='top')
    rk.ws.row_dimensions[r].height = 45
    rk.r += 1
r1 = rk.r - 1
rk.rows['top'] = rk.r + 1
rk.set(f'B{rk.r + 1}', 'Highest-scoring risk', font=F_BOLD)
rk.set(f'C{rk.r + 1}', f'=INDEX(B{r0}:B{r1},MATCH(MAX(F{r0}:F{r1}),F{r0}:F{r1},0))')
RISK_RANGE = (r0, r1)
# matrix
m0 = rk.r + 3
rk.section('Risk matrix (count of risks in each cell)', row=m0)
rk.set(f'B{m0 + 1}', 'Probability ↓ · Impact →', font=F_BOLD)
for i, imp in enumerate(['Low', 'Medium', 'High']):
    rk.set(f'{"CDE"[i]}{m0 + 1}', imp, font=F_BOLD)
for j, pr in enumerate(['High', 'Medium', 'Low']):
    rr = m0 + 2 + j
    rk.set(f'B{rr}', pr, font=F_BOLD)
    for i, imp in enumerate(['Low', 'Medium', 'High']):
        rk.set(f'{"CDE"[i]}{rr}', f'=COUNTIFS($D${r0}:$D${r1},$B{rr},$E${r0}:$E${r1},{"CDE"[i]}${m0 + 1})', '0')

# ================================================================== Summary (tear sheet)
su = Sheet(wb, 'Summary', {'A': 2, 'B': 36, 'C': 15, 'D': 13, 'E': 13, 'F': 13, 'G': 13, 'H': 13, 'I': 3, 'J': 30, 'K': 14}, tab=GOLD)
su.title_block("='Inputs'!D%d&\" (\"&'Inputs'!D%d&\"): valuation summary\"" % (inp.rows['name'], inp.rows['ticker']), 'The page a reader sees first. Everything here is a formula.')
su.ws['B1'].font = Font(name='Calibri', size=16, bold=True, color=NAVY)
su.r = 4
S = [
    ('Recommendation', None, None),
    ('price', 'Share price', f'={IN_("price")}', USD),
    ('date', 'Price date', f'={IN_("valdate")}', 'mmmm d, yyyy'),
    ('scen', 'Scenario in use', "='Assumptions'!E5", '@'),
    ('dcf', 'DCF value per share', f'={DCF_PRICE}', USD),
    ('mult', 'Multiples value per share', f'={MULT_PRICE}', USD),
    ('w_dcf', 'Weight on DCF', 0.7, PCT),
    ('target', 'Target price = weighted blend', '=C{dcf}*C{w_dcf}+C{mult}*(1-C{w_dcf})', USD),
    ('upside', 'Upside to target', '=C{target}/C{price}-1', PCT),
    ('dy', 'Dividend yield', f'={IN_("dps")}/C{{price}}', PCT2),
    ('tr', 'Expected total return = upside + yield', '=C{upside}+C{dy}', PCT),
    ('ke', 'Required return (cost of equity)', f'={KE}', PCT2),
    ('buy', 'BUY if total return is at least', 0.15, PCT),
    ('sell', 'SELL if total return is at most', -0.15, PCT),
    ('rating', 'Rating', '=IF(C{tr}>=C{buy},"BUY",IF(C{tr}<=C{sell},"SELL","HOLD"))', '@'),
    ('classrule', 'Class rule: expected return vs required return', '=IF(C{tr}>C{ke},"Above the cost of equity: supports buying","Below the cost of equity: does not support buying")', '@'),
    ('ws', 'Scenario-weighted value (Scenarios sheet)', f"='Scenarios'!D{sc.rows['exp']}", USD),
]
for it in S:
    if it[1] is None:
        su.r += 1
        continue
    su.rows[it[0]] = su.r
    su.r += 1
su.r = 4
for it in S:
    if it[1] is None:
        su.section(it[0])
        continue
    k, lab, f, fmt = it
    r = su.rows[k]
    if isinstance(f, str):
        for k2, r2 in sorted(su.rows.items(), key=lambda kv: -len(kv[0])):
            f = f.replace('{' + k2 + '}', str(r2))
        c = su.set(f'C{r}', f, fmt, bold=k in ('target', 'rating', 'upside'))
    else:
        c = su.inp(f'C{r}', f, fmt)
    su.set(f'B{r}', lab, font=F_BOLD if k in ('target', 'rating') else None)
    if k in ('rating', 'target'):
        c.fill = KEY_FILL
        c.font = Font(name='Calibri', size=14 if k == 'rating' else 12, bold=True, color=NAVY)
RATING = f"'Summary'!$C${su.rows['rating']}"
TARGET = f"'Summary'!$C${su.rows['target']}"
# key financials
kr = su.rows['ws'] + 2
su.section('Key financials ($ millions, except per share)', row=kr)
cols_ = ['G', 'H', 'I', 'J', 'K']  # FY2025A, FY2026A, FY2027E-29E in Model columns
src_cols = ['G', 'H', 'I', 'J', 'K']
hdr = su.r
su.set(f'B{hdr}', '', font=F_HEAD, fill=HEAD_FILL)
out_cols = ['C', 'D', 'E', 'F', 'G']
for oc, mc_ in zip(out_cols, src_cols):
    su.set(f'{oc}{hdr}', f"=\"FY\"&'Model'!{mc_}{mo.rows['fy']}&'Model'!{mc_}{mo.rows['af']}", font=F_HEAD, fill=HEAD_FILL, align='center')
su.r += 1
for k, lab, fmt in (('rev', 'Revenue', NUM), ('g', 'Revenue growth', PCT), ('ebitda', 'EBITDA', NUM), ('ebitdam', 'EBITDA margin', PCT), ('ni', 'Net income', NUM),
                    ('eps', 'Diluted EPS ($)', NUM2), ('fcff_h', 'Free cash flow to the firm', NUM)):
    r = su.r
    su.set(f'B{r}', lab)
    for oc, mc_ in zip(out_cols, src_cols):
        su.set(f'{oc}{r}', f"='Model'!{mc_}{mo.rows[k]}", fmt)
    su.r += 1
r = su.r
su.set(f'B{r}', 'Return on equity')
for oc, mc_ in zip(out_cols, src_cols):
    su.set(f'{oc}{r}', f"='Ratios'!{mc_}{ra.rows['roe']}", PCT)
su.r += 1
r = su.r
su.set(f'B{r}', 'P/E at today’s price')
for oc, mc_ in zip(out_cols, src_cols):
    su.set(f'{oc}{r}', f"=C${su.rows['price']}/'Model'!{mc_}{mo.rows['eps']}", MULT)
su.r += 2
# football field table
ff = su.r
su.section('Valuation range (football field)', row=ff)
su.header(['Method', 'Low', 'High', 'Bar length'], first_col='B')
ff0 = su.r
FF = [
    ('52-week trading range', f"={IN_('lo52')}", f"={IN_('hi52')}"),
    ('DCF sensitivity (WACC ± 1 pt, g ± 1 pt)', f"=MIN('DCF'!I{SENS[0]}:M{SENS[1]})", f"=MAX('DCF'!I{SENS[0]}:M{SENS[1]})"),
    ('DCF scenarios (bear to bull)', f"=MIN('Scenarios'!D{sc.rows['bear']},'Scenarios'!D{sc.rows['bull']})", f"=MAX('Scenarios'!D{sc.rows['bear']},'Scenarios'!D{sc.rows['bull']})"),
    ('Peer multiples (four methods)', f"='Multiples'!H{mu.rows['lowp']}", f"='Multiples'!H{mu.rows['highp']}"),
]
for lab, lo, hi in FF:
    r = su.r
    su.set(f'B{r}', lab)
    su.set(f'C{r}', lo, USD)
    su.set(f'D{r}', hi, USD)
    su.set(f'E{r}', f'=D{r}-C{r}', USD)
    su.r += 1
ff1 = su.r - 1
su.set(f'B{su.r}', 'Current price'); su.set(f'C{su.r}', f'=C{su.rows["price"]}', USD); su.r += 1
su.set(f'B{su.r}', 'Target price'); su.set(f'C{su.r}', f'=C{su.rows["target"]}', USD); su.r += 1
# football field chart: stacked bar with an invisible first series
ch = BarChart(); ch.type = 'bar'; ch.grouping = 'stacked'; ch.overlap = 100
ch.title = 'Value per share by method ($)'
data = Reference(su.ws, min_col=3, min_row=ff0 - 1, max_row=ff1)
data2 = Reference(su.ws, min_col=5, min_row=ff0 - 1, max_row=ff1)
ch.add_data(data, titles_from_data=True); ch.add_data(data2, titles_from_data=True)
ch.set_categories(Reference(su.ws, min_col=2, min_row=ff0, max_row=ff1))
ch.series[0].graphicalProperties.noFill = True
ch.series[0].graphicalProperties.line.noFill = True
ch.series[1].graphicalProperties.solidFill = 'C99216'
ch.legend = None; ch.height = 7; ch.width = 16
su.ws.add_chart(ch, 'J4')
# revenue + margin chart
lc = BarChart(); lc.title = 'Revenue ($m), actual and forecast'
lc.add_data(Reference(mo.ws, min_col=4, max_col=13, min_row=mo.rows['rev']), from_rows=True, titles_from_data=False)
lc.set_categories(Reference(mo.ws, min_col=4, max_col=13, min_row=mo.rows['fy']))
lc.series[0].graphicalProperties.solidFill = NAVY
lc.legend = None; lc.height = 7; lc.width = 16
su.ws.add_chart(lc, 'J20')
fc_ = LineChart(); fc_.title = 'Free cash flow to the firm ($m)'
fc_.add_data(Reference(mo.ws, min_col=5, max_col=13, min_row=mo.rows['fcff_h']), from_rows=True, titles_from_data=False)
fc_.set_categories(Reference(mo.ws, min_col=5, max_col=13, min_row=mo.rows['fy']))
fc_.legend = None; fc_.height = 7; fc_.width = 16
su.ws.add_chart(fc_, 'J36')

# ================================================================== Report (formula-written text)
rp = Sheet(wb, 'Report', {'A': 2, 'B': 120}, tab='1F4FBF')
rp.title_block('Report draft: CFA Research Challenge structure, written by formulas', 'Each paragraph joins the model’s numbers into sentences. Copy into the Word template, then add your own judgement where the brackets ask for it.')
T = lambda ref, fmt: f'TEXT({ref},"{fmt}")'
Iv = lambda k: f"'Inputs'!$D${inp.rows[k]}"
Mm = lambda k, c: f"'Model'!{c}{mo.rows[k]}"
Sv = lambda k: f"'Summary'!$C${su.rows[k]}"
Dv = lambda k: f"'DCF'!$C${dc.rows[k]}"
cagr_h = f"(({Mm('rev', 'H')}/{Mm('rev', 'D')})^(1/4)-1)"
cagr_f = f"(({Mm('rev', 'M')}/{Mm('rev', 'H')})^(1/5)-1)"
PARAS = [
    ('Header', [
        f'={Iv("name")}&" ("&{Iv("ticker")}&", "&{Iv("exchange")}&")  ·  Equity research report  ·  "&TEXT({Iv("valdate")},"mmmm d, yyyy")',
        f'="Recommendation: "&{RATING}&"   ·   Target price: $"&TEXT({TARGET},"#,##0.00")&"   ·   Last price: $"&TEXT({Iv("price")},"#,##0.00")&"   ·   Upside: "&IF({Sv("upside")}<0,"-","+")&TEXT(ABS({Sv("upside")}),"0.0%")&"   ·   Analyst: "&{Iv("analyst")}',
        f'="Sector: "&{Iv("sector")}&"   ·   Market cap: $"&TEXT(\'WACC\'!$D${wa.rows["mcap"]}/1000,"#,##0.0")&"bn   ·   Scenario: "&{Sv("scen")}',
    ]),
    ('1. Executive summary', [
        f'="We issue a "&{RATING}&" recommendation on "&{Iv("name")}&" with a target price of $"&TEXT({TARGET},"#,##0.00")&", "&IF({Sv("upside")}>=0,"an upside of ","a downside of ")&TEXT(ABS({Sv("upside")}),"0.0%")&" from the closing price of $"&TEXT({Iv("price")},"#,##0.00")&" on "&TEXT({Iv("valdate")},"mmmm d, yyyy")&". Including the "&TEXT({Sv("dy")},"0.0%")&" dividend yield, the expected total return is "&IF({Sv("tr")}<0,"-","+")&TEXT(ABS({Sv("tr")}),"0.0%")&", against a required return (cost of equity) of "&TEXT({KE},"0.0%")&"."',
        f'="The target blends a discounted cash flow value of $"&TEXT({DCF_PRICE},"#,##0.00")&" per share ("&TEXT({Sv("w_dcf")},"0%")&" weight) with a peer-multiples value of $"&TEXT({MULT_PRICE},"#,##0.00")&" ("&TEXT(1-{Sv("w_dcf")},"0%")&" weight). The DCF discounts five years of free cash flow to the firm at a WACC of "&TEXT({WACC},"0.00%")&" with "&TEXT(\'DCF\'!$C$4,"0.0%")&" growth after FY"&{Mm("fy", "M")}&"."',
        '="Investment thesis (write three points in your own words, each backed by a number from the model): [1 …] [2 …] [3 …]"',
    ]),
    ('2. Business overview, governance and ESG', [
        f'={Iv("name")}&" reported revenue of $"&TEXT({Mm("rev", "H")},"#,##0")&" million in FY"&{Mm("fy", "H")}&", up "&TEXT({Mm("g", "H")},"0.0%")&" on the year, with net income of $"&TEXT({Mm("ni", "H")},"#,##0")&" million and diluted EPS of $"&TEXT({Mm("eps", "H")},"0.00")&"."',
        '="[Describe what the company sells, to whom, and where it earns money (10-K Item 1). Governance: board size and independence, CEO tenure, largest shareholders (proxy statement DEF 14A). ESG: the company’s own targets and one area to watch.]"',
    ]),
    ('3. Industry overview and competitive positioning', [
        f'="Our base case assumes revenue grows at "&TEXT({cagr_f},"0.0%")&" a year to FY"&{Mm("fy", "M")}&", compared with "&TEXT({cagr_h},"0.0%")&" a year over FY"&{Mm("fy", "D")}&"–FY"&{Mm("fy", "H")}&". The top-down build adds comparable sales to new-store growth; growth above nominal GDP averages "&TEXT(AVERAGE(\'Top-down\'!I{td.rows["share"]}:M{td.rows["share"]}),"0.0%")&" a year, which is the share gain we are assuming."',
        f'="Against peers, the company trades at "&TEXT(\'Multiples\'!F{mu.rows["own"]},"0.0")&"x trailing earnings versus a peer median of "&TEXT(\'Multiples\'!F{mu.rows["Median"]},"0.0")&"x, and "&TEXT(\'Multiples\'!G{mu.rows["own"]},"0.0")&"x EBITDA versus "&TEXT(\'Multiples\'!G{mu.rows["Median"]},"0.0")&"x. [Explain whether the premium or discount is earned: growth, returns on capital, risk.]"',
    ]),
    ('4. Financial analysis and forecast assumptions', [
        f'="Operating margin "&IF({Mm("ebitm", "M")}>{Mm("ebitm", "H")}+0.0005,"rises",IF({Mm("ebitm", "M")}<{Mm("ebitm", "H")}-0.0005,"falls","holds roughly flat"))&" from "&TEXT({Mm("ebitm", "H")},"0.00%")&" in FY"&{Mm("fy", "H")}&" to "&TEXT({Mm("ebitm", "M")},"0.00%")&" in FY"&{Mm("fy", "M")}&", and EPS grows from $"&TEXT({Mm("eps", "H")},"0.00")&" to $"&TEXT({Mm("eps", "M")},"0.00")&" ("&TEXT(({Mm("eps", "M")}/{Mm("eps", "H")})^(1/5)-1,"0.0%")&" a year)."',
        f'="Return on equity was "&TEXT(\'Ratios\'!H{ra.rows["roe"]},"0.0%")&" in FY"&{Mm("fy", "H")}&" (DuPont: net margin "&TEXT(\'Ratios\'!H{ra.rows["dp_m"]},"0.0%")&" × asset turnover "&TEXT(\'Ratios\'!H{ra.rows["dp_t"]},"0.00")&"x × equity multiplier "&TEXT(\'Ratios\'!H{ra.rows["dp_l"]},"0.00")&"x). Net debt to EBITDA is "&TEXT(\'Ratios\'!H{ra.rows["ndebitda"]},"0.0")&"x and interest is covered "&TEXT(\'Ratios\'!H{ra.rows["icov"]},"0")&" times, so the balance sheet "&IF(\'Ratios\'!H{ra.rows["ndebitda"]}<1,"carries little financial risk.","needs watching.")',
        f'="Capital expenditure averages "&TEXT(AVERAGE(\'Assumptions\'!I{ASM_ROWS["capex"]}:M{ASM_ROWS["capex"]}),"0.0%")&" of revenue in the forecast; free cash flow to the firm goes from $"&TEXT({Mm("fcff_h", "H")},"#,##0")&" million in FY"&{Mm("fy", "H")}&" to $"&TEXT({Mm("fcff_h", "M")},"#,##0")&" million in FY"&{Mm("fy", "M")}&"."',
    ]),
    ('5. Valuation, scenarios and sensitivity', [
        f'="Cost of capital: risk-free rate "&TEXT(\'WACC\'!D{wa.rows["rf"]},"0.00%")&", beta "&TEXT(\'WACC\'!D{wa.rows["beta"]},"0.00")&", equity risk premium "&TEXT(\'WACC\'!D{wa.rows["erp"]},"0.00%")&", so the cost of equity is "&TEXT({KE},"0.00%")&"; with pre-tax debt at "&TEXT(\'WACC\'!D{wa.rows["kd"]},"0.00%")&" and a "&TEXT(\'WACC\'!D{wa.rows["wd"]},"0.0%")&" debt weight, WACC is "&TEXT({WACC},"0.00%")&"."',
        f'="The DCF gives an enterprise value of $"&TEXT({Dv("ev")},"#,##0")&" million and an equity value of $"&TEXT({Dv("eqv")},"#,##0")&" million, or $"&TEXT({DCF_PRICE},"#,##0.00")&" per share. The terminal value is "&TEXT({Dv("tvshare")},"0%")&" of enterprise value, an implied exit multiple of "&TEXT({Dv("impl_mult")},"0.0")&"x EBITDA."',
        f'="Scenarios: bear $"&TEXT(\'Scenarios\'!D{sc.rows["bear"]},"#,##0")&", base $"&TEXT(\'Scenarios\'!D{sc.rows["base"]},"#,##0")&", bull $"&TEXT(\'Scenarios\'!D{sc.rows["bull"]},"#,##0")&"; probability-weighted $"&TEXT(\'Scenarios\'!D{sc.rows["exp"]},"#,##0")&". Across WACC ± 1 point and terminal growth ± 1 point, the value ranges from $"&TEXT(MIN(\'DCF\'!I{SENS[0]}:M{SENS[1]}),"#,##0")&" to $"&TEXT(MAX(\'DCF\'!I{SENS[0]}:M{SENS[1]}),"#,##0")&"."',
        f'="Reverse DCF: to justify today’s price, free cash flow would have to grow at "&TEXT({Dv("g_impl")},"0.0%")&" a year forever after FY"&{Mm("fy", "M")}&", against our "&TEXT(\'DCF\'!$C$4,"0.0%")&". "&IF({Dv("g_impl")}>\'DCF\'!$C$4+0.01,"The market is more optimistic than our base case.",IF({Dv("g_impl")}<\'DCF\'!$C$4-0.01,"The market is more cautious than our base case.","The market and our base case broadly agree."))',
    ]),
    ('6. Investment risks', [
        f'="The highest-scoring risk is "&\'Risks\'!C{rk.rows["top"]}&". The risk table scores each risk by probability × impact (1–9); see the Risks sheet for the matrix and the mitigants."',
    ] + [f'="• "&\'Risks\'!B{r}&" ("&\'Risks\'!C{r}&"; probability "&LOWER(\'Risks\'!D{r})&", impact "&LOWER(\'Risks\'!E{r})&"): "&\'Risks\'!G{r}' for r in range(RISK_RANGE[0], RISK_RANGE[1] + 1)]),
    ('7. Recommendation', [
        f'="Rule: BUY if the expected total return is at least "&TEXT({Sv("buy")},"0%")&", SELL if it is at most "&TEXT({Sv("sell")},"0%")&", otherwise HOLD. With an expected total return of "&IF({Sv("tr")}<0,"-","+")&TEXT(ABS({Sv("tr")}),"0.0%")&", the rating is "&{RATING}&". "&{Sv("classrule")}&"."',
        '="Sources: company 10-K (SEC EDGAR); Yahoo Finance (price, beta, peers); U.S. Treasury (risk-free rate); Damodaran (equity risk premium); own analysis. Cite the source under every table and chart."',
    ]),
]
for head, lines in PARAS:
    rp.set(f'B{rp.r}', head, font=F_SECTION)
    rp.r += 1
    for f in lines:
        c = rp.set(f'B{rp.r}', f, wrap=True)
        rp.ws.row_dimensions[rp.r].height = 48 if len(f) > 300 else 32
        rp.r += 1
    rp.r += 1

# ================================================================== Sources
so = Sheet(wb, 'Sources', {'A': 2, 'B': 36, 'C': 80, 'D': 50}, tab='5A6372')
so.title_block('Sources: where every input came from', 'Cite these under each table and chart in the report.')
so.header(['What', 'Where', 'Used on'], first_col='B')
for what, where, used in [
    ('Financial statements FY2022–26', 'SEC EDGAR › Company search › COST › 10-K filed 2026-10-07 (and earlier 10-Ks): https://www.sec.gov/cgi-bin/browse-edgar?action=getcompany&CIK=0000909832&type=10-K', 'Inputs'),
    ('Warehouses, comparable sales, capex plan', '10-K Item 1 Business and Item 7 MD&A (Highlights, Results of Operations, Liquidity)', 'Top-down, Assumptions'),
    ('Risk factors', '10-K Item 1A Risk Factors', 'Risks'),
    ('Share price, 52-week range, dividend', 'Yahoo Finance › COST › Summary: https://finance.yahoo.com/quote/COST/', 'Inputs'),
    ('Beta (published) and valuation measures', 'Yahoo Finance › COST › Statistics: https://finance.yahoo.com/quote/COST/key-statistics/', 'Inputs, Multiples'),
    ('Monthly prices for the regression beta', 'Yahoo Finance › Historical Data › Monthly (COST and ^GSPC)', 'Beta'),
    ('Peer multiples', 'Yahoo Finance › Statistics for WMT, TGT, BJ, DG, KR (alternatives: Investing.com › Ratios, Morningstar)', 'Multiples'),
    ('Risk-free rate', 'U.S. Treasury › Daily Treasury Par Yield Curve Rates › 10 Yr (5.01% on 2026-12-04)', 'Inputs, WACC'),
    ('Equity risk premium', 'Damodaran, Historical Implied Equity Risk Premiums (histimpl.xls): 4.23% at the start of 2026', 'Inputs, WACC'),
    ('Report structure', 'CFA Institute Research Challenge: Executive summary, Business, Industry, Financials, Valuation, Risks, Appendices', 'Report'),
]:
    r = so.r
    so.set(f'B{r}', what, font=F_BOLD); so.set(f'C{r}', where, wrap=True); so.set(f'D{r}', used)
    so.ws.row_dimensions[r].height = 32
    so.r += 1

# ================================================================== Start (written last so it can point at rows)
st.title_block('Company valuation template · Sunflower Intelligence', 'A live Excel model: replace the yellow cells on Inputs and every sheet recalculates, down to the rating and the report text.')
st.r = 4
st.set('B4', 'How to use it', font=F_SECTION)
steps = [
    ('1. Inputs', 'Type five years of the income statement, balance sheet and cash flow from the 10-K (column C says where each line is), plus price, beta, the 10-year Treasury yield and the equity risk premium.'),
    ('2. Check', 'Every check at the bottom of Inputs and the balance check on Model must read OK / 0.'),
    ('3. Top-down', 'Economy → industry → company: comparable sales and new stores (or units, users, price × volume) give revenue growth.'),
    ('4. Assumptions', 'One row per driver with the five-year history beside it. Base, Bull and Bear for growth, margins and capex; pick the case in D5.'),
    ('5. Model', 'Income statement, balance sheet and cash flow for five years back and five ahead. Cash comes from the cash flow; a revolver borrows if cash falls below the minimum (the AFN from class).'),
    ('6. Ratios', 'Liquidity, efficiency, profitability, leverage and DuPont, actual and forecast.'),
    ('7. Beta and WACC', 'Regression beta from 60 monthly returns, CAPM cost of equity, cost of debt, market-value weights, and a sensitivity grid.'),
    ('8. DCF', 'Free cash flow to the firm, terminal value, enterprise to equity value, per share; sensitivity grids; exit-multiple cross-check; reverse DCF.'),
    ('9. Multiples', 'Peer P/E, EV/EBITDA, EV/Revenue, P/B → implied prices.'),
    ('10. Scenarios and Risks', 'Record bear/base/bull values with probabilities; score risks by probability × impact.'),
    ('11. Summary and Report', 'Target price, rating rule, football field; the Report sheet writes the numbers into the CFA report structure.'),
]
st.r = 5
for a, b in steps:
    st.set(f'B{st.r}', a, font=F_BOLD)
    st.set(f'C{st.r}', b, wrap=True)
    st.ws.row_dimensions[st.r].height = 32
    st.r += 1
st.r += 1
st.set(f'B{st.r}', 'Colour code', font=F_SECTION); st.r += 1
st.inp(f'B{st.r}', 'Blue on yellow'); st.set(f'C{st.r}', 'An input: type here.'); st.r += 1
st.set(f'B{st.r}', 'Black', font=Font(name='Calibri', size=11)); st.set(f'C{st.r}', 'A formula: do not type over it.'); st.r += 1
st.set(f'B{st.r}', 'Green', font=Font(name='Calibri', size=11, color='1E7B34')); st.set(f'C{st.r}', 'A link to another sheet.'); st.r += 1
st.set(f'B{st.r}', 'Gold fill', fill=KEY_FILL); st.set(f'C{st.r}', 'A key output or a switch.'); st.r += 2
st.set(f'B{st.r}', 'Model status', font=F_SECTION); st.r += 1
st.set(f'B{st.r}', 'Input checks'); st.set(f'C{st.r}', f"=IF(COUNTIF('Inputs'!D{inp.rows['chk_ebit']}:H{inp.rows['chk_ca']},\"Check\")=0,\"All OK\",COUNTIF('Inputs'!D{inp.rows['chk_ebit']}:H{inp.rows['chk_ca']},\"Check\")&\" to fix on Inputs\")", font=F_BOLD); st.r += 1
st.set(f'B{st.r}', 'Balance sheet balances'); st.set(f'C{st.r}', f"=IF(SUMPRODUCT(ABS('Model'!D{mo.rows['check']}:M{mo.rows['check']}))<0.01,\"Yes, every year\",\"No: see Model row {mo.rows['check']}\")", font=F_BOLD); st.r += 1
st.set(f'B{st.r}', 'Rating'); st.set(f'C{st.r}', f'={RATING}&" · target $"&TEXT({TARGET},"#,##0.00")&" · DCF $"&TEXT({DCF_PRICE},"#,##0.00")&" · multiples $"&TEXT({MULT_PRICE},"#,##0.00")', font=F_BOLD); st.r += 2
st.set(f'B{st.r}', 'Example company', font=F_SECTION); st.r += 1
st.set(f'C{st.r}', 'Costco Wholesale (COST), fiscal years ending August 2022–2026, price of December 4, 2026. An example to learn from, not investment advice.', wrap=True); st.r += 1
st.set(f'C{st.r}', 'Learn the method step by step: https://ruibinray.github.io/sunflower-intelligence/learn/valuation-model/', wrap=True)

wb.move_sheet('Start', offset=-wb.index(wb['Start']))
order = ['Start', 'Summary', 'Inputs', 'Top-down', 'Assumptions', 'Model', 'Ratios', 'Beta', 'WACC', 'DCF', 'Multiples', 'Scenarios', 'Risks', 'Report', 'Sources']
wb._sheets = [wb[n] for n in order]
wb.active = 0
wb.calculation.fullCalcOnLoad = True
for ws in wb.worksheets:
    ws.sheet_view.tabSelected = ws.title == 'Start'
os.makedirs(os.path.dirname(OUT), exist_ok=True)
wb.save(OUT)
json.dump({'inputs': inp.rows, 'model': mo.rows, 'dcf': dc.rows, 'summary': su.rows, 'wacc': wa.rows, 'mult': mu.rows, 'scen': sc.rows, 'beta': be.rows, 'asm': ASM_ROWS, 'ratios': ra.rows, 'sens': SENS},
          open(os.path.join(HERE, 'valuation-map.json'), 'w'), indent=1)
print('wrote', OUT)
