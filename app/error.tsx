"use client";
import { Button, EmptyState } from "./vianne";

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main>
      <EmptyState
        kind="fehler"
        size="seite"
        title="Das hat nicht geklappt"
        action={<Button variant="secondary" onClick={reset}>Noch einmal versuchen</Button>}
      >
        Die Liste ist gerade nicht erreichbar. Deine Einträge sind nicht verloren.
      </EmptyState>
    </main>
  );
}
