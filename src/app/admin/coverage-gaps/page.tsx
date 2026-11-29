import { adminGet, adminSession, qs } from "@/lib/admin";
import { DataTable, LoadError } from "../ui";
import s from "../admin.module.css";

export const metadata = { title: "Coverage gaps" };

type SP = { searchParams: Promise<Record<string, string | string[] | undefined>> };
type Gaps = { unmatchedSignals?: unknown[]; failedFields?: unknown[] };

/** Rows may be objects or plain strings; tables need objects. */
const rows = (list: unknown[] | undefined) => (Array.isArray(list) ? list.map((x) => (x && typeof x === "object" ? x as Record<string, unknown> : { value: x })) : []);

/** GET /admin/coverage-gaps?limit= → { unmatchedSignals, failedFields }: where the extension's field-matcher falls short. */
export default async function CoverageGapsPage({ searchParams }: SP) {
  const sp = await searchParams;
  const { token } = await adminSession();
  const limit = Math.min(500, Math.max(1, Number(Array.isArray(sp.limit) ? sp.limit[0] : sp.limit) || 50));
  const res = await adminGet<Gaps>("autofill", `/admin/coverage-gaps${qs({ limit })}`, token);
  return (
    <>
      <div className={s.title}><div><h1>Coverage gaps</h1><p>Form fields the extension couldn&apos;t recognise or couldn&apos;t fill. Fix the most frequent first.</p></div></div>
      <form className={s.toolbar} action="/admin/coverage-gaps" method="get">
        <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 14, color: "var(--soft)" }}>Show
          <select name="limit" defaultValue={String(limit)}>{[25, 50, 100, 250].map((n) => <option key={n} value={n}>{n}</option>)}</select>
        </label>
        <button type="submit">Update</button>
      </form>
      {!res.ok ? <LoadError message={res.message} /> : (
        <>
          <section className={s.card}>
            <h2>Unmatched fields</h2>
            <p style={{ margin: 0, fontSize: 14, color: "var(--mute)" }}>Labels the generic matcher had no keyword for.</p>
            <DataTable rows={rows(res.data.unmatchedSignals)} empty="No unmatched fields reported." />
          </section>
          <section className={s.card}>
            <h2>Failed fields</h2>
            <p style={{ margin: 0, fontSize: 14, color: "var(--mute)" }}>Recognised fields the extension couldn&apos;t fill, with the reason.</p>
            <DataTable rows={rows(res.data.failedFields)} empty="No failed fields reported." />
          </section>
        </>
      )}
    </>
  );
}
