"use client";
import Link from "next/link";
import { useActionState, useEffect, useState } from "react";
import { useFormStatus } from "react-dom";
import { BrandLoader, Button, Input, Select } from "@/components/ui";
import { forgotPasswordAction, loginAction, registerAction, resetPasswordAction, type FormState } from "./actions";
import s from "./auth.module.css";

const initial: FormState = {};

/** `waitLabel`: cover the page with the FormPoint loader until the next page is ready. */
function Submit({ children, waitLabel }: { children: string; waitLabel?: string }) {
  const { pending } = useFormStatus();
  return (
    <>
      <Button type="submit" variant="primary" size="lg" fullWidth loading={pending}>{children}</Button>
      {pending && waitLabel && <BrandLoader label={waitLabel} delayed />}
    </>
  );
}

/** Popup mode (header Login modal): switch tabs instead of navigating, and close the popup on success. */
export interface ModalMode { onSwitch: () => void; onDone: () => void; onNavigate?: () => void }

function useDone(state: FormState, modal?: ModalMode) {
  useEffect(() => { if (state.done) modal?.onDone(); }, [state.done, modal]);
}

/** Google's four-colour "G" (brand asset for sign-in buttons). */
function GoogleMark() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true" focusable="false">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  );
}

/** Full-page link (not fetch): the route handler redirects to Google and back. Works in the header popup too. */
function GoogleButton({ next }: { next: string }) {
  const [leaving, setLeaving] = useState(false);
  // Back from Google: the browser may show this page exactly as it was left, loader included.
  useEffect(() => {
    const onShow = (e: PageTransitionEvent) => { if (e.persisted) setLeaving(false); };
    window.addEventListener("pageshow", onShow);
    return () => window.removeEventListener("pageshow", onShow);
  }, []);
  return (
    <>
      {leaving && <BrandLoader label="Opening Google sign-in" delayed />}
      <a href={`/api/session/google?next=${encodeURIComponent(next)}`} className={s.google}
        onClick={(e) => { if (!(e.ctrlKey || e.metaKey || e.shiftKey || e.altKey)) setLeaving(true); }}>
        <GoogleMark /><span>Continue with Google</span>
      </a>
      <p className={s.or}><span>or use your email</span></p>
    </>
  );
}

function FormError({ state }: { state: FormState }) {
  return state.error ? <p className={s.alert} role="alert">{state.error}</p> : null;
}

export function LoginForm({ next, modal }: { next: string; modal?: ModalMode }) {
  const [state, action] = useActionState(loginAction, initial);
  useDone(state, modal);
  const f = state.fieldErrors ?? {};
  return (
    <form action={action} className={s.form} noValidate>
      <FormError state={state} />
      <input type="hidden" name="next" value={next} />
      {modal && <input type="hidden" name="modal" value="1" />}
      <GoogleButton next={next} />
      <Input name="email" type="email" label="Email" autoComplete="email" inputMode="email" required defaultValue={state.values?.email} error={f.email} />
      <Input name="password" type="password" label="Password" autoComplete="current-password" required error={f.password} />
      <div className={s.rowEnd}><Link href="/forgot-password" className={s.link} onClick={modal?.onNavigate}>Forgot password?</Link></div>
      <Submit waitLabel="Signing you in">Sign in</Submit>
      <p className={s.switch}>New to FormPoint? {modal
        ? <button type="button" className={s.linkBtn} onClick={modal.onSwitch}>Create an account</button>
        : <Link href={`/register${next !== "/" ? `?next=${encodeURIComponent(next)}` : ""}`} className={s.link}>Create an account</Link>}</p>
    </form>
  );
}

