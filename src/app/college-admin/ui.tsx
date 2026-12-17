import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Suspense, type ReactNode } from "react";
import { table as t } from "@/components/console/kit";
import { SubmitButton } from "@/components/console/SubmitButton";
import { SuccessToast } from "@/components/console/SuccessToast";
import { Alert } from "@/components/shadcn/alert";
import { buttonVariants } from "@/components/shadcn/button";
import { rupees } from "@/lib/format";
import { cn } from "@/lib/utils";
import { collegeAdminAction } from "./actions";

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
export const label = (k: string) => k.replace(/Paise$/, "").replace(/([a-z])([A-Z])/g, "$1 $2").replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase());

/** Raw database identifiers (the row's own id, or a foreign key like courseId/institutionId): meaningless to a
 *  human reader, so auto-derived columns and fact lists never show them. Still usable internally (links, hidden
 *  form fields) and still shown when a caller names it explicitly via `columns`. */
const isIdKey = (k: string) => k === "id" || /Id$/.test(k);

/** Columns holding a fixed set of values (FULL_TIME, REGISTRATION_FEE…): shown as words, not codes. */
const ENUM_KEYS = new Set(["mode", "admissionProcess", "appliesTo", "discountType", "channel", "quota", "component", "institutionType", "ownership", "commissionModel", "type"]);
const words = (v: string) => v.charAt(0) + v.slice(1).toLowerCase().replace(/_/g, " ");

/** Enum-ish status values (ACTIVE, PAUSED, FEE_PAID…) read better as a coloured pill. */
const STATUS_KEYS = new Set(["status", "state", "stage"]);
const statusTone = (v: string) =>
  /^(ACTIVE|PUBLISHED|VERIFIED|APPROVED|PAID|FEE_PAID|ENROLLED|OFFERED|SEAT_CONFIRMED|WON)$/.test(v) ? "bg-success/12 text-success"
  : /^(PENDING|DRAFT|PAUSED|SUBMITTED|UNDER_REVIEW|SCHEDULED)$/.test(v) ? "bg-warning/14 text-warning"
  : /^(EXPIRED|REJECTED|CANCELLED|WITHDRAWN|REVOKED|LOST|INACTIVE)$/.test(v) ? "bg-destructive/12 text-destructive"
  : "bg-muted text-soft";

function Value({ k, v }: { k: string; v: unknown }) {
  if (STATUS_KEYS.has(k) && typeof v === "string" && v) {
    return <span className={cn("inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap", statusTone(v))}>{words(v)}</span>;
  }
  if (ENUM_KEYS.has(k) && typeof v === "string" && /^[A-Z][A-Z0-9_]*$/.test(v)) return <>{words(v)}</>;
  return <>{money(k, v)}</>;
}

/**
 * Table for API rows whose exact fields the docs don't list: columns come from the data itself
 * (union of keys minus raw ids, at most `maxCols`), so a different response shape still renders.
 */
export function DataTable({ rows, actions, link, columns, omit = [], maxCols = 7, empty = "Nothing here." }: {
  rows: Row[]; actions?: (r: Row) => ReactNode; link?: (r: Row) => string | null;
  /** Fixed columns in this order (the link goes on the first). Default: derived from the data, ids omitted. */
  columns?: string[]; omit?: string[]; maxCols?: number; empty?: ReactNode;
}) {
  if (!rows.length) return <p className="m-0 rounded-2xl border border-dashed border-input bg-muted/30 px-6 py-8 text-center text-sm text-muted-foreground">{empty}</p>;
  const keys = columns ?? [...new Set(rows.flatMap((r) => Object.keys(r)))].filter((k) => !omit.includes(k) && !isIdKey(k)).slice(0, maxCols);
  return (
    <div className={t.wrap}>
      <table className={t.table}>
        <thead><tr>{keys.map((k) => <th key={k} scope="col" className={t.th}>{label(k)}</th>)}{actions && <th scope="col" className={t.th}><span className="sr-only">Actions</span></th>}</tr></thead>
        <tbody>
          {rows.map((r, i) => {
            const href = link?.(r);
            return (
              <tr key={String(r.id ?? i)} className={t.row}>
                {keys.map((k, j) => (
                  <td key={k} title={money(k, r[k])} className={cn(t.td, "max-w-[280px] truncate")}>
                    {j === 0 && href
                      ? <Link href={href} className="font-semibold text-primary hover:underline">{money(k, r[k])}</Link>
                      : <Value k={k} v={r[k]} />}
                  </td>
                ))}
                {actions && <td className={cn(t.td, "whitespace-nowrap [&>*+*]:ml-1.5")}>{actions(r)}</td>}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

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
  const btn = buttonVariants({ variant: "outline", size: "sm" });
  return (
    <nav className="flex items-center justify-end gap-2" aria-label="Pages">
      {page > 1 ? <Link href={href(page - 1)} className={btn} rel="prev"><ChevronLeft aria-hidden /> Previous</Link> : null}
      <span className="px-2 text-sm text-muted-foreground tabular-nums">Page {page}</span>
      {hasNext ? <Link href={href(page + 1)} className={btn} rel="next">Next <ChevronRight aria-hidden /></Link> : null}
    </nav>
  );
}

/** Key/value list for one record (e.g. an account), showing every field returned. */
export function Facts({ data }: { data: Row }) {
  return (
    <dl className="m-0 grid gap-x-6 gap-y-4 sm:grid-cols-2 xl:grid-cols-3">
      {Object.entries(data).filter(([k]) => !isIdKey(k)).map(([k, v]) => (
        <div key={k} className="min-w-0">
          <dt className="text-xs font-medium text-muted-foreground">{label(k)}</dt>
          <dd className="m-0 mt-0.5 text-[15px] font-medium [overflow-wrap:anywhere] text-foreground"><Value k={k} v={v} /></dd>
        </div>
      ))}
    </dl>
  );
}

/** Result of a mutation's ?done= / ?error= redirect: success as a toast, an error inline (never both). */
export function Flash({ sp }: { sp: Record<string, string | string[] | undefined> }) {
  const done = typeof sp.done === "string" ? sp.done : null;
  const error = typeof sp.error === "string" ? sp.error : null;
  if (error) return <Alert tone="error" className="mb-5">{error}</Alert>;
  if (done) return <Suspense fallback={null}><SuccessToast message={done} /></Suspense>;
  return null;
}

/** A one-click operation: a tiny form posting to the allow-listed college-admin action. */
export function OpButton({ op, back, fields = {}, children, tone = "default" }: {
  op: string; back: string; fields?: Record<string, string>; children: ReactNode; tone?: "default" | "danger" | "primary";
}) {
  return (
    <form action={collegeAdminAction} className="inline-block">
      <input type="hidden" name="op" value={op} />
      <input type="hidden" name="back" value={back} />
      {Object.entries(fields).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      <SubmitButton size="sm" variant={tone === "danger" ? "ghost" : tone === "primary" ? "default" : "outline"}
        className={cn(tone === "danger" && "text-destructive hover:bg-destructive/10 hover:text-destructive")}>
        {children}
      </SubmitButton>
    </form>
  );
}

/** Error state for a failed GET. */
export function LoadError({ message }: { message: string }) {
  return <Alert tone="error" title="Couldn't load this">{message}</Alert>;
}
