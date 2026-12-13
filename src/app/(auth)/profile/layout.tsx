import type { Metadata } from "next";
import type { ReactNode } from "react";
import { backendFetch } from "@/lib/backend/services";
import type { WalletTransaction } from "@/lib/backend/types";
import { completeness } from "@/lib/profile";
import { loadProfile } from "./load";
import { ProfileMeter } from "./ProfileMeter";
import { ProfileTabs } from "./ProfileTabs";
import s from "./profile.module.css";

export const metadata: Metadata = { title: { default: "My profile", template: "%s · My profile" }, robots: { index: false, follow: false } };

/**
 * Student profile: filled once, used by the FormPoint extension to fill every exam and college form.
 * The completion meter re-renders after each save (actions revalidate "/profile" as a layout).
 */
export default async function ProfileLayout({ children }: { children: ReactNode }) {
  const { token, profile, unavailable } = await loadProfile();
  // Has the one-time profile bonus been paid? (null when the wallet can't be read: the hint is then hidden.)
  const bonusEarned = await backendFetch<{ transactions?: WalletTransaction[] }>("payment", "/wallet/transactions", { token })
    .then((r) => (r?.transactions ?? []).some((t) => t.referenceType === "PROFILE_COMPLETION"))
    .catch(() => null);
  return (
    <div className={s.page}>
      <div className={s.head}>
        <h1>My profile</h1>
        <p>Fill this once. FormPoint uses it to fill exam and college forms for you.</p>
      </div>
      {!unavailable && <ProfileMeter c={completeness(profile)} bonusEarned={bonusEarned} />}
      <ProfileTabs />
      {children}
    </div>
  );
}
