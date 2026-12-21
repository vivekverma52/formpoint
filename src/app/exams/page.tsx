import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs, Container, EmptyState, PageHeader } from "@/components/ui";
import { FormStatus } from "@/components/forms/FormStatus";
import { FORM_DATES } from "@/lib/data/form-dates";
import { examName, getExams } from "@/lib/exams";
import { examWindow } from "@/lib/form-merge";
import { formState, keyDate } from "@/lib/form-status";
import type { ExamSummary } from "@/lib/backend/types";
import { formatDate, pretty, tierText } from "./format";
import s from "./exams.module.css";

export const revalidate = 1800;

export const metadata: Metadata = {
  title: "Entrance exams — form dates, eligibility and documents",
  description: "Every major entrance exam: when the application form opens and closes, the exam date, eligibility and the documents you need.",
  alternates: { canonical: "/exams" },
};

/** Open forms first (closing soonest on top), then upcoming, closed, and exams with no form dates. */
const ORDER = { closing: 0, open: 1, upcoming: 2, closed: 3 } as const;
function sortExams(list: ExamSummary[]) {
  const now = Date.now();
  return list
    .map((e) => { const form = examWindow(e, FORM_DATES); const st = formState(form, now); return { e, form, rank: st ? ORDER[st] : 4, at: keyDate(form, now) ?? Infinity }; })
    .sort((a, b) => a.rank - b.rank || (a.at === b.at ? 0 : a.rank === ORDER.closed ? b.at - a.at : a.at - b.at) || examName(a.e).localeCompare(examName(b.e)));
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
          {sortExams(exams).map(({ e, form }) => {
            const tier = tierText(e);
            return (
              <li key={e.code}>
                <Link href={`/exams/${encodeURIComponent(e.code)}`} className={s.card}>
                  <div className={s.top}>
                    <div>
                      <div className={s.name}>{examName(e)}</div>
                      <div className={s.by}>{e.conductedBy}</div>
                    </div>
                    <FormStatus opens={form.opens} closes={form.closes} status={form.status} />
                  </div>
                  <dl className={s.dates}>
                    {formatDate(form.opens) && <><dt>Form opens</dt><dd>{formatDate(form.opens)}</dd></>}
                    {formatDate(form.closes) && <><dt>Form closes</dt><dd>{formatDate(form.closes)}</dd></>}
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
