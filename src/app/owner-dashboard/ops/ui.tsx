import Link from "next/link";
import type { ReactNode } from "react";
import { rupees } from "@/lib/format";
import { opsAction } from "./actions";
import s from "./ops.module.css";

type Row = Record<string, unknown>;

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DISPLAY_FIRST = [
  "name", "displayName", "title", "label", "email", "userEmail", "claimantName",
  "institutionName", "studentName", "parentName", "linkedStudentName", "scholarshipName",
  "applicationNo", "code", "slug", "landingPath", "templateCode", "courseName",
];

const isIdKey = (k: string) => k === "id" || k === "anonymousId" || /Id$/.test(k) || /Ids$/.test(k);

const looksLikeId = (v: unknown) => typeof v === "string" && UUID_RE.test(v);

/** Formats any API value for a table cell: dates, booleans, arrays and nested objects. Same shape as the original /admin/ui.tsx. */
export function cell(v: unknown): string {
  if (v === null || v === undefined || v === "") return "—";
  if (typeof v === "boolean") return v ? "Yes" : "No";
  if (typeof v === "string" && /^\d{4}-\d{2}-\d{2}T/.test(v)) {
    const d = new Date(v);
    if (!Number.isNaN(d.getTime())) return d.toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" });
  }
  if (Array.isArray(v)) return v.length ? v.map((x) => (typeof x === "object" ? JSON.stringify(x) : String(x))).join(", ") : "—";
  if (typeof v === "object") return JSON.stringify(v);
  return String(v);
}

/** The platform keeps money in paise: show `…Paise` numbers as rupees, and drop "Paise" from the label. */
const money = (k: string, v: unknown) => (k.endsWith("Paise") && typeof v === "number" ? rupees(v) : cell(v));
const label = (k: string) => k.replace(/Paise$/, "").replace(/([a-z])([A-Z])/g, "$1 $2").replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase());

function deriveKeys(rows: Row[], maxCols: number, omit: string[], columns?: string[]) {
  if (columns) return columns;
  const all = [...new Set(rows.flatMap((r) => Object.keys(r)))].filter((k) => !omit.includes(k));
  const human = all.filter((k) => {
    if (isIdKey(k)) return false;
    return !rows.every((r) => looksLikeId(r[k]) || r[k] == null || r[k] === "");
  });
  const preferred = DISPLAY_FIRST.filter((k) => human.includes(k));
  const rest = human.filter((k) => !preferred.includes(k));
  const keys = [...preferred, ...rest];
  return (keys.length ? keys : all.filter((k) => !isIdKey(k))).slice(0, maxCols);
}

/** Table for API rows. Human names come first; UUID columns stay hidden and are used only for links/actions. */
export function DataTable({ rows, actions, link, columns, omit = [], maxCols = 7, empty = "Nothing here." }: {
  rows: Row[]; actions?: (r: Row) => ReactNode; link?: (r: Row) => string | null;
  columns?: string[]; omit?: string[]; maxCols?: number; empty?: string;
}) {
  if (!rows.length) return <p className={s.empty}>{empty}</p>;
  const keys = deriveKeys(rows, maxCols, omit, columns);
  return (
    <div className={s.tableWrap}>
      <table className={s.table}>
        <thead><tr>{keys.map((k) => <th key={k} scope="col">{label(k)}</th>)}{actions && <th scope="col"><span className="sr-only">Actions</span></th>}</tr></thead>
        <tbody>
          {rows.map((r, i) => {
            const href = link?.(r);
            return (
              <tr key={String(r.id ?? r.anonymousId ?? r.code ?? i)}>
                {keys.map((k, j) => (
                  <td key={k} title={money(k, r[k])}>{j === 0 && href ? <Link href={href} className={s.rowLink}>{money(k, r[k])}</Link> : money(k, r[k])}</td>
                ))}
                {actions && <td className={s.rowActions}>{actions(r)}</td>}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/** Key/value list for one record. UUID fields stay hidden; operators work from names. */
export function Facts({ data }: { data: Row }) {
  const entries = Object.entries(data).filter(([k, v]) => !isIdKey(k) && !looksLikeId(v));
  return (
    <dl className={s.facts}>
      {entries.map(([k, v]) => <div key={k}><dt>{label(k)}</dt><dd>{money(k, v)}</dd></div>)}
    </dl>
  );
}

/** Success/error banner from the ?done= / ?error= an ops action redirects back with. */
export function Flash({ sp }: { sp: Record<string, string | string[] | undefined> }) {
  const done = typeof sp.done === "string" ? sp.done : null;
  const error = typeof sp.error === "string" ? sp.error : null;
  if (error) return <p className={s.error} role="alert">{error}</p>;
  if (done) return <p className={s.done} role="status">{done}</p>;
  return null;
}

/** A one-click ops operation: a tiny form posting to the allow-listed action. */
export function OpButton({ op, back, fields = {}, children, tone = "default" }: {
  op: string; back: string; fields?: Record<string, string>; children: ReactNode; tone?: "default" | "danger" | "primary";
}) {
  return (
    <form action={opsAction} className={s.opForm}>
      <input type="hidden" name="op" value={op} />
      <input type="hidden" name="back" value={back} />
      {Object.entries(fields).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      <button type="submit" className={s.op} data-tone={tone}>{children}</button>
    </form>
  );
}

/** Error state for a failed GET. */
export function LoadError({ message }: { message: string }) {
  return <p className={s.error} role="alert">{message}</p>;
}
