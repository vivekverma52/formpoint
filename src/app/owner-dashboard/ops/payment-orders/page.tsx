import Link from "next/link";
import { ownerSession, opsGet, qs } from "@/lib/superadmin";
import { DataTable, LoadError } from "../ui";
import s from "../ops.module.css";

export const metadata = { title: "Payment orders" };

type SP = { searchParams: Promise<Record<string, string | string[] | undefined>> };
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.trim() || "";

/**
 * GET /admin/payment-orders?status= (new in Phase 3 — PaymentAdminController). Defaults to the open set
 * (CREATED/PENDING), oldest first — those are the ones PaymentReconciliationJob will eventually expire, and
 * the ones most likely to be "I paid but it still shows unpaid" support tickets in the meantime.
 */
export default async function PaymentOrdersPage({ searchParams }: SP) {
  const sp = await searchParams;
  const { token } = await ownerSession();
  const status = one(sp.status);
  const res = await opsGet<Record<string, unknown>[]>("payment", `/admin/payment-orders${qs({ status, limit: 100 })}`, token);
  return (
    <>
      <div className={s.title}><div><h1>Payment orders</h1><p>Open checkout attempts, oldest first — the open (CREATED/PENDING) set a scheduled job eventually expires on its own. Filter by status to look at a specific outcome instead.</p></div></div>
      <form className={s.toolbar} action="/owner-dashboard/ops/payment-orders" method="get">
        <input name="status" placeholder="Status (leave empty for the open/stuck set)" defaultValue={status} aria-label="Status" />
        <button type="submit">Filter</button>
        {status && <Link href="/owner-dashboard/ops/payment-orders">Back to open orders</Link>}
      </form>
      {!res.ok ? <LoadError message={res.status === 503 ? "The payment service isn't available yet." : res.message} /> : (
        <DataTable rows={Array.isArray(res.data) ? res.data : []} empty={status ? "No orders with that status." : "Nothing stuck — no open orders right now."} />
      )}
    </>
  );
}
