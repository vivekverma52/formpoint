import { ArrowRight, Hourglass } from "lucide-react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Card, CardContent } from "@/components/shadcn/card";
import { ButtonLink } from "@/components/shadcn/button";
import { FadeIn } from "@/components/shadcn/motion";
import { getApplicationStatus } from "@/app/applications/actions";
import { StatusView } from "./StatusView";

export const metadata: Metadata = { title: "Your registration", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }> };

/** Where Razorpay returns the student: shows the registration status and the receipt once ready. */
export default async function ApplicationPage({ params }: Props) {
  const { id } = await params;
  const r = await getApplicationStatus(id);
  if (!r.ok && r.reason === "signin") redirect(`/login?next=${encodeURIComponent(`/applications/${id}`)}`);
  return (
    <div className="mx-auto w-full max-w-xl pt-4">
      {r.ok ? <StatusView id={id} initial={r.data} /> : (
        <FadeIn>
          <Card>
            <CardContent className="grid justify-items-center gap-3 py-12 text-center">
              <span className="grid size-16 place-items-center rounded-2xl bg-warning/12 text-warning"><Hourglass className="size-8" aria-hidden /></span>
              <h1 className="m-0 text-xl font-bold tracking-tight text-foreground">{r.message}</h1>
              <p className="m-0 max-w-sm text-sm text-muted-foreground">If you just paid, your money is safe; the confirmation will appear here once it&apos;s processed.</p>
              <ButtonLink variant="primary" href="/profile" className="mt-2">Go to my profile <ArrowRight aria-hidden /></ButtonLink>
            </CardContent>
          </Card>
        </FadeIn>
      )}
    </div>
  );
}
