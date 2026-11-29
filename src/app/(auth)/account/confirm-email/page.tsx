import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Button } from "@/components/ui";
import { ApiError, backendFetch } from "@/lib/backend/services";
import { getAccessToken } from "@/lib/backend/session";
import s from "../../auth.module.css";

export const metadata: Metadata = { title: "Confirm your new email", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<{ token?: string }> };

/**
 * Landing page for the link sent to a NEW email address: /account/confirm-email?token=…
 * Calls POST /account/change-email/confirm (bearer; body assumed { token }). Under /account, so middleware
 * makes the visitor sign in first and brings them back here.
 */
export default async function ConfirmEmailPage({ searchParams }: Props) {
  const { token } = await searchParams;
  const access = await getAccessToken();
  if (!access) redirect(`/login?next=${encodeURIComponent(`/account/confirm-email${token ? `?token=${token}` : ""}`)}`);

  let result: "ok" | "invalid" | "unavailable" = "invalid";
  if (token) {
    try {
      await backendFetch("auth", "/account/change-email/confirm", { body: { token }, token: access });
      result = "ok";
    } catch (e) {
      result = e instanceof ApiError && e.status < 500 ? "invalid" : "unavailable";
    }
  }
  return (
    <div className={s.page}>
      <section className={s.card} aria-labelledby="confirm-title">
        <div className={s.head}><h1 id="confirm-title">{result === "ok" ? "Email changed" : "We couldn't change your email"}</h1></div>
        {result === "ok" && <p className={s.success} role="status">Your new email address is confirmed. Use it the next time you sign in.</p>}
        {result === "invalid" && <p className={s.alert} role="alert">This link is invalid or has expired. Start the change again from your account.</p>}
        {result === "unavailable" && <p className={s.alert} role="alert">This is temporarily unavailable. Please open the link again in a few minutes.</p>}
        <Button href="/account" variant="primary" size="lg" fullWidth>Go to my account</Button>
      </section>
    </div>
  );
}
