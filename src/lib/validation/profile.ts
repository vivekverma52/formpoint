/**
 * Zod schemas for the student profile forms. They read the raw form strings and output the exact request
 * bodies autofill-service expects. Enum fields only accept values the backend was confirmed to take
 * (13 Dec 2026): anything else made it fail with a 500, so they are rejected here with a clear message.
 * Blank optional fields become null (an empty string also made the backend fail).
 *
 * The same schemas run twice: in the browser before submitting (useZodForm, so mistakes show inline without a
 * round trip and nothing typed is lost) and again in the server actions, which never trust the client.
 */
import { z } from "zod";
import { BLOOD_GROUP, GENDER, MARITAL_STATUS, MARKS_TYPE, RELIGION, RESULT_STATUS, SESSIONS, passingYearRange } from "@/lib/profile-options";

const values = (opts: readonly { value: string }[]) => opts.map((o) => o.value);
const PHONE = /^(\+91)?[6-9]\d{9}$/;
const PAN = /^[A-Z]{5}[0-9]{4}[A-Z]$/;
const PIN = /^[1-9]\d{5}$/;
/** Letters in any script (with combining marks), spaces, dots, apostrophes and hyphens: "R. K. D'Souza-Iyer". */
const NAME = /^[\p{L}\p{M}][\p{L}\p{M}\s.'-]*$/u;
/** Place names: letters, spaces and . ' ( ) - ("Port Blair", "Sangli (Miraj)"). */
const PLACE = /^[\p{L}\p{M}][\p{L}\p{M}\s.'()-]*$/u;
/** Driving licence, spaces/hyphens removed: 2-letter state code, then 8–16 letters/digits (MH1220190012345). */
const DL = /^[A-Z]{2}[0-9A-Z]{8,16}$/;
const ROLL = /^[A-Za-z0-9/-]+$/;
const NAME_MSG = "Use letters only. Spaces, dots, hyphens and apostrophes are fine.";
const MIN_AGE = 10;

// ---------- Field builders (input: the trimmed form string) ----------
const str = z.string().trim();
/** Optional text: "" → null. */
const optText = (max = 120, label = "This field") =>
  str.max(max, `${label} can be at most ${max} characters.`).transform((v) => v || null);
/** Optional name: "" → null. */
const optName = (label: string, max = 100) =>
  str.max(max, `${label} can be at most ${max} characters.`).refine((v) => !v || NAME.test(v), NAME_MSG).transform((v) => v || null);
/** Optional place name (village, taluka). */
const optPlace = (max: number) =>
  str.max(max, `Keep it under ${max} characters.`).refine((v) => !v || PLACE.test(v), "Use letters only for place names.");
/** Required text. */
const reqText = (message: string, max = 120) => str.min(1, message).max(max, `Keep it under ${max} characters.`);
/** Optional choice from a fixed list: "" → null. */
const optChoice = (allowed: string[], message = "Choose an option from the list.") =>
  str.refine((v) => !v || allowed.includes(v), message).transform((v) => v || null);
/** Optional number in [min, max]: "" → null. */
const optNumber = (message: string, min = 0, max = Number.MAX_SAFE_INTEGER, int = false) =>
  str
    .refine((v) => {
      if (!v) return true;
      const n = Number(v);
      return Number.isFinite(n) && n >= min && n <= max && (!int || Number.isInteger(n));
    }, message)
    .transform((v) => (v ? Number(v) : null));

const thisYear = () => new Date().getFullYear();
/** Whole years between a YYYY-MM-DD date and today. */
const ageOn = (iso: string) => {
  const d = new Date(`${iso}T00:00:00Z`), now = new Date();
  let age = now.getUTCFullYear() - d.getUTCFullYear();
  if (now.getUTCMonth() < d.getUTCMonth() || (now.getUTCMonth() === d.getUTCMonth() && now.getUTCDate() < d.getUTCDate())) age--;
  return age;
};
/** A field's value once its own checks passed: a number, or null when blank or invalid (cross-field checks skip it). */
const num = (v: unknown) => (typeof v === "number" ? v : null);

// ---------- Personal (PUT /autofill-profile/core, full overwrite) ----------
export const coreSchema = z
  .object({
    // Name in parts (autofill-service builds the read-only fullName from them). Only the first name is required:
    // many students have a single name, and exam portals accept that.
    firstName: str.min(1, "Enter your first name as on your Class 10 marksheet.").max(50, "Keep your first name under 50 characters.")
      .regex(NAME, NAME_MSG),
    middleName: optName("Middle name", 50),
    lastName: optName("Last name", 50),
    fatherName: optName("Father's name"),
    motherName: optName("Mother's name"),
    dateOfBirth: str
      .min(1, "Enter your date of birth.")
      .refine((v) => !Number.isNaN(Date.parse(`${v}T00:00:00Z`)), "Enter a valid date.")
      .refine((v) => new Date(`${v}T00:00:00Z`) <= new Date(), "Date of birth can't be in the future.")
      .refine((v) => new Date(`${v}T00:00:00Z`).getUTCFullYear() >= 1940, "Enter a valid date of birth.")
      .refine((v) => Number.isNaN(Date.parse(`${v}T00:00:00Z`)) || new Date(`${v}T00:00:00Z`) > new Date() || ageOn(v) >= MIN_AGE,
        `You must be at least ${MIN_AGE} years old.`),
    gender: optChoice(values(GENDER), "Choose your gender from the list."),
    /** Kept on the account (auth-service), not in the profile: saveCoreAction sends it there. */
    phone: z.string().transform((v) => v.replace(/[\s-]+/g, ""))
      .refine((v) => v !== "", "Enter your mobile number.").refine((v) => !v || PHONE.test(v), "Enter a 10-digit Indian mobile number."),
    nationality: str.regex(/^[A-Z]{2}$/, "Choose your nationality."),
    categoryCode: optText(30),
    subCategory: optText(60, "Sub-category"),
    isPwd: z.string().transform((v) => v === "on"),
    pwdType: optText(60, "Disability type"),
    pwdPercent: optNumber("Enter a percentage between 0 and 100.", 0, 100),
    domicileStateCode: optText(10),
    religion: optChoice(values(RELIGION), "Choose your religion from the list."),
    minorityStatus: optText(60, "Minority status"),
    panNumber: str.toUpperCase().refine((v) => !v || PAN.test(v), "Enter a valid PAN, e.g. ABCDE1234F.").transform((v) => v || null),
    dlNumber: str.toUpperCase().max(20, "Enter a valid driving licence number.")
      .refine((v) => !v || DL.test(v.replace(/[\s-]/g, "")), "Enter a valid driving licence number, e.g. MH12 20190012345.")
      .transform((v) => v || null),
    bloodGroup: optChoice(values(BLOOD_GROUP), "Choose your blood group from the list."),
    maritalStatus: optChoice(values(MARITAL_STATUS), "Choose your marital status from the list."),
    parentAltPhone: z.string().transform((v) => v.replace(/\s+/g, ""))
      .refine((v) => !v || PHONE.test(v), "Enter a 10-digit Indian mobile number.").transform((v) => v || null),
    annualFamilyIncomeInr: optNumber("Enter the yearly amount in rupees (whole number).", 0, 1e11, true),
  })
  .superRefine((b, ctx) => {
    // PwD seats and fee waivers need both from the disability certificate.
    if (!b.isPwd) return;
    if (!b.pwdType) ctx.addIssue({ code: "custom", path: ["pwdType"], message: "Enter the type of disability." });
    if (b.pwdPercent === null) ctx.addIssue({ code: "custom", path: ["pwdPercent"], message: "Enter the disability percentage from your certificate." });
  })
  .transform((b) => ({
    ...b,
    aadhaarNumber: null, // never collected; null leaves any stored value untouched
    ...(b.isPwd ? {} : { pwdType: null, pwdPercent: null }),
  }));

// ---------- Address (PUT /autofill-profile/addresses/{type}) ----------
export const ADDRESS_TYPES = ["PERMANENT", "CORRESPONDENCE"] as const;
export const addressSchema = z.object({
  type: z.enum(ADDRESS_TYPES, "Something went wrong. Please refresh and try again."),
  line1: reqText("Enter your house number and street.", 150).min(3, "That looks too short. Add your house number and street."),
  line2: str.max(150, "Keep it under 150 characters."),
  city: reqText("Enter your city or town.", 80).regex(PLACE, "Use letters only for the city or town."),
  districtId: str.transform((v) => v || null),
  taluka: optPlace(80),
  village: optPlace(80),
  stateCode: reqText("Choose your state.", 10),
  pincode: str.regex(PIN, "Enter a valid 6-digit PIN code."),
});

// ---------- Education (PUT /autofill-profile/education/{level}) ----------
export const EDUCATION_LEVEL_CODES = ["CLASS_10", "CLASS_12", "DIPLOMA", "UG", "PG"] as const;
const SCHOOL_LEVELS = new Set<string>(["CLASS_10", "CLASS_12"]);
export const educationSchema = z
  .object({
    level: z.enum(EDUCATION_LEVEL_CODES, "Something went wrong. Please refresh and try again."),
    boardId: str,
    universityName: optText(150, "University name"),
    institutionName: reqText("Enter your school or college name.", 150),
    rollNumber: str.max(30, "Roll number can be at most 30 characters.")
      .refine((v) => !v || ROLL.test(v), "Use letters, numbers, / or - only.").transform((v) => v || null),
    stateCode: str.max(10, "Choose the state from the list.").transform((v) => v || null),
    districtId: str.max(64, "Choose the district from the list.").transform((v) => v || null),
    // Same bounds as the dropdown: the last 100 years, plus the next two for students still appearing.
    passingYear: str.min(1, "Choose the passing year.").refine((v) => {
      const n = Number(v), { min, max } = passingYearRange();
      return Number.isInteger(n) && n >= min && n <= max;
    }, "Choose a passing year from the list.").transform(Number),
    resultStatus: optChoice(values(RESULT_STATUS), "Choose the result status from the list."),
    marksType: optChoice(values(MARKS_TYPE), "Choose how your marks are given."),
    marksObtained: optNumber("Enter a valid number.", 0, 100000),
    marksMax: optNumber("Enter a valid number.", 1, 100000),
    percentage: optNumber("Enter a percentage between 0 and 100.", 0, 100),
  })
  .superRefine((b, ctx) => {
    const got = num(b.marksObtained), max = num(b.marksMax), pct = num(b.percentage), year = num(b.passingYear);
    if (b.districtId && !b.stateCode)
      ctx.addIssue({ code: "custom", path: ["stateCode"], message: "Choose the state first, then the district." });
    // A CGPA is kept in the marks fields: marksObtained is the CGPA, marksMax its scale (10, 5 or 4).
    const cgpa = b.marksType === "CGPA";
    if (cgpa && max !== null && max > 10)
      ctx.addIssue({ code: "custom", path: ["marksMax"], message: "Choose the CGPA scale from the list." });
    if (got !== null && max !== null && got > max)
      ctx.addIssue({ code: "custom", path: ["marksObtained"], message: cgpa ? `Your CGPA can't be more than ${max}.` : "Can't be more than the maximum marks." });
    if (cgpa && max === null && got !== null && got > 10)
      ctx.addIssue({ code: "custom", path: ["marksObtained"], message: "A CGPA is usually out of 10. Check the value." });
    const percentMarks = !b.marksType || b.marksType === "PERCENT";
    if (percentMarks && got !== null && max === null && b.marksMax === null)
      ctx.addIssue({ code: "custom", path: ["marksMax"], message: "Enter the maximum marks too." });
    // Percentage typed alongside marks: it should agree with them (1 point of rounding allowed).
    if (percentMarks && got !== null && max !== null && pct !== null && got <= max) {
      const worked = (got / max) * 100;
      if (Math.abs(worked - pct) > 1)
        ctx.addIssue({ code: "custom", path: ["percentage"], message: `Your marks work out to ${worked.toFixed(2)}%. Check the percentage.` });
    }
    if (year !== null && b.resultStatus === "PASSED" && year > thisYear())
      ctx.addIssue({ code: "custom", path: ["passingYear"], message: "If you've passed, the passing year can't be in the future." });
    if (year !== null && b.resultStatus === "APPEARING" && year < thisYear())
      ctx.addIssue({ code: "custom", path: ["passingYear"], message: "If you're still appearing, the passing year is this year or later." });
  })
  .transform(({ level, boardId, ...b }) => ({
    level,
    // A grade has no marks or scale (the form shows only a percentage for it); never store stale ones with it.
    body: { ...b, ...(b.marksType === "GRADE" && { marksObtained: null, marksMax: null }), boardId: SCHOOL_LEVELS.has(level) ? boardId || null : null },
  }));

// ---------- Entrance score (PUT /entrance-scores/{examCode}) ----------
export const scoreSchema = z
  .object({
    examCode: reqText("Choose the exam.", 40),
    examYear: str.refine((v) => {
      const n = Number(v);
      return Number.isInteger(n) && n >= 2015 && n <= thisYear() + 1;
    }, `Enter a year between 2015 and ${thisYear() + 1}.`).transform(Number),
    session: str.refine((v) => values(SESSIONS).includes(v), "Choose the session."),
    rollNumber: str.max(30, "Roll number can be at most 30 characters.")
      .refine((v) => !v || ROLL.test(v), "Use letters, numbers, / or - only.").transform((v) => v || null),
    score: optNumber("Enter a valid score.", -1000, 100000),
    percentile: optNumber("Enter a percentile between 0 and 100.", 0, 100),
    rankOverall: optNumber("Enter a valid rank (whole number).", 1, 10_000_000, true),
    rankCategory: optNumber("Enter a valid rank (whole number).", 1, 10_000_000, true),
  })
  .superRefine((b, ctx) => {
    if (b.score === null && b.percentile === null && b.rankOverall === null)
      ctx.addIssue({ code: "custom", path: ["score"], message: "Enter at least a score, percentile or rank." });
    // Category rank counts only candidates in your category, so it can't be worse than the overall rank.
    const overall = num(b.rankOverall), category = num(b.rankCategory);
    if (overall !== null && category !== null && category > overall)
      ctx.addIssue({ code: "custom", path: ["rankCategory"], message: "Your category rank can't be higher than your overall rank." });
  });

// ---------- FormData → schema ----------
type Shape = Record<string, unknown>;
const shapeOf = (schema: z.ZodType): Shape => {
  // Walk through transforms/refinements to the underlying z.object to learn which fields to read.
  let s: unknown = schema;
  for (let i = 0; i < 5 && s; i++) {
    const def = (s as { def?: { type?: string; shape?: Shape; in?: unknown; schema?: unknown } }).def;
    if (def?.type === "object" && def.shape) return def.shape;
    s = def?.in ?? def?.schema;
  }
  return {};
};

export type FieldErrors = Record<string, string>;

/** Validates a form: reads each schema field from FormData (missing → ""), returns data or first error per field. */
export function parseForm<S extends z.ZodType>(schema: S, fd: FormData):
  { ok: true; data: z.output<S> } | { ok: false; fieldErrors: FieldErrors } {
  const input: Record<string, string> = {};
  for (const k of Object.keys(shapeOf(schema))) input[k] = String(fd.get(k) ?? "");
  const r = schema.safeParse(input);
  if (r.success) return { ok: true, data: r.data };
  const fieldErrors: FieldErrors = {};
  for (const issue of r.error.issues) {
    const key = String(issue.path[0] ?? "_form");
    fieldErrors[key] ??= issue.message;
  }
  return { ok: false, fieldErrors };
}
