import { ImageResponse } from "next/og";
import { SITE } from "@/lib/site";

/**
 * The share card for every page (1200×630, the size Facebook, LinkedIn, WhatsApp and X all accept).
 * Pages point at it through OG_BASE in lib/site.ts. Static: rendered once at build time.
 */
export const alt = `${SITE.name}: ${SITE.tagline}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const INK = "#111827";
const BLUE = "#2563eb";

// The same mark as app/icon.svg, in its light-theme colours.
const MARK = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><path fill="${INK}" fill-rule="evenodd" d="M6.5 3H17a8.5 8.5 0 0 1 0 17h-6v7a2 2 0 0 1-2 2H6.5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Zm4.5 6v5.5h5.5a2.75 2.75 0 0 0 0-5.5Z"/><rect fill="${BLUE}" x="9" y="9.75" width="7" height="4" rx="2"/><circle fill="${BLUE}" cx="24.5" cy="26" r="3.5"/></svg>`;

const POINTS = ["38,000+ colleges", "Cutoff predictor", "Exam form dates", "One-form applications"];

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 80, background: "#f7f7f8", color: INK }}>
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          {/* eslint-disable-next-line @next/next/no-img-element -- rendered by Satori, not the browser */}
          <img src={`data:image/svg+xml,${encodeURIComponent(MARK)}`} width={72} height={72} alt="" />
          <div style={{ fontSize: 48, fontWeight: 700, letterSpacing: -1 }}>{SITE.name}</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          <div style={{ fontSize: 72, fontWeight: 700, lineHeight: 1.08, letterSpacing: -2, maxWidth: 980 }}>{SITE.tagline}</div>
          <div style={{ fontSize: 30, color: "#4b5563" }}>Fees, placements, cutoffs and rankings for Indian colleges, side by side.</div>
        </div>
        <div style={{ display: "flex", alignItems: "flex-start", gap: 14 }}>
          {POINTS.map((p) => (
            <div key={p} style={{ display: "flex", alignItems: "center", flexShrink: 0, whiteSpace: "nowrap", fontSize: 24, padding: "10px 22px", borderRadius: 999, background: "#ffffff", border: "2px solid #e5e7eb" }}>{p}</div>
          ))}
        </div>
        <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 12, background: BLUE, display: "flex" }} />
      </div>
    ),
    size,
  );
}
