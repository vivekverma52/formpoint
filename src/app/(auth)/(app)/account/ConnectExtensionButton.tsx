"use client";
import { Puzzle } from "lucide-react";
import { useState } from "react";
import { useToast } from "@/components/ui";
import { Button } from "@/components/shadcn/button";
import { connectExtensionAction } from "./extension-connect-actions";

/** Matches identity (how `formpoint-portal-login` is interpreted by itself, outside any single project's build). Reusing the exact event name/shape portal-login-bridge.js has listened for since before the httpOnly-cookie migration -- see that file's own comment -- means zero changes needed there. */
const EXTENSION_LOGIN_EVENT = "formpoint-portal-login";

export function ConnectExtensionButton() {
  const toast = useToast();
  const [pending, setPending] = useState(false);

  async function handleClick() {
    setPending(true);
    try {
      const result = await connectExtensionAction();
      if (!result.ok) {
        toast.error(result.error, { title: "Couldn't connect" });
        return;
      }
      window.dispatchEvent(new CustomEvent(EXTENSION_LOGIN_EVENT, { detail: result.tokenResponse }));
      toast.success("Extension connected. You can close this tab or keep browsing.");
    } finally {
      setPending(false);
    }
  }

  // Highlighted card: the extension is how the profile gets used, so this is the page's most important action.
  return (
    <section aria-labelledby="connect-extension-title"
      className="relative flex flex-wrap items-center gap-4 overflow-hidden rounded-2xl border border-primary/35 bg-card p-4 shadow-[0_18px_40px_-24px_rgb(37_99_235/0.55)] sm:p-5">
      <div className="glow pointer-events-none absolute inset-0 opacity-80" aria-hidden />
      <span className="relative grid size-12 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground shadow-md shadow-primary/30">
        <Puzzle className="size-6" aria-hidden />
      </span>
      <div className="relative min-w-[220px] flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <h2 id="connect-extension-title" className="m-0 text-base font-semibold text-foreground">Connect the browser extension</h2>
          <span className="rounded-full bg-primary/12 px-2 py-0.5 text-[11px] font-semibold tracking-wide text-primary uppercase">Important</span>
        </div>
        <p className="m-0 mt-1 text-[13.5px] leading-relaxed text-muted-foreground">
          FormPoint Autofill fills exam and college forms from this profile. Connect it to your account once on this browser.
        </p>
      </div>
      <Button type="button" variant="primary" loading={pending} onClick={handleClick} className="relative">
        <Puzzle aria-hidden /> Connect extension
      </Button>
    </section>
  );
}
