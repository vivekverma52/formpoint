"use client";
import { Plus, Trash2 } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, type ReactNode } from "react";
import { Alert } from "@/components/shadcn/alert";
import { Button } from "@/components/shadcn/button";
import { useToast } from "@/components/ui/Toast";
import { controlClass } from "@/components/shadcn/control";
import { cn } from "@/lib/utils";

/** Compact control for repeating-row editors (a bit shorter than a full form field). */
export const rowControl = cn(controlClass, "h-9 text-sm");

/** The list of editable rows; rows slide in and out as they're added and removed. */
export function EditorRows({ children, head }: { children: ReactNode; head?: ReactNode }) {
  return (
    <div className="grid gap-2">
      {head && <div className="hidden px-3 text-[11px] font-semibold tracking-[0.08em] text-muted-foreground uppercase md:grid">{head}</div>}
      <AnimatePresence initial={false}>{children}</AnimatePresence>
    </div>
  );
}

/** One editable row (give it a stable `rowKey`). */
export function EditorRow({ rowKey, className, children }: { rowKey: string | number; className?: string; children: ReactNode }) {
  const reduce = useReducedMotion();
  return (
    <motion.div key={rowKey} layout={!reduce}
      initial={reduce ? false : { opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={reduce ? undefined : { opacity: 0, x: -12, transition: { duration: 0.15 } }}
      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
      className={cn("grid items-center gap-2 rounded-xl border border-border bg-background/50 p-3", className)}>
      {children}
    </motion.div>
  );
}

export function RemoveRow({ onClick, disabled, label = "Remove row" }: { onClick: () => void; disabled?: boolean; label?: string }) {
  return (
    <Button type="button" variant="ghost" size="icon" onClick={onClick} disabled={disabled} title={label}
      className="size-9 border-0 text-muted-foreground hover:bg-destructive/10 hover:text-destructive">
      <Trash2 aria-hidden /><span className="sr-only">{label}</span>
    </Button>
  );
}

/** "Add row" on the left, save on the right. A successful save is a toast; a failed one stays inline (never both). */
export function EditorFooter({ addLabel, onAdd, addDisabled, saveLabel, onSave, saving, message }: {
  addLabel: string; onAdd: () => void; addDisabled?: boolean; saveLabel: string; onSave: () => void; saving: boolean;
  message: { ok: boolean; text: string } | null;
}) {
  const toast = useToast();
  const seen = useRef(message);
  useEffect(() => {
    if (seen.current === message) return;
    seen.current = message;
    if (message?.ok) toast.success(message.text);
  }, [message, toast]);
  const error = message && !message.ok ? message : null;
  return (
    <div className="mt-4 grid gap-3">
      <AnimatePresence>
        {error && (
          <motion.div key={error.text} initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <Alert tone="error">{error.text}</Alert>
          </motion.div>
        )}
      </AnimatePresence>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
        <Button type="button" variant="outline" size="sm" onClick={onAdd} disabled={addDisabled}><Plus aria-hidden /> {addLabel}</Button>
        <Button type="button" onClick={onSave} loading={saving}>{saving ? "Saving…" : saveLabel}</Button>
      </div>
    </div>
  );
}
