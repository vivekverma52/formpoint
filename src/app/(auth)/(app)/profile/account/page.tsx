import { CheckCircle2, Database, Download, KeyRound, LogOut, Mail, MonitorSmartphone, ShieldAlert, ShieldCheck, UserRound } from "lucide-react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SectionCard } from "@/components/app-shell/SectionCard";
import { Alert } from "@/components/shadcn/alert";
import { Badge } from "@/components/shadcn/badge";
import { Button } from "@/components/shadcn/button";
import { Stagger, StaggerLi } from "@/components/shadcn/motion";
import { getMe } from "@/lib/account";
import { backendFetch } from "@/lib/backend/services";
import { getAccessToken, getSessionClaims } from "@/lib/backend/session";
import type { AccountDevice, AccountMe } from "@/lib/backend/types";
import { logoutAllAction, removeDeviceAction } from "../../account/actions";
import { ChangeEmailForm, ChangePasswordForm, DeleteAccountForm, ProfileForm, ResendVerification } from "../../account/AccountForms";
import { ConnectExtensionButton } from "../../account/ConnectExtensionButton";

export const metadata: Metadata = { title: "Account" };
export const dynamic = "force-dynamic";

const dateTime = (iso?: string) =>
  iso ? new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" }) : null;

/**
 * Account settings (auth-service /account/*), a tab of My profile. It used to be a separate "Overview" page whose
 * shortcut tiles (profile %, wallet points, notifications) only repeated the sidebar, so they're gone.
 * If /account/me is unreachable, the page still works from the token's claims.
 */
export default async function AccountSettingsPage() {
  const token = await getAccessToken();
  if (!token) redirect("/login?next=/profile/account");
  const claims = await getSessionClaims();

  const [meRes, devicesRes] = await Promise.all([
    getMe(token).then((v) => ({ ok: true as const, v })).catch(() => ({ ok: false as const })),
    backendFetch<AccountDevice[]>("auth", "/account/devices", { token }).catch(() => null),
  ]);
  const me: Partial<AccountMe> = meRes.ok && meRes.v ? meRes.v : {};
  const devices = Array.isArray(devicesRes) ? devicesRes : null;
  const email = me.email ?? claims?.email ?? null;

  return (
    <>
      {!meRes.ok && <Alert tone="warning">Some account details couldn&apos;t be loaded right now. You can still make changes; try refreshing in a moment.</Alert>}

      <SectionCard id="details" icon={<UserRound />} title="Account details" description="The name and mobile number on your FormPoint account.">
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
        <ConnectExtensionButton />
        <form action={logoutAllAction} className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
          <span className="text-[13px] text-muted-foreground">Including this one. You&apos;ll need to sign in again.</span>
          <Button type="submit" variant="secondary"><LogOut aria-hidden /> Sign out of all devices</Button>
        </form>
      </SectionCard>

      <SectionCard id="data" icon={<Database />} tone="blue" title="Your data" description="Download your account data (profile, devices and roles) as a file, or ask us to delete your account." contentClassName="grid gap-5">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-muted px-4 py-3.5">
          <span className="flex items-center gap-2 text-sm text-soft"><ShieldCheck className="size-4 text-success" aria-hidden /> A JSON file with everything we hold on your account.</span>
          {/* Plain link (not a client-side transition): goes through the /api proxy, which adds your session; the browser saves the file. */}
          <Button asChild variant="secondary" size="sm">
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
    </>
  );
}
