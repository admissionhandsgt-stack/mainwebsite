-- NMC changed the last part of five college codes in December 2026 (OD/010/P/3 → OD/010/P/2: the management digit). The
-- pairs a person had made stayed on the old code, so the register's row was unmatched, or matched by name to another
-- hospital (IMS & SUM Hospital's 254 MD/MS seats stood on SUM Ultimate Medicare's page). lib/nmcSync.ts now moves such
-- pairs at every sync; this is the same step for the data already read. Safe to run twice.
BEGIN;
CREATE TEMP TABLE moved ON COMMIT DROP AS
SELECT m.id, c.code AS new_code
  FROM nmc_institutes m
  JOIN (SELECT MIN(college_code) AS code, regexp_replace(college_code, '/[^/]*$', '') AS pre
          FROM nmc_courses GROUP BY 2 HAVING COUNT(DISTINCT college_code) = 1) c
    ON c.pre = regexp_replace(m.college_code, '/[^/]*$', '')
 WHERE m.method <> 'auto' AND NOT EXISTS (SELECT 1 FROM nmc_courses n WHERE n.college_code = m.college_code);
UPDATE nmc_institutes m SET college_code = v.new_code, updated_at = now() FROM moved v WHERE v.id = m.id;
-- An automatic pair gives way to a person's at the same college and level.
DELETE FROM nmc_institutes a USING institutes ia
 WHERE a.method = 'auto' AND ia.id = a.institute_id
   AND EXISTS (SELECT 1 FROM nmc_institutes b JOIN institutes ib ON ib.id = b.institute_id
                WHERE b.method = 'admin' AND b.college_code = a.college_code AND ib.level = ia.level);
SELECT m.college_code, m.method, i.level, i.name FROM nmc_institutes m LEFT JOIN institutes i ON i.id = m.institute_id
 WHERE m.college_code ~ '^(KA/025|MH/020|OD/009|OD/010|TN/005)/' ORDER BY 1, 3;
COMMIT;
