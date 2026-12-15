import { Button } from "@/components/ui";
import { logoutAction } from "@/app/(auth)/actions";
import { ownerSession, opsGet } from "@/lib/superadmin";
import type { AccountMe } from "@/lib/backend/types";
import { LoadError } from "../ops/ui";
import s from "@/components/superadmin/dashboard.module.css";

export const metadata = { title: "Profile" };

export default async function OwnerProfilePage() {
  const { token, user } = await ownerSession();
  const res = await opsGet<AccountMe>("auth", "/account/me", token);
  const me = res.ok ? res.data : null;
  const name = me?.displayName || user.name;
  const initials = name.split(/\s+/).map((p) => p[0]).join("").slice(0, 2).toUpperCase() || "SA";

  return (
    <div className={s.page}>
      <div className={s.lead}>
        <div>
          <h2>Profile</h2>
          <p>Your Super Admin account details. Sign out ends the session on this device.</p>
        </div>
        <div className={s.actions}>
          <form action={logoutAction}>
            <Button type="submit" variant="outline">Sign out</Button>
          </form>
        </div>
      </div>

      {!res.ok ? <LoadError message={res.message} /> : null}

      <div className={s.profileGrid}>
        <aside className={`${s.card} ${s.profileSide}`}>
          <div className={s.avatarBig} aria-hidden>{initials}</div>
          <h3>{name}</h3>
          <p>{user.role}</p>
          <p style={{ marginTop: 8 }}>FormPoint</p>
        </aside>

        <section className={s.card}>
          <div className={s.cardHead}>
            <h3>Account</h3>
          </div>
          <dl className={s.facts}>
            <div>
              <dt>Full name</dt>
              <dd>{name}</dd>
            </div>
            <div>
              <dt>Email</dt>
              <dd>{me?.email ?? user.email}</dd>
            </div>
            <div>
              <dt>Role</dt>
              <dd>{user.role}</dd>
            </div>
            <div>
              <dt>Account type</dt>
              <dd>{me?.userType ?? "—"}</dd>
            </div>
            <div>
              <dt>Status</dt>
              <dd>{me?.status ?? "—"}</dd>
            </div>
            <div>
              <dt>Phone</dt>
              <dd>{me?.phone ?? "—"}</dd>
            </div>
            <div>
              <dt>Last login</dt>
              <dd>{me?.lastLoginAt ? new Date(me.lastLoginAt).toLocaleString("en-IN") : "—"}</dd>
            </div>
          </dl>
        </section>
      </div>
    </div>
  );
}
