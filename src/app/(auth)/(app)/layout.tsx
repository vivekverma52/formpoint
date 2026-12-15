import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import "@/styles/app.css";
import { AppShell } from "@/components/app-shell/AppShell";
import { getMe } from "@/lib/account";
import { getAccessToken, getSessionClaims } from "@/lib/backend/session";
import { completeness, getProfile } from "@/lib/profile";
import { bonusPaid, getWallet, getWalletTransactions } from "@/lib/wallet";

const ADMIN = ["OPS", "DATA_TEAM", "SUPER_ADMIN"];

/**
 * Shared frame for every signed-in page (profile, account, wallet, notifications). Loads what the sidebar
 * shows: who's signed in (/account/me; the access token carries no name or email), profile completion,
 * wallet points and whether the profile bonus is paid.
 * Each call fails soft (the sidebar hides that bit). Reads are cached per request, so pages reuse them.
 */
export default async function SignedInLayout({ children }: { children: ReactNode }) {
  const token = await getAccessToken();
  if (!token) redirect("/login");
  const [claims, me, profile, wallet, tx] = await Promise.all([
    getSessionClaims(),
    getMe(token).catch(() => null),
    getProfile(token).then((p) => ({ p })).catch(() => null),
    getWallet(token),
    getWalletTransactions(token),
  ]);
  const name = me?.displayName ?? (typeof claims?.name === "string" ? claims.name : null);
  const email = me?.email ?? claims?.email ?? null;
  const roles = me?.roles ?? claims?.roles ?? [];
  return (
    <AppShell
      user={{ name, email, isAdmin: roles.some((r) => ADMIN.includes(r)) }}
      percent={profile ? completeness(profile.p).percent : null}
      points={wallet?.pointsBalance ?? null}
      bonusEarned={bonusPaid(tx)}
    >
      {children}
    </AppShell>
  );
}
