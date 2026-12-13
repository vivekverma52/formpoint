/**
 * Backend service map (see the Microservices Reference). Server-only: base URLs never reach the browser.
 *
<<<<<<< HEAD
 *   auth-service          accounts, JWTs, roles, parent links, Google OAuth, password reset, account admin
 *   autofill-service      profile, exams, ref data, college directory + onboarding, scholarships, visitors, admin queues
 *   document-service      uploads, resized variants, document specs
 *   payment-service       applications, coupons, wallet, checkout, reward claims, a college's applicants
 *   notification-service  in-app inbox, preferences, admin templates and delivery log
=======
 *   auth-service      accounts, JWTs, roles, parent links, Google OAuth, password reset
 *   autofill-service  profile, exam catalog, portal mappings, fill sessions, college directory, admin queues
 *   document-service  uploads and resized variants
 *   payment-service   applications, coupons, wallet, checkout, reward claims, applicants-per-college
 *   notification-service  in-app inbox, admin templates + delivery log
>>>>>>> 3029c3b7f3a9d37ea824f5ae11a014ce0ab35d0b
 */
import "server-only";

export type Service = "auth" | "autofill" | "document" | "payment" | "notification";

const ENV: Record<Service, string> = {
  auth: "AUTH_API_URL",
  autofill: "AUTOFILL_API_URL",
  document: "DOCUMENT_API_URL",
  payment: "PAYMENT_API_URL",
  notification: "NOTIFICATION_API_URL",
};

/** Base URL for a service, or null when it isn't configured. */
export function baseUrl(service: Service): string | null {
  const v = process.env[ENV[service]];
  return v ? v.replace(/\/+$/, "") : null;
}

/** Whole path segments, so "/documents" doesn't also match "/documentsX". */
const seg = (prefix: string) => new RegExp(`^${prefix.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(/|$)`);

/** Path → owning service, first match wins. Anything unmatched belongs to autofill-service. */
const ROUTES: [match: RegExp, service: Service][] = [
  [seg("/auth"), "auth"],
  [seg("/account"), "auth"],
  [seg("/.well-known"), "auth"],
  [seg("/admin/accounts"), "auth"],
  [seg("/admin/deletion-requests"), "auth"],
  [seg("/admin/parent-links"), "auth"],
  [seg("/documents"), "document"],
  [seg("/document-specs"), "document"],
  [seg("/admin/documents"), "document"],
  [seg("/applications"), "payment"],
  [seg("/reward-claims"), "payment"],
  [seg("/admin/reward-claims"), "payment"],
  [seg("/wallet"), "payment"],
  [seg("/payments"), "payment"],
  // A college's applicants come from payment-service; every other /colleges/** path is autofill's.
  [/^\/colleges\/[^/]+\/applicants$/, "payment"],
  [seg("/notifications"), "notification"],
  [seg("/admin/notifications"), "notification"],
];

/** /colleges/{id}/applicants is the one path owned by payment-service under an otherwise-autofill prefix (see ApplicationController) — a plain prefix table can't express that, so it's checked before the generic rules. */
const APPLICANTS_PATH = /^\/colleges\/[^/]+\/applicants(\?.*)?$/;

export function serviceFor(path: string): Service {
<<<<<<< HEAD
  return ROUTES.find(([re]) => re.test(path))?.[1] ?? "autofill";
=======
  if (APPLICANTS_PATH.test(path)) return "payment";
  return ROUTES.find(([prefix]) => path === prefix || path.startsWith(prefix))?.[1] ?? "autofill";
>>>>>>> 3029c3b7f3a9d37ea824f5ae11a014ce0ab35d0b
}

/** Error with the backend's HTTP status and a user-safe message. */
export class ApiError extends Error {
  constructor(public status: number, message: string, public body?: unknown) {
    super(message);
  }
}

/** Best-effort message from a backend error body ({ message } per the LLD), else a generic one. */
export async function errorMessage(res: Response): Promise<{ message: string; body: unknown }> {
  const body = await res.json().catch(() => null);
  const msg = body && typeof body === "object" && "message" in body && typeof (body as { message: unknown }).message === "string"
    ? (body as { message: string }).message
    : `Request failed (${res.status})`;
  return { message: msg, body };
}

/**
 * JSON call to a backend service from the server (route handlers, server actions, server components).
 * Throws ApiError on non-2xx; returns null for 204 or an empty body.
 */
export async function backendFetch<T>(service: Service, path: string, init: {
  method?: string;
  body?: unknown;
  token?: string | null;
  cache?: RequestCache;
  next?: { revalidate?: number; tags?: string[] };
} = {}): Promise<T> {
  const base = baseUrl(service);
  if (!base) throw new ApiError(503, `${service} service is not configured`);
  const res = await fetch(`${base}${path}`, {
    method: init.method ?? (init.body === undefined ? "GET" : "POST"),
    headers: {
      accept: "application/json",
      ...(init.body !== undefined ? { "content-type": "application/json" } : {}),
      ...(init.token ? { authorization: `Bearer ${init.token}` } : {}),
    },
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
    cache: init.cache ?? (init.token ? "no-store" : undefined),
    next: init.next,
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) {
    const { message, body } = await errorMessage(res);
    throw new ApiError(res.status, message, body);
  }
  const text = await res.text();
  return (text ? JSON.parse(text) : null) as T;
}

/**
 * Multipart call (file upload) to a backend service — college media upload is the first caller.
 * Never sets content-type by hand: fetch derives the correct multipart boundary from a FormData body on its own;
 * setting it manually is a classic way to silently break the upload. Same error/timeout shape as backendFetch,
 * just a longer timeout since a real file transfer is slower than a JSON call.
 */
export async function backendUpload<T>(service: Service, path: string, form: FormData, token: string | null): Promise<T> {
  const base = baseUrl(service);
  if (!base) throw new ApiError(503, `${service} service is not configured`);
  const res = await fetch(`${base}${path}`, {
    method: "POST",
    headers: { accept: "application/json", ...(token ? { authorization: `Bearer ${token}` } : {}) },
    body: form,
    cache: "no-store",
    signal: AbortSignal.timeout(30_000),
  });
  if (!res.ok) {
    const { message, body } = await errorMessage(res);
    throw new ApiError(res.status, message, body);
  }
  const text = await res.text();
  return (text ? JSON.parse(text) : null) as T;
}
