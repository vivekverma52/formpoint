import { adminGet, adminSession, qs } from "@/lib/admin";
import { columnsOf, DataTable, LoadError, Pager, rowsOf } from "../ui";
import s from "../admin.module.css";

export const metadata = { title: "Visitors" };

type SP = { searchParams: Promise<Record<string, string | string[] | undefined>> };
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.trim() || "";
const PAGE = 50;

/**
 * GET /admin/visitors: anonymous visitors (a cookie ID and page views, no personal details). Each row opens the
 * visitor's journey. limit/offset are sent for paging; if the service ignores them we show everything it returns.
 */
export default async function VisitorsPage({ searchParams }: SP) {
  const sp = await searchParams;
  const page = Math.max(1, Math.min(500, Number(one(sp.page)) || 1));
  const { token } = await adminSession();
  const res = await adminGet<unknown>("autofill", `/admin/visitors${qs({ limit: PAGE + 1, offset: (page - 1) * PAGE })}`, token);
  const rows = res.ok ? rowsOf(res.data) : [];
  const paged = rows.length <= PAGE + 1;
  const idOf = (r: Record<string, unknown>) => String(r.anonymousId ?? r.id ?? "");

  return (
    <>
      <div className={s.title}><div><h1>Visitors</h1><p>Anonymous visitors to public pages. No names or contact details: only page views and where they came from.</p></div></div>
      {!res.ok ? <LoadError message={res.message} /> : (
        <DataTable rows={paged ? rows.slice(0, PAGE) : rows} columns={columnsOf(rows, ["anonymousId", "firstSeenAt", "lastSeenAt"], ["id"])}
          link={(r) => (idOf(r) ? `/admin/visitors/${encodeURIComponent(idOf(r))}` : null)} empty="No visitors recorded yet." />
      )}
      {paged && <Pager page={page} hasNext={rows.length > PAGE} href={(p) => `/admin/visitors${qs({ page: p > 1 ? p : undefined })}`} />}
    </>
  );
}
