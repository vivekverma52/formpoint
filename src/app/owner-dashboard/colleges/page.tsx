import Link from "next/link";
import { ownerSession, opsGet, qs } from "@/lib/superadmin";
import { DataTable, LoadError, OpButton } from "../ops/ui";
import s from "../ops/ops.module.css";

export const metadata = { title: "College onboard" };

type SP = { searchParams: Promise<Record<string, string | string[] | undefined>> };
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.trim() || "";

export default async function CollegesPage({ searchParams }: SP) {
  const sp = await searchParams;
  const { token } = await ownerSession();
  const q = one(sp.q);
  const publishStatus = one(sp.publishStatus);
  const isPartner = one(sp.isPartner);
  const [pending, colleges] = await Promise.all([
    opsGet<Record<string, unknown>[]>("autofill", "/admin/colleges/pending", token),
    opsGet<Record<string, unknown>[]>("autofill", `/admin/colleges${qs({ q, publishStatus, isPartner, limit: 100 })}`, token),
  ]);
  return (
    <>
      <div className={s.title}><div><h1>College onboard</h1><p>Pending self-registrations plus the full institution directory, including unpublished and hidden rows.</p></div></div>
      <section className={s.card}>
        <h2>Pending registrations</h2>
        {!pending.ok ? <LoadError message={pending.message} /> : (
          <DataTable rows={Array.isArray(pending.data) ? pending.data : []} empty="No pending registrations." actions={(r) => {
            const id = String(r.id ?? "");
            if (!id) return null;
            return (
              <>
                <OpButton op="college.approve" back="/owner-dashboard/colleges" fields={{ id }} tone="primary">Approve</OpButton>
                <OpButton op="college.reject" back="/owner-dashboard/colleges" fields={{ id }} tone="danger">Reject</OpButton>
              </>
            );
          }} />
        )}
      </section>
      <section className={s.card}>
        <h2>All colleges</h2>
        <form className={s.toolbar} action="/owner-dashboard/colleges" method="get">
          <input name="q" placeholder="Search by name" defaultValue={q} aria-label="Search" />
          <select name="publishStatus" defaultValue={publishStatus} aria-label="Publish status">
            <option value="">All statuses</option>
            <option value="DRAFT">Draft</option>
            <option value="PUBLISHED">Published</option>
            <option value="HIDDEN">Hidden</option>
          </select>
          <select name="isPartner" defaultValue={isPartner} aria-label="Partner filter">
            <option value="">Partners and others</option>
            <option value="true">Partners only</option>
            <option value="false">Non-partners</option>
          </select>
          <button type="submit">Filter</button>
          {(q || publishStatus || isPartner) && <Link href="/owner-dashboard/colleges">Clear</Link>}
        </form>
        {!colleges.ok ? <LoadError message={colleges.message} /> : (
          <DataTable
            rows={Array.isArray(colleges.data) ? colleges.data : []}
            link={(r) => (r.id ? `/owner-dashboard/ops/colleges/${encodeURIComponent(String(r.id))}` : null)}
            empty="No colleges match."
          />
        )}
      </section>
    </>
  );
}
