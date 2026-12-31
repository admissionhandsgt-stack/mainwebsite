-- AFTER the release that carries the "_low" wording (2026-12-31): the lines typed by hand for the hour before it go back
-- to their token versions, the Round 3 row and the alerts bar say what is true tonight, and the updates list explains
-- NBEMS's notice. NBEMS's notice names no round and gives no counselling date; MCC has posted no new Round 3 dates.
BEGIN;
UPDATE site_settings SET updated_at = now(), value = '{notice_by} has posted “{notice_title}” ({notice_date}). It is linked below, beside the cut off declared with the result.'
 WHERE key = 'page.pg_cut_reduction.subtitle_out' AND value LIKE '%(226 marks)%';
UPDATE site_settings SET updated_at = now(), value = 'Yes, by the notice below ({notice_by}, {notice_date}). Read the notice itself for the revised scores and the round it applies to.'
 WHERE key = 'page.pg_cut_reduction.status_out' AND value LIKE '%from {gen} to 226 marks%';
UPDATE site_settings SET updated_at = now(), value = '{notice_by} has posted “{notice_title}” ({notice_date}). The notice is linked on this page; it gives the revised scores and the round they apply to.'
 WHERE key = 'page.pg_cut_reduction.faq_will_out_a' AND value LIKE '%226 marks for General/EWS%';
UPDATE site_settings SET updated_at = now(),
       value = $t$2026-12-31 | NBEMS lowered the NEET PG 2026 qualifying percentile by 10 in every category, on the Health Ministry's letter of 30 Dec: General/EWS 226 marks, General PwBD 209, SC/ST/OBC including their PwBD 191, out of 720. No change in ranks. It gives no Round 3 date. | https://natboard.edu.in/viewNotice.php?NBE=QjFpWFptS3NkL0ZYRDFHVXVDeUtQdz09
2026-12-31 | MCC said, before NBEMS's notice came out, that it was awaiting the revised result from NBEMS for Round 3 of PG Counselling 2026. | https://mcc.nic.in/mcc-is-awaiting-for-revised-result-from-nbems-for-round-3-of-pg-counselling-2026/$t$
             || substr(value, strpos(value, E'\n'))
 WHERE key = 'page.pg_cut_reduction.latest_lines' AND value LIKE '2026-12-31 | MCC says it is awaiting%';
UPDATE site_settings SET updated_at = now(), value = replace(value, 'citing unnamed sources. No decision is announced.', 'citing unnamed sources. No decision had been announced then.')
 WHERE key = 'page.pg_cut_reduction.latest_lines';
-- Round 3 and the stray row of MCC's schedule (Admin → Content → pg_schedule)
UPDATE content_blocks SET updated_at = now(), data = data
       || jsonb_build_object(
            'aiq', 'MCC has posted no choice filling last date or result date yet; NBEMS revised the qualifying cut off on 31 Dec',
            'resumed', 'NBEMS published the revised NEET PG 2026 cut off on 31 Dec; MCC has posted no new Round 3 dates yet')
 WHERE id = 199 AND data->>'resumed' LIKE '%awaiting the revised result from NBEMS for Round 3; no new dates are posted%';
UPDATE live_alerts SET title = 'NEET PG 2026 cut off reduced: General/EWS 226, General PwBD 209, SC/ST/OBC 191. Check if you are eligible'
 WHERE id = 356 AND title = 'NEET PG 2026 Cut Off Reduction: latest status & your eligibility plan';
COMMIT;
SELECT left(value, 330) FROM site_settings WHERE key = 'page.pg_cut_reduction.latest_lines';
SELECT data->>'aiq', data->>'resumed' FROM content_blocks WHERE id = 199;
SELECT title FROM live_alerts WHERE id = 356;
