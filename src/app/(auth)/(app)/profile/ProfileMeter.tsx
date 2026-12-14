import { ArrowRight, Check, Gift, Sparkles } from "lucide-react";
import Link from "next/link";
import { ButtonLink } from "@/components/shadcn/button";
import { FadeIn, Ring } from "@/components/shadcn/motion";
import { PROFILE_BONUS_POINTS } from "@/lib/backend/types";
import type { completeness } from "@/lib/profile";
import { cn } from "@/lib/utils";
import { SECTION_ICON } from "./sections";

type Completeness = ReturnType<typeof completeness>;

/** Hero shown on every profile tab: animated completion ring, reward hint, next step, one chip per section. */
export function ProfileMeter({ c, bonusEarned }: { c: Completeness; bonusEarned: boolean | null }) {
  const ready = c.percent >= 100;
  return (
    <FadeIn delay={0.05}>
      <section aria-label={`Profile ${c.percent}% complete`} className="relative overflow-hidden rounded-3xl border border-border bg-card">
        <div className="glow pointer-events-none absolute inset-0" aria-hidden />
        <div className="grid-texture pointer-events-none absolute inset-0" aria-hidden />
        <div className="relative grid gap-6 p-5 sm:p-7 md:grid-cols-[auto_minmax(0,1fr)] md:items-center">
          <Ring value={c.percent} size={136} stroke={11} label="Profile completeness" className="mx-auto md:mx-0">
            <span className="grid justify-items-center">
              <span className="text-[34px] leading-none font-bold tracking-tight text-foreground tabular-nums">{c.percent}<span className="text-lg text-muted-foreground">%</span></span>
              <span className="mt-1 text-[11px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">{c.done}/{c.total} done</span>
            </span>
          </Ring>

          <div className="grid min-w-0 gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="m-0 text-xl font-bold tracking-tight text-foreground">
                  {ready ? "Your profile is complete" : `Your profile is ${c.percent}% complete`}
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  {ready ? "FormPoint can now fill most exam and college forms for you." : "The more you add, the more forms we can fill for you."}
                </p>
              </div>
              {!ready && c.next && (
                <ButtonLink href={c.next.href} variant="brand" size="sm" className="rounded-full">
                  Next: {c.next.label} <ArrowRight aria-hidden />
                </ButtonLink>
              )}
            </div>

            {/* One-time payment-service bonus (PROFILE_COMPLETION credit), paid on the save that completes the profile. */}
            {bonusEarned === null ? null : bonusEarned ? (
              <Link href="/wallet" className="group flex items-center gap-3 rounded-2xl border border-success/30 bg-success/8 px-4 py-3 text-sm transition-colors hover:border-success/50">
                <span className="grid size-8 shrink-0 place-items-center rounded-full bg-success/15 text-success"><Sparkles className="size-4" aria-hidden /></span>
                <span className="flex-1 text-soft"><b className="text-foreground">{PROFILE_BONUS_POINTS} points</b> earned for completing your profile.</span>
                <span className="flex items-center gap-1 font-semibold text-success">View wallet <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden /></span>
              </Link>
            ) : (
              <p className="m-0 flex items-center gap-3 rounded-2xl border border-warning/30 bg-warning/8 px-4 py-3 text-sm text-soft">
                <span className="grid size-8 shrink-0 place-items-center rounded-full bg-warning/15 text-warning"><Gift className="size-4" aria-hidden /></span>
                <span>
                  {ready
                    ? <>Your profile is complete. Save any section once more to collect your <b className="text-foreground">{PROFILE_BONUS_POINTS} wallet points</b>.</>
                    : <>Complete your profile to earn <b className="text-foreground">{PROFILE_BONUS_POINTS} wallet points</b>, worth ₹{PROFILE_BONUS_POINTS} off college registration fees.</>}
                </span>
              </p>
            )}

            <ol className="m-0 grid list-none grid-cols-2 gap-2 p-0 sm:grid-cols-3 xl:grid-cols-6">
              {c.items.map((i) => {
                const Icon = SECTION_ICON[i.key] ?? Check;
                const pct = Math.round(i.score * 100);
                return (
                  <li key={i.key}>
                    <Link href={i.href} aria-label={`${i.label}, ${pct}% filled`} title={`${i.label}: ${pct}%`}
                      className={cn("group grid gap-2 rounded-xl border bg-background/50 p-2.5 transition-all hover:-translate-y-0.5 hover:border-primary/40",
                        i.done ? "border-success/30" : "border-border")}>
                      <span className="flex items-center gap-1.5 text-[12px] font-semibold text-soft">
                        {i.done ? <Check className="size-3.5 text-success" aria-hidden /> : <Icon className="size-3.5 text-muted-foreground" aria-hidden />}
                        <span className="truncate">{i.label.replace(" details", "").replace("Permanent address", "Address")}</span>
                      </span>
                      <span className="block h-1.5 overflow-hidden rounded-full bg-muted">
                        <span className={cn("block h-full rounded-full", i.done ? "bg-success" : "bg-brand")} style={{ width: `${pct}%` }} />
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ol>
          </div>
        </div>
      </section>
    </FadeIn>
  );
}
