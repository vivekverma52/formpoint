import Link from "next/link";
import type { ReactNode } from "react";
import { CountUp } from "@/components/shadcn/motion";
import { cn } from "@/lib/utils";

/** Table look shared by every console list (wrap → table → th / td). */
export const table = {
  wrap: "overflow-x-auto rounded-2xl border border-border bg-card",
  table: "w-full border-collapse text-[13.5px]",
  th: "bg-muted/60 px-4 py-3 text-left text-[11px] font-semibold tracking-[0.08em] whitespace-nowrap text-muted-foreground uppercase",
  td: "border-t border-border px-4 py-3 align-middle text-foreground",
  row: "transition-colors hover:bg-muted/40",
};

type Tone = "blue" | "violet" | "green" | "amber" | "orange";
const TONES: Record<Tone, string> = {
  blue: "bg-[#2563eb]/12 text-primary",
  violet: "bg-[#7c3aed]/12 text-[#8b5cf6]",
  green: "bg-success/12 text-success",
  amber: "bg-warning/14 text-warning",
  orange: "bg-[#ff7a45]/12 text-[#ff7a45]",
};

/** Dashboard number tile: icon, big count (counts up), label; the whole tile links to its page. */
export function StatTile({ href, icon, tone = "blue", value, label, hint }: {
  href: string; icon: ReactNode; tone?: Tone; /** A count (animates), a short word, or null for "unknown". */ value: number | string | null; label: string; hint?: string;
}) {
  return (
    <Link href={href} className="group relative flex flex-col gap-3 overflow-hidden rounded-2xl border border-border bg-card p-5 transition-[border-color,box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-[0_12px_32px_-16px_rgb(37_99_235/0.45)]">
      <span className={cn("grid size-10 place-items-center rounded-xl [&_svg]:size-[18px]", TONES[tone])} aria-hidden>{icon}</span>
      <span className="text-[32px] leading-none font-bold tracking-[-0.03em] text-foreground tabular-nums">
        {value === null ? "—" : typeof value === "number" ? <CountUp value={value} /> : value}
      </span>
      <span className="flex items-center justify-between gap-2 text-sm font-medium text-muted-foreground">
        {label}
        <span aria-hidden className="translate-x-[-4px] opacity-0 transition-all group-hover:translate-x-0 group-hover:opacity-100">→</span>
      </span>
      {hint && <span className="-mt-2 text-xs text-faint">{hint}</span>}
    </Link>
  );
}

/** Empty or "not yet" state inside a card: icon, one line, optional detail and action. */
export function EmptyBlock({ icon, title, children, action, className }: {
  icon?: ReactNode; title: ReactNode; children?: ReactNode; action?: ReactNode; className?: string;
}) {
  return (
    <div className={cn("grid justify-items-center gap-2 rounded-2xl border border-dashed border-input bg-muted/30 px-6 py-10 text-center", className)}>
      {icon && <span className="mb-1 grid size-11 place-items-center rounded-full bg-card text-muted-foreground ring-1 ring-border [&_svg]:size-5" aria-hidden>{icon}</span>}
      <p className="m-0 text-[15px] font-semibold text-foreground">{title}</p>
      {children && <div className="max-w-[52ch] text-sm text-muted-foreground">{children}</div>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

/** Label/value grid for one record. */
export function FactGrid({ items, className }: { items: { label: string; value: ReactNode }[]; className?: string }) {
  return (
    <dl className={cn("m-0 grid gap-x-6 gap-y-4 sm:grid-cols-2 xl:grid-cols-3", className)}>
      {items.map((f) => (
        <div key={f.label} className="min-w-0">
          <dt className="text-xs font-medium text-muted-foreground">{f.label}</dt>
          <dd className="m-0 mt-0.5 text-[15px] font-medium [overflow-wrap:anywhere] text-foreground">{f.value}</dd>
        </div>
      ))}
    </dl>
  );
}
