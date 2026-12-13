import { ownerSession, opsGet } from "@/lib/superadmin";
import { opsAction } from "../actions";
import { DataTable, Flash, LoadError, OpButton } from "../ui";
import s from "../ops.module.css";

export const metadata = { title: "Government scholarships" };

type SP = { searchParams: Promise<Record<string, string | string[] | undefined>> };
type Staged = { id: string; scholarshipName: string; schemeLevel: string; stateCode: string | null };

export default async function ScholarshipsGovtPage({ searchParams }: SP) {
  const sp = await searchParams;
  const { token } = await ownerSession();
  const back = "/owner-dashboard/ops/scholarships-govt";
  const [listRes, candidatesRes] = await Promise.all([
    opsGet<Record<string, unknown>[]>("autofill", "/admin/scholarships", token),
    opsGet<Staged[]>("autofill", "/admin/scholarships/import/candidates", token),
  ]);
  const candidates = candidatesRes.ok && Array.isArray(candidatesRes.data) ? candidatesRes.data : [];

  return (
    <>
      <div className={s.title}><div><h1>Government scholarships</h1><p>The public, not-tied-to-one-college scholarship catalog. Open one to edit or retire it.</p></div></div>
      <Flash sp={sp} />
      {!listRes.ok ? <LoadError message={listRes.message} /> : (
        <DataTable rows={Array.isArray(listRes.data) ? listRes.data : []} empty="No schemes yet." link={(r) => (r.id ? `/owner-dashboard/ops/scholarships-govt/${encodeURIComponent(String(r.id))}` : null)} />
      )}
      <section className={s.card}>
        <h2>Pending import from the data pipeline</h2>
        <p style={{ margin: 0, fontSize: 13, color: "var(--mute)" }}>Schemes the National Scholarship Portal pipeline has staged but not yet promoted to the public catalog. Safe to re-run — already-merged rows are skipped.</p>
        {!candidatesRes.ok ? <LoadError message={candidatesRes.message} /> : candidates.length === 0 ? (
          <p className={s.empty}>Nothing pending.</p>
        ) : (
          <DataTable rows={candidates} empty="Nothing pending." maxCols={4} />
        )}
        {candidates.length > 0 && <OpButton op="scholarshipGovt.import" back={back} tone="primary">Import {candidates.length} pending scheme{candidates.length === 1 ? "" : "s"}</OpButton>}
      </section>
      <section className={s.card}>
        <h2>New scheme</h2>
        <p style={{ margin: 0, fontSize: 13, color: "var(--mute)" }}>Enter one by hand rather than waiting for the pipeline.</p>
        <form action={opsAction} className={s.form}>
          <input type="hidden" name="op" value="scholarshipGovt.create" />
          <input type="hidden" name="back" value={back} />
          <label>Name<input name="name" required /></label>
          <label>Scheme level
            <select name="schemeLevel" required defaultValue="">
              <option value="" disabled>Choose</option>
              <option value="CENTRAL">Central</option>
              <option value="STATE">State</option>
            </select>
          </label>
          <label>State code (if state-level)<input name="stateCode" maxLength={2} placeholder="e.g. MH" /></label>
          <label style={{ flex: "1 1 100%" }}>Eligibility<input name="eligibilityText" /></label>
          <label style={{ flex: "1 1 100%" }}>Benefit<input name="benefitText" /></label>
          <label style={{ flex: "1 1 100%" }}>Official URL<input name="officialUrl" type="url" /></label>
          <button type="submit" className={s.btn}>Create</button>
        </form>
      </section>
    </>
  );
}
