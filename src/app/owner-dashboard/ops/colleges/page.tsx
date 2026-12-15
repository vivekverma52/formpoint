import Link from "next/link";
import { ownerSession, opsGet, qs } from "@/lib/superadmin";
import { DataTable, LoadError } from "../ui";
import s from "../ops.module.css";

export const metadata = { title: "Colleges" };

type SP = { searchParams: Promise<Record<string, string | string[] | undefined>> };
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.trim() || "";

/** GET /admin/colleges — unpublished/hidden rows included. */
export default async function CollegesPage({ searchParams }: SP) {
  const sp = await searchParams;
  const { token } = await ownerSession();
  const q = one(sp.q), publishStatus = one(sp.publishStatus), isPartner = one(sp.isPartner);
  const res = await opsGet<Record<string, unknown>[]>("autofill", `/admin/colleges${qs({ q, publishStatus, isPartner, limit: 100 })}`, token);
  return (
    <>
      <div className={s.title}><div><h1>Colleges</h1><p>Every institution, including unpublished and hidden rows. Open one to manage contracts and publish status.</p></div></div>
      <div className={s.card}>
        <form className={s.toolbar} action="/owner-dashboard/ops/colleges" method="get">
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
          {(q || publishStatus || isPartner) && <Link href="/owner-dashboard/ops/colleges">Clear</Link>}
        </form>
      </div>
      {!res.ok ? <LoadError message={res.message} /> : (
        <DataTable rows={Array.isArray(res.data) ? res.data : []} link={(r) => (r.id ? `/owner-dashboard/ops/colleges/${encodeURIComponent(String(r.id))}` : null)} empty="No colleges match." />
      )}
    </>
  );
}
