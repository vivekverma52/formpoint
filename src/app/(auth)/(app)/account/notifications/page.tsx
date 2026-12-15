import { ArrowLeft, BellRing } from "lucide-react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PageHeader } from "@/components/app-shell/PageHeader";
import { SectionCard } from "@/components/app-shell/SectionCard";
import { Alert } from "@/components/shadcn/alert";
import { ButtonLink } from "@/components/shadcn/button";
import { ApiError, backendFetch } from "@/lib/backend/services";
import { getAccessToken } from "@/lib/backend/session";
import { CATEGORIES, prettyCode, readPreferences, type Preference } from "@/lib/notifications";
import { PreferencesForm, type CategoryRow } from "./PreferencesForm";

export const metadata: Metadata = { title: "Notification settings", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

/** GET/PUT /notifications/preferences. A category/channel with no stored row is on (the schema's default). */
export default async function NotificationSettingsPage() {
  const token = await getAccessToken();
  if (!token) redirect("/login?next=/account/notifications");

  let stored: Preference[] | null = null;
  try {
    stored = readPreferences(await backendFetch<unknown>("notification", "/notifications/preferences", { token }));
  } catch (e) {
    if (e instanceof ApiError && e.status === 401) redirect("/login?next=/account/notifications");
  }

  const known = new Set(CATEGORIES.map((c) => c.code));
  const rows: CategoryRow[] = [
    ...CATEGORIES,
    ...[...new Set((stored ?? []).map((p) => p.category))].filter((c) => !known.has(c)).map((code) => ({ code, label: prettyCode(code), hint: "" })),
  ].map((c) => ({ ...c, enabled: Object.fromEntries((stored ?? []).filter((p) => p.category === c.code).map((p) => [p.channel, p.enabled])) }));

  return (
    <div className="grid gap-5">
      <PageHeader eyebrow="Settings" title="Notification settings" description="Choose how you hear from FormPoint." className="mb-1"
        actions={<ButtonLink href="/notifications" variant="outline" size="sm"><ArrowLeft aria-hidden /> Inbox</ButtonLink>} />
      <SectionCard id="prefs" icon={<BellRing />} tone="violet" title="What we send you" description="Text message and WhatsApp alerts are coming soon.">
        {stored === null
          ? <Alert tone="warning">Notification settings aren&apos;t available right now. Please try again in a little while.</Alert>
          : <PreferencesForm rows={rows} />}
      </SectionCard>
    </div>
  );
}
