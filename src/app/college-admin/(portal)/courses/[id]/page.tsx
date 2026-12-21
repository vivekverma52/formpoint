import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import { PageHeader } from "@/components/app-shell/PageHeader";
import { collegeAdminGet, collegeAdminSession } from "@/lib/college-admin";
import { LoadError } from "../../../ui";
import { FeesEditor } from "./FeesEditor";
import { QualifyingExamsEditor } from "./QualifyingExamsEditor";

export const metadata = { title: "Course" };

interface FeeRowDto { academicYear: string; categoryCode: string | null; quota: string; yearOfStudy: number; component: string; amountPaise: number; isRefundable: boolean }
interface QualifyingExamDto { examCode: string; minScore: number | null; notes: string | null }

const pretty = (v: unknown) => (typeof v === "string" && v ? v.charAt(0) + v.slice(1).toLowerCase().replace(/_/g, " ") : null);

export default async function CourseDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: courseId } = await params;
  const { token, institutionId } = await collegeAdminSession();
  const institution = institutionId as string;

  const [fees, exams, courses] = await Promise.all([
    collegeAdminGet<FeeRowDto[]>("autofill", `/colleges/${institution}/courses/${courseId}/fees`, token),
    collegeAdminGet<QualifyingExamDto[]>("autofill", `/colleges/${institution}/courses/${courseId}/qualifying-exams`, token),
    // Only for the heading (the course's name and mode); the page works without it.
    collegeAdminGet<Record<string, unknown>[]>("autofill", `/colleges/${institution}/courses`, token),
  ]);
  const course = courses.ok ? courses.data.find((c) => String(c.id) === courseId) : undefined;
  const name = typeof course?.name === "string" && course.name ? course.name : "Course";
  const facts = [pretty(course?.mode), typeof course?.durationMonths === "number" ? `${course.durationMonths} months` : null, typeof course?.intake === "number" ? `${course.intake} seats` : null].filter(Boolean);

  return (
    <>
      <Link href="/college-admin/courses" className="mb-4 inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground">
        <ChevronLeft className="size-4" aria-hidden /> All courses
      </Link>
      <PageHeader eyebrow="Course" title={name} description={facts.length ? facts.join(" · ") : "Fees and the entrance exams this course accepts."} />
      <div className="grid gap-5">
        {!fees.ok ? <LoadError message={fees.message} /> : <FeesEditor institutionId={institution} courseId={courseId} initial={fees.data} />}
        {!exams.ok ? <LoadError message={exams.message} /> : <QualifyingExamsEditor institutionId={institution} courseId={courseId} initial={exams.data} />}
      </div>
    </>
  );
}
