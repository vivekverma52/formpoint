"use client";
import { Button, Container, EmptyState } from "@/components/ui";

/** Shown when the exam service can't be reached (failures are never cached as pages). */
export default function ExamsError({ reset }: { error: Error; reset: () => void }) {
  return (
    <Container>
      <div style={{ padding: "64px 0" }}>
        <EmptyState
          title="The exam catalog is temporarily unavailable."
          description="Please try again in a few minutes."
          action={<Button variant="primary" onClick={reset}>Try again</Button>}
        />
      </div>
    </Container>
  );
}
