"use client";

import { useState } from "react";
import { Button } from "@/components/ui";
import { useOwnerDrawer } from "../DrawerProvider";
import { useContent } from "./ContentStore";
import { CandidatesForm, CategoryRelaxForm, JeecurveForm } from "./PredictorForms";
import type { CategoryRelaxRow, JeecurvePoint } from "./dummy-content";
import s from "../dashboard.module.css";

export function PredictorView() {
  const { state } = useContent();
  const { openDrawer } = useOwnerDrawer();
  const [tab, setTab] = useState<"relax" | "curve">("relax");

  const openRelax = (initial?: CategoryRelaxRow) => openDrawer({
    title: initial ? "Edit category relax" : "Add category relax",
    eyebrow: "Predictor",
    width: 440,
    content: <CategoryRelaxForm initial={initial} />,
  });

  const openCurve = (initial?: JeecurvePoint) => openDrawer({
    title: initial ? "Edit curve point" : "Add curve point",
    eyebrow: "Predictor",
    width: 440,
    content: <JeecurveForm initial={initial} />,
  });

  const openCandidates = () => openDrawer({
    title: "JEE candidates",
    eyebrow: "Predictor",
    width: 400,
    content: <CandidatesForm />,
  });

  return (
    <div className={s.page}>
      <div className={s.lead}>
        <div>
          <h2>Predictor</h2>
          <p>Category relax table, JEE marks→percentile curve, and candidate count.</p>
        </div>
        <div className={s.actions}>
          <Button variant="ghost" onClick={openCandidates}>
            Candidates: {state.predictor.jeeCandidates.toLocaleString("en-IN")}
          </Button>
          <Button variant="primary" onClick={() => (tab === "relax" ? openRelax() : openCurve())}>
            {tab === "relax" ? "Add category" : "Add point"}
          </Button>
        </div>
      </div>

      <nav className={s.subNav} aria-label="Predictor tabs">
        <button type="button" className={s.subNavLink} aria-current={tab === "relax" ? "page" : undefined} onClick={() => setTab("relax")}>
          Category relax
        </button>
        <button type="button" className={s.subNavLink} aria-current={tab === "curve" ? "page" : undefined} onClick={() => setTab("curve")}>
          JEE curve
        </button>
      </nav>

      <div className={s.card}>
        {tab === "relax" ? (
          <div className={s.tableWrap}>
            <table className={s.table}>
              <thead>
                <tr>
                  <th>Category</th>
                  <th>Rank mult</th>
                  <th>Relax</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {state.predictor.categoryRelax.map((r) => (
                  <tr key={r.id}>
                    <td><strong>{r.category}</strong></td>
                    <td className="num">{r.rankMult}</td>
                    <td className="num">{r.relax}</td>
                    <td><div className={s.rowActions}><Button size="sm" variant="ghost" onClick={() => openRelax(r)}>Edit</Button></div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className={s.tableWrap}>
            <table className={s.table}>
              <thead>
                <tr>
                  <th>Marks</th>
                  <th>Percentile</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {state.predictor.jeeCurve.map((p) => (
                  <tr key={p.id}>
                    <td className="num">{p.marks}</td>
                    <td className="num">{p.percentile}</td>
                    <td><div className={s.rowActions}><Button size="sm" variant="ghost" onClick={() => openCurve(p)}>Edit</Button></div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
