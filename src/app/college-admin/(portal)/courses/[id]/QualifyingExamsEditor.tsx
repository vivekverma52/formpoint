"use client";
import { useState, useTransition } from "react";
import { replaceQualifyingExamsAction } from "../../../actions";
import s from "../../../college-admin.module.css";

interface ExamRow { examCode: string; minScore: string; notes: string }

/** POST/PUT .../qualifying-exams — full replace, which entrance exams this course accepts. */
export function QualifyingExamsEditor({ institutionId, courseId, initial }: { institutionId: string; courseId: string; initial: { examCode: string; minScore: number | null; notes: string | null }[] }) {
  const [rows, setRows] = useState<ExamRow[]>(
    initial.length ? initial.map((r) => ({ examCode: r.examCode, minScore: r.minScore?.toString() ?? "", notes: r.notes ?? "" })) : [{ examCode: "", minScore: "", notes: "" }],
  );
  const [pending, startTransition] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const update = (i: number, patch: Partial<ExamRow>) => setRows((r) => r.map((row, idx) => (idx === i ? { ...row, ...patch } : row)));

  const save = () => {
    const clean = rows.filter((r) => r.examCode.trim()).map((r) => ({
      examCode: r.examCode.trim().toUpperCase(), minScore: r.minScore ? Number(r.minScore) : null, notes: r.notes || null,
    }));
    startTransition(async () => {
      const res = await replaceQualifyingExamsAction(institutionId, courseId, clean);
      setMsg({ ok: res.ok, text: res.message });
    });
  };

  return (
    <div className={s.card}>
      <h2>Qualifying exams</h2>
      {msg && <p className={msg.ok ? s.done : s.error} role={msg.ok ? "status" : "alert"}>{msg.text}</p>}
      <div className={s.rows}>
        {rows.map((r, i) => (
          <div key={i} className={s.rowItem}>
            <input value={r.examCode} onChange={(e) => update(i, { examCode: e.target.value })} placeholder="JEE_MAIN" aria-label="Exam code" style={{ width: 140 }} />
            <input type="number" step="0.01" value={r.minScore} onChange={(e) => update(i, { minScore: e.target.value })} placeholder="Min score (optional)" aria-label="Minimum score" style={{ width: 150 }} />
            <input value={r.notes} onChange={(e) => update(i, { notes: e.target.value })} placeholder="Notes (optional)" aria-label="Notes" style={{ flex: 1 }} />
            <button type="button" className={s.op} onClick={() => setRows((rs) => rs.filter((_, idx) => idx !== i))} disabled={rows.length <= 1}>Remove</button>
          </div>
        ))}
      </div>
      <div className={s.toolbar}>
        <button type="button" className={s.op} onClick={() => setRows((rs) => [...rs, { examCode: "", minScore: "", notes: "" }])}>Add exam</button>
        <button type="button" className={s.btn} onClick={save} disabled={pending}>{pending ? "Saving…" : "Save qualifying exams"}</button>
      </div>
    </div>
  );
}
