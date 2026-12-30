-- CMC Ludhiana's bulletin prints 6,85,000 / 2,75,000 with no period; BFUHS's notice of 28-10-2026 prints the same two amounts for
-- Punjab's private colleges as "Fees Per Year".
UPDATE fees f SET fee_periodicity = 'per year', updated_at = now() FROM institutes i
 WHERE i.id = f.institute_id AND i.slug = 'christian-medical-college-ludhiana' AND f.level = 'pg' AND f.fee_source IS NOT NULL
   AND f.fee_periodicity = 'not stated' AND f.fee_inr IN (685000, 275000) RETURNING f.id;
