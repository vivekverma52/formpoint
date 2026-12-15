import type { ReactNode } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardIcon, CardTitle } from "@/components/shadcn/card";
import { FadeIn } from "@/components/shadcn/motion";
import { cn } from "@/lib/utils";

type Tone = "blue" | "violet" | "green" | "amber" | "red" | "orange";

/** A titled card for one part of a signed-in page; fades in, optionally after `delay` seconds. */
export function SectionCard({ id, icon, tone = "blue", title, description, action, children, className, contentClassName, delay = 0.08 }: {
  id?: string; icon?: ReactNode; tone?: Tone; title: ReactNode; description?: ReactNode; action?: ReactNode;
  children: ReactNode; className?: string; contentClassName?: string; delay?: number;
}) {
  const titleId = id ? `${id}-title` : undefined;
  return (
    <FadeIn delay={delay} className="h-full">
      <Card id={id} aria-labelledby={titleId} className={cn("h-full scroll-mt-[calc(var(--header-h)+88px)]", className)}>
        <CardHeader>
          {icon && <CardIcon tone={tone}>{icon}</CardIcon>}
          <div className="min-w-0 flex-1">
            <CardTitle id={titleId}>{title}</CardTitle>
            {description && <CardDescription>{description}</CardDescription>}
          </div>
          {action && <div className="shrink-0">{action}</div>}
        </CardHeader>
        <CardContent className={contentClassName}>{children}</CardContent>
      </Card>
    </FadeIn>
  );
}
