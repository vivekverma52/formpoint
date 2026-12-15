import { ownerSession, opsGet } from "@/lib/superadmin";
import { opsAction } from "../../ops/actions";
import { DataTable, Flash, LoadError, OpButton } from "../../ops/ui";
import s from "../../ops/ops.module.css";

export const metadata = { title: "Exams" };
type SP = { searchParams: Promise<Record<string, string | string[] | undefined>> };
type Exam = Record<string, unknown> & { code?: string; name?: string; examBodyId?: string; examType?: string; level?: string; active?: boolean; shortName?: string | null; streamCode?: string | null; officialUrl?: string | null; description?: string | null };
type Body = { id: string; code: string; name: string; level: string };

export default async function ExamsPage({ searchParams }: SP) {
  const sp = await searchParams;
  const { token } = await ownerSession();
  const back = "/owner-dashboard/catalog/exams";
  const [examsRes, bodiesRes, streamsRes] = await Promise.all([
    opsGet<Exam[]>("autofill", "/admin/exams?limit=200", token),
    opsGet<Body[]>("autofill", "/admin/exams/bodies", token),
    opsGet<Array<{ code: string; name: string }>>("autofill", "/admin/ref/streams", token),
  ]);
  const exams = examsRes.ok && Array.isArray(examsRes.data) ? examsRes.data : [];
  const bodies = bodiesRes.ok && Array.isArray(bodiesRes.data) ? bodiesRes.data : [];
  const streams = streamsRes.ok && Array.isArray(streamsRes.data) ? streamsRes.data : [];

  return (
    <>
      <div className={s.title}><div><h1>Exams</h1><p>The live exam catalog used by listings, notices, and student forms.</p></div></div>
      <Flash sp={sp} />
      {!examsRes.ok ? <LoadError message={examsRes.message} /> : (
        <DataTable
          rows={exams.map((e) => ({ ...e, conductedBy: e.conductedBy ?? bodies.find((b) => b.id === e.examBodyId)?.name }))}
          empty="No exams."
          actions={(r) => {
            const code = String(r.code ?? "");
            return code && r.active !== false ? <OpButton op="exam.deactivate" back={back} fields={{ code }} tone="danger">Deactivate</OpButton> : null;
          }}
        />
      )}
      <section className={s.card}>
        <h2>Add an exam</h2>
        <form action={opsAction} className={s.form}>
          <input type="hidden" name="op" value="exam.create" />
          <input type="hidden" name="back" value={back} />
          <label>Exam body
            <select name="examBodyId" required defaultValue="">
              <option value="" disabled>Choose</option>
              {bodies.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
          </label>
          <label>Code<input name="code" required /></label>
          <label>Name<input name="name" required /></label>
          <label>Short name<input name="shortName" /></label>
          <label>Stream
            <select name="streamCode" defaultValue="">
              <option value="">None</option>
              {streams.map((st) => <option key={st.code} value={st.code}>{st.name}</option>)}
            </select>
          </label>
          <label>Type
            <select name="examType" required defaultValue="ENTRANCE">
              <option value="ENTRANCE">Entrance</option>
              <option value="RECRUITMENT">Recruitment</option>
              <option value="SCHOLARSHIP">Scholarship</option>
            </select>
          </label>
          <label>Level
            <select name="level" required defaultValue="UG">
              <option value="UG">UG</option>
              <option value="PG">PG</option>
              <option value="JOB">Job</option>
            </select>
          </label>
          <label>Official URL<input name="officialUrl" type="url" /></label>
          <button type="submit" className={s.btn}>Create exam</button>
        </form>
      </section>
      {exams.map((e) => (
        <section key={String(e.code)} className={s.card}>
          <h2>Edit {String(e.name ?? e.code)}</h2>
          <form action={opsAction} className={s.form}>
            <input type="hidden" name="op" value="exam.update" />
            <input type="hidden" name="back" value={back} />
            <input type="hidden" name="code" value={String(e.code ?? "")} />
            <label>Exam body
              <select name="examBodyId" required defaultValue={String(e.examBodyId ?? "")}>
                {bodies.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
            </label>
            <label>Name<input name="name" required defaultValue={String(e.name ?? "")} /></label>
            <label>Short name<input name="shortName" defaultValue={String(e.shortName ?? "")} /></label>
            <label>Stream
              <select name="streamCode" defaultValue={String(e.streamCode ?? "")}>
                <option value="">None</option>
                {streams.map((st) => <option key={st.code} value={st.code}>{st.name}</option>)}
              </select>
            </label>
            <label>Type
              <select name="examType" required defaultValue={String(e.examType ?? "ENTRANCE")}>
                <option value="ENTRANCE">Entrance</option>
                <option value="RECRUITMENT">Recruitment</option>
                <option value="SCHOLARSHIP">Scholarship</option>
              </select>
            </label>
            <label>Level
              <select name="level" required defaultValue={String(e.level ?? "UG")}>
                <option value="UG">UG</option>
                <option value="PG">PG</option>
                <option value="JOB">Job</option>
              </select>
            </label>
            <label>Official URL<input name="officialUrl" type="url" defaultValue={String(e.officialUrl ?? "")} /></label>
            <label style={{ display: "flex", alignItems: "center", gap: 6 }}><input type="checkbox" name="active" defaultChecked={e.active !== false} /> Active</label>
            <button type="submit" className={s.btn}>Save {String(e.name ?? e.code)}</button>
          </form>
        </section>
      ))}
    </>
  );
}
