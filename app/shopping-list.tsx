"use client";
import { useRouter } from "next/navigation";
import { Suspense, use, useEffect, useOptimistic, useState, useTransition } from "react";
import type { Item } from "@/lib/items";
import type { Offer } from "@/lib/offer-match";
import { offerLink } from "@/lib/offers";
import { topicOrder } from "@/lib/topics";
import { type FormState, setDone, setTopic } from "./actions";

type Offers = Promise<Record<string, Offer[]>>;

const euro = new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR" });
const day = new Intl.DateTimeFormat("de-DE", {
  weekday: "short", day: "numeric", month: "numeric", timeZone: "UTC",
});

function ItemOffers({ id, offers }: { id: string; offers: Offers }) {
  const found = use(offers)[id] ?? [];
  return found.map((offer) => {
    const price = offer.bundle
      ? `${offer.bundle.quantity} für ${euro.format(offer.bundle.price)}`
      : euro.format(offer.price);
    const text = (
      <>
        <strong>{offer.chain} {price}</strong>
        {offer.until && ` bis ${day.format(new Date(offer.until))}`}
        <small>{offer.brand && !offer.name.toLowerCase().includes(offer.brand.toLowerCase()) && `${offer.brand} `}{offer.name}</small>
      </>
    );
    return offer.url ? (
      <a key={offer.chain} className="offer" href={offer.url} target="_blank" rel="noreferrer">{text}</a>
    ) : (
      <span key={offer.chain} className="offer">{text}</span>
    );
  });
}

type Props = { open: Item[]; done: Item[]; topics: string[]; offers: Offers };

export function ShoppingList({ open, done, topics, offers }: Props) {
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
          <a
            className="offers"
            href={offerLink(item.name)}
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
        {!item.done_at && (
          <Suspense>
            <ItemOffers id={item.id} offers={offers} />
          </Suspense>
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

      {open.length > 0 && (
        <p className="quiet">
          Preise von Aldi, Denns, Penny und Netto: Angebote über{" "}
          <a href="https://www.prijsprofeet.de" target="_blank" rel="noreferrer">PrijsProfeet</a>.
          {" "}% sucht bei MeinProspekt, auch bei Lidl, Rewe und anderen.
        </p>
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
