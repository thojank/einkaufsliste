"use client";

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <>
      <h1>Das hat nicht geklappt</h1>
      <p>Die Liste ist gerade nicht erreichbar. Deine Einträge sind nicht verloren.</p>
      <button type="button" onClick={reset}>Noch einmal versuchen</button>
    </>
  );
}
