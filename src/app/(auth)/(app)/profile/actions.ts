"use server";
/**
 * Student profile writes (autofill-service, bearer). studentId always comes from the token, never the form.
 *   PUT /autofill-profile/core               FULL overwrite: every field is sent, blanks as null
 *   PUT /account/me                          the student's own mobile number (auth-service), only when it changed
 *   PUT /autofill-profile/addresses/{type}   upsert per PERMANENT | CORRESPONDENCE
 *   PUT /autofill-profile/education/{level}  upsert per CLASS_10 | CLASS_12 | DIPLOMA | UG | PG
 *   PUT /entrance-scores/{examCode}          upsert keyed by (examCode, examYear, session)
 */
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { ApiError, backendFetch } from "@/lib/backend/services";
import { getAccessToken } from "@/lib/backend/session";
import type { Address, Education, EntranceScoreUpdateRequest, ProfileUpdateRequest, UpdateAccountRequest } from "@/lib/backend/types";
import { addressSchema, coreSchema, educationSchema, parseForm, scoreSchema } from "@/lib/validation/profile";
import type { FormState } from "@/app/(auth)/actions";


async function token() {
  const t = await getAccessToken({ refresh: true });
  if (!t) redirect("/login?next=/profile");
  return t;
}

/** Runs one PUT and maps errors. The token is fetched first, outside try, so its sign-in redirect isn't swallowed. */
async function put(path: string, body: unknown, revalidate: string, service: "autofill" | "auth" = "autofill"): Promise<FormState> {
  const t = await token();
  let expired = false;
  try {
    await backendFetch(service, path, { method: "PUT", body, token: t });
  } catch (e) {
    if (e instanceof ApiError && e.status === 401) expired = true;
    else if (e instanceof ApiError && e.status < 500) return { error: e.message || "Please check the details and try again." };
    else return { error: "Saving is temporarily unavailable. Please try again in a moment." };
  }
  if (expired) redirect("/login?next=/profile");
  revalidatePath("/profile", "layout");
  revalidatePath(revalidate);
  return { done: true };
}

export async function saveCoreAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const r = parseForm(coreSchema, fd);
  if (!r.ok) return { fieldErrors: r.fieldErrors };
  const { phone, ...core } = r.data;
  const body: ProfileUpdateRequest = core;
  // First, so that a refused number (say, one used by another account) stops the save with nothing half done.
  if (phone !== fd.get("savedPhone")) {
    const account: UpdateAccountRequest = { displayName: null, phone, preferredLanguage: null }; // null = unchanged
    const saved = await put("/account/me", account, "/profile/account", "auth");
    if (!saved.done) return { error: `Your mobile number couldn't be saved, so nothing was changed. ${saved.error}` };
  }
  return put("/autofill-profile/core", body, "/profile/personal");
}

export async function saveAddressAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const r = parseForm(addressSchema, fd);
  if (!r.ok) return r.fieldErrors.type ? { error: r.fieldErrors.type } : { fieldErrors: r.fieldErrors };
  const { type, ...body } = r.data;
  const saved = await put(`/autofill-profile/addresses/${type}`, body satisfies Address, "/profile/address");
  // "Save as both addresses" on the permanent form: the same address is the correspondence one too.
  if (!saved.done || type !== "PERMANENT" || fd.get("also") !== "CORRESPONDENCE") return saved;
  const also = await put("/autofill-profile/addresses/CORRESPONDENCE", body satisfies Address, "/profile/address");
  return also.done ? also : { error: "Your permanent address is saved, but the correspondence address couldn't be. Please press “Save as both addresses” again." };
}

export async function saveEducationAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const r = parseForm(educationSchema, fd);
  if (!r.ok) return r.fieldErrors.level ? { error: r.fieldErrors.level } : { fieldErrors: r.fieldErrors };
  const { level, body } = r.data;
  return put(`/autofill-profile/education/${level}`, body satisfies Education, "/profile/education");
}

export async function saveScoreAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const r = parseForm(scoreSchema, fd);
  if (!r.ok) {
    return { fieldErrors: r.fieldErrors, values: { examCode: String(fd.get("examCode") ?? ""), examYear: String(fd.get("examYear") ?? ""), session: String(fd.get("session") ?? "") } };
  }
  const { examCode, ...body } = r.data;
  return put(`/entrance-scores/${encodeURIComponent(examCode)}`, body satisfies EntranceScoreUpdateRequest, "/profile/scores");
}
