"""
Count MCC's NEET PG round vacancy lists (clear and virtual) into the group counts the site shows, by hand.

    python scripts/mcc/vacancy_summary.py <clear.pdf> <virtual.pdf> <out.json> --round "Round 3" --year 2026 \
        --clear-url <url> --virtual-url <url> --on 2027-01-02

Since 2 Jan 2027 the mcc-worker does this by itself the day MCC posts a list (table mcc_vacancy_lists, lib/mccVacancy.ts),
with the same functions: they live in deploy/oracle/mcc-worker/worker.py. This script makes src/data/mccVacancy2026Round3.json,
what the page shows when the database has no newer pair.

Counts only — by branch, quota, state and category. No college is named. Refuses to write unless the rows of each list add
up to the total MCC prints at its foot.
"""

import json
import os
import sys
from concurrent.futures import ThreadPoolExecutor

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "deploy", "oracle", "mcc-worker"))
from worker import count_vacancy, read_vacancy  # noqa: E402


def counted(path, label):
    rows, printed = read_vacancy(path, processes=max(1, min(5, ((os.cpu_count() or 2) - 2) // 2)))
    c = count_vacancy(rows)
    print(label, "rows", len(rows), "sum", c["total"], "printed", printed, flush=True)
    if printed is None or c["total"] != printed:
        raise SystemExit(f"{label} vacancy rows do not add up to MCC's printed total — not written")
    return c


def main():
    args, opts, pos = sys.argv[1:], {}, []
    while args:
        a = args.pop(0)
        if a.startswith("--"):
            opts[a[2:]] = args.pop(0)
        else:
            pos.append(a)
    clear_pdf, virtual_pdf, out = pos
    with ThreadPoolExecutor(2) as both:  # the two lists side by side, each in its own processes
        clear, virtual = both.map(counted, (clear_pdf, virtual_pdf), ("clear", "virtual"))
    result = {
        "year": int(opts["year"]),
        "round": opts["round"],
        "on": opts["on"],
        "clear_url": opts["clear-url"],
        "clear": clear,
        "virtual_url": opts["virtual-url"],
        "virtual": {**{k: virtual[k] for k in ("total", "colleges", "quotas", "categories")}, "branches": {b["code"]: b["seats"] for b in virtual["branches"]}},
    }
    with open(out, "w", encoding="utf-8", newline="\n") as f:
        json.dump(result, f, ensure_ascii=False, indent=1)
        f.write("\n")
    print("written", out)


if __name__ == "__main__":
    main()
