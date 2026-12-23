import { ArrowRight, MailCheck, MailX } from "lucide-react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Card, CardContent } from "@/components/shadcn/card";
import { ButtonLink } from "@/components/shadcn/button";
import { FadeIn } from "@/components/shadcn/motion";
import { ApiError, backendFetch } from "@/lib/backend/services";
import { getAccessToken } from "@/lib/backend/session";
import { cn } from "@/lib/utils";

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
  const ok = result === "ok";
  const Icon = ok ? MailCheck : MailX;
  return (
    <FadeIn className="mx-auto w-full max-w-md pt-6">
      <Card aria-labelledby="confirm-title" className="overflow-hidden">
        <CardContent className="grid justify-items-center gap-3 py-10 text-center">
          <span className={cn("grid size-16 place-items-center rounded-2xl", ok ? "bg-success/12 text-success" : "bg-destructive/12 text-destructive")}><Icon className="size-8" aria-hidden /></span>
          <h1 id="confirm-title" className="m-0 text-2xl font-bold tracking-tight text-foreground">{ok ? "Email changed" : "We couldn't change your email"}</h1>
          <p className="m-0 text-sm text-muted-foreground" role={ok ? "status" : "alert"}>
            {ok ? "Your new email address is confirmed. Use it the next time you sign in."
              : result === "invalid" ? "This link is invalid or has expired. Start the change again from your account."
              : "This is temporarily unavailable. Please open the link again in a few minutes."}
          </p>
          <ButtonLink variant="primary" href="/profile/personal#email" size="lg" className="mt-2 w-full">Go to account settings <ArrowRight aria-hidden /></ButtonLink>
        </CardContent>
      </Card>
    </FadeIn>
  );
}
