import { LoadReason } from "../LoadReason";
import type { Metadata } from "next";
import { getRef } from "@/lib/profile";
import { loadProfile } from "../load";
import { PersonalForm } from "../ProfileForms";
import s from "../profile.module.css";

export const metadata: Metadata = { title: "Personal details" };
export const dynamic = "force-dynamic";

export default async function PersonalPage() {
  const [{ profile, unavailable, reason }, states, categories] = await Promise.all([loadProfile(), getRef("states"), getRef("categories")]);
  return (
    <section className={s.card} aria-labelledby="personal-title">
      <div className={s.cardHead}>
        <div><h2 id="personal-title">Personal details</h2><p>Use the spellings on your Class 10 marksheet; forms check them against it.</p></div>
      </div>
      {unavailable
        // Don't render the form: it's a full overwrite, and saving a blank form would erase stored details.
        ? <p className={s.notice} role="status">Your details couldn&apos;t be loaded right now, so editing is paused to avoid overwriting them. Please refresh in a moment.<LoadReason reason={reason} /></p>
        : <PersonalForm p={profile} states={states} categories={categories} />}
    </section>
  );
}
