import Link from "next/link";
import { ownerSession, opsGet, qs } from "@/lib/superadmin";
import { DataTable, Flash, LoadError, OpButton } from "../ui";
import s from "../ops.module.css";

export const metadata = { title: "College claims" };

type SP = { searchParams: Promise<Record<string, string | string[] | undefined>> };
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.trim() || "";

/** GET /admin/claims?status= (ClaimRequestDto[]) and POST /admin/claims/{id}/review?status=. */
export default async function ClaimsPage({ searchParams }: SP) {
  const sp = await searchParams;
  const { token } = await ownerSession();
  const status = one(sp.status) || "PENDING";
  const back = "/owner-dashboard/ops/claims";
  const res = await opsGet<Record<string, unknown>[]>("autofill", `/admin/claims${qs({ status })}`, token);
  return (
    <>
      <div className={s.title}><div><h1>College claims</h1><p>People saying they represent a college. Verify them before approving.</p></div></div>
      <Flash sp={sp} />
      <form className={s.toolbar} action={back} method="get">
        <input name="status" defaultValue={status} aria-label="Status" placeholder="Status, e.g. PENDING" />
        <button type="submit">Filter</button>
        {status !== "PENDING" && <Link href={back}>Back to pending</Link>}
      </form>
      {!res.ok ? <LoadError message={res.message} /> : (
        <DataTable rows={Array.isArray(res.data) ? res.data : []} maxCols={8} empty="No claims to review." actions={(r) => {
          const id = String(r.id ?? "");
          if (!id) return null;
          return (
            <>
              <OpButton op="claim.review" back={back} fields={{ id, status: "APPROVED" }} tone="primary">Approve</OpButton>
              <OpButton op="claim.review" back={back} fields={{ id, status: "REJECTED" }} tone="danger">Reject</OpButton>
            </>
          );
        }} />
      )}
      <p style={{ margin: 0, fontSize: 13, color: "var(--mute)" }}>Review statuses (APPROVED / REJECTED) are our assumption; the API doc doesn&apos;t list them.</p>
    </>
  );
}
