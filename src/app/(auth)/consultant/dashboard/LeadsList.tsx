"use client";
import { ChevronRight } from "lucide-react";
import { LayoutGroup, motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { Badge } from "@/components/shadcn/badge";
import { LEAD_STAGES, type LeadSummary } from "@/lib/backend/types";
import { cn } from "@/lib/utils";
import { STAGE_VARIANT, stageLabel } from "../stages";

const dateFmt = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
const initials = (name: string | null) =>
  ((name ?? "?").trim().split(/\s+/).slice(0, 2).map((w) => w.charAt(0)).join("") || "?").toUpperCase();

/** Assigned-leads list with a client-side stage filter (the whole list is already on the page; no refetch). */
export function LeadsList({ leads }: { leads: LeadSummary[] }) {
  const reduce = useReducedMotion();
  const [stage, setStage] = useState("all");
  const present = useMemo(() => LEAD_STAGES.filter((st) => leads.some((l) => l.stage === st)), [leads]);
  const rows = stage === "all" ? leads : leads.filter((l) => l.stage === stage);
  const chips = [{ value: "all", label: "All", n: leads.length }, ...present.map((st) => ({ value: st, label: stageLabel(st), n: leads.filter((l) => l.stage === st).length }))];

  return (
    <div className="grid gap-4">
      {present.length > 1 && (
        <LayoutGroup id="lead-filter">
          <div role="radiogroup" aria-label="Filter by stage" className="no-scrollbar flex gap-1 overflow-x-auto">
            {chips.map((c) => {
              const on = c.value === stage;
              return (
                <button key={c.value} type="button" role="radio" aria-checked={on} onClick={() => setStage(c.value)}
                  className={cn("relative flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full border-0 bg-transparent px-3.5 py-1.5 text-[13px] font-semibold whitespace-nowrap transition-colors",
                    on ? "text-background" : "text-muted-foreground hover:text-foreground")}>
                  {on && <motion.span layoutId="lead-filter-pill" className="absolute inset-0 rounded-full bg-foreground"
                    transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 34 }} aria-hidden />}
                  <span className="relative">{c.label}</span>
                  <span className={cn("relative tabular-nums", on ? "opacity-70" : "text-faint")}>{c.n}</span>
                </button>
              );
            })}
          </div>
        </LayoutGroup>
      )}

      {rows.length === 0 ? (
        <p className="m-0 rounded-2xl border border-dashed border-input px-6 py-8 text-center text-sm text-muted-foreground">No leads match this filter.</p>
      ) : (
        <ul className="m-0 grid list-none gap-2 p-0">
          {rows.map((l) => (
            <li key={l.id}>
              <Link href={`/consultant/leads/${encodeURIComponent(l.id)}`}
                className="group flex items-center gap-3.5 rounded-2xl border border-border bg-background/50 px-4 py-3.5 transition-[border-color,background-color] hover:border-primary/40 hover:bg-card">
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-muted text-sm font-bold text-foreground" aria-hidden>{initials(l.studentName)}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[15px] font-semibold text-foreground">{l.studentName || "Unnamed student"}</span>
                  <span className="block truncate text-[13px] text-muted-foreground">
                    {[l.courseInterest, l.studentPhone, l.studentEmail].filter(Boolean).join(" · ") || "No contact on file"}
                  </span>
                </span>
                <span className="hidden shrink-0 flex-col items-end gap-1 sm:flex">
                  <Badge variant={STAGE_VARIANT[l.stage] ?? "secondary"}>{stageLabel(l.stage)}</Badge>
                  <time dateTime={l.updatedAt} className="text-xs text-faint">Updated {dateFmt(l.updatedAt)}</time>
                </span>
                <Badge variant={STAGE_VARIANT[l.stage] ?? "secondary"} className="sm:hidden">{stageLabel(l.stage)}</Badge>
                <ChevronRight className="size-4 shrink-0 text-faint transition-transform group-hover:translate-x-0.5 group-hover:text-foreground" aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
