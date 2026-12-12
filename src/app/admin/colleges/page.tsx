import Link from "next/link";
import { redirect } from "next/navigation";
import { adminGet, adminSession, qs } from "@/lib/admin";
import { adminAction } from "../actions";
import { DataTable, Flash, LoadError, rowsOf } from "../ui";
import s from "../admin.module.css";

export const metadata = { title: "Colleges" };

type SP = { searchParams: Promise<Record<string, string | string[] | undefined>> };
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.trim() || "";
const ID = /^[A-Za-z0-9_-]{1,64}$/;

/**
 * Self-registered colleges (POST /admin/colleges/{id}/approve, /reject?reason=), and the way in to a college's
 * rankings and contracts. The API has no list of pending registrations yet, so review starts from the
 * institution ID that POST /colleges/register returns. Search covers published colleges (public GET /colleges).
 */
export default async function CollegesAdminPage({ searchParams }: SP) {
  const sp = await searchParams;
  const open = one(sp.open);
  if (open && ID.test(open)) redirect(`/admin/colleges/${encodeURIComponent(open)}`);
  const q = one(sp.q).slice(0, 80);
  const { token } = await adminSession();
  const back = "/admin/colleges";
  const res = q ? await adminGet<unknown>("autofill", `/colleges${qs({ q, limit: 20 })}`, token) : null;
  const rows = res?.ok ? rowsOf(res.data).map((r) => ({
    id: r.id,
    name: r.name,
    place: [r.districtName, r.stateName].filter(Boolean).join(", ") || null,
    type: r.institutionType,
    partner: r.isPartner,
    status: r.verificationStatus,
  })) : [];

  return (
    <>
      <div className={s.title}><div><h1>Colleges</h1><p>Review new registrations, and enter rankings and partner contracts.</p></div></div>
      <Flash sp={sp} />
      {open && !ID.test(open) && <p className={s.error} role="alert">That institution ID doesn&apos;t look right.</p>}

      <section className={s.card}>
        <h2>Find a college</h2>
        <form className={s.toolbar} action={back} method="get" role="search">
          <input name="q" placeholder="College name, e.g. Shri Ram College" defaultValue={q} aria-label="College name" maxLength={80} />
          <button type="submit">Search</button>
          {q && <Link href={back}>Clear</Link>}
        </form>
        <form className={s.toolbar} action={back} method="get">
          <input name="open" placeholder="Or open by institution ID" aria-label="Institution ID" defaultValue={open} />
          <button type="submit">Open</button>
        </form>
        <p className={s.note}>Search shows published colleges only. A registration waiting for review isn&apos;t published yet: open it by ID.</p>
        {res && (!res.ok ? <LoadError message={res.message} /> : (
          <DataTable rows={rows} columns={["name", "place", "type", "partner", "status"]}
            link={(r) => (r.id ? `/admin/colleges/${encodeURIComponent(String(r.id))}` : null)} empty="No published college matches that name." />
        ))}
      </section>

      <section className={s.card}>
        <h2>Review a registration</h2>
        <p className={s.note}>
          A college that registers itself stays hidden until it&apos;s approved. There&apos;s no list of waiting registrations in the API yet,
          so use the institution ID from the registration request.
        </p>
        <div className={s.cols}>
          <form action={adminAction} className={s.form}>
            <input type="hidden" name="op" value="college.approve" />
            <input type="hidden" name="back" value={back} />
            <label>Institution ID<input name="id" required pattern="[A-Za-z0-9_\-]{1,64}" /></label>
            <button type="submit" className={s.btn}>Approve and publish</button>
          </form>
          <form action={adminAction} className={s.form}>
            <input type="hidden" name="op" value="college.reject" />
            <input type="hidden" name="back" value={back} />
            <label>Institution ID<input name="id" required pattern="[A-Za-z0-9_\-]{1,64}" /></label>
            <label data-wide>Reason (shared with the college)<input name="reason" required maxLength={500} placeholder="e.g. Couldn't verify AICTE approval" /></label>
            <button type="submit" className={s.btn} style={{ background: "#b91c1c" }}>Reject</button>
          </form>
        </div>
      </section>
    </>
  );
}
