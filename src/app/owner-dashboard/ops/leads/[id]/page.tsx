import Link from "next/link";
import { ownerSession, opsGet } from "@/lib/superadmin";
import { opsAction } from "../../actions";
import { Facts, Flash, LoadError, OpButton } from "../../ui";
import s from "../../ops.module.css";

export const metadata = { title: "Lead" };

type Props = { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };
type Capture = Record<string, unknown> & { id: string; status: string; note: string | null; promotedLeadId?: string | null };
export default async function LeadDetailPage({ params, searchParams }: Props) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const { token } = await ownerSession();
  const back = `/owner-dashboard/ops/leads/${encodeURIComponent(id)}`;
  const listRes = await opsGet<Capture>("autofill", `/admin/visitors/contact-captures/${encodeURIComponent(id)}`, token);
  const capture = listRes.ok ? listRes.data : null;

  return (
    <>
      <div className={s.title}><div><h1>Lead</h1><p><Link href="/owner-dashboard/ops/leads" style={{ color: "var(--blue)" }}>← All leads</Link></p></div></div>
      <Flash sp={sp} />
      {!listRes.ok ? <LoadError message={listRes.message} /> : !capture ? <LoadError message="Capture not found." /> : (
        <>
          <section className={s.card}>
            <h2>Details</h2>
            <Facts data={capture} />
          </section>
          <section className={s.card}>
            <h2>Triage</h2>
            <form action={opsAction} className={s.form}>
              <input type="hidden" name="op" value="lead.update" />
              <input type="hidden" name="back" value={back} />
              <input type="hidden" name="id" value={capture.id} />
              <label>Status
                <select name="status" required defaultValue={capture.status}>
                  <option value="NEW">New</option>
                  <option value="CONTACTED">Contacted</option>
                  <option value="CLOSED">Closed</option>
                </select>
              </label>
              <label style={{ flex: "1 1 100%" }}>Note<input name="note" defaultValue={capture.note ?? ""} /></label>
              <button type="submit" className={s.btn}>Save</button>
            </form>
            {!capture.promotedLeadId ? (
              <div style={{ marginTop: 12 }}>
                <OpButton op="lead.promote" back={back} fields={{ id: capture.id }} tone="primary">Promote to lead</OpButton>
              </div>
            ) : null}
          </section>
        </>
      )}
    </>
  );
}
