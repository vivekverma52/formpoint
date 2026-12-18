import { ownerSession, opsGet } from "@/lib/superadmin";
import { PendingButton } from "../PendingButton";
import { bulkApplyNoticesAction, opsAction } from "../actions";
import { DataTable, Flash, LoadError, OpButton, cell } from "../ui";
import s from "../ops.module.css";

export const metadata = { title: "Exam notices" };

/** The row checkboxes join this form by its id (form="…"): each row already has its own form, and forms can't nest. */
const BULK_FORM = "bulk-apply-notices";

type SP = { searchParams: Promise<Record<string, string | string[] | undefined>> };

/**
 * GET /admin/notices?status=PENDING_REVIEW (scraped exam-date-change notices),
 * POST /admin/notices/{id}/review?status=APPLIED|IGNORED&note=, POST /admin/notices/scrape-now → { newNotices }.
 * "Apply selected" runs the same review call for every ticked row.
 */
export default async function NoticesPage({ searchParams }: SP) {
  const sp = await searchParams;
  const { token } = await ownerSession();
  const back = "/owner-dashboard/ops/notices";
  const res = await opsGet<Record<string, unknown>[]>("autofill", "/admin/notices?status=PENDING_REVIEW", token);
  const rows = res.ok && Array.isArray(res.data) ? res.data : [];
  return (
    <>
      <div className={s.title}>
        <div><h1>Exam notices</h1><p>Date changes scraped from official exam sites. Apply the real ones, ignore the noise.</p></div>
        <OpButton op="notice.scrape" back={back}>Scrape now</OpButton>
      </div>
      <Flash sp={sp} />
      {rows.length > 0 && (
        <form id={BULK_FORM} action={bulkApplyNoticesAction} style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap", margin: "12px 0" }}>
          <PendingButton pendingText="Applying…">Apply selected</PendingButton>
          <span style={{ fontSize: 13, color: "var(--mute)" }}>Tick the notices to mark as applied.</span>
        </form>
      )}
      {!res.ok ? <LoadError message={res.message} /> : (
        <DataTable rows={rows} maxCols={6} empty="No notices waiting for review." actions={(r) => {
          const id = String(r.id ?? "");
          if (!id) return null;
          return (
            <>
              <input type="checkbox" name="noticeId" value={id} form={BULK_FORM} aria-label={`Select notice: ${cell(r.title ?? r.examName ?? r.examCode ?? id)}`}
                style={{ width: 18, height: 18, verticalAlign: "middle", cursor: "pointer", accentColor: "var(--blue)" }} />
              <form action={opsAction} className={s.opForm} style={{ display: "inline-flex", gap: 6 }}>
                <input type="hidden" name="op" value="notice.review" />
                <input type="hidden" name="back" value={back} />
                <input type="hidden" name="recordId" value={id} />
                <input name="note" placeholder="Note (optional)" aria-label="Review note" style={{ height: 32, borderRadius: 8, border: "1px solid var(--line)", padding: "0 8px", font: "inherit", fontSize: 13, background: "var(--panel)", color: "var(--paper)" }} />
                <button type="submit" name="status" value="APPLIED" className={s.op} data-tone="primary">Apply</button>
                <button type="submit" name="status" value="IGNORED" className={s.op}>Ignore</button>
              </form>
            </>
          );
        }} />
      )}
    </>
  );
}
