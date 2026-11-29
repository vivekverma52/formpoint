/**
 * Exam catalog: live data from autofill-service (GET /exams, /exams/{code}). Public, cached.
 * Also turns exam form dates into the rows the Forms board shows (closing soon / upcoming / closed).
 */
import "server-only";
import { cache } from "react";
import { ApiError, backendFetch } from "./backend/services";
import type { ExamDetail, ExamSummary } from "./backend/types";
import { DEADLINES } from "./data/sample";

/** One row on the Forms board. */
export interface FormItem {
  title: string;
  by: string;
  /** YYYY-MM-DD the row is grouped by (closing date for open forms, opening date for upcoming ones). */
  date: string;
  /** Official application form, when known. */
  href?: string;
  /** Short note, e.g. the extension's "Autofill available". */
  note?: string;
}

export const getExams = cache(async (): Promise<ExamSummary[] | null> => {
  try {
    const rows = await backendFetch<ExamSummary[]>("autofill", "/exams", { next: { revalidate: 1800, tags: ["exams"] } });
    return Array.isArray(rows) ? rows : [];
  } catch {
    return null; // unavailable: callers fall back
  }
});

/** One exam, or null if it doesn't exist. Throws only when the service is unreachable. */
export const getExam = cache(async (code: string): Promise<ExamDetail | null> => {
  try {
    return await backendFetch<ExamDetail>("autofill", `/exams/${encodeURIComponent(code)}`, { next: { revalidate: 1800, tags: [`exam:${code}`] } });
  } catch (e) {
    if (e instanceof ApiError && (e.status === 404 || e.status === 400)) return null;
    throw e;
  }
});

export const examName = (e: Pick<ExamSummary, "shortName" | "name">) => e.shortName || e.name;
const day = (iso: string | null) => (iso ? iso.slice(0, 10) : null);

/** Exam cycles → Forms board rows: an open/closed form is dated by its closing day, an upcoming one by its opening day. */
export function examsToFormItems(exams: ExamSummary[]): FormItem[] {
  const items: FormItem[] = [];
  for (const e of exams) {
    const closes = day(e.formClosesAt);
    const opens = day(e.formOpensAt);
    const base = { by: e.conductedBy, href: e.formLink || e.officialUrl || undefined, note: e.extension?.recommend ? e.extension.message : undefined };
    if (e.cycleStatus === "UPCOMING" && opens) items.push({ ...base, title: `${examName(e)} form opens`, date: opens });
    else if (closes) items.push({ ...base, title: `${examName(e)} form closes`, date: closes });
  }
  return items;
}

/**
 * Rows for the Forms board: live exam cycles when the catalog is reachable and has dates,
 * otherwise the illustrative sample (and `sample: true` so the UI can say so).
 */
export const getFormItems = cache(async (): Promise<{ items: FormItem[]; sample: boolean }> => {
  const exams = await getExams();
  const live = exams ? examsToFormItems(exams) : [];
  if (live.length) return { items: live, sample: false };
  return { items: DEADLINES.map((d) => ({ title: d.title, by: d.by, date: d.date })), sample: true };
});
