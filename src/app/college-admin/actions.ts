"use server";
/**
 * Mutations for the college-admin portal. Simple, single-endpoint operations go through the generic `collegeAdminAction`
 * dispatcher below (same allow-list shape as /admin/actions.ts — a form names an operation, never a raw path). The
 * full-replace list endpoints (facilities, highlights, fees, qualifying exams) and the media upload get their own
 * dedicated exported functions instead: their bodies are arrays/files, not flat fields, so they don't fit the
 * table's shape, and the list editors call them directly rather than through a plain <form action>.
 */
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { ApiError, backendFetch, backendUpload, type Service } from "@/lib/backend/services";
import { getAccessToken } from "@/lib/backend/session";
import { collegeAdminSession } from "@/lib/college-admin";

const ID = /^[A-Za-z0-9-]{1,64}$/;
const enc = encodeURIComponent;

/** "YYYY-MM-DDTHH:mm" (what <input type="datetime-local"> gives, no offset) → a real OffsetDateTime string the service can parse. */
function toIst(localDateTime: string): string | null {
  if (!localDateTime) return null;
  return `${localDateTime.length === 16 ? `${localDateTime}:00` : localDateTime}+05:30`;
}

type Op = { service: Service; method?: "POST" | "PUT" | "DELETE"; path: (f: (k: string) => string) => string; body?: (f: (k: string) => string) => unknown; needs: string[]; done: string };

const OPS: Record<string, Op> = {
  "profile.update": {
    service: "autofill", method: "PUT", needs: ["institutionId"], done: "Profile updated.",
    path: (f) => `/colleges/${enc(f("institutionId"))}/profile`,
    body: (f) => ({
      shortName: f("shortName") || null, websiteUrl: f("websiteUrl") || null, email: f("email") || null, phone: f("phone") || null,
      establishedYear: f("establishedYear") ? Number(f("establishedYear")) : null, addressLine: f("addressLine") || null, pincode: f("pincode") || null,
    }),
  },
  "course.create": {
    service: "autofill", needs: ["institutionId", "name", "mode"], done: "Course created.",
    path: (f) => `/colleges/${enc(f("institutionId"))}/courses`,
    body: (f) => ({
      degreeId: f("degreeId") || null, specializationId: f("specializationId") || null, name: f("name"), mode: f("mode"),
      durationMonths: f("durationMonths") ? Number(f("durationMonths")) : null, intake: f("intake") ? Number(f("intake")) : null,
      eligibilityText: f("eligibilityText") || null, admissionProcess: f("admissionProcess") || null,
    }),
  },
  "offer.create": {
    service: "autofill", needs: ["institutionId", "contractId", "name", "appliesTo", "discountType", "discountValue"], done: "Offer created.",
    path: (f) => `/colleges/${enc(f("institutionId"))}/offers`,
    body: (f) => ({
      courseId: f("courseId") || null, contractId: f("contractId"), name: f("name"), appliesTo: f("appliesTo"),
      // discountValue is percentage points for PERCENT, rupees for FLAT (payment-service's own
      // computeCouponDiscount reads FLAT this way) — entered as-is, no conversion needed.
      discountType: f("discountType"), discountValue: Number(f("discountValue")),
      // maxDiscountRupees is what the form actually asks for; the service's own field is paise.
      maxDiscountPaise: f("maxDiscountRupees") ? Math.round(Number(f("maxDiscountRupees")) * 100) : null,
      validFrom: f("validFrom") || null, validTo: f("validTo") || null,
    }),
  },
  "coupon.create": {
    service: "autofill", needs: ["institutionId", "code", "offerId", "maxUses", "validFrom", "validTo"], done: "Coupon created.",
    path: (f) => `/colleges/${enc(f("institutionId"))}/coupons`,
    body: (f) => ({
      code: f("code"), offerId: f("offerId"), maxUses: Number(f("maxUses")),
      perStudentLimit: f("perStudentLimit") ? Number(f("perStudentLimit")) : null,
      // The service wants a real OffsetDateTime (an explicit offset, or Jackson rejects it outright);
      // <input type="datetime-local"> only ever gives a bare "YYYY-MM-DDTHH:mm", no offset at all.
      // FormPoint is India-only today, so IST is a safe fixed offset here, not a guess.
      validFrom: toIst(f("validFrom")), validTo: toIst(f("validTo")), channel: f("channel") || null,
      ownerConsultantId: f("ownerConsultantId") || null,
    }),
  },
  "media.delete": {
    service: "autofill", method: "DELETE", needs: ["institutionId", "mediaId"], done: "Media removed.",
    path: (f) => `/colleges/${enc(f("institutionId"))}/media/${enc(f("mediaId"))}`,
  },
};

