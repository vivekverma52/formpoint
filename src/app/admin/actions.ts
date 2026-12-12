"use server";
/**
 * One server action for every admin mutation. The form names an operation from a fixed allow-list (never a raw
 * path), so the console can only ever call the documented admin endpoints. Result is shown via ?done= / ?error=.
 */
import { revalidatePath, revalidateTag } from "next/cache";
import { redirect } from "next/navigation";
import { ApiError, backendFetch, type Service } from "@/lib/backend/services";
import { getAccessToken } from "@/lib/backend/session";
import { ASSIGNABLE_ROLES } from "@/lib/admin";
import {
  checkContract, checkRanking, checkScholarship, checkTemplate, contractBody, rankingBody, scholarshipBody, templateBody, type Row,
} from "./fields";

type Get = (k: string) => string;
type Op = {
  service: Service;
  needs: string[];
  path: (f: Get) => string;
  /** May be async: an edit reads the stored row first so a full-replace PUT keeps fields the form doesn't show. */
  body?: (f: Get, token: string) => unknown;
  method?: "POST" | "PUT" | "DELETE";
  done: string | ((res: unknown) => string);
  /** Extra input checks for this op; a message rejects the form before anything is sent. */
  check?: (f: Get) => string | null;
  /** Public caches this change makes stale. */
  tags?: (f: Get) => string[];
  /** Where to land afterwards when the form's own page no longer fits (e.g. after a delete). */
  then?: string;
};
const enc = encodeURIComponent;
const ID = /^[A-Za-z0-9_-]{1,64}$/;

/** The first count-like number in a response, e.g. { imported: 12 } → 12. */
const countIn = (res: unknown, keys: string[]) => {
  if (!res || typeof res !== "object") return null;
  for (const k of keys) { const v = (res as Row)[k]; if (typeof v === "number") return v; }
  return null;
};

/** The stored scholarship, so an edit can send it back whole (there's no GET /admin/scholarships/{id}). */
async function storedScholarship(id: string, token: string): Promise<Row> {
  try {
    const raw = await backendFetch<unknown>("autofill", "/admin/scholarships", { token });
    const rows = Array.isArray(raw) ? raw : raw && typeof raw === "object" ? ((raw as Row).items ?? (raw as Row).content) : null;
    const hit = Array.isArray(rows) ? rows.find((r) => r && typeof r === "object" && String((r as Row).id ?? (r as Row).scholarshipId) === id) : null;
    return hit ? (hit as Row) : { id };
  } catch {
    return { id };
  }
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
  "reward.review": {
    service: "payment", needs: ["id", "status"], done: "Reward claim reviewed.",
    path: (f) => `/admin/reward-claims/${enc(f("id"))}/review?status=${enc(f("status"))}${f("status") === "APPROVED" ? `&points=${enc(f("points"))}` : ""}`,
  },
  "notice.scrape": {
    service: "autofill", needs: [], path: () => "/admin/notices/scrape-now",
    done: (res) => `Notice scrape finished.${countIn(res, ["newNotices"]) !== null ? ` ${countIn(res, ["newNotices"])} new.` : ""}`,
  },

  // Colleges. Approve publishes a self-registered college; both are OPS/SUPER_ADMIN only.
  "college.approve": {
    service: "autofill", needs: ["id"], path: (f) => `/admin/colleges/${enc(f("id"))}/approve`, done: "College approved and published.",
    tags: (f) => ["directory", `directory:${f("id")}`],
  },
  "college.reject": {
    service: "autofill", needs: ["id", "reason"], done: "Registration rejected.",
    path: (f) => `/admin/colleges/${enc(f("id"))}/reject?reason=${enc(f("reason"))}`,
    check: (f) => (f("reason").length > 500 ? "Keep the reason under 500 characters." : null),
    tags: (f) => ["directory", `directory:${f("id")}`],
  },
  "college.addRanking": {
    service: "autofill", needs: ["id", "agency", "year"], path: (f) => `/admin/colleges/${enc(f("id"))}/rankings`, done: "Ranking saved.",
    body: rankingBody, check: checkRanking, tags: (f) => [`directory:${f("id")}`],
  },
  "college.addContract": {
    service: "autofill", needs: ["id", "commissionModel", "earnEvent", "commissionValue", "validFrom"], path: (f) => `/colleges/${enc(f("id"))}/contracts`,
    done: "Contract added.", body: contractBody, check: checkContract,
  },

  // Scholarships (platform-wide catalog). Every change refreshes the public /scholarships page.
  "scholarship.create": {
    service: "autofill", needs: ["name", "level"], path: () => "/admin/scholarships", done: "Scholarship added.",
    body: (f) => scholarshipBody(f), check: checkScholarship, tags: () => ["scholarships"], then: "/admin/scholarships",
  },
  "scholarship.update": {
    service: "autofill", needs: ["id", "name", "level"], method: "PUT", path: (f) => `/admin/scholarships/${enc(f("id"))}`, done: "Scholarship saved.",
    body: async (f, token) => scholarshipBody(f, await storedScholarship(f("id"), token)), check: checkScholarship, tags: () => ["scholarships"],
  },
  "scholarship.delete": {
    service: "autofill", needs: ["id"], method: "DELETE", path: (f) => `/admin/scholarships/${enc(f("id"))}`, done: "Scholarship deleted.",
    check: (f) => (f("confirm") === "yes" ? null : "Tick the box to confirm the delete."), tags: () => ["scholarships"], then: "/admin/scholarships",
  },
  "scholarship.import": {
    service: "autofill", needs: [], path: () => "/admin/scholarships/import", tags: () => ["scholarships"],
    done: (res) => {
      const n = countIn(res, ["imported", "promoted", "merged", "inserted", "count"]);
      return n === null ? "Pending rows promoted to the catalog." : `${n} row${n === 1 ? "" : "s"} promoted to the catalog.`;
    },
  },

  // Notification templates: create always makes a new DRAFT version; only APPROVED ones are ever sent.
  "template.create": {
    service: "notification", needs: ["code", "channel", "language", "category", "body"], path: () => "/admin/notifications/templates",
    done: "Draft template saved. Approve it to start using it.", body: templateBody, check: checkTemplate, then: "/admin/notifications",
  },
  "template.approve": {
    service: "notification", needs: ["id"], path: (f) => `/admin/notifications/templates/${enc(f("id"))}/approve`,
    done: "Template approved. New sends will use it.",
  },
};

