"use client";

import { useState, type FormEvent } from "react";
import { Button, Input, useToast } from "@/components/ui";
import { useOwnerDrawer } from "../DrawerProvider";
import { useContent } from "./ContentStore";
import { newId, type CategoryRelaxRow, type JeecurvePoint } from "./dummy-content";
import s from "../dashboard.module.css";

export function CategoryRelaxForm({ initial }: { initial?: CategoryRelaxRow }) {
  const { state, setPredictor } = useContent();
  const { closeDrawer } = useOwnerDrawer();
  const { show } = useToast();
  const [loading, setLoading] = useState(false);

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const category = String(fd.get("category") || "").trim();
    if (!category) { show("Category is required.", "red"); return; }
    const row: CategoryRelaxRow = {
      id: initial?.id ?? newId("cr"),
      category,
      rankMult: Number(fd.get("rankMult")) || 1,
      relax: Number(fd.get("relax")) || 0,
    };
    setLoading(true);
    const list = initial
      ? state.predictor.categoryRelax.map((r) => (r.id === initial.id ? row : r))
      : [...state.predictor.categoryRelax, row];
    setPredictor({ ...state.predictor, categoryRelax: list });
    show(initial ? "Category row updated." : "Category row added.", "green");
    setLoading(false);
    closeDrawer();
  };

  return (
    <form className={s.drawerForm} onSubmit={onSubmit}>
      <div className={s.formGrid}>
        <Input className={s.full} label="Category" name="category" defaultValue={initial?.category} required />
        <Input label="Rank multiplier" name="rankMult" type="number" step="0.1" defaultValue={initial?.rankMult ?? 1} />
        <Input label="Relax" name="relax" type="number" step="0.1" defaultValue={initial?.relax ?? 0} />
      </div>
      <div className={s.formActions}>
        <Button type="button" variant="ghost" onClick={closeDrawer}>Cancel</Button>
        <Button type="submit" variant="primary" loading={loading}>{initial ? "Save" : "Add"}</Button>
      </div>
    </form>
  );
}

export function JeecurveForm({ initial }: { initial?: JeecurvePoint }) {
  const { state, setPredictor } = useContent();
  const { closeDrawer } = useOwnerDrawer();
  const { show } = useToast();
  const [loading, setLoading] = useState(false);

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const marks = Number(fd.get("marks"));
    const percentile = Number(fd.get("percentile"));
    if (Number.isNaN(marks) || Number.isNaN(percentile)) {
      show("Marks and percentile are required.", "red");
      return;
    }
    const row: JeecurvePoint = {
      id: initial?.id ?? newId("jee"),
      marks,
      percentile,
    };
    setLoading(true);
    const list = initial
      ? state.predictor.jeeCurve.map((p) => (p.id === initial.id ? row : p))
      : [...state.predictor.jeeCurve, row].sort((a, b) => b.marks - a.marks);
    setPredictor({ ...state.predictor, jeeCurve: list });
    show(initial ? "Curve point updated." : "Curve point added.", "green");
    setLoading(false);
    closeDrawer();
  };

  return (
    <form className={s.drawerForm} onSubmit={onSubmit}>
      <div className={s.formGrid}>
        <Input label="Marks" name="marks" type="number" defaultValue={initial?.marks} required />
        <Input label="Percentile" name="percentile" type="number" step="0.01" defaultValue={initial?.percentile} required />
      </div>
      <div className={s.formActions}>
        <Button type="button" variant="ghost" onClick={closeDrawer}>Cancel</Button>
        <Button type="submit" variant="primary" loading={loading}>{initial ? "Save" : "Add"}</Button>
      </div>
    </form>
  );
}

export function CandidatesForm() {
  const { state, setPredictor } = useContent();
  const { closeDrawer } = useOwnerDrawer();
  const { show } = useToast();
  const [loading, setLoading] = useState(false);

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const jeeCandidates = Number(fd.get("jeeCandidates"));
    if (!jeeCandidates || jeeCandidates < 1) {
      show("Enter a valid candidate count.", "red");
      return;
    }
    setLoading(true);
    setPredictor({ ...state.predictor, jeeCandidates });
    show("Candidate count updated.", "green");
    setLoading(false);
    closeDrawer();
  };

  return (
    <form className={s.drawerForm} onSubmit={onSubmit}>
      <div className={s.formGrid}>
        <Input
          className={s.full}
          label="JEE Main candidates"
          name="jeeCandidates"
          type="number"
          defaultValue={state.predictor.jeeCandidates}
          required
        />
      </div>
      <div className={s.formActions}>
        <Button type="button" variant="ghost" onClick={closeDrawer}>Cancel</Button>
        <Button type="submit" variant="primary" loading={loading}>Save</Button>
      </div>
    </form>
  );
}
