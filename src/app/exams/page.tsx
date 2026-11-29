import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs, Container, EmptyState, PageHeader } from "@/components/ui";
import { examName, getExams } from "@/lib/exams";
import type { ExamSummary } from "@/lib/backend/types";
import { STATUS_LABEL, formatDate, pretty, tierText } from "./format";
import s from "./exams.module.css";

export const revalidate = 1800;

export const metadata: Metadata = {
  title: "Entrance exams — form dates, eligibility and documents",
  description: "Every major entrance exam: when the application form opens and closes, the exam date, eligibility and the documents you need.",
  alternates: { canonical: "/exams" },
};

/** Open forms first, then upcoming, then closed; within each, the soonest date first. */
const ORDER = { OPEN: 0, UPCOMING: 1, CLOSED: 2 } as const;
function sortExams(list: ExamSummary[]) {
  const key = (e: ExamSummary) => (e.cycleStatus === "UPCOMING" ? e.formOpensAt : e.formClosesAt) ?? "9999";
  return [...list].sort((a, b) => (ORDER[a.cycleStatus ?? "CLOSED"] - ORDER[b.cycleStatus ?? "CLOSED"]) || key(a).localeCompare(key(b)));
}

export default async function ExamsPage() {
  const exams = await getExams();
  return (
    <Container>
      <Breadcrumbs items={[{ name: "Home", href: "/" }, { name: "Exams" }]} />
      <PageHeader eyebrow="Entrance exams" title="Exams and application forms" description="When each form opens and closes, the exam date, and whether FormPoint can fill it for you." />
      {exams === null ? (
        <EmptyState title="The exam catalog is temporarily unavailable." description="Please try again in a few minutes." />
      ) : exams.length === 0 ? (
        <EmptyState title="No exams listed yet." description="Check back soon." />
      ) : (
        <ul className={s.grid}>
          {sortExams(exams).map((e) => {
            const tier = tierText(e);
            return (
              <li key={e.code}>
                <Link href={`/exams/${encodeURIComponent(e.code)}`} className={s.card}>
                  <div className={s.top}>
                    <div>
                      <div className={s.name}>{examName(e)}</div>
                      <div className={s.by}>{e.conductedBy}</div>
                    </div>
                    {e.cycleStatus && <span className={s.status} data-s={e.cycleStatus}>{STATUS_LABEL[e.cycleStatus]}</span>}
                  </div>
                  <dl className={s.dates}>
                    {formatDate(e.formOpensAt) && <><dt>Form opens</dt><dd>{formatDate(e.formOpensAt)}</dd></>}
                    {formatDate(e.formClosesAt) && <><dt>Form closes</dt><dd>{formatDate(e.formClosesAt)}</dd></>}
                    {formatDate(e.examStartDate) && <><dt>Exam</dt><dd>{formatDate(e.examStartDate)}</dd></>}
                  </dl>
                  <div className={s.foot}>
                    {e.stream && <span className={s.tag}>{pretty(e.stream)}</span>}
                    {e.level && <span className={s.tag}>{pretty(e.level)}</span>}
                    {tier && <span className={s.tier}>{tier}</span>}
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </Container>
  );
}
