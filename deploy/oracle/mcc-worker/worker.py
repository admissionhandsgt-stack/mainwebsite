"""MCC round-result worker (2026-10-20).

Watches MCC's NEET PG counselling page and turns a round's result PDF into a page on the site within
minutes of MCC publishing it — the owner's request: "page automatic ban jaye… result aa jayega wahan
fetch karta rahe… har 2-2 min… turant banade".

  - Every 2 minutes inside a round's result window, every 30 otherwise. The windows come from the
    admin's own schedule (content_blocks, collection pg_schedule: "12 – 24 Oct" → around 24 Oct),
    so MCC's revised dates move the windows without a deploy.
  - A result PDF is recorded in mcc_round_results at once and the app told ("detected"), so the page
    shows "the result is out" with MCC's own link while the PDF is still being read.
  - The PDF is parsed with pdfplumber's table reader — the method the PG data session used for the
    2024 and 2025 results (D:/Gulshan/PG/Website/extracted-data/_scripts/parse_allotments.py) — in
    four processes, into mcc_allotments_staging; then the app ("ingest") maps courses and colleges,
    replaces the round in mcc_allotments, refreshes the pages, alerts the team and pings IndexNow.
  - MCC's round schedules and vacancy lists the same way (2027-01-02): the tables of a schedule PDF go to the app, which
    checks them and changes the round's dates; a vacancy list is counted here and goes in only if its rows add up to the
    total MCC prints.
  - A provisional result is replaced when MCC posts the final one. A PDF that yields too few rows is
    not a result (a notice about one) and is marked parse_failed, never published as one.

Run in the compose project as service `mcc-worker`. For testing on a dev machine:
  python -P worker.py --parse <file.pdf>               # parse only, print counts, touch nothing
  python -P worker.py --once                           # one check against MCC, with the database
  python -P worker.py --parse-added <file.pdf>         # read a "newly added seats" PDF, print counts, touch nothing
  python -P worker.py --parse-vacancy <file.pdf>       # count a vacancy list, touch nothing
  python -P worker.py --titles                         # what the lists on MCC's pages now are taken for, touch nothing
"""

import datetime as dt
import html as htmllib
import json
import os
import re
import sys
import tempfile
import time
import traceback
from collections import defaultdict
from concurrent.futures import ProcessPoolExecutor
from urllib.parse import urljoin, urlparse

import pdfplumber

# Neither client is needed for `--parse` on a dev machine.
try:
    import psycopg
except ImportError:  # pragma: no cover
    psycopg = None
try:
    import requests
except ImportError:  # pragma: no cover
    requests = None

# MCC's PG page shows the newest few notices per box; the two full lists behind its "View More"
# links hold the rest, so a result is not missed when other notices push it off the front page.
PAGES = [
    "https://mcc.nic.in/pg-medical-counselling/",
    "https://mcc.nic.in/current-events-pg/",
    "https://mcc.nic.in/news-events-pg/",
]
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/129.0 Safari/537.36"
HOT_EVERY = 120
COLD_EVERY = 900
# A schedule or a vacancy list older than this is history: the pages have had it, or a newer one stands.
RECENT_DAYS = 10
PROCESSES = int(os.environ.get("MCC_PARSE_PROCESSES", "4"))
MIN_ROWS = {"Round 1": 2000, "Round 2": 1000, "Round 3": 1000, "Stray Vacancy Round": 200, "Special Stray Vacancy Round": 100}
IST = dt.timezone(dt.timedelta(hours=5, minutes=30))
MONTHS = {m: i for i, m in enumerate(["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"], 1)}


# ------------------------------------------------------------------ the PDF

def clean(s):
    return re.sub(r"\s+", " ", re.sub(r"-\n", "-", s or "")).strip()


def _front_matter(path):
    """MCC prints its quota and category abbreviations on the first page(s), and the table's header —
    which says where Rank sits — only once, at its start. Round 1 has a serial-number column before
    Rank; a later round's table does not (Rank is the first cell), so the position is read, never assumed."""
    abbr, rank_idx = {}, None
    with pdfplumber.open(path) as pdf:
        for page in pdf.pages[:4]:
            for t in page.extract_tables():
                for raw in t:
                    cells = [clean(c) for c in raw if c is not None]
                    if len(cells) == 2 and cells[0] and cells[0] != "Abbrevation":
                        abbr[cells[0]] = cells[1]
                    elif rank_idx is None and "Rank" in cells:
                        rank_idx = cells.index("Rank")
            page.close()
            if rank_idx is not None:
                break
    return abbr, rank_idx


