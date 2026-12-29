"use client";

import { useEffect } from "react";

const KEY = "fp-connect-extension";

/** Notes, for this window only, that the sign-in is for the extension, so a failed Google sign-in can return here. */
export function RememberConnect() {
  useEffect(() => {
    try { sessionStorage.setItem(KEY, "1"); } catch { /* storage blocked: only the return after a Google error is lost */ }
  }, []);
  return null;
}

export function isConnectingExtension() {
  try { return sessionStorage.getItem(KEY) === "1"; } catch { return false; }
}
