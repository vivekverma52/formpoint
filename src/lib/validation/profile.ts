/**
 * Zod schemas for the student profile forms. They read the raw form strings and output the exact request
 * bodies autofill-service expects. Enum fields only accept values the backend was confirmed to take
 * (13 Dec 2026): anything else made it fail with a 500, so they are rejected here with a clear message.
 * Blank optional fields become null (an empty string also made the backend fail).
 */
import { z } from "zod";
import { BLOOD_GROUP, GENDER, MARITAL_STATUS, MARKS_TYPE, RELIGION, RESULT_STATUS, SESSIONS } from "@/lib/profile-options";

const values = (opts: readonly { value: string }[]) => opts.map((o) => o.value);
const PHONE = /^(\+91)?[6-9]\d{9}$/;
const PAN = /^[A-Z]{5}[0-9]{4}[A-Z]$/;
const PIN = /^[1-9]\d{5}$/;

// ---------- Field builders (input: the trimmed form string) ----------
const str = z.string().trim();
/** Optional text: "" → null. */
const optText = (max = 120, label = "This field") =>
  str.max(max, `${label} can be at most ${max} characters.`).transform((v) => v || null);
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

// ---------- Personal (PUT /autofill-profile/core, full overwrite) ----------
export const coreSchema = z
  .object({
    fullName: str.min(2, "Enter your full name as on your Class 10 marksheet.").max(100, "Keep your name under 100 characters."),
    fatherName: optText(100, "Father's name"),
    motherName: optText(100, "Mother's name"),
    dateOfBirth: str
      .min(1, "Enter your date of birth.")
      .refine((v) => !Number.isNaN(Date.parse(`${v}T00:00:00Z`)), "Enter a valid date.")
      .refine((v) => new Date(`${v}T00:00:00Z`) <= new Date(), "Date of birth can't be in the future.")
      .refine((v) => new Date(`${v}T00:00:00Z`).getUTCFullYear() >= 1940, "Enter a valid date of birth."),
    gender: optChoice(values(GENDER), "Choose your gender from the list."),
    categoryCode: optText(30),
    subCategory: optText(60, "Sub-category"),
    isPwd: z.string().transform((v) => v === "on"),
    pwdType: optText(60, "Disability type"),
    pwdPercent: optNumber("Enter a percentage between 0 and 100.", 0, 100),
    domicileStateCode: optText(10),
    religion: optChoice(values(RELIGION), "Choose your religion from the list."),
    minorityStatus: optText(60, "Minority status"),
    panNumber: str.toUpperCase().refine((v) => !v || PAN.test(v), "Enter a valid PAN, e.g. ABCDE1234F.").transform((v) => v || null),
    dlNumber: str.toUpperCase().max(20, "Enter a valid driving licence number.").transform((v) => v || null),
    bloodGroup: optChoice(values(BLOOD_GROUP), "Choose your blood group from the list."),
    maritalStatus: optChoice(values(MARITAL_STATUS), "Choose your marital status from the list."),
    parentAltPhone: z.string().transform((v) => v.replace(/\s+/g, ""))
      .refine((v) => !v || PHONE.test(v), "Enter a 10-digit Indian mobile number.").transform((v) => v || null),
    annualFamilyIncomeInr: optNumber("Enter the yearly amount in rupees (whole number).", 0, 1e11, true),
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
  line1: reqText("Enter your house number and street.", 150),
  line2: str.max(150, "Keep it under 150 characters."),
  city: reqText("Enter your city or town.", 80),
  districtId: str.transform((v) => v || null),
  taluka: str.max(80, "Keep it under 80 characters."),
  village: str.max(80, "Keep it under 80 characters."),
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
    universityName: str.max(150, "Keep it under 150 characters."),
    institutionName: reqText("Enter your school or college name.", 150),
    passingYear: str.min(1, "Enter the passing year.").refine((v) => {
      const n = Number(v);
      return Number.isInteger(n) && n >= 1960 && n <= thisYear() + 2;
    }, `Enter a year between 1960 and ${thisYear() + 2}.`).transform(Number),
    resultStatus: optChoice(values(RESULT_STATUS), "Choose the result status from the list."),
    marksType: optChoice(values(MARKS_TYPE), "Choose how your marks are given."),
    marksObtained: optNumber("Enter a valid number.", 0, 100000),
    marksMax: optNumber("Enter a valid number.", 1, 100000),
    percentage: optNumber("Enter a percentage between 0 and 100.", 0, 100),
  })
  .superRefine((b, ctx) => {
    if (b.marksObtained !== null && b.marksMax !== null && b.marksObtained > b.marksMax)
      ctx.addIssue({ code: "custom", path: ["marksObtained"], message: "Can't be more than the maximum marks." });
    if (b.marksType === "CGPA" && b.percentage === null && b.marksObtained !== null && b.marksObtained > 10)
      ctx.addIssue({ code: "custom", path: ["marksObtained"], message: "A CGPA is usually out of 10. Check the value." });
  })
  .transform(({ level, boardId, ...b }) => ({
    level,
    body: { ...b, boardId: SCHOOL_LEVELS.has(level) ? boardId || null : null },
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
    rollNumber: optText(30, "Roll number"),
    score: optNumber("Enter a valid score.", -1000, 100000),
    percentile: optNumber("Enter a percentile between 0 and 100.", 0, 100),
    rankOverall: optNumber("Enter a valid rank (whole number).", 1, 10_000_000, true),
    rankCategory: optNumber("Enter a valid rank (whole number).", 1, 10_000_000, true),
  })
  .refine((b) => b.score !== null || b.percentile !== null || b.rankOverall !== null, {
    path: ["score"], message: "Enter at least a score, percentile or rank.",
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
