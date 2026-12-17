"use client";
import { Building } from "lucide-react";
import { useState, useTransition } from "react";
import { SectionCard } from "@/components/app-shell/SectionCard";
import { EditorFooter, EditorRow, EditorRows, RemoveRow, rowControl } from "@/components/console/editor";
import { cn } from "@/lib/utils";
import { replaceFacilitiesAction } from "../../actions";

interface Row { key: number; facilityCode: string; detail: string }

const KNOWN_CODES = ["HOSTEL_BOYS", "HOSTEL_GIRLS", "LIBRARY", "WIFI", "TRANSPORT", "CANTEEN", "SPORTS", "MEDICAL", "LAB", "AUDITORIUM"];
const pretty = (c: string) => c.charAt(0) + c.slice(1).toLowerCase().replace(/_/g, " ");

let seq = 0;
const blank = (): Row => ({ key: ++seq, facilityCode: "", detail: "" });
const COLS = "md:grid-cols-[220px_minmax(0,1fr)_36px]";

/** PUT /colleges/{id}/facilities — full replace, called directly (not through a <form action>): the body is an array. */
export function FacilitiesEditor({ institutionId, initial }: { institutionId: string; initial: { facilityCode: string; detail: string }[] }) {
  const [rows, setRows] = useState<Row[]>(() => (initial.length ? initial.map((r) => ({ ...r, key: ++seq })) : [blank()]));
  const [pending, startTransition] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const update = (key: number, patch: Partial<Row>) => setRows((r) => r.map((row) => (row.key === key ? { ...row, ...patch } : row)));
  const save = () => {
    const clean = rows.filter((r) => r.facilityCode.trim()).map(({ facilityCode, detail }) => ({ facilityCode, detail }));
    startTransition(async () => {
      const res = await replaceFacilitiesAction(institutionId, clean);
      setMsg({ ok: res.ok, text: res.message });
    });
  };
  const used = new Set(rows.map((r) => r.facilityCode));

  return (
    <SectionCard icon={<Building />} title="Facilities" description="Pick a facility and add a short detail, like “600 rooms” or “Open 24×7”.">
      <EditorRows head={<div className={cn("grid gap-2", COLS)}><span>Facility</span><span>Detail</span><span /></div>}>
        {rows.map((r) => (
          <EditorRow key={r.key} rowKey={r.key} className={cn("grid-cols-[1fr_auto]", COLS)}>
            <select value={r.facilityCode} onChange={(e) => update(r.key, { facilityCode: e.target.value })} aria-label="Facility" className={cn(rowControl, "cursor-pointer")}>
              <option value="">Choose a facility…</option>
              {/* Keep a code the service returned even if it isn't in our list, so saving doesn't drop it. */}
              {r.facilityCode && !KNOWN_CODES.includes(r.facilityCode) && <option value={r.facilityCode}>{pretty(r.facilityCode)}</option>}
              {KNOWN_CODES.map((c) => <option key={c} value={c} disabled={c !== r.facilityCode && used.has(c)}>{pretty(c)}</option>)}
            </select>
            <input value={r.detail} onChange={(e) => update(r.key, { detail: e.target.value })} placeholder="Detail (optional)" aria-label="Detail"
              className={cn(rowControl, "col-span-2 row-start-2 md:col-span-1 md:row-start-auto")} />
            <div className="col-start-2 row-start-1 md:col-start-auto md:row-start-auto">
              <RemoveRow onClick={() => setRows((rs) => rs.filter((x) => x.key !== r.key))} disabled={rows.length <= 1} label="Remove facility" />
            </div>
          </EditorRow>
        ))}
      </EditorRows>
      <EditorFooter addLabel="Add facility" onAdd={() => setRows((rs) => [...rs, blank()])} saveLabel="Save facilities" onSave={save} saving={pending} message={msg} />
    </SectionCard>
  );
}
