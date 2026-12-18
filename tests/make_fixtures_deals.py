"""Reference values for core/deals.js (F10 Valuation, Mergers and Restructuring), computed independently in Python.

Written from the formulas, not translated from the JavaScript: discount factors come from integrating a step function
of log(1 + r) over time; the value per share with options is found by bisection on p = equity / diluted(p) (not the
closed form); Black-Scholes uses scipy's normal distribution; the regression uses numpy.linalg.lstsq; the LBO, the
synergy NPV, accretion/dilution, absolute priority and the exchange offer are written out from their definitions; the
highest entry multiple for a target IRR uses scipy.optimize.brentq. The results go to tests/fixtures-deals.json and
tests/deals.test.mjs checks the engine against them.

Run from the repository root:  python3 tests/make_fixtures_deals.py
"""
import json
import math

import numpy as np
from scipy.optimize import brentq
from scipy.stats import norm


# ---------------------------------------------------------------- discounting
def df_from_start(s, rates):
    """exp(-integral_0^s log(1 + r(u)) du), r(u) the rate of the year u falls in (year 1's before 0, the last after n)."""
    n = len(rates)
    if s <= 0:
        return math.exp(-s * math.log1p(rates[0]))
    total, u = 0.0, 0.0
    while u < s - 1e-15:
        k = min(int(math.floor(u + 1e-12)), n - 1)  # 0-based year index
        end = s if k == n - 1 else min(s, k + 1.0)
        total += (end - u) * math.log1p(rates[k])
        u = end
    return math.exp(-total)


def dcf(flows, rate, tv=0.0, mid=False, offset=0.0, tv_time=None):
    n = len(flows)
    rates = list(rate) if isinstance(rate, (list, tuple)) else [rate] * n
    base = df_from_start(offset, rates)
    shift = 0.5 if mid else 0.0
    pv = []
    for i, cf in enumerate(flows):
        t = i + 1 - offset - shift
        pv.append(cf * df_from_start(t + offset, rates) / base)
    t_tv = tv_time if tv_time is not None else n - offset - shift
    pv_tv = tv * df_from_start(t_tv + offset, rates) / base
    value = sum(pv) + pv_tv
    return {"pv": pv, "sumPv": sum(pv), "pvTv": pv_tv, "value": value, "tvShare": pv_tv / value}


def apv(fcff, ku, tv_unlevered, tax, rd, debt_path, ts_rate=None, g=None):
    ts_rate = rd if ts_rate is None else ts_rate
    n = len(fcff)
    unlev = sum(f / (1 + ku) ** (t + 1) for t, f in enumerate(fcff)) + tv_unlevered / (1 + ku) ** n
    shields = [tax * rd * debt_path[t] for t in range(n)]
    ts = sum(s / (1 + ts_rate) ** (t + 1) for t, s in enumerate(shields))
    if g is not None:
        ts += tax * rd * debt_path[n] / (ts_rate - g) / (1 + ts_rate) ** n
    return {"unlevered": unlev, "taxShields": ts, "value": unlev + ts}


# ---------------------------------------------------------------- per share with options (bisection, not the closed form)
def diluted(price, shares, options):
    return shares + sum(n - n * k / price for n, k in options if k < price)


def per_share(equity, shares, options):
    f = lambda p: p * diluted(p, shares, options) - equity
    hi = equity / shares * 2 + max([k for _, k in options] + [1.0]) * 2
    p = brentq(f, 1e-9, hi, xtol=1e-14)
    return {"perShare": p, "diluted": diluted(p, shares, options)}


# ---------------------------------------------------------------- equity as a call
def equity_as_call(V, D, T, r, sigma):
    d1 = (math.log(V / D) + (r + 0.5 * sigma ** 2) * T) / (sigma * math.sqrt(T))
    d2 = d1 - sigma * math.sqrt(T)
    equity = V * norm.cdf(d1) - D * math.exp(-r * T) * norm.cdf(d2)
    debt = V - equity
    y = math.log(D / debt) / T
    return {"equity": equity, "debt": debt, "yield": y, "spread": y - r, "pDefault": norm.cdf(-d2)}


