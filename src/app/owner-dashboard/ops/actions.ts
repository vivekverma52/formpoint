"use server";
/**
 * One server action for every ops mutation under /owner-dashboard. Relocated from /admin/actions.ts (Phase 2 —
 * the two admin surfaces are being consolidated into this one shell; /admin/* now just redirects here, see
 * src/app/admin/page.tsx and its siblings) with two new operations added: college.approve/college.reject (the
 * review queue never had a UI anywhere before this) and contract.create (OPS-only, unlocks a college's own
 * offers/coupons in the college-admin portal). Same allow-list shape as before: a form names an operation,
 * never a raw path, so this console can only ever call the documented admin endpoints.
 */
import { revalidatePath, revalidateTag } from "next/cache";
import { redirect } from "next/navigation";
import { ApiError, backendFetch, backendUpload, type Service } from "@/lib/backend/services";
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
    service: "auth", needs: ["parentEmail", "studentEmail", "relation"], path: () => "/admin/parent-links", done: "Parent link created.",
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
  "lead.promote": { service: "autofill", needs: ["id"], path: (f) => `/admin/visitors/contact-captures/${enc(f("id"))}/promote`, done: "Capture promoted to a lead." },
  "job.examDeadline": { service: "autofill", needs: [], path: () => "/admin/jobs/exam-deadline-reminder/run-now", done: "Exam deadline reminder job finished." },
  "job.collegeRecommendation": { service: "autofill", needs: [], path: () => "/admin/jobs/college-recommendation/run-now", done: "College recommendation job finished." },
  "college.publishStatus": {
    service: "autofill", needs: ["id", "publishStatus"], method: "PUT", done: "Publish status updated.",
    path: (f) => `/admin/colleges/${enc(f("id"))}/publish-status`,
    body: (f) => ({ publishStatus: f("publishStatus") }),
  },
  "ref.stream.upsert": {
    service: "autofill", needs: ["code", "name"], done: "Stream saved.",
    path: () => "/admin/ref/streams",
    body: (f) => ({ code: f("code"), name: f("name") }),
  },
  "ref.stream.delete": { service: "autofill", needs: ["code"], method: "DELETE", path: (f) => `/admin/ref/streams/${enc(f("code"))}`, done: "Stream deleted." },
  "ref.degree.create": {
    service: "autofill", needs: ["code", "name", "level", "streamCode"], done: "Degree created.",
    path: () => "/admin/ref/degrees",
    body: (f) => ({ code: f("code"), name: f("name"), level: f("level"), streamCode: f("streamCode"), typicalDurationMonths: f("typicalDurationMonths") ? Number(f("typicalDurationMonths")) : null }),
  },
  "ref.degree.delete": { service: "autofill", needs: ["id"], method: "DELETE", path: (f) => `/admin/ref/degrees/${enc(f("id"))}`, done: "Degree deleted." },
  "ref.district.create": {
    service: "autofill", needs: ["stateCode", "name"], done: "District created.",
    path: () => "/admin/ref/districts",
    body: (f) => ({ stateCode: f("stateCode"), name: f("name"), lgdCode: f("lgdCode") || null }),
  },
  "ref.district.delete": { service: "autofill", needs: ["id"], method: "DELETE", path: (f) => `/admin/ref/districts/${enc(f("id"))}`, done: "District deleted." },
  "ref.category.upsert": {
    service: "autofill", needs: ["code", "name"], done: "Category saved.",
    path: () => "/admin/ref/categories",
    body: (f) => ({ code: f("code"), name: f("name") }),
  },
  "ref.category.delete": { service: "autofill", needs: ["code"], method: "DELETE", path: (f) => `/admin/ref/categories/${enc(f("code"))}`, done: "Category deleted." },
  "exam.create": {
    service: "autofill", needs: ["examBodyId", "code", "name", "examType", "level"], done: "Exam created.",
    path: () => "/admin/exams",
    body: (f) => ({ examBodyId: f("examBodyId"), code: f("code"), name: f("name"), shortName: f("shortName") || null, streamCode: f("streamCode") || null, examType: f("examType"), level: f("level"), officialUrl: f("officialUrl") || null, description: f("description") || null, active: f("active") !== "false" }),
  },
  "exam.update": {
    service: "autofill", needs: ["code", "examBodyId", "name", "examType", "level"], method: "PUT", done: "Exam updated.",
    path: (f) => `/admin/exams/${enc(f("code"))}`,
    body: (f) => ({ examBodyId: f("examBodyId"), code: f("code"), name: f("name"), shortName: f("shortName") || null, streamCode: f("streamCode") || null, examType: f("examType"), level: f("level"), officialUrl: f("officialUrl") || null, description: f("description") || null, active: f("active") === "on" || f("active") === "true" }),
  },
  "exam.deactivate": { service: "autofill", needs: ["code"], path: (f) => `/admin/exams/${enc(f("code"))}/deactivate`, done: "Exam deactivated." },
  "ref.board.create": {
    service: "autofill", needs: ["code", "name", "level"], done: "Board created.",
    path: () => "/admin/ref/boards",
    body: (f) => ({ code: f("code"), name: f("name"), level: f("level"), stateCode: f("stateCode") || null }),
  },
  "ref.board.update": {
    service: "autofill", needs: ["id", "code", "name", "level"], method: "PUT", done: "Board updated.",
    path: (f) => `/admin/ref/boards/${enc(f("id"))}`,
    body: (f) => ({ code: f("code"), name: f("name"), level: f("level"), stateCode: f("stateCode") || null }),
  },
  "ref.board.delete": { service: "autofill", needs: ["id"], method: "DELETE", path: (f) => `/admin/ref/boards/${enc(f("id"))}`, done: "Board deleted." },
  "ref.degree.update": {
    service: "autofill", needs: ["id", "code", "name", "level", "streamCode"], method: "PUT", done: "Degree updated.",
    path: (f) => `/admin/ref/degrees/${enc(f("id"))}`,
    body: (f) => ({ code: f("code"), name: f("name"), level: f("level"), streamCode: f("streamCode"), typicalDurationMonths: f("typicalDurationMonths") ? Number(f("typicalDurationMonths")) : null }),
  },
  "ref.district.update": {
    service: "autofill", needs: ["id", "stateCode", "name"], method: "PUT", done: "District updated.",
    path: (f) => `/admin/ref/districts/${enc(f("id"))}`,
    body: (f) => ({ stateCode: f("stateCode"), name: f("name"), lgdCode: f("lgdCode") || null }),
  },
  "ref.state.upsert": {
    service: "autofill", needs: ["code", "name"], done: "State saved.",
    path: () => "/admin/ref/states",
    body: (f) => ({ code: f("code"), name: f("name") }),
  },
  "college.profile": {
    service: "autofill", needs: ["institutionId"], method: "PUT", done: "College profile updated.",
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
  "course.update": {
    service: "autofill", needs: ["institutionId", "courseId", "name", "mode"], method: "PUT", done: "Course updated.",
    path: (f) => `/colleges/${enc(f("institutionId"))}/courses/${enc(f("courseId"))}`,
    body: (f) => ({
      degreeId: f("degreeId") || null, specializationId: f("specializationId") || null, name: f("name"), mode: f("mode"),
      durationMonths: f("durationMonths") ? Number(f("durationMonths")) : null, intake: f("intake") ? Number(f("intake")) : null,
      eligibilityText: f("eligibilityText") || null, admissionProcess: f("admissionProcess") || null,
      applicationOpen: f("applicationOpen") === "on" || f("applicationOpen") === "true",
      status: f("status") || "ACTIVE",
    }),
  },
  "course.deactivate": { service: "autofill", needs: ["institutionId", "courseId"], path: (f) => `/colleges/${enc(f("institutionId"))}/courses/${enc(f("courseId"))}/deactivate`, done: "Course deactivated." },
  "offer.update": {
    service: "autofill", needs: ["institutionId", "offerId", "name", "appliesTo", "discountType", "discountValue"], method: "PUT", done: "Offer updated.",
    path: (f) => `/colleges/${enc(f("institutionId"))}/offers/${enc(f("offerId"))}`,
    body: (f) => ({
      courseId: f("courseId") || null, name: f("name"), appliesTo: f("appliesTo"), discountType: f("discountType"),
      discountValue: Number(f("discountValue")), maxDiscountPaise: f("maxDiscountRupees") ? Math.round(Number(f("maxDiscountRupees")) * 100) : null,
      validFrom: f("validFrom") || null, validTo: f("validTo") || null, status: f("status") || "ACTIVE",
    }),
  },
  "offer.deactivate": { service: "autofill", needs: ["institutionId", "offerId"], path: (f) => `/colleges/${enc(f("institutionId"))}/offers/${enc(f("offerId"))}/deactivate`, done: "Offer deactivated." },
  "coupon.update": {
    service: "autofill", needs: ["institutionId", "couponId", "maxUses", "validFrom", "validTo"], method: "PUT", done: "Coupon updated.",
    path: (f) => `/colleges/${enc(f("institutionId"))}/coupons/${enc(f("couponId"))}`,
    body: (f) => ({
      maxUses: Number(f("maxUses")), perStudentLimit: f("perStudentLimit") ? Number(f("perStudentLimit")) : 1,
      validFrom: toIst(f("validFrom")), validTo: toIst(f("validTo")), channel: f("channel") || "PUBLIC", status: f("status") || "ACTIVE",
    }),
  },
  "coupon.deactivate": { service: "autofill", needs: ["institutionId", "couponId"], path: (f) => `/colleges/${enc(f("institutionId"))}/coupons/${enc(f("couponId"))}/deactivate`, done: "Coupon deactivated." },
  "college.scholarship.create": {
    service: "autofill", needs: ["institutionId", "name", "type", "value"], done: "College scholarship created.",
    path: (f) => `/admin/colleges/${enc(f("institutionId"))}/scholarships`,
    body: (f) => ({
      courseId: f("courseId") || null, name: f("name"), type: f("type"), value: Number(f("value")),
      maxAmountPaise: f("maxAmountRupees") ? Math.round(Number(f("maxAmountRupees")) * 100) : null,
      appliesToComponent: f("appliesToComponent") || null, academicYear: f("academicYear") || null,
      stackable: f("stackable") === "on", status: f("status") || "ACTIVE",
    }),
  },
  "college.scholarship.update": {
    service: "autofill", needs: ["institutionId", "scholarshipId", "name", "type", "value"], method: "PUT", done: "College scholarship updated.",
    path: (f) => `/admin/colleges/${enc(f("institutionId"))}/scholarships/${enc(f("scholarshipId"))}`,
    body: (f) => ({
      courseId: f("courseId") || null, name: f("name"), type: f("type"), value: Number(f("value")),
      maxAmountPaise: f("maxAmountRupees") ? Math.round(Number(f("maxAmountRupees")) * 100) : null,
      appliesToComponent: f("appliesToComponent") || null, academicYear: f("academicYear") || null,
      stackable: f("stackable") === "on", status: f("status") || "ACTIVE",
    }),
  },
  "college.scholarship.delete": { service: "autofill", needs: ["institutionId", "scholarshipId"], method: "DELETE", path: (f) => `/admin/colleges/${enc(f("institutionId"))}/scholarships/${enc(f("scholarshipId"))}`, done: "College scholarship deleted." },
  "media.delete": { service: "autofill", needs: ["institutionId", "mediaId"], method: "DELETE", path: (f) => `/colleges/${enc(f("institutionId"))}/media/${enc(f("mediaId"))}`, done: "Media removed." },
  "college.facilities": {
    service: "autofill", needs: ["institutionId"], method: "PUT", done: "Facilities saved.",
    path: (f) => `/colleges/${enc(f("institutionId"))}/facilities`,
    body: (f) => ({
      facilities: f("facilities").split("\n").map((line) => line.trim()).filter(Boolean).map((line) => {
        const [facilityCode, ...rest] = line.split("|");
        return { facilityCode: (facilityCode ?? "").trim(), detail: rest.join("|").trim() || null };
      }),
    }),
  },
  "college.highlights": {
    service: "autofill", needs: ["institutionId"], method: "PUT", done: "Highlights saved.",
    path: (f) => `/colleges/${enc(f("institutionId"))}/highlights`,
    body: (f) => ({ highlights: f("highlights").split("\n").map((line) => line.trim()).filter(Boolean).slice(0, 6) }),
  },
  "course.fees": {
    service: "autofill", needs: ["institutionId", "courseId"], method: "PUT", done: "Course fees saved.",
    path: (f) => `/colleges/${enc(f("institutionId"))}/courses/${enc(f("courseId"))}/fees`,
    body: (f) => ({
      fees: f("fees").split("\n").map((line) => line.trim()).filter(Boolean).map((line) => {
        const [academicYear, categoryCode, quota, yearOfStudy, component, amountRupees, refundable] = line.split("|").map((p) => p.trim());
        return {
          academicYear, categoryCode: categoryCode || null, quota: quota || "GENERAL", yearOfStudy: Number(yearOfStudy) || 1,
          component, amountPaise: Math.round(Number(amountRupees || 0) * 100),
          isRefundable: /^(yes|true|1)$/i.test(refundable || ""), source: "WEBSITE",
        };
      }),
    }),
  },
  "course.qualifyingExams": {
    service: "autofill", needs: ["institutionId", "courseId"], method: "PUT", done: "Qualifying exams saved.",
    path: (f) => `/colleges/${enc(f("institutionId"))}/courses/${enc(f("courseId"))}/qualifying-exams`,
    body: (f) => ({
      exams: f("exams").split("\n").map((line) => line.trim()).filter(Boolean).map((line) => {
        const [examCode, minScore, ...notes] = line.split("|").map((p) => p.trim());
        return { examCode, minScore: minScore ? Number(minScore) : null, notes: notes.join(" | ") || null };
      }),
    }),
  },
};

