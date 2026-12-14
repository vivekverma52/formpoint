/** auth-service account reads, cached per request so the signed-in shell and the account page share one call. */
import "server-only";
import { cache } from "react";
import { backendFetch } from "./backend/services";
import type { AccountMe } from "./backend/types";

/** GET /account/me. Rejects when the service is down (callers decide how to fall back). */
export const getMe = cache((token: string) => backendFetch<AccountMe>("auth", "/account/me", { token }));
