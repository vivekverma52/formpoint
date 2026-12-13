"use client";
import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from "react";
import { cx } from "@/lib/cx";
import type { Tone } from "@/lib/types";
import { Icon, type IconName } from "./Icon";
import s from "./Toast.module.css";

interface ToastItem { id: number; message: string; tone: Tone; title?: string; duration: number }
interface ToastOptions { title?: string; duration?: number }
interface ToastApi {
  show: (message: string, tone?: Tone, opts?: ToastOptions) => void;
  success: (message: string, opts?: ToastOptions) => void;
  error: (message: string, opts?: ToastOptions) => void;
}

const ToastContext = createContext<ToastApi | null>(null);

const ICON: Record<Tone, IconName> = { neutral: "info", blue: "info", green: "check", red: "close", amber: "info" };

/** Wrap the app once. Toasts stack (max 3), pause while hovered, and are announced to screen readers. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const seq = useRef(0);
  const timers = useRef(new Map<number, number>());

  const dismiss = useCallback((id: number) => {
    window.clearTimeout(timers.current.get(id));
    timers.current.delete(id);
    setItems((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const arm = useCallback((id: number, ms: number) => {
    window.clearTimeout(timers.current.get(id));
    timers.current.set(id, window.setTimeout(() => dismiss(id), ms));
  }, [dismiss]);

  const show = useCallback((message: string, tone: Tone = "neutral", opts: ToastOptions = {}) => {
    const id = ++seq.current;
    // Errors stay longer: people need time to read what went wrong.
    const duration = opts.duration ?? (tone === "red" ? 6000 : 3500);
    setItems((prev) => [...prev.slice(-2), { id, message, tone, title: opts.title, duration }]);
    arm(id, duration);
  }, [arm]);

  const api = useMemo<ToastApi>(() => ({
    show,
    success: (m, o) => show(m, "green", o),
    error: (m, o) => show(m, "red", o),
  }), [show]);

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div className={s.region} aria-live="polite" aria-atomic="false">
        {items.map((t) => (
          <div key={t.id} className={cx(s.toast, s[t.tone])} role={t.tone === "red" ? "alert" : "status"}
            style={{ "--dur": `${t.duration}ms` } as React.CSSProperties}
            onMouseEnter={() => window.clearTimeout(timers.current.get(t.id))}
            onMouseLeave={() => arm(t.id, 1500)}>
            <span className={s.icon} aria-hidden><Icon name={ICON[t.tone]} size={16} /></span>
            <span className={s.text}>
              {t.title && <strong>{t.title}</strong>}
              <span>{t.message}</span>
            </span>
            <button type="button" className={s.close} onClick={() => dismiss(t.id)} aria-label="Dismiss notification">
              <Icon name="close" size={14} />
            </button>
            <span className={s.bar} aria-hidden />
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastApi {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used inside <ToastProvider>");
  return ctx;
}
