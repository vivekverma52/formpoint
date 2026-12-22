"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Badge, Button, Dialog, Input, Select, useToast } from "@/components/ui";
import type { ButtonProps } from "@/components/ui";
import { AuthModal } from "@/components/layout/AuthModal";
import { COURSES, CITIES } from "@/lib/data/sample";
import { SESSION_CHANGED } from "@/lib/session-event";
import { addApplications } from "./stores";
import s from "./Apply.module.css";

interface Target { slug: string; name: string }
/** The signed-in student's contact details, to fill the form in for them. */
export interface Contact { name?: string; phone?: string; email?: string }
interface SignInRequest {
  /** Shown in the sign-in popup, e.g. "Sign in to apply to RIIM Pune." */
  reason: string;
  /** Where Google sign-in should come back to: an address that picks up where they left off. */
  returnTo: string;
}
interface ApplyApi {
  open: (targets: Target[], course?: string, contact?: Contact) => void;
  /**
   * Runs `then` for a signed-in student. Anyone else gets the sign-in popup first, and `then` runs once they've
   * signed in or created an account. Resolves when the check is done (form or popup showing).
   */
  requireSignIn: (req: SignInRequest, then: (contact: Contact) => void) => Promise<void>;
}
const ApplyContext = createContext<ApplyApi | null>(null);

/** Auto-popup: ask for contact details once per visit, after this long on the site. */
const LEAD_DELAY_MS = 20_000;
const LEAD_SEEN = "fp-lead-seen"; // sessionStorage: already shown this visit
const LEAD_DONE = "fp-lead-done"; // localStorage: details already submitted, never ask again

/** Who is signed in: their contact details, or null when signed out. Throws when it can't be checked. */
async function signedInContact(): Promise<Contact | null> {
  const r = await fetch("/api/session", { cache: "no-store" });
  if (!r.ok) throw new Error(String(r.status));
  const session = (await r.json()) as { signedIn?: boolean; name?: string | null; email?: string | null };
  if (!session.signedIn) return null;
  // The session itself carries no phone number (and often no name), so ask for the account; the form works without it.
  const me = await fetch("/api/account/me", { cache: "no-store" }).then((x) => (x.ok ? x.json() : null)).catch(() => null) as { displayName?: string | null; phone?: string | null; email?: string | null } | null;
  return { name: me?.displayName ?? session.name ?? undefined, phone: me?.phone ?? undefined, email: me?.email ?? session.email ?? undefined };
}

function storage(kind: "session" | "local") {
  try { return kind === "session" ? sessionStorage : localStorage; } catch { return null; }
}

export function useApply() {
  const ctx = useContext(ApplyContext);
  if (!ctx) throw new Error("useApply must be used inside <ApplyProvider>");
  return ctx;
}

/**
 * One dialog for the whole app: counselling requests (no targets),
 * single applications, and one-form apply-to-many.
 */
