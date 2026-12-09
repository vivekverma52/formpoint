"use client";
import { useEffect, useState } from "react";
import { daysFrom, daysUntil, examStatus, examWhenLabel } from "@/lib/format";

/**
 * Day countdown that stays correct on ISR-cached pages: the server renders its
 * best value, then the client recomputes against the viewer's clock.
 */
export function DaysLeft({ date, serverDays }: { date: string; serverDays: number }) {
  const [days, setDays] = useState(serverDays);
  useEffect(() => setDays(daysUntil(date)), [date]);
  return <span suppressHydrationWarning>{days}</span>;
}

/** Exam timing pill text ("in 44 days", "Today", "Exam over"), rechecked against the viewer's clock. */
export function ExamWhen({ date, serverDays, className }: { date: string; serverDays: number; className?: string }) {
  const [days, setDays] = useState(serverDays);
  useEffect(() => setDays(daysFrom(date)), [date]);
  return <span className={className} data-status={examStatus(days)} suppressHydrationWarning>{examWhenLabel(days)}</span>;
}
