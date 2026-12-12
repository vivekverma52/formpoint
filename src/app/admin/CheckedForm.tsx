"use client";
import { useState, type ReactNode } from "react";
import { adminAction } from "./actions";
import { checkContract, checkRanking, checkScholarship, checkTemplate } from "./fields";
import s from "./admin.module.css";

const CHECKS = { template: checkTemplate, scholarship: checkScholarship, ranking: checkRanking, contract: checkContract };

/**
 * An admin form that runs the server's own checks in the browser first. A mistake is shown inline and nothing
 * typed is lost (a server-side rejection reloads the page). Without JavaScript it's a plain form; the server
 * still checks everything.
 */
export function CheckedForm({ check, children }: { check: keyof typeof CHECKS; children: ReactNode }) {
  const [error, setError] = useState<string | null>(null);
  return (
    <form
      action={adminAction}
      className={s.form}
      onSubmit={(e) => {
        const fd = new FormData(e.currentTarget);
        const problem = CHECKS[check]((k) => String(fd.get(k) ?? "").trim());
        setError(problem);
        if (problem) e.preventDefault();
      }}
    >
      {children}
      {error && <p className={s.error} role="alert" style={{ flexBasis: "100%" }}>{error}</p>}
    </form>
  );
}
