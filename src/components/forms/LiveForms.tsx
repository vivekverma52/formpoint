"use client";
import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { groupForms, type FormItem, type FormsSnapshot, type FormState } from "@/lib/form-status";

const MINUTE = 60_000;
/** Older than this and the page stops calling itself live. */
const STALE_MS = 3 * MINUTE;

interface LiveForms {
  groups: Record<FormState, FormItem[]>;
  now: number;
  /** false once the data is more than a few minutes old (backend or network down). */
  live: boolean;
  /** Badge text: "Live updates", or how old the data is. */
  label: string;
}

const Ctx = createContext<LiveForms | null>(null);

export function useLiveForms(): LiveForms {
  const v = useContext(Ctx);
  if (!v) throw new Error("useLiveForms needs a <LiveFormsProvider>");
  return v;
}

/**
 * Keeps every forms board and counter inside it current:
 *  - the clock moves once a minute, on the minute, so a form changes column the minute it opens or closes;
 *  - the data is re-read once a minute (and on returning to the tab), so a date edited in the backend appears
 *    without a refresh. A hidden tab doesn't ask.
 * The first render uses the server's data and clock, so it matches the HTML and works without JavaScript.
 * If a read fails, the last known forms stay on screen.
 */
export function LiveFormsProvider({ initial, children }: { initial: FormsSnapshot; children: ReactNode }) {
  const [snap, setSnap] = useState(initial);
  const [now, setNow] = useState(initial.now);
  /** Whether the browser has tried a read yet: before that, a cached page's age isn't a sign of trouble. */
  const [tried, setTried] = useState(false);
  /** Server clock minus device clock, so a phone with the wrong time still sorts forms correctly. */
  const skew = useRef(0);

  useEffect(() => {
    let alive = true, busy = false, lastTry = 0;
    let tick: number | undefined;
    const clock = () => Date.now() + skew.current;

    const read = async () => {
      if (busy) return;
      busy = true;
      lastTry = Date.now();
      try {
        const r = await fetch("/api/forms", { cache: "no-store", signal: AbortSignal.timeout(20_000) });
        if (!r.ok) throw new Error(String(r.status));
        const next = (await r.json()) as FormsSnapshot;
        if (!alive) return;
        skew.current = next.now - Date.now();
        // asOf null: the backend hasn't answered yet, so what's on screen is at least as good.
        if (next.asOf !== null) setSnap(next);
      } catch {
        // Offline or down: keep what's on screen; the badge shows its age.
      } finally {
        busy = false;
        if (alive) { setTried(true); setNow(clock()); }
      }
    };
    const schedule = () => {
      tick = window.setTimeout(() => { setNow(clock()); schedule(); }, MINUTE - (clock() % MINUTE) + 20);
    };
    const onVisible = () => {
      if (document.hidden) return;
      setNow(clock());
      if (Date.now() - lastTry > MINUTE / 2) void read();
    };

    setNow(clock());
    schedule();
    void read();
    const poll = window.setInterval(() => { if (!document.hidden) void read(); }, MINUTE);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      alive = false;
      window.clearTimeout(tick);
      window.clearInterval(poll);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  const value = useMemo<LiveForms>(() => {
    const age = snap.asOf === null ? Infinity : now - snap.asOf;
    const live = !tried || age < STALE_MS;
    const mins = Math.floor(age / MINUTE);
    const label = live ? "Live updates" : !Number.isFinite(age) ? "Saved dates" : mins < 60 ? `Updated ${mins} min ago` : `Updated ${Math.floor(mins / 60)} h ago`;
    return { groups: groupForms(snap.items, now), now, live, label };
  }, [snap, now, tried]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
