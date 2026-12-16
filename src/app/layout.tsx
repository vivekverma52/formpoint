import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { headers } from "next/headers";
import { Archivo, Figtree } from "next/font/google";
import { GeistMono } from "geist/font/mono";
// Hero headline font (homepage only), kept from the original design.
import "@fontsource-variable/bricolage-grotesque";
import "@/styles/globals.css";
import { StarDefs, themeInitScript } from "@/components/ui";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Intro, introInitScript } from "@/components/layout/Intro";
import { VisitorTracker } from "@/components/layout/VisitorTracker";
import { CompareTray } from "@/components/shortlist/ShortlistControls";
import { ContactCaptureWidget } from "@/components/visitor/ContactCaptureWidget";
import { getCollegeIndex } from "@/lib/api";
import { CONSOLE_HEADER } from "@/lib/backend/session-core";
import { SITE } from "@/lib/site";
import { Providers } from "./providers";

/**
 * Figtree for body and headings (a free match for the clean geometric headings on warp.dev).
 * Self-hosted at build time by next/font: no requests to Google from visitors.
 */
const body = Figtree({ subsets: ["latin"], variable: "--font-body", display: "swap" });
/** Footer wordmark only: a grotesque with a width axis, used extra-condensed so the word is as tall as possible
 *  across the screen width. Not preloaded: it's below the fold, so it shouldn't compete with the page's own files. */
const wordmark = Archivo({ subsets: ["latin"], axes: ["wdth"], variable: "--font-wordmark", display: "swap", preload: false });

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: { default: `${SITE.name} — Colleges, courses, exams and one-form applications`, template: `%s · ${SITE.name}` },
  description: "Compare 38,000+ Indian colleges on fees, placements and fee payback, check cutoffs with free predictors, and apply to several colleges with one form.",
  applicationName: SITE.name,
  openGraph: { type: "website", siteName: SITE.name, locale: SITE.locale },
  twitter: { card: "summary_large_image" },
  alternates: { canonical: "/" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#0a0a0b" },
    { media: "(prefers-color-scheme: light)", color: "#f7f7f8" },
  ],
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const isConsole = (await headers()).get(CONSOLE_HEADER) === "1";
  const index = isConsole ? [] : await getCollegeIndex();
  const names = Object.fromEntries(index.map((c) => [c.slug, c.name]));
  return (
    <html lang="en-IN" className={`${body.variable} ${GeistMono.variable} ${wordmark.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
        <script dangerouslySetInnerHTML={{ __html: introInitScript }} />
      </head>
      <body>
        <a href="#main" className="skip-link">Skip to content</a>
        <StarDefs />
        <Intro />
        <Providers>
          {!isConsole && <Header />}
          <main id="main">{children}</main>
          {!isConsole && <Footer />}
          {!isConsole && <CompareTray names={names} />}
          {!isConsole && <VisitorTracker />}
          {!isConsole && <ContactCaptureWidget />}
        </Providers>
      </body>
    </html>
  );
}
