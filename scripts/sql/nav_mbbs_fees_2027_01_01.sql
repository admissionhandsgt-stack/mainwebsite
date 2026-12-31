-- "MBBS Fees by State" in the header's MBBS menu and the footer (2027-01-01).
-- Apply only AFTER the release that renders /mbbs-india/fees. Safe to run again.
BEGIN;
INSERT INTO nav_items (menu, label, url, parent_id, display_order, is_active, opens_new_tab, description)
SELECT v.menu, v.label, v.url, v.parent_id, v.display_order, true, false, v.description
FROM (VALUES
  ('header', 'MBBS Fees by State', '/mbbs-india/fees', 2, 1, 'Government, private and deemed, college by college'),
  ('footer_explore', 'MBBS Fees by State', '/mbbs-india/fees', 87, 1, NULL)
) AS v(menu, label, url, parent_id, display_order, description)
WHERE NOT EXISTS (SELECT 1 FROM nav_items n WHERE n.menu = v.menu AND n.url = v.url);
COMMIT;
SELECT id, menu, label, url, parent_id, display_order FROM nav_items WHERE url LIKE '/mbbs-india/fees%';
