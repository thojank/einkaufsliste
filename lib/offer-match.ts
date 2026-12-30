import { prospectTerm } from "./offers";
import { fold } from "./topics";

export type Offer = {
  name: string;
  brand: string | null;
  price: number;
  /** Zum Beispiel 2 und 3 für „2 für 3,00 €“. */
  bundle: { quantity: number; price: number } | null;
  chain: string;
  from: string | null;
  until: string | null;
  url: string | null;
};

const stem = (word: string) => (word.length > 4 ? word.replace(/(en|er|es|e|n|s)$/, "") : word);
const stems = (text: string) => fold(text).split(/[^\p{L}\d-]+/u).filter(Boolean).map(stem);

/** Ganze Wörter und der hintere Teil von „H-Milch“, aber nicht „Milch-Schnitte“ oder „Kräuterbutter“. */
const has = (words: string[], word: string) => words.some((w) => w === word || w.endsWith(`-${word}`));

export function matches(term: string, offer: Pick<Offer, "name" | "brand">): boolean {
  const wanted = stems(term);
  // Vor der Menge steht die Ware, dahinter die Sorte: „Baguette 160 g, Kräuterbutter“.
  const head = offer.name.split(/,|\s\d/)[0]!;
  const main = stems(`${offer.brand ?? ""} ${head}`);
  const all = stems(`${offer.brand ?? ""} ${offer.name}`);
  return wanted.length > 0 && wanted.every((w) => has(all, w)) && wanted.some((w) => has(main, w));
}

/** Je Kette das günstigste Angebot, das heute gilt, insgesamt höchstens zwei. */
export function bestOffers(itemName: string, offers: Offer[], today: string): Offer[] {
  const term = prospectTerm(itemName);
  const found = offers
    .filter((o) => (!o.from || o.from <= today) && (!o.until || o.until >= today) && matches(term, o))
    .sort((a, b) => a.price - b.price);
  return [...new Map(found.toReversed().map((o) => [o.chain, o])).values()]
    .sort((a, b) => a.price - b.price)
    .slice(0, 2);
}
