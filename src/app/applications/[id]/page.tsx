import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Button, Container, EmptyState } from "@/components/ui";
import { getApplicationStatus } from "../actions";
import { StatusView } from "./StatusView";
import s from "@/components/checkout/checkout.module.css";

export const metadata: Metadata = { title: "Your registration", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }> };

/** Where Razorpay returns the student: shows the registration status and the receipt once ready. */
export default async function ApplicationPage({ params }: Props) {
  const { id } = await params;
  const r = await getApplicationStatus(id);
  if (!r.ok && r.reason === "signin") redirect(`/login?next=${encodeURIComponent(`/applications/${id}`)}`);
  return (
    <Container>
      <div className={s.status}>
        {r.ok ? <StatusView id={id} initial={r.data} /> : (
          <EmptyState title={r.message} description="If you just paid, your money is safe; the confirmation will appear here once it's processed."
            action={<Button href="/account" variant="primary">Go to my account</Button>} />
        )}
      </div>
    </Container>
  );
}
