"use client";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useOptimistic, useState, useTransition } from "react";
import type { Item } from "@/lib/items";
import { compareTopics, TOPICS } from "@/lib/topics";
import { addItems, type FormState, setDone, setTopic } from "./actions";

export function ShoppingList({ open, done }: { open: Item[]; done: Item[] }) {
  const router = useRouter();
  const [addState, addAction, adding] = useActionState(addItems, {});
  const [error, setError] = useState<string>();
  const [, startTransition] = useTransition();
  // Zeigt das Umschalten sofort. Schlägt es fehl, springt der Eintrag zurück.
  const [toggled, toggle] = useOptimistic<string[], string>([], (ids, id) => [...ids, id]);

  // Einträge von anderen Geräten nachladen, solange die Seite sichtbar ist.
  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState === "visible") router.refresh();
    };
    const timer = setInterval(refresh, 20_000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [router]);

  function run(action: () => Promise<FormState>, id?: string) {
    startTransition(async () => {
      if (id) toggle(id);
      try {
        setError((await action()).error);
      } catch {
        setError("Keine Verbindung. Es wurde nichts geändert.");
      }
    });
  }

  const groups = [...Map.groupBy(open, (item) => item.topic)].sort(([a], [b]) => compareTopics(a, b));
  const topics = [...new Set([...TOPICS, ...open.map((item) => item.topic)])].sort(compareTopics);

  const row = (item: Item) => {
    const isDone = (item.done_at !== null) !== toggled.includes(item.id);
    return (
      <li key={item.id} className={isDone ? "done" : undefined}>
        <button
          type="button"
          className="item"
          role="checkbox"
          aria-checked={isDone}
          onClick={() => run(() => setDone(item.id, item.done_at === null), item.id)}
        >
          <span className="box" aria-hidden="true">{isDone && "✓"}</span>
          <span>
            <span className="name">{item.name}</span>
            {item.note && <small>{item.note}</small>}
          </span>
        </button>
        {item.link && <a href={item.link} target="_blank" rel="noreferrer">Link</a>}
        {!item.done_at && (
          <select
            className="topic"
            aria-label={`Thema für ${item.name}`}
            value={item.topic}
            onChange={(event) => run(() => setTopic(item.id, event.target.value))}
          >
            {topics.map((topic) => <option key={topic}>{topic}</option>)}
          </select>
        )}
      </li>
    );
  };

  return (
    <>
      <form action={addAction} className="add">
        <input
          name="text"
          aria-label="Neue Artikel"
          placeholder="Milch, Brot und Spachtel"
          autoComplete="off"
          enterKeyHint="done"
          required
          maxLength={1000}
        />
        <button disabled={adding}>Eintragen</button>
      </form>
      <p role="status" className="alert">{addState.error ?? error}</p>

      {groups.length === 0 && <p className="quiet">Nichts offen. Schreib oben, was Ihr braucht.</p>}
      {groups.map(([topic, items]) => (
        <section key={topic} aria-label={topic}>
          <h2>{topic}</h2>
          <ul className="list">{items.map(row)}</ul>
        </section>
      ))}

      {done.length > 0 && (
        <details>
          <summary>Zuletzt abgehakt</summary>
          <ul className="list">{done.map(row)}</ul>
        </details>
      )}
    </>
  );
}
