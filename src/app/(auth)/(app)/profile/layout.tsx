import type { Metadata } from "next";
import type { ReactNode } from "react";
import { PageHeader } from "@/components/app-shell/PageHeader";
import { completeness } from "@/lib/profile";
import { bonusPaid, getWalletTransactions } from "@/lib/wallet";
import { loadProfile } from "./load";
import { ProfileMeter } from "./ProfileMeter";
import { ProfileTabs } from "./ProfileTabs";

export const metadata: Metadata = { title: { default: "My profile", template: "%s · My profile" }, robots: { index: false, follow: false } };

/**
 * Student profile: filled once, used by the FormPoint extension to fill every exam and college form.
 * The completion meter re-renders after each save (actions revalidate "/profile" as a layout).
 */
export default async function ProfileLayout({ children }: { children: ReactNode }) {
  const { token, profile, unavailable } = await loadProfile();
  // Has the one-time profile bonus been paid? (null when the wallet can't be read: the hint is then hidden.)
  const bonusEarned = bonusPaid(await getWalletTransactions(token));
  return (
    <div className="grid gap-5">
      <PageHeader eyebrow="Autofill profile" title="My profile" description="Fill this once. FormPoint uses it to fill exam and college forms for you." className="mb-1" />
      {!unavailable && <ProfileMeter c={completeness(profile)} bonusEarned={bonusEarned} />}
      <ProfileTabs />
      <div className="grid gap-5">{children}</div>
    </div>
  );
}
