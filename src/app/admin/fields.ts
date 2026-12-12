/**
 * Request bodies and option lists for the Phase 3 admin forms (scholarships, rankings, contracts, notification
 * templates), in one place.
 *
 * ASSUMED SHAPES: the Microservices Reference lists these endpoints but not their DTO fields. Names below follow
 * the LLD's columns (commission_model, earn_event, dlt_template_id…) in camelCase, and the field names the public
 * pages already read. Confirm against the Java DTOs and change them only here.
 */

type Get = (k: string) => string;
export type Row = Record<string, unknown>;

/* ---------- small validators shared by the forms ---------- */

export const isDate = (v: string) => /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(new Date(`${v}T00:00:00Z`).getTime());
export const isRupees = (v: string) => /^\d{1,9}$/.test(v);
export const isHttpUrl = (v: string) => {
  try { const u = new URL(v); return u.protocol === "https:" || u.protocol === "http:"; } catch { return false; }
};
const paise = (v: string) => (v ? Number(v) * 100 : null);
const orNull = (v: string) => v || null;

/* ---------- scholarships: POST /admin/scholarships, PUT/DELETE /admin/scholarships/{id} ---------- */

export const SCHOLARSHIP_LEVELS = ["CENTRAL", "STATE", "PRIVATE"];

type ScholarshipField = { name: string; keys: string[]; kind?: "paise" | "date" };
/**
 * Each form field → the JSON keys it may live under (the first is what we send for a new row). On edit we write
 * back to whichever key the stored row already uses, so an update lands even if our first guess is wrong.
 * The candidate lists match readScholarship() in src/lib/scholarships.ts.
 */
const SCHOLARSHIP_FIELDS: ScholarshipField[] = [
  { name: "name", keys: ["name", "title", "schemeName"] },
  { name: "provider", keys: ["provider", "providerName", "ministry", "department", "agency", "offeredBy"] },
  { name: "level", keys: ["level", "scope", "schemeLevel", "type"] },
  { name: "stateName", keys: ["stateName", "state"] },
  { name: "amountText", keys: ["amountText", "amountDescription", "benefit", "benefitText", "awardText"] },
  { name: "maxAmount", keys: ["maxAmountPaise", "amountPaise", "annualAmountPaise"], kind: "paise" },
  { name: "eligibility", keys: ["eligibility", "eligibilitySummary", "eligibilityText", "description", "summary"] },
  { name: "deadline", keys: ["deadline", "lastDate", "applicationEndDate", "applyBy", "endDate", "closesAt"], kind: "date" },
  { name: "url", keys: ["url", "applyUrl", "officialUrl", "portalUrl", "link", "website"] },
];

const keyIn = (row: Row, keys: string[]) => keys.find((k) => Object.hasOwn(row, k)) ?? keys[0]!;

/** Form values for editing a stored row (rupees for paise amounts, yyyy-mm-dd for dates). */
export function scholarshipFormValues(row: Row): Record<string, string> {
  const out: Record<string, string> = {};
  for (const f of SCHOLARSHIP_FIELDS) {
    const v = row[keyIn(row, f.keys)];
    if (v === null || v === undefined) { out[f.name] = ""; continue; }
    if (f.kind === "paise") out[f.name] = typeof v === "number" ? String(Math.round(v / 100)) : "";
    else if (f.kind === "date") out[f.name] = String(v).slice(0, 10);
    else out[f.name] = typeof v === "object" ? "" : String(v);
  }
  return out;
}

/** Body for create (`base` = {}) or a full-replace edit (`base` = the stored row, so unknown fields survive). */
export function scholarshipBody(f: Get, base: Row = {}): Row {
  const out: Row = { ...base };
  for (const field of SCHOLARSHIP_FIELDS) {
    const v = f(field.name);
    out[keyIn(base, field.keys)] = field.kind === "paise" ? paise(v) : orNull(v);
  }
  if (f("level") !== "STATE") out[keyIn(base, ["stateName", "state"])] = null;
  return out;
}

