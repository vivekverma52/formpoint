import { LoadReason } from "../LoadReason";
import type { Metadata } from "next";
import { getRef } from "@/lib/profile";
import { loadProfile } from "../load";
import { AddressForm } from "../ProfileForms";
import s from "../profile.module.css";

export const metadata: Metadata = { title: "Address" };
export const dynamic = "force-dynamic";

export default async function AddressPage() {
  const [{ profile, unavailable, reason }, states] = await Promise.all([loadProfile(), getRef("states")]);
  const permanent = profile?.addresses.find((a) => a.type === "PERMANENT") ?? null;
  const correspondence = profile?.addresses.find((a) => a.type === "CORRESPONDENCE") ?? null;
  if (unavailable) return <p className={s.notice} role="status">Your addresses couldn&apos;t be loaded right now. Please refresh in a moment.<LoadReason reason={reason} /></p>;
  return (
    <>
      <section className={s.card} aria-labelledby="perm-title">
        <div className={s.cardHead}><div><h2 id="perm-title">Permanent address</h2><p>As on your domicile or ID documents.</p></div></div>
        <AddressForm type="PERMANENT" a={permanent} states={states} />
      </section>
      <section className={s.card} aria-labelledby="corr-title">
        <div className={s.cardHead}><div><h2 id="corr-title">Correspondence address</h2><p>Where you receive post, if different.</p></div></div>
        <AddressForm type="CORRESPONDENCE" a={correspondence} states={states} copyFrom={permanent} />
      </section>
    </>
  );
}
