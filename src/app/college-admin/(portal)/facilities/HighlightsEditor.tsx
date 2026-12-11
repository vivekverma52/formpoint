"use client";
import { useState, useTransition } from "react";
import { replaceHighlightsAction } from "../../actions";
import s from "../../college-admin.module.css";

/** PUT /colleges/{id}/highlights — full replace, max 6 (the service caps it too; this is just a faster no). */
export function HighlightsEditor({ institutionId, initial }: { institutionId: string; initial: string[] }) {
  const [items, setItems] = useState<string[]>(initial.length ? initial : [""]);
  const [pending, startTransition] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const save = () => {
    const clean = items.map((x) => x.trim()).filter(Boolean);
    startTransition(async () => {
      const res = await replaceHighlightsAction(institutionId, clean);
      setMsg({ ok: res.ok, text: res.message });
    });
  };

  return (
    <div className={s.card}>
      <h2>Highlights (up to 6)</h2>
      {msg && <p className={msg.ok ? s.done : s.error} role={msg.ok ? "status" : "alert"}>{msg.text}</p>}
      <div className={s.rows}>
        {items.map((v, i) => (
          <div key={i} className={s.rowItem}>
            <input value={v} onChange={(e) => setItems((xs) => xs.map((x, idx) => (idx === i ? e.target.value : x)))} placeholder="e.g. NAAC A++ accredited" style={{ flex: 1 }} maxLength={120} />
            <button type="button" className={s.op} onClick={() => setItems((xs) => xs.filter((_, idx) => idx !== i))} disabled={items.length <= 1}>Remove</button>
          </div>
        ))}
      </div>
      <div className={s.toolbar}>
        <button type="button" className={s.op} onClick={() => setItems((xs) => (xs.length < 6 ? [...xs, ""] : xs))} disabled={items.length >= 6}>Add highlight</button>
        <button type="button" className={s.btn} onClick={save} disabled={pending}>{pending ? "Saving…" : "Save highlights"}</button>
      </div>
    </div>
  );
}
