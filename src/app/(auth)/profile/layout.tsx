import type { Metadata } from "next";
import type { ReactNode } from "react";
import { ProfileTabs } from "./ProfileTabs";
import s from "./profile.module.css";

export const metadata: Metadata = { title: { default: "My profile", template: "%s · My profile" }, robots: { index: false, follow: false } };

/** Student profile: filled once, used by the FormPoint extension to fill every exam and college form. */
export default function ProfileLayout({ children }: { children: ReactNode }) {
  return (
    <div className={s.page}>
      <div className={s.head}>
        <h1>My profile</h1>
        <p>Fill this once. FormPoint uses it to fill exam and college forms for you.</p>
      </div>
      <ProfileTabs />
      {children}
    </div>
  );
}