const STATUS_VALUES: Record<string, string[]> = {
  "notice.review": ["APPLIED", "IGNORED"],
  "reward.review": ["APPROVED", "REJECTED"],
  // Not enumerated in the API doc: our assumption, confirm with the backend team.
  "claim.review": ["APPROVED", "REJECTED"],
  "disclosure.review": ["APPROVED", "REJECTED"],
};

export async function adminAction(fd: FormData): Promise<void> {
  const raw = String(fd.get("back") ?? "/admin");
  const back = raw.startsWith("/admin") ? (raw.split("?")[0] ?? "/admin") : "/admin";
  const go = (k: "done" | "error", msg: string) => redirect(`${back}?${k}=${encodeURIComponent(msg)}`);
  const f = (k: string) => String(fd.get(k) ?? "").trim();

  const name = f("op");
  const op = OPS[name];
  if (!op) return go("error", "Unknown action.");
  if (op.needs.some((k) => !f(k))) return go("error", "Please fill in the required fields.");
  for (const k of ["id", "parentUserId", "studentUserId"]) if (f(k) && !ID.test(f(k))) return go("error", "That ID doesn't look right.");
  if (name.startsWith("account.") && f("role") && !ASSIGNABLE_ROLES.includes(f("role"))) return go("error", "Unknown role.");
  if (STATUS_VALUES[name] && !STATUS_VALUES[name].includes(f("status"))) return go("error", "Unknown status.");
  if (name === "reward.review" && f("status") === "APPROVED" && !/^[1-9]\d{0,6}$/.test(f("points"))) return go("error", "Enter how many points to award.");
  const problem = op.check?.(f);
  if (problem) return go("error", problem);

  const token = await getAccessToken({ refresh: true });
  if (!token) redirect(`/login?next=${encodeURIComponent(back)}`);

  let result: { k: "done" | "error"; msg: string };
  try {
    const body = op.body ? await op.body(f, token!) : undefined;
    const res = await backendFetch<unknown>(op.service, op.path(f), { method: op.method ?? "POST", body, token });
    result = { k: "done", msg: typeof op.done === "function" ? op.done(res) : op.done };
  } catch (e) {
    result = { k: "error", msg: e instanceof ApiError ? (e.status === 403 ? "You don't have permission to do that." : e.message) : "The service couldn't be reached." };
  }
  revalidatePath(back);
  if (result.k === "done") {
    for (const tag of op.tags?.(f) ?? []) revalidateTag(tag);
    if (op.then) redirect(`${op.then}?done=${encodeURIComponent(result.msg)}`);
  }
  return go(result.k, result.msg);
}
