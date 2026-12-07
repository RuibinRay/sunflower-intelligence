#!/usr/bin/env python3
"""Builds assets/data/sp500-lab.json for Learn › Labs › S&P 500 forecast lab.

Monthly S&P 500 price, dividend, earnings, consumer prices, the long interest rate and the cyclically adjusted
price-earnings ratio (CAPE), January 1871 to the last complete month.

Source: Robert Shiller's monthly stock market data, as tidied at github.com/datasets/s-and-p-500 (ODC PDDL).
Shiller's prices are monthly averages of daily closes, not month-end closes. The newest months carry no dividend
or earnings yet; those cells are left null and the lab carries the last known figure forward.

For a cross-check the file also carries the month-end closes of ^GSPC already recorded in
tools/templates/market-data.json (Yahoo Finance).

Rerun:  python3 tools/build_sp500_lab.py [path/to/data.csv] [YYYY-MM last complete month]
With no path the CSV is fetched from GitHub. With no month, the row for the current calendar month is dropped,
because its average covers only the days so far.
"""
import csv, io, json, sys, urllib.request
from datetime import date
from pathlib import Path

URL = "https://raw.githubusercontent.com/datasets/s-and-p-500/main/data/data.csv"
ROOT = Path(__file__).resolve().parent.parent

if len(sys.argv) > 1:
    text = Path(sys.argv[1]).read_text()
else:
    text = urllib.request.urlopen(URL, timeout=60).read().decode()
last = sys.argv[2] if len(sys.argv) > 2 else None
if last is None:
    t = date.today()
    y, m = (t.year, t.month - 1) if t.month > 1 else (t.year - 1, 12)
    last = f"{y}-{m:02d}"

rows = [r for r in csv.DictReader(io.StringIO(text)) if r["Date"][:7] <= last]


def num(v, digits):
    v = (v or "").strip()
    if not v:
        return None
    x = float(v)
    return round(x, digits) if x != 0 or digits else None


out = {
    "name": "S&P 500, monthly, 1871 onward",
    "source": "Robert Shiller, monthly stock market data (via github.com/datasets/s-and-p-500)",
    "captured": date.today().isoformat(),
    "note": "Prices are monthly averages of daily closes. Dividends and earnings are annual rates per index unit. "
            "CAPE is price over ten-year average real earnings. Null means not yet published.",
    "months": [r["Date"][:7] for r in rows],
    "price": [num(r["SP500"], 2) for r in rows],
    "dividend": [num(r["Dividend"], 3) for r in rows],
    "earnings": [num(r["Earnings"], 3) for r in rows],
    "cpi": [num(r["Consumer Price Index"], 2) for r in rows],
    "rate": [num(r["Long Interest Rate"], 2) for r in rows],
    "cape": [num(r["PE10"], 2) for r in rows],
}
# CAPE needs ten years of earnings: the source writes 0 before 1881
out["cape"] = [None if (v is None or v <= 0) else v for v in out["cape"]]

md = json.loads((ROOT / "tools/templates/market-data.json").read_text())["monthly_adj_close"]
k = md["columns"].index("^GSPC")
closes = [(r[0][:7], r[k]) for r in md["rows"] if r[0][:7] <= last]
out["closes"] = {"source": md["source"] + " (^GSPC, last close of each month)",
                 "months": [c[0] for c in closes], "close": [c[1] for c in closes]}

dest = ROOT / "assets/data/sp500-lab.json"
dest.write_text(json.dumps(out, separators=(",", ":")))
print(dest, len(rows), out["months"][0], out["months"][-1], dest.stat().st_size, "bytes")
