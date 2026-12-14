"use client";
import * as ProgressPrimitive from "@radix-ui/react-progress";
import { motion } from "motion/react";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

/** shadcn Progress; the bar grows in with a spring when it mounts. */
export function Progress({ className, value = 0, indicatorClassName, ...props }: ComponentProps<typeof ProgressPrimitive.Root> & { indicatorClassName?: string }) {
  const v = Math.max(0, Math.min(100, value ?? 0));
  return (
    <ProgressPrimitive.Root value={v} className={cn("relative h-2 w-full overflow-hidden rounded-full bg-muted", className)} {...props}>
      <ProgressPrimitive.Indicator asChild>
        <motion.div className={cn("h-full rounded-full bg-brand", indicatorClassName)}
          initial={{ width: 0 }} animate={{ width: `${v}%` }} transition={{ type: "spring", stiffness: 90, damping: 20, delay: 0.1 }} />
      </ProgressPrimitive.Indicator>
    </ProgressPrimitive.Root>
  );
}
