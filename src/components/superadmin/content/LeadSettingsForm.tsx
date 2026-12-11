"use client";

import { useState, type FormEvent } from "react";
import { Button, Input, Select, useToast } from "@/components/ui";
import { useOwnerDrawer } from "../DrawerProvider";
import { useContent } from "./ContentStore";
import type { LeadItem } from "./dummy-content";
import s from "../dashboard.module.css";

export function LeadDetail({ lead }: { lead: LeadItem }) {
  const { upsertLead } = useContent();
  const { closeDrawer } = useOwnerDrawer();
  const { show } = useToast();

  const setStatus = (status: LeadItem["status"]) => {
    upsertLead({ ...lead, status });
    show(`Marked as ${status}.`, "green");
    closeDrawer();
  };

  return (
    <div className={s.drawerForm}>
      <div className={s.formGrid}>
        <div className={s.full}>
          <p className={s.sectionTitle}>Contact</p>
          <p><strong>{lead.name}</strong></p>
          <p>{lead.phone}{lead.email ? ` · ${lead.email}` : ""}</p>
        </div>
        <div>
          <p className={s.sectionTitle}>Course</p>
          <p>{lead.course || "—"}</p>
        </div>
        <div>
          <p className={s.sectionTitle}>City</p>
          <p>{lead.city || "—"}</p>
        </div>
        <div className={s.full}>
          <p className={s.sectionTitle}>Note</p>
          <p>{lead.note || "No note"}</p>
        </div>
        <div className={s.full}>
          <p className={s.sectionTitle}>Received</p>
          <p>{new Date(lead.createdAt).toLocaleString("en-IN")}</p>
        </div>
      </div>
      <div className={s.formActions}>
        <Button type="button" variant="ghost" onClick={closeDrawer}>Close</Button>
        {lead.status !== "contacted" && (
          <Button type="button" variant="outline" onClick={() => setStatus("contacted")}>Mark contacted</Button>
        )}
        {lead.status !== "closed" && (
          <Button type="button" variant="primary" onClick={() => setStatus("closed")}>Close lead</Button>
        )}
        {lead.status !== "new" && (
          <Button type="button" variant="ghost" onClick={() => setStatus("new")}>Reopen</Button>
        )}
      </div>
    </div>
  );
}

export function LeadSettingsForm() {
  const { state, setLeadSettings } = useContent();
  const { closeDrawer } = useOwnerDrawer();
  const { show } = useToast();
  const [loading, setLoading] = useState(false);

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    setLoading(true);
    setLeadSettings({
      popupDelaySec: Number(fd.get("popupDelaySec")) || 20,
      popupTitle: String(fd.get("popupTitle") || "").trim(),
      popupBody: String(fd.get("popupBody") || "").trim(),
      enabled: String(fd.get("enabled")) === "true",
    });
    show("Lead popup settings saved.", "green");
    setLoading(false);
    closeDrawer();
  };

  return (
    <form className={s.drawerForm} onSubmit={onSubmit}>
      <div className={s.formGrid}>
        <Select
          label="Popup"
          name="enabled"
          defaultValue={state.leadSettings.enabled ? "true" : "false"}
          options={[{ value: "true", label: "Enabled" }, { value: "false", label: "Disabled" }]}
        />
        <Input label="Delay (sec)" name="popupDelaySec" type="number" defaultValue={state.leadSettings.popupDelaySec} />
        <Input className={s.full} label="Title" name="popupTitle" defaultValue={state.leadSettings.popupTitle} required />
        <Input className={s.full} label="Body" name="popupBody" defaultValue={state.leadSettings.popupBody} required />
      </div>
      <div className={s.formActions}>
        <Button type="button" variant="ghost" onClick={closeDrawer}>Cancel</Button>
        <Button type="submit" variant="primary" loading={loading}>Save settings</Button>
      </div>
    </form>
  );
}
