import type { CSSProperties } from "react";
import s from "./CalendarBackdrop.module.css";

const WEEKS = 5;
/** Random dates each cell rolls through before landing back on its own. */
const SPINS = 5;

/** Dates for a 5-week month view starting on the Monday on/before the 1st of the current month (IST). */
function monthCells(now = new Date()) {
  const ist = new Date(now.toLocaleString("en-US", { timeZone: "Asia/Kolkata" }));
  const first = new Date(ist.getFullYear(), ist.getMonth(), 1);
  const back = (first.getDay() + 6) % 7; // days since Monday
  const start = new Date(first);
  start.setDate(first.getDate() - back);
  return Array.from({ length: WEEKS * 7 }, (_, i) => {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    return { key: i, day: String(d.getDate()).padStart(2, "0"), inMonth: d.getMonth() === ist.getMonth() };
  });
}

/**
 * A cell's reel: its own date, a few other dates (fixed per cell, so every render matches), then its own date
 * again. Rolling from the first to the last and jumping back is seamless, since both show the same date.
 */
function reel(i: number, day: string) {
  const out = [day];
  let h = (i + 1) * 7919;
  for (let k = 0; k < SPINS; k++) {
    h = (h * 16807) % 2147483647; // Park–Miller: stable pseudo-random per cell
    out.push(String(1 + (h % 31)).padStart(2, "0"));
  }
  out.push(day);
  return out;
}

/**
 * Decorative calendar behind the Forms section: a faint grid of day cells with huge, very light date numbers
 * that now and then shuffle like a slot machine (each cell on its own timing) and land back on their date.
 * Purely visual (aria-hidden); the section's cards sit on top. Pure CSS motion, off under reduced motion.
 */
export function CalendarBackdrop() {
  return (
    <div className={s.calendar} aria-hidden="true">
      {monthCells().map((c) => (
        <span
          key={c.key}
          className={s.cell}
          data-in={c.inMonth}
          // Spread the rolls out: each cell starts at a different moment and loops at a slightly different pace.
          style={{ "--d": `${((c.key * 37) % 80) / 10}s`, "--t": `${7 + (c.key % 4)}s` } as CSSProperties}
        >
          <span className={s.win}>
            <span className={s.reel}>
              {reel(c.key, c.day).map((n, k) => <span key={k}>{n}</span>)}
            </span>
          </span>
        </span>
      ))}
    </div>
  );
}
