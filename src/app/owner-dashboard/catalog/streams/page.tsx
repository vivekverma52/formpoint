import { ownerSession, opsGet } from "@/lib/superadmin";
import { opsAction } from "../../ops/actions";
import { DataTable, Flash, LoadError, OpButton } from "../../ops/ui";
import s from "../../ops/ops.module.css";

export const metadata = { title: "Streams" };
type SP = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function StreamsPage({ searchParams }: SP) {
  const sp = await searchParams;
  const { token } = await ownerSession();
  const res = await opsGet<Record<string, unknown>[]>("autofill", "/admin/ref/streams", token);
  return (
    <>
      <div className={s.title}><div><h1>Streams</h1><p>Reference streams used by Explore and exam filters.</p></div></div>
      <Flash sp={sp} />
      <section className={s.card}>
        <h2>Add or rename a stream</h2>
        <form action={opsAction} className={s.form}>
          <input type="hidden" name="op" value="ref.stream.upsert" />
          <input type="hidden" name="back" value="/owner-dashboard/catalog/streams" />
          <label>Code<input name="code" required placeholder="ENGINEERING" /></label>
          <label>Name<input name="name" required /></label>
          <button type="submit" className={s.btn}>Save stream</button>
        </form>
      </section>
      {!res.ok ? <LoadError message={res.message} /> : (
        <DataTable rows={Array.isArray(res.data) ? res.data : []} empty="No streams." actions={(r) => (
          <OpButton op="ref.stream.delete" back="/owner-dashboard/catalog/streams" fields={{ code: String(r.code ?? "") }} tone="danger">Delete</OpButton>
        )} />
      )}
    </>
  );
}
