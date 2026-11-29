import type { Metadata } from "next";
import { DOC_LABEL } from "@/lib/profile-options";
import { loadProfile } from "../load";
import { DocumentUploader } from "../ProfileForms";
import s from "../profile.module.css";

export const metadata: Metadata = { title: "Documents" };
export const dynamic = "force-dynamic";

/**
 * Uploads go to document-service (POST /documents) through the /api proxy; files open via
 * /api/documents/{id}/file. Exam-specific resized versions (POST /documents/{id}/variants) need an examCycleId,
 * which the exam catalog doesn't expose yet, so they aren't generated from the website.
 */
export default async function DocumentsPage() {
  const { profile, unavailable } = await loadProfile();
  const docs = profile?.documents ?? [];
  return (
    <>
      <section className={s.card} aria-labelledby="docs-title">
        <div className={s.cardHead}><div><h2 id="docs-title">Your documents</h2><p>Upload once; we resize them to each exam&apos;s size and format rules.</p></div></div>
        {unavailable ? <p className={s.notice} role="status">Your documents couldn&apos;t be loaded right now.</p>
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
      <section className={s.card} aria-labelledby="upload-title">
        <div className={s.cardHead}><div><h2 id="upload-title">Upload a document</h2><p>Clear, well-lit scans work best.</p></div></div>
        <DocumentUploader />
      </section>
    </>
  );
}
