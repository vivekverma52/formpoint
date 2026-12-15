import { ownerSession, opsGet, qs } from "@/lib/superadmin";
import { opsAction } from "../../ops/actions";
import { DataTable, Flash, LoadError, OpButton } from "../../ops/ui";
import s from "../../ops/ops.module.css";

export const metadata = { title: "Cities" };
type SP = { searchParams: Promise<Record<string, string | string[] | undefined>> };
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.trim() || "";

export default async function CitiesPage({ searchParams }: SP) {
  const sp = await searchParams;
  const { token } = await ownerSession();
  const stateCode = one(sp.stateCode);
  const res = await opsGet<Record<string, unknown>[]>("autofill", `/admin/ref/districts${qs({ stateCode, limit: 200 })}`, token);
  return (
    <>
      <div className={s.title}><div><h1>Cities</h1><p>Districts are the live geographic facet; <code>ref.city</code> is unused.</p></div></div>
      <Flash sp={sp} />
      <form className={s.toolbar} action="/owner-dashboard/catalog/cities" method="get">
        <input name="stateCode" placeholder="State code, e.g. KA" defaultValue={stateCode} />
        <button type="submit">Filter</button>
      </form>
      <section className={s.card}>
        <h2>Add a district</h2>
        <form action={opsAction} className={s.form}>
          <input type="hidden" name="op" value="ref.district.create" />
          <input type="hidden" name="back" value="/owner-dashboard/catalog/cities" />
          <label>State code<input name="stateCode" required maxLength={2} /></label>
          <label>Name<input name="name" required /></label>
          <label>LGD code<input name="lgdCode" /></label>
          <button type="submit" className={s.btn}>Create district</button>
        </form>
      </section>
      {!res.ok ? <LoadError message={res.message} /> : (
        <DataTable rows={Array.isArray(res.data) ? res.data : []} empty="No districts." actions={(r) => (
          <OpButton op="ref.district.delete" back="/owner-dashboard/catalog/cities" fields={{ id: String(r.id ?? "") }} tone="danger">Delete</OpButton>
        )} />
      )}
      {(res.ok && Array.isArray(res.data) ? res.data : []).map((d) => (
        <section key={String(d.id)} className={s.card}>
          <h2>Edit {String(d.name ?? "district")}</h2>
          <form action={opsAction} className={s.form}>
            <input type="hidden" name="op" value="ref.district.update" />
            <input type="hidden" name="back" value="/owner-dashboard/catalog/cities" />
            <input type="hidden" name="id" value={String(d.id ?? "")} />
            <label>State code<input name="stateCode" required maxLength={2} defaultValue={String(d.stateCode ?? "")} /></label>
            <label>Name<input name="name" required defaultValue={String(d.name ?? "")} /></label>
            <label>LGD code<input name="lgdCode" defaultValue={String(d.lgdCode ?? "")} /></label>
            <button type="submit" className={s.btn}>Save district</button>
          </form>
        </section>
      ))}
    </>
  );
}
