import Link from "next/link";
import { ownerSession, opsGet, qs } from "@/lib/superadmin";
import { DataTable, LoadError } from "../ui";
import s from "../ops.module.css";

export const metadata = { title: "Colleges" };

type SP = { searchParams: Promise<Record<string, string | string[] | undefined>> };
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.trim() || "";

/** GET /colleges?q=&stateCode=&institutionType= (public search endpoint, reused here for platform-wide oversight). */
export default async function CollegesPage({ searchParams }: SP) {
  const sp = await searchParams;
  const { token } = await ownerSession();
  const q = one(sp.q), stateCode = one(sp.stateCode), institutionType = one(sp.institutionType);
  const res = await opsGet<Record<string, unknown>[]>("autofill", `/colleges${qs({ q, stateCode, institutionType, limit: 100 })}`, token);
  return (
    <>
      <div className={s.title}><div><h1>Colleges</h1><p>Every published institution. Open one to see its contracts, or create a new one.</p></div></div>
      <div className={s.card}>
        <form className={s.toolbar} action="/owner-dashboard/ops/colleges" method="get">
          <input name="q" placeholder="Search by name" defaultValue={q} aria-label="Search" />
          <input name="stateCode" placeholder="State code, e.g. KA" defaultValue={stateCode} aria-label="State code" />
          <input name="institutionType" placeholder="Type, e.g. ENGINEERING" defaultValue={institutionType} aria-label="Institution type" />
          <button type="submit">Filter</button>
          {(q || stateCode || institutionType) && <Link href="/owner-dashboard/ops/colleges">Clear</Link>}
        </form>
      </div>
      {!res.ok ? <LoadError message={res.message} /> : (
        <DataTable rows={Array.isArray(res.data) ? res.data : []} link={(r) => (r.id ? `/owner-dashboard/ops/colleges/${encodeURIComponent(String(r.id))}` : null)} empty="No colleges match." />
      )}
    </>
  );
}
