-- The NEET UG cut off links say what the page now leads with: every state's cut off (release with /neet-ug-cutoff/<state>).
-- Undo: UPDATE nav_items SET label = 'NEET UG Cutoff' WHERE url = '/neet-ug-cutoff';
BEGIN;
UPDATE nav_items SET label = 'NEET UG Cut Off by State' WHERE url = '/neet-ug-cutoff' AND label = 'NEET UG Cutoff';
SELECT id, menu, label, url, description FROM nav_items WHERE url = '/neet-ug-cutoff';
COMMIT;
