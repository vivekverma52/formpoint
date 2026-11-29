import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { backendFetch } from "@/lib/backend/services";
import { getAccessToken } from "@/lib/backend/session";
import type { Wallet } from "@/lib/backend/types";
import { examName, getExams } from "@/lib/exams";
import { rupees } from "@/lib/format";
import { getProfile } from "@/lib/profile";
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
  const [walletRes, exams, profile] = await Promise.all([
    backendFetch<Wallet>("payment", "/wallet", { token }).then((w) => w).catch(() => null),
    getExams(),
    getProfile(token).catch(() => null),
  ]);
  const examOpts = (exams ?? [])
    .map((e) => ({ value: e.examCycleId ?? e.code, label: examName(e), disabled: !e.examCycleId }))
    .sort((a, b) => Number(a.disabled) - Number(b.disabled) || a.label.localeCompare(b.label));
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

      <section className={s.card} aria-labelledby="how-title">
        <h2 id="how-title">How it works</h2>
        <ol className={s.steps}>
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
