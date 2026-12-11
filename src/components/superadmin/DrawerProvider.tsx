"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { RightDrawer } from "./RightDrawer";

export interface OpenDrawerOptions {
  title: string;
  eyebrow?: string;
  description?: ReactNode;
  content: ReactNode;
  width?: number;
}

interface DrawerApi {
  openDrawer: (opts: OpenDrawerOptions) => void;
  closeDrawer: () => void;
}

const Ctx = createContext<DrawerApi | null>(null);

export function DrawerProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [opts, setOpts] = useState<OpenDrawerOptions | null>(null);

  const closeDrawer = useCallback(() => setOpen(false), []);

  const openDrawer = useCallback((next: OpenDrawerOptions) => {
    setOpts(next);
    // Allow content swap before animating open when already open.
    requestAnimationFrame(() => setOpen(true));
  }, []);

  const api = useMemo(() => ({ openDrawer, closeDrawer }), [openDrawer, closeDrawer]);

  return (
    <Ctx.Provider value={api}>
      {children}
      <RightDrawer
        open={open}
        onClose={closeDrawer}
        title={opts?.title ?? ""}
        eyebrow={opts?.eyebrow}
        description={opts?.description}
        width={opts?.width}
      >
        {opts?.content}
      </RightDrawer>
    </Ctx.Provider>
  );
}

export function useOwnerDrawer(): DrawerApi {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useOwnerDrawer must be used inside <DrawerProvider>");
  return ctx;
}
