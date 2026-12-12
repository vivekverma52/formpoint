import Link from "next/link";
import { adminGet, adminSession, qs } from "@/lib/admin";
import { TEMPLATE_CHANNELS } from "../../fields";
import { columnsOf, DataTable, LoadError, Pager, rowsOf } from "../../ui";
import s from "../../admin.module.css";

export const metadata = { title: "Delivery log" };

type SP = { searchParams: Promise<Record<string, string | string[] | undefined>> };
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.trim() || "";
const PAGE = 50;
const ID = /^[A-Za-z0-9_-]{1,64}$/;
/** ASSUMED status values: SENT on success, FAILED (e.g. TEMPLATE_RENDER_ERROR), SUPPRESSED when no provider is wired. */
const STATUSES = ["SENT", "DELIVERED", "FAILED", "SUPPRESSED"];
const pretty = (c: string) => c.charAt(0) + c.slice(1).toLowerCase().replace(/_/g, " ");

/**
 * GET /admin/notifications/delivery: one row per send attempt per channel, success or failure. The filter and
 * paging parameter names are our assumption (status, channel, templateCode, userId, limit, offset).
 */
export default async function DeliveryLogPage({ searchParams }: SP) {
  const sp = await searchParams;
  const status = STATUSES.includes(one(sp.status)) ? one(sp.status) : "";
  const channel = TEMPLATE_CHANNELS.includes(one(sp.channel)) ? one(sp.channel) : "";
  const templateCode = one(sp.templateCode).toUpperCase().replace(/[^A-Z0-9_]/g, "").slice(0, 64);
  const userId = ID.test(one(sp.userId)) ? one(sp.userId) : "";
  const page = Math.max(1, Math.min(500, Number(one(sp.page)) || 1));
  const { token } = await adminSession();
  const base = "/admin/notifications/delivery";
  const filters = { status, channel, templateCode, userId };
  const res = await adminGet<unknown>("notification", `${base}${qs({ ...filters, limit: PAGE + 1, offset: (page - 1) * PAGE })}`, token);
  const rows = res.ok ? rowsOf(res.data) : [];
  const paged = rows.length <= PAGE + 1;
  const filtered = Object.values(filters).some(Boolean);

  return (
    <>
      <div className={s.title}><div><h1>Delivery log</h1><p>Every send attempt, per channel. Use it to answer &ldquo;did this student get the email?&rdquo;</p></div></div>
      <section className={s.card}>
        <form className={s.toolbar} action={base} method="get">
          <select name="status" defaultValue={status} aria-label="Status">
            <option value="">All statuses</option>
            {STATUSES.map((x) => <option key={x} value={x}>{pretty(x)}</option>)}
          </select>
          <select name="channel" defaultValue={channel} aria-label="Channel">
            <option value="">All channels</option>
            {TEMPLATE_CHANNELS.map((x) => <option key={x} value={x}>{pretty(x)}</option>)}
          </select>
          <input name="templateCode" placeholder="Template code" defaultValue={templateCode} aria-label="Template code" />
          <input name="userId" placeholder="User ID" defaultValue={userId} aria-label="User ID" />
          <button type="submit">Filter</button>
          {filtered && <Link href={base}>Clear</Link>}
        </form>
      </section>
      {!res.ok ? <LoadError message={res.message} /> : (
        <DataTable rows={paged ? rows.slice(0, PAGE) : rows} empty={filtered ? "No sends match." : "Nothing has been sent yet."}
          columns={columnsOf(rows, ["createdAt", "attemptedAt", "templateCode", "channel", "status", "errorCode", "recipient", "userId"], ["id", "body", "renderedBody", "payload", "variables"], 8)}
          actions={(r) => (typeof r.userId === "string" && ID.test(r.userId)
            ? <Link href={`/admin/accounts/${encodeURIComponent(r.userId)}`} className={s.op}>Account</Link> : null)} />
      )}
      {paged && <Pager page={page} hasNext={rows.length > PAGE} href={(p) => `${base}${qs({ ...filters, page: p > 1 ? p : undefined })}`} />}
    </>
  );
}
