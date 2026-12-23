"use client";
import type { CSSProperties, ReactNode } from "react";
import Link from "next/link";
import { useLiveForms } from "@/components/forms/LiveForms";
import { cx } from "@/lib/cx";
import { ApplyButton } from "@/components/shortlist/Apply";
import { CLOSING_SOON_DAYS, dateTile, formLine, keyDate, type FormItem, type FormState } from "@/lib/form-status";
import { RevealOnScroll } from "./RevealOnScroll";
import s from "./FormsBoard.module.css";

const GROUPS: { key: FormState; title: string; empty: string }[] = [
  { key: "closing", title: "Closing soon", empty: `Nothing closes in the next ${CLOSING_SOON_DAYS} days.` },
  { key: "open", title: "Open now", empty: "No other forms are open right now." },
  { key: "upcoming", title: "Upcoming", empty: "No upcoming forms listed yet." },
  { key: "closed", title: "Closed", empty: "No closed forms." },
];

/** Rows that fit in a homepage card; only a longer list scrolls. */
const FIT = 4;

/**
 * Four cards: closing soon, open now, upcoming and closed. Needs a <LiveFormsProvider>, which moves forms between
 * the cards as dates pass or change. On the homepage each shows a few rows and a "View all" link to its group on
 * /forms. The /forms page uses layout="stack": one full-width card per group, with its forms flowing into equal
 * columns, so short and long groups never sit side by side at mismatched sizes.
 *
 * `mergeClosing` drops the "Closing soon" card and lists those forms at the top of "Open now" instead (both are
 * sorted by closing date, so the order holds), for three cards. Each row still says how many days are left.
 */
export function FormsBoard({ limit, viewAll = true, layout = "columns", mergeClosing = false }: {
  limit?: number;
  viewAll?: boolean;
  layout?: "columns" | "stack";
  mergeClosing?: boolean;
}) {
  const live = useLiveForms();
  const { now } = live;
  const groups = mergeClosing ? { ...live.groups, open: [...live.groups.closing, ...live.groups.open] } : live.groups;
  const shown = mergeClosing
    ? GROUPS.filter((g) => g.key !== "closing").map((g) => (g.key === "open" ? { ...g, empty: "No forms are open right now." } : g))
    : GROUPS;
  // Only the homepage columns animate in; the full /forms page stays still.
  const Board = layout === "columns" ? RevealOnScroll : StaticBoard;
  return (
    <Board className={cx(s.board, mergeClosing && s.three)} layout={layout}>
      {shown.map((g) => {
        const all = groups[g.key];
        const rows = limit ? all.slice(0, limit) : all;
        const loop = layout === "columns" && rows.length > FIT;
        return (
          <section key={g.key} id={viewAll ? undefined : g.key} className={s.card} data-group={g.key} aria-labelledby={`forms-${g.key}`}>
            <div className={s.head}>
              <h2 id={`forms-${g.key}`}>{g.title} <span className={s.count}>{all.length}</span></h2>
              {viewAll && <Link href={`/forms#${g.key}`} className={s.more}>View all</Link>}
            </div>
            {rows.length ? (
              loop ? (
                <div className={s.window}>
                  <div className={s.loop} style={{ "--n": rows.length } as CSSProperties}>
                    <Rows rows={rows} group={g.key} now={now} />
                    <Rows rows={rows} group={g.key} now={now} copy />
                  </div>
                </div>
              ) : <Rows rows={rows} group={g.key} now={now} />
            ) : (
              <p className={s.empty}>{g.empty}</p>
            )}
          </section>
        );
      })}
    </Board>
  );
}

function StaticBoard({ className, layout, children }: { className?: string; layout?: string; children: ReactNode }) {
  return <div className={className} data-layout={layout}>{children}</div>;
}

/** `copy` is the second, looping run of the same rows: clickable with a mouse, skipped by keyboard and screen readers. */
function Rows({ rows, group, now, copy = false }: { rows: FormItem[]; group: FormState; now: number; copy?: boolean }) {
  const tabIndex = copy ? -1 : undefined;
  const action = group === "upcoming" ? "Visit" : "Apply";
  return (
    <ul className={s.list} aria-hidden={copy || undefined}>
      {rows.map((d) => {
        const at = keyDate(d, now);
        const tile = at === null ? null : dateTile(at);
        return (
          <li key={d.code} className={s.row}>
            {tile
              ? <time dateTime={tile.iso} className={s.date}><b>{tile.day}</b><span>{tile.month}</span></time>
              : <span className={s.date} aria-hidden><b>TBA</b></span>}
            <div className={s.what}>
              <strong>{d.name}</strong>
              <span className={s.when}>{formLine(d, now)}</span>
              <span title={d.by}>{d.by}</span>
              {d.note && group !== "closed" && <span className={s.note}>{d.note}</span>}
            </div>
            {group === "closed"
              ? <span className={s.closed}>Closed</span>
              : d.href
                ? <a href={d.href} target="_blank" rel="noopener noreferrer" className={s.apply} tabIndex={tabIndex}
                    aria-label={group === "upcoming" ? `${d.name} official site (opens in a new tab)` : `Apply for ${d.name} on the official site (opens in a new tab)`}>{action}</a>
                : <ApplyButton variant="ghost" size="sm" className={s.apply} tabIndex={tabIndex}>Get help</ApplyButton>}
          </li>
        );
      })}
    </ul>
  );
}
