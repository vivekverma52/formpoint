"use client";
import { Star } from "lucide-react";
import { useState, useTransition } from "react";
import { SectionCard } from "@/components/app-shell/SectionCard";
import { EditorFooter, EditorRow, EditorRows, RemoveRow, rowControl } from "@/components/console/editor";
import { replaceHighlightsAction } from "../../actions";

const MAX = 6;
let seq = 0;
interface Item { key: number; text: string }

/** PUT /colleges/{id}/highlights — full replace, max 6 (the service caps it too; this is just a faster no). */
export function HighlightsEditor({ institutionId, initial }: { institutionId: string; initial: string[] }) {
  const [items, setItems] = useState<Item[]>(() => (initial.length ? initial : [""]).map((text) => ({ key: ++seq, text })));
  const [pending, startTransition] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const save = () => {
    const clean = items.map((x) => x.text.trim()).filter(Boolean);
    startTransition(async () => {
      const res = await replaceHighlightsAction(institutionId, clean);
      setMsg({ ok: res.ok, text: res.message });
    });
  };

  return (
    <SectionCard icon={<Star />} tone="amber" title="Highlights" delay={0.14}
      description={`Short points students see first, like “NAAC A++ accredited”. Up to ${MAX} (${items.length} of ${MAX} used).`}>
      <EditorRows>
        {items.map((it, i) => (
          <EditorRow key={it.key} rowKey={it.key} className="grid-cols-[28px_minmax(0,1fr)_36px]">
            <span className="grid size-7 place-items-center rounded-full bg-warning/14 text-xs font-bold text-warning tabular-nums" aria-hidden>{i + 1}</span>
            <input value={it.text} onChange={(e) => setItems((xs) => xs.map((x) => (x.key === it.key ? { ...x, text: e.target.value } : x)))}
              placeholder="e.g. NAAC A++ accredited" aria-label={`Highlight ${i + 1}`} maxLength={120} className={rowControl} />
            <RemoveRow onClick={() => setItems((xs) => xs.filter((x) => x.key !== it.key))} disabled={items.length <= 1} label="Remove highlight" />
          </EditorRow>
        ))}
      </EditorRows>
      <EditorFooter addLabel="Add highlight" onAdd={() => setItems((xs) => (xs.length < MAX ? [...xs, { key: ++seq, text: "" }] : xs))} addDisabled={items.length >= MAX}
        saveLabel="Save highlights" onSave={save} saving={pending} message={msg} />
    </SectionCard>
  );
}
