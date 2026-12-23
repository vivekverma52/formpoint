import { ArrowRight, Building2, Clock3, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { ButtonLink } from "@/components/shadcn/button";
import { FadeIn } from "@/components/shadcn/motion";

const STEPS = [
  { icon: Building2, title: "Register your college", text: "A short form: name, type, ownership, state and contact details." },
  { icon: Clock3, title: "FormPoint reviews it", text: "Our ops team checks the details before anything goes live." },
  { icon: ShieldCheck, title: "Your portal unlocks", text: "Manage your profile, courses, fees, offers, coupons and applicants." },
];

/** Shown in place of the portal for an account with no approved college (never registered, or still in review). */
export function NoCollegeYet() {
  return (
    <div data-console-shell className="grid min-h-dvh place-items-center bg-background px-4 py-12">
      <FadeIn className="w-full max-w-[620px]">
        <div className="relative overflow-hidden rounded-3xl border border-border bg-card p-7 sm:p-10">
          <div className="glow pointer-events-none absolute inset-0" aria-hidden />
          <div className="grid-texture pointer-events-none absolute inset-0" aria-hidden />
          <div className="relative">
            <p className="m-0 mb-3 text-xs font-semibold tracking-[0.14em] text-primary uppercase">College portal</p>
            <h1 className="m-0 text-[clamp(26px,4vw,34px)] leading-[1.1] font-bold tracking-[-0.025em] text-foreground">You don&apos;t have a college on FormPoint yet</h1>
            <p className="mt-3 mb-0 max-w-[52ch] text-[15px] text-muted-foreground">
              If you&apos;ve already registered, it&apos;s still in review. This portal opens automatically once it&apos;s approved.
            </p>
            <ol className="m-0 mt-7 grid list-none gap-3 p-0">
              {STEPS.map((s, i) => (
                <li key={s.title} className="flex items-start gap-3.5 rounded-2xl border border-border bg-background/50 p-4">
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary"><s.icon className="size-[18px]" aria-hidden /></span>
                  <div>
                    <p className="m-0 text-sm font-semibold text-foreground"><span className="text-faint tabular-nums">{i + 1}.</span> {s.title}</p>
                    <p className="m-0 mt-0.5 text-[13px] text-muted-foreground">{s.text}</p>
                  </div>
                </li>
              ))}
            </ol>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <ButtonLink href="/college-admin/register" variant="brand" size="lg">Register a college <ArrowRight aria-hidden /></ButtonLink>
              <Link href="/profile" className="text-sm font-medium text-muted-foreground hover:text-foreground">Go to my profile</Link>
            </div>
          </div>
        </div>
      </FadeIn>
    </div>
  );
}
