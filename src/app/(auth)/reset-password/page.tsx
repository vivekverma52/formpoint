import type { Metadata } from "next";
import { Button } from "@/components/ui";
import { ResetPasswordForm } from "../AuthForms";
import s from "../auth.module.css";

export const metadata: Metadata = { title: "Choose a new password", robots: { index: false, follow: false } };

type Props = { searchParams: Promise<{ token?: string }> };

/** Landing page for the reset link in the email: /reset-password?token=… */
export default async function ResetPasswordPage({ searchParams }: Props) {
  const { token } = await searchParams;
  return (
    <div className={s.page}>
      <section className={s.card} aria-labelledby="reset-title">
        <div className={s.head}>
          <h1 id="reset-title">Choose a new password</h1>
          {token ? <p>Make it at least 8 characters.</p> : <p>This reset link is incomplete.</p>}
        </div>
        {token ? <ResetPasswordForm token={token} /> : <Button href="/forgot-password" variant="primary" size="lg" fullWidth>Request a new link</Button>}
      </section>
    </div>
  );
}
