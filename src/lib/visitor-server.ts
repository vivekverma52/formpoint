import "server-only";
import { cookies } from "next/headers";
import { after } from "next/server";
import { backendFetch } from "./backend/services";
import { UUID_RE, VISITOR_COOKIE } from "./visitor";

/**
 * After a sign-in or sign-up: POST /visitors/link ties this browser's pre-signup page views to the student.
 * Runs after the response is sent and never fails the sign-in. Call from actions and route handlers only.
 */
export async function linkVisitor(token: string) {
  const anonymousId = (await cookies()).get(VISITOR_COOKIE)?.value;
  if (!anonymousId || !UUID_RE.test(anonymousId)) return;
  after(() => backendFetch("autofill", "/visitors/link", { token, body: { anonymousId } }).catch(() => undefined));
}
