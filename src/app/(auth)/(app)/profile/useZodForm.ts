"use client";
import { startTransition, useEffect, useRef, useState, type ChangeEvent, type FocusEvent, type FormEvent } from "react";
import type { z } from "zod";
import { useToast } from "@/components/ui";
import { parseForm, type FieldErrors } from "@/lib/validation/profile";
import type { FormState } from "@/app/(auth)/actions";

type Field = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;
const isField = (el: Element): el is Field =>
  el instanceof HTMLInputElement || el instanceof HTMLSelectElement || el instanceof HTMLTextAreaElement;

/**
 * Runs a profile form's Zod schema in the browser, the same one its server action runs.
 *
 * - Submit: validates everything. If anything fails, nothing is sent; the errors show inline, a toast says how
 *   many fields need fixing, and the first invalid field gets focus. If it passes, the server action is
 *   dispatched by hand, so React never resets the form and a server-side error can't wipe what was typed.
 * - While typing: every message on show is re-checked on each change, so it goes as soon as it's fixed (fixing
 *   the maximum marks also clears a percentage that didn't match them). No new messages appear while typing.
 * - Leaving a field: it's checked only if something was typed, so tabbing through empty fields doesn't nag.
 *
 * Without JavaScript the form still posts to its server action, which validates on its own.
 */
export function useZodForm(schema: z.ZodType, state: FormState, dispatch: (fd: FormData) => void, opts: { resetOnDone?: boolean } = {}) {
  const ref = useRef<HTMLFormElement>(null);
  const toast = useToast();
  const [errors, setErrors] = useState<FieldErrors>({});
  const { resetOnDone = false } = opts;

  // A server answer replaces the client's view: its field errors, or none after a save.
  useEffect(() => {
    setErrors(state.fieldErrors ?? {});
    if (state.done && resetOnDone) ref.current?.reset();
  }, [state, resetOnDone]);

  const check = (form: HTMLFormElement) => parseForm(schema, new FormData(form));
  /** Re-checks the whole form (cross-field rules included), but only updates messages already on show, plus `also`. */
  const recheck = (form: HTMLFormElement, also?: string) => {
    const r = check(form);
    const now: FieldErrors = r.ok ? {} : r.fieldErrors;
    setErrors((prev) => {
      const next: FieldErrors = {};
      for (const k of Object.keys(prev)) if (now[k]) next[k] = now[k];
      if (also && now[also]) next[also] = now[also];
      const same = Object.keys(next).length === Object.keys(prev).length && Object.keys(next).every((k) => next[k] === prev[k]);
      return same ? prev : next;
    });
  };

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const r = check(form);
    if (r.ok) {
      setErrors({});
      // With the button that was pressed, as a native post sends it (a form can have more than one submit button).
      const submitter = (e.nativeEvent as SubmitEvent).submitter;
      startTransition(() => dispatch(new FormData(form, submitter)));
      return;
    }
    setErrors(r.fieldErrors);
    const n = Object.keys(r.fieldErrors).length;
    toast.show(n === 1 ? "Please fix the highlighted field." : `Please fix the ${n} highlighted fields.`, "amber", { title: "Check your details" });
    // Focus (and scroll to) the first invalid field in page order.
    const first = Array.from(form.elements).find((el) => isField(el) && el.name in r.fieldErrors && el.type !== "hidden" && !el.disabled);
    (first as Field | undefined)?.focus();
  };

  const onBlur = (e: FocusEvent<HTMLFormElement>) => {
    const el = e.target;
    if (!isField(el) || !el.name || el.type === "checkbox") return;
    if (!el.value.trim() && !errors[el.name]) return;
    recheck(e.currentTarget, el.name);
  };

  const onChange = (e: ChangeEvent<HTMLFormElement>) => {
    if (Object.keys(errors).length) recheck(e.currentTarget);
  };

  return { errors, form: { ref, onSubmit, onBlur, onChange } };
}
