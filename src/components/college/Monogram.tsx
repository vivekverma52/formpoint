import { cx } from "@/lib/cx";
import type { Stream } from "@/lib/types";
import s from "./Monogram.module.css";

/**
 * Placeholder logo built from the short name. Swap for <Image src={logoUrl}/> when
 * logos are licensed; keep the same box so layout doesn't shift.
 * Pass `stream` for the coloured app-icon look (stream colour, white letters).
 */
export function Monogram({ text, size = "md", stream }: { text: string; size?: "xs" | "sm" | "md" | "xl"; stream?: Stream }) {
  return <span className={cx(s.mono, s[size])} data-stream={stream?.toLowerCase()} aria-hidden>{text.slice(0, 6)}</span>;
}
