"use client";

import { useEffect, useRef } from "react";
import { isConnectingExtension } from "../../connect-extension/remember";

/**
 * Reads the tokens auth-service put in the URL fragment, wipes them from the address bar at once (so they
 * aren't kept in history or shared by copy-paste), and posts them to /api/session, which keeps them in
 * httpOnly cookies. A full page load follows so the header picks up the new session.
 */
export function GoogleLanding() {
  const done = useRef(false);

  useEffect(() => {
    if (done.current) return; // StrictMode runs effects twice in dev
    done.current = true;

    const hash = new URLSearchParams(window.location.hash.slice(1));
    const query = new URLSearchParams(window.location.search);
    window.history.replaceState(null, "", window.location.pathname);

    const fail = (code: string) => window.location.replace(`/login?error=${code}${isConnectingExtension() ? "&next=/connect-extension" : ""}`);
    const error = hash.get("error") ?? query.get("error");
    // auth-service sends its own codes (google_denied when the user cancels); Google's raw one is access_denied.
    if (error) {
      const code = error === "access_denied" || error === "google_denied" ? "google_cancelled"
        : ["google_unavailable", "google_blocked"].includes(error) ? error : "google_failed";
      return fail(code);
    }

    const tokens = Object.fromEntries(hash.entries());
    if (!(tokens.access_token || tokens.accessToken)) return fail("google_failed");

    fetch("/api/session", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(tokens) })
      .then(async (res) => {
        if (!res.ok) return fail(res.status === 503 ? "google_unavailable" : "google_failed");
        const { next } = (await res.json()) as { next?: string };
        window.location.replace(next && next.startsWith("/") && !next.startsWith("//") ? next : "/");
      })
      .catch(() => fail("google_unavailable"));
  }, []);

  return null;
}
