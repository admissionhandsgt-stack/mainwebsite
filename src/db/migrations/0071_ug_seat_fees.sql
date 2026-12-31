-- An MBBS seat gets the official fee of its own kind of seat (2026-12-31).
--
-- The predictor held a fee for 466 of 17,939 MBBS seats: the counselling results print none, and the listing's fees named no
-- quota. The official 2026-27 MBBS fees do (quotas MBBS-FEE-*, scripts/load_ug_fees.mjs). `ug_fee_quota_map` says, for one
-- counselling's quota label, which kind of official fee that seat pays, first match first. Only labels whose meaning is
-- certain are in it. Left out on purpose: Tamil Nadu's 7.5% and Odisha's government-school seats (the state may pay the fee),
-- Kerala's SF-All India, Gujarat's municipal local quota, Punjab's "Private" where the college prices state and management
-- seats apart, Sikkim's state seats, and Tripura's. An All India seat at a government college pays the state's fee: the
-- listing's 380 All India fees sit beside the official state fee at almost every college.
--
-- One row is one seat: the fee and the rank on a seat_options row are the same seat's. Same columns, same order, same indexes.
-- The new view is built beside the old one and swapped in, so readers wait only for the rename.
--   node scripts/apply_migration.mjs src/db/migrations/0071_ug_seat_fees.sql

CREATE TABLE IF NOT EXISTS ug_fee_quota_map (
  counselling_id integer NOT NULL REFERENCES counsellings(id),
  quota_id integer NOT NULL REFERENCES quotas(id),
  kinds text[] NOT NULL,
  PRIMARY KEY (counselling_id, quota_id)
);

