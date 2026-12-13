"use server";
/**
 * One server action for every ops mutation under /owner-dashboard. Relocated from /admin/actions.ts (Phase 2 —
 * the two admin surfaces are being consolidated into this one shell; /admin/* now just redirects here, see
 * src/app/admin/page.tsx and its siblings) with two new operations added: college.approve/college.reject (the
 * review queue never had a UI anywhere before this) and contract.create (OPS-only, unlocks a college's own
 * offers/coupons in the college-admin portal). Same allow-list shape as before: a form names an operation,
 * never a raw path, so this console can only ever call the documented admin endpoints.
 */
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { ApiError, backendFetch, type Service } from "@/lib/backend/services";
import { getAccessToken } from "@/lib/backend/session";
import { ASSIGNABLE_ROLES } from "@/lib/admin";

type Op = { service: Service; path: (f: (k: string) => string) => string; body?: (f: (k: string) => string) => unknown; method?: "POST" | "PUT" | "DELETE"; done: string; needs: string[] };
const enc = encodeURIComponent;
const ID = /^[A-Za-z0-9-]{1,64}$/;

/** "YYYY-MM-DDTHH:mm" (what <input type="datetime-local"> gives, no offset) → a real OffsetDateTime string the service can parse. Same helper as college-admin/actions.ts — FormPoint is India-only, so IST is a safe fixed offset, not a guess. */
function toIst(localDateTime: string): string | null {
  if (!localDateTime) return null;
  return `${localDateTime.length === 16 ? `${localDateTime}:00` : localDateTime}+05:30`;
}

