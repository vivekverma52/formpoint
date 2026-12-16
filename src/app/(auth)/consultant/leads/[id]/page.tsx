import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Badge, type BadgeProps } from "@/components/ui";
import { getAccessToken } from "@/lib/backend/session";
import { getLead } from "@/lib/consultant";
import { AddNoteForm, MarkContactedForm, StageForm } from "./LeadDetailActions";
import s from "../../consultant.module.css";

export const metadata: Metadata = { title: "Lead", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }> };

const STAGE_TONE: Record<string, BadgeProps["tone"]> = {
  NEW: "neutral", CONTACTED: "blue", QUALIFIED: "blue", SHORTLISTED: "amber",
  APPLIED: "amber", WON: "green", LOST: "red", CLOSED_NO_CONSENT: "neutral",
};
const label = (v: string) => v.replace(/_/g, " ");
const dateTime = (iso: string | null) =>
  iso ? new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" }) : "—";

/**
 * One assigned lead: full detail, lead_note history, and the contact/note/stage actions.
 * The service itself enforces that a consultant can only ever open a lead assigned to them
 * (self-scoped) — this page just surfaces its 404/403 as a normal not-found/empty state.
 */
export default async function LeadDetailPage({ params }: Props) {
  const { id } = await params;
  const token = await getAccessToken();
  if (!token) redirect(`/login?next=${encodeURIComponent(`/consultant/leads/${id}`)}`);

  const lead = await getLead(token, id);
  if (!lead) notFound();

  return (
    <div className={s.page}>
      <header className={s.top}>
        <div>
          <p className={s.muted}><Link href="/consultant/dashboard">← My leads</Link></p>
          <h1>{lead.studentName || "Unnamed student"}</h1>
          <p>{[lead.studentPhone, lead.studentEmail].filter(Boolean).join(" · ") || "No contact on file"}</p>
        </div>
        <Badge tone={STAGE_TONE[lead.stage] ?? "neutral"} shape="pill">{label(lead.stage)}</Badge>
      </header>

      <section className={s.card} aria-labelledby="lead-title">
        <div className={s.cardHead}><h2 id="lead-title">Lead details</h2></div>
        <dl className={s.facts}>
          <div><dt>Course interest</dt><dd>{lead.courseInterest || "—"}</dd></div>
          <div><dt>Source</dt><dd>{lead.source || "—"}</dd></div>
          <div><dt>Created</dt><dd>{dateTime(lead.createdAt)}</dd></div>
          <div><dt>Last updated</dt><dd>{dateTime(lead.updatedAt)}</dd></div>
          <div><dt>First contact</dt><dd>{dateTime(lead.firstContactAt)}</dd></div>
          <div><dt>Next action due</dt><dd>{dateTime(lead.nextActionAt)}</dd></div>
          {lead.lossReason && <div><dt>Loss reason</dt><dd>{lead.lossReason}</dd></div>}
        </dl>
        <div className={s.actions}>
          <MarkContactedForm id={lead.id} alreadyContacted={lead.stage !== "NEW"} />
        </div>
      </section>

      <section className={s.card} aria-labelledby="stage-title">
        <div className={s.cardHead}><h2 id="stage-title">Pipeline stage</h2><p>Currently: {label(lead.stage)}</p></div>
        <StageForm id={lead.id} stage={lead.stage} />
      </section>

      <section className={s.card} aria-labelledby="notes-title">
        <div className={s.cardHead}><h2 id="notes-title">Notes</h2><p>What they said, what they want, and the next step — one entry per conversation.</p></div>
        {lead.notes.length ? (
          <ul className={s.notes}>
            {lead.notes.map((n) => (
              <li key={n.id} className={s.note}>
                <p>{n.body}</p>
                <span>{dateTime(n.createdAt)}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className={s.muted}>No notes yet.</p>
        )}
        <AddNoteForm id={lead.id} />
      </section>
    </div>
  );
}
