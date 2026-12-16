import { ownerSession, opsGet, qs } from "@/lib/superadmin";
import { DataTable, LoadError } from "../ui";
import s from "../ops.module.css";

export const metadata = { title: "Visitors" };
type SP = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function VisitorsPage({ searchParams }: SP) {
  const sp = await searchParams;
  const { token } = await ownerSession();
  const linkedOnly = sp.linkedOnly === "true" ? "true" : "";
  const res = await opsGet<Record<string, unknown>[]>("autofill", `/admin/visitors${qs({ linkedOnly: linkedOnly || undefined, limit: 100 })}`, token);
  return (
    <>
      <div className={s.title}><div><h1>Visitors</h1><p>Anonymous top-of-funnel traffic. Open a visitor to see events.</p></div></div>
      <form className={s.toolbar} action="/owner-dashboard/ops/visitors" method="get">
        <label style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <input type="checkbox" name="linkedOnly" value="true" defaultChecked={linkedOnly === "true"} /> Linked only
        </label>
        <button type="submit">Filter</button>
      </form>
      {!res.ok ? <LoadError message={res.message} /> : (
        <DataTable
          rows={Array.isArray(res.data) ? res.data : []}
          link={(r) => (r.anonymousId ? `/owner-dashboard/ops/visitors/${encodeURIComponent(String(r.anonymousId))}` : null)}
          empty="No visitors recorded yet."
        />
      )}
    </>
  );
}
