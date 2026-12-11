import { collegeAdminGet, collegeAdminSession } from "@/lib/college-admin";
import { collegeAdminAction } from "../../actions";
import { DataTable, Flash, LoadError } from "../../ui";
import s from "../../college-admin.module.css";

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
      <div className={s.title}><div><h1>Coupons</h1><p>What a student actually types at checkout.</p></div></div>
      <Flash sp={sp} />

      <div className={s.card}>
        <h2>Create a coupon</h2>
        {offers.ok && offers.data.length === 0 ? (
          <p className={s.empty}>No offers yet — create one first.</p>
        ) : (
          <form action={collegeAdminAction} className={s.form}>
            <input type="hidden" name="op" value="coupon.create" />
            <input type="hidden" name="back" value={back} />
            <input type="hidden" name="institutionId" value={id} />
            <label>Code<input name="code" required maxLength={40} placeholder="WELCOME500" style={{ textTransform: "uppercase" }} /></label>
            <label>Offer
              <select name="offerId" required defaultValue="">
                <option value="" disabled>Select…</option>
                {offers.ok && offers.data.map((o) => <option key={o.id} value={o.id}>{o.name} ({o.status})</option>)}
              </select>
            </label>
            <label>Max uses (total)<input name="maxUses" type="number" required min={1} /></label>
            <label>Per-student limit (optional)<input name="perStudentLimit" type="number" min={1} /></label>
            <label>Valid from<input name="validFrom" type="datetime-local" required /></label>
            <label>Valid to<input name="validTo" type="datetime-local" required /></label>
            <label>Channel
              <select name="channel" defaultValue="PUBLIC">
                <option value="PUBLIC">Public</option>
                <option value="CONSULTANT">Consultant</option>
                <option value="CAMPAIGN">Campaign</option>
              </select>
            </label>
            <button type="submit" className={s.btn}>Create coupon</button>
          </form>
        )}
      </div>

      {!coupons.ok ? <LoadError message={coupons.message} /> : <DataTable rows={coupons.data} empty="No coupons yet." />}
    </>
  );
}
