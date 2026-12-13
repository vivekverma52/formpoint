/** The backend's error, appended to a "couldn't be loaded" notice so the cause is visible. */
export function LoadReason({ reason }: { reason: string | null }) {
  return reason ? <small style={{ display: "block", marginTop: 6, opacity: .75, fontFamily: "var(--f-mono, monospace)", fontSize: 12 }}>Details: {reason}</small> : null;
}
