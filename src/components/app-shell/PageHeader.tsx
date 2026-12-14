import type { ReactNode } from "react";
import { FadeIn } from "@/components/shadcn/motion";
import { cn } from "@/lib/utils";

/** Page title block for the signed-in area: small eyebrow, big title, one line of context, optional actions. */
export function PageHeader({ eyebrow, title, description, actions, className }: {
  eyebrow?: ReactNode; title: ReactNode; description?: ReactNode; actions?: ReactNode; className?: string;
}) {
  return (
    <FadeIn className={cn("mb-6 flex flex-wrap items-end justify-between gap-4", className)}>
      <div className="min-w-0">
        {eyebrow && <p className="mb-2 text-xs font-semibold tracking-[0.14em] text-primary uppercase">{eyebrow}</p>}
        <h1 className="m-0 text-[clamp(26px,3.2vw,34px)] leading-[1.1] font-bold tracking-[-0.025em] text-foreground">{title}</h1>
        {description && <p className="mt-2 max-w-[62ch] text-[15px] text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </FadeIn>
  );
}
