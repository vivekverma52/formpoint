/**
 * Super Admin / owner dashboard session helpers.
 * Auth is skipped for now so the UI can be demoed with dummy data.
 * Wire SUPER_ADMIN checks + login redirect back when APIs land.
 */
import "server-only";
import { getAccessToken, getSessionClaims } from "./backend/session";
import { dummyProfile } from "@/components/superadmin/dummy-data";

export async function ownerSession() {
  const token = await getAccessToken();
  const claims = token ? await getSessionClaims() : null;
  const email = claims?.email ?? "owner@formpoint.in";
  const name =
    (typeof claims?.name === "string" && claims.name) ||
    (claims?.email ? email.split("@")[0]?.replace(/[._]/g, " ") : null) ||
    dummyProfile.name;
  return {
    token: token ?? "",
    user: {
      name: String(name).replace(/\b\w/g, (c) => c.toUpperCase()),
      email,
      role: claims?.roles?.includes("SUPER_ADMIN") ? "Super Admin" : "Super Admin",
    },
  };
}
