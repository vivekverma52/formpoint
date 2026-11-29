import type { Metadata } from "next";
import { LoginForm } from "../AuthForms";
import s from "../auth.module.css";

export const metadata: Metadata = { title: "Sign in", robots: { index: false, follow: false } };

type Props = { searchParams: Promise<{ next?: string }> };

export default async function LoginPage({ searchParams }: Props) {
  const { next } = await searchParams;
  return (
    <div className={s.page}>
      <section className={s.card} aria-labelledby="login-title">
        <div className={s.head}>
          <h1 id="login-title">Sign in</h1>
          <p>Track your applications and fill forms faster with your saved profile.</p>
        </div>
        <LoginForm next={next ?? "/"} />
      </section>
    </div>
  );
}
