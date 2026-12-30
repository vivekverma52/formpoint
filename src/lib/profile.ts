/**
 * Student profile data (autofill-service): the details the browser extension fills into exam forms.
 * Bearer-authenticated reads for the signed-in student, plus public reference lookups for dropdowns.
 */
import "server-only";
import { cache } from "react";
import { ApiError, backendFetch } from "./backend/services";
import type { AutofillProfile, EntranceScore, RefOption } from "./backend/types";
import { toRefOptions } from "./backend/types";

/** The student's profile, or null if none exists yet (a brand-new account). Throws if the service is down. */
export const getProfile = cache(async (token: string): Promise<AutofillProfile | null> => {
  try {
    return await backendFetch<AutofillProfile>("autofill", "/autofill-profile", { token });
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) return null;
    throw e;
  }
});

export async function getEntranceScores(token: string): Promise<EntranceScore[]> {
  const rows = await backendFetch<EntranceScore[]>("autofill", "/entrance-scores", { token });
  return Array.isArray(rows) ? rows : [];
}

/** Reference lists for dropdowns (public, cached a day). Empty when unavailable: the field falls back to free text. */
export const getRef = cache(async (kind: "states" | "categories" | "boards"): Promise<RefOption[]> => {
  try {
    const rows = await backendFetch<unknown>("autofill", `/ref/${kind}`, { next: { revalidate: 86400, tags: [`ref:${kind}`] } });
    return toRefOptions(rows).sort((a, b) => a.name.localeCompare(b.name));
  } catch {
    return [];
  }
});

/**
 * Profile completeness: what the most common exam and college forms need. Each section scores the share of its
 * key fields that are filled (partial credit), weighted by how often forms ask for it; `percent` is the
 * weighted total. A section is "done" when all its key fields are filled.
 */
export function completeness(p: AutofillProfile | null) {
  const has = (v: unknown) => v !== null && v !== undefined && v !== "";
  const share = (vals: unknown[]) => vals.filter(has).length / vals.length;
  const doc = (t: string) => (p?.documents?.some((d) => d.docType === t) ? 1 : 0);
  const perm = p?.addresses?.find((a) => a.type === "PERMANENT");
  const edu = (level: string) => p?.education?.find((e) => e.level === level);
  const marks = (e: ReturnType<typeof edu>) => (e && (has(e.percentage) || has(e.marksObtained)) ? 1 : null);
  const c10 = edu("CLASS_10"), c12 = edu("CLASS_12");
  const raw = [
    { key: "personal", label: "Student and parent details", href: "/profile/personal", weight: 25,
      // First name is the one required name part; profiles saved before the split only have fullName.
      score: p ? share([p.firstName || p.fullName, p.dateOfBirth, p.gender, p.categoryCode, p.fatherName, p.motherName, p.domicileStateCode]) : 0 },
    { key: "address", label: "Permanent address", href: "/profile/address", weight: 15,
      score: perm ? share([perm.line1, perm.city, perm.stateCode, perm.pincode, perm.district ?? perm.districtId]) : 0 },
    { key: "class10", label: "Class 10 details", href: "/profile/education", weight: 15,
      score: c10 ? share([c10.boardName ?? c10.boardId, c10.institutionName, c10.passingYear, marks(c10)]) : 0 },
    { key: "class12", label: "Class 12 details", href: "/profile/education", weight: 15,
      score: c12 ? share([c12.boardName ?? c12.boardId, c12.institutionName, c12.passingYear, marks(c12)]) : 0 },
    { key: "photo", label: "Photo", href: "/profile/documents", weight: 15, score: doc("PHOTO") },
    { key: "signature", label: "Signature", href: "/profile/documents", weight: 15, score: doc("SIGNATURE") },
  ];
  const items = raw.map((i) => ({ ...i, done: i.score >= 1 }));
  const totalWeight = items.reduce((n, i) => n + i.weight, 0);
  const percent = Math.round(items.reduce((n, i) => n + i.weight * i.score, 0) / totalWeight * 100);
  const next = items.find((i) => !i.done) ?? null;
  return { items, done: items.filter((i) => i.done).length, total: items.length, percent, next };
}
