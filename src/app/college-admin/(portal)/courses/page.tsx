import { backendFetch } from "@/lib/backend/services";
import { collegeAdminGet, collegeAdminSession } from "@/lib/college-admin";
import { collegeAdminAction } from "../../actions";
import { DataTable, Flash, LoadError } from "../../ui";
import s from "../../college-admin.module.css";

export const metadata = { title: "Courses & fees" };

interface RefOption { id: string; name: string }
type SP = { searchParams: Promise<Record<string, string | string[] | undefined>> };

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
      <div className={s.title}><div><h1>Courses & fees</h1><p>Each course needs a REGISTRATION fee before a student can check out for it.</p></div></div>
      <Flash sp={sp} />

      <div className={s.card}>
        <h2>Add a course</h2>
        <form action={collegeAdminAction} className={s.form}>
          <input type="hidden" name="op" value="course.create" />
          <input type="hidden" name="back" value={back} />
          <input type="hidden" name="institutionId" value={id} />
          <label>Name<input name="name" required maxLength={200} placeholder="B.Tech Computer Science" /></label>
          <label>Degree
            <select name="degreeId" defaultValue="">
              <option value="">(none)</option>
              {degrees.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
          </label>
          <label>Mode
            <select name="mode" required defaultValue="FULL_TIME">
              <option value="FULL_TIME">Full-time</option>
              <option value="PART_TIME">Part-time</option>
              <option value="ONLINE">Online</option>
              <option value="DISTANCE">Distance</option>
            </select>
          </label>
          <label>Duration (months)<input name="durationMonths" type="number" min={1} /></label>
          <label>Intake<input name="intake" type="number" min={1} /></label>
          <label>Admission process
            <select name="admissionProcess" defaultValue="">
              <option value="">(none)</option>
              <option value="ENTRANCE">Entrance exam</option>
              <option value="MERIT">Merit</option>
              <option value="DIRECT">Direct</option>
              <option value="MANAGEMENT_QUOTA">Management quota</option>
            </select>
          </label>
          <label style={{ flexBasis: "100%" }}>Eligibility<textarea name="eligibilityText" maxLength={500} /></label>
          <button type="submit" className={s.btn}>Create course</button>
        </form>
      </div>

      {!courses.ok ? <LoadError message={courses.message} /> : (
        <DataTable rows={courses.data} link={(r) => (r.id ? `/college-admin/courses/${encodeURIComponent(String(r.id))}` : null)} empty="No courses yet." />
      )}
    </>
  );
}
