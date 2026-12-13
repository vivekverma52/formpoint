"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { Badge, type BadgeProps } from "@/components/ui";
import { LEAD_STAGES, type LeadSummary } from "@/lib/backend/types";
import s from "../consultant.module.css";

const STAGE_TONE: Record<string, BadgeProps["tone"]> = {
  NEW: "neutral", CONTACTED: "blue", QUALIFIED: "blue", SHORTLISTED: "amber",
  APPLIED: "amber", WON: "green", LOST: "red", CLOSED_NO_CONSENT: "neutral",
};
const label = (v: string) => v.replace(/_/g, " ");
const dateFmt = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

/** Assigned-leads list with a client-side stage filter (the whole list is already on the page; no refetch). */
export function LeadsList({ leads }: { leads: LeadSummary[] }) {
  const [stage, setStage] = useState("all");
  const present = useMemo(() => LEAD_STAGES.filter((st) => leads.some((l) => l.stage === st)), [leads]);
  const rows = stage === "all" ? leads : leads.filter((l) => l.stage === stage);

  return (
    <>
      {present.length > 1 && (
        <div className={s.toolbar}>
          <select className={s.filter} value={stage} onChange={(e) => setStage(e.target.value)} aria-label="Filter by stage">
            <option value="all">All stages ({leads.length})</option>
            {present.map((st) => (
              <option key={st} value={st}>{label(st)} ({leads.filter((l) => l.stage === st).length})</option>
            ))}
          </select>
        </div>
      )}
      {rows.length === 0 ? (
        <p className={s.empty}>No leads match this filter.</p>
      ) : (
        <ul className={s.leads}>
          {rows.map((l) => (
            <li key={l.id}>
              <Link href={`/consultant/leads/${encodeURIComponent(l.id)}`} className={s.leadRow}>
                <div className={s.leadWho}>
                  <strong>{l.studentName || "Unnamed student"}</strong>
                  <span>{[l.studentPhone, l.studentEmail].filter(Boolean).join(" · ") || "No contact on file"}{l.courseInterest ? ` · ${l.courseInterest}` : ""}</span>
                </div>
                <div className={s.leadMeta}>
                  <Badge tone={STAGE_TONE[l.stage] ?? "neutral"} shape="pill">{label(l.stage)}</Badge>
                  <time dateTime={l.updatedAt}>{dateFmt(l.updatedAt)}</time>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
