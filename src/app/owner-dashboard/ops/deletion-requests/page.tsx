import Link from "next/link";
import { ownerSession, opsGet, qs } from "@/lib/superadmin";
import { DataTable, Flash, LoadError, OpButton } from "../ui";
import s from "../ops.module.css";

export const metadata = { title: "Deletion requests" };

type SP = { searchParams: Promise<Record<string, string | string[] | undefined>> };
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.trim() || "";

/** GET /admin/deletion-requests?status= with start / complete / reject per request. */
export default async function DeletionRequestsPage({ searchParams }: SP) {
  const sp = await searchParams;
  const { token } = await ownerSession();
  const status = one(sp.status);
  const back = "/owner-dashboard/ops/deletion-requests";
  const res = await opsGet<Record<string, unknown>[]>("auth", `/admin/deletion-requests${qs({ status })}`, token);

  return (
    <>
      <div className={s.title}><div><h1>Deletion requests</h1><p>Students asking for their account to be deleted. Start, then complete — or reject.</p></div></div>
      <Flash sp={sp} />
      <form className={s.toolbar} action={back} method="get">
        <input name="status" placeholder="Status filter (leave empty for all)" defaultValue={status} aria-label="Status" />
        <button type="submit">Filter</button>
        {status && <Link href={back}>Clear</Link>}
      </form>
      {!res.ok ? <LoadError message={res.message} /> : (
        <DataTable rows={Array.isArray(res.data) ? res.data : []} empty="No deletion requests." actions={(r) => {
          const id = String(r.id ?? "");
          if (!id) return null;
          return (
            <>
              <OpButton op="deletion.start" back={back} fields={{ id }}>Start</OpButton>
              <OpButton op="deletion.complete" back={back} fields={{ id }} tone="danger">Complete</OpButton>
              <OpButton op="deletion.reject" back={back} fields={{ id }}>Reject</OpButton>
            </>
          );
        }} />
      )}
    </>
  );
}
