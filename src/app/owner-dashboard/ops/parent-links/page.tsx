import { ownerSession, opsGet, qs } from "@/lib/superadmin";
import { opsAction } from "../actions";
import { DataTable, Flash, LoadError, OpButton } from "../ui";
import s from "../ops.module.css";

export const metadata = { title: "Parent links" };

type SP = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function ParentLinksPage({ searchParams }: SP) {
  const sp = await searchParams;
  const { token } = await ownerSession();
  const back = "/owner-dashboard/ops/parent-links";
  const status = typeof sp.status === "string" ? sp.status : "";
  const res = await opsGet<Record<string, unknown>[]>("auth", `/admin/parent-links${qs({ status: status || undefined, limit: 100 })}`, token);
  return (
    <>
      <div className={s.title}><div><h1>Parent links</h1><p>Connect a parent account to a student account by email.</p></div></div>
      <Flash sp={sp} />
      <form className={s.toolbar} action={back} method="get">
        <select name="status" defaultValue={status} aria-label="Status">
          <option value="">All</option>
          <option value="PENDING">Pending</option>
          <option value="VERIFIED">Verified</option>
          <option value="REVOKED">Revoked</option>
        </select>
        <button type="submit">Filter</button>
      </form>
      {!res.ok ? <LoadError message={res.message} /> : (
        <DataTable rows={Array.isArray(res.data) ? res.data : []} empty="No parent links yet." actions={(r) => {
          const id = String(r.id ?? "");
          return id && r.status !== "VERIFIED" ? <OpButton op="parentLink.verify" back={back} fields={{ id }} tone="primary">Verify</OpButton> : null;
        }} />
      )}
      <section className={s.card}>
        <h2>Create a link</h2>
        <form action={opsAction} className={s.form}>
          <input type="hidden" name="op" value="parentLink.create" />
          <input type="hidden" name="back" value={back} />
          <label>Parent email<input name="parentEmail" type="email" required /></label>
          <label>Student email<input name="studentEmail" type="email" required /></label>
          <label>Relation
            <select name="relation" required defaultValue="">
              <option value="" disabled>Choose</option>
              <option value="FATHER">Father</option><option value="MOTHER">Mother</option><option value="GUARDIAN">Guardian</option>
            </select>
          </label>
          <button type="submit" className={s.btn}>Create link</button>
        </form>
      </section>
    </>
  );
}