const CONTENT_TAGS: Record<string, string[]> = {
  "home.update": ["content:home"],
  "featured.update": ["content:home"],
  "news.create": ["content:news"],
  "news.update": ["content:news"],
  "news.publish": ["content:news"],
  "news.unpublish": ["content:news"],
  "news.delete": ["content:news"],
  "category.create": ["content:categories"],
  "category.update": ["content:categories"],
  "category.delete": ["content:categories"],
  "predictor.update": ["content:predictor"],
  "scholarshipGovt.create": ["scholarships:govt", "scholarships"],
  "scholarshipGovt.update": ["scholarships:govt", "scholarships"],
  "scholarshipGovt.delete": ["scholarships:govt", "scholarships"],
  "scholarshipGovt.import": ["scholarships:govt", "scholarships"],
  "college.approve": ["directory", "colleges:partners"],
  "college.reject": ["directory"],
  "college.publishStatus": ["directory"],
  "partner.toggle": ["directory", "colleges:partners"],
  "ranking.record": ["directory"],
  "ref.stream.upsert": ["ref:streams"],
  "ref.stream.delete": ["ref:streams"],
  "ref.degree.create": ["ref:degrees"],
  "ref.degree.delete": ["ref:degrees"],
  "ref.district.create": ["ref:districts"],
  "ref.district.delete": ["ref:districts"],
  "ref.category.upsert": ["ref:categories"],
  "ref.category.delete": ["ref:categories"],
  "exam.create": ["exams"],
  "exam.update": ["exams"],
  "exam.deactivate": ["exams"],
  "ref.board.create": ["ref:boards"],
  "ref.board.update": ["ref:boards"],
  "ref.board.delete": ["ref:boards"],
  "ref.degree.update": ["ref:degrees"],
  "ref.district.update": ["ref:districts"],
  "ref.state.upsert": ["ref:states"],
  "college.profile": ["directory"],
  "course.create": ["directory"],
  "course.update": ["directory"],
  "course.deactivate": ["directory"],
  "offer.update": ["colleges:partners"],
  "offer.deactivate": ["colleges:partners"],
  "coupon.update": ["colleges:partners"],
  "coupon.deactivate": ["colleges:partners"],
  "college.scholarship.create": ["directory"],
  "college.scholarship.update": ["directory"],
  "college.scholarship.delete": ["directory"],
  "media.delete": ["directory"],
  "college.facilities": ["directory"],
  "college.highlights": ["directory"],
  "course.fees": ["directory"],
  "course.qualifyingExams": ["directory"],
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
  // "recordId" is "id" for forms whose buttons carry the status: a field named "id" hides the form's own id from
  // React, which then drops the pressed button's name and value.
  const f = (k: string) => String(fd.get(k) ?? (k === "id" ? fd.get("recordId") : null) ?? "").trim();

  const name = f("op");
  const op = OPS[name];
  if (!op) return go("error", "Unknown action.");
  if (op.needs.some((k) => !f(k))) return go("error", "Please fill in the required fields.");

  const token = await getAccessToken({ refresh: true });
  if (!token) redirect(`/login?next=${encodeURIComponent(back)}`);

  if (name === "parentLink.create") {
    try {
      const parent = await backendFetch<{ id?: string }>("auth", `/admin/accounts/search?email=${enc(f("parentEmail"))}`, { token });
      const student = await backendFetch<{ id?: string }>("auth", `/admin/accounts/search?email=${enc(f("studentEmail"))}`, { token });
      if (!parent?.id || !student?.id) return go("error", "No account matches one of those emails.");
      fd.set("parentUserId", parent.id);
      fd.set("studentUserId", student.id);
    } catch (e) {
      return go("error", e instanceof ApiError ? e.message : "Could not look up those accounts.");
    }
  }

  for (const k of ["id", "parentUserId", "studentUserId", "institutionId", "offerId", "couponId", "courseId", "scholarshipId", "mediaId"]) {
    if (f(k) && !ID.test(f(k))) return go("error", "That ID doesn't look right.");
  }
  if (name.startsWith("account.") && f("role") && !ASSIGNABLE_ROLES.includes(f("role"))) return go("error", "Unknown role.");
  if (STATUS_VALUES[name] && !STATUS_VALUES[name].includes(f("status"))) return go("error", "Unknown status.");
  // Was /^[1-9]d{0,6}$/ — a literal "d", not \d — fixed alongside this file's relocation from /admin.
  if (name === "reward.review" && f("status") === "APPROVED" && !/^[1-9]\d{0,6}$/.test(f("points"))) return go("error", "Enter how many points to award.");

  let result: { k: "done" | "error"; msg: string };
  try {
    const res = await backendFetch<unknown>(op.service, op.path(f), { method: op.method ?? "POST", body: op.body?.(f), token });
    const extra = name === "notice.scrape" && res && typeof res === "object" && "newNotices" in res ? ` ${(res as { newNotices: number }).newNotices} new.` : "";
    result = { k: "done", msg: op.done + extra };
  } catch (e) {
    result = { k: "error", msg: e instanceof ApiError ? (e.status === 403 ? "You don't have permission to do that." : e.message) : "The service couldn't be reached." };
  }
  revalidatePath(back);
  if (result.k === "done") {
    for (const tag of CONTENT_TAGS[name] ?? []) revalidateTag(tag);
  }
  return go(result.k, result.msg);
}

