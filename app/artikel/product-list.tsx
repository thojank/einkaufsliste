"use client";
import { useOptimistic, useState, useTransition } from "react";
import type { Product } from "@/lib/suggest";
import { fold, topicOrder } from "@/lib/topics";
import { addItems } from "../actions";

type Props = { products: Product[]; topics: string[]; open: string[] };

export function ProductList({ products, topics, open }: Props) {
  const [filter, setFilter] = useState("");
  const [error, setError] = useState<string>();
  const [, startTransition] = useTransition();
  const [onList, add] = useOptimistic(open.map(fold), (names, name: string) => [...names, fold(name)]);

  const query = fold(filter);
  const visible = products.filter((p) => [p.name, ...p.aliases].some((name) => fold(name).includes(query)));
  const byTopic = topicOrder(topics);
  const groups = [...Map.groupBy(visible, (p) => p.topic)].sort(([a], [b]) => byTopic(a, b));

  function put(name: string) {
    startTransition(async () => {
      add(name);
      try {
        setError((await addItems(name, true)).error);
      } catch {
        setError("Keine Verbindung. Es wurde nichts eingetragen.");
      }
    });
  }

  return (
    <>
      <p className="quiet">Antippen setzt den Artikel auf die Liste.</p>
      <input
        type="search"
        aria-label="Artikel suchen"
        placeholder="Suchen"
        value={filter}
        onChange={(event) => setFilter(event.target.value)}
      />
      <p role="status" className="alert">{error}</p>
      {groups.length === 0 && <p className="quiet">Kein Artikel gefunden.</p>}
      {groups.map(([topic, items]) => (
        <details key={`${topic}-${query !== ""}`} className="group" open={query !== ""}>
          <summary>{topic} ({items.length})</summary>
          <div className="chips">
            {items.map(({ name }) => {
              const there = onList.includes(fold(name));
              return (
                <button key={name} type="button" className="plain" disabled={there} onClick={() => put(name)}>
                  {there && <span aria-hidden="true">✓ </span>}
                  {name}
                  {there && <span className="hidden"> steht auf der Liste</span>}
                </button>
              );
            })}
          </div>
        </details>
      ))}
    </>
  );
}
