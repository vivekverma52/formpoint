"use client";
import { useEffect, useState, type FormEvent } from "react";
import { Button, IconButton } from "@/components/ui";
import type { ContactCaptureRequest } from "@/lib/backend/types";
import type { Stream } from "@/lib/types";
import s from "./ContactCaptureWidget.module.css";

const DISMISSED_KEY = "fp_contact_widget_dismissed";
const ANON_KEY = "fp_anonymous_id";
const SHOW_AFTER_MS = 5000;

const STREAMS: { value: Stream; label: string }[] = [
  { value: "Engineering", label: "Engineering" },
  { value: "Management", label: "Management" },
  { value: "Medical", label: "Medical" },
  { value: "Law", label: "Law" },
  { value: "Commerce", label: "Commerce & Arts" },
];

function anonymousId(): string | null {
  if (typeof window === "undefined") return null;
  try {
    let id = window.localStorage.getItem(ANON_KEY);
    if (!id) { id = crypto.randomUUID(); window.localStorage.setItem(ANON_KEY, id); }
    return id;
  } catch {
    return null;
  }
}

/**
 * Site-wide, dismissible slide-up widget asking an anonymous visitor for their email/phone and what they're
 * looking for — posts to the public autofill-service POST /visitors/contact-capture (via the /api proxy, so
 * no CORS setup is needed). Stays hidden for anyone who already dismissed or submitted it (localStorage).
 */
export function ContactCaptureWidget() {
  const [visible, setVisible] = useState(false);
  const [status, setStatus] = useState<"idle" | "sending" | "done">("idle");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    try {
      if (window.localStorage.getItem(DISMISSED_KEY)) return;
    } catch { /* localStorage unavailable: show it anyway */ }
    const t = window.setTimeout(() => setVisible(true), SHOW_AFTER_MS);
    return () => window.clearTimeout(t);
  }, []);

  function dismiss() {
    setVisible(false);
    try { window.localStorage.setItem(DISMISSED_KEY, "1"); } catch { /* best effort */ }
  }

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const email = String(fd.get("email") ?? "").trim();
    const phone = String(fd.get("phone") ?? "").trim();
    if (!email && !phone) { setError("Enter your email or phone so we can reach you."); return; }
    if (!fd.get("consent")) { setError("Please accept to be contacted about this."); return; }
    setError(null);
    setStatus("sending");
    const body: ContactCaptureRequest = {
      anonymousId: anonymousId(),
      email: email || null,
      phone: phone || null,
      name: null,
      courseInterest: String(fd.get("courseInterest") ?? "") || null,
      city: null,
      source: "web_widget",
      consentGiven: true,
    };
    try {
      await fetch("/api/visitors/contact-capture", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    } catch { /* fire-and-forget: a failed network call shouldn't trap the visitor in a broken widget */ }
    setStatus("done");
    try { window.localStorage.setItem(DISMISSED_KEY, "1"); } catch { /* best effort */ }
    window.setTimeout(() => setVisible(false), 2400);
  }

  if (!visible) return null;

  return (
    <div className={s.wrap} role="complementary" aria-label="Get help finding a course">
      <div className={s.card}>
        <div className={s.head}>
          <div>
            <h3>Not sure which course is right for you?</h3>
            <p>Leave your details, a FormPoint advisor will reach out.</p>
          </div>
          <IconButton icon="close" label="Dismiss" size="sm" variant="ghost" onClick={dismiss} className={s.close} />
        </div>
        {status === "done" ? (
          <p className={s.thanks}>Thanks! We&apos;ll be in touch soon.</p>
        ) : (
          <form className={s.form} onSubmit={onSubmit} noValidate>
            <div className={s.row}>
              <input className={s.input} type="email" name="email" placeholder="Email" autoComplete="email" />
              <input className={s.input} type="tel" name="phone" placeholder="Phone" autoComplete="tel" />
            </div>
            <select className={s.select} name="courseInterest" defaultValue="" aria-label="Course interest">
              <option value="">What are you looking for? (optional)</option>
              {STREAMS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
            {error && <p className={s.error} role="alert">{error}</p>}
            <label className={s.consent}>
              <input type="checkbox" name="consent" required />
              I agree to be contacted by FormPoint about courses and admissions.
            </label>
            <Button type="submit" variant="primary" fullWidth loading={status === "sending"}>Get help</Button>
          </form>
        )}
      </div>
    </div>
  );
}
