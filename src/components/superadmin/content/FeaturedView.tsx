"use client";

import { useState } from "react";
import { Badge, Button } from "@/components/ui";
import { useOwnerDrawer } from "../DrawerProvider";
import { useContent } from "./ContentStore";
import { FeaturedListsForm, ToolCardForm } from "./FeaturedForms";
import type { ToolCardItem } from "./dummy-content";
import s from "../dashboard.module.css";

export function FeaturedView() {
  const { state } = useContent();
  const { openDrawer } = useOwnerDrawer();
  const [tab, setTab] = useState<"lists" | "tools">("lists");

  const openTool = (initial?: ToolCardItem) => {
    openDrawer({
      title: initial ? "Edit tool card" : "Add tool card",
      eyebrow: "Featured",
      width: 480,
      content: <ToolCardForm initial={initial} />,
    });
  };

  return (
    <div className={s.page}>
      <div className={s.lead}>
        <div>
          <h2>Featured</h2>
          <p>Top universities rail, course tabs, and Plan your admission tool cards.</p>
        </div>
        <div className={s.actions}>
          {tab === "lists" ? (
            <Button
              variant="primary"
              onClick={() => openDrawer({
                title: "Edit featured lists",
                eyebrow: "Featured",
                width: 480,
                content: <FeaturedListsForm />,
              })}
            >
              Edit lists
            </Button>
          ) : (
            <Button variant="primary" onClick={() => openTool()}>Add tool</Button>
          )}
        </div>
      </div>

      <nav className={s.subNav} aria-label="Featured tabs">
        <button type="button" className={s.subNavLink} aria-current={tab === "lists" ? "page" : undefined} onClick={() => setTab("lists")}>Colleges & tabs</button>
        <button type="button" className={s.subNavLink} aria-current={tab === "tools" ? "page" : undefined} onClick={() => setTab("tools")}>Tool cards</button>
      </nav>

      {tab === "lists" ? (
        <div className={s.grid2}>
          <section className={s.card}>
            <div className={s.cardHead}><h3>Featured colleges</h3></div>
            <div className={s.chips}>
              {state.featured.collegeSlugs.map((slug) => <Badge key={slug} tone="blue" shape="pill">{slug}</Badge>)}
            </div>
          </section>
          <section className={s.card}>
            <div className={s.cardHead}><h3>Course tabs</h3></div>
            <div className={s.chips}>
              {state.featured.courseTabKeys.map((k) => <Badge key={k} tone="green" shape="pill">{k}</Badge>)}
            </div>
          </section>
        </div>
      ) : (
        <div className={s.card}>
          <div className={s.tableWrap}>
            <table className={s.table}>
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Title</th>
                  <th>Href</th>
                  <th>Tone</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {state.featured.tools.map((t) => (
                  <tr key={t.id}>
                    <td className="num">{t.sortOrder}</td>
                    <td>
                      <div className={s.nameCell}>
                        <strong>{t.title}</strong>
                        <span>{t.description}</span>
                      </div>
                    </td>
                    <td className="num">{t.href}</td>
                    <td><Badge tone={t.tone} shape="pill">{t.tone}</Badge></td>
                    <td><Badge tone={t.active ? "green" : "red"} shape="pill">{t.active ? "Active" : "Inactive"}</Badge></td>
                    <td><div className={s.rowActions}><Button size="sm" variant="ghost" onClick={() => openTool(t)}>Edit</Button></div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
