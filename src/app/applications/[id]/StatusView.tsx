"use client";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui";
import type { ApplicationStatus } from "@/lib/backend/types";
import { getApplicationStatus } from "../actions";
import s from "@/components/checkout/checkout.module.css";

/** Still waiting for the payment webhook. Anything else (SUBMITTED, FEE_PAID, …) means the registration went through. */
const PENDING = new Set(["DRAFT", "PAYMENT_PENDING", "PENDING_PAYMENT"]);
const POLL_MS = 3000;
const MAX_POLLS = 40; // ~2 minutes, then ask them to check back

const when = (iso: string | null) => (iso ? new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" }) : null);

/**
 * After returning from Razorpay: polls GET /applications/{id} until the payment webhook marks it submitted
 * and the receipt is generated, then offers the PDF receipt.
 */
export function StatusView({ id, initial }: { id: string; initial: ApplicationStatus }) {
  const [st, setSt] = useState(initial);
  const [gaveUp, setGaveUp] = useState(false);
  const polls = useRef(0);
  const settled = !PENDING.has(st.status) && st.receiptAvailable;

  useEffect(() => {
    if (settled || gaveUp) return;
    const t = window.setTimeout(async () => {
      polls.current += 1;
      const r = await getApplicationStatus(id);
      if (r.ok) setSt(r.data);
      if (polls.current >= MAX_POLLS) setGaveUp(true);
    }, POLL_MS);
    return () => window.clearTimeout(t);
  }, [id, st, settled, gaveUp]);

  const done = !PENDING.has(st.status);
  return (
    <section className={s.card} aria-live="polite">
      <span className={s.icon} data-tone={done ? "ok" : gaveUp ? "bad" : "wait"} aria-hidden>{done ? "✓" : gaveUp ? "!" : "…"}</span>
      <h1>{done ? "You're registered!" : gaveUp ? "We're still confirming your payment" : "Confirming your payment…"}</h1>
      <p>
        {done
          ? "Your registration is confirmed. Keep your application number for reference."
          : gaveUp
            ? "This is taking longer than usual. If money was deducted, the confirmation will appear here once the payment is processed. Please check again in a few minutes."
            : "This usually takes a few seconds. Please don't close this page."}
      </p>
      {(st.applicationNo || st.submittedAt) && (
        <dl className={s.facts}>
          {st.applicationNo && <><dt>Application no.</dt><dd>{st.applicationNo}</dd></>}
          {when(st.submittedAt) && <><dt>Submitted</dt><dd>{when(st.submittedAt)}</dd></>}
          <dt>Status</dt><dd>{st.status.charAt(0) + st.status.slice(1).toLowerCase().replace(/_/g, " ")}</dd>
        </dl>
      )}
      <div className={s.row}>
        {st.receiptAvailable && (
          // Plain link through the /api proxy (adds the session); the PDF opens or downloads.
          <a href={`/api/applications/${encodeURIComponent(id)}/receipt`} download={`FormPoint-receipt-${st.applicationNo ?? id}.pdf`} className={s.download}>Download receipt (PDF)</a>
        )}
        {done && !st.receiptAvailable && <span className={s.muted}>Your receipt is being prepared…</span>}
        {gaveUp && <Button variant="outline" onClick={() => { polls.current = 0; setGaveUp(false); }}>Check again</Button>}
        <Button href="/directory" variant="outline">Browse more colleges</Button>
      </div>
    </section>
  );
}
