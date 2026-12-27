"""Writes site/data.json from the project's results. Needs data/processed/*.parquet (python run_all.py).

    python site/make_data.py

No single loan goes into the page: the raw data stays local (see .gitignore). Each form in the game is the typical
loan of a group of at least 150 real 2015 loans that looked alike, with the group's real bad rate.
"""
import json
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
sys.path.insert(0, str(ROOT / "src"))

import numpy as np  # noqa: E402
import pandas as pd  # noqa: E402

from creditlab.strategy import approve_best  # noqa: E402

T = ROOT / "outputs" / "tables"
MODELS = {"grade": "sub_grade_rank", "score": "sc_pd", "trees": "ch_pd", "overlay": "ov_pd"}


def groups(d, n_min=150, keep=420, seed=42):
    g = pd.DataFrame({
        "fico": pd.cut(d.fico, [0, 667, 682, 697, 717, 737, 900], labels=False),
        "purpose": d.purpose.map({"debt_consolidation": "consolidate debts", "credit_card": "pay off credit cards", "home_improvement": "improve a home",
                                  "major_purchase": "make a large purchase"}).fillna("other"),
        "home": d.home_ownership.map({"RENT": "rents", "MORTGAGE": "owns, with a mortgage", "OWN": "owns outright"}).fillna("rents"),
        "inq": d.inq_last_6mths.clip(upper=2), "dti": pd.cut(d.dti, [-1, 12, 20, 28, 999], labels=False), "lti": pd.cut(d.loan_to_income, [-1, .13, .23, 99], labels=False)})
    b = pd.concat([d, g.add_prefix("g_")], axis=1).groupby([f"g_{c}" for c in g], observed=True)
    t = b.agg(n=("bad", "size"), bad=("bad", "sum"), amount=("loan_amnt", "median"), income=("annual_inc", "median"), dti=("dti", "median"), fico=("fico", "median"),
              util=("revol_util", "median"), hist=("credit_hist_months", "median"), mort=("mort_acc", "median"), job=("emp_length_yrs", "median"), rate=("int_rate", "median"),
              **{k: (c, "mean") for k, c in MODELS.items()}, points=("sc_score", "mean")).reset_index()
    t = t[t.n >= n_min]
    loans, cells = int(t.n.sum()), len(t)
    t = t.sample(min(keep, len(t)), random_state=seed)
    cols = ["n", "bad", "amount", "income", "dti", "fico", "util", "hist", "mort", "job", "rate", "grade", "score", "trees", "overlay", "points"]
    rows = [[r.g_purpose, r.g_home, int(r.g_inq)] + [None if pd.isna(r[c]) else round(float(r[c]), 4) for c in cols] for _, r in t.iterrows()]
    return {"cols": ["purpose", "home", "inq"] + cols, "rows": rows, "cells": cells, "loans": loans}


def main():
    res = json.loads((ROOT / "outputs" / "results.json").read_text())
    s, l = pd.read_parquet(ROOT / "data/processed/scored.parquet"), pd.read_parquet(ROOT / "data/processed/loans.parquet")
    d = s.merge(l[["id", "loan_amnt", "annual_inc", "home_ownership", "inq_last_6mths", "revol_util", "credit_hist_months", "mort_acc", "emp_length_yrs", "loan_to_income", "int_rate"]], on="id")
    o = d[d["sample"] == "oot"].reset_index(drop=True)
    assert len(o) == 282787
    out = {"groups": groups(o)}

    pts = pd.read_csv(T / "scorecard_points.csv")
    out["points"] = {f: [[r.label, round(r.points, 3), round(r.bad_rate_train, 4), int(r.loans_train)] for r in g[g.bin >= 0].itertuples()] for f, g in pts.groupby("feature", sort=False)}
    edges = np.arange(470, 641, 5)
    out["hist"] = {"from": 470, "step": 5, "good": np.histogram(o.sc_score[o.bad == 0].clip(470, 639.9), edges)[0].tolist(), "bad": np.histogram(o.sc_score[o.bad == 1].clip(470, 639.9), edges)[0].tolist()}

    grid, out["cut"] = np.arange(30, 101), {}
    for k in ("grade", "score", "trees"):
        rows, last, cards = [], np.zeros(len(o), bool), []
        for q in range(1, 101):
            m = approve_best(o[MODELS[k]], q / 100)
            cards.append(round(float(o.bad[m & ~last].mean()), 4))
            last = m
            if q >= 30:
                b = o[m]
                rows.append([len(b), round(float(b.bad.mean()), 5), round(float(b.total_pymnt.sum() / b.funded_amnt.sum() - 1), 5)])
        out["cut"][k] = {"rows": rows, "cards": cards}
    ref = pd.read_csv(T / "cutoff_strategy.csv")
    for k, name in (("grade", "LC sub-grade"), ("score", "scorecard"), ("trees", "challenger")):       # must agree with the published table
        for r in ref[ref.model == name].itertuples():
            a = out["cut"][k]["rows"][int(round(r.approval_rate * 100)) - 30]
            assert a[0] == r.loans and abs(a[1] - r.bad_rate) < 1e-5 and abs(a[2] - r.net_return) < 1e-5, (k, r)

    m = pd.read_csv(T / "rca_mix_rate_by_grade.csv")
    out["mix"] = [[r.grade, r.w1, r.r1, r.w2, r.r2] for r in m.itertuples()]
    c = pd.read_csv(T / "mob_curves_by_quarter.csv")
    out["vint"] = {q: [int(g.cohort_loans.iloc[0]), [round(v, 5) for v in g.sort_values("mob").cum_default_rate]] for q, g in c.groupby("issue_q")}
    ev, ci = res["model_review"]["evaluation"], res["model_review"]["bootstrap_oot_vs_champion"]
    out["gini"] = [[n, ci[k]["gini"], ci[k]["ci_low"], ci[k]["ci_high"], ev[k]["by_sample"]["train"]["gini"]] for k, n in
                   (("champion", "Lender's grade"), ("scorecard", "Scorecard"), ("challenger", "Boosted trees"), ("overlay", "Grade and scorecard together"))]
    out["year"] = res["monitoring"]["bad_rate_by_year"]
    out["loans"] = {"all": 589249, "test": len(o)}
    (HERE / "data.json").write_text(json.dumps(out), encoding="utf-8")

    g = pd.DataFrame(out["groups"]["rows"], columns=out["groups"]["cols"])
    r, n = (g.bad / g.n).to_numpy(), g.n.to_numpy()
    dif, se = r[:, None] - r[None, :], np.sqrt((r * (1 - r) / n)[:, None] + (r * (1 - r) / n)[None, :])
    ok = np.triu(np.abs(dif) > 2.5 * se, 1)
    print(out["groups"]["cells"], "groups,", out["groups"]["loans"], "loans; in the drawer", len(g), "bad rates", r.min().round(3), r.max().round(3), "clear pairs", int(ok.sum()))
    for k in MODELS:
        v = g[k].to_numpy()
        print(k, "picks the worse group in", round(float((np.sign(v[:, None] - v[None, :]) == np.sign(dif))[ok].mean()), 3))


if __name__ == "__main__":
    main()
