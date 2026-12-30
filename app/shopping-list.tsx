"use client";
import { useRouter } from "next/navigation";
import { useEffect, useOptimistic, useState, useTransition } from "react";
import type { Item } from "@/lib/items";
import { offerLink } from "@/lib/offers";
import { topicOrder } from "@/lib/topics";
import { type FormState, setDone, setTopic } from "./actions";

export function ShoppingList({ open, done, topics }: { open: Item[]; done: Item[]; topics: string[] }) {
  const router = useRouter();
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

  const byTopic = topicOrder(topics);
  const groups = [...Map.groupBy(open, (item) => item.topic)].sort(([a], [b]) => byTopic(a, b));
  const choices = [...new Set([...topics, ...open.map((item) => item.topic)])].sort(byTopic);

  const row = (item: Item) => {
    const isDone = (item.done_at !== null) !== toggled.includes(item.id);
    const offers = item.done_at ? undefined : offerLink(item.name);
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
        {offers && (
          <a
            className="offers"
            href={offers}
            target="_blank"
            rel="noreferrer"
            aria-label={`Angebote für ${item.name} bei MeinProspekt`}
          >
            %
          </a>
        )}
        {!item.done_at && (
          <select
            className="topic"
            aria-label={`Thema für ${item.name}`}
            value={item.topic}
            onChange={(event) => run(() => setTopic(item.id, event.target.value))}
          >
            {choices.map((topic) => <option key={topic}>{topic}</option>)}
          </select>
        )}
      </li>
    );
  };

  return (
    <>
      <p role="status" className="alert">{error}</p>
      {groups.length === 0 && <p className="quiet">Nichts offen. Schreib oben, was Ihr braucht.</p>}
      {groups.map(([topic, items]) => (
        <section key={topic} aria-label={topic}>
          <h2>{topic}</h2>
          <ul className="list">{items.map(row)}</ul>
        </section>
      ))}

      {open.some((item) => offerLink(item.name)) && (
        <p className="quiet">% öffnet aktuelle Angebote bei MeinProspekt.</p>
      )}

      {done.length > 0 && (
        <details>
          <summary>Zuletzt abgehakt</summary>
          <ul className="list">{done.map(row)}</ul>
        </details>
      )}
    </>
  );
}
