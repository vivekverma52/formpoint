import type { Metadata } from "next";
import Link from "next/link";
import { Button, EmptyState } from "@/components/ui";
import { ApiError, backendFetch } from "@/lib/backend/services";
import { getDirectoryCollege } from "@/lib/directory";
import { requireRole } from "@/lib/roleGate";
import type { ApplicantSummary } from "@/lib/backend/types";
import { ApplicantsTable } from "./ApplicantsTable";
import s from "./college-dashboard.module.css";

export const metadata: Metadata = { title: "College dashboard", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

/**
 * Read-only dashboard for a COLLEGE_ADMIN: their institution's public profile (from the directory, same call
 * as /directory/[id]) and the list of applicants to it (payment-service, role-gated to that institution).
 * Out of scope for this pass: editing the institution profile — that's a separate CMS flow, partially covered
 * by the owner-dashboard colleges admin pages.
 */
export default async function CollegeDashboardPage({ searchParams }: Props) {
  const gate = await requireRole("COLLEGE_ADMIN", "/college/dashboard");

  if (!gate.ok) {
    return (
      <div className={s.page}>
        <header className={s.top}><h1>College dashboard</h1></header>
        {gate.reason === "forbidden" ? (
          <EmptyState title="You don't have college access" description="This dashboard is for college administrators. If you manage a college's admissions and should see this, ask your institution's existing admin to grant you the College Admin role." />
        ) : (
          <p className={s.notice} role="status">Your account details couldn&apos;t be loaded right now. Please refresh in a moment.</p>
        )}
      </div>
    );
  }

  const institutionIds = Array.from(new Set(gate.scopes.map((r) => r.scopeId).filter((id): id is string => Boolean(id))));
  if (!institutionIds.length) {
    return (
      <div className={s.page}>
        <header className={s.top}><h1>College dashboard</h1></header>
        <EmptyState title="No institution is linked to your College Admin role" description="Your account has the College Admin role but isn't scoped to a specific institution yet. Contact support to get this linked." />
      </div>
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
      ? "You don't have permission to view this institution's applicants."
      : "Applicants couldn't be loaded right now. Please refresh in a moment.")
    : null;

  return (
    <div className={s.page}>
      <header className={s.top}>
        <div>
          <h1>{college?.name ?? "College dashboard"}</h1>
          <p>{college ? [college.shortName, college.districtName, college.stateName].filter(Boolean).join(" · ") : "Institution profile is unavailable right now."}</p>
        </div>
        {institutionIds.length > 1 && (
          <nav className={s.picker} aria-label="Institution">
            {institutionIds.map((id) => (
              <Link key={id} href={`/college/dashboard?institution=${encodeURIComponent(id)}`} className={id === institutionId ? s.pickerOn : undefined}>
                {id === institutionId ? (college?.name ?? id) : id}
              </Link>
            ))}
          </nav>
        )}
      </header>

      <section className={s.card} aria-labelledby="profile-title">
        <div className={s.cardHead}><h2 id="profile-title">Institution profile</h2><p>Public directory listing — read-only here.</p></div>
        {college ? (
          <dl className={s.facts}>
            <div><dt>Type</dt><dd>{college.institutionType || "—"}</dd></div>
            <div><dt>Ownership</dt><dd>{college.ownership || "—"}</dd></div>
            <div><dt>State / district</dt><dd>{[college.stateName, college.districtName].filter(Boolean).join(", ") || "—"}</dd></div>
            <div><dt>Address</dt><dd>{college.addressLine || "—"}{college.pincode ? ` ${college.pincode}` : ""}</dd></div>
            <div><dt>Email</dt><dd>{college.email || "—"}</dd></div>
            <div><dt>Phone</dt><dd>{college.phone || "—"}</dd></div>
            <div><dt>Website</dt><dd>{college.websiteUrl || "—"}</dd></div>
            <div><dt>Established</dt><dd>{college.establishedYear ?? "—"}</dd></div>
            <div><dt>Verification</dt><dd>{college.verificationStatus || "—"}</dd></div>
          </dl>
        ) : (
          <p className={s.notice} role="status">This institution&apos;s public profile couldn&apos;t be loaded right now.</p>
        )}
        <div><Button href={`/directory/${encodeURIComponent(institutionId)}`} variant="outline" size="sm">View public page</Button></div>
      </section>

      <section className={s.card} aria-labelledby="applicants-title">
        <div className={s.cardHead}>
          <h2 id="applicants-title">Applicants</h2>
          <p>{applicants ? `${applicants.length} application${applicants.length === 1 ? "" : "s"}` : ""}</p>
        </div>
        {applicantsError ? (
          <p className={s.notice} role="status">{applicantsError}</p>
        ) : applicants && applicants.length ? (
          <ApplicantsTable applicants={applicants} />
        ) : (
          <p className={s.muted}>No applications have come in for this institution yet.</p>
        )}
      </section>
    </div>
  );
}
