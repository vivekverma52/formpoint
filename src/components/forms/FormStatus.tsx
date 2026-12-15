"use client";

import { useEffect, useState } from "react";
import s from "./FormStatus.module.css";

type Status = { tone: "open" | "soon" | "closed"; text: string };

const DAY = 86_400_000;
/** Midnight IST of an ISO date, so "closes 2 Jan" stays open for the whole of 2 Jan in India. */
const istDay = (iso: string) => Date.parse(`${iso}T00:00:00+05:30`);

function statusFor(opens: string, closes: string, now: number): Status {
  const start = istDay(opens);
  const end = istDay(closes) + DAY;
  if (now < start) {
    const d = Math.ceil((start - now) / DAY);
    return { tone: "soon", text: d <= 1 ? "Opens tomorrow" : `Opens in ${d} days` };
  }
  if (now >= end) return { tone: "closed", text: "Closed" };
  const d = Math.ceil((end - now) / DAY);
  return { tone: "open", text: d <= 1 ? "Open · last day" : `Open · ${d} days left` };
}

/**
 * Live status for a form's application window. Worked out in the browser after load,
 * because the category pages are built once and a status baked in at build time would go stale.
 */
export function FormStatus({ opens, closes, className }: { opens: string; closes: string; className?: string }) {
  const [status, setStatus] = useState<Status | null>(null);
  useEffect(() => {
    const tick = () => setStatus(statusFor(opens, closes, Date.now()));
    tick();
    const id = window.setInterval(tick, 60_000);
    return () => window.clearInterval(id);
  }, [opens, closes]);
  if (!status) return null;
  return <span className={className ? `${s.status} ${className}` : s.status} data-tone={status.tone}>{status.text}</span>;
}