/**
 * "Apply selected" on the Exam notices page: marks every ticked notice as Applied, using the same review endpoint
 * as the row's own Apply button. One at a time, in page order, so two notices for one exam land in a fixed order.
 */
export async function bulkApplyNoticesAction(fd: FormData): Promise<void> {
  const back = "/owner-dashboard/ops/notices";
  const go = (k: "done" | "error", msg: string) => redirect(`${back}?${k}=${encodeURIComponent(msg)}`);
  const ids = [...new Set(fd.getAll("noticeId").map((v) => String(v).trim()).filter(Boolean))];
  if (!ids.length) return go("error", "Tick at least one notice first.");
  if (ids.some((id) => !ID.test(id))) return go("error", "That ID doesn't look right.");

  const token = await getAccessToken({ refresh: true });
  if (!token) redirect(`/login?next=${encodeURIComponent(back)}`);

  let applied = 0;
  let reason = "";
  for (const id of ids) {
    try {
      await backendFetch<unknown>("autofill", `/admin/notices/${enc(id)}/review?status=APPLIED`, { method: "POST", token });
      applied++;
    } catch (e) {
      const status = e instanceof ApiError ? e.status : 0;
      reason ||= status === 403 ? "You don't have permission to do that." : e instanceof ApiError ? e.message : "The service couldn't be reached.";
      // Service down, signed out or not allowed: every remaining call would fail the same way.
      if (status === 0 || status === 401 || status === 403) break;
    }
  }
  revalidatePath(back);
  const failed = ids.length - applied;
  if (failed) return go("error", `${applied} of ${ids.length} notices applied, ${failed} not applied: ${reason}`);
  return go("done", applied === 1 ? "1 notice applied." : `${applied} notices applied.`);
}

