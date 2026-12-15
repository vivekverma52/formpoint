import { redirect } from "next/navigation";

export default async function CollegeDetailRedirect({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  redirect(`/owner-dashboard/ops/colleges/${encodeURIComponent(id)}`);
}
