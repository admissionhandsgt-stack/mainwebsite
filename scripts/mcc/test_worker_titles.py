"""What the mcc-worker takes each of MCC's own titles for (no network, no database): python scripts/mcc/test_worker_titles.py"""
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "deploy", "oracle", "mcc-worker"))
import worker as w  # noqa: E402

U = "https://cdnbbsr.s3waas.gov.in/s3e0f7a4d0ef9b84b83b693bbf3feb8e6e/uploads/"
DATA = [  # title, upload path, what it is for the 2026 counselling
    ("Final Result for Round 3 of NEET PG Counselling dated 09.01.2027", "2027/01/20270109123456.pdf", "result Round 3 final"),
    ("Provisional Result Round 3 PG Counselling 2026", "2027/01/20270108123456.pdf", "result Round 3 provisional"),
    ("Final Result for Round-III of NEET PG Counselling 2025", "2026/02/20260209123456.pdf", ""),
    ("All India PG Counselling Schedule, Round 3 dated 01.01.2027", "2027/01/202701011900662172.pdf", "schedule 2027-01-01"),
    ("AIQ & Sate Schedule for Round 3, PG Counselling 2026 dated 02.01.2027", "2027/01/202701022107088145.pdf", "schedule 2027-01-02"),
    ("Schedule for Round-2 dated 07.11.2026.", "2026/11/20261107776874972.pdf", "schedule 2026-11-07"),
    ("PG All India Quota schedule 2026", "2026/10/202610071411981089.pdf", "schedule 2026-10-07"),
    ("NEET-UG Schedule- 2026 for MBBS AIQ & State Second Stray Round on dated 08.12.2026", "2026/12/20261208336178385.pdf", ""),
    ("Schedule for MDS Counselling 2026", "2026/12/20261208336178385.pdf", ""),
    ("Schedule for PG Counselling 2025 Round 3", "2026/01/20260108336178385.pdf", ""),
    ("CLEAR VACANCY ROUND 3 (MD/ MS/ DNB) – PG COUNSELLING 2026 dated 02.01.2027.pdf", "2027/01/202701021005105249.pdf", "vacancy clear Round 3"),
    ("VIRTUAL VACANCY ROUND 3 (MD/ MS /DNB) – PG COUNSELLING 2026 dated 02.01.2027.pdf", "2027/01/20270102644493794.pdf", "vacancy virtual Round 3"),
    ("UPDATED CLEAR VACANCY ROUND 2 (MD/MS/DNB) – PG COUNSELLING 2026", "2026/11/202611131910898804.pdf", "vacancy clear Round 2"),
    ("Clear vacancy 6th round for BDS/B.Sc (nursing) seats UG 2026", "2026/11/202611171489708965.pdf", ""),
    ("NEWLY ADDED SEATS ROUND 3 (MD/MS/DNB) – PG COUNSELLING 2026", "2026/11/202611301418751421.pdf", "added"),
]
bad = 0
for title, path, want in DATA:
    # As MCC's page has it: the title and a bare "View" link to the same file, on two of its pages.
    link = [(title, U + path), ("View", U + path)] * 2
    got = [f"result {r} {k}" for r, (_, k, _) in w.candidates(link, 2026).items()]
    got += [f"schedule {w.posted_on(u)}" for _, u in w.schedule_candidates(link, 2026)]
    got += [f"vacancy {k} {r}" for _, _, k, r in w.vacancy_candidates(link, 2026)]
    got += ["added" for _ in w.added_candidates(link, 2026)]
    ok = got == ([want] if want else [])
    bad += not ok
    print("ok   " if ok else "FAIL ", title[:80], "" if ok else f"-> {got}, want {want!r}")
elsewhere = [("Schedule Round 3 PG 2026", "https://example.com/uploads/2027/01/20270101123.pdf")]
bad += bool(w.schedule_candidates(elsewhere, 2026))
print(f"{bad} FAILED" if bad else "all passed")
sys.exit(1 if bad else 0)
