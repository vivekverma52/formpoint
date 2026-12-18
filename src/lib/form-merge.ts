import type { ExamSummary } from "./backend/types";
import type { FormDates } from "./data/form-dates";
import { formState, type FormItem, type FormWindow } from "./form-status";

/**
 * Joins the two sources of form dates, exam by exam:
 *   1. The backend (GET /exams), whenever it has an opening or closing date, or says the form is open or closed.
 *   2. Otherwise the frontend list (data/form-dates.ts).
 * So nothing has to be switched over: the moment the backend gets dates for an exam, they replace the frontend's.
 */

const DECIDED = new Set(["OPEN", "FORM_OPEN", "CLOSED", "FORM_CLOSED", "EXAM_DONE", "RESULT_OUT"]);
const backendDecides = (e: ExamSummary) => Boolean(e.formOpensAt || e.formClosesAt || DECIDED.has(e.cycleStatus?.toUpperCase() ?? ""));

/** One exam's form window, and which source it came from. */
export function examWindow(e: ExamSummary, list: readonly FormDates[]): FormWindow & { source: FormItem["source"]; href?: string } {
  const own = backendDecides(e) ? undefined : list.find((f) => f.code === e.code);
  return own
    ? { opens: own.opens, closes: own.closes, status: own.status ?? e.cycleStatus, source: "frontend", href: own.href }
    : { opens: e.formOpensAt, closes: e.formClosesAt, status: e.cycleStatus, source: "backend" };
}

/** Board rows: every exam something is known about. `exams` is null when the backend can't be reached. */
export function mergeForms(exams: readonly ExamSummary[] | null, list: readonly FormDates[], now: number): FormItem[] {
  const rows: FormItem[] = (exams ?? []).map((e) => {
    const { href, ...w } = examWindow(e, list);
    return {
      code: e.code, name: e.shortName || e.name, by: e.conductedBy, ...w,
      href: href || e.formLink || e.officialUrl || undefined,
      note: e.extension?.recommend ? e.extension.message : undefined,
    };
  });
  const known = new Set(rows.map((r) => r.code));
  // Exams the backend doesn't list yet (or all of them, while it's unreachable) come from the frontend list alone.
  for (const f of list) {
    if (!known.has(f.code)) rows.push({ code: f.code, name: f.name, by: f.by, opens: f.opens, closes: f.closes, status: f.status, href: f.href, source: "frontend" });
  }
  return rows.filter((r) => formState(r, now) !== null);
}

const norm = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, "");

/** Looks up a form window by the name shown in the Forms menu ("JEE Main", "CUET UG"). */
export function windowsByName(exams: readonly ExamSummary[] | null, list: readonly FormDates[]): (label: string) => FormWindow | undefined {
  const map = new Map<string, FormWindow>();
  for (const f of list) for (const k of [f.name, f.code]) map.set(norm(k), { opens: f.opens, closes: f.closes, status: f.status });
  for (const e of exams ?? []) {
    const { opens, closes, status } = examWindow(e, list);
    if (opens || closes || status) for (const k of [e.shortName, e.code]) if (k) map.set(norm(k), { opens, closes, status });
  }
  return (label) => map.get(norm(label));
}