export function checkScholarship(f: Get): string | null {
  if (!f("name") || f("name").length > 200) return "Enter the scholarship name (up to 200 characters).";
  if (!SCHOLARSHIP_LEVELS.includes(f("level"))) return "Choose Central, State or Private.";
  if (f("level") === "STATE" && !f("stateName")) return "Enter the state for a state scholarship.";
  if (f("maxAmount") && !isRupees(f("maxAmount"))) return "Enter the amount in whole rupees.";
  if (f("deadline") && !isDate(f("deadline"))) return "That deadline isn't a valid date.";
  if (f("url") && !isHttpUrl(f("url"))) return "The official link must start with https:// or http://.";
  if (f("eligibility").length > 2000) return "Keep eligibility under 2,000 characters.";
  return null;
}

/* ---------- rankings: POST /admin/colleges/{id}/rankings ---------- */

/** NIRF publishes a rank; NAAC and NBA publish a grade or status. */
export const RANKING_AGENCIES = [
  { code: "NIRF", label: "NIRF (rank)", graded: false },
  { code: "NAAC", label: "NAAC (grade)", graded: true },
  { code: "NBA", label: "NBA (accreditation)", graded: true },
];
export const RANKING_CATEGORIES = ["Overall", "University", "College", "Engineering", "Management", "Medical", "Pharmacy", "Law", "Architecture", "Dental", "Research"];

export function checkRanking(f: Get): string | null {
  const agency = RANKING_AGENCIES.find((a) => a.code === f("agency"));
  if (!agency) return "Choose NIRF, NAAC or NBA.";
  const year = Number(f("year"));
  if (!Number.isInteger(year) || year < 1994 || year > new Date().getFullYear() + 1) return "Enter the ranking year, e.g. 2026.";
  if (!agency.graded && !/^[1-9]\d{0,3}$/.test(f("rank"))) return "Enter the NIRF rank as a whole number.";
  if (agency.graded && (!f("grade") || f("grade").length > 40)) return `Enter the ${agency.code} grade, e.g. A++ or Accredited.`;
  if (f("category").length > 60) return "Keep the category short, e.g. Engineering.";
  return null;
}

export const rankingBody = (f: Get): Row => {
  const graded = RANKING_AGENCIES.find((a) => a.code === f("agency"))?.graded;
  return {
    agency: f("agency"),
    category: orNull(f("category")),
    year: Number(f("year")),
    rank: graded ? null : Number(f("rank")),
    grade: graded ? f("grade") : null,
  };
};

/* ---------- contracts: POST /colleges/{id}/contracts (OPS / SUPER_ADMIN only) ---------- */

export const COMMISSION_MODELS = [
  { code: "PERCENTAGE", label: "Percent of fee" },
  { code: "FLAT", label: "Flat amount" },
];
export const EARN_EVENTS = [
  { code: "REGISTRATION", label: "When the student registers" },
  { code: "ADMISSION", label: "When admission is confirmed" },
  { code: "FIRST_YEAR_FEE", label: "When the first-year fee is paid" },
];

export function checkContract(f: Get): string | null {
  if (!COMMISSION_MODELS.some((m) => m.code === f("commissionModel"))) return "Choose how commission is calculated.";
  if (!EARN_EVENTS.some((e) => e.code === f("earnEvent"))) return "Choose when commission is earned.";
  const v = f("commissionValue");
  if (f("commissionModel") === "PERCENTAGE" && !(/^\d{1,2}(\.\d{1,2})?$|^100$/.test(v) && Number(v) > 0)) return "Enter a commission percent between 0.01 and 100.";
  if (f("commissionModel") === "FLAT" && !(isRupees(v) && Number(v) > 0)) return "Enter the flat commission in whole rupees.";
  for (const k of ["registrationDiscountCap", "firstYearDiscountCap"]) if (f(k) && !isRupees(f(k))) return "Enter discount caps in whole rupees.";
  if (!isDate(f("validFrom"))) return "Enter the date the contract starts.";
  if (f("validTo") && (!isDate(f("validTo")) || f("validTo") < f("validFrom"))) return "The end date must be on or after the start date.";
  return null;
}

