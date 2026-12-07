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
out = '''// valuation-inputs.js — the input lines of the valuation template's Inputs sheet: key, row, label and where the
// line is in a 10-K. GENERATED from tools/templates/build_valuation.py and valuation-map.json by
// tools/templates/gen_inputs.py; don't edit by hand.
export const INPUT_SHEET = 'Inputs';
export const YEAR_COLS = ['D', 'E', 'F', 'G', 'H'];   // oldest fiscal year in D, latest in H
export const INFO_ROWS = %s;
export const INPUT_LINES = %s;
''' % (json.dumps({k: rows[k] for k in ['name','ticker','exchange','sector','units','analyst','fye','valdate','price','hi52','lo52','beta','rf','erp','spread','dps','fy','end']}),
       json.dumps(lines, ensure_ascii=False, indent=1))
open('assets/js/data/valuation-inputs.js', 'w').write(out)
print(len(lines), 'lines')
