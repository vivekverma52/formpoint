"use client";
/**
 * Where auth-service's /auth/google/callback sends the browser after Google
 * sign-in. Tokens arrive in the URL fragment (#access_token=...), which
 * never reaches a server on its own -- that's deliberate on auth-service's
 * side (a fragment never goes out in the Location header's own request,
 * same reason an implicit-flow token traditionally lives there instead of
 * a query string). So this page reads it client-side and relays it to
 * POST /api/session to get the tokens into httpOnly cookies, the same way
 * every other login path ends up with a session.
 */
import { useEffect, useState } from "react";
import { Button } from "@/components/ui";
import s from "../../../auth.module.css";

export default function GoogleCallbackPage() {
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const deniedOrFailed = params.get("error");
    if (deniedOrFailed) {
      setError(deniedOrFailed === "google_denied" ? "You cancelled Google sign-in." : "Google sign-in failed. Please try again.");
      return;
    }

    const hash = new URLSearchParams(window.location.hash.replace(/^#/, ""));
    const access_token = hash.get("access_token");
    const refresh_token = hash.get("refresh_token");
    const expires_in = Number(hash.get("expires_in"));
    if (!access_token || !refresh_token || !expires_in) {
      setError("Google sign-in didn't return the expected response. Please try again.");
      return;
    }

    (async () => {
      try {
        const res = await fetch("/api/session", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ access_token, refresh_token, expires_in }),
        });
        if (!res.ok) throw new Error();
        // Full reload (not router.push) so server components re-read the new cookies.
        window.location.replace("/");
      } catch {
        setError("Couldn't complete sign-in. Please try again.");
      }
    })();
  }, []);

  return (
    <div className={s.page}>
      <section className={s.card} aria-live="polite">
        <div className={s.head}>
          <h1>{error ? "Sign-in failed" : "Signing you in…"}</h1>
          {error && <p>{error}</p>}
        </div>
        {error && <Button href="/login" variant="primary" size="lg" fullWidth>Back to sign in</Button>}
      </section>
    </div>
  );
}
