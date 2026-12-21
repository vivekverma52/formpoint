/**
 * Exam catalog: live data from autofill-service (GET /exams, /exams/{code}). Public, cached.
 * Form dates and statuses are read through lib/form-merge.ts, which adds the frontend's dates where this has none.
 */
import "server-only";
import { cache } from "react";
import { ApiError, backendFetch } from "./backend/services";
import type { ExamDetail, ExamSummary } from "./backend/types";

/** Form dates must show up soon after they're edited, in the Forms menu and exam pages as well as on the live board. */
const EXAMS_FRESH_S = 60;

export const getExams = cache(async (): Promise<ExamSummary[] | null> => {
  try {
    const rows = await backendFetch<ExamSummary[]>("autofill", "/exams", { next: { revalidate: EXAMS_FRESH_S, tags: ["exams"] } });
    return Array.isArray(rows) ? rows : [];
  } catch {
    return null; // unavailable: callers fall back
  }
});

/** One exam, or null if it doesn't exist. Throws only when the service is unreachable. */
export const getExam = cache(async (code: string): Promise<ExamDetail | null> => {
  try {
    return await backendFetch<ExamDetail>("autofill", `/exams/${encodeURIComponent(code)}`, { next: { revalidate: EXAMS_FRESH_S, tags: [`exam:${code}`] } });
  } catch (e) {
    if (e instanceof ApiError && (e.status === 404 || e.status === 400)) return null;
    throw e;
  }
});

export const examName = (e: Pick<ExamSummary, "shortName" | "name">) => e.shortName || e.name;
