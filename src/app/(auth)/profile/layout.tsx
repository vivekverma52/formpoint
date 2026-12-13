import type { Metadata } from "next";
import type { ReactNode } from "react";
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
  const { profile, unavailable } = await loadProfile();
  return (
    <div className={s.page}>
      <div className={s.head}>
        <h1>My profile</h1>
        <p>Fill this once. FormPoint uses it to fill exam and college forms for you.</p>
      </div>
      {!unavailable && <ProfileMeter c={completeness(profile)} />}
      <ProfileTabs />
      {children}
    </div>
  );
}
