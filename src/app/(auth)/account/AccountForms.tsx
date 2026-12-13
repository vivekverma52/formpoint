"use client";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { Button, Input, Select, useFormToast } from "@/components/ui";
import type { AccountMe } from "@/lib/backend/types";
import type { FormState } from "../actions";
import { changeEmailAction, changePasswordAction, requestDeletionAction, resendVerificationAction, updateProfileAction } from "./actions";
import s from "./account.module.css";

const initial: FormState = {};

function Submit({ children, variant = "primary" }: { children: string; variant?: "primary" | "danger" | "outline" }) {
  const { pending } = useFormStatus();
  return <Button type="submit" variant={variant} loading={pending}>{children}</Button>;
}

function Status({ state, success }: { state: FormState; success: string }) {
  useFormToast(state, success);
  if (state.error) return <p className={s.alert} role="alert">{state.error}</p>;
  if (state.done) return <p className={s.success} role="status">{success}</p>;
  return null;
}

/** preferredLanguage values aren't enumerated in the API doc; these codes are our assumption (confirm with backend). */
const LANGUAGES = [{ value: "", label: "No preference" }, { value: "en", label: "English" }, { value: "hi", label: "हिन्दी (Hindi)" }];

const GENDER_LABEL: Record<string, string> = { MALE: "Male", FEMALE: "Female", OTHER: "Other" };
const dob = (iso: string | null) => (iso ? new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }) : null);

/** PUT /account/me accepts displayName, phone and preferredLanguage only; date of birth and gender are shown read-only. */
export function ProfileForm({ me }: { me: Partial<AccountMe> }) {
  const [state, action] = useActionState(updateProfileAction, initial);
  const f = state.fieldErrors ?? {};
  const fixed = [
    ["Date of birth", dob(me.dateOfBirth ?? null)],
    ["Gender", me.gender ? GENDER_LABEL[me.gender] ?? me.gender : null],
  ].filter(([, v]) => v) as [string, string][];
  return (
    <form action={action} className={s.form} noValidate>
      <Status state={state} success="Your details have been saved." />
      <Input name="displayName" label="Full name" autoComplete="name" required defaultValue={me.displayName ?? ""} error={f.displayName} />
      <div className={s.row}>
        <Input name="phone" type="tel" label="Mobile number" autoComplete="tel" inputMode="tel" placeholder="98765 43210" defaultValue={me.phone ?? ""} error={f.phone} />
        <Select name="preferredLanguage" label="Preferred language" options={LANGUAGES} defaultValue={me.preferredLanguage ?? ""} />
      </div>
      {fixed.length > 0 && (
        <dl className={s.fixed}>
          {fixed.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
        </dl>
      )}
      <div className={s.actions}><Submit>Save changes</Submit></div>
    </form>
  );
}

export function ResendVerification() {
  const [state, action] = useActionState(resendVerificationAction, initial);
  return (
    <form action={action} className={s.inlineAction}>
      <Submit variant="outline">Resend verification email</Submit>
      {state.done ? <span className={s.okText} role="status">Sent. Check your inbox.</span>
        : state.error ? <span className={s.errText} role="alert">{state.error}</span>
        : <span className={s.muted}>Verify your email so colleges and exam updates reach you.</span>}
    </form>
  );
}

export function ChangeEmailForm() {
  const [state, action] = useActionState(changeEmailAction, initial);
  const f = state.fieldErrors ?? {};
  return (
    <form action={action} className={s.form} noValidate>
      <Status state={state} success={`We've sent a confirmation link to ${state.values?.newEmail ?? "your new email"}. Your email changes once you open it.`} />
      <div className={s.row}>
        <Input name="newEmail" type="email" label="New email" autoComplete="email" inputMode="email" defaultValue={state.values?.newEmail} error={f.newEmail} />
        <Input name="currentPassword" type="password" label="Current password" autoComplete="current-password" error={f.currentPassword} />
      </div>
      <div className={s.actions}><Submit variant="outline">Change email</Submit></div>
    </form>
  );
}

export function ChangePasswordForm() {
  const [state, action] = useActionState(changePasswordAction, initial);
  const f = state.fieldErrors ?? {};
  return (
    <form action={action} className={s.form} noValidate>
      <Status state={state} success="Your password has been changed." />
      <Input name="currentPassword" type="password" label="Current password" autoComplete="current-password" error={f.currentPassword} />
      <div className={s.row}>
        <Input name="newPassword" type="password" label="New password" autoComplete="new-password" hint="At least 8 characters." error={f.newPassword} />
        <Input name="confirm" type="password" label="Confirm new password" autoComplete="new-password" error={f.confirm} />
      </div>
      <div className={s.actions}><Submit variant="outline">Change password</Submit></div>
    </form>
  );
}

export function DeleteAccountForm() {
  const [state, action] = useActionState(requestDeletionAction, initial);
  if (state.done) return <p className={s.success} role="status">We&apos;ve received your request. Our team will review it and email you when your account is deleted.</p>;
  return (
    <form action={action} className={s.form} noValidate>
      {state.error && <p className={s.alert} role="alert">{state.error}</p>}
      <Input name="reason" label="Why are you leaving? (optional)" maxLength={500} />
      <Input name="confirmText" label='Type "DELETE" to confirm' autoComplete="off" error={state.fieldErrors?.confirmText} />
      <div className={s.actions}><Submit variant="danger">Request account deletion</Submit></div>
    </form>
  );
}
