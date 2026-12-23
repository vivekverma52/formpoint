"use client";
import { AlertTriangle, Check, Compass, Download, Loader2, RefreshCw } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { Button, ButtonLink } from "@/components/shadcn/button";
import { Card, CardContent } from "@/components/shadcn/card";
import { getApplicationStatus } from "@/app/applications/actions";
import type { ApplicationStatus } from "@/lib/backend/types";
import { cn } from "@/lib/utils";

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
  const tone = done ? "ok" : gaveUp ? "bad" : "wait";
  return (
    <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45 }}>
      <Card aria-live="polite" className="relative overflow-hidden">
        {done && <div className="glow pointer-events-none absolute inset-0" aria-hidden />}
        <CardContent className="relative grid justify-items-center gap-4 py-10 text-center">
          <AnimatePresence mode="wait">
            <motion.span key={tone} initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.6, opacity: 0 }}
              transition={{ type: "spring", stiffness: 260, damping: 18 }}
              className={cn("grid size-20 place-items-center rounded-full",
                tone === "ok" ? "bg-success text-white shadow-[0_12px_40px_-8px] shadow-success/60" : tone === "bad" ? "bg-warning/15 text-warning" : "bg-primary/12 text-primary")} aria-hidden>
              {tone === "ok" ? <Check className="size-10" strokeWidth={3} /> : tone === "bad" ? <AlertTriangle className="size-9" /> : <Loader2 className="size-9 animate-spin" />}
            </motion.span>
          </AnimatePresence>
          <h1 className="m-0 text-2xl font-bold tracking-tight text-foreground">{done ? "You're registered!" : gaveUp ? "We're still confirming your payment" : "Confirming your payment…"}</h1>
          <p className="m-0 max-w-md text-sm leading-relaxed text-muted-foreground">
            {done
              ? "Your registration is confirmed. Keep your application number for reference."
              : gaveUp
                ? "This is taking longer than usual. If money was deducted, the confirmation will appear here once the payment is processed. Please check again in a few minutes."
                : "This usually takes a few seconds. Please don't close this page."}
          </p>
          {(st.applicationNo || st.submittedAt) && (
            <dl className="m-0 grid w-full max-w-sm gap-px overflow-hidden rounded-2xl border border-border bg-border text-left">
              {[
                ["Application no.", st.applicationNo],
                ["Submitted", when(st.submittedAt)],
                ["Status", st.status.charAt(0) + st.status.slice(1).toLowerCase().replace(/_/g, " ")],
              ].filter(([, v]) => v).map(([k, v]) => (
                <div key={k} className="flex items-center justify-between gap-3 bg-card px-4 py-2.5">
                  <dt className="text-[13px] text-muted-foreground">{k}</dt>
                  <dd className="m-0 text-sm font-semibold text-foreground tabular-nums">{v}</dd>
                </div>
              ))}
            </dl>
          )}
          <div className="mt-2 flex flex-wrap justify-center gap-2.5">
            {st.receiptAvailable && (
              // Plain link through the /api proxy (adds the session); the PDF opens or downloads.
              <Button variant="primary" asChild>
                <a href={`/api/applications/${encodeURIComponent(id)}/receipt`} download={`FormPoint-receipt-${st.applicationNo ?? id}.pdf`}><Download aria-hidden /> Download receipt (PDF)</a>
              </Button>
            )}
            {done && !st.receiptAvailable && <span className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="size-4 animate-spin" aria-hidden /> Your receipt is being prepared…</span>}
            {gaveUp && <Button variant="secondary" onClick={() => { polls.current = 0; setGaveUp(false); }}><RefreshCw aria-hidden /> Check again</Button>}
            <ButtonLink href="/directory" variant="secondary"><Compass aria-hidden /> Browse more colleges</ButtonLink>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
