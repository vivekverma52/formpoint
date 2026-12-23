import type { Metadata } from "next";
import { Button } from "@/components/ui";
import { ApiError, backendFetch } from "@/lib/backend/services";
import s from "../auth.module.css";

export const metadata: Metadata = { title: "Verify your email", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<{ token?: string }> };

/** Landing page for the verification link in the email: /verify-email?token=… */
export default async function VerifyEmailPage({ searchParams }: Props) {
  const { token } = await searchParams;
  let result: "ok" | "invalid" | "unavailable" = "invalid";
  if (token) {
    try {
      await backendFetch("auth", "/auth/verify-email", { body: { token } });
      result = "ok";
    } catch (e) {
      result = e instanceof ApiError && e.status === 400 ? "invalid" : "unavailable";
    }
  }
  return (
    <div className={s.page}>
      <section className={s.card} aria-labelledby="verify-title">
        <div className={s.head}>
          <h1 id="verify-title">{result === "ok" ? "Email verified" : "We couldn't verify your email"}</h1>
        </div>
        {result === "ok" && <p className={s.success} role="status">Thanks! Your email address is confirmed.</p>}
        {result === "invalid" && <p className={s.alert} role="alert">This link is invalid or has expired. Sign in and request a new verification email from your account.</p>}
        {result === "unavailable" && <p className={s.alert} role="alert">Verification is temporarily unavailable. Please open the link again in a few minutes.</p>}
        <Button href={result === "ok" ? "/" : "/profile/personal#email"} variant="primary" size="lg" fullWidth>{result === "ok" ? "Continue to FormPoint" : "Go to account settings"}</Button>
      </section>
    </div>
  );
}
