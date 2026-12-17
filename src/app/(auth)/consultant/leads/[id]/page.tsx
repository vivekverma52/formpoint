import type { Metadata } from "next";
import { Check, ChevronLeft, ClipboardList, Mail, MessageSquareText, Phone, Route } from "lucide-react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { SectionCard } from "@/components/app-shell/SectionCard";
import { FactGrid } from "@/components/console/kit";
import { Alert } from "@/components/shadcn/alert";
import { Badge } from "@/components/shadcn/badge";
import { buttonVariants } from "@/components/shadcn/button";
import { FadeIn } from "@/components/shadcn/motion";
import { getAccessToken } from "@/lib/backend/session";
import { getLead } from "@/lib/consultant";
import { cn } from "@/lib/utils";
import { PIPELINE, STAGE_VARIANT, stageLabel } from "../../stages";
import { AddNoteForm, MarkContactedForm, StageForm } from "./LeadDetailActions";

export const metadata: Metadata = { title: "Lead", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }> };

const dateTime = (iso: string | null) =>
  iso ? new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" }) : "—";
const initials = (name: string | null) =>
  ((name ?? "?").trim().split(/\s+/).slice(0, 2).map((w) => w.charAt(0)).join("") || "?").toUpperCase();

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
  const step = PIPELINE.indexOf(lead.stage as (typeof PIPELINE)[number]);
  const exited = step === -1; // LOST or CLOSED_NO_CONSENT

  return (
    <>
      <Link href="/consultant/dashboard" className="mb-4 inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground">
        <ChevronLeft className="size-4" aria-hidden /> My leads
      </Link>

      <FadeIn className="relative mb-5 overflow-hidden rounded-2xl border border-border bg-card p-5 sm:p-6">
        <div className="glow pointer-events-none absolute inset-0 opacity-70" aria-hidden />
        <div className="relative flex flex-wrap items-center gap-4">
          <span className="grid size-14 shrink-0 place-items-center rounded-full bg-brand p-[2px]" aria-hidden>
            <span className="grid size-full place-items-center rounded-full bg-card text-lg font-bold text-foreground">{initials(lead.studentName)}</span>
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="m-0 text-[clamp(22px,3vw,28px)] leading-tight font-bold tracking-[-0.02em] text-foreground">{lead.studentName || "Unnamed student"}</h1>
              <Badge variant={STAGE_VARIANT[lead.stage] ?? "secondary"}>{stageLabel(lead.stage)}</Badge>
            </div>
            <p className="m-0 mt-1 text-sm text-muted-foreground">{lead.courseInterest ? `Interested in ${lead.courseInterest}` : "No course interest recorded"}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {lead.studentPhone && <a href={`tel:${lead.studentPhone}`} className={buttonVariants({ variant: "outline", size: "sm" })}><Phone aria-hidden /> {lead.studentPhone}</a>}
            {lead.studentEmail && <a href={`mailto:${lead.studentEmail}`} className={buttonVariants({ variant: "outline", size: "sm" })}><Mail aria-hidden /> Email</a>}
            <MarkContactedForm id={lead.id} alreadyContacted={lead.stage !== "NEW"} />
          </div>
        </div>
      </FadeIn>

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="grid gap-5">
          <SectionCard icon={<Route />} tone="violet" title="Pipeline" description={`Currently: ${stageLabel(lead.stage)}`}>
            {exited ? (
              <Alert tone={lead.stage === "LOST" ? "error" : "warning"} className="mb-5" title={stageLabel(lead.stage)}>
                {lead.lossReason ? `Reason: ${lead.lossReason}` : "This lead has left the pipeline."}
              </Alert>
            ) : (
              <ol className="m-0 mb-6 grid list-none grid-cols-3 gap-y-4 p-0 sm:grid-cols-6" aria-label="Pipeline progress">
                {PIPELINE.map((st, i) => {
                  const done = i < step, current = i === step;
                  return (
                    <li key={st} className="relative grid justify-items-center gap-1.5 text-center" aria-current={current ? "step" : undefined}>
                      {i > 0 && <span className={cn("absolute top-[13px] right-1/2 left-[-50%] z-0 hidden h-0.5 sm:block", i <= step ? "bg-primary" : "bg-border")} aria-hidden />}
                      <span className={cn("relative z-10 grid size-7 place-items-center rounded-full text-xs font-bold ring-4 ring-card",
                        done ? "bg-primary text-primary-foreground" : current ? "bg-brand text-white" : "bg-muted text-faint")}>
                        {done ? <Check className="size-3.5" aria-hidden /> : i + 1}
                      </span>
                      <span className={cn("text-xs font-medium", current ? "text-foreground" : "text-muted-foreground")}>{stageLabel(st)}</span>
                    </li>
                  );
                })}
              </ol>
            )}
            <StageForm id={lead.id} stage={lead.stage} />
          </SectionCard>

          <SectionCard icon={<MessageSquareText />} tone="green" title="Notes" delay={0.14}
            description="One entry per conversation: what they said, what they want, and the next step.">
            {lead.notes.length ? (
              <ol className="m-0 mb-5 grid list-none gap-0 border-l-2 border-border p-0 pl-5">
                {lead.notes.map((n) => (
                  <li key={n.id} className="relative pb-4 last:pb-0">
                    <span className="absolute top-1.5 -left-[27px] size-3 rounded-full bg-primary ring-4 ring-card" aria-hidden />
                    <time dateTime={n.createdAt} className="text-xs font-medium text-muted-foreground">{dateTime(n.createdAt)}</time>
                    <p className="m-0 mt-1 rounded-xl border border-border bg-background/50 px-4 py-3 text-sm whitespace-pre-wrap text-foreground">{n.body}</p>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="m-0 mb-4 text-sm text-muted-foreground">No notes yet. Add the first one after you speak to them.</p>
            )}
            <AddNoteForm id={lead.id} />
          </SectionCard>
        </div>

        <SectionCard icon={<ClipboardList />} title="Details" delay={0.1}>
          <FactGrid className="sm:grid-cols-2 xl:grid-cols-1" items={[
            { label: "Phone", value: lead.studentPhone || "—" },
            { label: "Email", value: lead.studentEmail || "—" },
            { label: "Course interest", value: lead.courseInterest || "—" },
            { label: "Source", value: lead.source ? stageLabel(lead.source) : "—" },
            { label: "First contact", value: dateTime(lead.firstContactAt) },
            { label: "Next action due", value: dateTime(lead.nextActionAt) },
            { label: "Created", value: dateTime(lead.createdAt) },
            { label: "Last updated", value: dateTime(lead.updatedAt) },
          ]} />
        </SectionCard>
      </div>
    </>
  );
}
