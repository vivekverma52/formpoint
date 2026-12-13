import "server-only";
import { redirect } from "next/navigation";
import { ApiError } from "@/lib/backend/services";
import { getAccessToken } from "@/lib/backend/session";
import { getProfile } from "@/lib/profile";
import type { AutofillProfile } from "@/lib/backend/types";

/**
 * Loads the signed-in student's profile for a profile page. Middleware has already ensured a session
 * (refreshing an expired access token). `unavailable` means the service couldn't be reached or refused;
 * `reason` is a short code ("HTTP 500: …") shown in the notice so support can tell what went wrong.
 */
export async function loadProfile(): Promise<{ token: string; profile: AutofillProfile | null; unavailable: boolean; reason: string | null }> {
  const token = await getAccessToken();
  if (!token) redirect("/login?next=/profile");
  try {
    return { token, profile: await getProfile(token), unavailable: false, reason: null };
  } catch (e) {
    const reason = e instanceof ApiError ? `HTTP ${e.status}: ${e.message}` : e instanceof Error ? e.message : "unknown error";
    console.error("[profile] GET /autofill-profile failed:", reason, e instanceof ApiError ? JSON.stringify(e.body) : "");
    return { token, profile: null, unavailable: true, reason };
  }
}