/** Multipart media upload for a Super Admin college detail page. */
export async function uploadOpsMediaAction(fd: FormData): Promise<void> {
  const raw = String(fd.get("back") ?? "/owner-dashboard");
  const back = raw.startsWith("/owner-dashboard") ? (raw.split("?")[0] ?? "/owner-dashboard") : "/owner-dashboard";
  const go = (k: "done" | "error", msg: string) => redirect(`${back}?${k}=${encodeURIComponent(msg)}`);
  const institutionId = String(fd.get("institutionId") ?? "").trim();
  const type = String(fd.get("type") ?? "").trim();
  const url = String(fd.get("url") ?? "").trim();
  const file = fd.get("file");
  if (!institutionId || !ID.test(institutionId) || !type) return go("error", "Choose a media type.");
  const token = await getAccessToken({ refresh: true });
  if (!token) redirect(`/login?next=${encodeURIComponent(back)}`);
  const form = new FormData();
  form.set("type", type);
  form.set("sortOrder", String(Number(fd.get("sortOrder")) || 0));
  if (file instanceof File && file.size > 0) form.set("file", file);
  if (url) form.set("url", url);
  try {
    await backendUpload<unknown>("autofill", `/colleges/${enc(institutionId)}/media`, form, token);
    revalidatePath(back);
    return go("done", "Media uploaded.");
  } catch (e) {
    return go("error", e instanceof ApiError ? e.message : "The service couldn't be reached.");
  }
}

