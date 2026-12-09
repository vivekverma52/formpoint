"use client";

import { useMemo, useState } from "react";
import { Badge, Button } from "@/components/ui";
import { useOwnerDrawer } from "../DrawerProvider";
import { useContent } from "./ContentStore";
import { NewsForm } from "./NewsForm";
import type { ContentNews } from "./dummy-content";
import s from "../dashboard.module.css";

export function NewsView() {
  const { state } = useContent();
  const { openDrawer } = useOwnerDrawer();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<"all" | "published" | "draft">("all");

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return state.news.filter((n) => {
      if (status === "published" && !n.published) return false;
      if (status === "draft" && n.published) return false;
      if (!needle) return true;
      return [n.title, n.slug, n.category].some((v) => v.toLowerCase().includes(needle));
    });
  }, [state.news, q, status]);

  const open = (initial?: ContentNews) => openDrawer({
    title: initial ? "Edit news" : "Add news",
    eyebrow: "Content",
    width: 520,
    content: <NewsForm initial={initial} />,
  });

  return (
    <div className={s.page}>
      <div className={s.lead}>
        <div>
          <h2>News</h2>
          <p>Home news rail and article records (demo body text).</p>
        </div>
        <div className={s.actions}><Button variant="primary" onClick={() => open()}>Add news</Button></div>
      </div>
      <div className={s.card}>
        <div className={s.toolbar}>
          <input className={s.search} type="search" placeholder="Search news…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search news" />
          <select className={s.filter} value={status} onChange={(e) => setStatus(e.target.value as typeof status)} aria-label="Status">
            <option value="all">All</option>
            <option value="published">Published</option>
            <option value="draft">Draft</option>
          </select>
        </div>
        <div className={s.tableWrap}>
          <table className={s.table}>
            <thead>
              <tr>
                <th>Title</th>
                <th>Category</th>
                <th>Date</th>
                <th>Flags</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr><td colSpan={5}><p className={s.empty}>No news match.</p></td></tr>
              ) : rows.map((n) => (
                <tr key={n.id}>
                  <td>
                    <div className={s.nameCell}>
                      <strong>{n.title}</strong>
                      <span>{n.slug}</span>
                    </div>
                  </td>
                  <td>{n.category}</td>
                  <td className="num">{n.date}</td>
                  <td>
                    <div className={s.rowActions}>
                      {n.live && <Badge tone="red" shape="pill">Live</Badge>}
                      <Badge tone={n.published ? "green" : "amber"} shape="pill">{n.published ? "Published" : "Draft"}</Badge>
                    </div>
                  </td>
                  <td><div className={s.rowActions}><Button size="sm" variant="ghost" onClick={() => open(n)}>Edit</Button></div></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