const OPS: Record<string, Op> = {
  "account.suspend": { service: "auth", needs: ["id"], path: (f) => `/admin/accounts/${enc(f("id"))}/suspend`, done: "Account suspended." },
  "account.reactivate": { service: "auth", needs: ["id"], path: (f) => `/admin/accounts/${enc(f("id"))}/reactivate`, done: "Account reactivated." },
  "account.logoutAll": { service: "auth", needs: ["id"], path: (f) => `/admin/accounts/${enc(f("id"))}/logout-all`, done: "Signed out of all devices." },
  "account.resetPassword": { service: "auth", needs: ["id"], path: (f) => `/admin/accounts/${enc(f("id"))}/reset-password`, done: "Password reset email sent." },
  "account.assignRole": {
    service: "auth", needs: ["id", "role"], path: (f) => `/admin/accounts/${enc(f("id"))}/roles`, done: "Role assigned.",
    body: (f) => ({ role: f("role"), scopeType: f("scopeType") || null, scopeId: f("scopeId") || null }),
  },
  "account.removeRole": { service: "auth", needs: ["id", "role"], method: "DELETE", path: (f) => `/admin/accounts/${enc(f("id"))}/roles/${enc(f("role"))}`, done: "Role removed." },
  "deletion.start": { service: "auth", needs: ["id"], path: (f) => `/admin/deletion-requests/${enc(f("id"))}/start`, done: "Deletion started." },
  "deletion.complete": { service: "auth", needs: ["id"], path: (f) => `/admin/deletion-requests/${enc(f("id"))}/complete`, done: "Deletion completed." },
  "deletion.reject": { service: "auth", needs: ["id"], path: (f) => `/admin/deletion-requests/${enc(f("id"))}/reject`, done: "Deletion request rejected." },
  "parentLink.create": {
    service: "auth", needs: ["parentUserId", "studentUserId", "relation"], path: () => "/admin/parent-links", done: "Parent link created.",
    body: (f) => ({ parentUserId: f("parentUserId"), studentUserId: f("studentUserId"), relation: f("relation") }),
  },
  "parentLink.verify": { service: "auth", needs: ["id"], path: (f) => `/admin/parent-links/${enc(f("id"))}/verify`, done: "Parent link verified." },
  "claim.review": { service: "autofill", needs: ["id", "status"], path: (f) => `/admin/claims/${enc(f("id"))}/review?status=${enc(f("status"))}`, done: "Claim reviewed." },
  "disclosure.review": { service: "autofill", needs: ["id", "status"], path: (f) => `/admin/disclosures/${enc(f("id"))}/review?status=${enc(f("status"))}`, done: "Disclosure reviewed." },
  "disclosure.run": { service: "autofill", needs: [], path: (f) => `/admin/disclosures/run?limit=${enc(String(Math.min(100, Math.max(1, Number(f("limit")) || 10))))}`, done: "Disclosure crawl started." },
  "notice.review": {
    service: "autofill", needs: ["id", "status"], done: "Notice reviewed.",
    path: (f) => `/admin/notices/${enc(f("id"))}/review?status=${enc(f("status"))}${f("note") ? `&note=${enc(f("note"))}` : ""}`,
  },
  "notice.scrape": { service: "autofill", needs: [], path: () => "/admin/notices/scrape-now", done: "Notice scrape finished." },
  "reward.review": {
    service: "payment", needs: ["id", "status"], done: "Reward claim reviewed.",
    path: (f) => `/admin/reward-claims/${enc(f("id"))}/review?status=${enc(f("status"))}${f("status") === "APPROVED" ? `&points=${enc(f("points"))}` : ""}`,
  },
  // New in Phase 2 — the self-registration review queue had no listing endpoint at all until this phase
  // (CollegeAdminController#listPending), which is what finally makes these two usable from a real UI.
  "college.approve": { service: "autofill", needs: ["id"], path: (f) => `/admin/colleges/${enc(f("id"))}/approve`, done: "College approved — the registrant now has COLLEGE_ADMIN for it." },
  "college.reject": { service: "autofill", needs: ["id"], path: (f) => `/admin/colleges/${enc(f("id"))}/reject`, done: "College registration rejected." },
  // New in Phase 2 — OPS-only, same as the backend enforces independently; unlocks offers/coupons for this institution.
  "contract.create": {
    service: "autofill", needs: ["institutionId", "contractNo", "validFrom", "validTo", "commissionModel", "earnEvent", "settlementMode"], done: "Contract created.",
    path: (f) => `/colleges/${enc(f("institutionId"))}/contracts`,
    body: (f) => ({
      contractNo: f("contractNo"), validFrom: f("validFrom"), validTo: f("validTo"),
      commissionModel: f("commissionModel"), commissionPct: f("commissionPct") ? Number(f("commissionPct")) : null,
      commissionFlatPaise: f("commissionFlatRupees") ? Math.round(Number(f("commissionFlatRupees")) * 100) : null,
      earnEvent: f("earnEvent"), reversalWindowDays: f("reversalWindowDays") ? Number(f("reversalWindowDays")) : null,
      registrationDiscountMaxPct: f("registrationDiscountMaxPct") ? Number(f("registrationDiscountMaxPct")) : null,
      firstYearDiscountMaxPct: f("firstYearDiscountMaxPct") ? Number(f("firstYearDiscountMaxPct")) : null,
      settlementMode: f("settlementMode"),
    }),
  },
  // New — offers/coupons were already COLLEGE_ADMIN-self-service endpoints that RoleGuard#hasInstitutionRole
  // also grants to OPS/SUPER_ADMIN (it treats those as a platform-wide override), so this ops console can
  // create them on a college's behalf with zero backend changes. partner.toggle is the one genuinely new
  // backend endpoint (PUT /admin/colleges/{id}/partner-status, OPS/SUPER_ADMIN only).
  "offer.create": {
    service: "autofill", needs: ["institutionId", "contractId", "name", "appliesTo", "discountType", "discountValue"], done: "Offer created.",
    path: (f) => `/colleges/${enc(f("institutionId"))}/offers`,
    body: (f) => ({
      courseId: f("courseId") || null, contractId: f("contractId"), name: f("name"),
      appliesTo: f("appliesTo"), discountType: f("discountType"), discountValue: Number(f("discountValue")),
      maxDiscountPaise: f("maxDiscountRupees") ? Math.round(Number(f("maxDiscountRupees")) * 100) : null,
      validFrom: f("validFrom") || null, validTo: f("validTo") || null,
    }),
  },
  "coupon.create": {
    service: "autofill", needs: ["institutionId", "offerId", "code", "maxUses", "validFrom", "validTo"], done: "Coupon created.",
    path: (f) => `/colleges/${enc(f("institutionId"))}/coupons`,
    body: (f) => ({
      code: f("code"), offerId: f("offerId"), maxUses: Number(f("maxUses")),
      perStudentLimit: f("perStudentLimit") ? Number(f("perStudentLimit")) : 1,
      validFrom: toIst(f("validFrom")), validTo: toIst(f("validTo")),
      channel: f("channel") || "PUBLIC", ownerConsultantId: f("ownerConsultantId") || null,
    }),
  },
  "partner.toggle": {
    service: "autofill", needs: ["institutionId", "isPartner"], done: "Partner status updated.",
    path: (f) => `/admin/colleges/${enc(f("institutionId"))}/partner-status`,
    method: "PUT",
    body: (f) => ({ isPartner: f("isPartner") === "true" }),
  },
  // New in Phase 3 — notification templates and payment orders both already had admin-gated backend endpoints
  // (NotificationAdminController, this phase's own PaymentAdminController) but no frontend anywhere until now.
  "template.create": {
    service: "notification", needs: ["code", "channel", "languageCode", "category", "body"], done: "Template created as a new DRAFT version.",
    path: () => "/admin/notifications/templates",
    body: (f) => ({
      code: f("code"), channel: f("channel"), languageCode: f("languageCode"), category: f("category"),
      subject: f("subject") || null, body: f("body"),
      variables: f("variables") ? f("variables").split(",").map((v) => v.trim()).filter(Boolean) : [],
      dltTemplateId: f("dltTemplateId") || null,
    }),
  },
  "template.approve": { service: "notification", needs: ["id"], path: (f) => `/admin/notifications/templates/${enc(f("id"))}/approve`, done: "Template approved — it can now be used for dispatch." },
  // New in Phase 4 — the CMS layer: home config, news, and nav categories all replace in-memory dummy state
  // on the owner-dashboard shell with real autofill-service endpoints (content.* schema, ContentAdminController).
  // Flat single-record ops fit this table directly; the small ordered lists (home sections, featured tools,
  // teaser cards, category items) are whole-list PUTs handled separately in ops/content/actions.ts.
  "home.update": {
    service: "autofill", needs: [], done: "Homepage settings saved.",
    path: () => "/admin/content/home",
    method: "PUT",
    body: (f) => ({ tickerText: f("tickerText") || null, tickerCtaLabel: f("tickerCtaLabel") || null, heroLine1: f("heroLine1") || null, heroLine2: f("heroLine2") || null }),
  },
  "featured.update": {
    service: "autofill", needs: [], done: "Featured settings saved.",
    path: () => "/admin/content/featured",
    method: "PUT",
    body: (f) => ({
      collegeSlugs: f("collegeSlugs") ? f("collegeSlugs").split(",").map((v) => v.trim()).filter(Boolean) : [],
      courseTabKeys: f("courseTabKeys") ? f("courseTabKeys").split(",").map((v) => v.trim()).filter(Boolean) : [],
    }),
  },
  "news.create": {
    service: "autofill", needs: ["slug", "title"], done: "News article created as a draft.",
    path: () => "/admin/content/news",
    body: (f) => ({ slug: f("slug"), category: f("category") || null, title: f("title"), body: f("body") || null, live: f("live") === "on" }),
  },
  "news.update": {
    service: "autofill", needs: ["id", "slug", "title"], done: "News article updated.",
    path: (f) => `/admin/content/news/${enc(f("id"))}`,
    method: "PUT",
    body: (f) => ({ slug: f("slug"), category: f("category") || null, title: f("title"), body: f("body") || null, live: f("live") === "on" }),
  },
  "news.publish": { service: "autofill", needs: ["id"], path: (f) => `/admin/content/news/${enc(f("id"))}/publish`, done: "Article published." },
  "news.unpublish": { service: "autofill", needs: ["id"], path: (f) => `/admin/content/news/${enc(f("id"))}/unpublish`, done: "Article unpublished." },
  "news.delete": { service: "autofill", needs: ["id"], method: "DELETE", path: (f) => `/admin/content/news/${enc(f("id"))}`, done: "Article deleted." },
  "category.create": {
    service: "autofill", needs: ["slug", "label"], done: "Category created.",
    path: () => "/admin/content/categories",
    body: (f) => ({ slug: f("slug"), label: f("label"), description: f("description") || null, active: f("active") === "on", sortOrder: Number(f("sortOrder")) || 0 }),
  },
  "category.update": {
    service: "autofill", needs: ["id", "slug", "label"], done: "Category updated.",
    path: (f) => `/admin/content/categories/${enc(f("id"))}`,
    method: "PUT",
    body: (f) => ({ slug: f("slug"), label: f("label"), description: f("description") || null, active: f("active") === "on", sortOrder: Number(f("sortOrder")) || 0 }),
  },
  "category.delete": { service: "autofill", needs: ["id"], method: "DELETE", path: (f) => `/admin/content/categories/${enc(f("id"))}`, done: "Category deleted." },
  // New in Phase 5 — rankings and the government scholarship catalog both already had admin-gated backend
  // endpoints (CollegeAdminController#recordRanking, ScholarshipAdminController) from the content-backbone
  // roadmap, but no frontend anywhere until now.
  "ranking.record": {
    service: "autofill", needs: ["institutionId", "body", "year", "sourceUrl"], done: "Ranking recorded.",
    path: (f) => `/admin/colleges/${enc(f("institutionId"))}/rankings`,
    body: (f) => ({
      body: f("body"), gradeOrRank: f("gradeOrRank") || null,
      score: f("score") ? Number(f("score")) : null, category: f("category") || null,
      year: Number(f("year")), validTill: f("validTill") || null, sourceUrl: f("sourceUrl"),
    }),
  },
  "scholarshipGovt.create": {
    service: "autofill", needs: ["name", "schemeLevel"], done: "Scholarship scheme created.",
    path: () => "/admin/scholarships",
    body: (f) => ({
      name: f("name"), schemeLevel: f("schemeLevel"), stateCode: f("stateCode") || null,
      eligibilityText: f("eligibilityText") || null, benefitText: f("benefitText") || null, officialUrl: f("officialUrl") || null,
    }),
  },
  "scholarshipGovt.update": {
    service: "autofill", needs: ["id", "name", "schemeLevel", "status"], done: "Scholarship scheme updated.",
    path: (f) => `/admin/scholarships/${enc(f("id"))}`,
    method: "PUT",
    body: (f) => ({
      name: f("name"), schemeLevel: f("schemeLevel"), stateCode: f("stateCode") || null,
      eligibilityText: f("eligibilityText") || null, benefitText: f("benefitText") || null, officialUrl: f("officialUrl") || null,
      status: f("status"),
    }),
  },
  "scholarshipGovt.delete": { service: "autofill", needs: ["id"], method: "DELETE", path: (f) => `/admin/scholarships/${enc(f("id"))}`, done: "Scholarship scheme deleted." },
  "scholarshipGovt.import": { service: "autofill", needs: [], path: () => "/admin/scholarships/import", done: "Pending scholarship schemes imported." },
  // New in Phase 7 -- predictor config (category relaxation + JEE curve are whole-list PUTs,
  // handled separately in ops/content/actions.ts) and the coupons marketing rail.
  "predictor.update": {
    service: "autofill", needs: [], done: "Predictor settings saved.",
    path: () => "/admin/content/predictor",
    method: "PUT",
    body: (f) => ({ jeeCandidates: Number(f("jeeCandidates")) || 0 }),
  },
  // New in Phase 7 -- leads (crm.contact_capture) triage. Admin-page-only scope: no consumer-
  // facing capture widget exists yet, so this reviews whatever /visitors/contact-capture
  // already has, short of full crm.lead promotion (see crm/V4's own doc comment).
  "lead.update": {
    service: "autofill", needs: ["id", "status"], done: "Lead updated.",
    path: (f) => `/admin/visitors/contact-captures/${enc(f("id"))}`,
    method: "PUT",
    body: (f) => ({ status: f("status"), note: f("note") || null }),
  },
};