/** Append one placement row, then PUT the full list the backend expects. */
export async function addPlacementAction(fd: FormData): Promise<void> {
  const raw = String(fd.get("back") ?? "/owner-dashboard");
  const back = raw.startsWith("/owner-dashboard") ? (raw.split("?")[0] ?? "/owner-dashboard") : "/owner-dashboard";
  const go = (k: "done" | "error", msg: string) => redirect(`${back}?${k}=${encodeURIComponent(msg)}`);
  const institutionId = String(fd.get("institutionId") ?? "").trim();
  if (!institutionId || !ID.test(institutionId)) return go("error", "That college doesn't look right.");
  const token = await getAccessToken({ refresh: true });
  if (!token) redirect(`/login?next=${encodeURIComponent(back)}`);
  try {
    const current = await backendFetch<Record<string, unknown>[]>("autofill", `/admin/colleges/${enc(institutionId)}/placements`, { token });
    const next = [
      ...(Array.isArray(current) ? current : []).map((p) => ({
        courseId: p.courseId ?? null,
        academicYear: p.academicYear ?? null,
        studentsPlaced: p.studentsPlaced ?? null,
        medianSalaryPaise: p.medianSalaryPaise ?? null,
        highestSalaryPaise: p.highestSalaryPaise ?? null,
        sourceUrl: p.sourceUrl ?? null,
        verified: p.verified === true,
      })),
      {
        courseId: String(fd.get("courseId") ?? "").trim() || null,
        academicYear: String(fd.get("academicYear") ?? "").trim() || null,
        studentsPlaced: String(fd.get("studentsPlaced") ?? "").trim() ? Number(fd.get("studentsPlaced")) : null,
        medianSalaryPaise: String(fd.get("medianSalaryRupees") ?? "").trim() ? Math.round(Number(fd.get("medianSalaryRupees")) * 100) : null,
        highestSalaryPaise: String(fd.get("highestSalaryRupees") ?? "").trim() ? Math.round(Number(fd.get("highestSalaryRupees")) * 100) : null,
        sourceUrl: String(fd.get("sourceUrl") ?? "").trim() || null,
        verified: String(fd.get("verified") ?? "") === "on",
      },
    ];
    await backendFetch("autofill", `/admin/colleges/${enc(institutionId)}/placements`, { method: "PUT", body: { placements: next }, token });
    revalidatePath(back);
    return go("done", "Placement row saved.");
  } catch (e) {
    return go("error", e instanceof ApiError ? e.message : "The service couldn't be reached.");
  }
}
