"use client";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { isUntracked, visitorId } from "@/lib/visitor";

const UTM = ["source", "medium", "campaign", "term", "content"] as const;

/**
 * One anonymous page view per public page: POST /visitors/events (autofill-service, public; the server drops
 * views over its rate limit). Sends the path only, never the query string, which can hold tokens or searches;
 * UTM tags are read from the landing URL. Skips signed-in areas and browsers with Do Not Track / GPC on.
 *
 * ASSUMED BODY: { anonymousId, eventType, path, referrer, utm } (the LLD's proposed request; the field list
 * isn't in the Microservices Reference). Spring ignores fields it doesn't know, so extras are safe.
 */
export function VisitorTracker() {
  const pathname = usePathname();
  const first = useRef(true);

  useEffect(() => {
    if (!pathname || isUntracked(pathname)) return;
    const anonymousId = visitorId();
    if (!anonymousId) return;

    const landing = first.current;
    first.current = false;
    const params = new URLSearchParams(window.location.search);
    const utm = landing ? Object.fromEntries(UTM.flatMap((k) => { const v = params.get(`utm_${k}`); return v ? [[k, v.slice(0, 100)]] : []; })) : {};
    let referrer: string | null = null;
    if (landing && document.referrer) {
      try { const r = new URL(document.referrer); if (r.origin !== window.location.origin) referrer = r.origin; } catch { /* ignore */ }
    }

    fetch("/api/visitors/events", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ anonymousId, eventType: "PAGE_VIEW", path: pathname, referrer, utm: Object.keys(utm).length ? utm : null }),
      keepalive: true,
    }).catch(() => undefined);
  }, [pathname]);

  return null;
}
