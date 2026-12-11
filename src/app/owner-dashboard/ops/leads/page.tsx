import { ownerSession, opsGet, qs } from "@/lib/superadmin";
import { DataTable, LoadError } from "../ui";
import s from "../ops.module.css";

export const metadata = { title: "Leads" };

type SP = { searchParams: Promise<Record<string, string | string[] | undefined>> };

/**
 * GET /admin/visitors/contact-captures?status=&unpromotedOnly= -- whatever the visitor
 * contact-capture widget has collected, short of full crm.lead promotion (no consumer-
 * facing capture widget exists yet; this reviews whatever the endpoint already has).
 */
export default async function LeadsPage({ searchParams }: SP) {
  const sp = await searchParams;
  const { token } = await ownerSession();
  const status = typeof sp.status === "string" ? sp.status : "";
  const res = await opsGet<Record<string, unknown>[]>("autofill", `/admin/visitors/contact-captures${qs({ status: status || undefined, limit: 100 })}`, token);
  return (
    <>
      <div className={s.title}><div><h1>Leads</h1><p>Visitor contact captures, awaiting triage. Open one to update its status or add a note.</p></div></div>
      <form className={s.toolbar} action="/owner-dashboard/ops/leads" method="get">
        <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 14, color: "var(--soft)" }}>Status
          <select name="status" defaultValue={status}>
            <option value="">All</option>
            <option value="NEW">New</option>
            <option value="CONTACTED">Contacted</option>
            <option value="CLOSED">Closed</option>
          </select>
        </label>
        <button type="submit">Filter</button>
      </form>
      {!res.ok ? <LoadError message={res.message} /> : (
        <DataTable
          rows={Array.isArray(res.data) ? res.data : []}
          empty="No captures yet."
          maxCols={8}
          link={(r) => (r.id ? `/owner-dashboard/ops/leads/${encodeURIComponent(String(r.id))}` : null)}
        />
      )}
    </>
  );
}
