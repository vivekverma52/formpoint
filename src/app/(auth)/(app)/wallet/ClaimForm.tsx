"use client";
import { CheckCircle2, Send } from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { useFormToast } from "@/components/ui";
import { Alert } from "@/components/shadcn/alert";
import { Button } from "@/components/shadcn/button";
import { Select } from "@/components/shadcn/field";
import type { FormState } from "@/app/(auth)/actions";
import { submitRewardClaimAction } from "./actions";

type Opt = { value: string; label: string; disabled?: boolean };

function Submit() {
  const { pending } = useFormStatus();
  return <Button variant="primary" type="submit" loading={pending}>{!pending && <Send aria-hidden />}Submit for review</Button>;
}

/** Claim reward points for a submitted government exam form, with the confirmation page as proof. */
export function ClaimForm({ exams, documents }: { exams: Opt[]; documents: Opt[] }) {
  const [state, action] = useActionState(submitRewardClaimAction, {} as FormState);
  // The thank-you panel below replaces the form and errors show inline, so only "fix the highlighted fields" is a toast.
  useFormToast(state, "Claim submitted. Points are added once it's approved.", { success: false, errors: false });
  const f = state.fieldErrors ?? {};
  if (state.done) {
    return (
      <motion.div initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} role="status"
        className="grid place-items-center gap-2 rounded-2xl border border-success/30 bg-success/8 px-6 py-8 text-center">
        <CheckCircle2 className="size-10 text-success" aria-hidden />
        <p className="m-0 font-semibold text-foreground">Thanks! Your claim is with our team.</p>
        <p className="m-0 text-sm text-muted-foreground">Points are added to your wallet once it&apos;s approved.</p>
      </motion.div>
    );
  }
  const usable = exams.filter((e) => !e.disabled);
  return (
    <form action={action} className="grid gap-4" noValidate>
      {state.error && <Alert tone="error">{state.error}</Alert>}
      {/* Exams without a cycle id from the API yet are listed but can't be picked. */}
      <Select name="examCycleId" label="Exam you applied for" defaultValue="" error={f.examCycleId}
        options={[{ value: "", label: "Choose an exam", disabled: true }, ...exams.map((e) => ({ value: e.value, label: `${e.label}${e.disabled ? " (not yet supported)" : ""}`, disabled: e.disabled }))]} />
      {documents.length ? (
        <Select name="documentId" label="Proof: your exam confirmation page" options={[{ value: "", label: "Choose a document" }, ...documents]} defaultValue="" error={f.documentId} />
      ) : (
        <Alert tone="info">First upload your exam&apos;s confirmation page under <Link href="/profile/documents" className="font-semibold text-primary underline-offset-4 hover:underline">Profile → Documents</Link> (type: &quot;Exam confirmation page&quot;).</Alert>
      )}
      {usable.length === 0 && <p className="m-0 text-[13px] text-muted-foreground">Claims open as soon as exams are enabled for rewards.</p>}
      <div className="flex justify-end border-t border-border pt-4">
        {documents.length > 0 && usable.length > 0 ? <Submit /> : <Button variant="primary" type="button" disabled><Send aria-hidden />Submit for review</Button>}
      </div>
    </form>
  );
}