export const contractBody = (f: Get): Row => ({
  commissionModel: f("commissionModel"),
  earnEvent: f("earnEvent"),
  commissionPercent: f("commissionModel") === "PERCENTAGE" ? Number(f("commissionValue")) : null,
  commissionPaise: f("commissionModel") === "FLAT" ? paise(f("commissionValue")) : null,
  registrationDiscountCapPaise: paise(f("registrationDiscountCap")),
  firstYearDiscountCapPaise: paise(f("firstYearDiscountCap")),
  validFrom: f("validFrom"),
  validTo: orNull(f("validTo")),
});

/* ---------- notification templates: POST /admin/notifications/templates (always a new DRAFT version) ---------- */

/** SMS, WhatsApp and push have no provider yet: sends on them are logged SUPPRESSED, but templates can be prepared. */
export const TEMPLATE_CHANNELS = ["EMAIL", "IN_APP", "SMS", "WHATSAPP", "PUSH"];
export const TEMPLATE_LANGUAGES = [{ code: "en", label: "English" }, { code: "hi", label: "Hindi" }];
export const TEMPLATE_CATEGORIES = ["TRANSACTIONAL", "REMINDER", "MARKETING"];

const PLACEHOLDER = /\{\{\s*[A-Za-z][A-Za-z0-9_.]*\s*\}\}/g;
/** Variable names used in a template text, e.g. "Hi {{studentName}}" → ["studentName"]. */
export const templateVariables = (text: string) => [...new Set([...text.matchAll(PLACEHOLDER)].map((m) => m[0].replace(/[{}\s]/g, "")))];

export function checkTemplate(f: Get): string | null {
  if (!/^[A-Z][A-Z0-9_]{1,63}$/.test(f("code"))) return "Use a code like APPLICATION_SUBMITTED (capitals, digits and _).";
  if (!TEMPLATE_CHANNELS.includes(f("channel"))) return "Choose a channel.";
  if (!TEMPLATE_LANGUAGES.some((l) => l.code === f("language"))) return "Choose a language.";
  if (!TEMPLATE_CATEGORIES.includes(f("category"))) return "Choose a category.";
  if (["EMAIL", "PUSH", "IN_APP"].includes(f("channel")) && !f("subject")) return "Email, push and in-app messages need a subject or title.";
  if (f("subject").length > 200) return "Keep the subject under 200 characters.";
  if (!f("body") || f("body").length > 20000) return "Write the message body (up to 20,000 characters).";
  if (f("channel") === "SMS" && !/^\d{10,25}$/.test(f("dltTemplateId"))) return "SMS templates need their DLT template ID (digits only).";
  // A broken placeholder like {{name} or {{ 1st }} would block every send later, so catch it now.
  for (const text of [f("subject"), f("body")]) {
    const opened = (text.match(/\{\{/g) ?? []).length, closed = (text.match(/\}\}/g) ?? []).length;
    if (opened !== closed || opened !== (text.match(PLACEHOLDER) ?? []).length) return "A {{variable}} placeholder is broken. Use letters, digits and _ inside double braces, e.g. {{studentName}}.";
  }
  return null;
}

export const templateBody = (f: Get): Row => ({
  code: f("code"),
  channel: f("channel"),
  language: f("language"),
  category: f("category"),
  subject: orNull(f("subject")),
  body: f("body"),
  dltTemplateId: f("channel") === "SMS" ? f("dltTemplateId") : null,
});

/** Form values for "new version from this one". */
export const templateFormValues = (row: Row): Record<string, string> => {
  const t = (...keys: string[]) => { for (const k of keys) if (typeof row[k] === "string") return row[k] as string; return ""; };
  return {
    code: t("code", "templateCode"), channel: t("channel"), language: t("language", "languageCode", "locale"),
    category: t("category"), subject: t("subject", "title"), body: t("body", "bodyTemplate", "content", "template"),
    dltTemplateId: t("dltTemplateId"),
  };
};
