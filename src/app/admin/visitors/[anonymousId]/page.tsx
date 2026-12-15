import { redirect } from "next/navigation";

export default async function VisitorDetailRedirect({ params }: { params: Promise<{ anonymousId: string }> }) {
  const { anonymousId } = await params;
  redirect(`/owner-dashboard/ops/visitors/${encodeURIComponent(anonymousId)}`);
}
