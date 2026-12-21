"use client";
import { IndianRupee } from "lucide-react";
import { useState, useTransition } from "react";
import { SectionCard } from "@/components/app-shell/SectionCard";
import { EditorFooter, EditorRow, EditorRows, RemoveRow, rowControl } from "@/components/console/editor";
import { Alert } from "@/components/shadcn/alert";
import { cn } from "@/lib/utils";
import { replaceFeesAction } from "../../../actions";

interface FeeRow {
  key: number;
  academicYear: string; categoryCode: string; quota: string; yearOfStudy: number;
  component: string; amountRupees: number; isRefundable: boolean; source: string; effectiveFrom: string; effectiveTo: string;
}

const COMPONENTS = ["REGISTRATION", "APPLICATION", "TUITION", "DEVELOPMENT", "EXAM", "HOSTEL", "MESS", "ONE_TIME", "OTHER"];
const pretty = (v: string) => v.charAt(0) + v.slice(1).toLowerCase().replace(/_/g, " ");

let seq = 0;
function emptyRow(): FeeRow {
  return { key: ++seq, academicYear: "", categoryCode: "", quota: "GENERAL", yearOfStudy: 1, component: "REGISTRATION", amountRupees: 0, isRefundable: false, source: "PARTNER", effectiveFrom: "", effectiveTo: "" };
}

const COLS = "md:grid-cols-[110px_minmax(140px,1fr)_130px_76px_130px_112px_36px]";

/**
 * PUT .../fees — full replace. A REGISTRATION row is required before this course can be used in a student
 * checkout (payment-service's POST /applications looks for exactly that component). categoryCode/source/the
 * effective dates aren't echoed back by GET (write-only on this endpoint), so a reload always starts blank —
 * re-enter them on every real edit, not just the first save.
 */
export function FeesEditor({ institutionId, courseId, initial }: { institutionId: string; courseId: string; initial: { academicYear: string; categoryCode: string | null; quota: string; yearOfStudy: number; component: string; amountPaise: number; isRefundable: boolean }[] }) {
  const [rows, setRows] = useState<FeeRow[]>(() =>
    initial.length ? initial.map((r) => ({ ...r, key: ++seq, categoryCode: r.categoryCode ?? "", amountRupees: r.amountPaise / 100, source: "PARTNER", effectiveFrom: "", effectiveTo: "" })) : [emptyRow()],
  );
  const [pending, startTransition] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const update = (key: number, patch: Partial<FeeRow>) => setRows((r) => r.map((row) => (row.key === key ? { ...row, ...patch } : row)));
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
    <SectionCard icon={<IndianRupee />} tone="green" title="Fees"
      description="Amounts in rupees. Rows without a year or an amount aren't saved.">
      {!hasRegistration && (
        <Alert tone="warning" className="mb-4">No <b>registration</b> fee yet. Students can&apos;t pay for this course until there is one.</Alert>
      )}
      <EditorRows head={<div className={cn("grid gap-2", COLS)}><span>Year</span><span>Fee type</span><span>Quota</span><span>Year of study</span><span>Amount (₹)</span><span>Refundable</span><span /></div>}>
        {rows.map((r) => (
          <EditorRow key={r.key} rowKey={r.key} className={cn("grid-cols-2 sm:grid-cols-3", COLS)}>
            <input value={r.academicYear} onChange={(e) => update(r.key, { academicYear: e.target.value })} placeholder="2027-28" aria-label="Academic year" className={rowControl} />
            <select value={r.component} onChange={(e) => update(r.key, { component: e.target.value })} aria-label="Fee type" className={cn(rowControl, "cursor-pointer")}>
              {COMPONENTS.map((c) => <option key={c} value={c}>{pretty(c)}</option>)}
            </select>
            <select value={r.quota} onChange={(e) => update(r.key, { quota: e.target.value })} aria-label="Quota" className={cn(rowControl, "cursor-pointer")}>
              <option value="GENERAL">General</option><option value="MANAGEMENT">Management</option><option value="NRI">NRI</option>
            </select>
            <input type="number" min={1} value={r.yearOfStudy} onChange={(e) => update(r.key, { yearOfStudy: Number(e.target.value) || 1 })} aria-label="Year of study" className={rowControl} />
            <input type="number" min={0} step="0.01" value={r.amountRupees || ""} onChange={(e) => update(r.key, { amountRupees: Number(e.target.value) || 0 })} aria-label="Amount in rupees" placeholder="0" className={cn(rowControl, "tabular-nums")} />
            <label className="flex h-9 cursor-pointer items-center gap-2 text-sm text-soft">
              <input type="checkbox" checked={r.isRefundable} onChange={(e) => update(r.key, { isRefundable: e.target.checked })} className="size-4 cursor-pointer accent-[var(--blue)]" /> Refundable
            </label>
            <RemoveRow onClick={() => setRows((rs) => rs.filter((x) => x.key !== r.key))} disabled={rows.length <= 1} label="Remove fee row" />
          </EditorRow>
        ))}
      </EditorRows>
      <EditorFooter addLabel="Add fee row" onAdd={() => setRows((rs) => [...rs, emptyRow()])} saveLabel="Save fees" onSave={save} saving={pending} message={msg} />
    </SectionCard>
  );
}