export function RegisterForm({ next, modal }: { next: string; modal?: ModalMode }) {
  const [state, action] = useActionState(registerAction, initial);
  useDone(state, modal);
  const f = state.fieldErrors ?? {};
  const v = state.values ?? {};
  return (
    <form action={action} className={s.form} noValidate>
      <FormError state={state} />
      <input type="hidden" name="next" value={next} />
      {modal && <input type="hidden" name="modal" value="1" />}
      <GoogleButton next={next} />
      <Input name="displayName" label="Full name" autoComplete="name" required defaultValue={v.displayName} error={f.displayName} />
      <Input name="email" type="email" label="Email" autoComplete="email" inputMode="email" required defaultValue={v.email} error={f.email} />
      <div className={s.row}>
        <Input name="phone" type="tel" label="Mobile number" required autoComplete="tel" inputMode="tel" placeholder="98765 43210" defaultValue={v.phone} error={f.phone} />
        <Input name="dateOfBirth" type="date" label="Date of birth" autoComplete="bday" required defaultValue={v.dateOfBirth} error={f.dateOfBirth} />
      </div>
      <Select name="gender" label="Gender (optional)" defaultValue={v.gender ?? ""}
        options={[{ value: "", label: "Prefer not to say" }, { value: "MALE", label: "Male" }, { value: "FEMALE", label: "Female" }, { value: "OTHER", label: "Other" }]} />
      <div className={s.row}>
        <Input name="password" type="password" label="Password" autoComplete="new-password" required hint="At least 8 characters." error={f.password} />
        <Input name="confirm" type="password" label="Confirm password" autoComplete="new-password" required error={f.confirm} />
      </div>
      <label className={s.check}>
        <input type="checkbox" name="terms" value="1" aria-invalid={f.terms ? true : undefined} aria-describedby={f.terms ? "terms-err" : undefined} />
        {/* TODO: link "terms" and "privacy policy" once those pages exist. */}
        <span>I agree to FormPoint&apos;s terms and privacy policy.</span>
      </label>
      {f.terms && <p id="terms-err" className={s.fieldError} role="alert">{f.terms}</p>}
      <Submit waitLabel="Creating your account">Create account</Submit>
      <p className={s.switch}>Already have an account? {modal
        ? <button type="button" className={s.linkBtn} onClick={modal.onSwitch}>Sign in</button>
        : <Link href={`/login${next !== "/" ? `?next=${encodeURIComponent(next)}` : ""}`} className={s.link}>Sign in</Link>}</p>
    </form>
  );
}

export function ForgotPasswordForm() {
  const [state, action] = useActionState(forgotPasswordAction, initial);
  if (state.done) {
    return (
      <div className={s.form}>
        <p className={s.success} role="status">If an account exists for <strong>{state.values?.email}</strong>, we&apos;ve sent a link to reset your password. Check your inbox and spam folder.</p>
        <Button href="/login" variant="secondary" size="lg" fullWidth>Back to sign in</Button>
      </div>
    );
  }
  return (
    <form action={action} className={s.form} noValidate>
      <FormError state={state} />
      <Input name="email" type="email" label="Email" autoComplete="email" inputMode="email" required defaultValue={state.values?.email} error={state.fieldErrors?.email} />
      <Submit>Send reset link</Submit>
      <p className={s.switch}><Link href="/login" className={s.link}>Back to sign in</Link></p>
    </form>
  );
}

export function ResetPasswordForm({ token }: { token: string }) {
  const [state, action] = useActionState(resetPasswordAction, initial);
  if (state.done) {
    return (
      <div className={s.form}>
        <p className={s.success} role="status">Your password has been changed. Sign in with your new password.</p>
        <Button href="/login" variant="primary" size="lg" fullWidth>Sign in</Button>
      </div>
    );
  }
  return (
    <form action={action} className={s.form} noValidate>
      <FormError state={state} />
      <input type="hidden" name="token" value={token} />
      <Input name="password" type="password" label="New password" autoComplete="new-password" required hint="At least 8 characters." error={state.fieldErrors?.password} />
      <Input name="confirm" type="password" label="Confirm new password" autoComplete="new-password" required error={state.fieldErrors?.confirm} />
      <Submit>Change password</Submit>
    </form>
  );
}
