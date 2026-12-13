"use client";
import { useState, useTransition } from "react";
import { replaceFacilitiesAction } from "../../actions";
import s from "../../college-admin.module.css";

interface Row { facilityCode: string; detail: string }

const KNOWN_CODES = ["HOSTEL_BOYS", "HOSTEL_GIRLS", "LIBRARY", "WIFI", "TRANSPORT", "CANTEEN", "SPORTS", "MEDICAL", "LAB", "AUDITORIUM"];

/** PUT /colleges/{id}/facilities — full replace, called directly (not through a <form action>): the body is an array. */
export function FacilitiesEditor({ institutionId, initial }: { institutionId: string; initial: Row[] }) {
  const [rows, setRows] = useState<Row[]>(initial.length ? initial : [{ facilityCode: "", detail: "" }]);
  const [pending, startTransition] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const update = (i: number, patch: Partial<Row>) => setRows((r) => r.map((row, idx) => (idx === i ? { ...row, ...patch } : row)));
  const save = () => {
    const clean = rows.filter((r) => r.facilityCode.trim());
    startTransition(async () => {
      const res = await replaceFacilitiesAction(institutionId, clean);
      setMsg({ ok: res.ok, text: res.message });
    });
  };

  return (
    <div className={s.card}>
      <h2>Facilities</h2>
      {msg && <p className={msg.ok ? s.done : s.error} role={msg.ok ? "status" : "alert"}>{msg.text}</p>}
      <div className={s.rows}>
        {rows.map((r, i) => (
          <div key={i} className={s.rowItem}>
            <select value={r.facilityCode} onChange={(e) => update(i, { facilityCode: e.target.value })} aria-label="Facility">
              <option value="">Select…</option>
              {KNOWN_CODES.map((c) => <option key={c} value={c}>{c.replaceAll("_", " ")}</option>)}
            </select>
            <input value={r.detail} onChange={(e) => update(i, { detail: e.target.value })} placeholder="Detail (optional)" aria-label="Detail" style={{ flex: 1 }} />
            <button type="button" className={s.op} onClick={() => setRows((rs) => rs.filter((_, idx) => idx !== i))} disabled={rows.length <= 1}>Remove</button>
          </div>
        ))}
      </div>
      <div className={s.toolbar}>
        <button type="button" className={s.op} onClick={() => setRows((rs) => [...rs, { facilityCode: "", detail: "" }])}>Add facility</button>
        <button type="button" className={s.btn} onClick={save} disabled={pending}>{pending ? "Saving…" : "Save facilities"}</button>
      </div>
    </div>
  );
}
