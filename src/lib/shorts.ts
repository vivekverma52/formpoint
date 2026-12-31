/**
 * The "Shorts" feed: real college-uploaded REEL videos, ranked by a reverse-engineered-Reels-
 * style score (GET /shorts/recommended, autofill-service, public/no-auth). No approval gate
 * sits between a college admin uploading a video and it appearing here -- the backend only
 * requires the institution itself to be PUBLISHED, so "uploaded successfully" already means
 * "public" today; this file only adds the frontend that was missing.
 */
import "server-only";
import { cache } from "react";
import { backendFetch } from "./backend/services";
import type { RecommendedShortsPage } from "./shorts-shared";

export * from "./shorts-shared";

/** @param streamCodes real ref.stream codes (e.g. "ENGINEERING"), comma-joined -- empty/omitted for a pure engagement+recency feed (what an anonymous or no-interest-yet visitor sees). */
export const getRecommendedShorts = cache(async (streamCodes: string[], limit = 10, offset = 0): Promise<RecommendedShortsPage> => {
  try {
    const sp = new URLSearchParams();
    if (streamCodes.length > 0) sp.set("streamCodes", streamCodes.join(","));
    sp.set("limit", String(limit));
    sp.set("offset", String(offset));
    const page = await backendFetch<RecommendedShortsPage>("autofill", `/shorts/recommended?${sp}`, { cache: "no-store" });
    return { items: Array.isArray(page?.items) ? page.items : [], totalCount: page?.totalCount ?? 0 };
  } catch {
    return { items: [], totalCount: 0 };
  }
});
