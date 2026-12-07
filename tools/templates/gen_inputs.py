import ast, json, re, sys
src = open('tools/templates/build_valuation.py').read()
def grab(name):
    m = re.search(r'^\s*%s = \{' % name, src, re.M)
    i = src.index('{', m.start()); d = 0
    for j in range(i, len(src)):
        d += src[j] == '{'; d -= src[j] == '}'
        if d == 0: break
    return ast.literal_eval(src[i:j+1])
labels, where = grab('LABELS'), grab('WHERE')
rows = json.load(open('tools/templates/valuation-map.json'))['inputs']
blocks = [('Income statement', ['rev','cogs','sga','rnd','oox','ebit_r','intexp','intinc','tax','nci','ni_r','shares','eps_r']),
          ('Balance sheet', ['cash','sti','ar','inv','tca','ppe','ta','ap','std','tcl','ltd','tl','eq']),
          ('Cash flow statement', ['cfo','da','capex','div','bb'])]
lines = [{'key': k, 'row': rows[k], 'label': labels[k], 'where': where.get(k, ''), 'block': b} for b, ks in blocks for k in ks]
def cells():
    # Value columns: Summary and DCF keep their results in column C, WACC in D; on DCF the five forecast years are I..M.
    M = json.load(open('tools/templates/valuation-map.json'))
    su, wa, dc = M['summary'], M['wacc'], M['dcf']
    c = {'name': ['Inputs', 'D%d' % rows['name'], 'Company', 'text'], 'ticker': ['Inputs', 'D%d' % rows['ticker'], 'Ticker', 'text']}
    for k, lab, kind in [('price', 'Share price', 'usd'), ('dcf', 'DCF value per share', 'usd'), ('mult', 'Multiples value per share', 'usd'), ('w_dcf', 'Weight on the DCF', 'pct'),
                         ('target', 'Target price', 'usd'), ('upside', 'Upside to target', 'pct'), ('dy', 'Dividend yield', 'pct'), ('tr', 'Expected total return', 'pct'),
                         ('buy', 'BUY threshold', 'pct'), ('sell', 'SELL threshold', 'pct'), ('rating', 'Rating', 'text')]:
        c['s_' + k if k in ('dcf', 'mult') else k] = ['Summary', 'C%d' % su[k], lab, kind]
    for k, lab, kind in [('rf', 'Risk-free rate', 'pct'), ('beta', 'Beta used', 'num'), ('erp', 'Equity risk premium', 'pct'), ('ke', 'Cost of equity', 'pct'), ('kd', 'Pre-tax cost of debt', 'pct'),
                         ('t', 'Tax rate', 'pct'), ('kd_at', 'After-tax cost of debt', 'pct'), ('we', 'Equity weight', 'pct'), ('wd', 'Debt weight', 'pct'), ('wacc', 'WACC', 'pct')]:
        c[k] = ['WACC', 'D%d' % wa[k], lab, kind]
    for k, lab, kind in [('g', 'Terminal growth', 'pct'), ('sum_pv', 'Sum of PV of free cash flow', 'usdm'), ('tv', 'Terminal value', 'usdm'), ('pv_tv', 'PV of terminal value', 'usdm'),
                         ('ev_fye', 'Enterprise value at fiscal year end', 'usdm'), ('ev', 'Enterprise value today', 'usdm'), ('debt', 'Debt', 'usdm'), ('cash', 'Cash and short-term investments', 'usdm'),
                         ('nci', 'Noncontrolling interests', 'usdm'), ('eqv', 'Equity value', 'usdm'), ('sh', 'Diluted shares (millions)', 'num'), ('tvshare', 'Terminal value as % of enterprise value', 'pct'),
                         ('impl_mult', 'Implied exit EV/EBITDA', 'x')]:
        c[k] = ['DCF', 'C%d' % dc[k], lab, kind]
    for k, lab, kind in [('ebit', 'EBIT, first forecast year', 'usdm'), ('taxr', 'Tax rate, first forecast year', 'pct'), ('nopat', 'NOPAT, first forecast year', 'usdm'), ('da', 'D&A, first forecast year', 'usdm'),
                         ('capex', 'Capital expenditure, first forecast year', 'usdm'), ('dnwc', 'Increase in working capital, first forecast year', 'usdm'), ('fcff', 'Free cash flow, first forecast year', 'usdm')]:
        c['y1_' + k] = ['DCF', 'I%d' % dc[k], lab, kind]
    c['fcff5'] = ['DCF', 'M%d' % dc['fcff'], 'Free cash flow, last forecast year', 'usdm']
    for i, k in enumerate(['chk_ebit', 'chk_ni', 'chk_bs', 'chk_ca']):
        c[k] = ['Inputs', 'H%d' % rows[k], ['Operating income check', 'Net income check', 'Balance sheet check', 'Current assets check'][i] + ', latest year', 'text']
    return c
out = '''// valuation-inputs.js — the input lines of the valuation template's Inputs sheet: key, row, label and where the
// line is in a 10-K. GENERATED from tools/templates/build_valuation.py and valuation-map.json by
// tools/templates/gen_inputs.py; don't edit by hand.
export const INPUT_SHEET = 'Inputs';
export const YEAR_COLS = ['D', 'E', 'F', 'G', 'H'];   // oldest fiscal year in D, latest in H
export const INFO_ROWS = %s;
export const INPUT_LINES = %s;
// The model's own results: where each one is, for the report check and the practice quiz. [sheet, cell, label, kind]
export const MODEL_CELLS = %s;
''' % (json.dumps({k: rows[k] for k in ['name','ticker','exchange','sector','units','analyst','fye','valdate','price','hi52','lo52','beta','rf','erp','spread','dps','fy','end']}),
       json.dumps(lines, ensure_ascii=False, indent=1),
       '{\n' + ',\n'.join(' %s: %s' % (json.dumps(k), json.dumps(v, ensure_ascii=False)) for k, v in cells().items()) + '\n}')
open('assets/js/data/valuation-inputs.js', 'w').write(out)
print(len(lines), 'lines')
