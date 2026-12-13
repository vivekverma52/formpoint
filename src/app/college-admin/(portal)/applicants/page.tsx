import Link from "next/link";
import { collegeAdminGet, collegeAdminSession, qs } from "@/lib/college-admin";
import { DataTable, LoadError } from "../../ui";
import s from "../../college-admin.module.css";

export const metadata = { title: "Applicants" };

type SP = { searchParams: Promise<Record<string, string | string[] | undefined>> };
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.trim() || "";
const PAGE = 50;

/** GET /colleges/{id}/applicants?status=&limit=&offset= — payment-service, not autofill (the id-in-path confuses the generic prefix table, so this is always called with the explicit "payment" service). */
export default async function ApplicantsPage({ searchParams }: SP) {
  const sp = await searchParams;
  const { token, institutionId } = await collegeAdminSession();
  const id = institutionId as string;
  const status = one(sp.status);
  const page = Math.max(1, Number(one(sp.page)) || 1);

  const res = await collegeAdminGet<Record<string, unknown>[]>(
    "payment", `/colleges/${id}/applicants${qs({ status, limit: PAGE + 1, offset: (page - 1) * PAGE })}`, token,
  );
  const rows = res.ok ? res.data : [];
  const hasNext = rows.length > PAGE;
  const href = (p: number) => `/college-admin/applicants${qs({ status, page: p > 1 ? p : undefined })}`;

  return (
    <>
      <div className={s.title}><div><h1>Applicants</h1><p>Students who've registered or applied through your college's page.</p></div></div>

      <div className={s.card}>
        <form className={s.toolbar} action="/college-admin/applicants" method="get">
          <input name="status" placeholder="Status (e.g. DRAFT, SUBMITTED, FEE_PAID)" defaultValue={status} aria-label="Status" />
          <button type="submit">Filter</button>
          {status && <Link href="/college-admin/applicants">Clear</Link>}
        </form>
      </div>

      {!res.ok ? <LoadError message={res.message} /> : <DataTable rows={rows.slice(0, PAGE)} empty="No applicants yet." />}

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
