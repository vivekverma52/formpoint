import Link from "next/link";
import { ownerSession, opsGet, qs } from "@/lib/superadmin";
import { opsAction } from "../../actions";
import { DataTable, Flash, LoadError, OpButton } from "../../ui";
import s from "../../ops.module.css";

export const metadata = { title: "Notification templates" };

type SP = { searchParams: Promise<Record<string, string | string[] | undefined>> };
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.trim() || "";

/**
 * GET /admin/notifications/templates?code=&channel= and POST /admin/notifications/templates (always a new
 * DRAFT version, never edits in place) + POST /admin/notifications/templates/{id}/approve (only approved
 * versions dispatch). Both already existed on the backend (NotificationAdminController) with no UI anywhere.
 */
export default async function TemplatesPage({ searchParams }: SP) {
  const sp = await searchParams;
  const { token } = await ownerSession();
  const code = one(sp.code), channel = one(sp.channel);
  const back = "/owner-dashboard/ops/notifications/templates";
  const res = await opsGet<Record<string, unknown>[]>("notification", `/admin/notifications/templates${qs({ code, channel })}`, token);
  return (
    <>
      <div className={s.title}>
        <div><h1>Notification templates</h1><p>Every code/channel/language gets its own version history. A new save always creates a fresh DRAFT — approve it before it can be dispatched.</p></div>
        <Link href="/owner-dashboard/ops/notifications/delivery" style={{ color: "var(--blue)", fontSize: 14 }}>View delivery log →</Link>
      </div>
      <Flash sp={sp} />
      <div className={s.card}>
        <form className={s.toolbar} action={back} method="get">
          <input name="code" placeholder="Template code" defaultValue={code} aria-label="Template code" />
          <input name="channel" placeholder="Channel, e.g. EMAIL, SMS, PUSH" defaultValue={channel} aria-label="Channel" />
          <button type="submit">Filter</button>
          {(code || channel) && <Link href={back}>Clear</Link>}
        </form>
      </div>
      {!res.ok ? <LoadError message={res.status === 503 ? "The notification service isn't available yet." : res.message} /> : (
        <DataTable rows={Array.isArray(res.data) ? res.data : []} maxCols={8} empty="No templates match." actions={(r) => {
          const id = String(r.id ?? "");
          if (!id || r.status === "APPROVED") return null;
          return <OpButton op="template.approve" back={back} fields={{ id }} tone="primary">Approve</OpButton>;
        }} />
      )}
      <section className={s.card}>
        <h2>Create a new version</h2>
        <p style={{ margin: 0, fontSize: 13, color: "var(--mute)" }}>Saves as a new DRAFT version of this code/channel/language — the existing APPROVED version keeps dispatching until this one is approved too.</p>
        <form action={opsAction} className={s.form}>
          <input type="hidden" name="op" value="template.create" />
          <input type="hidden" name="back" value={back} />
          <label>Code<input name="code" required placeholder="e.g. APPLICATION_SUBMITTED" /></label>
          <label>Channel
            <select name="channel" required defaultValue="">
              <option value="" disabled>Choose</option>
              <option value="EMAIL">Email</option><option value="SMS">SMS</option><option value="PUSH">Push</option><option value="IN_APP">In-app</option>
            </select>
          </label>
          <label>Language code<input name="languageCode" required defaultValue="en" /></label>
          <label>Category<input name="category" required placeholder="e.g. TRANSACTIONAL" /></label>
          <label>Subject (email only)<input name="subject" /></label>
          <label style={{ flex: "1 1 100%" }}>Body<textarea name="body" required rows={4} /></label>
          <label>Variables (comma-separated)<input name="variables" placeholder="studentName, applicationNo" /></label>
          <label>DLT template ID (SMS only)<input name="dltTemplateId" /></label>
          <button type="submit" className={s.btn}>Save as new draft</button>
        </form>
      </section>
    </>
  );
}
