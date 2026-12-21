"use client";
import type { ReactNode } from "react";
import { useFormStatus } from "react-dom";
import s from "./ops.module.css";

/** Submit button for a slower ops action: says it's working and blocks a second click until it's done. */
export function PendingButton({ children, pendingText }: { children: ReactNode; pendingText: string }) {
  const { pending } = useFormStatus();
  return <button type="submit" className={s.op} data-tone="primary" disabled={pending} aria-busy={pending || undefined}>{pending ? pendingText : children}</button>;
}
