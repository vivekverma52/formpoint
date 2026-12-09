"use client";

import { useEffect, type CSSProperties, type ReactNode } from "react";
import { IconButton } from "@/components/ui";
import s from "./drawer.module.css";

export interface RightDrawerProps {
  open: boolean;
  onClose: () => void;
  title: string;
  eyebrow?: string;
  description?: ReactNode;
  children: ReactNode;
  /** Drawer width in px (default 440). */
  width?: number;
}

/** Shared right-side form drawer for the owner console. */
export function RightDrawer({
  open,
  onClose,
  title,
  eyebrow,
  description,
  children,
  width = 440,
}: RightDrawerProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    const prev = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    document.addEventListener("keydown", onKey);
    return () => {
      document.documentElement.style.overflow = prev;
      document.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  return (
    <>
      <button
        type="button"
        className={s.scrim}
        data-open={open ? "true" : "false"}
        aria-label="Close drawer"
        tabIndex={open ? 0 : -1}
        onClick={onClose}
      />
      <aside
        className={s.panel}
        data-open={open ? "true" : "false"}
        style={{ "--drawer-w": `${width}px` } as CSSProperties}
        role="dialog"
        aria-modal="true"
        aria-labelledby="owner-drawer-title"
        aria-hidden={!open}
      >
        <div className={s.head}>
          <div className={s.headText}>
            {eyebrow && <div className={s.eyebrow}>{eyebrow}</div>}
            <h2 id="owner-drawer-title" className={s.title}>{title}</h2>
            {description && <p className={s.desc}>{description}</p>}
          </div>
          <IconButton icon="close" label="Close" variant="ghost" onClick={onClose} />
        </div>
        <div className={s.body}>{children}</div>
      </aside>
    </>
  );
}
