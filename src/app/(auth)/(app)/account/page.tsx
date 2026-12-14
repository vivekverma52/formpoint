import { ArrowRight, Bell, CheckCircle2, Database, Download, KeyRound, LogOut, Mail, MonitorSmartphone, ShieldAlert, ShieldCheck, UserRound, Wallet, type LucideIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { PageHeader } from "@/components/app-shell/PageHeader";
import { SectionCard } from "@/components/app-shell/SectionCard";
import { Alert } from "@/components/shadcn/alert";
import { Badge } from "@/components/shadcn/badge";
import { Button } from "@/components/shadcn/button";
import { Ring, Stagger, StaggerItem, StaggerLi } from "@/components/shadcn/motion";
import { getMe } from "@/lib/account";
import { backendFetch } from "@/lib/backend/services";
import { getAccessToken, getSessionClaims } from "@/lib/backend/session";
import type { AccountDevice, AccountMe } from "@/lib/backend/types";
import { completeness, getProfile } from "@/lib/profile";
import { getWallet } from "@/lib/wallet";
import { logoutAction } from "@/app/(auth)/actions";
import { AccountNav, type NavItem } from "./AccountNav";
import { logoutAllAction, removeDeviceAction } from "./actions";
import { ChangeEmailForm, ChangePasswordForm, DeleteAccountForm, ProfileForm, ResendVerification } from "./AccountForms";

export const metadata: Metadata = { title: "My account", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

const SECTIONS: NavItem[] = [
  { id: "profile", label: "Profile" },
  { id: "email", label: "Email" },
  { id: "password", label: "Password" },
  { id: "devices", label: "Devices" },
  { id: "data", label: "Your data" },
];

const dateTime = (iso?: string) =>
  iso ? new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" }) : null;

/**
 * Account overview and self-service (auth-service /account/*). Middleware guarantees a session (and refreshes
 * an expired access token) before this renders. If /account/me is unreachable, the page still works from the
 * token's claims.
 */
export default async function AccountPage() {
  const token = await getAccessToken();
  if (!token) redirect("/login?next=/account");
  const claims = await getSessionClaims();

  const [meRes, devicesRes, profileRes, wallet] = await Promise.all([
    getMe(token).then((v) => ({ ok: true as const, v })).catch(() => ({ ok: false as const })),
    backendFetch<AccountDevice[]>("auth", "/account/devices", { token }).catch(() => null),
    getProfile(token).catch(() => null),
    getWallet(token),
  ]);
  const me: Partial<AccountMe> = meRes.ok && meRes.v ? meRes.v : {};
  const devices = Array.isArray(devicesRes) ? devicesRes : null;
  const pct = completeness(profileRes).percent;

  const name = me.displayName ?? (typeof claims?.name === "string" ? claims.name : null);
  const email = me.email ?? claims?.email ?? null;
  const roles = me.roles ?? claims?.roles ?? [];

  const tiles: { href: string; icon: LucideIcon; title: string; hint: string; tone: string }[] = [
    { href: "/wallet", icon: Wallet, title: "Wallet", hint: wallet ? `${wallet.pointsBalance.toLocaleString("en-IN")} points` : "Points and rewards", tone: "bg-warning/12 text-warning" },
    { href: "/notifications", icon: Bell, title: "Notifications", hint: "Updates and reminders", tone: "bg-[#7c3aed]/12 text-[#8b5cf6]" },
  ];

  return (
    <div className="grid gap-5">
      <PageHeader
        eyebrow="Account"
        title={name ? <>Hi, <span className="text-brand">{name.split(" ")[0]}</span></> : "Welcome back"}
        description={
          <span className="flex flex-wrap items-center gap-2">
            <span>{email}</span>
            {me.emailVerified === true && <Badge variant="success"><CheckCircle2 aria-hidden /> Verified</Badge>}
            {me.emailVerified === false && <Badge variant="warning">Not verified</Badge>}
            {roles.filter((r) => r !== "STUDENT").map((r) => <Badge key={r} variant="outline" className="capitalize">{r.replace(/_/g, " ").toLowerCase()}</Badge>)}
          </span>
        }
        actions={
          <form action={logoutAction}>
            <Button type="submit" variant="outline" size="sm"><LogOut aria-hidden /> Sign out</Button>
          </form>
        }
        className="mb-1"
      />

      {/* ---------- Shortcuts ---------- */}
      <Stagger className="grid gap-3 sm:grid-cols-2 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1fr)]" delay={0.05}>
        <StaggerItem>
          <Link href="/profile" className="group relative flex h-full items-center gap-4 overflow-hidden rounded-2xl border border-border bg-card p-4 transition-all duration-300 hover:-translate-y-1 hover:border-primary/40 hover:shadow-[0_18px_40px_-20px_rgb(37_99_235/0.45)]">
            <div className="glow pointer-events-none absolute inset-0 opacity-70" aria-hidden />
            <Ring value={pct} size={64} stroke={6} label="Profile completeness" className="relative">
              <span className="text-sm font-bold text-foreground tabular-nums">{pct}%</span>
            </Ring>
            <span className="relative grid min-w-0 flex-1">
              <strong className="text-[15px] text-foreground">My profile</strong>
              <span className="text-[13px] text-muted-foreground">{pct >= 100 ? "Ready to auto-fill forms" : `${pct}% complete · keep going`}</span>
            </span>
            <ArrowRight className="relative size-4 text-muted-foreground transition-transform group-hover:translate-x-1 group-hover:text-primary" aria-hidden />
          </Link>
        </StaggerItem>
        {tiles.map((t) => (
          <StaggerItem key={t.href}>
            <Link href={t.href} className="group flex h-full items-center gap-3.5 rounded-2xl border border-border bg-card p-4 transition-all duration-300 hover:-translate-y-1 hover:border-primary/40">
              <span className={`grid size-11 shrink-0 place-items-center rounded-xl ${t.tone}`}><t.icon className="size-5" aria-hidden /></span>
              <span className="grid min-w-0 flex-1">
                <strong className="text-[15px] text-foreground">{t.title}</strong>
                <span className="truncate text-[13px] text-muted-foreground">{t.hint}</span>
              </span>
              <ArrowRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-1 group-hover:text-primary" aria-hidden />
            </Link>
          </StaggerItem>
        ))}
      </Stagger>

      {!meRes.ok && <Alert tone="warning">Some account details couldn&apos;t be loaded right now. You can still make changes; try refreshing in a moment.</Alert>}

      <AccountNav items={SECTIONS} />

      <SectionCard id="profile" icon={<UserRound />} title="Profile" description="Your name and contact details.">
        <ProfileForm me={me} />
      </SectionCard>

      <SectionCard id="email" icon={<Mail />} tone="violet" title="Email" contentClassName="grid gap-4"
        description={email ?? "No email on file"}
        action={me.emailVerified === true ? <Badge variant="success"><CheckCircle2 aria-hidden /> Verified</Badge> : me.emailVerified === false ? <Badge variant="warning">Not verified</Badge> : null}>
        {me.emailVerified === false && <ResendVerification />}
        <ChangeEmailForm />
      </SectionCard>

      <SectionCard id="password" icon={<KeyRound />} tone="amber" title="Password" description="Use at least 8 characters. You'll stay signed in on this device.">
        <ChangePasswordForm />
      </SectionCard>

      <SectionCard id="devices" icon={<MonitorSmartphone />} tone="green" title="Devices" description="Phones and browsers registered to your account." contentClassName="grid gap-4">
        {devices === null ? (
          <Alert tone="warning">Your devices couldn&apos;t be loaded right now.</Alert>
        ) : devices.length === 0 ? (
          <div className="flex items-center gap-3 rounded-xl border border-dashed border-border px-4 py-5 text-sm text-muted-foreground">
            <MonitorSmartphone className="size-5" aria-hidden /> No other devices are registered.
          </div>
        ) : (
          <Stagger className="grid gap-2">
            {devices.map((d) => (
              <StaggerLi key={d.id} className="flex list-none items-center gap-3 rounded-xl border border-border bg-background/40 p-3.5">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-muted text-muted-foreground"><MonitorSmartphone className="size-[18px]" aria-hidden /></span>
                <div className="min-w-0 flex-1">
                  <p className="m-0 text-sm font-semibold text-foreground">{d.platform || "Device"}{d.appVersion ? ` · app ${d.appVersion}` : ""}</p>
                  <p className="m-0 text-[13px] text-muted-foreground">{[dateTime(d.lastSeenAt) && `Last active ${dateTime(d.lastSeenAt)}`, dateTime(d.createdAt) && `added ${dateTime(d.createdAt)}`].filter(Boolean).join(" · ")}</p>
                </div>
                <form action={removeDeviceAction}>
                  <input type="hidden" name="id" value={d.id} />
                  <Button type="submit" variant="ghost" size="sm">Remove</Button>
                </form>
              </StaggerLi>
            ))}
          </Stagger>
        )}
        <form action={logoutAllAction} className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
          <span className="text-[13px] text-muted-foreground">Including this one. You&apos;ll need to sign in again.</span>
          <Button type="submit" variant="outline"><LogOut aria-hidden /> Sign out of all devices</Button>
        </form>
      </SectionCard>

      <SectionCard id="data" icon={<Database />} tone="blue" title="Your data" description="Download your account data (profile, devices and roles) as a file, or ask us to delete your account." contentClassName="grid gap-5">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-muted px-4 py-3.5">
          <span className="flex items-center gap-2 text-sm text-soft"><ShieldCheck className="size-4 text-success" aria-hidden /> A JSON file with everything we hold on your account.</span>
          {/* Plain link (not a client-side transition): goes through the /api proxy, which adds your session; the browser saves the file. */}
          <Button asChild variant="outline" size="sm">
            <a href="/api/account/export" download="formpoint-account-data.json"><Download aria-hidden /> Download my data</a>
          </Button>
        </div>
        <div className="grid gap-4 rounded-2xl border border-destructive/30 bg-destructive/5 p-4 sm:p-5">
          <div className="flex gap-3">
            <ShieldAlert className="mt-0.5 size-5 shrink-0 text-destructive" aria-hidden />
            <div>
              <h3 className="m-0 text-[15px] font-semibold text-foreground">Delete account</h3>
              <p className="m-0 mt-1 text-[13px] leading-relaxed text-muted-foreground">Our team reviews every deletion request. Once it&apos;s completed, your profile, documents and applications are removed and this can&apos;t be undone.</p>
            </div>
          </div>
          <DeleteAccountForm />
        </div>
      </SectionCard>
    </div>
  );
}
