import { Flash, OpButton } from "../ui";
import s from "../ops.module.css";

export const metadata = { title: "Jobs" };
type SP = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function JobsPage({ searchParams }: SP) {
  const sp = await searchParams;
  const back = "/owner-dashboard/ops/jobs";
  return (
    <>
      <div className={s.title}><div><h1>Jobs</h1><p>Run the scheduled exam-deadline reminder and college-recommendation jobs immediately.</p></div></div>
      <Flash sp={sp} />
      <section className={s.card}>
        <h2>Exam deadline reminder</h2>
        <OpButton op="job.examDeadline" back={back} tone="primary">Run now</OpButton>
      </section>
      <section className={s.card}>
        <h2>College recommendation</h2>
        <OpButton op="job.collegeRecommendation" back={back} tone="primary">Run now</OpButton>
      </section>
    </>
  );
}
