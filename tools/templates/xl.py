"""Small helpers shared by the two workbook generators (valuation and forecast).

Conventions used in both workbooks, and taught on the learn pages:
  * blue text on a pale yellow fill = a number you type (an input);
  * black text = a formula; never type over it;
  * green text = a link to another sheet.
"""
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.utils import get_column_letter as L
from openpyxl.worksheet.datavalidation import DataValidation

NAVY = '192B49'
GOLD = 'E8B923'
INPUT_FILL = PatternFill('solid', fgColor='FFF6D5')
HEAD_FILL = PatternFill('solid', fgColor=NAVY)
BAND_FILL = PatternFill('solid', fgColor='EEF1F6')
CHECK_FILL = PatternFill('solid', fgColor='E6F4EA')
KEY_FILL = PatternFill('solid', fgColor='FCE8B2')
F_IN = Font(name='Calibri', size=11, color='1F4FBF')
F_LINK = Font(name='Calibri', size=11, color='1E7B34')
F_CALC = Font(name='Calibri', size=11, color='000000')
F_BOLD = Font(name='Calibri', size=11, bold=True)
F_HEAD = Font(name='Calibri', size=11, bold=True, color='FFFFFF')
F_TITLE = Font(name='Calibri', size=16, bold=True, color=NAVY)
F_SUB = Font(name='Calibri', size=10, italic=True, color='5A6372')
F_SECTION = Font(name='Calibri', size=12, bold=True, color=NAVY)
THIN = Side(style='thin', color='B8C0CC')
TOP = Border(top=THIN)

NUM = '#,##0;(#,##0);"–"'
NUM1 = '#,##0.0;(#,##0.0);"–"'
NUM2 = '#,##0.00;(#,##0.00);"–"'
PCT = '0.0%;-0.0%;"–"'
PCT2 = '0.00%;-0.00%;"–"'
MULT = '0.0"x"'
USD = '"$"#,##0.00'
DATE = 'yyyy-mm-dd'


class Sheet:
    """A worksheet with a row cursor and named rows, so formulas can say R('revenue')."""

    def __init__(self, wb, title, widths=None, tab=None):
        self.ws = wb.create_sheet(title)
        self.title = title
        self.rows = {}
        self.r = 1
        if tab:
            self.ws.sheet_properties.tabColor = tab
        for col, w in (widths or {}).items():
            self.ws.column_dimensions[col].width = w
        self.ws.sheet_view.showGridLines = False
        self.ws.sheet_view.zoomScale = 100

    def ref(self, key, col, absolute=False, sheet=True):
        row = self.rows[key]
        c = f'${col}${row}' if absolute else f'{col}{row}'
        if sheet:
            return f"'{self.title}'!{c}"
        return c

    def set(self, cell, value, fmt=None, font=None, fill=None, bold=False, align=None, wrap=False):
        c = self.ws[cell]
        c.value = value
        if fmt:
            c.number_format = fmt
        if font is not None:
            c.font = font
        elif isinstance(value, str) and value.startswith('='):
            c.font = F_CALC
        if bold:
            c.font = Font(name=c.font.name, size=c.font.size, bold=True, color=c.font.color)
        if fill:
            c.fill = fill
        if align or wrap:
            c.alignment = Alignment(horizontal=align, vertical='top' if wrap else None, wrap_text=wrap)
        return c

    def inp(self, cell, value, fmt=None):
        return self.set(cell, value, fmt=fmt, font=F_IN, fill=INPUT_FILL)

    def link(self, cell, formula, fmt=None):
        return self.set(cell, formula, fmt=fmt, font=F_LINK)

    def title_block(self, title, subtitle):
        self.set('B1', title, font=F_TITLE)
        self.set('B2', subtitle, font=F_SUB)
        self.r = 4

    def section(self, text, cols=None, row=None):
        r = row or self.r
        self.set(f'B{r}', text, font=F_SECTION)
        self.r = r + 1
        return r

    def header(self, labels, first_col='B', row=None, fill=HEAD_FILL):
        r = row or self.r
        start = ord(first_col) - 64
        for i, lab in enumerate(labels):
            c = self.ws.cell(row=r, column=start + i, value=lab)
            c.font = F_HEAD
            c.fill = fill
            c.alignment = Alignment(horizontal='center' if i else 'left')
        self.r = r + 1
        return r

    def note(self, text, row=None, col='B'):
        r = row or self.r
        c = self.set(f'{col}{r}', text, font=F_SUB)
        self.r = r + 1
        return r

    def line(self, key, label, cells, fmt=NUM, bold=False, src=None, top=False, kind='calc', label_col='B', src_col='C'):
        """cells: {col: value_or_formula}. kind: calc | input | link."""
        r = self.r
        if key:
            self.rows[key] = r
        self.set(f'{label_col}{r}', label, font=F_BOLD if bold else Font(name='Calibri', size=11))
        if src is not None:
            self.set(f'{src_col}{r}', src, font=F_SUB)
        for col, v in cells.items():
            if v is None:
                continue
            if kind == 'input' and not (isinstance(v, str) and v.startswith('=')):
                c = self.inp(f'{col}{r}', v, fmt)
            elif kind == 'link':
                c = self.link(f'{col}{r}', v, fmt)
            else:
                c = self.set(f'{col}{r}', v, fmt)
            if bold:
                c.font = Font(name='Calibri', size=11, bold=True, color=c.font.color)
            if top:
                c.border = TOP
        if top:
            self.ws[f'{label_col}{r}'].border = TOP
        self.r = r + 1
        return r

    def skip(self, n=1):
        self.r += n

    def freeze(self, cell):
        self.ws.freeze_panes = cell


def dropdown(ws, cell, options):
    dv = DataValidation(type='list', formula1='"' + ','.join(str(o) for o in options) + '"', allow_blank=False)
    ws.add_data_validation(dv)
    dv.add(ws[cell])
