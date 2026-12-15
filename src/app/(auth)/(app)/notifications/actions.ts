"use server";
/**
 * notification-service writes: mark inbox items read, save channel/category preferences.
 * See lib/notifications.ts for the endpoint list and the assumed JSON shapes.
 */
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { ApiError, backendFetch } from "@/lib/backend/services";
import { getAccessToken } from "@/lib/backend/session";
import { CATEGORIES, CHANNELS, readPreferences, toPreferenceBody, type Preference } from "@/lib/notifications";
import type { FormState } from "@/app/(auth)/actions";

const ID = /^[A-Za-z0-9-]{1,64}$/;

async function tokenOr(next: string) {
  const token = await getAccessToken({ refresh: true });
  if (!token) redirect(`/login?next=${encodeURIComponent(next)}`);
  return token;
}

const markRead = (id: string, token: string) =>
  backendFetch("notification", `/notifications/inbox/${encodeURIComponent(id)}/read`, { method: "POST", token });

export async function markReadAction(fd: FormData): Promise<void> {
  const id = String(fd.get("id") ?? "");
  if (!ID.test(id)) return;
  const token = await tokenOr("/notifications");
  await markRead(id, token).catch(() => undefined);
  revalidatePath("/notifications");
}

/** No bulk endpoint exists, so this marks the unread items shown on the page one by one (at most 50). */
export async function markAllReadAction(fd: FormData): Promise<void> {
  const ids = fd.getAll("id").map(String).filter((id) => ID.test(id)).slice(0, 50);
  if (!ids.length) return;
  const token = await tokenOr("/notifications");
  await Promise.allSettled(ids.map((id) => markRead(id, token)));
  revalidatePath("/notifications");
}

/**
 * PUT /notifications/preferences is a full replace, so the body carries every row: the boxes on the form,
 * TRANSACTIONAL forced on (the server doesn't enforce that), and any stored row for a channel the form
 * doesn't show (SMS, WhatsApp, push) passed through unchanged.
 */
export async function savePreferencesAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const token = await tokenOr("/account/notifications");
  let stored: Preference[] = [];
  try {
    stored = readPreferences(await backendFetch<unknown>("notification", "/notifications/preferences", { token }));
  } catch (e) {
    return { error: e instanceof ApiError && e.status < 500 ? e.message : "Notification settings aren't available right now. Please try again later." };
  }

  const shownChannels = new Set<string>(CHANNELS.map((c) => c.code));
  const categories = [...new Set([...CATEGORIES.map((c) => c.code), ...stored.map((p) => p.category)])];
  const locked = new Set(CATEGORIES.filter((c) => c.locked).map((c) => c.code));
  const rows: Preference[] = [
    ...categories.flatMap((category) => CHANNELS.map(({ code: channel }) => ({
      category, channel, enabled: locked.has(category) || fd.get(`${category}:${channel}`) === "on",
    }))),
    ...stored.filter((p) => !shownChannels.has(p.channel)),
  ];

  try {
    await backendFetch("notification", "/notifications/preferences", { method: "PUT", body: toPreferenceBody(rows), token });
  } catch (e) {
    if (e instanceof ApiError && e.status === 401) redirect("/login?next=/account/notifications");
    return { error: e instanceof ApiError && e.status < 500 ? e.message || "Please check your choices and try again." : "Couldn't save right now. Please try again." };
  }
  revalidatePath("/account/notifications");
  return { done: true };
}
