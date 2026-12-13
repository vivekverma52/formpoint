import Link from "next/link";
import { ownerSession, opsGet } from "@/lib/superadmin";
import { opsAction } from "../../actions";
import { Flash, LoadError, OpButton } from "../../ui";
import s from "../../ops.module.css";

export const metadata = { title: "Scholarship scheme" };

type Props = { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };
type Scheme = {
  id: string; name: string; schemeLevel: string; stateCode: string | null;
  eligibilityText: string | null; benefitText: string | null; officialUrl: string | null; status: string;
};

export default async function ScholarshipGovtDetailPage({ params, searchParams }: Props) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const { token } = await ownerSession();
  const back = `/owner-dashboard/ops/scholarships-govt/${encodeURIComponent(id)}`;
  const listRes = await opsGet<Scheme[]>("autofill", "/admin/scholarships", token);
  const scheme = listRes.ok ? listRes.data.find((r) => r.id === id) : null;

  return (
    <>
      <div className={s.title}><div><h1>{scheme?.name ?? "Scholarship scheme"}</h1><p><Link href="/owner-dashboard/ops/scholarships-govt" style={{ color: "var(--blue)" }}>← All schemes</Link></p></div></div>
      <Flash sp={sp} />
      {!listRes.ok ? <LoadError message={listRes.message} /> : !scheme ? <LoadError message="Scheme not found." /> : (
        <section className={s.card}>
          <h2>Details</h2>
          <form action={opsAction} className={s.form}>
            <input type="hidden" name="op" value="scholarshipGovt.update" />
            <input type="hidden" name="back" value={back} />
            <input type="hidden" name="id" value={scheme.id} />
            <label>Name<input name="name" required defaultValue={scheme.name} /></label>
            <label>Scheme level
              <select name="schemeLevel" required defaultValue={scheme.schemeLevel}>
                <option value="CENTRAL">Central</option>
                <option value="STATE">State</option>
              </select>
            </label>
            <label>State code<input name="stateCode" maxLength={2} defaultValue={scheme.stateCode ?? ""} /></label>
            <label>Status
              <select name="status" required defaultValue={scheme.status}>
                <option value="ACTIVE">Active</option>
                <option value="INACTIVE">Inactive</option>
              </select>
            </label>
            <label style={{ flex: "1 1 100%" }}>Eligibility<input name="eligibilityText" defaultValue={scheme.eligibilityText ?? ""} /></label>
            <label style={{ flex: "1 1 100%" }}>Benefit<input name="benefitText" defaultValue={scheme.benefitText ?? ""} /></label>
            <label style={{ flex: "1 1 100%" }}>Official URL<input name="officialUrl" type="url" defaultValue={scheme.officialUrl ?? ""} /></label>
            <button type="submit" className={s.btn}>Save</button>
          </form>
          <OpButton op="scholarshipGovt.delete" back="/owner-dashboard/ops/scholarships-govt" fields={{ id: scheme.id }} tone="danger">Delete scheme</OpButton>
        </section>
      )}
    </>
  );
}
