import { fold } from "./topics";

// So heißen die Artikel in Prospekten. „Milch“ dürfen Pflanzendrinks dort nicht heißen.
const PROSPECT_WORDS: Record<string, string> = {
  hafermilch: "Haferdrink",
  sojamilch: "Sojadrink",
  mandelmilch: "Mandeldrink",
  reismilch: "Reisdrink",
  mohre: "Karotten",
  mohren: "Karotten",
  klopapier: "Toilettenpapier",
  spuli: "Spülmittel",
};

const UNITS =
  "x|l|ml|kg|g|liter|gramm|kilo|stück|stk\\.?|pack|packung(?:en)?|päckchen|dosen?|flaschen?|gläser|glas|becher|bund|beutel|tüten?|kisten?|kasten|rollen?";
const AMOUNT_BEFORE = new RegExp(`^\\d+(?:[.,]\\d+)?\\s*(?:(?:${UNITS})\\s+|\\s)`, "iu");
const AMOUNT_AFTER = /\s(?:\d+\s*x?|x\s*\d+)$/iu;

/** Suche nach dem Artikel bei MeinProspekt, ohne Menge und Zusätze in Klammern. */
export function offerLink(name: string): string {
  const query = name
    .replace(/\([^)]*\)/g, " ")
    .trim()
    .replace(AMOUNT_BEFORE, "")
    .replace(AMOUNT_AFTER, "")
    .split(/\s+/)
    .map((word) => PROSPECT_WORDS[fold(word)] ?? word)
    .join(" ");
  return `https://www.meinprospekt.de/search?query=${encodeURIComponent(query || name)}`;
}
