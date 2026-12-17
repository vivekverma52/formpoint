import { GraduationCap, Plus } from "lucide-react";
import { SectionCard } from "@/components/app-shell/SectionCard";
import { SubmitButton } from "@/components/console/SubmitButton";
import { Alert } from "@/components/shadcn/alert";
import { controlClass } from "@/components/shadcn/control";
import { Input, Label, Select } from "@/components/shadcn/field";
import { backendFetch } from "@/lib/backend/services";
import { collegeAdminGet, collegeAdminSession } from "@/lib/college-admin";
import { cn } from "@/lib/utils";
import { collegeAdminAction } from "../../actions";
import { DataTable, Flash, LoadError } from "../../ui";

export const metadata = { title: "Courses & fees" };

interface RefOption { id: string; name: string }
type SP = { searchParams: Promise<Record<string, string | string[] | undefined>> };

const MODES = [
  { value: "FULL_TIME", label: "Full-time" }, { value: "PART_TIME", label: "Part-time" },
  { value: "ONLINE", label: "Online" }, { value: "DISTANCE", label: "Distance" },
];
const ADMISSION = [
  { value: "", label: "Not set" }, { value: "ENTRANCE", label: "Entrance exam" }, { value: "MERIT", label: "Merit" },
  { value: "DIRECT", label: "Direct" }, { value: "MANAGEMENT_QUOTA", label: "Management quota" },
];

/** GET/POST /colleges/{id}/courses. Fees and qualifying exams are per-course — managed on each course's own detail page, linked from the table below. */
export default async function CoursesPage({ searchParams }: SP) {
  const sp = await searchParams;
  const { token, institutionId } = await collegeAdminSession();
  const id = institutionId as string;
  const back = "/college-admin/courses";

  const [courses, degrees] = await Promise.all([
    collegeAdminGet<Record<string, unknown>[]>("autofill", `/colleges/${id}/courses`, token),
    backendFetch<RefOption[]>("autofill", "/ref/degrees", { token }).catch(() => [] as RefOption[]),
  ]);

  return (
    <>
      <h1 className="sr-only">Courses & fees</h1>
      <Flash sp={sp} />
      <Alert tone="info" className="mb-5">Each course needs a <b>registration fee</b> before a student can pay for it through FormPoint.</Alert>

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_380px]">
        <SectionCard icon={<GraduationCap />} title="Your courses"
          description={courses.ok ? `${courses.data.length} course${courses.data.length === 1 ? "" : "s"} · open one to set its fees and the exams it accepts` : undefined}>
          {!courses.ok ? <LoadError message={courses.message} /> : (
            <DataTable rows={courses.data} link={(r) => (r.id ? `/college-admin/courses/${encodeURIComponent(String(r.id))}` : null)}
              columns={courses.data.some((c) => "name" in c) ? ["name", "mode", "durationMonths", "intake", "status"].filter((k) => courses.data.some((c) => k in c)) : undefined}
              empty="No courses yet. Add your first one with the form." />
          )}
        </SectionCard>

        <SectionCard icon={<Plus />} tone="violet" title="Add a course" delay={0.14}>
          <form action={collegeAdminAction} className="grid gap-4">
            <input type="hidden" name="op" value="course.create" />
            <input type="hidden" name="back" value={back} />
            <input type="hidden" name="institutionId" value={id} />
            <Input label="Course name" name="name" required maxLength={200} placeholder="B.Tech Computer Science" />
            <Select label="Degree" name="degreeId" defaultValue="" options={[{ value: "", label: "Not set" }, ...degrees.map((d) => ({ value: d.id, label: d.name }))]} />
            <div className="grid grid-cols-2 gap-3">
              <Select label="Mode" name="mode" required defaultValue="FULL_TIME" options={MODES} />
              <Select label="Admission" name="admissionProcess" defaultValue="" options={ADMISSION} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Input label="Duration (months)" name="durationMonths" type="number" min={1} placeholder="48" />
              <Input label="Seats (intake)" name="intake" type="number" min={1} placeholder="120" />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="eligibilityText">Eligibility</Label>
              <textarea id="eligibilityText" name="eligibilityText" maxLength={500} rows={3} placeholder="e.g. 10+2 with PCM, 60% aggregate"
                className={cn(controlClass, "h-auto min-h-[84px] resize-y py-2")} />
            </div>
            <SubmitButton pendingText="Creating…" className="justify-self-start"><Plus aria-hidden /> Create course</SubmitButton>
          </form>
        </SectionCard>
      </div>
    </>
  );
}
