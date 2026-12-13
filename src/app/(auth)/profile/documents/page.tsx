import { LoadReason } from "../LoadReason";
import type { Metadata } from "next";
import { examName, getExam, getExams } from "@/lib/exams";
import { DOC_LABEL } from "@/lib/profile-options";
import type { DocumentSpec, ExamDetail } from "@/lib/backend/types";
import { loadProfile } from "../load";
import { DocumentUploader } from "../ProfileForms";
import { ExamCopies, type CopySource } from "./ExamCopies";
import s from "../profile.module.css";

export const metadata: Metadata = { title: "Documents" };
export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<{ exam?: string }> };

const specText = (d: DocumentSpec) =>
  [d.format?.toUpperCase(), d.widthPx && d.heightPx ? `${d.widthPx}×${d.heightPx} px` : null, d.maxKb ? `${d.minKb ? `${d.minKb}–` : "up to "}${d.maxKb} KB` : null].filter(Boolean).join(", ");

/**
 * Uploads go to document-service (POST /documents) through the /api proxy; files open via /api/documents/{id}/file.
 * "Check for an exam" shows that exam's document rules (GET /exams/{code} → documents) against what's uploaded.
 * Resized copies (POST /documents/{id}/variants?examCycleId=) need the exam's cycle id, which /exams doesn't
 * return yet: the button appears on its own once it does.
 */
export default async function DocumentsPage({ searchParams }: Props) {
  const sp = await searchParams;
  const [{ profile, unavailable, reason }, exams] = await Promise.all([loadProfile(), getExams()]);
  const docs = profile?.documents ?? [];
  const code = exams?.some((e) => e.code === sp.exam) ? sp.exam! : null;
  let exam: ExamDetail | null = null;
  if (code) exam = await getExam(code).catch(() => null);

  const specs = exam?.documents ?? [];
  const active = (type: string) => docs.find((d) => d.docType === type && (!d.status || d.status.toUpperCase() === "ACTIVE"));
  const sources: CopySource[] = [...new Set(specs.map((d) => d.docType))]
    .flatMap((t) => { const d = active(t); return d ? [{ documentId: d.documentId, label: DOC_LABEL[t] ?? t }] : []; });
  const cycleId = exam?.summary.examCycleId ?? null;

  return (
    <>
      <section className={s.card} aria-labelledby="docs-title">
        <div className={s.cardHead}><div><h2 id="docs-title">Your documents</h2><p>Upload once; we resize them to each exam&apos;s size and format rules.</p></div></div>
        {unavailable ? <p className={s.notice} role="status">Your documents couldn&apos;t be loaded right now.<LoadReason reason={reason} /></p>
          : docs.length === 0 ? <p className={s.muted}>No documents uploaded yet. Start with your photo and signature.</p>
          : (
            <ul className={s.list}>
              {docs.map((d) => (
                <li key={d.documentId}>
                  <div><strong>{DOC_LABEL[d.docType] ?? d.docType}</strong><span>{d.status ? d.status.charAt(0) + d.status.slice(1).toLowerCase() : ""}</span></div>
                  <a href={`/api/documents/${encodeURIComponent(d.documentId)}/file`} target="_blank" rel="noopener noreferrer" className={s.view}>View</a>
                </li>
              ))}
            </ul>
          )}
      </section>

      {exams && exams.length > 0 && (
        <section className={s.card} aria-labelledby="exam-docs-title">
          <div className={s.cardHead}><div><h2 id="exam-docs-title">Check for an exam</h2><p>See the exact photo, signature and file rules an exam asks for, and what you still need.</p></div></div>
          <form method="get" action="/profile/documents#exam-docs-title" style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <label className="sr-only" htmlFor="exam-pick">Exam</label>
            <select id="exam-pick" name="exam" defaultValue={code ?? ""} required style={{ flex: "1 1 220px", height: 42, padding: "0 12px", borderRadius: 10, border: "1px solid var(--line-2)", background: "var(--panel)", color: "var(--paper)", font: "inherit", fontSize: 15 }}>
              <option value="" disabled>Choose an exam</option>
              {[...exams].sort((a, b) => examName(a).localeCompare(examName(b))).map((e) => <option key={e.code} value={e.code}>{examName(e)}</option>)}
            </select>
            <button type="submit" className={s.view} style={{ height: 42, padding: "0 18px", borderRadius: 999, border: "1px solid var(--line-2)", background: "var(--panel)", cursor: "pointer" }}>Check</button>
          </form>

          {code && !exam && <p className={s.notice} role="status">This exam&apos;s document rules couldn&apos;t be loaded right now.</p>}
          {exam && specs.length === 0 && <p className={s.muted}>{examName(exam.summary)} hasn&apos;t published document rules yet.</p>}
          {exam && specs.length > 0 && (
            <>
              <ul className={s.list}>
                {specs.map((d, i) => {
                  const have = active(d.docType);
                  return (
                    <li key={`${d.docType}-${i}`}>
                      <div>
                        <strong>{DOC_LABEL[d.docType] ?? d.docType}</strong>
                        <span>{specText(d)}{d.notes ? ` · ${d.notes}` : ""}</span>
                      </div>
                      {have
                        ? <span className={s.view} style={{ color: "var(--green)" }}>Uploaded</span>
                        : <a href="#upload-title" className={s.view}>Upload</a>}
                    </li>
                  );
                })}
              </ul>
              {cycleId && sources.length > 0
                ? <ExamCopies examCycleId={cycleId} examLabel={examName(exam.summary)} sources={sources} />
                : <p className={s.muted}>{sources.length === 0
                  ? "Upload the documents above to get copies sized for this exam."
                  : "Ready-sized copies for this exam are coming soon. Until then, use the sizes above."}</p>}
            </>
          )}
        </section>
      )}

      <section className={s.card} aria-labelledby="upload-title">
        <div className={s.cardHead}><div><h2 id="upload-title">Upload a document</h2><p>Clear, well-lit scans work best.</p></div></div>
        <DocumentUploader />
      </section>
    </>
  );
}
