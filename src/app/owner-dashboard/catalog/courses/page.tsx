import { ownerSession, opsGet } from "@/lib/superadmin";
import { opsAction } from "../../ops/actions";
import { DataTable, Flash, LoadError, OpButton } from "../../ops/ui";
import s from "../../ops/ops.module.css";

export const metadata = { title: "Courses" };
type SP = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function CoursesPage({ searchParams }: SP) {
  const sp = await searchParams;
  const { token } = await ownerSession();
  const [degrees, streams] = await Promise.all([
    opsGet<Record<string, unknown>[]>("autofill", "/admin/ref/degrees?limit=200", token),
    opsGet<Array<{ code: string; name: string }>>("autofill", "/admin/ref/streams", token),
  ]);
  return (
    <>
      <div className={s.title}><div><h1>Courses</h1><p>Degree catalog used by college onboarding and listing filters.</p></div></div>
      <Flash sp={sp} />
      <section className={s.card}>
        <h2>Add a degree</h2>
        <form action={opsAction} className={s.form}>
          <input type="hidden" name="op" value="ref.degree.create" />
          <input type="hidden" name="back" value="/owner-dashboard/catalog/courses" />
          <label>Code<input name="code" required placeholder="BTECH" /></label>
          <label>Name<input name="name" required /></label>
          <label>Level
            <select name="level" required defaultValue="UG">
              <option>DIPLOMA</option><option>UG</option><option>PG</option><option>DOCTORAL</option><option>CERTIFICATE</option>
            </select>
          </label>
          <label>Stream
            <select name="streamCode" required defaultValue="">
              <option value="" disabled>Choose</option>
              {(streams.ok ? streams.data : []).map((st) => <option key={st.code} value={st.code}>{st.name}</option>)}
            </select>
          </label>
          <label>Typical duration (months)<input name="typicalDurationMonths" type="number" min={1} /></label>
          <button type="submit" className={s.btn}>Create degree</button>
        </form>
      </section>
      {!degrees.ok ? <LoadError message={degrees.message} /> : (
        <DataTable rows={Array.isArray(degrees.data) ? degrees.data : []} empty="No degrees." actions={(r) => (
          <OpButton op="ref.degree.delete" back="/owner-dashboard/catalog/courses" fields={{ id: String(r.id ?? "") }} tone="danger">Delete</OpButton>
        )} />
      )}
      {(degrees.ok && Array.isArray(degrees.data) ? degrees.data : []).map((d) => (
        <section key={String(d.id)} className={s.card}>
          <h2>Edit {String(d.name ?? d.code)}</h2>
          <form action={opsAction} className={s.form}>
            <input type="hidden" name="op" value="ref.degree.update" />
            <input type="hidden" name="back" value="/owner-dashboard/catalog/courses" />
            <input type="hidden" name="id" value={String(d.id ?? "")} />
            <label>Code<input name="code" required defaultValue={String(d.code ?? "")} /></label>
            <label>Name<input name="name" required defaultValue={String(d.name ?? "")} /></label>
            <label>Level
              <select name="level" required defaultValue={String(d.level ?? "UG")}>
                <option>DIPLOMA</option><option>UG</option><option>PG</option><option>DOCTORAL</option><option>CERTIFICATE</option>
              </select>
            </label>
            <label>Stream
              <select name="streamCode" required defaultValue={String(d.streamCode ?? "")}>
                {(streams.ok ? streams.data : []).map((st) => <option key={st.code} value={st.code}>{st.name}</option>)}
              </select>
            </label>
            <label>Typical duration (months)<input name="typicalDurationMonths" type="number" min={1} defaultValue={d.typicalDurationMonths != null ? String(d.typicalDurationMonths) : ""} /></label>
            <button type="submit" className={s.btn}>Save degree</button>
          </form>
        </section>
      ))}
    </>
  );
}
