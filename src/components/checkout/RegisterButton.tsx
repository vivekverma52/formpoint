"use client";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { Button, Dialog } from "@/components/ui";
import { applyCoupon, applyWallet, removeCoupon, removeWallet, startApplication, startCheckout, type Result } from "@/app/applications/actions";
import type { PriceQuote } from "@/lib/backend/types";
import { rupees } from "@/lib/format";
import s from "./checkout.module.css";

/** Points are worth ₹1 each: from the LLD example (150 points → ₹150 off). Confirm with the backend team. */
const PAISE_PER_POINT = 100;

declare global {
  interface Window { Razorpay?: new (opts: Record<string, unknown>) => { open: () => void; on: (e: string, cb: () => void) => void } }
}

/** Loads Razorpay's checkout script once, only when someone actually pays. */
function loadRazorpay(): Promise<boolean> {
  if (window.Razorpay) return Promise.resolve(true);
  return new Promise((resolve) => {
    const el = document.createElement("script");
    el.src = "https://checkout.razorpay.com/v1/checkout.js";
    el.async = true;
    el.onload = () => resolve(Boolean(window.Razorpay));
    el.onerror = () => resolve(false);
    document.body.appendChild(el);
  });
}

/**
 * "Register" for one course: creates the application, then a checkout dialog where the student can apply the
 * college's coupon and their wallet points (each one explicit click, never pre-applied) and pay via Razorpay.
 */
export function RegisterButton({ courseId, courseName, collegeName }: { courseId: string; courseName: string; collegeName: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [appId, setAppId] = useState<string | null>(null);
  const [quote, setQuote] = useState<PriceQuote | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [noCoupon, setNoCoupon] = useState(false);

  /** Runs an action, handling sign-in and errors in one place. */
  async function run<T>(key: string, fn: () => Promise<Result<T>>, onOk: (data: T) => void) {
    setBusy(key); setError(null);
    const r = await fn();
    setBusy(null);
    if (r.ok) { onOk(r.data); return; }
    if (r.reason === "signin") { router.push(`/login?next=${encodeURIComponent(pathname)}`); return; }
    if (r.reason === "no-coupon") { setNoCoupon(true); return; }
    setError(r.message);
  }

  const begin = () => {
    setOpen(true);
    if (appId) return; // reuse the draft if they reopen the dialog
    run("start", () => startApplication(courseId), (d) => { setAppId(d.applicationId); setQuote(d.quote); });
  };

  const usePoints = () => {
    if (!appId || !quote) return;
    const points = Math.floor(Math.min(quote.walletBalancePaise, quote.finalPaise) / PAISE_PER_POINT);
    if (points > 0) run("wallet", () => applyWallet(appId, points), setQuote);
  };

  const pay = () => {
    if (!appId || !quote) return;
    run("pay", () => startCheckout(appId), async (order) => {
      const status = `/applications/${encodeURIComponent(appId)}`;
      if (order.amountPaise === 0) { router.push(status); return; } // fully covered: no gateway step
      setBusy("pay");
      if (!(await loadRazorpay()) || !window.Razorpay) { setBusy(null); setError("The payment window couldn't load. Check your connection and try again."); return; }
      const rzp = new window.Razorpay({
        key: order.gatewayKeyId,
        order_id: order.gatewayOrderId,
        amount: order.amountPaise,
        currency: "INR",
        name: "FormPoint",
        description: `${courseName} · ${collegeName}`,
        // The webhook confirms payment server-side; the status page polls until it does.
        handler: () => router.push(status),
        modal: { ondismiss: () => { setBusy(null); setError("Payment was cancelled. You can try again."); } },
        theme: { color: "#2563eb" },
      });
      rzp.on("payment.failed", () => { setBusy(null); setError("The payment didn't go through. You can try again."); });
      rzp.open();
    });
  };

  const q = quote;
  return (
    <>
      <Button variant="primary" size="sm" onClick={begin}>Register</Button>
      <Dialog open={open} onClose={() => setOpen(false)} eyebrow={collegeName} title={`Register for ${courseName}`}
        description="Apply your discounts, then pay the registration fee securely with Razorpay.">
        <div className={s.body}>
          {error && <p className={s.error} role="alert">{error}</p>}
          {!q ? (
            busy === "start" ? <p className={s.muted} role="status">Preparing your registration…</p> : null
          ) : (
            <>
              <dl className={s.lines}>
                <div><dt>Registration fee</dt><dd>{rupees(q.grossPaise)}</dd></div>
                {q.couponDiscountPaise > 0 && <div className={s.discount}><dt>Coupon {q.appliedCouponCode && <code>{q.appliedCouponCode}</code>}</dt><dd>−{rupees(q.couponDiscountPaise)}</dd></div>}
                {q.walletRedeemedPaise > 0 && <div className={s.discount}><dt>Wallet points</dt><dd>−{rupees(q.walletRedeemedPaise)}</dd></div>}
                <div className={s.total}><dt>You pay</dt><dd>{rupees(q.finalPaise)}</dd></div>
              </dl>

              <div className={s.options}>
                {q.appliedCouponCode
                  ? <Button variant="ghost" size="sm" loading={busy === "coupon"} onClick={() => run("coupon", () => removeCoupon(appId!), setQuote)}>Remove coupon</Button>
                  : noCoupon
                    ? <span className={s.muted}>No coupon available for this course.</span>
                    : <Button variant="outline" size="sm" loading={busy === "coupon"} onClick={() => run("coupon", () => applyCoupon(appId!), setQuote)}>Apply coupon</Button>}
                {q.walletRedeemedPaise > 0
                  ? <Button variant="ghost" size="sm" loading={busy === "wallet"} onClick={() => run("wallet", () => removeWallet(appId!), setQuote)}>Remove wallet points</Button>
                  : q.walletBalancePaise > 0 && q.finalPaise > 0
                    ? <Button variant="outline" size="sm" loading={busy === "wallet"} onClick={usePoints}>Use wallet ({rupees(q.walletBalancePaise)} available)</Button>
                    : null}
              </div>

              <Button variant="primary" size="lg" fullWidth loading={busy === "pay"} disabled={Boolean(busy)} onClick={pay}>
                {q.finalPaise === 0 ? "Confirm registration" : `Pay ${rupees(q.finalPaise)}`}
              </Button>
              <p className={s.muted}>Payments are processed by Razorpay. FormPoint never sees your card or UPI details.</p>
            </>
          )}
        </div>
      </Dialog>
    </>
  );
}
