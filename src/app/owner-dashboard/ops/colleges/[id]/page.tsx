import Link from "next/link";
import { ownerSession, opsGet } from "@/lib/superadmin";
import { addPlacementAction, opsAction, uploadOpsMediaAction } from "../../actions";
import { DataTable, Facts, Flash, LoadError, OpButton } from "../../ui";
import s from "../../ops.module.css";

export const metadata = { title: "College" };

type Props = { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };
type Row = Record<string, unknown>;

const localDateTime = (v: unknown) => {
  if (typeof v !== "string" || !v) return "";
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

/** Super Admin college workspace: profile, courses, contracts, offers, coupons, rankings, placements, scholarships, media. */
export default async function CollegeDetailPage({ params, searchParams }: Props) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const { token } = await ownerSession();
  const back = `/owner-dashboard/ops/colleges/${encodeURIComponent(id)}`;
  const enc = encodeURIComponent(id);
  const [detailRes, contractsRes, rankingsRes, coursesRes, offersRes, couponsRes, placementsRes, scholarshipsRes, mediaRes, facilitiesRes, highlightsRes, degreesRes] = await Promise.all([
    opsGet<Row>("autofill", `/admin/colleges/${enc}`, token),
    opsGet<Row[]>("autofill", `/colleges/${enc}/contracts`, token),
    opsGet<Row[]>("autofill", `/admin/colleges/${enc}/rankings`, token),
    opsGet<Row[]>("autofill", `/colleges/${enc}/courses`, token),
    opsGet<Row[]>("autofill", `/colleges/${enc}/offers`, token),
    opsGet<Row[]>("autofill", `/colleges/${enc}/coupons`, token),
    opsGet<Row[]>("autofill", `/admin/colleges/${enc}/placements`, token),
    opsGet<Row[]>("autofill", `/admin/colleges/${enc}/scholarships`, token),
    opsGet<Row[]>("autofill", `/colleges/${enc}/media`, token),
    opsGet<Row[]>("autofill", `/colleges/${enc}/facilities`, token),
    opsGet<{ highlights?: unknown }>("autofill", `/colleges/${enc}/highlights`, token),
    opsGet<Row[]>("autofill", "/admin/ref/degrees?limit=200", token),
  ]);
  const college = detailRes.ok ? detailRes.data : null;
  const title = String(college?.name ?? "College");
  const isPartner = college?.isPartner === true;
  const activeContracts = (contractsRes.ok ? contractsRes.data : []).filter((c) => c.status === "ACTIVE");
  const courses = coursesRes.ok && Array.isArray(coursesRes.data) ? coursesRes.data : [];
  const offers = offersRes.ok && Array.isArray(offersRes.data) ? offersRes.data : [];
  const coupons = couponsRes.ok && Array.isArray(couponsRes.data) ? couponsRes.data : [];
  const scholarships = scholarshipsRes.ok && Array.isArray(scholarshipsRes.data) ? scholarshipsRes.data : [];
  const media = mediaRes.ok && Array.isArray(mediaRes.data) ? mediaRes.data : [];
  const degrees = degreesRes.ok && Array.isArray(degreesRes.data) ? degreesRes.data : [];
  const highlightText = (() => {
    const raw = highlightsRes.ok ? highlightsRes.data.highlights : null;
    if (Array.isArray(raw)) return raw.map(String).join("\n");
    if (typeof raw === "string") {
      try { const parsed = JSON.parse(raw); return Array.isArray(parsed) ? parsed.map(String).join("\n") : raw; }
      catch { return raw; }
    }
    return "";
  })();
  const facilityText = (facilitiesRes.ok && Array.isArray(facilitiesRes.data) ? facilitiesRes.data : [])
    .map((f) => `${f.facilityCode ?? ""}${f.detail ? ` | ${f.detail}` : ""}`).join("\n");
  const courseExtras = await Promise.all(courses.map(async (c) => {
    const courseId = String(c.id ?? "");
    if (!courseId) return { courseId, fees: [] as Row[], exams: [] as Row[], feesError: null as string | null, examsError: null as string | null };
    const [feesRes, examsRes] = await Promise.all([
      opsGet<Row[]>("autofill", `/colleges/${enc}/courses/${encodeURIComponent(courseId)}/fees`, token),
      opsGet<Row[]>("autofill", `/colleges/${enc}/courses/${encodeURIComponent(courseId)}/qualifying-exams`, token),
    ]);
    return {
      courseId,
      fees: feesRes.ok && Array.isArray(feesRes.data) ? feesRes.data : [],
      exams: examsRes.ok && Array.isArray(examsRes.data) ? examsRes.data : [],
      feesError: feesRes.ok ? null : feesRes.message,
      examsError: examsRes.ok ? null : examsRes.message,
    };
  }));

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
          </form>
          <form action={opsAction} className={s.form} style={{ marginTop: 12 }}>
            <input type="hidden" name="op" value="college.publishStatus" />
            <input type="hidden" name="back" value={back} />
            <input type="hidden" name="id" value={id} />
            <label>Publish status
              <select name="publishStatus" defaultValue={String(college.publishStatus ?? "DRAFT")}>
                <option value="DRAFT">Draft</option>
                <option value="PUBLISHED">Published</option>
                <option value="HIDDEN">Hidden</option>
              </select>
            </label>
            <button type="submit" className={s.btn}>Update publish status</button>
          </form>
          <form action={opsAction} className={s.form} style={{ marginTop: 12 }}>
            <input type="hidden" name="op" value="college.profile" />
            <input type="hidden" name="back" value={back} />
            <input type="hidden" name="institutionId" value={id} />
            <label>Short name<input name="shortName" defaultValue={String(college.shortName ?? "")} /></label>
            <label>Website<input name="websiteUrl" defaultValue={String(college.websiteUrl ?? "")} /></label>
            <label>Email<input name="email" type="email" defaultValue={String(college.email ?? "")} /></label>
            <label>Phone<input name="phone" defaultValue={String(college.phone ?? "")} /></label>
            <label>Established year<input name="establishedYear" type="number" defaultValue={college.establishedYear ? String(college.establishedYear) : ""} /></label>
            <label>Address<input name="addressLine" defaultValue={String(college.addressLine ?? "")} /></label>
            <label>Pincode<input name="pincode" defaultValue={String(college.pincode ?? "")} /></label>
            <button type="submit" className={s.btn}>Save profile</button>
          </form>
        </section>
      )}

      <section className={s.card}>
        <h2>Courses</h2>
        {!coursesRes.ok ? <LoadError message={coursesRes.message} /> : (
          <DataTable rows={courses} empty="No courses yet." actions={(r) => {
            const courseId = String(r.id ?? "");
            return courseId ? <OpButton op="course.deactivate" back={back} fields={{ institutionId: id, courseId }} tone="danger">Deactivate</OpButton> : null;
          }} />
        )}
        <form action={opsAction} className={s.form}>
          <input type="hidden" name="op" value="course.create" />
          <input type="hidden" name="back" value={back} />
          <input type="hidden" name="institutionId" value={id} />
          <label>Name<input name="name" required /></label>
          <label>Mode
            <select name="mode" required defaultValue="FULL_TIME">
              <option value="FULL_TIME">Full time</option>
              <option value="PART_TIME">Part time</option>
              <option value="ONLINE">Online</option>
              <option value="DISTANCE">Distance</option>
            </select>
          </label>
          <label>Degree
            <select name="degreeId" defaultValue="">
              <option value="">None</option>
              {degrees.map((d) => <option key={String(d.id)} value={String(d.id)}>{String(d.name ?? d.code)}</option>)}
            </select>
          </label>
          <label>Duration (months)<input name="durationMonths" type="number" min={1} /></label>
          <label>Intake<input name="intake" type="number" min={1} /></label>
          <button type="submit" className={s.btn}>Add course</button>
        </form>
        {courses.map((c) => (
          <form key={String(c.id)} action={opsAction} className={s.form}>
            <input type="hidden" name="op" value="course.update" />
            <input type="hidden" name="back" value={back} />
            <input type="hidden" name="institutionId" value={id} />
            <input type="hidden" name="courseId" value={String(c.id ?? "")} />
            <label>Course name<input name="name" required defaultValue={String(c.name ?? "")} /></label>
            <label>Mode
              <select name="mode" required defaultValue={String(c.mode ?? "FULL_TIME")}>
                <option value="FULL_TIME">Full time</option>
                <option value="PART_TIME">Part time</option>
                <option value="ONLINE">Online</option>
                <option value="DISTANCE">Distance</option>
              </select>
            </label>
            <label>Duration (months)<input name="durationMonths" type="number" defaultValue={c.durationMonths != null ? String(c.durationMonths) : ""} /></label>
            <label>Intake<input name="intake" type="number" defaultValue={c.intake != null ? String(c.intake) : ""} /></label>
            <label>Status
              <select name="status" defaultValue={String(c.status ?? "ACTIVE")}>
                <option value="ACTIVE">Active</option>
                <option value="DISCONTINUED">Discontinued</option>
              </select>
            </label>
            <label style={{ display: "flex", alignItems: "center", gap: 6 }}><input type="checkbox" name="applicationOpen" defaultChecked={c.applicationOpen === true} /> Applications open</label>
            <button type="submit" className={s.btn}>Update {String(c.name ?? "course")}</button>
          </form>
        ))}
        {courses.map((c) => {
          const extra = courseExtras.find((x) => x.courseId === String(c.id ?? ""));
          const feeText = (extra?.fees ?? []).map((fee) => [
            fee.academicYear ?? "", fee.categoryCode ?? "", fee.quota ?? "GENERAL", fee.yearOfStudy ?? 1,
            fee.component ?? "", fee.amountPaise != null ? Number(fee.amountPaise) / 100 : "", fee.isRefundable ? "yes" : "no",
          ].join(" | ")).join("\n");
          const examText = (extra?.exams ?? []).map((exam) => [exam.examCode ?? "", exam.minScore ?? "", exam.notes ?? ""].join(" | ")).join("\n");
          return (
            <div key={`meta-${String(c.id)}`}>
              {extra?.feesError ? <LoadError message={extra.feesError} /> : null}
              <form action={opsAction} className={s.form}>
                <input type="hidden" name="op" value="course.fees" />
                <input type="hidden" name="back" value={back} />
                <input type="hidden" name="institutionId" value={id} />
                <input type="hidden" name="courseId" value={String(c.id ?? "")} />
                <label style={{ flex: "1 1 100%" }}>Fees for {String(c.name ?? "course")}, one row per line as <code>year | category | quota | study year | component | amount ₹ | refundable</code>
                  <textarea name="fees" rows={4} defaultValue={feeText} />
                </label>
                <button type="submit" className={s.btn}>Save fees</button>
              </form>
              {extra?.examsError ? <LoadError message={extra.examsError} /> : null}
              <form action={opsAction} className={s.form}>
                <input type="hidden" name="op" value="course.qualifyingExams" />
                <input type="hidden" name="back" value={back} />
                <input type="hidden" name="institutionId" value={id} />
                <input type="hidden" name="courseId" value={String(c.id ?? "")} />
                <label style={{ flex: "1 1 100%" }}>Qualifying exams for {String(c.name ?? "course")}, one row per line as <code>exam code | min score | notes</code>
                  <textarea name="exams" rows={3} defaultValue={examText} />
                </label>
                <button type="submit" className={s.btn}>Save qualifying exams</button>
              </form>
            </div>
          );
        })}
      </section>

      <section className={s.card}>
        <h2>Contracts</h2>
        {!contractsRes.ok ? <LoadError message={contractsRes.message} /> : (
          <DataTable rows={Array.isArray(contractsRes.data) ? contractsRes.data : []} empty="No commission contracts yet. Create one below to unlock this college's offers and coupons." />
        )}
      </section>
      <section className={s.card}>
        <h2>Create a contract</h2>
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
        {!offersRes.ok ? <LoadError message={offersRes.message} /> : (
          <DataTable rows={offers} empty="No offers yet." actions={(r) => {
            const offerId = String(r.id ?? "");
            return offerId ? <OpButton op="offer.deactivate" back={back} fields={{ institutionId: id, offerId }} tone="danger">Deactivate</OpButton> : null;
          }} />
        )}
        <form action={opsAction} className={s.form}>
          <input type="hidden" name="op" value="offer.create" />
          <input type="hidden" name="back" value={back} />
          <input type="hidden" name="institutionId" value={id} />
          <label>Contract
            <select name="contractId" required defaultValue="">
              <option value="" disabled>Choose</option>
              {activeContracts.map((c) => (
                <option key={String(c.id)} value={String(c.id)}>{String(c.contractNo ?? c.id)}</option>
              ))}
            </select>
          </label>
          <label>Course (optional)
            <select name="courseId" defaultValue="">
              <option value="">Institution-wide</option>
              {courses.map((c) => <option key={String(c.id)} value={String(c.id)}>{String(c.name ?? c.id)}</option>)}
            </select>
          </label>
          <label>Offer name<input name="name" required /></label>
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
          <label>Max discount, ₹<input name="maxDiscountRupees" type="number" min={0} step="0.01" /></label>
          <label>Valid from<input name="validFrom" type="date" /></label>
          <label>Valid to<input name="validTo" type="date" /></label>
          <button type="submit" className={s.btn}>Create offer</button>
        </form>
        {offers.map((o) => (
          <form key={String(o.id)} action={opsAction} className={s.form}>
            <input type="hidden" name="op" value="offer.update" />
            <input type="hidden" name="back" value={back} />
            <input type="hidden" name="institutionId" value={id} />
            <input type="hidden" name="offerId" value={String(o.id ?? "")} />
            <label>Offer name<input name="name" required defaultValue={String(o.name ?? "")} /></label>
            <label>Applies to
              <select name="appliesTo" required defaultValue={String(o.appliesTo ?? "REGISTRATION_FEE")}>
                <option value="REGISTRATION_FEE">Registration fee</option>
                <option value="FIRST_YEAR_FEE">First-year fee</option>
              </select>
            </label>
            <label>Discount type
              <select name="discountType" required defaultValue={String(o.discountType ?? "PERCENT")}>
                <option value="PERCENT">Percent</option>
                <option value="FLAT">Flat</option>
              </select>
            </label>
            <label>Discount value<input name="discountValue" type="number" min={0} step="0.01" required defaultValue={o.discountValue != null ? String(o.discountValue) : ""} /></label>
            <label>Status
              <select name="status" defaultValue={String(o.status ?? "ACTIVE")}>
                <option value="ACTIVE">Active</option>
                <option value="INACTIVE">Inactive</option>
              </select>
            </label>
            <button type="submit" className={s.btn}>Update {String(o.name ?? "offer")}</button>
          </form>
        ))}
      </section>

      <section className={s.card}>
        <h2>Coupons</h2>
        {!couponsRes.ok ? <LoadError message={couponsRes.message} /> : (
          <DataTable
            rows={coupons.map((c) => ({ ...c, offerName: offers.find((o) => String(o.id) === String(c.offerId))?.name ?? "Offer" }))}
            empty="No coupons yet."
            actions={(r) => {
              const couponId = String(r.id ?? "");
              return couponId ? <OpButton op="coupon.deactivate" back={back} fields={{ institutionId: id, couponId }} tone="danger">Deactivate</OpButton> : null;
            }}
          />
        )}
        <form action={opsAction} className={s.form}>
          <input type="hidden" name="op" value="coupon.create" />
          <input type="hidden" name="back" value={back} />
          <input type="hidden" name="institutionId" value={id} />
          <label>Offer
            <select name="offerId" required defaultValue="">
              <option value="" disabled>Choose</option>
              {offers.map((o) => <option key={String(o.id)} value={String(o.id)}>{String(o.name ?? o.id)}</option>)}
            </select>
          </label>
          <label>Code<input name="code" required style={{ textTransform: "uppercase" }} /></label>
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
          <button type="submit" className={s.btn}>Create coupon</button>
        </form>
        {coupons.map((c) => (
          <form key={String(c.id)} action={opsAction} className={s.form}>
            <input type="hidden" name="op" value="coupon.update" />
            <input type="hidden" name="back" value={back} />
            <input type="hidden" name="institutionId" value={id} />
            <input type="hidden" name="couponId" value={String(c.id ?? "")} />
            <label>Coupon<input name="code" defaultValue={String(c.code ?? "")} disabled /></label>
            <label>Max uses<input name="maxUses" type="number" min={1} required defaultValue={c.maxUses != null ? String(c.maxUses) : ""} /></label>
            <label>Per-student limit<input name="perStudentLimit" type="number" min={1} defaultValue={c.perStudentLimit != null ? String(c.perStudentLimit) : "1"} /></label>
            <label>Valid from<input name="validFrom" type="datetime-local" required defaultValue={localDateTime(c.validFrom)} /></label>
            <label>Valid to<input name="validTo" type="datetime-local" required defaultValue={localDateTime(c.validTo)} /></label>
            <label>Status
              <select name="status" defaultValue={String(c.status ?? "ACTIVE")}>
                <option value="ACTIVE">Active</option>
                <option value="PAUSED">Paused</option>
                <option value="EXHAUSTED">Exhausted</option>
                <option value="EXPIRED">Expired</option>
              </select>
            </label>
            <button type="submit" className={s.btn}>Update {String(c.code ?? "coupon")}</button>
          </form>
        ))}
      </section>

      <section className={s.card}>
        <h2>Rankings</h2>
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
          <label>Grade / rank<input name="gradeOrRank" /></label>
          <label>Score<input name="score" type="number" min={0} max={100} step="0.01" /></label>
          <label>Category<input name="category" /></label>
          <label>Year<input name="year" type="number" min={2000} max={2100} required /></label>
          <label>Valid till<input name="validTill" type="date" /></label>
          <label style={{ flex: "1 1 100%" }}>Source URL<input name="sourceUrl" type="url" required /></label>
          <button type="submit" className={s.btn}>Save ranking</button>
        </form>
      </section>

      <section className={s.card}>
        <h2>Placements</h2>
        {!placementsRes.ok ? <LoadError message={placementsRes.message} /> : (
          <DataTable
            rows={(Array.isArray(placementsRes.data) ? placementsRes.data : []).map((p) => ({
              ...p,
              courseName: courses.find((c) => String(c.id) === String(p.courseId))?.name ?? "Institution-wide",
            }))}
            empty="No placement rows yet."
          />
        )}
        <form action={addPlacementAction} className={s.form}>
          <input type="hidden" name="back" value={back} />
          <input type="hidden" name="institutionId" value={id} />
          <label>Course
            <select name="courseId" defaultValue="">
              <option value="">Institution-wide</option>
              {courses.map((c) => <option key={String(c.id)} value={String(c.id)}>{String(c.name ?? c.id)}</option>)}
            </select>
          </label>
          <label>Academic year<input name="academicYear" placeholder="2026-27" /></label>
          <label>Students placed<input name="studentsPlaced" type="number" min={0} /></label>
          <label>Median salary, ₹<input name="medianSalaryRupees" type="number" min={0} /></label>
          <label>Highest salary, ₹<input name="highestSalaryRupees" type="number" min={0} /></label>
          <label>Source URL<input name="sourceUrl" type="url" /></label>
          <label style={{ display: "flex", alignItems: "center", gap: 6 }}><input type="checkbox" name="verified" /> Verified</label>
          <button type="submit" className={s.btn}>Add placement row</button>
        </form>
      </section>

      <section className={s.card}>
        <h2>College scholarships</h2>
        {!scholarshipsRes.ok ? <LoadError message={scholarshipsRes.message} /> : (
          <DataTable
            rows={scholarships.map((row) => ({ ...row, courseName: courses.find((c) => String(c.id) === String(row.courseId))?.name ?? "Institution-wide" }))}
            empty="No college scholarships yet."
            actions={(r) => {
              const scholarshipId = String(r.id ?? "");
              return scholarshipId ? <OpButton op="college.scholarship.delete" back={back} fields={{ institutionId: id, scholarshipId }} tone="danger">Delete</OpButton> : null;
            }}
          />
        )}
        <form action={opsAction} className={s.form}>
          <input type="hidden" name="op" value="college.scholarship.create" />
          <input type="hidden" name="back" value={back} />
          <input type="hidden" name="institutionId" value={id} />
          <label>Name<input name="name" required /></label>
          <label>Type
            <select name="type" required defaultValue="PERCENT">
              <option value="PERCENT">Percent</option>
              <option value="FLAT">Flat</option>
            </select>
          </label>
          <label>Value<input name="value" type="number" min={0} step="0.01" required /></label>
          <label>Max amount, ₹<input name="maxAmountRupees" type="number" min={0} /></label>
          <label>Course
            <select name="courseId" defaultValue="">
              <option value="">Institution-wide</option>
              {courses.map((c) => <option key={String(c.id)} value={String(c.id)}>{String(c.name ?? c.id)}</option>)}
            </select>
          </label>
          <label>Academic year<input name="academicYear" /></label>
          <label style={{ display: "flex", alignItems: "center", gap: 6 }}><input type="checkbox" name="stackable" /> Stackable</label>
          <button type="submit" className={s.btn}>Add scholarship</button>
        </form>
        {scholarships.map((row) => (
          <form key={String(row.id)} action={opsAction} className={s.form}>
            <input type="hidden" name="op" value="college.scholarship.update" />
            <input type="hidden" name="back" value={back} />
            <input type="hidden" name="institutionId" value={id} />
            <input type="hidden" name="scholarshipId" value={String(row.id ?? "")} />
            <label>Name<input name="name" required defaultValue={String(row.name ?? "")} /></label>
            <label>Type
              <select name="type" required defaultValue={String(row.type ?? "PERCENT")}>
                <option value="PERCENT">Percent</option>
                <option value="FLAT">Flat</option>
              </select>
            </label>
            <label>Value<input name="value" type="number" min={0} step="0.01" required defaultValue={row.value != null ? String(row.value) : ""} /></label>
            <label>Status
              <select name="status" defaultValue={String(row.status ?? "ACTIVE")}>
                <option value="ACTIVE">Active</option>
                <option value="INACTIVE">Inactive</option>
              </select>
            </label>
            <label style={{ display: "flex", alignItems: "center", gap: 6 }}><input type="checkbox" name="stackable" defaultChecked={row.stackable === true} /> Stackable</label>
            <button type="submit" className={s.btn}>Update {String(row.name ?? "scholarship")}</button>
          </form>
        ))}
      </section>

      <section className={s.card}>
        <h2>Media</h2>
        {!mediaRes.ok ? <LoadError message={mediaRes.message} /> : media.length === 0 ? <p className={s.empty}>No media uploaded yet.</p> : (
          <DataTable rows={media} empty="No media uploaded yet." actions={(r) => {
            const mediaId = String(r.mediaId ?? r.id ?? "");
            if (!mediaId) return null;
            return (
              <>
                <a href={`/api/colleges/${encodeURIComponent(id)}/media/${encodeURIComponent(mediaId)}/file`} target="_blank" rel="noopener noreferrer" className={s.op}>View file</a>
                <OpButton op="media.delete" back={back} fields={{ institutionId: id, mediaId }} tone="danger">Delete</OpButton>
              </>
            );
          }} />
        )}
        <form action={uploadOpsMediaAction} className={s.form}>
          <input type="hidden" name="back" value={back} />
          <input type="hidden" name="institutionId" value={id} />
          <label>Type
            <select name="type" required defaultValue="PHOTO">
              <option value="LOGO">Logo</option>
              <option value="PHOTO">Photo</option>
              <option value="BROCHURE">Brochure</option>
              <option value="VIDEO">Video</option>
            </select>
          </label>
          <label>File<input name="file" type="file" /></label>
          <label>Video URL<input name="url" type="url" /></label>
          <label>Sort order<input name="sortOrder" type="number" defaultValue={0} /></label>
          <button type="submit" className={s.btn}>Upload media</button>
        </form>
      </section>

      <section className={s.card}>
        <h2>Facilities and highlights</h2>
        <form action={opsAction} className={s.form}>
          <input type="hidden" name="op" value="college.facilities" />
          <input type="hidden" name="back" value={back} />
          <input type="hidden" name="institutionId" value={id} />
          <label style={{ flex: "1 1 100%" }}>Facilities, one per line as <code>CODE | detail</code>
            <textarea name="facilities" rows={5} defaultValue={facilityText} />
          </label>
          <button type="submit" className={s.btn}>Save facilities</button>
        </form>
        <form action={opsAction} className={s.form}>
          <input type="hidden" name="op" value="college.highlights" />
          <input type="hidden" name="back" value={back} />
          <input type="hidden" name="institutionId" value={id} />
          <label style={{ flex: "1 1 100%" }}>Highlights, one per line, max 6
            <textarea name="highlights" rows={4} defaultValue={highlightText} />
          </label>
          <button type="submit" className={s.btn}>Save highlights</button>
        </form>
      </section>
    </>
  );
}
