-- Six MBBS colleges permitted in 2026 were in UP's and Bihar's 2026-27 fee orders and had a page of ours, but NMC's own entry for
-- each was linked to no page (the names differ: "PRASAD IMS, UNNAO" / "Prasad Medical College & Hospital, Unnao"), so a list built
-- on NMC's register named them twice — once without a page, once without seats. Matched by hand: same name and town.
BEGIN;
CREATE TEMP TABLE m(code text, slug text) ON COMMIT DROP;
INSERT INTO m VALUES
  ('UP/087/P/3', 'fulan-singh-medical-college-fs-university-ug'),
  ('UP/088/P/4', 'sardar-patel-institute-of-medical-education-health-sciences-ug'),
  ('UP/090/P/4', 'prasad-ims-unnao-ug'),
  ('UP/091/P/4', 'radha-govind-ims-meerut-ug'),
  ('BR/025/P/3', 'buddha-hospital-research-institute-ug'),
  ('BR/026/P/3', 'shrinivas-g-educational-research-institute-of-medical-sciences-ug');
DELETE FROM nmc_institutes n USING m WHERE n.college_code = m.code AND n.institute_id IS NULL;
INSERT INTO nmc_institutes (college_code, institute_id, method, score, level)
SELECT m.code, i.id, 'admin', 1, 'ug' FROM m JOIN institutes i ON i.slug = m.slug
 WHERE NOT EXISTS (SELECT 1 FROM nmc_institutes n WHERE n.college_code = m.code AND n.institute_id = i.id);
UPDATE institutes SET name = 'Prasad Medical College & Hospital, Unnao' WHERE slug = 'prasad-ims-unnao-ug' AND name = 'PRASAD IMS, UNNAO';
UPDATE institutes SET name = 'Radha Govind Institute of Medical Sciences, Meerut' WHERE slug = 'radha-govind-ims-meerut-ug' AND name = 'RADHA GOVIND IMS, MEERUT';
SELECT n.college_code, n.method, i.slug, i.name FROM nmc_institutes n JOIN m ON m.code = n.college_code JOIN institutes i ON i.id = n.institute_id;
COMMIT;
