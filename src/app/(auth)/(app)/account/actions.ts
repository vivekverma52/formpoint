"use server";
/**
 * Account self-service actions (auth-service, all bearer-authenticated, always act on the caller's own account).
 * Request bodies follow the shapes in lib/backend/types.ts (from the live API doc).
 */
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { ApiError, backendFetch } from "@/lib/backend/services";
import { clearSession, getAccessToken } from "@/lib/backend/session";
import type { ChangeEmailRequest, ChangePasswordRequest, DeletionRequest, UpdateAccountRequest } from "@/lib/backend/types";
import type { FormState } from "@/app/(auth)/actions";

const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE = /^(\+91)?[6-9]\d{9}$/;
const MIN_PASSWORD = 8;

/** Token for the call, or straight to sign-in when the session is gone. */
async function token() {
  const t = await getAccessToken({ refresh: true });
  if (!t) redirect("/login?next=/account");
  return t;
}

/** Shared error mapping: expired session → sign-in; server down → friendly retry; else the backend's message. */
/**
 * auth-service answers a wrong current password with 401 "Current password is incorrect" (checked 18 Dec 2026),
 * the same status as an expired session. Without this check fail() treated it as a lost session and sent the
 * student to the login page. A 401 that mentions the password is a wrong password; any other 401 still means
 * the session is gone.
 */
const wrongPassword = (e: unknown) =>
  e instanceof ApiError && (e.status === 403 || (e.status === 401 && /password/i.test(e.message)));

function fail(e: unknown, fallback: string): FormState {
  if (e instanceof ApiError && e.status === 401) redirect("/login?next=/account");
  if (e instanceof ApiError && e.status >= 500) return { error: "This is temporarily unavailable. Please try again in a moment." };
  if (e instanceof ApiError && e.status < 500) return { error: e.message || fallback };
  return { error: fallback };
}

export async function updateProfileAction(_prev: FormState, fd: FormData): Promise<FormState> {
  // Partial update: a null field leaves the stored value unchanged (so an emptied box keeps the old value).
  const body: UpdateAccountRequest = {
    displayName: str(fd, "displayName") || null,
    phone: str(fd, "phone").replace(/\s+/g, "") || null,
    preferredLanguage: str(fd, "preferredLanguage") || null,
  };
  const fieldErrors: Record<string, string> = {};
  if (!body.displayName || body.displayName.length < 2) fieldErrors.displayName = "Enter your full name.";
  if (body.phone && !PHONE.test(body.phone)) fieldErrors.phone = "Enter a 10-digit Indian mobile number.";
  if (Object.keys(fieldErrors).length) return { fieldErrors };
  const t = await token(); // outside try: its sign-in redirect must not be swallowed
  try {
    await backendFetch("auth", "/account/me", { method: "PUT", body, token: t });
  } catch (e) { return fail(e, "Couldn't save your details."); }
  revalidatePath("/profile/account");
  return { done: true };
}

export async function changePasswordAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const body: ChangePasswordRequest = { currentPassword: String(fd.get("currentPassword") ?? ""), newPassword: String(fd.get("newPassword") ?? "") };
  const fieldErrors: Record<string, string> = {};
  if (!body.currentPassword) fieldErrors.currentPassword = "Enter your current password.";
  if (body.newPassword.length < MIN_PASSWORD) fieldErrors.newPassword = `Use at least ${MIN_PASSWORD} characters.`;
  else if (body.newPassword === body.currentPassword) fieldErrors.newPassword = "Choose a password different from your current one.";
  if (body.newPassword !== String(fd.get("confirm") ?? "")) fieldErrors.confirm = "Passwords don't match.";
  if (Object.keys(fieldErrors).length) return { fieldErrors };
  const t = await token(); // outside try: its sign-in redirect must not be swallowed
  try {
    await backendFetch("auth", "/account/change-password", { body, token: t });
  } catch (e) {
    if (wrongPassword(e) || (e instanceof ApiError && e.status === 400)) return { fieldErrors: { currentPassword: "Your current password is incorrect." } };
    return fail(e, "Couldn't change your password.");
  }
  return { done: true };
}

export async function changeEmailAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const body: ChangeEmailRequest = { newEmail: str(fd, "newEmail").toLowerCase(), currentPassword: String(fd.get("currentPassword") ?? "") };
  const values = { newEmail: body.newEmail };
  const fieldErrors: Record<string, string> = {};
  if (!EMAIL.test(body.newEmail)) fieldErrors.newEmail = "Enter a valid email address.";
  if (!body.currentPassword) fieldErrors.currentPassword = "Enter your password to confirm.";
  if (Object.keys(fieldErrors).length) return { fieldErrors, values };
  const t = await token(); // outside try: its sign-in redirect must not be swallowed
  try {
    await backendFetch("auth", "/account/change-email", { body, token: t });
  } catch (e) {
    if (e instanceof ApiError && e.status === 409) return { fieldErrors: { newEmail: "That email is already used by another account." }, values };
    if (wrongPassword(e)) return { fieldErrors: { currentPassword: "Your password is incorrect." }, values };
    return { ...fail(e, "Couldn't start the email change."), values };
  }
  return { done: true, values };
}

export async function resendVerificationAction(_prev: FormState): Promise<FormState> {
  const t = await token(); // outside try: its sign-in redirect must not be swallowed
  try {
    await backendFetch("auth", "/account/resend-verification", { method: "POST", token: t }); // no body
  } catch (e) { return fail(e, "Couldn't send the verification email."); }
  return { done: true };
}

export async function removeDeviceAction(fd: FormData): Promise<void> {
  const id = str(fd, "id");
  if (!id) return;
  await backendFetch("auth", `/account/devices/${encodeURIComponent(id)}`, { method: "DELETE", token: await token() }).catch(() => undefined);
  revalidatePath("/profile/account");
}

export async function logoutAllAction(): Promise<void> {
  await backendFetch("auth", "/account/logout-all", { method: "POST", token: await token() }).catch(() => undefined); // no body, 204
  await clearSession();
  redirect("/login");
}

export async function requestDeletionAction(_prev: FormState, fd: FormData): Promise<FormState> {
  if (str(fd, "confirmText").toUpperCase() !== "DELETE") return { fieldErrors: { confirmText: "Type DELETE to confirm." } };
  const body: DeletionRequest = { reason: str(fd, "reason") || null };
  const t = await token(); // outside try: its sign-in redirect must not be swallowed
  try {
    await backendFetch("auth", "/account/deletion-request", { body, token: t });
  } catch (e) {
    if (e instanceof ApiError && e.status === 409) return { done: true }; // a request is already pending
    return fail(e, "Couldn't submit your request.");
  }
  return { done: true };
}
