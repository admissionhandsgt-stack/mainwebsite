-- Search description of /neet-pg-cut-off-reduction while the percentile proposal is under consideration (after release
-- 20261230-074408, which reads the field). Empty it when a decision comes.
INSERT INTO site_settings (key, value, value_type, group_name, label, display_order)
SELECT 'page.pg_cut_reduction.seo_description_denied',
       'No revised cut off for NEET PG {year} yet. PTI (25 Dec): a lower percentile is under consideration, Round 3 on hold. Now {gen}/{out_of} General, {res} SC/ST/OBC.',
       value_type, group_name,
       'Search description while no reduction is decided, up to 160 characters (empty = written from the notices) — {year}, {gen}, {res}, {out_of}', display_order
  FROM site_settings WHERE key = 'page.pg_cut_reduction.subtitle_denied'
ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now();
