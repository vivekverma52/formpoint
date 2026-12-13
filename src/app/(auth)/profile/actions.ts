"use server";
/**
 * Student profile writes (autofill-service, bearer). studentId always comes from the token, never the form.
 *   PUT /autofill-profile/core               FULL overwrite: every field is sent, blanks as null
 *   PUT /autofill-profile/addresses/{type}   upsert per PERMANENT | CORRESPONDENCE
 *   PUT /autofill-profile/education/{level}  upsert per CLASS_10 | CLASS_12 | DIPLOMA | UG | PG
 *   PUT /entrance-scores/{examCode}          upsert keyed by (examCode, examYear, session)
 */
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { ApiError, backendFetch } from "@/lib/backend/services";
import { getAccessToken } from "@/lib/backend/session";
import type { Address, AddressType, Education, EducationLevel, EntranceScoreUpdateRequest, ProfileUpdateRequest } from "@/lib/backend/types";
import type { FormState } from "../actions";

const text = (fd: FormData, k: string) => { const v = String(fd.get(k) ?? "").trim(); return v || null; };
const num = (fd: FormData, k: string) => { const v = String(fd.get(k) ?? "").trim(); if (!v) return null; const n = Number(v); return Number.isFinite(n) ? n : NaN; };
const PHONE = /^(\+91)?[6-9]\d{9}$/;
const PAN = /^[A-Z]{5}[0-9]{4}[A-Z]$/;
const ADDRESS_TYPES: AddressType[] = ["PERMANENT", "CORRESPONDENCE"];
const LEVELS: EducationLevel[] = ["CLASS_10", "CLASS_12", "DIPLOMA", "UG", "PG"];

async function token() {
  const t = await getAccessToken({ refresh: true });
  if (!t) redirect("/login?next=/profile");
  return t;
}

/** Runs one PUT and maps errors. The token is fetched first, outside try, so its sign-in redirect isn't swallowed. */
async function put(path: string, body: unknown, revalidate: string): Promise<FormState> {
  const t = await token();
  let expired = false;
  try {
    await backendFetch("autofill", path, { method: "PUT", body, token: t });
  } catch (e) {
    if (e instanceof ApiError && e.status === 401) expired = true;
    else if (e instanceof ApiError && e.status < 500) return { error: e.message || "Please check the details and try again." };
    else return { error: "Saving is temporarily unavailable. Please try again in a moment." };
  }
  if (expired) redirect("/login?next=/profile");
  revalidatePath("/profile", "layout");
  revalidatePath(revalidate);
  return { done: true };
}

export async function saveCoreAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const pan = text(fd, "panNumber")?.toUpperCase() ?? null;
  const body: ProfileUpdateRequest = {
    fullName: text(fd, "fullName"), fatherName: text(fd, "fatherName"), motherName: text(fd, "motherName"),
    dateOfBirth: text(fd, "dateOfBirth"), gender: text(fd, "gender"),
    categoryCode: text(fd, "categoryCode"), subCategory: text(fd, "subCategory"),
    isPwd: fd.get("isPwd") === "on", pwdType: text(fd, "pwdType"), pwdPercent: num(fd, "pwdPercent"),
    domicileStateCode: text(fd, "domicileStateCode"), religion: text(fd, "religion"), minorityStatus: text(fd, "minorityStatus"),
    aadhaarNumber: null, // never collected; null leaves any stored hash untouched
    panNumber: pan, dlNumber: text(fd, "dlNumber")?.toUpperCase() ?? null,
    bloodGroup: text(fd, "bloodGroup"), maritalStatus: text(fd, "maritalStatus"),
    parentAltPhone: text(fd, "parentAltPhone")?.replace(/\s+/g, "") ?? null, annualFamilyIncomeInr: num(fd, "annualFamilyIncomeInr"),
  };
  if (!body.isPwd) { body.pwdType = null; body.pwdPercent = null; }
  const f: Record<string, string> = {};
  if (!body.fullName || body.fullName.length < 2) f.fullName = "Enter your full name as on your Class 10 marksheet.";
  if (!body.dateOfBirth) f.dateOfBirth = "Enter your date of birth.";
  else if (new Date(`${body.dateOfBirth}T00:00:00Z`) > new Date()) f.dateOfBirth = "Date of birth can't be in the future.";
  if (body.pwdPercent !== null && (Number.isNaN(body.pwdPercent) || body.pwdPercent < 0 || body.pwdPercent > 100)) f.pwdPercent = "Enter a percentage between 0 and 100.";
  if (body.panNumber && !PAN.test(body.panNumber)) f.panNumber = "Enter a valid PAN, e.g. ABCDE1234F.";
  if (body.parentAltPhone && !PHONE.test(body.parentAltPhone)) f.parentAltPhone = "Enter a 10-digit Indian mobile number.";
  if (body.annualFamilyIncomeInr !== null && (Number.isNaN(body.annualFamilyIncomeInr) || body.annualFamilyIncomeInr < 0)) f.annualFamilyIncomeInr = "Enter the amount in rupees.";
  if (Object.keys(f).length) return { fieldErrors: f };
  return put("/autofill-profile/core", body, "/profile/personal");
}

