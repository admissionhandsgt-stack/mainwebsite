"""
Summarise MCC's NEET PG round vacancy lists (clear and virtual) into group counts for the site.

    python scripts/mcc/vacancy_summary.py <clear.pdf> [<virtual.pdf>] <out.json> --round 3 --year 2026 \
        --clear-url <url> [--virtual-url <url>] --on 2026-11-30

Counts only — by branch, quota, state and category. No college is named in the output: a college's
vacant seats are part of the counselling work, and a public page needs the shape, not the list.
Refuses to write unless the rows add up to the total MCC prints at the foot of each PDF.
"""

import json
import re
import sys
from collections import defaultdict

import pdfplumber

CAT = {"OP": "Open", "BC": "OBC", "SC": "SC", "ST": "ST", "EW": "EWS"}


def clean(s):
    return re.sub(r"\s+", " ", (s or "").replace("\n", " ")).strip()


def read(path):
    rows, printed = [], None
    with pdfplumber.open(path) as pdf:
        header = None
        for page in pdf.pages:
            t = page.extract_table()
            if not t:
                continue
            for r in t:
                if not r:
                    continue
                cells = [clean(c) for c in r]
                if cells[0] == "StateName":
                    header = cells
                    continue
                if header is None:
                    continue
                if not any(cells[:6]) and cells[-1].isdigit():
                    printed = int(cells[-1])
                    continue
                if len(cells) != len(header) or not cells[-1].isdigit():
                    continue
                rec = dict(zip(header, cells))
                rows.append(rec)
    return rows, printed


def summarise(rows):
    by_branch = defaultdict(lambda: {"seats": 0, "quotas": defaultdict(int)})
    by_quota, by_state, by_cat = defaultdict(int), defaultdict(int), defaultdict(int)
    colleges = set()
    pwd = 0
    for r in rows:
        n = int(r["TotalSeats"])
        branch = clean(r["Branch"])
        m = re.search(r"\(([A-Z0-9][A-Z0-9 -]*)\)\s*$", branch)
        code = m.group(1).replace(" ", "") if m else branch
        name = re.sub(r"\s*\([A-Z0-9][A-Z0-9 -]*\)\s*$", "", branch)
        b = by_branch[code]
        b["name"] = name
        b["seats"] += n
        b["quotas"][r["Quota"]] += n
        by_quota[r["Quota"]] += n
        by_state[r["StateName"]] += n
        parts = r["Category"].split()
        by_cat[CAT.get(parts[0], parts[0])] += n
        if len(parts) > 1 and parts[1].upper() == "YES":
            pwd += n
        colleges.add((r["StateName"], r["Institute"][:80]))
    # A branch name that wrapped onto a second line can lose its "(CODE)": fold it into the branch it is the start of.
    for code in [k for k in by_branch if not re.fullmatch(r"[A-Z0-9-]+", k)]:
        home = [k for k, v in by_branch.items() if k != code and re.fullmatch(r"[A-Z0-9-]+", k) and v["name"].startswith(code)]
        if len(home) == 1:
            src, dst = by_branch.pop(code), by_branch[home[0]]
            dst["seats"] += src["seats"]
            for q, v in src["quotas"].items():
                dst["quotas"][q] += v
    return {
        "total": sum(by_quota.values()),
        "colleges": len(colleges),
        "pwd": pwd,
        "branches": sorted(
            ({"code": k, "name": v["name"], "seats": v["seats"], "quotas": dict(v["quotas"])} for k, v in by_branch.items()),
            key=lambda x: -x["seats"],
        ),
        "quotas": dict(sorted(by_quota.items(), key=lambda x: -x[1])),
        "states": dict(sorted(by_state.items(), key=lambda x: -x[1])),
        "categories": dict(sorted(by_cat.items(), key=lambda x: -x[1])),
    }


def main():
    args = sys.argv[1:]
    opts = {}
    pos = []
    i = 0
    while i < len(args):
        if args[i].startswith("--"):
            opts[args[i][2:]] = args[i + 1]
            i += 2
        else:
            pos.append(args[i])
            i += 1
    out = pos[-1]
    clear_rows, clear_printed = read(pos[0])
    clear = summarise(clear_rows)
    print("clear rows", len(clear_rows), "sum", clear["total"], "printed", clear_printed)
    if clear_printed is None or clear["total"] != clear_printed:
        sys.exit("clear vacancy rows do not add up to MCC's printed total — not written")
    result = {
        "year": int(opts.get("year", 0)),
        "round": opts.get("round", ""),
        "on": opts.get("on", ""),
        "clear_url": opts.get("clear-url", ""),
        "clear": clear,
    }
    if len(pos) == 3:
        v_rows, v_printed = read(pos[1])
        virtual = summarise(v_rows)
        print("virtual rows", len(v_rows), "sum", virtual["total"], "printed", v_printed)
        if v_printed is None or virtual["total"] != v_printed:
            sys.exit("virtual vacancy rows do not add up to MCC's printed total — not written")
        result["virtual_url"] = opts.get("virtual-url", "")
        result["virtual"] = {k: virtual[k] for k in ("total", "colleges", "pwd", "quotas", "categories")}
        result["virtual"]["branches"] = {b["code"]: b["seats"] for b in virtual["branches"]}
    with open(out, "w", encoding="utf-8") as f:
        json.dump(result, f, ensure_ascii=False, indent=1)
    print("written", out)


if __name__ == "__main__":
    main()
