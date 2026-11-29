"use client";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { Button, Input } from "@/components/ui";
import { claimCollegeAction, type ClaimState } from "./actions";
import s from "./directory.module.css";

function Submit() {
  const { pending } = useFormStatus();
  return <Button type="submit" variant="primary" fullWidth loading={pending}>Submit claim</Button>;
}

/**
 * "Claim this college" for staff of an institution. Public (no account needed): sends the claimant's details
 * to the admin review queue. Collapsed by default so the sidebar stays short.
 */
export function ClaimButton({ id }: { id: string }) {
  const [state, action] = useActionState(claimCollegeAction, {} as ClaimState);
  if (state.done) return <p className={s.claimOk} role="status">Thanks! Your claim is with our team. We&apos;ll contact you to verify that you represent this college.</p>;
  const f = state.fieldErrors ?? {};
  const v = state.values ?? {};
  const open = Boolean(state.error || state.fieldErrors);
  return (
    <details className={s.claim} open={open || undefined}>
      <summary>Claim this college</summary>
      <form action={action} className={s.claimForm} noValidate>
        <input type="hidden" name="id" value={id} />
        {state.error && <p className={s.claimErr} role="alert">{state.error}</p>}
        <Input name="claimantName" label="Your full name" autoComplete="name" defaultValue={v.claimantName} error={f.claimantName} />
        <Input name="claimantEmail" type="email" label="Official email" autoComplete="email" inputMode="email" hint="Ideally on the college's own domain." defaultValue={v.claimantEmail} error={f.claimantEmail} />
        <Input name="claimantPhone" type="tel" label="Mobile number" autoComplete="tel" inputMode="tel" placeholder="98765 43210" defaultValue={v.claimantPhone} error={f.claimantPhone} />
        <Input name="roleAtInstitution" label="Your role at the college" placeholder="e.g. Admissions officer" defaultValue={v.roleAtInstitution} error={f.roleAtInstitution} />
        <Input name="message" label="Anything we should know? (optional)" maxLength={1000} defaultValue={v.message} />
        <Submit />
      </form>
    </details>
  );
}
