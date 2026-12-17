import type { Metadata } from "next";
import { Building2, ClipboardList, ExternalLink, PencilLine, ShieldOff, Sparkles, Users } from "lucide-react";
import Link from "next/link";
import { SectionCard } from "@/components/app-shell/SectionCard";
import { EmptyBlock, FactGrid, StatTile } from "@/components/console/kit";
import { Alert } from "@/components/shadcn/alert";
import { ButtonLink } from "@/components/shadcn/button";
import { Stagger, StaggerItem } from "@/components/shadcn/motion";
import { ApiError, backendFetch } from "@/lib/backend/services";
import { getDirectoryCollege } from "@/lib/directory";
import { requireRole } from "@/lib/roleGate";
import type { ApplicantSummary } from "@/lib/backend/types";
import { cn } from "@/lib/utils";
import { ApplicantsTable } from "./ApplicantsTable";

export const metadata: Metadata = { title: "College dashboard", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

const IN_REVIEW = ["SUBMITTED", "FEE_PAID", "UNDER_REVIEW"];
const OFFERED = ["OFFERED", "SEAT_CONFIRMED", "ENROLLED"];
const pretty = (v: string | null | undefined) => (v ? v.charAt(0) + v.slice(1).toLowerCase().replace(/_/g, " ") : "—");

/**
 * Read-only dashboard for a COLLEGE_ADMIN: their institution's public profile (from the directory, same call
 * as /directory/[id]) and the list of applicants to it (payment-service, role-gated to that institution).
 * Editing the profile happens in the college portal (/college-admin), linked from here.
 */
export default async function CollegeDashboardPage({ searchParams }: Props) {
  const gate = await requireRole("COLLEGE_ADMIN", "/college/dashboard");

  if (!gate.ok) {
    return (
      <>
        <h1 className="sr-only">College dashboard</h1>
        {gate.reason === "forbidden" ? (
          <EmptyBlock icon={<ShieldOff />} title="You don't have college access" className="py-16">
            This dashboard is for college administrators. If you manage a college&apos;s admissions, ask your institution&apos;s existing admin to give you the College Admin role.
          </EmptyBlock>
        ) : (
          <Alert tone="warning">Your account details couldn&apos;t be loaded right now. Please refresh in a moment.</Alert>
        )}
      </>
    );
  }

  const institutionIds = Array.from(new Set(gate.scopes.map((r) => r.scopeId).filter((id): id is string => Boolean(id))));
  if (!institutionIds.length) {
    return (
      <>
        <h1 className="sr-only">College dashboard</h1>
        <EmptyBlock icon={<Building2 />} title="No college is linked to your account yet" className="py-16">
          Your account has the College Admin role but isn&apos;t linked to a specific college. Contact FormPoint support to link it.
        </EmptyBlock>
      </>
    );
  }

  const sp = await searchParams;
  const requested = typeof sp.institution === "string" ? sp.institution : undefined;
  const institutionId = requested && institutionIds.includes(requested) ? requested : institutionIds[0]!;

  const [collegeRes, applicantsRes] = await Promise.allSettled([
    getDirectoryCollege(institutionId),
    backendFetch<ApplicantSummary[]>("payment", `/colleges/${encodeURIComponent(institutionId)}/applicants`, { token: gate.token, cache: "no-store" }),
  ]);
  const college = collegeRes.status === "fulfilled" ? collegeRes.value : null;
  const applicants = applicantsRes.status === "fulfilled" && Array.isArray(applicantsRes.value) ? applicantsRes.value : null;
  const applicantsError = applicantsRes.status === "rejected"
    ? (applicantsRes.reason instanceof ApiError && applicantsRes.reason.status === 403
      ? "You don't have permission to view this college's applicants."
      : "Applicants couldn't be loaded right now. Please refresh in a moment.")
    : null;
  const countOf = (statuses: string[]) => (applicants ? applicants.filter((a) => statuses.includes(a.status)).length : null);

  return (
    <>
      <h1 className="sr-only">{college?.name ?? "College dashboard"}</h1>

      {institutionIds.length > 1 && (
        <nav aria-label="Choose a college" className="no-scrollbar -mx-4 mb-5 overflow-x-auto px-4 sm:mx-0 sm:px-0">
          <ul className="m-0 flex w-max list-none gap-1.5 p-0 sm:w-auto sm:flex-wrap">
            {institutionIds.map((id) => {
              const on = id === institutionId;
              return (
                <li key={id}>
                  <Link href={`/college/dashboard?institution=${encodeURIComponent(id)}`} aria-current={on ? "page" : undefined}
                    className={cn("inline-flex rounded-full border px-3.5 py-1.5 text-[13px] font-semibold whitespace-nowrap transition-colors",
                      on ? "border-foreground bg-foreground text-background" : "border-border bg-card text-muted-foreground hover:text-foreground")}>
                    {on ? (college?.name ?? "This college") : `College ${institutionIds.indexOf(id) + 1}`}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      )}

      <Stagger className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-3 lg:gap-4">
        <StaggerItem><StatTile href="#applicants" icon={<Users />} value={applicants?.length ?? null} label="Applications" /></StaggerItem>
        <StaggerItem><StatTile href="#applicants" icon={<ClipboardList />} tone="amber" value={countOf(IN_REVIEW)} label="Waiting for review" hint="Submitted, fee paid or under review" /></StaggerItem>
        <StaggerItem><StatTile href="#applicants" icon={<Sparkles />} tone="green" value={countOf(OFFERED)} label="Offers made" hint="Offered, seat confirmed or enrolled" /></StaggerItem>
      </Stagger>

      <div className="grid gap-5">
        <SectionCard id="applicants" icon={<Users />} tone="green" title="Applicants"
          description={applicants ? `${applicants.length} application${applicants.length === 1 ? "" : "s"}` : undefined}>
          {applicantsError ? (
            <Alert tone="warning">{applicantsError}</Alert>
          ) : applicants && applicants.length ? (
            <ApplicantsTable applicants={applicants} />
          ) : (
            <EmptyBlock icon={<Users />} title="No applications yet">They&apos;ll appear here as soon as students apply to this college.</EmptyBlock>
          )}
        </SectionCard>

        <SectionCard icon={<Building2 />} title="College profile" description="Your public directory listing. Edit it in the college portal." delay={0.14}
          action={
            <div className="flex flex-wrap gap-2">
              <ButtonLink href={`/directory/${encodeURIComponent(institutionId)}`} variant="ghost" size="sm"><ExternalLink aria-hidden /> Public page</ButtonLink>
              <ButtonLink href="/college-admin/profile" variant="outline" size="sm"><PencilLine aria-hidden /> Edit</ButtonLink>
            </div>
          }>
          {college ? (
            <FactGrid items={[
              { label: "Type", value: pretty(college.institutionType) },
              { label: "Ownership", value: pretty(college.ownership) },
              { label: "Location", value: [college.districtName, college.stateName].filter(Boolean).join(", ") || "—" },
              { label: "Address", value: [college.addressLine, college.pincode].filter(Boolean).join(" ") || "—" },
              { label: "Email", value: college.email || "—" },
              { label: "Phone", value: college.phone || "—" },
              { label: "Website", value: college.websiteUrl ? <a href={college.websiteUrl} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">{college.websiteUrl.replace(/^https?:\/\//, "")}</a> : "—" },
              { label: "Established", value: college.establishedYear ?? "—" },
              { label: "Verification", value: pretty(college.verificationStatus) },
            ]} />
          ) : (
            <Alert tone="warning">This college&apos;s public profile couldn&apos;t be loaded right now.</Alert>
          )}
        </SectionCard>
      </div>
    </>
  );
}
