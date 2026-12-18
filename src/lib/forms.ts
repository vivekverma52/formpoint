import "server-only";
import { cache } from "react";
import { backendFetch } from "./backend/services";
import type { ExamSummary } from "./backend/types";
import { FORM_DATES } from "./data/form-dates";
import { getExams } from "./exams";
import { mergeForms } from "./form-merge";
import type { FormsSnapshot } from "./form-status";

/** Forms for a page's first render, from the page cache. The browser then keeps them current through /api/forms. */
export const getForms = cache(async (): Promise<FormsSnapshot> => {
  const exams = await getExams();
  const now = Date.now();
  return { items: mergeForms(exams, FORM_DATES, now), asOf: exams ? now : null, now };
});

/** How long one backend answer is shared by every visitor. */
const SHARE_MS = 30_000;
let last: { exams: ExamSummary[]; at: number } | null = null;
let triedAt = 0;
let inflight: Promise<void> | null = null;

/**
 * Forms for /api/forms: asks the backend at most once every 30 seconds however many visitors are watching, and keeps
 * the last good answer while the backend is down (`asOf` then stops moving, which is how the page knows).
 * Deliberately not the Next data cache, which serves one stale answer before refreshing.
 */
export async function getLiveForms(): Promise<FormsSnapshot> {
  if (inflight || Date.now() - triedAt >= SHARE_MS) {
    inflight ??= backendFetch<ExamSummary[]>("autofill", "/exams", { cache: "no-store" })
      .then((rows) => { if (Array.isArray(rows)) last = { exams: rows, at: Date.now() }; })
      .catch(() => undefined)
      .finally(() => { triedAt = Date.now(); inflight = null; });
    await inflight;
  }
  const now = Date.now();
  return { items: mergeForms(last?.exams ?? null, FORM_DATES, now), asOf: last?.at ?? null, now };
}
