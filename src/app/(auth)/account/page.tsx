import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Button } from "@/components/ui";
import { backendFetch } from "@/lib/backend/services";
import { getAccessToken, getSessionClaims } from "@/lib/backend/session";
import type { AccountDevice, AccountMe } from "@/lib/backend/types";
import { logoutAction } from "../actions";
import { logoutAllAction, removeDeviceAction } from "./actions";
import { ChangeEmailForm, ChangePasswordForm, DeleteAccountForm, ProfileForm, ResendVerification } from "./AccountForms";
import s from "./account.module.css";

export const metadata: Metadata = { title: "My account", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

const SECTIONS = [
  { id: "profile", label: "Profile" },
  { id: "email", label: "Email" },
  { id: "password", label: "Password" },
  { id: "devices", label: "Devices" },
  { id: "data", label: "Your data" },
];

const dateTime = (iso?: string) =>
  iso ? new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" }) : null;

/**
 * Account self-service (auth-service /account/*). Middleware guarantees a session (and refreshes an expired
 * access token) before this renders. If /account/me is unreachable, the page still works from the token's claims.
 */
export default async function AccountPage() {
  const token = await getAccessToken();
  if (!token) redirect("/login?next=/account");
  const claims = await getSessionClaims();

  const [meRes, devicesRes] = await Promise.allSettled([
    backendFetch<AccountMe>("auth", "/account/me", { token }),
    backendFetch<AccountDevice[]>("auth", "/account/devices", { token }),
  ]);
  const me: Partial<AccountMe> = meRes.status === "fulfilled" && meRes.value ? meRes.value : {};
  const devices = devicesRes.status === "fulfilled" && Array.isArray(devicesRes.value) ? devicesRes.value : null;

  const name = me.displayName ?? (typeof claims?.name === "string" ? claims.name : null);
  const email = me.email ?? claims?.email ?? null;
  const roles = me.roles ?? claims?.roles ?? [];

  return (
    <div className={s.page}>
      <header className={s.top}>
        {me.avatarUrl
          // eslint-disable-next-line @next/next/no-img-element -- an external Google-hosted URL, not a local/optimizable asset.
          ? <img src={me.avatarUrl} alt="" className={s.avatar} style={{ objectFit: "cover" }} aria-hidden referrerPolicy="no-referrer" />
          : <div className={s.avatar} aria-hidden>{(name ?? email ?? "?").trim().charAt(0).toUpperCase()}</div>}
        <div className={s.who}>
          <h1>{name ? `Hi, ${name}` : "My account"}</h1>
          <p>{email}{roles.length ? <> · <span className={s.role}>{roles.join(", ").toLowerCase()}</span></> : null}</p>
        </div>
        {roles.some((r) => ["OPS", "DATA_TEAM", "SUPER_ADMIN"].includes(r)) && <Button href="/owner-dashboard" variant="outline">Super Admin console</Button>}
        <Button href="/account/notifications" variant="outline">Notifications</Button>
        <Button href="/wallet" variant="outline">Wallet</Button>
        <Button href="/profile" variant="primary">My profile</Button>
        <form action={logoutAction}><Button type="submit" variant="outline">Sign out</Button></form>
      </header>

      {meRes.status === "rejected" && (
        <p className={s.notice} role="status">Some account details couldn&apos;t be loaded right now. You can still make changes; try refreshing in a moment.</p>
      )}

      <nav className={s.jump} aria-label="Account sections">
        {SECTIONS.map((x) => <a key={x.id} href={`#${x.id}`}>{x.label}</a>)}
      </nav>

      <section id="profile" className={s.card} aria-labelledby="profile-title">
        <div className={s.cardHead}><h2 id="profile-title">Profile</h2><p>Your name and contact details.</p></div>
        <ProfileForm me={me} />
      </section>

      <section id="email" className={s.card} aria-labelledby="email-title">
        <div className={s.cardHead}>
          <h2 id="email-title">Email</h2>
          <p>
            {email ?? "No email on file"}{" "}
            {me.emailVerified === true && <span className={s.badgeOk}>Verified</span>}
            {me.emailVerified === false && <span className={s.badgeWarn}>Not verified</span>}
          </p>
        </div>
        {me.emailVerified === false && <ResendVerification />}
        <ChangeEmailForm />
      </section>

      <section id="password" className={s.card} aria-labelledby="password-title">
        <div className={s.cardHead}><h2 id="password-title">Password</h2><p>Use at least 8 characters. You&apos;ll stay signed in on this device.</p></div>
        <ChangePasswordForm />
      </section>

      <section id="devices" className={s.card} aria-labelledby="devices-title">
        <div className={s.cardHead}><h2 id="devices-title">Devices</h2><p>Phones and browsers registered to your account.</p></div>
        {devices === null ? (
          <p className={s.muted}>Your devices couldn&apos;t be loaded right now.</p>
        ) : devices.length === 0 ? (
          <p className={s.muted}>No other devices are registered.</p>
        ) : (
          <ul className={s.devices}>
            {devices.map((d) => (
              <li key={d.id}>
                <div>
                  <strong>{d.platform || "Device"}{d.appVersion ? ` · app ${d.appVersion}` : ""}</strong>
                  <span>{[dateTime(d.lastSeenAt) && `Last active ${dateTime(d.lastSeenAt)}`, dateTime(d.createdAt) && `added ${dateTime(d.createdAt)}`].filter(Boolean).join(" · ")}</span>
                </div>
                <form action={removeDeviceAction}>
                  <input type="hidden" name="id" value={d.id} />
                  <Button type="submit" variant="ghost" size="sm">Remove</Button>
                </form>
              </li>
            ))}
          </ul>
        )}
        <form action={logoutAllAction} className={s.inlineAction}>
          <Button type="submit" variant="outline">Sign out of all devices</Button>
          <span className={s.muted}>Including this one. You&apos;ll need to sign in again.</span>
        </form>
      </section>

      <section id="data" className={s.card} aria-labelledby="data-title">
        <div className={s.cardHead}><h2 id="data-title">Your data</h2><p>Download your account data (profile, devices and roles) as a file, or ask us to delete your account.</p></div>
        <div className={s.inlineAction}>
          {/* Plain link (not a client-side transition): goes through the /api proxy, which adds your session; the browser saves the file. */}
          <a href="/api/account/export" download="formpoint-account-data.json" className={s.linkBtn}>Download my data</a>
        </div>
        <div className={s.danger}>
          <h3>Delete account</h3>
          <p>Our team reviews every deletion request. Once it&apos;s completed, your profile, documents and applications are removed and this can&apos;t be undone.</p>
          <DeleteAccountForm />
        </div>
      </section>
    </div>
  );
}
