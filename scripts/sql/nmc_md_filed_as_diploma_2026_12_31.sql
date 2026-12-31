-- NMC files "M.D. Respiratory Medicine" under the type Diploma at 187 colleges (953 seats). The course's name decides
-- (lib/nmcSync.ts does the same at every sync). Undo: set course_type = 'Diploma' again for these 187 rows, or run a sync
-- of an older release.
BEGIN;
SELECT course_type, count(*), sum(approved_seat) FROM nmc_courses WHERE course_type IN ('MD','MS','Diploma') GROUP BY 1 ORDER BY 1;
UPDATE nmc_courses SET course_type = CASE WHEN course_name ~* '^M\.\s?D\.' THEN 'MD' ELSE 'MS' END
 WHERE course_type = 'Diploma' AND course_name ~* '^M\.\s?[DS]\.';
SELECT course_type, count(*), sum(approved_seat) FROM nmc_courses WHERE course_type IN ('MD','MS','Diploma') GROUP BY 1 ORDER BY 1;
COMMIT;
