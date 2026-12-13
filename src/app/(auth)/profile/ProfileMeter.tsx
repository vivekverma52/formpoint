import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import { PROFILE_BONUS_POINTS } from "@/lib/backend/types";
import type { completeness } from "@/lib/profile";
import s from "./profile.module.css";

type Completeness = ReturnType<typeof completeness>;

/** "Profile 62% complete" header shown on every profile tab: ring, reward hint, next step, one bar per section. */
export function ProfileMeter({ c, bonusEarned }: { c: Completeness; bonusEarned: boolean | null }) {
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
        {/* One-time payment-service bonus (PROFILE_COMPLETION credit), paid on the save that completes the profile. */}
        {bonusEarned === null ? null : bonusEarned ? (
          <Link href="/wallet" className={s.reward} data-earned>
            <Icon name="award" size={16} />
            <span><b>{PROFILE_BONUS_POINTS} points</b> earned for completing your profile.</span>
            <span className={s.rewardCta}>View wallet <Icon name="arrowRight" size={13} /></span>
          </Link>
        ) : ready ? (
          <p className={s.reward}>
            <Icon name="award" size={16} />
            <span>Your profile is complete. Save any section once more to collect your <b>{PROFILE_BONUS_POINTS} wallet points</b>.</span>
          </p>
        ) : (
          <p className={s.reward}>
            <Icon name="award" size={16} />
            <span>Complete your profile to earn <b>{PROFILE_BONUS_POINTS} wallet points</b>, worth ₹{PROFILE_BONUS_POINTS} off college registration fees.</span>
          </p>
        )}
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
