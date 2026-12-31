import type { Metadata } from "next";
import { AccountSettings } from "../AccountOverview";
import { loadProfile } from "../load";

export const metadata: Metadata = { title: "Account settings" };
export const dynamic = "force-dynamic";

export default async function AccountPage() {
  const { token } = await loadProfile();
  return <AccountSettings token={token} />;
}