export async function collegeAdminAction(fd: FormData): Promise<void> {
  const raw = String(fd.get("back") ?? "/college-admin");
  const back = raw.startsWith("/college-admin") ? (raw.split("?")[0] ?? "/college-admin") : "/college-admin";
  const go = (k: "done" | "error", msg: string) => redirect(`${back}?${k}=${encodeURIComponent(msg)}`);
  const f = (k: string) => String(fd.get(k) ?? "").trim();

  const name = f("op");
  const op = OPS[name];
  if (!op) return go("error", "Unknown action.");
  if (op.needs.some((k) => !f(k))) return go("error", "Please fill in the required fields.");
  for (const k of ["institutionId", "mediaId", "offerId", "contractId"]) if (f(k) && !ID.test(f(k))) return go("error", "That ID doesn't look right.");

  // Belt-and-braces, even though the service enforces this independently either way: never act on an
  // institution the caller's own session isn't scoped to.
  const { institutionId } = await collegeAdminSession();
  if (!institutionId || f("institutionId") !== institutionId) return go("error", "That's not your institution.");

  const token = await getAccessToken({ refresh: true });
  if (!token) redirect(`/login?next=${encodeURIComponent(back)}`);

  let result: { k: "done" | "error"; msg: string };
  try {
    await backendFetch<unknown>(op.service, op.path(f), { method: op.method ?? "POST", body: op.body?.(f), token });
    result = { k: "done", msg: op.done };
  } catch (e) {
    result = { k: "error", msg: e instanceof ApiError ? (e.status === 403 ? "You don't have permission to do that." : e.message) : "The service couldn't be reached." };
  }
  revalidatePath(back);
  return go(result.k, result.msg);
}

/** POST /colleges/register — any signed-in account, no institution scope needed yet. Separate from the table above: there's no institutionId to check against, and the done message needs the returned status. */
export async function registerCollegeAction(fd: FormData): Promise<{ ok: boolean; message: string }> {
  const f = (k: string) => String(fd.get(k) ?? "").trim();
  if (!f("name") || !f("institutionType") || !f("ownership") || !f("stateCode")) {
    return { ok: false, message: "Name, institution type, ownership, and state are required." };
  }
  const token = await getAccessToken({ refresh: true });
  if (!token) redirect("/login?next=/college-admin/register");
  try {
    const res = await backendFetch<{ institutionId: string; status: string }>("autofill", "/colleges/register", {
      method: "POST",
      body: {
        name: f("name"), institutionType: f("institutionType"), ownership: f("ownership"), stateCode: f("stateCode"),
        districtId: f("districtId") || null, addressLine: f("addressLine") || null, pincode: f("pincode") || null,
        websiteUrl: f("websiteUrl") || null, email: f("email") || null, phone: f("phone") || null,
        establishedYear: f("establishedYear") ? Number(f("establishedYear")) : null,
      },
      token,
    });
    revalidatePath("/college-admin");
    return { ok: true, message: `Submitted — status: ${res.status}. FormPoint's ops team will review it before it goes live.` };
  } catch (e) {
    return { ok: false, message: e instanceof ApiError ? e.message : "The service couldn't be reached." };
  }
}

