import { UserRound } from "lucide-react";
import type { Metadata } from "next";
import { SectionCard } from "@/components/app-shell/SectionCard";
import { getRef } from "@/lib/profile";
import { ConnectExtensionButton } from "../../account/ConnectExtensionButton";
import { AccountSettings } from "../AccountOverview";
import { LoadNotice } from "../LoadReason";
import { loadProfile } from "../load";
import { PersonalForm } from "../ProfileForms";

export const metadata: Metadata = { title: "Personal details" };
export const dynamic = "force-dynamic";

export default async function PersonalPage() {
  const [{ token, profile, unavailable, reason }, states, categories] = await Promise.all([loadProfile(), getRef("states"), getRef("categories")]);
  return (
    <>
    {/* The extension fills forms from this profile, so connecting it is the first thing on the page. */}
    <ConnectExtensionButton />
    <SectionCard id="personal" icon={<UserRound />} title="Personal details" description="Use the spellings on your Class 10 marksheet; forms check them against it.">
      {unavailable
        // Don't render the form: it's a full overwrite, and saving a blank form would erase stored details.
        ? <LoadNotice reason={reason}>Your details couldn&apos;t be loaded right now, so editing is paused to avoid overwriting them. Please refresh in a moment.</LoadNotice>
        : <PersonalForm p={profile} states={states} categories={categories} />}
    </SectionCard>
    {/* Account settings live here too, below the personal form. */}
    <AccountSettings token={token} />
    </>
  );
}
