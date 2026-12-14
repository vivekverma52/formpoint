import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export function Card({ className, ...props }: HTMLAttributes<HTMLElement> & { as?: never }) {
  return <section className={cn("rounded-2xl border border-border bg-card text-card-foreground shadow-[0_1px_2px_rgb(0_0_0/0.04),0_8px_24px_-12px_rgb(0_0_0/0.18)]", className)} {...props} />;
}

export function CardHeader({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("flex items-start gap-3.5 p-5 pb-0 sm:p-6 sm:pb-0", className)} {...props} />;
}

export function CardTitle({ className, ...props }: HTMLAttributes<HTMLHeadingElement>) {
  return <h2 className={cn("m-0 text-[17px] font-semibold leading-snug tracking-tight text-foreground", className)} {...props} />;
}

export function CardDescription({ className, ...props }: HTMLAttributes<HTMLParagraphElement>) {
  return <p className={cn("mt-1 text-sm leading-relaxed text-muted-foreground", className)} {...props} />;
}

export function CardContent({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("p-5 sm:p-6", className)} {...props} />;
}

export function CardFooter({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("flex flex-wrap items-center gap-3 border-t border-border px-5 py-4 sm:px-6", className)} {...props} />;
}

/** Tinted square icon used at the start of card headers. */
export function CardIcon({ className, tone = "blue", ...props }: HTMLAttributes<HTMLSpanElement> & { tone?: "blue" | "violet" | "green" | "amber" | "red" | "orange" }) {
  const tones = {
    blue: "bg-[#2563eb]/12 text-primary ring-[#2563eb]/20",
    violet: "bg-[#7c3aed]/12 text-[#8b5cf6] ring-[#7c3aed]/20",
    green: "bg-success/12 text-success ring-success/20",
    amber: "bg-warning/12 text-warning ring-warning/20",
    red: "bg-destructive/12 text-destructive ring-destructive/20",
    orange: "bg-[#ff7a45]/12 text-[#ff7a45] ring-[#ff7a45]/20",
  };
  return <span aria-hidden className={cn("grid size-10 shrink-0 place-items-center rounded-xl ring-1 ring-inset [&_svg]:size-[18px]", tones[tone], className)} {...props} />;
}
