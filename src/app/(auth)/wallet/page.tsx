import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { backendFetch } from "@/lib/backend/services";
import { getAccessToken } from "@/lib/backend/session";
import Link from "next/link";
import { Icon, type IconName } from "@/components/ui/Icon";
import { PROFILE_BONUS_POINTS, type Wallet, type WalletTransaction } from "@/lib/backend/types";
import { examName, getExams } from "@/lib/exams";
import { rupees } from "@/lib/format";
import { completeness, getProfile } from "@/lib/profile";
import { ClaimForm } from "./ClaimForm";
import s from "./wallet.module.css";

export const metadata: Metadata = { title: "Wallet & rewards", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

/**
 * Reward points (payment-service, PLANNED): GET /wallet for the balance; POST /reward-claims to earn points by
 * proving a submitted government exam form. Points can be used at college checkout. Cash payouts
 * (POST /wallet/payouts) wait on the KYC decision the LLD flags, so they're shown as coming soon.
 */
export default async function WalletPage() {
  const token = await getAccessToken();
  if (!token) redirect("/login?next=/wallet");
  const [walletRes, txRes, exams, profile] = await Promise.all([
    backendFetch<Wallet>("payment", "/wallet", { token }).then((w) => w).catch(() => null),
    backendFetch<{ transactions?: WalletTransaction[] }>("payment", "/wallet/transactions", { token })
      .then((r) => r?.transactions ?? []).catch(() => null),
    getExams(),
    getProfile(token).catch(() => null),
  ]);
  const examOpts = (exams ?? [])
    .map((e) => ({ value: e.examCycleId ?? e.code, label: examName(e), disabled: !e.examCycleId }))
    .sort((a, b) => Number(a.disabled) - Number(b.disabled) || a.label.localeCompare(b.label));
  const progress = completeness(profile);
  const bonusEarned = (txRes ?? []).some((t) => t.referenceType === "PROFILE_COMPLETION");
  const tx = [...(txRes ?? [])].sort((a, b) => b.occurredAt.localeCompare(a.occurredAt));
  const docs = (profile?.documents ?? []).filter((d) => d.docType === "EXAM_CONFIRMATION").map((d, i) => ({ value: d.documentId, label: `Exam confirmation page ${i + 1}` }));

  return (
    <div className={s.page}>
      <div className={s.head}>
        <h1>Wallet &amp; rewards</h1>
        <p>Earn points for exam forms you submit, and use them to pay college registration fees.</p>
      </div>

      <section className={s.balance} aria-labelledby="balance-title">
        <h2 id="balance-title" className="sr-only">Your balance</h2>
        {walletRes ? (
          <>
            <div><span className={s.big}>{walletRes.pointsBalance.toLocaleString("en-IN")}</span><span className={s.unit}>points</span></div>
            <p>Worth {rupees(walletRes.pointsValueInrPaise)} off college registration fees.</p>
          </>
        ) : <p>Your wallet isn&apos;t available yet. Points you earn will appear here.</p>}
      </section>

      {!bonusEarned && (
        <Link href={progress.next?.href ?? "/profile"} className={s.bonus}>
          <span className={s.bonusIcon} aria-hidden><Icon name="award" size={22} /></span>
          <span className={s.bonusText}>
            <strong>Complete your profile, earn {PROFILE_BONUS_POINTS} points</strong>
            <span>
              {progress.percent >= 100
                ? "Your profile is complete. Save any section once more to collect your points."
                : `You're ${progress.percent}% there.${progress.next ? ` Next: ${progress.next.label}.` : ""}`}
            </span>
            <span className={s.bonusBar} aria-hidden><span style={{ width: `${progress.percent}%` }} /></span>
          </span>
          <Icon name="arrowRight" size={18} className={s.bonusArrow} />
        </Link>
      )}

      <section className={s.card} aria-labelledby="activity-title">
        <h2 id="activity-title">Recent activity</h2>
        {txRes === null ? (
          <p className={s.muted}>Your activity couldn&apos;t be loaded right now.</p>
        ) : tx.length === 0 ? (
          <p className={s.muted}>No points yet. Complete your profile or claim an exam form to earn your first points.</p>
        ) : (
          <ul className={s.activity}>
            {tx.map((t) => {
              const credit = !/DEBIT|REDEEM|REVERS/i.test(t.type) && t.points >= 0;
              return (
                <li key={t.transactionId}>
                  <span className={s.txIcon} data-credit={credit} aria-hidden><Icon name={txIcon(t.referenceType)} size={18} /></span>
                  <span className={s.txText}>
                    <strong>{txTitle(t)}</strong>
                    <span>{when(t.occurredAt)}</span>
                  </span>
                  <span className={s.txPoints} data-credit={credit}>
                    {credit ? "+" : "−"}{Math.abs(t.points).toLocaleString("en-IN")}<small> pts</small>
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className={s.card} aria-labelledby="how-title">
        <h2 id="how-title">How it works</h2>
        <ol className={s.steps}>
          <li><b>Complete your profile</b> once and get {PROFILE_BONUS_POINTS} points straight away.</li>
          <li><b>Apply</b> for a government exam, with the FormPoint extension or on the exam&apos;s own portal.</li>
          <li><b>Upload</b> the confirmation page you get after submitting.</li>
          <li><b>Claim</b> below. Our team checks it, then adds points to your wallet.</li>
          <li><b>Use</b> your points when you register for a college on FormPoint.</li>
        </ol>
      </section>

      <section className={s.card} aria-labelledby="claim-title">
        <h2 id="claim-title">Claim points</h2>
        <ClaimForm exams={examOpts} documents={docs} />
      </section>

      <section className={s.card} aria-labelledby="payout-title">
        <h2 id="payout-title">Withdraw to UPI or bank</h2>
        <p className={s.muted}>Coming soon. Withdrawals will need PAN verification first.</p>
      </section>
    </div>
  );
}

const TITLES: Record<string, string> = {
  PROFILE_COMPLETION: "Profile completed",
  REWARD_CLAIM: "Exam form reward",
  APPLICATION: "Used at college checkout",
};
const ICONS: Record<string, IconName> = { PROFILE_COMPLETION: "user", REWARD_CLAIM: "form", APPLICATION: "cap" };
const txTitle = (t: WalletTransaction) => (t.referenceType && TITLES[t.referenceType]) || t.description || "Wallet points";
const txIcon = (ref: string | null): IconName => (ref && ICONS[ref]) || "wallet";
const when = (iso: string) =>
  new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" });
