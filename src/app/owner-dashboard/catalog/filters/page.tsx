import { ownerSession, opsGet } from "@/lib/superadmin";
import { opsAction } from "../../ops/actions";
import { DataTable, Flash, LoadError, OpButton } from "../../ops/ui";
import s from "../../ops/ops.module.css";

export const metadata = { title: "Filters" };
type SP = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function FiltersPage({ searchParams }: SP) {
  const sp = await searchParams;
  const { token } = await ownerSession();
  const [categories, states] = await Promise.all([
    opsGet<Record<string, unknown>[]>("autofill", "/admin/ref/categories", token),
    opsGet<Record<string, unknown>[]>("autofill", "/admin/ref/states", token),
  ]);
  return (
    <>
      <div className={s.title}><div><h1>Filters</h1><p>Live category and state lookups used by listing filters. Fee bands stay a frontend constant.</p></div></div>
      <Flash sp={sp} />
      <section className={s.card}>
        <h2>Add or rename a category</h2>
        <form action={opsAction} className={s.form}>
          <input type="hidden" name="op" value="ref.category.upsert" />
          <input type="hidden" name="back" value="/owner-dashboard/catalog/filters" />
          <label>Code<input name="code" required /></label>
          <label>Name<input name="name" required /></label>
          <button type="submit" className={s.btn}>Save category</button>
        </form>
      </section>
      {!categories.ok ? <LoadError message={categories.message} /> : (
        <DataTable rows={Array.isArray(categories.data) ? categories.data : []} empty="No categories." actions={(r) => (
          <OpButton op="ref.category.delete" back="/owner-dashboard/catalog/filters" fields={{ code: String(r.id ?? r.code ?? "") }} tone="danger">Delete</OpButton>
        )} />
      )}
      <section className={s.card}>
        <h2>Add or rename a state</h2>
        <form action={opsAction} className={s.form}>
          <input type="hidden" name="op" value="ref.state.upsert" />
          <input type="hidden" name="back" value="/owner-dashboard/catalog/filters" />
          <label>Code<input name="code" required maxLength={2} /></label>
          <label>Name<input name="name" required /></label>
          <button type="submit" className={s.btn}>Save state</button>
        </form>
      </section>
      <section className={s.card}>
        <h2>States</h2>
        {!states.ok ? <LoadError message={states.message} /> : (
          <DataTable rows={Array.isArray(states.data) ? states.data : []} empty="No states." />
        )}
      </section>
    </>
  );
}
