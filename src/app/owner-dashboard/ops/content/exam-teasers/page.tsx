import { ownerSession, opsGet } from "@/lib/superadmin";
import { replaceExamTeasersAction } from "../actions";
import { Flash, LoadError } from "../../ui";
import s from "../../ops.module.css";

export const metadata = { title: "Exam teaser cards" };

type SP = { searchParams: Promise<Record<string, string | string[] | undefined>> };
type ExamTeaser = { id: string; key: string; fullName: string; conductedBy: string | null; examDate: string | null; unit: string | null; acceptedBy: string | null; sortOrder: number; active: boolean };

const SPARE_ROWS = 3;

export default async function ExamTeasersPage({ searchParams }: SP) {
  const sp = await searchParams;
  const { token } = await ownerSession();
  const back = "/owner-dashboard/ops/content/exam-teasers";
  const res = await opsGet<ExamTeaser[]>("autofill", "/admin/content/exam-teasers", token);
  const existing = res.ok && Array.isArray(res.data) ? res.data : [];
  const rows = [...existing, ...Array.from({ length: SPARE_ROWS }, () => ({ id: "", key: "", fullName: "", conductedBy: "", examDate: "", unit: "", acceptedBy: "", sortOrder: existing.length, active: false }))];

  return (
    <>
      <div className={s.title}><div><h1>Exam teaser cards</h1><p>Homepage summary cards for major entrance exams.</p></div></div>
      <Flash sp={sp} />
      {!res.ok ? <LoadError message={res.message} /> : (
        <form action={replaceExamTeasersAction} className={s.form}>
          <input type="hidden" name="back" value={back} />
          <div className={s.rows}>
            {rows.map((r, i) => (
              <div key={i} className={s.rowItem}>
                <input name={`exam[${i}].key`} placeholder="key, e.g. JEE_MAIN" defaultValue={r.key} aria-label="Key" style={{ width: 140 }} />
                <input name={`exam[${i}].fullName`} placeholder="Full name" defaultValue={r.fullName} aria-label="Full name" style={{ flex: 1 }} />
                <input name={`exam[${i}].conductedBy`} placeholder="Conducted by" defaultValue={r.conductedBy ?? ""} aria-label="Conducted by" style={{ flex: 1 }} />
                <input name={`exam[${i}].examDate`} type="date" defaultValue={r.examDate ?? ""} aria-label="Exam date" />
                <select name={`exam[${i}].unit`} defaultValue={r.unit ?? ""} aria-label="Unit">
                  <option value="">Unit…</option><option value="rank">Rank</option><option value="pct">Percentile</option><option value="score">Score</option>
                </select>
                <input name={`exam[${i}].acceptedBy`} placeholder="Accepted by" defaultValue={r.acceptedBy ?? ""} aria-label="Accepted by" style={{ flex: 1 }} />
                <input name={`exam[${i}].sortOrder`} type="number" defaultValue={r.sortOrder} aria-label="Sort order" style={{ width: 70 }} />
                <label style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 13 }}>
                  <input type="checkbox" name={`exam[${i}].active`} defaultChecked={r.active} /> Active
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
