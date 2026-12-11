import { collegeAdminGet, collegeAdminSession } from "@/lib/college-admin";
import { collegeAdminAction } from "../../actions";
import { Flash, LoadError } from "../../ui";
import s from "../../college-admin.module.css";

export const metadata = { title: "Profile" };

interface CollegeDetail {
  name: string; shortName: string | null; websiteUrl: string | null; email: string | null; phone: string | null;
  establishedYear: number | null; addressLine: string | null; pincode: string | null;
}

type SP = { searchParams: Promise<Record<string, string | string[] | undefined>> };

/** PUT /colleges/{id}/profile — a full overwrite (not a partial patch), so this form always submits every field, pre-filled from GET /colleges/{id}. */
export default async function CollegeProfilePage({ searchParams }: SP) {
  const sp = await searchParams;
  const { token, institutionId } = await collegeAdminSession();
  const id = institutionId as string;
  const res = await collegeAdminGet<CollegeDetail>("autofill", `/colleges/${id}`, token);
  const back = "/college-admin/profile";

  return (
    <>
      <div className={s.title}><div><h1>Profile</h1><p>This is what students see on your college's page.</p></div></div>
      <Flash sp={sp} />
      {!res.ok ? <LoadError message={res.message} /> : (
        <div className={s.card}>
          <form action={collegeAdminAction} className={s.form} style={{ flexDirection: "column", alignItems: "stretch" }}>
            <input type="hidden" name="op" value="profile.update" />
            <input type="hidden" name="back" value={back} />
            <input type="hidden" name="institutionId" value={id} />
            <label>Short name<input name="shortName" defaultValue={res.data.shortName ?? ""} placeholder="e.g. IITM" /></label>
            <label>Website<input name="websiteUrl" type="url" defaultValue={res.data.websiteUrl ?? ""} placeholder="https://" /></label>
            <label>Contact email<input name="email" type="email" defaultValue={res.data.email ?? ""} /></label>
            <label>Contact phone<input name="phone" type="tel" defaultValue={res.data.phone ?? ""} /></label>
            <label>Established year<input name="establishedYear" type="number" min={1800} max={2027} defaultValue={res.data.establishedYear ?? ""} /></label>
            <label>Address line<input name="addressLine" defaultValue={res.data.addressLine ?? ""} /></label>
            <label>PIN code<input name="pincode" defaultValue={res.data.pincode ?? ""} /></label>
            <button type="submit" className={s.btn} style={{ alignSelf: "flex-start" }}>Save</button>
          </form>
        </div>
      )}
    </>
  );
}
