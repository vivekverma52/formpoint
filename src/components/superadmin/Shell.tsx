"use client";

import { useEffect, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { CatalogProvider } from "./catalog/CatalogStore";
import { ContentProvider } from "./content/ContentStore";
import { DrawerProvider } from "./DrawerProvider";
import { Sidebar } from "./Sidebar";
import { TopBar, type ShellUser } from "./TopBar";
import s from "./shell.module.css";

const COLLAPSE_KEY = "fp-owner-sidebar-collapsed";

export function OwnerShell({ user, children }: { user: ShellUser; children: ReactNode }) {
  const path = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      setCollapsed(localStorage.getItem(COLLAPSE_KEY) === "1");
    } catch { /* private mode */ }
    setReady(true);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [path]);

  const toggle = () => {
    setCollapsed((c) => {
      const next = !c;
      try { localStorage.setItem(COLLAPSE_KEY, next ? "1" : "0"); } catch { /* ignore */ }
      return next;
    });
  };

  // Providers wrap DrawerProvider so drawer forms can call useCatalog / useContent.
  return (
    <CatalogProvider>
      <ContentProvider>
        <DrawerProvider>
          <div
            data-owner-shell
            className={s.shell}
            data-collapsed={ready && collapsed ? "true" : "false"}
            data-mobile-open={mobileOpen ? "true" : "false"}
          >
            <button type="button" className={s.scrim} aria-label="Close menu" onClick={() => setMobileOpen(false)} />
            <Sidebar collapsed={collapsed} onToggle={toggle} />
            <div className={s.main}>
              <TopBar path={path} user={user} onMobileOpen={() => setMobileOpen(true)} />
              <div className={s.content}>{children}</div>
            </div>
          </div>
        </DrawerProvider>
      </ContentProvider>
    </CatalogProvider>
  );
}
