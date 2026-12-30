"use server";
/**
 * Connects the browser extension (used by /connect-extension): it
 * can't read this site's session directly -- tokens
 * live only in httpOnly cookies (see lib/backend/session-core.ts), which
 * no content script can read, by design. Mints a short-lived, single-use
 * code from the caller's own session (auth-service's POST
 * /account/extension-code) and immediately redeems it (POST
 * /auth/extension-code/exchange) server-side, in the same request --
 * the code itself never leaves the server. The resulting token pair is
 * the extension's own, independent of this web session: revoking one
 * never touches the other.
 *
 * The final token pair is returned to the client purely so it can be
 * handed to the extension via the existing `formpoint-portal-login`
 * window event (see extension/src/content/portal-login-bridge.js) --
 * that hop is unavoidable no matter where the code-exchange happens, the
 * same way the Google sign-in return page (app/(auth)/login/google)
 * briefly holds a real token in page JS before moving it into a cookie.
 */
import { ApiError, backendFetch } from "@/lib/backend/services";
import { clearSession, getAccessToken, isSignedIn } from "@/lib/backend/session";

interface ExtensionCodeResponse {
  code: string;
  expiresInSeconds: number;
}

interface TokenResponse {
  access_token: string;
  refresh_token: string;
  expires_in: number;
}

export type ConnectExtensionResult =
  | { ok: true; tokenResponse: TokenResponse }
  | { ok: false; error: string; signedOut: boolean };

export async function connectExtensionAction(): Promise<ConnectExtensionResult> {
  const token = await getAccessToken({ refresh: true });
  if (!token) {
    return { ok: false, error: "Your session has expired. Please sign in again and retry.", signedOut: !(await isSignedIn()) };
  }
  try {
    const { code } = await backendFetch<ExtensionCodeResponse>("auth", "/account/extension-code", { method: "POST", token });
    const tokenResponse = await backendFetch<TokenResponse>("auth", "/auth/extension-code/exchange", { method: "POST", body: { code } });
    return { ok: true, tokenResponse };
  } catch (e) {
    if (e instanceof ApiError && e.status === 401) {
      // The session was ended elsewhere, for example by a password change: retrying can't help, signing in can.
      await clearSession();
      return { ok: false, error: "Your session has expired. Please sign in again and retry.", signedOut: true };
    }
    if (e instanceof ApiError && e.status >= 500) {
      return { ok: false, error: "This is temporarily unavailable. Please try again in a moment.", signedOut: false };
    }
    return { ok: false, error: "Couldn't connect the extension. Please try again.", signedOut: false };
  }
}
