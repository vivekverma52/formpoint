import Link from "next/link";
import { ownerSession, opsGet } from "@/lib/superadmin";
import { opsAction } from "../../actions";
import { DataTable, Facts, Flash, LoadError } from "../../ui";
import s from "../../ops.module.css";

export const metadata = { title: "College" };

type Props = { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

/** GET /colleges/{id} (public detail) + GET /colleges/{id}/contracts (admin-only), with a contract-creation form. */
export default async function CollegeDetailPage({ params, searchParams }: Props) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const { token } = await ownerSession();
  const back = `/owner-dashboard/ops/colleges/${encodeURIComponent(id)}`;
  const [detailRes, contractsRes, rankingsRes, coursesRes, offersRes, couponsRes] = await Promise.all([
    opsGet<Record<string, unknown>>("autofill", `/colleges/${encodeURIComponent(id)}`, token),
    opsGet<Record<string, unknown>[]>("autofill", `/colleges/${encodeURIComponent(id)}/contracts`, token),
    opsGet<Record<string, unknown>[]>("autofill", `/admin/colleges/${encodeURIComponent(id)}/rankings`, token),
    opsGet<Record<string, unknown>[]>("autofill", `/colleges/${encodeURIComponent(id)}/courses`, token),
    opsGet<Record<string, unknown>[]>("autofill", `/colleges/${encodeURIComponent(id)}/offers`, token),
    opsGet<Record<string, unknown>[]>("autofill", `/colleges/${encodeURIComponent(id)}/coupons`, token),
  ]);
  const college = detailRes.ok ? detailRes.data : null;
  const title = String(college?.name ?? "College");
  const isPartner = college?.isPartner === true;
  const activeContracts = (contractsRes.ok ? contractsRes.data : []).filter((c: Record<string, unknown>) => c.status === "ACTIVE");
  const courses = coursesRes.ok ? coursesRes.data : [];
  const offers = offersRes.ok ? offersRes.data : [];

  return (
    <>
      <div className={s.title}><div><h1>{title}</h1><p><Link href="/owner-dashboard/ops/colleges" style={{ color: "var(--blue)" }}>← All colleges</Link></p></div></div>
      <Flash sp={sp} />
      {!college ? <LoadError message={detailRes.ok ? "College not found." : detailRes.message} /> : (
        <section className={s.card}>
          <h2>Details</h2>
          <Facts data={college} />
          <form action={opsAction} className={s.form} style={{ marginTop: 12 }}>
            <input type="hidden" name="op" value="partner.toggle" />
            <input type="hidden" name="back" value={back} />
            <input type="hidden" name="institutionId" value={id} />
            <input type="hidden" name="isPartner" value={isPartner ? "false" : "true"} />
            <button type="submit" className={s.btn}>{isPartner ? "Remove partner status" : "Make partner college"}</button>
            <p style={{ margin: "4px 0 0", fontSize: 13, color: "var(--mute)" }}>
              OPS/SUPER_ADMIN only. A partner college's live coupons appear on the public homepage rail (GET /colleges/partners).
            </p>
          </form>
        </section>
      )}
      <section className={s.card}>
        <h2>Contracts</h2>
        {!contractsRes.ok ? <LoadError message={contractsRes.message} /> : (
          <DataTable rows={Array.isArray(contractsRes.data) ? contractsRes.data : []} empty="No commission contracts yet. Create one below to unlock this college's offers and coupons." />
        )}
      </section>
      <section className={s.card}>
        <h2>Create a contract</h2>
        <p style={{ margin: 0, fontSize: 13, color: "var(--mute)" }}>OPS/SUPER_ADMIN only — never self-service. Required before this college can create offers or coupons.</p>
        <form action={opsAction} className={s.form}>
          <input type="hidden" name="op" value="contract.create" />
          <input type="hidden" name="back" value={back} />
          <input type="hidden" name="institutionId" value={id} />
          <label>Contract no.<input name="contractNo" required /></label>
          <label>Valid from<input name="validFrom" type="date" required /></label>
          <label>Valid to<input name="validTo" type="date" required /></label>
          <label>Commission model
            <select name="commissionModel" required defaultValue="">
              <option value="" disabled>Choose</option>
              <option value="PERCENT_FIRST_YEAR">Percent, first year</option>
              <option value="FLAT_PER_ADMISSION">Flat per admission</option>
              <option value="HYBRID">Hybrid</option>
              <option value="SLAB">Slab</option>
            </select>
          </label>
          <label>Commission % (if applicable)<input name="commissionPct" type="number" min={0} max={100} step="0.01" /></label>
          <label>Flat commission, ₹ (if applicable)<input name="commissionFlatRupees" type="number" min={0} step="0.01" /></label>
          <label>Earn event
            <select name="earnEvent" required defaultValue="">
              <option value="" disabled>Choose</option>
              <option value="APPLICATION_FEE_PAID">Application fee paid</option>
              <option value="SEAT_FEE_PAID">Seat fee paid</option>
              <option value="ENROLLED">Enrolled</option>
            </select>
          </label>
          <label>Reversal window, days<input name="reversalWindowDays" type="number" min={0} step={1} /></label>
          <label>Registration discount max %<input name="registrationDiscountMaxPct" type="number" min={0} max={100} step="0.01" /></label>
          <label>First-year discount max %<input name="firstYearDiscountMaxPct" type="number" min={0} max={100} step="0.01" /></label>
          <label>Settlement mode
            <select name="settlementMode" required defaultValue="">
              <option value="" disabled>Choose</option>
              <option value="SPLIT_AT_PAYMENT">Split at payment</option>
              <option value="MONTHLY_INVOICE">Monthly invoice</option>
            </select>
          </label>
          <button type="submit" className={s.btn}>Create contract</button>
        </form>
      </section>
      <section className={s.card}>
        <h2>Offers</h2>
        <p style={{ margin: 0, fontSize: 13, color: "var(--mute)" }}>One offer per course when a discount differs by course — leave course blank for an institution-wide offer. Requires an active contract above.</p>
        {!offersRes.ok ? <LoadError message={offersRes.message} /> : (
          <DataTable rows={offers} empty="No offers yet." />
        )}
        <form action={opsAction} className={s.form}>
          <input type="hidden" name="op" value="offer.create" />
          <input type="hidden" name="back" value={back} />
          <input type="hidden" name="institutionId" value={id} />
          <label>Contract
            <select name="contractId" required defaultValue="">
              <option value="" disabled>Choose</option>
              {activeContracts.map((c: Record<string, unknown>) => (
                <option key={String(c.id)} value={String(c.id)}>{String(c.contractNo ?? c.id)}</option>
              ))}
            </select>
          </label>
          <label>Course (optional — blank applies to every course)
            <select name="courseId" defaultValue="">
              <option value="">Institution-wide</option>
              {courses.map((c: Record<string, unknown>) => (
                <option key={String(c.id)} value={String(c.id)}>{String(c.name ?? c.id)}</option>
              ))}
            </select>
          </label>
          <label>Offer name<input name="name" required placeholder="e.g. Early-bird registration waiver" /></label>
          <label>Applies to
            <select name="appliesTo" required defaultValue="">
              <option value="" disabled>Choose</option>
              <option value="REGISTRATION_FEE">Registration fee</option>
              <option value="FIRST_YEAR_FEE">First-year fee</option>
            </select>
          </label>
          <label>Discount type
            <select name="discountType" required defaultValue="">
              <option value="" disabled>Choose</option>
              <option value="PERCENT">Percent</option>
              <option value="FLAT">Flat</option>
            </select>
          </label>
          <label>Discount value<input name="discountValue" type="number" min={0} step="0.01" required /></label>
          <label>Max discount, ₹ (if percent)<input name="maxDiscountRupees" type="number" min={0} step="0.01" /></label>
          <label>Valid from<input name="validFrom" type="date" /></label>
          <label>Valid to<input name="validTo" type="date" /></label>
          <button type="submit" className={s.btn}>Create offer</button>
        </form>
      </section>
      <section className={s.card}>
        <h2>Coupons</h2>
        <p style={{ margin: 0, fontSize: 13, color: "var(--mute)" }}>Each coupon redeems one offer above. A course with its own offer needs its own coupon code.</p>
        {!couponsRes.ok ? <LoadError message={couponsRes.message} /> : (
          <DataTable rows={Array.isArray(couponsRes.data) ? couponsRes.data : []} empty="No coupons yet." />
        )}
        <form action={opsAction} className={s.form}>
          <input type="hidden" name="op" value="coupon.create" />
          <input type="hidden" name="back" value={back} />
          <input type="hidden" name="institutionId" value={id} />
          <label>Offer
            <select name="offerId" required defaultValue="">
              <option value="" disabled>Choose</option>
              {offers.map((o: Record<string, unknown>) => (
                <option key={String(o.id)} value={String(o.id)}>{String(o.name ?? o.id)}</option>
              ))}
            </select>
          </label>
          <label>Code<input name="code" required placeholder="e.g. FORMPOINT25" style={{ textTransform: "uppercase" }} /></label>
          <label>Max uses<input name="maxUses" type="number" min={1} required /></label>
          <label>Per-student limit<input name="perStudentLimit" type="number" min={1} defaultValue={1} /></label>
          <label>Valid from<input name="validFrom" type="datetime-local" required /></label>
          <label>Valid to<input name="validTo" type="datetime-local" required /></label>
          <label>Channel
            <select name="channel" defaultValue="PUBLIC">
              <option value="PUBLIC">Public</option>
              <option value="CONSULTANT">Consultant</option>
              <option value="CAMPAIGN">Campaign</option>
            </select>
          </label>
          <label>Owner consultant id (if channel is Consultant)<input name="ownerConsultantId" /></label>
          <button type="submit" className={s.btn}>Create coupon</button>
        </form>
      </section>
      <section className={s.card}>
        <h2>Rankings</h2>
        <p style={{ margin: 0, fontSize: 13, color: "var(--mute)" }}>Quarterly manual entry — never self-service. Re-submitting the same body + year replaces that row instead of adding a duplicate.</p>
        {!rankingsRes.ok ? <LoadError message={rankingsRes.message} /> : (
          <DataTable rows={Array.isArray(rankingsRes.data) ? rankingsRes.data : []} empty="No rankings recorded yet." />
        )}
        <form action={opsAction} className={s.form}>
          <input type="hidden" name="op" value="ranking.record" />
          <input type="hidden" name="back" value={back} />
          <input type="hidden" name="institutionId" value={id} />
          <label>Body
            <select name="body" required defaultValue="">
              <option value="" disabled>Choose</option>
              <option value="NAAC">NAAC</option>
              <option value="NBA">NBA</option>
              <option value="NIRF">NIRF</option>
              <option value="INDIA_TODAY">India Today</option>
              <option value="THE_WEEK">The Week</option>
              <option value="OUTLOOK">Outlook</option>
            </select>
          </label>
          <label>Grade / rank<input name="gradeOrRank" placeholder="e.g. A++ or 42" /></label>
          <label>Score<input name="score" type="number" min={0} max={100} step="0.01" /></label>
          <label>Category<input name="category" placeholder="e.g. Engineering, Overall" /></label>
          <label>Year<input name="year" type="number" min={2000} max={2100} required /></label>
          <label>Valid till<input name="validTill" type="date" /></label>
          <label style={{ flex: "1 1 100%" }}>Source URL<input name="sourceUrl" type="url" required /></label>
          <button type="submit" className={s.btn}>Save ranking</button>
        </form>
      </section>
    </>
  );
}
