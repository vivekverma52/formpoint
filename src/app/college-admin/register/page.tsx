import { redirect } from "next/navigation";
import { Container } from "@/components/ui";
import { backendFetch } from "@/lib/backend/services";
import { getAccessToken } from "@/lib/backend/session";
import { registerCollegeAction } from "../actions";
import s from "../college-admin.module.css";

export const metadata = { title: "Register a college" };
export const dynamic = "force-dynamic";

interface RefOption { id: string; name: string }

async function submit(fd: FormData) {
  "use server";
  const res = await registerCollegeAction(fd);
  redirect(`/college-admin/register?${res.ok ? "done" : "error"}=${encodeURIComponent(res.message)}`);
}

type SP = { searchParams: Promise<Record<string, string | string[] | undefined>> };

/** POST /colleges/register — any signed-in account (not institution-scoped yet, see layout.tsx's own doc comment on why this page sits outside the (portal) route group). */
export default async function RegisterCollegePage({ searchParams }: SP) {
  const sp = await searchParams;
  const token = await getAccessToken({ refresh: true });
  if (!token) redirect("/login?next=/college-admin/register");
  const states = await backendFetch<RefOption[]>("autofill", "/ref/states", { token }).catch(() => [] as RefOption[]);
  const done = typeof sp.done === "string" ? sp.done : null;
  const error = typeof sp.error === "string" ? sp.error : null;

  return (
    <Container>
      <div style={{ padding: "32px 0 72px", maxWidth: 640 }}>
        <div className={s.title}><div><h1>Register your college</h1><p>Once submitted, FormPoint's ops team reviews it. You'll get the full college-admin portal once it's approved.</p></div></div>
        {error && <p className={s.error} role="alert">{error}</p>}
        {done && <p className={s.done} role="status">{done}</p>}
        <form action={submit} className={s.form} style={{ flexDirection: "column", alignItems: "stretch", marginTop: 16 }}>
          <label>College / institution name<input name="name" required maxLength={200} /></label>
          <label>Institution type
            <select name="institutionType" required defaultValue="">
              <option value="" disabled>Select…</option>
              <option value="UNIVERSITY">University</option>
              <option value="DEEMED_UNIVERSITY">Deemed university</option>
              <option value="COLLEGE">College</option>
              <option value="STANDALONE">Standalone institute</option>
            </select>
          </label>
          <label>Ownership
            <select name="ownership" required defaultValue="">
              <option value="" disabled>Select…</option>
              <option value="PRIVATE">Private</option>
              <option value="PRIVATE_AIDED">Private (aided)</option>
              <option value="STATE_GOVT">State government</option>
              <option value="CENTRAL_GOVT">Central government</option>
              <option value="PPP">Public-private partnership</option>
            </select>
          </label>
          <label>State
            <select name="stateCode" required defaultValue="">
              <option value="" disabled>Select…</option>
              {states.map((st) => <option key={st.id} value={st.id}>{st.name}</option>)}
            </select>
          </label>
          <label>Address line<input name="addressLine" maxLength={300} /></label>
          <label>PIN code<input name="pincode" maxLength={10} /></label>
          <label>Website<input name="websiteUrl" type="url" placeholder="https://" /></label>
          <label>Contact email<input name="email" type="email" /></label>
          <label>Contact phone<input name="phone" type="tel" /></label>
          <label>Established year<input name="establishedYear" type="number" min={1800} max={2027} /></label>
          <button type="submit" className={s.btn} style={{ alignSelf: "flex-start", marginTop: 8 }}>Submit for review</button>
        </form>
      </div>
    </Container>
  );
}
