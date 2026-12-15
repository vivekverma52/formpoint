import Link from "next/link";
import { ownerSession, opsGet, qs } from "@/lib/superadmin";
import { DataTable, LoadError } from "../../ops/ui";
import s from "../../ops/ops.module.css";

export const metadata = { title: "Catalog colleges" };
type SP = { searchParams: Promise<Record<string, string | string[] | undefined>> };
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.trim() || "";

export default async function CatalogCollegesPage({ searchParams }: SP) {
  const sp = await searchParams;
  const { token } = await ownerSession();
  const q = one(sp.q);
  const res = await opsGet<Record<string, unknown>[]>("autofill", `/admin/colleges${qs({ q, limit: 100 })}`, token);
  return (
    <>
      <div className={s.title}><div><h1>Colleges</h1><p>Every institution in the directory, including unpublished rows.</p></div></div>
      <form className={s.toolbar} action="/owner-dashboard/catalog/colleges" method="get">
        <input name="q" placeholder="Search by name" defaultValue={q} aria-label="Search" />
        <button type="submit">Filter</button>
        {q ? <Link href="/owner-dashboard/catalog/colleges">Clear</Link> : null}
      </form>
      {!res.ok ? <LoadError message={res.message} /> : (
        <DataTable rows={Array.isArray(res.data) ? res.data : []} link={(r) => (r.id ? `/owner-dashboard/ops/colleges/${encodeURIComponent(String(r.id))}` : null)} empty="No colleges match." />
      )}
    </>
  );
}
