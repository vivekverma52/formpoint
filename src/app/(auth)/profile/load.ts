import "server-only";
import { redirect } from "next/navigation";
import { backendFetch } from "@/lib/backend/services";
import { getAccessToken } from "@/lib/backend/session";
import { getProfile } from "@/lib/profile";
import type { AccountMe, AutofillProfile } from "@/lib/backend/types";

/**
 * Loads the signed-in student's profile for a profile page. Middleware has already ensured a session
 * (refreshing an expired access token). `unavailable` means the service couldn't be reached.
 *
 * `accountName`: only fetched when there's no autofill profile yet (a
 * brand-new account) -- a Google sign-up never ran the password-registration
 * form that asks for a name, so without this the "Full name" field on
 * /profile/personal would start out blank for those students even though
 * Google already told us their name. Not fetched otherwise, since an
 * existing profile already has its own fullName to prefill from.
 */
export async function loadProfile(): Promise<{ token: string; profile: AutofillProfile | null; unavailable: boolean; accountName: string | null }> {
  const token = await getAccessToken();
  if (!token) redirect("/login?next=/profile");
  try {
    const profile = await getProfile(token);
    let accountName: string | null = null;
    if (!profile) {
      try {
        const me = await backendFetch<AccountMe>("auth", "/account/me", { token });
        accountName = me.displayName;
      } catch { /* best-effort prefill only */ }
    }
    return { token, profile, unavailable: false, accountName };
  } catch {
    return { token, profile: null, unavailable: true, accountName: null };
  }
}
