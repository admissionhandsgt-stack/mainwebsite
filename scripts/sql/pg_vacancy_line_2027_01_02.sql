-- The cut-off page's list of updates: MCC's Round 3 vacancy lists of 2 Jan 2027. The release that shows them carried the
-- figures itself, so the site had nothing newer to announce; later lists add their own line (lib/mccVacancy.ts). Re-runnable.
UPDATE site_settings SET value =
  '2027-01-02 | MCC''s new Round 3 vacancy lists: 11,313 clear vacancies (10,382 on 30 Nov) and 20,356 virtual vacancies (21,095 on 30 Nov). | https://cdnbbsr.s3waas.gov.in/s3e0f7a4d0ef9b84b83b693bbf3feb8e6e/uploads/2027/01/202701021005105249.pdf' || E'\n' || value, updated_at = now()
 WHERE key = 'page.pg_cut_reduction.latest_lines' AND position('202701021005105249' IN value) = 0;
-- The admin's answer to "how many seats are vacant" had November's figures typed in: live ones now.
UPDATE site_settings SET value = replace(replace(value, '30 Nov 2026 have 10,382', '{vac_on} have {vac_clear}'), 'and 21,095 on', 'and {vac_virtual} on')), updated_at = now()
 WHERE key = 'page.pg_cut_reduction.faq_vacant_a' AND value LIKE '%10,382%';
SELECT left(value, 160) FROM site_settings WHERE key = 'page.pg_cut_reduction.faq_vacant_a';
SELECT left(value, 420) FROM site_settings WHERE key = 'page.pg_cut_reduction.latest_lines';
