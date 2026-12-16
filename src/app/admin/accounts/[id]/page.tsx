import { redirect } from "next/navigation";

type Props = { params: Promise<{ id: string }> };

/** Retired — moved to /owner-dashboard/ops/accounts/[id] as part of the Phase 2 admin-surface consolidation. */
export default async function AccountDetailRedirect({ params }: Props) {
  const { id } = await params;
  redirect(`/owner-dashboard/ops/accounts/${encodeURIComponent(id)}`);
}
