"use client";
import { useOptimistic, useState, useTransition } from "react";
import type { Product } from "@/lib/suggest";
import { fold, topicOrder } from "@/lib/topics";
import { addItems } from "../actions";
import { Accordion, Banner, Button, EmptyState, Field, Icon, Input } from "../vianne";

type Props = { products: Product[]; topics: string[]; open: string[] };

export function ProductList({ products, topics, open }: Props) {
  const [filter, setFilter] = useState("");
  const [opened, setOpened] = useState<string[]>([]);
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
      <Field label="Artikel suchen">
        <Input type="search" value={filter} onChange={(event) => setFilter(event.target.value)} />
      </Field>
      {error && <Banner kind="error" title={error} live />}
      {groups.length === 0 && <EmptyState kind="kein-treffer" title="Kein Artikel gefunden" />}
      {groups.length > 0 && (
        <Accordion
          headingLevel={2}
          // Beim Suchen stehen alle Treffer offen, danach wieder nur die selbst geöffneten Themen.
          value={query ? groups.map(([topic]) => topic) : opened}
          onValueChange={(value) => !query && setOpened(value)}
          items={groups.map(([topic, items]) => ({
            value: topic,
            title: topic,
            aside: `${items.length} Artikel`,
            content: (
              <div className="chips">
                {items.map(({ name }) => {
                  const there = onList.includes(fold(name));
                  return (
                    <Button
                      key={name}
                      variant="secondary"
                      iconStart={<Icon iconName={there ? "check" : "plus"} />}
                      disabled={there}
                      aria-label={there ? `${name} steht auf der Liste` : undefined}
                      onClick={() => put(name)}
                    >
                      {name}
                    </Button>
                  );
                })}
              </div>
            ),
          }))}
        />
      )}
    </>
  );
}
