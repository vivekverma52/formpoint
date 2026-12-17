import { Building2, Globe, MapPin } from "lucide-react";
import { SectionCard } from "@/components/app-shell/SectionCard";
import { SubmitButton } from "@/components/console/SubmitButton";
import { FieldGroup, Input } from "@/components/shadcn/field";
import { collegeAdminSession, getCollegeAdminProfile } from "@/lib/college-admin";
import { collegeAdminAction } from "../../actions";
import { Flash, LoadError } from "../../ui";

export const metadata = { title: "Profile" };

type SP = { searchParams: Promise<Record<string, string | string[] | undefined>> };
const str = (v: unknown) => (typeof v === "string" ? v : "");

/** PUT /colleges/{id}/profile — a full overwrite (not a partial patch), so this form always submits every field, pre-filled from GET /colleges/{id}. */
export default async function CollegeProfilePage({ searchParams }: SP) {
  const sp = await searchParams;
  const { token, institutionId } = await collegeAdminSession();
  const id = institutionId as string;
  const res = await getCollegeAdminProfile(id, token);
  const back = "/college-admin/profile";
  const d = res.ok ? res.data : null;

  return (
    <>
      <h1 className="sr-only">Profile</h1>
      <Flash sp={sp} />
      {!d ? <LoadError message={res.ok ? "" : res.message} /> : (
        <SectionCard icon={<Building2 />} title="College details"
          description="What students see on your college's page. Saving replaces every field below. The college name can't be changed here; contact the FormPoint team to update it.">
          <form action={collegeAdminAction} className="grid gap-8">
            <input type="hidden" name="op" value="profile.update" />
            <input type="hidden" name="back" value={back} />
            <input type="hidden" name="institutionId" value={id} />

            <FieldGroup title="Basics" icon={<Building2 />}>
              <div className="grid gap-4 sm:grid-cols-2">
                <Input label="Short name" name="shortName" defaultValue={str(d.shortName)} placeholder="e.g. IITM" hint="Shown where space is tight" />
                <Input label="Established year" name="establishedYear" type="number" min={1800} max={2027} defaultValue={typeof d.establishedYear === "number" ? d.establishedYear : ""} />
              </div>
            </FieldGroup>

            <FieldGroup title="Contact" icon={<Globe />}>
              <div className="grid gap-4 sm:grid-cols-2">
                <Input label="Website" name="websiteUrl" type="url" defaultValue={str(d.websiteUrl)} placeholder="https://" className="sm:col-span-2" />
                <Input label="Contact email" name="email" type="email" defaultValue={str(d.email)} placeholder="admissions@college.edu" />
                <Input label="Contact phone" name="phone" type="tel" defaultValue={str(d.phone)} placeholder="+91" />
              </div>
            </FieldGroup>

            <FieldGroup title="Address" icon={<MapPin />}>
              <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_180px]">
                <Input label="Address line" name="addressLine" defaultValue={str(d.addressLine)} />
                <Input label="PIN code" name="pincode" defaultValue={str(d.pincode)} inputMode="numeric" />
              </div>
            </FieldGroup>

            <div className="flex items-center justify-end gap-3 border-t border-border pt-5">
              <SubmitButton pendingText="Saving…">Save profile</SubmitButton>
            </div>
          </form>
        </SectionCard>
      )}
    </>
  );
}
