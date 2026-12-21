"use server";
/**
 * "Connect extension" (login-bridge fix): the FormPoint Autofill browser
 * extension can no longer read this site's session directly -- tokens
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
import { getAccessToken } from "@/lib/backend/session";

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
  | { ok: false; error: string };

export async function connectExtensionAction(): Promise<ConnectExtensionResult> {
  const token = await getAccessToken({ refresh: true });
  if (!token) {
    return { ok: false, error: "Your session has expired. Please sign in again and retry." };
  }
  try {
    const { code } = await backendFetch<ExtensionCodeResponse>("auth", "/account/extension-code", { method: "POST", token });
    const tokenResponse = await backendFetch<TokenResponse>("auth", "/auth/extension-code/exchange", { method: "POST", body: { code } });
    return { ok: true, tokenResponse };
  } catch (e) {
    if (e instanceof ApiError && e.status >= 500) {
      return { ok: false, error: "This is temporarily unavailable. Please try again in a moment." };
    }
    return { ok: false, error: "Couldn't connect the extension. Please try again." };
  }
}
