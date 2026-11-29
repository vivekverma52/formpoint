import "server-only";
import { redirect } from "next/navigation";
import { getAccessToken } from "@/lib/backend/session";
import { getProfile } from "@/lib/profile";
import type { AutofillProfile } from "@/lib/backend/types";

/**
 * Loads the signed-in student's profile for a profile page. Middleware has already ensured a session
 * (refreshing an expired access token). `unavailable` means the service couldn't be reached.
 */
export async function loadProfile(): Promise<{ token: string; profile: AutofillProfile | null; unavailable: boolean }> {
  const token = await getAccessToken();
  if (!token) redirect("/login?next=/profile");
  try {
    return { token, profile: await getProfile(token), unavailable: false };
  } catch {
    return { token, profile: null, unavailable: true };
  }
}
