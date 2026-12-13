import { redirect } from "next/navigation";

<<<<<<< HEAD
export const metadata = { title: "Reward claims" };

type SP = { searchParams: Promise<Record<string, string | string[] | undefined>> };

/**
 * GET /admin/reward-claims?status=PENDING_REVIEW and POST /admin/reward-claims/{id}/review?status=APPROVED|REJECTED&points=.
 * A linked fill session's reported outcome is only a hint: the proof document is the evidence, never auto-approve.
 */
export default async function RewardClaimsPage({ searchParams }: SP) {
  const sp = await searchParams;
  const { token } = await adminSession();
  const back = "/admin/reward-claims";
  const res = await adminGet<Record<string, unknown>[]>("payment", `${back}?status=PENDING_REVIEW`, token);
  return (
    <>
      <div className={s.title}><div><h1>Reward claims</h1><p>Students claiming points for a submitted exam form. Check the proof, then approve with points or reject.</p></div></div>
      <Flash sp={sp} />
      {!res.ok ? <LoadError message={res.status === 503 ? "The payment service isn't available yet." : res.message} /> : (
        <DataTable rows={Array.isArray(res.data) ? res.data : []} maxCols={6} empty="No claims waiting for review." actions={(r) => {
          const id = String(r.id ?? r.claimId ?? "");
          if (!id) return null;
          const docId = typeof r.documentId === "string" ? r.documentId : null;
          // One form, two submit buttons: the clicked button supplies the status; points apply only on approve.
          return (
            <form action={adminAction} className={s.opForm} style={{ display: "inline-flex", gap: 6 }}>
              {/* GET /admin/documents/{id}/file: the admin-only read that bypasses per-student ownership. */}
              {docId && <a href={`/api/admin/documents/${encodeURIComponent(docId)}/file`} target="_blank" rel="noopener noreferrer" className={s.op}>View proof</a>}
              <input type="hidden" name="op" value="reward.review" />
              <input type="hidden" name="back" value={back} />
              <input type="hidden" name="id" value={id} />
              <input name="points" type="number" min={1} step={1} placeholder="Points" aria-label="Points to award" style={{ width: 90, height: 32, borderRadius: 8, border: "1px solid var(--line)", padding: "0 8px", font: "inherit", fontSize: 13, background: "var(--panel)", color: "var(--paper)" }} />
              <button type="submit" name="status" value="APPROVED" className={s.op} data-tone="primary">Approve</button>
              <button type="submit" name="status" value="REJECTED" className={s.op} data-tone="danger">Reject</button>
            </form>
          );
        }} />
      )}
    </>
  );
=======
/** Retired — moved to /owner-dashboard/ops/reward-claims as part of the Phase 2 admin-surface consolidation. */
export default function RewardClaimsRedirect() {
  redirect("/owner-dashboard/ops/reward-claims");
>>>>>>> 3029c3b7f3a9d37ea824f5ae11a014ce0ab35d0b
}
