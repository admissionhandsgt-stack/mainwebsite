-- MCC's Round 3 dates, into the admin's pg_schedule (2027-01-02). Both PDFs read as pages, not only as text:
--   AIQ / deemed / central schedule, Round-3, dated 01.01.2027 (uploads/2027/01/202701011900662172.pdf):
--     registration 1 Jan – 2 PM of 6 Jan (payment till 5 PM; reset/unlock till 11 AM of 6 Jan), choice filling 2 Jan – 11:30 AM
--     of 7 Jan, locking 5 PM of 6 Jan – 11:30 AM of 7 Jan, processing 7 & 8 Jan, result 9 Jan, reporting 10 – 16 Jan.
--   AIQ & State schedule, Round 3, dated 02.01.2027 (uploads/2027/01/202701022107088145.pdf):
--     AIQ 1 – 9 Jan, joining by 16 Jan; state counselling 9 – 16 Jan, joining by 25 Jan. No stray dates in either.
-- The hold (4 Dec), `resumed` and the "dates may change" note go, as the 20 Dec script says to do when the dates come.
-- Re-runnable. Backup: D:/Admisson Hands/content_backups/pg_schedule_before_round3_dates_2027_01_02.json
BEGIN;
UPDATE content_blocks SET data = (data - ARRAY['hold','hold_url','hold_on','resumed','resumed_url','resumed_on','revision','revision_url','revision_on'])
  || jsonb_build_object(
  'aiq', '1 – 9 Jan',
  'aiq_join_by', '16 Jan',
  'state', '9 – 16 Jan',
  'state_join_by', '25 Jan',
  'registration', '1 – 6 Jan, till 2 PM of 6 Jan (fee payment till 5 PM)',
  'choice_filling', '2 – 7 Jan, till 11:30 AM of 7 Jan',
  'choice_locking', '5 PM of 6 Jan to 11:30 AM of 7 Jan',
  'result', '9 Jan',
  'reporting', '10 – 16 Jan',
  'source', 'MCC''s Round 3 schedule of 1 Jan 2027 and the AIQ & State schedule of 2 Jan 2027',
  'source_url', 'https://cdnbbsr.s3waas.gov.in/s3e0f7a4d0ef9b84b83b693bbf3feb8e6e/uploads/2027/01/202701011900662172.pdf'),
  updated_at = now()
 WHERE collection = 'pg_schedule' AND title = 'Round 3';

UPDATE zyn_notices SET schedule_status = 'applied', schedule_reason = 'applied 2 Jan 2027 by hand, checked against MCC''s PDF'
 WHERE id IN ('86271c14', '8fbf4f25') AND schedule_status = 'held';

UPDATE site_settings SET value =
  'd2 | MCC and state dates for Round 3: All India, deemed and central seats 1 to 9 Jan, joining by 16 Jan; state counselling 9 to 16 Jan, joining by 25 Jan 2027. | https://cdnbbsr.s3waas.gov.in/s3e0f7a4d0ef9b84b83b693bbf3feb8e6e/uploads/2027/01/202701022107088145.pdf' || E'\n' ||
  'd1 | MCC''s Round 3 schedule: registration till 2 PM of 6 Jan (fee payment till 5 PM), choice filling 2 Jan to 11:30 AM of 7 Jan, result 9 Jan, reporting 10 to 16 Jan 2027. | https://cdnbbsr.s3waas.gov.in/s3e0f7a4d0ef9b84b83b693bbf3feb8e6e/uploads/2027/01/202701011900662172.pdf' || E'\n' || value
 WHERE key = 'page.pg_cut_reduction.latest_lines' AND value NOT LIKE '%202701022107088145%';
UPDATE site_settings SET value = regexp_replace(regexp_replace(value, '^d2 ', '2027-01-02 '), E'\nd1 ', E'\n2027-01-01 ')
 WHERE key = 'page.pg_cut_reduction.latest_lines' AND value LIKE 'd2 |%';
COMMIT;
select data::text from content_blocks where id=199;
select left(value, 700) from site_settings where key='page.pg_cut_reduction.latest_lines';
select id, schedule_status from zyn_notices where id in ('86271c14','8fbf4f25');
