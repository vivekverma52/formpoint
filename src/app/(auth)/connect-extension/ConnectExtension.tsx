"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/shadcn/button";
import { BrandLoader } from "@/components/ui";
import { connectExtensionAction } from "../(app)/account/extension-connect-actions";
import { EXTENSION_LOGIN_EVENT, EXTENSION_PING_EVENT, EXTENSION_READY_EVENT } from "@/lib/extension-events";
import s from "../auth.module.css";

const WAIT_FOR_EXTENSION_MS = 5000;

type State = { step: "connecting" | "done" | "missing" } | { step: "error"; message: string };

const TEXT = {
  done: { title: "You're signed in", body: "FormPoint is connected. You can close this window and return to your form." },
  missing: { title: "Extension not found", body: "We couldn't find the FormPoint extension in this browser. Check that it's installed and turned on, then try again." },
  error: { title: "Couldn't connect", body: "" },
};

/** Hands the extension its own login, once the extension has said that it's there. */
export function ConnectExtension() {
  const router = useRouter();
  const [state, setState] = useState<State>({ step: "connecting" });
  const started = useRef(false);

  const connect = useCallback(async () => {
    if (started.current) return;
    started.current = true;
    const result = await connectExtensionAction().catch(() => ({ ok: false as const, error: "Something went wrong. Please try again.", signedOut: false }));
    if (result.ok) {
      window.dispatchEvent(new CustomEvent(EXTENSION_LOGIN_EVENT, { detail: result.tokenResponse }));
      setState({ step: "done" });
      return;
    }
    if (result.signedOut) router.refresh(); // the session had expired: the page now shows the sign-in form
    else setState({ step: "error", message: result.error });
  }, [router]);

  useEffect(() => {
    if (state.step !== "connecting") return;
    window.addEventListener(EXTENSION_READY_EVENT, connect);
    window.dispatchEvent(new Event(EXTENSION_PING_EVENT));
    const timer = setTimeout(() => { if (!started.current) setState({ step: "missing" }); }, WAIT_FOR_EXTENSION_MS);
    return () => { window.removeEventListener(EXTENSION_READY_EVENT, connect); clearTimeout(timer); };
  }, [state.step, connect]);

  if (state.step === "connecting") return <BrandLoader label="Connecting. Taking you back to your form." />;
  const { title, body } = TEXT[state.step];
  return (
    <>
      <div className={s.head}>
        <h1>{title}</h1>
        <p>{state.step === "error" ? state.message : body}</p>
      </div>
      {(state.step === "missing" || state.step === "error") && (
        <Button type="button" variant="primary" onClick={() => { started.current = false; setState({ step: "connecting" }); }}>Try again</Button>
      )}
    </>
  );
}
