import Link from "next/link";
import { adminGet, adminSession, qs } from "@/lib/admin";
import { columnsOf, DataTable, LoadError, Pager, rowsOf } from "../ui";
import s from "../admin.module.css";

export const metadata = { title: "Help requests" };

type SP = { searchParams: Promise<Record<string, string | string[] | undefined>> };
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.trim() || "";
const PAGE = 50;
const EMAIL = /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/;
const PHONE = /^\+?[0-9 ()-]{7,20}$/;

/**
 * GET /admin/visitors/contact-captures: visitors who asked for help through the "Need help applying?" form and
 * consented to be contacted. Promoting one to a CRM lead isn't built (by design), so follow-up happens outside.
 */
export default async function LeadsPage({ searchParams }: SP) {
  const sp = await searchParams;
  const page = Math.max(1, Math.min(500, Number(one(sp.page)) || 1));
  const { token } = await adminSession();
  const res = await adminGet<unknown>("autofill", `/admin/visitors/contact-captures${qs({ limit: PAGE + 1, offset: (page - 1) * PAGE })}`, token);
  const rows = res.ok ? rowsOf(res.data) : [];
  const paged = rows.length <= PAGE + 1;

  return (
    <>
      <div className={s.title}><div><h1>Help requests</h1><p>Visitors who left an email or phone number and agreed to be contacted. Use it only to help them apply.</p></div></div>
      {!res.ok ? <LoadError message={res.message} /> : (
        <DataTable rows={paged ? rows.slice(0, PAGE) : rows}
          columns={columnsOf(rows, ["createdAt", "email", "phone", "sourcePath", "context", "consentGiven"], ["id", "anonymousId"])}
          empty="No help requests yet."
          actions={(r) => {
            const email = typeof r.email === "string" && EMAIL.test(r.email) ? r.email : null;
            const phone = typeof r.phone === "string" && PHONE.test(r.phone) ? r.phone.replace(/[ ()-]/g, "") : null;
            const visitor = typeof r.anonymousId === "string" ? r.anonymousId : null;
            return (
              <>
                {email && <a className={s.op} href={`mailto:${email}`}>Email</a>}
                {phone && <a className={s.op} href={`tel:${phone}`}>Call</a>}
                {visitor && <Link className={s.op} href={`/admin/visitors/${encodeURIComponent(visitor)}`}>Journey</Link>}
              </>
            );
          }} />
      )}
      {paged && <Pager page={page} hasNext={rows.length > PAGE} href={(p) => `/admin/leads${qs({ page: p > 1 ? p : undefined })}`} />}
    </>
  );
}
