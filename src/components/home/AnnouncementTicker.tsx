import type { ReactNode } from "react";
import s from "./AnnouncementTicker.module.css";

/** Scrolling announcement: right to left, on a loop, pauses on hover. */
export function AnnouncementTicker({ children }: { children: ReactNode }) {
  return (
    <div className={s.strip}>
      <div className={s.track}>{children}</div>
    </div>
  );
}