def _parse_pages(args):
    """Rows from pages [start, end). Same reading as the PG session's parser: the header row names
    the Rank column; after it a single-round table has six cells (quota, institute, course, allotted
    category, candidate category, remarks), a later round repeats earlier rounds first and ends with
    seven (… option no., remarks)."""
    path, start, end, abbr, rank_idx = args
    rows = []
    dash = lambda v: "" if v == "-" else v
    with pdfplumber.open(path) as pdf:
        for pno in range(start, end):
            page = pdf.pages[pno]
            for t in page.extract_tables():
                for raw in t:
                    cells = [clean(c) for c in raw if c is not None]
                    if not cells:
                        continue
                    if "Rank" in cells:
                        rank_idx = cells.index("Rank")
                        continue
                    idx = rank_idx
                    if idx is None or len(cells) < 7 or idx >= len(cells) or not cells[idx].isdigit():
                        continue
                    body = cells[idx + 1:]
                    if len(body) == 6:
                        q, inst, course, acat, ccat, rem = body
                        opt = ""
                    elif len(body) >= 7:
                        q, inst, course, acat, ccat, opt, rem = body[-7:]
                    else:
                        continue
                    rows.append((
                        int(cells[idx]),
                        abbr.get(dash(q), dash(q)),
                        dash(inst),
                        dash(course),
                        abbr.get(dash(acat), dash(acat)),
                        dash(ccat),
                        dash(opt),
                        rem,
                        pno + 1,
                    ))
            page.close()
    return rows


