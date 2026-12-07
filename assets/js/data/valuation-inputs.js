// valuation-inputs.js — the input lines of the valuation template's Inputs sheet: key, row, label and where the
// line is in a 10-K. GENERATED from tools/templates/build_valuation.py and valuation-map.json by
// tools/templates/gen_inputs.py; don't edit by hand.
export const INPUT_SHEET = 'Inputs';
export const YEAR_COLS = ['D', 'E', 'F', 'G', 'H'];   // oldest fiscal year in D, latest in H
export const INFO_ROWS = {"name": 5, "ticker": 6, "exchange": 7, "sector": 8, "units": 9, "analyst": 10, "fye": 11, "valdate": 12, "price": 13, "hi52": 14, "lo52": 15, "beta": 16, "rf": 17, "erp": 18, "spread": 19, "dps": 20, "fy": 25, "end": 26};
export const INPUT_LINES = [
 {
  "key": "rev",
  "row": 28,
  "label": "Revenue",
  "where": "Item 8 · Income statement · Total revenue (net sales + membership fees)",
  "block": "Income statement"
 },
 {
  "key": "cogs",
  "row": 29,
  "label": "Cost of revenue",
  "where": "Income statement · Cost of revenue / Merchandise costs",
  "block": "Income statement"
 },
 {
  "key": "sga",
  "row": 30,
  "label": "Selling, general & administrative",
  "where": "Income statement · Selling, general and administrative",
  "block": "Income statement"
 },
 {
  "key": "rnd",
  "row": 31,
  "label": "Research & development",
  "where": "Income statement · Research and development (0 if none)",
  "block": "Income statement"
 },
 {
  "key": "oox",
  "row": 32,
  "label": "Other operating expenses",
  "where": "Income statement · Any other operating line (pre-opening, restructuring…)",
  "block": "Income statement"
 },
 {
  "key": "ebit_r",
  "row": 33,
  "label": "Operating income (reported)",
  "where": "Income statement · Operating income (used only as a check)",
  "block": "Income statement"
 },
 {
  "key": "intexp",
  "row": 34,
  "label": "Interest expense",
  "where": "Income statement · Interest expense (type as a positive number)",
  "block": "Income statement"
 },
 {
  "key": "intinc",
  "row": 35,
  "label": "Interest income & other, net",
  "where": "Income statement · Interest income and other, net",
  "block": "Income statement"
 },
 {
  "key": "tax",
  "row": 36,
  "label": "Income tax expense",
  "where": "Income statement · Provision for income taxes",
  "block": "Income statement"
 },
 {
  "key": "nci",
  "row": 37,
  "label": "Net income to noncontrolling interests",
  "where": "Income statement · Net income attributable to noncontrolling interests",
  "block": "Income statement"
 },
 {
  "key": "ni_r",
  "row": 38,
  "label": "Net income to the company (reported)",
  "where": "Income statement · Net income attributable to the company (check)",
  "block": "Income statement"
 },
 {
  "key": "shares",
  "row": 39,
  "label": "Diluted shares (millions)",
  "where": "Income statement · Diluted shares used in EPS (millions)",
  "block": "Income statement"
 },
 {
  "key": "eps_r",
  "row": 40,
  "label": "Diluted EPS (reported, $)",
  "where": "Income statement · Diluted EPS (check)",
  "block": "Income statement"
 },
 {
  "key": "cash",
  "row": 42,
  "label": "Cash & cash equivalents",
  "where": "Balance sheet · Cash and cash equivalents",
  "block": "Balance sheet"
 },
 {
  "key": "sti",
  "row": 43,
  "label": "Short-term investments",
  "where": "Balance sheet · Short-term investments / marketable securities",
  "block": "Balance sheet"
 },
 {
  "key": "ar",
  "row": 44,
  "label": "Receivables",
  "where": "Balance sheet · Receivables, net",
  "block": "Balance sheet"
 },
 {
  "key": "inv",
  "row": 45,
  "label": "Inventories",
  "where": "Balance sheet · Inventories",
  "block": "Balance sheet"
 },
 {
  "key": "tca",
  "row": 46,
  "label": "Total current assets",
  "where": "Balance sheet · Total current assets",
  "block": "Balance sheet"
 },
 {
  "key": "ppe",
  "row": 47,
  "label": "PP&E, net",
  "where": "Balance sheet · Property, plant and equipment, net",
  "block": "Balance sheet"
 },
 {
  "key": "ta",
  "row": 48,
  "label": "Total assets",
  "where": "Balance sheet · Total assets",
  "block": "Balance sheet"
 },
 {
  "key": "ap",
  "row": 49,
  "label": "Accounts payable",
  "where": "Balance sheet · Accounts payable",
  "block": "Balance sheet"
 },
 {
  "key": "std",
  "row": 50,
  "label": "Short-term debt & current portion of LTD",
  "where": "Balance sheet · Short-term debt + current portion of long-term debt",
  "block": "Balance sheet"
 },
 {
  "key": "tcl",
  "row": 51,
  "label": "Total current liabilities",
  "where": "Balance sheet · Total current liabilities",
  "block": "Balance sheet"
 },
 {
  "key": "ltd",
  "row": 52,
  "label": "Long-term debt",
  "where": "Balance sheet · Long-term debt, excluding current portion",
  "block": "Balance sheet"
 },
 {
  "key": "tl",
  "row": 53,
  "label": "Total liabilities",
  "where": "Balance sheet · Total liabilities",
  "block": "Balance sheet"
 },
 {
  "key": "eq",
  "row": 54,
  "label": "Total equity",
  "where": "Balance sheet · Total equity (including noncontrolling interests)",
  "block": "Balance sheet"
 },
 {
  "key": "cfo",
  "row": 56,
  "label": "Cash from operations",
  "where": "Cash flow statement · Net cash provided by operating activities",
  "block": "Cash flow statement"
 },
 {
  "key": "da",
  "row": 57,
  "label": "Depreciation & amortization",
  "where": "Cash flow statement · Depreciation and amortization",
  "block": "Cash flow statement"
 },
 {
  "key": "capex",
  "row": 58,
  "label": "Capital expenditure",
  "where": "Cash flow statement · Additions to property and equipment (positive)",
  "block": "Cash flow statement"
 },
 {
  "key": "div",
  "row": 59,
  "label": "Dividends paid",
  "where": "Cash flow statement · Cash dividends paid (positive)",
  "block": "Cash flow statement"
 },
 {
  "key": "bb",
  "row": 60,
  "label": "Share repurchases",
  "where": "Cash flow statement · Repurchases of common stock (positive)",
  "block": "Cash flow statement"
 }
];
// The model's own results: where each one is, for the report check and the practice quiz. [sheet, cell, label, kind]
export const MODEL_CELLS = {
 "name": ["Inputs", "D5", "Company", "text"],
 "ticker": ["Inputs", "D6", "Ticker", "text"],
 "price": ["Summary", "C5", "Share price", "usd"],
 "s_dcf": ["Summary", "C8", "DCF value per share", "usd"],
 "s_mult": ["Summary", "C9", "Multiples value per share", "usd"],
 "w_dcf": ["Summary", "C10", "Weight on the DCF", "pct"],
 "target": ["Summary", "C11", "Target price", "usd"],
 "upside": ["Summary", "C12", "Upside to target", "pct"],
 "dy": ["Summary", "C13", "Dividend yield", "pct"],
 "tr": ["Summary", "C14", "Expected total return", "pct"],
 "buy": ["Summary", "C16", "BUY threshold", "pct"],
 "sell": ["Summary", "C17", "SELL threshold", "pct"],
 "rating": ["Summary", "C18", "Rating", "text"],
 "rf": ["WACC", "D7", "Risk-free rate", "pct"],
 "beta": ["WACC", "D11", "Beta used", "num"],
 "erp": ["WACC", "D12", "Equity risk premium", "pct"],
 "ke": ["WACC", "D13", "Cost of equity", "pct"],
 "kd": ["WACC", "D16", "Pre-tax cost of debt", "pct"],
 "t": ["WACC", "D17", "Tax rate", "pct"],
 "kd_at": ["WACC", "D18", "After-tax cost of debt", "pct"],
 "we": ["WACC", "D23", "Equity weight", "pct"],
 "wd": ["WACC", "D24", "Debt weight", "pct"],
 "wacc": ["WACC", "D25", "WACC", "pct"],
 "g": ["DCF", "C21", "Terminal growth", "pct"],
 "sum_pv": ["DCF", "C22", "Sum of PV of free cash flow", "usdm"],
 "tv": ["DCF", "C23", "Terminal value", "usdm"],
 "pv_tv": ["DCF", "C24", "PV of terminal value", "usdm"],
 "ev_fye": ["DCF", "C25", "Enterprise value at fiscal year end", "usdm"],
 "ev": ["DCF", "C27", "Enterprise value today", "usdm"],
 "debt": ["DCF", "C28", "Debt", "usdm"],
 "cash": ["DCF", "C29", "Cash and short-term investments", "usdm"],
 "nci": ["DCF", "C30", "Noncontrolling interests", "usdm"],
 "eqv": ["DCF", "C31", "Equity value", "usdm"],
 "sh": ["DCF", "C32", "Diluted shares (millions)", "num"],
 "tvshare": ["DCF", "C37", "Terminal value as % of enterprise value", "pct"],
 "impl_mult": ["DCF", "C38", "Implied exit EV/EBITDA", "x"],
 "y1_ebit": ["DCF", "I8", "EBIT, first forecast year", "usdm"],
 "y1_taxr": ["DCF", "I9", "Tax rate, first forecast year", "pct"],
 "y1_nopat": ["DCF", "I10", "NOPAT, first forecast year", "usdm"],
 "y1_da": ["DCF", "I11", "D&A, first forecast year", "usdm"],
 "y1_capex": ["DCF", "I12", "Capital expenditure, first forecast year", "usdm"],
 "y1_dnwc": ["DCF", "I13", "Increase in working capital, first forecast year", "usdm"],
 "y1_fcff": ["DCF", "I14", "Free cash flow, first forecast year", "usdm"],
 "fcff5": ["DCF", "M14", "Free cash flow, last forecast year", "usdm"],
 "chk_ebit": ["Inputs", "H63", "Operating income check, latest year", "text"],
 "chk_ni": ["Inputs", "H64", "Net income check, latest year", "text"],
 "chk_bs": ["Inputs", "H65", "Balance sheet check, latest year", "text"],
 "chk_ca": ["Inputs", "H66", "Current assets check, latest year", "text"]
};
