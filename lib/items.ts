import { z } from "zod";
import { guessTopic, namedTopic } from "./topics";

export type Item = {
  id: string;
  name: string;
  topic: string;
  note: string | null;
  link: string | null;
  source: string;
  created_at: string;
  done_at: string | null;
};

export const ITEM_COLUMNS = "id, name, topic, note, link, source, created_at, done_at";
export const MAX_ITEMS = 50;

const text = (max: number) => z.string().trim().min(1).max(max);

export const newItemSchema = z.object({
  name: text(200),
  topic: text(50).optional(),
  note: text(500).optional(),
  link: z.url({ protocol: /^https?$/ }).max(500).optional(),
});
export type NewItem = z.infer<typeof newItemSchema>;

/** Macht aus „Milch, Brot und 2 Gurken“ drei Artikel. */
export function splitSpokenText(spoken: string): string[] {
  return spoken
    .split(/\s*[,;\n]\s*|\s+und\s+/iu)
    .map((part) => part.replace(/^und\s+/iu, "").replace(/[.!?\s]+$/u, "").trim())
    .filter(Boolean)
    .map((part) => part.charAt(0).toLocaleUpperCase("de") + part.slice(1));
}

/**
 * Form, die die Datenbankfunktion erwartet. Ein genannter Laden gilt fest,
 * das geratene Thema ist nur ein Vorschlag für unbekannte Artikel.
 */
export function toDatabaseItems(items: NewItem[], topics: string[] = []) {
  return items.map((item) => ({
    ...item,
    topic: item.topic ?? namedTopic(item.name, topics),
    guess: guessTopic(item.name),
  }));
}

/** Was Home Assistant, Siri und andere Geräte schicken dürfen. */
export const deviceRequestSchema = z
  .object({
    /** Freier gesprochener Text, wird in Artikel zerlegt. */
    text: text(1000).optional(),
    /** Fertige Artikel, werden nicht zerlegt. */
    items: z
      .array(z.union([text(200).transform((name): NewItem => ({ name })), newItemSchema]))
      .min(1)
      .max(MAX_ITEMS)
      .optional(),
    source: text(50).default("gerät"),
  })
  .transform((body, context) => {
    const items: NewItem[] = [
      ...(body.items ?? []),
      ...splitSpokenText(body.text ?? "").map((name) => ({ name })),
    ];
    if (items.length === 0 || items.length > MAX_ITEMS || items.some((i) => i.name.length > 200)) {
      context.addIssue({ code: "custom", message: "1 bis 50 Artikel in text oder items erwartet" });
      return z.NEVER;
    }
    return { items, source: body.source };
  });
