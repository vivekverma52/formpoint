import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ApiError, backendFetch } from "@/lib/backend/services";
import { getAccessToken } from "@/lib/backend/session";
import { CATEGORIES, prettyCode, readPreferences, type Preference } from "@/lib/notifications";
import { PreferencesForm, type CategoryRow } from "./PreferencesForm";
import s from "../account.module.css";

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
    <div className={s.page}>
      <div>
        <Link href="/account" className={s.muted}>← My account</Link>
        <h1 style={{ margin: "8px 0 0", fontSize: "clamp(24px, 3vw, 32px)", letterSpacing: "-.02em" }}>Notification settings</h1>
      </div>
      <section className={s.card} aria-labelledby="prefs-title">
        <div className={s.cardHead}>
          <h2 id="prefs-title">What we send you</h2>
          <p>Choose how you hear from FormPoint. Text message and WhatsApp alerts are coming soon.</p>
        </div>
        {stored === null
          ? <p className={s.notice} role="status">Notification settings aren&apos;t available right now. Please try again in a little while.</p>
          : <PreferencesForm rows={rows} />}
      </section>
    </div>
  );
}
