"use client";
import { useId, useState, type FormEvent } from "react";
import { Button } from "@/components/ui";
import { visitorId } from "@/lib/visitor";
import s from "./HelpForm.module.css";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE = /^(\+91)?[6-9]\d{9}$/;

/**
 * "Need help applying?": POST /visitors/contact-capture (autofill-service, public). Contact details are stored
 * only when someone types them here and ticks consent; the server dedupes repeats within 24h. The team reviews
 * them in the admin visitors queue (turning them into CRM leads isn't built yet).
 *
 * ASSUMED BODY: { anonymousId, email | phone, consentGiven, sourcePath, context }.
 */
export function HelpForm({ context, title = "Need help applying?", text = "Leave your email or mobile number and our admissions team will get in touch." }: {
  /** What the visitor was looking at, e.g. "exam:JEE_MAIN". */
  context: string;
  title?: string;
  text?: string;
}) {
  const id = useId();
  const [contact, setContact] = useState("");
  const [consent, setConsent] = useState(false);
  const [state, setState] = useState<{ busy?: boolean; done?: boolean; error?: string }>({});

  async function submit(e: FormEvent) {
    e.preventDefault();
    const v = contact.trim().replace(/[\s-]/g, "");
    const isEmail = EMAIL.test(contact.trim());
    if (!isEmail && !PHONE.test(v)) return setState({ error: "Enter a valid email or 10-digit mobile number." });
    if (!consent) return setState({ error: "Please tick the box so we're allowed to contact you." });
    setState({ busy: true });
    try {
      const res = await fetch("/api/visitors/contact-capture", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          // A one-off id when tracking is off (Do Not Track): the details are still volunteered, just not linked.
          anonymousId: visitorId() ?? crypto.randomUUID(),
          ...(isEmail ? { email: contact.trim().toLowerCase() } : { phone: v.replace(/^\+91/, "") }),
          consentGiven: true,
          sourcePath: window.location.pathname,
          context,
        }),
      });
      if (!res.ok) throw new Error(String(res.status));
      setState({ done: true });
    } catch {
      setState({ error: "Couldn't send that right now. Please try again in a moment." });
    }
  }

  if (state.done) {
    return (
      <section className={s.box} aria-live="polite">
        <h2>Thanks, we&apos;ve got it.</h2>
        <p>Our admissions team will get in touch with you.</p>
      </section>
    );
  }

  return (
    <section className={s.box} aria-labelledby={`${id}-t`}>
      <h2 id={`${id}-t`}>{title}</h2>
      <p>{text}</p>
      <form onSubmit={submit} className={s.form} noValidate>
        <label htmlFor={`${id}-c`} className="sr-only">Email or mobile number</label>
        <input id={`${id}-c`} className={s.input} value={contact} onChange={(e) => setContact(e.target.value)} placeholder="Email or mobile number" autoComplete="email" inputMode="email" maxLength={120} />
        <label className={s.consent}>
          <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
          <span>FormPoint may contact me about admissions. My details won&apos;t be shared.</span>
        </label>
        {state.error && <p className={s.error} role="alert">{state.error}</p>}
        <Button type="submit" variant="primary" loading={state.busy}>Get help</Button>
      </form>
    </section>
  );
}
