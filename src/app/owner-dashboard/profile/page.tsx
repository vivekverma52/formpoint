import { Button } from "@/components/ui";
import { logoutAction } from "@/app/(auth)/actions";
import { dummyProfile } from "@/components/superadmin/dummy-data";
import { ownerSession } from "@/lib/superadmin";
import s from "@/components/superadmin/dashboard.module.css";

export const metadata = { title: "Profile" };

export default async function OwnerProfilePage() {
  const { user } = await ownerSession();
  const initials = user.name.split(/\s+/).map((p) => p[0]).join("").slice(0, 2).toUpperCase() || "SA";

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

      <div className={s.profileGrid}>
        <aside className={`${s.card} ${s.profileSide}`}>
          <div className={s.avatarBig} aria-hidden>{initials}</div>
          <h3>{user.name}</h3>
          <p>{user.role}</p>
          <p style={{ marginTop: 8 }}>{dummyProfile.org}</p>
        </aside>

        <section className={s.card}>
          <div className={s.cardHead}>
            <h3>Account</h3>
          </div>
          <dl className={s.facts}>
            <div>
              <dt>Full name</dt>
              <dd>{user.name}</dd>
            </div>
            <div>
              <dt>Email</dt>
              <dd>{user.email}</dd>
            </div>
            <div>
              <dt>Role</dt>
              <dd>{user.role}</dd>
            </div>
            <div>
              <dt>Title</dt>
              <dd>{dummyProfile.title}</dd>
            </div>
            <div>
              <dt>Phone</dt>
              <dd>{dummyProfile.phone}</dd>
            </div>
            <div>
              <dt>Timezone</dt>
              <dd>{dummyProfile.timezone}</dd>
            </div>
          </dl>
        </section>
      </div>
    </div>
  );
}
