import Link from "next/link";
import type { ReactNode } from "react";
<<<<<<< HEAD:src/app/admin/ui.tsx
import { rupees } from "@/lib/format";
import { adminAction } from "./actions";
import s from "./admin.module.css";
=======
import { collegeAdminAction } from "./actions";
import s from "./college-admin.module.css";
>>>>>>> 3029c3b7f3a9d37ea824f5ae11a014ce0ab35d0b:src/app/college-admin/ui.tsx

type Row = Record<string, unknown>;

/** Formats any API value for a table cell: dates, booleans, arrays and nested objects. Same shape as /admin/ui.tsx's cell(). */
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

<<<<<<< HEAD:src/app/admin/ui.tsx
/**
 * Table for API rows whose exact fields the docs don't list: columns come from the data itself
 * (union of keys, `id` first, at most `maxCols`), so a different response shape still renders.
 */
export function DataTable({ rows, actions, link, columns, omit = [], maxCols = 7, empty = "Nothing here." }: {
  rows: Row[]; actions?: (r: Row) => ReactNode; link?: (r: Row) => string | null;
  /** Fixed columns in this order (the link goes on the first). Default: derived from the data, `id` first. */
  columns?: string[]; omit?: string[]; maxCols?: number; empty?: string;
=======
/** Table for API rows: columns come from the data itself (union of keys, id first, at most maxCols). */
export function DataTable({ rows, actions, link, maxCols = 7, empty = "Nothing here." }: {
  rows: Row[]; actions?: (r: Row) => ReactNode; link?: (r: Row) => string | null; maxCols?: number; empty?: string;
>>>>>>> 3029c3b7f3a9d37ea824f5ae11a014ce0ab35d0b:src/app/college-admin/ui.tsx
}) {
  if (!rows.length) return <p className={s.empty}>{empty}</p>;
  const keys = columns ?? [...new Set(rows.flatMap((r) => Object.keys(r)))].filter((k) => !omit.includes(k)).sort((a, b) => (a === "id" ? -1 : b === "id" ? 1 : 0)).slice(0, maxCols);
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

<<<<<<< HEAD:src/app/admin/ui.tsx
/** Rows from a list response: a plain array, or a page object with items/content. Non-objects are dropped. */
export function rowsOf(data: unknown): Row[] {
  const list = Array.isArray(data) ? data : data && typeof data === "object" ? ((data as Row).items ?? (data as Row).content ?? (data as Row).data) : null;
  return Array.isArray(list) ? list.filter((r): r is Row => !!r && typeof r === "object" && !Array.isArray(r)) : [];
}

/** Columns for rows of unknown shape: `first` (when present) lead, then the rest in data order, minus `omit`. */
export function columnsOf(rows: Row[], first: string[], omit: string[] = [], max = 7): string[] {
  const all = [...new Set(rows.flatMap((r) => Object.keys(r)))].filter((k) => !omit.includes(k));
  return [...first.filter((k) => all.includes(k)), ...all.filter((k) => !first.includes(k))].slice(0, max);
}

/** Previous / Page n / Next links for lists fetched with limit = page size + 1. */
export function Pager({ page, hasNext, href }: { page: number; hasNext: boolean; href: (p: number) => string }) {
  if (page <= 1 && !hasNext) return null;
  return (
    <div className={s.toolbar}>
      {page > 1 && <Link href={href(page - 1)}>← Previous</Link>}
      <span style={{ color: "var(--mute)", fontSize: 14 }}>Page {page}</span>
      {hasNext && <Link href={href(page + 1)}>Next →</Link>}
    </div>
  );
}

/** Key/value list for one record (e.g. an account), showing every field returned. */
=======
/** Key/value list for one record, showing every field returned. */
>>>>>>> 3029c3b7f3a9d37ea824f5ae11a014ce0ab35d0b:src/app/college-admin/ui.tsx
export function Facts({ data }: { data: Row }) {
  return (
    <dl className={s.facts}>
      {Object.entries(data).map(([k, v]) => <div key={k}><dt>{label(k)}</dt><dd>{money(k, v)}</dd></div>)}
    </dl>
  );
}

/** Success/error banner from the ?done= / ?error= a mutation redirects back with. */
export function Flash({ sp }: { sp: Record<string, string | string[] | undefined> }) {
  const done = typeof sp.done === "string" ? sp.done : null;
  const error = typeof sp.error === "string" ? sp.error : null;
  if (error) return <p className={s.error} role="alert">{error}</p>;
  if (done) return <p className={s.done} role="status">{done}</p>;
  return null;
}

/** A one-click operation: a tiny form posting to the allow-listed college-admin action. */
export function OpButton({ op, back, fields = {}, children, tone = "default" }: {
  op: string; back: string; fields?: Record<string, string>; children: ReactNode; tone?: "default" | "danger" | "primary";
}) {
  return (
    <form action={collegeAdminAction} className={s.opForm}>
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
