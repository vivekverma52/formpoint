import { ArrowRight, Check, ShieldCheck, Sparkles } from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/shadcn/badge";
import { Stagger, StaggerItem } from "@/components/shadcn/motion";
import { completeness } from "@/lib/profile";
import { cn } from "@/lib/utils";
import { LoadNotice } from "./LoadReason";
import { loadProfile } from "./load";
import { SECTION_ICON } from "./sections";

export const dynamic = "force-dynamic";

const WHY: Record<string, string> = {
  personal: "Name, date of birth, category and parents' names.",
  address: "Permanent address, as on your domicile documents.",
  class10: "Board, school, year and marks.",
  class12: "Board, school, year and marks.",
  photo: "A recent passport-size photo.",
  signature: "Your signature on white paper.",
};

export default async function ProfileOverview() {
  const { profile, unavailable, reason } = await loadProfile();
  const c = completeness(profile);
  return (
    <>
      {unavailable && <LoadNotice reason={reason}>Your profile couldn&apos;t be loaded right now. Please refresh in a moment.</LoadNotice>}
      <Stagger className="grid gap-3 sm:grid-cols-2" delay={0.1}>
        {c.items.map((i) => {
          const Icon = SECTION_ICON[i.key] ?? Check;
          const pct = Math.round(i.score * 100);
          return (
            <StaggerItem key={i.key}>
              <Link href={i.href} className="group relative flex h-full flex-col gap-4 overflow-hidden rounded-2xl border border-border bg-card p-5 transition-all duration-300 hover:-translate-y-1 hover:border-primary/40 hover:shadow-[0_18px_40px_-20px_rgb(37_99_235/0.45)]">
                <div className="flex items-start gap-3.5">
                  <span className={cn("grid size-11 shrink-0 place-items-center rounded-xl ring-1 ring-inset transition-transform duration-300 group-hover:scale-105",
                    i.done ? "bg-success/12 text-success ring-success/25" : "bg-primary/10 text-primary ring-primary/20")}>
                    <Icon className="size-5" aria-hidden />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="m-0 text-[15px] font-semibold text-foreground">{i.label}</h2>
                      {i.done ? <Badge variant="success"><Check aria-hidden /> Done</Badge>
                        : pct > 0 ? <Badge variant="warning">{pct}%</Badge> : <Badge variant="secondary">To do</Badge>}
                    </div>
                    <p className="mt-1 text-[13px] leading-relaxed text-muted-foreground">{WHY[i.key]}</p>
                  </div>
                </div>
                <div className="mt-auto flex items-center gap-3">
                  <span className="block h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                    <span className={cn("block h-full rounded-full transition-[width] duration-700", i.done ? "bg-success" : "bg-brand")} style={{ width: `${pct}%` }} />
                  </span>
                  <span className="flex items-center gap-1 text-[13px] font-semibold text-primary">
                    {i.done ? "Review" : pct > 0 ? "Finish" : "Add"} <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden />
                  </span>
                </div>
              </Link>
            </StaggerItem>
          );
        })}
      </Stagger>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="flex gap-3 rounded-2xl border border-border bg-card p-4 text-sm">
          <ShieldCheck className="mt-0.5 size-5 shrink-0 text-success" aria-hidden />
          <p className="m-0 text-muted-foreground"><b className="text-foreground">Private by default.</b> We never ask for your Aadhaar number, and only you can see these details.</p>
        </div>
        <div className="flex gap-3 rounded-2xl border border-border bg-card p-4 text-sm">
          <Sparkles className="mt-0.5 size-5 shrink-0 text-[#8b5cf6]" aria-hidden />
          <p className="m-0 text-muted-foreground"><b className="text-foreground">Fill once, apply everywhere.</b> The FormPoint extension fills exam and college forms from this profile.</p>
        </div>
      </div>
    </>
  );
}