export async function saveAddressAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const type = String(fd.get("type") ?? "") as AddressType;
  if (!ADDRESS_TYPES.includes(type)) return { error: "Something went wrong. Please refresh and try again." };
  const body: Address = {
    line1: text(fd, "line1") ?? "", line2: text(fd, "line2") ?? "", city: text(fd, "city") ?? "",
    districtId: text(fd, "districtId"), taluka: text(fd, "taluka") ?? "", village: text(fd, "village") ?? "",
    stateCode: text(fd, "stateCode") ?? "", pincode: text(fd, "pincode") ?? "",
  };
  const f: Record<string, string> = {};
  if (!body.line1) f.line1 = "Enter your house number and street.";
  if (!body.city) f.city = "Enter your city or town.";
  if (!body.stateCode) f.stateCode = "Choose your state.";
  if (!/^\d{6}$/.test(body.pincode)) f.pincode = "Enter a 6-digit PIN code.";
  if (Object.keys(f).length) return { fieldErrors: f };
  return put(`/autofill-profile/addresses/${type}`, body, "/profile/address");
}

export async function saveEducationAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const level = String(fd.get("level") ?? "") as EducationLevel;
  if (!LEVELS.includes(level)) return { error: "Something went wrong. Please refresh and try again." };
  const body: Education = {
    boardId: level === "CLASS_10" || level === "CLASS_12" ? text(fd, "boardId") : null,
    universityName: text(fd, "universityName") ?? "", institutionName: text(fd, "institutionName") ?? "",
    // Enum fields: send null when not chosen; an empty string makes autofill-service fail (500).
    passingYear: num(fd, "passingYear"), resultStatus: text(fd, "resultStatus"), marksType: text(fd, "marksType"),
    marksObtained: num(fd, "marksObtained"), marksMax: num(fd, "marksMax"), percentage: num(fd, "percentage"),
  };
  const f: Record<string, string> = {};
  const year = new Date().getFullYear();
  if (body.passingYear === null || Number.isNaN(body.passingYear) || body.passingYear < 1960 || body.passingYear > year + 2) f.passingYear = `Enter a year between 1960 and ${year + 2}.`;
  if (!body.institutionName) f.institutionName = "Enter your school or college name.";
  for (const k of ["marksObtained", "marksMax", "percentage"] as const) if (Number.isNaN(body[k] as number) || (body[k] ?? 0) < 0) f[k] = "Enter a valid number.";
  if (body.percentage !== null && body.percentage > 100) f.percentage = "Percentage can't be more than 100.";
  if (body.marksObtained !== null && body.marksMax !== null && body.marksObtained > body.marksMax) f.marksObtained = "Can't be more than the maximum marks.";
  if (Object.keys(f).length) return { fieldErrors: f };
  return put(`/autofill-profile/education/${level}`, body, "/profile/education");
}

export async function saveScoreAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const examCode = text(fd, "examCode");
  const body: EntranceScoreUpdateRequest = {
    examYear: num(fd, "examYear") ?? NaN, session: text(fd, "session") ?? "",
    rollNumber: text(fd, "rollNumber"), // write-only: never returned by GET
    score: num(fd, "score"), percentile: num(fd, "percentile"), rankOverall: num(fd, "rankOverall"), rankCategory: num(fd, "rankCategory"),
  };
  const f: Record<string, string> = {};
  const year = new Date().getFullYear();
  if (!examCode) f.examCode = "Choose the exam.";
  if (Number.isNaN(body.examYear) || body.examYear < 2015 || body.examYear > year + 1) f.examYear = `Enter a year between 2015 and ${year + 1}.`;
  if (!body.session) f.session = "Choose the session.";
  if (body.percentile !== null && (Number.isNaN(body.percentile) || body.percentile < 0 || body.percentile > 100)) f.percentile = "Enter a percentile between 0 and 100.";
  for (const k of ["score", "rankOverall", "rankCategory"] as const) if (body[k] !== null && (Number.isNaN(body[k] as number) || (body[k] as number) < 0)) f[k] = "Enter a valid number.";
  if (body.score === null && body.percentile === null && body.rankOverall === null) f.score = "Enter at least a score, percentile or rank.";
  if (Object.keys(f).length) return { fieldErrors: f, values: { examCode: examCode ?? "", examYear: String(fd.get("examYear") ?? ""), session: body.session } };
  return put(`/entrance-scores/${encodeURIComponent(examCode!)}`, body, "/profile/scores");
}
