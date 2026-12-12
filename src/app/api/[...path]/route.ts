/**
 * Same-origin proxy: the browser calls /api/<backend path>, this forwards to the owning service
 * (lib/backend/services.ts) with the access token from the httpOnly cookie as a Bearer header.
 *
 * - One automatic retry after a 401: refresh the session, then resend.
 * - Never proxies /internal/** (network-isolated by design), the Razorpay webhook (Razorpay calls payment-service
 *   directly) or the endpoints that issue tokens: those go through /api/session/* and server actions, which keep
 *   tokens in cookies.
 */
import { NextResponse, type NextRequest } from "next/server";
import { baseUrl, serviceFor } from "@/lib/backend/services";
import { clearSession, getAccessToken, getRefreshToken, saveSession } from "@/lib/backend/session";
import { refreshTokens } from "@/lib/backend/session-core";

export const dynamic = "force-dynamic";

const BLOCKED = [
  /^\/internal(\/|$)/,
  /^\/payments\/webhook(\/|$)/,
  /^\/auth\/(login|register|refresh|logout)$/,
  /^\/auth\/google\/(login|callback)$/,
];
/** Response headers worth passing back (files need type + disposition). */
const PASS_HEADERS = ["content-type", "content-disposition", "content-length", "cache-control", "etag", "last-modified"];

async function proxy(req: NextRequest, ctx: { params: Promise<{ path: string[] }> }) {
  const { path: parts } = await ctx.params;
  const path = `/${parts.map(encodeURIComponent).join("/")}`;
  if (BLOCKED.some((re) => re.test(path))) return NextResponse.json({ message: "Not found" }, { status: 404 });

  const service = serviceFor(path);
  const base = baseUrl(service);
  if (!base) return NextResponse.json({ message: `The ${service} service isn't available yet.` }, { status: 503 });

  // Buffer the body once so it can be resent after a refresh (uploads are a few MB at most).
  const body = req.method === "GET" || req.method === "HEAD" ? undefined : await req.arrayBuffer();
  const send = (token: string | null) =>
    fetch(`${base}${path}${req.nextUrl.search}`, {
      method: req.method,
      headers: {
        accept: req.headers.get("accept") ?? "application/json",
        ...(req.headers.get("content-type") ? { "content-type": req.headers.get("content-type")! } : {}),
        ...(token ? { authorization: `Bearer ${token}` } : {}),
      },
      body,
      cache: "no-store",
      redirect: "manual",
      signal: AbortSignal.timeout(30_000),
    });

  let res: Response;
  try {
    res = await send(await getAccessToken({ refresh: true }));
    if (res.status === 401) {
      const rt = await getRefreshToken();
      const next = rt ? await refreshTokens(rt) : null;
      if (next) { await saveSession(next); res = await send(next.access_token); }
      else if (rt) await clearSession();
    }
  } catch {
    return NextResponse.json({ message: "The service didn't respond. Please try again." }, { status: 502 });
  }

  const headers = new Headers();
  for (const h of PASS_HEADERS) { const v = res.headers.get(h); if (v) headers.set(h, v); }
  return new NextResponse(res.status === 204 ? null : res.body, { status: res.status, headers });
}

export { proxy as GET, proxy as POST, proxy as PUT, proxy as PATCH, proxy as DELETE };
