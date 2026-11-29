"use server";
/**
 * POST /colleges/{id}/claim: public (no account needed), body ClaimRequestInput. Lands in the admin claims
 * review queue (GET /admin/claims), where OPS verifies the claimant before granting any access.
 */
import { ApiError, backendFetch } from "@/lib/backend/services";
import type { ClaimRequestInput } from "@/lib/backend/types";

export interface ClaimState { done?: boolean; error?: string; fieldErrors?: Record<string, string>; values?: Record<string, string> }

const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE = /^(\+91)?[6-9]\d{9}$/;

export async function claimCollegeAction(_prev: ClaimState, fd: FormData): Promise<ClaimState> {
  const id = str(fd, "id");
  const body: ClaimRequestInput = {
    claimantName: str(fd, "claimantName"),
    claimantEmail: str(fd, "claimantEmail").toLowerCase(),
    claimantPhone: str(fd, "claimantPhone").replace(/\s+/g, ""),
    roleAtInstitution: str(fd, "roleAtInstitution"),
    message: str(fd, "message").slice(0, 1000),
  };
  const values = { ...body };
  const fieldErrors: Record<string, string> = {};
  if (body.claimantName.length < 2) fieldErrors.claimantName = "Enter your full name.";
  if (!EMAIL.test(body.claimantEmail)) fieldErrors.claimantEmail = "Enter a valid email address.";
  if (!PHONE.test(body.claimantPhone)) fieldErrors.claimantPhone = "Enter a 10-digit Indian mobile number.";
  if (body.roleAtInstitution.length < 2) fieldErrors.roleAtInstitution = "Tell us your role, e.g. Admissions officer.";
  if (!id) return { error: "Something went wrong. Please refresh and try again.", values };
  if (Object.keys(fieldErrors).length) return { fieldErrors, values };

  try {
    await backendFetch("autofill", `/colleges/${encodeURIComponent(id)}/claim`, { body });
  } catch (e) {
    if (e instanceof ApiError && e.status === 409) return { done: true }; // a claim is already pending
    if (e instanceof ApiError && e.status === 404) return { error: "This college couldn't be found. Please refresh the page.", values };
    if (e instanceof ApiError && e.status < 500) return { error: e.message, values };
    return { error: "This is temporarily unavailable. Please try again in a moment.", values };
  }
  return { done: true };
}
