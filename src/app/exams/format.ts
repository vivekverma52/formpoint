import type { CycleStatus, ExamSummary } from "@/lib/backend/types";

export const STATUS_LABEL: Record<CycleStatus, string> = { OPEN: "Form open", UPCOMING: "Opens soon", CLOSED: "Closed" };

export const TIER_LABEL: Record<string, string> = { AUTOFILL: "Autofill available", GUIDED: "Partial autofill", MANUAL_ONLY: "Fill on the portal" };

/** "2027-01-22T…" → "22 Jan 2027" (dates are shown in IST). */
export function formatDate(iso: string | null) {
  if (!iso) return null;
  const d = iso.length <= 10 ? new Date(`${iso}T00:00:00+05:30`) : new Date(iso);
  return Number.isNaN(d.getTime()) ? null : d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });
}

/** Label for the extension support badge, preferring the backend's own message. */
export const tierText = (e: ExamSummary) => (e.extension?.tier ? TIER_LABEL[e.extension.tier] ?? e.extension.message : e.extension?.message) || null;

/** "ENGINEERING" → "Engineering". */
export const pretty = (v: string | null | undefined) => (v ? v.charAt(0) + v.slice(1).toLowerCase().replace(/_/g, " ") : "");
