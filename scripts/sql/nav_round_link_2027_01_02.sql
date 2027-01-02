-- The running NEET PG round in the header menu and the footer, on every page (2027-01-02). Apply only AFTER the release
-- that fills {round_page}, {round} and {year} (lib/roundNav.ts); before it the link would print the braces.
BEGIN;
INSERT INTO nav_items (menu, label, url, parent_id, display_order, is_active, description)
SELECT 'header', 'NEET PG {round} Result {year}', '{round_page}', 83, -1, true, 'Date, seat allotment and cut off'
 WHERE NOT EXISTS (SELECT 1 FROM nav_items WHERE menu = 'header' AND url = '{round_page}');
INSERT INTO nav_items (menu, label, url, parent_id, display_order, is_active, description)
SELECT 'footer_explore', 'NEET PG {round} Result {year}', '{round_page}', 88, 3, true, NULL
 WHERE NOT EXISTS (SELECT 1 FROM nav_items WHERE menu = 'footer_explore' AND url = '{round_page}');
SELECT id, menu, label, url, parent_id, display_order FROM nav_items WHERE url = '{round_page}';
COMMIT;
