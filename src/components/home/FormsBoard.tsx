import Link from "next/link";
import { ApplyButton } from "@/components/shortlist/Apply";
import type { FormItem } from "@/lib/exams";
import s from "./FormsBoard.module.css";

/** A form counts as "closing soon" when its date is within this many days. */
export const CLOSING_SOON_DAYS = 45;

type GroupKey = "closing" | "upcoming" | "closed";

/**
 * Days left until the END of a form's date in IST; negative once it has passed.
 * (`daysUntil` in lib/format clamps at 0, so it can't tell "today" from "closed".)
 */
function daysLeft(iso: string, now: number) {
  return Math.ceil((new Date(`${iso}T23:59:59+05:30`).getTime() - now) / 864e5) - 1;
}

/** Splits forms by today's date: closing soon (next 45 days), upcoming (later), closed (past). */
export function groupDeadlines(deadlines: FormItem[], now = Date.now()) {
  const byDate = [...deadlines].sort((a, b) => a.date.localeCompare(b.date));
  const days = (d: FormItem) => daysLeft(d.date, now);
  return {
    closing: byDate.filter((d) => days(d) >= 0 && days(d) <= CLOSING_SOON_DAYS),
    upcoming: byDate.filter((d) => days(d) > CLOSING_SOON_DAYS),
    closed: byDate.filter((d) => days(d) < 0).reverse(), // most recently closed first
  };
}

const GROUPS: { key: GroupKey; title: string; empty: string }[] = [
  { key: "closing", title: "Closing soon", empty: "Nothing closes in the next 45 days." },
  { key: "upcoming", title: "Upcoming forms", empty: "No upcoming forms listed yet." },
  { key: "closed", title: "Closed forms", empty: "No recently closed forms." },
];

const day = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { day: "2-digit", timeZone: "UTC" });
const month = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { month: "short", timeZone: "UTC" }).toUpperCase();

/**
 * Three cards: closing soon, upcoming and closed forms. On the homepage each shows a few rows and a
 * "View all" link to its group on /forms. The /forms page uses layout="stack": one full-width card per group,
 * with its forms flowing into equal columns, so short and long groups never sit side by side at mismatched sizes.
 */
export function FormsBoard({ deadlines, limit, viewAll = true, layout = "columns" }: {
  deadlines: FormItem[];
  limit?: number;
  viewAll?: boolean;
  layout?: "columns" | "stack";
}) {
  const groups = groupDeadlines(deadlines);
  return (
    <div className={s.board} data-layout={layout}>
      {GROUPS.map((g) => {
        const all = groups[g.key];
        const rows = limit ? all.slice(0, limit) : all;
        return (
          <section key={g.key} id={viewAll ? undefined : g.key} className={s.card} data-group={g.key} aria-labelledby={`forms-${g.key}`}>
            <div className={s.head}>
              <h2 id={`forms-${g.key}`}>{g.title} <span className={s.count}>{all.length}</span></h2>
              {viewAll && <Link href={`/forms#${g.key}`} className={s.more}>View all</Link>}
            </div>
            {rows.length ? (
              <ul className={s.list}>
                {rows.map((d) => (
                  <li key={`${d.title}-${d.date}`} className={s.row}>
                    <time dateTime={d.date} className={s.date}><b>{day(d.date)}</b><span>{month(d.date)}</span></time>
                    <div className={s.what}>
                      <strong>{d.title}</strong>
                      <span>{d.by}</span>
                      {d.note && g.key !== "closed" && <span className={s.note}>{d.note}</span>}
                    </div>
                    {g.key === "closed"
                      ? <span className={s.closed}>Closed</span>
                      : d.href
                        // Live exam rows link to the official form (opens in a new tab); sample rows open the advisor dialog.
                        ? <a href={d.href} target="_blank" rel="noopener noreferrer" className={s.apply}>Apply</a>
                        : <ApplyButton variant="ghost" size="sm" className={s.apply}>Apply</ApplyButton>}
                  </li>
                ))}
              </ul>
            ) : (
              <p className={s.empty}>{g.empty}</p>
            )}
          </section>
        );
      })}
    </div>
  );
}
