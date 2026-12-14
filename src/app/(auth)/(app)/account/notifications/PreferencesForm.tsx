"use client";
import { BellRing, CalendarClock, Lock, Megaphone, Save, ShieldCheck, type LucideIcon } from "lucide-react";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { useFormToast } from "@/components/ui";
import { Alert } from "@/components/shadcn/alert";
import { Badge } from "@/components/shadcn/badge";
import { Button } from "@/components/shadcn/button";
import { Stagger, StaggerItem } from "@/components/shadcn/motion";
import { CHANNELS } from "@/lib/notifications";
import type { FormState } from "@/app/(auth)/actions";
import { savePreferencesAction } from "../../notifications/actions";

export interface CategoryRow { code: string; label: string; hint: string; locked?: boolean; enabled: Record<string, boolean> }

const ICON: Record<string, LucideIcon> = { TRANSACTIONAL: ShieldCheck, REMINDER: CalendarClock, MARKETING: Megaphone };

function SaveButton() {
  const { pending } = useFormStatus();
  return <Button type="submit" loading={pending}>{!pending && <Save aria-hidden />}Save settings</Button>;
}

/** On/off switch drawn over a native checkbox, so the form posts exactly as before. */
function Switch({ name, label, defaultChecked, disabled, aria }: { name: string; label: string; defaultChecked: boolean; disabled?: boolean; aria: string }) {
  return (
    <label className="flex cursor-pointer items-center gap-2.5 rounded-xl px-2 py-1.5 select-none has-disabled:cursor-not-allowed">
      <input type="checkbox" name={name} defaultChecked={defaultChecked} disabled={disabled} aria-label={aria} className="peer sr-only" />
      <span aria-hidden className="relative h-6 w-11 shrink-0 rounded-full bg-muted ring-1 ring-input transition-colors duration-200 peer-checked:bg-primary peer-checked:ring-primary peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-disabled:opacity-60 after:absolute after:top-[3px] after:left-[3px] after:size-[18px] after:rounded-full after:bg-white after:shadow-sm after:transition-transform after:duration-200 peer-checked:after:translate-x-5" />
      <span className="text-[13px] font-medium text-soft">{label}</span>
    </label>
  );
}

/** One card per category with a switch per channel. Locked categories are always on (the action enforces that too). */
export function PreferencesForm({ rows }: { rows: CategoryRow[] }) {
  const [state, action] = useActionState(savePreferencesAction, {} as FormState);
  useFormToast(state, "Notification settings saved.");
  return (
    <form action={action} className="grid gap-4">
      {state.error && <Alert tone="error">{state.error}</Alert>}
      {state.done && <Alert tone="success">Your notification settings have been saved.</Alert>}
      <Stagger className="grid gap-2.5" delay={0.1}>
        {rows.map((r) => {
          const Icon = ICON[r.code] ?? BellRing;
          return (
            <StaggerItem key={r.code} className="flex flex-wrap items-center gap-4 rounded-2xl border border-border bg-background/40 p-4">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary"><Icon className="size-[18px]" aria-hidden /></span>
              <div className="min-w-[200px] flex-1">
                <p className="m-0 flex items-center gap-2 text-sm font-semibold text-foreground">
                  {r.label}{r.locked && <Badge variant="secondary"><Lock aria-hidden /> Always on</Badge>}
                </p>
                {r.hint && <p className="m-0 mt-0.5 text-[13px] text-muted-foreground">{r.hint}</p>}
              </div>
              <div className="flex flex-wrap gap-1">
                {CHANNELS.map((c) => (
                  <Switch key={c.code} name={`${r.code}:${c.code}`} label={c.label}
                    defaultChecked={Boolean(r.locked) || r.enabled[c.code] !== false} disabled={r.locked}
                    aria={`${r.label} by ${c.label.toLowerCase()}${r.locked ? " (always on)" : ""}`} />
                ))}
              </div>
            </StaggerItem>
          );
        })}
      </Stagger>
      <div className="flex justify-end border-t border-border pt-4"><SaveButton /></div>
    </form>
  );
}
