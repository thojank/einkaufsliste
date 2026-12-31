import { CATALOG_ITEMS, CATALOG_TOPICS } from "./catalog";

/** Gilt, solange ein Haushalt keine eigenen Themen in der Tabelle topics hat. */
export const FALLBACK_TOPIC = "Andere";
export const DEFAULT_TOPICS: string[] = [FALLBACK_TOPIC, ...CATALOG_TOPICS];

/** Klein geschrieben, ohne Akzente, damit „creme fraiche“ auch „Crème fraîche“ findet. */
export function fold(text: string): string {
  return text
    .toLocaleLowerCase("de")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/ß/g, "ss")
    .trim();
}

const letters = (text: string) => fold(text).split(/[^\p{L}]+/u).filter(Boolean);

const CATALOG_WORDS = CATALOG_ITEMS.map(({ name, topic }) => {
  const word = letters(name).join(" ");
  // Stamm ohne Mehrzahl, damit „Gurke“ und „Bio-Gurken“ passen.
  return { topic, word, stem: word.length > 5 ? word.replace(/(en|er|n|e|s)$/, "") : word };
}).sort((a, b) => b.word.length - a.word.length);

/**
 * Rät das Thema für Artikel, die der Haushalt noch nicht kennt. Bei
 * zusammengesetzten Wörtern entscheidet der hintere Teil: Tomatenpflanze -> Garten.
 */
export function guessTopic(name: string): string {
  const words = letters(name);
  const text = words.join(" ");
  const exact = CATALOG_WORDS.find(({ word }) => word === text);
  if (exact) return exact.topic;
  const phrase = CATALOG_WORDS.find(({ word }) => word.includes(" ") && ` ${text} `.includes(` ${word} `));
  if (phrase) return phrase.topic;
  for (const word of [...words].reverse()) {
    const hit =
      CATALOG_WORDS.find((entry) => entry.word === word) ??
      CATALOG_WORDS.find(({ stem }) => stem.length >= 4 && word.startsWith(stem) && word.length <= stem.length + 2) ??
      CATALOG_WORDS.find(({ word: w, stem }) =>
        (stem.length >= 4 || w === "tee") && (word.endsWith(w) || word.endsWith(stem)));
    if (hit) return hit.topic;
  }
  return FALLBACK_TOPIC;
}

/** „Regal von Ikea“ gehört zu Ikea, wenn der Haushalt so ein Thema hat. „Lidl“ passt auch zu „Aldi/Lidl“. */
export function namedTopic(name: string, topics: string[]): string | undefined {
  const shop = /(?:^|\s)(?:von|vom|bei|beim|aus)\s+(?:de[mnr]\s+)?(\p{L}+)[^\p{L}]*$/iu.exec(name)?.[1];
  return shop && topics.find((topic) => letters(topic).includes(fold(shop)));
}

/** Nicht Zugeordnetes steht oben, dann die Reihenfolge des Haushalts, Unbekanntes alphabetisch dahinter. */
export function topicOrder(topics: string[]) {
  const rank = new Map(topics.map((topic, index) => [topic, index]));
  rank.set(FALLBACK_TOPIC, -1);
  return (a: string, b: string) =>
    (rank.get(a) ?? topics.length) - (rank.get(b) ?? topics.length) || a.localeCompare(b, "de");
}
