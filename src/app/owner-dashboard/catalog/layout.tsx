import type { ReactNode } from "react";
import { CatalogNav } from "@/components/superadmin/catalog/CatalogNav";
import s from "@/components/superadmin/dashboard.module.css";

/** CatalogProvider lives on OwnerShell so drawer forms can access the store. */
export default function CatalogLayout({ children }: { children: ReactNode }) {
  return (
    <div className={s.page}>
      <CatalogNav />
      {children}
    </div>
  );
}
