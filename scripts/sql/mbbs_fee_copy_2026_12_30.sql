-- MBBS hub: one fee line per kind of seat (2026-12-30). Apply only AFTER the release that renders the new tokens
-- (lib/liveFigures.ts: private_mbbs_state_fee, private_mbbs_mgmt_fee, private_mbbs_nri_fee, deemed_mbbs_nri_fee).
BEGIN;
UPDATE content_blocks SET title = 'Private colleges, state or merit seat', subtitle = '{private_mbbs_state_fee} a year', updated_at = now()
 WHERE id = 87 AND collection = 'mbbs_fees' AND subtitle = '{private_mbbs_fee} a year';
UPDATE content_blocks SET title = 'Private colleges, management seat', subtitle = '{private_mbbs_mgmt_fee} a year', updated_at = now()
 WHERE id = 88 AND collection = 'mbbs_fees' AND subtitle = '{deemed_mbbs_fee} a year';
UPDATE content_blocks SET title = 'Private colleges, NRI seat', subtitle = '{private_mbbs_nri_fee} a year', updated_at = now()
 WHERE id = 89 AND collection = 'mbbs_fees' AND subtitle = 'Set by each college';
INSERT INTO content_blocks (collection, title, subtitle, display_order, is_active)
SELECT v.collection, v.title, v.subtitle, v.o, true
  FROM (VALUES ('mbbs_fees', 'Deemed universities', '{deemed_mbbs_fee} a year', 5),
               ('mbbs_fees', 'Deemed universities, NRI seat', '{deemed_mbbs_nri_fee} a year', 6)) v(collection, title, subtitle, o)
 WHERE NOT EXISTS (SELECT 1 FROM content_blocks b WHERE b.collection = v.collection AND b.title = v.title);
UPDATE content_blocks SET body = $$A government college usually charges {govt_mbbs_fee} a year (median {govt_mbbs_fee_median}). A private college has a different fee for each kind of seat: a state or merit seat is mostly {private_mbbs_state_fee} a year (median {private_mbbs_state_fee_median}), a management seat {private_mbbs_mgmt_fee} (median {private_mbbs_mgmt_fee_median}) and an NRI seat {private_mbbs_nri_fee} (median {private_mbbs_nri_fee_median}). Deemed universities mostly charge {deemed_mbbs_fee} a year (median {deemed_mbbs_fee_median}), and {deemed_mbbs_nri_fee} on an NRI seat. Hostel, deposits and university charges are extra.$$, updated_at = now()
 WHERE id = 104 AND collection = 'mbbs_faqs' AND body ~ '\{private_mbbs_fee\}';
UPDATE site_settings SET value = $$The middle 80% of colleges, one yearly fee per college for each kind of seat. NRI fees set in US dollars are counted at the current rate. Hostel, deposits and university charges are extra. Confirm the exact fee with the college or counselling authority before you plan around it.$$, updated_at = now()
 WHERE key = 'mbbs.fees.disclaimer';
SELECT id, title, subtitle, display_order FROM content_blocks WHERE collection = 'mbbs_fees' ORDER BY display_order;
SELECT key, left(value, 120) FROM site_settings WHERE key = 'mbbs.fees.disclaimer';
COMMIT;
