"use client";
import Link from "next/link";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { Button, Select, useFormToast } from "@/components/ui";
import type { FormState } from "../actions";
import { submitRewardClaimAction } from "./actions";
import s from "./wallet.module.css";

type Opt = { value: string; label: string; disabled?: boolean };

function Submit() {
  const { pending } = useFormStatus();
  return <Button type="submit" variant="primary" loading={pending}>Submit for review</Button>;
}

/** Claim reward points for a submitted government exam form, with the confirmation page as proof. */
export function ClaimForm({ exams, documents }: { exams: Opt[]; documents: Opt[] }) {
  const [state, action] = useActionState(submitRewardClaimAction, {} as FormState);
  useFormToast(state, "Claim submitted. Points are added once it's approved.");
  const f = state.fieldErrors ?? {};
  if (state.done) return <p className={s.success} role="status">Thanks! Your claim is with our team. Points are added to your wallet once it&apos;s approved.</p>;
  const usable = exams.filter((e) => !e.disabled);
  return (
    <form action={action} className={s.form} noValidate>
      {state.error && <p className={s.alert} role="alert">{state.error}</p>}
      {/* Native select so individual exams can be disabled (those without a cycle id from the API yet). */}
      <label className={s.label}>Exam you applied for
        <select name="examCycleId" defaultValue="" aria-invalid={f.examCycleId ? true : undefined} className={s.select}>
          <option value="" disabled>Choose an exam</option>
          {exams.map((e) => <option key={`${e.value}-${e.label}`} value={e.value} disabled={e.disabled}>{e.label}{e.disabled ? " (not yet supported)" : ""}</option>)}
        </select>
        {f.examCycleId && <span className={s.fieldError} role="alert">{f.examCycleId}</span>}
      </label>
      {documents.length ? (
        <Select name="documentId" label="Proof: your exam confirmation page" options={[{ value: "", label: "Choose a document" }, ...documents]} defaultValue="" error={f.documentId} />
      ) : (
        <p className={s.muted}>First upload your exam&apos;s confirmation page under <Link href="/profile/documents" className={s.link}>Profile → Documents</Link> (type: &quot;Exam confirmation page&quot;).</p>
      )}
      {usable.length === 0 && <p className={s.muted}>Claims open as soon as exams are enabled for rewards.</p>}
      <div className={s.actions}>{documents.length > 0 && usable.length > 0 ? <Submit /> : <Button type="button" variant="primary" disabled>Submit for review</Button>}</div>
    </form>
  );
}
