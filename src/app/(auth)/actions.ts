"use server";
/**
 * Auth server actions. They run on the server, call auth-service, and keep tokens in httpOnly cookies:
 * tokens never reach browser JavaScript. Forms work without JavaScript too (progressive enhancement).
 */
import { redirect } from "next/navigation";
import { safeNext } from "@/lib/backend/next-path";
import { ApiError, backendFetch } from "@/lib/backend/services";
import { clearSession, getRefreshToken, saveSession } from "@/lib/backend/session";
import { defaultLanding, readClaims } from "@/lib/backend/session-core";
import type { RegisterRequest, TokenResponse } from "@/lib/backend/types";
import { linkVisitor } from "@/lib/visitor-server";

export interface FormState {
  error?: string;
  fieldErrors?: Record<string, string>;
  /** Set on success for forms that stay on the page (forgot/reset password). */
  done?: boolean;
  /** Echo of submitted values (never passwords) so fields keep their content after an error. */
  values?: Record<string, string>;
}

const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE = /^(\+91)?[6-9]\d{9}$/;
const MIN_PASSWORD = 8;

function unavailable(e: unknown) {
  return e instanceof ApiError && e.status >= 500 ? "Sign-in is temporarily unavailable. Please try again in a moment." : null;
}

export async function loginAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const email = str(fd, "email").toLowerCase();
  const password = String(fd.get("password") ?? "");
  const values = { email };
  const fieldErrors: Record<string, string> = {};
  if (!EMAIL.test(email)) fieldErrors.email = "Enter a valid email address.";
  if (!password) fieldErrors.password = "Enter your password.";
  if (Object.keys(fieldErrors).length) return { fieldErrors, values };

  let tokens: TokenResponse;
  try {
    tokens = await backendFetch<TokenResponse>("auth", "/auth/login", { body: { email, password } });
    await saveSession(tokens);
    await linkVisitor(tokens.access_token);
  } catch (e) {
    if (e instanceof ApiError && (e.status === 400 || e.status === 401 || e.status === 404)) return { error: "Email or password is incorrect.", values };
    if (e instanceof ApiError && e.status === 403) return { error: "This account can't sign in right now. Please contact support.", values };
    return { error: unavailable(e) ?? "Couldn't sign you in. Please try again.", values };
  }
  // From the header popup: let the modal close itself and stay on the page instead of navigating.
  if (fd.get("modal") === "1") return { done: true };
  // "/" is the page's own placeholder for "no explicit next" (see AuthForms.tsx's `next !== "/"` checks),
  // not a real redirect target someone asked for — so it falls through to the role-based default too.
  const next = str(fd, "next");
  redirect(next && next !== "/" ? safeNext(next) : defaultLanding(readClaims(tokens.access_token)));
}

export async function registerAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const body: RegisterRequest = {
    displayName: str(fd, "displayName"),
    email: str(fd, "email").toLowerCase(),
    phone: str(fd, "phone").replace(/\s+/g, "") || null,
    dateOfBirth: str(fd, "dateOfBirth"),
    gender: str(fd, "gender") || null,
    password: String(fd.get("password") ?? ""),
  };
  const values = { displayName: body.displayName, email: body.email, phone: body.phone ?? "", dateOfBirth: body.dateOfBirth, gender: body.gender ?? "" };
  const fieldErrors: Record<string, string> = {};
  if (body.displayName.length < 2) fieldErrors.displayName = "Enter your full name.";
  if (!EMAIL.test(body.email)) fieldErrors.email = "Enter a valid email address.";
  // auth-service requires a phone on register.
  if (!body.phone) fieldErrors.phone = "Enter your mobile number.";
  else if (!PHONE.test(body.phone)) fieldErrors.phone = "Enter a 10-digit Indian mobile number.";
  const dob = new Date(`${body.dateOfBirth}T00:00:00Z`);
  if (!body.dateOfBirth || Number.isNaN(dob.getTime())) fieldErrors.dateOfBirth = "Enter your date of birth.";
  else if (dob > new Date()) fieldErrors.dateOfBirth = "Date of birth can't be in the future.";
  if (body.password.length < MIN_PASSWORD) fieldErrors.password = `Use at least ${MIN_PASSWORD} characters.`;
  if (body.password !== String(fd.get("confirm") ?? "")) fieldErrors.confirm = "Passwords don't match.";
  if (!fd.get("terms")) fieldErrors.terms = "Please accept the terms to continue.";
  if (Object.keys(fieldErrors).length) return { fieldErrors, values };

  let tokens: TokenResponse;
  try {
    // auth-service returns tokens straight away: no email-verification gate on login.
    tokens = await backendFetch<TokenResponse>("auth", "/auth/register", { body });
    await saveSession(tokens);
    await linkVisitor(tokens.access_token);
  } catch (e) {
    if (e instanceof ApiError && e.status === 409) return { fieldErrors: { email: "An account with this email already exists. Try signing in." }, values };
    if (e instanceof ApiError && e.status === 400) return { error: e.message, values };
    return { error: unavailable(e) ?? "Couldn't create your account. Please try again.", values };
  }
  // From the header popup: let the modal close itself and stay on the page instead of navigating.
  if (fd.get("modal") === "1") return { done: true };
  const next = str(fd, "next");
  redirect(next && next !== "/" ? safeNext(next) : defaultLanding(readClaims(tokens.access_token)));
}

export async function forgotPasswordAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const email = str(fd, "email").toLowerCase();
  if (!EMAIL.test(email)) return { fieldErrors: { email: "Enter a valid email address." }, values: { email } };
  try {
    await backendFetch("auth", "/auth/password-reset/request", { body: { email } });
  } catch (e) {
    const down = unavailable(e);
    if (down) return { error: down, values: { email } };
    // Any other outcome still shows the same message, so the page never reveals whether an account exists.
  }
  return { done: true, values: { email } };
}

export async function resetPasswordAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const token = str(fd, "token");
  const newPassword = String(fd.get("password") ?? "");
  const fieldErrors: Record<string, string> = {};
  if (newPassword.length < MIN_PASSWORD) fieldErrors.password = `Use at least ${MIN_PASSWORD} characters.`;
  if (newPassword !== String(fd.get("confirm") ?? "")) fieldErrors.confirm = "Passwords don't match.";
  if (!token) return { error: "This reset link is incomplete. Request a new one." };
  if (Object.keys(fieldErrors).length) return { fieldErrors };
  try {
    await backendFetch("auth", "/auth/password-reset/confirm", { body: { token, newPassword } });
  } catch (e) {
    if (e instanceof ApiError && e.status === 400) return { error: "This reset link is invalid or has expired. Request a new one." };
    return { error: unavailable(e) ?? "Couldn't reset your password. Please try again." };
  }
  return { done: true };
}

export async function logoutAction(): Promise<void> {
  const refreshToken = await getRefreshToken();
  if (refreshToken) {
    // Always 204 per the LLD, even for an already-invalid token; failures here don't block signing out locally.
    await backendFetch("auth", "/auth/logout", { body: { refreshToken } }).catch(() => undefined);
  }
  await clearSession();
  redirect("/");
}
