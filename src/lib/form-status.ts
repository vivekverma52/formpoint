/**
 * Where an application form stands right now: closing soon, open, upcoming or closed.
 * One set of rules for the homepage board, /forms, the exam pages and the Forms menu. Pure functions, safe in the
 * browser and on the server; `now` is always passed in, so the same rules run on the server's clock, the visitor's
 * clock and in tests.
 */

export type FormState = "closing" | "open" | "upcoming" | "closed";

/** An open form counts as "closing soon" once it has this many days (or fewer) left. */
export const CLOSING_SOON_DAYS = 15;

/**
 * A form's window. `opens` / `closes` are ISO instants ("2027-03-31T18:29:00Z") or plain Indian calendar dates
 * ("2027-03-31"): a plain opening date means midnight IST, a plain closing date means the end of that day.
 */
export interface FormWindow {
  opens?: string | null;
  closes?: string | null;
  /** The backend's cycleStatus (or the same word typed in the frontend list). Only used when the dates can't decide. */
  status?: string | null;
}

/** One row on the forms board. */
export interface FormItem extends FormWindow {
  code: string;
  name: string;
  by: string;
  /** Official form or website. */
  href?: string;
  /** Short note, e.g. the extension's "Autofill available". */
  note?: string;
  /** Where the dates came from. The backend wins as soon as it has dates for the exam. */
  source: "backend" | "frontend";
}

/** What /api/forms returns, and what the pages pass to the board for the first render. */
export interface FormsSnapshot {
  items: FormItem[];
  /** When the backend last answered (ms since 1970), or null if it hasn't. */
  asOf: number | null;
  /** The server's clock when this was sent, so a wrong device clock can't move forms between columns. */
  now: number;
}

const DAY = 86_400_000;
const HOUR = 3_600_000;
const IST = 330 * 60_000;

/** Milliseconds for a window edge, or null when missing or unreadable. */
export function edge(value: string | null | undefined, which: "opens" | "closes"): number | null {
  if (!value) return null;
  const plain = /^\d{4}-\d{2}-\d{2}$/.test(value);
  const t = Date.parse(plain ? `${value}T${which === "opens" ? "00:00:00" : "23:59:59.999"}+05:30` : value);
  return Number.isNaN(t) ? null : t;
}

/** The backend's words (FORM_OPEN, ANNOUNCED, EXAM_DONE…) and the older OPEN / UPCOMING / CLOSED, reduced to three. */
function statusState(status: string | null | undefined): "open" | "upcoming" | "closed" | null {
  switch (status?.toUpperCase()) {
    case "OPEN": case "FORM_OPEN": return "open";
    case "UPCOMING": case "ANNOUNCED": return "upcoming";
    case "CLOSED": case "FORM_CLOSED": case "EXAM_DONE": case "RESULT_OUT": return "closed";
    default: return null; // unknown words never put a form on the board by themselves
  }
}

/** Where the form stands at `now`, or null when nothing is known about it (it then stays off the board). */
export function formState(w: FormWindow, now: number): FormState | null {
  const opens = edge(w.opens, "opens"), closes = edge(w.closes, "closes"), said = statusState(w.status);
  if (closes !== null && now >= closes) return "closed";
  if (opens !== null && now < opens) return "upcoming";
  if (closes !== null) {
    if (opens === null && said === "upcoming") return "upcoming"; // last date known, opening date not announced
    return closes - now <= CLOSING_SOON_DAYS * DAY ? "closing" : "open";
  }
  if (opens !== null) return said === "closed" ? "closed" : "open"; // opened, closing date not announced
  return said;
}

const istDay = (t: number) => Math.floor((t + IST) / DAY);
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** An instant's Indian calendar parts. Formatted by hand so the server and every browser print exactly the same text. */
const ist = (t: number) => { const d = new Date(t + IST); return { d: d.getUTCDate(), m: MONTHS[d.getUTCMonth()] ?? "", h: d.getUTCHours(), min: d.getUTCMinutes(), iso: d.toISOString().slice(0, 10) }; };
const time = (t: number) => { const { h, min } = ist(t); return `${h % 12 || 12}:${String(min).padStart(2, "0")} ${h < 12 ? "am" : "pm"}`; };
const shortDate = (t: number) => { const { d, m } = ist(t); return `${d} ${m}`; };

/** "in 3 days", "tomorrow", "today, 5:00 pm" (or "in 20 min" in the last hour), counted in Indian calendar days. */
function when(t: number, now: number): string {
  const days = istDay(t) - istDay(now);
  if (t - now < HOUR) return `in ${Math.max(1, Math.ceil((t - now) / 60_000))} min`;
  return days <= 0 ? `today, ${time(t)}` : days === 1 ? "tomorrow" : `in ${days} days`;
}

/** One line for a form: "Closes in 3 days", "Opens tomorrow", "Closed 22 Nov", "Dates awaited". */
export function formLine(w: FormWindow, now: number): string {
  const state = formState(w, now), opens = edge(w.opens, "opens"), closes = edge(w.closes, "closes");
  if (state === "closed") return closes !== null ? `Closed ${shortDate(closes)}` : "Closed";
  if (state === "upcoming") return opens !== null ? `Opens ${when(opens, now)}` : "Dates awaited";
  if (state === "open" || state === "closing") return closes !== null ? `Closes ${when(closes, now)}` : "Closing date to be announced";
  return "";
}

/** Short status badge: "Open · 16 days left", "Opens in 5 days", "Closed"; null when nothing is known. */
export function formBadge(w: FormWindow, now: number): { tone: "open" | "soon" | "closed"; text: string } | null {
  const state = formState(w, now), opens = edge(w.opens, "opens"), closes = edge(w.closes, "closes");
  if (state === null) return null;
  if (state === "closed") return { tone: "closed", text: "Closed" };
  if (state === "upcoming") return { tone: "soon", text: opens !== null ? `Opens ${when(opens, now)}` : "Dates awaited" };
  if (closes === null) return { tone: "open", text: "Open" };
  const left = istDay(closes) - istDay(now);
  return { tone: "open", text: left <= 0 ? "Open · last day" : `Open · ${left} ${left === 1 ? "day" : "days"} left` };
}

/** The date a row shows and is sorted by: the closing date once open or closed, the opening date before that. */
export function keyDate(w: FormWindow, now: number): number | null {
  const opens = edge(w.opens, "opens"), closes = edge(w.closes, "closes");
  return formState(w, now) === "upcoming" ? opens : closes ?? opens;
}

/** Day and month for the date tile, in IST: { day: "22", month: "NOV" }. */
export function dateTile(t: number) {
  const { d, m, iso } = ist(t);
  return { day: String(d).padStart(2, "0"), month: m.toUpperCase(), iso };
}

/** Splits forms into the board's four columns: soonest date first, undated ones last, most recently closed first. */
export function groupForms(items: FormItem[], now: number): Record<FormState, FormItem[]> {
  const out: Record<FormState, FormItem[]> = { closing: [], open: [], upcoming: [], closed: [] };
  for (const i of items) { const st = formState(i, now); if (st) out[st].push(i); }
  const dir = { closing: 1, open: 1, upcoming: 1, closed: -1 } as const;
  for (const k of Object.keys(out) as FormState[]) {
    out[k].sort((a, b) => {
      const x = keyDate(a, now), y = keyDate(b, now);
      if (x === null || y === null) return x === y ? a.name.localeCompare(b.name) : x === null ? 1 : -1;
      return (x - y) * dir[k] || a.name.localeCompare(b.name);
    });
  }
  return out;
}
