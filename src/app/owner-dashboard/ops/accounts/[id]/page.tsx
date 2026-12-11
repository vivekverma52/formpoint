import Link from "next/link";
import { ASSIGNABLE_ROLES } from "@/lib/admin";
import { ownerSession, opsGet } from "@/lib/superadmin";
import { opsAction } from "../../actions";
import { Facts, Flash, LoadError, OpButton } from "../../ui";
import s from "../../ops.module.css";

export const metadata = { title: "Account" };

type Props = { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

/** GET /admin/accounts/{id} → AccountSummary + roles[] + emailVerified/dob/gender, with every account action. */
export default async function AccountDetail({ params, searchParams }: Props) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const { token } = await ownerSession();
  const back = `/owner-dashboard/ops/accounts/${encodeURIComponent(id)}`;
  const res = await opsGet<Record<string, unknown>>("auth", `/admin/accounts/${encodeURIComponent(id)}`, token);
  const acct = res.ok ? res.data : null;
  const roles = Array.isArray(acct?.roles) ? (acct!.roles as unknown[]).map((r) => (typeof r === "string" ? r : String((r as { role?: string }).role ?? r))) : [];
  const title = String(acct?.email ?? acct?.displayName ?? "Account");

  return (
    <>
      <div className={s.title}><div><h1>{title}</h1><p><Link href="/owner-dashboard/ops/accounts" style={{ color: "var(--blue)" }}>← All accounts</Link></p></div></div>
      <Flash sp={sp} />
      {!acct ? <LoadError message={res.ok ? "Account not found." : res.message} /> : (
        <>
          <section className={s.card}>
            <h2>Details</h2>
            <Facts data={acct} />
          </section>
          <section className={s.card}>
            <h2>Actions</h2>
            <div className={s.toolbar}>
              <OpButton op="account.reactivate" back={back} fields={{ id }} tone="primary">Reactivate</OpButton>
              <OpButton op="account.suspend" back={back} fields={{ id }} tone="danger">Suspend</OpButton>
              <OpButton op="account.logoutAll" back={back} fields={{ id }}>Sign out of all devices</OpButton>
              <OpButton op="account.resetPassword" back={back} fields={{ id }}>Send password reset email</OpButton>
            </div>
          </section>
          <section className={s.card}>
            <h2>Roles</h2>
            {roles.length ? (
              <div className={s.toolbar}>
                {roles.map((r) => <OpButton key={r} op="account.removeRole" back={back} fields={{ id, role: r }} tone="danger">Remove {r}</OpButton>)}
              </div>
            ) : <p className={s.empty}>No roles listed.</p>}
            <form action={opsAction} className={s.form}>
              <input type="hidden" name="op" value="account.assignRole" />
              <input type="hidden" name="back" value={back} />
              <input type="hidden" name="id" value={id} />
              <label>Role
                <select name="role" required defaultValue="">
                  <option value="" disabled>Choose a role</option>
                  {ASSIGNABLE_ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
                </select>
              </label>
              <label>Scope type (optional)<input name="scopeType" placeholder="e.g. INSTITUTION" /></label>
              <label>Scope ID (optional)<input name="scopeId" placeholder="e.g. institution uuid" /></label>
              <button type="submit" className={s.btn}>Assign role</button>
            </form>
          </section>
        </>
      )}
    </>
  );
}