# ---------------------------------------------------------------- synergies
def synergy_npv(cost, revenue, margin, phase_cost, phase_rev, integration, tax, rc, rr, g, years=None):
    H = years or max(len(phase_cost), len(phase_rev), len(integration), 1)
    ph = lambda a, t: a[t - 1] if t <= len(a) else 1.0
    pv_c = pv_r = pv_i = 0.0
    for t in range(1, H + 1):
        grow = (1 + g) ** (t - 1)
        pv_c += cost * ph(phase_cost, t) * grow * (1 - tax) / (1 + rc) ** t
        pv_r += revenue * margin * ph(phase_rev, t) * grow * (1 - tax) / (1 + rr) ** t
        pv_i += (integration[t - 1] if t <= len(integration) else 0.0) * (1 - tax) / (1 + rc) ** t
    # from year H + 1 the run rate grows at g for ever
    pv_c += cost * (1 - tax) * (1 + g) ** H / (rc - g) / (1 + rc) ** H
    pv_r += revenue * margin * (1 - tax) * (1 + g) ** H / (rr - g) / (1 + rr) ** H
    return {"pvCost": pv_c, "pvRevenue": pv_r, "pvIntegration": pv_i, "npv": pv_c + pv_r - pv_i}


# ---------------------------------------------------------------- accretion and dilution
def accretion(acq_ni, acq_sh, acq_px, tgt_ni, tgt_sh, offer, cash_share, debt_rate, tax, syn, fees, cash_used=0.0, cash_rate=0.0):
    price_paid = offer * tgt_sh
    cash_need = price_paid * cash_share + fees
    own_cash = min(cash_used, cash_need)
    borrowed = cash_need - own_cash
    issued = price_paid * (1 - cash_share) / acq_px
    ni = acq_ni + tgt_ni + syn * (1 - tax) - (borrowed * debt_rate + own_cash * cash_rate) * (1 - tax)
    eps0 = acq_ni / acq_sh
    eps1 = ni / (acq_sh + issued)
    # synergies that bring EPS back to eps0
    breakeven = (eps0 * (acq_sh + issued) - (ni - syn * (1 - tax))) / (1 - tax)
    return {"eps": eps1, "accretion": eps1 / eps0 - 1, "newShares": issued, "newDebt": borrowed, "targetOwnership": issued / (acq_sh + issued), "breakeven": breakeven}


# ---------------------------------------------------------------- LBO
def lbo(ebitda0, plan, ev, fee_tx, fee_fin, other_uses, tranches, min_cash, tax, exit_year, exit_multiple, sweep_share=1.0):
    orig = [t.get("amount", None) if t.get("amount", None) is not None else t["multiple"] * ebitda0 for t in tranches]
    d0 = sum(orig)
    uses = ev + fee_tx * ev + fee_fin * d0 + other_uses + min_cash
    eq_in = uses - d0
    bal = list(orig)
    cash = min_cash
    debts, cashes = [], []
    for y in range(exit_year):
        p = plan[y]
        opening = list(bal)
        intr = sum(t["rate"] * b for t, b in zip(tranches, opening))
        tx = tax * max(0.0, p["ebitda"] - p["da"] - intr)
        cash += p["ebitda"] - intr - tx - p["capex"] - p["dNwc"]
        for i, t in enumerate(tranches):
            pay = min(bal[i], t.get("amort", 0.0) * orig[i])
            bal[i] -= pay
            cash -= pay
        avail = max(0.0, cash - min_cash) * sweep_share
        for i, t in enumerate(tranches):
            if t.get("sweep") and avail > 0:
                pay = min(bal[i], avail)
                bal[i] -= pay
                avail -= pay
                cash -= pay
        debts.append(sum(bal))
        cashes.append(cash)
    exit_ebitda = plan[exit_year - 1]["ebitda"]
    eq_out = max(0.0, exit_multiple * exit_ebitda - debts[-1] + cashes[-1])
    moic = eq_out / eq_in
    return {"uses": uses, "equityIn": eq_in, "equityOut": eq_out, "moic": moic, "irr": moic ** (1 / exit_year) - 1 if eq_out > 0 else -1.0,
            "debt": debts, "cash": cashes}


