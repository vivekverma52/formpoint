import { LoadReason } from "../LoadReason";
import type { Metadata } from "next";
import { getRef } from "@/lib/profile";
import { EDUCATION_LEVELS } from "@/lib/profile-options";
import { loadProfile } from "../load";
import { EducationForm } from "../ProfileForms";
import s from "../profile.module.css";

export const metadata: Metadata = { title: "Education" };
export const dynamic = "force-dynamic";

export default async function EducationPage() {
  const [{ profile, unavailable, reason }, boards] = await Promise.all([loadProfile(), getRef("boards")]);
  if (unavailable) return <p className={s.notice} role="status">Your education details couldn&apos;t be loaded right now. Please refresh in a moment.<LoadReason reason={reason} /></p>;
  return (
    <section className={s.card} aria-labelledby="edu-title">
      <div className={s.cardHead}><div><h2 id="edu-title">Education</h2><p>Add each level you&apos;ve completed or are appearing for.</p></div></div>
      {EDUCATION_LEVELS.map((l, i) => {
        const e = profile?.education.find((x) => x.level === l.level) ?? null;
        const done = Boolean(e?.passingYear);
        return (
          <details key={l.level} className={s.level} open={(!done && i < 2) || undefined}>
            <summary>{l.label}<span className={s.status} data-done={done}>{done ? `Passed ${e?.passingYear}` : "Not added"}</span></summary>
            <EducationForm level={l.level} board={l.board} e={e} boards={boards} />
          </details>
        );
      })}
    </section>
  );
}
