-- Notice dates that were deadlines, not publication days (2026-12-22). The feed and Zyn's record read "available upto
-- 02:00 PM of 23.12.2026" as the day MCC posted the notice, so the Round 3 page said "MCC posted a notice for Round 3 on
-- 24 Dec 2026" on the 22nd. The code no longer does this (lib/alertFeed.ts, lib/zynNotices.ts); this corrects the rows.
BEGIN;
-- No date printed: the readers fall back to the day the feed first saw the notice.
UPDATE alert_feed_seen SET published_on = NULL
 WHERE published_on > (first_seen AT TIME ZONE 'Asia/Kolkata')::date;
-- Round 3's "dates may change" note: Zyn approved the notice on 21 Dec 2026.
UPDATE content_blocks SET data = data || '{"revision_on": "2026-12-21"}'::jsonb
 WHERE id = 199 AND collection = 'pg_schedule' AND data->>'revision_on' = '2026-12-24';
-- Resignation closes on 23 Dec: the alert goes the day after, as the feed's own rule says.
UPDATE live_alerts SET expires_at = '2026-12-24T00:00:00Z'
 WHERE id = 432 AND source = 'mcc-pg' AND expires_at > '2026-12-24T00:00:00Z';
COMMIT;
