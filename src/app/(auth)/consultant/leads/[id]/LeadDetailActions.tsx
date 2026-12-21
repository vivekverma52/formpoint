"use client";
import { Check, PhoneCall, Send } from "lucide-react";
import { useActionState, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { Alert } from "@/components/shadcn/alert";
import { useFormToast } from "@/components/ui/useFormToast";
import { Button } from "@/components/shadcn/button";
import { Label, Select, controlClass } from "@/components/shadcn/field";
import { ADVANCEABLE_LEAD_STAGES, type LeadStage } from "@/lib/backend/types";
import { cn } from "@/lib/utils";
import type { FormState } from "../../../actions";
import { stageLabel } from "../../stages";
import { addNoteAction, markContactedAction, setStageAction } from "./actions";

const initial: FormState = {};

function Save({ children, icon }: { children: string; icon?: ReactNode }) {
  const { pending } = useFormStatus();
  return <Button type="submit" loading={pending}>{!pending && icon}{children}</Button>;
}

/** Errors inline only; success is a toast (useFormToast), so the two never repeat each other. */
function Status({ state }: { state: FormState }) {
  if (state.error) return <Alert tone="error">{state.error}</Alert>;
  if (state.fieldErrors?.body) return <Alert tone="error">{state.fieldErrors.body}</Alert>;
  return null;
}

function ContactedButton({ alreadyContacted }: { alreadyContacted: boolean }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="sm" variant={alreadyContacted ? "secondary" : "default"} disabled={alreadyContacted} loading={pending}
      className={cn(!alreadyContacted && "bg-success hover:shadow-success/25")}>
      {alreadyContacted ? <><Check aria-hidden /> Contacted</> : <>{!pending && <PhoneCall aria-hidden />} Mark contacted</>}
    </Button>
  );
}

export function MarkContactedForm({ id, alreadyContacted }: { id: string; alreadyContacted: boolean }) {
  return (
    <form action={markContactedAction}>
      <input type="hidden" name="id" value={id} />
      <ContactedButton alreadyContacted={alreadyContacted} />
    </form>
  );
}

export function AddNoteForm({ id }: { id: string }) {
  const [state, action] = useActionState(addNoteAction, initial);
  useFormToast(state, "Note saved.", { errors: false });
  return (
    <form action={action} className="grid gap-3">
      <input type="hidden" name="id" value={id} />
      <Status state={state} />
      <div className="grid gap-1.5">
        <Label htmlFor="new-note">New note</Label>
        <textarea id="new-note" name="body" required rows={4}
          placeholder="What did they say? What are they looking for? What's the next step?"
          className={cn(controlClass, "h-auto min-h-[104px] resize-y py-2.5")} />
      </div>
      <div className="flex justify-end"><Save icon={<Send aria-hidden />}>Save note</Save></div>
    </form>
  );
}

export function StageForm({ id, stage }: { id: string; stage: LeadStage | string }) {
  const [state, action] = useActionState(setStageAction, initial);
  useFormToast(state, "Stage updated.", { errors: false });
  const current = (ADVANCEABLE_LEAD_STAGES as readonly string[]).includes(stage) ? stage : ADVANCEABLE_LEAD_STAGES[0];
  return (
    <form action={action} className="grid gap-3">
      <input type="hidden" name="id" value={id} />
      <div className="flex flex-wrap items-end gap-3">
        <Select label="Move to stage" name="stage" defaultValue={current} className="min-w-[200px] flex-1 sm:max-w-[280px]"
          options={ADVANCEABLE_LEAD_STAGES.map((st) => ({ value: st, label: stageLabel(st) }))} />
        <Save>Update stage</Save>
      </div>
      {state.error && <Alert tone="error">{state.error}</Alert>}
    </form>
  );
}
