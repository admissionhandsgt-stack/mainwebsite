-- NBEMS's notice of 31-12-2026, "Revised cut-off scores for NEET-PG 2026 after lowering of qualifying percentiles"
-- (MoHFW letter U-110011/02/2026-MEC, FTS 8436819, of 30.12.2026), read from natboard.edu.in itself:
--   General/EWS 50th (262) -> 40th (226) · General PwBD 45th (244) -> 35th (209) · SC/ST/OBC incl. PwBD 40th (226) -> 30th (191), of 720.
-- Fills the admin's "lowered qualifying marks" fields (only where the team has typed nothing), so the tables and the
-- eligibility checks use them at once; the release that follows carries the wording.
BEGIN;
UPDATE site_settings s SET value = v.value, updated_at = now()
  FROM (VALUES
    ('page.pg_qualifying_lowered.gen', '226'), ('page.pg_qualifying_lowered.gen_pct', '40th'),
    ('page.pg_qualifying_lowered.pwd', '209'), ('page.pg_qualifying_lowered.pwd_pct', '35th'),
    ('page.pg_qualifying_lowered.res', '191'), ('page.pg_qualifying_lowered.res_pct', '30th'),
    ('page.pg_qualifying_lowered.date', '2026-12-31'),
    ('page.pg_qualifying_lowered.source', 'https://natboard.edu.in/viewNotice.php?NBE=QjFpWFptS3NkL0ZYRDFHVXVDeUtQdz09'),
    ('page.pg_qualifying_lowered.title', 'Revised cut-off scores for NEET-PG 2026 after lowering of qualifying percentiles')
  ) AS v(key, value)
 WHERE s.key = v.key AND coalesce(s.value, '') = '';
-- Until the release: the two lines at the top of the page say the marks themselves.
UPDATE site_settings SET updated_at = now(), value = $t$Yes. NBEMS lowered the NEET PG {year} qualifying percentile by 10 for every category on {notice_date}: General/EWS to the 40th percentile (226 marks), General PwBD to the 35th (209) and SC/ST/OBC including their PwBD to the 30th (191), out of {out_of}. The ranks published with the result do not change.$t$
 WHERE key = 'page.pg_cut_reduction.subtitle_out' AND value LIKE '%It is linked below, beside the cut off declared%';
UPDATE site_settings SET updated_at = now(), value = $t$Yes, by the notice below ({notice_by}, {notice_date}), for the {session} session: General/EWS from {gen} to 226 marks, General PwBD from {pwd} to 209, SC/ST/OBC including their PwBD from {res} to 191, out of {out_of}. The notice gives no Round 3 date; it asks candidates to follow MCC's website.$t$
 WHERE key = 'page.pg_cut_reduction.status_out' AND value LIKE '%Read the notice itself%';
UPDATE site_settings SET updated_at = now(), value = $t$Yes. {notice_by}'s notice of {notice_date} lowers it by 10 percentile for every category: 226 marks for General/EWS (from {gen}), 209 for General PwBD (from {pwd}) and 191 for SC/ST/OBC including their PwBD (from {res}), out of {out_of}. The ranks do not change.$t$
 WHERE key = 'page.pg_cut_reduction.faq_will_out_a' AND value LIKE '%it gives the revised scores and the round they apply to%';
UPDATE site_settings SET updated_at = now(), value = replace(value, ' For NEET PG {year} no reduction notice is listed yet.', '')
 WHERE key = 'page.pg_cut_reduction.faq_zero_a';
COMMIT;
SELECT key || ' = ' || left(value, 90) FROM site_settings WHERE key LIKE 'page.pg_qualifying_lowered%' ORDER BY key;
