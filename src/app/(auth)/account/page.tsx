import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Button } from "@/components/ui";
import { Icon, type IconName } from "@/components/ui/Icon";
import { backendFetch } from "@/lib/backend/services";
import { getAccessToken, getSessionClaims } from "@/lib/backend/session";
import type { AccountDevice, AccountMe } from "@/lib/backend/types";
import { completeness, getProfile } from "@/lib/profile";
import { logoutAction } from "../actions";
import { AccountNav, type NavItem } from "./AccountNav";
import { logoutAllAction, removeDeviceAction } from "./actions";
import { ChangeEmailForm, ChangePasswordForm, DeleteAccountForm, ProfileForm, ResendVerification } from "./AccountForms";
import s from "./account.module.css";

export const metadata: Metadata = { title: "My account", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

const SECTIONS: NavItem[] = [
  { id: "profile", label: "Profile", icon: "user" },
  { id: "email", label: "Email", icon: "mail" },
  { id: "password", label: "Password", icon: "lock" },
  { id: "devices", label: "Devices", icon: "device" },
  { id: "data", label: "Your data", icon: "database" },
];

const dateTime = (iso?: string) =>
  iso ? new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" }) : null;

function SectionHead({ icon, title, id, children }: { icon: IconName; title: string; id: string; children?: React.ReactNode }) {
  return (
    <div className={s.cardHead}>
      <span className={s.cardIcon} aria-hidden><Icon name={icon} size={18} /></span>
      <div>
        <h2 id={id}>{title}</h2>
        {children && <p>{children}</p>}
      </div>
    </div>
  );
}

/**
 * Account self-service (auth-service /account/*). Middleware guarantees a session (and refreshes an expired
 * access token) before this renders. If /account/me is unreachable, the page still works from the token's claims.
 */
export default async function AccountPage() {
  const token = await getAccessToken();
  if (!token) redirect("/login?next=/account");
  const claims = await getSessionClaims();

  const [meRes, devicesRes, profileRes] = await Promise.allSettled([
    backendFetch<AccountMe>("auth", "/account/me", { token }),
    backendFetch<AccountDevice[]>("auth", "/account/devices", { token }),
    getProfile(token),
  ]);
  const me: Partial<AccountMe> = meRes.status === "fulfilled" && meRes.value ? meRes.value : {};
  const devices = devicesRes.status === "fulfilled" && Array.isArray(devicesRes.value) ? devicesRes.value : null;
  const progress = completeness(profileRes.status === "fulfilled" ? profileRes.value : null);
  const pct = Math.round((progress.done / progress.total) * 100);

  const name = me.displayName ?? (typeof claims?.name === "string" ? claims.name : null);
  const email = me.email ?? claims?.email ?? null;
  const roles = me.roles ?? claims?.roles ?? [];
  const isAdmin = roles.some((r) => ["OPS", "DATA_TEAM", "SUPER_ADMIN"].includes(r));

  const shortcuts: { href: string; icon: IconName; title: string; hint: string }[] = [
    { href: "/applications", icon: "check", title: "Applications", hint: "Track every form" },
    { href: "/wallet", icon: "wallet", title: "Wallet", hint: "Points and rewards" },
    { href: "/account/notifications", icon: "bell", title: "Notifications", hint: "Alerts and reminders" },
    ...(isAdmin ? [{ href: "/admin", icon: "gear" as IconName, title: "Admin console", hint: "Ops tools" }] : []),
  ];

  return (
    <div className={s.page}>
      <header className={s.hero}>
        <div className={s.heroMain}>
          <div className={s.avatar} aria-hidden>{(name ?? email ?? "?").trim().charAt(0).toUpperCase()}</div>
          <div className={s.who}>
            <span className={s.eyebrow}>My account</span>
            <h1>{name ? `Hi, ${name.split(" ")[0]}` : "Welcome back"}</h1>
            <p>
              <span className={s.email}>{email}</span>
              {me.emailVerified === true && <span className={s.badgeOk}><Icon name="check" size={12} /> Verified</span>}
              {roles.map((r) => <span key={r} className={s.roleChip}>{r.replace(/_/g, " ").toLowerCase()}</span>)}
            </p>
          </div>
        </div>

        <div className={s.tiles}>
          <Link href="/profile" className={`${s.tile} ${s.tileMain}`}>
            <span className={s.ring} style={{ "--p": pct } as React.CSSProperties} aria-hidden><b className="num">{pct}%</b></span>
            <span className={s.tileText}>
              <strong>My profile</strong>
              <small>{progress.done === progress.total ? "Ready to auto-fill forms" : `${progress.done} of ${progress.total} steps done`}</small>
            </span>
            <Icon name="arrowRight" className={s.tileArrow} />
          </Link>
          {shortcuts.map((t) => (
            <Link key={t.href} href={t.href} className={s.tile}>
              <span className={s.tileIcon} aria-hidden><Icon name={t.icon} size={18} /></span>
              <span className={s.tileText}><strong>{t.title}</strong><small>{t.hint}</small></span>
              <Icon name="arrowRight" className={s.tileArrow} />
            </Link>
          ))}
        </div>
      </header>

      {meRes.status === "rejected" && (
        <p className={s.notice} role="status">Some account details couldn&apos;t be loaded right now. You can still make changes; try refreshing in a moment.</p>
      )}

      <div className={s.layout}>
        <AccountNav items={SECTIONS} footer={
          <form action={logoutAction}>
            <button type="submit" className={s.signOut}><Icon name="logout" size={17} /><span>Sign out</span></button>
          </form>
        } />

        <div className={s.sections}>
          <section id="profile" className={s.card} aria-labelledby="profile-title">
            <SectionHead icon="user" id="profile-title" title="Profile">Your name and contact details.</SectionHead>
            <ProfileForm me={me} />
          </section>

          <section id="email" className={s.card} aria-labelledby="email-title">
            <SectionHead icon="mail" id="email-title" title="Email">
              {email ?? "No email on file"}
              {me.emailVerified === true && <span className={s.badgeOk}>Verified</span>}
              {me.emailVerified === false && <span className={s.badgeWarn}>Not verified</span>}
            </SectionHead>
            {me.emailVerified === false && <ResendVerification />}
            <ChangeEmailForm />
          </section>

          <section id="password" className={s.card} aria-labelledby="password-title">
            <SectionHead icon="lock" id="password-title" title="Password">Use at least 8 characters. You&apos;ll stay signed in on this device.</SectionHead>
            <ChangePasswordForm />
          </section>

          <section id="devices" className={s.card} aria-labelledby="devices-title">
            <SectionHead icon="device" id="devices-title" title="Devices">Phones and browsers registered to your account.</SectionHead>
            {devices === null ? (
              <p className={s.muted}>Your devices couldn&apos;t be loaded right now.</p>
            ) : devices.length === 0 ? (
              <p className={s.empty}><Icon name="device" size={18} /> No other devices are registered.</p>
            ) : (
              <ul className={s.devices}>
                {devices.map((d) => (
                  <li key={d.id}>
                    <span className={s.deviceIcon} aria-hidden><Icon name="device" size={18} /></span>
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
            <SectionHead icon="database" id="data-title" title="Your data">Download your account data (profile, devices and roles) as a file, or ask us to delete your account.</SectionHead>
            <div className={s.inlineAction}>
              {/* Plain link (not a client-side transition): goes through the /api proxy, which adds your session; the browser saves the file. */}
              <a href="/api/account/export" download="formpoint-account-data.json" className={s.linkBtn}><Icon name="download" size={16} /> Download my data</a>
            </div>
            <div className={s.danger}>
              <h3>Delete account</h3>
              <p>Our team reviews every deletion request. Once it&apos;s completed, your profile, documents and applications are removed and this can&apos;t be undone.</p>
              <DeleteAccountForm />
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