INSERT INTO ug_fee_quota_map (counselling_id, quota_id, kinds)
SELECT DISTINCT cn.id, q.id, v.kinds::text[]
  FROM (VALUES
  ('All India Quota UG', 'All India Quota', '{MBBS-FEE-AIQ,MBBS-FEE-ALL,MBBS-FEE-NONNRI,MBBS-FEE-STATE}'),
  ('All India Quota UG', 'ESI Scheme', '{MBBS-FEE-INSTITUTIONAL}'),
  ('ESI Scheme UG', 'ESI Scheme', '{MBBS-FEE-INSTITUTIONAL}'),
  ('AMU Quota UG', 'AMU Quota', '{MBBS-FEE-ALL,MBBS-FEE-NONNRI}'),
  ('Open Seat Quota UG', 'Open Seat Quota', '{MBBS-FEE-ALL,MBBS-FEE-NONNRI}'),
  ('Andaman Nicobar Island UG', 'Government Seats', '{MBBS-FEE-ALL,MBBS-FEE-NONNRI}'),
  ('Andhra Pradesh UG', 'AP Govt-LOC(AU)', '{MBBS-FEE-STATE}'),
  ('Andhra Pradesh UG', 'AP Govt-LOC(SVU)', '{MBBS-FEE-STATE}'),
  ('Andhra Pradesh UG', 'AP Govt-AP UNR', '{MBBS-FEE-STATE}'),
  ('Andhra Pradesh UG', 'AP Govt Quota - AP Local', '{MBBS-FEE-STATE}'),
  ('Andhra Pradesh UG', 'APMgmt-CatB1', '{MBBS-FEE-MANAGEMENT}'),
  ('Andhra Pradesh UG', 'APMgmt-CatB2', '{MBBS-FEE-MANAGEMENT}'),
  ('Andhra Pradesh UG', 'APMgmt-CatB1- MIN', '{MBBS-FEE-MANAGEMENT}'),
  ('Andhra Pradesh UG', 'APMgmt-CA Self Finance', '{MBBS-FEE-MANAGEMENT}'),
  ('Andhra Pradesh UG', 'APMgmt-CatC(NRI)', '{MBBS-FEE-NRI}'),
  ('Andhra Pradesh UG', 'APMgmt-CatC(NRI)-MIN', '{MBBS-FEE-NRI}'),
  ('Andhra Pradesh UG', 'APMgmt-CA NRI', '{MBBS-FEE-NRI}'),
  ('Assam UG', 'Government', '{MBBS-FEE-STATE,MBBS-FEE-ALL,MBBS-FEE-NONNRI}'),
  ('Bihar UG', 'Government', '{MBBS-FEE-STATE,MBBS-FEE-ALL,MBBS-FEE-NONNRI}'),
  ('Bihar UG', 'Private', '{MBBS-FEE-STATE,MBBS-FEE-ALL,MBBS-FEE-NONNRI}'),
  ('Chandigarh UG', 'Government', '{MBBS-FEE-STATE,MBBS-FEE-ALL,MBBS-FEE-NONNRI}'),
  ('Chhattisgarh UG', 'Government', '{MBBS-FEE-STATE,MBBS-FEE-ALL,MBBS-FEE-NONNRI}'),
  ('Chhattisgarh UG', 'Pvt Govt Quota', '{MBBS-FEE-STATE,MBBS-FEE-ALL,MBBS-FEE-NONNRI}'),
  ('Chhattisgarh UG', 'Management Quota', '{MBBS-FEE-MANAGEMENT}'),
  ('Chhattisgarh UG', 'NRI', '{MBBS-FEE-NRI}'),
  ('Deemed UG', 'Management', '{MBBS-FEE-PAID,MBBS-FEE-MANAGEMENT,MBBS-FEE-NONNRI,MBBS-FEE-ALL}'),
  ('Deemed UG', 'Minority', '{MBBS-FEE-MINORITY,MBBS-FEE-PAID,MBBS-FEE-NONNRI,MBBS-FEE-ALL}'),
  ('Deemed UG', 'NRI', '{MBBS-FEE-NRI}'),
  ('Delhi UG', 'IP University Quota', '{MBBS-FEE-ALL,MBBS-FEE-NONNRI}'),
  ('Delhi UG', 'Home State', '{MBBS-FEE-ALL,MBBS-FEE-NONNRI}'),
  ('Delhi UG', 'Delhi University Quota', '{MBBS-FEE-ALL,MBBS-FEE-NONNRI}'),
  ('Delhi UG', 'Outside Delhi', '{MBBS-FEE-ALL,MBBS-FEE-NONNRI}'),
  ('Delhi UG', 'Army', '{MBBS-FEE-ALL,MBBS-FEE-NONNRI}'),
  ('Delhi Children/Widows UG', 'Delhi Children/Widows', '{MBBS-FEE-ALL,MBBS-FEE-NONNRI}'),
  ('Delhi University Quota UG', 'Delhi University Quota', '{MBBS-FEE-ALL,MBBS-FEE-NONNRI}'),
  ('IP University Quota UG', 'IP University Quota', '{MBBS-FEE-ALL,MBBS-FEE-NONNRI}'),
  ('Gujarat UG', 'Government', '{MBBS-FEE-STATE}'),
  ('Gujarat UG', 'Management', '{MBBS-FEE-MANAGEMENT}'),
  ('Gujarat UG', 'NRI', '{MBBS-FEE-NRI}'),
  ('Haryana UG', 'Government', '{MBBS-FEE-ALL,MBBS-FEE-NONNRI}'),
  ('Haryana UG', 'Private', '{MBBS-FEE-ALL,MBBS-FEE-NONNRI}'),
  ('Haryana UG', 'Management', '{MBBS-FEE-ALL,MBBS-FEE-NONNRI}'),
  ('Haryana UG', 'Govt. NRI', '{MBBS-FEE-NRI}'),
  ('Haryana UG', 'Private NRI', '{MBBS-FEE-NRI}'),
  ('Himachal Pradesh UG', 'State Quota', '{MBBS-FEE-STATE,MBBS-FEE-ALL,MBBS-FEE-NONNRI}'),
  ('Himachal Pradesh UG', 'Management', '{MBBS-FEE-MANAGEMENT}'),
  ('Himachal Pradesh UG', 'NRI', '{MBBS-FEE-NRI}'),
  ('Jammu and Kashmir UG', 'Government', '{MBBS-FEE-ALL,MBBS-FEE-NONNRI}'),
  ('Jammu and Kashmir UG', 'NRI', '{MBBS-FEE-NRI}'),
  ('Jharkhand UG', 'Government', '{MBBS-FEE-STATE,MBBS-FEE-ALL,MBBS-FEE-NONNRI}'),
  ('Jharkhand UG', 'State Quota Private', '{MBBS-FEE-STATE,MBBS-FEE-ALL,MBBS-FEE-NONNRI}'),
  ('Karnataka UG', 'KAR Govt Quota', '{MBBS-FEE-STATE}'),
  ('Karnataka UG', 'Karnataka Private Seats - GMP Quota', '{MBBS-FEE-PRIVATE}'),
  ('Karnataka UG', 'Karnataka Private Seats - Open Quota', '{MBBS-FEE-PRIVATE}'),
  ('Karnataka UG', 'KAR Priv Seats-Min', '{MBBS-FEE-PRIVATE}'),
  ('Karnataka UG', 'KAR Others (Q)', '{MBBS-FEE-MANAGEMENT}'),
  ('Karnataka UG', 'Karnataka NRI Quota', '{MBBS-FEE-NRI}'),
  ('Kerala UG', 'Govt Seats', '{MBBS-FEE-STATE}'),
  ('Kerala UG', 'SF-General', '{MBBS-FEE-STATE}'),
  ('Kerala UG', 'SF-NRI', '{MBBS-FEE-NRI}'),
  ('Madhya Pradesh UG', 'Government', '{MBBS-FEE-STATE,MBBS-FEE-ALL,MBBS-FEE-NONNRI}'),
  ('Madhya Pradesh UG', 'Private', '{MBBS-FEE-STATE,MBBS-FEE-ALL,MBBS-FEE-NONNRI}'),
  ('Madhya Pradesh UG', 'NRI', '{MBBS-FEE-NRI}'),
  ('Maharashtra UG', 'Government', '{MBBS-FEE-STATE,MBBS-FEE-ALL,MBBS-FEE-NONNRI}'),
  ('Maharashtra UG', 'Private', '{MBBS-FEE-STATE,MBBS-FEE-ALL,MBBS-FEE-NONNRI}'),
  ('Maharashtra UG', 'Management', '{MBBS-FEE-INSTITUTIONAL,MBBS-FEE-MANAGEMENT}'),
  ('Maharashtra UG', 'NRI', '{MBBS-FEE-NRI}'),
  ('Maharashtra UG', 'Private University Seats - All India Quota', '{MBBS-FEE-AIQ}'),
  ('Manipur UG', 'State Quota', '{MBBS-FEE-ALL,MBBS-FEE-NONNRI}'),
  ('Meghalaya UG', 'Government', '{MBBS-FEE-STATE}'),
  ('Meghalaya UG', 'Private SQ', '{MBBS-FEE-STATE}'),
  ('Meghalaya UG', 'Private MQ', '{MBBS-FEE-MANAGEMENT}'),
  ('Meghalaya UG', 'NRI', '{MBBS-FEE-NRI}'),
  ('Odisha UG', 'Government', '{MBBS-FEE-STATE,MBBS-FEE-ALL,MBBS-FEE-NONNRI}'),
  ('Odisha UG', 'Private', '{MBBS-FEE-STATE,MBBS-FEE-ALL,MBBS-FEE-NONNRI}'),
  ('Odisha UG', 'NRI', '{MBBS-FEE-NRI}'),
  ('Puducherry UG', 'Government', '{MBBS-FEE-STATE}'),
  ('Puducherry UG', 'Management', '{MBBS-FEE-MANAGEMENT}'),
  ('Puducherry UG', 'NRI', '{MBBS-FEE-NRI}'),
  ('Punjab UG', 'Government', '{MBBS-FEE-STATE,MBBS-FEE-ALL,MBBS-FEE-NONNRI}'),
  ('Punjab UG', 'Management', '{MBBS-FEE-MANAGEMENT,MBBS-FEE-ALL}'),
  ('Punjab UG', 'Private', '{MBBS-FEE-ALL,MBBS-FEE-NONNRI}'),
  ('Punjab UG', 'Christian Minority', '{MBBS-FEE-ALL,MBBS-FEE-NONNRI}'),
  ('Punjab UG', 'NRI', '{MBBS-FEE-NRI}'),
  ('Rajasthan UG', 'Government', '{MBBS-FEE-STATE}'),
  ('Rajasthan UG', 'Private', '{MBBS-FEE-STATE}'),
  ('Rajasthan UG', 'Management', '{MBBS-FEE-MANAGEMENT}'),
  ('Rajasthan UG', 'Govt. (PaidSeat)', '{MBBS-FEE-MANAGEMENT}'),
  ('Rajasthan UG', 'NRI', '{MBBS-FEE-NRI}'),
  ('Sikkim UG', 'Management', '{MBBS-FEE-MANAGEMENT}'),
  ('Tamil Nadu UG', 'TN Govt 92.5%', '{MBBS-FEE-STATE}'),
  ('Tamil Nadu UG', 'TN Govt PwDQ', '{MBBS-FEE-STATE}'),
  ('Tamil Nadu UG', 'TN Govt ExSQ', '{MBBS-FEE-STATE}'),
  ('Tamil Nadu UG', 'TN Govt SQ', '{MBBS-FEE-STATE}'),
  ('Tamil Nadu UG', 'TN Govt IRTWard', '{MBBS-FEE-STATE}'),
  ('Tamil Nadu UG', 'CMC 50% Seats', '{MBBS-FEE-ALL,MBBS-FEE-NONNRI}'),
  ('Tamil Nadu UG', 'TN CMC 20% - Minority Quota', '{MBBS-FEE-ALL,MBBS-FEE-NONNRI}'),
  ('Tamil Nadu UG', 'TN Management Quota', '{MBBS-FEE-MANAGEMENT}'),
  ('Tamil Nadu UG', 'TN Mgmt Quota-MIN', '{MBBS-FEE-MANAGEMENT}'),
  ('Tamil Nadu UG', 'TN Mgmt Quota-NRI', '{MBBS-FEE-NRI}'),
  ('Telangana UG', 'Tel Govt-LOC (OU)', '{MBBS-FEE-STATE,MBBS-FEE-ALL,MBBS-FEE-NONNRI}'),
  ('Telangana UG', 'Tel Mgmt-Cat B-UNR', '{MBBS-FEE-MANAGEMENT}'),
  ('Telangana UG', 'Tel Mgmt-Cat B-LOC', '{MBBS-FEE-MANAGEMENT}'),
  ('Telangana UG', 'Tel Mgmt-Cat C(NRI)', '{MBBS-FEE-NRI}'),
  ('Uttarakhand UG', 'Government', '{MBBS-FEE-STATE,MBBS-FEE-ALL,MBBS-FEE-NONNRI}'),
  ('Uttarakhand UG', 'Private', '{MBBS-FEE-STATE,MBBS-FEE-ALL,MBBS-FEE-NONNRI}'),
  ('Uttarakhand UG', 'Management', '{MBBS-FEE-MANAGEMENT,MBBS-FEE-ALL,MBBS-FEE-NONNRI}'),
  ('Uttarakhand UG', 'NRI', '{MBBS-FEE-NRI}'),
  ('Uttar Pradesh UG', 'Government', '{MBBS-FEE-STATE,MBBS-FEE-ALL,MBBS-FEE-NONNRI}'),
  ('Uttar Pradesh UG', 'Private', '{MBBS-FEE-STATE,MBBS-FEE-ALL,MBBS-FEE-NONNRI}'),
  ('West Bengal UG', 'Government', '{MBBS-FEE-STATE,MBBS-FEE-ALL,MBBS-FEE-NONNRI}'),
  ('West Bengal UG', 'Private', '{MBBS-FEE-STATE,MBBS-FEE-ALL,MBBS-FEE-NONNRI}'),
  ('West Bengal UG', 'Management', '{MBBS-FEE-MANAGEMENT}'),
  ('West Bengal UG', 'NRI', '{MBBS-FEE-NRI}')
  ) v(counselling, quota, kinds)
  JOIN counsellings cn ON cn.name = v.counselling
  JOIN quotas q ON q.label = v.quota
 WHERE EXISTS (SELECT 1 FROM closing_ranks cr WHERE cr.level = 'ug' AND cr.counselling_id = cn.id AND cr.quota_id = q.id)
