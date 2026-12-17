import { BadgePercent, FileSignature, Plus } from "lucide-react";
import { SectionCard } from "@/components/app-shell/SectionCard";
import { EmptyBlock } from "@/components/console/kit";
import { SubmitButton } from "@/components/console/SubmitButton";
import { Input, Select } from "@/components/shadcn/field";
import { collegeAdminGet, collegeAdminSession } from "@/lib/college-admin";
import { collegeAdminAction } from "../../actions";
import { DataTable, Flash, LoadError } from "../../ui";

export const metadata = { title: "Offers" };

interface ContractDto { id: string; contractNo: string; status: string; commissionModel: string }
interface CourseLite { id: string; name: string }
type SP = { searchParams: Promise<Record<string, string | string[] | undefined>> };

/** GET/POST /colleges/{id}/offers. An offer always belongs to an active contract — contract *creation* stays OPS-only (that's intentional, not a gap), so this page only ever lets you pick among contracts OPS has already set up. */
export default async function OffersPage({ searchParams }: SP) {
  const sp = await searchParams;
  const { token, institutionId } = await collegeAdminSession();
  const id = institutionId as string;
  const back = "/college-admin/offers";

  const [offers, contracts, courses] = await Promise.all([
    collegeAdminGet<Record<string, unknown>[]>("autofill", `/colleges/${id}/offers`, token),
    collegeAdminGet<ContractDto[]>("autofill", `/colleges/${id}/contracts`, token),
    collegeAdminGet<CourseLite[]>("autofill", `/colleges/${id}/courses`, token),
  ]);
  const activeContracts = contracts.ok ? contracts.data.filter((c) => c.status === "ACTIVE") : [];

  return (
    <>
      <h1 className="sr-only">Offers</h1>
      <Flash sp={sp} />

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_380px]">
        <SectionCard icon={<BadgePercent />} tone="violet" title="Your offers"
          description={offers.ok ? `${offers.data.length} offer${offers.data.length === 1 ? "" : "s"} · the discounts your coupons give` : undefined}>
          {!offers.ok ? <LoadError message={offers.message} /> : <DataTable rows={offers.data} empty="No offers yet. Create one with the form." />}
        </SectionCard>

        <SectionCard icon={<Plus />} title="Create an offer" delay={0.14}>
          {contracts.ok && activeContracts.length === 0 ? (
            <EmptyBlock icon={<FileSignature />} title="No active partner contract yet">
              Offers need a contract with FormPoint. Ask the FormPoint team to set one up, then come back here.
            </EmptyBlock>
          ) : (
            <form action={collegeAdminAction} className="grid gap-4">
              <input type="hidden" name="op" value="offer.create" />
              <input type="hidden" name="back" value={back} />
              <input type="hidden" name="institutionId" value={id} />
              <Input label="Offer name" name="name" required maxLength={150} placeholder="Early bird registration discount" />
              <Select label="Contract" name="contractId" required defaultValue=""
                options={[{ value: "", label: "Choose a contract…", disabled: true }, ...activeContracts.map((c) => ({ value: c.id, label: c.contractNo }))]} />
              <Select label="Course" name="courseId" defaultValue="" hint="Leave as “All courses” to apply it everywhere"
                options={[{ value: "", label: "All courses" }, ...(courses.ok ? courses.data.map((c) => ({ value: c.id, label: c.name })) : [])]} />
              <Select label="Applies to" name="appliesTo" required defaultValue="REGISTRATION_FEE"
                options={[{ value: "REGISTRATION_FEE", label: "Registration fee" }, { value: "FIRST_YEAR_FEE", label: "First-year fee" }]} />
              <div className="grid grid-cols-2 gap-3">
                <Select label="Discount" name="discountType" required defaultValue="PERCENT"
                  options={[{ value: "PERCENT", label: "Percent (%)" }, { value: "FLAT", label: "Flat (₹)" }]} />
                <Input label="Value" name="discountValue" type="number" step="0.01" required min={0} placeholder="10" />
              </div>
              <Input label="Maximum discount (₹)" name="maxDiscountRupees" type="number" min={0} step="0.01" hint="Optional cap for percent discounts" />
              <div className="grid grid-cols-2 gap-3">
                <Input label="Valid from" name="validFrom" type="date" />
                <Input label="Valid to" name="validTo" type="date" />
              </div>
              <SubmitButton pendingText="Creating…" className="justify-self-start"><Plus aria-hidden /> Create offer</SubmitButton>
            </form>
          )}
        </SectionCard>
      </div>
    </>
  );
}
