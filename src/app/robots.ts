import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/lib/site";

/**
 * Signed-in areas and consoles are blocked from crawling outright (each also sends noindex). Sign-in and
 * register pages are left crawlable on purpose: they're linked from every page, and a crawler that can't
 * fetch them can't see their noindex, so it may list the bare URL.
 */
const PRIVATE = [
  "/admin", "/owner-dashboard", "/college-admin", "/college/dashboard", "/consultant/",
  "/account", "/profile", "/wallet", "/notifications", "/applications/", "/auth/",
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: [...PRIVATE, "/shortlist", "/compare", "/ui", "/api/"] }],
    sitemap: absoluteUrl("/sitemap.xml"),
  };
}
