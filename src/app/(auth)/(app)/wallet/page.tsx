import { ArrowDownLeft, ArrowRight, ArrowUpRight, Banknote, ClipboardCheck, FileCheck, Gift, GraduationCap, History, Landmark, ListChecks, Lock, Sparkles, UserRound, Wallet as WalletIcon, type LucideIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { SectionCard } from "@/components/app-shell/SectionCard";
import { Alert } from "@/components/shadcn/alert";
import { Badge } from "@/components/shadcn/badge";
import { CountUp, FadeIn, Stagger, StaggerLi } from "@/components/shadcn/motion";
import { Progress } from "@/components/shadcn/progress";
import { getAccessToken } from "@/lib/backend/session";
import { PROFILE_BONUS_POINTS, type WalletTransaction } from "@/lib/backend/types";
import { examName, getExams } from "@/lib/exams";
import { rupees } from "@/lib/format";
import { completeness, getProfile } from "@/lib/profile";
import { cn } from "@/lib/utils";
import { bonusPaid, getWallet, getWalletTransactions } from "@/lib/wallet";
import { ClaimForm } from "./ClaimForm";

export const metadata: Metadata = { title: "Wallet & rewards", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

const isCredit = (t: WalletTransaction) => !/DEBIT|REDEEM|REVERS/i.test(t.type) && t.points >= 0;

/**
 * Reward points (payment-service): GET /wallet for the balance, GET /wallet/transactions for the history;
 * POST /reward-claims to earn points by proving a submitted government exam form. Points can be used at
 * college checkout. Cash payouts (POST /wallet/payouts) wait on KYC, so they're shown as coming soon.
 */
export default async function WalletPage() {
  const token = await getAccessToken();
  if (!token) redirect("/login?next=/wallet");
  const [wallet, txRes, exams, profile] = await Promise.all([getWallet(token), getWalletTransactions(token), getExams(), getProfile(token).catch(() => null)]);
  const examOpts = (exams ?? [])
    .map((e) => ({ value: e.examCycleId ?? e.code, label: examName(e), disabled: !e.examCycleId }))
    .sort((a, b) => Number(a.disabled) - Number(b.disabled) || a.label.localeCompare(b.label));
  const progress = completeness(profile);
  const bonusEarned = bonusPaid(txRes) ?? false;
  const tx = [...(txRes ?? [])].sort((a, b) => b.occurredAt.localeCompare(a.occurredAt));
  const earned = tx.filter(isCredit).reduce((n, t) => n + Math.abs(t.points), 0);
  const used = tx.filter((t) => !isCredit(t)).reduce((n, t) => n + Math.abs(t.points), 0);
  const docs = (profile?.documents ?? []).filter((d) => d.docType === "EXAM_CONFIRMATION").map((d, i) => ({ value: d.documentId, label: `Exam confirmation page ${i + 1}` }));

  return (
    <div className="grid gap-5">
      {/* No visible title: the side menu already names the page. */}
      <h1 className="sr-only">Wallet</h1>

      {/* ---------- Balance ---------- */}
      <FadeIn delay={0.05}>
        <section aria-labelledby="balance-title" className="relative overflow-hidden rounded-3xl border border-border bg-card p-6 text-foreground sm:p-8">
          {/* Same light card as the profile completion meter: soft brand glow over a faint grid. */}
          <div className="glow pointer-events-none absolute inset-0" aria-hidden />
          <div className="grid-texture pointer-events-none absolute inset-0" aria-hidden />
          <div className="pointer-events-none absolute top-6 right-6 text-brand-violet opacity-15 sm:top-8 sm:right-8" aria-hidden><WalletIcon className="size-24 sm:size-28" strokeWidth={1.2} /></div>
          <h2 id="balance-title" className="sr-only">Your balance</h2>
          <div className="relative grid gap-6">
            <div>
              <p className="m-0 flex items-center gap-2 text-sm font-medium text-muted-foreground"><Sparkles className="size-4 text-brand-violet" aria-hidden /> Points balance</p>
              {wallet ? (
                <>
                  <p className="m-0 mt-2 flex items-baseline gap-2">
                    <CountUp value={wallet.pointsBalance} className="text-[clamp(44px,7vw,64px)] leading-none font-bold tracking-tight text-foreground tabular-nums" />
                    <span className="text-lg font-semibold text-muted-foreground">points</span>
                  </p>
                  <p className="m-0 mt-2 text-[15px] text-muted-foreground">Worth <b className="text-foreground">{rupees(wallet.pointsValueInrPaise)}</b> off college registration fees.</p>
                </>
              ) : <p className="m-0 mt-2 text-[15px] text-muted-foreground">Your wallet isn&apos;t available yet. Points you earn will appear here.</p>}
            </div>
            {txRes && (
              <dl className="m-0 grid max-w-md grid-cols-3 gap-2">
                {[["Earned", earned, ArrowDownLeft], ["Used", used, ArrowUpRight], ["Activity", tx.length, History]].map(([k, v, Icon]) => {
                  const I = Icon as LucideIcon;
                  return (
                    <div key={k as string} className="rounded-2xl border border-border bg-background/70 px-3 py-2.5 backdrop-blur-sm">
                      <dt className="flex items-center gap-1 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase"><I className="size-3 text-brand-violet" aria-hidden />{k as string}</dt>
                      <dd className="m-0 mt-0.5 text-lg font-bold text-foreground tabular-nums">{(v as number).toLocaleString("en-IN")}</dd>
                    </div>
                  );
                })}
              </dl>
            )}
          </div>
        </section>
      </FadeIn>

      {/* ---------- One-time profile bonus ---------- */}
      {!bonusEarned && (
        <FadeIn delay={0.1}>
          <Link href={progress.next?.href ?? "/profile"} className="group flex items-center gap-4 rounded-2xl border border-warning/30 bg-warning/8 p-4 transition-all hover:-translate-y-0.5 hover:border-warning/50 sm:p-5">
            <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-warning/15 text-warning"><Gift className="size-6" aria-hidden /></span>
            <span className="grid min-w-0 flex-1 gap-1.5">
              <strong className="text-[15px] text-foreground">Complete your profile, earn {PROFILE_BONUS_POINTS} points</strong>
              <span className="text-[13px] text-muted-foreground">
                {progress.percent >= 100
                  ? "Your profile is complete. Save any section once more to collect your points."
                  : `You're ${progress.percent}% there.${progress.next ? ` Next: ${progress.next.label}.` : ""}`}
              </span>
              <Progress value={progress.percent} className="mt-1 h-1.5 max-w-sm" indicatorClassName="bg-warning" aria-label="Profile completeness" />
            </span>
            <ArrowRight className="size-5 shrink-0 text-warning transition-transform group-hover:translate-x-1" aria-hidden />
          </Link>
        </FadeIn>
      )}

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        {/* ---------- Activity ---------- */}
        <SectionCard id="activity" icon={<History />} title="Recent activity" description="Points you've earned and used." delay={0.14}>
          {txRes === null ? (
            <Alert tone="warning">Your activity couldn&apos;t be loaded right now.</Alert>
          ) : tx.length === 0 ? (
            <div className="grid place-items-center gap-2 rounded-2xl border border-dashed border-border px-6 py-10 text-center">
              <span className="grid size-12 place-items-center rounded-2xl bg-muted text-muted-foreground"><History className="size-6" aria-hidden /></span>
              <p className="m-0 font-semibold text-foreground">No points yet</p>
              <p className="m-0 text-sm text-muted-foreground">Complete your profile or claim an exam form to earn your first points.</p>
            </div>
          ) : (
            <Stagger className="grid gap-1" delay={0.2}>
              {tx.map((t) => {
                const credit = isCredit(t);
                const Icon = txIcon(t.referenceType);
                return (
                  <StaggerLi key={t.transactionId} className="flex list-none items-center gap-3 rounded-xl px-2 py-2.5 transition-colors hover:bg-muted/60">
                    <span className={cn("grid size-10 shrink-0 place-items-center rounded-xl", credit ? "bg-success/12 text-success" : "bg-destructive/12 text-destructive")}>
                      <Icon className="size-[18px]" aria-hidden />
                    </span>
                    <span className="grid min-w-0 flex-1">
                      <strong className="truncate text-sm text-foreground">{txTitle(t)}</strong>
                      <span className="text-[12.5px] text-muted-foreground">{when(t.occurredAt)}</span>
                    </span>
                    <span className={cn("text-[15px] font-bold tabular-nums", credit ? "text-success" : "text-destructive")}>
                      {credit ? "+" : "−"}{Math.abs(t.points).toLocaleString("en-IN")}<small className="ml-0.5 text-xs font-medium opacity-80">pts</small>
                    </span>
                  </StaggerLi>
                );
              })}
            </Stagger>
          )}
        </SectionCard>

        {/* ---------- How it works ---------- */}
        <SectionCard id="how" icon={<ListChecks />} tone="violet" title="How it works" delay={0.18}>
          <ol className="m-0 grid list-none gap-0 p-0">
            {STEPS.map(([Icon, title, body], i) => (
              <li key={title} className="relative flex gap-3.5 pb-5 last:pb-0">
                {i < STEPS.length - 1 && <span className="absolute top-10 bottom-1 left-[19px] w-px bg-gradient-to-b from-border to-transparent" aria-hidden />}
                <span className="relative grid size-10 shrink-0 place-items-center rounded-xl bg-muted text-primary ring-1 ring-border"><Icon className="size-[18px]" aria-hidden /></span>
                <div className="pt-0.5">
                  <p className="m-0 text-sm font-semibold text-foreground">{title}</p>
                  <p className="m-0 mt-0.5 text-[13px] leading-relaxed text-muted-foreground">{body}</p>
                </div>
              </li>
            ))}
          </ol>
        </SectionCard>
      </div>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <SectionCard id="claim" icon={<ClipboardCheck />} tone="green" title="Claim points" description="Submitted a government exam form? Send us the confirmation page." delay={0.22}>
          <ClaimForm exams={examOpts} documents={docs} />
        </SectionCard>
        <SectionCard id="payout" icon={<Landmark />} tone="amber" title="Withdraw to UPI or bank" delay={0.26}
          action={<Badge variant="secondary"><Lock aria-hidden /> Coming soon</Badge>}>
          <div className="grid gap-3 text-sm text-muted-foreground">
            <p className="m-0">Cash out your points straight to your UPI ID or bank account.</p>
            <p className="m-0 flex items-center gap-2 rounded-xl bg-muted px-3 py-2.5"><Banknote className="size-4 shrink-0 text-warning" aria-hidden /> Withdrawals will need PAN verification first.</p>
          </div>
        </SectionCard>
      </div>
    </div>
  );
}

const STEPS: [LucideIcon, string, string][] = [
  [UserRound, "Complete your profile", `Fill it once and get ${PROFILE_BONUS_POINTS} points straight away.`],
  [FileCheck, "Apply for a government exam", "With the FormPoint extension or on the exam's own portal."],
  [ClipboardCheck, "Upload the confirmation page", "The page you get after submitting, under Profile → Documents."],
  [Sparkles, "Claim your points", "Our team checks it, then adds points to your wallet."],
  [GraduationCap, "Use them at checkout", "Pay part of your college registration fee on FormPoint."],
];

const TITLES: Record<string, string> = {
  PROFILE_COMPLETION: "Profile completed",
  REWARD_CLAIM: "Exam form reward",
  APPLICATION: "Used at college checkout",
};
const ICONS: Record<string, LucideIcon> = { PROFILE_COMPLETION: UserRound, REWARD_CLAIM: FileCheck, APPLICATION: GraduationCap };
const txTitle = (t: WalletTransaction) => (t.referenceType && TITLES[t.referenceType]) || t.description || "Wallet points";
const txIcon = (ref: string | null): LucideIcon => (ref && ICONS[ref]) || WalletIcon;
const when = (iso: string) =>
  new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" });
