import { ownerSession, opsGet } from "@/lib/superadmin";
import { opsAction } from "../../actions";
import { DataTable, Flash, LoadError } from "../../ui";
import s from "../../ops.module.css";

export const metadata = { title: "Navigation categories" };

type SP = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function CategoriesPage({ searchParams }: SP) {
  const sp = await searchParams;
  const { token } = await ownerSession();
  const back = "/owner-dashboard/ops/content/categories";
  const res = await opsGet<Record<string, unknown>[]>("autofill", "/admin/content/categories", token);
  return (
    <>
      <div className={s.title}><div><h1>Navigation categories</h1><p>Category landing pages (counselling, colleges, courses, forms link lists). Open one to edit its link lists.</p></div></div>
      <Flash sp={sp} />
      {!res.ok ? <LoadError message={res.message} /> : (
        <DataTable rows={Array.isArray(res.data) ? res.data : []} empty="No categories yet." link={(r) => (r.id ? `/owner-dashboard/ops/content/categories/${encodeURIComponent(String(r.id))}` : null)} />
      )}
      <section className={s.card}>
        <h2>New category</h2>
        <form action={opsAction} className={s.form}>
          <input type="hidden" name="op" value="category.create" />
          <input type="hidden" name="back" value={back} />
          <label>Slug<input name="slug" required /></label>
          <label>Label<input name="label" required /></label>
          <label style={{ flex: "1 1 100%" }}>Description<input name="description" /></label>
          <label>Sort order<input name="sortOrder" type="number" defaultValue={0} /></label>
          <label style={{ display: "flex", alignItems: "center", gap: 6 }}><input type="checkbox" name="active" defaultChecked /> Active</label>
          <button type="submit" className={s.btn}>Create</button>
        </form>
      </section>
    </>
  );
}
