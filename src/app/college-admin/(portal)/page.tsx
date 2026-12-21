import { BadgePercent, Building2, CheckCircle2, Circle, GraduationCap, PencilLine, Ticket, Users } from "lucide-react";
import Link from "next/link";
import { SectionCard } from "@/components/app-shell/SectionCard";
import { FactGrid, StatTile } from "@/components/console/kit";
import { ButtonLink } from "@/components/shadcn/button";
import { Stagger, StaggerItem } from "@/components/shadcn/motion";
import { Progress } from "@/components/shadcn/progress";
import { collegeAdminGet, collegeAdminSession, getCollegeAdminProfile } from "@/lib/college-admin";
import { cn } from "@/lib/utils";
import { LoadError } from "../ui";

export const metadata = { title: "Dashboard" };

const str = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : null);
const pretty = (v: string | null) => (v ? v.charAt(0) + v.slice(1).toLowerCase().replace(/_/g, " ") : null);

/** GET /colleges/{id} (public detail, safe here since this layout only renders once the college is PUBLISHED) + quick counts from the admin list endpoints. */
export default async function CollegeAdminDashboard() {
  const { token, institutionId } = await collegeAdminSession();
  const id = institutionId as string; // layout.tsx already redirected/empty-stated when this is null

  const [profile, courses, offers, coupons, applicants] = await Promise.all([
    getCollegeAdminProfile(id, token),
    collegeAdminGet<unknown[]>("autofill", `/colleges/${id}/courses`, token),
    collegeAdminGet<Record<string, unknown>[]>("autofill", `/colleges/${id}/offers`, token),
    collegeAdminGet<unknown[]>("autofill", `/colleges/${id}/coupons`, token),
    collegeAdminGet<unknown[]>("payment", `/colleges/${id}/applicants?limit=101`, token),
  ]);
  const p = profile.ok ? profile.data : null;
  const count = (r: { ok: boolean; data?: unknown }) => (r.ok && Array.isArray(r.data) ? r.data.length : null);
  const activeOffers = offers.ok ? offers.data.filter((o) => !o.status || o.status === "ACTIVE").length : null;

  // What a college needs before students can find it and pay through FormPoint.
  const steps = [
    { done: Boolean(p && str(p.email) && str(p.phone) && str(p.websiteUrl)), label: "Add contact details", hint: "Email, phone and website on your profile", href: "/college-admin/profile" },
    { done: (count(courses) ?? 0) > 0, label: "Add your courses and fees", hint: "Each course needs a registration fee", href: "/college-admin/courses" },
    { done: (activeOffers ?? 0) > 0, label: "Create an offer", hint: "The discount your coupons are built on", href: "/college-admin/offers" },
    { done: (count(coupons) ?? 0) > 0, label: "Publish a coupon", hint: "The code students type at checkout", href: "/college-admin/coupons" },
  ];
  const doneCount = steps.filter((s) => s.done).length;

  return (
    <>
      <h1 className="sr-only">{str(p?.name) ?? "Your college"}: dashboard</h1>

      <Stagger className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        <StaggerItem><StatTile href="/college-admin/courses" icon={<GraduationCap />} value={count(courses)} label="Courses" /></StaggerItem>
        <StaggerItem><StatTile href="/college-admin/offers" icon={<BadgePercent />} tone="violet" value={activeOffers} label="Active offers" /></StaggerItem>
        <StaggerItem><StatTile href="/college-admin/coupons" icon={<Ticket />} tone="orange" value={count(coupons)} label="Coupons" /></StaggerItem>
        <StaggerItem><StatTile href="/college-admin/applicants" icon={<Users />} tone="green" value={applicants.ok && Array.isArray(applicants.data) ? (applicants.data.length > 100 ? "100+" : applicants.data.length) : null} label="Applicants" /></StaggerItem>
      </Stagger>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_380px]">
        <SectionCard icon={<Building2 />} title="Profile" description="What students see at the top of your college page. Only you and your staff can edit it."
          action={<ButtonLink href="/college-admin/profile" variant="outline" size="sm"><PencilLine aria-hidden /> Edit</ButtonLink>}>
          {!p ? <LoadError message={profile.ok ? "" : profile.message} /> : (
            <FactGrid items={[
              { label: "Short name", value: str(p.shortName) ?? "—" },
              { label: "Type", value: pretty(str(p.institutionType)) ?? "—" },
              { label: "Ownership", value: pretty(str(p.ownership)) ?? "—" },
              { label: "Location", value: [str(p.districtName), str(p.stateName)].filter(Boolean).join(", ") || "—" },
              { label: "Established", value: typeof p.establishedYear === "number" ? p.establishedYear : "—" },
              { label: "Website", value: str(p.websiteUrl) ? <a href={str(p.websiteUrl)!} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">{str(p.websiteUrl)!.replace(/^https?:\/\//, "")}</a> : "—" },
              { label: "Email", value: str(p.email) ?? "—" },
              { label: "Phone", value: str(p.phone) ?? "—" },
              { label: "Address", value: [str(p.addressLine), str(p.pincode)].filter(Boolean).join(" ") || "—" },
            ]} />
          )}
        </SectionCard>

        <SectionCard icon={<CheckCircle2 />} tone="green" title="Get ready for applications" delay={0.14}
          description={doneCount === steps.length ? "All set. Students can find you and apply with a coupon." : `${doneCount} of ${steps.length} done`}>
          <Progress value={(doneCount / steps.length) * 100} className="mb-4" />
          <ol className="m-0 grid list-none gap-1 p-0">
            {steps.map((s) => (
              <li key={s.label}>
                <Link href={s.href} className="group flex items-start gap-3 rounded-xl px-2 py-2.5 transition-colors hover:bg-muted/60">
                  {s.done
                    ? <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-success" aria-label="Done" />
                    : <Circle className="mt-0.5 size-5 shrink-0 text-faint" aria-label="To do" />}
                  <span className="min-w-0">
                    <span className={cn("block text-sm font-semibold", s.done ? "text-muted-foreground line-through decoration-faint" : "text-foreground")}>{s.label}</span>
                    <span className="block text-[13px] text-muted-foreground">{s.hint}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        </SectionCard>
      </div>
    </>
  );
}
