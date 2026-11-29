import Link from "next/link";
import type { ReactNode } from "react";
import { adminAction } from "./actions";
import s from "./admin.module.css";

type Row = Record<string, unknown>;

/** Formats any API value for a table cell: dates, booleans, arrays and nested objects. */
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

const label = (k: string) => k.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase());

/**
 * Table for API rows whose exact fields the docs don't list: columns come from the data itself
 * (union of keys, `id` first, at most `maxCols`), so a different response shape still renders.
 */
export function DataTable({ rows, actions, link, maxCols = 7, empty = "Nothing here." }: {
  rows: Row[]; actions?: (r: Row) => ReactNode; link?: (r: Row) => string | null; maxCols?: number; empty?: string;
}) {
  if (!rows.length) return <p className={s.empty}>{empty}</p>;
  const keys = [...new Set(rows.flatMap((r) => Object.keys(r)))].sort((a, b) => (a === "id" ? -1 : b === "id" ? 1 : 0)).slice(0, maxCols);
  return (
    <div className={s.tableWrap}>
      <table className={s.table}>
        <thead><tr>{keys.map((k) => <th key={k} scope="col">{label(k)}</th>)}{actions && <th scope="col"><span className="sr-only">Actions</span></th>}</tr></thead>
        <tbody>
          {rows.map((r, i) => {
            const href = link?.(r);
            return (
              <tr key={String(r.id ?? i)}>
                {keys.map((k, j) => (
                  <td key={k} title={cell(r[k])}>{j === 0 && href ? <Link href={href} className={s.rowLink}>{cell(r[k])}</Link> : cell(r[k])}</td>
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

/** Key/value list for one record (e.g. an account), showing every field returned. */
export function Facts({ data }: { data: Row }) {
  return (
    <dl className={s.facts}>
      {Object.entries(data).map(([k, v]) => <div key={k}><dt>{label(k)}</dt><dd>{cell(v)}</dd></div>)}
    </dl>
  );
}

/** Success/error banner from the ?done= / ?error= the admin action redirects back with. */
export function Flash({ sp }: { sp: Record<string, string | string[] | undefined> }) {
  const done = typeof sp.done === "string" ? sp.done : null;
  const error = typeof sp.error === "string" ? sp.error : null;
  if (error) return <p className={s.error} role="alert">{error}</p>;
  if (done) return <p className={s.done} role="status">{done}</p>;
  return null;
}

/** A one-click admin operation: a tiny form posting to the allow-listed admin action. */
export function OpButton({ op, back, fields = {}, children, tone = "default" }: {
  op: string; back: string; fields?: Record<string, string>; children: ReactNode; tone?: "default" | "danger" | "primary";
}) {
  return (
    <form action={adminAction} className={s.opForm}>
      <input type="hidden" name="op" value={op} />
      <input type="hidden" name="back" value={back} />
      {Object.entries(fields).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      <button type="submit" className={s.op} data-tone={tone}>{children}</button>
    </form>
  );
}

/** Error state for a failed admin GET. */
export function LoadError({ message }: { message: string }) {
  return <p className={s.error} role="alert">{message}</p>;
}