const STATUS_VALUES: Record<string, string[]> = {
  "notice.review": ["APPLIED", "IGNORED"],
  "reward.review": ["APPROVED", "REJECTED"],
  // Not enumerated in the API doc: our assumption, confirm with the backend team.
  "claim.review": ["APPROVED", "REJECTED"],
  // Confirmed against DisclosureAdminController#review directly: it 400s on anything else.
  "disclosure.review": ["APPLIED", "IGNORED"],
};

export async function opsAction(fd: FormData): Promise<void> {
  const raw = String(fd.get("back") ?? "/owner-dashboard");
  const back = raw.startsWith("/owner-dashboard") ? (raw.split("?")[0] ?? "/owner-dashboard") : "/owner-dashboard";
  const go = (k: "done" | "error", msg: string) => redirect(`${back}?${k}=${encodeURIComponent(msg)}`);
  const f = (k: string) => String(fd.get(k) ?? "").trim();

  const name = f("op");
  const op = OPS[name];
  if (!op) return go("error", "Unknown action.");
  if (op.needs.some((k) => !f(k))) return go("error", "Please fill in the required fields.");
  for (const k of ["id", "parentUserId", "studentUserId", "institutionId"]) if (f(k) && !ID.test(f(k))) return go("error", "That ID doesn't look right.");
  if (name.startsWith("account.") && f("role") && !ASSIGNABLE_ROLES.includes(f("role"))) return go("error", "Unknown role.");
  if (STATUS_VALUES[name] && !STATUS_VALUES[name].includes(f("status"))) return go("error", "Unknown status.");
  // Was /^[1-9]d{0,6}$/ — a literal "d", not \d — fixed alongside this file's relocation from /admin.
  if (name === "reward.review" && f("status") === "APPROVED" && !/^[1-9]\d{0,6}$/.test(f("points"))) return go("error", "Enter how many points to award.");

  const token = await getAccessToken({ refresh: true });
  if (!token) redirect(`/login?next=${encodeURIComponent(back)}`);

  let result: { k: "done" | "error"; msg: string };
  try {
    const res = await backendFetch<unknown>(op.service, op.path(f), { method: op.method ?? "POST", body: op.body?.(f), token });
    const extra = name === "notice.scrape" && res && typeof res === "object" && "newNotices" in res ? ` ${(res as { newNotices: number }).newNotices} new.` : "";
    result = { k: "done", msg: op.done + extra };
  } catch (e) {
    result = { k: "error", msg: e instanceof ApiError ? (e.status === 403 ? "You don't have permission to do that." : e.message) : "The service couldn't be reached." };
  }
  revalidatePath(back);
  return go(result.k, result.msg);
}
