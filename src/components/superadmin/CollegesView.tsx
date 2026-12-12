"use client";

import { useCallback, useState } from "react";
import { Button } from "@/components/ui";
import { CollegeTable } from "./CollegeTable";
import { OnboardForm } from "./OnboardForm";
import { useOwnerDrawer } from "./DrawerProvider";
import { colleges, type DummyCollege } from "./dummy-data";
import s from "./dashboard.module.css";

export function CollegesView({ rows = colleges }: { rows?: DummyCollege[] }) {
  const { openDrawer } = useOwnerDrawer();
  const [flash, setFlash] = useState(false);

  const openOnboard = useCallback((mode: "new" | "edit" | "complete" = "new") => {
    const titles = {
      new: { title: "Onboard a college", eyebrow: "Colleges", description: "Add a partner institution. Demo submit only for now." },
      edit: { title: "Edit college", eyebrow: "Colleges", description: "Update partnership details (demo)." },
      complete: { title: "Complete onboarding", eyebrow: "Colleges", description: "Finish the pending college setup (demo)." },
    } as const;
    const t = titles[mode];
    openDrawer({
      ...t,
      width: 480,
      content: (
        <OnboardForm
          onDone={() => {
            setFlash(true);
            window.setTimeout(() => setFlash(false), 4000);
          }}
        />
      ),
    });
  }, [openDrawer]);

  return (
    <div className={s.page}>
      <div className={s.lead}>
        <div>
          <h2>College onboard</h2>
          <p>Partner and pending colleges. Open onboard in the drawer to add a new institution.</p>
        </div>
        <div className={s.actions}>
          <Button variant="primary" iconLeft="cap" onClick={() => openOnboard("new")}>Onboard college</Button>
        </div>
      </div>

      {flash && (
        <p className={s.flash} role="status">
          College onboard request saved (demo). It will show in this list once the API is wired.
        </p>
      )}

      <div className={s.card}>
        <CollegeTable rows={rows} onAction={(mode) => openOnboard(mode)} />
      </div>
    </div>
  );
}
