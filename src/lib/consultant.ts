/**
 * Consultant leads (autofill-service /consultant/leads/*). NOT YET BUILT on the backend as of this writing —
 * shaped from the crm.lead / crm.lead_note schema and the task brief. Double-check field names against the
 * real ConsultantController once it lands; nothing here should need more than a type-level fix if they differ.
 */
import "server-only";
import { ApiError, backendFetch } from "./backend/services";
import type { AddLeadNoteRequest, LeadDetail, LeadSummary, UpdateLeadStageRequest } from "./backend/types";

export const getLeads = (token: string) => backendFetch<LeadSummary[]>("autofill", "/consultant/leads", { token, cache: "no-store" });

export async function getLead(token: string, id: string): Promise<LeadDetail | null> {
  try {
    return await backendFetch<LeadDetail>("autofill", `/consultant/leads/${encodeURIComponent(id)}`, { token, cache: "no-store" });
  } catch (e) {
    // 403 is folded into "not found" too: a consultant isn't told a lead exists but isn't theirs to see.
    if (e instanceof ApiError && (e.status === 404 || e.status === 400 || e.status === 403)) return null;
    throw e;
  }
}

export const markContacted = (token: string, id: string) =>
  backendFetch<void>("autofill", `/consultant/leads/${encodeURIComponent(id)}/contact`, { method: "POST", token });

export const addLeadNote = (token: string, id: string, body: AddLeadNoteRequest) =>
  backendFetch<void>("autofill", `/consultant/leads/${encodeURIComponent(id)}/notes`, { method: "POST", body, token });

export const setLeadStage = (token: string, id: string, body: UpdateLeadStageRequest) =>
  backendFetch<void>("autofill", `/consultant/leads/${encodeURIComponent(id)}/stage`, { method: "PUT", body, token });
