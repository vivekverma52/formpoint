import Image from "next/image";
import { cx } from "@/lib/cx";
import type { Stream } from "@/lib/types";
import s from "./Monogram.module.css";

/**
 * College logo box. With `logo` it shows the official logo on a white tile; otherwise a monogram
 * of the short name (pass `stream` for the coloured app-icon look). Same box either way, so layout doesn't shift.
 */
const PX = { xs: 30, sm: 40, md: 52, xl: 84 } as const;

export function Monogram({ text, size = "md", stream, logo }: { text: string; size?: "xs" | "sm" | "md" | "xl"; stream?: Stream; logo?: string | undefined }) {
  if (logo) {
    return (
      <span className={cx(s.mono, s[size], s.logo)} aria-hidden>
        <Image src={logo} alt="" width={PX[size] * 2} height={PX[size] * 2} />
      </span>
    );
  }
  return <span className={cx(s.mono, s[size])} data-stream={stream?.toLowerCase()} aria-hidden>{text.slice(0, 6)}</span>;
}
