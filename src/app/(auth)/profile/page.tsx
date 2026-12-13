import { LoadReason } from "./LoadReason";
import Link from "next/link";
import { completeness } from "@/lib/profile";
import { loadProfile } from "./load";
import s from "./profile.module.css";

export const dynamic = "force-dynamic";

export default async function ProfileOverview() {
  const { profile, unavailable, reason } = await loadProfile();
  const c = completeness(profile);
  const pct = c.percent;
  return (
    <>
      {unavailable && <p className={s.notice} role="status">Your profile couldn&apos;t be loaded right now. Please refresh in a moment.<LoadReason reason={reason} /></p>}
      <section className={s.card} aria-labelledby="progress-title">
        <div className={s.cardHead}>
          <div>
            <h2 id="progress-title">{c.done === c.total ? "Your profile is ready" : "Complete your profile"}</h2>
            <p>{c.done === c.total ? "FormPoint can now fill most exam and college forms for you." : "These are what most forms ask for. The more you add, the more we can fill for you."}</p>
          </div>
        </div>
        <div className={s.progress}>
          <div className={s.bar} role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Profile completeness"><span style={{ width: `${pct}%` }} /></div>
          <span className={s.muted}>{c.percent}% complete · {c.done} of {c.total} sections done</span>
        </div>
        <ul className={s.checklist}>
          {c.items.map((i) => (
            <li key={i.key}>
              <Link href={i.href}>
                <span className={s.tick} data-done={i.done} aria-hidden>{i.done ? "✓" : "•"}</span>
                {i.label}
                {!i.done && <span className={s.todo}>Add</span>}
                <span className="sr-only">{i.done ? "(done)" : "(not done)"}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
