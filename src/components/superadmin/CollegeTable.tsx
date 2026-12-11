"use client";

import { useMemo, useState } from "react";
import { Badge, Button } from "@/components/ui";
import type { DummyCollege, CollegeStatus } from "./dummy-data";
import s from "./dashboard.module.css";

const STATUS_TONE: Record<CollegeStatus, "green" | "amber" | "red"> = {
  partner: "green",
  pending: "amber",
  inactive: "red",
};

const STATUS_LABEL: Record<CollegeStatus, string> = {
  partner: "Partner",
  pending: "Pending",
  inactive: "Inactive",
};

export function CollegeTable({
  rows,
  onAction,
}: {
  rows: DummyCollege[];
  onAction?: (mode: "edit" | "complete") => void;
}) {
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<"all" | CollegeStatus>("all");

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return rows.filter((r) => {
      if (status !== "all" && r.status !== status) return false;
      if (!needle) return true;
      return [r.name, r.code, r.city, r.state, r.contactEmail].some((v) => v.toLowerCase().includes(needle));
    });
  }, [rows, q, status]);

  return (
    <>
      <div className={s.toolbar}>
        <input
          className={s.search}
          type="search"
          placeholder="Search colleges, city, code…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          aria-label="Search colleges"
        />
        <select className={s.filter} value={status} onChange={(e) => setStatus(e.target.value as typeof status)} aria-label="Filter by status">
          <option value="all">All statuses</option>
          <option value="partner">Partner</option>
          <option value="pending">Pending</option>
          <option value="inactive">Inactive</option>
        </select>
      </div>

      <div className={s.tableWrap}>
        <table className={s.table}>
          <thead>
            <tr>
              <th>College</th>
              <th>Location</th>
              <th>Status</th>
              <th>Students</th>
              <th>Contact</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={6}><p className={s.empty}>No colleges match this filter.</p></td>
              </tr>
            ) : filtered.map((c) => (
              <tr key={c.id}>
                <td>
                  <div className={s.nameCell}>
                    <strong>{c.name}</strong>
                    <span>{c.code}</span>
                  </div>
                </td>
                <td>{c.city}, {c.state}</td>
                <td><Badge tone={STATUS_TONE[c.status]} shape="pill">{STATUS_LABEL[c.status]}</Badge></td>
                <td className="num">{c.students.toLocaleString("en-IN")}</td>
                <td>
                  <div className={s.nameCell}>
                    <strong>{c.contactName}</strong>
                    <span>{c.contactEmail}</span>
                  </div>
                </td>
                <td>
                  <div className={s.rowActions}>
                    {c.status === "pending" ? (
                      <Button size="sm" variant="primary" onClick={() => onAction?.("complete")}>Complete</Button>
                    ) : (
                      <Button size="sm" variant="ghost" onClick={() => onAction?.("edit")}>Edit</Button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
