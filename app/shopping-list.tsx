"use client";
import { useRouter } from "next/navigation";
import { Suspense, use, useEffect, useOptimistic, useState, useTransition } from "react";
import { Checkbox } from "@thojank/rausch-vianne-react";
import type { Item } from "@/lib/items";
import type { Offer } from "@/lib/offer-match";
import { offerLink } from "@/lib/offers";
import { topicOrder } from "@/lib/topics";
import { type FormState, setDone, setTopic } from "./actions";
import {
  Accordion, Banner, Button, EmptyState, Icon, IconButton, List, Menu, MenuItem, MenuLabel, Section,
} from "./vianne";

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

/** So lange läuft das Zuklappen einer Zeile, siehe .collapse in globals.css. */
const LEAVE_MS = 650;

/** Mit der Tastatur geht es nach dem Zuklappen beim nächsten Artikel weiter. */
function focusNext(box: HTMLInputElement) {
  const boxes = [...document.querySelectorAll<HTMLInputElement>("main input[type=checkbox]")];
  const next = boxes[boxes.indexOf(box) + 1];
  setTimeout(() => document.activeElement === box && next?.focus(), LEAVE_MS);
}

type Props = { open: Item[]; done: Item[]; topics: string[]; offers: Offers };

export function ShoppingList({ open, done, topics, offers }: Props) {
  const router = useRouter();
  const [error, setError] = useState<string>();
  const [, startTransition] = useTransition();
  // Zeigt das Umschalten sofort. Schlägt es fehl, springt der Eintrag zurück.
  const [toggled, toggle] = useOptimistic<string[], string>([], (ids, id) => [...ids, id]);

  // Nur was später dazukommt, klappt auf, nicht die ganze Liste beim Öffnen.
  const [known] = useState(() => new Set([...open, ...done].map((item) => item.id)));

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
        // Die neue Liste erscheint erst nach der Aktion. So kann die Zeile vorher in Ruhe zuklappen.
        const [result] = await Promise.all([action(), id && new Promise((done) => setTimeout(done, LEAVE_MS))]);
        setError(result.error);
      } catch {
        setError("Keine Verbindung. Es wurde nichts geändert.");
      }
    });
  }

  const byTopic = topicOrder(topics);
  const groups = [...Map.groupBy(open, (item) => item.topic)].sort(([a], [b]) => byTopic(a, b));
  const choices = [...new Set([...topics, ...open.map((item) => item.topic)])].sort(byTopic);

  const row = (item: Item) => {
    const leaving = toggled.includes(item.id);
    const isDone = (item.done_at !== null) !== leaving;
    return (
      <li key={item.id} className="collapse" data-leaving={leaving} data-new={!known.has(item.id)}>
        <div className="item" data-done={isDone}>
          <Checkbox
            size="large"
            checked={isDone}
            onChange={(event) => {
              if (event.target.matches(":focus-visible")) focusNext(event.target);
              run(() => setDone(item.id, item.done_at === null), item.id);
            }}
          >
            <span className="item-name">{item.name}</span>
            {item.note && <small>{item.note}</small>}
          </Checkbox>
          <span className="item-actions">
            {item.link && <Button variant="link" size="small" href={item.link} target="_blank" rel="noreferrer">Link</Button>}
            {!item.done_at && (
              <>
                <Button
                  variant="link"
                  href={offerLink(item.name)}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={`Angebote für ${item.name} bei MeinProspekt`}
                >
                  %
                </Button>
                <Menu
                  align="end"
                  trigger={
                    <IconButton aria-label={`Thema für ${item.name} ändern`}><Icon iconName="ellipsis-vertical" /></IconButton>
                  }
                >
                  <MenuLabel>Thema</MenuLabel>
                  {choices.map((topic) => (
                    <MenuItem
                      key={topic}
                      iconName={topic === item.topic ? "check" : undefined}
                      onSelect={() => run(() => setTopic(item.id, topic))}
                    >
                      {topic}
                    </MenuItem>
                  ))}
                </Menu>
              </>
            )}
          </span>
          {!item.done_at && (
            <Suspense>
              <ItemOffers id={item.id} offers={offers} />
            </Suspense>
          )}
        </div>
      </li>
    );
  };

  return (
    <>
      {error && <Banner kind="error" title={error} live />}
      {groups.length === 0 && <EmptyState title="Nichts offen">Schreib oben, was Ihr braucht.</EmptyState>}
      {groups.length > 0 && (
        <div>
          {groups.map(([topic, items]) => (
            <div
              key={topic}
              className="collapse"
              // Mit dem letzten Artikel verschwindet auch das Thema.
              data-leaving={items.every((item) => toggled.includes(item.id))}
              data-new={items.every((item) => !known.has(item.id))}
            >
              <div>
                <Section title={topic} className="group">
                  <div className="panel"><List aria-label={topic}>{items.map(row)}</List></div>
                </Section>
              </div>
            </div>
          ))}
        </div>
      )}

      {open.length > 0 && (
        <p className="help">
          Preise von Aldi Nord, Denns, Penny und Netto: Angebote über{" "}
          <a href="https://www.prijsprofeet.de" target="_blank" rel="noreferrer">PrijsProfeet</a>.
          {" "}% sucht bei MeinProspekt, auch bei Lidl, Rewe und anderen.
        </p>
      )}

      {done.length > 0 && (
        <Accordion
          headingLevel={2}
          items={[{
            value: "done",
            title: "Zuletzt abgehakt",
            content: <List aria-label="Zuletzt abgehakt">{done.map(row)}</List>,
          }]}
        />
      )}
    </>
  );
}
