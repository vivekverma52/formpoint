import "server-only";
import { redirect } from "next/navigation";
import { ApiError } from "@/lib/backend/services";
import { getAccessToken, getRefreshToken } from "@/lib/backend/session";
import { refreshTokens } from "@/lib/backend/session-core";
import { getProfile } from "@/lib/profile";
import type { AutofillProfile } from "@/lib/backend/types";

const describe = (e: unknown) => e instanceof ApiError ? `HTTP ${e.status}: ${e.message}` : e instanceof Error ? e.message : "unknown error";

/**
 * Loads the signed-in student's profile for a profile page. Middleware has already ensured a fresh session.
 * If the service still rejects the access token (401), it is renewed once from the refresh token and the call
 * retried; the new token is returned so the page's other calls use it too. (A server component can't save
 * cookies, so the browser keeps the old one until middleware renews it on the next navigation.)
 * `unavailable` means the profile couldn't be read; `reason` ("HTTP 500: …") is shown in the notice.
 */
export async function loadProfile(): Promise<{ token: string; profile: AutofillProfile | null; unavailable: boolean; reason: string | null }> {
  let token = await getAccessToken();
  if (!token) redirect("/login?next=/profile");
  try {
    return { token, profile: await getProfile(token), unavailable: false, reason: null };
  } catch (e) {
    if (e instanceof ApiError && e.status === 401) {
      const rt = await getRefreshToken();
      const fresh = rt ? await refreshTokens(rt) : null;
      if (!fresh) redirect("/login?next=/profile"); // refresh token expired or revoked: sign in again
      token = fresh.access_token;
      try {
        return { token, profile: await getProfile(token), unavailable: false, reason: null };
      } catch (e2) {
        e = e2;
      }
    }
    const reason = describe(e);
    console.error("[profile] GET /autofill-profile failed:", reason, e instanceof ApiError ? JSON.stringify(e.body) : "");
    return { token, profile: null, unavailable: true, reason };
  }
}
