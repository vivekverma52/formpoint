"use client";
import { ClipboardCheck } from "lucide-react";
import { useState, useTransition } from "react";
import { SectionCard } from "@/components/app-shell/SectionCard";
import { EditorFooter, EditorRow, EditorRows, RemoveRow, rowControl } from "@/components/console/editor";
import { cn } from "@/lib/utils";
import { replaceQualifyingExamsAction } from "../../../actions";

interface ExamRow { key: number; examCode: string; minScore: string; notes: string }

let seq = 0;
const blank = (): ExamRow => ({ key: ++seq, examCode: "", minScore: "", notes: "" });
const COLS = "md:grid-cols-[160px_150px_minmax(0,1fr)_36px]";

/** POST/PUT .../qualifying-exams — full replace, which entrance exams this course accepts. */
export function QualifyingExamsEditor({ institutionId, courseId, initial }: { institutionId: string; courseId: string; initial: { examCode: string; minScore: number | null; notes: string | null }[] }) {
  const [rows, setRows] = useState<ExamRow[]>(() =>
    initial.length ? initial.map((r) => ({ key: ++seq, examCode: r.examCode, minScore: r.minScore?.toString() ?? "", notes: r.notes ?? "" })) : [blank()],
  );
  const [pending, startTransition] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const update = (key: number, patch: Partial<ExamRow>) => setRows((r) => r.map((row) => (row.key === key ? { ...row, ...patch } : row)));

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
    <SectionCard icon={<ClipboardCheck />} tone="violet" title="Qualifying exams" delay={0.14}
      description="Entrance exams this course accepts, with an optional minimum score.">
      <EditorRows head={<div className={cn("grid gap-2", COLS)}><span>Exam code</span><span>Minimum score</span><span>Notes</span><span /></div>}>
        {rows.map((r) => (
          <EditorRow key={r.key} rowKey={r.key} className={cn("grid-cols-[1fr_1fr_auto]", COLS)}>
            <input value={r.examCode} onChange={(e) => update(r.key, { examCode: e.target.value })} placeholder="JEE_MAIN" aria-label="Exam code" className={cn(rowControl, "uppercase")} />
            <input type="number" step="0.01" value={r.minScore} onChange={(e) => update(r.key, { minScore: e.target.value })} placeholder="Optional" aria-label="Minimum score" className={rowControl} />
            <input value={r.notes} onChange={(e) => update(r.key, { notes: e.target.value })} placeholder="Notes (optional)" aria-label="Notes" className={cn(rowControl, "col-span-2 md:col-span-1")} />
            <RemoveRow onClick={() => setRows((rs) => rs.filter((x) => x.key !== r.key))} disabled={rows.length <= 1} label="Remove exam" />
          </EditorRow>
        ))}
      </EditorRows>
      <EditorFooter addLabel="Add exam" onAdd={() => setRows((rs) => [...rs, blank()])} saveLabel="Save exams" onSave={save} saving={pending} message={msg} />
    </SectionCard>
  );
}