/** PUT .../facilities — full replace. Called directly from the client editor, not through a <form action>: the body is an array, not flat fields. */
export async function replaceFacilitiesAction(institutionId: string, facilities: { facilityCode: string; detail: string }[]): Promise<{ ok: boolean; message: string }> {
  return listReplace(institutionId, `/colleges/${enc(institutionId)}/facilities`, { facilities }, "Facilities saved.", "/college-admin/facilities");
}

/** PUT .../highlights — full replace, capped at 6 client-side too (the service also caps it, this is just a faster no). */
export async function replaceHighlightsAction(institutionId: string, highlights: string[]): Promise<{ ok: boolean; message: string }> {
  if (highlights.length > 6) return { ok: false, message: "At most 6 highlights." };
  return listReplace(institutionId, `/colleges/${enc(institutionId)}/highlights`, { highlights }, "Highlights saved.", "/college-admin/facilities");
}

/** PUT .../courses/{courseId}/fees — full replace; must include a REGISTRATION row or the course can't be used in a student checkout. */
export async function replaceFeesAction(institutionId: string, courseId: string, fees: unknown[]): Promise<{ ok: boolean; message: string }> {
  return listReplace(institutionId, `/colleges/${enc(institutionId)}/courses/${enc(courseId)}/fees`, { fees }, "Fees saved.", `/college-admin/courses/${courseId}`);
}

/** PUT .../courses/{courseId}/qualifying-exams — full replace. */
export async function replaceQualifyingExamsAction(institutionId: string, courseId: string, exams: unknown[]): Promise<{ ok: boolean; message: string }> {
  return listReplace(institutionId, `/colleges/${enc(institutionId)}/courses/${enc(courseId)}/qualifying-exams`, { exams }, "Qualifying exams saved.", `/college-admin/courses/${courseId}`);
}

async function listReplace(institutionId: string, path: string, body: unknown, done: string, revalidate: string): Promise<{ ok: boolean; message: string }> {
  const { institutionId: sessionInstitutionId } = await collegeAdminSession();
  if (!sessionInstitutionId || sessionInstitutionId !== institutionId) return { ok: false, message: "That's not your institution." };
  const token = await getAccessToken({ refresh: true });
  if (!token) return { ok: false, message: "Your session expired — please sign in again." };
  try {
    await backendFetch<unknown>("autofill", path, { method: "PUT", body, token });
    revalidatePath(revalidate);
    return { ok: true, message: done };
  } catch (e) {
    return { ok: false, message: e instanceof ApiError ? (e.status === 403 ? "You don't have permission to do that." : e.message) : "The service couldn't be reached." };
  }
}

/** POST .../media (multipart) — the one upload this portal does. Called directly from the client uploader. */
export async function uploadMediaAction(institutionId: string, type: string, sortOrder: number, file: File | null, url: string | null): Promise<{ ok: boolean; message: string }> {
  const { institutionId: sessionInstitutionId } = await collegeAdminSession();
  if (!sessionInstitutionId || sessionInstitutionId !== institutionId) return { ok: false, message: "That's not your institution." };
  if (!file && !url) return { ok: false, message: "Choose a file, or paste a video URL." };
  const token = await getAccessToken({ refresh: true });
  if (!token) return { ok: false, message: "Your session expired — please sign in again." };

  const form = new FormData();
  form.set("type", type);
  form.set("sortOrder", String(sortOrder));
  if (file && file.size > 0) form.set("file", file);
  if (url) form.set("url", url);

  try {
    await backendUpload<unknown>("autofill", `/colleges/${enc(institutionId)}/media`, form, token);
    revalidatePath("/college-admin/media");
    return { ok: true, message: "Uploaded." };
  } catch (e) {
    return { ok: false, message: e instanceof ApiError ? e.message : "The service couldn't be reached." };
  }
}
