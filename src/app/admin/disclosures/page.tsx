import { adminGet, adminSession } from "@/lib/admin";
import { adminAction } from "../actions";
import { DataTable, Flash, LoadError, OpButton } from "../ui";
import s from "../admin.module.css";

export const metadata = { title: "AICTE disclosures" };

type SP = { searchParams: Promise<Record<string, string | string[] | undefined>> };

/** GET /admin/disclosures?status=PENDING_REVIEW, POST /admin/disclosures/run?limit=, POST /admin/disclosures/{id}/review?status=. */
export default async function DisclosuresPage({ searchParams }: SP) {
  const sp = await searchParams;
  const { token } = await adminSession();
  const back = "/admin/disclosures";
  const res = await adminGet<Record<string, unknown>[]>("autofill", `${back}?status=PENDING_REVIEW`, token);
  return (
    <>
      <div className={s.title}><div><h1>AICTE disclosures</h1><p>Mandatory-disclosure documents found by the crawler, waiting for review.</p></div></div>
      <Flash sp={sp} />
      <form action={adminAction} className={s.form}>
        <input type="hidden" name="op" value="disclosure.run" />
        <input type="hidden" name="back" value={back} />
        <label style={{ flex: "0 1 200px" }}>Colleges to crawl<input name="limit" type="number" min={1} max={100} defaultValue={10} /></label>
        <button type="submit" className={s.btn}>Run crawl now</button>
      </form>
      {!res.ok ? <LoadError message={res.message} /> : (
        <DataTable rows={Array.isArray(res.data) ? res.data : []} maxCols={8} empty="Nothing waiting for review." actions={(r) => {
          const id = String(r.id ?? "");
          if (!id) return null;
          return (
            <>
              <OpButton op="disclosure.review" back={back} fields={{ id, status: "APPROVED" }} tone="primary">Approve</OpButton>
              <OpButton op="disclosure.review" back={back} fields={{ id, status: "REJECTED" }} tone="danger">Reject</OpButton>
            </>
          );
        }} />
      )}
      <p style={{ margin: 0, fontSize: 13, color: "var(--mute)" }}>Review statuses (APPROVED / REJECTED) are our assumption; the API doc doesn&apos;t list them.</p>
    </>
  );
}
