import Link from "next/link";
import { ownerSession, opsGet } from "@/lib/superadmin";
import { DataTable, Facts, LoadError } from "../../ui";
import s from "../../ops.module.css";

export const metadata = { title: "Visitor" };
type Props = { params: Promise<{ anonymousId: string }> };

export default async function VisitorDetailPage({ params }: Props) {
  const { anonymousId } = await params;
  const { token } = await ownerSession();
  const res = await opsGet<Record<string, unknown>>("autofill", `/admin/visitors/${encodeURIComponent(anonymousId)}`, token);
  const events = res.ok && Array.isArray(res.data.events) ? res.data.events as Record<string, unknown>[] : [];
  const facts = res.ok ? { ...res.data } : null;
  if (facts) delete facts.events;
  return (
    <>
      <div className={s.title}><div><h1>Visitor</h1><p><Link href="/owner-dashboard/ops/visitors" style={{ color: "var(--blue)" }}>← All visitors</Link></p></div></div>
      {!res.ok ? <LoadError message={res.message} /> : (
        <>
          <section className={s.card}><h2>Details</h2><Facts data={facts ?? {}} /></section>
          <section className={s.card}><h2>Events</h2><DataTable rows={events} empty="No events." /></section>
        </>
      )}
    </>
  );
}
