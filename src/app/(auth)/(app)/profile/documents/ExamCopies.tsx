"use client";
import { useState } from "react";
import { Download, Wand2 } from "lucide-react";
import { Button } from "@/components/shadcn/button";

export interface CopySource { documentId: string; label: string }

interface Variant { id: string; ready: boolean; detail: string; reason: string | null }

/**
 * POST /documents/{id}/variants?examCycleId= → one resized copy per spec for that document's type.
 * ASSUMED RESPONSE: a list of variants (id or variantId, status READY|FAILED, format, widthPx, heightPx,
 * sizeBytes, and a reason on failure). Only READY copies can be downloaded; FAILED ones are never stored.
 */
function readVariants(raw: unknown): Variant[] {
  const rows = Array.isArray(raw) ? raw : raw && typeof raw === "object" ? (raw as { variants?: unknown }).variants : null;
  if (!Array.isArray(rows)) return [];
  return rows.flatMap((r: Record<string, unknown>) => {
    const id = r.variantId ?? r.id;
    if (typeof id !== "string" && typeof id !== "number") return [];
    const kb = typeof r.sizeBytes === "number" ? `${Math.max(1, Math.round(r.sizeBytes / 1024))} KB` : typeof r.sizeKb === "number" ? `${r.sizeKb} KB` : null;
    const dims = typeof r.widthPx === "number" && typeof r.heightPx === "number" ? `${r.widthPx}×${r.heightPx}px` : null;
    const reason = [r.failureReason, r.reason, r.error, r.message].find((x): x is string => typeof x === "string" && x.length > 0) ?? null;
    return [{
      id: String(id),
      ready: String(r.status ?? "READY").toUpperCase() === "READY",
      detail: [typeof r.format === "string" ? r.format.toUpperCase() : null, dims, kb].filter(Boolean).join(" · "),
      reason,
    }];
  });
}

type Result = { label: string; variants: Variant[]; error: string | null };

export function ExamCopies({ examCycleId, examLabel, sources }: { examCycleId: string; examLabel: string; sources: CopySource[] }) {
  const [busy, setBusy] = useState(false);
  const [results, setResults] = useState<Result[] | null>(null);

  async function make() {
    setBusy(true);
    const out = await Promise.all(sources.map(async ({ documentId, label }): Promise<Result> => {
      try {
        const res = await fetch(`/api/documents/${encodeURIComponent(documentId)}/variants?examCycleId=${encodeURIComponent(examCycleId)}`, { method: "POST" });
        if (res.status === 401) { window.location.href = "/login?next=/profile/documents"; return { label, variants: [], error: null }; }
        if (!res.ok) {
          const body = (await res.json().catch(() => null)) as { message?: string } | null;
          return { label, variants: [], error: body?.message ?? "Couldn't make copies of this document." };
        }
        return { label, variants: readVariants(await res.json().catch(() => null)), error: null };
      } catch {
        return { label, variants: [], error: "The document service didn't respond. Please try again." };
      }
    }));
    setResults(out);
    setBusy(false);
  }

  return (
    <div className="grid gap-3">
      <div><Button type="button" variant="primary" loading={busy} onClick={make}>{!busy && <Wand2 aria-hidden />}Make copies for {examLabel}</Button></div>
      {results && (
        <ul className="m-0 grid list-none gap-2 p-0" aria-live="polite">
          {results.map((r) => (
            <li key={r.label} className="grid gap-1.5 rounded-xl border border-border bg-background/40 p-3.5">
              <strong className="text-sm text-foreground">{r.label}</strong>
              {r.error && <span className="text-[13px] text-destructive">{r.error}</span>}
              {!r.error && r.variants.length === 0 && <span className="text-[13px] text-muted-foreground">This exam has no size rules for this document, so the original can be used.</span>}
              <div className="flex flex-wrap gap-2">
                {r.variants.map((v) => v.ready
                  ? <a key={v.id} href={`/api/documents/variants/${encodeURIComponent(v.id)}/file`} download className="inline-flex items-center gap-1.5 rounded-lg bg-primary/10 px-3 py-1.5 text-[13px] font-semibold text-primary hover:bg-primary/15"><Download className="size-3.5" aria-hidden />{v.detail || "Download copy"}</a>
                  : <span key={v.id} className="text-[13px] text-destructive">Couldn&apos;t resize {v.detail ? `to ${v.detail}` : "this one"}{v.reason ? `: ${v.reason}` : ""}. Try uploading a clearer or larger original.</span>)}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
