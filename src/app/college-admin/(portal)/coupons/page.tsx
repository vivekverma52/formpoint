import { BadgePercent, Plus, Ticket } from "lucide-react";
import { SectionCard } from "@/components/app-shell/SectionCard";
import { EmptyBlock } from "@/components/console/kit";
import { SubmitButton } from "@/components/console/SubmitButton";
import { ButtonLink } from "@/components/shadcn/button";
import { Input, Select } from "@/components/shadcn/field";
import { collegeAdminGet, collegeAdminSession } from "@/lib/college-admin";
import { collegeAdminAction } from "../../actions";
import { DataTable, Flash, LoadError } from "../../ui";

export const metadata = { title: "Coupons" };

interface OfferLite { id: string; name: string; status: string }
type SP = { searchParams: Promise<Record<string, string | string[] | undefined>> };

/** GET/POST /colleges/{id}/coupons — a coupon always redeems one offer. */
export default async function CouponsPage({ searchParams }: SP) {
  const sp = await searchParams;
  const { token, institutionId } = await collegeAdminSession();
  const id = institutionId as string;
  const back = "/college-admin/coupons";

  const [coupons, offers] = await Promise.all([
    collegeAdminGet<Record<string, unknown>[]>("autofill", `/colleges/${id}/coupons`, token),
    collegeAdminGet<OfferLite[]>("autofill", `/colleges/${id}/offers`, token),
  ]);

  return (
    <>
      <h1 className="sr-only">Coupons</h1>
      <Flash sp={sp} />

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_380px]">
        <SectionCard icon={<Ticket />} tone="orange" title="Your coupons"
          description={coupons.ok ? `${coupons.data.length} coupon${coupons.data.length === 1 ? "" : "s"} · the codes students type at checkout` : undefined}>
          {!coupons.ok ? <LoadError message={coupons.message} /> : <DataTable rows={coupons.data} empty="No coupons yet. Create one with the form." />}
        </SectionCard>

        <SectionCard icon={<Plus />} title="Create a coupon" delay={0.14}>
          {offers.ok && offers.data.length === 0 ? (
            <EmptyBlock icon={<BadgePercent />} title="Create an offer first"
              action={<ButtonLink href="/college-admin/offers" size="sm">Go to offers</ButtonLink>}>
              A coupon needs an offer: the discount it gives.
            </EmptyBlock>
          ) : (
            <form action={collegeAdminAction} className="grid gap-4">
              <input type="hidden" name="op" value="coupon.create" />
              <input type="hidden" name="back" value={back} />
              <input type="hidden" name="institutionId" value={id} />
              <Input label="Code" name="code" required maxLength={40} placeholder="WELCOME500" hint="What students type at checkout"
                style={{ textTransform: "uppercase" }} autoComplete="off" />
              <Select label="Offer" name="offerId" required defaultValue=""
                options={[{ value: "", label: "Choose an offer…", disabled: true }, ...(offers.ok ? offers.data.map((o) => ({ value: o.id, label: o.status ? `${o.name} (${o.status.toLowerCase()})` : o.name })) : [])]} />
              <div className="grid grid-cols-2 gap-3">
                <Input label="Total uses" name="maxUses" type="number" required min={1} placeholder="500" />
                <Input label="Per student" name="perStudentLimit" type="number" min={1} placeholder="1" />
              </div>
              <Input label="Valid from" name="validFrom" type="datetime-local" required />
              <Input label="Valid to" name="validTo" type="datetime-local" required />
              <Select label="Channel" name="channel" defaultValue="PUBLIC" hint="Where the code is shared"
                options={[{ value: "PUBLIC", label: "Public" }, { value: "CONSULTANT", label: "Consultant" }, { value: "CAMPAIGN", label: "Campaign" }]} />
              <SubmitButton pendingText="Creating…" className="justify-self-start"><Plus aria-hidden /> Create coupon</SubmitButton>
            </form>
          )}
        </SectionCard>
      </div>
    </>
  );
}
