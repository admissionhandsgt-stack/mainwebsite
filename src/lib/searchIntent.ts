/**
 * Searches the site must not answer or study (2026-11-13 audit of the research bot's 92 live answers, 11 wrong):
 *   - a patient looking for a doctor — "dermatologist fees near me" had been answered with MD Dermatology's PG fee;
 *   - another country's exam — "radiology msra cut off 2026" (MSRA is the UK's) had NEET PG's cut off;
 *   - a doctor's salary answered with the PG stipend — "md radiology salary in india".
 * Import-free, so the research bot (lib/serpSuggest.ts) and the answer placer (lib/searchFaq.ts) share it.
 */
const PATIENT = /\b(near me|nearby|clinic|consultation|appointment|treatment|opd)\b/i;
const DOCTOR = /\b(dermatologist|p(a)?ediatrician|gyn(a)?ecologist|radiologist|orthop(a)?edician|surgeon|physician|psychiatrist|ophthalmologist|cardiologist|neurologist|doctor)s?\b/i;
const COURSE = /\b(pg|md|ms|dnb|neet|seats?|course|admission|cut ?off|college|stipend|residency|resident)\b/i;
const FOREIGN = /\b(msra|plab|usmle|ukmla|mrcp|mrcs|frcs|dha|haad|dhamcq|prometric|nclex|fmge|nmle|step ?[123]|abroad|uk|usa|canada|australia|germany|nhs)\b/i;
const SALARY = /\bsalar(y|ies)\b/i;
/** Another country's doctors' billing — "msp fee schedule general surgery" is British Columbia's (2026-11-15 audit). */
const BILLING = /\b(msp|ohip|medicare|medicaid|tricare|cpt|rvu|billing|fee schedule)\b/i;
const RESIDENT = /\b(pg|resident|residency|stipend|junior|jr|senior|sr)\b/i;
/**
 * A patient asking what a hospital, a scan or a test costs (2026-12-08 audit): "geri care hospital fees structure",
 * "choithram netralaya fees", "acharya harihar cancer hospital fees" and "mri fees in india" had been answered with the
 * hospital's DNB seat fee. A search that also names a course, a seat or a college stays ours.
 */
const CARE_PLACE = /\b(hospitals?|netralaya|eye care|nursing home|cancer (hospital|centre|center|institute)|mri|ct scan|x ?-?ray|scan|ultrasound|sonography|test|diagnostics?|pathology lab|lab)\b/i;
const COST = /\b(fees?|cost|costs|charges?|price|rates?)\b/i;
const TRAINING = /\b(pg|dnb|drnb|md|ms|mds|diploma|fellowship|course|seats?|admission|stipend|neet|college|cut ?off|counsell?ing|residency|resident|bond|quota)\b/i;

/**
 * A clinical value, not an admission (2026-12-16 audit): "cutoff for pulmonary hypertension" had MD Respiratory
 * Medicine's NEET PG cut off. A disease or a lab value with no course, seat or college word is a doctor's question.
 */
const CLINICAL =
  /\b(hypertension|diabetes|hba1c|bmi|blood pressure|cholesterol|creatinine|egfr|troponin|tsh|h(a)?emoglobin|platelets?|glucose|sugar|ldl|hdl|vitamin|psa|d-?dimer|ferritin|bilirubin|qtc|ejection fraction|anemia|anaemia|thyroid|cancer stage|score for)\b/i;
const ADMISSION = /\b(neet|pg|md|ms|dnb|seats?|colleges?|stipend|fees?|course|admission|counsell?ing|rank|quota|round)\b/i;
/** Not a medical admission at all: Odisha's school board, a job/aggregator portal, Karnataka's MBA/MTech entrance. */
const NOISE = /\b(chse|sarkari ?result|pg ?cet)\b/i;

export function notOurs(q: string): boolean {
  if (PATIENT.test(q) || FOREIGN.test(q) || BILLING.test(q) || NOISE.test(q)) return true;
  if (CLINICAL.test(q) && !ADMISSION.test(q.replace(/\bcut ?off\b/gi, ""))) return true;
  if (CARE_PLACE.test(q) && COST.test(q) && !TRAINING.test(q)) return true;
  if (DOCTOR.test(q) && !COURSE.test(q)) return true;
  return SALARY.test(q) && !RESIDENT.test(q);
}
