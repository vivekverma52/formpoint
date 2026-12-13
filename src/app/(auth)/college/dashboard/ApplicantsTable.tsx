"use client";
import { useMemo, useState } from "react";
import { Badge, type BadgeProps } from "@/components/ui";
import type { ApplicantSummary } from "@/lib/backend/types";
import s from "./college-dashboard.module.css";

const STATUS_TONE: Record<string, BadgeProps["tone"]> = {
  DRAFT: "neutral", SUBMITTED: "blue", FEE_PAID: "blue", UNDER_REVIEW: "amber",
  OFFERED: "green", SEAT_CONFIRMED: "green", ENROLLED: "green",
  REJECTED: "red", WITHDRAWN: "neutral", REFUNDED: "neutral",
};
const label = (v: string) => v.replace(/_/g, " ");
const dateFmt = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "—";

/** Read-only applicants list with a client-side status filter (no refetch: the full list is already on the page). */
export function ApplicantsTable({ applicants }: { applicants: ApplicantSummary[] }) {
  const [status, setStatus] = useState("all");
  const statuses = useMemo(() => Array.from(new Set(applicants.map((a) => a.status))).sort(), [applicants]);
  const rows = status === "all" ? applicants : applicants.filter((a) => a.status === status);

  return (
    <>
      {statuses.length > 1 && (
        <div className={s.toolbar}>
          <select className={s.filter} value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter by status">
            <option value="all">All statuses ({applicants.length})</option>
            {statuses.map((st) => (
              <option key={st} value={st}>{label(st)} ({applicants.filter((a) => a.status === st).length})</option>
            ))}
          </select>
        </div>
      )}
      <div className={s.tableWrap}>
        <table className={s.table}>
          <thead>
            <tr><th>Student</th><th>Course</th><th>Status</th><th>Applied</th></tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr><td colSpan={4}><p className={s.empty}>No applicants match this filter.</p></td></tr>
            ) : rows.map((a) => (
              <tr key={a.applicationId}>
                <td>{a.studentDisplayName || "—"}</td>
                <td>{a.courseName || "—"}</td>
                <td><Badge tone={STATUS_TONE[a.status] ?? "neutral"} shape="pill">{label(a.status)}</Badge></td>
                <td className="num">{dateFmt(a.submittedAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
