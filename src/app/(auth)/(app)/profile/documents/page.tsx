import { CheckCircle2, ExternalLink, FileCheck2, FileText, FolderOpen, ScanSearch, UploadCloud } from "lucide-react";
import type { Metadata } from "next";
import { Alert } from "@/components/shadcn/alert";
import { Badge } from "@/components/shadcn/badge";
import { Button } from "@/components/shadcn/button";
import { controlClass } from "@/components/shadcn/control";
import { Stagger, StaggerLi } from "@/components/shadcn/motion";
import { SectionCard } from "@/components/app-shell/SectionCard";
import { examName, getExam, getExams } from "@/lib/exams";
import { DOC_LABEL } from "@/lib/profile-options";
import type { DocumentSpec, ExamDetail } from "@/lib/backend/types";
import { cn } from "@/lib/utils";
import { LoadNotice } from "../LoadReason";
import { loadProfile } from "../load";
import { DocumentUploader } from "../ProfileForms";
import { ExamCopies, type CopySource } from "./ExamCopies";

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
      <SectionCard id="docs" icon={<FolderOpen />} title="Your documents" description="Upload once; we resize them to each exam's size and format rules.">
        {unavailable ? <LoadNotice reason={reason}>Your documents couldn&apos;t be loaded right now.</LoadNotice>
          : docs.length === 0 ? (
            <div className="grid place-items-center gap-2 rounded-2xl border border-dashed border-border px-6 py-10 text-center">
              <span className="grid size-12 place-items-center rounded-2xl bg-primary/12 text-primary"><FileText className="size-6" aria-hidden /></span>
              <p className="m-0 font-semibold text-foreground">No documents uploaded yet</p>
              <p className="m-0 text-sm text-muted-foreground">Start with your photo and signature.</p>
            </div>
          ) : (
            <Stagger className="grid gap-2.5 sm:grid-cols-2" delay={0.12}>
              {docs.map((d) => {
                const ok = !d.status || d.status.toUpperCase() === "ACTIVE";
                return (
                  <StaggerLi key={d.documentId} className="group flex list-none items-center gap-3 rounded-2xl border border-border bg-background/40 p-3.5 transition-colors hover:border-primary/40">
                    <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary"><FileCheck2 className="size-5" aria-hidden /></span>
                    <div className="min-w-0 flex-1">
                      <p className="m-0 truncate text-sm font-semibold text-foreground">{DOC_LABEL[d.docType] ?? d.docType}</p>
                      {d.status && <Badge variant={ok ? "success" : "secondary"} className="mt-1">{d.status.charAt(0) + d.status.slice(1).toLowerCase()}</Badge>}
                    </div>
                    <a href={`/api/documents/${encodeURIComponent(d.documentId)}/file`} target="_blank" rel="noopener noreferrer"
                      className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[13px] font-semibold text-primary transition-colors hover:bg-primary/10">
                      View <ExternalLink className="size-3.5" aria-hidden />
                    </a>
                  </StaggerLi>
                );
              })}
            </Stagger>
          )}
      </SectionCard>

      {exams && exams.length > 0 && (
        <SectionCard id="exam-docs" icon={<ScanSearch />} tone="violet" title="Check for an exam" delay={0.14}
          description="See the exact photo, signature and file rules an exam asks for, and what you still need." contentClassName="grid gap-4">
          <form method="get" action="/profile/documents#exam-docs" className="flex flex-wrap gap-2.5">
            <label className="sr-only" htmlFor="exam-pick">Exam</label>
            <select id="exam-pick" name="exam" defaultValue={code ?? ""} required className={cn(controlClass, "flex-[1_1_240px] cursor-pointer")}>
              <option value="" disabled>Choose an exam</option>
              {[...exams].sort((a, b) => examName(a).localeCompare(examName(b))).map((e) => <option key={e.code} value={e.code}>{examName(e)}</option>)}
            </select>
            <Button type="submit" variant="outline"><ScanSearch aria-hidden /> Check</Button>
          </form>

          {code && !exam && <Alert tone="warning">This exam&apos;s document rules couldn&apos;t be loaded right now.</Alert>}
          {exam && specs.length === 0 && <Alert tone="info">{examName(exam.summary)} hasn&apos;t published document rules yet.</Alert>}
          {exam && specs.length > 0 && (
            <>
              <Stagger className="grid gap-2">
                {specs.map((d, i) => {
                  const have = active(d.docType);
                  return (
                    <StaggerLi key={`${d.docType}-${i}`} className={cn("flex list-none items-center gap-3 rounded-xl border p-3.5", have ? "border-success/30 bg-success/5" : "border-border bg-background/40")}>
                      {have ? <CheckCircle2 className="size-5 shrink-0 text-success" aria-hidden /> : <UploadCloud className="size-5 shrink-0 text-muted-foreground" aria-hidden />}
                      <div className="min-w-0 flex-1">
                        <p className="m-0 text-sm font-semibold text-foreground">{DOC_LABEL[d.docType] ?? d.docType}</p>
                        <p className="m-0 text-[13px] text-muted-foreground">{specText(d)}{d.notes ? ` · ${d.notes}` : ""}</p>
                      </div>
                      {have ? <Badge variant="success">Uploaded</Badge>
                        : <a href="#upload" className="rounded-lg px-3 py-1.5 text-[13px] font-semibold text-primary hover:bg-primary/10">Upload</a>}
                    </StaggerLi>
                  );
                })}
              </Stagger>
              {cycleId && sources.length > 0
                ? <ExamCopies examCycleId={cycleId} examLabel={examName(exam.summary)} sources={sources} />
                : <p className="m-0 text-sm text-muted-foreground">{sources.length === 0
                  ? "Upload the documents above to get copies sized for this exam."
                  : "Ready-sized copies for this exam are coming soon. Until then, use the sizes above."}</p>}
            </>
          )}
        </SectionCard>
      )}

      <SectionCard id="upload" icon={<UploadCloud />} tone="green" title="Upload a document" description="Photo, signature, marksheets, certificates and exam confirmation pages." delay={0.2}>
        <DocumentUploader />
      </SectionCard>
    </>
  );
}
