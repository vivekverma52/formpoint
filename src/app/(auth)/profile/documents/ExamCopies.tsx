"use client";
import { useState } from "react";
import { Button } from "@/components/ui";
import s from "../profile.module.css";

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
    <div className={s.form}>
      <div><Button type="button" variant="primary" loading={busy} onClick={make}>Make copies for {examLabel}</Button></div>
      {results && (
        <ul className={s.list} aria-live="polite">
          {results.map((r) => (
            <li key={r.label} style={{ alignItems: "flex-start" }}>
              <div>
                <strong>{r.label}</strong>
                {r.error && <span style={{ color: "var(--red)" }}>{r.error}</span>}
                {!r.error && r.variants.length === 0 && <span>This exam has no size rules for this document, so the original can be used.</span>}
                {r.variants.map((v) => v.ready
                  ? <a key={v.id} href={`/api/documents/variants/${encodeURIComponent(v.id)}/file`} className={s.view} download>Download {v.detail || "copy"}</a>
                  : <span key={v.id} style={{ color: "var(--red)" }}>Couldn&apos;t resize {v.detail ? `to ${v.detail}` : "this one"}{v.reason ? `: ${v.reason}` : ""}. Try uploading a clearer or larger original.</span>)}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
