import { AlertTriangle, CheckCircle2, Info, XCircle } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

const TONES = {
  info: { cls: "border-primary/25 bg-primary/8 text-foreground [&>svg]:text-primary", Icon: Info },
  success: { cls: "border-success/30 bg-success/8 text-foreground [&>svg]:text-success", Icon: CheckCircle2 },
  warning: { cls: "border-warning/30 bg-warning/8 text-foreground [&>svg]:text-warning", Icon: AlertTriangle },
  error: { cls: "border-destructive/30 bg-destructive/8 text-foreground [&>svg]:text-destructive", Icon: XCircle },
};

/** Inline message: role=alert for errors, role=status otherwise. */
export function Alert({ tone = "info", title, children, className }: { tone?: keyof typeof TONES; title?: ReactNode; children?: ReactNode; className?: string }) {
  const { cls, Icon } = TONES[tone];
  return (
    <div role={tone === "error" ? "alert" : "status"} className={cn("flex gap-3 rounded-xl border px-4 py-3 text-sm leading-relaxed", cls, className)}>
      <Icon className="mt-0.5 size-4 shrink-0" aria-hidden />
      <div className="min-w-0">
        {title && <p className="font-semibold">{title}</p>}
        {children && <div className={cn(title && "mt-0.5 text-muted-foreground")}>{children}</div>}
      </div>
    </div>
  );
}
