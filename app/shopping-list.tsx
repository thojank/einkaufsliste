"use client";
import {
  type CollisionDetection, DndContext, DragOverlay, MouseSensor, pointerWithin, TouchSensor,
  useDraggable, useDroppable, useSensor, useSensors,
} from "@dnd-kit/core";
import { useRouter } from "next/navigation";
import {
  type PointerEvent, type ReactNode, type SyntheticEvent,
  Suspense, use, useEffect, useOptimistic, useRef, useState, useTransition,
} from "react";
import { Checkbox } from "@thojank/rausch-vianne-react";
import type { Item } from "@/lib/items";
import type { Offer } from "@/lib/offer-match";
import { offerLink } from "@/lib/offers";
import { photoUrl } from "@/lib/photos";
import { topicOrder } from "@/lib/topics";
import type { View, ViewPart } from "@/lib/view";
import { type FormState, setDone, setTopic, setView } from "./actions";
import { ItemDetails } from "./item-details";
import {
  Accordion, Banner, Button, EmptyState, Icon, IconButton, List, Menu, MenuItem, MenuLabel, Section, Switch,
} from "./vianne";

type Offers = Promise<Record<string, Offer[]>>;

const euro = new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR" });
const day = new Intl.DateTimeFormat("de-DE", {
  weekday: "short", day: "numeric", month: "numeric", timeZone: "UTC",
});

/** Klappt Zusätze unter dem Namen weich auf und zu. */
function Fold({ open, late = false, children }: { open: boolean; late?: boolean; children: ReactNode }) {
  return <div className="fold" data-open={open} data-late={late} inert={!open}><div>{children}</div></div>;
}

