"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { isConsolePath } from "@/lib/console-paths";

/**
 * Renders the public site's chrome everywhere except console pages. Deciding this from the pathname on the client
 * (it is known during server rendering too, so nothing flashes) keeps the root layout free of request headers:
 * reading them made every page render per request, so no page could be cached.
 */
export function PublicOnly({ children }: { children: ReactNode }) {
  return isConsolePath(usePathname() ?? "") ? null : children;
}
