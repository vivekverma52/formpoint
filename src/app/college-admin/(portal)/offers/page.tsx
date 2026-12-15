import { collegeAdminGet, collegeAdminSession } from "@/lib/college-admin";
import { collegeAdminAction } from "../../actions";
import { DataTable, Flash, LoadError } from "../../ui";
import s from "../../college-admin.module.css";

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
      <div className={s.title}><div><h1>Offers</h1><p>Discounts your coupons are built on.</p></div></div>
      <Flash sp={sp} />

      <div className={s.card}>
        <h2>Create an offer</h2>
        {contracts.ok && activeContracts.length === 0 ? (
          <p className={s.empty}>No active partner contract yet — ask FormPoint ops to set one up before you can create offers.</p>
        ) : (
          <form action={collegeAdminAction} className={s.form}>
            <input type="hidden" name="op" value="offer.create" />
            <input type="hidden" name="back" value={back} />
            <input type="hidden" name="institutionId" value={id} />
            <label>Contract
              <select name="contractId" required defaultValue="">
                <option value="" disabled>Select…</option>
                {activeContracts.map((c) => <option key={c.id} value={c.id}>{c.contractNo}</option>)}
              </select>
            </label>
            <label>Course (optional — applies to all if blank)
              <select name="courseId" defaultValue="">
                <option value="">All courses</option>
                {courses.ok && courses.data.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </label>
            <label>Name<input name="name" required maxLength={150} placeholder="Early bird registration discount" /></label>
            <label>Applies to
              <select name="appliesTo" required defaultValue="REGISTRATION_FEE">
                <option value="REGISTRATION_FEE">Registration fee</option>
                <option value="FIRST_YEAR_FEE">First-year fee</option>
              </select>
            </label>
            <label>Discount type
              <select name="discountType" required defaultValue="PERCENT">
                <option value="PERCENT">Percent</option>
                <option value="FLAT">Flat (₹)</option>
              </select>
            </label>
            <label>Discount value<input name="discountValue" type="number" step="0.01" required min={0} /></label>
            <label>Max discount (₹, optional)<input name="maxDiscountRupees" type="number" min={0} step="0.01" /></label>
            <label>Valid from<input name="validFrom" type="date" /></label>
            <label>Valid to<input name="validTo" type="date" /></label>
            <button type="submit" className={s.btn}>Create offer</button>
          </form>
        )}
      </div>

      {!offers.ok ? <LoadError message={offers.message} /> : <DataTable rows={offers.data} empty="No offers yet." />}
    </>
  );
}
