"use client";

import { Badge, Button } from "@/components/ui";
import { useOwnerDrawer } from "../DrawerProvider";
import { useContent } from "./ContentStore";
import { HomeHeroForm, HomeSectionForm } from "./HomeForms";
import s from "../dashboard.module.css";

export function HomeView() {
  const { state } = useContent();
  const { openDrawer } = useOwnerDrawer();

  return (
    <div className={s.page}>
      <div className={s.lead}>
        <div>
          <h2>Home CMS</h2>
          <p>Hero copy, ticker, and which landing sections are shown (and in what order).</p>
        </div>
        <div className={s.actions}>
          <Button
            variant="primary"
            onClick={() => openDrawer({
              title: "Edit hero & ticker",
              eyebrow: "Home",
              width: 480,
              content: <HomeHeroForm />,
            })}
          >
            Edit hero
          </Button>
        </div>
      </div>

      <div className={s.card}>
        <div className={s.cardHead}><h3>Hero preview</h3></div>
        <dl className={s.facts}>
          <div><dt>Ticker</dt><dd>{state.home.tickerText}</dd></div>
          <div><dt>CTA</dt><dd>{state.home.tickerCtaLabel}</dd></div>
          <div><dt>Line 1</dt><dd>{state.home.heroLine1}</dd></div>
          <div><dt>Line 2</dt><dd>{state.home.heroLine2}</dd></div>
        </dl>
      </div>

      <div className={s.card}>
        <div className={s.cardHead}><h3>Sections</h3></div>
        <div className={s.tableWrap}>
          <table className={s.table}>
            <thead>
              <tr>
                <th>Order</th>
                <th>Key</th>
                <th>Title</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {state.home.sections.map((sec) => (
                <tr key={sec.id}>
                  <td className="num">{sec.sortOrder}</td>
                  <td className="num">{sec.key}</td>
                  <td><strong>{sec.title}</strong></td>
                  <td><Badge tone={sec.visible ? "green" : "red"} shape="pill">{sec.visible ? "Visible" : "Hidden"}</Badge></td>
                  <td>
                    <div className={s.rowActions}>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => openDrawer({
                          title: "Edit section",
                          eyebrow: "Home",
                          width: 440,
                          content: <HomeSectionForm section={sec} />,
                        })}
                      >
                        Edit
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
