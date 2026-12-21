"use client";
import { LayoutGroup, motion, useReducedMotion } from "motion/react";
import { useMemo, useState } from "react";
import { table as t } from "@/components/console/kit";
import { Badge } from "@/components/shadcn/badge";
import type { ApplicantSummary } from "@/lib/backend/types";
import { cn } from "@/lib/utils";

type Variant = "default" | "success" | "warning" | "destructive" | "secondary";
const STATUS_TONE: Record<string, Variant> = {
  DRAFT: "secondary", SUBMITTED: "default", FEE_PAID: "default", UNDER_REVIEW: "warning",
  OFFERED: "success", SEAT_CONFIRMED: "success", ENROLLED: "success",
  REJECTED: "destructive", WITHDRAWN: "secondary", REFUNDED: "secondary",
};
const label = (v: string) => v.charAt(0) + v.slice(1).toLowerCase().replace(/_/g, " ");
const dateFmt = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "—";

/** Read-only applicants list with a client-side status filter (no refetch: the full list is already on the page). */
export function ApplicantsTable({ applicants }: { applicants: ApplicantSummary[] }) {
  const reduce = useReducedMotion();
  const [status, setStatus] = useState("all");
  const statuses = useMemo(() => Array.from(new Set(applicants.map((a) => a.status))).sort(), [applicants]);
  const rows = status === "all" ? applicants : applicants.filter((a) => a.status === status);
  const chips = [{ value: "all", label: "All", n: applicants.length }, ...statuses.map((st) => ({ value: st, label: label(st), n: applicants.filter((a) => a.status === st).length }))];

  return (
    <div className="grid gap-4">
      {statuses.length > 1 && (
        <LayoutGroup id="applicant-filter">
          <div role="radiogroup" aria-label="Filter by status" className="no-scrollbar flex gap-1 overflow-x-auto">
            {chips.map((c) => {
              const on = c.value === status;
              return (
                <button key={c.value} type="button" role="radio" aria-checked={on} onClick={() => setStatus(c.value)}
                  className={cn("relative flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full border-0 bg-transparent px-3.5 py-1.5 text-[13px] font-semibold whitespace-nowrap transition-colors",
                    on ? "text-background" : "text-muted-foreground hover:text-foreground")}>
                  {on && <motion.span layoutId="applicant-filter-pill" className="absolute inset-0 rounded-full bg-foreground"
                    transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 34 }} aria-hidden />}
                  <span className="relative">{c.label}</span>
                  <span className={cn("relative tabular-nums", on ? "opacity-70" : "text-faint")}>{c.n}</span>
                </button>
              );
            })}
          </div>
        </LayoutGroup>
      )}
      <div className={t.wrap}>
        <table className={t.table}>
          <thead>
            <tr><th scope="col" className={t.th}>Student</th><th scope="col" className={t.th}>Course</th><th scope="col" className={t.th}>Status</th><th scope="col" className={t.th}>Applied</th></tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr><td colSpan={4} className={cn(t.td, "py-8 text-center text-muted-foreground")}>No applicants match this filter.</td></tr>
            ) : rows.map((a) => (
              <tr key={a.applicationId} className={t.row}>
                <td className={cn(t.td, "font-medium")}>{a.studentDisplayName || "—"}</td>
                <td className={t.td}>{a.courseName || "—"}</td>
                <td className={t.td}><Badge variant={STATUS_TONE[a.status] ?? "secondary"}>{label(a.status)}</Badge></td>
                <td className={cn(t.td, "whitespace-nowrap text-muted-foreground tabular-nums")}>{dateFmt(a.submittedAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