export function ApplyProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<{ targets: Target[]; course?: string; contact?: Contact } | null>(null);
  const [signIn, setSignIn] = useState<(SignInRequest & { then: (contact: Contact) => void }) | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const toast = useToast();

  // Cached so every ApplyButton opens pre-filled for a signed-in student, with no per-click fetch.
  const [savedContact, setSavedContact] = useState<Contact | null>(null);
  useEffect(() => {
    let live = true;
    const load = () => signedInContact().then((c) => { if (live) setSavedContact(c); }).catch(() => { if (live) setSavedContact(null); });
    load();
    window.addEventListener(SESSION_CHANGED, load);
    return () => { live = false; window.removeEventListener(SESSION_CHANGED, load); };
  }, []);

  const open = useCallback((targets: Target[], course?: string, contact?: Contact) => {
    storage("session")?.setItem(LEAD_SEEN, "1"); // they've seen the form, so the auto-popup stays away
    setErrors({}); setState({ targets, course, contact: contact ?? savedContact ?? undefined });
  }, [savedContact]);
  const close = useCallback(() => setState(null), []);

  const requireSignIn = useCallback(async (req: SignInRequest, then: (contact: Contact) => void) => {
    try {
      const contact = await signedInContact();
      if (contact) return then(contact);
      storage("session")?.setItem(LEAD_SEEN, "1"); // don't let the auto-popup open over the sign-in popup
      setSignIn({ ...req, then });
    } catch {
      toast.error("We couldn't check if you're signed in. Please try again.");
    }
  }, [toast]);
  const api = useMemo(() => ({ open, requireSignIn }), [open, requireSignIn]);

  // Signed in from the popup: close it, update the header, and carry on with what they clicked.
  const pending = useRef(signIn);
  pending.current = signIn;
  const closeSignIn = useCallback(() => setSignIn(null), []);
  const onSignedIn = useCallback(() => {
    const req = pending.current;
    if (!req) return;
    setSignIn(null);
    window.dispatchEvent(new Event(SESSION_CHANGED));
    signedInContact().catch(() => null).then((contact) => req.then(contact ?? {}));
  }, []);

  // Open the counselling form once per visit, unless details were already sent or another dialog is open.
  const isOpen = useRef(false);
  isOpen.current = state !== null || signIn !== null;
  useEffect(() => {
    if (storage("local")?.getItem(LEAD_DONE) || storage("session")?.getItem(LEAD_SEEN)) return;
    const id = window.setTimeout(() => {
      if (isOpen.current || storage("session")?.getItem(LEAD_SEEN)) return;
      open([]);
    }, LEAD_DELAY_MS);
    return () => window.clearTimeout(id);
  }, [open]);

  const targets = state?.targets ?? [];
  const multi = targets.length > 1;

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const phone = String(data.get("phone") ?? "").replace(/\s+/g, "");
    const next: Record<string, string> = {};
    if (!String(data.get("name") ?? "").trim()) next.name = "Enter your full name.";
    if (!/^(\+91)?[6-9]\d{9}$/.test(phone)) next.phone = "Enter a 10-digit Indian mobile number.";
    setErrors(next);
    if (Object.keys(next).length) return;

    setBusy(true);
    // Live: await fetch("/api/applications", { method: "POST", body: data }) — handled by NestJS.
    await new Promise((r) => setTimeout(r, 400));
    setBusy(false);
    storage("local")?.setItem(LEAD_DONE, "1");

    if (targets.length) {
      addApplications(targets.map((t) => ({ ...t, course: String(data.get("course")) })));
      toast.show(`${targets.length} application${multi ? "s" : ""} saved. Track ${multi ? "them" : "it"} under My applications.`, "green");
    } else {
      toast.show("Request noted. An advisor will call you within a day.", "green");
    }
    close();
  }

  return (
    <ApplyContext.Provider value={api}>
      {children}
      {signIn && <AuthModal open next={signIn.returnTo} reason={signIn.reason} onClose={closeSignIn} onSignedIn={onSignedIn} />}
      <Dialog
        open={state !== null}
        onClose={close}
        eyebrow={targets.length ? "One-form application" : "Free counselling"}
        title={multi ? `Apply to ${targets.length} colleges` : targets[0] ? `Apply to ${targets[0].name}` : "Talk to an admissions advisor"}
        description={targets.length ? "Fill this once. Each college gets your details, and you can track every application in one place." : "Get a shortlist built around your rank, budget and city."}
      >
        {targets.length > 0 && <div className={s.targets}>{targets.map((t) => <Badge key={t.slug} tone="blue">{t.name}</Badge>)}</div>}
        <form className={s.form} onSubmit={submit} noValidate>
          <Input name="name" label="Full name" autoComplete="name" required defaultValue={state?.contact?.name} error={errors.name} />
          <div className={s.row}>
            <Input name="phone" label="Mobile number" type="tel" inputMode="tel" autoComplete="tel" placeholder="98765 43210" required defaultValue={state?.contact?.phone} error={errors.phone} />
            <Input name="email" label="Email" type="email" autoComplete="email" placeholder="you@example.com" defaultValue={state?.contact?.email} />
          </div>
          <div className={s.row}>
            <Select name="course" label="Course" options={state?.course && !COURSES.some((c) => c.key === state.course) ? [state.course, ...COURSES.map((c) => c.key)] : COURSES.map((c) => c.key)} defaultValue={state?.course ?? COURSES[0]?.key} />
            <Select name="city" label="Preferred city" options={["Anywhere in India", ...CITIES.map((c) => c.name)]} />
          </div>
          <p className={s.consent}>By submitting you agree to be contacted by FormPoint and the colleges listed above. We never sell your number.</p>
          <div className={s.actions}>
            <Button onClick={close}>Cancel</Button>
            <Button type="submit" variant="primary" loading={busy}>
              {targets.length ? (multi ? `Submit ${targets.length} applications` : "Submit application") : "Request a call"}
            </Button>
          </div>
        </form>
      </Dialog>
    </ApplyContext.Provider>
  );
}

type ApplyButtonProps = { targets?: Target[]; course?: string } & Omit<Extract<ButtonProps, { href?: undefined }>, "onClick">;

/** Opens the shared apply dialog. With no targets it becomes a counselling CTA. */
export function ApplyButton({ targets = [], course, children, variant = "primary", ...rest }: ApplyButtonProps) {
  const { open } = useApply();
  return <Button variant={variant} {...rest} onClick={() => open(targets, course)}>{children}</Button>;
}
