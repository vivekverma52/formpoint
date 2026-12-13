import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import type { completeness } from "@/lib/profile";
import s from "./profile.module.css";

type Completeness = ReturnType<typeof completeness>;

/** "Profile 62% complete" header shown on every profile tab: ring, next step, one bar segment per section. */
export function ProfileMeter({ c }: { c: Completeness }) {
  const ready = c.percent >= 100;
  return (
    <section className={s.meter} aria-label={`Profile ${c.percent}% complete`}>
      <div className={s.meterRing} style={{ "--p": c.percent } as React.CSSProperties} role="progressbar"
        aria-valuenow={c.percent} aria-valuemin={0} aria-valuemax={100} aria-label="Profile completeness">
        <b className="num">{c.percent}<small>%</small></b>
      </div>
      <div className={s.meterBody}>
        <div className={s.meterTop}>
          <strong>{ready ? "Your profile is complete" : `Your profile is ${c.percent}% complete`}</strong>
          {!ready && c.next && (
            <Link href={c.next.href} className={s.meterNext}>
              Next: {c.next.label} <Icon name="arrowRight" size={14} />
            </Link>
          )}
        </div>
        <ol className={s.segments}>
          {c.items.map((i) => (
            <li key={i.key} title={`${i.label}: ${Math.round(i.score * 100)}%`}>
              <Link href={i.href} aria-label={`${i.label}, ${Math.round(i.score * 100)}% filled`}>
                <span className={s.segBar}><span style={{ width: `${Math.round(i.score * 100)}%` }} data-done={i.done} /></span>
                <span className={s.segLabel}>{i.done && <Icon name="check" size={12} />}{i.label}</span>
              </Link>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
