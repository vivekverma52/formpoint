"use client";
import { KeyRound, Mail, Save, Send, Trash2 } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useActionState, useEffect, useRef, useState, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { useFormToast } from "@/components/ui";
import { Alert } from "@/components/shadcn/alert";
import { Button, type ButtonProps } from "@/components/shadcn/button";
import { Input, Select } from "@/components/shadcn/field";
import type { AccountMe } from "@/lib/backend/types";
import type { FormState } from "@/app/(auth)/actions";
import { changeEmailAction, changePasswordAction, requestDeletionAction, resendVerificationAction, updateProfileAction } from "./actions";

const initial: FormState = {};

function Submit({ children, variant = "primary", icon, className }: { children: string; variant?: ButtonProps["variant"]; icon?: React.ReactNode; className?: string }) {
  const { pending } = useFormStatus();
  return <Button type="submit" variant={variant} loading={pending} className={className}>{!pending && icon}{children}</Button>;
}

/** Success is announced by a toast only; an error shows inline above the form (and stays until the next try). */
function Status({ state, success }: { state: FormState; success: string }) {
  useFormToast(state, success, { errors: false });
  return (
    <AnimatePresence initial={false}>
      {state.error && (
        <motion.div key="e" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}>
          <Alert tone="error">{state.error}</Alert>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

const footer = "flex flex-wrap items-center justify-end gap-3 border-t border-border pt-4";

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
    <form action={action} className="grid gap-4" noValidate>
      <Status state={state} success="Your details have been saved." />
      <Input name="displayName" label="Full name" autoComplete="name" required defaultValue={me.displayName ?? ""} error={f.displayName} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Input name="phone" type="tel" label="Mobile number" autoComplete="tel" inputMode="tel" placeholder="98765 43210" defaultValue={me.phone ?? ""} error={f.phone} />
        <Select name="preferredLanguage" label="Preferred language" options={LANGUAGES} defaultValue={me.preferredLanguage ?? ""} />
      </div>
      {fixed.length > 0 && (
        <dl className="m-0 grid gap-2 sm:grid-cols-2">
          {fixed.map(([k, v]) => (
            <div key={k} className="rounded-xl bg-muted px-4 py-2.5">
              <dt className="text-[12px] font-medium text-muted-foreground">{k}</dt>
              <dd className="m-0 text-sm font-semibold text-foreground">{v}</dd>
            </div>
          ))}
        </dl>
      )}
      <div className={footer}><Submit icon={<Save aria-hidden />}>Save changes</Submit></div>
    </form>
  );
}

export function ResendVerification() {
  const [state, action] = useActionState(resendVerificationAction, initial);
  return (
    <form action={action} className="flex flex-wrap items-center gap-3 rounded-xl border border-warning/30 bg-warning/8 p-3.5">
      <span className="flex-1 text-sm">
        {state.done ? <span className="font-medium text-success" role="status">Sent. Check your inbox.</span>
          : state.error ? <span className="font-medium text-destructive" role="alert">{state.error}</span>
          : <span className="text-soft">Verify your email so colleges and exam updates reach you.</span>}
      </span>
      <Submit variant="secondary" icon={<Send aria-hidden />}>Resend verification email</Submit>
    </form>
  );
}

/**
 * Change-email and change-password stay closed behind a button until asked for. Shown open, the browser autofilled
 * them on every visit (current email in "New email", the saved password in "Current password"), which looked like
 * a change in progress. They close again after a successful change; Cancel closes without saving.
 */
function Reveal({ open, onOpen, label, icon, children }: { open: boolean; onOpen: () => void; label: string; icon: ReactNode; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const wasOpen = useRef(open);
  // Keyboard focus follows the change: into the first box on open, back to the button on Cancel or after saving.
  useEffect(() => {
    if (open !== wasOpen.current) {
      box.current?.querySelector<HTMLElement>(open ? "input:not([type=hidden]):not([disabled])" : "button")?.focus();
      wasOpen.current = open;
    }
  }, [open]);
  return (
    <div ref={box}>
      {open ? children : <div className="flex justify-end"><Button type="button" variant="secondary" onClick={onOpen}>{icon}{label}</Button></div>}
    </div>
  );
}

export function ChangeEmailForm() {
  const [state, action] = useActionState(changeEmailAction, initial);
  const [open, setOpen] = useState(false);
  useEffect(() => { if (state.done) setOpen(false); }, [state]);
  const f = state.fieldErrors ?? {};
  return (
    <div className="grid gap-4">
      <Status state={state} success={`We've sent a confirmation link to ${state.values?.newEmail ?? "your new email"}. Your email changes once you open it.`} />
      <Reveal open={open} onOpen={() => setOpen(true)} label="Change email" icon={<Mail aria-hidden />}>
        <form action={action} className="grid gap-4" noValidate>
          <div className="grid gap-4 sm:grid-cols-2">
            <Input name="newEmail" type="email" label="New email" autoComplete="off" inputMode="email" defaultValue={state.values?.newEmail} error={f.newEmail} />
            <Input name="currentPassword" type="password" label="Current password" autoComplete="current-password" error={f.currentPassword} />
          </div>
          <div className={footer}>
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
            <Submit variant="secondary" icon={<Mail aria-hidden />}>Change email</Submit>
          </div>
        </form>
      </Reveal>
    </div>
  );
}

export function ChangePasswordForm() {
  const [state, action] = useActionState(changePasswordAction, initial);
  const [open, setOpen] = useState(false);
  useEffect(() => { if (state.done) setOpen(false); }, [state]);
  const f = state.fieldErrors ?? {};
  return (
    <div className="grid gap-4">
      <Status state={state} success="Your password has been changed." />
      <Reveal open={open} onOpen={() => setOpen(true)} label="Change password" icon={<KeyRound aria-hidden />}>
        <form action={action} className="grid gap-4" noValidate>
          <Input name="currentPassword" type="password" label="Current password" autoComplete="current-password" error={f.currentPassword} className="sm:max-w-[calc(50%-8px)]" />
          <div className="grid gap-4 sm:grid-cols-2">
            <Input name="newPassword" type="password" label="New password" autoComplete="new-password" hint="At least 8 characters." error={f.newPassword} />
            <Input name="confirm" type="password" label="Confirm new password" autoComplete="new-password" error={f.confirm} />
          </div>
          <div className={footer}>
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
            <Submit variant="secondary" icon={<KeyRound aria-hidden />}>Change password</Submit>
          </div>
        </form>
      </Reveal>
    </div>
  );
}

export function DeleteAccountForm() {
  const [state, action] = useActionState(requestDeletionAction, initial);
  if (state.done) return <Alert tone="success">We&apos;ve received your request. Our team will review it and email you when your account is deleted.</Alert>;
  return (
    <form action={action} className="grid gap-4" noValidate>
      {state.error && <Alert tone="error">{state.error}</Alert>}
      <div className="grid gap-4 sm:grid-cols-2">
        <Input name="reason" label="Why are you leaving? (optional)" maxLength={500} />
        <Input name="confirmText" label='Type "DELETE" to confirm' autoComplete="off" error={state.fieldErrors?.confirmText} />
      </div>
      <div className="flex justify-end"><Submit variant="secondary" className="border-destructive/40 text-destructive hover:border-destructive hover:bg-destructive/8" icon={<Trash2 aria-hidden />}>Request account deletion</Submit></div>
    </form>
  );
}
