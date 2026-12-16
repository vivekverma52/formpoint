import Link from "next/link";
import { ownerSession, opsGet, qs } from "@/lib/superadmin";
import { DataTable, LoadError } from "../../ui";
import s from "../../ops.module.css";

export const metadata = { title: "Delivery log" };

type SP = { searchParams: Promise<Record<string, string | string[] | undefined>> };
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.trim() || "";

/** GET /admin/notifications/delivery?status=&userId=&limit= — send history per recipient, with provider errors on failure. */
export default async function DeliveryLogPage({ searchParams }: SP) {
  const sp = await searchParams;
  const { token } = await ownerSession();
  const status = one(sp.status), email = one(sp.email);
  const back = "/owner-dashboard/ops/notifications/delivery";
  let userId = "";
  if (email) {
    const acct = await opsGet<{ id?: string }>("auth", `/admin/accounts/search${qs({ email })}`, token);
    userId = acct.ok && acct.data?.id ? acct.data.id : "00000000-0000-4000-8000-000000000001";
  }
  const res = await opsGet<Record<string, unknown>[]>("notification", `/admin/notifications/delivery${qs({ status, userId: userId || undefined, limit: 100 })}`, token);
  return (
    <>
      <div className={s.title}>
        <div><h1>Delivery log</h1><p>What was actually sent, to whom, and how it went.</p></div>
        <Link href="/owner-dashboard/ops/notifications/templates" style={{ color: "var(--blue)", fontSize: 14 }}>← Templates</Link>
      </div>
      <div className={s.card}>
        <form className={s.toolbar} action={back} method="get">
          <input name="status" placeholder="Status, e.g. SENT, FAILED, QUEUED" defaultValue={status} aria-label="Status" />
          <input name="email" type="email" placeholder="Recipient email" defaultValue={email} aria-label="Recipient email" />
          <button type="submit">Filter</button>
          {(status || email) && <Link href={back}>Clear</Link>}
        </form>
      </div>
      {!res.ok ? <LoadError message={res.status === 503 ? "The notification service isn't available yet." : res.message} /> : (
        <DataTable rows={Array.isArray(res.data) ? res.data : []} maxCols={8} empty="No deliveries match." />
      )}
    </>
  );
}
