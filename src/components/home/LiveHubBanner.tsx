"use client";
import { useLiveForms } from "@/components/forms/LiveForms";
import { HubBanner } from "./HubBanner";

/** The Opportunity Hub heading: its badge and counts follow the same live data as the board below it. */
export function LiveHubBanner({ id, title, statsClassName }: { id: string; title: string; statsClassName?: string }) {
  const { groups, live, label } = useLiveForms();
  return (
    <HubBanner id={id} title={title} eyebrow={{ label, live }} icons={["clock", "bell"]}>
      {/* Read out only when a count changes. */}
      <ul className={statsClassName} aria-label="Forms by status" aria-live="polite" aria-atomic="true">
        <li data-tone="closing"><b>{groups.closing.length}</b> closing soon</li>
        <li data-tone="open"><b>{groups.open.length}</b> open now</li>
        <li data-tone="upcoming"><b>{groups.upcoming.length}</b> upcoming</li>
        <li data-tone="closed"><b>{groups.closed.length}</b> closed</li>
      </ul>
    </HubBanner>
  );
}
