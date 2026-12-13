import { ownerSession, opsGet } from "@/lib/superadmin";
import { replaceScholarshipTeasersAction } from "../actions";
import { Flash, LoadError } from "../../ui";
import s from "../../ops.module.css";

export const metadata = { title: "Scholarship teaser cards" };

type SP = { searchParams: Promise<Record<string, string | string[] | undefined>> };
type ScholarshipTeaser = { id: string; name: string; byText: string | null; amount: string | null; per: string | null; eligibility: string | null; sortOrder: number; active: boolean };

const SPARE_ROWS = 3;

export default async function ScholarshipTeasersPage({ searchParams }: SP) {
  const sp = await searchParams;
  const { token } = await ownerSession();
  const back = "/owner-dashboard/ops/content/scholarship-teasers";
  const res = await opsGet<ScholarshipTeaser[]>("autofill", "/admin/content/scholarship-teasers", token);
  const existing = res.ok && Array.isArray(res.data) ? res.data : [];
  const rows = [...existing, ...Array.from({ length: SPARE_ROWS }, () => ({ id: "", name: "", byText: "", amount: "", per: "", eligibility: "", sortOrder: existing.length, active: false }))];

  return (
    <>
      <div className={s.title}><div><h1>Scholarship teaser cards</h1><p>Homepage scholarship summary cards.</p></div></div>
      <Flash sp={sp} />
      {!res.ok ? <LoadError message={res.message} /> : (
        <form action={replaceScholarshipTeasersAction} className={s.form}>
          <input type="hidden" name="back" value={back} />
          <div className={s.rows}>
            {rows.map((r, i) => (
              <div key={i} className={s.rowItem}>
                <input name={`scholarship[${i}].name`} placeholder="Name" defaultValue={r.name} aria-label="Name" style={{ flex: 1 }} />
                <input name={`scholarship[${i}].byText`} placeholder="By (organization)" defaultValue={r.byText ?? ""} aria-label="By" style={{ flex: 1 }} />
                <input name={`scholarship[${i}].amount`} placeholder="Amount" defaultValue={r.amount ?? ""} aria-label="Amount" style={{ width: 120 }} />
                <input name={`scholarship[${i}].per`} placeholder="Per (e.g. year)" defaultValue={r.per ?? ""} aria-label="Per" style={{ width: 100 }} />
                <input name={`scholarship[${i}].eligibility`} placeholder="Eligibility" defaultValue={r.eligibility ?? ""} aria-label="Eligibility" style={{ flex: 1 }} />
                <input name={`scholarship[${i}].sortOrder`} type="number" defaultValue={r.sortOrder} aria-label="Sort order" style={{ width: 70 }} />
                <label style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 13 }}>
                  <input type="checkbox" name={`scholarship[${i}].active`} defaultChecked={r.active} /> Active
                </label>
              </div>
            ))}
          </div>
          <button type="submit" className={s.btn}>Save</button>
        </form>
      )}
    </>
  );
}
