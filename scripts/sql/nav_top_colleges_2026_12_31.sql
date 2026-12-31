-- "Top Medical Colleges" in the header menus and the footer (2026-12-31).
-- Apply only AFTER the release that renders /top-medical-colleges. Safe to run again.
BEGIN;
INSERT INTO nav_items (menu, label, url, parent_id, display_order, is_active, opens_new_tab, description)
SELECT v.menu, v.label, v.url, v.parent_id, v.display_order, true, false, v.description
FROM (VALUES
  ('header', 'Top Medical Colleges', '/top-medical-colleges', 2, 0, 'Best colleges by state, government and private'),
  ('header', 'Top MD/MS Colleges', '/top-medical-colleges#branches', 82, 0, 'Best colleges by branch and state'),
  ('footer_explore', 'Top Medical Colleges', '/top-medical-colleges', 87, 0, NULL)
) AS v(menu, label, url, parent_id, display_order, description)
WHERE NOT EXISTS (SELECT 1 FROM nav_items n WHERE n.menu = v.menu AND n.url = v.url);
COMMIT;
SELECT id, menu, label, url, parent_id, display_order FROM nav_items WHERE url LIKE '/top-medical-colleges%';
