import s from "./CalendarBackdrop.module.css";

const WEEKS = 5;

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
 * Decorative calendar behind the Forms section: a faint grid of day cells with huge, very light date numbers.
 * Purely visual (aria-hidden); the section's cards sit on top as frosted glass.
 */
export function CalendarBackdrop() {
  return (
    <div className={s.calendar} aria-hidden="true">
      {monthCells().map((c) => <span key={c.key} className={s.cell} data-in={c.inMonth}>{c.day}</span>)}
    </div>
  );
}
