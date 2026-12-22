"use client";
import { useMemo, useState } from "react";
import { Dialog } from "@/components/ui";
import { LoginForm, RegisterForm, type ModalMode } from "@/app/(auth)/AuthForms";
import s from "./AuthModal.module.css";

export type AuthTab = "signin" | "signup";

/**
 * Sign in / Create account popup. Same forms and server actions as the /login and /register pages. Opened from:
 *  - the header: on success the visitor goes to their home (a student's account Overview). `next` is "/", which
 *    means "no particular page", so Google sign-in lands there too;
 *  - a button that needs an account (useApply().requireSignIn): `reason` says why, and they carry on with what they
 *    clicked. Google leaves the page, so `next` is the address that picks it up again.
 */
export function AuthModal({ open, initialTab = "signin", next, reason, onClose, onSignedIn }: {
  open: boolean; initialTab?: AuthTab; next: string; reason?: string; onClose: () => void; onSignedIn: () => void;
}) {
  const [tab, setTab] = useState<AuthTab>(initialTab);
  const modal: ModalMode = useMemo(() => ({
    onSwitch: () => setTab((t) => (t === "signin" ? "signup" : "signin")),
    onDone: onSignedIn,
    onNavigate: onClose, // e.g. "Forgot password?" goes to its own page
  }), [onSignedIn, onClose]);

  return (
    <Dialog open={open} onClose={onClose} size={tab === "signup" ? "lg" : "md"}
      title={tab === "signin" ? "Sign in to FormPoint" : "Create your account"}
      description={reason ?? (tab === "signin" ? "Track your applications and fill forms faster with your saved profile." : "One profile for every college and exam form. Free for students.")}>
      <div className={s.tabs} role="tablist" aria-label="Sign in or create an account">
        <button type="button" role="tab" aria-selected={tab === "signin"} onClick={() => setTab("signin")}>Sign in</button>
        <button type="button" role="tab" aria-selected={tab === "signup"} onClick={() => setTab("signup")}>Create account</button>
      </div>
      <div role="tabpanel">
        {/* key: each tab gets a fresh form state when switching. */}
        {tab === "signin" ? <LoginForm key="in" next={next} modal={modal} /> : <RegisterForm key="up" next={next} modal={modal} />}
      </div>
    </Dialog>
  );
}
