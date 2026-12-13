"use client";
import { useEffect, useRef } from "react";
import { useToast } from "./Toast";

interface ResultState { done?: boolean; error?: string; fieldErrors?: Record<string, string> }

/**
 * Shows a toast for each new server-action result: success, a failure, or "fix the highlighted fields".
 * Runs once per result object (useActionState returns a new object per submission), never on first render.
 */
export function useFormToast(state: ResultState, success = "Saved.", opts: { errors?: boolean } = {}) {
  const toast = useToast();
  const seen = useRef(state);
  useEffect(() => {
    if (seen.current === state) return;
    seen.current = state;
    if (state.done) toast.success(success);
    else if (state.error && opts.errors !== false) toast.error(state.error, { title: "Couldn't save" });
    else if (state.fieldErrors && Object.keys(state.fieldErrors).length) {
      const n = Object.keys(state.fieldErrors).length;
      toast.show(n === 1 ? "Please fix the highlighted field." : `Please fix the ${n} highlighted fields.`, "amber", { title: "Check your details" });
    }
  }, [state, success, toast, opts.errors]);
}
