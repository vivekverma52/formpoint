import "server-only";
import { cache } from "react";
import { backendFetch } from "./backend/services";
import type { DocumentSpec } from "./backend/types";

/**
 * GET document-service /document-specs: every exam portal's file rules (photo, signature, certificates…) in one call.
 *
 * ASSUMED response shape: the architecture notes list the endpoint but not its fields, and on 18 Dec 2026 the live
 * service answered 401 without a login and 500 with one, so no sample could be read. Each row is assumed to carry the
 * same fields as the per-exam rules from GET /exams/{code} (DocumentSpec) plus the exam it belongs to. Common
 * alternative names are accepted too, and the list may come bare or wrapped ({ specs | items | content | data }).
 * Anything unreadable makes this return null, and the size guide stays hidden.
 */
export interface PortalDocumentSpec extends DocumentSpec {
  /** Exam / portal code (e.g. JEE_MAIN); null for rules that aren't tied to one exam. */
  examCode: string | null;
}

type Row = Record<string, unknown>;
const str = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : null);
const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : typeof v === "string" && v.trim() && Number.isFinite(Number(v)) ? Number(v) : null);
const first = (r: Row, keys: string[]) => { for (const k of keys) if (r[k] !== undefined && r[k] !== null) return r[k]; return undefined; };
const kb = (r: Row, kbKeys: string[], byteKeys: string[]) => {
  const k = num(first(r, kbKeys));
  if (k !== null) return k;
  const b = num(first(r, byteKeys));
  return b !== null ? Math.round(b / 1024) : 0;
};
const format = (r: Row) => {
  const f = first(r, ["format", "fileFormat", "fileType", "formats", "allowedFormats", "mimeType"]);
  const list = Array.isArray(f) ? f : typeof f === "string" ? f.split(/[,/|]/) : [];
  return list.map((x) => String(x).trim().replace(/^image\/|^application\//i, "").toLowerCase()).filter(Boolean).join("/");
};

function toSpec(r: Row): PortalDocumentSpec | null {
  const docType = str(first(r, ["docType", "documentType", "type"]));
  if (!docType) return null;
  return {
    examCode: str(first(r, ["examCode", "exam", "portalCode", "portal", "examKey"])),
    docType: docType.toUpperCase(),
    format: format(r),
    minKb: kb(r, ["minKb", "minSizeKb", "minKB"], ["minSizeBytes", "minBytes"]),
    maxKb: kb(r, ["maxKb", "maxSizeKb", "maxKB"], ["maxSizeBytes", "maxBytes"]),
    widthPx: num(first(r, ["widthPx", "width", "widthPixels"])) ?? 0,
    heightPx: num(first(r, ["heightPx", "height", "heightPixels"])) ?? 0,
    notes: str(first(r, ["notes", "note", "description", "remarks"])) ?? "",
  };
}

/** Every exam's document rules, or null when the service can't be read (the size guide is then hidden). */
export const getDocumentSpecs = cache(async (token: string): Promise<PortalDocumentSpec[] | null> => {
  try {
    const raw = await backendFetch<unknown>("document", "/document-specs", { token });
    const wrapped = raw && typeof raw === "object" && !Array.isArray(raw)
      ? (["specs", "items", "content", "data"].map((k) => (raw as Row)[k]).find(Array.isArray) as unknown[] | undefined)
      : undefined;
    const rows = Array.isArray(raw) ? raw : wrapped;
    if (!rows) return null;
    const specs = rows.flatMap((r) => (r && typeof r === "object" ? [toSpec(r as Row)] : [])).filter((s): s is PortalDocumentSpec => s !== null);
    return specs.length ? specs : null;
  } catch {
    return null;
  }
});
