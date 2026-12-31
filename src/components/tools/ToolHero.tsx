import type { ReactNode } from "react";
import { Icon, type IconName } from "@/components/ui";
import s from "./ToolHero.module.css";

/**
 * The gradient banner at the top of every tool page (Predictor, Rankings, Compare, Shortlist): a pill eyebrow with
 * an icon, a large title with one gradient-highlighted word, and a lede. `right` is for a page-level control that
 * belongs in the banner, such as Predictor's College/Rank segmented switch — it keeps its own width and sits
 * bottom-aligned with the text block on wide screens, and wraps below it on narrow ones. The eyebrow is optional:
 * Predictor leaves it out because its switch already names the tool.
 */
export function ToolHero({ icon, eyebrow, title, description, right, className }: {
  icon?: IconName; eyebrow?: string; title: ReactNode; description?: ReactNode; right?: ReactNode; className?: string;
}) {
  return (
    <header className={className ? `${s.hero} ${className}` : s.hero}>
      <div className={s.heroText}>
        {eyebrow && <span className={s.eyebrow}>{icon && <Icon name={icon} size={14} />}{eyebrow}</span>}
        <h1 className={s.title}>{title}</h1>
        {description && <p className={s.lede}>{description}</p>}
      </div>
      {right && <div className={s.heroRight}>{right}</div>}
    </header>
  );
}
