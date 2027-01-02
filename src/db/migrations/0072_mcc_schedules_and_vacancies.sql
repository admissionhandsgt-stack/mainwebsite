-- MCC's NEET PG schedules and round vacancy lists, read by themselves (2027-01-02; owner: "aise updates check hoke
-- automatic post hone chahiye"). On 1 and 2 Jan 2027 MCC posted Round 3's new dates and new vacancy lists; the pages had
-- neither until a person looked. The mcc-worker container now spots both on MCC's PG pages (and a schedule a notice from
-- Zyn names), takes the tables out of the PDF, and the app checks and applies them:
--   schedules      lib/mccSchedulePdf.ts + lib/mccScheduleFiles.ts → the admin's pg_schedule rows (each change kept in
--                  `changes` with the row as it was, so it can be put back)
--   vacancy lists  lib/mccVacancy.ts → the cut-off page's Round 3 vacant seats (group counts only; no college is stored)
-- Same least-privilege shape as 0054: the worker writes only these two tables.

CREATE TABLE IF NOT EXISTS mcc_schedule_files (
  url          text PRIMARY KEY,
  year         integer NOT NULL,
  title        text NOT NULL,
  posted_on    date NOT NULL,                        -- the day MCC uploaded it
  status       text NOT NULL DEFAULT 'detected',     -- detected | read | live | held | late | error
  tables       jsonb,                                -- the PDF's tables, cell by cell
  body         text,                                 -- its text
  changes      jsonb,                                -- {"Round 3": {"before": {…}, "after": {…}}}
  reason       text,
  told_at      timestamptz,                          -- when the team was told it could not be read: once per file
  detected_at  timestamptz NOT NULL DEFAULT now(),
  updated_at   timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS mcc_vacancy_lists (
  url            text PRIMARY KEY,
  year           integer NOT NULL,
  round          text NOT NULL,                      -- "Round 3"
  kind           text NOT NULL CHECK (kind IN ('clear', 'virtual')),
  title          text NOT NULL,
  posted_on      date NOT NULL,
  status         text NOT NULL DEFAULT 'detected',   -- detected | parsing | staged | live | parse_failed | error
  rows           integer,
  seats          integer,                            -- seats in the rows read
  printed_total  integer,                            -- the total MCC prints at the end of the list
  summary        jsonb,                              -- counts by branch, quota, state and category
  error          text,
  detected_at    timestamptz NOT NULL DEFAULT now(),
  updated_at     timestamptz NOT NULL DEFAULT now()
);

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'mcc_worker') THEN
    GRANT SELECT, INSERT, UPDATE ON mcc_schedule_files, mcc_vacancy_lists TO mcc_worker;
  END IF;
END $$;
