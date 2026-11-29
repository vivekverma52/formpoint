import { adminGet, adminSession } from "@/lib/admin";
import { adminAction } from "../actions";
import { DataTable, Flash, LoadError, OpButton } from "../ui";
import s from "../admin.module.css";

export const metadata = { title: "Exam notices" };

type SP = { searchParams: Promise<Record<string, string | string[] | undefined>> };

/**
 * GET /admin/notices?status=PENDING_REVIEW (scraped exam-date-change notices),
 * POST /admin/notices/{id}/review?status=APPLIED|IGNORED&note=, POST /admin/notices/scrape-now → { newNotices }.
 */
export default async function NoticesPage({ searchParams }: SP) {
  const sp = await searchParams;
  const { token } = await adminSession();
  const back = "/admin/notices";
  const res = await adminGet<Record<string, unknown>[]>("autofill", `${back}?status=PENDING_REVIEW`, token);
  return (
    <>
      <div className={s.title}>
        <div><h1>Exam notices</h1><p>Date changes scraped from official exam sites. Apply the real ones, ignore the noise.</p></div>
        <OpButton op="notice.scrape" back={back}>Scrape now</OpButton>
      </div>
      <Flash sp={sp} />
      {!res.ok ? <LoadError message={res.message} /> : (
        <DataTable rows={Array.isArray(res.data) ? res.data : []} maxCols={6} empty="No notices waiting for review." actions={(r) => {
          const id = String(r.id ?? "");
          if (!id) return null;
          // One form, two submit buttons: the clicked button's name/value supplies the status.
          return (
            <form action={adminAction} className={s.opForm} style={{ display: "inline-flex", gap: 6 }}>
              <input type="hidden" name="op" value="notice.review" />
              <input type="hidden" name="back" value={back} />
              <input type="hidden" name="id" value={id} />
              <input name="note" placeholder="Note (optional)" aria-label="Review note" style={{ height: 32, borderRadius: 8, border: "1px solid var(--line)", padding: "0 8px", font: "inherit", fontSize: 13, background: "var(--panel)", color: "var(--paper)" }} />
              <button type="submit" name="status" value="APPLIED" className={s.op} data-tone="primary">Apply</button>
              <button type="submit" name="status" value="IGNORED" className={s.op}>Ignore</button>
            </form>
          );
        }} />
      )}
    </>
  );
}
