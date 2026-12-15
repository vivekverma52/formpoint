"use client";
import { useState, useTransition } from "react";
import { replaceFeesAction } from "../../../actions";
import s from "../../../college-admin.module.css";

interface FeeRow {
  academicYear: string; categoryCode: string; quota: string; yearOfStudy: number;
  component: string; amountRupees: number; isRefundable: boolean; source: string; effectiveFrom: string; effectiveTo: string;
}

const COMPONENTS = ["REGISTRATION", "APPLICATION", "TUITION", "DEVELOPMENT", "EXAM", "HOSTEL", "MESS", "ONE_TIME", "OTHER"];

function emptyRow(): FeeRow {
  return { academicYear: "", categoryCode: "", quota: "GENERAL", yearOfStudy: 1, component: "REGISTRATION", amountRupees: 0, isRefundable: false, source: "PARTNER", effectiveFrom: "", effectiveTo: "" };
}

/**
 * PUT .../fees — full replace. A REGISTRATION row is required before this course can be used in a student
 * checkout (payment-service's POST /applications looks for exactly that component). categoryCode/source/the
 * effective dates aren't echoed back by GET (write-only on this endpoint), so a reload always starts blank —
 * re-enter them on every real edit, not just the first save.
 */
export function FeesEditor({ institutionId, courseId, initial }: { institutionId: string; courseId: string; initial: { academicYear: string; categoryCode: string | null; quota: string; yearOfStudy: number; component: string; amountPaise: number; isRefundable: boolean }[] }) {
  const [rows, setRows] = useState<FeeRow[]>(
    initial.length ? initial.map((r) => ({ ...r, categoryCode: r.categoryCode ?? "", amountRupees: r.amountPaise / 100, source: "PARTNER", effectiveFrom: "", effectiveTo: "" })) : [emptyRow()],
  );
  const [pending, startTransition] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const update = (i: number, patch: Partial<FeeRow>) => setRows((r) => r.map((row, idx) => (idx === i ? { ...row, ...patch } : row)));
  const hasRegistration = rows.some((r) => r.component === "REGISTRATION" && r.amountRupees > 0);

  const save = () => {
    // The UI works in rupees (what a college admin actually thinks in); the service wants paise.
    const clean = rows.filter((r) => r.academicYear.trim() && r.amountRupees > 0).map((r) => ({
      academicYear: r.academicYear, categoryCode: r.categoryCode || null, quota: r.quota, yearOfStudy: r.yearOfStudy,
      component: r.component, amountPaise: Math.round(r.amountRupees * 100), isRefundable: r.isRefundable, source: r.source || null,
      effectiveFrom: r.effectiveFrom || null, effectiveTo: r.effectiveTo || null,
    }));
    startTransition(async () => {
      const res = await replaceFeesAction(institutionId, courseId, clean);
      setMsg({ ok: res.ok, text: res.message });
    });
  };

  return (
    <div className={s.card}>
      <h2>Fees</h2>
      {!hasRegistration && <p className={s.error} role="alert">No REGISTRATION fee set — students can't check out for this course until there's one.</p>}
      {msg && <p className={msg.ok ? s.done : s.error} role={msg.ok ? "status" : "alert"}>{msg.text}</p>}
      <div className={s.rows}>
        {rows.map((r, i) => (
          <div key={i} className={s.rowItem}>
            <input value={r.academicYear} onChange={(e) => update(i, { academicYear: e.target.value })} placeholder="2027-28" aria-label="Academic year" style={{ width: 90 }} />
            <select value={r.component} onChange={(e) => update(i, { component: e.target.value })} aria-label="Component">
              {COMPONENTS.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            <select value={r.quota} onChange={(e) => update(i, { quota: e.target.value })} aria-label="Quota">
              <option value="GENERAL">General</option><option value="MANAGEMENT">Management</option><option value="NRI">NRI</option>
            </select>
            <input type="number" min={1} value={r.yearOfStudy} onChange={(e) => update(i, { yearOfStudy: Number(e.target.value) || 1 })} aria-label="Year of study" style={{ width: 70 }} title="Year of study" />
            <input type="number" min={0} step="0.01" value={r.amountRupees} onChange={(e) => update(i, { amountRupees: Number(e.target.value) || 0 })} aria-label="Amount (₹)" placeholder="Amount in ₹" style={{ width: 120 }} />
            <label style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 13 }}><input type="checkbox" checked={r.isRefundable} onChange={(e) => update(i, { isRefundable: e.target.checked })} /> Refundable</label>
            <button type="button" className={s.op} onClick={() => setRows((rs) => rs.filter((_, idx) => idx !== i))} disabled={rows.length <= 1}>Remove</button>
          </div>
        ))}
      </div>
      <div className={s.toolbar}>
        <button type="button" className={s.op} onClick={() => setRows((rs) => [...rs, emptyRow()])}>Add fee row</button>
        <button type="button" className={s.btn} onClick={save} disabled={pending}>{pending ? "Saving…" : "Save fees"}</button>
      </div>
    </div>
  );
}
