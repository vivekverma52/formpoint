"use client";
import * as LabelPrimitive from "@radix-ui/react-label";
import { ChevronDown } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useId, type ComponentProps, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export function Label({ className, ...props }: ComponentProps<typeof LabelPrimitive.Root>) {
  return <LabelPrimitive.Root className={cn("text-[13px] font-medium text-soft", className)} {...props} />;
}

/** Shared control look: shadcn input with FormPoint focus ring. */
export const controlClass =
  "h-10 w-full min-w-0 rounded-lg border border-input bg-background/60 px-3 text-[15px] text-foreground shadow-xs transition-[border-color,box-shadow,background-color] outline-none placeholder:text-faint hover:border-faint focus-visible:border-primary focus-visible:bg-card focus-visible:ring-4 focus-visible:ring-primary/15 disabled:cursor-not-allowed disabled:opacity-60 aria-invalid:border-destructive aria-invalid:ring-destructive/15";

interface Shell {
  label: string;
  hint?: ReactNode;
  error?: string;
  hideLabel?: boolean;
  className?: string;
}

function FieldShell({ id, label, hint, error, hideLabel, className, children }: Shell & { id: string; children: ReactNode }) {
  return (
    <div className={cn("grid min-w-0 content-start gap-1.5", className)}>
      <Label htmlFor={id} className={cn(hideLabel && "sr-only")}>{label}</Label>
      {children}
      <AnimatePresence initial={false} mode="wait">
        {error ? (
          <motion.p key="e" id={`${id}-err`} role="alert" className="m-0 text-[13px] font-medium text-destructive"
            initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.15 }}>
            {error}
          </motion.p>
        ) : hint ? (
          <p key="h" id={`${id}-hint`} className="m-0 text-[13px] text-muted-foreground">{hint}</p>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

const describe = (id: string, error?: string, hint?: ReactNode) => (error ? `${id}-err` : hint ? `${id}-hint` : undefined);

export type InputProps = Shell & Omit<InputHTMLAttributes<HTMLInputElement>, "className">;

/** Labelled input with hint/error wiring (aria-describedby, aria-invalid). */
export function Input({ label, hint, error, hideLabel, className, id, ...rest }: InputProps) {
  const auto = useId();
  const fid = id ?? auto;
  return (
    <FieldShell id={fid} label={label} hint={hint} error={error} hideLabel={hideLabel} className={className}>
      <input id={fid} className={cn(controlClass, rest.type === "file" && "h-auto py-2 file:mr-3 file:rounded-md file:border-0 file:bg-primary/12 file:px-3 file:py-1.5 file:text-sm file:font-semibold file:text-primary")}
        aria-invalid={error ? true : undefined} aria-describedby={describe(fid, error, hint)} {...rest} />
    </FieldShell>
  );
}

type Opt = string | { value: string; label: string; disabled?: boolean };
export type SelectProps = Shell & Omit<SelectHTMLAttributes<HTMLSelectElement>, "className"> & { options: readonly Opt[] };

/** Native select (works without JS and inside server-action forms), styled like shadcn's. */
export function Select({ label, hint, error, hideLabel, className, id, options, ...rest }: SelectProps) {
  const auto = useId();
  const fid = id ?? auto;
  return (
    <FieldShell id={fid} label={label} hint={hint} error={error} hideLabel={hideLabel} className={className}>
      <div className="relative">
        <select id={fid} className={cn(controlClass, "cursor-pointer appearance-none pr-9")} aria-invalid={error ? true : undefined}
          aria-describedby={describe(fid, error, hint)} {...rest}>
          {options.map((o) => {
            const v = typeof o === "string" ? { value: o, label: o } : o;
            return <option key={v.value} value={v.value} disabled={v.disabled}>{v.label}</option>;
          })}
        </select>
        <ChevronDown className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
      </div>
    </FieldShell>
  );
}

/** Checkbox row with a styled native box. */
export function Checkbox({ label, description, className, ...rest }: Omit<InputHTMLAttributes<HTMLInputElement>, "type"> & { label: ReactNode; description?: ReactNode }) {
  return (
    <label className={cn("flex cursor-pointer items-start gap-3 rounded-xl border border-border bg-background/40 px-4 py-3 transition-colors hover:border-primary/40 has-checked:border-primary/50 has-checked:bg-primary/6", className)}>
      <input type="checkbox" className="mt-0.5 size-[18px] shrink-0 cursor-pointer accent-[var(--blue)]" {...rest} />
      <span className="grid gap-0.5">
        <span className="text-sm font-medium text-foreground">{label}</span>
        {description && <span className="text-[13px] text-muted-foreground">{description}</span>}
      </span>
    </label>
  );
}

/** Titled group of fields inside a form. */
export function FieldGroup({ title, description, icon, children, className }: { title: string; description?: ReactNode; icon?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <fieldset className={cn("m-0 grid min-w-0 gap-4 border-0 p-0", className)}>
      <legend className="mb-4 flex w-full items-center gap-2 p-0">
        {icon && <span className="grid size-6 place-items-center rounded-md bg-muted text-muted-foreground [&_svg]:size-3.5">{icon}</span>}
        <span className="text-xs font-semibold tracking-[0.12em] text-muted-foreground uppercase">{title}</span>
        <span className="h-px flex-1 bg-border" />
      </legend>
      {description && <p className="-mt-2 text-[13px] text-muted-foreground">{description}</p>}
      {children}
    </fieldset>
  );
}
