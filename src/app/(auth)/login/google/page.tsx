import type { Metadata } from "next";
import { GoogleLanding } from "./GoogleLanding";
import { BrandLoader } from "@/components/ui";
import s from "../../auth.module.css";

/**
 * auth-service's web return URL for Google sign-in (configure it as <site>/login/google).
 * The tokens arrive in the URL fragment, which never reaches the server; GoogleLanding moves them into
 * httpOnly cookies. No referrer, so the address can't leak to anything this page loads.
 */
export const metadata: Metadata = { title: "Signing you in", robots: { index: false, follow: false }, referrer: "no-referrer" };

export default function GoogleReturnPage() {
  return (
    <div className={s.page}>
      <BrandLoader label="Signing you in" />
      <GoogleLanding />
    </div>
  );
}
