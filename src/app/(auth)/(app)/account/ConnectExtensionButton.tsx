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

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed border-border px-4 py-3.5">
      <span className="flex items-center gap-2 text-sm text-soft">
        <Puzzle className="size-4 text-muted-foreground" aria-hidden /> Connect the FormPoint Autofill browser extension to this account.
      </span>
      <Button type="button" variant="secondary" size="sm" loading={pending} onClick={handleClick}>
        Connect extension
      </Button>
    </div>
  );
}
