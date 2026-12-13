import { ownerSession, opsGet } from "@/lib/superadmin";
import { opsAction } from "../../actions";
import { replaceCategoryRelaxAction, replaceJeeCurveAction } from "../actions";
import { Flash, LoadError } from "../../ui";
import s from "../../ops.module.css";

export const metadata = { title: "Predictor" };

type SP = { searchParams: Promise<Record<string, string | string[] | undefined>> };
type PredictorConfig = { jeeCandidates: number };
type CategoryRelax = { id: string; category: string; rankMult: number; relax: number; sortOrder: number };
type JeeCurvePoint = { id: string; marks: number; percentile: number; sortOrder: number };

const SPARE_ROWS = 3;

export default async function PredictorPage({ searchParams }: SP) {
  const sp = await searchParams;
  const { token } = await ownerSession();
  const back = "/owner-dashboard/ops/content/predictor";
  const [configRes, relaxRes, curveRes] = await Promise.all([
    opsGet<PredictorConfig>("autofill", "/admin/content/predictor", token),
    opsGet<CategoryRelax[]>("autofill", "/admin/content/predictor/category-relax", token),
    opsGet<JeeCurvePoint[]>("autofill", "/admin/content/predictor/jee-curve", token),
  ]);
  const config = configRes.ok ? configRes.data : null;
  const relax = relaxRes.ok && Array.isArray(relaxRes.data) ? relaxRes.data : [];
  const relaxRows = [...relax, ...Array.from({ length: SPARE_ROWS }, () => ({ id: "", category: "", rankMult: 0, relax: 0, sortOrder: relax.length }))];
  const curve = curveRes.ok && Array.isArray(curveRes.data) ? curveRes.data : [];
  const curveRows = [...curve, ...Array.from({ length: SPARE_ROWS }, () => ({ id: "", marks: 0, percentile: 0, sortOrder: curve.length }))];

  return (
    <>
      <div className={s.title}><div><h1>Predictor</h1><p>Category relaxation rules and the JEE marks → percentile curve used by the college predictor tool.</p></div></div>
      <Flash sp={sp} />
      {!config ? <LoadError message={configRes.ok ? "" : configRes.message} /> : (
        <section className={s.card}>
          <h2>Settings</h2>
          <form action={opsAction} className={s.form}>
            <input type="hidden" name="op" value="predictor.update" />
            <input type="hidden" name="back" value={back} />
            <label>JEE candidates this cycle<input name="jeeCandidates" type="number" min={0} defaultValue={config.jeeCandidates} /></label>
            <button type="submit" className={s.btn}>Save</button>
          </form>
        </section>
      )}
      <section className={s.card}>
        <h2>Category relaxation</h2>
        <p style={{ margin: 0, fontSize: 13, color: "var(--mute)" }}>Rank multiplier and percentage relaxation applied per reservation category.</p>
        {!relaxRes.ok ? <LoadError message={relaxRes.message} /> : (
          <form action={replaceCategoryRelaxAction} className={s.form}>
            <input type="hidden" name="back" value={back} />
            <div className={s.rows}>
              {relaxRows.map((r, i) => (
                <div key={i} className={s.rowItem}>
                  <input name={`relax[${i}].category`} placeholder="Category, e.g. OBC" defaultValue={r.category} aria-label="Category" style={{ flex: 1 }} />
                  <input name={`relax[${i}].rankMult`} type="number" step="0.01" placeholder="Rank multiplier" defaultValue={r.rankMult || ""} aria-label="Rank multiplier" style={{ width: 140 }} />
                  <input name={`relax[${i}].relax`} type="number" step="0.01" placeholder="Relaxation %" defaultValue={r.relax || ""} aria-label="Relaxation %" style={{ width: 120 }} />
                  <input name={`relax[${i}].sortOrder`} type="number" defaultValue={r.sortOrder} aria-label="Sort order" style={{ width: 70 }} />
                </div>
              ))}
            </div>
            <button type="submit" className={s.btn}>Save category relaxation</button>
          </form>
        )}
      </section>
      <section className={s.card}>
        <h2>JEE marks → percentile curve</h2>
        {!curveRes.ok ? <LoadError message={curveRes.message} /> : (
          <form action={replaceJeeCurveAction} className={s.form}>
            <input type="hidden" name="back" value={back} />
            <div className={s.rows}>
              {curveRows.map((r, i) => (
                <div key={i} className={s.rowItem}>
                  <input name={`point[${i}].marks`} type="number" placeholder="Marks" defaultValue={r.marks || ""} aria-label="Marks" style={{ width: 120 }} />
                  <input name={`point[${i}].percentile`} type="number" step="0.01" placeholder="Percentile" defaultValue={r.percentile || ""} aria-label="Percentile" style={{ width: 120 }} />
                  <input name={`point[${i}].sortOrder`} type="number" defaultValue={r.sortOrder} aria-label="Sort order" style={{ width: 70 }} />
                </div>
              ))}
            </div>
            <button type="submit" className={s.btn}>Save curve</button>
          </form>
        )}
      </section>
    </>
  );
}
