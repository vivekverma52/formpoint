"use client";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { Button, useFormToast } from "@/components/ui";
import { CHANNELS } from "@/lib/notifications";
import type { FormState } from "../../actions";
import { savePreferencesAction } from "../../notifications/actions";
import a from "../account.module.css";
import s from "./prefs.module.css";

export interface CategoryRow { code: string; label: string; hint: string; locked?: boolean; enabled: Record<string, boolean> }

function Save() {
  const { pending } = useFormStatus();
  return <Button type="submit" variant="primary" loading={pending}>Save settings</Button>;
}

/** Category × channel checkboxes. Locked categories are always on (the action enforces that too). */
export function PreferencesForm({ rows }: { rows: CategoryRow[] }) {
  const [state, action] = useActionState(savePreferencesAction, {} as FormState);
  useFormToast(state, "Notification settings saved.");
  return (
    <form action={action} className={a.form}>
      {state.error && <p className={a.alert} role="alert">{state.error}</p>}
      {state.done && <p className={a.success} role="status">Your notification settings have been saved.</p>}
      <div className={s.wrap}>
        <table className={s.table}>
          <thead>
            <tr><th scope="col">Notification</th>{CHANNELS.map((c) => <th key={c.code} scope="col">{c.label}</th>)}</tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.code}>
                <th scope="row">
                  <span className={s.label}>{r.label}</span>
                  {r.hint && <span className={s.hint}>{r.hint}</span>}
                </th>
                {CHANNELS.map((c) => (
                  <td key={c.code}>
                    <input
                      type="checkbox" className={s.box} name={`${r.code}:${c.code}`}
                      defaultChecked={r.locked || r.enabled[c.code] !== false} disabled={r.locked}
                      aria-label={`${r.label} by ${c.label.toLowerCase()}${r.locked ? " (always on)" : ""}`}
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className={a.actions}><Save /></div>
    </form>
  );
}
