-- Madhya Pradesh NEET PG Round 1: the note still said the admission process was on hold (3 Nov 2026). DME MP resumed it on
-- 26 Nov ("Notice Regarding Resumption of Admission Process of First Round") and allotted Round 2 on 10 Dec. The words
-- "on hold" are what print the amber box, so they go too.
-- Before: 'On 03.11.2026 DME MP put the Round 1 admission process on hold after an interim order of the High Court, Jabalpur
-- (W.P. 44909/2026). These allotments are provisional and may change.' / …/2026/Notice%20today_59.pdf
UPDATE state_round_cuts c
   SET note = 'DME MP stopped Round 1 admissions on 3 Nov 2026 after an interim order of the High Court, Jabalpur (W.P. 44909/2026), and resumed them on 26 Nov 2026 with a revised schedule. Round 2 was allotted on 10 Dec 2026. These figures are from the provisional Round 1 list of 29 Oct 2026.',
       note_url = 'https://dme.mponline.gov.in/ql_dme/DMECounselling_Public/DMEPG/2026/PG%20Notice%2026_11_2026_75.pdf'
  FROM states s
 WHERE s.id = c.state_id AND s.name = 'Madhya Pradesh' AND c.year = 2026 AND c.round = 'R1' AND c.level = 'pg';
