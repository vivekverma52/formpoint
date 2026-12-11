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
  const [detailRes, contractsRes, rankingsRes] = await Promise.all([
    opsGet<Record<string, unknown>>("autofill", `/colleges/${encodeURIComponent(id)}`, token),
    opsGet<Record<string, unknown>[]>("autofill", `/colleges/${encodeURIComponent(id)}/contracts`, token),
    opsGet<Record<string, unknown>[]>("autofill", `/admin/colleges/${encodeURIComponent(id)}/rankings`, token),
  ]);
  const college = detailRes.ok ? detailRes.data : null;
  const title = String(college?.name ?? "College");

  return (
    <>
      <div className={s.title}><div><h1>{title}</h1><p><Link href="/owner-dashboard/ops/colleges" style={{ color: "var(--blue)" }}>← All colleges</Link></p></div></div>
      <Flash sp={sp} />
      {!college ? <LoadError message={detailRes.ok ? "College not found." : detailRes.message} /> : (
        <section className={s.card}>
          <h2>Details</h2>
          <Facts data={college} />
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
