"use client";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef } from "react";
import { useToast } from "@/components/ui/Toast";

/**
 * Turns a server action's `?done=` redirect into a success toast (success = toast only, errors stay inline),
 * then drops `done` from the address so a refresh or a shared link doesn't show it again.
 */
export function SuccessToast({ message }: { message: string }) {
  const toast = useToast();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const shown = useRef<string | null>(null);
  useEffect(() => {
    if (shown.current === message) return;
    shown.current = message;
    toast.success(message, message.length > 60 ? { duration: 8000 } : undefined);
    const rest = new URLSearchParams(params.toString());
    rest.delete("done");
    const qs = rest.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }, [message, params, pathname, router, toast]);
  return null;
}
