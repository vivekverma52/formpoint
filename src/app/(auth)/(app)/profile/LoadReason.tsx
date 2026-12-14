import { Alert } from "@/components/shadcn/alert";

/** The backend's error, appended to a "couldn't be loaded" notice so the cause is visible. */
export function LoadReason({ reason }: { reason: string | null }) {
  return reason ? <small className="mt-1.5 block font-mono text-xs opacity-75">Details: {reason}</small> : null;
}

/** "Couldn't be loaded" notice with the backend's reason underneath. */
export function LoadNotice({ children, reason }: { children: React.ReactNode; reason?: string | null }) {
  return <Alert tone="warning" title="Something went wrong">{children}<LoadReason reason={reason ?? null} /></Alert>;
}
