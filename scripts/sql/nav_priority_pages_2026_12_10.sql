-- Menu rows for pages that had no sitewide link (2026-12-10, the whole-site review): the cut off reduction page (the
-- site's most-searched page in December: 46,600 impressions in 28 days, linked only from the alerts bar), the qualifying
-- marks page, the fee PDFs, the Noida & Delhi counsellor page and "how we check data". Each is added only if no menu row
-- points at it yet, so a re-run adds nothing. "NEET PG Statistics" moves to "Colleges & seats" so no column passes
-- eight links. Undo: DELETE the five rows by url; UPDATE nav_items SET parent_id = 83, display_order = 6 WHERE id = 99.
BEGIN;
-- Cutoff & results (83): Round Results, Cut Off Reduction, NEET PG Cutoff, Qualifying Marks, then the rest.
UPDATE nav_items SET display_order = display_order + 2 WHERE parent_id = 83 AND display_order >= 2
   AND NOT EXISTS (SELECT 1 FROM nav_items WHERE url = '/neet-pg-qualifying-marks');
UPDATE nav_items SET display_order = 2 WHERE id = 55 AND parent_id = 83
   AND NOT EXISTS (SELECT 1 FROM nav_items WHERE url = '/neet-pg-cut-off-reduction');
INSERT INTO nav_items (menu, parent_id, label, url, description, display_order, is_active)
SELECT 'header', 83, 'Cut Off Reduction 2026', '/neet-pg-cut-off-reduction', 'Latest on the qualifying percentile', 1, true
 WHERE NOT EXISTS (SELECT 1 FROM nav_items WHERE url = '/neet-pg-cut-off-reduction');
INSERT INTO nav_items (menu, parent_id, label, url, description, display_order, is_active)
SELECT 'header', 83, 'Qualifying Marks 2026', '/neet-pg-qualifying-marks', 'Category-wise marks and eligibility', 3, true
 WHERE NOT EXISTS (SELECT 1 FROM nav_items WHERE url = '/neet-pg-qualifying-marks');
-- Statistics sits with the seat pages.
UPDATE nav_items SET parent_id = 82, display_order = 6 WHERE id = 99 AND parent_id = 83;
-- Fees, stipend & bond (84)
INSERT INTO nav_items (menu, parent_id, label, url, description, display_order, is_active)
SELECT 'header', 84, 'Fee & Stipend PDFs', '/neet-pg-fees-pdf', 'State-wise PDF on WhatsApp', 5, true
 WHERE NOT EXISTS (SELECT 1 FROM nav_items WHERE url = '/neet-pg-fees-pdf');
-- Know Us (13): Expert Counselling, Counsellor in Noida & Delhi, Services, Our Team, Videos, How We Check Data, Contact.
UPDATE nav_items SET display_order = display_order + 1 WHERE parent_id = 13 AND display_order >= 1
   AND NOT EXISTS (SELECT 1 FROM nav_items WHERE url = '/neet-pg-counsellor-noida-delhi');
INSERT INTO nav_items (menu, parent_id, label, url, description, display_order, is_active)
SELECT 'header', 13, 'Counsellor in Noida & Delhi', '/neet-pg-counsellor-noida-delhi', 'Meet a NEET PG counsellor at our Noida office', 1, true
 WHERE NOT EXISTS (SELECT 1 FROM nav_items WHERE url = '/neet-pg-counsellor-noida-delhi');
UPDATE nav_items SET display_order = 7 WHERE id = 86 AND parent_id = 13
   AND NOT EXISTS (SELECT 1 FROM nav_items WHERE url = '/how-we-check-data');
INSERT INTO nav_items (menu, parent_id, label, url, description, display_order, is_active)
SELECT 'header', 13, 'How We Check Data', '/how-we-check-data', 'Our sources, checks and corrections', 6, true
 WHERE NOT EXISTS (SELECT 1 FROM nav_items WHERE url = '/how-we-check-data');
COMMIT;
