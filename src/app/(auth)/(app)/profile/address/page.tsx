import { Home, Mailbox } from "lucide-react";
import type { Metadata } from "next";
import { SectionCard } from "@/components/app-shell/SectionCard";
import { getRef } from "@/lib/profile";
import { LoadNotice } from "../LoadReason";
import { loadProfile } from "../load";
import { AddressForm } from "../ProfileForms";

export const metadata: Metadata = { title: "Address" };
export const dynamic = "force-dynamic";

export default async function AddressPage() {
  const [{ profile, unavailable, reason }, states] = await Promise.all([loadProfile(), getRef("states")]);
  const permanent = profile?.addresses.find((a) => a.type === "PERMANENT") ?? null;
  const correspondence = profile?.addresses.find((a) => a.type === "CORRESPONDENCE") ?? null;
  if (unavailable) return <LoadNotice reason={reason}>Your addresses couldn&apos;t be loaded right now. Please refresh in a moment.</LoadNotice>;
  return (
    <>
      <SectionCard id="perm" icon={<Home />} title="Permanent address" description="As on your domicile or ID documents.">
        <AddressForm type="PERMANENT" a={permanent} states={states} />
      </SectionCard>
      <SectionCard id="corr" icon={<Mailbox />} tone="violet" title="Correspondence address" description="Where you receive post, if different." delay={0.16}>
        <AddressForm type="CORRESPONDENCE" a={correspondence} states={states} copyFrom={permanent} />
      </SectionCard>
    </>
  );
}
