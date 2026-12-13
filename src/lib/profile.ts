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
export async function getProfile(token: string): Promise<AutofillProfile | null> {
  try {
    return await backendFetch<AutofillProfile>("autofill", "/autofill-profile", { token });
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) return null;
    throw e;
  }
}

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

/** Profile completeness for the overview checklist: what the most common forms need. */
export function completeness(p: AutofillProfile | null) {
  const has = (v: unknown) => v !== null && v !== undefined && v !== "";
  const doc = (t: string) => Boolean(p?.documents.some((d) => d.docType === t));
  const items = [
    { key: "personal", label: "Personal details", href: "/profile/personal", done: Boolean(p && has(p.fullName) && has(p.dateOfBirth) && has(p.gender) && has(p.categoryCode)) },
    { key: "address", label: "Permanent address", href: "/profile/address", done: Boolean(p?.addresses.some((a) => a.type === "PERMANENT" && has(a.line1) && has(a.pincode))) },
    { key: "class10", label: "Class 10 details", href: "/profile/education", done: Boolean(p?.education.some((e) => e.level === "CLASS_10" && has(e.passingYear))) },
    { key: "class12", label: "Class 12 details", href: "/profile/education", done: Boolean(p?.education.some((e) => e.level === "CLASS_12" && has(e.passingYear))) },
    { key: "photo", label: "Photo", href: "/profile/documents", done: doc("PHOTO") },
    { key: "signature", label: "Signature", href: "/profile/documents", done: doc("SIGNATURE") },
  ];
  return { items, done: items.filter((i) => i.done).length, total: items.length };
}
