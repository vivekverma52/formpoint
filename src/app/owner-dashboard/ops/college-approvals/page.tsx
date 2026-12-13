import { ownerSession, opsGet } from "@/lib/superadmin";
import { DataTable, Flash, LoadError, OpButton } from "../ui";
import s from "../ops.module.css";

export const metadata = { title: "College approvals" };

type SP = { searchParams: Promise<Record<string, string | string[] | undefined>> };

/** GET /admin/colleges/pending (new in Phase 2 — CollegeAdminRepository#findPendingRegistrations) with approve/reject per row. */
export default async function CollegeApprovalsPage({ searchParams }: SP) {
  const sp = await searchParams;
  const { token } = await ownerSession();
  const back = "/owner-dashboard/ops/college-approvals";
  const res = await opsGet<Record<string, unknown>[]>("autofill", "/admin/colleges/pending", token);
  return (
    <>
      <div className={s.title}><div><h1>College approvals</h1><p>Colleges that self-registered, waiting to be verified before they go live and the registrant gets COLLEGE_ADMIN.</p></div></div>
      <Flash sp={sp} />
      {!res.ok ? <LoadError message={res.message} /> : (
        <DataTable rows={Array.isArray(res.data) ? res.data : []} empty="No pending registrations." actions={(r) => {
          const id = String(r.id ?? "");
          if (!id) return null;
          return (
            <>
              <OpButton op="college.approve" back={back} fields={{ id }} tone="primary">Approve</OpButton>
              <OpButton op="college.reject" back={back} fields={{ id }} tone="danger">Reject</OpButton>
            </>
          );
        }} />
      )}
    </>
  );
}
