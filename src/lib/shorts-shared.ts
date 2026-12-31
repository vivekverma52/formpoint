/** Types and pure helpers shared between the server loader (shorts.ts) and the client feed component -- no "server-only" import here, so a client component can import this safely (see rankings-shared.ts for the same split, same reason). */
export interface RecommendedShort {
  mediaId: string;
  institutionId: string;
  institutionName: string;
  institutionSlug: string;
  /** Real, resolved playback URL -- an uploaded file's own /file endpoint, or the college's external video URL directly if it embedded one with no upload at all. Never constructed client-side: the two cases need different URLs and only the backend knows which this row is. */
  videoUrl: string;
  streamTags: string[];
  durationSeconds: number | null;
  viewCount: number;
  likeCount: number;
  createdAt: string;
}

export interface RecommendedShortsPage {
  items: RecommendedShort[];
  totalCount: number;
}

/**
 * Resolves `videoUrl` to something playable in the browser: the backend's own relative
 * `/colleges/{id}/media/{mediaId}/file` convention has to go through the same-origin `/api/**`
 * proxy (there's no such route on this Next.js app itself), while an already-absolute external
 * URL (an embedded video, no upload at all) plays directly -- prefixing that with `/api` would
 * break it outright.
 */
export function playableShortUrl(s: Pick<RecommendedShort, "videoUrl">) {
  return s.videoUrl.startsWith("/") ? `/api${s.videoUrl}` : s.videoUrl;
}
