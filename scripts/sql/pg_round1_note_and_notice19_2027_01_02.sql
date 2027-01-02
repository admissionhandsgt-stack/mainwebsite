-- 2 Jan 2027. (1) Round 1's "dates may change" note still named MCC's 7 Dec line on resignation (closed since); it printed
-- above Round 3's new dates on the year, choice filling, process and Hinglish pages. Cleared, as on 22 Nov for its first note.
-- (2) MCC Notice No. 19 of 1 Jan 2027 (uploads/2027/01/202701011763134476.pdf, page read) into the cut off page's updates.
-- Backup: D:/Admisson Hands/content_backups/pg_round1_note_before_2027_01_02.json. Re-runnable.
BEGIN;
UPDATE content_blocks SET data = data - ARRAY['revision','revision_url','revision_on'], updated_at = now()
 WHERE id = 197 AND collection = 'pg_schedule' AND data->>'revision_on' = '2026-12-07';
UPDATE site_settings SET value = replace(value, E'\n2027-01-01 | MCC''s Round 3 schedule:',
  E'\n2027-01-01 | MCC Notice No. 19: those who resigned a seat in MCC''s window can take part in Round 3 after a fresh registration and security deposit, and their earlier choices are void. Locked Round 3 choices can be unlocked and filled again. Registration can be reset till 11 AM of 6 Jan 2027. | https://cdnbbsr.s3waas.gov.in/s3e0f7a4d0ef9b84b83b693bbf3feb8e6e/uploads/2027/01/202701011763134476.pdf'
  || E'\n2027-01-01 | MCC''s Round 3 schedule:')
 WHERE key = 'page.pg_cut_reduction.latest_lines' AND value NOT LIKE '%202701011763134476%';
COMMIT;
select data ? 'revision' from content_blocks where id=197;
select split_part(value, E'\n', 2) from site_settings where key='page.pg_cut_reduction.latest_lines';
