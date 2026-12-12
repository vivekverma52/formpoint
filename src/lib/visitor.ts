/**
 * Anonymous visitor id (autofill-service /visitors/*). Browser-safe: no Next or server imports.
 *
 * The id is a random UUID in a first-party cookie. It holds no personal data; the server only links it to an
 * account when the visitor signs in (POST /visitors/link), and only stores contact details someone types into
 * the consent-checked help form. Browsers sending Do Not Track or Global Privacy Control are never tracked.
 */
export const VISITOR_COOKIE = "fp_aid";
export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_AGE = 60 * 60 * 24 * 365;

/** Signed-in areas and one-time-token pages: page views here are never sent. */
export const UNTRACKED = ["/account", "/profile", "/admin", "/applications", "/wallet", "/notifications", "/login", "/register", "/forgot-password", "/reset-password", "/verify-email", "/ui"];
export const isUntracked = (path: string) => UNTRACKED.some((p) => path === p || path.startsWith(`${p}/`));

export function trackingAllowed(): boolean {
  if (typeof navigator === "undefined") return false;
  const nav = navigator as Navigator & { globalPrivacyControl?: boolean };
  return nav.doNotTrack !== "1" && nav.globalPrivacyControl !== true;
}

/** The visitor's id, created on first use. Null when tracking isn't allowed. */
export function visitorId(): string | null {
  if (typeof document === "undefined" || !trackingAllowed()) return null;
  const found = document.cookie.split("; ").find((c) => c.startsWith(`${VISITOR_COOKIE}=`))?.slice(VISITOR_COOKIE.length + 1);
  if (found && UUID_RE.test(found)) return found;
  const id = crypto.randomUUID();
  document.cookie = `${VISITOR_COOKIE}=${id}; Path=/; Max-Age=${MAX_AGE}; SameSite=Lax${location.protocol === "https:" ? "; Secure" : ""}`;
  return id;
}
