import Link from "next/link";
import { notFound } from "next/navigation";
import { adminGet, adminSession } from "@/lib/admin";
import { adminAction } from "../../actions";
import { CheckedForm } from "../../CheckedForm";
import { COMMISSION_MODELS, EARN_EVENTS, RANKING_AGENCIES, RANKING_CATEGORIES } from "../../fields";
import { columnsOf, DataTable, Facts, Flash, LoadError, OpButton, rowsOf } from "../../ui";
import s from "../../admin.module.css";

export const metadata = { title: "College" };

type Props = { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };
const ID = /^[A-Za-z0-9_-]{1,64}$/;
const SHOWN = ["name", "shortName", "institutionType", "ownership", "districtName", "stateName", "verificationStatus", "isPartner", "websiteUrl", "email", "phone", "establishedYear"];

/**
 * One college: registration review, rankings (GET /colleges/{id}/rankings, POST /admin/colleges/{id}/rankings)
 * and partner contracts (GET / POST /colleges/{id}/contracts; POST is OPS/SUPER_ADMIN only).
 */
export default async function CollegeAdminPage({ params, searchParams }: Props) {
  const { id } = await params;
  if (!ID.test(id)) notFound();
  const sp = await searchParams;
  const { token } = await adminSession();
  const e = encodeURIComponent(id);
  const back = `/admin/colleges/${id}`;
  const [college, rankings, contracts] = await Promise.all([
    adminGet<Record<string, unknown>>("autofill", `/colleges/${e}`, token),
    adminGet<unknown>("autofill", `/colleges/${e}/rankings`, token),
    adminGet<unknown>("autofill", `/colleges/${e}/contracts`, token),
  ]);
  const published = college.ok && !!college.data;
  const missing = !college.ok && (college.status === 404 || college.status === 400);
  const status = published ? String(college.data.verificationStatus ?? "") : "";
  const name = published && typeof college.data.name === "string" ? college.data.name : "Unpublished college";
  const needsReview = missing || /PENDING|DRAFT/i.test(status);
  const year = new Date().getFullYear();

  return (
    <>
      <div className={s.title}>
        <div>
          <h1>{name}</h1>
          <p>Institution ID <code>{id}</code>{published && <> · <Link href={`/directory/${e}`} className={s.rowLink}>View public page</Link></>}</p>
        </div>
        <Link href="/admin/colleges" className={s.rowLink}>← All colleges</Link>
      </div>
      <Flash sp={sp} />

      {!college.ok && !missing && <LoadError message={college.message} />}
      {published && (
        <section className={s.card}>
          <h2>Profile</h2>
          <Facts data={Object.fromEntries(SHOWN.filter((k) => k in college.data).map((k) => [k, college.data[k]]))} />
        </section>
      )}

      {needsReview && (
        <section className={s.card}>
          <h2>Registration review</h2>
          <p className={s.note}>
            {missing ? "This college isn't published. If it's a new registration waiting for review, approve it to publish it, or reject it with a reason."
              : `Status: ${status}. Approving publishes it in search.`}
          </p>
          <div className={s.toolbar}>
            <OpButton op="college.approve" back={back} fields={{ id }} tone="primary">Approve and publish</OpButton>
          </div>
          <form action={adminAction} className={s.form}>
            <input type="hidden" name="op" value="college.reject" />
            <input type="hidden" name="back" value={back} />
            <input type="hidden" name="id" value={id} />
            <label data-wide>Reason for rejecting (shared with the college)<input name="reason" required maxLength={500} /></label>
            <button type="submit" className={s.op} data-tone="danger">Reject registration</button>
          </form>
        </section>
      )}

      <section className={s.card}>
        <h2>Rankings</h2>
        <p className={s.note}>Entered by FormPoint only: a college can&apos;t grade itself. Each entry adds to the college&apos;s rank history on its public page.</p>
        {!rankings.ok ? <LoadError message={rankings.message} /> : <DataTable rows={rowsOf(rankings.data)} omit={["id", "institutionId"]} empty="No rankings yet." />}
        <CheckedForm check="ranking">
          <input type="hidden" name="op" value="college.addRanking" />
          <input type="hidden" name="back" value={back} />
          <input type="hidden" name="id" value={id} />
          <label>Agency
            <select name="agency" required defaultValue="">
              <option value="" disabled>Choose</option>
              {RANKING_AGENCIES.map((a) => <option key={a.code} value={a.code}>{a.label}</option>)}
            </select>
          </label>
          <label>Category<input name="category" list="ranking-categories" maxLength={60} placeholder="e.g. Engineering" /></label>
          <label>Year<input name="year" type="number" required min={1994} max={year + 1} defaultValue={year} /></label>
          <label>NIRF rank<input name="rank" type="number" min={1} max={9999} placeholder="For NIRF" /></label>
          <label>Grade<input name="grade" maxLength={40} placeholder="For NAAC / NBA, e.g. A++" /></label>
          <datalist id="ranking-categories">{RANKING_CATEGORIES.map((c) => <option key={c} value={c} />)}</datalist>
          <button type="submit" className={s.btn}>Add ranking</button>
        </CheckedForm>
      </section>

      <section className={s.card}>
        <h2>Partner contracts</h2>
        <p className={s.note}>Commission terms are agreed with the college offline. Only OPS and Super admins can add a contract; colleges can&apos;t.</p>
        {!contracts.ok ? <LoadError message={contracts.message} /> : <DataTable rows={rowsOf(contracts.data)} empty="No contracts yet."
          columns={columnsOf(rowsOf(contracts.data), ["commissionModel", "commissionPercent", "commissionPaise", "earnEvent", "validFrom", "validTo", "registrationDiscountCapPaise", "firstYearDiscountCapPaise"], ["id", "institutionId"], 9)} />}
        <CheckedForm check="contract">
          <input type="hidden" name="op" value="college.addContract" />
          <input type="hidden" name="back" value={back} />
          <input type="hidden" name="id" value={id} />
          <label>Commission type
            <select name="commissionModel" required defaultValue="">
              <option value="" disabled>Choose</option>
              {COMMISSION_MODELS.map((m) => <option key={m.code} value={m.code}>{m.label}</option>)}
            </select>
          </label>
          <label>Commission (% or ₹)<input name="commissionValue" required inputMode="decimal" placeholder="e.g. 8 or 5000" /></label>
          <label>Earned
            <select name="earnEvent" required defaultValue="">
              <option value="" disabled>Choose</option>
              {EARN_EVENTS.map((m) => <option key={m.code} value={m.code}>{m.label}</option>)}
            </select>
          </label>
          <label>Registration discount cap (₹)<input name="registrationDiscountCap" inputMode="numeric" pattern="\d{1,9}" placeholder="Optional" /></label>
          <label>First-year discount cap (₹)<input name="firstYearDiscountCap" inputMode="numeric" pattern="\d{1,9}" placeholder="Optional" /></label>
          <label>Starts<input name="validFrom" type="date" required /></label>
          <label>Ends<input name="validTo" type="date" /></label>
          <button type="submit" className={s.btn}>Add contract</button>
        </CheckedForm>
      </section>
    </>
  );
}
