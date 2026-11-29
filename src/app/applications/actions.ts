"use server";
/**
 * Course registration checkout (payment-service, PLANNED with a FINAL contract per the LLD).
 *   POST   /applications                       { courseId } → ApplicationWithQuote (DRAFT, no discount yet)
 *   POST   /applications/{id}/apply-coupon      {}  → quote (auto-picks the college's best coupon; 409 if none)
 *   DELETE /applications/{id}/apply-coupon          → quote
 *   POST   /applications/{id}/apply-wallet      { pointsToRedeem } → quote (server caps the amount)
 *   DELETE /applications/{id}/apply-wallet          → quote
 *   POST   /applications/{id}/checkout              → Razorpay order (gateway skipped client-side when ₹0)
 *   GET    /applications/{id}                       → status poll
 * Every call carries the student's token; results are plain objects so client components can render them.
 */
import { ApiError, backendFetch } from "@/lib/backend/services";
import { getAccessToken } from "@/lib/backend/session";
import type { ApplicationStatus, ApplicationWithQuote, CheckoutResponse, PriceQuote } from "@/lib/backend/types";

export type Result<T> =
  | { ok: true; data: T }
  | { ok: false; reason: "signin" | "not-onboarded" | "no-coupon" | "unavailable" | "error"; message: string };

const ID = /^[A-Za-z0-9-]{1,64}$/;

async function call<T>(path: string, init: { method?: string; body?: unknown }, map404?: Result<T>, map409?: Result<T>): Promise<Result<T>> {
  const token = await getAccessToken({ refresh: true });
  if (!token) return { ok: false, reason: "signin", message: "Please sign in to continue." };
  try {
    return { ok: true, data: await backendFetch<T>("payment", path, { ...init, token }) };
  } catch (e) {
    if (e instanceof ApiError) {
      if (e.status === 401) return { ok: false, reason: "signin", message: "Your session has ended. Please sign in again." };
      if (e.status === 404 && map404) return map404;
      if (e.status === 409 && map409) return map409;
      if (e.status === 503 || e.status >= 500) return { ok: false, reason: "unavailable", message: "Registration isn't available right now. Please try again later." };
      return { ok: false, reason: "error", message: e.message || "Something went wrong. Please try again." };
    }
    return { ok: false, reason: "unavailable", message: "Registration isn't available right now. Please try again later." };
  }
}

const bad = { ok: false as const, reason: "error" as const, message: "Something went wrong. Please refresh and try again." };

export async function startApplication(courseId: string): Promise<Result<ApplicationWithQuote>> {
  if (!ID.test(courseId)) return bad;
  return call<ApplicationWithQuote>("/applications", { body: { courseId } },
    { ok: false, reason: "not-onboarded", message: "This college hasn't finished setting up registrations yet. Please check back soon." });
}

export async function applyCoupon(applicationId: string): Promise<Result<PriceQuote>> {
  if (!ID.test(applicationId)) return bad;
  return call<PriceQuote>(`/applications/${applicationId}/apply-coupon`, { body: {} }, undefined,
    { ok: false, reason: "no-coupon", message: "No coupon is available for this course right now." });
}

export async function removeCoupon(applicationId: string): Promise<Result<PriceQuote>> {
  if (!ID.test(applicationId)) return bad;
  return call<PriceQuote>(`/applications/${applicationId}/apply-coupon`, { method: "DELETE" });
}

export async function applyWallet(applicationId: string, pointsToRedeem: number): Promise<Result<PriceQuote>> {
  if (!ID.test(applicationId) || !Number.isInteger(pointsToRedeem) || pointsToRedeem <= 0) return bad;
  return call<PriceQuote>(`/applications/${applicationId}/apply-wallet`, { body: { pointsToRedeem } });
}

export async function removeWallet(applicationId: string): Promise<Result<PriceQuote>> {
  if (!ID.test(applicationId)) return bad;
  return call<PriceQuote>(`/applications/${applicationId}/apply-wallet`, { method: "DELETE" });
}

export async function startCheckout(applicationId: string): Promise<Result<CheckoutResponse>> {
  if (!ID.test(applicationId)) return bad;
  return call<CheckoutResponse>(`/applications/${applicationId}/checkout`, { method: "POST" });
}

export async function getApplicationStatus(applicationId: string): Promise<Result<ApplicationStatus>> {
  if (!ID.test(applicationId)) return bad;
  return call<ApplicationStatus>(`/applications/${applicationId}`, { method: "GET" },
    { ok: false, reason: "error", message: "We couldn't find this application." });
}
