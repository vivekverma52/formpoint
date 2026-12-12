"use client";

import { useMemo, useState } from "react";
import { Badge, Button } from "@/components/ui";
import { useOwnerDrawer } from "../DrawerProvider";
import { useContent } from "./ContentStore";
import { ScholarshipForm } from "./ScholarshipForm";
import type { ContentScholarship } from "./dummy-content";
import s from "../dashboard.module.css";

export function ScholarshipsView() {
  const { state } = useContent();
  const { openDrawer } = useOwnerDrawer();
  const [q, setQ] = useState("");

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return state.scholarships.filter((r) => !needle || [r.name, r.by, r.amount].some((v) => v.toLowerCase().includes(needle)));
  }, [state.scholarships, q]);

  const open = (initial?: ContentScholarship) => openDrawer({
    title: initial ? "Edit scholarship" : "Add scholarship",
    eyebrow: "Content",
    width: 480,
    content: <ScholarshipForm initial={initial} />,
  });

  return (
    <div className={s.page}>
      <div className={s.lead}>
        <div>
          <h2>Scholarships</h2>
          <p>Home scholarship cards and eligibility copy.</p>
        </div>
        <div className={s.actions}><Button variant="primary" onClick={() => open()}>Add scholarship</Button></div>
      </div>
      <div className={s.card}>
        <div className={s.toolbar}>
          <input className={s.search} type="search" placeholder="Search scholarships…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search" />
        </div>
        <div className={s.tableWrap}>
          <table className={s.table}>
            <thead>
              <tr>
                <th>Name</th>
                <th>Provider</th>
                <th>Amount</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td>
                    <div className={s.nameCell}>
                      <strong>{r.name}</strong>
                      <span>{r.eligibility}</span>
                    </div>
                  </td>
                  <td>{r.by}</td>
                  <td>{r.amount} {r.per}</td>
                  <td><Badge tone={r.active ? "green" : "red"} shape="pill">{r.active ? "Active" : "Inactive"}</Badge></td>
                  <td><div className={s.rowActions}><Button size="sm" variant="ghost" onClick={() => open(r)}>Edit</Button></div></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
