"use client";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { Button } from "@/components/ui";
import { ADVANCEABLE_LEAD_STAGES, type LeadStage } from "@/lib/backend/types";
import type { FormState } from "../../../actions";
import { addNoteAction, markContactedAction, setStageAction } from "./actions";
import s from "../../consultant.module.css";

const initial: FormState = {};
const label = (v: string) => v.replace(/_/g, " ");

function Save({ children }: { children: string }) {
  const { pending } = useFormStatus();
  return <Button type="submit" variant="primary" loading={pending}>{children}</Button>;
}

function Status({ state, success }: { state: FormState; success: string }) {
  if (state.error) return <p className={s.alert} role="alert">{state.error}</p>;
  if (state.fieldErrors?.body) return <p className={s.alert} role="alert">{state.fieldErrors.body}</p>;
  if (state.done) return <p className={s.success} role="status">{success}</p>;
  return null;
}

export function MarkContactedForm({ id, alreadyContacted }: { id: string; alreadyContacted: boolean }) {
  return (
    <form action={markContactedAction}>
      <input type="hidden" name="id" value={id} />
      <Button type="submit" variant={alreadyContacted ? "outline" : "success"} disabled={alreadyContacted}>
        {alreadyContacted ? "Already contacted" : "Mark contacted"}
      </Button>
    </form>
  );
}

export function AddNoteForm({ id }: { id: string }) {
  const [state, action] = useActionState(addNoteAction, initial);
  return (
    <form action={action} className={s.form}>
      <input type="hidden" name="id" value={id} />
      <Status state={state} success="Note saved." />
      <textarea
        name="body"
        className={s.textarea}
        placeholder="What did they say? What are they looking for? What's the next step?"
        aria-label="New note"
        required
      />
      <div className={s.actions}><Save>Save note</Save></div>
    </form>
  );
}

export function StageForm({ id, stage }: { id: string; stage: LeadStage | string }) {
  const [state, action] = useActionState(setStageAction, initial);
  const current = (ADVANCEABLE_LEAD_STAGES as readonly string[]).includes(stage) ? stage : ADVANCEABLE_LEAD_STAGES[0];
  return (
    <form action={action} className={s.stageRow}>
      <input type="hidden" name="id" value={id} />
      <label htmlFor="stage-select" className={s.muted}>Advance stage</label>
      <select id="stage-select" name="stage" className={s.select} defaultValue={current}>
        {ADVANCEABLE_LEAD_STAGES.map((st) => <option key={st} value={st}>{label(st)}</option>)}
      </select>
      <Save>Update stage</Save>
      {state.error && <p className={s.alert} role="alert">{state.error}</p>}
      {state.done && <p className={s.success} role="status">Stage updated.</p>}
    </form>
  );
}
