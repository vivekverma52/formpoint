/** Lead stage display, shared by the leads list and a lead's detail page. */
export type StageVariant = "default" | "success" | "warning" | "destructive" | "secondary";

export const STAGE_VARIANT: Record<string, StageVariant> = {
  NEW: "secondary", CONTACTED: "default", QUALIFIED: "default", SHORTLISTED: "warning",
  APPLIED: "warning", WON: "success", LOST: "destructive", CLOSED_NO_CONSENT: "secondary",
};

/** "CLOSED_NO_CONSENT" → "Closed no consent". */
export const stageLabel = (v: string) => v.charAt(0) + v.slice(1).toLowerCase().replace(/_/g, " ");

/** The forward path a lead moves along (LOST and CLOSED_NO_CONSENT are exits, shown separately). */
export const PIPELINE = ["NEW", "CONTACTED", "QUALIFIED", "SHORTLISTED", "APPLIED", "WON"] as const;
