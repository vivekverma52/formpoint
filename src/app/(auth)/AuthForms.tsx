"use client";
import Link from "next/link";
import { useActionState, useEffect } from "react";
import { useFormStatus } from "react-dom";
import { Button, Input, Select } from "@/components/ui";
import { forgotPasswordAction, loginAction, registerAction, resetPasswordAction, type FormState } from "./actions";
import s from "./auth.module.css";

const initial: FormState = {};

function Submit({ children }: { children: string }) {
  const { pending } = useFormStatus();
  return <Button type="submit" variant="primary" size="lg" fullWidth loading={pending}>{children}</Button>;
}

/** Popup mode (header Login modal): switch tabs instead of navigating, and close the popup on success. */
export interface ModalMode { onSwitch: () => void; onDone: () => void; onNavigate?: () => void }

function useDone(state: FormState, modal?: ModalMode) {
  useEffect(() => { if (state.done) modal?.onDone(); }, [state.done, modal]);
}

function FormError({ state }: { state: FormState }) {
  return state.error ? <p className={s.alert} role="alert">{state.error}</p> : null;
}

/**
 * Full-page redirect into Google's consent screen (auth-service's
 * /auth/google/login), so this is a plain <a>, not the Button component --
 * Button treats any absolute http(s) href as "external" and forces
 * target="_blank", which would break this flow (it has to navigate the
 * current tab, then come back to /auth/google/callback on this same site).
 */
function GoogleButton() {
  const base = process.env.NEXT_PUBLIC_AUTH_API_URL;
  if (!base) return null;
  return (
    <a href={`${base}/auth/google/login?from=web`} className={s.google}>
      <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden focusable="false">
        <path fill="#4285F4" d="M17.64 9.2c0-.64-.06-1.25-.16-1.84H9v3.48h4.84a4.14 4.14 0 0 1-1.8 2.72v2.26h2.92c1.7-1.57 2.68-3.88 2.68-6.62z" />
        <path fill="#34A853" d="M9 18c2.43 0 4.47-.8 5.96-2.18l-2.92-2.26c-.81.54-1.84.86-3.04.86-2.34 0-4.32-1.58-5.03-3.7H.98v2.33A9 9 0 0 0 9 18z" />
        <path fill="#FBBC05" d="M3.97 10.72A5.4 5.4 0 0 1 3.68 9c0-.6.1-1.18.29-1.72V4.95H.98A9 9 0 0 0 0 9c0 1.45.35 2.83.98 4.05l2.99-2.33z" />
        <path fill="#EA4335" d="M9 3.58c1.32 0 2.51.46 3.44 1.35l2.59-2.59C13.46.89 11.43 0 9 0A9 9 0 0 0 .98 4.95l2.99 2.33C4.68 5.16 6.66 3.58 9 3.58z" />
      </svg>
      Continue with Google
    </a>
  );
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
      <Input name="email" type="email" label="Email" autoComplete="email" inputMode="email" required defaultValue={state.values?.email} error={f.email} />
      <Input name="password" type="password" label="Password" autoComplete="current-password" required error={f.password} />
      <div className={s.rowEnd}><Link href="/forgot-password" className={s.link} onClick={modal?.onNavigate}>Forgot password?</Link></div>
      <Submit>Sign in</Submit>
      <div className={s.divider}>or</div>
      <GoogleButton />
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
      <Input name="displayName" label="Full name" autoComplete="name" required defaultValue={v.displayName} error={f.displayName} />
      <Input name="email" type="email" label="Email" autoComplete="email" inputMode="email" required defaultValue={v.email} error={f.email} />
      <div className={s.row}>
        <Input name="phone" type="tel" label="Mobile number (optional)" autoComplete="tel" inputMode="tel" placeholder="98765 43210" defaultValue={v.phone} error={f.phone} />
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
      <Submit>Create account</Submit>
      <div className={s.divider}>or</div>
      <GoogleButton />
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
        <Button href="/login" variant="outline" size="lg" fullWidth>Back to sign in</Button>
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
