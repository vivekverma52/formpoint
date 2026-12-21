"use client";

import { useEffect, useState, type ReactNode } from "react";
import { formBadge, formState, type FormWindow } from "@/lib/form-status";
import s from "./FormStatus.module.css";

/** The visitor's clock, moving once a minute; `initial` (or null) until the page has loaded. */
function useNow(initial: number | null) {
  const [now, setNow] = useState(initial);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    tick();
    const id = window.setInterval(tick, 60_000);
    return () => window.clearInterval(id);
  }, []);
  return now;
}

/**
 * Live status for a form's application window ("Open · 16 days left", "Closed"). Worked out in the browser after
 * load, because pages are cached and a status baked in at build time would go stale.
 */
export function FormStatus({ opens, closes, status, className }: FormWindow & { className?: string }) {
  const now = useNow(null);
  const badge = now === null ? null : formBadge({ opens, closes, status }, now);
  if (!badge) return null;
  return <span className={className ? `${s.status} ${className}` : s.status} data-tone={badge.tone}>{badge.text}</span>;
}

/** Shows its children (a "Fill the form" button) only while the form is open. `now` is the server's render time. */
export function WhenFormOpen({ opens, closes, status, now: initial, children }: FormWindow & { now: number; children: ReactNode }) {
  const now = useNow(initial) ?? initial;
  const st = formState({ opens, closes, status }, now);
  return st === "open" || st === "closing" ? <>{children}</> : null;
}
