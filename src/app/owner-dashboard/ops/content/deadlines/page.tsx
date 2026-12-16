import { ownerSession, opsGet } from "@/lib/superadmin";
import { replaceDeadlinesAction } from "../actions";
import { Flash, LoadError } from "../../ui";
import s from "../../ops.module.css";

export const metadata = { title: "Deadlines" };

type SP = { searchParams: Promise<Record<string, string | string[] | undefined>> };
type Deadline = { id: string; title: string; byText: string | null; deadlineDate: string | null; exam: string | null; sortOrder: number; active: boolean };

const SPARE_ROWS = 3;

export default async function DeadlinesPage({ searchParams }: SP) {
  const sp = await searchParams;
  const { token } = await ownerSession();
  const back = "/owner-dashboard/ops/content/deadlines";
  const res = await opsGet<Deadline[]>("autofill", "/admin/content/deadlines", token);
  const existing = res.ok && Array.isArray(res.data) ? res.data : [];
  const rows = [...existing, ...Array.from({ length: SPARE_ROWS }, () => ({ id: "", title: "", byText: "", deadlineDate: "", exam: "", sortOrder: existing.length, active: false }))];

  return (
    <>
      <div className={s.title}><div><h1>Deadlines</h1><p>Homepage deadline cards.</p></div></div>
      <Flash sp={sp} />
      {!res.ok ? <LoadError message={res.message} /> : (
        <form action={replaceDeadlinesAction} className={s.form}>
          <input type="hidden" name="back" value={back} />
          <div className={s.rows}>
            {rows.map((r, i) => (
              <div key={i} className={s.rowItem}>
                <input name={`deadline[${i}].title`} placeholder="Title" defaultValue={r.title} aria-label="Title" style={{ flex: 1 }} />
                <input name={`deadline[${i}].byText`} placeholder="By (organization)" defaultValue={r.byText ?? ""} aria-label="By" style={{ flex: 1 }} />
                <input name={`deadline[${i}].deadlineDate`} type="date" defaultValue={r.deadlineDate ?? ""} aria-label="Date" />
                <input name={`deadline[${i}].exam`} placeholder="Related exam" defaultValue={r.exam ?? ""} aria-label="Exam" style={{ flex: 1 }} />
                <input name={`deadline[${i}].sortOrder`} type="number" defaultValue={r.sortOrder} aria-label="Sort order" style={{ width: 70 }} />
                <label style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 13 }}>
                  <input type="checkbox" name={`deadline[${i}].active`} defaultChecked={r.active} /> Active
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
