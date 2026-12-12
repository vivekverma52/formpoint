"use client";

import { useMemo, useState } from "react";
import { Badge, Button } from "@/components/ui";
import { useOwnerDrawer } from "../DrawerProvider";
import { useContent } from "./ContentStore";
import { CategoryForm } from "./CategoryForm";
import type { ContentCategory } from "./dummy-content";
import s from "../dashboard.module.css";

export function CategoriesView() {
  const { state } = useContent();
  const { openDrawer } = useOwnerDrawer();
  const [q, setQ] = useState("");

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return state.categories.filter((c) => !needle || [c.label, c.slug, c.description].some((v) => v.toLowerCase().includes(needle)));
  }, [state.categories, q]);

  const open = (initial?: ContentCategory) => openDrawer({
    title: initial ? "Edit category" : "Add category",
    eyebrow: "Navigation",
    description: "Header CategoryNav + /category pages. Items use label | note | href lines.",
    width: 560,
    content: <CategoryForm initial={initial} />,
  });

  return (
    <div className={s.page}>
      <div className={s.lead}>
        <div>
          <h2>Categories</h2>
          <p>Top-level Explore categories with courses, forms, counselling, and colleges.</p>
        </div>
        <div className={s.actions}><Button variant="primary" onClick={() => open()}>Add category</Button></div>
      </div>
      <div className={s.card}>
        <div className={s.toolbar}>
          <input className={s.search} type="search" placeholder="Search categories…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search" />
        </div>
        <div className={s.tableWrap}>
          <table className={s.table}>
            <thead>
              <tr>
                <th>Category</th>
                <th>Courses</th>
                <th>Forms</th>
                <th>Counselling</th>
                <th>Colleges</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((c) => (
                <tr key={c.id}>
                  <td>
                    <div className={s.nameCell}>
                      <strong>{c.label}</strong>
                      <span>{c.slug}</span>
                    </div>
                  </td>
                  <td className="num">{c.courses.length}</td>
                  <td className="num">{c.forms.length}</td>
                  <td className="num">{c.counselling.length}</td>
                  <td className="num">{c.colleges.length}</td>
                  <td><Badge tone={c.active ? "green" : "red"} shape="pill">{c.active ? "Active" : "Inactive"}</Badge></td>
                  <td><div className={s.rowActions}><Button size="sm" variant="ghost" onClick={() => open(c)}>Edit</Button></div></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
