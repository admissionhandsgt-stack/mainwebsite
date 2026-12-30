-- Government-college PG stipend read on 30 Dec 2026 for five states that had no official figure, and Gujarat's years 2 and 3.
-- After the release that takes Assam, Karnataka, Telangana, Jammu and Kashmir and Tripura out of NO_FIGURE (lib/officialStipend.ts).
BEGIN;
CREATE TEMP TABLE old_rules ON COMMIT DROP AS SELECT * FROM pg_stipend_rules WHERE state IN ('Tripura','Telangana','Jammu and Kashmir','Assam','Gujarat','Karnataka');
UPDATE pg_stipend_rules SET imported_at = now(), data = jsonb_set(data, '{government_stipend}', (data->'government_stipend') || $j${
 "y1_inr_pm":55200,"y2_inr_pm":56925,"y3_inr_pm":58650,"figure_is":"",
 "as_written":"The Governor of Tripura introduced the new rate of stipend per month for the post graduate students of Agartala Government Medical College and GBP Hospital in the open category seats: 1st year 55,200; 2nd year 56,925; 3rd year 58,650, with effect from 1 April 2024.",
 "order":"Government of Tripura / AGMC Memorandum F. No. 4 (12-66)-AGMC/Academic/PG/Stipend/2017/4622-638 dated 21 March 2024.",
 "covers":"Agartala Government Medical College and GBP Hospital, open category seats.","effective_from":"01-04-2024",
 "source":[{"title":"AGMC - PG stipend memorandum, 21 March 2024","url":"https://agmc.ac.in/sites/default/files/2025-11/PG_Stipend_New.pdf","page":"1","quote":"introduce the new rate of Stipend per month for the Post Graduate Students of Agartala Govt. Medical College"}]}$j$::jsonb) WHERE state = 'Tripura';
UPDATE pg_stipend_rules SET imported_at = now(), data = jsonb_set(data, '{government_stipend}', (data->'government_stipend') || $j${
 "y1_inr_pm":67032,"y2_inr_pm":70757,"y3_inr_pm":74482,"figure_is":"declared by a Government college",
 "as_written":"GMC Siddipet's signed stipend declaration gives MD/MS residents 67,032 in the 1st year, 70,757 in the 2nd and 74,482 in the 3rd a month: enhanced stipend in terms of G.O.Ms.No.90, from January 2025 onwards.",
 "order":"G.O.Ms.No.90, as the college's declaration cites it.",
 "covers":"Government Medical College, Siddipet (the declaring college); the order is the state's.","effective_from":"January 2025",
 "source":[{"title":"GMC Siddipet - stipend declaration for 2024-25, signed 17-03-2026","url":"https://gmcsiddipet.org/wp-content/uploads/2026/03/GMC-SDPT-Stipend-FY-2024-25001.pdf","page":"1","quote":"IIIrd year (MD/MS) 74482/- (Enhanced Stipend in terms of GO Ms.90, Jan-2025 onwards)"}]}$j$::jsonb) WHERE state = 'Telangana';
UPDATE pg_stipend_rules SET imported_at = now(), data = jsonb_set(data, '{government_stipend}', (data->'government_stipend') || $j${
 "y1_inr_pm":62390,"y2_inr_pm":66060,"y3_inr_pm":69730,"figure_is":"declared by a Government college",
 "as_written":"GMC Anantnag's stipend disclosure of 1 April 2026 gives PG residents 62,390 in the 1st year (basic pay 17,000, DA at 257% and HRA at 10%), 66,060 in the 2nd and 69,730 in the 3rd a month. The total moves each time DA is revised.",
 "order":null,
 "covers":"Government Medical College, Anantnag (the disclosing college); GMC Kathua prints the same basic pay.","effective_from":"01-04-2026",
 "source":[{"title":"GMC Anantnag - Stipend Details, 1 April 2026","url":"https://www.gmcanantnag.ac.in/PDFs/StipendDetails.pdf","page":"1","quote":"Basic Pay: Rs. 17,000/- DA @ 257% =43,690 HRA @ 10% = 1700 Total= Rs. 62,390"}]}$j$::jsonb) WHERE state = 'Jammu and Kashmir';
UPDATE pg_stipend_rules SET imported_at = now(), data = jsonb_set(data, '{government_stipend}', (data->'government_stipend') || $j${
 "y1_inr_pm":55200,"y2_inr_pm":56925,"y3_inr_pm":58650,"figure_is":"declared by a Government college",
 "as_written":"Lakhimpur Medical College's 2025-26 disclosure gives MD/MS residents 55,200 in the 1st year, 56,925 in the 2nd and 58,650 in the 3rd a month; Silchar Medical College prints the same three figures.",
 "order":null,
 "covers":"Lakhimpur and Silchar Medical Colleges (the disclosing colleges).","effective_from":null,
 "source":[{"title":"Lakhimpur Medical College - stipend details, 2025-26","url":"https://lakhimpur-mch.assam.gov.in/information-and-services/stipend-details","page":null,"quote":"Ist year (MD/MS) 55,200.00; IInd year 56,925.00; IIIrd year 58,650.00"}]}$j$::jsonb) WHERE state = 'Assam';
UPDATE pg_stipend_rules SET imported_at = now(), data = jsonb_set(data, '{government_stipend}', (data->'government_stipend') || $j${
 "y1_inr_pm":56250,"y2_inr_pm":62500,"y3_inr_pm":68750,"figure_is":"declared by a Government college",
 "as_written":"Shri Atal Bihari Vajpayee Medical College, Bengaluru, declares the State Government stipend for 2026-27: 56,250 in the 1st year, 62,500 in the 2nd and 68,750 in the 3rd a month. RIMS Raichur declares the same three figures, with effect from August 2024.",
 "order":null,"covers":"Shri Atal Bihari Vajpayee Medical College, Bengaluru, and RIMS Raichur (the declaring colleges).","effective_from":"August 2024",
 "source":[{"title":"Shri Atal Bihari Vajpayee Medical College - stipend declaration, 2026-27","url":"https://sabvmcri.karnataka.gov.in/uploads/oct%202026_1791366990.pdf","page":"1","quote":"State Govt Stipend: Ist Year (MD/MS) 56250; IInd year (MD/MS) 62500; IIIrd year (MD/MS) 68750"}]}$j$::jsonb) WHERE state = 'Karnataka';
UPDATE pg_stipend_rules SET imported_at = now(), data = jsonb_set(jsonb_set(jsonb_set(data, '{government_stipend,y2_inr_pm}', '102480'), '{government_stipend,y3_inr_pm}', '105000'), '{government_stipend,figure_is}', '"declared: the State Government stipend as a college document of December 2026 prints it"')
 WHERE state = 'Gujarat' AND (data->'government_stipend'->>'y1_inr_pm')::int = 100800;
SELECT r.state, o.data->'government_stipend'->>'y1_inr_pm' AS was, r.data->'government_stipend'->>'y1_inr_pm' AS y1, r.data->'government_stipend'->>'y2_inr_pm' AS y2, r.data->'government_stipend'->>'y3_inr_pm' AS y3 FROM pg_stipend_rules r JOIN old_rules o USING (slug) ORDER BY 1;
COMMIT;
