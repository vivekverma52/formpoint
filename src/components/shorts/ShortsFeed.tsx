"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/ui";
import { STREAMS } from "@/lib/data/sample";
import { playableShortUrl, type RecommendedShort } from "@/lib/shorts-shared";
import s from "./ShortsFeed.module.css";

/**
 * One vertical-scroll, one-video-at-a-time feed -- the same "reverse-engineered Reels" shape as
 * the ask: relevance (stream match) + engagement (views/likes) + recency, computed entirely by
 * the backend (`GET /shorts/recommended`); this component only plays what it's given, tracks a
 * real view once per video actually watched, and lets a signed-in student like/unlike.
 *
 * Personalization signal today is the stream filter chips below, not an inferred profile/search
 * history -- there's no real "this student applied to Engineering courses" or search-history
 * data wired up anywhere yet to infer that from. Picking "Engineering" here calls the exact same
 * backend ranking a true profile-based signal would, so the mechanism this was asked for
 * (stream-relevant videos ranked above generic ones) is real; only the *source* of the stream
 * code is a manual choice for now rather than an inferred one.
 */
export function ShortsFeed({
  initialItems, initialStream, initialTotal,
}: { initialItems: RecommendedShort[]; initialStream: string | null; initialTotal: number }) {
  const router = useRouter();
  const [items, setItems] = useState(initialItems);
  const [stream, setStream] = useState<string | null>(initialStream);
  const [total, setTotal] = useState(initialTotal);
  const [active, setActive] = useState(0);
  const [likes, setLikes] = useState<Record<string, { liked: boolean; count: number }>>({});
  const [loadingMore, setLoadingMore] = useState(false);
  // Starts muted: browsers block autoplay-with-sound unless it's either muted or triggered by a
  // real click, and this feed autoplays the active video programmatically as you scroll, not on
  // click -- unmuted, Chrome silently keeps it muted anyway rather than erroring, which is
  // exactly the "video plays, no audio, nothing looks wrong" symptom this fixes. Once the user
  // taps unmute once (a real click), that satisfies the browser's gesture requirement for the
  // rest of the session, so every subsequent video in the feed can autoplay with sound too.
  const [muted, setMuted] = useState(true);
  const containerRef = useRef<HTMLDivElement>(null);
  const viewedRef = useRef<Set<string>>(new Set());
  const videoRefs = useRef<Record<string, HTMLVideoElement | null>>({});

  // Remember the chosen stream (Instagram-style "interest" filter) so coming back keeps it.
  useEffect(() => {
    if (stream) window.localStorage.setItem("shorts:stream", stream);
    else window.localStorage.removeItem("shorts:stream");
  }, [stream]);

  const switchStream = (code: string | null) => {
    setStream(code);
    setItems([]);
    setActive(0);
    const qs = code ? `?stream=${code}` : "";
    router.push(`/shorts${qs}`);
    fetch(`/api/shorts/recommended?${code ? `streamCodes=${code}&` : ""}limit=10&offset=0`)
      .then((r) => (r.ok ? r.json() : { items: [], totalCount: 0 }))
      .then((p) => { setItems(p.items ?? []); setTotal(p.totalCount ?? 0); });
  };

  const loadMore = async () => {
    if (loadingMore || items.length >= total) return;
    setLoadingMore(true);
    const sp = new URLSearchParams({ limit: "10", offset: String(items.length) });
    if (stream) sp.set("streamCodes", stream);
    const r = await fetch(`/api/shorts/recommended?${sp}`);
    const page = r.ok ? await r.json() : { items: [] };
    setItems((cur) => [...cur, ...(page.items ?? [])]);
    setLoadingMore(false);
  };

  // React's JSX `muted` prop only actually sets the video element's muted STATE on first mount
  // -- a later re-render with a different `muted` value does not reliably update the live DOM
  // property (a long-documented React/video-element quirk), so clicking unmute updated React
  // state and the button's icon, but the element itself often stayed muted underneath. Setting
  // `el.muted` imperatively on every video, every time the preference changes, is what actually
  // controls real audio output.
  useEffect(() => {
    Object.values(videoRefs.current).forEach((el) => { if (el) el.muted = muted; });
  }, [muted, items]);

  // Play the active video, pause the rest; fire a real view once per video, 2s into playback
  // (not on mere scroll-past, so a quick flick through doesn't inflate view counts).
  useEffect(() => {
    const current = items[active];
    Object.entries(videoRefs.current).forEach(([id, el]) => {
      if (!el) return;
      if (current && id === current.mediaId) { el.currentTime = 0; el.muted = muted; void el.play().catch(() => {}); }
      else el.pause();
    });
    if (!current) return;
    const t = window.setTimeout(() => {
      if (viewedRef.current.has(current.mediaId)) return;
      viewedRef.current.add(current.mediaId);
      fetch(`/api/colleges/${current.institutionId}/media/${current.mediaId}/view`, { method: "POST" }).catch(() => {});
    }, 2000);
    return () => window.clearTimeout(t);
  }, [active, items]);

  useEffect(() => {
    if (active >= items.length - 3) loadMore();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, items.length]);

  const onScroll = () => {
    const el = containerRef.current;
    if (!el) return;
    const i = Math.round(el.scrollTop / el.clientHeight);
    if (i !== active) setActive(i);
  };

  const toggleLike = async (x: RecommendedShort) => {
    const cur = likes[x.mediaId] ?? { liked: false, count: x.likeCount };
    const method = cur.liked ? "DELETE" : "POST";
    const r = await fetch(`/api/colleges/${x.institutionId}/media/${x.mediaId}/like`, { method });
    if (r.status === 401 || r.status === 403) {
      router.push(`/login?next=${encodeURIComponent("/shorts")}`);
      return;
    }
    if (!r.ok) return;
    const body = await r.json();
    setLikes((m) => ({ ...m, [x.mediaId]: { liked: body.liked, count: body.likeCount } }));
  };

  return (
    <div className={s.page}>
      <nav className={s.streams} aria-label="Filter by stream">
        <button type="button" className={stream === null ? s.on : undefined} onClick={() => switchStream(null)}>For you</button>
        {STREAMS.map((st) => (
          <button key={st.key} type="button" className={stream === st.key.toUpperCase() ? s.on : undefined}
            onClick={() => switchStream(st.key.toUpperCase())}>{st.label}</button>
        ))}
      </nav>

      {items.length === 0 ? (
        <div className={s.empty}>
          <p className="mute">No videos yet{stream ? ` for ${stream.toLowerCase()}` : ""}. Colleges haven&apos;t uploaded any reels here.</p>
        </div>
      ) : (
        <div className={s.feed} ref={containerRef} onScroll={onScroll}>
          {items.map((x, i) => {
            const like = likes[x.mediaId] ?? { liked: false, count: x.likeCount };
            return (
              <section key={x.mediaId} className={s.item}>
                <video
                  ref={(el) => { videoRefs.current[x.mediaId] = el; }}
                  src={playableShortUrl(x)}
                  className={s.video}
                  playsInline
                  loop
                  muted={muted}
                  controls={false}
                  preload={Math.abs(i - active) <= 1 ? "auto" : "none"}
                  onClick={() => setMuted((m) => !m)}
                />
                <div className={s.overlay}>
                  <Link href={`/college/${x.institutionSlug}`} className={s.college}>{x.institutionName}</Link>
                  {x.streamTags.length > 0 && <span className={s.tags}>{x.streamTags.join(" · ")}</span>}
                </div>
                <div className={s.actions}>
                  <button type="button" onClick={() => toggleLike(x)} aria-pressed={like.liked} className={like.liked ? s.liked : undefined}>
                    <Icon name="heart" />
                    <span>{like.count}</span>
                  </button>
                  <span className={s.views}><Icon name="play" />{x.viewCount}</span>
                  <button type="button" onClick={() => setMuted((m) => !m)} aria-label={muted ? "Unmute" : "Mute"}>
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                      <path d="M11 5 6 9H2v6h4l5 4V5Z" />
                      {muted
                        ? <path d="m23 9-6 6M17 9l6 6" />
                        : <path d="M15.54 8.46a5 5 0 0 1 0 7.07M19.07 4.93a10 10 0 0 1 0 14.14" />}
                    </svg>
                  </button>
                  <Link href={`/college/${x.institutionSlug}`} className={s.visit}>Visit college</Link>
                </div>
              </section>
            );
          })}
          {loadingMore && <p className={s.loading}>Loading more…</p>}
        </div>
      )}
    </div>
  );
}
