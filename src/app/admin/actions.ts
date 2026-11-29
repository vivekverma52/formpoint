"use server";
/**
 * One server action for every admin mutation. The form names an operation from a fixed allow-list (never a raw
 * path), so the console can only ever call the documented admin endpoints. Result is shown via ?done= / ?error=.
 */
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { ApiError, backendFetch, type Service } from "@/lib/backend/services";
import { getAccessToken } from "@/lib/backend/session";
import { ASSIGNABLE_ROLES } from "@/lib/admin";

type Op = { service: Service; path: (f: (k: string) => string) => string; body?: (f: (k: string) => string) => unknown; method?: "POST" | "DELETE"; done: string; needs: string[] };
const enc = encodeURIComponent;
const ID = /^[A-Za-z0-9-]{1,64}$/;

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
  "notice.scrape": { service: "autofill", needs: [], path: () => "/admin/notices/scrape-now", done: "Notice scrape finished." },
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
  if (name === "reward.review" && f("status") === "APPROVED" && !/^[1-9]d{0,6}$/.test(f("points"))) return go("error", "Enter how many points to award.");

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