ON CONFLICT (counselling_id, quota_id) DO UPDATE SET kinds = EXCLUDED.kinds;

DROP MATERIALIZED VIEW IF EXISTS seat_options_new;

CREATE MATERIALIZED VIEW seat_options_new AS
 WITH per_year AS (
         SELECT cr.level,
            cr.institute_id,
            cr.course_id,
            cr.quota_id,
            cr.category_id,
            cr.counselling_id,
            cr.year,
            max(cr.closing_rank) FILTER (WHERE cr.round_label::text = 'R1'::text) AS r1_rank,
            max(cr.closing_rank) AS widest_rank,
            min(cr.closing_rank) AS best_rank,
            sum(cr.seats_allotted) AS seats,
            count(*)::integer AS rounds_published,
            max(cr.fee_inr) AS fee_inr,
            max(cr.bond_years) AS bond_years,
            bool_or(cr.low_confidence) AS low_confidence
           FROM closing_ranks cr
          WHERE cr.closing_rank IS NOT NULL
            -- Mock allotments (R0, R0.1, R0.2) are previews, not allotments.
            AND cr.round_label::text NOT LIKE 'R0%'
          GROUP BY cr.level, cr.institute_id, cr.course_id, cr.quota_id, cr.category_id, cr.counselling_id, cr.year
        ), seats AS (
         SELECT level,
            institute_id,
            course_id,
            quota_id,
            category_id,
            counselling_id,
            max(year) AS latest_year,
            (array_agg(r1_rank ORDER BY year DESC))[1] AS r1_latest,
            (array_agg(widest_rank ORDER BY year DESC))[1] AS widest_latest,
            (array_agg(widest_rank ORDER BY year DESC))[2] AS widest_previous,
            (array_agg(seats ORDER BY year DESC))[1] AS seats_latest,
            (array_agg(rounds_published ORDER BY year DESC))[1] AS rounds_latest,
            max(widest_rank) AS furthest_ever,
            min(best_rank) AS best_ever,
            max(fee_inr) AS fee_inr,
            max(bond_years) AS bond_years,
            bool_or(low_confidence) AS low_confidence,
            count(*)::integer AS years_of_data
           FROM per_year
          GROUP BY level, institute_id, course_id, quota_id, category_id, counselling_id
        ), official AS (
         -- One official row per institute × course × quota. Its fee counts only as a year's fee;
         -- a whole-course, period-not-stated or blanked row gives NULL, never the listing's figure.
         SELECT DISTINCT ON (f.level, f.institute_id, f.course_id, f.quota_id)
            f.level, f.institute_id, f.course_id, f.quota_id,
            CASE WHEN f.fee_inr > 0 AND COALESCE(f.fee_periodicity, 'per year') IN ('per year', 'first year')
                 THEN f.fee_inr END AS fee_inr
           FROM fees f
          WHERE f.fee_source IS NOT NULL
          ORDER BY f.level, f.institute_id, f.course_id, f.quota_id,
                   CASE WHEN f.fee_inr > 0 AND COALESCE(f.fee_periodicity, 'per year') IN ('per year', 'first year')
                        THEN f.fee_inr END DESC NULLS LAST
        ), official_mbbs AS (
         -- MBBS (2026-12-31): one row per college and kind of seat. NULL when its fee is not a rupee fee a year, or when the
         -- one seat has two prices (Assam's income slabs, Uttarakhand with and without the bond) — never one of the two.
         SELECT f.institute_id, f.course_id, q.code,
            CASE WHEN COUNT(DISTINCT f.fee_inr) = 1 AND bool_and(f.fee_inr > 0 AND f.fee_periodicity IN ('per year', 'first year'))
                 THEN MIN(f.fee_inr) END AS fee_inr
           FROM fees f JOIN quotas q ON q.id = f.quota_id
          WHERE f.level = 'ug' AND f.fee_source IS NOT NULL AND q.code LIKE 'MBBS-FEE-%'
          GROUP BY f.institute_id, f.course_id, q.code
        )
 SELECT s.level,
    s.institute_id,
    s.course_id,
    s.quota_id,
    s.category_id,
    s.counselling_id,
    s.latest_year,
    s.r1_latest,
    s.widest_latest,
    s.widest_previous,
    s.seats_latest,
    s.rounds_latest,
    s.furthest_ever,
    s.best_ever,
    CASE WHEN o.institute_id IS NOT NULL THEN o.fee_inr WHEN m.institute_id IS NOT NULL THEN m.fee_inr ELSE s.fee_inr END AS fee_inr,
    s.bond_years,
    s.low_confidence,
    s.years_of_data
   FROM seats s
     LEFT JOIN official o ON o.level = s.level AND o.institute_id = s.institute_id AND o.course_id = s.course_id AND o.quota_id = s.quota_id
     LEFT JOIN LATERAL (
       SELECT x.institute_id, x.fee_inr
         FROM ug_fee_quota_map k CROSS JOIN LATERAL unnest(k.kinds) WITH ORDINALITY u(code, n)
         JOIN official_mbbs x ON x.code = u.code AND x.institute_id = s.institute_id AND x.course_id = s.course_id
        WHERE s.level = 'ug' AND k.counselling_id = s.counselling_id AND k.quota_id = s.quota_id
        ORDER BY u.n LIMIT 1) m ON true;

CREATE UNIQUE INDEX seat_options_new_pk_idx ON public.seat_options_new USING btree (level, institute_id, course_id, quota_id, category_id, counselling_id);
CREATE INDEX seat_options_new_fee_idx ON public.seat_options_new USING btree (level, fee_inr);
CREATE INDEX seat_options_new_institute_idx ON public.seat_options_new USING btree (institute_id, course_id);
CREATE INDEX seat_options_new_predict_idx ON public.seat_options_new USING btree (level, category_id, widest_latest);
ANALYZE seat_options_new;

BEGIN;
DROP MATERIALIZED VIEW seat_options;
ALTER MATERIALIZED VIEW seat_options_new RENAME TO seat_options;
ALTER INDEX seat_options_new_pk_idx RENAME TO seat_options_pk_idx;
ALTER INDEX seat_options_new_fee_idx RENAME TO seat_options_fee_idx;
ALTER INDEX seat_options_new_institute_idx RENAME TO seat_options_institute_idx;
ALTER INDEX seat_options_new_predict_idx RENAME TO seat_options_predict_idx;
COMMIT;
