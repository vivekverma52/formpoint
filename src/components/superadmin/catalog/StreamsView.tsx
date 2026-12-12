"use client";

import { useMemo, useState } from "react";
import { Badge, Button } from "@/components/ui";
import { useOwnerDrawer } from "../DrawerProvider";
import { useCatalog } from "./CatalogStore";
import { collegeCountForStream, courseCountForStream, type CatalogStream } from "./dummy-catalog";
import { StreamForm } from "./StreamForm";
import s from "../dashboard.module.css";

export function StreamsView() {
  const { state } = useCatalog();
  const { openDrawer } = useOwnerDrawer();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<"all" | "active" | "inactive">("all");

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return state.streams.filter((r) => {
      if (status === "active" && !r.active) return false;
      if (status === "inactive" && r.active) return false;
      if (!needle) return true;
      return [r.label, r.key].some((v) => v.toLowerCase().includes(needle));
    });
  }, [state.streams, q, status]);

  const openForm = (initial?: CatalogStream) => {
    openDrawer({
      title: initial ? "Edit stream" : "Add stream",
      eyebrow: "Catalog",
      description: "Top-level Explore group. Courses link to a stream key.",
      width: 440,
      content: <StreamForm initial={initial} />,
    });
  };

  return (
    <>
      <div className={s.lead}>
        <div>
          <h2>Streams</h2>
          <p>Engineering, Management, and other Explore top-level groups.</p>
        </div>
        <div className={s.actions}>
          <Button variant="primary" onClick={() => openForm()}>Add stream</Button>
        </div>
      </div>

      <div className={s.card}>
        <div className={s.toolbar}>
          <input className={s.search} type="search" placeholder="Search streams…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search streams" />
          <select className={s.filter} value={status} onChange={(e) => setStatus(e.target.value as typeof status)} aria-label="Status">
            <option value="all">All statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>

        <div className={s.tableWrap}>
          <table className={s.table}>
            <thead>
              <tr>
                <th>Stream</th>
                <th>Key</th>
                <th>Courses</th>
                <th>Colleges</th>
                <th>Order</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr><td colSpan={7}><p className={s.empty}>No streams match.</p></td></tr>
              ) : rows.map((r) => (
                <tr key={r.id}>
                  <td><strong>{r.label}</strong></td>
                  <td><span className="num">{r.key}</span></td>
                  <td className="num">{courseCountForStream(state.courses, r.key)}</td>
                  <td className="num">{collegeCountForStream(state.colleges, state.courses, r.key)}</td>
                  <td className="num">{r.sortOrder}</td>
                  <td><Badge tone={r.active ? "green" : "red"} shape="pill">{r.active ? "Active" : "Inactive"}</Badge></td>
                  <td><div className={s.rowActions}><Button size="sm" variant="ghost" onClick={() => openForm(r)}>Edit</Button></div></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