def max_entry(target, ebitda0, plan, fee_tx, fee_fin, other_uses, tranches, min_cash, tax, exit_year, exit_multiple):
    d0 = sum(t.get("amount") if t.get("amount") is not None else t["multiple"] * ebitda0 for t in tranches)
    floor = (d0 * (1 - fee_fin) - other_uses - min_cash) / (ebitda0 * (1 + fee_tx))
    f = lambda m: lbo(ebitda0, plan, m * ebitda0, fee_tx, fee_fin, other_uses, tranches, min_cash, tax, exit_year, exit_multiple)["irr"] - target
    return brentq(f, floor + 1e-6, 40.0, xtol=1e-13)


# ---------------------------------------------------------------- distress
def altman(wc, re, ebit, mve, sales, ta, tl):
    return 1.2 * wc / ta + 1.4 * re / ta + 3.3 * ebit / ta + 0.6 * mve / tl + 0.999 * sales / ta


def priority(value, claims, deficiency_rank=1):
    """claims: dicts with amount and optional collateral / rank; the equity row (equity=True) gets the residual."""
    out = [0.0] * len(claims)
    left = value
    unsecured = {}  # rank -> list of (index, amount)
    for i, c in enumerate(claims):
        if c.get("equity"):
            continue
        if "collateral" in c:
            sec = min(c["amount"], c["collateral"])
            pay = min(sec, left)
            out[i] += pay
            left -= pay
            if c["amount"] > sec:
                unsecured.setdefault(deficiency_rank, []).append((i, c["amount"] - sec))
        else:
            unsecured.setdefault(c.get("rank", 1), []).append((i, c["amount"]))
    for r in sorted(unsecured):
        tot = sum(a for _, a in unsecured[r])
        paid = min(tot, left)
        for i, a in unsecured[r]:
            out[i] += a * paid / tot
        left -= paid
    for i, c in enumerate(claims):
        if c.get("equity"):
            out[i] = left
            left = 0.0
    return out