function ItemOffers({ id, offers, open }: { id: string; offers: Offers; open: boolean }) {
  const found = use(offers)[id] ?? [];
  if (found.length === 0) return null;
  const rows = found.map((offer) => {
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
  return <Fold open={open} late>{rows}</Fold>;
}

/** So lange läuft das Zuklappen einer Zeile, siehe .collapse in globals.css. */
const LEAVE_MS = 650;

/** Mit der Tastatur geht es nach dem Zuklappen beim nächsten Artikel weiter. */
function focusNext(box: HTMLInputElement) {
  const boxes = [...document.querySelectorAll<HTMLInputElement>("main input[type=checkbox]")];
  const next = boxes[boxes.indexOf(box) + 1];
  setTimeout(() => document.activeElement === box && next?.focus(), LEAVE_MS);
}

/** Das Loslassen nach Ziehen oder Wischen soll den Artikel nicht auch noch öffnen. */
function swallowClicks() {
  const swallow = (event: Event) => {
    event.preventDefault();
    event.stopPropagation();
  };
  window.addEventListener("click", swallow, true);
  return () => void setTimeout(() => window.removeEventListener("click", swallow, true), 50);
}

/** Am linken Rand gehört das Wischen dem iPhone, es blättert dort zurück. */
const EDGE = 24;
/** Ab hier steht fest, ob gewischt oder gerollt wird. Mehr als die Toleranz beim Halten, sonst begänne beides. */
const DECIDE = 10;

type Swipe = { label: string; act: () => void };

/** Wischen mit dem Finger ist nur eine Abkürzung. Kästchen und Menü führen zum selben Ziel. */
function useSwipe(blocked: boolean, right?: Swipe, left?: Swipe) {
  const start = useRef<{ x: number; y: number; release?: () => void }>(null);
  const [offset, setOffset] = useState(0);
  const [side, setSide] = useState<"right" | "left">();
  const [armed, setArmed] = useState(false);

  const measure = (event: PointerEvent, from: { x: number }) => {
    const x = event.clientX - from.x;
    const action = x > 0 ? right : left;
    return { x, action, far: Boolean(action) && Math.abs(x) > event.currentTarget.clientWidth * 0.3 };
  };

  function finish(event?: PointerEvent) {
    const from = start.current;
    start.current = null;
    if (!from?.release) return;
    from.release();
    setOffset(0);
    // Die Fläche dahinter bleibt, bis die Zeile zurück ist.
    setTimeout(() => !start.current?.release && setSide(undefined), 300);
    if (!event) return;
    const { action, far } = measure(event, from);
    if (far) action?.act();
  }

  return {
    offset, side, armed,
    label: (side === "right" ? right : left)?.label,
    handlers: {
      onPointerDown(event: PointerEvent) {
        const inside = event.currentTarget.contains(event.target as Element);
        if (event.pointerType !== "touch" || !event.isPrimary || !inside || event.clientX < EDGE) return;
        start.current = { x: event.clientX, y: event.clientY };
      },
      onPointerMove(event: PointerEvent) {
        const from = start.current;
        if (!from || !event.isPrimary) return;
        if (blocked) return finish();
        const { x, action, far } = measure(event, from);
        if (!from.release) {
          const y = event.clientY - from.y;
          if (Math.hypot(x, y) < DECIDE) return;
          if (Math.abs(x) <= Math.abs(y) || !action) return void (start.current = null);
          from.release = swallowClicks();
          event.currentTarget.setPointerCapture(event.pointerId);
        }
        setSide(x > 0 ? "right" : "left");
        setOffset(action ? x : 0);
        setArmed(far);
      },
      onPointerUp: (event: PointerEvent) => finish(event),
      onPointerCancel: () => finish(),
    },
  };
}

/** Zeile zum Ziehen und Wischen. Ohne Maus und Finger führt das Menü „Thema“ zum selben Ziel. */
function Grab({ id, disabled, done, right, left, children }: {
  id: string; disabled: boolean; done: boolean; right?: Swipe; left?: Swipe; children: ReactNode;
}) {
  const { setNodeRef, listeners, isDragging } = useDraggable({ id, disabled });
  const swipe = useSwipe(isDragging, right, left);
  // Links und das Menü behalten ihr eigenes Verhalten. Das offene Menü liegt nur für React in der Zeile, nicht im Dokument.
  const start = (name: "onMouseDown" | "onTouchStart") => (event: SyntheticEvent) => {
    const target = event.target as Element;
    if (event.currentTarget.contains(target) && !target.closest("a, .item-actions")) listeners?.[name]?.(event);
  };
  return (
    <div className="swipe" data-side={swipe.side}>
      {swipe.side && (
        <div className="behind" data-armed={swipe.armed} aria-hidden="true">
          <Icon iconName={swipe.side === "right" ? "check" : "folder-input"} />
          {swipe.armed ? <strong>{swipe.label}</strong> : swipe.label}
        </div>
      )}
      <div
        ref={setNodeRef}
        className="item"
        data-done={done}
        data-grab={!disabled}
        data-dragging={isDragging}
        data-swiping={swipe.offset !== 0}
        style={swipe.offset ? { transform: `translateX(${swipe.offset}px)` } : undefined}
        onMouseDown={start("onMouseDown")}
        onTouchStart={start("onTouchStart")}
        {...swipe.handlers}
      >
        {children}
      </div>
    </div>
  );
}

/** Ziel beim Ziehen: ein Thema in der Liste oder ein leeres Thema in der Leiste unten. */
function Drop({ topic, tray = false, children }: { topic: string; tray?: boolean; children: ReactNode }) {
  const { setNodeRef, isOver } = useDroppable({ id: `${tray ? "leer" : "liste"}:${topic}`, data: { topic, tray } });
  return <div ref={setNodeRef} className={tray ? "tray-topic" : "drop"} data-over={isOver}>{children}</div>;
}

/** Leiste mit den Themen, die gerade leer sind und deshalb in der Liste fehlen. */
function Tray({ topics }: { topics: string[] }) {
  const { setNodeRef } = useDroppable({ id: "leiste" });
  return (
    <div ref={setNodeRef} className="tray">
      <p className="help">Weitere Themen</p>
      <div className="chips">
        {topics.map((topic) => <Drop key={topic} topic={topic} tray>{topic}</Drop>)}
      </div>
    </div>
  );
}

/** Es zählt, wo der Finger ist. Die Leiste verdeckt die Liste und geht deshalb vor. */
const underPointer: CollisionDetection = (args) => {
  const hits = pointerWithin(args);
  const chip = hits.filter((hit) => String(hit.id).startsWith("leer:"));
  const tray = hits.filter((hit) => hit.id === "leiste");
  return chip.length ? chip : tray.length ? tray : hits;
};

/** Rollt die Seite, wenn der Finger oben oder knapp über der Leiste ist. Vom Paket kommt das nur für den Fensterrand. */
function useEdgeScroll(active: boolean) {
  useEffect(() => {
    if (!active) return;
    const zone = 80;
    let y: number | undefined;
    let frame = 0;
    const follow = (event: MouseEvent | TouchEvent) => {
      y = "touches" in event ? event.touches[0]?.clientY : event.clientY;
    };
    const step = () => {
      const bottom = document.querySelector(".tray")?.getBoundingClientRect().top ?? innerHeight;
      const top = Math.max(document.querySelector(".add")?.getBoundingClientRect().bottom ?? 0, 0);
      if (y !== undefined && y < bottom && y > bottom - zone) scrollBy(0, (y - bottom + zone) / 6);
      else if (y !== undefined && y < top + zone / 2) scrollBy(0, Math.max(y - top - zone / 2, -zone) / 6);
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    window.addEventListener("mousemove", follow, true);
    window.addEventListener("touchmove", follow, true);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("mousemove", follow, true);
      window.removeEventListener("touchmove", follow, true);
    };
  }, [active]);
}

type Change = { id: string; topic?: string };
type Props = { open: Item[]; done: Item[]; topics: string[]; view: View; offers: Offers };

export function ShoppingList({ open, done, topics, view, offers }: Props) {
  const router = useRouter();
  const [error, setError] = useState<string>();
  const [, startTransition] = useTransition();
  // Zeigt Abhaken und Verschieben sofort. Schlägt es fehl, springt der Eintrag zurück.
  const [changes, change] = useOptimistic<Change[], Change>([], (all, next) => [...all, next]);
  const toggled = changes.filter((c) => !c.topic).map((c) => c.id);
  const moved = new Map(changes.flatMap((c) => (c.topic ? [[c.id, c.topic] as const] : [])));

  const [shown, showPart] = useOptimistic<View, Partial<View>>(view, (all, next) => ({ ...all, ...next }));

  const [detailed, setDetailed] = useState<string>();
  const [menu, setMenu] = useState<string>();
  const [dragged, setDragged] = useState<string>();
  const [target, setTarget] = useState<string>();
  const [dropped, setDropped] = useState(false);
  useEdgeScroll(dragged !== undefined);
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 8 } }),
    // Erst nach kurzem Halten, sonst ließe sich die Liste nicht mehr rollen.
    useSensor(TouchSensor, { activationConstraint: { delay: 250, tolerance: 8 } }),
  );
  useEffect(() => (dragged ? swallowClicks() : undefined), [dragged]);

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

  function run(action: () => Promise<FormState>, show: () => void) {
    startTransition(async () => {
      show();
      try {
        // Die neue Liste erscheint erst nach der Aktion. So kann die Zeile vorher in Ruhe zuklappen.
        const [result] = await Promise.all([action(), new Promise((done) => setTimeout(done, LEAVE_MS))]);
        setError(result.error);
      } catch {
        setError("Keine Verbindung. Es wurde nichts geändert.");
      }
    });
  }

  function move(item: Item, topic: string) {
    // Die Zeile entsteht im neuen Thema neu, deshalb schließt sich das Menü nicht von allein.
    setMenu(undefined);
    if (topic !== item.topic) run(() => setTopic(item.id, topic), () => change({ id: item.id, topic }));
  }

  function toggleView(part: ViewPart, on: boolean) {
    run(() => setView(part, on), () => showPart({ [part]: on }));
  }

  // Ein verschobener Artikel klappt am alten Platz zu und gleichzeitig am neuen auf.
  type Row = Item & { gone?: boolean };
  const rows = open.flatMap((item): Row[] => {
    const topic = moved.get(item.id);
    return topic && topic !== item.topic ? [{ ...item, gone: true }, { ...item, topic }] : [item];
  });
  const isLeaving = (item: Row) => Boolean(item.gone) || toggled.includes(item.id);
  const isNew = (item: Row) => !item.gone && (!known.has(item.id) || moved.has(item.id));

  const byTopic = topicOrder(topics);
  const groups = [...Map.groupBy(rows, (item) => item.topic)].sort(([a], [b]) => byTopic(a, b));
  const choices = [...new Set([...topics, ...open.map((item) => item.topic)])].sort(byTopic);
  const empty = choices.filter((topic) => !groups.some(([used]) => used === topic));
  const detailedItem = [...open, ...done].find((item) => item.id === detailed);
  const draggedItem = open.find((item) => item.id === dragged);

  const row = (item: Row) => {
    const isDone = (item.done_at !== null) !== toggled.includes(item.id);
    const toggle = () => run(() => setDone(item.id, item.done_at === null), () => change({ id: item.id }));
    const hasDetails = Boolean(item.note) || item.photos.length > 0;
    return (
      <li
        key={item.id}
        className="collapse"
        data-leaving={isLeaving(item)}
        data-moved={item.gone}
        data-new={isNew(item)}
        inert={item.gone}
      >
        <Grab
          id={item.gone ? `${item.id}:alt` : item.id}
          disabled={isDone || isLeaving(item) || item.done_at !== null}
          done={isDone}
          right={isLeaving(item) ? undefined : { label: item.done_at ? "Wieder auf die Liste" : "Erledigt", act: toggle }}
          left={isLeaving(item) || item.done_at ? undefined : { label: "Thema", act: () => setMenu(item.id) }}
        >
          <Checkbox
            size="large"
            aria-label={item.name}
            checked={isDone}
            onChange={(event) => {
              if (event.target.matches(":focus-visible")) focusNext(event.target);
              toggle();
            }}
          >
            {null}
          </Checkbox>
          <button type="button" className="open" aria-haspopup="dialog" onClick={() => setDetailed(item.id)}>
            <span className="item-name">{item.name}</span>
            {hasDetails && !shown.details && <Icon iconName="paperclip" role="img" aria-label="mit Details" />}
          </button>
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
                  open={menu === item.id && !item.gone}
                  onOpenChange={(open) => setMenu(open ? item.id : undefined)}
                  trigger={
                    <IconButton aria-label={`Mehr zu ${item.name}`}><Icon iconName="ellipsis-vertical" /></IconButton>
                  }
                >
                  <MenuItem iconName="pencil" onSelect={() => setDetailed(item.id)}>Details und Fotos</MenuItem>
                  <MenuLabel>Thema</MenuLabel>
                  {choices.map((topic) => (
                    <MenuItem
                      key={topic}
                      iconName={topic === item.topic ? "check" : undefined}
                      onSelect={() => move(item, topic)}
                    >
                      {topic}
                    </MenuItem>
                  ))}
                </Menu>
              </>
            )}
          </span>
          {hasDetails && (
            <Fold open={shown.details}>
              <button type="button" className="extra" onClick={() => setDetailed(item.id)}>
                {item.note && <span className="note">{item.note}</span>}
                {item.photos.length > 0 && (
                  <span className="thumbs">
                    {item.photos.map((path, index) => (
                      <img key={path} src={photoUrl(path)} alt={`Foto ${index + 1} zu ${item.name}`} loading="lazy" draggable={false} />
                    ))}
                  </span>
                )}
              </button>
            </Fold>
          )}
          {!item.done_at && (
            <Suspense>
              <ItemOffers id={item.id} offers={offers} open={shown.preise} />
            </Suspense>
          )}
        </Grab>
      </li>
    );
  };

  return (
    <DndContext
      id="liste"
      sensors={sensors}
      collisionDetection={underPointer}
      autoScroll={false}
      accessibility={{
        screenReaderInstructions: { draggable: "" },
        announcements: {
          onDragStart: () => "Artikel aufgenommen",
          onDragOver: ({ over }) => (over?.data.current ? `Über ${over.data.current.topic}` : undefined),
          onDragEnd: ({ over }) => (over?.data.current ? `Abgelegt in ${over.data.current.topic}` : "Nicht verschoben"),
          onDragCancel: () => "Nicht verschoben",
        },
      }}
      onDragStart={({ active }) => {
        setDropped(false);
        setTarget(undefined);
        setDragged(String(active.id));
      }}
      onDragOver={({ over }) => setTarget(over?.data.current?.topic)}
      onDragCancel={() => setDragged(undefined)}
      onDragEnd={({ over }) => {
        const topic = over?.data.current?.topic as string | undefined;
        setDragged(undefined);
        setDropped(Boolean(draggedItem && topic && topic !== draggedItem.topic));
        if (draggedItem && topic) move(draggedItem, topic);
      }}
    >
      {error && <Banner kind="error" title={error} live />}
      {open.length > 0 && (
        <div className="view" role="group" aria-label="Anzeigen">
          <Switch checked={shown.preise} onChange={(event) => toggleView("preise", event.target.checked)}>Preise</Switch>
          <Switch checked={shown.details} onChange={(event) => toggleView("details", event.target.checked)}>Details</Switch>
        </div>
      )}
      {groups.length === 0 && <EmptyState title="Nichts offen">Schreib oben, was Ihr braucht.</EmptyState>}
      {groups.length > 0 && (
        <div>
          {groups.map(([topic, items]) => (
            <div
              key={topic}
              className="collapse"
              // Mit dem letzten Artikel verschwindet auch das Thema.
              data-leaving={items.every(isLeaving)}
              data-moved={items.every((item) => item.gone)}
              data-new={items.every(isNew)}
            >
              {/* Überschrift und Abstand zählen mit, sonst ginge das Ablegen knapp daneben ins Leere. */}
              <Drop topic={topic}>
                <Section title={topic} className="group">
                  <div className="panel"><List aria-label={topic}>{items.map(row)}</List></div>
                </Section>
              </Drop>
            </div>
          ))}
        </div>
      )}

      {open.length > 0 && (
        <p className="help">
          Antippen öffnet Details und Fotos, das Kästchen hakt ab.{" "}
          <span className="touch-only">Nach rechts wischen hakt auch ab, nach links wählst Du das Thema. </span>
          Zum Verschieben einen Artikel gedrückt halten und in ein anderes Thema ziehen.{" "}
          {shown.preise && (
            <>
              Preise von Aldi Nord, Denns und Penny: Angebote über{" "}
              <a href="https://www.prijsprofeet.de" target="_blank" rel="noreferrer">PrijsProfeet</a>.{" "}
            </>
          )}
          % sucht bei MeinProspekt, auch bei Lidl, Rewe und anderen.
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

      {draggedItem && empty.length > 0 && <Tray topics={empty} />}
      {detailedItem && (
        <ItemDetails key={detailedItem.id} item={detailedItem} onClose={() => setDetailed(undefined)} />
      )}
      <DragOverlay dropAnimation={dropped ? null : undefined}>
        {draggedItem && (
          <div className="dragged">
            {draggedItem.name}
            {target && target !== draggedItem.topic && <small>nach {target}</small>}
          </div>
        )}
      </DragOverlay>
    </DndContext>
  );
}
