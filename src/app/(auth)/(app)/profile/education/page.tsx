import { Check, ChevronDown, GraduationCap } from "lucide-react";
import type { Metadata } from "next";
import { Badge } from "@/components/shadcn/badge";
import { SectionCard } from "@/components/app-shell/SectionCard";
import { getRef } from "@/lib/profile";
import { EDUCATION_LEVELS } from "@/lib/profile-options";
import { cn } from "@/lib/utils";
import { LoadNotice } from "../LoadReason";
import { loadProfile } from "../load";
import { EducationForm } from "../ProfileForms";

export const metadata: Metadata = { title: "Education" };
export const dynamic = "force-dynamic";

export default async function EducationPage() {
  const [{ profile, unavailable, reason }, boards, states] = await Promise.all([loadProfile(), getRef("boards"), getRef("states")]);
  if (unavailable) return <LoadNotice reason={reason}>Your education details couldn&apos;t be loaded right now. Please refresh in a moment.</LoadNotice>;
  return (
    <SectionCard id="edu" icon={<GraduationCap />} title="Education" description="Add each level you've completed or are appearing for." contentClassName="grid gap-3">
      {EDUCATION_LEVELS.map((l, i) => {
        const e = profile?.education.find((x) => x.level === l.level) ?? null;
        const done = Boolean(e?.passingYear);
        return (
          <details key={l.level} className="group rounded-2xl border border-border bg-background/40 transition-colors open:border-primary/30 open:bg-card" open={(!done && i < 2) || undefined}>
            <summary className="flex cursor-pointer list-none items-center gap-3 rounded-2xl px-4 py-3.5 select-none hover:bg-muted/60 [&::-webkit-details-marker]:hidden">
              <span className={cn("grid size-8 shrink-0 place-items-center rounded-lg text-[13px] font-bold",
                done ? "bg-success/12 text-success" : "bg-muted text-muted-foreground")}>
                {done ? <Check className="size-4" aria-hidden /> : i + 1}
              </span>
              <span className="flex-1 text-[15px] font-semibold text-foreground">{l.label}</span>
              {done ? <Badge variant="success">Passed {e?.passingYear}</Badge> : <Badge variant="secondary">Not added</Badge>}
              <ChevronDown className="size-4 text-muted-foreground transition-transform duration-300 group-open:rotate-180" aria-hidden />
            </summary>
            <div className="border-t border-border px-4 pt-4 pb-5">
              <EducationForm level={l.level} board={l.board} e={e} boards={boards} states={states} />
            </div>
          </details>
        );
      })}
    </SectionCard>
  );
}
