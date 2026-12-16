import Link from "next/link";
import { ownerSession, opsGet } from "@/lib/superadmin";
import { opsAction } from "../../../actions";
import { replaceCategoryItemsAction } from "../../actions";
import { Flash, LoadError, OpButton } from "../../../ui";
import s from "../../../ops.module.css";

export const metadata = { title: "Category" };

type Props = { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };
type Category = { id: string; slug: string; label: string; description: string | null; active: boolean; sortOrder: number };
type Item = { id: string; listKey: string; label: string; note: string | null; href: string | null; sortOrder: number };

const LIST_KEYS = ["counselling", "colleges", "courses", "forms"];
const SPARE_ROWS = 2;

export default async function CategoryDetailPage({ params, searchParams }: Props) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const { token } = await ownerSession();
  const back = `/owner-dashboard/ops/content/categories/${encodeURIComponent(id)}`;
  const [catsRes, itemsRes] = await Promise.all([
    opsGet<Category[]>("autofill", "/admin/content/categories", token),
    opsGet<Item[]>("autofill", `/admin/content/categories/${encodeURIComponent(id)}/items`, token),
  ]);
  const category = catsRes.ok ? catsRes.data.find((c) => c.id === id) : null;
  const existing = itemsRes.ok && Array.isArray(itemsRes.data) ? itemsRes.data : [];
  const rows = [...existing, ...Array.from({ length: SPARE_ROWS * LIST_KEYS.length }, (_, i) => ({ id: "", listKey: LIST_KEYS[i % LIST_KEYS.length], label: "", note: "", href: "", sortOrder: existing.length }))];

  return (
    <>
      <div className={s.title}><div><h1>{category?.label ?? "Category"}</h1><p><Link href="/owner-dashboard/ops/content/categories" style={{ color: "var(--blue)" }}>← All categories</Link></p></div></div>
      <Flash sp={sp} />
      {!catsRes.ok ? <LoadError message={catsRes.message} /> : !category ? <LoadError message="Category not found." /> : (
        <>
          <section className={s.card}>
            <h2>Details</h2>
            <form action={opsAction} className={s.form}>
              <input type="hidden" name="op" value="category.update" />
              <input type="hidden" name="back" value={back} />
              <input type="hidden" name="id" value={category.id} />
              <label>Slug<input name="slug" required defaultValue={category.slug} /></label>
              <label>Label<input name="label" required defaultValue={category.label} /></label>
              <label style={{ flex: "1 1 100%" }}>Description<input name="description" defaultValue={category.description ?? ""} /></label>
              <label>Sort order<input name="sortOrder" type="number" defaultValue={category.sortOrder} /></label>
              <label style={{ display: "flex", alignItems: "center", gap: 6 }}><input type="checkbox" name="active" defaultChecked={category.active} /> Active</label>
              <button type="submit" className={s.btn}>Save</button>
            </form>
            <OpButton op="category.delete" back="/owner-dashboard/ops/content/categories" fields={{ id: category.id }} tone="danger">Delete category</OpButton>
          </section>
          <section className={s.card}>
            <h2>Link lists</h2>
            <p style={{ margin: 0, fontSize: 13, color: "var(--mute)" }}>List is one of counselling / colleges / courses / forms. Saving replaces every item for this category.</p>
            {!itemsRes.ok ? <LoadError message={itemsRes.message} /> : (
              <form action={replaceCategoryItemsAction} className={s.form}>
                <input type="hidden" name="back" value={back} />
                <input type="hidden" name="categoryId" value={category.id} />
                <div className={s.rows}>
                  {rows.map((r, i) => (
                    <div key={i} className={s.rowItem}>
                      <select name={`item[${i}].listKey`} defaultValue={r.listKey} aria-label="List" style={{ width: 120 }}>
                        {LIST_KEYS.map((k) => <option key={k} value={k}>{k}</option>)}
                      </select>
                      <input name={`item[${i}].label`} placeholder="Label" defaultValue={r.label} aria-label="Label" style={{ flex: 1 }} />
                      <input name={`item[${i}].note`} placeholder="Note" defaultValue={r.note ?? ""} aria-label="Note" style={{ flex: 1 }} />
                      <input name={`item[${i}].href`} placeholder="/path" defaultValue={r.href ?? ""} aria-label="Link" style={{ flex: 1 }} />
                      <input name={`item[${i}].sortOrder`} type="number" defaultValue={r.sortOrder} aria-label="Sort order" style={{ width: 70 }} />
                    </div>
                  ))}
                </div>
                <button type="submit" className={s.btn}>Save link lists</button>
              </form>
            )}
          </section>
        </>
      )}
    </>
  );
}
