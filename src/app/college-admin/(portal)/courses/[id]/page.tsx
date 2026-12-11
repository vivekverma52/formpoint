import { collegeAdminGet, collegeAdminSession } from "@/lib/college-admin";
import { LoadError } from "../../../ui";
import s from "../../../college-admin.module.css";
import { FeesEditor } from "./FeesEditor";
import { QualifyingExamsEditor } from "./QualifyingExamsEditor";

export const metadata = { title: "Course" };

interface FeeRowDto { academicYear: string; categoryCode: string | null; quota: string; yearOfStudy: number; component: string; amountPaise: number; isRefundable: boolean }
interface QualifyingExamDto { examCode: string; minScore: number | null; notes: string | null }

export default async function CourseDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: courseId } = await params;
  const { token, institutionId } = await collegeAdminSession();
  const institution = institutionId as string;

  const [fees, exams] = await Promise.all([
    collegeAdminGet<FeeRowDto[]>("autofill", `/colleges/${institution}/courses/${courseId}/fees`, token),
    collegeAdminGet<QualifyingExamDto[]>("autofill", `/colleges/${institution}/courses/${courseId}/qualifying-exams`, token),
  ]);

  return (
    <>
      <div className={s.title}><div><h1>Course fees & exams</h1><p>Amounts are in ₹ — the service stores paise, this converts both ways.</p></div></div>
      {!fees.ok ? <LoadError message={fees.message} /> : <FeesEditor institutionId={institution} courseId={courseId} initial={fees.data} />}
      {!exams.ok ? <LoadError message={exams.message} /> : <QualifyingExamsEditor institutionId={institution} courseId={courseId} initial={exams.data} />}
    </>
  );
}
