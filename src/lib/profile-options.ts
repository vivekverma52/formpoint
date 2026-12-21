/**
 * Dropdown values for profile forms. The API doc gives these fields as plain strings without enumerating
 * allowed values, so these codes are OUR ASSUMPTION (common Indian form conventions); confirm with the
 * backend team. Values the API returns that aren't listed here are kept and shown as-is.
 */
type Opt = { value: string; label: string };

export const GENDER: Opt[] = [{ value: "MALE", label: "Male" }, { value: "FEMALE", label: "Female" }, { value: "OTHER", label: "Other" }];
export const RELIGION: Opt[] = ["HINDU", "MUSLIM", "CHRISTIAN", "SIKH", "BUDDHIST", "JAIN", "PARSI", "OTHER"].map((v) => ({ value: v, label: v.charAt(0) + v.slice(1).toLowerCase() }));
export const BLOOD_GROUP: Opt[] = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"].map((v) => ({ value: v, label: v }));
export const MARITAL_STATUS: Opt[] = [{ value: "SINGLE", label: "Single" }, { value: "MARRIED", label: "Married" }, { value: "OTHER", label: "Other" }];
export const RESULT_STATUS: Opt[] = [{ value: "PASSED", label: "Passed" }, { value: "APPEARING", label: "Appearing / result awaited" }];
/** Confirmed against autofill-service (13 Dec 2026): it accepts PERCENT, CGPA and GRADE; PERCENTAGE / MARKS fail. */
export const MARKS_TYPE: Opt[] = [{ value: "PERCENT", label: "Percentage / marks" }, { value: "CGPA", label: "CGPA" }, { value: "GRADE", label: "Grade" }];
export const SESSIONS: Opt[] = ["JANUARY", "FEBRUARY", "MARCH", "APRIL", "MAY", "JUNE", "JULY", "AUGUST", "SEPTEMBER", "OCTOBER", "NOVEMBER", "DECEMBER"]
  .map((v) => ({ value: v, label: v.charAt(0) + v.slice(1).toLowerCase() }));

export const EDUCATION_LEVELS = [
  { level: "CLASS_10", label: "Class 10", board: true },
  { level: "CLASS_12", label: "Class 12", board: true },
  { level: "DIPLOMA", label: "Diploma", board: false },
  { level: "UG", label: "Graduation (UG)", board: false },
  { level: "PG", label: "Post-graduation (PG)", board: false },
] as const;

export const DOC_LABEL: Record<string, string> = {
  PHOTO: "Photo", SIGNATURE: "Signature", THUMB_IMPRESSION: "Thumb impression",
  MARKSHEET_10: "Class 10 marksheet", MARKSHEET_12: "Class 12 marksheet", CATEGORY_CERT: "Category certificate",
  PWD_CERT: "PwD certificate", DOMICILE_CERT: "Domicile certificate", ID_PROOF: "ID proof",
  EXAM_CONFIRMATION: "Exam confirmation page", OTHER: "Other document",
};

/** Adds the current value to a list if it isn't already there, so unknown API values are never lost on save. */
/** Passing years on offer: the last 100 years, plus the next two for students still appearing. */
export function passingYearRange() {
  const y = new Date().getFullYear();
  return { min: y - 99, max: y + 2 };
}
/** Passing-year dropdown, newest first. */
export function passingYearOptions(): Opt[] {
  const { min, max } = passingYearRange();
  return Array.from({ length: max - min + 1 }, (_, i) => String(max - i)).map((v) => ({ value: v, label: v }));
}

export function withCurrent(options: Opt[], current: string | null | undefined): Opt[] {
  return current && !options.some((o) => o.value === current) ? [...options, { value: current, label: current }] : options;
}
