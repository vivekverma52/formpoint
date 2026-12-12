import Link from "next/link";
import { notFound } from "next/navigation";
import { adminGet, adminSession } from "@/lib/admin";
import { columnsOf, DataTable, Facts, LoadError } from "../../ui";
import s from "../../admin.module.css";

export const metadata = { title: "Visitor" };

type Props = { params: Promise<{ anonymousId: string }> };
type Row = Record<string, unknown>;
const ID = /^[A-Za-z0-9_-]{1,64}$/;
const isRows = (v: unknown): v is Row[] => Array.isArray(v) && v.length > 0 && v.every((x) => x && typeof x === "object" && !Array.isArray(x));
const label = (k: string) => k.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/^./, (c) => c.toUpperCase());

/**
 * GET /admin/visitors/{anonymousId}: one visitor and their events. The response shape isn't documented, so any
 * list of records in it (events, contact captures…) becomes its own table and the rest is shown as facts.
 */
export default async function VisitorPage({ params }: Props) {
  const { anonymousId } = await params;
  if (!ID.test(anonymousId)) notFound();
  const { token } = await adminSession();
  const res = await adminGet<Row>("autofill", `/admin/visitors/${encodeURIComponent(anonymousId)}`, token);
  if (!res.ok && res.status === 404) notFound();

  const data: Row = res.ok && res.data && typeof res.data === "object" ? res.data : {};
  // { visitor: {...}, events: [...] } or { ...visitor, events: [...] }
  const base: Row = data.visitor && typeof data.visitor === "object" ? { ...(data.visitor as Row), ...data } : data;
  delete base.visitor;
  const lists = Object.entries(base).filter((e): e is [string, Row[]] => isRows(e[1]));
  const facts = Object.fromEntries(Object.entries(base).filter(([k, v]) => !isRows(v) && k !== "events"));
  const userId = [base.userId, base.studentId, base.linkedUserId].find((v) => typeof v === "string" && ID.test(v)) as string | undefined;

  return (
    <>
      <div className={s.title}>
        <div><h1>Visitor</h1><p><code>{anonymousId}</code></p></div>
        <Link href="/admin/visitors" className={s.rowLink}>← All visitors</Link>
      </div>
      {!res.ok ? <LoadError message={res.message} /> : (
        <>
          <section className={s.card}>
            <h2>Summary</h2>
            <Facts data={facts} />
            {userId
              ? <p className={s.note}>Signed up: <Link href={`/admin/accounts/${encodeURIComponent(userId)}`} className={s.rowLink}>open their account</Link>.</p>
              : <p className={s.note}>Not linked to an account. They haven&apos;t signed up, or signed up on another device.</p>}
          </section>
          {lists.length === 0 && <section className={s.card}><h2>Events</h2><p className={s.empty}>No events recorded.</p></section>}
          {lists.map(([k, rows]) => (
            <section key={k} className={s.card}>
              <h2>{label(k)} ({rows.length})</h2>
              <DataTable rows={rows} columns={columnsOf(rows, ["occurredAt", "createdAt", "eventType", "path"], ["id", "anonymousId", "visitorId"])} />
            </section>
          ))}
        </>
      )}
    </>
  );
}
