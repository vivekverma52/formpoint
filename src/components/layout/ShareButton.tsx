"use client";
import { IconButton, useToast } from "@/components/ui";

/** Native share sheet where available; otherwise copies the page link. */
export function ShareButton({ className }: { className?: string }) {
  const toast = useToast();
  const share = async () => {
    const url = window.location.href;
    if (navigator.share) {
      try { await navigator.share({ title: document.title, url }); } catch { /* dismissed */ }
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      toast.show("Link copied");
    } catch {
      toast.show("Couldn't copy the link");
    }
  };
  return <IconButton icon="share" label="Share this page" variant="ghost" className={className} onClick={share} />;
}