def run():
    out = {}

    # DCF: end of year, mid-year, a valuation date into the year, a rate path, an explicit TV time
    flows = [69.4, 74.8, 79.8, 84.3, 88.3]
    out["dcf"] = []
    for spec in [
        dict(rate=0.09114, tv=1487.9),
        dict(rate=0.09114, tv=1487.9, offset=0.5),
        dict(rate=0.09114, tv=1487.9, mid=True),
        dict(rate=0.10, tv=900.0, mid=True, offset=0.25),
        dict(rate=[0.08, 0.085, 0.09, 0.095, 0.10], tv=1200.0),
        dict(rate=[0.08, 0.085, 0.09, 0.095, 0.10], tv=1200.0, offset=0.5),
        dict(rate=[0.12, 0.10, 0.09, 0.09, 0.08], tv=1100.0, mid=True, offset=0.5),
        dict(rate=0.11, tv=1500.0, tv_time=5.0, mid=True),
        dict(rate=0.07, tv=0.0),
    ]:
        r = dcf(flows, spec["rate"], spec["tv"], spec.get("mid", False), spec.get("offset", 0.0), spec.get("tv_time"))
        js = {"flows": flows, "rate": spec["rate"], "tv": spec["tv"], "mid": spec.get("mid", False), "offset": spec.get("offset", 0.0)}
        if spec.get("tv_time") is not None:
            js["tvTime"] = spec["tv_time"]
        out["dcf"].append({"in": js, "out": r})

    # FCFF and FCFE
    out["fcff"] = [{"in": dict(ebit=99.3, tax=0.25, da=27.9, capex=34.5, dNwc=3.6), "out": 99.3 * 0.75 + 27.9 - 34.5 - 3.6},
                   {"in": dict(ebit=-20.0, tax=0.25, da=10.0, capex=12.0, dNwc=-2.0), "out": -20.0 * 0.75 + 10.0 - 12.0 + 2.0}]
    out["fcfe"] = [{"in": dict(fcff=69.4, interest=9.0, tax=0.25, netBorrowing=-40.0), "out": 69.4 - 9.0 * 0.75 - 40.0}]

    # APV: debt paid down then held; shields at rd and at ku; a growing tail
    debt = [460, 420, 380, 340, 300, 260]
    out["apv"] = []
    for spec in [dict(ts=None, g=None), dict(ts=None, g=0.0), dict(ts=0.0868, g=0.03), dict(ts=0.0868, g=None)]:
        r = apv(flows, 0.0868, 1550.0, 0.25, 0.0653, debt, spec["ts"], spec["g"])
        js = dict(fcff=flows, ku=0.0868, tvUnlevered=1550.0, tax=0.25, rd=0.0653, debtPath=debt)
        if spec["ts"] is not None:
            js["tsRate"] = spec["ts"]
        if spec["g"] is not None:
            js["g"] = spec["g"]
        out["apv"].append({"in": js, "out": r})

    # terminal values
    out["gordonTV"] = [{"in": dict(cf1=90.95, r=0.09114, g=0.03), "out": 90.95 / (0.09114 - 0.03)}]
    out["valueDriverTV"] = [{"in": dict(nopat1=83.0, g=g, ronic=ro, r=0.09), "out": 83.0 * (1 - g / ro) / (0.09 - g)}
                            for g, ro in [(0.03, 0.12), (0.03, 0.09), (0.0, 0.2), (0.05, 0.25)]]
    out["impliedGrowth"] = [{"in": dict(tv=1745.8, r=0.09114, cfN=88.3), "out": (1745.8 * 0.09114 - 88.3) / (1745.8 + 88.3)},
                            {"in": dict(tv=1487.9, r=0.09114, cf1=90.95), "out": 0.09114 - 90.95 / 1487.9}]

    # options and the value per share (the circular problem, by bisection)
    opts = [[1.2, 18.0], [0.9, 26.0], [0.7, 34.0]]
    out["perShare"] = []
    for eq in [1193.9, 400.0, 700.0, 1010.0, 1500.0, 2000.0]:
        r = per_share(eq, 40.0, opts)
        out["perShare"].append({"in": dict(equity=eq, shares=40.0, options=[{"n": n, "strike": k} for n, k in opts]), "out": r})
    out["treasury"] = [{"in": dict(price=p, shares=40.0, options=[{"n": n, "strike": k} for n, k in opts]), "out": diluted(p, 40.0, opts)}
                       for p in [10.0, 18.0, 29.0, 38.0, 60.0]]

    # equity as a call
    out["equityAsCall"] = [{"in": dict(V=V, D=D, T=T, r=r, sigma=s), "out": equity_as_call(V, D, T, r, s)}
                           for V, D, T, r, s in [(520, 920, 5, math.log(1.045), 0.35), (1500, 600, 3, 0.04, 0.25), (100, 100, 1, 0.03, 0.6)]]

    # calendarising
    out["harmonise"] = [{"in": dict(fyEnd=3, values={"2028": 88.0, "2029": 96.0}, year=2028), "out": 0.25 * 88 + 0.75 * 96},
                        {"in": dict(fyEnd=9, values={"2028": 60.0, "2029": 70.0}, year=2028), "out": 0.75 * 60 + 0.25 * 70},
                        {"in": dict(fyEnd=6, values={"2027": 10.0, "2028": 20.0}, year=2027), "out": 15.0}]

    # regression of a multiple on growth
    g = np.array([0.07, 0.05, 0.087, 0.06, 0.095, 0.025, 0.045, 0.015, 0.055, 0.11])
    m = np.array([10.26, 8.26, 10.39, 8.94, 10.66, 8.83, 9.73, 6.99, 8.38, 11.33])
    X = np.column_stack([np.ones_like(g), g])
    beta, *_ = np.linalg.lstsq(X, m, rcond=None)
    resid = m - X @ beta
    r2 = 1 - resid @ resid / ((m - m.mean()) @ (m - m.mean()))
    se = math.sqrt(resid @ resid / (len(m) - 2))
    out["regress"] = {"in": {"x": g.tolist(), "y": m.tolist()}, "out": {"intercept": beta[0], "slope": beta[1], "r2": r2, "se": se}}

    # sum of the parts
    segs = [(112.0, 11.0), (205.5, 10.0), (153.0, 7.0)]
    ev = sum(a * b for a, b in segs) - 40.0 * 8.5
    out["sumOfParts"] = {"in": dict(segments=[{"metric": a, "multiple": b} for a, b in segs], corporate={"cost": 40.0, "multiple": 8.5}, netDebt=1080.0, claims=30.0, shares=120.0, marketEv=3558.0),
                         "out": {"ev": ev, "equity": ev - 1110.0, "perShare": (ev - 1110.0) / 120.0, "discount": 1 - 3558.0 / ev}}

    # synergies
    out["synergy"] = []
    for spec in [
        dict(cost=18, revenue=50, margin=0.25, pc=[0.4, 0.8, 1], pr=[0, 0.5, 1], integ=[30, 15], tax=0.25, rc=0.09114, rr=0.11, g=0.02),
        dict(cost=10, revenue=0, margin=0, pc=[1], pr=[1], integ=[], tax=0.3, rc=0.08, rr=0.08, g=0.0),
        dict(cost=22, revenue=40, margin=0.25, pc=[0.5, 1], pr=[0, 1], integ=[35], tax=0.25, rc=0.0926, rr=0.11, g=0.02, years=6),
    ]:
        r = synergy_npv(spec["cost"], spec["revenue"], spec["margin"], spec["pc"], spec["pr"], spec["integ"], spec["tax"], spec["rc"], spec["rr"], spec["g"], spec.get("years"))
        js = dict(cost=spec["cost"], revenue=spec["revenue"], margin=spec["margin"], phaseIn={"cost": spec["pc"], "revenue": spec["pr"]}, integration=spec["integ"], tax=spec["tax"], rate={"cost": spec["rc"], "revenue": spec["rr"]}, g=spec["g"])
        if spec.get("years"):
            js["years"] = spec["years"]
        out["synergy"].append({"in": js, "out": r})

    # accretion and dilution: all cash, all shares, half and half, own cash first
    out["accretion"] = []
    for cash_share, cash_used in [(1.0, 0.0), (0.0, 0.0), (0.5, 0.0), (1.0, 60.0), (0.3, 500.0)]:
        r = accretion(205.28, 120.0, 19.5, 79.33, 40.99, 38.0, cash_share, 0.065, 0.25, 12.0, 25.0, cash_used, 0.03)
        js = dict(acquirer={"netIncome": 205.28, "shares": 120.0, "price": 19.5}, target={"netIncome": 79.33, "shares": 40.99}, offerPrice=38.0,
                  mix={"cash": cash_share, "stock": 1 - cash_share}, debtRate=0.065, tax=0.25, synergies=12.0, fees=25.0, cashUsed=cash_used, cashRate=0.03)
        out["accretion"].append({"in": js, "out": r})

    # LBOs: the case's shape; a cash shortfall; a fixed-amount tranche and a partial sweep; exit before the plan ends;
    # a change-of-control premium as another use
    def plan_of(e0, rev0, growth, margin, capex=0.038, da=0.034, nwc=0.06):
        rows, rev = [], rev0
        for gg, mm in zip(growth, margin):
            r = rev * (1 + gg)
            rows.append({"ebitda": r * mm, "da": da * r, "capex": capex * r, "dNwc": nwc * (r - rev)})
            rev = r
        return rows

    base_plan = plan_of(132.0, 853.0, [0.08, 0.075, 0.07, 0.06, 0.05], [0.16, 0.165, 0.17, 0.173, 0.175])
    weak_plan = plan_of(132.0, 853.0, [-0.05, -0.02, 0.0, 0.02, 0.03], [0.12, 0.11, 0.115, 0.12, 0.125], capex=0.05)
    tr_case = [{"name": "TL", "multiple": 4.0, "rate": 0.0825, "amort": 0.01, "sweep": True}, {"name": "Notes", "multiple": 2.0, "rate": 0.0925, "amort": 0.0, "sweep": False}]
    tr_amt = [{"name": "A", "amount": 300.0, "rate": 0.07, "amort": 0.05, "sweep": True}, {"name": "B", "amount": 250.0, "rate": 0.08, "amort": 0.0, "sweep": True}, {"name": "C", "amount": 150.0, "rate": 0.11, "amort": 0.0, "sweep": False}]
    tr_heavy = [{"name": "TL", "multiple": 5.5, "rate": 0.09, "amort": 0.10, "sweep": True}, {"name": "Notes", "multiple": 1.5, "rate": 0.11, "amort": 0.0, "sweep": False}]
    out["lbo"] = []
    for spec in [
        dict(plan=base_plan, ev=1431.2, tr=tr_case, other=0.0, minc=15.0, N=5, xm=11.0, sweep=1.0),
        dict(plan=base_plan, ev=1431.2, tr=tr_case, other=0.0, minc=15.0, N=5, xm=10.0, sweep=0.5),
        dict(plan=base_plan, ev=1400.0, tr=tr_amt, other=2.5, minc=25.0, N=4, xm=10.5, sweep=1.0),
        dict(plan=weak_plan, ev=1300.0, tr=tr_heavy, other=0.0, minc=10.0, N=5, xm=11.5, sweep=1.0),
        dict(plan=weak_plan, ev=1300.0, tr=tr_heavy, other=0.0, minc=10.0, N=3, xm=5.0, sweep=1.0),
    ]:
        r = lbo(132.0, spec["plan"], spec["ev"], 0.02, 0.025, spec["other"], spec["tr"], spec["minc"], 0.25, spec["N"], spec["xm"], spec["sweep"])
        js = dict(ebitda0=132.0, plan=spec["plan"], ev=spec["ev"], fees={"transaction": 0.02, "financing": 0.025}, otherUses=spec["other"], tranches=spec["tr"], minCash=spec["minc"], tax=0.25, exitYear=spec["N"], exitMultiple=spec["xm"], sweepShare=spec["sweep"])
        out["lbo"].append({"in": js, "out": r})
    out["maxEntry"] = []
    for tgt in [0.15, 0.20, 0.25]:
        m_ = max_entry(tgt, 132.0, base_plan, 0.02, 0.025, 0.0, tr_case, 15.0, 0.25, 5, 11.0)
        out["maxEntry"].append({"in": dict(targetIrr=tgt, ebitda0=132.0, plan=base_plan, fees={"transaction": 0.02, "financing": 0.025}, tranches=tr_case, minCash=15.0, tax=0.25, exitYear=5, exitMultiple=11.0), "out": m_})

    # Altman
    out["altman"] = [{"in": dict(wc=wc, re=re, ebit=e, mve=mv, sales=s, ta=ta, tl=tl), "out": altman(wc, re, e, mv, s, ta, tl)}
                     for wc, re, e, mv, s, ta, tl in [(230, 260, 128, 379.8, 2420, 1640, 1180), (120, 215, 38, 94.8, 2080, 1520, 1230), (500, 900, 300, 3000, 2500, 2000, 800)]]

    # absolute priority
    kc = [{"amount": 150, "collateral": 190}, {"amount": 250, "collateral": 225}, {"amount": 414.356, "rank": 1}, {"amount": 85, "rank": 1}, {"amount": 120, "rank": 2}, {"equity": True}]
    out["priority"] = []
    for v, dr in [(522.5, 1), (300.0, 1), (100.0, 1), (1100.0, 1), (1200.0, 1), (522.5, 2)]:
        out["priority"].append({"in": {"value": v, "deficiencyRank": dr, "claims": kc}, "out": priority(v, kc, dr)})

    # debt for equity and the exchange offer
    rec = [("ABL", 150.0, 150.0, 0.0), ("TL", 232.03, 0.0, 175.0), ("Notes", 116.56, 0.0, 0.0), ("Trade", 23.91, 0.0, 0.0)]
    eqv = [r - c - d for _, r, c, d in rec]
    tot = sum(eqv)
    out["debtForEquity"] = {"in": {"recoveries": [{"class": k, "recovery": r, "cash": c, "newDebt": d} for k, r, c, d in rec], "newShares": 100.0},
                            "out": {"equity": tot, "shares": [e / tot * 100 for e in eqv], "pricePerShare": tot / 100}}
    out["exchange"] = []
    for part in [0.95, 0.90, 0.80]:
        ok = part >= 0.90
        tender, hold = (55.0, 100.0) if ok else (29.14, 29.14)
        out["exchange"].append({"in": dict(face=400.0, newFace=60.0, tenderValue=55.0, holdoutValue=100.0, minParticipation=0.90, participation=part, recovery=29.14),
                                "out": {"succeeds": ok, "holdoutGain": hold - tender, "debtAfter": 400 * (1 - part) + 400 * part * 0.6 if ok else None,
                                        "valueToBondholders": 4.0 * (part * tender + (1 - part) * hold)}})
    return out


if __name__ == "__main__":
    out = run()
    json.dump(out, open("tests/fixtures-deals.json", "w"), indent=1)
    print("wrote tests/fixtures-deals.json:", ", ".join(f"{k} {len(v) if isinstance(v, list) else 1}" for k, v in out.items()))
