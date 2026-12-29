import type { Metadata } from "next";
import { getMe } from "@/lib/account";
import { getRef } from "@/lib/profile";
import { LoadNotice } from "../LoadReason";
import { loadProfile } from "../load";
import { PersonalForm } from "../ProfileForms";

export const metadata: Metadata = { title: "Student and parents" };
export const dynamic = "force-dynamic";

export default async function PersonalPage() {
  const [{ token, profile, unavailable, reason }, states, categories] = await Promise.all([loadProfile(), getRef("states"), getRef("categories")]);
  // A new student has no profile yet, but gave a mobile number when registering.
  const phone = profile?.phone ?? (await getMe(token).catch(() => null))?.phone ?? "";
  // Don't render the form: it's a full overwrite, and saving a blank form would erase stored details.
  return unavailable
    ? <LoadNotice reason={reason}>Your details couldn&apos;t be loaded right now, so editing is paused to avoid overwriting them. Please refresh in a moment.</LoadNotice>
    : <PersonalForm p={profile} phone={phone} states={states} categories={categories} />;
}
