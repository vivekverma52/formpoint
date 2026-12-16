"use server";
/**
 * Consultant lead actions (autofill-service /consultant/leads/{id}/*, bearer). NOT YET BUILT on the backend —
 * see lib/consultant.ts's doc comment. Shapes here follow lib/backend/types.ts's best-guess types.
 */
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { ApiError } from "@/lib/backend/services";
import { getAccessToken } from "@/lib/backend/session";
import { addLeadNote, markContacted, setLeadStage } from "@/lib/consultant";
import { ADVANCEABLE_LEAD_STAGES } from "@/lib/backend/types";
import type { FormState } from "../../../actions";

async function token(id: string) {
  const t = await getAccessToken({ refresh: true });
  if (!t) redirect(`/login?next=${encodeURIComponent(`/consultant/leads/${id}`)}`);
  return t;
}

function fail(e: unknown, fallback: string): FormState {
  if (e instanceof ApiError && e.status >= 500) return { error: "This is temporarily unavailable. Please try again in a moment." };
  if (e instanceof ApiError && e.status < 500) return { error: e.message || fallback };
  return { error: fallback };
}

export async function markContactedAction(fd: FormData): Promise<void> {
  const id = String(fd.get("id") ?? "");
  if (!id) return;
  await markContacted(await token(id), id).catch(() => undefined);
  revalidatePath(`/consultant/leads/${id}`);
  revalidatePath("/consultant/dashboard");
}

export async function addNoteAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const id = String(fd.get("id") ?? "");
  const body = String(fd.get("body") ?? "").trim();
  if (!id) return { error: "Something went wrong. Please refresh and try again." };
  if (!body) return { fieldErrors: { body: "Write what the student said, wants, or the next step before saving." } };
  try {
    await addLeadNote(await token(id), id, { body });
  } catch (e) {
    return fail(e, "Couldn't save your note.");
  }
  revalidatePath(`/consultant/leads/${id}`);
  return { done: true };
}

export async function setStageAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const id = String(fd.get("id") ?? "");
  const stage = String(fd.get("stage") ?? "");
  if (!id) return { error: "Something went wrong. Please refresh and try again." };
  if (!ADVANCEABLE_LEAD_STAGES.includes(stage as (typeof ADVANCEABLE_LEAD_STAGES)[number])) return { error: "Choose a stage." };
  try {
    await setLeadStage(await token(id), id, { stage: stage as (typeof ADVANCEABLE_LEAD_STAGES)[number] });
  } catch (e) {
    return fail(e, "Couldn't update the stage.");
  }
  revalidatePath(`/consultant/leads/${id}`);
  revalidatePath("/consultant/dashboard");
  return { done: true };
}
