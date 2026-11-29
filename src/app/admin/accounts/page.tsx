import Link from "next/link";
import { adminGet, adminSession, qs } from "@/lib/admin";
import { DataTable, Flash, LoadError } from "../ui";
import s from "../admin.module.css";

export const metadata = { title: "Accounts" };

type SP = { searchParams: Promise<Record<string, string | string[] | undefined>> };
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.trim() || "";
const PAGE = 50;

/** GET /admin/accounts?status=&userType=&limit=&offset= and exact-match GET /admin/accounts/search?email= */
export default async function AccountsPage({ searchParams }: SP) {
  const sp = await searchParams;
  const { token } = await adminSession();
  const email = one(sp.email), status = one(sp.status), userType = one(sp.userType);
  const page = Math.max(1, Number(one(sp.page)) || 1);

  const res = email
    ? await adminGet<unknown>("auth", `/admin/accounts/search${qs({ email })}`, token)
    : await adminGet<unknown>("auth", `/admin/accounts${qs({ status, userType, limit: PAGE + 1, offset: (page - 1) * PAGE })}`, token);
  // Search returns one account (or a list); normalise to rows. A 404 on search just means "no match".
  const rows = res.ok ? (Array.isArray(res.data) ? res.data : res.data ? [res.data] : []) as Record<string, unknown>[] : [];
  const hasNext = !email && rows.length > PAGE;
  const href = (p: number) => `/admin/accounts${qs({ status, userType, page: p > 1 ? p : undefined })}`;

  return (
    <>
      <div className={s.title}><div><h1>Accounts</h1><p>Search by exact email, or filter the list.</p></div></div>
      <Flash sp={sp} />
      <div className={s.card}>
        <form className={s.toolbar} action="/admin/accounts" method="get" role="search">
          <input type="email" name="email" placeholder="Exact email, e.g. student@example.com" defaultValue={email} aria-label="Email" />
          <button type="submit">Search</button>
        </form>
        <form className={s.toolbar} action="/admin/accounts" method="get">
          <input name="status" placeholder="Status (e.g. ACTIVE, SUSPENDED)" defaultValue={status} aria-label="Status" />
          <input name="userType" placeholder="User type (e.g. STUDENT)" defaultValue={userType} aria-label="User type" />
          <button type="submit">Filter</button>
          {(email || status || userType) && <Link href="/admin/accounts">Clear</Link>}
        </form>
      </div>
      {!res.ok && !(email && res.status === 404) ? <LoadError message={res.message} /> : (
        <DataTable rows={rows.slice(0, PAGE)} link={(r) => (r.id ? `/admin/accounts/${encodeURIComponent(String(r.id))}` : null)} empty={email ? "No account with that email." : "No accounts match."} />
      )}
      {(page > 1 || hasNext) && (
        <div className={s.toolbar}>
          {page > 1 && <Link href={href(page - 1)}>← Previous</Link>}
          <span style={{ color: "var(--mute)", fontSize: 14 }}>Page {page}</span>
          {hasNext && <Link href={href(page + 1)}>Next →</Link>}
        </div>
      )}
    </>
  );
}
