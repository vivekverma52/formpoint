"use server";
/**
 * POST /reward-claims (payment-service, PLANNED): files a claim for review with the uploaded proof
 * (exam confirmation page). Points are credited only after OPS approves it.
 */
import { redirect } from "next/navigation";
import { ApiError, backendFetch } from "@/lib/backend/services";
import { getAccessToken } from "@/lib/backend/session";
import type { RewardClaimRequest, RewardClaimResponse } from "@/lib/backend/types";
import type { FormState } from "@/app/(auth)/actions";

const ID = /^[A-Za-z0-9-]{1,64}$/;

export async function submitRewardClaimAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const body: RewardClaimRequest = {
    examCycleId: String(fd.get("examCycleId") ?? "").trim(),
    documentId: String(fd.get("documentId") ?? "").trim(),
    fillSessionId: null, // only the extension knows this; claims from the website never have one
  };
  const f: Record<string, string> = {};
  if (!ID.test(body.examCycleId)) f.examCycleId = "Choose the exam you applied for.";
  if (!ID.test(body.documentId)) f.documentId = "Choose your exam confirmation page.";
  if (Object.keys(f).length) return { fieldErrors: f };

  const token = await getAccessToken({ refresh: true });
  if (!token) redirect("/login?next=/wallet");
  let expired = false;
  try {
    await backendFetch<RewardClaimResponse>("payment", "/reward-claims", { body, token });
  } catch (e) {
    if (e instanceof ApiError && e.status === 401) expired = true;
    else if (e instanceof ApiError && e.status === 409) return { error: "You've already claimed points for this exam." };
    else if (e instanceof ApiError && e.status < 500 && e.status !== 404) return { error: e.message || "Please check your details and try again." };
    else return { error: "Reward points aren't available yet. Please try again later." };
  }
  if (expired) redirect("/login?next=/wallet");
  return { done: true };
}
