import type { MetadataRoute } from "next";
import { SITE } from "@/lib/site";

/** Web app manifest: name and home-screen icons for Android / installed PWA. Icons live in /public. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${SITE.name} — Colleges, courses, exams and one-form applications`,
    short_name: SITE.name,
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#2563eb",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