def parse_pdf(path, processes=PROCESSES):
    with pdfplumber.open(path) as pdf:
        n = len(pdf.pages)
    abbr, rank_idx = _front_matter(path)
    if rank_idx is None:
        raise RuntimeError("no Rank column in the first pages — not a result table")
    step = max(25, -(-n // (processes * 4)))
    chunks = [(path, a, min(n, a + step), abbr, rank_idx) for a in range(0, n, step)]
    rows = []
    if processes > 1:
        with ProcessPoolExecutor(max_workers=processes) as pool:
            for part in pool.map(_parse_pages, chunks):
                rows.extend(part)
    else:
        for c in chunks:
            rows.extend(_parse_pages(c))
    return n, rows


# ------------------------------------------------------------------ MCC's page

ROUND_RE = re.compile(r"round\s*[-–:]?\s*(1|2|3|i{1,3}|one|two|three)\b", re.I)
WORDS = {"1": 1, "i": 1, "one": 1, "2": 2, "ii": 2, "two": 2, "3": 3, "iii": 3, "three": 3}
# Read against MCC's archive of 2021–2025 titles: "Final Result of Round 1 for PG Counselling 2025",
# "Provisional Allotment Result Round 1 of PG Counselling 2024", "Final Result for Round-III of NEET
# PG Counselling 2025" are results; "Notice for Final Result for Round-III…" is a notice about one.
NOT_A_RESULT = re.compile(r"schedule|seat\s*matrix|corrigendum|notice|mock|choice|registration|guideline|vacancy\s*position|retain|reporting|fee|refund|bulletin|delay", re.I)
YEAR_RE = re.compile(r"\b(20\d\d)\b")
# "… Round 3 dated 01.01.2027": the day of the notice, not the year of the counselling.
DATED_RE = re.compile(r"\b\d{1,2}\s*[./-]\s*\d{1,2}\s*[./-]\s*20\d\d\b|\b\d{1,2}(?:st|nd|rd|th)?\s+[a-z]{3,9}\.?,?\s+20\d\d\b", re.I)


def classify(title):
    """'Round 1' / 'Stray Vacancy Round' / … and 'provisional' / 'final' / 'result', or None."""
    t = title.lower()
    if "result" not in t or NOT_A_RESULT.search(title):
        return None
    # A dental result (MCC runs MDS separately) is not ours, unless the title names PG medical too.
    if re.search(r"\bmds\b", t) and not re.search(r"\bmd\b|md\s*/\s*ms|md\s+ms|\bpg\b", t):
        return None
    if "stray" in t:
        rnd = "Special Stray Vacancy Round" if "special" in t else "Stray Vacancy Round"
    else:
        m = ROUND_RE.search(title)
        if not m:
            return None
        rnd = f"Round {WORDS[m.group(1).lower()]}"
    kind = "final" if "final" in t else "provisional" if "provisional" in t else "result"
    return rnd, kind


def fetch_links():
    """(title, url) of every link on MCC's PG pages, newest box first. One page failing is fine;
    all of them failing is an error (MCC down, or blocking us) and is raised."""
    out, errors = [], []
    for page in PAGES:
        try:
            r = requests.get(page, headers={"user-agent": UA, "accept": "text/html", "accept-language": "en-IN,en;q=0.9"}, timeout=30)
            r.raise_for_status()
        except Exception as e:  # noqa: BLE001
            errors.append(f"{page}: {type(e).__name__}: {e}")
            continue
        for m in re.finditer(r"<a\b[^>]*?href\s*=\s*[\"']([^\"'#]+)[\"'][^>]*>([\s\S]*?)</a>", r.text, re.I):
            href = htmllib.unescape(m.group(1).strip())
            title = re.sub(r"\s+", " ", htmllib.unescape(re.sub(r"<[^>]+>", " ", m.group(2)))).strip()
            if not title or href.lower().startswith(("mailto:", "javascript:", "tel:")):
                continue
            out.append((title, urljoin(page, href)))
    if errors and len(errors) == len(PAGES):
        raise RuntimeError("; ".join(errors))
    return out


def of_year(title, url, year):
    """Is this link part of the `year` counselling? A year in the title must be that year. With none,
    the upload path decides — and the path is the upload date, not the counselling: 2025's round 3
    result sits under /uploads/2026/02/. A counselling runs from about July to the next March. A date in
    the title is no counselling year: "Schedule, Round 3 dated 01.01.2027" is 2026's (missed until 2 Jan 2027)."""
    named = {int(y) for y in YEAR_RE.findall(DATED_RE.sub(" ", title))}
    if named:
        return year in named
    m = re.search(r"/uploads/(20\d\d)/(\d\d)/", url)
    if not m:
        return False
    y, mon = int(m.group(1)), int(m.group(2))
    return (y == year and mon >= 7) or (y == year + 1 and mon <= 6)


def candidates(links, year):
    """Result PDFs of this counselling year, best kind per round (final > result > provisional)."""
    rank = {"final": 3, "result": 2, "provisional": 1}
    best = {}
    for title, url in links:
        c = classify(title)
        if not c or not of_year(title, url, year) or not url.lower().split("?")[0].endswith(".pdf"):
            continue
        rnd, kind = c
        if rnd not in best or rank[kind] > rank[best[rnd][1]]:
            best[rnd] = (title, kind, url)
    return best


# ------------------------------------------------------------- newly added seats

# MCC's notices that add seats between rounds ("NEWLY ADDED SEATS ROUND 2 (MD/MS/DNB) – PG COUNSELLING 2026"). Read on
# their own (2026-11-10; owner: "data dynamic hona chaiye") into mcc_seat_matrix through the app (lib/mccAddedSeats.ts).
ADDED_RE = re.compile(r"(newly\s+added|additional|addition\s+of|added)\s+(pg\s+)?seats?", re.I)
NOT_PG_ADDED = re.compile(r"\bmds\b|super\s*speciality|\bss\b|dm\s*/\s*m\.?\s*ch|\bug\b|mbbs|bds|nursing", re.I)


def added_candidates(links, year):
    """(title, url) of every PG "newly added seats" PDF of this counselling year, once each."""
    out, seen = [], set()
    for title, url in links:
        if not ADDED_RE.search(title) or (NOT_PG_ADDED.search(title) and not re.search(r"md\s*/\s*ms|\bpg\b", title, re.I)):
            continue
        if not url.lower().split("?")[0].endswith(".pdf") or not of_year(title, url, year) or url in seen:
            continue
        seen.add(url)
        out.append((title, url))
    return out


def parse_added(path):
    """Rows (state, type, institute, code, quota, branch, category, seats) and the total MCC prints (the one row with a
    seat count and no category), read with pdfplumber's table reader."""
    rows, printed, last_state = [], None, ""
    with pdfplumber.open(path) as pdf:
        for pg in pdf.pages:
            for tb in pg.extract_tables():
                for r in tb:
                    if not r or len(r) < 7:
                        continue
                    c = [clean(x) for x in r]
                    if c[0].lower().startswith("statename") or c[-1].lower().startswith("totalseat"):
                        continue
                    digits = re.sub(r"\D", "", c[6])
                    if not digits:
                        continue
                    n = int(digits)
                    if not c[5]:
                        printed = n
                        continue
                    state = c[0] or last_state
                    last_state = state
                    code = re.search(r"\((\d{6})\)", c[2])
                    rows.append((state, c[1], c[2], code.group(1) if code else None, c[3], c[4], c[5], n))
    return rows, printed


def call_app_added(year, url):
    r = requests.post(
        os.environ.get("MCC_APP_URL", "http://app:8150") + "/api/cron/mcc-results",
        headers={"x-cron-secret": os.environ["CRON_SECRET"], "content-type": "application/json"},
        json={"action": "added-seats", "year": year, "url": url},
        timeout=300,
    )
    return r.status_code, r.text[:500]


def handle_added(conn, year, title, url):
    cur = conn.execute(
        "SELECT status, now() - updated_at < interval '30 minutes' FROM mcc_added_seat_files WHERE url = %s", (url,)
    ).fetchone()
    if cur and cur[0] in ("live", "parse_failed"):
        return
    if cur and cur[0] == "error" and cur[1]:
        return
    conn.execute(
        """INSERT INTO mcc_added_seat_files (url, year, title, status) VALUES (%s, %s, %s, 'parsing')
           ON CONFLICT (url) DO UPDATE SET status = 'parsing', title = EXCLUDED.title, updated_at = now(), error = NULL""",
        (url, year, title),
    )
    conn.commit()
    log(conn, "found", f"{year} added seats: {title} — {url}")
    with tempfile.TemporaryDirectory() as tmp:
        path = os.path.join(tmp, "added.pdf")
        with requests.get(url, headers={"user-agent": UA}, stream=True, timeout=120) as r:
            r.raise_for_status()
            size = 0
            with open(path, "wb") as f:
                for chunk in r.iter_content(1 << 16):
                    size += len(chunk)
                    if size > 80 * 1024 * 1024:
                        raise RuntimeError("PDF over 80 MB")
                    f.write(chunk)
        rows, printed = parse_added(path)
    seats = sum(r[7] for r in rows)
    # Only a PDF whose rows add up to MCC's own printed total goes in; anything else waits for a person.
    if not rows or (printed is not None and seats != printed) or printed is None:
        msg = f"{len(rows)} rows, {seats} seats, MCC's total {printed} — not loaded"
        conn.execute(
            "UPDATE mcc_added_seat_files SET status = 'parse_failed', rows = %s, seats = %s, printed_total = %s, error = %s, updated_at = now() WHERE url = %s",
            (len(rows), seats, printed, msg, url),
        )
        conn.commit()
        log(conn, "error", f"added seats {url}: {msg}")
        return
    with conn.cursor() as c:
        c.execute("DELETE FROM mcc_added_seats_staging WHERE url = %s", (url,))
        with c.copy("COPY mcc_added_seats_staging (url, state, inst_type, institute, code, quota, branch, category, seats) FROM STDIN") as copy:
            for row in rows:
                copy.write_row((url,) + row)
    conn.execute(
        "UPDATE mcc_added_seat_files SET status = 'staged', rows = %s, seats = %s, printed_total = %s, updated_at = now() WHERE url = %s",
        (len(rows), seats, printed, url),
    )
    conn.commit()
    log(conn, "parsed", f"added seats: {len(rows)} rows, {seats} seats = MCC's total")
    code, text = call_app_added(year, url)
    if code != 200:
        raise RuntimeError(f"app added-seats answered {code}: {text}")
    log(conn, "live", f"added seats: {text}")


# ------------------------------------------------------- schedules and vacancy lists (2027-01-02)

MCC_HOSTS = ("cdnbbsr.s3waas.gov.in", "mcc.nic.in")
NOT_PG = re.compile(r"\bmds\b|super\s*speciali|\bss\b|dm\s*/\s*m\.?\s*ch|\bug\b|mbbs|\bbds\b|nursing", re.I)
VACANCY_RE = re.compile(r"\b(clear|virtual)\s+vacanc(?:y|ies)\b.*?\bround\s*[-–:]?\s*(1|2|3|i{1,3})\b", re.I)
CAT = {"OP": "Open", "BC": "OBC", "SC": "SC", "ST": "ST", "EW": "EWS"}


def posted_on(url):
    """The day MCC uploaded a file: the stamp its name starts with, which has to agree with the folder it sits in."""
    m = re.search(r"/uploads/(20\d\d)/(\d\d)/(20\d\d)(\d\d)(\d\d)\d*\.pdf", url, re.I)
    if not m or (m.group(1), m.group(2)) != (m.group(3), m.group(4)):
        return None
    try:
        return dt.date(int(m.group(3)), int(m.group(4)), int(m.group(5)))
    except ValueError:
        return None


def is_recent(url):
    day = posted_on(url)
    today = dt.datetime.now(IST).date()
    return bool(day) and dt.timedelta(0) <= today - day <= dt.timedelta(days=RECENT_DAYS)


def _pg_pdfs(links, year, wanted):
    """(title, url) of this counselling's PG PDFs whose title is `wanted`, once each, oldest first — a later notice has
    the last word. The title is judged before a file counts as seen: MCC links each file twice, by title and by "View"."""
    out, seen = [], set()
    for title, url in reversed(links):
        if url in seen or not wanted(title) or not url.lower().split("?")[0].endswith(".pdf") or urlparse(url).hostname not in MCC_HOSTS:
            continue
        if (NOT_PG.search(title) and not re.search(r"md\s*/\s*ms", title, re.I)) or not of_year(title, url, year):
            continue
        seen.add(url)
        out.append((title, url))
    return sorted(out, key=lambda x: posted_on(x[1]) or dt.date.min)


def schedule_candidates(links, year):
    return _pg_pdfs(links, year, lambda t: re.search(r"schedule", t, re.I) and not VACANCY_RE.search(t))


def vacancy_candidates(links, year):
    """(title, url, kind, round) of the clear and virtual vacancy lists."""
    found = [(t, u, VACANCY_RE.search(t)) for t, u in _pg_pdfs(links, year, VACANCY_RE.search)]
    return [(t, u, m.group(1).lower(), f"Round {WORDS[m.group(2).lower()]}") for t, u, m in found]


def extract_schedule(path):
    """The PDF's tables, cell by cell (None = part of the cell before it), and its words. The app reads them."""
    tables, text = [], []
    with pdfplumber.open(path) as pdf:
        for page in pdf.pages[:6]:
            for t in page.extract_tables():
                tables.append([[None if c is None else str(c) for c in row] for row in t])
            text.append(page.extract_text() or "")
            page.close()
    return tables, "\n".join(text)


def _vacancy_pages(job):
    path, lo, hi = job
    out = []
    with pdfplumber.open(path) as pdf:
        for i in range(lo, hi):
            page = pdf.pages[i]
            out.extend([clean(c) for c in r] for r in page.extract_table() or [] if r)
            page.close()
    return out


def read_vacancy(path, processes=PROCESSES):
    """Every row of a vacancy list, and the total MCC prints at its foot. A list is 900 pages and more: read in chunks."""
    with pdfplumber.open(path) as pdf:
        n = len(pdf.pages)
    jobs = [(path, i, min(i + 40, n)) for i in range(0, n, 40)]
    if processes > 1 and len(jobs) > 1:
        with ProcessPoolExecutor(max_workers=processes) as pool:
            chunks = list(pool.map(_vacancy_pages, jobs))
    else:
        chunks = [_vacancy_pages(j) for j in jobs]
    rows, printed, header = [], None, None
    for cells in (c for chunk in chunks for c in chunk):
        if cells[0] == "StateName":
            header = cells
        elif header is None or not cells[-1].isdigit():
            continue
        # MCC's own total: a count with nothing else in its row, or only the word "Total" (its lists of 2 Jan 2027).
        elif cells[0].lower() in ("", "total", "grand total") and not any(cells[1:-1]):
            printed = int(cells[-1])
        elif len(cells) == len(header):
            rows.append(dict(zip(header, cells)))
    return rows, printed


def count_vacancy(rows):
    """Seats by branch, quota, state and category. No college is named: a college's vacant seats are counselling work."""
    by_branch = defaultdict(lambda: {"seats": 0, "quotas": defaultdict(int)})
    by_quota, by_state, by_cat = defaultdict(int), defaultdict(int), defaultdict(int)
    colleges = set()
    for r in rows:
        n = int(r["TotalSeats"])
        m = re.search(r"\(([A-Z0-9][A-Z0-9 -]*)\)\s*$", r["Branch"])
        b = by_branch[m.group(1).replace(" ", "") if m else r["Branch"]]
        # "Master of Public Health -" wrapped after its dash: the space behind it is the PDF's, not a typo.
        b["name"] = re.sub(r"\s-(?=\w)", " - ", re.sub(r"\s*\([A-Z0-9][A-Z0-9 -]*\)\s*$", "", r["Branch"]))
        b["seats"] += n
        b["quotas"][r["Quota"]] += n
        by_quota[r["Quota"]] += n
        by_state[r["StateName"]] += n
        cat = r["Category"].split()[0]
        by_cat[CAT.get(cat, cat)] += n
        colleges.add((r["StateName"], r["Institute"][:80]))
    # A branch name that wrapped onto a second line can lose its "(CODE)": fold it into the branch it is the start of.
    coded = lambda k: re.fullmatch(r"[A-Z0-9-]+", k)
    for name in [k for k in by_branch if not coded(k)]:
        home = [k for k, v in by_branch.items() if k != name and coded(k) and v["name"].startswith(name)]
        if len(home) == 1:
            src, dst = by_branch.pop(name), by_branch[home[0]]
            dst["seats"] += src["seats"]
            for q, v in src["quotas"].items():
                dst["quotas"][q] += v
    most = lambda d: dict(sorted(d.items(), key=lambda x: -x[1]))
    return {
        "total": sum(by_quota.values()),
        "colleges": len(colleges),
        "branches": sorted(({"code": k, "name": v["name"], "seats": v["seats"], "quotas": dict(v["quotas"])} for k, v in by_branch.items()), key=lambda x: -x["seats"]),
        "quotas": most(by_quota),
        "states": most(by_state),
        "categories": most(by_cat),
    }


def download(url, path, limit_mb):
    # Only MCC's own hosts: a schedule's address can also come from the app's queue.
    if urlparse(url).scheme != "https" or urlparse(url).hostname not in MCC_HOSTS:
        raise RuntimeError("not a file on MCC's site")
    with requests.get(url, headers={"user-agent": UA}, stream=True, timeout=120) as r:
        r.raise_for_status()
        size = 0
        with open(path, "wb") as f:
            for chunk in r.iter_content(1 << 16):
                size += len(chunk)
                if size > limit_mb * 1024 * 1024:
                    raise RuntimeError(f"PDF over {limit_mb} MB")
                f.write(chunk)


def call_app_file(action, year, url):
    r = requests.post(
        os.environ.get("MCC_APP_URL", "http://app:8150") + "/api/cron/mcc-results",
        headers={"x-cron-secret": os.environ["CRON_SECRET"], "content-type": "application/json"},
        json={"action": action, "year": year, "url": url},
        timeout=300,
    )
    if r.status_code != 200:
        raise RuntimeError(f"app {action} answered {r.status_code}: {r.text[:300]}")
    return r.text[:500]


def handle_schedules(conn, year, links=None):
    """New schedule PDFs on MCC's pages, and the ones the app queued from a notice: their tables to the app."""
    for title, url in schedule_candidates(links or [], year):
        if is_recent(url):
            conn.execute(
                "INSERT INTO mcc_schedule_files (url, year, title, posted_on) VALUES (%s, %s, %s, %s) ON CONFLICT (url) DO NOTHING",
                (url, year, title, posted_on(url)),
            )
    conn.commit()
    todo = conn.execute(
        """SELECT url, title FROM mcc_schedule_files
            WHERE status IN ('detected', 'late') OR (status IN ('error', 'read') AND updated_at < now() - interval '10 minutes')
            ORDER BY posted_on, detected_at LIMIT 10"""
    ).fetchall()
    for url, title in todo:
        try:
            log(conn, "found", f"{year} schedule: {title} — {url}")
            with tempfile.TemporaryDirectory() as tmp:
                path = os.path.join(tmp, "schedule.pdf")
                download(url, path, 40)
                tables, text = extract_schedule(path)
            conn.execute(
                "UPDATE mcc_schedule_files SET status = 'read', tables = %s::jsonb, body = %s, reason = NULL, updated_at = now() WHERE url = %s",
                (json.dumps(tables, ensure_ascii=False).replace("\\u0000", ""), text.replace("\x00", "")[:60000], url),
            )
            conn.commit()
            log(conn, "live", f"schedule: {call_app_file('schedule', year, url)}")
        except Exception as e:  # noqa: BLE001
            conn.rollback()
            conn.execute("UPDATE mcc_schedule_files SET status = 'error', reason = %s, updated_at = now() WHERE url = %s", (f"{type(e).__name__}: {e}"[:1000], url))
            conn.commit()
            log(conn, "error", f"schedule {url}: {type(e).__name__}: {e}")


def handle_vacancy(conn, year, title, url, kind, rnd):
    cur = conn.execute("SELECT status, now() - updated_at < interval '30 minutes' FROM mcc_vacancy_lists WHERE url = %s", (url,)).fetchone()
    if cur and (cur[0] in ("live", "parse_failed") or (cur[0] == "error" and cur[1])):
        return
    conn.execute(
        """INSERT INTO mcc_vacancy_lists (url, year, round, kind, title, posted_on, status) VALUES (%s, %s, %s, %s, %s, %s, 'parsing')
           ON CONFLICT (url) DO UPDATE SET status = 'parsing', title = EXCLUDED.title, updated_at = now(), error = NULL""",
        (url, year, rnd, kind, title, posted_on(url)),
    )
    conn.commit()
    log(conn, "found", f"{year} {rnd} {kind} vacancies: {title} — {url}")
    started = time.time()
    with tempfile.TemporaryDirectory() as tmp:
        path = os.path.join(tmp, "vacancy.pdf")
        download(url, path, 80)
        rows, printed = read_vacancy(path)
    seats = sum(int(r["TotalSeats"]) for r in rows)
    # Only a list whose rows add up to MCC's own printed total goes in; anything else waits for a person.
    ok = bool(rows) and printed is not None and seats == printed and all(r["Category"] and r["Quota"] and r["Branch"] for r in rows)
    msg = None if ok else f"{len(rows)} rows, {seats} seats, MCC's total {printed} — not loaded"
    conn.execute(
        """UPDATE mcc_vacancy_lists SET status = %s, rows = %s, seats = %s, printed_total = %s, summary = %s::jsonb, error = %s, updated_at = now()
            WHERE url = %s""",
        ("staged" if ok else "parse_failed", len(rows), seats, printed, json.dumps(count_vacancy(rows), ensure_ascii=False) if ok else None, msg, url),
    )
    conn.commit()
    log(conn, "parsed" if ok else "error", f"{rnd} {kind} vacancies: {msg or f'{len(rows)} rows, {seats} seats = MCC total, {time.time() - started:.0f}s'}")
    log(conn, "live" if ok else "error", f"{rnd} {kind} vacancies: {call_app_file('vacancy', year, url)}")


# ------------------------------------------------------------------ the database

def log(conn, level, message):
    conn.execute("INSERT INTO mcc_worker_log (level, message) VALUES (%s, %s)", (level, message[:2000]))
    conn.commit()
    print(f"[{dt.datetime.now(IST):%d %b %H:%M:%S}] {level}: {message}", flush=True)


def counselling_year(conn):
    row = conn.execute("SELECT MAX(year) FROM mcc_seat_matrix").fetchone()
    return int(row[0]) if row and row[0] else dt.datetime.now(IST).year


def windows(conn, year):
    """[(round, start, end)] around each round's result date in the admin's schedule."""
    out = []
    names = {"round 1": "Round 1", "round 2": "Round 2", "round 3": "Round 3", "stray vacancy": "Stray Vacancy Round"}
    for title, data in conn.execute("SELECT title, data FROM content_blocks WHERE collection = 'pg_schedule' AND is_active"):
        rnd = names.get((title or "").strip().lower())
        aiq = (data or {}).get("aiq") if isinstance(data, dict) else None
        if not rnd or not aiq:
            continue
        found = re.findall(r"(\d{1,2})\s+([A-Za-z]{3})", aiq)
        if not found:
            continue
        day, mon = found[-1]
        month = MONTHS.get(mon.lower())
        if not month:
            continue
        # A counselling that starts in the autumn ends in the new year: a January date is next year's.
        end = dt.date(year + 1 if month < 7 else year, month, int(day))
        out.append((rnd, end - dt.timedelta(days=2), end + dt.timedelta(days=3)))
    return out


def is_hot(conn, year):
    today = dt.datetime.now(IST).date()
    if any(a <= today <= b for _, a, b in windows(conn, year)):
        return True
    # A provisional result or an unfinished one: the final may come any time in the next few days.
    row = conn.execute(
        """SELECT 1 FROM mcc_round_results
            WHERE year = %s AND (status <> 'live' OR kind <> 'final') AND detected_at > now() - interval '5 days' LIMIT 1""",
        (year,),
    ).fetchone()
    return bool(row)


def call_app(action, year, rnd, **extra):
    r = requests.post(
        os.environ.get("MCC_APP_URL", "http://app:8150") + "/api/cron/mcc-results",
        headers={"x-cron-secret": os.environ["CRON_SECRET"], "content-type": "application/json"},
        json={"action": action, "year": year, "round": rnd, **extra},
        timeout=300,
    )
    return r.status_code, r.text[:500]


def stage(conn, year, rnd, rows):
    with conn.cursor() as c:
        c.execute("DELETE FROM mcc_allotments_staging WHERE year = %s AND round = %s", (year, rnd))
        with c.copy(
            "COPY mcc_allotments_staging (year, round, rank, quota, institute, course, allotted_category, candidate_category, option_no, remarks, pdf_page) FROM STDIN"
        ) as copy:
            for row in rows:
                copy.write_row((year, rnd) + row)
    conn.commit()


def handle(conn, year, rnd, title, kind, url):
    cur = conn.execute(
        "SELECT status, source_url, now() - updated_at < interval '10 minutes' FROM mcc_round_results WHERE year = %s AND round = %s",
        (year, rnd),
    ).fetchone()
    if cur and cur[1] == url and cur[0] in ("live", "parse_failed"):
        return
    if cur and cur[1] == url and cur[0] == "error" and cur[2]:
        return  # failed a moment ago (MCC's server slow on result day): try again in ten minutes, not two
    conn.execute(
        """INSERT INTO mcc_round_results (year, round, kind, status, source_title, source_url)
           VALUES (%s, %s, %s, 'detected', %s, %s)
           ON CONFLICT (year, round) DO UPDATE
              SET kind = EXCLUDED.kind, status = 'detected', source_title = EXCLUDED.source_title,
                  source_url = EXCLUDED.source_url, updated_at = now(), error = NULL""",
        (year, rnd, kind, title, url),
    )
    conn.commit()
    log(conn, "found", f"{year} {rnd} ({kind}): {title} — {url}")
    # Best effort: the page and the team's alert. The app restarting for a deploy at that minute
    # must not hold up reading the PDF — publishing is the call that has to succeed.
    try:
        log(conn, "found", f"app detected -> {call_app('detected', year, rnd)}")
    except Exception as e:  # noqa: BLE001
        log(conn, "error", f"app detected call failed: {type(e).__name__}: {e}")

    conn.execute("UPDATE mcc_round_results SET status = 'parsing', updated_at = now() WHERE year = %s AND round = %s", (year, rnd))
    conn.commit()
    with tempfile.TemporaryDirectory() as tmp:
        path = os.path.join(tmp, "result.pdf")
        with requests.get(url, headers={"user-agent": UA}, stream=True, timeout=120) as r:
            r.raise_for_status()
            size = 0
            with open(path, "wb") as f:
                for chunk in r.iter_content(1 << 16):
                    size += len(chunk)
                    if size > 200 * 1024 * 1024:
                        raise RuntimeError("PDF over 200 MB")
                    f.write(chunk)
        started = time.time()
        pages, rows = parse_pdf(path)
    rows = [r for r in rows if r[2]]  # a candidate with no seat after this round
    took = time.time() - started
    if len(rows) < MIN_ROWS.get(rnd, 100):
        msg = f"{len(rows)} rows from {pages} pages — not read as a result"
        conn.execute("UPDATE mcc_round_results SET status = 'parse_failed', error = %s, updated_at = now() WHERE year = %s AND round = %s", (msg, year, rnd))
        conn.commit()
        log(conn, "error", f"{year} {rnd}: {msg}")
        try:
            log(conn, "error", f"app failed -> {call_app('failed', year, rnd)}")
        except Exception as e:  # noqa: BLE001
            log(conn, "error", f"app failed call failed: {type(e).__name__}: {e}")
        return
    stage(conn, year, rnd, rows)
    log(conn, "parsed", f"{year} {rnd}: {len(rows)} rows from {pages} pages in {took:.0f}s")
    code, text = call_app("ingest", year, rnd)
    if code != 200:
        raise RuntimeError(f"app ingest answered {code}: {text}")
    log(conn, "live", f"{year} {rnd}: {text}")


def check(conn):
    year = counselling_year(conn)
    links = fetch_links()
    found = candidates(links, year)
    for rnd, (title, kind, url) in sorted(found.items()):
        try:
            handle(conn, year, rnd, title, kind, url)
        except Exception as e:  # one round's failure must not stop the others
            # 'error' (a download timing out, MCC's CDN slow on result day) is tried again on the next
            # pass; only a PDF that reads but holds no result is 'parse_failed' for good.
            conn.rollback()
            conn.execute(
                "UPDATE mcc_round_results SET status = 'error', error = %s, updated_at = now() WHERE year = %s AND round = %s",
                (f"{type(e).__name__}: {e}"[:1000], year, rnd),
            )
            conn.commit()
            log(conn, "error", f"{year} {rnd}: {type(e).__name__}: {e}")
    # Seats MCC adds between rounds — apart from the results, so a failure here never touches a result.
    try:
        for title, url in added_candidates(links, year):
            try:
                handle_added(conn, year, title, url)
            except Exception as e:  # noqa: BLE001
                conn.rollback()
                conn.execute(
                    "UPDATE mcc_added_seat_files SET status = 'error', error = %s, updated_at = now() WHERE url = %s",
                    (f"{type(e).__name__}: {e}"[:1000], url),
                )
                conn.commit()
                log(conn, "error", f"added seats {url}: {type(e).__name__}: {e}")
    except Exception as e:  # noqa: BLE001
        conn.rollback()
        log(conn, "error", f"added seats check: {type(e).__name__}: {e}")
    # Round schedules and vacancy lists, each on its own: one that fails leaves the rest alone.
    try:
        handle_schedules(conn, year, links)
    except Exception as e:  # noqa: BLE001
        conn.rollback()
        log(conn, "error", f"schedules check: {type(e).__name__}: {e}")
    for title, url, kind, rnd in vacancy_candidates(links, year):
        if not is_recent(url):
            continue
        try:
            handle_vacancy(conn, year, title, url, kind, rnd)
        except Exception as e:  # noqa: BLE001
            conn.rollback()
            conn.execute("UPDATE mcc_vacancy_lists SET status = 'error', error = %s, updated_at = now() WHERE url = %s", (f"{type(e).__name__}: {e}"[:1000], url))
            conn.commit()
            log(conn, "error", f"vacancies {url}: {type(e).__name__}: {e}")
    return year, len(links), sorted(found)


def main():
    if "--parse" in sys.argv:
        path = sys.argv[sys.argv.index("--parse") + 1]
        t = time.time()
        pages, rows = parse_pdf(path)
        seats = [r for r in rows if r[2]]
        print(f"pages {pages}, rows {len(rows)}, with a seat {len(seats)}, {time.time() - t:.0f}s")
        for r in seats[:3]:
            print(r)
        return
    if "--parse-added" in sys.argv:
        path = sys.argv[sys.argv.index("--parse-added") + 1]
        rows, printed = parse_added(path)
        print(f"rows {len(rows)}, seats {sum(r[7] for r in rows)}, MCC's total {printed}")
        for r in rows[:3]:
            print(r)
        return
    if "--parse-vacancy" in sys.argv:
        t = time.time()
        rows, printed = read_vacancy(sys.argv[sys.argv.index("--parse-vacancy") + 1])
        c = count_vacancy(rows)
        print(f"rows {len(rows)}, seats {c['total']}, MCC's total {printed}, colleges {c['colleges']}, {time.time() - t:.0f}s")
        print({k: c[k] for k in ("quotas", "categories")}, [(b["name"], b["seats"]) for b in c["branches"][:5]])
        return
    if "--titles" in sys.argv:
        year = int(sys.argv[sys.argv.index("--titles") + 1]) if sys.argv[-1].isdigit() else dt.datetime.now(IST).year
        links = fetch_links()
        for rnd, (title, kind, url) in sorted(candidates(links, year).items()):
            print("result  ", rnd, kind, "|", title)
        for title, url in schedule_candidates(links, year):
            print("schedule", "recent" if is_recent(url) else "old   ", posted_on(url), "|", title)
        for title, url, kind, rnd in vacancy_candidates(links, year):
            print("vacancy ", "recent" if is_recent(url) else "old   ", posted_on(url), rnd, kind, "|", title)
        return
    if "--test" in sys.argv:
        # The whole path short of publishing, on a PDF already held: parse, stage, the app's ingest
        # as a dry run (a transaction it rolls back — no page changes, no alert), then unstage.
        #   python worker.py --test <file.pdf> <year> "<round>"
        i = sys.argv.index("--test")
        path, year, rnd = sys.argv[i + 1], int(sys.argv[i + 2]), sys.argv[i + 3]
        t = time.time()
        pages, rows = parse_pdf(path)
        rows = [r for r in rows if r[2]]
        print(f"parsed {len(rows)} rows from {pages} pages in {time.time() - t:.0f}s", flush=True)
        with psycopg.connect(os.environ["DATABASE_URL"]) as conn:
            stage(conn, year, rnd, rows)
            try:
                print("app ingest (dry run) ->", call_app("ingest", year, rnd, dryRun=True), flush=True)
            finally:
                conn.execute("DELETE FROM mcc_allotments_staging WHERE year = %s AND round = %s", (year, rnd))
                conn.commit()
        return
    once = "--once" in sys.argv
    last_quiet = 0.0
    while True:
        hot = False
        try:
            with psycopg.connect(os.environ["DATABASE_URL"]) as conn:
                year = counselling_year(conn)
                hot = is_hot(conn, year)
                if hot or once or time.time() - last_quiet >= COLD_EVERY:
                    if not hot:
                        last_quiet = time.time()
                    try:
                        y, n, rounds = check(conn)
                    except Exception as e:  # MCC down or refusing us: on record, and tried again next beat
                        conn.rollback()
                        log(conn, "error", f"could not read MCC's pages: {type(e).__name__}: {e}")
                    else:
                        # One line per look at MCC: the round pages print "last checked …" from it.
                        log(conn, "check", f"{y}: {n} links on MCC's PG pages, results seen: {', '.join(rounds) or 'none'}; {'result window' if hot else 'quiet'}")
                    conn.execute("DELETE FROM mcc_worker_log WHERE id < (SELECT MAX(id) - 5000 FROM mcc_worker_log)")
                    conn.commit()
                else:
                    # A schedule the app queued from a notice is read within a minute, not at the next look at MCC.
                    handle_schedules(conn, year)
        except Exception:
            traceback.print_exc()
        if once:
            return
        time.sleep(HOT_EVERY if hot else 60)


if __name__ == "__main__":
    main()
