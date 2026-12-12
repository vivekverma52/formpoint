"use client";

import { useMemo, useState } from "react";
import { Badge, Button } from "@/components/ui";
import { useOwnerDrawer } from "../DrawerProvider";
import { useContent } from "./ContentStore";
import { LeadDetail, LeadSettingsForm } from "./LeadSettingsForm";
import type { LeadItem } from "./dummy-content";
import s from "../dashboard.module.css";

const STATUS_TONE: Record<LeadItem["status"], "blue" | "amber" | "green"> = {
  new: "blue",
  contacted: "amber",
  closed: "green",
};

export function LeadsView() {
  const { state } = useContent();
  const { openDrawer } = useOwnerDrawer();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<"all" | LeadItem["status"]>("all");

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return state.leads.filter((l) => {
      if (status !== "all" && l.status !== status) return false;
      if (!needle) return true;
      return [l.name, l.phone, l.email, l.course, l.city, l.note].some((v) => v.toLowerCase().includes(needle));
    });
  }, [state.leads, q, status]);

  const openLead = (lead: LeadItem) => openDrawer({
    title: lead.name,
    eyebrow: "Lead",
    description: `${lead.course || "General"} · ${lead.city || "—"}`,
    width: 480,
    content: <LeadDetail lead={lead} />,
  });

  const openSettings = () => openDrawer({
    title: "Lead popup settings",
    eyebrow: "Ops",
    width: 480,
    content: <LeadSettingsForm />,
  });

  return (
    <div className={s.page}>
      <div className={s.lead}>
        <div>
          <h2>Leads</h2>
          <p>
            Inbox of advisor requests. Popup: {state.leadSettings.enabled ? "on" : "off"}, delay {state.leadSettings.popupDelaySec}s.
          </p>
        </div>
        <div className={s.actions}>
          <Button variant="ghost" onClick={openSettings}>Popup settings</Button>
        </div>
      </div>
      <div className={s.card}>
        <div className={s.toolbar}>
          <input className={s.search} type="search" placeholder="Search leads…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search" />
          <select className={s.filter} value={status} onChange={(e) => setStatus(e.target.value as typeof status)} aria-label="Status">
            <option value="all">All</option>
            <option value="new">New</option>
            <option value="contacted">Contacted</option>
            <option value="closed">Closed</option>
          </select>
        </div>
        <div className={s.tableWrap}>
          <table className={s.table}>
            <thead>
              <tr>
                <th>Lead</th>
                <th>Course</th>
                <th>City</th>
                <th>Status</th>
                <th>Received</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr><td colSpan={6}><p className={s.empty}>No leads match.</p></td></tr>
              ) : rows.map((l) => (
                <tr key={l.id}>
                  <td>
                    <div className={s.nameCell}>
                      <strong>{l.name}</strong>
                      <span>{l.phone}{l.email ? ` · ${l.email}` : ""}</span>
                    </div>
                  </td>
                  <td>{l.course || "—"}</td>
                  <td>{l.city || "—"}</td>
                  <td><Badge tone={STATUS_TONE[l.status]} shape="pill">{l.status}</Badge></td>
                  <td className="num">{new Date(l.createdAt).toLocaleDateString("en-IN")}</td>
                  <td><div className={s.rowActions}><Button size="sm" variant="ghost" onClick={() => openLead(l)}>View</Button></div></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
